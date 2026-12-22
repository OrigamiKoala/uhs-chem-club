/**
 * thornmere/works/galleries.js — What stands over the seven ridges, so that the walk from room to room goes through the works. Each ridge has
 * its own: a log gate, an iron pipe trestle, a bucket conveyor, a boarded bridge, a vault of bent trunks, a plate hoist, a gatehouse.
 *
 * A gallery's frame has its origin on the crest halfway along its span and +z from the first mound to the second. Its posts stand at 4.2 m or
 * more either side of the middle, off the walk; nothing hangs lower than 3.7 m over the crest (the lamp posts are 3.5 m).
 */

import * as THREE from 'three';
import { MOUNDS } from '../site-plan.js';
import { rootGeometry, trunkGeometry } from '../trunk.js';
import { Piece, worksKit, jit } from './kit.js';

const OUT = 4.35;
function over(w, a, b, name) {
  const A = MOUNDS[a], B = MOUNDS[b], dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz), s0 = A.r + 0.9, s1 = L - B.r - 0.9, m = (s0 + s1) / 2;
  const P = new Piece(w, name, { x: A.x + (dx / L) * m, z: A.z + (dz / L) * m, yaw: Math.atan2(dx, dz) });
  return { P, K: worksKit(w), M: w.M, H: (s1 - s0) / 2 };
}
/** The ground beside the walk, less what a post is let into it. */
const foot = (P, x, z) => P.ground(x, z) - 0.35;
/** The frames' places along the span. */
const along = (H, n, inset = 0.3) => Array.from({ length: n }, (_, i) => -H + inset + ((2 * H - 2 * inset) * i) / (n - 1));
/** The height everything over the walk clears: the crest's highest point near `z`, and `h`. */
const clear = (P, z, h, reach = 1.6) => Math.max(P.ground(0, z - reach), P.ground(0, z), P.ground(0, z + reach)) + h;
/** A pipe over the walk comes down beside it at both ends and goes into the pitch through a collar. */
function overPipe(P, K, x, y0, y1, H, r, mat, side) {
  const X = side * (OUT + 0.05), z0 = -H + 0.75 + Math.abs(x) * 0.12, z1 = H - 0.75 - Math.abs(x) * 0.12, a = foot(P, X, z0), b = foot(P, X, z1);
  K.run(P.g, [[X, a, z0], [X, y0, z0], [x, y0, z0], [x, y1, z1], [X, y1, z1], [X, b, z1]], r, mat, { every: 2.6 });
  for (const [z, f] of [[z0, a], [z1, b]]) { K.disc(P.g, [r * 2.4, r * 2.8, 0.3, 18], P.w.M.concrete, [X, f + 0.38, z]); P.stop(X, z, Math.max(0.35, r * 2)); }
}

