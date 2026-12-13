import { MATERIALES } from '../../shared/catalogo.js';
import { textoHtml } from '../utils/dom.js';
import { icono } from './Iconos.js';

export function renderFilterBar(filtro, busqueda) {
  return `
    <div class="search-filter-section">
      <label class="search-input-wrapper">
        ${icono('buscar')}
        <span class="sr-only">Buscar puntos de acopio</span>
        <input type="search" class="search-input" placeholder="Busca un punto o dirección" value="${textoHtml(busqueda)}" autocomplete="off" />
      </label>
      <div class="filter-bar" role="group" aria-label="Filtrar por material">
        ${[{ id: 'todos', nombre: 'Todos' }, ...MATERIALES].map(({ id, nombre }) => `
          <button class="filter-chip ${filtro === id ? 'active' : ''}" type="button" data-filter="${id}" aria-pressed="${filtro === id}">${nombre}</button>
        `).join('')}
      </div>
    </div>
  `;
}

export function initFilterBarEvents(contenedor, onFiltro, onBusqueda) {
  const controles = [...contenedor.querySelectorAll('[data-filter]')];
  controles.forEach(boton => {
    boton.addEventListener('click', () => {
      controles.forEach(control => {
        control.classList.toggle('active', control === boton);
        control.setAttribute('aria-pressed', String(control === boton));
      });
      onFiltro(boton.dataset.filter);
    });
  });
  contenedor.querySelector('input[type="search"]').addEventListener('input', evento => onBusqueda(evento.target.value));
}
