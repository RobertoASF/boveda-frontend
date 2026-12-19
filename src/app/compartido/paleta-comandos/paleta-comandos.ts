import { Component, ElementRef, computed, effect, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';

import { Producto } from '../../core/modelos/catalogo';
import { CatalogoService } from '../../core/servicios/catalogo.service';
import { InterfazService } from '../../core/servicios/interfaz.service';
import { SesionService } from '../../core/servicios/sesion.service';
import { CicloCapa } from '../estado-capa';

interface Comando {
  texto: string;
  detalle: string;
  ruta: string;
}

/** Búsqueda rápida con "/" o Ctrl+K, navegable con flechas. */
@Component({
  selector: 'app-paleta-comandos',
  host: { '(document:keydown)': 'atajo($event)' },
  template: `
    @if (ciclo.visible) {
      <div class="capa-modal paleta" [attr.data-state]="ciclo.estado()">
        <div class="fondo" (click)="cerrar()"></div>
        <div class="dialogo" role="dialog" aria-modal="true" aria-label="Búsqueda rápida">
          <input
            #buscador
            class="form-control form-control-lg buscador"
            placeholder="Busca productos o secciones"
            [value]="consulta()"
            (input)="consulta.set($any($event.target).value); activo.set(0)"
            (keydown)="navegar($event)"
            role="combobox"
            aria-controls="resultados-paleta"
            aria-expanded="true"
            [attr.aria-activedescendant]="'cmd-' + activo()"
          />
          <ul id="resultados-paleta" class="resultados" role="listbox">
            <span class="cmd-highlight" [style.transform]="'translateY(' + activo() * 100 + '%)'" aria-hidden="true"></span>
            @for (comando of resultados(); track comando.ruta; let i = $index) {
              <li [id]="'cmd-' + i" role="option" [attr.aria-selected]="i === activo()" (mouseenter)="activo.set(i)" (click)="elegir(comando)">
                <span>{{ comando.texto }}</span>
                <span class="texto-3 small mono">{{ comando.detalle }}</span>
              </li>
            } @empty {
              <li class="texto-3">Sin resultados para "{{ consulta() }}".</li>
            }
          </ul>
        </div>
      </div>
    }
  `,
  styles: `
    .paleta { place-items: start center; padding-top: 12vh; }
    .paleta .dialogo { width: min(560px, 100%); padding: 0.75rem; }
    .buscador { background: var(--surface-2); }
    .resultados { position: relative; list-style: none; margin: 0.5rem 0 0; padding: 0; }
    .resultados li { position: relative; z-index: 1; display: flex; justify-content: space-between; gap: 1rem; height: 44px; align-items: center; padding-inline: 0.85rem; cursor: pointer; }
    .cmd-highlight { position: absolute; left: 0; right: 0; top: 0; height: 44px; border-radius: var(--radius-btn); background: var(--surface-3); transition: transform var(--dur-fast) var(--ease-out-expo); }
  `,
})
export class PaletaComandos {
  private readonly interfaz = inject(InterfazService);
  private readonly sesion = inject(SesionService);
  private readonly router = inject(Router);
  private readonly catalogo = inject(CatalogoService);
  private readonly buscador = viewChild<ElementRef<HTMLInputElement>>('buscador');

  readonly ciclo = new CicloCapa();
  readonly consulta = signal('');
  readonly activo = signal(0);
  private readonly productos = signal<Producto[]>([]);

  private readonly secciones = computed<Comando[]>(() => {
    const lista: Comando[] = [
      { texto: 'Tienda', detalle: 'Catálogo', ruta: '/tienda' },
      { texto: 'Foro', detalle: 'Comunidad', ruta: '/foro' },
      { texto: 'Carrito y pago', detalle: 'Checkout', ruta: '/tienda/checkout' },
    ];
    if (this.sesion.autenticado()) {
      lista.push({ texto: 'Mis pedidos', detalle: 'Cuenta', ruta: '/pedidos' }, { texto: 'Mi perfil', detalle: 'Cuenta', ruta: '/cuenta/perfil' });
    } else {
      lista.push({ texto: 'Ingresar', detalle: 'Cuenta', ruta: '/cuenta/ingresar' }, { texto: 'Crear cuenta', detalle: 'Cuenta', ruta: '/cuenta/registro' });
    }
    if (this.sesion.modera()) {
      lista.push({ texto: 'Moderación', detalle: 'Reportes', ruta: '/moderacion' });
    }
    if (this.sesion.esAdmin()) {
      lista.push({ texto: 'Administración', detalle: 'Panel', ruta: '/admin' });
    }
    return lista;
  });

  readonly resultados = computed(() => {
    const texto = this.consulta().trim().toLowerCase();
    const productos = this.productos().map((p) => ({ texto: p.nombre, detalle: p.sku, ruta: `/tienda/${p.id}` }));
    const todos = [...this.secciones(), ...productos];
    return (texto ? todos.filter((c) => c.texto.toLowerCase().includes(texto) || c.detalle.toLowerCase().includes(texto)) : todos).slice(0, 8);
  });

  constructor() {
    effect(() => {
      if (this.interfaz.paletaAbierta()) {
        this.ciclo.abrir();
        if (!this.productos().length) {
          this.catalogo.productos().subscribe({ next: (p) => this.productos.set(p), error: () => undefined });
        }
        requestAnimationFrame(() => this.buscador()?.nativeElement.focus());
      } else {
        this.ciclo.cerrar();
      }
    });
  }

  atajo(evento: KeyboardEvent): void {
    const objetivo = evento.target as HTMLElement | null;
    const escribiendo = !!objetivo && ['INPUT', 'TEXTAREA', 'SELECT'].includes(objetivo.tagName);
    if ((evento.key === 'k' && (evento.ctrlKey || evento.metaKey)) || (evento.key === '/' && !escribiendo)) {
      evento.preventDefault();
      this.interfaz.paletaAbierta.set(true);
    } else if (evento.key === 'Escape' && this.interfaz.paletaAbierta()) {
      this.cerrar();
    }
  }

  navegar(evento: KeyboardEvent): void {
    const total = this.resultados().length;
    if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      this.activo.set((this.activo() + 1) % Math.max(total, 1));
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      this.activo.set((this.activo() - 1 + total) % Math.max(total, 1));
    } else if (evento.key === 'Enter' && total) {
      this.elegir(this.resultados()[this.activo()]);
    }
  }

  elegir(comando: Comando): void {
    this.cerrar();
    this.router.navigateByUrl(comando.ruta);
  }

  cerrar(): void {
    this.interfaz.paletaAbierta.set(false);
    this.consulta.set('');
    this.activo.set(0);
  }
}
