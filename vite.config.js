import { resolve } from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import { crearApi } from './server/api.js';

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'ECOREPORT_'), ...process.env };
  function montarApi(server) {
    const api = crearApi({ env });
    server.middlewares.use((req, res, next) => {
      api.atender(req, res).then(atendido => {
        if (atendido === false) next();
      }).catch(next);
    });
    server.httpServer?.once('close', api.cerrar);
  }
  return {
    plugins: [{ name: 'ecoreport-api', configureServer: montarApi, configurePreviewServer: montarApi }],
    server: { port: 5173, host: '127.0.0.1', strictPort: true },
    preview: { host: '127.0.0.1' },
    build: {
      target: 'es2022',
      rollupOptions: {
        input: {
          mapa: resolve('index.html'),
          admin: resolve('admin/index.html'),
          defensa: resolve('diapositivas_presentacion.html')
        }
      }
    }
  };
});
