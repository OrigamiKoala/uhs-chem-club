/**
 * teeter/dressing.js — What a century of work has bolted, built and grown onto the terrace walls and along the dikes: a dressed
 * portal with a tiled hood at every room's door, battered buttresses, weep spouts with their salt, sluice gates on the kerbs,
 * launders crossing overhead, carts, stores, a loading derrick on the shelf, the raked salt on the drying floor.
 *
 * Whatever stands on the walk brings its collider (`userData.colliders`); whatever hangs over it clears 2.4 m.
 */

import * as THREE from 'three';
import { kitFor } from '../kettle/kit.js';
import { LEVEL, FACE, DIKE_W, KERB_T, PAN, ROOMS, STAIR, DOOR, FLOOR4 } from './terrace-plan.js';
import { Assembly, saltDrape, saltTeeth, saltHeap, tiledSlope, gableRoof } from './assembly.js';
import { barrel, sack, strew } from './things.js';

/** Where brine spills over a wall to the next terrace, [wall, z] (plant.js builds them). */
export const FALLS = [[1, 62], [2, -52], [3, 70], [4, -58], [1, -96], [3, -86], [2, 96]];

const doorZ = r => (r.z[0] + r.z[1]) / 2;
const at = (x, y, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);

/* ------------------------------------------------------------------ the doors */

/** A portal: pilasters on plinths, capitals, a relieving arch over the lintel, and a hood of clay tiles on timber brackets. */
function portal(A, r, i) {
  const F = FACE[r.wall], y = LEVEL[r.wall], z = doorZ(r), out = 0.44, hw = DOOR.w / 2;
  for (const s of [-1, 1]) {
    const c = z + s * (hw + 0.36);
    A.span('coping', F - out - 0.12, F, y - 0.05, y + 0.6, c - 0.42, c + 0.42, { c: 0.04 });
    for (let k = 0; k < 5; k++) A.span('coping', F - out, F, y + 0.6 + k * 0.52, y + 0.6 + (k + 1) * 0.52 - 0.012, c - (k % 2 ? 0.3 : 0.34), c + (k % 2 ? 0.3 : 0.34), { c: 0.03 });
    A.span('coping', F - out - 0.08, F, y + 3.2, y + 3.42, c - 0.4, c + 0.4, { c: 0.03 });
    A.span('coping', F - out - 0.16, F, y + 3.42, y + 3.6, c - 0.48, c + 0.48, { c: 0.04 });
  }
  A.span('coping', F - out + 0.06, F, y + DOOR.top, y + DOOR.top + 0.42, z - hw - 0.1, z + hw + 0.1, { c: 0.03 });
  // The relieving arch: cut stones on a shallow curve over the lintel, the keystone standing out and carved with a pan.
  const R = 3.1, a0 = Math.asin((hw + 0.1) / R), n = 11, cy = y + 3.98 - R * Math.cos(a0);
  for (let k = 0; k < n; k++) { const a = -a0 + 2 * a0 * (k + 0.5) / n, key = k === 5; A.box('coping', [key ? 0.5 : 0.34, key ? 0.72 : 0.52, 2 * (R + 0.26) * a0 / n * 0.985], [F - 0.12, cy + Math.cos(a) * (R + 0.26), z + Math.sin(a) * (R + 0.26)], { taper: ['z', R + 0.26], rot: [a, 0, 0], c: 0.025 }); }
  // The hood.
  const hx = 1.75, hz = hw + 0.95, yw = y + 5.28, ye = y + 4.46, len = Math.hypot(hx, yw - ye), cs = hx / len, sn = (yw - ye) / len;
  tiledSlope(A, { width: 2 * hz, run: len, origin: [F - hx, ye, z - hz], along: [0, 0, 1], up: [cs, sn, 0], n: [-sn, cs, 0], pitch: 0.3, course: 0.42 });
  for (let b = 0; b < 8; b++) { const t0 = b / 8, t1 = (b + 0.96) / 8; A.beam('timberDark', [F - hx + hx * (t0 + t1) / 2, ye - 0.06 + (yw - ye) * (t0 + t1) / 2, z - hz], [F - hx + hx * (t0 + t1) / 2, ye - 0.06 + (yw - ye) * (t0 + t1) / 2, z + hz], [0.03, hx * (t1 - t0)], { solid: false }); }
  for (const s of [-1, 0, 1]) {
    const c = z + s * (hw + 0.36);
    A.beam('timber', [F - hx + 0.06, ye - 0.16, c], [F, yw - 0.16, c], [0.14, 0.16]);
    if (s) { A.beam('timber', [F - out - 0.02, y + 3.62, c], [F - hx + 0.35, ye - 0.14, c], 0.15); A.beam('timber', [F - 0.08, y + 3.6, c], [F - 0.08, yw - 0.1, c], [0.16, 0.16]); }
  }
  A.beam('timber', [F - hx + 0.12, ye - 0.2, z - hz + 0.05], [F - hx + 0.12, ye - 0.2, z + hz - 0.05], [0.14, 0.12]);
  // A stone doorstep mat of salt trodden in, a boot scraper, and what this room's people leave outside.
  A.span('darkSteel', F - 0.7, F - 0.64, y, y + 0.22, z + hw + 0.9, z + hw + 1.3, { solid: false });
  void i;
}

