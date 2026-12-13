import { ESTADOS, MATERIALES } from '../../shared/catalogo.js';
import { cambiarFavorito, esFavorito } from '../utils/storage.js';
import { formatearDistancia, formatearTiempo } from '../utils/formatters.js';
import { calcularDistanciaHaversine, calcularTiempoCaminata, COORD_UCB } from '../utils/geo.js';
import { textoHtml } from '../utils/dom.js';
import { icono } from '../components/Iconos.js';
import { mostrarToast } from '../components/Toast.js';
import { centrarEnPunto, crearMapa } from '../components/Map.js';

export function renderDetailView(punto) {
  const contenedor = document.createElement('section');
  contenedor.className = 'detail-view-container';
  const distancia = calcularDistanciaHaversine(COORD_UCB, [punto.lat, punto.lng]);
  const favorito = esFavorito(punto.id);
  let mapa;
  contenedor.innerHTML = `
    <div class="page-heading">
      <a class="btn-back" href="#mapa">${icono('volver')} Volver al mapa</a>
      <h1 class="text-h1">${textoHtml(punto.nombre)}</h1>
      <p>${textoHtml(punto.direccion)}</p>
    </div>
    <div class="detalle-distribucion">
    <div class="detalle-informacion">
    <div class="detail-info detail-card">
      <span class="estado-chip">${ESTADOS[punto.estado]}</span>
      ${punto.verificadoUCB ? '<span class="estado-chip verificado">Ubicación verificada</span>' : '<span class="estado-chip">Ubicación por verificar</span>'}
      <span class="estado-chip">${punto.abierto ? 'Acceso habilitado' : 'Cerrado temporalmente'}</span>
    </div>
    ${punto.tieneFoto ? `<img class="foto-detalle" src="/api/puntos/${punto.id}/foto?v=${punto.version}" alt="Foto del contenedor" />` : ''}
    <section class="detail-card">
      <h2 class="text-h2">Materiales aceptados</h2>
      <ul class="lista-materiales">
        ${MATERIALES.filter(material => punto.materiales.includes(material.id)).map(material => `
          <li>${icono('check')} <strong>${material.nombre}</strong><span>${material.subtipos}</span></li>
        `).join('')}
      </ul>
    </section>
    <section class="detail-card">
      <h2 class="text-h2">Horario e indicaciones</h2>
      <p class="text-body">${textoHtml(punto.horario || 'Horario sin confirmar.')}</p>
      ${punto.detalles ? `<p class="text-body">${textoHtml(punto.detalles)}</p>` : ''}
    </section>
    </div>
    <aside class="detail-card detalle-ubicacion" aria-labelledby="detalle-ubicacion">
      <h2 class="text-h2" id="detalle-ubicacion">Ubicación del punto</h2>
      <div class="map-card detalle-mini-mapa">
        <div class="detalle-mapa-lienzo" aria-label="Mapa de la ubicación del contenedor"></div>
        <p class="mapa-aviso" data-base-mapa hidden>Puedes consultar la dirección en el encabezado.</p>
      </div>
      <p class="text-caption">Desde el campus: ${formatearDistancia(distancia)} en línea recta · ${formatearTiempo(calcularTiempoCaminata(distancia))} estimados.</p>
    <div class="acciones">
      <a class="btn-primary" href="#ruta/${punto.id}">Cómo llegar ${icono('flecha')}</a>
      <button class="btn-secondary" id="btn-toggle-fav" type="button" aria-pressed="${favorito}">
        ${icono('corazon', favorito)} <span>${favorito ? 'En favoritos' : 'Guardar en favoritos'}</span>
      </button>
      ${punto.propio && punto.origen === 'comunidad' ? `<a class="btn-secondary" href="#editar/${punto.id}">Editar mi reporte</a>` : ''}
    </div>
    </aside>
    </div>
  `;
  const boton = contenedor.querySelector('#btn-toggle-fav');
  boton.addEventListener('click', async () => {
    const guardado = !esFavorito(punto.id);
    boton.disabled = true;
    try {
      await cambiarFavorito(punto.id, guardado);
      boton.setAttribute('aria-pressed', String(guardado));
      boton.innerHTML = `${icono('corazon', guardado)} <span>${guardado ? 'En favoritos' : 'Guardar en favoritos'}</span>`;
      mostrarToast(guardado ? 'Punto guardado en favoritos.' : 'Punto retirado de favoritos.');
    } catch (error) {
      mostrarToast(error.message, 'error');
    } finally {
      boton.disabled = false;
    }
  });
  return {
    elemento: contenedor,
    montar() {
      mapa = crearMapa(contenedor.querySelector('.detalle-mapa-lienzo'), contenedor.querySelector('[data-base-mapa]'));
      centrarEnPunto(mapa, punto);
    },
    desmontar: () => mapa?.remove()
  };
}
