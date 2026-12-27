/**
 * verdigris/works/marsh.js — What stands out in the water round the fort.
 *
 *   the Assayer        a hooded giant of beaten copper, twenty-six metres out of the marsh and sunk to the knees, holding up a balance. Plates have
 *                      gone from its back and its skirts, and the iron inside shows. It looks in through the breach in the east wall.
 *   the dredger        a bucket-ladder dredger, settled on the bed with a list
 *   the quay           a treadwheel crane over a moored sailing barge
 *   the stilt huts     three fishers' huts on piles, their nets, racks and boats
 *   the wreck          the ribs of a ship on a bank, south of the bridge
 */

import * as THREE from 'three';
import { VdWorks, TAU, WATER, polar, mix, mix3, rng, solid, dist3 } from './kit.js';

const BED = -2.7;

/* -------------------------------------------------------------- the Assayer */

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const cap = (x, y, z, a, b, r0, r1) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy + (z - a[2]) * dz) / (dx * dx + dy * dy + dz * dz))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t, z - a[2] - dz * t) - r0 - (r1 - r0) * t; };
const ell = (x, y, z, c, r) => { const k = Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]); return (k - 1) * Math.min(r[0], r[1], r[2]); };

/** Pleats: sharp valleys between round backs, `k` waves of them. -1 .. 1, positive outward. */
const pleat = a => 1 - 2 * Math.pow(Math.abs(Math.sin(a / 2)), 0.62);
/** Cloth hanging in tubes from an arm: `rows` of [top, foot], each a tapering roll, run together. */
const hang = (x, y, z, rows, r0, r1) => { let d = 1e9; for (const [a, b] of rows) d = smin(d, cap(x, y, z, a, b, r0, r1), 0.34); return d; };
const SLEEVE_R = [[[-4.3, 19.6, 0.7], [-4.5, 13.9, 1.3]], [[-5.0, 20.0, 1.1], [-5.3, 12.7, 1.7]], [[-5.7, 20.4, 1.5], [-6.0, 12.1, 2.0]], [[-6.3, 21.2, 1.9], [-6.6, 12.9, 2.3]], [[-6.8, 22.3, 2.3], [-7.05, 14.6, 2.6]], [[-7.15, 23.3, 2.7], [-7.3, 17.4, 2.8]]];
const SLEEVE_L = [[[4.5, 16.0, 1.3], [4.7, 9.6, 1.8]], [[4.0, 15.9, 2.1], [4.3, 8.9, 2.8]], [[3.3, 16.1, 2.7], [3.5, 9.0, 3.6]], [[2.6, 16.4, 3.1], [2.7, 9.9, 4.0]], [[1.9, 16.7, 3.4], [1.9, 11.6, 4.1]]];

/** The robed figure, facing +z: negative inside. Heights over its own ground, y = 0 the bed. */
function robe(x, y, z) {
  // The skirts: an oval cone, its cloth in deep pleats that open toward the hem and are gathered in under the girdle at y = 14.
  const a = Math.atan2(x, z), t = Math.max(0, Math.min(1, y / 17.5)), hem = 1 - t;
  const fold = (0.34 * pleat(a * 15 + 0.9 * Math.sin(y * 0.2 + a)) + 0.3 * Math.sin(a * 5 + 0.7 + y * 0.05)) * (0.3 + hem * 0.95);
  const rx = mix(3.0, 6.0, hem ** 1.25), rz = mix(2.2, 5.0, hem ** 1.25), r = Math.hypot(x / rx, z / rz);
  let d = Math.max((r - 1) * Math.min(rx, rz) - fold, y - 19.6, -y - 0.2);
  d += 0.55 * Math.exp(-((y - 14.2) ** 2) / 0.5) - 0.32 * Math.exp(-((y - 13.4) ** 2) / 0.35);
  // The mantle over the shoulders: its folds sweep from each shoulder round to the breast, its hem a thick edge.
  const sweep = pleat((y + 0.13 * x * x * (z > 0 ? 1 : 0.6)) * 4.6 + z * 0.8) * 0.17;
  const mantle = ell(x, y, z, [0, 18.3, -0.1], [4.05, 3.0, 2.75]) - sweep * smooth01((20.9 - y) / 1.4);
  d = smin(d, Math.max(mantle, 15.9 + 0.6 * Math.cos(a * 2) - y), 0.3);
  // The right arm (-x) lifted, the left (+x) gathered to the breast: each in a wide sleeve that hangs from it.
  d = smin(d, cap(x, y, z, [-3.0, 19.2, 0.1], [-5.9, 20.7, 1.8], 1.3, 0.95), 0.7); d = smin(d, cap(x, y, z, [-5.9, 20.7, 1.8], [-7.35, 24.1, 3.0], 0.95, 0.68), 0.4);
  if (x < -2.6 && y < 25) d = smin(d, hang(x, y, z, SLEEVE_R, 0.5, 0.33), 0.35);
  d = Math.max(d, -cap(x, y, z, [-7.05, 23.3, 2.75], [-7.75, 25.4, 3.4], 0.42, 0.72));     // the mouth of the sleeve
  d = smin(d, cap(x, y, z, [3.2, 18.9, 0.1], [4.35, 15.9, 1.6], 1.3, 0.95), 0.7); d = smin(d, cap(x, y, z, [4.35, 15.9, 1.6], [1.4, 16.9, 3.6], 0.9, 0.62), 0.4);
  if (x > 0.6 && y < 18) d = smin(d, hang(x, y, z, SLEEVE_L, 0.5, 0.34), 0.35);
  // The hood: an egg, its point fallen back, drawn in folds to the throat, hollow in front.
  let hood = smin(ell(x, y, z, [0, 23.0, 0.2], [1.95, 2.7, 2.25]), ell(x, y, z, [0, 24.5, -1.3], [1.0, 1.1, 1.7]), 0.8);
  hood = smin(hood, cap(x, y, z, [0, 20.2, 0.0], [0, 21.4, 0.1], 2.35, 1.75), 0.6) - 0.09 * pleat(y * 3.4 + Math.abs(x) * 2.6 - z * 1.6) * smooth01((22.6 - y) / 1.8);
  hood = Math.max(hood, -Math.max(ell(x, y, z, [0, 22.75, 1.7], [1.38, 2.2, 2.6]), 0.1 - z));
  return smin(d, hood, 0.4);
}
const smooth01 = t => { const q = Math.max(0, Math.min(1, t)); return q * q * (3 - 2 * q); };
/** The face in the hood, finer: closed eyes under a level brow, a long straight nose, a shut mouth. Same frame. */
function face(x, y, z) {
  const ax = Math.abs(x);
  let d = ell(x, y, z, [0, 23.0, 0.6], [1.1, 1.45, 1.25]);                                                     // the skull's front
  d = smin(d, cap(ax, y, z, [0.0, 21.78, 0.95], [0.6, 22.3, 0.72], 0.52, 0.52), 0.55);                         // jaw
  d = smin(d, ell(x, y, z, [0, 21.48, 1.28], [0.42, 0.26, 0.28]), 0.42);                                        // chin
  d = smin(d, ell(ax, y, z, [0.62, 22.42, 1.2], [0.33, 0.3, 0.36]), 0.32);                                     // cheekbones
  d = smin(d, cap(ax, y, z, [0.1, 23.14, 1.78], [0.8, 23.1, 1.4], 0.11, 0.08), 0.16);                          // brow
  d = Math.max(d, -(ell(ax, y, z, [0.45, 22.82, 1.98], [0.33, 0.2, 0.34])));                                   // sockets
  d = smin(d, ell(ax, y, z, [0.45, 22.8, 1.52], [0.27, 0.16, 0.24]), 0.04);                                    // lids
  d = smin(d, cap(ax, y, z, [0.22, 22.73, 1.75], [0.68, 22.76, 1.52], 0.03, 0.03), 0.04);                      // the line they close on
  d = smin(d, cap(x, y, z, [0, 23.12, 1.74], [0, 22.42, 2.06], 0.1, 0.14), 0.12); d = smin(d, ell(ax, y, z, [0.13, 22.34, 1.92], [0.12, 0.09, 0.15]), 0.07);
  d = smin(d, ell(x, y, z, [0, 21.93, 1.42], [0.36, 0.24, 0.3]), 0.16); d = smin(d, cap(ax, y, z, [0, 21.99, 1.68], [0.22, 21.95, 1.6], 0.05, 0.03), 0.05); d = smin(d, cap(ax, y, z, [0, 21.85, 1.66], [0.17, 21.87, 1.59], 0.06, 0.03), 0.05);
  d = Math.max(d, -cap(ax, y, z, [0, 21.922, 1.77], [0.29, 21.895, 1.62], 0.022, 0.018));                      // the mouth, a shut line
  return d;
}
/** A hand closed on something held at `p`, palm toward the frame's +z, `s` its size. */
const hand = (p, s) => (x, y, z) => {
  const X = (x - p[0]) / s, Y = (y - p[1]) / s, Z = (z - p[2]) / s; let d = ell(X, Y, Z, [0, -0.35, 0], [0.62, 0.72, 0.34]);
  for (let i = 0; i < 4; i++) { const u = -0.45 + i * 0.3, l = [0.1, 0.22, 0.2, 0.02][i]; d = smin(d, cap(X, Y, Z, [u, 0.15, 0.05], [u * 1.05, 0.62 + l * 0.4, 0.32], 0.16, 0.15), 0.08); d = smin(d, cap(X, Y, Z, [u * 1.05, 0.62 + l * 0.4, 0.32], [u, 0.3 + l * 0.2, 0.72], 0.145, 0.12), 0.05); }
  d = smin(d, cap(X, Y, Z, [0.55, -0.35, 0.1], [0.42, 0.15, 0.62], 0.19, 0.14), 0.1);
  return Math.min(d, cap(X, Y, Z, [0, -0.6, 0], [0, -1.9, -0.25], 0.42, 0.55)) * s;
};

