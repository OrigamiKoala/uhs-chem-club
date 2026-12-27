/**
 * brinewire/pier.js — THE LAGOON PIER. A planked timber pier runs out from the crest road over the brine to a platform where the copper is
 * landed: racks of plates come up out of the cells on a hoist, are hosed down, and are wheeled in along the pier. A tide gauge stands at the
 * platform's corner; a flat barge lies along its west side with a load of plates.
 *
 * The floor is the plan's (`PIER`): the planks' tops are at its heights.
 */

import * as THREE from 'three';
import { PIER, CREST, WALL, LAGOON } from './barrage-plan.js';
import { landAt } from './land.js';
import { bucketer, flush, wire, dial, standPieces } from './build.js';
import { kitFor } from '../kettle/kit.js';

const P = PIER, Q = P.platform, H = P.head, WY = LAGOON.water;
const floor = x => (x <= P.minX ? H : H + (CREST - H) * (x - P.minX) / (WALL.roadW - P.minX));
const hash = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5; return s - Math.floor(s); };

function decking(B, plan) {
  const plank = (x0, x1, y, z0, z1, i) => { const w = x1 - x0 - 0.018, h = hash(i), d = (h - 0.5) * 0.012; B.box(h > 0.86 ? 'timberDark' : 'timber', w, 0.075, z1 - z0 + (hash(i + 91) - 0.5) * 0.12, (x0 + x1) / 2, y - 0.0375 - Math.abs(d), (z0 + z1) / 2, (h - 0.5) * 0.004, 0, 0); };
  const pitch = 0.235;
  let i = 0;
  for (let x = P.minX; x < WALL.roadW - 0.55; x += pitch) plank(x, x + pitch, floor(x + pitch / 2), P.minZ + 0.02, P.maxZ - 0.02, i++);
  for (let x = Q.minX; x < Q.maxX - 0.01; x += pitch) { const m = Q.minZ + 6 + (i % 3) * 3.4; plank(x, Math.min(Q.maxX, x + pitch), H, Q.minZ, m, i++); plank(x, Math.min(Q.maxX, x + pitch), H, m, Q.maxZ, i++); }
  // Stringers, cross heads on driven piles, raking braces under the water's line.
  for (const z of [P.minZ + 0.25, 22, P.maxZ - 0.25]) B.beam('pile', [P.minX, H - 0.24, z], [WALL.roadW - 0.9, floor(WALL.roadW - 0.9) - 0.24, z], 0.2, 0.32);
  for (let z = Q.minZ + 0.3; z <= Q.maxZ - 0.2; z += 2.77) B.beam('pile', [Q.minX, H - 0.24, z], [Q.maxX, H - 0.24, z], 0.2, 0.32);
  const post = (x, z, top) => { const y0 = landAt(plan, x, z) - 0.5, r = 0.17 + hash(x * 3 + z) * 0.03; B.cyl('pile', r, r + 0.03, top - y0, 12, x, (top + y0) / 2, z); };
  for (let x = P.minX + 0.4; x < WALL.roadW - 1.4; x += 4.4) {
    const y = floor(x) - 0.4;
    B.box('pile', 0.3, 0.32, P.maxZ - P.minZ + 0.9, x, y - 0.16, 22);
    for (const z of [P.minZ + 0.1, P.maxZ - 0.1]) { post(x, z, y - 0.3); }
    B.beam('pile', [x + 0.2, y - 0.5, P.minZ + 0.1], [x + 0.2, WY - 0.9, P.maxZ - 0.1], 0.09, 0.2); B.beam('pile', [x - 0.2, y - 0.5, P.maxZ - 0.1], [x - 0.2, WY - 0.9, P.minZ + 0.1], 0.09, 0.2);
  }
  for (let x = Q.minX + 0.4; x <= Q.maxX; x += 4.3) { B.box('pile', 0.3, 0.32, Q.maxZ - Q.minZ + 0.6, x, H - 0.56, 22); for (let z = Q.minZ + 0.2; z <= Q.maxZ; z += 4.9) post(x, z, H - 0.7); }
  // Rails for the plate truck, spiked down the pier's middle and across the platform, with a turntable where they meet.
  for (const s of [-0.38, 0.38]) { B.beam('machined', [WALL.roadW - 0.6, floor(WALL.roadW - 0.6) + 0.02, 22 + s], [P.minX, H + 0.02, 22 + s], 0.06, 0.05); B.beam('machined', [P.minX, H + 0.02, 22 + s], [Q.minX + 4.4, H + 0.02, 22 + s], 0.06, 0.05); }
  B.cyl('tread', 0.95, 0.95, 0.035, 30, Q.minX + 7.2, H + 0.005, 22); B.ring('castIron', 0.98, 0.03, Q.minX + 7.2, H + 0.005, 22, { seg: 30 });
}

