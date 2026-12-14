import { MATERIALES, ESTADOS } from './catalogo.js';
import { estaEnRangoSantaCruz } from '../src/utils/geo.js';

const LOCAL_CORREO = /^[a-z0-9_%+-]+(?:\.[a-z0-9_%+-]+)*$/i;
const IDS_MATERIALES = new Set(MATERIALES.map(({ id }) => id));
export const MIN_CONTRASENA = 15;
export const MAX_CONTRASENA = 128;

export function normalizarCorreo(valor) {
  return typeof valor === 'string' ? valor.trim().toLowerCase() : '';
}

export function esCorreoUCBValido(valor) {
  const [local, dominio, extra] = normalizarCorreo(valor).split('@');
  return extra === undefined && dominio === 'ucb.edu.bo' && local.length <= 64 && LOCAL_CORREO.test(local);
}

export function validarAccesoEstudiante(datos, registro) {
  const errores = {};
  const email = normalizarCorreo(datos.email);
  const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';
  const contrasena = typeof datos.contrasena === 'string' ? datos.contrasena.normalize('NFC') : '';
  const longitud = [...contrasena].length;
  if (!esCorreoUCBValido(email)) errores.email = 'Escribe un correo con el dominio exacto @ucb.edu.bo.';
  if (registro && (!nombre || nombre.length > 80)) errores.nombre = 'Escribe un nombre de hasta 80 caracteres.';
  if (registro && (longitud < MIN_CONTRASENA || longitud > MAX_CONTRASENA || !contrasena.trim())) {
    errores.contrasena = `Crea una contraseña de ${MIN_CONTRASENA} a ${MAX_CONTRASENA} caracteres.`;
  } else if (!registro && (!contrasena.trim() || longitud > MAX_CONTRASENA)) {
    errores.contrasena = 'Escribe tu contraseña de EcoReport.';
  }
  return { email, nombre, contrasena, errores };
}

export function validarFormularioReporte(datos) {
  const errores = {};
  const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';
  const direccion = typeof datos.direccion === 'string' ? datos.direccion.trim() : '';

  if (nombre.length < 3 || nombre.length > 100) errores.nombre = 'Escribe un nombre de 3 a 100 caracteres.';
  if (direccion.length < 4 || direccion.length > 180) errores.direccion = 'Escribe una dirección de 4 a 180 caracteres.';

  if (!Number.isFinite(datos.lat) || !Number.isFinite(datos.lng)) {
    errores.coordenadas = 'Indica la latitud y la longitud o elige una ubicación de referencia.';
  } else if (!estaEnRangoSantaCruz(datos.lat, datos.lng)) {
    errores.coordenadas = 'El punto debe estar dentro del área de Santa Cruz cubierta por el mapa.';
  }

  if (!Array.isArray(datos.materiales) || datos.materiales.length === 0 ||
      datos.materiales.length > IDS_MATERIALES.size || !datos.materiales.every(id => IDS_MATERIALES.has(id))) {
    errores.materiales = 'Selecciona al menos un material de la lista.';
  }
  if (datos.estado !== undefined && !Object.hasOwn(ESTADOS, datos.estado)) errores.estado = 'Elige una condición de la lista.';
  if (datos.horario !== undefined && (typeof datos.horario !== 'string' || datos.horario.trim().length > 120)) {
    errores.horario = 'Usa hasta 120 caracteres para el horario.';
  }
  if (datos.detalles !== undefined && (typeof datos.detalles !== 'string' || datos.detalles.trim().length > 500)) {
    errores.detalles = 'Usa hasta 500 caracteres para las indicaciones.';
  }

  return { esValido: Object.keys(errores).length === 0, errores };
}
