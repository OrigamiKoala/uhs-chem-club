/**
 * lanternfall/works/summit.js — the station on the nunatak: a stair zigzagging up the crag on timber bents, a hut on a stage below the peak, the
 * lattice tower over it rebuilt with chords, platforms and a beacon; and the small things about the glacier: a rope bridge over the crevasse
 * ramp, flag lines along the crossing, a hood over each cave's door, the windsock by the pad.
 */

import * as THREE from 'three';
import { NUNATAK } from '../glacier-plan.js';
import { Works, TAU, mix, mix3, rng, fbm2 } from './kit.js';
import { flagLine } from './camp.js';
import { ROOMS } from '../glacier-plan.js';
import { frameOf } from '../stations.js';

const land = (w, x, z) => w.plan.landHeight(x, z);

/** A timber stair over rough ground: landings at the points of `route`, flights between them, posts down to the rock. */
function crag(A, route, width = 1.2) {
  const w = A.w, L = 1.7, P = route.map(([x, z, y]) => [x, y ?? land(w, x, z) + 0.9, z]);
  // Lift any landing whose flight would run into the rock.
  for (let k = 0; k < 3; k++) for (let i = 1; i < P.length; i++) { let up = 0; for (let t = 0.1; t < 1; t += 0.1) { const p = mix3(P[i - 1], P[i], t); up = Math.max(up, land(w, p[0], p[2]) + 0.25 - p[1]); } if (up > 0 && route[i][2] === undefined) P[i][1] += up; if (up > 0 && i > 1) P[i - 1][1] += up * 0.5; }
  const post = (x, y, z) => { const g = land(w, x, z) - 0.25; if (y - g > 0.25) A.rod('logOut', [x, g, z], [x, y, z], 0.08, 7); };
  P.forEach((p, i) => {
    const n = P[Math.min(P.length - 1, i + 1)], q = P[Math.max(0, i - 1)], yaw = Math.atan2(n[0] - q[0], n[2] - q[2]);
    A.at(p[0], p[1], p[2], yaw, () => { for (let k = 0; k < 9; k++) A.box('logOut', [L, 0.045, L / 9 - 0.015], [0, 0, -L / 2 + (k + 0.5) * L / 9], { solid: false }); for (const s of [-1, 1]) A.beam('logOut', [s * L * 0.42, -0.1, -L / 2], [s * L * 0.42, -0.1, L / 2], [0.1, 0.16]); A.snow(-L / 2 + 0.05, L / 2 - 0.05, -L / 2 + 0.05, L / 2 - 0.05, 0.02, 0.13, { step: 0.25, seed: i }); });
    const c = Math.cos(yaw) * L * 0.42, s = Math.sin(yaw) * L * 0.42; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) post(p[0] + a * c + b * s, p[1] - 0.05, p[2] - a * s + b * c);
    if (!i) return;
    const a = P[i - 1], d = Math.hypot(p[0] - a[0], p[2] - a[2]), ux = (p[0] - a[0]) / d, uz = (p[2] - a[2]) / d, o = L * 0.46, f = [a[0] + ux * o, a[1], a[2] + uz * o], h = [p[0] - ux * o, p[1], p[2] - uz * o];
    A.stair('logOut', f, h, width, { rise: 0.22, snow: true });
    const m = Math.max(1, Math.round(d / 2.6)); for (let k = 1; k < m; k++) { const t = k / m, e = mix3(f, h, t), nx = uz * width / 2, nz = -ux * width / 2; for (const s of [-1, 1]) { post(e[0] + nx * s, e[1] - 0.1, e[2] + nz * s); } const g = Math.min(land(w, e[0] + nx, e[2] + nz), land(w, e[0] - nx, e[2] - nz)); if (e[1] - g > 1.6) for (const s of [-1, 1]) A.beam('logOut', [e[0] + nx * s, e[1] - 0.25, e[2] + nz * s], [e[0] - nx * s, g + 0.3, e[2] - nz * s], [0.05, 0.12], { solid: false }); }
  });
  return P;
}