/* ------------------------------------------------------------------ the walls */

/** Anything already standing at a wall, so a buttress is not built on it: doors, the stair, people's posts. */
function wallClear(k, z, pad) {
  if (z > STAIR.z0 - 1.6 - pad && z < STAIR.z1 + 1.8 + pad) return false;
  for (const r of ROOMS) if (r.wall === k && Math.abs(z - doorZ(r)) < 3.1 + pad) return false;
  if (k === 4 && Math.abs(z - 7.75) < 1.4 + pad) return false;
  if (k === 3 && Math.abs(z - 16.25) < 0.9 + pad) return false;                             // the brine sampler's post (`ice-16`)
  if (Math.abs(z + 50) < 2.6 + pad) return false;                                            // the aqueduct
  if (k === 4 && z > 46 - pad && z < 58 + pad) return false;                                // the incline's foot
  if (FALLS.some(([w, q]) => w === k && Math.abs(z - q) < 1.1 + pad)) return false;           // the falls
  return true;
}

function walls(A, cols) {
  for (const k of [1, 2, 3, 4]) {
    const F = FACE[k], y = LEVEL[k], H = 5.5;
    for (let z = -118; z < 120; z += 7.9) {
      const q = z + (A.rnd() - 0.5) * 0.8;
      if (wallClear(k, q, 0.75)) {
        // A battered buttress: a stepped foot, a leaning face, a weathered cap of three stones.
        const w2 = 0.6;
        A.at(F, y, q, Math.PI, () => {
          A.span('masonry', 0, 1.12, -0.3, 0.5, -w2 - 0.12, w2 + 0.12, { c: 0.04 });
          A.slab('masonry', [[0, 0.5], [0.98, 0.5], [0.46, 4.2], [0, 4.2]], w2 * 2, [0, 0, 0]);
          for (let c = 0; c < 3; c++) A.box('coping', [0.36, 0.14, w2 * 2 + 0.1], [0.42 - c * 0.17, 4.25 + c * 0.29, 0], { rot: [0, 0, -1.04], c: 0.02 });
        });
        if (Math.abs(q) < 50) cols.push({ minX: F - 1.12, maxX: F, minZ: q - w2 - 0.12, maxZ: q + w2 + 0.12 });
        if (A.rnd() < 0.5) saltDrape(A, [F - 0.02, y + H - 0.1, q + 1.1], [F - 0.02, y + H - 0.1, q + 3 + A.rnd() * 2], [-1, 0, 0], 1.0 + A.rnd() * 1.6, Math.round(q * 7 + k));
      }
      // Between two buttresses, a weep: a stone spout, the salt that has run from it, a crust at its foot.
      const m = q + 3.95;
      if (!wallClear(k, m, 0.5) || A.rnd() < 0.25) continue;
      const sy = y + 2.5 + A.rnd() * 1.6;
      A.span('coping', F - 0.42, F, sy, sy + 0.3, m - 0.2, m + 0.2, { c: 0.05 });
      // Down the wall from under it: broad where it leaves the stone, then a tail; a thinner one has crept out to either side.
      const run = 1.0 + A.rnd() * 1.2; for (const [o, hw, l, th] of [[0, 0.19, run, 0.10], [-0.24 - A.rnd() * 0.1, 0.13, run * 0.45, 0.05], [0.22 + A.rnd() * 0.12, 0.15, run * 0.6, 0.055]]) saltDrape(A, [F - 0.01, sy + 0.02, m + o - hw], [F - 0.01, sy + 0.02, m + o + hw], [-1, 0, 0], l, Math.round(m * 9 + k + o * 50), { out: th, tail: true });
      saltTeeth(A, F - 0.3, sy, m, 4, 0.24, 0.5);
      saltHeap(A, F - 0.42, y - 0.03, m, 0.62, Math.round(m * 3 + k), { h: 0.24, seg: 12, rings: 3 });
    }
  }
}

