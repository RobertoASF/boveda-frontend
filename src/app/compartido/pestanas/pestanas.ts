import { Component, input, output } from '@angular/core';

import { Indicador } from '../indicador/indicador';

export interface Pestana {
  clave: string;
  texto: string;
}

/** Pestañas con indicador deslizante. El padre guarda la pestaña activa (en la query de la ruta). */
@Component({
  selector: 'app-pestanas',
  imports: [Indicador],
  template: `
    <div class="pestanas" role="tablist" [attr.aria-label]="etiqueta()" [appIndicador]="activa()">
      @for (p of pestanas(); track p.clave) {
        <button type="button" role="tab" [id]="'tab-' + p.clave" [attr.aria-selected]="p.clave === activa()" (click)="cambio.emit(p.clave)">{{ p.texto }}</button>
      }
      <span class="indicador"></span>
    </div>
  `,
})
export class Pestanas {
  readonly pestanas = input.required<Pestana[]>();
  readonly activa = input.required<string>();
  readonly etiqueta = input('Secciones');
  readonly cambio = output<string>();
}
