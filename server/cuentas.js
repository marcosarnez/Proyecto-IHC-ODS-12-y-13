import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { validarAccesoEstudiante } from '../shared/validacion.js';
import { ErrorHttp } from './errores.js';

const derivar = promisify(scrypt);
const SCRYPT = { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const VENTANA_INTENTOS = 10 * 60 * 1000;
const SAL_FICTICIA = Buffer.alloc(16);
const HUELLA_FICTICIA = Buffer.alloc(32);

function validarEntrada(datos, registro) {
  const validacion = validarAccesoEstudiante(datos, registro);
  if (Object.keys(validacion.errores).length) {
    throw new ErrorHttp(422, 'Revisa los campos indicados.', validacion.errores);
  }
  return validacion;
}

export function crearCuentasEstudiante(db, { iniciarSesion, correoReservado, secreto, fechaActual }) {
  const sujetoDe = (tipo, valor) => createHmac('sha256', secreto).update(`contrasena:${tipo}:${valor}`).digest('hex');

  async function limitarIntentos(limites) {
    const ahora = fechaActual();
    await db.transaccion(async (tx) => {
      await tx.cambiar('DELETE FROM intentos_contrasena WHERE expira_en <= ?', ahora);
      for (const [sujeto, maximo] of limites) {
        const intento = await tx.una(`
          INSERT INTO intentos_contrasena (sujeto, cantidad, expira_en) VALUES (?, 1, ?)
          ON CONFLICT (sujeto) DO UPDATE SET cantidad = intentos_contrasena.cantidad + 1
          WHERE intentos_contrasena.cantidad < ?
          RETURNING cantidad
        `, sujeto, ahora + VENTANA_INTENTOS, maximo);
        if (!intento) throw new ErrorHttp(429, 'Has realizado varios intentos. Vuelve a intentarlo en unos minutos.');
      }
    });
  }

  async function registrar(datos, req, res, cliente) {
    const { email, nombre, contrasena } = validarEntrada(datos, true);
    const errorRegistro = () => new ErrorHttp(409, 'Ese correo ya tiene un acceso asignado. Si tienes una cuenta de EcoReport, elige Ingresar.');
    if (correoReservado(email)) throw errorRegistro();
    await limitarIntentos([[sujetoDe('registro', cliente), 30]]);
    const sal = randomBytes(16);
    const huella = await derivar(contrasena, sal, 32, SCRYPT);

    return iniciarSesion(req, res, 'contrasena', async (tx, fecha) => {
      // El campo de verificación queda vacío hasta que exista una prueba de acceso al buzón.
      const perfil = await tx.una(`
        INSERT INTO usuarios (email, nombre, correo_verificado_en) VALUES (?, ?, '')
        ON CONFLICT (email) DO NOTHING
        RETURNING id, email, nombre, eco_puntos AS ecoPuntos
      `, email, nombre);
      if (!perfil) throw errorRegistro();
      await tx.cambiar(`
        INSERT INTO credenciales_usuario (usuario_id, sal, huella, creado_en) VALUES (?, ?, ?, ?)
      `, perfil.id, sal.toString('hex'), huella.toString('hex'), new Date(fecha).toISOString());
      return perfil;
    });
  }

  async function ingresar(datos, req, res, cliente) {
    const { email, contrasena } = validarEntrada(datos, false);
    const sujetoCorreo = sujetoDe('correo', email);
    await limitarIntentos([[sujetoDe('ingreso', cliente), 60], [sujetoCorreo, 12]]);
    const credencial = await db.una(`
      SELECT usuarios.id, sal, huella FROM usuarios
      JOIN credenciales_usuario ON usuario_id = usuarios.id WHERE email = ?
    `, email);
    const sal = credencial ? Buffer.from(credencial.sal, 'hex') : SAL_FICTICIA;
    const esperada = credencial ? Buffer.from(credencial.huella, 'hex') : HUELLA_FICTICIA;
    const calculada = await derivar(contrasena, sal, 32, SCRYPT);
    if (!timingSafeEqual(calculada, esperada) || !credencial) {
      throw new ErrorHttp(401, 'Revisa tu correo y contraseña de EcoReport.');
    }

    const perfil = await iniciarSesion(req, res, 'contrasena', async (tx) => {
      const cuenta = await tx.una(`
        SELECT usuarios.id, email, nombre, eco_puntos AS ecoPuntos FROM usuarios
        JOIN credenciales_usuario ON usuario_id = usuarios.id
        WHERE usuarios.id = ? AND huella = ?
      `, credencial.id, credencial.huella);
      if (cuenta) await tx.cambiar('DELETE FROM intentos_contrasena WHERE sujeto = ?', sujetoCorreo);
      return cuenta;
    });
    if (!perfil) throw new ErrorHttp(401, 'Revisa tu correo y contraseña de EcoReport.');
    return perfil;
  }

  return { registrar, ingresar };
}