/* ------------------------------------------------------------------ the kerbs */

/** A sluice on a kerb: two grooved posts, a head, a board gate half up on its screw, a wheel, a stub of launder into the pan. */
function sluice(A, x, y, z) {
  for (const s of [-1, 1]) A.span('timber', x - 0.12, x + 0.12, y - 0.4, y + 1.75, z + s * 0.62 - 0.1, z + s * 0.62 + 0.1, { c: 0.015 });
  A.span('timber', x - 0.14, x + 0.14, y + 1.75, y + 1.97, z - 0.88, z + 0.88, { c: 0.02 });
  for (let b = 0; b < 3; b++) A.span('timberDark', x - 0.035, x + 0.035, y + 0.32 + b * 0.27, y + 0.58 + b * 0.27, z - 0.52, z + 0.52);
  for (const s of [-0.3, 0.3]) A.span('rusted', x - 0.05, x + 0.05, y + 0.36, y + 1.1, z + s - 0.035, z + s + 0.035, { solid: false });
  A.rod('steel', [x, y + 1.0, z], [x, y + 2.42, z], 0.03, 7);
  const t = new THREE.TorusGeometry(0.27, 0.028, 6, 20); t.rotateX(Math.PI / 2); A.geo('castIron', t, at(x, y + 2.36, z));
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; A.rod('castIron', [x + Math.cos(a) * 0.27, y + 2.36, z + Math.sin(a) * 0.27], [x - Math.cos(a) * 0.27, y + 2.36, z - Math.sin(a) * 0.27], 0.016, 5, { solid: false }); }
  for (const s of [-1, 1]) A.span('timberDark', x - 2.1, x - 0.3, y - 0.32, y + 0.14, z + s * 0.45 - 0.035, z + s * 0.45 + 0.035);
  saltHeap(A, x - 1.5, y + PAN.floor, z + 1.4, 0.7, Math.round(z * 5 + x), { seg: 12, rings: 4 });
}

