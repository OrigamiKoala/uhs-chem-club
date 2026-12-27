/**
 * bellows/yard-east.js — the process side of the works, out over the cloud past the mooring deck: the columns that part the air by its boiling
 * points and the open rack that serves them, a bank of cooling cells with their fans, the control tower, the hammerhead crane that works the freight
 * ship moored beyond it, and the vent derrick behind.
 */

import * as THREE from 'three';
import { bucketer, turned, vesselProfile, geometry } from './parts.js';
import {
  platform, ringWalk, trestle, tower, truss, stand, moving, pipeBridge, flight, stairTower, column, exchanger, pump, gate, floods, catenary, placed, FOOT, TAU
} from './frames.js';

/* ---------------------------------------------- the columns */

const CY = 9;
export function buildColumns(ctx) {
  const B = bucketer(), F = bucketer(), y = CY;
  platform(B, { x0: 78, x1: 106, z0: -74, z1: -41, y, legs: [[80, -72], [92, -72], [104, -72], [80, -57.5], [104, -57.5], [80, -43], [92, -43], [104, -43], [92, -57.5]], legW: 2.4, joists: 3, rail: { minX: [[-66, -62]], maxX: [], minZ: [], maxZ: [] } });
  // Four columns: the tall pair, a slim one, and the squat one that drops to a narrow head.
  column(B, F, 85, -66, 2.1, y, 43, { key: 'lagUv', walks: [9, 18, 27, 35, 41.2], turn: 0.4, seg: 36 });
  column(B, F, 93.5, -67, 1.55, y, 53, { key: 'creamRound', walks: [11, 21, 31, 41, 51], turn: 2.4 });
  column(B, F, 101, -66.5, 1.15, y, 36, { key: 'lagUv', walks: [8, 17, 26, 34.4], turn: 4.2 });
  column(B, F, 85, -51, 2.5, y, 31, { key: 'plates', walks: [8, 15.5, 23, 29.4], turn: 1.2, cone: [12, 1.6], seg: 36 });

  // The rack: three floors of steel with the condensers, the drums and the exchangers on them.
  const X = [93, 98.6, 104.2], Z = [-55, -49.5, -44], S = [y + 5, y + 10, y + 15];
  for (const x of X) for (const z of Z) { B.ibeam('oxide', [x, y, z], [x, S[2] + 1.1, z], 0.34, 0.32); B.box('concrete', 0.8, 0.4, 0.8, x, y + 0.2, z); }
  for (const h of S) {
    for (const x of X) B.ibeam('oxide', [x, h - 0.3, Z[0]], [x, h - 0.3, Z[2]], 0.5, 0.26);
    for (const z of Z) B.ibeam('oxide', [X[0], h - 0.3, z], [X[2], h - 0.3, z], 0.5, 0.26);
    B.span('grating', X[0] - 0.9, X[2] + 0.9, h - 0.05, h, Z[0] - 0.9, Z[2] + 0.9);
    const Q = [[X[0] - 0.85, Z[0] - 0.85], [X[2] + 0.85, Z[0] - 0.85], [X[2] + 0.85, Z[2] + 0.85], [X[0] - 0.85, Z[2] + 0.85]];
    Q.forEach(([a, b], i) => { const [c, d] = Q[(i + 1) % 4]; B.handrail([a, h, b], [c, h, d], { feet: false }); });
  }
  for (const [a, b] of [[y, S[0]], [S[0], S[1]], [S[1], S[2]]]) { B.beam('oxide', [X[0], a, Z[0]], [X[1], b - 0.5, Z[0]], 0.1, 0.1); B.beam('oxide', [X[2], a, Z[1]], [X[2], b - 0.5, Z[2]], 0.1, 0.1); B.beam('oxide', [X[2], a, Z[2]], [X[1], b - 0.5, Z[2]], 0.1, 0.1); }
  exchanger(B, F, 98.6, S[0] + 1.15, -47, { L: 9.6, r: 0.68 }); exchanger(B, F, 98.6, S[0] + 1.15, -52.2, { L: 9.6, r: 0.68 });
  exchanger(B, F, 98.6, S[1] + 1.0, -46.6, { L: 8.6, r: 0.55, key: 'creamRound' }); exchanger(B, F, 98.6, S[1] + 1.0, -51.6, { L: 8.6, r: 0.55, key: 'creamRound' });
  // The reflux drum on the top floor, on its cradles.
  B.turn('lagUv', vesselProfile(1.35, -4.4, 8.8, 7), 98.6, S[2] + 2.05, -49.5, { axis: 'x', seg: 32, tile: 2 });
  for (const x of [95.8, 101.4]) B.hexa('oxide', [[x - 0.14, S[2], -50.8], [x - 0.14, S[2], -48.2], [x + 0.14, S[2], -48.2], [x + 0.14, S[2], -50.8]], [[x - 0.14, S[2] + 1.35, -50.7], [x - 0.14, S[2] + 1.35, -48.3], [x + 0.14, S[2] + 1.35, -48.3], [x + 0.14, S[2] + 1.35, -50.7]]);
  stairTower(B, 98.6, -40.4 - 1.9, y, S[2], { lx: 4.8, lz: 1.9, storey: 2.5 });

  // Overhead lines: off each head, over in one bend, down to the condensers; the reboilers at the feet; draws between the columns.
  const h1 = y + 43, h2 = y + 53, h3 = y + 36;
  B.pipe('lag', [[85, h1 - 0.1, -66], [85, h1 + 2.6, -66], [89.4, h1 + 2.6, -66], [89.4, S[2] + 4.6, -62], [95, S[2] + 4.6, -52], [95, S[2] + 3.4, -49.5]], 0.42, { bend: 2, seg: 18 });
  B.pipe('creamRound', [[93.5, h2 - 0.1, -67], [93.5, h2 + 2.2, -67], [97.4, h2 + 2.2, -67], [97.4, S[2] + 5.6, -61], [100.6, S[2] + 5.6, -53], [100.6, S[2] + 3.4, -49.5]], 0.34, { bend: 2, seg: 18 });
  B.pipe('lag', [[101, h3 - 0.1, -66.5], [101, h3 + 1.7, -66.5], [104.6, h3 + 1.7, -66.5], [104.6, S[1] + 2.6, -57], [102.4, S[1] + 2.6, -51.6], [102.4, S[1] + 1.8, -51.6]], 0.24, { bend: 2.2, seg: 14 });
  for (const [a, b, h, r, k] of [[[87.1, -66], [91.95, -66.8], 14, 0.2, 'lag'], [[87.1, -66.4], [91.95, -67.2], 24, 0.16, 'pipePaint'], [[95.05, -67], [99.85, -66.6], 13, 0.16, 'pipePaint'], [[95.05, -66.6], [99.85, -66.3], 23.5, 0.14, 'copper'], [[85, -63.9], [85, -53.5], 6.4, 0.24, 'lag'], [[85.6, -63.9], [85.4, -52.7], 16.4, 0.18, 'pipePaint']]) {
    const p = [a[0], y + h, a[1]], q = [b[0], y + h, b[1]], m = p.map((v, i) => (v + q[i]) / 2); m[1] += 1.6;
    B.pipe(k, [p, [m[0] - (q[0] - p[0]) * 0.2, y + h, m[2] - (q[2] - p[2]) * 0.2], [m[0], m[1], m[2]], [m[0] + (q[0] - p[0]) * 0.2, y + h, m[2] + (q[2] - p[2]) * 0.2], q], r, { bend: 1.6 });
  }
  for (const [x, z, r] of [[88.9, -61.4, 0.55], [89.6, -51, 0.6]]) {
    B.turn('machine', vesselProfile(r, 0.9, 3.6, 5), x, y, z, { seg: 22 });
    for (const q of [0, 1, 2]) { const a = q / 3 * TAU; B.beam('darkSteel', [x + Math.sin(a) * r, y, z + Math.cos(a) * r], [x + Math.sin(a) * r, y + 1.6, z + Math.cos(a) * r], 0.1, 0.1); }
    B.flange('steel', [x, y + 3.6, z], [0, 1, 0], r, { bolts: 18, out: 1.2 });
    B.pipe('lag', [[x, y + 4.4, z], [x, y + 5.2, z], [x - 1.6, y + 5.2, z]], 0.24); B.pipe('lag', [[x, y + 1.0, z], [x, y + 0.45, z], [x - 1.6, y + 0.45, z]], 0.18);
  }
  // Pumps in a row under the rack, their header along the back; a pipe track along the west side.
  for (const x of [94.6, 98, 101.4]) pump(B, F, x, y, -52.4, Math.PI / 2, { key: x === 98 ? 'machine' : 'navy' });
  B.pipe('pipePaint', [[92.4, y + 2.6, -51.9], [105, y + 2.6, -51.9]], 0.16);
  for (const [k, r, o] of [['lag', 0.3, 0], ['pipePaint', 0.18, 0.7], ['copper', 0.07, 1.1]]) B.pipe(k, [[80.2 + o, y + 0.6, -71], [80.2 + o, y + 0.6, -44.4]], r);
  for (let z = -70; z < -44; z += 3.4) B.box('darkSteel', 1.8, 0.24, 0.14, 80.7, y + 0.16, z);
  for (const z of [-62, -47]) gate(B, [80.2, y + 0.6, z], 0.24, [0, 0, 1]);
  for (const [x, z, yaw] of [[78.7, -41.7, 2.6], [105.3, -73.3, -0.6]]) { tower(B, x, z, y, y + 13, 0.8, 0.55, { r: 0.05, brace: 0.03, bay: 1.1 }); floods(B, [x, y + 13.8, z], yaw, 3, 2, 0.5); }
  // The rich and the lean lines from the cold box.
  pipeBridge(B, F, [66.2, 21, -64], [77.6, 21, -64], { w: 2.6, h: 2, lines: [['lag', 0.36, -0.7], ['lag', 0.28, 0.15], ['copper', 0.08, 0.7]] });
  trestle(B, 76.3, -64, 18.9, 1.8);
  const g = stand(ctx, 'columns', B, { fine: F, seen: 60 });
  g.userData.vents = [[93.5, h2 + 3, -67]];
  return g;
}

