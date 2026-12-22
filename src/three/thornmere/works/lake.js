/**
 * thornmere/works/lake.js — The heavy plant, on piles out in the tar where nobody walks: the towers that boil the tar apart, the tank yards,
 * the dredger that lifts it from the lake bed, the pipe bridges between them, the cableway. A piece's frame here has y 0 at the tar.
 */

import * as THREE from 'three';
import { TAR_LEVEL, LAKE_BED, MOUNDS, yardOf, yardToWorld } from '../site-plan.js';
import { Piece, worksKit, jit, TAU } from './kit.js';

const BED = LAKE_BED - TAR_LEVEL - 0.4;
const FLAT = [Math.PI / 2, 0, 0];
const afloat = (w, name, x, z, yaw = 0) => { const P = new Piece(w, name, { x, z, yaw, y: TAR_LEVEL }); return { P, K: worksKit(w), M: w.M, g: P.g, d: P.d }; };
/** A place on a mound's shoulder, `r` metres out toward (x, z). */
export const shoulder = (m, x, z, r) => { const c = MOUNDS[m], L = Math.hypot(x - c.x, z - c.z); return [c.x + ((x - c.x) / L) * r, c.z + ((z - c.z) / L) * r]; };

/** Where a point of a turned piece is in the world. */
const put = (x, z, yaw, lx, lz) => [x + lx * Math.cos(yaw) + lz * Math.sin(yaw), z - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
const TANKS = [-24, -44.4, 1.35];

/* The three towers: hot tar goes in low, each kind of vapour is drawn off at its own height. */
export const TOWERS = [33, -26];
export function towers(w) {
  const { P, K, M, g, d } = afloat(w, 'towers', ...TOWERS); const Y = 1.7;
  // A slab of concrete on piles.
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) K.cyl(g, [0.34, 0.38, Y - BED - 0.4, 14], M.concrete, [-7.2 + i * 2.88, (Y + BED - 0.4) / 2, -4.9 + j * 3.27]);
  K.box(g, [16, 0.55, 11.6], M.concrete, [0, Y - 0.28, 0]); K.box(g, [16.3, 0.2, 0.3], M.rusted, [0, Y - 0.1, 5.9]); K.box(g, [16.3, 0.2, 0.3], M.rusted, [0, Y - 0.1, -5.9]);
  const T = [[-4.6, -1.6, 1.55, 26], [0.2, -2.2, 1.2, 20.5], [4.1, -1.8, 0.95, 15.5]];
  T.forEach(([x, z, r, h], t) => {
    K.turned(g, [[r + 0.7, 0], [r + 0.7, 0.4], [r + 0.5, 0.5], [r + 0.12, 2.1], [r + 0.12, 2.2]], M.concrete, [x, Y, z], 32);
    // Shell courses, lapped, some patched with newer plate, riveted at every lap; a dished head.
    const n = Math.round(h / 2.6), hc = (h - 2.2) / n;
    for (let i = 0; i < n; i++) { const y = Y + 2.2 + i * hc, q = r + (i % 2) * 0.02; K.turned(g, [[q, 0], [q, hc]], jit(i, t + 3) > 0.72 ? M.rusted : i % 3 === 1 ? M.darkSteel : M.steel, [x, y, z], 36, true, 0.008); K.bar(g, [x, y - 0.09, z], [x, y + 0.09, z], r + 0.045, M.darkSteel, { seg: 36 }); }
    K.turned(g, [[r + 0.02, 0], [r * 0.93, r * 0.24], [r * 0.66, r * 0.46], [r * 0.3, r * 0.57], [0.3, r * 0.58], [0.3, r * 0.58 + 0.5], [0.4, r * 0.58 + 0.5], [0.4, r * 0.58 + 0.6], [0, r * 0.58 + 0.62]], M.darkSteel, [x, Y + h, z], 32);
    // Ring platforms where the draws come off, one ladder between each pair, on alternate sides.
    const levels = Array.from({ length: t === 0 ? 4 : 3 }, (_, i, a = t === 0 ? 4 : 3) => Y + 2.2 + ((h - 3.6) * (i + 1)) / a);
    levels.forEach((y, i) => { K.gallery(g, g, [x, y, z], r + 0.06, r + 1.05, { mat: M.darkSteel }); const a = i % 2 ? 0.6 : -0.6, y0 = i ? levels[i - 1] : Y; K.ladder(g, [x + Math.sin(a) * (r + 0.26), y0, z + Math.cos(a) * (r + 0.26)], y - y0 + 0.9, a); K.turned(g, [[0.36, 0], [0.36, 0.2], [0.44, 0.2], [0.44, 0.28], [0, 0.3]], M.rusted, [x + Math.sin(a + 1.4) * (r - 0.02), y + 0.9, z + Math.cos(a + 1.4) * (r - 0.02)], 16).rotation.set(Math.PI / 2, 0, -(a + 1.4), 'YXZ'); });
    // The draws, down the front of the tower to the rack.
    levels.slice(0, 3).forEach((y, i) => { const px = x - 0.55 + i * 0.5, zz = z + r + 1.2 + i * 0.22; K.run(g, [[px, y - 0.5, z + r * 0.9], [px, y - 0.5, zz], [px, Y + 4.05 + i * 0.32, zz], [px, Y + 4.05 + i * 0.32, 3.4 + i * 0.4]], 0.09, i === 1 ? M.copper : M.rusted, { every: 3.2, seg: 10 }); });
  });
  // The vapour main from the tallest head, over and down to the condenser: a long drum on saddles, water boxes at its ends.
  const top = Y + 26 + 1.55 * 0.58 + 0.6; K.run(g, [[-4.6, top, -1.6], [-4.6, top + 1.0, -1.6], [-7.1, top + 1.0, -1.6], [-7.1, Y + 7.3, -1.6], [-7.1, Y + 7.3, 2.6], [-5.6, Y + 7.3, 2.6]], 0.3, M.steel, { every: 4.4, seg: 18 });
  const drum = [-1.4, Y + 7.1, 2.9]; K.cyl(g, [0.85, 0.85, 7.4, 36], M.copper, drum, [0, 0, Math.PI / 2]); for (const e of [-1, 1]) { K.disc(g, [0.98, 0.98, 0.14, 36], M.darkSteel, [drum[0] + e * 3.7, drum[1], drum[2]], [0, 0, Math.PI / 2], true); K.turned(g, [[0.85, 0], [0.8, 0.22], [0.55, 0.42], [0, 0.5]], M.darkSteel, [drum[0] + e * 3.76, drum[1], drum[2]], 32).rotation.z = -e * Math.PI / 2; }
  for (const x of [-4.4, 1.6]) { for (const z of [1.9, 3.9]) K.spar(g, [drum[0] + x + 1.4, Y, z], [drum[0] + x + 1.4, Y + 6.2, z], [0.22, 0.24], M.darkSteel); K.box(g, [0.3, 0.7, 2.4], M.darkSteel, [drum[0] + x + 1.4, Y + 6.2, 2.9]); K.spar(g, [drum[0] + x + 1.4, Y + 0.3, 1.9], [drum[0] + x + 1.4, Y + 5.6, 3.9], [0.1, 0.1], M.darkSteel, false); }
  // The rack along the front, and what it feeds: two receivers and a pump on its bed.
  for (const x of [-6.4, -2.4, 1.6, 5.6]) { for (const z of [3.3, 5.0]) K.spar(g, [x, Y, z], [x, Y + 4.5, z], [0.18, 0.2], M.rusted); for (const y of [Y + 3.85, Y + 4.5]) K.spar(g, [x, y, 3.1], [x, y, 5.2], [0.16, 0.18], M.rusted); }
  for (const [z, y, r, m] of [[3.5, 4.05, 0.12, M.rusted], [3.95, 4.05, 0.12, M.copper], [4.45, 4.1, 0.17, M.darkSteel], [3.7, 4.68, 0.1, M.rusted], [4.4, 4.74, 0.16, M.steel]]) K.run(g, [[-7.4, Y + y, z], [6.9, Y + y, z]], r, m, { every: 3.4 });
  K.tank(g, d, [6.4, Y, 2.6], { r: 1.05, h: 2.9, courses: 2, seg: 36 }); K.tank(g, d, [6.4, Y, -4.2], { r: 1.2, h: 3.6, courses: 3, seg: 36 });
  K.cyl(g, [0.3, 0.3, 2.9, 24], M.darkSteel, [-7.55, Y + 4.1, 3.9], FLAT); for (const e of [-1, 1]) K.disc(g, [0.4, 0.4, 0.1, 24], M.rusted, [-7.55, Y + 4.1, 3.9 + e * 1.45], FLAT);
  // The control cabin, its windows lit, up on posts with a stair.
  const C = [-6.0, Y + 2.5, -4.3]; for (const x of [-1.2, 1.2]) for (const z of [-0.95, 0.95]) K.spar(g, [C[0] + x, Y, C[2] + z], [C[0] + x, C[1], C[2] + z], [0.16, 0.16], M.darkSteel);
  K.box(g, [3.2, 0.16, 2.8], M.darkSteel, [C[0], C[1], C[2]]); for (const e of [-1, 1]) { K.board(g, [2.9, 2.3, 0.05], M.sheet, [C[0], C[1] + 1.2, C[2] + e * 1.22]); K.board(g, [0.05, 2.3, 2.4], M.sheet, [C[0] + e * 1.45, C[1] + 1.2, C[2]]); for (const q of [-0.7, 0.7]) { K.board(g, [0.9, 0.8, 0.03], M.lantern, [C[0] + q, C[1] + 1.45, C[2] + e * 1.255], null, false); K.board(g, [0.05, 0.86, 0.05], M.darkSteel, [C[0] + q, C[1] + 1.45, C[2] + e * 1.27], null, false); K.board(g, [1.04, 0.07, 0.09], M.darkSteel, [C[0] + q, C[1] + 1.02, C[2] + e * 1.27], null, false); } }
  K.board(g, [3.6, 0.05, 1.75], M.sheet, [C[0], C[1] + 2.66, C[2] - 0.78], [-0.2, 0, 0], true, 0.4); K.board(g, [3.6, 0.05, 1.75], M.sheet, [C[0], C[1] + 2.66, C[2] + 0.78], [0.2, 0, 0], true, 0.4);
  // The flare: a thin stack of its own beyond the slab, stayed by wires, its tip burning.
  const F = [11.4, -4.2]; K.cyl(g, [0.6, 0.7, 2.6 - BED, 16], M.concrete, [F[0], (2.0 + BED) / 2, F[1]]); K.cyl(g, [0.19, 0.27, 27, 18], M.rusted, [F[0], 15.4, F[1]]); K.disc(g, [0.34, 0.2, 0.7, 18], M.darkSteel, [F[0], 29.1, F[1]]); K.turned(g, [[0.28, 0], [0.24, 0.1], [0, 0.16]], M.ember, [F[0], 29.42, F[1]], 14, false); K.ladder(g, [F[0] + 0.32, 2.4, F[1]], 26, Math.PI / 2);
  K.run(g, [[6.9, Y + 4.74, 4.4], [9.4, Y + 4.74, 4.4], [9.4, Y + 4.74, F[1]], [F[0] - 0.2, Y + 4.74, F[1]]], 0.13, M.steel, { every: 2.4 }); for (const a of [0.35, 1.65, 2.85]) { K.bar(g, [F[0], 22, F[1]], [F[0] + Math.sin(a) * 6.5, 0.2, F[1] + Math.cos(a) * 6.5], 0.018, M.darkSteel, { seg: 5 }); K.cyl(g, [0.22, 0.26, 1.2 - BED, 12], M.timberDark, [F[0] + Math.sin(a) * 6.5, BED / 2 + 0.2, F[1] + Math.cos(a) * 6.5]); }
  K.rail(g, [[-7.9, Y, 5.7], [7.9, Y, 5.7], [7.9, Y, -5.7], [-7.9, Y, -5.7], [-7.9, Y, 5.7]], { every: 2.6 }); K.ladder(g, [2.6, BED + 1.3, 6.12], Y - BED - 0.4, 0);
  return P;
}