/* M0 to M1: whole logs, bark on, notched together under a roof of slabs. */
export function logGate(w) {
  const { P, K, M, H } = over(w, 'M0', 'M1', 'log-gate'); const { g, d } = P; const zs = along(H, 3, 0.55);
  zs.forEach((z, i) => {
    const y = clear(P, z, 4.5);
    for (const s of [-1, 1]) { const f = foot(P, s * OUT, z), h = y + 0.25 - f; K.add(g, trunkGeometry(0.3, 0.4, h, { seed: 40 + i * 2 + s, flare: 0.25, flareH: 0.8, cols: 22, rows: 7, depth: 0.1 }), M.barkV, [s * OUT, f + h / 2, z]); P.stop(s * OUT, z, 0.5); const br = [[s * (OUT - 0.1), y - 1.45, z], [s * (OUT - 0.75), y - 0.75, z], [s * (OUT - 1.55), y - 0.05, z]]; K.add(g, rootGeometry(br, 0.14, 0.12, { seed: i + 3 + s, seg: 9, steps: 6 }), M.barkV, [0, 0, 0]); K.coil(d, [s * OUT, y - 0.3, z], 0.4); }
    K.add(g, trunkGeometry(0.26, 0.3, 2 * OUT + 1.6, { seed: 60 + i, flare: 0, cols: 20, rows: 9, depth: 0.1, bottom: true }), M.barkV, [0, y + 0.2, z], [0, 0, Math.PI / 2]);
    K.add(g, trunkGeometry(0.17, 0.2, 1.5, { seed: 70 + i, flare: 0, cols: 16, rows: 4, depth: 0.08 }), M.barkV, [0, y + 1.1, z]);
  });
  const y = z => clear(P, z, 4.5) + 0.2;
  for (const s of [-1, 1]) K.add(g, rootGeometry(zs.map(z => [s * (OUT + 0.25), y(z) + 0.4, z]).map((p, i) => (i === 0 ? [p[0], p[1], p[2] - 0.7] : i === 2 ? [p[0], p[1], p[2] + 0.7] : p)), 0.19, 0.16, { seed: 80 + s, seg: 10, steps: 10 }), M.barkV, [0, 0, 0]);
  K.add(g, rootGeometry(zs.map((z, i) => [0, y(z) + 1.85, z + (i - 1) * 0.7]), 0.17, 0.17, { seed: 90, seg: 10, steps: 10 }), M.barkV, [0, 0, 0]);
  // Slabs of trunk, bark up, from the ridge log over the plates.
  const n = 14; for (const s of [-1, 1]) for (let i = 0; i < n; i++) { const z = -H + 0.1 + ((2 * H - 0.2) * (i + 0.5)) / n, yy = y(zs[0]) + ((y(zs[2]) - y(zs[0])) * (i + 0.5)) / n; if (jit(i, 7 + s) > 0.93) continue; K.board(g, [5.15 + jit(i, s) * 0.5, 0.075, (2 * H - 0.2) / n - 0.02], jit(i, 4 + s) > 0.45 ? M.timber : M.timberDark, [s * 2.52, yy + 1.29 + 0.02 * (i % 2), z], [0, 0, -s * 0.297], true, 1.4); }
  K.lamp(g, 0, clear(P, 0, 4.5) - 0.75, 0, { intensity: 6, distance: 12 }); K.lantern(d, [OUT - 1.1, y(zs[0]) - 1.0, zs[0]], 0.5); K.lantern(d, [-OUT + 1.1, y(zs[2]) - 1.0, zs[2]], 0.5);
  return P;
}

