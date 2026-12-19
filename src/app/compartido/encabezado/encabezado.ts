import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter, map } from 'rxjs';

import { CarritoService } from '../../core/servicios/carrito.service';
import { InterfazService } from '../../core/servicios/interfaz.service';
import { SesionService } from '../../core/servicios/sesion.service';
import { EtiquetaPipe } from '../../core/utilidades/formato';
import { Indicador } from '../indicador/indicador';

interface Enlace {
  ruta: string;
  texto: string;
  exacto?: boolean;
}

@Component({
  selector: 'app-encabezado',
  imports: [RouterLink, RouterLinkActive, Indicador, EtiquetaPipe],
  host: { '(document:click)': 'cerrarMenus($event)' },
  template: `
    <header class="encabezado">
      <div class="contenedor d-flex align-items-center gap-3 h-100">
        <a routerLink="/" class="marca" aria-label="Bóveda Mítica, inicio">
          <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M16 2l12 6v9c0 7-5 11-12 13C9 28 4 24 4 17V8z" class="marca-escudo" />
            <path d="M11 16l4 4 7-8" class="marca-trazo" />
          </svg>
          <span>Bóveda Mítica</span>
        </a>

        <nav class="nav-escritorio d-none d-lg-flex" aria-label="Principal" [appIndicador]="url()">
          @for (enlace of enlaces(); track enlace.ruta) {
            <a [routerLink]="enlace.ruta" routerLinkActive="activo" [routerLinkActiveOptions]="{ exact: !!enlace.exacto }">{{ enlace.texto }}</a>
          }
          <span class="indicador"></span>
        </nav>

        <div class="ms-auto d-flex align-items-center gap-2">
          <button type="button" class="btn btn-fantasma btn-sm d-none d-md-inline-flex atajo" (click)="interfaz.paletaAbierta.set(true)" aria-label="Abrir búsqueda rápida">
            Buscar <kbd>Ctrl K</kbd>
          </button>
          <button type="button" class="btn btn-borde btn-sm boton-carrito" (click)="interfaz.abrirCarrito()" [attr.aria-label]="'Carrito, ' + carrito.unidades() + ' productos'">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.4 11h11l2-8H6.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" /><circle cx="9" cy="19" r="1.5" fill="currentColor" /><circle cx="17" cy="19" r="1.5" fill="currentColor" /></svg>
            <span #badge class="badge-carrito mono">{{ carrito.unidades() }}</span>
          </button>

          @if (sesion.usuario(); as usuario) {
            <div class="position-relative">
              <button type="button" class="btn btn-fantasma btn-sm" (click)="menuUsuario.set(!menuUsuario()); $event.stopPropagation()" aria-haspopup="menu" [attr.aria-expanded]="menuUsuario()">
                <span class="avatar mono" aria-hidden="true">{{ usuario.nombreUsuario.charAt(0).toUpperCase() }}</span>
                <span class="d-none d-sm-inline">{{ usuario.nombreUsuario }}</span>
              </button>
              <div class="popover-menu" role="menu" [attr.data-state]="menuUsuario() ? 'open' : 'closed'">
                <p class="small texto-3 px-3 pt-2 mb-1">{{ usuario.rol | etiqueta }}</p>
                <button type="button" role="menuitem" (click)="ir('/cuenta/perfil')">Mi perfil</button>
                <button type="button" role="menuitem" (click)="ir('/pedidos')">Mis pedidos</button>
                <button type="button" role="menuitem" (click)="salir()">Cerrar sesión</button>
              </div>
            </div>
          } @else {
            <a routerLink="/cuenta/ingresar" class="btn btn-acento btn-sm">Ingresar</a>
          }

          <button type="button" class="btn btn-fantasma btn-sm d-lg-none" (click)="menuMovil.set(!menuMovil())" [attr.aria-expanded]="menuMovil()" aria-controls="menu-movil" aria-label="Menú">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2" stroke-linecap="round" /></svg>
          </button>
        </div>
      </div>
      <nav id="menu-movil" class="acordeon d-lg-none" [class.abierto]="menuMovil()" aria-label="Principal móvil">
        <div>
          <div class="contenedor menu-movil" [class.visible]="menuMovil()">
            @for (enlace of enlaces(); track enlace.ruta; let i = $index) {
              <a [routerLink]="enlace.ruta" routerLinkActive="activo" [routerLinkActiveOptions]="{ exact: !!enlace.exacto }" [style.--i]="i" (click)="menuMovil.set(false)">{{ enlace.texto }}</a>
            }
          </div>
        </div>
      </nav>
    </header>
  `,
  styles: `
    .encabezado {
      position: sticky;
      top: 0;
      z-index: 1030;
      height: auto;
      background: color-mix(in srgb, var(--canvas) 86%, transparent);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--border-subtle);
    }
    .encabezado > .contenedor { height: var(--header-h); }
    .marca { display: inline-flex; align-items: center; gap: 0.5rem; color: var(--ink-1); font-family: var(--font-display); font-weight: 800; letter-spacing: var(--tracking-display); font-size: var(--text-lg); white-space: nowrap; }
    .marca-escudo { fill: var(--accent-soft); stroke: var(--accent); stroke-width: 1.6; }
    .marca-trazo { fill: none; stroke: var(--accent); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
    .nav-escritorio { position: relative; gap: 0.25rem; margin-left: 1.5rem; }
    .nav-escritorio a { position: relative; padding: 0.5rem 0.75rem; color: var(--ink-2); font-weight: 500; transition: color var(--dur-fast) var(--ease-out-expo); }
    .nav-escritorio a:hover, .nav-escritorio a.activo { color: var(--ink-1); }
    .nav-escritorio .indicador { bottom: -12px; }
    .atajo kbd { margin-left: 0.4rem; background: var(--surface-2); color: var(--ink-3); border: 1px solid var(--border-subtle); font-family: var(--font-mono); font-size: var(--text-xs); }
    .boton-carrito { display: inline-flex; align-items: center; gap: 0.4rem; }
    .badge-carrito { display: inline-block; min-width: 1.4rem; padding: 0 0.3rem; border-radius: var(--radius-btn); background: var(--accent); color: var(--ink-on-accent); font-size: var(--text-xs); font-weight: 600; }
    .avatar { display: inline-grid; place-items: center; width: 26px; height: 26px; margin-right: 0.35rem; border-radius: var(--radius-btn); background: var(--surface-3); color: var(--accent); font-size: var(--text-xs); }
    @media (max-width: 420px) {
      .marca span { display: none; }
    }
    .menu-movil { display: grid; gap: 0.25rem; padding-block: 0.75rem; }
    .menu-movil a { padding: 0.6rem 0.25rem; color: var(--ink-2); border-bottom: 1px solid var(--border-subtle); opacity: 0; transform: translateX(-12px); transition: opacity var(--dur-base) var(--ease-out-expo), transform var(--dur-base) var(--ease-out-expo); transition-delay: calc(var(--i) * var(--stagger)); }
    .menu-movil.visible a { opacity: 1; transform: none; }
    .menu-movil a.activo { color: var(--accent); }
  `,
})
export class Encabezado {
  readonly sesion = inject(SesionService);
  readonly carrito = inject(CarritoService);
  readonly interfaz = inject(InterfazService);
  private readonly router = inject(Router);
  private readonly badge = viewChild<ElementRef<HTMLElement>>('badge');