export function buildColossus(w) {
  const A = new VdWorks(w, 'works-assayer', { cell: 200 }), at = [76, BED - 3.4, -10], yaw = -1.36, S = 1.12;
  const r = rng(9), holes = [[2.6, 8.6, -4.0, 2.3], [-3.6, 4.6, 3.4, 1.7], [4.6, 6.0, 2.6, 1.5], [-1.6, 17.6, -2.7, 1.5], [1.2, 23.6, -2.2, 1.1], [-4.6, 9.8, -1.4, 1.5], [0.6, 5.4, 4.6, 0.9]];
  const M = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.02, yaw, -0.045, 'YXZ')), new THREE.Vector3(S, S, S));
  A.within(M, () => {
    /* The skin: the field meshed, then the lost plates taken out of it by squares, so an edge is a plate's edge. */
    const g = solid([-9.0, 2.9, -6.6], [6.8, 26.6, 6.7], 0.235, robe), p = g.attributes.position, ix = g.index.array, keep = [];
    for (let i = 0; i < ix.length; i += 3) { const c = [0, 1, 2].map(k => (p.getComponent(ix[i], k) + p.getComponent(ix[i + 1], k) + p.getComponent(ix[i + 2], k)) / 3), q = [Math.round(c[0] / 1.1) * 1.1, Math.round(c[1] / 1.35) * 1.35, Math.round(c[2] / 1.1) * 1.1]; if (!holes.some(h => dist3(q, h) < h[3])) keep.push(ix[i], ix[i + 1], ix[i + 2]); }
    g.setIndex(keep); A.geo('statue', g, null, { solid: false });
    A.geo('patina', solid([-1.5, 20.7, -0.2], [1.5, 24.7, 2.5], 0.08, face), null, { solid: false });
    A.geo('statue', solid([-9.0, 21.4, 1.6], [-6.2, 26.6, 5.2], 0.13, hand([-7.75, 25.4, 3.35], 1.15)), null, { solid: false });
    A.geo('statue', solid([-1.2, 14.8, 2.2], [2.6, 18.6, 5.6], 0.13, (x, y, z) => hand([0, 0, 0], 1.0)(-(y - 16.9), -(x - 0.2) * 1, z - 3.9)), null, { solid: false });
    /* The seams: where one course of plates laps the next, found by marching in to the skin; ribs of rivets along them. */
    const surf = (y, a, cx = 0, cz = 0, from = 9) => { const s = Math.sin(a), c = Math.cos(a); let q = from; for (let i = 0; i < 60; i++) { const d = robe(cx + s * q, y, cz + c * q); if (d < 0.015) break; q -= Math.max(0.02, d * 0.6); if (q < 0.2) return null; } return [cx + s * q, y, cz + c * q]; };
    const lost = q => holes.some(h => dist3(q, h) < h[3] + 0.4);
    for (let y = 4.0; y < 15.5; y += 1.35) { let last = null; for (let i = 0; i <= 84; i++) { const q = surf(y, i / 84 * TAU); if (q && last && dist3(q, last) < 1.4 && !lost(q)) A.bar('patina', last, q, 0.045, 4); last = q; } }
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + 0.1; let last = null; for (let y = 3.2; y < 14; y += 0.45) { const q = surf(y, a); if (q && last && dist3(q, last) < 1.2 && !lost(q)) { A.bar('patina', last, q, 0.035, 4); } last = q; } }
    // The orphrey: a broad border down the front of the mantle, with bosses; a clasp at the throat.
    for (let k = 0; k < 9; k++) { const y = 19.7 - k * 0.42, q = surf(y, 0.12 * (k % 2 ? 1 : -1)); if (q) A.geo('patina', new THREE.SphereGeometry(0.16, 8, 6), new THREE.Matrix4().makeTranslation(...q), { solid: false }); }
    /* The iron inside: a mast, ring frames, diagonals: what shows through the holes and holds the arm up. */
    A.lattice('gearRust', [0, 0, 0], [0, 20.5, 0], 2.4, 1.3, { n: 10, chord: 0.2, brace: 0.05 });
    for (let y = 3.6; y < 19; y += 1.55) { const t = Math.min(1, y / 17.5), rx = mix(2.7, 5.5, (1 - t) ** 1.35), rz = mix(1.9, 4.4, (1 - t) ** 1.35); let last = null; for (let i = 0; i <= 22; i++) { const a = i / 22 * TAU, q = [Math.sin(a) * rx, y, Math.cos(a) * rz]; if (last) A.bar('gearRust', last, q, 0.05, 4); last = q; if (i % 4 === 0) A.bar('gearRust', [Math.sin(a) * 1.0, y - 0.6, Math.cos(a) * 1.0], q, 0.035, 4); } }
    A.lattice('gearRust', [-1.2, 18.4, 0], [-6.0, 20.4, 1.8], 0.9, 0.7, { n: 4, chord: 0.08, brace: 0.03, solid: false });
    for (const [y, x] of [[8, 0], [14, 0]]) A.boxes.push(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...A.world([x, y, 0])), new THREE.Vector3(5, 8, 5)));
    /* The balance: hung by a ring from the lifted hand; its beam, its two pans on chains, one lower: something heavy has grown in it. */
    const H = [-7.72, 25.9, 4.15], tilt = 0.13;
    A.chain('patina', [H[0], H[1] - 0.3, H[2]], [H[0], H[1] - 2.0, H[2]], 0, 0.42, 0.055);
    A.within([H[0], H[1] - 2.3, H[2]], () => {
      A.lathe('patina', [[0.02, -0.5], [0.14, -0.4], [0.2, 0], [0.12, 0.3], [0.05, 0.42]], 12, [0, 0, 0], { solid: false });
      for (const s of [-1, 1]) { A.tube('patina', [[0, 0, 0], [s * 1.1, 0.24, 0], [s * 2.4, 0.1, 0], [s * 3.1, 0.12, 0], [s * 3.25, 0.4, 0], [s * 3.0, 0.5, 0]], 0.11, 9, 30); }
      A.slab('patina', [[-0.1, 0.1], [0.1, 0.1], [0.02, 1.5], [-0.02, 1.5]], 0.06, [0, 0, 0]);
    }, [0, 0.5, tilt]);
    for (const s of [-1, 1]) {
      const c = Math.cos(0.5), e = [H[0] + s * 3.1 * c * Math.cos(tilt), H[1] - 2.2 + s * 3.1 * Math.sin(tilt), H[2] - s * 3.1 * Math.sin(0.5)], drop = 5.6, R = 1.25, py = e[1] - drop;
      for (let k = 0; k < 3; k++) { const [px, pz] = polar(e[0], e[2], R * 0.96, k / 3 * TAU + 0.4); A.chain('patina', [e[0], e[1] - 0.1, e[2]], [px, py + 0.05, pz], 0.05, 0.34, 0.038); }
      A.lathe('statue', [[0.02, -0.62], [0.5, -0.55], [0.95, -0.3], [R, 0.05], [R + 0.08, 0.1], [R - 0.04, 0.1], [0.9, -0.24], [0.45, -0.46], [0.02, -0.52]], 30, [e[0], py, e[2]], { solid: false });
      if (s < 0) { A.skin('earth', 18, 4, (u, v) => { const a = -u * TAU, q = v * 1.05; return [e[0] + Math.sin(a) * q, py - 0.02 + 0.35 * (1 - v * v) + 0.06 * Math.sin(a * 4) * v, e[2] + Math.cos(a) * q]; }, { flip: true }); for (let k = 0; k < 5; k++) A.bar('deadwood', [e[0] + (r() - 0.5), py + 0.2, e[2] + (r() - 0.5)], [e[0] + (r() - 0.5) * 2.2, py + 1.2 + r(), e[2] + (r() - 0.5) * 2.2], 0.04, 4, { r2: 0.01 }); }
    }
  });
  // The islet it has made: fallen plates lying in the shallows, a scaffold left against its side.
  const P = (x, y, z) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(M); return [v.x, v.y, v.z]; };
  for (const [x, z, a, l] of [[70.5, -4.2, 0.4, 0.5], [68.8, -13.6, 1.4, -0.35], [72.4, -19.5, 2.3, 0.3], [83.5, 0.5, 0.9, -0.5], [67.2, -8.8, 0.2, 0.2]]) A.within([x, WATER + 0.1, z], () => { A.skin('statue', 8, 6, (u, v) => { const X = (u - 0.5) * 3.2, Z = (v - 0.5) * 2.4; return [X, 0.55 - X * X * 0.24 + 0.08 * Math.sin(Z * 3 + X * 2), Z]; }, { flip: true }); for (const k of [-1.1, 1.1]) A.bar('patina', [k, 0.28, -1.2], [k, 0.28, 1.2], 0.05, 5); }, [l * 0.5, a, l]);
  const foot = P(0, 0, 0), sx = foot[0] + 1.0, sz = foot[2] + 8.6;
  for (let i = 0; i < 3; i++) for (const dz of [0, 1.7]) A.bar('timberG', [sx - 2.6 + i * 2.6, BED, sz + dz], [sx - 2.6 + i * 2.6, 9.4 - (i === 2 ? 2.8 : 0), sz + dz], 0.1, 7, { solid: true });
  for (let k = 0; k < 4; k++) { const y = 1.4 + k * 2.3; for (const dz of [0, 1.7]) A.bar('timberG', [sx - 3.0, y, sz + dz], [sx + (k === 3 ? 0.4 : 3.0), y, sz + dz], 0.075, 6); if (k !== 1) for (let q = 0; q < 6; q++) A.box('timberG', [k === 3 ? 2.9 : 5.6, 0.05, 0.24], [sx - (k === 3 ? 1.4 : 0), y + 0.1, sz + 0.12 + q * 0.29], { solid: false }); A.bar('timberG', [sx - 2.6, y - 1.2, sz], [sx, y + 1.0, sz], 0.05, 5); }
  A.ladder('timberG', sx + 0.9, -0.6, 6.2, sz + 1.95, 0, { off: 0.1 });
  return A.done();
}

