/**
 * ligar/machines.js — What moves the stone: the dump truck, the pit's excavator and its drill rig, the wheel loader at the stockpiles, the shunter and
 * its hoppers, and, far off to the south-west, the bucket-wheel excavator still turning. All of them are plate, tube, tyre and track, no block standing in
 * for a machine. A machine faces +z in its own frame, on ground at y = 0.
 */

import * as THREE from 'three';
import { Forge, lerp3 } from '../mirrowen/forge.js';
import { shell, hsec, stair, out } from '../quicklight/parts.js';
import { forgeContext, structure, mover, armPlate, ram, tyre, railWheel, dressedBlock, RAIL_X } from './works.js';

const TAU = Math.PI * 2, PI = Math.PI;
const ring4 = (a, b, y, z = 0) => [[-a, y, z - b], [a, y, z - b], [a, y, z + b], [-a, y, z + b]];

/** A machine as a loose group for the landmark builder to stand and turn. */
export function machineNode(w, name, build, seed = 1) {
  const g = new THREE.Group(), F = new Forge(forgeContext(w), seed); F.lod = 0; build(F, g); F.finish(g, name, {});
  for (const m of g.children) if (m.isMesh) m.userData.noWeather = false;
  return g;
}

/* ------------------------------------------------ parts */

/** A cab: a plate box with real glass openings, its posts, roof, seat and wheel inside, a door with a grab rail. */
export function cab(F, x, y, z, sx, sy, sz, key = 'yellow', { rops = true } = {}) {
  F.at(x, y, z, 0, () => {
    const p = 0.09, lo = sy * 0.36, a = sx / 2, b = sz / 2;
    F.box(key, sx, 0.08, sz, 0, 0.04, 0); F.box(key, sx + 0.16, 0.12, sz + 0.24, 0, sy, 0.04); F.box('darkSteel', sx * 0.9, 0.05, sz * 0.9, 0, sy - 0.08, 0, 0, 0, 0, 0);
    for (const i of [-1, 1]) for (const j of [-1, 1]) F.box(key, p, sy - 0.1, p, i * (a - p / 2), sy / 2, j * (b - p / 2));
    F.box(key, sx - p, lo, 0.05, 0, lo / 2, b - 0.04); F.box(key, sx - p, lo * 1.5, 0.05, 0, lo * 0.75, -b + 0.04); for (const i of [-1, 1]) F.box(key, 0.05, lo * 0.75, sz - p, i * (a - 0.04), lo * 0.375, 0);
    F.box('pane', sx - p * 2, sy - lo - 0.14, 0.012, 0, lo + (sy - lo) / 2 - 0.03, b - 0.05, 0, 0, 0, 0); F.box('pane', sx - p * 2, sy - lo * 1.5 - 0.14, 0.012, 0, lo * 1.5 + (sy - lo * 1.5) / 2 - 0.03, -b + 0.05, 0, 0, 0, 0);
    for (const i of [-1, 1]) { F.box('pane', 0.012, sy - lo * 0.75 - 0.14, sz - p * 2, i * (a - 0.05), lo * 0.75 + (sy - lo * 0.75) / 2 - 0.03, 0, 0, 0, 0, 0); F.box(key, 0.05, sy - 0.2, 0.05, i * (a - 0.03), sy / 2, -b * 0.25); F.tube('stainless', [i * (a + 0.05), lo * 0.5, b * 0.6], [i * (a + 0.05), lo * 1.7, b * 0.6], 0.014, 6); }
    F.beam('rubber', [-a * 0.3, lo + 0.06, b - 0.02], [a * 0.25, sy * 0.72, b - 0.02], 0.02, 0.02);
    for (const i of [-1, 1]) { F.beam('darkSteel', [i * a, sy * 0.85, b], [i * (a + 0.24), sy * 0.8, b + 0.18], 0.025, 0.025); F.box('darkSteel', 0.05, 0.34, 0.2, i * (a + 0.26), sy * 0.68, b + 0.18, 0, i * 0.5, 0); F.box('lantern', 0.16, 0.1, 0.05, i * a * 0.62, sy + 0.11, b + 0.16, 0, 0, 0, 0); F.box('darkSteel', 0.2, 0.14, 0.09, i * a * 0.62, sy + 0.11, b + 0.12); }
    if (rops) for (const j of [-0.5, 0.5]) F.box('darkSteel', sx * 0.8, 0.05, 0.05, 0, sy + 0.09, j * b);
  });
}
/** A crawler track: pads round a stadium of `len` and height `h`, its rollers, sprocket and idler, the frame between. */
export function crawler(F, x, len, h, wide, { key = 'yellow' } = {}) {
  const r = h / 2, L = len - h, per = 2 * L + TAU * r, n = Math.round(per / 0.19);
  for (let i = 0; i < n; i++) {
    let s = i / n * per, z, y, a; if (s < L) { z = -L / 2 + s; y = h; a = 0; } else if ((s -= L) < PI * r) { const t = s / r; z = L / 2 + Math.sin(t) * r; y = r + Math.cos(t) * r; a = t; } else if ((s -= PI * r) < L) { z = L / 2 - s; y = 0; a = PI; } else { const t = (s - L) / r; z = -L / 2 - Math.sin(t) * r; y = r - Math.cos(t) * r; a = PI + t; }
    F.turned(x, y, z, a, 0, 0, () => { F.box('darkSteel', wide, 0.035, 0.175, 0, -0.018, 0, 0, 0, 0, 0); F.box('darkSteel', wide, 0.045, 0.03, 0, 0.018, 0.04, 0, 0, 0, 0); });
  }
  F.box(key, wide * 0.5, h * 0.42, L + r * 0.4, x, r, 0); for (const e of [-1, 1]) F.tube('darkSteel', [x - wide * 0.3, r, e * L / 2], [x + wide * 0.3, r, e * L / 2], r * 0.82, 20); for (const e of [-1, 1]) F.tube(key, [x - wide * 0.34, r, e * L / 2], [x + wide * 0.34, r, e * L / 2], r * 0.36, 14);
  const m = Math.round(L / 0.42); for (let i = 0; i < m; i++) { const z = -L / 2 + L * (i + 0.5) / m; F.tube('darkSteel', [x - wide * 0.32, 0.13, z], [x + wide * 0.32, 0.13, z], 0.11, 12); }
}
/** Louvres in a panel facing +z. */
const louvres = (F, sx, sy, n, x, y, z) => { F.box('void', sx, sy, 0.02, x, y, z, 0, 0, 0, 0); for (let i = 0; i < n; i++) F.box('darkSteel', sx, sy / n * 0.7, 0.02, x, y - sy / 2 + sy * (i + 0.5) / n, z + 0.02, 0.6, 0, 0, 0); for (const s of [-1, 1]) F.box('darkSteel', 0.04, sy + 0.06, 0.05, x + s * sx / 2, y, z + 0.02); };

