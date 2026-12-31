#!/usr/bin/env node
/**
 * pop-meter.mjs — how much of the picture changes at once when a world swaps a thing for its nearer copy, or shows or hides it, as a player walks.
 *
 * The player's walk is laid from the landing place to every bench, along the ways the crew walk. Every `--step` metres the world is told the player has gone one step on while
 * the picture is still taken from where they stood, so whatever differs from the picture before was not the walk: it was a swap. A tile is 8 pixels
 * square; it counts as changed when its brightness moves by more than 12 of 255. A swap nobody sees changes next to none.
 *
 *   node tools/pop-meter.mjs unit13 [unit01 ...] [--build] [--step=2] [--phone] [--webgl] [--top=12] [--shots=dir] [--max=0.3] [--flush]
 *     --shots   saves the picture before and after each of the worst (`<unit>-<n>-a.png`, `-b.png`)
 *     --flush   looks for something else on the same walk: surfaces lying in one plane, which change places as the order of drawing follows the player. Each view is
 *               drawn in two orders, and what differs names the two (`materials/flush.js` settles it)
 *     --max     exits with 1 when any swap changes more than this share of the picture (%)
 */
import fs from 'node:fs';
import path from 'node:path';
import { openGame } from './lib/dist-page.mjs';

const args = process.argv.slice(2), has = k => args.includes(`--${k}`);
const arg = (k, d) => { const a = args.find(x => x.startsWith(`--${k}=`)); return a ? a.split('=').slice(1).join('=') : d; };
const units = args.filter(a => !a.startsWith('--')), dir = arg('shots', null), MAX = Number(arg('max', 0));
if (!units.length) { console.error('usage: node tools/pop-meter.mjs <unitNN> ...'); process.exit(1); }
if (dir) fs.mkdirSync(dir, { recursive: true });
const { BASE, open, quit } = await openGame({ build: has('build'), phone: has('phone'), webgl: has('webgl') });

