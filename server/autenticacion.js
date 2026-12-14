import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { esCorreoUCBValido, normalizarCorreo } from '../shared/validacion.js';
import { crearCuentasEstudiante } from './cuentas.js';
import { ErrorHttp } from './errores.js';

const DIEZ_MINUTOS = 10 * 60 * 1000;
const SESION_MS = 8 * 60 * 60 * 1000;
const NOMBRE_COOKIE = 'ecoreport_session';
const sha256 = (texto) => createHash('sha256').update(texto).digest('hex');
const FUENTES_DEMO = {
  'estudiante.demo@ucb.edu.bo': 'Estudiante de prueba',
  'admin.demo@ucb.edu.bo': 'Administrador de prueba',
  'compania.demo@ucb.edu.bo': 'Compañera de prueba'
};

export function configurarCorreo(env = process.env, alojado = false) {
  const { ECOREPORT_RESEND_KEY: apiKey, ECOREPORT_MAIL_FROM: remitente, ECOREPORT_ORIGIN: origen } = env;
  const secreto = env.ECOREPORT_AUTH_SECRET || env.TURSO_AUTH_TOKEN;
  if (!apiKey && !remitente) {
    const clave = alojado && env.ECOREPORT_DEMO_ACCESS?.length >= 16 ? env.ECOREPORT_DEMO_ACCESS : null;
    return {
      demo: true,
      demoProtegida: alojado,
      firmaClave: clave ? sha256(clave) : null,
      secreto,
      origen: null,
      seguro: alojado,
      admins: new Set(['admin.demo@ucb.edu.bo']),
      entregar: () => {}
    };
  }
  if (!apiKey || !remitente || !origen) {
    throw new Error('Configura ECOREPORT_RESEND_KEY, ECOREPORT_MAIL_FROM y ECOREPORT_ORIGIN para el correo real.');
  }
  const url = new URL(origen);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) {
    throw new Error('ECOREPORT_ORIGIN requiere HTTPS fuera de localhost.');
  }
  return {
    demo: false,
    secreto,
    origen: url.origin,
    seguro: url.protocol === 'https:',
    admins: new Set((env.ECOREPORT_ADMIN_EMAILS || '').split(',').map(normalizarCorreo).filter(esCorreoUCBValido)),
    entregar: async (email, codigo) => {
      const respuesta = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: remitente,
          to: [email],
          subject: 'Tu código de acceso a EcoReport',
          text: `Tu código de EcoReport es ${codigo}. Caduca en 10 minutos y puedes usarlo una sola vez.`
        }),
        signal: AbortSignal.timeout(6000)
      });
      if (!respuesta.ok) throw new Error(`El proveedor respondió HTTP ${respuesta.status}.`);
    }
  };
}

