#!/usr/bin/env node
/**
 * verify-bake.mjs — every world's baked lighting still matches the world.
 *
 * For each world in `tools/lib/bake-scene.mjs`, builds it headlessly and fingerprints its static scenery exactly as
 * `tools/bake-lightmaps.mjs` did (`src/three/bake/static-set.js`), then checks `public/lightmaps/<world>/`:
 *   - the manifest exists, is this bake version, and its fingerprints match the scenery and the ground (a moved
 *     wall, a new rock or a reshaped terrain fails here, naming the command that re-bakes the world);
 *   - ground.png decodes at the manifest's size and is no bigger than 2 MB;
 *   - each Learn world (`PROBE_WORLDS`) has its probe grid: probes.png of this probe version and layout, baked from
 *     the same static scenery (its fingerprint is the scenery's, so a bench never changes it either), decoding at
 *     the atlas size, no bigger than 2 MB, every ratio at least the floor and the ground heights in range; a world
 *     without a grid holds no stale probes.png; and the grid reads exactly 1 outside the square and above its top.
 * And it proves the fingerprint means what it should, on the first world checked:
 *   - a bench (anything under `userData.bench`) can be added or moved without changing it: benches are never baked;
 *   - moving one piece of static scenery by 10 cm does change it.
 *
 *   node tools/verify-bake.mjs [world ...]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bakeScene, BAKE_WORLDS, BAKE_VERSION, BAKE_SQUARE, OCCLUDER_MARGIN } from './lib/bake-scene.mjs';
import { decodePNG } from './lib/png.mjs';

const THREE = await import('three');
const { staticMeshes, worldTriangles, triangleHash } = await import('../src/three/bake/static-set.js');
const {
  PROBE_WORLDS, PROBE_TILT_CAP, PROBE_VERSION, PROBE_N, PROBE_LAYERS, PROBE_TOP, PROBE_TOP_FADE, ATLAS_W, ATLAS_H, atlasIndex, encodeRatio, sampleProbes
} = await import('../src/three/bake/probes.js');
const { RATIO_FLOOR } = await import('./lib/probe-trace.mjs');

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MAX_BYTES = 2 * 1024 * 1024;
const pick = process.argv.slice(2).filter(a => !a.startsWith('-'));
const worlds = pick.length ? pick : Object.keys(BAKE_WORLDS);
const failures = [];
const fail = m => failures.push(m);
const rows = [];
let probed = false;

const hashOf = scene => {
  scene.updateMatrixWorld(true);
  return triangleHash(worldTriangles(staticMeshes(scene), { square: BAKE_SQUARE, margin: OCCLUDER_MARGIN }));
};

for (const name of worlds) {
  const dir = path.join(ROOT, 'public', 'lightmaps', name);
  const redo = `node tools/bake-lightmaps.mjs ${name}`;
  let s;
  try { s = await bakeScene(name); } catch (e) { fail(`${name}: could not build (${String(e.message || e).split('\n')[0]})`); continue; }
  const manPath = path.join(dir, 'manifest.json');
  if (!fs.existsSync(manPath)) { fail(`${name}: not baked: run ${redo}`); continue; }
  const man = JSON.parse(fs.readFileSync(manPath, 'utf8'));
  if (man.version !== BAKE_VERSION) fail(`${name}: baked by bake version ${man.version}, now ${BAKE_VERSION}: run ${redo}`);
  if (JSON.stringify(man.square) !== JSON.stringify(s.square)) fail(`${name}: baked over another square: run ${redo}`);
  if (man.hash !== s.hash) fail(`${name}: static scenery changed since the bake (${man.hash} -> ${s.hash}): run ${redo}`);
  if (man.groundHash !== s.groundHash) fail(`${name}: ground changed since the bake: run ${redo}`);
  const pngPath = path.join(dir, 'ground.png');
  if (!fs.existsSync(pngPath)) { fail(`${name}: ground.png missing: run ${redo}`); continue; }
  const bytes = fs.statSync(pngPath).size;
  if (bytes > MAX_BYTES) fail(`${name}: ground.png is ${(bytes / 1048576).toFixed(2)} MB, over 2 MB`);
  try {
    const { w, h } = decodePNG(fs.readFileSync(pngPath));
    if (w !== man.size || h !== man.size) fail(`${name}: ground.png is ${w}x${h}, manifest says ${man.size}`);
  } catch (e) { fail(`${name}: ground.png does not decode (${e.message})`); }
  rows.push(`${name.padEnd(12)} ${String(Math.round(bytes / 1024)).padStart(5)} KB  ${String(man.occluderTriangles).padStart(8)} occluder triangles` +
    (man.probes ? `  probes ${String(Math.round(man.probes.bytes / 1024)).padStart(4)} KB` : ''));
  checkProbes(name, dir, man, s, redo);

  if (!probed) {
    probed = true;
    const scene = s.scene;
    const before = hashOf(scene);
    // A bench brought in and moved about: no change.
    const src = s.meshes.find(m => m.geometry.attributes.position.count > 24) || s.meshes[0];
    const bench = new THREE.Group();
    bench.userData.bench = true;
    const body = new THREE.Mesh(src.geometry, src.material);
    bench.add(body);
    bench.position.set(3, 0, 3);
    scene.add(bench);
    const withBench = hashOf(scene);
    bench.position.x += 4;
    const moved = hashOf(scene);
    scene.remove(bench);
    if (withBench !== before || moved !== before) fail(`${name}: adding or moving a bench changed the bake fingerprint: benches must never be baked`);
    // One piece of scenery moved 10 cm: a change.
    src.position.x += 0.1;
    const shifted = hashOf(scene);
    src.position.x -= 0.1;
    if (shifted === before) fail(`${name}: moving static scenery did not change the bake fingerprint`);
  }
}

for (const w of PROBE_WORLDS) if (!BAKE_WORLDS[w]) fail(`PROBE_WORLDS names ${w}, which tools/lib/bake-scene.mjs does not build`);

/** The probe grid of `name` (bake/probes.js), or that there is none when the world has no grid. */
function checkProbes(name, dir, man, s, redo) {
  const pngPath = path.join(dir, 'probes.png');
  if (!PROBE_WORLDS.includes(name)) {
    if (man.probes || fs.existsSync(pngPath)) fail(`${name}: has a probe grid but is not in PROBE_WORLDS (archive probes.png and drop it from the manifest)`);
    return;
  }
  const P = man.probes;
  if (!P) { fail(`${name}: no probe grid: run ${redo}`); return; }
  if (P.version !== PROBE_VERSION) fail(`${name}: probes baked by probe version ${P.version}, now ${PROBE_VERSION}: run ${redo}`);
  if (P.n !== PROBE_N || P.layers !== PROBE_LAYERS) fail(`${name}: probe grid is ${P.n}x${P.n}x${P.layers}, the game reads ${PROBE_N}x${PROBE_N}x${PROBE_LAYERS}: run ${redo}`);
  // The grid is traced against the same static set the fingerprint covers, so benches (never static) cannot change it.
  if (P.hash !== s.hash) fail(`${name}: static scenery changed since the probes' bake: run ${redo}`);
  if (!fs.existsSync(pngPath)) { fail(`${name}: probes.png missing: run ${redo}`); return; }
  const bytes = fs.statSync(pngPath).size;
  if (bytes > MAX_BYTES) fail(`${name}: probes.png is ${(bytes / 1048576).toFixed(2)} MB, over 2 MB`);
  let img;
  try { img = decodePNG(fs.readFileSync(pngPath)); } catch (e) { fail(`${name}: probes.png does not decode (${e.message})`); return; }
  if (img.w !== ATLAS_W || img.h !== ATLAS_H) { fail(`${name}: probes.png is ${img.w}x${img.h}, the layout is ${ATLAS_W}x${ATLAS_H}`); return; }
  const floor = encodeRatio(RATIO_FLOOR) - 1;
  let low = 0;
  for (let k = 0; k < PROBE_LAYERS; k++) for (let j = 0; j < PROBE_N; j++) for (let i = 0; i < PROBE_N; i++) {
    for (const col of [0, 1]) for (let c = 0; c < 3; c++) if (img.rgb[atlasIndex(col, k, i, j) + c] < floor) low++;
  }
  if (low) fail(`${name}: ${low} probe ratios under the floor ${RATIO_FLOOR}: a black patch (run ${redo})`);
  if ((P.tiltCap ?? null) !== (PROBE_TILT_CAP[name] ?? null)) fail(`${name}: the manifest's tilt cap (${P.tiltCap}) is not PROBE_TILT_CAP's (${PROBE_TILT_CAP[name]}): run ${redo}`);
  if (!(P.hMax > P.hMin)) fail(`${name}: probe ground heights ${P.hMin}..${P.hMax} are not a range`);
  // Neutral where the grid does not reach: outside the square, and above its top (`probeFade`).
  const one = v => v.every(x => Math.abs(x - 1) < 1e-9);
  if (!one(sampleProbes(img.rgb, P, [s.square.maxX + 5, 0, (s.square.minZ + s.square.maxZ) / 2], [1, 0, 0], s.square))) fail(`${name}: the probe grid is not 1 outside the square`);
  if (!one(sampleProbes(img.rgb, P, [(s.square.minX + s.square.maxX) / 2, P.hMax + PROBE_TOP + PROBE_TOP_FADE + 2, (s.square.minZ + s.square.maxZ) / 2], [0, 1, 0], s.square))) fail(`${name}: the probe grid is not 1 above its top`);
}

if (failures.length) {
  console.error(`verify:bake FAILED (${failures.length})`);
  for (const f of failures) console.error('  ' + f);
  process.exit(1);
}
console.log(rows.join('\n'));
console.log(`verify:bake OK: ${worlds.length} worlds match their bake (${worlds.filter(w => PROBE_WORLDS.includes(w)).length} with a probe grid); benches never change it; scenery does`);
process.exit(0);
