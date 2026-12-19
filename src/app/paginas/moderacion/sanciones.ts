import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Subject, catchError, of, startWith, switchMap } from 'rxjs';

import { Sancion } from '../../core/modelos/moderacion';
import { AvisosService } from '../../core/servicios/avisos.service';
import { ModeracionService } from '../../core/servicios/moderacion.service';
import { SesionService } from '../../core/servicios/sesion.service';
import { EtiquetaPipe, FechaPipe } from '../../core/utilidades/formato';

@Component({
  selector: 'app-sanciones-moderacion',
  imports: [FechaPipe, EtiquetaPipe],
  template: `
    <div class="form-check form-switch mb-3">
      <input id="solo-vigentes" class="form-check-input" type="checkbox" [checked]="soloVigentes()" (change)="soloVigentes.set($any($event.target).checked)" />
      <label class="form-check-label" for="solo-vigentes">Solo vigentes</label>
    </div>
    <div class="panel p-0 tabla-responsive">
      <table class="table align-middle m-0">
        <thead>
          <tr><th>Usuario</th><th>Tipo</th><th>Motivo</th><th>Periodo</th><th>Moderador</th><th class="text-end">Acción</th></tr>
        </thead>
        <tbody>
          @for (s of filtradas(); track s.id) {
            <tr>
              <td>{{ s.usuarioNombre }} <span class="small texto-3 mono">#{{ s.usuarioId }}</span></td>
              <td><span [class]="'etiqueta estado-' + s.tipo">{{ s.tipo | etiqueta }}</span></td>
              <td class="small">{{ s.motivo }}</td>
              <td class="small mono">{{ s.inicio | fecha: true }}{{ s.fin ? ' → ' + (s.fin | fecha: true) : s.tipo === 'BANEO' ? ' → permanente' : '' }}</td>
              <td class="small">{{ s.moderadorNombre }}</td>
              <td class="text-end">
                @if (s.vigente && (s.tipo !== 'BANEO' || sesion.esAdmin())) {
                  <button type="button" class="btn btn-borde btn-sm" (click)="levantar(s)">Levantar</button>
                } @else if (s.fechaLevantada) {
                  <span class="small texto-3">Levantada {{ s.fechaLevantada | fecha: true }}</span>
                } @else if (!s.vigente) {
                  <span class="small texto-3">Cumplida</span>
                }
              </td>
            </tr>
          } @empty {
            <tr><td colspan="6" class="vacio">No hay sanciones para mostrar.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class SancionesModeracion {
  readonly sesion = inject(SesionService);
  private readonly moderacion = inject(ModeracionService);
  private readonly avisos = inject(AvisosService);
  private readonly recargar = new Subject<void>();
  readonly soloVigentes = signal(true);

  readonly sanciones = toSignal(
    this.recargar.pipe(
      startWith(undefined),
      switchMap(() => this.moderacion.sanciones().pipe(catchError(() => of([] as Sancion[])))),
    ),
    { initialValue: [] as Sancion[] },
  );

  filtradas(): Sancion[] {
    return this.soloVigentes() ? this.sanciones().filter((s) => s.vigente) : this.sanciones();
  }

  levantar(sancion: Sancion): void {
    this.moderacion.levantar(sancion.id).subscribe({
      next: () => {
        this.avisos.exito(`Sanción de ${sancion.usuarioNombre} levantada.`);
        this.recargar.next();
      },
      error: () => undefined,
    });
  }
}
