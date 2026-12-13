import 'leaflet/dist/leaflet.css';
import './styles/main.css';
import { renderHeader, renderMarca } from './components/Header.js';
import { renderBottomNav } from './components/BottomNav.js';
import { icono } from './components/Iconos.js';
import { mostrarLogin } from './components/LoginModal.js';
import { mostrarToast } from './components/Toast.js';
import { router } from './router.js';
import { renderMapView } from './views/MapView.js';
import { renderDetailView } from './views/DetailView.js';
import { renderRouteView } from './views/RouteView.js';
import { renderGuiaView } from './views/GuiaView.js';
import { renderPerfilView } from './views/PerfilView.js';
import { renderReportView } from './views/ReportView.js';
import { mostrarReportePublicado } from './views/SuccessModal.js';
import { cargarSesion, cerrarSesion, getSesionActual, modoDemo } from './services/authService.js';
import { cargarFavoritos, cargarPuntos, getPuntos, guardarPunto } from './utils/storage.js';

const root = document.getElementById('app');
root.innerHTML = `
  <div class="app-container">
    <aside class="app-rail">
      <a class="brand-section rail-marca" href="#mapa" aria-label="EcoReport, mapa">${renderMarca()}</a>
      <div id="nav-container"></div>
      <a class="nav-item rail-admin" href="/admin/">${icono('lista')} Administración web</a>
    </aside>
    <div class="app-workspace">
      <div id="header-container"></div>
      <main class="app-main" id="main-view-content">
        <p class="estado-lista" role="status">Cargando EcoReport…</p>
      </main>
    </div>
  </div>
`;
const principal = root.querySelector('main');
const header = root.querySelector('#header-container');
const nav = root.querySelector('#nav-container');
let desmontar;
let avisoConexion = '';

function renderizarEncabezado() {
  const usuario = getSesionActual();
  header.innerHTML = renderHeader(usuario);
  header.querySelector('#btn-header-profile').addEventListener('click', () => usuario ? router.navegar('perfil') : ingresar());
}

async function sincronizarDatos() {
  const [puntos, favoritos] = await Promise.allSettled([cargarPuntos(), cargarFavoritos()]);
  avisoConexion = puntos.status === 'rejected' ? 'El servidor no está disponible. Puedes explorar los puntos de referencia.' : '';
  if (favoritos.status === 'rejected') mostrarToast('No se pudieron cargar los favoritos de tu cuenta.', 'advertencia');
}

function ingresar() {
  mostrarLogin(async () => {
    await sincronizarDatos();
    router.actualizar();
    mostrarToast(modoDemo() ? 'Sesión de demostración iniciada.' : 'Sesión iniciada. Correo UCB verificado.');
  });
}

async function salir() {
  await cerrarSesion();
  await sincronizarDatos();
  router.navegar('mapa', {}, true);
  mostrarToast('Sesión cerrada. Estás explorando como invitado.');
}

function estadoVista(titulo, contenido) {
  const vista = document.createElement('section');
  vista.className = 'estado-vista';
  vista.innerHTML = `<h1 class="text-h1">${titulo}</h1>${contenido}`;
  return vista;
}

function reporte(punto) {
  if (!getSesionActual()) {
    const acceso = estadoVista('Reportar punto', `
      <p class="text-body">Verifica tu correo UCB para publicar o actualizar un punto de acopio.</p>
      <div class="acciones"><button class="btn-primary" type="button">Ingresar con correo UCB</button>
      <a class="btn-secondary" href="#mapa">Volver al mapa</a></div>
    `);
    acceso.querySelector('button').addEventListener('click', ingresar);
    return acceso;
  }
  const onVolver = () => router.navegar(punto ? 'perfil' : 'mapa');
  return renderReportView(async (datos) => {
    const resultado = await guardarPunto(datos, punto?.id);
    if (punto) {
      router.navegar('detalle', { puntoId: punto.id });
      mostrarToast('Cambios guardados en el mapa.');
      return;
    }
    router.navegar('detalle', { puntoId: resultado.punto.id });
    mostrarReportePublicado(resultado, id => router.navegar('detalle', { puntoId: id }), () => router.navegar('mapa'));
  }, onVolver, { punto });
}

function renderizarVista(ruta, { puntoId }) {
  desmontar?.();
  desmontar = undefined;
  principal.replaceChildren();
  principal.dataset.vista = ruta;
  renderizarEncabezado();
  const tab = { detalle: 'mapa', ruta: 'mapa', editar: 'perfil' }[ruta] || ruta;
  nav.innerHTML = renderBottomNav(tab);
  const punto = puntoId ? getPuntos().find(fila => fila.id === puntoId) : null;
  let vista;
  if (['editar', 'detalle', 'ruta'].includes(ruta) && !punto) {
    vista = estadoVista('Punto no disponible', '<p class="text-body">Actualiza el mapa para consultar los puntos publicados.</p><a class="btn-primary" href="#mapa">Volver al mapa</a>');
  } else {
    switch (ruta) {
      case 'detalle':
        vista = renderDetailView(punto);
        break;
      case 'ruta':
        vista = renderRouteView(punto, () => router.navegar('mapa'));
        break;
      case 'guia':
        vista = renderGuiaView({ usuario: getSesionActual(), onIngresar: ingresar, onGuardado: renderizarEncabezado });
        break;
      case 'perfil':
        vista = renderPerfilView({ onIngresar: ingresar, onSalir: salir, onActualizar: () => router.actualizar() });
        break;
      case 'reportar':
        vista = reporte();
        break;
      case 'editar':
        vista = getSesionActual() && !punto.propio
          ? estadoVista('Edición restringida', '<p class="text-body">Puedes editar los puntos publicados con tu cuenta.</p><a class="btn-primary" href="#perfil">Ir a mi perfil</a>')
          : reporte(punto);
        break;
      default:
        vista = renderMapView(id => router.navegar('detalle', { puntoId: id }), async () => {
          await cargarPuntos();
          avisoConexion = '';
          principal.querySelector('.aviso-conexion')?.remove();
        });
    }
  }

  if (avisoConexion) {
    const aviso = document.createElement('p');
    aviso.className = 'aviso-conexion';
    aviso.setAttribute('role', 'status');
    aviso.textContent = avisoConexion;
    principal.append(aviso);
  }
  principal.append(vista.elemento || vista);
  vista.montar?.();
  desmontar = vista.desmontar;
}

renderizarEncabezado();
try {
  await cargarSesion();
} catch {
  avisoConexion = 'El servidor no está disponible. Puedes explorar los puntos de referencia.';
}
await sincronizarDatos();
router.suscribir(renderizarVista);
router.actualizar();

if (new URLSearchParams(location.search).get('salida') === '1') {
  history.replaceState(null, '', location.pathname + location.hash);
  mostrarToast('Sesión cerrada. Estás explorando como invitado.');
}
