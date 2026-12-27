/**
 * lodestone/pothole.js — The works in the pothole: the Coil's ground and everything that hangs over it.
 *
 *   the ring crane   a girder rail bolted round the wall seventeen metres up, a bridge across it on end carriages, a trolley and the lifting magnet on its rope,
 *                    going round and stopping, going round and stopping
 *   the chute        ore from the ropeway's end on the rim, down the west wall in a trussed pipe, to
 *   the separators   three drums turning in their frames on a steel stage, black ore thrown one way and red waste the other
 *   the gallery      a walkway bolted to the wall six metres up, the control cabin at its end, stairs from it up to the rail
 *   the supply       the Coil's transformers and capacitors along the east wall, trays of laminations, drums, four floodlight masts
 *
 * The floor for eleven metres round the middle is open, and the walls carry the rest. What is bolted to the rock is the rock's (`phys: 'ground'`).
 */

import { structure, moving, lerp3, PI } from './build.js';
import { POTHOLE } from './canyon-plan.js';
import { coil, insulator } from './stations.js';
import { caged } from './plant.js';

const { x: CX, z: CZ, floor: Y } = POTHOLE;
/** A point `r` from the middle on bearing `a` (0 is +x, a quarter turn is +z, where the canyon comes in). */
const P = (a, r, y = 0) => [CX + Math.cos(a) * r, y, CZ + Math.sin(a) * r];
const deg = d => d * PI / 180;
const RAIL_Y = Y + 17, RAIL_R = 15.6;

