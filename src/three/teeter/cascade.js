/**
 * teeter/cascade.js — The spring's own terraces: in the gully above the shelf, brine seeping out of the hill has built a stair of
 * flowstone pools, scalloped rims over fluted curtains, white where it is growing and ochre where it has stopped.
 *
 * The people who cut the pans copied it. Each tier follows the hill's own contour at its height (read from the plan's `land`),
 * so every pool is level, its rim bulges downhill in lobes, and its back water meets the slope.
 */

import * as THREE from 'three';
import { land as hill, SHELF, LEVEL } from './terrace-plan.js';
import { relief } from './terrain.js';
import { Assembly, sheet, saltTeeth } from './assembly.js';

/** The hill as drawn, its gully carved. */
const land = (x, z) => hill(x, z) + relief(x, z);

const C = { z: 9, tiers: 21, y0: LEVEL[0] + 0.9 };
/** Each tier's rise over the one below: no two alike. */
const RISE = Array.from({ length: C.tiers }, (_, i) => 0.82 + 0.3 * Math.sin(i * 2.4 + 0.7));
const HIGH = RISE.reduce((a, r) => { a.push(a[a.length - 1] + r); return a; }, [C.y0]);

/** The x at which the hill reaches height y at z. */
function contour(y, z) {
  let lo = SHELF.maxX + 0.6, hi = 176;
  if (land(lo, z) >= y) return lo;
  for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (land(m, z) < y) lo = m; else hi = m; }
  return (lo + hi) / 2;
}

const wob = (z, i, k) => Math.sin(z * (0.31 + k * 0.17) + i * 2.3 + k * 1.7);

export function buildCascade(w) {
  const A = new Assembly(w, 'flowstone');
  for (let i = 0; i < C.tiers; i++) {
    const y = HIGH[i], below = y - (i ? RISE[i - 1] : 1) - 0.5;
    const half = 20 - i * 0.55 + 3.2 * Math.sin(i * 2.7), zc = C.z + 3.2 * Math.sin(i * 1.3), N = Math.round(half * 4.2);
    const back = [], rim = [];
    for (let j = 0; j <= N; j++) {
      const z = zc - half + 2 * half * j / N, e = Math.min(j, N - j) / N * 2;     // 0 at the ends, 1 at the middle
      const g = contour(y, z);
      // Lobes: big pools, and small scallops riding on their rims.
      const big = Math.pow(Math.abs(Math.cos(z * (0.5 + 0.12 * Math.sin(i * 1.1)) + i * 1.7 + 0.9 * wob(z, i, 1))), 0.6), small = Math.pow(Math.abs(Math.cos(z * 1.55 + i * 0.9)), 0.6);
      // The pool reaches most of the way out over the tier below, so the tiers lap like scales and no hill shows between.
      const reach = g - Math.max(SHELF.maxX + 1, contour(below + 0.5, z));
      const out = reach * (0.5 + 0.95 * big + 0.12 * small) * Math.pow(Math.min(1, e * 6), 0.5) - 0.2;     // it draws in to nothing where it meets the hill
      const x = Math.max(SHELF.maxX + 0.95 + 0.25 * big, g - out);
      back.push([g + 0.5, z]);
      rim.push([x, z, e, big * small, big]);
    }
    // The curtain, the lip and the inside of the rim, as one sheet: foot to pool.
    const rows = [[], [], [], [], [], [], [], [], []];
    for (let j = 0; j <= N; j++) {
      const [x, z, e, lobe] = rim[j];
      const gnd = Math.max(land(x, z) - 0.5, below - 0.4), drop = Math.max(0.1, y - gnd);
      const fl = 0.13 * Math.abs(Math.sin(z * 5.1 + i)) + 0.09 * Math.abs(Math.sin(z * 11.3 + i * 3)) + 0.05 * A.rnd();
      const under = 0.22 + 0.5 * lobe;
      const lip = 0.1 + 0.05 * wob(z, i, 3) + 0.03 * A.rnd();
      const S = [[under * 0.9 + fl * 0.4, -drop], [under * 0.75 + fl, -drop * 0.72], [under * 0.55 + fl, -drop * 0.45], [under * 0.25 + fl * 0.8, -drop * 0.2], [fl * 0.25, -0.12], [-0.05, 0.0], [0.03, lip], [0.17, lip * 0.95], [0.32, -0.12]];
      S.forEach(([dx, dy], r) => rows[r].push([x + dx * Math.min(1, e * 8 + 0.2), y + dy, z]));
    }
    const age = i % 6 === 4 ? 0.55 : 0;                                              // a dry tier: ochre and grey
    A.geo('flowstone', sheet(rows, {
      color: (r, j, p) => {
        const t = Math.sin(p[2] * 0.9 + i * 2) * 0.5 + 0.5, wet = r < 4 ? 0.35 : 0;
        const o = Math.min(0.85, age + wet * t * t * 0.9 + (r < 2 ? 0.12 : 0)), k = 0.97 - (r < 2 ? 0.12 : 0) - A.rnd() * 0.05;
        return [k * (1 - o * 0.14), k * (1 - o * 0.32), k * (1 - o * 0.58)];
      }
    }), null, { solid: false });
    // The pool: from the rim's inside back to the slope, pale at the edge, deep blue-green in the middle.
    const M = 4, pool = [];
    for (let q = 0; q <= M; q++) pool.push(rim.map(([x, z], j) => [x + 0.2 + (Math.max(x + 0.3, back[j][0]) - x - 0.2) * q / M, y - 0.015, z]));
    const dry = i % 6 === 4;
    if (dry) A.geo('flowstone', sheet(pool, { plan: true, color: () => { const k = 0.8 + A.rnd() * 0.16; return [k, k * 0.93, k * 0.8]; } }), null, { solid: false });
    else A.geo('poolWater', sheet(pool, { color: (q, j) => { const d = Math.sin(q / M * Math.PI) * Math.min(1, rim[j][2] * 6) * Math.min(1, Math.max(0, rim[j][4] * 1.7 - 0.55)); return [0.86 - 0.62 * d, 0.95 - 0.27 * d, 0.92 - 0.2 * d]; } }), null, { solid: false });
    // Teeth under the fattest lobes.
    for (let j = 4; j < N - 4; j += 5) if (rim[j][3] > 0.62 && A.rnd() < 0.6) saltTeeth(A, rim[j][0] + 0.1, y - 0.15, rim[j][1], 3, 0.6, 0.75, 'flowstoneTooth');
  }
  void THREE;
  return A.done({ walkThrough: true });
}
