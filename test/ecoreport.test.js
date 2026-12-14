import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmdirSync, unlinkSync } from 'node:fs';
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

test('la cuenta UCB con contraseña conserva su autoría y las sesiones previas sobreviven a la migración', async t => {
  const carpeta = mkdtempSync(join(tmpdir(), 'ecoreport-cuenta-'));
  const ruta = join(carpeta, 'cuenta.sqlite');
  let app;
  t.after(async () => {
    await app?.cerrar();
    for (const archivo of [ruta, ruta + '-wal', ruta + '-shm']) {
      if (existsSync(archivo)) unlinkSync(archivo);
    }
    rmdirSync(carpeta);
  });

  const anterior = new DatabaseSync(ruta);
  const tokenAnterior = randomBytes(32).toString('base64url');
  const correoAdmin = 'admin.demo@ucb.edu.bo';
  try {
    for (const archivo of ['schema.sql', 'depositos.sql']) {
      anterior.exec(readFileSync(new URL('../server/' + archivo, import.meta.url), 'utf8'));
    }
    anterior.exec('PRAGMA user_version = 2');
    anterior.prepare('INSERT INTO materiales (id, nombre) VALUES (?, ?), (?, ?)').run('plastico', 'Plástico', 'carton', 'Cartón');
    anterior.prepare('INSERT INTO usuarios (id, email, nombre, correo_verificado_en) VALUES (1, ?, ?, ?)').run(correoAdmin, 'Administrador', new Date().toISOString());
    anterior.prepare('INSERT INTO sesiones (huella, usuario_id, expira_en) VALUES (?, 1, ?)').run(
      createHash('sha256').update(tokenAnterior).digest('hex'), Date.now() + 60_000
    );
  } finally {
    anterior.close();
  }

  const correo = {
    demo: false, seguro: false, origen: null, admins: new Set([correoAdmin]),
    entregar: () => { throw new Error('El acceso con contraseña no usa correo'); }
  };
  const iniciarLocal = () => iniciar({ db: abrirBase(ruta), correo });
  app = await iniciarLocal();
  const adminPrevio = await app.pedir('/sesion', 'GET', undefined, 'ecoreport_session=' + tokenAnterior);
  assert.equal(adminPrevio.datos.usuario.rol, 'admin');

  const cuenta = { nombre: 'Estudiante de prueba', email: ' Alumno.Prueba@UCB.EDU.BO ', contrasena: 'frase ficticia de reciclaje' };
  for (const email of ['alumno@example.com', 'alumno@ucb.edu.bo.example.com']) {
    const invalida = await app.pedir('/auth/registro', 'POST', { ...cuenta, email });
    assert.equal(invalida.estado, 422);
    assert.match(invalida.datos.errores.email, /@ucb\.edu\.bo/);
  }
  assert.equal((await app.pedir('/auth/registro', 'POST', { ...cuenta, contrasena: 'corta' })).estado, 422);
  assert.equal((await app.pedir('/auth/registro', 'POST', { ...cuenta, email: correoAdmin })).estado, 409);

  const registro = await app.pedir('/auth/registro', 'POST', cuenta);
  assert.equal(registro.estado, 201);
  assert.match(registro.cookie, /HttpOnly; SameSite=Lax/);
  const usuario = registro.datos.usuario;
  assert.equal(usuario.email, 'alumno.prueba@ucb.edu.bo');
  assert.equal(usuario.rol, 'estudiante');
  const cookie = registro.cookie.split(';')[0];
  assert.equal((await app.pedir('/auth/registro', 'POST', cuenta)).estado, 409);
  assert.equal((await app.pedir('/auth/codigo', 'POST', { email: usuario.email, nombre: cuenta.nombre })).estado, 409);
  assert.equal((await app.pedir('/auth/ingresar', 'POST', { email: usuario.email, contrasena: 'frase incorrecta de prueba' })).estado, 401);
  const alta = await app.pedir('/puntos', 'POST', informe, cookie);
  assert.equal(alta.estado, 201);
  const id = alta.datos.punto.id;
  assert.equal((await app.pedir('/auth/salir', 'POST', undefined, cookie)).estado, 200);
  assert.equal((await app.pedir('/sesion', 'GET', undefined, cookie)).datos.usuario, null);
  await app.cerrar();
  app = null;

  const copia = new DatabaseSync(ruta, { readOnly: true });
  try {
    assert.equal(copia.prepare('PRAGMA user_version').get().user_version, 3);
    const fila = copia.prepare('SELECT correo_verificado_en, sal, huella FROM usuarios JOIN credenciales_usuario ON usuario_id = id WHERE id = ?').get(usuario.id);
    assert.equal(fila.correo_verificado_en, '');
    assert.match(fila.sal, /^[a-f0-9]{32}$/);
    assert.match(fila.huella, /^[a-f0-9]{64}$/);
    assert.equal(copia.prepare('SELECT autor_id FROM puntos WHERE id = ?').get(id).autor_id, usuario.id);
  } finally {
    copia.close();
  }

  correo.admins.add(usuario.email);
  app = await iniciarLocal();
  const ingreso = await app.pedir('/auth/ingresar', 'POST', cuenta);
  assert.equal(ingreso.estado, 200);
  assert.equal(ingreso.datos.usuario.id, usuario.id);
  assert.equal(ingreso.datos.usuario.rol, 'estudiante');
  const reingreso = ingreso.cookie.split(';')[0];
  assert.equal((await app.pedir('/admin/resumen', 'GET', undefined, reingreso)).estado, 403);
  const punto = await app.pedir(`/puntos/${id}`, 'GET', undefined, reingreso);
  assert.equal(punto.datos.punto.propio, true);
});

test('el contrato de Turso inicializa el catálogo y protege la demo alojada', async t => {
  const cliente = createClient({ url: ':memory:' });
  const inicial = await conectarTurso(cliente);
  assert.equal((await inicial.una('PRAGMA user_version')).user_version, 0);
  assert.equal((await inicial.una('SELECT MAX(version) AS version FROM migraciones_ecoreport')).version, 3);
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

  const estudiante = { nombre: 'Prueba de EcoReport', email: 'reporte.prueba@ucb.edu.bo', contrasena: 'mi frase de acceso de prueba' };
  const registro = await emisor.pedir('/auth/registro', 'POST', estudiante);
  assert.equal(registro.estado, 201);
  assert.match(registro.cookie, /Secure/);
  const ingreso = await verificador.pedir('/auth/ingresar', 'POST', estudiante);
  assert.equal(ingreso.estado, 200);
  assert.equal(ingreso.datos.usuario.id, registro.datos.usuario.id);
  const sesionEstudiante = ingreso.cookie.split(';')[0];
  assert.equal((await verificador.pedir('/admin/resumen', 'GET', undefined, sesionEstudiante)).estado, 403);
});
