import { randomUUID } from 'node:crypto';
import { CAPACIDAD_ESTIMADA, MAX_FOTO_BYTES, TIPOS_FOTO } from '../shared/catalogo.js';
import { validarFormularioReporte } from '../shared/validacion.js';
import { transaccion } from './db.js';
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

function decodificarFoto(foto) {
  const partes = typeof foto === 'string' && /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/]+={0,2})$/.exec(foto);
  if (partes && TIPOS_FOTO.includes(partes[1])) {
    const tipo = partes[1];
    const datos = Buffer.from(partes[2], 'base64');
    const jpeg = tipo === 'image/jpeg' && datos.subarray(0, 3).equals(Buffer.from([255, 216, 255]));
    const png = tipo === 'image/png' && datos.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const webp = tipo === 'image/webp' && datos.toString('ascii', 0, 4) === 'RIFF' && datos.toString('ascii', 8, 12) === 'WEBP';
    if (datos.length <= MAX_FOTO_BYTES && (jpeg || png || webp)) return { tipo, datos };
  }
  throw new ErrorHttp(422, 'La foto debe ser JPG, PNG o WebP y pesar hasta 5 MB.', { foto: 'Selecciona una imagen admitida.' });
}

function prepararDatos(entrada, anterior, usuario) {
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
    foto: entrada.foto ? decodificarFoto(entrada.foto) : null,
    quitarFoto: entrada.foto === null
  };
}

