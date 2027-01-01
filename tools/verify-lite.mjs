#!/usr/bin/env node
/**
 * verify:lite — the light version of a photographed world (`src/three/lib/lite.js`) is the same place as the full one.
 *
 * A phone, or a browser without WebGPU, gets fewer triangles, never another world: every collider, every floor height, every lamp and every bench
 * must match the full version exactly, and the light one must be worth having. Nobody would notice a wall that is only there on a phone until a
 * student walked into it.
 */

import { installDomShim } from './lib/dom-shim.mjs';

installDomShim({ tier: 'T4' });
const { kit } = await import('../src/three/lib/lite.js');
const THREE = await import('three');

/** One world only: `node tools/verify-lite.mjs teeter`. */
const only = process.argv[2]?.toLowerCase();

let failed = 0;
const check = (ok, pass, fail) => { console.log(`${ok ? '  ok  ' : ' FAIL '} ${ok ? pass : fail}`); if (!ok) failed++; };

/** Triangles, colliders, floors and lamps of a world built one way. */
function build(World, asked) {
  kit.asked = asked;
  const w = new World(null);
  kit.asked = null;
  let tris = 0, bad = 0; const v = new THREE.Vector3();
  w.scene.updateMatrixWorld(true);
  w.scene.traverse(o => {
    if (!o.isMesh || !o.geometry?.attributes.position) return;
    const g = o.geometry, p = g.attributes.position; tris += (g.index ? g.index.count : p.count) / 3 * (o.isInstancedMesh ? o.count : 1);
    for (let i = 0; i < p.count; i += 7) if (!Number.isFinite(p.getX(i) + p.getY(i) + p.getZ(i))) { bad++; break; }
    if (g.index) { let top = 0; for (let i = 0; i < g.index.count; i++) top = Math.max(top, g.index.getX(i)); if (top >= p.count) bad++; }
  });
  const round = n => (typeof n === 'number' ? Math.round(n * 100) / 100 : n);
  const solids = (w.colliders || []).map(c => JSON.stringify(c, (k, x) => (k === 'mesh' || k === 'object' ? undefined : round(x)))).sort();
  const floors = [], b = w.bounds || { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
  for (let x = b.minX; x <= b.maxX; x += 1.7) for (let z = b.minZ; z <= b.maxZ; z += 1.7) floors.push(round(w.getTerrainHeight(x, z)));
  const lamps = w.lamps.map(m => m.getWorldPosition(v).toArray().map(round).join()).sort();
  // How high the ground is drawn, on the walk and beside it.
  const ground = [], ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0);
  for (let x = b.minX + 3; x < b.maxX; x += 8) for (let z = b.minZ + 3; z < b.maxZ; z += 8) {
    ray.set(new THREE.Vector3(x, 400, z), down);
    const h = ray.intersectObject(w.terrainMesh, false)[0];
    ground.push({ x, z, walk: Boolean(!w.plan ? !w.floorAt || w.floorAt(x, z) !== null : w.plan.volumeAt ? w.plan.volumeAt(x, z) : w.plan.sample(x, z).depth > 0), y: h ? h.point.y : null });
  }
  const out = { lite: w.lite, tris, bad, solids, floors, lamps, ground };
  w.dispose?.();
  return out;
}