export function crearAutenticacion(db, correo, fechaActual = Date.now) {
  const secreto = correo.secreto || randomBytes(32);
  const intentosEnvio = new Map();
  const firmaCodigo = (id, codigo) => createHmac('sha256', secreto).update(`${id}:${codigo}`).digest('hex');
  const tokenDe = (req) => {
    const cookie = req.headers.cookie || '';
    return new RegExp(`(?:^|;\\s*)${NOMBRE_COOKIE}=([A-Za-z0-9_-]{43})(?:;|$)`).exec(cookie)?.[1];
  };
  const rolDe = (email, metodo) => metodo === 'codigo' && correo.admins.has(email) ? 'admin' : 'estudiante';
  const usuarioActual = async (req) => {
    const token = tokenDe(req);
    if (!token) return null;
    const usuario = await db.una(`
      SELECT usuarios.id, email, nombre, eco_puntos AS ecoPuntos, sesiones.metodo
      FROM sesiones JOIN usuarios ON usuario_id = usuarios.id
      WHERE huella = ? AND expira_en > ?
    `, sha256(token), fechaActual());
    if (!usuario) return null;
    const { metodo, ...perfil } = usuario;
    return { ...perfil, rol: rolDe(perfil.email, metodo) };
  };
  const cookieSesion = (valor, segundos) => {
    const seguro = correo.seguro ? '; Secure' : '';
    return `${NOMBRE_COOKIE}=${valor}; Path=/; Max-Age=${segundos}; HttpOnly; SameSite=Lax${seguro}`;
  };

  async function iniciarSesion(req, res, metodo, obtenerPerfil) {
    const fecha = fechaActual();
    const token = randomBytes(32).toString('base64url');
    const anterior = tokenDe(req);
    const perfil = await db.transaccion(async (tx) => {
      const usuario = await obtenerPerfil(tx, fecha);
      if (!usuario) return null;
      await tx.cambiar('DELETE FROM sesiones WHERE expira_en <= ?', fecha);
      if (anterior) await tx.cambiar('DELETE FROM sesiones WHERE huella = ?', sha256(anterior));
      await tx.cambiar(`
        INSERT INTO sesiones (huella, usuario_id, expira_en, metodo) VALUES (?, ?, ?, ?)
      `, sha256(token), usuario.id, fecha + SESION_MS, metodo);
      return usuario;
    });
    if (!perfil) return null;
    res.setHeader('Set-Cookie', cookieSesion(token, SESION_MS / 1000));
    return { ...perfil, rol: rolDe(perfil.email, metodo) };
  }

  const cuentas = crearCuentasEstudiante(db, {
    iniciarSesion, secreto, fechaActual,
    correoReservado: (email) => Object.hasOwn(FUENTES_DEMO, email) || correo.admins.has(email)
  });

  async function solicitar(datos, cliente) {
    if (correo.demoProtegida) {
      if (!correo.firmaClave) throw new ErrorHttp(503, 'El acceso de demostración está pendiente de configurar.');
      const clave = typeof datos.claveDemo === 'string' ? datos.claveDemo.trim() : '';
      if (!timingSafeEqual(Buffer.from(sha256(clave), 'hex'), Buffer.from(correo.firmaClave, 'hex'))) {
        throw new ErrorHttp(403, 'Revisa la clave de la demo.', { claveDemo: 'Escribe la clave de acceso que te dio el equipo.' });
      }
    }
    const email = normalizarCorreo(datos.email);
    if (!esCorreoUCBValido(email)) {
      throw new ErrorHttp(422, 'Usa un correo con el dominio exacto @ucb.edu.bo.', { email: 'Escribe un correo válido @ucb.edu.bo.' });
    }
    if (correo.demo && !Object.hasOwn(FUENTES_DEMO, email)) {
      throw new ErrorHttp(422, 'Elige una cuenta de prueba para recibir el código en la bandeja local.', { email: 'Usa una cuenta de demostración.' });
    }
    if (!correo.demo && await db.una('SELECT id FROM usuarios WHERE email = ? AND correo_verificado_en = ?', email, '')) {
      throw new ErrorHttp(409, 'Esta cuenta entra con su contraseña de EcoReport.');
    }
    const nombre = correo.demo ? FUENTES_DEMO[email] : String(datos.nombre || '').trim();
    if (!nombre || nombre.length > 80) throw new ErrorHttp(422, 'Escribe un nombre de hasta 80 caracteres.', { nombre: 'Indica tu nombre.' });
    const fecha = fechaActual();
    for (const [ip, limite] of intentosEnvio) if (limite.hasta <= fecha) intentosEnvio.delete(ip);
    const limite = intentosEnvio.get(cliente) || { total: 0, hasta: fecha + DIEZ_MINUTOS };
    if (limite.total >= 15) throw new ErrorHttp(429, 'Has solicitado varios códigos. Intenta de nuevo más tarde.');
    limite.total += 1;
    intentosEnvio.set(cliente, limite);

    const id = randomUUID();
    const codigo = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await db.transaccion(async tx => {
      const anterior = await tx.una('SELECT emitido_en FROM codigos_acceso WHERE email = ?', email);
      if (anterior && fecha - anterior.emitido_en < 45_000) {
        throw new ErrorHttp(429, 'Espera 45 segundos antes de solicitar otro código.');
      }
      await tx.cambiar('DELETE FROM codigos_acceso WHERE expira_en <= ?', fecha);
      await tx.cambiar(`
      INSERT INTO codigos_acceso (id, email, nombre, huella, emitido_en, expira_en)
      VALUES (?, ?, ?, ?, ?, ?)
      ON CONFLICT (email) DO UPDATE SET id=excluded.id, nombre=excluded.nombre, huella=excluded.huella,
        emitido_en=excluded.emitido_en, expira_en=excluded.expira_en, intentos=0
      `, id, email, nombre, firmaCodigo(id, codigo), fecha, fecha + DIEZ_MINUTOS);
    });
    try {
      await correo.entregar(email, codigo);
    } catch {
      await db.cambiar('DELETE FROM codigos_acceso WHERE id = ?', id);
      throw new ErrorHttp(503, 'No pudimos enviar el código. Vuelve a intentarlo.');
    }
    return correo.demo ? { id, codigoDemo: codigo } : { id };
  }

  async function verificar(datos, req, res) {
    if (typeof datos.id !== 'string' || typeof datos.codigo !== 'string' || !/^\d{6}$/.test(datos.codigo)) {
      throw new ErrorHttp(422, 'Escribe el código de seis dígitos.');
    }
    const usuario = await iniciarSesion(req, res, 'codigo', async (tx, fecha) => {
      const fila = await tx.una('SELECT * FROM codigos_acceso WHERE id = ?', datos.id);
      if (!fila || fila.expira_en <= fecha || fila.intentos >= 5) return null;
      const huella = firmaCodigo(fila.id, datos.codigo);
      if (!timingSafeEqual(Buffer.from(fila.huella, 'hex'), Buffer.from(huella, 'hex'))) {
        await tx.cambiar('UPDATE codigos_acceso SET intentos = intentos + 1 WHERE id = ?', fila.id);
        return null;
      }
      await tx.cambiar('DELETE FROM codigos_acceso WHERE id = ?', fila.id);
      return tx.una(`
        INSERT INTO usuarios (email, nombre, correo_verificado_en) VALUES (?, ?, ?)
        ON CONFLICT (email) DO UPDATE SET nombre = excluded.nombre, correo_verificado_en = excluded.correo_verificado_en
        WHERE usuarios.correo_verificado_en <> ''
        RETURNING id, nombre, email, eco_puntos AS ecoPuntos
      `, fila.email, fila.nombre, new Date(fecha).toISOString());
    });
    if (!usuario) throw new ErrorHttp(422, 'El código es incorrecto, venció o agotó sus intentos. Solicita otro si lo necesitas.');
    return usuario;
  }

  async function salir(req, res) {
    const token = tokenDe(req);
    if (token) await db.cambiar('DELETE FROM sesiones WHERE huella = ?', sha256(token));
    res.setHeader('Set-Cookie', cookieSesion('', 0));
  }

  return { usuarioActual, solicitar, verificar, salir, registrar: cuentas.registrar, ingresar: cuentas.ingresar };
}
