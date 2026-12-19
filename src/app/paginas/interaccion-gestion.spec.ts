import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { categoria, comentario, norma, pedido, producto, reporte, rolUsuario, sancion, temaDetalle, temaResumen } from '../../testing/datos';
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
import { Admin } from './admin/admin';
import { CategoriasAdmin } from './admin/categorias';
import { NormasAdmin } from './admin/normas';
import { PedidosAdmin } from './admin/pedidos';
import { ProductosAdmin } from './admin/productos';
import { UsuariosAdmin } from './admin/usuarios';
import { EditorTema } from './foro/editor-tema/editor-tema';
import { Reportar } from './foro/reportar/reportar';
import { Tema } from './foro/tema/tema';
import { Temas } from './foro/temas/temas';
import { Moderacion } from './moderacion/moderacion';
import { ReportesModeracion } from './moderacion/reportes';
import { SancionesModeracion } from './moderacion/sanciones';

/** Interacción por DOM en foro, moderación y administración. */
describe('interacción: foro, moderación y administración', () => {
  beforeEach(() => {
    limpiarAlmacenamiento();
  });
  afterEach(() => limpiarAlmacenamiento());

  function preparar(rol: 'CLIENTE' | 'MODERADOR' | 'ADMIN'): void {
    conSesion(rol);
    TestBed.configureTestingModule({ providers: proveedores() });
    const router = TestBed.inject(Router);
    spyOn(router, 'navigate').and.resolveTo(true);
    spyOn(router, 'navigateByUrl').and.resolveTo(true);
  }

  function responderEscrituras(cuerpo: unknown): void {
    http()
      .match((r) => r.method !== 'GET')
      .forEach((p) => p.flush(ok(cuerpo)));
  }

  function botones(raiz: ParentNode, selector: string, contenido: string): HTMLElement[] {
    return [...raiz.querySelectorAll<HTMLElement>(selector)].filter((b) => b.textContent?.trim() === contenido);
  }

  it('foro: categorías, búsqueda, edición en línea, reporte y moderación', async () => {
    preparar('MODERADOR');
    const temas = TestBed.createComponent(Temas);
    await estabilizar(temas);
    responder('GET', '/foro/categorias', [categoria()]);
    vaciar();
    await estabilizar(temas);
    clic(temas.nativeElement, '.categorias button', 1);
    clic(temas.nativeElement, '.categorias button', 0);
    cambiar(temas.nativeElement, '#buscar-tema', 'mazo');
    cambiar(temas.nativeElement, '#autor', 'otro');
    expect(temas.componentInstance.texto()).toBe('mazo');
    expect(temas.componentInstance.autor()).toBe('otro');
    temas.destroy();

    const tema = TestBed.createComponent(Tema);
    tema.componentRef.setInput('id', 7);
    await estabilizar(tema);
    responder(
      'GET',
      '/foro/temas/7',
      temaDetalle({ autorId: 2, comentarios: [comentario({ autorId: 2 }), comentario({ id: 71, autorId: 9, visibilidad: 'OCULTO' })] }),
    );
    vaciar();
    await estabilizar(tema);
    const raiz = tema.nativeElement as HTMLElement;
    botonEn(raiz, 'Fijar').click();
    botonEn(raiz, 'Cerrar').click();
    botonEn(raiz, 'Ocultar').click();
    responderEscrituras(temaResumen());
    await estabilizar(tema);
    botones(raiz, '.comentario button', 'Editar')[0].click();
    await estabilizar(tema);
    botonEn(raiz, 'Cancelar').click();
    await estabilizar(tema);
    botones(raiz, '.comentario button', 'Editar')[0].click();
    await estabilizar(tema);
    botonEn(raiz, 'Guardar').click();
    responderEscrituras(comentario());
    await estabilizar(tema);
    botones(raiz, '.comentario button', 'Reportar')[0].click();
    expect(tema.componentInstance.objetivoReporte()?.tipo).toBe('COMENTARIO');
    tema.componentInstance.objetivoReporte.set(null);
    botones(raiz, '.comentario button', 'Mostrar').forEach((b) => b.click());
    responderEscrituras(comentario({ id: 71 }));
    botones(raiz, '.comentario button', 'Eliminar').forEach((b) => b.click());
    responderEscrituras(null);
    await estabilizar(tema);
    botones(raiz, 'footer button', 'Eliminar')[0].click();
    const capa = await modalAbierto(tema);
    botonEn(capa, 'Cancelar').click();
    expect(tema.componentInstance.confirmarEliminar()).toBeFalse();
    await estabilizar(tema);
    const formulario = raiz.querySelector('form');
    if (formulario) {
      tema.componentInstance.respuesta.setValue({ contenido: 'respuesta' });
      formulario.dispatchEvent(new Event('submit'));
    }
    responderEscrituras(comentario({ id: 72 }));
  });

  it('foro: editor y modal de reporte', async () => {
    preparar('CLIENTE');
    const editor = TestBed.createComponent(EditorTema);
    await estabilizar(editor);
    vaciar();
    await estabilizar(editor);
    enviarFormulario(editor.nativeElement);
    expect(editor.componentInstance.enviado()).toBeTrue();
    editor.destroy();

    const modal = TestBed.createComponent(Reportar);
    await estabilizar(modal);
    responder('GET', '/moderacion/normas', [norma()]);
    let cerrados = 0;
    modal.componentInstance.cerrado.subscribe(() => cerrados++);
    modal.componentRef.setInput('objetivo', { tipo: 'TEMA', id: 7, resumen: 'x' });
    const capa = await modalAbierto(modal);
    clic(capa, 'input[type="radio"]');
    cambiar(capa, '#detalle', 'abc');
    await estabilizar(modal);
    expect(modal.componentInstance.largo()).toBe(3);
    enviarFormulario(capa);
    http().expectOne(`${API}/moderacion/reportes`).flush(ok({}));
    botonEn(capa, 'Cancelar').click();
    expect(cerrados).toBe(2);
  });

  it('moderación: pestañas, filtros, resolución y sanciones', async () => {
    preparar('MODERADOR');
    const mod = TestBed.createComponent(Moderacion);
    await estabilizar(mod);
    clic(mod.nativeElement, '[role="tab"]', 1);
    vaciar();
    mod.destroy();

    const f = TestBed.createComponent(ReportesModeracion);
    await estabilizar(f);
    http().expectOne(`${API}/moderacion/reportes?estado=PENDIENTE`).flush(ok([reporte()]));
    await estabilizar(f);
    const raiz = f.nativeElement as HTMLElement;
    botonEn(raiz, 'Resolver').click();
    let capa = await modalAbierto(f);
    cambiar(capa, '#comentario', 'ok');
    enviarFormulario(capa);
    responderEscrituras({ reporte: reporte({ estado: 'RESUELTO' }), reportesCerrados: 1, sancion: null });
    vaciar();
    await estabilizar(f);
    f.componentInstance.abrir(reporte());
    capa = await modalAbierto(f);
    botonEn(capa, 'Cancelar').click();
    expect(f.componentInstance.seleccionado()).toBeNull();
    botonEn(raiz, 'Descartado').click();
    expect(f.componentInstance.estado()).toBe('DESCARTADO');
    await estabilizar(f);
    vaciar();
    f.destroy();
    await esperar(400);

    const s = TestBed.createComponent(SancionesModeracion);
    await estabilizar(s);
    responder('GET', '/moderacion/sanciones', [sancion()]);
    await estabilizar(s);
    botonEn(s.nativeElement, 'Levantar').click();
    cambiar(s.nativeElement, '#solo-vigentes', false);
    vaciar();
    expect(s.componentInstance.soloVigentes()).toBeFalse();
  });

  it('administración: productos y pedidos', async () => {
    preparar('ADMIN');
    const admin = TestBed.createComponent(Admin);
    await estabilizar(admin);
    clic(admin.nativeElement, '[role="tab"]', 2);
    vaciar();
    admin.destroy();

    const productos = TestBed.createComponent(ProductosAdmin);
    await estabilizar(productos);
    responder('GET', '/productos/admin', [producto()]);
    vaciar();
    await estabilizar(productos);
    let raiz = productos.nativeElement as HTMLElement;
    cambiar(raiz, 'input[type="search"]', 'reto');
    botonEn(raiz, 'OK').click();
    botonEn(raiz, 'Desactivar').click();
    vaciar();
    botonEn(raiz, 'Editar').click();
    let capa = await modalAbierto(productos);
    enviarFormulario(capa);
    vaciar();
    await estabilizar(productos);
    botonEn(raiz, 'Nuevo producto').click();
    capa = await modalAbierto(productos);
    botonEn(capa, 'Cancelar').click();
    expect(productos.componentInstance.abierto()).toBeFalse();
    productos.destroy();
    await esperar(400);

    const pedidos = TestBed.createComponent(PedidosAdmin);
    await estabilizar(pedidos);
    responder('GET', '/pedidos', [pedido({ estado: 'PAGADO', siguientesEstados: ['ENVIADO'] })]);
    responder('GET', '/pedidos/resumen', [{ estado: 'PAGADO', cantidad: 1, monto: 1 }]);
    await estabilizar(pedidos);
    raiz = pedidos.nativeElement as HTMLElement;
    clic(raiz, '.metrica');
    clic(raiz, '.metrica');
    vaciar();
    await estabilizar(pedidos);
    botonEn(raiz, 'Gestionar').click();
    capa = await modalAbierto(pedidos);
    cambiar(capa, '#comentario-estado', 'nota');
    await estabilizar(pedidos);
    botonEn(capa, 'Actualizar estado').click();
    expect(http().expectOne(`${API}/pedidos/10/estado`).request.body).toEqual({ estado: 'ENVIADO', comentario: 'nota' });
    vaciar();
  });

  it('administración: usuarios, categorías y normas', async () => {
    preparar('ADMIN');
    const usuarios = TestBed.createComponent(UsuariosAdmin);
    await estabilizar(usuarios);
    responder('GET', '/usuarios', [rolUsuario('ADMIN'), rolUsuario('CLIENTE')]);
    await estabilizar(usuarios);
    let raiz = usuarios.nativeElement as HTMLElement;
    cambiar(raiz, 'input[type="search"]', 'cliente');
    await estabilizar(usuarios);
    botonEn(raiz, 'Eliminar').click();
    let capa = await modalAbierto(usuarios);
    botonEn(capa, 'Cancelar').click();
    await estabilizar(usuarios);
    await esperar(400);
    botonEn(raiz, 'Editar').click();
    capa = await modalAbierto(usuarios);
    enviarFormulario(capa);
    vaciar();
    usuarios.destroy();
    await esperar(400);

    const categorias = TestBed.createComponent(CategoriasAdmin);
    await estabilizar(categorias);
    http().expectOne(`${API}/foro/categorias?incluirInactivas=true`).flush(ok([categoria()]));
    vaciar();
    await estabilizar(categorias);
    raiz = categorias.nativeElement as HTMLElement;
    botonEn(raiz, 'Editar').click();
    capa = await modalAbierto(categorias);
    enviarFormulario(capa);
    vaciar();
    await estabilizar(categorias);
    botonEn(raiz, 'Nueva categoría').click();
    capa = await modalAbierto(categorias);
    botonEn(capa, 'Cancelar').click();
    expect(categorias.componentInstance.abierto()).toBeFalse();
    categorias.destroy();
    await esperar(400);

    const normas = TestBed.createComponent(NormasAdmin);
    await estabilizar(normas);
    http().expectOne(`${API}/moderacion/normas?incluirInactivas=true`).flush(ok([norma()]));
    await estabilizar(normas);
    raiz = normas.nativeElement as HTMLElement;
    botonEn(raiz, 'Editar').click();
    capa = await modalAbierto(normas);
    enviarFormulario(capa);
    vaciar();
    await estabilizar(normas);
    botonEn(raiz, 'Nueva norma').click();
    capa = await modalAbierto(normas);
    botonEn(capa, 'Cancelar').click();
    expect(normas.componentInstance.abierto()).toBeFalse();
  });
});
