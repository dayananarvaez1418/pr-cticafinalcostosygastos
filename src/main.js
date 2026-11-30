import './styles.css';
import {
  CATEGORIAS,
  calcularResumen,
  formatearCOP,
  validarGasto,
} from './gastos.js';

const CLAVE_ESTADO = 'control-gastos:estado';
const CLAVE_TEMA = 'control-gastos:tema';

let contadorId = 0;

function generarId() {
  contadorId += 1;
  return `gasto-${Date.now()}-${contadorId}`;
}

function escapar(texto) {
  return String(texto).replace(/[&<>"']/g, (caracter) => {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }[caracter];
  });
}

function formatearFecha(fecha) {
  const [anio, mes, dia] = String(fecha).split('-');
  return `${dia}/${mes}/${anio}`;
}

function leerEstado(almacenamiento) {
  try {
    const crudo = almacenamiento.getItem(CLAVE_ESTADO);
    if (!crudo) {
      return { presupuesto: 0, gastos: [] };
    }

    const datos = JSON.parse(crudo);

    return {
      presupuesto: Number.isInteger(datos.presupuesto) ? datos.presupuesto : 0,
      gastos: Array.isArray(datos.gastos) ? datos.gastos : [],
    };
  } catch {
    return { presupuesto: 0, gastos: [] };
  }
}

function leerTema(almacenamiento) {
  try {
    return almacenamiento.getItem(CLAVE_TEMA) === 'oscuro' ? 'oscuro' : 'claro';
  } catch {
    return 'claro';
  }
}

function plantilla() {
  const opciones = CATEGORIAS.map(
    (categoria) => `<option value="${categoria}">${categoria}</option>`,
  ).join('');

  return `
    <div class="app">
      <header class="cabecera">
        <div class="marca">
          <h1>Control de gastos</h1>
          <p class="subtitulo">Anota tus gastos y mira cuánto te queda del mes.</p>
        </div>
        <button type="button" id="btn-tema" class="boton-tema"></button>
      </header>

      <main class="panel">
        <section class="tarjeta" aria-labelledby="titulo-presupuesto">
          <h2 id="titulo-presupuesto">Presupuesto mensual</h2>
          <form id="form-presupuesto" novalidate>
            <label for="input-presupuesto">¿Cuánto dinero tienes para el mes?</label>
            <div class="fila">
              <input
                id="input-presupuesto"
                name="presupuesto"
                type="text"
                inputmode="numeric"
                autocomplete="off"
                placeholder="Ejemplo: 500000"
              />
              <button type="submit" class="boton">Guardar</button>
            </div>
            <p id="error-presupuesto" class="error" role="alert"></p>
          </form>
          <p class="dato">Presupuesto actual: <strong id="presupuesto-actual"></strong></p>
        </section>

        <section class="tarjeta" aria-labelledby="titulo-resumen">
          <h2 id="titulo-resumen">Resumen del mes</h2>
          <div class="resumen">
            <p class="dato">Total gastado: <strong id="total-gastado"></strong></p>
            <p class="dato">Lo que queda: <strong id="lo-que-queda"></strong></p>
          </div>
          <p id="alerta" class="alerta" role="alert"></p>
        </section>
      </main>

      <section class="tarjeta" aria-labelledby="titulo-gasto">
        <h2 id="titulo-gasto">Registrar gasto</h2>
        <form id="form-gasto" novalidate>
          <div class="campos">
            <div class="campo">
              <label for="input-monto">Monto (COP)</label>
              <input
                id="input-monto"
                name="monto"
                type="text"
                inputmode="numeric"
                autocomplete="off"
                placeholder="Ejemplo: 25000"
              />
            </div>
            <div class="campo">
              <label for="input-categoria">Categoría</label>
              <select id="input-categoria" name="categoria">
                ${opciones}
              </select>
            </div>
            <div class="campo">
              <label for="input-fecha">Fecha</label>
              <input id="input-fecha" name="fecha" type="date" />
            </div>
            <div class="campo">
              <label for="input-descripcion">Descripción (opcional)</label>
              <input
                id="input-descripcion"
                name="descripcion"
                type="text"
                autocomplete="off"
                placeholder="Ejemplo: Almuerzo"
              />
            </div>
          </div>
          <p id="error-gasto" class="error" role="alert"></p>
          <button type="submit" class="boton">Agregar gasto</button>
        </form>
      </section>

      <section class="tarjeta" aria-labelledby="titulo-lista">
        <h2 id="titulo-lista">Gastos</h2>
        <ul id="lista-gastos" class="lista"></ul>
      </section>
    </div>
  `;
}

