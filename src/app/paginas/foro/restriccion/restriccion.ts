import { Component, input } from '@angular/core';

import { Sancion } from '../../../core/modelos/moderacion';
import { FechaPipe } from '../../../core/utilidades/formato';

@Component({
  selector: 'app-aviso-restriccion',
  imports: [FechaPipe],
  template: `
    @if (sancion(); as s) {
      <div class="aviso aviso-peligro mb-3" role="alert">
        @if (s.tipo === 'BANEO') {
          <strong>Tu cuenta no puede publicar en el foro de forma permanente.</strong>
        } @else {
          <strong>Tu cuenta no puede publicar hasta el {{ s.fin | fecha }}.</strong>
        }
        <span class="d-block small">Motivo: {{ s.motivo }}. Puedes seguir leyendo los temas.</span>
      </div>
    }
  `,
})
export class AvisoRestriccion {
  readonly sancion = input<Sancion | null | undefined>(null);
}
