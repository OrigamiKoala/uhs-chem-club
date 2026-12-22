/**
 * world-stills.mjs — short headless stills of a walkable Learn world, from fixed eye-level views, with what each view costs to draw.
 *
 * Starts its own server (its own port and cache, closed at the end), so it never shares one with another session. Nothing is played: the
 * camera is stood at each place in turn. The page is the real game at 3D On, so what is saved is what the player's screen gets.
 *
 *   node tools/world-stills.mjs <outdir> [view ...] [--size=1600x900] [--dpr=1] [--ms]      (views: names in VIEWS, or name:x,z,h,tx,tz,ty)
 *   `h` is the eye's height over the ground, `@y` an absolute height. `--ms` also times a run of frames at each view; `--passes` reads the GPU's own clock for each pass; `--cost`
 *   draws frames back to back and waits for the GPU, so the time is what a frame costs, not what the screen's 60 a second allows.
 *   `--phone` is a phone held sideways: touch, a small screen and the lighter world a phone gets.
 *   `--keep=url` loads extra query, e.g. --keep=gates=open
 */
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { setPriority } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import base from '../vite.config.js';
import { HOST_PLAN, ROOM } from '../src/three/thornmere/site-plan.js';
import { REGION_HOSTS } from '../src/three/thornmere/map-plan.js';
import { groundHeight } from '../src/three/thornmere/map-plan.js';
const { chromium } = createRequire(import.meta.url)('playwright');
try { setPriority(10); } catch { /* not allowed: run as is */ }

