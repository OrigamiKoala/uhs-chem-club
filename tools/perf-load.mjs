#!/usr/bin/env node
/**
 * perf-load.mjs — how long a first visit takes, and what the main thread spends it on. A reading aid, not a check.
 *
 * Serves a production build (with source maps) from this process, opens it in a headless Chrome with a fresh profile
 * (no HTTP cache, no GPU shader cache: a student's first visit), and reports:
 *   - bytes fetched, by kind;
 *   - when the page's scripts ran, when the loading plate came down (the first moment a player can act);
 *   - main-thread time up to then, grouped by source file (CPU profile mapped back through the source maps);
 *   - then IDLE seconds with nothing touched: main-thread busy share and frames the stage drew.
 *
 *   node tools/perf-load.mjs [--build] [--route=#/] [--idle=10] [--top=30] [--webgl] [--guest] [--walk=5] [--settle=8]
 *
 * --guest signs in as a guest with every quest done before loading ROUTE (e.g. --route=#/learn/unit01 lands on that
 * world). --walk=s then holds W and turns for s seconds and reports that too (the cost of walking). --settle=s waits
 * that long after the plate comes down before measuring (a voyage, textures).
 *
 * --fly=tallow,ligar then flies to each world in turn (from --route=#/starmap): how long the loading plate stood before the ship set out, how long
 * the trip took, and every frame of it that came late, with where the ship was. Everything has to have been built before it sets out.
 *
 * --build rebuilds into the scratch folder first (needed after any source change). --webgl forces the WebGL 2 backend
 * (as a Chromebook gets). One headless browser, one page: keep runs short, the Mac's GPU is shared with the desktop.
 */
import { chromium } from 'playwright';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { setPriority } from 'node:os';

// Low priority, set before the browser starts so it and its GPU process inherit it: the person's own browser and
// desktop come first while this runs.
try { setPriority(10); } catch (e) { /* not permitted */ }

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith(`--${k}=`)); return a ? a.split('=').slice(1).join('=') : d; };
const has = k => process.argv.includes(`--${k}`);
const OUT = path.join(os.tmpdir(), 'avalon-perf-dist');
const ROUTE = arg('route', '#/');
const IDLE_S = Number(arg('idle', 10));
const TOP = Number(arg('top', 30));
/** --fn=<part of a source path>: split that file's time by function. */
const FN = arg('fn', '');

if (has('build') || !fs.existsSync(path.join(OUT, 'index.html'))) {
  console.log('building with source maps...');
  execSync(`npx vite build --sourcemap --outDir ${OUT} --emptyOutDir`, { cwd: root, stdio: 'ignore' });
}

