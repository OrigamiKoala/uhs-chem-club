/**
 * thornmere/regions/rings.js — The Root Rings, built. Three broken walls of root, one inside another, and the works of the coopers who took
 * them over. The plan (walls, rooms, tracks, trees) is `rings-plan.js`; the shapes are `roots.js`; this file is what stands there.
 *
 *   1 bent house    green poles bent over and lashed under a skin of bark, held up by their own spring; where wood is steamed
 *   2 crib house    six sides of whole logs, notched at the corners, each course of the roof laid across the one below, up to a smoke hole
 *   3 root hall     a wall of roots with a bark roof let in behind them; a stump still sits on top, and its roots come down over the eaves
 *   4 wheel house   woven rods, tarred to the waist, under one great cone of thatch; a wheel turns slowly in its rafters
 *   5 great cask    a cask lying on its side, eighteen metres long, bound in iron, with a door in its head
 *   6 heart         the innermost wall, still carrying its tree: a cage of roots, and overhead the knot they made of each other
 *   and the settling tower, which came later (`later-rooms.js`)
 *
 * `buildRings` is a generator: it yields after every few parts, so the world can lay the region while the player drives up to it.
 */

import * as THREE from 'three';
import { ROOM, TAR_LEVEL, hostToWorld } from '../site-plan.js';
import { landHeight, groundHeight, trackAt, regionOf, REGION_HOSTS, TRACK_CLEAR } from '../map-plan.js';
import { STATIONS, WALLS, TREES, HEART, MID, wallTop, wallAway, hollowAway, rimAt } from './rings-plan.js';
import { kitFor, start, finish, ring, jag } from '../stations.js';
import { shapes, buildLampPost } from '../plant.js';
import { barrel } from '../trackside.js';
import { plankGeometry } from '../grain.js';
import { stumpWall, trunkGeometry } from '../trunk.js';
import { rng, noise3 } from '../../ember/kit.js';
import { mergeStatic } from '../../materials/pbr-kit.js';
import { log, wall, fanRoof, segD, bentBeam, ropeGeometry } from './parts.js';
import { sinew, sheet, hoop } from './roots.js';
import { LATER_ROOMS } from './later-rooms.js';

const { tree } = shapes;
const R0 = regionOf('s5-rings');
const CZ = ROOM.cz, TAU = Math.PI * 2;
const land = (u, v) => landHeight(R0.x + u, R0.z + v);
const feet = (u, v) => groundHeight(R0.x + u, R0.z + v);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const board = (k, g, size, mat, at, seed, rot = null, warp = 0.5) => k.add(g, plankGeometry(size, { seed, warp, seg: warp > 0.4 ? 2 : 1 }), mat, at, rot);
/** In a room: `r` metres from its middle at height `y`, `a` round from the door toward +x. */
const P = (a, r, y) => [Math.sin(a) * r, y, CZ + Math.cos(a) * r];

/* ------------------------------------------------------------------ what a cooper has about */

/** Hoops laid down on each other round a peg, none quite over the last. Origin on the ground. */
function hoopStack(k, g, M, [x, y, z], n, R, seed = 1, mat = null) {
  const q = new THREE.Group(); q.position.set(x, y, z); g.add(q);
  for (let i = 0; i < n; i++) k.add(q, hoop(R * (0.93 + jag(i + seed, 2) * 0.1), 0.075, 0.022, { seed: seed + i, seg: 16, under: false }), mat || (i % 3 ? M.timber : M.timberDark), [(jag(i + seed, 3) - 0.5) * 0.1, 0.045 + i * 0.077, (jag(i + seed, 5) - 0.5) * 0.1], [(jag(i + seed, 7) - 0.5) * 0.02, i, 0]);
  return q;
}
/** A cask half raised: its staves stand in a truss hoop and spread at the foot, waiting for the fire that lets them be drawn in. */
function raising(k, g, M, [x, y, z], s = 1, seed = 1) {
  const q = new THREE.Group(); q.position.set(x, y, z); q.scale.setScalar(s); g.add(q);
  const n = 15, prof = v => 0.62 - 0.2 * smooth(0, 0.75, v) - 0.015 * v;
  for (let i = 0; i < n; i++) { const a0 = i / n * TAU + 0.012, a1 = (i + 0.95) / n * TAU, tall = 1.16 + (jag(i + seed) - 0.5) * 0.05; k.add(q, sheet((u, v) => { const a = lerp(a0, a1, u), r = prof(v) * (0.985 + 0.03 * jag(i + seed, 3)); return [Math.sin(a) * r, v * tall, Math.cos(a) * r]; }, 1, 3, 0.03, { seed: seed * 20 + i, board: true }), jag(i + seed, 4) < 0.5 ? M.timber : M.timberDark, [0, 0, 0]); }
  for (const [v, w] of [[0.94, 0.07], [0.74, 0.08]]) k.add(q, hoop(prof(v) + 0.02, w, 0.03, { seed, seg: 20 }), M.rusted, [0, v * 1.16, 0]);
  return q;
}
/** Barrels on their sides in a row, chocked, `n` long along x. */
function barrelRow(ctx, k, g, M, [x, y, z], yaw, n) {
  const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = yaw; g.add(q);
  for (const s of [-1, 1]) k.box(q, [n * 0.94 + 0.2, 0.12, 0.14], M.timberDark, [0, 0.06, s * 0.28]);
  for (let i = 0; i < n; i++) { const b = new THREE.Group(); b.position.set((i - (n - 1) / 2) * 0.94, 0.54, 0); b.rotation.set(Math.PI / 2, 0, jag(i) * 3); q.add(b); barrel(ctx, b, 0, 0, 0, { r: 0.4 }); }
  return q;
}
/** A shaving horse: the long bench a cooper sits astride, with the arm that clamps the stave. */
function horse(k, g, M, [x, y, z], yaw) {
  const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = yaw; g.add(q);
  k.box(q, [0.3, 0.12, 2.0], M.timber, [0, 0.52, 0]);
  for (const [a, b] of [[-0.8, -1], [-0.8, 1], [0.8, 0]]) k.strut(q, [b * 0.08, 0.5, a], [b * 0.3, 0, a * 1.12], 0.045, M.timberDark, 8);
  k.box(q, [0.24, 0.06, 0.9], M.timber, [0, 0.82, 0.42], [-0.24, 0, 0]); k.box(q, [0.1, 1.0, 0.1], M.timberDark, [0, 0.62, 0.3], [0.2, 0, 0]); k.box(q, [0.3, 0.16, 0.18], M.timberDark, [0, 1.12, 0.2]);
  k.add(q, sheet((u, v) => [(0.5 - u) * 0.12, 0.93 + 0.1 * v + 0.05 * Math.sin(v * 3.1), -0.3 + v * 1.25], 1, 4, 0.025, { seed: 5, board: true }), M.timber, [0, 0, 0]);
}

/* ------------------------------------------------------------------ the rooms */

