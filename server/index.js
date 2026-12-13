import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { crearApi } from './api.js';

if (existsSync('.env')) process.loadEnvFile('.env');
const dist = resolve('dist');
if (!existsSync(resolve(dist, 'index.html'))) {
  console.error('Ejecuta npm run build antes de iniciar el servidor.');
  process.exit(1);
}
const api = crearApi();
const tipos = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const servidor = createServer(async (req, res) => {
  try {
    if (await api.atender(req, res) !== false) return;
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
    const ruta = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (ruta === '/admin') return res.writeHead(308, { Location: '/admin/' }).end();
    const nombre = ruta.endsWith('/') ? `${ruta}index.html` : ruta;
    const archivo = resolve(dist, `.${nombre}`);
    if (archivo.startsWith(dist + sep) && tipos[extname(archivo)] && statSync(archivo, { throwIfNoEntry: false })?.isFile()) {
      res.writeHead(200, { 'Content-Type': tipos[extname(archivo)], 'X-Content-Type-Options': 'nosniff' });
      if (req.method === 'HEAD') return res.end();
      const stream = createReadStream(archivo);
      stream.on('error', () => res.destroy());
      return stream.pipe(res);
    }
    return res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Página no encontrada.');
  } catch {
    if (!res.headersSent) res.writeHead(400);
    res.end();
  }
});

const puerto = Number(process.env.PORT || 5173);
const host = api.demo ? '127.0.0.1' : process.env.ECOREPORT_HOST || '127.0.0.1';
servidor.listen(puerto, host, () => console.log(`EcoReport en http://${host}:${servidor.address().port}`));
servidor.on('close', api.cerrar);
