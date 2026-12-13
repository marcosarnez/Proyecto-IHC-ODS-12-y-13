import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, rmdirSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createClient } from '@libsql/client';
import { crearApi } from '../server/api.js';
import { abrirBase, conectarTurso } from '../server/db.js';
import { esCorreoUCBValido } from '../shared/validacion.js';

async function iniciar(opciones = {}) {
  const api = crearApi(opciones);
  const server = createServer(api.atender);
  await new Promise(resolver => server.listen(0, '127.0.0.1', resolver));
  const origen = `http://127.0.0.1:${server.address().port}`;
  return {
    origen,
    async pedir(ruta, metodo = 'GET', cuerpo, cookie, headers = {}) {
      const respuesta = await fetch(origen + '/api' + ruta, {
        method: metodo,
        headers: { ...(cuerpo ? { 'Content-Type': 'application/json' } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined
      });
      const datos = (respuesta.headers.get('Content-Type') || '').includes('application/json')
        ? await respuesta.json()
        : new Uint8Array(await respuesta.arrayBuffer());
      return { estado: respuesta.status, datos, cookie: respuesta.headers.get('Set-Cookie') };
    },
    async cerrar() {
      await new Promise((resolver, rechazar) => server.close(error => error ? rechazar(error) : resolver()));
      api.cerrar();
    }
  };
}

async function ingresar(app, email) {
  const codigo = await app.pedir('/auth/codigo', 'POST', { email, nombre: 'Cuenta de prueba' });
  assert.equal(codigo.estado, 201, JSON.stringify(codigo.datos));
  const sesion = await app.pedir('/auth/verificar', 'POST', { id: codigo.datos.id, codigo: codigo.datos.codigoDemo });
  assert.equal(sesion.estado, 200, JSON.stringify(sesion.datos));
  assert.match(sesion.cookie, /HttpOnly; SameSite=Lax/);
  return sesion.cookie.split(';')[0];
}

const informe = {
  nombre: 'Punto de prueba PET', direccion: 'Patio central de la UCB',
  lat: -17.6939, lng: -63.1481, estado: 'operativo', materiales: ['plastico', 'carton'],
  solicitud: '6c35cfb4-8e47-4491-bf65-1487ee79314f'
};

test('validación institucional, caducidad, intentos y sesión', async t => {
  let ahora = Date.now();
  const app = await iniciar({ db: abrirBase(':memory:'), fechaActual: () => ahora });
  t.after(() => app.cerrar());
  assert.equal(esCorreoUCBValido(' Estudiante.Demo@UCB.EDU.BO '), true);
  for (const email of ['correo@gmail.com', 'a..b@ucb.edu.bo', 'a@ucb.edu.bo.otro', '@ucb.edu.bo']) {
    assert.equal(esCorreoUCBValido(email), false);
    assert.equal((await app.pedir('/auth/codigo', 'POST', { email })).estado, 422);
  }
  const email = 'estudiante.demo@ucb.edu.bo';
  const primero = await app.pedir('/auth/codigo', 'POST', { email });
  assert.equal(primero.estado, 201);
  assert.equal((await app.pedir('/auth/codigo', 'POST', { email })).estado, 429);
  assert.equal((await app.pedir('/sesion')).datos.usuario, null);
  assert.equal((await app.pedir('/puntos', 'POST', informe)).estado, 401);
  for (let vez = 0; vez < 5; vez++) {
    const otroCodigo = primero.datos.codigoDemo === '123456' ? '654321' : '123456';
    assert.equal((await app.pedir('/auth/verificar', 'POST', { id: primero.datos.id, codigo: otroCodigo })).estado, 422);
  }
  assert.equal((await app.pedir('/auth/verificar', 'POST', { id: primero.datos.id, codigo: primero.datos.codigoDemo })).estado, 422);
  ahora += 60_000;
  const vencido = await app.pedir('/auth/codigo', 'POST', { email });
  ahora += 10 * 60_000;
  assert.equal((await app.pedir('/auth/verificar', 'POST', { id: vencido.datos.id, codigo: vencido.datos.codigoDemo })).estado, 422);
  const codigo = await app.pedir('/auth/codigo', 'POST', { email });
  const datos = { id: codigo.datos.id, codigo: codigo.datos.codigoDemo };
  const sesion = await app.pedir('/auth/verificar', 'POST', datos);
  assert.equal(sesion.datos.usuario.rol, 'estudiante');
  assert.equal((await app.pedir('/auth/verificar', 'POST', datos)).estado, 422);
  const cookie = sesion.cookie.split(';')[0];
  assert.equal((await app.pedir('/auth/salir', 'POST', undefined, cookie)).estado, 200);
  assert.equal((await app.pedir('/sesion', 'GET', undefined, cookie)).datos.usuario, null);
});

test('CRUD real y autorizado, transacciones, favoritos y persistencia tras reinicio', async t => {
  const carpeta = mkdtempSync(join(tmpdir(), 'ecoreport-test-'));
  const ruta = join(carpeta, 'prueba.sqlite');
  let app = await iniciar({ db: abrirBase(ruta) });
  t.after(async () => {
    await app.cerrar();
    for (const archivo of [ruta, ruta + '-wal', ruta + '-shm']) {
      if (existsSync(archivo)) unlinkSync(archivo);
    }
    rmdirSync(carpeta);
  });
  const estudiante = await ingresar(app, 'estudiante.demo@ucb.edu.bo');
  const otro = await ingresar(app, 'compania.demo@ucb.edu.bo');
  const admin = await ingresar(app, 'admin.demo@ucb.edu.bo');
  assert.equal((await app.pedir('/admin/resumen', 'GET', undefined, estudiante)).estado, 403);
  assert.equal((await app.pedir('/admin/resumen', 'GET', undefined, admin)).datos.puntos.length, 6);
  const incorrecto = await app.pedir('/puntos', 'POST', { ...informe, materiales: [], lat: -16.5 }, estudiante);
  assert.equal(incorrecto.estado, 422);
  assert.deepEqual(Object.keys(incorrecto.datos.errores).sort(), ['coordenadas', 'materiales']);
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMB/YoTdhsAAAAASUVORK5CYII=';
  const creado = await app.pedir('/puntos', 'POST', { ...informe, verificadoUCB: true, foto: png }, estudiante);
  assert.equal(creado.estado, 201, JSON.stringify(creado.datos));
  const { id, version } = creado.datos.punto;
  assert.equal(creado.datos.ecoPuntos, 50);
  assert.equal(creado.datos.punto.verificadoUCB, false);
  assert.equal((await app.pedir(`/puntos/${id}/foto`)).estado, 200);
  const repetido = await app.pedir('/puntos', 'POST', { ...informe, foto: png }, estudiante);
  assert.equal(repetido.datos.punto.id, id);
  assert.equal(repetido.datos.ecoPuntos, 50);
  assert.equal((await app.pedir(`/puntos/${id}`, 'PATCH', { nombre: 'Otros datos', version }, otro)).estado, 403);
  assert.equal((await app.pedir(`/puntos/${id}/favorito`, 'PUT', { guardado: true }, otro)).estado, 200);
  assert.deepEqual((await app.pedir('/favoritos', 'GET', undefined, otro)).datos.favoritos, [id]);
  assert.deepEqual((await app.pedir('/favoritos', 'GET', undefined, estudiante)).datos.favoritos, []);

  await app.cerrar();
  app = await iniciar({ db: abrirBase(ruta) });
  const leido = await app.pedir(`/puntos/${id}`);
  assert.equal(leido.estado, 200);
  assert.equal(leido.datos.punto.nombre, informe.nombre);
  assert.equal(leido.datos.punto.propio, false);
  const editado = await app.pedir(`/puntos/${id}`, 'PATCH', {
    nombre: 'EcoPunto PET actualizado', version, verificadoUCB: true, estado: 'medio', materiales: ['vidrio']
  }, admin);
  assert.equal(editado.estado, 200, JSON.stringify(editado.datos));
  assert.equal(editado.datos.punto.version, 2);
  assert.equal(editado.datos.punto.capacidad, '50%');
  assert.equal(editado.datos.punto.verificadoUCB, true);
  assert.equal((await app.pedir(`/puntos/${id}`, 'DELETE', { version }, estudiante)).estado, 409);
  const antesDeBorrar = new DatabaseSync(ruta, { readOnly: true });
  assert.equal(antesDeBorrar.prepare('SELECT material_id FROM punto_material WHERE punto_id = ?').get(id).material_id, 'vidrio');
  antesDeBorrar.close();
  assert.equal((await app.pedir(`/puntos/${id}`, 'DELETE', { version: 2 }, estudiante)).estado, 200);
  assert.equal((await app.pedir(`/puntos/${id}`)).estado, 404);
  assert.equal((await app.pedir(`/puntos/${id}/foto`)).estado, 404);
  assert.deepEqual((await app.pedir('/favoritos', 'GET', undefined, otro)).datos.favoritos, []);
  assert.equal((await app.pedir('/sesion', 'GET', undefined, estudiante)).datos.usuario.ecoPuntos, 0);
  const resumen = (await app.pedir('/admin/resumen', 'GET', undefined, admin)).datos;
  assert.deepEqual(resumen.actividad.filter(fila => fila.puntoId === id).map(fila => fila.operacion), ['DELETE', 'UPDATE', 'INSERT']);
  const base = new DatabaseSync(ruta, { readOnly: true });
  assert.equal(base.prepare('SELECT count(*) AS cantidad FROM puntos WHERE id = ?').get(id).cantidad, 0);
  assert.equal(base.prepare('SELECT count(*) AS cantidad FROM punto_material WHERE punto_id = ?').get(id).cantidad, 0);
  assert.deepEqual(base.prepare('PRAGMA foreign_key_check').all(), []);
  base.close();
  const gestion = await app.pedir('/puntos', 'POST', { ...informe, desdePanel: true, verificadoUCB: true }, admin);
  assert.equal(gestion.estado, 201);
  assert.equal(gestion.datos.punto.origen, 'gestion');
  assert.equal(gestion.datos.punto.verificadoUCB, true);
  assert.equal(gestion.datos.premio, 0);
  assert.equal((await app.pedir(`/puntos/${gestion.datos.punto.id}`, 'DELETE', { version: 1 }, admin)).estado, 200);
});

test('modo de correo real entrega al adaptador y omite el código en la respuesta', async t => {
  let correoEntregado;
  const app = await iniciar({
    db: abrirBase(':memory:'),
    correo: {
      demo: false, seguro: true, origen: 'https://ecoreport.example',
      admins: new Set(['jurado.demo@ucb.edu.bo']),
      entregar: (email, codigo) => { correoEntregado = { email, codigo }; }
    }
  });
  t.after(() => app.cerrar());
  const solicitado = await app.pedir('/auth/codigo', 'POST', { email: 'Jurado.Demo@ucb.edu.bo', nombre: 'Prueba' });
  assert.equal(solicitado.estado, 201);
  assert.equal(solicitado.datos.codigoDemo, undefined);
  assert.equal(correoEntregado.email, 'jurado.demo@ucb.edu.bo');
  const sesion = await app.pedir('/auth/verificar', 'POST', { id: solicitado.datos.id, codigo: correoEntregado.codigo });
  assert.match(sesion.cookie, /Secure/);
  assert.equal(sesion.datos.usuario.rol, 'admin');
});

test('el contrato de Turso inicializa el catálogo y protege la demo alojada', async t => {
  const cliente = createClient({ url: ':memory:' });
  const inicial = await conectarTurso(cliente);
  assert.equal((await inicial.una('PRAGMA user_version')).user_version, 0);
  assert.equal((await inicial.una('SELECT MAX(version) AS version FROM migraciones_ecoreport')).version, 2);
  const db = await conectarTurso(cliente);
  const env = { ECOREPORT_DEMO_ACCESS: 'clave-ficticia-para-pruebas', TURSO_AUTH_TOKEN: 'firma-ficticia-de-prueba' };
  const opciones = { db: { ...db, close: () => {} }, alojado: true, env };
  const emisor = await iniciar(opciones);
  const verificador = await iniciar(opciones);
  t.after(async () => {
    await Promise.all([emisor.cerrar(), verificador.cerrar()]);
    db.close();
  });
  assert.equal((await emisor.pedir('/puntos')).datos.puntos.length, 6);
  assert.equal((await emisor.pedir('/sesion')).datos.demoProtegida, true);
  const cuenta = { email: 'admin.demo@ucb.edu.bo', nombre: 'Administrador de prueba' };
  assert.equal((await emisor.pedir('/auth/codigo', 'POST', cuenta)).estado, 403);
  const respuesta = await emisor.pedir('/auth/codigo', 'POST', { ...cuenta, claveDemo: env.ECOREPORT_DEMO_ACCESS });
  assert.equal(respuesta.estado, 201);
  const sesion = await verificador.pedir('/auth/verificar', 'POST', { id: respuesta.datos.id, codigo: respuesta.datos.codigoDemo });
  assert.equal(sesion.datos.usuario.rol, 'admin');
  assert.match(sesion.cookie, /Secure/);
  const cookie = sesion.cookie.split(';')[0];
  const alta = await verificador.pedir('/puntos', 'POST', { ...informe, desdePanel: true }, cookie);
  assert.equal(alta.estado, 201);
  assert.equal((await emisor.pedir('/puntos')).datos.puntos.length, 7);
});
