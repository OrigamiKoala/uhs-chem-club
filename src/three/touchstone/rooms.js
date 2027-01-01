/**
 * touchstone/rooms.js — What stands in the eight laboratories: a hood between the windows, cupboards under them with the work of that room on top, shelves,
 * cabinets and sinks at the ends, two benches with the apparatus of their own labs laid out on them. Glass, brass and china are `labware.js`'s.
 *
 * THE ROOM'S FRAME: origin on the floor in the middle of the window wall, +z to the hall's door, +x to the right of one coming in.
 */

import * as THREE from 'three';
import { tableware, splashback, hood, TOP } from '../lib/lab-table.js';
import { buildBayBench, PLATE_TOP } from '../bench-bay.js';
import { Mason, PI } from './build.js';
import { roomShell } from './house.js';
import { HOUSE, HOST_PLAN, BENCH_OFF, BENCH_BACK, DOOR, OUTER, span } from './site-plan.js';
import { rng } from '../mirrowen/kit.js';

const L2 = HOUSE.long / 2, D = HOUSE.deep, UNDER = HOUSE.ceiling - 2.55;

/* ------------------------------------------------- one thing on a counter: (L, lab, r) at the origin, its front to +z */
const buret = (of, flask, level = 0.6) => (L, lab) => { L.stand(0.92, { w: 0.17, d: 0.26 }); L.clamp(0.66, 0.11, 0.0088); L.clamp(0.48, 0.11, 0.0088); L.at(0, 0.24, 0.11, () => L.burette(0.64, { of: lab[of], level })); L.at(0, 0.0245, 0.115, () => L.open('conical', 0.17, { of: flask && lab[flask], level: flask ? 0.32 : 0 })); };
const heated = (of, shape = 'beaker') => (L, lab) => { L.tripod(0.18); L.bunsen({ h: 0.13 }); L.at(0, 0.184, 0, () => L.open(shape, 0.17, { of: lab[of], level: 0.4 })); };
const filter = (of) => (L, lab) => { L.stand(0.62, { w: 0.15, d: 0.22 }); L.ringArm(0.36, 0.115, 0.034); L.at(0, 0.305, 0.115, () => L.funnel(0.046, { paper: true, cake: lab.white })); L.at(0, 0.0245, 0.115, () => L.open('beaker', 0.15, { of: lab[of], level: 0.3 })); };
const rack = (...c) => (L, lab) => L.tubeRack(c.length, c.map((of, i) => of && { of: lab[of], level: 0.35 + (i % 3) * 0.12 }));
const row = (shape, h, ...c) => (L, lab) => c.forEach((of, i) => L.at((i - (c.length - 1) / 2) * h * 1.02, 0, (i % 2) * 0.07 - 0.02, { ry: i }, () => L.open(shape, h * (1 - (i % 3) * 0.08), { of: of && lab[of], level: of ? 0.35 + (i % 2) * 0.15 : 0, stopper: shape === 'volumetric' })));
const pour = (...c) => (L, lab) => c.forEach((of, i) => L.at((i - (c.length - 1) / 2) * 0.12, 0, (i % 2) * 0.06, () => L.cylinder(0.32 - i * 0.05, { of: of && lab[of], level: of ? 0.5 : 0 })));
const stock = (...k) => (L, lab) => k.forEach((kind, i) => L.at((i - (k.length - 1) / 2) * 0.125, 0, (i % 2) * 0.05, { ry: i * 0.7 }, () => L.bottle({ h: 0.24 - (i % 2) * 0.04, kind: kind === 'amber' || kind === 'green' ? kind : 'clear', of: lab[kind] || lab.water, powder: ['white', 'blueSalt', 'yellow', 'green'].includes(kind) })));
const scale = L => L.balance({ tilt: 0.02 }); const weights = L => L.weights([2]);
const book = L => { L.notebook(); L.at(0.24, 0, 0.03, { ry: 0.3 }, () => L.papers(3)); }; const wash = L => L.washBottle(0.25);
const dish = (L, lab) => { L.basin(0.055, { of: lab.blue, level: 0.5 }); L.at(0.15, 0, 0.03, () => L.crucible(0.05, { lid: true })); L.at(-0.14, 0, 0.02, () => L.crucible(0.045, { of: lab.white })); L.at(0.02, 0, 0.14, { ry: 0.4 }, () => L.tongs()); };
const grind = (L, lab) => { L.mortar(0.06, lab.white); L.at(0.2, 0, 0, () => L.bottle({ h: 0.16, powder: true, of: lab.white })); };
const box = L => L.at(0, 0, 0, { s: 0.62 }, () => L.cased(0, 0, 0));
const strips = (L, lab) => { for (let i = 0; i < 3; i++) L.at((i - 1) * 0.14, 0, 0, () => { L.open('beaker', 0.17, { of: lab.water, level: 0.1, marks: false }); L.slab(lab.sheet, 0.05, 0.135, 0.0012, 0, 0.078, 0, 0); ['yellow', 'rust', 'blueSalt'].slice(0, 1 + i).forEach((c, k) => L.slab(lab[c], 0.016, 0.012, 0.0006, (k - 1) * 0.012, 0.05 + k * 0.026 + i * 0.004, 0.0009, 0)); }); };
const funnel = (L, lab) => { L.stand(0.7, { w: 0.17, d: 0.24 }); L.ringArm(0.42, 0.12, 0.05); L.at(0, 0.3, 0.12, () => { L.lathe(lab.glass, L.soft([[0.006, 0], [0.006, 0.07], [0.02, 0.1], [0.058, 0.17], [0.052, 0.23], [0.016, 0.275], [0.018, 0.3]], 0.012), 0, 0, 0, { n: 26 }); L.lathe(lab.straw, [[0, 0.1], [0.017, 0.102], [0.05, 0.168], [0, 0.17]], 0, 0, 0, { n: 24 }); L.lathe(lab.water, [[0, 0.171], [0.054, 0.172], [0.05, 0.2], [0, 0.2]], 0, 0, 0, { n: 24 }); L.rod(lab.brass, [-0.02, 0.055, 0], [0.022, 0.055, 0], 0.005, 10); L.lathe(lab.cork, [[0.015, 0.29], [0.021, 0.315], [0, 0.317]], 0, 0, 0, { n: 14 }); }); L.at(0, 0.0245, 0.12, () => L.open('conical', 0.15, { of: lab.straw, level: 0.2 })); };
const gasTube = (L, lab) => { L.stand(0.55, { w: 0.17, d: 0.24 }); L.at(-0.28, 0, 0.06, () => { L.open('conical', 0.18, { of: lab.water, level: 0.3 }); L.lathe(lab.cork, [[0.016, 0.17], [0.022, 0.195], [0, 0.197]], 0, 0, 0, { n: 14 }); }); L.bent(lab.gum, [[-0.28, 0.19, 0.06], [-0.27, 0.34, 0.06], [-0.16, 0.38, 0.1], [-0.1, 0.33, 0.11]], 0.005, 8, 20); L.lathe(lab.glass, [[0, -0.1], [0.026, -0.1], [0.026, 0.13], [0.03, 0.132]], 0, 0.33, 0.11, { n: 22, rot: [0, 0, -PI / 2] }); L.lathe(lab.nickel, [[0, 0.0], [0.024, 0], [0.024, 0.012], [0.005, 0.014], [0.005, 0.15], [0.02, 0.152], [0.02, 0.16], [0, 0.161]], 0.02, 0.33, 0.11, { n: 20, rot: [0, 0, -PI / 2] }); L.clamp(0.33, 0.09, 0.027); };

