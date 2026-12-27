/**
 * verdigris/works/fittings.js — The one large thing each of the nine rooms is remembered by, beside its host's own furniture.
 *
 * Built in the HOST'S FRAME (origin on the floor under the middle of the plate, +z toward the door) and added to the host's group, so it is
 * drawn and hidden with its room. Everything keeps off the plate and its lane (`host-plan.js` `LANE`) or stands over 2.4 m; what stands on the
 * floor brings its collider. In the fort's own materials: the rooms' darkness has to fall on it.
 */

import * as THREE from 'three';
import { VdWorks, TAU, polar, mix } from './kit.js';

const Q = Math.PI / 2;
/** A wheel or gear lying in the plane across `axis`, at (x, y, z). */
const turn = (A, axis, x, y, z, fn) => A.within([x, y, z], fn, axis === 'x' ? [0, Q, 0] : axis === 'y' ? [Q, 0, 0] : [0, 0, 0]);
/** A bottle's outline in glass: a vessel turned from `[r, y]` pairs. */
const vessel = (A, key, p, x, y, z, s = 1, seg = 24) => A.lathe(key, p.map(([r, h]) => [r * s, h * s]), seg, [x, y, z], { solid: false });

/* 1: the gate's great wheel, geared down to a crank, its chain up over a sheave; blocks and hooks on the far wall. */
function gateWheel(A, { x0, x1 }) {
  const x = x0 + 0.42, z = 5.1, y = 1.62, R = 1.32;
  turn(A, 'x', x, y, z, () => { A.gear('castIron', R, 72, 0.16, { spokes: 8, hub: 0.2, rim: 0.16, arm: 0.1 }); A.cyl('darkSteel', 0.34, 0.34, 0.22, 24, [0, 0, 0.18], { rot: [Q, 0, 0], solid: false }); });
  A.cyl('steelBright', 0.075, 0.075, 0.86, 16, [x + 0.02, y, z], { rot: [0, 0, Q], solid: false });
  for (const dx of [-0.32, 0.36]) { for (const s of [-1, 1]) A.beam('timberDark', [x + dx, 0.1, z + s * 0.95], [x + dx, y - 0.02, z + s * 0.09], [0.16, 0.17], { c: 0.012 }); A.beam('timberDark', [x + dx, 0.09, z - 1.55], [x + dx, 0.09, z + 1.5], [0.2, 0.18], { c: 0.012 }); A.box('castIron', [0.17, 0.26, 0.34], [x + dx, y, z], { c: 0.03 }); A.beam('timberDark', [x + dx, 0.75, z - 0.6], [x + dx, 0.75, z + 0.6], [0.1, 0.12], { solid: false }); for (const s of [-1, 1]) for (const h of [-0.08, 0.08]) A.cyl('steel', 0.018, 0.018, 0.2, 6, [x + dx, y + h, z + s * 0.13], { rot: [0, 0, Q], solid: false }); }
  // The pinion, its shaft, a crank with a turned handle; a pawl on the great wheel's rim.
  const pz = z - 1.53, py = 1.1; turn(A, 'x', x, py, pz, () => A.gear('castIron', 0.27, 14, 0.2, { spokes: 0 })); A.cyl('steelBright', 0.04, 0.04, 1.0, 12, [x + 0.14, py, pz], { rot: [0, 0, Q], solid: false });
  for (const dx of [-0.32, 0.36]) A.beam('timberDark', [x + dx, 0.1, pz], [x + dx, py + 0.16, pz], [0.13, 0.2], { c: 0.01 });
  A.beam('castIron', [x + 0.62, py, pz], [x + 0.62, py - 0.36, pz + 0.2], [0.05, 0.07], { solid: false }); A.cyl('timber', 0.032, 0.026, 0.28, 12, [x + 0.76, py - 0.36, pz + 0.2], { rot: [0, 0, Q], solid: false });
  A.beam('castIron', [x, y + R + 0.35, z + 0.75], [x, y + 1.12, z + 0.52], [0.06, 0.09], { solid: false }); A.beam('castIron', [x0 - 0.28, y + R + 0.33, z + 0.74], [x + 0.08, y + R + 0.33, z + 0.74], [0.07, 0.07], { solid: false }); A.box('castIron', [0.04, 0.3, 0.2], [x0 - 0.28, y + R + 0.28, z + 0.74], { solid: false });
  A.chain('darkSteel', [x + 0.18, y + 0.2, z + 0.34], [x + 0.18, 3.42, z + 0.34], 0, 0.15, 0.02); turn(A, 'x', x + 0.18, 3.42, z + 0.12, () => { A.cyl('castIron', 0.22, 0.22, 0.08, 24, [0, 0, 0], { rot: [Q, 0, 0], solid: false }); }); A.beam('timberDark', [x0 - 0.05, 3.5, z + 0.12], [x0 + 1.05, 3.5, z + 0.12], [0.16, 0.18], { solid: false });
  // The far wall: a rail of hooks, two double blocks with their ropes, a hank of chain, long spanners.
  const w = x1 - 0.06, zz = 4.55; A.box('timberDark', [0.06, 0.16, 2.6], [w, 2.05, zz], { solid: false });
  for (let k = 0; k < 6; k++) { const q = zz - 1.1 + k * 0.44; A.tube('darkSteel', [[w - 0.02, 2.05, q], [w - 0.14, 2.03, q], [w - 0.16, 2.12, q]], 0.012, 6, 8); }
  for (const q of [zz - 1.1, zz + 0.22]) { A.box('timber', [0.13, 0.34, 0.2], [w - 0.16, 1.72, q], { c: 0.03, solid: false }); for (const d of [-0.035, 0.035]) A.cyl('castIron', 0.1, 0.1, 0.03, 18, [w - 0.16 + d, 1.72, q], { rot: [0, 0, Q], solid: false }); A.tube('darkSteel', [[w - 0.16, 1.54, q], [w - 0.16, 1.44, q], [w - 0.16, 1.34, q + 0.05], [w - 0.16, 1.27, q], [w - 0.16, 1.32, q - 0.06]], 0.018, 7, 14); for (const d of [-0.1, 0.1]) A.tube('rope', [[w - 0.16, 1.72, q + d], [w - 0.14, 1.1, q + d * 1.1], [w - 0.15, 0.8, q + d * 0.6], [w - 0.14, 0.76, q]], 0.014, 5, 12); }
  for (const q of [zz - 0.66, zz + 0.66]) for (let k = 0; k < 2; k++) { A.chain('darkSteel', [w - 0.15, 2.04, q - 0.06], [w - 0.13, 0.95 - k * 0.12, q], 0, 0.11, 0.014); A.chain('darkSteel', [w - 0.15, 2.04, q + 0.06], [w - 0.13, 0.95 - k * 0.12, q], 0, 0.11, 0.014); }
  for (const [q, l] of [[zz - 0.22, 0.9], [zz + 1.1, 1.15]]) { A.rod('darkSteel', [w - 0.13, 2.0, q], [w - 0.09, 2.0 - l, q], 0.018, 8, { solid: false }); turn(A, 'x', w - 0.09, 2.0 - l - 0.05, q, () => A.ring('darkSteel', 0, 0, 0, 0.055, 0.02, { n: 14 })); }
  return [{ lx: x + 0.12, lz: z - 0.1, hw: 0.6, hd: 1.65 }, { lx: x1 - 0.12, lz: zz, hw: 0.14, hd: 1.3 }];
}

