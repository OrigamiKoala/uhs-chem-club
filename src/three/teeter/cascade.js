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
import { Assembly, sheet } from './assembly.js';
import { fbm } from '../materials/pbr-kit.js';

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

/** Ridges and gutters down a curtain: sharp-crested, unevenly spaced, wandering a little as they fall. */
const crest = (z, k, seed) => 1 - 2 * Math.min(1, Math.abs(fbm(z * k + 31.7, seed * 1.37 + 5.1, { octaves: 2, period: 4096, seed: 71 }) - 0.5) * 5.5);
const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/** The rows of a curtain, as shares of its fall: close together at the lip, where the light catches. */
const FALL = [1, 0.84, 0.68, 0.53, 0.39, 0.27, 0.17, 0.09, 0.035];

export function buildCascade(w) {
  const A = new Assembly(w, 'flowstone');
  const step = w.lite ? 0.42 : 0.12;
  for (let i = 0; i < C.tiers; i++) {
    const y = HIGH[i], below = y - (i ? RISE[i - 1] : 1) - 0.5;
    const half = 20 - i * 0.55 + 3.2 * Math.sin(i * 2.7), zc = C.z + 3.2 * Math.sin(i * 1.3), N = Math.round(half * 2 / (step * (1 + i * 0.05)));
    // How long since brine last ran over each stretch of a tier: white where it runs, ochre and grey where it has moved on.
    const dry = i % 6 === 4, age = z => Math.min(1, (dry ? 0.75 : 0) + smooth(0.52, 0.72, fbm(z * 0.16 + i * 7.3, i * 3.1, { octaves: 2, period: 4096, seed: 72 })) * 0.8);
    const back = [], rim = [];
    for (let j = 0; j <= N; j++) {
      const z = zc - half + 2 * half * j / N, e = Math.min(j, N - j) / N * 2;     // 0 at the ends, 1 at the middle
      const g = contour(y, z);
      // Each pool bellies out between two cusps; its rim is scalloped again, and each scallop again, to the width of a hand.
      const lobe = (k, p, q) => Math.pow(Math.abs(Math.cos(z * k + p)), q);
      const big = lobe(0.5 + 0.12 * Math.sin(i * 1.1), i * 1.7 + 0.9 * wob(z, i, 1), 0.55), mid = lobe(1.45, i * 0.9 + 0.7 * wob(z, i, 2), 0.55), small = lobe(4.6, i * 2.1 + wob(z, i, 4), 0.7);
      const reach = g - Math.max(SHELF.maxX + 1, contour(below + 0.5, z));
      const out = reach * (0.42 + 0.78 * big + 0.24 * mid) * Math.pow(Math.min(1, e * 6), 0.5) + 0.10 * small - 0.25;     // it draws in to nothing where it meets the hill
      const x = Math.max(SHELF.maxX + 1.0 + 1.5 * (1 - big) + 0.45 * (1 - mid) + 0.10 * (1 - small), g - out);
      back.push([g + 0.5, z]);
      rim.push([x, z, e, big * mid, big, small]);
    }
    // The curtain, the lip and the inside of the rim, as one sheet: foot to pool.
    const rows = FALL.map(() => []).concat([[], [], [], [], []]);
    for (let j = 0; j <= N; j++) {
      const [x, z, e, lobe, , small] = rim[j], k = Math.min(1, e * 8 + 0.2);
      const gnd = Math.max(land(x, z) - 0.5, below - 0.4), drop = Math.max(0.1, y - gnd);
      const under = 0.22 + 0.42 * lobe, lip = 0.07 + 0.03 * wob(z, i, 3) + 0.035 * small;
      FALL.forEach((f, r) => {
        const zz = z + f * 0.25, flute = crest(zz, 1.3, i) * 0.13 + crest(zz, 3.3, i + 40) * 0.085, grow = smooth(0, 0.22, f);
        // Undercut a little below the lip, then swelling to its foot where the drips land.
        const dx = under * (f * 1.5 - 0.4 * Math.sin(f * Math.PI)) + flute * grow * (0.6 + 0.8 * f) + 0.05 * Math.sin(f * drop * 9 + j * 0.3) * grow;
        rows[r].push([x + dx * k, y - drop * f, z]);
      });
      [[-0.045, 0.0], [-0.035, lip * 0.75], [0.03, lip], [0.10, lip * 0.8], [0.17, -0.14]].forEach(([dx, dy], q) => rows[FALL.length + q].push([x + dx * k, y + dy, z]));
    }
    const paint = (r, j, p) => {
        const f = r < FALL.length ? FALL[r] : 0, old = age(p[2]), streak = smooth(0.42, 0.75, fbm(p[2] * 1.7 + 9, p[1] * 0.12 + i, { octaves: 2, period: 4096, seed: 73 })) * (0.25 + 0.75 * f);
        const o = Math.min(0.9, old * 0.75 + streak * 0.55), k = (0.98 - 0.30 * old - 0.14 * f - 0.10 * streak) * (0.95 + A.rnd() * 0.05);
        return [k * (1 - o * 0.10), k * (1 - o * 0.27), k * (1 - o * 0.50)];
      }, some = [0, 2, 4, 6, 7, 9, 11, 13], every = row => row.filter((q, j) => j % 4 === 0 || j === row.length - 1);
    A.geo('flowstone', sheet(rows, { color: paint }), null, { solid: false, plain: () => sheet(some.map(r => every(rows[r])), { color: (r, j, p) => paint(some[r], j, p) }) });
    // The pool: from the rim's inside back to the slope, white shallows, blue-green where it is deep. A dry one is a floor of cracked crust.
    const M = 5, pool = [];
    for (let q = 0; q <= M; q++) pool.push(rim.map(([x, z], j) => [x + 0.10 + (Math.max(x + 0.3, back[j][0]) - x - 0.10) * q / M, y - 0.02, z]));
    if (dry) A.geo('flowstone', sheet(pool, { plan: true, color: () => { const k = 0.72 + A.rnd() * 0.1; return [k, k * 0.9, k * 0.74]; } }), null, { solid: false });
    else A.geo('poolWater', sheet(pool, { color: (q, j) => { const d = Math.sin(Math.pow(q / M, 0.8) * Math.PI) * Math.min(1, rim[j][2] * 6) * Math.min(1, Math.max(0, rim[j][4] * 1.7 - 0.4)); return [0.70 - 0.55 * d, 0.84 - 0.34 * d, 0.80 - 0.27 * d]; } }), null, { solid: false });
    // Stalactites in rows under the fattest lobes, where the lip overhangs.
    for (let j = 2; j < N - 2; j += w.lite ? 3 : 2) { const q = rim[j]; if (q[3] > 0.62 && q[2] > 0.1 && A.rnd() < 0.55) { const h = 0.12 + A.rnd() ** 2 * 0.6, r = 0.018 + h * 0.05; A.cyl('flowstoneTooth', r, 0.004, h, 6, [q[0] + 0.03 + A.rnd() * 0.06, y - 0.05 - h / 2, q[1]], { open: true, solid: false }); } }
  }
  void THREE;
  return A.done({ walkThrough: true });
}
