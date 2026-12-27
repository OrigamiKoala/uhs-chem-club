/** works/vehicles.js — what the works drove: the wheel loader at its heap, a flatbed of sacked salt on the scale, a brine tanker, and a lattice-boom crane. */
import * as THREE from 'three';
import { Works, V, UP, X, TAU, patch } from './kit.js';

const Q = [0, 0, Math.PI / 2];
/** A road wheel on an axle along x at `p`. */
function wheel(rig, p, R = 0.52, w = 0.3, rim) { return rig.tyre(null, p, R, w, { rim: rim || rig.P.white, bars: 26 }); }

/** THE WHEEL LOADER, its bucket toward +z. */
export function buildLoader(ctx) {
  const rig = new Works(ctx, 'wheel-loader', 101), { g, M, K, P } = rig, R = 0.86;
  for (const [x, z] of [[1.08, 1.55], [-1.08, 1.55], [1.08, -1.6], [-1.08, -1.6]]) rig.tyre(null, [x, R - 0.04, z], R, 0.62, { rim: P.yellow });
  for (const z of [1.55, -1.6]) { rig.block(g, 1.5, 0.36, 0.36, M.dark, [0, R, z], null, 0.06); rig.cyl(g, 0.3, 0.3, 0.4, 20, M.dark, [0, R, z], [Math.PI / 2, 0, 0]); }
  // Rear frame, the hinge in the middle, front frame with the lift towers.
  rig.block(g, 0.95, 0.6, 2.6, M.dark, [0, 1.05, -1.5], null, 0.04); rig.cyl(g, 0.12, 0.12, 0.9, 16, P.bright, [0, 1.05, 0]); for (const y of [0.75, 1.35]) rig.block(g, 0.5, 0.12, 0.8, M.dark, [0, y, 0], null, 0.03); rig.block(g, 0.9, 0.55, 1.5, P.yellow, [0, 1.05, 1.2], null, 0.05);
  for (const e of [-1, 1]) { rig.plate(g, [[0.55, 0.9], [1.7, 0.9], [1.5, 1.4], [1.25, 2.1], [0.95, 2.1], [0.55, 1.4]].map(([z, y]) => [-z, y]), 0.08, P.yellow, [e * 0.42, 0, 0], [0, Math.PI / 2, 0], 0.012);
    // Mudguards, bent over the wheels.
    for (const z of [1.55, -1.6]) rig.mesh(g, rig.own(patch((u, v) => { const a = 0.35 + v * 2.2; return [e * (1.08 + (u - 0.5) * 0.72), R + Math.sin(a) * (R + 0.13), z + Math.cos(a) * (R + 0.13)]; }, 1, 12, 0.7, 2.2, e < 0)), P.sheet).material = P.yellowTwo; }
  // Engine cover: sloped, louvred, a grille behind, stack, air cleaner.
  rig.plate(g, [[0.55, 1.35], [3.05, 1.35], [3.1, 1.9], [2.95, 2.2], [0.55, 2.32]].map(([z, y]) => [z, y]), 1.35, P.yellow, [0, 0, 0], [0, Math.PI / 2, 0], 0.05); for (const e of [-1, 1]) for (let i = 0; i < 8; i++) rig.box(g, 0.05, 0.016, 1.2, M.dark, [e * 0.69, 1.5 + i * 0.08, -2.05], [0, 0, e * 0.6]); for (let i = 0; i < 10; i++) rig.box(g, 1.15, 0.03, 0.05, M.dark, [0, 1.42 + i * 0.07, -3.12]); rig.block(g, 1.9, 0.62, 0.42, P.yellow, [0, 1.0, -3.0], null, 0.08); for (const e of [-0.75, 0.75]) rig.cyl(g, 0.07, 0.07, 0.03, 14, P.red, [e, 1.1, -3.22], [Math.PI / 2, 0, 0]);
  rig.cyl(g, 0.06, 0.06, 0.95, 12, M.dark, [0.32, 2.7, -1.5]); rig.cyl(g, 0.11, 0.11, 0.5, 14, M.plate, [0.32, 2.55, -1.5]); rig.cyl(g, 0.13, 0.13, 0.36, 16, M.dark, [-0.34, 2.45, -1.4]); rig.lathe(g, [[0.17, 0], [0.17, 0.05], [0.001, 0.1]].map(a => new THREE.Vector2(...a)), 16, M.dark, [-0.34, 2.63, -1.4], null, 'pre');
  // Cab: posts, glass, roof, seat and wheel inside.
  { const c = new THREE.Group(); c.position.set(0, 1.6, -0.12); g.add(c); const w = 0.68, d = 0.72, h = 1.72; rig.block(c, 1.4, 0.55, 1.45, P.yellow, [0, 0.12, 0], null, 0.05); for (const x of [-w, w]) for (const z of [-d, d]) rig.bar(c, [x, 0.35, z], [x * 0.96, h, z * (z > 0 ? 0.82 : 0.98)], 0.08, 0.08, M.dark, X); rig.block(c, 1.6, 0.13, 1.7, P.yellow, [0, h + 0.05, -0.05], null, 0.05); rig.box(c, 2 * w - 0.08, 1.35, 0.012, P.glass, [0, 1.04, d * 0.91], [-0.1, 0, 0]); rig.box(c, 2 * w - 0.08, 1.3, 0.012, P.glass, [0, 1.04, -d]); for (const e of [-1, 1]) { rig.box(c, 0.012, 1.3, 1.3, P.glass, [e * w * 0.98, 1.04, -0.05]); rig.box(c, 0.05, 1.3, 0.05, M.dark, [e * w, 1.04, 0.2]); rig.strut(c, [e * 0.78, 0.3, 0.55], [e * 0.78, 1.5, 0.55], 0.016, M.dark, 6); rig.strut(c, [e * w, 1.5, d * 0.85], [e * 1.15, 1.42, d + 0.15], 0.014, M.dark, 5); rig.block(c, 0.2, 0.34, 0.05, M.dark, [e * 1.15, 1.25, d + 0.15], null, 0.01); rig.block(c, 0.2, 0.13, 0.12, M.dark, [e * 0.5, h + 0.16, 0.72], null, 0.02); rig.box(c, 0.16, 0.09, 0.01, P.glass, [e * 0.5, h + 0.16, 0.785]); } }
  for (const e of [-1, 1]) for (let k = 0; k < 3; k++) rig.box(g, 0.34, 0.03, 0.4, K.grate, [e * 0.92, 0.55 + k * 0.33, -0.02]);
  // Lift arms, tilt lever and rams, down to a bucket resting on the ground.
  const pin = [1.12, 2.0], tip = [3.05, 0.52]; for (const e of [-1, 1]) { rig.plate(g, [[-pin[0] + 0.14, pin[1] + 0.15], [-pin[0] - 0.95, pin[1] - 0.18], [-tip[0] - 0.12, tip[1] + 0.16], [-tip[0] - 0.02, tip[1] - 0.16], [-pin[0] - 0.85, pin[1] - 0.62], [-pin[0] + 0.1, pin[1] - 0.16]], 0.1, P.yellow, [e * 0.62, 0, 0], [0, Math.PI / 2, 0], 0.015); rig.ram(g, [e * 0.5, 1.0, 0.95], [e * 0.6, 1.45, 2.1], 0.075, 0.4); rig.cyl(g, 0.09, 0.09, 0.24, 14, P.bright, [e * 0.62, pin[1], pin[0]], Q); rig.cyl(g, 0.08, 0.08, 0.24, 14, P.bright, [e * 0.62, tip[1], tip[0]], Q); }
  rig.strut(g, [-0.62, 1.35, 2.15], [0.62, 1.35, 2.15], 0.12, P.yellow, 14); rig.plate(g, [[-2.0, 2.05], [-2.25, 2.1], [-2.42, 1.4], [-2.3, 0.95], [-2.12, 1.0], [-2.1, 1.4]], 0.14, P.yellow, [0, 0, 0], [0, Math.PI / 2, 0], 0.02); rig.ram(g, [0, 1.75, 1.05], [0, 2.02, 2.1], 0.085, 0.4); rig.bar(g, [0, 1.02, 2.2], [0, 0.95, 2.95], 0.1, 0.12, P.yellow, UP);
  { const b = [[0.98, 0.0], [0.05, 0.0], [-0.06, 0.14], [-0.12, 0.55], [-0.05, 0.95], [0.2, 1.14]], W = 1.42; for (const o of [0, 0.035]) rig.mesh(g, rig.own(patch((u, v) => { const i = Math.min(4, Math.floor(v * 5)), k = v * 5 - i; return [(u - 0.5) * 2 * W, 0.04 + b[i][1] + (b[i + 1][1] - b[i][1]) * k + (o ? 0.03 : 0), 3.1 + b[i][0] + (b[i + 1][0] - b[i][0]) * k + (o ? 0.03 : 0)]; }, 1, 5, 2.8, 2.2, !o)), M.plate); for (const e of [-1, 1]) rig.plate(g, b.map(([z, y]) => [-z, y + 0.04]), 0.045, P.yellow, [e * W, 0, 3.1], [0, Math.PI / 2, 0], 0.006); rig.box(g, 2 * W + 0.1, 0.04, 0.26, P.bright, [0, 0.057, 4.12]); for (let k = 0; k < 8; k++) rig.block(g, 0.11, 0.07, 0.34, P.bright, [-1.33 + k * 0.38, 0.07, 4.3], [0.08, 0, 0], 0.015);
    rig.mesh(g, rig.own(patch((u, v) => { const x = (u - 0.5) * 2, z = v; return [x * (W - 0.05), 0.12 + 0.55 * (1 - z) ** 0.8 * (1 - x * x * 0.5) + Math.sin(x * 9 + z * 7) * 0.02, 3.08 + z * 0.85]; }, 16, 8, 2.7, 0.9, true)), P.salt); }
  return rig;
}

