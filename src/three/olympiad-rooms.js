/**
 * olympiad-rooms.js — THE ROOMS OF THE BENCHES PAST THE EXAM (phase 3): what stands in each of nine, in five worlds. A world gives the shell, the
 * bench, the lamps and its own photographed surfaces; the apparatus is the same trade's everywhere, so it is written once, out of `labware.js`.
 *
 *   ozone     Quicklight  q8-steady     a tank fed and draining at once, the ozone analyser's long tube, the oxygen chained to the wall, a warm bath
 *   still     Mirrowen    q8-fraction   a copper still and its plated column, the condenser, three receivers; the same thing in glass on the bench
 *   frost     Mirrowen    q9-particles  two barrels left out in one frost, the freezing-point jars, a membrane and its rising column, ice and salt
 *   engine    Ember       q8-work       a gas cylinder working a flywheel, a lagged one that is let in no heat, the bomb in its pail
 *   crystal   Ember       q9-lattice    ball-and-rod lattices, the salts they are of, cups for their heats of solution, a cask split open
 *   titrate   Brinewire   q7-agents     purple burettes over white tiles, the metals' tints in a row, waste in carboys
 *   battery   Brinewire   q8-compete    lead cells in glass jars, dry cells sawn in half, a fuel cell stack between its gases, a panel under a lamp
 *   tally     Lodestone   q7-isomers    models of what six arms can hold, salts of one recipe and several colours, the polarimeter
 *   assay     Lodestone   q8-field      the balance on its slab, a spectroscope, two ingots of one size, fourteen oxides in a rack
 *
 * `furnish(kind, { g, own, S, lab, extra, solid, round, room })`, all in the host's frame: origin on the floor under the middle of the plate, +z to the
 * player. `room` is the inside of its walls. `S` names the world's surfaces: wood, stone, steel, dark, bright, white, red, yellow, green, blue, insul,
 * sack, rubber, case, caseDark, copper, masonry. Everything is kept out of the bay (`bench-bay.js`): behind z = -2.05 or beyond |x| = 2.9.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { attribute } from 'three/tsl';
import { labware, soft } from './labware.js';
import { addPatch } from './gpu/patch.js';

const H = Math.PI / 2, TAU = Math.PI * 2, T = 0.93, D = 0.68;

/** What these rooms hold that no other does: coloured solutions, salts, plates of a battery, ice. The caller owns them. */
export function olympiadMaterials() {
  const std = (color, roughness, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
  const clear = (color, opacity) => std(color, 0.06, 0, { transparent: true, opacity, depthWrite: false });
  const coat = addPatch(new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 1, metalness: 1 }), { key: 'olympiad-coat', share: '', roughness: () => attribute('rm', 'vec2').x, metalness: () => attribute('rm', 'vec2').y }); coat.name = 'coat'; coat.userData.keep = ['color', 'rm'];
  const tint = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.07, metalness: 0, transparent: true, depthWrite: false }); tint.name = 'tint';
  return {
    coat, tint,
    // Glazed tiles: each its own tone, carried by its corners.
    tile: std(0xc6c2b4, 0.3, 0, { vertexColors: true }),
    purple: clear(0x3d0f45, 0.93), blush: clear(0xc98fae, 0.5), orange: clear(0xb8561a, 0.82), chrome: clear(0x2f6b45, 0.8), iodine: clear(0x5a2410, 0.88), rose: clear(0xa8485c, 0.72), gold: clear(0xb98a24, 0.74),
    saltViolet: std(0x5b3a70, 0.86), saltGold: std(0xb07a22, 0.88), saltRose: std(0x9c4456, 0.88), saltGreen: std(0x3f6d4c, 0.88), saltOrange: std(0xa85420, 0.88), saltPink: std(0xc09aa0, 0.9), saltGrey: std(0x77756f, 0.9),
    lead: std(0x5d6063, 0.62, 0.55), oxide: std(0x33201a, 0.9), carbon: std(0x17171a, 0.8, 0.1), zinc: std(0x8b9296, 0.42, 0.8), cell: std(0x10182c, 0.18, 0.35), ice: std(0xb4cdd4, 0.16, 0, { transparent: true, opacity: 0.72, depthWrite: false }), frost: std(0xdfe6e8, 0.92),
    ballRed: std(0x8c2d22, 0.34), ballGreen: std(0x3d7a4a, 0.34), ballGrey: std(0x8f9296, 0.34), ballBlue: std(0x2f4f88, 0.34), ballGold: std(0xb8892e, 0.34), ballViolet: std(0x5f3f80, 0.34), hafnium: std(0x9a9ea3, 0.3, 0.92), zirconium: std(0xa3a29c, 0.34, 0.9)
  };
}

/* ------------------------------------------------------------------ pieces the rooms share */

const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** A run of cupboards along the back wall with a tiled strip over it. Returns where its middle is, from front to back. */
function worktop(c, x0, x1, { bays = Math.round((x1 - x0) / 0.66), splash = true } = {}) {
  const { L, S, lab, room } = c, zb = room.z0 + 0.14;
  L.cupboards(x0, x1, zb, { d: D, bays, stone: S.stone });
  if (splash) { L.slab(lab.bisque, x1 - x0, 0.2, 0.012, (x0 + x1) / 2, T + 0.1, zb + 0.006, 0.002); L.tiles(c.X.tile, x0, x1, T, T + 0.2, zb + 0.0125, { size: 0.1, seed: 3 }); }
  c.solid((x0 + x1) / 2, zb + D / 2, (x1 - x0) / 2 + 0.04, D / 2 + 0.06);
  return zb + 0.38;
}
/** Work in the frame of a side wall: the origin on the floor against it, +z out into the room, `z` along the room. */
const against = (c, side, z, fn, off = 0.12) => c.L.at(side < 0 ? c.room.x0 + off : c.room.x1 - off, 0, z, { ry: -side * H }, fn);
/** A side wall's thing takes this much floor. */
const block = (c, side, z, half, deep, off = 0.12) => c.solid((side < 0 ? c.room.x0 + off : c.room.x1 - off) - side * deep / 2, z, deep / 2 + 0.05, half + 0.05);

/** A standing rack of shelves in the frame it is called in, `w` long, back at z = 0. `fill(shelf, x)` puts something down on each place. */
function rack(c, w, fill, { d = 0.42, ys = [0.3, 0.82, 1.34, 1.86], step = 0.16 } = {}) {
  const { L } = c, n = Math.max(1, Math.round(w / 1.2)), h = ys[ys.length - 1] + 0.42;
  for (let i = 0; i <= n; i++) for (const z of [0.03, d - 0.03]) L.board(0.05, h, 0.05, -w / 2 + i * w / n, h / 2, z, { grain: 'y' });
  for (const y of ys) { L.board(w + 0.05, 0.026, d, 0, y, d / 2, { grain: 'x' }); L.board(w, 0.045, 0.016, 0, y + 0.02, d + 0.004, { grain: 'x' }); }
  for (const s of [-1, 1]) L.board(0.02, 0.07, d, s * w / 2, h - 0.05, d / 2, { grain: 'z' });
  L.rod(c.lab.iron, [-w / 2, ys[0], 0.012], [w / 2, h - 0.1, 0.012], 0.006, 6); L.rod(c.lab.iron, [w / 2, ys[0], 0.012], [-w / 2, h - 0.1, 0.012], 0.006, 6);
  ys.forEach((y, j) => { for (let x = -w / 2 + 0.12; x < w / 2 - 0.08; x += step) { let clear = true; for (let i = 0; i <= n; i++) if (Math.abs(x + w / 2 - i * w / n) < 0.085) clear = false; if (clear) L.at(x, y + 0.013, d * 0.5, { ry: (c.rnd() - 0.5) * 0.5 }, () => fill(j, x)); } });
}
/** A great glass jar in a wicker-slatted crate, corked. */
function carboy(c, of, full = 0.6) {
  const { L, lab } = c;
  L.board(0.44, 0.02, 0.44, 0, 0.03, 0, { grain: 'x' }); for (const a of [-1, 1]) for (const b of [-1, 1]) L.board(0.035, 0.34, 0.035, a * 0.195, 0.18, b * 0.195, { grain: 'y' });
  for (const y of [0.09, 0.2, 0.31]) for (const s of [-1, 1]) { L.board(0.46, 0.055, 0.013, 0, y, s * 0.22, { grain: 'x' }); L.board(0.013, 0.055, 0.43, s * 0.22, y, 0, { grain: 'z' }); }
  L.lathe(lab.glass, soft([[0.001, 0.045], [0.15, 0.045], [0.17, 0.07], [0.172, 0.27], [0.13, 0.4], [0.045, 0.47], [0.036, 0.53], [0.046, 0.54]], 0.03), 0, 0, 0, { n: 32 });
  if (of) { const y = 0.08 + full * 0.26; L.lathe(of, [[0, 0.052], [0.15, 0.054], [0.164, 0.076], [0.165, Math.min(0.27, y - 0.004)], [y > 0.27 ? 0.15 : 0.165, y], [0, y + 0.001]], 0, 0, 0, { n: 28 }); }
  L.lathe(lab.cork, [[0.032, 0.5], [0.041, 0.565], [0, 0.568]], 0, 0, 0, { n: 16 });
}
/** A steel drum with its rolled hoops, its bungs and its chime. */
function drum(c, mat, h = 0.88) {
  const { L, S } = c, r = h * 0.325;
  L.lathe(mat, soft([[0, 0.02], [r - 0.012, 0.02], [r - 0.004, 0], [r + 0.006, 0.006], [r, 0.03], [r, h * 0.31], [r + 0.014, h * 0.325], [r + 0.014, h * 0.335], [r, h * 0.35], [r, h * 0.64], [r + 0.014, h * 0.655], [r + 0.014, h * 0.665], [r, h * 0.68], [r, h - 0.03], [r + 0.008, h - 0.008], [r, h], [r - 0.012, h - 0.004], [r - 0.014, h - 0.022], [0, h - 0.02]], 0.006), 0, 0, 0, { n: 34 });
  L.lathe(S.bright, soft([[0.034, 0], [0.034, 0.012], [0.02, 0.014], [0, 0.014]], 0.002), r * 0.6, h - 0.021, 0, { n: 14 }); L.lathe(S.bright, soft([[0.02, 0], [0.02, 0.012], [0, 0.013]], 0.002), -r * 0.62, h - 0.021, 0.04, { n: 12 });
}
/** A filled sack lying down: the cloth bellied by what is in it, its mouth sewn. */
function sack(c, w = 0.72, h = 0.17, d = 0.44) {
  const g = new THREE.SphereGeometry(1, 22, 14), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], q = v.map(a => Math.sign(a) * Math.abs(a) ** 0.52), fold = 1 + 0.03 * Math.sin(v[0] * 9 + v[2] * 5) + 0.02 * Math.sin(v[2] * 17);
    p.setXYZ(i, q[0] * w / 2 * fold, Math.max(-h / 2, q[1] * h / 2 * (1 - 0.22 * Math.abs(v[0]) ** 3) * fold), q[2] * d / 2 * fold);
  }
  g.computeVertexNormals(); c.L.add(c.S.sack, g, 0, h / 2, 0);
  for (let i = 0; i < 9; i++) c.L.rod(c.lab.cork, [w * 0.487, h * 0.45, -d * 0.4 + i * d * 0.1], [w * 0.5, h * 0.62, -d * 0.37 + i * d * 0.1], 0.0025, 5);
}
/** A pallet of boards on bearers, `w` by `d`. */
function pallet(c, w = 1.1, d = 0.95) {
  for (const q of [-1, 0, 1]) { c.L.board(w, 0.02, 0.09, 0, 0.01, q * (d / 2 - 0.05), { grain: 'x' }); c.L.board(w, 0.075, 0.07, 0, 0.058, q * (d / 2 - 0.05), { grain: 'x' }); }
  for (let i = 0; i < 8; i++) c.L.board(0.105, 0.02, d, -w / 2 + 0.055 + i * (w - 0.11) / 7, 0.105, 0, { grain: 'z' });
}
/** Cylinders stood in a bracket and chained, in the frame of the wall behind them. */
function chained(c, list, { h = 1.35, gap = 0.3 } = {}) {
  const { L, S, lab } = c, w = list.length * gap;
  L.board(w + 0.16, 0.12, 0.05, 0, 1.0, 0.03, { grain: 'x' }); for (const s of [-1, 1]) { L.board(0.06, 1.1, 0.05, s * (w / 2 + 0.05), 0.55, 0.03, { grain: 'y' }); L.lathe(S.bright, soft([[0, 0], [0.012, 0], [0.012, 0.03], [0, 0.032]], 0.002), s * (w / 2 + 0.05), 1.0, 0.055, { n: 10, rot: [H, 0, 0] }); }
  list.forEach((o, i) => L.at((i - (list.length - 1) / 2) * gap, 0, 0.19, { ry: -0.3 + i * 0.23 }, () => L.gasCylinder(o.paint, { h, r: 0.105, reg: !!o.reg, band: o.band || null })));
  for (let i = 0, n = Math.round((w + 0.1) / 0.036); i <= n; i++) { const u = i / n, x = -w / 2 - 0.05 + u * (w + 0.1), z = 0.085 + Math.min(1, Math.sin(u * Math.PI) * 5) * 0.225; L.ring(S.dark, 0.0165, 0.0036, x, 0.995 - Math.sin(u * TAU * list.length / 2) ** 2 * 0.012, z, i % 2 ? [0, 0, 0] : [H, 0, 0], TAU, 10); }
}
/** A thermometer, bulb at y = 0. */
const thermometer = (c, h = 0.36, r = 0.0045) => { const { L, lab } = c; L.lathe(lab.glass, soft([[0, 0], [r * 0.9, r * 0.6], [r * 0.9, h * 0.05], [r, h * 0.06], [r, h * 0.985], [0, h]], r * 0.4), 0, 0, 0, { n: 10 }); L.lathe(lab.nickel, [[0, 0.001], [r * 0.6, r * 0.9], [r * 0.6, h * 0.045], [r * 0.18, h * 0.055], [r * 0.18, h * 0.62], [0, h * 0.62]], 0, 0, 0, { n: 8 }); };
/** A pipe with its flanges: `pts` a run, a bolted ring at each of `at` (0..1 along it is not needed: at its ends). */
function pipe(c, mat, pts, r) { const { L, S } = c; L.bent(mat, pts, r, 14, pts.length * 9); for (const [a, b] of [[pts[0], pts[1]], [pts[pts.length - 1], pts[pts.length - 2]]]) { const d = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize().multiplyScalar(0.024), p = new THREE.Vector3(...a); L.rod(S.dark, p.toArray(), p.clone().add(d).toArray(), r * 1.75, 20); } }