/* -------------------------------------------------------------- the dredger */

export function buildDredger(w) {
  const A = new VdWorks(w, 'works-dredger'), D = 0.95;
  A.within([27.5, WATER + 0.05, 72.5], () => {
    // The pontoon: a riveted box, its bow cut by the ladder's well, rubbing strakes, a deck of plate.
    const hx = 11, hz = 3.9, dk = D;
    A.slab('rusted', [[-hx, dk], [-hx, -0.9], [-hx + 1.8, -1.9], [hx - 2.4, -1.9], [hx, -0.5], [hx, dk]], 2.7, [0, 0, -hz + 1.35]); A.slab('rusted', [[-hx, dk], [-hx, -0.9], [-hx + 1.8, -1.9], [hx - 2.4, -1.9], [hx, -0.5], [hx, dk]], 2.7, [0, 0, hz - 1.35]);
    A.box('rusted', [10, 2.6, 2.6], [-5.9, -0.4, 0]);
    for (const s of [-1, 1]) { A.box('timberG', [hx * 2 + 0.2, 0.24, 0.16], [0, dk - 0.2, s * (hz + 0.06)], { solid: false }); for (let x = -hx + 0.6; x < hx; x += 1.45) { A.box('gearRust', [0.05, 1.9, 0.02], [x, -0.1, s * (hz + 0.005)], { solid: false }); for (const e of [-0.07, 0.07]) A.rivets('gearRust', [x + e, -0.8, s * hz], [x + e, 0.6, s * hz], 0.17, 0.02, [0, 0, s]); } for (let k = 0; k < 5; k++) A.within([-8.5 + k * 4.2, -0.05, s * (hz + 0.24)], () => A.cyl('rubber', 0.38, 0.38, 0.2, 16, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], bevel: 0.04, solid: false })); }
    A.box('gearRust', [hx * 2 - 0.1, 0.04, hz - 1.3 - 0.05], [0, dk + 0.01, -hz + 1.34], { solid: false }); A.box('gearRust', [hx * 2 - 0.1, 0.04, hz - 1.35], [0, dk + 0.01, hz - 1.34], { solid: false });
    A.rail('gearRust', [[-hx + 0.1, dk, -hz + 0.12], [hx - 0.1, dk, -hz + 0.12]], { step: 1.7 }); A.rail('gearRust', [[-hx + 0.1, dk, hz - 0.12], [-2.2, dk, hz - 0.12]], { step: 1.7 }); A.rail('gearRust', [[-hx + 0.1, dk, -hz + 0.12], [-hx + 0.1, dk, hz - 0.12]], { step: 1.7 });
    /* The bucket ladder: a girder from the tumbler on the frame down through the well to the bed, the endless chain of buckets round it. */
    const T = [0.6, 8.2, 0], B = [14.6, -1.3, 0], L = dist3(T, B), u = [(B[0] - T[0]) / L, (B[1] - T[1]) / L, 0], n = [-u[1], u[0], 0], R = 0.82, P = (s, o) => [T[0] + u[0] * s + n[0] * o, T[1] + u[1] * s + n[1] * o, 0];
    for (const z of [-0.42, 0.42]) { const Z = p => [p[0], p[1], z]; for (const o of [-0.5, 0.42]) A.beam('gearRust', Z(P(0.6, o)), Z(P(L - 0.4, o)), [0.12, 0.16], { solid: o > 0 }); for (let k = 0; k < 13; k++) { const a = 0.6 + k * (L - 1) / 13, b = a + (L - 1) / 13; A.beam('gearRust', Z(P(a, k % 2 ? 0.42 : -0.5)), Z(P(b, k % 2 ? -0.5 : 0.42)), [0.07, 0.09], { solid: false }); A.beam('gearRust', Z(P(a, -0.5)), Z(P(a, 0.42)), [0.07, 0.07], { solid: false }); } }
    for (const [p, q] of [[P(0, 0), R], [P(L, 0), R]]) { for (const z of [-0.36, 0.36]) A.cyl('gearIron', q, q, 0.1, 6, [p[0], p[1], z], { rot: [Math.PI / 2, 0, 0], solid: false }); A.cyl('gearIron', q * 0.78, q * 0.78, 0.66, 6, [p[0], p[1], 0], { rot: [Math.PI / 2, 0, 0], solid: false }); A.cyl('steelBright', 0.12, 0.12, 2.0, 12, [p[0], p[1], 0], { rot: [Math.PI / 2, 0, 0], solid: false }); }
    const mud = A.boxes.length, N = 38, half = Math.PI * R, loop = 2 * L + 2 * half;
    for (let i = 0; i < N; i++) {
      const s = i / N * loop, up = Math.atan2(u[1], u[0]); let p, a;
      if (s < L) { p = P(s, R + 0.06); a = up; } else if (s < L + half) { const t = (s - L) / half * Math.PI; p = [B[0] + n[0] * Math.cos(t) * R + u[0] * Math.sin(t) * R, B[1] + n[1] * Math.cos(t) * R + u[1] * Math.sin(t) * R, 0]; a = up - t; } else if (s < 2 * L + half) { const q = 2 * L + half - s, sag = 0.5 * Math.sin(q / L * Math.PI); p = P(q, -R - sag); a = up + Math.PI; } else { const t = (s - 2 * L - half) / half * Math.PI; p = [T[0] - n[0] * Math.cos(t) * R - u[0] * Math.sin(t) * R, T[1] - n[1] * Math.cos(t) * R - u[1] * Math.sin(t) * R, 0]; a = up + Math.PI - t; }
      A.within([p[0], p[1], 0], () => {
        for (const z of [-0.3, 0.3]) A.box('gearRust', [loop / N * 1.12, 0.13, 0.06], [0, -0.02, z], { solid: false });
        if (i % 2) { A.cyl('gearIron', 0.07, 0.07, 0.8, 8, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], solid: false }); return; }
        // A bucket: a scoop with its cutting lip forward, open on its leading side.
        A.skin('gearRust', 10, 5, (q, v) => { const t = mix(-1.45, 1.45, q), k = mix(0.62, 1, v); return [mix(-0.42, 0.4, v), 0.1 + Math.cos(t) * 0.58 * k, Math.sin(t) * 0.52 * k]; }); A.slab('gearRust', Array.from({ length: 11 }, (_, k) => { const t = mix(-1.45, 1.45, k / 10); return [Math.sin(t) * 0.33, 0.1 + Math.cos(t) * 0.36]; }), 0.03, [-0.41, 0, 0], { ry: Math.PI / 2 });
      }, [0, 0, a]);
    }
    A.boxes.length = mud;       // the lowest of them are in the clay, as they should be
    /* The frame the ladder hangs from, its hoist, the hopper and the chutes. */
    for (const s of [-1, 1]) { A.lattice('gearRust', [-2.6, dk, s * 2.3], [0.4, 9.0, s * 1.05], 0.7, 0.5, { n: 8, chord: 0.11, brace: 0.03 }); A.lattice('gearRust', [3.4, dk, s * 2.3], [0.9, 9.0, s * 1.05], 0.7, 0.5, { n: 8, chord: 0.11, brace: 0.03 }); A.joist('gearRust', [-3.0, 5.0, s * 1.75], [3.0, 5.0, s * 1.75], 0.3, 0.2, 0.03); }
    A.box('gearRust', [2.6, 0.16, 3.2], [0.6, 9.1, 0]); A.rail('gearRust', [[-0.6, 9.18, -1.5], [1.8, 9.18, -1.5], [1.8, 9.18, 1.5], [-0.6, 9.18, 1.5]], { close: true, step: 1.2 });
    A.within([0.55, 8.2, 1.75], () => { A.gear('gearIron', 1.25, 44, 0.18, { spokes: 6 }); }); A.within([-0.9, 7.35, 1.75], () => A.gear('gearIron', 0.42, 14, 0.2, { spokes: 0 }));
    for (const s of [-1, 1]) { A.within([-0.5, 6.4, s * 1.2], () => { A.skin('gearRust', 6, 8, (q, v) => { const t = mix(-Math.PI / 2, Math.PI / 2, q); return [Math.sin(t) * 0.55 - v * 1.6, -Math.cos(t) * 0.45 - v * 2.3, s * v * 4.6]; }); for (const v of [0.05, 0.5, 0.97]) A.within([-v * 1.6, -v * 2.3, s * v * 4.6], () => A.ring('gearRust', 0, 0, 0, 0.56, 0.035, { n: 12, a0: Math.PI / 2, a1: Math.PI * 1.5 }), [-Math.PI / 2, 0, 0]); }); A.bar('gearRust', [0.4, 9.0, s * 1.05], [-1.9, 4.3, s * 5.2], 0.022, 4); }
    // The bow gantry: an A-frame, its sheaves, the wire to the ladder's foot.
    for (const s of [-1, 1]) { A.beam('gearRust', [9.8, dk, s * 2.9], [10.4, 7.0, s * 0.9], [0.24, 0.24]); A.beam('gearRust', [6.6, dk, s * 2.9], [10.2, 6.8, s * 0.95], [0.16, 0.16]); A.bar('gearRust', [10.4, 7.0, s * 0.8], [1.6, 9.3, s * 0.9], 0.025, 4); }
    A.beam('gearRust', [10.4, 7.05, -1.2], [10.4, 7.05, 1.2], [0.28, 0.3]); for (const z of [-0.4, 0.4]) { A.cyl('gearIron', 0.36, 0.36, 0.1, 18, [10.4, 6.7, z], { rot: [Math.PI / 2, 0, 0], solid: false }); A.bar('rope', [10.55, 6.4, z], [P(L - 2.2, 0.6)[0], P(L - 2.2, 0.6)[1], z], 0.022, 5); }
    /* The deckhouse: engine room with its round lights, the wheelhouse on it, the funnel, vents, a lamp-less mast. */
    A.at(-6.6, dk, 0, 0, () => {
      A.box('gearGreen', [6.2, 2.5, 4.6], [0, 1.25, 0], { c: 0.05 }); A.box('gearRust', [6.6, 0.1, 5.0], [0, 2.55, 0], { solid: false });
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) A.within([-2.2 + k * 1.45, 1.55, s * 2.3], () => { A.cyl('slit', 0.26, 0.26, 0.03, 18, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], solid: false }); A.within([0, 0, s * 0.03], () => A.ring('brass', 0, 0, 0, 0.29, 0.04, { n: 18 }), [Math.PI / 2, 0, 0]); });
      A.box('gearGreen', [2.6, 2.1, 3.0], [1.3, 3.65, 0], { c: 0.04 }); A.box('gearRust', [3.2, 0.09, 3.6], [1.3, 4.75, 0], { solid: false });
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) A.box('slit', [0.62, 0.8, 0.02], [0.5 + k * 0.8, 4.0, s * 1.51], { solid: false }); for (let k = 0; k < 3; k++) A.box('slit', [0.02, 0.8, 0.76], [2.61, 4.0, -0.95 + k * 0.95], { solid: false });
      A.lathe('gearRust', [[0.62, 2.6], [0.62, 2.9], [0.5, 3.0], [0.5, 8.2], [0.56, 8.25], [0.56, 8.5], [0.44, 8.5], [0.42, 6]], 20, [-1.7, 0, 0]); A.cyl('gearRed', 0.515, 0.515, 0.9, 20, [-1.7, 7.4, 0], { open: true, solid: false }); for (const a of [0.6, 2.7, 4.8]) A.bar('gearRust', [-1.7 + Math.sin(a) * 0.5, 7.6, Math.cos(a) * 0.5], [-1.7 + Math.sin(a) * 2.6, 2.6, Math.cos(a) * 2.2], 0.014, 4);
      for (const [x, z] of [[-2.7, 1.5], [-0.5, -1.7]]) { A.cyl('gearRust', 0.16, 0.18, 0.9, 12, [x, 3.0, z], { solid: false }); A.tube('gearRust', [[x, 3.4, z], [x, 3.75, z], [x + 0.2, 3.95, z], [x + 0.42, 3.95, z]], 0.22, 12, 14); }
      A.ladder('gearRust', -2.2, 0, 2.55, 2.42, 0, { off: 0.08 });
    });
    for (const [x, z] of [[-10.2, 3.2], [-10.2, -3.2]]) { A.cyl('gearRust', 0.24, 0.24, 13, 12, [x, 2.4, z], {}); A.box('gearRust', [0.8, 0.5, 0.8], [x, dk + 0.25, z]); }
    // Winches on the fore deck, wire on their drums, bollards, a chain down to the anchor.
    for (const s of [-1, 1]) A.at(6.0, dk, s * 2.7, 0, () => { for (const e of [-0.55, 0.55]) A.box('gearGreen', [0.9, 0.9, 0.09], [0, 0.45, e], { c: 0.02, solid: e > 0 }); A.cyl('rope', 0.3, 0.3, 0.9, 16, [0, 0.62, 0], { rot: [Math.PI / 2, 0, 0], solid: false }); A.within([0, 0.62, 0.68], () => A.gear('gearIron', 0.48, 26, 0.08, { spokes: 5 })); });
    for (const x of [-9.4, 4.4, 8.6]) for (const s of [-1, 1]) for (const e of [-0.22, 0.22]) A.lathe('gearIron', [[0.13, 0], [0.11, 0.1], [0.1, 0.42], [0.15, 0.48], [0.13, 0.54], [0.01, 0.56]], 12, [x + e, dk, s * 3.4], { solid: false });
    A.chain('rusted', [10.6, 0.6, -2.4], [12.2, -0.35, -3.8], 0.25, 0.24, 0.03);
  }, [0.055, -0.22, 0.03]);
  // Spoil it cast on its last day: two banks of clay either side, reeds' roots in them.
  for (const [x, z, a, b, h] of [[23.5, 80.2, 6.5, 2.0, 1.5], [31.5, 63.6, 4.4, 1.4, 0.9]]) A.skin('earth', 32, 9, (u, v) => { const t = -u * TAU, k = 1 + 0.13 * Math.sin(t * 3 + x) + 0.07 * Math.sin(t * 7); return [x + Math.sin(t) * a * v * k, WATER - 0.35 + h * (1 - v ** 1.6) * (1 + 0.16 * Math.sin(t * 4 + v * 6)), z + Math.cos(t) * b * v * k]; }, { flip: true, solid: false });
  return A.done();
}

