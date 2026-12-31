/**
 * teeter/fittings.js — What makes each room its own: the piece on its back wall, and the things its people keep there.
 *
 * Built in the HOST'S FRAME (`stations.js`: +z to the door, the back wall at `h.room.z0`) into the host's `Assembly`, so a
 * hundred parts cost a mesh per material. The bay's volumes stay empty (`bench-bay.js`): behind the plate a piece is flat to
 * the back wall (z < -2.0) or over 2.4 m; beside it, |x| > 2.85.
 */

import * as THREE from 'three';
import { Assembly, sheet, saltDrape, saltTeeth, saltHeap } from './assembly.js';
import { barrel, sack, thing } from './things.js';
import { dressedArch } from './incline.js';
import { brineColour } from './terrain.js';

const TAU = Math.PI * 2;

/** A moving part of a room: its own small group, handed to the host. */
function mover(h, name, fn, pos) {
  const B = new Assembly(h.w, name, { cell: 1000, whole: true });
  fn(B);
  const g = B.mover();
  g.position.set(...pos);
  h.g.add(g);
  return g;
}

/** A brass-rimmed dial on the back wall: a pale face, ticks, a needle. */
function dial(A, x, y, z, r, needle) {
  A.cyl('brass', r, r, 0.09, 28, [x, y, z + 0.045], { rot: [Math.PI / 2, 0, 0], bevel: 0.015 });
  A.cyl('paint2', r * 0.86, r * 0.86, 0.02, 28, [x, y, z + 0.095], { rot: [Math.PI / 2, 0, 0], solid: false });
  for (let i = 0; i < 9; i++) { const a = -2.2 + i * 0.55; A.box('castIron', [0.012, r * 0.16, 0.012], [x + Math.sin(a) * r * 0.72, y + Math.cos(a) * r * 0.72, z + 0.11], { rot: [0, 0, -a], solid: false }); }
  if (needle !== undefined) A.box('castIron', [0.02, r * 0.7, 0.012], [x + Math.sin(needle) * r * 0.26, y + Math.cos(needle) * r * 0.26, z + 0.12], { rot: [0, 0, -needle], solid: false });
}

const coil = (A, x, y, z, r, turns, rot = null) => { for (let i = 0; i < turns; i++) { const g = new THREE.TorusGeometry(r - (i % 2) * 0.03, 0.035, 6, 20); if (!rot) g.rotateX(Math.PI / 2); g.translate(x, y + (rot ? 0 : 0.04 + i * 0.06), z + (rot ? i * 0.05 : 0)); A.geo('sack', g); } };
const shelf = (A, x0, x1, y, z0, d = 0.42) => { A.span('timber', x0, x1, y - 0.05, y, z0, z0 + d, { c: 0.008 }); for (let x = x0 + 0.25; x < x1; x += 1.2) A.beam('timberDark', [x, y - 0.4, z0 + 0.03], [x, y - 0.06, z0 + d - 0.05], 0.06); };

