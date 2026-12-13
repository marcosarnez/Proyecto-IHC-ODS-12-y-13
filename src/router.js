const RUTAS = new Set(['mapa', 'detalle', 'ruta', 'guia', 'perfil', 'reportar', 'editar']);

class Router {
  constructor() {
    this.oyentes = [];
    this.leerDireccion();
    window.addEventListener('hashchange', () => {
      this.leerDireccion();
      this.actualizar();
    });
  }

  leerDireccion() {
    const [ruta, puntoId] = location.hash.slice(1).split('/');
    this.rutaActual = RUTAS.has(ruta) ? ruta : 'mapa';
    this.parametros = puntoId && /^pto-[a-z0-9-]+$/.test(puntoId) ? { puntoId } : {};
  }

  suscribir(oyente) {
    this.oyentes.push(oyente);
  }

  navegar(ruta, { puntoId } = {}, reemplazar = false) {
    const hash = `#${ruta}${puntoId ? `/${puntoId}` : ''}`;
    if (location.hash !== hash) history[reemplazar ? 'replaceState' : 'pushState'](null, '', hash);
    this.leerDireccion();
    this.actualizar();
  }

  actualizar() {
    for (const oyente of this.oyentes) oyente(this.rutaActual, this.parametros);
  }
}

export const router = new Router();