/* ------------------------------------------------------------ the quay */

export function buildQuay(w) {
  const A = new VdWorks(w, 'works-quay'), y = 0.35, X = 51.7, Z = 53.8;
  // A crib of squared logs filled with stone, boarded over.
  const [x0, x1, z0, z1] = [48.6, 56.4, 49.2, 58.0];
  for (let k = 0; k < 9; k++) { const yy = -2.5 + k * 0.32; if (k % 2) for (const z of [z0 + 0.15, (z0 + z1) / 2, z1 - 0.15]) A.beam('pileG', [x0 - 0.2, yy, z], [x1 + 0.2, yy, z], [0.3, 0.3], { solid: k === 7 }); else for (const x of [x0 + 0.15, (x0 + x1) / 2, x1 - 0.15]) A.beam('pileG', [x, yy, z0 - 0.2], [x, yy, z1 + 0.2], [0.3, 0.3], { solid: k === 8 }); }
  A.span('stoneG', x0 + 0.4, x1 - 0.4, BED, 0.05, z0 + 0.4, z1 - 0.4); A.deck('timberG', x0 - 0.1, x1 + 0.1, z0 - 0.1, z1 + 0.1, y, { w: 0.24 });
  for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1], [x0, 53.6], [x1, 53.6]]) A.pile(x, z, BED, 1.25, 0.2);
  /* ---- the crane: a post on a turntable, a jib, two treadwheels a man walked in, a copper hood over them. */
  A.at(X, y, Z, -0.83, () => {        // +z of this frame: along the jib, out over the barge
    A.cyl('gearIron', 1.5, 1.6, 0.16, 28, [0, 0.08, 0]); for (const s of [-1, 1]) A.beam('timberDark', [s * 0.95, 0.34, -3.4], [s * 0.95, 0.34, 1.6], [0.32, 0.36], { c: 0.02 }); for (const z of [-3.2, -0.6, 1.4]) A.beam('timberDark', [-1.2, 0.34, z], [1.2, 0.34, z], [0.3, 0.3], { solid: false });
    for (const s of [-1, 1]) { A.beam('timberDark', [s * 0.95, 0.5, 0.9], [s * 0.4, 6.4, 0.3], [0.3, 0.32], { c: 0.02 }); A.beam('timberDark', [s * 0.95, 0.5, -3.1], [s * 0.4, 6.2, 0.1], [0.24, 0.26], { c: 0.02 }); A.beam('timberDark', [s * 0.42, 1.3, 1.1], [s * 0.18, 8.6, 6.6], [0.26, 0.32], { c: 0.02 }); A.bar('rusted', [s * 0.4, 6.4, 0.3], [s * 0.2, 8.5, 6.5], 0.03, 6); A.beam('timberDark', [s * 0.6, 3.6, 0.7], [s * 0.32, 4.6, 3.5], [0.16, 0.18], { solid: false }); }
    A.beam('timberDark', [-0.75, 6.45, 0.2], [0.75, 6.45, 0.2], [0.34, 0.36], { c: 0.02 }); for (const t of [0.35, 0.7]) A.beam('timberDark', [-0.36, mix(1.3, 8.6, t), mix(1.1, 6.6, t)], [0.36, mix(1.3, 8.6, t), mix(1.1, 6.6, t)], [0.14, 0.16], { solid: false });
    for (const z of [6.55]) { A.cyl('gearIron', 0.34, 0.34, 0.14, 20, [0, 8.6, z], { rot: [0, 0, Math.PI / 2], solid: false }); A.cyl('gearIron', 0.05, 0.05, 0.7, 8, [0, 8.6, z], { rot: [0, 0, Math.PI / 2], solid: false }); }
    // The wheels: rims, floorboards, spokes; the windlass between them.
    for (const s of [-1, 1]) A.within([s * 1.75, 2.75, -1.75], () => {
      for (const e of [-0.48, 0.48]) { for (let i = 0; i < 20; i++) { const a0 = i / 20 * TAU, a1 = (i + 1) / 20 * TAU; A.beam('timberG', [e, Math.sin(a0) * 2.1, Math.cos(a0) * 2.1], [e, Math.sin(a1) * 2.1, Math.cos(a1) * 2.1], [0.09, 0.26], { solid: false }); } for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.2; for (const o of [-0.2, 0.2]) A.beam('timberG', [e, Math.sin(a) * 0.1 + Math.cos(a) * o, Math.cos(a) * 0.1 - Math.sin(a) * o], [e, Math.sin(a) * 2.05 + Math.cos(a) * o, Math.cos(a) * 2.05 - Math.sin(a) * o], [0.09, 0.11], { solid: false }); } }
      for (let i = 0; i < 44; i++) { const a = (i + 0.5) / 44 * TAU; A.box('timberG', [0.94, 0.035, 0.27], [0, Math.sin(a) * 1.98, Math.cos(a) * 1.98], { rot: [-a + Math.PI / 2, 0, 0], solid: false }); if (i % 2) A.box('timberDark', [0.9, 0.05, 0.04], [0, Math.sin(a) * 1.93, Math.cos(a) * 1.93], { rot: [-a + Math.PI / 2, 0, 0], solid: false }); }
      A.boxes.push(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...A.world([0, 0, 0])), new THREE.Vector3(1, 3, 1)));
    });
    A.cyl('timberDark', 0.2, 0.2, 4.7, 14, [0, 2.75, -1.75], { rot: [0, 0, Math.PI / 2], solid: false }); for (let k = 0; k < 7; k++) A.within([-0.3 + k * 0.1, 2.75, -1.75], () => A.ring('rope', 0, 0, 0, 0.23, 0.04, { n: 16 }), [0, 0, Math.PI / 2]);
    A.bar('rope', [0, 2.98, -1.6], [0, 6.85, 0.3], 0.03, 6); A.bar('rope', [0, 6.85, 0.3], [0, 8.95, 6.5], 0.03, 6); A.bar('rope', [0, 8.6, 6.9], [0, 4.5, 6.9], 0.03, 6);
    A.copperGable([-2.5, 2.5, -4.1, 0.4], 5.0, 1.3, { axis: 'z', over: 0.25, rafters: 0.7 }); for (const s of [-1, 1]) for (const z of [-3.9, 0.1]) A.beam('timberDark', [s * 2.45, 0.1, z], [s * 2.45, 5.1, z], [0.18, 0.18]); for (const s of [-1, 1]) A.beam('timberDark', [s * 2.45, 5.05, -4.2], [s * 2.45, 5.05, 0.5], [0.18, 0.2], { solid: false });
    // The hook, its block, a rope net of casks.
    A.lathe('timberDark', [[0.02, 0], [0.2, 0.05], [0.24, 0.25], [0.2, 0.45], [0.02, 0.5]], 12, [0, 4.1, 6.9], { solid: false }); for (const [x, yy, z, a] of [[-0.35, 1.75, 6.7, 0.4], [0.38, 1.75, 6.9, 1.6], [0, 1.75, 7.45, 2.4], [0.02, 2.5, 7.0, 0.9]]) A.piece('cask', [x, yy, z], a, 0.95, { solid: false });
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, [px, pz] = polar(0, 7.0, 1.0, a), [qx, qz] = polar(0, 7.0, 0.55, a); A.run('rope', [[0, 4.12, 6.9], [px, 2.7, pz], [px, 2.0, pz], [qx, 1.68, qz], [0, 1.62, 7.0]], 0.016, 4); } for (const [yy, q] of [[2.05, 1.0], [2.5, 1.02], [3.0, 0.78], [3.5, 0.42]]) A.ring('rope', 0, yy, 7.0, q, 0.013, { n: 16, seg: 4 });
  });
  for (const [n, x, z, a, s] of [['crate', 55.4, 55.6, 0.2, 1], ['crate', 55.6, 54.7, 0.5, 0.9], ['barrel', 49.6, 50.0, 0.4, 1], ['barrel', 50.5, 49.9, 1.0, 1], ['cask', 49.5, 57.2, 0.6, 1], ['sack', 55.6, 57.1, 1.1, 1], ['sack', 54.9, 57.3, 0.2, 1]]) A.piece(n, [x, y, z], a, s);
  A.coil(51.3, y, 57.2, 0.34, 4); A.coil(49.4, y, 52.0, 0.28, 3);
  /* ---- the barge: a sailing lighter, seventeen metres, leeboards up, her sail brailed to the mast. */
  A.within([44.4, WATER + 0.06, 60.5], () => {
    const L = 17, B = 4.7, at = A.hull(L, B, 2.0, { draft: 0.75, sheer: 0.55, stern: 0.72, strakes: 8, thwarts: 0, seg: 26, deck: 'timber' });
    const dy = 0.95; void at;
    // Hatch with its boards and tarpaulin, deckhouse with a tiny stove pipe, windlass, tiller.
    A.box('timberDark', [2.6, 0.5, 5.6], [0, dy + 0.35, 0.2], { c: 0.03 }); A.skin('canvas', 10, 16, (u, v) => { const x = (u - 0.5) * 3.0, z = 0.2 + (v - 0.5) * 6.0, e = Math.min(1, 6 * Math.min(u, 1 - u)) * Math.min(1, 10 * Math.min(v, 1 - v)); return [x, dy + 0.25 + 0.42 * e + 0.13 * (1 - (2 * u - 1) ** 2) + 0.02 * Math.sin(v * 40 + u * 6), z]; }, { flip: true }); for (const z of [-2.2, -0.6, 1.0, 2.6]) A.run('rope', [[-1.45, dy + 0.2, z], [-1.3, dy + 0.66, z], [0, dy + 0.82, z], [1.3, dy + 0.66, z], [1.45, dy + 0.2, z]], 0.016, 4);
    A.box('gearGreen', [2.8, 1.25, 2.6], [0, dy + 0.65, -5.2], { c: 0.04 }); A.skin('timberG', 6, 2, (u, v) => { const x = (u - 0.5) * 3.2; return [x, dy + 1.5 - 0.22 * (2 * u - 1) ** 2, -5.2 + (v - 0.5) * 3.0]; }, { flip: true }); for (const s of [-1, 1]) for (const z of [-5.8, -4.7]) A.box('slit', [0.02, 0.36, 0.5], [s * 1.41, dy + 0.8, z], { solid: false }); A.bar('gearRust', [0.8, dy + 1.4, -5.8], [0.8, dy + 2.3, -5.8], 0.07, 10); A.cyl('gearRust', 0.13, 0.03, 0.14, 10, [0.8, dy + 2.38, -5.8], { solid: false });
    for (const s of [-1, 1]) A.box('timberDark', [0.2, 0.8, 0.24], [s * 0.75, dy + 0.4, 6.0], { solid: false }); A.cyl('timberDark', 0.2, 0.2, 1.4, 12, [0, dy + 0.6, 6.0], { rot: [0, 0, Math.PI / 2], solid: false }); for (let k = 0; k < 5; k++) A.within([-0.3 + k * 0.13, dy + 0.6, 6.0], () => A.ring('rope', 0, 0, 0, 0.23, 0.045, { n: 14 }), [0, 0, Math.PI / 2]);
    A.beam('timberDark', [0, dy + 0.9, -8.1], [0, dy + 1.15, -5.9], [0.1, 0.12], { solid: false }); A.slab('timberDark', [[-9.7, -0.7], [-8.45, -0.7], [-8.3, 1.4], [-8.9, 1.4]], 0.09, [0, 0, 0], { ry: -Math.PI / 2 });
    for (const s of [-1, 1]) A.within([s * (B / 2 + 0.12), 0.75, 1.6], () => A.slab('timberDark', [[-0.35, 0.5], [0.35, 0.5], [0.95, -1.6], [0.5, -2.0], [-0.5, -2.0], [-0.95, -1.6]].reverse(), 0.09, [0, 0, 0], { ry: Math.PI / 2 }), [s * 0.0 - 0.5, 0, 0]);
    // Mast, sprit, stays with their deadeyes, the brailed sail, a pennant's frayed halyard.
    const m = [0, dy, 3.9], top = [0, 15.2, 3.4]; A.rod('timber', m, top, 0.19, 14, { r2: 0.09 }); A.finial(0, 15.1, 3.4, 0.3, 'pennant'); for (const y2 of [9.6, 12.4]) A.cyl('gearRust', 0.17, 0.17, 0.14, 12, [0, y2, mix(3.9, 3.4, (y2 - dy) / (15.2 - dy))], { solid: false });
    A.rod('timber', [0.25, 2.1, 3.5], [0.9, 13.6, -3.4], 0.12, 10, { r2: 0.06 });
    for (const s of [-1, 1]) for (const z of [2.6, 3.4, 4.2]) { A.bar('rope', [s * 0.12, 12.3, 3.5], [s * 2.2, dy + 0.55, z], 0.02, 5); for (const q of [0.3, 0.72]) A.cyl('timberDark', 0.085, 0.085, 0.06, 10, [s * 2.19 - s * q * 0.1, dy + 0.0 + q, z], { rot: [0, 0, Math.PI / 2], solid: false }); }
    for (let k = 1; k < 14; k++) { const t = k / 15; for (const s of [-1, 1]) A.bar('rope', mix3([s * 2.2, dy + 0.55, 2.6], [s * 0.12, 12.3, 3.5], t), mix3([s * 2.2, dy + 0.55, 4.2], [s * 0.12, 12.3, 3.5], t), 0.011, 4); }
    A.bar('rope', [0, 14.6, 3.45], [0, dy + 1.3, 8.7], 0.022, 5); A.bar('rope', [0.9, 13.5, -3.4], [0.9, dy + 0.6, -7.6], 0.016, 4);
    A.skin('sail', 40, 34, (u, v) => { const a = u * TAU, yv = mix(2.7, 12.6, v), swell = (0.26 + 0.13 * Math.sin(v * Math.PI)) * (1 - 0.38 * Math.abs(Math.sin(v * Math.PI * 5)) ** 10), z = mix(3.9, 3.45, v) - 0.42 - 0.25 * Math.sin(v * Math.PI); const f = 1 + 0.34 * pleat(a * 6 + v * 5); return [0.05 + Math.cos(a) * swell * 0.62 * f, yv, z + Math.sin(a) * swell * f]; }, { flip: true }); for (let k = 0; k < 6; k++) { const v = (k + 0.5 - 0.5) / 5; A.ring('rope', 0.05, mix(2.7, 12.6, v), mix(3.9, 3.45, v) - 0.3, 0.42, 0.02, { n: 14 }); }
    A.skin('sail', 12, 30, (u, v) => { const p = mix3([0.05, 12.2, 2.9], [0.86, 13.0, -2.9], v), d = u * (0.55 + (1 - v) * 1.1 + 0.18 * Math.sin(v * 23)); return [p[0] + 0.16 * u * pleat(v * 34 + u * 2), p[1] - d - 0.12, p[2] - u * 0.25]; });
    for (const z of [-7.0, 7.2]) A.cable('rope', [2.0, dy + 0.35, z], [4.6, 1.0, z > 0 ? -1.2 : -10.2], 0.45, 0.028, 12);
  }, [0.012, 0.03, -0.022]);
  // A skiff astern on a painter, oars across her; another drawn up on the crib.
  A.within([50.2, WATER + 0.02, 66.4], () => { A.hull(4.2, 1.45, 0.62, { stern: 0.7, thwarts: 3 }); for (const s of [-1, 1]) A.rod('timber', [s * 0.35, 0.32, -1.7], [s * 0.1, 0.42, 1.5], 0.024, 6); A.box('timber', [0.14, 0.02, 0.6], [0.36, 0.31, -1.75], { solid: false }); }, [0, 0.9, 0.02]);
  A.within([55.0, WATER + 0.02, 70.6], () => A.hull(5.2, 1.7, 0.75, { stern: 0, thwarts: 4 }), [0.02, 2.3, -0.04]);
  A.pile(47.6, 70.4, BED, 1.3, 0.17); A.pile(53.0, 67.6, BED, 1.1, 0.16); A.cable('rope', [52.9, 0.9, 67.5], [51.8, 0.1, 67.6], 0.12, 0.018, 8);
  return A.done();
}

