import { Component, DestroyRef, inject, signal } from '@angular/core';
import { NavigationCancel, NavigationEnd, NavigationError, NavigationStart, Router } from '@angular/router';

/** Línea fina superior que recorre la pantalla en cada navegación. */
@Component({
  selector: 'app-barra-progreso',
  template: `<div class="barra" [attr.data-fase]="fase()" aria-hidden="true"></div>`,
  styles: `
    .barra {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      z-index: 2200;
      height: 2px;
      background: linear-gradient(90deg, var(--accent), var(--accent-2));
      transform: scaleX(0);
      transform-origin: left;
      opacity: 0;
    }
    .barra[data-fase='cargando'] {
      opacity: 1;
      transform: scaleX(0.7);
      transition: transform var(--dur-slow) var(--ease-out-expo);
    }
    .barra[data-fase='listo'] {
      opacity: 0;
      transform: scaleX(1);
      transition:
        transform var(--dur-fast) var(--ease-out-expo),
        opacity var(--dur-base) var(--ease-in-exit) var(--dur-fast);
    }
  `,
})
export class BarraProgreso {
  readonly fase = signal<'quieto' | 'cargando' | 'listo'>('quieto');

  constructor() {
    const suscripcion = inject(Router).events.subscribe((evento) => {
      if (evento instanceof NavigationStart) {
        this.fase.set('quieto');
        requestAnimationFrame(() => this.fase.set('cargando'));
      } else if (
        evento instanceof NavigationEnd ||
        evento instanceof NavigationCancel ||
        evento instanceof NavigationError
      ) {
        this.fase.set('listo');
      }
    });
    inject(DestroyRef).onDestroy(() => suscripcion.unsubscribe());
  }
}