/** A PALLET with `rows` courses of filled sacks on it, some slumped; `cover` a sheet drawn over. Its foot at p in the rig. */
export function pallet(rig, p, ry = 0, rows = 5, parent = null) {
  const { P } = rig, f = new THREE.Group(); f.position.set(...p); f.rotation.y = ry; (parent || rig.g).add(f);
  for (const x of [-0.55, 0, 0.55]) { rig.box(f, 0.1, 0.1, 1.0, P.timber, [x, 0.075, 0]); } for (let k = 0; k < 7; k++) rig.box(f, 1.2, 0.022, 0.1, P.timber, [0, 0.137, -0.45 + k * 0.15]); for (let k = 0; k < 3; k++) rig.box(f, 1.2, 0.022, 0.1, P.timber, [0, 0.013, -0.45 + k * 0.45]);
  const sack = rig.geo('sack', () => { const s = new THREE.SphereGeometry(1, 10, 6), q = s.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), sp = (v, e) => Math.sign(v) * Math.abs(v) ** e; q.setXYZ(i, sp(x, 0.42) * 0.3, sp(y, 0.62) * 0.085 * (1 - 0.35 * Math.abs(x) ** 6) + Math.sin(x * 7 + z * 5) * 0.004, sp(z, 0.5) * 0.2); } s.computeVertexNormals(); return s; });
  for (let r = 0; r < rows; r++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { if (r === rows - 1 && (i + j * 2 + rows) % 4 === 0) continue; const t = r % 2; rig.mesh(f, sack, P.sack, [(i - 0.5) * 0.6 + (rig.rand() - 0.5) * 0.03, 0.225 + r * 0.15, (j - 0.5) * 0.46 + (rig.rand() - 0.5) * 0.03], [(rig.rand() - 0.5) * 0.06, t ? Math.PI : (rig.rand() - 0.5) * 0.1, (rig.rand() - 0.5) * 0.05]); }
  return f;
}

