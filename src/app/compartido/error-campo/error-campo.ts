import { Component, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/** Mensaje de validación de un control: aparece cuando el campo fue tocado o el formulario se envió. */
@Component({
  selector: 'app-error-campo',
  template: `
    @if (mensaje(); as texto) {
      <div class="invalid-feedback d-block" role="alert">{{ texto }}</div>
    }
  `,
})
export class ErrorCampo {
  readonly control = input.required<AbstractControl | null>();
  readonly mensajes = input<Record<string, string>>({});
  readonly enviado = input(false);

  mensaje(): string | null {
    const control = this.control();
    if (!control || !control.errors || !(control.touched || control.dirty || this.enviado())) {
      return null;
    }
    const [clave, valor] = Object.entries(control.errors)[0];
    return this.mensajes()[clave] ?? mensajePorDefecto(clave, valor);
  }
}

export function mensajePorDefecto(clave: string, valor: unknown): string {
  const detalle = valor as { requiredLength?: number; min?: number; max?: number };
  switch (clave) {
    case 'required':
      return 'Este campo es obligatorio.';
    case 'email':
      return 'Ingresa un correo válido.';
    case 'minlength':
      return `Debe tener al menos ${detalle.requiredLength} caracteres.`;
    case 'maxlength':
      return `Admite hasta ${detalle.requiredLength} caracteres.`;
    case 'min':
      return `El valor mínimo es ${detalle.min}.`;
    case 'max':
      return `El valor máximo es ${detalle.max}.`;
    case 'claveSegura':
      return `La clave necesita: ${(valor as string[]).join(', ')}.`;
    case 'pattern':
      return 'El formato no es válido.';
    default:
      return 'Revisa este campo.';
  }
}
