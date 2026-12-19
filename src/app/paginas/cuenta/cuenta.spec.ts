import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { reporte, sancion, usuario } from '../../../testing/datos';
import { API, boton, conSesion, escribir, estabilizar, fallar, http, limpiarAlmacenamiento, ok, proveedores, responder, texto } from '../../../testing/entorno';
import { SesionService } from '../../core/servicios/sesion.service';
import { Ingresar } from './ingresar/ingresar';
import { PerfilPagina } from './perfil/perfil';
import { Recuperar } from './recuperar/recuperar';
import { Registro } from './registro/registro';

describe('páginas de cuenta', () => {
  let navegar: jasmine.Spy;

  beforeEach(() => {
    limpiarAlmacenamiento();
    TestBed.configureTestingModule({ providers: proveedores() });
    navegar = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
  });
  afterEach(() => limpiarAlmacenamiento());

  function login() {
    return { token: 't', expiraEnSegundos: 60, usuario: usuario() };
  }

  it('Ingresar valida, inicia sesión y vuelve a la ruta pedida', async () => {
    const f = TestBed.createComponent(Ingresar);
    f.componentRef.setInput('volver', '/tienda/checkout');
    await estabilizar(f);
    f.componentInstance.enviar();
    await estabilizar(f);
    expect(texto(f)).toContain('obligatorio');
    http().expectNone(`${API}/auth/login`);
    escribir(f, '#usuario', ' cliente ');
    escribir(f, '#clave', 'Cliente#2026');
    f.componentInstance.enviar();
    const peticion = http().expectOne(`${API}/auth/login`);
    expect(peticion.request.body).toEqual({ usuario: 'cliente', clave: 'Cliente#2026' });
    peticion.flush(ok(login()));
    expect(navegar).toHaveBeenCalledWith('/tienda/checkout');
  });

  it('Ingresar ignora destinos externos y libera el botón si falla', async () => {
    const f = TestBed.createComponent(Ingresar);
    f.componentRef.setInput('volver', '//malicioso.test');
    await estabilizar(f);
    f.componentInstance.formulario.setValue({ usuario: 'x', clave: 'y' });
    f.componentInstance.enviar();
    fallar('POST', '/auth/login', 401, 'Credenciales inválidas');
    expect(f.componentInstance.procesando()).toBeFalse();
    f.componentInstance.enviar();
    responder('POST', '/auth/login', login());
    expect(navegar).toHaveBeenCalledWith('/');
  });

  it('Registro aplica las reglas de clave del backend y crea la cuenta', async () => {
    const f = TestBed.createComponent(Registro);
    await estabilizar(f);
    escribir(f, '#clave', 'debil');
    await estabilizar(f);
    expect(f.nativeElement.querySelectorAll('.reglas li.cumple').length).toBe(2);
    f.componentInstance.enviar();
    await estabilizar(f);
    expect(texto(f)).toContain('La clave necesita');
    http().expectNone(`${API}/auth/registro`);

    f.componentInstance.formulario.setValue({
      nombreUsuario: 'nuevo_user',
      correo: 'nuevo@boveda.test',
      nombre: 'Nuevo',
      apellido: 'Usuario',
      telefono: '',
      direccion: '',
      clave: 'Nuevo#2026',
      confirmacion: 'Otra#2026',
    });
    f.componentInstance.enviar();
    await estabilizar(f);
    expect(texto(f)).toContain('no coinciden');
    f.componentInstance.formulario.controls.confirmacion.setValue('Nuevo#2026');
    f.componentInstance.enviar();
    const registro = http().expectOne(`${API}/auth/registro`);
    expect(registro.request.body.telefono).toBeNull();
    registro.flush(ok(usuario()));
    responder('POST', '/auth/login', login());
    expect(navegar).toHaveBeenCalledWith('/tienda');
  });

  it('Registro muestra el error del backend sin bloquear el formulario', async () => {
    const f = TestBed.createComponent(Registro);
    f.componentInstance.formulario.setValue({ nombreUsuario: 'cliente', correo: 'c@b.cl', nombre: 'C', apellido: 'L', telefono: '', direccion: '', clave: 'Nuevo#2026', confirmacion: 'Nuevo#2026' });
    f.componentInstance.enviar();
    fallar('POST', '/auth/registro', 409, 'El nombre de usuario ya existe');
    expect(f.componentInstance.procesando()).toBeFalse();
  });

  it('Recuperar pide el código, lo muestra y restablece la clave', async () => {
    const f = TestBed.createComponent(Recuperar);
    await estabilizar(f);
    f.componentInstance.pedirCodigo();
    http().expectNone(`${API}/auth/recuperar`);
    escribir(f, '#correo', 'cliente@boveda.test');
    boton(f, 'Obtener código').click();
    responder('POST', '/auth/recuperar', { codigo: '482913', expira: '2026-12-19T11:00:00' });
    await estabilizar(f);
    expect(texto(f)).toContain('482913');
    f.componentInstance.restablecer();
    http().expectNone(`${API}/auth/restablecer`);
    f.componentInstance.restablecimiento.setValue({ codigo: '482913', nuevaClave: 'Nueva#2026', confirmacion: 'Nueva#2026' });
    f.componentInstance.restablecer();
    const peticion = http().expectOne(`${API}/auth/restablecer`);
    expect(peticion.request.body).toEqual({ correo: 'cliente@boveda.test', codigo: '482913', nuevaClave: 'Nueva#2026' });
    peticion.flush(ok(null));
    expect(navegar).toHaveBeenCalledWith('/cuenta/ingresar');
  });

  it('Recuperar libera el botón si el backend rechaza', async () => {
    const f = TestBed.createComponent(Recuperar);
    f.componentInstance.solicitud.setValue({ correo: 'no@existe.cl' });
    f.componentInstance.pedirCodigo();
    fallar('POST', '/auth/recuperar', 404, 'No hay cuenta');
    expect(f.componentInstance.procesando()).toBeFalse();
    f.componentInstance.restablecimiento.setValue({ codigo: '000000', nuevaClave: 'Nueva#2026', confirmacion: 'Nueva#2026' });
    f.componentInstance.restablecer();
    fallar('POST', '/auth/restablecer', 400, 'Código inválido');
    expect(f.componentInstance.procesando()).toBeFalse();
  });

  it('Perfil carga los datos, avisa sanciones vigentes y guarda cambios', async () => {
    conSesion('CLIENTE');
    const f = TestBed.createComponent(PerfilPagina);
    await estabilizar(f);
    responder('GET', '/usuarios/me', usuario({ telefono: null, direccion: null }));
    responder('GET', '/moderacion/sanciones/mias', [sancion({ usuarioId: 3 }), sancion({ id: 9, vigente: false })]);
    responder('GET', '/moderacion/reportes/mios', [reporte({ estado: 'RESUELTO' })]);
    await estabilizar(f);
    expect(texto(f)).toContain('Mis reportes');
    expect(texto(f)).toContain('Resuelto');
    expect(f.nativeElement.querySelectorAll('.aviso-peligro').length).toBe(1);
    expect(f.componentInstance.perfil.getRawValue().telefono).toBe('');

    f.componentInstance.perfil.controls.nombre.setValue('Camila Andrea');
    f.componentInstance.guardarPerfil();
    const put = http().expectOne(`${API}/usuarios/me`);
    expect(put.request.body.nombre).toBe('Camila Andrea');
    put.flush(ok(usuario({ nombre: 'Camila Andrea' })));
    expect(TestBed.inject(SesionService).usuario()?.nombre).toBe('Camila Andrea');

    f.componentInstance.perfil.controls.correo.setValue('');
    f.componentInstance.guardarPerfil();
    http().expectNone((r) => r.method === 'PUT' && r.url === `${API}/usuarios/me`);
    f.componentInstance.perfil.controls.correo.setValue('c@b.cl');
    f.componentInstance.guardarPerfil();
    fallar('PUT', '/usuarios/me', 409, 'Correo en uso');
    expect(f.componentInstance.procesando()).toBeFalse();
  });

  it('Perfil cambia la clave con la misma validación del registro', async () => {
    conSesion('CLIENTE');
    const f = TestBed.createComponent(PerfilPagina);
    await estabilizar(f);
    http().match(() => true).forEach((p) => p.flush(ok(p.request.url.endsWith('/me') ? usuario() : [])));
    f.componentInstance.clave.setValue({ claveActual: 'Cliente#2026', nuevaClave: 'corta', confirmacion: 'corta' });
    f.componentInstance.cambiarClave();
    http().expectNone(`${API}/usuarios/me/clave`);
    f.componentInstance.clave.setValue({ claveActual: 'Cliente#2026', nuevaClave: 'Cliente#2027', confirmacion: 'Cliente#2027' });
    f.componentInstance.cambiarClave();
    http().expectOne(`${API}/usuarios/me/clave`).flush(ok(null));
    expect(f.componentInstance.clave.getRawValue().nuevaClave).toBe('');
    f.componentInstance.clave.setValue({ claveActual: 'mala', nuevaClave: 'Cliente#2028', confirmacion: 'Cliente#2028' });
    f.componentInstance.cambiarClave();
    fallar('PUT', '/usuarios/me/clave', 400, 'La clave actual no es correcta');
    expect(f.componentInstance.procesando()).toBeFalse();
  });
});