/** What is laid out on each bench: [thing, x, z] on its plate. */
const ON_BENCH = {
  l01: [[row('volumetric', 0.24, 'blue', 'pale'), -0.9, -0.1], [scale, 0.05, -0.12], [stock('blueSalt'), 0.62, -0.05], [wash, 1.1, 0.1], [book, 1.6, 0.12]],
  l02: [[rack('pale', 'pale', 'blue', 'blue', 'deep'), -0.9, 0.05], [box, 0.1, -0.15], [stock('blue', 'green'), 0.95, -0.05], [book, 1.5, 0.12]],
  l03: [[buret('water', 'water', 0.8), -0.8, -0.15], [stock('white', 'clear', 'amber'), -0.1, -0.05], [pour(null, 'straw'), 0.5, 0.0], [book, 1.3, 0.12]],
  l04: [[stock('white', 'white', 'green'), -1.0, -0.05], [row('beaker', 0.17, 'water'), -0.3, 0.05], [scale, 0.45, -0.12], [book, 1.4, 0.12]],
  l05: [[filter('water'), -0.8, -0.1], [heated('water'), -0.1, -0.02], [stock('clear', 'amber'), 0.55, 0.0], [dish, 1.2, 0.05]],
  l06: [[row('beaker', 0.16, 'deep', null), -0.9, 0.0], [box, 0.1, -0.15], [pour('deep', null), 0.95, 0.0], [book, 1.5, 0.12]],
  l07: [[strips, -0.8, 0.0], [stock('yellow', 'blue'), 0.0, 0.0], [rack('straw', 'blue', 'deep'), 0.6, 0.05], [book, 1.3, 0.12]],
  l08: [[heated('water', 'conical'), -0.8, 0.0], [filter('water'), -0.1, -0.1], [stock('white'), 0.5, 0.0], [dish, 1.1, 0.05]],
  l09: [[buret('deep', 'water', 0.75), -0.7, -0.15], [stock('amber', 'clear'), 0.0, 0.0], [row('volumetric', 0.22, 'water'), 0.5, 0.0], [book, 1.2, 0.12]],
  l10: [[row('conical', 0.17, 'water', 'water', 'deep'), -0.8, 0.0], [pour('water', null), 0.0, 0.0], [stock('clear', 'clear', 'amber'), 0.6, 0.0], [book, 1.4, 0.12]],
  l11: [[buret('water', 'straw', 0.5), -0.7, -0.15], [row('conical', 0.17, 'straw', 'white'), 0.0, 0.0], [stock('amber', 'white'), 0.6, 0.0], [book, 1.3, 0.12]],
  l12: [[stock('clear', 'clear', 'clear', 'clear'), -0.9, -0.05], [row('beaker', 0.17, 'water'), -0.2, 0.0], [box, 0.55, -0.15], [book, 1.4, 0.12]],
  l13: [[stock('clear', 'clear', 'clear', 'clear', 'clear', 'clear'), -0.6, -0.1], [rack('water', 'white', 'water', null, null), 0.3, 0.05], [book, 1.2, 0.12]],
  l14: [[grind, -0.9, 0.0], [buret('water', 'water', 0.8), -0.1, -0.15], [stock('clear', 'clear'), 0.5, 0.0], [book, 1.2, 0.12]],
  l15: [[funnel, -0.7, -0.1], [stock('white', 'amber', 'clear'), 0.0, 0.0], [filter('water'), 0.7, -0.1], [book, 1.4, 0.12]],
  l16: [[gasTube, -0.6, -0.1], [buret('water', 'water', 0.7), 0.1, -0.15], [grind, 0.6, 0.0], [book, 1.4, 0.12]]
};
/** What stands along the window counters, left half and right half, by room. */
const COUNTER = [
  [[row('volumetric', 0.26, 'blue', 'pale', 'blue', 'pale'), book, stock('blueSalt', 'green', 'white')], [scale, weights, row('beaker', 0.17, 'blue', null, 'pale'), stock('green', 'blue', 'amber')]],
  [[buret('water', 'water'), buret('straw', 'straw'), row('conical', 0.18, 'straw', null, 'water'), stock('amber', 'white')], [buret('water', null), pour('water', null, null), book, stock('white', 'white', 'clear')]],
  [[filter('water'), filter('pale'), dish, stock('clear', 'amber')], [scale, weights, dish, row('beaker', 0.15, null, 'deep', null)]],
  [[strips, rack('straw', 'blue', 'deep', 'yellow', 'pale'), stock('blue', 'yellow'), book], [heated('water', 'conical'), filter('water'), grind, row('conical', 0.16, 'water', 'water')]],
  [[buret('deep', 'water'), row('volumetric', 0.24, 'deep', 'water'), stock('amber', 'amber', 'clear'), book], [row('conical', 0.17, 'deep', 'water', 'water', 'deep'), pour('water', 'water'), rack('water', 'deep', 'deep')]],
  [[buret('water', 'straw'), row('conical', 0.17, 'straw', 'straw', 'white'), stock('amber', 'amber'), wash], [stock('clear', 'clear', 'clear'), row('beaker', 0.17, 'water', 'pale', 'straw'), box, book]],
  [[rack('water', 'white', 'yellow', 'blue', 'straw', 'white'), stock('clear', 'clear', 'clear', 'clear'), wash, heated('water')], [grind, buret('water', 'water'), dish, stock('white', 'clear')]],
  [[funnel, funnel, filter('straw'), stock('amber', 'white')], [gasTube, buret('water', 'straw'), grind, scale]]
];

