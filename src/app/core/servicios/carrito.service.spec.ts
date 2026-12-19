import { TestBed } from '@angular/core/testing';

import { producto } from '../../../testing/datos';
import { limpiarAlmacenamiento } from '../../../testing/entorno';
import { CarritoService, LineaCarrito } from './carrito.service';

describe('CarritoService', () => {
  let carrito: CarritoService;

  beforeEach(() => {
    limpiarAlmacenamiento();
    carrito = TestBed.inject(CarritoService);
  });
  afterEach(() => limpiarAlmacenamiento());

  it('agrega productos, suma unidades y persiste en localStorage', () => {
    const emitidos: number[] = [];
    carrito.lineas$.subscribe((l) => emitidos.push(l.length));
    carrito.agregar(producto());
    carrito.agregar(producto(), 2);
    carrito.agregar(producto({ id: 2, precio: 1000 }));
    expect(carrito.unidades()).toBe(4);
    expect(carrito.subtotal()).toBe(3 * 12990 + 1000);
    expect(emitidos).toEqual([0, 1, 1, 2]);
    expect((JSON.parse(localStorage.getItem('boveda.carrito')!) as LineaCarrito[]).length).toBe(2);
  });

  it('no supera el stock ni el máximo de 20 por producto', () => {
    carrito.agregar(producto({ stock: 3 }), 10);
    expect(carrito.lineas()[0].cantidad).toBe(3);
    carrito.agregar(producto({ id: 2, stock: 100 }), 50);
    expect(carrito.lineas()[1].cantidad).toBe(20);
    carrito.cambiarCantidad(2, 99);
    expect(carrito.lineas()[1].cantidad).toBe(20);
  });

  it('cambia cantidades, quita en cero y vacía', () => {
    carrito.agregar(producto());
    carrito.agregar(producto({ id: 2 }));
    carrito.cambiarCantidad(1, 4);
    expect(carrito.lineas()[0].cantidad).toBe(4);
    carrito.cambiarCantidad(1, 0);
    expect(carrito.lineas().map((l) => l.producto.id)).toEqual([2]);
    carrito.quitar(2);
    expect(carrito.lineas()).toEqual([]);
    carrito.agregar(producto({ stock: 0 }));
    expect(carrito.lineas()).toEqual([]);
    carrito.agregar(producto());
    carrito.vaciar();
    expect(carrito.unidades()).toBe(0);
  });

  it('restaura el carrito guardado y tolera datos corruptos', () => {
    localStorage.setItem('boveda.carrito', JSON.stringify([{ producto: producto(), cantidad: 2 }]));
    TestBed.resetTestingModule();
    expect(TestBed.inject(CarritoService).unidades()).toBe(2);
    localStorage.setItem('boveda.carrito', '{"no":"lista"}');
    TestBed.resetTestingModule();
    expect(TestBed.inject(CarritoService).lineas()).toEqual([]);
    localStorage.setItem('boveda.carrito', 'roto');
    TestBed.resetTestingModule();
    expect(TestBed.inject(CarritoService).lineas()).toEqual([]);
  });
});