/* Three vats cut from hollow trunks, hooped, on one deck; the oldest storage in the works. */
const TRUNKS = [28.9, 42.7, 0.55];
export function trunkTanks(w) {
  const { P, K, M, g, d } = afloat(w, 'trunk-tanks', ...TRUNKS); const Y = 1.2; K.deck(g, d, 9.4, 8.2, Y, { step: 2.6, foot: BED + 0.2 });
  for (const [x, z, r, h, s] of [[-2.35, -1.7, 1.95, 5.4, 0x31], [2.3, -1.75, 1.75, 4.6, 0x32], [0.1, 2.05, 1.7, 5.0, 0x33]]) { K.tun(g, [x, Y, z], { r, h, seed: s, hoops: 5, cols: 40, rows: 10 }); K.ladder(d, [x + (r * 1.04 + 0.22) * Math.sign(x || 1), Y, z], h + 0.6, Math.PI / 2 * Math.sign(x || 1)); }
  K.run(g, [[-2.3, Y + 0.75, 0.2], [-2.3, Y + 0.75, 0.85], [-4.2, Y + 0.75, 0.85], [-4.2, Y + 2.7, 0.85], [-4.2, Y + 2.7, -4.6]], 0.13, M.copper, { every: 2 }); K.run(g, [[1.5, Y + 0.75, 3.55], [3.6, Y + 0.75, 3.55], [3.6, Y + 0.75, 0.1], [2.4, Y + 0.75, -0.0]], 0.11, M.rusted, { every: 2 }); K.valve(d, [-3.2, Y + 0.75, 0.85], 0.13); K.valve(d, [3.6, Y + 0.75, 1.8], 0.11);
  K.rail(d, [[-4.5, Y, 3.9], [4.5, Y, 3.9], [4.5, Y, -3.9], [-3.6, Y, -3.9]]); for (const [x, z] of [[-3.7, 3.2], [-2.9, 3.4], [-3.4, 2.4]]) K.cask(g, [x, Y + 0.49, z]); K.crate(g, [0.9, 0.7, 0.8], [3.7, Y, 2.9], 0.3);
  return P;
}

