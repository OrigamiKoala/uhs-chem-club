/**
 * brinewire/tower.js — THE CONTROL TOWER at the barrage's north end. At its foot a room off the crest road, with one tall window over the
 * tailwater, where the sluices and the machines are worked from; over it a brick shaft with a voltmeter on each face, four metres across, and
 * an arcaded lantern under a copper dome.
 *
 * The room's shape is the plan's (`TOWER`). The iron stair in its corner goes up through the ceiling and is not climbed.
 */

import * as THREE from 'three';
import { TOWER, CREST, DECK, WALL } from './barrage-plan.js';
import { bucketer, flush, wall, rectPts, frame, dome, dial, standPieces } from './build.js';
import { kitFor } from '../kettle/kit.js';
import { buildShaft } from '../lib/shafts.js';
import { BRINEWIRE_SUN } from './atmosphere.js';

const W = TOWER, F = CREST, T = W.wall, X0 = W.minX, X1 = W.maxX, Z0 = W.minZ, Z1 = W.maxZ, CEIL = F + W.roof;
const O = { x0: X0 - T, x1: X1 + T, z0: Z0 - T, z1: Z1 + T };
const CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2, BASE = 19.2, DOOR_C = (W.door[0] + W.door[1]) / 2;
const WIN = { c: (W.window.z[0] + W.window.z[1]) / 2, half: (W.window.z[1] - W.window.z[0]) / 2, y0: W.window.y[0], y1: W.window.y[1], flat: true };
/** The four faces of a square plan: a point `u` along the face, `d` out from the middle. */
const FACES = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([nx, nz]) => ({ nx, nz, axis: nx ? 'x' : 'z', at: (u, y, d) => [CX + nx * d + nz * u, y, CZ + nz * d + nx * u], dir: `${nx + nz < 0 ? '-' : ''}${nx ? 'x' : 'z'}` }));
const slab = (B, key, f, u0, u1, y0, y1, d0, d1) => { const a = f.at(u0, y0, d0), b = f.at(u1, y1, d1); B.span(key, Math.min(a[0], b[0]), Math.max(a[0], b[0]), y0, y1, Math.min(a[2], b[2]), Math.max(a[2], b[2])); };

