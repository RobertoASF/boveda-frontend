export type Rol = 'CLIENTE' | 'MODERADOR' | 'ADMIN';

export const ROLES: Rol[] = ['CLIENTE', 'MODERADOR', 'ADMIN'];

export interface Usuario {
  id: number;
  nombreUsuario: string;
  correo: string;
  nombre: string;
  apellido: string;
  telefono: string | null;
  direccion: string | null;
  rol: Rol;
  activo: boolean;
  fechaRegistro: string;
}

export interface LoginRespuesta {
  token: string;
  expiraEnSegundos: number;
  usuario: Usuario;
}

export interface Registro {
  nombreUsuario: string;
  correo: string;
  clave: string;
  nombre: string;
  apellido: string;
  telefono: string | null;
  direccion: string | null;
}

export interface Perfil {
  correo: string;
  nombre: string;
  apellido: string;
  telefono: string | null;
  direccion: string | null;
}

export interface CodigoRecuperacion {
  codigo: string;
  expira: string;
}

export interface UsuarioCrear extends Registro {
  rol: Rol;
}

export interface UsuarioActualizar extends Perfil {
  rol: Rol;
  activo: boolean;
}
