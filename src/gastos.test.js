import { describe, expect, it } from 'vitest';
import {
  CATEGORIAS,
  calcularResumen,
  formatearCOP,
  validarGasto,
} from './gastos.js';

describe('formatearCOP', () => {
  it('muestra el cero como "$ 0" (CA-15)', () => {
    expect(formatearCOP(0)).toBe('$ 0');
  });

  it('separa los miles con punto y no usa decimales (CA-12)', () => {
    expect(formatearCOP(1250000)).toBe('$ 1.250.000');
    expect(formatearCOP(475000)).toBe('$ 475.000');
    expect(formatearCOP(25000)).toBe('$ 25.000');
  });

  it('muestra los negativos con el signo antes del símbolo (CA-08)', () => {
    expect(formatearCOP(-10000)).toBe('-$ 10.000');
  });
});

describe('calcularResumen', () => {
  it('suma los gastos y calcula lo que queda (CA-01)', () => {
    const resumen = calcularResumen(500000, [
      { monto: 25000 },
      { monto: 10000 },
    ]);

    expect(resumen.total).toBe(35000);
    expect(resumen.restante).toBe(465000);
  });

  it('deja lo que queda en negativo si se supera el presupuesto (CA-08)', () => {
    const resumen = calcularResumen(100000, [
      { monto: 50000 },
      { monto: 40000 },
      { monto: 20000 },
    ]);

    expect(resumen.total).toBe(110000);
    expect(resumen.restante).toBe(-10000);
  });
});

describe('CATEGORIAS', () => {
  it('solo incluye las categorías definidas (CA-16)', () => {
    expect(CATEGORIAS).toEqual([
      'Comida',
      'Transporte',
      'Hogar',
      'Ocio',
      'Otros',
    ]);
  });
});

describe('validarGasto', () => {
  const hoy = '2026-11-20';
  const base = {
    monto: '25000',
    categoria: 'Comida',
    fecha: '2026-11-20',
    descripcion: 'Almuerzo',
  };

  it('acepta un gasto válido (CA-01)', () => {
    expect(validarGasto(base, hoy).ok).toBe(true);
  });

  it('rechaza el monto cero (CA-02)', () => {
    expect(validarGasto({ ...base, monto: '0' }, hoy).ok).toBe(false);
  });

  it('rechaza el monto negativo (CA-03)', () => {
    expect(validarGasto({ ...base, monto: '-5000' }, hoy).ok).toBe(false);
  });

  it('rechaza el monto con decimales con coma (CA-04)', () => {
    expect(validarGasto({ ...base, monto: '20,5' }, hoy).ok).toBe(false);
  });

  it('rechaza el monto con decimales con punto (CA-04)', () => {
    expect(validarGasto({ ...base, monto: '20.5' }, hoy).ok).toBe(false);
  });

  it('rechaza un gasto sin fecha (CA-05)', () => {
    expect(validarGasto({ ...base, fecha: '' }, hoy).ok).toBe(false);
  });

  it('rechaza una fecha futura (CA-06)', () => {
    expect(validarGasto({ ...base, fecha: '2026-11-27' }, '2026-11-26').ok).toBe(
      false,
    );
  });

  it('acepta la fecha del día (CA-07)', () => {
    expect(validarGasto({ ...base, fecha: '2026-11-26' }, '2026-11-26').ok).toBe(
      true,
    );
  });

  it('rechaza una categoría que no está definida (CA-16)', () => {
    expect(validarGasto({ ...base, categoria: 'Viajes' }, hoy).ok).toBe(false);
  });

  it('acepta un gasto sin descripción (CA-14)', () => {
    expect(validarGasto({ ...base, descripcion: '' }, hoy).ok).toBe(true);
  });

  it('acepta un gasto con descripción (CA-13)', () => {
    expect(validarGasto(base, hoy).ok).toBe(true);
  });
});