/* The dredger: a hull of planks under a slewing crane, its grab hanging open over the tar. */
export const DREDGER = [-2, 33.2, -1.75];
export function dredger(w) {
  const { P, K, M, g, d } = afloat(w, 'dredger', ...DREDGER); const Y = 1.0;
  for (const s of [-1, 1]) for (let q = 0; q < 4; q++) K.board(g, [0.12, 0.36, 9.0 - q * 0.04], q % 2 ? M.timber : M.timberDark, [s * (2.6 + q * 0.04), -0.35 + q * 0.37, 0], [0, 0, -s * 0.1]);
  for (const s of [-1, 1]) for (let q = 0; q < 4; q++) K.board(g, [5.3, 0.36, 0.12], q % 2 ? M.timberDark : M.timber, [0, -0.35 + q * 0.37, s * 4.5]);
  for (let i = 0; i < 20; i++) K.board(g, [5.5, 0.08, 0.44], i % 3 ? M.timber : M.timberDark, [0, Y - 0.02, -4.3 + i * 0.452]);
  K.cyl(g, [1.25, 1.35, 0.5, 32], M.rusted, [0, Y + 0.27, -1.0]); K.disc(g, [1.15, 1.15, 0.16, 32], M.darkSteel, [0, Y + 0.6, -1.0], null, true); K.rivetRing(d, [0, Y + 0.3, -1.0], 1.31, 26, 0.03, M.rusted);
  // The cab: sheet over a frame, its engine behind, a coal-black stack.
  K.box(g, [2.5, 0.18, 3.6], M.darkSteel, [0, Y + 0.77, -0.6]); for (const e of [-1, 1]) K.board(g, [0.05, 2.0, 2.4], M.sheet, [e * 1.15, Y + 1.86, -0.1]); K.board(g, [2.3, 2.0, 0.05], M.sheet, [0, Y + 1.86, 1.1]); K.board(g, [2.3, 1.0, 0.05], M.sheet, [0, Y + 1.36, -1.3]); for (const q of [-0.55, 0.55]) K.board(g, [0.9, 0.85, 0.03], M.glassDark, [q, Y + 2.35, -1.3], null, false); K.board(g, [2.8, 0.05, 3.0], M.rusted, [0, Y + 2.95, -0.1], [0.06, 0, 0], true, 0.5);
  K.cyl(g, [0.5, 0.5, 1.7, 26], M.rusted, [0, Y + 1.45, 1.95], [0, 0, Math.PI / 2]); K.cyl(g, [0.13, 0.17, 2.6, 16], M.darkSteel, [0.5, Y + 3.0, 1.95]);
  // The jib: a lattice of angles, its falls, the grab.
  const a = [0, Y + 0.95, -1.7], b = [0, Y + 8.6, -9.4]; const L = [0, 1, 2].map(i => b[i] - a[i]); const at = (t, x, u) => [x * (1 - t * 0.6), a[1] + L[1] * t + u * 0.7 * (1 - t * 0.6), a[2] + L[2] * t + u * 0.71 * (1 - t * 0.6)];
  for (const x of [-0.5, 0.5]) for (const u of [-0.4, 0.4]) K.spar(g, at(0, x, u), at(1, x, u), [0.1, 0.1], M.rusted);
  for (let i = 0; i < 10; i++) { const t0 = i / 10, t1 = (i + 1) / 10, s = i % 2 ? 1 : -1; for (const x of [-0.5, 0.5]) K.spar(g, at(t0, x, 0.4 * s), at(t1, x, -0.4 * s), [0.055, 0.055], M.rusted, false); for (const u of [-0.4, 0.4]) K.spar(g, at(t0, 0.5 * s, u), at(t1, -0.5 * s, u), [0.055, 0.055], M.rusted, false); }
  K.disc(g, [0.36, 0.36, 0.12, 22], M.darkSteel, b, [0, 0, Math.PI / 2], true); for (const x of [-0.4, 0.4]) { K.spar(g, [x, Y + 0.9, 0.9], [x * 0.6, Y + 5.0, 0.3], [0.13, 0.13], M.rusted); K.bar(g, [x * 0.6, Y + 5.0, 0.3], b, 0.022, M.darkSteel, { seg: 5 }); }
  for (const x of [-0.1, 0.1]) K.bar(g, [x, b[1], b[2] - 0.36], [x, 3.1, b[2] - 0.36], 0.018, M.darkSteel, { seg: 5 }); const G = [0, 2.4, b[2] - 0.36]; K.box(g, [0.5, 0.42, 0.5], M.darkSteel, [G[0], G[1] + 0.55, G[2]]);
  for (const s of [-1, 1]) { const J = new THREE.Group(); J.position.set(G[0], G[1] + 0.3, G[2] + s * 0.14); J.rotation.x = -s * 0.55; g.add(J); for (const e of [-1, 1]) K.board(J, [0.05, 1.0, 0.6], M.rusted, [e * 0.52, -0.5, s * 0.25]); K.board(J, [1.04, 1.02, 0.05], M.rusted, [0, -0.48, s * 0.54], [s * 0.16, 0, 0]); for (let i = 0; i < 5; i++) K.board(J, [0.1, 0.26, 0.07], M.steel, [-0.42 + i * 0.21, -1.08, s * 0.42], [s * 0.5, 0, 0]); }
  // What it lifts goes into a hopper with a screen, and is pumped ashore.
  K.box(g, [1.9, 1.0, 1.5], M.rusted, [-1.2, Y + 0.52, 3.55]); K.board(g, [1.7, 0.04, 1.3], M.pitch, [-1.2, Y + 1.04, 3.55], null, false); for (let i = 0; i < 9; i++) K.bar(d, [-2.05 + i * 0.21, Y + 1.09, 2.9], [-2.05 + i * 0.21, Y + 1.09, 4.2], 0.022, M.steel); K.cyl(g, [0.42, 0.42, 0.5, 26], M.darkSteel, [1.2, Y + 0.45, 3.4], FLAT); K.run(g, [[1.2, Y + 0.85, 3.4], [1.2, Y + 2.0, 3.4], [1.2, Y + 2.0, 4.6]], 0.15, M.rusted, { every: 9 });
  K.rail(d, [[-2.65, Y, 4.3], [-2.65, Y, -4.3]]); K.rail(d, [[2.65, Y, 4.3], [2.65, Y, -4.3]]); for (const x of [-2.2, 2.2]) for (const z of [-3.8, 3.8]) K.cyl(g, [0.2, 0.22, 3.6 - BED, 14], M.timberDark, [x * 1.42, (2.2 + BED) / 2, z]);
  K.coil(d, [-1.9, Y, -3.4], 0.4); K.lantern(d, [0.9, Y + 2.55, -1.55], 0.1);
  return P;
}

