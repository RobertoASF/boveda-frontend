import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, of } from 'rxjs';

import { ErrorCampo } from '../../../compartido/error-campo/error-campo';
import { Modal } from '../../../compartido/modal/modal';
import { TipoContenido } from '../../../core/modelos/foro';
import { Norma } from '../../../core/modelos/moderacion';
import { AvisosService } from '../../../core/servicios/avisos.service';
import { ModeracionService } from '../../../core/servicios/moderacion.service';
import { EtiquetaPipe } from '../../../core/utilidades/formato';

export interface ObjetivoReporte {
  tipo: TipoContenido;
  id: number;
  resumen: string;
}

/** Reporte de un tema o comentario indicando la norma de la comunidad que infringe. */
@Component({
  selector: 'app-reportar',
  imports: [Modal, ReactiveFormsModule, ErrorCampo, EtiquetaPipe],
  template: `
    <app-modal [abierto]="!!objetivo()" titulo="Reportar contenido" [eyebrow]="(objetivo()?.tipo | etiqueta) ?? ''" ancho="min(560px, 100%)" (cerrado)="cerrado.emit()">
      <p class="small texto-2">"{{ objetivo()?.resumen }}"</p>
      <form [formGroup]="formulario" (ngSubmit)="enviar()" novalidate>
        <fieldset class="normas mb-3">
          <legend class="form-label">¿Qué norma infringe?</legend>
          @for (norma of normas(); track norma.id) {
            <label class="norma" [class.elegida]="formulario.controls.normaId.value === norma.id">
              <input type="radio" formControlName="normaId" [value]="norma.id" />
              <span><span class="mono small texto-3">{{ norma.codigo }}</span> {{ norma.titulo }}</span>
              <span class="small texto-3">{{ norma.descripcion }}</span>
            </label>
          }
          <app-error-campo [control]="formulario.controls.normaId" [enviado]="enviado()" [mensajes]="{ required: 'Elige una norma.' }" />
        </fieldset>
        <label class="form-label" for="detalle">Detalle (opcional)</label>
        <textarea id="detalle" class="form-control" rows="3" formControlName="detalle" maxlength="500"></textarea>
        <p class="small texto-3 text-end mono m-0">{{ largo() }}/500</p>
        <div class="d-flex justify-content-end gap-2 mt-3">
          <button type="button" class="btn btn-fantasma" (click)="cerrado.emit()">Cancelar</button>
          <button type="submit" class="btn btn-peligro" [disabled]="procesando()">Enviar reporte</button>
        </div>
      </form>
    </app-modal>
  `,
  styles: `
    .normas { border: 0; padding: 0; display: grid; gap: 0.5rem; max-height: 320px; overflow: auto; }
    .norma { display: grid; gap: 0.1rem; padding: 0.6rem 0.85rem; border: 1px solid var(--border-subtle); border-radius: var(--radius-card); cursor: pointer; transition: border-color var(--dur-fast) var(--ease-out-expo); }
    .norma input { position: absolute; opacity: 0; }
    .norma:focus-within { outline: 2px solid var(--accent); outline-offset: 2px; }
    .norma.elegida { border-color: var(--danger); background: var(--danger-soft); }
  `,
})
export class Reportar {
  readonly objetivo = input<ObjetivoReporte | null>(null);
  readonly cerrado = output<void>();
  private readonly moderacion = inject(ModeracionService);
  private readonly avisos = inject(AvisosService);
  readonly enviado = signal(false);
  readonly procesando = signal(false);
  readonly normas = toSignal(this.moderacion.normas().pipe(catchError(() => of([] as Norma[]))), { initialValue: [] as Norma[] });

  readonly formulario = inject(FormBuilder).group({
    normaId: [null as number | null, [Validators.required]],
    detalle: ['', [Validators.maxLength(500)]],
  });
  private readonly detalle = toSignal(this.formulario.controls.detalle.valueChanges, { initialValue: '' });
  readonly largo = computed(() => (this.detalle() ?? '').length);

  constructor() {
    effect(() => {
      if (this.objetivo()) {
        this.formulario.reset({ normaId: null, detalle: '' });
        this.enviado.set(false);
      }
    });
  }

  enviar(): void {
    this.enviado.set(true);
    const objetivo = this.objetivo();
    if (this.formulario.invalid || !objetivo) {
      return;
    }
    const { normaId, detalle } = this.formulario.getRawValue();
    this.procesando.set(true);
    this.moderacion
      .reportar({ tipoContenido: objetivo.tipo, contenidoId: objetivo.id, normaId: normaId!, detalle: detalle?.trim() || null })
      .subscribe({
        next: () => {
          this.procesando.set(false);
          this.avisos.exito('Gracias. El equipo de moderación revisará tu reporte.');
          this.cerrado.emit();
        },
        error: () => this.procesando.set(false),
      });
  }
}