/* ================================================================== the dump truck */

/** A rigid quarry truck, eight metres of it, loaded: inside the circle its landmark declares. */
export function buildDumpTruck(w) {
  return machineNode(w, 'dump-truck', F => {
    const R = 0.98, W = 0.72, Y = 'yellow';
    for (const s of [-1, 1]) { F.turned(s * 1.42, R, 2.15, 0, PI / 2, 0, () => tyre(F, 0, 0, 0, R, W)); for (const k of [0, 1]) F.turned(s * (0.80 + k * 0.76), R, -1.55, 0, PI / 2, 0, () => tyre(F, 0, 0, 0, R, 0.68)); }
    // The chassis: two box rails, cross tubes, axles, the struts over the front wheels, the drop tank, the hoists.
    for (const s of [-1, 1]) { F.beam(Y, [s * 0.42, 1.12, -2.7], [s * 0.42, 1.34, 3.2], 0.24, 0.46); F.tube('stainless', [s * 0.86, 1.05, 2.15], [s * 0.78, 1.72, 2.1], 0.1, 14); F.tube(Y, [s * 0.86, 1.38, 2.12], [s * 0.78, 1.95, 2.08], 0.15, 16); ram(F, [s * 0.62, 1.05, -0.3], [s * 0.62, 2.12, 0.75], 0.13, 0.62, 'darkSteel'); }
    for (const z of [-2.5, -0.8, 0.8, 2.9]) F.tube(Y, [-0.5, 1.2, z], [0.5, 1.2, z], 0.13, 12); F.tube('darkSteel', [-1.6, R, -1.55], [1.6, R, -1.55], 0.24, 16); F.ball('darkSteel', 0.42, 0, R, -1.55); F.tube('darkSteel', [-1.1, R, 2.15], [1.1, R, 2.15], 0.13, 12); F.tube('darkSteel', [0, 1.1, -1.4], [0, 1.25, 1.5], 0.09, 10);
    F.box(Y, 0.62, 0.62, 1.25, -1.0, 1.0, 0.45); F.cyl('darkSteel', 0.07, 0.07, 0.08, 10, -1.0, 1.34, 0.8); F.turned(1.0, 1.0, 0.45, PI / 2, 0, 0, () => shell(F, Y, [[0, -0.6], [0.26, -0.6], [0.31, -0.54], [0.31, 0.54], [0.26, 0.6], [0, 0.6]], 0, 0, 0, 20));
    // The deck, the grille and the nose, the ladders up either side of it.
    F.box(Y, 3.7, 0.1, 1.75, 0, 2.18, 2.75); F.box('grating', 3.5, 0.02, 1.6, 0, 2.245, 2.75, 0, 0, 0, 0); F.box(Y, 1.5, 1.15, 0.5, 0, 1.6, 3.35); louvres(F, 1.24, 0.92, 9, 0, 1.6, 3.61); F.box(Y, 3.3, 0.36, 0.3, 0, 0.98, 3.62);
    for (const s of [-1, 1]) {
      F.box(Y, 0.86, 0.3, 0.42, s * 1.28, 1.42, 3.5); for (const k of [-0.17, 0.17]) { F.turned(s * 1.28 + k, 1.42, 3.71, PI / 2, 0, 0, () => { shell(F, 'darkSteel', [[0, -0.05], [0.12, -0.05], [0.13, 0.02], [0.105, 0.02]], 0, 0, 0, 16); F.cyl('lantern', 0.1, 0.1, 0.012, 16, 0, 0.01, 0); }); }
      for (let i = 0; i < 5; i++) F.box('grating', 0.42, 0.03, 0.16, s * 0.95, 0.55 + i * 0.36, 3.86 - i * 0.05, 0, 0, 0, 0); for (const k of [-0.22, 0.22]) F.beam('rail', [s * 0.95 + k, 0.45, 3.9], [s * 0.95 + k, 3.1, 3.62], 0.035, 0.035);
      F.prism(Y, [[1.1, 1.55], [1.25, 2.1], [3.05, 2.1], [3.2, 1.55], [3.08, 1.5], [2.95, 1.98], [1.36, 1.98], [1.22, 1.5]], 0.8, q => { q.rotateY(-PI / 2); q.translate(s * 1.42 + 0.4, 0, 0); });
      F.railing('rail', s < 0 ? [[-0.6, 2.24, 3.6], [-1.82, 2.24, 3.6], [-1.82, 2.24, 1.95]] : [[1.82, 2.24, 1.95], [1.82, 2.24, 3.6], [1.2, 2.24, 3.6]], { h: 0.95, step: 0.8, r: 0.018 });
    }
    cab(F, 1.0, 2.24, 2.62, 1.25, 1.45, 1.3, Y); F.box('steel', 0.95, 0.75, 0.9, -0.9, 2.62, 2.5); F.tube('darkSteel', [-0.05, 2.2, 2.2], [-0.05, 3.35, 2.2], 0.09, 12); shell(F, 'darkSteel', [[0.16, 0], [0.2, 0.06], [0.2, 0.42], [0.1, 0.5]], -1.5, 2.24, 2.2, 16);
    // The body: plate, ribbed outside, its floor rising to the tail, a canopy over the cab.
    const top = 3.42, S = [[-3.7, 2.42, 1.55], [-2.2, 1.98, 1.62], [1.05, 1.66, 1.62], [1.42, 1.9, 1.62]];
    for (let i = 0; i < 3; i++) { const [z0, y0, a0] = S[i], [z1, y1, a1] = S[i + 1]; F.beam(Y, [0, y0, z0], [0, y1, z1], a0 + a1, 0.09); for (const s of [-1, 1]) { const T = z => top + (z + 3.7) * -0.03; F.loft(Y, [[[s * a0 * 0.99, y0, z0], [s * (a0 + 0.24), T(z0), z0], [s * (a0 + 0.16), T(z0), z0], [s * (a0 - 0.08), y0, z0]], [[s * a1 * 0.99, y1, z1], [s * (a1 + 0.24), T(z1), z1], [s * (a1 + 0.16), T(z1), z1], [s * (a1 - 0.08), y1, z1]]], { close: true, capA: true, capB: true }); } }
    for (const s of [-1, 1]) { for (const [z, y] of [[-3.3, 2.3], [-2.5, 2.06], [-1.6, 1.92], [-0.7, 1.84], [0.2, 1.75], [1.1, 1.7]]) F.beam(Y, [s * 1.68, y, z], [s * 1.93, top - 0.1, z], 0.12, 0.14); F.beam(Y, [s * 1.9, top + 0.02, -3.72], [s * 1.9, top - 0.13, 1.5], 0.16, 0.14); }
    F.beam(Y, [0, 1.9, 1.42], [0, top + 0.28, 1.75], 3.5, 0.1); F.box(Y, 3.75, 0.1, 1.75, 0, top + 0.32, 2.6, -0.03, 0, 0); F.box(Y, 3.75, 0.2, 0.1, 0, top + 0.28, 3.46); for (const x of [-1.2, -0.4, 0.4, 1.2]) { F.box(Y, 0.1, 0.12, 1.65, x, top + 0.42, 2.6, -0.03, 0, 0, 0); F.beam(Y, [x, 2.0, 1.52], [x, top + 0.2, 1.84], 0.1, 0.12); }
    for (const x of [-1.0, 0, 1.0]) F.beam(Y, [x, 1.88, -2.3], [x, 1.58, 1.0], 0.14, 0.16);
    F.heap('talus', 1.7, 2.45, 0.95, 0, 3.02, -1.1, { rings: 9, seg: 30, lump: 0.16 }); for (const [x, z, a, b, c, t] of [[-0.6, -0.4, 0.8, 0.55, 0.7, 0.4], [0.7, -1.7, 0.7, 0.5, 0.9, 1.1], [0.35, 0.35, 0.55, 0.4, 0.5, 2], [-0.8, -2.2, 0.6, 0.42, 0.5, 0.8]]) F.turned(x, 3.72 - Math.abs(z + 1) * 0.16, z, 0.3, t, 0.2, () => F.chunk('basalt', a, b, c, 0, 0, 0));
    F.box('white', 0.5, 0.3, 0.02, -1.0, 2.62, 2.97, 0, 0, 0, 0);
  }, 201);
}