/* M1 to M2: riveted iron frames that carry the still's three pipes over the walk. */
export function pipeTrestle(w) {
  const { P, K, M, H } = over(w, 'M1', 'M2', 'pipe-trestle'); const { g, d } = P; const zs = along(H, 4, 0.3); const top = z => clear(P, z, 4.35, 0.4);
  for (const z of zs) {
    const y = top(z);
    for (const s of [-1, 1]) { const f = foot(P, s * OUT, z); K.spar(g, [s * OUT, f, z], [s * (OUT - 0.25), y + 1.3, z], [0.24, 0.26], M.rusted); K.box(g, [0.62, 0.42, 0.62], M.concrete, [s * OUT, f + 0.42, z]); P.stop(s * OUT, z, 0.48); K.spar(g, [s * (OUT - 0.2), y - 0.9, z], [s * (OUT - 1.3), y, z], [0.1, 0.1], M.rusted, false); K.rivets(d, [-0.12, 0, 0.12].flatMap(e => [[s * (OUT - 0.2) - s * 0.135, y - 0.9 + e, z - 0.05], [s * (OUT - 0.2) - s * 0.135, y - 0.9 + e, z + 0.05]]), () => [-s, 0, 0], 0.02, M.rusted); }
    for (const q of [0, 1.25]) K.spar(g, [-OUT, y + q, z], [OUT, y + q, z], [0.2, 0.24], M.rusted);
    for (let i = 0; i < 6; i++) K.spar(g, [-3.9 + i * 1.3, y + (i % 2 ? 1.2 : 0.05), z], [-2.6 + i * 1.3, y + (i % 2 ? 0.05 : 1.2), z], [0.08, 0.08], M.rusted, false);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { K.spar(g, [s * (OUT - 0.2), top(zs[i]) + 1.2, zs[i]], [s * (OUT - 0.2), top(zs[i + 1]) + 1.2, zs[i + 1]], [0.14, 0.2], M.rusted); K.bar(g, [s * (OUT - 0.02), foot(P, s * OUT, zs[i]) + 1.1, zs[i]], [s * (OUT - 0.2), top(zs[i + 1]) + 0.9, zs[i + 1]], 0.022, M.darkSteel); }
  const y0 = top(zs[0]) + 0.14, y1 = top(zs[3]) + 0.14;
  for (const [x, r, mat, s] of [[-2.2, 0.3, M.darkSteel, -1], [0.35, 0.2, M.copper, 1], [2.3, 0.13, M.rusted, 1]]) overPipe(P, K, x, y0 + r, y1 + r, H + (x > 1 ? 0 : 0), r, mat, s);
  K.valve(d, [-1.1, y0 + 0.3, -H + 0.75 + 0.26], 0.24, [0, 0, -1]); K.valve(d, [0.35, (y0 + y1) / 2 + 0.2, 0.4], 0.18, [0, 1, 0]);
  // A walk along the top for whoever minds the valves.
  for (let i = 0; i < 9; i++) K.board(d, [0.8, 0.04, 0.92], M.timberDark, [3.4, y0 + 1.36 + ((y1 - y0) * (i + 0.5)) / 9 - 0.14, zs[0] + ((zs[3] - zs[0]) * (i + 0.5)) / 9]); K.rail(d, [[3.85, y0 + 1.25, zs[0]], [3.85, y1 + 1.25, zs[3]]]);
  K.lantern(d, [-1.2, y0 - 0.75, zs[1]], 0.45); K.lantern(d, [1.3, y1 - 0.75, zs[2]], 0.45);
  return P;
}

/* M2 to M3: an endless chain of buckets under a sheet roof, carrying pitch from the quay to the still. */
export function conveyor(w) {
  const { P, K, M, H } = over(w, 'M2', 'M3', 'conveyor'); const { g, d } = P; const zs = along(H, 4, 0.35); const top = z => clear(P, z, 4.1, 0.4);
  zs.forEach((z, i) => {
    const y = top(z);
    for (const s of [-1, 1]) { const f = foot(P, s * OUT, z); K.box(g, [0.26, y + 2.1 - f, 0.26], M.timberDark, [s * OUT, (f + y + 2.1) / 2, z]); P.stop(s * OUT, z, 0.42); K.spar(g, [s * OUT, y - 0.95, z], [s * (OUT - 1.15), y - 0.02, z], [0.15, 0.15], M.timber); for (const q of [-0.16, 0.16]) K.disc(d, [0.035, 0.035, 0.3, 8], M.darkSteel, [s * OUT, y + 0.12 + q * 0.5, z + q * 0.5], [Math.PI / 2, 0, 0]); }
    K.box(g, [2 * OUT + 0.5, 0.3, 0.24], M.timberDark, [0, y + 0.13, z]); K.truss(g, z, 2 * OUT, y + 2.1, 1.35, M.timberDark, 0.16);
    if (i < 3) for (const s of [-1, 1]) K.spar(g, [s * OUT, y + 2.0, z], [s * OUT, top(zs[i + 1]) + 2.0, zs[i + 1]], [0.18, 0.2], M.timberDark);
  });
  // The roof in bays, each stepped a little from the last.
  for (let i = 0; i < 3; i++) K.roof(g, { w: 2 * OUT + 0.3, z0: zs[i] - (i ? 0 : 0.6), z1: zs[i + 1] + (i === 2 ? 0.6 : 0.02), eave: Math.max(top(zs[i]), top(zs[i + 1])) + 2.22, rise: 1.4, over: 0.5, pitch: 0.95, thick: 0.03, seed: 30 + i, gone: 0.04, cap: M.rusted }, [M.sheet, M.sheet, M.rusted]);
  // The run: two channels, rollers, and a chain of iron buckets going out full above and coming back empty below.
  const x = -2.3, y0 = top(zs[0]) + 0.3, y1 = top(zs[3]) + 0.3, a = [x, y0, zs[0] - 0.1], b = [x, y1, zs[3] + 0.1], at = (t, up, off) => [x + off, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t];
  for (const s of [-0.56, 0.56]) for (const u of [0.1, 0.85]) K.spar(g, at(0, u, s), at(1, u, s), [0.08, 0.18], M.darkSteel);
  const N = 15; for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, tilt = -Math.atan2(b[1] - a[1], b[2] - a[2]); K.bar(d, at(t, 0.94, -0.5), at(t, 0.94, 0.5), 0.06, M.steel, { seg: 10 }); const B = new THREE.Group(); B.position.set(...at(t, 1.02, 0)); B.rotation.x = tilt; g.add(B); for (const s of [-1, 1]) { K.board(B, [0.86, 0.3, 0.025], M.rusted, [0, 0.16, s * 0.2], [s * 0.22, 0, 0]); K.board(B, [0.025, 0.3, 0.42], M.rusted, [s * 0.43, 0.16, 0]); } K.board(B, [0.86, 0.025, 0.32], M.rusted, [0, 0.02, 0]); K.add(B, new THREE.SphereGeometry(0.3, 10, 5, 0, 6.3, 0, 1.4), M.pitch, [0.05, 0.13, 0], [0, i, 0], false).scale.set(1.25, 0.8 + jit(i) * 0.3, 0.62); if (i % 2) K.board(d, [0.82, 0.24, 0.3], M.rusted, at(t, -0.12, 0), null, false); }
  for (const t of [0, 1]) { const q = at(t, 0.55, 0); K.disc(g, [0.42, 0.42, 0.9, 20], M.darkSteel, q, [0, 0, Math.PI / 2], true); K.disc(d, [0.1, 0.1, 1.5, 12], M.steel, q, [0, 0, Math.PI / 2]); }
  // The gear that turns it, and the chute that takes what it brings to a hopper beside the walk.
  const q = at(0, 0.55, 0); K.disc(g, [0.55, 0.55, 0.1, 30], M.rusted, [x + 0.85, q[1], q[2]], [0, 0, Math.PI / 2], true); for (let i = 0; i < 30; i++) { const r = (i / 30) * 6.283; K.board(d, [0.1, 0.07, 0.05], M.rusted, [x + 0.85, q[1] + Math.cos(r) * 0.57, q[2] + Math.sin(r) * 0.57], [r, 0, 0], false); }
  const f = foot(P, -OUT, -H + 1.6); void f;
  K.lantern(d, [1.2, top(zs[1]) - 0.75, zs[1]], 0.75); K.lantern(d, [1.2, top(zs[2]) - 0.75, zs[2]], 0.75);
  return P;
}

