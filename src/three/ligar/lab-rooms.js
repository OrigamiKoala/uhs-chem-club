/**
 * ligar/lab-rooms.js — THE ASSAY LEVEL: five laboratories off one drift under hill C, where the quarry finds out what it has dug.
 *
 *   10 dry store       solids that wet air spoils: a glove box on its drying towers, desiccators, sealed ampoules
 *   11 gas bay         two banks of cylinders, their lines up to one leaking union with a white crust on it, a hood, a vacuum line
 *   12 filter room     the nickel filters and the gas main through them, candles drawn for cleaning, a mirror of nickel growing in a hot tube
 *   13 assay room      bars of metal on a cantilever rack, balances, a hacksaw, ingots on their shelf
 *   14 crystal room    salts growing in tanks, a diffractometer behind lead glass, a cabinet of grown crystals
 *
 * THE HOST FRAME is `hosts.js`'s: the bench at the origin, its worker at +z, the bay (|x| < 2.7, -0.65 < z, under 2.4 m) left clear. A chamber is 5.3 m
 * clear each side, its back wall at -2.8 and the drift at 7.9. Glass, balances and joinery are `labware.js`'s, cut from the quarry's own timber and steel.
 */

import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { shell, band, pipe, flange, valve, hsec, motor, out } from '../quicklight/parts.js';
import { tableware, splashback, panel, bottles, tank, tap, hood } from '../lib/lab-table.js';
import { host, dial, cabinet, services, legs, ROOM_LAMP } from './hosts.js';
import { piece } from './dressing.js';
import { rng } from '../erebus/noise.js';

const TAU = Math.PI * 2, PI = Math.PI, H = Math.PI / 2;
/** The panelled walls the tables stand against, and the height of their tops. */
const WALL = 4.98, BACK = -2.5, TOP = 0.93;

/* ------------------------------------------------ what every laboratory has */

/** One of the five: a cast floor, a lit roof, a number on the back wall; `fit(h)` puts the room's own things in it. */
function laboratory(w, { name, plate, kind, skin, seed, tag }, fit, colliders) {
  return host(w, name, { kind, plate, skin, under: true }, seed, (F, k, g) => {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) F.box('floor', 3.42, 0.1, 3.35, -3.44 + i * 3.44, -0.034, -0.98 + j * 3.37, 0, 0, 0, 0.012);
    const { L, done } = tableware({ mats: { ...w.M, steelBright: w.M.bare, case: w.M.plate, caseDark: w.M.darkSteel }, lab: w.lab, wood: w.M.timber, own: x => w.own(x), group: g, shadow: w.t4, detail: 0.44 });
    fit({ w, F, k, g, L, M: w.M, lab: w.lab });
    done();
    F.box('darkSteel', 0.62, 0.3, 0.03, 0, 2.95, BACK + 0.06); k.tag(tag, 0.48, 0.18, [0, 2.95, BACK + 0.085]);
    k.chamber(ROOM_LAMP);
  }, colliders);
}
/** Work along one wall: local x runs along it, z out into the room. side 1 is the player's right (x is the host's z), -1 the left (x is the host's -z), 0 the back. */
const along = (L, side, fn) => (side ? L.at(side * WALL, 0, 0, { ry: -side * H }, fn) : L.at(0, 0, BACK, fn));
/** A table, its tiles and the panel behind it. */
function table(h, a0, a1, { bays = Math.round((a1 - a0) / 0.62), d = 0.66, seed = 5, top = 2.5 } = {}) {
  const { L, M, lab } = h; panel(L, { board: M.white, iron: M.darkSteel }, a0 - 0.06, a1 + 0.06, top);
  L.cupboards(a0, a1, 0, { d, bays, stone: M.sawn, metal: lab.nickel }); splashback(L, lab, a0, a1, TOP, TOP + 0.36, seed);
}
/** A list of corners for a flat-faced body, so it merges with the rest of its material. */
const indexed = g => g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));

/** A grown crystal `s` across: the faces of one habit, each at its own distance from the middle, as they come when one side grows faster. `habit`: 'cube', 'octa', 'rhomb', 'prism'. */
function crystalGeometry(habit, s, seed = 1) {
  const r = rng(seed * 977 + 13), N = [];
  const add = (x, y, z, d) => N.push([new THREE.Vector3(x, y, z).normalize(), d * s * (0.9 + r() * 0.2)]);
  if (habit === 'cube') { for (const a of [-1, 1]) { add(a, 0, 0, 0.5); add(0, a, 0, 0.42); add(0, 0, a, 0.5); } for (const a of [-1, 1]) for (const b of [-1, 1]) if (r() < 0.4) add(a, 1, b, 0.78); }
  else if (habit === 'octa') { for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) add(a, b, c, 0.42); for (const a of [-1, 1]) { add(a, 0, 0, 0.66); add(0, a, 0, 0.64); add(0, 0, a, 0.66); } }
  else if (habit === 'rhomb') { for (const a of [-1, 1]) { add(a, 0.12 * a, 0.3 * a, 0.5); add(0.22 * a, a, 0.1 * a, 0.3); add(-0.28 * a, 0.16 * a, a, 0.62); add(a * 0.7, 0.1, -a * 0.72, 0.6); add(a * 0.5, a * 0.9, a * 0.5, 0.48); } }
  else { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; add(Math.cos(a), 0, Math.sin(a), 0.26); add(Math.cos(a), 0.8, Math.sin(a), 0.72); } add(0, -1, 0, 0.5); }
  // The corners: every three faces' meeting point that lies behind all the rest.
  const P = [], m = new THREE.Matrix3();
  for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) for (let k = j + 1; k < N.length; k++) {
    const [a, p] = N[i], [b, q] = N[j], [c, t] = N[k]; m.set(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); if (Math.abs(m.determinant()) < 1e-3) continue;
    const v = new THREE.Vector3(p, q, t).applyMatrix3(m.invert()); if (N.every(([n, d]) => n.dot(v) < d + 1e-5 * s + 1e-7)) P.push(v);
  }
  const g = indexed(new ConvexGeometry(P)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); g.computeBoundingBox();
  return g;
}
/** One crystal standing at (x, y, z) in a labware frame, sunk a little so it lies and does not balance. */
function crystal(L, mat, habit, s, x, y, z, seed, rot = [0, 0, 0]) {
  const g = crystalGeometry(habit, s, seed); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot))); g.computeBoundingBox(); L.add(mat, g, x, y - g.boundingBox.min.y - s * 0.03, z);
}
/** A crust or a druse: crystals of `mat` packed on a round patch of radius `r` at height y. */
function druse(L, mat, habit, r, s, n, x, y, z, seed) {
  const q = rng(seed); for (let i = 0; i < n; i++) { const a = q() * TAU, d = Math.sqrt(q()) * r, e = s * (0.5 + q() * 0.8) * (1.15 - d / r * 0.5); crystal(L, mat, habit, e, x + Math.cos(a) * d, y - e * 0.12, z + Math.sin(a) * d, seed + i, [(q() - 0.5) * 1.1, q() * 3, (q() - 0.5) * 1.1]); }
}
/* ================================================================== 10. the dry store */

