/**
 * ember/clutter.js — what the crew of a caldera works leave standing about: drums, gas bottles, a welding set, racks, ladders, barriers.
 *
 * All are scans of real ones (CC0; `tools/scans/prep_ember_props.mjs`, public/textures/ember/LICENSE.md). The sixteen share one picture, so all
 * of them are one material and bake into a few merged patches. The shapes come before the world is built (`pictures.js` `prepare`).
 *
 * WHERE THEY STAND. Against walls and in corners, never on a bench's ground, a lamp's or a crew member's. What stands above the shin is
 * collided; the rest is stepped over.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { pieceGeometry, pieceSize } from './pieces.js';

const W = Math.PI / 2, E = -Math.PI / 2, S = Math.PI, N = 0;   // which wall a piece has its back to

/** [piece, x, z, turn, { y: height over the floor, low: stepped over, not collided, lean }], in the world. */
export const CLUTTER = [
  // Room 1, the wellhead gallery.
  ['shelves', -11.55, 49.2, W], ['toolbox', -11.5, 49.0, W, { y: 1.27 }], ['drum', -11.4, 46.6, 0.4], ['drum', -11.45, 45.9, 2.2], ['drumb', -10.8, 46.2, 1.0],
  ['cabinet', 1.6, 47.4, E], ['ladder', 1.75, 45.6, E, { lean: 0.16 }], ['gas', 1.5, 44.1, 0.3], ['gas', 1.05, 43.7, 2.0], ['valve', 1.4, 48.4, 0.7, { low: true }],
  // Room 2, the spring shelf.
  ['shelves', 25.6, 55.2, S], ['cabinet', 27.3, 55.25, S], ['drumb', 29.0, 55.1, 0.9], ['drumb', 29.6, 55.15, 2.6], ['toolbox', 28.2, 55.3, 3.0, { low: true }], ['desk', 24.75, 52.2, W],
  // Room 3, the boiler room.
  ['welder', 44.7, 24.4, W], ['gas', 44.5, 22.9, 0.2], ['gas', 44.5, 22.4, 1.4], ['gas', 44.95, 22.65, 2.8], ['shelves', 57.55, 24.6, E], ['drum', 57.45, 22.9, 1.0], ['drum', 57.4, 22.2, 2.6],
  ['wrench', 57.1, 23.6, 0.6, { flat: true, low: true }], ['ladder', 46.0, 19.2, N, { lean: 0.16 }],
  // Room 4, the coil under the overhang.
  ['generator', -1.4, 24.6, W], ['drumb', -1.5, 23.4, 0.4], ['toolbox', -1.5, 25.6, W, { low: true }], ['cabinet', 12.6, 24.2, E], ['shelves', 12.55, 22.6, E], ['drum', 12.5, 20.4, 0.1], ['drum', 11.8, 19.3, 1.9],
  // Room 5, the pipe gallery.
  ['desk', -35.35, 0.9, W], ['toolbox', -35.4, 1.3, W, { y: 0.79 }], ['vice', -35.2, 0.25, W, { y: 0.79 }], ['shelves', -22.05, 0.6, E], ['drum', -22.1, -1.4, 0.7], ['drum', -22.1, -2.1, 2.9],
  ['valve', -22.2, -3.4, 0.2, { low: true }], ['valve', -22.7, -3.2, 2.2, { low: true }], ['welder', -35.3, -2.2, W],
  // Room 6, the silencer house.
  ['shelves', 6.0, 7.2, S], ['cabinet', 9.2, 7.2, S], ['drumb', 11.2, 7.1, 0.2], ['drumb', 11.8, 7.15, 1.7], ['aircon', 17.6, 2.4, E], ['ladder', 13.4, 7.35, S, { lean: 0.16 }],
  // Room 7, the turbine hall.
  ['desk', 28.75, -22.6, W], ['cabinet', 28.5, -24.4, W], ['cabinet', 28.5, -25.0, W], ['shelves', 43.5, -22.4, E], ['shelves', 43.5, -23.6, E], ['toolbox', 43.5, -22.6, E, { y: 1.27 }], ['drum', 43.4, -25.2, 1.0],
  ['drum', 43.4, -25.9, 2.0], ['generator', 29.0, -27.6, W], ['welder', 42.9, -28.6, N],
  // Along the retaining walls and the galleries' fronts, on the roads.
  ['cabinet', 3.8, 41.5, S], ['powerbox', 4.6, 41.5, S], ['drum', 13.4, 41.5, 0.3], ['drum', 14.05, 41.55, 1.8], ['drumb', 13.7, 40.95, 0.9], ['gas', 20.6, 41.6, 0.6], ['aircon', 21.8, 41.62, S],
  ['generator', 41.0, 41.5, S], ['drumb', 42.0, 41.5, 2.2], ['toolbox', 40.1, 41.6, 3.0, { low: true }],
  ['drum', 16.6, 17.5, 0.3], ['drum', 17.2, 17.55, 2.5], ['cabinet', 24.8, 17.5, S], ['powerbox', 25.5, 17.55, S], ['welder', 31.4, 17.4, S], ['drumb', 40.0, 17.5, 1.1], ['drumb', 40.6, 17.45, 0.2],
  ['gas', -9.6, 17.55, 0.5], ['gas', -10.1, 17.5, 2.0], ['drum', -18.6, 17.5, 1.1], ['aircon', 61.0, 17.6, S], ['drum', 66.0, 17.5, 0.6],
  ['cabinet', -14.2, -6.5, S], ['drum', -12.8, -6.5, 0.7], ['drum', -12.15, -6.45, 2.9], ['generator', 25.6, -6.6, S], ['ladder', -9.0, -6.3, S, { lean: 0.16 }], ['drumb', -41.0, -6.5, 1.4], ['drumb', -41.6, -6.45, 0.2],
  ['drum', 47.4, -30.6, 0.9], ['drum', 48.0, -30.55, 2.0], ['cabinet', 50.0, -30.55, S], ['gas', 56.4, -30.5, 0.2],
  // Barriers: the head of each ramp, and the pad's road.
  ['barrier', 15.4, 64.9, 1.5], ['barrier', 15.6, 67.2, 1.62], ['barrier', 51.6, 66.4, 0.5], ['barrier', 53.9, 65.2, 0.42], ['barrier', 87.0, 40.6, 1.55], ['barrier', 87.1, 38.6, 1.6], ['barrier', -29.0, 60.8, 1.55], ['barrier', -29.1, 58.9, 1.6]
];