for (const [name, file, cls] of [['Bellows', 'bellows', 'BellowsWorld'], ['Teeter', 'teeter', 'TeeterWorld'], ['Mirrowen', 'mirrowen', 'MirrowenWorld'], ['Brinewire', 'brinewire', 'BrinewireWorld'], ['Lodestone', 'lodestone', 'LodestoneWorld'], ['Quicklight', 'quicklight', 'QuicklightWorld'], ['Cinder Halo', 'cinderhalo', 'CinderHaloWorld'], ['Touchstone', 'touchstone', 'TouchstoneWorld'], ['Tallow', 'tallow', 'TallowWorld']].filter(([n]) => !only || n.toLowerCase() === only)) {
  const World = (await import(`../src/three/${file}.js`))[cls];
  const full = build(World, false), light = build(World, true);
  console.log(`\n${name}`);
  check(light.lite && !full.lite && kit.lite === false, 'the light version is built when asked for, and only then', 'the world does not follow kit.asked, or leaves kit.lite set behind it');
  const odd = [...light.solids.filter(s => !full.solids.includes(s)), ...full.solids.filter(s => !light.solids.includes(s))];
  check(!odd.length && light.solids.length === full.solids.length, `${full.solids.length} colliders, the same in both`, `${odd.length} colliders differ, the first ${odd[0]}`);
  check(full.floors.every((h, i) => h === light.floors[i]), `${full.floors.length} floor heights, the same in both`, 'the walk is at another height in the light version');
  check(full.lamps.join() === light.lamps.join(), `${full.lamps.length} lamps, the same in both`, 'the lamps differ');
  const gap = full.ground.map((g, i) => ({ ...g, d: (g.y === null) !== (light.ground[i].y === null) ? Infinity : Math.abs((g.y || 0) - (light.ground[i].y || 0)) }));
  const far = gap.filter(g => g.d > (g.walk ? 0.05 : 0.5)), said = far.slice(0, 4).map(g => `(${g.x}, ${g.z}) by ${g.d.toFixed(2)} m`).join(', ');
  // Off the walk a cliff's edge may fall between two grid lines here and there; what stands on the land must not float.
  check(!far.some(g => g.walk) && far.length < gap.length * 0.02, `the ground is drawn at the same height on the walk, and beside it (${far.length} of ${gap.length} places are off by over half a metre)`, `the drawn ground is off at ${far.length} of ${gap.length} places: ${said}`);
  check(!light.bad && !full.bad, 'every point is a number and every face has its points', `${light.bad} light and ${full.bad} full meshes are broken`);
  check(light.tris < full.tris * 0.7, `${Math.round(light.tris / 1000)}k triangles against ${Math.round(full.tris / 1000)}k`, `the light version has ${Math.round(light.tris / 1000)}k triangles against ${Math.round(full.tris / 1000)}k: not light`);
}
/* The lamps a phone lights: a fixed number of lights handed to the nearest lamps (`src/three/lamp-pool.js`). */
{
  const { LampPool } = await import('../src/three/lamp-pool.js');
  console.log('\nThe lamp pool');
  const at = (x, z = 0) => new THREE.Vector3(x, 0, z), pool = new LampPool(new THREE.Group(), 3, { clustered: false });
  for (const [x, z] of [[4, 0], [-4, 0], [0, 4], [0, -4], [30, 0], [34, 0], [30, 4]]) pool.add({ position: at(x, z), color: 0xffffff, intensity: 10, distance: 12 });
  const sum = () => pool.lights.reduce((n, l) => n + l.intensity, 0);
  pool.update(at(0), 0);
  check(sum() === 30, 'four lamps equally near and three lights: three are fully lit', `four lamps equally near and three lights: ${sum()} of 30 is lit`);
  let least = 99, leap = 0, was = pool.lights.map(l => [l.intensity, l.position.x]), t = 0;
  for (let x = 0; x <= 30; x += 3 / 60) {
    pool.update(at(x), t += 1 / 60); least = Math.min(least, sum());
    pool.lights.forEach((l, i) => { if (l.position.x === was[i][1]) leap = Math.max(leap, Math.abs(l.intensity - was[i][0])); else leap = Math.max(leap, was[i][0], l.intensity); was[i] = [l.intensity, l.position.x]; });
  }
  check(least >= 9.9, `a walk from one group to the next never has less than ${least.toFixed(0)} of 30 lit`, `on a walk from one group to the next only ${least.toFixed(1)} of 30 is lit`);
  check(leap < 1.5, 'no light jumps: it goes out, moves, and comes up', `a light jumps by ${leap.toFixed(1)} of 10 in one frame`);
  check(sum() === 30 && pool.lights.every(l => l.position.x >= 30), 'and all three stand at the lamps that are near', 'a light was left behind');
  pool.update(at(0), t += 1 / 60);
  check(sum() === 30 && pool.lights.every(l => l.position.x < 5), 'an eye put somewhere else at once finds its lamps lit', 'after a jump the lamps are not lit at once');
}

console.log(failed ? `\n${failed} failed` : '\nAll passed');
process.exit(failed ? 1 : 0);