/* M2 to M4: a covered timber way, boarded on its weather side, with windows. */
export function coveredWay(w) {
  const { P, K, M, H } = over(w, 'M2', 'M4', 'covered-way'); const { g, d } = P; const zs = along(H, 5, 0.25); const top = z => clear(P, z, 4.25, 1.2); const planks = [M.timber, M.timberDark, M.timber];
  zs.forEach((z, i) => {
    const y = top(z); for (const s of [-1, 1]) { const f = foot(P, s * OUT, z); K.box(g, [0.28, y - f, 0.28], M.timberDark, [s * OUT, (f + y) / 2, z]); P.stop(s * OUT, z, 0.44); K.spar(g, [s * OUT, y - 1.25, z], [s * (OUT - 1.3), y - 0.02, z], [0.16, 0.18], M.timber); if (i < 4) K.spar(g, [s * OUT, y - 0.1, z], [s * OUT, top(zs[i + 1]) - 0.1, zs[i + 1]], [0.22, 0.24], M.timberDark); }
    K.truss(g, z, 2 * OUT + 0.2, y + 0.08, 1.9, M.timberDark, 0.2);
  });
  for (let i = 0; i < 4; i++) { K.roof(g, { w: 2 * OUT + 0.3, z0: zs[i] - (i ? 0 : 0.5), z1: zs[i + 1] + (i === 3 ? 0.5 : 0.02), eave: Math.max(top(zs[i]), top(zs[i + 1])) + 0.22, rise: 1.92, over: 0.7, pitch: 0.36, thick: 0.04, seed: 50 + i, gone: 0.03, cap: M.rusted }, planks); }
  // The boarded side: planks from the sill to the plate, a window in each bay, the odd board gone.
  const X = OUT + 0.17; for (let i = 0; i < 4; i++) { const [z0, z1] = [zs[i] + 0.02, zs[i + 1] - 0.02], L = z1 - z0, y = Math.min(top(z0), top(z1)); K.planking(g, [X, z0], [X, z1], t => { const f = P.ground(X, z0 + t) - 0.1, lo = P.ground(0, z0 + t); if (jit(t * 3 + i, 2) > 0.95) return [[f, lo + 0.9]]; return Math.abs(t - L / 2) < 0.52 ? [[f, lo + 1.25], [lo + 2.55, y]] : [[f, y]]; }, planks, { seed: 11 + i, wide: 0.3 }); const m = (z0 + z1) / 2, lo = P.ground(0, m); for (const q of [1.22, 2.58]) K.box(g, [0.16, 0.1, 1.3], M.timberDark, [X, lo + q, m], null, false); for (const e of [-0.56, 0, 0.56]) K.board(g, [0.07, 1.34, 0.06], M.timberDark, [X, lo + 1.9, m + e], null, false); }
  P.bar([X, zs[0]], [X, zs[4]], 0.3);
  // The open side: a rail to lean on, and a shelf of tools.
  for (let i = 0; i < 4; i++) { const f0 = P.ground(-OUT, zs[i]), f1 = P.ground(-OUT, zs[i + 1]); void f0; void f1; const a = P.ground(0, zs[i]), b = P.ground(0, zs[i + 1]); for (const h of [0.55, 1.05]) K.spar(g, [-OUT, a + h, zs[i]], [-OUT, b + h, zs[i + 1]], [0.09, 0.12], M.timber); }
  P.bar([-OUT, zs[0]], [-OUT, zs[4]], 0.28);
  K.lamp(g, 0, top(0) - 0.55, zs[1] + 0.6, { intensity: 7, distance: 12 }); K.lamp(g, 0, top(zs[3]) - 0.55, zs[3], { intensity: 7, distance: 12 });
  return P;
}