/* ---------------------------------------------- the cooling cells */

/** One twisted blade of a fan, lying along x from r0 to r1. */
export function blade(r0, r1, w0, w1, p0, p1, n = 6) {
  const pos = [], idx = [], uv = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, r = r0 + (r1 - r0) * t, w = (w0 + (w1 - w0) * t) / 2, a = p0 + (p1 - p0) * t, c = Math.cos(a), s = Math.sin(a);
    for (const [u, h] of [[-1, 0], [0, 0.07], [1, 0], [0, -0.03]]) { pos.push(r, u * w * s + h * c, u * w * c - h * s); uv.push(r, u); }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + (k + 1) % 4; idx.push(a, a + 4, b, b, a + 4, b + 4); }
  const e = n * 4; idx.push(e, e + 1, e + 2, e, e + 2, e + 3);
  const g = geometry(pos, new Array(pos.length).fill(0), uv, idx.reverse()).toNonIndexed();
  g.computeVertexNormals();
  g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i));
  return g;
}

const CC = { x0: 25.5, x1: 38.5, z0: -27, cell: 12.4, n: 3, y: -9 };
export function buildCoolers(ctx) {
  const B = bucketer(), F = bucketer(), { x0, x1, z0, cell, n, y } = CC, z1 = z0 + cell * n, cx = (x0 + x1) / 2, lo = y + 1.3, eave = y + 5.8, top = y + 9.6;
  platform(B, { x0: x0 - 1.8, x1: x1 + 1.8, z0: z0 - 3.2, z1: z1 + 1.6, y, legs: [z0 - 1.6, z0 + cell, z0 + cell * 2, z1].flatMap(z => [[x0, z], [x1, z]]), legW: 2.2, joists: 3.1 });
  // The basin, cast, with the water lying in it.
  for (const x of [x0, x1]) B.span('concrete', x - 0.18, x + 0.18, y, lo, z0, z1);
  for (const z of [z0, z1]) B.span('concrete', x0, x1, y, lo, z - 0.18, z + 0.18);
  B.span('glassDark', x0 + 0.18, x1 - 0.18, lo - 0.45, lo - 0.4, z0 + 0.18, z1 - 0.18);
  for (let i = 0; i <= n * 3; i++) {
    const z = z0 + (z1 - z0) * i / (n * 3);
    for (const x of [x0, x1]) { B.ibeam('darkSteel', [x, lo, z], [x, top, z], 0.24, 0.2); if (i < n * 3) B.beam('darkSteel', [x, lo + 0.1, z], [x, eave, z + (z1 - z0) / (n * 3)], 0.07, 0.07); }
    if (i % 3 === 0 && i && i < n * 3) B.span('cladding', x0, x1, lo, top, z - 0.05, z + 0.05);
  }
  // Louvres down both long sides, raked outward, and the fill behind them, streaming.
  for (const [x, s] of [[x0, -1], [x1, 1]]) {
    for (let h = lo + 0.45; h < eave; h += 0.62) for (let i = 0; i < n; i++) B.box('casing', 0.06, 0.72, cell - 0.3, x + s * 0.28, h, z0 + cell * (i + 0.5), 0, 0, s * -0.75);
    B.span('roofPlate', Math.min(x - s * 0.9, x - s * 1.0), Math.max(x - s * 0.9, x - s * 1.0), lo + 0.2, eave, z0 + 0.2, z1 - 0.2);
    // The casing over them, in sheet, on girts.
    B.span('casing', Math.min(x + s * 0.12, x + s * 0.2), Math.max(x + s * 0.12, x + s * 0.2), eave, top, z0 - 0.2, z1 + 0.2);
    for (const h of [eave + 0.1, eave + 2, top - 0.1]) B.channel('darkSteel', [x + s * 0.2, h, z0 - 0.2], [x + s * 0.2, h, z1 + 0.2], 0.18, 0.09 * s);
  }
  for (const [z, s] of [[z0, -1], [z1, 1]]) { B.span('casing', x0 - 0.1, x1 + 0.1, lo + 0.2, top, Math.min(z + s * 0.12, z + s * 0.2), Math.max(z + s * 0.12, z + s * 0.2)); for (const h of [lo + 1, eave, eave + 2]) B.channel('darkSteel', [x0, h, z + s * 0.2], [x1, h, z + s * 0.2], 0.18, -0.09 * s); }
  // The fan deck, its rail, the hot-water main down its middle with a branch and a valve to every cell.
  B.span('floor', x0 - 0.5, x1 + 0.5, top, top + 0.1, z0 - 0.5, z1 + 0.5);
  const ty = top + 0.1, Q = [[x0 - 0.45, z0 - 0.45], [x1 + 0.45, z0 - 0.45], [x1 + 0.45, z1 + 0.45], [x0 - 0.45, z1 + 0.45]];
  Q.forEach(([a, b], i) => { const [c, d] = Q[(i + 1) % 4]; B.handrail([a, ty, b], [c, ty, d]); });
  B.pipe('machine', [[x1 - 0.55, y + 0.5, z0 - 2.2], [x1 - 0.55, ty + 0.6, z0 - 2.2], [x1 - 0.55, ty + 0.6, z1 - 1]], 0.4, { seg: 20, bend: 1.6 });
  for (let i = 0; i < n; i++) {
    const cz = z0 + cell * (i + 0.5), R = 4.55, sy = ty + 3.4;
    // The stack: a flared throat in ribbed sheet, banded, its rim rolled.
    const prof = [[R + 0.55, 0], [R + 0.12, 0.7], [R, 1.35], [R + 0.05, 2.1], [R + 0.38, 3.4]];
    B.turn('creamRound', prof, cx - 0.5, ty, cz, { seg: 56, tile: 4 });
    B.geo('roofUv', turned(prof.map(([r, h]) => [r - 0.08, h]).reverse(), 56, { tile: 4 }).translate(cx - 0.5, ty, cz));
    B.ring('darkSteel', R + 0.36, 0.09, cx - 0.5, sy, cz, { seg: 56, tubeSeg: 8 });
    for (const [h, r] of [[0.75, R + 0.14], [2.1, R + 0.09]]) B.ring('darkSteel', r, 0.05, cx - 0.5, ty + h, cz, { seg: 56, tubeSeg: 5 });
    for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, s = Math.sin(a), c = Math.cos(a), P = ([r, h]) => [cx - 0.5 + s * (r + 0.05), ty + h, cz + c * (r + 0.05)]; for (let j = 0; j < 4; j++) B.beam('darkSteel', P(prof[j]), P(prof[j + 1]), 0.06, 0.09); }
    // What turns the fan: a gearbox on a bridge across the throat, a shaft out through the stack to a motor on the deck.
    B.ibeam('darkSteel', [cx - 0.5 - R, ty + 0.75, cz], [cx - 0.5 + R, ty + 0.75, cz], 0.4, 0.3);
    B.turn('navy', [[0.001, 0.95], [0.55, 0.95], [0.6, 1.1], [0.5, 1.5], [0.2, 1.6], [0.001, 1.6]], cx - 0.5, ty, cz, { seg: 20 });
    B.rod('bright', [cx - 0.5 - 0.4, ty + 1.2, cz], [x0 + 1.1, ty + 1.2, cz], 0.07, 10);
    B.box('darkSteel', 0.9, 0.9, 0.6, x0 + 0.4, ty + 0.45, cz); B.turn('navy', [[0.001, -0.6], [0.3, -0.6], [0.34, -0.5], [0.34, 0.5], [0.001, 0.55]], x0 + 0.4, ty + 1.2, cz, { axis: 'x', seg: 18 });
    // A branch off the main over the cell, its valve and its riser into the deck.
    B.pipe('machine', [[x1 - 0.55, ty + 0.6, cz - 5.2], [cx + 3, ty + 0.6, cz - 5.2], [cx + 3, ty, cz - 5.2]], 0.24);
    gate(B, [x1 - 2.1, ty + 0.6, cz - 5.2], 0.2, [1, 0, 0]);
  }
  stairTower(B, x0 + 2.6, z0 - 1.75, y, ty, { lx: 4.8, lz: 2.2, storey: 3.2 });
  pump(B, F, x1 - 4.6, y, z0 - 1.7, 0, { s: 1.15 });
  // The way for the water, up over the ramp's rail to the plinth and the Compressor's jackets.
  const g = stand(ctx, 'cooling-cells', B, { fine: F, seen: 60 });
  g.userData.vents = [];
  for (let i = 0; i < n; i++) {
    const cz = z0 + cell * (i + 0.5), M = bucketer();
    for (let k = 0; k < 8; k++) M.geo('steel', blade(0.55, 4.35, 1.15, 0.7, 0.62, 0.26).rotateY(k / 8 * TAU));
    M.turn('navy', [[0.001, -0.2], [0.5, -0.2], [0.72, -0.12], [0.72, 0.1], [0.5, 0.26], [0.001, 0.36]], 0, 0, 0, { seg: 24 });
    const fan = moving(ctx, `cooling-fan-${i}`, M, (o, t) => { o.rotation.y = t * (2.1 + i * 0.27); }, { shadow: false });
    fan.position.set(cx - 0.5, ty + 1.9, cz);
    g.add(fan);
    g.userData.vents.push([cx - 0.5, ty + 3.2, cz]);
  }
  return g;
}

