import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';

import { ErrorCampo } from '../../../compartido/error-campo/error-campo';
import { MedidorClave } from '../../../compartido/medidor-clave/medidor-clave';
import { Reporte, Sancion } from '../../../core/modelos/moderacion';
import { AvisosService } from '../../../core/servicios/avisos.service';
import { CuentasService } from '../../../core/servicios/cuentas.service';
import { ModeracionService } from '../../../core/servicios/moderacion.service';
import { SesionService } from '../../../core/servicios/sesion.service';
import { EtiquetaPipe, FechaPipe } from '../../../core/utilidades/formato';
import { PATRON_TELEFONO_OPCIONAL, claveSegura, coinciden } from '../../../core/utilidades/validadores';

@Component({
  selector: 'app-perfil',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo, MedidorClave, FechaPipe, EtiquetaPipe],
  template: `
    <section class="contenedor medio">
      <header class="encabezado-pagina">
        <p class="eyebrow">Cuenta · {{ sesion.usuario()?.rol | etiqueta }}</p>
        <h1>{{ sesion.usuario()?.nombreUsuario }}</h1>
        <p>Miembro desde {{ sesion.usuario()?.fechaRegistro | fecha: true }}. <a routerLink="/pedidos">Ver mis pedidos</a></p>
      </header>

      @for (s of sancionesVigentes(); track s.id) {
        <div class="aviso aviso-peligro mb-3" role="status">
          <strong>{{ s.tipo | etiqueta }}</strong> vigente{{ s.fin ? ' hasta el ' + (s.fin | fecha) : '' }}. Motivo: {{ s.motivo }}
        </div>
      }

      <form class="panel mb-4" [formGroup]="perfil" (ngSubmit)="guardarPerfil()" novalidate>
        <h2 class="h4">Datos personales</h2>
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label" for="nombre">Nombre</label>
            <input id="nombre" class="form-control" formControlName="nombre" />
            <app-error-campo [control]="perfil.controls.nombre" [enviado]="enviadoPerfil()" />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="apellido">Apellido</label>
            <input id="apellido" class="form-control" formControlName="apellido" />
            <app-error-campo [control]="perfil.controls.apellido" [enviado]="enviadoPerfil()" />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="correo">Correo</label>
            <input id="correo" type="email" class="form-control" formControlName="correo" />
            <app-error-campo [control]="perfil.controls.correo" [enviado]="enviadoPerfil()" />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="telefono">Teléfono</label>
            <input id="telefono" class="form-control" formControlName="telefono" />
            <app-error-campo [control]="perfil.controls.telefono" [enviado]="enviadoPerfil()" [mensajes]="{ pattern: 'Usa de 8 a 15 dígitos, con + opcional.' }" />
          </div>
          <div class="col-12">
            <label class="form-label" for="direccion">Dirección</label>
            <input id="direccion" class="form-control" formControlName="direccion" />
            <app-error-campo [control]="perfil.controls.direccion" [enviado]="enviadoPerfil()" />
          </div>
        </div>
        <div class="text-end mt-3"><button type="submit" class="btn btn-acento" [disabled]="procesando()">Guardar cambios</button></div>
      </form>

      <form class="panel mb-4" [formGroup]="clave" (ngSubmit)="cambiarClave()" novalidate>
        <h2 class="h4">Cambiar clave</h2>
        <div class="row g-3">
          <div class="col-12">
            <label class="form-label" for="claveActual">Clave actual</label>
            <input id="claveActual" type="password" class="form-control" formControlName="claveActual" autocomplete="current-password" />
            <app-error-campo [control]="clave.controls.claveActual" [enviado]="enviadoClave()" />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="nuevaClave">Nueva clave</label>
            <input id="nuevaClave" type="password" class="form-control" formControlName="nuevaClave" maxlength="64" autocomplete="new-password" />
            <app-medidor-clave [clave]="nuevaClave() ?? ''" />
            <app-error-campo [control]="clave.controls.nuevaClave" [enviado]="enviadoClave()" />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="confirmacion">Repite la nueva clave</label>
            <input id="confirmacion" type="password" class="form-control" formControlName="confirmacion" maxlength="64" autocomplete="new-password" />
            @if (clave.hasError('noCoinciden') && (clave.controls.confirmacion.touched || enviadoClave())) {
              <div class="invalid-feedback d-block" role="alert">Las claves no coinciden.</div>
            }
          </div>
        </div>
        <div class="text-end mt-3"><button type="submit" class="btn btn-borde" [disabled]="procesando()">Actualizar clave</button></div>
      </form>

      <div class="panel">
        <h2 class="h4">Mis reportes</h2>
        @for (r of misReportes(); track r.id) {
          <div class="dl-fila">
            <dt>{{ r.tipoContenido | etiqueta }} en "{{ r.tituloTema }}" <span class="small texto-3">· {{ r.norma.codigo }} · {{ r.fechaCreacion | fecha: true }}</span></dt>
            <dd><span [class]="'etiqueta estado-' + r.estado">{{ r.estado | etiqueta }}</span></dd>
          </div>
        } @empty {
          <p class="texto-3 small m-0">No has reportado contenido.</p>
        }
      </div>
    </section>
  `,
})
export class PerfilPagina {
  readonly sesion = inject(SesionService);
  private readonly cuentas = inject(CuentasService);
  private readonly avisos = inject(AvisosService);
  private readonly fb = inject(FormBuilder).nonNullable;
  readonly enviadoPerfil = signal(false);
  readonly enviadoClave = signal(false);
  readonly procesando = signal(false);
  readonly sancionesVigentes = toSignal(
    inject(ModeracionService)
      .misSanciones()
      .pipe(
        map((lista) => lista.filter((s) => s.vigente)),
        catchError(() => of([] as Sancion[])),
      ),
    { initialValue: [] as Sancion[] },
  );