/* ================================================================== the pit's machines */

/** A forty-tonne excavator: `reach` is the bucket's tip in its own frame. */
function excavator(F) {
  const Y = 'yellow';
  for (const s of [-1, 1]) crawler(F, s * 1.15, 4.2, 0.92, 0.6); F.box('darkSteel', 1.9, 0.4, 1.7, 0, 0.72, 0); F.cyl('darkSteel', 0.68, 0.68, 0.2, 28, 0, 1.0, 0);
  F.box(Y, 2.7, 0.3, 3.3, 0, 1.28, -0.55); F.loft(Y, [[-2.75, 0.55], [-2.55, 1.2], [-1.5, 1.3]].map(([z, h]) => [[-1.35, 1.35, z], [1.35, 1.35, z], [1.35, 1.35 + h, z], [-1.35, 1.35 + h, z]]), { close: true, capA: true, capB: true }); F.box(Y, 1.3, 1.05, 1.6, -0.62, 1.9, -0.75); F.box(Y, 0.82, 1.2, 1.0, 0.92, 1.95, -1.0); for (const x of [-0.65, 0.65]) F.at(x, 0, -2.62, PI, () => louvres(F, 0.9, 0.6, 6, 0, 2.0, 0.1)); F.at(1.35, 0, -1.7, PI / 2, () => louvres(F, 1.2, 0.6, 6, 0, 1.95, 0));
  F.tube('darkSteel', [0.7, 2.6, -1.9], [0.7, 3.2, -1.9], 0.08, 12); F.railing('rail', [[-1.25, 2.45, 0.0], [-1.25, 2.45, -1.5]], { h: 0.7, step: 0.8 }); cab(F, -0.84, 1.43, 0.72, 0.98, 1.65, 1.6, Y);
  // Boom, stick and bucket: plate boxes, their rams, the hoses along them.
  const A = [0.35, 1.75, 0.9], B = [0.35, 4.55, 4.0], C = [0.35, 2.0, 6.1];
  armPlate(F, Y, [[0.75, 1.55], [1.05, 1.42], [2.7, 4.0], [4.25, 4.35], [4.2, 4.78], [2.45, 4.72], [0.62, 1.95]], 0.46, 0.35); for (const s of [-1, 1]) ram(F, [0.35 + s * 0.36, 1.45, 1.35], [0.35 + s * 0.36, 3.75, 2.55], 0.09, 0.55); F.tube('darkSteel', [-0.1, 3.75, 2.55], [0.8, 3.75, 2.55], 0.07, 10); F.tube('darkSteel', [0.05, B[1], B[2]], [0.65, B[1], B[2]], 0.13, 14);
  armPlate(F, Y, [[3.55, 5.0], [3.85, 5.1], [4.3, 4.6], [6.2, 2.1], [6.02, 1.9], [3.85, 4.25]], 0.36, 0.35); ram(F, [0.35, 4.85, 2.5], [0.35, 5.02, 3.7], 0.095, 0.62); ram(F, [0.35, 4.85, 4.2], [0.35, 2.75, 6.05], 0.07, 0.6); F.beam('darkSteel', [0.35, 2.75, 6.05], [0.35, 2.3, 5.75], 0.3, 0.07); F.beam('darkSteel', [0.35, 2.75, 6.05], [0.35, 1.75, 6.5], 0.34, 0.07);
  F.tube('darkSteel', [0.0, C[1], C[2]], [0.7, C[1], C[2]], 0.1, 12);
  const back = []; for (let i = 0; i <= 8; i++) { const a = -0.5 + i / 8 * 2.9; back.push([6.0 - Math.sin(a) * 0.0 + Math.cos(a) * 0.62, 1.3 - Math.sin(a) * 0.62 + 0.35]); } const inner = back.map(([z, y]) => [z + (6.0 - z) * 0.09, y + (1.65 - y) * 0.09]).reverse(); armPlate(F, 'darkSteel', [...back, ...inner], 1.25, 0.35); for (const s of [-1, 1]) armPlate(F, 'darkSteel', [...back, [6.0, 1.75]], 0.05, 0.35 + s * 0.62); const e = back[8]; for (let i = 0; i < 5; i++) F.turned(0.35 - 0.52 + i * 0.26, e[1] + 0.04, e[0] - 0.06, 0.4, 0, 0, () => F.box('bare', 0.1, 0.09, 0.3, 0, 0, -0.08));
  for (const k of [-0.06, 0.06]) F.path('rubber', [[0.35 + k, 2.3, 0.9], [0.35 + k, 4.3, 2.1], [0.35 + k, 4.95, 2.9], [0.35 + k, 5.25, 3.6], [0.35 + k, 4.95, 4.2]], 0.024, 6);
}
/** A crawler drill: a mast with its feed, the rod in a hole, a dust hood, a rod carousel. */
function drillRig(F) {
  const G = 'red'; for (const s of [-1, 1]) crawler(F, s * 0.78, 2.7, 0.66, 0.36, { key: 'darkSteel' }); F.box('darkSteel', 1.3, 0.3, 1.8, 0, 0.55, 0); F.box(G, 1.5, 0.95, 1.7, 0.1, 1.25, -0.75); F.at(0.1, 0, -1.6, PI, () => louvres(F, 1.1, 0.6, 6, 0, 1.3, 0.01)); for (const s of [-1, 1]) F.at(0.1 + s * 0.75, 0, -0.75, s * PI / 2, () => louvres(F, 0.9, 0.55, 5, 0, 1.3, 0.01));
  cab(F, -0.35, 0.72, 0.62, 0.86, 1.5, 0.98, G); F.beam(G, [0.45, 1.2, 0.5], [0.45, 2.05, 1.75], 0.24, 0.28); ram(F, [0.45, 0.95, 0.75], [0.45, 1.75, 1.6], 0.06, 0.6, 'darkSteel');
  F.lattice('darkSteel', [0.45, 0.25, 2.05], [0.45, 5.9, 2.05], 0.34, 0.34, 10, { chord: 0.03, brace: 0.014, up: [0, 0, 1] }); F.box(G, 0.4, 0.55, 0.36, 0.45, 4.3, 2.32); F.tube('stainless', [0.45, 0.1, 2.36], [0.45, 4.1, 2.36], 0.035, 10); F.cyl('rubber', 0.24, 0.3, 0.42, 16, 0.45, 0.28, 2.36); for (let i = 0; i < 5; i++) { const [a, b] = out(i / 5 * TAU, 0.12); F.tube('stainless', [0.86 + a, 1.4, 2.05 + b], [0.86 + a, 4.4, 2.05 + b], 0.032, 8); } for (const y of [1.5, 4.3]) F.cyl('darkSteel', 0.19, 0.19, 0.05, 16, 0.86, y, 2.05);
  F.path('rubber', [[0.6, 0.35, 2.36], [1.15, 0.4, 1.9], [1.1, 0.9, 0.3], [0.75, 1.6, -0.3]], 0.07, 8); F.path('rubber', [[0.45, 4.6, 2.4], [0.25, 3.0, 1.9], [0.45, 1.9, 1.2]], 0.03, 6); F.cyl('steel', 0.3, 0.3, 0.8, 18, 0.72, 2.15, -0.7);
}
export function buildPitMachines(w) {
  const colliders = [], fy = (x, z) => w.getTerrainHeight(x, z);
  const [ex, ez, et] = [4.6, -22.6, PI + 0.32]; structure(w, 'pit-excavator', F => F.at(ex, fy(ex, ez), ez, et, () => excavator(F)), { seed: 211 });
  colliders.push({ x: ex, z: ez, radius: 2.6 }, { x: ex + Math.sin(et) * 4.6, z: ez + Math.cos(et) * 4.6, radius: 1.7 });
  const [dx, dz] = [6.6, -13.2]; structure(w, 'pit-drill', F => F.at(dx, fy(dx, dz), dz, -PI / 2 + 0.5, () => drillRig(F)), { seed: 212 }); colliders.push({ x: dx, z: dz, radius: 1.9 }, { x: dx + Math.sin(-PI / 2 + 0.5) * 2.1, z: dz + Math.cos(-PI / 2 + 0.5) * 2.1, radius: 0.7 });
  // Sawn blocks waiting for the crane, on their timbers.
  structure(w, 'pit-blocks', F => { for (const [x, z, t, a, b, c] of [[-10.8, -10.6, 0.05, 2.2, 1.3, 1.5], [8.2, -31.2, 0.12, 1.9, 1.2, 1.5]]) { const y = fy(x, z); for (const k of [-0.6, 0.6]) F.at(x, y, z, t, () => F.box('timber', 0.2, 0.18, c + 0.2, k, 0.09, 0)); dressedBlock(F, a, b, c, x, y + 0.18, z, t); colliders.push({ x, z, radius: 1.35 }); } }, { seed: 213 });
  return colliders;
}

