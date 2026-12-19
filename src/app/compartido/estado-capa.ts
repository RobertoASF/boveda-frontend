import { DestroyRef, inject, signal } from '@angular/core';

import { duracion } from '../core/utilidades/movimiento';

export type EstadoCapa = 'closed' | 'opening' | 'open' | 'closing';

/**
 * Ciclo de vida closed -> opening -> open -> closing -> closed para modales y paneles.
 * El DOM se mantiene hasta que termina la transición de salida y recién entonces se desmonta.
 */
export class CicloCapa {
  readonly estado = signal<EstadoCapa>('closed');
  private temporizador: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.temporizador));
  }

  abrir(): void {
    if (this.estado() === 'open' || this.estado() === 'opening') {
      return;
    }
    clearTimeout(this.temporizador);
    this.estado.set('opening');
    // Dos cuadros: el primero monta el DOM en su estado inicial, el segundo dispara la transición.
    requestAnimationFrame(() => requestAnimationFrame(() => this.estado.set('open')));
  }

  cerrar(): void {
    if (this.estado() === 'closed' || this.estado() === 'closing') {
      return;
    }
    this.estado.set('closing');
    clearTimeout(this.temporizador);
    this.temporizador = setTimeout(() => this.estado.set('closed'), duracion('dur-base') + 40);
  }

  get visible(): boolean {
    return this.estado() !== 'closed';
  }
}
