export const CATEGORIAS = ['Comida', 'Transporte', 'Hogar', 'Ocio', 'Otros'];

export function formatearCOP(valor) {
  const numero = Math.trunc(Number(valor)) || 0;
  const absoluto = Math.abs(numero);
  const miles = String(absoluto).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const signo = numero < 0 ? '-' : '';

  return `${signo}$ ${miles}`;
}

export function calcularResumen(presupuesto, gastos) {
  const total = gastos.reduce((suma, gasto) => suma + Number(gasto.monto), 0);

  return {
    total,
    restante: Number(presupuesto) - total,
  };
}

function aFechaISO(fecha) {
  if (typeof fecha === 'string') {
    return fecha.slice(0, 10);
  }

  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
}

function esFechaValida(fechaIso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaIso)) {
    return false;
  }

  const [anio, mes, dia] = fechaIso.split('-').map(Number);
  const fecha = new Date(anio, mes - 1, dia);

  return (
    fecha.getFullYear() === anio &&
    fecha.getMonth() === mes - 1 &&
    fecha.getDate() === dia
  );
}

export function validarGasto(gasto, hoy = new Date()) {
  const montoTexto = String(gasto.monto ?? '').trim();

  if (!/^\d+$/.test(montoTexto)) {
    return {
      ok: false,
      error: 'El monto debe ser un número entero mayor que 0.',
    };
  }

  const monto = Number(montoTexto);

  if (!Number.isInteger(monto) || monto <= 0) {
    return {
      ok: false,
      error: 'El monto debe ser un número entero mayor que 0.',
    };
  }

  if (!CATEGORIAS.includes(gasto.categoria)) {
    return {
      ok: false,
      error: 'Selecciona una categoría válida.',
    };
  }

  const fecha = String(gasto.fecha ?? '').trim();

  if (!fecha) {
    return {
      ok: false,
      error: 'La fecha es obligatoria.',
    };
  }

  if (!esFechaValida(fecha)) {
    return {
      ok: false,
      error: 'La fecha no es válida.',
    };
  }

  if (fecha > aFechaISO(hoy)) {
    return {
      ok: false,
      error: 'La fecha no puede ser futura.',
    };
  }

  return {
    ok: true,
    gasto: {
      monto,
      categoria: gasto.categoria,
      fecha,
      descripcion: String(gasto.descripcion ?? '').trim(),
    },
  };
}
