/** works/railway.js — THE SALT LINE: a single track laid across the pan from a buffer stop to the horizon, a rake of hopper wagons, the shunter that never took them out, and the bin they stood under. */
import * as THREE from 'three';
import { Works, V, UP, X, Z, TAU, patch } from './kit.js';

const GAUGE = 0.82, RAIL = 0.33;    // half gauge; the rail's head over the ground

export function buildTrack(ctx, x, z0, z1, ground, crossing = 81.5) {
  const rig = new Works(ctx, 'railway', 71), { g, M, P, rand } = rig, NEAR = 150, step = 6, h = z => ground(x, z);
  for (let z = z0; z < z1; z += step) {
    const w = Math.min(step, z1 - z), a = h(z), b = h(z + w), m = (a + b) / 2;
    rig.mesh(g, rig.own(patch((u, v) => { const e = [-2.3, -1.5, 1.5, 2.3], y = [-0.12, 0.075, 0.075, -0.12], i = Math.min(2, Math.floor(u * 3)), k = u * 3 - i; return [e[i] + (e[i + 1] - e[i]) * k, a + (b - a) * v + y[i] + (y[i + 1] - y[i]) * k, z + v * w]; }, 3, 1, 4.8, w, true)), rig.M.bulk);
    for (const e of [-1, 1]) {
      if (z < NEAR) { rig.bar(g, [e * GAUGE, a + 0.165, z], [e * GAUGE, b + 0.165, z + w], 0.02, 0.14, M.dark, UP); rig.bar(g, [e * GAUGE, a + 0.235, z], [e * GAUGE, b + 0.235, z + w], 0.12, 0.018, M.dark, UP); }
      rig.bar(g, [e * GAUGE, a + RAIL - 0.025, z], [e * GAUGE, b + RAIL - 0.025, z + w], 0.05, 0.07, P.bright, UP);
      if (z < NEAR && Math.round((z - z0) / step) % 2 === 0) for (const s of [-1, 1]) { rig.box(g, 0.02, 0.09, 0.6, M.dark, [e * GAUGE + s * 0.03, a + 0.24, z]); for (const q of [-0.2, -0.07, 0.07, 0.2]) rig.cyl(g, 0.014, 0.014, 0.03, 6, M.dark, [e * GAUGE + s * 0.05, a + 0.24, z + q], [0, 0, Math.PI / 2]); }
    }

  }
  for (let z = z0 + 0.3; z < Math.min(z1, 230); z += z < NEAR ? 0.72 : 1.44) {
    const y = h(z); rig.box(g, 2.5 + (rand() - 0.5) * 0.12, 0.15, 0.25, P.sleeper, [(rand() - 0.5) * 0.06, y + 0.075, z], [0, (rand() - 0.5) * 0.05, 0]);
    if (z < 90) for (const e of [-1, 1]) for (const s of [-1, 1]) rig.box(g, 0.07, 0.035, 0.09, M.dark, [e * GAUGE + s * 0.09, y + 0.165, z]);
  }
  // The buffer stop: two bent rails, a timber beam, a red lamp-board.
  { const y = h(z0); for (const e of [-1, 1]) { rig.bar(g, [e * GAUGE, y + 0.1, z0 + 2.2], [e * GAUGE, y + 1.25, z0 + 0.5], 0.1, 0.14, M.dark, UP); rig.bar(g, [e * GAUGE, y + 0.1, z0 - 0.6], [e * GAUGE, y + 1.25, z0 + 0.4], 0.1, 0.14, M.dark, UP); rig.cyl(g, 0.2, 0.2, 0.1, 20, P.bright, [e * GAUGE, y + 1.1, z0 + 0.98], [Math.PI / 2, 0, 0]); rig.cyl(g, 0.08, 0.1, 0.24, 14, M.dark, [e * GAUGE, y + 1.1, z0 + 0.8], [Math.PI / 2, 0, 0]); } rig.block(g, 2.5, 0.34, 0.26, P.sleeper, [0, y + 1.1, z0 + 0.6], null, 0.03); rig.box(g, 0.6, 0.6, 0.03, P.red, [0, y + 1.6, z0 + 0.6], [0, 0, Math.PI / 4]); }
  // The crossing: timbers between and beside the rails, and its boards.
  { const y = h(crossing); for (const [cx, w] of [[-1.35, 0.8], [0, 1.4], [1.35, 0.8]]) for (let i = 0; i < 5; i++) rig.box(g, w, 0.1, 0.94, P.sleeper, [cx, y + 0.235, crossing - 2 + i]); for (const [e, z] of [[-1, -3.4], [1, 3.4]]) { rig.cyl(g, 0.05, 0.06, 3.2, 12, P.white, [e * 3.2, y + 1.5, crossing + z]); for (const r of [-1, 1]) rig.box(g, 1.3, 0.17, 0.02, P.white, [e * 3.2, y + 2.85, crossing + z - e * 0.07], [0, 0, r * 0.52]); rig.cyl(g, 0.12, 0.12, 0.1, 18, P.red, [e * 3.2, y + 2.2, crossing + z - e * 0.09], [Math.PI / 2, 0, 0]); } }
  return rig;
}

