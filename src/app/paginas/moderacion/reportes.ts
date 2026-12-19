import { Component, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, merge, of, switchMap, Subject } from 'rxjs';

import { ErrorCampo } from '../../compartido/error-campo/error-campo';
import { Modal } from '../../compartido/modal/modal';
import { AccionReporte, EstadoReporte, Reporte, TIPOS_SANCION, TipoSancion } from '../../core/modelos/moderacion';
import { AvisosService } from '../../core/servicios/avisos.service';
import { ModeracionService } from '../../core/servicios/moderacion.service';
import { SesionService } from '../../core/servicios/sesion.service';
import { EtiquetaPipe, FechaPipe } from '../../core/utilidades/formato';

@Component({
  selector: 'app-reportes-moderacion',
  imports: [ReactiveFormsModule, RouterLink, Modal, ErrorCampo, FechaPipe, EtiquetaPipe],
  template: `
    <div class="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="Estado de los reportes">
      @for (e of estados; track e) {
        <button type="button" class="btn btn-sm" [class.btn-acento]="estado() === e" [class.btn-borde]="estado() !== e" [attr.aria-pressed]="estado() === e" (click)="estado.set(e)">{{ e | etiqueta }}</button>
      }
    </div>
    <div class="d-grid gap-3">
      @for (r of reportes(); track r.id) {
        <article class="panel">
          <div class="d-flex flex-wrap justify-content-between gap-2">
            <div>
              <p class="m-0 small texto-3"><span class="mono">#{{ r.id }}</span> · {{ r.tipoContenido | etiqueta }} de <strong class="texto-2">{{ r.autorNombre }}</strong> · reportado por {{ r.reportanteNombre }} · {{ r.fechaCreacion | fecha }}</p>
              <h3 class="h6 mt-1 mb-1"><a [routerLink]="['/foro/temas', r.temaId]">{{ r.tituloTema }}</a></h3>
            </div>
            <span [class]="'etiqueta estado-' + r.estado">{{ r.estado | etiqueta }}</span>
          </div>
          <blockquote class="cita">{{ r.extracto }}</blockquote>
          <p class="small m-0"><span class="mono texto-3">{{ r.norma.codigo }}</span> {{ r.norma.titulo }} · sugerida: {{ r.norma.sancionSugerida | etiqueta }}</p>
          @if (r.detalle) { <p class="small texto-2 m-0 mt-1">Detalle: {{ r.detalle }}</p> }
          @if (r.estado === 'PENDIENTE') {
            <div class="text-end mt-2"><button type="button" class="btn btn-acento btn-sm" (click)="abrir(r)">Resolver</button></div>
          } @else {
            <p class="small texto-3 m-0 mt-2">{{ r.moderadorNombre }} · {{ r.fechaResolucion | fecha }} · {{ r.resolucion }}</p>
          }
        </article>
      } @empty {
        <p class="vacio">No hay reportes {{ (estado() | etiqueta).toLowerCase() }}s.</p>
      }
    </div>

    <app-modal [abierto]="!!seleccionado()" titulo="Resolver reporte" [eyebrow]="'Reporte #' + (seleccionado()?.id ?? '')" ancho="min(560px, 100%)" (cerrado)="seleccionado.set(null)">
      <form [formGroup]="formulario" (ngSubmit)="resolver()" novalidate>
        <fieldset class="mb-3 border-0 p-0">
          <legend class="form-label">Acción sobre el contenido</legend>
          <div class="form-check">
            <input class="form-check-input" type="radio" id="accion-ocultar" formControlName="accion" value="OCULTAR" />
            <label class="form-check-label" for="accion-ocultar">Ocultar el contenido (cierra los demás reportes sobre él)</label>
          </div>
          <div class="form-check">
            <input class="form-check-input" type="radio" id="accion-descartar" formControlName="accion" value="DESCARTAR" />
            <label class="form-check-label" for="accion-descartar">Descartar el reporte</label>
          </div>
        </fieldset>
        @if (formulario.controls.accion.value === 'OCULTAR') {
          <div class="row g-3 mb-3">
            <div class="col-sm-7">
              <label class="form-label" for="sancion">Sanción al autor</label>
              <select id="sancion" class="form-select" formControlName="sancion">
                <option [ngValue]="null">Sin sanción</option>
                @for (t of tiposSancion(); track t.valor) {
                  <option [ngValue]="t.valor">{{ t.nombre }}</option>
                }
              </select>
            </div>
            @if (formulario.controls.sancion.value === 'SUSPENSION') {
              <div class="col-sm-5">
                <label class="form-label" for="dias">Días</label>
                <input id="dias" type="number" class="form-control" formControlName="dias" min="1" max="90" />
                <app-error-campo [control]="formulario.controls.dias" [enviado]="enviado()" />
              </div>
            }
          </div>
        }
        <label class="form-label" for="comentario">Comentario de la resolución</label>
        <textarea id="comentario" class="form-control" rows="3" formControlName="comentario" maxlength="500"></textarea>
        <app-error-campo [control]="formulario.controls.comentario" [enviado]="enviado()" />
        <div class="d-flex justify-content-end gap-2 mt-3">
          <button type="button" class="btn btn-fantasma" (click)="seleccionado.set(null)">Cancelar</button>
          <button type="submit" class="btn btn-acento" [disabled]="procesando()">Confirmar</button>
        </div>
      </form>
    </app-modal>
  `,
  styles: `
    .cita { margin: 0.75rem 0; padding: 0.6rem 0.9rem; border-left: 3px solid var(--border-strong); background: var(--surface-2); border-radius: var(--radius-btn); color: var(--ink-2); white-space: pre-line; overflow-wrap: anywhere; }
  `,
})
export class ReportesModeracion {
  private readonly moderacion = inject(ModeracionService);
  private readonly avisos = inject(AvisosService);
  private readonly sesion = inject(SesionService);
  readonly estados: EstadoReporte[] = ['PENDIENTE', 'RESUELTO', 'DESCARTADO'];
  readonly estado = signal<EstadoReporte>('PENDIENTE');
  readonly seleccionado = signal<Reporte | null>(null);
  readonly enviado = signal(false);
  readonly procesando = signal(false);
  private readonly recargar = new Subject<void>();