/* M4 to M5: young trunks bent over the walk and tied, sheets of iron laid on them. */
export function ribVault(w) {
  const { P, K, M, H } = over(w, 'M4', 'M5', 'rib-vault'); const { g, d } = P; const zs = along(H, 5, 0.35); const R = OUT + 0.15; const top = z => clear(P, z, 5.3, 1);
  const arc = (z, grow = 0, n = 11) => { const y = top(z), f0 = foot(P, -R, z), f1 = foot(P, R, z); return Array.from({ length: n }, (_, i) => { const t = (i / (n - 1)) * Math.PI, base = f0 + ((f1 - f0) * i) / (n - 1); return [-Math.cos(t) * (R + grow) * (1 + 0.05 * Math.sin(t * 2)), base + Math.sin(t) ** 0.72 * (y - base + grow), z]; }); };
  zs.forEach((z, i) => { K.add(g, rootGeometry(arc(z), 0.24, 0.17, { seed: 200 + i, seg: 13, steps: 34 }), i % 2 ? M.barkDarkV : M.barkV, [0, 0, 0]); for (const s of [-1, 1]) P.stop(s * R, z, 0.46); });
  // Withies along them, lashed at each crossing.
  for (const q of [2, 3, 5, 7, 8]) { const pts = zs.map(z => arc(z, 0.2)[q]); K.add(g, rootGeometry(pts, 0.065, 0.06, { seed: 220 + q, seg: 7, steps: 12 }), M.barkV, [0, 0, 0]); for (const p of zs.map(z => arc(z, 0.1)[q])) K.add(d, new THREE.TorusGeometry(0.17, 0.028, 5, 12), M.sack, p, [0.4, 0.8, 0], false); }
  // Sheets, some rusted through and gone, lapped like scales from the walk up.
  for (let i = 0; i < 4; i++) { const z = (zs[i] + zs[i + 1]) / 2, A = arc(z, 0.33, 9); for (let q = 2; q < 6; q++) { if (jit(i * 7 + q, 5) > 0.86) continue; const [a, b] = [A[q], A[q + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); K.board(g, [L + 0.3, 0.028, zs[i + 1] - zs[i] + 0.12], jit(i + q * 3, 9) > 0.62 ? M.rusted : M.sheet, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.03 * (i % 2) + 0.012 * q, z], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])], true, 0.8); } }
  for (const [z, x] of [[zs[1], 0.9], [zs[3], -0.9]]) K.lantern(d, [x, top(z) - 1.3, z], 0.9);
  K.lamp(g, 0, top(0) - 1.05, 0, { intensity: 7, distance: 12 });
  return P;
}

