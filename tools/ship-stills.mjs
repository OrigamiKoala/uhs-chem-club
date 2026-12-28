/**
 * ship-stills.mjs — headless stills of the Avalon's interior from fixed eye-level views, with what each view costs to draw.
 *
 * The page is the real game at 3D On, signed in as a guest; the camera is stood at each place and the frame drawn by hand. It runs on a
 * machine with no GPU: `--webgl` draws the WebGL 2 build (phones, older desktops), without it Chromium's software WebGPU draws the desktop
 * one (clustered lamps, TRAA, occlusion). Either takes seconds a frame; draw and triangle counts are true, times are not.
 *
 *   node tools/ship-stills.mjs <outdir> [view ...] [--webgl] [--phone] [--size=1280x720] [--frames=3] [--port=3032] [--eval=js] [--doors]
 *   a view is a name in VIEWS or name:x,y,z,tx,ty,tz      --doors opens every door      --holo leaves the hologram boards up
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import base from '../vite.config.js';
const { chromium } = createRequire(import.meta.url)('playwright');

export const VIEWS = {
  bridge: [0, 1.6, 0.95, 0, 1.45, 6.8], bridgeaft: [0.4, 1.6, 4.4, -1.6, 1.3, 0.5], tactical: [-2.4, 1.6, 3.6, -5.6, 1.1, 1.6], nav: [1.5, 1.6, 3.4, 5.6, 1.2, 1.4],
  cockpit: [0, 1.5, 4.5, 0.25, 1.15, 6.8], dash: [-0.35, 1.35, 5.1, -1.0, 0.95, 6.4], seat: [-1.9, 1.35, 4.6, -0.8, 0.75, 5.5], shoulder: [-1.6, 1.6, 2.6, -4.3, 1.1, 4.4],
  spine: [0, 1.6, 0.2, 0, 1.45, -7.6], spineaft: [0.3, 1.6, -7.2, -0.2, 1.4, 0.5], spinewall: [0.55, 1.55, -2.0, -1.15, 1.25, -2.9],
  berth: [-1.6, 1.6, -0.6, -5.2, 0.9, -1.4], berthdesk: [-3.1, 1.6, -1.1, -5.4, 1.05, 0.4], berthb: [-1.6, 1.6, -3.4, -5.2, 0.9, -4.2],
  cargo: [1.6, 1.6, -0.7, 5.2, 0.9, -1.9], cargoback: [4.2, 1.6, -1.9, 1.4, 1.1, 0.2], stairs: [1.7, 1.65, -3.9, 4.6, 0.7, -4.3],
  comms: [-1.7, 1.6, -5.7, -4.4, 1.2, -7.6], commsdesk: [-3.3, 1.55, -5.9, -3.5, 1.1, -7.7], airlock: [1.7, 1.6, -6.3, 5.6, 1.2, -6.7], suits: [4.6, 1.6, -6.0, 2.2, 1.2, -7.7],
  engine: [0.2, 1.65, -8.1, -2.8, 1.3, -10.6], enginestbd: [-0.6, 1.65, -8.3, 4.2, 1.4, -10.4], reactor: [3.6, 1.65, -8.6, -1.6, 1.8, -10.4], floor: [0, 1.5, -2.8, 0.25, 0, -4.2]
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
const args = process.argv.slice(2);
const flag = (k, d) => { const a = args.find(s => s === `--${k}` || s.startsWith(`--${k}=`)); return a ? (a.includes('=') ? a.slice(a.indexOf('=') + 1) : true) : d; };
const [out, ...names] = args.filter(a => !a.startsWith('--'));
const [W, H] = String(flag('size', flag('phone') ? '844x390' : '1280x720')).split('x').map(Number);
const views = (names.length ? names : Object.keys(VIEWS)).map(v => (v.includes(':') ? [v.split(':')[0], v.split(':')[1].split(',').map(Number)] : [v, VIEWS[v]])).filter(([n, v]) => v || console.log('no such view', n));
fs.mkdirSync(out, { recursive: true });
const root = fileURLToPath(new URL('..', import.meta.url)), port = Number(flag('port', 3032)), webgl = Boolean(flag('webgl') || flag('phone'));
// AVALON_CHROME: a Chromium other than Playwright's own (one already on the machine).
const CHROME = process.env.AVALON_CHROME || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : null);
const t0 = Date.now(), at = s => console.log(`[${((Date.now() - t0) / 1000).toFixed(0)} s] ${s}`);
const up = await fetch(`http://localhost:${port}/`).then(r => r.ok).catch(() => false);
const server = up ? { close: async () => {} } : await createServer({ ...base, configFile: false, root, cacheDir: `${root}node_modules/.vite-stills-${port}`, logLevel: 'error', server: { port, hmr: false, watch: null, fs: { strict: false } } });
if (!up) await server.listen();
const browser = await chromium.launch({ headless: true, ...(CHROME ? { executablePath: CHROME } : {}), args: ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-features=Vulkan', '--disable-gpu-watchdog', '--disable-gpu-process-crash-limit'] });
const done = async code => { await browser.close().catch(() => {}); await server.close().catch(() => {}); process.exit(code); };
process.on('SIGINT', () => done(1)); process.on('SIGTERM', () => done(1));
try {
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, ...(flag('phone') ? { hasTouch: true, isMobile: true } : {}) })).newPage();
  page.setDefaultTimeout(600000);
  const seen = new Set(), say = s => { if (!seen.has(s)) { seen.add(s); console.log(s); } };
  let broke; const lost = new Promise(r => { broke = r; });
  page.on('pageerror', e => { if (/Instance dropped|device.*lost/i.test(String(e))) broke('lost'); say(`pageerror ${String(e.stack || e).slice(0, 700)}`); });
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !/\[hitch\]/.test(m.text())) say(`${m.type()} ${m.text().slice(0, 600)}`); });
  page.on('response', r => { if (r.status() >= 400) say(`${r.status()} ${r.url()}`); });
  await page.addInitScript(({ webgl }) => {
    localStorage.setItem('avalon_3d', 'on');
    if (webgl) { Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }); return; }
    if (!globalThis.GPUAdapter) return;
    Object.defineProperty(GPUAdapter.prototype, 'info', { get: () => ({ vendor: 'stills', architecture: 'soft', device: '', description: '', isFallbackAdapter: false }) });
    Object.defineProperty(GPUAdapter.prototype, 'isFallbackAdapter', { get: () => false });
  }, { webgl });
  await page.goto(`http://localhost:${port}/`); await page.waitForTimeout(1000);
  await page.evaluate(async () => {
    const { session } = await import('/src/session.js');
    session.startGuest(); session.player = { ...(session.player || {}), team_id: 'T1', player_id: 'guest' }; session.setFlag?.('story_onboarding_completed', true); session.saveSession?.();
    (await import('/src/three/tier.js')).tierManager.choose3D(true); window.location.hash = '#/bridge';
  });
  const got = await Promise.race([page.waitForFunction(() => { const S = window.__avalonStage; return S?.shipInterior && S.voyage && S.fpsControls; }, null, { timeout: 240000 }), lost]);
  if (got === 'lost') { at('device lost'); await done(1); }
  await page.evaluate(() => { window.__avalonStage.isPaused = true; window.__avalonStage.fpsControls.enabled = false; });
  await page.evaluate(() => Promise.race([window.__avalonStage.shipInterior.ready || 0, new Promise(r => setTimeout(r, 90000))]).then(() => 0));
  at('ship built');
  for (const [name, [x, y, z, tx, ty, tz]] of views) {
    const info = await page.evaluate(async ({ x, y, z, tx, ty, tz, frames, W, H, doors, holo }) => {
      const S = window.__avalonStage, cam = S.camera, ship = S.shipInterior, t = performance.now(); S.isPaused = true; S.mode = 'ship';
      if (!holo) { ship.closeClubHolo(); ship.closeStarmapHolo(); ship.closeCommsHolo(); }
      if (doors) for (const d of ship.doors) ship.openDoor(d);
      if (cam.parent !== S.shipScene) S.shipScene.add(cam);
      cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld(true);
      for (let i = 0; i < 30; i++) ship.update(0.05, i * 0.05, cam.position);
      const r = { draws: 0, tris: 0, gpu: Boolean(S.renderer.backend.isWebGPUBackend) };
      S.renderer.toneMappingExposure = S.exposureFor('ship');
      for (let i = 0; i < frames; i++) { (S.renderer._nodes || S.renderer.nodes).nodeFrame.update(); S._drawFrame++; cam.updateMatrixWorld(true); S.draw(S.shipScene, cam); const n = S.renderer.info.render; if (n.drawCalls > r.draws) { r.draws = n.drawCalls; r.tris = n.triangles; } }
      const k = document.createElement('canvas'); k.width = W; k.height = H; k.getContext('2d').drawImage(S.renderer.domElement, 0, 0, W, H);
      r.jpg = k.toDataURL('image/jpeg', 0.92); r.s = (performance.now() - t) / 1000; return r;
    }, { x, y, z, tx, ty, tz, frames: Number(flag('frames', webgl ? 1 : 3)), W, H, doors: Boolean(flag('doors')), holo: Boolean(flag('holo')) });
    if (flag('eval')) console.log(name, JSON.stringify(await page.evaluate(e => new Function('S', `return ${e}`)(window.__avalonStage), flag('eval')).catch(e => String(e.message).slice(0, 300))));
    fs.writeFileSync(`${out}/${name}.jpg`, Buffer.from(info.jpg.split(',')[1], 'base64'));
    at(`${name.padEnd(10)} draws ${info.draws} k tris ${Math.round(info.tris / 1000)} ${info.gpu ? 'webgpu' : 'webgl2'} ${info.s.toFixed(1)} s`);
  }
} catch (e) { console.log('failed', e.stack); await done(1); }
await done(0);
}