function hut(A, x, z, y, yaw) {
  const w = A.w, W = 2.5, D = 2.0, H = 2.5, r = rng(808);
  A.at(x, y, z, yaw, () => {
    // The stage: joists and boards on raking struts let into the rock.
    const X = 4.1, Z = 3.3; for (let i = 0; i < 27; i++) A.box('logOut', [2 * X, 0.06, 2 * Z / 27 - 0.012], [0, -0.03, -Z + (i + 0.5) * 2 * Z / 27], { solid: false }); A.box('logOut', [2 * X, 0.05, 2 * Z], [0, -0.09, 0]); for (const s of [-1, -0.33, 0.33, 1]) A.beam('logOut', [s * (X - 0.15), -0.24, -Z - 0.2], [s * (X - 0.15), -0.24, Z + 0.2], [0.18, 0.26]);
    for (const sx of [-1, -0.33, 0.33, 1]) for (const sz of [-1, 0, 1]) { const px = sx * (X - 0.15), pz = sz * (Z - 0.15), g = A.land(px, pz) - 0.35; if (g < -0.6) { A.rod('logOut', [px, g, pz], [px, -0.3, pz], 0.11, 8); if (g < -1.8 && sx < 1) { const q = (sx + 0.66) * (X - 0.15); A.beam('logOut', [px, g + 0.4, pz], [Math.min(X - 0.15, q), -0.4, pz], [0.07, 0.15], { solid: false }); } } }
    A.rail('ironGrey', [[-X + 0.1, 0, -Z + 0.1], [X - 0.1, 0, -Z + 0.1], [X - 0.1, 0, Z - 0.1], [-X + 0.1, 0, Z - 0.1]], { h: 1.05, step: 1.3 });
    // The hut: red boards on a frame, a curved roof roped down against the wind, a glazed cupola for the observer.
    A.box('paintRedOut', [2 * W, H, 2 * D], [0.4, H / 2, -0.4]); for (let i = 0; i < 27; i++) for (const s of [-1, 1]) A.box('paintRedOut', [0.05, H, 0.03], [0.4 - W + (i + 0.5) * 2 * W / 27 + 0.09, H / 2, -0.4 + s * (D + 0.015)], { solid: false }); for (let i = 0; i < 21; i++) for (const s of [-1, 1]) A.box('paintRedOut', [0.03, H, 0.05], [0.4 + s * (W + 0.015), H / 2, -0.4 - D + (i + 0.5) * 2 * D / 21], { solid: false });
    for (const a of [-1, 1]) for (const b of [-1, 1]) A.box('trimWhite', [0.14, H, 0.14], [0.4 + a * W, H / 2, -0.4 + b * D], { solid: false });
    const roof = (u, k = 0) => { const a = (u * 2 - 1); return [0.4 + a * (W + 0.45), H + 0.95 * (1 - a * a) - 0.12 + k]; }; A.skin('ironGrey', 18, 6, (u, v) => [...roof(u), mix(-0.4 - D - 0.4, -0.4 + D + 0.4, v)], { flip: true, solid: false }); A.skin('ironGrey', 18, 1, (u, v) => [...roof(u, -0.09), mix(-0.4 - D - 0.4, -0.4 + D + 0.4, v)], {}); for (const s of [-1, 1]) { A.skin('paintRedOut', 18, 1, (u, v) => { const p = roof(u, -0.05); return [Math.max(0.4 - W, Math.min(0.4 + W, p[0])), mix(H, Math.max(H, p[1]), v), -0.4 + s * D]; }, { flip: s > 0 }); A.run('trimWhite', Array.from({ length: 13 }, (_, i) => [...roof(i / 12, -0.05), -0.4 + s * (D + 0.42)]), 0.06, 5); }
    A.skin('snow', 14, 12, (u, v) => { const rim = u === 0 || u === 1 || v === 0 || v === 1, p = roof(mix(0.06, 0.94, u)); return [p[0], p[1] + (rim ? 0.01 : 0.06 + 0.26 * fbm2(u * 4, v * 5, 505, 2) * Math.sqrt(Math.min(1, 6 * Math.min(u, 1 - u, v, 1 - v)))), mix(-0.4 - D - 0.3, -0.4 + D + 0.3, v)]; }, { flip: true });
    for (const q of [-1.6, 0.8]) { const p = Array.from({ length: 11 }, (_, i) => [roof(i / 10, 0.2)[0], roof(i / 10, 0.2)[1], q]); A.run('steelOut', [[0.4 - W - 0.9, 0, q], ...p, [0.4 + W + 0.9, 0, q]], 0.012, 4); }
    A.at(-0.7, H + 0.75, -0.5, 0.39, () => { A.cyl('trimWhite', 0.72, 0.76, 0.4, 8, [0, 0, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; A.box('trimWhite', [0.07, 0.75, 0.07], [Math.sin(a) * 0.68, 0.57, Math.cos(a) * 0.68], { rot: [0, a, 0], solid: false }); A.box('glassDark', [0.46, 0.7, 0.02], [Math.sin(a + TAU / 16) * 0.61, 0.57, Math.cos(a + TAU / 16) * 0.61], { rot: [0, a + TAU / 16, 0], solid: false }); } A.lathe('verdigris', [[0.86, 0.92], [0.84, 0.98], [0.5, 1.3], [0.16, 1.48], [0.05, 1.54], [0.04, 1.9], [0.001, 1.95]], 8, [0, 0, 0]); });
    A.door(-0.6, 0.02, -0.4 + D + 0.03, 0, 0.9, 1.95); A.window(1.5, 1.45, -0.4 + D + 0.03, 0, 1.1, 0.95, { nx: 3 }); A.window(0.4 + W + 0.03, 1.45, -0.4, Math.PI / 2, 1.5, 0.95, { nx: 4 }); A.window(0.4 - W - 0.03, 1.45, -0.4, -Math.PI / 2, 1.0, 0.95); A.lamp(0.25, 2.15, -0.4 + D + 0.34, { s: 1.6, intensity: 14, distance: 18 });
    A.cyl('steelOut', 0.1, 0.1, 2.2, 12, [2.1, H + 1.2, -1.4]); A.cyl('steelOut', 0.03, 0.2, 0.2, 12, [2.1, H + 2.4, -1.4], { solid: false }); for (let i = 0; i < 3; i++) A.stay('steelOut', [2.1 + Math.cos(i * 2.1) * 1.0, H + 0.4, -1.4 + Math.sin(i * 2.1) * 0.9], [2.1, H + 1.9, -1.4], 0.007);
    A.piece('drumb', [-3.3, 0, -2.3], 0.4); A.piece('crate', [-3.3, 0, -1.3], 0.2); A.piece('gas', [-2.6, 0, -2.4], 0.1); A.snow(-3.9, -2.4, -3.0, -0.6, 0.0, 0.3, { seed: 3 }); A.icicles([-X, -0.4, Z + 0.2], [X, -0.4, Z + 0.2], { len: 1.6, per: 4, seed: 60 }); A.icicles([X + 0.02, -0.4, -Z], [X + 0.02, -0.4, Z], { len: 1.4, per: 4, seed: 61 });
    // A telescope for the horizon on the rail, and a heliograph.
    A.at(2.9, 0, 2.4, 0.7, () => { for (let i = 0; i < 3; i++) A.bar('logOut', [Math.cos(i * 2.1) * 0.42, 0, Math.sin(i * 2.1) * 0.42], [0, 1.25, 0], 0.022, 5); A.within([0, 1.32, 0], () => { A.lathe('brassOut', [[0.03, -0.45], [0.035, -0.2], [0.045, -0.19], [0.05, 0.4], [0.06, 0.41], [0.06, 0.55]], 16, [0, 0, 0]); }, [1.35, 0, 0]); });
  });
}

/** The tower's new iron on the old one's lines (`ground.js` buildTower): chords, gussets, two platforms, a caged ladder, dishes, a beacon. */
function towerIron(A) {
  const w = A.w, tx = NUNATAK.x + 2, tz = NUNATAK.z + 1, gy = land(w, tx, tz) - 0.3, H = 16, half = t => 2.0 - 1.5 * t;
  for (let i = 0; i < 6; i++) { const t0 = i / 6, t1 = (i + 1) / 6; A.lattice(i % 2 ? 'ironWhite' : 'ironRed', [tx, gy + H * t0, tz], [tx, gy + H * t1, tz], half(t0) * 2, half(t1) * 2, { n: 1, chord: 0.2, brace: 0.035, cross: true, seg: 5 }); for (const a of [-1, 1]) for (const b of [-1, 1]) { const q = half(t1), y = gy + H * t1; A.box('ironGrey', [0.34, 0.34, 0.03], [tx + a * (q - 0.12), y, tz + b * (q + 0.1)], { solid: false }); A.box('ironGrey', [0.03, 0.34, 0.34], [tx + a * (q + 0.1), y, tz + b * (q - 0.12)], { solid: false }); } }
  for (const [t, o] of [[0.5, 0.5], [1, 0.9]]) { const q = half(t) + o, y = gy + H * t + 0.12; A.box('ironGrey', [2 * q, 0.08, 2 * q], [tx, y, tz]); A.rail('ironGrey', [[tx - q, y, tz - q], [tx + q, y, tz - q], [tx + q, y, tz + q], [tx - q, y, tz + q]], { h: 1.05, step: 1, close: true }); A.snow(tx - q + 0.1, tx + q - 0.1, tz - q + 0.1, tz + q - 0.1, y + 0.04, 0.2, { step: 0.3 }); A.icicles([tx - q, y - 0.04, tz + q], [tx + q, y - 0.04, tz + q], { len: 1.4, per: 6, seed: t * 9 }); A.icicles([tx + q, y - 0.04, tz - q], [tx + q, y - 0.04, tz + q], { len: 1.4, per: 6, seed: t * 9 + 1 }); }
  A.ladder('ironGrey', tx + 0.75, gy + H / 2 + 0.2, gy + H + 1.2, tz + 1.45, 0, { hoops: 2.4, off: 0.3 });
  // The beacon on the head of it: a small lantern of glass, two dishes looking down the glacier, a rack of dipoles.
  const y = gy + H + 0.2; A.at(tx, y, tz, 0, () => { A.cyl('ironRed', 0.55, 0.9, 2.0, 16, [0, 0.9, 0], { bevel: 0.03 }); A.cyl('paneOut', 0.42, 0.42, 0.75, 14, [0, 2.3, 0], { solid: false }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; A.bar('ironBlack', [Math.cos(a) * 0.45, 1.9, Math.sin(a) * 0.45], [Math.cos(a) * 0.45, 2.7, Math.sin(a) * 0.45], 0.02, 5); } A.lathe('ironRed', [[0.62, 2.68], [0.6, 2.74], [0.3, 2.98], [0.08, 3.06], [0.001, 3.08]], 18, [0, 0, 0]); A.cyl('lantern', 0.13, 0.16, 0.34, 10, [0, 2.25, 0], { solid: false }); });
  for (const [a, hgt] of [[0.7, 0.62], [2.3, 0.72]]) { const t = hgt, q = half(t) + 0.35, yy = gy + H * t; A.within(new THREE.Matrix4().makeRotationY(a).setPosition(tx, yy, tz), () => A.within([0, 0, q + 0.5], () => { A.lathe('dishWhite', [[0.001, 0], [0.4, 0.06], [0.75, 0.2], [1.0, 0.36], [1.02, 0.36], [1.0, 0.33], [0.75, 0.16], [0.4, 0.02], [0.001, -0.05]], 32, [0, 0, 0], { solid: false }); for (let i = 0; i < 3; i++) A.bar('ironGrey', [Math.cos(i * 2.1) * 0.95, 0.33, Math.sin(i * 2.1) * 0.95], [0, 0.95, 0], 0.014, 4); A.cyl('ironRed', 0.09, 0.07, 0.2, 10, [0, 0.95, 0], { solid: false }); A.bar('ironGrey', [0, 0, 0], [0, -0.9, 0], 0.07, 8); }, [Math.PI / 2, 0, 0])); }
}

/** A rope bridge from bank to bank over the crevasse ramp. */
function ropeBridge(A, a, b) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), sag = 0.75, n = Math.round(L / 0.27), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), nx = Math.cos(yaw), nz = -Math.sin(yaw), r = rng(272);
  const P = (t, s, y) => { const p = mix3(a, b, t); return [p[0] + nx * s, p[1] + y - 4 * sag * t * (1 - t) * (y > 0.5 ? 1.12 : 1), p[2] + nz * s]; };
  for (const s of [-0.55, 0.55]) { for (const y of [-0.05, 1.05]) A.run('rope', Array.from({ length: 25 }, (_, i) => P(i / 24, s * (y > 0.5 ? 1.25 : 1), y)), y > 0.5 ? 0.024 : 0.032, 6); for (let i = 1; i < 26; i++) { const t = i / 26; A.bar('rope', P(t, s, -0.04), P(t + (i % 2 ? 0.018 : -0.018), s * 1.25, 1.05), 0.009, 4); } }
  for (let i = 1; i < n; i++) { if (i === 19 || i === 43) continue; const p = P(i / n, 0, 0); A.box('logOut', [1.22 + r() * 0.12, 0.04, 0.2], p, { rot: [(r() - 0.5) * 0.08, yaw + (r() - 0.5) * 0.05, (r() - 0.5) * 0.05], solid: i % 6 === 0 }); if (r() < 0.6) A.box('snow', [0.9 + r() * 0.2, 0.05, 0.15], [p[0], p[1] + 0.035, p[2]], { rot: [0, yaw, 0], c: 0.02, solid: false }); }
  for (const [p, d] of [[a, -1], [b, 1]]) A.at(p[0], p[1], p[2], yaw, () => { for (const s of [-1, 1]) { const g = A.land(s * 0.78, 0) - 0.4; A.rod('logOut', [s * 0.78, g, 0], [s * 0.74, 2.0, 0], 0.11, 9); A.ring('rope', s * 0.74, 1.05, 0, 0.13, 0.025, { n: 12 }); const e = A.land(s * 1.1, d * 2.6); A.stay('rope', [s * 1.1, e, d * 2.6], [s * 0.74, 1.7, 0], 0.02); A.rod('logOut', [s * 1.1 - s * 0.05, e - 0.25, d * 2.7], [s * 1.1, e + 0.35, d * 2.5], 0.05, 6); } A.beam('logOut', [-1.0, 1.95, 0], [1.0, 1.95, 0], [0.14, 0.14]); A.box('logOut', [1.7, 0.1, 1.5], [0, -0.03, d * 0.75], { solid: false }); A.icicles([-0.9, 1.88, 0], [0.9, 1.88, 0], { len: 0.45, per: 7, seed: 5 + d }); A.snow(-0.95, 0.95, -0.07, 0.07, 2.02, 0.12, { step: 0.12 }); A.lamp(0, 1.68, 0, { s: 1.2, intensity: 9, distance: 13 }); });
}

