import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ErrorCampo } from '../../../compartido/error-campo/error-campo';
import { MetodoEnvio, Pedido, costoEnvio } from '../../../core/modelos/pedido';
import { AvisosService } from '../../../core/servicios/avisos.service';
import { CarritoService } from '../../../core/servicios/carrito.service';
import { PedidosService } from '../../../core/servicios/pedidos.service';
import { SesionService } from '../../../core/servicios/sesion.service';
import { PesosPipe } from '../../../core/utilidades/formato';
import { PATRON_TELEFONO } from '../../../core/utilidades/validadores';

type Paso = 0 | 1 | 2;

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, RouterLink, ErrorCampo, PesosPipe],
  template: `
    <section class="contenedor">
      <header class="encabezado-pagina">
        <p class="eyebrow">Checkout</p>
        <h1>Finalizar compra</h1>
      </header>

      <ol class="pista" aria-label="Progreso de la compra">
        @for (nombre of pasos; track nombre; let i = $index) {
          <li [class.hecho]="i < paso()" [class.actual]="i === paso()" [attr.aria-current]="i === paso() ? 'step' : null">
            <span class="punto mono">{{ i + 1 }}</span>
            <span class="d-none d-sm-inline">{{ nombre }}</span>
          </li>
        }
        <span class="relleno" [style.transform]="'scaleX(' + paso() / (pasos.length - 1) + ')'" aria-hidden="true"></span>
      </ol>

      <div class="row g-4 mt-1">
        <div class="col-lg-8">
          @switch (paso()) {
            @case (0) {
              <div class="panel" [class]="'panel ' + direccion()">
                <h2 class="h4">Revisa tu carrito</h2>
                @for (linea of carrito.lineas(); track linea.producto.id) {
                  <div class="dl-fila">
                    <dt>{{ linea.cantidad }} × {{ linea.producto.nombre }}</dt>
                    <dd class="mono">{{ linea.producto.precio * linea.cantidad | pesos }}</dd>
                  </div>
                } @empty {
                  <div class="vacio">
                    <p>Tu carrito está vacío.</p>
                    <a routerLink="/tienda" class="btn btn-borde">Ir a la tienda</a>
                  </div>
                }
                <div class="d-flex justify-content-end mt-3">
                  <button type="button" class="btn btn-acento" [disabled]="!carrito.lineas().length" (click)="ir(1)">Continuar con la entrega</button>
                </div>
              </div>
            }
            @case (1) {
              <form class="panel" [class]="'panel ' + direccion()" [formGroup]="entrega" (ngSubmit)="crearPedido()" novalidate>
                <h2 class="h4">Entrega</h2>
                <fieldset class="metodos mb-3">
                  <legend class="form-label small">Método</legend>
                  <label class="metodo" [class.elegido]="metodo() === 'DESPACHO'">
                    <input type="radio" formControlName="metodoEnvio" value="DESPACHO" (change)="cambiarMetodo('DESPACHO')" />
                    <span class="fw-semibold">Despacho a domicilio</span>
                    <span class="small texto-3">$3.990, gratis desde $50.000</span>
                  </label>
                  <label class="metodo" [class.elegido]="metodo() === 'RETIRO'">
                    <input type="radio" formControlName="metodoEnvio" value="RETIRO" (change)="cambiarMetodo('RETIRO')" />
                    <span class="fw-semibold">Retiro en tienda</span>
                    <span class="small texto-3">Sin costo</span>
                  </label>
                </fieldset>
                <div class="row g-3">
                  <div class="col-md-7">
                    <label class="form-label" for="destinatario">Quién recibe</label>
                    <input id="destinatario" class="form-control" formControlName="destinatario" autocomplete="name" />
                    <app-error-campo [control]="entrega.controls.destinatario" [enviado]="enviado()" />
                  </div>
                  <div class="col-md-5">
                    <label class="form-label" for="telefono">Teléfono</label>
                    <input id="telefono" class="form-control" formControlName="telefono" autocomplete="tel" placeholder="+56912345678" />
                    <app-error-campo [control]="entrega.controls.telefono" [enviado]="enviado()" [mensajes]="{ pattern: 'Usa de 8 a 15 dígitos, con + opcional.' }" />
                  </div>
                  @if (metodo() === 'DESPACHO') {
                    <div class="col-12">
                      <label class="form-label" for="direccion">Dirección</label>
                      <input id="direccion" class="form-control" formControlName="direccion" autocomplete="street-address" />
                      <app-error-campo [control]="entrega.controls.direccion" [enviado]="enviado()" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label" for="comuna">Comuna</label>
                      <input id="comuna" class="form-control" formControlName="comuna" />
                      <app-error-campo [control]="entrega.controls.comuna" [enviado]="enviado()" />
                    </div>
                    <div class="col-md-6">
                      <label class="form-label" for="region">Región</label>
                      <input id="region" class="form-control" formControlName="region" />
                      <app-error-campo [control]="entrega.controls.region" [enviado]="enviado()" />
                    </div>
                  }
                  <div class="col-12">
                    <label class="form-label" for="notas">Notas (opcional)</label>
                    <textarea id="notas" class="form-control" rows="2" formControlName="notas"></textarea>
                    <app-error-campo [control]="entrega.controls.notas" [enviado]="enviado()" />
                  </div>
                </div>
                <div class="d-flex justify-content-between mt-4">
                  <button type="button" class="btn btn-fantasma" (click)="ir(0)">Volver</button>
                  <button type="submit" class="btn btn-acento" [disabled]="procesando()">{{ procesando() ? 'Creando pedido…' : 'Crear pedido' }}</button>
                </div>
              </form>
            }
            @case (2) {
              <div class="panel" [class]="'panel ' + direccion()">
                @if (pedido(); as p) {
                  @if (p.estado === 'PAGADO') {
                    <div class="text-center py-3">
                      <svg class="check" width="72" height="72" viewBox="0 0 52 52" aria-hidden="true">
                        <circle cx="26" cy="26" r="24" />
                        <path d="M15 27l7 7 15-15" />
                      </svg>
                      <h2 class="h3 mt-3">Pago aprobado</h2>
                      <p class="texto-2">Pedido <span class="mono">#{{ p.id }}</span> pagado. Código de pago <span class="mono">{{ p.codigoPago }}</span>.</p>
                      <div class="d-flex justify-content-center gap-2">
                        <a class="btn btn-acento" [routerLink]="['/pedidos', p.id]">Seguir mi pedido</a>
                        <a class="btn btn-borde" routerLink="/tienda">Seguir comprando</a>
                      </div>
                    </div>
                  } @else {
                    <h2 class="h4">Pago simulado</h2>
                    <p class="texto-2">Tu pedido <span class="mono">#{{ p.id }}</span> quedó reservado con estado pendiente. Este pago es una simulación: no se cobra ningún medio real.</p>
                    <div class="aviso mb-3">Total a pagar: <strong class="mono">{{ p.total | pesos }}</strong></div>
                    <div class="d-flex flex-wrap justify-content-between gap-2">
                      <a class="btn btn-fantasma" [routerLink]="['/pedidos', p.id]">Pagar más tarde</a>
                      <button type="button" class="btn btn-acento" [disabled]="procesando()" (click)="pagar(p)">{{ procesando() ? 'Procesando…' : 'Pagar ahora' }}</button>
                    </div>
                  }
                }
              </div>
            }
          }
        </div>
        <aside class="col-lg-4">
          <div class="panel resumen">
            <h2 class="h5">Resumen</h2>
            <dl class="m-0">
              <div class="dl-fila"><dt>Productos</dt><dd class="mono">{{ pedido()?.subtotal ?? carrito.subtotal() | pesos }}</dd></div>
              <div class="dl-fila"><dt>Envío</dt><dd class="mono">{{ (pedido()?.costoEnvio ?? envio()) === 0 ? 'Gratis' : (pedido()?.costoEnvio ?? envio() | pesos) }}</dd></div>
              <div class="dl-fila total"><dt>Total</dt><dd class="mono">{{ pedido()?.total ?? carrito.subtotal() + envio() | pesos }}</dd></div>
            </dl>
            @if (!pedido()) {
              <p class="small texto-3 mt-2 mb-0">El total definitivo lo calcula la tienda con los precios y el stock vigentes.</p>
            }
          </div>
        </aside>
      </div>
    </section>
  `,
  styles: `
    .pista { position: relative; display: flex; justify-content: space-between; list-style: none; padding: 0; margin: 0; }
    .pista::before, .relleno { content: ''; position: absolute; left: 14px; right: 14px; top: 14px; height: 2px; background: var(--border-subtle); }
    .relleno { background: var(--accent); transform-origin: left; transition: transform var(--dur-slow) var(--ease-out-expo); }
    .pista li { position: relative; z-index: 1; display: flex; align-items: center; gap: 0.5rem; color: var(--ink-3); background: var(--canvas); padding-right: 0.5rem; }
    .punto { display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%; border: 2px solid var(--border-strong); background: var(--surface-1); font-size: var(--text-xs); transition: background var(--dur-base) var(--ease-out-expo), border-color var(--dur-base) var(--ease-out-expo); }
    .pista li.actual { color: var(--ink-1); }
    .pista li.actual .punto { border-color: var(--accent); color: var(--accent); }
    .pista li.hecho .punto { background: var(--accent); border-color: var(--accent); color: var(--ink-on-accent); }
    .metodos { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr)); gap: 0.75rem; border: 0; padding: 0; }
    .metodo { display: grid; gap: 0.15rem; padding: 0.85rem 1rem; border: 1px solid var(--border-strong); border-radius: var(--radius-card); cursor: pointer; transition: border-color var(--dur-fast) var(--ease-out-expo), background var(--dur-fast) var(--ease-out-expo); }
    .metodo input { position: absolute; opacity: 0; }
    .metodo:focus-within { outline: 2px solid var(--accent); outline-offset: 2px; }
    .metodo.elegido { border-color: var(--accent); background: var(--accent-soft); }
    .resumen { position: sticky; top: calc(var(--header-h) + 1rem); }
    .total { font-weight: 600; border-top: 1px solid var(--border-subtle); margin-top: 0.5rem; padding-top: 0.75rem; }
    .check circle { fill: none; stroke: var(--success); stroke-width: 2; stroke-dasharray: 160; stroke-dashoffset: 160; animation: trazo var(--dur-slow) var(--ease-out-expo) forwards; }
    .check path { fill: none; stroke: var(--success); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; stroke-dasharray: 40; stroke-dashoffset: 40; animation: trazo var(--dur-base) var(--ease-out-expo) var(--dur-base) forwards; }
  `,
})
export class Checkout {
  readonly carrito = inject(CarritoService);
  private readonly pedidos = inject(PedidosService);
  private readonly avisos = inject(AvisosService);
  private readonly router = inject(Router);
  private readonly usuario = inject(SesionService).usuario();

