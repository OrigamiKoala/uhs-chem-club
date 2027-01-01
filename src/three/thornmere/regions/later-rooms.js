/**
 * thornmere/regions/later-rooms.js — The seven rooms that came after the first six of their regions, two each in the Tapped Grove and the Still
 * Pools and one each in the Root Rings, the High Snags and the Green Mire. The host frame and what a room must keep clear are in `stations.js`.
 *
 *   tally house      grove   a square roof on posts, boarded to the waist; above that, every tree's name as a cord of wooden tags
 *   leaning roof     grove   ten logs in a ring, each lying on the next, that hold one another up with nothing under their middle; log-end walls
 *   pane house       pools   one slope of roof over a front wall made wholly of resin panes, where panes are set out in the light
 *   saw shed         pools   sheet iron on king-post trusses over a great log sawn clean through
 *   settling tower   rings   a tank as wide as the room stands on twelve posts and is its roof; two pipes draw off its two layers
 *   iron vault       snags   half a cylinder of ribbed iron on charred sills; bottles, tubes and a burner along its walls
 *   pleated house    mire    fourteen folds, every one the same as the next, joined edge to edge into walls and roof
 */

import * as THREE from 'three';
import { ROOM } from '../site-plan.js';
import { start, finish } from '../stations.js';
import { worksKit, jit, TAU } from '../works/kit.js';
import { labware } from '../../labware.js';
import { log, sheet as plate, bentBeam } from './parts.js';
import { lerp, sheet, cord, slack } from './grove-trunks.js';
import { fan } from './grove-rooms.js';
import { turf } from './moss.js';