function base(B) {
  const side = [{ c: CX - 2.6, half: 1.1, y0: 13.6, y1: 16.9 }, { c: CX + 2.6, half: 1.1, y0: 13.6, y1: 16.9 }];
  wall(B, 'block', 'x', O.x0, X0, rectPts(O.z0, O.z1, 11.7, BASE), [{ c: DOOR_C, half: 1.8, y0: 11.75, y1: F + 3.2, flat: true }]);
  wall(B, 'block', 'x', X1, O.x1, rectPts(O.z0, O.z1, 11.7, BASE), [WIN]);
  for (const [a, b] of [[O.z0, Z0], [Z1, O.z1]]) wall(B, 'block', 'z', a, b, rectPts(X0, X1, 11.7, BASE), side);
  B.span('concreteDark', O.x0, O.x1, 11.2, 11.72, O.z0, O.z1);
  // The room: boarded floor, a boarded dado, a beamed ceiling.
  B.span('concreteDark', X0, X1, 11.7, F - 0.05, Z0, Z1); B.span('timber', X0, X1, F - 0.05, F, Z0, Z1);
  B.span('marble', WALL.roadE, X0, F - 0.3, F, ...W.door);
  B.span('cast', X0, X1, CEIL, CEIL + 0.3, Z0, Z1);
  for (let i = 1; i < 5; i++) B.span('timberDark', X0, X1, CEIL - 0.32, CEIL, Z0 + 12 * i / 5 - 0.16, Z0 + 12 * i / 5 + 0.16);
  for (const [x0, x1, z0, z1] of [[X0, X0 + 0.05, Z0, W.door[0] - 0.3], [X0, X0 + 0.05, W.door[1] + 0.3, Z1], [X0, X1, Z0, Z0 + 0.05], [X0, X1, Z1 - 0.05, Z1], [X1 - 0.05, X1, Z0, Z1]]) {
    B.span('timberDark', x0, x1, F, F + 1.0, z0, z1); B.span('timber', x0 - 0.0, x1 + (x1 - x0 < 1 ? 0.04 : 0), F + 1.0, F + 1.07, z0, z1 + (z1 - z0 < 1 ? 0.04 : 0));
  }
  frame(B, 'x', X1 + 0.32, WIN, { nu: 10, pane: 0.95, sill: 'coping', out: 0.45 });
  for (const o of side) { frame(B, 'z', O.z0 + 0.3, o, { nu: 4, pane: 0.9, sill: 'coping', out: -0.42 }); frame(B, 'z', O.z1 - 0.3, o, { nu: 4, pane: 0.9, sill: 'coping', out: 0.42 }); }
  // Outside: corner piers of dressed stone, a plinth, a lintel over the great window, a cornice, a copper apron up to the shaft.
  for (const [x, z] of [[O.x0, O.z0], [O.x1, O.z0], [O.x0, O.z1], [O.x1, O.z1]]) {
    const sx = Math.sign(x - CX), sz = Math.sign(z - CZ);
    B.box('ashlar', 1.3, BASE - 12.4, 1.3, x - sx * 0.45, (BASE + 12.4) / 2, z - sz * 0.45); B.box('coping', 1.45, 0.4, 1.45, x - sx * 0.45, BASE - 0.5, z - sz * 0.45);
  }
  B.span('coping', O.x1 - 0.1, O.x1 + 0.22, WIN.y1, WIN.y1 + 0.55, WIN.c - WIN.half - 0.5, WIN.c + WIN.half + 0.5);
  for (const [h, d] of [[0.28, 0.2], [0.26, 0.48], [0.14, 0.62]].map((v, i) => [[BASE + [0, 0.28, 0.54][i], BASE + [0.28, 0.54, 0.68][i]], v[1]])) B.span('coping', O.x0 - d, O.x1 + d, ...h, O.z0 - d, O.z1 + d);
  const y = BASE + 0.68, q = (d, yy) => [[CX - d, yy, CZ + d], [CX + d, yy, CZ + d], [CX + d, yy, CZ - d], [CX - d, yy, CZ - d]];
  B.hexa('copperBox', q(6.75, y), q(4.45, y + 1.9));
  for (const f of FACES) for (let u = -6; u <= 6; u += 1.0) B.beam('copperBox', f.at(u, y + 0.05, 6.72), f.at(u * 0.66, y + 1.93, 4.44), 0.05, 0.06);
  // The door: a stone surround with a bracketed hood, a panelled leaf standing open.
  const x = WALL.roadE;
  for (const [a, b] of [[W.door[0] - 0.8, W.door[0]], [W.door[1], W.door[1] + 0.8]]) { B.span('ashlar', x - 0.18, X0, F - 0.2, F + 3.6, a, b); B.span('coping', x - 0.26, O.x0 + 0.05, F, F + 0.35, a - 0.06, b + 0.06); }
  B.span('ashlar', x - 0.18, O.x0, F + 3.2, F + 4.1, W.door[0] - 0.8, W.door[1] + 0.8); B.span('ashlar', O.x0, X0, F + 3.2, F + 3.6, W.door[0] - 0.8, W.door[1] + 0.8);
  B.span('coping', x - 0.7, O.x0 + 0.05, F + 4.1, F + 4.35, W.door[0] - 1.1, W.door[1] + 1.1); B.span('copperBox', x - 0.76, O.x0 + 0.05, F + 4.35, F + 4.42, W.door[0] - 1.16, W.door[1] + 1.16);
  B.box('enamel', 1.05, 3.05, 0.07, x + 0.62, F + 1.56, W.door[0] + 0.05); for (const yy of [0.6, 1.55, 2.5]) B.box('timberDark', 0.72, 0.7, 0.03, x + 0.62, F + yy, W.door[0] + 0.1); B.rod('brass', [x + 0.2, F + 1.0, W.door[0] + 0.16], [x + 0.2, F + 1.5, W.door[0] + 0.16], 0.018);
}