/** A hood over a cave's door: boards on iron brackets, snow, icicles along its lip, a lamp under it. `at` is the middle of the sill, `yaw` outward. */
function hood(A, at, yaw, seed) {
  A.at(at[0], at[1], at[2], yaw, () => {
    const W = 2.75, out = 1.65, y0 = 4.5, y1 = 3.92;
    for (const s of [-1, 0, 1]) { const x = s * (W - 0.25); A.beam('logOut', [x, y0 - 0.12, -0.5], [x, y1 - 0.1, out - 0.1], [0.13, 0.17]); if (s) A.tube('ironBlack', [[x, 2.75, -0.05], [x, 3.0, 0.14], [x, 3.5, 0.55], [x, 3.9, 1.05]], 0.034, 6, 14, { solid: true }); }
    A.beam('logOut', [-W - 0.1, y1 - 0.03, out], [W + 0.1, y1 - 0.03, out], [0.14, 0.18]);
    const n = 19; for (let i = 0; i < n; i++) { const x = -W - 0.15 + (i + 0.5) * (2 * W + 0.3) / n; A.beam('logOut', [x, y0 + 0.02, -0.55], [x, y1 + 0.08, out + 0.24], [(2 * W + 0.3) / n - 0.01, 0.04], { solid: i === 9 }); }
    A.skin('snow', 22, 9, (u, v) => { const rim = u === 0 || u === 1 || v === 0 || v === 1, d = Math.min(1, 7 * Math.min(u, 1 - u), 5 * v, 6 * (1 - v)); return [mix(-W - 0.12, W + 0.12, u), mix(y1 + 0.1, y0 + 0.05, v) + (rim ? 0 : 0.12 + 0.36 * Math.sqrt(d) * (0.5 + 0.7 * fbm2(u * 6 + seed, v * 2, 606, 2))), mix(out + 0.24, -0.5, v)]; }, { flip: false });
    A.icicles([-W, y1 - 0.06, out + 0.12], [W, y1 - 0.06, out + 0.12], { len: 1.0, per: 6, seed: seed * 13 });
    A.lamp(0, 3.42, 0.95, { s: 1.5, intensity: 11, distance: 15 }); A.bar('steelOut', [0, 3.6, 0.95], [0, 4.1, 0.95], 0.01, 4);
  });
}

