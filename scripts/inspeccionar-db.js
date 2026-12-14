import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { archivoBase } from '../server/db.js';
import { esCorreoUCBValido, normalizarCorreo } from '../shared/validacion.js';

function mostrarCuenta(db, correo) {
  const email = normalizarCorreo(correo);
  if (!esCorreoUCBValido(email)) {
    console.error('Uso: npm run db:inspeccionar -- --cuentas usuario@ucb.edu.bo');
    process.exitCode = 1;
    return;
  }
  console.log('\nCuenta y reportes asociados');
  console.table(db.prepare(`
    SELECT u.id, u.nombre, u.email,
      CASE WHEN u.correo_verificado_en = '' THEN 'Contraseña' ELSE 'Código' END AS acceso,
      (SELECT count(*) FROM puntos p WHERE p.autor_id = u.id) AS reportes
    FROM usuarios u WHERE u.email = ?
  `).all(email));
}

function mostrarPuntos(db, busqueda) {
  const filtro = busqueda ? 'WHERE p.id = ? OR instr(lower(p.nombre), lower(?)) > 0' : '';
  const argumentos = busqueda ? [busqueda, busqueda] : [];
  console.log('\nPuntos y materiales guardados');
  console.table(db.prepare(`
    SELECT p.id, p.nombre, p.autor_id, p.origen, p.version, p.verificado,
      (SELECT group_concat(m.nombre, ', ')
       FROM punto_material pm JOIN materiales m ON pm.material_id = m.id
       WHERE pm.punto_id = p.id) AS materiales
    FROM puntos p ${filtro}
    ORDER BY p.creado_en DESC, p.id LIMIT 30
  `).all(...argumentos));
  const filtroBitacora = busqueda ? 'WHERE punto_id = ? OR instr(lower(nombre_punto), lower(?)) > 0' : '';
  console.log('\nBitácora de operaciones (perdurable tras eliminar el punto)');
  console.table(db.prepare(`
    SELECT id, operacion, punto_id, nombre_punto, fecha
    FROM bitacora ${filtroBitacora} ORDER BY id DESC LIMIT 15
  `).all(...argumentos));
  console.log('Integridad de claves foráneas:', db.prepare('PRAGMA foreign_key_check').all().length ? 'revisar' : 'correcta');
}

if (existsSync('.env')) process.loadEnvFile('.env');
const ruta = archivoBase();
if (!existsSync(ruta)) {
  console.error('La base aún no existe. Ejecuta npm run dev o npm start para crearla.');
  process.exitCode = 1;
} else {
  const db = new DatabaseSync(ruta, { readOnly: true });
  try {
    console.log('SQLite', db.prepare('SELECT sqlite_version() AS version').get().version, ruta);
    const [argumento, correo] = process.argv.slice(2);
    if (argumento === '--cuentas') mostrarCuenta(db, correo);
    else mostrarPuntos(db, argumento);
  } finally {
    db.close();
  }
}
