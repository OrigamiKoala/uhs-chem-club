/**
 * lanternfall/works/ropeway.js — the aerial ropeway that carries stores up onto the glacier: a lower station east of the yard, a tower on the
 * lake's shore, a tower on the lip of the snout, and a station on the ice, in one straight line, with eight cars always moving.
 *
 * One endless rope runs up one side and down the other round a bullwheel at each end. The line is worked in its own frame: `s` metres along it
 * from the lower wheel, `x` across it. `ropeY(s)` is the one curve the rope is drawn on, the sheaves are set to and the cars hang from.
 */

import * as THREE from 'three';
import { Works, wheel, TAU, mix, rng } from './kit.js';

const P0 = [58, 45], P1 = [1.8, -50], L = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]);
export const LINE = { from: P0, to: P1, length: L, yaw: Math.atan2(P1[0] - P0[0], P1[1] - P0[1]), half: 1.65, towers: [43, 76.8], speed: 1.5 };
/** Where the rope is held: [s, y], and how far each span sags. */
const HELD = [[0, 8.9], [2.5, 8.9], [LINE.towers[0], 21.6], [LINE.towers[1], 25.4], [L - 2.5, 22.6], [L, 22.6]], SAG = [0, 0.95, 0.85, 0.7, 0];
export function ropeY(s) {
  for (let i = 1; i < HELD.length; i++) if (s <= HELD[i][0] || i === HELD.length - 1) {
    const [a, ya] = HELD[i - 1], [b, yb] = HELD[i], t = Math.min(1, Math.max(0, (s - a) / (b - a)));
    return mix(ya, yb, t) - 4 * SAG[i - 1] * t * (1 - t);
  }
  return 0;
}
/** The point `d` metres round the endless rope, in the line's frame: [x, y, s, heading]. */
export function along(d) {
  const R = LINE.half, bend = Math.PI * R, all = 2 * L + 2 * bend; d = ((d % all) + all) % all;
  if (d < L) return [R, ropeY(d), d, 0];
  if (d < L + bend) { const a = (d - L) / R; return [Math.cos(a) * R, ropeY(L), L + Math.sin(a) * R, -a]; }
  if (d < 2 * L + bend) { const s = 2 * L + bend - d; return [-R, ropeY(s), s, Math.PI]; }
  const a = (d - 2 * L - bend) / R; return [-Math.cos(a) * R, ropeY(0), -Math.sin(a) * R, Math.PI - a];
}