/* ---------------------------------------------- the control tower */

export function buildControlTower(ctx) {
  const B = bucketer(), F = bucketer(), x = 31, z = 40.5, C = 13, N = 12, on = (r, a, h) => [x + Math.sin(a) * r, h, z + Math.cos(a) * r], A = k => (k + 0.5) / N * TAU;
  // The shaft: cast in lifts, tapering, a stair light in every storey, down into the cloud.
  B.turn('concreteRound', [[4.2, FOOT], [3.3, -12], [2.75, C - 3], [2.75, C - 2.6]], x, 0, z, { seg: 40, tile: 2.7 });
  for (let h = -40; h < C - 4; h += 3.6) { const r = h < -12 ? 4.2 + (3.3 - 4.2) * (h - FOOT) / (-12 - FOOT) : 3.3 - 0.55 * (h + 12) / (C + 9); B.ring('concreteRound', r - 0.02, 0.05, x, h, z, { seg: 40, tubeSeg: 5 }); }
  for (let i = 0; i < 6; i++) { const h = -9 + i * 3.6, r = 3.3 - 0.55 * (h + 12) / (C + 9), a = 3.4 + (i % 2) * 0.5; B.box('glassDark', 0.5, 1.5, 0.1, ...on(r - 0.02, a, h), 0, a, 0); for (const s of [-1, 1]) B.box('steel', 0.08, 1.66, 0.16, ...on(r + 0.01, a + s * 0.095, h), 0, a, 0); B.box('steel', 0.8, 0.09, 0.26, ...on(r + 0.05, a, h - 0.82), 0, a, 0); }
  // The flare under the cab, on fins.
  B.turn('creamRound', [[2.75, C - 2.6], [3.0, C - 2.2], [4.9, C - 0.5], [5.9, C - 0.3], [5.9, C]], x, 0, z, { seg: 48, tile: 5 });
  for (let k = 0; k < N; k++) B.hexa('steel', [on(2.7, A(k) - 0.02, C - 3.4), on(2.7, A(k) + 0.02, C - 3.4), on(2.95, A(k) + 0.02, C - 3.4), on(2.95, A(k) - 0.02, C - 3.4)], [on(2.7, A(k) - 0.02, C - 0.4), on(2.7, A(k) + 0.02, C - 0.4), on(5.7, A(k) + 0.012, C - 0.4), on(5.7, A(k) - 0.012, C - 0.4)]);
  B.turn('floor', [[0.001, C], [5.9, C]].reverse(), x, 0, z, { seg: 48, tile: 0.75 });
  ringWalk(B, x, C, z, 5.9, 7.3, { seg: 48, knees: 24, posts: 24 });
  // The cab: twelve panes raked outward between mullions, over a panelled sill.
  const sill = C + 1.0, head = C + 3.5, r0 = 4.7, r1 = 5.35;
  for (let k = 0; k < N; k++) {
    const a = A(k), b = A(k + 1);
    const wall = (key, ra, ya, rb, yb, d = 0.12) => { const lo = [on(ra - d, a, ya), on(ra, a, ya), on(ra, b, ya), on(ra - d, b, ya)], hi = [on(rb - d, a, yb), on(rb, a, yb), on(rb, b, yb), on(rb - d, b, yb)]; B.hexa(key, lo, hi); };
    wall('cream', r0, C, r0, sill);
    wall('glass', r0 + 0.02, sill + 0.06, r1, head, 0.03);
    B.rod('caseDark', on(r0 + 0.02, a, C), on(r0 + 0.02, a, sill), 0.07, 8); B.rod('caseDark', on(r0 + 0.02, a, sill), on(r1 + 0.02, a, head), 0.075, 8);
    B.beam('caseDark', on(r0 + 0.05, a, sill), on(r0 + 0.05, b, sill), 0.14, 0.12); B.beam('caseDark', on(r1, a, head), on(r1, b, head), 0.16, 0.12);
    // Desks round the inside under the panes, their instruments leaned to the hand; lamps over them.
    if (k % 6 !== 1) {
      const m = (a + b) / 2;
      B.box('case', 1.7, 0.86, 0.6, ...on(4.02, m, C + 0.43), 0, m, 0);
      B.box('caseDark', 1.6, 0.05, 0.62, ...on(4.0, m, C + 0.94), 0.32, m, 0);
      for (const u of [-0.5, 0, 0.5]) B.geo('dial', new THREE.CircleGeometry(0.12, 14).rotateX(-0.9).translate(u, C + 1.02, -3.86).rotateY(m + Math.PI).translate(x, 0, z));
    }
  }
  B.turn('navy', [[0.001, 0], [0.28, 0], [0.05, 0.1], [0.05, 0.5], [0.3, 0.55], [0.32, 0.65], [0.001, 0.68]], x + 1.3, C, z + 1.6, { seg: 16 }); B.box('navyFlat', 0.5, 0.6, 0.08, x + 1.3, C + 1.05, z + 1.35);
  // The roof: a deep eave, a kerb, plant and aerials.
  B.turn('steel', [[0.001, head + 0.02], [6.1, head + 0.02], [6.25, head + 0.12], [6.25, head + 0.42], [6.1, head + 0.5], [0.4, head + 0.95], [0.001, head + 0.95]], x, 0, z, { seg: 48 });
  for (let k = 0; k < 6; k++) { const p = on(3, k / 6 * TAU, head - 0.02); B.turn('glassShade', [[0.001, -0.06], [0.2, -0.06], [0.22, 0]], ...p, { seg: 14 }); B.geo('lantern', new THREE.CircleGeometry(0.17, 14).rotateX(Math.PI / 2).translate(p[0], p[1] - 0.065, p[2])); }
  const ry = head + 0.9;
  for (let k = 0; k < N; k++) { const a = A(k), b = A(k + 1); for (const h of [0.55, 1.05]) B.beam('rail', on(5.9, a, head + 0.5 + h), on(5.9, b, head + 0.5 + h), 0.04, 0.04); B.beam('rail', on(5.9, a, head + 0.5), on(5.9, a, head + 1.55), 0.04, 0.04); }
  B.box('steel', 1.8, 1.1, 1.3, x - 2.2, ry + 0.5, z - 1.4); for (let i = 0; i < 5; i++) B.box('paint2', 1.4, 0.06, 0.03, x - 2.2, ry + 0.25 + i * 0.14, z - 0.74);
  tower(B, x + 2.4, z - 1.8, ry - 0.2, ry + 9, 0.7, 0.25, { r: 0.035, brace: 0.022, bay: 0.8 });
  for (const [h, l] of [[5, 1.6], [6.6, 1.3], [8, 0.9]]) { B.rod('rail', [x + 2.4 - l, ry + h, z - 1.8], [x + 2.4 + l, ry + h, z - 1.8], 0.02, 5); for (const u of [-1, -0.5, 0.5, 1]) B.rod('rail', [x + 2.4 + u * l, ry + h, z - 2.2], [x + 2.4 + u * l, ry + h, z - 1.4], 0.012, 4); }
  // A dish on its yoke.
  const dish = turned([[0.001, 0], [0.5, 0.05], [0.95, 0.2], [1.3, 0.42], [1.34, 0.44], [1.32, 0.46], [0.95, 0.25], [0.5, 0.1], [0.001, 0.05]], 28).rotateX(1.0).rotateY(0.6).translate(x - 1.6, ry + 2.7, z + 2.2);
  B.geo('case', dish); B.rod('darkSteel', [x - 1.6, ry, z + 2.2], [x - 1.6, ry + 2.7, z + 2.2], 0.09, 10); B.rod('caseDark', [x - 1.6, ry + 2.7, z + 2.2], [x - 1.6 + Math.sin(0.6) * 0.85, ry + 3.25, z + 2.2 + Math.cos(0.6) * 0.85], 0.03, 6);
  B.turn('darkSteel', [[0.5, 0], [0.5, 0.2], [0.2, 0.3], [0.2, 1.6], [0.32, 1.65], [0.32, 1.85], [0.001, 1.85]], x + 0.4, ry, z + 0.4, { seg: 18 });
  // The covered gangway to the mooring deck.
  const gy = 4;
  truss(B, [43.75, gy - 0.1, z], [34.0, gy - 0.1, z], { w: 2.4, h: 1.3, bay: 1.6 });
  B.span('floor', 34.0, 43.75, gy - 0.08, gy, z - 1.1, z + 1.1);
  for (const s of [-1, 1]) { B.handrail([34.0, gy, z + s * 1.12], [43.75, gy, z + s * 1.12], { feet: false }); for (let u = 34.2; u < 43.8; u += 1.9) B.beam('steel', [u, gy, z + s * 1.16], [u, gy + 2.6, z + s * 1.16], 0.07, 0.07); }
  B.geo('roofUv', new THREE.CylinderGeometry(1.75, 1.75, 9.75, 20, 1, true, -0.75, 1.5).rotateX(Math.PI / 2).rotateY(Math.PI / 2).translate(38.87, gy + 1.45, z)); // a rolled sheet roof
  B.box('navyFlat', 0.12, 2.3, 1.2, 34.05 - 0.1, gy + 1.15, z);
  const g = stand(ctx, 'control-tower', B, { fine: F, seen: 60 });
  const M = bucketer();
  M.box('case', 3.4, 0.42, 0.16, 0, 0.25, 0); M.box('caseDark', 3.3, 0.3, 0.04, 0, 0.25, 0.1); M.box('darkSteel', 0.5, 0.26, 0.5, 0, 0, -0.1);
  const scan = moving(ctx, 'control-radar', M, (o, t) => { o.rotation.y = -t * 1.15; }, { shadow: false });
  scan.position.set(x + 0.4, ry + 2.0, z + 0.4);
  g.add(scan);
  return g;
}

