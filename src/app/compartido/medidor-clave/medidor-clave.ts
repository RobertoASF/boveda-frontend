import { Component, computed, input } from '@angular/core';

import { reglasClave } from '../../core/utilidades/validadores';

const REGLAS = ['al menos 8 caracteres', 'una mayúscula', 'una minúscula', 'un número', 'un carácter especial', 'sin espacios'];

/** Lista en vivo de las reglas de la clave, las mismas que valida ms-usuarios. */
@Component({
  selector: 'app-medidor-clave',
  template: `
    <ul class="reglas" aria-label="Requisitos de la clave">
      @for (regla of estado(); track regla.texto) {
        <li [class.cumple]="regla.cumple">
          <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true">
            @if (regla.cumple) {
              <path d="M5 12l5 5 9-10" />
            } @else {
              <circle cx="12" cy="12" r="5" />
            }
          </svg>
          {{ regla.texto }}
          <span class="visually-hidden">{{ regla.cumple ? 'cumplido' : 'pendiente' }}</span>
        </li>
      }
    </ul>
  `,
  styles: `
    .reglas { display: flex; flex-wrap: wrap; gap: 0.25rem 1rem; list-style: none; padding: 0; margin: 0.5rem 0 0; font-size: var(--text-xs); color: var(--ink-3); }
    .reglas li { display: inline-flex; align-items: center; gap: 0.3rem; transition: color var(--dur-fast) var(--ease-out-expo); }
    .reglas svg { fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; }
    .reglas li.cumple { color: var(--success); }
  `,
})
export class MedidorClave {
  readonly clave = input('');

  readonly estado = computed(() => {
    const clave = this.clave() ?? '';
    const fallas = clave ? reglasClave(clave) : REGLAS;
    return REGLAS.map((texto) => ({ texto, cumple: !fallas.includes(texto) }));
  });
}
