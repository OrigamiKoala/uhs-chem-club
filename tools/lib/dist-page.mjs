/**
 * dist-page.mjs — a production build of the game, served to a headless browser, for the tools that look at how a world arrives (perf-arrive.mjs)
 * and what changes as one walks through it (pop-meter.mjs). The page starts as a guest who has seen every opening.
 */
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import os, { setPriority } from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
try { setPriority(10); } catch { /* not permitted */ }

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIST = process.env.AVALON_DIST || path.join(os.tmpdir(), 'avalon-perf-dist'); // (another build, to compare with)

/** `build` makes the build afresh (it is kept between runs); `net` Mbit/s, 0 for none; `dpr` the screen's pixels to a CSS pixel; `phone`, `webgl` as the tools' flags. */
export async function openGame({ build = false, net = 0, phone = false, webgl = false, dpr = 1 } = {}) {
if (build || !fs.existsSync(path.join(DIST, 'index.html'))) execSync(`npx vite build --sourcemap --outDir ${DIST} --emptyOutDir`, { cwd: root, stdio: 'ignore' });
const has = k => k === 'webgl' && webgl, NET = net;
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/api/')) { res.writeHead(503, { 'content-type': 'application/json' }); res.end('{"ok":false}'); return; }
  let f = path.join(DIST, url === '/' ? 'index.html' : url);
  if (!f.startsWith(DIST) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(DIST, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-precise-memory-info', ...(has('webgl') || phone ? ['--disable-features=WebGPU'] : [])] });
const quit = async code => { await browser.close().catch(() => {}); server.close(); process.exit(code); };
process.on('SIGINT', () => quit(1)); process.on('SIGTERM', () => quit(1));

async function open() {
  const ctx = await browser.newContext(phone ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true } : { viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('  pageerror', String(e.stack || e).slice(0, 300)));
  page.on('console', m => { if (m.type() === 'error' && !/503|Failed to load resource/.test(m.text())) console.log('  console', m.text().slice(0, 240)); });
  page.on('crash', () => console.log('  THE PAGE CRASHED'));
  await page.goto(BASE);
  await page.waitForFunction(() => window.__avalonSession, null, { timeout: 30000 });
  await page.evaluate(() => { const s = window.__avalonSession; s.startGuest(); s.player = { ...(s.player || {}), team_id: 'T1', player_id: 'guest' }; s.setFlag?.('story_onboarding_completed', true); for (let i = 1; i < 15; i++) s.setFlag?.(`intro_unit${String(i).padStart(2, '0')}`, true); s.saveSession?.(); });
  await page.addInitScript(() => {
    window.__skipVoyage = true;
    window.__arr = { off: null, held: 0, frames: [] };
    const css = '#app, #hud, .loading-screen, #modal-container, body > *:not(canvas):not(:has(canvas)) { opacity: 0 !important; }';
    document.addEventListener('DOMContentLoaded', () => {
      const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      const el = document.getElementById('loading-screen');
      if (el) new MutationObserver(() => { window.__arr.off = el.classList.contains('is-active') ? null : window.__arr.off ?? performance.now(); }).observe(el, { attributes: true, attributeFilter: ['class'] });
      let last = 0; const f = t => { const I = window.__avalonStage?.renderer?.info; if (I && !I.__told) { I.__told = window.__tex = new Map(); const mk = I.createTexture, rm = I.destroyTexture; I.createTexture = function (x) { const b = this.memory.texturesSize; mk.call(this, x); window.__tex.set(x, this.memory.texturesSize - b); }; I.destroyTexture = function (x) { window.__tex.delete(x); rm.call(this, x); }; } const q = window.__avalonStage?.renderer?.userData?.smooth; if (window.__arr.off !== null) { window.__arr.held += q?.lastDeferred || 0; if (last) window.__arr.frames.push([t, t - last]); } last = t; requestAnimationFrame(f); }; requestAnimationFrame(f);
    });
  });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (NET) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 25, downloadThroughput: NET * 125000, uploadThroughput: NET * 125000 });
  return { ctx, page, cdp };
}
return { BASE, open, quit };
}