/* M5 to M6: a rail on steel frames; a plate goes by on it to the plate works. */
export function plateHoist(w) {
  const { P, K, M, H } = over(w, 'M5', 'M6', 'plate-hoist'); const { g, d } = P; const zs = along(H, 4, 0.5); const top = z => clear(P, z, 5.6, 0.6);
  for (const z of zs) {
    const y = top(z); for (const s of [-1, 1]) { const f = foot(P, s * (OUT + 0.35), z); for (const e of [-0.75, 0.75]) { K.spar(g, [s * (OUT + 0.35), f, z + e], [s * 2.1, y + 0.05, z + e * 0.2], [0.2, 0.22], M.darkSteel); K.box(g, [0.6, 0.36, 0.5], M.concrete, [s * (OUT + 0.35), P.ground(s * (OUT + 0.35), z + e) + 0.06, z + e]); P.stop(s * (OUT + 0.35), z + e, 0.44).bar([s * (OUT + 0.35), z + e], [s * ((OUT + 0.35) * 0.6 + 0.84), z + e * 0.68], 0.34); } P.stop(s * (OUT + 0.35), z, 0.44); const u = 0.36, X = s * ((OUT + 0.35) * (1 - u) + 2.1 * u); K.spar(g, [X, f + (y - f) * u, z - 0.6], [X, f + (y - f) * u, z + 0.6], [0.1, 0.1], M.darkSteel, false); K.box(d, [0.5, 0.4, 0.04], M.rusted, [s * 2.25, y - 0.05, z + 0.24], null, false); K.rivets(d, [[-0.15, -0.12], [0.15, -0.12], [-0.15, 0.12], [0.15, 0.12]].map(([a, b]) => [s * 2.25 + a, y - 0.05 + b, z + 0.262]), () => [0, 0, 1], 0.022, M.rusted); }
    K.spar(g, [-2.6, y + 0.1, z], [2.6, y + 0.1, z], [0.26, 0.3], M.darkSteel); K.spar(g, [-2.1, y - 1.0, z], [-0.4, y, z], [0.1, 0.1], M.darkSteel, false); K.spar(g, [2.1, y - 1.0, z], [0.4, y, z], [0.1, 0.1], M.darkSteel, false);
  }
  const a = [0, top(zs[0]) - 0.22, zs[0] - 0.7], b = [0, top(zs[3]) - 0.22, zs[3] + 0.7]; K.spar(g, a, b, [0.24, 0.42], M.rusted);
  // The trolley, its chain falls, and an armour plate slung flat to the walk.
  const t = 0.38, q = a.map((v, i) => v + (b[i] - v) * t), y = q[1]; for (const s of [-1, 1]) { K.box(g, [0.06, 0.62, 0.7], M.darkSteel, [s * 0.2, y - 0.12, q[2]]); for (const e of [-0.22, 0.22]) K.disc(g, [0.1, 0.1, 0.07, 14], M.steel, [s * 0.13, y - 0.12, q[2] + e], [0, 0, Math.PI / 2]); }
  K.box(g, [0.34, 0.34, 0.5], M.darkSteel, [0, y - 0.52, q[2]]); const low = P.ground(0, q[2]) + 2.95; for (const s of [-1, 1]) for (const e of [-1, 1]) K.bar(g, [0, y - 0.68, q[2]], [s * 0.85, low + 0.2, q[2] + e * 0.7], 0.022, M.darkSteel); K.box(g, [2.2, 0.2, 1.9], M.armour, [0, low + 0.1, q[2]], [0.02, 0.06, 0.015]); K.box(g, [0.3, 0.16, 0.12], M.rusted, [0.85, low + 0.26, q[2] + 0.7]);
  for (const s of [-1, 1]) { const t2 = zs[1]; K.bar(g, [s * 2.1, top(t2), t2], [s * 2.4, top(zs[2]) - 1.4, zs[2]], 0.02, M.darkSteel); K.bar(g, [s * 2.4, top(t2) - 1.4, t2], [s * 2.1, top(zs[2]), zs[2]], 0.02, M.darkSteel); }
  K.lantern(d, [1.4, top(zs[1]) - 0.95, zs[1]], 0.75); K.lantern(d, [-1.4, top(zs[2]) - 0.95, zs[2]], 0.75);
  return P;
}

