/**
 * thornmere/regions/grove-rooms.js — The first six rooms of the Tapped Grove (the other two, the tally house and the leaning roof, are in `later-rooms.js`). The host frame and what a room must keep clear are in
 * `stations.js`; what the rooms share is that each is a way of keeping the rain off without felling a giant, and no two do it alike:
 *
 *   great vat      a hooped oak vat sixteen metres across, long dry, with a door cut through its staves; casks racked round it by their hoops
 *   four trunks    a shingled cone of roof slung on chains between four living giants, walls of woven rods between the trunks
 *   press house    a half-timbered house, its frame filled with clay, over a timber screw press that squeezes resin out of the scrapings
 *   turf house     logs laid in rings that close over one another to a dome, turf over all of it; a brazier and baskets of charcoal
 *   canvas house   sailcloth stretched from high on a tapped trunk down to a ring of posts, the cut face and its cup right behind the plate
 *   bark house     bent poles under great sheets of shed bark, held down by a second set of poles outside
 */

import * as THREE from 'three';
import { ROOM } from '../site-plan.js';
import { start, finish } from '../stations.js';
import { worksKit, jit, TAU } from '../works/kit.js';
import { shapes } from '../plant.js';
import { noise3 } from '../../ember/kit.js';
import { TREES, STATIONS, inRoom } from './grove-plan.js';
import { lerp, smooth, mesh, sheet, cord, slack, chain, cutFace } from './grove-trunks.js';

