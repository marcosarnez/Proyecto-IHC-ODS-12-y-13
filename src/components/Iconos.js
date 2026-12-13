const TRAZOS = {
  marca: '<path d="M19 4c-7 1-13 2-13 9a5 5 0 0 0 5 5c7 0 8-7 8-14Z"/><path d="M4 20c2-3 4-5 10-9"/>',
  corazon: '<path d="M20.8 5.8a5.1 5.1 0 0 0-7.2 0L12 7.3l-1.6-1.5a5.1 5.1 0 1 0-7.2 7.2l1.5 1.6L12 22l7.3-7.4 1.5-1.6a5.1 5.1 0 0 0 0-7.2Z"/>',
  estrella: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2-6.2 3.2 1.2-6.8-5-4.9 6.9-1L12 2Z"/>',
  mapa: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  agregar: '<path d="M12 5v14M5 12h14"/>',
  guia: '<path d="M5 19V5a2 2 0 0 1 2-2h12v18H7a2 2 0 0 1 0-4h12M9 7h6m-6 4h5"/>',
  persona: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>',
  buscar: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  gps: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  flecha: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  volver: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  cerrar: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  lista: '<path d="M9 6h11M9 12h11M9 18h11M4 6h1m-1 6h1m-1 6h1"/>',
  actividad: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  refrescar: '<path d="M20 10a8 8 0 1 0-1.6 7M20 4v6h-6"/>',
  salir: '<path d="M10 21H5V3h5m5 4 5 5-5 5m-5-5h10"/>'
};

export const icono = (nombre, lleno = false) => `<svg class="icono${lleno ? ' icono-lleno' : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[nombre]}</svg>`;
