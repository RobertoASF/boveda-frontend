import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { API, conSesion, http, limpiarAlmacenamiento, proveedores } from '../../../testing/entorno';
import { AvisosService } from '../servicios/avisos.service';
import { SesionService } from '../servicios/sesion.service';
import { SIN_AVISO_DE_ERROR, mensajeDeError } from './errores.interceptor';

describe('interceptores', () => {
  let cliente: HttpClient;
  let avisos: AvisosService;

  beforeEach(() => {
    limpiarAlmacenamiento();
  });
  afterEach(() => limpiarAlmacenamiento());

  function preparar(): void {
    TestBed.configureTestingModule({ providers: proveedores() });
    cliente = TestBed.inject(HttpClient);
    avisos = TestBed.inject(AvisosService);
  }

  it('agrega el token Bearer solo a las llamadas al gateway', () => {
    conSesion('CLIENTE');
    preparar();
    cliente.get(`${API}/pedidos/mios`).subscribe();
    cliente.get('https://otro.sitio/recurso').subscribe();
    expect(http().expectOne(`${API}/pedidos/mios`).request.headers.get('Authorization')).toBe('Bearer token-CLIENTE');
    expect(http().expectOne('https://otro.sitio/recurso').request.headers.has('Authorization')).toBeFalse();
  });

  it('no agrega cabecera si no hay sesión', () => {
    preparar();
    cliente.get(`${API}/productos`).subscribe();
    expect(http().expectOne(`${API}/productos`).request.headers.has('Authorization')).toBeFalse();
  });

  it('muestra el mensaje del backend en un aviso', () => {
    preparar();
    cliente.post(`${API}/pedidos`, {}).subscribe({ error: () => undefined });
    http().expectOne(`${API}/pedidos`).flush({ exito: false, mensaje: 'Stock insuficiente para Dragón' }, { status: 409, statusText: 'Conflict' });
    expect(avisos.avisos()[0].texto).toBe('Stock insuficiente para Dragón');
    expect(avisos.avisos()[0].tipo).toBe('error');
  });

  it('cierra la sesión y envía al ingreso ante un 401', () => {
    conSesion('CLIENTE');
    preparar();
    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    cliente.get(`${API}/usuarios/me`).subscribe({ error: () => undefined });
    http().expectOne(`${API}/usuarios/me`).flush({ mensaje: 'Token inválido' }, { status: 401, statusText: 'Unauthorized' });
    expect(TestBed.inject(SesionService).autenticado()).toBeFalse();
    expect(navegar).toHaveBeenCalledWith(['/cuenta/ingresar'], jasmine.any(Object));
  });

  it('respeta SIN_AVISO_DE_ERROR', () => {
    preparar();
    cliente.get(`${API}/x`, { context: new HttpContext().set(SIN_AVISO_DE_ERROR, true) }).subscribe({ error: () => undefined });
    http().expectOne(`${API}/x`).flush(null, { status: 500, statusText: 'Error' });
    expect(avisos.avisos().length).toBe(0);
  });

  it('arma mensajes para errores de validación, red y desconocidos', () => {
    const validacion = new HttpErrorResponse({ status: 400, error: { mensaje: 'Datos inválidos', datos: { correo: 'El correo no es válido' } } });
    expect(mensajeDeError(validacion)).toBe('Datos inválidos: El correo no es válido');
    expect(mensajeDeError(new HttpErrorResponse({ status: 0 }))).toContain('No hay conexión');
    expect(mensajeDeError(new HttpErrorResponse({ status: 500, error: 'texto' }))).toContain('error inesperado');
    expect(mensajeDeError(new HttpErrorResponse({ status: 403, error: { mensaje: 'Tu cuenta no puede publicar hasta el 10-12-2026 09:00.' } }))).toContain('no puede publicar');
  });
});