/** The shaft, its slot windows, the voltmeters, the lantern and the dome. */
function shaft(B) {
  const y0 = BASE + 2.4, y1 = 35.6, R = 4.1;
  const slots = [-1.5, 0, 1.5].map(c => ({ c, half: 0.36, y0: y0 + 1.4, y1: y0 + 8.2 }));
  B.box('ashlar', 2 * R + 0.7, 0.7, 2 * R + 0.7, CX, y0 - 0.2, CZ);
  for (const f of FACES) {
    // One wall a face, the slots cut through it, dark glazing behind.
    const mid = f.axis === 'x' ? CZ : CX, a = (f.axis === 'x' ? CX : CZ) + (f.nx + f.nz) * R, b = a - (f.nx + f.nz) * 0.6, w = f.axis === 'x' ? R : R - 0.6;
    wall(B, 'block', f.axis, Math.min(a, b), Math.max(a, b), rectPts(mid - w, mid + w, y0, y1), slots.map(s => ({ ...s, c: s.c + mid })));
    for (const s of slots) { slab(B, 'glassDark', f, s.c - 0.4, s.c + 0.4, s.y0 - 0.05, s.y1, R - 0.5, R - 0.45); for (let y = s.y0 + 0.9; y < s.y1; y += 0.9) slab(B, 'darkSteel', f, s.c - 0.36, s.c + 0.36, y - 0.03, y + 0.03, R - 0.45, R - 0.39); slab(B, 'coping', f, s.c - 0.55, s.c + 0.55, s.y0 - 0.2, s.y0, R - 0.1, R + 0.16); }
    // Stone buttresses at the corners, stepping in; string courses; the dial in its stone ring.
    for (const s of [-1, 1]) { slab(B, 'ashlar', f, s * R - 0.55, s * R + 0.55, y0, 29.5, R - 0.4, R + 0.34); slab(B, 'coping', f, s * R - 0.62, s * R + 0.62, 29.5, 29.75, R - 0.4, R + 0.42); slab(B, 'ashlar', f, s * R - 0.42, s * R + 0.42, 29.75, y1, R - 0.4, R + 0.2); }
    slab(B, 'coping', f, -R, R, 30.1, 30.4, R - 0.1, R + 0.16);
    const c = f.at(0, 32.95, R), face = f.nx ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0];
    B.cyl('coping', 2.36, 2.36, 0.3, 40, ...f.at(0, 32.95, R + 0.04), ...face);
    dial(B, ...f.at(0, 32.95, R + 0.18), 1.86, f.dir, 0.62, { rim: 'bronze', ticks: 11 });
    void c;
  }
  // The cornice, the balcony with its rail, the arcaded lantern.
  for (const [a, b, d] of [[y1, y1 + 0.3, 0.3], [y1 + 0.3, y1 + 0.55, 0.62], [y1 + 0.55, y1 + 0.75, 0.86]]) B.span('coping', CX - R - d, CX + R + d, a, b, CZ - R - d, CZ + R + d);
  for (const f of FACES) for (let u = -R; u <= R + 0.01; u += R / 5) slab(B, 'coping', f, u - 0.13, u + 0.13, y1 + 0.02, y1 + 0.32, R - 0.1, R + 0.56);
  const L = y1 + 0.75, D = R + 0.62;
  for (const f of FACES) B.handrail(f.at(-D, L, D), f.at(D, L, D), { toe: false });
  const r = 2.75, n = 8, h = 3.5;
  B.turn('ashlar', [[r + 0.35, 0], [r + 0.35, 0.55], [r + 0.2, 0.6]], CX, L, CZ, { seg: 8 });
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * Math.PI * 2, p = [CX + Math.sin(a) * r, L, CZ + Math.cos(a) * r];
    B.turn('ashlar', [[0.36, 0.55], [0.36, 0.9], [0.27, 1.0], [0.25, h - 0.4], [0.36, h - 0.25], [0.36, h]], ...p, { seg: 14 });
    const b = (i + 1) / n * Math.PI * 2, q = r * Math.cos(Math.PI / n);
    B.box('glazing', 1.9, h - 0.6, 0.02, CX + Math.sin(b) * (q - 0.3), L + 0.6 + (h - 0.6) / 2, CZ + Math.cos(b) * (q - 0.3), 0, b, 0);
    for (const u of [-0.5, 0, 0.5]) B.box('darkSteel', 0.06, h - 0.6, 0.06, CX + Math.sin(b) * (q - 0.28) + Math.cos(b) * u, L + 0.6 + (h - 0.6) / 2, CZ + Math.cos(b) * (q - 0.28) - Math.sin(b) * u, 0, b, 0);
  }
  B.turn('coping', [[r - 0.4, h], [r + 0.5, h], [r + 0.5, h + 0.3], [r + 0.72, h + 0.4], [r + 0.72, h + 0.58], [r + 0.3, h + 0.62]], CX, L, CZ, { seg: 32 });
  const dy = L + h + 0.6;
  B.turn('copperRoof', dome(r + 0.35, 0, 3.1, 14), CX, dy, CZ, { seg: 40 });
  const rib = dome(r + 0.38, 0, 3.14, 10);
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, p = ([q, y]) => [CX + Math.sin(a) * q, dy + y, CZ + Math.cos(a) * q]; for (let k = 0; k < 9; k++) B.beam('copperBox', p(rib[k]), p(rib[k + 1]), 0.07, 0.07); }
  B.turn('copperBox', [[0.6, 2.95], [0.62, 3.2], [0.42, 3.4], [0.42, 4.1], [0.62, 4.2], [0.3, 4.6], [0.1, 5.0], [0.22, 5.2], [0.08, 5.45], [0.03, 7.4], [0.001, 7.45]], CX, dy, CZ, { seg: 18 });
}