/* -------------------------------------------------- what stands at the ends: (o) in the frame of its wall, w long */
const shelves = ({ L, lab, M, r, w }) => {
  L.cupboards(-w / 2, w / 2, 0, { d: 0.6, stone: M.benchTop, metal: lab.brass }); const kinds = ['amber', 'clear', 'clear', 'green', 'clear'], of = ['straw', 'blue', 'water', 'white', 'blueSalt', 'yellow', 'pale', 'rust'];
  for (const y of [1.56, 1.92, 2.28]) { L.shelf(-w / 2, w / 2, y, 0, 0.22); const n = Math.floor((w - 0.3) / 0.19); for (let i = 0; i < n; i++) if (r() > 0.12) { const c = of[Math.floor(r() * of.length)]; L.at(-w / 2 + 0.2 + i * 0.19, y, 0.11, { ry: (r() - 0.5) * 0.5 }, () => L.bottle({ h: 0.19 + r() * 0.06, kind: kinds[Math.floor(r() * 5)], of: lab[c], powder: ['white', 'blueSalt', 'yellow', 'rust'].includes(c), full: 0.3 + r() * 0.5 })); } }
  L.at(-w / 4, TOP, 0.3, () => L.notebook()); L.at(w / 4, TOP, 0.28, () => row('beaker', 0.17, 'water', null, 'straw')(L, lab)); return [w, 0.62];
};
const sinks = ({ L, lab, M, w }) => {
  const n = 2; L.cupboards(-w / 2, w / 2, 0, { d: 0.6, stone: M.benchTop, metal: lab.brass }); splashback(L, lab, -w / 2, w / 2, TOP, TOP + 0.48, 4);
  for (let i = 0; i < n; i++) { const x = (i - 0.5) * w * 0.5; L.at(x, TOP + 0.02, 0.32, () => { const a = 0.56, d = 0.4, h = 0.14; for (const s of [-1, 1]) { L.slab(lab.china, a, h, 0.03, 0, h / 2, s * d / 2, 0.01); L.slab(lab.china, 0.03, h, d, s * a / 2, h / 2, 0, 0.01); } L.slab(lab.china, a, 0.02, d, 0, 0.01, 0, 0.004); L.lathe(lab.brass, [[0, 0.021], [0.03, 0.021], [0.034, 0.02]], 0, 0, 0, { n: 16 }); }); for (const s of [-1, 1]) L.at(x + s * 0.13, TOP, 0.075, () => L.swanTap(0.36, { reach: 0.17 })); }
  // A draining board of pegs over each end, glass on it.
  for (const s of [-1, 1]) { const x = s * (w / 2 - 0.42); L.board(0.7, 0.66, 0.025, x, TOP + 0.9, 0.03, { grain: 'x' }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const px = x - 0.255 + i * 0.17, py = TOP + 0.7 + j * 0.2; L.rod(M.oak, [px, py, 0.04], [px, py + 0.05, 0.14], 0.007, 8); if ((i * 3 + j) % 4) L.at(px, py + 0.055, 0.15, { rot: [-1.9, 0, 0] }, () => L.at(0, -0.1, 0, () => L.open(j % 2 ? 'beaker' : 'conical', 0.12, { marks: false }))); } }
  return [w, 0.62];
};
const cabinet = ({ L, lab, M, r, w }) => {
  const h = 2.3, d = 0.42, n = Math.max(2, Math.round(w / 0.8)); L.board(w, 0.1, d, 0, 0.05, d / 2); L.board(w + 0.06, 0.06, d + 0.05, 0, h + 0.03, d / 2); L.board(w, h - 0.1, 0.02, 0, h / 2 + 0.05, 0.012, { grain: 'y' }); for (const s of [-1, 1]) L.board(0.03, h - 0.1, d, s * (w / 2 - 0.015), h / 2 + 0.05, d / 2, { grain: 'y' });
  for (let i = 0; i <= n; i++) L.board(0.05, h - 0.1, 0.03, Math.max(-w / 2 + 0.025, Math.min(w / 2 - 0.025, -w / 2 + w * i / n)), h / 2 + 0.05, d - 0.01, { grain: 'y' }); for (const y of [0.13, h - 0.03, 0.8]) L.board(w - 0.1, 0.06, 0.028, 0, y, d - 0.01); L.slab(lab.glass, w - 0.1, h - 0.98, 0.004, 0, (h + 0.8) / 2, d - 0.01, 0); for (let i = 0; i < n; i++) { L.board(w / n - 0.07, 0.6, 0.02, -w / 2 + w * (i + 0.5) / n, 0.46, d - 0.012, { grain: 'y' }); L.lathe(lab.brass, [[0, 0], [0.012, 0], [0.014, 0.012], [0, 0.02]], -w / 2 + w * (i + 0.86) / n, 1.2, d + 0.005, { n: 12, rot: [PI / 2, 0, 0] }); }
  const S = ['beaker', 'conical', 'volumetric', 'round', 'beaker']; for (const [j, y] of [0.86, 1.34, 1.8].entries()) { L.board(w - 0.06, 0.02, d - 0.07, 0, y, d / 2 - 0.02); const k = Math.floor((w - 0.2) / 0.16); for (let i = 0; i < k; i++) L.at(-w / 2 + 0.16 + i * 0.16, y + 0.011, 0.14 + (i % 2) * 0.1, () => (j === 1 && i % 3 === 0 ? L.cylinder(0.26) : L.open(S[(i + j) % 5] === 'round' ? 'beaker' : S[(i + j) % 5], 0.12 + r() * 0.07, { marks: false }))); }
  return [w, 0.46];
};
const gases = ({ L, lab, M, w }) => {
  const P = [M.paintGreen, M.paintGrey, M.paintRed, M.paintGrey, M.paintBlue]; L.board(w, 0.14, 0.05, 0, 1.02, 0.03); L.board(w, 0.14, 0.05, 0, 0.5, 0.03);
  const n = Math.floor(w / 0.36); for (let i = 0; i < n; i++) { const x = -w / 2 + 0.2 + i * (w - 0.4) / (n - 1); L.at(x, 0, 0.2, { ry: i * 0.5 }, () => L.gasCylinder(P[i % 5], { h: 1.38, r: 0.11, reg: i % 2 === 0, band: i % 3 ? null : lab.china })); L.slab(M.castIron, 0.012, 0.03, 0.3, x + 0.14, 1.02, 0.2, 0.002); } L.slab(M.castIron, w - 0.1, 0.03, 0.012, 0, 1.02, 0.345, 0.002);
  return [w, 0.4];
};
const board = ({ L, lab, M, w }) => {
  const b = Math.min(3.2, w - 0.3); L.slab(M.enamel, b, 1.25, 0.02, 0, 1.75, 0.02, 0); for (const s of [-1, 1]) { L.board(b + 0.12, 0.06, 0.04, 0, 1.75 + s * 0.655, 0.025); L.board(0.06, 1.25, 0.04, s * (b / 2 + 0.03), 1.75, 0.025, { grain: 'y' }); } L.board(b, 0.025, 0.09, 0, 1.085, 0.06);
  // Chalk: a burette's curve and its axes.
  L.slab(lab.white, 0.006, 0.8, 0.0008, -b * 0.36, 1.75, 0.0305, 0); L.slab(lab.white, b * 0.3, 0.006, 0.0008, -b * 0.21, 1.35, 0.0305, 0); let p = null; for (let i = 0; i <= 30; i++) { const u = i / 30, q = [-b * 0.35 + u * b * 0.28, 1.43 + 0.5 / (1 + Math.exp(-(u - 0.62) * 24)) + u * 0.07, 0.031]; if (p) L.rod(lab.white, p, q, 0.0028, 4); p = q; }
  for (let j = 0; j < 4; j++) { let x = b * 0.06; for (let i = 0; i < 5 - (j % 2); i++) { const a = 0.05 + ((i * 7 + j * 5) % 5) * 0.03; L.slab(lab.white, a, 0.02, 0.0008, x + a / 2, 2.12 - j * 0.17, 0.0305, 0); x += a + 0.03; } }
  // A table of papers under it.
  L.board(w - 0.5, 0.035, 0.62, 0, 0.765, 0.42); L.board(w - 0.62, 0.1, 0.52, 0, 0.697, 0.42); for (const s of [-1, 1]) for (const z of [0.17, 0.67]) L.board(0.06, 0.65, 0.06, s * (w / 2 - 0.34), 0.325, z, { grain: 'y' }); L.at(-0.5, 0.7825, 0.42, () => L.notebook()); L.at(0.1, 0.7825, 0.4, { ry: 0.2 }, () => L.papers(4)); L.at(0.55, 0.7825, 0.36, () => L.papers(2)); return [w - 0.4, 0.76];
};
const ovens = ({ L, lab, M, w }) => {
  L.cupboards(-w / 2, w / 2, 0, { d: 0.66, stone: M.benchTop, metal: lab.brass }); const n = Math.floor(w / 1.1);
  for (let i = 0; i < n; i++) L.at(-w / 2 + (i + 0.5) * w / n, TOP, 0.34, () => { L.slab(M.paintGrey, 0.72, 0.62, 0.52, 0, 0.35, 0, 0.02); L.slab(M.paintGrey, 0.62, 0.42, 0.03, 0, 0.4, 0.27, 0.012); L.slab(lab.glass, 0.3, 0.2, 0.008, 0, 0.44, 0.288, 0); L.slab(lab.black, 0.3, 0.2, 0.002, 0, 0.44, 0.2855, 0); L.rod(lab.nickel, [0.25, 0.3, 0.31], [0.25, 0.5, 0.31], 0.009, 10); for (const y of [0.31, 0.49]) L.rod(lab.nickel, [0.25, y, 0.28], [0.25, y, 0.31], 0.006, 8); L.at(-0.2, 0.115, 0.262, () => L.dial(0.045, { needle: 0.5 })); L.lathe(lab.rubber, [[0.03, 0], [0.028, 0.025], [0, 0.026]], 0.12, 0.115, 0.26, { n: 16, rot: [PI / 2, 0, 0] }); L.rod(lab.nickel, [0, 0.66, 0], [0, 0.78, 0], 0.02, 14); for (const a of [-1, 1]) for (const b of [-1, 1]) L.slab(lab.rubber, 0.05, 0.04, 0.05, a * 0.3, 0.02, b * 0.2, 0.004); });
  return [w, 0.68];
};
/** Left end, right end, and the two stretches beside the door: what each room keeps there. A front laboratory has windows at its outer end, so what stands there is low. */
const ENDS = [[shelves, sinks, board, cabinet], [sinks, shelves, cabinet, board], [ovens, shelves, board, cabinet], [shelves, sinks, cabinet, gases], [shelves, ovens, gases, board], [sinks, shelves, board, cabinet], [shelves, cabinet, sinks, board], [ovens, shelves, gases, cabinet]];

