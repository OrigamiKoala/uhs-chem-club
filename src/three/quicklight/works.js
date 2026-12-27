/**
 * quicklight/works.js — The refinery's named structures, each in its own place: what a visitor would find their way by.
 *
 *   north    the tanker loading gantry with two lorries under it; the four-cell cooling tower; the brick power house and its chimney; the rail siding and
 *            its tank wagons along the fence
 *   east     two gas spheres; the compressor house at the end of the alley; the floating-roof tank
 *   west     the substation, and the firewater tower
 *   middle   the crude tower, half in scaffolding
 *   plot     the cracking reactor dressed (platforms, cyclones, its stair tower, the vapour line over the ramp to the main fractionator); the three
 *            reactors in train; the crawler crane; the row of product tanks along the south fence
 *
 * `WORKS` is where each stands: the packer (`plant.js`) keeps the small units out of it. `vents` is where steam and smoke leave them (`effects.js`).
 */

import * as THREE from 'three';
import { structure, lerp3 } from '../mirrowen/forge.js';
import { GRADE, PLOT, SKIRT } from './refinery-plan.js';
import { out, shell, vessel, hvessel, band, disc, pipe, flange, valve, nozzle, gauge, cagedLadder, ringPlatform, bulkhead, stair, stairTower, hsec, frame, motor, exchanger, deck, tray } from './parts.js';

const PI = Math.PI, TAU = PI * 2;
const box = (minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ });
export const WORKS = {
  gantry: box(-57.4, -27, -95, -74.6), cooling: box(-23, 17.5, -95, -80.4), power: box(21, 54, -95.4, -77.6), siding: box(-58, 97, -99.8, -96.2),
  sphereN: box(70.6, 89.4, -67.6, -50.2), sphereS: box(70.6, 89.4, -49.4, -32), compressors: box(62.4, 81, -30.8, -14.6), floating: box(73, 91, -13, 5),
  substation: box(-77.6, -61.8, -52.6, -28.6), tower: box(-75.6, -64.4, -24, -12.8), crude: box(36, 48.6, -51.6, -39),
  fractionator: box(-0.8, 9.4, 14.8, 25.4), stairs: box(-40.4, -36.2, 30.6, 37.2), crane: box(40.6, 66.4, 12, 34.6), tanks: box(-56.4, -6.4, 88.4, 103.4)
};

/* ------------------------------------------------------------------ tanks */

/** A stair that climbs round a tank, treads on brackets, from angle t0. */
function spiral(F, x, y, z, r, h, t0, { w = 0.75, lift = 0 } = {}) {
  const n = Math.round((h - lift) / (F.lod ? 0.42 : 0.21)), dt = 0.26 * (F.lod ? 2 : 1) / (r + w / 2), P = (i, q, k) => { const [a, b] = out(t0 + i * dt, q); return [x + a, y + lift + (h - lift) * i / n + k, z + b]; };
  for (let i = 1; i <= n; i++) { const p = P(i, r + w / 2 + 0.05, 0); F.box('chequer', 0.27 * (F.lod ? 2 : 1), 0.03, w, ...p, 0, t0 + i * dt, 0, 0); }
  for (let i = 0; i < n; i += 3) { const j = Math.min(n, i + 3); for (const k of [0.55, 1.05]) F.tube('rail', P(i, r + w + 0.05, k), P(j, r + w + 0.05, k), 0.019, 5); F.beam('steel', P(i, r + w + 0.05, -0.08), P(j, r + w + 0.05, -0.08), 0.03, 0.2); F.tube('rail', P(i, r + w + 0.05, -0.1), P(i, r + w + 0.05, 1.05), 0.018, 5); }
  return t0 + n * dt;
}
/** A welded storage tank: courses of plate, a cone roof (or a floating one, open to the sky), wind girder, spiral stair, nozzles at its foot. */
export function tank(F, x, y, z, r, h, { key = 'tankWhite', roof = 'cone', t0 = 0.6, seg = 48, girder = true, stairs = true } = {}) {
  F.cyl('concrete', r + 0.45, r + 0.5, 0.45, seg, x, y + 0.12, z); const Y = y + 0.34;
  shell(F, key, [[r, 0], [r, h]], x, Y, z, seg);
  for (let q = 2.2; q < h - 0.4; q += 2.2) band(F, key, x, Y + q, z, r - 0.004, 0.03, 0.012, seg); band(F, 'steel', x, Y, z, r, 0.05, 0.1, seg);
  if (girder) { band(F, key, x, Y + h - 0.9, z, r, 0.05, 0.55, seg); band(F, key, x, Y + h - 0.95, z, r + 0.5, 0.14, 0.05, seg); }
  if (roof === 'cone') {
    const k = r * 0.16; shell(F, key, [[r + 0.08, h - 0.05], [r + 0.08, h + 0.02], [0.4, h + k], [0.01, h + k]], x, Y, z, seg); F.cyl('steel', 0.32, 0.32, 0.4, 12, x, Y + h + k + 0.15, z); shell(F, 'steel', [[0.5, 0], [0.5, 0.05], [0.05, 0.3]], x, Y + h + k + 0.4, z, 12);
    const n = F.lod === 2 ? 14 : Math.round(r * TAU / 1.6); for (let i = 0; i < n; i++) { const a = out(i / n * TAU, r - 0.1), b = out((i + 1) / n * TAU, r - 0.1); for (const q of F.lod ? [1.05] : [0.55, 1.05]) F.tube('rail', [x + a[0], Y + h + q, z + a[1]], [x + b[0], Y + h + q, z + b[1]], 0.018, 4); F.tube('rail', [x + a[0], Y + h, z + a[1]], [x + a[0], Y + h + 1.05, z + a[1]], 0.018, 4); }
    for (const t of [t0 + 2.2, t0 + 3.4]) { const [a, b] = out(t, r * 0.72); F.cyl('steel', 0.18, 0.18, 0.55, 10, x + a, Y + h + k * 0.28 + 0.25, z + b); F.cyl('steel', 0.27, 0.27, 0.08, 10, x + a, Y + h + k * 0.28 + 0.55, z + b); }
  } else {
    // A roof that floats on what is in it, low in the shell now, a rolling ladder down to it.
    shell(F, 'rusted', [[r - 0.02, h], [r - 0.02, h * 0.45]], x, Y, z, seg); shell(F, key, [[r - 0.12, h * 0.52], [r - 0.12, h * 0.5 + 0.7], [r - 1.4, h * 0.5 + 0.7], [r - 1.5, h * 0.5 + 0.1], [0.01, h * 0.5 + 0.25]], x, Y, z, seg); F.beam('steel', [x + r - 0.7, Y + h, z], [x - r * 0.35, Y + h * 0.5 + 0.7, z], 0.7, 0.1);
  }
  const end = stairs ? spiral(F, x, Y, z, r, h, t0) : t0; if (stairs) { const [a, b] = out(end + 0.5 / r, r + 0.45); F.at(x + a, Y + h, z + b, end + 0.5 / r, () => { deck(F, 'grating', -0.8, 0.8, -0.5, 0.45, 0); F.railing('rail', [[-0.8, 0, 0.45], [0.8, 0, 0.45], [0.8, 0, -0.4]], { h: 1.05, step: 0.9, r: 0.018 }); }); }
  F.at(x, y, z, t0 - 0.9, () => { for (const [q, rr] of [[-0.9, 0.17], [0.9, 0.12]]) { nozzle(F, key, [q, 0.95, Math.sqrt(r * r - q * q) - 0.06], [0, 0, 1], rr, 0.3); valve(F, [q, 0.95, r + 1.0], [0, 0, 1], rr); } F.tube(key, [2.4, 1.05, Math.sqrt(r * r - 5.76) - 0.1], [2.4, 1.05, Math.sqrt(r * r - 5.76) + 0.22], 0.4, 20); flange(F, [2.4, 1.05, Math.sqrt(r * r - 5.76) + 0.2], [0, 0, 1], 0.36, {}); bulkhead(F, 0, 3.2, r + 0.02, 0); });
}