/* M5 to M7: the gatehouse on the way to the Carapace's gate. */
export function gatehouse(w) {
  const { P, K, M } = over(w, 'M5', 'M7', 'gatehouse'); const { g, d } = P; const y = clear(P, 0, 4.7);
  for (const s of [-1, 1]) {
    const X = s * 5.15, f = P.ground(X, 0) - 0.9; K.box(g, [1.9, y + 0.9 - f, 1.5], M.brickwork, [X, (y + 0.9 + f) / 2, 0]); K.box(g, [2.15, 0.26, 1.75], M.concrete, [X, y + 1.02, 0]); K.box(g, [2.15, 1.0, 1.72], M.concrete, [X, f + 0.72, 0]); P.stop(X, 0, 1.1).stop(X - s * 0.55, 0.3, 0.55).stop(X - s * 0.55, -0.3, 0.55);
    // Armour plates bolted to the way in, one over the next like scales.
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const yy = f + 1.95 + i * 1.32, z = e * (0.83 + 0.015 * i); K.box(g, [1.7, 1.5, 0.12], i % 2 ? M.armourDark : M.armour, [X, yy, z], [-e * 0.05, 0, (jit(i, s + e) - 0.5) * 0.03]); K.rivets(d, [[-0.7, 0.6], [0, 0.62], [0.7, 0.6]].map(([a, b]) => [X + a, yy + b, z + e * 0.085]), () => [0, 0, e], 0.045, M.darkSteel); }
    K.cyl(g, [0.42, 0.62, 0.8, 24], M.brickwork, [X, y + 1.5, 0]); K.disc(g, [0.5, 0.34, 0.2, 24], M.rusted, [X, y + 1.98, 0], null, true); K.turned(d, [[0.42, 0], [0.3, 0.08], [0, 0.12]], M.ember, [X, y + 2.06, 0], 16, false, 0.04);
  }
  // The arch between them: bricks on end, a plate parapet over it, a portcullis drawn up inside.
  const span = 4.2, rise = 0.9, n = 27; for (let i = 0; i < n; i++) { const t = -1 + (2 * (i + 0.5)) / n, x = t * span, yy = y + rise * (1 - t * t) - 0.25, a = -Math.atan(2 * rise * t / span); for (const q of [0, 1]) K.add(g, K.brick([(2 * span) / n * 0.95, 0.3, 1.36 - q * 0.1], i + q * 40), M.brickwork, [x - Math.sin(a) * q * 0.31, yy + Math.cos(a) * q * 0.31, 0], [0, 0, a]); }
  K.box(g, [8.5, 0.9, 1.0], M.brickwork, [0, y + 1.72, 0]); K.box(g, [8.6, 0.2, 1.3], M.concrete, [0, y + 2.26, 0]);
  for (let i = 0; i < 5; i++) for (const e of [-1, 1]) K.box(g, [1.72, 1.15, 0.12], (i + (e > 0)) % 2 ? M.armour : M.armourDark, [-3.36 + i * 1.68, y + 1.75, e * (0.6 + 0.02 * (i % 2))], [-e * 0.06, 0, (jit(i, e) - 0.5) * 0.03]);
  for (let i = 0; i < 9; i++) K.bar(g, [-3.2 + i * 0.8, y - 0.5 + 0.35 * (1 - ((i - 4) / 4) ** 2), 0], [-3.2 + i * 0.8, y + 0.9, 0], 0.045, M.rusted, { seg: 8 }); K.board(g, [6.9, 0.1, 0.12], M.rusted, [0, y - 0.05, 0]);
  K.lantern(d, [-3.95, y - 0.9, 0.95], 0); K.lantern(d, [3.95, y - 0.9, 0.95], 0); for (const s of [-1, 1]) K.bar(d, [s * 4.2, y - 0.62, 0.8], [s * 3.95, y - 0.7, 0.95], 0.02, M.darkSteel);
  return P;
}
export const GALLERIES = [logGate, pipeTrestle, conveyor, coveredWay, ribVault, plateHoist, gatehouse];