/** The glove box: a welded steel body with a raked window, two ports with their long gloves hanging in, an air lock on one end, gauges, a stand. Its front at +z, 2.1 m long. */
function gloveBox(h) {
  const { F, L, M, lab } = h, a = 1.9, b = 0.95, d = 0.8, y = 0.86;
  legs(F, 'darkSteel', 0, 0, a, d, y, 0.06); for (const z of [-d / 2 + 0.07, d / 2 - 0.07]) F.box('darkSteel', a - 0.1, 0.05, 0.05, 0, 0.26, z); for (const s of [-1, 1]) F.box('darkSteel', 0.05, 0.05, d - 0.1, s * (a / 2 - 0.07), 0.26, 0); F.box('grating', a - 0.14, 0.02, d - 0.12, 0, 0.295, 0);
  F.box('plate', a, 0.06, d, 0, y + 0.03, 0); F.box('plate', a, b, 0.03, 0, y + b / 2, -d / 2 + 0.015); F.box('plate', a, 0.03, d * 0.56, 0, y + b - 0.015, -d * 0.22); for (const s of [-1, 1]) F.prism('plate', [[-d / 2, 0], [d / 2, 0], [d / 2, 0.36], [d * 0.06, b], [-d / 2, b]], 0.03, g => { g.rotateY(-H); g.translate(s * (a / 2 - 0.015) + 0.015, y, 0); });
  // The front: a plate with two ports below, the window above it leaning back.
  F.box('plate', a, 0.36, 0.03, 0, y + 0.18, d / 2 - 0.015); const A = [d / 2, y + 0.36], B = [d * 0.06, y + b], len = Math.hypot(A[0] - B[0], B[1] - A[1]), tilt = -Math.atan2(A[0] - B[0], B[1] - A[1]);
  F.turned(0, (A[1] + B[1]) / 2, (A[0] + B[0]) / 2, tilt, 0, 0, () => { for (const s of [-1, 1]) { F.box('darkSteel', a, 0.07, 0.03, 0, s * (len / 2 - 0.035), 0); F.box('darkSteel', 0.07, len, 0.03, s * (a / 2 - 0.035), 0, 0); for (let i = 0; i < 9; i++) F.cyl('bare', 0.009, 0.009, 0.012, 8, -a / 2 + 0.1 + i * (a - 0.2) / 8, s * (len / 2 - 0.035), 0.02, H); } });
  L.at(0, (A[1] + B[1]) / 2, (A[0] + B[0]) / 2, { rot: [tilt, 0, 0] }, () => L.slab(lab.glass, a - 0.13, len - 0.13, 0.008, 0, 0, 0, 0.001));
  for (const s of [-0.42, 0.42]) {
    F.turned(s, y + 0.19, d / 2, H, 0, 0, () => shell(F, 'bare', [[0.105, -0.04], [0.105, 0.05], [0.125, 0.055], [0.125, 0.035], [0.14, 0.03], [0.14, 0.0], [0.105, 0.0]], 0, 0, 0, 30)); F.ring('rubber', 0.118, 0.009, s, y + 0.19, d / 2 + 0.048, 0, 0, 30, 6);
    // The glove lies out over the port's rim, its sleeve creased, the hand hanging.
    L.bent(M.rubber, [[s, y + 0.19, d / 2 - 0.02], [s, y + 0.185, d / 2 + 0.07], [s + 0.01, y + 0.13, d / 2 + 0.16], [s + 0.014, y - 0.02, d / 2 + 0.19], [s + 0.012, y - 0.12, d / 2 + 0.18]], 0.058, 14, 20); for (let i = 0; i < 5; i++) L.ring(M.rubber, 0.0585, 0.006, s + 0.008 + i * 0.001, y + 0.11 - i * 0.045, d / 2 + 0.168 + i * 0.004, [H, 0, 0], TAU, 16);
    for (let i = 0; i < 4; i++) L.bent(M.rubber, [[s + (i - 1.5) * 0.024, y - 0.1, d / 2 + 0.18], [s + (i - 1.5) * 0.029, y - 0.19, d / 2 + 0.175], [s + (i - 1.5) * 0.03, y - 0.235 + Math.abs(i - 1.4) * 0.014, d / 2 + 0.165]], 0.0125, 8, 8);
  }
  // The air lock on the right end: a drum, its door on a davit with a wheel, a valve each way.
  F.turned(a / 2 + 0.2, y + 0.36, -0.05, 0, 0, -H, () => { shell(F, 'stainless', [[0.19, -0.2], [0.19, 0.16], [0.225, 0.16], [0.225, 0.19]], 0, 0, 0, 34); shell(F, 'plate', [[0, 0.2], [0.225, 0.2], [0.225, 0.232], [0.12, 0.25], [0, 0.262]], 0, 0, 0, 34); }); for (let i = 0; i < 6; i++) { const [p, q] = out(i * TAU / 6, 0.205); F.cyl('bare', 0.014, 0.014, 0.06, 6, a / 2 + 0.41, y + 0.36 + p, -0.05 + q, 0, 0, H); }
  F.ring('darkSteel', 0.085, 0.009, a / 2 + 0.5, y + 0.36, -0.05, 0, H, 24, 6); for (const t of [0, H]) F.beam('darkSteel', [a / 2 + 0.5, y + 0.36 - Math.cos(t) * 0.08, -0.05 - Math.sin(t) * 0.08], [a / 2 + 0.5, y + 0.36 + Math.cos(t) * 0.08, -0.05 + Math.sin(t) * 0.08], 0.01, 0.01); F.tube('bare', [a / 2 + 0.44, y + 0.36, -0.05], [a / 2 + 0.52, y + 0.36, -0.05], 0.014, 10);
  dial(F, -0.42, y + b + 0.15, -0.16, 0.085, -0.3); F.tube('brass', [-0.42, y + b, -0.2], [-0.42, y + b + 0.08, -0.2], 0.011, 8); dial(F, -0.18, y + b + 0.13, -0.16, 0.065, 0.42); F.tube('brass', [-0.18, y + b, -0.2], [-0.18, y + b + 0.07, -0.2], 0.011, 8);
  // Inside: jars of white solid, a balance pan, a scoop, seen through the window.
  for (const [x, z, s, m] of [[-0.6, -0.16, 0.17, lab.white], [-0.42, -0.22, 0.14, lab.yellow], [0.1, -0.2, 0.19, lab.white], [0.62, -0.2, 0.15, lab.white]]) L.at(x, y + 0.06, z, () => L.bottle({ h: s, powder: true, of: m, full: 0.5 }));
  L.at(0.33, y + 0.06, -0.12, () => L.basin(0.06, { of: lab.white, level: 0.6 })); L.at(-0.1, y + 0.06, -0.02, { ry: 0.7 }, () => L.slab(lab.nickel, 0.13, 0.004, 0.018, 0, 0.004, 0, 0.001));
}

export function buildDryStore(w) {
  return laboratory(w, { name: 'dry-store', plate: 'LB-10', kind: 'bond', skin: 'desk', seed: 410, tag: 'DS-10' }, h => {
    const { F, L, M, lab } = h;
    // RIGHT: the glove box against the wall, its two drying towers and the pump that carries the air round.
    F.at(4.45, 0, 0.9, -H, () => L.at(4.45, 0, 0.9, { ry: -H }, () => gloveBox(h)));
    for (const [z, key] of [[-1.15, lab.blueSalt], [-0.72, lab.white]]) {
      L.at(4.75, 0, z, () => { L.slab(M.darkSteel, 0.34, 0.03, 0.34, 0, 0.015, 0, 0.004); L.lathe(M.darkSteel, [[0.13, 0.03], [0.13, 0.09], [0.1, 0.11]], 0, 0, 0, { n: 28 }); L.lathe(key, [[0, 0.12], [0.088, 0.12], [0.088, 1.5], [0, 1.52]], 0, 0, 0, { n: 24 }); L.lathe(lab.glass, [[0.1, 0.1], [0.1, 1.75]], 0, 0, 0, { n: 32 }); L.lathe(M.darkSteel, [[0.1, 1.73], [0.13, 1.75], [0.13, 1.81], [0.03, 1.84], [0, 1.84]], 0, 0, 0, { n: 28 }); for (let i = 0; i < 3; i++) { const [a, b] = out(i * TAU / 3 + 0.5, 0.118); L.rod(lab.nickel, [a, 0.08, b], [a, 1.78, b], 0.007, 8); } });
    }
    pipe(F, 'copper', [[4.75, 1.84, -1.15], [4.75, 2.02, -1.15], [4.75, 2.02, -0.72], [4.75, 1.84, -0.72]], 0.016, { bend: 0.06 }); pipe(F, 'copper', [[4.75, 0.06, -0.55], [4.75, 0.06, -0.3], [4.62, 0.06, -0.3], [4.62, 2.0, -0.3], [4.62, 2.0, 0.4], [4.62, 1.8, 0.4]], 0.016, { bend: 0.06 }); valve(F, [4.62, 1.5, -0.3], [0, 1, 0], 0.02, { up: [-1, 0, 0], key: 'brass' });
    F.at(4.5, 0, -1.95, 0, () => { F.box('concrete', 0.6, 0.14, 0.5, 0, 0.07, 0); motor(F, 0.1, 0.34, 0, 0.13, 0.36, 'motorGreen'); F.cyl('darkSteel', 0.11, 0.13, 0.34, 20, -0.16, 0.31, 0); }); pipe(F, 'copper', [[4.34, 0.48, -1.95], [4.34, 0.7, -1.95], [4.75, 0.7, -1.95], [4.75, 0.06, -1.95], [4.75, 0.06, -1.33]], 0.016, { bend: 0.06 });
    // RIGHT, nearer the door: the racks of sealed tins and carboys.
    along(L, 1, () => { panel(L, { board: M.white, iron: M.darkSteel }, 3.0, 6.6, 2.3); for (const y of [0.55, 1.05, 1.52, 1.95]) L.shelf(3.1, 6.5, y, 0, 0.34); const r = rng(81);
      for (const [y, n] of [[0.55, 9], [1.05, 10]]) for (let i = 0; i < n; i++) L.at(3.32 + i * 2.98 / (n - 1), y, 0.18, { ry: r() * 6 }, () => { const q = 0.085 + r() * 0.03, t = 0.2 + r() * 0.12; L.lathe(r() < 0.5 ? M.galv : M.drum, [[0, 0], [q, 0], [q, 0.008], [q * 0.97, 0.014], [q * 0.97, t - 0.02], [q, t - 0.014], [q, t], [q * 0.82, t], [q * 0.82, t - 0.008], [q * 0.3, t - 0.008], [q * 0.3, t + 0.012], [0, t + 0.012]], 0, 0, 0, { n: 24 }); L.label(q * 0.972, t * 0.5, t * 0.42, { wide: 1.5 }); });
      for (const [y, n, pick] of [[1.52, 15, i => ({ h: 0.2 + (i * 7 % 4) * 0.02, kind: ['amber', 'amber', 'clear'][i % 3], powder: true, of: [lab.white, lab.yellow, lab.white, lab.rust][i % 4], full: 0.4 + (i % 4) * 0.12, stop: i % 3 ? 'glass' : 'cap' })], [1.95, 14, i => ({ h: 0.17 + (i * 5 % 4) * 0.02, kind: ['amber', 'green', 'amber'][i % 3], of: [lab.water, lab.straw][i % 2], full: 0.45 + (i % 3) * 0.14 })]]) for (let i = 0; i < n; i++) L.at(3.28 + i * 3.04 / (n - 1), y, 0.17, { ry: ((i * 13) % 7 - 3) * 0.06 }, () => L.bottle(pick(i))); });
    // LEFT: the table of desiccators and ampoules, a torch to seal them with.
    along(L, -1, () => {
      table(h, -6.4, 1.9, { bays: 13, seed: 7 });
      // A desiccator: a heavy ground-rimmed bowl, drier under its pierced plate, the sample on it, a knobbed lid.
      const desiccator = (x, z, of) => L.at(x, TOP, z, () => { const r = 0.13; L.lathe(lab.glass, [[0.05, 0.004], [r * 0.72, 0.006], [r * 0.74, 0.07], [r * 0.98, 0.1], [r, 0.2], [r * 1.14, 0.204], [r * 1.14, 0.216]], 0, 0, 0, { n: 36, r: 0.006 }); L.lathe(lab.blueSalt, [[0, 0.01], [r * 0.69, 0.01], [r * 0.7, 0.055], [0, 0.062]], 0, 0, 0, { n: 24 }); L.lathe(lab.china, [[0, 0.098], [r * 0.93, 0.098], [r * 0.93, 0.106], [0, 0.106]], 0, 0, 0, { n: 30 }); L.at(0, 0.106, 0, () => L.basin(0.05, { of, level: 0.65 })); L.lathe(lab.glass, [[r * 1.14, 0.217], [r * 1.14, 0.228], [r * 0.9, 0.262], [r * 0.3, 0.296], [0.018, 0.3], [0.014, 0.318], [0.024, 0.33], [0.02, 0.345], [0, 0.348]], 0, 0, 0, { n: 36, r: 0.006 }); });
      desiccator(0.9, 0.3, lab.white); desiccator(0.5, 0.34, lab.yellow); desiccator(-3.1, 0.3, lab.white);
      // Ampoules drawn shut, lying in a tray of sand and standing in a block.
      const ampoule = (x, y, z, of, rot, lv) => L.at(x, y, z, { rot }, () => { L.lathe(lab.glass, [[0, 0], [0.008, 0.001], [0.011, 0.008], [0.011, 0.075], [0.0045, 0.092], [0.004, 0.105], [0.0008, 0.118]], 0, 0, 0, { n: 14 }); L.lathe(of, [[0, 0.002], [0.0085, 0.004], [0.0095, 0.01], [0.0095, lv], [0, lv + 0.002]], 0, 0, 0, { n: 12 }); });
      L.at(-0.5, TOP, 0.33, () => { L.board(0.5, 0.05, 0.26, 0, 0.025, 0); L.slab(lab.bisque, 0.46, 0.012, 0.22, 0, 0.051, 0, 0.002); for (let i = 0; i < 9; i++) ampoule(-0.2 + i * 0.05, 0.068, 0.085 - (i % 2) * 0.012, [lab.white, lab.yellow][i % 3 ? 0 : 1], [-H, 0, (i % 3 - 1) * 0.06], 0.05); });
      L.at(-1.2, TOP, 0.28, () => { L.board(0.4, 0.06, 0.12, 0, 0.03, 0); for (let i = 0; i < 7; i++) for (const z of [-0.028, 0.03]) ampoule(-0.165 + i * 0.055, 0.03, z, [lab.white, lab.white, lab.yellow, lab.straw][(i + (z > 0 ? 1 : 0)) % 4], [0, 0, 0], 0.045); });
      L.at(-1.72, TOP, 0.32, () => { L.bunsen({ h: 0.15, hose: [[-0.1, 0.03, 0.02], [-0.2, 0.01, 0.0], [-0.3, 0.02, -0.16], [-0.34, 0.09, -0.24]] }); }); L.at(-2.06, TOP, 0.1, () => L.gasTap({ metal: lab.nickel })); L.at(-1.5, TOP, 0.5, { ry: 0.6 }, () => L.tongs());
      L.at(-2.5, TOP, 0.33, () => L.balance()); L.at(-3.5, TOP, 0.44, { ry: 0.2 }, () => L.notebook()); L.at(-3.9, TOP, 0.4, { ry: -0.2 }, () => L.papers(3));
      for (const [x, z, s] of [[-4.3, 0.24, 0.16], [-4.5, 0.34, 0.12], [-4.72, 0.22, 0.19]]) L.at(x, TOP, z, { ry: x * 3 }, () => L.open('beaker', s, {})); L.at(-5.1, TOP, 0.26, () => L.mortar(0.07, lab.white)); L.at(-5.5, TOP, 0.28, { ry: 0.1 }, () => L.tubeRack(8, [{ of: lab.white, powder: true, level: 0.3 }, null, { of: lab.yellow, powder: true, level: 0.25 }, { of: lab.white, powder: true, level: 0.4 }, null, { of: lab.water, level: 0.5 }, null, null]));
      bottles(L, -6.2, 1.7, 1.54, 23, i => ({ h: [0.2, 0.23, 0.17, 0.21, 0.19][(i * 7) % 5], powder: i % 3 !== 2, kind: ['clear', 'amber', 'clear', 'amber'][i % 4], of: [lab.white, lab.yellow, lab.white, lab.rust, lab.white][(i * 7) % 5], full: 0.35 + (i % 4) * 0.14 }));
      bottles(L, -6.2, 1.7, 1.93, 19, i => ({ h: [0.19, 0.22, 0.24, 0.17][(i * 3) % 4], kind: ['amber', 'green', 'amber', 'clear'][i % 4], of: [lab.straw, lab.water, lab.deep][i % 3], full: 0.4 + (i % 5) * 0.1 }));
    });
    // BACK: two steel cupboards, locked, and a fire bucket of sand.
    cabinet(F, 'yellowClean', -1.9, 0, BACK + 0.28, 1.0, 1.75, 0.5, { vents: false }); cabinet(F, 'plate', 1.75, 0, BACK + 0.28, 1.1, 1.95, 0.5, { glass: true });
    for (const x of [-3.0, -3.35]) { shell(F, 'red', [[0, 0.02], [0.11, 0.02], [0.15, 0.27], [0.16, 0.28], [0.14, 0.27], [0.11, 0.06]], x, 0, BACK + 0.3, 24); F.heap('scoria', 0.13, 0.13, 0.05, x, 0.22, BACK + 0.3, { rings: 4, seg: 14 }); F.ring('bare', 0.13, 0.005, x, 0.3, BACK + 0.3, 0.3, 0, 22, 5); }
    piece(F, 'stool', -3.75, 0, 0.6, 0.4); piece(F, 'extinguisher', 5.0, 0, 7.0, -H);
  }, [{ lx: 4.5, lz: 0.95, hw: 0.5, hd: 1.55 }, { lx: 4.75, lz: -0.95, hw: 0.25, hd: 0.45 }, { lx: 4.5, lz: -1.95, hw: 0.4, hd: 0.35 }, { lx: 4.85, lz: 4.8, hw: 0.3, hd: 1.85 }, { lx: -4.7, lz: 2.25, hw: 0.42, hd: 4.25 }, { lx: -1.9, lz: BACK + 0.28, hw: 0.55, hd: 0.3 }, { lx: 1.75, lz: BACK + 0.28, hw: 0.6, hd: 0.3 }, { lx: -3.17, lz: BACK + 0.3, hw: 0.35, hd: 0.2 }, { lx: -3.75, lz: 0.6, r: 0.25 }, { lx: 5.0, lz: 7.0, r: 0.2 }]);
}

