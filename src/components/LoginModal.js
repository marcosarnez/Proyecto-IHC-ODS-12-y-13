import { MIN_CONTRASENA, MAX_CONTRASENA, validarAccesoEstudiante } from '../../shared/validacion.js';
import {
  demoConClave, esCorreoUCBValido, ingresarEstudiante, modoDemo, registrarEstudiante, solicitarCodigo, verificarCodigo
} from '../services/authService.js';
import { aplicarErroresVisuales } from '../services/validationService.js';
import { abrirDialogo } from './Dialogo.js';
import { icono } from './Iconos.js';

function prepararDialogo(titulo, descripcion, formularios) {
  const modal = document.createElement('dialog');
  modal.className = 'dialogo dialogo-acceso';
  modal.id = 'acceso-ucb';
  modal.setAttribute('aria-labelledby', 'titulo-acceso');
  modal.setAttribute('aria-describedby', 'acceso-descripcion');
  modal.innerHTML = `
    <div class="dialogo-encabezado">
      <h2 class="text-h2" id="titulo-acceso">${titulo}</h2>
      <button class="btn-icono" type="button" aria-label="Cerrar acceso" data-cerrar>${icono('cerrar')}</button>
    </div>
    <p class="text-body" id="acceso-descripcion">${descripcion}</p>
    ${formularios}
    <p class="form-error-msg" id="error-acceso" role="alert"></p>
    <p class="sr-only" role="status" data-acceso-estado></p>
  `;
  const error = modal.querySelector('#error-acceso');
  const estado = modal.querySelector('[data-acceso-estado]');
  const cerrar = modal.querySelector('[data-cerrar]');
  cerrar.addEventListener('click', () => modal.close());

  function feedback(mensaje = '') {
    error.textContent = mensaje;
    error.classList.toggle('visible', Boolean(mensaje));
  }

  async function ejecutar(form, etiqueta, accion) {
    const controles = [...form.elements, cerrar].filter(control => !control.disabled);
    const boton = form.querySelector('[type="submit"]');
    const texto = boton.textContent;
    modal.dataset.ocupado = 'true';
    controles.forEach(control => { control.disabled = true; });
    boton.textContent = etiqueta;
    estado.textContent = etiqueta;
    feedback();
    try {
      return await accion();
    } catch (fallo) {
      feedback(fallo.message);
      return fallo;
    } finally {
      modal.dataset.ocupado = 'false';
      controles.forEach(control => { control.disabled = false; });
      boton.textContent = texto;
      estado.textContent = '';
    }
  }

  return { modal, feedback, ejecutar };
}