const BUILD = {
  *'bent-house'(w, site, k, h) {
    const { M, g } = h, HI = 8.1, RR = 9.2;
    // A bent pole's own line: straight up from the ground, then over.
    const at = q => { const t = q * Math.PI / 2; return [RR * Math.max(0, Math.cos(t)) ** 0.58, HI * Math.sin(t) ** 0.95]; };
    const qAt = y => 2 / Math.PI * Math.asin(Math.min(1, Math.max(0, y / HI) ** (1 / 0.95)));
    const D = 0.245, n = 15, slot = i => D + (TAU - 2 * D) * i / n;
    for (let i = 0; i <= n; i++) {
      const a = slot(i), pts = [P(a, RR - 0.14, -0.4)]; for (const q of [0.12, 0.28, 0.44, 0.6, 0.76, 0.9]) { const [r, y] = at(q); pts.push(P(a + (jag(i, q * 9) - 0.5) * 0.02, r - 0.15, y - 0.13)); }
      k.add(g, sinew(pts, pts.map((_, j) => lerp(0.14, 0.085, j / 6)), { seed: 40 + i, seg: 5, steps: 9, blade: 0, knots: 0.1 }), M.barkDarkV, [0, 0, 0]);
      if (i % 5 === 4) yield;
    }
    // Poles round it inside the uprights, lashed at every crossing.
    for (const y of [1.3, 2.9, 4.75, 6.5, 7.55]) {
      const [r] = at(qAt(y)), open = y < 4.5 ? D : 0, pts = []; for (let i = 0; i <= 16; i++) pts.push(P(open + (TAU - 2 * open) * i / 16, r - 0.36, y - 0.1));
      k.add(g, sinew(pts, pts.map(() => 0.07), { seed: y * 10, seg: 4, steps: 22, blade: 0, knots: 0.08 }), M.barkV, [0, 0, 0]);
      yield;
    }
    // The skin: sheets of bark, each course over the one below it, and the slot over the door left open to a man's height and half again.
    const ys = [-0.35, 1.55, 3.05, 4.5, 6.05, 7.3, 7.98];
    for (let c = 0; c < 6; c++) {
      const q0 = qAt(ys[c]), q1 = qAt(ys[c + 1]) + (c < 5 ? 0.035 : 0);
      for (let i = c < 3 ? 0 : -1; i < n; i++) {
        const a0 = i < 0 ? -D : slot(i), a1 = i < 0 ? D : slot(i + 1), odd = (i + n + c) % 2, s = c * 30 + i + 3;
        const geo = sheet((u, v) => { const [r, y] = at(lerp(q0, q1, v)), a = lerp(a0 - (odd ? 0.025 : 0), a1 + (odd ? 0.025 : 0), u), curl = 0.05 * (2 * u - 1) ** 2 * odd + (noise3(u * 2 + i, v * 2, c, 61) - 0.5) * 0.12; return P(a, r + 0.02 + 0.07 * odd + 0.05 * (1 - v) + curl, (ys[c] < 0 && v === 0 ? -0.35 : y) + 0.06 * odd - (v === 0 && c ? jag(s, 6) * 0.14 * (0.4 + u) : 0)); }, 2, 2, 0.045, { seed: s });
        k.add(g, geo, jag(s, 2) < 0.4 ? M.bark : M.barkDark, [0, 0, 0]);
        if ((i & 3) === 3) yield;
      }
    }
    for (const y of [2.2, 5.4, 6.9]) { const [r] = at(qAt(y)), open = y < 4.5 ? D : 0, pts = []; for (let i = 0; i <= 24; i++) pts.push(P(open + (TAU - 2 * open) * i / 24, r + 0.2, y + Math.sin(i * 1.9) * 0.05)); k.add(g, sinew(pts, pts.map(() => 0.05), { seed: y * 31, seg: 3, steps: 30, blade: 0 }), M.barkDarkV, [0, 0, 0]); yield; }
    // The smoke hole and its hat.
    for (let i = 0; i < 7; i++) k.strut(g, P(i / 7 * TAU, 3.2, 7.75), P(i / 7 * TAU, 1.7, 8.95), 0.055, M.barkDarkV, 5);
    fanRoof(k, g, { n: 16, r0: 0.05, r1: 3.0, y0: 9.55, y1: 8.4, mats: [M.barkDark, M.bark] });
    // The hood over the way in: three bent poles and a skin.
    const arch = (z, s = 1) => Array.from({ length: 13 }, (_, i) => { const t = Math.PI * i / 12, c = Math.cos(t); return [Math.sign(c) * Math.abs(c) ** 0.5 * 2.42 * s, Math.max(-0.35, Math.max(0, Math.sin(t)) ** 0.72 * 4.95 * s), z]; });
    for (const z of [CZ + RR - 0.5, CZ + RR + 0.55, CZ + RR + 1.6]) { const p = arch(z).map(q => [...q]); p[0][1] = p[12][1] = -1.1; k.add(g, sinew(p, p.map(() => 0.11), { seed: z * 9, seg: 6, steps: 16, blade: 0 }), M.barkV, [0, 0, 0]); }
    for (let i = 0; i < 6; i++) k.add(g, sheet((u, v) => { const t = Math.PI * lerp(i / 6 - 0.012, (i + 1) / 6 + 0.012, u), c = Math.cos(t), o = 1.055 + 0.018 * (i % 2); return [Math.sign(c) * Math.abs(c) ** 0.5 * 2.42 * o, Math.sin(t) < 0.01 ? -1 : Math.sin(t) ** 0.72 * 4.95 * o, CZ + RR - 0.75 + 2.5 * (1 - v) + jag(i) * 0.12 * (1 - v)]; }, 4, 1, 0.045, { seed: 300 + i }), i % 2 ? M.bark : M.barkDark, [0, 0, 0]);
    h.colliders.push(...ring(28, RR - 0.1, 2, () => {}, 0.05)); for (const s of [-1, 1]) wall(h, [s * 2.55, CZ + RR - 0.4], [s * 2.55, CZ + RR + 1.6], 0.35);
    yield;
    // Along the back: a boiler on its fire and the long chest it fills with steam, the ends of what is cooking standing out of it.
    const zb = CZ - 6.1;
    k.box(g, [1.7, 0.9, 1.5], M.brickwork, [-4.1, 0.4, zb + 0.5]); k.box(g, [0.7, 0.46, 0.12], M.ember, [-4.1, 0.42, zb + 1.23], null, false); for (let i = 0; i < 4; i++) k.box(g, [0.045, 0.5, 0.045], M.rusted, [-4.34 + i * 0.16, 0.42, zb + 1.31], null, false);
    k.cyl(g, [0.6, 0.66, 1.1, 20], M.copper, [-4.1, 1.4, zb + 0.45]); k.cyl(g, [0.16, 0.6, 0.34, 20], M.copper, [-4.1, 2.12, zb + 0.45]); k.pipe(g, [[-4.1, 2.25, zb + 0.45], [-4.1, 2.65, zb + 0.45], [-2.3, 2.65, zb + 0.2], [-2.3, 1.75, zb + 0.2]], 0.07, M.copper); k.flange(g, [-4.1, 2.34, zb + 0.45], [0, 1, 0], 0.07, M.brass);
    for (const x of [-2.0, 0.6, 3.2]) { for (const s of [-1, 1]) k.box(g, [0.14, 1.0, 0.14], M.timberDark, [x, 0.48, zb + 0.2 + s * 0.34]); k.box(g, [0.14, 0.12, 0.9], M.timberDark, [x, 1.02, zb + 0.2]); }
    for (const [y, z] of [[1.12, 0], [1.72, 0], [1.42, -0.3], [1.42, 0.3]]) board(k, g, z ? [6.2, 0.56, 0.06] : [6.2, 0.06, 0.62], M.timber, [0.6, y, zb + 0.2 + z], 70 + y * 10 + z, null, 0);
    for (const x of [-1.9, -0.2, 1.5, 3.1]) for (const [sz, p] of [[[0.09, 0.05, 0.76], [x, 1.78, zb + 0.2]], [[0.09, 0.76, 0.05], [x, 1.42, zb + 0.56]]]) k.box(g, sz, M.rusted, p, null, false);
    for (let i = 0; i < 5; i++) k.box(g, [1.2 + jag(i) * 0.5, 0.05, 0.12], M.timber, [4.05 + jag(i) * 0.2, 1.24 + (i >> 1) * 0.16, zb + 0.06 + (i % 2) * 0.28], [0, 0.04 * (i - 2), 0]);
    h.colliders.push({ lx: -4.1, lz: zb + 0.5, r: 1.1 }, { lx: 1.0, lz: zb + 0.2, hw: 3.6, hd: 0.5 });
    // To the right the bending table, a strip pulled half way round its pegs; to the left what came off it, the tight ones and the wide.
    k.cyl(g, [1.25, 1.3, 0.16, 30], M.timber, [6.1, 0.82, CZ + 0.3]); for (let i = 0; i < 3; i++) k.strut(g, [6.1 + Math.sin(i * 2.1) * 0.8, 0.78, CZ + 0.3 + Math.cos(i * 2.1) * 0.8], [6.1 + Math.sin(i * 2.1), 0, CZ + 0.3 + Math.cos(i * 2.1)], 0.09, M.timberDark, 9);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.cyl(g, [0.045, 0.045, 0.34, 6], M.darkSteel, [6.1 + Math.sin(a) * 0.72, 1.05, CZ + 0.3 + Math.cos(a) * 0.72], null, false); }
    k.add(g, hoop(0.81, 0.11, 0.03, { seed: 9, arc: 3.9 }), M.timber, [6.1, 1.0, CZ + 0.3], [0, 0.4, 0]); board(k, g, [0.03, 0.11, 1.5], M.timber, [6.1 + Math.sin(0.4) * 0.81 - 0.7, 1.0, CZ + 0.3 + Math.cos(0.4) * 0.81 + 0.32], 81, [0, 1.98, 0], 0);
    hoopStack(k, g, M, [-6.2, 0, CZ + 2.2], 7, 0.85, 3); hoopStack(k, g, M, [-6.6, 0, CZ + 0.1], 5, 0.5, 8); hoopStack(k, g, M, [-6.2, 0, CZ - 1.9], 9, 0.66, 5);
    h.colliders.push({ lx: 6.1, lz: CZ + 0.3, r: 1.35 }, { lx: -6.3, lz: CZ + 0.2, hw: 0.8, hd: 2.9 });
    k.lamp(g, -2.8, 4.7, 1.6, { intensity: 15 }); k.lamp(g, 2.8, 4.7, 5.2, { intensity: 10, distance: 13 });
  },

  *'crib-house'(w, site, k, h) {
    const { M, g } = h, tan = Math.tan(Math.PI / 6), IN = 8.95;
    const side = (i, r, x0, x1, y, rr, seed, cols = 8) => { const a = i / 6 * TAU, f = x => [Math.sin(a) * r + Math.cos(a) * x, y, CZ + Math.cos(a) * r - Math.sin(a) * x]; const m = log(k, g, f(x0), f(x1), rr * (0.93 + jag(seed, 3) * 0.14), jag(seed) < 0.55 ? M.barkV : M.barkDarkV, 0x900 + seed, cols, 2); m.name = 'crib-log'; };
    for (let c = 0; c < 11; c++) for (let i = 0; i < 6; i++) {
      const y = 0.04 + c * 0.5 + (i % 2) * 0.25, half = IN * tan + 0.5 + jag(c * 6 + i, 5) * 0.22, seed = c * 6 + i;
      if (i === 0 && y < 4.35) { side(0, IN, -half, -2.12, y, 0.265, seed); side(0, IN, 2.12, half, y, 0.265, seed + 400); } else side(i, IN, -half, half, y, 0.265, seed);
      if (i === 5) yield;
    }
    // The roof: every course shorter than the last and laid a log's width further in.
    for (let c = 0; c < 17; c++) for (let i = 0; i < 6; i++) { const r = IN - 0.44 * (c + 1), half = r * tan + 0.36 + jag(c * 7 + i, 5) * 0.12; side(i, r, -half, half, 5.52 + c * 0.36 + (i % 2) * 0.19, 0.29, 100 + c * 6 + i, 7); if (i === 5 && c % 2) yield; }
    for (let i = 0; i < 6; i++) k.strut(g, P((i + 0.5) / 6 * TAU, 1.5, 11.4), P((i + 0.5) / 6 * TAU, 1.35, 12.7), 0.08, M.timberDark, 6);
    fanRoof(k, g, { n: 12, r0: 0.05, r1: 2.5, y0: 13.6, y1: 12.6, mats: [M.barkDark, M.bark] });
    for (const s of [-1, 1]) k.box(g, [0.3, 4.7, 0.62], M.timberDark, [s * 2.0, 2.1, CZ + IN]); k.box(g, [4.3, 0.26, 0.6], M.timberDark, [0, 4.42, CZ + IN]);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, p = o => [Math.sin(a) * IN + Math.cos(a) * o, CZ + Math.cos(a) * IN - Math.sin(a) * o], l = IN * tan; if (i) wall(h, p(-l), p(l)); else { wall(h, p(-l), p(-2.45)); wall(h, p(2.45), p(l)); } }
    yield;
    // Six pegs to a wall and a hoop on each, smallest to widest; on the other side the same six sizes closed into casks.
    for (let i = 0; i < 6; i++) { const z = CZ - 3.4 + i * 1.28, R = 0.3 + i * 0.06, x = -7.45 + Math.abs(z - CZ) * 0.1; void x; const a = -Math.PI / 3 * (i < 3 ? 2 : 1), o = (i % 3 - 1) * 2.35, q = [Math.sin(a) * 8.55 + Math.cos(a) * o, 2.0, CZ + Math.cos(a) * 8.55 - Math.sin(a) * o]; k.add(g, hoop(R + 0.12, 0.09, 0.028, { seed: i, seg: 18 }), M.timber, q, [Math.PI / 2, 0, -a]).rotation.set(Math.PI / 2, 0, -a); k.strut(g, [q[0] - Math.sin(a) * 0.14, 2.0 + R + 0.09, q[2] - Math.cos(a) * 0.14], [q[0] + Math.sin(a) * 0.3, 2.0 + R + 0.06, q[2] + Math.cos(a) * 0.3], 0.03, M.timberDark, 7); }
    yield;
    for (let i = 0; i < 3; i++) barrel(w.ctx, g, 6.35 - Math.abs(i - 1) * 0.35, 0.5, CZ - 1.2 + i * 1.15, { r: 0.42 }); barrel(w.ctx, g, 6.4, 1.52, CZ + 0.3, { r: 0.3, h: 0.78 });
    k.box(g, [0.9, 0.1, 3.0], M.timber, [6.4, 1.08, CZ - 0.05]); raising(k, g, M, [-5.7, 0, CZ + 1.3], 1.0, 4); horse(k, g, M, [-5.6, 0, CZ - 1.6], 0.5);
    h.colliders.push({ lx: 6.4, lz: CZ, hw: 0.7, hd: 1.7 }, { lx: -5.7, lz: CZ + 1.3, r: 0.85 }, { lx: -5.6, lz: CZ - 1.6, r: 0.95 });
    // Behind the plate, the pitch kettle on its hearth: a cask is lined while the wood is hot.
    k.cyl(g, [1.25, 1.35, 0.5, 26], M.brickwork, [0, 0.2, CZ - 5.6]); k.cyl(g, [0.95, 0.95, 0.1, 22], M.ember, [0, 0.45, CZ - 5.6], null, false); k.cyl(g, [0.7, 0.5, 0.62, 22], M.darkSteel, [0, 1.12, CZ - 5.6]); k.cyl(g, [0.62, 0.62, 0.04, 22], M.pitch, [0, 1.42, CZ - 5.6], null, false);
    for (let i = 0; i < 3; i++) k.strut(g, [Math.sin(i * 2.09) * 1.5, 0, CZ - 5.6 + Math.cos(i * 2.09) * 1.5], [0, 3.3, CZ - 5.6], 0.05, M.rusted, 8); k.strut(g, [0, 3.2, CZ - 5.6], [0, 1.9, CZ - 5.6], 0.016, M.darkSteel, 6); for (const s of [-1, 1]) k.strut(g, [0, 1.95, CZ - 5.6], [s * 0.66, 1.42, CZ - 5.6], 0.014, M.darkSteel, 6);
    h.colliders.push({ lx: 0, lz: CZ - 5.6, r: 1.55 });
    k.lamp(g, -2.8, 4.7, 1.6, { intensity: 15 }); k.lamp(g, 2.8, 4.7, 5.2, { intensity: 10, distance: 13 });
  },

  *'root-hall'(w, site, k, h) {
    const { M, g } = h, R = 9.0, N = 26, gap = 0.27;
    for (let i = 0; i < 9; i++) { k.add(g, stumpWall({ r: R + 0.2, thick: 0.7, a0: lerp(gap, TAU - gap, i / 9), a1: lerp(gap, TAU - gap, (i + 1) / 9), top: a => 5.5 + 0.35 * Math.sin(a * 7), seed: 0x95, fine: 0.85, rows: 4, capStart: i === 0, capEnd: i === 8, flare: 0.1 }), M.barkDarkV, [0, 0, CZ]); if (i % 3 === 2) yield; }
    // The roots that are the wall: no two of a girth, some crossing the next, all spreading where they go into the ground.
    for (let i = 0; i < N; i++) {
      const a = lerp(gap + 0.05, TAU - gap - 0.05, i / (N - 1)), j = q => jag(i, q) - 0.5, thick = 0.42 + jag(i, 4) * 0.3, edge = i === 0 || i === N - 1, sw = edge ? 0 : j(2) * 0.16, s = 0x410 + i;
      k.add(g, sinew([P(a + sw, R - 0.3 + j(8) * 0.5, 6.9 + j(3) * 1.7), P(a + sw * 0.4, R + 0.25, 4.6), P(a - sw * 0.5, R + 0.4 + j(5) * 0.3, 2.3), P(a - sw * 0.2, R + 0.65, 0.5), P(a + j(6) * 0.12, R + 1.5, -0.12), P(a + j(6) * 0.22, R + 2.5, -0.6)], [thick * 0.72, thick * 0.9, thick, thick * 1.2, thick * 0.8, 0.12], { seed: s, tone: 0.78 + jag(i, 13) * 0.22, seg: 9, steps: 10, torn: 0.7, soil: [-0.2, 1.1] }), i % 3 ? M.barkV : M.rootV, [0, 0, 0]);
      if (i % 4 === 3) yield;
    }
    h.colliders.push(...ring(28, R + 0.15, 2, () => {}, 0.1));
    // The roof behind them, and the stump that rides on it with its roots over the eaves.
    fanRoof(k, g, { n: 26, r0: 1.0, r1: R - 0.35, y0: 8.7, y1: 5.65, mats: [M.barkDark, M.bark, M.barkDark] }); yield;
    k.add(g, trunkGeometry(1.7, 2.3, 3.2, { seed: 0x99, broken: 1.7, flare: 0.5, cols: 22, rows: 5, bottom: true }), M.barkV, [0, 9.7, CZ]);
    for (let i = 0; i < 9; i++) {
      const a = 0.42 + i / 9 * (TAU - 0.2) + (jag(i) - 0.5) * 0.2, b = a + (jag(i, 2) - 0.5) * 0.5, t = 0.34 + jag(i, 3) * 0.16;
      k.add(g, sinew([P(a, 1.3, 9.3), P(a, 3.3, 8.55), P(lerp(a, b, 0.4), 6.0, 7.45), P(lerp(a, b, 0.7), 8.7, 6.5), P(b, 10.2, 4.7), P(b, 10.7, 2.2), P(b, 11.2, 0.35), P(b + 0.05, 12.4, -0.45)], [t * 1.3, t * 1.1, t, t * 0.95, t * 0.85, t * 0.75, t * 0.6, 0.08], { seed: 0x4a0 + i, seg: 7, steps: 15, soil: [-0.2, 0.9] }), M.rootV, [0, 0, 0]);
      if (i % 3 === 2) yield;
    }
    for (const s of [-1, 1]) k.box(g, [0.32, 4.8, 0.5], M.timberDark, [s * 2.12, 2.1, CZ + R]); k.box(g, [4.7, 0.36, 0.56], M.timberDark, [0, 4.55, CZ + R]);
    // Inside: the root timber sorted by its bend, straight to hooked, on arms along the back; a horse; a cask with one stave out and the new one by it.
    for (const [x, s] of [[-3.3, -1], [-1.1, -1], [1.1, 1], [3.3, 1]]) { const z = CZ - Math.sqrt(8.35 ** 2 - x * x) + 0.35; k.box(g, [0.18, 3.4, 0.18], M.timberDark, [x, 1.6, z]); for (const y of [0.9, 1.9, 2.9]) k.strut(g, [x, y, z], [x, y + 0.16, z + 0.95], 0.05, M.timberDark, 8); void s; }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const y = 1.03 + r, bend = r * 0.55 + i * 0.12, z = CZ - 7.35 + i * 0.2; k.add(g, sinew([-3.9, -1.3, 1.3, 3.9].map((x, q) => [x, y + 0.1 + jag(i + r, 3) * 0.03, z + (q === 0 || q === 3 ? bend * 0.35 : 0)]), [0.1, 0.11, 0.1, 0.07], { seed: 0x4c0 + r * 5 + i, seg: 5, steps: 5, torn: 0.05, blade: 0 }), i % 2 ? M.rootV : M.barkV, [0, 0, 0]); }
    h.colliders.push({ lx: 0, lz: CZ - 7.2, hw: 4.1, hd: 0.8 });
    yield;
    horse(k, g, M, [6.0, 0, CZ + 0.2], -0.3); raising(k, g, M, [-6.1, 0, CZ - 0.6], 1.15, 7); hoopStack(k, g, M, [-6.0, 0, CZ + 1.6], 6, 0.6, 12, M.rusted); board(k, g, [0.16, 1.3, 0.03], M.timber, [-5.2, 0.62, CZ + 0.35], 9, [-0.24, 0.5, 0], 0.2);
    h.colliders.push({ lx: 6.0, lz: CZ + 0.2, r: 1.0 }, { lx: -6.1, lz: CZ - 0.6, r: 0.95 }, { lx: -5.95, lz: CZ + 1.3, r: 0.85 });
    k.lamp(g, -2.8, 4.7, 1.6, { intensity: 16 }); k.lamp(g, 2.8, 4.7, 5.2, { intensity: 11, distance: 13 });
  },

  *'wheel-house'(w, site, k, h) {
    const { M, g } = h, R = 8.8, N = 22, D = 0.25;
    const post = i => D + (TAU - 2 * D) * i / (N - 1), wave = (a, s) => { const x = (a - D) / (TAU - 2 * D) * (N - 1); return s * 0.1 * Math.cos(x * Math.PI); };
    for (let i = 0; i < N; i++) k.add(g, sinew([P(post(i), R, 5.35), P(post(i), R + (jag(i) - 0.5) * 0.08, 2.4), P(post(i), R, -0.5)], [0.11, 0.13, 0.15], { seed: 0x500 + i, seg: 6, steps: 2, blade: 0 }), M.barkDarkV, [0, 0, 0]);
    yield;
    // Rods woven in and out of the posts; below the waist the wall is daubed and tarred, and the coat has come away in places.
    for (let c = 0; c < 15; c++) { const y = 1.42 + c * 0.245, pts = []; for (let i = 0; i <= (N - 1) * 2; i++) { const a = D + (TAU - 2 * D) * i / ((N - 1) * 2); pts.push(P(a, R + wave(a, c % 2 ? 1 : -1), y + (jag(i + c * 5) - 0.5) * 0.06)); } k.add(g, sinew(pts, pts.map((_, i) => 0.08 + jag(i + c, 3) * 0.02), { seed: 0x540 + c, seg: 3, steps: 32, blade: 0, knots: 0.05 }), c % 3 ? M.barkV : M.rootV, [0, 0, 0]); if (c % 3 === 2) yield; }
    for (let i = 0; i < 12; i++) { const a0 = lerp(D, TAU - D, i / 12), a1 = lerp(D, TAU - D, (i + 1) / 12); k.add(g, sheet((u, v) => { const a = lerp(a0, a1, u); return P(a, R + 0.24 + 0.09 * noise3(a * 9, v * 3, 1, 77) + 0.12 * (1 - v) ** 3, lerp(-0.35, 1.5 + 0.75 * noise3(a * 5, 2, 0, 78) - 0.3, v)); }, 6, 3, 0.4, { seed: i }), M.pitch, [0, 0, 0]); if (i % 4 === 3) yield; }
    h.colliders.push(...ring(28, R, 2, () => {}, 0.05));
    for (const s of [-1, 1]) k.box(g, [0.3, 5.0, 0.44], M.timberDark, [s * 2.12, 2.2, CZ + R - 0.1]); k.box(g, [4.6, 0.3, 0.44], M.timberDark, [0, 4.6, CZ + R - 0.1]);
    k.add(g, hoop(R, 0.26, 0.24, { seed: 4, seg: 44 }), M.timberDark, [0, 5.3, CZ]);
    // Rafters to one ring at the top, as spokes to a hub.
    const roof = r => lerp(11.9, 4.62, (r - 0.4) / 10.9);
    for (let i = 0; i < 20; i++) { const a = (i + 0.5) / 20 * TAU; log(k, g, P(a, 1.1, roof(1.1) - 0.2), P(a, 10.6, roof(10.6) - 0.16), 0.1, M.barkDarkV, 0x580 + i, 6, 1); }
    k.add(g, hoop(1.25, 0.4, 0.2, { seed: 5 }), M.timberDark, [0, roof(1.1) - 0.36, CZ]); yield;
    // Thatch, course over course, thick and combed at its edges, green where the drip runs.
    for (let c = 0; c < 6; c++) {
      const r1 = 11.35 - c * 1.86, r0 = Math.max(0.12, r1 - 2.3);
      for (let q = 0; q < 4; q++) k.add(g, sheet((u, v) => { const a = (q + u) / 4 * TAU, r = lerp(r1 + (v === 0 ? (noise3(a * 12, c, 0, 81) - 0.5) * 0.34 : 0), r0, v), y = roof(r) + 0.42 + (v === 0 ? -0.05 : 0.1 * (noise3(a * 5, v * 3, c, 82) - 0.3)) - 0.16 * v; return P(a, r, y); }, 11 - c, 2, 0.4, { seed: c * 4 + q }), c % 2 ? M.sack : M.sack, [0, 0, 0]);
      yield;
    }
    k.cyl(g, [0.16, 0.95, 1.1, 14], M.barkDark, [0, 12.55, CZ]); for (let i = 0; i < 3; i++) k.add(g, hoop(0.4 + i * 0.22, 0.07, 0.05, { seed: i, seg: 18 }), M.barkDark, [0, 12.85 - i * 0.24, CZ]);
    // Against the walls: rims waiting for spokes, a wheel done, the bench with its hub.
    const wheel = (q, R1, spokes, s) => { k.add(q, hoop(R1, 0.12, 0.09, { seed: s, seg: 20 }), M.timber, [0, 0, 0]); k.add(q, hoop(R1 + 0.055, 0.12, 0.02, { seed: s, seg: 20, under: false }), M.rusted, [0, 0, 0]); if (!spokes) return; k.cyl(q, [0.13, 0.15, 0.3, 14], M.timberDark, [0, 0, 0]); for (let i = 0; i < spokes; i++) { const a = i / spokes * TAU; k.strut(q, [Math.sin(a) * 0.12, 0, Math.cos(a) * 0.12], [Math.sin(a) * (R1 - 0.03), 0, Math.cos(a) * (R1 - 0.03)], 0.034, M.timber, 5); } };
    for (const [a, r, R1, n, s] of [[1.35, 7.75, 0.85, 12, 2], [1.62, 7.6, 0.85, 0, 3], [-1.3, 7.7, 0.7, 10, 4], [-1.55, 7.8, 0.95, 12, 5], [-1.85, 7.75, 0.75, 0, 6]]) { const q = new THREE.Group(); q.position.set(...P(a, r, R1 + 0.02)); q.rotation.set(0, a, 0, 'YXZ'); g.add(q); const t = new THREE.Group(); t.rotation.x = Math.PI / 2 + 0.24; q.add(t); wheel(t, R1, n, s); h.colliders.push({ lx: Math.sin(a) * r, lz: CZ + Math.cos(a) * r, r: 0.85 }); }
    k.box(g, [1.0, 0.12, 3.0], M.timber, [6.2, 0.84, CZ - 1.3 - 1.2]); for (const z of [-3.7, -1.3]) k.box(g, [0.8, 0.8, 0.14], M.timberDark, [6.2, 0.4, CZ + z]); k.cyl(g, [0.17, 0.2, 0.4, 16], M.timberDark, [6.1, 1.1, CZ - 2.4]); for (let i = 0; i < 6; i++) k.strut(g, [6.1, 1.1, CZ - 2.4], [6.1 + Math.sin(i * 1.047) * 0.62, 1.1, CZ - 2.4 + Math.cos(i * 1.047) * 0.62], 0.032, M.timber, 7);
    h.colliders.push({ lx: 6.2, lz: CZ - 2.5, hw: 0.6, hd: 1.6 }); yield;
    k.lamp(g, -2.8, 4.7, 1.6, { intensity: 14 }); k.lamp(g, 2.8, 4.7, 5.2, { intensity: 10, distance: 13 });
    // The great wheel in the rafters: whatever hangs from it dries turning, so it dries even.
    const spin = new THREE.Group(); spin.name = 'drying-wheel'; spin.userData.mover = true; spin.position.set(0, 7.0, CZ); g.add(spin); const q = new THREE.Group(); spin.add(q);
    k.add(q, hoop(4.1, 0.2, 0.16, { seed: 6, seg: 32 }), M.timber, [0, 0, 0]); k.cyl(q, [0.34, 0.34, 0.6, 18], M.timberDark, [0, 0.05, 0]); k.cyl(q, [0.09, 0.09, 3.6, 10], M.darkSteel, [0, 2.0, 0]);
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; k.box(q, [0.1, 0.1, 3.75], M.timber, [Math.sin(a) * 2.2, 0, Math.cos(a) * 2.2], [0, a, 0]); if (i % 2) continue; k.strut(q, [Math.sin(a) * 4.1, -0.1, Math.cos(a) * 4.1], [Math.sin(a) * 4.1, -0.62, Math.cos(a) * 4.1], 0.014, M.sack, 5); k.add(q, hoop(0.42, 0.08, 0.025, { seed: i, seg: 16 }), M.timber, [Math.sin(a) * 4.1, -1.02, Math.cos(a) * 4.1], [Math.PI / 2, 0, i]); }
    yield; mergeStatic(q); h.spin = q;
  },

  *'great-cask'(w, site, k, h) {
    const { M, g } = h, Y = 3.3, L = 9.1, rho = z => 9.45 - 1.3 * (z / L) ** 2, T = 2.02, n = 52;
    for (let i = 0; i < n; i++) {
      const a0 = lerp(-T, T, i / n) + 0.0012, a1 = lerp(-T, T, (i + 1) / n) - 0.0012, long = L + (jag(i) - 0.5) * 0.1, out = jag(i, 3) * 0.035;
      k.add(g, sheet((u, v) => { const z = lerp(-long, long, v), a = lerp(a1, a0, u), r = rho(z) + out; return [Math.sin(a) * r, Y + Math.cos(a) * r, CZ + z]; }, 1, 6, 0.24, { seed: 600 + i, board: true }), jag(i, 2) < 0.42 ? M.timber : M.timberDark, [0, 0, 0]);
      if (i % 6 === 5) yield;
    }
    // Iron: two hoops at each end, one at each quarter, riveted where the ends lap.
    for (const [z, wide] of [[-8.6, 0.4], [-7.2, 0.34], [-4.2, 0.34], [4.2, 0.34], [7.2, 0.34], [8.6, 0.4]]) {
      k.add(g, sheet((u, v) => { const zz = z + (v - 0.5) * wide, a = lerp(T, -T, u), r = rho(zz) + 0.095; return [Math.sin(a) * r, Y + Math.cos(a) * r, CZ + zz]; }, 34, 1, 0.055, { seed: z }), M.rusted, [0, 0, 0]);
      for (const s of [-1, 1]) for (const q of [0, 1]) { const a = 0.62 + z * 0.02 + q * 0.03, r = rho(z) + 0.1; k.cyl(g, [0.05, 0.06, 0.07, 8], M.darkSteel, [Math.sin(a) * r, Y + Math.cos(a) * r, CZ + z + s * 0.09], [0, 0, -a], false); }
    }
    yield;
    // The heads, let in a hand's breadth from the ends of the staves.
    for (const [z, front] of [[-8.55, false], [8.55, true]]) {
      const r = rho(z) - 0.22, m = 26;
      for (let i = 0; i < m; i++) { const x = lerp(-r, r, (i + 0.5) / m), wide = 2 * r / m, half = Math.sqrt(Math.max(0, r * r - (Math.abs(x) - wide * 0.2) ** 2)), y0 = front && Math.abs(x) < 2.05 ? 4.4 : Math.max(-0.4, Y - half), y1 = Y + half; if (y1 - y0 < 0.2) continue; board(k, g, [wide - 0.012, y1 - y0, 0.16], jag(i, 6) < 0.4 ? M.timber : M.timberDark, [x, (y0 + y1) / 2, CZ + z + (jag(i, 8) - 0.5) * 0.02], 700 + i + z, null, 0.2); if (i % 10 === 9) yield; }
      k.box(g, [2 * Math.sqrt(r * r - 2.4 ** 2) - 0.5, 0.5, 0.2], M.timberDark, [0, Y + 2.4, CZ + z + (front ? 0.18 : -0.18)]);
    }
    for (const s of [-1, 1]) k.box(g, [0.34, 4.9, 0.42], M.timberDark, [s * 2.1, 2.1, CZ + 8.6]); k.box(g, [4.6, 0.36, 0.42], M.timberDark, [0, 4.5, CZ + 8.6]);
    // Chocks as big as a cart on either side, and a bung as wide as a man's arm is long.
    for (const z of [-5.7, 5.7]) for (const s of [-1, 1]) { k.add(g, bentBeam([[s * 9.65, 2.3, CZ + z], [s * 10.2, 1.0, CZ + z], [s * 11.2, -0.35, CZ + z]], 0.7, 0.6, [0, 0, 1], 8 + z + s), M.timberDark, [0, 0, 0]); h.colliders.push({ lx: s * 10.3, lz: CZ + z, r: 0.75 }); }
    k.cyl(g, [0.5, 0.42, 0.5, 20], M.timber, [0, Y + 9.6, CZ + 0.4]); k.cyl(g, [0.72, 0.72, 0.08, 22], M.rusted, [0, Y + 9.47, CZ + 0.4]);
    for (const s of [-1, 1]) { const pts = [-8.6, -4.4, 0, 4.4, 8.6].map(z => [s * (Math.sqrt(rho(z) ** 2 - (1.0 - Y) ** 2) + 0.35), CZ + z]); for (let i = 0; i < 4; i++) wall(h, pts[i], pts[i + 1], 0.75); wall(h, [s * 2.6, CZ + 8.6], [s * 7.6, CZ + 8.6]); } wall(h, [-7.6, CZ - 8.6], [7.6, CZ - 8.6]);
    yield;
    // Inside, a cask at each step: staves bundled, staves raised, drawn in, and done.
    for (let i = 0; i < 14; i++) board(k, g, [0.13, 0.03, 1.9], jag(i) < 0.6 ? M.timber : M.timberDark, [-6.1 + (i % 7) * 0.17, 0.1 + (i > 6) * 0.05 , CZ - 3.5 + (jag(i, 4) - 0.5) * 0.1], 20 + i, null, 0.3);
    raising(k, g, M, [-5.7, 0, CZ - 0.7], 1.1, 3); raising(k, g, M, [-5.8, 0, CZ + 1.2], 1.0, 6); hoopStack(k, g, M, [-6.0, 0, CZ + 3.0], 6, 0.56, 2, M.rusted);
    barrelRow(w.ctx, k, g, M, [6.0, 0, CZ - 0.6], Math.PI / 2, 3);
    k.cyl(g, [0.42, 0.5, 0.66, 14], M.timberDark, [2.9, 0.3, CZ - 5.4]); k.cyl(g, [0.5, 0.5, 0.16, 16], M.darkSteel, [-3.2, 0.34, CZ - 5.8]); k.cyl(g, [0.42, 0.34, 0.5, 16], M.rusted, [-3.2, 0.55, CZ - 5.8]); k.cyl(g, [0.36, 0.36, 0.06, 16], M.ember, [-3.2, 0.79, CZ - 5.8], null, false);
    h.colliders.push({ lx: -5.7, lz: CZ - 3.5, hw: 0.7, hd: 1.0 }, { lx: -5.8, lz: CZ + 0.9, hw: 0.8, hd: 2.7 }, { lx: 6.0, lz: CZ - 0.6, hw: 0.7, hd: 1.65 }, { lx: 2.9, lz: CZ - 5.4, r: 0.6 }, { lx: -3.2, lz: CZ - 5.8, r: 0.6 });
    k.lamp(g, -2.8, 4.7, 1.6, { intensity: 14 }); k.lamp(g, 2.8, 4.7, 5.2, { intensity: 10, distance: 13 });
  },

  *heart(w, site, k, h) {
    const { M, g } = h, N = 21, gap = 0.3;
    // Down from the tree's foot on every side: out over a stump that is no longer there, and into the ground.
    for (let i = 0; i < N; i++) {
      const a = lerp(gap, TAU - gap, i / (N - 1)), j = q => jag(i + 3, q) - 0.5, edge = i === 0 || i === N - 1, t = 0.5 + jag(i, 4) * 0.42, tw = edge ? 0 : j(2) * 0.5, s = 0x700 + i;
      k.add(g, sinew([P(a + tw, 2.1, HEART.foot + 4.4 + j(12) * 1.6), P(a + tw * 0.9, 3.2, HEART.foot + 1.9), P(a + tw * 0.75, 4.75, HEART.foot - 0.5), P(a + tw * 0.5, 6.6 + j(5) * 0.6, HEART.foot - 3.7), P(a + tw * 0.25, 8.2 + j(6) * 0.6, 8.8), P(a, 9.5 + j(7) * 0.4, 4.6), P(a - tw * 0.1, 10.1, 1.7), P(a - tw * 0.15, 11.2, 0.0), P(a - tw * 0.25 + (edge ? 0 : j(9) * 0.12), 13.2 + jag(i, 8), -1.1)], [t * 0.5, t * 1.0, t * 1.12, t, t * 0.95, t, t * 1.2, t * 0.95, 0.14], { seed: s, tone: 0.78 + jag(i, 13) * 0.22, seg: 9, steps: 18, soil: [-0.4, 1.4], blade: 0.7 }), [M.barkV, M.barkDarkV, M.barkV, M.rootV, M.barkV][i % 5], [0, 0, 0]);
      // Forks low down, each taking its own way.
      if (!edge) for (const q of [-1, 1]) if (jag(i, 11 + q) < 0.75) k.add(g, sinew([P(a - tw * 0.05, 9.75, 3.1), P(a + q * 0.05, 10.1, 1.5), P(a + q * 0.14, 11.2, 0.15), P(a + q * 0.24, 13.0, -0.9)], [t * 0.3, t * 0.62, t * 0.55, 0.08], { seed: s + 40, seg: 6, steps: 6, soil: [-0.4, 1.2], tone: 0.85 }), M.barkV, [0, 0, 0]);
      if (i % 2) yield;
    }
    // Smaller ones wind through them, so that the cage is woven: thick as a hedge to the chest, open above it.
    for (let i = 0; i < 33; i++) {
      const y0 = i < 24 ? 0.3 + jag(i) * 1.7 : 2.6 + jag(i) * 9, y1 = i < 24 ? 0.2 + jag(i, 2) * 1.9 : y0 + (jag(i, 2) - 0.3) * 4.5, span = (0.5 + jag(i, 3) * 0.7) * (i % 2 ? 1 : -1), on = f => { const q = Math.max(0, Math.min(N - 1, Math.round((f - gap) / (TAU - 2 * gap) * (N - 1)))); return lerp(gap, TAU - gap, q / (N - 1)); }, a = on(lerp(gap, TAU - gap, jag(i, 5))), b0 = on(a + span), b = b0 === a ? on(a + (a > Math.PI ? -0.3 : 0.3)) : b0, at = y => (y < 4.6 ? lerp(10.1, 9.6, y / 4.6) : y < 9 ? lerp(9.6, 8.1, (y - 4.6) / 4.4) : lerp(8.1, 5.2, Math.min(1.3, (y - 9) / 4.4)));
      const pts = []; for (let q = 0; q <= 5; q++) { const f = q / 5, y = lerp(y0, y1, f) + Math.sin(f * 3.1) * 0.5 * (jag(i, 7) - 0.3); pts.push(P(lerp(a, b, f), at(y) + (q % 5 ? (q % 2 ? 0.62 : -0.5) * (0.5 + jag(i, 6) * 0.6) : 0), y)); }
      const t = 0.13 + jag(i, 8) * 0.16; k.add(g, sinew(pts, [t * 1.2, t * 1.1, t, t, t * 0.8, t * 0.3], { seed: 0x780 + i, seg: 5, steps: 9, blade: 0.2 }), i % 3 ? M.rootV : M.barkDarkV, [0, 0, 0]);
      if (i % 5 === 4) yield;
    }
    h.colliders.push(...ring(30, 10.3, 3, () => {}, 0.4)); for (let i = 1; i < N - 1; i++) { const a = lerp(gap, TAU - gap, i / (N - 1)); h.colliders.push({ lx: Math.sin(a) * 11.5, lz: CZ + Math.cos(a) * 11.5, r: 0.9 }); }
    // The knot: two roots that grew round and through each other until neither could be told from the other, hung from the foot of the tree.
    for (const [seed, turn, R, r, t] of [[1, 0, 2.7, 1.15, 0.62], [2, 1.05, 2.5, 1.35, 0.44]]) {
      const pts = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * TAU * 2 + turn, b = i / 30 * TAU * 3 + seed; pts.push([Math.cos(a) * (R + r * Math.cos(b)), 9.4 + r * 1.05 * Math.sin(b) + (seed - 1) * 0.3, CZ + Math.sin(a) * (R + r * Math.cos(b))]); }
      k.add(g, sinew(pts, pts.map((_, i) => t * (0.85 + 0.35 * jag(i % 30, seed))), { seed: 0x7d0 + seed, seg: 8, steps: 64, blade: 0, knots: 0.22 }), M.rootV, [0, 0, 0]); yield;
    }
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.2, t = 0.24 + jag(i, 5) * 0.2, q = i % 2; k.add(g, sinew(q ? [P(a, 1.0, 16.8), P(a + 0.3, 1.9, 13.6), P(a + 0.7, 2.9, 11), P(a + 1.2, 3.4, 9.2), P(a + 1.7, 5.6, 9.2), P(a + 1.9, 8.2, 8.9)] : [P(a, 0.8, 17), P(a - 0.4, 1.2, 14), P(a - 0.8, 2.6, 11.2), P(a - 1.5, 3.6, 9.8), P(a - 2.0, 3.2, 8.6), P(a - 2.4, 1.9, 8.3)], [t * 1.5, t * 1.2, t, t, t * 0.9, t * 0.08], { seed: 0x7e0 + i, seg: 6, steps: 13, blade: 0.1 }), i % 3 ? M.rootV : M.barkDarkV, [0, 0, 0]); if (i % 3 === 2) yield; }
    // The foot of the tree, which nothing holds up but this.
    k.add(g, trunkGeometry(4.3, 2.6, 2.6, { seed: 0x7f1, flare: 0, cols: 26, rows: 3, bottom: true, depth: 0.25 }), M.barkDarkV, [0, HEART.foot - 0.7, CZ]);
    // The coopers' own things: a cask half raised, wide hoops leant on the roots, a shelf of drawn staves behind the plate.
    raising(k, g, M, [5.6, 0, CZ - 1.4], 1.1, 9); barrel(w.ctx, g, 5.9, 0.5, CZ + 0.5, { r: 0.42 }); barrel(w.ctx, g, 5.2, 0.5, CZ + 1.4, { r: 0.42 }); hoopStack(k, g, M, [-5.8, 0, CZ - 0.4], 8, 0.72, 15); horse(k, g, M, [-5.6, 0, CZ + 2.2], 0.9);
    h.colliders.push({ lx: 5.6, lz: CZ - 1.4, r: 0.9 }, { lx: 5.6, lz: CZ + 0.95, r: 0.9 }, { lx: -5.8, lz: CZ - 0.4, r: 0.9 }, { lx: -5.6, lz: CZ + 2.2, r: 0.95 });
    const zb = CZ - 5.4; k.box(g, [4.6, 0.12, 0.8], M.timber, [0, 0.9, zb]); for (const x of [-1.9, 1.9]) k.box(g, [0.16, 0.9, 0.7], M.timberDark, [x, 0.42, zb]); for (let i = 0; i < 9; i++) board(k, g, [1.25, 0.03, 0.13], M.timber, [-1.3, 0.98 + (i % 3) * 0.032, zb - 0.22 + (i / 3 | 0) * 0.2], 40 + i, null, 0.1); for (const x of [0.6, 1.2, 1.8]) k.cyl(g, [0.15, 0.17, 0.3 + x * 0.06, 16], x === 1.2 ? M.copper : M.brass, [x, 1.13, zb]);
    h.colliders.push({ lx: 0, lz: zb, hw: 2.4, hd: 0.5 });
    k.lamp(g, -2.8, 4.7, 1.6, { intensity: 14 }); k.lamp(g, 2.8, 4.7, 5.2, { intensity: 10, distance: 13 }); k.lamp(g, 0, 6.9, CZ, { intensity: 16, distance: 15 });
  }
};
function* room(w, site) {
  if (LATER_ROOMS[site.structure]) return yield* LATER_ROOMS[site.structure](w, site);
  const h = start(w, site.id, site.structure);
  yield* BUILD[site.structure](w, site, h.k, h);
  yield;
  return { ...finish(h), spin: h.spin };
}

