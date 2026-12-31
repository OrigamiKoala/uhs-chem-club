import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { defineConfig } from 'vite';
import { leaveOut, packShapes, woff2Only } from './build/slim.mjs';
import { landingInline } from './build/landing-inline.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const BLOCKED_DIRS = ['docs', 'archive', 'scratch', 'tools', 'apps-script', 'assets-src', '.agents', '.claude', '.impeccable'];

/**
 * Local-only rescue hook: when `tools/lib/keep-dropped-art.mjs` is present in the
 * checkout, run it before `dist/` is emptied. On Vercel (`tools/` excluded by
 * `.vercelignore`), this is a safe no-op so production builds never depend on `tools/`.
 */
function optionalKeepDroppedArt() {
  let root, out;
  return {
    name: 'keep-dropped-art',
    apply: 'build',
    configResolved(c) {
      root = c.root;
      out = path.resolve(c.root, c.build.outDir);
    },
    async buildStart() {
      const helperPath = path.join(root, 'tools/lib/keep-dropped-art.mjs');
      if (!fs.existsSync(helperPath)) return;
      const { rescue } = await import(helperPath);
      for (const f of rescue(path.join(out, 'art'), path.join(root, 'public/art'), path.join(root, 'assets-src/art'))) {
        console.log(`moved to ${path.relative(root, f)}: it was only in dist/art`);
      }
    }
  };
}

/**
 * Hard build guard: fail immediately if any website source ever imports from
 * repository-only directories (`docs/`, `archive/`, `scratch/`, `tools/`, etc.).
 */
function blockRepoOnlyImports() {
  return {
    name: 'block-repo-only-imports',
    resolveId(source, importer) {
      if (!importer || !source.startsWith('.')) return null;
      const clean = source.split('?')[0];
      const resolved = path.resolve(path.dirname(importer), clean);
      const rel = path.relative(ROOT, resolved).split(path.sep).join('/');
      for (const dir of BLOCKED_DIRS) {
        if (rel === dir || rel.startsWith(`${dir}/`)) {
          this.error(`Website source (${path.relative(ROOT, importer)}) must not import repo-only path "${rel}".`);
        }
      }
      return null;
    }
  };
}

/**
 * Remove non-runtime files copied from `public/` into `dist/` (macOS `.DS_Store`,
 * texture/model license docs, stray markdown/PDFs). The originals stay in `public/`
 * tracked by git; only the deployed `dist/` output stays clean.
 */
function pruneBuildOutput() {
  let outDir;
  const shouldDrop = (name) =>
    name === '.DS_Store' ||
    /^LICENSE([.-].+)?$/i.test(name) ||
    /\.(md|pdf)$/i.test(name);

  function sweep(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) sweep(full);
      else if (shouldDrop(entry.name)) fs.rmSync(full, { force: true });
    }
  }

  return {
    name: 'prune-build-output',
    apply: 'build',
    configResolved(c) {
      outDir = path.resolve(c.root, c.build.outDir);
    },
    closeBundle() {
      sweep(outDir);
    }
  };
}

/**
 * The pages search engines read (/topics, /topics/<slug>, /about) and sitemap.xml: `build/pages.mjs`. It is imported by
 * address, so Vite does not bundle it (and every bench behind it) into this config.
 */
const PAGES = pathToFileURL(path.join(ROOT, 'build/pages.mjs')).href;
function searchPages() {
  let outDir;
  return {
    name: 'search-pages',
    configResolved(c) {
      outDir = path.resolve(c.root, c.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = (req.url || '').split('?')[0].replace(/(.)\/$/, '$1');
        if (url !== '/about' && url !== '/sitemap.xml' && !/^\/topics(\/|$)/.test(url)) return next();
        try {
          const { pages, fill, sitemap, FRAME } = await import(PAGES);
          if (url === '/sitemap.xml') { res.setHeader('Content-Type', 'application/xml'); return res.end(sitemap()); }
          const page = pages().find(p => p.url === url);
          if (!page) return next();
          const html = await server.transformIndexHtml(`/${FRAME}`, fill(fs.readFileSync(path.join(ROOT, FRAME), 'utf8'), page));
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          res.end(html);
        } catch (err) { next(err); }
      });
    },
    closeBundle: {
      sequential: true,
      async handler() {
        if (this.meta?.watchMode || !fs.existsSync(path.join(outDir, 'page.html'))) return;
        const { writePages } = await import(PAGES);
        console.log(`wrote ${writePages(outDir)} search pages and sitemap.xml`);
      }
    }
  };
}

async function handleApiRequest(req, res) {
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
}

