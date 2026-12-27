/**
 * brinewire/hall.js — THE TURBINE HALL. A brick and concrete hall under an arched copper roof, cut down through the barrage's deck: a door off
 * the crest road onto a balcony, a stair down its south end, and nine metres under the road the machines' floor.
 *
 * Three vertical turbines stand in a row, each under a window; the tide turns the runner in the pit below and the shaft turns the magnets
 * inside the green casing. The middle one is open for repair: its cover is off, its copper windings show, and its rotor hangs over it from the
 * travelling crane. Under the balcony the current is gathered on copper bars behind marble panels.
 *
 * The room's shape is the plan's (`HALL`); its walls, floors and stair are `phys: 'ground'`, the machines answer to the overlap check.
 */

import * as THREE from 'three';
import { HALL, CREST, DECK, WALL, YARD_S } from './barrage-plan.js';
import { bucketer, flush, wall, rectPts, frame, arc, vaultSheet, dome, dial, insulator, wire, standPieces } from './build.js';
import { kitFor } from '../kettle/kit.js';
import { buildShaft } from '../lib/shafts.js';
import { BRINEWIRE_SUN } from './atmosphere.js';

const H = HALL, F = H.floor, T = H.wall, X0 = H.minX, X1 = H.maxX, Z0 = H.minZ, Z1 = H.maxZ;
/** The walls' outer faces: the road's side, the ramp's, north, south. */
const OUT = { x0: X0 - T, x1: 3.9, z0: Z0 - T, z1: 61.4 };
const ROOF = arc(OUT.x0 - 0.1, OUT.x1 + 0.1, H.spring, H.crown + 0.45);
const VAULT = arc(X0, X1, H.spring, H.crown);
const MX = -6.2;                                  // the turbines' line
const DOOR_C = (H.door[0] + H.door[1]) / 2;
const EAST = H.bays.map(c => ({ c, half: H.window.half, y0: H.window.y[0], y1: H.window.y[1] }));
const WEST = [-8.4, 8.4].map(d => ({ c: DOOR_C + d, half: 2.3, y0: 14.6, y1: 20.4 }));
const GABLE = { c: (OUT.x0 + OUT.x1) / 2, half: 5.2, y0: 19.6, y1: 24.8 };