/** A line tower: four battered lattice legs, a head frame, two arms with their banks of sheaves, a ladder, a rail to work from. */
function lineTower(A, s, w) {
  const top = ropeY(s) - 0.55, g = Math.min(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => A.land(x * 1.7, s + z * 1.7))), R = LINE.half;
  A.at(0, 0, s, 0, () => {
    const H = top - g, foot = 1.75, head = 0.55;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      A.beam('ironGrey', [sx * foot, g - 0.3, sz * foot], [sx * head, top, sz * head], [0.13, 0.13]);
      A.chunk('footing', [1.0, 0.9, 1.0], [sx * foot, A.land(sx * foot, sz * foot) + 0.12, sz * foot], { round: 0.15, wear: 0.03, seed: 4 + sx + sz, solid: true });
      A.box('steelOut', [0.4, 0.05, 0.4], [sx * foot, A.land(sx * foot, sz * foot) + 0.56, sz * foot], { solid: false });
    }
    const n = Math.round(H / 2.1), at = (i, t) => { const [sx, sz] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4], r = mix(foot, head, t); return [sx * r, mix(g, top, t), sz * r]; };
    for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) {
      const t = q => 1 - Math.pow(1 - q / n, 0.86), a = t(k), b = t(k + 1);
      A.bar('ironGrey', at(i, a), at(i + 1, b), 0.03, 5); A.bar('ironGrey', at(i + 1, a), at(i, b), 0.03, 5); A.beam('ironGrey', at(i, b), at(i + 1, b), 0.06, { solid: false });
      const p = at(i, b); A.box('ironGrey', [0.3, 0.32, 0.3], p, { solid: false });
    }
    // The arms.
    for (const z of [-0.42, 0.42]) { A.joist('ironRed', [-R - 0.35, top + 0.02, z], [R + 0.35, top + 0.02, z], 0.26, 0.13); for (const q of [-1, 1]) A.bar('ironRed', [q * R, top - 0.1, z], [q * 0.4, top - 1.5, z], 0.045, 6); }
    for (const q of [-1, 1]) {
      // A bank of six small sheaves on rocking beams, the rope running over them.
      for (let i = 0; i < 6; i++) { const z = (i - 2.5) * 0.52, y = ropeY(s + z) - 0.2; A.within(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(q * R, y, z), () => { A.within(new THREE.Matrix4().makeRotationX(Math.PI / 2), () => { A.lathe('ironBlack', [[0.05, -0.05], [0.19, -0.05], [0.155, -0.012], [0.155, 0.012], [0.19, 0.05], [0.05, 0.05]], 18, [0, 0, 0], { solid: false }); A.cyl('steelOut', 0.035, 0.035, 0.2, 8, [0, 0, 0], { solid: false }); }); }); }
      for (const x of [-0.11, 0.11]) A.beam('ironRed', [q * R + x, ropeY(s - 1.4) - 0.24, -1.45], [q * R + x, ropeY(s + 1.4) - 0.24, 1.45], [0.03, 0.12], { solid: false });
      A.box('steelOut', [0.36, 0.2, 0.3], [q * R, top + 0.16, 0], { solid: false });
      A.box('steelOut', [0.4, 0.03, 2.4], [q * (R - 0.75), top + 0.18, 0], { solid: false }); A.rail('steelOut', [[q * (R - 0.95), top + 0.19, -1.2], [q * (R - 0.95), top + 0.19, 1.2]], { h: 0.95, step: 1.2, r: 0.016 });
      A.snow(q * R - 0.2, q * R + 0.2, -0.55, 0.55, top + 0.26, 0.09, { step: 0.2, seed: s + q });
      A.icicles([q * (R + 0.3), top - 0.1, -0.42], [q * 0.6, top - 0.1, -0.42], { len: 0.7, per: 4, seed: s + q * 3 });
    }
    A.ladder('steelOut', 0, g + 0.4, top + 0.9, head + 0.24 + 0.9, 0, { hoops: 2.4, off: 0.35 });
    A.drift(0, 0, 1.4, 4.4, 0.8, s, 26);
  });
}

/**
 * A station: a boarded landing at the height of the cars' floors, a roof on posts over it, the bullwheel lying in its frame. `s`: where its wheel
 * is, `dir`: +1 when the line leaves toward +s.
 */
