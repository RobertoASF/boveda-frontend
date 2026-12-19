import { TestBed } from '@angular/core/testing';

import { usuario } from '../../../testing/datos';
import { API, conSesion, http, limpiarAlmacenamiento, ok, proveedores } from '../../../testing/entorno';
import { SesionService } from './sesion.service';

describe('SesionService', () => {
  beforeEach(() => {
    limpiarAlmacenamiento();
    TestBed.configureTestingModule({ providers: proveedores() });
  });
  afterEach(() => limpiarAlmacenamiento());

  it('inicia sesión, guarda el token y notifica a los suscriptores', () => {
    const sesion = TestBed.inject(SesionService);
    const emitidos: (string | null)[] = [];
    sesion.sesion$.subscribe((s) => emitidos.push(s?.usuario.nombreUsuario ?? null));

    sesion.iniciar('cliente', 'Cliente#2026').subscribe();
    const peticion = http().expectOne(`${API}/auth/login`);
    expect(peticion.request.body).toEqual({ usuario: 'cliente', clave: 'Cliente#2026' });
    peticion.flush(ok({ token: 'abc', expiraEnSegundos: 3600, usuario: usuario() }));

    expect(emitidos).toEqual([null, 'cliente']);
    expect(sesion.token).toBe('abc');
    expect(sesion.autenticado()).toBeTrue();
    expect(sesion.rol()).toBe('CLIENTE');
    expect(JSON.parse(localStorage.getItem('boveda.sesion')!).token).toBe('abc');
  });

  it('recupera la sesión guardada y calcula los permisos por rol', () => {
    conSesion('MODERADOR');
    const sesion = TestBed.inject(SesionService);
    expect(sesion.modera()).toBeTrue();
    expect(sesion.esAdmin()).toBeFalse();
    expect(sesion.tieneRol('ADMIN', 'MODERADOR')).toBeTrue();
    expect(sesion.tieneRol('ADMIN')).toBeFalse();
  });

  it('descarta una sesión vencida o corrupta', () => {
    localStorage.setItem('boveda.sesion', JSON.stringify({ token: 'x', expira: Date.now() - 1, usuario: usuario() }));
    expect(TestBed.inject(SesionService).autenticado()).toBeFalse();
    localStorage.setItem('boveda.sesion', '{roto');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: proveedores() });
    expect(TestBed.inject(SesionService).usuario()).toBeNull();
  });

  it('cierra la sesión cuando el token expira durante el uso', () => {
    conSesion('CLIENTE');
    const sesion = TestBed.inject(SesionService);
    (sesion as unknown as { estado: { value: { expira: number } } }).estado.value.expira = Date.now() - 1;
    expect(sesion.token).toBeNull();
    expect(sesion.autenticado()).toBeFalse();
  });

  it('actualiza los datos del usuario sin perder el token y cierra sesión', () => {
    conSesion('CLIENTE');
    const sesion = TestBed.inject(SesionService);
    sesion.actualizarUsuario(usuario({ nombre: 'Nueva' }));
    expect(sesion.usuario()?.nombre).toBe('Nueva');
    expect(sesion.token).toBe('token-CLIENTE');
    sesion.cerrar();
    expect(localStorage.getItem('boveda.sesion')).toBeNull();
    sesion.actualizarUsuario(usuario());
    expect(sesion.usuario()).toBeNull();
    expect(sesion.tieneRol('CLIENTE')).toBeFalse();
  });
});
