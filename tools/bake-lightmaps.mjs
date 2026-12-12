#!/usr/bin/env node
/**
 * bake-lightmaps.mjs — bake each world's ground lighting into a texture.
 *
 *   node tools/bake-lightmaps.mjs [world ...] [--size 1024] [--threads 8]
 *
 * With no world named, every world is baked. Each world is built headlessly (the verify scripts' DOM shim), split
 * into static scenery and live parts (`src/three/bake/static-set.js`: benches, movers, crew, effects and anything
 * addressable stay live and are left out entirely), and its ground is ray traced on worker threads against the
 * static scenery (three-mesh-bvh): sun visibility (soft shadows), sky visibility (ambient occlusion) and bounced
 * light, per texel of a `size`-square map over the walked square (`BAKE_SQUARE`). See `tools/lib/bake-worker.mjs`.
 *
 * Output, under `public/lightmaps/<world>/`:
 *   ground.png      8-bit RGB: R sun visibility, G sky visibility, B bounce (row 0 is the square's minZ edge)
 *   manifest.json   the square, the size, the sun the shadows were cast from, how many cover boxes were left to the
 *                   cover mask (texels inside one stay neutral), and a fingerprint of the static
 *                   triangles (`verify:bake` fails when the world no longer matches it, and names this command)
 *
 * Nothing here runs in the browser; the game reads the two files (`src/three/bake/runtime.js`).
 */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { Worker } from 'node:worker_threads';
import { fileURLToPath } from 'node:url';
import { bakeScene, BAKE_WORLDS, BAKE_SQUARE, BAKE_VERSION, sunDirection, sunToSky } from './lib/bake-scene.mjs';
import { encodePNG } from './lib/png.mjs';

const THREE = await import('three');
const { MeshBVH } = await import('three-mesh-bvh');

const here = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i >= 0 ? Number(args[i + 1]) : def; };
const SIZE = opt('--size', 1024);
const THREADS = opt('--threads', Math.max(1, os.cpus().length));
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

for (const name of worlds) {
  const t0 = performance.now();
  const s = await bakeScene(name);
  if (!s.sun) { console.error(`${name}: no directional light to bake`); process.exitCode = 1; continue; }
  if (!s.groundTris.length) { console.error(`${name}: no static ground in the square`); process.exitCode = 1; continue; }
  const L = sunDirection(s.sun);
  const radius = s.sun.castShadow ? s.sun.shadow.radius : 1;
  // The sun's softness: a clear sun is half a degree across; a veil or dust (a softer live shadow) spreads it.
  const softDeg = Math.min(3, 0.5 + 0.35 * Math.max(0, radius - 1));
  const S = sunToSky(s.sun, s.hemi);
  const occ = serialize(s.occ);
  const ground = serialize(s.groundTris);
  const params = { N: SIZE, square: BAKE_SQUARE, L: L.toArray(), softDeg, S, sunRays: 12, skyRays: 36, cover: s.cover };
  const rgb = new Uint8Array(SIZE * SIZE * 3);
  const jobs = [];
  for (let w = 0; w < THREADS; w++) {
    jobs.push(new Promise((resolve, reject) => {
      const worker = new Worker(path.join(here, 'lib/bake-worker.mjs'), {
        workerData: { occ, ground, albedo: s.albedo, params, row0: w, step: THREADS }
      });
      worker.once('message', ({ rows, out }) => {
        rows.forEach((j, r) => rgb.set(out.subarray(r * SIZE * 3, (r + 1) * SIZE * 3), j * SIZE * 3));
        worker.terminate();
        resolve();
      });
      worker.once('error', reject);
    }));
  }
  await Promise.all(jobs);

  const dir = path.join(here, '..', 'public', 'lightmaps', name);
  fs.mkdirSync(dir, { recursive: true });
  const png = encodePNG(rgb, SIZE, SIZE);
  fs.writeFileSync(path.join(dir, 'ground.png'), png);
  let sum = [0, 0, 0];
  for (let i = 0; i < rgb.length; i += 3) for (let c = 0; c < 3; c++) sum[c] += rgb[i + c];
  const mean = sum.map(v => +(v / (rgb.length / 3) / 255).toFixed(3));
  const manifest = {
    version: BAKE_VERSION,
    world: name,
    square: BAKE_SQUARE,
    size: SIZE,
    channels: { r: 'sun visibility', g: 'sky visibility', b: 'bounce, share of open sky' },
    sun: { direction: L.toArray().map(v => +v.toFixed(5)), softDeg: +softDeg.toFixed(2), sunToSky: +S.toFixed(3) },
    hash: s.hash,
    groundHash: s.groundHash,
    occluderTriangles: s.occ.length / 9,
    coverBoxes: s.cover.length,
    mean: { sun: mean[0], sky: mean[1], bounce: mean[2] },
    bytes: png.length,
    command: `node tools/bake-lightmaps.mjs ${name}`
  };
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  console.log(`${name}: ${SIZE}x${SIZE}, ${(png.length / 1024).toFixed(0)} KB, ${manifest.occluderTriangles} occluder triangles, ` +
    `mean sun ${mean[0]} sky ${mean[1]} bounce ${mean[2]}, ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}
process.exit(process.exitCode || 0);