  readonly misReportes = toSignal(
    inject(ModeracionService)
      .misReportes()
      .pipe(catchError(() => of([] as Reporte[]))),
    { initialValue: [] as Reporte[] },
  );

  readonly perfil = this.fb.group({
    nombre: ['', [Validators.required, Validators.maxLength(60)]],
    apellido: ['', [Validators.required, Validators.maxLength(60)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
    telefono: ['', [Validators.pattern(PATRON_TELEFONO_OPCIONAL)]],
    direccion: ['', [Validators.maxLength(200)]],
  });

  readonly clave = this.fb.group(
    {
      claveActual: ['', [Validators.required]],
      nuevaClave: ['', [Validators.required, claveSegura()]],
      confirmacion: ['', [Validators.required]],
    },
    { validators: coinciden('nuevaClave', 'confirmacion') },
  );
  readonly nuevaClave = toSignal(this.clave.controls.nuevaClave.valueChanges, { initialValue: '' });

  constructor() {
    this.cuentas.perfil().subscribe({
      next: (u) => {
        this.sesion.actualizarUsuario(u);
        this.perfil.setValue({ nombre: u.nombre, apellido: u.apellido, correo: u.correo, telefono: u.telefono ?? '', direccion: u.direccion ?? '' });
      },
      error: () => undefined,
    });
  }

  guardarPerfil(): void {
    this.enviadoPerfil.set(true);
    if (this.perfil.invalid) {
      return;
    }
    const d = this.perfil.getRawValue();
    this.procesando.set(true);
    this.cuentas
      .actualizarPerfil({ nombre: d.nombre.trim(), apellido: d.apellido.trim(), correo: d.correo.trim(), telefono: d.telefono.trim() || null, direccion: d.direccion.trim() || null })
      .subscribe({
        next: (u) => {
          this.sesion.actualizarUsuario(u);
          this.procesando.set(false);
          this.avisos.exito('Perfil actualizado.');
        },
        error: () => this.procesando.set(false),
      });
  }

  cambiarClave(): void {
    this.enviadoClave.set(true);
    if (this.clave.invalid) {
      this.clave.markAllAsTouched();
      return;
    }
    const { claveActual, nuevaClave } = this.clave.getRawValue();
    this.procesando.set(true);
    this.cuentas.cambiarClave(claveActual, nuevaClave).subscribe({
      next: () => {
        this.procesando.set(false);
        this.enviadoClave.set(false);
        this.clave.reset();
        this.avisos.exito('Clave actualizada.');
      },
      error: () => this.procesando.set(false),
    });
  }
}
