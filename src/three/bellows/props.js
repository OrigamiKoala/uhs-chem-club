/**
 * bellows/props.js — what the people who run the works have left standing about it: drums, bottles, crates, tool carts, a welding set, lifebuoys
 * on the rails, extinguishers on the walls, lamps.
 *
 * All are scans of real ones (CC0; `tools/scans/prep_bellows_props.mjs`, public/textures/bellows/LICENSE.md). Twenty-five of them share one
 * picture, so the clutter is one material. The shapes come with the sky and the cloud, before the world is built (`preparePieces`, from
 * pictures.js `prepare`); in the Node checks a box of the piece's true size stands in.
 *
 * WHERE THEY STAND. Against walls, rails and in corners, never on a bench's ground, a crew member's round or the guide's way in. What stands
 * above the shin is collided; the rest is stepped over.
 */

import * as THREE from 'three';
import { makePieces } from '../materials/scan-props.js';
import { bucketer, flush } from './parts.js';
import MAN from '../world-data/bellows-props.json' with { type: 'json' };

export const { preparePieces, pieceGeometry, pieceSize } = makePieces(MAN);

const S = Math.PI / 2;
/** Where each stands: [piece, x, z, turn, { y: height over the floor, low: stepped over or hung, not collided }], in the world. */
export const CLUTTER = [
  // The landing stage: freight waiting by the rail, the ground crew's gear, a lifebuoy each side of the way north.
  ['crate', 21.6, 56.0, 0.05], ['crate', 22.3, 56.05, 0.0], ['crate', 21.95, 56.0, 0.06, { y: 0.464, low: true }], ['trolley', 21.8, 59.2, S + 0.12], ['drum', 22.6, 62.2, 0.4], ['drum', 21.9, 62.35, 2.2], ['drum', 22.45, 62.95, 4.0],
  ['bottle', 22.9, 64.6, 0.3, { low: true }], ['bottle', 22.5, 64.8, 1.9, { low: true }], ['compressor', -17.9, 57.0, 0.25], ['can', -18.6, 58.6, 0.6, { low: true }], ['can', -18.3, 58.9, 1.8, { low: true }], ['tank', -18.6, 60.2, 0.9],
  ['truck', -18.9, 62.4, S], ['crate', -18.6, 88.6, 0.03], ['crate', -18.6, 88.6, 0.08, { y: 0.464, low: true }], ['keg', -17.6, 89.2, 0.5], ['keg', -17.0, 89.3, 1.8], ['lifebuoy', -5.2, 52.12, 0, { y: 0.35, low: true }], ['lifebuoy', 5.2, 52.12, 0, { y: 0.35, low: true }],
  ['lifebuoy', 23.86, 72.0, -S, { y: 0.35, low: true }], ['lifebuoy', -19.86, 70.0, S, { y: 0.35, low: true }],
  // The apron, under the plinth's face, clear of the boss's ground.
  ['cabinet', -12.6, 8.5, 0], ['welder', 12.7, 9.0, -0.3], ['drum', -11.4, 8.65, 1.1], ['chest', 11.4, 8.5, 0.1], ['extinguisher', -10.6, 8.42, 0, { low: true }],
  // The sphere deck, the tower's foot, the holder deck.
  ['locker', -67.3, 33.2, S], ['drum', -67.2, 34.4, 0.7], ['bottle', -67.3, 15.8, 0.6, { low: true }], ['bottle', -67.25, 15.4, 2.6, { low: true }], ['cart', -66.9, 17.3, S], ['lifebuoy', -54.15, 20.0, -S, { y: 0.35, low: true }],
  ['crate', -8.0, -45.0, S + 0.05], ['drum', -7.0, -46.6, 0.2], ['drum', -7.05, -47.3, 1.8], ['cabinet', -21.2, -49.4, S], ['lifebuoy', -14.0, -44.14, Math.PI, { y: 0.35, low: true }],
  // The mooring deck, the cold deck, the cradle deck.
  ['trolley', 45.4, 11.4, 0.1], ['crate', 45.1, 13.6, S], ['welder', 45.0, 40.9, S + 0.2], ['tank', 57.0, 32.9, 0.3], ['tank', 57.05, 33.5, 1.7], ['lifebuoy', 44.15, 34.0, S, { y: 0.35, low: true }],
  ['bottle', 66.4, -55.2, 0.2, { low: true }], ['bottle', 66.8, -55.25, 1.2, { low: true }], ['tank', 67.7, -55.1, 2.0], ['tank', 68.3, -55.1, 0.4], ['drum', 70.9, -34.0, 0.8], ['drum', 70.3, -33.2, 2.9], ['cabinet', 44.0, -55.2, 0], ['lifebuoy', 40.15, -44, S, { y: 0.35, low: true }],
  ['crate', -61.0, 84.9, 0.02], ['truck', -64.3, 84.95, 0.2], ['keg', -62.4, 85.2, 0.8],
  // Indoors, in the corners beside each door: a locker, shelving, a stool, a tool chest, what the shift left on the floor.
  ['locker', -69.0, 19.0, 0], ['rack', -70.4, 18.85, 0], ['stool', -69.2, 20.6, 0.4], ['chest', -69.0, 31.0, Math.PI], ['toolbox', -69.0, 31.0, Math.PI + 0.2, { y: 0.652, low: true }], ['extinguisher', -68.8, 29.6, -S, { low: true }],
  ['rack', 5.8, -10.95, Math.PI], ['drum', 4.7, -11.1, 0.4], ['cart', 5.6, -22.9, 0.06], ['extinguisher', 6.1, -21.7, -S, { low: true }], ['can', 3.9, -11.0, 0.3, { low: true }],
  ['locker', -28.0, -49.0, Math.PI], ['locker', -28.56, -49.0, Math.PI], ['stool', -28.2, -50.3, 1.2], ['chest', -28.1, -61.0, 0], ['drill', -28.1, -60.0, 0.3, { low: true }],
  ['locker', 58.75, 20.0, S], ['stool', 59.0, 21.1, 0.2], ['bottle', 58.8, 30.3, 0.2, { low: true }], ['bottle', 59.2, 30.35, 1.6, { low: true }], ['toolbox', 58.8, 29.6, S, { low: true }],
  ['tank', -61.1, 75.0, 0.4], ['tank', -61.6, 75.1, 2.1], ['cart', -72.9, 75.1, 0.03],
  ['rack', 51.0, -57.0, Math.PI], ['tank', 52.1, -57.0, 0.7], ['stool', 62.9, -57.2, 0.9], ['toolbox', 62.0, -56.85, 0.2, { low: true }], ['extinguisher', 63.2, -58.3, -S, { low: true }]
];

/** All of it as one group, and what of it is walked round. */
export function buildClutter(world) {
  const B = bucketer(), box = new THREE.Box3(), colliders = [];
  for (const [name, x, z, turn, { y = 0, low = false } = {}] of CLUTTER) {
    const g = pieceGeometry(name).rotateY(turn).translate(x, world.getTerrainHeight(x, z) + y, z);
    B.geo('props', g);
    g.computeBoundingBox();
    box.copy(g.boundingBox);
    if (!low) colliders.push({ minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z });
  }
  const group = new THREE.Group();
  group.name = 'clutter';
  flush(world.ctx, B.buckets, group, 'clutter', { cell: 24, phys: null });
  // Already one mesh a cell, each drawn only from near by (bellows.js `cullFar`): kept out of the bake, its pieces' boxes on the group.
  group.userData.partBoxes = group.children.flatMap(m => m.userData.partBoxes);
  for (const m of group.children) delete m.userData.partBoxes;
  return { group, colliders };
}
