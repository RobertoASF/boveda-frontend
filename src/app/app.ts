import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { Avisos } from './compartido/avisos/avisos';
import { BarraProgreso } from './compartido/barra-progreso/barra-progreso';
import { CajonCarrito } from './compartido/cajon-carrito/cajon-carrito';
import { Encabezado } from './compartido/encabezado/encabezado';
import { PaletaComandos } from './compartido/paleta-comandos/paleta-comandos';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Encabezado, BarraProgreso, Avisos, CajonCarrito, PaletaComandos],
  template: `
    <a class="saltar" href="#contenido">Saltar al contenido</a>
    <app-barra-progreso />
    <div class="app-shell">
      <app-encabezado />
      <main id="contenido" class="vista" tabindex="-1">
        <router-outlet />
      </main>
      <footer class="pie-sitio">
        <div class="contenedor d-flex flex-wrap justify-content-between gap-2 small texto-3">
          <span>Bóveda Mítica · Tienda y comunidad de cartas coleccionables</span>
          <span class="mono">Pago simulado, sin cobros reales</span>
        </div>
      </footer>
    </div>
    <app-cajon-carrito />
    <app-paleta-comandos />
    <app-avisos />
  `,
  styles: `
    .saltar { position: absolute; left: -999px; top: 0.5rem; z-index: 3000; padding: 0.5rem 1rem; background: var(--accent); color: var(--ink-on-accent); border-radius: var(--radius-btn); }
    .saltar:focus { left: 0.5rem; }
    .vista { min-height: calc(100vh - var(--header-h) - 64px); padding-block: 2rem 4rem; outline: none; }
    .pie-sitio { padding-block: 1.5rem; border-top: 1px solid var(--border-subtle); }
  `,
})
export class App {}
