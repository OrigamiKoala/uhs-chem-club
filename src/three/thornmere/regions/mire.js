/**
 * thornmere/regions/mire.js — The Green Mire, built: nine great trunks lying as they fell, a row of young trees along the back of the largest,
 * and the houses of the people who gather and grow here. The plan (rooms, trunks, pools, tracks) is `mire-plan.js`; the shapes are `moss.js`
 * and `roots.js`; this file is what stands there.
 *
 *   1 moss dome     cut turf laid course over course until it closes, alive outside, held off by bent ribs within; moss is dried here
 *   2 root lean     a roof of turf leant against the roots of a tree that went over, and its trunk running away behind
 *   3 shelf house   a ring of logs under one shelf of fungus twenty metres deep, out of the side of a dead tree, propped round its lip
 *   4 log hall      two trunks that fell side by side are its walls; rafters stand on their backs and carry turf
 *   5 spawn house   old window glass on a plinth of turf: warm, bright, and full of sown logs
 *   6 weaver lodge  leaning poles that cross fifteen metres up, hung with mats; a loom, and a pair of ropes laid round each other
 *   and the pleated house, which came later (`later-rooms.js`)
 *
 * `buildMire` is a generator: it yields after every few parts, so the world can lay the region while the player drives up to it.
 */

import * as THREE from 'three';
import { ROOM, hostToWorld } from '../site-plan.js';
import { landHeight, groundHeight, trackAt, regionOf, REGION_HOSTS, TRACK_CLEAR } from '../map-plan.js';
import { STATIONS, GIANTS, NURSED, TREES, along, poolAway, trunkAway, rimAt } from './mire-plan.js';
import { kitFor, start, finish, ring, jag } from '../stations.js';
import { buildLampPost } from '../plant.js';
import { barrel } from '../trackside.js';
import { plankGeometry } from '../grain.js';
import { rng, noise3 } from '../../ember/kit.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mergeStatic } from '../../materials/pbr-kit.js';
import { log, wall, segD, ropeGeometry } from './parts.js';
import { sinew, sheet, hoop } from './roots.js';
import { quilt, turf, bracket, cake, caps, stick } from './moss.js';
import { LATER_ROOMS } from './later-rooms.js';

const R0 = regionOf('s7-biochem');
const CZ = ROOM.cz, TAU = Math.PI * 2;
const land = (u, v) => landHeight(R0.x + u, R0.z + v);
const feet = (u, v) => groundHeight(R0.x + u, R0.z + v);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const board = (k, g, size, mat, at, seed, rot = null, warp = 0.5) => k.add(g, plankGeometry(size, { seed, warp, seg: warp > 0.4 ? 2 : 1 }), mat, at, rot);
/** In a room: `r` metres from its middle at height `y`, `a` round from the door toward +x. */
const P = (a, r, y) => [Math.sin(a) * r, y, CZ + Math.cos(a) * r];
const O = [0, 0, 0];
/** What stands in a room or a yard and is only worth drawing from close by: `country.js` draws what shares a `zone` while the player is `within` metres of it. */
const detail = (o, zone, within) => { o.userData.detail = { zone, within }; return o; };
const zoneOf = (u, v) => `${u > 0 ? 'e' : 'w'}${v > 0 ? 's' : 'n'}`;
const inside = h => { const o = new THREE.Group(); o.name = 'things'; h.g.add(o); return detail(o, h.g.name, 27); };

/* ------------------------------------------------------------------ what the people here have about */

/** A bale of moss, roped both ways. */
function bale(k, g, M, [x, y, z], s = 1, seed = 1) {
  const sq = (t, e) => Math.sign(t) * Math.abs(t) ** e;
  k.add(g, quilt((u, v) => { const a = u * TAU, b = (v - 0.5) * Math.PI, c = Math.max(0.02, Math.cos(b)) ** 0.45; return [x + sq(Math.sin(a), 0.5) * c * 0.5 * s, y + 0.36 * s + sq(Math.sin(b), 0.5) * 0.33 * s, z + sq(Math.cos(a), 0.5) * c * 0.38 * s]; }, 14, 6, { thick: 0.05 * s, lump: 0.3, seed, sink: 0 }), M.turf, O);
  for (const o of [-0.2, 0.2]) k.add(g, hoop(1, 0.05, 0.02, { seed, seg: 20, under: false }), M.sack, [x + o * s, y + 0.36 * s, z], [0, 0, Math.PI / 2]).scale.set(0.39 * s, 1, 0.42 * s);
}
/** A stack of cut turves, crossed course by course. */
function peat(k, g, M, [x, y, z], n, seed = 1) {
  for (let c = 0; c < n; c++) for (let i = 0; i < 3; i++) { const o = (i - 1) * 0.36, t = 0.02 * (jag(seed + c * 3 + i) - 0.5), q = c % 2; board(k, g, q ? [0.3, 0.17, 1.06] : [1.06, 0.17, 0.3], M.barkDark, [x + (q ? o : t), y + 0.09 + c * 0.185, z + (q ? t : o)], seed + c * 3 + i, [0, t * 4, 0], 0); }
}
/** Frames with moss spread on them to dry: two trestles and rails, a mat over each rail. */
function dryer(k, g, M, [x, y, z], yaw, seed = 1, long = 2.4) {
  const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = yaw; g.add(q);
  for (const s of [-1, 1]) for (const f of [-1, 1]) k.strut(q, [s * long / 2, -0.25, f * 0.62], [s * long / 2, 2.15, f * 0.05], 0.05, M.timberDark, 6);
  for (const [h, w] of [[2.05, 0], [1.35, 0.26], [0.7, 0.45]]) for (const f of w ? [-1, 1] : [0]) {
    k.add(q, stick([-long / 2 - 0.2, h, f * w], [long / 2 + 0.2, h, f * w], 0.035), M.timber, O);
    if (jag(seed + h * 9 + f, 3) < 0.2) continue;
    const drop = 0.5 + jag(seed + h * 7, 2) * 0.12;
    k.add(q, quilt((u, v) => { const t = (v - 0.5) * 2, over = Math.min(1, Math.abs(t) * 5), out = Math.sign(t || 1) * (0.05 + over * 0.035); return [(u - 0.5) * (long - 0.3), h + 0.07 - Math.max(0, Math.abs(t) - 0.08) * drop, f * w - out]; }, 10, 6, { thick: 0.07, lump: 0.28, seed: seed + h * 5 + f, sink: 0, tone: 0.95, cover: (u, v) => 0.8 }), M.turf, O);
  }
}
/** Sown logs leant in a row against a rail, with what has come up on them. */
function sown(k, g, M, [x, y, z], yaw, n, seed = 1) {
  const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = yaw; g.add(q);
  const L = n * 0.36, up = [];
  for (const s of [-1, 1]) { k.strut(q, [s * (L / 2 + 0.15), -0.3, 0], [s * (L / 2 + 0.15), 1.05, 0], 0.06, M.timberDark, 7); } k.strut(q, [-L / 2 - 0.3, 0.98, 0], [L / 2 + 0.3, 0.98, 0], 0.05, M.timberDark, 7);
  for (let i = 0; i < n * 2; i++) {
    const f = i % 2 ? 1 : -1, o = -L / 2 + (i + 0.5) * L / n / 2, r = 0.1 + jag(seed + i) * 0.045, foot = 0.62 + jag(seed + i, 2) * 0.1, lean = 0.28;
    log(k, q, [o, 0.02, f * foot], [o + (jag(seed + i, 5) - 0.5) * 0.1, 1.32, -f * lean], r, i % 3 ? M.barkV : M.barkDarkV, seed * 40 + i, 7, 2);
    for (let c = 0; c < 3; c++) { const t = 0.2 + jag(seed + i, 7 + c) * 0.6; up.push({ x: o + (jag(i, c + 3) - 0.5) * 0.12, y: lerp(0.02, 1.32, t) + r * 0.6, z: f * lerp(foot, -lean, t) + f * r * 0.8, s: 0.05 + jag(i + seed, 11 + c) * 0.07, nx: 0, nz: f * 0.8 }); }
  }
  k.add(q, caps(up, seed), M.bracket, O);
}
/** A round basket of split root, and what is in it. */
function basket(k, g, M, [x, y, z], r, h, seed = 1, full = true) {
  for (let i = 0; i < 6; i++) k.add(g, hoop(r * (0.8 + 0.2 * Math.sin((i + 0.5) / 6 * 2.2)), h / 6 * 0.98, 0.03, { seed: seed + i, seg: 18, under: false }), i % 2 ? M.sack : M.timber, [x, y + (i + 0.5) * h / 6, z], [0, i * 1.3, 0]);
  if (full) k.add(g, quilt((u, v) => { const a = u * TAU, d = (1 - v) * r * 0.93; return [x + Math.sin(a) * d, y + h * 0.86 + 0.16 * v ** 0.6 * r * 2, z + Math.cos(a) * d]; }, 11, 3, { thick: 0.07, lump: 0.22, seed, sink: 0 }), M.turf, O);
}
/** Slices of fungus strung on a cord from `a` to `b`. */
function strung(k, g, M, a, b, sag, n, seed = 1, s = 0.13) {
  k.add(g, ropeGeometry(a, b, 0.012, sag), M.sack, O);
  const list = []; for (let i = 0; i < n; i++) { const t = (i + 0.7) / (n + 0.4); list.push({ x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t) - 4 * sag * t * (1 - t) - s * 0.5, z: lerp(a[2], b[2], t), s: s * (0.75 + jag(seed + i) * 0.5), nx: (b[0] - a[0]) * 0.8, nz: (b[2] - a[2]) * 0.8 }); }
  k.add(g, caps(list, seed), M.bracket, O);
}
const lamps = (k, g, a = 15, b = 10) => { k.lamp(g, -2.8, 4.7, 1.6, { intensity: a }); k.lamp(g, 2.8, 4.7, 5.2, { intensity: b, distance: 13 }); };

/* ------------------------------------------------------------------ what fell */