/* Two riveted storage tanks between the root vault and the plate works. */
export function ironTanks(w) {
  const { P, K, M, g, d } = afloat(w, 'iron-tanks', ...TANKS); const Y = 0.9;
  for (const [x, r, h, m] of [[-1.6, 1.5, 5.6, M.steel], [1.75, 1.25, 4.4, M.rusted]]) { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; K.cyl(g, [0.16, 0.18, Y - BED, 12], M.concrete, [x + Math.sin(a) * r * 0.8, (Y + BED) / 2, Math.cos(a) * r * 0.8]); } K.cyl(g, [r + 0.25, r + 0.25, 0.3, 36], M.concrete, [x, Y, 0]); K.tank(g, d, [x, Y + 0.15, 0], { r, h, mat: m, courses: 4, seg: 40 }); K.ladder(d, [x, Y + 0.1, r + 0.26], h + 0.7, 0); }
  K.run(g, [[-1.6, Y + 0.75, -1.45], [-1.6, Y + 0.75, -2.0], [1.75, Y + 0.75, -2.0], [1.75, Y + 0.75, -1.2]], 0.12, M.copper, { every: 1.5 }); K.valve(d, [0.1, Y + 0.75, -2.0], 0.12); K.run(g, [[1.75, Y + 5.0, 0], [1.75, Y + 5.7, 0]], 0.09, M.rusted, { every: 9 }); K.run(g, [[-1.6, Y + 6.2, 0], [-1.6, Y + 6.9, 0], [-1.6, Y + 6.9, -2.3]], 0.14, M.copper, { every: 9 });
  return P;
}