/** Posts and rails round every edge the plan closes, tarred rope between the upper rails, a kerb to stop the truck. */
function rails(B) {
  const run = (a, b) => {
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / 2.2)), at = t => a.map((v, i) => v + (b[i] - v) * t), up = (p, h) => [p[0], p[1] + h, p[2]];
    for (let i = 0; i <= n; i++) { const p = at(i / n); B.box('timberDark', 0.14, 1.75, 0.14, p[0], p[1] + 0.32, p[2]); B.box('copperBox', 0.17, 0.05, 0.17, p[0], p[1] + 1.21, p[2]); }
    B.beam('timber', up(a, 1.1), up(b, 1.1), 0.07, 0.12); B.beam('timberDark', up(a, 0.6), up(b, 0.6), 0.05, 0.1); B.beam('pile', up(a, 0.09), up(b, 0.09), 0.16, 0.18);
  };
  for (const z of [P.minZ - 0.08, P.maxZ + 0.08]) run([WALL.roadW - 0.75, floor(WALL.roadW - 0.75), z], [P.minX + 0.08, H, z]);
  run([Q.maxX + 0.08, H, Q.minZ - 0.08], [Q.maxX + 0.08, H, P.minZ - 0.08]); run([Q.maxX + 0.08, H, P.maxZ + 0.08], [Q.maxX + 0.08, H, Q.maxZ + 0.08]);
  run([Q.minX - 0.08, H, Q.minZ - 0.08], [Q.maxX + 0.08, H, Q.minZ - 0.08]); run([Q.minX - 0.08, H, Q.maxZ + 0.08], [Q.maxX + 0.08, H, Q.maxZ + 0.08]); run([Q.minX - 0.08, H, Q.minZ - 0.08], [Q.minX - 0.08, H, Q.maxZ + 0.08]);
}

/** A rack of copper plates hung on bars in a timber frame, `n` of them, its long side along x; its foot at (x, y, z). */
export function plateRack(B, x, y, z, n = 9, { turn = false, wet = false, drip = 0 } = {}) {
  const L = n * 0.21 + 0.3, p = (a, b, c) => (turn ? [x + c, y + b, z + a] : [x + a, y + b, z + c]), bx = (key, sx, sy, sz, a, b, c) => B.box(key, turn ? sz : sx, sy, turn ? sx : sz, ...p(a, b, c));
  for (const a of [-L / 2, L / 2]) { for (const c of [-0.62, 0.62]) bx('timberDark', 0.12, 1.55, 0.12, a, 0.775, c); bx('timberDark', 0.1, 0.12, 1.36, a, 0.12, 0); bx('timberDark', 0.1, 0.12, 1.36, a, 1.45, 0); }
  for (const c of [-0.62, 0.62]) { bx('timberDark', L + 0.1, 0.12, 0.1, 0, 1.5, c); bx('timberDark', L, 0.1, 0.08, 0, 0.12, c); }
  for (let i = 0; i < n; i++) {
    const a = -L / 2 + 0.26 + i * 0.21, r = hash(i * 7 + x);
    B.rod('machined', p(a, 1.59, -0.74), p(a, 1.59, 0.74), 0.018, 6);
    for (const c of [-0.3, 0.3]) bx('copper', 0.012, 0.2, 0.05, a, 1.52, c);
    // The plate, thick with grown copper toward its foot: a face of nodules, not a clean sheet.
    bx(r > 0.8 ? 'patina' : 'cathode', 0.035 + r * 0.02, 1.0, 0.98, a, 0.92, 0); bx('cathode', 0.075 + r * 0.03, 0.42, 1.02, a, 0.6 - r * 0.06, 0);
    for (let k = 0; k < 5; k++) { const h = hash(i * 13 + k * 5 + z); bx('cathode', 0.12, 0.05 + h * 0.06, 0.06 + h * 0.07, a, 0.4 + h * 0.5, (k - 2) * 0.21); }
  }
  void wet; void drip;
  return turn ? { minX: x - 0.8, maxX: x + 0.8, minZ: z - L / 2 - 0.1, maxZ: z + L / 2 + 0.1 } : { minX: x - L / 2 - 0.1, maxX: x + L / 2 + 0.1, minZ: z - 0.8, maxZ: z + 0.8 };
}