function shell(B) {
  const top = H.spring + 0.05;
  // THE LONG WALLS: brick over the deck, cast concrete under it; piers between the windows carry the roof's ribs.
  wall(B, 'block', 'x', OUT.x0, X0, rectPts(OUT.z0, OUT.z1, 13.1, top), [...WEST, { c: DOOR_C, half: 1.8, y0: 13.1, y1: CREST + 4.2, flat: true }].map(o => o));
  for (const [a, b] of [[OUT.z0, H.door[0]], [H.door[1], OUT.z1]]) B.span('cast', OUT.x0, X0, F - 0.4, 13.1, a, b);
  B.span('cast', OUT.x0, X0, F - 0.4, CREST, ...H.door);
  wall(B, 'block', 'x', X1, OUT.x1, rectPts(OUT.z0, OUT.z1, DECK + 0.15, top), EAST);
  B.span('cast', X1, WALL.east - 0.6, F - 0.4, DECK + 0.15, OUT.z0, OUT.z1);
  // THE GABLES, up under the arch, a half-round window in each.
  const pts = [[OUT.x0, CREST], [OUT.x1, CREST]];
  for (let i = 0; i <= 24; i++) pts.push(ROOF.at(1 - i / 24, -0.02).map((v, k) => (k ? v : Math.min(OUT.x1, Math.max(OUT.x0, v)))));
  for (const [a, b] of [[OUT.z0, Z0], [Z1, OUT.z1]]) {
    wall(B, 'block', 'z', a, b, pts, [GABLE]);
    B.span('cast', OUT.x0, WALL.east - 0.6, F - 0.4, CREST, a, b);
  }
  // Outside: a dressed plinth, pilasters at every pier, a banded cornice under the eaves, copings up the gables.
  const pil = [OUT.z0 + 0.6, 41.5, 49.3, OUT.z1 - 0.6];
  for (const z of pil) {
    B.span('cast', OUT.x1 - 0.1, OUT.x1 + 0.28, DECK + 0.15, top - 0.5, z - 0.6, z + 0.6);
    B.span('coping', OUT.x1 - 0.1, OUT.x1 + 0.38, top - 0.75, top - 0.45, z - 0.72, z + 0.72);
  }
  for (const z of [OUT.z0 + 0.6, 42.4, 51.6, OUT.z1 - 0.6]) {
    B.span('cast', OUT.x0 - 0.28, OUT.x0 + 0.1, 13.1, top - 0.5, z - 0.6, z + 0.6);
    B.span('coping', OUT.x0 - 0.38, OUT.x0 + 0.1, top - 0.75, top - 0.45, z - 0.72, z + 0.72);
  }
  for (const [x, s] of [[OUT.x0, -1], [OUT.x1, 1]]) {
    const o = (a, b) => (s < 0 ? [x - b, x - a] : [x + a, x + b]);
    B.span('coping', ...o(-0.1, 0.42), top - 0.1, top + 0.32, OUT.z0 - 0.3, OUT.z1 + 0.3);
    B.span('cast', ...o(-0.1, 0.2), top - 0.45, top - 0.1, OUT.z0 - 0.12, OUT.z1 + 0.12);
    for (let z = OUT.z0 + 0.5; z < OUT.z1; z += 0.95) B.span('coping', ...o(-0.05, 0.36), top - 0.34, top - 0.1, z - 0.16, z + 0.16);
    // The gutter behind the cornice, and downpipes with their hopper heads.
    B.span('copperBox', ...o(0.12, 0.36), top + 0.32, top + 0.46, OUT.z0, OUT.z1);
    for (const z of s < 0 ? [40.9, 53.1] : [40.6, 50.2]) {
      const px = x + s * 0.18;
      B.span('copperBox', px - 0.16, px + 0.16, top - 1.15, top - 0.75, z - 0.2, z + 0.2);
      B.rod('copperBox', [px, top - 1.15, z], [px, (s < 0 ? 13.2 : DECK + 0.2), z], 0.075, 10);
      for (let y = 14.2; y < top - 1.4; y += 1.8) B.span('copperBox', px - 0.11, px + 0.11, y, y + 0.07, z - 0.12, z + 0.12);
    }
  }
  for (const z of [OUT.z0, OUT.z1]) { const s = z < 40 ? -1 : 1; for (const y of [18.7, 25.1]) B.span('coping', OUT.x0 - (y < 20 ? 0.12 : -3), OUT.x1 + (y < 20 ? 0.12 : -3), y - 0.12, y + 0.12, Math.min(z, z + s * 0.16), Math.max(z, z + s * 0.16)); }
  // The arches' own rings of dressed voussoirs, proud of the brick.
  const ring = (axis, at, o, s) => {
    const n = 13, sp = o.y1 - o.half;
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (i + 0.5) / n, key = i === 6, r = o.half + (key ? 0.36 : 0.24), u = o.c + Math.cos(a) * r, y = sp + Math.sin(a) * r, w = Math.PI * r / n * 0.97, d = key ? 0.3 : 0.2;
      if (axis === 'x') B.box('coping', d, key ? 0.8 : 0.5, w, at + s * d / 2, y, u, Math.PI / 2 - a, 0, 0); else B.box('coping', w, key ? 0.8 : 0.5, d, u, y, at + s * d / 2, 0, 0, a - Math.PI / 2);
    }
  };
  for (const o of EAST) ring('x', OUT.x1, o, 1);
  for (const o of WEST) ring('x', OUT.x0, o, -1);
  ring('z', OUT.z0, GABLE, -1); ring('z', OUT.z1, GABLE, 1);
  for (const o of EAST) frame(B, 'x', OUT.x1 - 0.45, o, { nu: 6, pane: 1.05, sill: 'coping', out: 0.62 });
  for (const o of WEST) frame(B, 'x', OUT.x0 + 0.3, o, { nu: 6, pane: 1.05, sill: 'coping', out: -0.42 });
  frame(B, 'z', OUT.z0 + 0.3, GABLE, { nu: 10, pane: 1.3, sill: 'coping', out: -0.45 });
  frame(B, 'z', OUT.z1 - 0.4, GABLE, { nu: 10, pane: 1.3, sill: 'coping', out: 0.55 });

  // THE ROOF: copper laid over boards on arched steel ribs, standing seams, a glazed lantern along the crown.
  const slot = [0.435, 0.565];
  for (const [a, b] of [[0, slot[0]], [slot[1], 1]]) vaultSheet(B, 'copperRoof', ROOF, OUT.z0 - 0.35, OUT.z1 + 0.35, { off: 0.02, th: 0.1, seg: 22, t0: a, t1: b });
  for (const [a, b] of [[0, 0.43], [0.57, 1]]) vaultSheet(B, 'timber', VAULT, Z0, Z1, { off: 0, th: 0.2, seg: 20, t0: a, t1: b });
  for (let z = OUT.z0; z <= OUT.z1 + 0.01; z += 1.1) for (const [a, b] of [[0.005, slot[0]], [slot[1], 0.995]]) for (let i = 0; i < 10; i++) B.beam('copperBox', [...ROOF.at(a + (b - a) * i / 10, 0.15), z], [...ROOF.at(a + (b - a) * (i + 1) / 10, 0.15), z], 0.05, 0.09);
  const [lx0, ly] = ROOF.at(slot[0], 0.1), [lx1] = ROOF.at(slot[1], 0.1), lt = ly + 1.5;
  for (const x of [lx0, lx1]) {
    B.span('copperBox', x - 0.1, x + 0.1, ly - 0.25, ly + 0.35, OUT.z0 + 1.2, OUT.z1 - 1.2);
    for (let z = OUT.z0 + 1.2; z <= OUT.z1 - 1.1; z += 1.302) B.span('darkSteel', x - 0.05, x + 0.05, ly + 0.35, lt, z - 0.04, z + 0.04);
    B.span('glazing', x - 0.01, x + 0.01, ly + 0.35, lt, OUT.z0 + 1.2, OUT.z1 - 1.2);
  }
  const L = arc(lx0 - 0.35, lx1 + 0.35, lt, lt + 0.75);
  vaultSheet(B, 'copperRoof', L, OUT.z0 + 0.8, OUT.z1 - 0.8, { th: 0.09, seg: 12 });
  for (const z of [OUT.z0 + 1.2, OUT.z1 - 1.2]) B.span('copperBox', lx0, lx1, ly - 0.2, lt, z - 0.06, z + 0.06);
  for (let z = OUT.z0 + 5; z < OUT.z1 - 3; z += 6.4) { B.turn('copperBox', [[0.42, 0], [0.42, 0.5], [0.6, 0.55], [0.6, 0.75], [0.3, 1.0], [0.05, 1.12], [0.001, 1.5]], (lx0 + lx1) / 2, lt + 0.7, z, { seg: 18 }); }
  // The ribs, a rib to each half bay, with their ties and hangers.
  for (let i = 0; i <= 6; i++) {
    const z = Math.min(Z1 - 0.25, Math.max(Z0 + 0.25, Z0 + 1.6 + (Z1 - Z0 - 3.2) * i / 6)), n = 16;
    for (let k = 0; k < n; k++) for (const [o, w, h] of [[-0.06, 0.26, 0.04], [-0.27, 0.03, 0.4], [-0.48, 0.26, 0.04]]) B.beam('steel', [...VAULT.at(k / n, o), z], [...VAULT.at((k + 1) / n, o), z], w, h);
    B.rod('steel', [X0 + 0.1, H.spring - 0.25, z], [X1 - 0.1, H.spring - 0.25, z], 0.03, 8);
    for (const x of [-16, -10, -4]) B.rod('steel', [x, H.spring - 0.25, z], [x, VAULT.height(x) - 0.45, z], 0.018, 6);
  }
}