/* 2: the tide engine: wheels of different sizes, each a turn of the moon or the sun, one wire over all of them, a pen. */
function tideEngine(A, { x1, z0 }) {
  const x = x1 - 1.12, z = z0 + 0.42, W = 2.0;
  A.box('timberDark', [W + 0.1, 0.84, 0.72], [x, 0.42, z], { c: 0.014 }); A.box('timber', [W + 0.22, 0.05, 0.82], [x, 0.87, z], { c: 0.012, solid: false }); for (let k = 0; k < 4; k++) { const q = x - W / 2 + 0.25 + k * 0.5; A.box('timber', [0.44, 0.62, 0.02], [q, 0.44, z + 0.365], { c: 0.008, solid: false }); A.cyl('brass', 0.016, 0.02, 0.03, 10, [q + 0.14, 0.52, z + 0.39], { rot: [Q, 0, 0], solid: false }); }
  for (const s of [-1, 1]) { for (const dz of [-0.24, 0.24]) A.lathe('brass', [[0.05, 0.9], [0.05, 0.94], [0.028, 0.97], [0.024, 1.7], [0.034, 1.72], [0.024, 1.75], [0.022, 2.62], [0.045, 2.66], [0.045, 2.7], [0.012, 2.74], [0.03, 2.79], [0.004, 2.84]], 14, [x + s * W / 2, 0, z + dz], { solid: false }); A.box('brass', [0.03, 0.05, 0.5], [x + s * W / 2, 1.72, z], { solid: false }); }
  for (const y of [1.28, 1.98, 2.62]) for (const dz of [-0.24, 0.24]) A.box('brass', [W, 0.05, 0.02], [x, y, z + dz], { c: 0.006, solid: y > 2 && dz > 0 });
  const wheels = [[1.28, [0.2, 0.15, 0.24, 0.13, 0.18]], [1.98, [0.16, 0.25, 0.14, 0.22, 0.17]]], wire = [];
  wheels.forEach(([y, rs], row) => rs.forEach((r, k) => {
    const q = x - W / 2 + 0.24 + k * 0.38, a = k * 1.3 + row; turn(A, 'z', q, y, z + 0.05, () => A.gear('brass', r, Math.round(r * 150), 0.03, { spokes: 5, hub: 0.036, rim: 0.034, arm: 0.022, depth: 0.014 })); A.cyl('steelBright', 0.009, 0.009, 0.5, 8, [q, y, z], { rot: [Q, 0, 0], solid: false });
    const px = q + Math.sin(a) * r * 0.55, py = y + (row ? 0.34 : -0.32) + Math.cos(a) * r * 0.35; A.box('steelBright', [0.014, Math.abs(py - y), 0.008], [px, (py + y) / 2, z + 0.13], { solid: false }); A.within([px, py, z + 0.16], () => { A.ring('brass', 0, 0, 0, 0.062, 0.009, { n: 20 }); A.cyl('brass', 0.055, 0.055, 0.006, 18, [0, 0, 0], { solid: false }); }, [Q, 0, 0]); wire.push([row, px, py]);
  }));
  for (const row of [0, 1]) { const p = wire.filter(q => q[0] === row); for (let k = 1; k < p.length; k++) A.bar('steelBright', [p[k - 1][1] + 0.06, p[k - 1][2] + (k % 2 ? 0.05 : -0.05), z + 0.16], [p[k][1] - 0.06, p[k][2] + (k % 2 ? -0.05 : 0.05), z + 0.16], 0.0035, 4); }
  A.within([x - W / 2 - 0.13, 1.28, z], () => { A.gear('brass', 0.19, 40, 0.03, { spokes: 4, hub: 0.03, rim: 0.02, arm: 0.016, depth: 0.012 }); A.cyl('timber', 0.018, 0.022, 0.1, 10, [0, 0.13, 0.06], { rot: [Q, 0, 0], solid: false }); }, [0, -Q, 0]);
  // The chart: two rolls, the paper between them, the pen on its carriage, a line half drawn.
  for (const s of [-1, 1]) A.cyl('paint2', 0.065, 0.065, 0.3, 18, [x + s * 0.34, 1.06, z + 0.27], { solid: false }); A.box('paint2', [0.66, 0.29, 0.004], [x, 1.06, z + 0.336], { solid: false });
  let last = null; for (let k = 0; k <= 26; k++) { const u = k / 26, q = [x - 0.27 + u * 0.36, 1.06 + 0.075 * Math.sin(u * 15) * (0.6 + 0.4 * Math.sin(u * 5)), z + 0.341]; if (last) A.bar('caseDark', last, q, 0.0028, 3); last = q; } A.bar('steelBright', [last[0], 1.24, z + 0.36], last, 0.005, 5); A.bar('brass', [x - 0.42, 1.24, z + 0.36], [x + 0.42, 1.24, z + 0.36], 0.007, 6);
  return [{ lx: x, lz: z, hw: W / 2 + 0.15, hd: 0.44 }];
}

