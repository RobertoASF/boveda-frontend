import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, catchError, of, startWith, switchMap } from 'rxjs';

import { ErrorCampo } from '../../compartido/error-campo/error-campo';
import { Modal } from '../../compartido/modal/modal';
import { Edicion } from '../../core/modelos/catalogo';
import { Categoria } from '../../core/modelos/foro';
import { AvisosService } from '../../core/servicios/avisos.service';
import { CatalogoService } from '../../core/servicios/catalogo.service';
import { ForoService } from '../../core/servicios/foro.service';
import { PATRON_SLUG } from '../../core/utilidades/validadores';

@Component({
  selector: 'app-categorias-admin',
  imports: [ReactiveFormsModule, Modal, ErrorCampo],
  template: `
    <div class="d-flex justify-content-end mb-3"><button type="button" class="btn btn-acento" (click)="nueva()">Nueva categoría</button></div>
    <div class="panel p-0 tabla-responsive">
      <table class="table align-middle m-0">
        <thead><tr><th>Orden</th><th>Categoría</th><th>Identificador</th><th>Edición</th><th>Temas</th><th>Estado</th><th class="text-end">Acciones</th></tr></thead>
        <tbody>
          @for (c of categorias(); track c.id) {
            <tr [class.texto-3]="!c.activa">
              <td class="mono">{{ c.orden }}</td>
              <td>{{ c.nombre }}<span class="d-block small texto-3">{{ c.descripcion }}</span></td>
              <td class="mono small">{{ c.slug }}</td>
              <td class="small">{{ c.edicionCodigo ?? 'General' }}</td>
              <td class="mono">{{ c.cantidadTemas }}</td>
              <td><span class="etiqueta" [class.estado-ENTREGADO]="c.activa" [class.estado-CANCELADO]="!c.activa">{{ c.activa ? 'Activa' : 'Inactiva' }}</span></td>
              <td class="text-end"><button type="button" class="btn btn-fantasma btn-sm" (click)="editar(c)">Editar</button></td>
            </tr>
          } @empty {
            <tr><td colspan="7" class="vacio">Sin categorías.</td></tr>
          }
        </tbody>
      </table>
    </div>

    <app-modal [abierto]="abierto()" [titulo]="editando() ? 'Editar categoría' : 'Nueva categoría'" ancho="min(600px, 100%)" (cerrado)="abierto.set(false)">
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <div class="row g-3">
          <div class="col-sm-7">
            <label class="form-label" for="c-nombre">Nombre</label>
            <input id="c-nombre" class="form-control" formControlName="nombre" />
            <app-error-campo [control]="formulario.controls.nombre" [enviado]="enviado()" />
          </div>
          <div class="col-sm-5">
            <label class="form-label" for="c-slug">Identificador</label>
            <input id="c-slug" class="form-control mono" formControlName="slug" />
            <app-error-campo [control]="formulario.controls.slug" [enviado]="enviado()" [mensajes]="{ pattern: 'Minúsculas, números o guiones (3 a 60).' }" />
          </div>
          <div class="col-12">
            <label class="form-label" for="c-descripcion">Descripción</label>
            <textarea id="c-descripcion" class="form-control" rows="2" formControlName="descripcion" maxlength="300"></textarea>
            <app-error-campo [control]="formulario.controls.descripcion" [enviado]="enviado()" />
          </div>
          <div class="col-sm-6">
            <label class="form-label" for="c-edicion">Edición</label>
            <select id="c-edicion" class="form-select" formControlName="edicionCodigo">
              <option value="">General</option>
              @for (e of ediciones(); track e.codigo) { <option [value]="e.codigo">{{ e.nombre }}</option> }
            </select>
          </div>
          <div class="col-sm-3">
            <label class="form-label" for="c-orden">Orden</label>
            <input id="c-orden" type="number" class="form-control" formControlName="orden" min="1" max="99" />
            <app-error-campo [control]="formulario.controls.orden" [enviado]="enviado()" />
          </div>
          <div class="col-sm-3 d-flex align-items-end">
            <div class="form-check">
              <input id="c-activa" type="checkbox" class="form-check-input" formControlName="activa" />
              <label class="form-check-label" for="c-activa">Activa</label>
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
export class CategoriasAdmin {
  private readonly foro = inject(ForoService);
  private readonly avisos = inject(AvisosService);
  private readonly recargar = new Subject<void>();
  readonly abierto = signal(false);
  readonly editando = signal<Categoria | null>(null);
  readonly enviado = signal(false);
  readonly procesando = signal(false);
  readonly ediciones = toSignal(inject(CatalogoService).ediciones().pipe(catchError(() => of([] as Edicion[]))), { initialValue: [] as Edicion[] });
  readonly categorias = toSignal(
    this.recargar.pipe(
      startWith(undefined),
      switchMap(() => this.foro.categorias(true).pipe(catchError(() => of([] as Categoria[])))),
    ),
    { initialValue: [] as Categoria[] },
  );

  readonly formulario = inject(FormBuilder).nonNullable.group({
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(60)]],
    slug: ['', [Validators.required, Validators.pattern(PATRON_SLUG)]],
    descripcion: ['', [Validators.required, Validators.maxLength(300)]],
    edicionCodigo: [''],
    orden: [1, [Validators.required, Validators.min(1), Validators.max(99)]],
    activa: [true],
  });

  nueva(): void {
    this.editando.set(null);
    this.enviado.set(false);
    this.formulario.reset({ nombre: '', slug: '', descripcion: '', edicionCodigo: '', orden: this.categorias().length + 1, activa: true });
    this.abierto.set(true);
  }

  editar(c: Categoria): void {
    this.editando.set(c);
    this.enviado.set(false);
    this.formulario.reset({ nombre: c.nombre, slug: c.slug, descripcion: c.descripcion, edicionCodigo: c.edicionCodigo ?? '', orden: c.orden, activa: c.activa });
    this.abierto.set(true);
  }

  guardar(): void {
    this.enviado.set(true);
    if (this.formulario.invalid) {
      return;
    }
    const d = this.formulario.getRawValue();
    const datos = { ...d, nombre: d.nombre.trim(), descripcion: d.descripcion.trim(), edicionCodigo: d.edicionCodigo || null };
    const editando = this.editando();
    this.procesando.set(true);
    (editando ? this.foro.actualizarCategoria(editando.id, datos) : this.foro.crearCategoria(datos)).subscribe({
      next: () => {
        this.procesando.set(false);
        this.abierto.set(false);
        this.avisos.exito('Categoría guardada.');
        this.recargar.next();
      },
      error: () => this.procesando.set(false),
    });
  }
}
