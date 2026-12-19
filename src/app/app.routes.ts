import { Routes } from '@angular/router';

import { invitadoGuard, rolGuard, sesionGuard } from './core/guards/rol.guard';

export const routes: Routes = [
  { path: '', title: 'Bóveda Mítica', loadComponent: () => import('./paginas/tienda/inicio/inicio').then((m) => m.Inicio) },
  {
    path: 'tienda',
    children: [
      { path: '', title: 'Tienda | Bóveda Mítica', loadComponent: () => import('./paginas/tienda/catalogo/catalogo').then((m) => m.Catalogo) },
      {
        path: 'checkout',
        title: 'Pago | Bóveda Mítica',
        canActivate: [sesionGuard],
        loadComponent: () => import('./paginas/tienda/checkout/checkout').then((m) => m.Checkout),
      },
      { path: ':id', title: 'Producto | Bóveda Mítica', loadComponent: () => import('./paginas/tienda/detalle/detalle').then((m) => m.Detalle) },
    ],
  },
  {
    path: 'pedidos',
    canActivate: [sesionGuard],
    children: [
      { path: '', title: 'Mis pedidos | Bóveda Mítica', loadComponent: () => import('./paginas/tienda/mis-pedidos/mis-pedidos').then((m) => m.MisPedidos) },
      { path: ':id', title: 'Pedido | Bóveda Mítica', loadComponent: () => import('./paginas/tienda/pedido/pedido').then((m) => m.PedidoDetalle) },
    ],
  },
  {
    path: 'cuenta',
    children: [
      {
        path: 'ingresar',
        title: 'Ingresar | Bóveda Mítica',
        canActivate: [invitadoGuard],
        loadComponent: () => import('./paginas/cuenta/ingresar/ingresar').then((m) => m.Ingresar),
      },
      {
        path: 'registro',
        title: 'Crear cuenta | Bóveda Mítica',
        canActivate: [invitadoGuard],
        loadComponent: () => import('./paginas/cuenta/registro/registro').then((m) => m.Registro),
      },
      { path: 'recuperar', title: 'Recuperar clave | Bóveda Mítica', loadComponent: () => import('./paginas/cuenta/recuperar/recuperar').then((m) => m.Recuperar) },
      {
        path: 'perfil',
        title: 'Mi perfil | Bóveda Mítica',
        canActivate: [sesionGuard],
        loadComponent: () => import('./paginas/cuenta/perfil/perfil').then((m) => m.PerfilPagina),
      },
      { path: '', pathMatch: 'full', redirectTo: 'perfil' },
    ],
  },
  {
    path: 'foro',
    children: [
      { path: '', title: 'Foro | Bóveda Mítica', loadComponent: () => import('./paginas/foro/temas/temas').then((m) => m.Temas) },
      {
        path: 'nuevo',
        title: 'Nuevo tema | Bóveda Mítica',
        canActivate: [sesionGuard],
        loadComponent: () => import('./paginas/foro/editor-tema/editor-tema').then((m) => m.EditorTema),
      },
      { path: 'temas/:id', title: 'Tema | Bóveda Mítica', loadComponent: () => import('./paginas/foro/tema/tema').then((m) => m.Tema) },
      {
        path: 'temas/:id/editar',
        title: 'Editar tema | Bóveda Mítica',
        canActivate: [sesionGuard],
        loadComponent: () => import('./paginas/foro/editor-tema/editor-tema').then((m) => m.EditorTema),
      },
    ],
  },
  {
    path: 'moderacion',
    title: 'Moderación | Bóveda Mítica',
    canActivate: [rolGuard('MODERADOR', 'ADMIN')],
    loadComponent: () => import('./paginas/moderacion/moderacion').then((m) => m.Moderacion),
  },
  {
    path: 'admin',
    title: 'Administración | Bóveda Mítica',
    canActivate: [rolGuard('ADMIN')],
    loadComponent: () => import('./paginas/admin/admin').then((m) => m.Admin),
  },
  { path: '**', title: 'Página no encontrada | Bóveda Mítica', loadComponent: () => import('./paginas/no-encontrada').then((m) => m.NoEncontrada) },
];
