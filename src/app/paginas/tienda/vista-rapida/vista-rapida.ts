import { Component, ElementRef, effect, inject, input, output, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ArteCarta } from '../../../compartido/arte-carta/arte-carta';
import { Modal } from '../../../compartido/modal/modal';
import { Producto } from '../../../core/modelos/catalogo';
import { CarritoService } from '../../../core/servicios/carrito.service';
import { InterfazService } from '../../../core/servicios/interfaz.service';
import { EtiquetaPipe, PesosPipe } from '../../../core/utilidades/formato';
import { curva, duracion } from '../../../core/utilidades/movimiento';

/** Vista rápida: la ilustración vuela desde la tarjeta hasta el modal (FLIP). */
@Component({
  selector: 'app-vista-rapida',
  imports: [Modal, ArteCarta, RouterLink, PesosPipe, EtiquetaPipe],
  template: `
    <app-modal [abierto]="!!producto()" [titulo]="producto()?.nombre ?? ''" [eyebrow]="producto()?.edicion?.nombre ?? ''" ancho="min(760px, 100%)" (cerrado)="cerrado.emit()">
      @if (producto(); as p) {
        <div class="row g-4 align-items-start">
          <div class="col-sm-5">
            <div #arte><app-arte-carta [ilustracion]="p.ilustracion" [imagen]="p.imagenUrl" [nombre]="p.nombre" [rareza]="p.rareza" [tipo]="p.tipo | etiqueta" /></div>
          </div>
          <div class="col-sm-7">
            <div class="d-flex gap-2 mb-3">
              @if (p.tipo === 'CARTA') {
                <span [class]="'etiqueta rareza-' + p.rareza">{{ p.rareza | etiqueta }}</span>
              }
              <span class="etiqueta sin-punto">{{ p.tipo | etiqueta }}</span>
            </div>
            <p class="texto-2">{{ p.descripcion }}</p>
            <p class="precio fs-3 mb-1">{{ p.precio | pesos }}</p>
            <p class="small texto-3 mono">SKU {{ p.sku }} · {{ p.stock > 0 ? p.stock + ' disponibles' : 'Agotado' }}</p>
            <div class="d-flex flex-wrap gap-2 mt-3">
              <button type="button" class="btn btn-acento" [disabled]="p.stock === 0" (click)="agregar(p)">Agregar al carrito</button>
              <a class="btn btn-borde" [routerLink]="['/tienda', p.id]" (click)="cerrado.emit()">Ver detalle</a>
            </div>
          </div>
        </div>
      }
    </app-modal>
  `,
})
export class VistaRapida {
  readonly producto = input<Producto | null>(null);
  readonly origen = input<HTMLElement | null>(null);
  readonly cerrado = output<void>();

  private readonly arte = viewChild<ElementRef<HTMLElement>>('arte');
  private readonly carrito = inject(CarritoService);
  private readonly interfaz = inject(InterfazService);

  constructor() {
    effect(() => {
      const destino = this.arte()?.nativeElement;
      const origen = this.origen();
      if (!destino || !origen) {
        return;
      }
      requestAnimationFrame(() => this.volarDesde(origen.getBoundingClientRect(), destino));
    });
  }

  agregar(producto: Producto): void {
    this.carrito.agregar(producto);
    this.interfaz.avisarAgregado();
    this.cerrado.emit();
  }

  private volarDesde(desde: DOMRect, destino: HTMLElement): void {
    const hasta = destino.getBoundingClientRect();
    if (!hasta.width) {
      return;
    }
    const escala = desde.width / hasta.width;
    destino.animate(
      [
        { transformOrigin: 'top left', transform: `translate(${desde.left - hasta.left}px, ${desde.top - hasta.top}px) scale(${escala})` },
        { transformOrigin: 'top left', transform: 'none' },
      ],
      { duration: duracion('dur-slow'), easing: curva('ease-out-expo') },
    );
  }
}
