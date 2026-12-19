import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { sancion } from '../../../testing/datos';
import { conSesion, limpiarAlmacenamiento, proveedores } from '../../../testing/entorno';
import { AvisosService } from './avisos.service';
import { InterfazService } from './interfaz.service';
import { ModeracionService } from './moderacion.service';
import { RestriccionService } from './restriccion.service';

describe('servicios de interfaz', () => {
  beforeEach(() => {
    limpiarAlmacenamiento();
    TestBed.configureTestingModule({ providers: proveedores() });
  });
  afterEach(() => limpiarAlmacenamiento());

  it('AvisosService apila avisos, conserva los 4 últimos y permite cerrarlos', () => {
    const avisos = TestBed.inject(AvisosService);
    avisos.exito('a');
    avisos.error('b');
    avisos.info('c');
    avisos.info('d');
    avisos.info('e');
    expect(avisos.avisos().map((a) => a.texto)).toEqual(['b', 'c', 'd', 'e']);
    avisos.cerrar(avisos.avisos()[0].id);
    expect(avisos.avisos().length).toBe(3);
  });

  it('InterfazService abre el carrito, cuenta rebotes y guarda el nivel de movimiento', () => {
    const interfaz = TestBed.inject(InterfazService);
    interfaz.abrirCarrito();
    expect(interfaz.carritoAbierto()).toBeTrue();
    interfaz.cerrarCarrito();
    expect(interfaz.carritoAbierto()).toBeFalse();
    interfaz.avisarAgregado();
    expect(interfaz.rebotarCarrito()).toBe(1);
    interfaz.movimiento.set('reduced');
    TestBed.tick();
    expect(document.documentElement.dataset['motion']).toBe('reduced');
    expect(localStorage.getItem('boveda.movimiento')).toBe('reduced');
    delete document.documentElement.dataset['motion'];
  });

  it('InterfazService lee el nivel de movimiento guardado', () => {
    localStorage.setItem('boveda.movimiento', 'subtle');
    TestBed.resetTestingModule();
    expect(TestBed.inject(InterfazService).movimiento()).toBe('subtle');
  });

  it('RestriccionService detecta suspensiones vigentes y omite advertencias', () => {
    conSesion('CLIENTE');
    const moderacion = TestBed.inject(ModeracionService);
    const espia = spyOn(moderacion, 'misSanciones').and.returnValue(of([sancion({ tipo: 'ADVERTENCIA' }), sancion({ id: 6 })]));
    let resultado: unknown;
    TestBed.inject(RestriccionService).vigente().subscribe((s) => (resultado = s));
    expect((resultado as { id: number }).id).toBe(6);
    espia.and.returnValue(of([sancion({ tipo: 'ADVERTENCIA' }), sancion({ vigente: false })]));
    TestBed.inject(RestriccionService).vigente().subscribe((s) => (resultado = s));
    expect(resultado).toBeNull();
    espia.and.returnValue(throwError(() => new Error('x')));
    TestBed.inject(RestriccionService).vigente().subscribe((s) => (resultado = s));
    expect(resultado).toBeNull();
  });

  it('RestriccionService no consulta sin sesión', () => {
    const espia = spyOn(TestBed.inject(ModeracionService), 'misSanciones');
    let resultado: unknown = 'x';
    TestBed.inject(RestriccionService).vigente().subscribe((s) => (resultado = s));
    expect(resultado).toBeNull();
    expect(espia).not.toHaveBeenCalled();
  });
});