/** The flatbed on the scale, standing on its legs, eight pallets up, its headboard toward -x. */
export function buildFlatbed(ctx) {
  const rig = new Works(ctx, 'flatbed', 102), { g, M, K, P } = rig, L = 4.9, y = 1.18;
  for (const e of [-1, 1]) { rig.ibeam(g, [-L + 0.3, y - 0.3, e * 0.5], [L, y - 0.3, e * 0.5], 0.4, 0.16, P.red, UP); rig.channel(g, [-L, y - 0.05, e * 1.22], [L, y - 0.05, e * 1.22], 0.16, 0.06, P.red, UP); for (let k = 0; k < 9; k++) rig.box(g, 0.08, 0.1, 0.03, P.bright, [-L + 0.5 + k * 1.1, y - 0.1, e * 1.27]); }
  for (let k = 0; k <= 11; k++) rig.channel(g, [-L + 0.1 + k * 0.87, y - 0.08, -1.2], [-L + 0.1 + k * 0.87, y - 0.08, 1.2], 0.1, 0.05, P.red, UP); for (let k = 0; k < 12; k++) if (k !== 7) rig.box(g, 2 * L, 0.045, 0.19, P.timber, [0, y + 0.03, -1.12 + k * 0.204]);
  rig.box(g, 0.06, 1.3, 2.4, P.red, [-L + 0.03, y + 0.68, 0]); for (const z of [-1.1, -0.4, 0.4, 1.1]) rig.channel(g, [-L - 0.04, y, z], [-L - 0.04, y + 1.32, z], 0.08, 0.05, P.red, X);
  for (const x of [2.5, 3.7]) { rig.strut(g, [x, 0.52, -1.0], [x, 0.52, 1.0], 0.07, M.dark, 10); for (const e of [-1, 1]) { const f = new THREE.Group(); f.position.set(x, 0.52, e * 1.02); f.rotation.y = Math.PI / 2; g.add(f); rig.tyre(f, [0, 0, 0], 0.52, 0.34, { rim: P.white, bars: 26 }); for (let k = 0; k < 4; k++) rig.box(g, 0.95 - k * 0.2, 0.02, 0.09, M.dark, [x, 0.7 + k * 0.022, e * 0.62]); } }
  for (const e of [-1, 1]) { rig.box(g, 2.7, 0.03, 0.42, P.red, [3.1, 1.09, e * 1.02]); rig.bar(g, [-2.6, 0.1, e * 0.72], [-2.6, 0.85, e * 0.72], 0.12, 0.12, M.dark, X); rig.box(g, 0.3, 0.05, 0.3, M.dark, [-2.6, 0.08, e * 0.72]); rig.angle(g, [-2.6, 0.45, e * 0.72], [-1.8, 0.85, e * 0.6], 0.05, M.dark, UP); rig.block(g, 0.1, 0.14, 0.4, P.red, [L + 0.06, 0.95, e * 0.9], null, 0.02); } rig.box(g, 0.08, 0.16, 2.2, M.dark, [L + 0.02, 0.62, 0]); rig.cyl(g, 0.045, 0.045, 0.3, 12, P.bright, [-L + 1.0, y - 0.62, 0]);
  for (let k = 0; k < 7; k++) for (const e of [-1, 1]) if (!(k === 6 && e > 0) && !(k === 4 && e < 0)) pallet(rig, [-3.95 + k * 1.29, y + 0.055, e * 0.57], 0, 5 + ((k + (e > 0 ? 1 : 0)) % 3 ? 0 : 1));
  for (const x of [-3.3, -0.7, 1.85]) { const p = [[x, y - 0.05, 1.28], [x, y + 1.0, 1.12], [x, y + 1.12, 0], [x, y + 1.0, -1.12], [x, y - 0.05, -1.28]]; }
  return rig;
}