/* ------------------------------------------------------------ the huts */

function hut(A, x, z, yaw, wx, wz, y, h, { porch = 1.4, chimney = true } = {}) {
  A.at(x, 0, z, yaw, () => {
    for (const px of [-wx / 2, 0, wx / 2]) for (const pz of [-wz / 2, wz / 2, wz / 2 + porch]) A.pile(px, pz, BED, y + (pz > wz / 2 ? 0.95 : 0), 0.13);
    for (const s of [-1, 1]) { A.beam('timberG', [s * wx / 2 + 0.08 * s, -1.6, -wz / 2], [s * wx / 2 + 0.08 * s, y - 0.3, wz / 2], [0.07, 0.14], { solid: false }); A.beam('timberG', [-wx / 2, s > 0 ? y - 0.3 : -1.6, wz / 2 + 0.12], [wx / 2, s > 0 ? -1.6 : y - 0.3, wz / 2 + 0.12 + s * 0.05], [0.14, 0.07], { solid: false }); }
    for (const pz of [-wz / 2, wz / 2, wz / 2 + porch]) A.beam('timberG', [-wx / 2 - 0.25, y - 0.2, pz], [wx / 2 + 0.25, y - 0.2, pz], [0.18, 0.2]);
    A.deck('timberG', -wx / 2 - 0.2, wx / 2 + 0.2, -wz / 2 - 0.15, wz / 2 + porch + 0.1, y, { gone: 0.03 });
    // Walls of lapped boards on a frame, the gables boarded upright; a door, two small windows, patches.
    A.span('slit', -wx / 2 + 0.06, wx / 2 - 0.06, y, y + h, -wz / 2 + 0.06, wz / 2 - 0.06);
    for (const [cx, cz, a, L] of [[0, wz / 2, 0, wx], [0, -wz / 2, Math.PI, wx], [wx / 2, 0, Math.PI / 2, wz], [-wx / 2, 0, -Math.PI / 2, wz]]) A.at(cx, y, cz, a, () => { const n = Math.round(h / 0.2), door = cz > 0 && cx === 0; for (let k = 0; k < n; k++) { const yy = (k + 0.5) * h / n; for (const [u, v] of door && yy < 1.95 ? [[-L / 2, -0.52], [0.52, L / 2]] : [[-L / 2, L / 2]]) { if (A.rnd() < 0.03) continue; A.box('timberG', [v - u + 0.03, h / n + 0.035, 0.03], [(u + v) / 2, yy, 0.025], { rot: [0.12, 0, (A.rnd() - 0.5) * 0.008], solid: false }); } } for (const s of [-1, 1]) A.box('timberDark', [0.13, h, 0.1], [s * L / 2, h / 2, 0.03], { solid: false }); });
    A.at(0, y, wz / 2, 0, () => { A.door(0, 0, 0.0, 0, 0.92, 1.85, { key: 'gearGreen', frame: 'timberDark', light: false }); if (wx > 3.4) A.window(wx * 0.33, 1.35, 0.05, 0, 0.5, 0.6, { frame: 'timberDark', ny: 2, hood: false }); });
    A.window(wx / 2 + 0.05, y + 1.35, 0, Math.PI / 2, 0.6, 0.6, { frame: 'timberDark', ny: 2, hood: false }); A.window(-wx / 2 - 0.05, y + 1.35, 0, -Math.PI / 2, 0.6, 0.6, { frame: 'timberDark', ny: 2, hood: false });
    const rise = wz * 0.42; for (const s of [-1, 1]) A.slab('timberG', [[-wz / 2, 0], [wz / 2, 0], [0, rise]], 0.07, [s * wx / 2, y + h, 0], { ry: Math.PI / 2 });
    // The roof: split shingles in courses, a few slipped; copper on the ridge; net weights along the eaves.
    for (const s of [-1, 1]) { const run = Math.hypot(wz / 2 + 0.4, rise * (1 + 0.8 / wz)), rows = Math.round(run / 0.27), cols = Math.round((wx + 0.9) / 0.24); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { if (A.rnd() < 0.025) continue; const t = (j + 0.5) / rows, zz = s * mix(wz / 2 + 0.42, 0.0, t), yy = y + h + mix(-0.4 * rise / (wz / 2), rise, t) + 0.075, a = Math.atan2(rise, wz / 2); A.box('timberG', [0.225, 0.022, 0.4], [-wx / 2 - 0.45 + (i + 0.5 + (j % 2) * 0.5 - 0.25) * 0.24, yy + (A.rnd() - 0.5) * 0.015, zz], { rot: [s * (a - 0.09), (A.rnd() - 0.5) * 0.05, 0], solid: false }); } A.slope([-wx / 2 - 0.4, y + h - 0.4 * rise / (wz / 2), s * (wz / 2 + 0.4)], [wx / 2 + 0.4, y + h - 0.4 * rise / (wz / 2), s * (wz / 2 + 0.4)], [wx / 2 + 0.4, y + h + rise, 0], [-wx / 2 - 0.4, y + h + rise, 0], { key: 'gearRust', gap: 3, laps: 0 }); }
    A.bar('roof', [-wx / 2 - 0.5, y + h + rise + 0.1, 0], [wx / 2 + 0.5, y + h + rise + 0.1, 0], 0.09, 6);
    if (chimney) { A.bar('gearRust', [wx * 0.28, y + h + 0.3, -wz * 0.2], [wx * 0.28, y + h + rise + 1.0, -wz * 0.2], 0.09, 10); A.cyl('gearRust', 0.18, 0.03, 0.18, 10, [wx * 0.28, y + h + rise + 1.12, -wz * 0.2], { solid: false }); }
    A.run('timberG', [[-wx / 2, y + 0.9, wz / 2 + porch], [wx / 2, y + 0.9, wz / 2 + porch]], 0.04, 6);
  });
}