export function mostrarLogin(onLoginExitoso, { admin = false } = {}) {
  if (document.getElementById('acceso-ucb')) return;
  if (admin) {
    mostrarAccesoConCodigo(onLoginExitoso, true);
    return;
  }

  const descripcionIngreso = 'Ingresa con tu correo @ucb.edu.bo y tu contraseña de EcoReport.';
  const { modal, feedback, ejecutar } = prepararDialogo('Ingresar a EcoReport', descripcionIngreso, `
    <form class="formulario" id="form-cuenta-ucb" novalidate>
      <div class="formulario" data-nombre-cuenta hidden>
        <label class="form-label" for="cuenta-nombre">Nombre</label>
        <input class="form-input" id="cuenta-nombre" name="nombre" data-campo="nombre" autocomplete="name" maxlength="80" aria-describedby="error-cuenta-nombre" required disabled />
        <span class="form-error-msg" id="error-cuenta-nombre" data-error="nombre"></span>
      </div>
      <label class="form-label" for="cuenta-email">Correo institucional</label>
      <input class="form-input" id="cuenta-email" name="email" data-campo="email" type="email" placeholder="usuario@ucb.edu.bo" autocomplete="username" maxlength="90" aria-describedby="error-cuenta-email" required autofocus />
      <span class="form-error-msg" id="error-cuenta-email" data-error="email"></span>
      <label class="form-label" for="cuenta-contrasena">Contraseña de EcoReport</label>
      <input class="form-input" id="cuenta-contrasena" name="contrasena" data-campo="contrasena" type="password" autocomplete="current-password" maxlength="${MAX_CONTRASENA * 2}" aria-describedby="ayuda-cuenta-contrasena error-cuenta-contrasena" required />
      <p class="text-caption" id="ayuda-cuenta-contrasena" hidden>Usa al menos ${MIN_CONTRASENA} caracteres.</p>
      <span class="form-error-msg" id="error-cuenta-contrasena" data-error="contrasena"></span>
      <button class="btn-primary" type="submit">Ingresar</button>
      <button class="btn-secondary" type="button" data-cambiar-modo>Crear cuenta</button>
      <button class="btn-back" type="button" data-usar-codigo>${modoDemo() ? 'Acceso de prueba' : 'Acceso con código'}</button>
    </form>
  `);
  const formulario = modal.querySelector('form');
  const { nombre, email, contrasena } = formulario.elements;
  const cambiar = formulario.querySelector('[data-cambiar-modo]');
  let registro = false;

  cambiar.addEventListener('click', () => {
    registro = !registro;
    formulario.querySelector('[data-nombre-cuenta]').hidden = !registro;
    modal.querySelector('#ayuda-cuenta-contrasena').hidden = !registro;
    nombre.disabled = !registro;
    contrasena.autocomplete = registro ? 'new-password' : 'current-password';
    contrasena.value = '';
    modal.querySelector('#titulo-acceso').textContent = registro ? 'Crear cuenta en EcoReport' : 'Ingresar a EcoReport';
    modal.querySelector('#acceso-descripcion').textContent = registro
      ? 'Usa tu correo @ucb.edu.bo y crea una contraseña exclusiva para EcoReport.'
      : descripcionIngreso;
    formulario.querySelector('[type="submit"]').textContent = registro ? 'Crear cuenta' : 'Ingresar';
    cambiar.textContent = registro ? 'Ya tengo cuenta' : 'Crear cuenta';
    aplicarErroresVisuales(formulario, {});
    feedback();
    (registro ? nombre : email).focus();
  });

  formulario.querySelector('[data-usar-codigo]').addEventListener('click', () => {
    modal.addEventListener('close', () => mostrarAccesoConCodigo(onLoginExitoso, false), { once: true });
    modal.close();
  });

  formulario.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    const entrada = { nombre: nombre.value, email: email.value, contrasena: contrasena.value };
    const { errores } = validarAccesoEstudiante(entrada, registro);
    aplicarErroresVisuales(formulario, errores);
    feedback();
    if (Object.keys(errores).length) return;
    const enviar = registro ? registrarEstudiante : ingresarEstudiante;
    const resultado = await ejecutar(formulario, registro ? 'Creando cuenta…' : 'Ingresando…', () => enviar(entrada));
    if (resultado instanceof Error) return aplicarErroresVisuales(formulario, resultado.campos || {});
    contrasena.value = '';
    modal.close();
    onLoginExitoso(resultado);
  });
  abrirDialogo(modal);
}

