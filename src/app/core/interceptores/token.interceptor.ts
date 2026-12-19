import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { CONFIGURACION } from '../configuracion';
import { SesionService } from '../servicios/sesion.service';

/** Agrega el JWT solo a las peticiones dirigidas al gateway. */
export const tokenInterceptor: HttpInterceptorFn = (peticion, siguiente) => {
  const token = inject(SesionService).token;
  const gateway = inject(CONFIGURACION).apiUrl;
  if (!token || !peticion.url.startsWith(gateway)) {
    return siguiente(peticion);
  }
  return siguiente(peticion.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
