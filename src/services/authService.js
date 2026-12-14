import { solicitarApi } from './api.js';
import { MAX_FOTO_BYTES } from '../../shared/catalogo.js';
export { esCorreoUCBValido } from '../../shared/validacion.js';

let usuario = null;
let demo = false;
let protegida = false;
let maxFoto = MAX_FOTO_BYTES;

export const getSesionActual = () => usuario;
export const modoDemo = () => demo;
export const demoConClave = () => protegida;
export const limiteFoto = () => maxFoto;
export const estaAutenticado = () => usuario !== null;

export async function cargarSesion() {
  const sesion = await solicitarApi('/sesion');
  usuario = sesion.usuario;
  demo = sesion.demo;
  protegida = sesion.demoProtegida;
  maxFoto = sesion.maxFoto || MAX_FOTO_BYTES;
  return usuario;
}

export const solicitarCodigo = (email, nombre, claveDemo) => solicitarApi('/auth/codigo', 'POST', { email, nombre, claveDemo });

async function iniciarSesion(ruta, datos) {
  const sesion = await solicitarApi(ruta, 'POST', datos);
  usuario = sesion.usuario;
  return usuario;
}

export const verificarCodigo = (id, codigo) => iniciarSesion('/auth/verificar', { id, codigo });
export const registrarEstudiante = (datos) => iniciarSesion('/auth/registro', datos);
export const ingresarEstudiante = (datos) => iniciarSesion('/auth/ingresar', datos);

export async function cerrarSesion() {
  await solicitarApi('/auth/salir', 'POST');
  usuario = null;
}

export function actualizarSaldo(ecoPuntos) {
  if (usuario) usuario.ecoPuntos = ecoPuntos;
}

export async function guardarDeposito(datos) {
  const resultado = await solicitarApi('/depositos', 'POST', datos);
  if (usuario) {
    usuario.ecoPuntos = resultado.ecoPuntos;
    usuario.impacto = resultado.impacto;
  }
  return resultado;
}
