import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, catchError, of, startWith, switchMap } from 'rxjs';

import { ErrorCampo } from '../../compartido/error-campo/error-campo';
import { Modal } from '../../compartido/modal/modal';
import { ROLES, Rol, Usuario } from '../../core/modelos/usuario';
import { AvisosService } from '../../core/servicios/avisos.service';
import { CuentasService } from '../../core/servicios/cuentas.service';
import { SesionService } from '../../core/servicios/sesion.service';
import { EtiquetaPipe, FechaPipe } from '../../core/utilidades/formato';
import { PATRON_TELEFONO_OPCIONAL, PATRON_USUARIO, claveSegura } from '../../core/utilidades/validadores';

@Component({
  selector: 'app-usuarios-admin',
  imports: [ReactiveFormsModule, Modal, ErrorCampo, EtiquetaPipe, FechaPipe],
  template: `
    <div class="d-flex flex-wrap justify-content-between gap-2 mb-3">
      <input type="search" class="form-control buscador" placeholder="Filtrar por usuario, nombre o correo" aria-label="Filtrar usuarios" [value]="filtro()" (input)="filtro.set($any($event.target).value)" />
      <button type="button" class="btn btn-acento" (click)="nuevo()">Nuevo usuario</button>
    </div>
    <div class="panel p-0 tabla-responsive">
      <table class="table align-middle m-0">
        <thead><tr><th>Usuario</th><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Registro</th><th class="text-end">Acciones</th></tr></thead>
        <tbody>
          @for (u of filtrados(); track u.id) {
            <tr [class.texto-3]="!u.activo">
              <td class="mono small">{{ u.nombreUsuario }}</td>
              <td>{{ u.nombre }} {{ u.apellido }}</td>
              <td class="small">{{ u.correo }}</td>
              <td><span class="etiqueta sin-punto">{{ u.rol | etiqueta }}</span></td>
              <td><span class="etiqueta" [class.estado-ENTREGADO]="u.activo" [class.estado-CANCELADO]="!u.activo">{{ u.activo ? 'Activo' : 'Inactivo' }}</span></td>
              <td class="small">{{ u.fechaRegistro | fecha: true }}</td>
              <td class="text-end text-nowrap">
                <button type="button" class="btn btn-fantasma btn-sm" (click)="editar(u)">Editar</button>
                @if (u.id !== sesion.usuario()?.id) {
                  <button type="button" class="btn btn-fantasma btn-sm" (click)="porEliminar.set(u)">Eliminar</button>
                }
              </td>
            </tr>
          } @empty {
            <tr><td colspan="7" class="vacio">Sin usuarios.</td></tr>
          }
        </tbody>
      </table>
    </div>

    <app-modal [abierto]="abierto()" [titulo]="editando() ? 'Editar ' + editando()!.nombreUsuario : 'Nuevo usuario'" ancho="min(680px, 100%)" (cerrado)="abierto.set(false)">
      <form [formGroup]="formulario" (ngSubmit)="guardar()" novalidate>
        <div class="row g-3">
          @if (!editando()) {
            <div class="col-sm-6">
              <label class="form-label" for="u-usuario">Nombre de usuario</label>
              <input id="u-usuario" class="form-control" formControlName="nombreUsuario" />
              <app-error-campo [control]="formulario.controls.nombreUsuario" [enviado]="enviado()" [mensajes]="{ pattern: 'Usa de 4 a 30 letras, números, punto o guion bajo.' }" />
            </div>
            <div class="col-sm-6">
              <label class="form-label" for="u-clave">Clave inicial</label>
              <input id="u-clave" type="password" class="form-control" formControlName="clave" maxlength="64" autocomplete="new-password" />
              <app-error-campo [control]="formulario.controls.clave" [enviado]="enviado()" />
            </div>
          }
          <div class="col-sm-6">
            <label class="form-label" for="u-nombre">Nombre</label>
            <input id="u-nombre" class="form-control" formControlName="nombre" />
            <app-error-campo [control]="formulario.controls.nombre" [enviado]="enviado()" />
          </div>
          <div class="col-sm-6">
            <label class="form-label" for="u-apellido">Apellido</label>
            <input id="u-apellido" class="form-control" formControlName="apellido" />
            <app-error-campo [control]="formulario.controls.apellido" [enviado]="enviado()" />
          </div>
          <div class="col-sm-6">
            <label class="form-label" for="u-correo">Correo</label>
            <input id="u-correo" type="email" class="form-control" formControlName="correo" />
            <app-error-campo [control]="formulario.controls.correo" [enviado]="enviado()" />
          </div>
          <div class="col-sm-6">
            <label class="form-label" for="u-telefono">Teléfono</label>
            <input id="u-telefono" class="form-control" formControlName="telefono" />
            <app-error-campo [control]="formulario.controls.telefono" [enviado]="enviado()" [mensajes]="{ pattern: 'Usa de 8 a 15 dígitos, con + opcional.' }" />
          </div>
          <div class="col-12">
            <label class="form-label" for="u-direccion">Dirección</label>
            <input id="u-direccion" class="form-control" formControlName="direccion" />
          </div>
          <div class="col-sm-6">
            <label class="form-label" for="u-rol">Rol</label>
            <select id="u-rol" class="form-select" formControlName="rol">
              @for (r of roles; track r) { <option [value]="r">{{ r | etiqueta }}</option> }
            </select>
          </div>
          @if (editando()) {
            <div class="col-sm-6 d-flex align-items-end">
              <div class="form-check">
                <input id="u-activo" type="checkbox" class="form-check-input" formControlName="activo" />
                <label class="form-check-label" for="u-activo">Cuenta activa</label>
              </div>
            </div>
          }
        </div>
        @if (esPropia()) {
          <p class="small texto-3 mt-2 mb-0">No puedes quitarte el rol de administrador ni desactivar tu propia cuenta.</p>
        }
        <div class="d-flex justify-content-end gap-2 mt-3">
          <button type="button" class="btn btn-fantasma" (click)="abierto.set(false)">Cancelar</button>
          <button type="submit" class="btn btn-acento" [disabled]="procesando()">Guardar</button>
        </div>
      </form>
    </app-modal>

    <app-modal [abierto]="!!porEliminar()" titulo="Eliminar usuario" (cerrado)="porEliminar.set(null)">
      <p class="texto-2">Se eliminará la cuenta <strong class="mono">{{ porEliminar()?.nombreUsuario }}</strong>.</p>
      <div class="d-flex justify-content-end gap-2">
        <button type="button" class="btn btn-fantasma" (click)="porEliminar.set(null)">Cancelar</button>
        <button type="button" class="btn btn-peligro" (click)="eliminar()">Eliminar</button>
      </div>
    </app-modal>
  `,
  styles: `.buscador { max-width: 320px; }`,
})
export class UsuariosAdmin {
  readonly sesion = inject(SesionService);
  private readonly cuentas = inject(CuentasService);
  private readonly avisos = inject(AvisosService);
  private readonly recargar = new Subject<void>();
  readonly roles = ROLES;
  readonly filtro = signal('');
  readonly abierto = signal(false);
  readonly editando = signal<Usuario | null>(null);
  readonly porEliminar = signal<Usuario | null>(null);
  readonly enviado = signal(false);
  readonly procesando = signal(false);
  readonly esPropia = computed(() => this.editando()?.id === this.sesion.usuario()?.id);