/* ------------------------------------------------------------------ the walls */

/** One standing piece of a wall, in the region's frame: a rotted core, the great roots over both its faces, and thinner ones through them. */
function* buildWall(k, M, p, g) {
  const r = rng(p.seed * 97 + 5), far = p.ring === 2, long = (p.a1 - p.a0) * p.R, at = (a, d, y) => [Math.cos(a) * d, y, Math.sin(a) * d], solids = [];
  const floor = (a, d) => Math.max(land(Math.cos(a) * d, Math.sin(a) * d), far ? -1.5 : -9);
  // `stumpWall` counts its angle from +z toward +x: here from +x toward +z.
  const turn = a => Math.PI / 2 - a, n = Math.max(1, Math.round(long / 6));
  // Each part lies in a frame that looks out along its own radius, so that its box is its own size.
  const put = (geo, mat, a) => { geo.rotateY(a); k.add(g, geo, mat, [0, 0, 0], [0, -a, 0]); };
  for (let i = 0; i < n; i++) {
    const a0 = lerp(p.a0 + 0.5 / p.R, p.a1 - 0.5 / p.R, i / n), a1 = lerp(p.a0 + 0.5 / p.R, p.a1 - 0.5 / p.R, (i + 1) / n);
    put(stumpWall({ r: p.R, thick: 1.15, a0: turn(a1), a1: turn(a0), y0: far ? -1.6 : 0.2, top: b => Math.max(0.9, wallTop(p, turn(b)) * (far ? 0.42 : 0.74) + (far ? 2.4 : 0.7) * noise3(b * p.R * (far ? 1.9 : 0.8), 3, 1, p.seed) + (far ? -0.8 : 0.8)), seed: p.seed, fine: far ? 1.35 : 0.55, rows: far ? 4 : 3, flare: 0.5, capStart: i === n - 1, capEnd: i === 0 }), M.barkDarkV, (a0 + a1) / 2);
    yield;
  }
  const every = far ? 2.4 : 1.32, m = Math.max(3, Math.round(long / every));
  for (let i = 0; i < m; i++) {
    const a = lerp(p.a0, p.a1, (i + 0.5) / m) + (r() - 0.5) * 0.5 / p.R, end = i === 0 || i === m - 1, side = i % 2 ? 1 : -1, H = wallTop(p, a) * (0.85 + r() * 0.3), t = (0.4 + r() * 0.4) * (0.75 + H / 26) * (far ? 1.35 : 1), way = (r() - 0.5) * (end ? 0.5 : 2.6) / p.R, out = (side > 0 ? 2.5 + r() * 1.4 : -(1.9 + r() * 0.7)) * (!far && Math.min(i, m - 1 - i) < 2 ? 0.66 : 1), lean = (r() - 0.62) * 1.5;
    const y = (f, d) => { const y0 = floor(a, p.R + d); return y0 + (H + 1.2 - y0) * f; }, foot = floor(a - way, p.R + out);
    put(sinew([at(a + way, p.R + lean * 1.1, y(1, 0)), at(a + way * 0.7, p.R + lean * 0.4 + side * 0.3, y(0.72, 0)), at(a + way * 0.2, p.R + side * 0.62, y(0.42, 0)), at(a - way * 0.3, p.R + side * 0.95, y(0.16, 0)), at(a - way * 0.7, p.R + out * 0.7, foot + t * 0.42), at(a - way, p.R + out, foot + 0.02), at(a - way * 1.2, p.R + out * 1.36, Math.min(foot, floor(a - way * 1.2, p.R + out * 1.36)) - (far ? 0.9 : 0.5))], [t * 0.62, t * 0.78, t * 0.95, t * 1.15, t * 0.82, t * 0.46, 0.07], { seed: p.seed * 31 + i, seg: far ? 6 : 9, steps: far ? 6 : 12, torn: 0.35 + t * 1.1, soil: far ? [-0.6, 1.0] : [foot - 0.1, foot + 1.3], blade: 0.6, tone: 0.74 + r() * 0.26 }), [M.rootV, M.barkV, M.barkV, M.barkDarkV][Math.floor(r() * 4)], a);
    if (i % 4 === 3) yield;
  }
  const s = Math.round(long / (far ? 4.8 : 2.1));
  for (let i = 0; i < s; i++) {
    const a = lerp(p.a0, p.a1, r()), L = (2 + r() * 4.5) / p.R * (r() < 0.5 ? -1 : 1), b = Math.max(p.a0 + 0.2 / p.R, Math.min(p.a1 - 0.2 / p.R, a + L)), h0 = wallTop(p, a) * (0.35 + r() * 0.5) + 0.8, side = r() < 0.5 ? 1 : -1, t = 0.1 + r() * 0.17, pts = [];
    for (let q = 0; q <= 5; q++) { const f = q / 5, c = lerp(a, b, f); pts.push(at(c, p.R + side * (0.75 + (q % 2 ? 0.45 : -0.1) + f * 0.35), Math.max(floor(c, p.R + side * 1.2) + 0.1, h0 * (1 - f * f * 0.85) + Math.sin(f * 5 + i) * 0.3))); }
    put(sinew(pts, [t * 1.3, t * 1.15, t, t * 0.9, t * 0.6, t * 0.07], { seed: p.seed * 53 + i, seg: far ? 4 : 5, steps: far ? 6 : 9, blade: 0.2 }), i % 2 ? M.rootV : M.barkV, (a + b) / 2);
    if (i % 6 === 5) yield;
  }
  for (let d = 0.6; d < long; d += 1.5) { const a = p.a0 + d / p.R; solids.push({ x: Math.cos(a) * p.R, z: Math.sin(a) * p.R, radius: 1.45 }); }
  return solids;
}
/** Over each track where it goes through the middle wall: two roots from the one side, bent across and down into the other. */
function* buildArch(k, M, i, A, B, g) {
  const a0 = A.a1 - 1.1 / MID, a1 = B.a0 + 1.1 / MID + (B.a0 < A.a1 ? TAU : 0), at = (f, d, y) => { const a = lerp(a0, a1, f); return [Math.cos(a) * (MID + d), y, Math.sin(a) * (MID + d)]; };
  for (const [q, t, up] of [[0, 0.5, 8.7], [1, 0.33, 7.7]]) k.add(g, sinew([at(q ? 1.02 : -0.02, 0.5 - q * 0.9, 0.2), at(q ? 0.99 : 0.01, 0.4 - q * 0.7, 4.2), at(q ? 0.88 : 0.12, 0.2 - q * 0.4, up - 1.0), at(q ? 0.62 : 0.4, 0, up + 0.35), at(q ? 0.3 : 0.72, -0.1 + q * 0.3, up - 0.3), at(q ? 0.08 : 0.95, -0.3 + q * 0.6, 5.2), at(q ? -0.01 : 1.02, -0.4 + q * 0.8, 1.6)], [t * 1.35, t * 1.15, t, t * 0.92, t * 0.8, t * 0.62, t * 0.4], { seed: 0x860 + i * 3 + q, seg: 9, steps: 18, blade: 0, soil: [0.8, 2.2] }), q ? M.barkV : M.rootV, [0, 0, 0]);
  yield;
  // The coopers' sign: a hoop on a rope, high over the track.
  const c = at(0.5, 0, 0), top = 8.4;
  k.add(g, ropeGeometry([c[0], top, c[2]], [c[0], 6.95, c[2]], 0.025, 0), M.sack, [0, 0, 0]);
  const h = k.add(g, hoop(0.72, 0.15, 0.05, { seed: i }), M.timber, [c[0], 6.2, c[2]]); h.rotation.set(Math.PI / 2, Math.atan2(c[0], c[2]), 0, 'YXZ');
}