/* 3: the cistern's old hand pump: two brass cylinders under one rocking beam, an air vessel of copper between them. */
function beamPump(A, { x0 }) {
  const x = x0 + 1.05, z = -1.0;
  A.box('stoneSalt', [0.78, 0.26, 1.5], [x, 0.13, z], { c: 0.03 }); A.box('castIron', [0.62, 0.07, 1.36], [x, 0.295, z], { c: 0.012, solid: false });
  for (const s of [-1, 1]) { A.lathe('brass', [[0.17, 0.33], [0.17, 0.37], [0.12, 0.38], [0.12, 0.95], [0.16, 0.97], [0.16, 1.02], [0.05, 1.04], [0.045, 1.1], [0.02, 1.1]], 26, [x, 0, z + s * 0.46], { solid: false }); A.cyl('steelBright', 0.016, 0.016, 0.5, 10, [x, 1.3 + s * 0.09, z + s * 0.46], { solid: false }); for (let k = 0; k < 6; k++) { const [a, b] = polar(x, z + s * 0.46, 0.145, k / 6 * TAU); A.cyl('steel', 0.012, 0.012, 0.03, 6, [a, 1.035, b], { solid: false }); } A.tube('copper', [[x, 0.45, z + s * 0.34], [x, 0.45, z + s * 0.2], [x, 0.55, z + s * 0.1]], 0.045, 12, 12); }
  A.lathe('copperClad', [[0.11, 0.33], [0.13, 0.5], [0.2, 0.68], [0.235, 0.9], [0.22, 1.1], [0.14, 1.27], [0.03, 1.34], [0.02, 1.4]], 28, [x, 0, z]); for (const y of [0.72, 1.06]) A.ring('brass', x, y, z, y < 1 ? 0.212 : 0.226, 0.01, { n: 28 });
  for (const s of [-1, 1]) A.beam('castIron', [x + s * 0.26, 0.33, z], [x + s * 0.1, 1.64, z], [0.05, 0.12], { c: 0.01 });
  A.within([x, 1.66, z], () => { A.slab('timberDark', [[-1.3, -0.03], [-0.5, -0.07], [0.5, -0.07], [1.3, -0.03], [1.3, 0.03], [0.5, 0.09], [-0.5, 0.09], [-1.3, 0.03]], 0.09, [0, 0, 0], { ry: Q }); for (const s of [-1, 1]) A.cyl('timber', 0.025, 0.025, 0.7, 10, [0, 0, s * 1.24], { rot: [0, 0, Q], solid: false }); A.cyl('brass', 0.045, 0.045, 0.3, 14, [0, 0, 0], { rot: [0, 0, Q], solid: false }); }, [0.19, 0, 0]);
  A.pipe('copper', [[x + 0.2, 0.62, z], [x + 0.42, 0.62, z], [x + 0.42, 0.62, z - 1.2]], 0.05, { every: 0.8, flange: 'brass' }); A.valve(x + 0.42, 0.78, z - 0.6, 0.1);
  return [{ lx: x, lz: z, hw: 0.42, hd: 0.78 }];
}

