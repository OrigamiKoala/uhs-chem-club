#!/usr/bin/env node
/**
 * verify-bake.mjs — every world's baked lighting still matches the world.
 *
 * For each world in `tools/lib/bake-scene.mjs`, builds it headlessly and fingerprints its static scenery exactly as
 * `tools/bake-lightmaps.mjs` did (`src/three/bake/static-set.js`), then checks `public/lightmaps/<world>/`:
 *   - the manifest exists, is this bake version, and its fingerprints match the scenery and the ground (a moved
 *     wall, a new rock or a reshaped terrain fails here, naming the command that re-bakes the world);
 *   - ground.png decodes at the manifest's size and is no bigger than 2 MB.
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
  rows.push(`${name.padEnd(12)} ${String(Math.round(bytes / 1024)).padStart(5)} KB  ${String(man.occluderTriangles).padStart(8)} occluder triangles`);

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

if (failures.length) {
  console.error(`verify:bake FAILED (${failures.length})`);
  for (const f of failures) console.error('  ' + f);
  process.exit(1);
}
console.log(rows.join('\n'));
console.log(`verify:bake OK: ${worlds.length} worlds match their bake; benches never change it; scenery does`);
process.exit(0);