/** One two-axle truck at the origin, its wheels on the rails. */
function truck(rig, g, z, wb = 0.92, R = 0.44) {
  const { M, P } = rig;
  for (const s of [-1, 1]) {
    for (const e of [-1, 1]) { const x = e * GAUGE; rig.cyl(g, R, R, 0.12, 30, P.bright, [x, RAIL + R, z + s * wb], [0, 0, Math.PI / 2]); rig.cyl(g, R + 0.03, R + 0.03, 0.025, 30, M.dark, [x - e * 0.07, RAIL + R, z + s * wb], [0, 0, Math.PI / 2]); rig.cyl(g, R * 0.78, R * 0.78, 0.13, 26, M.dark, [x, RAIL + R, z + s * wb], [0, 0, Math.PI / 2]); rig.cyl(g, 0.12, 0.15, 0.2, 16, M.dark, [x + e * 0.1, RAIL + R, z + s * wb], [0, 0, e * -Math.PI / 2]); rig.block(g, 0.18, 0.28, 0.3, M.dark, [e * 1.08, RAIL + R, z + s * wb], null, 0.03); }
    rig.cyl(g, 0.08, 0.08, 2.0, 12, M.dark, [0, RAIL + R, z + s * wb], [0, 0, Math.PI / 2]);
  }
  for (const e of [-1, 1]) {
    // The cast side frame, arched over its springs.
    const f = new THREE.Group(); f.position.set(e * 1.08, RAIL + R, z); f.rotation.y = Math.PI / 2; g.add(f);
    rig.plate(f, [[-wb - 0.25, -0.1], [-wb - 0.25, 0.14], [-wb + 0.1, 0.3], [wb - 0.1, 0.3], [wb + 0.25, 0.14], [wb + 0.25, -0.1], [wb - 0.2, -0.1], [0.34, -0.28], [-0.34, -0.28], [-wb + 0.2, -0.1]], 0.1, M.dark, [0, 0, 0], null, 0.02);
    for (const s of [-0.17, 0, 0.17]) for (let k = 0; k < 5; k++) rig.hoop(f, 0.062, -0.2 + k * 0.075, 0.015, P.bright, 14, 5).position.x += s;
  }
  rig.block(g, 2.2, 0.26, 0.36, M.dark, [0, RAIL + R + 0.2, z], null, 0.03); rig.cyl(g, 0.24, 0.24, 0.2, 18, M.dark, [0, RAIL + R + 0.42, z]);
}
function coupler(rig, g, z, s) { const { M } = rig; rig.block(g, 0.22, 0.24, 0.55, M.dark, [0, 1.02, z + s * 0.12], null, 0.03); rig.block(g, 0.34, 0.32, 0.22, M.dark, [0.03, 1.02, z + s * 0.44], [0, s * 0.3, 0], 0.05); rig.pipe(g, [[0.5, 1.0, z], [0.5, 0.75, z + s * 0.28], [0.36, 0.55, z + s * 0.5]], 0.025, rig.K.rubber, { bend: 0.1, radial: 7 }); }

