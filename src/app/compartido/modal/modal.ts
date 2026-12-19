import { Component, ElementRef, booleanAttribute, effect, input, output, viewChild } from '@angular/core';

import { CicloCapa } from '../estado-capa';

let contador = 0;

@Component({
  selector: 'app-modal',
  template: `
    @if (ciclo.visible) {
      <div class="capa-modal" [attr.data-state]="ciclo.estado()" (keydown.escape)="pedirCierre()">
        <div class="fondo" (click)="pedirCierre()"></div>
        <section
          #dialogo
          class="dialogo"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="idTitulo"
          [style.width]="ancho()"
          tabindex="-1"
        >
          <header class="d-flex align-items-start justify-content-between gap-3 p-4 pb-2">
            <div>
              @if (eyebrow()) {
                <p class="eyebrow mb-1">{{ eyebrow() }}</p>
              }
              <h2 class="h3 m-0" [id]="idTitulo">{{ titulo() }}</h2>
            </div>
            <button type="button" class="btn btn-fantasma btn-sm" aria-label="Cerrar" (click)="pedirCierre()">
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
            </button>
          </header>
          <div class="px-4 pb-4 escalonado">
            <ng-content />
          </div>
        </section>
      </div>
    }
  `,
})
export class Modal {
  readonly abierto = input(false, { transform: booleanAttribute });
  readonly titulo = input('');
  readonly eyebrow = input('');
  readonly ancho = input<string | null>(null);
  readonly cerrado = output<void>();

  readonly idTitulo = `modal-titulo-${++contador}`;
  readonly ciclo = new CicloCapa();
  private readonly dialogo = viewChild<ElementRef<HTMLElement>>('dialogo');
  private enfocadoAntes: HTMLElement | null = null;

  constructor() {
    effect(() => {
      if (this.abierto()) {
        this.enfocadoAntes = document.activeElement as HTMLElement | null;
        this.ciclo.abrir();
      } else {
        this.ciclo.cerrar();
        this.enfocadoAntes?.focus?.();
      }
    });
    effect(() => {
      if (this.ciclo.estado() === 'open') {
        this.dialogo()?.nativeElement.focus();
      }
    });
  }

  /** El padre decide: el modal avisa y el padre cambia `abierto`, así la salida siempre se anima. */
  pedirCierre(): void {
    this.cerrado.emit();
  }
}
