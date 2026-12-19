import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { Edicion, FiltroCatalogo, Producto, ProductoGuardar } from '../modelos/catalogo';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private readonly api = inject(ApiService);

  ediciones(): Observable<Edicion[]> {
    return this.api.get<Edicion[]>('/ediciones');
  }

  productos(filtro: FiltroCatalogo = {}): Observable<Producto[]> {
    return this.api.get<Producto[]>('/productos', { ...filtro });
  }

  destacados(): Observable<Producto[]> {
    return this.api.get<Producto[]>('/productos/destacados');
  }

  producto(id: number): Observable<Producto> {
    return this.api.get<Producto>(`/productos/${id}`);
  }

  todos(): Observable<Producto[]> {
    return this.api.get<Producto[]>('/productos/admin');
  }

  crear(datos: ProductoGuardar): Observable<Producto> {
    return this.api.post<Producto>('/productos', datos);
  }

  actualizar(id: number, datos: ProductoGuardar): Observable<Producto> {
    return this.api.put<Producto>(`/productos/${id}`, datos);
  }

  cambiarStock(id: number, stock: number): Observable<Producto> {
    return this.api.patch<Producto>(`/productos/${id}/stock`, { stock });
  }

  activar(id: number, activo: boolean): Observable<Producto> {
    return this.api.patch<Producto>(`/productos/${id}/${activo ? 'activar' : 'desactivar'}`);
  }
}
