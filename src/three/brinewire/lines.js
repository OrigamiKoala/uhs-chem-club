/**
 * brinewire/lines.js — THE GRID'S LINES. Steel towers of angle iron, braced on every face, three arms a side, strings of porcelain under the arms and
 * the conductors between them: across the lagoon, and east from the switchyard at the foot over the flats.
 */

import * as THREE from 'three';
import { BASIN } from './barrage-plan.js';
import { landAt } from './land.js';
import { bucketer, flush, wire } from './build.js';
import { kit } from '../lib/lite.js';

/** The terminal tower at the foot, where the grid's line leaves east over the flats. */
export const TERMINAL = { x: 41, z: -87 };

/**
 * A tower with its footings at (x, y, z), its arms along `turn` (0: along x). Returns the points its conductors hang from, arm by arm: [left, right].
 * The legs draw in fast to a waist and then slowly, as a real one's do.
 */
export function pylon(B, x, y, z, { h = 40, base = 4, waist = 1.1, top = 0.45, arms = [25, 30.5, 36], reach = [5.2, 6.4, 5.0], turn = 0, near = false } = {}) {
  const c = Math.cos(turn), s = Math.sin(turn), W = (a, yy, b) => [x + a * c + b * s, y + yy, z - a * s + b * c];
  const wy = h * 0.55, r = t => (t < wy ? base + (waist - base) * (t / wy) ** 0.8 : waist + (top - waist) * (t - wy) / (h - wy));
  const L = [0]; while (L[L.length - 1] < h - 1.2) { const y0 = L[L.length - 1]; L.push(Math.min(h, y0 + Math.max(1.5, r(y0) * 1.7))); }
  const Q = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = (i, t) => W(Q[i % 4][0] * r(t), t, Q[i % 4][1] * r(t));
  for (let i = 0; i < 4; i++) {
    B.box('concrete', 1.1, 1.5, 1.1, ...W(Q[i][0] * base, -0.35, Q[i][1] * base));
    for (let k = 0; k < L.length - 1; k++) {
      const t = near ? 0.16 : 0.2;
      B.angle('steel', p(i, L[k]), p(i, L[k + 1]), t);
      B.beam('steel', p(i, L[k]), p(i + 1, L[k + 1]), t * 0.5, 0.03); B.beam('steel', p(i + 1, L[k]), p(i, L[k + 1]), t * 0.5, 0.03);
      if (k) B.beam('steel', p(i, L[k]), p(i + 1, L[k]), t * 0.5, 0.04);
    }
  }
  const ends = [];
  arms.forEach((ay, j) => {
    const R = reach[j], w = r(ay), pair = [];
    for (const q of [-1, 1]) {
      const tip = W(q * R, ay + 0.1, 0);
      for (const b of [-1, 1]) { B.beam('steel', W(q * w, ay, b * w), tip, 0.12, 0.1); B.beam('steel', W(q * w, ay + 1.7, b * r(ay + 1.7)), tip, 0.1, 0.08); for (const t of [0.35, 0.68]) B.beam('steel', [0, 1, 2].map(m => W(q * w, ay, b * w)[m] * (1 - t) + tip[m] * t), [0, 1, 2].map(m => W(q * w, ay + 1.7, b * w)[m] * (1 - t) + tip[m] * t), 0.06, 0.05); }
      if (kit.lite) B.cyl('porcelain', 0.15, 0.17, 1.6, 6, tip[0], tip[1] - 1.1, tip[2]);
      else for (let k = 0; k < 9; k++) B.cyl('porcelain', 0.17, 0.2, 0.075, near ? 14 : 7, tip[0], tip[1] - 0.35 - k * 0.19, tip[2]);
      B.rod('darkSteel', tip, [tip[0], tip[1] - 2.15, tip[2]], 0.03, 5);
      pair.push([tip[0], tip[1] - 2.2, tip[2]]);
    }
    ends.push(pair);
  });
  B.beam('steel', W(0, h - 0.4, 0), W(0, h + 1.6, 0), 0.1, 0.1);
  if (near) for (let i = 0; i < 22; i++) { const t = 1.6 + i * 0.42, a = p(0, t); B.rod('darkSteel', a, [a[0] - 0.2 * c, a[1], a[2] + 0.2 * s], 0.014, 5); }
  return ends;
}

/** Conductors between two towers' points. */
const spans = (B, A, C, sag, r = 0.07) => A.forEach((pair, j) => pair.forEach((p, i) => wire(B, 'darkSteel', p, C[j][i], sag, r, 3, 16)));

export function buildLines(w) {
  const g = new THREE.Group(); g.name = 'grid-lines'; g.userData.noMerge = true;
  const F = bucketer(), N = bucketer(), G = (x, z) => landAt(w.plan, x, z);
  // Over the lagoon, on concrete islands.
  const west = [[-150, -330], [-158, -215], [-166, -100], [-174, 15], [-182, 130], [-190, 245]].map(([x, z]) => {
    const y = Math.max(G(x, z), 11.2); if (y < 11.3) { F.cyl('concrete', 7.4, 8.2, 9.6, 20, x, y - 4.7, z); F.cyl('coping', 7.7, 7.7, 0.4, 20, x, y + 0.1, z); }
    return pylon(F, x, y + 0.3, z, { h: 44, base: 4.4, arms: [28, 33.5, 39], turn: 0.07 });
  });
  for (let i = 0; i < west.length - 1; i++) spans(F, west[i], west[i + 1], 5.5);
  // From the switchyard east over the flats.
  const T = TERMINAL, turn = Math.PI / 2 - Math.atan2(30, 120), near = pylon(N, T.x, 0.3, T.z, { h: 34, base: 2.3, waist: 0.9, arms: [20, 25, 30], reach: [4.0, 5.0, 3.8], turn, near: true });
  let last = near;
  for (let i = 1; i <= 6; i++) { const x = T.x + 118 * i, z = T.z - 30 * i, e = pylon(F, x, Math.max(G(x, z), BASIN.water) + 0.3, z, { h: 42, turn, arms: [26, 31.5, 37] }); spans(F, last, e, 5); last = e; }
  // Down from its lowest arms to the gantry over the transformers.
  near[0].forEach((p, i) => wire(N, 'darkSteel', p, [18.6, 7.15, -90.6 + (i ? 0.35 : -0.35)], 1.2, 0.03, 5, 14));
  const far = new THREE.Group(); far.name = 'far-lines'; far.userData.phys = 'ambient';
  flush(w.ctx, F.buckets, far, 'far-lines', { cell: 900, shadow: false }); flush(w.ctx, N.buckets, g, 'terminal', { cell: 200 });
  far.traverse(o => { o.userData.phys = 'ambient'; }); g.add(far);
  g.userData.colliders = [{ minX: T.x - 3.4, maxX: T.x + 3.4, minZ: T.z - 3.4, maxZ: T.z + 3.4 }];
  return g;
}
