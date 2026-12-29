#!/usr/bin/env node
/**
 * inspect-probes.mjs — look at a world's baked probe grid without a GPU (`src/three/bake/probes.js`).
 *
 *   node tools/inspect-probes.mjs [world ...] [--samples 3000] [--numbers]   (--numbers: no pictures, faster)
 *
 * Reads `public/lightmaps/<world>/probes.webp` the way the shader does (`sampleProbes`) and compares it with the
 * light traced directly at real surface points (`tools/lib/probe-trace.mjs`, the same rays the bake uses), so the
 * grid's own errors (too coarse, light leaking through a wall, a seam between layers) show as numbers:
 *
 *   - statistics over `--samples` random points on the static scenery (area-weighted, outside cover boxes, seeing
 *     some sky): the mean and 95th-percentile difference between the grid and the traced value at the point the grid
 *     is read at (PROBE_BIAS off the surface), by facing (up, down, side); beside it the same difference for today's
 *     uniform 1, which the grid must beat; and the leaks: points the grid lights brighter than they are, by 0.15 or
 *     more, where 1 would have been closer;
 *   - spots: the darkest alcove, the darkest overhang, a wall over sunlit ground, an open face, and each bench, with
 *     the grid's RGB ratio, the traced one, and the traced one AT the surface (what GTAO and the props' own AO
 *     cover between them);
 *   - pictures, under `tools/bake-previews/<world>/` (not committed):
 *       slices.png  rows at 0.5, 1.5 and 3 m above the ground; columns: the scenery from above (orientation), then
 *                   the ratio for a surface facing up, facing sideways (mean of four) and facing down. Grey 160 = 1.
 *       cut-<spot>.png  (not for benches) a vertical cut through the spot (x along, y up, 20 m each side): the grid on the left, the
 *                   directly traced value on the right, for the spot's facing; the scenery's section in white, the
 *                   spot in red. Leaks and seams show as a difference between the halves.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bakeScene, BAKE_SQUARE, sunDirection, sunToSky } from './lib/bake-scene.mjs';
import { encodePNG } from './lib/png.mjs';
import { decodeWebP } from './lib/webp.mjs';
import { makeTracer } from './lib/probe-trace.mjs';

const THREE = await import('three');
const { MeshBVH } = await import('three-mesh-bvh');
const { sampleProbes, PROBE_BIAS, PROBE_TOP, PROBE_WORLDS, LUM } = await import('../src/three/bake/probes.js');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? Number(args[i + 1]) : def; };
const SAMPLES = opt('--samples', 3000);
const NUMBERS = args.includes('--numbers');
const flagged = new Set();
args.forEach((a, i) => { if (a.startsWith('--')) { flagged.add(i); if (a !== '--numbers') flagged.add(i + 1); } });
const pick = args.filter((a, i) => !flagged.has(i));
const worlds = pick.length ? pick : PROBE_WORLDS;
const lum = c => LUM[0] * c[0] + LUM[1] * c[1] + LUM[2] * c[2];
const f2 = v => v.toFixed(2);
const rgbStr = c => `${f2(c[0])} ${f2(c[1])} ${f2(c[2])}`;

let seed = 7;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

/** Nearest-neighbour enlargement, so a picture can be read. */
function upscale(img, w, h, k) {
  const out = new Uint8Array(w * k * h * k * 3);
  for (let y = 0; y < h * k; y++) for (let x = 0; x < w * k; x++) {
    const i = (((y / k) | 0) * w + ((x / k) | 0)) * 3, o = (y * w * k + x) * 3;
    out[o] = img[i]; out[o + 1] = img[i + 1]; out[o + 2] = img[i + 2];
  }
  return [out, w * k, h * k];
}