/* ================================================================== the wheel loader */

export function buildLoader(w) {
  const x = 41, z = 74, t = -2.55, y = w.surfaceHeight(x, z), Y = 'yellow';
  structure(w, 'wheel-loader', F => F.at(x, y, z, t, () => {
    const R = 0.86; for (const s of [-1, 1]) for (const a of [-1.55, 1.55]) F.turned(s * 1.08, R, a, 0, PI / 2, 0, () => tyre(F, 0, 0, 0, R, 0.62, { rim: 'white' }));
    for (const a of [-1.55, 1.55]) { F.tube('darkSteel', [-0.95, R, a], [0.95, R, a], 0.16, 14); F.ball('darkSteel', 0.28, 0, R, a); } F.box(Y, 1.15, 0.75, 1.9, 0, 1.15, -1.45); F.box(Y, 1.05, 0.7, 1.5, 0, 1.15, 1.2); F.tube('darkSteel', [0, 0.75, 0.1], [0, 1.6, 0.1], 0.16, 14);
    F.loft(Y, [[-2.95, 0.72], [-2.7, 1.0], [-0.95, 1.12]].map(([a, h]) => [[-0.72, 1.4, a], [0.72, 1.4, a], [0.66, 1.4 + h, a], [-0.66, 1.4 + h, a]]), { close: true, capA: true, capB: true }); F.at(0, 0, -2.93, PI, () => louvres(F, 1.0, 0.6, 7, 0, 1.78, 0.03)); for (const s of [-1, 1]) { F.at(s * 0.7, 0, -1.9, s * PI / 2, () => louvres(F, 1.0, 0.5, 5, 0, 1.85, 0)); F.prism(Y, [[-2.4, 1.72], [-2.2, 1.95], [-0.9, 1.95], [-0.7, 1.72]], 0.6, q => { q.rotateY(-PI / 2); q.translate(s * 1.08 + 0.3, 0, 0); }); F.prism(Y, [[0.75, 1.72], [0.95, 1.95], [2.1, 1.95], [2.3, 1.7]], 0.55, q => { q.rotateY(-PI / 2); q.translate(s * 1.1 + 0.275, 0, 0); }); for (let i = 0; i < 3; i++) F.box('grating', 0.34, 0.03, 0.4, s * 0.98, 0.55 + i * 0.4, -0.12, 0, 0, 0, 0); }
    F.box('darkSteel', 1.5, 0.5, 0.4, 0, 1.1, -2.95); F.tube('darkSteel', [0.35, 2.5, -1.7], [0.35, 3.1, -1.7], 0.07, 12); cab(F, 0, 1.6, -0.35, 1.3, 1.7, 1.3, Y);
    for (const s of [-1, 1]) { armPlate(F, Y, [[1.3, 1.75], [1.55, 1.95], [2.6, 1.35], [3.35, 0.62], [3.2, 0.42], [2.45, 0.95], [1.35, 1.5]], 0.14, s * 0.5); ram(F, [s * 0.5, 1.0, 1.3], [s * 0.5, 1.15, 2.5], 0.075, 0.6, 'darkSteel'); } F.tube(Y, [-0.5, 1.0, 2.6], [0.5, 1.0, 2.6], 0.12, 12); F.beam(Y, [0, 1.55, 2.3], [0, 0.85, 2.75], 0.16, 0.14); ram(F, [0, 1.72, 1.35], [0, 1.6, 2.3], 0.08, 0.6, 'darkSteel');
    const pr = [[3.3, 1.35], [3.2, 0.9], [3.24, 0.42], [3.45, 0.12], [4.45, 0.04]], back = pr.map(([a, b]) => [a + 0.05, b + 0.05]).reverse(); armPlate(F, Y, [...pr, ...back], 2.75, 0); for (const s of [-1, 1]) armPlate(F, Y, [...pr, [3.55, 1.38]], 0.05, s * 1.36); F.box('bare', 2.78, 0.04, 0.22, 0, 0.05, 4.5, 0.05, 0, 0, 0); F.heap('gravel', 1.28, 0.62, 0.55, 0, 0.5, 3.8, { rings: 6, seg: 24 });
  }), { seed: 221 });
  const f = 2.4; return [{ x: x - Math.sin(t) * 1.4, z: z - Math.cos(t) * 1.4, radius: 1.75 }, { x: x + Math.sin(t) * 0.9, z: z + Math.cos(t) * 0.9, radius: 1.7 }, { x: x + Math.sin(t) * (f + 1), z: z + Math.cos(t) * (f + 1), radius: 1.6 }];
}

