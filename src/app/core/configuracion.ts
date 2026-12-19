import { InjectionToken } from '@angular/core';

export interface Configuracion {
  /** URL pública del gateway, sin barra final. */
  apiUrl: string;
}

export const URL_GATEWAY_POR_DEFECTO = 'http://localhost:8080';

export const CONFIGURACION = new InjectionToken<Configuracion>('configuracion');

/**
 * Lee config.json antes del bootstrap. En Docker ese archivo lo genera el contenedor al arrancar
 * desde la variable API_URL, así la misma imagen sirve para local y para Docker Lab.
 */
export async function cargarConfiguracion(
  leer: (url: string) => Promise<Response> = (url) => fetch(url, { cache: 'no-store' }),
): Promise<Configuracion> {
  try {
    const respuesta = await leer('config.json');
    if (!respuesta.ok) {
      return { apiUrl: URL_GATEWAY_POR_DEFECTO };
    }
    const datos = (await respuesta.json()) as Partial<Configuracion>;
    return { apiUrl: normalizarUrl(datos.apiUrl) };
  } catch {
    return { apiUrl: URL_GATEWAY_POR_DEFECTO };
  }
}

export function normalizarUrl(url: string | undefined | null): string {
  const limpia = (url ?? '').trim().replace(/\/+$/, '');
  return /^https?:\/\//.test(limpia) ? limpia : URL_GATEWAY_POR_DEFECTO;
}