/* ------------------------------------------------------------------ what lies about */

/** How much clear ground lies round (u, v): the least distance to a track, a walk, a room, a wall, a hollow, the shore, a tree or anything placed. */
function roomAt(u, v, taken) {
  let c = Math.min(rimAt(u, v) - Math.hypot(u, v) - 5, hollowAway(u, v) - 2.6, wallAway(u, v) - 3.6);
  const t = trackAt(R0.x + u, R0.z + v); if (t) c = Math.min(c, t.d - TRACK_CLEAR - 0.6);
  for (const s of STATIONS) { c = Math.min(c, Math.hypot(u - s.at[0], v - s.at[1]) - 13.4); const q = [...s.walk, [s.at[0] + s.face[0] * 11, s.at[1] + s.face[1] * 11]]; for (let i = 0; i < q.length - 1; i++) c = Math.min(c, segD(u, v, q[i], q[i + 1]) - 1.9); }
  for (const p of TREES) if (p.r) c = Math.min(c, Math.hypot(u - p.u, v - p.v) - p.r - 1);
  for (const p of taken) c = Math.min(c, Math.hypot(u - p.u, v - p.v) - p.r - 1);
  return c;
}
/** Where everything on the ground stands, the same every time: [{ kind, u, v, r, turn, seed }]. */
function* layYard() {
  const r = rng(0x5e21), out = [];
  for (const [kind, size, n] of [['bends', 2.7, 3], ['stump', 3.0, 4], ['raising', 1.7, 2], ['hoops', 1.5, 4], ['barrels', 1.4, 1]]) {
    let got = 0;
    for (let tries = 0; tries < 900 && got < n; tries++) {
      if (tries % 60 === 59) yield;
      const a = r() * TAU, d = Math.sqrt(r()) * 56, u = Math.cos(a) * d, v = Math.sin(a) * d;
      if (roomAt(u, v, out) < size || out.some(p => p.kind === kind && Math.hypot(p.u - u, p.v - v) < 15)) continue;
      out.push({ kind, u, v, r: size, turn: r() * TAU, seed: Math.floor(r() * 9999) }); got++;
    }
  }
  return out;
}
/** Lamp posts: one by each outer door, and along the tracks. [u, v, yaw] */
function lampSpots() {
  const out = [];
  for (const s of STATIONS) { if (s.structure === 'heart') continue; const [x, z] = hostToWorld(REGION_HOSTS[s.id], ...({ 'bent-house': [4.6, 13.4], 'great-cask': [4.6, 13] }[s.structure] || [-4.6, 12.9])); out.push([x - R0.x, z - R0.z, Math.atan2(s.face[0], s.face[1])]); }
  for (const [u, v, side] of [[-1, 46, 1], [-46, 19, -1], [45, 18, 1], [1, 31, -1], [-20, -4, -1], [4, -21, 1], [20, -9, -1], [19, 12, 1], [-31, 11.4, -1]]) {
    const t = trackAt(R0.x + u, R0.z + v), off = 4.62 * side, p = t.track.line.reduce((b, q) => (Math.abs(q.s - t.s) < Math.abs(b.s - t.s) ? q : b)), x = p.x - p.tz * off, z = p.z + p.tx * off;
    out.push([x - R0.x, z - R0.z, Math.atan2(-(p.z - z), p.x - x)]);
  }
  return out;
}

