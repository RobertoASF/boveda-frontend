import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';

import { ErrorCampo } from '../../../compartido/error-campo/error-campo';
import { MedidorClave } from '../../../compartido/medidor-clave/medidor-clave';
import { AvisosService } from '../../../core/servicios/avisos.service';
import { CuentasService } from '../../../core/servicios/cuentas.service';
import { SesionService } from '../../../core/servicios/sesion.service';
import { PATRON_TELEFONO_OPCIONAL, PATRON_USUARIO, claveSegura, coinciden } from '../../../core/utilidades/validadores';

@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo, MedidorClave],
  template: `
    <section class="contenedor medio">
      <header class="encabezado-pagina">
        <p class="eyebrow">Cuenta</p>
        <h1>Crear cuenta</h1>
        <p>Con tu cuenta puedes comprar, seguir tus pedidos y participar en el foro.</p>
      </header>
      <form class="panel" [formGroup]="formulario" (ngSubmit)="enviar()" novalidate>
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label" for="nombreUsuario">Nombre de usuario</label>
            <input id="nombreUsuario" class="form-control" formControlName="nombreUsuario" autocomplete="username" />
            <app-error-campo [control]="formulario.controls.nombreUsuario" [enviado]="enviado()" [mensajes]="{ pattern: 'Usa de 4 a 30 letras, números, punto o guion bajo.' }" />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="correo">Correo</label>
            <input id="correo" type="email" class="form-control" formControlName="correo" autocomplete="email" />
            <app-error-campo [control]="formulario.controls.correo" [enviado]="enviado()" />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="nombre">Nombre</label>
            <input id="nombre" class="form-control" formControlName="nombre" autocomplete="given-name" />
            <app-error-campo [control]="formulario.controls.nombre" [enviado]="enviado()" />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="apellido">Apellido</label>
            <input id="apellido" class="form-control" formControlName="apellido" autocomplete="family-name" />
            <app-error-campo [control]="formulario.controls.apellido" [enviado]="enviado()" />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="telefono">Teléfono (opcional)</label>
            <input id="telefono" class="form-control" formControlName="telefono" autocomplete="tel" placeholder="+56912345678" />
            <app-error-campo [control]="formulario.controls.telefono" [enviado]="enviado()" [mensajes]="{ pattern: 'Usa de 8 a 15 dígitos, con + opcional.' }" />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="direccion">Dirección (opcional)</label>
            <input id="direccion" class="form-control" formControlName="direccion" autocomplete="street-address" />
            <app-error-campo [control]="formulario.controls.direccion" [enviado]="enviado()" />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="clave">Clave</label>
            <input id="clave" type="password" class="form-control" formControlName="clave" maxlength="64" autocomplete="new-password" />
            <app-medidor-clave [clave]="clave() ?? ''" />
            <app-error-campo [control]="formulario.controls.clave" [enviado]="enviado()" />
          </div>
          <div class="col-md-6">
            <label class="form-label" for="confirmacion">Repite la clave</label>
            <input id="confirmacion" type="password" class="form-control" formControlName="confirmacion" maxlength="64" autocomplete="new-password" />
            <app-error-campo [control]="formulario.controls.confirmacion" [enviado]="enviado()" />
            @if (formulario.hasError('noCoinciden') && (formulario.controls.confirmacion.touched || enviado())) {
              <div class="invalid-feedback d-block" role="alert">Las claves no coinciden.</div>
            }
          </div>
        </div>
        <button type="submit" class="btn btn-acento w-100 mt-4" [disabled]="procesando()">{{ procesando() ? 'Creando cuenta…' : 'Crear cuenta' }}</button>
        <p class="text-center small texto-2 mt-3 mb-0">¿Ya tienes cuenta? <a routerLink="/cuenta/ingresar">Ingresa</a></p>
      </form>
    </section>
  `,
})
export class Registro {
  private readonly cuentas = inject(CuentasService);
  private readonly sesion = inject(SesionService);
  private readonly avisos = inject(AvisosService);
  private readonly router = inject(Router);
  readonly enviado = signal(false);
  readonly procesando = signal(false);

  readonly formulario = inject(FormBuilder).nonNullable.group(
    {
      nombreUsuario: ['', [Validators.required, Validators.pattern(PATRON_USUARIO)]],
      correo: ['', [Validators.required, Validators.email, Validators.maxLength(120)]],
      nombre: ['', [Validators.required, Validators.maxLength(60)]],
      apellido: ['', [Validators.required, Validators.maxLength(60)]],
      telefono: ['', [Validators.pattern(PATRON_TELEFONO_OPCIONAL)]],
      direccion: ['', [Validators.maxLength(200)]],
      clave: ['', [Validators.required, claveSegura()]],
      confirmacion: ['', [Validators.required]],
    },
    { validators: coinciden('clave', 'confirmacion') },
  );

  readonly clave = toSignal(this.formulario.controls.clave.valueChanges, { initialValue: '' });

  enviar(): void {
    this.enviado.set(true);
    if (this.formulario.invalid || this.procesando()) {
      this.formulario.markAllAsTouched();
      return;
    }
    const datos = this.formulario.getRawValue();
    this.procesando.set(true);
    this.cuentas
      .registrar({
        nombreUsuario: datos.nombreUsuario.trim(),
        correo: datos.correo.trim(),
        clave: datos.clave,
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        telefono: datos.telefono.trim() || null,
        direccion: datos.direccion.trim() || null,
      })
      .pipe(switchMap(() => this.sesion.iniciar(datos.nombreUsuario.trim(), datos.clave)))
      .subscribe({
        next: () => {
          this.avisos.exito('Tu cuenta quedó creada.');
          this.router.navigateByUrl('/tienda');
        },
        error: () => this.procesando.set(false),
      });
  }
}
