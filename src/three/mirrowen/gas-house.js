/**
 * mirrowen/gas-house.js — The machines of the buoy gas house (site-8): everything in it is a closed container.
 *
 * A receiver on two saddles lies behind the plate, part full of liquid with its vapour over it, a gauge glass on its face at either end and a dial on
 * its crown. Four storage cylinders stand in a frame on the left, joined by one copper main. A belt-driven compressor stands on the right with its
 * flywheel, its motor and its cooling bottle. All in the host frame (`stations.js`): x to the player's right, z toward the player.
 *
 * Built with the refinery's verbs (`quicklight/parts.js`) over this world's Forge, in this world's coats.
 */

import * as THREE from 'three';
import { Forge } from './forge.js';
import { out, shell, vessel, band, pipe, flange, valve, motor } from '../quicklight/parts.js';

const PI = Math.PI, TAU = PI * 2;
/** The coats the shared verbs ask for by name, out of this harbour's wardrobe. */
const COATS = { stainless: 'steel', galv: 'zinc', pipeGrey: 'tankSteel', motorGreen: 'ironGreen', paint: 'paint2' };

/** A dial: a turned brass case, a white face with its ticks and figures' ring, a needle, a bead of glass. Faces +z at (x, y, z). */
function dial(F, x, y, z, r, needle) {
  F.turned(x, y, z, PI / 2, 0, 0, () => {
    shell(F, 'brass', [[r * 0.55, -0.06], [r * 0.96, -0.05], [r, -0.02], [r * 1.08, 0], [r * 1.08, 0.016], [r * 0.98, 0.024], [r * 0.92, 0.012]], 0, 0, 0, 40);
    F.cyl('paint2', r * 0.93, r * 0.93, 0.012, 40, 0, 0.004, 0);
    for (let i = 0; i <= 30; i++) { const a = PI * 0.75 + i / 30 * PI * 1.5, big = i % 5 === 0, q = r * (big ? 0.74 : 0.79); F.turned(Math.cos(a) * q, 0.0115, Math.sin(a) * q, 0, -a, 0, () => F.box('soot', r * (big ? 0.2 : 0.1), 0.002, big ? 0.006 : 0.003, 0, 0, 0, 0, 0, 0, 0)); }
    const a = PI * 0.75 + needle * PI * 1.5; F.turned(0, 0.017, 0, 0, -a, 0, () => { F.box('soot', r * 0.86, 0.003, 0.009, r * 0.26, 0, 0, 0, 0, 0, 0); }); F.cyl('brass', r * 0.09, r * 0.09, 0.016, 14, 0, 0.018, 0);
  });
}
/** A ring of rivet heads round a shell of radius `r` about y, at height `h`. */
function rivets(F, key, x, y, z, r, h, n, d = 0.013) { for (let i = 0; i < n; i++) { const [a, b] = out(i / n * TAU, r); F.ball(key, d, x + a, y + h, z + b, 1, 7); } }

/** A riveted shell about y: courses that lap over one another, two rows of rivets at each lap, dished ends flanged in. */
function riveted(F, key, x, y, z, r, H, courses, { seam = 0 } = {}) {
  const c = H / courses, pts = [], n = Math.round(r * 62), dish = 0.42;
  for (let i = 0; i <= 7; i++) { const a = (1 - i / 7) * PI / 2; pts.push([r * Math.cos(a), -r * dish * Math.sin(a)]); }
  for (let i = 0; i < courses; i++) { const q = i % 2 ? r - 0.012 : r; pts.push([q, i * c + 0.002], [q, (i + 1) * c - 0.002]); }
  for (let i = 0; i <= 7; i++) { const a = i / 7 * PI / 2; pts.push([(r - 0.006) * Math.cos(a), H + r * dish * Math.sin(a)]); }
  shell(F, key, pts, x, y, z, 48);
  for (let i = 0; i <= courses; i++) for (const o of i === 0 ? [0.035] : i === courses ? [-0.035] : [-0.04, 0.04]) { const under = o > 0 ? i : i - 1; rivets(F, key, x, y, z, (under % 2 ? r - 0.012 : r) + 0.001, i * c + o, n); }
  // The long seam of each course, its butt strap and rivets, turned a little from the one under it.
  for (let i = 0; i < courses; i++) { const t = seam + (i % 2 ? 0.5 : 0), q = i % 2 ? r - 0.012 : r, [a, b] = out(t, q + 0.004); F.turned(x + a, y + (i + 0.5) * c, z + b, 0, t, 0, () => F.box(key, 0.11, c - 0.16, 0.012, 0, 0, 0)); for (let h = 0.13; h < c - 0.1; h += 0.075) for (const s of [-1, 1]) { const [u, v] = out(t + s * 0.032 / q, q + 0.011); F.ball(key, 0.011, x + u, y + i * c + h, z + v, 1, 6); } }
}

