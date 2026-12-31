/**
 * lib/lab-table.js — A laboratory table furnished from the shared labware (`src/three/labware.js`), gathered so that everything of one material on
 * it is one body: two hundred pieces are a couple of dozen draws. For any world's rooms.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { labware } from '../labware.js';

/**
 * The labware of a world, gathered by material until `done()` puts it into `group`.
 * @param {{ mats: object, lab: object, wood: THREE.Material, woodLay?: object, detail?: number, own: Function, group: THREE.Object3D, shadow?: boolean }} o
 */
export function tableware({ mats, lab, wood, woodLay, detail = 0.55, own, group, shadow = false }) {
  const bags = new Map();
  const emit = (geo, mat) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    // A shade in the vertices is only for a material that reads one.
    if (!mat.vertexColors) g.deleteAttribute('color');
    if (!bags.has(mat)) bags.set(mat, []);
    bags.get(mat).push(g);
  };
  const L = labware({ mats: { ...mats, ...lab }, wood, woodLay, detail, emit });
  const done = () => {
    for (const [mat, list] of bags) {
      const mesh = new THREE.Mesh(own(mergeGeometries(list, false)), mat);
      for (const g of list) g.dispose();
      mesh.castShadow = mesh.receiveShadow = !mat.transparent && shadow;
      // Glass after what stands in it.
      if (mat.transparent) mesh.renderOrder = [lab.glass, lab.amber, lab.bottleGreen].includes(mat) ? 2 : 1;
      group.add(mesh);
    }
  };
  return { L, done };
}

/** Glazed tile on a bed up the wall behind a table, from x0 to x1 and y0 to y1 of its frame (the wall is at z = 0). */
export function splashback(L, lab, x0, x1, y0, y1, seed) {
  L.slab(lab.bisque, x1 - x0, y1 - y0, 0.012, (x0 + x1) / 2, (y0 + y1) / 2, 0.006, 0);
  L.tiles(lab.china, x0, x1, y0, y1, 0.013, { size: 0.12, seed });
}
