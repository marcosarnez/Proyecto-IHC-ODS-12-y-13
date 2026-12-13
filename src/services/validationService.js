export { validarFormularioReporte } from '../../shared/validacion.js';

export function aplicarErroresVisuales(formulario, errores) {
  let primerCampo;
  for (const mensaje of formulario.querySelectorAll('[data-error]')) {
    const nombre = mensaje.dataset.error;
    const campo = formulario.querySelector(`[data-campo="${nombre}"]`);
    mensaje.textContent = errores[nombre] || '';
    mensaje.classList.toggle('visible', Boolean(errores[nombre]));
    if (campo) {
      if (errores[nombre]) campo.setAttribute('aria-invalid', 'true');
      else campo.removeAttribute('aria-invalid');
      if (errores[nombre] && !primerCampo) primerCampo = campo;
    }
  }
  primerCampo?.focus();
}