const { limb } = shapes;
const CZ = ROOM.cz;
const wall = (h, [ax, az], [bx, bz], r = 0.42) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / (r * 1.3))); for (let i = 0; i <= n; i++) h.colliders.push({ lx: ax + (bx - ax) * i / n, lz: az + (bz - az) * i / n, r }); };
/** Colliders round the room at radius `R`, open `gap` radians each side of the door. */
const round = (h, R, gap, r = 0.45) => { const n = Math.ceil((TAU - 2 * gap) * R / (r * 1.3)); for (let i = 0; i <= n; i++) { const a = gap + (TAU - 2 * gap) * i / n; h.colliders.push({ lx: Math.sin(a) * R, lz: CZ + Math.cos(a) * R, r }); } };
const lamps = (k, g, y = 4.75, x = 2.7) => { k.lamp(g, -x, y, 1.6); k.lamp(g, x, y, 5.4, { intensity: 6, distance: 12 }); };
/** Columns `i0` to `i0 + n` of a sheet `I` by `J`, shaded as the whole of it is: a big thing in lengths, each with bounds of its own. */
function cutOut(whole, I, J, i0, n) {
  const g = new THREE.BufferGeometry(), idx = [], W = n + 1;
  for (const [name, { itemSize, array }] of Object.entries(whole.attributes)) { const out = []; for (let j = 0; j <= J; j++) for (let i = i0; i <= i0 + n; i++) { const e = (j * (I + 1) + i) * itemSize; for (let q = 0; q < itemSize; q++) out.push(array[e + q]); } g.setAttribute(name, new THREE.Float32BufferAttribute(out, itemSize)); }
  for (let j = 0; j < J; j++) for (let i = 0; i < n; i++) { const a = j * W + i; idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  g.setIndex(idx); return g;
}
/** A sheet seen from both sides. */
const both = (k, g, n, m, at, mat) => { k.add(g, sheet(n, m, at), mat, [0, 0, 0]); k.add(g, sheet(n, m, at, true), mat, [0, 0, 0], null, false); };

/** A cask lying down, its head toward (or away from) the way `yaw` looks, with a hooped mark on its head: iron, copper or brass. */
function lyingCask(k, g, [x, y, z], yaw, mark, { r = 0.37, h = 0.92 } = {}) {
  const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = yaw; g.add(b);
  k.cask(b, [0, 0, 0], { r, h, rot: [Math.PI / 2, 0, 0], mat: jit(x * 3.1 + z, 2) < 0.5 ? k.M.timber : k.M.timberDark });
  k.disc(b, [0.1, 0.1, 0.02, 14], mark, [0, 0, h / 2 - 0.045], [Math.PI / 2, 0, 0]); k.disc(b, [0.028, 0.034, 0.07, 8], k.M.timber, [0, -r * 0.55, h / 2 - 0.03], [Math.PI / 2, 0, 0]);
}
/** A rack of casks along local x, `n` wide and `m` high, its middle at `p`, facing `yaw`. */
function rack(k, g, [x, z], yaw, n, m, marks) {
  const { M } = k, b = new THREE.Group(); b.position.set(x, 0, z); b.rotation.y = yaw; g.add(b); const step = 0.84, W = n * step;
  for (const e of [-1, 1]) for (const d of [-0.3, 0.3]) k.box(b, [0.12, m * 0.86 + 0.12, 0.12], M.timberDark, [e * (W / 2 + 0.07), (m * 0.86 + 0.12) / 2, d]);
  for (let j = 0; j < m; j++) { for (const d of [-0.28, 0.28]) k.box(b, [W + 0.28, 0.1, 0.1], M.timberDark, [0, 0.14 + j * 0.86, d]); for (let i = 0; i < n; i++) lyingCask(k, b, [(i - (n - 1) / 2) * step, 0.56 + j * 0.86, 0], 0, marks[j % marks.length]); }
}
/** Boards fanned in a ring round (0, z0): from radius r0 at y0 out to r1 at y1, lapped at their edges. */
export function fan(k, g, { n, r0, r1, y0, y1, t = 0.035, mats, turn = 0, z = CZ, rag = 0.1, skip = null }) {
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * TAU; if (skip?.(a)) continue; const da = Math.PI / n * 1.07, lift = (i % 2) * t * 0.7, o = r1 + (jit(i, r1) - 0.3) * rag, yo = y1 + (y0 - y1) * (r1 - o) / (r1 - r0 || 1), P = (r, s, y) => [Math.sin(a + s * da) * r / Math.cos(da), y + lift, z + Math.cos(a + s * da) * r / Math.cos(da)];
    const top = [P(r0, -1, y0), P(r0, 1, y0), P(o, 1, yo), P(o, -1, yo)], bot = top.map(([x, y, zz]) => [x, y - t, zz]), L = Math.hypot(r1 - r0, y1 - y0), pos = [], uv = [], idx = [], w = 2 * r1 * da, boards = Math.max(1, Math.round(w / 0.36)), u0 = 0.1265 + 0.2227 * Math.floor(jit(i, 3) * 9), v0 = jit(i, 5) * 5;
    const quad = (q, u, h) => { const b = pos.length / 3; for (const p of q) pos.push(...p); uv.push(u0, v0, u0 + u, v0, u0 + u, v0 + h, u0, v0 + h); idx.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    quad(top, boards * 0.21, L); quad([bot[1], bot[0], bot[3], bot[2]], boards * 0.21, L); quad([top[1], bot[1], bot[2], top[2]], 0.03, L); quad([bot[0], top[0], top[3], bot[3]], 0.03, L); quad([top[3], top[2], bot[2], bot[3]].map((p, j, q) => q[j]), 0.2, 0.03);
    k.add(g, mesh(pos, uv, idx), mats[Math.floor(jit(i, 7) * mats.length)], [0, 0, 0]);
  }
}

export const GROVE_ROOMS = {
  /* ---------------------------------------------------------------- 1 */
  *'great-vat'(w, site) {
    const h = start(w, site.id, 'great-vat'); const k = worksKit(w), { M, g } = h;
    const N = 56, H = 6.5, R = 8.5, da = Math.PI / N, belly = y => R + 0.42 * (1 - ((y - H * 0.48) / (H * 0.52)) ** 2) - 0.3, gap = 2;
    const P = (a, r, y) => [Math.sin(a) * r, y, CZ + Math.cos(a) * r];
    // The staves: thick, bellied, each its own width and tone, a dark joint between one and the next.
    for (let i = 0; i < N; i++) {
      const q = Math.min(i, N - 1 - i), y0 = q < gap ? 3.72 : -0.12, a = (i + 0.5) / N * TAU, top = H + 0.02 + jit(i, 3) * 0.06, half = da * 1.002, T = 0.17, rows = q < gap ? 3 : 5, u0 = 0.1265 + 0.2227 * Math.floor(jit(i, 2) * 9), v0 = jit(i, 4) * 7, mat = jit(i, 8) < 0.6 ? M.timber : M.timberDark, y = j => lerp(y0, top, j / rows);
      for (const [r0, f] of [[0, false], [-T, true]]) k.add(g, sheet(3, rows, (s, j) => { const e = s / 1.5 - 1, edge = Math.abs(e) > 0.99 ? 0.02 : 0; return [...P(a + e * half, belly(y(j)) + r0 + (f ? edge : -edge), y(j)), u0 + (s / 3) * 0.64, y(j) + v0]; }, f), mat, [0, 0, 0]);
      for (const e of [-1, 1]) k.add(g, sheet(1, rows, (s, j) => [...P(a + e * half, belly(y(j)) - (s ? T : 0.02), y(j)), u0 + s * 0.06, y(j) + v0], e < 0), mat, [0, 0, 0], null, false);
      k.add(g, sheet(3, 1, (s, j) => [...P(a + (s / 1.5 - 1) * half, belly(top) - j * T, top), u0 + s * 0.2, j * 0.1], false), mat, [0, 0, 0], null, false);
      if (y0 > 0) k.add(g, sheet(3, 1, (s, j) => [...P(a + (s / 1.5 - 1) * half, belly(y0) - j * T, y0), u0 + s * 0.2, j * 0.1], true), mat, [0, 0, 0], null, false);
      if (i % 5 === 4) yield;
    }
    // Hoops. Those the door cuts end in a riveted plate on each side of it.
    const cut = (gap / N) * TAU + 0.02;
    for (const y of [0.42, 1.45, 2.6, 4.05, 5.1, 6.05]) {
      const a0 = y < 3.7 ? cut : 0, a1 = TAU - a0, n = 6, lengths = 8, r = belly(y) + 0.012, hh = 0.13;
      for (let q = 0; q < lengths; q++) { const b0 = lerp(a0, a1, q / lengths), b1 = lerp(a0, a1, (q + 1) / lengths);
      k.add(g, sheet(n, 1, (i, j) => { const a = lerp(b0, b1, i / n), yy = y - hh / 2 + j * hh; return [...P(a, belly(yy) + 0.045, yy), a * r, yy]; }), M.rusted, [0, 0, 0]);
      for (const [e, f] of [[1, true], [0, false]]) k.add(g, sheet(n, 1, (i, j) => { const a = lerp(b0, b1, i / n), yy = y + (e ? hh / 2 : -hh / 2); return [...P(a, belly(yy) + j * 0.045, yy), a * r, j * 0.05]; }, !f), M.rusted, [0, 0, 0], null, false); }
      const ends = a0 ? [a0 + 0.02, a1 - 0.02] : [2.2, 5.0];
      for (const a of ends) { k.board(g, [0.4, 0.2, 0.03], M.rusted, P(a, r + 0.055, y), [0, a, 0], false); k.rivets(g, [-0.13, -0.045, 0.045, 0.13].flatMap(q => [-0.05, 0.05].map(e => P(a + q / r, r + 0.072, y + e))), p => [p[0], 0, p[2] - CZ], 0.017, M.darkSteel); }
      yield;
    }
    // The door: a frame let into the cut, a head beam, an iron sill.
    const dx = Math.sin(cut) * R - 0.1, dz = CZ + Math.cos(cut) * R + 0.02;
    for (const s of [-1, 1]) k.box(g, [0.26, 3.72, 0.44], M.timberDark, [s * (dx - 0.05), 1.84, dz]); k.box(g, [2 * dx + 0.5, 0.3, 0.46], M.timberDark, [0, 3.58, dz + 0.02]); k.board(g, [2 * dx - 0.3, 0.04, 0.4], M.rusted, [0, 0.03, dz], null, false);
    // The lid, let in under the staves' ends: boards on three beams, with a hatch by the back where the filling pipe came in.
    const lid = 5.95, inn = belly(lid) - 0.24;
    for (let i = 0; i < 38; i++) { const x = (i + 0.5) / 38 * 2 * inn - inn, L = 2 * Math.sqrt(Math.max(0.2, inn * inn - x * x)), hatch = Math.abs(x - 3.2) < 0.7; for (const [z0, z1] of hatch ? [[CZ - L / 2, CZ - 5.2], [CZ - 3.6, CZ + L / 2]] : [[CZ - L / 2, CZ + L / 2]]) if (z1 > z0 + 0.1) k.board(g, [2 * inn / 38 - 0.012, 0.07, z1 - z0], i % 3 ? M.timber : M.timberDark, [x, lid + 0.008 * (i % 2), (z0 + z1) / 2], null, true, 0.3); }
    yield;
    for (const z of [-4.4, 0, 4.4]) { const L = 2 * Math.sqrt(inn * inn - z * z); k.box(g, [L, 0.32, 0.26], M.timberDark, [0, lid - 0.22, CZ + z]); for (const s of [-1, 1]) { k.box(g, [0.26, lid - 0.38, 0.26], M.timberDark, [s * 5.9, (lid - 0.38) / 2, CZ + z]); k.spar(g, [s * 5.85, 4.5, CZ + z], [s * 4.7, lid - 0.4, CZ + z], [0.14, 0.14], M.timberDark); h.colliders.push({ lx: s * 5.9, lz: CZ + z, r: 0.24 }); } }
    // Resin set in the seams and in a skirt round the foot, from when it held any.
    for (let i = 0; i < 30; i++) { const a = cut + 0.1 + (TAU - 2 * cut - 0.2) * jit(i, 9), y0 = 0.1 + 0.2 * jit(i, 2), L = 0.5 + 1.8 * jit(i, 5) ** 2, i0 = Math.round(a / TAU * N) / N * TAU; cord(k, g, Array.from({ length: 5 }, (_, j) => P(i0, belly(y0 + L * j / 4) - 0.175, y0 + L * j / 4)), t => 0.028 * (1 - t * 0.75), M.resin, 5, false); }
    yield;
    // Casks racked round the back by the metal of their marks: iron, copper, brass.
    for (const [a, mark] of [[-0.92, M.rusted], [0, M.copper], [0.92, M.brass]]) { const q = Math.PI + a, r = a ? 6.5 : 6.75; rack(k, g, [Math.sin(q) * r, CZ + Math.cos(q) * r], q + Math.PI, a ? 4 : 5, 2, [mark]); for (const e of [-1.3, 0, 1.3]) h.colliders.push({ lx: Math.sin(q) * r + Math.cos(q) * e, lz: CZ + Math.cos(q) * r - Math.sin(q) * e, r: 0.65 }); yield; }
    for (const [x, z, mark] of [[6.9, 3.2, M.rusted], [-6.85, 3.6, M.brass]]) { k.cask(g, [x, 0.5, z], { r: 0.4, h: 1.0 }); k.disc(g, [0.1, 0.1, 0.02, 14], mark, [x, 0.97, z]); h.colliders.push({ lx: x, lz: z, r: 0.5 }); }
    k.turned(g, [[0, 0], [0.3, 0], [0.36, 0.5], [0.33, 0.5], [0.3, 0.44], [0, 0.44]], M.timber, [6.4, 0, 1.8], 16); k.disc(g, [0.3, 0.3, 0.02, 14], M.resin, [6.4, 0.44, 1.8]); h.colliders.push({ lx: 6.4, lz: 1.8, r: 0.4 });
    round(h, R - 0.02, cut + 0.03);
    lamps(k, g, 4.7);
    return finish(h);
  },

  /* ---------------------------------------------------------------- 2 */
  *'four-trunks'(w, site, stems) {
    const h = start(w, site.id, 'four-trunks'); const k = worksKit(w), { M, g } = h, R = 7.65, E = 4.95, A = 7.7;
    // The cone: four courses of split shingles on rafters, a ring beam at its eaves, a cowl at its top.
    const course = 4; for (let c = 0; c < course; c++) { const a = c / course, b = (c + 1) / course, r0 = lerp(0.55, R + 0.35, a) - 0.12, r1 = lerp(0.55, R + 0.35, b) + 0.14, Y = r => lerp(A, E + 0.1, (r - 0.55) / (R - 0.2)) + (r1 - r) / (r1 - r0) * 0.05 - 0.03; fan(k, g, { n: 16 + c * 14, r0, r1, y0: Y(r0), y1: Y(r1), mats: [M.timber, M.timberDark, M.timber], turn: c * 0.07, rag: 0.22 }); yield; }
    fan(k, g, { n: 9, r0: 0.02, r1: 0.95, y0: A + 0.5, y1: A + 0.12, mats: [M.rusted], rag: 0 });
    const ring = 16, at = (a, r, y) => [Math.sin(a) * r, y, CZ + Math.cos(a) * r];
    for (let i = 0; i < ring; i++) { const a = (i + 0.5) / ring * TAU, b = (i + 1.5) / ring * TAU; k.spar(g, at(a, R - 0.15, E - 0.12), at(b, R - 0.15, E - 0.12), [0.2, 0.26], M.timberDark); k.spar(g, at(a, R - 0.1, E - 0.02), at(a, 0.35, A - 0.16), [0.12, 0.16], M.timberDark); }
    yield;
    // Each corner is a living giant: a double band round it high up, and two chains down to the ring.
    const s = STATIONS.find(q => q.id === site.id), corner = TREES.filter(t => t.tap === 'post');
    for (const t of corner) {
      const stem = stems[t.id], [u, v] = [t.u - s.at[0], t.v - s.at[1]], x = u * s.face[1] - v * s.face[0], z = u * s.face[0] + v * s.face[1] + CZ, a = Math.atan2(x, z - CZ), dir = Math.atan2(-v, -u), G = s.top;
      const eye = q => { const p = stem.skin(dir + q, G + 9.3, 0.06), du = p[0] - s.at[0], dv = p[2] - s.at[1]; return [du * s.face[1] - dv * s.face[0], 9.3, du * s.face[0] + dv * s.face[1] + CZ]; };
      for (const e of [-1, 1]) { chain(k, g, at(a + e * 0.3, R - 0.15, E + 0.05), eye(-e * 0.3), { link: 0.24, r: 0.02 }); k.add(g, new THREE.TorusGeometry(0.09, 0.022, 6, 14), M.darkSteel, at(a + e * 0.3, R - 0.15, E + 0.06), [0, a, 0], false); }
      // A pad of rope where the ring leans on the bark.
      cord(k, g, [at(a - 0.09, R + 0.06, E - 0.28), at(a, R + 0.1, E - 0.12), at(a + 0.09, R + 0.06, E + 0.04)], 0.07, M.sack, 7, false);
      yield;
    }
    // Woven walls: stakes, and rods bent in and out of them, left open under the eaves for the light.
    const weave = (x0, z0, x1, z1, H, seed) => {
      const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(2, Math.round(L / 0.8)), d = [(x1 - x0) / L, (z1 - z0) / L], o = [-d[1], d[0]];
      for (let i = 0; i <= n; i++) { const t = i / n * L, hh = H + 0.14 + 0.25 * jit(i, seed); cord(k, g, [[x0 + d[0] * t, -0.12, z0 + d[1] * t], [x0 + d[0] * t + (jit(i, seed + 1) - 0.5) * 0.03, hh / 2, z0 + d[1] * t], [x0 + d[0] * t, hh, z0 + d[1] * t]], 0.032, M.barkDark, 6); }
      const rows = Math.round(H / 0.122);
      for (let j = 0; j < rows; j++) { const m = n * 2, y = 0.07 + j * 0.122 + 0.016 * jit(j, seed); cord(k, g, Array.from({ length: m + 1 }, (_, i) => { const t = i / m * L, side = Math.cos(i * Math.PI / 2 + j * Math.PI) * 0.056; return [x0 + d[0] * t + o[0] * side, y + 0.022 * noise3(i * 0.7, j * 1.3, seed, 4), z0 + d[1] * t + o[1] * side]; }), 0.042 + 0.018 * jit(j, seed + 3), j % 3 ? M.barkShell : M.bark, 4, j % 2 === 0); }
    };
    const W = 7.6, I = 4.35;
    weave(-W, CZ - I, -W, CZ + I, 2.7, 1); yield; weave(W, CZ - I, W, CZ + I, 2.7, 2); yield; weave(-I, CZ - W, I, CZ - W, 3.0, 3); yield;
    for (const e of [-1, 1]) { weave(e * 2.05, CZ + W, e * I, CZ + W, 1.5, 5 + e); wall(h, [e * W, CZ - I - 1], [e * W, CZ + I + 1], 0.4); wall(h, [e * 2.3, CZ + W], [e * (I + 1), CZ + W], 0.4); }
    wall(h, [-I - 1, CZ - W], [I + 1, CZ - W], 0.4);
    // Straining: cloth cones of raw resin hung from the ring, dripping clear into a trough behind the plate.
    k.box(g, [6.6, 0.2, 0.2], M.timberDark, [0, 4.3, -4.2]); for (const e of [-1, 1]) { k.box(g, [0.2, 4.3, 0.2], M.timberDark, [e * 3.2, 2.15, -4.2]); k.spar(g, [e * 3.2, 3.4, -4.2], [e * 2.3, 4.24, -4.2], [0.12, 0.12], M.timberDark); h.colliders.push({ lx: e * 3.2, lz: -4.2, r: 0.3 }); }
    for (const [i, x] of [-2.05, -0.7, 0.7, 2.05].entries()) {
      const y = 3.35 - 0.12 * jit(i, 2), f = 0.9 + 0.2 * jit(i, 5);
      k.add(g, sheet(16, 7, (a, j) => { const q = a / 16 * TAU, t = j / 7, r = 0.44 * f * Math.pow(t, 0.72) + 0.012 + 0.02 * Math.sin(q * 5 + i) * t; return [x + Math.sin(q) * r, y - 1.25 + t * 1.25, -4.2 + Math.cos(q) * r, a * 0.055, t * 0.4, [lerp(0.62, 1, t), lerp(0.42, 0.95, t), lerp(0.2, 0.84, t)]]; }), M.canvas, [0, 0, 0]);
      k.add(g, new THREE.TorusGeometry(0.44 * f, 0.02, 6, 20), M.rusted, [x, y, -4.2], [Math.PI / 2, 0, 0], false); k.disc(g, [0.41 * f, 0.41 * f, 0.02, 18], M.resin, [x, y - 0.09, -4.2]);
      for (let q = 0; q < 3; q++) { const a = q / 3 * TAU + i; k.bar(g, [x + Math.sin(a) * 0.44 * f, y, -4.2 + Math.cos(a) * 0.44 * f], [x, 4.22, -4.2], 0.008, M.sack, { seg: 4 }); }
      k.bar(g, [x, 0.95, -4.2], [x, y - 1.25, -4.2], 0.006, M.resin, { seg: 5 });
    }
    k.box(g, [5.6, 0.08, 0.62], M.timber, [0, 0.62, -4.2]); for (const e of [-1, 1]) k.box(g, [5.6, 0.36, 0.07], M.timber, [0, 0.8, -4.2 + e * 0.31]); for (const e of [-1, 1]) k.box(g, [0.07, 0.36, 0.62], M.timber, [e * 2.78, 0.8, -4.2]); for (const x of [-2, 0, 2]) k.box(g, [0.14, 0.6, 0.6], M.timberDark, [x, 0.29, -4.2]); k.box(g, [5.46, 0.02, 0.54], M.resin, [0, 0.9, -4.2], null, false);
    h.colliders.push({ lx: 0, lz: -4.2, hw: 2.8, hd: 0.4 });
    for (const [x, z] of [[-5.9, 3.6], [-5.75, 2.6], [5.9, -2.2]]) { k.cask(g, [x, 0.49, z]); h.colliders.push({ lx: x, lz: z, r: 0.45 }); }
    lamps(k, g, 4.75);
    return finish(h);
  },

  /* ---------------------------------------------------------------- 3 */
  *'press-house'(w, site) {
    const h = start(w, site.id, 'press-house'); const k = worksKit(w), { M, g } = h, W = 6.7, D = 6.6, H = 4.95, RISE = 4.1, zb = CZ - D, zf = CZ + D;
    /** One wall of clay between timbers, from `a` to `b` in plan, `top(t)` its height at t metres along; `door` leaves out [t0, t1, height]. */
    const daub = function* (a, b, top, posts, door, seed, braces) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], o = [d[1], -d[0]], at = (t, y, q) => [a[0] + d[0] * t + o[0] * q, y, a[1] + d[1] * t + o[1] * q], yaw = Math.atan2(-d[1], d[0]);
      const spans = []; for (let i = 0; i + 1 < posts.length; i++) spans.push([posts[i], posts[i + 1]]);
      for (const [i, [t0, t1]] of spans.entries()) {
        const over = door && t0 >= door[0] - 0.01 && t1 <= door[1] + 0.01, y0 = over ? door[2] : 0.22, n = 5;
        for (const [q, f] of [[0.085, false], [-0.085, true]]) k.add(g, sheet(n, 7, (x, j) => {
          const t = lerp(t0, t1, x / n), y = lerp(y0, top(t), j / 7), e = Math.min(x, n - x) / n, c = 0.86 + 0.3 * noise3(t * 1.1, y * 1.2, seed + q, 5) - 0.42 * Math.exp(-(y - 0.2) * 1.7) - 0.16 * smooth(0.55, 0.75, noise3(t * 4.5, y * 1.1, seed, 8));
          return [...at(t, y, q + (q > 0 ? 1 : -1) * (0.018 * smooth(0, 0.2, e) + 0.02 * (noise3(t * 2.6, y * 2.6, seed, 3) - 0.5))), t, y, [c, c * 0.97, c * 0.92]];
        }, f), M.daub, [0, 0, 0]);
        if (braces?.includes(i)) { const s = i % 2 ? 1 : 0; for (const q of [0.07, -0.07]) k.spar(g, at(s ? t0 + 0.1 : t1 - 0.1, 0.3, q), at(s ? t1 - 0.1 : t0 + 0.1, Math.min(top(t0), top(t1), H) - 0.2, q), [0.17, 0.09], M.timberDark); }
        else if (!over) k.spar(g, at(t0, H * 0.5, 0), at(t1, H * 0.5, 0), [0.17, 0.25], M.timberDark);
      }
      for (const t of posts) { const y0 = door && t > door[0] + 0.01 && t < door[1] - 0.01 ? door[2] : -0.1; k.box(g, [0.25, top(t) - y0, 0.29], M.timberDark, at(t, (top(t) + y0) / 2, 0), [0, yaw, 0]); }
      for (const [t0, t1] of door ? [[0, door[0]], [door[1], L]] : [[0, L]]) k.spar(g, at(t0, 0.12, 0), at(t1, 0.12, 0), [0.24, 0.31], M.timberDark);
      k.spar(g, at(-0.12, H - 0.02, 0), at(L + 0.12, H - 0.02, 0), [0.26, 0.31], M.timberDark); if (door) k.spar(g, at(door[0], door[2], 0), at(door[1], door[2], 0), [0.28, 0.33], M.timberDark);
      yield;
    };
    const gable = t => H + RISE * (1 - Math.abs(t - W) / W) + 0.17, flat = () => H + 0.19, bays = n => Array.from({ length: n + 1 }, (_, i) => i / n);
    yield* daub([-W, zf], [W, zf], gable, [0, 2.4, 4.75, 8.65, 11, 2 * W], [4.75, 8.65, 3.6], 1, [0, 4]);
    yield* daub([W, zb], [-W, zb], gable, bays(6).map(t => t * 2 * W), null, 2, [0, 5]);
    yield* daub([W, zf], [W, zb], flat, bays(6).map(t => t * 2 * D), null, 3, [0, 5]); yield* daub([-W, zb], [-W, zf], flat, bays(6).map(t => t * 2 * D), null, 4, [0, 5]);
    for (const z of [CZ - 3.4, CZ, CZ + 3.4]) { k.truss(g, z, 2 * W, H + 0.08, RISE - 0.05, M.timberDark, 0.22); yield; }
    for (const s of [-1, 1]) for (const f of [0.36, 0.7]) k.spar(g, [s * W * (1 - f), H + RISE * f + 0.12, zb - 0.35], [s * W * (1 - f), H + RISE * f + 0.12, zf + 0.35], [0.14, 0.16], M.timberDark);
    // Shingles, split by hand: course on course up both slopes, over a boarded bed.
    const sl = Math.atan2(RISE, W), Ls = Math.hypot(RISE, W) + 0.75, courses = 8;
    for (const s of [-1, 1]) { for (let i = 0; i < 9; i++) { const z = zb - 0.5 + (i + 0.5) * (2 * D + 1) / 9; k.board(g, [Ls, 0.03, (2 * D + 1) / 9 - 0.01], M.timberDark, [s * (Math.cos(sl) * Ls / 2), H + RISE + 0.24 - Math.sin(sl) * Ls / 2, z], [0, 0, -s * sl], false, 0.1); }
      for (let c = 0; c < courses; c++) { const n = 27, dz = (2 * D + 1.1) / n; for (let i = 0; i < n; i++) { const j = jit(i + c * 41, 3 + s), q = Ls * (c + 0.62) / courses + 0.05 * j, len = Ls / courses * 1.42, up = 0.285 + 0.014 * (i % 2); k.board(g, [len, 0.022, dz * (0.9 + 0.08 * j)], j < 0.55 ? M.timber : M.timberDark, [s * (Math.cos(sl) * q + Math.sin(sl) * up), H + RISE - Math.sin(sl) * q + Math.cos(sl) * up, zb - 0.55 + dz * (i + 0.5 + (c % 2) * 0.3)], [(jit(i, c) - 0.5) * 0.03, 0, -s * (sl - 0.05)], true, 0.6); } yield; } }
    for (let z = zb - 0.5; z < zf + 0.4; z += 1.5) for (const s of [-1, 1]) k.board(g, [0.36, 0.035, 1.56], M.timberDark, [s * 0.14, H + RISE + 0.33, z + 0.75], [0, 0, -s * sl], true, 0.4);
    yield;
    // The press: two posts, a head and a screw as thick as a leg, bearing on a stack of sacks full of scrapings.
    const [px, pz] = [-4.35, -3.0];
    for (const s of [-1, 1]) { k.box(g, [0.36, 3.7, 0.4], M.timberDark, [px + s * 1.05, 1.85, pz]); h.colliders.push({ lx: px + s * 1.05, lz: pz, r: 0.3 }); }
    k.box(g, [2.9, 0.46, 0.5], M.timberDark, [px, 3.3, pz]); k.box(g, [2.9, 0.34, 1.3], M.timberDark, [px, 0.42, pz]); for (const s of [-1, 1]) k.box(g, [0.4, 0.26, 1.2], M.timberDark, [px + s * 0.9, 0.13, pz]);
    k.add(g, sheet(20, 78, (i, j) => { const a = i / 20 * TAU, y = 2.12 + j / 78 * 2.35, r = 0.135 + 0.028 * Math.sin(y / 0.115 * TAU - a); return [px + Math.sin(a) * r, y, pz + Math.cos(a) * r, a * 0.13, y]; }), M.timber, [0, 0, 0]);
    k.disc(g, [0.25, 0.25, 0.34, 14], M.timber, [px, 2.3, pz]); for (const y of [2.17, 2.43]) k.disc(g, [0.262, 0.262, 0.045, 16], M.rusted, [px, y, pz]); k.bar(g, [px - 1.35, 2.3, pz + 0.85], [px + 0.62, 2.3, pz - 0.4], 0.045, M.timber, { seg: 8, cast: true });
    k.box(g, [1.45, 0.22, 1.1], M.timberDark, [px, 1.98, pz]);
    for (let i = 0; i < 6; i++) { const y = 0.7 + i * 0.205; k.add(g, sheet(22, 6, (a, j) => { const q = a / 22 * TAU, v = j / 6 * Math.PI, c = Math.cos(q), s = Math.sin(q), sq = 1 / Math.pow(c ** 4 + s ** 4, 0.25), r = 0.52 * Math.pow(Math.sin(v), 0.42) * sq; return [px + s * r * 1.18, y + Math.cos(v) * -0.115 + 0.012 * noise3(c * 3, i, s * 3, 5), pz + c * r * 0.86, a * 0.05, j * 0.05, [0.85, 0.66, 0.42]]; }), M.canvas, [0, 0, 0]); if (i) k.board(g, [1.24, 0.018, 0.94], M.timber, [px, y - 0.108, pz], null, false, 0.2); }
    for (const [x, L] of [[-0.42, 0.3], [0.1, 0.42], [0.5, 0.22]]) cord(k, g, [[px + x, 0.72 + L, pz + 0.49], [px + x, 0.66, pz + 0.53], [px + x, 0.56, pz + 0.66]], t => 0.014 + 0.012 * t, M.resin, 5, false);
    k.box(g, [2.3, 0.015, 0.44], M.resin, [px, 0.6, pz + 0.42], null, false); k.cask(g, [px + 0.2, 0.3, pz + 1.1], { r: 0.34, h: 0.55 }); k.disc(g, [0.27, 0.27, 0.02, 14], M.resin, [px + 0.2, 0.555, pz + 1.1]);
    h.colliders.push({ lx: px, lz: pz, hw: 1.2, hd: 0.7 }, { lx: px + 0.2, lz: pz + 1.1, r: 0.38 });
    yield;
    // Sacks of scrapings waiting on the other side, and the scraping irons on their pegs.
    const bag = (x, y, z, yaw, seed) => { const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.y = yaw; g.add(b); k.add(b, sheet(14, 8, (a, j) => { const q = a / 14 * TAU, t = j / 8, e = Math.sin(Math.PI * Math.min(0.985, Math.max(0.015, t))), r = Math.pow(e, 0.4) * (1 + 0.12 * (noise3(Math.sin(q) * 2 + seed, t * 4, Math.cos(q) * 2, 6) - 0.5)), c = 0.8 + 0.25 * noise3(q, t * 3, seed, 7); return [(t - 0.5) * 0.94, 0.17 + Math.sin(q) * 0.17 * r * (Math.sin(q) < 0 ? 0.94 : 1.05), -Math.cos(q) * 0.27 * r, a * 0.05, t * 0.32, [c, c * 0.94, c * 0.82]]; }), M.canvas, [0, 0, 0]); };
    for (const [i, [x, y, z]] of [[4.7, 0, -4.2], [4.75, 0, -3.55], [4.65, 0, -2.9], [5.4, 0.01, -3.9], [4.72, 0.31, -3.9], [4.7, 0.31, -3.25], [4.72, 0.61, -3.55]].entries()) bag(x, y, z, (jit(i, 3) - 0.5) * 0.3, i);
    h.colliders.push({ lx: 4.85, lz: -3.55, hw: 0.75, hd: 1.0 });
    k.board(g, [3.4, 0.14, 0.05], M.timber, [4.1, 2.2, zb + 0.17]); for (let i = 0; i < 6; i++) { const x = 2.7 + i * 0.56; k.bar(g, [x, 2.24, zb + 0.24], [x, 0.98, zb + 0.24], 0.017, M.timber, { seg: 7 }); k.board(g, [0.14, 0.2, 0.012], M.rusted, [x, 0.9, zb + 0.25], [0.3, 0, 0], false); k.bar(g, [x, 2.2, zb + 0.18], [x, 2.24, zb + 0.3], 0.011, M.darkSteel, { seg: 5 }); }
    wall(h, [-W, zb], [W, zb]); for (const s of [-1, 1]) { wall(h, [s * W, zb], [s * W, zf]); wall(h, [s * 2.35, zf], [s * W, zf]); }
    lamps(k, g, 4.4);
    return finish(h);
  },

  /* ---------------------------------------------------------------- 4 */
  *'turf-house'(w, site) {
    const h = start(w, site.id, 'turf-house'); const k = worksKit(w), { M, g } = h, n = 9, r0 = 7.9;
    // Rings of logs, nine to a ring, each ring turned half a side on the last; above the wall each lies a little further in.
    const courses = []; let y = 0.2, r = r0, dr = 0; while (r > 1.05 && courses.length < 26) { courses.push([y, r]); if (y > 2.6) { dr = Math.min(1.02, dr + 0.09 + dr * 0.09); r -= dr; } y += 0.37; }
    const top = courses[courses.length - 1][0] + 0.25;
    for (const [c, [yy, rr]] of courses.entries()) {
      const turn = (c % 2) * Math.PI / n, L = 2 * rr * Math.tan(Math.PI / n);
      for (let i = 0; i < n; i++) {
        const a = turn + (i / n) * TAU, x = Math.sin(a) * rr, z = CZ + Math.cos(a) * rr, d = [Math.cos(a), -Math.sin(a)], half = L / 2 + 0.24, t = 0.185 * (0.92 + 0.16 * jit(i + c * 9, 2)), ends = [[-half, half]];
        // Where the way in is, the log stops at the door's posts.
        let list = ends; if (yy < 3.5 && Math.cos(a) > 0.5) { const e0 = x + d[0] * -half, e1 = x + d[0] * half, lo = Math.min(e0, e1), hi = Math.max(e0, e1), s = Math.sign(d[0]) || 1; list = []; if (lo < -2.02) list.push([-half, Math.min(half, (-2.02 - x) / d[0] * s * s)]); if (hi > 2.02) list.push([Math.max(-half, (2.02 - x) / d[0]), half]); }
        for (const [q0, q1] of list) if (q1 - q0 > 0.35) g.add(limb(w.ctx, [x + d[0] * q0, yy, z + d[1] * q0], [x + d[0] * q1, yy, z + d[1] * q1], t, t * 0.94, (i + c) % 3 ? M.barkShellV : M.barkDarkV, { seed: c * 31 + i, cols: 8, rows: 2, depth: 0.05 }));
      }
      if (c % 2) yield;
    }
    const outer = yy => { let i = 0; while (i < courses.length - 2 && courses[i + 1][0] < yy) i++; const [a, b] = [courses[i], courses[i + 1]], t = Math.max(0, Math.min(1, (yy - a[0]) / (b[0] - a[0]))); return lerp(a[1], b[1], t) / Math.cos(Math.PI / n) + 0.3; };
    // The turf: a thick coat, slumped toward its foot, cut back round the door.
    const J = 18, I = 60, th = 0.62, gapAt = yy => (yy < 3.75 ? 0.208 + 0.008 * Math.sin(yy * 3) : 0);
    const coat = (a, t, d) => { const yy = lerp(-0.2, top + 0.28, Math.pow(t, 0.92)), base = t > 0.985 ? 0.15 : outer(Math.min(yy, top - 0.3)) * (1 - smooth(top - 0.35, top + 0.3, yy)), c = Math.sin(a), s = Math.cos(a), lump = (noise3(c * 5, yy * 1.2, s * 5, 4) - 0.5) * 0.34 + (noise3(c * 17, yy * 3.4, s * 17, 5) - 0.5) * 0.12, R = base + (0.1 + 0.42 * (1 - t) ** 2) + d * th * 0.3 + lump * (t > 0.95 ? 0.3 : 1); return [c * R, yy + lump * t * 0.5, CZ + s * R]; };
    // Two rows meet at the lintel, one that stops at the door and one that goes over it, so that no light shows at its corners.
    const rowAt = (j, n, end) => { const m = Math.round(n * 0.5); return j < m ? lerp(-0.2, 3.72, j / (m - 1)) : lerp(3.72, end, (j - m) / (n - m)); }, open = (j, n) => j < Math.round(n * 0.5);
    const turf = sheet(I, J, (i, j) => { const yy = rowAt(j, J, top + 0.28), t = Math.pow((yy + 0.2) / (top + 0.48), 1 / 0.92), gp = open(j, J) ? gapAt(yy) : 0, a = lerp(gp, TAU - gp, i / I), p = coat(a, t, 1), c = 0.75 + 0.45 * noise3(p[0] * 0.9, p[1] * 0.9, p[2] * 0.9, 9) - 0.25 * (1 - smooth(0, 0.6, p[1])); return [...p, a * 7.6, yy * 1.15, [c * 0.94, c, c * 0.72]]; });
    for (let q = 0; q < 10; q++) k.add(g, cutOut(turf, I, J, q * 6, 6), M.turf, [0, 0, 0]);
    // Under it, against the logs, birch bark in lapped sheets: what keeps the wet out, and what is seen between the logs from inside.
    const lining = sheet(30, 12, (i, j) => { const yy = rowAt(j, 12, top + 0.2), t = j / 12, gp = open(j, 12) ? 0.2 : 0, a = lerp(gp, TAU - gp, i / 30), R = t > 0.985 ? 0.5 : outer(Math.min(yy, top - 0.3)) * (1 - smooth(top - 0.35, top + 0.3, yy)) + 0.07, c = 0.5 + 0.35 * noise3(i * 1.7, j * 0.8, 2, 7); return [Math.sin(a) * R, yy, CZ + Math.cos(a) * R, a * 7.6, yy, [c, c * 0.9, c * 0.78]]; }, true);
    for (let q = 0; q < 5; q++) k.add(g, cutOut(lining, 30, 12, q * 6, 6), M.barkShellV, [0, 0, 0], null, false);
    yield;
    // Its cut edge at the door, black earth and roots, held by two slabs and a lintel.
    for (const s of [-1, 1]) { both(k, g, 3, 10, (i, j) => { const yy = lerp(-0.2, 3.7, j / 10), a = s * gapAt(yy), R = lerp(8.35, outer(Math.max(0.2, yy)) + 0.1 + 0.42 * (1 - yy / top) ** 2 + th * 0.3 + (noise3(Math.sin(a) * 5, yy * 1.2, Math.cos(a) * 5, 4) - 0.5) * 0.34, i / 3), c = 0.5 + 0.3 * noise3(i, j * 1.4, s, 3); return [Math.sin(a) * R, yy, CZ + Math.cos(a) * R, R, yy, [c, c * 0.82, c * 0.66]]; }, M.turf); k.box(g, [0.34, 3.75, 1.3], M.timberDark, [s * 1.98, 1.8, CZ + 8.3]); k.spar(g, [s * 1.98, -0.1, CZ + 8.98], [s * 1.98, 3.6, CZ + 8.98], [0.4, 0.2], M.timber); }
    k.box(g, [5.0, 0.4, 1.5], M.timberDark, [0, 3.72, CZ + 8.3]); k.box(g, [4.6, 0.16, 0.22], M.timber, [0, 3.55, CZ + 9.0]);
    // The smoke hole's hood.
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.78; k.bar(g, [Math.sin(a) * 0.75, top - 0.1, CZ + Math.cos(a) * 0.75], [Math.sin(a) * 0.75, top + 1.0, CZ + Math.cos(a) * 0.75], 0.045, M.timberDark, { seg: 7 }); } fan(k, g, { n: 10, r0: 0.03, r1: 1.25, y0: top + 1.5, y1: top + 0.95, mats: [M.timber, M.timberDark], rag: 0.2 });
    yield;
    // Burning, and what it leaves: a brazier of iron straps full of coals, charcoal in baskets, a rake and a bellows on the wall.
    const [bx, bz] = [-4.7, -2.7];
    k.turned(g, [[0, 0.55], [0.4, 0.58], [0.56, 0.72], [0.62, 0.95], [0.6, 0.95], [0.54, 0.74], [0, 0.66]], M.darkSteel, [bx, 0, bz], 20); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; k.spar(g, [bx + Math.sin(a) * 0.62, 0, bz + Math.cos(a) * 0.62], [bx + Math.sin(a) * 0.44, 0.7, bz + Math.cos(a) * 0.44], [0.06, 0.05], M.darkSteel); }
    k.add(g, sheet(16, 4, (i, j) => { const a = i / 16 * TAU, q = (1 - j / 4) * 0.575; return [bx + Math.sin(a) * q, 0.88 + 0.09 * (1 - (q / 0.575) ** 2) + 0.05 * noise3(Math.sin(a) * q * 9, 1, Math.cos(a) * q * 9, 4), bz + Math.cos(a) * q, Math.sin(a) * q, Math.cos(a) * q]; }), M.ember, [0, 0, 0], null, false);
    for (let i = 0; i < 16; i++) { const a = jit(i, 2) * TAU, q = 0.5 * Math.sqrt(jit(i, 3)); k.box(g, [0.1 + 0.09 * jit(i, 4), 0.07, 0.08], M.char, [bx + Math.sin(a) * q, 0.97, bz + Math.cos(a) * q], [jit(i, 5), jit(i, 6) * 6, jit(i, 7)], false); }
    h.colliders.push({ lx: bx, lz: bz, r: 0.75 });
    const basket = (x, z, R, seed) => { for (let j = 0; j < 8; j++) { const yy = 0.05 + j * 0.07, q = R * (0.82 + 0.2 * j / 8); cord(k, g, Array.from({ length: 19 }, (_, i) => { const a = i / 18 * TAU, e = q + 0.018 * Math.cos(i * Math.PI + j * Math.PI); return [x + Math.sin(a) * e, yy, z + Math.cos(a) * e]; }), 0.036, j % 2 ? M.barkShell : M.bark, 4, false); } for (let i = 0; i < 22; i++) { const a = jit(i, seed) * TAU, q = R * 0.86 * Math.sqrt(jit(i, seed + 1)); k.box(g, [0.08 + 0.13 * jit(i, 4), 0.08, 0.09], M.char, [x + Math.sin(a) * q, 0.52 + 0.1 * (1 - q / R), z + Math.cos(a) * q], [jit(i, 5) * 2, jit(i, 6) * 6, jit(i, 7) * 2], false); } h.colliders.push({ lx: x, lz: z, r: R + 0.08 }); };
    basket(4.6, -3.0, 0.5, 11); basket(5.65, -2.1, 0.46, 12); basket(3.6, -4.3, 0.44, 13); yield;
    k.logs(g, [-2.4, 0.02, -5.4], 6, 4, 1.1, 0.13, 7); h.colliders.push({ lx: -2.4, lz: -5.4, hw: 0.9, hd: 0.6 });
    round(h, 8.0, 0.31, 0.5); for (const s of [-1, 1]) h.colliders.push({ lx: s * 2.25, lz: CZ + 8.7, r: 0.5 }, { lx: s * 2.4, lz: CZ + 9.3, r: 0.4 });
    lamps(k, g, 4.7, 2.5);
    return finish(h);
  },

  /* ---------------------------------------------------------------- 5 */
  *'canvas-house'(w, site, stems) {
    const h = start(w, site.id, 'canvas-house'); const k = worksKit(w), { M, g } = h, s = STATIONS.find(q => q.id === site.id), mast = TREES.find(t => t.tap === 'mast'), stem = stems[mast.id];
    const to = p => { const du = p[0] - s.at[0], dv = p[2] - s.at[1]; return [du * s.face[1] - dv * s.face[0], p[1] - s.top, du * s.face[0] + dv * s.face[1] + CZ]; }, front = Math.atan2(s.face[1], s.face[0]);
    // The cloth hangs from a hoop on the trunk; its seams run out over ropes to the heads of the posts, and it sags between them.
    const N = 13, TOP = 9.1, R = 8.35, eave = a => lerp(4.1, 3.0, Math.pow(Math.abs(a) / 2.36, 2)), post = i => { const a = lerp(-2.36, 2.36, i / N); return [Math.sin(a) * R, eave(a), CZ + Math.cos(a) * R, a]; };
    const crown = i => { const p = to(stem.skin(front + lerp(-1.5, 1.5, 1 - i / N), s.top + TOP, 0.16)); return [p[0], TOP - 0.25 * Math.abs(i / N - 0.5), p[2]]; };
    // The rope's own line: slack under its weight, so the roof is steep by the trunk and flat at the eaves.
    const rope = (i, t) => { const a = crown(i), b = post(i), q = 1 - t; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - 0.62 * 4 * t * q * (1 - 0.35 * t), lerp(a[2], b[2], t)]; };
    for (let i = 0; i < N; i++) {
      const I = 6, J = 14;
      const at = under => (x, j) => { const t = j / J, f = x / I, p = rope(i, t), q = rope(i + 1, t), wide = Math.hypot(q[0] - p[0], q[2] - p[2]), sag = 0.085 * wide * 4 * f * (1 - f), fold = 0.012 * Math.sin(t * 21 + x * 1.9 + i), c = 0.86 + 0.2 * noise3(i * 3 + f * 2, t * 5, 1, 3) - 0.22 * smooth(0.75, 1, t) - 0.2 * Math.exp(-t * 9) - (x === 0 || x === I ? 0.16 : 0) - 0.15 * smooth(0.6, 0.8, noise3(i * 7 + f * 5, t * 2.2, 4, 6)); return [lerp(p[0], q[0], f), lerp(p[1], q[1], f) - sag + fold - under, lerp(p[2], q[2], f), f * wide * 0.12, t * 1.1, [c, c * 0.955, c * 0.85]]; };
      k.add(g, sheet(I, J, at(0)), M.canvas, [0, 0, 0]); k.add(g, sheet(I / 2, J / 2, (x, j) => at(0.02)(x * 2, j * 2), true), M.canvas, [0, 0, 0], null, false);
      // A hem at the eaves that hangs a hand down, scalloped by its own weight.
      const p = post(i), q = post(i + 1); both(k, g, I, 2, (x, j) => { const f = x / I, wide = Math.hypot(q[0] - p[0], q[2] - p[2]), dip = 0.085 * wide * 4 * f * (1 - f), c = 0.72 - 0.08 * j; return [lerp(p[0], q[0], f) * (1 + 0.004 * j), lerp(p[1], q[1], f) - dip - j * 0.13 * (0.7 + 0.6 * f * (1 - f) * 4), lerp(p[2], q[2], f) + 0.008 * j, f * wide * 0.12, j * 0.02, [c, c * 0.95, c * 0.84]]; }, M.canvas);
      if (i % 3 === 2) yield;
    }
    for (let i = 0; i <= N; i++) {
      const p = post(i), door = Math.abs(p[3]) < 0.2, out = [Math.sin(p[3]), Math.cos(p[3])]; cord(k, g, Array.from({ length: 15 }, (_, j) => { const q = rope(i, j / 14); return [q[0], q[1] + 0.012, q[2]]; }), 0.021, M.sack, 6, false);
      if (door) { /* no post in the way in: that seam's rope runs on out to its peg alone */ continue; }
      g.add(limb(w.ctx, [p[0] * 1.0, -0.2, p[2]], [p[0], p[1] + 0.22, p[2]], 0.1, 0.075, M.barkShellV, { seed: 60 + i, cols: 9, rows: 4, depth: 0.04 })); h.colliders.push({ lx: p[0], lz: p[2], r: 0.2 });
      for (let q = 0; q < 3; q++) k.add(g, new THREE.TorusGeometry(0.094, 0.014, 5, 12), M.sack, [p[0], p[1] + 0.02 + q * 0.028, p[2]], [Math.PI / 2, 0, 0], false);
      // Guy and peg.
      if (Math.abs(p[3]) > 0.5) { const e = [p[0] + out[0] * 0.95, 0.02, p[2] + out[1] * 0.95]; cord(k, g, slack([p[0], p[1] + 0.05, p[2]], e, 0.05, 4), 0.012, M.sack, 5, false); k.bar(g, [e[0] - out[0] * 0.06, 0.16, e[2] - out[1] * 0.06], [e[0] + out[0] * 0.06, -0.2, e[2] + out[1] * 0.06], 0.026, M.timber, { seg: 6 }); }
    }
    yield;
    // Skirts of the same cloth laced between the posts at the sides, and stacked slabs of set resin against the weather behind.
    for (let i = 0; i < N; i++) {
      const p = post(i), q = post(i + 1); if (Math.abs(p[3] + q[3]) / 2 < 0.62) continue; const wide = Math.hypot(q[0] - p[0], q[2] - p[2]), H = 1.55 + 0.5 * smooth(1.1, 2.2, Math.abs(p[3] + q[3]) / 2);
      both(k, g, 9, 5, (x, j) => { const f = x / 9, t = j / 5, edge = Math.min(f, 1 - f), c = 0.55 + 0.34 * t + 0.14 * noise3(i * 5 + f * 3, t * 3, 2, 5), wave = 0.05 * Math.sin(f * 17 + i) * (1 - t) + 0.07 * 4 * f * (1 - f) * t, dir = [Math.sin((p[3] + q[3]) / 2), Math.cos((p[3] + q[3]) / 2)]; return [lerp(p[0], q[0], f) + dir[0] * wave, 0.02 + t * (H - 0.12 * Math.sin(Math.PI * f)) + 0 * edge, lerp(p[2], q[2], f) + dir[1] * wave, f * wide * 0.12, t * H * 0.12, [c, c * 0.95, c * 0.84]]; }, M.canvas);
      cord(k, g, slack([p[0], H, p[2]], [q[0], H, q[2]], 0.1, 5), 0.016, M.sack, 5, false); wall(h, [p[0], p[2]], [q[0], q[2]], 0.3);
    }
    yield;
    // The mast's own hoop, and the cut that feeds the room: behind the plate, where the resin is seen to run.
    const inv = new THREE.Group(); inv.position.set(0, 0, CZ); inv.rotation.y = -Math.atan2(s.face[0], s.face[1]); g.add(inv); const own = new THREE.Group(); own.position.set(-s.at[0], -s.top, -s.at[1]); inv.add(own);
    for (const [i, o] of [-0.36, 0.36].entries()) { cutFace(k, own, stem, front + o, s.top + 1.55, { w: 0.78, tall: 1.6, cup: i * 2, seed: 70 + i }); yield; }
    // A table of moulds: slabs of set resin turned out to cool, clear, brown and black.
    for (const e of [-1, 1]) { const x = e * 4.9; k.box(g, [1.05, 0.07, 3.1], M.timber, [x, 0.86, -2.1]); for (const z of [-3.4, -0.8]) for (const q of [-0.4, 0.4]) k.box(g, [0.1, 0.84, 0.1], M.timberDark, [x + q, 0.42, z]); k.box(g, [0.9, 0.08, 0.08], M.timberDark, [x, 0.3, -3.4]); k.box(g, [0.9, 0.08, 0.08], M.timberDark, [x, 0.3, -0.8]); h.colliders.push({ lx: x, lz: -2.1, hw: 0.55, hd: 1.55 });
      for (let i = 0; i < 5; i++) { const z = -3.3 + i * 0.6; k.box(g, [0.62, 0.05, 0.42], M.timberDark, [x, 0.92, z]); k.box(g, [0.52, 0.09, 0.32], [M.resin, M.resin, M.pitch][(i + (e > 0 ? 1 : 0)) % 3], [x, 0.975, z], [0, (jit(i, 3) - 0.5) * 0.1, 0], false); } }
    lamps(k, g, 4.6, 2.5);
    return finish(h);
  },

  /* ---------------------------------------------------------------- 6 */
  *'bark-house'(w, site) {
    const h = start(w, site.id, 'bark-house'); const k = worksKit(w), { M, g } = h, W = 6.9, H = 6.7, zb = CZ - 6.7, zf = CZ + 6.7;
    // The house's section: poles bent over from foot to foot, upright low down and round at the top.
    const arch = (q, o = 0) => { const a = lerp(Math.PI, 0, q), c = Math.cos(a), s = Math.sin(a), p = 2 / 2.7; return [Math.sign(c) * Math.pow(Math.abs(c), p) * (W + o), Math.pow(Math.max(0, s), p) * (H + o)]; };
    const bow = (z, o, r, seed, mat) => { const pts = []; for (let i = 0; i <= 18; i++) { const [x, y] = arch(i / 18, o); pts.push([x + (noise3(i * 0.5, seed, 1, 3) - 0.5) * 0.08, i === 0 || i === 18 ? -0.2 : y, z + (noise3(i * 0.4, seed, 7, 3) - 0.5) * 0.16]); } cord(k, g, pts, t => r * (1 - 0.3 * Math.sin(Math.PI * t)), mat, 7); };
    for (let i = 0; i < 9; i++) bow(lerp(zb + 0.1, zf - 0.1, i / 8), -0.13, 0.075, i + 1, M.barkShell);
    yield;
    for (const q of [0.12, 0.25, 0.38, 0.5, 0.62, 0.75, 0.88]) { const [x, y] = arch(q, -0.25); cord(k, g, Array.from({ length: 9 }, (_, i) => [x + 0.03 * Math.sin(i * 1.3 + q * 9), y + 0.03 * Math.cos(i * 1.7), lerp(zb - 0.2, zf + 0.2, i / 8)]), 0.05, M.barkShell, 6); }
    yield;
    // Bark: great sheets, each laid over the edge of the one below like shingles, curling a little at the edges, no two of one size.
    const span = [[0, 0.17], [0.14, 0.31], [0.28, 0.45], [0.41, 0.59], [0.55, 0.72], [0.69, 0.86], [0.83, 1]], order = [0, 6, 1, 5, 2, 4, 3];
    for (const [lay, c] of order.entries()) for (let i = 0; i < 6; i++) {
      const [q0, q1] = span[c], L = (zf - zb + 0.9) / 6, z0 = zb - 0.45 + i * L - 0.12 + (c % 2 ? 0.25 : 0) * (i ? 1 : 0), z1 = z0 + L + 0.24, seed = c * 11 + i, off = 0.02 + Math.floor(lay / 2) * 0.03 + (i % 2) * 0.035, n = 9, m = 8;
      const at = d => (x, j) => { const f = x / n, t = j / m, rag = 0.012 * (noise3(t * 5, seed, 1, 6) - 0.5), q = lerp(q0 + (f < 0.05 ? rag : 0), q1 + (f > 0.95 ? rag : 0), f), curl = 0.09 * (Math.pow(Math.abs(t * 2 - 1), 6) + 0.6 * Math.pow(Math.abs(f * 2 - 1), 8)) * noise3(seed, f * 2, t * 2, 7), [px, py] = arch(Math.max(0.004, Math.min(0.996, q)), off + curl + 0.05 * (noise3(f * 3 + seed, t * 3, 2, 8) - 0.5) - d), ck = 0.75 + 0.35 * noise3(seed * 1.7, 2, 3, 4); return [px, c === 0 && x === 0 || c === 6 && x === n ? -0.06 : py, lerp(z0, z1, t) + 0.05 * (noise3(f * 6, seed, t > 0.5 ? 4 : 1, 5) - 0.5) * (j === 0 || j === m ? 1 : 0), t * (z1 - z0), f * 2.6 + seed, ck]; };
      k.add(g, sheet(n, m, at(0), true), seed % 4 ? M.barkV : M.barkDarkV, [0, 0, 0]); k.add(g, sheet(n / 3, m / 2, (x, j) => at(0.05)(x * 3, j * 2)), M.barkShellV, [0, 0, 0], null, false);
      if (i === 5) yield;
    }
    // Poles outside, tied through to those inside, hold it against the wind.
    for (let i = 0; i < 5; i++) bow(lerp(zb + 0.7, zf - 0.7, i / 4), 0.24, 0.058, 20 + i, M.barkDark);
    for (const q of [0.2, 0.42, 0.58, 0.8]) { const [x, y] = arch(q, 0.33); cord(k, g, Array.from({ length: 7 }, (_, i) => [x, y + 0.02 * Math.sin(i * 2 + q * 5), lerp(zb - 0.3, zf + 0.3, i / 6)]), 0.045, M.barkDark, 6); for (let i = 0; i < 5; i++) k.add(g, new THREE.TorusGeometry(0.085, 0.016, 5, 10), M.sack, [x, y - 0.03, lerp(zb + 0.7, zf - 0.7, i / 4)], [0.6, 0.8, 0], false); }
    yield;
    // The ends: upright slabs of bark on a frame, with the way in at the front under a flap tied back.
    const roof = x => { const t = Math.min(0.999, Math.abs(x) / W); return Math.pow(1 - Math.pow(t, 2.7), 1 / 2.7) * H; };
    for (const [z, s, door] of [[zb, -1, false], [zf, 1, true]]) for (let i = 0; i < 15; i++) {
      const x = ((i + 0.5) / 15 * 2 - 1) * W * 0.985, half = W / 15 * 1.12, inner = door && Math.abs(x) < 2.05, y0 = inner ? 3.55 : -0.1, seed = i + (door ? 40 : 60), lift = (i % 2) * 0.05; if (roof(Math.abs(x) + half * 0.2) < y0 + 0.2) continue;
      const at = d => (a, j) => { const px = x + (a / 4 * 2 - 1) * half, t = j / 6, top = roof(Math.min(W * 0.995, Math.abs(px))) - 0.04, y = lerp(y0 + 0.08 * noise3(px * 3, seed, 1, 2), Math.max(y0 + 0.1, top), t), out = lift + 0.07 * (1 - Math.pow((a / 2 - 1), 2)) + 0.03 * (noise3(px * 2, y, seed, 5) - 0.5) - d, c = 0.72 + 0.35 * noise3(seed * 1.3, 1, 2, 4); return [px, y, z + s * (out + 0.02), px, y, c]; };
      k.add(g, sheet(4, 6, at(0), s < 0), i % 3 ? M.barkV : M.barkDarkV, [0, 0, 0]); k.add(g, sheet(4, 6, at(0.05), s > 0), M.barkShellV, [0, 0, 0], null, false);
    }
    yield;
    for (const s of [-1, 1]) { g.add(limb(w.ctx, [s * 2.0, -0.2, zf + 0.12], [s * 2.0, 3.75, zf + 0.12], 0.13, 0.11, M.barkShellV, { seed: 80 + s, cols: 10, rows: 5, depth: 0.05 })); } g.add(limb(w.ctx, [-2.45, 3.62, zf + 0.16], [2.45, 3.62, zf + 0.16], 0.13, 0.12, M.barkShellV, { seed: 83, cols: 10, rows: 5, depth: 0.05 }));
    for (const z of [zb + 0.14, zf - 0.16]) for (const y of [1.7, 4.4]) { const x = W * Math.pow(1 - Math.pow(y / H, 2.7), 1 / 2.7) - 0.1; for (const [a, b] of z > 0 && y < 3 ? [[-x, -2.0], [2.0, x]] : [[-x, x]]) cord(k, g, slack([a, y, z], [b, y, z], 0.02, 4), 0.055, M.barkShell, 6); }
    // Along the walls: a frame each side, bark tubes of set resin on it, sealed with wax and tied, a peg of tags by each.
    for (const s of [-1, 1]) {
      const x = s * 5.55; for (const z of [-4.3, -1.6]) for (const q of [-0.36, 0.36]) k.bar(g, [x + q, 0, z], [x + q, 1.95, z], 0.045, M.barkShell, { seg: 7, cast: true });
      for (const y of [0.55, 1.2, 1.85]) { for (const q of [-0.36, 0.36]) k.bar(g, [x + q, y, -4.5], [x + q, y, -1.4], 0.036, M.barkShell, { seg: 7, cast: true }); for (let i = 0; i < 9; i++) k.board(g, [0.86, 0.022, 0.3], M.timber, [x, y + 0.045, -4.3 + i * 0.336], null, false); }
      for (let l = 0; l < 3; l++) for (let i = 0; i < 6; i++) { const j = jit(i + l * 7, s + 3), z = -4.2 + i * 0.5, y = [0.62, 1.27, 1.92][l] + 0.105, r = 0.1; if (j < 0.12) continue; k.disc(g, [r, r, 0.7, 11], l % 2 ? M.bark : M.barkShell, [x, y, z], [0, 0, Math.PI / 2], true); for (const e of [-1, 1]) k.disc(g, [r * 0.97, r * 0.9, 0.035, 11], [M.resin, M.clay, M.brass][l], [x + e * 0.362, y, z], [0, 0, -e * Math.PI / 2]); for (const e of [-0.2, 0.2]) k.add(g, new THREE.TorusGeometry(r + 0.006, 0.008, 4, 12), M.sack, [x + e, y, z], [0, Math.PI / 2, 0], false); }
      h.colliders.push({ lx: x, lz: -2.95, hw: 0.5, hd: 1.65 }); yield;
    }
    // A pot of wax over a spirit lamp, for the sealing.
    k.turned(g, [[0, 0], [0.2, 0], [0.3, 0.12], [0.32, 0.3], [0.28, 0.42], [0.31, 0.45], [0.27, 0.45], [0.25, 0.36], [0, 0.36]], M.copper, [3.6, 0.52, -4.6], 18); k.disc(g, [0.25, 0.25, 0.015, 16], M.clay, [3.6, 0.89, -4.6]); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; k.bar(g, [3.6 + Math.sin(a) * 0.4, 0, -4.6 + Math.cos(a) * 0.4], [3.6 + Math.sin(a) * 0.22, 0.56, -4.6 + Math.cos(a) * 0.22], 0.016, M.darkSteel, { seg: 6 }); } h.colliders.push({ lx: 3.6, lz: -4.6, r: 0.45 });
    wall(h, [-W, zb], [W, zb]); for (const s of [-1, 1]) { wall(h, [s * W, zb], [s * W, zf]); wall(h, [s * 2.3, zf + 0.1], [s * W, zf + 0.1]); }
    lamps(k, g, 4.7, 2.6);
    return finish(h);
  }
};
void inRoom;