/* ---------- static server ---------- */
const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2', '.ktx2': 'image/ktx2',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.map': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  if (url.startsWith('/api/')) { res.writeHead(503, { 'content-type': 'application/json' }); res.end('{"ok":false}'); return; }
  let f = path.join(OUT, url === '/' ? 'index.html' : url);
  if (!f.startsWith(OUT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(OUT, 'index.html');
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

/* ---------- source maps ---------- */
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const maps = new Map();
function mapFor(file) {
  if (maps.has(file)) return maps.get(file);
  let m = null;
  try {
    const raw = JSON.parse(fs.readFileSync(file + '.map', 'utf8'));
    const lines = raw.mappings.split(';').map(() => []);
    let src = 0, oline = 0;
    raw.mappings.split(';').forEach((l, li) => {
      let col = 0;
      for (const s of l.split(',')) {
        if (!s) continue;
        const v = []; let n = 0, sh = 0;
        for (const ch of s) { const d = B64.indexOf(ch); n += (d & 31) << sh; if (d & 32) sh += 5; else { v.push(n & 1 ? -(n >>> 1) : n >>> 1); n = 0; sh = 0; } }
        col += v[0];
        if (v.length > 1) { src += v[1]; oline += v[2]; lines[li].push([col, src, oline]); }
      }
    });
    m = { lines, sources: raw.sources.map(s => s.replace(/^.*?(node_modules\/|src\/)/, '$1')) };
  } catch (e) { /* no map */ }
  maps.set(file, m);
  return m;
}
function sourceOf(url, line, col, withLine = false) {
  if (!url.startsWith(BASE)) return url ? `(${url.split('/').pop() || url})` : '(native)';
  const file = path.join(OUT, url.slice(BASE.length).split('?')[0]);
  const m = mapFor(file);
  if (!m) return url.slice(BASE.length);
  const segs = m.lines[line] || [];
  let best = null;
  for (const s of segs) { if (s[0] <= col) best = s; else break; }
  return best ? m.sources[best[1]] + (withLine ? `:${best[2] + 1}` : '') : url.slice(BASE.length);
}
const group = s => {
  const nm = s.match(/node_modules\/(three\/(?:examples\/jsm\/[^/]+\/[^/]+|build\/[^/]+)|[^/]+)/);
  if (nm) return nm[1];
  return s;
};

/* ---------- run ---------- */
const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'avalon-perf-profile-'));
const ctx = await chromium.launchPersistentContext(userDir, {
  headless: true,
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', ...(has('webgl') ? ['--disable-features=WebGPU'] : [])]
});
const page = ctx.pages()[0] || await ctx.newPage();
page.on('pageerror', e => console.log('  pageerror', String(e).slice(0, 200)));
await page.addInitScript(() => {
  window.__perf = { plateOff: null, dcl: null };
  document.addEventListener('DOMContentLoaded', () => {
    window.__perf.dcl = performance.now();
    const el = document.getElementById('loading-screen');
    if (!el) return;
    window.__skipVoyage = true;
    const mo = new MutationObserver(() => {
      if (!el.classList.contains('is-active') && window.__perf.plateOff === null) window.__perf.plateOff = performance.now();
    });
    mo.observe(el, { attributes: true, attributeFilter: ['class'] });
  });
});
// --cold: a constant in every shader is a hair off for this run (one part in a hundred thousand), so neither the browser nor the system has
// it compiled from before: a first visit. Without it a second run is a returning student's.
if (has('cold')) await page.addInitScript(salt => {
  const make = window.GPUDevice?.prototype.createShaderModule;
  if (make) window.GPUDevice.prototype.createShaderModule = function (d) { return make.call(this, { ...d, code: d.code.replace(/(?<![\d.])(0\.5|1\.0)(?![\d])/g, (m, v) => (Number(v) + salt).toFixed(8)) }); };
}, (1 + Math.floor(Math.random() * 90)) * 2.4e-7);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Network.enable');
const bytes = {};
const reqType = new Map();
cdp.on('Network.responseReceived', e => reqType.set(e.requestId, e.type));
cdp.on('Network.loadingFinished', e => { const t = reqType.get(e.requestId) || 'Other'; bytes[t] = (bytes[t] || 0) + e.encodedDataLength; });
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
await cdp.send('Profiler.start');
if (has('guest')) {
  await cdp.send('Profiler.stop');
  await page.goto(BASE);
  await page.waitForFunction(() => window.__avalonSession, null, { timeout: 30000 });
  await page.evaluate(() => {
    const s = window.__avalonSession;
    s.startGuest();
    s.player = { ...(s.player || {}), team_id: 'T1', player_id: 'guest' };
    s.setFlag?.('story_onboarding_completed', true);
    s.saveSession?.();
    window.__skipVoyage = true;
  });
  // From nowhere, or the address changes on the page that is already open and nothing is loaded afresh.
  await page.goto('about:blank');
  // A fresh page, as a returning guest would open it (shader caches are warm now: this measures the world, not the boot).
  await cdp.send('Profiler.start');
}
const t0 = Date.now();
await page.goto(BASE + ROUTE);
let perf = null;
for (let i = 0; i < 120; i++) {
  perf = await page.evaluate(() => window.__perf);
  if (perf?.plateOff !== null) break;
  await page.waitForTimeout(250);
}
const { profile } = await cdp.send('Profiler.stop');
const gpuStats = () => page.evaluate(() => {
  const st = window.__avalonStage, r = st?.renderer;
  if (!r) return null;
  const caches = r._pipelines?.caches;
  let render = 0, compute = 0;
  if (caches) for (const p of caches.values()) { if (p.isComputePipeline) compute++; else render++; }
  return { draws: st._drawFrame, pipelines: render, computePipelines: compute, calls: r.info.render.drawCalls, tris: r.info.render.triangles,
    memoryMB: Math.round(r.info.memory.total / 1048576), textures: r.info.memory.textures, geometries: r.info.memory.geometries, dpr: r.getPixelRatio(), post: Boolean(st.post?.enabled), mode: st.mode,
    backend: r.backend?.isWebGPUBackend ? 'webgpu' : 'webgl2' };
});
const atLoad = await gpuStats();
const backend = await page.evaluate(async () => {
  try { const a = await navigator.gpu?.requestAdapter(); return a ? `webgpu (${a.info?.vendor || '?'} ${a.info?.architecture || ''})` : 'no webgpu adapter'; } catch (e) { return 'webgpu error'; }
});

