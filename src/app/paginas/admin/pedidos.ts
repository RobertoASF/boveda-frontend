import { Component, inject, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, catchError, merge, of, switchMap } from 'rxjs';

import { Modal } from '../../compartido/modal/modal';
import { ESTADOS_PEDIDO, EstadoPedido, Pedido, ResumenPedidos } from '../../core/modelos/pedido';
import { AvisosService } from '../../core/servicios/avisos.service';
import { PedidosService } from '../../core/servicios/pedidos.service';
import { EtiquetaPipe, FechaPipe, PesosPipe } from '../../core/utilidades/formato';

@Component({
  selector: 'app-pedidos-admin',
  imports: [FormsModule, Modal, PesosPipe, FechaPipe, EtiquetaPipe],
  template: `
    <div class="cuadricula-metricas mb-4">
      @for (r of resumen(); track r.estado) {
        <button type="button" class="panel metrica text-start" [class.seleccionada]="estado() === r.estado" (click)="estado.set(estado() === r.estado ? null : r.estado)" [attr.aria-pressed]="estado() === r.estado">
          <span class="valor">{{ r.cantidad }}</span>
          <span class="nombre">{{ r.estado | etiqueta }} · <span class="mono">{{ r.monto | pesos }}</span></span>
        </button>
      }
    </div>
    <div class="d-flex flex-wrap gap-2 align-items-center mb-3">
      <label class="small texto-2" for="estado-pedido">Estado</label>
      <select id="estado-pedido" class="form-select form-select-sm w-auto" [ngModel]="estado()" (ngModelChange)="estado.set($event)">
        <option [ngValue]="null">Todos</option>
        @for (e of estados; track e) { <option [ngValue]="e">{{ e | etiqueta }}</option> }
      </select>
    </div>
    <div class="panel p-0 tabla-responsive">
      <table class="table align-middle m-0">
        <thead><tr><th>N°</th><th>Cliente</th><th>Fecha</th><th>Entrega</th><th class="text-end">Total</th><th>Estado</th><th class="text-end">Acciones</th></tr></thead>
        <tbody>
          @for (p of pedidos(); track p.id) {
            <tr>
              <td class="mono">#{{ p.id }}</td>
              <td>{{ p.nombreUsuario }}<span class="d-block small texto-3">{{ p.destinatario }}</span></td>
              <td class="small">{{ p.fechaCreacion | fecha }}</td>
              <td class="small">{{ p.metodoEnvio | etiqueta }}{{ p.comuna ? ' · ' + p.comuna : '' }}</td>
              <td class="text-end mono">{{ p.total | pesos }}</td>
              <td><span [class]="'etiqueta estado-' + p.estado">{{ p.estado | etiqueta }}</span></td>
              <td class="text-end"><button type="button" class="btn btn-fantasma btn-sm" (click)="abrir(p)">Gestionar</button></td>
            </tr>
          } @empty {
            <tr><td colspan="7" class="vacio">No hay pedidos con ese estado.</td></tr>
          }
        </tbody>
      </table>
    </div>

    <app-modal [abierto]="!!seleccionado()" [titulo]="'Pedido #' + (seleccionado()?.id ?? '')" [eyebrow]="seleccionado()?.nombreUsuario ?? ''" ancho="min(640px, 100%)" (cerrado)="seleccionado.set(null)">
      @if (seleccionado(); as p) {
        <ul class="list-unstyled small mb-3">
          @for (d of p.detalles; track d.productoId) {
            <li class="dl-fila"><span>{{ d.cantidad }} × {{ d.nombreProducto }}</span><span class="mono">{{ d.subtotal | pesos }}</span></li>
          }
        </ul>
        <ol class="linea-tiempo mb-3">
          @for (h of p.historial; track h.fecha + h.estado) {
            <li><span [class]="'etiqueta estado-' + h.estado">{{ h.estado | etiqueta }}</span> <span class="small texto-3">{{ h.fecha | fecha }} · {{ h.autor }}{{ h.comentario ? ' · ' + h.comentario : '' }}</span></li>
          }
        </ol>
        @if (p.siguientesEstados.length) {
          <div class="row g-2 align-items-end">
            <div class="col-sm-4">
              <label class="form-label small" for="nuevo-estado">Nuevo estado</label>
              <select id="nuevo-estado" class="form-select" [(ngModel)]="nuevoEstado">
                @for (e of p.siguientesEstados; track e) { <option [ngValue]="e">{{ e | etiqueta }}</option> }
              </select>
            </div>
            <div class="col-sm-8">
              <label class="form-label small" for="comentario-estado">Comentario (opcional)</label>
              <input id="comentario-estado" class="form-control" [(ngModel)]="comentario" maxlength="300" />
            </div>
          </div>
          <div class="text-end mt-3"><button type="button" class="btn btn-acento" [disabled]="procesando()" (click)="cambiarEstado(p)">Actualizar estado</button></div>
        } @else {
          <p class="texto-3 small m-0">Este pedido está en un estado final.</p>
        }
      }
    </app-modal>
  `,
  styles: `
    .metrica { border: 1px solid var(--border-subtle); color: var(--ink-1); transition: border-color var(--dur-fast) var(--ease-out-expo); }
    .metrica.seleccionada, .metrica:hover { border-color: var(--accent); }
  `,
})
export class PedidosAdmin {
  private readonly servicio = inject(PedidosService);
  private readonly avisos = inject(AvisosService);
  private readonly recargar = new Subject<void>();
  readonly estados = ESTADOS_PEDIDO;
  readonly estado = signal<EstadoPedido | null>(null);
  readonly seleccionado = signal<Pedido | null>(null);
  readonly procesando = signal(false);
  nuevoEstado: EstadoPedido | null = null;
  comentario = '';

  readonly pedidos = toSignal(
    merge(toObservable(this.estado), this.recargar).pipe(
      switchMap(() => this.servicio.listar(this.estado()).pipe(catchError(() => of([] as Pedido[])))),
    ),
    { initialValue: [] as Pedido[] },
  );
  readonly resumen = toSignal(
    merge(of(undefined), this.recargar).pipe(switchMap(() => this.servicio.resumen().pipe(catchError(() => of([] as ResumenPedidos[]))))),
    { initialValue: [] as ResumenPedidos[] },
  );

  abrir(p: Pedido): void {
    this.nuevoEstado = p.siguientesEstados[0] ?? null;
    this.comentario = '';
    this.seleccionado.set(p);
  }

  cambiarEstado(p: Pedido): void {
    if (!this.nuevoEstado) {
      return;
    }
    this.procesando.set(true);
    this.servicio.cambiarEstado(p.id, this.nuevoEstado, this.comentario.trim() || null).subscribe({
      next: (actualizado) => {
        this.procesando.set(false);
        this.seleccionado.set(null);
        this.avisos.exito(`Pedido #${actualizado.id} en estado ${actualizado.estado.toLowerCase()}.`);
        this.recargar.next();
      },
      error: () => this.procesando.set(false),
    });
  }
}
