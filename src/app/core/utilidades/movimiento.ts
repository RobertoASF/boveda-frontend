/**
 * Lee duraciones y curvas desde los tokens de tokens.css para usarlas en la Web Animations API.
 * Así ningún componente define tiempos propios y --m-scale también afecta a las animaciones por script.
 */
export type TokenDuracion = 'dur-instant' | 'dur-fast' | 'dur-base' | 'dur-slow' | 'dur-toast' | 'stagger';
export type TokenCurva = 'ease-out-expo' | 'ease-in-exit' | 'ease-spring';

export function duracion(token: TokenDuracion): number {
  const medidor = crearMedidor();
  medidor.style.transitionDuration = `var(--${token})`;
  const valor = getComputedStyle(medidor).transitionDuration;
  medidor.remove();
  const segundos = parseFloat(valor);
  if (Number.isNaN(segundos)) {
    return 0;
  }
  return valor.endsWith('ms') ? segundos : segundos * 1000;
}

export function curva(token: TokenCurva): string {
  const medidor = crearMedidor();
  medidor.style.transitionTimingFunction = `var(--${token})`;
  const valor = getComputedStyle(medidor).transitionTimingFunction;
  medidor.remove();
  return valor || 'ease';
}

function crearMedidor(): HTMLElement {
  const medidor = document.createElement('span');
  medidor.style.position = 'absolute';
  medidor.style.visibility = 'hidden';
  document.body.appendChild(medidor);
  return medidor;
}