const CZ = ROOM.cz, O = [0, 0, 0];
const P = (a, r, y) => [Math.sin(a) * r, y, CZ + Math.cos(a) * r];
const wall = (h, [ax, az], [bx, bz], r = 0.42) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / (r * 1.3))); for (let i = 0; i <= n; i++) h.colliders.push({ lx: ax + (bx - ax) * i / n, lz: az + (bz - az) * i / n, r }); };
/** Colliders round the room at radius `R`, open `gap` radians each side of the door. */
const round = (h, R, gap, r = 0.45) => { const n = Math.ceil((TAU - 2 * gap) * R / (r * 1.3)); for (let i = 0; i <= n; i++) { const a = gap + (TAU - 2 * gap) * i / n; h.colliders.push({ lx: Math.sin(a) * R, lz: CZ + Math.cos(a) * R, r }); } };
const lamps = (k, g, a = 13, b = 8) => { k.lamp(g, -2.75, 4.7, 1.6, { intensity: a }); k.lamp(g, 2.75, 4.7, 5.3, { intensity: b, distance: 13 }); };
/** A frame of its own at `p`, turned by `yaw`. */
/** What stands in a room and is seen only from close by: drawn within `within` metres of it (`userData.detail`). */
const inside = (h, within = 27) => { const o = new THREE.Group(); o.name = 'things'; h.g.add(o); o.userData.detail = { zone: h.g.name, within }; return o; };
const frame = (g, [x, y, z], yaw = 0) => { const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = yaw; g.add(b); return b; };
/** A small squared piece: too small for the eased edges the kit gives a board. Its uvs lie along one plank of the picture. */
function slat(k, g, [x, y, z], mat, p, rot = null) {
  const geo = new THREE.BoxGeometry(x, y, z), uv = geo.attributes.uv, size = [[z, y], [z, y], [x, z], [x, z], [x, y], [x, y]], s = jit(p[0] * 5.7 + p[1] * 13.1 + p[2] * 1.7, 6);
  for (let i = 0; i < uv.count; i++) { const [w, h] = size[i >> 2]; uv.setXY(i, 0.13 + 0.2227 * Math.floor(s * 9) + uv.getX(i) * Math.min(w, 0.2), uv.getY(i) * h + s * 7); }
  return k.add(g, geo, mat, p, rot, false);
}
/** The sawn end of a log: a flat face `r` across its half whose rings run round it, on a short collar of bark `t` deep, facing +z of its frame. */
function logEnd(r, t, seed = 1, n = 7, collar = true) {
  const pos = [0, 0, 0], uv = [0.14, seed], idx = [], col = [1, 1, 1], turn = jit(seed, 11) * TAU, oval = 0.12 * jit(seed, 12), R = i => r * (0.88 + 0.2 * jit(i % n, seed) + oval * Math.cos(i / n * 2 * TAU));
  for (let i = 0; i <= n; i++) { const a = turn + i / n * TAU, q = R(i); pos.push(Math.cos(a) * q, Math.sin(a) * q, -0.008); uv.push(0.32, a * r + seed); col.push(0.62, 0.58, 0.54); }
  for (let i = 0; i < n; i++) idx.push(0, 1 + i, 2 + i);
  if (collar) { const b = pos.length / 3; for (let i = 0; i <= n; i++) { const a = turn + i / n * TAU, q = R(i) * 1.03; for (const z of [-0.008, -t]) { pos.push(Math.cos(a) * q, Math.sin(a) * q, z); uv.push(0.34 + (z < -0.01 ? 0.04 : 0), a * r + seed); col.push(0.3, 0.27, 0.24); } }
  for (let i = 0; i < n; i++) { const c = b + i * 2; idx.push(c, c + 1, c + 2, c + 1, c + 3, c + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/** An open tub of staves with two hoops, `fill` standing in it. */
function tub(k, g, [x, y, z], r, h, fill, { mat = k.M.timber, level = 0.84 } = {}) {
  k.turned(g, [[0, 0], [r * 0.9, 0], [r, h], [r - 0.06, h], [r * 0.9 - 0.06, 0.08], [0, 0.08]], mat, [x, y, z], 22);
  for (const t of [0.18, 0.78]) { const q = lerp(r * 0.9, r, t) + 0.012; k.bar(g, [x, y + h * t - 0.035, z], [x, y + h * t + 0.035, z], q, k.M.rusted, { seg: 22 }); }
  if (fill) k.disc(g, [lerp(r * 0.9, r, level) - 0.07, lerp(r * 0.9, r, level) - 0.07, 0.02, 22], fill, [x, y + h * level, z]);
}

export const LATER_ROOMS = {
  /* ---------------------------------------------------------------- grove */
  *'tally-house'(w, site) {
    const h = start(w, site.id, 'tally-house'), k = worksKit(w), { M, g } = h;
    const X = 7.5, E = 8.75, EY = 4.72, TOP = 9.1, m = (TOP - EY) / E, slope = Math.atan(m), roofAt = r => TOP - m * r;
    // Sixteen posts on blocks, a plate over them, braces up to it.
    const line = [-X, -X / 2 + 0.2, 0, X / 2 - 0.2, X], under = roofAt(X) - 0.34;
    for (let s = 0; s < 4; s++) {
      const b = frame(g, [0, 0, CZ], s * Math.PI / 2), front = s === 0;
      for (const x of line.slice(0, 4)) { if (front && x === 0) continue; k.box(b, [0.27, under, 0.27], M.timberDark, [x, under / 2, X]); k.box(b, [0.46, 0.2, 0.46], M.timberDark, [x, 0.02, X]); }
      k.box(b, [2 * X + 0.5, 0.28, 0.26], M.timberDark, [0, under + 0.06 + (s % 2) * 0.03, X]);
      for (const x of line) for (const e of [-1, 1]) { const to = x + e * 0.95; if (Math.abs(to) > X || front && x === 0) continue; k.spar(b, [x, under - 1.0, X], [to, under - 0.06, X], [0.12, 0.12], M.timberDark, false); }
      // Boarded to the waist, a broad rail on top.
      const runs = front ? [[-X, -2.15], [2.15, X]] : [[-X, X]];
      for (const [a, c] of runs) { const n = Math.round((c - a) / 0.4); for (let i = 0; i < n; i++) { const x = a + (c - a) * (i + 0.5) / n; k.board(b, [(c - a) / n - 0.014, 1.5, 0.05], jit(i + s * 31, 2) < 0.55 ? M.timber : M.timberDark, [x, 0.55 + 0.02 * jit(i, 5), X + 0.1], null, true, 0.5); } k.box(b, [c - a + 0.1, 0.09, 0.36], M.timber, [(a + c) / 2, 1.33, X + 0.02]); wall(h, ...[a, c].map(x => { const q = s * Math.PI / 2; return [x * Math.cos(q) + X * Math.sin(q), CZ - x * Math.sin(q) + X * Math.cos(q)]; })); }
      yield;
      // The roof, one triangle of boards a side, each lapped over the last, cut to the hip.
      const n = 26; for (let i = 0; i < n; i++) {
        const x = -E + (i + 0.5) * 2 * E / n, r0 = Math.max(0.5, Math.abs(x) - 0.08), L = (E + 0.15 * jit(i, s + 3) - r0) / Math.cos(slope), mid = r0 + L * Math.cos(slope) / 2; if (L < 0.35) continue;
        k.board(b, [2 * E / n + 0.05, 0.045, L], jit(i, s + 7) < 0.5 ? M.timber : M.timberDark, [x, roofAt(mid) + 0.05 + (i % 2) * 0.04, mid], [slope, 0, 0], true, 0);
      }
      for (const x of [-5.1, -2.55, 0, 2.55, 5.1]) { const r0 = Math.max(0.3, Math.abs(x)); k.spar(b, [x, roofAt(r0) - 0.1, r0], [x, roofAt(E - 0.4) - 0.1, E - 0.4], [0.12, 0.16], M.timberDark, false); }
      // The hip: a rafter under it and a board on each side over it.
      k.spar(b, [0.15, TOP - 0.16, 0.15], [E - 0.3, roofAt(E - 0.3) - 0.16, E - 0.3], [0.18, 0.22], M.timberDark); k.spar(b, [0.3, roofAt(0.3) + 0.15, 0.3], [E - 0.05, roofAt(E - 0.05) + 0.13, E - 0.05], [0.3, 0.07], M.timber);
      yield;
    }
    k.turned(g, [[0.95, 0], [0.72, 0.36], [0.2, 0.62], [0.06, 0.95], [0, 1.0]], M.rusted, [0, TOP - 0.36, CZ], 16);
    k.box(g, [0.2, 0.2, 2 * X], M.timberDark, [0, under + 0.38, CZ]); k.box(g, [2 * X, 0.2, 0.2], M.timberDark, [0, under + 0.58, CZ]); k.box(g, [0.24, TOP - under - 0.9, 0.24], M.timberDark, [0, (TOP + under) / 2 + 0.1, CZ]);
    // The tallies. A cord for every tree: a knot of iron at the head, a tag for each length of its trunk, and a tag to the side where it forks.
    for (const s of [1, 2, 3]) {
      const b = frame(g, [0, 0, CZ], s * Math.PI / 2);
      for (const [x0, x1] of [[-X, -X / 2 + 0.2], [-X / 2 + 0.2, 0], [0, X / 2 - 0.2], [X / 2 - 0.2, X]]) {
        k.bar(b, [x0, 3.5, X - 0.02], [x1, 3.5, X - 0.02], 0.045, M.timber, { seg: 7 });
        for (let i = 0; i < 6; i++) {
          const x = lerp(x0, x1, (i + 0.72) / 6.4), q = s * 97 + Math.round((x + X) * 11), n = 4 + Math.floor(jit(q, 2) * 4), at = 1 + Math.floor(jit(q, 3) * (n - 2)), z = X - 0.09;
          slat(k, b, [0.012, n * 0.2 + 0.16, 0.012], M.sack, [x, 3.42 - n * 0.1, z]); k.box(b, [0.085, 0.085, 0.03], [M.rusted, M.rusted, M.brass][q % 3], [x, 3.4, z - 0.02], [0, 0, 0.785], false);
          for (let j = 0; j < n; j++) slat(k, b, [0.1, 0.155, 0.022], j % 2 ? M.timber : M.timberDark, [x, 3.24 - j * 0.2, z - 0.012], [0, (jit(q + j, 5) - 0.5) * 0.5, (jit(q + j, 6) - 0.5) * 0.12]);
          const side = jit(q, 7) < 0.5 ? -1 : 1; for (let j = 0; j < 1 + (q % 2); j++) slat(k, b, [0.12, 0.085, 0.02], M.timber, [x + side * (0.12 + j * 0.13), 3.24 - at * 0.2, z - 0.012], [0, 0, side * 0.08]);
        }
      }
      yield;
    }
    // At the back, a slice of each great tree on the ledge, its mark nailed to its middle; under the eaves the reels of cord.
    for (const [i, x] of [-5.9, -4.5, -3.0, 3.0, 4.55, 5.95].entries()) { const r = 0.3 + 0.08 * jit(i, 4), b = frame(g, [x, 1.36 + r, CZ - X + 0.42]); b.rotation.x = -0.14; const q = k.add(b, logEnd(r, 0.1, i + 2, 20), M.sapwood, O); q.name = 'slice'; k.disc(b, [0.07, 0.07, 0.02, 10], [M.rusted, M.brass][i % 2], [0, 0, 0.012], [Math.PI / 2, 0, 0]); }
    const T = CZ - 5.35; k.board(g, [4.6, 0.07, 1.0], M.timber, [0, 0.92, T]); for (const x of [-2.1, 2.1]) { k.box(g, [0.14, 0.9, 0.8], M.timberDark, [x, 0.44, T]); } k.box(g, [4.2, 0.12, 0.1], M.timberDark, [0, 0.4, T]);
    for (let i = 0; i < 9; i++) slat(k, g, [0.1, 0.022, 0.155], i % 2 ? M.timber : M.timberDark, [-1.5 + i * 0.2, 0.968, T + 0.1 + 0.03 * jit(i, 3)], [0, (jit(i, 4) - 0.5) * 0.3, 0]); for (const [x, z] of [[-0.9, 0.28], [-0.9, 0.44], [0.1, -0.1]]) slat(k, g, [0.1, 0.022, 0.13], M.timber, [x, 0.968, T + z]);
    for (const [x, r] of [[1.2, 0.16], [1.65, 0.19]]) { k.bar(g, [x - 0.12, 0.955 + r, T - 0.1], [x + 0.12, 0.955 + r, T - 0.1], r * 0.8, M.sack, { seg: 14 }); for (const e of [-1, 1]) k.disc(g, [r, r, 0.025, 14], M.timberDark, [x + e * 0.13, 0.955 + r, T - 0.1], [0, 0, Math.PI / 2]); }
    h.colliders.push({ lx: 0, lz: T, hw: 2.3, hd: 0.5 });
    k.cask(g, [6.4, 0.5, CZ + 5.9], { r: 0.4, h: 1.0 }); k.cask(g, [5.5, 0.44, CZ + 6.3], { r: 0.34, h: 0.88 }); k.coil(g, [-6.3, 0, CZ + 6.1], 0.36); k.crate(g, [0.9, 0.55, 0.62], [-5.3, 0, CZ + 6.35], 0.1);
    h.colliders.push({ lx: 6.0, lz: CZ + 6.1, r: 0.85 }, { lx: -5.8, lz: CZ + 6.2, r: 0.85 });
    for (const x of [-2.15, 2.15]) k.box(g, [0.26, under, 0.26], M.timberDark, [x, under / 2, CZ + X]);
    lamps(k, g);
    return finish(h);
  },

  *'leaning-roof'(w, site) {
    const h = start(w, site.id, 'leaning-roof'), k = worksKit(w), { M, g } = h;
    const n = 10, R = 8.9, rho = 1.3, r = 0.17, m = 0.47, Y0 = 4.0, run = q => Math.sqrt(Math.max(0, q * q - rho * rho)), yAt = q => Y0 + m * (run(R) - run(q)), da = TAU / n, turn = da / 2;
    // Each log runs from its post past the middle, a little to one side of it, and comes to rest on the next one's back.
    for (let i = 0; i < n; i++) {
      const a = turn + i * da, f = P(a, R, Y0), b = Math.acos(rho / R), t = P(a + b, rho, yAt(rho)), d = [t[0] - f[0], t[1] - f[1], t[2] - f[2]], L = Math.hypot(d[0], d[2]), go = s => [f[0] + d[0] / L * s, f[1] + m * s, f[2] + d[2] / L * s];
      log(k, g, go(-1.05), go(L + 1.25), r, M.bark, 0x700 + i, 9, 4).geometry.deleteAttribute('color');
      // The post under its foot, forked, and the sill of stone it stands on.
      log(k, g, P(a, R, -0.25), P(a, R, Y0 - 0.12), 0.2, M.bark, 0x740 + i, 9, 3).geometry.deleteAttribute('color'); k.bar(g, P(a, R, 3.35), P(a + 0.035, R + 0.02, Y0 + 0.16), 0.07, M.timberDark, { seg: 6 }); cord(k, g, slack(P(a - 0.03, R - 0.18, Y0 - 0.2), P(a + 0.03, R - 0.18, Y0 + 0.14), 0.02, 3), 0.03, M.sack, 5, false);
      if (i % 3 === 2) yield;
    }
    // Rods laid round over the logs, and the boards on those, in four courses; a raised cap over the hole they leave.
    for (const q of [8.9, 6.9, 4.9, 2.9]) for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, b = (i + 1.06) / (n * 2) * TAU, y = yAt(q) + r + 0.05; k.bar(g, P(a, q, y), P(b, q, y + 0.015), 0.05, i % 2 ? M.timber : M.timberDark, { seg: 4 }); }
    yield;
    const ends = [1.75, 3.75, 5.75, 7.75, 9.85]; for (let c = 0; c < 4; c++) { const [r0, r1] = [ends[c] - 0.22, ends[c + 1]], up = q => yAt(q) + r + 0.15; fan(k, g, { n: 18 + c * 12, r0, r1, y0: up(r0) + 0.05, y1: up(r1) + 0.02, mats: [M.timber, M.timberDark, M.timberDark], turn: c * 0.09, rag: 0.2 }); yield; }
    const cap = yAt(1.5) + 1.0; fan(k, g, { n: 12, r0: 0.03, r1: 2.25, y0: cap + 0.75, y1: cap, mats: [M.timberDark, M.timber], rag: 0.08 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.2; k.bar(g, P(a, 1.75, yAt(1.75) + 0.2), P(a, 1.7, cap + 0.16), 0.055, M.timberDark, { seg: 6 }); }
    // The walls between the posts: firewood laid in clay with its sawn ends in and out, a broad board on top, and light over that.
    const H = 1.75, inn = 0.2; for (let i = 0; i < n - 1; i++) {
      const a = turn + i * da, A = P(a, R, 0), B = P(a + da, R, 0), L = Math.hypot(B[0] - A[0], B[2] - A[2]), b = frame(g, [(A[0] + B[0]) / 2, 0, (A[2] + B[2]) / 2], a + da / 2), W = L - 0.3;
      for (const s of [1, -1]) k.add(b, sheet(8, 4, (x, y) => { const q = (x / 8 - 0.5) * W, v = y / 4 * (H + 0.3) - 0.3; return [q, v, s * (inn + 0.012 * jit(x + y * 9, i + 2)), q, v, 0.5 + 0.35 * y / 4 + 0.15 * jit(x * 3 + y, i)]; }, s < 0), M.daub, O);
      let y = 0.1, row = 0; while (y < H - 0.08) { const big = 0.17 + 0.04 * jit(row, i + 3); let x = -W / 2 + big * (row % 2 ? 1.0 : 1.9), j = 0; while (x < W / 2 - big * 0.8) { const q = big * (0.56 + 0.56 * jit(j + row * 13, i + 5)), p = [x, y + 0.07 * (jit(j, row + 8) - 0.5), 0]; for (const s of [1, -1]) { const e = k.add(b, logEnd(q, 0.07, j + row * 7 + i, s > 0 ? 6 : 7, s > 0), M.sapwood, [p[0], p[1], s > 0 ? inn + 0.045 : -inn - 0.022], s < 0 ? [0, Math.PI, 0] : null, false); e.name = 'log-end'; } x += q + big * (0.98 + 0.3 * jit(j, row + i)); j++; } y += big * 1.86; row++; }
      k.board(b, [W + 0.1, 0.08, 0.62], M.timber, [0, H + 0.03, 0]); wall(h, [A[0], A[2]], [B[0], B[2]]);
      for (let j = 1; j < 4; j++) k.bar(b, [(j / 4 - 0.5) * W, H + 0.06, 0], [(j / 4 - 0.5) * W, 3.72, 0], 0.045, M.timberDark, { seg: 6 }); k.bar(b, [-W / 2, 3.66, 0], [W / 2, 3.66, 0], 0.07, M.timber, { seg: 6 });
      yield;
    }
    // Behind the plate lies one long beam made of five short ones, each cut to lie in the next and bound there.
    const z = CZ - 5.5; for (let i = 0; i < 5; i++) { const x = (i - 2) * 1.22, y = 1.02; k.box(g, [0.98, 0.26, 0.24], i % 2 ? M.timberDark : M.timber, [x, y, z]); if (i < 4) { const q = x + 0.61; k.board(g, [0.34, 0.115, 0.24], M.timber, [q - 0.01, y + 0.07, z], [0, 0, -0.28]); k.board(g, [0.34, 0.115, 0.24], M.timberDark, [q + 0.01, y - 0.07, z], [0, 0, -0.28]); for (const e of [-0.13, 0.13]) k.box(g, [0.06, 0.3, 0.28], M.rusted, [q + e, y, z], null, false); } }
    for (const x of [-2.5, 0, 2.5]) { k.box(g, [0.9, 0.12, 0.14], M.timberDark, [x, 0.82, z]); for (const a of [-1, 1]) for (const c of [-1, 1]) k.bar(g, [x + a * 0.3, 0.78, z + c * 0.05], [x + a * 0.42, 0, z + c * 0.4], 0.045, M.timber, { seg: 6 }); }
    h.colliders.push({ lx: 0, lz: z, hw: 3.15, hd: 0.5 });
    // A joiner's bench on the left with a half-cut joint held down on it, the next length ready on the right, chips under both.
    { const b = frame(g, [-5.6, 0, CZ + 0.4], Math.PI / 2); k.board(b, [2.8, 0.1, 0.72], M.timber, [0, 0.86, 0], null, true, 0.3); for (const x of [-1.15, 1.15]) for (const q of [-1, 1]) k.box(b, [0.12, 0.84, 0.12], M.timberDark, [x, 0.41, q * 0.26]); k.box(b, [2.3, 0.1, 0.08], M.timberDark, [0, 0.3, 0.26]); k.box(b, [1.3, 0.2, 0.2], M.timber, [-0.25, 1.01, 0]); k.board(b, [0.5, 0.1, 0.2], M.timber, [0.62, 0.97, 0], [0, 0, -0.18]); k.bar(b, [0.1, 1.11, -0.25], [0.1, 1.11, 0.25], 0.02, M.darkSteel, { seg: 6 }); k.board(b, [0.3, 0.07, 0.07], M.timberDark, [-0.95, 0.95, 0.24]); k.board(b, [0.34, 0.02, 0.05], M.darkSteel, [0.95, 0.93, 0.22], [0, 0.3, 0]); h.colliders.push({ lx: -5.6, lz: CZ + 0.4, hw: 0.45, hd: 1.45 }); }
    for (let i = 0; i < 7; i++) k.box(g, [0.24, 0.24, 2.3], i % 3 ? M.timber : M.timberDark, [5.5 + (i % 3) * 0.29 - (i > 5 ? -0.29 : 0), 0.14 + Math.floor(i / 3) * 0.27, CZ - 0.2 + 0.1 * jit(i, 3)], [0, (jit(i, 2) - 0.5) * 0.05, 0]); h.colliders.push({ lx: 5.8, lz: CZ - 0.2, hw: 0.5, hd: 1.2 });
    for (let i = 0; i < 11; i++) { const a = jit(i, 3) * TAU, q = 1.2 * Math.sqrt(jit(i, 4)); k.add(g, new THREE.TorusGeometry(0.03 + 0.03 * jit(i, 5), 0.007, 3, 5, 4.3), M.sapwood, [-4.9 + Math.sin(a) * q * 0.7, 0.03, CZ + 0.4 + Math.cos(a) * q], [jit(i, 6) * 3, jit(i, 7) * 6, 0], false); }
    for (const s of [-1, 1]) k.box(g, [0.24, 3.5, 0.3], M.timberDark, [s * 2.1, 1.7, CZ + R * Math.cos(da / 2) - 0.02]); k.box(g, [4.6, 0.26, 0.32], M.timberDark, [0, 3.55, CZ + R * Math.cos(da / 2) - 0.02]);
    lamps(k, g);
    return finish(h);
  },

  /* ---------------------------------------------------------------- pools */
  *'pane-house'(w, site) {
    const h = start(w, site.id, 'pane-house'), k = worksKit(w), { M, g } = h;
    const X = 7.6, Z0 = CZ - 7.4, Z1 = CZ + 7.2, Y0 = 4.3, Y1 = 8.5, m = (Y1 - Y0) / (Z1 - Z0), yAt = z => Y0 + m * (z - Z0), slope = Math.atan(m);
    // Seven frames: a short post at the back, a tall one in front, the rafter between, a strut under it.
    for (let i = 0; i < 7; i++) {
      const x = (i / 6 - 0.5) * 2 * X, door = i === 3; k.box(g, [0.26, Y0 - 0.1, 0.26], M.timberDark, [x, (Y0 - 0.1) / 2 - 0.1, Z0]); if (!door) k.box(g, [0.24, Y1 - 0.1, 0.28], M.timberDark, [x, (Y1 - 0.1) / 2 - 0.1, Z1]);
      else k.box(g, [0.24, Y1 - 4.3, 0.28], M.timberDark, [x, (Y1 + 4.1) / 2, Z1]);
      k.spar(g, [x, yAt(Z0 - 0.7) - 0.02, Z0 - 0.7], [x, yAt(Z1 + 0.9) - 0.02, Z1 + 0.9], [0.18, 0.24], M.timberDark); k.spar(g, [x, Y0 - 1.3, Z0 + 0.1], [x, yAt(Z0 + 1.7) - 0.1, Z0 + 1.7], [0.13, 0.13], M.timberDark, false); k.spar(g, [x, yAt(Z1) - 2.1, Z1 - 0.1], [x, yAt(Z1 - 1.8) - 0.12, Z1 - 1.8], [0.13, 0.13], M.timberDark, false);
    }
    yield;
    // The roof: boards down the slope in two lengths, a batten over every second joint.
    const N = 40; for (const [a, b, up] of [[Z0 - 0.95, CZ + 0.4, 0.13], [CZ, Z1 + 1.15, 0.2]]) { const L = (b - a) / Math.cos(slope), mid = (a + b) / 2; for (let i = 0; i < N; i++) { const x = (i + 0.5) / N * (2 * X + 1.1) - X - 0.55; k.board(g, [(2 * X + 1.1) / N - 0.01, 0.045, L], jit(i, up * 90) < 0.5 ? M.timber : M.timberDark, [x, yAt(mid) + up + (i % 2) * 0.02, mid], [-slope, 0, 0], true, 0.4); } yield; }
    for (const z of [Z0 + 1.2, CZ - 2.4, CZ + 1.4, CZ + 5]) k.box(g, [2 * X + 0.9, 0.12, 0.14], M.timberDark, [0, yAt(z) + 0.07, z], [-slope, 0, 0]);
    // Back and sides: weatherboards, each lapped over the one below.
    const lap = (b, x0, x1, top, seed) => { for (let j = 0; j * 0.3 < top; j++) k.board(b, [x1 - x0 + 0.05 * jit(j, seed), 0.34, 0.035], jit(j, seed + 2) < 0.6 ? M.timberDark : M.timber, [(x0 + x1) / 2, 0.08 + j * 0.3, 0.02], [0.09, 0, 0], true, 0.3); };
    { const b = frame(g, [0, 0, Z0 - 0.17], Math.PI); for (const [a, c] of [[-X, 0], [0, X]]) lap(b, a, c, Y0 - 0.1, a + 9); }
    for (const s of [-1, 1]) { const D = Z1 - Z0, n = 4; for (let i = 0; i < n; i++) { const z0 = Z0 + D * i / n, z1 = Z0 + D * (i + 1) / n, b = frame(g, [s * (X + 0.16), 0, (z0 + z1) / 2], s * Math.PI / 2); lap(b, -D / n / 2, D / n / 2, yAt(z0) - 0.16, i * 3 + s + 20); k.box(g, [0.22, yAt(z0) - 0.1, 0.22], M.timberDark, [s * X, yAt(z0) / 2 - 0.15, z0 + 0.02]); { const q = k.board(g, [0.035, D / n * m + 0.3, D / n], M.timberDark, [s * (X + 0.1), yAt((z0 + z1) / 2) - 0.14, (z0 + z1) / 2], [-slope, 0, 0], true, 0); q.scale.y = 0.5; } } wall(h, [s * X, Z0], [s * X, Z1]); yield; }
    wall(h, [-X, Z0], [X, Z0]); for (const s of [-1, 1]) wall(h, [s * 2.45, Z1], [s * X, Z1]);
    // The front is panes: a sill, mullions and bars, and between them resin of four thicknesses, a few gone and boarded.
    const cols = 12, cw = 2 * X / cols, rows = [0.62, 1.78, 2.94, 4.1, 5.26, 6.42, 7.58], glassy = [M.pane, M.resin, M.pane, M.pane];
    for (let i = 0; i <= cols; i++) { const x = -X + i * cw; if (i % 2 === 0 || Math.abs(x) < 2.2) continue; k.box(g, [0.1, Y1 - 0.7, 0.14], M.timberDark, [x, (Y1 - 0.7) / 2 + 0.3, Z1]); }
    for (const [j, y] of rows.entries()) { const e = y < 4 ? 1 : 0; for (const [a, b] of e ? [[-X, -2.2], [2.2, X]] : [[-X, X]]) k.box(g, [b - a, 0.1, 0.16], M.timberDark, [(a + b) / 2, y - 0.06, Z1]); }
    for (const s of [-1, 1]) { k.box(g, [0.26, 4.1, 0.34], M.timberDark, [s * 2.2, 1.95, Z1]); k.box(g, [X - 2.2, 0.62, 0.3], M.concrete, [s * (X + 2.2) / 2, 0.24, Z1]); } k.box(g, [4.9, 0.3, 0.36], M.timberDark, [0, 4.06, Z1]);
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows.length; j++) { const x = -X + (i + 0.5) * cw, y = rows[j], top = Math.min(y + 1.04, Y1 - 0.34), s = i * 11 + j; if (Math.abs(x) < 2.3 && y < 4) continue; if (top - y < 0.3) continue; if (jit(s, 4) < 0.06) { k.board(g, [cw - 0.06, top - y, 0.03], M.timber, [x, (y + top) / 2, Z1 - 0.04], null, true, 0.2); continue; } k.box(g, [cw - 0.1, top - y, 0.03 + 0.02 * jit(s, 2)], glassy[s % 4], [x, (y + top) / 2, Z1], [(jit(s, 6) - 0.5) * 0.025, (jit(s, 7) - 0.5) * 0.03, 0]); }
    yield;
    // Panes set out to harden in what comes through: on sloping racks down both sides, and one long table at the back.
    for (const s of [-1, 1]) { const b = frame(g, [s * 6.0, 0, CZ - 0.2], -s * Math.PI / 2); for (const x of [-2.9, -0.95, 0.95, 2.9]) { k.box(b, [0.1, 1.75, 0.1], M.timberDark, [x, 0.86, -0.78]); k.box(b, [0.1, 0.7, 0.1], M.timberDark, [x, 0.34, 0.5]); k.spar(b, [x, 0.68, 0.58], [x, 1.74, -0.84], [0.09, 0.09], M.timber); } for (const [y, z] of [[0.74, 0.56], [1.22, -0.13], [1.72, -0.76]]) k.box(b, [6.0, 0.07, 0.09], M.timber, [0, y + 0.06, z]); for (let i = 0; i < 6; i++) if (i !== 2 + s) k.box(b, [0.86, 0.035, 1.42], i % 3 ? M.pane : M.resin, [-2.45 + i * 0.98, 1.34, -0.13], [Math.atan(1.06 / 1.42), 0, (jit(i, s + 4) - 0.5) * 0.03]); h.colliders.push({ lx: s * 6.1, lz: CZ - 0.2, hw: 0.75, hd: 3.1 }); }
    yield;
    const T = CZ - 5.6; k.board(g, [6.4, 0.08, 1.15], M.timber, [0, 0.84, T], null, true, 0.2); for (const x of [-2.9, -1, 1, 2.9]) for (const z of [-0.42, 0.42]) k.box(g, [0.13, 0.82, 0.13], M.timberDark, [x, 0.4, T + z]);
    // On it a row of thin sheets on edge, close together, the first of them fallen against the next, and that against the next.
    for (let i = 0; i < 12; i++) { const a = i < 6 ? 0.95 - i * 0.14 : 0.03; k.box(g, [0.026, 0.62, 0.5], i % 4 ? M.pane : M.resin, [-1.9 + i * 0.34 + Math.sin(a) * 0.3, 0.9 + Math.cos(a) * 0.3, T], [0, 0, -a]); } k.box(g, [4.6, 0.03, 0.06], M.timberDark, [0, 0.9, T + 0.3], null, false);
    h.colliders.push({ lx: 0, lz: T, hw: 3.25, hd: 0.62 });
    k.boards(g, [-X + 0.2, X - 0.2, Z0 + 0.2, Z1 - 0.2], [M.timber, M.timberDark], { wide: 0.46 });
    lamps(k, g);
    return finish(h);
  },

  *'saw-shed'(w, site) {
    const h = start(w, site.id, 'saw-shed'), k = worksKit(w), { M, g } = h;
    const X = 7.4, Z0 = CZ - 7.9, Z1 = CZ + 7.9, E = 4.95, rise = 3.1;
    for (let i = 0; i < 5; i++) { const z = lerp(Z0, Z1, i / 4); k.truss(g, z, 2 * X + 0.5, E, rise, M.timberDark, 0.22); for (const s of [-1, 1]) { k.box(g, [0.3, E - 0.1, 0.3], M.timberDark, [s * X, (E - 0.1) / 2 - 0.05, z]); k.spar(g, [s * X, E - 1.25, z], [s * (X - 1.1), E - 0.08, z], [0.14, 0.14], M.timberDark, false); k.box(g, [0.5, 0.24, 0.5], M.concrete, [s * X, 0.02, z]); } yield; }
    for (const s of [-1, 1]) { k.box(g, [0.26, 0.24, Z1 - Z0 + 0.6], M.timberDark, [s * X, E + 0.2, CZ]); for (const t of [0.36, 0.72]) k.box(g, [0.14, 0.16, Z1 - Z0 + 1.1], M.timber, [s * (X + 0.25) * (1 - t), E + 0.1 + (rise + 0.1) * t, CZ]); } k.box(g, [0.16, 0.3, Z1 - Z0 + 1.2], M.timberDark, [0, E + rise - 0.02, CZ]);
    // Ribbed iron, in two lengths a side, rusted where the sheets lap; a folded ridge.
    const a = Math.atan2(rise, X + 0.25), S = Math.hypot(rise, X + 0.25) + 0.75; for (const s of [-1, 1]) for (let j = 0; j < 2; j++) for (let i = 0; i < 17; i++) { const z = Z0 - 0.7 + (i + 0.5) * (Z1 - Z0 + 1.4) / 17, d = S * (0.25 + j * 0.5), q = jit(i + j * 20, s + 4); k.add(g, plate((u, v) => { const x = d + (v - 0.5) * (S / 2 + 0.2), zz = z + (u - 0.5) * 1.06 * s; return [s * (Math.cos(a) * x + Math.sin(a) * 0.24), E + 0.1 + rise - Math.sin(a) * x + Math.cos(a) * 0.24 + (1 - j) * 0.03 + 0.012 * (i % 2) + 0.022 * Math.sin(u * 31), zz]; }, 10, 1, 0.012, { U: 1.06, W: S / 2, off: [i * 0.37, j * 0.9] }), q < 0.16 ? M.rusted : M.sheet, O); if (i % 9 === 8) yield; }
    for (const s of [-1, 1]) k.board(g, [0.62, 0.02, Z1 - Z0 + 1.5], M.rusted, [s * 0.27, E + rise + 0.24, CZ], [0, 0, -s * a], true, 0);
    // Sides and ends of slabwood, set a finger apart so that the dust blows out.
    for (const s of [-1, 1]) { k.planking(g, [s * (X + 0.2), Z0], [s * (X + 0.2), Z1], (t, i) => [[-0.15, E - 0.1 - 0.25 * jit(i, s + 3)]], [M.timberDark, M.timber, M.bark], { wide: 0.44, seed: s + 5 }); wall(h, [s * X, Z0], [s * X, Z1]); yield; }
    const gable = x => E + rise * (1 - Math.abs(x) / (X + 0.25)) - 0.1; k.planking(g, [-X, Z0 - 0.2], [X, Z0 - 0.2], t => [[-0.15, gable(t - X)]], [M.timberDark, M.timber, M.bark], { wide: 0.44, seed: 9 }); k.planking(g, [-X, Z1 + 0.2], [X, Z1 + 0.2], t => [[Math.abs(t - X) < 2.3 ? 4.5 : -0.15, gable(t - X)]], [M.timberDark, M.timber, M.timberDark], { wide: 0.44, seed: 11 });
    wall(h, [-X, Z0], [X, Z0]); for (const s of [-1, 1]) { k.box(g, [0.3, 4.5, 0.34], M.timberDark, [s * 2.25, 2.2, Z1 + 0.05]); wall(h, [s * 2.5, Z1], [s * X, Z1]); } k.box(g, [4.9, 0.3, 0.36], M.timberDark, [0, 4.45, Z1 + 0.05]);
    yield;
    // The great log behind the plate, sawn clean through: its two halves have rolled apart on their bearers, each with a whole face.
    const z = CZ - 5.45, r = 0.82; for (const s of [-1, 1]) { const x0 = s * 0.55, x1 = s * 4.9; log(k, g, [x0, 0.34 + r, z - s * 0.12], [x1, 0.34 + r, z - s * 0.3], r, M.barkV, 0x5a1 + s, 24, 7).name = 'sawn-log'; const q = k.add(g, logEnd(r * 0.97, 0.03, s + 4, 26), M.sapwood, [x0 - s * 0.05, 0.34 + r, z - s * 0.12], [0, -s * Math.PI / 2, 0]); q.name = 'sawn-face'; for (const x of [1.3, 4.1]) { k.box(g, [0.32, 0.3, 2.3], M.timberDark, [s * x, 0.16, z - 0.1]); for (const e of [-1, 1]) k.board(g, [0.26, 0.2, 0.3], M.timber, [s * x, 0.4, z - 0.15 + e * 0.78], [e * 0.5, 0, 0], false); } }
    h.colliders.push({ lx: -2.7, lz: z, hw: 2.3, hd: 1.0 }, { lx: 2.7, lz: z, hw: 2.3, hd: 1.0 }, { lx: 0, lz: z, r: 0.6 });
    // Over the cut hangs the saw that made it: a tall frame between guides, its blade in the middle, drawn up by a rope.
    for (const s of [-1, 1]) { k.box(g, [0.2, 4.9, 0.24], M.timberDark, [s * 0.36, 2.45, z - 1.35]); k.box(g, [0.1, 2.2, 0.12], M.timber, [0, 3.6, z + s * 0.95]); } k.box(g, [1.0, 0.24, 0.26], M.timberDark, [0, 4.8, z - 1.35]); for (const y of [2.55, 4.65]) k.box(g, [0.12, 0.16, 2.1], M.timber, [0, y, z]);
    k.add(g, plate((u, v) => [0, lerp(2.62, 4.6, v), z + lerp(-0.11, 0.11, u)], 1, 1, 0.006, { U: 0.22, W: 2 }), M.steel, O); for (let i = 0; i < 16; i++) k.add(g, new THREE.ConeGeometry(0.035, 0.075, 3), M.steel, [0, 2.72 + i * 0.118, z + 0.14], [Math.PI / 2, 0, 0], false); k.bar(g, [0, 4.7, z], [0, E + 0.1, z], 0.02, M.sack, { seg: 5 });
    for (let i = 0; i < 3; i++) k.add(g, sheet(14, 4, (u, v) => { const q = u / 14 * TAU, t = v / 4, R = [1.0, 0.6, 0.45][i], d = R * t * (0.9 + 0.2 * jit(u % 14, i + 2)); return [[0, 5.3, -5.9][i] + Math.sin(q) * d, [0.3, 0.22, 0.18][i] * (1 - t) ** 1.3 - 0.03 * t, [z + 1.1, CZ + 2.9, CZ + 2.4][i] + Math.cos(q) * d, d, q * R, 0.8 + 0.3 * jit(u + v * 15, i)]; }, true), M.sapwood, O, null, false);
    yield;
    // Sawn boards stacked to dry on the right, stickers between the layers; on the left the slabs, a cross-cut saw and wedges.
    for (let j = 0; j < 6; j++) { for (let i = 0; i < 4; i++) k.board(g, [0.3, 0.07, 4.3], (i + j) % 3 ? M.timber : M.timberDark, [5.15 + i * 0.34, 0.24 + j * 0.15, CZ - 0.6 + 0.12 * jit(i + j * 5, 3)], null, true, 0.4); for (const q of [-1.8, 0, 1.8]) k.box(g, [1.45, 0.06, 0.08], M.timberDark, [5.66, 0.165 + j * 0.15, CZ - 0.6 + q], null, false); } h.colliders.push({ lx: 5.7, lz: CZ - 0.6, hw: 0.8, hd: 2.25 });
    for (let i = 0; i < 6; i++) log(k, g, [-5.1 - (i % 3) * 0.46 - (i > 2 ? 0.2 : 0), 0.24 + Math.floor(i / 3) * 0.38, CZ - 2.7], [-5.1 - (i % 3) * 0.46 - (i > 2 ? 0.2 : 0), 0.24 + Math.floor(i / 3) * 0.38, CZ + 1.2 + 0.3 * jit(i, 2)], 0.21, M.barkV, 0x5c0 + i, 9, 3); h.colliders.push({ lx: -5.6, lz: CZ - 0.7, hw: 0.85, hd: 2.1 });
    { const b = frame(g, [-X + 0.12, 2.35, CZ + 3.9], Math.PI / 2); k.add(b, plate((u, v) => [(u - 0.5) * 2.4, 0.1 * Math.sin(u * Math.PI) * v + (v - 1) * 0.16, 0], 10, 1, 0.005, { U: 2.4, W: 0.2 }), M.steel, O); for (const s of [-1, 1]) k.bar(b, [s * 1.2, -0.25, 0.01], [s * 1.2, 0.22, 0.01], 0.022, M.timber, { seg: 7 }); }
    k.cask(g, [6.3, 0.48, CZ + 5.9], { r: 0.38, h: 0.96 }); k.crate(g, [0.9, 0.5, 0.6], [-6.3, 0, CZ + 5.6], 1.5); h.colliders.push({ lx: 6.3, lz: CZ + 5.9, r: 0.45 }, { lx: -6.3, lz: CZ + 5.6, r: 0.55 });
    lamps(k, g);
    return finish(h);
  },

  /* ---------------------------------------------------------------- rings */
  *'settling-tower'(w, site) {
    const h = start(w, site.id, 'settling-tower'), k = worksKit(w), { M, g } = h;
    const n = 12, da = TAU / n, R = 8.1, F = 5.75, TR = 8.75, TH = 4.0;
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * da, door = i === 0 || i === n - 1; log(k, g, P(a, R + 0.35, -0.35), P(a, R, F - 0.4), 0.27, M.barkV, 0x811 + i, 11, 4).name = 'tower-leg'; k.disc(g, [0.5, 0.56, 0.3, 12], M.concrete, P(a, R + 0.35, 0.0)); h.colliders.push({ lx: P(a, R + 0.3, 0)[0], lz: P(a, R + 0.3, 0)[2], r: 0.42 });
      const b = a + da; k.spar(g, P(a, R, F - 0.38), P(b, R, F - 0.38), [0.28, 0.32], M.timberDark); if (i === n - 1) continue;
      // Crossed braces in every bay but the door's, bolted where they meet, and boards behind them to above the head.
      const q = R + 0.16; k.spar(g, P(a + 0.03, q + 0.2, 0.35), P(b - 0.03, q + 0.02, F - 0.75), [0.1, 0.17], M.timberDark); k.spar(g, P(b - 0.03, q + 0.32, 0.35), P(a + 0.03, q + 0.14, F - 0.75), [0.1, 0.17], M.timber); k.disc(g, [0.07, 0.07, 0.16, 8], M.rusted, P(a + da / 2, (q + 0.3) * Math.cos(da / 2), 2.7), [Math.PI / 2, 0, -(a + da / 2)]);
      const [A, B] = [P(a, R - 0.05, 0), P(b, R - 0.05, 0)]; k.planking(g, [A[0], A[2]], [B[0], B[2]], (t, j) => [[-0.2, 2.9 + 0.12 * jit(j, i)]], [M.timber, M.timberDark, M.timberDark], { wide: 0.38, seed: i + 2 }); k.spar(g, P(a, R - 0.13, 2.55), P(b, R - 0.13, 2.55), [0.09, 0.14], M.timber, false); wall(h, [A[0], A[2]], [B[0], B[2]]);
      if (i % 2) yield;
    }
    // The tank's floor: three great beams, joists across them, boards on those.
    for (const z of [-4.3, 0, 4.3]) { const L = 2 * Math.sqrt(R * R - z * z) - 0.1; k.box(g, [L, 0.4, 0.34], M.timberDark, [0, F - 0.02, CZ + z]); } for (let i = 0; i < 11; i++) { const x = (i - 5) * 1.48, L = 2 * Math.sqrt(Math.max(1, (TR - 0.2) ** 2 - x * x)); k.box(g, [0.2, 0.26, L], M.timberDark, [x, F + 0.31, CZ]); }
    for (let i = 0; i < 40; i++) { const z = (i + 0.5) / 40 * 2 * TR - TR, L = 2 * Math.sqrt(Math.max(0.3, TR * TR - z * z)); k.board(g, [L, 0.07, 2 * TR / 40 - 0.006], i % 3 ? M.timber : M.timberDark, [0, F + 0.48, CZ + z], null, true, 0.1); if (i === 20) yield; }
    // Its staves, hooped with iron that closes in lugs; what has wept through the joints has set there.
    const seg = 88, r = (i, y) => TR + 0.02 + 0.03 * (jit(Math.floor((i % seg) / 2), 3) - 0.5) + 0.12 * Math.sin((y - F) / TH * Math.PI), cut = 8; for (let c = 0; c < cut; c++) k.add(g, sheet(seg / cut, 4, (i, j) => { const e = c * seg / cut + i, y = F + 0.3 + j / 4 * TH, a = e / seg * TAU, s = Math.floor((e % seg) / 2); return [...P(a, r(Math.floor(e / 2) * 2 + (e % 2), y) - (e % 2 ? 0 : 0.025), y), 0.13 + (e % 2) * 0.1 + 0.2227 * Math.floor(jit(s, 5) * 9), y + jit(s, 6) * 6, 0.86 + 0.14 * jit(s, 8)]; }), c % 2 ? M.timber : M.timberDark, O);
    for (const y of [0.75, 1.6, 2.7, 3.85]) { const q = r(1, F + y) + 0.035; for (let c = 0; c < 6; c++) k.add(g, plate((u, v) => P((c + u) / 6 * TAU, q + 0.01, F + y + (v - 0.5) * 0.14), 12, 1, 0.03, { U: q * TAU / 6, W: 0.14 }), M.rusted, O); const l = 0.5 + y; for (const e of [-1, 1]) k.box(g, [0.1, 0.24, 0.16], M.darkSteel, P(l + e * 0.018, q + 0.08, F + y), [0, l, 0]); k.bar(g, P(l - 0.035, q + 0.1, F + y), P(l + 0.035, q + 0.1, F + y), 0.022, M.darkSteel, { seg: 6 }); }
    yield;
    for (let i = 0; i < 16; i++) { const a = jit(i, 2) * TAU, L = 0.5 + 1.7 * jit(i, 4), y = F + 1.0 + 2.6 * jit(i, 7); cord(k, g, Array.from({ length: 4 }, (_, j) => P(a, r(1, y) + 0.03, y - L * j / 3)), t => 0.035 * (1 - 0.7 * t), i % 2 ? M.pitch : M.resin, 5, false); }
    fan(k, g, { n: 30, r0: 1.1, r1: 5.2, y0: F + TH + 2.1, y1: F + TH + 1.25, mats: [M.timberDark, M.timber, M.timberDark], rag: 0.1 }); fan(k, g, { n: 44, r0: 4.95, r1: TR + 0.55, y0: F + TH + 1.24, y1: F + TH + 0.36, mats: [M.timber, M.timberDark], rag: 0.2 }); fan(k, g, { n: 10, r0: 0.02, r1: 1.4, y0: F + TH + 2.7, y1: F + TH + 2.1, mats: [M.rusted], rag: 0 });
    yield;
    // Two pipes come down through the floor behind the plate: the copper from high in the tank, the iron from its bottom, each over its own tub.
    const z = CZ - 5.3; for (const [s, mat, fill] of [[-1, M.copper, M.resin], [1, M.rusted, M.pitch]]) { k.run(g, [[s * 1.3, F + 0.3, z - 0.5], [s * 1.3, 3.5, z - 0.5], [s * 2.0, 2.6, z - 0.1], [s * 2.0, 1.55, z - 0.1]], 0.12, mat, { every: 1.5, seg: 12 }); k.valve(g, [s * 1.3, 3.95, z - 0.5], 0.12, [0, 0, 1], M.brass); tub(k, g, [s * 2.0, 0.24, z], 0.95, 0.95, fill); k.box(g, [1.7, 0.24, 0.3], M.timberDark, [s * 2.0, 0.12, z - 0.4]); k.box(g, [1.7, 0.24, 0.3], M.timberDark, [s * 2.0, 0.12, z + 0.4]); k.bar(g, [s * 2.0, 1.0, z - 0.1], [s * 2.0, 1.56, z - 0.1], 0.05, fill, { seg: 8 }); h.colliders.push({ lx: s * 2.0, lz: z, r: 1.0 }); }
    // Between them the sight glass: the same two layers, seen from outside, the light one standing on the heavy one.
    k.box(g, [0.5, 4.2, 0.12], M.timberDark, [0, 2.5, z - 0.62]); k.turned(g, [[0, 0], [0.125, 0], [0.125, 1.35], [0, 1.35]], M.pitch, [0, 0.95, z - 0.36], 16, false); k.turned(g, [[0, 0], [0.125, 0], [0.125, 1.55], [0, 1.55]], M.resin, [0, 2.3, z - 0.36], 16, false); k.turned(g, [[0.15, 0], [0.15, 3.3]], M.glass, [0, 0.9, z - 0.36], 18, false); for (const y of [0.9, 2.3, 4.2]) k.disc(g, [0.19, 0.19, 0.1, 16], M.brass, [0, y, z - 0.36]); k.run(g, [[0, 4.2, z - 0.36], [0, F + 0.3, z - 0.36]], 0.06, M.brass, { every: 9 });
    h.colliders.push({ lx: 0, lz: z - 0.4, r: 0.5 });
    // Down the sides the same thing small: separating casks on stands, a tap low on each and another half way up.
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const b = frame(g, [s * 6.35, 0, CZ - 2.0 + i * 1.75], -s * Math.PI / 2); for (const x of [-0.42, 0.42]) for (const q of [-0.3, 0.3]) k.box(b, [0.1, 0.8, 0.1], M.timberDark, [x, 0.4, q]); k.box(b, [1.1, 0.1, 0.9], M.timber, [0, 0.82, 0]); k.cask(b, [0, 1.46, 0], { r: 0.42, h: 1.16 }); for (const [y, m] of [[1.06, M.rusted], [1.5, M.copper]]) { k.bar(b, [0, y, 0.38], [0, y, 0.6], 0.03, m, { seg: 8 }); k.bar(b, [0, y - 0.03, 0.57], [0, y + 0.1, 0.57], 0.014, M.brass, { seg: 6 }); } k.cask(b, [0, 0.26, 0.72], { r: 0.2, h: 0.5 }); h.colliders.push({ lx: s * 6.3, lz: CZ - 2.0 + i * 1.75, r: 0.72 }); if (i === 1) yield; }
    for (const s of [-1, 1]) k.box(g, [0.3, F - 0.5, 0.34], M.timberDark, [s * 1.95, (F - 0.5) / 2, CZ + R * Math.cos(da / 2)]); k.box(g, [4.2, 0.3, 0.3], M.timberDark, [0, 4.55, CZ + R * Math.cos(da / 2)]);
    k.ladder(g, P(1.9, TR + 0.75, 0), F + TH + 0.6, 1.9, M.timberDark); h.colliders.push({ lx: P(1.9, TR + 0.75, 0)[0], lz: P(1.9, TR + 0.75, 0)[2], r: 0.35 });
    lamps(k, g);
    return finish(h);
  },

  /* ---------------------------------------------------------------- snags */
  *'iron-vault'(w, site) {
    const h = start(w, site.id, 'iron-vault'), k = worksKit(w), { M, g } = h;
    const R = 7.75, B = 0.75, Z0 = CZ - 7.9, Z1 = CZ + 7.9, rows = 7, cols = 9, at = (t, y = 0) => { const a = (t - 0.5) * Math.PI; return [Math.sin(a) * (R + y), B + Math.cos(a) * (R + y)]; };
    // Ribbed sheets bent round and lapped, a line of rivets at every lap; no two have rusted alike.
    const studs = [], dz = (Z1 - Z0) / cols; for (let j = 0; j < cols; j++) { for (let i = 0; i < rows; i++) { const q = jit(i * 7 + j * 3, 2), lift = 0.02 * ((i + j) % 2) + 0.02 * (j % 2); k.add(g, plate((u, v) => { const [x, y] = at((i + v * 1.05 - 0.025) / rows, lift + 0.03 + 0.02 * Math.sin(u * 44)); return [x, y, Z0 + (j + 1.03 - u * 1.06) * dz]; }, 14, 3, 0.014, { U: dz, W: R * Math.PI / rows, off: [q * 3, i * 0.6] }), q < 0.2 ? M.rusted : q > 0.9 ? M.armourDark : M.sheet, O); } for (let i = 1; i < 44; i++) { const [x, y] = at(i / 44, 0.085); studs.push([x, y, Z0 + j * dz + 0.06]); } yield; }
    k.rivets(g, studs, p => [p[0], p[1] - B, 0], 0.03, M.darkSteel);
    // The ribs inside, and the charred logs it all sits on.
    for (let i = 0; i < 5; i++) { const z = lerp(Z0 + 0.15, Z1 - 0.15, i / 4); k.add(g, bentBeam(Array.from({ length: 19 }, (_, q) => [...at(q / 18, -0.13), z]), 0.16, 0.2, [0, 0, 1], i + 3), M.timberDark, O); } for (const t of [0.17, 0.34, 0.5, 0.66, 0.83]) { const [x, y] = at(t, -0.28); k.bar(g, [x, y, Z0], [x, y, Z1], 0.05, M.darkSteel, { seg: 7 }); }
    for (const s of [-1, 1]) { for (const y of [0.1, 0.52]) log(k, g, [s * (R + 0.02), y, Z0 - 0.35], [s * (R - 0.02), y, Z1 + 0.35], 0.26, M.burntV, 0x6f1 + y * 10 + s, 11, 7); wall(h, [s * (R - 0.1), Z0], [s * (R - 0.1), Z1], 0.5); }
    yield;
    // The ends: burnt boards to the curve, the way in framed in iron, a smoke pipe out through the back.
    const over = x => B + Math.sqrt(Math.max(0, R * R - x * x)) - 0.03; for (const [z, door] of [[Z0, false], [Z1, true]]) k.planking(g, [-R + 0.1, z], [R - 0.1, z], t => { const x = t - R + 0.1; return [[door && Math.abs(x) < 2.15 ? 4.2 : -0.2, Math.min(over(x - 0.2), over(x + 0.2))]]; }, [M.burnt, M.burnt, M.timberDark], { wide: 0.46, thick: 0.07, seed: z + 4 });
    wall(h, [-R, Z0], [R, Z0]); for (const s of [-1, 1]) { k.box(g, [0.24, 4.2, 0.36], M.darkSteel, [s * 2.2, 2.05, Z1]); wall(h, [s * 2.45, Z1], [s * R, Z1]); for (const y of [1.2, 3.4]) for (const z of [Z0, Z1]) if (z === Z0) k.box(g, [R - 0.7, 0.16, 0.12], M.timberDark, [s * (R - 0.7) / 2, y, z + 0.1]); } k.box(g, [4.7, 0.3, 0.4], M.darkSteel, [0, 4.25, Z1]);
    yield;
    // The long benches: one behind the plate, one down each side.
    const bench = (b, L) => { k.board(b, [L, 0.07, 0.8], M.timber, [0, 0.9, 0], null, true, 0.1); k.board(b, [L, 0.28, 0.03], M.timberDark, [0, 0.76, 0.33], null, false, 0); for (const x of [-L / 2 + 0.14, 0, L / 2 - 0.14]) for (const z of [-0.3, 0.3]) k.box(b, [0.1, 0.87, 0.1], M.timberDark, [x, 0.43, z]); k.board(b, [L - 0.2, 0.04, 0.6], M.timberDark, [0, 0.24, 0], null, false, 0); };
    const inn = inside(h), back = frame(inn, [0, 0, CZ - 6.1]), sides = [-1, 1].map(s => frame(inn, [s * 5.85, 0, CZ + 0.2], -s * Math.PI / 2)); bench(back, 6.2); for (const b of sides) bench(b, 5.2); h.colliders.push({ lx: 0, lz: CZ - 6.1, hw: 3.15, hd: 0.5 }); for (const s of [-1, 1]) h.colliders.push({ lx: s * 5.95, lz: CZ + 0.2, hw: 0.55, hd: 2.65 });
    k.board(back, [5.8, 0.05, 0.26], M.timber, [0, 1.75, -0.62], null, true, 0); k.board(back, [5.8, 0.05, 0.26], M.timber, [0, 2.2, -0.62], null, true, 0); for (const x of [-2.7, 0, 2.7]) k.box(back, [0.06, 0.9, 0.22], M.timberDark, [x, 1.9, -0.63], null, false);
    // What stands on them comes from the shared labware, in the world's own glass, metal and resin. Each test is there twice: before, and after.
    const mats = { glass: M.glass, amber: M.resin, bottleGreen: M.glass, water: M.glass, pale: M.glass, blue: M.caseDark, straw: M.resin, china: M.case, bisque: M.case, paper: M.case, sheet: M.case, ink: M.caseDark, cork: M.timber, gum: M.rusted, rubber: M.caseDark, nickel: M.steel, brass: M.brass, iron: M.darkSteel, white: M.case, rust: M.rusted, black: M.pitch, yellow: M.brass, green: M.copper, blueSalt: M.caseDark, deep: M.caseDark };
    const on = (b, fn) => { const L = labware({ mats, wood: M.timber, detail: 0.45, emit: (geo, mat, cast) => k.add(b, geo, mat, O, null, cast) }); fn(L); };
    for (const [y, n] of [[1.776, 14], [2.226, 12]]) for (const half of [0, 1]) { on(back, L => L.at(0, 0, 0, () => { for (let i = half * n / 2; i < (half + 1) * n / 2; i++) { const q = i * 3 + n, H = 0.19 + 0.09 * jit(q, 3); L.at(-2.72 + (i + 0.5) * 5.44 / n, y, -0.61 + 0.03 * (jit(q, 5) - 0.5), { ry: (jit(q, 4) - 0.5) * 0.7 }, () => L.bottle({ h: H, kind: q % 4 === 0 ? 'white' : q % 3 ? 'clear' : 'amber', of: [M.resin, M.pitch, M.copper, M.case][q % 4], full: 0.35 + 0.5 * jit(q, 6), powder: q % 4 > 1, tag: q % 2 === 0 })); } })); yield; }
    on(back, L => L.at(0, 0, 0, () => {
      // The silver mirror, in a tube by itself; the brown clot and the clear tube either side of it.
      L.at(-0.9, 0.936, 0.12, { s: 1.9 }, () => L.tubeRack(8, [M.case, M.mirror, null, M.resin, M.rusted, null, M.pitch, M.copper]));
    })); yield;
    on(back, L => L.at(0, 0, 0, () => {
      L.at(0.35, 0.936, 0.14, { s: 1.9 }, () => L.tubeRack(8, [null, M.resin, M.resin, null, M.case, M.rusted, null, M.mirror]));
    })); yield;
    on(back, L => L.at(0, 0, 0, () => {
      L.at(1.55, 0.936, 0.05, { s: 1.6 }, () => { L.bunsen({ hose: [[0.05, 0.03, -0.14], [0.02, 0.01, -0.2]] }); L.tripod(0.22, 0.075); }); L.at(1.55, 1.29, 0.05, { s: 1.6 }, () => L.open('beaker', 0.1, { of: M.glass, level: 0.6 })); L.at(-2.0, 0.936, 0.02, { s: 1.5 }, () => { L.stand(0.6); L.ringArm(0.36, 0.1, 0.045); L.at(0, 0.3, 0.1, () => L.funnel(0.05)); }); L.at(2.45, 0.936, 0.12, { ry: 0.2, s: 1.3 }, () => L.notebook());
    }));
    yield;
    for (const [e, b] of sides.entries()) { for (let i = 0; i < 3; i++) { on(b, L => L.at(0, 0, 0, () => L.at(-1.7 + i * 1.55 + e * 0.3, 0.936, -0.05, { s: 1.8 }, () => (i === 1 ? L.at(0, 0, 0, () => { L.stand(0.5); L.clamp(0.33, 0.1, 0.012); }) : L.tubeRack(6, [[M.resin, null, M.rusted, M.rusted, null, M.case], [M.copper, M.copper, null, M.pitch, M.resin, null]][(i + e) % 2]))))); yield; } on(b, L => L.at(0, 0, 0, () => { for (let i = 0; i < 5; i++) L.at(0.35 + i * 0.2, 0.936, -0.24, { ry: i }, () => L.bottle({ h: 0.24, kind: i % 2 ? 'clear' : 'white', of: M.resin, tag: true })); L.at(2.1, 0.936, 0.1, { s: 1.4 }, () => L.mortar(0.06, M.rusted)); })); yield; }
    // A hood of sheet copper over the burner, its pipe going up and out.
    k.add(back, plate((u, v) => { const q = -u * TAU, r = lerp(0.62, 0.17, v); return [1.55 + Math.sin(q) * r, lerp(2.62, 3.2, v), 0.02 + Math.cos(q) * r]; }, 18, 2, 0.01, { U: 3, W: 0.8 }), M.copper, O); k.run(back, [[1.55, 3.18, 0.02], [1.55, 4.5, 0.02], [1.55, 4.9, -1.9]], 0.15, M.copper, { every: 1.4, seg: 12 });
    k.cask(g, [6.25, 0.48, CZ + 6.1], { r: 0.38, h: 0.96 }); k.cask(g, [-6.25, 0.48, CZ + 6.1], { r: 0.38, h: 0.96 }); k.crate(g, [0.8, 0.5, 0.6], [-5.4, 0, CZ + 6.5], 0.2); h.colliders.push({ lx: 6.25, lz: CZ + 6.1, r: 0.45 }, { lx: -5.9, lz: CZ + 6.3, r: 0.8 });
    lamps(k, g, 12, 8);
    return finish(h);
  },

  /* ---------------------------------------------------------------- mire */
  *'pleated-house'(w, site) {
    const h = start(w, site.id, 'pleated-house'), k = worksKit(w), { M, g } = h;
    const n = 15, da = TAU / n, Rv = 8.35, Rr = 9.25, Hv = 3.7, Hr = 4.95, rt = 1.5, Tv = 7.5, Tr = 8.05, turn = 0;
    // One fold is two plates of wall and two of roof, hinged on the same three lines; fourteen of them make the house and the fifteenth is the door.
    const ridge = i => turn + i * da, valley = i => turn + (i + 0.5) * da;
    const quad = (A, B, C, D, t, mat, nu = 2, nv = 3) => { const q = (u, v) => [0, 1, 2].map(j => lerp(lerp(A[j], B[j], u), lerp(D[j], C[j], u), v)), U = Math.hypot(...[0, 1, 2].map(j => A[j] - B[j])), W = Math.hypot(...[0, 1, 2].map(j => A[j] - D[j])); return k.add(g, plate(q, nu, nv, t, { U, W, off: [jit(A[0] * 3 + A[2], 3) * 4, jit(A[2] * 5, 4) * 4] }), mat, O); };
    for (let i = 0; i < n; i++) {
      const r = ridge(i), v0 = valley(i - 1), v1 = valley(i), out = 0.55, drop = (Tr - Hr) / (Rr - rt) * out, dv = (Tv - Hv) / (Rv - rt) * out, top = P(r, rt, Tr), T0 = P(v0, rt, Tv), T1 = P(v1, rt, Tv), E = P(r, Rr + out, Hr - drop), E0 = P(v0, Rv + out, Hv - dv), E1 = P(v1, Rv + out, Hv - dv), [a, b] = i % 2 ? [M.timber, M.timberDark] : [M.timberDark, M.timber];
      quad(E0, E, top, T0, 0.07, a, 2, 4); quad(E, E1, T1, top, 0.07, b, 2, 4);
      // A pole along every fold, in and out, and a board over the ridge.
      k.spar(g, P(r, Rr, Hr - 0.17), P(r, rt, Tr - 0.17), [0.13, 0.17], M.timberDark); k.spar(g, P(v1, Rv, Hv - 0.2), P(v1, rt - 0.1, Tv - 0.2), [0.13, 0.17], M.timberDark);
      k.spar(g, [E[0], E[1] + 0.07, E[2]], [top[0], top[1] + 0.07, top[2]], [0.24, 0.05], M.timberDark);
      if (i) { const W = P(r, Rr, -0.9), V0 = P(v0, Rv, -0.9), V1 = P(v1, Rv, -0.9); quad(V0, W, P(r, Rr, Hr - 0.1), P(v0, Rv, Hv - 0.1), 0.07, b, 2, 2); quad(W, V1, P(v1, Rv, Hv - 0.1), P(r, Rr, Hr - 0.1), 0.07, a, 2, 2); wall(h, [V0[0], V0[2]], [W[0], W[2]], 0.36); wall(h, [W[0], W[2]], [V1[0], V1[2]], 0.36); k.bar(g, P(r, Rr - 0.06, -0.3), P(r, Rr - 0.06, Hr - 0.1), 0.09, M.barkDark, { seg: 7 }); }
      k.bar(g, P(v1, Rv + 0.02, -0.9), P(v1, Rv + 0.02, Hv - 0.1), 0.1, M.bark, { seg: 7 });
      if (i % 2) yield;
    }
    // Moss has run down the valleys, where the wet collects, and banked up along the foot.
    for (let i = 0; i < n; i++) { const v = valley(i), half = da * 0.27, q = (s, t) => { const e = Math.abs(s * 2 - 1), R = lerp(Rv + 0.3, rt + 1.6, t), f = (Rv - R) / (Rv - rt), lift = lerp(Hr - Hv, Tr - Tv, f) * e * 0.54; return P(v + (s * 2 - 1) * half, R / Math.cos((s * 2 - 1) * half), lerp(Hv, Tv, f) + lift + 0.19); }; k.add(g, turf(q, 4, 9, 0.07, { rows: 1, blocks: 1, seed: i + 3, shag: 0.1 }), M.turf, O); if (i % 4 === 3) yield; }
    // A louvred crown over the smoke hole, pleated like the rest.
    for (let i = 0; i < n; i++) { const a = ridge(i); k.bar(g, P(a, rt - 0.02, Tr - 0.35), P(a, rt - 0.05, Tr + 0.85), 0.05, M.timberDark, { seg: 6 }); const A = P(valley(i - 1), rt + 0.55, Tr + 0.66), B = P(a, rt + 0.7, Tr + 0.9), C = P(valley(i), rt + 0.55, Tr + 0.66), top = P(a, 0.03, Tr + 1.5), t0 = P(valley(i - 1), 0.03, Tr + 1.48), t1 = P(valley(i), 0.03, Tr + 1.48); quad(A, B, top, t0, 0.05, M.timberDark, 1, 1); quad(B, C, t1, top, 0.05, M.timber, 1, 1); } for (const y of [Tr - 0.3, Tr + 0.72]) k.add(g, new THREE.TorusGeometry(rt - 0.04, 0.06, 6, 30), M.timberDark, [0, y, CZ], [Math.PI / 2, 0, 0]);
    yield;
    // The door, in the gap of the missing fold.
    const dz = CZ + Rv * Math.cos(da / 2) + 0.12; for (const s of [-1, 1]) k.box(g, [0.28, Hv + 0.15, 0.36], M.timberDark, [s * (Rv * Math.sin(da / 2) + 0.06), Hv / 2, dz - 0.1]); k.box(g, [2 * Rv * Math.sin(da / 2) + 0.5, 0.26, 0.38], M.timberDark, [0, Hv + 0.02, dz - 0.1]);
    // Chains hang from fold to fold, link through link, every link cut to one pattern.
    const link = new THREE.TorusGeometry(0.1, 0.027, 5, 9); for (let c = 0; c < 9; c++) { const i = c + 3, A = P(valley(i), Rv - 0.75, Hv - 0.15), B = P(valley(i + 1), Rv - 0.75, Hv - 0.15), line = slack(A, B, 0.75, 17); line.forEach((p, j) => { const q = line[Math.min(17, j + 1)], o = line[Math.max(0, j - 1)], m = k.add(g, link.clone(), (c + 1) % 3 ? M.timber : M.copper, p, null, false); m.rotation.set(0, Math.atan2(-(q[2] - o[2]), q[0] - o[0]), Math.atan2(q[1] - o[1], Math.hypot(q[0] - o[0], q[2] - o[2])), 'YXZ'); m.scale.set(1.25, 0.82, 1); m.rotateX(j % 2 ? 0.75 : -0.75); }); yield; } link.dispose();
    // Behind the plate the bench where they are joined: a row of loose links, a length done, and the reel it goes on to.
    const T = CZ - 5.55; k.board(g, [5.0, 0.08, 1.0], M.timber, [0, 0.9, T], null, true, 0.2); for (const x of [-2.3, 0, 2.3]) { k.box(g, [0.13, 0.88, 0.76], M.timberDark, [x, 0.43, T]); } k.box(g, [4.6, 0.1, 0.1], M.timberDark, [0, 0.32, T]);
    for (let i = 0; i < 22; i++) { const m = k.add(g, new THREE.TorusGeometry(0.1, 0.027, 5, 9), i % 2 ? M.timber : M.copper, [-2.1 + i * 0.15, 0.99, T + 0.12 + 0.03 * Math.sin(i)], [Math.PI / 2 + (i % 2 ? 0.6 : -0.3), 0, 0], false); m.scale.set(1.1, 0.85, 1); } yield; for (let i = 0; i < 16; i++) k.add(g, new THREE.TorusGeometry(0.1, 0.027, 5, 9), i % 3 ? M.timber : M.copper, [-2.0 + jit(i, 3) * 1.5, 0.97 + 0.045 * (i % 3), T - 0.25 + 0.16 * jit(i, 4)], [Math.PI / 2 + (jit(i, 5) - 0.5) * 0.4, 0, 0], false);
    { const x = 1.75; for (const s of [-1, 1]) { k.box(g, [0.09, 0.85, 0.12], M.timberDark, [x + s * 0.42, 1.34, T]); k.disc(g, [0.46, 0.46, 0.05, 22], M.timber, [x + s * 0.3, 1.5, T], [0, 0, Math.PI / 2]); } k.bar(g, [x - 0.55, 1.5, T], [x + 0.62, 1.5, T], 0.035, M.darkSteel, { seg: 8 }); k.bar(g, [x - 0.28, 1.5, T], [x + 0.28, 1.5, T], 0.3, M.sack, { seg: 18 }); k.bar(g, [x + 0.6, 1.5, T], [x + 0.6, 1.78, T], 0.02, M.darkSteel, { seg: 6 }); }
    h.colliders.push({ lx: 0, lz: T, hw: 2.55, hd: 0.55 });
    // The stock they are cut from: peeled rods in bundles on the left; baskets of finished links on the right.
    for (let b = 0; b < 2; b++) { for (let i = 0; i < 9; i++) { const a = i / 8 * TAU, q = i < 8 ? 0.15 : 0; k.bar(g, [-5.9 + Math.sin(a) * q - b * 0.35, 0.2 + b * 0.02 + Math.cos(a) * q, CZ - 1.4 + b * 0.5], [-5.9 + Math.sin(a + 0.3) * q - b * 0.35, 0.2 + b * 0.02 + Math.cos(a + 0.3) * q, CZ + 1.6 + b * 0.4], 0.055, i % 2 ? M.timber : M.barkDark, { seg: 6 }); } for (const z of [-0.7, 1.0]) k.bar(g, [-5.9 - b * 0.35, 0.2, CZ + z + b * 0.4], [-5.9 - b * 0.35, 0.2, CZ + z + 0.09 + b * 0.4], 0.225, M.sack, { seg: 12 }); } h.colliders.push({ lx: -6.05, lz: CZ + 0.3, hw: 0.5, hd: 1.8 });
    for (const [i, [x, z]] of [[5.9, -0.9], [6.1, 0.3], [5.85, 1.5]].entries()) { tub(k, g, [x, 0, CZ + z], 0.46, 0.55, M.timberDark, { level: 0.8 }); for (let j = 0; j < 9; j++) { const a = j * 2.4, q = 0.28 * Math.sqrt(j / 9); k.add(g, new THREE.TorusGeometry(0.1, 0.027, 4, 8), (i + j) % 3 ? M.timber : M.copper, [x + Math.sin(a) * q, 0.49 + 0.03 * (j % 3), CZ + z + Math.cos(a) * q], [1.2 + 0.5 * jit(j, i + 2), jit(j, 4) * 3, 0], false); } h.colliders.push({ lx: x, lz: CZ + z, r: 0.52 }); }
    lamps(k, g, 15, 10);
    return finish(h);
  }
};