/* ================================================================== 11. the gas bay */

export function buildGasBay(w) {
  return laboratory(w, { name: 'gas-bay', plate: 'LB-11', kind: 'rig', skin: 'ledge', seed: 411, tag: 'GB-11' }, h => {
    const { F, L, M, lab } = h;
    // RIGHT: two banks of cylinders in their chained rack, each bank on its own copper header; the headers climb and run back to one union on the table's gas panel.
    const X = 4.72; F.box('concrete', 0.66, 0.06, 4.1, X, 0.03, 4.5); for (const y of [0.62, 1.05]) { F.box('darkSteel', 0.05, 0.09, 4.1, X + 0.25, y, 4.5); } for (let i = 0; i <= 8; i++) F.box('darkSteel', 0.2, 0.05, 0.04, X + 0.14, 1.05, 2.5 + i * 0.5); for (const z of [2.5, 4.5, 6.5]) F.box('darkSteel', 0.06, 1.3, 0.06, X + 0.28, 0.7, z);
    for (let i = 0; i < 8; i++) { const z = 2.75 + i * 0.5, left = i < 4; L.at(X, 0.06, z, { ry: -H }, () => L.gasCylinder(left ? M.green : M.yellowClean, { h: 1.4, r: 0.115, cap: i === 3 || i === 7, reg: i === 0 || i === 4, band: left ? M.white : M.darkSteel })); for (let k = 0; k < 7; k++) F.ring('bare', 0.018, 0.0045, X - 0.13 + (k % 2) * 0.006, 1.05 - Math.sin(k / 6 * PI) * 0.03, z - 0.21 + k * 0.07, k % 2 ? H : 0, H, 10, 5); }
    for (const [z0, z1, y] of [[2.75, 3.75, 2.02], [4.75, 5.75, 2.16]]) { pipe(F, 'copper', [[X + 0.2, y, z1 + 0.2], [X + 0.2, y, 2.3], [X + 0.2, y, 0.75], [X + 0.05, y, 0.75], [X + 0.05, y - 0.4, 0.75]], 0.014, { bend: 0.05 }); for (const z of [z0, z0 + 0.5, z0 + 1].slice(0, 3)) { L.bent(lab.nickel, [[X - 0.045, 1.5, z], [X - 0.11, 1.58, z], [X - 0.05, 1.8, z + 0.05], [X + 0.12, 1.92, z + 0.02], [X + 0.19, y - 0.02, z]], 0.006, 8, 24); } valve(F, [X + 0.2, y, 1.9], [0, 0, 1], 0.018, { up: [-1, 0, 0], key: 'brass', wheel: y < 2.1 ? 'green' : 'yellow' }); dial(F, X + 0.17, y + 0.14, 2.3, 0.05, y < 2.1 ? 0.3 : -0.2); }
    // The gas panel: two lines down to a cross, one union weeping, the white solid grown over it and fallen on the tile below.
    along(L, 1, () => {
      table(h, -1.9, 1.9, { bays: 6, seed: 11 });
      L.slab(M.plate, 1.5, 0.62, 0.02, 0.5, 1.62, 0.02, 0.004); for (const a of [-1, 1]) for (const b of [-1, 1]) L.screw(lab.nickel, 0.01, 0.5 + a * 0.7, 1.62 + b * 0.27, 0.032);
      const y = 1.5, z = 0.075; L.rod(M.copper, [-0.15, y, z], [1.15, y, z], 0.0095, 12); for (const [x, m] of [[0.1, M.green], [0.9, M.yellow]]) { L.rod(M.copper, [x, y, z], [x, 1.9, z], 0.0095, 12); L.lathe(M.brass, [[0.011, -0.03], [0.02, -0.028], [0.02, 0.028], [0.011, 0.03]], x, 1.72, z, { n: 6 }); L.rod(M.brass, [x, 1.72, z], [x, 1.72, z + 0.05], 0.007, 8); L.slab(m, 0.075, 0.014, 0.012, x, 1.72, z + 0.054, 0.003); }
      for (const x of [0.28, 0.5, 0.72]) L.lathe(M.brass, [[0.011, -0.024], [0.019, -0.022], [0.019, 0.022], [0.011, 0.024]], x, y, z, { n: 6, rot: [0, 0, H] }); L.rod(M.copper, [0.5, y, z], [0.5, 1.2, z], 0.0095, 12);
      // Seen under a lens it is fine needles; from here a rind, thickest at the nut, and a drift of it on the tiles and the stone.
      druse(L, lab.white, 'prism', 0.03, 0.026, 46, 0.5, y + 0.008, z + 0.012, 31); druse(L, lab.white, 'prism', 0.022, 0.02, 26, 0.47, y - 0.03, z + 0.008, 77); L.at(0.5, TOP + 0.001, 0.14, () => L.spill(lab.white, 0.11, 4, { drops: 12 })); druse(L, lab.white, 'prism', 0.05, 0.012, 30, 0.5, TOP + 0.002, 0.14, 55);
      for (let i = 0; i < 3; i++) L.at(-1.5 + i * 0.3, TOP, 0.26, () => { L.open('conical', 0.22, { of: [lab.water, lab.straw, lab.water][i], level: 0.34, marks: false }); L.lathe(lab.gum, [[0.018, 0.208], [0.021, 0.236], [0, 0.236]], 0, 0, 0, { n: 14 }); L.rod(lab.glass, [-0.007, 0.03, 0], [-0.007, 0.29, 0], 0.0035, 8); L.bent(lab.glass, [[0.008, 0.2, 0], [0.008, 0.28, 0], [0.03, 0.305, 0], [0.15, 0.305, 0], [0.28, 0.305, 0], [0.293, 0.285, 0]], 0.0035, 8); });
      L.at(1.25, TOP, 0.36, { ry: -0.1 }, () => L.notebook()); L.at(1.66, TOP, 0.24, () => L.washBottle(0.24)); L.at(-0.42, TOP, 0.44, { ry: 0.3 }, () => L.basin(0.06, { of: lab.white, level: 0.5 })); L.at(-0.2, TOP, 0.42, { ry: 0.5 }, () => L.slab(lab.nickel, 0.16, 0.003, 0.016, 0, 0.003, 0, 0.001));
    });
    // LEFT: the vacuum line: two glass mains along a frame of rods, a stopcock every hand's breadth, flasks hung from them, a pump and its cold trap under.
    along(L, -1, () => {
      table(h, -5.6, 0.6, { bays: 10, seed: 13, top: 2.4 });
      for (const x of [-5.0, -3.6, -2.2, -0.8]) { L.at(x, TOP, 0.2, () => { L.lathe(M.darkSteel, [[0, 0], [0.05, 0], [0.05, 0.01], [0.014, 0.02]], 0, 0, 0, { n: 18 }); L.rod(lab.nickel, [0, 0, 0], [0, 1.05, 0], 0.0065, 10); }); for (const y of [1.5, 1.66]) { L.slab(M.darkSteel, 0.026, 0.03, 0.03, x, y, 0.21, 0.004); L.rod(M.darkSteel, [x, y, 0.21], [x, y, 0.255], 0.005, 8); } }
      L.rod(lab.nickel, [-5.1, 1.9, 0.2], [-0.7, 1.9, 0.2], 0.0065, 10);
      for (const y of [1.5, 1.66]) { L.rod(lab.glass, [-5.2, y, 0.275], [-0.6, y, 0.275], 0.015, 16); for (const x of [-5.2, -0.6]) L.ball(lab.glass, 0.015, x, y, 0.275); }
      for (let i = 0; i < 6; i++) { const x = -4.75 + i * 0.74; for (const [y, d] of [[1.5, 0], [1.66, 0.07]]) { L.rod(lab.glass, [x + d, y - 0.01, 0.285], [x + d, y - 0.01, 0.335], 0.006, 10); L.at(x + d, y - 0.01, 0.35, { rot: [0, H, 0] }, () => tap(L, lab, 0, 0, 0, 0.006)); } L.bent(lab.gum, [[x, 1.48, 0.37], [x - 0.01, 1.4, 0.4], [x + 0.02, 1.3, 0.38], [x + 0.03, 1.22, 0.36]], 0.0075, 8); const q = [0.055, 0.045, 0.06, 0.05, 0.055, 0.045][i], fy = 1.13 - q * 1.6; L.at(x + 0.03, fy, 0.355, () => { const g = [[0, -q], [q * 0.5, -q * 0.87], [q * 0.87, -q * 0.5], [q, 0], [q * 0.87, q * 0.5], [q * 0.45, q * 0.9], [0.012, q * 1.15], [0.012, q * 1.9], [0.015, q * 1.95]]; L.lathe(lab.glass, g, 0, 0, 0, { n: 26 }); if (i !== 3) L.fill([lab.white, lab.straw, lab.water, lab.white, lab.pale, lab.white][i], g.slice(0, 6), -q * 0.25, { inset: 0.002 }); L.lathe(lab.gum, [[0.0125, q * 1.9], [0.016, q * 1.95], [0.014, q * 2.25], [0, q * 2.25]], 0, 0, 0, { n: 12 }); }); L.slab(M.darkSteel, 0.02, 0.02, 0.15, x + 0.03, fy + q * 1.6, 0.28, 0.003); L.ring(M.darkSteel, 0.0145, 0.003, x + 0.03, fy + q * 1.6, 0.355, [H, 0, 0], TAU, 16); L.rod(lab.nickel, [x + 0.03, TOP, 0.2], [x + 0.03, 1.9, 0.2], 0.005, 8); }
      // The cold trap in its silvered flask at the end of the line.
      L.at(-0.28, TOP, 0.3, () => { L.lathe(lab.nickel, [[0, 0.01], [0.065, 0.01], [0.072, 0.03], [0.072, 0.3], [0.064, 0.3], [0.064, 0.05]], 0, 0, 0, { n: 28 }); L.lathe(lab.glass, [[0, 0.06], [0.024, 0.066], [0.03, 0.09], [0.03, 0.42], [0, 0.425]], 0, 0, 0, { n: 20 }); L.bent(lab.glass, [[0, 0.42, 0], [0, 0.54, 0], [-0.06, 0.57, -0.02], [-0.3, 0.57, -0.025]], 0.007, 10); });
      for (const [x, s, of] of [[0.1, 0.19, lab.water], [0.34, 0.15, null]]) L.at(x, TOP, 0.28, () => L.open('beaker', s, { of, level: 0.5 })); L.at(-5.35, TOP, 0.42, { ry: 0.2 }, () => L.papers(3));
    });
    F.at(-4.55, 0, 6.5, H, () => { F.box('concrete', 0.9, 0.12, 0.55, 0, 0.06, 0); motor(F, 0.2, 0.36, 0, 0.15, 0.44, 'motorGreen'); F.box('darkSteel', 0.34, 0.36, 0.34, -0.22, 0.3, 0); F.cyl('bare', 0.05, 0.05, 0.16, 16, -0.22, 0.54, 0); }); L.bent(M.rubber, [[-4.55, 0.62, 6.72], [-4.7, 1.0, 6.7], [-4.85, 1.45, 6.2], [-4.75, 1.52, 5.6], [-4.71, 1.5, 5.25]], 0.022, 12, 30);
    // BACK: the hood, something warming in it.
    along(L, 0, () => L.at(-3.72, 0, 0, () => { hood(L, lab, { board: M.white, stone: M.sawn, duct: M.galv, iron: M.darkSteel, red: M.red }); L.at(-0.35, TOP, 0.34, () => { L.stand(0.6); L.clamp(0.36, 0.1, 0.018); L.at(0, 0.18, 0.1, () => L.open('conical', 0.2, { of: lab.straw, level: 0.3 })); }); L.at(-0.35, TOP, 0.44, () => { L.tripod(0.17); L.bunsen({ h: 0.13 }); }); L.at(0.35, TOP, 0.34, () => L.gasCylinder(M.red, { h: 0.46, r: 0.05, reg: true })); }));
    cabinet(F, 'yellowClean', 1.9, 0, BACK + 0.26, 1.0, 1.9, 0.46, { vents: false }); services(F, 5.1, -2.2, 1.0, 3.5);
    piece(F, 'stool', -3.7, 0, 1.4, 1.1); piece(F, 'extinguisher', 3.1, 0, BACK + 0.35, 0);
  }, [{ lx: 4.8, lz: 4.5, hw: 0.42, hd: 2.1 }, { lx: 4.7, lz: 0, hw: 0.42, hd: 2.0 }, { lx: -4.7, lz: 2.5, hw: 0.42, hd: 3.2 }, { lx: -4.55, lz: 6.5, hw: 0.35, hd: 0.55 }, { lx: -3.72, lz: BACK + 0.42, hw: 1.0, hd: 0.45 }, { lx: 1.9, lz: BACK + 0.26, hw: 0.55, hd: 0.3 }, { lx: 3.1, lz: BACK + 0.35, r: 0.2 }, { lx: -3.7, lz: 1.4, r: 0.25 }]);
}

