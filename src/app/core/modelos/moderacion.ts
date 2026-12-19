import { TipoContenido } from './foro';

export type TipoSancion = 'ADVERTENCIA' | 'SUSPENSION' | 'BANEO';
export type EstadoReporte = 'PENDIENTE' | 'RESUELTO' | 'DESCARTADO';
export type AccionReporte = 'DESCARTAR' | 'OCULTAR';

export const TIPOS_SANCION: { valor: TipoSancion; nombre: string }[] = [
  { valor: 'ADVERTENCIA', nombre: 'Advertencia' },
  { valor: 'SUSPENSION', nombre: 'Suspensión' },
  { valor: 'BANEO', nombre: 'Baneo' },
];

export interface Norma {
  id: number;
  codigo: string;
  titulo: string;
  descripcion: string;
  sancionSugerida: TipoSancion;
  activa: boolean;
}

export interface NormaGuardar {
  codigo: string;
  titulo: string;
  descripcion: string;
  sancionSugerida: TipoSancion;
  activa: boolean;
}

export interface NuevoReporte {
  tipoContenido: TipoContenido;
  contenidoId: number;
  normaId: number;
  detalle: string | null;
}

export interface Reporte {
  id: number;
  tipoContenido: TipoContenido;
  contenidoId: number;
  temaId: number;
  tituloTema: string;
  extracto: string;
  autorId: number;
  autorNombre: string;
  reportanteNombre: string;
  norma: Norma;
  detalle: string | null;
  estado: EstadoReporte;
  moderadorNombre: string | null;
  resolucion: string | null;
  fechaCreacion: string;
  fechaResolucion: string | null;
}

export interface Resolucion {
  accion: AccionReporte;
  sancion: TipoSancion | null;
  dias: number | null;
  comentario: string;
}

export interface Sancion {
  id: number;
  usuarioId: number;
  usuarioNombre: string;
  tipo: TipoSancion;
  motivo: string;
  dias: number | null;
  inicio: string;
  fin: string | null;
  reporteId: number | null;
  moderadorNombre: string;
  activa: boolean;
  vigente: boolean;
  fechaLevantada: string | null;
}

export interface ResultadoResolucion {
  reporte: Reporte;
  reportesCerrados: number;
  sancion: Sancion | null;
}

export interface NuevaSancion {
  usuarioId: number;
  usuarioNombre: string;
  tipo: TipoSancion;
  dias: number | null;
  motivo: string;
}

export interface ResumenModeracion {
  reportesPendientes: number;
  reportesResueltos: number;
  reportesDescartados: number;
  sancionesVigentes: Record<TipoSancion, number>;
  reportesPorNorma: { codigo: string; cantidad: number }[];
}
