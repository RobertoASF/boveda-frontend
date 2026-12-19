import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { AvisosService } from '../servicios/avisos.service';
import { SesionService } from '../servicios/sesion.service';

/** Permite a un componente manejar el error por su cuenta (por ejemplo, mostrarlo junto al formulario). */
export const SIN_AVISO_DE_ERROR = new HttpContextToken<boolean>(() => false);

/** Muestra el `mensaje` del backend y cierra la sesión cuando el token deja de ser válido. */
export const erroresInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const avisos = inject(AvisosService);
  const sesion = inject(SesionService);
  const router = inject(Router);
  return siguiente(peticion).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse) {
        if (error.status === 401 && sesion.autenticado()) {
          sesion.cerrar();
          router.navigate(['/cuenta/ingresar'], { queryParams: { volver: router.url } });
        }
        if (!peticion.context.get(SIN_AVISO_DE_ERROR)) {
          avisos.error(mensajeDeError(error));
        }
      }
      return throwError(() => error);
    }),
  );
};

export function mensajeDeError(error: HttpErrorResponse): string {
  if (error.status === 0) {
    return 'No hay conexión con el servidor. Revisa tu red e intenta de nuevo.';
  }
  const mensaje = (error.error as { mensaje?: string } | null)?.mensaje;
  const datos = (error.error as { datos?: Record<string, string> } | null)?.datos;
  if (error.status === 400 && datos && typeof datos === 'object' && Object.keys(datos).length) {
    return `${mensaje ?? 'Revisa los datos'}: ${Object.values(datos).join('. ')}`;
  }
  return mensaje ?? 'Ocurrió un error inesperado. Intenta de nuevo.';
}
