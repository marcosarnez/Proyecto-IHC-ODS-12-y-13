import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import puntos from '../src/data/puntos.json' with { type: 'json' };
import { MATERIALES } from '../shared/catalogo.js';

export const archivoBase = () => resolve(process.env.ECOREPORT_DB_PATH || 'data/ecoreport.sqlite');
const schema = readFileSync(new URL('./schema.sql', import.meta.url), 'utf8');
const schemaDepositos = readFileSync(new URL('./depositos.sql', import.meta.url), 'utf8');

export function transaccion(db, ejecutar) {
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

function migrarCatalogo(db) {
  db.exec(schema);
  const material = db.prepare('INSERT INTO materiales (id, nombre) VALUES (?, ?)');
  for (const fila of MATERIALES) material.run(fila.id, fila.nombre);
  const insertar = db.prepare(`
    INSERT INTO puntos (
      id, origen, nombre, direccion, lat, lng, estado, capacidad, horario, detalles,
      abierto, verificado, creado_en, actualizado_en
    ) VALUES (?, 'catalogo', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const relacion = db.prepare('INSERT INTO punto_material (punto_id, material_id) VALUES (?, ?)');
  const fecha = new Date().toISOString();
  for (const punto of puntos) {
    insertar.run(
      punto.id, punto.nombre, punto.direccion, punto.lat, punto.lng, punto.estado,
      parseInt(punto.capacidad, 10), punto.horario, punto.detalles,
      Number(punto.abierto), Number(punto.verificadoUCB), fecha, fecha
    );
    for (const id of punto.materiales) relacion.run(punto.id, id);
  }
  db.exec('PRAGMA user_version = 1');
}

export function abrirBase(ruta = archivoBase()) {
  if (ruta !== ':memory:') mkdirSync(dirname(ruta), { recursive: true });
  const db = new DatabaseSync(ruta);
  try {
    db.exec('PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    transaccion(db, () => {
      const version = db.prepare('PRAGMA user_version').get().user_version;
      if (version < 1) migrarCatalogo(db);
      if (version < 2) {
        db.exec(schemaDepositos);
        db.exec('PRAGMA user_version = 2');
      }
    });
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}