/** A gas sphere on its legs, `r` across half, its foot at y. */
export function sphere(F, x, y, z, r) {
  const Y = y + r + 2.4, prof = Array.from({ length: 25 }, (_, i) => { const a = -PI / 2 + i / 24 * PI; return [r * Math.cos(a), r * Math.sin(a)]; }); shell(F, 'sphereWhite', prof, x, Y, z, 48);
  const n = 10; for (let i = 0; i < n; i++) {
    const t = i / n * TAU, [a, b] = out(t, r + 0.12), [c, d] = out(t + TAU / n, r + 0.12); F.tube('sphereWhite', [x + a, y + 0.3, z + b], [x + a, Y + 0.4, z + b], 0.36, 16); F.cyl('concrete', 0.75, 0.75, 0.5, 14, x + a, y + 0.1, z + b); F.tube('skirt', [x + a, y + 0.35, z + b], [x + a, y + 3.2, z + b], 0.45, 16);
    for (const [q, w] of [[0.7, r + 1.2], [r + 1.2, 0.7]]) F.tube('steel', [x + a, y + q, z + b], [x + c, y + w, z + d], 0.035, 5); const [e, f] = out(t + PI / n, r + 0.12); disc(F, 'steel', [x + (a + c) / 2, y + r / 2 + 0.95, z + (b + d) / 2], [e, 0, f], 0.2, 0.03, 10);
  }
  // Rings of pipe that would drench it; the stair up to its middle and over its shoulder; the valves on its crown.
  for (const a of [0.45, 0.95]) { const R = r * Math.cos(a) + 0.28, h = r * Math.sin(a) + 0.12; F.ring('hydrant', R, 0.05, x, Y + h, z, PI / 2, 0, 44, 6); } pipe(F, 'hydrant', [[x + r + 0.75, y + 0.4, z + 0.8], [x + r + 0.75, Y + r * 0.44, z + 0.8], [x + r * 0.9 + 0.25, Y + r * 0.44, z + 0.8]], 0.05, { seg: 7 });
  const end = spiral(F, x, y, z, r + 0.65, r + 2.4, 2.4, { w: 0.8 }); ringPlatform(F, x, Y, z, r + 0.05, 1.45, end, end + 0.55);
  const m = 22; let was = null; for (let i = 0; i <= m; i++) { const a = 0.06 + (PI / 2 - 0.22) * i / m, t = end + 0.3, [px, pz] = out(t, (r + 0.18) * Math.cos(a)), p = [x + px, Y + (r + 0.18) * Math.sin(a), z + pz]; F.box('chequer', 0.7, 0.03, 0.28, ...p, 0, t, 0, 0); if (was) for (const s of [-0.38, 0.38]) { const o = out(t + PI / 2, s); for (const h of [0, 1.0]) F.tube(h ? 'rail' : 'steel', [was[0] + o[0], was[1] + h, was[2] + o[1]], [p[0] + o[0], p[1] + h, p[2] + o[1]], h ? 0.02 : 0.035, 5); if (i % 3 === 0) F.tube('rail', [p[0] + o[0], p[1], p[2] + o[1]], [p[0] + o[0], p[1] + 1, p[2] + o[1]], 0.018, 5); } was = p; }
  ringPlatform(F, x, Y + r + 0.25, z, 0.1, 1.5, 0, TAU); for (const [a, b] of [[-0.6, 0], [0.5, 0.5], [0.4, -0.6]]) { F.tube('pipeGrey', [x + a, Y + r - 0.2, z + b], [x + a, Y + r + 0.7, z + b], 0.1, 10); valve(F, [x + a, Y + r + 1.0, z + b], [0, 1, 0], 0.09, { up: [0, 0, 1] }); } F.tube('pipeGrey', [x - 0.6, Y + r + 1.3, z], [x - 0.6, Y + r + 3.4, z], 0.1, 10);
  pipe(F, 'cladding', [[x, Y - r + 0.1, z], [x, y + 0.9, z], [x - r - 1.8, y + 0.9, z]], 0.2, { laps: 2 }); valve(F, [x - r - 0.9, y + 0.9, z], [1, 0, 0], 0.19); for (const q of [2.4, 5]) F.box('concrete', 0.3, 0.6, 0.5, x - q, y + 0.35, z);
}

/* ------------------------------------------------------------------ wheels */

function wheel(F, x, y, z, r, w, dual = false) {
  for (const o of dual ? [-w * 0.56, w * 0.56] : [0]) { F.turned(x + o, y, z, 0, 0, PI / 2, () => { shell(F, 'rubber', [[r * 0.58, -w / 2], [r * 0.93, -w / 2], [r, -w * 0.36], [r, w * 0.36], [r * 0.93, w / 2], [r * 0.58, w / 2]], 0, 0, 0, 26); for (const s of [-1, 1]) F.cyl('shedPale', r * 0.6, r * 0.6, 0.03, 18, 0, s * w * 0.32, 0); }); }
  for (const s of [-1, 1]) { const q = x + s * (dual ? w * 1.02 : w * 0.42); F.tube('darkSteel', [q - 0.05, y, z], [q + 0.05, y, z], r * 0.24, 12); if (!F.lod) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; F.tube('steel', [q - 0.03, y + Math.cos(a) * r * 0.36, z + Math.sin(a) * r * 0.36], [q + 0.03, y + Math.cos(a) * r * 0.36, z + Math.sin(a) * r * 0.36], 0.018, 5); } }
}
/** A tractor and its tank trailer, nose toward +z, 13 m long. */
export function lorry(F, x, y, z, turn, { cab = 'truckWhite', barrel = 'stainless' } = {}) {
  F.at(x, y, z, turn, () => {
    for (const s of [-1, 1]) { wheel(F, s * 1.03, 0.5, 5.3, 0.5, 0.3); for (const q of [2.2, -4.0, -5.25]) wheel(F, s * 0.95, 0.5, q, 0.5, 0.26, true); F.box('darkSteel', 0.09, 0.26, 5.4, s * 0.42, 0.88, 3.6); F.box('darkSteel', 0.1, 0.32, 9.6, s * 0.5, 1.12, -1.6); } for (const q of [5.3, 2.2, -4, -5.25]) F.tube('darkSteel', [-0.95, 0.5, q], [0.95, 0.5, q], 0.09, 8);
    // The cab: raked glass, a grille, a sun visor, steps, mirrors, lamps.
    const P = [[-1.05, 0.55], [1.12, 0.55], [1.16, 1.5], [1.1, 1.72], [0.86, 2.75], [0.62, 2.95], [-1.05, 2.98]]; F.prism(cab, P.map(([a, b]) => [a, b]), 2.36, g => { g.rotateY(-PI / 2); g.translate(1.18, 0, 5.2); });
    F.turned(0, 2.25, 6.235, -0.23, 0, 0, () => F.box('pane', 2.14, 0.92, 0.03, 0, 0, 0, 0, 0, 0, 0)); for (const s of [-1, 1]) { F.prism('pane', [[-0.1, 1.75], [0.92, 1.75], [0.72, 2.62], [-0.1, 2.62]], 0.012, g => { g.rotateY(-PI / 2); g.translate(s > 0 ? 1.192 : -1.18, 0, 5.12); }); F.box('darkSteel', 0.02, 0.12, 0.2, s * 1.19, 1.5, 5.1, 0, 0, 0, 0); for (const h of [0.55, 0.95]) F.box('darkSteel', 0.24, 0.05, 0.55, s * 1.1, h, 4.5); F.box('darkSteel', 0.16, 0.5, 0.1, s * 1.42, 2.35, 6.0); F.tube('darkSteel', [s * 1.15, 2.6, 5.95], [s * 1.42, 2.6, 6.0], 0.02, 5); F.box('case', 0.34, 0.2, 0.04, s * 0.88, 0.95, 6.36); F.box('paintRed', 0.12, 0.14, 0.03, s * 0.9, 1.05, -6.42); }
    F.box('darkSteel', 1.5, 0.75, 0.06, 0, 1.38, 6.37); for (let i = 0; i < 6; i++) F.box('galv', 1.42, 0.03, 0.03, 0, 1.08 + i * 0.12, 6.41, 0, 0, 0, 0); F.box(cab, 2.36, 0.34, 0.18, 0, 0.62, 6.42); F.box(cab, 2.0, 0.05, 0.35, 0, 2.86, 6.18, 0.15); for (const s of [-1, 1]) F.box('rubber', 0.6, 0.06, 1.35, s * 1.0, 1.1, 2.2);
    F.tube('stainless', [-0.95, 1.3, 3.75], [-0.95, 3.3, 3.75], 0.07, 10); F.turned(0.95, 0.85, 3.6, PI / 2, 0, 0, () => F.cyl('stainless', 0.3, 0.3, 1.1, 18, 0, 0, 0)); F.box('darkSteel', 0.9, 0.08, 1.0, 0, 1.06, 2.2);
    // The barrel: wider than it is tall, three compartments, manlids along its back, the valve chest under it.
    const m = new THREE.Matrix4().makeRotationX(PI / 2).scale(new THREE.Vector3(1.2, 1, 0.92)); m.setPosition(0, 2.2, -1.55);
    F.in(m, () => { shell(F, barrel, [[0.05, -4.85], [0.75, -4.8], [1.0, -4.6], [1.0, 4.6], [0.75, 4.8], [0.05, 4.85]], 0, 0, 0, 32); for (const q of [-4.4, -1.6, 1.5, 4.4]) band(F, 'galv', 0, q, 0, 1.0, 0.07, 0.02, 32); });
    F.box('chequer', 0.6, 0.03, 8.2, 0, 3.16, -1.55, 0, 0, 0, 0); for (const q of [-4.4, -1.6, 1.4]) { F.cyl('stainless', 0.27, 0.27, 0.16, 16, 0, 3.24, q); F.box('steel', 0.08, 0.05, 0.3, 0.2, 3.34, q); } F.tube('rail', [0.36, 3.75, -5.4], [0.36, 3.75, 2.3], 0.018, 5); for (const q of [-5.4, -2.8, -0.2, 2.3]) F.tube('rail', [0.36, 3.15, q], [0.36, 3.75, q], 0.018, 5); cagedLadder(F, 0.55, -6.38, 0, PI, 0.9, 3.4, { cage: false, off: 0.05 });
    for (const q of [-0.6, 0, 0.6]) { valve(F, [1.05, 0.85, -0.6 + q], [1, 0, 0], 0.05); } F.box('galv', 0.5, 0.35, 2.0, 1.0, 1.05, -0.6); for (const s of [-1, 1]) { F.box('galv', 0.28, 0.28, 4.4, s * 0.95, 1.2, 0.3); F.box('rubber', 0.62, 0.05, 2.7, s * 0.98, 1.08, -4.6); F.beam('darkSteel', [s * 0.5, 1.0, 1.0], [s * 0.5, 0.1, 1.0], 0.1, 0.1); }
  });
}
function wagon(F, x, y, z, key) {
  F.at(x, y, z, 0, () => {
    for (const q of [-3.6, 3.6]) { for (const a of [-0.9, 0.9]) { for (const s of [-1, 1]) F.turned(q + a, 0.46, s * 0.74, PI / 2, 0, 0, () => { F.cyl('rusted', 0.46, 0.46, 0.13, 20, 0, 0, 0); F.cyl('rusted', 0.5, 0.5, 0.03, 20, 0, -s * 0.07, 0); }); F.tube('darkSteel', [q + a, 0.46, -0.95], [q + a, 0.46, 0.95], 0.08, 8); } for (const s of [-1, 1]) { F.box('darkSteel', 2.5, 0.26, 0.12, q, 0.6, s * 0.98); for (const a of [-0.9, 0.9]) F.box('darkSteel', 0.3, 0.34, 0.2, q + a, 0.5, s * 1.03); for (const a of [-0.25, 0, 0.25]) F.cyl('rusted', 0.06, 0.06, 0.26, 8, q + a, 0.58, s * 1.08); } }
    for (const s of [-1, 1]) F.box('wagonBlack', 11.6, 0.3, 0.14, 0, 1.05, s * 0.85); for (const q of [-5.8, 5.8]) { F.box('wagonBlack', 0.16, 0.36, 2.5, q, 1.05, 0); for (const s of [-1, 1]) { F.tube('darkSteel', [q, 1.05, s * 0.88], [q + Math.sign(q) * 0.42, 1.05, s * 0.88], 0.08, 10); disc(F, 'darkSteel', [q + Math.sign(q) * 0.42, 1.05, s * 0.88], [Math.sign(q), 0, 0], 0.22, 0.05, 14); } deck(F, 'grating', Math.min(q, q - Math.sign(q) * 0.9), Math.max(q, q - Math.sign(q) * 0.9), -1.2, 1.2, 1.24); F.railing('rail', [[q, 1.24, -1.2], [q, 1.24, 1.2]], { h: 1.05, step: 1.2, r: 0.02 }); }
    hvessel(F, key, 0, 2.62, 0, 1.38, 9.2, { seg: 32, head: 0.35 }); for (const q of [-3.4, -1.1, 1.1, 3.4]) F.turned(q, 2.62, 0, 0, 0, PI / 2, () => band(F, 'darkSteel', 0, -0.05, 0, 1.38, 0.1, 0.02, 32)); for (const q of [-3.4, 3.4]) F.box('wagonBlack', 0.7, 0.55, 1.9, q, 1.3, 0); F.cyl(key, 0.42, 0.42, 0.4, 18, 0, 4.1, 0); F.cyl('steel', 0.46, 0.46, 0.06, 18, 0, 4.32, 0); deck(F, 'grating', -1.6, 1.6, -0.8, 0.8, 4.05); for (const s of [-1, 1]) cagedLadder(F, 0.9, 0, 0, s > 0 ? 0 : PI, 1.1, 4.4, { cage: false, off: 1.42 });
  });
}