/** A launder over a dike: a timber trough off the wall's top, on a trestle standing in the pans, dripping where it ends. */
function launder(A, k, z) {
  const F = FACE[k], y = LEVEL[k] + 5.75, x0 = F - 11.5, x1 = F + 1.4;
  const Y = x => y - (x1 - x) * 0.035;
  A.beam('timber', [x0, Y(x0), z], [x1, Y(x1), z], [0.07, 0.8]);
  for (const s of [-1, 1]) A.beam('timber', [x0, Y(x0) + 0.24, z + s * 0.42], [x1, Y(x1) + 0.24, z + s * 0.42], [0.5, 0.06]);
  A.beam('brine', [x0 + 0.05, Y(x0) + 0.2, z], [x1, Y(x1) + 0.2, z], [0.28, 0.76], { solid: false });
  for (let x = x0 + 0.3; x < x1; x += 1.5) { A.span('timberDark', x - 0.05, x + 0.05, Y(x) - 0.14, Y(x) - 0.03, z - 0.6, z + 0.6); for (const s of [-1, 1]) A.span('timberDark', x - 0.05, x + 0.05, Y(x) - 0.14, Y(x) + 0.56, z + s * 0.5 - 0.04, z + s * 0.5 + 0.04); }
  const g = LEVEL[k] + PAN.floor;
  for (const x of [F - DIKE_W - KERB_T - 0.7, x0 + 0.9]) {
    for (const s of [-1, 1]) A.beam('timberDark', [x, g - 0.2, z + s * 1.25], [x, Y(x) - 0.12, z + s * 0.42], 0.2, { c: 0.015 });
    A.beam('timberDark', [x + 0.13, g + 1.2, z - 1.15], [x + 0.13, g + 4.6, z + 0.6], 0.11); A.beam('timberDark', [x - 0.13, g + 1.2, z + 1.15], [x - 0.13, g + 4.6, z - 0.6], 0.11);
    A.span('timberDark', x - 0.09, x + 0.09, g + 2.5, g + 2.68, z - 1.05, z + 1.05);
  }
  for (let q = 0; q < 6; q++) saltTeeth(A, x0 + 0.6 + q * 1.8, Y(x0 + q * 1.8) - 0.06, z, 3, 0.8, 0.5 + A.rnd() * 0.4);
  saltHeap(A, x0 - 0.4, g, z, 1.2, k * 77, { seg: 16, rings: 5, h: 0.95 });
}

/* ------------------------------------------------------------------ carts, stores */

