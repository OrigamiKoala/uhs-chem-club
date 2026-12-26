/**
 * photo-stills.mjs — short headless stills of a photographed world (Tallow, Lanternfall, Bellows, Ember Reach, Kettle, Verdigris)
 * from fixed eye-level views, with what each view costs to draw.
 *
 * Starts its own server (own port and cache, closed at the end). The page is the real game at 3D On; the camera is stood at each place.
 * It also runs on a machine with no GPU (`--soft`): Chromium's software WebGPU is let past the app's weak-GPU check, so the desktop picture
 * (TRAA, occlusion, clustered lamps) is what is saved. That takes seconds a frame; the frame times it gives mean nothing, the draw and
 * triangle counts do.
 *
 *   node tools/photo-stills.mjs <outdir> [view ...] [--world=tallow|lanternfall|bellows|ember|kettle|verdigris] [--size=1280x720] [--soft] [--webgl] [--phone] [--eval=expr] [--pick=0.5,0.6;...] [--port=3031]
 *   a view is a name in VIEWS or name:x,z,h,tx,tz,ty   (`h` eye height over the ground, `@y` absolute; `ty` absolute)
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import base from '../vite.config.js';
import lanternfallData from '../src/three/world-data/lanternfall.json' with { type: 'json' };
const { chromium } = createRequire(import.meta.url)('playwright');

const TALLOW = {
  spawn: [0, 44, 1.7, 0, 0, 1.6], hall: [8, 24, 1.7, 30, -10, 3], evap: [-10, -14, 1.7, -16, -40, 4],
  in1: [23.5, 5.5, 1.7, 17, 4, 1.4], in2: [-2, -36.5, 1.7, -4, -43, '-4.2'], in3: [38, -12.5, 1.7, 36, -18, 1.4], in4: [33, -46.5, 1.7, 31, -52, 1.4],
  in5: [-7, 14.5, 1.7, -8.69, 9, 1.4], in6: [-18.5, 14.5, 1.7, -20.09, 9, 1.4],
  row: [-28, -20, 1.7, 32, -36, 3], tower: [-10, -52, 1.7, -28, -66, 8], pad: [30, 58, 1.7, 42, 50, 1], belt: [2, 22, 1.7, 6, 4, 4],
  horizon: [-30, 46, 1.7, -160, 160, 8], ground: [4, 40, 1.7, 4.5, 36.5, 0], hauler: [40, 20, 1.7, 20, 40, 2]
};
/** Lanternfall: round the lake by the walk, then every room from inside its door (in1..in10). */
const LANTERNFALL = {
  spawn: [10, 40, 1.6, 0, -30, 9], yard: [-6, 47, 1.6, -40, 20, 4], lake: [4, 33, 1.6, -10, -18, 5], pad: [8, 50, 1.6, 22, 58, 1.5], ground: [10, 42, 1.6, 10.6, 38.5, 2],
  east: [44, 24, 1.6, 40, -16, 8], crossing: [12, -72, 1.6, -30, -76, 15], glacier: [0, -74, 1.6, 6, -30, 14], west: [-56, -30, 1.6, -84, -33, 26], erratic: [-56, 12, 1.6, -44, 2, 9],
  camp: [-20, 50, 1.6, -26, 40, 2.4], sky: [10, 46, 1.6, -4, -40, 40], south: [0, 44, 1.6, -10, 120, 6]
};
for (const [i, s] of lanternfallData.sites.entries()) {
  const [x, y, z] = s.pos, fx = (s.approachPos[0] - x) / 4.6, fz = (s.approachPos[2] - z) / 4.6, at = (f, r) => [x + fx * f + fz * r, z + fz * f - fx * r];
  LANTERNFALL[`in${i + 1}`] = [...at(7.4, 1.8), `@${y + 1.6}`, ...at(-3, -0.4), y + 1.9];
  LANTERNFALL[`side${i + 1}`] = [...at(5.6, -4.2), `@${y + 1.6}`, ...at(-1, 6), y + 2.2];
}
// Ember Reach: `@y` heights are absolute, for the views that stand off the walk.
const EMBER = {
  spawn: [26, 66, 1.6, -6, 60, 24.8], rim: [30, 60, 1.6, -10, -150, -14], pad: [48, 66, 1.6, 66, 78, 24.4], ramp1: [12, 62, 1.6, -30, 58, 17],
  road1: [-14, 38, 1.6, 30, 42, 19.5], cliff1: [16, 35.5, 1.6, 14, 44, 21], road2: [70, 14, 1.6, 10, 16, 13.5], road3: [-50, -10, 1.6, 10, -8, 8],
  arena: [0, -42, 1.6, 0, -120, -8], lake: [-10, -70.5, 1.6, -12, -155, -20], hall: [28, -38, 1.6, 40, -28, 3], plant: [10, -36, 1.6, -26, -54, 3],
  ground: [2, 15, 1.6, 3, 12.5, 12], up: [0, -50, 1.6, 20, 20, 12],
  in1: [-5, 46, 1.6, -5, 54, 19.2], in2: [27, 49.1, 1.6, 37, 49.1, 19.2], in3: [51, 21, 1.6, 51, 30, 13.2], in4: [5.5, 21, 1.6, 5.5, 30, 13.2],
  in5: [-28.8, -3, 1.6, -28.8, 6, 7.4], in6: [15, 1.1, 1.6, 5, 1.1, 7.2], in7: [36, -27.5, 1.6, 36, -18, 1.6], out4: [5.5, 27, 1.6, 5.5, 0, 12]
};
const BELLOWS = {
  spawn: [-2, 60, 1.6, 0, 20, 4], deck: [2, 64, 1.6, 3, 56, 0], apron: [6, 34, 1.7, 0, -10, 9], stage: [16, 90, 1.7, -20, 40, 4], pad: [-14, 88, 1.7, 6, 76, 0],
  west: [-20, 30, 1.7, -75, 25, 16], sphere: [-56, 38, 1.7, -75, 25, 18], tower: [16, -30, 1.7, 0, -10, 8], holder: [-8, -46, 1.7, -34, -55, 4],
  moor: [46, 10, 1.7, 67, 25, 16], cold: [46, -34, 1.7, 57, -63, 26], cradle: [-46, 80, 1.7, -67, 69, 3], rail: [12, 38, 1.7, 40, 60, -8], sea: [23, 92, 1.7, 80, 160, -20],
  over: [60, 120, '@60', -10, 0, 0], under: [-52, 86, '@-22', 0, 60, -4], sun: [22, 70, 1.7, -60, 48, 20], up: [-8, 36, 1.7, 0, -10, 22],
  in1: [-69.2, 27.6, 1.7, -78.4, 24.4, 9.6], in2: [5.6, -15, 1.7, -3.4, -17.6, -2.4], in3: [-28.4, -53, 1.7, -37.4, -55.6, -6.4],
  in4: [60, 27.4, 1.7, 72.4, 24.6, 5.8], in5: [-64.6, 74.6, 1.7, -67.4, 65.6, -3.2], in6: [59.4, -57.6, 1.7, 56.4, -66.4, 13.8]
};
const VERDIGRIS = {
  spawn: [63, 42, 1.65, 36, 40, 1.6], stage: [84, 70, 1.65, 50, 30, 2], w1: [50, 45, 1.65, 20, 34, 3], reeds: [36, 56, 1.65, 60, 90, 0.5], bridge: [12, 52, 1.65, 12, 30, 3],
  gate: [12, 42, 1.65, 12, 20, 2], ward: [12, 21, 1.65, -10, -30, 4], keep: [-4, -5.2, 1.65, 13, -28, 5], west: [-37.6, 0, 1.65, -54, 24, 5], north: [-17, -30, 1.65, -8, -62, 5],
  pump: [30, -34, 1.65, 26, -66, 1], breach: [-28, -50, 1.65, -40, -66, 1], tower: [20, 20, 1.65, 40, 20, 5], water: [12, 10, 1.65, 6, 6, -0.6], plank: [44, 45, 1.65, 41, 45.4, 0],
  far: [90, 60, 1.65, 200, 20, 6], stair: [-3.6, -4.4, 1.65, -3.6, 6, -1.6],
  r1: [17.2, 31.8, 1.65, 26, 31.8, 1.4], r2: [34.8, 20, 1.65, 44, 20, '3.4'], r3: [-3.6, 9.6, 1.65, -3.6, 18, '-1.3'], r4: [-54, 21, 1.65, -54, 30, '4.2'], r5: [-37.6, -34.8, 1.65, -37.6, -44, '-0.6'],
  r9: [29.2, -5.2, 1.65, 38, -5.2, '-1'], r6: [7.2, -28, 1.65, 17, -28, '6.4'], r7: [-7.4, -57.8, 1.65, -7.4, -67, '2.6'], r8: [-43.4, -56, 1.65, -53, -56, '-2.2'],
  r3b: [2, 12, 1.65, -12, 15, '-1.4'], r8b: [-54, -52, 1.65, -44, -61, '-2.4']
};
export const WORLDS = {
  tallow: { unit: 'unit01', views: TALLOW },
  lanternfall: { unit: 'unit02', views: LANTERNFALL },
  bellows: { unit: 'unit04', views: BELLOWS },
  ember: { unit: 'unit05', views: EMBER },
  verdigris: { unit: 'unit09', views: VERDIGRIS }
};
// Kettle (unit07): the yard and the halls, then every bay from inside its door (in1..in7) and across it (side1..side7).
{
  const { default: kettle } = await import('../src/three/world-data/kettle.json', { with: { type: 'json' } });
  const views = {
    spawn: [0, 76, 1.6, 0, 40, 5], front: [-9, 58, 1.6, 1, 44, 5], gate: [1.5, 50, 1.6, 0, 20, 4], nave: [-2, 40, 1.6, 0, -30, 5], mid: [2.5, 4, 1.6, -1, -40, 5], back: [-1, -30, 1.6, 0, 46, 5],
    cast: [-6, -40, 1.6, 2, -64, 3], fire: [-3.5, -55, 1.6, 2, -64, 1.2], castback: [6, -60, 1.6, -6, -30, 5], yard: [30, 60, 1.6, 0, 20, 6], pad: [34, 74, 1.6, 56, 78, 1], tip: [-20, 74, 1.6, -76, 60, 6],
    ore: [42, 20, 1.6, 72, -30, 8], west: [-46, 4, 1.6, -20, -30, 6], south: [0, 60, 1.6, 40, 200, 8], ground: [2, 74, 1.6, 2.6, 71, 0], lobby: [-9, 14, 1.6, -28, 8, 2], ramp: [9, 23, 1.6, 10, 0, 5], pitdown: [14, -40, 1.6, 28, -42, -1],
    tap: [-2.2, -61, 1.6, 0.3, -64, 0.7], runner: [6, -54.6, 1.6, 9, -57.5, 0.2], crane: [-1, -10, 1.6, 0.6, -16, 9], ladle: [21, -53, -0.6, 14, -58, 0.2], far: [-46, -20, 1.6, -300, -60, 20], farn: [40, -78, 1.6, 0, -400, 25],
    furnace: [-40, -70, 1.6, 0, -72, 14], up: [0, 20, 1.6, -4, -4, 13], wall: [-4, 34, 1.6, -6, 35.5, 1.6]
  };
  for (const [i, s] of kettle.sites.entries()) {
    const [x, y, z] = s.pos, fx = (s.approachPos[0] - x) / 4.6, fz = (s.approachPos[2] - z) / 4.6, at = (f, r) => [x + fx * f + fz * r, z + fz * f - fx * r];
    views[`in${i + 1}`] = [...at(7.2, 1.8), `@${y + 1.6}`, ...at(-3, -0.4), y + 1.7];
    views[`side${i + 1}`] = [...at(5.4, -4.4), `@${y + 1.6}`, ...at(-1, 6), y + 1.8];
  }
  WORLDS.kettle = { unit: 'unit07', views };
}
const args = process.argv.slice(2);
const flag = (k, d) => { const a = args.find(s => s === `--${k}` || s.startsWith(`--${k}=`)); return a ? (a.includes('=') ? a.slice(a.indexOf('=') + 1) : true) : d; };
const WORLD = String(flag('world', process.env.STILLS_WORLD || 'tallow')), { unit: UNIT, views: VIEWS } = WORLDS[WORLD];
export { VIEWS };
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
  }, UNIT);
  const find = `Object.values(window.__avalonStage || {}).find(v => v?.scene?.name === '${WORLD}')`;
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
    const info = await page.evaluate(async ({ x, z, h, tx, tz, ty, find, frames, quick, W, H, world }) => {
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
        S.renderer.toneMappingExposure = S.exposureFor(world);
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
    }, { x, z, h, tx, tz, ty, find, frames: Number(flag('frames', soft ? 2 : 24)), quick: soft, W, H, world: WORLD });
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