const measure = async ({ step, top, shots, from, to, flush }) => {
  const S = window.__avalonStage, W = S.activeWorld, r = S.renderer, cam = S.camera, sleep = ms => new Promise(d => setTimeout(d, ms));
  r.setAnimationLoop(null);
  await sleep(100);
  const RT = (W.bake?.staticMap || S.post?.chain?.scenePass?.renderTarget || W.envTarget).constructor, w = 800, h = 450;
  const rt = new RT(w, h, { type: 1016, depthBuffer: true }), eye = cam.clone(), look = cam.clone();
  eye.parent = look.parent = null; for (const c of [eye, look]) { c.aspect = w / h; c.clearViewOffset?.(); c.updateProjectionMatrix(); }
  const half = new Float32Array(65536); for (let i = 0; i < 65536; i++) { const e = (i >> 10) & 31, f = i & 1023; half[i] = (i & 32768 ? -1 : 1) * (e ? 2 ** (e - 15) * (1 + f / 1024) : 2 ** -14 * f / 1024); }
  const expo = r.toneMappingExposure || 1, show = v => { const x = Math.max(0, v * expo); return 255 * Math.min(1, x / (1 + x) * 1.6) ** (1 / 2.2); };
  const smooth = () => r.userData.smooth;
  const place = (c, p, q) => { const H = (x, z) => W.getTerrainHeight?.(x, z) ?? 0; c.position.set(p[0], H(p[0], p[1]) + 1.6, p[1]); c.lookAt(q[0], H(p[0], p[1]) + 1.9, q[1]); c.updateMatrixWorld(true); };
  // The player looks the way the picture does, and wider: what lies outside a step's own view is not listed, which is no swap.
  const follow = q => { place(eye, q, [q[0], q[1] + 1]); eye.quaternion.copy(look.quaternion); eye.fov = look.fov + 30; eye.updateProjectionMatrix(); eye.updateMatrixWorld(true); };
  // A mirror is drawn from where the picture is taken, whatever the world has been told: only the lists of trees and plants follow the player.
  let who = eye; if (W.sight?.look) { const was = W.sight.look.bind(W.sight); W.sight.look = () => was(who); }
  const before = () => { for (let k = 0; k < 2; k++) W.scene.userData.beforeDraw?.(r, look, 0); };
  // Pooled lamps fade from one to the next over most of a second (lamp-pool.js): no swap, so they stand as they are for a pair of pictures.
  const pool = W.lampPool && !W.lampPool.clustered ? W.lampPool : null, light = pool?.update.bind(pool); if (pool) pool.update = () => {};
  const lamps = p => { if (pool) { pool._eye = null; light(p); } };
  const told = p => { cam.position.copy(p); S.tellEye?.(p); W.update(0, p); };
  const draw = async () => {
    for (let k = 0; k < 40; k++) {
      const t = r.getRenderTarget(); r.setRenderTarget(rt); r.render(W.scene, look); r.setRenderTarget(t);
      if (!smooth() || (smooth().lastDeferred === 0 && smooth().inFlight === 0)) break;
      await sleep(25);
    }
    const px = await r.readRenderTargetPixelsAsync(rt, 0, 0, w, h), out = new Float32Array(w * h), row = px.length / h;
    // WebGPU gives half floats back, WebGL 2 bytes, whatever was asked for.
    const num = px instanceof Uint8Array ? v => v / 255 : px instanceof Float32Array ? v => v : v => half[v];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * row + x * 4; out[y * w + x] = 0.3 * show(num(px[i])) + 0.55 * show(num(px[i + 1])) + 0.15 * show(num(px[i + 2])); }
    return out;
  };
  const state = () => { const m = new Map(); W.scene.traverseVisible(o => { if (o.isMesh) m.set(o, o.isInstancedMesh ? o.count : 1); }); return m; };
  const names = (a, b) => { const l = []; for (const [o, n] of b) if (a.get(o) !== n) l.push([o, n - (a.get(o) || 0)]); for (const [o, n] of a) if (!b.has(o)) l.push([o, -n]); return l.map(([o, d]) => { let q = o, s = o.name; while (!s && q.parent) { q = q.parent; s = q.name; } return `${s || o.material?.name || 'mesh'}${d > 0 ? '+' : ''}${d}`; }); };
  const tiles = (a, b) => { let n = 0, sum = 0; for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { let d = 0; for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) d += Math.abs(a[(Math.min(h - 1, y + j)) * w + x + i] - b[(Math.min(h - 1, y + j)) * w + x + i]); d /= 64; if (d > 12) { n++; sum += d; } } return [100 * n / (w * h / 64), n ? sum / n : 0]; };
  const picture = a => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h), up = r.backend.isWebGPUBackend; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = a[(up ? y : h - 1 - y) * w + x], i = (y * w + x) * 4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); return c.toDataURL('image/png'); };

  const start = [cam.position.x, cam.position.z], stops = [...(W.benchAnchors?.values() || [])].map(a => [a.position[0] ?? a.position.x, a.position[2] ?? a.position.z]).filter(p => p.every(Number.isFinite));
  const route = [start]; while (stops.length) { const at = route[route.length - 1]; stops.sort((a, b) => Math.hypot(a[0] - at[0], a[1] - at[1]) - Math.hypot(b[0] - at[0], b[1] - at[1])); route.push(stops.shift()); }
  // The way a person goes: the crew's own map of where one can walk, so the picture is never taken from inside a wall.
  for (let k = 0; k < 2000 && !W.crew?.sim; k++) { W.update(0, cam.position); if (k % 20 === 0) await sleep(5); }
  const standing = p => { const [I, J] = grid.cellOf(...p), l = []; for (let i = I - 12; i <= I + 12; i++) for (let j = J - 12; j <= J + 12; j++) if (grid.open(i, j)) l.push(grid.center(i, j)); const by = q => Math.hypot(q[0] - p[0], q[1] - p[1]); l.sort((q, r) => by(q) - by(r)); return l.filter((_, k) => k % 25 === 0).slice(0, 12); };
  const grid = W.crew?.sim?.grid, pts = []; let unwalked = 0, at = route[0];
  for (const b of route.slice(1)) {
    let way = grid?.path(at, b);
    // A bench's middle is no place to stand: the nearest spots that are, until one can be walked to by the crew, or the guide's way in by the doors; failing that, the walk starts again from beside it.
    if (grid && !way?.length) {
      const spots = standing(b); way = W.plan?.routeTo ? W.plan.routeTo(at[0], at[1], b[0], b[1]) : spots.map(q => grid.path(at, q)).find(w => w?.length);
      if (!way?.length) { unwalked++; if (spots[0]) at = spots[0]; continue; }
    }
    if (!way?.length) { unwalked++; continue; }
    way = way.map(q => [q[0] ?? q.x, q[1] ?? q.z]);
    // (To within reach of the bench, not into it.)
    { const e = way[way.length - 1], f = way[way.length - 2] || at, L = Math.hypot(e[0] - f[0], e[1] - f[1]); if (Math.hypot(e[0] - b[0], e[1] - b[1]) < 1 && L > 2) way[way.length - 1] = [e[0] + (f[0] - e[0]) * 1.8 / L, e[1] + (f[1] - e[1]) * 1.8 / L]; }
    let left = 0, all = [at, ...way]; const line = [];
    for (let i = 1; i < all.length; i++) { const [p, q] = [all[i - 1], all[i]], L = Math.hypot(q[0] - p[0], q[1] - p[1]); let d = left; for (; d < L; d += step) line.push([p[0] + (q[0] - p[0]) * d / L, p[1] + (q[1] - p[1]) * d / L]); left = d - L; }
    line.forEach((p, i) => { const f = line[Math.min(line.length - 1, i + Math.ceil(10 / step))]; if (Math.hypot(f[0] - p[0], f[1] - p[1]) > 1) pts.push([p, f]); });
    at = all[all.length - 1];
  }
  const mine = pts.slice(from, to), events = []; let n = 0, quiet = 0; const t0 = performance.now();
  // A meter that sees nothing reads 0: it is shown the world without its ground and works first, and has to notice.
  {
    place(look, mine[0][0], mine[0][1]); follow(mine[0][0]); for (let k = 0; k < 30; k++) told(look.position);
    const a = await draw(), away = W.scene.children.filter(o => o.visible && !o.isLight); for (const o of away) o.visible = false;
    const b = await draw(); for (const o of away) o.visible = true;
    const [seen] = tiles(a, b); if (!(seen > 5)) throw new Error(`the meter is blind: with everything put away ${seen.toFixed(2)} % of the picture changed (kind ${r.backend.isWebGPUBackend ? 'webgpu' : 'webgl2'}, brightest ${Math.max(...a.subarray(0, 60000)).toFixed(0)})`);
  }
  for (let i = 0; i + 1 < mine.length; i++) {
    const [p, aim] = mine[i], [q] = mine[i + 1];
    place(look, p, aim); follow(p);
    // What is built a few pieces a frame gets its frames.
    for (let k = 0; k < 30 || (W.undergrowth?.stale && k < 400); k++) told(look.position); lamps(look.position); before();
    const a = await draw(), sa = state();
    if (flush) {
      const P = r.drawingPipeline; P.nearFirst = false; const b = await draw(); P.nearFirst = true; n++;
      const [share, by] = tiles(a, b), what = []; if (share < 0.03) continue;
      // Whose taking away changes the places that differ: once for each order.
      const spots = []; for (let k = 0; k < a.length; k++) if (Math.abs(a[k] - b[k]) > 10) spots.push(k);
      if (events.filter(e => e.share >= share).length < 4) for (const near of [true, false]) {
        P.nearFirst = near; const was = near ? a : b;
        for (const o of sa.keys()) { if ([].concat(o.material).some(m => m.transparent)) continue; const mask = o.layers.mask; o.layers.mask = 0; const c = await draw(); o.layers.mask = mask; let hit = 0; for (const k of spots) if (Math.abs(c[k] - was[k]) > 6) hit++; if (hit > spots.length * 0.3) what.push(`${near ? 'near first' : 'other order'} shows ${o.name || o.parent?.name || o.type} (${[].concat(o.material)[0].name})`); }
      }
      P.nearFirst = true; events.push({ at: p.map(Math.round), share, by, what, a, b }); events.sort((x, y) => y.share - x.share); for (const e of events.slice(top)) e.a = e.b = null;
      if (performance.now() - t0 > 100000) break; continue;
    }
    follow(q); for (let k = 0; k < 30; k++) told(eye.position); before();
    const sb = state(), what = names(sa, sb); n++;
    // (Every step is looked at: the ring's edge (ring.js) moves across a thing without anything being shown or hidden.)
    if (Math.hypot(q[0] - p[0], q[1] - p[1]) > step * 1.5) { quiet++; continue; }
    const b = await draw(), [share, by] = tiles(a, b);
    events.push({ at: p.map(Math.round), share, by, what, a, b });
    events.sort((x, y) => y.share - x.share); for (const e of events.slice(top)) e.a = e.b = null;
    if (performance.now() - t0 > 100000) break;
  }
  const sum = [0.1, 0.3, 1, 3].map(m => events.filter(e => e.share > m).length);
  return { unwalked, steps: n, of: pts.length, seconds: Math.round((performance.now() - t0) / 1000), sum, events: events.slice(0, top).map(e => ({ at: e.at, share: e.share, by: e.by, what: e.what.slice(0, 7), more: e.what.length, a: shots ? picture(e.a) : null, b: shots ? picture(e.b) : null })) };
};