/* 4: the travelling hoist: two iron rails on brackets, a bridge between them, a carboy swinging in its basket overhead. */
function hoist(A, { x0, x1, z1 }) {
  const y = 3.42, ze = z1 - 0.3, zb = 5.0;
  for (const s of [-1, 1]) { const x = s < 0 ? x0 + 0.75 : x1 - 0.75, wall = s < 0 ? x0 - 0.28 : x1 + 0.28; A.joist('darkSteel', [x, y, -1.9], [x, y, ze], 0.24, 0.13, 0.02); for (let z = -1.4; z < ze; z += 2.1) { A.beam('castIron', [wall, y - 0.16, z], [x + s * -0.09, y - 0.16, z], [0.08, 0.07], { solid: false }); A.beam('castIron', [wall, y - 0.72, z], [x, y - 0.2, z], [0.06, 0.06], { solid: false }); A.box('castIron', [0.04, 0.8, 0.16], [wall - s * 0.02, y - 0.42, z], { solid: false }); } for (const d of [-0.42, 0.42]) turn(A, 'x', x, y + 0.24, zb + d, () => A.lathe('castIron', [[0.02, -0.05], [0.12, -0.05], [0.12, 0.03], [0.15, 0.04], [0.15, 0.06], [0.02, 0.06]], 20, [0, 0, 0], { solid: false })); A.box('darkSteel', [0.1, 0.16, 1.16], [x, y + 0.3, zb], { c: 0.01, solid: false }); }
  for (const d of [-0.22, 0.22]) A.joist('darkSteel', [x0 + 0.72, y + 0.44, zb + d], [x1 - 0.72, y + 0.44, zb + d], 0.26, 0.12, 0.018);
  const tx = -1.3; A.box('castIron', [0.62, 0.05, 0.62], [tx, y + 0.63, zb], { solid: false }); A.cyl('darkSteel', 0.13, 0.13, 0.34, 20, [tx, y + 0.52, zb], { rot: [Q, 0, 0], solid: false }); turn(A, 'z', tx, y + 0.52, zb + 0.32, () => A.gear('castIron', 0.23, 28, 0.05, { spokes: 5 })); A.within([tx, y + 0.52, zb - 0.36], () => A.ring('darkSteel', 0, 0, 0, 0.28, 0.016, { n: 26 }), [Q, 0, 0]);
  A.chain('steel', [tx, y + 0.42, zb], [tx, 3.3, zb], 0, 0.08, 0.011); A.lathe('castIron', [[0.02, 3.18], [0.06, 3.2], [0.06, 3.28], [0.02, 3.31]], 14, [tx, 0, zb], { solid: false });
  for (let k = 0; k < 4; k++) { const [a, b] = polar(tx, zb, 0.27, k / 4 * TAU + 0.5); A.bar('rope', [tx, 3.2, zb], [a, 2.84, b], 0.011, 5); }
  vessel(A, 'wicker', [[0, 0], [0.24, 0], [0.262, 0.03], [0.272, 0.16], [0.272, 0.3], [0.266, 0.36], [0.282, 0.375], [0.284, 0.4], [0.262, 0.405], [0.25, 0.36]], tx, 2.45, zb); vessel(A, 'glassCarboy', [[0, 0.03], [0.19, 0.035], [0.235, 0.1], [0.245, 0.24], [0.235, 0.36], [0.2, 0.45], [0.13, 0.52], [0.062, 0.56], [0.048, 0.6], [0.046, 0.69], [0.058, 0.7], [0.058, 0.725], [0.04, 0.73]], tx, 2.45, zb, 1, 28); A.cyl('cork', 0.038, 0.032, 0.05, 10, [tx, 3.19, zb], { solid: false });
  return [];
}

