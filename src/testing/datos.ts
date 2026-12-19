import { Producto } from '../app/core/modelos/catalogo';
import { Categoria, Comentario, TemaDetalle, TemaResumen } from '../app/core/modelos/foro';
import { Norma, Reporte, Sancion } from '../app/core/modelos/moderacion';
import { Pedido } from '../app/core/modelos/pedido';
import { Rol, Usuario } from '../app/core/modelos/usuario';

/** Datos sintéticos para las pruebas. No corresponden a registros reales de la base de datos. */
export function usuario(cambios: Partial<Usuario> = {}): Usuario {
  return {
    id: 3,
    nombreUsuario: 'cliente',
    correo: 'cliente@boveda.test',
    nombre: 'Camila',
    apellido: 'Rojas',
    telefono: '+56911112222',
    direccion: 'Av. Siempre Viva 123',
    rol: 'CLIENTE',
    activo: true,
    fechaRegistro: '2026-11-01T10:00:00',
    ...cambios,
  };
}

export function producto(cambios: Partial<Producto> = {}): Producto {
  return {
    id: 1,
    sku: 'PE-RET-001',
    nombre: 'Reto del Destino',
    descripcion: 'Carta de prueba para los casos sintéticos.',
    edicion: { id: 1, codigo: 'PRIMERA_ERA', nombre: 'Primera Era', descripcion: 'Edición inicial' },
    tipo: 'CARTA',
    rareza: 'RARA',
    precio: 12990,
    stock: 5,
    ilustracion: 'reto',
    destacado: true,
    activo: true,
    ...cambios,
  };
}

export function pedido(cambios: Partial<Pedido> = {}): Pedido {
  return {
    id: 10,
    usuarioId: 3,
    nombreUsuario: 'cliente',
    estado: 'PENDIENTE',
    siguientesEstados: ['PAGADO', 'CANCELADO'],
    metodoEnvio: 'DESPACHO',
    destinatario: 'Camila Rojas',
    telefono: '+56911112222',
    direccion: 'Av. Siempre Viva 123',
    comuna: 'Santiago',
    region: 'Metropolitana',
    notas: null,
    subtotal: 25980,
    costoEnvio: 3990,
    total: 29970,
    codigoPago: null,
    fechaCreacion: '2026-12-01T12:00:00',
    fechaPago: null,
    detalles: [{ productoId: 1, sku: 'PE-RET-001', nombreProducto: 'Reto del Destino', precioUnitario: 12990, cantidad: 2, subtotal: 25980 }],
    historial: [{ estado: 'PENDIENTE', autor: 'cliente', comentario: null, fecha: '2026-12-01T12:00:00' }],
    ...cambios,
  };
}

export function categoria(cambios: Partial<Categoria> = {}): Categoria {
  return { id: 2, nombre: 'Primera Era', slug: 'primera-era', descripcion: 'Estrategias de Primera Era', edicionCodigo: 'PRIMERA_ERA', orden: 2, activa: true, cantidadTemas: 1, ...cambios };
}

export function temaResumen(cambios: Partial<TemaResumen> = {}): TemaResumen {
  return {
    id: 7,
    categoria: { id: 2, nombre: 'Primera Era', slug: 'primera-era' },
    titulo: 'Mazo de dragones',
    extracto: 'Busco consejos para armar...',
    autorId: 9,
    autorNombre: 'otro',
    productoId: null,
    visibilidad: 'VISIBLE',
    fijado: false,
    cerrado: false,
    cantidadComentarios: 1,
    fechaCreacion: '2026-12-02T09:00:00',
    fechaActividad: '2026-12-02T10:00:00',
    ...cambios,
  };
}

export function comentario(cambios: Partial<Comentario> = {}): Comentario {
  return { id: 70, temaId: 7, contenido: 'Usa más aliados.', autorId: 3, autorNombre: 'cliente', visibilidad: 'VISIBLE', fechaCreacion: '2026-12-02T10:00:00', fechaEdicion: null, ...cambios };
}

export function temaDetalle(cambios: Partial<TemaDetalle> = {}): TemaDetalle {
  const { extracto: _extracto, ...base } = temaResumen();
  return { ...base, contenido: 'Busco consejos para armar un mazo de dragones.', comentarios: [comentario()], ...cambios };
}

export function norma(cambios: Partial<Norma> = {}): Norma {
  return { id: 1, codigo: 'N-01', titulo: 'Respeto', descripcion: 'Sin insultos', sancionSugerida: 'SUSPENSION', activa: true, ...cambios };
}

export function reporte(cambios: Partial<Reporte> = {}): Reporte {
  return {
    id: 4,
    tipoContenido: 'COMENTARIO',
    contenidoId: 70,
    temaId: 7,
    tituloTema: 'Mazo de dragones',
    extracto: 'texto reportado',
    autorId: 9,
    autorNombre: 'otro',
    reportanteNombre: 'cliente',
    norma: norma(),
    detalle: null,
    estado: 'PENDIENTE',
    moderadorNombre: null,
    resolucion: null,
    fechaCreacion: '2026-12-03T09:00:00',
    fechaResolucion: null,
    ...cambios,
  };
}

export function sancion(cambios: Partial<Sancion> = {}): Sancion {
  return {
    id: 5,
    usuarioId: 9,
    usuarioNombre: 'otro',
    tipo: 'SUSPENSION',
    motivo: 'Insultos',
    dias: 7,
    inicio: '2026-12-03T09:00:00',
    fin: '2026-12-10T09:00:00',
    reporteId: 4,
    moderadorNombre: 'moderador',
    activa: true,
    vigente: true,
    fechaLevantada: null,
    ...cambios,
  };
}

export function rolUsuario(rol: Rol): Usuario {
  const ids: Record<Rol, number> = { ADMIN: 1, MODERADOR: 2, CLIENTE: 3 };
  return usuario({ id: ids[rol], nombreUsuario: rol.toLowerCase(), rol });
}
