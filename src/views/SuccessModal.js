import { abrirDialogo } from '../components/Dialogo.js';
import { icono } from '../components/Iconos.js';

export function mostrarReportePublicado({ punto, premio }, onDetalle, onMapa) {
  const dialogo = document.createElement('dialog');
  dialogo.className = 'dialogo dialogo-exito';
  dialogo.setAttribute('aria-labelledby', 'titulo-publicado');
  dialogo.innerHTML = `
    <span class="feedback-icono">${icono('check')}</span>
    <h2 class="text-h2" id="titulo-publicado">Punto publicado</h2>
    <p class="text-body"><strong></strong> ya está disponible en el mapa.</p>
    ${premio ? `<p class="premio">${icono('estrella', true)} +${premio} EcoPuntos</p>` : ''}
    <div class="acciones">
      <button class="btn-primary" type="button" data-ver>Ver punto</button>
      <button class="btn-secondary" type="button" data-mapa>Volver al mapa</button>
    </div>
  `;
  dialogo.querySelector('strong').textContent = punto.nombre;
  const ir = (accion) => { dialogo.close(); accion(); };
  dialogo.querySelector('[data-ver]').addEventListener('click', () => ir(() => onDetalle(punto.id)));
  dialogo.querySelector('[data-mapa]').addEventListener('click', () => ir(onMapa));
  dialogo.addEventListener('cancel', evento => { evento.preventDefault(); ir(onMapa); });
  abrirDialogo(dialogo);
}
