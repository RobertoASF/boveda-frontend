import { capturar, reproducir, volar } from './flip';
import { curva, duracion } from './movimiento';

describe('movimiento y FLIP', () => {
  afterEach(() => delete document.documentElement.dataset['motion']);

  it('lee duraciones y curvas desde los tokens', () => {
    expect(duracion('dur-base')).toBeGreaterThanOrEqual(0);
    expect(typeof curva('ease-out-expo')).toBe('string');
  });

  it('reduce el movimiento con data-motion="reduced"', () => {
    const normal = duracion('dur-base');
    document.documentElement.dataset['motion'] = 'reduced';
    expect(duracion('dur-base')).toBeLessThanOrEqual(normal);
  });

  it('captura posiciones y anima los elementos que cambiaron de lugar', () => {
    const contenedor = document.createElement('div');
    contenedor.innerHTML = '<div data-flip="1" style="height:20px"></div><div data-flip="2" style="height:20px"></div>';
    document.body.appendChild(contenedor);
    const antes = capturar(contenedor);
    expect(antes.size).toBe(2);
    contenedor.prepend(contenedor.lastElementChild!);
    contenedor.insertAdjacentHTML('beforeend', '<div data-flip="3"></div>');
    const espia = spyOn(Element.prototype, 'animate').and.callThrough();
    reproducir(contenedor, antes);
    expect(espia).toHaveBeenCalled();
    reproducir(null, antes);
    reproducir(contenedor, new Map());
    expect(capturar(null).size).toBe(0);
    contenedor.remove();
  });

  it('vuela una copia del origen hasta el destino y la elimina al terminar', (hecho) => {
    const origen = document.createElement('div');
    const destino = document.createElement('div');
    origen.style.cssText = 'width:40px;height:40px';
    destino.style.cssText = 'width:10px;height:10px';
    document.body.append(origen, destino);
    const nodos = document.body.childElementCount;
    volar(origen, destino, () => {
      expect(document.body.childElementCount).toBe(nodos);
      origen.remove();
      destino.remove();
      hecho();
    });
    expect(document.body.childElementCount).toBe(nodos + 1);
  });
});