function inside(B) {
  // THE FLOOR: chequered tiles, a marble border, brass strips between.
  B.span('concreteDark', X0, X1, F - 0.5, F - 0.06, Z0, Z1);
  B.span('tiles', H.balcony, X1, F - 0.06, F, Z0, Z1);
  // The balcony on its cast brackets and columns, its edge moulded; the stair down the south wall.
  B.span('marble', X0, H.balcony, CREST - 0.1, CREST, Z0, Z1);
  B.span('cast', X0, H.balcony + 0.12, CREST - 0.5, CREST - 0.1, Z0, Z1);
  B.span('coping', H.balcony, H.balcony + 0.22, CREST - 0.24, CREST, Z0, H.stairZ);
  for (let z = Z0 + 1.2; z < H.stairZ; z += 3.9) {
    B.span('cast', H.balcony - 0.5, H.balcony, F, CREST - 0.5, z - 0.25, z + 0.25);
    B.span('coping', H.balcony - 0.6, H.balcony + 0.1, CREST - 0.95, CREST - 0.5, z - 0.35, z + 0.35);
    B.span('coping', H.balcony - 0.58, H.balcony + 0.08, F, F + 0.35, z - 0.33, z + 0.33);
  }
  const n = 50, run = (H.stairX - H.balcony) / n, rise = (CREST - F) / n;
  for (let i = 0; i < n; i++) {
    const x = H.balcony + i * run, y = CREST - i * rise;
    B.span('marble', x, x + run + 0.03, y - rise - 0.05, y - rise * 0.5, H.stairZ, Z1);
    B.span('brass', x + run - 0.02, x + run + 0.035, y - rise * 0.5 - 0.02, y - rise * 0.5 + 0.004, H.stairZ + 0.3, Z1 - 0.3);
  }
  B.hexa('cast', [[H.balcony, F, Z1], [H.stairX, F, Z1], [H.stairX, F, H.stairZ], [H.balcony, F, H.stairZ]], [[H.balcony, CREST - 0.3, Z1], [H.stairX, F + 0.02, Z1], [H.stairX, F + 0.02, H.stairZ], [H.balcony, CREST - 0.3, H.stairZ]]);
  B.hexa('coping', [[H.balcony, CREST - 0.35, H.stairZ + 0.02], [H.stairX, F - 0.02, H.stairZ + 0.02], [H.stairX, F - 0.02, H.stairZ - 0.12], [H.balcony, CREST - 0.35, H.stairZ - 0.12]], [[H.balcony, CREST + 0.12, H.stairZ + 0.02], [H.stairX, F + 0.32, H.stairZ + 0.02], [H.stairX, F + 0.32, H.stairZ - 0.12], [H.balcony, CREST + 0.12, H.stairZ - 0.12]]);
  // Bronze railings: turned standards, two rails, a timber hand rail.
  const railing = (a, b) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), k = Math.round(L / 1.3), at = t => a.map((v, i) => v + (b[i] - v) * t), up = (p, h) => [p[0], p[1] + h, p[2]];
    for (let i = 0; i <= k; i++) { const p = at(i / k); B.turn('bronze', [[0.07, 0], [0.07, 0.05], [0.03, 0.1], [0.026, 0.45], [0.05, 0.5], [0.026, 0.55], [0.026, 0.95], [0.04, 1.02], [0.001, 1.03]], ...p, { seg: 10 }); }
    for (const h of [0.3, 0.5, 0.72]) B.rod('bronze', up(a, h), up(b, h), 0.014, 6);
    B.beam('timberDark', up(a, 1.05), up(b, 1.05), 0.09, 0.06);
  };
  railing([H.balcony + 0.1, CREST, Z0 + 0.1], [H.balcony + 0.1, CREST, H.stairZ - 0.05]);
  railing([H.balcony + 0.1, CREST + 0.1, H.stairZ - 0.05], [H.stairX, F + 0.32, H.stairZ - 0.05]);
  // White glazed tiles to a dado, a band of green over them, round the machines' floor and along the balcony.
  const dado = (y, h, spans) => { for (const [x0, x1, z0, z1] of spans) { B.span('glazed', x0, x1, y, y + h, z0, z1); B.span('enamel', x0 - 0.01, x1 + 0.01, y + h, y + h + 0.12, z0 - 0.01, z1 + 0.01); } };
  dado(F, 2.5, [[X1 - 0.04, X1, Z0, Z1], [H.balcony, X1 - 0.04, Z0, Z0 + 0.04], [H.stairX, X1 - 0.04, Z1 - 0.04, Z1]]);
  dado(CREST, 1.5, [[X0, X0 + 0.04, Z0, H.door[0] - 0.4], [X0, X0 + 0.04, H.door[1] + 0.4, Z1], [X0 + 0.04, H.balcony, Z0, Z0 + 0.04], [X0 + 0.04, H.balcony, Z1 - 0.04, Z1]]);
  // THE CRANE'S RUNWAY on corbels down both long walls.
  const ry = 17.9;
  for (const [x, s] of [[X0, 1], [X1, -1]]) {
    B.ibeam('steel', [x + s * 0.45, ry - 0.36, Z0], [x + s * 0.45, ry - 0.36, Z1], 0.7, 0.34);
    B.span('machined', x + s * 0.45 - 0.035, x + s * 0.45 + 0.035, ry, ry + 0.09, Z0 + 0.1, Z1 - 0.1);
    for (const z of [Z0 + 0.5, 41.5, 49.3, Z1 - 0.6]) { const q = [[x, z - 0.35], [x + s * 0.75, z - 0.35], [x + s * 0.75, z + 0.35], [x, z + 0.35]], p = s > 0 ? q : q.reverse(); B.hexa('cast', [[p[0][0], ry - 1.9, p[0][1]], [x + s * 0.08, ry - 1.9, p[1][1]], [x + s * 0.08, ry - 1.9, p[2][1]], [p[3][0], ry - 1.9, p[3][1]]].map((v, i) => [Math.abs(p[i][0] - x) < 0.01 ? x : x + s * 0.12, v[1], p[i][1]]), p.map(([a, b]) => [a, ry - 0.71, b])); }
  }
}