/* ---------------------------------------------- the hammerhead crane */

const HC = { x: 42, z: 70, y: -0.02, head: 25 };
export function buildCrane(ctx) {
  const B = bucketer(), F = bucketer(), { x, z, y, head } = HC;
  platform(B, { x0: 32, x1: 54, z0: 58.5, z1: 81.5, y, legs: [[34, 60.5], [52, 60.5], [34, 79.5], [52, 79.5], [43, 60.5], [43, 79.5]], legW: 2.2, rail: { minX: [[68.8, 71.2]], maxX: [], minZ: [], maxZ: [] } });
  // The tower: four box legs braced in great crosses, spread at the foot, a stair up one side.
  tower(B, x, z, y, head - 2.2, 8.4, 5.4, { bay: 7.6, r: 0.34, brace: 0.17, key: 'crane2', seg: 14 });
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { B.box('concrete', 1.6, 0.9, 1.6, x + a * 4.2, y + 0.45, z + b * 4.2); F.bolts([[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([u, v]) => [x + a * 4.2 + u, y + 0.93, z + b * 4.2 + v]), [0, 1, 0], 0.07, 0.16); }
  stairTower(B, x - 7.1, z, y, head - 2.6, { lx: 4.4, lz: 2.2, storey: 3.2 });
  B.span('grating', x - 5.0, x + 3.4, head - 2.62, head - 2.56, z - 3.4, z + 3.4);
  for (const s of [-1, 1]) B.handrail([x - 5, head - 2.56, z + s * 3.36], [x + 3.4, head - 2.56, z + s * 3.36], { feet: false }); B.handrail([x + 3.36, head - 2.56, z - 3.4], [x + 3.36, head - 2.56, z + 3.4], { feet: false });
  B.turn('darkSteel', [[2.3, head - 2.2], [2.75, head - 2.2], [2.75, head - 1.2], [2.5, head - 1.15], [2.5, head - 0.6], [2.3, head - 0.6]], x, 0, z, { seg: 48 });
  // Freight stacked on the crane's floor: boxes of gas bottles in their cages, crates, a coil of hose.
  const cage = (cx, cz, h = 0) => placed(B, cx, y + h, cz, 0, T => {
    for (const a of [-0.7, 0.7]) for (const b of [-0.7, 0.7]) T.box('crane', 0.07, 1.9, 0.07, a, 0.95, b);
    for (const q of [0.08, 1.05, 1.86]) { for (const s of [-0.7, 0.7]) { T.box('crane', 1.46, 0.07, 0.05, 0, q, s); T.box('crane', 0.05, 0.07, 1.46, s, q, 0); } }
    T.box('darkSteel', 1.4, 0.05, 1.4, 0, 0.1, 0);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) T.turn((i + j) % 3 ? 'machine' : 'navy', [[0.14, 0], [0.14, 1.2], [0.1, 1.33], [0.045, 1.38], [0.045, 1.5], [0.001, 1.5]], (i - 1.5) * 0.33, 0.13, (j - 1.5) * 0.33, { seg: 10 });
  });
  for (const [a, b] of [[49, 62], [51, 62], [49, 64], [51, 64], [49, 77.6], [51, 77.6]]) cage(a, b);
  cage(50, 62, 1.94);
  placed(B, 45.5, y, 61.6, 0.04, T => container(T, 'oxide')); placed(B, 45.8, y, 78.4, -0.03, T => container(T, 'navyFlat')); placed(B, 45.7, y + 2.62, 78.3, 0.02, T => container(T, 'cream'));
  // The way over from the landing stage.
  truss(B, [24.4, y - 0.12, 70], [31.9, y - 0.12, 70], { w: 2.4, h: 1.4, bay: 1.5 });
  B.span('floor', 24.4, 31.9, y - 0.1, y, 68.85, 71.15); for (const s of [-1, 1]) B.handrail([24.4, y, 70 + s * 1.12], [31.9, y, 70 + s * 1.12], { feet: false });
  const g = stand(ctx, 'crane', B, { fine: F, seen: 60 });

  /* What slews: the jib and its counter-jib, the king post and its stays, the winch house and the weights, the trolley with its load. */
  const J = bucketer(), L1 = 34, L2 = 13, d = 3.2;
  J.turn('darkSteel', [[0.001, -0.6], [2.4, -0.6], [2.4, 0], [0.001, 0]], 0, 0, 0, { seg: 40 });
  for (const s of [-1.3, 1.3]) {
    for (const [h, r] of [[0.2, 0.2], [d, 0.15]]) J.rod('crane2', [-L2, h, s], [h > 1 ? L1 - 3 : L1, h, s], r, 10);
    const n = 20, X = i => -L2 + (L1 + L2) * i / n;
    for (let i = 0; i < n; i++) { const a = X(i), b = X(i + 1), top = u => Math.min(d, 0.4 + (L1 - u) * 0.95); J.beam('crane', i % 2 ? [a, top(a), s] : [a, 0.2, s], i % 2 ? [b, 0.2, s] : [b, top(b), s], 0.13, 0.13); J.beam('crane', [a, 0.2, s], [a, top(a), s], 0.11, 0.11); }
  }
  for (let i = 0; i <= 20; i++) { const u = -L2 + (L1 + L2) * i / 20; J.beam('crane', [u, 0.2, -1.3], [u, 0.2, 1.3], 0.13, 0.16); if (u < L1 - 4) { J.beam('crane', [u, d, -1.3], [u, d, 1.3], 0.11, 0.11); if (i < 18) J.beam('crane', [u, d, i % 2 ? 1.3 : -1.3], [u + 2.35, d, i % 2 ? -1.3 : 1.3], 0.07, 0.07); } }
  // The walk along the jib, outside its south face.
  J.beam('grating', [-L2, 0.36, 1.85], [L1 - 1, 0.36, 1.85], 0.7, 0.04); for (const h of [0.95, 1.45]) J.rod('rail', [-L2, h, 2.18], [L1 - 1, h, 2.18], 0.022, 5); for (let u = -L2; u < L1; u += 2.3) J.beam('rail', [u, 0.36, 2.18], [u, 1.45, 2.18], 0.04, 0.04);
  for (const s of [-1.3, 1.3]) { J.rod('crane2', [-1.5, d, s], [0, d + 7.2, 0], 0.17, 10); J.rod('crane2', [1.5, d, s], [0, d + 7.2, 0], 0.17, 10); for (const u of [L1 * 0.42, L1 * 0.8]) J.rod('rail', [0, d + 7.1, 0], [u, d, s], 0.05, 6); J.rod('rail', [0, d + 7.1, 0], [-L2 + 1.5, d, s], 0.06, 6); }
  J.turn('darkSteel', [[0.001, -0.3], [0.4, -0.3], [0.4, 0.3], [0.001, 0.3]], 0, d + 7.2, 0, { axis: 'z', seg: 18 });
  J.span('cream', -L2 + 0.6, -L2 + 5.4, 0.5, 3.0, -1.2, 1.2); J.span('roofPlate', -L2 + 0.4, -L2 + 5.6, 3.0, 3.12, -1.45, 1.45); // the winch house
  for (const s of [-1, 1]) for (const u of [1.4, 2.7, 4]) J.box('glassDark', 0.8, 0.7, 0.05, -L2 + u + 0.3, 2.0, s * 1.2);
  for (let i = 0; i < 4; i++) J.span('concrete', -L2 + 0.4 + i * 0.95, -L2 + 1.25 + i * 0.95, -1.9, 0.05, -1.5, 1.5);
  // The driver's cab, hung under the root of the jib.
  J.span('cream', 3.0, 5.0, -2.3, -1.4, 1.45, 3.1); J.span('glass', 3.02, 4.98, -1.4, -0.35, 1.47, 3.08); J.span('steel', 2.9, 5.1, -0.35, -0.22, 1.35, 3.2); for (const a of [3.02, 4.98]) for (const b of [1.47, 3.08]) J.beam('caseDark', [a, -1.4, b], [a, -0.35, b], 0.07, 0.07);
  const slew = t => Math.sin(t * TAU / 96) * 0.2 - 0.02;
  const jib = moving(ctx, 'crane-jib', J, (o, t) => { o.rotation.y = slew(t); });
  jib.position.set(x, head, z);
  g.add(jib);
  const K = bucketer(), D = 17;
  for (const u of [-0.9, 0.9]) for (const s of [-1.05, 1.05]) K.turn('darkSteel', [[0.001, -0.1], [0.24, -0.1], [0.24, 0.1], [0.001, 0.1]], u, -0.1, s, { axis: 'z', seg: 14 });
  K.box('crane', 2.4, 0.24, 2.4, 0, -0.38, 0); K.turn('darkSteel', [[0.001, -0.5], [0.3, -0.5], [0.3, 0.5], [0.001, 0.5]], 0, -0.6, 0, { axis: 'z', seg: 16 });
  for (const [a, b] of [[-0.28, -0.2], [0.28, -0.2], [-0.28, 0.2], [0.28, 0.2]]) K.rod('cable', [a, -0.6, b], [a * 0.8, -D + 1.3, b], 0.022, 5);
  K.box('crane', 0.7, 1.0, 0.5, 0, -D + 0.9, 0); K.turn('darkSteel', [[0.001, -0.28], [0.3, -0.28], [0.3, 0.28], [0.001, 0.28]], 0, -D + 1.0, 0, { axis: 'z', seg: 14 }); K.pipe('darkSteel', [[0, -D + 0.45, 0], [0, -D + 0.1, 0], [0.22, -D - 0.1, 0], [0.1, -D - 0.36, 0], [-0.16, -D - 0.26, 0]], 0.06, { bend: 1.4 });
  for (const [a, b] of [[-2.9, -1.1], [2.9, -1.1], [2.9, 1.1], [-2.9, 1.1]]) K.rod('cable', [0, -D - 0.3, 0], [a, -D - 3.0, b], 0.018, 5);
  placed(K, 0, -D - 5.62, 0, 0, T => container(T, 'machineFlat'));
  const load = moving(ctx, 'crane-load', K, (o, t) => { const u = 23 + Math.sin(t * TAU / 61) * 5, a = slew(t); o.position.set(x + Math.cos(a) * u, head, z - Math.sin(a) * u); o.rotation.set(Math.sin(t * 0.7) * 0.006, a, Math.sin(t * 0.8 + 1) * 0.008); }, { shadow: false });
  load.position.set(x + 23, head, z);
  g.add(load);
  return g;
}