/* ================================================================== the train */

export function buildTrain(w) {
  const X = RAIL_X, colliders = [], rail = z => w.surfaceHeight(X, z) + 0.397, GA = 0.6;
  const on = (F, z, half, build) => { const a = rail(z - half), b = rail(z + half); F.turned(X, (a + b) / 2, z, Math.atan2(a - b, 2 * half), 0, 0, build); };
  const bogie = (F, z, r = 0.38, half = 0.78) => { for (const k of [-half, half]) { for (const s of [-1, 1]) F.turned(s * GA, r, z + k, 0, s > 0 ? PI : 0, 0, () => railWheel(F, 0, 0, 0, r)); F.tube('darkSteel', [-0.8, r, z + k], [0.8, r, z + k], 0.06, 10); for (const s of [-1, 1]) F.box('darkSteel', 0.2, 0.26, 0.26, s * 0.82, r, z + k); } for (const s of [-1, 1]) { armPlate(F, 'darkSteel', [[z - half - 0.25, r - 0.08], [z - half - 0.25, r + 0.2], [z - 0.3, r + 0.36], [z + 0.3, r + 0.36], [z + half + 0.25, r + 0.2], [z + half + 0.25, r - 0.08], [z + 0.35, r - 0.14], [z - 0.35, r - 0.14]], 0.09, s * 0.88); for (const k of [-0.16, 0.16]) F.ring('darkSteel', 0.075, 0.022, s * 0.95, r + 0.02, z + k, PI / 2, 0); } F.box('darkSteel', 1.7, 0.16, 0.44, 0, r + 0.36, z); };
  const ends = (F, L) => { for (const e of [-1, 1]) { F.box('red', 2.3, 0.34, 0.12, 0, 0.98, e * L / 2); for (const s of [-1, 1]) { F.tube('darkSteel', [s * 0.78, 1.0, e * (L / 2 + 0.06)], [s * 0.78, 1.0, e * (L / 2 + 0.38)], 0.09, 12); F.tube('bare', [s * 0.78, 1.0, e * (L / 2 + 0.36)], [s * 0.78, 1.0, e * (L / 2 + 0.41)], 0.2, 20); } F.box('darkSteel', 0.1, 0.16, 0.3, 0, 0.92, e * (L / 2 + 0.18)); F.ring('darkSteel', 0.1, 0.03, 0, 0.82, e * (L / 2 + 0.34), 0, PI / 2); } };
  structure(w, 'shunter', F => on(F, 27.2, 3, () => {
    // A centre-cab diesel: long hood, short hood, walks either side.
    const L = 8.2; for (const k of [-2.5, 2.5]) bogie(F, k, 0.44, 0.85); F.box('darkSteel', 2.2, 0.34, L, 0, 1.16, 0); F.box('blue', 2.5, 0.08, L, 0, 1.36, 0); ends(F, L); F.box('darkSteel', 1.9, 0.6, 1.7, 0, 0.72, 0);
    for (const [z0, z1] of [[1.0, 3.85], [-3.85, -1.0]]) { const m = (z0 + z1) / 2, l = z1 - z0; F.box('blue', 1.44, 1.35, l, 0, 2.05, m, 0, 0, 0, 0.07); F.box('blue', 1.2, 0.12, l - 0.2, 0, 2.77, m); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = z0 + l * (i + 0.5) / 4; F.box('blue', 0.03, 1.12, l / 4 - 0.07, s * 0.735, 2.02, z, 0, 0, 0, 0); F.at(s * 0.75, 0, z, s * PI / 2, () => louvres(F, l / 4 - 0.22, 0.42, 5, 0, 2.3, 0)); F.box('stainless', 0.03, 0.12, 0.03, s * 0.765, 1.8, z + l / 8 - 0.1); } F.cyl('darkSteel', 0.36, 0.36, 0.07, 22, 0, 2.86, m); }
    for (const e of [-1, 1]) { F.at(0, 0, e * 3.86, e > 0 ? 0 : PI, () => { louvres(F, 1.0, 0.8, 8, 0, 1.95, 0.0); for (const s of [-1, 1]) F.turned(s * 0.5, 2.6, 0.02, PI / 2, 0, 0, () => { shell(F, 'darkSteel', [[0, -0.04], [0.12, -0.04], [0.13, 0.05], [0.1, 0.05]], 0, 0, 0, 16); F.cyl('lantern', 0.095, 0.095, 0.012, 16, 0, 0.035, 0); }); for (let i = 0; i < 5; i++) F.box('yellow', 0.2, 0.32, 0.02, -0.9 + i * 0.45, 0.98, 0.31, 0, 0, 0.6, 0); }); F.railing('rail', [[-1.2, 1.4, e * 4.05], [-0.5, 1.4, e * 4.05]], { h: 1, step: 0.7 }); F.railing('rail', [[0.5, 1.4, e * 4.05], [1.2, 1.4, e * 4.05]], { h: 1, step: 0.7 }); for (const s of [-1, 1]) { F.railing('rail', [[s * 1.22, 1.4, e * 1.1], [s * 1.22, 1.4, e * 3.6]], { h: 1, step: 1.2 }); for (let i = 0; i < 3; i++) F.box('grating', 0.34, 0.03, 0.5, s * 1.08, 0.45 + i * 0.32, e * 3.85, 0, 0, 0, 0); } }
    cab(F, 0, 1.4, 0, 2.3, 2.35, 1.9, 'blue', { rops: false }); F.tube('darkSteel', [0.45, 2.8, 1.5], [0.45, 3.35, 1.5], 0.09, 12); for (const k of [-0.2, 0.2]) F.turned(k - 0.5, 3.95, 0.5, PI / 2, 0, 0, () => shell(F, 'brass', [[0.03, -0.3], [0.035, 0.1], [0.09, 0.25]], 0, 0, 0, 12));
  }), { seed: 231 }); colliders.push({ minX: X - 1.35, maxX: X + 1.35, minZ: 22.6, maxZ: 31.8 });
  structure(w, 'hopper-wagons', F => { for (let i = 0; i < 4; i++) { const z = 35.8 + i * 7.35, full = i > 0; on(F, z, 2.4, () => {
    const L = 6.3; for (const k of [-2.1, 2.1]) bogie(F, k, 0.38, 0.6); for (const s of [-1, 1]) F.beam('darkSteel', [s * 0.9, 1.0, -L / 2], [s * 0.9, 1.0, L / 2], 0.14, 0.26); ends(F, L);
    F.loft('rusted', [ring4(0.55, 1.1, 0.72), ring4(1.2, 2.2, 1.55), ring4(1.28, 2.95, 1.75), ring4(1.32, 3.0, 3.0)], { close: true, capA: true }); F.loft('rusted', [ring4(1.27, 2.95, 3.0), ring4(1.22, 2.9, 1.8), ring4(0.5, 1.0, 0.8)], { close: true, toward: [0, 1, 0] }); for (const s of [-1, 1]) { F.box('rusted', 0.12, 0.12, 6.12, s * 1.34, 3.0, 0); F.box('rusted', 2.8, 0.12, 0.12, 0, 3.0, s * 3.03); for (let k = -3; k <= 3; k++) F.box('rusted', 0.09, 1.25, 0.12, s * 1.36, 2.36, k * 0.92); for (const e of [-1, 1]) F.beam('rusted', [s * 0.9, 1.1, e * 2.75], [s * 1.1, 1.75, e * 2.75], 0.1, 0.1); F.beam('steel', [s * 0.62, 0.72, -1.1], [s * 0.62, 0.72, 1.1], 0.08, 0.14); }
    if (full) F.heap('gravel', 1.24, 2.8, 0.62, 0, 2.7, 0, { rings: 7, seg: 30, lump: 0.1 }); F.box('white', 0.02, 0.26, 0.6, 1.42, 2.55, -1.38, 0, 0, 0, 0); F.box('white', 0.02, 0.26, 0.6, -1.42, 2.55, 1.38, 0, 0, 0, 0); for (let k = 0; k < 5; k++) F.box('rail', 0.36, 0.03, 0.03, -0.9, 1.3 + k * 0.36, 3.12, 0, 0, 0, 0); F.turned(1.1, 1.25, 2.2, 0, PI / 2, 0, () => F.ring('red', 0.2, 0.02, 0, 0, 0));
  }); } }, { seed: 232 }); colliders.push({ minX: X - 1.5, maxX: X + 1.5, minZ: 31.8, maxZ: 61.6 });
  return colliders;
}