/* ================================================================== 12. the filter room */

export function buildFilterRoom(w) {
  return laboratory(w, { name: 'filter-room', plate: 'LB-12', kind: 'rack', skin: 'deck', seed: 412, tag: 'FR-12' }, h => {
    const { F, L, M, lab } = h;
    // RIGHT: two filter vessels on skirts, the gas main in at their feet and out at their crowns; the nearer is open, its head swung back on a davit.
    const X = 4.45; for (const [z, open] of [[0.0, false], [1.9, true]]) {
      F.cyl('concrete', 0.56, 0.6, 0.12, 30, X, 0.06, z); for (let i = 0; i < 3; i++) { const [a, b] = out(i * TAU / 3 + 0.5, 0.36); hsec(F, 'darkSteel', [X + a, 0.12, z + b], [X + a, 0.72, z + b], 0.1, 0.1); F.box('steel', 0.2, 0.02, 0.2, X + a, 0.13, z + b); }
      shell(F, 'stainless', [[0, 0.42], [0.12, 0.44], [0.33, 0.55], [0.42, 0.7], [0.42, 1.95]], X, 0, z, 40); shell(F, 'bare', [[0.42, 1.89], [0.52, 1.89], [0.52, 1.95], [0.34, 1.95]], X, 0, z, 40); for (const y of [0.74, 1.3]) band(F, 'stainless', X, y, z, 0.42, 0.03, 0.006, 40);
      if (!open) { shell(F, 'bare', [[0.34, 1.96], [0.52, 1.96], [0.52, 2.02], [0.42, 2.03]], X, 0, z, 40); shell(F, 'stainless', [[0.42, 2.02], [0.4, 2.14], [0.28, 2.27], [0.1, 2.33], [0, 2.335]], X, 0, z, 40); }
      else { F.cyl('void', 0.335, 0.335, 0.012, 34, X, 1.94, z); for (let i = 0; i < 6; i++) { const [a, b] = out(i * TAU / 6, 0.2); shell(F, 'bare', [[0, 0], [0.05, 0], [0.05, 0.018], [0.024, 0.024], [0.024, 0.05], [0, 0.05]], X + a, 1.948, z + b, 16); } F.tube('darkSteel', [X + 0.48, 0.9, z + 0.52], [X + 0.48, 2.95, z + 0.52], 0.035, 12); F.tube('darkSteel', [X + 0.48, 2.93, z + 0.52], [X - 0.16, 2.93, z + 1.0], 0.03, 12); F.at(X - 0.16, 2.3, z + 1.0, 0, () => { shell(F, 'bare', [[0.34, 0], [0.52, 0], [0.52, 0.06], [0.42, 0.07]], 0, 0, 0, 36); shell(F, 'stainless', [[0.42, 0.06], [0.4, 0.18], [0.28, 0.31], [0.1, 0.37], [0, 0.375]], 0, 0, 0, 36); F.tube('bare', [0, 0.37, 0], [0, 0.63, 0], 0.012, 8); }); }
      for (let i = 0; i < 14; i++) { const [a, b] = out(i * TAU / 14, 0.475); if (!open) { F.cyl('bare', 0.014, 0.014, 0.2, 8, X + a, 1.955, z + b); for (const y of [1.87, 2.035]) F.cyl('bare', 0.024, 0.024, 0.024, 6, X + a, y, z + b); } else F.cyl('void', 0.016, 0.016, 0.004, 10, X + a, 1.951, z + b); }
      pipe(F, 'stainless', [[X, 0.44, z], [X, 0.28, z], [X + 0.3, 0.28, z], [X + 0.62, 0.28, z]], 0.05, { bend: 0.12 }); pipe(F, 'stainless', [[X + 0.36, 1.66, z], [X + 0.64, 1.66, z]], 0.05); valve(F, [X + 0.5, 1.66, z], [1, 0, 0], 0.05, { up: [0, 1, 0], wheel: 'red' }); dial(F, X - 0.455, 1.5, z, 0.075, open ? -0.75 : 0.25); 
    }
    for (const y of [0.28, 1.66]) { pipe(F, 'stainless', [[X + 0.62, y, 2.7], [X + 0.62, y, -1.9], [X + 0.62, 4.6, -1.9]].slice(0, y < 1 ? 2 : 3), 0.065, { bend: 0.2 }); for (const z of [-0.95, 0.95]) flange(F, [X + 0.62, y, z], [0, 0, 1], 0.065, { pair: true }); }
    // The candles out of the open one: sintered nickel, grey-black, laid in a cradle and standing in a washing trough.
    along(L, 1, () => { panel(L, { board: M.white, iron: M.darkSteel }, 3.5, 6.9, 2.2); for (const x of [3.7, 5.2, 6.7]) for (const z of [0.1, 0.62]) L.slab(M.darkSteel, 0.05, 0.86, 0.05, x, 0.43, z, 0.005); L.slab(M.stainless, 3.3, 0.04, 0.68, 5.2, 0.88, 0.37, 0.006); L.slab(M.stainless, 3.3, 0.12, 0.012, 5.2, 0.95, 0.035, 0.003); L.slab(M.darkSteel, 3.1, 0.03, 0.55, 5.2, 0.3, 0.37, 0.004);
      const candle = (x, y, z, rot, L1 = 1.0, s = 1) => L.at(x, y, z, { rot }, () => { L.lathe(s ? lab.black : lab.nickel, [[0, 0], [0.026, 0.002], [0.03, 0.01], [0.03, L1 - 0.05]], 0, 0, 0, { n: 20 }); L.lathe(lab.nickel, [[0.031, L1 - 0.055], [0.036, L1 - 0.05], [0.036, L1 - 0.02], [0.016, L1 - 0.015], [0.016, L1 + 0.04], [0, L1 + 0.04]], 0, 0, 0, { n: 20 }); });
      for (const x of [4.15, 4.85]) { L.board(0.05, 0.05, 0.5, x, 0.925, 0.36); } for (let i = 0; i < 5; i++) candle(3.98, 0.98, 0.16 + i * 0.1, [0, 0, -H], 0.95, i !== 2); tankOf(5.55, 0.9, 0.36);
      function tankOf(x, y, z) { L.at(x, y, z, () => { for (const s of [-1, 1]) { L.slab(M.stainless, 0.62, 0.26, 0.008, 0, 0.13, s * 0.2, 0.002); L.slab(M.stainless, 0.008, 0.26, 0.4, s * 0.31, 0.13, 0, 0.002); } L.slab(M.stainless, 0.62, 0.008, 0.4, 0, 0.004, 0, 0.002); L.slab(lab.straw, 0.6, 0.16, 0.38, 0, 0.09, 0, 0.001); }); for (let i = 0; i < 3; i++) candle(x - 0.18 + i * 0.18, y + 0.012, z + 0.06, [-0.18, 0, 0.05 * (i - 1)], 0.62, 1); }
      L.at(6.3, 0.9, 0.3, () => L.open('beaker', 0.2, { of: lab.green, level: 0.5 })); L.at(6.55, 0.9, 0.42, () => L.open('beaker', 0.16, { of: lab.green, level: 0.35 }));
      L.shelf(3.6, 6.8, 1.6, 0, 0.24); for (let i = 0; i < 11; i++) L.at(3.85 + i * 0.27, 1.6, 0.12, { ry: i }, () => L.bottle({ h: 0.19 + (i % 3) * 0.02, powder: i % 2 === 0, kind: i % 4 === 3 ? 'amber' : 'clear', of: [lab.green, lab.black, lab.green, lab.water][i % 4], full: 0.5 })); });
    // LEFT: the mirror tube. Gas from a small cylinder through a bubbler into a long glass tube; over the burners the tube has silvered with nickel.
    along(L, -1, () => {
      table(h, -6.2, 1.9, { bays: 13, seed: 17 }); const y = TOP + 0.36, z = 0.3;
      L.rod(lab.glass, [-3.4, y, z], [-0.9, y, z], 0.021, 22); for (const [x0, x1] of [[-2.62, -2.16], [-1.72, -1.36]]) { const g = new THREE.CylinderGeometry(0.0195, 0.0195, x1 - x0, 22, 6, true); g.rotateZ(H); L.add(lab.nickel, g, (x0 + x1) / 2, y, z); }
      for (const x of [-3.15, -2.0, -1.12]) L.at(x, TOP, z - 0.11, () => { L.stand(0.56); L.clamp(0.36, 0.11, 0.021); }); for (const x of [-2.39, -1.54]) L.at(x, TOP, z, () => L.bunsen({ h: 0.17, hose: [[-0.08, 0.03, 0.03], [-0.16, 0.012, 0.05], [-0.2, 0.012, -0.12], [-0.22, 0.05, -0.2]] }));
      for (const x of [-3.4, -0.9]) L.lathe(lab.gum, [[0.016, -0.014], [0.0225, 0.012], [0, 0.013]], x, y, z, { n: 14, rot: [0, 0, x < -2 ? H : -H] });
      L.at(-4.0, TOP, z, () => { L.open('conical', 0.24, { of: lab.water, level: 0.35, marks: false }); L.lathe(lab.gum, [[0.018, 0.228], [0.022, 0.256], [0, 0.256]], 0, 0, 0, { n: 14 }); }); L.bent(lab.glass, [[-3.99, TOP + 0.22, z], [-3.99, y - 0.05, z], [-3.95, y, z], [-3.6, y, z], [-3.4, y, z]], 0.004, 8); L.bent(lab.glass, [[-4.01, TOP + 0.05, z], [-4.01, y - 0.03, z], [-4.06, y + 0.01, z], [-4.3, y + 0.01, z], [-4.42, y - 0.04, z]], 0.004, 8); L.bent(lab.gum, [[-4.42, y - 0.04, z], [-4.5, y - 0.1, z], [-4.62, y + 0.05, z], [-4.72, TOP + 0.44, z]], 0.007, 8); L.at(-4.8, TOP, z, () => L.gasCylinder(M.red, { h: 0.5, r: 0.06, reg: true, band: M.white }));
      // Out at the other end to a jet where what is left burns.
      L.bent(lab.glass, [[-0.9, y, z], [-0.6, y, z], [-0.5, y + 0.03, z], [-0.48, y + 0.1, z], [-0.48, y + 0.18, z]], 0.004, 8); L.at(-0.48, TOP, z - 0.11, () => { L.stand(0.5); L.clamp(0.42, 0.11, 0.005); });
      L.at(0.2, TOP, 0.32, { s: 0.5 }, () => L.cased(0, 0, 0)); L.at(0.85, TOP, 0.36, { ry: 0.1 }, () => L.notebook()); L.at(1.35, TOP, 0.28, () => L.tubeRack(7, [{ of: lab.green, level: 0.5 }, { of: lab.green, level: 0.3 }, null, { of: lab.water, level: 0.5 }, null, { of: lab.green, level: 0.6 }, null])); L.at(-5.5, TOP, 0.34, { ry: -0.1 }, () => L.balance()); 
      bottles(L, -6.0, 1.7, 1.56, 22, i => ({ h: [0.2, 0.23, 0.17, 0.21, 0.19][(i * 7) % 5], powder: i % 4 === 1, kind: ['clear', 'clear', 'amber', 'green'][i % 4], of: [lab.green, lab.black, lab.water, lab.pale, lab.green][(i * 3) % 5], full: 0.35 + (i % 4) * 0.14 })); bottles(L, -6.0, 1.7, 1.95, 18, i => ({ h: [0.19, 0.22, 0.24, 0.17][(i * 3) % 4], kind: ['amber', 'green', 'clear', 'amber'][i % 4], of: [lab.straw, lab.water, lab.green][i % 3], full: 0.4 + (i % 5) * 0.1 }));
    });
    // BACK: the gas alarm's cabinet, two breathing sets on pegs, the extract duct across the roof with its grilles.
    cabinet(F, 'steel', 1.5, 0.75, BACK + 0.14, 0.8, 1.0, 0.26, { glass: true }); cabinet(F, 'plate', -1.9, 0, BACK + 0.28, 1.1, 1.95, 0.5); for (const x of [2.5, 3.0]) { F.box('darkSteel', 0.08, 0.08, 0.06, x, 1.85, BACK + 0.06); F.cyl('yellowClean', 0.085, 0.085, 0.5, 20, x, 1.36, BACK + 0.2); F.ball('yellowClean', 0.085, x, 1.61, BACK + 0.2, 0.6, 20); F.ball('yellowClean', 0.085, x, 1.11, BACK + 0.2, 0.6, 20); F.cyl('brass', 0.02, 0.02, 0.07, 10, x, 1.68, BACK + 0.2); for (const y of [1.2, 1.5]) band(F, 'darkSteel', x, y, BACK + 0.2, 0.085, 0.03, 0.006, 20); F.path('rubber', [[x + 0.02, 1.7, BACK + 0.2], [x + 0.13, 1.66, BACK + 0.24], [x + 0.15, 1.3, BACK + 0.26], [x + 0.06, 1.02, BACK + 0.28]], 0.012, 8); F.box('darkSteel', 0.24, 0.42, 0.03, x, 1.36, BACK + 0.1); }
    F.box('galv', 8.2, 0.34, 0.46, 0, 3.55, -1.9, 0, 0, 0, 0.008); for (let i = 0; i < 7; i++) F.box('darkSteel', 0.03, 0.4, 0.52, -3.9 + i * 1.3, 3.55, -1.9, 0, 0, 0, 0.004); for (const x of [-2.6, 0, 2.6]) for (let i = 0; i < 7; i++) F.box('void', 0.5, 0.014, 0.006, x + 0.6, 3.44 + i * 0.035, -1.667, 0, 0, 0, 0);
    piece(F, 'stool', -3.7, 0, 3.4, 0.2); piece(F, 'extinguisher', -3.0, 0, BACK + 0.3, 0);
  }, [{ lx: 4.55, lz: 0, hw: 0.7, hd: 0.62 }, { lx: 4.55, lz: 1.9, hw: 0.7, hd: 0.62 }, { lx: 5.05, lz: 0.9, hw: 0.2, hd: 2.9 }, { lx: 4.28, lz: 2.9, hw: 0.55, hd: 0.2 }, { lx: 4.6, lz: 5.2, hw: 0.42, hd: 1.75 }, { lx: -4.7, lz: 2.15, hw: 0.42, hd: 4.15 }, { lx: 1.5, lz: BACK + 0.14, hw: 0.45, hd: 0.2 }, { lx: -1.9, lz: BACK + 0.28, hw: 0.6, hd: 0.3 }, { lx: 2.75, lz: BACK + 0.2, hw: 0.45, hd: 0.2 }, { lx: -3.7, lz: 3.4, r: 0.25 }, { lx: -3.0, lz: BACK + 0.3, r: 0.2 }]);
}