function summarize(profile, untilMs) {
  const byId = new Map(profile.nodes.map(n => [n.id, n]));
  const self = new Map();
  let total = 0;
  const startUs = profile.startTime;
  for (let i = 0; i < profile.samples.length; i++) {
    const dt = (profile.timeDeltas[i + 1] ?? profile.timeDeltas[i]) / 1000;
    const n = byId.get(profile.samples[i]);
    const cf = n.callFrame;
    if (cf.functionName === '(idle)') continue;
    if (untilMs) {
      let at = startUs; for (let j = 0; j <= i; j++) at += profile.timeDeltas[j];
      if ((at - startUs) / 1000 > untilMs) break;
    }
    const src = sourceOf(cf.url, cf.lineNumber, cf.columnNumber);
    let key = cf.functionName === '(garbage collector)' ? '(garbage collector)' : group(src);
    if (FN && src.includes(FN)) key = sourceOf(cf.url, cf.lineNumber, cf.columnNumber, true);
    self.set(key, (self.get(key) || 0) + dt);
    total += dt;
  }
  return { total, rows: [...self].sort((a, b) => b[1] - a[1]) };
}
const load = summarize(profile);
console.log(`\nbackend: ${backend}   route: ${ROUTE}`);
console.log(`DOMContentLoaded ${perf?.dcl?.toFixed(0)} ms   loading plate off ${perf?.plateOff === null ? 'NEVER (60 s)' : perf.plateOff.toFixed(0) + ' ms'}   (wall ${(Date.now() - t0)} ms)`);
const built = async when => { console.log(`shaders built ${when}:`); for (const w of await page.evaluate(() => window.__avalonStage?.renderer?.userData.warmLog || []).catch(() => [])) console.log(`  ${w.ms === null ? 'STILL AT IT' : `${String(w.ms).padStart(6)} ms`} from ${String(w.at).padStart(6)}: ${w.of} ${w.part}, for the ${w.build}, ${w.done} of ${w.objects} objects and ${w.fading} that dissolve`); const ms = await page.evaluate(() => window.__avalonStage?.activeWorld?.photographMs).catch(() => null); if (ms) console.log(`  ${String(ms).padStart(6)} ms in all for what the world photographs of itself`); };
await built('when the plate lifted');
console.log('bytes fetched (encoded):', Object.entries(bytes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / 1024).toFixed(0)} KB`).join(', '));
console.log('stage at plate off:', JSON.stringify(atLoad));
console.log(`main-thread busy until plate off: ${load.total.toFixed(0)} ms. By source:`);
for (const [k, v] of load.rows.slice(0, TOP)) console.log(`  ${v.toFixed(0).padStart(6)} ms  ${k}`);

const SETTLE_S = Number(arg('settle', 0));
if (SETTLE_S > 0) { await page.waitForTimeout(SETTLE_S * 1000); await built(`${SETTLE_S} s later`); }

/* ---------- idle ---------- */
if (IDLE_S > 0) {
  await page.mouse.move(700, 450);
  const idle0 = await gpuStats();
  await cdp.send('Profiler.start');
  const raf = await page.evaluate(s => new Promise(res => {
    let n = 0; const end = performance.now() + s * 1000;
    const f = () => { n++; if (performance.now() < end) requestAnimationFrame(f); else res(n); };
    requestAnimationFrame(f);
  }), IDLE_S);
  const idle = (await cdp.send('Profiler.stop')).profile;
  const after = await gpuStats();
  if (after && idle0) console.log(`\nstage drew ${after.draws - idle0.draws} frames in ${IDLE_S} s idle (${after.calls} draw calls, ${after.tris} triangles in the last frame; pipelines now ${after.pipelines})`);
  const s = summarize(idle);
  console.log(`\nidle ${IDLE_S} s, no input: main thread busy ${(s.total / (IDLE_S * 10)).toFixed(1)}% (${s.total.toFixed(0)} ms), ${raf} display refreshes. By source:`);
  for (const [k, v] of s.rows.slice(0, 15)) console.log(`  ${v.toFixed(0).padStart(6)} ms  ${k}`);
}

for (const key of arg('fly', '').split(',').filter(Boolean)) {
  const f = await page.evaluate(async key => {
    const st = window.__avalonStage, v = st.voyage, el = document.getElementById('loading-screen'), up = () => el.classList.contains('is-active');
    let plates = 0, since = null;
    const phase = () => (v.state === 'flight' ? v.phases[v.phaseIdx]?.name : v.state), at = performance.now(), late = [], slow = {}, mem = st.renderer.info.memory;
    let most = 0;
    await st.loadWorld(key);
    const code = performance.now() - at;
    if (!st.requestVoyage({ key })) return { refused: true };
    let lifted = null, last = performance.now(), frames = 0, held = 0, where = '';
    await new Promise(done => {
      const tick = () => {
        const now = performance.now(), gap = now - last; last = now; most = Math.max(most, mem.total);
        if (lifted === null) { if (!up()) lifted = now; }
        else if (up()) since ??= now;
        else if (since !== null) { plates += now - since; since = null; where = ''; }
        else {
          frames++;
          const w = phase(), t = `${w} ${v.phaseT.toFixed(3)}`;
          if (gap > 50) { slow[w] = (slow[w] || 0) + 1; late.push([Math.round(gap), w, Math.round(now - lifted)]); }
          if (t === where && v.state === 'flight') held += gap;
          where = t;
        }
        if (v.state === 'landed' || now - at > 150000) done(); else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    return { code, wait: lifted - at, plates, trip: performance.now() - lifted - plates, frames, held, slow, late: late.sort((a, b) => b[0] - a[0]).slice(0, 8), state: v.state, whole: st.builtWorld(key)?.whole, most: most / 1048576, after: mem.total / 1048576 };
  }, key);
  if (f.refused) { console.log(`\nflight to ${key}: not taken`); continue; }
  console.log(`\nflight to ${key}: ${(f.wait / 1000).toFixed(1)} s behind the plate${f.plates ? ` and ${(f.plates / 1000).toFixed(1)} s more once in space` : ''}, then ${(f.trip / 1000).toFixed(1)} s to the ground, ${f.frames} frames (${(f.frames / f.trip * 1000).toFixed(0)} a second); the ship stood still for ${Math.round(f.held)} ms; ${f.state}`);
  console.log(`  graphics memory: ${f.most.toFixed(0)} MB at most, ${f.after.toFixed(0)} MB on landing`);
  console.log(`  frames over 50 ms: ${JSON.stringify(f.slow)}   longest (ms, where, ms into the trip): ${f.late.map(l => l.join(' ')).join('; ') || 'none'}`);
}

const WALK_S = Number(arg('walk', 0));
if (WALK_S > 0) {
  await page.mouse.click(720, 450);
  const before = await gpuStats();
  await cdp.send('Profiler.start');
  await page.keyboard.down('KeyW');
  const t = Date.now();
  while (Date.now() - t < WALK_S * 1000) {
    await page.mouse.move(720 + Math.sin((Date.now() - t) / 600) * 40, 450);
    await page.waitForTimeout(50);
  }
  await page.keyboard.up('KeyW');
  const prof = (await cdp.send('Profiler.stop')).profile;
  const after = await gpuStats();
  const s = summarize(prof);
  console.log(`\nwalking ${WALK_S} s: stage drew ${after.draws - before.draws} frames, main thread busy ${(s.total / (WALK_S * 10)).toFixed(1)}% (${(s.total / Math.max(1, after.draws - before.draws)).toFixed(2)} ms a frame). mode ${after.mode}, dpr ${after.dpr}. By source:`);
  for (const [k, v] of s.rows.slice(0, 15)) console.log(`  ${v.toFixed(0).padStart(6)} ms  ${k}`);
}

await ctx.close();
server.close();
fs.rmSync(userDir, { recursive: true, force: true });