/* ------------------------------------------------------------------ north */

function gantry(F) {
  const y = GRADE; F.span('floor', -56.5, -28, -0.3, 0.06, -94, -76);
  // A canopy on five pairs of columns, a loading floor down its middle, an arm to every bay, a lorry either side.
  const xs = [-54, -48, -42, -36, -30.5]; for (const x of xs) { for (const z of [-91.6, -78.4]) { F.box('concrete', 0.8, 1.0, 0.8, x, 0.5, z); F.box('rail', 0.84, 0.3, 0.84, x, 0.8, z); hsec(F, 'frame', [x, 1.0, z], [x, z < -85 ? 7.6 : 6.6, z], 0.34, 0.3); } hsec(F, 'frame', [x, 7.55, -92.6], [x, 6.55, -77.4], 0.4, 0.24); F.beam('frame', [x, 5.8, -91.6], [x, 7.35, -88.4], 0.1, 0.1); F.beam('frame', [x, 5.2, -78.4], [x, 6.7, -81.6], 0.1, 0.1); }
  for (let i = 0; i < 9; i++) { const z = -92.4 + i * 1.86, h = 7.78 - i * 0.1225; F.beam('steel', [-55, h, z], [-29.4, h, z], 0.08, 0.18); } F.turned(-42.2, 7.24, -85, 0.0657, 0, 0, () => F.box('corrugated', 27, 0.05, 16.4, 0, 0, 0, 0, 0, 0, 0)); F.tube('darkSteel', [-55.6, 6.55, -76.85], [-28.8, 6.55, -76.85], 0.1, 8); pipe(F, 'darkSteel', [[-55.3, 6.5, -76.85], [-55.3, 5.8, -77.9], [-55.3, 0.3, -77.9]], 0.06, { seg: 8 });
  frame(F, -53, -31, -86.4, -83.6, y, [3.6], { nx: 4, d: 0.24, brace: false }); stair(F, [-27.6, 0.06, -85], [-31, 3.6, -85], 0.9);
  for (const x of [-50, -44.5, -39, -33.5]) for (const s of [-1, 1]) { const z = -85 + s * 1.1; pipe(F, x % 2 ? 'pipeOchre' : 'pipeGreen', [[x, 0.3, z], [x, 4.6, z], [x, 4.9, z], [x, 5.4, z + s * 1.9], [x, 4.9, z + s * 2.75], [x, 3.75, z + s * 2.75]], 0.06, { seg: 9, bend: 0.2 }); valve(F, [x, 1.3, z], [0, 1, 0], 0.07, { up: [0, 0, s] }); F.tube('steel', [x, 5.0, z], [x - 0.02, 5.6, z - s * 1.0], 0.03, 6); F.box('darkSteel', 0.24, 0.24, 0.24, x - 0.02, 5.6, z - s * 1.05); F.cyl('pumpBlue', 0.18, 0.18, 0.42, 14, x, 2.0, z); F.box('case', 0.26, 0.32, 0.18, x, 2.38, z); }
  for (const s of [-1, 1]) for (const [q, k, r] of [[0.1, 'pipeOchre', 0.12], [0.5, 'pipeGreen', 0.1]]) pipe(F, k, [[-53.5, 0.42 + q * 0.6, -85 + s * (0.5 - q * 0.6)], [-30, 0.42 + q * 0.6, -85 + s * (0.5 - q * 0.6)]], r, { ends: true });
  lorry(F, -44, 0.06, -88.9, PI / 2, { cab: 'truckWhite' }); lorry(F, -40, 0.06, -81.1, PI / 2, { cab: 'truckBlue', barrel: 'stainless' });
  for (const x of [-51, -45, -39, -33]) for (const z of [-88.8, -81.2]) { F.box('darkSteel', 1.0, 0.1, 0.35, x, 6.5, z); F.box('lantern', 0.9, 0.05, 0.25, x, 6.43, z, 0, 0, 0, 0); F.tube('darkSteel', [x, 6.5, z], [x, 7.3, z], 0.02, 4); }
}

function coolingTower(F, g, vents) {
  const x0 = -21, w = 9, z0 = -93.6, z1 = -83.4, zc = (z0 + z1) / 2, H = 9.4; F.span('concrete', x0 - 1, x0 + 4 * w + 1, -0.3, 1.1, z0 - 1, z1 + 1); F.span('pane', x0 - 0.6, x0 + 4 * w + 0.6, 1.1, 1.104, z0 - 0.6, z1 + 0.6, 0);
  for (let c = 0; c <= 4; c++) for (const z of [z0, zc, z1]) F.box('concrete', 0.4, H - 1.1, 0.4, x0 + c * w, (H + 1.1) / 2, z);
  for (const x of [x0, x0 + 4 * w]) F.box('tower', 0.1, H - 1.2, z1 - z0, x, H / 2 + 0.6, zc, 0, 0, 0, 0);
  for (const [z, s] of [[z0, -1], [z1, 1]]) {
    // The air goes in through slatted sides, four tiers of louvres leaning out.
    for (let c = 0; c < 4; c++) { const X = x0 + (c + 0.5) * w; for (let i = 0; i < 9; i++) F.box('tower', w - 0.45, 0.05, 0.95, X, 1.7 + i * 0.58, z + s * 0.12, s * 0.75, 0, 0, 0); F.box('void', w - 0.42, 5.3, 0.04, X, 3.9, z - s * 0.7, 0, 0, 0, 0); F.box('tower', w - 0.4, H - 6.6, 0.08, X, (H + 6.6) / 2, z, 0, 0, 0, 0); for (const q of [-w / 4, 0, w / 4]) F.beam('timber', [X + q, 1.1, z + s * 0.55], [X + q, 6.6, z + s * 0.55], 0.1, 0.1); }
    F.railing('rail', [[x0, H + 0.1, z + s * 0.2], [x0 + 4 * w, H + 0.1, z + s * 0.2]], { h: 1.08, step: 1.8, r: 0.02 });
  }
  F.span('concrete', x0 - 0.3, x0 + 4 * w + 0.3, H - 0.16, H + 0.1, z0 - 0.4, z1 + 0.4);
  for (let c = 0; c < 4; c++) {
    const X = x0 + (c + 0.5) * w; shell(F, 'shedPale', [[3.55, 0], [3.2, 0.6], [3.1, 1.3], [3.3, 2.7], [3.42, 3.1]], X, H + 0.1, zc, 40); shell(F, 'shedPale', [[3.38, 3.1], [3.24, 2.7], [3.04, 1.3], [3.14, 0.6]], X, H + 0.1, zc, 40); for (let i = 0; i < 16; i++) { const [a, b] = out(i / 16 * TAU, 1), P = (r, h) => [X + a * r, H + 0.1 + h, zc + b * r]; F.beam('galv', P(3.58, 0), P(3.24, 0.62), 0.05, 0.08); F.beam('galv', P(3.13, 1.3), P(3.36, 2.8), 0.05, 0.08); }
    F.cyl('darkSteel', 0.4, 0.4, 0.4, 16, X, H + 1.5, zc); for (let i = 0; i < 6; i++) F.turned(X, H + 1.5, zc, 0, i / 6 * TAU + c, 0, () => F.box('shedPale', 2.55, 0.05, 0.62, 1.65, 0, 0, 0.35, 0, 0, 0)); hsec(F, 'steel', [X, H + 1.0, zc - 3.1], [X, H + 1.0, zc + 3.1], 0.24, 0.18); F.turned(X + 3.9, H + 0.5, zc, 0, 0, 0, () => motor(F, 0, 0, 0, 0.28, 0.9)); F.tube('steel', [X + 0.3, H + 1.3, zc], [X + 3.5, H + 0.6, zc], 0.05, 6);
    pipe(F, 'pipeBlue', [[X - 3.6, 0.5, z1 + 1.9], [X - 3.6, H + 0.8, z1 + 1.9], [X - 3.6, H + 0.8, zc]], 0.26, { ends: false }); valve(F, [X - 3.6, 2.4, z1 + 1.9], [0, 1, 0], 0.26, { up: [0, 0, 1] }); flange(F, [X - 3.6, 5.2, z1 + 1.9], [0, 1, 0], 0.26, { pair: true }); vents.push({ x: X, y: H + 3.4, z: zc, size: 3.1, rate: 2.3, rise: 2.7, life: 8, alpha: 0.32, lean: 0.9 });
  }
  pipe(F, 'pipeBlue', [[x0 - 0.8, 0.55, z1 + 1.9], [x0 + 4 * w + 0.8, 0.55, z1 + 1.9]], 0.36, { ends: true }); for (let i = 0; i < 9; i++) F.box('concrete', 0.4, 0.3, 0.9, x0 + 1.5 + i * 4.1, 0.05, z1 + 1.9);
  stairTower(F, x0 + 4 * w + 1.5, 0, zc, 0, H + 0.1, { rise: 2.4 }); bulkhead(F, x0 - 0.06, 3, zc, -PI / 2);
}