/** Thornmere's views: x, z, eye height, then the point looked at (x, z, absolute height). */
export const VIEWS = {
  spawn: [0, 46, 1.6, -4, 0, 4], pad: [8, 60, 1.6, -30, 30, 3], shore: [-14, 50, 1.5, -60, 10, 1], ridge: [-20, 48, 1.6, -38, 30, 3],
  mound: [-26, 36, 1.6, -38, 30, 3.5], ground: [4, 50, 1.6, 6, 45, -0.4], gate: [40, -46, 1.6, 44, -84, 10], still: [12, 16, 1.6, 0, 6, 5],
  trunk: [16, -36, 1.6, 4, -46, 7], grove: [-48, -48, 1.6, -80, -90, 5], tar: [22, 48, 1.5, 60, 10, 0], over: [60, 92, '@34', 0, 0, 0],
  room1: [-35, 33, 1.6, -40, 27, 3.4], room3: [38, 20, 1.6, 45, 23, 3], track: [-52, 74, 1.6, -90, 70, 1], channels: [-128, 128, 1.7, -160, 128, 1]
};
// Every room of Thornmere, from just inside its door (in1..) and from the path up to it (out1..): the swamp's six are 1 to 6, the Channels' follow.
[...Object.values(HOST_PLAN), ...Object.values(REGION_HOSTS)].forEach((p, i) => {
  const y = groundHeight(...p.centre), at = lz => [p.pos[0] + p.face[0] * lz, p.pos[1] + p.face[1] * lz], side = (lz, lx) => [at(lz)[0] + lx * p.face[1], at(lz)[1] - lx * p.face[0]];
  VIEWS[`in${i + 1}`] = [...side(ROOM.cz + 5.6, 1.6), 1.6, ...at(-6), y + 1.9]; VIEWS[`out${i + 1}`] = [...side(ROOM.cz + 15.5, 2), 1.7, ...at(0), y + 3];
});
const args = process.argv.slice(2);
const flag = (k, d) => { const a = args.find(s => s === `--${k}` || s.startsWith(`--${k}=`)); return a ? (a.includes('=') ? a.slice(a.indexOf('=') + 1) : true) : d; };
const [out, ...names] = args.filter(a => !a.startsWith('--'));
const [W, H] = String(flag('size', flag('phone') ? '844x390' : '1600x900')).split('x').map(Number);
const views = (names.length ? names : Object.keys(VIEWS)).map(v => {
  if (!v.includes(':')) return [v, VIEWS[v]];
  const [n, r] = v.split(':'); return [n, r.split(',').map(s => (s.startsWith('@') ? s : Number(s)))];
}).filter(([n, v]) => v || console.log('no such view', n));
fs.mkdirSync(out, { recursive: true });
const root = fileURLToPath(new URL('..', import.meta.url));
const server = await createServer({ ...base, configFile: false, root, cacheDir: `${root}.claude/vite-cache`, logLevel: 'error', server: { port: 3024, hmr: false, watch: null, fs: { strict: false } } });
await server.listen();
const url = `http://localhost:${server.config.server.port}/`;
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu', '--enable-dawn-features=allow_unsafe_apis'] });
const done = async code => { await browser.close().catch(() => {}); await server.close().catch(() => {}); process.exit(code); };
process.on('SIGINT', () => done(1)); process.on('SIGTERM', () => done(1));
try {
  const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(flag('dpr', flag('phone') ? 2 : 1)), ...(flag('phone') ? { hasTouch: true, isMobile: true } : {}) })).newPage();
  const seen = new Set(); const say = s => { if (!seen.has(s)) { seen.add(s); console.log(s); } };
  let broke = null; const failed = new Promise(r => { broke = r; });
  page.on('pageerror', e => { broke('error'); say(`pageerror ${String(e.stack || e).slice(0, 600)}`); });
  page.on('console', m => { if (['error', 'warning'].includes(m.type())) say(`${m.type()} ${m.text().slice(0, 700)}`); });
  // --break=40,90: the 40th and the 90th shader built off the frame fail, to see that what they are for is built again.
  if (flag('break')) await page.addInitScript(list => {
    let n = 0; const at = new Set(list), P = globalThis.GPUDevice?.prototype, make = P?.createRenderPipelineAsync; if (!make) return;
    P.createRenderPipelineAsync = function (d) { return at.has(++n) ? Promise.reject(new Error(`broken on purpose: ${n}`)) : make.call(this, d); };
  }, String(flag('break')).split(',').map(Number));
  await page.goto(url + (flag('keep') ? `?${flag('keep')}` : '')); await page.waitForTimeout(1200);
  await page.evaluate(async () => {
    const { session } = await import('/src/session.js'); const { WORLDS } = await import('/src/learn/curriculum.js');
    session.startGuest(); session.player = { ...(session.player || {}), team_id: 'T1', player_id: 'guest' }; session.setFlag?.('story_onboarding_completed', true); session.learn = session.learn || {};
    for (const w of WORLDS) { for (const q of w.quests || []) session.learn[`${w.id}/${q.id}`] = { stages: [0], completedAt: Date.now() }; session.setFlag?.(`intro_${w.id}`, true); }
    session.saveLearn?.(); session.saveSession?.(); (await import('/src/three/tier.js')).tierManager.choose3D(true); window.__skipVoyage = true;
    window.location.hash = '#/learn/unit13';
  });
  const find = 'Object.values(window.__avalonStage || {}).find(v => v?.siteMarkers && v?.country)';
  // A world that throws while it is built will never come: stop at once.
  const came = await Promise.race([page.waitForFunction(`!!(${find})`, null, { timeout: 60000 }).then(() => 'world', () => 'none'), failed]);
  if (came !== 'world') { console.log('no world'); await done(1); }
  await page.waitForFunction(() => { const l = document.querySelector('.loading-screen'); return !l || !l.classList.contains('is-active') || getComputedStyle(l).opacity === '0'; }, null, { timeout: 90000 }).catch(() => console.log('still loading'));
  await page.waitForFunction(`(w => !w.loading && (!w.undergrowth || w.undergrowth.ready))(${find})`, null, { timeout: 40000 }).catch(() => console.log('models still loading'));
  await page.waitForTimeout(2500);
  await page.addStyleTag({ content: 'body > *:not(canvas):not(:has(canvas)) { visibility: hidden !important; }' }).catch(() => {});
  for (const [name, [x, z, h, tx, tz, ty]] of views) {
    const info = await page.evaluate(async ({ x, z, h, tx, tz, ty, find, ms }) => {
      const S = window.__avalonStage; const w = (0, eval)(find); const c = S.controls || Object.values(S).find(v => v?.basePosition);
      const y = typeof h === 'string' ? Number(h.slice(1)) : w.getTerrainHeight(x, z) + h; const cam = S.camera;
      if (c) { c.enabled = false; c.update = () => {}; }
      if (Math.hypot(x, z) > 110) w.settle?.(x, z);
      cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld(); w.country.thinAt = null; if (w.undergrowth) w.undergrowth.at = null; c?.basePosition.copy(cam.position);
      await new Promise(r => setTimeout(r, 700));
      // Until twelve frames running have drawn all they were asked to (nothing still waiting for its shader).
      { const { drawsSettled } = await import('/src/three/gpu/renderer.js'); const end = performance.now() + 30000, plate = () => document.querySelector('.loading-screen')?.classList.contains('is-active'); let calm = 0; while (calm < 12 && performance.now() < end) { await new Promise(requestAnimationFrame); calm = !plate() && drawsSettled(S.renderer) && (!w.vault || w.vault.done) && [...w.country.regions.values()].every(r => !r.region.built || Math.hypot(x - r.region.x, z - r.region.z) > 110 || r.shown && r.near.visible) ? calm + 1 : 0; } if (calm < 12) console.warn('shaders still building'); }
      const r = { drawCalls: 0, triangles: 0 }; const frames = [];
      for (let i = 0; i < 8; i++) { await new Promise(requestAnimationFrame); const n = S.renderer.info.render; if (n.drawCalls > r.drawCalls) { r.drawCalls = n.drawCalls; r.triangles = n.triangles; } }
      // --ms: the screen's own frames while the player turns once round where they stand, over six seconds.
      if (ms) { const yaw = cam.rotation.clone(), at = new cam.position.constructor(); await new Promise(requestAnimationFrame); let t = performance.now(); const t0 = t; while (t - t0 < 6000) { const a = (t - t0) / 6000 * Math.PI * 2 + Math.atan2(tz - z, tx - x); at.set(x + Math.cos(a) * 10, y, z + Math.sin(a) * 10); cam.lookAt(at); await new Promise(requestAnimationFrame); const n = performance.now(); frames.push(n - t); t = n; } cam.rotation.copy(yaw); }
      frames.sort((a, b) => a - b);
      return { remade: S.renderer.userData.smooth?.remade || 0, draws: r.drawCalls, tris: r.triangles, ms: frames[frames.length >> 1], p95: frames[Math.floor(frames.length * 0.95)], worst: frames.at(-1), late: frames.filter(f => f > 25).length, frames: frames.length };
    }, { x, z, h, tx, tz, ty, find, ms: Boolean(flag('ms')) });
    if (flag('cost')) console.log(name.padEnd(10), 'cost', await page.evaluate(async ({ find, tries }) => {
      const S = window.__avalonStage, w = (0, eval)(find), r = S.renderer, q = r.backend.device?.queue, was = S.isPaused; if (!q) return 'no WebGPU';
      // Two frames under way at a time, so that the GPU is never idle (idle, it slows itself down and the times mean nothing); the cost is the
      // whole run's time over its frames, the best of three runs.
      const run = async n => {
        let c = 0; const line = [], t = performance.now();
        for (let i = 0; i < n; i++) { const a = performance.now(); (r._nodes || r.nodes).nodeFrame.update(); S._drawFrame++; S.draw(w.scene, S.camera); c += performance.now() - a; line.push(q.onSubmittedWorkDone()); if (line.length > 2) await line.shift(); }
        await Promise.all(line); return [(performance.now() - t) / n, c / n];
      };
      const time = async n => { await run(6); let best = [Infinity, 0]; for (let i = 0; i < 3; i++) { const x = await run(n); if (x[0] < best[0]) best = x; } return `${best[0].toFixed(1)} ms a frame, the script ${best[1].toFixed(1)}`; };
      S.isPaused = true;
      // Shaders go on being built by the system for a while after the picture is whole: wait until the time stops falling.
      { let best = Infinity, still = 0; const end = performance.now() + 25000; while (still < 4 && performance.now() < end) { const t = parseFloat(await time(10)); if (t < best - 0.4) { best = t; still = 0; } else still++; } }
      const out = [await time(30)];
      // --tries=file.json  [[name, "statement that takes something away", "statement that puts it back"], ...]: the cost without each.
      for (const [n, off, on] of tries) { new Function('w', 'S', off)(w, S); out.push(`  without ${n}: ${await time(20)}`); new Function('w', 'S', on)(w, S); }
      S.isPaused = was; return out.join('\n');
    }, { find, tries: flag('tries') ? JSON.parse(fs.readFileSync(flag('tries'), 'utf8')) : [] }).catch(e => `failed ${e.message.slice(0, 160)}`));
    // --eval=...  an expression of `w` (the world) and `S` (the stage), printed at each view.
    // --passes: the GPU's own clock on every pass of a frame (the middle one of 40 frames, ms).
    if (flag('passes')) console.log(name.padEnd(10), 'passes', await page.evaluate(async ({ find, tries }) => {
      const S = window.__avalonStage, w = (0, eval)(find), r = S.renderer, b = r.backend, q = b.device?.queue; if (!q) return 'no WebGPU';
      if (!b.hasFeature('timestamp-query')) return 'no GPU clock here';
      const was = S.isPaused, begin = b.beginRender, seen = new Map(); let sums; S.isPaused = true; b.trackTimestamp = true;
      b.beginRender = function (c) { begin.call(this, c); const t = c.textures?.[0], n = `${t?.name || (c.depthTexture && !t ? 'depth' : 'screen')} ${c.width}x${c.height}`; seen.set(this.getTimestampUID(c), n); };
      const measure = async frames => { sums = new Map(); for (let f = 0; f < frames; f++) {
        (r._nodes || r.nodes).nodeFrame.update(); S._drawFrame++; seen.clear(); S.draw(w.scene, S.camera); const names = new Map(seen);
        // Passes overlap on this kind of GPU, so a pass's own share is from the end of the one before it to its own end.
        const pool = b.timestampQueryPool.render, D = b.device, n2 = pool.currentQueryIndex, at = new Map(pool.queryOffsets), by = new Map(); pool.currentQueryIndex = 0; pool.queryOffsets.clear();
        const A = D.createBuffer({ size: n2 * 8, usage: 0x200 | 0x4 }), B = D.createBuffer({ size: n2 * 8, usage: 0x8 | 0x1 }), e = D.createCommandEncoder();
        e.resolveQuerySet(pool.querySet, 0, n2, A, 0); e.copyBufferToBuffer(A, 0, B, 0, n2 * 8); q.submit([e.finish()]); await B.mapAsync(1);
        const T = [...new BigUint64Array(B.getMappedRange())].map(t => Number(t) / 1e6); B.destroy(); A.destroy();
        let last = 0; for (const [uid, o] of [...at].sort((a, c) => T[a[1] + 1] - T[c[1] + 1])) { const n = names.get(uid) || uid, ms = Math.max(0, T[o + 1] - Math.max(last, T[o])); last = Math.max(last, T[o + 1]); by.set(n, (by.get(n) || 0) + ms); }
        by.set('ALL', [...by.values()].reduce((a, c) => a + c, 0));
        for (const [n, ms] of by) { if (!sums.has(n)) sums.set(n, []); sums.get(n).push(ms); }
      } return [...sums].map(([n, l]) => [n, l.sort((a, c) => a - c)[l.length >> 1], l.length]).sort((a, c) => c[1] - a[1]); };
      const say = (l, f) => l.map(([n, ms, k]) => `\n    ${ms.toFixed(2)}  ${n}${k < f ? `  (${k} frames in ${f})` : ''}`).join('');
      await measure(10); let out = say(await measure(40), 40);
      const brief = l => l.filter(([n]) => /^(ALL|output)/.test(n)).map(([n, ms]) => `${n.split(' ')[0]} ${ms.toFixed(2)}`).join(', ');
      // With --tries: the same without each thing, and with nothing taken away before each, since the GPU's speed drifts.
      for (const [n, off, on] of tries) { const all = brief(await measure(12)); new Function('w', 'S', off)(w, S); await measure(3); out += `\n  without ${n}: ${brief(await measure(12))}   (with it ${all})`; new Function('w', 'S', on)(w, S); }
      b.beginRender = begin; b.trackTimestamp = false; S.isPaused = was;
      return out;
    }, { find, tries: flag('tries') ? JSON.parse(fs.readFileSync(flag('tries'), 'utf8')) : [] }).catch(e => `failed ${e.message.slice(0, 200)}`));
    if (flag('eval')) console.log(name, JSON.stringify(await page.evaluate(({ e, find }) => new Function('w', 'S', `return ${e}`)((0, eval)(find), window.__avalonStage), { e: flag('eval'), find }).catch(e => String(e.message).slice(0, 200))));
    // --pick=0.3,0.6;...  what stands at those places on the screen (0..1 from the left and the top): names, material, colour, distance.
    if (flag('pick')) console.log(await page.evaluate(async ({ pts, find }) => {
      const THREE = await import('/node_modules/.vite/deps/three.js').catch(() => null) || await import('three'); const w = (0, eval)(find), cam = window.__avalonStage.camera, out = [];
      for (const [x, y] of pts) {
        const ray = new THREE.Raycaster(); ray.setFromCamera(new THREE.Vector2(x * 2 - 1, 1 - y * 2), cam);
        const seen = o => { for (let k = o; k; k = k.parent) if (!k.visible) return false; return true; };
        const h = ray.intersectObjects(w.scene.children, true).find(i => i.object.name !== 'thornmere-sky' && seen(i.object)); if (!h) { out.push('nothing'); continue; }
        const names = []; for (let k = h.object; k; k = k.parent) names.push(k.name || k.type); const m = [].concat(h.object.material)[0], key = Object.entries(w.M || {}).find(([, v]) => v === m)?.[0];
        out.push(`${x},${y}: ${names.join(' < ')} | ${key || m.name || m.type} #${m.color?.getHexString()} | ${h.distance.toFixed(1)} m at ${h.point.toArray().map(v => v.toFixed(1))}`);
      }
      return out.join('\n');
    }, { pts: String(flag('pick')).split(';').map(p => p.split(',').map(Number)), find }).catch(e => `pick failed ${e.message.slice(0, 200)}`));
    await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 90 });
    console.log(name.padEnd(10), 'draws', info.draws, 'k tris', Math.round((info.tris || 0) / 1000), info.remade ? `built again ${info.remade}` : '', info.ms ? `turning: ${info.frames} frames in 6 s, middle ${info.ms.toFixed(1)} ms, p95 ${info.p95.toFixed(1)}, worst ${info.worst.toFixed(0)}, over 25 ms: ${info.late}` : '');
  }
} catch (e) { console.log('failed', e.stack); await done(1); }
await done(0);