function station(A, s, dir, { drive = false } = {}) {
  const g = A.land(0, s), y = ropeY(s), F = y - 3.05, W = 3.6, back = 5.4, front = 4.2, R = LINE.half, seed = drive ? 3 : 8, r = rng(seed * 37);
  A.at(0, 0, s, dir > 0 ? 0 : Math.PI, () => {
    const eave = y + 1.35, ridge = eave + 1.75, zs = [-back, -back / 3 - 0.3, 1.0, front];
    // Posts on footings, braced, from the ground to the eaves.
    for (const x of [-W, W]) for (const z of zs) {
      const f = A.land(x, z);
      A.box('logOut', [0.28, eave - f + 0.3, 0.28], [x, (eave + f - 0.3) / 2, z], { c: 0.02 });
      A.chunk('footing', [0.75, 0.6, 0.75], [x, f + 0.1, z], { round: 0.15, wear: 0.03, seed: Math.round(z * 3 + x), solid: false });
      A.beam('logOut', [x, eave - 1.15, z], [x * 0.72, eave - 0.06, z], [0.14, 0.14], { solid: false });
      for (const q of [-1, 1]) if (z + q > -back - 0.1 && z + q < front + 0.1) A.beam('logOut', [x, eave - 1.0, z], [x, eave - 0.1, z + q * 0.95], [0.12, 0.14], { solid: false });
    }
    for (const x of [-W, W]) { A.box('logOut', [0.24, 0.3, back + front + 0.8], [x, eave + 0.05, (front - back) / 2], { c: 0.02 }); A.box('logOut', [0.2, 0.3, back + front], [x, F - 0.25, (front - back) / 2], { c: 0.02 }); }
    for (let i = 0; i < 3; i++) for (const x of [-W, W]) { const a = zs[i], b = zs[i + 1], f = Math.max(A.land(x, a), A.land(x, b)); if (F - f > 1.4) { A.beam('logOut', [x + 0.14 * Math.sign(x), f + 0.2, a], [x + 0.14 * Math.sign(x), F - 0.4, b], [0.06, 0.2], { solid: false }); A.beam('logOut', [x + 0.14 * Math.sign(x), F - 0.4, a], [x + 0.14 * Math.sign(x), f + 0.2, b], [0.06, 0.2], { solid: false }); } }
    // The landing: joists and boards, open in the middle where the cars come round.
    for (const x of [-1, 1]) for (let z = -back + 0.1; z < front; z += 0.22) A.box('logOut', [W - R - 0.72 + 0.55, 0.06, 0.2], [x * (W + 0.24 - (W - R - 0.17) / 2), F - 0.03 + r() * 0.01, z], { solid: false });
    A.box('logOut', [2 * W, 0.08, back - R - 1.0], [0, F - 0.04, -back + (back - R - 1.0) / 2]);
    for (let z = -back + 0.3; z < front; z += 1.05) A.beam('logOut', [-W, F - 0.2, z], [W, F - 0.2, z], [0.12, 0.24], { solid: false });
    // The wheel in its frame, hung from two girders.
    for (const x of [-0.45, 0.45]) A.joist('ironRed', [x, y + 0.55, -back + 0.2], [x, y + 0.55, front - 0.3], 0.34, 0.16);
    for (const z of [-back + 0.4, -R - 0.9, front - 0.5]) A.joist('ironRed', [-W, y + 0.86, z], [W, y + 0.86, z], 0.28, 0.14);
    A.within(new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(0, y, 0), () => wheel(A, 'ironRed', R + 0.03, { rim: 0.16, spokes: 10, hub: 0.26, thick: 0.18 }));
    A.cyl('ironBlack', 0.09, 0.09, 1.5, 12, [0, y + 0.35, 0], { solid: false }); A.cyl('ironBlack', 0.24, 0.24, 0.22, 14, [0, y + 0.4, 0], { bevel: 0.03, solid: false });
    // Roof: purlins, corrugated sheets in their courses, snow, a ridge.
    const over = 0.75, half = W + over, zf = front + 0.7, zb = -back - 0.7, run = Math.hypot(half, ridge - eave), pitch = Math.atan2(ridge - eave, half);
    for (const q of [-1, 1]) {
      A.at(0, 0, 0, 0, () => {
        for (let k = 0; k < 4; k++) { const t = (k + 0.4) / 4; A.box('logOut', [0.1, 0.16, zf - zb], [q * half * (1 - t), mix(eave, ridge, t) + 0.1, (zf + zb) / 2], { rot: [0, 0, -q * pitch], solid: false }); }
        const sheets = Math.round((zf - zb) / 1.15), sw = (zf - zb) / sheets;
        for (let i = 0; i < sheets; i++) for (let c = 0; c < 2; c++) A.box(r() < 0.12 ? 'rustOut' : 'cladOut', [run / 2 + 0.12, 0.022, sw + 0.05], [q * half * (1 - (c + 0.5) / 2), mix(eave, ridge, (c + 0.5) / 2) + 0.2 + c * 0.025, zb + sw * (i + 0.5)], { rot: [(i % 2) * 0.006, 0, -q * pitch], solid: false });
      });
      A.skin('snow', 8, 18, (u, v) => { const rim = u === 0 || u === 1 || v === 0 || v === 1, d = Math.min(1, 5 * Math.min(u, 1 - u), 9 * Math.min(v, 1 - v)), x = q * half * (1.02 - u * 1.0), z = mix(zb - 0.05, zf + 0.05, v); return [x, mix(eave, ridge, u) + 0.21 + (rim ? 0 : 0.06 + 0.3 * Math.sqrt(d) * (0.4 + 0.8 * (0.5 + 0.5 * Math.sin(v * 9 + seed + q) * Math.cos(u * 4 + q)))), z]; }, { flip: q < 0 });
      A.icicles([q * (half + 0.02), eave + 0.12, zb], [q * (half + 0.02), eave + 0.12, zf], { len: 0.95, per: 3.6, seed: seed + q });
    }
    A.bar('ironGrey', [0, ridge + 0.24, zb], [0, ridge + 0.24, zf], 0.09, 8);
    for (const z of [...zs, -back - 0.6, front + 0.6]) { A.beam('logOut', [-W - 0.5, eave + 0.02, z], [0, ridge + 0.02, z], [0.12, 0.18], { solid: false }); A.beam('logOut', [W + 0.5, eave + 0.02, z], [0, ridge + 0.02, z], [0.12, 0.18], { solid: false }); A.beam('logOut', [-W, eave + 0.12, z], [W, eave + 0.12, z], [0.14, 0.18], { solid: false }); A.beam('logOut', [0, eave + 0.1, z], [0, ridge, z], [0.12, 0.12], { solid: false }); }
    // Weather boards on the back and part of each side, with a window; the gable over the way out is boarded to its point.
    for (let x = -W; x < W; x += 0.24) A.box('paintRedOut', [0.225, eave - F, 0.035], [x + 0.12, (eave + F) / 2, -back - 0.16 + (Math.round(x / 0.24) % 2) * 0.012], { solid: false });
    A.span('paintRedOut', -W, W, F, eave, -back - 0.15, -back - 0.12);
    for (const q of [-1, 1]) for (let z = -back; z < -1.2; z += 0.24) A.box('paintRedOut', [0.035, eave - F, 0.225], [q * (W + 0.17 + (Math.round(z / 0.24) % 2) * 0.012), (eave + F) / 2, z + 0.12], { solid: false });
    for (const z of [zb + 0.12, zf - 0.12]) for (let x = -W; x < W; x += 0.26) { const h = (ridge - eave) * (1 - Math.abs(x + 0.13) / half) - 0.02; if (h > 0.15) A.box('paintRedOut', [0.245, h, 0.035], [x + 0.13, eave + h / 2 + 0.1, z], { solid: false }); }
    A.window(-1.6, F + 1.75, -back - 0.18, Math.PI, 0.9, 1.1); A.window(1.6, F + 1.75, -back - 0.18, Math.PI, 0.9, 1.1);
    A.window(-W - 0.2, F + 1.75, -3.2, -Math.PI / 2, 0.9, 1.1); A.window(W + 0.2, F + 1.75, -3.2, Math.PI / 2, 0.9, 1.1);
    A.rail('steelOut', [[-W + 0.1, F, front - 0.1], [-W + 0.1, F, 1.2], [-W + 0.1, F, -1.1]], { toe: 'logOut' }); A.rail('steelOut', [[W - 0.1, F, front - 0.1], [W - 0.1, F, -1.1]], { toe: 'logOut' });
    // Up to the landing.
    const gz = A.land(-W - 0.85, front + (F - g) * 1.2);
    A.stair('logOut', [-W - 0.85, gz, -1.0 + (F - gz) * 1.15 + 1.2], [-W - 0.85, F, -0.6], 1.1, { snow: true });
    A.box('logOut', [1.5, 0.08, 1.2], [-W - 0.6, F - 0.04, -1.2]); for (const z of [-1.7, -0.7]) A.box('logOut', [0.18, F - A.land(-W - 1.2, z), 0.18], [-W - 1.2, (F + A.land(-W - 1.2, z)) / 2, z]);
    A.lamp(-W + 0.35, eave - 0.5, front - 0.3, { s: 1.5, intensity: 14, distance: 17 }); A.lamp(W - 0.35, eave - 0.5, -1.5, { s: 1.4, intensity: 12, distance: 15 });
    // Stores waiting.
    for (const [n, x, z, a] of [['crate', 2.75, -4.4, 0.1], ['box', 2.7, -3.3, 0.7], ['drum', -2.8, -4.6, 0], ['drumb', -2.1, -4.7, 1], ['gas', -2.9, -3.8, 2], ['case', 2.8, 2.6, 0.2], ['crate', 2.7, 1.5, 1.6]]) A.piece(n, [x, F, z], a);
    if (drive) {
      // The winding engine's house beside it: boards, a stack, the belt's guard, a coal bunker's worth of fuel drums.
      const hx = W + 2.6, h0 = A.land(hx, -2.6);
      A.at(hx, h0, -2.6, 0, () => {
        A.box('footing', [4.2, 0.5, 5.4], [0, 0.1, 0]); A.box('paintGreenOut', [3.9, 2.9, 5.0], [0, 1.8, 0]);
        for (let z = -2.5; z < 2.45; z += 0.25) for (const q of [-1, 1]) A.box('paintGreenOut', [0.03, 2.9, 0.05], [q * 1.965, 1.8, z + 0.12], { solid: false });
        for (let x = -1.95; x < 1.9; x += 0.25) for (const q of [-1, 1]) A.box('paintGreenOut', [0.05, 2.9, 0.03], [x + 0.12, 1.8, q * 2.515], { solid: false });
        for (const [x, z] of [[-1.95, -2.5], [1.95, -2.5], [1.95, 2.5], [-1.95, 2.5]]) A.box('trimWhite', [0.16, 2.95, 0.16], [x, 1.8, z], { c: 0.01, solid: false });
        for (const q of [-1, 1]) for (let i = 0; i < 5; i++) A.box('cladOut', [2.45, 0.022, 1.22], [q * 1.12, 3.68, -2.4 + i * 1.2], { rot: [0, 0, -q * 0.46], solid: false });
        for (const z of [-2.45, 2.45]) A.slab('paintGreenOut', [[-1.95, 0], [1.95, 0], [0, 0.95]], 0.1, [0, 3.2, z]);
        for (const q of [-1, 1]) { A.skin('snow', 6, 12, (u, v) => { const rim = u === 0 || u === 1 || v === 0 || v === 1, d = Math.min(1, 4 * Math.min(u, 1 - u), 7 * Math.min(v, 1 - v)); return [q * 2.25 * (1 - u), 3.16 + 1.09 * u + (rim ? 0 : 0.08 + 0.22 * Math.sqrt(d) * (0.7 + 0.3 * Math.sin(v * 7 + q))), mix(-3.05, 3.05, v)]; }, { flip: q < 0 }); A.icicles([q * 2.24, 3.12, -3], [q * 2.24, 3.12, 3], { len: 0.6, per: 4, seed: 70 + q }); }
        A.door(0.9, 0.36, 2.54, 0, 0.95, 2.0); A.window(-0.8, 1.95, 2.54, 0, 0.9, 1.1); A.window(1.98, 1.95, 0, Math.PI / 2, 1.2, 1.1, { nx: 3 }); A.window(1.98, 1.95, -1.7, Math.PI / 2, 0.8, 1.1);
        A.box('logOut', [1.5, 0.3, 0.9], [0.9, 0.2, 3.0], { c: 0.02 });
        A.cyl('rustOut', 0.2, 0.22, 3.4, 16, [-1.0, 5.1, -1.5]); A.cyl('rustOut', 0.05, 0.34, 0.24, 16, [-1.0, 7.05, -1.5], { solid: false }); for (let i = 0; i < 3; i++) A.bar('rustOut', [-1.0 + Math.cos(i * 2.1) * 0.2, 6.75, -1.5 + Math.sin(i * 2.1) * 0.2], [-1.0 + Math.cos(i * 2.1) * 0.24, 7.0, -1.5 + Math.sin(i * 2.1) * 0.24], 0.014, 4);
        for (const [x, z] of [[1.8, -2.4], [-1.8, 2.4], [1.8, 2.4]]) A.bar('steelOut', [-1.0, 6.2, -1.5], [x, 3.4, z], 0.01, 4);
        A.lamp(0.2, 2.55, 2.75, { s: 1.3, intensity: 12 });
        for (let i = 0; i < 6; i++) A.piece(i % 2 ? 'drum' : 'drumb', [2.75 + (i % 2) * 0.68, A.land(2.75, -2 + i * 0.6), -2.1 + Math.floor(i / 2) * 0.72], i);
        A.bank([-1.9, 0, -2.75], [1.9, 0, -2.75], 1.8, 0.9, -1, 3);
      });
      // Its shaft and belt guard, up to the wheel.
      A.box('ironBlack', [0.34, y - h0 - 1.2, 0.8], [W + 0.45, (y + h0 + 1.2) / 2 + 0.2, -2.6], { c: 0.03 }); A.beam('ironBlack', [W + 0.45, y + 0.75, -2.6], [0.3, y + 0.75, -0.1], [0.2, 0.2], { solid: false });
    } else {
      // The return wheel is held back by a box of stones on a rope: the counterweight, hung in its own frame behind.
      const cz = -back - 1.7, cg = A.land(0, cz), ch = y + 1.0;
      for (const x of [-1.05, 1.05]) for (const z of [cz - 0.85, cz + 0.85]) A.box('logOut', [0.22, ch - cg + 0.3, 0.22], [x, (ch + cg - 0.3) / 2, z], { c: 0.02 });
      for (const z of [cz - 0.85, cz + 0.85]) { A.box('logOut', [2.5, 0.22, 0.2], [0, ch, z], { c: 0.02, solid: false }); for (let q = 0; q < 2; q++) A.beam('logOut', [q ? 1 : -1, cg + 0.4 + q * 0, z + 0.12], [q ? -1 : 1, ch - 1.0, z + 0.12], [0.05, 0.16], { solid: false }); }
      A.box('ironRed', [1.55, 1.5, 1.2], [0, cg + 2.3, cz], { c: 0.03 }); for (const q of [-0.5, 0.5]) A.box('steelOut', [0.1, 1.56, 1.26], [q, cg + 2.3, cz], { solid: false });
      for (let i = 0; i < 9; i++) A.chunk('boulder', [0.45, 0.35, 0.4], [-0.5 + (i % 3) * 0.5, cg + 3.15, cz - 0.35 + Math.floor(i / 3) * 0.35], { seed: 60 + i, rot: [i, i * 2, 0], round: 0.8, wear: 0.08, cell: 0.25 });
      A.bar('steelOut', [0, cg + 3.0, cz], [0, ch - 0.05, cz], 0.022, 5); A.within([0, ch - 0.05, cz + 0.2], () => wheel(A, 'ironBlack', 0.34, { rim: 0.06, spokes: 5, hub: 0.07, thick: 0.08 }), [0, Math.PI / 2, 0]); A.bar('steelOut', [0, ch + 0.28, cz + 0.25], [0, y + 0.3, -R], 0.022, 5);
    }
    A.bank([-W - 0.1, 0, -back - 0.2], [W + 0.1, 0, -back - 0.2], 2.4, 1.0, -1, seed); A.bank([W + 0.15, 0, -back], [W + 0.15, 0, front], 2.0, 0.7, -1, seed + 4);
  });
}

