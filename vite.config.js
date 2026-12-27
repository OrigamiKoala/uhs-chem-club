import { defineConfig } from 'vite';
import { keepDroppedArt } from './tools/lib/keep-dropped-art.mjs';

export default defineConfig({
  // ONE COPY OF THREE. Every bare `three` import (ours and the addons') resolves to the WebGPU build,
  // which carries the core classes too, so the bundle never holds two builds side by side
  // (docs/plans/webgpu-bake.md). Node checks import plain `three`, which shares the same core.
  resolve: {
    alias: [{ find: /^three$/, replacement: 'three/webgpu' }]
  },
  server: {
    port: 3000,
    open: false
  },
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 1000
  },
  plugins: [
    keepDroppedArt(),
    {
      name: 'non-blocking-app-css',
      transformIndexHtml: {
        order: 'post',
        handler(html) {
          // Keep the built stylesheet from blocking First Paint so the inline-styled
          // #loading-screen paints immediately. src/main.js waits for data-app-css
          // before lifting the loading plate so there is never an unstyled flash.
          return html.replace(
            /<link rel="stylesheet" crossorigin href="(\/assets\/[^"]+\.css)">/g,
            '<link rel="stylesheet" crossorigin href="$1" data-app-css media="print" onload="this.media=\'all\';this.dataset.loaded=\'1\'">'
              + '<noscript><link rel="stylesheet" crossorigin href="$1"></noscript>'
          );
        }
      }
    },
    {
      name: 'api-middleware',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (req.url && req.url.startsWith('/api/')) {
            try {
              const { default: handler } = await import('./api/[...route].js');
              await handler(req, res);
            } catch (err) {
              console.error('API middleware error:', err);
              if (!res.headersSent) {
                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify({ ok: false, error: { code: 'INTERNAL_ERROR', message: String(err.message || err) } }));
              }
            }
            return;
          }
          next();
        });
      }
    }
  ]
});
