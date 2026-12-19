import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export const LARGO_MINIMO_CLAVE = 8;
export const LARGO_MAXIMO_CLAVE = 64;

/** Mismas reglas que ClaveSeguraValidator de ms-usuarios. Devuelve todas las reglas que fallan. */
export function reglasClave(clave: string): string[] {
  const errores: string[] = [];
  if (clave.length < LARGO_MINIMO_CLAVE) {
    errores.push(`al menos ${LARGO_MINIMO_CLAVE} caracteres`);
  }
  if (clave.length > LARGO_MAXIMO_CLAVE) {
    errores.push(`como máximo ${LARGO_MAXIMO_CLAVE} caracteres`);
  }
  if (!/\p{Lu}/u.test(clave)) {
    errores.push('una mayúscula');
  }
  if (!/\p{Ll}/u.test(clave)) {
    errores.push('una minúscula');
  }
  if (!/\p{Nd}/u.test(clave)) {
    errores.push('un número');
  }
  if (!/[^\p{L}\p{N}]/u.test(clave)) {
    errores.push('un carácter especial');
  }
  if (/\s/u.test(clave)) {
    errores.push('sin espacios');
  }
  return errores;
}

export function claveSegura(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor = (control.value ?? '') as string;
    if (!valor) {
      return null;
    }
    const errores = reglasClave(valor);
    return errores.length ? { claveSegura: errores } : null;
  };
}

/** Valida que dos campos del grupo coincidan (clave y confirmación). */
export function coinciden(campo: string, confirmacion: string): ValidatorFn {
  return (grupo: AbstractControl): ValidationErrors | null => {
    const a = grupo.get(campo)?.value;
    const b = grupo.get(confirmacion)?.value;
    return a && b && a !== b ? { noCoinciden: true } : null;
  };
}

export const PATRON_USUARIO = /^[a-zA-Z0-9_.]{4,30}$/;
export const PATRON_TELEFONO = /^\+?[0-9]{8,15}$/;
export const PATRON_TELEFONO_OPCIONAL = /^$|^\+?[0-9]{8,15}$/;
export const PATRON_CODIGO = /^[0-9]{6}$/;
export const PATRON_SKU = /^[A-Z0-9-]{3,30}$/;
export const PATRON_SLUG = /^[a-z0-9-]{3,60}$/;
export const PATRON_ILUSTRACION = /^[a-z0-9-]{2,40}$/;
export const PATRON_CODIGO_NORMA = /^[A-Z0-9-]{2,20}$/;
