import { Component, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { catchError, combineLatest, debounceTime, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';

import { Categoria, TemaResumen } from '../../../core/modelos/foro';
import { ForoService } from '../../../core/servicios/foro.service';
import { RestriccionService } from '../../../core/servicios/restriccion.service';
import { SesionService } from '../../../core/servicios/sesion.service';
import { FechaPipe } from '../../../core/utilidades/formato';
import { AvisoRestriccion } from '../restriccion/restriccion';

@Component({
  selector: 'app-temas',
  imports: [RouterLink, FechaPipe, AvisoRestriccion],
  template: `
    <section class="contenedor">
      <header class="encabezado-pagina d-flex flex-wrap justify-content-between align-items-end gap-3">
        <div>
          <p class="eyebrow">Comunidad</p>
          <h1>Foro</h1>
          <p class="m-0">Estrategias, mazos, intercambios y noticias de cada edición.</p>
        </div>
        @if (sesion.autenticado()) {
          <a class="btn btn-acento" routerLink="/foro/nuevo" [queryParams]="{ categoria: categoria() || null }" [class.disabled]="!!restriccion()" [attr.aria-disabled]="!!restriccion()">Nuevo tema</a>
        } @else {
          <a class="btn btn-borde" routerLink="/cuenta/ingresar" [queryParams]="{ volver: '/foro' }">Ingresa para publicar</a>
        }
      </header>

      <app-aviso-restriccion [sancion]="restriccion()" />

      <div class="row g-4">
        <aside class="col-lg-3">
          <nav class="panel p-2 categorias" aria-label="Categorías">
            <button type="button" [class.activa]="!categoria()" (click)="elegir(null)">
              <span>Todas</span>
            </button>
            @for (c of categorias(); track c.id) {
              <button type="button" [class.activa]="categoria() === c.slug" (click)="elegir(c.slug)" [attr.aria-current]="categoria() === c.slug ? 'true' : null">
                <span>{{ c.nombre }}</span>
                <span class="mono small texto-3">{{ c.cantidadTemas }}</span>
              </button>
            }
          </nav>
        </aside>
        <div class="col-lg-9">
          @if (categoriaActual(); as c) {
            <p class="texto-2">{{ c.descripcion }}</p>
          }
          <div class="row g-2 mb-3">
            <div class="col-md-8">
              <label class="visually-hidden" for="buscar-tema">Buscar temas</label>
              <input id="buscar-tema" type="search" class="form-control" placeholder="Buscar por título o contenido" [value]="texto()" (input)="texto.set($any($event.target).value)" />
            </div>
            <div class="col-md-4">
              <label class="visually-hidden" for="autor">Autor</label>
              <input id="autor" type="search" class="form-control" placeholder="Autor" [value]="autor()" (input)="autor.set($any($event.target).value)" />
            </div>
          </div>
          <div class="panel p-0" aria-live="polite" [attr.aria-busy]="cargando()">
            @for (tema of temas(); track tema.id) {
              <a class="fila-tema" [routerLink]="['/foro/temas', tema.id]">
                <div class="min-w-0">
                  <p class="m-0 fw-semibold">
                    @if (tema.fijado) {
                      <span class="etiqueta sin-punto me-1">Fijado</span>
                    }
                    @if (tema.cerrado) {
                      <span class="etiqueta sin-punto me-1">Cerrado</span>
                    }
                    @if (tema.visibilidad === 'OCULTO') {
                      <span class="etiqueta estado-OCULTO me-1">Oculto</span>
                    }
                    {{ tema.titulo }}
                  </p>
                  <p class="m-0 small texto-2 text-truncate">{{ tema.extracto }}</p>
                  <p class="m-0 small texto-3">{{ tema.categoria.nombre }} · {{ tema.autorNombre }} · {{ tema.fechaActividad | fecha }}</p>
                </div>
                <span class="mono small texto-3 text-nowrap">{{ tema.cantidadComentarios }} resp.</span>
              </a>
            } @empty {
              <p class="vacio m-0">{{ cargando() ? 'Cargando temas…' : 'No hay temas que coincidan.' }}</p>
            }
          </div>
        </div>
      </div>
    </section>
  `,
  styles: `
    .categorias { display: grid; gap: 0.15rem; }
    .categorias button { display: flex; justify-content: space-between; gap: 0.5rem; padding: 0.55rem 0.75rem; border: 0; border-radius: var(--radius-btn); background: none; color: var(--ink-2); text-align: left; transition: background var(--dur-fast) var(--ease-out-expo), color var(--dur-fast) var(--ease-out-expo); }
    .categorias button:hover { background: var(--surface-2); color: var(--ink-1); }
    .categorias button.activa { background: var(--accent-soft); color: var(--accent); }
    .fila-tema { display: flex; justify-content: space-between; align-items: center; gap: 1rem; padding: 1rem 1.25rem; color: var(--ink-1); border-bottom: 1px solid var(--border-subtle); transition: background var(--dur-fast) var(--ease-out-expo); }
    .fila-tema:last-child { border-bottom: 0; }
    .fila-tema:hover { background: var(--surface-2); }
    .min-w-0 { min-width: 0; }
  `,
})
export class Temas {
  /** Slug de la categoría desde la query (?categoria=...). */
  readonly categoriaQuery = input<string | undefined>(undefined, { alias: 'categoria' });
  readonly sesion = inject(SesionService);
  private readonly foro = inject(ForoService);
  private readonly router = inject(Router);

  readonly texto = signal('');
  readonly autor = signal('');
  readonly cargando = signal(true);
  readonly categoria = computed(() => this.categoriaQuery() ?? null);
  readonly categorias = toSignal(this.foro.categorias().pipe(catchError(() => of([] as Categoria[]))), { initialValue: [] as Categoria[] });
  readonly categoriaActual = computed(() => this.categorias().find((c) => c.slug === this.categoria()) ?? null);
  readonly restriccion = toSignal(inject(RestriccionService).vigente());

  readonly temas = toSignal(
    combineLatest([
      toObservable(this.categoria),
      toObservable(this.texto).pipe(debounceTime(300), map((t) => t.trim()), distinctUntilChanged()),
      toObservable(this.autor).pipe(debounceTime(300), map((t) => t.trim()), distinctUntilChanged()),
    ]).pipe(
      tap(() => this.cargando.set(true)),
      switchMap(([categoria, texto, autor]) =>
        this.foro
          .temas({ categoria, texto: texto || null, autor: autor || null, incluirOcultos: this.sesion.modera() })
          .pipe(catchError(() => of([] as TemaResumen[]))),
      ),
      tap(() => this.cargando.set(false)),
    ),
    { initialValue: [] as TemaResumen[] },
  );

  elegir(slug: string | null): void {
    this.router.navigate([], { queryParams: { categoria: slug }, queryParamsHandling: 'merge' });
  }
}