/** The roots of a tree that went over, standing on edge in the plane z 0 with its open face toward +z: the earth they kept, and they themselves. */
function* rootPlate(k, g, M, R, seed, { low = -9, n = 22 } = {}) {
  k.add(g, cake(R * 0.8, 1.5, { seed }), M.earth, O);
  yield;
  for (let i = 0; i < n; i++) {
    const a = (i + jag(i + seed) * 0.7) / n * TAU, far = R * (0.82 + jag(i + seed, 2) * 0.42), t = (0.3 + jag(i + seed, 3) * 0.32) * R / 9, turn = (jag(i + seed, 4) - 0.5) * 0.9, out = 0.75 + jag(i + seed, 5) * 0.9, pt = (f, z, w = 0) => { const b = a + turn * f * f + w; return [Math.cos(b) * far * f, Math.max(low, Math.sin(b) * far * f), z]; };
    k.add(g, sinew([pt(0.06, 1.0), pt(0.28, out * 0.95), pt(0.55, out * 0.7), pt(0.82, 0.35 + (jag(i, 6) - 0.4) * 0.9), pt(1.02, (jag(i, 7) - 0.35) * 2.2)], [t * 1.5, t * 1.15, t * 0.85, t * 0.55, t * 0.14], { seed: seed * 31 + i, seg: 7, steps: 9, blade: 0, knots: 0.24 }), i % 3 ? M.rootV : M.barkDarkV, O);
    // Forks, and the hair of small roots that stands out of the earth between.
    if (jag(i + seed, 8) < 0.75) k.add(g, sinew([pt(0.5, out * 0.75), pt(0.72, out * 0.8, 0.13), pt(0.95, out * 0.4, 0.24), pt(1.12, out * 0.6 - 0.4, 0.3)], [t * 0.6, t * 0.5, t * 0.3, t * 0.06], { seed: seed * 37 + i, seg: 5, steps: 6, blade: 0, knots: 0.25 }), M.rootV, O);
    for (let c = 0; c < 2; c++) { const f = 0.25 + jag(i, 9 + c) * 0.6, p0 = pt(f, 0.7, 0.12 + c * 0.06), l = 0.8 + jag(i, 12 + c) * 1.5; k.add(g, sinew([p0, [p0[0] + (jag(i, 14 + c) - 0.5) * 0.7, p0[1] - l * 0.25, 1.5 + l * 0.35], [p0[0] + (jag(i, 16 + c) - 0.5) * 1.2, p0[1] - l, 1.35 + l * 0.4]], [0.07, 0.045, 0.012], { seed: seed * 41 + i * 2 + c, seg: 3, steps: 5, blade: 0 }), M.rootV, O); }
    if (i % 3 === 2) yield;
  }
}

/** One great trunk, lying: bark, the stubs of its limbs, moss over its back, brackets out of its sides. Its parts are made where they lie and put
 * into a frame that runs along it, so that each one's box is its own size. */
function* buildGiant(shop, k, M, G, hanks) {
  const g = new THREE.Group(); g.name = `trunk-${G.id}`;
  const r = rng(G.seed * 977), nurse = G.id === 'nurse', solids = [];
  const dx = (G.b[0] - G.a[0]) / G.L, dz = (G.b[1] - G.a[1]) / G.L, nx = -dz, nz = dx;
  const Z = new THREE.Vector3(G.b[0] - G.a[0], G.b[2] - G.a[2], G.b[1] - G.a[1]).normalize(), X = new THREE.Vector3(0, 1, 0).cross(Z).normalize(), Y = Z.clone().cross(X), home = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(G.a[0], G.a[2], G.a[1]), away = home.clone().invert(), m4 = new THREE.Matrix4();
  home.decompose(g.position, g.quaternion, g.scale);
  const put = (geo, mat, p = null, rot = null) => { m4.identity(); if (rot) m4.makeRotationFromEuler(new THREE.Euler(...rot)); if (p) m4.setPosition(...p); geo.applyMatrix4(m4.premultiply(away)); return k.add(g, geo, mat, O); };
  const at = (t, side, out = 1) => { const [u, v, y, R] = along(G, t); return [u + nx * Math.sin(side) * R * out, y + Math.cos(side) * R * out, v + nz * Math.sin(side) * R * out]; };
  const T = [1, 0.82, 0.62, 0.42, 0.22, 0], pts = T.map(t => { const [u, v, y] = along(G, t); return [u, y, v]; });
  put(sinew(pts, T.map(t => along(G, t)[3]), { seed: G.seed, seg: nurse ? 26 : 20, steps: Math.round(G.L * 0.95), blade: 0, torn: 1.9, knots: 0.09 }), G.seed % 2 ? M.barkV : M.barkDarkV);
  yield;
  // Moss, deep along the top and running down the shaded side; thin where the trunk is steepest.
  const steps = Math.round(G.L * 1.1), reach = nurse ? 1.62 : 1.42;
  for (let q = 0; q < 2; q++) {
    put(quilt((u, v) => at(0.015 + 0.965 * (q + v) / 2, (u - 0.5) * -2 * reach + 0.12, 1.0), nurse ? 14 : 11, steps >> 1, { thick: 0.34, lump: 1.25, seed: G.seed, sink: 0.22, cover: (u, v) => { const t = (q + v) / 2, s = Math.abs(u - 0.5) * 2; return 1.3 - s * 1.2 + 1.0 * (noise3(t * G.L * 0.42, s * 1.6, u > 0.5 ? 7 : 0, G.seed) - 0.5) - 0.7 * smooth(0.9, 1, s) - 0.5 * smooth(0.93, 1, t); } }), M.turf);
    yield;
  }
  // Where its limbs broke off.
  const limbs = nurse ? 6 : 3;
  for (let i = 0; i < limbs; i++) {
    const t = 0.35 + 0.6 * (i + r()) / limbs, side = (r() < 0.5 ? 1 : -1) * (0.55 + r() * 0.95), a = at(t, side, 0.8), R = along(G, t)[3], L = 0.9 + r() * 2.0, w = R * (0.13 + r() * 0.1);
    const o = [nx * Math.sin(side) + dx * 0.5, Math.cos(side) * 0.9 + 0.12, nz * Math.sin(side) + dz * 0.5], e = s => [a[0] + o[0] * s, a[1] + o[1] * s, a[2] + o[2] * s];
    if (nurse && Math.abs(t - 0.5) < 0.16) continue;
    const tip = e(R * 0.3 + L); if (STATIONS.some(q => Math.hypot(tip[0] - q.at[0], tip[2] - q.at[1]) < 14.5)) continue;
    put(sinew([e(R * 0.3 + L), e(R * 0.25 + L * 0.5), e(0)], [w * 0.6, w * 0.8, w * 1.3], { seed: G.seed * 7 + i, seg: 7, steps: 4, blade: 0, torn: 0.35 }), M.barkDarkV);
  }
  // Brackets, in groups one over another as they come, on both sides.
  const groups = nurse ? 9 : 4, near = detail(new THREE.Group(), zoneOf(...along(G, 0.5)), 26); g.add(near); near.name = 'shelves';
  for (let i = 0; i < groups; i++) {
    const t = 0.08 + 0.86 * (i + r()) / groups, s = i % 2 ? 1 : -1, R = along(G, t)[3], big = R * (0.26 + r() * 0.3);
    for (let c = 0, n = 2 + Math.floor(r() * 2); c < n; c++) {
      const side = s * (1.05 + c * 0.24 + r() * 0.12), tt = t + (r() - 0.5) * 2.4 / G.L, p = at(Math.min(0.97, tt), side, 0.955), w = big * (1.05 - c * 0.2), deep = w * (0.75 + r() * 0.2), seed = Math.floor(r() * 99);
      if (p[1] - 0.3 < land(p[0], p[2])) continue;
      const under = land(p[0] + nx * s * deep, p[2] + nz * s * deep); if (p[1] - under > 1.6 && p[1] - under < 2.7 && !nurse) continue;
      near.add(put(bracket(w, deep, w * 0.36, { seed, na: 11, nr: 5 }), M.bracket, p, [0, Math.atan2(nx * s, nz * s), 0]));
    }
  }
  yield;
  // Hanks of grey moss from its underside where it is off the ground.
  for (let i = 0; i < G.L * 1.5; i++) {
    const t = 0.03 + 0.94 * r(), side = (r() < 0.5 ? 1 : -1) * (1.35 + r() * 1.0), p = at(t, side, 0.97), free = p[1] - land(p[0], p[2]); if (free < 2.2) continue;
    const near = trackAt(R0.x + p[0], R0.z + p[2]), room = near && near.d < 5 ? 3.9 : 2.5; if (free - room < 0.5) continue;
    hanks.push({ x: p[0], y: p[1], z: p[2], L: Math.min(free - room, 0.7 + r() * 2.6), w: 0.5 + r() * 0.8, turn: r() * 3.14 });
  }
  // What stops a body: the trunk, wherever its underside is lower than a head.
  for (let i = 0, n = Math.ceil(G.L / 0.9); i <= n; i++) { const [u, v, y, R] = along(G, i / n); if (y - R - land(u, v) < 2.45) solids.push({ x: u, z: v, radius: R + 0.35 }); }
  if (nurse) yield* nursery(k, M, G, g, put, solids, at);
  // Where it lies on another, the two touch.
  g.userData.joins = { nurse: 'trunk-bearer', 'over-south': 'trunk-south', 'over-north': 'trunk-north', 'over-west': 'trunk-west' }[G.id];
  return { node: g, solids };
}
/** The great trunk's own: the plate of its roots standing at one end, and the roots of the young trees down both its sides. */
function* nursery(k, M, G, g, put, solids, at) {
  const [u, v, y, R] = along(G, 0), yaw = Math.atan2(G.a[0] - G.b[0], G.a[1] - G.b[1]), q = new THREE.Group();
  g.updateMatrix(); new THREE.Matrix4().makeRotationY(yaw).setPosition(u, y, v).premultiply(g.matrix.clone().invert()).decompose(q.position, q.quaternion, q.scale); g.add(q);
  yield* rootPlate(k, q, M, G.plate, 5, { low: -10.6, n: 21 });
  const c = Math.cos(yaw), s = Math.sin(yaw);
  for (let i = -9; i <= 9; i++) for (const z of [0, 1.3]) if (Math.abs(i) < 9 || !z) solids.push({ x: u + c * i * 0.95 + s * z, z: v - s * i * 0.95 + c * z, radius: 1.0 });
  for (const [i, [t, size]] of NURSED.entries()) {
    const n = 6, rt = 0.36 * size / 0.45;
    for (let j = 0; j < n; j++) {
      const s0 = j % 2 ? 1 : -1, way = (jag(i * 9 + j) - 0.5) * 3.4 / G.L, w = rt * (0.55 + jag(i * 9 + j, 2) * 0.4), end = 1.7 + jag(i * 9 + j, 3) * 1.1, f = q2 => t + way * q2;
      const pts = [at(f(0), 0.02 * s0, 1.22 + 0.1 * jag(j)), at(f(0.25), s0 * 0.35, 1.06), at(f(0.6), s0 * 0.85, 1.03), at(f(0.85), s0 * 1.35, 1.03), at(f(1.05), s0 * end, 1.03)], rr = [w * 1.2, w, w * 0.8, w * 0.6, w * 0.3];
      // Some let go of the trunk and go on down to the ground: ropes at first, then posts.
      const last = pts[4], floor = land(last[0], last[2]), [mu, , , mr] = along(G, f(1)), off = trackAt(R0.x + last[0], R0.z + last[2]);
      if (j < 3 && (!off || off.d > 6.5) && last[1] - floor > 2.4) {
        const o = [last[0] + (last[0] - mu) * 0.12, last[2] + (jag(j + i, 5) - 0.5) * 0.8], drift = (h2, n2) => [o[0] + (jag(i * 7 + j, n2) - 0.5) * 0.75, lerp(last[1], floor, h2), o[1] + (jag(i * 5 + j, n2 + 3) - 0.5) * 0.75];
        const toe = [o[0], floor + 0.55, o[1]]; pts.push(drift(0.28, 11), drift(0.55, 12), drift(0.78, 13), toe, [o[0], floor - 0.35, o[1]]); rr[4] = w * 0.62; rr.push(w * 0.52, w * 0.55, w * 0.62, w * 0.86, w * 1.15); solids.push({ x: o[0], z: o[1], radius: 0.5 }); void mr;
        // Its feet, and a thinner one wound about it.
        for (let f2 = 0; f2 < 2; f2++) { const b = f2 * 2.6 + jag(i + j, 21) * 3, e = d => [o[0] + Math.sin(b) * d, 0, o[1] + Math.cos(b) * d], m1 = e(0.4), m2 = e(1.0); m1[1] = land(m1[0], m1[2]) + 0.16; m2[1] = land(m2[0], m2[2]) - 0.14; put(sinew([toe, m1, m2], [w * 0.55, w * 0.42, 0.04], { seed: i * 31 + j * 5 + f2, seg: 4, steps: 3, blade: 0 }), M.rootV); }
        const wound = pts.slice(3, 9).map((q3, n3) => [q3[0] + Math.sin(n3 * 1.9 + i) * w * 0.75, q3[1], q3[2] + Math.cos(n3 * 1.9 + i) * w * 0.75]); put(sinew(wound, wound.map((_, n3) => w * (0.24 + 0.03 * n3)), { seed: i * 17 + j, seg: 3, steps: 9, blade: 0 }), M.barkV);
      }
      put(sinew(pts, rr, { seed: 0x900 + i * 9 + j, seg: 5, steps: Math.round(pts.length * 1.7), blade: 0, knots: 0.22 }), j % 3 ? M.rootV : M.barkV);
    }
    yield;
  }
}