export function buildHuts(w) {
  const A = new VdWorks(w, 'works-huts');
  hut(A, 50.4, 34.4, Math.PI + 0.2, 4.4, 3.4, 1.1, 2.2, {}); hut(A, 41.6, 38.2, 0.12, 3.6, 3.0, 0.8, 2.05, {}); hut(A, 54.4, 40.0, -Math.PI / 2 + 0.1, 3.0, 2.8, 0.6, 2.0, { chimney: false });
  // Catwalks between them, two boards wide, on crossed poles.
  const walk = (a, b) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(L / 1.9); for (const o of [-0.15, 0.15]) { const nx = -(b[2] - a[2]) / L * o, nz = (b[0] - a[0]) / L * o; for (let i = 0; i < n; i++) { const p = mix3(a, b, i / n), q = mix3(a, b, (i + 1) / n + 0.02); A.beam('timberG', [p[0] + nx, p[1] - (i % 2) * 0.02, p[2] + nz], [q[0] + nx, q[1] - (i % 2) * 0.02, q[2] + nz], [0.27, 0.05].reverse(), { solid: o > 0 }); } } const ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L; for (let i = 1; i < n; i++) { const p = mix3(a, b, i / n); for (const s of [-1, 1]) A.bar('pileG', [p[0] - uz * s * 0.75, BED, p[2] + ux * s * 0.75], [p[0] + uz * s * 0.42, p[1] + 0.85, p[2] - ux * s * 0.42], 0.065, 6, { solid: s > 0 }); A.bar('timberG', [p[0] - uz * 0.35, p[1] - 0.1, p[2] + ux * 0.35], [p[0] + uz * 0.35, p[1] - 0.1, p[2] - ux * 0.35], 0.05, 6); } };
  walk([43.9, 0.75, 38.6], [47.8, 1.0, 37.0]); walk([52.6, 1.0, 37.6], [53.4, 0.62, 38.6]);
  // Net racks: poles in a row, nets hung over the rails in swags; fish split to dry; eel traps; floats; a boat under the big hut's porch.
  const net = (x0, x1, z, y, drop) => { for (let i = 0; i <= 3; i++) { const x = mix(x0, x1, i / 3); A.bar('pileG', [x, BED, z], [x, y + 0.12, z], 0.06, 7, { solid: true }); } A.bar('timberG', [x0 - 0.2, y, z], [x1 + 0.2, y, z], 0.045, 6); const nx = Math.round((x1 - x0) / 0.24), ny = 8, P = (i, j) => { const u = i / nx, v = j / ny; return [mix(x0, x1, u) + 0.06 * Math.sin(v * 5 + u * 9), y - v * drop * (0.72 + 0.28 * Math.abs(Math.sin(u * Math.PI * 3))), z + 0.07 + 0.12 * Math.sin(u * 14 + v * 3) * v]; }; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { if (i < nx && j < ny) { A.bar('rope', P(i, j), P(i + 1, j + 1), 0.006, 3); A.bar('rope', P(i + 1, j), P(i, j + 1), 0.006, 3); } if (j === ny && i % 2 === 0) A.geo('cork', new THREE.SphereGeometry(0.055, 7, 5), new THREE.Matrix4().makeTranslation(...P(i, j)), { solid: false }); } };
  net(38.4, 43.6, 34.2, 2.0, 1.6); net(45.2, 49.6, 41.4, 1.7, 1.4);
  for (let i = 0; i < 12; i++) { const x = 38.7 + i * 0.4; if (i % 5 === 4) continue; A.slab('board', [[-0.05, 0], [0.05, 0], [0.09, -0.16], [0.05, -0.34], [0.08, -0.42], [-0.08, -0.42], [-0.05, -0.34], [-0.09, -0.16]].reverse(), 0.016, [x, 1.96, 34.02], { ry: A.rnd() * 0.6 }); }
  const trap = (x, y, z, yaw) => A.within([x, y, z], () => { for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, P = (r, l) => [Math.cos(a) * r, l, Math.sin(a) * r]; A.run('wicker', [P(0.24, 0), P(0.27, 0.3), P(0.24, 0.7), P(0.12, 1.05), P(0.07, 1.2)], 0.012, 4); } for (const [r, l] of [[0.24, 0], [0.275, 0.3], [0.245, 0.68], [0.13, 1.02]]) A.ring('wicker', 0, l, 0, r, 0.018, { n: 16, seg: 4 }); }, [Math.PI / 2 - 0.06, yaw, 0]);
  trap(49.0, 1.38, 37.0, 0.3); trap(49.7, 1.38, 37.1, 0.5); trap(49.3, 1.84, 37.05, 0.4); trap(42.9, 1.08, 40.3, 1.4); trap(52.4, 1.38, 36.8, 2.2);
  A.within([46.4, WATER + 0.02, 33.0], () => { A.hull(4.6, 1.4, 0.6, { stern: 0, thwarts: 3 }); A.rod('timber', [0.3, 0.3, -1.9], [0.25, 0.36, 2.0], 0.025, 6); }, [0, 1.1, 0.03]); A.within([40.0, WATER + 0.02, 41.8], () => A.hull(3.8, 1.3, 0.55, { stern: 0.7, thwarts: 2 }), [0, 1.62, -0.02]);
  A.piece('barrel', [51.8, 1.1, 36.7], 0.3); A.piece('bucket', [48.6, 1.1, 36.7], 0.3, 1, { solid: false }); A.piece('tub', [40.6, 0.8, 40.3], 0.3, 0.9);
  return A.done();
}

