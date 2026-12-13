import { ESTADOS, MATERIALES, TIPOS_FOTO } from '../../shared/catalogo.js';
import { COORD_UCB } from '../utils/geo.js';
import { icono } from '../components/Iconos.js';
import { aplicarErroresVisuales, validarFormularioReporte } from '../services/validationService.js';
import { limiteFoto } from '../services/authService.js';
import { textoHtml } from '../utils/dom.js';

const leerFoto = (archivo) => new Promise((resolver, rechazar) => {
  const lector = new FileReader();
  lector.onload = () => resolver(lector.result);
  lector.onerror = () => rechazar(new Error('No se pudo leer la imagen. Selecciónala de nuevo.'));
  lector.readAsDataURL(archivo);
});

export function renderReportView(onGuardar, onVolver, { punto, admin = false } = {}) {
  const contenedor = document.createElement('section');
  const maxFoto = limiteFoto();
  const megabytes = maxFoto / (1024 * 1024);
  contenedor.className = admin ? 'report-view-container reporte-admin' : 'report-view-container';
  const titulo = punto ? 'Editar punto' : admin ? 'Nuevo punto' : 'Reportar punto';
  const accion = punto ? 'Guardar cambios' : admin ? 'Crear punto' : 'Publicar reporte';
  contenedor.innerHTML = `
    <div class="page-heading">
      ${admin ? '' : `<button class="btn-back" type="button" data-cancelar-top>${icono('volver')} Volver</button>`}
      <h1 class="text-h1" id="titulo-formulario-punto">${titulo}</h1>
      ${!punto && !admin ? '<p>Agrega un contenedor al mapa de la comunidad.</p>' : ''}
    </div>
    <form id="form-reportar-punto" class="formulario" novalidate>
      <fieldset class="form-section reporte-ubicacion">
        <legend>Ubicación del contenedor</legend>
        <div class="formulario">
          <label class="form-label" for="report-nombre">Nombre del punto</label>
          <input type="text" id="report-nombre" name="nombre" data-campo="nombre" class="form-input" maxlength="100" placeholder="Ej. Punto PET del bloque de aulas" aria-describedby="error-nombre" value="${textoHtml(punto?.nombre)}" required />
          <span class="form-error-msg" data-error="nombre" id="error-nombre"></span>
          <label class="form-label" for="report-direccion">Dirección o referencia</label>
          <input type="text" id="report-direccion" name="direccion" data-campo="direccion" class="form-input" maxlength="180" placeholder="Ej. Patio central, Campus UCB Norte" aria-describedby="error-direccion" value="${textoHtml(punto?.direccion)}" required />
          <span class="form-error-msg" data-error="direccion" id="error-direccion"></span>
          <div class="acciones acciones-coordenadas">
            <button class="btn-secondary" type="button" data-gps>${icono('gps')} Usar mi GPS</button>
            <button class="btn-secondary" type="button" data-campus>Usar ubicación del campus</button>
          </div>
          <div class="campos-coordenadas">
            <div>
              <label class="form-label" for="report-lat">Latitud</label>
              <input class="form-input" id="report-lat" name="lat" data-campo="coordenadas" type="number" step="any" placeholder="-17.6939" value="${punto?.lat ?? ''}" aria-describedby="error-coordenadas" required />
            </div>
            <div>
              <label class="form-label" for="report-lng">Longitud</label>
              <input class="form-input" id="report-lng" name="lng" type="number" step="any" placeholder="-63.1481" value="${punto?.lng ?? ''}" aria-describedby="error-coordenadas" required />
            </div>
          </div>
          <p class="text-caption" role="status" data-gps-estado>Confirma que las coordenadas coinciden con el contenedor.</p>
          <span class="form-error-msg" data-error="coordenadas" id="error-coordenadas"></span>
        </div>
      </fieldset>
      <fieldset class="form-section reporte-materiales">
        <legend>Materiales aceptados</legend>
        <div class="materials-grid">
          ${MATERIALES.map(({ id, nombre }, indice) => `
            <label class="material-checkbox-label">
              <input type="checkbox" name="material" value="${id}" ${indice === 0 ? 'data-campo="materiales"' : ''} aria-describedby="error-materiales" ${punto?.materiales.includes(id) ? 'checked' : ''} />
              <span>${nombre}</span>
            </label>
          `).join('')}
        </div>
        <span class="form-error-msg" data-error="materiales" id="error-materiales"></span>
      </fieldset>
      <fieldset class="form-section reporte-informacion">
        <legend>Información del punto</legend>
        <div class="formulario">
          <label class="form-label" for="report-estado">Condición del contenedor</label>
          <select id="report-estado" name="estado" data-campo="estado" class="form-input" aria-describedby="error-estado">
            ${Object.entries(ESTADOS).map(([id, nombre]) => `<option value="${id}" ${punto?.estado === id ? 'selected' : ''}>${nombre}</option>`).join('')}
          </select>
          <span class="form-error-msg" data-error="estado" id="error-estado"></span>
          <label class="form-label" for="report-horario">Horario (opcional)</label>
          <input class="form-input" id="report-horario" name="horario" data-campo="horario" maxlength="120" value="${textoHtml(punto?.horario)}" aria-describedby="error-horario" />
          <span class="form-error-msg" data-error="horario" id="error-horario"></span>
          <label class="form-label" for="report-detalles">Indicaciones (opcional)</label>
          <textarea class="form-input" id="report-detalles" name="detalles" data-campo="detalles" rows="3" maxlength="500" aria-describedby="error-detalles">${textoHtml(punto?.detalles)}</textarea>
          <span class="form-error-msg" data-error="detalles" id="error-detalles"></span>
          ${admin ? `
            <label class="check-line"><input type="checkbox" name="abierto" ${punto?.abierto === false ? '' : 'checked'} /> Abierto al público</label>
            <label class="check-line"><input type="checkbox" name="verificado" ${punto?.verificadoUCB ? 'checked' : ''} /> Ubicación verificada</label>
          ` : ''}
        </div>
      </fieldset>
      <fieldset class="form-section reporte-evidencia">
        <legend>Foto del contenedor (opcional)</legend>
        <label class="sr-only" for="report-foto">Seleccionar foto</label>
        <input class="form-input input-foto" id="report-foto" type="file" accept="image/jpeg,image/png,image/webp" data-campo="foto" aria-describedby="foto-ayuda error-foto" />
        <p class="text-caption" id="foto-ayuda">JPG, PNG o WebP de hasta ${megabytes} MB. La foto se verá en el mapa.</p>
        <span class="form-error-msg" data-error="foto" id="error-foto" role="alert"></span>
        <img class="foto-reporte" data-foto-preview alt="Vista previa del contenedor" hidden />
        <button class="btn-secondary" type="button" data-quitar-foto hidden>Quitar foto</button>
      </fieldset>
      <p class="form-error-msg" data-error-general role="alert"></p>
      <p class="sr-only" data-guardando role="status"></p>
      <div class="acciones form-acciones">
        <button class="btn-primary" type="submit">${accion}</button>
        <button class="btn-secondary" type="button" data-cancelar>Cancelar</button>
      </div>
    </form>
  `;
  const formulario = contenedor.querySelector('form');
  const campos = formulario.elements;
  const estadoGps = contenedor.querySelector('[data-gps-estado]');
  const inputFoto = contenedor.querySelector('#report-foto');
  const vistaFoto = contenedor.querySelector('[data-foto-preview]');
  const quitarFoto = contenedor.querySelector('[data-quitar-foto]');
  const botonGuardar = formulario.querySelector('[type="submit"]');
  const botonesCancelar = [...contenedor.querySelectorAll('[data-cancelar], [data-cancelar-top]')];
  const botonGps = contenedor.querySelector('[data-gps]');
  const errorGeneral = contenedor.querySelector('[data-error-general]');
  let foto;
  let leyendoFoto = false;
  let guardando = false;
  let revisionFoto = 0;
  const solicitud = crypto.randomUUID();
  const fotoActual = punto?.tieneFoto ? `/api/puntos/${punto.id}/foto?v=${punto.version}` : '';

  const actualizarFoto = () => {
    const src = foto === undefined ? fotoActual : foto;
    vistaFoto.hidden = !src;
    quitarFoto.hidden = !src;
    if (src) vistaFoto.src = src;
    else vistaFoto.removeAttribute('src');
  };
  actualizarFoto();
  for (const boton of botonesCancelar) boton.addEventListener('click', onVolver);

  function fijarCoordenadas([lat, lng], mensaje) {
    campos.lat.value = lat;
    campos.lng.value = lng;
    estadoGps.textContent = mensaje;
    const error = formulario.querySelector('#error-coordenadas');
    error.textContent = '';
    error.classList.remove('visible');
    campos.lat.removeAttribute('aria-invalid');
  }
  contenedor.querySelector('[data-campus]').addEventListener('click', () => {
    fijarCoordenadas(COORD_UCB, 'Ubicación de referencia del Campus UCB Norte seleccionada.');
  });
  botonGps.addEventListener('click', () => {
    if (!navigator.geolocation) {
      estadoGps.textContent = 'Este navegador no ofrece GPS. Puedes introducir las coordenadas.';
      return;
    }
    botonGps.disabled = true;
    estadoGps.textContent = 'Buscando tu ubicación…';
    navigator.geolocation.getCurrentPosition(posicion => {
      fijarCoordenadas([posicion.coords.latitude.toFixed(6), posicion.coords.longitude.toFixed(6)], 'Ubicación obtenida por GPS.');
      botonGps.disabled = false;
    }, () => {
      estadoGps.textContent = 'No se obtuvo la ubicación. Introduce las coordenadas o usa la referencia del campus.';
      botonGps.disabled = false;
    }, { timeout: 7000 });
  });

  inputFoto.addEventListener('change', async () => {
    const archivo = inputFoto.files[0];
    if (!archivo) return;
    const revision = ++revisionFoto;
    const error = formulario.querySelector('#error-foto');
    error.classList.remove('visible');
    error.textContent = '';
    leyendoFoto = botonGuardar.disabled = true;
    try {
      if (!TIPOS_FOTO.includes(archivo.type) || archivo.size > maxFoto) throw new Error(`Selecciona JPG, PNG o WebP de hasta ${megabytes} MB.`);
      const nuevaFoto = await leerFoto(archivo);
      if (revision !== revisionFoto) return;
      foto = nuevaFoto;
      actualizarFoto();
    } catch (fallo) {
      if (revision !== revisionFoto) return;
      error.textContent = fallo.message;
      error.classList.add('visible');
      inputFoto.value = '';
    } finally {
      if (revision === revisionFoto) leyendoFoto = botonGuardar.disabled = false;
    }
  });
  quitarFoto.addEventListener('click', () => {
    revisionFoto++;
    leyendoFoto = botonGuardar.disabled = false;
    foto = null;
    inputFoto.value = '';
    actualizarFoto();
  });

  formulario.addEventListener('submit', async evento => {
    evento.preventDefault();
    if (guardando || leyendoFoto) return;
    const datos = {
      nombre: campos.nombre.value,
      direccion: campos.direccion.value,
      lat: campos.lat.valueAsNumber,
      lng: campos.lng.valueAsNumber,
      estado: campos.estado.value,
      horario: campos.horario.value,
      detalles: campos.detalles.value,
      materiales: new FormData(formulario).getAll('material'),
      version: punto?.version,
      solicitud,
      foto,
      desdePanel: admin,
      abierto: campos.abierto?.checked,
      verificadoUCB: campos.verificado?.checked
    };
    errorGeneral.classList.remove('visible');
    const { esValido, errores } = validarFormularioReporte(datos);
    aplicarErroresVisuales(formulario, errores);
    if (!esValido) {
      errorGeneral.textContent = 'Revisa los campos indicados antes de guardar.';
      errorGeneral.classList.add('visible');
      return;
    }
    guardando = botonGuardar.disabled = true;
    botonesCancelar.forEach(boton => { boton.disabled = true; });
    const dialogo = contenedor.closest('dialog');
    if (dialogo) dialogo.dataset.ocupado = 'true';
    botonGuardar.textContent = 'Guardando…';
    const progreso = formulario.querySelector('[data-guardando]');
    progreso.textContent = 'Guardando el punto.';
    try {
      await onGuardar(datos);
    } catch (fallo) {
      aplicarErroresVisuales(formulario, fallo.campos || {});
      errorGeneral.textContent = fallo.message;
      errorGeneral.classList.add('visible');
    } finally {
      guardando = botonGuardar.disabled = false;
      botonesCancelar.forEach(boton => { boton.disabled = false; });
      if (dialogo) dialogo.dataset.ocupado = 'false';
      botonGuardar.textContent = accion;
      progreso.textContent = '';
    }
  });
  return contenedor;
}