  readonly reportes = toSignal(
    merge(toObservable(this.estado), this.recargar).pipe(
      switchMap(() => this.moderacion.reportes(this.estado()).pipe(catchError(() => of([] as Reporte[])))),
    ),
    { initialValue: [] as Reporte[] },
  );

  /** El baneo solo lo aplica un administrador, igual que en ms-moderacion. */
  tiposSancion() {
    return this.sesion.esAdmin() ? TIPOS_SANCION : TIPOS_SANCION.filter((t) => t.valor !== 'BANEO');
  }

  readonly formulario = inject(FormBuilder).group({
    accion: ['OCULTAR' as AccionReporte, [Validators.required]],
    sancion: [null as TipoSancion | null],
    dias: [7 as number | null, [Validators.min(1), Validators.max(90)]],
    comentario: ['', [Validators.required, Validators.maxLength(500)]],
  });

  abrir(reporte: Reporte): void {
    this.enviado.set(false);
    const sugerida = reporte.norma.sancionSugerida;
    this.formulario.reset({
      accion: 'OCULTAR',
      sancion: sugerida === 'BANEO' && !this.sesion.esAdmin() ? 'SUSPENSION' : sugerida,
      dias: 7,
      comentario: '',
    });
    this.seleccionado.set(reporte);
  }

  resolver(): void {
    this.enviado.set(true);
    const reporte = this.seleccionado();
    if (this.formulario.invalid || !reporte) {
      return;
    }
    const d = this.formulario.getRawValue();
    const sancion = d.accion === 'OCULTAR' ? d.sancion : null;
    this.procesando.set(true);
    this.moderacion
      .resolver(reporte.id, { accion: d.accion!, sancion, dias: sancion === 'SUSPENSION' ? d.dias : null, comentario: d.comentario!.trim() })
      .subscribe({
        next: (r) => {
          this.procesando.set(false);
          this.seleccionado.set(null);
          const extra = r.reportesCerrados > 1 ? ` Se cerraron ${r.reportesCerrados} reportes.` : '';
          this.avisos.exito(`Reporte resuelto.${r.sancion ? ' Sanción aplicada a ' + r.sancion.usuarioNombre + '.' : ''}${extra}`);
          this.recargar.next();
        },
        error: () => this.procesando.set(false),
      });
  }
}
