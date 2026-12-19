/** Formato común de respuesta de todos los microservicios. */
export interface RespuestaApi<T> {
  exito: boolean;
  mensaje: string | null;
  datos: T;
  fecha: string;
}