/** A hopper wagon: ribbed sides, sloping ends, three hoppers with their doors under, ladders at the corners. `load` 0..1. */
export function buildWagon(ctx, i, load) {
  const rig = new Works(ctx, `wagon-${i}`, 80 + i), { g, M, K, P } = rig, L = 5.1, W = 1.5, y0 = 1.25, y1 = 3.75, body = [P.red, M.drum, P.red, P.green, P.red][i % 5];
  truck(rig, g, -3.6); truck(rig, g, 3.6);
  for (const e of [-1, 1]) { rig.channel(g, [e * 0.32, 1.22, -L - 0.25], [e * 0.32, 1.22, L + 0.25], 0.3, 0.1, M.dark, UP); rig.channel(g, [e * (W - 0.03), 1.3, -L], [e * (W - 0.03), 1.3, L], 0.22, 0.09, body, UP); }
  for (const s of [-1, 1]) { coupler(rig, g, s * (L + 0.2), s); rig.box(g, 2.7, 0.24, 0.05, body, [0, 1.3, s * (L + 0.05)]); }
  for (const e of [-1, 1]) {
    rig.box(g, 0.035, y1 - y0, 2 * L, body, [e * W, (y0 + y1) / 2 + 0.05, 0]);
    for (let k = 0; k <= 10; k++) rig.channel(g, [e * (W + 0.05), y0 + 0.1, -L + k * L / 5], [e * (W + 0.05), y1, -L + k * L / 5], 0.1, 0.07, body, X);
    rig.bar(g, [e * (W + 0.03), y1 + 0.08, -L], [e * (W + 0.03), y1 + 0.08, L], 0.13, 0.1, body, UP);
  }
  // End slopes and the brakeman's platform outside them.
  for (const s of [-1, 1]) {
    for (const o of [0, 0.03]) rig.mesh(g, rig.own(patch((u, v) => [(u - 0.5) * 2 * W, 1.75 + v * (y1 - 1.72), s * (L - 1.9 + v * 1.85) - s * o], 1, 1, 3, 2.7, (s > 0) !== (o > 0))), body);
    for (const e of [-1, 1]) { rig.angle(g, [e * (W - 0.1), 1.35, s * (L - 0.08)], [e * (W - 0.1), y1, s * (L - 0.08)], 0.1, body, X); for (let k = 0; k < 7; k++) rig.strut(g, [e * (W - 0.12) - 0.2, 1.55 + k * 0.33, s * (L + 0.03)], [e * (W - 0.12) + 0.2, 1.55 + k * 0.33, s * (L + 0.03)], 0.013, K.rail, 6); }
    rig.box(g, 2.6, 0.03, 0.7, K.grate, [0, 1.46, s * (L - 0.4)]); rig.bar(g, [-W, y1 + 0.08, s * (L - 0.02)], [W, y1 + 0.08, s * (L - 0.02)], 0.13, 0.1, body, UP);
    rig.angle(g, [-W + 0.2, 1.5, s * (L - 0.1)], [W - 0.2, y1 - 0.1, s * (L - 0.1)], 0.07, body, Z);
  }
  rig.mesh(g, rig.geo('brakewheel', () => new THREE.TorusGeometry(0.22, 0.018, 8, 26)), P.white, [0.75, 2.9, L + 0.09]); rig.strut(g, [0.75, 1.4, L + 0.05], [0.75, 2.9, L + 0.05], 0.02, M.dark, 6); for (let k = 0; k < 3; k++) rig.strut(g, [0.75 - Math.cos(k * 1.05) * 0.21, 2.9 - Math.sin(k * 1.05) * 0.21, L + 0.09], [0.75 + Math.cos(k * 1.05) * 0.21, 2.9 + Math.sin(k * 1.05) * 0.21, L + 0.09], 0.011, P.white, 5);
  for (const z of [-1.55, 0, 1.55]) { rig.hopper(g, [0, 0.62, z], [2.6, 1.5], [1.3, 0.5], 0.95, body, 0); rig.box(g, 1.36, 0.03, 0.6, M.dark, [0, 0.6, z]); rig.strut(g, [-1.35, 0.72, z + 0.35], [1.35, 0.72, z + 0.35], 0.03, P.bright, 8); rig.cyl(g, 0.09, 0.09, 0.05, 6, M.dark, [1.37, 0.72, z + 0.35], [0, 0, Math.PI / 2]); }
  rig.cyl(g, 0.18, 0.18, 0.8, 18, M.dark, [0.8, 1.0, -2.45], [Math.PI / 2, 0, 0]); rig.cyl(g, 0.13, 0.13, 0.5, 16, M.dark, [-0.75, 1.0, 2.4], [Math.PI / 2, 0, 0]); rig.strut(g, [-0.75, 1.0, 2.1], [-0.75, 1.0, 1.2], 0.02, P.bright, 6);
  if (load) rig.mesh(g, rig.own(patch((u, v) => { const x = (u - 0.5) * 2, z = (v - 0.5) * 2; return [x * (W - 0.03), y0 + (y1 - y0) * load + 0.75 * Math.max(0, 1 - Math.abs(x)) ** 0.8 * (0.75 + 0.25 * Math.cos(z * 9 + i)) * Math.max(0, 1 - z ** 8) + Math.sin(x * 9 + z * 21) * 0.02, z * (L - 0.1 - (1 - load) * 1.5)]; }, 16, 50, 3, 10, true)), P.salt);
  else rig.box(g, 2.9, 0.03, 6.6, M.dark, [0, 1.62, 0]);
  for (const e of [-1, 1]) rig.sign(g, `AVS ${4410 + i * 7}`, [e * (W + 0.022), 2.95, e * 3.6], { w: 0.85, h: 0.3, ry: e * Math.PI / 2, bg: '#6d4236', fg: '#d9d2c2' });
  return rig;
}