/* ================================================================== 13. the assay room */

export function buildAssayRoom(w) {
  return laboratory(w, { name: 'assay-room', plate: 'LB-13', kind: 'assay', skin: 'shelf', seed: 413, tag: 'AR-13' }, h => {
    const { F, L, M, lab } = h, r = rng(133), METALS = ['copper', 'brass', 'steel', 'bare', 'galv', 'stainless', 'rusted'];
    // RIGHT: the cantilever rack, five tiers of bar lying along the wall: round, square, hexagon, flat, each tier a metal, ends sawn and some painted.
    const X = 4.6; for (const z of [0.2, 2.2, 4.2, 6.2]) { hsec(F, 'darkSteel', [X + 0.42, 0.02, z], [X + 0.42, 2.75, z], 0.16, 0.14); F.box('steel', 0.95, 0.06, 0.16, X + 0.02, 0.05, z); for (let t = 0; t < 5; t++) { const y = 0.34 + t * 0.48; F.prism('darkSteel', [[0, 0], [0.74, 0.03], [0.74, 0.07], [0, 0.1]], 0.05, g => { g.rotateY(PI); g.translate(X + 0.36, y - 0.1, z + 0.025); }); F.box('darkSteel', 0.02, 0.07, 0.05, X - 0.37, y + 0.02, z); } }
    for (let t = 0; t < 5; t++) { const y = 0.34 + t * 0.48; for (let row = 0; row < 2; row++) { let x = X + 0.28 - row * 0.02; let i = 0; while (x > X - 0.3) { const q = 0.016 + r() * 0.024, key = METALS[(t * 2 + (i >> 2) + row) % 7], l = 5.2 + r() * 1.3, zc = 3.2 + (r() - 0.5) * 0.7, yy = y + q + row * 0.078 + 0.004; x -= q; const shape = (t + i) % 4; if (shape === 1) F.box(key, q * 1.9, q * 1.9, l, x, yy, zc, 0, 0, 0, 0.002); else if (shape === 2) F.cyl(key, q, q, l, 6, x, yy, zc, H); else F.tube(key, [x, yy, zc - l / 2], [x, yy, zc + l / 2], q, 16); if (i % 3 === 0) F.tube(['red', 'yellow', 'green', 'blue'][(t + i) % 4], [x, yy, zc + l / 2 - 0.09], [x, yy, zc + l / 2 + 0.002], q * (shape === 1 ? 1.36 : 1.03), 16); x -= q + 0.006; i++; } } }
    // The power hacksaw at the rack's end: bed, vice with a bar in it, the bow on its crank, chips under.
    F.at(4.35, 0, -1.35, 0, () => { F.box('green', 1.05, 0.5, 0.5, 0, 0.3, 0, 0, 0, 0, 0.02); F.box('darkSteel', 1.15, 0.05, 0.58, 0, 0.03, 0); F.box('bare', 1.15, 0.05, 0.42, 0, 0.58, 0); for (const s of [-1, 1]) F.box('green', 0.13, 0.13, 0.3, -0.12 + s * 0.12, 0.665, 0, 0, 0, 0, 0.01); F.tube('copper', [-0.12, 0.66, -0.42], [-0.12, 0.66, 0.52], 0.045, 20); F.turned(0.05, 0.86, 0.06, 0, 0, 0.1, () => { F.box('green', 0.95, 0.07, 0.05, 0, 0.16, 0, 0, 0, 0, 0.008); for (const s of [-1, 1]) F.box('green', 0.06, 0.24, 0.045, s * 0.44, 0.05, 0, 0, 0, 0, 0.008); F.box('bare', 0.84, 0.035, 0.004, 0, -0.06, 0, 0, 0, 0, 0); }); motor(F, 0.35, 0.78, -0.17, 0.1, 0.26, 'motorGreen'); F.cyl('darkSteel', 0.15, 0.15, 0.04, 28, 0.42, 0.9, -0.28, H); });
    F.heap('bare', 0.24, 0.2, 0.04, 4.2, 0.02, -0.98, { rings: 5, seg: 18, lump: 0.4 });
    // LEFT: the weighing table: two balances, weights, cylinders with bars standing in water, calipers, offcuts in rows; ingots and sawn cubes on the shelves.
    along(L, -1, () => {
      table(h, -5.9, 1.9, { bays: 12, seed: 19 });
      for (const x of [0.95, -2.4]) { L.at(x, TOP, 0.34, () => L.balance()); L.at(x - 0.5, TOP, 0.47, { ry: -0.2 }, () => L.weights([1])); }
      for (const [x, m, lv] of [[-0.25, M.copper, 0.55], [-0.45, M.bare, 0.62], [-0.65, M.brass, 0.5], [-3.5, M.galv, 0.58]]) L.at(x, TOP, 0.26 + (x * 7 % 0.1), () => { L.cylinder(0.34, { of: lab.water, level: lv }); L.rod(m, [0.002, 0.03, 0], [0.008, 0.15, 0], 0.011, 14); });
      const bar = (x, z, m, q, l, ry) => L.at(x, TOP + q, z, { ry }, () => L.rod(m, [-l / 2, 0, 0], [l / 2, 0, 0], q, 20)); [[M.copper, 0.02], [M.brass, 0.016], [M.bare, 0.022], [M.galv, 0.018], [M.stainless, 0.02]].forEach(([m, q], i) => { bar(-1.1, 0.2 + i * 0.075, m, q, 0.24, 0.04 * (i - 2)); L.at(-1.34, TOP, 0.2 + i * 0.075, () => L.slab(lab.sheet, 0.07, 0.001, 0.045, 0, 0.001, 0, 0)); });
      L.at(-1.6, TOP, 0.42, { ry: 0.5 }, () => { L.slab(lab.nickel, 0.24, 0.004, 0.017, 0, 0.004, 0, 0.001); L.slab(lab.nickel, 0.012, 0.004, 0.07, -0.11, 0.004, 0.03, 0.001); L.slab(lab.nickel, 0.05, 0.007, 0.03, -0.02, 0.006, 0, 0.001); L.slab(lab.nickel, 0.012, 0.004, 0.07, -0.05, 0.005, 0.03, 0.001); });
      L.at(-3.95, TOP, 0.4, { ry: 0.12 }, () => L.notebook()); L.at(-4.4, TOP, 0.42, { ry: -0.25 }, () => L.papers(3)); L.at(-4.85, TOP, 0.3, () => L.crucible(0.07, { of: M.copper, level: 0.5 })); L.at(-5.05, TOP, 0.36, () => L.crucible(0.06, { lid: true })); L.at(-5.45, TOP, 0.34, { ry: 0.3 }, () => L.tongs()); L.at(1.6, TOP, 0.3, () => L.washBottle(0.24));
      // Ingots: cast blocks with sloping sides, a stamp in each; cubes sawn 5 cm on a side.
      const ingot = (m, x, y) => L.at(x, y, 0.12, { ry: (x * 31 % 1) * 0.16 }, () => { const g = new THREE.CylinderGeometry(0.066, 0.088, 0.058, 4, 1); g.rotateY(PI / 4); g.scale(1.7, 1, 0.78); const q = indexed(g.toNonIndexed()); q.computeVertexNormals(); L.add(m, q, 0, 0.029, 0); L.slab(lab.ink, 0.06, 0.0006, 0.016, 0, 0.0585, 0, 0); });
      L.shelf(-5.7, 1.7, 1.54, 0, 0.23); L.shelf(-5.7, 1.7, 1.92, 0, 0.23); const seven = [M.copper, M.brass, M.bare, M.galv, M.stainless, M.steel, M.rusted]; for (let i = 0; i < 17; i++) { const x = -5.45 + i * 0.43; ingot(seven[(i * 3) % 7], x, 1.54); if (i % 3 === 0) ingot(seven[(i * 3) % 7], x + 0.01, 1.598); }
      for (let i = 0; i < 24; i++) { const x = -5.5 + i * 0.3, m = seven[(i * 5) % 7]; if (i % 4 === 3) L.at(x, 1.92, 0.11, () => L.bottle({ h: 0.17, powder: true, of: [lab.black, lab.rust, lab.white][i % 3], full: 0.5 })); else { L.slab(m, 0.09, 0.09, 0.09, x, 1.965, 0.11, 0.003); if (i % 4 === 1) L.slab(m, 0.06, 0.06, 0.06, x + 0.004, 2.04, 0.11, 0.003); } }
    });
    // BACK: a small melting furnace on its stand, its door ajar on the firebrick; a cupboard of stamps.
    F.at(3.2, 0, BACK + 0.42, 0, () => { legs(F, 'darkSteel', 0, 0, 0.9, 0.7, 0.72, 0.06); F.box('plate', 0.94, 0.78, 0.74, 0, 1.11, 0, 0, 0, 0, 0.02); F.box('concrete', 0.5, 0.42, 0.02, 0, 1.14, 0.372); F.box('void', 0.34, 0.26, 0.012, 0, 1.14, 0.384); F.turned(-0.27, 1.14, 0.4, 0, -1.9, 0, () => { F.box('darkSteel', 0.5, 0.42, 0.05, 0.26, 0, 0); F.box('concrete', 0.38, 0.3, 0.05, 0.26, 0, -0.045); F.tube('stainless', [0.47, 0.1, 0.05], [0.47, -0.1, 0.05], 0.011, 8); }); dial(F, 0.34, 1.4, 0.38, 0.055, -0.5); shell(F, 'galv', [[0.11, 1.5], [0.11, 4.42]], 0, 0, -0.1, 24); for (const y of [1.55, 2.5, 3.4]) band(F, 'darkSteel', 0, y, -0.1, 0.11, 0.04, 0.01, 24); });
    cabinet(F, 'steel', -1.8, 0, BACK + 0.28, 1.1, 1.95, 0.5, { glass: true, vents: false }); services(F, -5.16, 6.2, 7.2, 3.2); piece(F, 'stool', -3.7, 0, 1.6, 0.9); piece(F, 'chest', -3.35, 0, BACK + 0.45, 0);
  }, [{ lx: 4.72, lz: 3.2, hw: 0.5, hd: 3.45 }, { lx: 4.35, lz: -1.35, hw: 0.62, hd: 0.55 }, { lx: -4.7, lz: 2.0, hw: 0.42, hd: 4.0 }, { lx: 3.2, lz: BACK + 0.42, hw: 0.5, hd: 0.45 }, { lx: 2.7, lz: BACK + 0.95, r: 0.2 }, { lx: -1.8, lz: BACK + 0.28, hw: 0.6, hd: 0.3 }, { lx: -3.7, lz: 1.6, r: 0.25 }, { lx: -3.35, lz: BACK + 0.45, r: 0.45 }]);
}