/** A car of the line, hanging from the rope at its frame's origin. `kind`: a closed cabin or a stores cradle. */
function car(A, kind) {
  // The grip on the rope, the hanger bent outward to pass the sheaves, a damper.
  A.box('gearDark', [0.16, 0.2, 0.5], [0.02, 0.06, 0], { c: 0.02 });
  for (const z of [-0.18, 0.18]) A.cyl('gearSteel', 0.07, 0.07, 0.08, 12, [0.02, 0.13, z], { rot: [0, 0, Math.PI / 2] });
  A.tube('gearDark', [[0.06, 0.06, 0], [0.36, 0.0, 0], [0.42, -0.35, 0], [0.3, -0.75, 0], [0, -0.95, 0]], 0.042, 8, 20);
  const T = -1.02, B = -3.0;
  if (kind === 'cabin') {
    const hw = 0.72, hl = 1.02;
    A.box('gearRed', [2 * hw, 0.66, 2 * hl], [0, B + 0.38, 0], { c: 0.06 }); A.box('gearRed', [2 * hw + 0.05, 0.13, 2 * hl + 0.05], [0, T - 0.09, 0], { c: 0.04 }); A.box('gearWhite', [2 * hw - 0.1, 0.09, 2 * hl - 0.1], [0, T + 0.0, 0], { c: 0.03 });
    A.box('gearWhite', [2 * hw + 0.02, 0.09, 2 * hl + 0.02], [0, B + 0.74, 0], { c: 0.01 });
    for (const x of [-1, 1]) for (const z of [-1, -0.33, 0.33, 1]) A.box('gearRed', [0.07, T - B - 0.75, 0.07], [x * (hw - 0.035), (T + B + 0.62) / 2, z * (hl - 0.035)]);
    for (const z of [-1, 1]) A.box('gearRed', [0.06, T - B - 0.75, 0.06], [0, (T + B + 0.62) / 2, z * (hl - 0.03)]);
    A.box('glassDark', [2 * hw - 0.06, T - B - 0.85, 2 * hl - 0.06], [0, (T + B + 0.62) / 2, 0]);
    A.box('gearDark', [1.0, 0.06, 1.5], [0, B, 0]); for (const x of [-0.55, 0.55]) A.box('gearDark', [0.07, 0.07, 2.2], [x, B - 0.05, 0]);
    for (const x of [-1, 1]) { A.bar('gearSteel', [x * (hw + 0.05), B + 0.95, -0.3], [x * (hw + 0.05), B + 0.95, 0.3], 0.016, 6); A.box('gearSteel', [0.03, 0.12, 0.06], [x * (hw + 0.03), B + 0.6, 0.22]); }
    A.box('gearSteel', [0.5, 0.12, 0.5], [0, T + 0.08, 0], { c: 0.03 });
  } else {
    // A cradle: two hoops, a boarded floor with raves, a load of drums and a crate roped down.
    for (const z of [-0.8, 0.8]) A.tube('gearSteel', [[0, T + 0.06, z * 0.35], [-0.5, T - 0.05, z * 0.8], [-0.7, T - 0.6, z], [-0.7, B + 0.15, z], [0, B, z], [0.7, B + 0.15, z], [0.7, T - 0.6, z], [0.5, T - 0.05, z * 0.8], [0, T + 0.06, z * 0.35]], 0.032, 7, 48);
    for (const x of [-0.7, 0.7]) for (const y of [B + 0.2, B + 0.62]) A.bar('gearSteel', [x, y, -0.95], [x, y, 0.95], 0.026, 6);
    for (let i = 0; i < 6; i++) A.box('gearDark', [0.21, 0.05, 2.0], [-0.56 + i * 0.225, B + 0.1, 0]);
    for (const [x, z] of [[-0.31, -0.6], [0.31, -0.6], [-0.31, 0.03], [0.31, 0.03]]) { A.cyl('gearRed', 0.28, 0.28, 0.84, 18, [x, B + 0.55, z], { bevel: 0.02 }); for (const y of [0.3, 0.8]) A.ring('gearRed', x, B + y - 0.02, z, 0.285, 0.016, { n: 18 }); }
    A.box('gearWhite', [1.05, 0.62, 0.5], [0, B + 0.44, 0.66], { c: 0.02 }); A.box('gearDark', [1.08, 0.05, 0.53], [0, B + 0.62, 0.66]); A.box('gearDark', [1.08, 0.05, 0.53], [0, B + 0.28, 0.66]);
  }
}