/** The room's works: the barrage's own diagram in brass on marble, the desk of levers at the window, the dials, the iron stair. */
function room(B, cols) {
  // THE BOARD on the north wall: the lagoon's edge, six culverts through the wall, each with its gate's bar and its machine's ring.
  const z = Z0 + 0.12, y = F, w = 7.4, cx = CX - 0.6;
  B.span('enamelDark', cx - w / 2 - 0.2, cx + w / 2 + 0.2, y, y + 0.95, Z0 + 0.05, z + 0.55); B.hexa('slate', [[cx - w / 2 - 0.2, y + 0.95, z + 0.55], [cx + w / 2 + 0.2, y + 0.95, z + 0.55], [cx + w / 2 + 0.2, y + 0.95, z], [cx - w / 2 - 0.2, y + 0.95, z]], [[cx - w / 2 - 0.2, y + 1.0, z + 0.55], [cx + w / 2 + 0.2, y + 1.0, z + 0.55], [cx + w / 2 + 0.2, y + 1.18, z], [cx - w / 2 - 0.2, y + 1.18, z]]);
  B.span('slate', cx - w / 2, cx + w / 2, y + 1.15, y + 4.2, z - 0.05, z);
  for (const [x0, x1, y0, y1] of [[-w / 2 - 0.08, w / 2 + 0.08, 4.2, 4.3], [-w / 2 - 0.08, -w / 2, 1.15, 4.2], [w / 2, w / 2 + 0.08, 1.15, 4.2]]) B.span('bronze', cx + x0, cx + x1, y + y0, y + y1, z - 0.05, z + 0.03);
  const line = (x0, y0, x1, y1, t = 0.035, key = 'brass') => B.beam(key, [cx + x0, y + y0, z + 0.012], [cx + x1, y + y1, z + 0.012], t, 0.02);
  line(-3.3, 3.75, 3.3, 3.75, 0.07, 'copper'); line(-3.3, 1.6, 3.3, 1.6, 0.05, 'brass');
  for (let i = 0; i < 6; i++) { const u = -2.75 + i * 1.1; line(u, 3.75, u, 3.0, 0.035, 'copper'); line(u - 0.2, 3.35 + (i % 3 ? 0.12 : 0), u + 0.2, 3.35 + (i % 3 ? 0.12 : 0), 0.06, 'machined'); B.ring('brass', 0.2, 0.022, cx + u, y + 2.8, z + 0.02, { axis: 'z', seg: 24 }); dial(B, cx + u, y + 2.8, z, 0.13, 'z', ((i * 5) % 7) / 7, { ticks: 5 }); line(u, 2.6, u, 1.6); line(u - 0.09, 2.15, u + 0.09, 2.3, 0.03, 'copper'); B.rod('caseDark', [cx + u, y + 1.1, z + 0.3], [cx + u, y + 1.28, z + 0.36], 0.025); }
  cols.push({ minX: cx - w / 2 - 0.3, maxX: cx + w / 2 + 0.3, minZ: Z0, maxZ: z + 0.65 });
  // THE DESK under the window: a sloping top, a lever and a pair of dials to each gate, standing at the angles they were left at.
  const x = X1 - 1.5, a = WIN.c - 4.3, b = WIN.c + 4.3;
  B.hexa('timberDark', [[x - 0.45, y, b], [x + 0.4, y, b], [x + 0.4, y, a], [x - 0.45, y, a]], [[x - 0.6, y + 0.86, b], [x + 0.4, y + 0.86, b], [x + 0.4, y + 0.86, a], [x - 0.6, y + 0.86, a]]);
  B.hexa('panel', [[x - 0.64, y + 0.86, b + 0.04], [x + 0.44, y + 0.86, b + 0.04], [x + 0.44, y + 0.86, a - 0.04], [x - 0.64, y + 0.86, a - 0.04]], [[x - 0.64, y + 0.92, b + 0.04], [x + 0.44, y + 1.12, b + 0.04], [x + 0.44, y + 1.12, a - 0.04], [x - 0.64, y + 0.92, a - 0.04]]);
  for (let i = 0; i < 12; i++) {
    const q = a + 0.45 + i * (b - a - 0.9) / 11, t = [-0.5, 0.1, 0.45, 0.45, -0.3, 0.5, 0.2, -0.5, 0.45, 0, 0.4, -0.2][i];
    B.box('brass', 0.42, 0.025, 0.1, x - 0.28, y + 0.99, q, 0, 0, 0.184);
    const p = [x - 0.28, y + 0.98, q], e = [x - 0.28 + Math.sin(t) * 0.42, y + 0.98 + Math.cos(t) * 0.42, q];
    B.rod('machined', p, e, 0.014); B.turn('rubber', dome(0.035, 0, 0.035, 5).map(([r, h]) => [r, h]), ...e, { seg: 10 }); B.cyl('rubber', 0.035, 0.028, 0.07, 10, e[0], e[1] - 0.03, e[2]);
    if (i % 2 === 0) { const g = b - (b - a) * (i + 1) / 12; B.box('enamel', 0.16, 0.42, 0.62, x + 0.3, y + 1.3, g); dial(B, x + 0.22, y + 1.33, g, 0.15, '-x', ((i * 3) % 8) / 8); }
  }
  cols.push({ minX: x - 0.7, maxX: X1, minZ: a - 0.1, maxZ: b + 0.1 });
  // THE STAIR: iron treads round a post, up through the ceiling in the south-west corner.
  const sx = X0 + 1.25, sz = Z1 - 1.25, n = 27;
  B.cyl('castIron', 0.075, 0.075, W.roof, 14, sx, y + W.roof / 2, sz);
  const spiral = [], sag = [];
  for (let i = 0; i < n; i++) {
    const t = -Math.PI / 2 - i * 0.42, h = y + (i + 1) * W.roof / n, c = Math.cos(t), s = Math.sin(t);
    B.box('tread', 0.94, 0.035, 0.26, sx + c * 0.53, h - 0.02, sz - s * 0.53, 0, t, 0); B.box('castIron', 0.9, 0.12, 0.03, sx + c * 0.53, h - 0.1, sz - s * 0.53, 0, t, 0); B.cyl('castIron', 0.11, 0.11, 0.1, 12, sx, h - 0.06, sz);
    const p = [sx + c * 0.98, h, sz - s * 0.98]; B.rod('castIron', p, [p[0], h + 0.95, p[2]], 0.013, 6); spiral.push(new THREE.Vector3(p[0], h + 0.97, p[2])); sag.push(new THREE.Vector3(p[0], h - 0.03, p[2]));
  }
  B.geo('timberDark', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral.slice(0, 25)), 100, 0.026, 8, false)); B.geo('castIron', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sag), 100, 0.022, 6, false));
  cols.push({ x: sx, z: sz, r: 1.15 });
  // A chart table in the middle of the south wall, plans laid on it; a bank of tall dials beside it.
  const tx = CX + 1.6, tz = Z1 - 0.7;
  B.box('timberDark', 2.6, 0.07, 1.1, tx, y + 0.94, tz); for (const s of [-1.2, 1.2]) for (const q of [-0.45, 0.45]) B.box('timberDark', 0.09, 0.9, 0.09, tx + s, y + 0.45, tz + q);
  for (const [dx, dz, r] of [[-0.6, 0.05, 0.12], [0.45, -0.1, -0.2]]) B.box('paper', 0.9, 0.006, 0.6, tx + dx, y + 0.98, tz + dz, 0, r, 0); for (let i = 0; i < 3; i++) B.rod('paper', [tx - 0.4 + i * 0.1, y + 1.02, tz + 0.42], [tx + 0.5 + i * 0.1, y + 1.02, tz + 0.46 - i * 0.09], 0.035);
  cols.push({ minX: tx - 1.35, maxX: tx + 1.35, minZ: tz - 0.6, maxZ: Z1 });
}