export function crearRepositorioPuntos(db) {
  const listar = (usuario) => db.prepare(`${CONSULTA_PUNTOS} ORDER BY p.creado_en DESC, p.id`).all().map(fila => serializarPunto(fila, usuario));
  const buscarFila = db.prepare(`${CONSULTA_PUNTOS} WHERE p.id = ?`);
  const insertarMaterial = db.prepare('INSERT INTO punto_material (punto_id, material_id) VALUES (?, ?)');
  const registrar = db.prepare(`
    INSERT INTO bitacora (usuario_id, punto_id, operacion, nombre_punto, solicitud, fecha)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  const sumar = db.prepare('UPDATE usuarios SET eco_puntos = eco_puntos + ? WHERE id = ?');
  const puntaje = db.prepare('SELECT eco_puntos AS ecoPuntos FROM usuarios WHERE id = ?');

  function requerirFila(id) {
    const fila = buscarFila.get(id);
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

  function guardarRelaciones(id, datos) {
    db.prepare('DELETE FROM punto_material WHERE punto_id = ?').run(id);
    for (const material of datos.materiales) insertarMaterial.run(id, material);
    if (datos.quitarFoto) db.prepare('DELETE FROM fotos_punto WHERE punto_id = ?').run(id);
    if (datos.foto) {
      db.prepare(`
        INSERT INTO fotos_punto (punto_id, tipo, datos) VALUES (?, ?, ?)
        ON CONFLICT (punto_id) DO UPDATE SET tipo=excluded.tipo, datos=excluded.datos
      `).run(id, datos.foto.tipo, datos.foto.datos);
    }
  }

  function crear(entrada, usuario) {
    const datos = prepararDatos(entrada, null, usuario);
    const solicitud = typeof entrada.solicitud === 'string' && /^(?:[a-f0-9-]{36}|legacy-pto-usr-\d{1,16})$/.test(entrada.solicitud)
      ? entrada.solicitud : null;
    return transaccion(db, () => {
      if (solicitud) {
        const previa = db.prepare('SELECT punto_id FROM bitacora WHERE usuario_id = ? AND solicitud = ?').get(usuario.id, solicitud);
        if (previa) return { punto: serializarPunto(requerirFila(previa.punto_id), usuario), ...puntaje.get(usuario.id), premio: 0, repetido: true };
      }
      const id = `pto-${randomUUID()}`;
      const fecha = new Date().toISOString();
      const gestion = usuario.rol === 'admin' && entrada.desdePanel === true;
      const origen = gestion ? 'gestion' : 'comunidad';
      const premio = !gestion && !solicitud?.startsWith('legacy-') ? 50 : 0;
      db.prepare(`
        INSERT INTO puntos (
          id, autor_id, origen, nombre, direccion, lat, lng, estado, capacidad, horario, detalles,
          abierto, verificado, creado_en, actualizado_en
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        id, usuario.id, origen, datos.nombre, datos.direccion, datos.lat, datos.lng,
        datos.estado, datos.capacidad, datos.horario, datos.detalles, datos.abierto, datos.verificado, fecha, fecha
      );
      guardarRelaciones(id, datos);
      if (premio) sumar.run(premio, usuario.id);
      registrar.run(usuario.id, id, 'INSERT', datos.nombre, solicitud, fecha);
      return { punto: serializarPunto(requerirFila(id), usuario), ...puntaje.get(usuario.id), premio };
    });
  }

  function editar(id, entrada, usuario) {
    return transaccion(db, () => {
      const anterior = requerirFila(id);
      comprobarEdicion(anterior, entrada.version, usuario);
      const datos = prepararDatos(entrada, serializarPunto(anterior, usuario), usuario);
      const fecha = new Date().toISOString();
      db.prepare(`
        UPDATE puntos SET nombre=?, direccion=?, lat=?, lng=?, estado=?, capacidad=?, horario=?, detalles=?,
          abierto=?, verificado=?, version=version+1, actualizado_en=?
        WHERE id=?
      `).run(
        datos.nombre, datos.direccion, datos.lat, datos.lng, datos.estado, datos.capacidad,
        datos.horario, datos.detalles, datos.abierto, datos.verificado, fecha, id
      );
      guardarRelaciones(id, datos);
      registrar.run(usuario.id, id, 'UPDATE', datos.nombre, null, fecha);
      return serializarPunto(requerirFila(id), usuario);
    });
  }

  function eliminar(id, version, usuario) {
    return transaccion(db, () => {
      const anterior = requerirFila(id);
      comprobarEdicion(anterior, version, usuario);
      const creacion = db.prepare("SELECT solicitud FROM bitacora WHERE punto_id = ? AND operacion = 'INSERT'").get(id);
      if (anterior.origen === 'comunidad' && anterior.autor_id && !creacion?.solicitud?.startsWith('legacy-')) {
        sumar.run(-50, anterior.autor_id);
      }
      db.prepare('DELETE FROM puntos WHERE id = ?').run(id);
      registrar.run(usuario.id, id, 'DELETE', anterior.nombre, null, new Date().toISOString());
      return puntaje.get(usuario.id);
    });
  }

  function llegada(id, usuario) {
    return transaccion(db, () => {
      const solicitud = `llegada-${id}`;
      const fila = requerirFila(id);
      const previo = db.prepare('SELECT 1 FROM bitacora WHERE usuario_id = ? AND solicitud = ?').get(usuario.id, solicitud);
      if (!previo) {
        registrar.run(usuario.id, id, 'LLEGADA', fila.nombre, solicitud, new Date().toISOString());
        sumar.run(50, usuario.id);
      }
      return { ...puntaje.get(usuario.id), premio: previo ? 0 : 50 };
    });
  }

  function favorito(id, guardado, usuario) {
    if (guardado) {
      transaccion(db, () => {
        requerirFila(id);
        db.prepare('INSERT OR IGNORE INTO favoritos (usuario_id, punto_id) VALUES (?, ?)').run(usuario.id, id);
      });
    } else {
      db.prepare('DELETE FROM favoritos WHERE usuario_id = ? AND punto_id = ?').run(usuario.id, id);
    }
    return { guardado };
  }

  function resumen(usuario) {
    return {
      puntos: listar(usuario),
      actividad: db.prepare(`
        SELECT operacion, punto_id AS puntoId, nombre_punto AS nombre, fecha
        FROM bitacora WHERE operacion IN ('INSERT', 'UPDATE', 'DELETE') ORDER BY id DESC LIMIT 12
      `).all()
    };
  }

  return {
    listar,
    buscar: (id, usuario) => serializarPunto(requerirFila(id), usuario),
    foto: (id) => db.prepare('SELECT tipo, datos FROM fotos_punto WHERE punto_id = ?').get(id),
    favoritos: (usuario) => db.prepare('SELECT punto_id AS id FROM favoritos WHERE usuario_id = ?').all(usuario.id).map(fila => fila.id),
    favorito, llegada, crear, editar, eliminar, resumen
  };
}
