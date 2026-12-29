#!/usr/bin/env node
/**
 * bake-lightmaps.mjs — bake each world's ground lighting into a texture.
 *
 *   node tools/bake-lightmaps.mjs [world ...] [--size 1024] [--threads 8] [--only ground|probes]
 *
 * With no world named, every world is baked. Each world is built headlessly (the verify scripts' DOM shim), split
 * into static scenery and live parts (`src/three/bake/static-set.js`: benches, movers, crew, effects and anything
 * addressable stay live and are left out entirely), and its ground is ray traced on worker threads against the
 * static scenery (three-mesh-bvh): sun visibility (soft shadows), sky visibility (ambient occlusion) and bounced
 * light, per texel of a `size`-square map over the walked square (`BAKE_SQUARE`). See `tools/lib/bake-worker.mjs`.
 *
 * Output, under `public/lightmaps/<world>/`:
 *   ground.webp     8-bit RGB, lossless: R sun visibility, G sky visibility, B bounce (row 0 is the square's minZ edge)
 *   probes.webp     the Learn worlds only (`PROBE_WORLDS`): the scenery's light probes, an RGB atlas of ratios
 *                   (layout in `src/three/bake/probes.js`, rays in `tools/lib/probe-worker.mjs`)
 *   manifest.json   the square, the size, the sun the shadows were cast from, how many cover boxes were left to the
 *                   cover mask (texels inside one stay neutral), and a fingerprint of the static
 *                   triangles (`verify:bake` fails when the world no longer matches it, and names this command);
 *                   `probes` describes probes.webp (its ground-height range, how many probes were filled, its bytes)
 *
 * `--only probes` re-bakes the probes and keeps ground.webp (the scenery must be unchanged since the ground's bake).
 *
 * Nothing here runs in the browser; the game reads the two files (`src/three/bake/runtime.js`).
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { bakeScene, BAKE_WORLDS, BAKE_VERSION, sunDirection, sunToSky } from './lib/bake-scene.mjs';
import { encodeWebP } from './lib/webp.mjs';
import {
  PROBE_WORLDS, PROBE_TILT_CAP, PROBE_N, PROBE_LAYERS, PROBE_BIAS, ATLAS_W, ATLAS_H, LUM, encodeRatio, atlasIndex, layerHeight, PROBE_VERSION
} from '../src/three/bake/probes.js';

const THREE = await import('three');
const { MeshBVH } = await import('three-mesh-bvh');

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? Number(args[i + 1]) : def; };
// With no world named every world is baked over, so an option it does not know stops it.
const odd = args.find(a => a.startsWith('-') && !['--size', '--threads', '--only', '--rays'].includes(a));
if (odd) { console.error(`unknown option "${odd}"\nnode tools/bake-lightmaps.mjs [world ...] [--size 1024] [--threads 8] [--only ground|probes] [--rays 192]`); process.exit(2); }
const SIZE = opt('--size', 1024);
const THREADS = opt('--threads', Math.max(1, os.cpus().length));
const ONLY = (() => { const i = args.indexOf('--only'); return i >= 0 ? args[i + 1] : null; })();
if (ONLY && ONLY !== 'ground' && ONLY !== 'probes') { console.error('--only takes ground or probes'); process.exit(2); }
const PROBE_RAYS = opt('--rays', 192);
const flagged = new Set();
args.forEach((a, i) => { if (a.startsWith('--')) { flagged.add(i); flagged.add(i + 1); } });
const pick = args.filter((a, i) => !flagged.has(i));
for (const w of pick) if (!BAKE_WORLDS[w]) { console.error(`unknown world "${w}" (${Object.keys(BAKE_WORLDS).join(', ')})`); process.exit(2); }
const worlds = pick.length ? pick : Object.keys(BAKE_WORLDS);

function serialize(tris) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(tris, 3));
  const bvh = new MeshBVH(g, { maxLeafSize: 6 });
  return { pos: tris, bvh: MeshBVH.serialize(bvh, { cloneBuffers: false }) };
}

function runWorkers(script, data, onMessage) {
  const jobs = [];
  for (let w = 0; w < THREADS; w++) {
    jobs.push(new Promise((resolve, reject) => {
      const worker = new Worker(path.join(here, script), { workerData: { ...data, row0: w, step: THREADS } });
      worker.once('message', m => { onMessage(m); worker.terminate(); resolve(); });
      worker.once('error', reject);
    }));
  }
  return Promise.all(jobs);
}

for (const name of worlds) {
  const t0 = performance.now();
  const s = await bakeScene(name);
  if (!s.sun) { console.error(`${name}: no directional light to bake`); process.exitCode = 1; continue; }
  if (!s.groundTris.length) { console.error(`${name}: no static ground in the square`); process.exitCode = 1; continue; }
  const dir = path.join(here, '..', 'public', 'lightmaps', name);
  fs.mkdirSync(dir, { recursive: true });
  const manPath = path.join(dir, 'manifest.json');
  let manifest;
  if (ONLY !== 'probes') manifest = await bakeGround(name, s, dir, t0);
  else {
    if (!fs.existsSync(manPath)) { console.error(`${name}: no ground bake to keep: run without --only`); process.exitCode = 1; continue; }
    manifest = JSON.parse(fs.readFileSync(manPath, 'utf8'));
    if (manifest.hash !== s.hash) { console.error(`${name}: scenery changed since the ground's bake: run without --only`); process.exitCode = 1; continue; }
  }
  if (ONLY !== 'ground' && PROBE_WORLDS.includes(name)) manifest.probes = await bakeProbes(name, s, dir);
  else if (ONLY !== 'ground') delete manifest.probes;
  fs.writeFileSync(manPath, JSON.stringify(manifest, null, 2) + '\n');
}
process.exit(process.exitCode || 0);

async function bakeGround(name, s, dir, t0) {
  const L = sunDirection(s.sun);
  const radius = s.sun.castShadow ? s.sun.shadow.radius : 1;
  // The sun's softness: a clear sun is half a degree across; a veil or dust (a softer live shadow) spreads it.
  const softDeg = Math.min(3, 0.5 + 0.35 * Math.max(0, radius - 1));
  const S = sunToSky(s.sun, s.hemi);
  const occ = serialize(s.occ);
  const ground = serialize(s.groundTris);
  const params = { N: SIZE, square: s.square, L: L.toArray(), softDeg, S, sunRays: 12, skyRays: 36, cover: s.cover };
  const rgb = new Uint8Array(SIZE * SIZE * 3);
  await runWorkers('lib/bake-worker.mjs', { occ, ground, albedo: s.albedo, params }, ({ rows, out }) => {
    rows.forEach((j, r) => rgb.set(out.subarray(r * SIZE * 3, (r + 1) * SIZE * 3), j * SIZE * 3));
  });

  const picture = encodeWebP(rgb, SIZE, SIZE);
  fs.writeFileSync(path.join(dir, 'ground.webp'), picture);
  let sum = [0, 0, 0];
  for (let i = 0; i < rgb.length; i += 3) for (let c = 0; c < 3; c++) sum[c] += rgb[i + c];
  const mean = sum.map(v => +(v / (rgb.length / 3) / 255).toFixed(3));
  const manifest = {
    version: BAKE_VERSION,
    world: name,
    square: s.square,
    size: SIZE,
    channels: { r: 'sun visibility', g: 'sky visibility', b: 'bounce, share of open sky' },
    sun: { direction: L.toArray().map(v => +v.toFixed(5)), softDeg: +softDeg.toFixed(2), sunToSky: +S.toFixed(3) },
    hash: s.hash,
    groundHash: s.groundHash,
    occluderTriangles: s.occ.length / 9,
    coverBoxes: s.cover.length,
    mean: { sun: mean[0], sky: mean[1], bounce: mean[2] },
    bytes: picture.length,
    command: `node tools/bake-lightmaps.mjs ${name}`
  };
  console.log(`${name}: ${SIZE}x${SIZE}, ${(picture.length / 1024).toFixed(0)} KB, ${manifest.occluderTriangles} occluder triangles, ` +
    `mean sun ${mean[0]} sky ${mean[1]} bounce ${mean[2]}, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  return manifest;
}

/**
 * The scenery's probe grid (`src/three/bake/probes.js`): traced on worker threads (`lib/probe-worker.mjs`), then the
 * probes that could not be traced (inside a cover box or inside solid geometry) filled from their traced neighbours,
 * so a wall's outside face never reads the dark inside of a building, and written as an RGB atlas.
 */