/** A two-wheeled salt cart, its shafts down on a prop, heaped. */
function cart(A, x, y, z, ry, cols, full = true) {
  A.at(x, y, z, ry, () => {
    const h = 0.78;
    for (let b = 0; b < 5; b++) A.span('timber', -0.85, 0.85, h, h + 0.05, -0.5 + b * 0.2 + 0.005, -0.5 + b * 0.2 + 0.195);
    for (const s of [-1, 1]) for (let r = 0; r < 2; r++) A.box('timber', [1.74, 0.2, 0.04], [0, h + 0.17 + r * 0.21, s * (0.53 + r * 0.04)], { rot: [s * 0.18, 0, 0] });
    for (const s of [-1, 1]) for (let r = 0; r < 2; r++) A.box('timber', [0.04, 0.2, 1.06 + r * 0.08], [s * (0.87 + r * 0.02), h + 0.17 + r * 0.21, 0]);
    for (const s of [-1, 1]) {
      A.beam('timberDark', [-0.9, h - 0.06, s * 0.36], [2.1, h - 0.34, s * 0.36], 0.08);
      const w = 0.6, zc = s * 0.72;
      for (const [r, t, m] of [[w, 0.035, 'darkSteel'], [w - 0.05, 0.045, 'timber']]) { const g = new THREE.TorusGeometry(r, t, 6, 26); A.geo(m, g, at(-0.05, w + 0.03, zc)); }
      A.cyl('timberDark', 0.1, 0.1, 0.2, 10, [-0.05, w + 0.03, zc], { rot: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; A.rod('timber', [-0.05 + Math.cos(a) * 0.08, w + 0.03 + Math.sin(a) * 0.08, zc], [-0.05 + Math.cos(a) * (w - 0.06), w + 0.03 + Math.sin(a) * (w - 0.06), zc], 0.022, 5, { solid: false }); }
    }
    A.rod('darkSteel', [-0.05, 0.63, -0.75], [-0.05, 0.63, 0.75], 0.035, 7);
    A.beam('timberDark', [1.5, h - 0.28, 0], [1.6, 0, 0], 0.07);
    if (full) saltHeap(A, 0, h + 0.2, 0, 0.42, Math.round(x * 5 + z), { h: 0.5, seg: 14, rings: 4, lx: 0.38, lz: 0.05 });
  });
  const c = Math.cos(ry), s = Math.sin(ry);
  for (const d of [0, 1.3]) cols.push({ x: x + c * d, z: z - s * d, r: d ? 0.35 : 0.95 });
}

/** Sacks stacked on a pallet, courses turned about, `n` courses high. */
function sackStack(A, x, y, z, ry, n, cols) {
  A.at(x, y, z, ry, () => {
    for (let b = 0; b < 5; b++) A.span('timber', -0.95, 0.95, 0.1, 0.14, -0.66 + b * 0.28, -0.66 + b * 0.28 + 0.22);
    for (const o of [-0.8, 0, 0.8]) A.span('timberDark', o - 0.05, o + 0.05, 0, 0.1, -0.66, 0.68);
    for (let k = 0; k < n; k++) for (let i = 0; i < 6; i++) {
      const t = k % 2, px = t ? -0.62 + (i % 3) * 0.62 : (i % 2 ? 0.46 : -0.46), pz = t ? (i < 3 ? -0.36 : 0.36) : -0.44 + Math.floor(i / 2) * 0.45;
      sack(A, [0.9, 0.25, 0.46], new THREE.Matrix4().makeRotationY((t ? Math.PI / 2 : 0) + (A.rnd() - 0.5) * 0.14).setPosition(px, 0.255 + k * 0.215, pz));
    }
  });
  cols.push({ x, z, r: 1.05 });
}

/** The loading derrick: a mast on a stepped stone, stayed by two timbers, a jib with its fall and a net of sacks. */
function derrick(A, x, y, z, cols) {
  A.at(x, y, z, 0, () => {
    A.box('masonry', [2.0, 0.5, 2.0], [0, 0.2, 0], { c: 0.05 }); A.box('coping', [1.5, 0.3, 1.5], [0, 0.6, 0], { c: 0.05 });
    A.rod('timber', [0, 0.7, 0], [0, 8.2, 0], 0.2, 12, { r2: 0.15 });
    for (const yy of [1.2, 4.6, 7.8]) A.cyl('darkSteel', 0.23, 0.23, 0.12, 12, [0, yy, 0], { solid: false });
    const tip = [-5.6, 8.9, 1.9];
    A.rod('timber', [-0.2, 1.7, 0.06], tip, 0.14, 10, { r2: 0.1 });
    A.rod('rubber', [0, 8.1, 0], tip, 0.025, 5, { solid: false });
    for (const [bx, bz] of [[3.4, -2.6], [2.8, 3.2]]) A.beam('timber', [bx, 0, bz], [0.05, 7.4, 0.05], 0.2, { c: 0.015 });
    A.cyl('castIron', 0.17, 0.17, 0.14, 14, tip, { rot: [Math.PI / 2, 0.3, 0] });
    A.rod('rubber', [tip[0], tip[1] - 0.1, tip[2]], [tip[0], 4.6, tip[2]], 0.025, 5, { solid: false });
    A.cyl('castIron', 0.13, 0.05, 0.4, 10, [tip[0], 4.5, tip[2]]);
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.6; A.rod('rubber', [tip[0], 4.35, tip[2]], [tip[0] + Math.cos(a) * 0.75, 3.35, tip[2] + Math.sin(a) * 0.55], 0.018, 4, { solid: false }); }
    for (let i = 0; i < 5; i++) sack(A, [0.9, 0.28, 0.5], at(tip[0] + (i - 2) * 0.12, 3.0 + Math.floor(i / 2) * 0.22, tip[2] + (i % 2 ? 0.25 : -0.25), i));
    // The winch at the mast's foot.
    for (const s of [-1, 1]) A.slab('castIron', [[-0.5, 0], [0.5, 0], [0.14, 1.0], [-0.14, 1.0]], 0.08, [-0.2, 0.75, 0.95 + s * 0.42]);
    A.cyl('timberDark', 0.2, 0.2, 0.74, 14, [-0.2, 1.5, 0.95], { rot: [Math.PI / 2, 0, 0] });
    A.rod('darkSteel', [-0.2, 1.5, 1.35], [0.2, 1.5, 1.35], 0.025, 6); 
  });
  cols.push({ x, z, r: 1.45 }, { x: x + 3.1, z: z - 2.4, r: 0.4 }, { x: x + 2.6, z: z + 2.9, r: 0.4 }, { x: x - 0.2, z: z + 1.1, r: 0.6 });
}

