import { FormControl, FormGroup } from '@angular/forms';

import { PATRON_TELEFONO_OPCIONAL, PATRON_USUARIO, claveSegura, coinciden, reglasClave } from './validadores';

describe('validadores', () => {
  it('acepta una clave que cumple todas las reglas de ms-usuarios', () => {
    expect(reglasClave('Cliente#2026')).toEqual([]);
    expect(claveSegura()(new FormControl('Admin#2026'))).toBeNull();
  });

  it('informa cada regla que falla', () => {
    expect(reglasClave('abc')).toEqual(['al menos 8 caracteres', 'una mayúscula', 'un número', 'un carácter especial']);
    expect(reglasClave('ABCDEFGH1!')).toEqual(['una minúscula']);
    expect(reglasClave('Clave sin 1!')).toEqual(['sin espacios']);
    expect(reglasClave('Aa1!' + 'x'.repeat(61))).toEqual(['como máximo 64 caracteres']);
  });

  it('trata letras acentuadas igual que Java (Character.isUpperCase)', () => {
    expect(reglasClave('Ñandú#2026')).toEqual([]);
  });

  it('no marca error en un campo vacío (eso lo hace required)', () => {
    expect(claveSegura()(new FormControl(''))).toBeNull();
    expect(claveSegura()(new FormControl(null))).toBeNull();
  });

  it('devuelve la lista de reglas en el error', () => {
    expect(claveSegura()(new FormControl('clave'))).toEqual({ claveSegura: jasmine.arrayContaining(['una mayúscula']) });
  });

  it('compara clave y confirmación', () => {
    const grupo = new FormGroup({ a: new FormControl('Uno#2026x'), b: new FormControl('Otro#2026') }, { validators: coinciden('a', 'b') });
    expect(grupo.hasError('noCoinciden')).toBeTrue();
    grupo.controls.b.setValue('Uno#2026x');
    expect(grupo.hasError('noCoinciden')).toBeFalse();
  });

  it('valida usuario y teléfono con los patrones del backend', () => {
    expect(PATRON_USUARIO.test('cliente.demo_1')).toBeTrue();
    expect(PATRON_USUARIO.test('ab')).toBeFalse();
    expect(PATRON_TELEFONO_OPCIONAL.test('')).toBeTrue();
    expect(PATRON_TELEFONO_OPCIONAL.test('+56912345678')).toBeTrue();
    expect(PATRON_TELEFONO_OPCIONAL.test('12-34')).toBeFalse();
  });
});
