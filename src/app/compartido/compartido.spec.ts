import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { NavigationEnd, NavigationStart, Router } from '@angular/router';
import { Subject } from 'rxjs';

import { producto } from '../../testing/datos';
import { conSesion, estabilizar, http, limpiarAlmacenamiento, ok, proveedores, responder, texto } from '../../testing/entorno';
import { AvisosService } from '../core/servicios/avisos.service';
import { CarritoService } from '../core/servicios/carrito.service';
import { InterfazService } from '../core/servicios/interfaz.service';
import { SesionService } from '../core/servicios/sesion.service';
import { ArteCarta } from './arte-carta/arte-carta';
import { Avisos } from './avisos/avisos';
import { BarraProgreso } from './barra-progreso/barra-progreso';
import { CajonCarrito } from './cajon-carrito/cajon-carrito';
import { Encabezado } from './encabezado/encabezado';
import { ErrorCampo, mensajePorDefecto } from './error-campo/error-campo';
import { Inclinacion } from './inclinacion/inclinacion';
import { MedidorClave } from './medidor-clave/medidor-clave';
import { Modal } from './modal/modal';
import { PaletaComandos } from './paleta-comandos/paleta-comandos';
import { TarjetaProducto } from './tarjeta-producto/tarjeta-producto';

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

@Component({
  imports: [Modal],
  template: `<button id="disparador">abrir</button><app-modal [abierto]="abierto()" titulo="Prueba" eyebrow="Ojo" (cerrado)="abierto.set(false)"><p>Contenido</p></app-modal>`,
})
class AnfitrionModal {
  readonly abierto = signal(false);
}

@Component({
  imports: [Inclinacion],
  template: `<div appInclinacion style="width:100px;height:100px"></div>`,
})
class AnfitrionInclinacion {}