export function buildShunter(ctx) {
  const rig = new Works(ctx, 'shunter', 90), { g, M, K, P } = rig, W = 1.32, y = 1.35;
  truck(rig, g, -2.0, 0.85, 0.5); truck(rig, g, 2.0, 0.85, 0.5);
  rig.block(g, 2.8, 0.36, 8.4, M.dark, [0, y - 0.1, 0], null, 0.03); rig.box(g, 2.86, 0.05, 8.5, M.tread || K.grate, [0, y + 0.1, 0]);
  for (const s of [-1, 1]) { coupler(rig, g, s * 4.15, s); rig.block(g, 2.8, 0.9, 0.1, P.yellow, [0, 1.05, s * 4.25], null, 0.02); for (let k = 0; k < 6; k++) rig.box(g, 0.2, 1.15, 0.012, M.dark, [-1.15 + k * 0.46, 1.05, s * 4.303], [0, 0, 0.6]).scale.set(0.9, 0.6, 1); for (const e of [-1, 1]) for (const yy of [0.55, 0.9]) rig.box(g, 0.45, 0.03, 0.3, K.grate, [e * 1.2, yy, s * 4.0]); }
  // The long hood: bevelled, doors down both sides with their latches and louvres, radiator, stacks, sandbox.
  const hood = (z0, z1, h, w) => { const f = new THREE.Group(); f.position.set(0, y + 0.12, (z0 + z1) / 2); g.add(f); rig.plate(f, [[-w, 0], [w, 0], [w, h - 0.22], [w - 0.24, h], [-w + 0.24, h], [-w, h - 0.22]], z1 - z0, P.green, [0, 0, 0], null, 0.03); return f; };
  hood(-4.0, 0.7, 1.85, 0.88); hood(2.9, 4.0, 1.3, 0.88);
  for (const e of [-1, 1]) for (let k = 0; k < 5; k++) { const z = -3.5 + k * 0.9; rig.box(g, 0.03, 1.32, 0.82, P.green, [e * 0.89, y + 0.92, z]); for (let i = 0; i < 6; i++) rig.box(g, 0.05, 0.014, 0.6, M.dark, [e * 0.91, y + 0.75 + i * 0.13, z], [0, 0, e * 0.6]); rig.cyl(g, 0.02, 0.02, 0.1, 6, P.bright, [e * 0.92, y + 0.5, z + 0.32]); for (const yy of [0.45, 1.4]) rig.box(g, 0.02, 0.1, 0.05, M.dark, [e * 0.91, y + yy, z - 0.42]); }
  rig.box(g, 1.4, 1.3, 0.04, K.hole, [0, y + 1.0, -4.02]); for (let i = 0; i < 12; i++) rig.box(g, 1.4, 0.03, 0.06, M.dark, [0, y + 0.42 + i * 0.105, -4.05], [0.5, 0, 0]);
  for (const z of [-1.2, -2.2]) { rig.cyl(g, 0.11, 0.11, 0.55, 14, M.dark, [0, y + 2.2, z], null, { open: true, inner: true }); rig.cyl(g, 0.17, 0.17, 0.05, 14, M.dark, [0, y + 2.0, z]); }
  for (let k = 0; k < 10; k++) rig.strut(g, [Math.cos(k / 10 * TAU) * 0.0, y + 2.0, -3.3], [Math.cos(k / 10 * TAU) * 0.45, y + 2.0, -3.3 + Math.sin(k / 10 * TAU) * 0.45], 0.012, M.dark, 4); rig.hoop(g, 0.46, y + 2.0, 0.02, M.dark, 30, 5).position.z = -3.3;
  // The cab.
  { const c = new THREE.Group(); c.position.set(0, y + 0.12, 1.8); g.add(c); const h = 2.35, hw = W + 0.05, hd = 1.08;
    for (const e of [-1, 1]) { rig.box(c, 0.06, 1.05, 2 * hd, P.green, [e * hw, 0.52, 0]); for (const s of [-1, 1]) rig.box(c, 0.07, h, 0.12, P.green, [e * hw, h / 2, s * (hd - 0.05)]); rig.box(c, 0.07, 0.22, 2 * hd, P.green, [e * hw, h - 0.1, 0]); rig.box(c, 0.015, 1.1, 2 * hd - 0.2, P.glass, [e * hw, 1.6, 0]); rig.box(c, 0.08, 1.1, 0.05, M.dark, [e * hw, 1.6, 0]); rig.box(c, 0.03, 0.05, 1.8, M.dark, [e * (hw + 0.06), 1.05, 0]); }
    for (const s of [-1, 1]) { rig.box(c, 2 * hw, 1.05, 0.06, P.green, [0, 0.52, s * hd]); rig.box(c, 2 * hw, 0.22, 0.07, P.green, [0, h - 0.1, s * hd]); for (const x of [-hw + 0.05, 0, hw - 0.05]) rig.box(c, 0.12, 1.3, 0.07, P.green, [x, 1.65, s * hd]); rig.box(c, 2 * hw - 0.1, 1.1, 0.015, P.glass, [0, 1.6, s * hd]); }
    rig.mesh(c, rig.own(patch((u, v) => { const x = (u - 0.5) * 2; return [x * (hw + 0.14), h + 0.2 - 0.2 * x * x, (v - 0.5) * (2 * hd + 0.5)]; }, 14, 1, 3, 2.6, true)), P.white); rig.mesh(c, rig.own(patch((u, v) => { const x = (u - 0.5) * 2; return [x * (hw + 0.14), h + 0.15 - 0.2 * x * x, (v - 0.5) * (2 * hd + 0.5)]; }, 14, 1, 3, 2.6)), P.white);
    rig.cyl(c, 0.05, 0.09, 0.3, 12, P.bright, [0.5, h + 0.3, 0.6], [Math.PI / 2, 0, 0]); for (const e of [-1, 1]) rig.strut(c, [e * (hw + 0.09), 0.1, hd - 0.1], [e * (hw + 0.09), 1.5, hd - 0.1], 0.018, K.rail, 6); }
  for (const s of [-1, 1]) for (const e of [-0.55, 0.55]) { rig.cyl(g, 0.13, 0.11, 0.12, 20, M.dark, [e, y + (s > 0 ? 1.05 : 1.72), s * 4.06], [s * Math.PI / 2, 0, 0]); rig.cyl(g, 0.1, 0.1, 0.02, 20, P.glass, [e, y + (s > 0 ? 1.05 : 1.72), s * 4.12], [Math.PI / 2, 0, 0]); }
  for (const e of [-1, 1]) { rig.rail(g, [[e * 1.38, 0.65], [e * 1.38, -4.1]], y + 0.12, { toe: false, span: 1.2 }); rig.block(g, 0.5, 0.55, 1.6, M.dark, [e * 0.95, 0.85, 0], null, 0.06); }
  for (const e of [-1, 1]) rig.sign(g, 'No. 3', [e * (W + 0.085), y + 0.7, 1.8], { w: 0.8, h: 0.34, ry: e * Math.PI / 2, bg: '#3f5145', fg: '#e2dccb' });
  return rig;
}

