#!/usr/bin/env node
/**
 * walk-in.mjs — what turns up late while a player walks a world for the first time.
 *
 * `pop-meter.mjs` measures what a world swaps by distance. This one walks at the player's own pace, in real time, straight after the loading plate lifts,
 * and lists (1) every thing the renderer put off because its shader or pipeline was not ready (`gpu/renderer.js` `onHeld`, three's `isReady`), and for how
 * many frames, and (2) every group the world showed or hid, and where the player stood. Nothing should be put off: it all belongs behind the plate.
 *
 *   node tools/walk-in.mjs unit15 [x,z x,z ...] [--speed=4] [--webgl] [--open=questId] [--max=0]
 *     x,z       the corners of the walk (default: the world's own way to its first and its last bench)
 *     --open    afterwards opens that quest's bench and lists what was put off while it came up
 *     --max     exits with 1 when more than this many things were put off
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import base from '../vite.config.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2), arg = (k, d) => { const a = args.find(s => s === `--${k}` || s.startsWith(`--${k}=`)); return a ? (a.includes('=') ? a.slice(a.indexOf('=') + 1) : true) : d; };
const [unit, ...corners] = args.filter(a => !a.startsWith('--')), way = corners.map(c => c.split(',').map(Number)), MAX = arg('max', null);
if (!unit) { console.error('usage: node tools/walk-in.mjs <unitNN> [x,z ...]'); process.exit(1); }
const root = fileURLToPath(new URL('..', import.meta.url)), port = Number(arg('port', 3031));
const up = await fetch(`http://localhost:${port}/`).then(r => r.ok).catch(() => false);
const server = up ? { close: async () => {} } : await createServer({ ...base, configFile: false, root, cacheDir: `${root}node_modules/.vite-stills-${port}`, logLevel: 'error', server: { port, hmr: false, watch: null, fs: { strict: false } } });
if (!up) await server.listen();
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu'] });
const done = async code => { await browser.close().catch(() => {}); await server.close().catch(() => {}); process.exit(code); };
process.on('SIGINT', () => done(1)); process.on('SIGTERM', () => done(1));
try {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })).newPage();
  page.setDefaultTimeout(180000);
  page.on('pageerror', e => console.log(`pageerror ${String(e.stack || e).slice(0, 400)}`));
  if (arg('webgl', false)) await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'gpu', { get: () => undefined }));
  await page.goto(`http://localhost:${port}/`); await page.waitForTimeout(1200);
  const key = await page.evaluate(async unit => {
    const { session } = await import('/src/session.js'), { WORLDS } = await import('/src/learn/curriculum.js');
    session.startGuest(); session.player = { ...(session.player || {}), team_id: 'T1', player_id: 'guest' }; session.setFlag?.('story_onboarding_completed', true); session.learn = session.learn || {};
    for (const w of WORLDS) { for (const q of w.quests || []) session.learn[`${w.id}/${q.id}`] = { stages: [0], completedAt: Date.now() }; session.setFlag?.(`intro_${w.id}`, true); }
    session.saveLearn?.(); session.saveSession?.(); (await import('/src/three/tier.js')).tierManager.choose3D(true); window.__skipVoyage = true;
    window.location.hash = `#/learn/${unit}`;
    const { world3dFor } = await import('/src/learn/worlds3d.js'); const w = world3dFor(unit); return w.key || String(w.worldName).toLowerCase();
  }, unit);
  const t0 = Date.now();
  await page.waitForFunction(k => window.__avalonStage?.activeWorld?._worldKey === k, key);
  await page.waitForFunction(() => { const l = document.querySelector('.loading-screen'); return !l || !l.classList.contains('is-active') || getComputedStyle(l).opacity === '0'; });
  console.log(`${key}: the plate lifted after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  const said = await page.evaluate(async ({ way, speed }) => {
    const S = window.__avalonStage, W = S.activeWorld, c = S.controls || Object.values(S).find(v => v?.basePosition), cam = S.camera, st = S.renderer.userData.smooth, held = new Map(), shows = [], name = o => { const p = []; for (let n = o; n && !n.isScene; n = n.parent) if (n.name) p.push(n.name); return p.slice(0, 3).join(' < ') || o.type; };
    if (c) { c.enabled = false; c.update = () => {}; }
    let at = [0, 0], frame = 0; st.onHeld = (o, m) => { const k = `${name(o)} [${m?.name || m?.type}]`, e = held.get(k); if (e) { e.frames++; e.last = frame; } else held.set(k, { first: frame, last: frame, frames: 1, at: at.map(v => +v.toFixed(1)) }); };
    // Put off is one way to be late; the other is a pipeline still being made, when three leaves the thing out of the frame.
    const P = S.renderer._pipelines, ready = P.isReady?.bind(P); if (ready) P.isReady = ro => { const is = ready(ro); if (!is) st.onHeld(ro.object, ro.material); return is; };
    window.__held = held;
    if (!way.length) { const R = W.data.sites.map(s => s.route).filter(Boolean); way = [...R[0], ...[...R[0]].reverse().slice(1), ...(R.at(-1) || []).slice(1)]; }
    const groups = W.scene.children.filter(o => o.isGroup), was = new Map(groups.map(g => [g, g.visible]));
    const look = (g, d = 0) => { if (was.has(g) && was.get(g) !== g.visible) { was.set(g, g.visible); shows.push(`${g.visible ? 'shown ' : 'hidden'} ${g.name} at ${at.map(v => v.toFixed(1))}`); } };
    let last = performance.now(), slow = 0;
    for (let i = 0; i < way.length - 1; i++) {
      const [ax, az] = way[i], [bx, bz] = way[i + 1], L = Math.hypot(bx - ax, bz - az); let gone = 0;
      while (gone < L) {
        await new Promise(requestAnimationFrame); const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); if (now - last > 50) slow++; last = now; gone = Math.min(L, gone + dt * speed); frame++;
        at = [ax + (bx - ax) * gone / (L || 1), az + (bz - az) * gone / (L || 1)];
        cam.position.set(at[0], W.getTerrainHeight(at[0], at[1]) + 1.6, at[1]); const ahead = Math.sin(now / 900) * 0.9 + Math.atan2(bx - ax, bz - az); cam.lookAt(at[0] + Math.sin(ahead), cam.position.y, at[1] + Math.cos(ahead)); cam.updateMatrixWorld(true); c?.basePosition.copy(cam.position);
        for (const g of groups) look(g);
      }
    }
    return { held: [...held].map(([k, v]) => `${v.frames} frames from ${v.first} (at ${v.at}): ${k}`), shows, frames: frame, slow };
  }, { way, speed: Number(arg('speed', 4)) });
  console.log(`${said.frames} frames, ${said.slow} over 50 ms; put off: ${said.held.length}`); for (const s of said.held.slice(0, 60)) console.log('  ', s);
  console.log(`shown or hidden on the way: ${said.shows.length}`); for (const s of said.shows.slice(0, 60)) console.log('  ', s);
  let late = said.held.length;
  const open = arg('open', null);
  if (open) {
    const more = await page.evaluate(async ({ unit, open }) => {
      const S = window.__avalonStage, h = window.__held; h.clear(); window.location.hash = `#/learn/${unit}/${open}`; const t = performance.now(); let plate = 0, up = 0;
      while (performance.now() - t < 12000) { await new Promise(requestAnimationFrame); const l = document.querySelector('.loading-screen'), on = l && l.classList.contains('is-active'); if (on) plate++; else if (!up && S.mode === 'quest') { up = performance.now() - t; h.clear(); } }
      return { up: Math.round(up), plate, held: [...h].map(([k, v]) => `${v.frames} frames: ${k}`) };
    }, { unit, open });
    console.log(`bench ${open}: in view after ${more.up} ms; put off once in view: ${more.held.length}`); for (const s of more.held.slice(0, 40)) console.log('  ', s); late += more.held.length;
  }
  await done(MAX !== null && late > Number(MAX) ? 1 : 0);
} catch (e) { console.error(e.message?.slice(0, 600)); await done(1); }
