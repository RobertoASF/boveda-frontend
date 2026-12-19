import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { pedido, producto } from '../../testing/datos';
import {
  API,
  botonEn,
  cambiar,
  clic,
  conSesion,
  enviarFormulario,
  esperar,
  estabilizar,
  http,
  limpiarAlmacenamiento,
  modalAbierto,
  ok,
  proveedores,
  responder,
  vaciar,
} from '../../testing/entorno';
import { CajonCarrito } from '../compartido/cajon-carrito/cajon-carrito';
import { Encabezado } from '../compartido/encabezado/encabezado';
import { PaletaComandos } from '../compartido/paleta-comandos/paleta-comandos';
import { CarritoService } from '../core/servicios/carrito.service';
import { InterfazService } from '../core/servicios/interfaz.service';
import { Ingresar } from './cuenta/ingresar/ingresar';
import { Recuperar } from './cuenta/recuperar/recuperar';
import { Registro } from './cuenta/registro/registro';
import { Catalogo } from './tienda/catalogo/catalogo';
import { Checkout } from './tienda/checkout/checkout';
import { Detalle } from './tienda/detalle/detalle';
import { Inicio } from './tienda/inicio/inicio';
import { PedidoDetalle } from './tienda/pedido/pedido';
import { VistaRapida } from './tienda/vista-rapida/vista-rapida';