export function buildTower(w) {
  const group = new THREE.Group(); group.name = 'tower'; group.userData.noMerge = true;
  const cols = [], B = bucketer();
  base(B); shaft(B); room(B, cols);
  flush(w.ctx, B.buckets, group, 'tower', { cell: 200 });
  const k = kitFor(w), L = new THREE.Group(); L.name = 'tower-lamps';
  for (const z of [CZ - 3.4, CZ + 3.4]) k.pendant(L, CX - 0.6, F + 3.5, z, CEIL - 0.02, { intensity: 8, distance: 12 });
  for (const z of [W.door[0] - 0.4, W.door[1] + 0.4]) k.bracketLamp(L, WALL.roadE - 0.18, F + 2.7, z, [-0.45, 0], { intensity: 6, distance: 11 });
  group.add(L);
  cols.push(...standPieces(w, group, [
    ['chair', X1 - 2.75, F, WIN.c - 2.4, 1.3], ['chair', X1 - 2.8, F, WIN.c + 1.6, 1.8], ['bellows:locker', X0 + 0.32, F, Z0 + 1.35, Math.PI / 2], ['bellows:locker', X0 + 0.32, F, Z0 + 1.95, Math.PI / 2],
    ['bellows:extinguisher', X0 + 0.32, F, W.door[1] + 0.75, Math.PI / 2], ['radio', CX + 2.5, F + 0.975, Z1 - 0.55, Math.PI + 0.3, { low: true }]
  ], { name: 'tower-things', phys: 'ground' }));
  if (w.t4 && w.renderer) {
    const reach = { min: [X0, F, Z0], max: [X1, CEIL, Z1] };
    const air = buildShaft([{ axis: 'x', at: X1, lo: [WIN.y0 + 0.1, WIN.c - WIN.half + 0.1], hi: [WIN.y1 - 0.1, WIN.c + WIN.half - 0.1], reach }], BRINEWIRE_SUN, 0xffe8c8, 0.011);
    air.userData.phys = 'ambient'; air.userData.noMerge = true; w.own(air.geometry, air.material);
    group.add(air); (w.unseen = w.unseen || []).push(air);
  }
  void DECK;
  group.userData.colliders = cols;
  return group;
}