export function buildEmberClutter(world) {
  const { t4, plan } = world, M = world.M.props, cells = new Map(), box = new THREE.Box3();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  world.clutterColliders = [];
  for (const [name, x, z, turn, { y = 0, low = false, lean = 0, flat = false } = {}] of CLUTTER) {
    const g = pieceGeometry(name);
    if (flat) g.rotateX(Math.PI / 2).translate(0, pieceSize(name)[2] / 2, 0);
    if (lean) { g.rotateX(-lean); g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, 0); }
    g.applyMatrix4(m.compose(new THREE.Vector3(x, world.getTerrainHeight(x, z) + y, z), q.setFromEuler(e.set(0, turn, 0)), new THREE.Vector3(1, 1, 1)));
    g.computeBoundingBox();
    box.copy(g.boundingBox);
    const room = plan.volumeAt(x, z)?.kind === 'room';
    const key = `${room}:${Math.floor(x / 34)}:${Math.floor(z / 34)}`;
    if (!cells.has(key)) cells.set(key, { room, geos: [], boxes: [] });
    cells.get(key).geos.push(g);
    cells.get(key).boxes.push(box.clone());
    if (!low && y === 0) world.clutterColliders.push({ minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z });
  }
  for (const { room, geos, boxes } of cells.values()) {
    const mesh = new THREE.Mesh(world.own(mergeGeometries(geos, false)), M);
    geos.forEach(g => g.dispose());
    mesh.name = 'clutter';
    mesh.castShadow = t4 && !room;
    mesh.receiveShadow = t4;
    mesh.userData.partBoxes = boxes;   // each piece answers for itself in the overlap check
    mesh.userData.noMerge = true;
    world.scene.add(mesh);
  }
}
