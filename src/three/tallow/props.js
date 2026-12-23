/**
 * tallow/props.js — what forty years of people left lying about the works: drums, crates, tyres, a compressor, racks, sacks.
 *
 * All are scans of real ones (CC0; `tools/scans/prep_tallow_props.mjs`, public/textures/tallow/LICENSE.md). Sixteen of them share one
 * picture, so the yard's clutter is one material and bakes into the same merged ground patches as the rest of the plant. The shapes come
 * with the sky and the ground, before the world is built (`preparePieces`, from pictures.js `prepare`); in the Node checks, or if they do
 * not come, a box of the piece's true size stands in, so the walk's colliders and the overlap checks are the same either way.
 *
 * WHERE THEY STAND. Against walls and in corners, never on a bench's ground, a crew member's round or the guide's way in. What stands above
 * the shin is collided; the rest is stepped over.
 */

import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import MAN from '../world-data/tallow-props.json' with { type: 'json' };

let bin = null;

/** Fetch the shapes. Resolves either way. */
export function preparePieces(url) {
  return fetch(url).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => { bin = b; }).catch(() => {});
}

/** One piece's geometry, standing on y = 0 with its middle over the origin, in metres. */
export function pieceGeometry(name) {
  const p = MAN[name];
  if (!bin) {
    const g = new THREE.BoxGeometry(...p.size);
    g.translate(0, p.size[1] / 2, 0);
    return g;
  }
  const g = new THREE.BufferGeometry();
  const q = new Int16Array(bin, p.p, p.v * 4), n = new Int8Array(bin, p.n, p.v * 4), u = new Uint16Array(bin, p.u, p.v * 2);
  const P = new Float32Array(p.v * 3), N = new Float32Array(p.v * 3), T = new Float32Array(p.v * 2), k = p.span / 32767;
  for (let i = 0; i < p.v; i++) {
    for (let c = 0; c < 3; c++) { P[i * 3 + c] = q[i * 4 + c] * k; N[i * 3 + c] = n[i * 4 + c] / 127; }
    T[i * 2] = u[i * 2] / 65535; T[i * 2 + 1] = u[i * 2 + 1] / 65535;
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(T, 2));
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin.slice(p.i, p.i + p.t * 6)), 1));
  return g;
}
export const pieceSize = name => MAN[name].size;

/** Where each stands: [piece, x, z, turn, { y: height over the floor, scale, low: stepped over, not collided }], in the world. */
export const CLUTTER = [
  // The south walls, seen from the spawn.
  ['drum', -18.4, 18.35, 0.4], ['drum', -17.7, 18.3, 2.1], ['drum', -18.0, 18.98, 4.0], ['cabinet', -12.2, 18.0, 0], ['crate', -8.6, 18.4, 1.5],
  ['crate', -8.55, 18.4, 1.62, { y: 0.465 }], ['can', -16.8, 18.15, 0.5, { low: true }], ['bin', -6.6, 18.2, 0.3],
  ['compressor', 13.6, 12.9, 1.45], ['drum', 18.6, 12.35, 1.0], ['drum', 19.3, 12.4, 3.0], ['can', 12.2, 12.3, 2.0, { low: true }],
  ['crate', 22.3, 12.5, 1.6], ['tyre', 23.7, 12.35, 0, { flat: true }], ['tyre', 23.72, 12.33, 0, { flat: true, y: 0.165 }],
  // The control house and the tower base house.
  ['cabinet', 40.4, -9.95, 0], ['bin', 38.6, -9.8, 1.2], ['drum', 33.6, -43.9, 0.2], ['drum', 34.3, -43.95, 1.7], ['can', 35.1, -43.95, 0.3, { low: true }],
  // By the hauler, where it was worked on.
  ['tyre', -38.6, 0.4, 0, { flat: true }], ['tyre', -38.55, 0.36, 1, { flat: true, y: 0.165 }], ['tyre', -38.6, 0.42, 2, { flat: true, y: 0.33 }],
  ['rim', -38.0, 1.5, 0.4, { flat: true, low: true }], ['can', -38.9, -0.7, 1.1, { low: true }], ['drum', -39.4, -2.0, 0.7], ['chest', -37.6, -0.6, 0.6],
  // The road to the pad, and the head of the stair.
  ['barrier', 23.6, 39.4, 1.45], ['barrier', 23.8, 41.3, 1.62], ['barrier', 24.0, 43.2, 1.5], ['barrier', -8.4, -21.8, 0.1], ['barrier', 0.6, -21.7, -0.08],
  // Evaporator hall.
  ['drum', 24.8, -2.95, 0.3], ['drum', 24.05, -2.95, 2.2], ['drum', 24.75, -2.2, 4.4], ['cart', 21.2, -3.0, 0.03], ['truck', 22.9, 10.8, 3.3], ['chest', 12.6, 11.1, 3.1],
  // Head house, bagging shed.
  ['rack', -9.6, 16.85, Math.PI], ['drum', -13.72, 16.66, 0.6], ['drum', -12.98, 16.72, 2.9], ['chest', -11.6, 16.9, 3.2],
  ['crate', -15.2, 16.3, 0.05], ['crate', -15.22, 16.3, 0.0, { y: 0.465 }], ['crate', -15.18, 16.28, 0.08, { y: 0.93 }], ['truck', -16.4, 16.7, 3.0], ['bin', -26.1, 9.2, 1.6],
  // Control house, tower base house.
  ['rack', 42.35, -12.2, -Math.PI / 2], ['stool', 40.2, -16.6, 0.7], ['bin', 42.2, -14.6, 0.4], ['crate', 42.3, -17.2, 0.05],
  ['rack', 36.6, -50.2, -Math.PI / 2], ['crate', 36.4, -53.4, 0.04], ['crate', 36.4, -53.38, 0.0, { y: 0.465 }], ['drum', 25.4, -55.8, 1.2], ['stool', 34.6, -54.6, 2],
  // The room under the pan.
  ['drum', -21.4, -31.7, 0.2], ['drum', -20.6, -31.7, 1.8], ['drum', -21.35, -32.45, 3.4], ['cart', 3.2, -31.6, Math.PI], ['rack', 13.55, -34.2, -Math.PI / 2],
  ['crate', 13.4, -44.9, 0.03], ['crate', 13.42, -44.9, 0.1, { y: 0.465 }], ['chest', -12.5, -45.45, 0], ['stool', 2.4, -44.6, 1.1]
];
/** Rock that was brought up with the salt and pushed aside: at the pans' rims and out past the yard. */
export const STONES = [
  ['stonea', 53.5, 22.0, 0.4, 0.5], ['stoneb', 55.6, 23.4, 1.9, 0.8], ['stonec', 52.2, 24.1, 3.3, 0.42], ['stoneb', -50.6, 33.2, 0.8, 0.7], ['stonea', -52.4, 32.6, 2.3, 0.36],
  ['stonec', -58.0, -5.6, 1.1, 0.5], ['stoneb', -56.2, -6.4, 4.0, 0.62], ['stonea', 8.6, -62.5, 0.9, 0.46], ['stoneb', 10.4, -61.4, 2.7, 0.7], ['stonec', 47.0, -33.8, 0.2, 0.44], ['stonea', 56.0, -34.0, 5.2, 0.4]
];

