import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, catchError, of, startWith, switchMap } from 'rxjs';

import { ErrorCampo } from '../../compartido/error-campo/error-campo';
import { Modal } from '../../compartido/modal/modal';
import { Edicion, Producto, RAREZAS, Rareza, TIPOS, TipoProducto } from '../../core/modelos/catalogo';
import { AvisosService } from '../../core/servicios/avisos.service';
import { CatalogoService } from '../../core/servicios/catalogo.service';
import { EtiquetaPipe, PesosPipe } from '../../core/utilidades/formato';
import { PATRON_ILUSTRACION, PATRON_SKU } from '../../core/utilidades/validadores';

@Component({
  selector: 'app-productos-admin',
  imports: [ReactiveFormsModule, Modal, ErrorCampo, PesosPipe, EtiquetaPipe],
  template: `
    <div class="d-flex flex-wrap justify-content-between gap-2 mb-3">
      <input type="search" class="form-control buscador" placeholder="Filtrar por nombre o SKU" aria-label="Filtrar productos" [value]="filtro()" (input)="filtro.set($any($event.target).value)" />
      <button type="button" class="btn btn-acento" (click)="nuevo()">Nuevo producto</button>
    </div>
    <div class="panel p-0 tabla-responsive">
      <table class="table align-middle m-0">
        <thead><tr><th>SKU</th><th>Producto</th><th>Edición</th><th class="text-end">Precio</th><th>Stock</th><th>Estado</th><th class="text-end">Acciones</th></tr></thead>
        <tbody>
          @for (p of filtrados(); track p.id) {
            <tr [class.texto-3]="!p.activo">
              <td class="mono small">{{ p.sku }}</td>
              <td>{{ p.nombre }}<span class="d-block small texto-3">{{ p.tipo | etiqueta }}{{ p.tipo === 'CARTA' ? ' · ' + (p.rareza | etiqueta) : '' }}{{ p.destacado ? ' · destacado' : '' }}</span></td>
              <td class="small">{{ p.edicion.nombre }}</td>
              <td class="text-end mono">{{ p.precio | pesos }}</td>
              <td>
                <div class="d-flex gap-1 stock">
                  <label class="visually-hidden" [for]="'stock-' + p.id">Stock de {{ p.nombre }}</label>
                  <input [id]="'stock-' + p.id" type="number" class="form-control form-control-sm mono" min="0" max="10000" [value]="p.stock" #stock />
                  <button type="button" class="btn btn-borde btn-sm" (click)="guardarStock(p, stock.value)">OK</button>
                </div>
              </td>
              <td><span class="etiqueta" [class.estado-ENTREGADO]="p.activo" [class.estado-CANCELADO]="!p.activo">{{ p.activo ? 'Activo' : 'Inactivo' }}</span></td>
              <td class="text-end text-nowrap">
                <button type="button" class="btn btn-fantasma btn-sm" (click)="editar(p)">Editar</button>
                <button type="button" class="btn btn-fantasma btn-sm" (click)="alternar(p)">{{ p.activo ? 'Desactivar' : 'Activar' }}</button>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="7" class="vacio">Sin productos.</td></tr>
          }
        </tbody>
      </table>
    </div>

    <app-modal [abierto]="abierto()" [titulo]="editando() ? 'Editar producto' : 'Nuevo producto'" ancho="min(720px, 100%)" (cerrado)="abierto.set(false)">
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <div class="row g-3">
          <div class="col-sm-4">
            <label class="form-label" for="sku">SKU</label>
            <input id="sku" class="form-control mono" formControlName="sku" />
            <app-error-campo [control]="formulario.controls.sku" [enviado]="enviado()" [mensajes]="{ pattern: 'Mayúsculas, números y guiones (3 a 30).' }" />
          </div>
          <div class="col-sm-8">
            <label class="form-label" for="nombre">Nombre</label>
            <input id="nombre" class="form-control" formControlName="nombre" />
            <app-error-campo [control]="formulario.controls.nombre" [enviado]="enviado()" />
          </div>
          <div class="col-12">
            <label class="form-label" for="descripcion">Descripción</label>
            <textarea id="descripcion" class="form-control" rows="2" formControlName="descripcion"></textarea>
            <app-error-campo [control]="formulario.controls.descripcion" [enviado]="enviado()" />
          </div>
          <div class="col-sm-4">
            <label class="form-label" for="edicion">Edición</label>
            <select id="edicion" class="form-select" formControlName="edicion">
              @for (e of ediciones(); track e.codigo) { <option [value]="e.codigo">{{ e.nombre }}</option> }
            </select>
            <app-error-campo [control]="formulario.controls.edicion" [enviado]="enviado()" />
          </div>
          <div class="col-sm-4">
            <label class="form-label" for="tipo">Tipo</label>
            <select id="tipo" class="form-select" formControlName="tipo">
              @for (t of tipos; track t.valor) { <option [value]="t.valor">{{ t.nombre }}</option> }
            </select>
          </div>
          <div class="col-sm-4">
            <label class="form-label" for="rareza">Rareza</label>
            <select id="rareza" class="form-select" formControlName="rareza">
              @for (r of rarezas; track r.valor) { <option [value]="r.valor">{{ r.nombre }}</option> }
            </select>
          </div>
          <div class="col-sm-4">
            <label class="form-label" for="precio">Precio (CLP)</label>
            <input id="precio" type="number" class="form-control mono" formControlName="precio" min="1" max="5000000" />
            <app-error-campo [control]="formulario.controls.precio" [enviado]="enviado()" />
          </div>
          <div class="col-sm-4">
            <label class="form-label" for="stock">Stock</label>
            <input id="stock" type="number" class="form-control mono" formControlName="stock" min="0" max="10000" />
            <app-error-campo [control]="formulario.controls.stock" [enviado]="enviado()" />
          </div>
          <div class="col-sm-4">
            <label class="form-label" for="ilustracion">Ilustración</label>
            <input id="ilustracion" class="form-control mono" formControlName="ilustracion" placeholder="dragon" />
            <app-error-campo [control]="formulario.controls.ilustracion" [enviado]="enviado()" [mensajes]="{ pattern: 'Minúsculas, números y guiones.' }" />
          </div>
          <div class="col-12">
            <label class="form-label" for="imagenUrl">URL de la foto (opcional)</label>
            <input id="imagenUrl" type="url" class="form-control mono" formControlName="imagenUrl" placeholder="https://" />
            <app-error-campo [control]="formulario.controls.imagenUrl" [enviado]="enviado()" [mensajes]="{ pattern: 'Debe ser una URL https.' }" />
          </div>
          <div class="col-12">
            <div class="form-check">
              <input id="destacado" type="checkbox" class="form-check-input" formControlName="destacado" />
              <label class="form-check-label" for="destacado">Mostrar en destacados</label>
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
  styles: `
    .buscador { max-width: 320px; }
    .stock input { width: 84px; }
  `,
})
export class ProductosAdmin {
  private readonly catalogo = inject(CatalogoService);
  private readonly avisos = inject(AvisosService);
  private readonly recargar = new Subject<void>();
  readonly tipos = TIPOS;
  readonly rarezas = RAREZAS;
  readonly filtro = signal('');
  readonly abierto = signal(false);
  readonly editando = signal<Producto | null>(null);
  readonly enviado = signal(false);
  readonly procesando = signal(false);
  readonly ediciones = toSignal(this.catalogo.ediciones().pipe(catchError(() => of([] as Edicion[]))), { initialValue: [] as Edicion[] });
  readonly productos = toSignal(
    this.recargar.pipe(
      startWith(undefined),
      switchMap(() => this.catalogo.todos().pipe(catchError(() => of([] as Producto[])))),
    ),
    { initialValue: [] as Producto[] },
  );
  readonly filtrados = computed(() => {
    const texto = this.filtro().trim().toLowerCase();
    return texto ? this.productos().filter((p) => p.nombre.toLowerCase().includes(texto) || p.sku.toLowerCase().includes(texto)) : this.productos();
  });

  readonly formulario = inject(FormBuilder).nonNullable.group({
    sku: ['', [Validators.required, Validators.pattern(PATRON_SKU)]],
    nombre: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(100)]],
    descripcion: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(1000)]],
    edicion: ['', [Validators.required]],
    tipo: ['CARTA' as TipoProducto],
    rareza: ['COMUN' as Rareza],
    precio: [1000, [Validators.required, Validators.min(1), Validators.max(5000000)]],
    stock: [0, [Validators.required, Validators.min(0), Validators.max(10000)]],
    ilustracion: ['reto', [Validators.required, Validators.pattern(PATRON_ILUSTRACION)]],
    imagenUrl: ['', [Validators.maxLength(500), Validators.pattern(/^https:\/\/\S+$/)]],
    destacado: [false],
  });

  nuevo(): void {
    this.editando.set(null);
    this.enviado.set(false);
    this.formulario.reset();
    this.formulario.controls.edicion.setValue(this.ediciones()[0]?.codigo ?? '');
    this.abierto.set(true);
  }

  editar(p: Producto): void {
    this.editando.set(p);
    this.enviado.set(false);
    this.formulario.setValue({
      sku: p.sku,
      nombre: p.nombre,
      descripcion: p.descripcion,
      edicion: p.edicion.codigo,
      tipo: p.tipo,
      rareza: p.rareza,
      precio: p.precio,
      stock: p.stock,
      ilustracion: p.ilustracion,
      imagenUrl: p.imagenUrl ?? '',
      destacado: p.destacado,
    });
    this.abierto.set(true);
  }

  guardar(): void {
    this.enviado.set(true);
    if (this.formulario.invalid) {
      return;
    }
    const datos = this.formulario.getRawValue();
    const editando = this.editando();
    this.procesando.set(true);
    (editando ? this.catalogo.actualizar(editando.id, datos) : this.catalogo.crear(datos)).subscribe({
      next: () => {
        this.procesando.set(false);
        this.abierto.set(false);
        this.avisos.exito(editando ? 'Producto actualizado.' : 'Producto creado.');
        this.recargar.next();
      },
      error: () => this.procesando.set(false),
    });
  }

  guardarStock(p: Producto, valor: string): void {
    const stock = Math.floor(Number(valor));
    if (!Number.isFinite(stock) || stock < 0 || stock > 10000) {
      this.avisos.error('El stock debe estar entre 0 y 10.000.');
      return;
    }
    this.catalogo.cambiarStock(p.id, stock).subscribe({
      next: () => {
        this.avisos.exito(`Stock de ${p.nombre}: ${stock}.`);
        this.recargar.next();
      },
      error: () => undefined,
    });
  }

  alternar(p: Producto): void {
    this.catalogo.activar(p.id, !p.activo).subscribe({ next: () => this.recargar.next(), error: () => undefined });
  }
}
