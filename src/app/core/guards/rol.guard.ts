import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { Rol } from '../modelos/usuario';
import { AvisosService } from '../servicios/avisos.service';
import { SesionService } from '../servicios/sesion.service';

/** Exige sesión. Sin sesión envía al ingreso y vuelve a la ruta pedida al terminar. */
export const sesionGuard: CanActivateFn = (_ruta, estado) => {
  if (inject(SesionService).autenticado()) {
    return true;
  }
  return inject(Router).createUrlTree(['/cuenta/ingresar'], { queryParams: { volver: estado.url } });
};

/** Exige uno de los roles indicados. */
export function rolGuard(...roles: Rol[]): CanActivateFn {
  return (ruta, estado) => {
    const sesion = inject(SesionService);
    const router = inject(Router);
    if (!sesion.autenticado()) {
      return router.createUrlTree(['/cuenta/ingresar'], { queryParams: { volver: estado.url } });
    }
    if (sesion.tieneRol(...roles)) {
      return true;
    }
    inject(AvisosService).error('Tu cuenta no tiene permisos para esa sección.');
    return router.createUrlTree(['/']);
  };
}

/** Evita mostrar ingreso o registro a quien ya inició sesión. */
export const invitadoGuard: CanActivateFn = () =>
  inject(SesionService).autenticado() ? inject(Router).createUrlTree(['/']) : true;