export default defineConfig({
  // ONE COPY OF THREE. Every bare `three` import (ours and the addons') resolves to the WebGPU build,
  // which carries the core classes too, so the bundle never holds two builds side by side
  // (docs/plans/webgpu-bake.md). Node checks import plain `three`, which shares the same core.
  resolve: {
    alias: [{ find: /^three$/, replacement: 'three/webgpu' }]
  },
  server: {
    port: 3000,
    open: false,
    fs: {
      deny: ['.env', '.env.*', '**/docs/**', '**/archive/**', '**/scratch/**', '**/apps-script/**', '**/.agents/**', '**/.claude/**', '**/.impeccable/**']
    }
  },
  build: {
    target: 'esnext',
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      input: {
        main: path.resolve(ROOT, 'index.html'),
        notFound: path.resolve(ROOT, '404.html'),
        page: path.resolve(ROOT, 'page.html')
      }
    }
  },
  plugins: [
    optionalKeepDroppedArt(),
    blockRepoOnlyImports(),
    pruneBuildOutput(),
    woff2Only(),
    leaveOut(),
    packShapes(),
    searchPages(),
    landingInline(ROOT),
    {
      name: 'inline-crystal-worker',
      transformIndexHtml(html, ctx) {
        if (ctx?.filename && !ctx.filename.endsWith('index.html')) return html;
        const crystalPath = path.join(ROOT, 'public/loading/crystal.js');
        if (!fs.existsSync(crystalPath)) return html;
        const src = fs.readFileSync(crystalPath, 'utf8')
          .replace(/^export /gm, '')
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .replace(/^\s*\/\/.*$/gm, '')
          .replace(/\n{2,}/g, '\n')
          .replace(/<\/script/gi, '<\\/script');
        return html.replace(
          '<!--CRYSTAL_WORKER_INLINE-->',
          `<script id="crystal-worker-src" type="text/plain">${src}</script>`
        );
      }
    },
    {
      name: 'non-blocking-app-css',
      transformIndexHtml: {
        order: 'post',
        handler(html, ctx) {
          // Only apply to index.html, which has #loading-screen and src/main.js waiting
          // for data-app-css. 404.html loads its small stylesheet synchronously with no flash.
          if (ctx?.filename && !ctx.filename.endsWith('index.html')) return html;
          return html.replace(
            /<link rel="stylesheet"(?: crossorigin)? href="(\/(?:assets|src\/styles)\/[^"]+\.css)">/g,
            '<link rel="stylesheet" crossorigin href="$1" data-app-css media="print" onload="this.media=\'all\';this.dataset.loaded=\'1\'">'
              + '<noscript><link rel="stylesheet" crossorigin href="$1"></noscript>'
          );
        }
      }
    },
    {
      name: 'api-and-404-middleware',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          if (req.url && req.url.startsWith('/api/')) {
            return handleApiRequest(req, res);
          }

          // Block repo-only paths and unknown HTML navigations with our real 404 page in dev too.
          if (req.url && req.method === 'GET') {
            const [urlPath, query = ''] = req.url.split('?');
            // Vite's own cache is served whatever folder it lies in (the headless tools keep theirs under .claude/).
            const cache = path.relative(ROOT, server.config.cacheDir).split(path.sep).join('/');
            if (urlPath.startsWith(`/${cache}/`)) return next();
            const firstSeg = urlPath.replace(/^\/+/, '').split('/')[0];
            // Vite serves `import readme from '../../README.md?raw'` (src/screens/info.js) as `/README.md?raw`.
            const isRawReadmeImport = urlPath === '/README.md' && /(?:^|&)raw(?:=|&|$)/.test(query);
            const isBlockedPrefix = !isRawReadmeImport && (
              BLOCKED_DIRS.includes(firstSeg) ||
              ['PRODUCT.md', 'CLAUDE.md', 'DESIGN.md', 'AGENTS.md', 'README.md'].includes(firstSeg)
            );
            const isViteInternal = urlPath === '/' || urlPath === '/index.html' || urlPath === '/404.html' ||
              urlPath.startsWith('/@') || urlPath.startsWith('/src/') || urlPath.startsWith('/node_modules/') ||
              isRawReadmeImport;
            const existsInPublic = !isViteInternal && !isBlockedPrefix &&
              fs.existsSync(path.join(ROOT, 'public', urlPath.replace(/^\/+/, '')));
            const isHtmlNav = (req.headers.accept || '').includes('text/html');

            if (isBlockedPrefix || (!isViteInternal && !existsInPublic && isHtmlNav)) {
              try {
                const raw404 = fs.readFileSync(path.join(ROOT, '404.html'), 'utf8');
                const html = await server.transformIndexHtml(urlPath, raw404);
                res.statusCode = 404;
                res.setHeader('Content-Type', 'text/html; charset=utf-8');
                return res.end(html);
              } catch (err) {
                res.statusCode = 404;
                return res.end('404 Not Found');
              }
            }
          }
          next();
        });
      },
      configurePreviewServer(server) {
        const distDir = path.resolve(ROOT, server.config.build.outDir);
        server.middlewares.use(async (req, res, next) => {
          if (req.url && req.url.startsWith('/api/')) {
            return handleApiRequest(req, res);
          }

          if (req.url && req.method === 'GET') {
            const [urlPath] = req.url.split('?');
            const isRoot = urlPath === '/' || urlPath === '/index.html' || urlPath === '/404.html';
            const rel = urlPath.replace(/^\/+/, '');
            const resolved = path.resolve(distDir, rel);
            const insideDist = resolved.startsWith(distDir + path.sep);
            const existsInDist = !isRoot && insideDist && fs.existsSync(resolved);
            const isHtmlNav = (req.headers.accept || '').includes('text/html');

            if (!isRoot && !existsInDist && isHtmlNav) {
              const dist404 = path.join(distDir, '404.html');
              res.statusCode = 404;
              res.setHeader('Content-Type', 'text/html; charset=utf-8');
              return res.end(fs.existsSync(dist404) ? fs.readFileSync(dist404, 'utf8') : '404 Not Found');
            }
          }
          next();
        });
      }
    }
  ]
});
