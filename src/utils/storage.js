import catalogo from '../data/puntos.json';
import { solicitarApi } from '../services/api.js';
import { actualizarSaldo, getSesionActual } from '../services/authService.js';

const LEGADO_PUNTOS = 'ecomapa_puntos_v2';
const LEGADO_FAVORITOS = 'ecomapa_favoritos_v2';
const INVITADO_FAVORITOS = 'ecoreport_favoritos_invitado';
const LEGADO_IMPORTADO = 'ecoreport_puntos_importados';
let puntos = catalogo;
let favoritos = [];

function leerLista(clave) {
  try {
    const valor = JSON.parse(localStorage.getItem(clave));
    return Array.isArray(valor) ? valor : [];
  } catch {
    return [];
  }
}

export const getPuntos = () => puntos;
export const getFavoritos = () => favoritos;
export const esFavorito = (id) => favoritos.includes(id);

export async function cargarPuntos() {
  const { puntos: lista } = await solicitarApi('/puntos');
  puntos = lista;
}

export async function cargarFavoritos() {
  favoritos = [];
  const usuario = getSesionActual();
  const lista = usuario ? (await solicitarApi('/favoritos')).favoritos : leerLista(INVITADO_FAVORITOS);
  if (getSesionActual() === usuario) favoritos = lista;
}

function reemplazarPunto(punto) {
  puntos = [punto, ...puntos.filter(fila => fila.id !== punto.id)];
}

export async function guardarPunto(datos, id) {
  if (id) {
    const { punto } = await solicitarApi(`/puntos/${id}`, 'PATCH', datos);
    reemplazarPunto(punto);
    return { punto };
  }
  const resultado = await solicitarApi('/puntos', 'POST', datos);
  reemplazarPunto(resultado.punto);
  actualizarSaldo(resultado.ecoPuntos);
  return resultado;
}

export async function eliminarPunto({ id, version }) {
  const { ecoPuntos } = await solicitarApi(`/puntos/${id}`, 'DELETE', { version });
  puntos = puntos.filter(punto => punto.id !== id);
  favoritos = favoritos.filter(favorito => favorito !== id);
  actualizarSaldo(ecoPuntos);
}

export async function cambiarFavorito(id, guardado) {
  const usuario = getSesionActual();
  if (usuario) await solicitarApi(`/puntos/${id}/favorito`, 'PUT', { guardado });
  if (getSesionActual() !== usuario) return;
  const lista = [...new Set(guardado ? [...favoritos, id] : favoritos.filter(valor => valor !== id))];
  if (!usuario) localStorage.setItem(INVITADO_FAVORITOS, JSON.stringify(lista));
  favoritos = lista;
}

export async function registrarLlegada(id) {
  const resultado = await solicitarApi(`/puntos/${id}/llegada`, 'POST');
  actualizarSaldo(resultado.ecoPuntos);
  return resultado.premio;
}

export function datosLegados() {
  const importados = new Map(leerLista(LEGADO_IMPORTADO));
  return {
    puntos: leerLista(LEGADO_PUNTOS).filter(punto => /^pto-usr-\d{1,16}$/.test(punto?.id) && !importados.has(punto.id)),
    favoritos: leerLista(LEGADO_FAVORITOS)
      .map(id => importados.get(id) || id)
      .filter(id => puntos.some(punto => punto.id === id) && !favoritos.includes(id))
  };
}

export async function importarDatosLocales() {
  const legado = datosLegados();
  const importados = new Map(leerLista(LEGADO_IMPORTADO));
  const omitidos = [];
  let guardados = 0;
  for (const punto of legado.puntos) {
    try {
      const { punto: nuevo } = await guardarPunto({
        nombre: punto.nombre, direccion: punto.direccion, materiales: punto.materiales,
        lat: punto.lat, lng: punto.lng, estado: punto.estado, horario: punto.horario,
        detalles: punto.detalles, foto: punto.foto || undefined, solicitud: `legacy-${punto.id}`
      });
      importados.set(punto.id, nuevo.id);
      localStorage.setItem(LEGADO_IMPORTADO, JSON.stringify([...importados]));
      guardados++;
    } catch (error) {
      if (error.estado !== 422 && error.estado !== 404) throw error;
      omitidos.push(punto.nombre || punto.id);
    }
  }
  const idsFavoritos = [...new Set(leerLista(LEGADO_FAVORITOS).map(id => importados.get(id) || id))]
    .filter(id => puntos.some(punto => punto.id === id) && !esFavorito(id));
  for (const id of idsFavoritos) await cambiarFavorito(id, true);
  return { guardados, favoritos: idsFavoritos.length, omitidos };
}