/* ----------------------------------------------------------------- the rooms */

/** Builds laboratory `room` into the world's frame. Returns its group (what can be put away), its benches, its colliders. */
export function buildRoom(w, room) {
  const { ctx, M, lab } = w, side = room % 2 ? -1 : 1, [z0, z1] = span(room >> 1), g = new THREE.Group(), turn = -side * PI / 2; g.name = `laboratory-${room}`; g.userData.noMerge = g.userData.room = true;
  g.position.set(side * OUTER, 0, (z0 + z1) / 2); g.rotation.y = turn;
  const F = new Mason(ctx, 31 + room), r = rng(room * 97 + 5); roomShell(F, g, room); F.finish(g, `laboratory-${room}-shell`);
  const mats = { ...M, ...lab, timber: M.oak, joinery: M.oak, case: M.paintGrey, caseDark: M.benchTop, steelBright: M.bright }, ware = (group, detail) => tableware({ mats, lab, wood: M.oak, own: q => ctx.own(q), group, shadow: ctx.t4, detail, coarse: ctx.lite ? 0.016 : 0 });
  const { L, done } = ware(g, ctx.lite ? 0.4 : 0.6), colliders = [], solid = (x0, x1, a, b) => colliders.push([x0, x1, a, b]);
  // THE WINDOW WALL: the hood between the windows, a counter under each.
  hood(L, lab, { board: M.joinery, stone: M.benchTop, duct: M.lead, iron: M.castIron, red: M.paintRed }, 1.8, UNDER); solid(-0.95, 0.95, 0, 0.85);
  for (const s of [-1, 1]) {
    const a = s < 0 ? -L2 + 0.72 : 0.98, b = s < 0 ? -0.98 : L2 - 0.72, things = COUNTER[room][s < 0 ? 0 : 1]; L.cupboards(a, b, 0, { d: 0.62, stone: M.benchTop, metal: lab.brass }); splashback(L, lab, a, b, TOP, 1.47, room + 2); solid(a, b, 0, 0.66);
    things.forEach((fn, i) => L.at(a + (b - a) * (i + 0.5) / things.length + (r() - 0.5) * 0.14, TOP, 0.24, { ry: (r() - 0.5) * 0.12 }, () => fn(L, lab, r)));
    for (let i = 0; i < 3; i++) L.at(a + (b - a) * (i + 1) / 4, TOP, 0.075, () => L.gasTap({ open: i === 1 }));
  }
  // The ends, and beside the door.
  const [left, right, p, q] = ENDS[room], low = room < 2, o = { L, lab, M, r }, span1 = D - 2.0;
  const stand = (fn, x, z, ry, w1) => L.at(x, 0, z, { ry }, () => { const [wide, deep] = fn({ ...o, w: w1 }), c = Math.cos(ry), s = Math.sin(ry), P = [[-wide / 2, 0], [wide / 2, deep]].map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]); solid(Math.min(P[0][0], P[1][0]), Math.max(P[0][0], P[1][0]), Math.min(P[0][1], P[1][1]), Math.max(P[0][1], P[1][1])); });
  const end = (fn, s) => stand(low && s === side && fn !== sinks ? counter : fn, s * (L2 - 0.002), 0.95 + span1 / 2, -s * PI / 2, span1);
  end(left, -1); end(right, 1);
  for (const [fn, s] of [[p, -1], [q, 1]]) stand(fn, s * (DOOR.room + 1.45 + (L2 - DOOR.room - 2.2) / 2), D - 0.03, PI, L2 - DOOR.room - 2.35);
  // Two stools at each end, out of the way of both benches.
  for (const s of [-1, 1]) for (const z of [3.1, 5.6]) { const x = s * (L2 - 1.12); L.at(x, 0, z, { ry: r() * 6 }, () => stool(L, M)); solid(x - 0.2, x + 0.2, z - 0.2, z + 0.2); }
  done();
  // The benches, each with its own lab's things on it.
  const benches = [];
  for (const [id, plan] of Object.entries(HOST_PLAN)) {
    if (plan.room !== room) continue; const s = id.slice(1) % 2 ? 1 : -1;
    const b = buildBayBench(ctx, { skin: 'shelf', plate: id.toUpperCase().replace('L0', 'L'), rail: null, mats: { top: M.benchTop, dark: M.oakDark, tray: M.steel }, tagStyle: { fg: '#1a1e24', bg: '#cfc6ae' }, dormant(d) { const t = ware(d, ctx.lite ? 0.5 : 0.8); for (const [fn, x, z] of ON_BENCH[id]) t.L.at(x, PLATE_TOP, z, () => fn(t.L, lab, r)); t.done(); } });
    b.group.position.set(s * side * BENCH_OFF, 0, BENCH_BACK); g.add(b.group); benches.push({ id, plan, bench: b }); solid(s * side * BENCH_OFF - 2.4, s * side * BENCH_OFF + 2.4, BENCH_BACK - 0.65, BENCH_BACK + 0.65);
  }
  return { group: g, benches, colliders: colliders.map(([a, b, c, d]) => { const C = Math.cos(turn), S = Math.sin(turn), P = [[a, c], [b, d]].map(([x, z]) => [g.position.x + x * C + z * S, g.position.z - x * S + z * C]); return { minX: Math.min(P[0][0], P[1][0]), maxX: Math.max(P[0][0], P[1][0]), minZ: Math.min(P[0][1], P[1][1]), maxZ: Math.max(P[0][1], P[1][1]) }; }) };
}
/** A laboratory stool: a turned seat on four splayed legs, two rings of rungs. */
const stool = (L, M) => {
  L.lathe(M.oak, [[0.001, 0.62], [0.15, 0.62], [0.172, 0.632], [0.174, 0.65], [0.165, 0.66], [0.12, 0.656], [0.001, 0.65]], 0, 0, 0, { n: 30 }); const at = (i, y) => { const a = PI / 4 + i * PI / 2, r = 0.185 - y * 0.12; return [Math.cos(a) * r, y, Math.sin(a) * r]; };
  for (let i = 0; i < 4; i++) { L.rod(M.oak, at(i, 0), at(i, 0.63), 0.016, 12); for (const y of [0.2 + (i % 2) * 0.05, 0.42]) L.rod(M.oak, at(i, y), at(i + 1, y), 0.0095, 10); }
};
/** Under a window at a room's end: a counter and its glass, nothing on the wall. */
const counter = ({ L, lab, M, r, w }) => { L.cupboards(-w / 2, w / 2, 0, { d: 0.6, stone: M.benchTop, metal: lab.brass }); splashback(L, lab, -w / 2, w / 2, TOP, 1.47, 6); [stock('amber', 'clear', 'white'), row('beaker', 0.17, 'pale', null, 'water'), pour(null, 'blue', null), stock('blueSalt', 'green')].forEach((fn, i) => L.at(-w / 2 + w * (i + 0.5) / 4, TOP, 0.26, () => fn(L, lab, r))); return [w, 0.62]; };
