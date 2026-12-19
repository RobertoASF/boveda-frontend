import { Component, computed, inject, input } from '@angular/core';
import { Router } from '@angular/router';

import { Pestana, Pestanas } from '../../compartido/pestanas/pestanas';
import { CategoriasAdmin } from './categorias';
import { NormasAdmin } from './normas';
import { PedidosAdmin } from './pedidos';
import { ProductosAdmin } from './productos';
import { UsuariosAdmin } from './usuarios';

@Component({
  selector: 'app-admin',
  imports: [Pestanas, ProductosAdmin, PedidosAdmin, UsuariosAdmin, CategoriasAdmin, NormasAdmin],
  template: `
    <section class="contenedor">
      <header class="encabezado-pagina">
        <p class="eyebrow">Panel</p>
        <h1>Administración</h1>
        <p>Catálogo, pedidos, cuentas y configuración de la comunidad.</p>
      </header>
      <app-pestanas class="d-block mb-4" etiqueta="Administración" [pestanas]="pestanas" [activa]="actual()" (cambio)="ir($event)" />
      <div role="tabpanel" [attr.aria-labelledby]="'tab-' + actual()" class="paso-adelante">
        @switch (actual()) {
          @case ('pedidos') { <app-pedidos-admin /> }
          @case ('usuarios') { <app-usuarios-admin /> }
          @case ('categorias') { <app-categorias-admin /> }
          @case ('normas') { <app-normas-admin /> }
          @default { <app-productos-admin /> }
        }
      </div>
    </section>
  `,
})
export class Admin {
  readonly seccion = input<string | undefined>(undefined);
  private readonly router = inject(Router);
  readonly pestanas: Pestana[] = [
    { clave: 'productos', texto: 'Productos' },
    { clave: 'pedidos', texto: 'Pedidos' },
    { clave: 'usuarios', texto: 'Usuarios' },
    { clave: 'categorias', texto: 'Categorías del foro' },
    { clave: 'normas', texto: 'Normas' },
  ];
  readonly actual = computed(() => (this.pestanas.some((p) => p.clave === this.seccion()) ? this.seccion()! : 'productos'));

  ir(seccion: string): void {
    this.router.navigate([], { queryParams: { seccion } });
  }
}