  readonly usuarios = toSignal(
    this.recargar.pipe(
      startWith(undefined),
      switchMap(() => this.cuentas.listar().pipe(catchError(() => of([] as Usuario[])))),
    ),
    { initialValue: [] as Usuario[] },
  );
  readonly filtrados = computed(() => {
    const t = this.filtro().trim().toLowerCase();
    return t
      ? this.usuarios().filter((u) => `${u.nombreUsuario} ${u.nombre} ${u.apellido} ${u.correo}`.toLowerCase().includes(t))
      : this.usuarios();
  });

  readonly formulario = inject(FormBuilder).nonNullable.group({
    nombreUsuario: ['', [Validators.required, Validators.pattern(PATRON_USUARIO)]],
    clave: ['', [Validators.required, claveSegura()]],
    nombre: ['', [Validators.required, Validators.maxLength(60)]],
    apellido: ['', [Validators.required, Validators.maxLength(60)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    telefono: ['', [Validators.pattern(PATRON_TELEFONO_OPCIONAL)]],
    direccion: ['', [Validators.maxLength(200)]],
    rol: ['CLIENTE' as Rol],
    activo: [true],
  });

  nuevo(): void {
    this.editando.set(null);
    this.enviado.set(false);
    this.formulario.reset();
    this.formulario.controls.nombreUsuario.enable();
    this.formulario.controls.clave.enable();
    this.abierto.set(true);
  }

  editar(u: Usuario): void {
    this.editando.set(u);
    this.enviado.set(false);
    this.formulario.reset({ nombreUsuario: u.nombreUsuario, clave: '', nombre: u.nombre, apellido: u.apellido, correo: u.correo, telefono: u.telefono ?? '', direccion: u.direccion ?? '', rol: u.rol, activo: u.activo });
    this.formulario.controls.nombreUsuario.disable();
    this.formulario.controls.clave.disable();
    this.abierto.set(true);
  }

  guardar(): void {
    this.enviado.set(true);
    if (this.formulario.invalid) {
      return;
    }
    const d = this.formulario.getRawValue();
    const base = { correo: d.correo.trim(), nombre: d.nombre.trim(), apellido: d.apellido.trim(), telefono: d.telefono.trim() || null, direccion: d.direccion.trim() || null, rol: d.rol };
    const editando = this.editando();
    const peticion = editando
      ? this.cuentas.actualizar(editando.id, { ...base, activo: d.activo })
      : this.cuentas.crear({ ...base, nombreUsuario: d.nombreUsuario.trim(), clave: d.clave });
    this.procesando.set(true);
    peticion.subscribe({
      next: () => {
        this.procesando.set(false);
        this.abierto.set(false);
        this.avisos.exito(editando ? 'Usuario actualizado.' : 'Usuario creado.');
        this.recargar.next();
      },
      error: () => this.procesando.set(false),
    });
  }

  eliminar(): void {
    const u = this.porEliminar();
    if (!u) {
      return;
    }
    this.cuentas.eliminar(u.id).subscribe({
      next: () => {
        this.porEliminar.set(null);
        this.avisos.exito(`Usuario ${u.nombreUsuario} eliminado.`);
        this.recargar.next();
      },
      error: () => this.porEliminar.set(null),
    });
  }
}