const summary = [];
for (const name of worlds) {
  const dir = path.join(ROOT, 'public', 'lightmaps', name);
  const man = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  if (!man.probes) { console.error(`${name}: no probes baked`); continue; }
  const { rgb } = decodeWebP(path.join(dir, 'probes.webp'));
  const s = await bakeScene(name);
  const bvh = tris => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(tris, 3));
    return new MeshBVH(g, { maxLeafSize: 6 });
  };
  const occBVH = bvh(s.occ), groundBVH = bvh(s.groundTris);
  const groundIndex = groundBVH.geometry.index.array;
  const tracer = makeTracer({ occBVH, albedoRgb: s.albedoRgb, L: sunDirection(s.sun).toArray(), S: sunToSky(s.sun, s.hemi), rays: man.probes.rays });
  const ray = new THREE.Ray();
  const groundAt = (x, z) => {
    ray.origin.set(x, 600, z); ray.direction.set(0, -1, 0);
    const g = groundBVH.raycastFirst(ray, THREE.DoubleSide, 0, 2000);
    if (!g) return { y: NaN, ref: tracer.groundRef([0.4, 0.4, 0.4]) };
    const t = groundIndex[g.faceIndex * 3] / 3 | 0;
    return { y: g.point.y, ref: tracer.groundRef([s.groundAlbedo[t * 3], s.groundAlbedo[t * 3 + 1], s.groundAlbedo[t * 3 + 2]]) };
  };
  const inCover = (x, y, z, m = 0.6) => s.cover.some(b => x >= b.min[0] - m && x <= b.max[0] + m && y >= b.min[1] - m && y <= b.max[1] + m && z >= b.min[2] - m && z <= b.max[2] + m);
  const grid = (p, n) => sampleProbes(rgb, man.probes, p, n);
  /**
   * Traced ratio at air point q for facing n, or null when q is inside geometry, or (`seen`) shut in where no one
   * can look: no ray from it reaches the sky (the inside of a closed tank or a wall's cavity).
   */
  const truth = (q, n, seen = false) => {
    const { ref } = groundAt(q[0], q[2]);
    const back = tracer.trace(q[0], q[1], q[2], ref);
    if (back > tracer.R * 0.6) return null;
    if (seen && tracer.trace.open < 2) return null;
    return tracer.ratioFor(n, ref);
  };

  // ------------------------------------------------------------ surface samples (non-ground static scenery)
  const groundSet = new Set(s.ground);
  const tris = [];
  let area = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nrm = new THREE.Vector3();
  for (const m of s.meshes) {
    if (groundSet.has(m)) continue;
    const pos = m.geometry.attributes.position, idx = m.geometry.index;
    const n = idx ? idx.count : pos.count;
    for (let t = 0; t + 3 <= n; t += 3) {
      const g = k => (idx ? idx.getX(t + k) : t + k);
      a.fromBufferAttribute(pos, g(0)).applyMatrix4(m.matrixWorld);
      b.fromBufferAttribute(pos, g(1)).applyMatrix4(m.matrixWorld);
      c.fromBufferAttribute(pos, g(2)).applyMatrix4(m.matrixWorld);
      if (Math.max(Math.abs(a.x), Math.abs(a.z)) > 100) continue;
      nrm.subVectors(b, a).cross(c.clone().sub(a));
      const ar = nrm.length() / 2;
      if (ar < 1e-4) continue;
      area += ar;
      tris.push({ cum: area, a: a.toArray(), b: b.toArray(), c: c.toArray(), n: nrm.normalize().toArray() });
    }
  }
  const pickTri = u => { let lo = 0, hi = tris.length - 1; while (lo < hi) { const mid = (lo + hi) >> 1; if (tris[mid].cum < u) lo = mid + 1; else hi = mid; } return tris[lo]; };
  const samples = [];
  for (let tries = 0; samples.length < SAMPLES && tries < SAMPLES * 8; tries++) {
    const t = pickTri(rnd() * area);
    let r1 = rnd(), r2 = rnd();
    if (r1 + r2 > 1) { r1 = 1 - r1; r2 = 1 - r2; }
    const p = [0, 1, 2].map(k => t.a[k] + (t.b[k] - t.a[k]) * r1 + (t.c[k] - t.a[k]) * r2);
    // A two-sided face: take the side whose air is open (the other may be inside a solid).
    for (const sgn of [1, -1]) {
      const n = t.n.map(v => v * sgn);
      const q = p.map((v, k) => v + n[k] * PROBE_BIAS);
      if (inCover(q[0], q[1], q[2]) || inCover(p[0], p[1], p[2], 0.1)) break;
      // A face whose air is under the ground (the bottom of a slab lying on it) is never seen.
      if (q[1] < groundAt(q[0], q[2]).y + 0.05) continue;
      const tb = truth(q, n, true);
      if (!tb) continue;
      const gy = groundAt(p[0], p[2]).y;
      const ts = truth(p.map((v, k) => v + n[k] * 0.05), n);
      samples.push({ p, n, q, h: p[1] - gy, grid: grid(p, n), truth: tb, surface: ts });
      break;
    }
  }
  const cats = { up: x => x.n[1] > 0.7, down: x => x.n[1] < -0.7, side: x => Math.abs(x.n[1]) <= 0.7 };
  const stats = {};
  for (const [k, f] of Object.entries(cats)) {
    const set = samples.filter(x => f(x) && x.h < PROBE_TOP);
    const errs = set.map(x => Math.abs(lum(x.grid) - lum(x.truth))).sort((u, v) => u - v);
    const meanT = set.reduce((q, x) => q + lum(x.truth), 0) / Math.max(1, errs.length);
    // Today (no grid) reads 1 everywhere: the grid must beat that. A leak is the grid brighter than the light really
    // is, by 0.15 or more, where today's 1 would be closer (it lights what should be dark).
    const today = set.reduce((q, x) => q + Math.abs(1 - lum(x.truth)), 0) / Math.max(1, errs.length);
    const leaks = set.filter(x => lum(x.grid) - lum(x.truth) > 0.15 && Math.abs(lum(x.grid) - lum(x.truth)) > Math.abs(1 - lum(x.truth))).length;
    stats[k] = { n: errs.length, mean: errs.reduce((q, v) => q + v, 0) / Math.max(1, errs.length), p95: errs[Math.floor(errs.length * 0.95)] || 0, over15: errs.filter(v => v > 0.15).length, meanTruth: meanT, today, leaks };
  }

  if (process.env.WORST) {
    for (const x of samples.filter(cats[process.env.WORST]).sort((u, v) => Math.abs(lum(v.grid) - lum(v.truth)) - Math.abs(lum(u.grid) - lum(u.truth))).slice(0, 12)) {
      console.log('  worst', x.p.map(v => v.toFixed(1)).join(' '), 'n', x.n.map(v => v.toFixed(2)).join(' '), 'h', x.h.toFixed(2), 'grid', f2(lum(x.grid)), 'truth', f2(lum(x.truth)), 'surface', x.surface ? f2(lum(x.surface)) : '-');
    }
  }
  // ------------------------------------------------------------ spots
  const low = samples.filter(x => x.h > 0.2 && x.h < 6);
  const by = (arr, f) => arr.reduce((best, x) => (!best || f(x) < f(best) ? x : best), null);
  const sunL = sunDirection(s.sun);
  const sunlit = (x, y, z) => { ray.origin.set(x, y + 0.05, z); ray.direction.copy(sunL); return !occBVH.raycastFirst(ray, THREE.DoubleSide, 0, 450); };
  const spots = [];
  const add = (label, x) => { if (x) spots.push({ label, ...x }); };
  add('alcove', by(low.filter(x => Math.abs(x.n[1]) < 0.3), x => lum(x.truth)));
  add('overhang', by(low.filter(x => x.n[1] < -0.7), x => lum(x.truth)));
  add('wall-by-bright-ground', by(low.filter(x => Math.abs(x.n[1]) < 0.3 && x.h < 1.5 && (() => {
    const gx = x.p[0] + x.n[0] * 2, gz = x.p[2] + x.n[2] * 2; const g = groundAt(gx, gz); return sunlit(gx, g.y, gz);
  })()), x => -lum(x.truth)));
  add('open-face', by(low.filter(x => Math.abs(x.n[1]) < 0.3 && x.h > 2), x => Math.abs(lum(x.truth) - 1)));
  // The grid's worst misses, by facing, to see what goes wrong where it does.
  for (const [k, f] of Object.entries(cats)) add(`worst-${k}`, by(low.filter(f), x => -Math.abs(lum(x.grid) - lum(x.truth))));
  // Benches: never baked, but they read the grid like everything else.
  const benches = [];
  s.scene.traverse(o => { if (o.userData.bench && !benches.some(b => b.isAncestor?.(o))) benches.push(o); });
  const box = new THREE.Box3();
  benches.slice(0, 8).forEach((o, i) => {
    box.setFromObject(o);
    if (box.isEmpty()) return;
    const ctr = box.getCenter(new THREE.Vector3());
    const p = [ctr.x, box.max.y, ctr.z], n = [0, 1, 0];
    const q = p.map((v, k) => v + n[k] * PROBE_BIAS);
    const tb = truth(q, n);
    spots.push({ label: `bench-${i + 1}${inCover(p[0], p[1], p[2]) ? ' (covered)' : ''}`, p, n, q, grid: grid(p, n), truth: tb || [1, 1, 1], surface: tb || [1, 1, 1], h: p[1] - groundAt(p[0], p[2]).y });
  });

  // ------------------------------------------------------------ pictures
  const out = path.join(ROOT, 'tools', 'bake-previews', name);
  fs.mkdirSync(out, { recursive: true });
  const toByte = v => Math.max(0, Math.min(255, Math.round(v * 160)));
  if (!NUMBERS) {
    const PX = 330, H = [0.5, 1.5, 3], COLS = 4;
    const W = PX * COLS, HH = PX * H.length;
    const img = new Uint8Array(W * HH * 3);
    const S = BAKE_SQUARE;
    const side = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
    for (let py = 0; py < PX; py++) for (let px = 0; px < PX; px++) {
      const x = S.minX + (px + 0.5) / PX * (S.maxX - S.minX), z = S.minZ + (py + 0.5) / PX * (S.maxZ - S.minZ);
      const g = groundAt(x, z);
      ray.origin.set(x, 600, z); ray.direction.set(0, -1, 0);
      const top = occBVH.raycastFirst(ray, THREE.DoubleSide, 0, 2000);
      const shade = top ? Math.max(0.15, Math.abs(top.face.normal.y)) * (0.45 + 0.55 * Math.min(1, Math.max(0, (top.point.y - (g.y || 0)) / 12 + 0.3))) : 0;
      H.forEach((h, row) => {
        const y = (g.y || 0) + h;
        const at = (col, c3) => { const o = ((row * PX + py) * W + col * PX + px) * 3; img[o] = c3[0]; img[o + 1] = c3[1]; img[o + 2] = c3[2]; };
        const sc = Math.round(shade * 255);
        at(0, (top && top.point.y > (g.y || 0) + 0.3) ? [sc, Math.round(sc * 0.85), Math.round(sc * 0.6)] : [sc >> 1, sc >> 1, sc >> 1]);
        const field = n => grid([x - n[0] * PROBE_BIAS, y - n[1] * PROBE_BIAS, z - n[2] * PROBE_BIAS], n);
        at(1, field([0, 1, 0]).map(toByte));
        const m = [0, 0, 0];
        for (const n of side) field(n).forEach((v, c) => { m[c] += v / 4; });
        at(2, m.map(toByte));
        at(3, field([0, -1, 0]).map(toByte));
      });
    }
    fs.writeFileSync(path.join(out, 'slices.png'), encodePNG(img, W, HH));
  }
  for (const sp of NUMBERS ? [] : spots.filter(x => !x.label.startsWith('bench'))) {
    const SPAN = 20, PPM = 4, W = SPAN * 2 * PPM, gy = groundAt(sp.p[0], sp.p[2]).y || sp.p[1];
    const y0 = gy - 2, Hm = 18, HH = Hm * PPM, z0 = sp.q[2];
    const img = new Uint8Array(W * 2 * HH * 3);
    const n = sp.n;
    for (let py = 0; py < HH; py++) for (let px = 0; px < W; px++) {
      const x = sp.q[0] - SPAN + (px + 0.5) / PPM, y = y0 + Hm - (py + 0.5) / PPM;
      const q = [x, y, z0];
      const gv = grid([x - n[0] * PROBE_BIAS, y - n[1] * PROBE_BIAS, z0 - n[2] * PROBE_BIAS], n);
      const tv = truth(q, n);
      const o1 = (py * W * 2 + px) * 3, o2 = (py * W * 2 + W + px) * 3;
      gv.forEach((v, c) => { img[o1 + c] = toByte(v); });
      if (tv) tv.forEach((v, c) => { img[o2 + c] = toByte(v); }); else { img[o2] = 40; img[o2 + 1] = 0; img[o2 + 2] = 60; }
    }
    // The scenery's section in the cut plane, in white on both halves.
    const plot = (x, y, col) => {
      const px = Math.floor((x - (sp.q[0] - SPAN)) * PPM), py = Math.floor((y0 + Hm - y) * PPM);
      if (px < 0 || px >= W || py < 0 || py >= HH) return;
      for (const off of [0, W]) { const o = (py * W * 2 + px + off) * 3; img[o] = col[0]; img[o + 1] = col[1]; img[o + 2] = col[2]; }
    };
    const T = s.occ;
    for (let t = 0; t + 9 <= T.length; t += 9) {
      const v = [[T[t], T[t + 1], T[t + 2]], [T[t + 3], T[t + 4], T[t + 5]], [T[t + 6], T[t + 7], T[t + 8]]];
      const pts = [];
      for (let e = 0; e < 3; e++) {
        const A = v[e], B = v[(e + 1) % 3];
        if ((A[2] - z0) * (B[2] - z0) > 0 || A[2] === B[2]) continue;
        const u = (z0 - A[2]) / (B[2] - A[2]);
        pts.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]);
      }
      if (pts.length < 2) continue;
      const [P0, P1] = pts;
      if (Math.max(P0[0], P1[0]) < sp.q[0] - SPAN || Math.min(P0[0], P1[0]) > sp.q[0] + SPAN) continue;
      const steps = Math.ceil(Math.hypot(P1[0] - P0[0], P1[1] - P0[1]) * PPM * 2) + 1;
      for (let k = 0; k <= steps; k++) plot(P0[0] + (P1[0] - P0[0]) * k / steps, P0[1] + (P1[1] - P0[1]) * k / steps, [255, 255, 255]);
    }
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) plot(sp.p[0] + dx / PPM, sp.p[1] + dy / PPM, [255, 40, 40]);
    fs.writeFileSync(path.join(out, `cut-${sp.label.split(' ')[0]}.png`), encodePNG(...upscale(img, W * 2, HH, 3)));
  }

  // ------------------------------------------------------------ report
  console.log(`\n${name}: ${samples.length} surface points, probes ${man.probes.bytes >> 10} KB (pictures in tools/bake-previews/${name}/)`);
  console.log('  facing   n     mean truth  |grid-truth| mean  p95   over 0.15  |1-truth| mean (today)  worse than today and too bright');
  for (const [k, v] of Object.entries(stats)) console.log(`  ${k.padEnd(6)} ${String(v.n).padStart(5)}   ${f2(v.meanTruth).padStart(9)}   ${f2(v.mean).padStart(15)}  ${f2(v.p95)}   ${String(v.over15).padStart(5)}      ${f2(v.today).padStart(10)}              ${v.leaks}`);
  console.log('  spot                      at (x y z)              facing         grid (rgb)        traced at grid point   traced at surface');
  for (const sp of spots) {
    console.log(`  ${sp.label.padEnd(25)} ${sp.p.map(v => v.toFixed(1)).join(' ').padEnd(22)} ${sp.n.map(v => v.toFixed(2)).join(' ').padEnd(14)} ${rgbStr(sp.grid).padEnd(17)} ${rgbStr(sp.truth).padEnd(22)} ${sp.surface ? rgbStr(sp.surface) : '-'}`);
  }
  summary.push({ name, ...Object.fromEntries(Object.entries(stats).map(([k, v]) => [k, `${f2(v.mean)} (today ${f2(v.today)}), leaks ${v.leaks}`])) });
}
if (summary.length > 1) console.table(summary);
process.exit(0);