/** A gauge glass on a flat face looking along +z: two cocks, the tube between them, liquid up to `level` of it, three guard rods. */
function gaugeGlass(F, x, y0, y1, z, level) {
  for (const y of [y0, y1]) { F.tube('brass', [x, y, z - 0.1], [x, y, z], 0.018, 12); F.box('brass', 0.055, 0.06, 0.055, x, y, z, 0, 0, 0, 0.012); F.tube('brass', [x - 0.055, y, z], [x + 0.055, y, z], 0.012, 10); F.cyl('brass', 0.024, 0.024, 0.045, 6, x, y + (y === y0 ? 0.045 : -0.045), z); F.tube('timberDark', [x + 0.055, y, z], [x + 0.055, y - 0.09, z + 0.01], 0.01, 8); }
  const a = y0 + 0.06, b = y1 - 0.06, L = b - a, m = a + L * level;
  F.cyl('gaugeLiquid', 0.0085, 0.0085, m - a, 14, x, (a + m) / 2, z, 0, 0, 0, 0); F.cyl('glass', 0.0125, 0.0125, L, 18, x, (a + b) / 2, z, 0, 0, 0, 0);
  for (const [p, q] of [[-0.035, 0.02], [0.035, 0.02], [0, 0.045]]) F.tube('brass', [x + p, y0 + 0.02, z + q], [x + p, y1 - 0.02, z + q], 0.0035, 6);
  for (let i = 0; i <= 10; i++) F.box('paint2', i % 5 ? 0.03 : 0.05, 0.003, 0.003, x - 0.065, a + L * i / 10, z - 0.004, 0, 0, 0, 0); F.box('brass', 0.055, L, 0.003, x - 0.07, (a + b) / 2, z - 0.008, 0, 0, 0, 0);
}
/** A safety valve on a branch at p: the seat's body, a lever on its fulcrum, the weight hung on it. */
function leverValve(F, x, y, z, s = 1) {
  F.cyl('darkSteel', 0.075, 0.075, 0.03, 20, x, y + 0.015, z); shell(F, 'brass', [[0.045, 0], [0.045, 0.07], [0.062, 0.09], [0.062, 0.15], [0.04, 0.165], [0.0, 0.168]], x, y + 0.03, z, 24); F.tube('steel', [x, y + 0.19, z], [x, y + 0.25, z], 0.01, 8);
  F.box('steel', 0.62, 0.028, 0.012, x + s * 0.21, y + 0.25, z, 0, 0, 0, 0.003); for (const d of [-0.012, 0.012]) F.box('brass', 0.024, 0.16, 0.006, x - s * 0.075, y + 0.19, z + d, 0, 0, 0, 0); F.tube('steel', [x + s * 0.4, y + 0.25, z], [x + s * 0.4, y + 0.19, z], 0.006, 6);
  shell(F, 'darkSteel', [[0, 0], [0.055, 0.004], [0.06, 0.02], [0.06, 0.1], [0.05, 0.115], [0, 0.118]], x + s * 0.4, y + 0.075, z, 24);
}
/** A foundation bolt, its washer and nut. */
const bolt = (F, x, y, z) => { F.cyl('steel', 0.03, 0.03, 0.006, 14, x, y + 0.003, z); F.cyl('steel', 0.02, 0.02, 0.024, 6, x, y + 0.018, z, 0, 0, 0, 0.002); F.cyl('steel', 0.01, 0.01, 0.05, 8, x, y + 0.03, z, 0, 0, 0, 0.002); };