/* 5: the salt pan: a brick hearth, a shallow copper pan crusted to its lip, cones of wet salt draining over it; and the roof growing salt. */
function saltPan(A, { x0, x1, topAt }) {
  const x = x0 + 0.72, z = 3.55, W = 1.3, L = 2.2;
  for (const s of [-1, 1]) { A.box('brick', [W, 0.72, 0.24], [x, 0.36, z + s * (L / 2 - 0.12)], { c: 0.012 }); A.box('brick', [0.22, 0.72, L - 0.48], [x - s * (W / 2 - 0.11), 0.36, z], { c: 0.012, solid: s > 0 }); } A.box('slit', [0.03, 0.42, 0.6], [x + W / 2 + 0.003, 0.3, z], { solid: false }); A.box('castIron', [0.04, 0.05, 0.78], [x + W / 2 + 0.01, 0.53, z], { solid: false }); for (let k = 0; k < 6; k++) A.bar('castIron', [x + W / 2 + 0.02, 0.1, z - 0.25 + k * 0.1], [x + W / 2 + 0.02, 0.51, z - 0.25 + k * 0.1], 0.011, 5);
  const wall = (u, v) => { const a = u * 4, k = Math.floor(a) % 4, f = a - Math.floor(a), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = c[k], q = c[(k + 1) % 4], o = 1 + v * 0.07; return [x + mix(p[0], q[0], f) * (W / 2 - 0.02) * o, 0.72 + v * 0.26, z + mix(p[1], q[1], f) * (L / 2 - 0.02) * (1 + v * 0.045)]; };
  A.skin('copper', 32, 2, wall); A.skin('copper', 32, 2, wall, { flip: true }); A.box('copper', [W - 0.05, 0.02, L - 0.05], [x, 0.735, z], { solid: false });
  A.skin('salt', 26, 40, (u, v) => { const X = (u - 0.5), Z = (v - 0.5), e = Math.min(1, Math.hypot(X * 2, Z * 2)); return [x + X * W * 1.02, 0.86 + 0.07 * e ** 4 + 0.022 * Math.sin(X * 31 + Z * 13) * Math.sin(Z * 37) + (Math.hypot(X - 0.2, Z + 0.24) < 0.2 ? 0.13 * (1 - Math.hypot(X - 0.2, Z + 0.24) / 0.2) : 0), z + Z * L * 1.02]; }, { flip: true });
  // The rake lying across it, its teeth in the crust; the pole, the cones on it, what they have dripped.
  A.rod('timber', [x - 0.5, 1.02, z + 0.8], [x + 1.0, 1.16, z + 0.5], 0.02, 8, { solid: false }); A.box('timber', [0.06, 0.07, 0.5], [x - 0.5, 1.0, z + 0.8], { rot: [0, 0.2, 0], solid: false });
  A.rod('timberDark', [x, 2.72, z - 1.25], [x, 2.72, z + 1.25], 0.055, 10); for (const s of [-1, 1]) A.beam('timberDark', [x0 - 0.28, 2.72, z + s * 1.12], [x + 0.12, 2.72, z + s * 1.12], [0.09, 0.09], { solid: false });
  for (let k = 0; k < 5; k++) { const q = z - 0.88 + k * 0.44, h = 2.42 - (k % 2) * 0.07; for (const s of [-1, 1]) A.bar('rope', [x, 2.74, q], [x + s * 0.13, h, q], 0.008, 4); vessel(A, 'wicker', [[0.02, -0.62], [0.05, -0.58], [0.11, -0.3], [0.168, -0.02], [0.18, 0], [0.165, 0], [0.14, -0.08]], x, h, q, 1, 20); A.lathe('salt', [[0.16, -0.02], [0.13, 0.05], [0.06, 0.1], [0.005, 0.12]], 18, [x, h, q], { solid: false }); A.lathe('salt', [[0.0, -0.9 - (k % 3) * 0.06], [0.012, -0.78], [0.03, -0.62], [0.05, -0.55]], 9, [x, h, q], { solid: false }); }
  for (let k = 0; k < 130; k++) { const s = k % 2 ? 1 : -1, px = s > 0 ? x1 - 0.1 - A.rnd() ** 1.5 * 1.35 : x0 + 0.1 + A.rnd() ** 1.5 * 1.2, pz = -2.3 + A.rnd() * 10.6, top = topAt(px, pz), l = 0.1 + A.rnd() ** 3 * 0.95, r = 0.014 + l * 0.055; if (s < 0 && Math.abs(pz - z) < 1.5) continue; A.lathe('salt', [[0.002, -l], [r * 0.3, -l * 0.72], [r * 0.62, -l * 0.3], [r, -0.05], [r * 1.9, 0.02]], 8, [px, top, pz], { solid: false }); }
  return [{ lx: x, lz: z, hw: W / 2 + 0.05, hd: L / 2 + 0.05 }];
}

