/**
 * kits/rig3d.js — solid parts for a fixture's apparatus at `3D On`: the labware (`src/three/labware.js`: the same glass, china and metalwork the
 * worlds' laboratories are furnished with), set down in the fixture's own units, so a solid stands exactly where the flat picture draws the same
 * thing. Used by `pot-weigh.js` and `matter-glass.js`.
 */

import * as THREE from 'three';
import { labware, labMaterials } from '../../../three/labware.js';

export const still = () => Boolean(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

/**
 * Solid parts at `3D On`, standing where the flat picture draws the same apparatus. `build` is given:
 *   M       the materials, `std(o)` for one more
 *   L       the labware. Its measures are metres
 *   piece(x, h, y, k, fn)  a group at (x, y) of the fixture, `h` units over the plate, in which one metre of labware is `k` units; `fn` builds in it
 *   drop(group)            take a piece away again
 */
export function rigOf(c, build) {
  const { scale: s, toPlate, own, ground, box: bx } = c;
  const group = new THREE.Group(); group.name = 'apparatus-3d';
  const std = o => own(new THREE.MeshStandardMaterial(o));
  const M = labMaterials(); for (const m of Object.values(M)) own(m);
  M.oak = std({ color: '#6b4c33', roughness: 0.7 }); M.steel = std({ color: '#8f9396', roughness: 0.34, metalness: 0.82 });
  let into = group;
  const L = labware({ mats: M, wood: M.oak, detail: 1.3, emit(geo, mat) {
    const m = new THREE.Mesh(own(geo), mat); m.castShadow = m.receiveShadow = !mat.transparent; if (mat.transparent) m.renderOrder = mat.userData.glassEdges ? 3 : 2; into.add(m);
  } });
  const piece = (x, h, y, k, fn) => {
    const g = new THREE.Group(), v = toPlate({ x: bx.x0 + x, y: bx.y0 + y }); g.position.set(v.x, ground + h * s, v.z); g.scale.setScalar(k * s); group.add(g);
    const was = into; into = g; try { L.at(0, 0, 0, () => fn(g)); } finally { into = was; } return g;
  };
  const drop = g => { group.remove(g); g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); };
  const update = build({ s, M, L, piece, drop, std, group, own });
  group.userData.sync = (f, st) => update?.sync?.(f, st);
  group.userData.tick = (dt, quiet) => update?.tick?.(dt, quiet || still());
  return group;
}
