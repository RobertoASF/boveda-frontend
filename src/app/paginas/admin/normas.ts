import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, catchError, of, startWith, switchMap } from 'rxjs';

import { ErrorCampo } from '../../compartido/error-campo/error-campo';
import { Modal } from '../../compartido/modal/modal';
import { Norma, TIPOS_SANCION, TipoSancion } from '../../core/modelos/moderacion';
import { AvisosService } from '../../core/servicios/avisos.service';
import { ModeracionService } from '../../core/servicios/moderacion.service';
import { EtiquetaPipe } from '../../core/utilidades/formato';
import { PATRON_CODIGO_NORMA } from '../../core/utilidades/validadores';

@Component({
  selector: 'app-normas-admin',
  imports: [ReactiveFormsModule, Modal, ErrorCampo, EtiquetaPipe],
  template: `
    <div class="d-flex justify-content-end mb-3"><button type="button" class="btn btn-acento" (click)="nueva()">Nueva norma</button></div>
    <div class="d-grid gap-3">
      @for (n of normas(); track n.id) {
        <article class="panel d-flex flex-wrap justify-content-between gap-3" [class.texto-3]="!n.activa">
          <div class="flex-grow-1">
            <p class="m-0 small"><span class="mono">{{ n.codigo }}</span> · sugerida: {{ n.sancionSugerida | etiqueta }}{{ n.activa ? '' : ' · inactiva' }}</p>
            <h3 class="h6 my-1">{{ n.titulo }}</h3>
            <p class="small texto-2 m-0">{{ n.descripcion }}</p>
          </div>
          <div><button type="button" class="btn btn-fantasma btn-sm" (click)="editar(n)">Editar</button></div>
        </article>
      } @empty {
        <p class="vacio">Sin normas.</p>
      }
    </div>

    <app-modal [abierto]="abierto()" [titulo]="editando() ? 'Editar norma' : 'Nueva norma'" ancho="min(600px, 100%)" (cerrado)="abierto.set(false)">
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <div class="row g-3">
          <div class="col-sm-4">
            <label class="form-label" for="n-codigo">Código</label>
            <input id="n-codigo" class="form-control mono" formControlName="codigo" />
            <app-error-campo [control]="formulario.controls.codigo" [enviado]="enviado()" [mensajes]="{ pattern: 'Mayúsculas, números o guiones (2 a 20).' }" />
          </div>
          <div class="col-sm-8">
            <label class="form-label" for="n-titulo">Título</label>
            <input id="n-titulo" class="form-control" formControlName="titulo" />
            <app-error-campo [control]="formulario.controls.titulo" [enviado]="enviado()" />
          </div>
          <div class="col-12">
            <label class="form-label" for="n-descripcion">Descripción</label>
            <textarea id="n-descripcion" class="form-control" rows="3" formControlName="descripcion" maxlength="500"></textarea>
            <app-error-campo [control]="formulario.controls.descripcion" [enviado]="enviado()" />
          </div>
          <div class="col-sm-6">
            <label class="form-label" for="n-sancion">Sanción sugerida</label>
            <select id="n-sancion" class="form-select" formControlName="sancionSugerida">
              @for (t of tipos; track t.valor) { <option [value]="t.valor">{{ t.nombre }}</option> }
            </select>
          </div>
          <div class="col-sm-6 d-flex align-items-end">
            <div class="form-check">
              <input id="n-activa" type="checkbox" class="form-check-input" formControlName="activa" />
              <label class="form-check-label" for="n-activa">Activa</label>
            </div>
          </div>
        </div>
        <div class="d-flex justify-content-end gap-2 mt-3">
          <button type="button" class="btn btn-fantasma" (click)="abierto.set(false)">Cancelar</button>
          <button type="submit" class="btn btn-acento" [disabled]="procesando()">Guardar</button>
        </div>
      </form>
    </app-modal>
  `,
})
export class NormasAdmin {
  private readonly moderacion = inject(ModeracionService);
  private readonly avisos = inject(AvisosService);
  private readonly recargar = new Subject<void>();
  readonly tipos = TIPOS_SANCION;
  readonly abierto = signal(false);
  readonly editando = signal<Norma | null>(null);
  readonly enviado = signal(false);
  readonly procesando = signal(false);
  readonly normas = toSignal(
    this.recargar.pipe(
      startWith(undefined),
      switchMap(() => this.moderacion.normas(true).pipe(catchError(() => of([] as Norma[])))),
    ),
    { initialValue: [] as Norma[] },
  );

  readonly formulario = inject(FormBuilder).nonNullable.group({
    codigo: ['', [Validators.required, Validators.pattern(PATRON_CODIGO_NORMA)]],
    titulo: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    descripcion: ['', [Validators.required, Validators.maxLength(500)]],
    sancionSugerida: ['ADVERTENCIA' as TipoSancion],
    activa: [true],
  });

  nueva(): void {
    this.editando.set(null);
    this.enviado.set(false);
    this.formulario.reset();
    this.abierto.set(true);
  }

  editar(n: Norma): void {
    this.editando.set(n);
    this.enviado.set(false);
    this.formulario.reset({ codigo: n.codigo, titulo: n.titulo, descripcion: n.descripcion, sancionSugerida: n.sancionSugerida, activa: n.activa });
    this.abierto.set(true);
  }

  guardar(): void {
    this.enviado.set(true);
    if (this.formulario.invalid) {
      return;
    }
    const d = this.formulario.getRawValue();
    const datos = { ...d, codigo: d.codigo.trim(), titulo: d.titulo.trim(), descripcion: d.descripcion.trim() };
    const editando = this.editando();
    this.procesando.set(true);
    (editando ? this.moderacion.actualizarNorma(editando.id, datos) : this.moderacion.crearNorma(datos)).subscribe({
      next: () => {
        this.procesando.set(false);
        this.abierto.set(false);
        this.avisos.exito('Norma guardada.');
        this.recargar.next();
      },
      error: () => this.procesando.set(false),
    });
  }
}