export function buildRopeway(w) {
  const A = new Works(w, 'lanternfall-ropeway', { cell: 44 }), yaw = LINE.yaw;
  A.at(P0[0], 0, P0[1], yaw, () => {
    station(A, 0, 1, { drive: true }); station(A, L, -1);
    for (const s of LINE.towers) lineTower(A, s);
    // The rope, both ways, in short lengths; and a thin telephone wire under it, tower to tower.
    for (const x of [-LINE.half, LINE.half]) { const pts = []; for (let i = 0; i <= 90; i++) { const s = L * i / 90; pts.push([x, ropeY(s), s]); } A.run('ironBlack', pts, 0.03, 5); }
    const pts = []; for (let i = 0; i <= 60; i++) { const s = 2 + (L - 4) * i / 60; pts.push([0, ropeY(s) - 0.95 - 0.5 * Math.sin(Math.PI * Math.min(1, i / 60)), s]); } A.run('ironBlack', pts, 0.012, 4);
  });
  // The cars: two sorts, each drawn once for all of its kind.
  const N = 8, kinds = ['cabin', 'stores'], group = new THREE.Group(), all = 2 * L + 2 * Math.PI * LINE.half, frame = new THREE.Matrix4().makeRotationY(yaw).setPosition(P0[0], 0, P0[1]);
  group.name = 'lanternfall-ropeway-cars';
  Object.assign(group.userData, { noMerge: true, mover: true, phys: 'ambient', noWeather: true });
  const sets = kinds.map((k, i) => {
    const C = new Works(w, `lanternfall-ropeway-${k}`, { cell: 1000, sink: false }); car(C, k);
    const src = C.mover(), mine = Array.from({ length: N }, (_, q) => q).filter(q => q % 2 === i);
    return { mine, meshes: src.children.map(m => { const o = new THREE.InstancedMesh(m.geometry, m.material, mine.length); o.name = m.name; o.frustumCulled = false; o.receiveShadow = false; Object.assign(o.userData, { phys: 'ambient', noBake: true, noMerge: true, mover: true, noWeather: true }); group.add(o); return o; }) };
  });
  const m = new THREE.Matrix4(), q = new THREE.Matrix4();
  const update = t => {
    for (const { mine, meshes } of sets) {
      mine.forEach((n, i) => {
        const d = t * LINE.speed + n / N * all, [x, y, s, a] = along(d), sway = Math.sin(t * 0.9 + n * 2.1) * 0.022;
        m.makeRotationY(a).setPosition(x, y, s).multiply(q.makeRotationZ(sway)).premultiply(frame);
        for (const o of meshes) o.setMatrixAt(i, m);
      });
      for (const o of meshes) o.instanceMatrix.needsUpdate = true;
    }
  };
  update(0);
  return { groups: [A.done(), group], update };
}