describe('componentes compartidos', () => {
  beforeEach(() => {
    limpiarAlmacenamiento();
    TestBed.configureTestingModule({ providers: proveedores() });
  });
  afterEach(() => {
    limpiarAlmacenamiento();
    delete document.body.dataset['cajon'];
  });

  it('Modal recorre opening, open, closing y closed antes de desmontar', async () => {
    const f = TestBed.createComponent(AnfitrionModal);
    await estabilizar(f);
    expect(f.nativeElement.querySelector('.capa-modal')).toBeNull();
    f.componentInstance.abierto.set(true);
    await estabilizar(f);
    expect(f.nativeElement.querySelector('.capa-modal')).not.toBeNull();
    await esperar(60);
    await estabilizar(f);
    const capa = f.nativeElement.querySelector('.capa-modal') as HTMLElement;
    expect(capa.dataset['state']).toBe('open');
    expect(capa.querySelector('[role="dialog"]')?.getAttribute('aria-modal')).toBe('true');
    (capa.querySelector('.fondo') as HTMLElement).click();
    await estabilizar(f);
    expect((f.nativeElement.querySelector('.capa-modal') as HTMLElement).dataset['state']).toBe('closing');
    await esperar(500);
    await estabilizar(f);
    expect(f.nativeElement.querySelector('.capa-modal')).toBeNull();
  });

  it('Avisos muestra la cola y la cierra al terminar el drenaje', async () => {
    const f = TestBed.createComponent(Avisos);
    const avisos = TestBed.inject(AvisosService);
    avisos.exito('Guardado');
    await estabilizar(f);
    expect(f.nativeElement.querySelector('[aria-live="polite"]').textContent).toContain('Guardado');
    f.nativeElement.querySelector('.drenaje').dispatchEvent(new Event('animationend'));
    await estabilizar(f);
    expect(avisos.avisos().length).toBe(0);
    avisos.error('Falla');
    await estabilizar(f);
    (f.nativeElement.querySelector('button') as HTMLButtonElement).click();
    expect(avisos.avisos().length).toBe(0);
  });

  it('BarraProgreso reacciona a los eventos del router', async () => {
    const eventos = new Subject<unknown>();
    TestBed.overrideProvider(Router, { useValue: { events: eventos } });
    const f = TestBed.createComponent(BarraProgreso);
    eventos.next(new NavigationStart(1, '/tienda'));
    await esperar(30);
    expect(f.componentInstance.fase()).toBe('cargando');
    eventos.next(new NavigationEnd(1, '/tienda', '/tienda'));
    expect(f.componentInstance.fase()).toBe('listo');
    f.destroy();
  });

  it('ErrorCampo muestra mensajes por defecto o personalizados', async () => {
    const f = TestBed.createComponent(ErrorCampo);
    const control = new FormControl('', [Validators.required]);
    f.componentRef.setInput('control', control);
    await estabilizar(f);
    expect(texto(f)).toBe('');
    control.markAsTouched();
    f.componentRef.setInput('mensajes', { required: 'Falta el dato' });
    await estabilizar(f);
    expect(texto(f)).toContain('Falta el dato');
    f.componentRef.setInput('control', null);
    expect(f.componentInstance.mensaje()).toBeNull();
    expect(mensajePorDefecto('required', true)).toContain('obligatorio');
    expect(mensajePorDefecto('email', true)).toContain('correo');
    expect(mensajePorDefecto('minlength', { requiredLength: 3 })).toContain('3');
    expect(mensajePorDefecto('maxlength', { requiredLength: 9 })).toContain('9');
    expect(mensajePorDefecto('min', { min: 1 })).toContain('1');
    expect(mensajePorDefecto('max', { max: 90 })).toContain('90');
    expect(mensajePorDefecto('claveSegura', ['una mayúscula'])).toContain('una mayúscula');
    expect(mensajePorDefecto('pattern', {})).toContain('formato');
    expect(mensajePorDefecto('otro', {})).toContain('Revisa');
  });

  it('MedidorClave marca las reglas cumplidas', async () => {
    const f = TestBed.createComponent(MedidorClave);
    await estabilizar(f);
    expect(f.nativeElement.querySelectorAll('li.cumple').length).toBe(0);
    f.componentRef.setInput('clave', 'Bóveda#2026');
    await estabilizar(f);
    expect(f.nativeElement.querySelectorAll('li.cumple').length).toBe(6);
  });

  it('ArteCarta usa el emblema de la ilustración o uno por defecto', async () => {
    const f = TestBed.createComponent(ArteCarta);
    f.componentRef.setInput('ilustracion', 'dragon');
    f.componentRef.setInput('nombre', 'Dragón Dorado de la Primera Era Mítica');
    f.componentRef.setInput('rareza', 'MITICA');
    await estabilizar(f);
    expect(f.componentInstance.nombreCorto().endsWith('…')).toBeTrue();
    expect(f.componentInstance.lineas().length).toBe(9);
    expect(f.nativeElement.querySelector('svg').getAttribute('viewBox')).toBe('0 0 630 880');
    const emblema = f.componentInstance.emblema();
    f.componentRef.setInput('ilustracion', 'no-existe');
    expect(f.componentInstance.emblema()).not.toBe(emblema);
  });

  it('ArteCarta muestra la foto y vuelve a la ilustración si no carga', async () => {
    const f = TestBed.createComponent(ArteCarta);
    f.componentRef.setInput('nombre', 'Display Drácula');
    f.componentRef.setInput('imagen', 'https://cdn.ejemplo.cl/display.png');
    await estabilizar(f);
    const img = f.nativeElement.querySelector('img') as HTMLImageElement;
    expect(img.getAttribute('alt')).toBe('Display Drácula');
    expect(f.nativeElement.querySelector('svg')).toBeNull();
    img.dispatchEvent(new Event('error'));
    await estabilizar(f);
    expect(f.nativeElement.querySelector('img')).toBeNull();
    expect(f.nativeElement.querySelector('svg')).not.toBeNull();
  });

  it('TarjetaProducto muestra la rareza solo en cartas', async () => {
    const f = TestBed.createComponent(TarjetaProducto);
    f.componentRef.setInput('producto', producto({ tipo: 'CARTA', rareza: 'MITICA' }));
    await estabilizar(f);
    expect(f.nativeElement.querySelector('.cuerpo [class*="rareza-"]')).not.toBeNull();
    f.componentRef.setInput('producto', producto({ tipo: 'DISPLAY', rareza: 'ULTRA_RARA' }));
    await estabilizar(f);
    expect(f.nativeElement.querySelector('.cuerpo [class*="rareza-"]')).toBeNull();
  });

  it('Inclinacion rota según el puntero y vuelve al soltar', async () => {
    const f = TestBed.createComponent(AnfitrionInclinacion);
    await estabilizar(f);
    const el = f.nativeElement.querySelector('[appInclinacion]') as HTMLElement;
    const directiva = f.debugElement.children[0].injector.get(Inclinacion);
    (directiva as unknown as { activa: boolean }).activa = true;
    el.dispatchEvent(new PointerEvent('pointermove', { clientX: el.getBoundingClientRect().left, clientY: el.getBoundingClientRect().top }));
    expect(el.dataset['inclinado']).toBe('true');
    expect(el.style.getPropertyValue('--ry')).toContain('deg');
    el.dispatchEvent(new PointerEvent('pointerleave'));
    expect(el.dataset['inclinado']).toBeUndefined();
    (directiva as unknown as { activa: boolean }).activa = false;
    el.dispatchEvent(new PointerEvent('pointermove'));
    expect(el.dataset['inclinado']).toBeUndefined();
  });

  it('TarjetaProducto agrega al carrito y emite la vista rápida', async () => {
    const f = TestBed.createComponent(TarjetaProducto);
    f.componentRef.setInput('producto', producto());
    await estabilizar(f);
    let origen: HTMLElement | null = null;
    f.componentInstance.vistaRapida.subscribe((e) => (origen = e));
    (f.nativeElement.querySelector('.arte-boton') as HTMLButtonElement).click();
    expect(origen).not.toBeNull();
    const badge = document.createElement('span');
    badge.className = 'badge-carrito';
    document.body.appendChild(badge);
    f.componentInstance.agregar();
    expect(TestBed.inject(CarritoService).unidades()).toBe(1);
    badge.remove();
    f.componentInstance.agregar();
    expect(TestBed.inject(InterfazService).rebotarCarrito()).toBeGreaterThan(0);
    f.componentRef.setInput('producto', producto({ stock: 0 }));
    f.componentRef.setInput('lista', true);
    await estabilizar(f);
    expect(texto(f)).toContain('Agotado');
  });

  it('CajonCarrito abre con profundidad, cambia cantidades y colapsa al quitar', async () => {
    const carrito = TestBed.inject(CarritoService);
    const interfaz = TestBed.inject(InterfazService);
    carrito.agregar(producto(), 2);
    const f = TestBed.createComponent(CajonCarrito);
    interfaz.abrirCarrito();
    await estabilizar(f);
    expect(document.body.dataset['cajon']).toBe('open');
    expect(texto(f)).toContain('Reto del Destino');
    f.componentInstance.cambiar(1, 3);
    expect(carrito.unidades()).toBe(3);
    expect(f.componentInstance.tope(50)).toBe(20);
    expect(f.componentInstance.envio()).toBe(3990);
    f.componentInstance.cambiar(1, 0);
    expect(f.componentInstance.saliendo().has(1)).toBeTrue();
    await esperar(400);
    expect(carrito.lineas().length).toBe(0);
    const navegar = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    f.componentInstance.ir('/tienda');
    await estabilizar(f);
    expect(navegar).toHaveBeenCalledWith('/tienda');
    expect(interfaz.carritoAbierto()).toBeFalse();
    expect(document.body.dataset['cajon']).toBeUndefined();
  });

  it('Encabezado muestra enlaces por rol, rebota el badge y cierra sesión', async () => {
    conSesion('ADMIN');
    const f = TestBed.createComponent(Encabezado);
    await estabilizar(f);
    const enlaces = f.componentInstance.enlaces().map((e) => e.texto);
    expect(enlaces).toEqual(['Inicio', 'Tienda', 'Foro', 'Mis pedidos', 'Moderación', 'Administración']);
    TestBed.inject(InterfazService).avisarAgregado();
    await estabilizar(f);
    expect(f.nativeElement.querySelector('.badge-carrito').classList).toContain('rebota');
    f.componentInstance.menuUsuario.set(true);
    f.componentInstance.cerrarMenus({ target: document.body } as unknown as Event);
    expect(f.componentInstance.menuUsuario()).toBeFalse();
    const navegar = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    f.componentInstance.ir('/cuenta/perfil');
    expect(navegar).toHaveBeenCalledWith('/cuenta/perfil');
    f.componentInstance.salir();
    await estabilizar(f);
    expect(TestBed.inject(SesionService).autenticado()).toBeFalse();
    expect(f.componentInstance.enlaces().length).toBe(3);
    expect(texto(f)).toContain('Ingresar');
  });

  it('PaletaComandos abre con Ctrl+K o "/", filtra y navega con el teclado', async () => {
    const f = TestBed.createComponent(PaletaComandos);
    const interfaz = TestBed.inject(InterfazService);
    await estabilizar(f);
    const input = document.createElement('input');
    f.componentInstance.atajo(new KeyboardEvent('keydown', { key: '/' }));
    expect(interfaz.paletaAbierta()).toBeTrue();
    await estabilizar(f);
    responder('GET', '/productos', [producto()]);
    await estabilizar(f);
    f.componentInstance.consulta.set('reto');
    expect(f.componentInstance.resultados().map((r) => r.ruta)).toEqual(['/tienda/1']);
    f.componentInstance.consulta.set('');
    const total = f.componentInstance.resultados().length;
    f.componentInstance.navegar(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    expect(f.componentInstance.activo()).toBe(1);
    f.componentInstance.navegar(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    f.componentInstance.navegar(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    expect(f.componentInstance.activo()).toBe(total - 1);
    const navegar = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
    f.componentInstance.navegar(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(navegar).toHaveBeenCalled();
    expect(interfaz.paletaAbierta()).toBeFalse();
    const escribiendo = new KeyboardEvent('keydown', { key: '/' });
    Object.defineProperty(escribiendo, 'target', { value: input });
    f.componentInstance.atajo(escribiendo);
    expect(interfaz.paletaAbierta()).toBeFalse();
    f.componentInstance.atajo(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
    expect(interfaz.paletaAbierta()).toBeTrue();
    f.componentInstance.atajo(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(interfaz.paletaAbierta()).toBeFalse();
  });

  it('PaletaComandos ofrece secciones según el rol', async () => {
    conSesion('MODERADOR');
    const f = TestBed.createComponent(PaletaComandos);
    await estabilizar(f);
    const rutas = f.componentInstance.resultados().map((r) => r.ruta);
    expect(rutas).toContain('/moderacion');
    expect(rutas).not.toContain('/admin');
    expect(rutas).not.toContain('/cuenta/ingresar');
    http().match(() => true).forEach((p) => p.flush(ok([])));
  });
});
