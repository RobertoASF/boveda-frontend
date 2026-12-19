import { EtiquetaPipe, FechaPipe, PesosPipe, fecha, pesos } from './formato';

describe('formato', () => {
  it('formatea pesos chilenos sin decimales', () => {
    expect(pesos(12990).replace(/\s/g, ' ')).toContain('12.990');
    expect(new PesosPipe().transform(null)).toContain('0');
  });

  it('formatea fechas y tolera valores vacíos o inválidos', () => {
    expect(fecha('2026-12-01T12:00:00')).toContain('2026');
    expect(fecha('2026-12-01T12:00:00', true)).toContain('2026');
    expect(fecha(null)).toBe('');
    expect(fecha('no-es-fecha')).toBe('');
    expect(new FechaPipe().transform(undefined)).toBe('');
  });

  it('traduce los enums del backend', () => {
    const pipe = new EtiquetaPipe();
    expect(pipe.transform('ULTRA_RARA')).toBe('Ultra rara');
    expect(pipe.transform('SUSPENSION')).toBe('Suspensión');
    expect(pipe.transform('DESCONOCIDO')).toBe('DESCONOCIDO');
    expect(pipe.transform(null)).toBe('');
  });
});
