export type TipoProducto = 'CARTA' | 'SOBRE' | 'MAZO' | 'DISPLAY' | 'ACCESORIO';
export type Rareza = 'COMUN' | 'RARA' | 'ULTRA_RARA' | 'MITICA' | 'PROMOCIONAL';
export type OrdenCatalogo = 'RELEVANCIA' | 'NOMBRE' | 'PRECIO_ASC' | 'PRECIO_DESC' | 'RECIENTES';

export const TIPOS: { valor: TipoProducto; nombre: string }[] = [
  { valor: 'CARTA', nombre: 'Carta' },
  { valor: 'SOBRE', nombre: 'Sobre' },
  { valor: 'MAZO', nombre: 'Mazo' },
  { valor: 'DISPLAY', nombre: 'Display' },
  { valor: 'ACCESORIO', nombre: 'Accesorio' },
];

export const RAREZAS: { valor: Rareza; nombre: string }[] = [
  { valor: 'COMUN', nombre: 'Común' },
  { valor: 'RARA', nombre: 'Rara' },
  { valor: 'ULTRA_RARA', nombre: 'Ultra rara' },
  { valor: 'MITICA', nombre: 'Mítica' },
  { valor: 'PROMOCIONAL', nombre: 'Promocional' },
];

export const ORDENES: { valor: OrdenCatalogo; nombre: string }[] = [
  { valor: 'RELEVANCIA', nombre: 'Relevancia' },
  { valor: 'NOMBRE', nombre: 'Nombre A-Z' },
  { valor: 'PRECIO_ASC', nombre: 'Precio menor a mayor' },
  { valor: 'PRECIO_DESC', nombre: 'Precio mayor a menor' },
  { valor: 'RECIENTES', nombre: 'Más recientes' },
];

export interface Edicion {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
}

export interface Producto {
  id: number;
  sku: string;
  nombre: string;
  descripcion: string;
  edicion: Edicion;
  tipo: TipoProducto;
  rareza: Rareza;
  precio: number;
  stock: number;
  ilustracion: string;
  imagenUrl?: string | null;
  destacado: boolean;
  activo: boolean;
}

export interface ProductoGuardar {
  sku: string;
  nombre: string;
  descripcion: string;
  edicion: string;
  tipo: TipoProducto;
  rareza: Rareza;
  precio: number;
  stock: number;
  ilustracion: string;
  imagenUrl: string | null;
  destacado: boolean;
}

export interface FiltroCatalogo {
  edicion?: string | null;
  rareza?: Rareza | null;
  tipo?: TipoProducto | null;
  texto?: string | null;
  soloDisponibles?: boolean;
  orden?: OrdenCatalogo;
}