/** The packers' shelter against the shelf's east bank: posts, a tiled lean-to, a bench of scales, stores under it. */
function shelter(A, cols) {
  const x0 = 90.6, x1 = 94.8, z0 = 25.6, z1 = 35.8, y = LEVEL[0];
  for (const z of [z0 + 0.2, (z0 + z1) / 2, z1 - 0.2]) {
    A.box('coping', [0.5, 0.35, 0.5], [x0 + 0.2, y + 0.15, z], { c: 0.04 });
    A.beam('timber', [x0 + 0.2, y + 0.3, z], [x0 + 0.2, y + 2.95, z], 0.2, { c: 0.02 });
    A.beam('timber', [x1 - 0.1, y, z], [x1 - 0.1, y + 4.1, z], 0.2, { c: 0.02 });
    A.beam('timber', [x0 - 0.5, y + 2.86, z], [x1, y + 4.16, z], [0.18, 0.14]);
    for (const s of [-1, 1]) if (z + s * 1.1 > z0 && z + s * 1.1 < z1) A.beam('timber', [x0 + 0.2, y + 2.1, z], [x0 + 0.2, y + 2.85, z + s * 0.8], 0.11);
    cols.push({ x: x0 + 0.2, z, r: 0.28 });
  }
  A.beam('timber', [x0 + 0.2, y + 2.98, z0 - 0.3], [x0 + 0.2, y + 2.98, z1 + 0.3], [0.2, 0.16]);
  const run = Math.hypot(x1 - x0 + 0.7, 1.45), cs = (x1 - x0 + 0.7) / run, sn = 1.45 / run;
  tiledSlope(A, { width: z1 - z0 + 0.8, run, origin: [x0 - 0.6, y + 2.98, z0 - 0.4], along: [0, 0, 1], up: [cs, sn, 0], n: [-sn, cs, 0] });
  for (let b = 0; b < 12; b++) { const t = (b + 0.5) / 12; A.beam('timberDark', [x0 - 0.6 + cs * run * t, y + 2.92 + sn * run * t, z0 - 0.35], [x0 - 0.6 + cs * run * t, y + 2.92 + sn * run * t, z1 + 0.35], [0.03, 0.4], { solid: false }); }
  for (let i = 0; i < 3; i++) sack(A, [0.9, 0.3, 0.55], at(93.6, y + 0.15 + (i > 1 ? 0.27 : 0), z0 + 1 + (i % 2) * 0.6, 1.5));
  for (const [x, z] of [[94.2, 29.4], [94.15, 30.1], [93.5, 29.8], [94.2, 34.9]]) barrel(A, x, y, z);
  A.span('timber', 92.9, 93.9, y + 0.82, y + 0.9, 31.6, 34.0, { c: 0.01 });
  for (const x of [93.0, 93.8]) for (const z of [31.75, 33.85]) A.span('timberDark', x - 0.05, x + 0.05, y, y + 0.82, z - 0.05, z + 0.05);
  A.rod('brass', [93.4, y + 0.9, 32.7], [93.4, y + 1.6, 32.7], 0.03, 8); A.rod('brass', [93.4, y + 1.55, 32.2], [93.4, y + 1.55, 33.2], 0.016, 6);
  for (const z of [32.2, 33.2]) { A.lathe('brass', [[0.02, 0], [0.16, 0.03], [0.19, 0.07]], 14, [93.4, y + 1.12, z], { solid: false }); for (let i = 0; i < 3; i++) A.rod('darkSteel', [93.4 + Math.cos(i * 2.1) * 0.18, y + 1.18, z + Math.sin(i * 2.1) * 0.18], [93.4, y + 1.55, z], 0.006, 3, { solid: false }); }
  cols.push({ minX: 92.8, maxX: 95, minZ: z0 + 0.4, maxZ: 35.4 });
}