/** The door off the road: a copper-clad portal, its leaves folded back, a clock over it. */
function portal(B) {
  const [a, b] = H.door, x = WALL.roadE, X = OUT.x0;
  B.span('marble', x, X0, CREST - 0.3, CREST, a, b);
  for (const [z0, z1] of [[a - 1.0, a], [b, b + 1.0]]) { B.span('ashlar', x - 0.2, X0, CREST - 0.2, CREST + 4.6, z0, z1); B.span('coping', x - 0.3, X + 0.2, CREST + 4.2, CREST + 4.6, z0 - 0.1, z1 + 0.1); B.span('coping', x - 0.3, X + 0.1, CREST, CREST + 0.4, z0 - 0.08, z1 + 0.08); }
  B.span('ashlar', x - 0.2, X, CREST + 4.2, CREST + 5.5, a - 1.0, b + 1.0);
  B.span('coping', x - 0.42, X, CREST + 5.5, CREST + 5.8, a - 1.25, b + 1.25);
  B.span('copperBox', x - 0.5, X, CREST + 5.8, CREST + 5.88, a - 1.32, b + 1.32);
  // A stepped block over the cornice with the clock in it.
  B.span('ashlar', x + 0.15, X, CREST + 5.8, CREST + 8.0, DOOR_C - 1.3, DOOR_C + 1.3);
  B.span('coping', x + 0.05, X, CREST + 8.0, CREST + 8.2, DOOR_C - 1.4, DOOR_C + 1.4);
  const cy = CREST + 6.95, R = 0.82, cx = x + 0.15;
  B.cyl('bronze', R * 1.1, R * 1.16, 0.14, 36, cx - 0.05, cy, DOOR_C, 0, 0, Math.PI / 2);
  B.cyl('porcelainW', R, R, 0.02, 36, cx - 0.13, cy, DOOR_C, 0, 0, Math.PI / 2);
  for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; B.beam('caseDark', [cx - 0.145, cy + Math.cos(t) * R * 0.76, DOOR_C + Math.sin(t) * R * 0.76], [cx - 0.145, cy + Math.cos(t) * R * 0.92, DOOR_C + Math.sin(t) * R * 0.92], i % 3 ? 0.03 : 0.07, 0.008); }
  for (const [t, l, w] of [[-0.95, 0.52, 0.07], [0.85, 0.78, 0.045]]) B.beam('caseDark', [cx - 0.155, cy - Math.cos(t) * 0.12, DOOR_C + Math.sin(t) * 0.12], [cx - 0.155, cy + Math.cos(t) * R * l, DOOR_C - Math.sin(t) * R * l], w, 0.008);
  // The leaves stand open against the passage's cheeks: bronze frames, copper panels.
  for (const [z, s] of [[a, 1], [b, -1]]) {
    B.box('bronze', 1.1, 3.9, 0.07, x + 0.6, CREST + 1.98, z + s * 0.05);
    for (const y of [0.55, 1.65, 2.75]) B.box('copperBox', 0.8, 0.86, 0.03, x + 0.6, CREST + y + 0.12, z + s * 0.095);
    B.rod('brass', [x + 0.15, CREST + 1.0, z + s * 0.14], [x + 0.15, CREST + 1.6, z + s * 0.14], 0.02, 8);
  }
  B.span('cast', X0 - 0.02, X0 + 0.14, CREST + 4.2, CREST + 4.6, a - 0.5, b + 0.5);
  for (const z of [a - 0.45, b]) B.span('cast', X0 - 0.02, X0 + 0.14, CREST, CREST + 4.2, z, z + 0.45);
}

