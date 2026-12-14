import './styles/main.css';
import './styles/admin.css';
import { MATERIALES, ESTADOS } from '../shared/catalogo.js';
import { icono } from './components/Iconos.js';
import { renderMarca } from './components/Header.js';
import { abrirDialogo, confirmarEliminacion } from './components/Dialogo.js';
import { mostrarLogin } from './components/LoginModal.js';
import { mostrarToast } from './components/Toast.js';
import { cargarSesion, cerrarSesion, getSesionActual } from './services/authService.js';
import { solicitarApi } from './services/api.js';
import { textoHtml } from './utils/dom.js';
import { renderReportView } from './views/ReportView.js';

const raiz = document.getElementById('administracion');
const materiales = Object.fromEntries(MATERIALES.map(({ id, nombre }) => [id, nombre]));
const fechas = new Intl.DateTimeFormat('es-BO', { dateStyle: 'short', timeStyle: 'short', timeZone: 'America/La_Paz' });
const NOM_OPERACION = { INSERT: 'Creado', UPDATE: 'Actualizado', DELETE: 'Eliminado' };
let datos = { puntos: [], actividad: [] };
let seccion = 'puntos';
let consulta = '';
let estado = 'todos';
let aviso = '';

const recargar = async () => { datos = await solicitarApi('/admin/resumen'); };
const normalizar = texto => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

async function iniciar() {
  aviso = '';
  try {
    const usuario = await cargarSesion();
    if (usuario?.rol === 'admin') await recargar();
  } catch (error) {
    aviso = error.message;
  }
  renderizar();
}

function renderizarAcceso(usuario) {
  const puedeReintentar = Boolean(aviso);
  raiz.innerHTML = `
    <main class="admin-acceso">
      <a class="brand-section" href="/#mapa">${renderMarca()}</a>
      <section class="admin-acceso-card">
        <h1 class="text-h1">Administración web</h1>
        <p class="text-body">${usuario ? 'La cuenta actual no tiene acceso al panel.' : 'Ingresa con una cuenta UCB autorizada para gestionar el mapa.'}</p>
        ${aviso ? `<p class="aviso-conexion" role="alert">${textoHtml(aviso)}</p>` : ''}
        <button class="btn-primary" type="button" data-entrar>${puedeReintentar ? 'Reintentar conexión' : 'Ingresar como administrador'}</button>
        <a href="/#mapa" class="btn-secondary">${icono('volver')} Volver al mapa</a>
      </section>
    </main>
  `;
  raiz.querySelector('[data-entrar]').addEventListener('click', () => {
    if (puedeReintentar) iniciar();
    else mostrarLogin(async perfil => {
      await iniciar();
      mostrarToast(perfil.rol === 'admin' ? 'Sesión administrativa iniciada.' : 'El panel requiere una cuenta administradora.',
        perfil.rol === 'admin' ? 'exito' : 'advertencia');
    }, { admin: true });
  });
}

function renderizarPuntos() {
  const total = datos.puntos.length;
  const verificados = datos.puntos.filter(punto => punto.verificadoUCB).length;
  return `
    <div class="admin-kpis" aria-label="Resumen de puntos de acopio">
      <div class="admin-kpi"><span>Puntos en el mapa</span><strong>${total}</strong></div>
      <div class="admin-kpi"><span>Verificados</span><strong>${verificados}</strong></div>
      <div class="admin-kpi admin-kpi-revision"><span>Por verificar</span><strong>${total - verificados}</strong></div>
    </div>
    <section class="admin-panel" aria-labelledby="titulo-inventario">
      <div class="admin-panel-titulo">
        <div><h2 class="text-h2" id="titulo-inventario">Puntos registrados</h2><p data-total role="status"></p></div>
        <div class="admin-filtros">
          <label class="search-input-wrapper">
            ${icono('buscar')}
            <span class="sr-only">Buscar puntos</span>
            <input type="search" class="search-input" data-buscar value="${textoHtml(consulta)}" placeholder="Buscar punto o dirección" />
          </label>
          <select class="form-input" data-estado aria-label="Filtrar por verificación">
            <option value="todos" ${estado === 'todos' ? 'selected' : ''}>Todos los estados</option>
            <option value="verificado" ${estado === 'verificado' ? 'selected' : ''}>Verificados</option>
            <option value="pendiente" ${estado === 'pendiente' ? 'selected' : ''}>Por verificar</option>
          </select>
        </div>
      </div>
      <div class="admin-tabla-scroll" tabindex="0" aria-label="Tabla de puntos de acopio">
        <table class="admin-tabla">
          <caption class="sr-only">Inventario de puntos de acopio en SQLite</caption>
          <thead><tr><th scope="col">Punto de acopio</th><th scope="col">Materiales</th><th scope="col">Estado</th><th scope="col">Acciones</th></tr></thead>
          <tbody data-filas></tbody>
        </table>
      </div>
    </section>
  `;
}

