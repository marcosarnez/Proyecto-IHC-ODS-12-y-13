import L from 'leaflet';
import { COORD_UCB } from '../utils/geo.js';
import { textoHtml } from '../utils/dom.js';
import { icono } from './Iconos.js';

export function crearMapa(elemento, aviso) {
  const mapa = L.map(elemento, { zoomControl: false, scrollWheelZoom: false }).setView(COORD_UCB, 13);
  L.control.zoom({ position: 'topright' }).addTo(mapa);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).on('tileerror', () => { aviso.hidden = false; }).on('tileload', () => { aviso.hidden = true; }).addTo(mapa);
  return mapa;
}

function marcadorPunto(punto) {
  const pin = L.divIcon({
    className: 'custom-pin-eco',
    html: `<span class="pin-bubble ${punto.verificadoUCB ? 'ucb' : ''}">${icono('mapa')}</span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34]
  });
  return L.marker([punto.lat, punto.lng], { icon: pin, title: punto.nombre, alt: punto.nombre });
}

export function centrarEnPunto(mapa, punto) {
  const coordenadas = [punto.lat, punto.lng];
  mapa.setView(coordenadas, 16);
  marcadorPunto(punto).addTo(mapa);
}

export function actualizarPinesMapa(capa, puntos, onSelectPunto) {
  capa.clearLayers();
  for (const punto of puntos) {
    const marcador = marcadorPunto(punto);
    const popup = document.createElement('div');
    popup.className = 'popup-punto';
    popup.innerHTML = `<strong>${textoHtml(punto.nombre)}</strong><p>${textoHtml(punto.direccion)}</p><button type="button" class="btn-primary">Ver punto</button>`;
    popup.querySelector('button').addEventListener('click', () => onSelectPunto(punto.id));
    marcador.bindPopup(popup).addTo(capa);
  }
}

export function dibujarOrigen(mapa, coordenadas, etiqueta) {
  return L.circleMarker(coordenadas, {
    radius: 7, color: 'white', weight: 2, fillColor: '#1B365D', fillOpacity: 1
  }).bindTooltip(etiqueta).addTo(mapa);
}

export function dibujarTrayecto(mapa, origen, punto) {
  dibujarOrigen(mapa, origen, 'Campus UCB Norte');
  marcadorPunto(punto).addTo(mapa);
  const linea = L.polyline([origen, [punto.lat, punto.lng]], {
    color: '#1B7A6E', weight: 4, dashArray: '7, 9'
  }).addTo(mapa);
  mapa.fitBounds(linea.getBounds(), { padding: [40, 40], maxZoom: 16 });
}