/** Clay tiles over the weir houses' boarded roofs (`terrain.js` lays the boards), with ridge tiles, a finial and a ridge lantern. */
function weirRoofs(A) {
  for (const r of ROOMS) {
    if (!r.ridge) continue;
    const v = A.w.plan.volumes.find(q => q.kind === 'room' && q.room.id === r.id).rect, T = 0.6, x0 = v.minX - 1 - 0.4, x1 = v.maxX + T + 0.4, z0 = v.minZ - T - 0.4, z1 = v.maxZ + T + 0.4, eave = LEVEL[r.wall] + r.top, ridge = LEVEL[r.wall] + r.ridge;
    if (r.shell === 'gable') {
      const mz = (z0 + z1) / 2, half = (z1 - z0) / 2, run = Math.hypot(half, ridge - eave), cs = half / run, sn = (ridge - eave) / run;
      for (const s of [-1, 1]) tiledSlope(A, { width: x1 - x0, run: run + 0.1, origin: [x0, eave + 0.15, mz + s * half], along: [1, 0, 0], up: [0, sn, -s * cs], n: [0, cs, s * sn], pitch: 0.48, course: 0.72 });
      for (let a = x0; a < x1 - 0.2; a += 0.5) A.rod('tileRoof', [a, ridge + 0.2, mz], [Math.min(x1, a + 0.56), ridge + 0.23, mz], 0.19, 8, { r2: 0.16, tint: [0.9, 0.87, 0.83], solid: false });
    } else {
      const w = x1 - x0, run = Math.hypot(w, ridge - eave), cs = w / run, sn = (ridge - eave) / run;
      tiledSlope(A, { width: z1 - z0, run, origin: [x0, eave + 0.15, z0], along: [0, 0, 1], up: [cs, sn, 0], n: [-sn, cs, 0], pitch: 0.48, course: 0.72 });
      for (let a = z0; a < z1 - 0.2; a += 0.5) A.rod('tileRoof', [x1 - 0.05, ridge + 0.2, a], [x1 - 0.05, ridge + 0.23, Math.min(z1, a + 0.56)], 0.19, 8, { r2: 0.16, tint: [0.9, 0.87, 0.83], solid: false });
    }
  }
}

function shelfStores(A, cols) {
  const y = LEVEL[0];
  sackStack(A, 79.2, y, 42.4, 0.04, 5, cols); sackStack(A, 81.7, y, 42.3, -0.06, 6, cols); sackStack(A, 84.2, y, 42.5, 0.05, 3, cols);
  for (const [x, z] of [[73.2, 43.2], [74.0, 43.3], [73.7, 42.5], [74.7, 42.7]]) { barrel(A, x, y, z); cols.push({ x, z, r: 0.34 }); }
  barrel(A, 73.7, y + 0.88, 43.0);
  cart(A, 76.6, y, 38.9, 2.7, cols);
  derrick(A, 88.6, y, 40.2, cols);
  shelter(A, cols);
  // (the north-east corner, clear of the ship: it needs x 70 to 88, z -19 to 28 to set down, and moves if it is not open)
  saltHeap(A, 92.0, y, -20.4, 2.4, 411); saltHeap(A, 92.6, y, -16.2, 1.6, 412); cols.push({ x: 92.0, z: -20.4, r: 2.2 }, { x: 92.6, z: -16.2, r: 1.45 });
  cart(A, 92.2, y, -12.2, 1.7, cols, false);
  // Sawn timber for the works, stickered to dry.
  for (let l = 0; l < 5; l++) { for (let i = 0; i < 5; i++) A.span('timber', 65.2, 70.4 - A.rnd() * 0.3, y + 0.14 + l * 0.22, y + 0.3 + l * 0.22, -22.6 + i * 0.36, -22.34 + i * 0.36); for (const x of [65.8, 67.8, 69.7]) A.span('timberDark', x - 0.05, x + 0.05, y + 0.08 + l * 0.22, y + 0.14 + l * 0.22, -22.65, -20.85); }
  cols.push({ minX: 65.1, maxX: 70.5, minZ: -22.7, maxZ: -20.8 });
}

