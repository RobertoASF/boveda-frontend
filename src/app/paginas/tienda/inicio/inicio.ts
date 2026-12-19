import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';

import { ArteCarta } from '../../../compartido/arte-carta/arte-carta';
import { Inclinacion } from '../../../compartido/inclinacion/inclinacion';
import { TarjetaProducto } from '../../../compartido/tarjeta-producto/tarjeta-producto';
import { Producto } from '../../../core/modelos/catalogo';
import { CatalogoService } from '../../../core/servicios/catalogo.service';
import { ForoService } from '../../../core/servicios/foro.service';
import { FechaPipe } from '../../../core/utilidades/formato';
import { VistaRapida } from '../vista-rapida/vista-rapida';

@Component({
  selector: 'app-inicio',
  imports: [RouterLink, TarjetaProducto, ArteCarta, Inclinacion, VistaRapida, FechaPipe],
  template: `
    <section class="contenedor portada">
      <div class="row align-items-center g-4 g-lg-5">
        <div class="col-lg-7">
          <p class="eyebrow">Mitos y Leyendas · Primera Era, Primer Bloque e Imperio</p>
          <h1 class="titular">Cartas legendarias, guardadas como en una bóveda.</h1>
          <p class="texto-2 fs-5 my-4">Compra singles, sobres y mazos con stock real, sigue tu pedido estado por estado y conversa con la comunidad en el foro.</p>
          <div class="d-flex flex-wrap gap-2">
            <a routerLink="/tienda" class="btn btn-acento btn-lg">Explorar el catálogo</a>
            <a routerLink="/foro" class="btn btn-borde btn-lg">Entrar al foro</a>
          </div>
        </div>
        <div class="col-lg-5 d-none d-sm-block">
          <div class="abanico" aria-hidden="true">
            @for (carta of abanico; track carta.ilustracion; let i = $index) {
              <div class="abanico-carta" [style.--i]="i" appInclinacion>
                <app-arte-carta [ilustracion]="carta.ilustracion" [nombre]="carta.nombre" [rareza]="carta.rareza" tipo="Carta" />
              </div>
            }
          </div>
        </div>
      </div>
    </section>

    <section class="contenedor mt-5">
      <div class="d-flex justify-content-between align-items-end mb-3">
        <div>
          <p class="eyebrow mb-1">Selección de la tienda</p>
          <h2 class="m-0">Destacados</h2>
        </div>
        <a routerLink="/tienda" class="btn btn-fantasma">Ver todo</a>
      </div>
      @if (destacados(); as lista) {
        <div class="grilla-cartas">
          @for (producto of lista; track producto.id) {
            <app-tarjeta-producto [producto]="producto" (vistaRapida)="abrir(producto, $event)" />
          } @empty {
            <p class="vacio" style="grid-column: 1 / -1">No hay productos destacados por ahora.</p>
          }
        </div>
      } @else {
        <div class="grilla-cartas">
          @for (n of [1, 2, 3, 4]; track n) {
            <div class="esqueleto" style="aspect-ratio: 63 / 110"></div>
          }
        </div>
      }
    </section>

    <section class="contenedor mt-5">
      <div class="d-flex justify-content-between align-items-end mb-3">
        <div>
          <p class="eyebrow mb-1">Comunidad</p>
          <h2 class="m-0">Últimos temas del foro</h2>
        </div>
        <a routerLink="/foro" class="btn btn-fantasma">Ir al foro</a>
      </div>
      <div class="panel p-0">
        @for (tema of temas().slice(0, 4); track tema.id) {
          <a class="fila-tema" [routerLink]="['/foro/temas', tema.id]">
            <span class="fw-semibold">{{ tema.titulo }}</span>
            <span class="small texto-3">{{ tema.categoria.nombre }} · {{ tema.autorNombre }} · {{ tema.fechaActividad | fecha: true }}</span>
          </a>
        } @empty {
          <p class="vacio m-0">Todavía no hay temas publicados.</p>
        }
      </div>
    </section>

    <app-vista-rapida [producto]="seleccionado()" [origen]="origen()" (cerrado)="seleccionado.set(null)" />
  `,
  styles: `
    .portada { padding-block: 2rem 1rem; }
    .titular { font-size: clamp(2.2rem, 5vw, 3.6rem); line-height: 1.02; }
    .abanico { position: relative; height: 380px; }
    .abanico-carta { position: absolute; top: 0; left: 50%; width: 200px; border-radius: var(--radius-card); box-shadow: var(--shadow-float); margin-left: -100px; rotate: calc((var(--i) - 1) * 12deg); translate: calc((var(--i) - 1) * 90px) calc(var(--i) * 6px); animation: entrar-arriba var(--dur-slow) var(--ease-out-expo) both; animation-delay: calc(var(--i) * var(--stagger) * 2); }
    .fila-tema { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 0.25rem 1rem; padding: 1rem 1.25rem; color: var(--ink-1); border-bottom: 1px solid var(--border-subtle); transition: background var(--dur-fast) var(--ease-out-expo); }
    .fila-tema:last-child { border-bottom: 0; }
    .fila-tema:hover { background: var(--surface-2); }
  `,
})
export class Inicio {
  private readonly catalogo = inject(CatalogoService);
  readonly destacados = toSignal(this.catalogo.destacados().pipe(catchError(() => of([] as Producto[]))));
  readonly temas = toSignal(inject(ForoService).temas().pipe(catchError(() => of([]))), { initialValue: [] });
  readonly seleccionado = signal<Producto | null>(null);
  readonly origen = signal<HTMLElement | null>(null);

  readonly abanico = [
    { ilustracion: 'ragnarok', nombre: 'Ragnarok', rareza: 'ULTRA_RARA' as const },
    { ilustracion: 'dragon', nombre: 'Dragón Dorado', rareza: 'MITICA' as const },
    { ilustracion: 'olimpo', nombre: 'Monte Olimpo', rareza: 'RARA' as const },
  ];

  abrir(producto: Producto, origen: HTMLElement): void {
    this.origen.set(origen);
    this.seleccionado.set(producto);
  }
}