/**
 * A bridge of pipes through `pts` ([x, y above the tar, z] in the world): bents on piles where there is tar under it, the pipes side by side on
 * them. An end that is on land comes down in a riser and goes into the pitch.
 */
export function pipeBridge(w, name, pts, { pipes = [[-0.42, 0.2, 'steel'], [0.05, 0.13, 'copper'], [0.42, 0.16, 'rusted']], land = [false, false], every = 5 } = {}) {
  const [x0, , z0] = pts[0], [x1, , z1] = pts[pts.length - 1]; const { P, K, M, g, d } = afloat(w, name, (x0 + x1) / 2, (z0 + z1) / 2, Math.atan2(x1 - x0, z1 - z0));
  const c = P.c, s = P.s, L = ([x, y, z]) => { const dx = x - P.g.position.x, dz = z - P.g.position.z; return [dx * c - dz * s, y, dx * s + dz * c]; }, Q = pts.map(L);
  // Each pipe keeps its own place beside the line, mitred at the turns.
  const side = i => { const a = Q[Math.max(0, i - 1)], b = Q[i], e = Q[Math.min(Q.length - 1, i + 1)]; const n = ([p, q]) => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1; return [(q[2] - p[2]) / l, -(q[0] - p[0]) / l]; }; const u = n(i ? [a, b] : [b, e]), v = n(i < Q.length - 1 ? [b, e] : [a, b]), m = [u[0] + v[0], u[1] + v[1]], k = 2 / (m[0] ** 2 + m[1] ** 2); return [m[0] * k, m[1] * k]; };
  for (const [o, r, mat] of pipes) { const way = Q.map((q, i) => { const [nx, nz] = side(i); return [q[0] + nx * o, q[1] + r, q[2] + nz * o]; }); const down = i => { const q = way[i], f = P.ground(q[0], q[2]) - 0.3; K.disc(g, [r * 2.2, r * 2.6, 0.32, 16], M.concrete, [q[0], f + 0.4, q[2]]); P.stop(q[0], q[2], 0.36); return [q[0], f, q[2]]; }; if (land[0]) way.unshift(down(0)); if (land[1]) way.push(down(way.length - 1)); K.run(g, way, r, M[mat], { every: 3.3 }); }
  // An end that is not on land goes into an iron chest, valves on its lid, against whatever it serves.
  for (const i of [0, Q.length - 1]) { if (land[i ? 1 : 0]) continue; const [nx, nz] = side(i), os = pipes.map(p => p[0]), lo = Math.min(...os), hi = Math.max(...os), m = (lo + hi) / 2, w0 = hi - lo + 0.62, a = Math.atan2(-nz, nx), [x, y, z] = Q[i]; K.box(g, [w0, 0.56, 0.44], M.darkSteel, [x + nx * m, y + 0.16, z + nz * m], [0, a, 0]); K.box(g, [w0 + 0.1, 0.07, 0.54], M.rusted, [x + nx * m, y + 0.46, z + nz * m], [0, a, 0], false); for (const o of os) K.valve(g, [x + nx * o, y + 0.56, z + nz * o], 0.07); }
  for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / every)), u = [(b[0] - a[0]) / l, (b[2] - a[2]) / l];
    for (let j = 0; j <= n; j++) { if (j === n && i < Q.length - 2) continue; const lead = Math.min(1.5, l * 0.3) / l, t = Math.min(1 - lead, Math.max(lead, j / n)), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t; if (P.ground(x, z) > 0.05 || land[0] && i === 0 && j === 0 || land[1] && i === Q.length - 2 && j === n) continue;
      for (const e of [-1, 1]) { K.spar(g, [x + u[1] * e * 1.05, BED, z - u[0] * e * 1.05], [x + u[1] * e * 0.6, y - 0.1, z - u[0] * e * 0.6], [0.2, 0.2], M.timberDark); K.spar(g, [x - u[1] * e * 0.98, 0.5, z + u[0] * e * 0.98], [x + u[1] * e * 0.68, y - 0.6, z - u[0] * e * 0.68], [0.05, 0.14], M.timber, false); } K.spar(g, [x + u[1] * 0.85, y - 0.1, z - u[0] * 0.85], [x - u[1] * 0.85, y - 0.1, z + u[0] * 0.85], [0.2, 0.2], M.timberDark); } }
  void d; return P;
}

