let espera;

export function mostrarToast(mensaje, tipo = 'exito', duracion = 4400) {
  let region = document.getElementById('ecoreport-toast');
  if (!region) {
    region = document.createElement('div');
    region.id = 'ecoreport-toast';
    region.className = 'toast-container';
    region.setAttribute('role', 'status');
    region.setAttribute('aria-atomic', 'true');
    document.body.append(region);
  }
  const aviso = document.createElement('p');
  aviso.className = `toast-item toast-${tipo}`;
  aviso.textContent = mensaje;
  region.replaceChildren(aviso);
  region.classList.add('visible');
  clearTimeout(espera);
  espera = setTimeout(() => {
    region.classList.remove('visible');
    region.replaceChildren();
  }, duracion);
}