function powerHouse(F, g, vents) {
  const x0 = 23, x1 = 44, z0 = -94.4, z1 = -80, H = 9.2, X = (x0 + x1) / 2, Z = (z0 + z1) / 2, W = x1 - x0, D = z1 - z0;
  F.span('concrete', x0 - 0.35, x1 + 0.35, -0.3, 0.7, z0 - 0.35, z1 + 0.35); F.box('brick', W, H - 0.5, 0.4, X, H / 2 + 0.25, z0 + 0.2); F.box('brick', W, H - 0.5, 0.4, X, H / 2 + 0.25, z1 - 0.2); for (const x of [x0 + 0.2, x1 - 0.2]) F.box('brick', 0.4, H - 0.5, D - 0.8, x, H / 2 + 0.25, Z);
  for (let i = 0; i <= 6; i++) for (const [z, s] of [[z0, -1], [z1, 1]]) F.box('brick', 0.7, H - 0.6, 0.22, x0 + 0.35 + i * (W - 0.7) / 6, H / 2 + 0.2, z + s * 0.11); for (const [z, s] of [[z0, -1], [z1, 1]]) { F.box('coping', W + 0.5, 0.35, 0.6, X, H - 0.1, z + s * 0.05); for (let i = 0; i < 40; i++) F.box('brick', 0.22, 0.22, 0.14, x0 + 0.4 + i * (W - 0.8) / 39, H - 0.42, z + s * 0.09, 0, 0, 0, 0); }
  for (let i = 0; i < 6; i++) { const x = x0 + 0.35 + (i + 0.5) * (W - 0.7) / 6; F.at(x, 0, z1, 0, () => (i === 2 ? (F.box('truckBlue', 2.6, 3.9, 0.08, 0, 2.6, 0.03), F.box('coping', 3.0, 0.4, 0.2, 0, 4.75, 0.06), [-0.65, 0.65].forEach(q => F.box('truckBlue', 1.1, 3.5, 0.05, q, 2.6, 0.09))) : F.window(0, 4.6, 1.9, 5.0, { frame: 'sash', sill: 'coping', bars: [4, 8], arch: true, snow: false }))); F.at(x, 0, z0, PI, () => F.window(0, 4.6, 1.9, 5.0, { frame: 'sash', sill: 'coping', bars: [3, 5], arch: true, snow: false })); }
  for (const s of [-1, 1]) for (const q of [-3.6, 0, 3.6]) F.at(s > 0 ? x1 : x0, 0, Z + q, s * PI / 2, () => F.window(0, 4.6, 1.9, 5.0, { frame: 'sash', sill: 'coping', bars: [4, 8], arch: true, snow: false }));
  F.at(X, 0, Z, 0, () => { F.roof('roof', W, D, H, 3.0, { over: 0.4, thick: 0.1, snow: 0, ice: 0, barge: 'darkSteel' }); F.gable('brick', D - 0.1, 2.9, H, -W / 2 + 0.2, 0.4); F.gable('brick', D - 0.1, 2.9, H, W / 2 - 0.2, 0.4); for (const s of [-1, 1]) { F.box('shedPale', W * 0.72, 1.0, 0.06, 0, H + 3.3, s * 1.1, 0, 0, 0, 0); for (let i = 0; i < 5; i++) F.box('galv', W * 0.7, 0.14, 0.03, 0, H + 2.95 + i * 0.17, s * 1.15, s * 0.6, 0, 0, 0); } F.roof('roof', W * 0.74, 2.3, H + 3.8, 0.5, { over: 0.2, thick: 0.06, snow: 0, ice: 0, barge: null, gutter: false }); });
  for (const x of [27, 32, 40]) { F.tube('rusted', [x, H + 1.0, Z + 4], [x, H + 6.4, Z + 4], 0.32, 16); F.ring('darkSteel', 0.36, 0.05, x, H + 6.4, Z + 4, PI / 2, 0, 16, 5); vents.push({ x, y: H + 6.6, z: Z + 4, size: 0.7, rate: 1.4, rise: 2.0, life: 5, alpha: 0.34, lean: 1.1 }); }
  // The chimney: concrete, sixty metres, its head banded.
  const cx = 49.6, cz = -87, h = 60; F.cyl('concrete', 3.2, 3.4, 1.0, 12, cx, 0.4, cz); shell(F, 'stackConc', [[2.35, 0], [1.55, h]], cx, 0.6, cz, 36); for (let i = 0; i < 5; i++) { const a = h - 2.4 - i * 4.8, r = q => 2.35 - 0.8 * q / h + 0.012; shell(F, i % 2 ? 'tankWhite' : 'craneRed', [[r(a - 4.8), a - 4.8], [r(a), a]], cx, 0.6, cz, 36); } shell(F, 'coping', [[1.56, h - 0.5], [1.78, h - 0.2], [1.78, h], [1.36, h], [1.3, h - 1.6]], cx, 0.6, cz, 36); F.cyl('void', 1.33, 1.33, 0.05, 20, cx, h - 0.7, cz);
  for (const q of [22, 42, h - 4]) ringPlatform(F, cx, q, cz, 2.36 - 0.8 * q / h, 1.0, 0, TAU); cagedLadder(F, cx, cz, 2.1, 0.8, 1.2, 22.9, { off: 0.42 }); cagedLadder(F, cx, cz, 1.8, 2.2, 22, 43, { off: 0.42 }); cagedLadder(F, cx, cz, 1.55, 0.8, 42, h - 3, { off: 0.42 }); F.box('face', 5.0, 2.4, 2.0, 45.8, 4.6, cz); for (const x of [45.2]) F.box('concrete', 0.8, 3.2, 1.6, x, 1.8, cz); vents.push({ x: cx, y: h + 1, z: cz, size: 1.7, rate: 1.8, rise: 1.6, life: 11, alpha: 0.24, lean: 1.8, smoke: true });
  pipe(F, 'cladding', [[36, 8, z1 - 0.1], [36, 8, z1 + 1.6], [36, 5.2, z1 + 1.6], [46, 5.2, z1 + 1.6]], 0.28, { laps: 2.2, ends: false }); valve(F, [41, 5.2, z1 + 1.6], [1, 0, 0], 0.26); for (const x of [38.5, 45.4]) hsec(F, 'frame', [x, 0, z1 + 1.6], [x, 4.85, z1 + 1.6], 0.2, 0.18);
}

function siding(F) {
  const z = -98; F.prism('clinker', [[-2.0, -0.2], [2.0, -0.2], [1.45, 0.28], [-1.45, 0.28]], 154, g => { g.rotateY(PI / 2); g.translate(-57.5, 0, z); });
  for (let x = -57; x < 96; x += F.lod ? 1.3 : 0.68) F.box('coping', 0.25, 0.14, 2.5, x, 0.31, z, 0, 0, 0, 0); for (const s of [-1, 1]) { F.span('rusted', -57.5, 96, 0.38, 0.4, z + s * 0.74 - 0.07, z + s * 0.74 + 0.07, 0); F.span('steel', -57.5, 96, 0.4, 0.53, z + s * 0.74 - 0.035, z + s * 0.74 + 0.035, 0); }
  for (let i = 0; i < 8; i++) wagon(F, -14 + i * 12.6, 0.53, z, i % 3 === 1 ? 'tankGrey' : i % 3 === 2 ? 'wagonBlack' : 'tankWhite'); F.box('craneRed', 0.5, 1.2, 2.6, 95.6, 1.0, z);
}

/* ------------------------------------------------------------------ east */