/** Interacción por DOM (clics, cambios, envío de formularios) en tienda, carrito y cuenta. */
describe('interacción: tienda y cuenta', () => {
  beforeEach(() => {
    limpiarAlmacenamiento();
    TestBed.configureTestingModule({ providers: proveedores() });
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
  });
  afterEach(() => {
    limpiarAlmacenamiento();
    delete document.body.dataset['cajon'];
  });

  it('catálogo: pestañas, selects, switch, popover de orden y vistas', async () => {
    const f = TestBed.createComponent(Catalogo);
    await estabilizar(f);
    responder('GET', '/ediciones', [producto().edicion]);
    vaciar();
    await estabilizar(f);
    const raiz = f.nativeElement as HTMLElement;
    clic(raiz, '[role="tab"]', 1);
    cambiar(raiz, '#rareza', 'MITICA');
    cambiar(raiz, '#tipo', 'SOBRE');
    cambiar(raiz, '#disponibles', true);
    cambiar(raiz, '#buscar', 'dragon');
    botonEn(raiz, 'Orden:').click();
    await estabilizar(f);
    expect(f.componentInstance.ordenAbierto()).toBeTrue();
    clic(raiz, '[role="menuitemradio"]', 2);
    clic(raiz, '[aria-label="Vista en lista"]');
    clic(raiz, '[aria-label="Vista en grilla"]');
    expect(f.componentInstance.edicion()).toBe('PRIMERA_ERA');
    expect(f.componentInstance.rareza()).toBe('MITICA');
    expect(f.componentInstance.tipo()).toBe('SOBRE');
    expect(f.componentInstance.soloDisponibles()).toBeTrue();
    expect(f.componentInstance.orden()).toBe('PRECIO_ASC');
    await estabilizar(f);
    http()
      .match(() => true)
      .filter((p) => !p.cancelled)
      .forEach((p) => p.flush(ok([producto()])));
    await estabilizar(f);
    clic(raiz, '.arte-boton');
    await estabilizar(f);
    expect(f.componentInstance.seleccionado()).not.toBeNull();
    f.componentInstance.seleccionado.set(null);
    clic(raiz, '[role="tab"]', 0);
    f.componentInstance.ordenAbierto.set(true);
    document.dispatchEvent(new Event('click'));
    expect(f.componentInstance.ordenAbierto()).toBeFalse();
    await esperar(350);
    vaciar();
  });

  it('vista rápida: agrega al carrito y cierra', async () => {
    const f = TestBed.createComponent(VistaRapida);
    const origen = document.createElement('div');
    origen.style.cssText = 'width:60px;height:84px';
    document.body.appendChild(origen);
    let cerrado = 0;
    f.componentInstance.cerrado.subscribe(() => cerrado++);
    f.componentRef.setInput('origen', origen);
    f.componentRef.setInput('producto', producto());
    const capa = await modalAbierto(f);
    botonEn(capa, 'Agregar al carrito').click();
    expect(TestBed.inject(CarritoService).unidades()).toBe(1);
    expect(cerrado).toBe(1);
    clic(capa, '.fondo');
    expect(cerrado).toBe(2);
    origen.remove();
  });

  it('inicio, detalle y pedido: botones visibles', async () => {
    conSesion('CLIENTE');
    const inicio = TestBed.createComponent(Inicio);
    await estabilizar(inicio);
    responder('GET', '/productos/destacados', [producto()]);
    vaciar();
    await estabilizar(inicio);
    clic(inicio.nativeElement, '.arte-boton');
    expect(inicio.componentInstance.seleccionado()).not.toBeNull();
    inicio.destroy();

    const detalle = TestBed.createComponent(Detalle);
    detalle.componentRef.setInput('id', 1);
    await estabilizar(detalle);
    responder('GET', '/productos/1', producto());
    vaciar();
    await estabilizar(detalle);
    cambiar(detalle.nativeElement, '#cantidad', '2');
    expect(detalle.componentInstance.cantidad()).toBe(2);
    botonEn(detalle.nativeElement, 'Ver carrito').click();
    expect(TestBed.inject(InterfazService).carritoAbierto()).toBeTrue();

    const p = TestBed.createComponent(PedidoDetalle);
    p.componentRef.setInput('id', 10);
    await estabilizar(p);
    responder('GET', '/pedidos/10', pedido());
    await estabilizar(p);
    botonEn(p.nativeElement, 'Pagar').click();
    http().expectOne(`${API}/pedidos/10/pago`).flush(ok(pedido({ estado: 'PAGADO', codigoPago: 'PAG-9' })));
    await estabilizar(p);
    expect(p.nativeElement.textContent).toContain('PAG-9');
  });

  it('checkout: radios de método, volver y crear pedido desde el formulario', async () => {
    conSesion('CLIENTE');
    TestBed.inject(CarritoService).agregar(producto({ precio: 60000 }));
    const f = TestBed.createComponent(Checkout);
    await estabilizar(f);
    const raiz = f.nativeElement as HTMLElement;
    botonEn(raiz, 'Continuar').click();
    await estabilizar(f);
    clic(raiz, 'input[value="RETIRO"]');
    await estabilizar(f);
    expect(f.componentInstance.metodo()).toBe('RETIRO');
    clic(raiz, 'input[value="DESPACHO"]');
    await estabilizar(f);
    expect(f.componentInstance.envio()).toBe(0);
    botonEn(raiz, 'Volver').click();
    await estabilizar(f);
    botonEn(raiz, 'Continuar').click();
    await estabilizar(f);
    cambiar(raiz, '#comuna', 'Providencia');
    cambiar(raiz, '#region', 'Metropolitana');
    enviarFormulario(raiz);
    http().expectOne(`${API}/pedidos`).flush(ok(pedido()));
    await estabilizar(f);
    expect(f.componentInstance.paso()).toBe(2);
  });

  it('cajón del carrito: cantidad, fondo, Escape, quitar e ir a pagar', async () => {
    const carrito = TestBed.inject(CarritoService);
    const interfaz = TestBed.inject(InterfazService);
    carrito.agregar(producto(), 2);
    const f = TestBed.createComponent(CajonCarrito);
    interfaz.abrirCarrito();
    await estabilizar(f);
    const raiz = f.nativeElement as HTMLElement;
    clic(raiz, '[aria-label="Agregar una"]');
    await estabilizar(f);
    clic(raiz, '[aria-label="Quitar una"]');
    expect(carrito.unidades()).toBe(2);
    botonEn(raiz, 'Ir a pagar').click();
    expect(interfaz.carritoAbierto()).toBeFalse();
    interfaz.abrirCarrito();
    await estabilizar(f);
    clic(raiz, '.capa-cajon .fondo');
    expect(interfaz.carritoAbierto()).toBeFalse();
    interfaz.abrirCarrito();
    await estabilizar(f);
    raiz.querySelector('.capa-cajon')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(interfaz.carritoAbierto()).toBeFalse();
    interfaz.abrirCarrito();
    await estabilizar(f);
    botonEn(raiz, 'Quitar').click();
    await esperar(400);
    await estabilizar(f);
    botonEn(raiz, 'Ver el catálogo').click();
    interfaz.abrirCarrito();
    await estabilizar(f);
    clic(raiz, '[aria-label="Cerrar carrito"]');
    expect(interfaz.carritoAbierto()).toBeFalse();
  });

  it('encabezado y paleta: menús, carrito y búsqueda desde el DOM', async () => {
    conSesion('CLIENTE');
    const f = TestBed.createComponent(Encabezado);
    await estabilizar(f);
    const raiz = f.nativeElement as HTMLElement;
    const interfaz = TestBed.inject(InterfazService);
    clic(raiz, '.boton-carrito');
    expect(interfaz.carritoAbierto()).toBeTrue();
    clic(raiz, '.atajo');
    expect(interfaz.paletaAbierta()).toBeTrue();
    clic(raiz, '[aria-haspopup="menu"]');
    expect(f.componentInstance.menuUsuario()).toBeTrue();
    clic(raiz, '[role="menuitem"]', 0);
    clic(raiz, '[aria-haspopup="menu"]');
    clic(raiz, '[role="menuitem"]', 1);
    clic(raiz, '[aria-label="Menú"]');
    await estabilizar(f);
    expect(f.componentInstance.menuMovil()).toBeTrue();
    clic(raiz, '.menu-movil a');
    expect(f.componentInstance.menuMovil()).toBeFalse();
    clic(raiz, '[aria-haspopup="menu"]');
    clic(raiz, '[role="menuitem"]', 2);
    expect(f.componentInstance.enlaces().length).toBe(3);

    const paleta = TestBed.createComponent(PaletaComandos);
    interfaz.paletaAbierta.set(true);
    await estabilizar(paleta);
    responder('GET', '/productos', [producto()]);
    await estabilizar(paleta);
    const buscador = document.querySelector<HTMLInputElement>('.paleta input')!;
    buscador.value = 'tienda';
    buscador.dispatchEvent(new Event('input'));
    buscador.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
    await estabilizar(paleta);
    const opcion = document.querySelector<HTMLElement>('.paleta li')!;
    opcion.dispatchEvent(new Event('mouseenter'));
    opcion.click();
    expect(interfaz.paletaAbierta()).toBeFalse();
    interfaz.paletaAbierta.set(true);
    await estabilizar(paleta);
    paleta.componentInstance.consulta.set('zzz');
    await estabilizar(paleta);
    clic(document, '.paleta .fondo');
    expect(interfaz.paletaAbierta()).toBeFalse();
  });

  it('cuenta: envío de formularios por DOM', async () => {
    const ingresar = TestBed.createComponent(Ingresar);
    await estabilizar(ingresar);
    enviarFormulario(ingresar.nativeElement);
    expect(ingresar.componentInstance.enviado()).toBeTrue();

    const registro = TestBed.createComponent(Registro);
    await estabilizar(registro);
    enviarFormulario(registro.nativeElement);
    expect(registro.componentInstance.enviado()).toBeTrue();

    const recuperar = TestBed.createComponent(Recuperar);
    await estabilizar(recuperar);
    recuperar.componentInstance.solicitud.setValue({ correo: 'c@b.cl' });
    enviarFormulario(recuperar.nativeElement);
    responder('POST', '/auth/recuperar', { codigo: '111111', expira: '2026-12-19T12:00:00' });
    await estabilizar(recuperar);
    cambiar(recuperar.nativeElement, '#nuevaClave', 'Nueva#2026');
    enviarFormulario(recuperar.nativeElement);
    await estabilizar(recuperar);
    botonEn(recuperar.nativeElement, 'Pedir otro código').click();
    await estabilizar(recuperar);
    expect(recuperar.componentInstance.codigo()).toBeNull();
  });
});
