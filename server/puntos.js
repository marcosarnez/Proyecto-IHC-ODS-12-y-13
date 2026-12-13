import { randomUUID } from 'node:crypto';
import { CAPACIDAD_ESTIMADA, MAX_FOTO_BYTES, TIPOS_FOTO } from '../shared/catalogo.js';
import { validarFormularioReporte } from '../shared/validacion.js';
import { ErrorHttp } from './errores.js';

const CONSULTA_PUNTOS = `
  SELECT p.*, (
    SELECT json_group_array(material_id) FROM punto_material WHERE punto_id = p.id
  ) AS materiales, EXISTS (SELECT 1 FROM fotos_punto WHERE punto_id = p.id) AS tiene_foto
  FROM puntos AS p
`;

const serializarPunto = (fila, usuario) => ({
  id: fila.id,
  nombre: fila.nombre,
  direccion: fila.direccion,
  lat: fila.lat,
  lng: fila.lng,
  estado: fila.estado,
  capacidad: `${fila.capacidad}%`,
  horario: fila.horario,
  detalles: fila.detalles,
  abierto: Boolean(fila.abierto),
  verificadoUCB: Boolean(fila.verificado),
  origen: fila.origen,
  materiales: JSON.parse(fila.materiales),
  tieneFoto: Boolean(fila.tiene_foto),
  propio: fila.autor_id !== null && fila.autor_id === usuario?.id,
  version: fila.version,
  fechaRegistro: fila.creado_en,
  fechaActualizacion: fila.actualizado_en
});

function decodificarFoto(foto, maxFoto) {
  const partes = typeof foto === 'string' && /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(foto);
  if (partes && TIPOS_FOTO.includes(partes[1])) {
    const tipo = partes[1];
    const datos = Buffer.from(partes[2], 'base64');
    const jpeg = tipo === 'image/jpeg' && datos.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
    const png = tipo === 'image/png' && datos.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const webp = tipo === 'image/webp' && datos.toString('ascii', 0, 4) === 'RIFF' && datos.toString('ascii', 8, 12) === 'WEBP';
    if (datos.length <= maxFoto && (jpeg || png || webp)) return { tipo, datos };
  }
  throw new ErrorHttp(422, `La foto debe ser JPG, PNG o WebP y pesar hasta ${maxFoto / (1024 * 1024)} MB.`, { foto: 'Selecciona una imagen admitida.' });
}

function prepararDatos(entrada, anterior, usuario, maxFoto) {
  const datos = { ...anterior, ...entrada };
  const { esValido, errores } = validarFormularioReporte(datos);
  if (!esValido) throw new ErrorHttp(422, 'Revisa los campos indicados.', errores);
  const admin = usuario.rol === 'admin';
  const estado = datos.estado ?? 'operativo';
  const capacidad = estado === anterior?.estado ? parseInt(anterior.capacidad, 10) : CAPACIDAD_ESTIMADA[estado];
  return {
    nombre: datos.nombre.trim(),
    direccion: datos.direccion.trim(),
    lat: datos.lat,
    lng: datos.lng,
    estado,
    capacidad,
    horario: datos.horario?.trim() || '',
    detalles: datos.detalles?.trim() || '',
    materiales: [...new Set(datos.materiales)],
    abierto: admin && typeof entrada.abierto === 'boolean' ? Number(entrada.abierto) : Number(anterior?.abierto ?? true),
    verificado: admin ? Number(Boolean(entrada.verificadoUCB ?? anterior?.verificadoUCB)) : 0,
    foto: entrada.foto ? decodificarFoto(entrada.foto, maxFoto) : null,
    quitarFoto: entrada.foto === null
  };
}

