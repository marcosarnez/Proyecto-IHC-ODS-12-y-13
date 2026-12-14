import { abrirBase, adaptarSqlite } from './db.js';
import { crearAutenticacion, configurarCorreo } from './autenticacion.js';
import { crearRepositorioPuntos } from './puntos.js';
import { ErrorHttp } from './errores.js';
import { impactoDe, registrarDeposito } from './depositos.js';
import { MAX_FOTO_BYTES } from '../shared/catalogo.js';

const LIMITE_JSON = 7 * 1024 * 1024;
const ES_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i;

function json(res, estado, datos) {
  res.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(datos));
}

async function leerJson(req, limite = 16 * 1024) {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
    throw new ErrorHttp(415, 'El servidor espera datos JSON.');
  }
  if (Number(req.headers['content-length']) > limite) throw new ErrorHttp(413, 'El envío supera el tamaño permitido.');
  const interpretado = req.body;
  if (interpretado && typeof interpretado === 'object' && !Array.isArray(interpretado) && !Buffer.isBuffer(interpretado)) {
    if (Buffer.byteLength(JSON.stringify(interpretado)) > limite) throw new ErrorHttp(413, 'El envío supera el tamaño permitido.');
    return interpretado;
  }
  let bytes = 0;
  const partes = [];
  for await (const parte of req.iterator({ destroyOnReturn: false })) {
    bytes += parte.length;
    if (bytes > limite) throw new ErrorHttp(413, 'El envío supera el tamaño permitido.');
    partes.push(parte);
  }
  try {
    const datos = JSON.parse(Buffer.concat(partes).toString('utf8'));
    if (!datos || typeof datos !== 'object' || Array.isArray(datos)) throw new TypeError();
    return datos;
  } catch {
    throw new ErrorHttp(400, 'El contenido enviado no es válido.');
  }
}

function requiereSesion(usuario) {
  if (!usuario) throw new ErrorHttp(401, 'Ingresa con tu cuenta de EcoReport para continuar.');
}

