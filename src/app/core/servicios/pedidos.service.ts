import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { EstadoPedido, NuevoPedido, Pedido, ResumenPedidos } from '../modelos/pedido';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class PedidosService {
  private readonly api = inject(ApiService);

  crear(pedido: NuevoPedido): Observable<Pedido> {
    return this.api.post<Pedido>('/pedidos', pedido);
  }

  mios(): Observable<Pedido[]> {
    return this.api.get<Pedido[]>('/pedidos/mios');
  }

  obtener(id: number): Observable<Pedido> {
    return this.api.get<Pedido>(`/pedidos/${id}`);
  }

  pagar(id: number): Observable<Pedido> {
    return this.api.post<Pedido>(`/pedidos/${id}/pago`);
  }

  cancelar(id: number): Observable<Pedido> {
    return this.api.post<Pedido>(`/pedidos/${id}/cancelar`);
  }

  listar(estado?: EstadoPedido | null): Observable<Pedido[]> {
    return this.api.get<Pedido[]>('/pedidos', { estado });
  }

  cambiarEstado(id: number, estado: EstadoPedido, comentario: string | null): Observable<Pedido> {
    return this.api.patch<Pedido>(`/pedidos/${id}/estado`, { estado, comentario });
  }

  resumen(): Observable<ResumenPedidos[]> {
    return this.api.get<ResumenPedidos[]>('/pedidos/resumen');
  }
}