function* buildYard(shop, k) {
  const ctx = shop.ctx, { M } = ctx, solids = [], nodes = [];
  for (const p of yield* layYard()) {
    const g = new THREE.Group(); g.name = `yard-${p.kind}-${nodes.length}`; g.position.set(p.u, land(p.u, p.v), p.v); g.rotation.y = p.turn;
    const r = rng(p.seed);
    if (p.kind === 'stump') {
      const H = 0.9 + r() * 1.2, rb = 1.1 + r() * 0.35;
      tree(ctx, g, rb * 0.93, rb, H + 0.5, M.barkV, 0, H / 2 - 0.25, 0, { seed: p.seed, flare: 0.4, cols: 22, rows: 5, depth: 0.15, broken: r() < 0.6 ? 0.5 : 0 }); solids.push({ x: p.u, z: p.v, radius: rb * 1.15 });
    } else if (p.kind === 'bends') {
      // Root timber as it was grown, laid bend in bend between stakes.
      for (let i = 0; i < 6; i++) { const y = 0.24 + (i >> 1) * 0.4, x = (i % 2 - 0.5) * 0.62, b = 0.75 + r() * 0.3, t = 0.2 + r() * 0.06; k.add(g, sinew([[x - 0.2, y, -2.3 + r() * 0.3], [x + b * 0.4, y + 0.02, -0.9], [x + b * 0.5, y, 0.8], [x - 0.15, y + 0.04, 2.1 + r() * 0.4]], [t, t * 1.1, t, t * 0.8], { seed: p.seed + i, seg: 8, steps: 7, torn: 0.12, blade: 0 }), i % 3 ? M.rootV : M.barkV, [0, 0, 0]); }
      for (const [x, z] of [[-0.95, -1.4], [-0.9, 1.5], [1.35, -0.6], [1.3, 0.9]]) k.strut(g, [x, -0.4, z], [x + 0.03, 1.45, z], 0.07, M.timberDark, 8);
      for (const z of [-1.6, -0.5, 0.6, 1.7]) solids.push({ x: p.u + Math.sin(p.turn) * z + Math.cos(p.turn) * 0.2, z: p.v + Math.cos(p.turn) * z - Math.sin(p.turn) * 0.2, radius: 1.15 });
    } else if (p.kind === 'raising') { raising(k, g, M, [0, 0, 0], 1.25, p.seed % 50); hoopStack(k, g, M, [1.3, 0, 0.5], 4, 0.5, p.seed % 40, M.rusted); for (const x of [0, 1.3]) solids.push({ x: p.u + Math.cos(p.turn) * x + Math.sin(p.turn) * x * 0.4, z: p.v - Math.sin(p.turn) * x + Math.cos(p.turn) * x * 0.4, radius: x ? 0.65 : 0.9 }); }
    else if (p.kind === 'hoops') { hoopStack(k, g, M, [0, 0, 0], 6 + Math.floor(r() * 3), 0.78, p.seed % 60); k.strut(g, [0, -0.3, 0], [0.02, 1.7, 0], 0.05, M.timberDark, 8); solids.push({ x: p.u, z: p.v, radius: 1.0 }); }
    else { for (const [x, z] of [[0, 0.5], [0.48, -0.36], [-0.5, -0.34]]) barrel(ctx, g, x, 0.52, z); solids.push({ x: p.u, z: p.v, radius: 0.98 }); }
    nodes.push(g); yield;
  }
  lampSpots().forEach(([u, v, yaw], i) => { const g = buildLampPost(shop.stock, 0); g.position.set(u, land(u, v) - 0.05, v); g.rotation.y = yaw; g.name = `region-lamp-${i}`; nodes.push(g); solids.push({ x: u, z: v, radius: 0.3 }); });
  yield;
  return { nodes, solids };
}

