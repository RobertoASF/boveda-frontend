import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-no-encontrada',
  imports: [RouterLink],
  template: `
    <section class="contenedor vacio my-5">
      <p class="eyebrow">Error 404</p>
      <h1>Esta página no está en la bóveda</h1>
      <p class="texto-2">Revisa la dirección o vuelve al catálogo.</p>
      <a routerLink="/tienda" class="btn btn-acento mt-2">Ir a la tienda</a>
    </section>
  `,
})
export class NoEncontrada {}