export function crearApi({ env = process.env, db, alojado = false, correo = configurarCorreo(env, alojado), fechaActual } = {}) {
  const motor = db || abrirBase(env.ECOREPORT_DB_PATH || undefined);
  const base = motor.prepare ? adaptarSqlite(motor) : motor;
  const autenticacion = crearAutenticacion(base, correo, fechaActual);
  const maxFoto = alojado ? 2 * 1024 * 1024 : MAX_FOTO_BYTES;
  const limitePunto = alojado ? 3 * 1024 * 1024 : LIMITE_JSON;
  const puntos = crearRepositorioPuntos(base, maxFoto);

  async function atender(req, res, ruta = new URL(req.url, 'http://localhost').pathname) {
    if (!ruta.startsWith('/api/')) return false;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      const local = ES_LOCAL.test(req.headers.host || '');
      if (correo.demo && !local && !alojado) throw new ErrorHttp(403, 'La demostración solo está disponible en localhost.');
      const origen = correo.origen || (alojado ? `https://${req.headers.host}` : local ? `http://${req.headers.host}` : '');
      const metodo = req.method;
      if (metodo !== 'GET' && req.headers.origin && req.headers.origin !== origen) {
        throw new ErrorHttp(403, 'Abre EcoReport en su dirección para realizar cambios.');
      }
      const usuario = await autenticacion.usuarioActual(req);

      if (ruta === '/api/sesion' && metodo === 'GET') {
        return json(res, 200, {
          usuario: usuario ? { ...usuario, impacto: await impactoDe(base, usuario.id) } : null,
          demo: correo.demo, demoProtegida: correo.demoProtegida || false, maxFoto
        });
      }
      if (metodo === 'POST' && (ruta === '/api/auth/registro' || ruta === '/api/auth/ingresar')) {
        const registro = ruta === '/api/auth/registro';
        const accion = registro ? autenticacion.registrar : autenticacion.ingresar;
        const reenvio = req.headers['x-forwarded-for'];
        const ip = alojado && typeof reenvio === 'string' ? reenvio.split(',', 1)[0].trim() : '';
        const cliente = ip || req.socket?.remoteAddress || 'sin-direccion';
        const perfil = await accion(await leerJson(req), req, res, cliente);
        return json(res, registro ? 201 : 200, { usuario: { ...perfil, impacto: await impactoDe(base, perfil.id) } });
      }
      if (ruta === '/api/auth/codigo' && metodo === 'POST') {
        return json(res, 201, await autenticacion.solicitar(await leerJson(req), req.socket?.remoteAddress));
      }
      if (ruta === '/api/auth/verificar' && metodo === 'POST') {
        const perfil = await autenticacion.verificar(await leerJson(req), req, res);
        return json(res, 200, { usuario: { ...perfil, impacto: await impactoDe(base, perfil.id) } });
      }
      if (ruta === '/api/auth/salir' && metodo === 'POST') {
        await autenticacion.salir(req, res);
        return json(res, 200, { usuario: null });
      }

      if (ruta === '/api/puntos' && metodo === 'GET') return json(res, 200, { puntos: await puntos.listar(usuario) });
      if (ruta === '/api/puntos' && metodo === 'POST') {
        requiereSesion(usuario);
        const resultado = await puntos.crear(await leerJson(req, limitePunto), usuario);
        return json(res, resultado.repetido ? 200 : 201, resultado);
      }

      if (ruta === '/api/favoritos' && metodo === 'GET') {
        requiereSesion(usuario);
        return json(res, 200, { favoritos: await puntos.favoritos(usuario) });
      }
      if (ruta === '/api/depositos' && metodo === 'POST') {
        requiereSesion(usuario);
        return json(res, 200, await registrarDeposito(base, await leerJson(req), usuario));
      }
      if (ruta === '/api/admin/resumen' && metodo === 'GET') {
        requiereSesion(usuario);
        if (usuario.rol !== 'admin') throw new ErrorHttp(403, 'Este panel requiere una cuenta administradora.');
        return json(res, 200, await puntos.resumen(usuario));
      }

      const coincidencia = /^\/api\/puntos\/(pto-[a-z0-9-]+)(?:\/(foto|favorito|llegada))?$/.exec(ruta);
      if (coincidencia) {
        const [, id, recurso] = coincidencia;
        if (metodo === 'GET' && !recurso) return json(res, 200, { punto: await puntos.buscar(id, usuario) });
        if (metodo === 'GET' && recurso === 'foto') {
          const foto = await puntos.foto(id);
          if (!foto) throw new ErrorHttp(404, 'El punto no tiene foto.');
          res.writeHead(200, { 'Content-Type': foto.tipo });
          return res.end(Buffer.from(foto.datos));
        }
        requiereSesion(usuario);
        if (metodo === 'PUT' && recurso === 'favorito') {
          const { guardado } = await leerJson(req);
          if (typeof guardado !== 'boolean') throw new ErrorHttp(422, 'Indica si quieres guardar el favorito.');
          return json(res, 200, await puntos.favorito(id, guardado, usuario));
        }
        if (metodo === 'POST' && recurso === 'llegada') return json(res, 200, await puntos.llegada(id, usuario));
        if (metodo === 'PATCH' && !recurso) {
          return json(res, 200, { punto: await puntos.editar(id, await leerJson(req, limitePunto), usuario) });
        }
        if (metodo === 'DELETE' && !recurso) return json(res, 200, await puntos.eliminar(id, (await leerJson(req)).version, usuario));
      }
      throw new ErrorHttp(404, 'La operación solicitada no existe.');
    } catch (error) {
      if (error instanceof ErrorHttp) return json(res, error.estado, { mensaje: error.message, errores: error.errores });
      console.error('Error de EcoReport:', error.name, error.code || '');
      return json(res, 500, { mensaje: 'No se pudo completar la operación. Intenta de nuevo.' });
    }
  }

  return { atender, cerrar: () => base.close(), demo: correo.demo };
}