/* ------------------------------------------------------------------ the rooms */

const ROOMS = {

  /* Quicklight: a level that stands still with water running through it, and the instrument that watches ozone do the same. */
  ozone(c) {
    const { L, S, lab, room } = c, xa = -4.3, xb = 4.3, bz = worktop(c, xa, xb);
    // The constant-level tank: a jar on a shelf feeds it through a tap, a tap in its foot lets it out, the level stands where the two agree.
    L.at(-3.55, T, bz - 0.04, () => {
      for (const s of [-1, 1]) L.board(0.04, 0.62, 0.3, s * 0.22, 0.31, 0, { grain: 'y' }); L.board(0.54, 0.03, 0.34, 0, 0.635, 0, { grain: 'x' }); L.board(0.4, 0.06, 0.02, 0, 0.09, -0.13, { grain: 'x' });
      L.lathe(lab.glass, soft([[0.001, 0.65], [0.13, 0.65], [0.142, 0.67], [0.142, 0.95], [0.1, 1.03], [0.045, 1.06], [0.04, 1.11], [0.052, 1.118]], 0.02), 0, 0, 0, { n: 34 }); L.lathe(lab.blue, [[0, 0.656], [0.13, 0.66], [0.136, 0.68], [0.136, 0.88], [0, 0.881]], 0, 0, 0, { n: 30 }); L.lathe(lab.cork, [[0.035, 1.085], [0.044, 1.12], [0, 1.122]], 0, 0, 0, { n: 18 });
      L.rod(lab.gum, [0.13, 0.69, 0], [0.165, 0.69, 0], 0.014); L.rod(lab.brass, [0.155, 0.69, 0], [0.24, 0.69, 0], 0.0065); L.lathe(lab.brass, soft([[0, 0.668], [0.011, 0.668], [0.011, 0.712], [0, 0.714]], 0.002), 0.205, 0, 0, { n: 12 }); L.slab(lab.brass, 0.008, 0.005, 0.036, 0.205, 0.717, 0, 0.002);
      L.bent(lab.gum, [[0.24, 0.69, 0], [0.3, 0.68, 0.01], [0.36, 0.56, 0.03], [0.4, 0.44, 0.02]], 0.007, 8, 24);
    });
    L.at(-2.98, T, bz - 0.02, () => {
      const w = 0.46, h = 0.36, d = 0.26, y = 0.2; for (const a of [-1, 1]) for (const b of [-1, 1]) L.slab(S.dark, 0.02, y, 0.02, a * 0.2, y / 2, b * 0.1, 0.003); L.slab(S.dark, w + 0.02, 0.016, d + 0.02, 0, y, 0, 0.004);
      for (const s of [-1, 1]) { L.slab(lab.glass, w, h, 0.004, 0, y + 0.01 + h / 2, s * d / 2, 0); L.slab(lab.glass, 0.004, h, d, s * w / 2, y + 0.01 + h / 2, 0, 0); for (const e of [-1, 1]) L.slab(S.bright, 0.012, h + 0.01, 0.012, s * w / 2, y + 0.01 + h / 2, e * d / 2, 0.002); }
      L.slab(lab.blue, w - 0.012, 0.19, d - 0.012, 0, y + 0.108, 0, 0); L.rod(lab.nickel, [-0.19, y + 0.02, 0.1], [-0.19, y + h, 0.1], 0.004); for (let i = 0; i < 16; i++) L.slab(lab.sheet, i % 5 ? 0.012 : 0.022, 0.0022, 0.0012, 0.17, y + 0.03 + i * 0.02, d / 2 + 0.003, 0);
      L.rod(lab.brass, [0.23, y + 0.035, 0], [0.3, y + 0.035, 0], 0.0075); L.slab(lab.brass, 0.008, 0.005, 0.036, 0.27, y + 0.055, 0, 0.002); L.lathe(lab.brass, soft([[0, y + 0.014], [0.011, y + 0.014], [0.011, y + 0.052], [0, y + 0.054]], 0.002), 0.27, 0, 0, { n: 12 }); L.bent(lab.gum, [[0.3, y + 0.035, 0], [0.34, y + 0.02, 0.02], [0.37, 0.16, 0.05]], 0.007, 8, 14);
      L.at(0.38, 0, 0.055, () => L.open('beaker', 0.19, { of: lab.blue, level: 0.45 }));
    });
    // THE ANALYSER: a lamp house, a metre and a half of polished tube on its rail, the eye at the far end, the meter that reads it.
    L.at(-0.55, T, bz - 0.04, () => {
      L.slab(S.dark, 2.5, 0.045, 0.16, 0, 0.0225, 0, 0.008); for (const s of [-1, 1]) L.slab(S.bright, 2.46, 0.012, 0.018, 0, 0.051, s * 0.052, 0.003);
      for (const x of [-0.72, 0, 0.72]) { L.slab(S.dark, 0.06, 0.13, 0.12, x, 0.12, 0, 0.008); L.ring(S.bright, 0.052, 0.006, x, 0.235, 0, [0, H, 0], TAU, 22); for (const s of [-1, 1]) L.screw(S.bright, 0.007, x + s * 0.018, 0.13, 0.062); }
      L.lathe(lab.nickel, soft([[0, -0.84], [0.044, -0.84], [0.044, 0.84], [0, 0.84]], 0.002), 0, 0.235, 0, { n: 26, rot: [0, 0, H] }); for (const s of [-1, 1]) L.lathe(S.bright, soft([[0, -0.018], [0.064, -0.018], [0.064, 0.018], [0, 0.018]], 0.004), s * 0.84, 0.235, 0, { n: 26, rot: [0, 0, H] });
      for (const s of [-1, 1]) { L.rod(lab.nickel, [s * 0.66, 0.275, 0], [s * 0.66, 0.35, 0], 0.011, 12); L.bent(lab.gum, [[s * 0.66, 0.345, 0], [s * 0.66, 0.42, 0], [s * 0.72, 0.5, -0.04], [s * 0.96, 0.53, -0.12], [s * 1.3, 0.42, -0.14]], 0.01, 9, 34); }
      L.slab(S.case, 0.28, 0.29, 0.2, -1.03, 0.2, 0, 0.012); for (let i = 0; i < 7; i++) L.slab(lab.ink, 0.17, 0.007, 0.003, -1.03, 0.12 + i * 0.024, 0.101, 0); L.slab(S.case, 0.25, 0.24, 0.2, 1.02, 0.18, 0, 0.012); L.at(1.02, 0.2, 0.106, () => L.dial(0.062, { needle: 0.4 }));
      L.bent(lab.rubber, [[1.13, 0.1, 0.02], [1.24, 0.07, 0.03], [1.34, 0.01, 0.06], [1.5, 0.008, 0.02], [1.66, 0.05, 0]], 0.006, 7, 28);
    });
    L.at(1.5, T, bz - 0.05, { s: 0.62 }, () => L.cased(0, 0, 0));
    // The ozoniser: two glass sleeves one inside the other, tinfoil on them, the coil that feeds it.
    L.at(2.62, T, bz - 0.04, () => {
      L.board(0.86, 0.03, 0.26, 0, 0.015, 0, { grain: 'x' }); for (const s of [-1, 1]) { L.board(0.03, 0.2, 0.12, s * 0.3, 0.13, 0, { grain: 'y' }); L.ring(lab.cork, 0.042, 0.008, s * 0.3, 0.25, 0, [0, H, 0], TAU, 20); }
      L.lathe(lab.glass, soft([[0.012, -0.4], [0.014, -0.35], [0.04, -0.32], [0.04, 0.32], [0.014, 0.35], [0.012, 0.4]], 0.01), 0, 0.25, 0, { n: 24, rot: [0, 0, H] }); L.lathe(lab.nickel, [[0.041, -0.2], [0.0415, 0.2]], 0, 0.25, 0, { n: 24, rot: [0, 0, H] }); L.lathe(lab.glass, soft([[0, -0.28], [0.026, -0.27], [0.026, 0.3], [0, 0.31]], 0.006), 0, 0.25, 0, { n: 20, rot: [0, 0, H] });
      L.lathe(S.copper, soft([[0, -0.1], [0.045, -0.1], [0.045, 0.1], [0, 0.1]], 0.006), -0.05, 0.085, 0.07, { n: 22, rot: [0, 0, H] }); for (const s of [-1, 1]) L.lathe(S.caseDark, soft([[0, -0.012], [0.058, -0.012], [0.058, 0.012], [0, 0.012]], 0.003), -0.05 + s * 0.11, 0.085, 0.07, { n: 22, rot: [0, 0, H] });
      L.bent(S.copper, [[0.06, 0.1, 0.07], [0.12, 0.14, 0.09], [0.14, 0.24, 0.05], [0.1, 0.292, 0]], 0.0022, 6, 20);
    });
    L.at(3.35, T, bz + 0.12, { ry: -0.3 }, () => L.notebook()); L.at(3.6, T, bz - 0.12, () => L.uTube(0.19, { of: lab.white })); L.at(3.88, T, bz - 0.1, () => L.bottle({ h: 0.25, kind: 'amber' })); L.at(4.06, T, bz - 0.02, () => L.bottle({ h: 0.2 }));
    // The oxygen, chained down the right wall.
    against(c, 1, -0.2, () => chained(c, [{ paint: S.green, band: S.white, reg: true }, { paint: S.green, band: S.white }, { paint: S.green, band: S.white, reg: true }, { paint: S.dark }, { paint: S.green, band: S.white }])); block(c, 1, -0.2, 0.85, 0.42);
    // THE WARM BATH down the left wall: tubes of enzyme in a rack in a steel trough, the stirrer over it; the cold bottles on the shelf.
    against(c, -1, -0.1, () => {
      L.cupboards(-1.3, 1.3, 0, { d: 0.62, bays: 4, stone: S.stone });
      L.at(-0.55, T, 0.32, () => {
        for (const s of [-1, 1]) { L.slab(S.bright, 0.84, 0.2, 0.014, 0, 0.11, s * 0.19, 0.003); L.slab(S.bright, 0.014, 0.2, 0.38, s * 0.42, 0.11, 0, 0.003); } L.slab(S.bright, 0.84, 0.014, 0.38, 0, 0.012, 0, 0.003); L.slab(lab.water, 0.81, 0.004, 0.36, 0, 0.165, 0, 0);
        for (const x of [-0.2, 0.08]) L.at(x, 0.035, 0.02, () => L.tubeRack(7, Array.from({ length: 7 }, (_, i) => ({ of: [lab.water, lab.straw, c.X.blush][(i + (x > 0)) % 3], level: 0.35 })), { gap: 0.034, h: 0.17 }));
        L.rod(lab.nickel, [0.34, 0.04, 0], [0.34, 0.42, 0], 0.005); for (const s of [-1, 1]) L.slab(lab.nickel, 0.05, 0.03, 0.003, 0.34 + s * 0.026, 0.05, 0, 0.001, [s * 0.5, 0, 0]); L.lathe(S.caseDark, soft([[0, 0.4], [0.05, 0.4], [0.055, 0.42], [0.055, 0.52], [0.04, 0.54], [0, 0.54]], 0.008), 0.34, 0, 0, { n: 22 }); L.rod(lab.nickel, [0.41, 0.02, -0.17], [0.41, 0.6, -0.17], 0.007); L.rod(lab.nickel, [0.41, 0.47, -0.17], [0.36, 0.47, -0.04], 0.006);
        L.at(-0.37, 0.05, 0.1, () => thermometer(c, 0.38));
      });
      L.at(0.25, T, 0.3, () => L.washBottle(0.24)); for (let i = 0; i < 4; i++) L.at(0.5 + i * 0.17, T, 0.24 + (i % 2) * 0.09, { ry: i }, () => L.bottle({ h: 0.17 + (i % 2) * 0.05, kind: i % 2 ? 'amber' : 'clear', of: lab.straw, full: 0.5 }));
    }); block(c, -1, -0.1, 1.35, 0.64);
  },

  /* Mirrowen: what boils off is not what is left. */
  still(c) {
    const { L, S, lab, X, room } = c, zb = room.z0;
    // THE STILL, left of the plate: a brick furnace, the copper pot set in it, nine plates of column over that, the vapour line to the condenser.
    const sx = -4.2, sz = -1.35, top = Math.min(room.top - 0.75, 4.35);
    L.slab(S.masonry, 1.7, 0.86, 1.5, sx, 0.43, sz, 0.012); L.slab(S.stone, 1.78, 0.07, 1.58, sx, 0.895, sz, 0.012); L.slab(S.dark, 0.5, 0.36, 0.03, sx, 0.42, sz + 0.765, 0.008); L.slab(S.dark, 0.44, 0.3, 0.025, sx, 0.42, sz + 0.785, 0.01); L.rod(S.bright, [sx + 0.17, 0.5, sz + 0.81], [sx + 0.17, 0.34, sz + 0.81], 0.009); for (const y of [0.32, 0.52]) L.slab(S.dark, 0.14, 0.03, 0.012, sx - 0.18, y, sz + 0.8, 0.003);
    L.lathe(S.copper, soft([[0.5, 0.9], [0.62, 0.93], [0.68, 1.05], [0.69, 1.35], [0.6, 1.6], [0.34, 1.75], [0.24, 1.8], [0.24, 1.9]], 0.06), sx, 0, sz, { n: 48 }); for (const y of [1.0, 1.42]) L.ring(S.copper, y < 1.2 ? 0.665 : 0.685, 0.012, sx, y, sz, [H, 0, 0], TAU, 48);
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; L.ball(S.copper, 0.011, sx + Math.cos(a) * 0.694, 1.3, sz + Math.sin(a) * 0.694); }
    const n = 7, sec = (top - 1.95) / n; for (let i = 0; i < n; i++) { const y = 1.93 + i * sec; L.lathe(S.copper, [[0.235, y], [0.235, y + sec - 0.03]], sx, 0, sz, { n: 34 }); L.lathe(S.dark, soft([[0.235, y - 0.03], [0.295, y - 0.03], [0.295, y], [0.235, y]], 0.004), sx, 0, sz, { n: 34 }); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + 0.2; L.lathe(S.bright, [[0, 0.008], [0.011, 0.008], [0.011, 0]].reverse(), sx + Math.cos(a) * 0.27, y, sz + Math.sin(a) * 0.27, { n: 6 }); }
      if (i % 2 === 0) { L.lathe(lab.brass, soft([[0.05, 0], [0.062, 0], [0.062, 0.03], [0.05, 0.03]], 0.004), sx, y + sec * 0.5, sz + 0.225, { n: 20, rot: [H, 0, 0] }); L.lathe(lab.glass, [[0, 0.022], [0.052, 0.022]], sx, y + sec * 0.5, sz + 0.225, { n: 18, rot: [H, 0, 0] }); } }
    L.lathe(S.copper, soft([[0.295, top - 0.02], [0.295, top + 0.02], [0.22, top + 0.1], [0.1, top + 0.17]], 0.03), sx, 0, sz, { n: 34 });
    // Dial thermometers up the column: hotter below, cooler above.
    for (const [i, y] of [1.6, 2.55, 3.5].entries()) if (y < top) { L.rod(lab.brass, [sx + (i ? 0.2 : 0.55), y, sz], [sx + (i ? 0.38 : 0.74), y, sz], 0.012, 10); L.at(sx + (i ? 0.4 : 0.76), y, sz + 0.03, () => L.dial(0.085, { needle: 1.6 - i * 1.1 })); }
    // THE CONDENSER along the back on two trestles, its water in at the low end and out at the high; three receivers under its end.
    const cx = 0.4, cy = 1.95, cz = zb + 0.52; pipe(c, S.copper, [[sx, top + 0.15, sz], [sx, top + 0.3, sz], [sx + 0.3, top + 0.42, sz - 0.2], [sx + 0.95, top + 0.38, cz], [sx + 1.25, top + 0.35, cz], [sx + 1.5, top + 0.325, cz]], 0.075);
    // The vapour line is two lengths bolted at a pair of flanges.
    pipe(c, S.copper, [[sx + 1.5, top + 0.325, cz], [sx + 1.72, top + 0.28, cz], [sx + 2.4, cy + 0.9, cz], [cx - 1.42, cy + 0.24, cz]], 0.075);
    L.at(sx + 1.5, top + 0.325, cz, { rot: [0, 0, H - 0.1] }, () => { for (const q of [-1, 1]) L.lathe(S.dark, soft([[0.07, q * 0.018 - 0.014], [0.14, q * 0.018 - 0.014], [0.14, q * 0.018 + 0.014], [0.07, q * 0.018 + 0.014]], 0.004), 0, 0, 0, { n: 26 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; L.rod(S.bright, [Math.cos(a) * 0.115, -0.045, Math.sin(a) * 0.115], [Math.cos(a) * 0.115, 0.045, Math.sin(a) * 0.115], 0.009, 6); } });
    L.at(cx, cy, cz, { rot: [0, 0, H - 0.09] }, () => { L.lathe(S.steel, soft([[0.1, -1.3], [0.22, -1.27], [0.22, 1.27], [0.1, 1.3]], 0.02), 0, 0, 0, { n: 34 }); for (const y of [-1.27, 1.27]) L.lathe(S.dark, soft([[0, y - 0.03], [0.29, y - 0.03], [0.29, y + 0.03], [0, y + 0.03]], 0.006), 0, 0, 0, { n: 34 }); for (const y of [-0.6, 0.1, 0.8]) L.lathe(S.bright, [[0.222, y - 0.02], [0.226, y - 0.02], [0.226, y + 0.02], [0.222, y + 0.02]], 0, 0, 0, { n: 34 }); });
    for (const x of [cx - 0.9, cx + 0.9]) { const y = cy - 0.22 - (x - cx) * 0.09; for (const s of [-1, 1]) { L.rod(S.dark, [x, y, cz + s * 0.06], [x, 0, cz + s * 0.3], 0.024, 10); L.slab(S.dark, 0.14, 0.012, 0.12, x, 0.006, cz + s * 0.3, 0.003); } L.slab(S.dark, 0.09, 0.04, 0.42, x, y, cz, 0.006); L.rod(S.dark, [x, 0.5, cz - 0.22], [x, 0.5, cz + 0.22], 0.012); }
    pipe(c, S.steel, [[cx + 1.05, cy - 0.33, cz], [cx + 1.05, 1.0, cz], [cx + 1.05, 0.4, cz - 0.2], [cx + 1.05, 0.05, cz - 0.28]], 0.035); pipe(c, S.steel, [[cx - 1.05, cy + 0.33, cz], [cx - 1.05, cy + 0.7, cz], [cx - 1.05, cy + 1.1, cz - 0.2], [cx - 1.05, cy + 1.2, cz - 0.42]], 0.035);
    L.bent(S.copper, [[cx + 1.3, cy - 0.12, cz], [cx + 1.5, cy - 0.16, cz], [cx + 1.66, cy - 0.34, cz], [cx + 1.68, cy - 0.75, cz]], 0.03, 12, 26); L.lathe(lab.brass, soft([[0, -0.05], [0.036, -0.05], [0.036, 0.05], [0, 0.05]], 0.006), cx + 1.68, cy - 0.76, cz, { n: 16 }); L.slab(lab.brass, 0.14, 0.012, 0.016, cx + 1.68, cy - 0.7, cz + 0.045, 0.004);
    for (const [i, [of, full]] of [[lab.water, 0.7], [lab.straw, 0.45], [X.gold, 0.25]].entries()) L.at(cx + 1.68 + i * 0.56, 0, cz, { ry: i * 0.1 }, () => carboy(c, of, full));
    L.bent(lab.gum, [[cx + 1.68, cy - 0.81, cz], [cx + 1.69, 0.85, cz + 0.01], [cx + 1.68, 0.56, cz]], 0.013, 9, 18);
    // THE SAME IN GLASS on the side bench: flask, column, condenser, receiver, a flame under it.
    against(c, 1, -0.25, () => {
      L.cupboards(-1.45, 1.45, 0, { d: 0.66, bays: 4, stone: S.stone });
      L.at(-0.75, T, 0.3, () => {
        L.tripod(0.17); L.bunsen({ h: 0.13, hose: [[-0.05, 0.02, -0.14], [-0.3, 0.012, -0.2], [-0.42, 0.05, -0.24]] }); L.at(0, 0.172, 0, () => L.open('round', 0.22, { of: lab.straw, level: 0.42 })); L.at(0, 0, -0.13, () => { L.stand(0.95, { w: 0.18, d: 0.26 }); L.clamp(0.375, 0.13, 0.019); L.clamp(0.78, 0.13, 0.017); });
        L.lathe(lab.gum, [[0.014, 0.372], [0.021, 0.395], [0.014, 0.397]], 0, 0, 0, { n: 16 }); const P = [[0.009, 0.35], [0.009, 0.4], [0.017, 0.42]]; for (let i = 0; i < 9; i++) P.push([0.017, 0.43 + i * 0.038], [0.0105, 0.449 + i * 0.038]); P.push([0.017, 0.775], [0.017, 0.86], [0.012, 0.865]); L.lathe(lab.glass, soft(P, 0.004), 0, 0, 0, { n: 18 });
        L.at(0, 0.79, 0, () => thermometer(c, 0.26)); L.lathe(lab.cork, [[0.0115, 0.85], [0.016, 0.878], [0, 0.88]], 0, 0, 0, { n: 14 });
        L.rod(lab.glass, [0.015, 0.815, 0], [0.12, 0.79, 0], 0.007, 12); L.rod(lab.glass, [0.1, 0.795, 0], [0.66, 0.5, 0], 0.0065, 12); const a = new THREE.Vector3(0.17, 0.758, 0), b = new THREE.Vector3(0.57, 0.547, 0); L.rod(lab.glass, a.toArray(), b.toArray(), 0.02, 20); L.rod(lab.water, a.clone().lerp(b, 0.01).toArray(), a.clone().lerp(b, 0.99).toArray(), 0.0175, 18); for (const p of [a, b]) L.rod(lab.gum, p.clone().lerp(p === a ? b : a, -0.03).toArray(), p.clone().lerp(p === a ? b : a, 0.03).toArray(), 0.0215, 18);
        L.rod(lab.glass, [0.53, 0.548, 0], [0.53, 0.495, 0], 0.0055, 10); L.bent(lab.gum, [[0.53, 0.505, 0], [0.53, 0.4, 0.02], [0.62, 0.18, -0.1], [0.8, 0.04, -0.2], [1.1, 0.03, -0.24]], 0.0075, 8, 30); L.rod(lab.glass, [0.21, 0.755, 0], [0.21, 0.805, 0], 0.0055, 10); L.bent(lab.gum, [[0.21, 0.795, 0], [0.23, 0.87, -0.02], [0.36, 0.82, -0.14], [0.42, 0.4, -0.2], [0.5, 0.05, -0.22], [0.9, 0.02, -0.24]], 0.0075, 8, 34);
        L.at(0.4, 0, -0.13, () => { L.stand(0.8, { w: 0.16, d: 0.24 }); L.clamp(0.61, 0.13, 0.022); }); L.at(0.7, 0.28, 0, () => L.open('conical', 0.17, { of: lab.water, level: 0.3 })); for (let i = 0; i < 4; i++) L.board(0.18, 0.07, 0.16, 0.7, 0.035 + i * 0.07, 0, { grain: i % 2 ? 'z' : 'x' });
      });
      for (let i = 0; i < 5; i++) L.at(0.45 + i * 0.13, T, 0.44, () => L.open('conical', 0.12, { of: [lab.water, lab.water, lab.straw, X.gold, X.orange][i], level: 0.3, stopper: true })); L.at(1.2, T, 0.2, () => L.bottle({ h: 0.27, kind: 'green', stop: 'cork' }));
    }); block(c, 1, -0.25, 1.5, 0.68);
    // Fuel in drums down the left, one on its side on a cradle with a tap in it.
    for (const [x, z, m] of [[0.42, 0.85, S.blue], [0.46, 1.52, S.green], [1.1, 1.2, S.red]]) L.at(room.x0 + x, 0, z, { ry: z * 2 }, () => drum(c, m)); c.solid(room.x0 + 0.76, 1.2, 0.7, 0.7);
    c.solid(sx, sz, 0.95, 0.85); c.solid(cx + 0.35, cz, 2.7, 0.42);
  },

  /* Mirrowen: one frost, two barrels, one of them still wet. */
  frost(c) {
    const { L, S, lab, X, room } = c, xa = -3.6, xb = 4.6, bz = worktop(c, xa, xb);
    // FREEZING POINTS: a jar of ice and salt, the tube with its air jacket hung in it, a long fine thermometer, a wire loop to stir with. Twice.
    for (const [i, x] of [-3.05, -2.35].entries()) L.at(x, T, bz - 0.02, () => {
      L.open('beaker', 0.3, { marks: false }); for (let k = 0; k < 46; k++) { const a = c.rnd() * TAU, q = 0.05 + c.rnd() * 0.052, s = 0.02 + c.rnd() * 0.014; L.slab(k % 3 ? X.ice : X.frost, s, s * 0.8, s, Math.cos(a) * q, 0.02 + c.rnd() * 0.22, Math.sin(a) * q, 0.004, [c.rnd() * 3, c.rnd() * 3, 0]); }
      L.lathe(S.dark, soft([[0.036, 0.301], [0.15, 0.301], [0.15, 0.313], [0.036, 0.313]], 0.003), 0, 0, 0, { n: 32 }); L.lathe(lab.glass, soft([[0, 0.03], [0.03, 0.036], [0.033, 0.06], [0.033, 0.36], [0.037, 0.365]], 0.008), 0, 0, 0, { n: 22 }); L.lathe(lab.glass, soft([[0, 0.045], [0.018, 0.05], [0.021, 0.07], [0.021, 0.43], [0.025, 0.435]], 0.006), 0, 0, 0, { n: 20 }); L.lathe(i ? lab.pale : lab.water, [[0, 0.05], [0.017, 0.054], [0.019, 0.07], [0.019, 0.15], [0, 0.151]], 0, 0, 0, { n: 18 });
      L.lathe(lab.cork, [[0.02, 0.345], [0.0325, 0.378], [0.021, 0.379]], 0, 0, 0, { n: 18 }); L.lathe(lab.cork, [[0.016, 0.42], [0.024, 0.448], [0, 0.45]], 0, 0, 0, { n: 16 }); L.at(0.003, 0.07, 0, () => thermometer(c, 0.62, 0.0052)); L.bent(lab.nickel, [[0.012, 0.09, 0], [0.012, 0.3, 0.004], [0.012, 0.5, 0.004], [0.03, 0.53, 0.01], [0.055, 0.53, 0.012]], 0.0016, 5, 24);
      L.at(0, 0, -0.17, () => { L.stand(0.84, { w: 0.18, d: 0.28 }); L.clamp(0.4, 0.17, 0.034); }); L.rod(lab.nickel, [0.1, 0.05, 0.04], [0.1, 0.42, 0.04], 0.0035); L.ring(lab.nickel, 0.012, 0.003, 0.1, 0.43, 0.04, [0, 0, 0], TAU, 12);
    });
    L.at(-1.8, T, bz + 0.13, { ry: 0.2 }, () => L.notebook());
    // THE MEMBRANE: a thistle bulb of syrup tied over with skin, mouth down in a jar of water; the liquor has climbed its stem past the scale's middle.
    for (const [i, x] of [-1.1, -0.35].entries()) L.at(x, T, bz - 0.03, () => {
      const up = i ? 0.62 : 0.9; L.open('beaker', 0.24, { of: lab.water, level: 0.72, marks: false }); L.lathe(lab.glass, soft([[0.048, 0.055], [0.052, 0.075], [0.044, 0.115], [0.012, 0.145], [0.0055, 0.17], [0.0055, 1.08]], 0.012), 0, 0, 0, { n: 24 }); L.lathe(lab.paper, soft([[0, 0.052], [0.05, 0.052], [0.053, 0.07], [0.051, 0.082]], 0.004), 0, 0, 0, { n: 24 }); for (const y of [0.074, 0.079]) L.ring(lab.cork, 0.053, 0.0018, 0, y, 0, [H, 0, 0], TAU, 22);
      L.lathe(i ? X.gold : X.rose, [[0, 0.056], [0.046, 0.057], [0.049, 0.075], [0.041, 0.113], [0.01, 0.142], [0.0042, 0.17], [0.0042, up], [0, up + 0.001]], 0, 0, 0, { n: 20 }); L.at(0, 0, -0.17, () => { L.stand(1.16, { w: 0.18, d: 0.28 }); L.clamp(0.42, 0.17, 0.007); L.clamp(0.98, 0.17, 0.007); }); L.board(0.034, 0.86, 0.006, 0.034, 0.66, -0.006, { grain: 'y' }); L.slab(lab.sheet, 0.028, 0.84, 0.002, 0.034, 0.66, -0.002, 0); for (let k = 0; k < 42; k++) L.slab(lab.ink, k % 5 ? 0.009 : 0.018, 0.0014, 0.001, 0.026, 0.25 + k * 0.02, -0.0005, 0);
    });
    // Three solutions made up to one mark, the solute each was made from, the balance's little pans of it.
    for (const [i, [of, salt]] of [[lab.water, lab.white], [lab.pale, lab.blueSalt], [X.rose, X.saltRose]].entries()) { L.at(0.35 + i * 0.3, T, bz - 0.1, () => L.open('volumetric', 0.36, { of, level: 0.86, stopper: true })); L.at(0.35 + i * 0.3, T, bz + 0.17, () => L.basin(0.055, { of: salt })); }
    L.at(1.75, T, bz - 0.06, () => L.balance({ w: 0.5, tilt: 0.02, left: () => L.weight(0.009), right: () => L.basin(0.034, { of: lab.white }) })); L.at(2.32, T, bz + 0.1, { ry: 0.2 }, () => L.weights([2, 5]));
    for (let i = 0; i < 5; i++) L.at(2.75 + i * 0.2, T, bz - 0.12 + (i % 2) * 0.1, { ry: i * 1.3 }, () => L.bottle({ h: 0.22 + (i % 3) * 0.03, of: [lab.white, X.saltGold, lab.blueSalt, lab.white, X.saltPink][i], powder: true, full: 0.65 })); L.at(4.1, T, bz, () => L.washBottle(0.25)); L.at(4.35, T, bz - 0.1, () => L.cylinder(0.3, { of: lab.water, level: 0.6 }));
    // THE TWO BARRELS, right: coopered oak and iron hoops, heads knocked in. One is ice to the brim and has split a hoop; the brine in the other still moves.
    const bx = room.x1 - 0.95;
    for (const [i, z] of [-0.75, 0.35].entries()) L.at(bx, 0, z, () => {
      const N = 20, prof = y => 0.33 + 0.075 * (1 - ((y - 0.45) / 0.45) ** 2); for (let k = 0; k < N; k++) { const a = k / N * TAU; for (let j = 0; j < 4; j++) { const y0 = j * 0.225 + 0.0, y1 = y0 + 0.226, r0 = prof(y0), r1 = prof(y1), r = (r0 + r1) / 2; L.at(0, 0, 0, { ry: a }, () => L.board(TAU * r / N * 1.012, 0.232, 0.028, 0, (y0 + y1) / 2, r, { grain: 'y', c: 0.002, rot: [Math.atan2(r1 - r0, 0.226), 0, 0] })); } }
      for (const y of [0.06, 0.24, 0.66, 0.84]) L.lathe(S.dark, [[prof(y - 0.022) + 0.015, y - 0.022], [prof(y - 0.022) + 0.019, y - 0.022], [prof(y + 0.022) + 0.019, y + 0.022], [prof(y + 0.022) + 0.015, y + 0.022]], 0, 0, 0, { n: 40 });
      if (i) L.lathe(lab.water, [[0.34, 0.79], [0, 0.7905]], 0, 0, 0, { n: 36 }); else { L.lathe(X.ice, soft([[0.335, 0.8], [0.33, 0.9], [0.24, 0.955], [0.1, 0.975], [0, 0.97]], 0.04), 0, 0, 0, { n: 30 }); L.lathe(X.frost, [[0.35, 0.902], [0.335, 0.912], [0.3, 0.925]], 0, 0, 0, { n: 30 }); }
      if (i) L.at(0.12, 0.3, 0.1, () => thermometer(c, 0.75, 0.008));
    }); c.solid(bx, -0.2, 0.46, 1.02);
    // ICE, right, by the door: a lined chest with its lid up, a block in it and the tongs.
    L.at(room.x1 - 0.55, 0, 1.65, { ry: -H }, () => {
      for (const s of [-1, 1]) { L.board(1.1, 0.62, 0.05, 0, 0.36, s * 0.34, { grain: 'x' }); L.board(0.05, 0.62, 0.64, s * 0.525, 0.36, 0, { grain: 'z' }); L.slab(S.bright, 0.99, 0.58, 0.004, 0, 0.36, s * 0.312, 0); } L.board(1.1, 0.05, 0.72, 0, 0.06, 0, { grain: 'x' }); L.board(1.14, 0.045, 0.74, 0, 1.0, -0.36, { grain: 'x', rot: [H - 0.22, 0, 0] }); for (const x of [-0.35, 0.35]) L.slab(S.dark, 0.05, 0.12, 0.008, x, 0.62, -0.37, 0.002);
      L.slab(X.ice, 0.42, 0.3, 0.42, -0.2, 0.42, 0, 0.03, [0, 0.12, 0]); L.slab(X.ice, 0.36, 0.26, 0.4, 0.27, 0.39, 0.02, 0.03, [0, -0.2, 0.05]); for (let k = 0; k < 30; k++) L.slab(k % 2 ? X.ice : X.frost, 0.05, 0.035, 0.045, (c.rnd() - 0.5) * 0.9, 0.27 + c.rnd() * 0.05, (c.rnd() - 0.5) * 0.5, 0.008, [c.rnd() * 3, c.rnd() * 3, c.rnd() * 3]);
    }); c.solid(room.x1 - 0.55, 1.65, 0.5, 0.6);
    // SALT, left: sacks on a pallet, one open, the scoop in it.
    const px = room.x0 + 0.85; L.at(px, 0, -0.75, () => { pallet(c, 1.15, 1.5); for (let y = 0; y < 4; y++) for (const z of [-0.5, 0, 0.5]) if (!(y === 3 && z > 0)) L.at((c.rnd() - 0.5) * 0.05, 0.118 + y * 0.155, z, { ry: (y % 2 ? Math.PI : 0) + (c.rnd() - 0.5) * 0.08 }, () => sack(c, 0.98, 0.17, 0.47)); }); c.solid(px, -0.75, 0.65, 0.82);
    L.at(px, 0, 0.75, () => { L.lathe(S.sack, soft([[0, 0], [0.24, 0.01], [0.28, 0.1], [0.265, 0.4], [0.235, 0.56], [0.27, 0.6], [0.29, 0.57], [0.285, 0.52]], 0.05), 0, 0, 0, { n: 28 }); L.lathe(lab.white, [[0.24, 0.5], [0.15, 0.545], [0.05, 0.575], [0, 0.58]], 0, 0, 0, { n: 24 }); L.lathe(S.bright, soft([[0.045, 0], [0.05, 0.02], [0.05, 0.16]], 0.01), 0.05, 0.55, 0.03, { n: 18, rot: [1.1, 0, 0.5] }); L.rod(S.wood, [0.03, 0.55, 0.01], [-0.06, 0.63, -0.1], 0.013); }); c.round(px, 0.75, 0.34);
  },

  /* Ember Reach: work got out of a gas, and the heat that paid for it. */
  engine(c) {
    const { L, S, lab, X, room } = c, xa = -3.4, xb = 3.4, bz = worktop(c, xa, xb);
    // THE BOMB, by its pail: the pail in its lagged jacket with the lid off, the stirrer's motor, the thermometer with its glass; the bomb and its head beside.
    L.at(-2.6, T, bz - 0.02, () => {
      L.lathe(S.insul, soft([[0, 0], [0.19, 0], [0.195, 0.02], [0.195, 0.34], [0.165, 0.35], [0.16, 0.04], [0, 0.03]], 0.01), 0, 0, 0, { n: 38 }); for (const y of [0.05, 0.3]) L.lathe(S.dark, [[0.1955, y - 0.012], [0.1985, y - 0.012], [0.1985, y + 0.012], [0.1955, y + 0.012]], 0, 0, 0, { n: 38 }); L.lathe(S.bright, soft([[0.12, 0.04], [0.142, 0.06], [0.142, 0.315], [0.148, 0.32]], 0.008), 0, 0, 0, { n: 34 }); L.lathe(lab.water, [[0.14, 0.27], [0, 0.2705]], 0, 0, 0, { n: 30 });
      L.lathe(lab.nickel, soft([[0, 0.05], [0.05, 0.05], [0.054, 0.06], [0.054, 0.19], [0.062, 0.195], [0.062, 0.232], [0.03, 0.245], [0, 0.245]], 0.006), 0, 0, 0, { n: 28 }); for (const s of [-1, 1]) L.bent(lab.rubber, [[s * 0.02, 0.245, 0], [s * 0.03, 0.34, 0], [s * 0.1, 0.4, -0.05], [s * 0.2, 0.3, -0.16], [s * 0.24, 0.02, -0.2]], 0.004, 6, 24);
      L.at(0.09, 0.1, 0.02, () => thermometer(c, 0.6, 0.0055)); L.rod(lab.nickel, [-0.1, 0.08, 0.03], [-0.1, 0.46, 0.03], 0.0035); L.lathe(S.caseDark, soft([[0, 0.45], [0.036, 0.45], [0.04, 0.47], [0.04, 0.55], [0, 0.56]], 0.006), -0.1, 0, 0.03, { n: 20 }); L.at(0, 0, -0.22, () => { L.stand(0.8, { w: 0.2, d: 0.1 }); }); L.rod(lab.nickel, [0, 0.51, -0.22], [-0.09, 0.51, 0.02], 0.006);
    });
    L.at(-1.95, T, bz + 0.05, () => { const P = [[0, 0], [0.05, 0], [0.056, 0.01], [0.056, 0.15], [0.05, 0.15], [0.044, 0.02], [0, 0.02]]; L.lathe(lab.nickel, soft(P, 0.004), 0, 0, 0, { n: 28 }); for (let i = 0; i < 5; i++) L.ring(lab.nickel, 0.0565, 0.0016, 0, 0.12 + i * 0.006, 0, [H, 0, 0], TAU, 28); });
    L.at(-1.74, T, bz + 0.05, () => { L.ring(S.dark, 0.05, 0.005, 0, 0.1, 0, [H, 0, 0], TAU, 24); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; L.rod(S.dark, [Math.cos(a) * 0.05, 0.1, Math.sin(a) * 0.05], [Math.cos(a) * 0.06, 0, Math.sin(a) * 0.06], 0.004); } L.lathe(lab.nickel, soft([[0, 0.098], [0.056, 0.098], [0.058, 0.128], [0.02, 0.14], [0.016, 0.17], [0, 0.172]], 0.004), 0, 0, 0, { n: 28 }); for (const s of [-1, 1]) L.rod(lab.nickel, [s * 0.018, 0.1, 0], [s * 0.018, 0.02, 0], 0.0022, 6); L.ring(lab.nickel, 0.014, 0.0016, 0.004, 0.03, 0, [H, 0, 0], TAU, 14); });
    // The press that pinches the pellets out, and the pellets.
    L.at(-1.35, T, bz - 0.04, () => { L.slab(S.dark, 0.2, 0.03, 0.2, 0, 0.015, 0, 0.006); for (const s of [-1, 1]) L.rod(S.bright, [s * 0.07, 0.03, 0], [s * 0.07, 0.34, 0], 0.01, 12); L.slab(S.dark, 0.2, 0.05, 0.08, 0, 0.35, 0, 0.008); L.rod(S.bright, [0, 0.16, 0], [0, 0.48, 0], 0.014, 14); for (let i = 0; i < 12; i++) L.ring(S.bright, 0.0143, 0.0018, 0, 0.27 + i * 0.012, 0, [H, 0, 0], TAU, 14); L.rod(S.bright, [-0.16, 0.48, 0], [0.16, 0.48, 0], 0.009, 10); for (const s of [-1, 1]) L.ball(S.dark, 0.02, s * 0.16, 0.48, 0); L.lathe(S.bright, soft([[0.012, 0.03], [0.034, 0.03], [0.034, 0.12], [0.012, 0.12]], 0.004), 0, 0, 0, { n: 20 }); });
    L.at(-1.05, T, bz + 0.13, () => { L.basin(0.05); for (let i = 0; i < 6; i++) L.lathe(lab.white, soft([[0, 0], [0.007, 0], [0.007, 0.007], [0, 0.007]], 0.001), Math.cos(i) * 0.02, 0.012 + (i % 2) * 0.006, Math.sin(i) * 0.02, { n: 12 }); });
    // WORK TO HEAT: a weight falling on a cord turns paddles in a lagged can.
    L.at(0.1, T, bz - 0.04, () => {
      L.board(0.9, 0.03, 0.34, 0, 0.015, 0, { grain: 'x' }); L.lathe(S.copper, soft([[0, 0.032], [0.1, 0.032], [0.104, 0.04], [0.104, 0.26], [0.085, 0.27], [0.012, 0.275]], 0.006), 0, 0, 0, { n: 34 }); L.lathe(S.insul, soft([[0.106, 0.034], [0.128, 0.034], [0.128, 0.2], [0.106, 0.2]], 0.006), 0, 0, 0, { n: 34 }); L.rod(S.bright, [0, 0.2, 0], [0, 0.56, 0], 0.008, 12); L.lathe(S.wood, soft([[0, 0.38], [0.044, 0.38], [0.036, 0.4], [0.036, 0.45], [0.044, 0.47], [0, 0.47]], 0.004), 0, 0, 0, { n: 24 }); for (let i = 0; i < 6; i++) L.ring(lab.cork, 0.038, 0.0028, 0, 0.405 + i * 0.008, 0, [H, 0, 0], TAU, 22);
      for (const s of [-1, 1]) { L.board(0.035, 0.6, 0.035, s * 0.4, 0.33, 0, { grain: 'y' }); L.lathe(lab.brass, soft([[0, -0.01], [0.05, -0.01], [0.044, 0], [0.05, 0.01], [0, 0.01]], 0.002), s * 0.42, 0.62, 0.03, { n: 24, rot: [H, 0, 0] }); L.rod(lab.cork, [s * 0.037, 0.43, 0], [s * 0.4, 0.665, 0.03], 0.0022, 5); const y = s < 0 ? 0.3 : 0.36; L.rod(lab.cork, [s * 0.467, 0.62, 0.03], [s * 0.467, y, 0.03], 0.0022, 5); L.lathe(S.dark, soft([[0, y - 0.16], [0.032, y - 0.16], [0.032, y - 0.04], [0.008, y - 0.02], [0.006, y], [0, y]], 0.004), s * 0.467, 0, 0.03, { n: 20 }); } L.board(0.86, 0.035, 0.05, 0, 0.6, 0, { grain: 'x' });
      L.at(0.06, 0.12, 0.05, () => thermometer(c, 0.34));
    });
    L.at(0.95, T, bz + 0.14, { ry: -0.15 }, () => L.notebook()); for (let i = 0; i < 4; i++) L.at(1.35 + i * 0.2, T, bz - 0.1, () => L.bottle({ h: 0.24, kind: i % 2 ? 'amber' : 'clear', of: lab.straw, full: 0.6 })); L.at(2.45, T, bz - 0.02, { s: 0.7 }, () => L.cased(0, 0, 0)); L.at(3.05, T, bz + 0.1, () => L.open('beaker', 0.14, { of: lab.water, level: 0.5 }));
    // THE ENGINE, right: a cylinder on a cast bed, its rod, crosshead and crank, a flywheel as tall as a man's chest turned by what the gas gave up.
    const ex = room.x1 - 1.45, ez = 0.15; L.at(ex, 0, ez, { ry: H }, () => {
      L.slab(S.masonry, 2.9, 0.24, 0.9, 0, 0.12, 0, 0.02); L.slab(S.green, 2.6, 0.16, 0.5, 0, 0.32, 0, 0.03); L.slab(S.green, 1.0, 0.22, 0.36, -0.75, 0.5, 0, 0.03);
      L.lathe(S.green, soft([[0, -0.42], [0.21, -0.42], [0.21, -0.37], [0.165, -0.36], [0.165, 0.36], [0.21, 0.37], [0.21, 0.42], [0, 0.42]], 0.012), -0.75, 0.76, 0, { n: 36, rot: [0, 0, H] }); for (const s of [-1, 1]) for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; L.lathe(S.bright, [[0.013, 0], [0.013, 0.016], [0, 0.017]], -0.75 + s * 0.42, 0.76 + Math.sin(a) * 0.186, Math.cos(a) * 0.186, { n: 6, rot: [0, 0, -s * H] }); }
      for (const x of [-0.95, -0.55]) L.lathe(S.insul, soft([[0.166, -0.13], [0.185, -0.13], [0.185, 0.13], [0.166, 0.13]], 0.006), x, 0.76, 0, { n: 32, rot: [0, 0, H] });
      L.rod(S.bright, [-0.35, 0.76, 0], [0.2, 0.76, 0], 0.024, 16); L.slab(S.dark, 0.16, 0.18, 0.14, 0.24, 0.76, 0, 0.012); for (const y of [0.655, 0.865]) L.slab(S.bright, 0.62, 0.03, 0.12, 0.2, y, 0, 0.006); for (const x of [-0.08, 0.48]) for (const s of [-1, 1]) L.slab(S.dark, 0.05, 0.46, 0.03, x, 0.64, s * 0.07, 0.006);
      const cr = [0.98, 0.76]; L.rod(S.bright, [0.24, 0.76, 0.1], [cr[0] - 0.1, cr[1] + 0.17, 0.1], 0.026, 14, 0.032); L.lathe(S.dark, soft([[0, -0.035], [0.055, -0.035], [0.055, 0.035], [0, 0.035]], 0.006), cr[0] - 0.1, cr[1] + 0.17, 0.1, { n: 20, rot: [H, 0, 0] }); L.slab(S.dark, 0.1, 0.32, 0.05, cr[0] - 0.05, cr[1] + 0.07, 0.045, 0.02, [0, 0, 0.53]); L.rod(S.bright, [cr[0], cr[1], -0.42], [cr[0], cr[1], 0.08], 0.036, 18);
      L.slab(S.green, 0.26, 0.42, 0.16, cr[0], 0.6, -0.06, 0.03); L.lathe(lab.brass, soft([[0.037, -0.09], [0.07, -0.09], [0.07, 0.09], [0.037, 0.09]], 0.006), cr[0], cr[1], -0.06, { n: 22, rot: [H, 0, 0] });
      const R = 0.62; L.ring(S.dark, R, 0.045, cr[0], cr[1], -0.32, [0, 0, 0], TAU, 60); L.lathe(S.dark, soft([[R - 0.05, -0.055], [R + 0.04, -0.055], [R + 0.04, 0.055], [R - 0.05, 0.055]], 0.008), cr[0], cr[1], -0.32, { n: 60, rot: [H, 0, 0] }); L.lathe(S.dark, soft([[0.036, -0.08], [0.1, -0.08], [0.1, 0.08], [0.036, 0.08]], 0.01), cr[0], cr[1], -0.32, { n: 26, rot: [H, 0, 0] }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.2; L.rod(S.dark, [cr[0] + Math.cos(a) * 0.09, cr[1] + Math.sin(a) * 0.09, -0.32], [cr[0] + Math.cos(a) * (R - 0.03), cr[1] + Math.sin(a) * (R - 0.03), -0.32], 0.03, 10, 0.022); }
      L.rod(lab.brass, [-0.75, 0.92, 0], [-0.75, 1.05, 0], 0.014); L.at(-0.75, 1.13, 0.02, () => L.dial(0.09, { needle: 0.7 })); for (const x of [-1.05, -0.45]) { L.rod(lab.brass, [x, 0.9, 0.08], [x, 1.0, 0.1], 0.012); L.lathe(lab.glass, soft([[0, 0], [0.028, 0], [0.028, 0.07], [0, 0.08]], 0.006), x, 0.99, 0.1, { n: 16 }); L.lathe(lab.straw, [[0, 0.003], [0.025, 0.004], [0.025, 0.045], [0, 0.046]], x, 0.99, 0.1, { n: 14 }); L.lathe(lab.brass, soft([[0, 0.072], [0.03, 0.072], [0.03, 0.088], [0, 0.092]], 0.003), x, 0.99, 0.1, { n: 16 }); }
      for (const [x, z] of [[-1.2, 0.2], [-1.2, -0.2], [1.2, 0.2], [1.2, -0.2]]) { L.rod(S.bright, [x, 0.38, z], [x, 0.45, z], 0.013, 8); L.lathe(S.bright, [[0.024, 0.4], [0.024, 0.42], [0, 0.421]], x, 0, z, { n: 6 }); }
    }); c.solid(ex, ez, 0.62, 1.5);
    // THE LAGGED CYLINDER, left: nothing gets in or out as heat; the piston is let up a notch at a time by lifting weights off it.
    const lx = room.x0 + 1.05; L.at(lx, 0, -0.35, { ry: H }, () => {
      L.slab(S.masonry, 1.1, 0.3, 1.0, 0, 0.15, 0, 0.02); L.lathe(S.dark, soft([[0, 0.3], [0.42, 0.3], [0.42, 0.35], [0, 0.35]], 0.008), 0, 0, 0, { n: 40 }); L.lathe(S.insul, soft([[0.3, 0.35], [0.36, 0.36], [0.36, 1.42], [0.3, 1.44]], 0.02), 0, 0, 0, { n: 40 }); for (const y of [0.5, 0.9, 1.3]) { L.lathe(S.bright, [[0.361, y - 0.018], [0.365, y - 0.018], [0.365, y + 0.018], [0.361, y + 0.018]], 0, 0, 0, { n: 40 }); L.slab(S.dark, 0.06, 0.05, 0.03, 0, y, 0.372, 0.004); }
      L.lathe(S.bright, soft([[0.245, 0.36], [0.27, 0.36], [0.27, 1.5], [0.34, 1.505], [0.34, 1.54], [0.245, 1.54]], 0.006), 0, 0, 0, { n: 40 }); L.lathe(S.dark, soft([[0, 1.28], [0.244, 1.28], [0.244, 1.34], [0, 1.34]], 0.006), 0, 0, 0, { n: 36 }); L.rod(S.bright, [0, 1.34, 0], [0, 1.98, 0], 0.028, 18); L.lathe(S.dark, soft([[0, 1.84], [0.24, 1.84], [0.24, 1.87], [0, 1.87]], 0.006), 0, 0, 0, { n: 34 });
      for (let i = 0; i < 4; i++) L.lathe(S.dark, soft([[0.03, 1.872 + i * 0.056], [0.19, 1.872 + i * 0.056], [0.19, 1.922 + i * 0.056], [0.03, 1.922 + i * 0.056]], 0.006), 0, 0, 0, { n: 34 }); for (const s of [-1, 1]) L.rod(S.bright, [s * 0.4, 0.34, 0], [s * 0.4, 2.3, 0], 0.02, 14); L.slab(S.dark, 0.94, 0.06, 0.12, 0, 2.3, 0, 0.012);
      for (const [y, q] of [[0.7, 0.9], [1.12, -0.5]]) { L.rod(lab.brass, [0.12, y, 0.33], [0.12, y, 0.42], 0.012); L.at(0.12, y, 0.44, () => L.dial(0.08, { needle: q })); } for (let i = 0; i < 3; i++) L.lathe(S.dark, soft([[0.03, i * 0.056], [0.19, i * 0.056], [0.19, i * 0.056 + 0.05], [0.03, i * 0.056 + 0.05]], 0.006), 0.4, 0.302, 0.3, { n: 30, rot: [0, 0, 0] });
    }); c.solid(lx, -0.35, 0.58, 0.62);
    // Oxygen for the bomb.
    against(c, -1, 1.35, () => chained(c, [{ paint: S.green, band: S.white, reg: true }, { paint: S.green, band: S.white }, { paint: S.dark }])); block(c, -1, 1.35, 0.56, 0.42);
  },

  /* Ember Reach: what holds a salt together, and what water pays to pull it apart. */
  crystal(c) {
    const { L, S, lab, X, room } = c, xa = -4.4, xb = 4.4, bz = worktop(c, xa, xb);
    /** Balls on brass rods, `n` to an edge, `a` apart. `body`: one more in the middle of every cube. */
    const lattice = (n, a, { A, B, ra, rb, body = false }) => {
      const at = (i, j, k) => [(i - (n - 1) / 2) * a, 0.05 + ra + j * a, (k - (n - 1) / 2) * a]; L.board(n * a + 0.06, 0.03, n * a + 0.06, 0, 0.015, 0, { grain: 'x' }); for (const s of [-1, 1]) for (const t of [-1, 1]) L.rod(lab.brass, [s * (n - 1) / 2 * a, 0.03, t * (n - 1) / 2 * a], [s * (n - 1) / 2 * a, 0.05 + ra * 0.5, t * (n - 1) / 2 * a], 0.004, 8);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) { const p = at(i, j, k), odd = !body && (i + j + k) % 2; ball(odd ? B : A, odd ? rb : ra, p); for (const q of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) if (i + q[0] < n && j + q[1] < n && k + q[2] < n) L.rod(lab.brass, p, at(i + q[0], j + q[1], k + q[2]), 0.0032, 6); if (body && i < n - 1 && j < n - 1 && k < n - 1) { const m = at(i + 0.5, j + 0.5, k + 0.5); ball(B, rb, m); for (const [x, y, z] of [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1]]) L.rod(lab.brass, m, at(i + x, j + y, k + z), 0.0026, 5); } }
    };
    const ball = (mat, r, p) => L.add(mat, new THREE.SphereGeometry(r, 14, 9), ...p);
    L.at(-3.75, T, bz - 0.02, { ry: 0.3 }, () => lattice(4, 0.115, { A: X.ballGreen, B: X.ballGrey, ra: 0.036, rb: 0.022 }));
    L.at(-2.95, T, bz - 0.02, { ry: -0.25 }, () => lattice(3, 0.15, { A: X.ballGreen, B: X.ballViolet, ra: 0.036, rb: 0.034, body: true }));
    L.at(-2.25, T, bz - 0.02, { ry: 0.45 }, () => lattice(3, 0.1, { A: X.ballRed, B: X.ballGrey, ra: 0.03, rb: 0.016 }));
    // CUPS: two nested, a lid with a thermometer and a wire stirrer through it, the weighed salt waiting by each.
    for (const [i, x] of [-1.45, -0.95, -0.45].entries()) { L.at(x, T, bz - 0.06, () => { for (const q of [0, 1]) L.lathe(lab.white, soft([[0, 0.004 + q * 0.012], [0.032 - q * 0.002, 0.004 + q * 0.012], [0.046 - q * 0.002, 0.13 + q * 0.008], [0.05 - q * 0.002, 0.134 + q * 0.008]], 0.004), 0, 0, 0, { n: 28 }); L.lathe(lab.white, soft([[0, 0.143], [0.052, 0.143], [0.052, 0.15], [0, 0.152]], 0.003), 0, 0, 0, { n: 28 }); L.at(0.012, 0.03, 0, () => thermometer(c, 0.34)); L.bent(lab.nickel, [[-0.018, 0.04, 0], [-0.018, 0.2, 0], [-0.03, 0.23, 0], [-0.05, 0.23, 0]], 0.0016, 5, 14); }); L.at(x, T, bz + 0.15, () => L.basin(0.045, { of: [lab.white, X.saltPink, lab.blueSalt][i] })); }
    L.at(0.15, T, bz + 0.12, { ry: 0.12 }, () => L.notebook());
    // A salt boiled down in its basin over a flame, crystals standing round the rim; one great cube grown on a thread in its jar.
    L.at(0.75, T, bz - 0.04, () => { L.tripod(0.18, 0.07); L.bunsen({ h: 0.13 }); L.at(0, 0.184, 0, () => L.basin(0.085, { of: lab.white })); }); L.at(1.25, T, bz - 0.05, () => { L.open('beaker', 0.24, { of: lab.water, level: 0.75, marks: false }); L.rod(lab.glass, [-0.13, 0.244, 0], [0.13, 0.244, 0], 0.005); L.rod(lab.cork, [0, 0.243, 0], [0, 0.12, 0], 0.0012, 4); L.slab(X.ice, 0.055, 0.055, 0.055, 0, 0.095, 0, 0.003, [0, 0.5, 0]); });
    for (let i = 0; i < 4; i++) L.at(1.65 + i * 0.22, T, bz - 0.08, { ry: i * 0.8 }, () => { const s = [0.09, 0.07, 0.11, 0.06][i]; for (let k = 0; k < 5; k++) L.slab(i % 2 ? X.ballViolet : X.ice, s * (1 - k * 0.13), s * (1 - k * 0.13), s * (1 - k * 0.13), (c.rnd() - 0.5) * s, s * 0.45 * (1 - k * 0.1), (c.rnd() - 0.5) * s, 0.002, [0, c.rnd() * 3, 0]); });
    L.at(2.8, T, bz - 0.06, () => L.balance({ w: 0.5, tilt: -0.015, left: () => L.weight(0.009), right: () => L.basin(0.034, { of: lab.white }) })); L.at(3.36, T, bz + 0.08, { ry: -0.2 }, () => L.weights([1])); L.at(3.75, T, bz - 0.1, () => L.washBottle(0.25)); L.at(4.05, T, bz, () => L.mortar(0.065, lab.white));
    // THE SALTS, left: rack on rack of jars, each its own colour.
    const salts = [lab.white, lab.white, lab.blueSalt, X.saltPink, lab.white, X.saltGreen, lab.yellow, X.saltOrange, X.saltViolet];
    against(c.lite, -1, 0.05, () => rack(c.lite, 2.6, (j, x) => { if (c.rnd() < 0.12) return; c.lite.L.bottle({ h: 0.25 + (j % 2) * 0.03, of: salts[Math.floor(c.rnd() * salts.length)], powder: true, full: 0.45 + c.rnd() * 0.4, stop: c.rnd() < 0.5 ? 'glass' : 'cork' }); }, { step: 0.17 })); block(c, -1, 0.05, 1.35, 0.46);
    // THE SPLIT CASK, right: its staves sprung, the salt run out of it in a fan; sacks of the same on a pallet behind.
    const kx = room.x1 - 0.95; L.at(kx, 0, 0.95, () => {
      for (let k = 0; k < 18; k++) { const a = k / 18 * TAU, gap = k === 10 || k === 11; L.at(0, 0, 0, { ry: a }, () => L.board(0.112, 0.86, 0.024, 0, 0.43, 0.32 + (gap ? 0.07 : 0), { grain: 'y', rot: [gap ? 0.16 : 0, 0, 0] })); } for (const y of [0.1, 0.76]) L.ring(S.dark, 0.338, 0.006, 0, y, 0, [H, 0, 0], TAU, 40); L.lathe(lab.white, [[0.3, 0.66], [0.2, 0.73], [0.08, 0.77], [0, 0.775]], 0, 0, 0, { n: 26 });
      const g = new THREE.CircleGeometry(0.62, 30, 0, TAU), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y) / 0.62, wob = 1 + 0.14 * Math.sin(Math.atan2(y, x) * 5); p.setXYZ(i, x * wob, (1 - r) * 0.3 + 0.004, y * wob); } g.setIndex(Array.from(g.index.array).reduce((o, v, i, a) => (i % 3 ? o : [...o, a[i], a[i + 2], a[i + 1]]), [])); g.computeVertexNormals(); L.add(lab.white, g, Math.sin(10.5 / 18 * TAU) * 0.52, 0, Math.cos(10.5 / 18 * TAU) * 0.52);
    }); c.round(kx, 0.85, 0.75);
    L.at(kx, 0, -0.75, () => { pallet(c, 1.2, 1.1); for (let y = 0; y < 4; y++) for (const z of [-0.26, 0.26]) if (!(y === 3 && z > 0)) L.at((c.rnd() - 0.5) * 0.05, 0.118 + y * 0.155, z, { ry: (y % 2 ? Math.PI : 0) + (c.rnd() - 0.5) * 0.08 }, () => sack(c, 1.02, 0.17, 0.5)); }); c.solid(kx, -0.75, 0.66, 0.6);
  },

  /* Brinewire: counting electrons out of a burette. */
  titrate(c) {
    const { L, S, lab, X, room } = c, xa = room.x0 + 1.0 < -4.4 ? -4.4 : -4.0, xb = -xa, bz = worktop(c, xa, xb);
    // FIVE BURETTES of the purple solution, each over its flask on a white tile; the last flask has just kept a blush.
    for (let i = 0; i < 5; i++) L.at(xa + 0.55 + i * 0.55, T, bz - 0.1, () => {
      L.stand(0.92, { w: 0.17, d: 0.25 }); for (const y of [0.42, 0.7]) L.clamp(y, 0.115, 0.0095); L.at(0, 0.24, 0.115, () => L.burette(0.66, { of: X.purple, level: 0.9 - i * 0.15 })); L.slab(lab.china, 0.15, 0.009, 0.15, 0, 0.0265, 0.125, 0.002); L.at(0, 0.031, 0.115, () => L.open('conical', 0.17, { of: [lab.pale, lab.water, lab.water, lab.straw, X.blush][i], level: 0.34 })); L.at(0, 0.892, 0.115, () => L.funnel(0.026));
    });
    L.at(xa + 3.2, T, bz + 0.1, { ry: 0.18 }, () => L.notebook()); L.at(xa + 3.3, T, bz - 0.17, () => L.washBottle(0.25));
    // THE METALS' TINTS in one row of stoppered flasks: the same metal, a different colour for every electron given up.
    for (let i = 0; i < 5; i++) L.at(0.25 + i * 0.25, T, bz - 0.1, { ry: i }, () => L.open('volumetric', 0.34, { of: [X.gold, lab.blue, X.chrome, X.saltViolet && X.purple, X.orange][i], level: 0.86, stopper: true }));
    for (const [i, x] of [0.3, 0.62, 0.94].entries()) L.at(x, T, bz + 0.17, () => L.basin(0.05, { of: [X.saltGreen, X.saltOrange, X.saltViolet][i] })); L.at(1.75, T, bz + 0.06, () => L.tubeRack(8, [X.gold, lab.blue, X.chrome, X.purple, X.orange, lab.straw, lab.water, null].map(of => (of ? { of, level: 0.45 } : {}))));
    L.at(2.25, T, bz - 0.08, () => { L.tripod(0.17); L.bunsen({ h: 0.13, hose: [[0.05, 0.02, -0.12], [0.2, 0.012, -0.18]] }); L.at(0, 0.172, 0, () => L.open('conical', 0.18, { of: X.blush, level: 0.35 })); }); L.at(2.7, T, bz - 0.06, () => L.cylinder(0.3, { of: lab.water, level: 0.5 })); for (let i = 0; i < 4; i++) L.at(2.95 + i * 0.2, T, bz - 0.12 + (i % 2) * 0.08, () => L.bottle({ h: 0.24, kind: 'amber', of: X.purple }));
    // WASTE, right: carboys on a two-tier stand, what came out of the flasks sorted by what is in it.
    against(c, 1, -0.05, () => { const w = 2.3; for (const x of [-w / 2, 0, w / 2]) for (const z of [0.05, 0.62]) L.board(0.06, 1.12, 0.06, x, 0.56, z, { grain: 'y' }); for (const y of [0.16, 0.98]) { for (let i = 0; i < 4; i++) L.board(w + 0.08, 0.03, 0.13, 0, y, 0.12 + i * 0.145, { grain: 'x' }); L.board(w, 0.08, 0.025, 0, y - 0.04, 0.645, { grain: 'x' }); } [X.orange, lab.straw, X.chrome, lab.pale].forEach((of, i) => L.at(-0.84 + i * 0.56, 0.175, 0.335, () => carboy(c, of, 0.5 + (i % 3) * 0.2))); [lab.straw, null, X.gold, X.blush].forEach((of, i) => L.at(-0.84 + i * 0.56, 0.995, 0.335, () => carboy(c, of, 0.8 - i * 0.12))); }); block(c, 1, -0.05, 1.22, 0.7);
    // REAGENTS, left.
    const stock = [X.purple, X.orange, lab.water, lab.straw, X.gold]; against(c.lite, -1, 0.05, () => rack(c.lite, 2.3, j => { if (c.rnd() < 0.1) return; const dark = c.rnd() < 0.55; c.lite.L.bottle({ h: 0.24 + (j % 2) * 0.04, kind: dark ? 'amber' : 'clear', of: stock[Math.floor(c.rnd() * stock.length)], full: 0.4 + c.rnd() * 0.45 }); }, { step: 0.17 })); block(c, -1, 0.05, 1.2, 0.46);
    for (const [x, m, s] of [[xa + 1.0, X.purple, 3], [2.0, X.orange, 6]]) L.at(x, T + 0.0014, bz + 0.22, () => L.spill(m, 0.04, s));
  },

  /* Brinewire: cells that are charged, sealed, fed and lit. */
  battery(c) {
    const { L, S, lab, X, room } = c, xa = room.x0 + 1.0 < -4.4 ? -4.4 : -4.0, xb = -xa, bz = worktop(c, xa, xb);
    // LEAD CELLS in glass jars, joined post to post, on a tarred stand down the left wall: grey plates and brown by turns.
    const cell = () => {
      const w = 0.3, d = 0.24, h = 0.38; for (const s of [-1, 1]) { L.slab(lab.glass, w, h, 0.007, 0, h / 2, s * d / 2, 0); L.slab(lab.glass, 0.007, h, d, s * w / 2, h / 2, 0, 0); } L.slab(lab.glass, w, 0.01, d, 0, 0.005, 0, 0); L.slab(lab.water, w - 0.016, 0.27, d - 0.016, 0, 0.147, 0, 0);
      for (let i = 0; i < 9; i++) L.slab(i % 2 ? X.oxide : X.lead, 0.011, 0.25, d - 0.05, -0.112 + i * 0.028, 0.155, 0, 0.002); for (const s of [-1, 1]) { L.slab(X.lead, 0.25, 0.018, 0.022, 0, 0.3, s * 0.07, 0.004); for (let i = 0; i < 9; i++) if ((i % 2 ? 1 : -1) === s) L.slab(X.lead, 0.01, 0.03, 0.02, -0.112 + i * 0.028, 0.288, s * 0.07, 0.002); L.rod(X.lead, [s * 0.09, 0.3, s * 0.07], [s * 0.09, 0.43, s * 0.07], 0.013, 12); }
    };
    against(c, -1, -0.05, () => {
      const w = 2.5; for (const x of [-w / 2, 0, w / 2]) for (const z of [0.05, 0.5]) L.board(0.07, 1.12, 0.07, x, 0.56, z, { grain: 'y' }); for (const y of [0.34, 1.0]) { for (let i = 0; i < 3; i++) L.board(w + 0.08, 0.035, 0.14, 0, y, 0.12 + i * 0.155, { grain: 'x' }); for (let i = 0; i < 6; i++) { const x = -w / 2 + 0.22 + i * 0.412; L.at(x, y + 0.018, 0.275, cell); if (i < 5) L.slab(X.lead, 0.26, 0.012, 0.03, x + 0.206, y + 0.45, 0.275, 0.003, [0, 0.5, 0]); } }
      L.bent(lab.rubber, [[-1.12, 1.45, 0.2], [-1.2, 1.62, 0.1], [-1.24, 1.9, 0.03], [-1.24, 2.2, 0.02]], 0.011, 8, 22); L.bent(lab.gum, [[1.1, 1.45, 0.35], [1.24, 1.6, 0.2], [1.28, 1.9, 0.03], [1.28, 2.2, 0.02]], 0.011, 8, 22); L.board(0.7, 0.42, 0.03, 0, 1.92, 0.03, { grain: 'x' }); for (const s of [-1, 1]) L.at(s * 0.18, 1.94, 0.055, () => L.dial(0.12, { needle: s * 0.5 }));
    }); block(c, -1, -0.05, 1.32, 0.56);
    // Dry cells sawn down their middles and stood in blocks: the can, the black paste, the rod; then the button and the flat one.
    for (const [i, x] of [xa + 0.45, xa + 0.85, xa + 1.25].entries()) L.at(x, T, bz - 0.02, { ry: 0.12 - i * 0.12 }, () => {
      const h = 0.28 - i * 0.03, r = 0.07 - i * 0.008, half = (mat, a, b, y0, y1) => { const g = new THREE.LatheGeometry([[a, y0], [b, y0], [b, y1], [a, y1], [a, y0]].map(p => new THREE.Vector2(Math.max(1e-4, p[0]), p[1])), 24, H, Math.PI); L.add(mat, g); }; L.board(r * 2.9, 0.04, r * 1.9, 0, 0.02, -r * 0.35, { grain: 'x' });
      half([X.zinc, S.bright, S.bright][i], r - 0.005, r, 0.04, 0.04 + h); half([X.zinc, S.bright, S.bright][i], 0, r, 0.036, 0.044); half([X.carbon, X.oxide, X.oxide][i], r * 0.3, r - 0.012, 0.055, 0.02 + h); half(lab.sheet, r - 0.012, r - 0.005, 0.046, 0.03 + h); half([X.carbon, X.zinc, X.zinc][i], 0, r * 0.28, 0.06, 0.05 + h); half(S.dark, 0, r - 0.006, 0.025 + h, 0.036 + h); L.lathe(lab.brass, soft([[0, 0.05 + h], [0.014, 0.05 + h], [0.014, 0.062 + h], [0, 0.063 + h]], 0.002), 0, 0, 0, { n: 14 });
    });
    L.at(xa + 1.75, T, bz + 0.12, { ry: 0.1 }, () => L.notebook());
    // THE FUEL CELL: ribbed plates and white membranes bolted between two ends; hydrogen in one side, oxygen the other, water out of the foot, a lamp lit by it.
    L.at(-1.15, T, bz - 0.03, () => {
      L.board(0.9, 0.03, 0.32, 0, 0.015, 0, { grain: 'x' }); for (const s of [-1, 1]) L.slab(S.bright, 0.028, 0.26, 0.24, s * 0.22, 0.18, 0, 0.005); for (let i = 0; i < 19; i++) L.slab(i % 3 === 2 ? lab.white : X.carbon, 0.0195, 0.22, 0.2, -0.195 + i * 0.0217, 0.18, 0, 0.002); for (const a of [-1, 1]) for (const b of [-1, 1]) { L.rod(S.bright, [-0.27, 0.18 + a * 0.115, b * 0.105], [0.27, 0.18 + a * 0.115, b * 0.105], 0.0055, 8); for (const s of [-1, 1]) L.lathe(S.bright, [[0.012, 0], [0.012, 0.01], [0, 0.011]], s * 0.236, 0.18 + a * 0.115, b * 0.105, { n: 6, rot: [0, 0, -s * H] }); }
      for (const [s, m] of [[-1, lab.gum], [1, lab.rubber]]) { L.rod(lab.brass, [s * 0.23, 0.25, 0], [s * 0.3, 0.25, 0], 0.009, 10); L.bent(m, [[s * 0.29, 0.25, 0], [s * 0.4, 0.25, 0.02], [s * 0.52, 0.12, -0.05], [s * 0.66, 0.01, -0.14], [s * 0.78, 0.01, -0.24]], 0.0095, 8, 30); } L.rod(lab.brass, [0.23, 0.1, 0.04], [0.3, 0.1, 0.04], 0.007, 10); L.at(0.35, 0, 0.05, () => L.open('beaker', 0.085, { of: lab.water, level: 0.35 }));
    });
    L.at(-0.2, T, bz + 0.02, () => { L.lathe(S.caseDark, soft([[0, 0], [0.06, 0], [0.06, 0.02], [0.025, 0.03], [0.025, 0.05], [0, 0.05]], 0.004), 0, 0, 0, { n: 24 }); L.lathe(lab.brass, [[0.018, 0.05], [0.018, 0.075]], 0, 0, 0, { n: 18 }); L.lathe(lab.glass, soft([[0.016, 0.074], [0.02, 0.085], [0.042, 0.125], [0.034, 0.16], [0, 0.172]], 0.012), 0, 0, 0, { n: 24 }); for (const s of [-1, 1]) L.rod(lab.nickel, [s * 0.005, 0.07, 0], [s * 0.012, 0.12, 0], 0.0008, 4); L.bent(S.glow || lab.brass, [[-0.012, 0.12, 0], [-0.006, 0.128, 0.004], [0, 0.119, 0], [0.006, 0.128, -0.004], [0.012, 0.12, 0]], 0.0011, 5, 18); });
    // Coated nails and bare: tin, zinc and paint, each scratched, each in its own jar of brine.
    for (let i = 0; i < 4; i++) L.at(0.35 + i * 0.27, T, bz - 0.08, () => { L.open('beaker', 0.2, { of: i ? lab.water : lab.straw, level: 0.62, marks: false }); L.rod(lab.glass, [-0.11, 0.204, 0], [0.11, 0.204, 0], 0.004); L.rod(lab.cork, [0, 0.204, 0], [0, 0.16, 0], 0.001, 4); L.rod([lab.rust, X.zinc, S.bright, S.red][i], [0, 0.03, 0], [0, 0.165, 0], 0.006, 12, 0.006); L.lathe([lab.rust, X.zinc, S.bright, S.red][i], [[0, 0], [0.014, 0], [0.014, 0.004], [0, 0.005]], 0, 0.163, 0, { n: 14 }); L.slab(lab.rust, 0.004, 0.02, 0.0135, 0.0045, 0.1, 0, 0.001); if (!i) L.lathe(lab.rust, [[0.06, 0.009], [0.03, 0.014], [0, 0.016]], 0, 0, 0, { n: 18 }); });
    L.at(1.62, T, bz - 0.05, { s: 0.66 }, () => L.cased(0, 0, 0));
    // A GLAZED PANEL on its trestle under a hooded lamp.
    L.at(2.75, T, bz - 0.06, () => { for (const s of [-1, 1]) { L.board(0.03, 0.42, 0.03, s * 0.33, 0.2, -0.12, { grain: 'y' }); L.board(0.03, 0.03, 0.34, s * 0.33, 0.015, 0, { grain: 'z' }); } L.at(0, 0.24, 0.01, { rot: [-0.62, 0, 0] }, () => { L.slab(S.bright, 0.78, 0.46, 0.022, 0, 0, 0, 0.004); for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const x = -0.31 + i * 0.124, y = -0.14 + j * 0.14; L.slab(X.cell, 0.117, 0.132, 0.003, x, y, 0.0125, 0.001); for (const q of [-0.03, 0.03]) L.slab(lab.nickel, 0.002, 0.132, 0.001, x + q, y, 0.0145, 0); for (let k = 0; k < 7; k++) L.slab(lab.nickel, 0.117, 0.0006, 0.0006, x, y - 0.054 + k * 0.018, 0.0143, 0); } L.slab(lab.glass, 0.76, 0.44, 0.002, 0, 0, 0.018, 0); }); });
    L.at(3.4, T, bz - 0.16, () => { L.lathe(S.dark, soft([[0, 0], [0.09, 0], [0.09, 0.02], [0.014, 0.034], [0.011, 0.1]], 0.006), 0, 0, 0, { n: 26 }); L.bent(S.dark, [[0, 0.08, 0], [0, 0.62, 0], [-0.06, 0.78, 0.03], [-0.24, 0.8, 0.09], [-0.33, 0.76, 0.12]], 0.0105, 10, 32); L.at(-0.36, 0.72, 0.13, { rot: [0.3, 0, 0.35] }, () => { L.lathe(S.green, soft([[0.1, -0.03], [0.095, 0], [0.05, 0.06], [0.025, 0.09], [0, 0.09]], 0.01), 0, 0, 0, { n: 28 }); L.lathe(S.white, [[0.045, 0.055], [0.092, 0], [0.098, -0.029]], 0, 0, 0, { n: 28 }); L.lathe(S.glow || lab.china, soft([[0, -0.035], [0.034, -0.015], [0.03, 0.02], [0.016, 0.05]], 0.01), 0, 0, 0, { n: 20 }); }); });
    // The two gases, right.
    against(c, 1, -0.35, () => chained(c, [{ paint: S.red, reg: true }, { paint: S.red }, { paint: S.green, band: S.white, reg: true }, { paint: S.green, band: S.white }])); block(c, 1, -0.35, 0.72, 0.42);
    // A cell cast in rubber on a barrow of planks, its lid off for topping up; a funnel and the acid carboy.
    against(c, 1, 1.15, () => { L.at(-0.3, 0, 0.36, () => carboy(c, lab.water, 0.8)); L.at(0.3, 0, 0.34, () => { L.board(0.5, 0.05, 0.42, 0, 0.025, 0, { grain: 'x' }); L.slab(lab.rubber, 0.44, 0.24, 0.3, 0, 0.175, 0, 0.012); for (let i = 0; i < 3; i++) L.lathe(lab.rubber, soft([[0, 0], [0.026, 0], [0.026, 0.02], [0, 0.022]], 0.003), -0.13 + i * 0.13, 0.294, 0.04, { n: 16 }); for (const s of [-1, 1]) L.lathe(X.lead, soft([[0, 0], [0.018, 0], [0.015, 0.035], [0, 0.036]], 0.002), s * 0.18, 0.294, -0.08, { n: 14 }); }); }); block(c, 1, 1.15, 0.6, 0.62);
  },

  /* Lodestone: one recipe, more than one thing it can be. */
  tally(c) {
    const { L, S, lab, X, room } = c, xa = -3.5, xb = 3.5, bz = worktop(c, xa, xb, { splash: false });
    /** A model on its peg: the middle, and arms to `ends` (materials) along `dirs`, a bent wire where two ends are one group. */
    const OCT = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]], SQ = OCT.slice(0, 4), ball = (mat, r, p) => L.add(mat, new THREE.SphereGeometry(r, 16, 11), ...p);
    const model = (mid, dirs, ends, claws = []) => L.at(0, 0.24, 0, { rot: [0.18, 0.45, 0.1] }, () => { const R = 0.115; ball(mid, 0.031, [0, 0, 0]); dirs.forEach((d, i) => { const p = d.map(v => v * R); L.rod(lab.brass, [0, 0, 0], p, 0.0052, 10); ball(ends[i], 0.024, p); }); for (const [i, j] of claws) { const a = dirs[i], b = dirs[j], m = a.map((v, k) => (v + b[k]) * R * 0.92); L.bent(lab.nickel, [a.map(v => v * R), m, b.map(v => v * R)], 0.0048, 8, 18); } });
    const peg = fn => { L.board(0.17, 0.028, 0.17, 0, 0.014, 0, { grain: 'x' }); L.rod(lab.brass, [0, 0.028, 0], [0, 0.236, 0], 0.0045, 10); fn(); };
    const N = X.ballBlue, Cl = X.ballGreen, Br = X.ballRed, Co = X.ballGold, Pt = X.ballGrey;
    const set = [[Pt, SQ, [N, Cl, N, Cl]], [Pt, SQ, [N, N, Cl, Cl]], [Co, OCT, [Cl, Cl, N, N, N, N]], [Co, OCT, [Cl, N, Cl, N, N, N]], [Co, OCT, [N, N, N, N, N, N], [[0, 4], [1, 2], [3, 5]]], [Co, OCT, [N, N, N, N, N, N], [[1, 4], [0, 2], [3, 5]]], [Co, OCT, [Br, N, N, N, N, N]]];
    set.forEach((m, i) => L.at(xa + 0.35 + i * 0.36, T, bz - 0.02 + (i % 2) * 0.05, () => peg(() => model(...m))));
    L.at(-0.85, T, bz + 0.16, { ry: 0.15 }, () => L.notebook());
    // SALTS of one recipe that came out two colours, each heap by its solution.
    [[X.saltGreen, X.chrome], [X.saltViolet, X.purple], [X.saltGold, X.gold], [X.saltRose, X.rose]].forEach(([p, q], i) => { L.at(-0.45 + i * 0.32, T, bz - 0.12, () => L.open('conical', 0.17, { of: q, level: 0.4, stopper: true })); L.at(-0.45 + i * 0.32, T, bz + 0.12, () => L.basin(0.055, { of: p })); });
    // THE POLARIMETER: a tube of solution in a trough between two nicols, the lamp at one end, the eye at the other, a divided circle to read.
    L.at(2.15, T, bz - 0.02, () => {
      L.lathe(S.dark, soft([[0, 0], [0.13, 0], [0.13, 0.018], [0.03, 0.04], [0.022, 0.2]], 0.008), 0, 0, 0, { n: 32 }); L.at(0, 0.27, 0, { rot: [0, 0, 0.06] }, () => {
        L.slab(S.dark, 0.7, 0.03, 0.07, 0, -0.045, 0, 0.006); for (const s of [-1, 1]) L.slab(S.dark, 0.6, 0.05, 0.008, 0, -0.012, s * 0.034, 0.003); L.lathe(lab.glass, soft([[0, -0.24], [0.018, -0.24], [0.018, 0.24], [0, 0.24]], 0.002), 0, 0, 0, { n: 22, rot: [0, 0, H] }); L.lathe(X.gold, [[0, -0.23], [0.0155, -0.23], [0.0155, 0.23], [0, 0.23]], 0, 0, 0, { n: 18, rot: [0, 0, H] }); for (const s of [-1, 1]) L.lathe(lab.brass, soft([[0, -0.016], [0.024, -0.016], [0.024, 0.016], [0, 0.016]], 0.002), s * 0.245, 0, 0, { n: 22, rot: [0, 0, H] });
        L.lathe(lab.brass, soft([[0.012, 0.28], [0.03, 0.28], [0.03, 0.42], [0.022, 0.43], [0.022, 0.47], [0.012, 0.47]], 0.004), 0, 0, 0, { n: 24, rot: [0, 0, H] }); L.lathe(lab.brass, soft([[0.012, -0.28], [0.03, -0.28], [0.03, -0.4], [0.02, -0.41], [0.02, -0.5], [0.028, -0.51], [0.012, -0.52]], 0.004), 0, 0, 0, { n: 24, rot: [0, 0, H] }); L.lathe(lab.nickel, soft([[0.028, -0.345], [0.1, -0.345], [0.1, -0.355], [0.028, -0.355]], 0.001), 0, 0, 0, { n: 44, rot: [0, 0, H] }); for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; L.slab(lab.ink, 0.0012, i % 6 ? 0.007 : 0.014, 0.0012, 0.3557, Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0, [a, 0, 0]); } for (const s of [-1, 1]) L.rod(lab.brass, [0.35, s * 0.1, 0], [0.35, s * 0.125, 0], 0.006);
      });
      L.at(-0.66, 0, 0, () => { L.lathe(S.dark, soft([[0, 0], [0.07, 0], [0.07, 0.015], [0.02, 0.03], [0.02, 0.12]], 0.005), 0, 0, 0, { n: 24 }); L.lathe(S.dark, soft([[0.05, 0.12], [0.05, 0.36], [0.03, 0.4], [0.03, 0.43]], 0.008), 0, 0, 0, { n: 24 }); L.lathe(S.dark, [[0.018, 0], [0.018, 0.05]], 0.045, 0.235, 0, { n: 16, rot: [0, 0, -H] }); });
    });
    for (let i = 0; i < 3; i++) L.at(3.0 + i * 0.19, T, bz - 0.1, () => L.bottle({ h: 0.24, of: [X.saltGreen, X.saltViolet, X.saltGold][i], powder: true, full: 0.6 }));
    // THE JARS, left, and the drums they were taken from, right: same mark on the side, not the same thing inside.
    const jars = [X.saltGreen, X.saltViolet, X.saltGold, X.saltRose, X.saltOrange, X.saltPink]; c.lite.L.at(-4.65, 0, -0.1, { ry: H }, () => rack(c.lite, 2.4, j => c.lite.L.bottle({ h: 0.25, of: jars[(j * 2 + Math.floor(c.rnd() * 2)) % 6], powder: true, full: 0.4 + c.rnd() * 0.45, stop: c.rnd() < 0.4 ? 'cork' : 'glass' }), { step: 0.17, ys: [0.3, 0.8, 1.3, 1.8] })); c.solid(-4.44, -0.1, 0.27, 1.25);
    const dx = 4.3; for (const [x, z, m] of [[0, -0.95, S.blue], [0.02, -0.3, S.blue], [0.03, 0.36, S.green], [0.68, -0.62, S.blue], [0.66, 0.05, S.green]]) L.at(dx + x, 0, z, { ry: x * 9 + z }, () => drum(c, m)); L.at(dx + 0.32, 0.892, -0.3, { ry: 0.4 }, () => L.papers(3)); L.at(dx + 0.03, 0.87, 0.36, () => L.basin(0.09, { of: X.saltGreen })); c.solid(dx + 0.33, -0.3, 0.68, 1.0);
  },

  /* Lodestone: the fingerprint of a metal, and two that weigh what they should not. */
  assay(c) {
    const { L, S, lab, X, room } = c, xa = -3.5, xb = 3.5, bz = worktop(c, xa, xb, { splash: false });
    // THE SPECTROSCOPE: a prism on its divided table, the collimator with its slit toward the flask, the telescope swung to the band that is missing.
    L.at(-2.35, T, bz - 0.02, () => {
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; L.rod(S.dark, [0, 0.05, 0], [Math.cos(a) * 0.17, 0.02, Math.sin(a) * 0.17], 0.013, 10); L.lathe(lab.brass, soft([[0, 0], [0.016, 0], [0.012, 0.036], [0.018, 0.04], [0, 0.044]], 0.002), Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17, { n: 16 }); } L.lathe(S.dark, soft([[0, 0.03], [0.04, 0.03], [0.026, 0.09], [0.026, 0.14], [0, 0.14]], 0.006), 0, 0, 0, { n: 24 });
      L.lathe(lab.nickel, soft([[0, 0.14], [0.15, 0.14], [0.15, 0.152], [0, 0.152]], 0.002), 0, 0, 0, { n: 48 }); for (let i = 0; i < 72; i++) { const a = i / 72 * TAU; L.slab(lab.ink, 0.001, 0.0008, i % 6 ? 0.008 : 0.015, Math.sin(a) * 0.138, 0.1525, Math.cos(a) * 0.138, 0, [0, a, 0]); } L.lathe(S.dark, soft([[0, 0.153], [0.06, 0.153], [0.06, 0.165], [0, 0.165]], 0.002), 0, 0, 0, { n: 28 }); L.lathe(lab.glass, [[0, 0.165], [0.045, 0.165], [0.045, 0.24], [0, 0.24]], 0, 0, 0, { n: 3 / 0.75 }); 
      for (const [a, eye] of [[2.75, false], [0.72, true]]) L.at(0, 0.2, 0, { ry: a }, () => { L.rod(S.dark, [0.03, -0.08, 0], [0.24, -0.08, 0], 0.012, 10); L.rod(S.dark, [0.24, -0.08, 0], [0.24, -0.02, 0], 0.012, 10); L.lathe(lab.brass, soft([[0.018, 0.08], [0.027, 0.08], [0.027, 0.12], [0.021, 0.124], [0.021, 0.34], [0.026, 0.345], [0.026, 0.4], [0.012, 0.404]], 0.003), 0, 0, 0, { n: 26, rot: [0, 0, -H] }); if (eye) L.lathe(lab.brass, soft([[0.014, 0.4], [0.014, 0.45], [0.024, 0.455], [0.024, 0.47], [0.008, 0.472]], 0.003), 0, 0, 0, { n: 22, rot: [0, 0, -H] }); else { L.slab(lab.brass, 0.006, 0.07, 0.06, 0.408, 0, 0, 0.002); L.slab(lab.ink, 0.001, 0.034, 0.002, 0.4115, 0, 0, 0); } });
      L.at(-0.5, 0.0, 0.2, () => { L.slab(S.wood, 0.1, 0.1, 0.1, 0, 0.05, 0, 0.004); L.at(0, 0.1, 0, () => L.open('beaker', 0.16, { of: X.rose, level: 0.7 })); });
    });
    L.at(-1.35, T, bz + 0.13, { ry: 0.2 }, () => L.notebook()); [X.rose, lab.blue, X.chrome, X.purple, X.gold].forEach((of, i) => L.at(-0.95 + i * 0.21, T, bz - 0.12, () => L.open('volumetric', 0.31, { of, level: 0.86, stopper: true }))); L.at(-0.45, T, bz + 0.12, () => L.tubeRack(8, [X.rose, X.blush, lab.blue, lab.pale, X.chrome, X.gold, lab.water, null].map(of => (of ? { of, level: 0.45 } : {}))));
    // A gas flame and a platinum wire, a slab of tile to judge a colour on.
    L.at(0.4, T, bz - 0.04, () => { L.bunsen({ h: 0.16, hose: [[0.04, 0.02, -0.14], [0.2, 0.012, -0.2]] }); L.at(0.16, 0, 0.02, () => { L.stand(0.3, { w: 0.09, d: 0.14 }); L.rod(lab.glass, [0, 0.22, 0], [-0.09, 0.22, 0], 0.003); L.rod(lab.nickel, [-0.09, 0.22, 0], [-0.14, 0.22, 0], 0.0007, 4); }); });
    // TWO INGOTS cast in one mould: the same size to a hair, one of them twice the weight; each on its card, a gauge lying across.
    const ingot = mat => { const g = new THREE.CylinderGeometry(0.11, 0.13, 0.075, 4, 1, false, Math.PI / 4); g.scale(1.5, 1, 0.72); g.computeVertexNormals(); L.add(mat, g, 0, 0.0385, 0); L.slab(mat, 0.17, 0.0015, 0.055, 0, 0.0765, 0, 0); };
    for (const [i, x] of [1.05, 1.5].entries()) L.at(x, T, bz - 0.02, () => { L.slab(lab.sheet, 0.36, 0.0012, 0.26, 0, 0.0006, 0, 0); ingot(i ? X.hafnium : X.zirconium); }); L.at(1.27, T, bz + 0.2, { ry: 0.1 }, () => { L.slab(lab.nickel, 0.26, 0.004, 0.018, 0, 0.004, 0, 0.001); L.slab(lab.nickel, 0.012, 0.004, 0.07, -0.12, 0.004, 0.03, 0.001); L.slab(lab.nickel, 0.03, 0.007, 0.07, 0.02, 0.005, 0.03, 0.002); for (let i = 0; i < 20; i++) L.slab(lab.ink, 0.0008, 0.0004, i % 5 ? 0.005 : 0.009, -0.1 + i * 0.01, 0.0063, -0.004, 0); });
    for (let i = 0; i < 5; i++) L.at(2.05 + i * 0.26, T, bz - 0.1 + (i % 2) * 0.07, () => (i % 2 ? L.crucible(0.075, { of: [X.saltGrey, X.saltPink][i >> 1], lid: false }) : L.bottle({ h: 0.24, kind: 'amber' })));
    // THE BALANCE on a slab of its own, right, off the bench and whatever shakes it.
    const wx = 4.35, wz = -0.35; for (const s of [-1, 1]) L.slab(S.masonry, 0.62, 0.78, 0.3, wx, 0.39, wz + s * 0.6, 0.01); L.slab(S.stone, 0.84, 0.09, 1.8, wx, 0.825, wz, 0.016); L.at(wx + 0.06, 0.87, wz - 0.25, { ry: -H }, () => L.balance({ w: 0.6, tilt: 0.045, left: () => { L.weight(0.0115); L.at(0.026, 0, 0.01, () => L.weight(0.009)); }, right: () => L.slab(X.hafnium, 0.03, 0.02, 0.02, 0, 0.01, 0, 0.002) })); L.at(wx - 0.25, 0.87, wz - 0.25, { ry: -H }, () => L.weights([1, 2, 4])); L.at(wx, 0.87, wz + 0.42, { ry: -H + 0.2 }, () => L.notebook()); L.at(wx + 0.2, 0.87, wz + 0.68, () => L.bottle({ h: 0.2, of: X.saltGrey, powder: true })); c.solid(wx, wz, 0.46, 0.94);
    // FOURTEEN OXIDES, left, in the order of their numbers, a dish of each before its jar.
    const ox = [lab.white, X.saltGreen, X.saltPink, X.saltPink, lab.sheet, lab.white, lab.white, X.saltGrey, lab.sheet, lab.yellow, X.saltPink, X.saltGreen, lab.white, lab.white]; let n = 0;
    c.lite.L.at(-4.65, 0, -0.1, { ry: H }, () => rack(c.lite, 2.5, (j, x) => { if (j === 1 || j === 2) { const of = ox[n % 14]; n++; if (n > 14) return; c.lite.L.at(0, 0, -0.05, () => c.lite.L.bottle({ h: 0.27, of, powder: true, full: 0.62 })); c.lite.L.at(0, 0, 0.11, () => c.lite.L.basin(0.042, { of })); } else if (c.rnd() < 0.8) c.lite.L.bottle({ h: 0.24, kind: j ? 'clear' : 'amber', of: j ? X.saltGrey : lab.water, powder: !!j, full: 0.6 }); }, { d: 0.46, step: 0.295, ys: [0.3, 0.82, 1.34, 1.86] })); c.solid(-4.42, -0.1, 0.29, 1.3);
  }
};