/** The brine tanker: an oval barrel on its bogie, ladder, catwalk, manlids, hose tubes, valves. Its hitch toward -x. */
export function buildTanker(ctx) {
  const rig = new Works(ctx, 'tanker', 103), { g, M, K, P } = rig, L = 4.6, y = 2.05, rx = 1.18, ry = 0.98;
  const ring = u => { const a = u * TAU; return [Math.sin(a) * rx, Math.cos(a) * ry]; };
  for (let k = 0; k < 4; k++) rig.sheet(g, patch((u, v) => { const [z, h] = ring(u); return [-L + (k + v) * L / 2, y + h, z]; }, 44, 1, 6.8, L / 2, true), k === 2 ? M.plate : P.white);
  for (const s of [-1, 1]) rig.sheet(g, patch((u, v) => { const [z, h] = ring(u), r = Math.sin(v * Math.PI / 2); return [s * (L + 0.34 * Math.cos(v * Math.PI / 2)), y + h * r, z * r]; }, 44, 8, 6.8, 1.1, s > 0), P.white);
  for (let k = 0; k <= 4; k++) { const x = -L + k * L / 2, p = []; for (let i = 0; i <= 44; i++) { const [z, h] = ring(i / 44); p.push([x, y + h * 1.012, z * 1.012]); } for (let i = 1; i < p.length; i++) rig.bar(g, p[i - 1], p[i], 0.09, 0.03, M.pipe, X); }
  for (const e of [-1, 1]) { rig.ibeam(g, [-L + 0.2, 0.98, e * 0.45], [L, 0.98, e * 0.45], 0.3, 0.14, M.dark, UP); rig.strut(g, [-3.8, 1.05, e * 1.1], [1.6, 1.05, e * 1.1], 0.13, M.plate, 14); rig.box(g, 3.9, 0.03, 0.44, P.white, [3.0, 1.16, e * 1.02]); rig.bar(g, [-2.5, 0.08, e * 0.7], [-2.5, 0.95, e * 0.7], 0.12, 0.12, M.dark, X); rig.box(g, 0.3, 0.05, 0.3, M.dark, [-2.5, 0.05, e * 0.7]); }
  for (const x of [1.8, 3.0, 4.2]) { rig.strut(g, [x, 0.52, -1], [x, 0.52, 1], 0.07, M.dark, 10); for (const e of [-1, 1]) { const f = new THREE.Group(); f.position.set(x, 0.51, e * 1.02); f.rotation.y = Math.PI / 2; g.add(f); rig.tyre(f, [0, 0, 0], 0.52, 0.34, { rim: P.white, bars: 26 }); } }
  rig.box(g, 8.6, 0.03, 0.5, K.grate, [0, y + ry + 0.06, 0]); for (const x of [-2.6, 0, 2.6]) { rig.cyl(g, 0.3, 0.3, 0.16, 24, P.white, [x, y + ry + 0.08, 0]); rig.cyl(g, 0.35, 0.35, 0.04, 24, M.dark, [x, y + ry + 0.17, 0]); rig.cyl(g, 0.05, 0.05, 0.1, 10, P.bright, [x + 0.15, y + ry + 0.23, 0.1]); for (let k = 0; k < 6; k++) rig.cyl(g, 0.025, 0.025, 0.08, 6, P.bright, [x + Math.cos(k / 6 * TAU) * 0.31, y + ry + 0.2, Math.sin(k / 6 * TAU) * 0.31]); } rig.rail(g, [[-4.1, 0.27], [4.2, 0.27]], y + ry + 0.05, { toe: false, h: 0.6, span: 1.6 });
  for (const e of [-0.2, 0.2]) rig.strut(g, [L + 0.5, 0.7, e], [L + 0.4, y + ry + 0.6, e], 0.02, K.rail, 6); for (let k = 0; k < 8; k++) rig.strut(g, [L + 0.5, 0.8 + k * 0.3, -0.2], [L + 0.5, 0.8 + k * 0.3, 0.2], 0.013, K.rail, 6); rig.box(g, 0.1, 0.18, 2.3, M.dark, [L + 0.42, 0.62, 0]);
  { const f = rig.frame(g, [-0.6, 0.98, 0.7], [0, -0.35, 1], UP); let q = rig.flange(f, 0.09, 0.3); q = rig.valve(f, 0.085, q); rig.flange(f, 0.09, q, { blind: true }); rig.pipe(g, [[-0.6, 1.2, 0], [-0.6, 1.0, 0.2], [-0.6, 0.9, 0.95]], 0.085, M.pipe, { bend: 0.15 }); }
  for (const e of [-1, 1]) rig.sign(g, 'BRINE', [0, y + 0.05, e * (rx + 0.012)], { w: 1.7, h: 0.55, ry: e > 0 ? 0 : Math.PI, bg: '#d6d2c5', fg: '#2f3133' });
  rig.block(g, 0.5, 0.36, 0.8, P.sleeper, [-3.9, 0.16, 0], null, 0.02); rig.block(g, 0.8, 0.36, 0.5, P.sleeper, [-3.9, 0.5, 0], null, 0.02); rig.cyl(g, 0.045, 0.045, 0.24, 12, P.bright, [-3.9, 0.79, 0]);
  return rig;
}

