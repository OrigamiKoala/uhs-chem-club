/**
 * lib/lab-table.js — A laboratory table furnished from the shared labware (`src/three/labware.js`), gathered so that everything of one material on
 * it is one body: two hundred pieces are a couple of dozen draws. For any world's rooms.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { labware } from '../labware.js';
import { thin } from './lite.js';

/**
 * The labware of a world, gathered by material until `done()` puts it into `group`.
 * @param {{ mats: object, lab: object, wood: THREE.Material, woodLay?: object, detail?: number, own: Function, group: THREE.Object3D, shadow?: boolean, take?: (geo: THREE.BufferGeometry, mat: THREE.Material) => boolean }} o
 *   `coarse`: for the light version of a world, the metres within which a piece's points are gathered to one.
 *   `take` is offered every piece first: true when the room's own works have put it with theirs of that material, so the two are one body
 */
/** A piece with fewer triangles, its points gathered within `cell` metres; one that would vanish stays as it is. */
function coarser(g, cell) { const t = thin(g, cell), out = t.index ? t.toNonIndexed() : t; return out.attributes.position.count > 24 && out.attributes.position.count < g.attributes.position.count * 0.8 ? out : g; }

export function tableware({ mats, lab, wood, woodLay, detail = 0.55, own, group, shadow = false, take = null, coarse = 0 }) {
  const bags = new Map();
  const emit = (geo, mat) => {
    const fine = geo.index ? geo.toNonIndexed() : geo, g = coarse && mat !== lab.china ? coarser(fine, coarse) : fine;   // tiles lie nearer together than that
    // A shade in the vertices is only for a material that reads one.
    if (!mat.vertexColors) g.deleteAttribute('color');
    if (take?.(g, mat)) return;
    if (!bags.has(mat)) bags.set(mat, []);
    bags.get(mat).push(g);
  };
  const L = labware({ mats: { ...mats, ...lab }, wood, woodLay, detail, emit });
  const done = () => {
    for (const [mat, list] of bags) {
      const mesh = new THREE.Mesh(own(mergeGeometries(list, false)), mat);
      // What it was made of, for the overlap and bench checks (`tools/lib/overlap.mjs`).
      mesh.userData.partBoxes = list.map(g => { g.computeBoundingBox(); return g.boundingBox.clone(); });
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

/** The height of a laboratory table's top. */
export const TOP = 0.93;
const H = Math.PI / 2;

/** Lagged boards, limewashed, on posts clear of the rock: what a table's tiles and shelves are fixed to. `grooves` false: a board whose own grain runs along it needs no joints cut. */
export function panel(L, { board, iron, grooves = true }, a0, a1, top = 2.5) {
  L.slab(board, a1 - a0, top - 0.1, 0.03, (a0 + a1) / 2, (top + 0.1) / 2, -0.02, 0.004);
  const n = grooves ? Math.round((a1 - a0) / 0.21) : 0; for (let i = 1; i < n; i++) L.slab(iron, 0.004, top - 0.16, 0.002, a0 + (a1 - a0) * i / n, (top + 0.1) / 2, -0.0045, 0);
  L.board(a1 - a0 + 0.04, 0.05, 0.07, (a0 + a1) / 2, top + 0.02, -0.01); L.board(a1 - a0, 0.09, 0.02, (a0 + a1) / 2, 0.1, 0.004);
  for (const x of [a0 + 0.05, (a0 + a1) / 2, a1 - 0.05]) L.slab(iron, 0.08, top, 0.08, x, top / 2, -0.08, 0.006);
}
/** A shelf of bottles: `pick(i)` says what the i-th is. */
export function bottles(L, a0, a1, y, n, pick) {
  L.shelf(a0, a1, y, 0, 0.21);
  for (let i = 0; i < n; i++) L.at(a0 + 0.16 + i * (a1 - a0 - 0.32) / (n - 1), y, 0.105, { ry: ((i * 13) % 7 - 3) * 0.05 }, () => L.bottle(pick(i)));
}

/** A rectangular glass tank of liquid: plate walls, a polished rim, `level` of `of` in it. */
export function tank(L, lab, a, b, d, of, level) {
  const t = 0.006; L.slab(lab.glass, a, t, d, 0, t / 2, 0, 0.001); for (const s of [-1, 1]) { L.slab(lab.glass, a, b - t, t, 0, (b + t) / 2, s * (d - t) / 2, 0.001); L.slab(lab.glass, t, b - t, d - t * 2, s * (a - t) / 2, (b + t) / 2, 0, 0.001); }
  L.slab(of, a - t * 2.6, b * level, d - t * 2.6, 0, t * 1.2 + b * level / 2, 0, 0.001);
}
/** A glass stopcock on a tube running along x, its key up. */
export function tap(L, lab, x, y, z, r) { L.lathe(lab.glass, [[r * 1.9, -r * 2.2], [r * 2.3, 0], [r * 2.1, r * 2.2]], x, y, z, { n: 12 }); L.slab(lab.glass, r * 7, r * 2.4, r * 1.6, x, y + r * 4.4, z, 0.001); L.lathe(lab.nickel, [[r * 2.2, -r * 3.4], [r * 2.2, -r * 2.4], [0, -r * 2.4]], x, y, z, { n: 10 }); }
/** A hood: a tiled chamber on a cupboard, its sash on cords half raised, the duct from its crown. Front at +z, 1.9 m wide, in a labware frame. `board` its painted boards, `rise` how far the duct goes up. */
export function hood(L, lab, { board, stone, duct, iron, red }, a = 1.9, rise = 1.85) {
  const d = 0.8, y1 = 2.55; L.cupboards(-a / 2, a / 2, 0, { d, bays: 3, stone: stone, metal: lab.nickel });
  L.slab(board, a, y1 - TOP, 0.04, 0, (TOP + y1) / 2, 0.02, 0.004); L.tiles(lab.china, -a / 2 + 0.05, a / 2 - 0.05, TOP, TOP + 1.2, 0.042, { size: 0.15, seed: 3 }); for (const s of [-1, 1]) L.slab(board, 0.05, y1 - TOP, d, s * (a / 2 - 0.025), (TOP + y1) / 2, d / 2, 0.005); L.slab(board, a, 0.05, d, 0, y1 - 0.025, d / 2, 0.005); L.slab(board, a, 0.42, 0.05, 0, y1 - 0.26, d - 0.03, 0.005);
  const s0 = TOP + 0.48, s1 = s0 + 0.82; for (const s of [-1, 1]) { L.board(0.05, s1 - s0, 0.03, s * (a / 2 - 0.08), (s0 + s1) / 2, d - 0.075); L.board(a - 0.16, 0.055, 0.03, 0, s > 0 ? s1 - 0.027 : s0 + 0.027, d - 0.075); } L.board(0.025, s1 - s0, 0.026, 0, (s0 + s1) / 2, d - 0.075, { grain: 'y' }); L.slab(lab.glass, a - 0.2, s1 - s0 - 0.1, 0.006, 0, (s0 + s1) / 2, d - 0.075, 0); for (const s of [-1, 1]) L.slab(lab.nickel, 0.09, 0.02, 0.03, s * 0.35, s0 + 0.03, d - 0.05, 0.005);
  L.lathe(duct, [[0.17, 0], [0.17, rise]], 0, y1 - 0.01, 0.34, { n: 26 }); for (const y of [0.02, 0.6, 1.2]) L.lathe(iron, [[0.172, y], [0.19, y], [0.19, y + 0.04], [0.172, y + 0.04]], 0, y1, 0.34, { n: 26 });
  L.slab(iron, 0.16, 0.26, 0.05, a / 2 + 0.03, 1.5, d - 0.16, 0.006); L.lathe(red, [[0, 0.0], [0.03, 0], [0.028, 0.02], [0, 0.024]], a / 2 + 0.03, 1.56, d - 0.135, { n: 16, rot: [H, 0, 0] });
}