export const FITTINGS = {
  /* 1. The culverts the sluices feed: three grated mouths in the back wall, salt under the trough, gear by the door. */
  'site-1'(h, A) {
    const { x1: X, z0, z1 } = h.room;
    for (const x of [-2.3, 0, 2.3]) A.at(x, 0.35, z0, 0, () => { dressedArch(A, 1.15, 1.0, 0.03, { out: 0.48, bars: false, sill: false, c: 0 }); for (let i = 1; i < 5; i++) A.rod('castIron', [-0.575 + i * 0.23, 0, 0.2], [-0.575 + i * 0.23, 1.0 + 0.5 * Math.sin(i / 5 * Math.PI), 0.2], 0.022, 6); });
    for (const x of [-5.4, -4.9, -3.5, 3.4, 4.9, 5.4]) saltTeeth(A, x, 2.55, -2.15, 3, 0.7, 0.42);
    for (const s of [-1, 1]) saltDrape(A, [s * 0.3, 3.24, -1.585], [s * 3.4, 3.24, -1.585], [0, 0, 1], 0.55, 20 + s);
    barrel(A, X - 0.5, 0, z1 - 0.6); barrel(A, X - 1.2, 0, z1 - 0.5); coil(A, X - 1.15, 0.86, z1 - 0.5, 0.22, 4);
    h.solid(X - 0.85, z1 - 0.55, 0.75, 0.42);
  },
  /* 2. The great balance: a beam five metres long on the back wall, salt in one pan, weights in the other, hunting for level. */
  'site-2'(h, A) {
    const { x0: L, z0 } = h.room, y = 5.15, z = z0 + 0.5, half = 2.35, drop = 1.9;
    A.span('timberDark', -0.3, 0.3, 2.4, 5.7, z0 + 0.02, z0 + 0.16, { c: 0.02 });
    A.slab('castIron', [[-0.34, 0], [0.34, 0], [0.14, 0.62], [-0.14, 0.62]], 0.5, [0, y - 0.62, z0 + 0.27]);
    const beam = mover(h, 'balance-beam', B => {
      const pts = []; for (let i = 0; i <= 16; i++) { const t = -1 + i / 8; pts.push([t * half, -0.05 - 0.12 * (1 - t * t)]); } for (let i = 16; i >= 0; i--) { const t = -1 + i / 8; pts.push([t * half, 0.05 + 0.2 * Math.sqrt(1 - t * t * 0.98)]); }
      B.slab('rusted', pts, 0.09, [0, 0, 0]);
      B.cyl('castIron', 0.13, 0.13, 0.3, 16, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] });
      B.beam('brass', [0, -0.1, 0.09], [0, -0.95, 0.09], [0.035, 0.012]);
      for (const s of [-1, 1]) B.cyl('brass', 0.08, 0.08, 0.16, 12, [s * half, 0, 0], { rot: [Math.PI / 2, 0, 0] });
    }, [0, y, z]);
    const pans = [-1, 1].map(s => mover(h, `balance-pan-${s}`, B => {
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.5; B.rod('brass', [0, 0, 0], [Math.cos(a) * 0.42, -drop, Math.sin(a) * 0.42], 0.012, 4); }
      B.lathe('brass', [[0.02, -drop - 0.1], [0.3, -drop - 0.07], [0.46, -drop + 0.02], [0.48, -drop + 0.05], [0.44, -drop + 0.03], [0.28, -drop - 0.04], [0.02, -drop - 0.06]], 28, [0, 0, 0]);
      if (s < 0) saltHeap(B, 0, -drop - 0.03, 0, 0.4, 5, { h: 0.36, seg: 18, rings: 5 });
      else for (const [x, zz, r, ht] of [[-0.14, 0.05, 0.14, 0.24], [0.15, 0.1, 0.11, 0.19], [0.06, -0.17, 0.09, 0.15]]) { B.cyl('brass', r, r, ht, 16, [x, -drop - 0.04 + ht / 2, zz], { bevel: 0.015 }); B.cyl('brass', 0.03, 0.03, 0.07, 8, [x, -drop - 0.01 + ht, zz]); }
    }, [s * half, y, z]));
    h.movers.push({ update(t) { const a = 0.035 * Math.sin(t * 0.5) + 0.012 * Math.sin(t * 1.27); beam.rotation.z = a; pans.forEach((p, i) => { const s = i ? 1 : -1; p.position.set(s * half * Math.cos(a), y + s * half * Math.sin(a), z); }); } });
    // The set of iron weights on their rack, large to small.
    shelf(A, L + 0.2, L + 2.6, 1.3, z0); shelf(A, L + 0.2, L + 2.6, 2.05, z0);
    for (let i = 0; i < 6; i++) { const r = 0.15 - i * 0.017; for (const yy of [1.3, 2.05]) { A.cyl('castIron', r * 0.85, r, r * 1.9, 14, [L + 0.42 + i * 0.38, yy + r * 0.95, z0 + 0.2], { bevel: 0.012 }); const g = new THREE.TorusGeometry(r * 0.34, 0.012, 5, 12); g.translate(L + 0.42 + i * 0.38, yy + r * 2.1, z0 + 0.2); A.geo('castIron', g); } }
  },
  /* 3. The gauge board: nine glasses side by side, each pan's brine standing at its own height and its own colour. */
  'site-3'(h, A) {
    const { z0 } = h.room;
    A.span('timberDark', -2.6, 2.6, 2.42, 3.95, z0 + 0.02, z0 + 0.1, { c: 0.02 });
    for (const y of [2.42, 3.95]) A.span('brass', -2.7, 2.7, y - 0.05, y + 0.05, z0 + 0.02, z0 + 0.24, { c: 0.01 });
    for (let i = 0; i < 9; i++) {
      const x = -2.24 + i * 0.56, t = 0.25 + 0.55 * Math.abs(Math.sin(i * 1.9 + 0.6)), z = z0 + 0.19;
      A.cyl('liquor', 0.055, 0.055, 1.36 * t, 12, [x, 2.48 + 0.68 * t, z], { tint: brineColour(i / 9), solid: false });
      A.cyl('glass', 0.075, 0.075, 1.4, 12, [x, 3.18, z], { solid: false, open: true });
      for (const y of [2.52, 3.86]) A.cyl('brass', 0.095, 0.095, 0.1, 12, [x, y, z]);
      for (let q = 1; q < 6; q++) A.box('paint2', [q % 5 ? 0.09 : 0.16, 0.012, 0.012], [x + 0.18, 2.5 + q * 0.23, z0 + 0.11], { solid: false });
      A.rod('copper', [x, 2.38, z], [x, 2.2 - (i % 3) * 0.09, z], 0.022, 7);
    }
    for (let q = 0; q < 3; q++) A.rod('copper', [-2.5, 2.2 - q * 0.09, z0 + 0.19], [5.3, 2.2 - q * 0.09, z0 + 0.19], 0.026, 8);
    for (let i = 0; i < 3; i++) dial(A, 3.5 + i * 0.72, 2.9, z0 + 0.02, 0.27, -1.2 + i);
  },
  /* 4. The tally wall: notched sticks hung on cords, a season to a row; a ladder to the top shelves. */
  'site-4'(h, A) {
    const { x1: X, z0 } = h.room;
    for (let r = 0; r < 2; r++) {
      const y = 4.0 - r * 0.72;
      A.rod('castIron', [-4.6, y, z0 + 0.14], [4.6, y, z0 + 0.14], 0.02, 7);
      for (let i = 0; i < 34; i++) { const x = -4.5 + i * 0.27, l = 0.3 + A.rnd() * 0.2, tilt = (A.rnd() - 0.5) * 0.12; A.box('rubber', [0.008, 0.08, 0.008], [x, y - 0.05, z0 + 0.14], { solid: false }); A.box(i % 7 === 3 ? 'paintRed' : i % 3 ? 'timber' : 'timberDark', [0.09, l, 0.025], [x, y - 0.09 - l / 2, z0 + 0.14], { rot: [0, 0, tilt] }); }
    }
    const lx = -X + 0.95, a = [lx + 0.42, 0, 3.2], b = [lx - 0.25, 2.9, 3.2];
    for (const s of [-0.24, 0.24]) A.beam('timber', [a[0], a[1], a[2] + s], [b[0], b[1], b[2] + s], [0.05, 0.08]);
    for (let i = 1; i < 9; i++) { const t = i / 9; A.rod('timber', [a[0] + (b[0] - a[0]) * t, 2.9 * t, 2.96], [a[0] + (b[0] - a[0]) * t, 2.9 * t, 3.44], 0.02, 6); }
    h.solid(lx + 0.15, 3.2, 0.35, 0.32);
    for (const [x, z] of [[3.6, -2.25], [4.4, -2.3], [-3.7, -2.25]]) { A.lathe('sack', [[0.02, 0.02], [0.26, 0.02], [0.33, 0.3], [0.36, 0.52], [0.33, 0.52], [0.28, 0.1], [0.02, 0.08]], 16, [x, 0, z]); for (let i = 0; i < 7; i++) A.beam('timber', [x + (A.rnd() - 0.5) * 0.2, 0.1, z + (A.rnd() - 0.5) * 0.2], [x + (A.rnd() - 0.5) * 0.5, 0.85 + A.rnd() * 0.2, z + (A.rnd() - 0.5) * 0.4], [0.07, 0.02]); h.round(x, z, 0.36); }
  },
  /* 5. The clerk's clock, its pendulum going, and an iron stove with its pipe to the roof. */
  'site-5'(h, A) {
    const { z0 } = h.room;
    A.span('timberDark', -0.55, 0.55, 2.5, 5.0, z0 + 0.02, z0 + 0.3, { c: 0.02 });
    A.span('glassDark', -0.4, 0.4, 2.62, 3.95, z0 + 0.3, z0 + 0.32, { solid: false });
    A.slab('timberDark', [[-0.72, 0], [0.72, 0], [0, 0.42]], 0.36, [0, 5.0, z0 + 0.2]);
    for (const s of [-1, 1]) A.span('timber', s * 0.5 - 0.06, s * 0.5 + 0.06, 2.42, 5.0, z0 + 0.3, z0 + 0.38, { c: 0.01 });
    A.cyl('brass', 0.42, 0.42, 0.07, 32, [0, 4.5, z0 + 0.34], { rot: [Math.PI / 2, 0, 0], bevel: 0.015 });
    A.cyl('paint2', 0.37, 0.37, 0.02, 32, [0, 4.5, z0 + 0.385], { rot: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; A.box('castIron', [i % 3 ? 0.014 : 0.026, 0.07, 0.01], [Math.sin(a) * 0.31, 4.5 + Math.cos(a) * 0.31, z0 + 0.4], { rot: [0, 0, -a], solid: false }); }
    A.box('castIron', [0.03, 0.22, 0.01], [0.07, 4.57, z0 + 0.405], { rot: [0, 0, -0.8], solid: false }); A.box('castIron', [0.02, 0.3, 0.01], [-0.1, 4.6, z0 + 0.41], { rot: [0, 0, 0.75], solid: false });
    const p = mover(h, 'pendulum', B => { B.beam('brass', [0, 0, 0], [0, -1.02, 0], [0.025, 0.012]); B.cyl('brass', 0.15, 0.15, 0.035, 22, [0, -1.05, 0], { rot: [Math.PI / 2, 0, 0], bevel: 0.012 }); }, [0, 3.88, z0 + 0.35]);
    h.movers.push({ update(t) { p.rotation.z = 0.17 * Math.sin(t * Math.PI); } });
    const x = -4.6, z = -1.75;
    A.span('flags', x - 0.65, x + 0.65, 0, 0.06, z - 0.6, z + 0.6);
    thing(A, 'stove', x, 0.06, z, 0, 1.35);
    A.rod('darkSteel', [x, 1.25, z], [x, h.room.topAt(x, z) - 0.05, z], 0.09, 12);
    for (const y of [2.1, 3.2, 4.3]) A.cyl('darkSteel', 0.105, 0.105, 0.06, 12, [x, y, z], { solid: false });
    h.round(x, z, 0.55);
    for (let i = 0; i < 9; i++) A.rod('timberDark', [x + 0.85 + (i % 3) * 0.16 + (i > 5 ? 0.08 : 0), 0.09 + Math.floor(i / 3) * 0.15, z - 0.5], [x + 0.85 + (i % 3) * 0.16 + (i > 5 ? 0.08 : 0), 0.09 + Math.floor(i / 3) * 0.15, z + 0.2], 0.08, 7);
    h.solid(x + 1.0, z - 0.15, 0.3, 0.4);
  },
  /* 6. The flywheel that steadies the pump, turning on the back wall with its crank, and the board of pressure dials. */
  'site-6'(h, A) {
    const { z0 } = h.room, x = -4.9, y = 1.95, z = z0 + 0.42, r = 1.55;
    for (const s of [-1, 1]) A.slab('castIron', [[-0.55, 0], [0.55, 0], [0.2, y], [-0.2, y]], 0.1, [x, 0, z + s * 0.27]);
    A.span('masonry', x - 0.9, x + 0.9, 0, 0.14, z0 + 0.02, z + 0.5, { c: 0.03 });
    const f = mover(h, 'flywheel', B => {
      const g = new THREE.TorusGeometry(r, 0.12, 8, 48); g.scale(1, 1, 1.25); B.geo('redLead', g);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; B.beam('redLead', [Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], [0.13, 0.09], { c: 0.015 }); }
      B.cyl('castIron', 0.24, 0.24, 0.3, 18, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], bevel: 0.03 });
      B.cyl('castIron', 0.09, 0.09, 0.78, 12, [0, 0, 0.05], { rot: [Math.PI / 2, 0, 0] });
      B.beam('castIron', [0, 0, 0.42], [0.42, 0, 0.42], [0.12, 0.06]); B.cyl('brass', 0.05, 0.05, 0.18, 10, [0.4, 0, 0.5], { rot: [Math.PI / 2, 0, 0] });
    }, [x, y, z]);
    h.movers.push({ update(t) { f.rotation.z = -t / 7 * TAU; } });
    h.solid(x, z + 0.05, 1.7, 0.5);
    A.span('timberDark', -2.4, 2.4, 2.46, 3.5, z0 + 0.02, z0 + 0.1, { c: 0.02 });
    for (let i = 0; i < 5; i++) { dial(A, -1.88 + i * 0.94, 3.02, z0 + 0.1, 0.33, -1.6 + ((i * 7) % 5) * 0.7); A.rod('copper', [-1.88 + i * 0.94, 2.7, z0 + 0.14], [-1.88 + i * 0.94, 2.3, z0 + 0.14], 0.022, 7); }
    A.rod('copper', [-2.3, 2.3, z0 + 0.14], [4.6, 2.3, z0 + 0.14], 0.04, 9);
  },
  /* 7. Salt has the room: curtains of it down the back wall, icicles off the vault, jars of what was dissolved on a ledge. */
  'site-7'(h, A) {
    const { x0: L, x1: X, z0 } = h.room;
    for (const [a, b, y, l] of [[-6.2, -3.6, 3.3, 1.9], [-3.9, -1.4, 3.5, 0.95], [1.2, 3.9, 3.45, 1.0], [-1.6, 1.4, 3.6, 0.7]]) saltDrape(A, [a, y, z0 + 0.03], [b, y, z0 + 0.03], [0, 0, 1], l, Math.round(a * 9), { out: 0.18, step: 0.14 });
    for (let i = 0; i < 16; i++) { const x = L + 0.6 + A.rnd() * (X - L - 1.2), z = i < 8 ? z0 + 0.3 + A.rnd() * 0.9 : 5.6 + A.rnd() * 2.6, y = h.room.topAt(x, z); if (Number.isFinite(y)) saltTeeth(A, x, y + 0.02, z, 4, 0.5, 0.75); }
    shelf(A, -2.6, 2.6, 2.5, z0, 0.36);
    for (let i = 0; i < 9; i++) { const x = -2.3 + i * 0.57, r = 0.13 + (i % 3) * 0.03, c = brineColour(((i * 5) % 9) / 9), ht = 0.34 + (i % 2) * 0.12; A.lathe('liquor', [[0.02, 0.01], [r, 0.02], [r, ht * 0.62], [r * 0.9, ht * 0.72], [0.045, ht * 0.86], [0.045, ht]], 14, [x, 2.5, z0 + 0.18], { tint: c, solid: false }); A.cyl('timber', 0.04, 0.035, 0.07, 8, [x, 2.5 + ht + 0.02, z0 + 0.18]); }
    saltHeap(A, L + 0.95, 0, 7.6, 0.85, 71, { seg: 18, rings: 5 }); h.round(L + 0.95, 7.6, 0.75);
    for (let i = 0; i < 3; i++) { A.rod('timber', [L + 0.62, 0, 3.1 + i * 0.25], [L + 0.05, 2.2, 3.15 + i * 0.25], 0.02, 6); A.box('timberDark', [0.05, 0.18, 0.5 - i * 0.1], [L + 0.6, 0.1, 3.1 + i * 0.25]); }
    h.solid(L + 0.35, 3.35, 0.34, 0.4);
  },
  /* 8. A plaster model of the terraces on a table: the hill, its pans in their colours, the aqueduct, the mills. */
  'site-8'(h, A) {
    const { x0: L, z1 } = h.room, cx = L + 1.35, cz = z1 - 1.5, W = 1.9, D = 1.5, y0 = 0.86;
    A.span('timber', cx - W / 2 - 0.08, cx + W / 2 + 0.08, y0 - 0.09, y0, cz - D / 2 - 0.08, cz + D / 2 + 0.08, { c: 0.015 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.span('timberDark', cx + sx * (W / 2 - 0.08) - 0.05, cx + sx * (W / 2 - 0.08) + 0.05, 0, y0 - 0.09, cz + sz * (D / 2 - 0.08) - 0.05, cz + sz * (D / 2 - 0.08) + 0.05);
    const st = 0.24;
    for (let k = 0; k < 5; k++) {
      const a = cx - W / 2 + k * st + 0.12, top = y0 + 0.05 + k * 0.075;
      A.span('lime', a, cx + W / 2, top - (k ? 0.075 : 0.05), top, cz - D / 2, cz + D / 2);
      if (k < 4) for (let q = 0; q < 9; q++) A.span('liquor', a + 0.045, a + st - 0.03, top, top + 0.004, cz - D / 2 + 0.04 + q * 0.16, cz - D / 2 + 0.18 + q * 0.16, { tint: brineColour(Math.abs(Math.sin(q * 1.7 + k * 2.3)) * 0.95), solid: false });
    }
    const hill = []; for (let j = 0; j <= 10; j++) hill.push(Array.from({ length: 9 }, (_, i) => { const u = i / 8, v = j / 10; return [cx + W / 2 - 0.46 + u * 0.46, y0 + 0.35 + 0.34 * Math.pow(u, 0.8) * (0.72 + 0.28 * Math.sin(v * 9 + u * 3)), cz - D / 2 + v * D]; }));
    A.geo('lime', sheet(hill, { flip: true }), null);
    for (let i = 0; i < 11; i++) { const px = cx - W / 2 + 0.06 + i * 0.13, g = y0 + 0.05 + Math.max(0, Math.min(4, Math.floor((i * 0.13 - 0.06) / st))) * 0.075; A.span('coping', px - 0.012, px + 0.012, g, y0 + 0.44, cz - 0.52, cz - 0.49); }
    A.span('coping', cx - W / 2 + 0.03, cx + W / 2 - 0.44, y0 + 0.44, y0 + 0.47, cz - 0.525, cz - 0.485);
    for (const [px, pz, k] of [[-0.2, 0.42, 2], [0.1, -0.3, 3], [-0.45, 0.6, 1]]) { const g = y0 + 0.05 + k * 0.075; A.cyl('lime', 0.025, 0.035, 0.1, 10, [cx + px, g + 0.05, cz + pz]); A.cyl('paintRed', 0.004, 0.036, 0.045, 10, [cx + px, g + 0.12, cz + pz]); for (let i = 0; i < 4; i++) A.box('timber', [0.004, 0.13, 0.012], [cx + px - 0.04, g + 0.1, cz + pz], { rot: [i * 0.785, 0, 0] }); }
    h.solid(cx, cz, W / 2 + 0.1, D / 2 + 0.1);
    for (let i = 0; i < 5; i++) A.rod(i % 2 ? 'paper' : 'paint2', [3.4 + i * 0.14, 0.02, -2.5 + (i % 2) * 0.1], [3.3 + i * 0.16, 1.1 + (i % 3) * 0.15, -2.58], 0.045, 9);
    A.lathe('timberDark', [[0.3, 0], [0.34, 0.5], [0.31, 0.5], [0.28, 0.04]], 16, [3.68, 0, -2.3]); h.round(3.68, -2.3, 0.36);
  },
  /* 9. Five sealed pots of limestone, each hotter than the last, each holding up its own height of mercury; the kiln in the corner, lime and stone beside it. */
  'site-9'(h, A) {
    const { x0: L, x1: X, z0 } = h.room;
    // THE POTS, on a brick hearth along the back wall over the plate: iron, lidded and bolted, a bed of coals under each deeper than the last.
    A.span('brick', -2.62, 2.62, 0, 0.62, z0 + 0.02, z0 + 0.6, { c: 0.02 }); A.span('coping', -2.68, 2.68, 0.62, 0.72, z0 + 0.02, z0 + 0.64, { c: 0.02 });
    for (let i = 0; i < 5; i++) {
      const x = -2.08 + i * 1.04, z = z0 + 0.34;
      for (const s of [-1, 1]) A.span('brick', x + s * 0.3 - 0.06, x + s * 0.3 + 0.06, 0.72, 0.94, z - 0.24, z + 0.24, { c: 0.01 });
      for (let k = -2; k < 3; k++) A.rod('castIron', [x - 0.36, 0.95, z + k * 0.09], [x + 0.36, 0.95, z + k * 0.09], 0.014, 6);
      for (let k = 0; k < 9 + i * 3; k++) A.box('castIron', [0.05 + A.rnd() * 0.03, 0.035 + A.rnd() * 0.02, 0.05], [x + (A.rnd() - 0.5) * 0.4, 0.745 + A.rnd() * 0.02 * (1 + i), z + (A.rnd() - 0.5) * 0.36], { rot: [A.rnd(), A.rnd() * 3, A.rnd()], c: 0.01, solid: false });
      A.lathe('castIron', [[0.02, 0], [0.13, 0.012], [0.19, 0.06], [0.215, 0.16], [0.21, 0.32], [0.2, 0.36], [0.25, 0.37], [0.25, 0.4], [0.02, 0.4]], 36, [x, 0.965, z]);
      A.lathe('rusted', [[0.02, 0], [0.25, 0], [0.25, 0.028], [0.19, 0.04], [0.12, 0.085], [0.05, 0.1], [0.02, 0.1]], 36, [x, 1.368, z]);
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.2; A.cyl('steel', 0.016, 0.016, 0.03, 6, [x + Math.cos(a) * 0.225, 1.41, z + Math.sin(a) * 0.225], { solid: false }); }
      A.rod('copper', [x, 1.46, z], [x, 1.62, z], 0.014, 10); A.cyl('brass', 0.03, 0.03, 0.05, 6, [x, 1.5, z]);
      // Its thermometer, let into the lid, and the lead over to the gauge.
      A.rod('brass', [x + 0.13, 1.42, z + 0.05], [x + 0.13, 1.52, z + 0.05], 0.013, 10); A.cyl('glass', 0.008, 0.008, 0.34, 10, [x + 0.13, 1.69, z + 0.05], { solid: false }); A.cyl('redLead', 0.0032, 0.0032, 0.08 + i * 0.05, 8, [x + 0.13, 1.56 + i * 0.025, z + 0.05], { solid: false }); A.box('paint2', [0.026, 0.3, 0.004], [x + 0.13, 1.7, z + 0.037], { solid: false }); for (let k = 0; k < 9; k++) A.box('castIron', [k % 4 ? 0.01 : 0.017, 0.002, 0.002], [x + 0.137, 1.57 + k * 0.032, z + 0.04], { solid: false });
      A.rod('copper', [x, 1.62, z], [x - 0.17, 1.72, z0 + 0.14], 0.012, 10); A.rod('copper', [x - 0.17, 1.72, z0 + 0.14], [x - 0.17, 3.86, z0 + 0.14], 0.012, 10); A.rod('copper', [x - 0.17, 3.86, z0 + 0.14], [x - 0.08, 3.92, z0 + 0.14], 0.012, 10);
    }
    // THE MERCURY: five U-tubes on a boarded scale over them, the difference between the two limbs growing faster than the heat does.
    A.span('timberDark', -2.62, 2.62, 2.06, 4.06, z0 + 0.02, z0 + 0.07, { c: 0.012 }); for (const y of [2.06, 4.06]) A.span('timber', -2.68, 2.68, y - 0.045, y + 0.045, z0 + 0.02, z0 + 0.1, { c: 0.01 }); for (const x of [-2.65, 2.65]) A.span('timber', x - 0.045, x + 0.045, 2.1, 4.02, z0 + 0.02, z0 + 0.1, { c: 0.01 });
    for (let i = 0; i < 5; i++) {
      const x = -2.08 + i * 1.04, z = z0 + 0.125, d = [0.05, 0.13, 0.3, 0.63, 1.22][i], mid = 2.98, lo = 2.24, up = 3.92;
      A.box('paint2', [0.42, 1.78, 0.012], [x + 0.03, 3.07, z0 + 0.078], { solid: false }); for (let k = 0; k <= 34; k++) A.box('castIron', [k % 5 ? 0.03 : 0.06, 0.0035, 0.002], [x + 0.205 - (k % 5 ? 0.015 : 0.03), 2.22 + k * 0.05, z0 + 0.085], { solid: false });
      const bend = r => { const c = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, k) => { const a = Math.PI + k / 12 * Math.PI; return new THREE.Vector3(x + Math.cos(a) * 0.08, lo + Math.sin(a) * 0.08, z); })); return new THREE.TubeGeometry(c, 16, r, 14, false); };
      A.geo('mercury', bend(0.0105), null, { solid: false, plain: () => bend(0.0105) }); A.geo('glass', bend(0.0165), null, { solid: false, plain: () => bend(0.0165) });
      for (const s of [-1, 1]) { const y1 = mid + s * d / 2; A.cyl('mercury', 0.0105, 0.0105, y1 - lo, 14, [x + s * 0.08, (y1 + lo) / 2, z], { solid: false }); A.geo('mercury', new THREE.SphereGeometry(0.0105, 12, 8), new THREE.Matrix4().makeTranslation(x + s * 0.08, y1, z), { solid: false }); A.cyl('glass', 0.0165, 0.0165, up - lo, 16, [x + s * 0.08, (up + lo) / 2, z], { solid: false }); for (const y of [2.5, 3.7]) A.box('brass', [0.06, 0.028, 0.05], [x + s * 0.08, y, z0 + 0.105], { c: 0.004 }); }
    }
    h.solid(0, z0 + 0.34, 2.72, 0.36);
    // THE KILN, left: a brick tower banded with iron, its draw arch toward the door, burnt lime raked out of it onto the plate.
    const kx = L + 1.62, kz = z0 + 1.72, R = 1.42;
    A.lathe('brick', [[R + 0.1, 0], [R + 0.1, 0.34], [R, 0.42], [R - 0.05, 1.6], [R - 0.12, 2.9], [R - 0.16, 3.52], [R - 0.06, 3.58], [R - 0.06, 3.72], [R - 0.3, 3.76], [0.02, 3.78]], 56, [kx, 0, kz]);
    for (const [y, q] of [[0.8, 0.016], [1.62, 0.048], [2.44, 0.1], [3.2, 0.14]]) { A.cyl('rusted', R - q + 0.03, R - q + 0.034, 0.09, 56, [kx, y, kz], { solid: false }); for (const s of [-1, 1]) A.box('castIron', [0.05, 0.12, 0.07], [kx + 0.9 + s * 0.05, y, kz + Math.sqrt(Math.max(0, (R - q + 0.05) ** 2 - 0.81))], { rot: [0, 0.68, 0], c: 0.008 }); A.rod('steel', [kx + 0.78, y, kz + 1.12], [kx + 1.02, y, kz + 0.94], 0.013, 8); }
    A.at(kx, 0, kz + R - 0.06, 0, () => { dressedArch(A, 0.92, 0.72, 0.06, { out: 0.2, bars: false, sill: false, c: 0.02 }); for (let k = 0; k < 5; k++) A.rod('castIron', [-0.4 + k * 0.2, 0.42, 0.02], [-0.4 + k * 0.2, 0.42, 0.42], 0.018, 8); });
    A.span('flags', kx - 0.95, kx + 0.95, 0, 0.05, kz + R + 0.05, kz + R + 1.25, { c: 0.012 }); saltHeap(A, kx + 0.05, 0.03, kz + R + 0.36, 0.46, 907, { h: 0.42, seg: 22, key: 'lime' });
    for (let i = 0; i < 26; i++) { const a = A.rnd() * TAU, q = 0.18 + A.rnd() * 0.5, s = 0.05 + A.rnd() * 0.09; A.box('lime', [s * 1.3, s, s * 1.1], [kx + 0.05 + Math.cos(a) * q, 0.05 + s * 0.42 + Math.max(0, 0.42 - q) * 0.8, kz + R + 0.45 + Math.sin(a) * q * 0.8], { rot: [A.rnd() * 0.6, A.rnd() * 3, A.rnd() * 0.6], c: s * 0.22, solid: false }); }
    h.solid(kx, kz + 0.1, R + 0.12, R + 0.1); h.round(kx, kz + R + 0.55, 0.72);
    // Its spy hole and the pipe that takes the gas off its crown.
    A.cyl('castIron', 0.13, 0.15, 0.1, 28, [kx + 0.62, 1.95, kz + 1.12], { rot: [Math.PI / 2, 0, -0.5], bevel: 0.012 }); A.rod('castIron', [kx, 3.74, kz], [kx, h.room.topAt(kx, kz) - 0.03, kz], 0.2, 24); A.cyl('castIron', 0.27, 0.27, 0.05, 28, [kx, 3.8, kz], { bevel: 0.01 });
    // THE STONE, right: a bay of broken limestone behind boards, casks of burnt lime, and the hand balance it is weighed on.
    const bx = X - 1.15; A.span('timber', bx - 1.12, bx - 1.06, 0, 0.92, z0 + 0.05, z0 + 2.5, { c: 0.008 }); A.span('timber', bx - 1.12, X + 0.1, 0, 0.72, z0 + 2.5, z0 + 2.56, { c: 0.008 }); for (const [x, z] of [[bx - 1.09, z0 + 2.53], [bx - 1.09, z0 + 1.3], [bx + 0.2, z0 + 2.6]]) A.span('timberDark', x - 0.05, x + 0.05, 0, 1.02, z - 0.05, z + 0.05, { c: 0.008 });
    saltHeap(A, bx + 0.15, 0, z0 + 1.15, 1.15, 911, { h: 0.7, seg: 24, key: 'masonry' }); for (let i = 0; i < 85; i++) { const a = A.rnd() * TAU, q = Math.sqrt(A.rnd()) * 1.02, s = 0.09 + A.rnd() * 0.15; A.box('masonry', [s * 1.25, s * 0.8, s], [bx + 0.1 + Math.cos(a) * q, Math.max(s * 0.4, 0.72 * (1 - q * 0.82) + s * 0.12), z0 + 1.2 + Math.sin(a) * q], { rot: [A.rnd() * 1.2, A.rnd() * 3, A.rnd() * 1.2], c: s * 0.24, solid: false }); }
    h.solid(bx + 0.05, z0 + 1.3, 1.25, 1.36);
    barrel(A, X - 0.35, 0, 1.0); barrel(A, X - 1.05, 0, 0.9); barrel(A, X - 0.55, 0, 1.75); h.solid(X - 0.65, 1.3, 0.75, 0.85);
    for (const [x, z] of [[X - 0.35, 1.0], [X - 1.05, 0.9]]) saltHeap(A, x, 0.76, z, 0.23, Math.round(x * 97), { h: 0.13, seg: 14, key: 'lime' });
  }
};

/** Sacks on a pallet, turned about course by course (the shared piece `stations.js` stacks). */
export function stack(A, x, z, rows) {
  for (let b = 0; b < 4; b++) A.span('timber', x - 0.8, x + 0.8, 0.09, 0.13, z - 0.58 + b * 0.3, z - 0.34 + b * 0.3);
  for (const o of [-0.68, 0, 0.68]) A.span('timberDark', x + o - 0.05, x + o + 0.05, 0, 0.09, z - 0.58, z + 0.56);
  for (let r = 0; r < rows; r++) for (let i = 0; i < 4; i++) { const t = r % 2; sack(A, [0.76, 0.25, 0.5], new THREE.Matrix4().makeRotationY((t ? Math.PI / 2 : 0) + (A.rnd() - 0.5) * 0.12).setPosition(x + (t ? -0.52 + (i % 3) * 0.52 : (i % 2 ? 0.38 : -0.38)), 0.245 + r * 0.205, z + (t ? (i < 3 ? 0 : 0.02) : (i < 2 ? -0.27 : 0.27)))); }
}