/** A LATTICE-BOOM CRANE on a wheeled carrier, outriggers down, its boom up over the yard. The boom leans toward +x. */
export function buildCrane(ctx, slew = 0.5) {
  const rig = new Works(ctx, 'crane', 104), { g, M, K, P } = rig;
  rig.block(g, 8.0, 0.5, 1.5, P.green, [0, 1.0, 0], null, 0.04); rig.block(g, 8.2, 0.08, 2.5, P.green, [0, 1.3, 0], null, 0.02);
  for (const x of [-3.1, -1.9, 1.9, 3.1]) { rig.strut(g, [x, 0.55, -1], [x, 0.55, 1], 0.08, M.dark, 10); for (const e of [-1, 1]) { const f = new THREE.Group(); f.position.set(x, 0.54, e * 1.06); f.rotation.y = Math.PI / 2; g.add(f); rig.tyre(f, [0, 0, 0], 0.55, 0.38, { rim: P.white, bars: 26 }); } }
  for (const x of [-3.9, 0.0]) for (const e of [-1, 1]) { rig.block(g, 0.26, 0.26, 1.6, P.yellow, [x, 0.95, e * 1.75], null, 0.02); rig.cyl(g, 0.09, 0.09, 0.9, 14, P.bright, [x, 0.6, e * 2.45]); rig.cyl(g, 0.12, 0.12, 0.5, 14, P.yellow, [x, 1.05, e * 2.45]); rig.cyl(g, 0.3, 0.34, 0.07, 20, M.dark, [x, 0.2, e * 2.45]); rig.block(g, 0.9, 0.17, 0.9, P.sleeper, [x, 0.08, e * 2.45], null, 0.02); }
  // The carrier's own cab, low at the front.
  rig.plate(g, [[3.9, 1.0], [5.25, 1.0], [5.25, 1.75], [5.0, 2.45], [3.9, 2.45]], 1.05, P.green, [0, 0, 0.7], null, 0.05); rig.box(g, 0.012, 0.62, 0.9, P.glass, [5.14, 2.08, 0.7], [0, 0, 0.34]); rig.box(g, 0.8, 0.55, 0.012, P.glass, [4.5, 2.05, 1.235]); rig.block(g, 0.14, 0.28, 2.4, M.dark, [5.3, 0.85, 0], null, 0.03); for (const e of [-0.95, 0.95]) rig.cyl(g, 0.1, 0.1, 0.05, 18, P.glass, [5.33, 1.12, e], Q);
  rig.cyl(g, 0.95, 0.95, 0.22, 40, M.dark, [-1.6, 1.45, 0]); for (let k = 0; k < 40; k++) { const s = new THREE.Group(); s.position.set(-1.6, 1.4, 0); s.rotation.y = k / 40 * TAU; g.add(s); rig.box(s, 0.07, 0.1, 0.06, M.dark, [0.97, 0, 0]); }
  const t = new THREE.Group(); t.position.set(-1.6, 1.56, 0); t.rotation.y = slew; g.add(t);
  rig.block(t, 4.3, 0.3, 1.9, P.yellow, [-0.7, 0.18, 0], null, 0.03); rig.block(t, 2.5, 1.55, 1.9, P.yellow, [-1.35, 1.1, 0], null, 0.1); for (const e of [-1, 1]) for (let i = 0; i < 7; i++) rig.box(t, 0.9, 0.015, 0.06, M.dark, [-1.7, 0.9 + i * 0.12, e * 0.97], [e * 0.6, 0, 0]); rig.block(t, 0.6, 1.0, 2.3, M.dark, [-2.95, 0.72, 0], null, 0.1); rig.cyl(t, 0.07, 0.07, 0.6, 12, M.dark, [-1.9, 2.15, 0.5]);
  { const c = new THREE.Group(); c.position.set(0.65, 0.33, 1.28); t.add(c); rig.plate(c, [[-0.6, 0], [0.6, 0], [0.7, 0.55], [0.5, 1.6], [-0.6, 1.6]], 0.9, P.yellow, [0, 0, 0], null, 0.04); rig.box(c, 0.012, 0.95, 0.78, P.glass, [0.645, 1.05, 0], [0, 0, 0.19]); for (const e of [-1, 1]) rig.box(c, 0.8, 0.8, 0.012, P.glass, [0, 1.08, e * 0.462]); }
  for (const e of [-0.35, 0.35]) { rig.cyl(t, 0.27, 0.27, 0.5, 24, K.wire, [0.2, 0.75, e * 1.0], [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) rig.cyl(t, 0.42, 0.42, 0.03, 24, P.red, [0.2, 0.75, e * 1.0 + s * 0.26], [Math.PI / 2, 0, 0]); }
  // Boom: foot, parallel middle, tapered head; pendants over an A-frame; the hook block hanging true.
  const hinge = V(1.15, 0.45, 0), ang = 1.12, along = (d, h = 0) => V(hinge.x + d * Math.cos(ang) - h * Math.sin(ang), hinge.y + d * Math.sin(ang) + h * Math.cos(ang), 0);
  rig.lattice(t, along(0), along(3), { w: 1.1, h: 0.2, w1: 0.8, h1: 0.8, bays: 3, chord: 0.045, lace: 0.02, mat: P.yellow }); rig.lattice(t, along(3), along(16), { w: 0.8, h: 0.8, bays: 14, chord: 0.045, lace: 0.02, mat: P.yellow }); rig.lattice(t, along(16), along(19.5), { w: 0.8, h: 0.8, w1: 0.5, h1: 0.26, bays: 4, chord: 0.045, lace: 0.02, mat: P.yellow });
  for (const d of [3, 9.5, 16]) for (const e of [-1, 1]) for (const h of [-0.4, 0.4]) { const q = along(d, h); rig.box(t, 0.14, 0.2, 0.12, M.dark, [q.x, q.y, e * 0.4], [0, 0, ang]); }
  const tip = along(19.7); for (const e of [-0.15, 0.15]) rig.cyl(t, 0.3, 0.3, 0.05, 24, M.dark, [tip.x, tip.y, e], [Math.PI / 2, 0, 0]); rig.strut(t, [tip.x, tip.y, -0.35], [tip.x, tip.y, 0.35], 0.05, P.bright, 10);
  const A = V(-1.6, 4.1, 0); for (const e of [-1, 1]) { rig.bar(t, [0.6, 0.35, e * 0.8], [A.x, A.y, e * 0.35], 0.13, 0.13, P.yellow, X); rig.bar(t, [-2.4, 0.35, e * 0.8], [A.x, A.y, e * 0.35], 0.13, 0.13, P.yellow, X); rig.strut(t, [A.x, A.y, e * 0.3], along(19, 0.1).setZ(e * 0.22), 0.016, K.wire, 5); } rig.strut(t, [A.x, A.y, -0.5], [A.x, A.y, 0.5], 0.07, M.dark, 10);
  const hy = 4.2; for (const e of [-0.14, 0.14]) for (const s of [-0.12, 0.12]) rig.strut(t, [tip.x + 0.28 + s * 0.4, tip.y, e], [tip.x + 0.28 + s, hy + 0.35, e], 0.009, K.wire, 4); rig.strut(t, [0.2, 1.0, 0], [tip.x, tip.y + 0.3, 0], 0.009, K.wire, 4);
  rig.block(t, 0.5, 0.7, 0.36, P.yellow, [tip.x + 0.28, hy, 0], null, 0.08); rig.mesh(t, rig.geo('bighook', () => new THREE.TorusGeometry(0.2, 0.055, 10, 24, 4.5)), M.dark, [tip.x + 0.28, hy - 0.62, 0], [0, 0, 2.2]); rig.cyl(t, 0.05, 0.05, 0.24, 10, M.dark, [tip.x + 0.28, hy - 0.42, 0]);
  return rig;
}
