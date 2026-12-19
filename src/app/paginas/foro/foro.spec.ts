import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { categoria, comentario, norma, producto, sancion, temaDetalle, temaResumen } from '../../../testing/datos';
import { API, boton, conSesion, estabilizar, fallar, http, limpiarAlmacenamiento, ok, proveedores, responder, texto } from '../../../testing/entorno';
import { AvisosService } from '../../core/servicios/avisos.service';
import { EditorTema } from './editor-tema/editor-tema';
import { Reportar } from './reportar/reportar';
import { Tema } from './tema/tema';
import { Temas } from './temas/temas';

describe('páginas del foro', () => {
  beforeEach(() => limpiarAlmacenamiento());
  afterEach(() => limpiarAlmacenamiento());

  function preparar(): void {
    TestBed.configureTestingModule({ providers: proveedores() });
  }

  it('Temas lista por categoría y busca por texto y autor', async () => {
    preparar();
    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const f = TestBed.createComponent(Temas);
    f.componentRef.setInput('categoria', 'primera-era');
    await estabilizar(f);
    responder('GET', '/foro/categorias', [categoria()]);
    await new Promise((r) => setTimeout(r, 350));
    await estabilizar(f);
    http().expectOne(`${API}/foro/temas?categoria=primera-era`).flush(ok([temaResumen({ fijado: true, cerrado: true, visibilidad: 'OCULTO' })]));
    await estabilizar(f);
    expect(texto(f)).toContain('Estrategias de Primera Era');
    expect(texto(f)).toContain('Fijado');
    expect(texto(f)).toContain('Ingresa para publicar');

    f.componentInstance.texto.set('dragon');
    f.componentInstance.autor.set('otro');
    await new Promise((r) => setTimeout(r, 350));
    await estabilizar(f);
    http().expectOne(`${API}/foro/temas?categoria=primera-era&texto=dragon&autor=otro`).flush(ok([]));
    await estabilizar(f);
    expect(texto(f)).toContain('No hay temas');
    f.componentInstance.elegir(null);
    expect(navegar).toHaveBeenCalledWith([], { queryParams: { categoria: null }, queryParamsHandling: 'merge' });
  });

  it('Temas muestra el aviso de restricción a un usuario suspendido', async () => {
    conSesion('CLIENTE');
    preparar();
    const f = TestBed.createComponent(Temas);
    await estabilizar(f);
    responder('GET', '/moderacion/sanciones/mias', [sancion({ usuarioId: 3 })]);
    http().match(() => true).forEach((p) => p.flush(ok([])));
    await estabilizar(f);
    expect(texto(f)).toContain('Tu cuenta no puede publicar hasta el');
    expect(f.nativeElement.querySelector('a.disabled')).not.toBeNull();
  });

  describe('Tema', () => {
    async function abrir(rol: 'CLIENTE' | 'MODERADOR', detalle = temaDetalle({ productoId: 1 })) {
      conSesion(rol);
      preparar();
      const f = TestBed.createComponent(Tema);
      f.componentRef.setInput('id', 7);
      await estabilizar(f);
      responder('GET', '/foro/temas/7', detalle);
      responder('GET', '/moderacion/sanciones/mias', []);
      await estabilizar(f);
      responder('GET', '/productos/1', producto());
      await estabilizar(f);
      return f;
    }

    it('muestra el tema, el producto ligado y publica una respuesta', async () => {
      const f = await abrir('CLIENTE');
      expect(texto(f)).toContain('Busco consejos');
      expect(texto(f)).toContain('Producto mencionado');
      expect(texto(f)).toContain('1 respuestas');
      f.componentInstance.comentar(f.componentInstance.tema()!);
      http().expectNone(`${API}/foro/temas/7/comentarios`);
      f.componentInstance.respuesta.setValue({ contenido: '  Gracias  ' });
      f.componentInstance.comentar(f.componentInstance.tema()!);
      const post = http().expectOne(`${API}/foro/temas/7/comentarios`);
      expect(post.request.body).toEqual({ contenido: 'Gracias' });
      post.flush(ok(comentario({ id: 71, contenido: 'Gracias' })));
      await estabilizar(f);
      expect(texto(f)).toContain('2 respuestas');
    });

    it('el autor edita y elimina su comentario', async () => {
      const f = await abrir('CLIENTE');
      const c = f.componentInstance.tema()!.comentarios[0];
      f.componentInstance.editando.set(c.id);
      await estabilizar(f);
      f.componentInstance.guardarComentario(c, 'x');
      expect(TestBed.inject(AvisosService).avisos()[0].texto).toContain('al menos 2');
      f.componentInstance.guardarComentario(c, 'Texto editado');
      http().expectOne(`${API}/foro/comentarios/70`).flush(ok(comentario({ contenido: 'Texto editado', fechaEdicion: '2026-12-03T00:00:00' })));
      await estabilizar(f);
      expect(texto(f)).toContain('editado');
      f.componentInstance.eliminarComentario(c);
      http().expectOne(`${API}/foro/comentarios/70`).flush(ok(null));
      await estabilizar(f);
      expect(texto(f)).toContain('0 respuestas');
    });

    it('reporta el contenido de otro usuario', async () => {
      const f = await abrir('CLIENTE', temaDetalle({ comentarios: [comentario({ autorId: 9, autorNombre: 'otro' })] }));
      boton(f, 'Reportar').click();
      expect(f.componentInstance.objetivoReporte()).toEqual({ tipo: 'TEMA', id: 7, resumen: 'Mazo de dragones' });
    });

    it('el moderador fija, cierra, oculta y elimina', async () => {
      const f = await abrir('MODERADOR');
      const t = f.componentInstance.tema()!;
      f.componentInstance.fijar(t);
      http().expectOne(`${API}/foro/temas/7/fijar`).flush(ok(temaResumen({ fijado: true })));
      f.componentInstance.cerrar(t);
      http().expectOne(`${API}/foro/temas/7/cerrar`).flush(ok(temaResumen({ cerrado: true })));
      f.componentInstance.ocultarTema(t);
      http().expectOne(`${API}/foro/temas/7/visibilidad`).flush(ok(temaResumen({ visibilidad: 'OCULTO' })));
      f.componentInstance.ocultarComentario(t.comentarios[0]);
      http().expectOne(`${API}/foro/comentarios/70/visibilidad`).flush(ok(comentario({ visibilidad: 'OCULTO' })));
      await estabilizar(f);
      expect(texto(f)).toContain('Oculto por moderación');
      expect(texto(f)).toContain('Este tema está cerrado');
      expect(f.componentInstance.tema()!.fijado).toBeTrue();

      const navegar = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
      f.componentInstance.confirmarEliminar.set(true);
      f.componentInstance.eliminarTema();
      http().expectOne((r) => r.method === 'DELETE' && r.url === `${API}/foro/temas/7`).flush(ok(null));
      expect(navegar).toHaveBeenCalledWith('/foro');
    });

    it('informa si el tema no existe', async () => {
      preparar();
      const f = TestBed.createComponent(Tema);
      f.componentRef.setInput('id', 404);
      await estabilizar(f);
      fallar('GET', '/foro/temas/404', 404, 'Tema no encontrado');
      await estabilizar(f);
      expect(texto(f)).toContain('no existe');
      f.componentInstance.eliminarTema();
    });
  });

  describe('EditorTema', () => {
    beforeEach(() => {
      conSesion('CLIENTE');
      preparar();
    });

    it('crea un tema con producto opcional y categoría desde la query', async () => {
      const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
      const f = TestBed.createComponent(EditorTema);
      f.componentRef.setInput('categoria', 'primera-era');
      f.componentRef.setInput('producto', '1');
      await estabilizar(f);
      responder('GET', '/foro/categorias', [categoria()]);
      http().expectOne(`${API}/productos?orden=NOMBRE`).flush(ok([producto()]));
      responder('GET', '/moderacion/sanciones/mias', []);
      await estabilizar(f);
      expect(f.componentInstance.formulario.getRawValue().categoriaId).toBe(2);
      expect(f.componentInstance.formulario.getRawValue().productoId).toBe(1);
      f.componentInstance.guardar();
      http().expectNone(`${API}/foro/temas`);
      f.componentInstance.formulario.patchValue({ titulo: 'Nuevo mazo', contenido: 'Comparto mi lista de cartas.' });
      f.componentInstance.guardar();
      const post = http().expectOne(`${API}/foro/temas`);
      expect(post.request.body).toEqual({ categoriaId: 2, productoId: 1, titulo: 'Nuevo mazo', contenido: 'Comparto mi lista de cartas.' });
      post.flush(ok(temaDetalle({ id: 8 })));
      expect(navegar).toHaveBeenCalledWith(['/foro/temas', 8]);
    });

    it('edita un tema existente', async () => {
      const f = TestBed.createComponent(EditorTema);
      f.componentRef.setInput('id', '7');
      await estabilizar(f);
      responder('GET', '/foro/temas/7', temaDetalle());
      http().match((r) => r.method === 'GET').forEach((p) => p.flush(ok([])));
      await estabilizar(f);
      expect(texto(f)).toContain('Editar tema');
      expect(f.componentInstance.largo()).toBeGreaterThan(10);
      f.componentInstance.guardar();
      fallar('PUT', '/foro/temas/7', 403, 'Tu cuenta no puede publicar hasta el 10-12-2026 09:00. Motivo: spam');
      expect(f.componentInstance.procesando()).toBeFalse();
    });

    it('vuelve al foro si el tema a editar no existe', async () => {
      const navegar = spyOn(TestBed.inject(Router), 'navigateByUrl').and.resolveTo(true);
      const f = TestBed.createComponent(EditorTema);
      f.componentRef.setInput('id', '99');
      await estabilizar(f);
      fallar('GET', '/foro/temas/99', 404, 'No existe');
      expect(navegar).toHaveBeenCalledWith('/foro');
    });
  });

  it('Reportar envía la norma elegida y el detalle', async () => {
    conSesion('CLIENTE');
    preparar();
    const f = TestBed.createComponent(Reportar);
    let cerrado = false;
    f.componentInstance.cerrado.subscribe(() => (cerrado = true));
    await estabilizar(f);
    responder('GET', '/moderacion/normas', [norma(), norma({ id: 2, codigo: 'N-02', titulo: 'Spam' })]);
    f.componentRef.setInput('objetivo', { tipo: 'COMENTARIO', id: 70, resumen: 'texto' });
    await estabilizar(f);
    await new Promise((r) => setTimeout(r, 50));
    await estabilizar(f);
    expect(document.body.textContent).toContain('Spam');
    f.componentInstance.enviar();
    http().expectNone(`${API}/moderacion/reportes`);
    f.componentInstance.formulario.setValue({ normaId: 2, detalle: ' insulta ' });
    f.componentInstance.enviar();
    const post = http().expectOne(`${API}/moderacion/reportes`);
    expect(post.request.body).toEqual({ tipoContenido: 'COMENTARIO', contenidoId: 70, normaId: 2, detalle: 'insulta' });
    post.flush(ok({}));
    expect(cerrado).toBeTrue();
    f.componentInstance.formulario.setValue({ normaId: 1, detalle: '' });
    f.componentInstance.enviar();
    fallar('POST', '/moderacion/reportes', 409, 'Ya reportaste este contenido');
    expect(f.componentInstance.procesando()).toBeFalse();
  });
});