/** Grey moss in hanks from the arches, the broken wall tops and the cage. [{ x, y, z, L, w, turn }] */
function mossAt() {
  const r = rng(0x5e77), out = [], put = (x, y, z, L) => out.push({ x, y, z, L, w: L * (0.45 + r() * 0.3), turn: r() * 3.14 });
  for (const d of [87.5, 159, 17]) for (let i = 0; i < 7; i++) put(...(a => [Math.cos(a) * (MID + (i % 2 ? 0.3 : -0.3)), 8.5 - 30 * (a - d * Math.PI / 180) ** 2, Math.sin(a) * (MID + (i % 2 ? 0.3 : -0.3))])(d * Math.PI / 180 + (i - 3) * 0.034 + (r() - 0.5) * 0.02), 0.7 + r() * 1.1);
  for (const p of WALLS) if (p.ring === 2) for (let i = 0; i < (p.a1 - p.a0) * p.R / 2.1; i++) { const a = lerp(p.a0, p.a1, r()), d = p.R + (r() < 0.5 ? -1 : 1) * (0.9 + r() * 0.4), y = wallTop(p, a) * (0.62 + r() * 0.3) + 1.0; if (y > 3.6) put(Math.cos(a) * d, y, Math.sin(a) * d, Math.min(y - 2.4, 0.9 + r() * 1.5)); }
  const floor = STATIONS.find(s => s.structure === 'heart').top; for (let i = 0; i < 42; i++) { const a = r() * TAU, y = 7.5 + r() * 7, d = y < 9 ? 8.4 : lerp(8.4, 4.4, (y - 9) / 5.5); put(Math.cos(a) * d, floor + y, Math.sin(a) * d, 1 + r() * 2.2); }
  return out;
}