/** The bridges: from what makes a thing to what uses it. */
export function bridges(w) {
  const out = []; const T = TOWERS; const eng = yardOf('engine'), quay = yardOf('quay'), pans = yardOf('pans'), kilns = yardOf('kilns');
  const add = (name, pts, o) => out.push(pipeBridge(w, name, pts, o));
  { const [x, z] = shoulder('M2', -7.6, 26, 16.2); const [a, b] = put(...DREDGER, 1.2, 4.98); add('bridge-dredger', [[a, 2.85, b], [x, 4.4, z]], { pipes: [[0, 0.17, 'rusted']], land: [false, true], every: 4 }); }
  { const [x, z] = yardToWorld(eng, 3.05, -9.6); add('bridge-steam', [[x, 5.0, z], [T[0] - 8.45, 5.3, T[1] + 4.6]], { pipes: [[-0.3, 0.2, 'steel'], [0.25, 0.14, 'copper']] }); }
  { const [x, z] = shoulder('M5', 24, -32, 17); add('bridge-still', [[T[0] - 8.6, 5.5, T[1] + 2.9], [x, 6.6, z]], { land: [false, true] }); }
  { const [x, z] = yardToWorld(quay, 8.0, -9.7); add('bridge-quay', [[T[0] + 8.6, 5.6, T[1] + 1.2], [x, 5.4, -17], [x, 4.4, z]], { pipes: [[0, 0.16, 'copper'], [0.42, 0.12, 'rusted']] }); }
  { const [x, z] = shoulder('M3', 31, 39.5, 16.4), [a, b] = put(...TRUNKS, -4.2, -5.12); add('bridge-vats', [[a, 3.55, b], [x, 4.6, z]], { pipes: [[0, 0.15, 'copper']], land: [false, true], every: 9 }); }
  { const [a, b] = yardToWorld(pans, -7.4, -9.2), [x, z] = yardToWorld(kilns, -9.0, -1.0); add('bridge-kilns', [[a, 3.6, b], [x, 5.4, z]], { pipes: [[0, 0.16, 'rusted'], [0.4, 0.11, 'copper']] }); }
  { const [x, z] = shoulder('M6', -28, -44, 16.4), [a, b] = put(...TANKS, -1.6, -2.7); add('bridge-plates', [[a, 7.66, b], [x, 7.4, z]], { pipes: [[0, 0.14, 'copper']], land: [false, true], every: 4 }); }
  return out;
}

