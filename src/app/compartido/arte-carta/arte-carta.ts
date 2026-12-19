import { Component, computed, input, signal } from '@angular/core';

import { Rareza, TipoProducto } from '../../core/modelos/catalogo';

/** Emblemas por ilustración: cada producto del catálogo tiene un motivo propio dibujado en SVG. */
const EMBLEMAS: Record<string, string> = {
  reto: 'M315 250l60 120 130 20-95 90 25 130-120-65-120 65 25-130-95-90 130-20z',
  gotico: 'M315 210l90 120v260h-180V330zM255 590v-150l60-80 60 80v150',
  nahual: 'M200 520c40-160 90-250 115-290 25 40 75 130 115 290-60-40-170-40-230 0zM260 430a25 25 0 1 0 1 0M370 430a25 25 0 1 0 1 0',
  ragnarok: 'M315 200l40 160h-25l60 240-110-200h35l-60-200z',
  dragon: 'M180 500c60-60 120-240 260-260-40 40-40 100 0 120-60 0-100 40-120 110 60-40 120-30 150 0-120 0-200 20-290 30z',
  espada: 'M305 190h20l10 300h-40zM245 490h140v24H245zM303 514h24v70h-24z',
  helenica: 'M215 300h200l-20 30H235zM240 340h20v220h-20zM300 340h20v220h-20zM360 340h20v220h-20zM210 560h210v26H210z',
  daana: 'M315 220c70 70 70 190 0 260-70-70-70-190 0-260zM230 460c70-20 140 20 170 90-70 20-140-20-170-90zM400 460c-70-20-140 20-170 90',
  ra: 'M315 280a90 90 0 1 0 1 0M315 170v50M315 500v50M175 370h50M405 370h50M215 270l35 35M380 435l35 35M215 470l35-35M380 305l35-35',
  olimpo: 'M190 560l125-330 125 330zM250 560l65-170 65 170',
  imperio: 'M225 520l-30-200 70 80 50-130 50 130 70-80-30 200z',
  corona: 'M205 500l-20-170 80 70 50-120 50 120 80-70-20 170zM205 520h220v30H205z',
  estandarte: 'M250 200h20v400h-20zM270 220h160l-40 70 40 70H270z',
  carpeta: 'M200 260h230v300H200zM225 290h80v110h-80zM325 290h80v110h-80zM225 420h80v110h-80zM325 420h80v110h-80z',
  escudo: 'M315 220l120 40v110c0 90-60 160-120 190-60-30-120-100-120-190V260z',
};

@Component({
  selector: 'app-arte-carta',
  template: `
    @if (mostrarFoto()) {
      <div class="foto">
        <img [src]="imagen()" [alt]="nombre()" loading="lazy" decoding="async" (error)="urlFallida.set(imagen())" />
      </div>
    } @else {
    <svg
      class="arte"
      [class]="'arte rareza-arte-' + rareza()"
      viewBox="0 0 630 880"
      role="img"
      [attr.aria-label]="'Ilustración de ' + nombre()"
    >
      <defs>
        <linearGradient [attr.id]="idFondo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" class="tono-a" />
          <stop offset="1" class="tono-b" />
        </linearGradient>
        <radialGradient [attr.id]="idHalo" cx="0.5" cy="0.42" r="0.55">
          <stop offset="0" class="halo" />
          <stop offset="1" class="halo-fin" />
        </radialGradient>
      </defs>
      <rect x="0" y="0" width="630" height="880" rx="34" class="marco" />
      <rect x="26" y="26" width="578" height="828" rx="22" [attr.fill]="'url(#' + idFondo + ')'" />
      <rect x="26" y="26" width="578" height="828" rx="22" [attr.fill]="'url(#' + idHalo + ')'" />
      <g class="patron">
        @for (linea of lineas(); track $index) {
          <path [attr.d]="linea" />
        }
      </g>
      <path class="emblema" [attr.d]="emblema()" />
      <rect x="56" y="660" width="518" height="150" rx="14" class="placa" />
      <text x="315" y="724" class="nombre" text-anchor="middle">{{ nombreCorto() }}</text>
      <text x="315" y="776" class="tipo" text-anchor="middle">{{ tipo() }}</text>
    </svg>
    }
  `,
  styles: `
    :host { display: block; aspect-ratio: var(--card-ratio); }
    .arte { display: block; width: 100%; height: 100%; }
    .foto { width: 100%; height: 100%; display: grid; place-items: center; background: var(--surface-2); border-radius: var(--radius-card); overflow: hidden; }
    .foto img { width: 100%; height: 100%; object-fit: contain; }
    .marco { fill: var(--surface-3); stroke: var(--rareza-color); stroke-width: 6; }
    .tono-a { stop-color: var(--surface-2); }
    .tono-b { stop-color: var(--canvas); }
    .halo { stop-color: var(--rareza-color); stop-opacity: 0.32; }
    .halo-fin { stop-color: var(--rareza-color); stop-opacity: 0; }
    .patron path { fill: none; stroke: var(--rareza-color); stroke-opacity: 0.14; stroke-width: 2; }
    .emblema { fill: none; stroke: var(--rareza-color); stroke-width: 10; stroke-linejoin: round; stroke-linecap: round; }
    .placa { fill: var(--canvas); fill-opacity: 0.78; stroke: var(--border-strong); }
    .nombre { fill: var(--ink-1); font-family: var(--font-display); font-weight: 800; font-size: 40px; letter-spacing: -1px; }
    .tipo { fill: var(--ink-2); font-family: var(--font-mono); font-size: 24px; letter-spacing: 4px; text-transform: uppercase; }
    .rareza-arte-MITICA { --rareza-color: var(--rareza-mitica); }
    .rareza-arte-ULTRA_RARA { --rareza-color: var(--rareza-ultra); }
    .rareza-arte-RARA { --rareza-color: var(--rareza-rara); }
    .rareza-arte-PROMOCIONAL { --rareza-color: var(--rareza-promocional); }
    .rareza-arte-COMUN { --rareza-color: var(--accent); }
  `,
})
export class ArteCarta {
  private static contador = 0;

  readonly ilustracion = input('');
  readonly nombre = input('');
  readonly rareza = input<Rareza>('COMUN');
  readonly tipo = input<TipoProducto | string>('');
  /** Foto real del producto; si falta o no carga, se dibuja la ilustración SVG. */
  readonly imagen = input<string | null | undefined>(null);
  readonly urlFallida = signal<string | null | undefined>(null);
  readonly mostrarFoto = computed(() => !!this.imagen() && this.imagen() !== this.urlFallida());

  readonly idFondo = `fondo-${++ArteCarta.contador}`;
  readonly idHalo = `halo-${ArteCarta.contador}`;

  readonly emblema = computed(() => EMBLEMAS[this.ilustracion()] ?? EMBLEMAS['reto']);
  readonly nombreCorto = computed(() => {
    const nombre = this.nombre();
    return nombre.length > 22 ? `${nombre.slice(0, 21)}…` : nombre;
  });

  /** Líneas de fondo deterministas según la ilustración, para que cada carta tenga una trama propia. */
  readonly lineas = computed(() => {
    const semilla = [...this.ilustracion()].reduce((total, letra) => total + letra.charCodeAt(0), 7);
    const lineas: string[] = [];
    for (let i = 0; i < 9; i++) {
      const y = 70 + i * 65 + (semilla % 23);
      const curvaY = y + ((semilla * (i + 3)) % 90) - 45;
      lineas.push(`M26 ${y} Q315 ${curvaY} 604 ${y}`);
    }
    return lineas;
  });
}