/* ------------------------------------------------------------ the wreck; the south moat */

export function buildWreck(w) {
  const A = new VdWorks(w, 'works-wreck');
  A.within([-14, WATER - 0.2, 63.5], () => {
    // The backbone of a ship lying over on her bilge: keel, stem, sternpost, frames; a run of planking left low on one side.
    const L = 30, half = t => 3.9 * Math.pow(Math.max(0, 1 - Math.abs(t * 2 - 1) ** 2.8), 0.62), D = 5.4, P = (t, v, s, o = 0) => { const h = half(t) + o, w2 = Math.pow(v, 0.5), sheer = 1.6 * (t * 2 - 1) ** 2; return [s * h * w2, -1.2 + sheer * v + (D + (t > 0.9 ? 1.4 : 0)) * v * (0.9 + 0.1 * v), (t - 0.5) * L]; };
    A.beam('pileG', [0, -1.35, -L / 2], [0, -1.35, L / 2 - 1], [0.5, 0.6]); A.run('pileG', [[0, -1.3, L / 2 - 1.2], [0, 0.0, L / 2 + 0.3], [0, 2.4, L / 2 + 1.1], [0, 5.6, L / 2 + 1.5]], 0.3, 7, { solid: true }); A.beam('pileG', [0, -1.3, -L / 2], [0, 5.2, -L / 2 - 1.0], [0.42, 0.5]);
    const N = 25; for (let i = 1; i < N; i++) for (const s of [-1, 1]) { const t = i / N, gone = (s > 0 ? [0.55, 1.0, 0.8, 1.0, 1.0, 0.7, 1.0][i % 7] : [0.4, 0.62, 0.5, 0.75, 0.3, 0.66, 0.5][i % 7]), pts = []; for (let k = 0; k <= 7; k++) { const v = k / 7; if (v > gone) break; pts.push(P(t, v, s)); } for (let k = 1; k < pts.length; k++) A.beam('pileG', pts[k - 1], pts[k], [0.3, 0.24], { solid: k === 2 }); }
    for (const [s, v0, v1, a, b] of [[1, 0.12, 0.55, 0.1, 0.78], [1, 0.55, 0.8, 0.3, 0.62], [-1, 0.1, 0.36, 0.16, 0.86]]) { const rows = Math.round((v1 - v0) / 0.055); for (let r = 0; r < rows; r++) { const v = v0 + r * 0.055, t0 = a + A.rnd() * 0.12, t1 = b - A.rnd() * 0.16, n = 12; for (let i = 0; i < n; i++) { const p = P(mix(t0, t1, i / n), v, s, 0.17), q = P(mix(t0, t1, (i + 1) / n), v, s, 0.17); A.beam('timberG', p, q, [0.26, 0.055].reverse(), { solid: false }); } } }
    for (const t of [0.28, 0.44, 0.6]) { const p = P(t, 0.72, 1), q = P(t, 0.5, -1); A.beam('pileG', p, q, [0.3, 0.3]); }
    // Her foremast still stepped, leaning; its yard down across her; shrouds in rags.
    A.rod('timberG', [0, -1.0, 6.5], [0.6, 14.5, 4.4], 0.3, 12, { r2: 0.14 }); A.rod('timberG', [-5.2, 5.6, 7.0], [4.6, 9.4, 4.6], 0.15, 10, { r2: 0.08 }); A.cyl('gearRust', 0.9, 0.7, 0.35, 14, [0.42, 10.2, 5.0], { solid: false });
    for (const [a, b, sg] of [[[0.45, 10.2, 5.0], [3.5, 3.6, 4.0], 0.4], [[0.45, 10.2, 5.0], [3.6, 3.6, 6.6], 0.6], [[0.6, 14.3, 4.4], [0, 5.4, 16.2], 1.2], [[0.45, 10.2, 5.0], [-2.6, 2.2, 5.2], 0.7]]) A.cable('rope', a, b, sg, 0.03, 14);
    A.skin('sail', 9, 9, (u, v) => { const p = mix3([-4.4, 5.9, 6.9], [1.2, 8.05, 5.5], u), e = 2.9 * (0.55 + 0.45 * Math.abs(Math.sin(u * 7.3))) * v; return [p[0] + 0.25 * Math.sin(v * 3 + u * 5) * v, p[1] - 0.1 - e, p[2] + 0.35 * Math.sin(u * 8 + v * 2) * v]; });
    A.within([1.8, 4.9, 13.6], () => { A.lathe('timberDark', [[0.3, -0.6], [0.3, 0.6]], 12, [0, 0, 0], { solid: false }); });
  }, [0.03, 1.24, -0.24]);
  // Her anchor on the bank, its chain; ballast stones; a drowned cannon's breech.
  A.within([-24.5, WATER + 0.25, 58.2], () => { A.rod('gearRust', [0, 0, -1.6], [0, 0, 1.6], 0.11, 10); A.beam('pileG', [-1.3, 0, -1.35], [1.3, 0, -1.35], [0.2, 0.22], { solid: false }); A.tube('gearRust', [[-1.25, 0, 0.75], [-0.8, 0, 1.45], [0, 0, 1.7], [0.8, 0, 1.45], [1.25, 0, 0.75]], 0.1, 8, 24); for (const s of [-1, 1]) A.slab('gearRust', [[-0.3, -0.25], [0.3, -0.25], [0, 0.42]], 0.05, [s * 1.2, 0.02, 0.8], {}); A.ring('gearRust', 0, 0, -1.85, 0.2, 0.04, { n: 14 }); }, [0.25, 0.7, 0.3]);
  A.chain('rusted', [-25.6, -0.15, 56.7], [-20.6, 0.4, 59.4], 0.7, 0.3, 0.035); A.rubble(-9, WATER - 0.1, 60.6, 2.6, 24, { s: 0.42, seed: 31 });
  return A.done();
}