async function bakeProbes(name, s, dir) {
  const t0 = performance.now();
  const N = PROBE_N, K = PROBE_LAYERS;
  const occ = serialize(s.occ);
  const ground = serialize(s.groundTris);
  const params = { square: s.square, L: sunDirection(s.sun).toArray(), S: sunToSky(s.sun, s.hemi), rays: PROBE_RAYS, cover: s.cover };
  const ratio = new Float32Array(N * N * K * 18);
  const state = new Uint8Array(N * N * K);
  const height = new Float32Array(N * N);
  let lifted = 0;
  const liftMask = new Uint8Array(N * N * K);
  await runWorkers('lib/probe-worker.mjs', { occ, ground, albedoRgb: s.albedoRgb, groundAlbedo: s.groundAlbedo, params }, m => {
    lifted += m.lifted;
    const per = N * K;
    m.rows.forEach((j, r) => {
      liftMask.set(m.liftMask.subarray(r * per, (r + 1) * per), j * per);
      ratio.set(m.out.subarray(r * per * 18, (r + 1) * per * 18), j * per * 18);
      state.set(m.state.subarray(r * per, (r + 1) * per), j * per);
      height.set(m.heights.subarray(r * N, (r + 1) * N), j * N);
    });
  });
  const P = (i, j, k) => (j * N + i) * K + k;

  // Columns with no ground under them take their neighbours' height.
  fillGrid(height, i => !Number.isNaN(height[i]), 1, (i, f) => {
    const x = i % N, z = (i / N) | 0;
    return [[x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]].filter(([a, b]) => a >= 0 && a < N && b >= 0 && b < N).map(([a, b]) => b * N + a).filter(f);
  }, 0);

  // Untraced probes: the mean of their traced (or already filled) neighbours, pass by pass; any left over are neutral.
  // Shut-in air (a hollow tank, a closed room) keeps its own traced light, except its outer rind: a probe there is
  // within one cell of the open air, so a wall's OUTSIDE face would read it, and it takes the outside's value. A
  // tank or a wall's cavity is all rind; a big closed room keeps its dark middle.
  const near = p => {
    const k = p % K, c = (p / K) | 0, i = c % N, j = (c / N) | 0;
    const out = [];
    if (i > 0) out.push(P(i - 1, j, k)); if (i < N - 1) out.push(P(i + 1, j, k));
    if (j > 0) out.push(P(i, j - 1, k)); if (j < N - 1) out.push(P(i, j + 1, k));
    if (k > 0) out.push(P(i, j, k - 1)); if (k < K - 1) out.push(P(i, j, k + 1));
    return out;
  };
  const counts = { traced: 0, solid: 0, cover: 0, shutIn: 0, shutInRind: 0, neutral: 0, facesBeyondSheets: lifted };
  for (let p = 0; p < state.length; p++) counts[['traced', 'solid', 'cover', 'shutIn'][state[p]]]++;
  const keep = new Map();
  for (let p = 0; p < state.length; p++) {
    if (state[p] !== 3) continue;
    if (near(p).some(q => state[q] === 0)) counts.shutInRind++;
    else keep.set(p, ratio.slice(p * 18, p * 18 + 18));
  }
  // A facing traced from beyond a surface (probe-worker.mjs) is that probe's own measurement: no fill replaces it.
  const liftedFaces = new Map();
  for (let p = 0; p < liftMask.length; p++) if (liftMask[p] && state[p] !== 0) liftedFaces.set(p, ratio.slice(p * 18, p * 18 + 18));
  counts.neutral = fillGrid(ratio, p => state[p] === 0, 18, (p, f) => near(p).filter(f), 1);
  for (const [p, v] of keep) ratio.set(v, p * 18);
  // Then each untraced probe's ratio for facing d is taken from the nearest open probe in direction d: a surface
  // facing d stands on that side of it (its air is there), so the underside of a slab reads the air below the slab,
  // never the sunlit top above it, and a hall's outside wall reads the outside. The mean above stays where no open
  // probe lies within reach.
  const open = q => state[q] === 0 || keep.has(q);
  // Steps in (i, k, j) = (x, layer, z), in the facings' order +X -X +Y -Y +Z -Z.
  const STEP = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (let p = 0; p < state.length; p++) {
    if (open(p)) continue;
    const k = p % K, c = (p / K) | 0, i = c % N, j = (c / N) | 0;
    for (let a = 0; a < 6; a++) {
      const [di, dk, dj] = STEP[a];
      for (let st = 1; st <= 8; st++) {
        const ii = i + di * st, kk = k + dk * st, jj = j + dj * st;
        if (ii < 0 || ii >= N || jj < 0 || jj >= N || kk < 0 || kk >= K) break;
        const q = P(ii, jj, kk);
        if (!open(q)) continue;
        ratio.copyWithin(p * 18 + a * 3, q * 18 + a * 3, q * 18 + a * 3 + 3);
        break;
      }
    }
  }
  for (const [p, v] of liftedFaces) for (let a = 0; a < 6; a++) if (liftMask[p] & (1 << a)) ratio.set(v.subarray(a * 3, a * 3 + 3), p * 18 + a * 3);

  let hMin = Infinity, hMax = -Infinity;
  for (const h of height) { hMin = Math.min(hMin, h); hMax = Math.max(hMax, h); }
  if (hMax - hMin < 0.01) hMax = hMin + 0.01;
  const rgb = new Uint8Array(ATLAS_W * ATLAS_H * 3);
  const lum = (a, o) => LUM[0] * a[o] + LUM[1] * a[o + 1] + LUM[2] * a[o + 2];
  let sum = 0, min = Infinity, n = 0;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    rgb[atlasIndex(0, K, i, j)] = Math.round((height[j * N + i] - hMin) / (hMax - hMin) * 255);
    for (let k = 0; k < K; k++) {
      const o = P(i, j, k) * 18;
      const Ls = [0, 1, 2, 3, 4, 5].map(a => lum(ratio, o + a * 3));
      // One tint a probe: the colour of what reaches it from the sides and from below (the sky above has none of
      // its own: the live sky colour carries it), scaled to luminance 1. Applied by how far a surface faces away
      // from straight up (`probes.js`).
      const t = [0, 1, 2].map(c => [0, 1, 3, 4, 5].reduce((q, a) => q + ratio[o + a * 3 + c], 0));
      const tl = Math.max(1e-4, LUM[0] * t[0] + LUM[1] * t[1] + LUM[2] * t[2]);
      const tr = Math.min(1.5, Math.max(0.5, t[0] / tl)), tb = Math.min(1.5, Math.max(0.5, t[2] / tl));
      const put = (col, vals) => { const at = atlasIndex(col, k, i, j); vals.forEach((v, c) => { rgb[at + c] = v; }); };
      put(0, [encodeRatio(Ls[0]), encodeRatio(Ls[1]), encodeRatio(Ls[2])]);
      put(1, [encodeRatio(Ls[3]), encodeRatio(Ls[4]), encodeRatio(Ls[5])]);
      put(2, [encodeRatio(tr), encodeRatio(tb), 128]);
      for (const v of Ls) { sum += v; min = Math.min(min, v); n++; }
    }
  }
  const picture = encodeWebP(rgb, ATLAS_W, ATLAS_H);
  fs.writeFileSync(path.join(dir, 'probes.webp'), picture);
  const info = {
    version: PROBE_VERSION,
    file: 'probes.webp',
    n: N, layers: K, cell: +((s.square.maxX - s.square.minX) / N).toFixed(6), bias: PROBE_BIAS,
    layerHeights: Array.from({ length: K }, (_, k) => +layerHeight(k).toFixed(3)),
    hMin: +hMin.toFixed(3), hMax: +hMax.toFixed(3),
    ...(PROBE_TILT_CAP[name] != null ? { tiltCap: PROBE_TILT_CAP[name] } : {}),
    rays: PROBE_RAYS,
    hash: s.hash,
    probes: counts,
    mean: +(sum / n).toFixed(3), min: +min.toFixed(3),
    bytes: picture.length
  };
  console.log(`${name}: probes ${N}x${N}x${K}, ${(picture.length / 1024).toFixed(0)} KB, traced ${counts.traced}, inside geometry ${counts.solid}, ` +
    `in cover ${counts.cover}, shut in ${counts.shutIn} (rind ${counts.shutInRind}), faces traced beyond a sheet ${lifted}, left neutral ${counts.neutral}, mean ratio ${info.mean} (min ${info.min}), ${((performance.now() - t0) / 1000).toFixed(1)} s`);
  return info;
}

/**
 * Fill the entries `ok` rejects with the mean of their accepted neighbours, pass by pass (each pass sees only what
 * earlier passes accepted, so a fill spreads evenly inward). `stride` values an entry. Entries never reached get
 * `fallback`. Returns how many those were.
 */
function fillGrid(arr, ok, stride, neighbours, fallback) {
  const n = arr.length / stride;
  const good = new Uint8Array(n);
  let todo = [];
  for (let i = 0; i < n; i++) { if (ok(i)) good[i] = 1; else todo.push(i); }
  for (let pass = 0; pass < 400 && todo.length; pass++) {
    const done = [], rest = [];
    for (const i of todo) {
      const nb = neighbours(i, q => good[q] === 1);
      if (!nb.length) { rest.push(i); continue; }
      for (let c = 0; c < stride; c++) arr[i * stride + c] = nb.reduce((a, q) => a + arr[q * stride + c], 0) / nb.length;
      done.push(i);
    }
    if (!done.length) break;
    for (const i of done) good[i] = 1;
    todo = rest;
  }
  for (const i of todo) for (let c = 0; c < stride; c++) arr[i * stride + c] = fallback;
  return todo.length;
}
