import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ErrorCampo } from '../../../compartido/error-campo/error-campo';
import { MedidorClave } from '../../../compartido/medidor-clave/medidor-clave';
import { CodigoRecuperacion } from '../../../core/modelos/usuario';
import { AvisosService } from '../../../core/servicios/avisos.service';
import { CuentasService } from '../../../core/servicios/cuentas.service';
import { FechaPipe } from '../../../core/utilidades/formato';
import { PATRON_CODIGO, claveSegura, coinciden } from '../../../core/utilidades/validadores';

/** Recuperación en dos pasos: se pide un código y con él se define la nueva clave. */
@Component({
  selector: 'app-recuperar',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo, MedidorClave, FechaPipe],
  template: `
    <section class="contenedor angosto">
      <header class="encabezado-pagina text-center">
        <p class="eyebrow">Cuenta</p>
        <h1>Recuperar clave</h1>
      </header>
      @if (!codigo()) {
        <form class="panel paso-adelante" [formGroup]="solicitud" (ngSubmit)="pedirCodigo()" novalidate>
          <p class="texto-2">Ingresa el correo de tu cuenta y te daremos un código de 6 dígitos.</p>
          <label class="form-label" for="correo">Correo</label>
          <input id="correo" type="email" class="form-control" formControlName="correo" autocomplete="email" />
          <app-error-campo [control]="solicitud.controls.correo" [enviado]="enviado()" />
          <button type="submit" class="btn btn-acento w-100 mt-3" [disabled]="procesando()">Obtener código</button>
        </form>
      } @else {
        <form class="panel paso-adelante" [formGroup]="restablecimiento" (ngSubmit)="restablecer()" novalidate>
          <div class="aviso mb-3">
            Tu código es <strong class="mono fs-5">{{ codigo()!.codigo }}</strong>. Vence el {{ codigo()!.expira | fecha }}.
            <span class="d-block small texto-3">En esta versión académica el código se muestra en pantalla en lugar de enviarse por correo.</span>
          </div>
          <div class="mb-3">
            <label class="form-label" for="codigo">Código</label>
            <input id="codigo" class="form-control mono" formControlName="codigo" inputmode="numeric" maxlength="6" autocomplete="one-time-code" />
            <app-error-campo [control]="restablecimiento.controls.codigo" [enviado]="enviado()" [mensajes]="{ pattern: 'El código tiene 6 dígitos.' }" />
          </div>
          <div class="mb-3">
            <label class="form-label" for="nuevaClave">Nueva clave</label>
            <input id="nuevaClave" type="password" class="form-control" formControlName="nuevaClave" maxlength="64" autocomplete="new-password" />
            <app-medidor-clave [clave]="nuevaClave() ?? ''" />
            <app-error-campo [control]="restablecimiento.controls.nuevaClave" [enviado]="enviado()" />
          </div>
          <div class="mb-3">
            <label class="form-label" for="confirmacion">Repite la clave</label>
            <input id="confirmacion" type="password" class="form-control" formControlName="confirmacion" maxlength="64" autocomplete="new-password" />
            @if (restablecimiento.hasError('noCoinciden') && (restablecimiento.controls.confirmacion.touched || enviado())) {
              <div class="invalid-feedback d-block" role="alert">Las claves no coinciden.</div>
            }
          </div>
          <button type="submit" class="btn btn-acento w-100" [disabled]="procesando()">Guardar nueva clave</button>
          <button type="button" class="btn btn-fantasma w-100 mt-2" (click)="codigo.set(null)">Pedir otro código</button>
        </form>
      }
      <p class="text-center small mt-3"><a routerLink="/cuenta/ingresar">Volver a ingresar</a></p>
    </section>
  `,
})
export class Recuperar {
  private readonly cuentas = inject(CuentasService);
  private readonly avisos = inject(AvisosService);
  private readonly router = inject(Router);
  private readonly fb = inject(FormBuilder).nonNullable;
  readonly codigo = signal<CodigoRecuperacion | null>(null);
  readonly enviado = signal(false);
  readonly procesando = signal(false);

  readonly solicitud = this.fb.group({ correo: ['', [Validators.required, Validators.email]] });
  readonly restablecimiento = this.fb.group(
    {
      codigo: ['', [Validators.required, Validators.pattern(PATRON_CODIGO)]],
      nuevaClave: ['', [Validators.required, claveSegura()]],
      confirmacion: ['', [Validators.required]],
    },
    { validators: coinciden('nuevaClave', 'confirmacion') },
  );
  readonly nuevaClave = toSignal(this.restablecimiento.controls.nuevaClave.valueChanges, { initialValue: '' });

  pedirCodigo(): void {
    this.enviado.set(true);
    if (this.solicitud.invalid) {
      return;
    }
    this.procesando.set(true);
    this.cuentas.recuperar(this.solicitud.getRawValue().correo.trim()).subscribe({
      next: (codigo) => {
        this.procesando.set(false);
        this.enviado.set(false);
        this.codigo.set(codigo);
      },
      error: () => this.procesando.set(false),
    });
  }

  restablecer(): void {
    this.enviado.set(true);
    if (this.restablecimiento.invalid) {
      this.restablecimiento.markAllAsTouched();
      return;
    }
    const { codigo, nuevaClave } = this.restablecimiento.getRawValue();
    this.procesando.set(true);
    this.cuentas.restablecer(this.solicitud.getRawValue().correo.trim(), codigo, nuevaClave).subscribe({
      next: () => {
        this.avisos.exito('Clave actualizada. Ya puedes ingresar.');
        this.router.navigateByUrl('/cuenta/ingresar');
      },
      error: () => this.procesando.set(false),
    });
  }
}
