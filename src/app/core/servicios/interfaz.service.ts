import { Injectable, effect, signal } from '@angular/core';

export type NivelMovimiento = 'normal' | 'subtle' | 'reduced';
const CLAVE_MOVIMIENTO = 'boveda.movimiento';

/** Estado de la interfaz compartido entre el encabezado, el carrito y la paleta de comandos. */
@Injectable({ providedIn: 'root' })
export class InterfazService {
  readonly carritoAbierto = signal(false);
  readonly paletaAbierta = signal(false);
  readonly rebotarCarrito = signal(0);
  readonly movimiento = signal<NivelMovimiento>(this.leerMovimiento());

  constructor() {
    effect(() => {
      const nivel = this.movimiento();
      document.documentElement.dataset['motion'] = nivel;
      localStorage.setItem(CLAVE_MOVIMIENTO, nivel);
    });
  }

  abrirCarrito(): void {
    this.carritoAbierto.set(true);
  }

  cerrarCarrito(): void {
    this.carritoAbierto.set(false);
  }

  avisarAgregado(): void {
    this.rebotarCarrito.update((n) => n + 1);
  }

  private leerMovimiento(): NivelMovimiento {
    const guardado = localStorage.getItem(CLAVE_MOVIMIENTO);
    return guardado === 'subtle' || guardado === 'reduced' ? guardado : 'normal';
  }
}