function renderizarActividad() {
  return `
    <section class="admin-panel" aria-labelledby="titulo-bitacora">
      <div class="admin-panel-titulo">
        <div><h2 class="text-h2" id="titulo-bitacora">Cambios recientes</h2><p>Últimas operaciones de escritura confirmadas por SQLite.</p></div>
      </div>
      <div class="admin-tabla-scroll" tabindex="0" aria-label="Bitácora de cambios">
        <table class="admin-tabla tabla-actividad">
          <caption class="sr-only">Bitácora de altas, ediciones y eliminaciones</caption>
          <thead><tr><th scope="col">Operación</th><th scope="col">Punto e identificador</th><th scope="col">Fecha · Bolivia</th></tr></thead>
          <tbody>${datos.actividad.length ? datos.actividad.map(fila => `
            <tr>
              <td><span class="estado-chip">${NOM_OPERACION[fila.operacion]}</span><code>${fila.operacion}</code></td>
              <td><strong>${textoHtml(fila.nombre)}</strong><code>${fila.puntoId}</code></td>
              <td>${fechas.format(new Date(fila.fecha))}</td>
            </tr>
          `).join('') : '<tr><td class="estado-lista" colspan="3">Aquí aparecerán las altas, ediciones y eliminaciones del mapa.</td></tr>'}</tbody>
        </table>
      </div>
    </section>
  `;
}

function cargarFilas() {
  const texto = normalizar(consulta.trim());
  const puntos = datos.puntos.filter(punto =>
    (!texto || normalizar(`${punto.nombre} ${punto.direccion}`).includes(texto)) &&
    (estado === 'todos' || (estado === 'verificado') === punto.verificadoUCB)
  );
  raiz.querySelector('[data-total]').textContent = `${puntos.length} de ${datos.puntos.length} puntos`;
  raiz.querySelector('[data-filas]').innerHTML = puntos.length ? puntos.map(punto => `
    <tr>
      <td><a class="tabla-punto" href="/#detalle/${punto.id}">${textoHtml(punto.nombre)}</a><span class="tabla-direccion">${textoHtml(punto.direccion)}</span></td>
      <td><div class="materials-list">${punto.materiales.map(id => `<span class="material-tag ${id}">${materiales[id]}</span>`).join('')}</div></td>
      <td><span class="estado-chip ${punto.verificadoUCB ? 'verificado' : 'revision'}">${punto.verificadoUCB ? 'Verificado' : 'Por verificar'}</span>
      <span class="tabla-direccion">${ESTADOS[punto.estado]}</span></td>
      <td><div class="acciones tabla-acciones">
        <button class="btn-secondary" type="button" data-editar="${punto.id}" aria-label="Editar ${textoHtml(punto.nombre)}">Editar</button>
        <button class="btn-danger-sec" type="button" data-eliminar="${punto.id}" aria-label="Eliminar ${textoHtml(punto.nombre)}">Eliminar</button>
      </div></td>
    </tr>
  `).join('') : '<tr><td class="estado-lista" colspan="4">No encontramos puntos con estos filtros.</td></tr>';
}

async function actualizarPanel(mensaje) {
  try {
    await recargar();
    aviso = '';
  } catch {
    aviso = 'El cambio se guardó. Presiona Actualizar para volver a consultar el servidor.';
  }
  renderizar();
  mostrarToast(mensaje);
}

function editor(punto) {
  const dialogo = document.createElement('dialog');
  dialogo.className = 'dialogo admin-editor';
  dialogo.setAttribute('aria-labelledby', 'titulo-formulario-punto');
  const formulario = renderReportView(async entrada => {
    const ruta = punto ? `/puntos/${punto.id}` : '/puntos';
    const { punto: guardado } = await solicitarApi(ruta, punto ? 'PATCH' : 'POST', entrada);
    datos.puntos = [guardado, ...datos.puntos.filter(fila => fila.id !== guardado.id)];
    dialogo.close();
    await actualizarPanel(punto ? 'Cambios guardados.' : 'Punto creado y publicado en el mapa.');
    raiz.querySelector('[data-nuevo]')?.focus();
  }, () => dialogo.close(), { punto, admin: true });
  const cerrar = document.createElement('button');
  cerrar.type = 'button';
  cerrar.className = 'btn-icono editor-cerrar';
  cerrar.setAttribute('aria-label', 'Cerrar formulario');
  cerrar.innerHTML = icono('cerrar');
  cerrar.addEventListener('click', () => {
    if (dialogo.dataset.ocupado !== 'true') dialogo.close();
  });
  dialogo.append(cerrar, formulario);
  formulario.querySelector('input').autofocus = true;
  abrirDialogo(dialogo);
}