/* ------------------------------------------------------------------ the rooms */

const BUILD = {
  *'moss-dome'(w, site, k, h) {
    const { M, g } = h, RR = 9.5, HI = 9.3, D = 0.27;
    const at = q => { const t = q * Math.PI / 2; return [RR * Math.max(0, Math.cos(t)) ** 0.66, HI * Math.sin(t) ** 0.96]; }, qAt = y => 2 / Math.PI * Math.asin(Math.min(1, Math.max(0, y / HI) ** (1 / 0.96)));
    const q1 = qAt(4.75), q2 = qAt(9.02), low = -0.06;
    for (let i = 0; i < 9; i++) { const a0 = lerp(D, TAU - D, i / 9), a1 = lerp(D, TAU - D, (i + 1) / 9); k.add(g, turf((u, v) => { const q = lerp(low, q1, v), [r, y] = at(Math.max(0, q)); return P(lerp(a0, a1, u), r + (q < 0 ? 0.25 : 0), q < 0 ? -0.4 : y); }, 12, 18, 0.72, { rows: 9, blocks: 5, seed: 3 + i }), M.turf, O); if (i % 3 === 2) yield; }
    for (let i = 0; i < 8; i++) { const a0 = i / 8 * TAU, a1 = (i + 1) / 8 * TAU; k.add(g, turf((u, v) => { const [r, y] = at(lerp(q1, q2, v)); return P(lerp(a0, a1, u), r, y); }, 12, 14, 0.6, { rows: 7, blocks: 4, seed: 30 + i }), M.turf, O); if (i % 3 === 2) yield; }
    // Ribs, bent in pairs, and the rings they are lashed to.
    for (let i = 0; i < 12; i++) { const a = D + 0.05 + (TAU - 2 * D - 0.1) * i / 11, pts = [P(a, RR - 0.95, -0.4)]; for (const q of [0.1, 0.28, 0.46, 0.64, 0.8, 0.93]) { const [r, y] = at(q); pts.push(P(a, r - 0.98 + 0.25 * q, y - 0.12 - 0.62 * q * q)); } k.add(g, sinew(pts, pts.map((_, j) => lerp(0.15, 0.09, j / 6)), { seed: 60 + i, seg: 6, steps: 9, blade: 0, knots: 0.12 }), M.barkDarkV, O); }
    yield;
    for (const y of [2.6, 5.2, 7.1]) { const [r] = at(qAt(y)), open = y < 4.6 ? D : 0, pts = []; for (let i = 0; i <= 18; i++) pts.push(P(open + (TAU - 2 * open) * i / 18, r - 1.2 - (y > 6 ? 0.25 : 0), y - (y > 5 ? 0.35 : 0))); k.add(g, sinew(pts, pts.map(() => 0.08), { seed: y * 10, seg: 5, steps: 24, blade: 0 }), M.barkV, O); }
    // The smoke hole: a wooden throat with a cap of bark on legs.
    k.add(g, hoop(1.62, 0.9, 0.16, { seed: 3, seg: 26 }), M.timberDark, [0, 9.1, CZ]); for (let i = 0; i < 5; i++) k.strut(g, P(i / 5 * TAU, 1.6, 9.3), P(i / 5 * TAU, 1.3, 10.35), 0.06, M.timberDark, 6);
    k.add(g, turf((u, v) => { const a = u * TAU, r = lerp(2.3, 0.03, v); return P(a, r, 10.3 + 0.55 * v ** 0.8); }, 18, 4, 0.22, { rows: 1, blocks: 1, seed: 8 }), M.turf, O);
    // The way in: a tunnel of turf on three frames of timber.
    const arch = (t, o) => { const c = Math.cos(t); return [Math.sign(c) * Math.abs(c) ** 0.55 * 2.75 * o, Math.max(0, Math.sin(t)) ** 0.7 * 5.0 * o]; };
    for (let i = 0; i < 4; i++) k.add(g, turf((u, v) => { const [x, y] = arch(Math.PI * (1 - (i + u) / 4), 1.07); return [x, y < 0.02 ? -0.45 : y, CZ + RR + 2.1 - 3.6 * v]; }, 10, 7, 0.45, { rows: 3, blocks: 3, seed: 70 + i }), M.turf, O);
    for (const z of [CZ + RR - 0.9, CZ + RR + 0.5, CZ + RR + 1.85]) { const p = Array.from({ length: 13 }, (_, i) => { const [x, y] = arch(Math.PI * i / 12, 0.86); return [x, i % 12 ? y : -0.5, z]; }); k.add(g, sinew(p, p.map(() => 0.13), { seed: z * 9, seg: 6, steps: 16, blade: 0 }), M.barkV, O); }
    h.colliders.push(...ring(28, RR - 0.25, 2, () => {}, 0.15)); for (const s of [-1, 1]) wall(h, [s * 2.85, CZ + RR - 0.4], [s * 2.85, CZ + RR + 2.0], 0.4);
    yield;
    // Within: moss on its frames down one side, bales and turves down the other, and at the back the stove that dries it.
    const inn = inside(h);
    dryer(k, inn, M, [-6.0, 0, CZ + 1.8], Math.PI / 2, 3); dryer(k, inn, M, [-6.0, 0, CZ - 1.5], Math.PI / 2, 9); yield;
    for (const [x, y, z, s, q] of [[5.9, 0, 2.4, 1.15, 1], [6.2, 0, 1.2, 1.1, 2], [6.0, 0, 0.0, 1.15, 3], [6.0, 0.8, 1.8, 1.05, 4], [6.1, 0.78, 0.6, 1.05, 5], [6.05, 1.5, 1.2, 1.0, 6]]) bale(k, inn, M, [x, y, CZ + z], s, q);
    peat(k, inn, M, [5.6, 0, CZ - 1.9], 7, 4); peat(k, inn, M, [5.0, 0, CZ - 3.3], 5, 9);
    h.colliders.push({ lx: -6.0, lz: CZ + 0.15, hw: 0.75, hd: 3.1 }, { lx: 6.05, lz: CZ + 1.2, hw: 0.75, hd: 1.8 }, { lx: 5.6, lz: CZ - 1.9, r: 0.8 }, { lx: 5.0, lz: CZ - 3.3, r: 0.8 });
    k.cyl(inn, [0.8, 0.95, 1.5, 24], M.brickwork, [0, 0.7, CZ - 6.0]); k.cyl(inn, [0.72, 0.82, 0.4, 24], M.rusted, [0, 1.65, CZ - 6.0]); k.box(inn, [0.62, 0.44, 0.2], M.ember, [0, 0.62, CZ - 5.14], null, false); k.pipe(inn, [[0, 1.8, CZ - 6.0], [0, 6.4, CZ - 6.0], [0, 8.6, CZ - 0.9]], 0.16, M.rusted);
    for (let i = 0; i < 4; i++) k.box(inn, [0.05, 0.5, 0.05], M.darkSteel, [-0.24 + i * 0.16, 0.62, CZ - 5.02], null, false);
    h.colliders.push({ lx: 0, lz: CZ - 6.0, r: 1.15 }); lamps(k, g, 24, 18);
  },

  *'root-lean'(w, site, k, h) {
    const { M, g } = h, zp = CZ - 9.0, F = CZ + 8.6, q = new THREE.Group();
    q.position.set(0, 5.9, zp); g.add(q); yield* rootPlate(k, q, M, 9.7, 17, { low: -6.6, n: 21 });
    // The trunk goes away behind, down to where its broken top lies in the tar.
    k.add(g, sinew([[1.8, 1.1, zp - 17.5], [0.9, 2.9, zp - 12], [0.3, 4.7, zp - 6], [0, 5.9, zp - 0.4]], [1.55, 1.85, 2.15, 2.6], { seed: 87, seg: 24, steps: 20, blade: 0, torn: 1.6 }), M.barkV, O);
    k.add(g, quilt((u, v) => { const a = (u - 0.5) * -2.3, t = v, y = lerp(5.9, 1.1, t), x = lerp(0, 1.8, t * t * 0.4 + t * 0.6), r = lerp(2.55, 1.6, t); return [x - Math.sin(a) * r, y + Math.cos(a) * r, zp - 0.5 - 16.4 * t]; }, 14, 24, { thick: 0.34, lump: 1.2, seed: 7, sink: 0.25, cover: (u, v) => 1.2 - Math.abs(u - 0.5) * 2.2 + 0.5 * (noise3(v * 5, u * 2, 0, 4) - 0.5) }), M.turf, O);
    yield;
    const wide = v => lerp(10.1, 8.0, v), roofY = (x, v) => lerp(5.55, 9.5, v) - 1.0 * (x / 10) ** 2 + 0.14 * Math.sin(v * 7), roof = (u, v, d = 0) => { const x = lerp(-1, 1, u) * wide(v); return [x, roofY(x, v) + d, lerp(F + 1.2, zp + 0.9, v)]; };
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { k.add(g, turf((u, v) => roof((i + u) / 5, (j + v) / 2, 0.52), 9, 12, 0.34, { rows: 5, blocks: 2, seed: i * 2 + j, shag: 0.2 }), M.turf, O); if (j) yield; }
    for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, a = roof(u, 0.01, -0.02), b = roof(u, 0.99, -0.02); log(k, g, a, b, 0.15, i % 2 ? M.barkV : M.barkDarkV, 700 + i, 9, 5); }
    for (const v of [0.12, 0.4, 0.68]) { const A = roof(0.02, v, -0.32), B = roof(0.5, v, -0.32), C = roof(0.98, v, -0.32); log(k, g, A, B, 0.13, M.barkDarkV, 720 + v * 9, 8, 3); log(k, g, B, C, 0.13, M.barkDarkV, 730 + v * 9, 8, 3); }
    yield;
    // Walls of logs stood on end, a little apart, moss stuffed between.
    const post = (x, z, top, s) => log(k, g, [x, -0.4, z], [x + (jag(s) - 0.5) * 0.12, top, z], 0.25 + jag(s, 2) * 0.07, jag(s, 3) < 0.5 ? M.barkV : M.barkDarkV, 800 + s, 7, 2);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 27; i++) { const z = F - 0.3 - i * 0.6, v = (F + 1.2 - z) / (F + 0.3 - zp), x = s * (wide(v) - 0.75); post(x, z, roofY(x, v) - 0.1, i * 2 + (s > 0)); }
      yield;
      for (let i = 0; i < 12; i++) { const x = s * (2.62 + i * 0.58); post(x, F, roofY(x, 0.07) - 0.12, 60 + i * 2 + (s > 0)); }
      wall(h, [s * 9.2, F], [s * 7.6, zp + 1.4], 0.55); wall(h, [s * 2.6, F], [s * 9.2, F], 0.45);
      k.box(g, [0.36, 5.0, 0.5], M.timberDark, [s * 2.14, 2.1, F]);
      k.add(g, quilt((u, v) => { const z = lerp(F + 0.4, zp + 1, s > 0 ? u : 1 - u), x = s * (wide((F + 1.2 - z) / (F + 0.3 - zp)) - 0.35); return [x + s * 1.5 * (1 - v) ** 2, lerp(-0.5, 2.0, v), z]; }, 22, 5, { thick: 0.35, lump: 1.1, seed: 40 + s, sink: 0.4, cover: (u, v) => 1.1 - v * 0.9 + 0.7 * (noise3(u * 8, 3, s, 9) - 0.5) }), M.turf, O);
      yield;
    }
    k.box(g, [4.9, 0.34, 0.52], M.timberDark, [0, 4.62, F]); for (let i = 0; i < 5; i++) board(k, g, [4.6, 0.2, 0.1], M.timber, [0, 4.9 + i * 0.18, F - 0.05], 90 + i, null, 0.2);
    wall(h, [-8, zp + 1.6], [8, zp + 1.6], 0.75);
    // Under the roots: a bench of baskets, caps threaded on cords from root to rafter, a chopping block.
    const inn = inside(h);
    for (let i = 0; i < 5; i++) strung(k, inn, M, [-6.6 + i * 0.5, 5.6, CZ - 5.2 + i * 1.5], [-1.2 - i * 0.2, 6.6, CZ - 5.8 + i * 1.1], 0.85, 13, i * 7 + 1); yield;
    for (let i = 0; i < 4; i++) strung(k, inn, M, [6.8 - i * 0.4, 5.5, CZ - 4.6 + i * 1.6], [1.4 + i * 0.3, 6.5, CZ - 5.4 + i * 1.2], 0.8, 13, i * 7 + 50);
    board(k, inn, [0.95, 0.12, 4.4], M.timber, [-6.5, 0.86, CZ + 0.2], 5); for (const z of [-1.7, 1.9]) k.box(inn, [0.75, 0.82, 0.16], M.timberDark, [-6.5, 0.4, CZ + 0.2 + z]);
    basket(k, inn, M, [-6.5, 0.92, CZ - 1.2], 0.36, 0.42, 3); basket(k, inn, M, [-6.55, 0.92, CZ + 0.1], 0.32, 0.36, 8); basket(k, inn, M, [-6.4, 0.92, CZ + 1.4], 0.38, 0.4, 14);
    basket(k, inn, M, [6.3, 0, CZ + 2.2], 0.62, 0.8, 21); basket(k, inn, M, [6.5, 0, CZ + 0.7], 0.56, 0.7, 29); k.cyl(inn, [0.5, 0.56, 0.72, 18], M.timberDark, [6.2, 0.34, CZ - 1.3]); k.box(inn, [0.05, 0.5, 0.05], M.timber, [6.25, 0.98, CZ - 1.25], [0.5, 0, 0.3]); k.box(inn, [0.24, 0.13, 0.04], M.steel, [6.32, 0.78, CZ - 1.36], [0.5, 0, 0.3]);
    h.colliders.push({ lx: -6.5, lz: CZ + 0.2, hw: 0.6, hd: 2.3 }, { lx: 6.35, lz: CZ + 0.5, hw: 0.75, hd: 2.4 }); lamps(k, g, 16, 11);
  },

  *'shelf-house'(w, site, k, h) {
    const { M, g } = h, R = 8.95, D = 0.27, zs = CZ - 12.5, N = 46;
    for (let i = 0; i < N; i++) { const a = lerp(D, TAU - D, i / (N - 1)), t = 0.27 + jag(i, 2) * 0.07; log(k, g, P(a, R, -0.4), P(a + (jag(i) - 0.5) * 0.012, R - 0.06, 4.62 + jag(i, 5) * 0.3), t, jag(i, 3) < 0.5 ? M.barkV : M.barkDarkV, 0xa00 + i, 8, 2); if (i % 12 === 11) yield; }
    for (const y of [1.2, 3.6]) { const p = []; for (let i = 0; i <= 16; i++) p.push(P(lerp(D + 0.03, TAU - D - 0.03, i / 16), R + 0.36, y + Math.sin(i * 1.7) * 0.05)); k.add(g, sinew(p, p.map(() => 0.075), { seed: y * 8, seg: 6, steps: 34, blade: 0 }), M.rootV, O); }
    h.colliders.push(...ring(28, R, 2, () => {}, 0.05));
    // The dead tree, and its shelves; the lowest is the roof.
    k.add(g, sinew([[0.9, 21.5, zs - 1.2], [0.5, 15, zs - 0.6], [0.1, 8, zs], [0, 3, zs + 0.1], [0, -0.6, zs + 0.2]], [1.35, 1.8, 2.3, 2.7, 3.5], { seed: 0xb1, seg: 24, steps: 20, blade: 0, torn: 2.6, soil: [0, 3] }), M.barkDarkV, O); h.colliders.push({ lx: 0, lz: zs, r: 3.4 }); yield;
    for (let i = 0; i < 9; i++) { const a = Math.PI * (0.62 + 0.76 * (i + 0.5) / 9), t = 0.42 + jag(i, 4) * 0.2, p = (r, y) => [Math.sin(a) * r, y, zs + Math.cos(a) * r]; k.add(g, sinew([p(2.2, 2.6), p(3.1, 0.9), p(4.3, 0.1), p(5.6, -0.6)], [t, t, t * 0.8, 0.1], { seed: 0xb8 + i, seg: 8, steps: 8, soil: [-0.2, 1.4] }), M.rootV, O); }
    k.add(g, bracket(11.6, 23.2, 2.5, { seed: 4, na: 40, nr: 15, droop: 0.012 }), M.bracket, [0, 5.35, CZ - 10.7]); yield;
    for (const [x, y, z, ww, d, t, yaw, s] of [[1.6, 9.9, 0.8, 6.2, 8.2, 1.7, 0.35, 11], [-1.0, 13.2, 0.4, 4.6, 5.6, 1.25, -0.4, 22], [0.6, 16.2, 0.2, 3.1, 3.7, 0.9, 0.2, 33], [-1.7, 7.9, -0.6, 3.0, 2.8, 0.8, -1.3, 44], [0.2, 11.2, -1.2, 3.4, 3.0, 0.9, 2.7, 55]]) k.add(g, bracket(ww, d, t, { seed: s, na: 18, nr: 7 }), M.bracket, [x * 0.5, y, zs + 1.1 + z * 0.6], [0, yaw, 0]);
    yield;
    // Moss has found the top of the roof, near the wood where the rain stands.
    k.add(g, quilt((u, v) => { const a = Math.PI * (1 - u), r = 0.12 + v * 0.62; return [Math.cos(a) * 10.4 * r, 5.35 + 2.5 * (1 - r) ** 0.75 * 0.92 + 0.1, CZ - 10.7 + Math.sin(a) * 20.5 * r]; }, 22, 14, { thick: 0.32, lump: 1.3, seed: 12, sink: 0.45, cover: (u, v) => 0.95 - v * 0.75 + 0.9 * (noise3(u * 6, v * 5, 1, 13) - 0.5) }), M.turf, O);
    for (let i = 0; i < 9; i++) { const a = -1.75 + i / 8 * 3.5 + (i === 4 ? 9 : 0); if (a > 7) continue; const r = Math.abs(a) < 0.6 ? 9.95 : 10.25, wide = 11.0 * Math.sqrt(Math.max(0, 1 - ((Math.cos(a) * r + 10.7) / 21.6) ** 2)); if (Math.abs(Math.sin(a) * r) > wide) continue; const f = P(a, r, -0.3); log(k, g, f, P(a, r - 0.25, 5.1), 0.17, M.barkV, 0xc00 + i, 9, 4); h.colliders.push({ lx: f[0], lz: f[2], r: 0.42 }); }
    for (const s of [-1, 1]) k.box(g, [0.34, 4.8, 0.5], M.timberDark, [s * 2.12, 2.05, CZ + R]); k.box(g, [4.9, 0.34, 0.54], M.timberDark, [0, 4.55, CZ + R]);
    yield;
    // Syrup, boiled down in three pans on one long hearth; slices of fungus drying over the wall side; casks of what is done.
    const inn = inside(h);
    const zb = CZ - 6.0; k.box(inn, [5.6, 0.86, 1.3], M.brickwork, [0, 0.4, zb]); for (const x of [-1.8, 0, 1.8]) { k.box(inn, [0.72, 0.42, 0.1], M.ember, [x, 0.38, zb + 0.63], null, false); k.cyl(inn, [0.76, 0.56, 0.42, 26], M.copper, [x, 1.05, zb]); k.cyl(inn, [0.71, 0.71, 0.03, 26], M.pane, [x, 1.2, zb], null, false); for (const s of [-1, 1]) k.box(inn, [0.05, 0.22, 0.26], M.brass, [x + s * 0.78, 1.18, zb], null, false); }
    h.colliders.push({ lx: 0, lz: zb, hw: 2.9, hd: 0.8 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) strung(k, inn, M, P(s * 1.0, 7.7, 4.1 - i * 0.75), P(s * 1.9, 7.7, 4.1 - i * 0.75), 0.22, 14, i * 5 + s + 9, 0.17); yield;
    for (let i = 0; i < 3; i++) barrel(w.ctx, inn, 6.5 - Math.abs(i - 1) * 0.3, 0.5, CZ - 1.6 + i * 1.05, { r: 0.42 }); k.box(inn, [0.9, 0.1, 2.6], M.timber, [-6.45, 0.92, CZ - 0.6]); for (const z of [-1.7, 0.5]) k.box(inn, [0.7, 0.88, 0.12], M.timberDark, [-6.45, 0.44, CZ + z]);
    for (let i = 0; i < 6; i++) { k.cyl(inn, [0.13, 0.13, 0.36, 16], M.pane, [-6.45 + (i % 2) * 0.32 - 0.16, 1.15, CZ - 1.6 + i * 0.38], null, false); k.cyl(inn, [0.14, 0.14, 0.05, 16], M.timber, [-6.45 + (i % 2) * 0.32 - 0.16, 1.35, CZ - 1.6 + i * 0.38], null, false); }
    basket(k, inn, M, [-6.2, 0, CZ + 2.0], 0.6, 0.75, 41); h.colliders.push({ lx: 6.35, lz: CZ - 0.55, hw: 0.6, hd: 1.6 }, { lx: -6.4, lz: CZ + 0.4, hw: 0.6, hd: 2.3 }); lamps(k, g, 10, 8);
  },

  *'log-hall'(w, site, k, h) {
    const { M, g } = h, X = 9.5, RG = 9.1, E = 4.75, Z0 = CZ - 9.4, Z1 = CZ + 9.0, roofY = x => lerp(RG, E, Math.abs(x) / X);
    for (const s of [-1, 1]) {
      const rr = s > 0 ? 2.75 : 2.6; k.add(g, sinew([[s * X + 0.2 * s, 1.9, CZ + 11.2], [s * X, 1.95, CZ + 4.5], [s * (X + 0.1), 2.0, CZ - 4], [s * X, 2.0, CZ - 11]], [rr * 0.92, rr, rr, rr * 1.06], { seed: 200 + s, seg: 22, steps: 20, blade: 0, torn: 1.4, knots: 0.07 }), s > 0 ? M.barkV : M.barkDarkV, O);
      k.add(g, quilt((u, v) => { const a = lerp(0.35, -1.75, u) * -s * (s > 0 ? 1 : 1), z = s > 0 ? lerp(CZ + 10.6, CZ - 10.6, v) : lerp(CZ - 10.6, CZ + 10.6, v); return [s * X + Math.sin(a) * rr * 1.01, 1.97 + Math.cos(a) * rr * 1.01, z]; }, 12, 26, { thick: 0.32, lump: 1.2, seed: 210 + s, sink: 0.22, cover: (u, v) => 1.15 - Math.max(0, u - 0.45) * 1.7 - 0.4 * smooth(0.12, 0, u) + 0.6 * (noise3(v * 9, u * 2, s, 5) - 0.5) }), M.turf, O);
      wall(h, [s * X, CZ - 10.8], [s * X, CZ + 11.2], 2.75); yield;
      for (let i = 0; i < 9; i++) { const z = lerp(Z0 + 0.35, Z1 - 0.2, i / 8); log(k, g, [s * (X + 0.4), roofY(X + 0.4) - 0.05, z], [-s * 0.12, RG + 0.02, z], 0.16, i % 2 ? M.barkV : M.barkDarkV, 220 + i * 2 + s, 9, 4); }
      for (let i = 0; i < 4; i++) k.add(g, turf((u, v) => { const z = s > 0 ? lerp(Z1 + 0.9, Z0 - 0.8, (i + u) / 4) : lerp(Z0 - 0.8, Z1 + 0.9, (i + u) / 4), x = lerp(X + 1.5, 0, v); return [s * x, roofY(x) + 0.42 + 0.12 * Math.sin(z * 0.9 + x), z]; }, 10, 16, 0.3, { rows: 8, blocks: 3, seed: 240 + i + s * 5, shag: 0.2 }), M.turf, O);
      yield;
    }
    log(k, g, [0, RG - 0.12, Z0 - 0.4], [0, RG - 0.12, Z1 + 0.5], 0.2, M.barkDarkV, 260, 10, 8); k.add(g, quilt((u, v) => [lerp(-0.75, 0.75, u), RG + 0.52 - Math.abs(u - 0.5) * 0.7, lerp(Z1 + 1.0, Z0 - 0.9, v)], 6, 30, { thick: 0.26, lump: 0.8, seed: 261, sink: 0.1 }), M.turf, O);
    // Tie beams from trunk to trunk, a post up from each to the ridge.
    for (const z of [CZ - 6.4, CZ + 6.4]) { log(k, g, [-X + 1.4, 4.95, z], [X - 1.4, 4.95, z], 0.2, M.barkV, 270 + z, 10, 6); log(k, g, [0, 5.0, z], [0, RG - 0.3, z], 0.15, M.barkDarkV, 280 + z, 9, 3); for (const s of [-1, 1]) log(k, g, [s * 0.1, 5.4, z], [s * 3.4, roofY(3.4) - 0.2, z], 0.1, M.barkDarkV, 284 + z + s, 8, 2); }
    // The ends are closed with split boards, one lapped on the next.
    for (const [z, front] of [[Z0, false], [Z1, true]]) {
      for (let i = 0; i < 28; i++) { const x = lerp(-7.75, 7.75, (i + 0.5) / 28), y0 = front && Math.abs(x) < 2.2 ? 4.5 : -0.35, y1 = roofY(x) - 0.05 - 0.1 * jag(i); board(k, g, [0.62, y1 - y0, 0.09], jag(i, 4) < 0.45 ? M.timber : M.timberDark, [x, (y0 + y1) / 2, z + (i % 2) * 0.07], 300 + i + front * 40, null, 0.4); if (i % 10 === 9) yield; }
      if (front) for (const s of [-1, 1]) wall(h, [s * 2.55, z], [s * 7.2, z], 0.4); else wall(h, [-7.2, z], [7.2, z], 0.45);
    }
    for (const s of [-1, 1]) k.box(g, [0.34, 4.7, 0.46], M.timberDark, [s * 2.14, 2.0, Z1]); k.box(g, [4.9, 0.34, 0.5], M.timberDark, [0, 4.48, Z1]);
    yield;
    // Tallow: the kettle it is melted in, the frame the wicks are dipped from, and the done candles by the hundred overhead.
    const inn = inside(h);
    k.cyl(inn, [1.15, 1.25, 0.6, 26], M.brickwork, [0, 0.26, CZ - 6.0]); k.cyl(inn, [0.9, 0.9, 0.08, 22], M.ember, [0, 0.55, CZ - 6.0], null, false); k.cyl(inn, [0.92, 0.66, 0.8, 28], M.darkSteel, [0, 1.3, CZ - 6.0]); k.cyl(inn, [0.85, 0.85, 0.03, 26], M.case, [0, 1.62, CZ - 6.0], null, false); h.colliders.push({ lx: 0, lz: CZ - 6.0, r: 1.5 });
    for (const s of [-1, 1]) for (let r = 0; r < 4; r++) { const z = CZ - 3.6 + r * 2.0, x0 = s * 3.1, x1 = s * 6.1, y = 5.55; k.strut(inn, [x0, y, z], [x1, y, z], 0.03, M.timber, 6); for (let i = 0; i < 11; i++) { const x = lerp(x0, x1, (i + 0.5) / 11), L = 0.42 + jag(i + r) * 0.05; k.add(inn, stick([x, y - 0.14 - L, z], [x, y - 0.12, z], 0.03, 6), M.case, O, null, false); k.add(inn, stick([x, y - 0.14, z], [x, y, z], 0.005, 3), M.sack, O, null, false); } for (const x of [x0, x1]) k.add(inn, ropeGeometry([x, y, z], [x, roofY(x) - 0.1, z], 0.012, 0), M.sack, O); if (r === 1) yield; }
    k.box(inn, [0.9, 0.1, 3.6], M.timber, [5.9, 0.9, CZ - 0.6]); for (const z of [-2.1, 0.9]) k.box(inn, [0.7, 0.86, 0.14], M.timberDark, [5.9, 0.42, CZ + z]); for (let i = 0; i < 12; i++) k.box(inn, [0.24, 0.16, 0.34], M.case, [5.7 + (i % 2) * 0.34, 1.04 + (i > 7) * 0.17, CZ - 2.0 + ((i % 8) >> 1) * 0.5], [0, (jag(i) - 0.5) * 0.12, 0]);
    for (const [x, z, s] of [[-5.7, 1.9, 1.1], [-5.8, 0.6, 1.05]]) bale(k, inn, M, [x, 0, CZ + z], s, 90 + z); barrel(w.ctx, inn, -5.8, 0.5, CZ - 0.9, { r: 0.42 }); barrel(w.ctx, inn, -5.6, 0.5, CZ - 2.0, { r: 0.42 });
    h.colliders.push({ lx: 5.9, lz: CZ - 0.6, hw: 0.6, hd: 1.9 }, { lx: -5.75, lz: CZ, hw: 0.7, hd: 2.6 }); lamps(k, g, 16, 11);
  },

  *'spawn-house'(w, site, k, h) {
    const { M, g } = h, n = 8, R = 9.7, half = Math.PI / n, ap = R * Math.cos(half), corner = i => (i + 0.5) / n * TAU, HW = 5.15, HR = 8.5, rt = 2.1, side = (i, o, r, y) => { const a = i / n * TAU; return [Math.sin(a) * r + Math.cos(a) * o, y, CZ + Math.cos(a) * r - Math.sin(a) * o]; }, L = R * Math.sin(half);
    for (let i = 0; i < n; i++) {
      // The plinth, broken at the door.
      for (const [a, b] of i ? [[-L, L]] : [[-L, -2.2], [2.2, L]]) k.add(g, turf((u, v) => side(i, lerp(a, b, u) * (1 + 0.05 * (1 - v)), ap + 0.38 + 0.28 * (1 - v), lerp(-0.4, 1.28, v)), Math.max(4, Math.round((b - a) * 1.7)), 8, 0.78, { rows: 4, blocks: Math.max(1, Math.round((b - a) / 1.1)), seed: 5 + i }), M.turf, O);
      if (i % 2) yield;
    }
    h.colliders.push(...ring(28, ap + 0.35, 2, () => {}, 0.05));
    const bar = (a, b, r, mat = M.timberDark) => k.add(g, stick(a, b, r * 1.15, r > 0.06 ? 6 : 4), mat, O), panes = [];
    for (let i = 0; i < n; i++) {
      const c = corner(i); log(k, g, P(c, R - 0.05, -0.3), P(c, R - 0.05, HW + 0.1), 0.17, M.barkV, 0xd00 + i, 9, 3); log(k, g, P(c, R, HW), P(c, rt - 0.1, HR), 0.13, M.barkDarkV, 0xd10 + i, 8, 3);
      bar(side(i, -L, ap, HW), side(i, L, ap, HW), 0.12); if (i) bar(side(i, -L, ap, 1.32), side(i, L, ap, 1.32), 0.09); else for (const s of [-1, 1]) bar(side(0, s * 2.3, ap, 1.32), side(0, s * L, ap, 1.32), 0.09); bar(P(c - TAU / n, rt, HR), P(c, rt, HR), 0.1);
      for (let q = 1; q < 6; q++) { const o = lerp(-L, L, q / 6); if (i || Math.abs(o) > 2.4) bar(side(i, o, ap, 1.3), side(i, o, ap, HW), 0.035); const o1 = o * rt / R; bar(side(i, o, ap, HW + 0.03), side(i, o1, rt * Math.cos(half), HR), 0.035); }
      for (const y of [2.6, 3.9]) if (i) bar(side(i, -L, ap, y), side(i, L, ap, y), 0.03); else for (const s of [-1, 1]) bar(side(i, s * 2.3, ap, y), side(i, s * L, ap, y), 0.03);
      for (const t of [0.33, 0.66]) bar(P(c - TAU / n, lerp(R, rt, t), lerp(HW, HR, t) + 0.02), P(c, lerp(R, rt, t), lerp(HW, HR, t) + 0.02), 0.03);
      yield;
      // Glass, pane by pane, no two at quite one angle; some are gone and boarded.
      for (let q = 0; q < 6; q++) for (let r = 0; r < 3; r++) {
        const o = lerp(-L, L, (q + 0.5) / 6), y0 = [1.36, 2.62, 3.92][r], y1 = [2.58, 3.88, HW - 0.1][r]; if (!i && Math.abs(o) < 2.5) continue;
        const s = i * 18 + q * 3 + r, lost = jag(s, 7) < 0.05, a = i / n * TAU; if (lost) { board(k, g, [L / 3 - 0.04, y1 - y0, 0.04], M.timber, side(i, o, ap, (y0 + y1) / 2), s, null, 0).rotation.set(0, a, 0); continue; } const p = new THREE.PlaneGeometry(L / 3 - 0.05, y1 - y0); p.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((jag(s) - 0.5) * 0.03, a + (jag(s, 2) - 0.5) * 0.03, 0, 'YXZ')).setPosition(...side(i, o, ap, (y0 + y1) / 2))); panes.push(p);
      }
      { const p = new THREE.PlaneGeometry(1, 1), at = p.attributes.position; for (let j = 0; j < 4; j++) { const u = at.getX(j) + 0.5, v = at.getY(j) + 0.5; at.setXYZ(j, ...side(i, lerp(-L, L, u) * lerp(1, rt / R, v), lerp(ap, rt * Math.cos(half), v), lerp(HW, HR, v) + 0.06)); } p.computeVertexNormals(); panes.push(p); }
      yield;
    }
    { const m = k.add(g, mergeGeometries(panes), M.glass, O, null, false); m.name = 'panes'; for (const p of panes) p.dispose(); }
    yield;
    // The lantern on top: louvred to let the damp out, roofed in turf.
    for (let i = 0; i < n; i++) { const c = corner(i); k.strut(g, P(c, rt, HR - 0.05), P(c, rt - 0.05, HR + 1.0), 0.07, M.timberDark, 6); for (let q = 0; q < 3; q++) board(k, g, [1.5, 0.05, 0.3], M.timber, side(i, 0, rt * Math.cos(half), HR + 0.2 + q * 0.28), i * 3 + q, null, 0).rotation.set(0.7, i / n * TAU, 0, 'YXZ'); }
    k.add(g, turf((u, v) => P(u * TAU, lerp(2.75, 0.04, v), HR + 0.95 + 1.0 * v ** 0.85), 20, 5, 0.24, { rows: 1, blocks: 1, seed: 3 }), M.turf, O);
    for (const s of [-1, 1]) k.box(g, [0.32, 4.9, 0.42], M.timberDark, [s * 2.14, 2.1, CZ + ap]); k.box(g, [4.9, 0.32, 0.46], M.timberDark, [0, 4.5, CZ + ap]);
    yield;
    // Sown logs down both sides; trays of spawn at the back, each further on than the last; the still-warm tun they were steamed in.
    const inn = inside(h);
    sown(k, inn, M, [-5.9, 0, CZ + 0.4], Math.PI / 2, 10, 3); yield; sown(k, inn, M, [5.9, 0, CZ + 0.4], Math.PI / 2, 10, 11); yield;
    const zb = CZ - 6.2; for (const y of [0.5, 1.25, 2.0]) { board(k, inn, [5.4, 0.06, 0.95], M.timber, [0, y, zb], y * 10); for (let i = 0; i < 4; i++) { const x = -2.0 + i * 1.33, list = []; k.box(inn, [1.1, 0.16, 0.78], M.timberDark, [x, y + 0.11, zb]); k.add(inn, quilt((u, v) => [x + lerp(-0.52, 0.52, u), y + 0.18, zb + lerp(0.36, -0.36, v)], 8, 6, { thick: 0.05, lump: 0.2, seed: i + y * 9, sink: 0.01, tone: 0.8 }), M.turf, O); for (let c = 0; c < 4 + i * 2; c++) list.push({ x: x + (jag(c + i, 3) - 0.5) * 0.9, y: y + 0.24, z: zb + (jag(c + i, 5) - 0.5) * 0.6, s: 0.03 + i * 0.017 + jag(c, 7) * 0.02, nx: 0, nz: 0, stalk: 0.05 + i * 0.03 }); k.add(inn, caps(list, i + y, 6), M.bracket, O); } }
    yield;
    for (const x of [-2.7, 2.7]) k.box(inn, [0.1, 2.6, 0.9], M.timberDark, [x, 1.25, zb]);
    h.colliders.push({ lx: -5.9, lz: CZ + 0.4, hw: 0.95, hd: 2.2 }, { lx: 5.9, lz: CZ + 0.4, hw: 0.95, hd: 2.2 }, { lx: 0, lz: zb, hw: 2.9, hd: 0.6 }); lamps(k, g, 14, 10);
  },

  *'weaver-lodge'(w, site, k, h) {
    const { M, g } = h, H = 14.6, R = 10.1, r = y => Math.max(0.35, R * (1 - y / H)) + 0.32 * Math.sin(Math.min(1, Math.max(0, y) / H) * Math.PI), D = 0.255, n = 16;
    const slot = i => D + (TAU - 2 * D) * i / (n - 1);
    for (let i = 0; i < n; i++) { const a = slot(i), t = (jag(i) - 0.5) * 0.4, up = H + 1.6 + jag(i, 3) * 2.4; k.add(g, sinew([P(a, R + 0.1, -0.5), P(a, r(4.5) - 0.12, 4.5), P(a, r(9.5) - 0.12, 9.5), P(a + t, 0.55, H - 0.4 + jag(i, 2) * 0.5), P(a + Math.PI + t, 1.1 + jag(i, 5) * 0.6, up)], [0.2, 0.18, 0.15, 0.12, 0.05], { seed: 0xe00 + i, seg: 7, steps: 12, blade: 0, knots: 0.1 }), i % 2 ? M.barkV : M.barkDarkV, O); if (i % 6 === 5) yield; }
    // Turf to the waist, then mats in courses, each over the one below, tied down with rope.
    for (let i = 0; i < 9; i++) { const a0 = lerp(D, TAU - D, i / 9), a1 = lerp(D, TAU - D, (i + 1) / 9); k.add(g, turf((u, v) => { const y = lerp(-0.4, 1.7, v); return P(lerp(a0, a1, u), r(Math.max(0, y)) + 0.95 - 0.35 * v, y); }, 12, 8, 0.7, { rows: 5, blocks: 4, seed: 20 + i }), M.turf, O); if (i % 3 === 2) yield; }
    const ys = [1.35, 3.3, 5.1, 6.9, 8.7, 10.4, 11.9, 13.0];
    for (let c = 0; c < 7; c++) {
      const m = c < 2 ? 11 : 10 - c, open = c < 2 ? D : 0;
      for (let i = 0; i < m; i++) { const a0 = lerp(open, TAU - open, i / m), a1 = lerp(open, TAU - open, (i + 1) / m), odd = i % 2, s = c * 20 + i; k.add(g, sheet((u, v) => { const y = lerp(ys[c] - (v ? 0 : 0.12 + 0.1 * noise3(u * 4, s, 0, 3)), ys[c + 1] + 0.3, v), a = lerp(a0 - 0.03, a1 + 0.03, u); return P(a, r(y) + 0.1 + 0.05 * odd + 0.14 * (1 - v) - 0.13 * Math.sin(u * Math.PI) * (c < 5 ? 1 : 0.4) + 0.05 * noise3(u * 3, v * 3, s, 8), y); }, 4, 2, 0.05, { seed: s }), jag(s, 3) < 0.6 ? M.sack : M.barkDark, O); }
      if (c % 2) yield;
    }
    for (let i = 0; i < 8; i++) { const a = 0.45 + (TAU - 0.9) * i / 7, pts = [], lean = i % 2 ? 0.5 : -0.5; for (let q = 0; q <= 8; q++) { const y = lerp(1.6, 12.9, q / 8); pts.push(P(a + lean * q / 8, r(y) + 0.36, y)); } k.add(g, sinew(pts, pts.map(() => 0.035), { seed: i, seg: 3, steps: 12, blade: 0 }), M.sack, O); }
    // Moss down its shaded side, and a hood over the way in.
    k.add(g, quilt((u, v) => { const y = lerp(1.6, 9.5, v); return P(lerp(1.7, 4.4, u), r(y) + 0.2, y); }, 22, 16, { thick: 0.24, lump: 1.1, seed: 15, sink: 0.35, cover: (u, v) => 1.05 - v * 0.75 - Math.abs(u - 0.5) * 0.5 + 1.1 * (noise3(u * 7, v * 5, 2, 17) - 0.5) - 1.2 * smooth(0.36, 0.5, Math.abs(u - 0.5)) - smooth(0.8, 1, v) }), M.turf, O);
    for (const s of [-1, 1]) { k.box(g, [0.36, 5.0, 0.46], M.timberDark, [s * 2.16, 2.1, CZ + 9.0]); log(k, g, [s * 2.5, -0.4, CZ + 10.9], [s * 2.35, 4.75, CZ + 10.7], 0.17, M.barkV, 0xe50 + s, 9, 4); wall(h, [s * 2.7, CZ + 8.9], [s * 2.7, CZ + 10.9], 0.35); k.add(g, sheet((u, v) => [s * (2.45 + 0.06 * Math.sin(u * 9)), lerp(-0.3, 4.6, v), lerp(CZ + (s > 0 ? 10.8 : 8.7), CZ + (s > 0 ? 8.7 : 10.8), u)], 5, 2, 0.05, { seed: 8 + s }), M.sack, O); }
    k.box(g, [5.0, 0.34, 0.5], M.timberDark, [0, 4.72, CZ + 9.0]); log(k, g, [-2.9, 4.85, CZ + 10.7], [2.9, 4.85, CZ + 10.7], 0.16, M.barkDarkV, 0xe55, 9, 4);
    k.add(g, turf((u, v) => { const x = lerp(-3.2, 3.2, u); return [x, 5.2 + 0.4 * v - 0.28 * (x / 3.2) ** 2, lerp(CZ + 11.4, CZ + 7.4, v)]; }, 14, 9, 0.26, { rows: 4, blocks: 5, seed: 66 }), M.turf, O);
    h.colliders.push(...ring(28, R - 0.35, 2, () => {}, 0.2)); yield;
    // The loom, taller than whoever works it: warp from beam to beam, weighted with stones, and the cloth coming down from the top.
    const inn = inside(h);
    const zl = CZ - 5.5; for (const s of [-1, 1]) { log(k, inn, [s * 2.45, -0.3, zl + 0.3], [s * 2.25, 4.5, zl - 0.5], 0.13, M.barkV, 0xe60 + s, 9, 4); k.box(inn, [0.16, 0.14, 0.9], M.timberDark, [s * 2.36, 1.5, zl - 0.2]); }
    log(k, inn, [-2.75, 4.35, zl - 0.35], [2.75, 4.35, zl - 0.35], 0.11, M.timber, 0xe66, 10, 5); log(k, inn, [-2.6, 1.75, zl + 0.12], [2.6, 1.75, zl + 0.12], 0.06, M.timber, 0xe67, 8, 4);
    for (let i = 0; i < 44; i++) { const x = lerp(-2.0, 2.0, i / 43), f = i % 2; k.add(inn, stick([x, 4.35, zl - 0.24], [x, 0.62, zl + (f ? 0.2 : -0.02)], 0.01, 4), M.sack, O); if (i % 4 === 0) k.cyl(inn, [0.07, 0.1, 0.2, 12], M.barkDark, [x + 0.05, 0.5, zl + (f ? 0.2 : 0.05)]); }
    k.add(inn, sheet((u, v) => [lerp(-2.05, 2.05, u), lerp(2.7, 4.36, v), zl - 0.2 + 0.09 * (1 - v)], 10, 5, 0.035, { seed: 4 }), M.sack, O); for (let i = 0; i < 5; i++) k.box(inn, [4.1, 0.09, 0.012], [M.copper, M.barkDark, M.moss, M.barkDark, M.copper][i], [0, 2.95 + i * 0.27, zl - 0.09 - i * 0.015], null, false);
    h.colliders.push({ lx: 0, lz: zl, hw: 2.8, hd: 0.7 }); yield;
    // Skeins hung in a ring to dry; a wheel to spin on; baskets of what is to be spun.
    for (let i = 0; i < 14; i++) { const a = 0.75 + (TAU - 1.5) * i / 13, y = 5.1, d = 5.3, c = P(a, d, y); k.add(inn, sheet((u, v) => { const s = 0.17 * Math.sin(v * Math.PI) ** 0.4 * (0.75 + 0.25 * v); return [c[0] + Math.cos(a) * (u - 0.5) * 2 * s, y - 1.15 * (1 - v), c[2] - Math.sin(a) * (u - 0.5) * 2 * s]; }, 2, 6, 0.09, { seed: i }), [M.sack, M.moss, M.copper, M.sack, M.barkDark][i % 5], O); }
    yield;
    { const p = []; for (let i = 0; i <= 20; i++) p.push(P(i / 20 * TAU, 5.3, 5.14)); k.add(inn, sinew(p, p.map(() => 0.05), { seed: 3, seg: 6, steps: 40, blade: 0 }), M.barkV, O); for (let i = 0; i < 6; i++) k.add(inn, ropeGeometry(P(i / 6 * TAU + 0.3, 5.3, 5.2), P(i / 6 * TAU + 0.3, 1.0, 12.6), 0.014, 0.1), M.sack, O); }
    yield;
    const q = new THREE.Group(); q.position.set(6.0, 1.02, CZ - 0.6); q.rotation.set(0, 0.15, Math.PI / 2); inn.add(q); k.add(q, hoop(0.72, 0.09, 0.05, { seed: 5, seg: 30 }), M.timber, O); k.cyl(q, [0.09, 0.09, 0.2, 14], M.timberDark, O); for (let i = 0; i < 10; i++) k.strut(q, O, [Math.sin(i * 0.628) * 0.7, 0, Math.cos(i * 0.628) * 0.7], 0.018, M.timber, 6);
    k.box(inn, [0.34, 0.09, 2.1], M.timber, [6.0, 0.52, CZ + 0.2]); for (const z of [-0.75, 1.15]) for (const s of [-1, 1]) k.strut(inn, [6.0 + s * 0.1, 0.5, CZ + z], [6.0 + s * 0.26, 0, CZ + z], 0.035, M.timberDark, 6); for (const s of [-1, 1]) k.box(inn, [0.05, 0.62, 0.07], M.timberDark, [6.0 + s * 0.14, 0.82, CZ - 0.6]); k.cyl(inn, [0.05, 0.12, 0.34, 12], M.sack, [6.0, 0.78, CZ + 0.95]);
    yield;
    basket(k, inn, M, [-6.0, 0, CZ + 1.7], 0.62, 0.8, 61); basket(k, inn, M, [-6.2, 0, CZ + 0.2], 0.55, 0.66, 67); bale(k, inn, M, [-6.0, 0, CZ - 1.4], 1.15, 71); basket(k, inn, M, [6.1, 0, CZ + 2.5], 0.5, 0.6, 73);
    h.colliders.push({ lx: 6.0, lz: CZ + 0.6, hw: 0.65, hd: 2.3 }, { lx: -6.05, lz: CZ + 0.15, hw: 0.75, hd: 2.2 }); lamps(k, g, 15, 11); k.lamp(g, 0, 7.4, CZ - 2.2, { intensity: 10, distance: 13 });
    yield;
    // Two ropes laid round each other the same way, with a rung from one to the other at every hand's breadth. It turns.
    const spin = new THREE.Group(); spin.name = 'twin-rope'; spin.userData.mover = true; spin.position.set(0, 5.6, CZ + 0.6); g.add(spin); const e = new THREE.Group(); spin.add(e);
    const tall = 6.4, turns = 2, a2 = 2.3, pt = (t, o) => [Math.sin(t * turns * TAU + o) * 0.62, t * tall, Math.cos(t * turns * TAU + o) * 0.62];
    for (const [o, m] of [[0, M.sack], [a2, M.sack]]) { const pts = []; for (let i = 0; i <= 26; i++) pts.push(pt(i / 26, o)); k.add(e, sinew(pts, pts.map(() => 0.075), { seed: 90 + o, seg: 6, steps: 44, blade: 0, knots: 0.05 }), m, O); }
    yield;
    for (let i = 0; i < 20; i++) { const t = (i + 0.5) / 20, a = pt(t, 0), b = pt(t, a2), c = a.map((x, j) => lerp(x, b[j], [0.42, 0.58][i % 2])); k.add(e, stick(a, c, 0.034, 6), [M.copper, M.timber, M.sack, M.timberDark][(i * 7) % 4], O); k.add(e, stick(c, b, 0.034, 6), [M.timber, M.copper, M.timberDark, M.sack][(i * 7) % 4], O); }
    k.add(e, ropeGeometry([0, tall, 0], [0, tall + 1.3, 0], 0.02, 0), M.sack, O); mergeStatic(e); h.spin = e;
  }
};
function* room(w, site) {
  if (LATER_ROOMS[site.structure]) return yield* LATER_ROOMS[site.structure](w, site);
  const h = start(w, site.id, site.structure);
  yield* BUILD[site.structure](w, site, h.k, h);
  yield;
  return { ...finish(h), spin: h.spin };
}

