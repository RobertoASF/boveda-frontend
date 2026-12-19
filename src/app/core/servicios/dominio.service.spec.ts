import { TestBed } from '@angular/core/testing';

import { API, http, limpiarAlmacenamiento, ok, proveedores } from '../../../testing/entorno';
import { producto } from '../../../testing/datos';
import { CatalogoService } from './catalogo.service';
import { CuentasService } from './cuentas.service';
import { ForoService } from './foro.service';
import { ModeracionService } from './moderacion.service';
import { PedidosService } from './pedidos.service';

/** Verifica que cada método llame al endpoint del gateway con el método y cuerpo del contrato. */
describe('servicios de dominio', () => {
  beforeEach(() => {
    limpiarAlmacenamiento();
    TestBed.configureTestingModule({ providers: proveedores() });
  });
  afterEach(() => http().verify());

  function esperar(metodo: string, ruta: string, cuerpo?: unknown): void {
    const peticion = http().expectOne((r) => r.method === metodo && r.urlWithParams === API + ruta);
    if (cuerpo !== undefined) {
      expect(peticion.request.body).toEqual(cuerpo);
    }
    peticion.flush(ok(null));
  }

  it('CatalogoService', () => {
    const s = TestBed.inject(CatalogoService);
    let recibido: unknown;
    s.productos({ edicion: 'IMPERIO', rareza: null, texto: '', orden: 'PRECIO_ASC', soloDisponibles: true }).subscribe((p) => (recibido = p));
    http()
      .expectOne(`${API}/productos?edicion=IMPERIO&orden=PRECIO_ASC&soloDisponibles=true`)
      .flush(ok([producto()]));
    expect(recibido).toEqual([producto()]);
    s.productos().subscribe();
    esperar('GET', '/productos');
    s.ediciones().subscribe();
    esperar('GET', '/ediciones');
    s.destacados().subscribe();
    esperar('GET', '/productos/destacados');
    s.producto(4).subscribe();
    esperar('GET', '/productos/4');
    s.todos().subscribe();
    esperar('GET', '/productos/admin');
    const datos = { sku: 'X-1', nombre: 'N', descripcion: 'D', edicion: 'IMPERIO', tipo: 'CARTA' as const, rareza: 'COMUN' as const, precio: 1, stock: 1, ilustracion: 'reto', imagenUrl: null, destacado: false };
    s.crear(datos).subscribe();
    esperar('POST', '/productos', datos);
    s.actualizar(4, datos).subscribe();
    esperar('PUT', '/productos/4', datos);
    s.cambiarStock(4, 9).subscribe();
    esperar('PATCH', '/productos/4/stock', { stock: 9 });
    s.activar(4, true).subscribe();
    esperar('PATCH', '/productos/4/activar');
    s.activar(4, false).subscribe();
    esperar('PATCH', '/productos/4/desactivar');
  });

  it('PedidosService', () => {
    const s = TestBed.inject(PedidosService);
    const nuevo = { items: [{ productoId: 1, cantidad: 2 }], metodoEnvio: 'RETIRO' as const, destinatario: 'A B C', telefono: '12345678', direccion: null, comuna: null, region: null, notas: null };
    s.crear(nuevo).subscribe();
    esperar('POST', '/pedidos', nuevo);
    s.mios().subscribe();
    esperar('GET', '/pedidos/mios');
    s.obtener(3).subscribe();
    esperar('GET', '/pedidos/3');
    s.pagar(3).subscribe();
    esperar('POST', '/pedidos/3/pago');
    s.cancelar(3).subscribe();
    esperar('POST', '/pedidos/3/cancelar');
    s.listar('PAGADO').subscribe();
    esperar('GET', '/pedidos?estado=PAGADO');
    s.listar(null).subscribe();
    esperar('GET', '/pedidos');
    s.cambiarEstado(3, 'ENVIADO', 'en ruta').subscribe();
    esperar('PATCH', '/pedidos/3/estado', { estado: 'ENVIADO', comentario: 'en ruta' });
    s.resumen().subscribe();
    esperar('GET', '/pedidos/resumen');
  });

  it('CuentasService', () => {
    const s = TestBed.inject(CuentasService);
    const registro = { nombreUsuario: 'nuevo', correo: 'n@b.cl', clave: 'Nuevo#2026', nombre: 'N', apellido: 'U', telefono: null, direccion: null };
    s.registrar(registro).subscribe();
    esperar('POST', '/auth/registro', registro);
    s.recuperar('n@b.cl').subscribe();
    esperar('POST', '/auth/recuperar', { correo: 'n@b.cl' });
    s.restablecer('n@b.cl', '123456', 'Nuevo#2027').subscribe();
    esperar('POST', '/auth/restablecer', { correo: 'n@b.cl', codigo: '123456', nuevaClave: 'Nuevo#2027' });
    s.perfil().subscribe();
    esperar('GET', '/usuarios/me');
    const perfil = { correo: 'n@b.cl', nombre: 'N', apellido: 'U', telefono: null, direccion: null };
    s.actualizarPerfil(perfil).subscribe();
    esperar('PUT', '/usuarios/me', perfil);
    s.cambiarClave('A', 'B').subscribe();
    esperar('PUT', '/usuarios/me/clave', { claveActual: 'A', nuevaClave: 'B' });
    s.listar().subscribe();
    esperar('GET', '/usuarios');
    s.crear({ ...registro, rol: 'MODERADOR' }).subscribe();
    esperar('POST', '/usuarios', { ...registro, rol: 'MODERADOR' });
    s.actualizar(5, { ...perfil, rol: 'CLIENTE', activo: false }).subscribe();
    esperar('PUT', '/usuarios/5', { ...perfil, rol: 'CLIENTE', activo: false });
    s.eliminar(5).subscribe();
    esperar('DELETE', '/usuarios/5');
  });

  it('ForoService', () => {
    const s = TestBed.inject(ForoService);
    s.categorias().subscribe();
    esperar('GET', '/foro/categorias');
    s.categorias(true).subscribe();
    esperar('GET', '/foro/categorias?incluirInactivas=true');
    const cat = { nombre: 'Nueva', slug: 'nueva', descripcion: 'D', edicionCodigo: null, orden: 6, activa: true };
    s.crearCategoria(cat).subscribe();
    esperar('POST', '/foro/categorias', cat);
    s.actualizarCategoria(2, cat).subscribe();
    esperar('PUT', '/foro/categorias/2', cat);
    s.temas({ categoria: 'imperio', texto: 'dragon', incluirOcultos: true }).subscribe();
    esperar('GET', '/foro/temas?categoria=imperio&texto=dragon&incluirOcultos=true');
    s.temas().subscribe();
    esperar('GET', '/foro/temas');
    s.tema(7).subscribe();
    esperar('GET', '/foro/temas/7');
    const tema = { categoriaId: 2, titulo: 'Titulo', contenido: 'Contenido largo', productoId: 5 };
    s.crearTema(tema).subscribe();
    esperar('POST', '/foro/temas', tema);
    s.editarTema(7, tema).subscribe();
    esperar('PUT', '/foro/temas/7', tema);
    s.eliminarTema(7).subscribe();
    esperar('DELETE', '/foro/temas/7');
    s.comentar(7, 'hola').subscribe();
    esperar('POST', '/foro/temas/7/comentarios', { contenido: 'hola' });
    s.editarComentario(70, 'chao').subscribe();
    esperar('PUT', '/foro/comentarios/70', { contenido: 'chao' });
    s.eliminarComentario(70).subscribe();
    esperar('DELETE', '/foro/comentarios/70');
    s.visibilidadTema(7, 'OCULTO').subscribe();
    esperar('PATCH', '/foro/temas/7/visibilidad', { visibilidad: 'OCULTO' });
    s.visibilidadComentario(70, 'VISIBLE').subscribe();
    esperar('PATCH', '/foro/comentarios/70/visibilidad', { visibilidad: 'VISIBLE' });
    s.fijar(7, true).subscribe();
    esperar('PATCH', '/foro/temas/7/fijar', { valor: true });
    s.cerrar(7, false).subscribe();
    esperar('PATCH', '/foro/temas/7/cerrar', { valor: false });
  });

  it('ModeracionService', () => {
    const s = TestBed.inject(ModeracionService);
    s.normas().subscribe();
    esperar('GET', '/moderacion/normas');
    s.normas(true).subscribe();
    esperar('GET', '/moderacion/normas?incluirInactivas=true');
    const norma = { codigo: 'N-9', titulo: 'Spam', descripcion: 'D', sancionSugerida: 'ADVERTENCIA' as const, activa: true };
    s.crearNorma(norma).subscribe();
    esperar('POST', '/moderacion/normas', norma);
    s.actualizarNorma(1, norma).subscribe();
    esperar('PUT', '/moderacion/normas/1', norma);
    const reporte = { tipoContenido: 'TEMA' as const, contenidoId: 7, normaId: 1, detalle: null };
    s.reportar(reporte).subscribe();
    esperar('POST', '/moderacion/reportes', reporte);
    s.misReportes().subscribe();
    esperar('GET', '/moderacion/reportes/mios');
    s.reportes('PENDIENTE').subscribe();
    esperar('GET', '/moderacion/reportes?estado=PENDIENTE');
    const resolucion = { accion: 'OCULTAR' as const, sancion: 'SUSPENSION' as const, dias: 3, comentario: 'ok' };
    s.resolver(4, resolucion).subscribe();
    esperar('POST', '/moderacion/reportes/4/resolver', resolucion);
    s.resumen().subscribe();
    esperar('GET', '/moderacion/resumen');
    s.misSanciones().subscribe();
    esperar('GET', '/moderacion/sanciones/mias');
    s.sanciones(9).subscribe();
    esperar('GET', '/moderacion/sanciones?usuarioId=9');
    const sancion = { usuarioId: 9, usuarioNombre: 'otro', tipo: 'ADVERTENCIA' as const, dias: null, motivo: 'm' };
    s.sancionar(sancion).subscribe();
    esperar('POST', '/moderacion/sanciones', sancion);
    s.levantar(5).subscribe();
    esperar('POST', '/moderacion/sanciones/5/levantar');
  });
});
