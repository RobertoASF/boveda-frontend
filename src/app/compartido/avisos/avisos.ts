import { Component, inject } from '@angular/core';

import { AvisosService } from '../../core/servicios/avisos.service';

@Component({
  selector: 'app-avisos',
  template: `
    <div class="pila-avisos" aria-live="polite" aria-atomic="false">
      @for (aviso of avisos.avisos(); track aviso.id) {
        <div
          class="aviso-toast"
          [class]="'aviso-toast tipo-' + aviso.tipo"
          role="status"
        >
          <p class="m-0">{{ aviso.texto }}</p>
          <button type="button" class="btn btn-fantasma btn-sm" aria-label="Cerrar aviso" (click)="avisos.cerrar(aviso.id)">
            <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
          </button>
          <span class="drenaje" (animationend)="avisos.cerrar(aviso.id)"></span>
        </div>
      }
    </div>
  `,
  styles: `
    .pila-avisos {
      position: fixed;
      right: 1rem;
      bottom: 1rem;
      z-index: 2100;
      display: grid;
      gap: 0.5rem;
      width: min(380px, calc(100vw - 2rem));
    }
    .aviso-toast {
      position: relative;
      display: flex;
      align-items: flex-start;
      gap: 0.75rem;
      justify-content: space-between;
      padding: 0.85rem 0.75rem 1rem 1rem;
      overflow: hidden;
      background: var(--surface-2);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-card);
      box-shadow: var(--shadow-float);
      animation: entrada-aviso var(--dur-base) var(--ease-spring) both;
    }
    .tipo-exito { border-left: 3px solid var(--success); }
    .tipo-error { border-left: 3px solid var(--danger); }
    .tipo-info { border-left: 3px solid var(--accent); }
    .drenaje {
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 2px;
      background: var(--accent);
      transform-origin: left;
      animation: drenar var(--dur-toast) linear forwards;
    }
    .tipo-error .drenaje { background: var(--danger); }
    .tipo-exito .drenaje { background: var(--success); }
    .aviso-toast:hover .drenaje { animation-play-state: paused; }
    @keyframes entrada-aviso {
      from { opacity: 0; transform: translateY(12px) scale(0.96); }
    }
  `,
})
export class Avisos {
  readonly avisos = inject(AvisosService);
}
