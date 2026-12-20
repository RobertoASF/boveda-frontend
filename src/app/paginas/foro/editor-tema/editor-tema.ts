import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';

import { ErrorCampo } from '../../../compartido/error-campo/error-campo';
import { Producto } from '../../../core/modelos/catalogo';
import { Categoria } from '../../../core/modelos/foro';
import { AvisosService } from '../../../core/servicios/avisos.service';
import { CatalogoService } from '../../../core/servicios/catalogo.service';
import { ForoService } from '../../../core/servicios/foro.service';
import { RestriccionService } from '../../../core/servicios/restriccion.service';
import { AvisoRestriccion } from '../restriccion/restriccion';

/** Crea un tema nuevo o edita uno existente cuando la ruta trae :id. */
@Component({
  selector: 'app-editor-tema',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo, AvisoRestriccion],
  template: `
    <section class="contenedor medio">
      <header class="encabezado-pagina">
        <p class="eyebrow">Foro</p>
        <h1>{{ edicion() ? 'Editar tema' : 'Nuevo tema' }}</h1>
        <p>Revisa las normas de la comunidad antes de publicar. Los temas que las infrinjan pueden ocultarse.</p>
      </header>
      <app-aviso-restriccion [sancion]="restriccion()" />
      <form class="panel" [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label" for="categoria">Categoría</label>
            <select id="categoria" class="form-select" formControlName="categoriaId">
              <option [ngValue]="null" disabled>Elige una categoría</option>
              @for (c of categorias(); track c.id) {
                <option [ngValue]="c.id">{{ c.nombre }}</option>
              }
            </select>
            <app-error-campo [control]="formulario.controls.categoriaId" [enviado]="enviado()" [mensajes]="{ required: 'Elige una categoría.' }" />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="producto">Producto relacionado (opcional)</label>
            <select id="producto" class="form-select" formControlName="productoId">
              <option [ngValue]="null">Ninguno</option>
              @for (p of productos(); track p.id) {
                <option [ngValue]="p.id">{{ p.nombre }} · {{ p.sku }}</option>
              }
            </select>
          </div>
          <div class="col-12">
            <label class="form-label" for="titulo">Título</label>
            <input id="titulo" class="form-control" formControlName="titulo" maxlength="150" />
            <app-error-campo [control]="formulario.controls.titulo" [enviado]="enviado()" />
          </div>
          <div class="col-12">
            <label class="form-label" for="contenido-tema">Contenido</label>
            <textarea id="contenido-tema" class="form-control" rows="8" formControlName="contenido" maxlength="4000"></textarea>
            <app-error-campo [control]="formulario.controls.contenido" [enviado]="enviado()" />
            <p class="small texto-3 text-end mono m-0">{{ largo() }}/4000</p>
          </div>
        </div>
        <div class="d-flex justify-content-between mt-3">
          <a class="btn btn-fantasma" [routerLink]="edicion() ? ['/foro/temas', id()] : ['/foro']">Cancelar</a>
          <button type="submit" class="btn btn-acento" [disabled]="procesando() || !!restriccion()">{{ edicion() ? 'Guardar cambios' : 'Publicar tema' }}</button>
        </div>
      </form>
    </section>
  `,
})
export class EditorTema implements OnInit {
  readonly id = input<string | undefined>(undefined);
  readonly categoria = input<string | undefined>(undefined);
  readonly producto = input<string | undefined>(undefined);

  private readonly foro = inject(ForoService);
  private readonly avisos = inject(AvisosService);
  private readonly router = inject(Router);
  readonly enviado = signal(false);
  readonly procesando = signal(false);
  readonly edicion = computed(() => !!this.id());
  readonly restriccion = toSignal(inject(RestriccionService).vigente());
  readonly categorias = toSignal(this.foro.categorias().pipe(catchError(() => of([] as Categoria[]))), { initialValue: [] as Categoria[] });
  readonly productos = toSignal(inject(CatalogoService).productos({ orden: 'NOMBRE' }).pipe(catchError(() => of([] as Producto[]))), {
    initialValue: [] as Producto[],
  });

  readonly formulario = inject(FormBuilder).group({
    categoriaId: [null as number | null, [Validators.required]],
    productoId: [null as number | null],
    titulo: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(150)]],
    contenido: ['', [Validators.required, Validators.minLength(10), Validators.maxLength(4000)]],
  });
  private readonly contenido = toSignal(this.formulario.controls.contenido.valueChanges, { initialValue: '' });
  readonly largo = computed(() => (this.contenido() ?? '').length);

  ngOnInit(): void {
    const id = Number(this.id());
    if (id) {
      this.foro.tema(id).subscribe({
        next: (t) => this.formulario.setValue({ categoriaId: t.categoria.id, productoId: t.productoId, titulo: t.titulo, contenido: t.contenido }),
        error: () => this.router.navigateByUrl('/foro'),
      });
      return;
    }
    const productoId = Number(this.producto());
    if (productoId) {
      this.formulario.controls.productoId.setValue(productoId);
    }
    const slug = this.categoria();
    if (slug) {
      this.foro.categorias().subscribe({
        next: (lista) => {
          const encontrada = lista.find((c) => c.slug === slug);
          if (encontrada) {
            this.formulario.controls.categoriaId.setValue(encontrada.id);
          }
        },
        error: () => undefined,
      });
    }
  }

  guardar(): void {
    this.enviado.set(true);
    if (this.formulario.invalid || this.procesando()) {
      this.formulario.markAllAsTouched();
      return;
    }
    const d = this.formulario.getRawValue();
    const datos = { categoriaId: d.categoriaId!, productoId: d.productoId ?? null, titulo: d.titulo!.trim(), contenido: d.contenido!.trim() };
    const id = Number(this.id());
    this.procesando.set(true);
    (id ? this.foro.editarTema(id, datos) : this.foro.crearTema(datos)).subscribe({
      next: (t) => {
        this.avisos.exito(id ? 'Tema actualizado.' : 'Tema publicado.');
        this.router.navigate(['/foro/temas', t.id]);
      },
      error: () => this.procesando.set(false),
    });
  }
}