/** The hoist over the platform's north edge: a timber-footed steel derrick, its jib over the water with a rack hanging dripping from it. */
function hoist(B, cols) {
  const x = -71, z = Q.minZ + 2.2, y = H, top = y + 7.2;
  B.box('pile', 2.4, 0.3, 2.4, x, y + 0.15, z); B.cyl('castIron', 0.6, 0.7, 0.35, 24, x, y + 0.47, z); B.ring('machined', 0.55, 0.05, x, y + 0.66, z, { seg: 28 });
  for (const [dx, dz] of [[-0.42, -0.42], [0.42, -0.42], [0.42, 0.42], [-0.42, 0.42]]) B.angle('paintYellow', [x + dx, y + 0.65, z + dz], [x + dx * 0.4, top, z + dz * 0.4], 0.1);
  for (let i = 0; i < 6; i++) { const h = t => y + 0.65 + (top - y - 0.65) * t, k = t => 0.42 * (1 - 0.6 * t), a = i / 6, b = (i + 1) / 6; for (const s of [-1, 1]) { B.beam('paintYellow', [x - k(a), h(a), z + s * k(a)], [x + k(b), h(b), z + s * k(b)], 0.05, 0.02); B.beam('paintYellow', [x + s * k(a), h(a), z - k(a)], [x + s * k(b), h(b), z + k(b)], 0.02, 0.05); } }
  const foot = [x, y + 1.7, z - 0.4], tip = [x, y + 8.4, z - 6.2];
  for (const s of [-0.28, 0.28]) { B.beam('paintYellow', [x + s, foot[1], foot[2]], [x + s * 0.4, tip[1], tip[2]], 0.09, 0.14); }
  for (let i = 1; i < 9; i++) { const t = i / 9, t1 = (i + 1) / 9, q = (v, s) => [x + s * 0.28 * (1 - 0.6 * v), foot[1] + (tip[1] - foot[1]) * v, foot[2] + (tip[2] - foot[2]) * v]; B.beam('paintYellow', q(t, -1), q(Math.min(1, t1), 1), 0.05, 0.03); B.beam('paintYellow', q(t, 1), q(t, -1), 0.05, 0.03); }
  for (const s of [-1, 1]) { B.rod('darkSteel', [x + s * 0.12, top, z], [x + s * 0.12, tip[1], tip[2]], 0.016, 6); B.rod('darkSteel', [x + s * 0.1, top, z], [x + s * 1.4, y + 0.2, z + 3.4], 0.02, 6); }
  for (const p of [[x, top, z], tip]) B.cyl('machined', 0.26, 0.26, 0.1, 20, ...p, 0, 0, Math.PI / 2);
  // The winch: drum, gears, a crank each side, a brake lever.
  B.cyl('rope', 0.24, 0.24, 0.62, 20, x, y + 1.25, z + 0.95, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) { B.cyl('castIron', 0.36, 0.36, 0.05, 28, x + s * 0.36, y + 1.25, z + 0.95, 0, 0, Math.PI / 2); B.box('castIron', 0.06, 0.95, 0.5, x + s * 0.46, y + 0.8, z + 0.95); B.rod('machined', [x + s * 0.4, y + 1.0, z + 1.18], [x + s * 0.8, y + 1.0, z + 1.18], 0.02); B.rod('machined', [x + s * 0.8, y + 1.0, z + 1.18], [x + s * 0.8, y + 1.38, z + 1.3], 0.02); B.rod('timberDark', [x + s * 0.8, y + 1.38, z + 1.3], [x + s * 1.1, y + 1.38, z + 1.3], 0.03); }
  for (const s of [-0.04, 0.04]) B.rod('darkSteel', [x + s, tip[1] - 0.25, tip[2]], [x + s, WY + 3.3, tip[2]], 0.012, 5);
  // On the hook, over the water: a rack just lifted.
  const ry = WY + 0.95; B.box('castIron', 0.2, 0.3, 0.16, x, WY + 3.2, tip[2]); for (const a of [-1, 1]) for (const c of [-0.6, 0.6]) B.rod('darkSteel', [x, WY + 3.05, tip[2]], [x + a, ry + 1.5, tip[2] + c], 0.012, 5);
  plateRack(B, x, ry, tip[2], 9);
  cols.push({ minX: x - 1.3, maxX: x + 1.3, minZ: z - 1.3, maxZ: z + 1.5 });
}

