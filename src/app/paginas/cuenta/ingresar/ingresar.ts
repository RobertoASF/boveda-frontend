import { Component, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ErrorCampo } from '../../../compartido/error-campo/error-campo';
import { AvisosService } from '../../../core/servicios/avisos.service';
import { SesionService } from '../../../core/servicios/sesion.service';

@Component({
  selector: 'app-ingresar',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo],
  template: `
    <section class="contenedor angosto">
      <header class="encabezado-pagina text-center">
        <p class="eyebrow">Cuenta</p>
        <h1>Ingresar</h1>
        <p>Usa tu nombre de usuario o tu correo.</p>
      </header>
      <form class="panel" [formGroup]="formulario" (ngSubmit)="enviar()" novalidate>
        <div class="mb-3">
          <label class="form-label" for="usuario">Usuario o correo</label>
          <input id="usuario" class="form-control" formControlName="usuario" autocomplete="username" />
          <app-error-campo [control]="formulario.controls.usuario" [enviado]="enviado()" />
        </div>
        <div class="mb-2">
          <label class="form-label" for="clave">Clave</label>
          <input id="clave" type="password" class="form-control" formControlName="clave" autocomplete="current-password" />
          <app-error-campo [control]="formulario.controls.clave" [enviado]="enviado()" />
        </div>
        <div class="text-end mb-3"><a routerLink="/cuenta/recuperar" class="small">Olvidé mi clave</a></div>
        <button type="submit" class="btn btn-acento w-100" [disabled]="procesando()">{{ procesando() ? 'Ingresando…' : 'Ingresar' }}</button>
        <p class="text-center small texto-2 mt-3 mb-0">¿No tienes cuenta? <a routerLink="/cuenta/registro">Crea una</a></p>
      </form>
    </section>
  `,
})
export class Ingresar {
  /** Ruta a la que vuelve tras ingresar, la deja el guard en la query. */
  readonly volver = input<string>('');
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  private readonly avisos = inject(AvisosService);
  readonly enviado = signal(false);
  readonly procesando = signal(false);

  readonly formulario = inject(FormBuilder).nonNullable.group({
    usuario: ['', [Validators.required, Validators.maxLength(120)]],
    clave: ['', [Validators.required, Validators.maxLength(64)]],
  });

  enviar(): void {
    this.enviado.set(true);
    if (this.formulario.invalid || this.procesando()) {
      return;
    }
    const { usuario, clave } = this.formulario.getRawValue();
    this.procesando.set(true);
    this.sesion.iniciar(usuario.trim(), clave).subscribe({
      next: (r) => {
        this.avisos.exito(`Hola, ${r.usuario.nombre}.`);
        const destino = this.volver();
        this.router.navigateByUrl(destino && destino.startsWith('/') && !destino.startsWith('//') ? destino : '/');
      },
      error: () => this.procesando.set(false),
    });
  }
}