/* 6: the bank of measuring columns up the keep's east wall: seven glasses three metres tall between two copper headers. */
function columns(A, { x1 }) {
  const x = x1 - 0.3, za = 2.5, zb = 6.5, y0 = 0.72, y1 = 3.9;
  for (const z of [za - 0.25, (za + zb) / 2 + 0.29, zb + 0.25]) { A.box('castIron', [0.14, y1 + 0.35, 0.09], [x + 0.14, (y1 + 0.35) / 2, z], { c: 0.01 }); A.box('castIron', [0.42, 0.05, 0.24], [x + 0.02, 0.025, z], { c: 0.01, solid: false }); } for (const y of [1.5, 2.55, 3.45]) A.box('castIron', [0.04, 0.07, zb - za + 0.5], [x + 0.1, y, (za + zb) / 2], { solid: false });
  A.pipe('copper', [[x, y0 - 0.3, za - 0.4], [x, y0 - 0.3, zb + 0.4]], 0.075, { every: 1.15, flange: 'brass', seg: 18 }); A.pipe('copper', [[x, y1 + 0.3, za - 0.4], [x, y1 + 0.3, zb + 0.2], [x, y1 + 0.95, zb + 0.4], [x + 0.55, y1 + 1.0, zb + 0.4]], 0.075, { every: 1.15, flange: 'brass', seg: 18 });
  for (let k = 0; k < 7; k++) {
    const z = mix(za, zb, k / 6), fill = [0.86, 0.7, 0.78, 0.35, 0.92, 0.55, 0.64][k];
    A.cyl('glass', 0.075, 0.075, y1 - y0, 24, [x, (y0 + y1) / 2, z], { open: true, solid: false }); A.cyl('water', 0.066, 0.066, (y1 - y0) * fill, 18, [x, y0 + (y1 - y0) * fill / 2, z], { solid: false });
    for (const y of [y0, y1]) A.lathe('brass', [[0.03, -0.1], [0.05, -0.08], [0.095, -0.05], [0.095, 0.05], [0.05, 0.08], [0.03, 0.1]], 20, [x, y, z], { solid: false }); A.bar('copper', [x, y0 - 0.3, z], [x, y0 - 0.06, z], 0.03, 10); A.bar('copper', [x, y1 + 0.06, z], [x, y1 + 0.3, z], 0.03, 10);
    A.within([x - 0.1, y0 - 0.16, z], () => { A.cyl('brass', 0.022, 0.022, 0.16, 10, [0, 0, 0], { rot: [0, 0, Q], solid: false }); A.box('brass', [0.014, 0.15, 0.022], [-0.08, 0, 0], { rot: [k % 3 ? 0 : Q, 0, 0], solid: false }); });
    A.box('paint2', [0.012, y1 - y0 - 0.3, 0.05], [x - 0.02, (y0 + y1) / 2, z + 0.115], { solid: false }); for (let i = 0; i < 29; i++) A.box('caseDark', [0.004, 0.004, i % 5 ? 0.02 : 0.042], [x - 0.028, y0 + 0.2 + i * 0.1, z + 0.115], { solid: false }); for (const y of [1.5, 2.55, 3.45]) A.within([x, y, z], () => { A.ring('brass', 0, 0, 0, 0.083, 0.009, { n: 20 }); A.box('brass', [0.08, 0.02, 0.02], [0.08, 0, 0], { solid: false }); });
  }
  return [{ lx: x, lz: (za + zb) / 2, hw: 0.32, hd: (zb - za) / 2 + 0.45 }];
}

/* 7: the float gauge: a copper float in the culvert, its chain over two wheels to a hand on the wall. */
function floatGauge(A, { x0 }) {
  const w = x0 - 0.26, z = 2.1, y = 2.08, R = 0.62;
  A.within([w, y, z], () => {       // +z of this frame: out from the wall
    A.cyl('paint2', R - 0.05, R - 0.05, 0.03, 48, [0, 0, 0.05], { rot: [Q, 0, 0], solid: false }); A.within([0, 0, 0.07], () => { A.ring('brass', 0, 0, 0, R, 0.05, { n: 48, seg: 8 }); A.ring('castIron', 0, -0.03, 0, R + 0.05, 0.05, { n: 48, seg: 8 }); }, [Q, 0, 0]);
    for (let k = 0; k <= 40; k++) { const a = -2.3 + k / 40 * 4.6, m = k % 5 === 0, l = m ? 0.1 : 0.05, r = R - 0.1 - l / 2; A.box('caseDark', [m ? 0.014 : 0.007, l, 0.004], [Math.sin(a) * r, Math.cos(a) * r, 0.067], { rot: [0, 0, -a], solid: false }); }
    A.within([0, 0, 0.09], () => { A.slab('darkSteel', [[-0.02, -0.16], [0.02, -0.16], [0.012, 0.3], [0.035, 0.34], [0, 0.45], [-0.035, 0.34], [-0.012, 0.3]], 0.008, [0, 0, 0]); A.cyl('brass', 0.045, 0.05, 0.04, 20, [0, 0, 0.01], { rot: [Q, 0, 0], solid: false }); }, [0, 0, 0.7]);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.39; A.cyl('steel', 0.016, 0.018, 0.02, 6, [Math.sin(a) * (R + 0.055), Math.cos(a) * (R + 0.055), 0.12], { rot: [Q, 0, 0], solid: false }); }
  }, [0, Q, 0]);
  A.cyl('steelBright', 0.02, 0.02, 0.34, 10, [w + 0.22, y, z], { rot: [0, 0, Q], solid: false }); const fx = x0 + 0.62;
  A.beam('castIron', [w, 2.84, z], [fx + 0.1, 2.84, z], [0.05, 0.08], { solid: false }); A.beam('castIron', [w, 2.4, z + 0.0], [fx - 0.2, 2.8, z], [0.04, 0.05], { solid: false }); turn(A, 'z', fx, 2.78, z + 0.07, () => { A.gear('brass', 0.13, 26, 0.03, { spokes: 5, hub: 0.025, rim: 0.02, arm: 0.014, depth: 0.012 }); });
  A.chain('brass', [fx + 0.13, 2.78, z + 0.07], [fx + 0.13, 0.86, z + 0.07], 0, 0.045, 0.006); A.geo('copper', new THREE.SphereGeometry(0.24, 30, 20), new THREE.Matrix4().makeTranslation(fx + 0.13, 0.6, z + 0.07), { solid: false }); A.within([fx + 0.13, 0.6, z + 0.07], () => A.ring('brass', 0, 0, 0, 0.243, 0.012, { n: 32 })); A.lathe('brass', [[0.04, 0.83], [0.03, 0.85], [0.012, 0.88]], 12, [fx + 0.13, 0, z + 0.07], { solid: false });
  A.bar('steel', [fx - 0.13, 2.78, z + 0.07], [w + 0.28, y + 0.1, z + 0.02], 0.005, 4);
  return [];
}

