import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, map, of } from 'rxjs';

import { Pedido } from '../../../core/modelos/pedido';
import { PedidosService } from '../../../core/servicios/pedidos.service';
import { EtiquetaPipe, FechaPipe, PesosPipe } from '../../../core/utilidades/formato';

@Component({
  selector: 'app-mis-pedidos',
  imports: [RouterLink, PesosPipe, FechaPipe, EtiquetaPipe],
  template: `
    <section class="contenedor">
      <header class="encabezado-pagina">
        <p class="eyebrow">Cuenta</p>
        <h1>Mis pedidos</h1>
        <p>Revisa el estado de cada compra y su historial.</p>
      </header>
      @if (pedidos(); as lista) {
        <div class="d-grid gap-3">
          @for (pedido of lista; track pedido.id) {
            <a class="panel fila-pedido" [routerLink]="['/pedidos', pedido.id]">
              <div>
                <p class="m-0 fw-semibold">Pedido <span class="mono">#{{ pedido.id }}</span></p>
                <p class="m-0 small texto-3">{{ pedido.fechaCreacion | fecha }} · {{ pedido.detalles.length }} productos · {{ pedido.metodoEnvio | etiqueta }}</p>
              </div>
              <div class="d-flex align-items-center gap-3">
                <span [class]="'etiqueta estado-' + pedido.estado">{{ pedido.estado | etiqueta }}</span>
                <span class="mono fw-semibold">{{ pedido.total | pesos }}</span>
              </div>
            </a>
          } @empty {
            <div class="vacio">
              <p>Todavía no tienes pedidos.</p>
              <a routerLink="/tienda" class="btn btn-acento">Ir a la tienda</a>
            </div>
          }
        </div>
      } @else {
        <div class="esqueleto" style="height: 180px"></div>
      }
    </section>
  `,
  styles: `
    .fila-pedido { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; color: var(--ink-1); transition: border-color var(--dur-fast) var(--ease-out-expo); }
    .fila-pedido:hover { border-color: var(--accent); }
  `,
})
export class MisPedidos {
  readonly pedidos = toSignal(
    inject(PedidosService)
      .mios()
      .pipe(
        map((lista) => [...lista].sort((a, b) => b.id - a.id)),
        catchError(() => of([] as Pedido[])),
      ),
  );
}
