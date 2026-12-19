import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { catchError, of } from 'rxjs';

import { ResumenModeracion } from '../../core/modelos/moderacion';
import { ModeracionService } from '../../core/servicios/moderacion.service';

@Component({
  selector: 'app-resumen-moderacion',
  template: `
    @if (resumen(); as r) {
      <div class="cuadricula-metricas mb-4">
        <div class="panel metrica"><span class="valor">{{ r.reportesPendientes }}</span><span class="nombre">Reportes pendientes</span></div>
        <div class="panel metrica"><span class="valor">{{ r.reportesResueltos }}</span><span class="nombre">Resueltos</span></div>
        <div class="panel metrica"><span class="valor">{{ r.reportesDescartados }}</span><span class="nombre">Descartados</span></div>
        <div class="panel metrica"><span class="valor">{{ r.sancionesVigentes['SUSPENSION'] ?? 0 }}</span><span class="nombre">Suspensiones vigentes</span></div>
        <div class="panel metrica"><span class="valor">{{ r.sancionesVigentes['BANEO'] ?? 0 }}</span><span class="nombre">Baneos vigentes</span></div>
      </div>
      <div class="panel">
        <h2 class="h5">Reportes por norma</h2>
        @for (n of r.reportesPorNorma; track n.codigo) {
          <div class="barra-fila">
            <span class="mono small">{{ n.codigo }}</span>
            <span class="pista-barra"><span class="relleno-barra" [style.transform]="'scaleX(' + n.cantidad / maximo() + ')'"></span></span>
            <span class="mono small text-end">{{ n.cantidad }}</span>
          </div>
        } @empty {
          <p class="texto-3 m-0">Aún no hay reportes.</p>
        }
      </div>
    } @else {
      <div class="esqueleto" style="height: 200px"></div>
    }
  `,
  styles: `
    .barra-fila { display: grid; grid-template-columns: 90px 1fr 40px; align-items: center; gap: 0.75rem; padding-block: 0.35rem; }
    .pista-barra { height: 8px; border-radius: var(--radius-btn); background: var(--surface-3); overflow: hidden; }
    .relleno-barra { display: block; height: 100%; background: var(--accent); transform-origin: left; transition: transform var(--dur-slow) var(--ease-out-expo); }
  `,
})
export class ResumenModeracionPanel {
  readonly resumen = toSignal(inject(ModeracionService).resumen().pipe(catchError(() => of(null as ResumenModeracion | null))));
  readonly maximo = computed(() => Math.max(1, ...(this.resumen()?.reportesPorNorma ?? []).map((n) => n.cantidad)));
}