/* ------------------------------------------------------------------ what lies about */

/** How much clear ground lies round (u, v): the least distance to a track, a walk, a room, a trunk, a pool, the shore, a tree or anything placed. */
/** How far a room reaches from its middle, where it is more than its floor. */
const REACH = { 'log-hall': 18.4, 'shelf-house': 14.6, 'root-lean': 14.4 };
function roomAt(u, v, taken) {
  let c = Math.min(rimAt(u, v) - Math.hypot(u, v) - 5, poolAway(u, v) - 1.8, trunkAway(u, v, 99) - 2.9);
  const t = trackAt(R0.x + u, R0.z + v); if (t) c = Math.min(c, t.d - TRACK_CLEAR - 0.6);
  for (const s of STATIONS) { c = Math.min(c, Math.hypot(u - s.at[0], v - s.at[1]) - (REACH[s.structure] || 12.4)); const q = [...s.walk, [s.at[0] + s.face[0] * 11, s.at[1] + s.face[1] * 11]]; for (let i = 0; i < q.length - 1; i++) c = Math.min(c, segD(u, v, q[i], q[i + 1]) - 1.9); }
  for (const p of TREES) if (p.r) c = Math.min(c, Math.hypot(u - p.u, v - p.v) - p.r - 1);
  for (const p of taken) c = Math.min(c, Math.hypot(u - p.u, v - p.v) - p.r - 1);
  return c;
}
/** Where everything on the ground stands, the same every time: [{ kind, u, v, r, turn, seed }]. */
function* layYard() {
  const r = rng(0x6d1e), out = [];
  for (const [kind, size, n] of [['stump', 2.6, 5], ['sown', 2.3, 5], ['dryer', 1.9, 4], ['bales', 1.6, 3], ['peat', 1.5, 4], ['baskets', 1.1, 2]]) {
    let got = 0;
    for (let tries = 0; tries < 900 && got < n; tries++) {
      if (tries % 60 === 59) yield;
      const a = r() * TAU, d = Math.sqrt(r()) * 56, u = Math.cos(a) * d, v = Math.sin(a) * d;
      if (roomAt(u, v, out) < size || out.some(p => p.kind === kind && Math.hypot(p.u - u, p.v - v) < 14)) continue;
      out.push({ kind, u, v, r: size, turn: r() * TAU, seed: Math.floor(r() * 9999) }); got++;
    }
  }
  return out;
}
/** Lamp posts: one by each outer door, and along the tracks. [u, v, yaw] */
export function lampSpots() {
  const out = [];
  for (const s of STATIONS) { if (s.structure === 'weaver-lodge') continue; const [x, z] = hostToWorld(REGION_HOSTS[s.id], -4.7, 13.2); out.push([x - R0.x, z - R0.z, Math.atan2(s.face[0], s.face[1])]); }
  for (const [u, v, side] of [[-50, -1, -1], [-25, 3, -1], [-12, 13, 1], [6, 21.5, 1], [25, 14, -1], [28.4, -3, -1], [16, -16, 1], [-5, -25, -1], [-15.5, -44, 1]]) {
    const t = trackAt(R0.x + u, R0.z + v), off = 4.62 * side, p = t.track.line.reduce((b, q) => (Math.abs(q.s - t.s) < Math.abs(b.s - t.s) ? q : b)), x = p.x - p.tz * off, z = p.z + p.tx * off;
    out.push([x - R0.x, z - R0.z, Math.atan2(-(p.z - z), p.x - x)]);
  }
  return out;
}