function mostrarAccesoConCodigo(onLoginExitoso, admin) {
  const titulo = admin ? 'Ingresar al panel' : modoDemo() ? 'Acceso de prueba' : 'Acceso con código';
  const texto = modoDemo() ? 'Usa la cuenta de prueba para solicitar un código de acceso.'
    : 'Solicita un código para confirmar tu correo @ucb.edu.bo.';
  const { modal, feedback, ejecutar } = prepararDialogo(titulo, texto, `
    <form class="formulario" id="form-solicitar-codigo" novalidate>
      <label class="form-label" for="login-nombre">Nombre</label>
      <input class="form-input" id="login-nombre" name="nombre" data-campo="nombre" aria-describedby="error-login-nombre" autocomplete="name" maxlength="80" required autofocus />
      <span class="form-error-msg" id="error-login-nombre" data-error="nombre"></span>
      <label class="form-label" for="login-email">Correo institucional</label>
      <input class="form-input" id="login-email" name="email" data-campo="email" aria-describedby="error-login-email" type="email" placeholder="usuario@ucb.edu.bo" autocomplete="email" maxlength="90" required />
      <span class="form-error-msg" id="error-login-email" data-error="email"></span>
      ${demoConClave() ? `
        <label class="form-label" for="login-clave-demo">Clave de la demo</label>
        <input class="form-input" id="login-clave-demo" name="claveDemo" data-campo="claveDemo" aria-describedby="error-login-clave" type="password" autocomplete="off" maxlength="120" required />
        <span class="form-error-msg" id="error-login-clave" data-error="claveDemo"></span>
      ` : ''}
      <button class="btn-primary" type="submit">Solicitar código</button>
      ${modoDemo() ? '<button class="btn-secondary" type="button" data-demo>Usar cuenta de prueba</button>' : ''}
    </form>
    <form class="formulario" id="form-verificar-codigo" novalidate hidden>
      <div class="bandeja-demo" data-bandeja hidden><span>Bandeja de prueba</span><strong data-codigo-demo></strong></div>
      <label class="form-label" for="login-codigo">Código de 6 dígitos</label>
      <input class="form-input codigo-acceso" id="login-codigo" name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required />
      <button class="btn-primary" type="submit">Verificar e ingresar</button>
      <button class="btn-secondary" type="button" data-otro>Solicitar otro código</button>
    </form>
  `);
  const solicitar = modal.querySelector('#form-solicitar-codigo');
  const verificar = modal.querySelector('#form-verificar-codigo');
  const descripcion = modal.querySelector('#acceso-descripcion');
  const inicioDescripcion = descripcion.textContent;
  let solicitud;

  solicitar.querySelector('[data-demo]')?.addEventListener('click', () => {
    solicitar.elements.nombre.value = admin ? 'Administrador de prueba' : 'Estudiante de prueba';
    solicitar.elements.email.value = admin ? 'admin.demo@ucb.edu.bo' : 'estudiante.demo@ucb.edu.bo';
    aplicarErroresVisuales(solicitar, {});
    feedback();
    (solicitar.elements.claveDemo || solicitar.querySelector('[type="submit"]')).focus();
  });
  solicitar.addEventListener('submit', async evento => {
    evento.preventDefault();
    const nombre = solicitar.elements.nombre.value.trim();
    const email = solicitar.elements.email.value.trim();
    const claveDemo = solicitar.elements.claveDemo?.value;
    feedback();
    const campos = {};
    if (!nombre) campos.nombre = 'Indica tu nombre.';
    if (!esCorreoUCBValido(email)) campos.email = 'Escribe un correo con el dominio exacto @ucb.edu.bo.';
    if (demoConClave() && !claveDemo?.trim()) campos.claveDemo = 'Indica la clave de acceso a la demo.';
    aplicarErroresVisuales(solicitar, campos);
    if (Object.keys(campos).length) return;
    const resultado = await ejecutar(solicitar, 'Solicitando…', () => solicitarCodigo(email, nombre, claveDemo));
    if (resultado instanceof Error) return aplicarErroresVisuales(solicitar, resultado.campos || {});
    solicitud = resultado.id;
    descripcion.textContent = resultado.codigoDemo
      ? 'Introduce el código de la bandeja. Esta cuenta se usa para la demostración.'
      : `Enviamos un código a ${email}. Caduca en 10 minutos.`;
    const bandeja = modal.querySelector('[data-bandeja]');
    bandeja.hidden = !resultado.codigoDemo;
    bandeja.querySelector('[data-codigo-demo]').textContent = resultado.codigoDemo || '';
    solicitar.hidden = true;
    verificar.hidden = false;
    verificar.elements.codigo.value = '';
    verificar.elements.codigo.focus();
  });
  verificar.querySelector('[data-otro]').addEventListener('click', () => {
    verificar.hidden = true;
    solicitar.hidden = false;
    descripcion.textContent = inicioDescripcion;
    feedback();
    solicitar.elements.email.focus();
  });
  verificar.addEventListener('submit', async evento => {
    evento.preventDefault();
    const codigo = verificar.elements.codigo.value.trim();
    if (!/^\d{6}$/.test(codigo)) {
      feedback('Escribe el código de seis dígitos.');
      verificar.elements.codigo.focus();
      return;
    }
    const resultado = await ejecutar(verificar, 'Verificando…', () => verificarCodigo(solicitud, codigo));
    if (resultado instanceof Error) {
      verificar.elements.codigo.focus();
      return;
    }
    modal.close();
    onLoginExitoso(resultado);
  });
  abrirDialogo(modal);
}
