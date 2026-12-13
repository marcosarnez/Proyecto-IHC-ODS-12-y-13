import { createClient } from '@libsql/client/web';
import { crearApi } from '../server/api.js';
import { conectarTurso } from '../server/db.js';

let conexion;

async function iniciar() {
  const url = process.env.TURSO_DATABASE_URL;
  const authToken = process.env.TURSO_AUTH_TOKEN;
  if (!url || !authToken) throw new Error('DATABASE_UNCONFIGURED');
  const cliente = createClient({ url: url.replace(/^libsql:/, 'https:'), authToken });
  try {
    return crearApi({ alojado: true, db: await conectarTurso(cliente) });
  } catch (error) {
    cliente.close();
    throw error;
  }
}

export default async function atender(req, res) {
  const url = new URL(req.url, 'https://ecoreport.invalid');
  const destino = url.searchParams.get('endpoint') || req.query?.endpoint;
  const ruta = url.pathname === '/api/ecoreport' && typeof destino === 'string' ? `/api/${destino}` : url.pathname;
  try {
    conexion ??= iniciar().catch(error => {
      conexion = null;
      throw error;
    });
    await (await conexion).atender(req, res, ruta);
  } catch (error) {
    console.error('No se abrió la base de EcoReport:', error.code || error.name);
    res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ mensaje: 'La base de EcoReport no está disponible en este momento.' }));
  }
}
