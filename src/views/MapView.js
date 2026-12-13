import L from 'leaflet';
import { MATERIALES } from '../../shared/catalogo.js';
import { renderFilterBar, initFilterBarEvents } from '../components/FilterBar.js';
import { crearMapa, dibujarOrigen, actualizarPinesMapa } from '../components/Map.js';
import { icono } from '../components/Iconos.js';
import { getPuntos, esFavorito, cambiarFavorito } from '../utils/storage.js';
import { calcularDistanciaHaversine, COORD_UCB } from '../utils/geo.js';
import { formatearDistancia } from '../utils/formatters.js';
import { textoHtml } from '../utils/dom.js';
import { mostrarToast } from '../components/Toast.js';

let filtro = 'todos';
let busqueda = '';
const nombresMateriales = Object.fromEntries(MATERIALES.map(({ id, nombre }) => [id, nombre]));
const normalizar = (texto) => texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();

export function renderMapView(onSelect, onRecargar) {
  const contenedor = document.createElement('section');
  contenedor.className = 'map-view-container';
  contenedor.innerHTML = `
    <div class="page-heading map-heading">
      <div>
        <p class="ubicacion-campus">Santa Cruz · Campus UCB Norte</p>
        <h1 class="text-h1">Mapa de reciclaje</h1>
        <p>Encuentra dónde dejar tus residuos y comparte nuevos puntos de acopio.</p>
      </div>
      <a class="btn-primary mapa-reportar" href="#reportar">${icono('agregar')} Reportar punto</a>
    </div>
    ${renderFilterBar(filtro, busqueda)}
    <div class="mapa-distribucion">
      <div class="map-card">
        <div id="leaflet-map" aria-label="Mapa de puntos de acopio"></div>
        <button class="btn-gps-float" type="button" data-gps aria-label="Centrar en mi ubicación">${icono('gps')}</button>
        <p class="mapa-aviso" data-map-status role="status" hidden>Mapa base sin conexión. Puedes consultar los puntos en la lista.</p>
      </div>
      <section aria-labelledby="contador-puntos-texto" class="panel-puntos">
        <div class="panel-puntos-titulo">
          <div><h2 class="text-h2" id="contador-puntos-texto">Puntos de acopio</h2><p class="text-caption" data-resultados aria-live="polite"></p></div>
          <button class="btn-icono" data-actualizar type="button" title="Actualizar puntos" aria-label="Actualizar puntos">${icono('refrescar')}</button>
        </div>
        <div id="contenedor-lista-puntos" class="lista-puntos"></div>
      </section>
    </div>
  `;
  let mapa;
  let capa;
  let origen = COORD_UCB;
  let marcaOrigen;
  let puntosVisibles;
  const lista = contenedor.querySelector('#contenedor-lista-puntos');
  const resultados = contenedor.querySelector('[data-resultados]');

  function renderizarLista() {
    const consulta = normalizar(busqueda);
    puntosVisibles = getPuntos()
      .filter(punto => (filtro === 'todos' || punto.materiales.includes(filtro)) &&
        (!consulta || normalizar(`${punto.nombre} ${punto.direccion}`).includes(consulta)))
      .map(punto => ({ ...punto, distancia: calcularDistanciaHaversine(origen, [punto.lat, punto.lng]) }))
      .sort((a, b) => a.distancia - b.distancia);
    resultados.textContent = `${puntosVisibles.length} ${puntosVisibles.length === 1 ? 'punto encontrado' : 'puntos encontrados'}`;
    lista.innerHTML = puntosVisibles.length ? puntosVisibles.map(punto => {
      const favorito = esFavorito(punto.id);
      const nombre = textoHtml(punto.nombre);
      return `
        <article class="point-card">
          <div class="point-card-header">
            <div class="point-title-group">
              <h3 class="point-title"><a href="#detalle/${punto.id}">${nombre}</a></h3>
              <p class="point-address">${textoHtml(punto.direccion)}</p>
            </div>
            <button class="fav-btn ${favorito ? 'is-fav' : ''}" data-fav="${punto.id}" type="button" aria-pressed="${favorito}" aria-label="Favorito: ${nombre}">${icono('corazon', favorito)}</button>
          </div>
          <div class="point-meta">
            <span class="point-distance">${formatearDistancia(punto.distancia)}</span>
            <span class="point-status">
              ${punto.verificadoUCB ? '<span class="punto-verificado">Verificado</span>' : '<span>Por verificar</span>'}
            </span>
          </div>
          <div class="materials-list">
            ${punto.materiales.map(id => `<span class="material-tag ${id}">${nombresMateriales[id]}</span>`).join('')}
          </div>
        </article>
      `;
    }).join('') : '<p class="estado-lista">No encontramos puntos con estos filtros.</p>';
    if (capa) actualizarPinesMapa(capa, puntosVisibles, onSelect);
  }

  lista.addEventListener('click', async evento => {
    const boton = evento.target.closest('[data-fav]');
    if (!boton) return;
    const id = boton.dataset.fav;
    const guardado = !esFavorito(id);
    boton.disabled = true;
    try {
      await cambiarFavorito(id, guardado);
      boton.classList.toggle('is-fav', guardado);
      boton.setAttribute('aria-pressed', String(guardado));
      boton.innerHTML = icono('corazon', guardado);
      mostrarToast(guardado ? 'Punto guardado en favoritos.' : 'Punto retirado de favoritos.');
    } catch (fallo) {
      mostrarToast(fallo.message, 'error');
    } finally {
      boton.disabled = false;
    }
  });
  initFilterBarEvents(contenedor, id => {
    filtro = id;
    renderizarLista();
  }, texto => {
    busqueda = texto;
    renderizarLista();
  });
  renderizarLista();

  const gps = contenedor.querySelector('[data-gps]');
  gps.addEventListener('click', () => {
    if (!navigator.geolocation) return mostrarToast('El GPS no está disponible en este navegador.', 'advertencia');
    gps.disabled = true;
    mostrarToast('Buscando tu ubicación…', 'info');
    navigator.geolocation.getCurrentPosition(posicion => {
      if (!mapa) return;
      origen = [posicion.coords.latitude, posicion.coords.longitude];
      if (marcaOrigen) mapa.removeLayer(marcaOrigen);
      marcaOrigen = dibujarOrigen(mapa, origen, 'Tu ubicación');
      mapa.flyTo(origen, 15);
      renderizarLista();
      gps.disabled = false;
      mostrarToast('Mapa centrado en tu ubicación.');
    }, () => {
      gps.disabled = false;
      if (mapa) mostrarToast('No se obtuvo el GPS. Puedes seguir usando la referencia del campus.', 'advertencia');
    }, { timeout: 6000 });
  });
  const actualizar = contenedor.querySelector('[data-actualizar]');
  actualizar.addEventListener('click', async () => {
    actualizar.disabled = true;
    try {
      await onRecargar();
      if (contenedor.isConnected) renderizarLista();
      mostrarToast('Puntos actualizados.');
    } catch (error) {
      mostrarToast(error.message, 'error');
    } finally {
      actualizar.disabled = false;
    }
  });
  return {
    elemento: contenedor,
    montar() {
      mapa = crearMapa(contenedor.querySelector('#leaflet-map'), contenedor.querySelector('[data-map-status]'));
      capa = L.layerGroup().addTo(mapa);
      marcaOrigen = dibujarOrigen(mapa, origen, 'Campus UCB Norte');
      actualizarPinesMapa(capa, puntosVisibles, onSelect);
      if (puntosVisibles.length) mapa.fitBounds(L.latLngBounds([origen, ...puntosVisibles.map(punto => [punto.lat, punto.lng])]), {
        padding: [42, 42], maxZoom: 15
      });
    },
    desmontar() {
      mapa?.remove();
      mapa = null;
    }
  };
}
