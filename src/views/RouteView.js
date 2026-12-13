import { crearMapa, dibujarTrayecto } from '../components/Map.js';
import { icono } from '../components/Iconos.js';
import { mostrarToast } from '../components/Toast.js';
import { estaAutenticado } from '../services/authService.js';
import { calcularDistanciaHaversine, calcularTiempoCaminata, COORD_UCB } from '../utils/geo.js';
import { formatearDistancia, formatearTiempo } from '../utils/formatters.js';
import { textoHtml } from '../utils/dom.js';
import { registrarLlegada } from '../utils/storage.js';

export function renderRouteView(punto, onLlegada) {
  const contenedor = document.createElement('section');
  contenedor.className = 'route-view-container';
  const distancia = calcularDistanciaHaversine(COORD_UCB, [punto.lat, punto.lng]);
  const minutos = calcularTiempoCaminata(distancia);
  let mapa;
  contenedor.innerHTML = `
    <div class="page-heading">
      <a class="btn-back" href="#detalle/${punto.id}">${icono('volver')} Volver al punto</a>
      <h1 class="text-h1">Cómo llegar</h1>
      <p>${textoHtml(punto.nombre)}</p>
    </div>
    <div class="ruta-distribucion">
    <div class="map-card map-card-ruta">
      <div id="route-map" aria-label="Mapa del trayecto aproximado"></div>
      <p class="mapa-aviso" data-map-status hidden>El mapa base no está disponible. Puedes ver el origen y el destino.</p>
    </div>
    <aside class="detail-card" aria-labelledby="resumen-trayecto">
      <h2 class="text-h2" id="resumen-trayecto">Trayecto desde Campus UCB Norte</h2>
      <p class="text-body">${formatearDistancia(distancia)} en línea recta · ${formatearTiempo(minutos)} estimados.</p>
      <p class="text-caption">La línea del mapa sirve como referencia. El tiempo real depende de las calles y los accesos.</p>
    <div class="acciones">
      <button class="btn-primary" type="button" data-llegada>He llegado al punto</button>
      <a class="btn-secondary" href="#mapa">Cancelar ruta</a>
    </div>
    </aside>
    </div>
  `;
  const llegada = contenedor.querySelector('[data-llegada]');
  llegada.addEventListener('click', async () => {
    llegada.disabled = true;
    try {
      const premio = estaAutenticado() ? await registrarLlegada(punto.id) : 0;
      mostrarToast(premio ? `Llegada registrada. Sumaste ${premio} EcoPuntos.` : 'Trayecto finalizado.');
      onLlegada();
    } catch (error) {
      mostrarToast(error.message, 'error');
    } finally {
      llegada.disabled = false;
    }
  });
  return {
    elemento: contenedor,
    montar() {
      mapa = crearMapa(contenedor.querySelector('#route-map'), contenedor.querySelector('[data-map-status]'));
      dibujarTrayecto(mapa, COORD_UCB, punto);
    },
    desmontar: () => mapa?.remove()
  };
}
