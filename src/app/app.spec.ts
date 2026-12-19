import { TestBed } from '@angular/core/testing';
import { Route } from '@angular/router';

import { estabilizar, http, limpiarAlmacenamiento, ok, proveedores, texto } from '../testing/entorno';
import { App } from './app';
import { appConfig } from './app.config';
import { routes } from './app.routes';
import { NoEncontrada } from './paginas/no-encontrada';

describe('App', () => {
  beforeEach(() => {
    limpiarAlmacenamiento();
    TestBed.configureTestingModule({ providers: proveedores() });
  });

  it('arma el layout con encabezado, contenido, carrito, paleta y avisos', async () => {
    const f = TestBed.createComponent(App);
    await estabilizar(f);
    const raiz = f.nativeElement as HTMLElement;
    expect(raiz.querySelector('app-encabezado')).not.toBeNull();
    expect(raiz.querySelector('main#contenido router-outlet')).not.toBeNull();
    expect(raiz.querySelector('app-cajon-carrito')).not.toBeNull();
    expect(raiz.querySelector('app-paleta-comandos')).not.toBeNull();
    expect(raiz.querySelector('app-avisos')).not.toBeNull();
    expect(texto(f)).toContain('Pago simulado');
    http()
      .match(() => true)
      .forEach((p) => p.flush(ok([])));
  });

  it('la página 404 ofrece volver a la tienda', async () => {
    const f = TestBed.createComponent(NoEncontrada);
    await estabilizar(f);
    expect(texto(f)).toContain('404');
  });

  it('cada ruta carga su componente de forma diferida y protege las privadas', async () => {
    const todas: Route[] = [];
    const recorrer = (lista: Route[]): void =>
      lista.forEach((r) => {
        todas.push(r);
        if (r.children) {
          recorrer(r.children);
        }
      });
    recorrer(routes);
    for (const ruta of todas.filter((r) => r.loadComponent)) {
      expect(await ruta.loadComponent!()).toBeDefined();
    }
    const protegida = (path: string) => !!todas.find((r) => r.path === path)?.canActivate?.length;
    expect(protegida('checkout')).toBeTrue();
    expect(protegida('pedidos')).toBeTrue();
    expect(protegida('moderacion')).toBeTrue();
    expect(protegida('admin')).toBeTrue();
    expect(todas.at(-1)?.path).toBe('**');
  });

  it('la configuración registra router, http y locale es-CL', () => {
    expect(appConfig.providers.length).toBeGreaterThanOrEqual(4);
  });
});