  readonly pasos = ['Carrito', 'Entrega', 'Pago'];
  readonly paso = signal<Paso>(0);
  readonly direccion = signal<'paso-adelante' | 'paso-atras'>('paso-adelante');
  readonly metodo = signal<MetodoEnvio>('DESPACHO');
  readonly enviado = signal(false);
  readonly procesando = signal(false);
  readonly pedido = signal<Pedido | null>(null);
  readonly envio = computed(() => costoEnvio(this.metodo(), this.carrito.subtotal()));

  readonly entrega = inject(FormBuilder).nonNullable.group({
    metodoEnvio: ['DESPACHO' as MetodoEnvio],
    destinatario: [this.nombreCompleto(), [Validators.required, Validators.minLength(3), Validators.maxLength(120)]],
    telefono: [this.usuario?.telefono ?? '', [Validators.required, Validators.pattern(PATRON_TELEFONO)]],
    direccion: [this.usuario?.direccion ?? '', [Validators.required, Validators.maxLength(200)]],
    comuna: ['', [Validators.required, Validators.maxLength(60)]],
    region: ['', [Validators.required, Validators.maxLength(60)]],
    notas: ['', [Validators.maxLength(300)]],
  });

  ir(paso: Paso): void {
    this.direccion.set(paso > this.paso() ? 'paso-adelante' : 'paso-atras');
    this.paso.set(paso);
  }