function compressorHouse(F) {
  const x0 = 63.4, x1 = 80, z0 = -29.8, z1 = -15.6, X = (x0 + x1) / 2, Z = (z0 + z1) / 2, H = 8; F.span('floor', x0 - 0.4, x1 + 0.4, -0.3, 0.12, z0 - 0.4, z1 + 0.4);
  for (let i = 0; i <= 3; i++) { const x = x0 + 0.4 + (x1 - x0 - 0.8) * i / 3; for (const [z, s] of [[z0 + 0.3, 1], [z1 - 0.3, -1]]) { hsec(F, 'frame', [x, 0.12, z], [x, H, z], 0.4, 0.24); F.beam('frame', [x, H - 1.2, z], [x, H - 0.2, z + s * 1.4], 0.14, 0.14); } hsec(F, 'frame', [x, H, z0 + 0.3], [x, H + 1.7, Z], 0.34, 0.2); hsec(F, 'frame', [x, H, z1 - 0.3], [x, H + 1.7, Z], 0.34, 0.2); F.tube('frame', [x, H, z0 + 0.3], [x, H, z1 - 0.3], 0.03, 5); }
  F.at(X, 0, Z, 0, () => { F.roof('roof', x1 - x0, z1 - z0, H + 0.2, 1.75, { over: 0.5, thick: 0.08, snow: 0, ice: 0, barge: 'galv' }); F.gable('shed', z1 - z0, 1.7, H + 0.1, (x1 - x0) / 2 - 0.1, 0.06); F.gable('shed', z1 - z0, 1.7, H + 0.1, -(x1 - x0) / 2 + 0.1, 0.06); });
  F.span('shed', x1 - 0.1, x1, 0.4, H, z0, z1, 0); for (const z of [z0, z1 - 0.08]) F.span('shed', x0, x1, 3.2, H, z, z + 0.08, 0); for (const z of [z0 + 0.7, z1 - 0.7]) hsec(F, 'rail', [x0, H - 1.5, z], [x1, H - 1.5, z], 0.36, 0.2); for (const q of [-0.8, 0.8]) hsec(F, 'craneYellow', [X - 2 + q, H - 1.1, z0 + 0.7], [X - 2 + q, H - 1.1, z1 - 0.7], 0.42, 0.22); F.box('craneYellow', 1.7, 0.5, 0.9, X - 2, H - 0.8, Z + 1.2); F.tube('steel', [X - 2, H - 3.4, Z + 1.2], [X - 2, H - 1.0, Z + 1.2], 0.02, 5); F.box('craneYellow', 0.3, 0.5, 0.2, X - 2, H - 3.5, Z + 1.2);
  // Two horizontally opposed compressors, each with its motor on the shaft and bottles over and under its cylinders.
  for (const z of [Z - 3.2, Z + 3.2]) F.at(X - 1.0, 0.12, z, 0, () => {
    F.box('concrete', 9.6, 0.5, 4.2, 0.4, 0.22, 0); F.box('pumpBlue', 2.6, 1.35, 1.25, 0, 1.15, 0, 0, 0, 0, 0.05); for (const x of [-0.8, 0, 0.8]) { F.box('darkSteel', 0.5, 0.5, 0.04, x, 1.3, 0.64); F.box('darkSteel', 0.5, 0.5, 0.04, x, 1.3, -0.64); } F.box('darkSteel', 2.4, 0.1, 1.0, 0, 1.88, 0);
    for (const x of [-0.75, 0.75]) for (const s of [-1, 1]) { F.tube('pumpBlue', [x, 1.15, s * 0.6], [x, 1.15, s * 1.0], 0.3, 16); F.tube('cladding', [x, 1.15, s * 1.0], [x, 1.15, s * 1.75], 0.44, 20); flange(F, [x, 1.15, s * 1.75], [0, 0, s], 0.38, { pair: true }); for (const h of [-0.5, 0.5]) F.tube('pipeGrey', [x, 1.15 + h * 0.7, s * 1.36], [x, 1.15 + h * 1.5, s * 1.36], 0.12, 10); }
    for (const s of [-1, 1]) { hvessel(F, 'pipeGrey', 0, 2.25, s * 1.36, 0.33, 2.4, { seg: 16 }); pipe(F, 'pipeOchre', [[1.0, 2.5, s * 1.36], [1.0, 4.7, s * 1.36], [6.6, 4.7, s * 1.36]], 0.15, { laps: 0 }); }
    F.turned(-1.75, 1.15, 0, 0, 0, PI / 2, () => shell(F, 'darkSteel', [[0.2, -0.12], [0.85, -0.14], [0.85, 0.14], [0.2, 0.12]], 0, 0, 0, 28)); F.at(3.2, 0, 0, PI, () => motor(F, 0, 1.15, 0, 0.72, 2.0)); F.tube('steel', [1.3, 1.15, 0], [2.3, 1.15, 0], 0.1, 10); F.box('rail', 0.8, 0.7, 0.7, 1.75, 1.15, 0); F.box('case', 0.7, 1.3, 0.35, -3.4, 1.1, 1.4); for (let i = 0; i < 4; i++) gauge(F, [-3.6 + i * 0.13, 1.75, 1.4]);
  });
  for (const x of [x0 + 2.4, x0 + 8, x0 + 13.4]) { F.box('darkSteel', 0.5, 0.12, 0.5, x, H - 0.35, Z); F.cyl('lantern', 0.16, 0.2, 0.12, 12, x, H - 0.46, Z); }
}

/* ------------------------------------------------------------------ west */

const insulator = (F, x, y, z, h, r = 0.13) => shell(F, 'porcelain', [[r * 0.4, 0], ...Array.from({ length: Math.max(4, Math.round(h / 0.09)) * 2 }, (_, i, a) => [i % 2 ? r * 0.45 : r, 0.03 + (h - 0.06) * i / (Math.round(h / 0.09) * 2)]), [r * 0.4, h]], x, y, z, 12);
function hung(F, x, y, z, l) { F.tube('steel', [x, y, z], [x, y - 0.12, z], 0.015, 5); for (let i = 0; i < Math.round(l / 0.14); i++) shell(F, 'porcelain', [[0.12, 0], [0.13, 0.02], [0.03, 0.08]], x, y - 0.2 - i * 0.14, z, 10); return [x, y - 0.2 - l, z]; }
function substation(F) {
  const x0 = -77, x1 = -62.6, z0 = -52, z1 = -29.4, X = (x0 + x1) / 2; F.span('coping', x0, x1, -0.3, 0.12, z0, z1);
  // Three lattice portals across the yard, the lines hung from them.
  const wires = []; for (const z of [z0 + 2, z0 + 11, z1 - 2]) { for (const x of [x0 + 1.4, x1 - 1.4]) { F.box('concrete', 1.2, 0.5, 1.2, x, 0.25, z); F.lattice('galv', [x, 0.4, z], [x, 9.4, z], 0.8, 0.45, 9, { chord: 0.05, brace: 0.025 }); } F.lattice('galv', [x0 + 1.4, 9.0, z], [x1 - 1.4, 9.0, z], 0.55, 0.55, 12, { chord: 0.045, brace: 0.024 }); wires.push([-3.4, 0, 3.4].map(q => hung(F, X + q, 8.7, z, 1.1))); }
  for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) F.rope('copper', wires[i][k], wires[i + 1][k], 0.35, 0.022, 5);
  for (const [z, s] of [[z0 + 6.4, 1.15], [z1 - 7, 1.15]]) F.at(X, 0.12, z, 0, () => { F.box('concrete', 5.6, 0.3, 4.4, 0, 0.1, 0); F.box('pipeGrey', 2.7 * s, 2.1 * s, 1.5 * s, 0, 1.35 * s, 0, 0, 0, 0, 0.05); F.box('pipeGrey', 2.9 * s, 0.1, 1.7 * s, 0, 2.45 * s, 0); for (const e of [-1, 1]) { for (let i = 0; i < 16; i++) F.box('pipeGrey', 0.04, 1.7 * s, 0.6, -1.2 * s + i * 0.16 * s, 1.4 * s, e * 1.2 * s, 0, 0, 0, 0); for (const y of [0.62, 2.2]) F.tube('pipeGrey', [-1.3 * s, y * s, e * 0.98 * s], [1.3 * s, y * s, e * 0.98 * s], 0.08, 10); F.cyl('galv', 0.42, 0.42, 0.12, 18, -0.6, 0.72, e * 1.95 * s, PI / 2); F.cyl('galv', 0.42, 0.42, 0.12, 18, 0.6, 0.72, e * 1.95 * s, PI / 2); }
    for (const q of [-0.9, 0, 0.9]) { insulator(F, q * s, 2.5 * s, 0.3 * s, 1.1, 0.17); F.tube('copper', [q * s, 2.5 * s + 1.1, 0.3 * s], [q * s, 2.5 * s + 1.4, 0.3 * s], 0.025, 6); } hvessel(F, 'pipeGrey', 0.3, 3.75 * s, -0.55 * s, 0.32, 2.0, { seg: 16, head: 0.25 }); for (const q of [-0.4, 1.0]) F.tube('pipeGrey', [q, 2.5 * s, -0.55 * s], [q, 3.5 * s, -0.55 * s], 0.05, 6); F.box('pipeGrey', 0.9, 1.6, 0.45, 1.95 * s, 1.1, 0); });
  // Breakers and busbars on their post insulators between the portals.
  for (const z of [z0 + 13.4]) for (const q of [-3.4, 0, 3.4]) { for (const e of [-0.9, 0.9]) { F.beam('galv', [X + q + e * 0.5, 0.1, z], [X + q + e * 0.5, 2.3, z], 0.1, 0.1); insulator(F, X + q + e * 0.5, 2.36, z, 1.2); } F.box('galv', 1.3, 0.08, 0.3, X + q, 2.32, z); F.tube('stainless', [X + q - 0.7, 3.62, z], [X + q + 0.7, 3.62, z], 0.05, 10); F.tube('copper', [X + q, 3.62, z], [wires[1][Math.round(q / 3.4) + 1][0], 7.35, z0 + 11], 0.018, 5); }
  F.box('shedPale', 3.0, 2.5, 2.2, x1 - 2.4, 1.35, z0 + 13.6); F.box('roof', 3.3, 0.08, 2.5, x1 - 2.4, 2.65, z0 + 13.6); F.box('pipeGrey', 0.05, 1.95, 0.9, x1 - 3.93, 1.1, z0 + 13.6); bulkhead(F, x1 - 3.93, 2.35, z0 + 13.6, -PI / 2); tray(F, x0 + 1, x1 - 4, 0.3, z0 + 15.4, 0.5);
  for (const [a, b] of [[[x0, z0], [x1, z0]], [[x1, z0], [x1, z1]], [[x1, z1], [x0, z1]], [[x0, z1], [x0, z0]]]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 2.6), P = i => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]; for (let i = 0; i < n; i++) { const p = P(i), q = P(i + 1), al = Math.abs(q[0] - p[0]) > 0.1; F.box('fence', al ? q[0] - p[0] || 0.01 : 0.012, 2.1, al ? 0.012 : Math.abs(q[1] - p[1]), (p[0] + q[0]) / 2, 1.2, (p[1] + q[1]) / 2, 0, 0, 0, 0); F.tube('galv', [p[0], 0.1, p[1]], [p[0], 2.5, p[1]], 0.035, 7); F.tube('galv', [p[0], 2.27, p[1]], [q[0], 2.27, q[1]], 0.022, 5); for (const h of [2.36, 2.46]) F.tube('steel', [p[0], h, p[1]], [q[0], h, q[1]], 0.007, 3); } }
}
function waterTower(F) {
  const x = -70, z = -18.4, h = 24; F.cyl('concrete', 4.2, 4.4, 0.7, 12, x, 0.2, z); shell(F, 'tankWhite', [[3.3, 0], [2.1, 2.2], [1.35, 6], [1.2, 14], [1.35, h - 2.6], [2.2, h - 0.8], [4.2, h + 0.4], [5.05, h + 2.2], [5.1, h + 3.4], [4.5, h + 5.3], [3.1, h + 6.8], [1.4, h + 7.6], [0.01, h + 7.8]], x, 0.5, z, 48); band(F, 'truckBlue', x, h + 2.9, z, 5.09, 0.5, 0.03, 48);
  F.box('pipeGrey', 0.9, 2.0, 0.1, x + 2.1, 1.6, z + 1.95, 0, 0.8); ringPlatform(F, x, h + 8.1, z, 0.3, 1.5, 0, TAU); cagedLadder(F, x, z, 1.35, 1.9, 3.4, h - 1.8, { off: 0.4 }); F.tube('steel', [x, h + 8.2, z], [x, h + 11.4, z], 0.05, 6); F.box('lantern', 0.16, 0.22, 0.16, x, h + 11.5, z); pipe(F, 'hydrant', [[x - 2.7, 0.9, z], [x - 4.4, 0.9, z], [x - 4.4, 0.9, z + 4]], 0.2, { ends: true }); valve(F, [x - 4.4, 0.9, z + 2.4], [0, 0, 1], 0.19, { key: 'hydrant' });
}