/* 8: the stirring gear over the reserve vats: a shaft down the room, a bevel to each paddle; the filling main along the wall. */
function stirrers(A, { x0 }) {
  const V = [[0.5, -0.65], [0.65, 0.75], [0.8, 2.45], [0.95, 4.45]], X = x0 + 1.02, y = 2.62;
  A.cyl('steelBright', 0.045, 0.045, 7.6, 14, [X, y, 2.15], { rot: [Q, 0, 0], solid: false });
  V.forEach(([r, z], i) => {
    const x = x0 + r + 0.2, top = 1.2 + i * 0.3; A.within([X, y, z - 0.18], () => A.lathe('castIron', [[0.03, -0.05], [0.16, -0.05], [0.16, -0.01], [0.09, 0.07], [0.03, 0.07]], 24, [0, 0, 0], { solid: false }), [Q, 0, 0]);
    A.lathe('castIron', [[0.03, y - 0.2], [0.16, y - 0.2], [0.16, y - 0.16], [0.09, y - 0.08], [0.03, y - 0.08]], 24, [x, 0, z], { solid: false }); if (Math.abs(x - X) > 0.1) A.beam('castIron', [X, y - 0.02, z - 0.02], [x, y - 0.05, z], [0.05, 0.05], { solid: false });
    A.cyl('darkSteel', 0.032, 0.032, y - 0.3, 12, [x, (y - 0.1 + 0.4) / 2 + 0.05, z], { solid: false }); for (const [h, a] of [[top * 0.45, 0.6], [top * 0.7, 2.2]]) A.box('timber', [r * 1.5, 0.12, 0.03], [x, h, z], { rot: [0.35, a, 0], solid: false });
    // Its bearer: a beam from the wall over the vat, a bearing, a bracket.
    A.beam('timberDark', [x0 - 0.27, y - 0.33, z], [X + 0.55, y - 0.33, z], [0.14, 0.15], { c: 0.01 }); A.box('castIron', [0.2, 0.09, 0.2], [x, y - 0.24, z], { c: 0.015, solid: false }); for (const s of [-1, 1]) A.beam('castIron', [X, y - 0.26, z + 0.36 * s + 0.1], [X, y, z + 0.36 * s + 0.1], [0.05, 0.12], { solid: false }); A.beam('timberDark', [X, y - 0.3, z - 0.36], [X, y - 0.3, z + 0.56], [0.12, 0.08], { solid: false });
    A.pipe('copper', [[x0 + 0.02, y + 0.1, z + 0.32], [x0 + 0.3, y + 0.1, z + 0.32], [x0 + 0.3, top + 0.06, z + 0.32]], 0.04, { every: 9, flange: 'brass' }); A.valve(x0 + 0.42, top + 0.32, z + 0.32, 0.09, { rot: [0, 0, -Q] });
  });
  A.pipe('copper', [[x0 + 0.02, y + 0.1, -2.5], [x0 + 0.02, y + 0.1, 6.6], [x0 + 0.02, 0.1, 6.6]], 0.075, { every: 1.7, flange: 'brass', seg: 16 });
  A.within([X, y, 5.95], () => { A.lathe('castIron', [[0.05, -0.08], [0.36, -0.07], [0.375, 0], [0.36, 0.07], [0.05, 0.08]], 30, [0, 0, 0], { solid: false }); }, [Q, 0, 0]); for (const s of [-1, 1]) A.bar('rubber', [X + s * 0.37, y, 5.95], [X + s * 0.36, 3.0, 5.95], 0.02, 5);
  A.beam('timberDark', [x0 - 0.27, y - 0.33, 5.7], [X + 0.55, y - 0.33, 5.7], [0.14, 0.15], { c: 0.01 }); A.box('castIron', [0.12, 0.3, 0.1], [X, y - 0.12, 5.7], { solid: false });
  return [{ lx: x0 + 0.02, lz: 6.6, hw: 0.14, hd: 0.14 }];
}

