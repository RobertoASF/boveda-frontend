import { Injectable, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { BehaviorSubject, Observable, tap } from 'rxjs';

import { LoginRespuesta, Rol, Usuario } from '../modelos/usuario';
import { ApiService } from './api.service';

export interface Sesion {
  token: string;
  expira: number;
  usuario: Usuario;
}

const CLAVE = 'boveda.sesion';

/** Observer de la sesión: los componentes se suscriben a `sesion$` o leen la señal derivada. */
@Injectable({ providedIn: 'root' })
export class SesionService {
  private readonly api = inject(ApiService);
  private readonly estado = new BehaviorSubject<Sesion | null>(this.leerGuardada());

  readonly sesion$: Observable<Sesion | null> = this.estado.asObservable();
  readonly sesion = toSignal(this.sesion$, { initialValue: this.estado.value });
  readonly usuario = computed(() => this.sesion()?.usuario ?? null);
  readonly autenticado = computed(() => this.usuario() !== null);
  readonly rol = computed<Rol | null>(() => this.usuario()?.rol ?? null);
  readonly esAdmin = computed(() => this.rol() === 'ADMIN');
  readonly modera = computed(() => this.rol() === 'ADMIN' || this.rol() === 'MODERADOR');

  get token(): string | null {
    const actual = this.estado.value;
    if (!actual) {
      return null;
    }
    if (actual.expira <= Date.now()) {
      this.cerrar();
      return null;
    }
    return actual.token;
  }

  iniciar(usuario: string, clave: string): Observable<LoginRespuesta> {
    return this.api.post<LoginRespuesta>('/auth/login', { usuario, clave }).pipe(
      tap((r) => this.guardar({ token: r.token, expira: Date.now() + r.expiraEnSegundos * 1000, usuario: r.usuario })),
    );
  }

  actualizarUsuario(usuario: Usuario): void {
    const actual = this.estado.value;
    if (actual) {
      this.guardar({ ...actual, usuario });
    }
  }

  tieneRol(...roles: Rol[]): boolean {
    const rol = this.rol();
    return rol !== null && roles.includes(rol);
  }

  cerrar(): void {
    localStorage.removeItem(CLAVE);
    this.estado.next(null);
  }

  private guardar(sesion: Sesion): void {
    localStorage.setItem(CLAVE, JSON.stringify(sesion));
    this.estado.next(sesion);
  }

  private leerGuardada(): Sesion | null {
    try {
      const guardada = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as Sesion | null;
      return guardada && guardada.expira > Date.now() ? guardada : null;
    } catch {
      return null;
    }
  }
}