/** The tide gauge: a braced timber tower, a float on a wire in a pipe, a great dial, the lamp that marks the pier's end. */
function gauge(B, cols) {
  const x = Q.minX + 1.9, z = Q.maxZ - 1.9, y = H, h = 7.6, r = t => 1.15 - 0.45 * t;
  const c = (i, t) => { const [a, b] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4]; return [x + a * r(t), y + h * t, z + b * r(t)]; };
  for (let i = 0; i < 4; i++) { B.beam('timber', c(i, 0), c(i, 1), 0.2, 0.2); for (let k = 0; k < 4; k++) { B.beam('timberDark', c(i, k / 4), c(i + 1, (k + 1) / 4), 0.06, 0.12); B.beam('timberDark', c(i + 1, k / 4), c(i, (k + 1) / 4), 0.06, 0.12); B.beam('timber', c(i, (k + 1) / 4), c(i + 1, (k + 1) / 4), 0.1, 0.14); } }
  B.box('timber', 2.6, 0.1, 2.6, x, y + h + 0.05, z); for (const [a, b] of [[[-1.25, -1.25], [1.25, -1.25]], [[1.25, -1.25], [1.25, 1.25]], [[1.25, 1.25], [-1.25, 1.25]], [[-1.25, 1.25], [-1.25, -1.25]]]) B.handrail([x + a[0], y + h + 0.1, z + a[1]], [x + b[0], y + h + 0.1, z + b[1]], { toe: false, feet: false });
  B.turn('enamelGrey', [[0.4, 0.1], [0.4, 0.5], [0.32, 0.55], [0.32, 0.62]], x, y + h, z, { seg: 24 }); B.turn('glass', [[0.3, 0.62], [0.3, 1.25]], x, y + h, z, { seg: 24 }); B.cyl('lantern', 0.09, 0.09, 0.4, 14, x, y + h + 0.9, z); B.turn('copperBox', [[0.4, 1.25], [0.42, 1.3], [0.2, 1.6], [0.07, 1.68], [0.07, 1.8], [0.001, 1.86]], x, y + h, z, { seg: 24 });
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; B.rod('enamelGrey', [x + Math.sin(a) * 0.32, y + h + 0.6, z + Math.cos(a) * 0.32], [x + Math.sin(a) * 0.32, y + h + 1.28, z + Math.cos(a) * 0.32], 0.015, 6); }
  B.box('timberDark', 1.9, 1.9, 0.1, x, y + 5.0, z - 0.98); dial(B, x, y + 5.0, z - 1.03, 0.8, '-z', 0.7, { rim: 'bronze' });
  B.rod('darkSteel', [x, y + 4.2, z], [x, WY - 1, z], 0.02, 5); B.cyl('copperBox', 0.28, 0.28, 3.4, 18, x, H - 1.9, z); B.ladder([x + 1.32, y, z], h, 'z', 1, { cage: false });
  cols.push({ minX: x - 1.4, maxX: x + 1.6, minZ: z - 1.4, maxZ: z + 1.4 });
}

