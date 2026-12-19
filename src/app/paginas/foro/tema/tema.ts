import { Component, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';

import { ErrorCampo } from '../../../compartido/error-campo/error-campo';
import { Modal } from '../../../compartido/modal/modal';
import { Producto } from '../../../core/modelos/catalogo';
import { Comentario, TemaDetalle } from '../../../core/modelos/foro';
import { AvisosService } from '../../../core/servicios/avisos.service';
import { CatalogoService } from '../../../core/servicios/catalogo.service';
import { ForoService } from '../../../core/servicios/foro.service';
import { RestriccionService } from '../../../core/servicios/restriccion.service';
import { SesionService } from '../../../core/servicios/sesion.service';
import { FechaPipe, PesosPipe } from '../../../core/utilidades/formato';
import { ObjetivoReporte, Reportar } from '../reportar/reportar';
import { AvisoRestriccion } from '../restriccion/restriccion';

@Component({
  selector: 'app-tema',
  imports: [RouterLink, ReactiveFormsModule, ErrorCampo, Modal, Reportar, AvisoRestriccion, FechaPipe, PesosPipe],
  template: `
    <section class="contenedor medio">
      <nav aria-label="Ruta" class="small mb-3">
        <a routerLink="/foro">Foro</a>
        @if (tema(); as t) {
          <span class="texto-3"> / </span><a routerLink="/foro" [queryParams]="{ categoria: t.categoria.slug }">{{ t.categoria.nombre }}</a>
        }
      </nav>

      @if (tema(); as t) {
        <article class="panel mb-4">
          <header class="mb-3">
            <div class="d-flex flex-wrap gap-2 mb-2">
              @if (t.fijado) { <span class="etiqueta sin-punto">Fijado</span> }
              @if (t.cerrado) { <span class="etiqueta sin-punto">Cerrado</span> }
              @if (t.visibilidad === 'OCULTO') { <span class="etiqueta estado-OCULTO">Oculto por moderación</span> }
            </div>
            <h1 class="h2">{{ t.titulo }}</h1>
            <p class="small texto-3 m-0">{{ t.autorNombre }} · {{ t.fechaCreacion | fecha }}</p>
          </header>
          <p class="contenido">{{ t.contenido }}</p>
          @if (producto(); as p) {
            <a class="producto-ligado" [routerLink]="['/tienda', p.id]">
              <span class="small texto-3">Producto mencionado</span>
              <span class="fw-semibold">{{ p.nombre }}</span>
              <span class="mono small">{{ p.precio | pesos }}</span>
            </a>
          }
          <footer class="d-flex flex-wrap gap-2 mt-3 pt-3 border-top border-secondary-subtle">
            @if (esAutor(t.autorId) && !t.cerrado) {
              <a class="btn btn-borde btn-sm" [routerLink]="['/foro/temas', t.id, 'editar']">Editar</a>
            }
            @if (esAutor(t.autorId) || sesion.modera()) {
              <button type="button" class="btn btn-fantasma btn-sm" (click)="confirmarEliminar.set(true)">Eliminar</button>
            }
            @if (sesion.autenticado() && !esAutor(t.autorId)) {
              <button type="button" class="btn btn-fantasma btn-sm" (click)="reportar({ tipo: 'TEMA', id: t.id, resumen: t.titulo })">Reportar</button>
            }
            @if (sesion.modera()) {
              <span class="ms-auto d-flex flex-wrap gap-2">
                <button type="button" class="btn btn-borde btn-sm" (click)="fijar(t)">{{ t.fijado ? 'Desfijar' : 'Fijar' }}</button>
                <button type="button" class="btn btn-borde btn-sm" (click)="cerrar(t)">{{ t.cerrado ? 'Reabrir' : 'Cerrar' }}</button>
                <button type="button" class="btn btn-borde btn-sm" (click)="ocultarTema(t)">{{ t.visibilidad === 'OCULTO' ? 'Mostrar' : 'Ocultar' }}</button>
              </span>
            }
          </footer>
        </article>

        <h2 class="h5 mb-3">{{ comentariosVisibles().length }} respuestas</h2>
        <div class="d-grid gap-3 mb-4">
          @for (c of comentariosVisibles(); track c.id) {
            <div class="panel-2 comentario" [class.oculto]="c.visibilidad === 'OCULTO'">
              <div class="d-flex justify-content-between gap-2 small texto-3 mb-2">
                <span><strong class="texto-2">{{ c.autorNombre }}</strong> · {{ c.fechaCreacion | fecha }}{{ c.fechaEdicion ? ' · editado' : '' }}</span>
                @if (c.visibilidad === 'OCULTO') { <span class="etiqueta estado-OCULTO">Oculto</span> }
              </div>
              @if (editando() === c.id) {
                <textarea class="form-control mb-2" rows="3" [value]="c.contenido" #edicion maxlength="2000"></textarea>
                <div class="d-flex gap-2">
                  <button type="button" class="btn btn-acento btn-sm" (click)="guardarComentario(c, edicion.value)">Guardar</button>
                  <button type="button" class="btn btn-fantasma btn-sm" (click)="editando.set(null)">Cancelar</button>
                </div>
              } @else {
                <p class="contenido m-0">{{ c.contenido }}</p>
              }
              <div class="d-flex flex-wrap gap-2 mt-2">
                @if (esAutor(c.autorId) && editando() !== c.id && !t.cerrado) {
                  <button type="button" class="btn btn-fantasma btn-sm" (click)="editando.set(c.id)">Editar</button>
                }
                @if (esAutor(c.autorId) || sesion.modera()) {
                  <button type="button" class="btn btn-fantasma btn-sm" (click)="eliminarComentario(c)">Eliminar</button>
                }
                @if (sesion.autenticado() && !esAutor(c.autorId)) {
                  <button type="button" class="btn btn-fantasma btn-sm" (click)="reportar({ tipo: 'COMENTARIO', id: c.id, resumen: c.contenido.slice(0, 120) })">Reportar</button>
                }
                @if (sesion.modera()) {
                  <button type="button" class="btn btn-fantasma btn-sm" (click)="ocultarComentario(c)">{{ c.visibilidad === 'OCULTO' ? 'Mostrar' : 'Ocultar' }}</button>
                }
              </div>
            </div>
          } @empty {
            <p class="texto-3">Aún no hay respuestas. Sé el primero en comentar.</p>
          }
        </div>

        @if (!sesion.autenticado()) {
          <div class="aviso"><a routerLink="/cuenta/ingresar" [queryParams]="{ volver: '/foro/temas/' + t.id }">Ingresa</a> para responder.</div>
        } @else if (t.cerrado) {
          <div class="aviso">Este tema está cerrado y ya no admite respuestas.</div>
        } @else {
          <app-aviso-restriccion [sancion]="restriccion()" />
          <form class="panel" [formGroup]="respuesta" (ngSubmit)="comentar(t)" novalidate>
            <label class="form-label" for="respuesta">Tu respuesta</label>
            <textarea id="respuesta" class="form-control" rows="4" formControlName="contenido" maxlength="2000" [attr.disabled]="restriccion() ? true : null"></textarea>
            <app-error-campo [control]="respuesta.controls.contenido" [enviado]="enviado()" />
            <div class="text-end mt-2"><button type="submit" class="btn btn-acento" [disabled]="procesando() || !!restriccion()">Responder</button></div>
          </form>
        }
      } @else if (noEncontrado()) {
        <div class="vacio"><p>El tema no existe o fue eliminado.</p><a routerLink="/foro" class="btn btn-borde">Volver al foro</a></div>
      } @else {
        <div class="esqueleto" style="height: 260px"></div>
      }
    </section>

    <app-reportar [objetivo]="objetivoReporte()" (cerrado)="objetivoReporte.set(null)" />

    <app-modal [abierto]="confirmarEliminar()" titulo="Eliminar tema" (cerrado)="confirmarEliminar.set(false)">
      <p class="texto-2">El tema y sus respuestas dejarán de estar disponibles. Esta acción no se puede deshacer.</p>
      <div class="d-flex justify-content-end gap-2">
        <button type="button" class="btn btn-fantasma" (click)="confirmarEliminar.set(false)">Cancelar</button>
        <button type="button" class="btn btn-peligro" (click)="eliminarTema()">Eliminar</button>
      </div>
    </app-modal>
  `,
  styles: `
    .contenido { white-space: pre-line; overflow-wrap: anywhere; }
    .comentario.oculto { opacity: 0.6; }
    .producto-ligado { display: inline-grid; gap: 0.1rem; padding: 0.6rem 0.9rem; border: 1px solid var(--border-strong); border-radius: var(--radius-card); color: var(--ink-1); }
    .producto-ligado:hover { border-color: var(--accent); }
  `,
})
export class Tema {
  readonly id = input.required({ transform: numberAttribute });
  readonly sesion = inject(SesionService);
  private readonly foro = inject(ForoService);
  private readonly catalogo = inject(CatalogoService);
  private readonly avisos = inject(AvisosService);
  private readonly router = inject(Router);

  readonly tema = signal<TemaDetalle | null>(null);
  readonly noEncontrado = signal(false);
  readonly enviado = signal(false);
  readonly procesando = signal(false);
  readonly editando = signal<number | null>(null);
  readonly confirmarEliminar = signal(false);
  readonly objetivoReporte = signal<ObjetivoReporte | null>(null);
  readonly restriccion = toSignal(inject(RestriccionService).vigente());

  readonly comentariosVisibles = computed(() => this.tema()?.comentarios ?? []);
  readonly producto = toSignal(
    toObservable(computed(() => this.tema()?.productoId ?? null)).pipe(
      switchMap((id) => (id ? this.catalogo.producto(id).pipe(catchError(() => of(null as Producto | null))) : of(null))),
    ),
  );

  readonly respuesta = inject(FormBuilder).nonNullable.group({
    contenido: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(2000)]],
  });

  constructor() {
    toObservable(this.id)
      .pipe(switchMap((id) => this.foro.tema(id)))
      .subscribe({ next: (t) => this.tema.set(t), error: () => this.noEncontrado.set(true) });
  }

  esAutor(autorId: number): boolean {
    return this.sesion.usuario()?.id === autorId;
  }

  reportar(objetivo: ObjetivoReporte): void {
    this.objetivoReporte.set(objetivo);
  }

  comentar(tema: TemaDetalle): void {
    this.enviado.set(true);
    if (this.respuesta.invalid) {
      return;
    }
    this.procesando.set(true);
    this.foro.comentar(tema.id, this.respuesta.getRawValue().contenido.trim()).subscribe({
      next: (c) => {
        this.procesando.set(false);
        this.enviado.set(false);
        this.respuesta.reset();
        this.actualizar((t) => ({ ...t, comentarios: [...t.comentarios, c] }));
      },
      error: () => this.procesando.set(false),
    });
  }

  guardarComentario(comentario: Comentario, contenido: string): void {
    const texto = contenido.trim();
    if (texto.length < 2) {
      this.avisos.error('La respuesta debe tener al menos 2 caracteres.');
      return;
    }
    this.foro.editarComentario(comentario.id, texto).subscribe({
      next: (c) => {
        this.editando.set(null);
        this.reemplazarComentario(c);
      },
      error: () => undefined,
    });
  }

  eliminarComentario(comentario: Comentario): void {
    this.foro.eliminarComentario(comentario.id).subscribe({
      next: () => this.actualizar((t) => ({ ...t, comentarios: t.comentarios.filter((c) => c.id !== comentario.id) })),
      error: () => undefined,
    });
  }

  ocultarComentario(comentario: Comentario): void {
    const visibilidad = comentario.visibilidad === 'OCULTO' ? 'VISIBLE' : 'OCULTO';
    this.foro.visibilidadComentario(comentario.id, visibilidad).subscribe({ next: (c) => this.reemplazarComentario(c), error: () => undefined });
  }

  fijar(tema: TemaDetalle): void {
    this.foro.fijar(tema.id, !tema.fijado).subscribe({ next: (r) => this.actualizar((t) => ({ ...t, fijado: r.fijado })), error: () => undefined });
  }

  cerrar(tema: TemaDetalle): void {
    this.foro.cerrar(tema.id, !tema.cerrado).subscribe({ next: (r) => this.actualizar((t) => ({ ...t, cerrado: r.cerrado })), error: () => undefined });
  }

  ocultarTema(tema: TemaDetalle): void {
    const visibilidad = tema.visibilidad === 'OCULTO' ? 'VISIBLE' : 'OCULTO';
    this.foro.visibilidadTema(tema.id, visibilidad).subscribe({ next: (r) => this.actualizar((t) => ({ ...t, visibilidad: r.visibilidad })), error: () => undefined });
  }

  eliminarTema(): void {
    const tema = this.tema();
    if (!tema) {
      return;
    }
    this.foro.eliminarTema(tema.id).subscribe({
      next: () => {
        this.confirmarEliminar.set(false);
        this.avisos.exito('Tema eliminado.');
        this.router.navigateByUrl('/foro');
      },
      error: () => this.confirmarEliminar.set(false),
    });
  }

  private reemplazarComentario(comentario: Comentario): void {
    this.actualizar((t) => ({ ...t, comentarios: t.comentarios.map((c) => (c.id === comentario.id ? comentario : c)) }));
  }

  private actualizar(cambio: (tema: TemaDetalle) => TemaDetalle): void {
    const actual = this.tema();
    if (actual) {
      this.tema.set(cambio(actual));
    }
  }
}