  readonly menuUsuario = signal(false);
  readonly menuMovil = signal(false);
  readonly url = toSignal(
    this.router.events.pipe(
      filter((e) => e instanceof NavigationEnd),
      map((e) => (e as NavigationEnd).urlAfterRedirects),
    ),
    { initialValue: '' },
  );

  readonly enlaces = computed<Enlace[]>(() => {
    const lista: Enlace[] = [
      { ruta: '/', texto: 'Inicio', exacto: true },
      { ruta: '/tienda', texto: 'Tienda' },
      { ruta: '/foro', texto: 'Foro' },
    ];
    if (this.sesion.autenticado()) {
      lista.push({ ruta: '/pedidos', texto: 'Mis pedidos' });
    }
    if (this.sesion.modera()) {
      lista.push({ ruta: '/moderacion', texto: 'Moderación' });
    }
    if (this.sesion.esAdmin()) {
      lista.push({ ruta: '/admin', texto: 'Administración' });
    }
    return lista;
  });

  constructor() {
    effect(() => {
      if (this.interfaz.rebotarCarrito() === 0) {
        return;
      }
      const badge = this.badge()?.nativeElement;
      if (badge) {
        badge.classList.remove('rebota');
        void badge.offsetWidth;
        badge.classList.add('rebota');
      }
    });
  }

  cerrarMenus(evento: Event): void {
    if (!(evento.target as HTMLElement).closest('.popover-menu')) {
      this.menuUsuario.set(false);
    }
  }

  ir(ruta: string): void {
    this.menuUsuario.set(false);
    this.router.navigateByUrl(ruta);
  }

  salir(): void {
    this.menuUsuario.set(false);
    this.sesion.cerrar();
    this.router.navigateByUrl('/');
  }
}
