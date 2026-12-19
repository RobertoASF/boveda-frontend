import { Directive, ElementRef, inject } from '@angular/core';

const MAXIMO_GRADOS = 9;

/** Inclinación 3D al mover el puntero, con brillo holográfico. Solo en dispositivos con puntero fino. */
@Directive({
  selector: '[appInclinacion]',
  host: {
    class: 'inclinable',
    '(pointermove)': 'mover($event)',
    '(pointerleave)': 'soltar()',
  },
})
export class Inclinacion {
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly activa = typeof matchMedia === 'function' && matchMedia('(pointer: fine)').matches;

  mover(evento: PointerEvent): void {
    if (!this.activa) {
      return;
    }
    const caja = this.elemento.getBoundingClientRect();
    const x = (evento.clientX - caja.left) / caja.width;
    const y = (evento.clientY - caja.top) / caja.height;
    const estilo = this.elemento.style;
    estilo.setProperty('--rx', `${((0.5 - y) * 2 * MAXIMO_GRADOS).toFixed(2)}deg`);
    estilo.setProperty('--ry', `${((x - 0.5) * 2 * MAXIMO_GRADOS).toFixed(2)}deg`);
    estilo.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
    estilo.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    this.elemento.dataset['inclinado'] = 'true';
  }

  soltar(): void {
    const estilo = this.elemento.style;
    estilo.setProperty('--rx', '0deg');
    estilo.setProperty('--ry', '0deg');
    delete this.elemento.dataset['inclinado'];
  }
}