/* ------------------------------------------------------------------ the crude tower, in scaffolding */

function crudeTower(F) {
  const x = 42.3, z = -45.3, r = 2.3; F.cyl('concrete', r + 1, r + 1.1, 0.8, 8, x, 0.3, z); shell(F, 'skirt', [[r + 0.6, 0], [r + 0.05, 5]], x, 0.7, z, 36); shell(F, 'cladding', [[r, 0], [r, 26], [r * 0.72, 28], [r * 0.72, 39], ...Array.from({ length: 6 }, (_, i) => [r * 0.72 * Math.cos((i + 1) / 6 * PI / 2), 39 + r * 0.36 * Math.sin((i + 1) / 6 * PI / 2)])], x, 5.7, z, 40);
  // Tube and board, lift over lift, round its lower half.
  const S = [-3.5, -1.2, 1.2, 3.5], lifts = 12; for (const a of S) for (const b of S) { if (Math.abs(a) < 2 && Math.abs(b) < 2) continue; const inner = Math.abs(a) < 2 || Math.abs(b) < 2; F.tube('galv', [x + a, 0.1, z + b], [x + a, lifts * 2 + 1.2 + (inner ? 0 : 0.5), z + b], 0.03, 6); F.box('steel', 0.2, 0.02, 0.2, x + a, 0.1, z + b, 0, 0, 0, 0); }
  for (let k = 1; k <= lifts; k++) { const y = k * 2; for (const s of [-3.5, 3.5]) for (const h of [0, 0.55, 1.05]) { F.tube('galv', [x - 3.75, y + h, z + s], [x + 3.75, y + h, z + s], 0.026, 5); F.tube('galv', [x + s, y + h, z - 3.75], [x + s, y + h, z + 3.75], 0.026, 5); } if (k % 1 === 0) for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) { const q = s * (2.72 + i * 0.235), o = F.r() * 0.2 - 0.1; F.box('timber', 7.3, 0.04, 0.215, x + o, y + 0.05, z + q, 0, 0, 0, 0); if (Math.abs(q) > 0) F.box('timber', 0.215, 0.04, 4.9, x + q, y + 0.05, z + o, 0, 0, 0, 0); } F.beam('timber', [x - 3.6, y + 0.16, z + s * 3.45], [x + 3.6, y + 0.16, z + s * 3.45], 0.03, 0.2); } const e = k % 2 ? 1 : -1; for (const s of [-3.55, 3.55]) { F.tube('galv', [x - e * 3.5, y - 2, z + s], [x + e * 3.5, y, z + s], 0.026, 5); F.tube('galv', [x + s, y - 2, z - e * 3.5], [x + s, y, z + e * 3.5], 0.026, 5); } if (k > 1) F.ladder('galv', [x + 2.9 * e, y - 2, z + 2.6], [x + 2.4 * e, y + 1, z + 3.1], 0.36, 0.016); }
  F.box('truckBlue', 7.2, 3.8, 0.02, x, 21.1, z + 3.62, 0, 0, 0, 0);
  const t0 = 0.4; [26.6, 32, 37.6, 44.2].forEach((y, i) => { const rr = y > 33 ? r * 0.72 : r; ringPlatform(F, x, y, z, rr, 1.1, t0, i === 3 ? t0 + TAU : t0 + 4.2); cagedLadder(F, x, z, rr, t0 + (i % 2 ? 3.6 : 0.5), i ? [26.6, 32, 37.6][i - 1] : 25, y + 1); }); const [a, b] = out(t0 - 0.9, r + 0.8), top = 44.7 + r * 0.36; pipe(F, 'cladding', [[x, top, z], [x, top + 1.6, z], [x + a, top + 1.6, z + b], [x + a, 27, z + b], [x + a, 2, z + b], [x + a * 1.35, 2, z + b * 1.35]], 0.42, { seg: 18, laps: 3 }); F.tube('steel', [x + 1, top, z], [x + 1, top + 3.4, z], 0.06, 6); F.box('lantern', 0.16, 0.2, 0.16, x + 1, top + 3.5, z);
}

/* ------------------------------------------------------------------ the plot */

