import { Injectable, computed } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject } from 'rxjs';

import { Producto } from '../modelos/catalogo';

export interface LineaCarrito {
  producto: Producto;
  cantidad: number;
}

const CLAVE = 'boveda.carrito';
export const MAXIMO_POR_PRODUCTO = 20;

/** Observer del carrito, persistido en localStorage. El precio final siempre lo define ms-pedidos. */
@Injectable({ providedIn: 'root' })
export class CarritoService {
  private readonly estado = new BehaviorSubject<LineaCarrito[]>(this.leer());

  readonly lineas$ = this.estado.asObservable();
  readonly lineas = toSignal(this.lineas$, { initialValue: this.estado.value });
  readonly unidades = computed(() => this.lineas().reduce((total, l) => total + l.cantidad, 0));
  readonly subtotal = computed(() => this.lineas().reduce((total, l) => total + l.cantidad * l.producto.precio, 0));

  agregar(producto: Producto, cantidad = 1): void {
    const lineas = [...this.estado.value];
    const existente = lineas.findIndex((l) => l.producto.id === producto.id);
    const tope = Math.min(MAXIMO_POR_PRODUCTO, producto.stock);
    if (existente >= 0) {
      lineas[existente] = { producto, cantidad: Math.min(tope, lineas[existente].cantidad + cantidad) };
    } else {
      lineas.push({ producto, cantidad: Math.min(tope, cantidad) });
    }
    this.publicar(lineas.filter((l) => l.cantidad > 0));
  }

  cambiarCantidad(productoId: number, cantidad: number): void {
    const lineas = this.estado.value
      .map((l) => {
        const tope = Math.min(MAXIMO_POR_PRODUCTO, l.producto.stock);
        return l.producto.id === productoId ? { ...l, cantidad: Math.max(0, Math.min(tope, cantidad)) } : l;
      })
      .filter((l) => l.cantidad > 0);
    this.publicar(lineas);
  }

  quitar(productoId: number): void {
    this.publicar(this.estado.value.filter((l) => l.producto.id !== productoId));
  }

  vaciar(): void {
    this.publicar([]);
  }

  private publicar(lineas: LineaCarrito[]): void {
    localStorage.setItem(CLAVE, JSON.stringify(lineas));
    this.estado.next(lineas);
  }

  private leer(): LineaCarrito[] {
    try {
      const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
      return Array.isArray(guardado) ? guardado : [];
    } catch {
      return [];
    }
  }
}
