import { duracion, curva } from './movimiento';

/**
 * FLIP (First, Last, Invert, Play): se capturan las posiciones antes del cambio y, una vez que
 * Angular renderiza, cada elemento se anima desde su posición anterior hasta la nueva.
 */
export function capturar(contenedor: HTMLElement | null | undefined): Map<string, DOMRect> {
  const posiciones = new Map<string, DOMRect>();
  contenedor?.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
    posiciones.set(el.dataset['flip']!, el.getBoundingClientRect());
  });
  return posiciones;
}

export function reproducir(contenedor: HTMLElement | null | undefined, antes: Map<string, DOMRect>): void {
  if (!contenedor || !antes.size) {
    return;
  }
  const tiempo = duracion('dur-slow');
  const easing = curva('ease-out-expo');
  contenedor.querySelectorAll<HTMLElement>('[data-flip]').forEach((el) => {
    const previa = antes.get(el.dataset['flip']!);
    const actual = el.getBoundingClientRect();
    if (!previa) {
      el.animate([{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }], { duration: tiempo, easing });
      return;
    }
    const dx = previa.left - actual.left;
    const dy = previa.top - actual.top;
    const sx = actual.width ? previa.width / actual.width : 1;
    const sy = actual.height ? previa.height / actual.height : 1;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(1 - sx) < 0.01) {
      return;
    }
    el.animate(
      [
        { transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
        { transformOrigin: 'top left', transform: 'none' },
      ],
      { duration: tiempo, easing },
    );
  });
}

/** Vuelo de un elemento clonado desde un origen a un destino (tarjeta al carrito o a la vista rápida). */
export function volar(origen: Element, destino: Element, alTerminar?: () => void): void {
  const desde = origen.getBoundingClientRect();
  const hasta = destino.getBoundingClientRect();
  const copia = origen.cloneNode(true) as HTMLElement;
  Object.assign(copia.style, {
    position: 'fixed',
    left: `${desde.left}px`,
    top: `${desde.top}px`,
    width: `${desde.width}px`,
    height: `${desde.height}px`,
    margin: '0',
    zIndex: '2000',
    pointerEvents: 'none',
  });
  document.body.appendChild(copia);
  const escala = Math.min(hasta.width / desde.width, hasta.height / desde.height);
  const dx = hasta.left + hasta.width / 2 - (desde.left + desde.width / 2);
  const dy = hasta.top + hasta.height / 2 - (desde.top + desde.height / 2);
  const animacion = copia.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(${escala})`, opacity: 0.35 },
    ],
    { duration: duracion('dur-slow'), easing: curva('ease-out-expo'), fill: 'forwards' },
  );
  animacion.onfinish = () => {
    copia.remove();
    alTerminar?.();
  };
}
