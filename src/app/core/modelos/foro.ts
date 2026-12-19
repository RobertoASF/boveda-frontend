export type Visibilidad = 'VISIBLE' | 'OCULTO';
export type TipoContenido = 'TEMA' | 'COMENTARIO';

export interface CategoriaBreve {
  id: number;
  nombre: string;
  slug: string;
}

export interface Categoria extends CategoriaBreve {
  descripcion: string;
  edicionCodigo: string | null;
  orden: number;
  activa: boolean;
  cantidadTemas: number;
}

export interface CategoriaGuardar {
  nombre: string;
  slug: string;
  descripcion: string;
  edicionCodigo: string | null;
  orden: number;
  activa: boolean;
}

export interface Comentario {
  id: number;
  temaId: number;
  contenido: string;
  autorId: number;
  autorNombre: string;
  visibilidad: Visibilidad;
  fechaCreacion: string;
  fechaEdicion: string | null;
}

export interface TemaResumen {
  id: number;
  categoria: CategoriaBreve;
  titulo: string;
  extracto: string;
  autorId: number;
  autorNombre: string;
  productoId: number | null;
  visibilidad: Visibilidad;
  fijado: boolean;
  cerrado: boolean;
  cantidadComentarios: number;
  fechaCreacion: string;
  fechaActividad: string;
}

export interface TemaDetalle extends Omit<TemaResumen, 'extracto'> {
  contenido: string;
  comentarios: Comentario[];
}

export interface TemaGuardar {
  categoriaId: number;
  titulo: string;
  contenido: string;
  productoId: number | null;
}

export interface FiltroTemas {
  categoria?: string | null;
  texto?: string | null;
  autor?: string | null;
  productoId?: number | null;
  incluirOcultos?: boolean;
}
