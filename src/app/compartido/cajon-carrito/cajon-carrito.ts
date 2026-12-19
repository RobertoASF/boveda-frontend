import { Component, effect, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { costoEnvio } from '../../core/modelos/pedido';
import { CarritoService, MAXIMO_POR_PRODUCTO } from '../../core/servicios/carrito.service';
import { InterfazService } from '../../core/servicios/interfaz.service';
import { duracion } from '../../core/utilidades/movimiento';
import { PesosPipe } from '../../core/utilidades/formato';
import { ArteCarta } from '../arte-carta/arte-carta';
import { CicloCapa } from '../estado-capa';

@Component({
  selector: 'app-cajon-carrito',
  imports: [ArteCarta, PesosPipe],
  template: `
    @if (ciclo.visible) {
      <div class="capa-cajon" [attr.data-state]="ciclo.estado()" (keydown.escape)="interfaz.cerrarCarrito()">
        <div class="fondo" (click)="interfaz.cerrarCarrito()"></div>
        <aside class="cajon" role="dialog" aria-modal="true" aria-labelledby="titulo-carrito" tabindex="-1">
          <header class="d-flex justify-content-between align-items-center p-4 pb-3 border-bottom border-secondary-subtle">
            <div>
              <p class="eyebrow mb-1">Tu bóveda</p>
              <h2 class="h3 m-0" id="titulo-carrito">Carrito</h2>
            </div>
            <button type="button" class="btn btn-fantasma" aria-label="Cerrar carrito" (click)="interfaz.cerrarCarrito()">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
            </button>
          </header>
          <div class="flex-grow-1 overflow-auto px-4 py-3">
            @for (linea of carrito.lineas(); track linea.producto.id) {
              <div class="colapsable" [class.saliendo]="saliendo().has(linea.producto.id)">
                <div>
                  <div class="linea">
                    <app-arte-carta class="mini" [ilustracion]="linea.producto.ilustracion" [imagen]="linea.producto.imagenUrl" [nombre]="linea.producto.nombre" [rareza]="linea.producto.rareza" />
                    <div class="flex-grow-1 min-w-0">
                      <p class="m-0 fw-semibold text-truncate">{{ linea.producto.nombre }}</p>
                      <p class="m-0 small mono texto-2">{{ linea.producto.precio | pesos }} c/u</p>
                      <div class="cantidad mt-2" role="group" [attr.aria-label]="'Cantidad de ' + linea.producto.nombre">
                        <button type="button" class="btn btn-borde btn-sm" aria-label="Quitar una" (click)="cambiar(linea.producto.id, linea.cantidad - 1)">−</button>
                        <span class="mono" aria-live="polite">{{ linea.cantidad }}</span>
                        <button type="button" class="btn btn-borde btn-sm" aria-label="Agregar una" [disabled]="linea.cantidad >= tope(linea.producto.stock)" (click)="cambiar(linea.producto.id, linea.cantidad + 1)">+</button>
                      </div>
                    </div>
                    <div class="text-end">
                      <p class="m-0 mono">{{ linea.producto.precio * linea.cantidad | pesos }}</p>
                      <button type="button" class="btn btn-fantasma btn-sm mt-2" (click)="quitar(linea.producto.id)">Quitar</button>
                    </div>
                  </div>
                </div>
              </div>
            } @empty {
              <div class="vacio">
                <p class="mb-3">Tu carrito está vacío.</p>
                <button type="button" class="btn btn-borde" (click)="ir('/tienda')">Ver el catálogo</button>
              </div>
            }
          </div>
          @if (carrito.lineas().length) {
            <footer class="p-4 border-top border-secondary-subtle">
              <dl class="m-0">
                <div class="dl-fila"><dt>Subtotal</dt><dd class="mono">{{ carrito.subtotal() | pesos }}</dd></div>
                <div class="dl-fila"><dt>Despacho estimado</dt><dd class="mono">{{ envio() === 0 ? 'Gratis' : (envio() | pesos) }}</dd></div>
              </dl>
              <p class="small texto-3 mt-2">El precio final lo confirma la tienda al crear el pedido.</p>
              <button type="button" class="btn btn-acento w-100 mt-2" (click)="ir('/tienda/checkout')">Ir a pagar</button>
            </footer>
          }
        </aside>
      </div>
    }
  `,
  styles: `
    .linea { display: flex; gap: 0.85rem; align-items: center; padding-block: 0.75rem; border-bottom: 1px solid var(--border-subtle); }
    .mini { width: 56px; flex-shrink: 0; }
    .cantidad { display: inline-flex; align-items: center; gap: 0.6rem; }
    .cantidad .btn { width: 30px; padding-inline: 0; }
  `,
})
export class CajonCarrito {
  readonly carrito = inject(CarritoService);
  readonly interfaz = inject(InterfazService);
  private readonly router = inject(Router);
  readonly ciclo = new CicloCapa();
  readonly saliendo = signal(new Set<number>());

  constructor() {
    effect(() => {
      if (this.interfaz.carritoAbierto()) {
        this.ciclo.abrir();
        document.body.dataset['cajon'] = 'open';
      } else {
        this.ciclo.cerrar();
        delete document.body.dataset['cajon'];
      }
    });
  }

  envio(): number {
    return costoEnvio('DESPACHO', this.carrito.subtotal());
  }

  tope(stock: number): number {
    return Math.min(MAXIMO_POR_PRODUCTO, stock);
  }

  cambiar(id: number, cantidad: number): void {
    if (cantidad <= 0) {
      this.quitar(id);
      return;
    }
    this.carrito.cambiarCantidad(id, cantidad);
  }

  /** La fila se colapsa primero y se elimina del carrito cuando termina la animación. */
  quitar(id: number): void {
    this.saliendo.update((s) => new Set(s).add(id));
    setTimeout(() => {
      this.carrito.quitar(id);
      this.saliendo.update((s) => {
        const copia = new Set(s);
        copia.delete(id);
        return copia;
      });
    }, duracion('dur-base'));
  }

  ir(ruta: string): void {
    this.interfaz.cerrarCarrito();
    this.router.navigateByUrl(ruta);
  }
}
