import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  Categoria,
  CategoriaGuardar,
  Comentario,
  FiltroTemas,
  TemaDetalle,
  TemaGuardar,
  TemaResumen,
  Visibilidad,
} from '../modelos/foro';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class ForoService {
  private readonly api = inject(ApiService);

  categorias(incluirInactivas = false): Observable<Categoria[]> {
    return this.api.get<Categoria[]>('/foro/categorias', { incluirInactivas: incluirInactivas || null });
  }

  crearCategoria(datos: CategoriaGuardar): Observable<Categoria> {
    return this.api.post<Categoria>('/foro/categorias', datos);
  }

  actualizarCategoria(id: number, datos: CategoriaGuardar): Observable<Categoria> {
    return this.api.put<Categoria>(`/foro/categorias/${id}`, datos);
  }

  temas(filtro: FiltroTemas = {}): Observable<TemaResumen[]> {
    return this.api.get<TemaResumen[]>('/foro/temas', { ...filtro, incluirOcultos: filtro.incluirOcultos || null });
  }

  tema(id: number): Observable<TemaDetalle> {
    return this.api.get<TemaDetalle>(`/foro/temas/${id}`);
  }

  crearTema(datos: TemaGuardar): Observable<TemaDetalle> {
    return this.api.post<TemaDetalle>('/foro/temas', datos);
  }

  editarTema(id: number, datos: TemaGuardar): Observable<TemaDetalle> {
    return this.api.put<TemaDetalle>(`/foro/temas/${id}`, datos);
  }

  eliminarTema(id: number): Observable<void> {
    return this.api.delete<void>(`/foro/temas/${id}`);
  }

  comentar(temaId: number, contenido: string): Observable<Comentario> {
    return this.api.post<Comentario>(`/foro/temas/${temaId}/comentarios`, { contenido });
  }

  editarComentario(id: number, contenido: string): Observable<Comentario> {
    return this.api.put<Comentario>(`/foro/comentarios/${id}`, { contenido });
  }

  eliminarComentario(id: number): Observable<void> {
    return this.api.delete<void>(`/foro/comentarios/${id}`);
  }

  visibilidadTema(id: number, visibilidad: Visibilidad): Observable<TemaResumen> {
    return this.api.patch<TemaResumen>(`/foro/temas/${id}/visibilidad`, { visibilidad });
  }

  visibilidadComentario(id: number, visibilidad: Visibilidad): Observable<Comentario> {
    return this.api.patch<Comentario>(`/foro/comentarios/${id}/visibilidad`, { visibilidad });
  }

  fijar(id: number, valor: boolean): Observable<TemaResumen> {
    return this.api.patch<TemaResumen>(`/foro/temas/${id}/fijar`, { valor });
  }

  cerrar(id: number, valor: boolean): Observable<TemaResumen> {
    return this.api.patch<TemaResumen>(`/foro/temas/${id}/cerrar`, { valor });
  }
}