/** The cracking reactor over its skirt: a vessel nineteen metres across. */
function cracker(F) {
  const { x, z } = SKIRT, y = PLOT + 8, R = SKIRT.r + SKIRT.t + 0.15, H = 22; F.n = 9;
  const prof = [[R, 0], [R, H]]; for (let i = 1; i <= 9; i++) prof.push([R * Math.cos(i / 9 * PI / 2), H + R * 0.42 * Math.sin(i / 9 * PI / 2)]); shell(F, 'cladding', prof, x, y, z, 88); band(F, 'steel', x, y - 0.02, z, R, 0.5, 0.14, 88); for (let i = 0; i < 24; i++) shell(F, 'skirt', [[SKIRT.r + SKIRT.t + 0.01, -1.4], [R, 0.05]], x, y, z, 4, { arc: TAU / 24, from: i * TAU / 24 }); for (let q = 3; q < H; q += 4) band(F, 'galv', x, y + q, z, R, 0.16, 0.09, 88);
  // Two galleries right round it and one over its shoulder; ladders between; nozzles along the lower one.
  for (const [q, w] of [[7, 1.15], [14.4, 1.15], [H - 0.2, 1.3]]) ringPlatform(F, x, y + q, z, R, w, 0, TAU); cagedLadder(F, x, z, R, 0.6, y + 7, y + 15.4); cagedLadder(F, x, z, R, 1.1, y + 14.4, y + H + 0.8); cagedLadder(F, x, z, R, 3.9, PLOT + 0.4, y + 8);
  for (let i = 0; i < 14; i++) { const t = i / 14 * TAU + 0.2, [a, b] = out(t, R - 0.1), [c, d] = out(t, 1); if (i % 3 === 0) nozzle(F, 'cladding', [x + a, y + 8.6, z + b], [c, 0, d], 0.38, 0.34); else { nozzle(F, 'pipeGrey', [x + a, y + 8.2, z + b], [c, 0, d], 0.12, 0.3); valve(F, [x + a + c * 0.95, y + 8.2, z + b + d * 0.95], [c, 0, d], 0.1); } }
  F.ring('pipeOchre', R + 0.55, 0.17, x, y + 6.2, z, PI / 2, 0, 90, 10); for (let i = 0; i < 18; i++) { const t = i / 18 * TAU, [a, b] = out(t, R + 0.55), [c, d] = out(t, R - 0.05); F.tube('pipeOchre', [x + a, y + 6.2, z + b], [x + c, y + 5.2, z + d], 0.07, 7); F.beam('steel', [x + c, y + 6.0, z + d], [x + a, y + 6.0, z + b], 0.06, 0.1); }
  // The riser up its west side, and in near the top.
  const rx = x - R - 1.6; F.cyl('concrete', 1.8, 1.9, 0.7, 10, rx, PLOT + 0.25, z); pipe(F, 'cladding', [[rx, PLOT + 0.4, z], [rx, y + H - 3.2, z], [x - R + 0.4, y + H - 3.2, z]], 1.0, { seg: 28, bend: 1.7, laps: 4 }); for (const q of [8, 15, 22]) { band(F, 'steel', rx, PLOT + q, z, 1.0, 0.18, 0.08, 28); F.beam('steel', [rx + 1, PLOT + q + 0.09, z - 0.4], [x - R + 0.1, PLOT + q + 0.09, z - 0.4], 0.14, 0.2); F.beam('steel', [rx + 1, PLOT + q + 0.09, z + 0.4], [x - R + 0.1, PLOT + q + 0.09, z + 0.4], 0.14, 0.2); } for (const t of [-PI / 2, -2.4, -0.8]) { const [a, b] = out(t, 0.9), [c, d] = out(t, 1.75); pipe(F, 'pipeBare', [[rx + c * 1.0, PLOT + 0.5, z + d], [rx + c, PLOT + 2.0, z + d], [rx + a, PLOT + 2.6, z + b]], 0.12, { seg: 9 }); valve(F, [rx + c, PLOT + 1.2, z + d], [0, 1, 0], 0.11, { up: [Math.sin(t), 0, Math.cos(t)] }); }
  // On its crown four cyclones feed a plenum, and the vapour line leaves for the main fractionator, over the ramp.
  const T = y + H + R * 0.42; for (let i = 0; i < 4; i++) { const [a, b] = out(i / 4 * TAU + PI / 4, 4.4), h = T - 0.55; shell(F, 'jacketDull', [[0.25, 0], [0.4, 0.8], [1.15, 3.4], [1.15, 5.6], [0.9, 5.95], [0.4, 6.0]], x + a, h - 0.3, z + b, 26); band(F, 'galv', x + a, h + 3.1, z + b, 1.15, 0.12, 0.05, 26); pipe(F, 'cladding', [[x + a, h + 5.5, z + b], [x + a, h + 6.9, z + b], [x + a * 0.2, h + 6.9, z + b * 0.2]], 0.5, { seg: 18, bend: 1 }); for (const s of [-1, 1]) { const [c, d] = out(i / 4 * TAU + PI / 4 + s * 0.35, 5.2); F.tube('steel', [x + c, h - 1.5, z + d], [x + c * 0.96, h + 3.1, z + d * 0.96], 0.1, 7); } }
  vessel(F, 'cladding', x, T + 4.9, z, 1.35, 3.4, { bot: 0.5 }); F.tube('steel', [x, T - 0.4, z], [x, T + 4.6, z], 0.5, 14); ringPlatform(F, x, T + 5.2, z, 1.35, 1.1, 0, TAU); cagedLadder(F, x, z, 1.35, 2.2, T - 0.6, T + 6.2);
  const fx = 4.2, fz = 20, py = T + 9.6; pipe(F, 'cladding', [[x, T + 8.6, z], [x, py + 0.9, z], [x + 12, py + 0.9, z - 3.2], [fx - 5, py + 0.9, fz], [fx - 5, PLOT + 12.7, fz], [fx - 3.2, PLOT + 12.7, fz]], 0.78, { seg: 24, bend: 1.7, laps: 3 }); F.turned(fx - 2.79, PLOT + 12.7, fz, 0, 0, PI / 2, () => F.cyl('cladding', 0.78, 0.78, 0.84, 24, 0, 0, 0));
  // The stair tower that serves the galleries, and its bridges.
  stairTower(F, -38.3, PLOT, 33.9, 0, 30, { rise: 2.5 }); for (const q of [15, 22.5]) { const Y = PLOT + q; F.beam('steel', [-37.2, Y - 0.12, 33.3], [-32.6, Y - 0.12, 33.3], 0.1, 0.24); F.beam('steel', [-37.2, Y - 0.12, 34.4], [-32.6, Y - 0.12, 34.4], 0.1, 0.24); deck(F, 'grating', -37.2, -32.4, 33.3, 34.4, Y); for (const s of [33.3, 34.4]) F.railing('rail', [[-37.2, Y, s], [-33.4, Y, s]], { h: 1.08, step: 1.2, r: 0.02 }); }
}
function fractionator(F) {
  const x = 4.2, z = 20, r = 2.4, y = PLOT, h = 40; F.turned(x - 2.24, y + 12.7, z, 0, 0, PI / 2, () => F.cyl('steel', 0.98, 0.98, 0.3, 28, 0, 0, 0)); F.cyl('concrete', r + 1, r + 1.1, 0.9, 8, x, y + 0.3, z); shell(F, 'skirt', [[r + 0.7, 0], [r + 0.04, 5]], x, y + 0.7, z, 36); vessel(F, 'cladding', x, y + 5.7, z, r, h, { seg: 44 }); const t0 = 0.2; let from = y + 0.8; for (let i = 0; i < 7; i++) { const Y = y + 10 + i * 5.9, last = i === 6; ringPlatform(F, x, Math.min(Y, y + 45.5), z, r, 1.2, t0, last ? t0 + TAU : t0 + 3.9); cagedLadder(F, x, z, r, t0 + (i % 2 ? 3.4 : 0.5), from, Math.min(Y, y + 45.5) + 1); from = Math.min(Y, y + 45.5); band(F, 'galv', x, Y - 2, z, r, 0.1, 0.03, 44); }
  [[5.42, 0.3, 45.7 + 1.2, 1], [5.72, 0.14, 38, 0], [5.95, 0.18, 30, 0], [6.18, 0.12, 24, 0]].forEach(([t, q, H, crown]) => { const [a, b] = out(t, r + 0.35 + q), [c, d] = out(t, r - 0.05); pipe(F, crown ? 'cladding' : 'pipeGrey', crown ? [[x, y + 46.6, z], [x, y + 48, z], [x + a, y + 48, z + b], [x + a, y + 1.4, z + b], [x + a * 1.4, y + 1.4, z + b * 1.4]] : [[x + c, y + H, z + d], [x + a, y + H, z + b], [x + a, y + 1.2, z + b], [x + a * 1.4, y + 1.2, z + b * 1.4]], q, { seg: 14, laps: crown ? 3 : 0 }); });
}
/** The three reactors in series on their table over room 5. */
function train(F, plan) {
  const room = plan.roomById.get('room-5'), r = room.vol.rect, T = room.doorT, D = PLOT + room.top + 0.5 + 1.2, cz = (r.minZ + r.maxZ) / 2, X = [r.minX + 2.6, (r.minX + r.maxX) / 2, r.maxX - 2.6], H = [12, 15, 11], z0 = r.minZ - T - 0.4, z1 = r.maxZ + T + 0.4;
  X.forEach((x, i) => { shell(F, 'skirt', [[2.45, 0], [2.32, 1.8]], x, D, cz, 36); vessel(F, 'cladding', x, D + 1.8, cz, 2.2, H[i], { seg: 40 }); for (let q = 3; q < H[i]; q += 3.4) band(F, 'galv', x, D + 1.8 + q, cz, 2.2, 0.1, 0.03, 40); ringPlatform(F, x, D + 1.8 + H[i] - 0.1, cz, 2.2, 1.0, 0, TAU); ringPlatform(F, x, D + 7.2, cz, 2.2, 1.0, 0, TAU, { lamp: true }); cagedLadder(F, x, cz, 2.2, PI - 0.5, D, D + 8.2); cagedLadder(F, x, cz, 2.2, PI + 0.5, D + 7.2, D + H[i] + 2.7); const [a, b] = out(2.3, 2.15), [c, d] = out(2.3, 1); nozzle(F, 'cladding', [x + a, D + 8.4, cz + b], [c, 0, d], 0.36, 0.3); F.tube('steel', [x + 1, D + H[i] + 2.6, cz], [x + 1, D + H[i] + 4.4, cz], 0.05, 6); });
  for (let i = 0; i < 2; i++) { const ya = D + 1.8 + H[i] + 1.0, m = (X[i] + X[i + 1]) / 2; pipe(F, 'cladding', [[X[i], ya - 0.1, cz], [X[i], ya + 1.7, cz], [m, ya + 1.7, cz], [m, D + 4.6, cz], [X[i + 1] - 2.15, D + 4.6, cz]], 0.34, { seg: 18, bend: 0.8, laps: 2 }); flange(F, [m, D + 9, cz], [0, 1, 0], 0.34, { pair: true }); exchanger(F, m, D + 1.2, cz + 3.6, 0.5, 3.2, { floor: D, turn: 0 }); }
  F.railing('rail', [[r.minX - T - 0.35, D, z0], [r.maxX + T + 0.35, D, z0], [r.maxX + T + 0.35, D, z1], [r.minX - T - 0.35, D, z1], [r.minX - T - 0.35, D, z0]], { h: 1.08, step: 1.5, r: 0.02, toe: true }); for (const z of [z0 + 0.7, z0 + 1.15]) pipe(F, z > z0 + 1 ? 'pipeOchre' : 'pipeGreen', [[r.minX - T + 0.3, D + 0.45, z], [r.maxX + T - 0.3, D + 0.45, z]], 0.13, { ends: true }); for (let i = 0; i < 4; i++) { const x = r.minX + 2 + i * 4.6; F.box('concrete', 0.3, 0.3, 1.1, x, D + 0.15, z0 + 0.95); valve(F, [x + 1.4, D + 0.45, z0 + 1.15], [1, 0, 0], 0.12); }
  stairTower(F, r.maxX + T + 2.1, PLOT, cz - 2, 0, room.top + 1.7, { rise: 2.45 });
}

