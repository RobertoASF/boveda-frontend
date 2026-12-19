import { Component, ElementRef, inject, input, output, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Producto } from '../../core/modelos/catalogo';
import { CarritoService } from '../../core/servicios/carrito.service';
import { InterfazService } from '../../core/servicios/interfaz.service';
import { volar } from '../../core/utilidades/flip';
import { EtiquetaPipe, PesosPipe } from '../../core/utilidades/formato';
import { ArteCarta } from '../arte-carta/arte-carta';
import { Inclinacion } from '../inclinacion/inclinacion';

@Component({
  selector: 'app-tarjeta-producto',
  imports: [RouterLink, ArteCarta, Inclinacion, PesosPipe, EtiquetaPipe],
  template: `
    <article class="tarjeta" [class.en-lista]="lista()">
      <button type="button" class="arte-boton" (click)="vistaRapida.emit(arte)" [attr.aria-label]="'Vista rápida de ' + producto().nombre">
        <div #arte class="arte-envoltura" appInclinacion>
          <app-arte-carta
            [ilustracion]="producto().ilustracion"
            [imagen]="producto().imagenUrl"
            [nombre]="producto().nombre"
            [rareza]="producto().rareza"
            [tipo]="producto().tipo | etiqueta"
          />
        </div>
      </button>
      <div class="cuerpo">
        <div class="d-flex flex-wrap gap-2 mb-2">
          @if (producto().tipo === 'CARTA') {
            <span class="etiqueta" [class]="'etiqueta rareza-' + producto().rareza">{{ producto().rareza | etiqueta }}</span>
          }
          <span class="etiqueta sin-punto">{{ producto().edicion.nombre }}</span>
        </div>
        <h3 class="titulo"><a [routerLink]="['/tienda', producto().id]">{{ producto().nombre }}</a></h3>
        @if (lista()) {
          <p class="texto-2 small mb-2">{{ producto().descripcion }}</p>
        }
        <div class="pie">
          <div>
            <span class="precio">{{ producto().precio | pesos }}</span>
            <span class="d-block small mono" [class.texto-3]="producto().stock > 0" [class.agotado]="producto().stock === 0">
              {{ producto().stock > 0 ? producto().stock + ' disponibles' : 'Agotado' }}
            </span>
          </div>
          <button
            type="button"
            class="btn btn-acento btn-sm"
            [disabled]="producto().stock === 0"
            (click)="agregar()"
            [attr.aria-label]="'Agregar ' + producto().nombre + ' al carrito'"
          >
            Agregar
          </button>
        </div>
      </div>
    </article>
  `,
  styles: `
    .tarjeta {
      height: 100%;
      display: flex;
      flex-direction: column;
      background: var(--surface-1);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-card);
      padding: 0.85rem;
      transition: border-color var(--dur-base) var(--ease-out-expo), transform var(--dur-base) var(--ease-out-expo);
    }
    .tarjeta:hover { border-color: var(--border-strong); }
    .tarjeta.en-lista { flex-direction: row; gap: 1.25rem; align-items: center; }
    .tarjeta.en-lista .arte-boton { width: 120px; flex-shrink: 0; }
    .arte-boton { background: none; border: 0; padding: 0; border-radius: var(--radius-card); }
    .arte-envoltura { border-radius: var(--radius-card); overflow: hidden; }
    .cuerpo { display: flex; flex-direction: column; flex: 1; padding-top: 0.85rem; }
    .titulo { font-size: var(--text-base); font-family: var(--font-body); font-weight: 600; letter-spacing: 0; }
    .titulo a { color: var(--ink-1); }
    .titulo a:hover { color: var(--accent); }
    .pie { margin-top: auto; display: flex; align-items: end; justify-content: space-between; gap: 0.5rem; }
    .precio { font-size: var(--text-lg); font-weight: 600; }
    .agotado { color: var(--danger); }
  `,
})
export class TarjetaProducto {
  readonly producto = input.required<Producto>();
  readonly lista = input(false);
  readonly vistaRapida = output<HTMLElement>();

  readonly arte = viewChild<ElementRef<HTMLElement>>('arte');
  private readonly carrito = inject(CarritoService);
  private readonly interfaz = inject(InterfazService);

  agregar(): void {
    this.carrito.agregar(this.producto());
    const destino = document.querySelector('.badge-carrito');
    const origen = this.arte()?.nativeElement;
    if (origen && destino) {
      volar(origen, destino, () => this.interfaz.avisarAgregado());
    } else {
      this.interfaz.avisarAgregado();
    }
  }
}