/** A freight container, 6 m: ribbed sides, corner castings, doors with their bars. Its foot at y 0, along x. */
function container(T, key) {
  const L = 6.06, W = 2.44, H = 2.59;
  T.span(key, -L / 2 + 0.06, L / 2 - 0.06, 0.14, H - 0.06, -W / 2 + 0.06, W / 2 - 0.06);
  for (const s of [-1, 1]) { for (const h of [0.08, H - 0.05]) T.span(key, -L / 2, L / 2, h - 0.08, h + 0.05, s * W / 2 - 0.05, s * W / 2 + 0.05); for (let u = -L / 2 + 0.3; u < L / 2 - 0.2; u += 0.28) T.box(key, 0.13, H - 0.32, 0.07, u, H / 2, s * (W / 2 - 0.045)); }
  for (const a of [-1, 1]) for (const b of [-1, 1]) { T.box(key, 0.12, H, 0.12, a * (L / 2 - 0.06), H / 2, b * (W / 2 - 0.06)); for (const h of [0.06, H - 0.06]) T.box('darkSteel', 0.18, 0.12, 0.17, a * (L / 2 - 0.08), h, b * (W / 2 - 0.08)); }
  for (const b of [-0.8, -0.35, 0.35, 0.8]) T.rod('rail', [L / 2 - 0.02, 0.2, b], [L / 2 - 0.02, H - 0.2, b], 0.025, 6);
  for (const h of [0.4, 1.3, 2.2]) T.box(key, 0.05, 0.1, W - 0.3, L / 2 - 0.03, h, 0);
}

