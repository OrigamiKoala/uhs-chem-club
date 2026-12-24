/**
 * photo-stills.mjs — short headless stills of a photographed world (Tallow, Verdigris) from fixed eye-level views, with what each view costs to draw.
 *
 * Starts its own server (own port and cache, closed at the end). The page is the real game at 3D On; the camera is stood at each place.
 * It also runs on a machine with no GPU (`--soft`): Chromium's software WebGPU is let past the app's weak-GPU check, so the desktop picture
 * (TRAA, occlusion, clustered lamps) is what is saved. That takes seconds a frame; the frame times it gives mean nothing, the draw and
 * triangle counts do.
 *
 *   node tools/photo-stills.mjs <outdir> [view ...] [--world=tallow|verdigris] [--size=1280x720] [--soft] [--webgl] [--phone] [--eval=expr] [--pick=0.5,0.6;...] [--port=3031]
 *   a view is a name in VIEWS or name:x,z,h,tx,tz,ty   (`h` eye height over the ground, `@y` absolute; `ty` absolute)
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import base from '../vite.config.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const PLACES = {
  tallow: { unit: 'unit01', views: {
    spawn: [0, 44, 1.7, 0, 0, 1.6], hall: [8, 24, 1.7, 30, -10, 3], evap: [-10, -14, 1.7, -16, -40, 4],
    in1: [23.5, 5.5, 1.7, 17, 4, 1.4], in2: [-2, -36.5, 1.7, -4, -43, '-4.2'], in3: [38, -12.5, 1.7, 36, -18, 1.4], in4: [33, -46.5, 1.7, 31, -52, 1.4],
    in5: [-7, 14.5, 1.7, -8.69, 9, 1.4], in6: [-18.5, 14.5, 1.7, -20.09, 9, 1.4],
    row: [-28, -20, 1.7, 32, -36, 3], tower: [-10, -52, 1.7, -28, -66, 8], pad: [30, 58, 1.7, 42, 50, 1], belt: [2, 22, 1.7, 6, 4, 4],
    horizon: [-30, 46, 1.7, -160, 160, 8], ground: [4, 40, 1.7, 4.5, 36.5, 0], hauler: [40, 20, 1.7, 20, 40, 2]
  } },
  verdigris: { unit: 'unit09', views: {
    spawn: [63, 42, 1.65, 36, 40, 1.6], stage: [84, 70, 1.65, 50, 30, 2], w1: [50, 45, 1.65, 20, 34, 3], reeds: [36, 56, 1.65, 60, 90, 0.5], bridge: [12, 52, 1.65, 12, 30, 3],
    gate: [12, 42, 1.65, 12, 20, 2], ward: [12, 21, 1.65, -10, -30, 4], keep: [-4, -5.2, 1.65, 13, -28, 5], west: [-37.6, 0, 1.65, -54, 24, 5], north: [-17, -30, 1.65, -8, -62, 5],
    pump: [30, -34, 1.65, 26, -66, 1], breach: [-28, -50, 1.65, -40, -66, 1], tower: [20, 20, 1.65, 40, 20, 5], water: [12, 10, 1.65, 6, 6, -0.6], plank: [44, 45, 1.65, 41, 45.4, 0],
    far: [90, 60, 1.65, 200, 20, 6], stair: [-3.6, -4.4, 1.65, -3.6, 6, -1.6],
    r1: [17.2, 31.8, 1.65, 26, 31.8, 1.4], r2: [34.8, 20, 1.65, 44, 20, '3.4'], r3: [-3.6, 9.6, 1.65, -3.6, 18, '-1.3'], r4: [-54, 21, 1.65, -54, 30, '4.2'], r5: [-37.6, -34.8, 1.65, -37.6, -44, '-0.6'],
    r9: [29.2, -5.2, 1.65, 38, -5.2, '-1'], r6: [7.2, -28, 1.65, 17, -28, '6.4'], r7: [-7.4, -57.8, 1.65, -7.4, -67, '2.6'], r8: [-43.4, -56, 1.65, -53, -56, '-2.2'],
    r3b: [2, 12, 1.65, -12, 15, '-1.4'], r8b: [-54, -52, 1.65, -44, -61, '-2.4']
  } }
};
const args = process.argv.slice(2);
const flag = (k, d) => { const a = args.find(s => s === `--${k}` || s.startsWith(`--${k}=`)); return a ? (a.includes('=') ? a.slice(a.indexOf('=') + 1) : true) : d; };
const place = String(flag('world', 'tallow')), { unit, views: VIEWS } = PLACES[place];
const [out, ...names] = args.filter(a => !a.startsWith('--'));
const [W, H] = String(flag('size', flag('phone') ? '844x390' : '1280x720')).split('x').map(Number);
const views = (names.length ? names : Object.keys(VIEWS)).map(v => {
  if (!v.includes(':')) return [v, VIEWS[v]];
  const [n, r] = v.split(':'); return [n, r.split(',').map(s => (s.startsWith('@') ? s : Number(s)))];
}).filter(([n, v]) => v || console.log('no such view', n));
fs.mkdirSync(out, { recursive: true });
const root = fileURLToPath(new URL('..', import.meta.url));
const t0 = Date.now(), at = s => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${s}`);
const port = Number(flag('port', 3031));
// A dev server already answering on the port is used as it is (and left running): a second look then starts at once.
const up = await fetch(`http://localhost:${port}/`).then(r => r.ok).catch(() => false);
const server = up ? { close: async () => {} } : await createServer({ ...base, configFile: false, root, cacheDir: `${root}.claude/vite-cache-${port}`, logLevel: 'error', server: { port, hmr: false, watch: null, fs: { strict: false } } });
if (!up) await server.listen();
const soft = Boolean(flag('soft')), webgl = Boolean(flag('webgl') || flag('phone'));
// AVALON_CHROME: a Chromium other than Playwright's own (one already on the machine).
const browser = await chromium.launch({ headless: true, ...(process.env.AVALON_CHROME ? { executablePath: process.env.AVALON_CHROME } : {}), args: soft
  ? ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit']
  : ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
const done = async code => { await browser.close().catch(() => {}); await server.close().catch(() => {}); process.exit(code); };
process.on('SIGINT', () => done(1)); process.on('SIGTERM', () => done(1));
try {
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, ...(flag('phone') ? { hasTouch: true, isMobile: true } : {}) })).newPage();
  page.setDefaultTimeout(600000);
  const seen = new Set(); const say = s => { if (!seen.has(s)) { seen.add(s); console.log(s); } };
  // The GPU process gone means nothing more will be drawn: stop at once.
  let broke; const lost = new Promise(r => { broke = r; });
  page.on('pageerror', e => { if (/Instance dropped|device.*lost/i.test(String(e))) broke('lost'); say(`pageerror ${String(e.stack || e).slice(0, 600)}`); });
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/\[hitch\]/.test(m.text())) say(`${m.type()} ${m.text().slice(0, 500)}`); });
  await page.addInitScript(({ soft, webgl }) => {
    if (webgl) { Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }); return; }
    if (!soft || !globalThis.GPUAdapter) return;
    Object.defineProperty(GPUAdapter.prototype, 'info', { get: () => ({ vendor: 'stills', architecture: 'soft', device: '', description: '', isFallbackAdapter: false }) });
    Object.defineProperty(GPUAdapter.prototype, 'isFallbackAdapter', { get: () => false });
  }, { soft, webgl });
  await page.goto(`http://localhost:${port}/`); await page.waitForTimeout(1500);
  await page.evaluate(async unit => {
    const { session } = await import('/src/session.js'); const { WORLDS } = await import('/src/learn/curriculum.js');
    session.startGuest(); session.player = { ...(session.player || {}), team_id: 'T1', player_id: 'guest' }; session.setFlag?.('story_onboarding_completed', true); session.learn = session.learn || {};
    for (const w of WORLDS) { for (const q of w.quests || []) session.learn[`${w.id}/${q.id}`] = { stages: [0], completedAt: Date.now() }; session.setFlag?.(`intro_${w.id}`, true); }
    session.saveLearn?.(); session.saveSession?.(); (await import('/src/three/tier.js')).tierManager.choose3D(true); window.__skipVoyage = true;
    window.location.hash = `#/learn/${unit}`;
  }, unit);
  const find = `Object.values(window.__avalonStage || {}).find(v => v?.scene?.name === '${place}')`;
  const within = (p, ms) => Promise.race([p, lost, new Promise(r => setTimeout(() => r('late'), ms))]);
  const came = await within(page.waitForFunction(`!!(${find})`, null, { timeout: 90000 }), 90000);
  if (came === 'lost' || came === 'late') { at(`no world: ${came}`); await done(1); }
  at('world built');
  // Drawn in software a frame takes seconds: nothing is drawn while the pictures come.
  if (soft) await page.evaluate(() => { window.__avalonStage.isPaused = true; });
  if (!soft) await page.waitForFunction(() => { const l = document.querySelector('.loading-screen'); return !l || !l.classList.contains('is-active') || getComputedStyle(l).opacity === '0'; }, null, { timeout: 150000 }).catch(() => at('still loading'));
  await page.evaluate(f => { const w = (0, eval)(f); return Promise.race([Promise.all([w.packsReady, w.scansReady, w.skinsReady, w.bake?.ready, new Promise(r => setTimeout(r, 2500))]), new Promise(r => setTimeout(r, 60000))]).then(() => 0); }, find);
  at('loaded');
  await page.addStyleTag({ content: 'body > *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }' }).catch(() => {});
  for (const [name, [x, z, h, tx, tz, ty]] of views) {
    const info = await page.evaluate(async ({ x, z, h, tx, tz, ty, find, frames, quick, W, H, place }) => {
      const S = window.__avalonStage; const w = (0, eval)(find); const c = S.controls || Object.values(S).find(v => v?.basePosition);
      const y = typeof h === 'string' ? Number(h.slice(1)) : w.getTerrainHeight(x, z) + h; const cam = S.camera, t = performance.now();
      if (c) { c.enabled = false; c.update = () => {}; }
      S.isPaused = quick;
      if (cam.parent !== w.scene) w.scene.add(cam);
      cam.position.set(x, y, z); cam.lookAt(tx, Number(ty), tz); cam.updateMatrixWorld(); c?.basePosition.copy(cam.position);
      const r = { draws: 0, tris: 0, gpu: Boolean(S.renderer.backend.isWebGPUBackend) };
      const note = () => { const n = S.renderer.info.render; if (n.drawCalls > r.draws) { r.draws = n.drawCalls; r.tris = n.triangles; } };
      if (quick) {
        // Software drawing: the loop is stopped and the frames are drawn by hand, whole (a shader not built yet is waited for), and the
        // picture is read in the same breath as the draw, before the browser takes the canvas away.
        S.renderer.toneMappingExposure = S.exposureFor(place);
        for (let i = 0; i < frames; i++) { (S.renderer._nodes || S.renderer.nodes).nodeFrame.update(); S._drawFrame++; w.update(0.016, cam.position); cam.updateMatrixWorld(true); S.draw(w.scene, cam); note(); }
        const k = document.createElement('canvas'); k.width = W; k.height = H; k.getContext('2d').drawImage(S.renderer.domElement, 0, 0, W, H);
        r.jpg = k.toDataURL('image/jpeg', 0.92); r.s = (performance.now() - t) / 1000; return r;
      }
      const { drawsSettled } = await import('/src/three/gpu/renderer.js');
      const end = performance.now() + 60000; let calm = 0;
      while (calm < frames && performance.now() < end) { await new Promise(requestAnimationFrame); calm = drawsSettled(S.renderer) ? calm + 1 : 0; }
      if (calm < frames) console.warn('shaders still building');
      for (let i = 0; i < 3; i++) { await new Promise(requestAnimationFrame); note(); }
      return r;
    }, { x, z, h, tx, tz, ty, find, frames: Number(flag('frames', soft ? 2 : 24)), quick: soft, W, H, place });
    if (flag('eval')) console.log(name, JSON.stringify(await page.evaluate(({ e, find }) => new Function('w', 'S', `return ${e}`)((0, eval)(find), window.__avalonStage), { e: flag('eval'), find }).catch(e => String(e.message).slice(0, 300))));
    if (flag('pick')) console.log(await page.evaluate(async ({ pts, find }) => {
      const THREE = await import('/node_modules/.vite/deps/three.js').catch(() => null) || await import('three'); const w = (0, eval)(find), cam = window.__avalonStage.camera, o2 = [];
      for (const [x, y] of pts) {
        const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), cam);
        const vis = o => { for (let k = o; k; k = k.parent) if (!k.visible) return false; return true; };
        const h = ray.intersectObjects(w.scene.children, true).find(i => vis(i.object) && !/sky/.test(i.object.name)); if (!h) { o2.push('nothing'); continue; }
        const nm = []; for (let k = h.object; k; k = k.parent) nm.push(k.name || k.type); const m = [].concat(h.object.material)[0];
        o2.push(`${x},${y}: ${nm.join(' < ')} | ${m.name || m.type} #${m.color?.getHexString()} | ${h.distance.toFixed(1)} m at ${h.point.toArray().map(v => v.toFixed(1))}`);
      }
      return o2.join('\n');
    }, { pts: String(flag('pick')).split(';').map(p => p.split(',').map(Number)), find }).catch(e => `pick failed ${e.message.slice(0, 200)}`));
    if (info.jpg) fs.writeFileSync(`${out}/${name}.jpg`, Buffer.from(info.jpg.split(',')[1], 'base64'));
    else await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 92, timeout: 300000 });
    at(`${name.padEnd(10)} draws ${info.draws} k tris ${Math.round(info.tris / 1000)} ${info.gpu ? 'webgpu' : 'webgl2'}${info.s ? ` ${info.s.toFixed(1)} s` : ''}`);
  }
} catch (e) { console.log('failed', e.stack); await done(1); }
await done(0);
