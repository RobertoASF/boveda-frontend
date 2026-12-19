import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { categoria, norma, pedido, producto, rolUsuario, usuario } from '../../../testing/datos';
import { API, conSesion, estabilizar, fallar, http, limpiarAlmacenamiento, ok, proveedores, responder, texto } from '../../../testing/entorno';
import { AvisosService } from '../../core/servicios/avisos.service';
import { Admin } from './admin';
import { CategoriasAdmin } from './categorias';
import { NormasAdmin } from './normas';
import { PedidosAdmin } from './pedidos';
import { ProductosAdmin } from './productos';
import { UsuariosAdmin } from './usuarios';

describe('administración', () => {
  beforeEach(() => {
    limpiarAlmacenamiento();
    conSesion('ADMIN');
    TestBed.configureTestingModule({ providers: proveedores() });
  });
  afterEach(() => limpiarAlmacenamiento());

  it('navega entre secciones', async () => {
    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const f = TestBed.createComponent(Admin);
    for (const seccion of ['pedidos', 'usuarios', 'categorias', 'normas', 'productos']) {
      f.componentRef.setInput('seccion', seccion);
      await estabilizar(f);
      expect(f.componentInstance.actual()).toBe(seccion);
      http().match(() => true).forEach((p) => p.flush(ok([])));
    }
    f.componentInstance.ir('normas');
    expect(navegar).toHaveBeenCalledWith([], { queryParams: { seccion: 'normas' } });
  });

  it('productos: crea, edita, cambia stock y desactiva', async () => {
    const f = TestBed.createComponent(ProductosAdmin);
    await estabilizar(f);
    responder('GET', '/ediciones', [producto().edicion]);
    responder('GET', '/productos/admin', [producto(), producto({ id: 2, sku: 'IM-DIS-013', nombre: 'Display Imperio', activo: false })]);
    await estabilizar(f);
    f.componentInstance.filtro.set('im-dis');
    expect(f.componentInstance.filtrados().length).toBe(1);

    f.componentInstance.nuevo();
    expect(f.componentInstance.formulario.getRawValue().edicion).toBe('PRIMERA_ERA');
    f.componentInstance.guardar();
    http().expectNone((r) => r.method === 'POST');
    f.componentInstance.formulario.patchValue({ sku: 'PE-NEW-020', nombre: 'Nueva carta', descripcion: 'Descripción de prueba', precio: 4990, stock: 10 });
    f.componentInstance.guardar();
    expect(http().expectOne((r) => r.method === 'POST' && r.url === `${API}/productos`).request.body.sku).toBe('PE-NEW-020');
    http().match((r) => r.method === 'POST').forEach((p) => p.flush(ok(producto())));

    f.componentInstance.editar(producto());
    f.componentInstance.guardar();
    fallar('PUT', '/productos/1', 409, 'El SKU ya existe');
    expect(f.componentInstance.procesando()).toBeFalse();

    f.componentInstance.guardarStock(producto(), '-3');
    expect(TestBed.inject(AvisosService).avisos().some((a) => a.texto.includes('entre 0 y 10.000'))).toBeTrue();
    f.componentInstance.guardarStock(producto(), '40');
    expect(http().expectOne(`${API}/productos/1/stock`).request.body).toEqual({ stock: 40 });
    f.componentInstance.alternar(producto());
    http().expectOne(`${API}/productos/1/desactivar`).flush(ok(producto({ activo: false })));
    http().match(() => true).forEach((p) => p.flush(ok([])));
  });

  it('pedidos: filtra por estado y cambia al siguiente estado', async () => {
    const f = TestBed.createComponent(PedidosAdmin);
    await estabilizar(f);
    responder('GET', '/pedidos', [pedido({ estado: 'PAGADO', siguientesEstados: ['ENVIADO', 'CANCELADO'] })]);
    responder('GET', '/pedidos/resumen', [{ estado: 'PAGADO', cantidad: 1, monto: 29970 }]);
    await estabilizar(f);
    expect(texto(f)).toContain('Pagado');
    f.componentInstance.estado.set('PAGADO');
    await estabilizar(f);
    http().expectOne(`${API}/pedidos?estado=PAGADO`).flush(ok([pedido({ estado: 'PAGADO', siguientesEstados: ['ENVIADO'] })]));
    await estabilizar(f);
    f.componentInstance.abrir(f.componentInstance.pedidos()[0]);
    expect(f.componentInstance.nuevoEstado).toBe('ENVIADO');
    f.componentInstance.comentario = ' Chilexpress 123 ';
    f.componentInstance.cambiarEstado(f.componentInstance.pedidos()[0]);
    const patch = http().expectOne(`${API}/pedidos/10/estado`);
    expect(patch.request.body).toEqual({ estado: 'ENVIADO', comentario: 'Chilexpress 123' });
    patch.flush(ok(pedido({ estado: 'ENVIADO' })));
    http().match(() => true).forEach((p) => p.flush(ok([])));
    expect(f.componentInstance.seleccionado()).toBeNull();

    f.componentInstance.abrir(pedido({ siguientesEstados: [] }));
    f.componentInstance.cambiarEstado(pedido());
    http().expectNone(`${API}/pedidos/10/estado`);
    f.componentInstance.nuevoEstado = 'PAGADO';
    f.componentInstance.cambiarEstado(pedido());
    fallar('PATCH', '/pedidos/10/estado', 409, 'Transición inválida');
    expect(f.componentInstance.procesando()).toBeFalse();
  });

  it('usuarios: crea con clave segura, edita y elimina', async () => {
    const f = TestBed.createComponent(UsuariosAdmin);
    await estabilizar(f);
    responder('GET', '/usuarios', [rolUsuario('ADMIN'), usuario()]);
    await estabilizar(f);
    f.componentInstance.filtro.set('camila');
    expect(f.componentInstance.filtrados().length).toBe(2);
    f.componentInstance.filtro.set('cliente@');
    expect(f.componentInstance.filtrados().length).toBe(2);

    f.componentInstance.nuevo();
    f.componentInstance.formulario.patchValue({ nombreUsuario: 'mod2', clave: 'debil', nombre: 'M', apellido: 'D', correo: 'm@b.cl', rol: 'MODERADOR' });
    f.componentInstance.guardar();
    http().expectNone((r) => r.method === 'POST');
    f.componentInstance.formulario.patchValue({ clave: 'Moder#2026' });
    f.componentInstance.guardar();
    const post = http().expectOne((r) => r.method === 'POST' && r.url === `${API}/usuarios`);
    expect(post.request.body).toEqual(jasmine.objectContaining({ nombreUsuario: 'mod2', clave: 'Moder#2026', rol: 'MODERADOR' }));
    post.flush(ok(usuario()));
    responder('GET', '/usuarios', []);

    f.componentInstance.editar(rolUsuario('ADMIN'));
    expect(f.componentInstance.esPropia()).toBeTrue();
    f.componentInstance.formulario.patchValue({ activo: false });
    f.componentInstance.guardar();
    const put = http().expectOne(`${API}/usuarios/1`);
    expect(put.request.body.activo).toBeFalse();
    expect(put.request.body.clave).toBeUndefined();
    put.flush({ exito: false, mensaje: 'No puedes desactivar tu propia cuenta' }, { status: 409, statusText: 'Conflict' });
    expect(f.componentInstance.procesando()).toBeFalse();

    f.componentInstance.eliminar();
    f.componentInstance.porEliminar.set(usuario());
    f.componentInstance.eliminar();
    http().expectOne((r) => r.method === 'DELETE' && r.url === `${API}/usuarios/3`).flush(ok(null));
    responder('GET', '/usuarios', []);
    expect(f.componentInstance.porEliminar()).toBeNull();
    f.componentInstance.porEliminar.set(usuario());
    f.componentInstance.eliminar();
    fallar('DELETE', '/usuarios/3', 409, 'Tiene pedidos');
    expect(f.componentInstance.porEliminar()).toBeNull();
  });

  it('categorías: crea y edita con edición opcional', async () => {
    const f = TestBed.createComponent(CategoriasAdmin);
    await estabilizar(f);
    http().expectOne(`${API}/foro/categorias?incluirInactivas=true`).flush(ok([categoria(), categoria({ id: 3, activa: false, edicionCodigo: null })]));
    responder('GET', '/ediciones', []);
    await estabilizar(f);
    expect(texto(f)).toContain('General');
    f.componentInstance.nueva();
    expect(f.componentInstance.formulario.getRawValue().orden).toBe(3);
    f.componentInstance.guardar();
    http().expectNone((r) => r.method === 'POST');
    f.componentInstance.formulario.patchValue({ nombre: 'Torneos', slug: 'torneos', descripcion: 'Eventos' });
    f.componentInstance.guardar();
    const post = http().expectOne((r) => r.method === 'POST');
    expect(post.request.body.edicionCodigo).toBeNull();
    post.flush(ok(categoria()));
    http().match(() => true).forEach((p) => p.flush(ok([])));
    f.componentInstance.editar(categoria());
    f.componentInstance.guardar();
    fallar('PUT', '/foro/categorias/2', 409, 'El identificador ya existe');
    expect(f.componentInstance.procesando()).toBeFalse();
  });

  it('normas: crea y edita', async () => {
    const f = TestBed.createComponent(NormasAdmin);
    await estabilizar(f);
    http().expectOne(`${API}/moderacion/normas?incluirInactivas=true`).flush(ok([norma(), norma({ id: 2, activa: false })]));
    await estabilizar(f);
    expect(texto(f)).toContain('inactiva');
    f.componentInstance.nueva();
    f.componentInstance.guardar();
    http().expectNone((r) => r.method === 'POST');
    f.componentInstance.formulario.patchValue({ codigo: 'N-09', titulo: 'Spam comercial', descripcion: 'Publicidad no autorizada' });
    f.componentInstance.guardar();
    http().expectOne((r) => r.method === 'POST').flush(ok(norma()));
    http().match(() => true).forEach((p) => p.flush(ok([])));
    f.componentInstance.editar(norma());
    f.componentInstance.guardar();
    fallar('PUT', '/moderacion/normas/1', 409, 'Código duplicado');
    expect(f.componentInstance.procesando()).toBeFalse();
  });
});