let bad = 0;
const { page } = await open();
for (const u of units) {
  try {
    await page.goto(`${BASE}#/learn/${u}`); await page.reload();
    await page.waitForFunction(() => window.__arr.off !== null && window.__avalonStage?.activeWorld, null, { timeout: 120000 });
    await page.waitForTimeout(1500);
    const R = await page.evaluate(measure, { step: Number(arg('step', 2)), top: Number(arg('top', 12)), shots: Boolean(dir), from: Number(arg('from', 0)), to: Number(arg('to', 1e9)), flush: has('flush') });
    console.log(`\n${u}: ${R.steps} steps of ${R.of}${R.unwalked ? ` (no way to ${R.unwalked} benches)` : ''} in ${R.seconds} s; swaps that change more than 0.1 % of the picture ${R.sum[0]}, 0.3 % ${R.sum[1]}, 1 % ${R.sum[2]}, 3 % ${R.sum[3]}`);
    R.events.forEach((e, i) => {
      if (e.share < 0.05) return;
      console.log(`  ${e.share.toFixed(2)} % by ${e.by.toFixed(0)} at ${e.at}: ${e.what.join(', ')}${e.more > 7 ? ` and ${e.more - 7} more` : ''}`);
      if (dir) for (const k of 'ab') fs.writeFileSync(path.join(dir, `${u}-${String(i).padStart(2, '0')}-${k}.png`), Buffer.from(e[k].split(',')[1], 'base64'));
    });
    if (MAX && R.events[0]?.share > MAX) bad++;
  } catch (e) { console.log(`${u}: failed: ${e.message.slice(0, 400)}`); bad++; }
}
await quit(bad ? 1 : 0);
