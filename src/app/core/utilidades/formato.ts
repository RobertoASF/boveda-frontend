import { Pipe, PipeTransform } from '@angular/core';

const PESOS = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });
const FECHA = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium', timeStyle: 'short' });
const FECHA_CORTA = new Intl.DateTimeFormat('es-CL', { dateStyle: 'medium' });

export function pesos(valor: number | null | undefined): string {
  return PESOS.format(valor ?? 0);
}

export function fecha(valor: string | null | undefined, corta = false): string {
  if (!valor) {
    return '';
  }
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? '' : (corta ? FECHA_CORTA : FECHA).format(d);
}

@Pipe({ name: 'pesos' })
export class PesosPipe implements PipeTransform {
  transform(valor: number | null | undefined): string {
    return pesos(valor);
  }
}

@Pipe({ name: 'fecha' })
export class FechaPipe implements PipeTransform {
  transform(valor: string | null | undefined, corta = false): string {
    return fecha(valor, corta);
  }
}

const ETIQUETAS: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  PAGADO: 'Pagado',
  ENVIADO: 'Enviado',
  ENTREGADO: 'Entregado',
  CANCELADO: 'Cancelado',
  DESPACHO: 'Despacho a domicilio',
  RETIRO: 'Retiro en tienda',
  RESUELTO: 'Resuelto',
  DESCARTADO: 'Descartado',
  ADVERTENCIA: 'Advertencia',
  SUSPENSION: 'Suspensión',
  BANEO: 'Baneo',
  VISIBLE: 'Visible',
  OCULTO: 'Oculto',
  TEMA: 'Tema',
  COMENTARIO: 'Comentario',
  CLIENTE: 'Cliente',
  MODERADOR: 'Moderador',
  ADMIN: 'Administrador',
  COMUN: 'Común',
  RARA: 'Rara',
  ULTRA_RARA: 'Ultra rara',
  MITICA: 'Mítica',
  PROMOCIONAL: 'Promocional',
  CARTA: 'Carta',
  SOBRE: 'Sobre',
  MAZO: 'Mazo',
  DISPLAY: 'Display',
  ACCESORIO: 'Accesorio',
};

/** Traduce los enums del backend a texto para la interfaz. */
@Pipe({ name: 'etiqueta' })
export class EtiquetaPipe implements PipeTransform {
  transform(valor: string | null | undefined): string {
    return valor ? (ETIQUETAS[valor] ?? valor) : '';
  }
}
