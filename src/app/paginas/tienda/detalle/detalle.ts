import { Component, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of, switchMap } from 'rxjs';

import { ArteCarta } from '../../../compartido/arte-carta/arte-carta';
import { Inclinacion } from '../../../compartido/inclinacion/inclinacion';
import { Producto } from '../../../core/modelos/catalogo';
import { TemaResumen } from '../../../core/modelos/foro';
import { CarritoService, MAXIMO_POR_PRODUCTO } from '../../../core/servicios/carrito.service';
import { CatalogoService } from '../../../core/servicios/catalogo.service';
import { ForoService } from '../../../core/servicios/foro.service';
import { InterfazService } from '../../../core/servicios/interfaz.service';
import { EtiquetaPipe, FechaPipe, PesosPipe } from '../../../core/utilidades/formato';

@Component({
  selector: 'app-detalle',
  imports: [RouterLink, ArteCarta, Inclinacion, PesosPipe, EtiquetaPipe, FechaPipe],
  template: `
    <section class="contenedor">
      <nav aria-label="Ruta" class="small mb-3"><a routerLink="/tienda">Tienda</a> <span class="texto-3">/ {{ producto()?.nombre ?? '…' }}</span></nav>
      @if (producto(); as p) {
        <div class="row g-4 g-lg-5">
          <div class="col-md-5 col-lg-4">
            <div class="arte-detalle" appInclinacion>
              <app-arte-carta [ilustracion]="p.ilustracion" [imagen]="p.imagenUrl" [nombre]="p.nombre" [rareza]="p.rareza" [tipo]="p.tipo | etiqueta" />
            </div>
          </div>
          <div class="col-md-7 col-lg-8">
            <p class="eyebrow">{{ p.edicion.nombre }}</p>
            <h1>{{ p.nombre }}</h1>
            <div class="d-flex flex-wrap gap-2 my-3">
              @if (p.tipo === 'CARTA') {
                <span [class]="'etiqueta rareza-' + p.rareza">{{ p.rareza | etiqueta }}</span>
              }
              <span class="etiqueta sin-punto">{{ p.tipo | etiqueta }}</span>
              <span class="etiqueta sin-punto mono">SKU {{ p.sku }}</span>
            </div>
            <p class="texto-2 fs-6">{{ p.descripcion }}</p>
            <p class="precio display-6 my-3">{{ p.precio | pesos }}</p>
            <p class="mono small" [class.text-danger]="p.stock === 0">{{ p.stock > 0 ? p.stock + ' unidades disponibles' : 'Sin stock por ahora' }}</p>
            <div class="d-flex flex-wrap align-items-center gap-2 mt-3">
              <label class="visually-hidden" for="cantidad">Cantidad</label>
              <input id="cantidad" type="number" class="form-control cantidad" min="1" [max]="tope()" [value]="cantidad()" (input)="fijarCantidad($any($event.target).value)" [disabled]="p.stock === 0" />
              <button type="button" class="btn btn-acento" [disabled]="p.stock === 0" (click)="agregar(p)">Agregar al carrito</button>
              <button type="button" class="btn btn-borde" (click)="interfaz.abrirCarrito()">Ver carrito</button>
            </div>
            <p class="small texto-3 mt-2">Máximo {{ maximo }} unidades por producto en cada pedido.</p>

            <div class="panel mt-4">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <h2 class="h5 m-0">Conversaciones sobre este producto</h2>
                <a class="btn btn-fantasma btn-sm" routerLink="/foro/nuevo" [queryParams]="{ producto: p.id }">Abrir tema</a>
              </div>
              @for (tema of temas(); track tema.id) {
                <a class="d-block py-2 border-bottom border-secondary-subtle" [routerLink]="['/foro/temas', tema.id]">
                  {{ tema.titulo }} <span class="small texto-3">· {{ tema.autorNombre }} · {{ tema.fechaActividad | fecha: true }}</span>
                </a>
              } @empty {
                <p class="texto-3 small m-0">Nadie ha abierto un tema sobre este producto todavía.</p>
              }
            </div>
          </div>
        </div>
      } @else if (noEncontrado()) {
        <div class="vacio">
          <p>Este producto no existe o ya no está a la venta.</p>
          <a routerLink="/tienda" class="btn btn-borde">Volver a la tienda</a>
        </div>
      } @else {
        <div class="row g-4 g-lg-5"><div class="col-md-4"><div class="esqueleto" style="aspect-ratio: var(--card-ratio)"></div></div><div class="col-md-8"><div class="esqueleto" style="height: 240px"></div></div></div>
      }
    </section>
  `,
  styles: `
    .arte-detalle { border-radius: var(--radius-card); box-shadow: var(--shadow-float); max-width: 360px; margin-inline: auto; }
    .cantidad { width: 90px; }
  `,
})
export class Detalle {
  readonly id = input.required({ transform: numberAttribute });
  readonly interfaz = inject(InterfazService);
  private readonly catalogo = inject(CatalogoService);
  private readonly foro = inject(ForoService);
  private readonly carrito = inject(CarritoService);

  readonly maximo = MAXIMO_POR_PRODUCTO;
  readonly cantidad = signal(1);
  readonly noEncontrado = signal(false);

  readonly producto = toSignal(
    toObservable(this.id).pipe(
      switchMap((id) =>
        this.catalogo.producto(id).pipe(
          catchError(() => {
            this.noEncontrado.set(true);
            return of(null);
          }),
        ),
      ),
    ),
  );

  readonly temas = toSignal(
    toObservable(this.id).pipe(switchMap((id) => this.foro.temas({ productoId: id }).pipe(catchError(() => of([] as TemaResumen[]))))),
    { initialValue: [] as TemaResumen[] },
  );

  readonly tope = computed(() => Math.max(1, Math.min(MAXIMO_POR_PRODUCTO, this.producto()?.stock ?? 1)));

  fijarCantidad(valor: string): void {
    const numero = Math.floor(Number(valor));
    this.cantidad.set(Number.isFinite(numero) ? Math.max(1, Math.min(this.tope(), numero)) : 1);
  }

  agregar(producto: Producto): void {
    this.carrito.agregar(producto, this.cantidad());
    this.interfaz.avisarAgregado();
    this.interfaz.abrirCarrito();
  }
}
