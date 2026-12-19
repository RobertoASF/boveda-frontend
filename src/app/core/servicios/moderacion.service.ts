import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  EstadoReporte,
  Norma,
  NormaGuardar,
  NuevaSancion,
  NuevoReporte,
  Reporte,
  Resolucion,
  ResultadoResolucion,
  ResumenModeracion,
  Sancion,
} from '../modelos/moderacion';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class ModeracionService {
  private readonly api = inject(ApiService);

  normas(incluirInactivas = false): Observable<Norma[]> {
    return this.api.get<Norma[]>('/moderacion/normas', { incluirInactivas: incluirInactivas || null });
  }

  crearNorma(datos: NormaGuardar): Observable<Norma> {
    return this.api.post<Norma>('/moderacion/normas', datos);
  }

  actualizarNorma(id: number, datos: NormaGuardar): Observable<Norma> {
    return this.api.put<Norma>(`/moderacion/normas/${id}`, datos);
  }

  reportar(datos: NuevoReporte): Observable<Reporte> {
    return this.api.post<Reporte>('/moderacion/reportes', datos);
  }

  misReportes(): Observable<Reporte[]> {
    return this.api.get<Reporte[]>('/moderacion/reportes/mios');
  }

  reportes(estado?: EstadoReporte | null): Observable<Reporte[]> {
    return this.api.get<Reporte[]>('/moderacion/reportes', { estado });
  }

  resolver(id: number, datos: Resolucion): Observable<ResultadoResolucion> {
    return this.api.post<ResultadoResolucion>(`/moderacion/reportes/${id}/resolver`, datos);
  }

  resumen(): Observable<ResumenModeracion> {
    return this.api.get<ResumenModeracion>('/moderacion/resumen');
  }

  misSanciones(): Observable<Sancion[]> {
    return this.api.get<Sancion[]>('/moderacion/sanciones/mias');
  }

  sanciones(usuarioId?: number | null): Observable<Sancion[]> {
    return this.api.get<Sancion[]>('/moderacion/sanciones', { usuarioId });
  }

  sancionar(datos: NuevaSancion): Observable<Sancion> {
    return this.api.post<Sancion>('/moderacion/sanciones', datos);
  }

  levantar(id: number): Observable<Sancion> {
    return this.api.post<Sancion>(`/moderacion/sanciones/${id}/levantar`);
  }
}
