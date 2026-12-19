import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { CONFIGURACION } from '../configuracion';
import { RespuestaApi } from '../modelos/api';

type Parametros = Record<string, string | number | boolean | null | undefined>;

/** Cliente común: antepone la URL del gateway y entrega solo `datos` de la respuesta. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly base = `${inject(CONFIGURACION).apiUrl}/api`;

  get<T>(ruta: string, parametros?: Parametros): Observable<T> {
    return this.http
      .get<RespuestaApi<T>>(this.base + ruta, { params: this.parametros(parametros) })
      .pipe(map((r) => r.datos));
  }

  post<T>(ruta: string, cuerpo: unknown = {}): Observable<T> {
    return this.http.post<RespuestaApi<T>>(this.base + ruta, cuerpo).pipe(map((r) => r.datos));
  }

  put<T>(ruta: string, cuerpo: unknown): Observable<T> {
    return this.http.put<RespuestaApi<T>>(this.base + ruta, cuerpo).pipe(map((r) => r.datos));
  }

  patch<T>(ruta: string, cuerpo: unknown = {}): Observable<T> {
    return this.http.patch<RespuestaApi<T>>(this.base + ruta, cuerpo).pipe(map((r) => r.datos));
  }

  delete<T>(ruta: string): Observable<T> {
    return this.http.delete<RespuestaApi<T>>(this.base + ruta).pipe(map((r) => r.datos));
  }

  private parametros(valores?: Parametros): HttpParams {
    let params = new HttpParams();
    Object.entries(valores ?? {}).forEach(([clave, valor]) => {
      if (valor !== null && valor !== undefined && valor !== '') {
        params = params.set(clave, String(valor));
      }
    });
    return params;
  }
}
