import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderizarApp } from './main.js';

function crearAlmacenamientoMemoria() {
  const datos = new Map();

  return {
    getItem: (clave) => (datos.has(clave) ? datos.get(clave) : null),
    setItem: (clave, valor) => datos.set(clave, String(valor)),
    removeItem: (clave) => datos.delete(clave),
  };
}

function crearApp({ hoy = '2026-11-20', almacenamiento, confirmar } = {}) {
  const contenedor = document.createElement('div');
  document.body.appendChild(contenedor);

  renderizarApp(contenedor, {
    hoy,
    almacenamiento: almacenamiento ?? crearAlmacenamientoMemoria(),
    confirmar,
  });

  return contenedor;
}

function definirPresupuesto(contenedor, monto) {
  contenedor.querySelector('#input-presupuesto').value = String(monto);
  contenedor
    .querySelector('#form-presupuesto')
    .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

function registrarGasto(contenedor, gasto) {
  contenedor.querySelector('#input-monto').value = gasto.monto;
  contenedor.querySelector('#input-categoria').value = gasto.categoria;
  contenedor.querySelector('#input-fecha').value = gasto.fecha;
  contenedor.querySelector('#input-descripcion').value =
    gasto.descripcion ?? '';

  contenedor
    .querySelector('#form-gasto')
    .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
}

function texto(contenedor, selector) {
  return contenedor.querySelector(selector).textContent.trim();
}

afterEach(() => {
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('CA-01. Registrar un gasto válido', () => {
  it('muestra el gasto, el total y lo que queda', () => {
    const contenedor = crearApp();
    definirPresupuesto(contenedor, 500000);

    registrarGasto(contenedor, {
      monto: '25000',
      categoria: 'Comida',
      fecha: '2026-11-20',
      descripcion: 'Almuerzo',
    });

    expect(contenedor.querySelector('#lista-gastos').textContent).toContain(
      'Almuerzo',
    );
    expect(texto(contenedor, '#total-gastado')).toBe('$ 25.000');
    expect(texto(contenedor, '#lo-que-queda')).toBe('$ 475.000');
  });
});

describe('CA-02, CA-03, CA-04. Rechazar montos inválidos', () => {
  const invalidos = [
    { caso: 'cero', monto: '0' },
    { caso: 'negativo', monto: '-5000' },
    { caso: 'decimal con coma', monto: '20,5' },
    { caso: 'decimal con punto', monto: '20.5' },
  ];

  it.each(invalidos)('rechaza el monto $caso', ({ monto }) => {
    const contenedor = crearApp();
    definirPresupuesto(contenedor, 500000);

    registrarGasto(contenedor, {
      monto,
      categoria: 'Comida',
      fecha: '2026-11-20',
    });

    expect(texto(contenedor, '#error-gasto')).not.toBe('');
    expect(contenedor.querySelector('#lista-gastos').textContent).toContain(
      'Todavía no hay gastos.',
    );
    expect(texto(contenedor, '#total-gastado')).toBe('$ 0');
  });
});

describe('CA-05. Rechazar un gasto sin fecha', () => {
  it('muestra un error y no agrega el gasto', () => {
    const contenedor = crearApp();
    definirPresupuesto(contenedor, 500000);

    registrarGasto(contenedor, {
      monto: '10000',
      categoria: 'Comida',
      fecha: '',
    });

    expect(texto(contenedor, '#error-gasto')).not.toBe('');
    expect(texto(contenedor, '#total-gastado')).toBe('$ 0');
  });
});

describe('CA-06. Rechazar una fecha futura', () => {
  it('muestra un error y no agrega el gasto', () => {
    const contenedor = crearApp({ hoy: '2026-11-26' });
    definirPresupuesto(contenedor, 500000);

    registrarGasto(contenedor, {
      monto: '10000',
      categoria: 'Otros',
      fecha: '2026-11-27',
    });

    expect(texto(contenedor, '#error-gasto')).not.toBe('');
    expect(texto(contenedor, '#total-gastado')).toBe('$ 0');
  });
});

describe('CA-07. Aceptar la fecha del día', () => {
  it('registra el gasto con la fecha de hoy', () => {
    const contenedor = crearApp({ hoy: '2026-11-26' });
    definirPresupuesto(contenedor, 500000);

    registrarGasto(contenedor, {
      monto: '10000',
      categoria: 'Otros',
      fecha: '2026-11-26',
    });

    expect(contenedor.querySelector('#lista-gastos').textContent).toContain(
      'Otros',
    );
    expect(texto(contenedor, '#total-gastado')).toBe('$ 10.000');
  });
});

describe('CA-08. Avisar al superar el presupuesto y guardar el gasto', () => {
  it('muestra la alerta y conserva el gasto', () => {
    const contenedor = crearApp();
    definirPresupuesto(contenedor, 100000);
    registrarGasto(contenedor, {
      monto: '50000',
      categoria: 'Comida',
      fecha: '2026-11-10',
    });
    registrarGasto(contenedor, {
      monto: '40000',
      categoria: 'Transporte',
      fecha: '2026-11-10',
    });
    registrarGasto(contenedor, {
      monto: '20000',
      categoria: 'Ocio',
      fecha: '2026-11-20',
    });

    expect(texto(contenedor, '#alerta')).toContain('presupuesto');
    expect(contenedor.querySelectorAll('#lista-gastos li')).toHaveLength(3);
    expect(texto(contenedor, '#total-gastado')).toBe('$ 110.000');
    expect(texto(contenedor, '#lo-que-queda')).toBe('-$ 10.000');
  });
});

describe('CA-09. Conservar los datos al recargar', () => {
  it('recupera presupuesto, gastos y totales del almacenamiento', () => {
    const almacenamiento = crearAlmacenamientoMemoria();
    const primera = crearApp({ almacenamiento });
    definirPresupuesto(primera, 500000);
    registrarGasto(primera, {
      monto: '25000',
      categoria: 'Comida',
      fecha: '2026-11-20',
      descripcion: 'Almuerzo',
    });

    const recargada = crearApp({ almacenamiento });

    expect(texto(recargada, '#presupuesto-actual')).toBe('$ 500.000');
    expect(recargada.querySelector('#lista-gastos').textContent).toContain(
      'Almuerzo',
    );
    expect(texto(recargada, '#total-gastado')).toBe('$ 25.000');
    expect(texto(recargada, '#lo-que-queda')).toBe('$ 475.000');
  });
});

describe('CA-10. Eliminar un gasto al confirmar', () => {
  it('borra el gasto y no vuelve al recargar', () => {
    const almacenamiento = crearAlmacenamientoMemoria();
    const contenedor = crearApp({
      almacenamiento,
      confirmar: () => true,
    });
    definirPresupuesto(contenedor, 200000);
    registrarGasto(contenedor, {
      monto: '30000',
      categoria: 'Ocio',
      fecha: '2026-11-18',
      descripcion: 'Cine',
    });
    registrarGasto(contenedor, {
      monto: '10000',
      categoria: 'Transporte',
      fecha: '2026-11-18',
    });

    const botonOcio = [...contenedor.querySelectorAll('#lista-gastos button')].find(
      (boton) => boton.dataset.categoria === 'Ocio',
    );
    botonOcio.click();

    expect(contenedor.querySelector('#lista-gastos').textContent).not.toContain(
      'Cine',
    );
    expect(contenedor.querySelector('#lista-gastos').textContent).toContain(
      'Transporte',
    );
    expect(texto(contenedor, '#total-gastado')).toBe('$ 10.000');
    expect(texto(contenedor, '#lo-que-queda')).toBe('$ 190.000');

    const recargada = crearApp({ almacenamiento });
    expect(recargada.querySelector('#lista-gastos').textContent).not.toContain(
      'Cine',
    );
  });
});

describe('CA-11. No eliminar si no se confirma', () => {
  it('mantiene el gasto y el total', () => {
    const contenedor = crearApp({ confirmar: () => false });
    definirPresupuesto(contenedor, 200000);
    registrarGasto(contenedor, {
      monto: '30000',
      categoria: 'Ocio',
      fecha: '2026-11-18',
      descripcion: 'Cine',
    });
    registrarGasto(contenedor, {
      monto: '10000',
      categoria: 'Transporte',
      fecha: '2026-11-18',
    });

    const botonOcio = [...contenedor.querySelectorAll('#lista-gastos button')].find(
      (boton) => boton.dataset.categoria === 'Ocio',
    );
    botonOcio.click();

    expect(contenedor.querySelector('#lista-gastos').textContent).toContain(
      'Cine',
    );
    expect(texto(contenedor, '#total-gastado')).toBe('$ 40.000');
  });
});

describe('CA-12. Mostrar la moneda como $ 1.250.000', () => {
  it('formatea presupuesto, gasto y total sin decimales', () => {
    const contenedor = crearApp();
    definirPresupuesto(contenedor, 1250000);
    registrarGasto(contenedor, {
      monto: '1250000',
      categoria: 'Hogar',
      fecha: '2026-11-20',
    });

    expect(texto(contenedor, '#presupuesto-actual')).toBe('$ 1.250.000');
    expect(contenedor.querySelector('#lista-gastos').textContent).toContain(
      '$ 1.250.000',
    );
    expect(texto(contenedor, '#total-gastado')).toBe('$ 1.250.000');
  });
});

describe('CA-13. Guardar un gasto con descripción', () => {
  it('muestra la descripción en la lista', () => {
    const contenedor = crearApp();
    definirPresupuesto(contenedor, 500000);

    registrarGasto(contenedor, {
      monto: '18000',
      categoria: 'Comida',
      fecha: '2026-11-20',
      descripcion: 'Almuerzo en la cafetería',
    });

    expect(contenedor.querySelector('#lista-gastos').textContent).toContain(
      'Almuerzo en la cafetería',
    );
  });
});

describe('CA-14. Guardar un gasto sin descripción', () => {
  it('registra el gasto con la descripción vacía', () => {
    const contenedor = crearApp();
    definirPresupuesto(contenedor, 500000);

    registrarGasto(contenedor, {
      monto: '8000',
      categoria: 'Transporte',
      fecha: '2026-11-20',
      descripcion: '',
    });

    expect(contenedor.querySelector('#lista-gastos').textContent).toContain(
      'Transporte',
    );
    expect(texto(contenedor, '#total-gastado')).toBe('$ 8.000');
  });
});

describe('CA-15. Mostrar el estado vacío', () => {
  it('muestra el mensaje y el total en $ 0', () => {
    const contenedor = crearApp();

    expect(contenedor.querySelector('#lista-gastos').textContent).toContain(
      'Todavía no hay gastos.',
    );
    expect(texto(contenedor, '#total-gastado')).toBe('$ 0');
  });
});

describe('CA-16. Usar solo las categorías definidas', () => {
  it('ofrece exactamente las cinco categorías', () => {
    const contenedor = crearApp();
    const opciones = [
      ...contenedor.querySelectorAll('#input-categoria option'),
    ].map((opcion) => opcion.value);

    expect(opciones).toEqual([
      'Comida',
      'Transporte',
      'Hogar',
      'Ocio',
      'Otros',
    ]);
  });

  it('muestra la categoría Hogar en la lista', () => {
    const contenedor = crearApp();
    definirPresupuesto(contenedor, 500000);
    registrarGasto(contenedor, {
      monto: '12000',
      categoria: 'Hogar',
      fecha: '2026-11-20',
    });

    expect(contenedor.querySelector('#lista-gastos').textContent).toContain(
      'Hogar',
    );
  });
});

describe('CA-17. Abrir una plataforma intuitiva', () => {
  it('muestra en español las secciones principales', () => {
    const contenedor = crearApp();

    expect(contenedor.textContent).toContain('Presupuesto mensual');
    expect(contenedor.textContent).toContain('Registrar gasto');
    expect(contenedor.textContent).toContain('Total gastado');
    expect(contenedor.textContent).toContain('Lo que queda');
    expect(contenedor.textContent).toContain('Gastos');
    expect(contenedor.querySelector('#input-presupuesto')).not.toBeNull();
    expect(contenedor.querySelector('#form-gasto')).not.toBeNull();
  });
});

describe('CA-19. Cambiar entre tema claro y tema oscuro', () => {
  it('alterna el tema y vuelve al claro', () => {
    const contenedor = crearApp();
    const boton = contenedor.querySelector('#btn-tema');

    expect(document.documentElement.dataset.tema).toBe('claro');

    boton.click();
    expect(document.documentElement.dataset.tema).toBe('oscuro');

    boton.click();
    expect(document.documentElement.dataset.tema).toBe('claro');
  });
});
