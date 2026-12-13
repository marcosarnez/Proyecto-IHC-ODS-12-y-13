import { icono } from './Iconos.js';

export function renderMarca() {
  return `<span class="brand-logo">${icono('marca')}</span><span class="brand-title">EcoReport</span>`;
}

export function renderHeader(usuario) {
  return `
    <header class="app-header">
      <a class="brand-section" href="#mapa" aria-label="EcoReport, mapa">${renderMarca()}</a>
      <button class="user-badge" type="button" id="btn-header-profile">
        ${usuario ? `${icono('estrella', true)} <span>${usuario.ecoPuntos} <span class="badge-unidad">EcoPuntos</span></span>` : 'Ingresar'}
      </button>
    </header>
  `;
}