/** Where each cave's door stands in the open: the middle of its sill and the way it looks. */
function doors(w) {
  return ROOMS.filter(r => ['room-1', 'room-2', 'room-3', 'room-5', 'room-7', 'room-9', 'room-11', 'room-12'].includes(r.id)).map((r, i) => {
    const F = frameOf(r), d = F.door, c = (d.lo + d.hi) / 2, [lx, lz, ly] = d.side === 'front' ? [c, F.z1 + d.depth, 0] : d.side === 'left' ? [F.x0 - d.depth, c, -Math.PI / 2] : [F.x1 + d.depth, c, Math.PI / 2], [x, z] = F.toWorld(lx, lz);
    // The headwall leans and is rough: the hood hangs from where its face really is over the door.
    const yaw = F.rot + ly, u = [Math.sin(yaw), Math.cos(yaw)], shell = w.siteMarkers.get(r.questId).shell, face = [];
    shell.updateWorldMatrix(true, true);
    for (const s of [-2.6, -1.5, 0, 1.5, 2.6]) for (const y of [3.9, 4.4]) {
      const hit = new THREE.Raycaster(new THREE.Vector3(x + u[0] * 6 + u[1] * s, F.floor + y, z + u[1] * 6 - u[0] * s), new THREE.Vector3(-u[0], 0, -u[1]), 0, 7).intersectObject(shell, true)[0];
      if (hit) face.push(6 - hit.distance);
    }
    const o = face.length ? Math.max(0, face.sort((a, b) => a - b)[Math.floor(face.length * 0.7)]) : 0;
    return { at: [x + u[0] * o, F.floor, z + u[1] * o], yaw, seed: i + 1 };
  });
}

