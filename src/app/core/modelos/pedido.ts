export type EstadoPedido = 'PENDIENTE' | 'PAGADO' | 'ENVIADO' | 'ENTREGADO' | 'CANCELADO';
export type MetodoEnvio = 'DESPACHO' | 'RETIRO';

export const ESTADOS_PEDIDO: EstadoPedido[] = ['PENDIENTE', 'PAGADO', 'ENVIADO', 'ENTREGADO', 'CANCELADO'];

/** Mismas reglas de costo que ms-pedidos, solo para mostrar el total estimado antes de confirmar. */
export const COSTO_DESPACHO = 3990;
export const DESPACHO_GRATIS_DESDE = 50000;

export interface DetallePedido {
  productoId: number;
  sku: string;
  nombreProducto: string;
  precioUnitario: number;
  cantidad: number;
  subtotal: number;
}

export interface HistorialEstado {
  estado: EstadoPedido;
  autor: string;
  comentario: string | null;
  fecha: string;
}

export interface Pedido {
  id: number;
  usuarioId: number;
  nombreUsuario: string;
  estado: EstadoPedido;
  siguientesEstados: EstadoPedido[];
  metodoEnvio: MetodoEnvio;
  destinatario: string;
  telefono: string;
  direccion: string | null;
  comuna: string | null;
  region: string | null;
  notas: string | null;
  subtotal: number;
  costoEnvio: number;
  total: number;
  codigoPago: string | null;
  fechaCreacion: string;
  fechaPago: string | null;
  detalles: DetallePedido[];
  historial: HistorialEstado[];
}

export interface NuevoPedido {
  items: { productoId: number; cantidad: number }[];
  metodoEnvio: MetodoEnvio;
  destinatario: string;
  telefono: string;
  direccion: string | null;
  comuna: string | null;
  region: string | null;
  notas: string | null;
}

export interface ResumenPedidos {
  estado: EstadoPedido;
  cantidad: number;
  monto: number;
}

export function costoEnvio(metodo: MetodoEnvio, subtotal: number): number {
  if (metodo === 'RETIRO' || subtotal >= DESPACHO_GRATIS_DESDE) {
    return 0;
  }
  return COSTO_DESPACHO;
}