  cambiarMetodo(metodo: MetodoEnvio): void {
    this.metodo.set(metodo);
    const controles = [this.entrega.controls.direccion, this.entrega.controls.comuna, this.entrega.controls.region];
    controles.forEach((c) => (metodo === 'DESPACHO' ? c.enable() : c.disable()));
  }

  crearPedido(): void {
    this.enviado.set(true);
    if (this.entrega.invalid || this.procesando()) {
      this.entrega.markAllAsTouched();
      return;
    }
    const datos = this.entrega.getRawValue();
    const despacho = this.metodo() === 'DESPACHO';
    this.procesando.set(true);
    this.pedidos
      .crear({
        items: this.carrito.lineas().map((l) => ({ productoId: l.producto.id, cantidad: l.cantidad })),
        metodoEnvio: this.metodo(),
        destinatario: datos.destinatario.trim(),
        telefono: datos.telefono.trim(),
        direccion: despacho ? datos.direccion.trim() : null,
        comuna: despacho ? datos.comuna.trim() : null,
        region: despacho ? datos.region.trim() : null,
        notas: datos.notas.trim() || null,
      })
      .subscribe({
        next: (pedido) => {
          this.procesando.set(false);
          this.carrito.vaciar();
          this.pedido.set(pedido);
          this.ir(2);
        },
        error: () => this.procesando.set(false),
      });
  }

  pagar(pedido: Pedido): void {
    this.procesando.set(true);
    this.pedidos.pagar(pedido.id).subscribe({
      next: (pagado) => {
        this.procesando.set(false);
        this.pedido.set(pagado);
        this.avisos.exito(`Pedido #${pagado.id} pagado.`);
      },
      error: () => {
        this.procesando.set(false);
        this.router.navigate(['/pedidos', pedido.id]);
      },
    });
  }

  private nombreCompleto(): string {
    return this.usuario ? `${this.usuario.nombre} ${this.usuario.apellido}`.trim() : '';
  }
}