/** Long rakes and paddles leaning on a wall. */
function rakes(A, x, y, z, n) {
  for (let i = 0; i < n; i++) {
    const q = z + i * 0.32, l = 2.3 + A.rnd() * 0.5, b = [x - 0.62, y + 0.04, q], t = [x - 0.03, y + l, q + (A.rnd() - 0.5) * 0.3];
    A.rod('timber', b, t, 0.022, 6);
    const h = [b[0] + (t[0] - b[0]) * 0.02, b[1] + 0.06, b[2]];
    A.box('timberDark', [0.05, 0.2, 0.62], h, { rot: [0, 0, -0.25] });
  }
}

/* ------------------------------------------------------------------ the drying floor */

/** Salt laid out to dry: raked cones along the parapet, a cart, the rakes. All clear of the Tipper's ground. */
function dryingFloor(A, cols) {
  const y = LEVEL[4];
  for (const [x, z, r] of [[-61.3, 5.4, 2.7], [-61.0, 11.0, 2.3], [-61.3, 17.0, 3.0], [-61.4, 23.0, 2.4], [-61.5, 28.2, 2.0], [-61.4, -0.4, 2.1]]) { saltHeap(A, x, y, z, r, Math.round(z * 10 + 900), { seg: 24, rings: 6 }); cols.push({ x, z, r: r * 0.92 }); }
  cart(A, -58.2, y, 34.0, 2.2, cols);
  rakes(A, FLOOR4.maxX, y, 21.5, 5); cols.push({ minX: -44.75, maxX: -44, minZ: 21.2, maxZ: 23.1 });
}

export function buildDressing(w) {
  const A = new Assembly(w, 'dressing', { cell: 130 });
  const cols = [];
  ROOMS.forEach((r, i) => {
    portal(A, r, i);
    const F = FACE[r.wall], z = doorZ(r);
    for (const s of [-1, 1]) cols.push({ minX: F - 0.6, maxX: F, minZ: z + s * 2.16 - 0.46, maxZ: z + s * 2.16 + 0.46 });
  });
  walls(A, cols);
  weirRoofs(A);
  for (const k of [1, 2, 3]) {
    const x = FACE[k] - DIKE_W - KERB_T / 2, y = LEVEL[k];
    for (const z of [23.5, 8.5, -7.0, k === 3 ? -29.4 : -36, 62, 90]) sluice(A, x, y, z);
    const north = k === 2 ? -12 : -6.5;
    rakes(A, FACE[k], y, k === 1 ? 9.6 : k === 2 ? 1.2 : 11.2, 4);
    cols.push({ minX: FACE[k] - 0.75, maxX: FACE[k], minZ: (k === 1 ? 9.6 : k === 2 ? 1.2 : 11.2) - 0.35, maxZ: (k === 1 ? 9.6 : k === 2 ? 1.2 : 11.2) + 1.35 });
    cart(A, FACE[k] - 4.9, y, k === 2 ? 23.6 : 8.9, 1.6 + k * 0.1, cols, k !== 2);
    void north;
  }
  launder(A, 1, 12.9); launder(A, 2, 4.0); launder(A, 3, 14.2);
  shelfStores(A, cols);
  dryingFloor(A, cols);
  strew(A, cols, k => FACE[k], k => LEVEL[k]);
  void gableRoof;
  const g = A.done();
  g.userData.colliders = cols;
  return g;
}

/** A lamp under every hood, hung from its middle rafter. In a group of its own, which the world bakes. */
export function buildDoorLamps(w) {
  const k = kitFor(w), g = new THREE.Group();
  g.name = 'door-lamps';
  for (const r of ROOMS) k.pendant(g, FACE[r.wall] - 1.0, LEVEL[r.wall] + 3.7, doorZ(r), LEVEL[r.wall] + 4.66, { intensity: 8, distance: 11 });
  g.userData.colliders = [];
  return g;
}