/**
 * Furnish a room: its meshes go into the group `g`, one a material, each with the boxes of its parts (`partBoxes`, for `tools/lib/overlap.mjs`). What has only a colour and a shine of its own (china, salts, brass) is drawn as one
 * body that carries both at its corners, every clear liquid as another, so a room is a dozen draws and not thirty.
 */
export function furnish(kind, { g, own, S, lab, extra, solid, round, room, shadows = false, woodLay, seed = 7 }) {
  const bag = new Map(), pools = new Map([[extra.coat, []], [extra.tint, []]]), plain = new Set([...Object.values(lab), ...Object.values(extra)]);
  const boxes = new Map(), keep = (geo, mat) => {
    geo.computeBoundingBox(); const to = !plain.has(mat) || mat.userData.glassEdges ? mat : mat.transparent ? extra.tint : extra.coat; if (!boxes.has(to)) boxes.set(to, []); boxes.get(to).push(geo.boundingBox.clone());
    const n = geo.attributes.position.count; if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); if (geo.index) { const flat = geo.toNonIndexed(); geo.dispose(); geo = flat; }
    if (!plain.has(mat) || mat.userData.glassEdges) { if (!bag.has(mat)) bag.set(mat, []); bag.get(mat).push(geo); return; }
    const count = geo.attributes.position.count, own4 = mat.transparent, C = new Float32Array(count * (own4 ? 4 : 3)), tone = geo.attributes.color, k = mat.color;
    for (let i = 0; i < count; i++) { const q = i * (own4 ? 4 : 3); C[q] = k.r * (tone ? tone.getX(i) : 1); C[q + 1] = k.g * (tone ? tone.getY(i) : 1); C[q + 2] = k.b * (tone ? tone.getZ(i) : 1); if (own4) C[q + 3] = mat.opacity; }
    geo.setAttribute('color', new THREE.BufferAttribute(C, own4 ? 4 : 3));
    if (!own4) { const rm = new Float32Array(count * 2); for (let i = 0; i < count; i++) { rm[i * 2] = mat.roughness; rm[i * 2 + 1] = mat.metalness; } geo.setAttribute('rm', new THREE.BufferAttribute(rm, 2)); }
    pools.get(own4 ? extra.tint : extra.coat).push(geo);
  };
  const mats = { ...lab, timber: S.wood, joinery: S.wood, case: S.case, caseDark: S.caseDark, steelBright: S.bright }, ware = detail => labware({ mats, wood: S.wood, ...(woodLay ? { woodLay } : {}), detail, emit: keep });
  const rnd = rng(seed * 7919 + 13); for (let i = 0; i < 20; i++) rnd();
  // What stands on the racks, dozens of one kind, is turned with fewer sides.
  const c = { L: ware(0.8), S, lab, X: extra, room, solid, round, rnd }; c.lite = { ...c, L: ware(0.45) };
  ROOMS[kind](c);
  for (const [mat, list] of [...bag, ...pools]) {
    if (!list.length) continue; const geo = mergeGeometries(list, false); for (const q of list) q.dispose();
    const m = new THREE.Mesh(own(geo), mat); m.name = `${kind}:${mat.name || g.children.length}`; m.castShadow = m.receiveShadow = shadows && !mat.transparent; m.userData.partBoxes = boxes.get(mat); if (mat.transparent) m.renderOrder = mat.userData.glassEdges ? 0 : -1; g.add(m);
  }
}
export const ROOM_KINDS = Object.keys(ROOMS);