export function renderizarApp(contenedor, opciones = {}) {
  const almacenamiento = opciones.almacenamiento ?? globalThis.localStorage;
  const hoy = opciones.hoy ?? new Date();
  const confirmar =
    opciones.confirmar ?? ((mensaje) => globalThis.confirm(mensaje));

  const estado = leerEstado(almacenamiento);
  estado.alerta = '';
  let tema = leerTema(almacenamiento);

  contenedor.innerHTML = plantilla();

  const inputPresupuesto = contenedor.querySelector('#input-presupuesto');
  const formPresupuesto = contenedor.querySelector('#form-presupuesto');
  const errorPresupuesto = contenedor.querySelector('#error-presupuesto');
  const presupuestoActual = contenedor.querySelector('#presupuesto-actual');

  const formGasto = contenedor.querySelector('#form-gasto');
  const inputMonto = contenedor.querySelector('#input-monto');
  const inputCategoria = contenedor.querySelector('#input-categoria');
  const inputFecha = contenedor.querySelector('#input-fecha');
  const inputDescripcion = contenedor.querySelector('#input-descripcion');
  const errorGasto = contenedor.querySelector('#error-gasto');

  const totalGastado = contenedor.querySelector('#total-gastado');
  const loQueQueda = contenedor.querySelector('#lo-que-queda');
  const alerta = contenedor.querySelector('#alerta');
  const lista = contenedor.querySelector('#lista-gastos');
  const botonTema = contenedor.querySelector('#btn-tema');

  if (estado.presupuesto > 0) {
    inputPresupuesto.value = String(estado.presupuesto);
  }

  function guardarEstado() {
    try {
      almacenamiento.setItem(
        CLAVE_ESTADO,
        JSON.stringify({
          presupuesto: estado.presupuesto,
          gastos: estado.gastos,
        }),
      );
    } catch {
      /* almacenamiento no disponible */
    }
  }

  function aplicarTema() {
    document.documentElement.setAttribute('data-tema', tema);
    botonTema.textContent =
      tema === 'oscuro' ? 'Tema claro' : 'Tema oscuro';
  }

  function renderLista() {
    if (estado.gastos.length === 0) {
      lista.innerHTML =
        '<li class="vacio">Todavía no hay gastos.</li>';
      return;
    }

    lista.innerHTML = estado.gastos
      .map((gasto) => {
        const descripcion = gasto.descripcion
          ? `<span class="gasto-descripcion">${escapar(gasto.descripcion)}</span>`
          : '';

        return `
          <li class="gasto">
            <div class="gasto-datos">
              <span class="gasto-monto">${formatearCOP(gasto.monto)}</span>
              <span class="etiqueta">${escapar(gasto.categoria)}</span>
              <span class="gasto-fecha">${formatearFecha(gasto.fecha)}</span>
              ${descripcion}
            </div>
            <button
              type="button"
              class="boton-eliminar"
              data-id="${gasto.id}"
              data-categoria="${escapar(gasto.categoria)}"
            >Eliminar</button>
          </li>
        `;
      })
      .join('');

    lista.querySelectorAll('button[data-id]').forEach((boton) => {
      boton.addEventListener('click', () => eliminarGasto(boton.dataset.id));
    });
  }

  function actualizar() {
    const resumen = calcularResumen(estado.presupuesto, estado.gastos);

    presupuestoActual.textContent = formatearCOP(estado.presupuesto);
    totalGastado.textContent = formatearCOP(resumen.total);
    loQueQueda.textContent = formatearCOP(resumen.restante);

    alerta.textContent = estado.alerta;
    alerta.classList.toggle('visible', Boolean(estado.alerta));

    renderLista();
  }

  function eliminarGasto(id) {
    const gasto = estado.gastos.find((elemento) => elemento.id === id);
    if (!gasto) {
      return;
    }

    if (!confirmar(`¿Eliminar el gasto de ${formatearCOP(gasto.monto)}?`)) {
      return;
    }

    estado.gastos = estado.gastos.filter((elemento) => elemento.id !== id);
    estado.alerta = '';
    guardarEstado();
    actualizar();
  }

  formPresupuesto.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const valor = inputPresupuesto.value.trim();

    if (!/^\d+$/.test(valor)) {
      errorPresupuesto.textContent =
        'Ingresa un número entero mayor o igual que 0.';
      return;
    }

    errorPresupuesto.textContent = '';
    estado.presupuesto = Number(valor);
    estado.alerta = '';
    guardarEstado();
    actualizar();
  });

  formGasto.addEventListener('submit', (evento) => {
    evento.preventDefault();

    const resultado = validarGasto(
      {
        monto: inputMonto.value,
        categoria: inputCategoria.value,
        fecha: inputFecha.value,
        descripcion: inputDescripcion.value,
      },
      hoy,
    );

    if (!resultado.ok) {
      errorGasto.textContent = resultado.error;
      return;
    }

    errorGasto.textContent = '';
    estado.gastos.push({ id: generarId(), ...resultado.gasto });

    const { total } = calcularResumen(estado.presupuesto, estado.gastos);
    estado.alerta =
      total > estado.presupuesto
        ? '¡Alerta! Superaste el presupuesto mensual.'
        : '';

    guardarEstado();
    actualizar();
    formGasto.reset();
  });

  botonTema.addEventListener('click', () => {
    tema = tema === 'oscuro' ? 'claro' : 'oscuro';

    try {
      almacenamiento.setItem(CLAVE_TEMA, tema);
    } catch {
      /* almacenamiento no disponible */
    }

    aplicarTema();
  });

  aplicarTema();
  actualizar();
}

const contenedor = document.querySelector('#app');

if (contenedor) {
  renderizarApp(contenedor);
}