export function crearRepositorioPuntos(db, maxFoto = MAX_FOTO_BYTES) {
  const listar = async (usuario) => (await db.todas(`${CONSULTA_PUNTOS} ORDER BY p.creado_en DESC, p.id`)).map(fila => serializarPunto(fila, usuario));
  const registrar = (tx, ...args) => tx.cambiar(`
    INSERT INTO bitacora (usuario_id, punto_id, operacion, nombre_punto, solicitud, fecha) VALUES (?, ?, ?, ?, ?, ?)
  `, ...args);
  const sumar = (tx, cantidad, id) => tx.cambiar('UPDATE usuarios SET eco_puntos = eco_puntos + ? WHERE id = ?', cantidad, id);
  const puntaje = (tx, id) => tx.una('SELECT eco_puntos AS ecoPuntos FROM usuarios WHERE id = ?', id);

  async function requerirFila(conexion, id) {
    const fila = await conexion.una(`${CONSULTA_PUNTOS} WHERE p.id = ?`, id);
    if (!fila) throw new ErrorHttp(404, 'El punto ya no está disponible.');
    return fila;
  }

  function comprobarEdicion(fila, version, usuario) {
    if (usuario.rol !== 'admin' && fila.autor_id !== usuario.id) {
      throw new ErrorHttp(403, 'Solo puedes modificar tus reportes.');
    }
    if (!Number.isInteger(version) || version !== fila.version) {
      throw new ErrorHttp(409, 'Alguien actualizó este punto. Vuelve a abrirlo para ver la última versión.');
    }
  }

  async function guardarRelaciones(tx, id, datos) {
    await tx.cambiar('DELETE FROM punto_material WHERE punto_id = ?', id);
    for (const material of datos.materiales) {
      await tx.cambiar('INSERT INTO punto_material (punto_id, material_id) VALUES (?, ?)', id, material);
    }
    if (datos.quitarFoto) await tx.cambiar('DELETE FROM fotos_punto WHERE punto_id = ?', id);
    if (datos.foto) {
      await tx.cambiar(`
        INSERT INTO fotos_punto (punto_id, tipo, datos) VALUES (?, ?, ?)
        ON CONFLICT (punto_id) DO UPDATE SET tipo=excluded.tipo, datos=excluded.datos
      `, id, datos.foto.tipo, datos.foto.datos);
    }
  }

  function crear(entrada, usuario) {
    const datos = prepararDatos(entrada, null, usuario, maxFoto);
    const solicitud = typeof entrada.solicitud === 'string' && /^(?:[a-f0-9-]{36}|legacy-pto-usr-\d{1,16})$/.test(entrada.solicitud)
      ? entrada.solicitud : null;
    return db.transaccion(async tx => {
      if (solicitud) {
        const previa = await tx.una('SELECT punto_id FROM bitacora WHERE usuario_id = ? AND solicitud = ?', usuario.id, solicitud);
        if (previa) return { punto: serializarPunto(await requerirFila(tx, previa.punto_id), usuario), ...await puntaje(tx, usuario.id), premio: 0, repetido: true };
      }
      const id = `pto-${randomUUID()}`;
      const fecha = new Date().toISOString();
      const gestion = usuario.rol === 'admin' && entrada.desdePanel === true;
      const origen = gestion ? 'gestion' : 'comunidad';
      const premio = !gestion && !solicitud?.startsWith('legacy-') ? 50 : 0;
      await tx.cambiar(`
        INSERT INTO puntos (
          id, autor_id, origen, nombre, direccion, lat, lng, estado, capacidad, horario, detalles,
          abierto, verificado, creado_en, actualizado_en
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
        id, usuario.id, origen, datos.nombre, datos.direccion, datos.lat, datos.lng,
        datos.estado, datos.capacidad, datos.horario, datos.detalles, datos.abierto, datos.verificado, fecha, fecha
      );
      await guardarRelaciones(tx, id, datos);
      if (premio) await sumar(tx, premio, usuario.id);
      await registrar(tx, usuario.id, id, 'INSERT', datos.nombre, solicitud, fecha);
      return { punto: serializarPunto(await requerirFila(tx, id), usuario), ...await puntaje(tx, usuario.id), premio };
    });
  }

  function editar(id, entrada, usuario) {
    return db.transaccion(async tx => {
      const anterior = await requerirFila(tx, id);
      comprobarEdicion(anterior, entrada.version, usuario);
      const datos = prepararDatos(entrada, serializarPunto(anterior, usuario), usuario, maxFoto);
      const fecha = new Date().toISOString();
      await tx.cambiar(`
        UPDATE puntos SET nombre=?, direccion=?, lat=?, lng=?, estado=?, capacidad=?, horario=?, detalles=?,
          abierto=?, verificado=?, version=version+1, actualizado_en=?
        WHERE id=?
      `,
        datos.nombre, datos.direccion, datos.lat, datos.lng, datos.estado, datos.capacidad,
        datos.horario, datos.detalles, datos.abierto, datos.verificado, fecha, id
      );
      await guardarRelaciones(tx, id, datos);
      await registrar(tx, usuario.id, id, 'UPDATE', datos.nombre, null, fecha);
      return serializarPunto(await requerirFila(tx, id), usuario);
    });
  }

  function eliminar(id, version, usuario) {
    return db.transaccion(async tx => {
      const anterior = await requerirFila(tx, id);
      comprobarEdicion(anterior, version, usuario);
      const creacion = await tx.una("SELECT solicitud FROM bitacora WHERE punto_id = ? AND operacion = 'INSERT'", id);
      if (anterior.origen === 'comunidad' && anterior.autor_id && !creacion?.solicitud?.startsWith('legacy-')) {
        await sumar(tx, -50, anterior.autor_id);
      }
      await tx.cambiar('DELETE FROM puntos WHERE id = ?', id);
      await registrar(tx, usuario.id, id, 'DELETE', anterior.nombre, null, new Date().toISOString());
      return puntaje(tx, usuario.id);
    });
  }

  function llegada(id, usuario) {
    return db.transaccion(async tx => {
      const solicitud = `llegada-${id}`;
      const fila = await requerirFila(tx, id);
      const previo = await tx.una('SELECT 1 FROM bitacora WHERE usuario_id = ? AND solicitud = ?', usuario.id, solicitud);
      if (!previo) {
        await registrar(tx, usuario.id, id, 'LLEGADA', fila.nombre, solicitud, new Date().toISOString());
        await sumar(tx, 50, usuario.id);
      }
      return { ...await puntaje(tx, usuario.id), premio: previo ? 0 : 50 };
    });
  }

  async function favorito(id, guardado, usuario) {
    if (guardado) {
      await db.transaccion(async tx => {
        await requerirFila(tx, id);
        await tx.cambiar('INSERT OR IGNORE INTO favoritos (usuario_id, punto_id) VALUES (?, ?)', usuario.id, id);
      });
    } else {
      await db.cambiar('DELETE FROM favoritos WHERE usuario_id = ? AND punto_id = ?', usuario.id, id);
    }
    return { guardado };
  }

  async function resumen(usuario) {
    const [puntos, actividad] = await Promise.all([
      listar(usuario),
      db.todas(`
        SELECT operacion, punto_id AS puntoId, nombre_punto AS nombre, fecha
        FROM bitacora WHERE operacion IN ('INSERT', 'UPDATE', 'DELETE') ORDER BY id DESC LIMIT 12
      `)
    ]);
    return { puntos, actividad };
  }

  return {
    listar,
    buscar: async (id, usuario) => serializarPunto(await requerirFila(db, id), usuario),
    foto: (id) => db.una('SELECT tipo, datos FROM fotos_punto WHERE punto_id = ?', id),
    favoritos: async (usuario) => (await db.todas('SELECT punto_id AS id FROM favoritos WHERE usuario_id = ?', usuario.id)).map(fila => fila.id),
    favorito, llegada, crear, editar, eliminar, resumen
  };
}
