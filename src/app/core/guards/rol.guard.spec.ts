import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';

import { conSesion, limpiarAlmacenamiento, proveedores } from '../../../testing/entorno';
import { AvisosService } from '../servicios/avisos.service';
import { invitadoGuard, rolGuard, sesionGuard } from './rol.guard';

describe('guards', () => {
  const ruta = {} as ActivatedRouteSnapshot;
  const estado = { url: '/admin' } as RouterStateSnapshot;

  beforeEach(() => limpiarAlmacenamiento());
  afterEach(() => limpiarAlmacenamiento());

  function ejecutar(guard: typeof sesionGuard) {
    TestBed.configureTestingModule({ providers: proveedores() });
    return TestBed.runInInjectionContext(() => guard(ruta, estado));
  }

  function url(resultado: unknown): string {
    return TestBed.inject(Router).serializeUrl(resultado as UrlTree);
  }

  it('sesionGuard envía al ingreso con la ruta de vuelta', () => {
    expect(url(ejecutar(sesionGuard))).toBe('/cuenta/ingresar?volver=%2Fadmin');
  });

  it('sesionGuard deja pasar con sesión', () => {
    conSesion('CLIENTE');
    expect(ejecutar(sesionGuard)).toBeTrue();
  });

  it('rolGuard permite el rol indicado', () => {
    conSesion('ADMIN');
    expect(ejecutar(rolGuard('ADMIN'))).toBeTrue();
  });

  it('rolGuard rechaza a un cliente en administración y avisa', () => {
    conSesion('CLIENTE');
    const resultado = ejecutar(rolGuard('ADMIN'));
    expect(url(resultado)).toBe('/');
    expect(TestBed.inject(AvisosService).avisos()[0].texto).toContain('permisos');
  });

  it('rolGuard sin sesión envía al ingreso', () => {
    expect(url(ejecutar(rolGuard('MODERADOR', 'ADMIN')))).toContain('/cuenta/ingresar');
  });

  it('invitadoGuard saca al usuario con sesión de ingreso y registro', () => {
    expect(ejecutar(invitadoGuard)).toBeTrue();
    TestBed.resetTestingModule();
    conSesion('CLIENTE');
    expect(url(ejecutar(invitadoGuard))).toBe('/');
  });
});