/** One turbine's generator at z: the cast casing with its doors and bolts, the bracket's arms, the thrust bearing's dome, the exciter on top. */
function generator(B, z, open) {
  const x = MX, y = F, R = 3.0, h = 2.7;
  B.turn('machined', [[0.001, 0], [R + 0.35, 0], [R + 0.35, 0.05], [0.001, 0.05]], x, y, z, { seg: 56 });
  B.turn('enamelDark', [[R + 0.2, 0.05], [R + 0.2, 0.28], [R + 0.04, 0.34]], x, y, z, { seg: 56 });
  const wall0 = [[R, 0.3], [R, 0.42], [R - 0.06, 0.48], [R - 0.06, h - 0.4], [R, h - 0.34], [R, h]];
  if (open) B.turn('enamel', [...wall0, [R - 0.5, h], [R - 0.5, 0.05]], x, y, z, { seg: 56, tile: 2 });
  else B.turn('enamel', [...wall0, [R - 0.12, h + 0.06], [1.5, h + 0.42], [1.5, h + 0.5], [0.001, h + 0.5]], x, y, z, { seg: 56, tile: 2 });
  for (let i = 0; i < 20; i++) {                    // stiffening ribs and the louvred doors between them
    const a = i / 20 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a);
    B.box('enamel', 0.07, h - 0.9, 0.16, x + s * (R + 0.0), y + h / 2, z + c * (R + 0.0), 0, a, 0);
    const m = a + Math.PI / 20;
    if (i % 2 === 0) for (let k = 0; k < 7; k++) B.box('enamelDark', 0.62, 0.05, 0.05, x + Math.sin(m) * (R - 0.05), y + 0.8 + k * 0.16, z + Math.cos(m) * (R - 0.05), -0.5, m, 0);
    B.bolts([[x + s * (R + 0.27), y + 0.06, z + c * (R + 0.27)], [x + Math.sin(m) * (R + 0.27), y + 0.06, z + Math.cos(m) * (R + 0.27)]], [0, 1, 0], 0.045, 0.07);
  }
  B.ring('brass', R - 0.03, 0.03, x, y + h - 0.37, z, { seg: 56, tubeSeg: 6 });
  if (open) {
    // THE STATOR: laminated iron, and the copper bars of its windings, bent over at the top into the next slot along.
    B.turn('castIron', [[2.5, 0.1], [2.5, h - 0.35], [2.05, h - 0.35], [2.05, 0.1]], x, y, z, { seg: 72 });
    for (let i = 0; i < 60; i++) {
      const a = i / 60 * Math.PI * 2, p = (r, yy, d) => [x + Math.sin(a + d) * r, y + yy, z + Math.cos(a + d) * r];
      B.beam('winding', p(2.07, 0.2, 0), p(2.07, h - 0.32, 0), 0.075, 0.11);
      B.beam('winding', p(2.09, h - 0.34, 0), p(2.26, h + 0.12, 0.10), 0.07, 0.06);
      B.beam('winding', p(2.26, h + 0.12, 0.10), p(2.42, h - 0.3, 0.2), 0.07, 0.06);
    }
    for (const r of [2.2, 2.34]) B.ring('rope', r, 0.02, x, y + h + 0.0, z, { seg: 56, tubeSeg: 5 });
    B.turn('castIron', [[0.001, -0.8], [2.05, -0.8], [2.05, 0.1]], x, y, z, { seg: 40 });
    B.cyl('machined', 0.34, 0.34, 1.6, 24, x, y + 0.1, z);
    B.turn('machined', [[0.001, 0.9], [0.62, 0.9], [0.62, 1.05], [0.34, 1.08]], x, y, z, { seg: 28 });
    // Round the open pit a temporary rail of ropes on stands.
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, b = (i + 1) / 12 * Math.PI * 2, p = (q, yy) => [x + Math.sin(q) * (R + 0.62), y + yy, z + Math.cos(q) * (R + 0.62)]; B.rod('paintYellow', p(a, 0), p(a, 1.05), 0.025); B.cyl('castIron', 0.16, 0.18, 0.05, 14, ...p(a, 0.025)); wire(B, 'rope', p(a, 1.0), p(b, 1.0), 0.12, 0.014, 5, 8); }
    return;
  }
  // The upper bracket's six arms, the bearing housing, the exciter, the governor's little dynamo on top of all.
  for (let i = 0; i < 6; i++) {
    const a = (i + 0.5) / 6 * Math.PI * 2, p = (r, yy) => [x + Math.sin(a) * r, y + yy, z + Math.cos(a) * r];
    B.ibeam('enamel', p(1.0, h + 0.62), p(R - 0.1, h + 0.28), 0.42, 0.24);
    B.box('enamelDark', 0.36, 0.14, 0.4, ...p(R - 0.12, h + 0.05), 0, a, 0);
  }
  B.turn('enamel', [[1.25, 0.45], [1.25, 1.1], [1.32, 1.14], [1.32, 1.24], [1.18, 1.28], ...dome(1.18, 1.28, 0.42, 6).slice(1, 5), [0.72, 1.72], [0.72, 2.0]], x, y + h, z, { seg: 40 });
  B.turn('bronze', [[0.76, 2.0], [0.76, 2.1], [0.62, 2.12]], x, y + h, z, { seg: 32 });
  B.turn('enamelDark', [[0.62, 2.1], [0.62, 2.95], [0.68, 3.0], [0.68, 3.08], [0.4, 3.2], [0.34, 3.24], [0.34, 3.7], [0.2, 3.82], [0.001, 3.86]], x, y + h, z, { seg: 30 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; B.box('brass', 0.05, 0.5, 0.03, x + Math.sin(a) * 0.63, y + h + 2.55, z + Math.cos(a) * 0.63, 0, a, 0); }
  // Rails round the top, a ladder up to them, oil pipes down to the floor.
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, b = (i + 1) / 24 * Math.PI * 2, p = (q, yy) => [x + Math.sin(q) * (R - 0.16), y + h + yy, z + Math.cos(q) * (R - 0.16)]; if (i === 18) continue; for (const q of [0.55, 1.05]) B.rod('rail', p(a, q), p(b, q), 0.02, 6); B.rod('rail', p(a, 0.05), p(a, 1.05), 0.02, 6); }
  B.ladder([x - R - 0.12, y, z - 0.38], h + 1.0, 'z', -1, { cage: false });
  B.pipe('copper', [[x + 1.2, y + h + 0.9, z + 0.6], [x + 1.9, y + h + 0.9, z + 0.9], [x + 2.15, y + h + 0.62, z + 2.2], [x + 2.15, y + h - 0.2, z + 2.42], [x + 2.15, y + 0.1, z + 2.42]], 0.045);
  B.pipe('copper', [[x - 1.2, y + h + 0.8, z - 0.6], [x - 1.7, y + h + 0.8, z - 2.2], [x - 1.7, y + h - 0.2, z - 2.78], [x - 1.7, y + 0.1, z - 2.78]], 0.035);
}