/* ================================================================== the bucket wheel */

/** Sixty metres of it, on the plain past the walk, its wheel turning in the bank it has cut. */
export function buildBucketWheel(w) {
  const x = -66, z = 116, t = 2.2, y = w.surfaceHeight(x, z), K = 'yellow', H = 30, tip = [0, 8.2, 31], pivot = [0, 11, 3];
  structure(w, 'bucket-wheel', F => F.at(x, y, z, t, () => {
    for (const [a, b] of [[-5, -4], [5, -4], [0, 6]]) { F.at(a, 0, b, 0, () => { for (const s of [-1, 1]) crawler(F, s * 1.5, 9.5, 2.0, 1.9, { key: 'darkSteel' }); F.box(K, 2.2, 1.3, 4, 0, 2.2, 0); }); F.beam(K, [a, 2.6, b], [a * 0.35, 5.6, b * 0.3], 1.3, 1.5); }
    F.cyl(K, 5.2, 4.6, 1.5, 40, 0, 6.2, 0); F.cyl('darkSteel', 4.9, 4.9, 0.4, 40, 0, 7.1, 0); F.box(K, 8.5, 2.2, 13, 0, 8.4, -2); for (const s of [-1, 1]) { F.railing('rail', [[s * 4.7, 9.5, -8.4], [s * 4.7, 9.5, 4.4]], { h: 1.1, step: 2, r: 0.04 }); F.box('grating', 1.1, 0.06, 13, s * 4.4, 9.5, -2, 0, 0, 0, 0); for (let i = 0; i < 6; i++) F.box('pane', 0.05, 0.9, 1.3, s * 4.27, 8.5, -7.4 + i * 2.1, 0, 0, 0, 0); }
    // The mast and what hangs from it: the wheel's boom forward, the discharge boom aft, the counterweight.
    const top = [0, H, -3]; for (const s of [-1, 1]) { hsec(F, K, [s * 3.6, 9.5, 1], [s * 1.2, H, -3], 0.8, 0.7); hsec(F, K, [s * 3.6, 9.5, -7.5], [s * 1.2, H, -3], 0.7, 0.6); for (const h of [0.35, 0.7]) F.beam(K, lerp3([s * 3.6, 9.5, 1], [s * 1.2, H, -3], h), lerp3([s * 3.6, 9.5, -7.5], [s * 1.2, H, -3], h), 0.35, 0.35); } for (const h of [0.35, 0.7, 1]) F.beam(K, lerp3([-3.6, 9.5, 1], [-1.2, H, -3], h), lerp3([3.6, 9.5, 1], [1.2, H, -3], h), 0.35, 0.35);
    F.lattice(K, pivot, tip, 4.2, 2.6, 11, { chord: 0.22, brace: 0.1, h0: 3.6, h1: 2.0 }); F.lattice(K, [0, 11, -8], [0, 14, -21], 5, 4, 5, { chord: 0.24, brace: 0.11, h0: 3.4, h1: 3 }); F.box('concrete', 6, 4.2, 4.5, 0, 13.2, -22.5); F.lattice(K, [3, 9, -5], [26, 12.5, -22], 2.4, 1.8, 10, { chord: 0.16, brace: 0.07, h0: 2, h1: 1.6 }); F.beam('belt', [0, 11.6, 3], [0, 9.4, 29], 1.5, 0.12); F.beam('gravel', [0, 11.8, 3], [0, 9.55, 29], 0.9, 0.2); F.beam('belt', [3, 9.5, -5], [26, 13, -22], 1.3, 0.12);
    for (const s of [-1, 1]) { F.tube('rope', [s * 1.2, H, -3], [s * 1.6, tip[1] + 1.4, 24], 0.07, 6); F.tube('rope', [s * 1.2, H, -3], [s * 1.7, 12, 13], 0.07, 6); F.tube('rope', [s * 1.2, H, -3], [s * 2.2, 15, -20.5], 0.08, 6); F.tube('rope', top, [22, 13.2, -19], 0.05, 5); }
    cab(F, 3.0, 10.4, 21, 2.0, 2.3, 2.4, 'white'); F.tube('darkSteel', [-1.9, tip[1], tip[2]], [1.9, tip[1], tip[2]], 0.55, 18); F.box(K, 1.8, 2, 3.2, -2.4, tip[1] + 0.4, tip[2] - 1.6); stair(F, [-7.5, 0, 3], [-5.0, 9.5, -7], 1.1);
    F.heap('talus', 8, 7, 4.5, 27, -0.6, -23, { rings: 9, seg: 30 });
  }), { phys: 'ambient', lod: 1, seed: 241 });
  // The bank it works, stepped as the wheel has left it.
  const wheel = mover(w, 'bucket-wheel-rotor', F => {
    const R = 5.4; F.turned(0, 0, 0, 0, 0, PI / 2, () => { for (const e of [-0.75, 0.75]) shell(F, K, [[R - 0.7, e - 0.09], [R, e - 0.09], [R, e + 0.09], [R - 0.7, e + 0.09], [R - 0.7, e - 0.09]], 0, 0, 0, 44); shell(F, K, [[R - 0.62, -0.7], [R - 0.62, 0.7]], 0, 0, 0, 44); });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; for (const e of [-0.6, 0.6]) F.beam(K, [e, 0, 0], [e, Math.cos(a) * (R - 0.6), Math.sin(a) * (R - 0.6)], 0.24, 0.3); F.turned(0, Math.cos(a) * (R + 0.35), Math.sin(a) * (R + 0.35), a, 0, 0, () => { F.loft('darkSteel', [ring4(0.95, 0.5, -0.45), ring4(1.05, 0.75, 0.2, 0.1), ring4(1.1, 0.8, 0.75, 0.3)], { close: true, capA: true }); for (let k = -2; k <= 2; k++) F.box('bare', 0.16, 0.42, 0.12, k * 0.45, 0.85, 1.05, 0.5, 0, 0, 0); }); } F.tube('darkSteel', [-1.2, 0, 0], [1.2, 0, 0], 0.95, 24);
  }, { seed: 242, lod: 1 });
  wheel.rotation.order = 'YXZ'; wheel.rotation.y = t; wheel.position.set(x + Math.sin(t) * tip[2], y + tip[1], z + Math.cos(t) * tip[2]); w.scene.add(wheel);
  w.moving.push(s => { wheel.rotation.x = s * 0.16; });
  return [];
}
