import { Component, inject, input, numberAttribute, signal } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';

import { Pedido } from '../../../core/modelos/pedido';
import { AvisosService } from '../../../core/servicios/avisos.service';
import { PedidosService } from '../../../core/servicios/pedidos.service';
import { EtiquetaPipe, FechaPipe, PesosPipe } from '../../../core/utilidades/formato';

@Component({
  selector: 'app-pedido',
  imports: [RouterLink, PesosPipe, FechaPipe, EtiquetaPipe],
  template: `
    <section class="contenedor">
      <nav aria-label="Ruta" class="small mb-3"><a routerLink="/pedidos">Mis pedidos</a> <span class="texto-3">/ #{{ id() }}</span></nav>
      @if (pedido(); as p) {
        <header class="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
          <div>
            <p class="eyebrow">{{ p.fechaCreacion | fecha }}</p>
            <h1 class="m-0">Pedido <span class="mono">#{{ p.id }}</span></h1>
          </div>
          <div class="d-flex gap-2 align-items-center">
            <span [class]="'etiqueta estado-' + p.estado">{{ p.estado | etiqueta }}</span>
            @if (p.estado === 'PENDIENTE') {
              <button type="button" class="btn btn-acento" [disabled]="procesando()" (click)="pagar(p)">Pagar (simulado)</button>
              <button type="button" class="btn btn-peligro" [disabled]="procesando()" (click)="cancelar(p)">Cancelar</button>
            }
          </div>
        </header>
        <div class="row g-4">
          <div class="col-lg-7">
            <div class="panel">
              <h2 class="h5">Productos</h2>
              <div class="tabla-responsive">
                <table class="table align-middle m-0">
                  <thead><tr><th>Producto</th><th class="text-end">Precio</th><th class="text-end">Cant.</th><th class="text-end">Subtotal</th></tr></thead>
                  <tbody>
                    @for (d of p.detalles; track d.productoId) {
                      <tr>
                        <td><a [routerLink]="['/tienda', d.productoId]">{{ d.nombreProducto }}</a><span class="d-block small texto-3 mono">{{ d.sku }}</span></td>
                        <td class="text-end mono">{{ d.precioUnitario | pesos }}</td>
                        <td class="text-end mono">{{ d.cantidad }}</td>
                        <td class="text-end mono">{{ d.subtotal | pesos }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
              <dl class="mt-3 mb-0">
                <div class="dl-fila"><dt>Subtotal</dt><dd class="mono">{{ p.subtotal | pesos }}</dd></div>
                <div class="dl-fila"><dt>Envío</dt><dd class="mono">{{ p.costoEnvio | pesos }}</dd></div>
                <div class="dl-fila fw-semibold"><dt>Total</dt><dd class="mono">{{ p.total | pesos }}</dd></div>
              </dl>
            </div>
            <div class="panel mt-4">
              <h2 class="h5">Entrega</h2>
              <dl class="m-0">
                <div class="dl-fila"><dt>Método</dt><dd>{{ p.metodoEnvio | etiqueta }}</dd></div>
                <div class="dl-fila"><dt>Recibe</dt><dd>{{ p.destinatario }} · {{ p.telefono }}</dd></div>
                @if (p.metodoEnvio === 'DESPACHO') {
                  <div class="dl-fila"><dt>Dirección</dt><dd>{{ p.direccion }}, {{ p.comuna }}, {{ p.region }}</dd></div>
                }
                @if (p.notas) {
                  <div class="dl-fila"><dt>Notas</dt><dd>{{ p.notas }}</dd></div>
                }
                @if (p.codigoPago) {
                  <div class="dl-fila"><dt>Código de pago</dt><dd class="mono">{{ p.codigoPago }}</dd></div>
                }
              </dl>
            </div>
          </div>
          <div class="col-lg-5">
            <div class="panel">
              <h2 class="h5">Historial de estados</h2>
              <ol class="linea-tiempo">
                @for (h of p.historial; track h.fecha + h.estado) {
                  <li>
                    <span [class]="'etiqueta estado-' + h.estado">{{ h.estado | etiqueta }}</span>
                    <span class="d-block small texto-3 mt-1">{{ h.fecha | fecha }} · {{ h.autor }}</span>
                    @if (h.comentario) {
                      <span class="d-block small texto-2">{{ h.comentario }}</span>
                    }
                  </li>
                }
              </ol>
            </div>
          </div>
        </div>
      } @else {
        <div class="esqueleto" style="height: 320px"></div>
      }
    </section>
  `,
})
export class PedidoDetalle {
  readonly id = input.required({ transform: numberAttribute });
  private readonly pedidos = inject(PedidosService);
  private readonly avisos = inject(AvisosService);
  readonly pedido = signal<Pedido | null>(null);
  readonly procesando = signal(false);

  constructor() {
    toObservable(this.id)
      .pipe(switchMap((id) => this.pedidos.obtener(id)))
      .subscribe({ next: (p) => this.pedido.set(p), error: () => undefined });
  }

  pagar(pedido: Pedido): void {
    this.ejecutar(this.pedidos.pagar(pedido.id), 'Pago simulado aprobado.');
  }

  cancelar(pedido: Pedido): void {
    this.ejecutar(this.pedidos.cancelar(pedido.id), 'Pedido cancelado. El stock volvió a la tienda.');
  }

  private ejecutar(accion: ReturnType<PedidosService['pagar']>, mensaje: string): void {
    this.procesando.set(true);
    accion.subscribe({
      next: (p) => {
        this.pedido.set(p);
        this.procesando.set(false);
        this.avisos.exito(mensaje);
      },
      error: () => this.procesando.set(false),
    });
  }
}
