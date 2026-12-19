import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { pedido, producto, temaResumen } from '../../../testing/datos';
import { API, boton, conSesion, escribir, estabilizar, fallar, http, limpiarAlmacenamiento, proveedores, responder, texto } from '../../../testing/entorno';
import { CarritoService } from '../../core/servicios/carrito.service';
import { InterfazService } from '../../core/servicios/interfaz.service';
import { Catalogo } from './catalogo/catalogo';
import { Checkout } from './checkout/checkout';
import { Detalle } from './detalle/detalle';
import { Inicio } from './inicio/inicio';
import { MisPedidos } from './mis-pedidos/mis-pedidos';
import { PedidoDetalle } from './pedido/pedido';

describe('páginas de la tienda', () => {
  beforeEach(() => {
    limpiarAlmacenamiento();
    TestBed.configureTestingModule({ providers: proveedores() });
  });
  afterEach(() => limpiarAlmacenamiento());

  it('Inicio muestra destacados y temas recientes', async () => {
    const f = TestBed.createComponent(Inicio);
    await estabilizar(f);
    responder('GET', '/productos/destacados', [producto()]);
    responder('GET', '/foro/temas', [temaResumen()]);
    await estabilizar(f);
    expect(texto(f)).toContain('Reto del Destino');
    expect(texto(f)).toContain('Mazo de dragones');
    f.componentInstance.abrir(producto(), document.createElement('div'));
    await estabilizar(f);
    expect(f.componentInstance.seleccionado()?.id).toBe(1);
  });

  it('Catálogo filtra por edición, rareza, orden y texto', async () => {
    const f = TestBed.createComponent(Catalogo);
    await estabilizar(f);
    responder('GET', '/ediciones', [producto().edicion]);
    http().expectOne(`${API}/productos?orden=RELEVANCIA`).flush({ datos: [producto(), producto({ id: 2, nombre: 'Dragón Dorado' })] });
    await estabilizar(f);
    expect(texto(f)).toContain('2 productos');

    f.componentInstance.cambiar({ edicion: 'PRIMERA_ERA', rareza: 'RARA', tipo: 'CARTA', orden: 'PRECIO_ASC', soloDisponibles: true });
    await estabilizar(f);
    http().expectOne(`${API}/productos?edicion=PRIMERA_ERA&rareza=RARA&tipo=CARTA&orden=PRECIO_ASC&soloDisponibles=true`).flush({ datos: [] });
    await estabilizar(f);
    expect(texto(f)).toContain('No hay productos con esos filtros');

    f.componentInstance.texto.set('dragón');
    await new Promise((r) => setTimeout(r, 350));
    await estabilizar(f);
    http().expectOne((r) => r.url === `${API}/productos` && r.params.get('texto') === 'dragón').flush({ datos: [producto()] });
    await estabilizar(f);

    f.componentInstance.alternarVista(true);
    f.componentInstance.ordenAbierto.set(true);
    await estabilizar(f);
    expect(f.nativeElement.querySelector('.grilla-cartas.lista')).not.toBeNull();
    expect(f.componentInstance.nombreOrden()).toBe('Precio menor a mayor');

    boton(f, 'Agregar').click();
    expect(TestBed.inject(CarritoService).unidades()).toBe(1);

    f.componentInstance.abrir(producto(), document.createElement('div'));
    f.componentInstance.limpiar();
    await estabilizar(f);
    expect(f.componentInstance.edicion()).toBeNull();
    expect(f.componentInstance.ordenAbierto()).toBeFalse();
  });

  it('Detalle permite agregar la cantidad elegida y abre el carrito', async () => {
    const f = TestBed.createComponent(Detalle);
    f.componentRef.setInput('id', 1);
    await estabilizar(f);
    responder('GET', '/productos/1', producto({ stock: 3 }));
    http().expectOne(`${API}/foro/temas?productoId=1`).flush({ datos: [temaResumen({ productoId: 1 })] });
    await estabilizar(f);
    expect(texto(f)).toContain('3 unidades disponibles');
    expect(texto(f)).toContain('Mazo de dragones');
    f.componentInstance.fijarCantidad('9');
    expect(f.componentInstance.cantidad()).toBe(3);
    f.componentInstance.fijarCantidad('abc');
    expect(f.componentInstance.cantidad()).toBe(1);
    f.componentInstance.fijarCantidad('2');
    boton(f, 'Agregar al carrito').click();
    expect(TestBed.inject(CarritoService).unidades()).toBe(2);
    expect(TestBed.inject(InterfazService).carritoAbierto()).toBeTrue();
  });

  it('Detalle informa cuando el producto no existe', async () => {
    const f = TestBed.createComponent(Detalle);
    f.componentRef.setInput('id', 99);
    await estabilizar(f);
    fallar('GET', '/productos/99', 404, 'Producto no encontrado');
    http().match(() => true).forEach((p) => p.flush({ datos: [] }));
    await estabilizar(f);
    expect(texto(f)).toContain('no existe');
  });

  describe('Checkout', () => {
    beforeEach(() => conSesion('CLIENTE'));

    it('crea el pedido con despacho y paga en forma simulada', async () => {
      TestBed.inject(CarritoService).agregar(producto(), 2);
      const f = TestBed.createComponent(Checkout);
      await estabilizar(f);
      expect(texto(f)).toContain('2 × Reto del Destino');
      boton(f, 'Continuar con la entrega').click();
      await estabilizar(f);
      expect(f.componentInstance.paso()).toBe(1);
      escribir(f, '#comuna', 'Santiago');
      escribir(f, '#region', 'Metropolitana');
      f.componentInstance.crearPedido();
      const peticion = http().expectOne(`${API}/pedidos`);
      expect(peticion.request.body).toEqual(
        jasmine.objectContaining({ items: [{ productoId: 1, cantidad: 2 }], metodoEnvio: 'DESPACHO', comuna: 'Santiago', region: 'Metropolitana', notas: null }),
      );
      peticion.flush({ datos: pedido() });
      await estabilizar(f);
      expect(TestBed.inject(CarritoService).unidades()).toBe(0);
      expect(f.componentInstance.paso()).toBe(2);
      boton(f, 'Pagar ahora').click();
      http().expectOne(`${API}/pedidos/10/pago`).flush({ datos: pedido({ estado: 'PAGADO', codigoPago: 'PAG-1' }) });
      await estabilizar(f);
      expect(texto(f)).toContain('Pago aprobado');
      expect(texto(f)).toContain('PAG-1');
    });

    it('con retiro no exige dirección ni la envía', async () => {
      TestBed.inject(CarritoService).agregar(producto());
      const f = TestBed.createComponent(Checkout);
      await estabilizar(f);
      f.componentInstance.ir(1);
      f.componentInstance.cambiarMetodo('RETIRO');
      await estabilizar(f);
      expect(f.componentInstance.envio()).toBe(0);
      f.componentInstance.crearPedido();
      const cuerpo = http().expectOne(`${API}/pedidos`).request.body;
      expect(cuerpo.metodoEnvio).toBe('RETIRO');
      expect(cuerpo.direccion).toBeNull();
      f.componentInstance.ir(0);
      expect(f.componentInstance.direccion()).toBe('paso-atras');
    });

    it('no envía un formulario inválido y libera el botón si falla', async () => {
      TestBed.inject(CarritoService).agregar(producto());
      const f = TestBed.createComponent(Checkout);
      await estabilizar(f);
      f.componentInstance.ir(1);
      f.componentInstance.entrega.controls.telefono.setValue('abc');
      f.componentInstance.crearPedido();
      http().expectNone(`${API}/pedidos`);
      f.componentInstance.entrega.controls.telefono.setValue('+56911112222');
      f.componentInstance.entrega.controls.comuna.setValue('Ñuñoa');
      f.componentInstance.entrega.controls.region.setValue('RM');
      f.componentInstance.crearPedido();
      fallar('POST', '/pedidos', 409, 'Stock insuficiente');
      expect(f.componentInstance.procesando()).toBeFalse();
    });

    it('si el pago falla lleva al detalle del pedido', async () => {
      const f = TestBed.createComponent(Checkout);
      const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      f.componentInstance.pagar(pedido());
      fallar('POST', '/pedidos/10/pago', 409, 'No se puede pagar');
      expect(navegar).toHaveBeenCalledWith(['/pedidos', 10]);
    });
  });

  it('Mis pedidos lista del más reciente al más antiguo', async () => {
    conSesion('CLIENTE');
    const f = TestBed.createComponent(MisPedidos);
    await estabilizar(f);
    responder('GET', '/pedidos/mios', [pedido({ id: 1 }), pedido({ id: 2, estado: 'ENTREGADO' })]);
    await estabilizar(f);
    const filas = [...f.nativeElement.querySelectorAll('.fila-pedido')].map((e: Element) => e.textContent);
    expect(filas[0]).toContain('#2');
    expect(filas[1]).toContain('#1');
  });

  it('Pedido muestra historial y permite pagar o cancelar', async () => {
    conSesion('CLIENTE');
    const f = TestBed.createComponent(PedidoDetalle);
    f.componentRef.setInput('id', 10);
    await estabilizar(f);
    responder('GET', '/pedidos/10', pedido({ notas: 'Timbre 2', codigoPago: null }));
    await estabilizar(f);
    expect(texto(f)).toContain('Historial de estados');
    expect(texto(f)).toContain('Timbre 2');
    boton(f, 'Cancelar').click();
    http().expectOne(`${API}/pedidos/10/cancelar`).flush({ datos: pedido({ estado: 'CANCELADO', siguientesEstados: [] }) });
    await estabilizar(f);
    expect(texto(f)).toContain('Cancelado');
    f.componentInstance.pagar(pedido());
    fallar('POST', '/pedidos/10/pago', 409, 'El pedido está cancelado');
    expect(f.componentInstance.procesando()).toBeFalse();
  });
});
