/**
 * ship/props.js — the things people have left about the Avalon: scanned objects (Poly Haven, CC0; `tools/scans/prep_ship_props.mjs`), one packed
 * file of shapes and one sheet of pictures, so everything lying loose in a room is a single draw.
 *
 * What stands on the deck is solid to walk into; what stands on something else is not. In Node a box of the true size stands in for each,
 * unless the bake asks for the real ones (`piecesFromDisk`).
 */

import * as THREE from 'three';
import { vec3, vec4, float, uv, clamp, mix, uniform, normalViewGeometry, faceDirection } from 'three/tsl';
import { addPatch, liveTexture } from '../gpu/patch.js';
import { perturbNormalFromUv } from '../gpu/tsl-lib.js';
import { pieceStore } from '../scan/pieces.js';
import { shipPictures } from './skins.js';
import PROPS from '../world-data/ship-props.json' with { type: 'json' };

const FILE = '/textures/ship/real/props.bin';
const shapes = pieceStore(PROPS);

let coming = null;
/** Bring the shapes in; the ship waits for them before it is built. Never rejects, and never waits past `PATIENCE`. */
const PATIENCE = 8000;
export function loadShipProps() {
  if (!coming) coming = typeof document === 'undefined' || typeof fetch !== 'function' || globalThis.process?.versions?.node ? Promise.resolve()
    : Promise.race([shapes.preparePieces(FILE), new Promise(done => setTimeout(done, PATIENCE))]);
  return coming;
}
/** The same off the disk, for the light bake, which must see what the browser draws. */
export async function piecesFromDisk() {
  const fs = globalThis.process.getBuiltinModule('node:fs');
  await shapes.preparePieces(`data:application/octet-stream;base64,${fs.readFileSync(new URL(`../../../public${FILE}`, import.meta.url)).toString('base64')}`);
}

export function propMaterial() {
  const mat = new THREE.MeshStandardMaterial({ map: shipPictures.picture('props_c'), normalMap: shipPictures.picture('props_n'), roughness: 0.7, metalness: 0 });
  Object.assign(mat.userData, { noWear: true, scanned: true, bakeAlbedo: 0x5c5a50, skinMean: 0x5c5a50 });
  const relief = uniform(1);
  return addPatch(mat, {
    key: 'shipprop',
    share: 'ship',
    // Handled for years: the colours a little down and a little brown.
    color: () => {
      const c = liveTexture(mat, 'map', uv()).rgb;
      const grey = c.dot(vec3(0.3, 0.6, 0.1));
      return vec4(mix(c, vec3(grey), 0.22).mul(vec3(0.96, 0.92, 0.85)), 1.0);
    },
    roughness: () => clamp(liveTexture(mat, 'normalMap', uv()).b.mul(0.95).add(0.05), 0.1, 1.0),
    metalness: () => float(0.0),
    normal: () => {
      const xy = liveTexture(mat, 'normalMap', uv()).rg.mul(2.0).sub(1.0);
      return perturbNormalFromUv(vec3(xy, clamp(float(1.0).sub(xy.dot(xy)), 0.05, 1.0).sqrt()), relief, uv(), normalViewGeometry.mul(faceDirection));
    }
  });
}

/**
 * Stand a scanned thing in a room.
 *
 * @param {object} ship
 * @param {THREE.Object3D} parent  a baked group, its frame the world's
 * @param {string} name  as in `prep_ship_props.txt`
 * @param {number} ry  turn about the vertical
 */
export function prop(ship, parent, name, x, y, z, ry = 0, { rx = 0, rz = 0, solid = y < 0.03 } = {}) {
  const m = new THREE.Mesh(shapes.pieceGeometry(name), ship.propMat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz, 'YXZ');
  m.name = `prop:${name}`;
  parent.add(m);
  if (solid) {
    const [w, , d] = shapes.pieceSize(name), c = Math.abs(Math.cos(ry)), s = Math.abs(Math.sin(ry)), a = (w * c + d * s) / 2, b = (w * s + d * c) / 2;
    ship.addCollider(x - a, x + a, z - b, z + b);
  }
  return m;
}
