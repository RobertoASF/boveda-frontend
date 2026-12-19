import { Directive, ElementRef, afterRenderEffect, inject, input } from '@angular/core';

/**
 * Indicador deslizante para pestañas y navegación: mide offsetLeft/offsetWidth del elemento activo
 * y mueve la barra con transform. `activo` es el selector CSS del elemento seleccionado.
 */
@Directive({ selector: '[appIndicador]' })
export class Indicador {
  readonly appIndicador = input<unknown>();
  readonly activo = input('[aria-selected="true"], .activo');
  private readonly contenedor = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    afterRenderEffect(() => {
      this.appIndicador();
      this.posicionar();
    });
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(() => this.posicionar()).observe(this.contenedor);
    }
  }

  private posicionar(): void {
    const barra = this.contenedor.querySelector<HTMLElement>('.indicador');
    const activo = this.contenedor.querySelector<HTMLElement>(this.activo());
    if (!barra) {
      return;
    }
    if (!activo) {
      barra.style.opacity = '0';
      return;
    }
    barra.style.opacity = '1';
    barra.style.width = `${activo.offsetWidth}px`;
    barra.style.transform = `translateX(${activo.offsetLeft}px)`;
  }
}
