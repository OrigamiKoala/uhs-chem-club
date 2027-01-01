/**
 * kettle/props.js — what a works collects: drums, casks, crates, gas bottles, a stove, a press, tools put down and not picked up.
 *
 * All are scans of real ones (CC0; `tools/scans/prep_tallow_props.mjs` with the list in `prep_kettle_props.txt`, public/textures/kettle/LICENSE.md)
 * sharing one picture, so all of it is one material and merges with the rest of the plant. The shapes come with the sky and the ground, before
 * the world is built (`preparePieces`, from pictures.js `prepare`); in the Node checks, or if they do not come, a box of the piece's true size
 * stands in, so the walk's colliders and the overlap checks are the same either way. The hosts use the same pieces through `gear.js`.
 *
 * WHERE THEY STAND. Against walls and in corners: never on a bench's ground, a crew member's round, the guide's way or the Golem's floor.
 * What stands above the shin is collided; the rest is stepped over.
 */

import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { pieces } from '../materials/pieces.js';
import MAN from '../world-data/kettle-props.json' with { type: 'json' };

const { preparePieces, pieceGeometry, pieceSize } = pieces(MAN);
export { preparePieces, pieceGeometry, pieceSize };

const RED = [0.62, 0.2, 0.13], OCHRE = [0.72, 0.42, 0.12], BLUE = [0.2, 0.3, 0.36], GREEN = [0.26, 0.34, 0.2], RUST = [0.62, 0.36, 0.22], BARE = [0.8, 0.72, 0.64];
const H = Math.PI / 2;

/** Where each stands: [piece, x, z, turn, { y: height over the floor, scale, tint, low: stepped over, on: standing on another, tip }], in the world. */
export const CLUTTER = [
  // The south front, either side of the charge door.
  ['drum', 11.2, 44.75, 0.4, { tint: RED }], ['drum', 11.9, 44.7, 2.1, { tint: RUST }], ['drum', 11.55, 45.35, 4.0, { tint: OCHRE }],
  ['box', 17.9, 44.75, 0.04], ['box', 17.95, 44.73, 3.2, { y: 0.465, on: true }], ['crate', 19.6, 44.7, 0.1], ['bucket', 20.6, 44.8, 0, { low: true }],
  ['cart', 24.4, 45.3, H], ['gas', 27.2, 44.7, 0.3, { tint: GREEN }], ['gas', 26.7, 44.75, 1.9, { tint: BARE }],
  ['drum', -8.6, 40.75, 1.0, { tint: BLUE }], ['drum', -9.35, 40.8, 3.0, { tint: RUST }], ['cask', -15.2, 40.85, 0.3], ['cask', -16.1, 40.9, 1.7], ['cask', -15.65, 41.7, 0.9],
  ['case', -21.2, 40.85, 0.03], ['case', -21.15, 40.87, 3.17, { y: 0.301, on: true }], ['box', -21.4, 40.8, 0.1, { y: 0.602, on: true }], ['ladder', -24.6, 40.75, 0.2],
  // Under the furnace's stoves and by the ore side.
  ['drum', 33.1, -8.0, 0.2, { tint: OCHRE }], ['drum', 33.15, -8.8, 1.7, { tint: BARE }], ['welder', 33.4, -12.6, -H],
  // The nave: against its walls, clear of the track and the doors.
  ['drum', -5.2, 34.2, 0.4, { tint: RUST }], ['drum', -5.2, 34.95, 2.3, { tint: RED }], ['cabinet', -5.42, 36.6, H], ['stool', -5.1, 37.6, 0.7],
  ['stove', -5.05, 20.4, H], ['bucket', -5.2, 21.4, 0.4, { low: true }], ['jug', -5.35, 19.7, 0.4, { low: true }],
  ['gas', -5.3, 4.6, 0.3, { tint: GREEN }], ['gas', -5.3, 4.2, 1.3, { tint: RED }], ['gas', -5.3, 5.0, 2.3, { tint: BARE }], ['welder', -4.95, 2.4, H],
  ['box', -5.25, -3.4, H], ['box', -5.27, -3.42, -H, { y: 0.465, on: true }], ['crate', -5.4, -5.0, H + 0.1], ['toolbox', -5.3, -5.0, H, { y: 0.35, on: true }],
  ['cart', -4.95, -27.6, 0.02], ['drum', -5.2, -30.0, 0.5, { tint: BLUE }], ['drum', -5.2, -30.8, 1.9, { tint: OCHRE }],
  ['box', 5.25, 44.2, H], ['box', 5.24, 44.2, -H, { y: 0.465, on: true }], ['cask', 5.05, 42.7, 0.6], ['hammer', 5.35, 41.2, 0.4, { low: true }],
  ['press', 5.25, -31.0, -H], ['toolbox', 5.2, -29.4, -H, { low: true }],
  // The cast house, in its corners.
  ['drum', -11.2, -41.3, 0.3, { tint: RUST }], ['drum', -11.2, -42.1, 2.4, { tint: RED }], ['bucket', -11.25, -42.9, 0, { low: true }], ['cask', -11.15, -40.4, 1.0],
  ['rocka', -10.6, -62.9, 0.1, { scale: 0.5, tint: [0.4, 0.36, 0.33] }], ['hammer', -8.4, -63.4, 1.2, { low: true }], ['stool', 11.0, -36.9, 2.0], ['toolbox', 10.2, -36.7, 0.2, { low: true }],
  // The lobby.
  ['desk', -22.6, 17.15, Math.PI], ['stool', -22.5, 16.2, 0.4], ['oilcan', -22.0, 17.2, 0.6, { y: 0.788, on: true }], ['jug', -23.1, 17.25, 1.6, { y: 0.788, on: true }],
  ['cabinet', -25.2, 17.4, Math.PI], ['cabinet', -25.8, 17.4, Math.PI], ['drum', -7.0, 7.1, 0.8, { tint: OCHRE }], ['bucket', -7.9, 6.9, 0, { low: true }],
  // The pit's landing.
  ['drum', 29.2, -38.9, 0.4, { tint: RUST }], ['toolbox', 28.3, -38.6, 0.1, { low: true }]
];
/** Rock on the open flat, where the walk goes past it: [piece, x, z, turn, scale]. */
export const STONES = [
  ['rocka', -31.0, 62.0, 0.8, 0.62], ['rocka', 33.4, 70.3, 2.3, 0.36], ['rocka', -44.0, 2.6, 4.0, 0.7], ['rocka', -46.2, -1.4, 1.1, 0.5], ['rocka', 57.0, 46.0, 0.9, 0.55],
  ['rocka', 71.0, 40.2, 2.7, 0.62], ['rocka', -40.5, -72.0, 0.2, 0.6], ['rocka', 35.8, -78.0, 5.2, 0.55], ['rocka', 88.4, 62.0, 1.9, 0.8], ['rocka', -20.4, 71.0, 3.6, 0.3]
];

