import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { norma, reporte, sancion } from '../../../testing/datos';
import { API, conSesion, estabilizar, fallar, http, limpiarAlmacenamiento, ok, proveedores, responder, texto } from '../../../testing/entorno';
import { Moderacion } from './moderacion';
import { ReportesModeracion } from './reportes';
import { ResumenModeracionPanel } from './resumen';
import { SancionesModeracion } from './sanciones';

describe('moderación', () => {
  beforeEach(() => limpiarAlmacenamiento());
  afterEach(() => limpiarAlmacenamiento());

  function preparar(rol: 'MODERADOR' | 'ADMIN' = 'MODERADOR'): void {
    conSesion(rol);
    TestBed.configureTestingModule({ providers: proveedores() });
  }

  it('cambia de pestaña con la query ?seccion', async () => {
    preparar();
    const navegar = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    const f = TestBed.createComponent(Moderacion);
    await estabilizar(f);
    expect(f.componentInstance.actual()).toBe('reportes');
    f.componentRef.setInput('seccion', 'resumen');
    await estabilizar(f);
    expect(f.nativeElement.querySelector('app-resumen-moderacion')).not.toBeNull();
    f.componentRef.setInput('seccion', 'sanciones');
    await estabilizar(f);
    expect(f.nativeElement.querySelector('app-sanciones-moderacion')).not.toBeNull();
    f.componentRef.setInput('seccion', 'otra');
    expect(f.componentInstance.actual()).toBe('reportes');
    f.componentInstance.ir('sanciones');
    expect(navegar).toHaveBeenCalledWith([], { queryParams: { seccion: 'sanciones' } });
    http()
      .match(() => true)
      .filter((p) => !p.cancelled)
      .forEach((p) => p.flush(ok([])));
  });

  it('resuelve un reporte ocultando el contenido y suspendiendo al autor', async () => {
    preparar();
    const f = TestBed.createComponent(ReportesModeracion);
    await estabilizar(f);
    http().expectOne(`${API}/moderacion/reportes?estado=PENDIENTE`).flush(ok([reporte()]));
    await estabilizar(f);
    expect(texto(f)).toContain('texto reportado');
    expect(f.componentInstance.tiposSancion().map((t) => t.valor)).not.toContain('BANEO');

    f.componentInstance.abrir(reporte({ norma: norma({ sancionSugerida: 'BANEO' }) }));
    expect(f.componentInstance.formulario.getRawValue().sancion).toBe('SUSPENSION');
    f.componentInstance.resolver();
    http().expectNone(`${API}/moderacion/reportes/4/resolver`);
    f.componentInstance.formulario.patchValue({ comentario: 'Insulto directo', dias: 3 });
    f.componentInstance.resolver();
    const post = http().expectOne(`${API}/moderacion/reportes/4/resolver`);
    expect(post.request.body).toEqual({ accion: 'OCULTAR', sancion: 'SUSPENSION', dias: 3, comentario: 'Insulto directo' });
    post.flush(ok({ reporte: reporte({ estado: 'RESUELTO' }), reportesCerrados: 2, sancion: sancion() }));
    http().expectOne(`${API}/moderacion/reportes?estado=PENDIENTE`).flush(ok([]));
    await estabilizar(f);
    expect(f.componentInstance.seleccionado()).toBeNull();
    expect(texto(f)).toContain('No hay reportes');
  });

  it('descarta un reporte sin sanción y muestra los resueltos', async () => {
    preparar('ADMIN');
    const f = TestBed.createComponent(ReportesModeracion);
    await estabilizar(f);
    http().expectOne(`${API}/moderacion/reportes?estado=PENDIENTE`).flush(ok([]));
    expect(f.componentInstance.tiposSancion().map((t) => t.valor)).toContain('BANEO');
    f.componentInstance.abrir(reporte({ norma: norma({ sancionSugerida: 'BANEO' }) }));
    expect(f.componentInstance.formulario.getRawValue().sancion).toBe('BANEO');
    f.componentInstance.formulario.patchValue({ accion: 'DESCARTAR', comentario: 'No infringe' });
    f.componentInstance.resolver();
    const post = http().expectOne(`${API}/moderacion/reportes/4/resolver`);
    expect(post.request.body.sancion).toBeNull();
    post.flush({ exito: false, mensaje: 'El reporte ya fue resuelto' }, { status: 409, statusText: 'Conflict' });
    expect(f.componentInstance.procesando()).toBeFalse();

    f.componentInstance.estado.set('RESUELTO');
    await estabilizar(f);
    http().expectOne(`${API}/moderacion/reportes?estado=RESUELTO`).flush(ok([reporte({ estado: 'RESUELTO', moderadorNombre: 'moderador', resolucion: 'Ocultado', detalle: 'ofensivo' })]));
    await estabilizar(f);
    expect(texto(f)).toContain('Ocultado');
  });

  it('levanta sanciones vigentes y filtra el historial', async () => {
    preparar();
    const f = TestBed.createComponent(SancionesModeracion);
    await estabilizar(f);
    responder('GET', '/moderacion/sanciones', [
      sancion(),
      sancion({ id: 6, tipo: 'BANEO', fin: null, dias: null }),
      sancion({ id: 7, vigente: false, activa: false, fechaLevantada: '2026-12-04T00:00:00' }),
      sancion({ id: 8, vigente: false }),
    ]);
    await estabilizar(f);
    expect(f.componentInstance.filtradas().length).toBe(2);
    expect(f.nativeElement.querySelectorAll('button').length).toBe(1);
    f.componentInstance.soloVigentes.set(false);
    await estabilizar(f);
    expect(texto(f)).toContain('Levantada');
    expect(texto(f)).toContain('Cumplida');
    expect(texto(f)).toContain('permanente');
    f.componentInstance.levantar(sancion());
    http().expectOne(`${API}/moderacion/sanciones/5/levantar`).flush(ok(sancion({ vigente: false })));
    responder('GET', '/moderacion/sanciones', []);
    await estabilizar(f);
    expect(texto(f)).toContain('No hay sanciones');
    f.componentInstance.levantar(sancion());
    fallar('POST', '/moderacion/sanciones/5/levantar', 403, 'Solo un administrador');
  });

  it('el resumen muestra métricas y barras por norma', async () => {
    preparar();
    const f = TestBed.createComponent(ResumenModeracionPanel);
    await estabilizar(f);
    responder('GET', '/moderacion/resumen', {
      reportesPendientes: 3,
      reportesResueltos: 5,
      reportesDescartados: 1,
      sancionesVigentes: { ADVERTENCIA: 1, SUSPENSION: 2 },
      reportesPorNorma: [{ codigo: 'N-01', cantidad: 4 }, { codigo: 'N-02', cantidad: 2 }],
    });
    await estabilizar(f);
    expect(f.componentInstance.maximo()).toBe(4);
    expect(texto(f)).toContain('Reportes pendientes');
    expect(texto(f)).toContain('N-02');
  });
});