/** The rail, its brackets, the gallery, the chute and the cabin: the wall's. */
function wallWork(w) {
  const { probe } = w, gap = (a, y, r) => probe.wall(...P(a, r, y), Math.cos(a), Math.sin(a), 12);
  return structure(w.ctx, 'pothole-walls', (F, g) => {
    // The ring girder in chords, a rail on it, a bracket and a raking strut to the wall at every joint.
    const n = 40, joint = i => P(i / n * PI * 2, RAIL_R, RAIL_Y);
    for (let i = 0; i < n; i++) {
      const p = joint(i), q = joint(i + 1), a = i / n * PI * 2; F.iBeam('girder', p, q, 0.7, 0.36, 0.03); F.beam('bright', [p[0], RAIL_Y + 0.41, p[2]], [q[0], RAIL_Y + 0.41, q[2]], 0.07, 0.12); F.at(...p, -a, () => { for (const s of [-1, 1]) F.box('girder', 0.012, 0.62, 0.3, s * 0.02, 0, 0, 0, 0, 0, 0); });
      const d = gap(a, RAIL_Y, RAIL_R); if (d > 7) continue;
      F.iBeam('girder', p, P(a, RAIL_R + d + 0.7, RAIL_Y), 0.4, 0.24); F.iBeam('girder', P(a, RAIL_R + 0.1, RAIL_Y - 0.3), P(a, RAIL_R + gap(a, RAIL_Y - 2.6, RAIL_R) + 0.4, RAIL_Y - 2.6), 0.24, 0.18); F.at(...P(a, RAIL_R + d, RAIL_Y), -a, () => { F.box('darkSteel', 0.12, 1.2, 0.8, 0.05, -0.05, 0); for (const y of [-0.45, 0.4]) for (const z of [-0.28, 0.28]) F.cyl('darkSteel', 0.045, 0.045, 0.1, 6, -0.05, y, z, 0, 0, PI / 2); });
    }
    // The gallery: from the cabin round the back of the pothole, following the wall in chords.
    const GY = Y + 6.4, GR = 16.2, A = [112, 126, 140, 154, 168, 182, 196, 210, 224, 238, 252, 266, 280, 294, 308].map(deg);
    A.forEach((a, i) => {
      const d = Math.min(7, gap(a, GY, GR - 1)) - 1, p = P(a, GR, GY); if (i < A.length - 1) F.walkway(p, P(A[i + 1], GR, GY), 1.3, { rails: 'l' });
      F.iBeam('darkSteel', P(a, GR - 0.75, GY - 0.2), P(a, GR + d + 0.6, GY - 0.2), 0.22, 0.16); F.iBeam('darkSteel', P(a, GR - 0.5, GY - 0.3), P(a, GR + Math.min(6, gap(a, GY - 1.9, GR - 1)) - 0.6, GY - 1.9), 0.16, 0.12);
      if (i % 3 === 1) { const l = P(a, GR - 0.95, GY - 0.75); F.beam('darkSteel', P(a, GR - 0.6, GY - 0.35), [l[0], GY - 0.35, l[2]], 0.05, 0.05); caged(F, g, l[0], l[1], l[2], { intensity: 16, distance: 17 }); g.children.at(-1).userData.lampMount = null; }
    });
    // Up from the gallery to the rail, in three flights against the wall.
    { let y = GY, a = deg(238); for (let k = 0; k < 4; k++) { const b = a + deg(k % 2 ? -17 : 17), h = 2.6, rr = 17.35 + (k % 2) * 0.05; F.stair(P(a, rr, y), P(b, rr, y + h), 0.85, { rails: 'lr' }); F.grating('steel', P(b, rr - 0.55, y + h), P(b, rr + 1.6, y + h), 1.5); F.iBeam('darkSteel', P(b, rr - 0.5, y + h - 0.2), P(b, rr + Math.min(6, gap(b, y + h, 16)), y + h - 0.2), 0.2, 0.14); y += h; a = b; } }
    // The control cabin at the gallery's east end, over the entrance's shoulder.
    { const a = deg(322), d = Math.min(5, gap(a, GY + 1, 16)), c = P(a, 16.3, GY); F.at(c[0], GY, c[2], -a + PI / 2, () => {
      const Wd = 4.6, D = 3.2, H = 2.7; F.box('darkSteel', Wd + 0.2, 0.2, D + 0.2, 0, -0.1, 0); for (const x of [-Wd / 2 + 0.2, Wd / 2 - 0.2]) { F.iBeam('girder', [x, -0.35, -D / 2 - 0.2], [x, -0.35, D / 2 + d + 0.8], 0.32, 0.2); F.iBeam('girder', [x, -0.5, -D / 2 + 0.4], [x, -3.4, D / 2 + d], 0.24, 0.18); }
      F.box('cabin', Wd, 0.95, 0.06, 0, 0.48, -D / 2); F.box('cabin', Wd, 0.36, 0.06, 0, H - 0.18, -D / 2); for (const x of [-Wd / 2, -Wd / 6, Wd / 6, Wd / 2]) F.box('cabin', 0.12, H, 0.1, x, H / 2, -D / 2); for (let i = -1; i <= 1; i++) F.box('pane', Wd / 3 - 0.1, 1.42, 0.03, i * Wd / 3, 1.65, -D / 2 + 0.02); for (const s of [-1, 1]) { F.box('cabin', 0.06, 0.95, D, s * Wd / 2, 0.48, 0); F.box('cabin', 0.06, 0.36, D, s * Wd / 2, H - 0.18, 0); F.box('pane', 0.03, 1.42, D - 0.2, s * (Wd / 2 - 0.02), 1.65, 0); F.box('cabin', 0.08, H, 0.1, s * Wd / 2, H / 2, 0); } F.box('cabin', Wd, H, 0.06, 0, H / 2, D / 2); F.box('sheetRust', Wd + 0.7, 0.07, D + 0.9, 0, H + 0.12, -0.1, -0.05, 0, 0, 0); F.box('darkSteel', Wd + 0.2, 0.14, 0.12, 0, H + 0.02, -D / 2 - 0.06); F.tube('darkSteel', [1.6, H, 0.8], [1.6, H + 2.4, 0.8], 0.03, 6); F.box('ironBox', 0.6, 0.9, 0.3, -1.4, 0.5, -D / 2 - 0.22); F.railing('paintYellow', [[-Wd / 2, 0, -D / 2 - 0.9], [Wd / 2, 0, -D / 2 - 0.9]], { h: 1.0 }); F.grating('steel', [-Wd / 2, 0, -D / 2 - 0.5], [Wd / 2, 0, -D / 2 - 0.5], 0.8); caged(F, g, 0, -0.75, -D / 2 - 0.2, { intensity: 16, distance: 17 }); g.children.at(-1).userData.lampMount = null; }); }
    // The chute down the west wall from the ropeway's end: a trussed pipe on saddles, to the head of the separators.
    { const top = [-10.5, 21.6, -62.6], mid = P(deg(176), 15.4, 17.2), foot = P(deg(180), 13.6, Y + 8.2); F.pipe('rusted', [[-14.2, 24.6, -60.6], top, mid, [foot[0] - 0.9, Y + 11, foot[2]], foot], 0.52, { every: 2.6, seg: 18 }); for (const o of [-0.75, 0.75]) { F.tube('girder', [mid[0] - 0.65, mid[1], mid[2] + o], [foot[0] - 1.5, Y + 11, foot[2] + o], 0.07, 8); for (let k = 0; k < 9; k++) { const p = lerp3(mid, [foot[0] - 0.9, Y + 11, foot[2]], k / 9), q = lerp3(mid, [foot[0] - 0.9, Y + 11, foot[2]], (k + 1) / 9); F.tube('girder', [p[0] - 0.65, p[1], p[2] + o], [q[0] - 0.65, q[1], q[2] - o], 0.035, 5); } }
      for (let k = 0; k < 6; k++) { const p = lerp3(mid, [foot[0] - 0.9, Y + 11, foot[2]], (k + 0.5) / 6), d = Math.min(8, probe.wall(p[0] - 0.6, p[1], p[2], -1, 0, 9)); for (const o of [-0.7, 0.7]) F.iBeam('girder', [p[0] - 0.3, p[1], p[2] + o], [p[0] - 0.6 - d - 0.6, p[1], p[2] + o], 0.22, 0.16); F.box('girder', 0.3, 0.3, 1.7, p[0] - 0.62, p[1], p[2]); }
      F.ladder('darkSteel', [mid[0] - 0.2, Y + 11, mid[2] + 1.35], [mid[0] - 0.2, mid[1] + 1, mid[2] + 1.35], 0.42, 0.02, [1, 0, 0]); }
    // Pipes and cable down the wall by the entrance, each side of it.
    for (const [a, k] of [[deg(118), 'plant'], [deg(121), 'rusted'], [deg(62), 'plant']]) { let p = null; for (let y = Y + 0.4; y <= 14; y += 2.4) { const d = Math.min(8, gap(a, y, 13)), q = P(a, 13 + d - 0.45, y); if (p) { F.tube(k, p, q, 0.11, 10); F.tube('darkSteel', lerp3(p, q, 0.46), lerp3(p, q, 0.54), 0.18, 10); F.beam('darkSteel', q, P(a, 13 + d + 0.5, y), 0.08, 0.1); } p = q; } }
  }, { phys: 'ground', seed: 71 });
}
/** The bridge, its trolley and the magnet: one thing that turns about the middle. */
function bridge(ctx) {
  const L = RAIL_R, y = 0.75; const g = moving(ctx, 'ring-crane', F => {
    for (const s of [-1, 1]) { F.truss('truck', [-L, y, s * 1.15], [L, y, s * 1.15], 1.5, 14, { chord: 0.26, web: 0.13, gusset: false }); F.at(s * L, 0, 0, 0, () => { F.box('truck', 0.6, 0.55, 3.9, 0, 0.72, 0); for (const z of [-1.5, 1.5]) { F.turned(0, 0.62, z, 0, 0, PI / 2, () => F.cyl('castIron', 0.16, 0.16, 0.14, 18, 0, 0, 0)); F.box('castIron', 0.4, 0.3, 0.46, 0, 0.88, z); } F.motor('plant', 0, 1.02, 1.0, 0.7, 0.2, PI / 2); }); }
    for (let i = -6; i <= 6; i++) { const x = i * L / 7; for (const h of [0, 1.5]) F.iBeam('truck', [x, y + h, -1.15], [x, y + h, 1.15], 0.14, 0.1); if (i < 6) F.angle('truck', [x, y + 1.5, -1.15], [x + L / 7, y + 1.5, 1.15], 0.07); } F.at(0, 0, 1.75, 0, () => { F.grating('steel', [-L + 0.6, y + 0.1, 0], [L - 0.6, y + 0.1, 0], 0.8, { step: 0.14 }); F.railing('paintYellow', [[-L + 0.6, y + 0.1, 0.38], [L - 0.6, y + 0.1, 0.38]], { h: 1.05, step: 1.9 }); }); for (const s of [-1, 1]) F.beam('bright', [-L + 0.5, y + 1.68, s * 1.15], [L - 0.5, y + 1.68, s * 1.15], 0.06, 0.08);
    // The trolley, part of the way out, its drum, the ropes, the magnet: a cast bell, its coil's cover, the lead to it.
    F.at(5.6, y + 1.72, 0, 0, () => { F.box('paintRed', 2.4, 0.24, 2.7, 0, 0.3, 0); for (const x of [-0.9, 0.9]) for (const s of [-1, 1]) F.turned(x, 0.16, s * 1.15, PI / 2, 0, 0, () => F.cyl('castIron', 0.16, 0.16, 0.1, 16, 0, 0, 0)); F.turned(-0.3, 0.86, 0, PI / 2, 0, 0, () => { F.cyl('darkSteel', 0.36, 0.36, 1.5, 22, 0, 0, 0); for (const s of [-1, 1]) F.cyl('castIron', 0.46, 0.46, 0.07, 22, 0, s * 0.78, 0); }); F.motor('plant', 0.75, 0.42, 0.5, 0.8, 0.25, PI / 2); F.box('ironBox', 0.6, 0.8, 0.5, 0.8, 0.84, -0.8); });
    const hy = -5.2, X = 5.6; for (const [dx, dz] of [[-0.3, -0.3], [-0.3, 0.3], [0.05, -0.3], [0.05, 0.3]]) F.tube('darkSteel', [X + dx, y + 2.3, dz], [X - 0.12 + dx * 0.3, hy + 1.9, dz * 0.5], 0.018, 5); F.box('paintYellow', 0.5, 0.7, 0.42, X - 0.12, hy + 1.6, 0); for (let i = 0; i < 3; i++) { const a = i * 2.094; F.chain('darkSteel', [X - 0.12, hy + 1.2, 0], [X - 0.12 + Math.cos(a) * 0.75, hy + 0.42, Math.sin(a) * 0.75], 0.03); } F.lathe('castIron', [[0, -0.28], [0.5, -0.28], [0.52, -0.2], [0.9, -0.2], [0.92, -0.3], [1.12, -0.3], [1.15, -0.05], [1.02, 0.16], [0.5, 0.34], [0.3, 0.42], [0, 0.42]], X - 0.12, hy, 0, 36); F.lathe('copper', [[0.54, -0.21], [0.88, -0.21]], X - 0.12, hy - 0.02, 0, 32); for (let i = 0; i < 10; i++) { const a = i * PI / 5; F.beam('castIron', [X - 0.12 + Math.cos(a) * 0.45, hy + 0.36, Math.sin(a) * 0.45], [X - 0.12 + Math.cos(a) * 1.04, hy + 0.14, Math.sin(a) * 1.04], 0.05, 0.1); } F.rope('rubber', [X + 0.7, y + 1.9, -0.6], [X + 0.2, hy + 0.4, 0], 0.5, 0.03, 6, 8);
  }, { move: (o, t) => { const step = 26, k = Math.floor(t / step), f = Math.min(1, (t % step) / 17), e = f * f * (3 - 2 * f), at = i => (i % 4 < 2 ? i % 4 : 4 - i % 4) * 0.62 + 0.25; o.rotation.y = at(k) + (at(k + 1) - at(k)) * e; } });
  g.position.set(CX, RAIL_Y, CZ); return g;
}
/** The separators' stage on the west side, and their piles. */
const DRUMS = [156, 178, 200].map(deg), SR = 14.3;
function separators(w) {
  return structure(w.ctx, 'separators', (F, g) => {
    DRUMS.forEach(a => { const p = P(a, SR, Y); F.at(p[0], Y, p[2], -a + PI / 2, () => {
      // In its own frame: +z to the wall, the drum along x. A frame of four posts, the feed box over it, the splitter and two chutes under.
      for (const x of [-1.45, 1.45]) for (const z of [-0.95, 0.95]) F.iBeam('frame', [x, 0.03, z], [x, 4.3, z], 0.2, 0.16); for (const y of [1.55, 4.2]) { for (const z of [-0.95, 0.95]) F.iBeam('frame', [-1.5, y, z], [1.5, y, z], 0.2, 0.14); for (const x of [-1.45, 1.45]) F.iBeam('frame', [x, y, -0.95], [x, y, 0.95], 0.2, 0.14); } for (const x of [-1.45, 1.45]) { F.box('castIron', 0.3, 0.3, 0.36, x, 2.45, 0); F.box('frame', 0.12, 0.85, 0.24, x, 1.95, 0); } for (const x of [-1.45, 1.45]) F.box('concrete', 0.5, 0.1, 2.5, x, 0.05, 0);
      F.hopper('plant', 0, 0.15, 3.45, 4.6, 2.3, 1.5, 2.1, 0.24, { ribs: true }); F.box('plant', 2.4, 0.5, 1.6, 0, 4.82, 0.15); F.heap('ore', 0.98, 0.62, 0.3, 0, 4.95, 0.15, { rings: 5, seg: 14 }); for (const s of [-1, 1]) F.prism('plant', [[-0.95, 1.6], [0.95, 1.6], [0.95, 2.1], [0.5, 3.2], [-0.5, 3.2], [-0.95, 2.1]], 0.025, q => { q.rotateY(PI / 2); q.translate(s * 1.24, 0, 0); });
      F.beam('steel', [0, 1.62, 0.12], [0, 1.95, 0.05], 2.4, 0.03); F.loft('rusted', [[[-1.2, 1.6, -0.1], [1.2, 1.6, -0.1]], [[-1.1, 0.62, -1.25], [1.1, 0.62, -1.25]]], { toward: [0, 1, 0] }); F.loft('rusted', [[[-1.2, 1.56, -0.1], [1.2, 1.56, -0.1]], [[-1.1, 0.58, -1.25], [1.1, 0.58, -1.25]]], { toward: [0, -1, 0] }); F.loft('rusted', [[[-1.2, 1.6, 0.2], [1.2, 1.6, 0.2]], [[-1.1, 0.62, 1.3], [1.1, 0.62, 1.3]]], { toward: [0, 1, 0] });
      F.heap('oreBlack', 1.15, 0.8, 0.62, 0, 0, -1.75, { rings: 7, seg: 20 }); F.heap('ore', 1.2, 0.9, 0.75, 0, 0, 1.85, { rings: 7, seg: 20 }); F.motor('plant', 1.95, 2.18, 0, 0.7, 0.2); F.gauge(-1.45, 3.2, -1.08); F.ladder('darkSteel', [1.0, 0.05, -1.12], [1.0, 4.3, -1.08], 0.4, 0.018);
    }); });
    // A launder along their heads, fed from the chute's foot.
    for (let i = 0; i < 2; i++) { const a = P(DRUMS[i], SR, Y + 5.5), b = P(DRUMS[i + 1], SR, Y + 5.5); F.belt(a, b, 0.7, { ore: 'ore', frame: 'frame' }); } for (const a of DRUMS) for (const o of [-0.09, 0.09]) { const p = P(a + o, SR, Y); F.iBeam('frame', [p[0], Y + 0.02, p[2]], [p[0], Y + 5.05, p[2]], 0.16, 0.12); }
    F.put('spade', ...P(deg(167), 13.4, Y), 0.4); F.put('tcart', ...P(deg(143), 14.6, Y), 0.9);
  }, { seed: 73, colliders: [...DRUMS.map(a => ({ ...disc(P(a, SR), 2.35) })), disc(P(DRUMS[0], 12.9), 1.0), disc(P(DRUMS[1], 12.9), 1.0), disc(P(DRUMS[2], 12.9), 1.0), disc(P(deg(143), 14.6), 0.8)] });
}
const disc = (p, r) => ({ x: p[0], z: p[2], r });
/** The Coil's supply down the east side: three transformers, a wall of capacitors, bars on porcelain from one to the next. */
function supply(w) {
  const T = [-24, -2, 20].map(deg), R = 14.6;
  return structure(w.ctx, 'coil-supply', (F, g) => {
    T.forEach(a => { const p = P(a, R, Y); F.at(p[0], Y, p[2], -a + PI / 2, () => {
      F.box('concrete', 3.0, 0.24, 2.2, 0, 0.12, 0); F.box('plant', 1.9, 2.0, 1.1, 0, 1.3, 0); F.box('plant', 2.06, 0.09, 1.26, 0, 2.33, 0); F.rivets('plant', [-0.98, 2.4, -0.6], [0.98, 2.4, -0.6], [0, 1, 0], { step: 0.14, r: 0.02 }); for (const s of [-1, 1]) for (let k = 0; k < 11; k++) F.box('plant', 0.03, 1.6, 0.3, -0.85 + k * 0.17, 1.25, s * 0.72, 0, 0, 0, 0.004); for (const s of [-1, 1]) { F.tube('plant', [-0.9, 0.52, s * 0.72], [0.9, 0.52, s * 0.72], 0.05, 8); F.tube('plant', [-0.9, 2.0, s * 0.72], [0.9, 2.0, s * 0.72], 0.05, 8); }
      F.turned(-0.2, 3.15, 0.35, 0, 0, PI / 2, () => F.cyl('plant', 0.26, 0.26, 1.7, 22, 0, 0, 0)); for (const x of [-0.8, 0.4]) F.box('darkSteel', 0.07, 0.6, 0.3, x, 2.66, 0.35); F.pipe('plant', [[0.5, 3.0, 0.35], [0.5, 2.62, 0.35], [0.5, 2.36, 0.2]], 0.04, { every: 0 }); for (let k = 0; k < 3; k++) { const x = -0.6 + k * 0.6; insulator(F, x, 2.38, -0.3, 0.85, 0.12); F.cyl('copper', 0.03, 0.03, 0.2, 10, x, 3.32, -0.3); } F.gauge(0.7, 1.7, -0.58); F.valve(-0.75, 0.45, -0.8, 0.05); for (const x of [-0.7, 0.7]) F.turned(x, 0.33, 0, 0, 0, PI / 2, () => F.cyl('castIron', 0.12, 0.12, 0.08, 14, 0, 0, 0)); }); });
    // Bus bars from bank to bank, and down to the floor beside the Coil's cable.
    for (let k = 0; k < 3; k++) for (let i = 0; i < 2; i++) { const q = (a, o) => { const p = P(a, R - 0.3, Y + 3.46), s = [Math.cos(a + PI / 2), Math.sin(a + PI / 2)]; return [p[0] + s[0] * o, p[1] + k * 0.001, p[2] + s[1] * o]; }; F.rope('copper', q(T[i], -0.6 + (2 - k) * 0.6), q(T[i + 1], -0.6 + (2 - k) * 0.6), 0.22, 0.03, 7, 8); }
    { const a = deg(-43), p = P(a, 15.1, Y); F.at(p[0], Y, p[2], -a + PI / 2, () => { for (const x of [-1.5, -0.5, 0.5, 1.5]) for (const z of [-0.35, 0.35]) F.angle('darkSteel', [x, 0, z], [x, 2.7, z], 0.06); for (let r = 0; r < 4; r++) { const y = 0.3 + r * 0.62; for (const z of [-0.35, 0.35]) F.angle('darkSteel', [-1.5, y, z], [1.5, y, z], 0.05); for (let k = 0; k < 9; k++) { const x = -1.33 + k * 0.333; F.box('cabin', 0.22, 0.42, 0.56, x, y + 0.24, 0); for (const z of [-0.14, 0.14]) insulator(F, x, y + 0.45, z, 0.1, 0.03); } } }); }
    // Trays of laminations, crates, a coil wound and not yet fitted.
    { const p = P(deg(43), 15.0, Y); F.at(p[0], Y, p[2], -deg(43) + PI / 2, () => { for (let i = 0; i < 4; i++) { F.box('timberDark', 1.9, 0.09, 0.9, -0.2, 0.05 + i * 0.36, 0); for (let k = 0; k < 6; k++) F.box('castIron', 1.7 - F.r() * 0.05, 0.036, 0.75, -0.2 + (F.r() - 0.5) * 0.05, 0.115 + i * 0.36 + k * 0.038, (F.r() - 0.5) * 0.04, 0, 0, 0, 0); } }); }
    { const p = P(deg(-66), 15.6, Y); F.at(p[0], Y, p[2], 0.5, () => { F.box('timberDark', 2.0, 0.16, 0.3, 0, 0.08, -0.5); F.box('timberDark', 2.0, 0.16, 0.3, 0, 0.08, 0.5); coil(F, 0, 0.5, 0, 0.42, 0.85, 0.6, 9, 'y'); }); }
  }, { seed: 75, colliders: [...T.map(a => disc(P(a, R), 1.75)), disc(P(deg(-43), 15.1), 1.6), disc(P(deg(43), 15.0), 1.1), disc(P(deg(-66), 15.6), 1.15)] });
}
/** Drums by the entrance and at the back, four floodlight masts. */
function yard(w) {
  const masts = [70, 137, 226, 303].map(deg), colliders = [];
  const g = structure(w.ctx, 'pothole-yard', (F, group) => {
    for (const a of masts) { const p = P(a, 14.9, Y); colliders.push(disc(p, 0.5)); F.at(p[0], Y, p[2], -a + PI / 2, () => { F.box('concrete', 0.9, 0.3, 0.9, 0, 0.15, 0); F.lattice('frame', [0, 0.3, 0], [0, 5.4, 0], 0.46, 0.3, 8, { chord: 0.028, brace: 0.012, up: [0, 0, 1], seg: 6 }); F.box('darkSteel', 1.5, 0.08, 0.08, 0, 5.44, 0); for (const s of [-1, 1]) F.turned(s * 0.48, 5.72, -0.12, -0.5, PI, 0, () => { F.box('ironBox', 0.62, 0.5, 0.2, 0, 0, 0); F.box('lantern', 0.52, 0.4, 0.02, 0, 0, 0.11, 0, 0, 0, 0); for (let i = -2; i <= 2; i++) F.box('darkSteel', 0.012, 0.44, 0.02, i * 0.11, 0, 0.135, 0, 0, 0, 0); }); F.lamp(group, 0, 5.4, -0.9, { intensity: 22, distance: 21, glass: false }); F.box('ironBox', 0.4, 0.6, 0.24, 0, 1.2, -0.36); F.ladder('darkSteel', [0, 0.4, 0.34], [0, 5.2, 0.28], 0.34, 0.014); }); }
    const drums = (a, r, n, seed) => { for (let i = 0; i < n; i++) { const p = P(a + (i % 4) * 0.043, r + Math.floor(i / 4) * 0.64, Y); F.drum(['drumBlue', 'drumRed', 'drumGreen', 'rusted'][(i + seed) % 4], p[0], Y + 0.01, p[2], { turn: i }); if (i % 3 === 0) F.drum('drumBlue', p[0], Y + 0.9, p[2], { turn: i * 2 }); } colliders.push(disc(P(a + 0.065, r + 0.3), 1.15)); }; drums(deg(250), 15.2, 8, 0); drums(deg(124), 15.6, 7, 1);
    F.put('barrier', ...P(deg(276), 14.6, Y), 1.3); colliders.push(disc(P(deg(276), 14.6), 0.75)); F.put('crateb', ...P(deg(282), 15.8, Y), 0.5); F.put('case', ...P(deg(281), 14.7, Y), 0.9); colliders.push(disc(P(deg(283), 15.3), 0.9));
  }, { seed: 77, colliders });
  return g;
}

export function buildPothole(w) {
  const parts = [wallWork(w), bridge(w.ctx), separators(w), supply(w), yard(w)];
  for (const [i, a] of DRUMS.entries()) { const p = P(a, SR, Y + 2.62), d = moving(w.ctx, 'separator-drum', F => F.turned(0, 0, 0, 0, 0, PI / 2, () => { F.lathe('bright', [[0.12, -1.18], [0.6, -1.18], [0.62, -1.12], [0.62, 1.12], [0.6, 1.18], [0.12, 1.18]], 0, 0, 0, 36); for (let k = 0; k < 8; k++) { const q = k * PI / 4; F.box('castIron', 0.03, 2.2, 0.05, Math.cos(q) * 0.63, 0, Math.sin(q) * 0.63, 0, -q, 0, 0); } F.cyl('bright', 0.07, 0.07, 2.9, 12, 0, 0, 0); }), { move: (o, t) => { o.rotation.set(0, -a + PI / 2, 0); o.rotateX(-t * 1.9 - i); } }); d.position.set(p[0], Y + 2.45, p[2]); parts.push(d); }
  return parts;
}