/** The rotor of the open turbine, hung from the crane: a spider on its shaft, its rim, and the wound poles that are the magnets. */
function rotorAndCrane(B, z) {
  const x = MX, y = 9.6, ry = 17.99;
  B.cyl('machined', 0.3, 0.3, 4.6, 24, x, y + 0.1, z);
  for (const [a, b] of [[-2.2, 0.5], [1.5, 0.42]]) B.turn('machined', [[0.3, a], [b, a + 0.02], [b, a + 0.18], [0.3, a + 0.2]], x, y, z, { seg: 28 });
  B.turn('enamelDark', [[0.3, -0.75], [0.7, -0.75], [0.7, 0.75], [0.3, 0.75]], x, y, z, { seg: 28 });
  B.turn('castIron', [[1.45, -0.72], [1.62, -0.72], [1.62, 0.72], [1.45, 0.72], [1.45, -0.72]], x, y, z, { seg: 48 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, p = r => [x + Math.sin(a) * r, y, z + Math.cos(a) * r]; for (const yy of [-0.6, 0.6]) { const q = p(0.65), w = p(1.5); q[1] += yy; w[1] += yy; B.beam('enamelDark', q, w, 0.22, 0.08); } const q = p(0.65), w = p(1.5); B.beam('enamelDark', q, w, 0.04, 1.2); }
  for (let i = 0; i < 20; i++) {
    const a = i / 20 * Math.PI * 2, p = r => [x + Math.sin(a) * r, y, z + Math.cos(a) * r];
    B.box('castIron', 0.26, 1.34, 0.3, ...p(1.76), 0, a, 0);
    B.box('winding', 0.44, 1.5, 0.2, ...p(1.76), 0, a, 0);
    B.box('machined', 0.5, 1.46, 0.05, ...p(1.94), 0, a, 0);
  }
  // The lifting beam and its slings, the hook and block, the crab, the bridge.
  B.box('paintYellow', 0.35, 0.5, 2.6, x, y + 3.5, z);
  for (const s of [-1, 1]) { B.rod('steel', [x, y + 3.3, z + s * 1.1], [x, y + 2.3, z + s * 0.32], 0.035); B.rod('steel', [x, y + 3.75, z + s * 0.9], [x, y + 4.55, z + 0.12 * s], 0.03); }
  B.ring('machined', 0.2, 0.06, x, y + 4.55, z, { axis: 'x', seg: 20 });
  B.box('paintYellow', 0.5, 0.7, 0.62, x, y + 5.2, z);
  for (const s of [-1, 1]) { B.cyl('machined', 0.36, 0.36, 0.08, 24, x + s * 0.14, y + 5.35, z, 0, 0, Math.PI / 2); for (const q of [-0.3, 0.3]) B.rod('darkSteel', [x + s * 0.14, y + 5.35, z + q], [x + s * 0.14, ry + 1.3, z + q], 0.014, 5); }
  for (const s of [-1.15, 1.15]) {
    B.box('paintYellow', X1 - X0 - 0.7, 1.15, 0.42, (X0 + X1) / 2, ry + 0.95, z + s);
    for (let q = X0 + 1.4; q < X1 - 1; q += 1.55) B.box('paintYellow', 0.05, 1.05, 0.05, q, ry + 0.95, z + s + Math.sign(s) * 0.23);
    B.span('machined', X0 + 0.5, X1 - 0.5, ry + 1.525, ry + 1.59, z + s - 0.03, z + s + 0.03);
  }
  for (const [q, s] of [[X0 + 0.45, 1], [X1 - 0.45, -1]]) {
    B.box('paintYellow', 0.5, 0.55, 4.6, q, ry + 0.52, z);
    for (const d of [-1.8, 1.8]) B.cyl('machined', 0.27, 0.27, 0.12, 20, q, ry + 0.27, z + d, 0, 0, Math.PI / 2);
    void s;
  }
  B.box('enamelGrey', 2.2, 0.2, 2.8, x, ry + 1.72, z);
  B.cyl('castIron', 0.4, 0.4, 1.3, 20, x - 0.3, ry + 2.25, z, Math.PI / 2, 0, 0);
  B.box('enamelGrey', 0.7, 0.75, 0.8, x + 0.65, ry + 2.2, z + 0.5);
  B.cyl('enamel', 0.26, 0.26, 0.8, 18, x + 0.6, ry + 2.2, z - 0.7, Math.PI / 2, 0, 0);
  B.handrail([X0 + 1, ry + 1.53, z + 1.38], [X1 - 1, ry + 1.53, z + 1.38], { feet: false, toe: false });
  // The driver's cab under the bridge's west end.
  B.box('paintYellow', 1.7, 0.08, 1.7, X0 + 2.2, ry - 1.6, z - 1.1); B.box('paintYellow', 1.7, 0.85, 1.7, X0 + 2.2, ry - 1.15, z - 1.1); B.box('paintYellow', 1.8, 0.08, 1.8, X0 + 2.2, ry + 0.34, z - 1.1);
  for (const a of [-0.8, 0.8]) for (const b of [-0.8, 0.8]) B.box('paintYellow', 0.08, 2.0, 0.08, X0 + 2.2 + a, ry - 0.65, z - 1.1 + b);
}

/** Behind the columns, under the balcony: marble panels of switches and dials, and over them the copper bars the current is gathered on. */
function switchgear(B, cols) {
  const x = H.balcony - 0.75, n = 6, z0 = Z0 + 1.2, step = 3.9;
  B.span('concreteDark', X0, x - 0.9, F, CREST - 0.5, Z0, Z0 + 0.02);
  for (let i = 0; i < n; i++) {
    const a = z0 + i * step + 0.35, b = Math.min(H.stairZ - 0.2, a + step - 0.7), c = (a + b) / 2, w = b - a;
    if (w < 1) continue;
    B.box('slate', 0.06, 2.6, w, x, F + 1.65, c); B.box('enamelDark', 0.12, 0.35, w, x - 0.02, F + 0.175, c);
    B.box('brass', 0.08, 0.05, w, x + 0.02, F + 2.97, c); B.box('brass', 0.08, 0.05, w, x + 0.02, F + 0.38, c);
    for (let k = 0; k < 3; k++) dial(B, x + 0.03, F + 2.45, c + (k - 1) * w * 0.31, 0.24, 'x', ((i * 7 + k * 5) % 9) / 9);
    for (let k = 0; k < 2; k++) dial(B, x + 0.03, F + 1.86, c + (k - 0.5) * w * 0.5, 0.14, 'x', ((i * 4 + k * 3) % 7) / 7);
    for (let k = 0; k < 4; k++) {                        // knife switches: two copper jaws, the blade, its handle
      const z = c + (k - 1.5) * w * 0.22, shut = (i + k) % 5 !== 0;
      for (const y of [1.05, 1.42]) B.box('copper', 0.1, 0.06, 0.07, x + 0.07, F + y, z);
      const top = shut ? [x + 0.12, F + 1.46, z] : [x + 0.42, F + 1.3, z];
      B.beam('copper', [x + 0.12, F + 1.05, z], top, 0.03, 0.05); B.rod('rubber', top, shut ? [x + 0.2, F + 1.58, z] : [x + 0.55, F + 1.36, z], 0.022, 8);
    }
    B.cyl('bronze', 0.17, 0.17, 0.03, 20, x + 0.2, F + 0.72, c, 0, 0, Math.PI / 2); B.rod('bronze', [x + 0.03, F + 0.72, c], [x + 0.2, F + 0.72, c], 0.02);
  }
  // The busbars: three phases of flat copper on brown porcelain, running the hall's length, with droppers down behind the panels.
  for (let k = 0; k < 3; k++) {
    const y = F + 4.4 + k * 0.95, bx = x - 0.9;
    B.span('copper', bx - 0.02, bx + 0.02, y, y + 0.2, Z0 + 0.4, H.stairZ - 0.3); B.span('copper', bx + 0.06, bx + 0.1, y, y + 0.2, Z0 + 0.4, H.stairZ - 0.3);
    for (let z = Z0 + 1.2; z < H.stairZ; z += 1.95) insulator(B, bx - 0.55, y + 0.1, z, 0.5, 0.12, { dir: [1, 0, 0], cap: 'brass' });
    for (let i = 0; i < n; i++) { const z = z0 + i * step + 1.1 + k * 0.6; if (z < H.stairZ - 0.4) B.beam('copper', [bx, y, z], [bx, F + 3.0, z], 0.02, 0.08); }
  }
  B.span('concreteDark', x - 1.6, x - 1.45, F, CREST - 0.5, Z0, H.stairZ);
  cols.push({ minX: X0, maxX: x + 0.25, minZ: Z0, maxZ: H.stairZ });
}

/** What stands about on the floor: governors, gauge pillars, the spare bearing on trestles, benches. */
function furniture(B, cols) {
  for (const z of H.bays) {
    const x = -12.4;
    B.box('enamelDark', 1.3, 0.12, 1.0, x, F + 0.06, z); B.box('enamel', 1.15, 1.45, 0.85, x, F + 0.84, z); B.box('brass', 1.2, 0.04, 0.9, x, F + 1.58, z);
    B.turn('enamel', [[0.36, 0], [0.36, 0.55], [0.4, 0.6], [0.2, 0.72], [0.001, 0.75]], x - 0.28, F + 1.6, z, { seg: 24 });
    // The governor's two balls on their arms: they fly outward as the shaft quickens, and that closes the gates.
    B.cyl('machined', 0.025, 0.025, 0.7, 10, x + 0.3, F + 1.95, z);
    for (const s of [-1, 1]) { B.rod('machined', [x + 0.3, F + 2.26, z], [x + 0.3, F + 2.0, z + s * 0.24], 0.014, 6); B.turn('brass', dome(0.085, 0, 0.085, 6).map(([r, y]) => [r, -y]).reverse().concat(dome(0.085, 0, 0.085, 6).slice(1)), x + 0.3, F + 1.94, z + s * 0.25, { seg: 14 }); B.rod('machined', [x + 0.3, F + 1.78, z], [x + 0.3, F + 1.92, z + s * 0.22], 0.01, 6); }
    for (const s of [-1, 1]) dial(B, x + 0.576, F + 1.2, z + s * 0.2, 0.13, 'x', 0.4 + s * 0.2);
    const r = 0.36; B.ring('bronze', r, 0.025, x + 0.72, F + 0.72, z, { axis: 'x', seg: 28 }); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; B.rod('bronze', [x + 0.72, F + 0.72 + Math.sin(a) * r, z + Math.cos(a) * r], [x + 0.72, F + 0.72 - Math.sin(a) * r, z - Math.cos(a) * r], 0.014, 6); } B.rod('machined', [x + 0.55, F + 0.72, z], [x + 0.75, F + 0.72, z], 0.03);
    // Oil under pressure to the gates' servomotors, under the floor.
    B.pipe('copper', [[x - 0.62, F + 0.5, z + 0.25], [x - 0.95, F + 0.5, z + 0.25], [x - 0.95, F - 0.02, z + 0.25]], 0.05); B.pipe('copper', [[x - 0.62, F + 0.5, z - 0.25], [x - 0.95, F + 0.5, z - 0.25], [x - 0.95, F - 0.02, z - 0.25]], 0.05);
    cols.push({ minX: x - 1.1, maxX: x + 0.8, minZ: z - 0.5, maxZ: z + 0.5 });
    cols.push({ x: MX, z, r: z === H.bays[1] ? 3.7 : 3.3 });
  }
  // Chequer-plate covers in the floor along the machines' line, with brass lifting rings.
  for (const z of [41.5, 49.3]) { B.box('tread', 2.4, 0.03, 1.1, MX, F + 0.012, z); }
}