/* ------------------------------------------------------------------ all of it */

/**
 * Build the region in its own frame (origin at its middle, y the world's). Yields `{ node }` for each finished thing, to be merged and stood
 * up by `country.js`, and bare yields in between. Returns { hosts, solids, animate }.
 */
export function* buildRings(shop) {
  const M = shop.M, k = kitFor(shop), solids = [], hosts = [];
  let spin = null;
  for (const site of STATIONS) {
    const host = yield* room(shop, site), plan = REGION_HOSTS[site.id], u = plan.pos[0] - R0.x, v = plan.pos[1] - R0.z;
    host.group.position.set(u, feet(u, v), v); host.group.rotation.y = Math.atan2(plan.face[0], plan.face[1]);
    const at = (lx, lz) => { const [x, z] = hostToWorld(plan, lx, lz); return [x - R0.x, z - R0.z]; };
    for (const c of host.colliders) {
      if (c.r !== undefined) { const [x, z] = at(c.lx, c.lz); solids.push({ x, z, radius: c.r }); continue; }
      const long = Math.max(c.hw, c.hd), short = Math.min(c.hw, c.hd), n = Math.max(1, Math.ceil(long * 2 / (short * 1.3))), step = n > 1 ? (long * 2 - short * 2) / (n - 1) : 0;
      for (let i = 0; i < n; i++) { const o = n > 1 ? -long + short + i * step : 0; const [x, z] = c.hw >= c.hd ? at(c.lx + o, c.lz) : at(c.lx, c.lz + o); solids.push({ x, z, radius: short }); }
    }
    hosts.push({ site: plan, host }); spin ||= host.spin;
    yield { node: host.group, host };
  }
  // The middle wall and the arches from piece to piece of it are one body, hung with the moss of the whole region; the outer wall is in its pieces.
  const middle = new THREE.Group(); middle.name = 'middle-wall';
  for (const p of WALLS.filter(q => q.ring === 1)) solids.push(...yield* buildWall(k, M, p, middle));
  const mid = WALLS.filter(p => p.ring === 1), turn = q => ((q % TAU) + TAU) % TAU, near = f => mid.reduce((b, p) => { const e = turn(f(p)); return e < b.e ? { e, p } : b; }, { e: Infinity, p: null }).p;
  for (const [i, d] of [87.5, 159, 17].entries()) { const a = d * Math.PI / 180; yield* buildArch(k, M, i, near(p => a - p.a1), near(p => p.a0 - a), middle); }
  if (shop.world.forest) middle.add(shop.world.forest.hanks(mossAt(), 'root-moss'));
  yield { node: middle };
  for (const [i, p] of WALLS.filter(q => q.ring === 2).entries()) { const g = new THREE.Group(); g.name = `outer-wall-${i}`; solids.push(...yield* buildWall(k, M, p, g)); yield { node: g }; }
  const yard = yield* buildYard(shop, k); solids.push(...yard.solids); yield { nodes: yard.nodes };
  for (const t of TREES) if (t.r) solids.push({ x: t.u, z: t.v, radius: t.r });
  return { hosts, solids, animate(dt) { if (spin) spin.rotation.y += dt * 0.09; } };
}
