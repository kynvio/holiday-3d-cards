import { defineConfig, type Connect } from 'vite';

import { fileURLToPath } from 'node:url';
import { refreshModelManifest } from './scripts/model-manifest';
import { assetBase, sceneIds } from './src/config/scenes.config';

const modelsDirectory = fileURLToPath(new URL('./public/models/', import.meta.url));
const entries = ['index', ...sceneIds];
const publicPath = new RegExp('^/(zh/)?christmas(?:/(' + sceneIds.join('|') + '))?/?$');
const legacyHtmlPath = new RegExp('^/(zh/)?(' + entries.join('|') + ')\\.html$');
// Mirror the public deployment routes while serving the same bilingual MPA documents under base.
const publicRoutes: Connect.NextHandleFunction = (request, _response, next) => {
  const url = new URL(request.url ?? '/', 'http://localhost');
  const route = url.pathname.match(publicPath) ?? url.pathname.match(legacyHtmlPath);
  if (route) request.url = assetBase + '/' + (route[1] || '') + (route[2] || 'index') + '.html' + url.search;
  next();
};
export default defineConfig({
  base: assetBase + '/',
  plugins: [{
    name: 'holiday-public-routes',
    buildStart() { refreshModelManifest(modelsDirectory); },
    configureServer(server) {
      server.middlewares.use(publicRoutes);
      const onModelChange = (file: string) => {
        if (file.startsWith(modelsDirectory) && /\.(glb|spz)$/.test(file)) refreshModelManifest(modelsDirectory);
      };
      server.watcher.on('add', onModelChange).on('unlink', onModelChange);
    },
    configurePreviewServer(server) { server.middlewares.use(publicRoutes); }
  }],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 3000,
    rollupOptions: {
      input: ['', 'zh/'].flatMap(prefix => entries.map(id => prefix + id + '.html')),
      output: {
        onlyExplicitManualChunks: true,
        manualChunks(id) {
          if (id.includes('/node_modules/@sparkjsdev/spark/')) return 'vendor-spark';
          if (id.includes('/node_modules/three/')) return 'vendor-three';
          if (id.includes('/node_modules/qrcode-generator/')) return 'vendor-qr';
        }
      }
    }
  }
});
