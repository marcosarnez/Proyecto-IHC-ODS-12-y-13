import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import puntos from '../src/data/puntos.json' with { type: 'json' };
import { MATERIALES } from '../shared/catalogo.js';

export const archivoBase = () => resolve(process.env.ECOREPORT_DB_PATH || 'data/ecoreport.sqlite');
const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const schemaDepositos = readFileSync(new URL('./depositos.sql', import.meta.url), 'utf8');
const schemaCredenciales = readFileSync(new URL('./credenciales.sql', import.meta.url), 'utf8');

function transaccionLocal(db, ejecutar) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const resultado = ejecutar();
    db.exec('COMMIT');
    return resultado;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function prepararCatalogo() {
  const cambios = MATERIALES.map(fila => [ 'INSERT INTO materiales (id, nombre) VALUES (?, ?)', fila.id, fila.nombre ]);
  const insertar = `
    INSERT INTO puntos (
      id, origen, nombre, direccion, lat, lng, estado, capacidad, horario, detalles,
      abierto, verificado, creado_en, actualizado_en
    ) VALUES (?, 'catalogo', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  const fecha = new Date().toISOString();
  for (const punto of puntos) {
    cambios.push([
      insertar,
      punto.id, punto.nombre, punto.direccion, punto.lat, punto.lng, punto.estado,
      parseInt(punto.capacidad, 10), punto.horario, punto.detalles,
      Number(punto.abierto), Number(punto.verificadoUCB), fecha, fecha
    ]);
    for (const id of punto.materiales) cambios.push(['INSERT INTO punto_material (punto_id, material_id) VALUES (?, ?)', punto.id, id]);
  }
  return cambios;
}

const MIGRACIONES = [
  { version: 1, sql: schema },
  { version: 2, sql: schemaDepositos },
  { version: 3, sql: schemaCredenciales }
];

export function abrirBase(ruta = archivoBase()) {
  if (ruta !== ':memory:') mkdirSync(dirname(ruta), { recursive: true });
  const db = new DatabaseSync(ruta);
  try {
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    transaccionLocal(db, () => {
      const version = db.prepare('PRAGMA user_version').get().user_version;
      for (const migracion of MIGRACIONES) {
        if (version >= migracion.version) continue;
        db.exec(migracion.sql);
        if (migracion.version === 1) {
          for (const [sql, ...args] of prepararCatalogo()) db.prepare(sql).run(...args);
        }
        db.exec(`PRAGMA user_version = ${migracion.version}`);
      }
    });
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

export function adaptarSqlite(db) {
  let pendiente = Promise.resolve();
  function enCola(accion) {
    const resultado = pendiente.then(accion);
    pendiente = resultado.catch(() => {});
    return resultado;
  }
  const directa = {
    una: (sql, ...args) => db.prepare(sql).get(...args),
    todas: (sql, ...args) => db.prepare(sql).all(...args),
    cambiar: (sql, ...args) => db.prepare(sql).run(...args).changes
  };
  return {
    una: (...args) => enCola(() => directa.una(...args)),
    todas: (...args) => enCola(() => directa.todas(...args)),
    cambiar: (...args) => enCola(() => directa.cambiar(...args)),
    transaccion: (accion) => enCola(async () => {
      db.exec('BEGIN IMMEDIATE');
      try {
        const resultado = await accion(directa);
        db.exec('COMMIT');
        return resultado;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }),
    close: () => enCola(() => db.close())
  };
}

async function versionTurso(db) {
  const tabla = await db.una("SELECT name FROM sqlite_schema WHERE type = 'table' AND name = 'migraciones_ecoreport'");
  if (!tabla) return null;
  const { version } = await db.una('SELECT COALESCE(MAX(version), 0) AS version FROM migraciones_ecoreport');
  return version;
}

export async function conectarTurso(cliente) {
  const consultar = (conexion) => ({
    una: async (sql, ...args) => (await conexion.execute({ sql, args })).rows[0],
    todas: async (sql, ...args) => (await conexion.execute({ sql, args })).rows,
    cambiar: async (sql, ...args) => (await conexion.execute({ sql, args })).rowsAffected
  });
  const base = {
    ...consultar(cliente),
    async transaccion(accion) {
      const tx = await cliente.transaction('write');
      try {
        const resultado = await accion(consultar(tx), tx);
        await tx.commit();
        return resultado;
      } catch (error) {
        if (!tx.closed) await tx.rollback();
        throw error;
      } finally {
        tx.close();
      }
    },
    close: () => cliente.close()
  };

  if ((await versionTurso(base) ?? 0) < MIGRACIONES.at(-1).version) {
    await base.transaccion(async (db, tx) => {
      const registrada = await versionTurso(db);
      const version = registrada ?? (await db.una('PRAGMA user_version')).user_version;
      if (registrada === null) {
        await db.cambiar('CREATE TABLE migraciones_ecoreport (version INTEGER PRIMARY KEY CHECK (version > 0)) STRICT');
        if (version > 0) await db.cambiar('INSERT INTO migraciones_ecoreport (version) VALUES (?)', version);
      }
      for (const migracion of MIGRACIONES) {
        if (version >= migracion.version) continue;
        await tx.executeMultiple(migracion.sql);
        if (migracion.version === 1) {
          await tx.batch(prepararCatalogo().map(([sql, ...args]) => ({ sql, args })));
        }
        await db.cambiar('INSERT INTO migraciones_ecoreport (version) VALUES (?)', migracion.version);
      }
    });
  }
  return base;
}