/* 9: the standard glasses: three great burettes on a panel behind the plate, a flask under each. */
function standards(A, { z0 }) {
  const z = z0 + 0.02, y0 = 1.72, y1 = 3.42; A.box('timberDark', [4.1, 2.9, 0.06], [0, 2.1, z - 0.16], { c: 0.01, solid: false }); for (const y of [0.62, 3.58]) A.box('timber', [4.3, 0.1, 0.12], [0, y, z - 0.13], { c: 0.02, solid: false }); for (const x of [-2.1, 2.1]) A.box('timber', [0.1, 3.0, 0.12], [x, 2.1, z - 0.13], { c: 0.02 }); A.box('timber', [4.1, 0.06, 0.46], [0, 1.04, z + 0.04], { c: 0.012 }); for (const x of [-1.7, 0, 1.7]) A.beam('timberDark', [x, 0.72, z - 0.12], [x, 1.01, z + 0.2], [0.07, 0.07], { solid: false });
  [-1.35, 0, 1.35].forEach((x, i) => {
    const f = [0.88, 0.46, 0.7][i], q = z + 0.06; A.cyl('glass', 0.062, 0.062, y1 - y0, 24, [x, (y0 + y1) / 2, q], { open: true, solid: false }); A.cyl('water', 0.054, 0.054, (y1 - y0) * f, 18, [x, y0 + (y1 - y0) * f / 2, q], { solid: false }); A.lathe('glass', [[0.01, -0.34], [0.014, -0.2], [0.018, -0.1], [0.05, -0.02], [0.062, 0]], 20, [x, y0, q], { solid: false }); A.lathe('glass', [[0.062, 0], [0.09, 0.05], [0.12, 0.1]], 22, [x, y1, q], { solid: false });
    A.cyl('brass', 0.028, 0.028, 0.11, 14, [x, y0 - 0.14, q], { rot: [0, 0, Q], solid: false }); A.box('brass', [0.012, 0.03, 0.12], [x + 0.065, y0 - 0.14, q], { rot: [i * 0.7, 0, 0], solid: false });
    for (const y of [y0 + 0.2, y1 - 0.2]) { A.within([x, y, q], () => A.ring('brass', 0, 0, 0, 0.072, 0.011, { n: 22 })); A.box('brass', [0.03, 0.03, 0.18], [x, y, q - 0.14], { solid: false }); A.box('brass', [0.12, 0.16, 0.012], [x, y, q - 0.205], { c: 0.004, solid: false }); }
    for (let k = 0; k < 31; k++) A.box('paint2', [k % 5 ? 0.045 : 0.09, 0.005, 0.003], [x - 0.15, y0 + 0.1 + k * 0.05, z - 0.127], { solid: false });
    A.lathe('glass', [[0, 0], [0.15, 0.004], [0.168, 0.02], [0.13, 0.13], [0.06, 0.24], [0.042, 0.28], [0.042, 0.36], [0.056, 0.375]], 28, [x, 1.07, q], { solid: false }); A.lathe('water', [[0, 0.012], [0.156, 0.02], [0.132, 0.09], [0, 0.09]], 24, [x, 1.07, q], { solid: false });
  });
  for (const [x, h] of [[-0.72, 0.2], [-0.55, 0.15], [0.62, 0.22], [0.78, 0.16]]) A.lathe('glassAmber', [[0, 0], [0.055, 0.002], [0.06, 0.01], [0.06, h * 0.6], [0.022, h * 0.8], [0.02, h], [0.028, h + 0.01]], 16, [x, 1.07, z + 0.02], { solid: false });
  return [{ lx: 0, lz: z + 0.02, hw: 2.15, hd: 0.27 }];
}

const FIT = { 'site-1': gateWheel, 'site-2': tideEngine, 'site-3': beamPump, 'site-4': hoist, 'site-5': saltPan, 'site-6': columns, 'site-7': floatGauge, 'site-8': stirrers, 'site-9': standards };

/** What stands in `siteId`'s room besides its host's furniture: `{ group, colliders }`, in the host's frame. `ext`: `{ x0, x1, z0, z1, topAt }`. */
export function fitRoom(w, siteId, ext) {
  const make = FIT[siteId]; if (!make) return null;
  const A = new VdWorks(w, `fit-${siteId}`, { cell: 1e6 }), colliders = make(A, ext) || [];
  return { group: A.done({ inside: true, shadow: false }), colliders };
}