export function buildMoat(w) {
  const A = new VdWorks(w, 'works-moat');
  // The boom: logs chained end to end across the moat, from the acid store's foot to a dolphin of piles.
  let p = [-44.8, 34.6]; for (let i = 0; i < 9; i++) { const a = 0.98 + 0.12 * Math.sin(i * 1.3), q = [p[0] + Math.sin(a) * 2.6, p[1] + Math.cos(a) * 2.6 * (i < 5 ? 0.42 : -0.1)]; A.rod('pileG', [p[0], WATER - 0.08, p[1]], [q[0], WATER - 0.05, q[1]], 0.27, 12); for (const t of [0.12, 0.88]) A.within([mix(p[0], q[0], t), WATER - 0.07, mix(p[1], q[1], t)], () => A.cyl('gearRust', 0.285, 0.285, 0.1, 14, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], open: true, solid: false }), [0, Math.atan2(q[0] - p[0], q[1] - p[1]), 0]); const n = [q[0] + 0.42 * Math.sin(a), q[1] + 0.1]; A.chain('rusted', [q[0], WATER, q[1]], [n[0], WATER, n[1]], 0.08, 0.17, 0.02); p = n; }
  for (let k = 0; k < 5; k++) { const [x, z] = polar(p[0] + 0.7, p[1], 0.5, k / 5 * TAU); A.beam('pileG', [x + (x - p[0] - 0.7) * 1.1, BED, z + (z - p[1]) * 1.1], [x - (x - p[0] - 0.7) * 0.5, 1.9, z - (z - p[1]) * 0.5], [0.28, 0.28], { solid: k === 0 }); } A.cyl('gearRust', 0.48, 0.5, 0.2, 14, [p[0] + 0.7, 1.35, p[1]], { solid: false });
  // The weir: two fences of stakes and wattle running in to a trap.
  for (const s of [-1, 1]) for (let i = 0; i < 22; i++) { const t = i / 22, x = -36 + s * (0.6 + t * 6.5), z = 41.5 + t * 6.2; A.bar('pileG', [x, BED, z], [x + (A.rnd() - 0.5) * 0.1, 0.25 + A.rnd() * 0.4, z], 0.05, 6, { solid: i % 6 === 0 }); if (i) for (let k = 0; k < 4; k++) A.bar('wicker', [x - s * 0.295, WATER - 0.2 + k * 0.17, z - 0.28 + (i + k) % 2 * 0.05], [x, WATER - 0.2 + k * 0.17, z - (i + k) % 2 * 0.05], 0.03, 5); }
  // Three boats, one under and one tied by the foot of the gate; a raft of casks.
  A.within([-20.5, WATER + 0.02, 38.4], () => { A.hull(5.6, 1.75, 0.75, { stern: 0.72, thwarts: 3 }); for (const s of [-1, 1]) A.rod('timber', [s * 0.4, 0.4, -2.0], [s * 0.15, 0.5, 2.0], 0.026, 6); A.coil(0, 0.05, 1.6, 0.24, 3); A.piece('bucket', [0.2, -0.1, -0.5], 0.3, 0.9, { solid: false }); }, [0.02, 1.9, 0.03]);
  A.within([-10.2, WATER - 0.32, 45.6], () => A.hull(5.0, 1.6, 0.7, { stern: 0, thwarts: 2, key: 'pileG', inner: 'pileG' }), [0.16, 0.6, 0.34]);
  A.within([-6.4, WATER + 0.02, 36.4], () => A.hull(4.4, 1.5, 0.62, { stern: 0.7, thwarts: 3 }), [0, 0.35, 0]);
  A.at(-28.5, WATER, 46.6, 0.4, () => { for (let i = 0; i < 8; i++) A.piece('barrel', [(i % 4) * 0.95 - 1.4, -0.12, (i > 3 ? 1 : -1) * 0.85], 0, 0.9, { rot: [Math.PI / 2, 0, 0], solid: i === 0 }); A.deck('timberG', -2.1, 2.1, -1.4, 1.4, 0.72, { w: 0.26, gone: 0.08 }); for (const z of [-1.0, 1.0]) A.beam('timberG', [-2.1, 0.6, z], [2.1, 0.6, z], [0.12, 0.12], { solid: false }); A.piece('crate', [1.0, 0.72, 0.3], 0.3, 0.9, { solid: false }); });
  return A.done();
}