/* ================================================================== 14. the crystal room */

export function buildCrystalRoom(w) {
  w.lamps.push({ material: w.M.lightPlate });
  return laboratory(w, { name: 'crystal-room', plate: 'LB-14', kind: 'pair', skin: 'desk', seed: 414, tag: 'CR-14' }, h => {
    const { F, L, M, lab } = h;
    // RIGHT: the diffractometer: a steel base, the enclosure's posts and lead glass, in it the tube in its housing, the circles with the crystal at their middle, the counter on its arm.
    const X = 4.42, Z = 1.6; F.at(X, 0, Z, -H, () => {
      F.box('darkSteel', 2.3, 0.08, 1.0, 0, 0.04, 0); F.box('plate', 2.36, 0.74, 1.04, 0, 0.45, 0, 0, 0, 0, 0.02); for (const s of [-1, 0, 1]) { F.box('plate', 0.7, 0.6, 0.02, s * 0.76, 0.45, 0.53, 0, 0, 0, 0.006); F.tube('stainless', [s * 0.76 - 0.1, 0.68, 0.56], [s * 0.76 + 0.1, 0.68, 0.56], 0.009, 8); } F.box('bare', 2.4, 0.05, 1.08, 0, 0.845, 0, 0, 0, 0, 0.006);
      for (const a of [-1.15, 1.15]) for (const b of [-0.48, 0.48]) F.box('darkSteel', 0.06, 1.16, 0.06, a, 1.45, b); F.box('darkSteel', 0.05, 1.16, 0.05, 0, 1.45, 0.48); for (const b of [-0.48, 0.48]) F.box('darkSteel', 2.36, 0.06, 0.06, 0, 2.03, b); for (const a of [-1.15, 1.15]) F.box('darkSteel', 0.06, 0.06, 1.0, a, 2.03, 0); F.box('plate', 2.3, 1.1, 0.02, 0, 1.45, -0.48); F.box('plate', 2.36, 0.03, 1.02, 0, 2.07, 0); F.tube('stainless', [0.1, 1.3, 0.52], [0.1, 1.55, 0.52], 0.01, 8); F.tube('stainless', [-0.1, 1.3, 0.52], [-0.1, 1.55, 0.52], 0.01, 8);
      // The circles: a toothed ring standing on a turntable, a second carried round it; the goniometer head, a fibre, one small crystal.
      shell(F, 'darkSteel', [[0, 0.87], [0.3, 0.87], [0.3, 0.92], [0.24, 0.94], [0.24, 0.97], [0, 0.97]], 0.1, 0, 0, 44); for (let i = 0; i < 72; i++) { const [a, b] = out(i * TAU / 72, 0.29); F.box('paper', 0.003, 0.001, i % 6 ? 0.012 : 0.022, 0.1 + a, 0.9215, b, 0, i * TAU / 72, 0, 0); }
      F.turned(0.1, 1.27, 0, H, 0, 0, () => shell(F, 'bare', [[0.2, -0.025], [0.27, -0.025], [0.27, 0.025], [0.2, 0.025], [0.2, -0.025]], 0, 0, 0, 60)); F.box('darkSteel', 0.14, 0.08, 0.1, 0.1, 0.99, 0); F.tube('bare', [0.1, 1.05, 0], [0.1, 1.16, 0], 0.022, 16); F.cyl('brass', 0.03, 0.03, 0.03, 18, 0.1, 1.17, 0); F.box('brass', 0.05, 0.02, 0.03, 0.1, 1.195, 0); F.box('brass', 0.03, 0.02, 0.05, 0.1, 1.215, 0); F.tube('bare', [0.1, 1.22, 0], [0.1, 1.262, 0], 0.0022, 6);
      // The tube: its tower, the window with its shutter, water in and out, the cable up to the generator.
      F.box('plate', 0.3, 0.5, 0.3, -0.78, 1.12, 0, 0, 0, 0, 0.02); F.cyl('stainless', 0.09, 0.09, 0.34, 26, -0.78, 1.54, 0); F.cyl('darkSteel', 0.11, 0.11, 0.05, 26, -0.78, 1.38, 0); F.tube('bare', [-0.63, 1.27, 0], [-0.22, 1.27, 0], 0.017, 14); F.tube('brass', [-0.63, 1.27, 0], [-0.56, 1.27, 0], 0.035, 18); F.box('yellowClean', 0.1, 0.1, 0.004, -0.78, 1.15, 0.153); for (const s of [-0.05, 0.05]) F.path('rubber', [[-0.78 + s, 1.7, 0], [-0.78 + s, 1.82, -0.06], [-0.78 + s * 2, 1.86, -0.3], [-0.78 + s * 2, 1.6, -0.44]], 0.011, 8);
      F.turned(0.1, 0.96, 0, 0, -0.62, 0, () => { F.box('darkSteel', 0.74, 0.05, 0.1, 0.5, 0.03, 0); F.box('darkSteel', 0.09, 0.3, 0.09, 0.78, 0.17, 0); F.box('plate', 0.22, 0.2, 0.2, 0.82, 0.31, 0, 0, 0, 0, 0.012); F.tube('bare', [0.5, 0.31, 0], [0.72, 0.31, 0], 0.026, 16); });
    });
    L.at(X, 0, Z, { ry: -H }, () => { for (const [a, b] of [[-0.575, 1.08], [0.575, 1.08]]) L.slab(lab.glass, b, 1.08, 0.012, a, 1.45, 0.48, 0.001); for (const s of [-1, 1]) L.slab(lab.glass, 0.012, 1.08, 0.88, s * 1.15, 1.45, 0, 0.001); L.at(0.1, 1.262, 0, () => crystal(L, M.vitriol, 'rhomb', 0.016, 0, 0, 0, 4)); });
    // Its generator, and the desk with the photographs: spots on film clipped over a lit plate.
    F.at(4.55, 0, 3.75, -H, () => { cabinet(F, 'steel', 0, 0, 0, 1.1, 1.5, 0.7, {}); dial(F, -0.28, 1.3, 0.37, 0.07, 0.2); dial(F, -0.08, 1.3, 0.37, 0.07, -0.15); for (let i = 0; i < 3; i++) F.cyl('darkSteel', 0.022, 0.026, 0.03, 16, 0.14 + i * 0.1, 1.3, 0.375, H); }); F.path('rubber', [[4.6, 1.5, 3.55], [4.62, 1.95, 3.2], [4.75, 2.14, 2.7], [4.66, 2.1, 2.3]], 0.02, 9);
    along(L, 1, () => { panel(L, { board: M.white, iron: M.darkSteel }, 4.8, 6.9, 2.3); L.cupboards(4.9, 6.8, 0, { d: 0.62, bays: 3, stone: M.sawn, metal: lab.nickel }); L.slab(M.darkSteel, 1.5, 0.52, 0.05, 5.85, 1.62, 0.025, 0.006); L.slab(w.M.lightPlate, 1.44, 0.46, 0.004, 5.85, 1.62, 0.052, 0);
      for (let f = 0; f < 3; f++) { const fx = 5.38 + f * 0.47; L.slab(lab.black, 0.4, 0.4, 0.002, fx, 1.62, 0.056, 0); L.lathe(lab.sheet, [[0.014, 0], [0, 0.0006]], fx, 1.62, 0.0575, { n: 14, rot: [H, 0, 0] }); const n = [4, 6, 2][f]; for (let ring = 1; ring < 5; ring++) for (let i = 0; i < n * ring; i++) { const a = (i / (n * ring)) * TAU + f * 0.2, d = ring * 0.04; L.lathe(lab.sheet, [[0.0035 + ((i * 7 + ring * 3) % 4) * 0.0011, 0], [0, 0.0005]], fx + Math.cos(a) * d, 1.62 + Math.sin(a) * d, 0.0575, { n: 8, rot: [H, 0, 0] }); } L.slab(lab.nickel, 0.03, 0.03, 0.008, fx, 1.83, 0.06, 0.002); }
      L.at(5.3, TOP, 0.34, { ry: 0.1 }, () => L.notebook()); L.at(5.75, TOP, 0.36, { ry: -0.2 }, () => L.papers(3)); L.at(6.2, TOP, 0.3, () => { L.slab(M.darkSteel, 0.14, 0.02, 0.18, 0, 0.01, 0, 0.005); L.bent(M.darkSteel, [[0, 0.02, -0.07], [0, 0.18, -0.08], [0, 0.26, -0.02]], 0.014, 10); L.lathe(M.brass, [[0.018, 0], [0.018, 0.17], [0.024, 0.18], [0.024, 0.2], [0, 0.2]], 0, 0.1, -0.0, { n: 18, rot: [0.35, 0, 0] }); L.slab(M.darkSteel, 0.09, 0.008, 0.09, 0, 0.075, 0, 0.002); crystal(L, M.vitriol, 'rhomb', 0.018, 0, 0.079, 0.0, 9); }); });
    // LEFT: salts growing. Three tanks with a crystal hung in each, dishes with their crops, flasks warming, a shelf of the best ones under glass.
    along(L, -1, () => {
      table(h, -6.2, 1.9, { bays: 13, seed: 23 });
      for (const [x, of, mat, habit, s] of [[0.9, lab.blue, M.vitriol, 'rhomb', 0.13], [0.2, lab.water, M.alum, 'octa', 0.14], [-3.9, lab.water, M.spar, 'cube', 0.1]]) { L.at(x, TOP, 0.33, () => tank(L, lab, 0.52, 0.34, 0.32, of, 0.76)); L.rod(lab.nickel, [x - 0.28, TOP + 0.345, 0.33], [x + 0.28, TOP + 0.345, 0.33], 0.004, 8); L.rod(lab.sheet, [x, TOP + 0.345, 0.33], [x, TOP + 0.2, 0.33], 0.0008, 5); L.at(x, TOP + 0.1, 0.33, { ry: x * 2 }, () => crystal(L, mat, habit, s, 0, 0, 0, Math.round(x * 10) + 60)); druse(L, mat, habit, 0.16, 0.022, 20, x, TOP + 0.012, 0.33, Math.round(x * 7) + 90); }
      for (const [x, mat, habit, s, n, sd] of [[-0.45, M.vitriol, 'rhomb', 0.035, 22, 7], [-0.78, M.alum, 'octa', 0.036, 20, 17], [-1.11, M.spar, 'cube', 0.032, 24, 27], [-1.44, M.garnet, 'rhomb', 0.03, 24, 37]]) { L.at(x, TOP, 0.36, () => { L.lathe(lab.glass, [[0, 0.003], [0.115, 0.003], [0.12, 0.01], [0.122, 0.05], [0.126, 0.052]], 0, 0, 0, { n: 32 }); }); druse(L, mat, habit, 0.085, s, n, x, TOP + 0.008, 0.36, sd); }
      for (const [x, of] of [[-1.95, lab.blue], [-2.35, lab.pale]]) L.at(x, TOP, 0.3, () => { L.tripod(0.17); L.bunsen({ h: 0.12 }); L.at(0, 0.174, 0, () => L.open('beaker', 0.17, { of, level: 0.5 })); }); L.at(-2.75, TOP, 0.26, () => { L.stand(0.5); L.ringArm(0.3, 0.11, 0.045); L.at(0, 0.25, 0.11, () => L.funnel(0.05, { paper: true, cake: lab.blueSalt })); L.at(0, 0.02, 0.11, () => L.open('beaker', 0.14, { of: lab.blue, level: 0.4 })); });
      L.at(-3.2, TOP, 0.42, { ry: 0.1 }, () => L.notebook()); L.at(-4.6, TOP, 0.3, () => L.balance()); L.at(-5.2, TOP, 0.34, { ry: 0.2 }, () => L.mortar(0.065, lab.white)); L.at(-5.55, TOP, 0.3, () => L.cylinder(0.3, { of: lab.blue, level: 0.5 })); L.at(-5.85, TOP, 0.32, () => L.washBottle(0.24)); L.at(1.5, TOP, 0.3, { ry: 0.1 }, () => L.tubeRack(7, [{ of: lab.blue, level: 0.5 }, null, { of: lab.pale, level: 0.45 }, { of: lab.water, level: 0.5 }, null, { of: lab.straw, level: 0.5 }, null]));
      L.shelf(-6.0, 1.7, 1.54, 0, 0.24); const kinds = [[M.vitriol, 'rhomb'], [M.spar, 'cube'], [M.garnet, 'octa'], [M.alum, 'octa'], [M.fluor, 'octa'], [M.smoke, 'prism'], [M.spar, 'cube']]; for (let i = 0; i < 14; i++) { const x = -5.75 + i * 0.56, [m, b] = kinds[i % 7], s = 0.1 + (i * 5 % 4) * 0.016; L.board(0.22, 0.022, 0.17, x, 1.551, 0.12); crystal(L, m, b, s, x, 1.563, 0.12, 200 + i, b === 'prism' ? [0, i, 0.0] : [0, i * 1.3, 0]); if (i % 2) for (let j = 0; j < 4; j++) crystal(L, m, b, s * 0.45, x + Math.cos(j * 1.7 + i) * s * 0.5, 1.563, 0.12 + Math.sin(j * 1.7 + i) * s * 0.4, 300 + i * 5 + j, [0.1 * j, j, 0.1]); L.slab(lab.sheet, 0.1, 0.022, 0.001, x, 1.551, 0.206, 0); }
      bottles(L, -6.0, 1.7, 1.93, 20, i => ({ h: [0.19, 0.22, 0.17, 0.2][(i * 3) % 4], powder: i % 3 !== 1, kind: i % 5 === 4 ? 'amber' : 'clear', of: [lab.blueSalt, lab.water, lab.white, lab.green, lab.white, lab.yellow][(i * 5) % 6], full: 0.4 + (i % 4) * 0.13 }));
    });
    // BACK: the glazed cabinet of large grown crystals, lit from its own roof; a cupboard.
    F.at(-1.55, 0, BACK + 0.3, 0, () => { F.box('darkSteel', 1.7, 0.12, 0.56, 0, 0.06, 0); F.box('timber', 1.7, 0.6, 0.56, 0, 0.42, 0); F.box('timber', 1.76, 0.05, 0.62, 0, 0.745, 0); for (const a of [-0.82, 0.82]) for (const b of [-0.25, 0.25]) F.box('darkSteel', 0.045, 1.5, 0.045, a, 1.52, b); F.box('darkSteel', 0.03, 1.5, 0.03, 0, 1.52, 0.255); F.box('timber', 1.76, 0.08, 0.62, 0, 2.3, 0); F.box('white', 1.62, 1.5, 0.02, 0, 1.52, -0.262); });
    L.at(-1.55, 0, BACK + 0.3, () => { for (const s of [-1, 1]) { L.slab(lab.glass, 0.8, 1.46, 0.006, s * 0.41, 1.52, 0.255, 0); L.slab(lab.glass, 0.006, 1.46, 0.46, s * 0.825, 1.52, 0, 0); } L.slab(lab.glass, 1.6, 0.008, 0.46, 0, 1.52, 0, 0.001); L.slab(w.M.lightPlate, 1.5, 0.012, 0.05, 0, 2.252, 0.15, 0.002);
      for (const [x, y, z, m, b, s, sd] of [[-0.52, 0.772, 0.0, M.vitriol, 'rhomb', 0.34, 3], [0.06, 0.772, -0.04, M.spar, 'cube', 0.3, 5], [0.55, 0.772, 0.0, M.alum, 'octa', 0.36, 8], [-0.55, 1.526, 0, M.fluor, 'octa', 0.26, 11], [-0.1, 1.526, -0.02, M.garnet, 'octa', 0.2, 14], [0.5, 1.526, 0, M.smoke, 'prism', 0.36, 16]]) { crystal(L, m, b, s, x, y, z, sd, [0, sd, 0]); druse(L, m, b, s * 0.62, s * 0.3, 9, x, y, z, sd * 13); } });
    cabinet(F, 'plate', 1.7, 0, BACK + 0.28, 1.1, 1.95, 0.5, { vents: false }); piece(F, 'stool', -3.7, 0, 2.2, 0.4); piece(F, 'extinguisher', 2.9, 0, BACK + 0.3, 0);
  }, [{ lx: 4.42, lz: 1.6, hw: 0.6, hd: 1.22 }, { lx: 4.55, lz: 3.75, hw: 0.45, hd: 0.58 }, { lx: 4.7, lz: 5.85, hw: 0.4, hd: 1.05 }, { lx: -4.7, lz: 2.15, hw: 0.42, hd: 4.15 }, { lx: -1.55, lz: BACK + 0.3, hw: 0.9, hd: 0.35 }, { lx: 1.7, lz: BACK + 0.28, hw: 0.6, hd: 0.3 }, { lx: -3.7, lz: 2.2, r: 0.25 }, { lx: 2.9, lz: BACK + 0.3, r: 0.2 }]);
}

export const LAB_BUILDERS = { 'site-10': buildDryStore, 'site-11': buildGasBay, 'site-12': buildFilterRoom, 'site-13': buildAssayRoom, 'site-14': buildCrystalRoom };