/* The cableway: towers of timber, two ropes, plates riding on hangers from the plate yard to the Carapace's gate. */
export function cableway(w) {
  const q = yardOf('plates'), [ax, az] = [q.x + 14, q.z + 0.5], [bx, bz] = [17.5, -83.5]; const { P, K, M, g } = afloat(w, 'cableway', (ax + bx) / 2, (az + bz) / 2, Math.atan2(bx - ax, bz - az)); const H = Math.hypot(bx - ax, bz - az) / 2, top = 14;
  for (const z of [-H, 0, H]) { for (const x of [-1, 1]) for (const e of [-1, 1]) K.spar(g, [x * 1.7, BED, z + e * 1.5], [x * 0.75, top, z + e * 0.4], [0.26, 0.26], M.timberDark); for (let i = 0; i < 4; i++) { const f = i / 4, y0 = 0.4 + f * (top - 1), y1 = 0.4 + (f + 0.25) * (top - 1), W = y => 1.7 - 0.95 * (y - BED) / (top - BED), D = y => 1.5 - 1.1 * (y - BED) / (top - BED); for (const e of [-1, 1]) { K.spar(g, [-W(y0), y0, z + e * D(y0)], [W(y1), y1, z + e * D(y1)], [0.07, 0.16], M.timber, false); K.spar(g, [W(y0), y0, z + e * D(y0)], [-W(y1), y1, z + e * D(y1)], [0.07, 0.16], M.timber, false); K.spar(g, [e * W(y0), y0, z - D(y0)], [e * W(y1), y1, z + D(y1)], [0.16, 0.07], M.timber, false); } K.spar(g, [-W(y1), y1, z - D(y1)], [W(y1), y1, z - D(y1)], [0.14, 0.14], M.timberDark); K.spar(g, [-W(y1), y1, z + D(y1)], [W(y1), y1, z + D(y1)], [0.14, 0.14], M.timberDark); } K.box(g, [4.6, 0.36, 0.4], M.timberDark, [0, top + 0.15, z]); for (const x of [-1.9, 1.9]) K.disc(g, [0.42, 0.42, 0.14, 26], M.rusted, [x, top + 0.6, z], [0, 0, Math.PI / 2], true); }
  const y = z => { const t = (((z + H) / H) % 1.0001); return top + 1.0 - 2.4 * 4 * t * (1 - t) * 0.5; };
  for (const x of [-1.9, 1.9]) for (const h0 of [-H, 0]) for (let i = 0; i < 10; i++) { const a = h0 + (H * i) / 10, b = h0 + (H * (i + 1)) / 10; K.bar(g, [x, y(a + 1e-4), a], [x, y(b - 1e-4), b], 0.032, M.darkSteel, { seg: 6 }); }
  for (const [x, z, full] of [[1.9, -H * 0.62, 1], [1.9, H * 0.3, 1], [-1.9, -H * 0.25, 0], [-1.9, H * 0.68, 0]]) { const t = y(z); K.box(g, [0.1, 0.3, 0.6], M.darkSteel, [x, t + 0.05, z]); K.spar(g, [x, t, z], [x, t - 1.5, z], [0.07, 0.07], M.darkSteel, false); if (full) K.box(g, [0.2, 1.9, 2.0], jit(z) > 0.5 ? M.armour : M.armourDark, [x, t - 2.5, z], [0.03, 0.1, 0.02]); else K.box(g, [0.12, 0.3, 0.3], M.rusted, [x, t - 1.6, z]); }
  return P;
}
export const PLANT = [towers, trunkTanks, dredger, ironTanks, cableway];
