import { icono } from '../components/Iconos.js';
import { confirmarEliminacion } from '../components/Dialogo.js';
import { mostrarToast } from '../components/Toast.js';
import { getSesionActual } from '../services/authService.js';
import { cambiarFavorito, datosLegados, eliminarPunto, getFavoritos, getPuntos, importarDatosLocales } from '../utils/storage.js';
import { textoHtml } from '../utils/dom.js';

export function renderPerfilView({ onIngresar, onSalir, onActualizar }) {
  const contenedor = document.createElement('section');
  contenedor.className = 'profile-view-container';
  const usuario = getSesionActual();
  const favoritos = getPuntos().filter(punto => getFavoritos().includes(punto.id));
  const propios = usuario ? getPuntos().filter(punto => punto.propio && punto.origen === 'comunidad') : [];
  const legado = usuario ? datosLegados() : { puntos: [], favoritos: [] };

  contenedor.innerHTML = `
    <div class="page-heading">
      <h1 class="text-h1">Mi perfil</h1>
      ${usuario ? `<p>${textoHtml(usuario.email)}</p>` : '<p>Estás explorando como invitado.</p>'}
    </div>
    <section class="profile-card perfil-cuenta">
      ${usuario ? `
        <div>
          <h2 class="text-h2">${textoHtml(usuario.nombre)}</h2>
          <p class="text-body premio">${icono('estrella', true)} ${usuario.ecoPuntos} EcoPuntos</p>
        </div>
        <div class="acciones">
          ${usuario.rol === 'admin' ? '<a class="btn-primary" href="/admin/">Abrir panel web</a>' : ''}
          <button class="btn-secondary" type="button" data-salir>${icono('salir')} Cerrar sesión</button>
        </div>
      ` : `
        <h2 class="text-h2">Tu cuenta UCB</h2>
        <p class="text-body">Ingresa para publicar puntos y guardar tus favoritos en tu cuenta.</p>
        <button class="btn-primary" type="button" data-ingresar>Ingresar con correo UCB</button>
      `}
    </section>
    ${usuario?.impacto?.depositos ? `
      <section class="profile-card perfil-depositos">
        <h2 class="text-h2">Depósitos registrados</h2>
        <p class="text-body">${usuario.impacto.depositos} depósitos · ${usuario.impacto.kg.toFixed(2)} kg estimados · ${usuario.impacto.co2.toFixed(2)} kg de CO₂ estimados.</p>
      </section>
    ` : ''}
    <section class="profile-card perfil-favoritos" aria-labelledby="titulo-favoritos">
      <h2 class="text-h2 titulo-icono" id="titulo-favoritos">${icono('corazon')} Favoritos <span class="conteo">${favoritos.length}</span></h2>
      ${favoritos.length ? favoritos.map(punto => `
        <div class="perfil-fila">
          <a href="#detalle/${punto.id}">${textoHtml(punto.nombre)}</a>
          <button class="btn-icono favorito-activo" type="button" data-quitar-favorito="${punto.id}" aria-label="Quitar de favoritos">${icono('corazon', true)}</button>
          <p>${textoHtml(punto.direccion)}</p>
        </div>
      `).join('') : '<p class="text-body">Guarda puntos desde el mapa para encontrarlos aquí.</p>'}
    </section>
    ${usuario ? `
      <section class="profile-card perfil-reportes" aria-labelledby="titulo-mis-reportes">
        <h2 class="text-h2" id="titulo-mis-reportes">Mis reportes <span class="conteo">${propios.length}</span></h2>
        ${propios.length ? propios.map(punto => `
          <div class="perfil-fila perfil-fila-reporte">
            <a href="#detalle/${punto.id}">${textoHtml(punto.nombre)}</a>
            <p>${textoHtml(punto.direccion)}</p>
            <div class="acciones">
              <a class="btn-secondary" href="#editar/${punto.id}">Editar</a>
              <button class="btn-danger-sec" type="button" data-eliminar="${punto.id}">Eliminar</button>
            </div>
          </div>
        `).join('') : '<p class="text-body">Tus puntos publicados aparecerán aquí.</p><a class="btn-secondary" href="#reportar">Reportar punto</a>'}
      </section>
    ` : ''}
    ${legado.puntos.length || legado.favoritos.length ? `
      <section class="profile-card perfil-importar">
        <h2 class="text-h2">Datos de la versión anterior</h2>
        <p class="text-body">Encontramos ${legado.puntos.length} reportes y ${legado.favoritos.length} favoritos de este navegador. Si son tuyos, puedes copiarlos a tu cuenta.</p>
        <button class="btn-secondary" type="button" data-importar>Importar mis datos locales</button>
      </section>
    ` : ''}
    ${usuario?.rol !== 'admin' ? `<a class="perfil-admin-link" href="/admin/">Administración web ${icono('flecha')}</a>` : ''}
  `;
  contenedor.querySelector('[data-ingresar]')?.addEventListener('click', onIngresar);
  const salir = contenedor.querySelector('[data-salir]');
  salir?.addEventListener('click', async () => {
    salir.disabled = true;
    salir.textContent = 'Cerrando sesión…';
    try {
      await onSalir();
    } catch (error) {
      mostrarToast(error.message, 'error');
      salir.disabled = false;
      salir.innerHTML = `${icono('salir')} Cerrar sesión`;
    }
  });
  for (const boton of contenedor.querySelectorAll('[data-quitar-favorito]')) {
    boton.addEventListener('click', async () => {
      boton.disabled = true;
      try {
        await cambiarFavorito(boton.dataset.quitarFavorito, false);
        if (contenedor.isConnected) onActualizar();
        mostrarToast('Punto retirado de favoritos.');
      } catch (error) {
        mostrarToast(error.message, 'error');
      } finally {
        boton.disabled = false;
      }
    });
  }
  for (const boton of contenedor.querySelectorAll('[data-eliminar]')) {
    const punto = propios.find(fila => fila.id === boton.dataset.eliminar);
    boton.addEventListener('click', () => confirmarEliminacion(punto.nombre, async () => {
      await eliminarPunto(punto);
      onActualizar();
      mostrarToast('Punto eliminado del mapa.');
    }));
  }
  const importar = contenedor.querySelector('[data-importar]');
  importar?.addEventListener('click', async () => {
    importar.disabled = true;
    importar.textContent = 'Importando…';
    try {
      const resultado = await importarDatosLocales();
      const aviso = resultado.omitidos.length ? ` Se omitieron ${resultado.omitidos.length} reportes con datos incompatibles o eliminados.` : '';
      mostrarToast(`Copiados ${resultado.guardados} reportes y ${resultado.favoritos} favoritos.${aviso}`, resultado.omitidos.length ? 'advertencia' : 'exito', 7000);
    } catch (error) {
      mostrarToast(error.message, 'error');
    } finally {
      if (contenedor.isConnected) onActualizar();
    }
  });
  return contenedor;
}
