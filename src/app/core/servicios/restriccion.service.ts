import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';

import { Sancion } from '../modelos/moderacion';
import { ModeracionService } from './moderacion.service';
import { SesionService } from './sesion.service';

/** Indica si el usuario tiene una suspensión o baneo vigente que le impide publicar en el foro. */
@Injectable({ providedIn: 'root' })
export class RestriccionService {
  private readonly moderacion = inject(ModeracionService);
  private readonly sesion = inject(SesionService);

  vigente(): Observable<Sancion | null> {
    if (!this.sesion.autenticado()) {
      return of(null);
    }
    return this.moderacion.misSanciones().pipe(
      map((lista) => lista.find((s) => s.vigente && (s.tipo === 'SUSPENSION' || s.tipo === 'BANEO')) ?? null),
      catchError(() => of(null)),
    );
  }
}
