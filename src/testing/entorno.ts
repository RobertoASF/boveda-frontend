import { EnvironmentProviders, Provider } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { CONFIGURACION } from '../app/core/configuracion';
import { erroresInterceptor } from '../app/core/interceptores/errores.interceptor';
import { tokenInterceptor } from '../app/core/interceptores/token.interceptor';
import { Rol } from '../app/core/modelos/usuario';
import { rolUsuario } from './datos';

export const GATEWAY = 'http://gateway.test';
export const API = `${GATEWAY}/api`;

export function proveedores(extra: (Provider | EnvironmentProviders)[] = []): (Provider | EnvironmentProviders)[] {
  return [
    provideHttpClient(withInterceptors([tokenInterceptor, erroresInterceptor])),
    provideHttpClientTesting(),
    provideRouter([]),
    { provide: CONFIGURACION, useValue: { apiUrl: GATEWAY } },
    ...extra,
  ];
}

export function ok<T>(datos: T) {
  return { exito: true, mensaje: null, datos, fecha: '2026-12-19T10:00:00' };
}

/** Deja una sesión válida guardada antes de crear SesionService. */
export function conSesion(rol: Rol): void {
  localStorage.setItem('boveda.sesion', JSON.stringify({ token: `token-${rol}`, expira: Date.now() + 3600000, usuario: rolUsuario(rol) }));
}

export function limpiarAlmacenamiento(): void {
  localStorage.removeItem('boveda.sesion');
  localStorage.removeItem('boveda.carrito');
  localStorage.removeItem('boveda.movimiento');
}

export function http(): HttpTestingController {
  return TestBed.inject(HttpTestingController);
}

/** Responde todas las peticiones pendientes que coinciden con método y ruta (sin query). */
export function responder(metodo: string, ruta: string, datos: unknown): void {
  http()
    .match((r) => r.method === metodo && r.url === API + ruta)
    .forEach((p) => p.flush(ok(datos)));
}

export function fallar(metodo: string, ruta: string, estado: number, mensaje: string): void {
  http()
    .match((r) => r.method === metodo && r.url === API + ruta)
    .forEach((p) => p.flush({ exito: false, mensaje, datos: null, fecha: '' }, { status: estado, statusText: 'Error' }));
}

/**
 * Ejecuta detección de cambios y efectos sin esperar a que terminen las peticiones HTTP
 * (whenStable esperaría también las peticiones pendientes del HttpTestingController).
 */
export async function estabilizar<T>(fixture: ComponentFixture<T>): Promise<void> {
  fixture.detectChanges();
  TestBed.tick();
  await new Promise((resolver) => setTimeout(resolver));
  TestBed.tick();
  fixture.detectChanges();
}

export function texto<T>(fixture: ComponentFixture<T>): string {
  return (fixture.nativeElement as HTMLElement).textContent ?? '';
}

export function boton<T>(fixture: ComponentFixture<T>, contenido: string): HTMLButtonElement {
  const encontrado = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].find((b) => b.textContent?.trim().includes(contenido));
  if (!encontrado) {
    throw new Error(`No hay botón "${contenido}"`);
  }
  return encontrado;
}

export function escribir<T>(fixture: ComponentFixture<T>, selector: string, valor: string): void {
  const campo = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement | HTMLTextAreaElement>(selector);
  if (!campo) {
    throw new Error(`No hay campo ${selector}`);
  }
  campo.value = valor;
  campo.dispatchEvent(new Event('input'));
  campo.dispatchEvent(new Event('blur'));
}

export const esperar = (ms: number) => new Promise((resolver) => setTimeout(resolver, ms));

/** Responde con lista vacía (o null en recursos por id) todo lo pendiente que no fue cancelado. */
export function vaciar(): void {
  http()
    .match(() => true)
    .filter((p) => !p.cancelled)
    .forEach((p) => p.flush(ok(p.request.method === 'GET' && !/\/\d+$/.test(p.request.url) ? [] : null)));
}

export function clic(raiz: ParentNode, selector: string, indice = 0): void {
  const elementos = raiz.querySelectorAll<HTMLElement>(selector);
  if (!elementos[indice]) {
    throw new Error(`No existe ${selector}[${indice}]`);
  }
  elementos[indice].click();
}

export function botonEn(raiz: ParentNode, contenido: string): HTMLButtonElement {
  const encontrado = [...raiz.querySelectorAll('button')].find((b) => b.textContent?.trim().startsWith(contenido));
  if (!encontrado) {
    throw new Error(`No existe botón ${contenido}`);
  }
  return encontrado;
}

export function cambiar(raiz: ParentNode, selector: string, valor: string | boolean): void {
  const campo = raiz.querySelector<HTMLInputElement | HTMLSelectElement>(selector);
  if (!campo) {
    throw new Error(`No existe ${selector}`);
  }
  if (typeof valor === 'boolean') {
    (campo as HTMLInputElement).checked = valor;
  } else {
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
  }
  campo.dispatchEvent(new Event('change'));
}

export function enviarFormulario(raiz: ParentNode): void {
  const formulario = raiz.querySelector('form');
  if (!formulario) {
    throw new Error('No hay formulario');
  }
  formulario.dispatchEvent(new Event('submit'));
}

/** Espera a que el modal termine de abrir (data-state="open"). */
export async function modalAbierto<T>(fixture: ComponentFixture<T>): Promise<HTMLElement> {
  await estabilizar(fixture);
  await esperar(60);
  await estabilizar(fixture);
  const capa = document.querySelector<HTMLElement>('.capa-modal');
  if (!capa) {
    throw new Error('No hay modal abierto');
  }
  return capa;
}
