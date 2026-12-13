import { icono } from './Iconos.js';

const TABS = [
  ['mapa', 'Mapa', 'mapa'],
  ['reportar', 'Reportar', 'agregar'],
  ['guia', 'Guía', 'guia'],
  ['perfil', 'Perfil', 'persona']
];

export function renderBottomNav(vistaActiva) {
  return `
    <nav class="app-nav" aria-label="Navegación principal">
      ${TABS.map(([id, etiqueta, simbolo]) => `
        <a class="nav-item ${vistaActiva === id ? 'active' : ''}" href="#${id}" ${vistaActiva === id ? 'aria-current="page"' : ''}>
          ${icono(simbolo)}
          <span>${etiqueta}</span>
        </a>
      `).join('')}
    </nav>
  `;
}