export function buildLoadingBin(ctx) {
  const rig = new Works(ctx, 'loading-bin', 95), { g, M, K, P } = rig, a = 3.35, yb = 7.6, yt = 13.2;
  for (const x of [-a, a]) for (const z of [-a, a]) { rig.column(g, x, z, yb + 0.1, 0.46, M.plate, X); }
  for (const y of [5.4, yb]) for (const e of [-1, 1]) { if (y > 6) rig.ibeam(g, [-a, y, e * a], [a, y, e * a], 0.5, 0.25, M.plate, UP); else rig.ibeam(g, [-a, y, e * a], [a, y, e * a], 0.36, 0.2, M.plate, UP); rig.ibeam(g, [e * a, y, -a], [e * a, y, a], y > 6 ? 0.5 : 0.36, 0.24, M.plate, UP); }
  for (const e of [-1, 1]) rig.cross(g, [e * a, 0.8, -a + 0.3], [e * a, 5.1, a - 0.3], 0.12, X);
  // The bin: ribbed plate, a pyramid bottom, a chute with its rack-and-pinion gate.
  for (const e of [-1, 1]) { rig.box(g, 2 * a + 0.4, yt - yb - 0.2, 0.05, P.sheet, [0, (yt + yb) / 2 + 0.1, e * (a + 0.18)]); rig.box(g, 0.05, yt - yb - 0.2, 2 * a + 0.4, P.sheet, [e * (a + 0.18), (yt + yb) / 2 + 0.1, 0]); }
  for (let k = 0; k <= 6; k++) for (const e of [-1, 1]) { const q = -a + k * a / 3; rig.channel(g, [q, yb + 0.2, e * (a + 0.24)], [q, yt, e * (a + 0.24)], 0.14, 0.08, M.dark, Z); rig.channel(g, [e * (a + 0.24), yb + 0.2, q], [e * (a + 0.24), yt, q], 0.14, 0.08, M.dark, X); }
  for (const y of [yb + 2, yb + 4, yt]) for (const e of [-1, 1]) { rig.channel(g, [-a - 0.25, y, e * (a + 0.33)], [a + 0.25, y, e * (a + 0.33)], 0.16, 0.08, M.plate, UP); rig.channel(g, [e * (a + 0.33), y, -a - 0.25], [e * (a + 0.33), y, a + 0.25], 0.16, 0.08, M.plate, UP); }
  rig.hopper(g, [0, 5.15, 0], [2 * a - 0.2, 2 * a - 0.2], [1.1, 1.1], 2.4, M.drum, 2); rig.box(g, 1.3, 0.34, 1.3, M.dark, [0, 5.0, 0]); rig.box(g, 2.4, 0.06, 1.0, P.bright, [0.7, 4.852, 0]); rig.cyl(g, 0.5, 0.42, 0.55, 18, K.rubber, [0, 4.55, 0], null, { open: true, inner: true }); rig.motor(g, [1.6, 5.15, 0], { L: 0.45, r: 0.12 });
  // A cone of what leaked, between the rails.
  rig.mesh(g, rig.own(patch((u, v) => { const q = u * TAU, r = 0.75 * v; return [Math.sin(q) * r, 0.55 * (1 - v) + 0.02, Math.cos(q) * r * 1.5]; }, 24, 5, 3, 1, true)), P.salt, [0, 0, 0]);
  // Head house on top: monitor roof, belt pulley, a walk all round.
  rig.deck(g, -a - 1.2, a + 1.2, -a - 1.2, a + 1.2, yt + 0.24, { panel: 1.52, joist: 0.2 }); rig.rail(g, [[-a - 1.15, 1.2], [-a - 1.15, a + 1.15], [a + 1.15, a + 1.15], [a + 1.15, -a - 1.15], [-a - 1.15, -a - 1.15], [-a - 1.15, -1.2]], yt + 0.24);
  for (const x of [-2.4, 2.4]) for (const z of [-2, 2]) rig.ibeam(g, [x, yt + 0.24, z], [x, yt + 3.1, z], 0.16, 0.14, M.plate, X);
  for (const e of [-1, 1]) { rig.box(g, 4.9, 2.5, 0.03, P.sheet, [0, yt + 1.9, e * 2.1]); rig.box(g, 5.6, 0.03, 2.6, P.roof, [0, yt + 3.45, e * 1.18], [e * 0.3, 0, 0]); } rig.box(g, 0.03, 2.5, 4.2, P.sheet, [2.5, yt + 1.9, 0]);
  // Dog-leg stairs up the east side.
  { let y = 0.1; const zs = -3.2; for (let k = 0; k < 3; k++) { const y1 = y + 2.2, y2 = y + 4.4; rig.flight(g, [a + 1.3, y, zs], 'z', 2.2, { w: 0.8, going: 0.26 }); rig.deck(g, a + 0.85, a + 2.65, zs + 3.1, zs + 4.2, y1, { panel: 0.9, joist: 0.1 }); rig.flight(g, [a + 2.2, y1, zs + 3.12], '-z', 2.2, { w: 0.8, going: 0.26 }); rig.deck(g, a + 0.4, a + 2.65, zs - 1.1, zs, y2 - 0.01, { panel: 1.1, joist: 0.1 }); y = y2; } for (const z of [zs - 1.0, zs + 4.1]) { rig.footing(g, a + 2.6, z, 0.15, 0.5); rig.ibeam(g, [a + 2.6, 0.16, z], [a + 2.6, 13.4, z], 0.18, 0.16, M.plate, X); } for (let k = 0; k < 4; k++) rig.angle(g, [a + 2.62, 0.6 + k * 3.1, k % 2 ? zs - 1 : zs + 4.1], [a + 2.62, 3.7 + k * 3.1, k % 2 ? zs + 4.1 : zs - 1], 0.08, M.dark, X); }
  rig.sign(g, 'CLEARANCE 4.2 m', [0, 5.4, a + 0.12], { w: 2.2, h: 0.32 }); rig.sign(g, 'BULK LOADING', [0, yb + 3, a + 0.4], { w: 3.4, h: 0.7, bg: '#cfcabc', fg: '#2a2b2c' });
  return rig;
}
export function buildBinGallery(ctx, run, top) {
  const rig = new Works(ctx, 'bin-gallery', 96), { g, M, P } = rig, a = V(0, 1.0, 0), b = V(run, top, 0), k = (b.y - a.y) / run;
  rig.gallery(g, a, b, { w: 1.9, h: 2.1, clad: P.sheet, skip: (i, e) => i < 1 || (e === -1 && i % 4 === 2) || (e === 0 && i === 6) });
  for (const [x, w] of [[7, 1.3], [14.4, 1.7]]) { const t = a.y + x * k - 0.2; for (const e of [-1, 1]) { rig.footing(g, x, e * w, 0.17, 0.7); rig.ibeam(g, [x, 0.18, e * w], [x, t, e * 0.92], 0.24, 0.22, M.plate, X); } rig.ibeam(g, [x, t, -1.1], [x, t, 1.1], 0.22, 0.16, M.plate, UP); if (t > 5) { rig.angle(g, [x, 2.7, -w * 0.9], [x, t - 0.3, 0.95], 0.08, M.dark, X); rig.angle(g, [x, 2.7, w * 0.9], [x, t - 0.3, -0.95], 0.08, M.dark, X); } }
  rig.hopper(g, [0.2, 2.05, 0.3], [2.4, 2.4], [0.7, 0.7], 1.3, M.plate, 1); for (const x of [-1.05, 1.45]) for (const z of [-0.95, 1.55]) { rig.footing(g, x, z, 0.14, 0.5); rig.ibeam(g, [x, 0.15, z], [x, 3.35, z], 0.15, 0.14, M.plate, X); }
  rig.block(g, 1.2, 0.6, 2.2, P.concrete, [0.3, 0.2, 0], null, 0.04); rig.motor(g, [-0.4, 1.35, 1.1], { ry: -Math.PI / 2, L: 0.5, r: 0.14 }); rig.block(g, 0.5, 1.2, 0.8, M.dark, [-0.4, 0.6, 1.4], null, 0.02);
  return rig;
}