/** The flat barge alongside: a plated hull with rubbing strakes, hatch coamings, stacked plates, a little wheelhouse, its warps out. */
function barge(B, things) {
  const x0 = -90.4, x1 = -82.1, z0 = 10, z1 = 34, y = WY - 0.7, top = WY + 1.25, c = (x0 + x1) / 2, ends = 2.6;
  const ring = (d, yy, e) => [[x0 + d, yy, z1 - e], [x1 - d, yy, z1 - e], [x1 - d, yy, z0 + e], [x0 + d, yy, z0 + e]];
  B.hexa('hull', ring(0.5, y - 0.3, ends), ring(0, WY + 0.2, 0.7)); B.hexa('hullDark', ring(0, WY + 0.2, 0.7), ring(-0.02, top, 0));
  for (const yy of [WY + 0.45, top - 0.12]) { for (const x of [x0 - 0.04, x1 + 0.04]) B.span('hullDark', x - 0.07, x + 0.07, yy - 0.07, yy + 0.07, z0 + 0.5, z1 - 0.5); }
  B.span('tread', x0 + 0.1, x1 - 0.1, top, top + 0.03, z0 + 0.1, z1 - 0.1);
  for (const [a, b, p, q] of [[x0, x1, z0, z0 + 0.12], [x0, x1, z1 - 0.12, z1], [x0, x0 + 0.12, z0, z1], [x1 - 0.12, x1, z0, z1]]) B.span('hullDark', a, b, top, top + 0.42, p, q);
  // The hold: coamings, tarpaulin rolled back, plates standing in it.
  B.span('rusted', c - 2.6, c + 2.6, top, top + 0.6, 13, 13.15); B.span('rusted', c - 2.6, c + 2.6, top, top + 0.6, 25.85, 26); for (const x of [c - 2.6, c + 2.45]) B.span('rusted', x, x + 0.15, top, top + 0.6, 13, 26);
  for (let k = 0; k < 4; k++) for (const s of [-1.25, 1.25]) plateRack(B, c + s, top + 0.03, 14.6 + k * 3.1, 10);
  B.cyl('canvas', 0.32, 0.32, 5.4, 16, c, top + 0.72, 13.1, 0, 0, Math.PI / 2);
  // The wheelhouse aft, with its stack; bitts and coiled rope; tyres over the side.
  const hz = 30;
  B.span('enamelGrey', c - 1.5, c + 1.5, top, top + 1.1, hz - 1.4, hz + 1.4); for (const [a, b] of [[-1.45, -1.35], [1.45, -1.35], [1.45, 1.35], [-1.45, 1.35], [0, -1.35], [0, 1.35]]) B.box('enamelGrey', 0.1, 1.2, 0.1, c + a, top + 1.7, hz + b); for (const x of [c - 1.45, c + 1.45]) B.span('glassDark', x - 0.02, x + 0.02, top + 1.1, top + 2.2, hz - 1.3, hz + 1.3); for (const z of [hz - 1.35, hz + 1.35]) B.span('glassDark', c - 1.4, c + 1.4, top + 1.1, top + 2.2, z - 0.02, z + 0.02);
  B.span('paintRed', c - 1.75, c + 1.75, top + 2.28, top + 2.4, hz - 1.7, hz + 1.7); B.cyl('hullDark', 0.17, 0.2, 1.7, 16, c + 0.7, top + 3.1, hz + 0.8); B.cyl('paintRed', 0.175, 0.175, 0.3, 16, c + 0.7, top + 3.6, hz + 0.8); B.rod('timber', [c - 0.8, top + 2.4, hz], [c - 0.8, top + 5.2, hz], 0.05);
  for (const z of [z0 + 1.4, z1 - 1.2]) for (const s of [-1, 1]) { for (const d of [-0.2, 0.2]) B.cyl('castIron', 0.11, 0.11, 0.55, 14, c + s * 3.4, top + 0.28, z + d); B.box('castIron', 0.3, 0.05, 0.8, c + s * 3.4, top + 0.05, z); }
  for (let i = 0; i < 5; i++) B.ring('rope', 0.34 - (i % 2) * 0.03, 0.045, c - 2.6, top + 0.06 + i * 0.08, z0 + 1.5, { seg: 24, tubeSeg: 6 });
  wire(B, 'rope', [c + 3.4, top + 0.45, z0 + 1.4], [Q.minX + 0.6, H + 0.3, 16.5], 0.25, 0.035, 6); wire(B, 'rope', [c + 3.4, top + 0.45, z1 - 1.2], [Q.minX + 0.6, H + 0.3, 27.5], 0.25, 0.035, 6);
  for (const z of [16.5, 27.5]) { B.cyl('castIron', 0.13, 0.17, 0.42, 16, Q.minX + 0.6, H + 0.21, z); B.cyl('castIron', 0.2, 0.2, 0.08, 16, Q.minX + 0.6, H + 0.44, z); }
  for (const z of [14, 19, 24, 29]) things.push(['tyre', Q.minX - 0.72, WY + 0.15, z, Math.PI / 2]);
}

