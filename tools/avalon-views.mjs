/**
 * avalon-views.mjs — the Avalon from outside, as each part of the game draws it, in the same light from the same places.
 *
 * There is one Avalon: `src/three/ship-exterior.js`. The landing page (`src/landing/build.js`) and the 3D Off sprites (`src/pixel/`) are made
 * from its measurements, and this is how to look at them side by side. `verify:avalon` holds the measurements; this is for the eye.
 *
 *   node tools/avalon-views.mjs <outdir> [view ...] [--of=world,landing] [--size=1600x900]
 *   views: bow, port, starboard, stern, top, front, below
 *
 * Starts its own server (own port and cache, closed at the end).
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import base from '../vite.config.js';
const { chromium } = createRequire(import.meta.url)('playwright');

/** Where the eye stands and what it looks at, in the ship's own metres; `flat` is a drawing with no perspective, that many metres wide. */
const VIEWS = {
  bow: { eye: [24, 9, 30], at: [0, 1.2, -1] }, stern: { eye: [-24, 10, -32], at: [0, 1.4, -2] }, below: { eye: [-20, -9, 26], at: [0, 1.4, -1] },
  port: { eye: [-60, 2, -0.7], at: [0, 2, -0.7], flat: 38 }, starboard: { eye: [60, 2, -0.7], at: [0, 2, -0.7], flat: 38 },
  top: { eye: [0, 60, -0.7], at: [0, 0, -0.7], flat: 38, up: [-1, 0, 0] }, front: { eye: [0, 2, 60], at: [0, 2, 0], flat: 26 }
};
const args = process.argv.slice(2);
const flag = (k, d) => { const a = args.find(s => s.startsWith(`--${k}=`)); return a ? a.slice(a.indexOf('=') + 1) : d; };
const [out, ...names] = args.filter(a => !a.startsWith('--'));
if (!out) { console.error('usage: node tools/avalon-views.mjs <outdir> [view ...] [--of=world,landing] [--size=1600x900]'); process.exit(1); }
const [W, H] = flag('size', '1600x900').split('x').map(Number), of = flag('of', 'world,landing').split(',');
fs.mkdirSync(out, { recursive: true });
const root = fileURLToPath(new URL('..', import.meta.url));
// The dev server hands out nothing from tools/, so the page half goes in as a module of its own.
const STUDIO = '/avalon-studio.js', studio = { name: 'avalon-studio', enforce: 'pre', resolveId: id => (id === STUDIO ? `\0${STUDIO}` : null), load: id => (id === `\0${STUDIO}` ? fs.readFileSync(new URL('./lib/avalon-studio.js', import.meta.url), 'utf8') : null) };
const server = await createServer({ ...base, plugins: [studio, ...(base.plugins || [])], configFile: false, root, cacheDir: `${root}.claude/vite-cache`, logLevel: 'error', server: { port: 3026, hmr: false, watch: null, fs: { strict: false } } });
await server.listen();
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
const done = async code => { await browser.close().catch(() => {}); await server.close().catch(() => {}); process.exit(code); };
process.on('SIGINT', () => done(1));
try {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  page.on('pageerror', e => console.log('pageerror', String(e.stack || e).slice(0, 500)));
  await page.route('**/avalon-views.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><style>body{margin:0;background:#000}</style>' }));
  await page.goto(`http://localhost:${server.config.server.port}/avalon-views.html`);
  await page.evaluate(async () => {
    const mod = document.createElement('script'); mod.type = 'module'; mod.src = '/avalon-studio.js'; document.head.append(mod);
    await new Promise((y, n) => { mod.onload = y; mod.onerror = () => n(new Error('the studio did not load')); });
  });
  for (const what of of) for (const name of names.length ? names : Object.keys(VIEWS)) {
    await page.evaluate(([w, v, W, H]) => window.avalonStudio(w, v, W, H), [what, VIEWS[name], W, H]);
    await page.screenshot({ path: `${out}/${what}-${name}.png` }); console.log(`${out}/${what}-${name}.png`);
  }
  await done(0);
} catch (e) { console.error(e); await done(1); }