/** The crawler crane on the plot, its boom up over the pipe it has come to lift. */
function crane(F) {
  F.at(48, PLOT, 19, 0.95, () => {
    for (const s of [-1, 1]) { const x = s * 2.7; F.prism('darkSteel', [[-3.7, 0.55], [-3.4, 0.1], [3.4, 0.1], [3.7, 0.55], [3.4, 1.1], [-3.4, 1.1]], 0.9, g => { g.rotateY(-PI / 2); g.translate(x + 0.45, 0, 0); }); for (let i = 0; i < 26; i++) { const q = -3.45 + i * 0.276; for (const h of [0.05, 1.14]) F.box('wagonBlack', 1.05, 0.07, 0.22, x, h, q, 0, 0, 0, 0); } for (const q of [-3.45, 3.45]) F.turned(x, 0.6, q, 0, 0, PI / 2, () => F.cyl('darkSteel', 0.5, 0.5, 0.95, 18, 0, 0, 0)); for (let i = 0; i < 8; i++) F.turned(x + s * 0.47, 0.35, -2.6 + i * 0.74, 0, 0, PI / 2, () => F.cyl('steel', 0.2, 0.2, 0.06, 12, 0, 0, 0)); }
    F.box('craneYellow', 5.0, 0.7, 2.4, 0, 0.9, 0); F.cyl('darkSteel', 1.3, 1.4, 0.5, 28, 0, 1.5, 0); F.box('craneYellow', 3.2, 0.5, 8.4, 0, 1.95, -1.4); for (const s of [-1, 1]) { F.box('craneYellow', 1.0, 1.7, 4.6, s * 1.15, 3.0, -2.2, 0, 0, 0, 0.06); for (let i = 0; i < 6; i++) F.box('darkSteel', 0.02, 0.06, 1.4, s * 1.66, 2.6 + i * 0.16, -2.6, 0, 0, 0, 0); }
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) F.box('darkSteel', 1.7, 0.55, 1.5, s * 1.0, 2.5 + i * 0.58, -5.5); for (const q of [-1.2, 0.2]) F.turned(0, 2.9, q, 0, 0, PI / 2, () => { F.cyl('steel', 0.42, 0.42, 1.0, 20, 0, 0, 0); for (const s of [-1, 1]) F.cyl('darkSteel', 0.62, 0.62, 0.05, 20, 0, s * 0.5, 0); });
    // The cab, glazed on three sides.
    F.box('craneYellow', 1.1, 0.2, 1.9, 1.75, 2.35, 2.2); F.box('craneYellow', 1.1, 0.12, 1.9, 1.75, 4.05, 2.2); for (const a of [1.25, 2.25]) for (const b of [1.3, 3.1]) F.box('craneYellow', 0.09, 1.6, 0.09, a, 3.2, b); F.box('pane', 0.95, 1.5, 0.03, 1.75, 3.2, 3.1, 0, 0, 0, 0); for (const a of [1.24, 2.26]) F.box('pane', 0.03, 1.5, 1.7, a, 3.2, 2.2, 0, 0, 0, 0); F.box('craneYellow', 1.0, 1.6, 0.06, 1.75, 3.2, 1.28);
    // Boom, mast, the pendants between, the falls and the hook block.
    const B0 = [0, 2.6, 2.0], B1 = [0, 41, 16.5], M1 = [0, 10.6, -4.4], q = t => lerp3(B0, B1, t); F.lattice('craneYellow', B0, q(0.12), 0.7, 1.9, 4, { chord: 0.075, brace: 0.036, up: [0, 0, 1] }); F.lattice('craneYellow', q(0.12), q(0.88), 1.9, 1.9, 22, { chord: 0.075, brace: 0.034, up: [0, 0, 1] }); F.lattice('craneYellow', q(0.88), B1, 1.9, 0.8, 4, { chord: 0.07, brace: 0.034, up: [0, 0, 1] }); F.box('craneYellow', 0.9, 0.9, 1.0, ...B1); for (const s of [-0.25, 0.25]) F.turned(s, 41.3, 16.9, 0, 0, PI / 2, () => F.cyl('darkSteel', 0.45, 0.45, 0.12, 20, 0, 0, 0));
    for (const s of [-0.9, 0.9]) { F.tube('craneYellow', [s, 2.4, -1.0], [s * 0.6, M1[1], M1[2]], 0.13, 8); F.tube('steel', [s * 0.6, M1[1], M1[2]], [s * 0.5, 40.6, 16.2], 0.025, 5); F.tube('steel', [s * 0.6, M1[1], M1[2]], [s, 4.6, -5.6], 0.03, 5); } F.tube('craneYellow', [-0.55, M1[1], M1[2]], [0.55, M1[1], M1[2]], 0.12, 8);
    for (const s of [-0.22, -0.08, 0.08, 0.22]) F.tube('steel', [s, 40.9, 17.3], [s, 9.2, 17.3], 0.014, 4); F.tube('steel', [0, 41.4, 16.7], [0, 3.1, -0.4], 0.014, 4); F.box('craneYellow', 0.7, 1.1, 0.4, 0, 8.7, 17.3); F.ring('darkSteel', 0.2, 0.06, 0, 7.85, 17.3, 0, 0, 14, 7); for (const s of [-1, 1]) F.tube('steel', [0, 7.7, 17.3], [s * 2.3, 3.1, 17.3], 0.02, 5);
    F.box('rail', 5.2, 0.22, 0.22, 0, 3.0, 17.3); for (const s of [-1.6, 1.6]) { F.tube('rubber', [s, 2.9, 17.3], [s, 2.0, 17.3], 0.03, 5); F.box('timber', 0.3, 0.42, 2.0, s, 0.24, 17.3); }
    hvessel(F, 'cladding', 0, 1.42, 17.3, 0.72, 5.4); for (const s of [-2.7, 2.7]) flange(F, [s, 1.42, 17.3], [Math.sign(s), 0, 0], 0.66, { pair: true });
  });
}

/** The control block's roof: air handlers, ducts, a mast with its dishes, the edge rail. */
function blockRoof(F) {
  const y = 7.2; for (const [x, z] of [[18, -52], [18, -40]]) { F.box('coping', 8.4, 0.25, 3.6, x, y + 0.12, z); F.box('shedPale', 8, 2.0, 3.0, x, y + 1.3, z, 0, 0, 0, 0.03); for (const q of [-2.6, 0, 2.6]) { F.cyl('galv', 1.0, 1.0, 0.35, 24, x + q, y + 2.45, z); F.cyl('void', 0.9, 0.9, 0.02, 20, x + q, y + 2.63, z); for (let i = 0; i < 5; i++) F.turned(x + q, y + 2.6, z, 0, i * 1.257, 0, () => F.box('darkSteel', 0.7, 0.02, 0.2, 0.45, 0, 0, 0.3, 0, 0, 0)); F.box('darkSteel', 2.2, 1.3, 0.03, x + q, y + 1.3, z + 1.51, 0, 0, 0, 0); for (let i = 0; i < 9; i++) F.box('galv', 2.15, 0.1, 0.03, x + q, y + 0.75 + i * 0.14, z + 1.54, 0.6, 0, 0, 0); } F.box('galv', 1.2, 1.0, 1.2, x + 4.6, y + 1.2, z); F.box('galv', 4.4, 0.9, 1.0, x + 7.3, y + 1.15, z); F.box('galv', 1.0, 0.8, 1.0, x + 9, y + 0.4, z); }
  tray(F, -1.6, 12.4, y + 0.35, -46.5, 0.6); for (const x of [2, 7]) { F.cyl('galv', 0.32, 0.32, 0.7, 14, x, y + 0.35, -57); shell(F, 'galv', [[0.5, 0], [0.5, 0.06], [0.1, 0.32]], x, y + 0.75, -57, 14); } F.lattice('galv', [26.4, y, -57], [26.4, y + 15, -57], 0.7, 0.35, 14, { chord: 0.03, brace: 0.016 }); for (const [h, t] of [[9, 0.4], [12, 2.6]]) F.at(26.4, y + h, -57, t, () => { F.turned(0, 0, 0.35, PI / 2, 0, 0, () => shell(F, 'paint', [[0.02, -0.12], [0.35, -0.05], [0.62, 0.08], [0.6, 0.1], [0.34, -0.02], [0.02, -0.09]], 0, 0, 0, 22)); }); F.box('lantern', 0.16, 0.2, 0.16, 26.4, y + 15.1, -57);
  for (const z of [-58.5, -34.5]) bulkhead(F, -3.02, 3.2, z, -PI / 2); for (let x = 2; x < 30; x += 7) { bulkhead(F, x, 3.6, -61.02, PI); bulkhead(F, x, 3.6, -31.98, 0); } for (const cz of [-55, -38]) for (let k = 0; k < 10; k++) F.box('galv', 0.1, 0.12, 3.0, 30.06, 1.7 + k * 0.2, cz, 0, 0, 0.6, 0);
}

/**
 * Everything above, each a structure of its own.
 * @returns {{ groups: THREE.Group[], vents: object[] }}
 */
export function buildWorks(w) {
  const ctx = w.ctx, groups = [], vents = [];
  const make = (name, build, seed, lod = 0) => groups.push(structure(ctx, name, (F, g) => { F.lod = lod; build(F, g, vents); }, { seed }));
  make('loading-gantry', gantry, 3); make('cooling-tower', coolingTower, 5); make('power-house', powerHouse, 7); make('rail-siding', siding, 11);
  make('gas-spheres', F => { sphere(F, 80, GRADE, -58.8, 6.6); sphere(F, 80, GRADE, -40.8, 6.6); }, 13); make('compressor-house', compressorHouse, 17); make('floating-roof-tank', F => tank(F, 82, GRADE, -4, 7.6, 11, { roof: 'floating', key: 'tankGrey', t0: 3.2, seg: 60 }), 19);
  make('substation', substation, 23); make('water-tower', waterTower, 29); make('crude-tower', crudeTower, 31); make('cracking-reactor', cracker, 37); make('main-fractionator', fractionator, 41); make('reactor-train', F => train(F, w.plan), 43); make('crawler-crane', crane, 47);
  make('product-tanks', F => { [[-49, 'tankWhite', 9.5], [-31.4, 'tankGrey', 8.2], [-13.8, 'tankWhite', 9.5]].forEach(([x, key, h], i) => tank(F, x, PLOT, 95.9, 5.9, h, { key, t0: 2.6 + i * 0.4 })); }, 53); make('control-block-roof', blockRoof, 59);
  return { groups, vents };
}
