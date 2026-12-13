import { MATERIALES } from '../../shared/catalogo.js';
import { estimarDeposito } from '../../shared/impacto.js';
import { guardarDeposito } from '../services/authService.js';
import { mostrarToast } from '../components/Toast.js';

export function renderGuiaView({ usuario, onIngresar, onGuardado }) {
  const vista = document.createElement('section');
  vista.className = 'guide-view-container';
  vista.innerHTML = `
    <div class="page-heading">
      <h1 class="text-h1">Guía de reciclaje</h1>
      <p>Prepara tus residuos y estima el aporte de tus depósitos.</p>
    </div>
    <section class="guide-card" aria-labelledby="titulo-estimacion">
      <h2 class="text-h2" id="titulo-estimacion">Estimación de tu aporte</h2>
      <form class="formulario">
        <div class="guide-calculo">
          <label class="form-label"><span>Material</span>
            <select class="form-input" name="material">
              <option value="plastico">Botellas de plástico PET</option><option value="vidrio">Botellas de vidrio</option>
              <option value="carton">Cartón y papel</option><option value="metales">Latas de aluminio</option><option value="pilas">Pilas y baterías</option>
            </select>
          </label>
          <label class="form-label"><span>Unidades</span><input class="form-input" name="unidades" type="number" value="10" min="1" max="500" required /></label>
        </div>
        <div class="calc-results-grid">
          <div class="calc-result-box"><output class="calc-val" data-kg></output><span class="calc-lbl">Masa reciclada</span></div>
          <div class="calc-result-box"><output class="calc-val" data-co2></output><span class="calc-lbl">CO₂ evitado</span></div>
          <div class="calc-result-box"><output class="calc-val" data-agua></output><span class="calc-lbl">Agua ahorrada</span></div>
        </div>
        <p class="text-caption">Estimación didáctica con factores promedio asignados en el simulador.</p>
        <button class="btn-primary" type="submit">${usuario ? 'Registrar depósito' : 'Ingresar para registrar'}</button>
      </form>
    </section>
    <section class="guide-card" aria-labelledby="titulo-separar">
      <h2 class="text-h2" id="titulo-separar">Cómo separar los materiales</h2>
      ${MATERIALES.map(material => `
        <details class="guide-accordion-item">
          <summary>${material.nombre}</summary>
          <p class="text-body">${material.instrucciones}</p>
        </details>
      `).join('')}
    </section>
  `;
  const form = vista.querySelector('form');
  const unidades = form.elements.unidades;
  const material = form.elements.material;
  const boton = form.querySelector('button');
  let solicitud = crypto.randomUUID();
  const leer = () => estimarDeposito(material.value, unidades.valueAsNumber);
  const actualizar = () => {
    const impacto = leer();
    vista.querySelector('[data-kg]').textContent = impacto ? `${impacto.kg.toFixed(2)} kg` : '—';
    vista.querySelector('[data-co2]').textContent = impacto ? `${impacto.co2.toFixed(2)} kg` : '—';
    vista.querySelector('[data-agua]').textContent = impacto ? `${impacto.agua.toFixed(1)} L` : '—';
  };
  form.addEventListener('input', () => { solicitud = crypto.randomUUID(); actualizar(); });
  actualizar();
  form.addEventListener('submit', async evento => {
    evento.preventDefault();
    if (!usuario) return onIngresar();
    if (!leer()) return;
    boton.disabled = true;
    boton.textContent = 'Guardando…';
    material.disabled = unidades.disabled = true;
    try {
      const resultado = await guardarDeposito({ material: material.value, unidades: unidades.valueAsNumber, solicitud });
      solicitud = crypto.randomUUID();
      onGuardado();
      mostrarToast(resultado.premio ? `Depósito registrado. +${resultado.premio} EcoPuntos.` : 'Depósito registrado.');
    } catch (error) {
      mostrarToast(error.message, 'error');
    } finally {
      boton.disabled = material.disabled = unidades.disabled = false;
      boton.textContent = 'Registrar depósito';
    }
  });
  return vista;
}