/** Stand everything. `world` gives surfaces, floors and ownership; what is collided is added to `world.clutterColliders` as discs. */
export function buildClutter(world) {
  const { t4, M } = world;
  const cells = new Map();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const box = new THREE.Box3();
  world.clutterColliders = [];
  const put = (name, x, z, turn, material, { y = 0, scale = 1, tint = [1, 1, 1], low = false, on = false, sink = 0 } = {}) => {
    const v = world.plan.volumeAt(x, z);
    const floor = v ? world.plan.floorAt(x, z) : world.getTerrainHeight(x, z);
    const geo = pieceGeometry(name), size = pieceSize(name);
    if (material === M.props) {
      const c = new Float32Array(geo.attributes.position.count * 3);
      for (let i = 0; i < c.length; i += 3) c.set(tint, i);
      geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    }
    m.compose(new THREE.Vector3(x, floor + y - sink * size[1] * scale, z), q.setFromEuler(e.set(0, turn, 0)), new THREE.Vector3(scale, scale, scale));
    geo.applyMatrix4(m);
    const shade = !v || v.kind === 'hall';
    const key = `${material.uuid}:${shade}:${Math.floor(x / 28)}:${Math.floor(z / 28)}`;
    if (!cells.has(key)) cells.set(key, { material, shade, geos: [], boxes: [] });
    const cell = cells.get(key);
    cell.geos.push(geo);
    geo.computeBoundingBox();
    box.copy(geo.boundingBox);
    cell.boxes.push(box.clone());
    if (low || on) return;
    // Round what is round; a long thing gets a disc for each length of its width.
    const hx = (box.max.x - box.min.x) / 2, hz = (box.max.z - box.min.z) / 2, r = Math.min(hx, hz), n = Math.max(1, Math.round(Math.max(hx, hz) / r));
    for (let i = 0; i < n; i++) { const d = (Math.max(hx, hz) - r) * (n > 1 ? (2 * i) / (n - 1) - 1 : 0); world.clutterColliders.push({ x: x + (hx > hz ? d : 0), z: z + (hx > hz ? 0 : d), radius: r * 1.05 }); }
  };
  for (const [name, x, z, turn, o] of CLUTTER) put(name, x, z, turn, M.props, o);
  for (const [name, x, z, turn, scale] of STONES) put(name, x, z, turn, M.lime, { scale, sink: 0.14 });
  for (const { material, shade, geos, boxes } of cells.values()) {
    const mesh = new THREE.Mesh(world.own(BufferGeometryUtils.mergeGeometries(geos, false)), material);
    for (const g of geos) g.dispose();
    mesh.name = 'clutter';
    mesh.castShadow = t4 && shade;      // the sun does not come into the bays
    mesh.receiveShadow = t4;
    // Each piece answers for itself in the overlap check.
    mesh.userData.partBoxes = boxes;
    world.scene.add(mesh);
  }
}