export function buildHall(w) {
  const group = new THREE.Group(); group.name = 'hall'; group.userData.noMerge = true;
  const cols = [], S = bucketer(), P = bucketer(), D = bucketer();
  shell(S); inside(S); portal(S);
  H.bays.forEach((z, i) => generator(P, z, i === 1));
  rotorAndCrane(P, H.bays[1]); switchgear(P, cols); furniture(P, cols);
  flush(w.ctx, S.buckets, group, 'hall', { cell: 200 });
  const works = new THREE.Group(); works.name = 'hall-works'; works.userData.zone = 'hall'; works.userData.noMerge = true;
  flush(w.ctx, P.buckets, works, 'hall-works', { phys: 'ground', cell: 200 });
  group.add(works);
  void D;
  // Lamps: big enamel shades on long rods from the ribs, brackets along the balcony's wall and under it.
  const k = kitFor(w), L = new THREE.Group(); L.name = 'hall-lamps';
  for (const z of [2, 4].map(i => Z0 + 1.6 + (Z1 - Z0 - 3.2) * i / 6)) for (const x of [-14, 0]) k.pendant(L, x, 11.4, z, VAULT.height(x) - 0.5, { intensity: 16, distance: 17 });
  for (const z of [36, 41.9, 52.1, 58.2]) k.bracketLamp(L, X0 + 0.02, CREST + 2.8, z, [0.7, 0], { intensity: 7, distance: 11 });
  for (const z of [38.7, 46.5, 54.3]) k.bracketLamp(L, H.balcony + 0.02, F + 4.4, z, [0.8, 0], { intensity: 7, distance: 11 });
  k.bracketLamp(L, X1 - 0.02, F + 3.4, 58.8, [-0.7, 0], { intensity: 7, distance: 11 });
  for (const z of [H.door[0] - 0.5, H.door[1] + 0.5]) k.bracketLamp(L, WALL.roadE - 0.2, CREST + 3.1, z, [-0.5, 0], { intensity: 6, distance: 11 });
  group.add(L);
  // Scanned things: a bench with its vice, drums of oil, a tool chest, a trolley, chairs on the balcony.
  cols.push(...standPieces(w, group, [
    ['bellows:drum', 1.9, F, 35.0, 0.4], ['bellows:drum', 1.9, F, 35.75, 1.9], ['bellows:drum', 1.2, F, 34.7, 2.6], ['bellows:chest', 2.1, F, 41.6, -Math.PI / 2], ['bellows:trolley', -1.4, F, 41.4, 0.7], ['bellows:cart', -12.6, F, 49.4, 1.2],
    ['bellows:rack', 2.25, F, 49.4, -Math.PI / 2], ['bellows:toolbox', -2.6, F, 48.9, 0.4, { low: true }], ['bellows:extinguisher', 2.45, F, 56.3, -Math.PI / 2], ['bellows:extinguisher', X0 + 0.35, CREST, 50.0, Math.PI / 2], ['chair', X0 + 0.9, CREST, 36.4, 1.2], ['chair', X0 + 0.9, CREST, 37.6, 1.9],
    ['bellows:crate', -16.3, F, 35.0, 0.1], ['bellows:crate', -16.4, F, 36.3, 1.5], ['bellows:locker', X0 + 0.5, CREST, 40.2, Math.PI / 2], ['bellows:locker', X0 + 0.5, CREST, 40.8, Math.PI / 2]
  ], { name: 'hall-things', shadow: true }));
  // The sun in the dust, through the three east windows.
  if (w.t4 && w.renderer) {
    const reach = { min: [X0, F, Z0], max: [X1, H.crown, Z1] };
    const air = buildShaft(EAST.map(o => ({ axis: 'x', at: X1, lo: [o.y0 + 0.2, o.c - o.half + 0.1], hi: [o.y1 - 0.6, o.c + o.half - 0.1], reach })), BRINEWIRE_SUN, 0xffe8c8, 0.0075);
    air.userData.phys = 'ambient'; air.userData.noMerge = true; w.own(air.geometry, air.material);
    group.add(air); (w.unseen = w.unseen || []).push(air); w.hallAir = air;
  }
  void YARD_S;
  group.userData.colliders = cols;
  return group;
}