/** Stand everything. `world` gives surfaces, floors, ownership and the collider list. */
export function buildClutter(world) {
  const { t4 } = world;
  const mat = world.propsMat;
  const rock = world.skinned('rock', { bump: 1.4, drift: 0.2, salt: { creep: 0.3, top: 0.6, tide: 0.3 } });
  const cells = new Map();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const box = new THREE.Box3();
  const put = (name, x, z, turn, material, { y = 0, scale = 1, low = false, flat = false, sink = 0 } = {}) => {
    const floor = world.floorUnder(x, z);
    const geo = pieceGeometry(name), size = pieceSize(name);
    if (flat) { geo.rotateX(Math.PI / 2); geo.computeBoundingBox(); geo.translate(0, -geo.boundingBox.min.y, -(geo.boundingBox.min.z + geo.boundingBox.max.z) / 2); }
    m.compose(new THREE.Vector3(x, floor + y - sink * size[1] * scale, z), q.setFromEuler(e.set(0, turn, 0)), new THREE.Vector3(scale, scale, scale));
    geo.applyMatrix4(m);
    // Indoors there is no sun to cast a shadow from.
    const indoors = world.hallFloorAt(x, z) !== null || world.inRoom(x, z);
    const key = `${material.uuid}:${indoors}:${Math.floor(x / 28)}:${Math.floor(z / 28)}`;
    if (!cells.has(key)) cells.set(key, { material, indoors, geos: [], boxes: [] });
    const cell = cells.get(key);
    cell.geos.push(geo);
    geo.computeBoundingBox();
    box.copy(geo.boundingBox);
    cell.boxes.push(box.clone());
    if (!low && y === 0) world.clutterColliders.push({ minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z });
  };
  world.clutterColliders = [];
  for (const [name, x, z, turn, o] of CLUTTER) put(name, x, z, turn, mat, o);
  for (const [name, x, z, turn, scale] of STONES) put(name, x, z, turn, rock, { scale, sink: 0.14 });
  for (const { material, indoors, geos, boxes } of cells.values()) {
    const mesh = new THREE.Mesh(world.own(BufferGeometryUtils.mergeGeometries(geos, false)), material);
    for (const g of geos) g.dispose();
    mesh.name = 'clutter';
    mesh.castShadow = t4 && !indoors;
    mesh.receiveShadow = t4;
    // Each piece answers for itself in the overlap check.
    mesh.userData.partBoxes = boxes;
    world.scene.add(mesh);
  }
}