/* ---------------------------------------------- the freight ship */

const FS = { x: 99, y: 25, z: 82, L: 38, r: 9 };
/** The hull's radius at `t` (-1 the bow, 1 the tail) as a share of its greatest. */
const line = t => (t < -0.35 ? Math.sqrt(Math.max(0, 1 - ((t + 0.35) / 0.65) ** 2)) : t < 0.15 ? 1 : 1 - 0.93 * ((t - 0.15) / 0.85) ** 1.9);

export function buildFreighter(ctx) {
  const B = bucketer(), F = bucketer(), { x, y, z, L, r } = FS, N = 24, M = 44;
  const P = (t, k, o = 0) => { const a = k / N * TAU, q = line(t) * r + o; return [x + Math.sin(a) * q, y + Math.cos(a) * q, z + t * L]; };
  // Doped cloth drawn over ring frames and girders: flat between the girders, drawn in a little between the frames.
  for (const [key, from, to] of [['navy', 0, 5], ['skin', 5, 38], ['navy', 38, M]]) {
    const pos = [], uv = [], idx = [];
    for (let k = 0; k < N; k++) for (let i = from; i <= to; i++) { const t = -1 + 2 * i / M; for (const e of [0, 1]) { pos.push(...P(t, k + e, i % 2 ? -0.05 : 0)); uv.push(e * 2.35 + k * 2.35, (t + 1) * L); } }
    const w = (to - from + 1) * 2;
    for (let k = 0; k < N; k++) for (let i = 0; i < to - from; i++) { const a = k * w + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = geometry(pos, new Array(pos.length).fill(0), uv, idx); g.computeVertexNormals(); B.geo(key, g);
  }
  for (let k = 0; k < N; k++) for (let i = 1; i < M; i += 2) B.beam('steel', P(-1 + 2 * i / M, k, 0.0), P(-1 + 2 * Math.min(M - 0.5, i + 2) / M, k, 0.0), 0.05, 0.05);
  for (let i = 4; i < M; i += 4) { const t = -1 + 2 * i / M; B.ring('steel', line(t) * r + 0.01, 0.045, x, y, z + t * L, { axis: 'z', seg: N, tubeSeg: 4 }); }
  // Bow cap with its mooring cone.
  B.turn('steel', [[0.001, -1.5], [0.18, -1.45], [0.2, -0.8], [0.5, -0.5], [1.5, 0.12], [2.4, 0.7]], x, y, z - L, { axis: 'z', seg: 24 });
  // Four tail planes, ribbed, each with its rudder set off a few degrees, stayed to one another.
  for (let k = 0; k < 4; k++) {
    const q = new THREE.Matrix4().makeRotationZ(k * Math.PI / 2 + Math.PI / 4).setPosition(x, y, z), T = bucketer(), z0 = L * 0.66, z1 = L * 0.93;
    T.hexa('skin', [[-0.22, 2.6, z0], [-0.22, 2.6, z1], [0.22, 2.6, z1], [0.22, 2.6, z0]].reverse(), [[-0.08, 10.6, z0 + 5.4], [-0.08, 10.6, z1], [0.08, 10.6, z1], [0.08, 10.6, z0 + 5.4]].reverse());
    const rud = bucketer(); rud.hexa('navy', [[-0.12, 2.0, 0.1], [-0.05, 2.0, 3.2], [0.05, 2.0, 3.2], [0.12, 2.0, 0.1]].reverse(), [[-0.06, 10.4, 0.1], [-0.03, 10.4, 2.6], [0.03, 10.4, 2.6], [0.06, 10.4, 0.1]].reverse());
    for (const g of rud.buckets.get('navy')) T.geo('navy', g.applyMatrix4(new THREE.Matrix4().makeRotationY(k % 2 ? 0.12 : -0.1).setPosition(0, 0, z1)));
    for (let i = 1; i < 6; i++) { const h = 2.6 + i * 1.4; for (const s of [-1, 1]) T.beam('steel', [s * (0.24 - i * 0.026), h, z0 + 5.4 * (h - 2.6) / 8], [s * (0.24 - i * 0.026), h, z1], 0.03, 0.07); }
    T.rod('cable', [0, 9, z0 + 6.4], [9 * Math.SQRT1_2 * 1.0, 9 * 0.0 + 0.0, z0 + 6.4].map((v, i) => (i === 1 ? 0.01 : i === 0 ? 9 : v)), 0.025, 5);
    for (const [key, gs] of T.buckets) for (const g of gs) B.geo(key, g.applyMatrix4(q));
  }
  // The keel gangway, and the cars: the bridge forward, the hold amidships with its doors open and a pallet in the falls, four engine cars.
  const by = y - r, zc = z - 21;
  B.beam('steel', [x, by - 0.1, z - 24], [x, by - 0.1, z + 14], 1.6, 0.3);
  const car = (z0, z1, w, h, key) => {
    const top = by - 0.25, lo = top - h, n = 9, half = (t => w * Math.sqrt(Math.max(0.12, 1 - Math.abs(t) ** 3.4)));
    for (let i = 0; i < n; i++) { const t0 = -1 + 2 * i / n, t1 = -1 + 2 * (i + 1) / n, a = half(t0), b = half(t1), za = (z0 + z1) / 2 + t0 * (z1 - z0) / 2, zb = (z0 + z1) / 2 + t1 * (z1 - z0) / 2, slab = (k, y0, y1, s = 1) => B.hexa(k, [[x - a * s, y0, za], [x - b * s, y0, zb], [x + b * s, y0, zb], [x + a * s, y0, za]], [[x - a * s, y1, za], [x - b * s, y1, zb], [x + b * s, y1, zb], [x + a * s, y1, za]]);
      slab(key, lo, lo + h * 0.42); slab('glassDark', lo + h * 0.42, lo + h * 0.78, 0.985); slab(key, lo + h * 0.78, top);
      for (const s of [-1, 1]) B.beam('steel', [x + s * a, lo + h * 0.4, za], [x + s * a, lo + h * 0.8, za], 0.07, 0.07); }
  };
  car(zc - 5, zc + 5, 1.8, 2.5, 'cream');
  car(z - 9, z + 9, 2.4, 3.0, 'cream');
  for (const s of [-1, 1]) { B.box('cream', 0.1, 2.0, 3.4, x + s * 2.95, by - 1.6, z + 0.2, 0, 0, s * 0.5); B.box('caseDark', 0.05, 2.1, 3.2, x + s * 2.44, by - 1.5, z + 0.2); }
  const ENG = [[-1, -11], [1, -11], [-1, 13], [1, 13]];
  for (const [s, o] of ENG) {
    const ex = x + s * (r * line(o / L) * 0.72 + 3.1), ey = y - r * 0.74, ez = z + o;
    B.turn('machine', [[0.001, -2.0], [0.5, -1.9], [0.85, -1.2], [0.95, -0.2], [0.85, 1.2], [0.5, 2.1], [0.24, 2.35], [0.001, 2.35]], ex, ey, ez, { axis: 'z', seg: 22 });
    B.turn('darkSteel', [[0.72, -1.92], [0.82, -1.75], [0.7, -1.7]], ex, ey, ez, { axis: 'z', seg: 22 });
    for (const u of [-0.4, 0, 0.4]) B.pipe('darkSteel', [[ex + s * 0.8, ey + 0.35, ez + u], [ex + s * 1.12, ey + 0.55, ez + u], [ex + s * 1.12, ey + 0.55, ez + u + 0.5]], 0.07, { seg: 6 });
    for (const [a, b] of [[-1.1, 0.5], [1.1, 0.5], [-0.8, -0.3], [0.9, -0.3]]) B.rod('steel', [ex - s * 0.4, ey + 0.6, ez + a * 0.8], [x + s * r * line(o / L) * (0.62 + b * 0.32), y - r * line(o / L) * (0.76 - b * 0.42), ez + a * 1.6], 0.07, 6);
  }
  // Lines from the bow and the flank down to bollards on the crane's floor.
  for (const [a, b, sag] of [[[x - 1, y - 2.5, z - L + 2.2], [53.4, 0.5, 59.4], 5], [P(0.05, 17), [53.4, 0.5, 80.6], 3], [P(-0.4, 17), [53.4, 0.5, 66], 3]]) { catenary(B, 'cable', a, b, sag, 0.05, 14); B.turn('darkSteel', [[0.2, 0], [0.13, 0.1], [0.13, 0.42], [0.22, 0.5], [0.001, 0.54]], b[0], 0, b[2], { seg: 14 }); }
  const g = stand(ctx, 'freight-ship', B, { fine: F, seen: 60 });
  ENG.forEach(([s, o], i) => {
    const Q = bucketer();
    for (let k = 0; k < 3; k++) Q.geo('oxide', blade(0.18, 1.9, 0.36, 0.2, 0.9, 0.35, 5).rotateX(Math.PI / 2).rotateZ(k / 3 * TAU));
    Q.turn('bright', [[0.001, -0.18], [0.22, -0.15], [0.24, 0.1], [0.12, 0.34], [0.001, 0.4]], 0, 0, 0, { axis: 'z', seg: 16 });
    const prop = moving(ctx, `freight-prop-${i}`, Q, (o2, t) => { o2.rotation.z = t * 1.3 * s + i; }, { shadow: false });
    prop.position.set(x + s * (r * line(o / L) * 0.72 + 3.1), y - r * 0.74, z + o + 2.55);
    g.add(prop);
  });
  return g;
}

/* ---------------------------------------------- the vent derrick */

export function buildDerrick(ctx) {
  const B = bucketer(), F = bucketer(), x = 30, z = -88, top = 74, y0 = FOOT, w = h => 12 - 9.6 * (h - y0) / (top - y0);
  tower(B, x, z, y0, top, 12, 2.4, { r: 0.24, brace: 0.09, key: 'derrick', seg: 10 });
  for (const [i, h] of [-4, 12, 28, 43, 57, 70].entries()) {
    const q = w(h) / 2 + 1.1;
    B.span('grating', x - q, x + q, h - 0.05, h, z - q, z + q);
    const C = [[-q, -q], [q, -q], [q, q], [-q, q]];
    C.forEach(([a, b], k) => { const [c, d] = C[(k + 1) % 4]; B.handrail([x + a, h, z + b], [x + c, h, z + d], { feet: false }); B.beam('darkSteel', [x + a, h - 0.14, z + b], [x + c, h - 0.14, z + d], 0.12, 0.2); });
    if (i < 5) { const n = [-4, 12, 28, 43, 57, 70][i + 1]; placed(B, x + (i % 2 ? -1 : 1) * (w(n) / 2 + 0.55), h, z, i % 2 ? -Math.PI / 2 : Math.PI / 2, T => T.ladder([0, 0, 0], n - h + 1, 'x', 1)); }
  }
  // Three risers up its middle, clamped at every platform, their tips above it.
  for (const [a, b, r, key, h] of [[0, -0.4, 0.42, 'lagUv', 78], [0.7, 0.45, 0.24, 'creamRound', 75.5], [-0.7, 0.45, 0.24, 'paintRound', 74.8]]) {
    B.turn(key, [[r, -6], [r, h]], x + a, 0, z + b, { seg: 18, tile: 2 });
    for (let q = 0; q < h; q += 7.4) B.flange('steel', [x + a, q, z + b], [0, 1, 0], r, { bolts: 10, t: 0.05 });
    B.turn('steel', [[r, h], [r * 1.8, h + 0.4], [r * 1.8, h + 1.5], [r * 1.6, h + 1.5], [r * 1.6, h + 0.5], [r * 0.9, h + 0.1]], x + a, 0, z + b, { seg: 18 });
  }
  // The bridge that feeds it, from under the cold deck.
  pipeBridge(B, F, [47.6, 8.4, -66], [36.6, 8.4, -83], { w: 2.6, h: 1.9, lines: [['lag', 0.4, -0.6], ['paintRound', 0.22, 0.2], ['creamRound', 0.18, 0.75]] });
  const g = stand(ctx, 'vent-derrick', B, { fine: F, seen: 50 });
  g.userData.vents = [[x, 79.6, z - 0.4]];
  return g;
}

/** The mooring deck's own bladder, dressed as the craft it is: fins on its tail, a net of lines, engine cars off its gondola. */
export function buildMooredTrim(ctx) {
  const B = bucketer(), bag = { x: 67, y: 23.5, z: 25, a: 24, b: 9.5, c: 10 };
  for (let k = 0; k < 4; k++) {
    const T = bucketer(), h = k % 2 ? [3.6, 9.2] : [3.4, 9.4];
    T.hexa('skin', [[-21.6, h[0] - 1.9, -0.2], [-13.6, h[0] + 3.0, -0.2], [-13.6, h[0] + 3.0, 0.2], [-21.6, h[0] - 1.9, 0.2]].reverse(), [[-22.6, h[1], -0.07], [-18.6, h[1], -0.07], [-18.6, h[1], 0.07], [-22.6, h[1], 0.07]].reverse());
    T.hexa('navy', [[-24.6, h[0] - 1.6, -0.05], [-21.7, h[0] - 1.9, -0.1], [-21.7, h[0] - 1.9, 0.1], [-24.6, h[0] - 1.6, 0.05]].reverse(), [[-24.9, h[1] - 0.2, -0.03], [-22.7, h[1] - 0.2, -0.06], [-22.7, h[1] - 0.2, 0.06], [-24.9, h[1] - 0.2, 0.03]].reverse());
    const m = new THREE.Matrix4().makeRotationX(k * Math.PI / 2).setPosition(bag.x, bag.y, bag.z);
    for (const [key, gs] of T.buckets) for (const g of gs) B.geo(key, g.applyMatrix4(m));
  }
  const g = stand(ctx, 'moored-trim', B);
  // It is the bag's own (`decks.js` `bags`), so it is the works' fabric and not a body beside it.
  g.userData.phys = 'ground';
  const props = [];
  for (const s of [-1, 1]) {
    const E = bucketer(), ex = 70, ey = 7.2, ez = 25 + s * 10.4;
    E.turn('machine', [[0.001, -1.7], [0.42, -1.6], [0.7, -1.0], [0.78, 0], [0.7, 1.0], [0.4, 1.7], [0.2, 1.9], [0.001, 1.9]], ex, ey, ez, { axis: 'x', seg: 22 });
    for (const [a, h] of [[-0.8, 0.8], [0.8, 0.8], [-0.8, -0.9], [0.8, -0.9]]) E.rod('steel', [ex + a * 0.6, ey + h * 0.3, ez - s * 0.5], [ex + a * 1.6, ey + h * 1.6, 25 + s * 6.32], 0.06, 8);
    E.beam('grating', [ex - 0.2, ey - 0.75, ez - s * 0.7], [ex - 0.2, ey - 0.75, 25 + s * 6.32], 0.6, 0.04);
    const pod = stand(ctx, `gondola-engine-${s > 0 ? 's' : 'n'}`, E); props.push(pod);
    const Q = bucketer();
    for (let k = 0; k < 3; k++) Q.geo('oxide', blade(0.16, 1.7, 0.34, 0.18, 0.9, 0.35, 5).rotateX(Math.PI / 2).rotateZ(k / 3 * TAU).rotateY(Math.PI / 2));
    Q.turn('bright', [[0.001, -0.18], [0.2, -0.15], [0.22, 0.1], [0.12, 0.3], [0.001, 0.36]], 0, 0, 0, { axis: 'x', seg: 16 });
    const prop = moving(ctx, `gondola-prop-${s}`, Q, (o, t) => { o.rotation.x = t * 1.1 * s; }, { shadow: false });
    prop.position.set(ex + 2.05, ey, ez);
    pod.add(prop);
  }
  return [g, ...props];
}