function renderizar() {
  const usuario = getSesionActual();
  if (usuario?.rol !== 'admin') return renderizarAcceso(usuario);
  const panelPuntos = seccion === 'puntos';
  raiz.innerHTML = `
    <div class="admin-layout">
      <aside class="admin-side">
        <a class="brand-section" href="/#mapa">${renderMarca()}</a>
        <p class="admin-side-label">Administración web</p>
        <nav aria-label="Administración">
          <button class="admin-nav-item" type="button" data-vista="puntos" ${panelPuntos ? 'aria-current="page"' : ''}>${icono('lista')} Puntos de acopio</button>
          <button class="admin-nav-item" type="button" data-vista="actividad" ${!panelPuntos ? 'aria-current="page"' : ''}>${icono('actividad')} Bitácora</button>
        </nav>
        <a class="admin-volver" href="/#mapa">${icono('volver')} Volver al mapa</a>
      </aside>
      <main class="admin-main">
        <div class="admin-cuenta">
          <span>${textoHtml(usuario.nombre)}</span>
          <button class="btn-secondary" type="button" data-salir>${icono('salir')} Cerrar sesión</button>
        </div>
        <div class="admin-encabezado">
          <div class="page-heading">
            <h1 class="text-h1">${panelPuntos ? 'Gestión de puntos' : 'Bitácora de cambios'}</h1>
            <p>${panelPuntos ? 'Administra los puntos de acopio del mapa de EcoReport.' : 'Consulta qué cambió en la base de datos y cuándo.'}</p>
          </div>
          <div class="acciones">
            <button class="btn-secondary" type="button" data-actualizar>${icono('refrescar')} Actualizar</button>
            ${panelPuntos ? `<button class="btn-primary" type="button" data-nuevo>${icono('agregar')} Nuevo punto</button>` : ''}
          </div>
        </div>
        ${aviso ? `<p class="aviso-conexion" role="alert">${textoHtml(aviso)}</p>` : ''}
        ${panelPuntos ? renderizarPuntos() : renderizarActividad()}
      </main>
    </div>
  `;
  if (panelPuntos) cargarFilas();
}

raiz.addEventListener('input', evento => {
  if (evento.target.matches('[data-buscar]')) {
    consulta = evento.target.value;
    cargarFilas();
  }
});

raiz.addEventListener('change', evento => {
  if (evento.target.matches('[data-estado]')) {
    estado = evento.target.value;
    cargarFilas();
  }
});

raiz.addEventListener('click', async evento => {
  const boton = evento.target.closest('button');
  if (!boton) return;
  const { vista, editar, eliminar } = boton.dataset;
  if (vista) {
    seccion = vista;
    renderizar();
    raiz.querySelector('[aria-current="page"]')?.focus();
  } else if (boton.matches('[data-nuevo]')) {
    editor();
  } else if (editar) {
    editor(datos.puntos.find(fila => fila.id === editar));
  } else if (eliminar) {
    const punto = datos.puntos.find(fila => fila.id === eliminar);
    confirmarEliminacion(punto.nombre, async () => {
      await solicitarApi(`/puntos/${punto.id}`, 'DELETE', { version: punto.version });
      datos.puntos = datos.puntos.filter(fila => fila.id !== punto.id);
      await actualizarPanel('Punto eliminado del mapa.');
    });
  } else if (boton.matches('[data-actualizar]')) {
    boton.disabled = true;
    await iniciar();
    if (!aviso) mostrarToast('Panel actualizado.');
  } else if (boton.matches('[data-salir]')) {
    boton.disabled = true;
    try {
      await cerrarSesion();
      location.assign('/?salida=1#mapa');
    } catch (error) {
      mostrarToast(error.message, 'error');
      boton.disabled = false;
    }
  }
});

raiz.innerHTML = '<main class="admin-acceso"><p class="estado-lista" role="status">Cargando administración…</p></main>';
await iniciar();
