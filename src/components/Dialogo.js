export function abrirDialogo(dialogo) {
  dialogo.addEventListener('cancel', (evento) => {
    if (dialogo.dataset.ocupado === 'true') evento.preventDefault();
  });
  dialogo.addEventListener('close', () => dialogo.remove(), { once: true });
  document.body.append(dialogo);
  dialogo.showModal();
}

export function confirmarEliminacion(nombre, onEliminar) {
  const dialogo = document.createElement('dialog');
  dialogo.className = 'dialogo dialogo-confirmar';
  dialogo.setAttribute('aria-labelledby', 'titulo-confirmar');
  dialogo.innerHTML = `
    <h2 class="text-h2" id="titulo-confirmar">Eliminar punto</h2>
    <p class="text-body">Se eliminará <strong></strong> del mapa y de los favoritos que lo incluyan.</p>
    <p class="form-error-msg" role="alert"></p>
    <div class="acciones">
      <button class="btn-secondary" type="button" autofocus>Cancelar</button>
      <button class="btn-danger" type="button">Eliminar punto</button>
    </div>
  `;
  dialogo.querySelector('strong').textContent = nombre;
  const cancelar = dialogo.querySelector('.btn-secondary');
  const confirmar = dialogo.querySelector('.btn-danger');
  const error = dialogo.querySelector('[role="alert"]');
  cancelar.addEventListener('click', () => dialogo.close());
  confirmar.addEventListener('click', async () => {
    dialogo.dataset.ocupado = 'true';
    confirmar.disabled = cancelar.disabled = true;
    confirmar.textContent = 'Eliminando…';
    error.textContent = '';
    try {
      await onEliminar();
      dialogo.close();
    } catch (fallo) {
      error.textContent = fallo.message;
      error.classList.add('visible');
      confirmar.focus();
    } finally {
      dialogo.dataset.ocupado = 'false';
      confirmar.disabled = cancelar.disabled = false;
      confirmar.textContent = 'Eliminar punto';
    }
  });
  abrirDialogo(dialogo);
}
