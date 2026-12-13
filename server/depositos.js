import { estimarDeposito } from '../shared/impacto.js';
import { ErrorHttp } from './errores.js';

export function impactoDe(db, id) {
  return db.una(`
    SELECT count(*) AS depositos, coalesce(sum(kg_estimados), 0) AS kg, coalesce(sum(co2_estimado), 0) AS co2
    FROM depositos WHERE usuario_id = ?
  `, id);
}

export function registrarDeposito(db, { material, unidades, solicitud }, usuario) {
  const impacto = estimarDeposito(material, unidades);
  if (!impacto || typeof solicitud !== 'string' || !/^[a-f0-9-]{36}$/.test(solicitud)) {
    throw new ErrorHttp(422, 'Elige un material e indica entre 1 y 500 unidades enteras.');
  }
  return db.transaccion(async tx => {
    const creacion = await tx.cambiar(`
      INSERT OR IGNORE INTO depositos (usuario_id, solicitud, material_id, unidades, kg_estimados, co2_estimado, fecha)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, usuario.id, solicitud, material, unidades, impacto.kg, impacto.co2, new Date().toISOString());
    if (creacion) await tx.cambiar('UPDATE usuarios SET eco_puntos = eco_puntos + 25 WHERE id = ?', usuario.id);
    return {
      ecoPuntos: (await tx.una('SELECT eco_puntos FROM usuarios WHERE id = ?', usuario.id)).eco_puntos,
      impacto: await impactoDe(tx, usuario.id),
      premio: creacion ? 25 : 0
    };
  });
}