/** @returns {THREE.Group} the machines, in the host frame. */
export function gasHouse(w) {
  const M = Object.assign(Object.create(w.M), Object.fromEntries(Object.entries(COATS).map(([k, v]) => [k, w.M[v]])));
  const F = new Forge(Object.create(w.ctx, { M: { value: M } }), 77), body = new THREE.Group(); body.name = 'gas-house-plant';

  /* THE RECEIVER, on its saddles behind the plate. */
  const Z = -2.72, Y = 1.42, R = 0.46, L = 3.5;
  F.turned(0, Y, Z, 0, 0, PI / 2, () => riveted(F, 'tankGreen', 0, -L / 2, 0, R, L, 4, { seam: -0.6 }));
  for (const x of [-1.2, 1.2]) {
    const pts = [[-0.5, 0]]; pts.push([-0.42, Y - 0.12 - 0.34]); for (let i = 0; i <= 12; i++) { const a = PI + 0.42 + i / 12 * (PI - 0.84); pts.push([Math.cos(a) * (R + 0.004), Y - 0.3 + Math.sin(a) * (R + 0.004) + 0.3 - 0.14]); } pts.push([0.42, Y - 0.12 - 0.34], [0.5, 0]);
    F.prism('ironGreen', pts, 0.2, g => { g.rotateY(PI / 2); g.translate(x - 0.1, 0.14, Z); }); F.box('ironGreen', 0.32, 0.03, 1.08, x, 0.155, Z); F.chunk('granite', 0.62, 0.14, 1.12, x, 0.07, Z, 0, { round: 0.1, wear: 0.004, chip: 0.012 });
    for (const s of [-1, 1]) for (const q of [-0.12, 0.12]) bolt(F, x + q, 0.17, Z + s * 0.48);
  }
  for (const s of [-1, 1]) gaugeGlass(F, s * 1.95, Y - 0.24, Y + 0.24, Z + 0.34, 0.52);
  for (const s of [-1, 1]) for (const y of [-0.24, 0.24]) F.tube('brass', [s * (L / 2 + 0.05), Y + y, Z + 0.2], [s * 1.95, Y + y, Z + 0.26], 0.016, 10);
  // Its crown: the manhole with its dogs, the dial over the plate, the lever valve, the vapour branch.
  F.cyl('ironGreen', 0.21, 0.23, 0.14, 32, -0.72, Y + R + 0.02, Z); F.cyl('ironGreen', 0.25, 0.25, 0.04, 32, -0.72, Y + R + 0.11, Z); for (let i = 0; i < 10; i++) { const [a, b] = out(i / 10 * TAU, 0.215); F.cyl('steel', 0.018, 0.018, 0.028, 6, -0.72 + a, Y + R + 0.144, Z + b, 0, 0, 0, 0.002); } F.tube('steel', [-0.82, Y + R + 0.13, Z], [-0.82, Y + R + 0.21, Z], 0.011, 8); F.tube('steel', [-0.62, Y + R + 0.13, Z], [-0.62, Y + R + 0.21, Z], 0.011, 8); F.tube('steel', [-0.82, Y + R + 0.21, Z], [-0.62, Y + R + 0.21, Z], 0.011, 8);
  pipe(F, 'copper', [[0, Y + R - 0.02, Z], [0, Y + R + 0.2, Z], [0, Y + R + 0.2, Z + 0.12], [0, Y + R + 0.34, Z + 0.12]], 0.014, { seg: 12, bend: 0.05 }); dial(F, 0, Y + R + 0.5, Z + 0.14, 0.17, 0.36);
  leverValve(F, 0.62, Y + R - 0.005, Z, 1);
  pipe(F, 'copper', [[1.42, Y + R - 0.03, Z], [1.42, 3.05, Z], [4.05, 3.05, Z], [4.05, 3.05, -1.9], [4.05, 1.62, -1.9]], 0.042, { seg: 18, bend: 0.16 }); valve(F, [1.42, Y + R + 0.36, Z], [0, 1, 0], 0.042, { key: 'brass', up: [0, 0, 1] }); flange(F, [1.42, Y + R - 0.015, Z], [0, 1, 0], 0.045);
  pipe(F, 'copper', [[-1.42, Y + R - 0.03, Z], [-1.42, 3.05, Z], [-4.6, 3.05, Z]], 0.042, { seg: 18, bend: 0.16 }); valve(F, [-1.42, Y + R + 0.36, Z], [0, 1, 0], 0.042, { key: 'brass', up: [0, 0, 1] }); flange(F, [-1.42, Y + R - 0.015, Z], [0, 1, 0], 0.045);
  pipe(F, 'ironGreen', [[0, Y - R + 0.03, Z], [0, 0.42, Z], [0, 0.42, -3.24]], 0.05, { seg: 16, bend: 0.14 }); valve(F, [0, 0.74, Z], [0, 1, 0], 0.045, { key: 'ironGreen', up: [0, 0, 1] });
  for (const x of [-3.0, 2.9]) { F.tube('darkSteel', [x, 3.1, Z], [x, 3.1, -3.29], 0.014, 8); F.ring('darkSteel', 0.05, 0.01, x, 3.05, Z, 0, PI / 2, 20, 8); }

  /* THE STORAGE CYLINDERS, left: four in a frame, every one shut by its own valve on one main. */
  for (const [i, [x, z]] of [[-5.75, -2.2], [-4.45, -2.2], [-5.75, -0.55], [-4.45, -0.55]].entries()) {
    riveted(F, i === 3 ? 'paintRed' : 'tankGreen', x, 0.62, z, 0.52, 1.95, 3, { seam: 0.9 - i * 0.2 });
    for (let k = 0; k < 4; k++) { const [a, b] = out(k / 4 * TAU + PI / 4, 0.44); F.tube('ironGreen', [x + a, 0.1, z + b], [x + a * 0.98, 0.72, z + b * 0.98], 0.035, 12); F.cyl('ironGreen', 0.075, 0.085, 0.03, 18, x + a, 0.115, z + b); }
    const top = 0.62 + 1.95 + 0.52 * 0.42; F.cyl('brass', 0.04, 0.05, 0.09, 18, x, top + 0.03, z); valve(F, [x, top + 0.2, z], [0, 1, 0], 0.026, { key: 'brass', up: [0, 0, 1] });
    pipe(F, 'copper', [[x, top + 0.32, z], [x, 3.3, z], [x, 3.3, -2.72]], 0.024, { seg: 14, bend: 0.1 }); dial(F, x + 0.0, 1.98, z + 0.56, 0.085, [0.62, 0.62, 0.62, 0.2][i]); F.tube('brass', [x, 1.98, z + 0.49], [x, 1.98, z + 0.53], 0.014, 10);
  }
  pipe(F, 'copper', [[-6.2, 3.3, -2.72], [-4.45, 3.3, -2.72], [-4.45, 3.05, -2.72]], 0.036, { seg: 16, bend: 0.1 });
  F.span('concrete', -6.5, -3.72, 0, 0.1, -2.95, 0.16);

  /* THE COMPRESSOR, right: bed, crankcase, cylinder with its fins, flywheel, motor and belt, the cooling bottle after it. */
  F.chunk('concrete', 2.7, 0.18, 2.9, 4.85, 0.09, -1.25, 0, { round: 0.05, wear: 0.003, chip: 0.01 }); F.box('ironGreen', 1.1, 0.1, 1.5, 4.55, 0.23, -1.35, 0, 0, 0, 0.02); for (const [x, z] of [[4.08, -2.02], [5.02, -2.02], [4.08, -0.68], [5.02, -0.68]]) bolt(F, x, 0.28, z);
  F.box('ironGreen', 0.62, 0.62, 0.84, 4.45, 0.59, -1.35, 0, 0, 0, 0.07); F.box('ironGreen', 0.02, 0.4, 0.56, 4.13, 0.6, -1.35, 0, 0, 0, 0.004); for (const y of [0.44, 0.6, 0.76]) for (const z of [-1.6, -1.1]) F.tube('steel', [4.125, y, z], [4.1, y, z], 0.014, 6);
  F.cyl('ironGreen', 0.17, 0.21, 0.1, 32, 4.45, 0.94, -1.35); for (let i = 0; i < 11; i++) F.cyl('darkSteel', 0.245, 0.245, 0.012, 36, 4.45, 1.03 + i * 0.034, -1.35, 0, 0, 0, 0.002); F.cyl('darkSteel', 0.185, 0.185, 0.4, 32, 4.45, 1.2, -1.35); F.cyl('ironGreen', 0.24, 0.24, 0.13, 36, 4.45, 1.47, -1.35); for (let i = 0; i < 8; i++) { const [a, b] = out(i / 8 * TAU + 0.2, 0.2); F.cyl('steel', 0.018, 0.018, 0.026, 6, 4.45 + a, 1.55, -1.35 + b, 0, 0, 0, 0.002); }
  flange(F, [4.05, 1.62, -1.9], [0, -1, 0], 0.042, { pair: true }); pipe(F, 'copper', [[4.05, 1.62, -1.9], [4.05, 1.47, -1.9], [4.05, 1.47, -1.35], [4.24, 1.47, -1.35]], 0.036, { seg: 16, bend: 0.1 });
  // The flywheel on the crank, its six curved arms, the belt over it from the motor's pulley.
  const cx = 4.45, cy = 0.72, cz = -0.62, FR = 0.52; F.tube('steel', [cx, cy, -0.95], [cx, cy, cz + 0.12], 0.04, 18); F.cyl('ironGreen', 0.12, 0.12, 0.2, 28, cx, cy, cz, PI / 2, 0, 0);
  F.turned(cx, cy, cz, PI / 2, 0, 0, () => shell(F, 'ironGreen', [[FR - 0.05, -0.07], [FR, -0.07], [FR, 0.07], [FR - 0.05, 0.07], [FR - 0.05, -0.07]], 0, 0, 0, 64, { flat: false })); for (const s of [-1, 1]) F.ring('steel', FR - 0.012, 0.012, cx, cy, cz + s * 0.066, 0, 0, 64, 8);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; let p = [cx + Math.cos(a) * 0.1, cy + Math.sin(a) * 0.1, cz]; for (let k = 1; k <= 5; k++) { const q = 0.1 + k * (FR - 0.13) / 5, b = a + Math.sin(k / 5 * PI) * 0.16, n = [cx + Math.cos(b) * q, cy + Math.sin(b) * q, cz]; F.tube('ironGreen', p, n, 0.03 - k * 0.0015, 10); p = n; } }
  motor(F, 5.72, 0.52, -1.25, 0.2, 0.56, 'ironGreen'); F.box('darkSteel', 0.5, 0.16, 0.7, 5.72, 0.26, -1.25); const mx = 5.72, my = 0.72, PR = 0.12; F.tube('steel', [mx, my, -1.1], [mx, my, cz + 0.08], 0.022, 14); F.cyl('steel', PR, PR, 0.15, 30, mx, my, cz, PI / 2, 0, 0);
  { // The belt: round the wheel, round the pulley, and the two straight runs between.
    const d = mx - cx, t = Math.asin((FR - PR) / d), pts = [], th = 0.007; for (let i = 0; i <= 26; i++) { const a = PI / 2 - t + i / 26 * (PI + 2 * t); pts.push([cx + Math.cos(a) * (FR + th), cy + Math.sin(a) * (FR + th)]); } for (let i = 0; i <= 12; i++) { const a = -PI / 2 + t + i / 12 * (PI - 2 * t); pts.push([mx + Math.cos(a) * (PR + th), my + Math.sin(a) * (PR + th)]); }
    const inner = pts.map(([x, y], i) => { const c = i <= 26 ? [cx, cy, FR] : [mx, my, PR], u = Math.atan2(y - c[1], x - c[0]); return [c[0] + Math.cos(u) * (c[2] + 0.001), c[1] + Math.sin(u) * (c[2] + 0.001)]; });
    F.prism('leather', pts, 0.1, g => g.translate(0, 0, cz - 0.05), [inner.slice().reverse()]);
  }
  // The guard: a hoop rail in front of the wheel.
  for (const x of [3.86, 5.05, 6.1]) { F.tube('paintYellow', [x, 0.18, -0.28], [x, 1.28, -0.28], 0.018, 12); F.cyl('paintYellow', 0.05, 0.05, 0.012, 16, x, 0.186, -0.28); } for (const y of [0.74, 1.28]) F.tube('paintYellow', [3.86, y, -0.28], [6.1, y, -0.28], 0.018, 12);
  // The delivery: up out of the head into the cooling bottle, then up to the roof main.
  vessel(F, 'tankGreen', 5.95, 0.62, -2.35, 0.24, 1.35, { seg: 36, top: 0.5, bot: 0.5 }); for (let i = 0; i < 3; i++) { const [a, b] = out(i / 3 * TAU, 0.2); F.tube('ironGreen', [5.95 + a, 0.0, -2.35 + b], [5.95 + a, 0.7, -2.35 + b], 0.022, 10); F.cyl('ironGreen', 0.05, 0.05, 0.014, 16, 5.95 + a, 0.007, -2.35 + b); }
  for (const y of [0.78, 1.8]) band(F, 'tankGreen', 5.95, y, -2.35, 0.238, 0.03, 0.012, 36); dial(F, 5.95, 1.52, -2.06, 0.085, 0.7); F.tube('brass', [5.95, 1.52, -2.12], [5.95, 1.52, -2.09], 0.014, 10);
  pipe(F, 'copper', [[4.69, 1.47, -1.35], [5.1, 1.47, -1.35], [5.1, 2.62, -1.35], [5.95, 2.62, -1.35], [5.95, 2.62, -2.35], [5.95, 2.05, -2.35]], 0.03, { seg: 16, bend: 0.12 }); leverValve(F, 5.62, 1.99, -2.62, -1);
  F.tube('tankGreen', [5.8, 1.86, -2.48], [5.62, 1.99, -2.62], 0.03, 12);

  return F.finish(body, 'gas-house', { shadow: true });
}
