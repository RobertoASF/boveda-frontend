import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { Pestana, Pestanas } from '../../compartido/pestanas/pestanas';
import { ReportesModeracion } from './reportes';
import { ResumenModeracionPanel } from './resumen';
import { SancionesModeracion } from './sanciones';

@Component({
  selector: 'app-moderacion',
  imports: [Pestanas, ReportesModeracion, SancionesModeracion, ResumenModeracionPanel],
  template: `
    <section class="contenedor">
      <header class="encabezado-pagina">
        <p class="eyebrow">Equipo</p>
        <h1>Moderación</h1>
        <p>Revisa los reportes según las normas de la comunidad y aplica sanciones.</p>
      </header>
      <app-pestanas class="d-block mb-4" etiqueta="Moderación" [pestanas]="pestanas" [activa]="actual()" (cambio)="ir($event)" />
      <div role="tabpanel" [attr.aria-labelledby]="'tab-' + actual()" class="paso-adelante">
        @switch (actual()) {
          @case ('sanciones') { <app-sanciones-moderacion /> }
          @case ('resumen') { <app-resumen-moderacion /> }
          @default { <app-reportes-moderacion /> }
        }
      </div>
    </section>
  `,
})
export class Moderacion {
  readonly seccion = input<string | undefined>(undefined);
  private readonly router = inject(Router);
  readonly pestanas: Pestana[] = [
    { clave: 'reportes', texto: 'Reportes' },
    { clave: 'sanciones', texto: 'Sanciones' },
    { clave: 'resumen', texto: 'Resumen' },
  ];
  readonly actual = computed(() => (this.pestanas.some((p) => p.clave === this.seccion()) ? this.seccion()! : 'reportes'));

  ir(seccion: string): void {
    this.router.navigate([], { queryParams: { seccion } });
  }
}