export function buildPier(w) {
  const group = new THREE.Group(); group.name = 'pier'; group.userData.noMerge = true;
  const cols = [], B = bucketer(), things = [];
  decking(B, w.plan); rails(B); hoist(B, cols); gauge(B, cols); barge(B, things);
  // The plate truck standing on the turntable's far side, racks waiting along the south rail, a trough, crates.
  const tx = -69.4; for (const s of [-0.38, 0.38]) for (const d of [-0.7, 0.7]) B.cyl('castIron', 0.2, 0.2, 0.07, 18, tx + d, H + 0.25, 22 + s, Math.PI / 2, 0, 0);
  B.box('timberDark', 2.4, 0.14, 1.3, tx, H + 0.52, 22); for (const s of [-0.5, 0.5]) B.box('castIron', 2.2, 0.16, 0.08, tx, H + 0.4, 22 + s); plateRack(B, tx, H + 0.6, 22, 9);
  cols.push({ minX: tx - 1.3, maxX: tx + 1.3, minZ: 21.1, maxZ: 22.9 });
  for (const [x, n] of [[-75.2, 9], [-72.6, 9], [-65.6, 9]]) cols.push(plateRack(B, x, H, Q.maxZ - 1.4, n));
  // The hosing trough: lead-lined, blue-green water in it, a pump beside.
  B.box('timberDark', 3.4, 0.75, 1.3, -65.4, H + 0.375, Q.minZ + 1.6); B.box('lead', 3.2, 0.06, 1.1, -65.4, H + 0.74, Q.minZ + 1.6); B.box('water', 3.1, 0.01, 1.0, -65.4, H + 0.775, Q.minZ + 1.6);
  for (const [a, b, c, d] of [[-67.1, -63.7, 0.95, 1.05], [-67.1, -63.7, 2.15, 2.25]]) B.span('timber', a, b, H + 0.75, H + 0.84, Q.minZ + c, Q.minZ + d); B.pipe('copper', [[-63.4, H, Q.minZ + 0.9], [-63.4, H + 1.5, Q.minZ + 0.9], [-64.2, H + 1.5, Q.minZ + 1.6], [-64.2, H + 1.2, Q.minZ + 1.6]], 0.05);
  cols.push({ minX: -67.2, maxX: -63.2, minZ: Q.minZ + 0.7, maxZ: Q.minZ + 2.3 });
  flush(w.ctx, B.buckets, group, 'pier', { cell: 200 });
  const k = kitFor(w), L = new THREE.Group(); L.name = 'pier-lamps';
  for (const [x, z, s] of [[-42, P.maxZ + 0.08, -1], [-54, P.minZ - 0.08, 1]]) { B.box; k.box(L, [0.12, 3.4, 0.12], w.M.timberDark, [x, floor(x) + 1.6, z]); k.bracketLamp(L, x, floor(x) + 3.1, z, [0, s * 0.8], { intensity: 6, distance: 11 }); }
  for (const [x, z, s] of [[-69, Q.maxZ + 0.08, -1], [-76, Q.minZ - 0.08, 1]]) { k.box(L, [0.12, 3.6, 0.12], w.M.timberDark, [x, H + 1.7, z]); k.bracketLamp(L, x, H + 3.3, z, [0, s * 0.8], { intensity: 7, distance: 12 }); }
  L.traverse(o => { if (o.isMesh) o.userData.phys = 'ground'; });
  group.add(L);
  cols.push(...standPieces(w, group, [
    ...things, ['barrel', -78.7, H, 13.3, 0.3], ['barrel', -77.8, H, 13.2, 1.4], ['bellows:crate', -63.1, H, 30.6, 0.2], ['bellows:crate', -63.2, H, 29.3, 1.7], ['bellows:drum', -63.0, H, 26.3, 0.6], ['bellows:toolbox', -73.8, H, 15.6, 0.7, { low: true }],
    ['bellows:lifebuoy', Q.maxX - 0.02, H + 0.3, 16.2, -Math.PI / 2, { low: true }], ['bellows:lifebuoy', -50.0, floor(-50) + 0.3, P.minZ + 0.06, 0, { low: true }], ['jacket', -63.6, H + 0.2, Q.maxZ - 0.12, Math.PI, { low: true }]
  ], { name: 'pier-things', phys: 'ground' }));
  group.userData.colliders = cols.filter(c => (c.minX ?? c.x) > Q.minX - 0.4);
  return group;
}