function* buildYard(shop, k) {
  const M = shop.M, solids = [], nodes = [];
  for (const p of yield* layYard()) {
    const g = new THREE.Group(); g.name = `yard-${p.kind}-${nodes.length}`; g.position.set(p.u, land(p.u, p.v), p.v); g.rotation.y = p.turn;
    const r = rng(p.seed), at = (x, z, radius) => solids.push({ x: p.u + Math.cos(p.turn) * x + Math.sin(p.turn) * z, z: p.v - Math.sin(p.turn) * x + Math.cos(p.turn) * z, radius });
    if (p.kind === 'stump') {
      // What the storm left standing: snapped off, hollow, green on top, shelved on one side.
      const H = 1.6 + r() * 2.6, R = 0.8 + r() * 0.45, lean = (r() - 0.5) * 0.5;
      k.add(g, sinew([[lean, H, 0], [lean * 0.5, H * 0.5, 0], [0, 0.5, 0], [0, -0.4, 0]], [R * 0.86, R * 0.92, R * 1.12, R * 1.6], { seed: p.seed, seg: 16, steps: 7, blade: 0, torn: 0.9, soil: [-0.2, 1] }), M.barkV, O);
      for (let i = 0; i < 6; i++) { const a = i * 1.05 + r() * 0.7, bow = (r() - 0.5) * 0.9, q = d => [Math.sin(a + bow * d / R / 3) * d, 0, Math.cos(a + bow * d / R / 3) * d], e = d => { const [x, , z] = q(d), c = Math.cos(p.turn), s = Math.sin(p.turn); return land(p.u + c * x + s * z, p.v - s * x + c * z) - land(p.u, p.v); }; k.add(g, sinew([0.8, 1.25, 1.8, 2.5].map((d, n) => { const w = q(R * d); w[1] = [0.62, e(R * 1.25) + 0.14, e(R * 1.8) + 0.02, e(R * 2.5) - 0.22][n]; return w; }), [R * 0.34, R * 0.25, R * 0.17, 0.05], { seed: p.seed + i, seg: 6, steps: 6, blade: 0, knots: 0.16 }), M.rootV, O); }
      k.add(g, quilt((u, v) => { const a = -u * TAU, y = lerp(H - 0.9, -0.25, v), w = R * lerp(0.93, 1.5, v ** 3) * 1.02; return [lean * y / H + Math.sin(a) * w, y, Math.cos(a) * w]; }, 16, 6, { thick: 0.2, lump: 0.7, seed: p.seed, sink: 0.22, cover: (u, v) => (0.3 + v * 0.75 + 1.1 * (noise3(Math.sin(u * TAU) * 1.7, v * 2, Math.cos(u * TAU) * 1.7, p.seed) - 0.5)) * smooth(0, 0.35, v) }), M.turf, O);
      const a = r() * TAU; for (let i = 0; i < 4; i++) { const y = 0.6 + i * (H - 0.9) / 4, b = a + (r() - 0.5) * 1.1, w = 0.42 - i * 0.05 + r() * 0.12; k.add(g, bracket(w, w * 0.8, w * 0.38, { seed: p.seed + i, na: 12, nr: 5 }), M.bracket, [lean * y / H + Math.sin(b) * R * 0.88, y, Math.cos(b) * R * 0.88], [0, b, 0]); }
      at(0, 0, R * 1.45);
    } else if (p.kind === 'sown') { sown(k, g, M, O, 0, 8, p.seed % 60); for (const x of [-1, 0, 1]) at(x, 0, 0.95); }
    else if (p.kind === 'dryer') { dryer(k, g, M, O, 0, p.seed % 40, 2.8); for (const x of [-1.1, -0.35, 0.35, 1.1]) at(x, 0, 0.72); }
    else if (p.kind === 'bales') { for (const [x, y, z, s] of [[-0.6, -0.04, 0, 1.15], [0.62, -0.04, 0.1, 1.1], [0, 0.74, 0.02, 1.1]]) bale(k, g, M, [x, y, z], s, p.seed % 50 + x * 3); at(-0.5, 0, 0.75); at(0.5, 0, 0.75); }
    else if (p.kind === 'peat') { peat(k, g, M, [0, -0.06, 0], 6 + Math.floor(r() * 4), p.seed % 50); peat(k, g, M, [1.25, -0.06, 0.2], 4, p.seed % 30); k.box(g, [0.05, 1.5, 0.05], M.timber, [-0.85, 0.6, 0.2], [0.05, 0, -0.18]); k.box(g, [0.02, 0.42, 0.26], M.steel, [-0.98, -0.02, 0.24], [0.05, 0, -0.18]); at(0, 0, 0.9); at(1.25, 0.2, 0.75); }
    else { basket(k, g, M, [0, -0.04, 0], 0.55, 0.7, p.seed % 50); basket(k, g, M, [0.98, -0.04, 0.3], 0.42, 0.5, p.seed % 40); at(0.4, 0.1, 0.95); }
    if (p.kind !== 'stump') detail(g, zoneOf(p.u, p.v), 26);
    nodes.push(g); yield;
  }
  lampSpots().forEach(([u, v, yaw], i) => { const g = buildLampPost(shop.stock, 0); g.position.set(u, land(u, v) - 0.05, v); g.rotation.y = yaw; g.name = `region-lamp-${i}`; nodes.push(g); solids.push({ x: u, z: v, radius: 0.3 }); });
  yield;
  return { nodes, solids };
}

/* ------------------------------------------------------------------ all of it */

/**
 * Build the region in its own frame (origin at its middle, y the world's). Yields `{ node }` for each finished thing, to be merged and stood
 * up by `country.js`, and bare yields in between. Returns { hosts, solids, animate }.
 */
export function* buildMire(shop) {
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
  // The great trunk comes last and carries the hanging moss of them all.
  const hanks = [];
  for (const G of [...GIANTS.slice(1), GIANTS[0]]) {
    const t = yield* buildGiant(shop, k, M, G, hanks); solids.push(...t.solids);
    if (G === GIANTS[0] && shop.world.forest) { const moss = shop.world.forest.hanks(hanks, 'trunk-moss'); t.node.updateMatrix(); moss.applyMatrix4(t.node.matrix.clone().invert()); t.node.add(moss); }
    yield { node: t.node };
  }
  const yard = yield* buildYard(shop, k); solids.push(...yard.solids); yield { nodes: yard.nodes };
  for (const t of TREES) if (t.r) solids.push({ x: t.u, z: t.v, radius: t.r });
  return { hosts, solids, animate(dt) { if (spin) spin.rotation.y += dt * 0.12; } };
}