export function buildSummit(w) {
  const frames = doors(w);
  const S = new Works(w, 'lanternfall-summit-stair', { cell: 1000 }), T = new Works(w, 'lanternfall-summit-tower', { cell: 1000 }), B = new Works(w, 'lanternfall-rope-bridge', { cell: 1000 }), D = new Works(w, 'lanternfall-flags', { cell: 1000 }), H = new Works(w, 'lanternfall-cave-doors', { cell: 46, sink: false });
  const deck = 31.4, hx = -78.4, hz = -36.4;
  crag(S, [[-64.2, -47.4, land(w, -64.2, -47.4) + 0.22], [-68.2, -48.2], [-72.4, -47.0], [-76.2, -45.2], [-78.6, -42.0, deck - 0.02]]); hut(S, hx, hz, deck, 0.0);
  towerIron(T);
  const yb = z => Math.max(land(w, -25.4, z), land(w, -5.4, z)) + 0.25; ropeBridge(B, [-25.4, yb(-41), -41], [-5.4, yb(-41), -41]);
  for (const f of frames) hood(H, f.at, f.yaw, f.seed);
  flagLine(D, Array.from({ length: 12 }, (_, i) => [-60 + i * 9.4, -75.4 + 0.7 * Math.sin(i * 2.2)]).filter(p => Math.abs(p[0]) > 8), { rope: false, seed: 3 });
  // The windsock on its mast by the yard's south edge.
  const x = 43.6, z = 73.6, g = land(w, x, z); D.rod('ironWhite', [x, g - 0.2, z], [x, g + 7.2, z], 0.07, 10, { r2: 0.045 }); for (let i = 0; i < 3; i++) D.stay('steelOut', [x + Math.cos(i * 2.1 + 0.4) * 2.2, g, z + Math.sin(i * 2.1 + 0.4) * 2.2], [x, g + 5.2, z], 0.009); D.within([x, g + 7.0, z], () => { D.within([0, 0, 0], () => { D.ring('ironGrey', 0, 0.12, 0, 0.42, 0.018, { n: 24 }); for (let k = 0; k < 5; k++) D.skin(k % 2 ? 'envelope' : 'flagCloth', 24, 4, (u, v) => { const l = (k + v) / 5, a = u * TAU, R = mix(0.42, 0.2, l) * (1 + 0.05 * Math.sin(a * 3 + l * 9)); return [Math.cos(a) * R + 0.35 * l * l, 0.12 + l * 2.7, Math.sin(a) * R]; }); }, [0, 0, -1.4]); }, [0, -0.5, 0]);
  return { groups: [S.done(), T.done({ phys: 'ambient' }), B.done(), D.done(), H.done({ phys: 'ground' })] };
}
