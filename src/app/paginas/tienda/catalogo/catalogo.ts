import { Component, ElementRef, afterRenderEffect, computed, inject, signal, untracked, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, debounceTime, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';

import { Indicador } from '../../../compartido/indicador/indicador';
import { TarjetaProducto } from '../../../compartido/tarjeta-producto/tarjeta-producto';
import {
  Edicion,
  FiltroCatalogo,
  ORDENES,
  OrdenCatalogo,
  Producto,
  RAREZAS,
  Rareza,
  TIPOS,
  TipoProducto,
} from '../../../core/modelos/catalogo';
import { CatalogoService } from '../../../core/servicios/catalogo.service';
import { capturar, reproducir } from '../../../core/utilidades/flip';
import { VistaRapida } from '../vista-rapida/vista-rapida';

@Component({
  selector: 'app-catalogo',
  imports: [TarjetaProducto, Indicador, VistaRapida],
  host: { '(document:click)': 'ordenAbierto.set(false)' },
  template: `
    <section class="contenedor">
      <header class="encabezado-pagina">
        <p class="eyebrow">Catálogo</p>
        <h1>Tienda</h1>
        <p>Filtra por edición, rareza o tipo. El stock se actualiza con cada pedido.</p>
      </header>

      <div class="pestanas mb-4" role="tablist" aria-label="Ediciones" [appIndicador]="edicion()">
        <button type="button" role="tab" [attr.aria-selected]="edicion() === null" (click)="cambiar({ edicion: null })">Todas</button>
        @for (e of ediciones(); track e.codigo) {
          <button type="button" role="tab" [attr.aria-selected]="edicion() === e.codigo" (click)="cambiar({ edicion: e.codigo })">{{ e.nombre }}</button>
        }
        <span class="indicador"></span>
      </div>

      <div class="filtros panel p-3 mb-4">
        <div class="row g-2 align-items-end">
          <div class="col-12 col-md-4">
            <label class="form-label small" for="buscar">Buscar</label>
            <input id="buscar" type="search" class="form-control" placeholder="Nombre, SKU o descripción" [value]="texto()" (input)="texto.set($any($event.target).value)" />
          </div>
          <div class="col-6 col-md-2">
            <label class="form-label small" for="rareza">Rareza</label>
            <select id="rareza" class="form-select" [value]="rareza() ?? ''" (change)="cambiar({ rareza: $any($event.target).value || null })">
              <option value="">Todas</option>
              @for (r of rarezas; track r.valor) {
                <option [value]="r.valor">{{ r.nombre }}</option>
              }
            </select>
          </div>
          <div class="col-6 col-md-2">
            <label class="form-label small" for="tipo">Tipo</label>
            <select id="tipo" class="form-select" [value]="tipo() ?? ''" (change)="cambiar({ tipo: $any($event.target).value || null })">
              <option value="">Todos</option>
              @for (t of tipos; track t.valor) {
                <option [value]="t.valor">{{ t.nombre }}</option>
              }
            </select>
          </div>
          <div class="col-12 col-md-4 d-flex flex-wrap gap-2 justify-content-md-end align-items-center">
            <div class="form-check form-switch m-0 me-auto me-md-2">
              <input id="disponibles" class="form-check-input" type="checkbox" [checked]="soloDisponibles()" (change)="cambiar({ soloDisponibles: $any($event.target).checked })" />
              <label class="form-check-label small" for="disponibles">Solo con stock</label>
            </div>
            <div class="position-relative">
              <button type="button" class="btn btn-borde btn-sm" aria-haspopup="menu" [attr.aria-expanded]="ordenAbierto()" (click)="ordenAbierto.set(!ordenAbierto()); $event.stopPropagation()">
                Orden: {{ nombreOrden() }}
              </button>
              <div class="popover-menu" role="menu" [attr.data-state]="ordenAbierto() ? 'open' : 'closed'">
                @for (o of ordenes; track o.valor) {
                  <button type="button" role="menuitemradio" [attr.aria-checked]="orden() === o.valor" (click)="cambiar({ orden: o.valor })">{{ o.nombre }}</button>
                }
              </div>
            </div>
            <div class="btn-group" role="group" aria-label="Vista">
              <button type="button" class="btn btn-borde btn-sm" [class.active]="!lista()" [attr.aria-pressed]="!lista()" (click)="alternarVista(false)" aria-label="Vista en grilla">
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" fill="currentColor" /></svg>
              </button>
              <button type="button" class="btn btn-borde btn-sm" [class.active]="lista()" [attr.aria-pressed]="lista()" (click)="alternarVista(true)" aria-label="Vista en lista">
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v3H4zM4 10.5h16v3H4zM4 16h16v3H4z" fill="currentColor" /></svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      <p class="small texto-3 mono" aria-live="polite">{{ cargando() ? 'Cargando…' : productos().length + ' productos' }}</p>

      <div #grilla class="grilla-cartas" [class.lista]="lista()">
        @for (producto of productos(); track producto.id) {
          <div [attr.data-flip]="producto.id">
            <app-tarjeta-producto [producto]="producto" [lista]="lista()" (vistaRapida)="abrir(producto, $event)" />
          </div>
        } @empty {
          @if (!cargando()) {
            <div class="vacio" style="grid-column: 1 / -1">
              <p class="mb-3">No hay productos con esos filtros.</p>
              <button type="button" class="btn btn-borde" (click)="limpiar()">Limpiar filtros</button>
            </div>
          }
        }
      </div>
    </section>

    <app-vista-rapida [producto]="seleccionado()" [origen]="origen()" (cerrado)="seleccionado.set(null)" />
  `,
})
export class Catalogo {
  private readonly catalogo = inject(CatalogoService);
  private readonly grilla = viewChild<ElementRef<HTMLElement>>('grilla');

  readonly rarezas = RAREZAS;
  readonly tipos = TIPOS;
  readonly ordenes = ORDENES;

  readonly edicion = signal<string | null>(null);
  readonly rareza = signal<Rareza | null>(null);
  readonly tipo = signal<TipoProducto | null>(null);
  readonly orden = signal<OrdenCatalogo>('RELEVANCIA');
  readonly soloDisponibles = signal(false);
  readonly texto = signal('');
  readonly lista = signal(false);
  readonly ordenAbierto = signal(false);
  readonly cargando = signal(true);
  readonly seleccionado = signal<Producto | null>(null);
  readonly origen = signal<HTMLElement | null>(null);

  readonly nombreOrden = computed(() => ORDENES.find((o) => o.valor === this.orden())?.nombre ?? '');
  readonly ediciones = toSignal(this.catalogo.ediciones().pipe(catchError(() => of([] as Edicion[]))), { initialValue: [] });

  private readonly textoDebounce = toSignal(toObservable(this.texto).pipe(debounceTime(300), map((t) => t.trim()), distinctUntilChanged()), {
    initialValue: '',
  });

  private readonly filtro = computed<FiltroCatalogo>(() => ({
    edicion: this.edicion(),
    rareza: this.rareza(),
    tipo: this.tipo(),
    orden: this.orden(),
    soloDisponibles: this.soloDisponibles() || undefined,
    texto: this.textoDebounce() || null,
  }));

  private posiciones = new Map<string, DOMRect>();

  readonly productos = toSignal(
    toObservable(this.filtro).pipe(
      tap(() => {
        this.cargando.set(true);
        this.posiciones = capturar(this.grilla()?.nativeElement);
      }),
      switchMap((filtro) => this.catalogo.productos(filtro).pipe(catchError(() => of([] as Producto[])))),
      tap(() => this.cargando.set(false)),
    ),
    { initialValue: [] as Producto[] },
  );

  constructor() {
    afterRenderEffect(() => {
      this.productos();
      this.lista();
      const antes = untracked(() => this.posiciones);
      reproducir(this.grilla()?.nativeElement, antes);
      this.posiciones = new Map();
    });
  }

  cambiar(cambios: Partial<{ edicion: string | null; rareza: Rareza | null; tipo: TipoProducto | null; orden: OrdenCatalogo; soloDisponibles: boolean }>): void {
    if ('edicion' in cambios) this.edicion.set(cambios.edicion ?? null);
    if ('rareza' in cambios) this.rareza.set(cambios.rareza ?? null);
    if ('tipo' in cambios) this.tipo.set(cambios.tipo ?? null);
    if (cambios.orden) this.orden.set(cambios.orden);
    if ('soloDisponibles' in cambios) this.soloDisponibles.set(!!cambios.soloDisponibles);
    this.ordenAbierto.set(false);
  }

  alternarVista(lista: boolean): void {
    this.posiciones = capturar(this.grilla()?.nativeElement);
    this.lista.set(lista);
  }

  limpiar(): void {
    this.texto.set('');
    this.cambiar({ edicion: null, rareza: null, tipo: null, orden: 'RELEVANCIA', soloDisponibles: false });
  }

  abrir(producto: Producto, origen: HTMLElement): void {
    this.origen.set(origen);
    this.seleccionado.set(producto);
  }
}
