import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import {
  CodigoRecuperacion,
  Perfil,
  Registro,
  Usuario,
  UsuarioActualizar,
  UsuarioCrear,
} from '../modelos/usuario';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class CuentasService {
  private readonly api = inject(ApiService);

  registrar(datos: Registro): Observable<Usuario> {
    return this.api.post<Usuario>('/auth/registro', datos);
  }

  recuperar(correo: string): Observable<CodigoRecuperacion> {
    return this.api.post<CodigoRecuperacion>('/auth/recuperar', { correo });
  }

  restablecer(correo: string, codigo: string, nuevaClave: string): Observable<void> {
    return this.api.post<void>('/auth/restablecer', { correo, codigo, nuevaClave });
  }

  perfil(): Observable<Usuario> {
    return this.api.get<Usuario>('/usuarios/me');
  }

  actualizarPerfil(datos: Perfil): Observable<Usuario> {
    return this.api.put<Usuario>('/usuarios/me', datos);
  }

  cambiarClave(claveActual: string, nuevaClave: string): Observable<void> {
    return this.api.put<void>('/usuarios/me/clave', { claveActual, nuevaClave });
  }

  listar(): Observable<Usuario[]> {
    return this.api.get<Usuario[]>('/usuarios');
  }

  crear(datos: UsuarioCrear): Observable<Usuario> {
    return this.api.post<Usuario>('/usuarios', datos);
  }

  actualizar(id: number, datos: UsuarioActualizar): Observable<Usuario> {
    return this.api.put<Usuario>(`/usuarios/${id}`, datos);
  }

  eliminar(id: number): Observable<void> {
    return this.api.delete<void>(`/usuarios/${id}`);
  }
}
