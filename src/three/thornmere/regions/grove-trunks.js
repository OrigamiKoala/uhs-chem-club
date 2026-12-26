/**
 * thornmere/regions/grove-trunks.js — What is fitted to the living trunks of the Tapped Grove: iron hoops, the cut faces the resin runs
 * from, the cups that catch it, and the floors and ropes round the Elder.
 *
 * FITTED, NOT GUESSED. A giant's stem is fluted and leans (`trees.js` `growTree`), so nothing here assumes a round trunk. `Stem` reads the
 * very vertices the tree is drawn with, and answers where its surface is at any height and side. A hoop is the tight loop round that
 * outline, as an iron band pulled tight would lie, with blocks driven in where the bark falls away behind it.
 *
 * HOW A TREE IS TAPPED. A strip of bark is taken off, the pale wood is scored in V-shaped cuts one over another, and resin wells out of the
 * cuts, runs to the middle and down over a bent iron lip into a cup hung on a nail. Every week a new cut is made above the last, so the
 * upper cuts are fresh and wet and the lower wood has gone grey under a white crust.
 */

import * as THREE from 'three';
import { regionOf, landHeight } from '../map-plan.js';
import { noise3 } from '../../ember/kit.js';
import { rootOf, lookedAt, TREES, ELDER, WATCH } from './grove-plan.js';

const R0 = regionOf('s3-groups');
export const land = (u, v) => landHeight(R0.x + u, R0.z + v);
const TAU = Math.PI * 2;
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/** A geometry from plain lists; normals worked out. */
export function mesh(pos, uv, idx, col = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
/** A grid of (n + 1) by (m + 1) points, `at(i, j)` -> [x, y, z, u, v, shade or [r, g, b]]; `flip` turns its face over. */
export function sheet(n, m, at, flip = false) {
  const pos = [], uv = [], col = [], idx = [], W = n + 1;
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const [x, y, z, a, b, c = 1] = at(i, j); pos.push(x, y, z); uv.push(a, b); if (Array.isArray(c)) col.push(...c); else col.push(c, c, c); }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * W + i, q = flip ? [a, a + W, a + 1, a + 1, a + W, a + W + 1] : [a, a + 1, a + W, a + 1, a + W + 1, a + W]; idx.push(...q); }
  return mesh(pos, uv, idx, col);
}

/* ------------------------------------------------------------------ the stem */

const rowsOf = new Map();
/** A tree kind's stem, as drawn: its rows of points round, bottom to top, in the kind's own frame. */
function rowsFor(forest, kind) {
  // Where whole trees are only drawn the light way (a phone), that is the stem things are fitted to.
  const far = forest.full <= 0, key = `${kind}:${far}`;
  if (!rowsOf.has(key)) {
    const { position: p, uv } = forest.tree(kind, far).wood.attributes, rows = [];
    let W = 1; while (uv.getY(W) === uv.getY(0)) W++;
    for (let j = 0; (j + 1) * W <= p.count; j++) {
      if (j && uv.getY(j * W) <= uv.getY((j - 1) * W)) break;
      rows.push(Array.from({ length: W - 1 }, (_, i) => [p.getX(j * W + i), p.getY(j * W + i), p.getZ(j * W + i)]));
    }
    rowsOf.set(key, rows);
  }
  return rowsOf.get(key);
}

export class Stem {
  constructor(forest, t) {
    this.t = t; this.y0 = rootOf(t); this.ground = land(t.u, t.v);
    const c = Math.cos(t.turn), s = Math.sin(t.turn);
    this.rows = rowsFor(forest, t.kind).map(row => row.map(([x, y, z]) => [t.u + (x * c + z * s) * t.s, this.y0 + y * t.s * t.tall, t.v + (-x * s + z * c) * t.s]));
    this.cache = new Map();
  }
  /** Its outline at height `y`: points [u, v] round it, and their middle. */
  ring(y) {
    const key = Math.round(y * 500);
    if (this.cache.has(key)) return this.cache.get(key);
    const n = this.rows[0].length, pts = [];
    for (let i = 0; i < n; i++) {
      let j = 0; while (j < this.rows.length - 2 && this.rows[j + 1][i][1] < y) j++;
      const a = this.rows[j][i], b = this.rows[j + 1][i], k = Math.max(0, Math.min(1, (y - a[1]) / (b[1] - a[1] || 1)));
      pts.push([lerp(a[0], b[0], k), lerp(a[2], b[2], k)]);
    }
    const mid = pts.reduce((m, p) => [m[0] + p[0] / n, m[1] + p[1] / n], [0, 0]);
    const out = { pts, mid }; this.cache.set(key, out); return out;
  }
  /** The surface at height `y` on the side `a` (0 east, a quarter turn south), `off` metres out from the bark: [u, y, v]. */
  skin(a, y, off = 0) {
    const { pts, mid } = this.ring(y), dx = Math.cos(a), dz = Math.sin(a); let best = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length], ex = q[0] - p[0], ez = q[1] - p[1], den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) continue;
      const wx = p[0] - mid[0], wz = p[1] - mid[1], d = (wx * ez - wz * ex) / den, k = (wx * dz - wz * dx) / den;
      if (d > best && k >= -1e-6 && k <= 1 + 1e-6) best = d;
    }
    return [mid[0] + dx * (best + off), y, mid[1] + dz * (best + off)];
  }
  radius(a, y) { const { mid } = this.ring(y), p = this.skin(a, y); return Math.hypot(p[0] - mid[0], p[2] - mid[1]); }
  /** The outermost of its outline at `y`: how far a loop round it stands from its middle. */
  reach(y) { const { pts, mid } = this.ring(y); return Math.max(...pts.map(p => Math.hypot(p[0] - mid[0], p[1] - mid[1]))); }
  /** The tight loop round it at `y`: the corners a taut band would touch, in order. */
  hull(y) {
    const p = [...this.ring(y).pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = list => { const h = []; for (const q of list) { while (h.length > 1 && turn(h[h.length - 2], h[h.length - 1], q) <= 0) h.pop(); h.push(q); } h.pop(); return h; };
    return [...half(p), ...half(p.reverse())];
  }
}

/* ------------------------------------------------------------------ iron */

/** An iron band `h` high and `t` thick pulled round a stem at `y`, blocks let in behind it, drawn up by a bolt through two ears on side `a`. */
export function hoop(k, g, stem, y, a, { h = 0.17, t = 0.035, mat = k.M.rusted, blocks = true } = {}) {
  // The band stands as wide as the widest of its own height, so the bark never shows through it.
  const mid = stem.ring(y).mid, loop = stem.hull(y).map(([u, v]) => { const an = Math.atan2(v - mid[1], u - mid[0]); return [an, Math.max(Math.hypot(u - mid[0], v - mid[1]), stem.radius(an, y - h / 2), stem.radius(an, y + h / 2)) + 0.012]; }).sort((p, q) => p[0] - q[0]);
  const P = (i, off, yy) => { const [an, r] = loop[(i + loop.length) % loop.length]; return [mid[0] + Math.cos(an) * (r + off), yy, mid[1] + Math.sin(an) * (r + off)]; };
  // Riveted up from four lengths, as such a band is.
  const n = loop.length, parts = 4; let run = 0;
  for (let part = 0; part < parts; part++) { const i0 = Math.floor(part * n / parts), i1 = Math.floor((part + 1) * n / parts), pos = [], uv = [], idx = [];
  for (const [o0, y0, o1, y1] of [[t, y - h / 2, t, y + h / 2], [t, y + h / 2, 0, y + h / 2], [0, y - h / 2, t, y - h / 2]]) {
    run = 0; const b = pos.length / 3;
    for (let i = i0; i <= i1; i++) { const p = P(i, o0, y0), q = P(i, o1, y1); if (i > i0) { const l = P(i - 1, o0, y0); run += Math.hypot(p[0] - l[0], p[2] - l[2]); } pos.push(...p, ...q); uv.push(run, 0, run, Math.abs(o1 - o0) + Math.abs(y1 - y0)); }
    for (let i = 0; i < i1 - i0; i++) { const e = b + i * 2; idx.push(e, e + 1, e + 3, e, e + 3, e + 2); }
  }
  k.add(g, mesh(pos, uv, idx), mat, [0, 0, 0]); }
  if (blocks) {
    // A squared block of wood behind each long bridge of the band.
    for (let i = 0; i < n; i++) {
      const p = P(i, 0, y), q = P(i + 1, 0, y), L = Math.hypot(q[0] - p[0], q[2] - p[2]); if (L < 0.5) continue;
      const m = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2], an = Math.atan2(m[1] - mid[1], m[0] - mid[0]), r = Math.hypot(m[0] - mid[0], m[1] - mid[1]), gap = r - stem.radius(an, y); if (gap < 0.05) continue;
      k.board(g, [Math.min(0.3, L * 0.34), 0.42, gap + 0.1], k.M.timber, [mid[0] + Math.cos(an) * (r - gap / 2 - 0.05), y, mid[1] + Math.sin(an) * (r - gap / 2 - 0.05)], [0, Math.PI / 2 - Math.atan2(q[2] - p[2], q[0] - p[0]) + Math.PI / 2, 0], true, 0.3);
    }
  }
  // The ears and the bolt that draws it tight.
  const at = stem.ring(y).mid, side = i => { const [a0] = loop[i], [a1] = loop[(i + 1) % n]; const m = a0 + ((a1 - a0 + TAU * 2) % TAU) / 2; return Math.abs(Math.atan2(Math.sin(m - a), Math.cos(m - a))); };
  let e = 0; for (let i = 1; i < n; i++) if (side(i) < side(e)) e = i;
  const p = P(e, t, y), q = P(e + 1, t, y), c = [(p[0] + q[0]) / 2, y, (p[2] + q[2]) / 2], yaw = Math.atan2(-(q[2] - p[2]), q[0] - p[0]);
  const lug = new THREE.Group(); lug.position.set(...c); lug.rotation.y = yaw; g.add(lug);
  const out = Math.sign((c[0] - at[0]) * Math.sin(yaw) + (c[2] - at[1]) * Math.cos(yaw)) || 1;
  for (const s of [-1, 1]) { k.board(lug, [0.03, h * 0.94, 0.1], mat, [s * 0.075, 0, out * 0.05], null, false); k.rivets(lug, [[s * 0.15, h * 0.24, out * 0.004], [s * 0.15, -h * 0.24, out * 0.004]], () => [0, 0, out], 0.017, mat); }
  k.bar(lug, [-0.16, 0, out * 0.06], [0.16, 0, out * 0.06], 0.013, k.M.darkSteel, { seg: 6 });
  for (const s of [-1, 1]) k.disc(lug, [0.026, 0.026, 0.024, 6], k.M.darkSteel, [s * 0.115, 0, out * 0.06], [0, 0, Math.PI / 2]);
}

/* ------------------------------------------------------------------ the cut */

/** A narrow strip lying on the bark along `pts` ([side, height] pairs), `w` wide, `lift` off it. `thick` gives it a rounded back. */
function streak(stem, pts, w, lift, taper = 1) {
  const P = pts.map(([a, y]) => stem.skin(a, y, lift)), pos = [], uv = [], idx = []; let run = 0;
  P.forEach((p, i) => {
    const q = P[Math.min(P.length - 1, i + 1)], o = P[Math.max(0, i - 1)], d = new THREE.Vector3(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(), n = new THREE.Vector3(Math.cos(pts[i][0]), 0, Math.sin(pts[i][0])), s = new THREE.Vector3().crossVectors(d, n).normalize(), hw = w / 2 * lerp(1, taper, i / (P.length - 1));
    if (i) run += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1], p[2] - P[i - 1][2]);
    for (const [e, up] of [[-1, 0], [0, hw * 0.55], [1, 0]]) { pos.push(p[0] + s.x * hw * e + n.x * up, p[1] + s.y * hw * e, p[2] + s.z * hw * e + n.z * up); uv.push(e * hw, run); }
    if (i) { const b = i * 3; for (const e of [0, 1]) idx.push(b - 3 + e, b - 2 + e, b + 1 + e, b - 3 + e, b + 1 + e, b + e); }
  });
  return mesh(pos, uv, idx);
}

/**
 * One cut face on side `a`, from `y0` up `tall` metres and `w` wide, with its cuts, its running resin, its iron lip and its cup. `age`: 0 fresh,
 * 1 left to heal (grey, dry, no cup).
 */
export function cutFace(k, g, stem, a, y0, { w = 0.72, tall = 1.5, age = 0, cup = 0, seed = 1 } = {}) {
  const { M } = k, half = y => (w / 2) / Math.max(0.4, stem.radius(a, y)), N = 8, J = 10;
  const pick = (u, t) => noise3(u * 5 + seed, t * 7, 3.1, seed);
  // The wood laid bare: let into the bark at its edge, a finger proud in its middle, so that its edge never floats.
  k.add(g, sheet(N, J, (i, j) => {
    const e = i / N * 2 - 1, t = j / J, round = Math.pow(Math.abs(t * 2 - 1), 5), y = y0 + t * tall, edge = Math.max(Math.abs(e), round) > 0.97;
    const p = stem.skin(a + e * half(y) * (1 - 0.18 * round) * (0.95 + 0.1 * noise3(t * 6, seed, e > 0 ? 3 : 8, 5)), y, edge ? -0.03 : 0.022);
    // Pale and wet where it was cut last, grey lower down, crusted white beside the middle run.
    const old = lerp(1 - t, 1, age), crust = Math.exp(-Math.pow(e / 0.2, 2)) * (1 - t) * (1 - age), c = lerp(1.3, 0.62, old) * (0.82 + 0.34 * pick(e, t)) * (edge ? 0.45 : 1) + crust * 0.7;
    return [...p, 0.1335 + (i / N) * 0.4, y, [c * lerp(1.02, 0.94, old), c * lerp(0.84, 0.9, old), c * lerp(0.6, 0.84, old)]];
  }, true), M.sapwood, [0, 0, 0]);
  // Cuts, one over another: each runs down from both edges to the middle.
  const cuts = Math.round(tall / 0.145);
  for (let i = 0; i < cuts; i++) {
    const y = y0 + 0.2 + (i / cuts) * (tall - 0.36), wet = age ? 0 : smooth(0.2, 0.75, i / cuts), fall = 0.15 + 0.02 * noise3(i, seed, 1, 2);
    for (const s of [-1, 1]) {
      const path = [1, 0.75, 0.5, 0.25, 0].map(e => [a + s * e * half(y) * 0.88, y + e * fall]);
      k.add(g, streak(stem, path, 0.03, 0.021), wet > 0.05 ? M.resin : M.barkShell, [0, 0, 0], null, false);
      // Where it is fresh the resin has beaded and hangs below the cut.
      if (wet > 0.4) for (let q = 0; q < 2; q++) { const e = 0.2 + 0.7 * noise3(i * 3.1, q * 5.7, s * 2, seed), yy = y + e * fall, L = 0.04 + 0.08 * noise3(q * 3, i * 1.7, s, seed); k.add(g, streak(stem, [[a + s * e * half(y) * 0.88, yy], [a + s * e * half(y) * 0.88, yy - L * 0.6], [a + s * e * half(y) * 0.88, yy - L]], 0.017, 0.023, 1.5), M.resin, [0, 0, 0], null, false); }
    }
  }
  if (age) return;
  // The run down the middle, wandering a little, thick where it has set.
  const wander = t => a + (noise3(t * 4, seed, 2, 9) - 0.5) * half(y0) * 0.22;
  k.add(g, streak(stem, Array.from({ length: 13 }, (_, i) => [wander(i / 12), y0 + tall * 0.86 - (i / 12) * (tall * 0.86 - 0.03)]), 0.05, 0.026, 1.5), M.resin, [0, 0, 0], null, false);
  k.add(g, streak(stem, Array.from({ length: 8 }, (_, i) => [wander(0.4 + i / 14) + half(y0) * 0.13, y0 + tall * 0.5 - (i / 7) * (tall * 0.46)]), 0.026, 0.024, 1.4), M.resin, [0, 0, 0], null, false);
  // The lip: a strip of iron let into the wood under the face, bent into a spout.
  const lip = [], base = y0 - 0.02;
  for (let i = 0; i <= 8; i++) { const e = i / 4 - 1, y = base + Math.abs(e) * 0.12, p = stem.skin(a + e * half(base) * 0.82, y, -0.02), q = stem.skin(a + e * half(base) * 0.7, y - 0.035 * (1 - Math.abs(e)) + 0.02 * Math.abs(e), 0.075 + 0.085 * (1 - Math.abs(e)) ** 2); lip.push([p, q]); }
  for (const f of [false, true]) k.add(g, sheet(8, 1, (i, j) => [...lip[i][j].map((v, q) => (q === 1 && f ? v - 0.006 : v)), i * 0.09, j * 0.14], f), M.rusted, [0, 0, 0], null, f);
  // The cup on its nail, near full, with what has run over its rim.
  const c = stem.skin(a, base - 0.17, 0.125), d = [Math.cos(a), Math.sin(a)], pot = [M.copper, M.rusted, M.clay][cup % 3], R = 0.115;
  k.turned(g, [[R * 0.62, 0], [R * 0.82, 0.1], [R, 0.185], [R * 1.05, 0.19], [R * 1.05, 0.2], [R * 0.94, 0.2], [R * 0.9, 0.165]], pot, [c[0], base - 0.27, c[2]], 14, false);
  k.disc(g, [R * 0.6, R * 0.6, 0.012, 12], pot, [c[0], base - 0.264, c[2]]);
  k.disc(g, [R * 0.9, R * 0.88, 0.012, 14], M.resin, [c[0], base - 0.105, c[2]]);
  k.bar(g, [c[0], base - 0.03, c[2]], [c[0], base - 0.105, c[2]], 0.009, M.resin, { seg: 5 });
  k.bar(g, stem.skin(a, base - 0.06, -0.05), [c[0] - d[0] * R * 0.7, base - 0.075, c[2] - d[1] * R * 0.7], 0.007, M.darkSteel, { seg: 5 });
}

/** The side near `a` where the stem stands out most, so a cut is made on a ridge of the wood and not over a hollow. */
export function ridge(stem, a, y, within = 0.6) { let best = a, r = -1; for (let i = -6; i <= 6; i++) { const q = a + i / 6 * within, v = (stem.radius(q - 0.16, y) + stem.radius(q, y) * 2 + stem.radius(q + 0.16, y)) / 4 - Math.abs(i) * 0.006; if (v > r) { r = v; best = q; } } return best; }

/* ------------------------------------------------------------------ ropes, chains, floors */

/** A rope or a bent pole through `pts`: a round tube, uvs in metres. */
export function cord(k, g, pts, r, mat = k.M.sack, seg = 6, cast = true) {
  const P = pts.map(p => new THREE.Vector3(...p)), T = new THREE.Vector3(), N = new THREE.Vector3(1, 0.02, 0.01), B = new THREE.Vector3(); let run = 0;
  const rows = P.map((p, i) => { T.subVectors(P[Math.min(P.length - 1, i + 1)], P[Math.max(0, i - 1)]).normalize(); N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-4) N.set(0, 0, 1).addScaledVector(T, -T.z); N.normalize(); B.crossVectors(T, N); if (i) run += p.distanceTo(P[i - 1]); return { p, n: N.clone(), b: B.clone(), run }; });
  const rad = typeof r === 'function' ? r : () => r;
  return k.add(g, sheet(seg, P.length - 1, (i, j) => { const q = rows[j], a = i / seg * TAU, c = Math.cos(a), s = Math.sin(a), R = rad(j / (P.length - 1)); return [q.p.x + (q.n.x * c + q.b.x * s) * R, q.p.y + (q.n.y * c + q.b.y * s) * R, q.p.z + (q.n.z * c + q.b.z * s) * R, a * R, q.run]; }), mat, [0, 0, 0], null, cast);
}
/** The line a slack rope takes from `a` to `b`, `sag` metres down at its middle. */
export const slack = (a, b, sag, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - sag * 4 * t * (1 - t), lerp(a[2], b[2], t)]; });

/** A chain from `a` to `b`: links on edge and flat by turns. */
export function chain(k, g, a, b, { link = 0.2, r = 0.016, mat = k.M.rusted } = {}) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), L = va.distanceTo(vb), n = Math.max(2, Math.round(L / (link * 0.74))), box = new THREE.Group();
  box.position.copy(va); box.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()); g.add(box);
  const w = link * 0.3, hl = link / 2 - w, line = Array.from({ length: 9 }, (_, i) => { const q = i / 8 * TAU, c = Math.cos(q), s = Math.sin(q); return [c * w, s * w + (s > 0.01 ? hl : s < -0.01 ? -hl : 0)]; });
  for (let i = 0; i < n; i++) cord(k, box, line.map(([x, y]) => (i % 2 ? [x, y + (i + 0.5) * L / n, 0] : [0, y + (i + 0.5) * L / n, x])), r, mat, 4, false);
}

/** A round floor of boards on brackets about a stem, its boards' top at `y`, `wide` metres broad, roped at its edge but for a gap at each side in `open`. */
export function* treeFloor(k, g, stem, y, wide, open = []) {
  const { M } = k, mid = stem.ring(y).mid, r1 = stem.reach(y) + 0.1 + wide, r0 = stem.reach(y) - 0.1, at = (a, r, yy) => [mid[0] + Math.cos(a) * r, yy, mid[1] + Math.sin(a) * r], away = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const n = Math.round(TAU * (r0 + wide * 0.6) / 0.34), posts = Math.max(8, Math.round(r1 * 2.4));
  for (let i = 0; i < n; i++) {
    // Boards split narrower toward the stem, each cut to its place in the ring.
    const a = i / n * TAU, da = Math.PI / n * 0.95, j = noise3(i * 1.7, 2, 3, 4) - 0.5, o = r1 + j * 0.14, up = y + 0.012 * (i % 2), pos = [], uv = [], idx = [];
    // Each is cut to the bark where it meets it.
    const inner = q => { const s = stem.skin(q, y, 0.07); return Math.hypot(s[0] - mid[0], s[2] - mid[1]); };
    const c = [[a - da, inner(a - da)], [a + da, inner(a + da)], [a + da, o], [a - da, o]], u = 0.1335 + (i % 7) * 0.2227, L = o - r0;
    const quad = q => { const b = pos.length / 3; for (const [p, s, t] of q) { pos.push(...p); uv.push(u + s, t); } idx.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    const T = c.map(([q, r]) => at(q, r, up)), D = c.map(([q, r]) => at(q, r, up - 0.055));
    quad([[T[0], 0, 0], [T[1], 0.2, 0], [T[2], 0.2, L], [T[3], 0, L]]); quad([[D[1], 0.2, 0], [D[0], 0, 0], [D[3], 0, L], [D[2], 0.2, L]]);
    quad([[T[1], 0, 0], [D[1], 0.04, 0], [D[2], 0.04, L], [T[2], 0, L]]); quad([[D[0], 0, 0], [T[0], 0.04, 0], [T[3], 0.04, L], [D[3], 0, L]]); quad([[T[2], 0, 0], [D[2], 0, 0.05], [D[3], 0.2, 0.05], [T[3], 0.2, 0]]);
    k.add(g, mesh(pos, uv, idx), i % 3 ? M.timber : M.timberDark, [0, 0, 0]);
    if (i % 12 === 11) yield;
  }
  // Under it, a bearer at each post and a strut back to the hoop below.
  const low = y - wide * 0.95 - 0.25;
  for (let i = 0; i < posts; i++) {
    const a = (i + 0.5) / posts * TAU, foot = stem.skin(a, low, 0.03);
    k.spar(g, stem.skin(a, y - 0.16, -0.1), at(a, r1 - 0.06, y - 0.16), [0.13, 0.17], M.timberDark);
    k.spar(g, foot, at(a, r1 - 0.45, y - 0.26), [0.11, 0.12], M.timberDark);
    k.board(g, [0.24, 0.3, 0.05], M.rusted, [foot[0], low, foot[2]], [0, Math.PI / 2 - a, 0], false);
    yield;
  }
  // Posts and two ropes round the edge.
  const stands = Array.from({ length: posts }, (_, i) => (i + 0.5) / posts * TAU);
  for (const a of stands) k.spar(g, at(a, r1 - 0.09, y - 0.05), at(a, r1 - 0.07, y + 1.08), [0.075, 0.075], M.timberDark);
  for (let i = 0; i < posts; i++) { const a = stands[i], b = stands[(i + 1) % posts] + (i === posts - 1 ? TAU : 0), m = (a + b) / 2; if (open.some(o => away(m, o) < TAU / posts * 0.52)) continue; for (const h of [0.55, 1.0]) cord(k, g, slack(at(a, r1 - 0.08, y + h), at(b, r1 - 0.08, y + h), 0.07, 5), 0.021, M.sack, 5, false); }
  yield;
  return { mid, r: r1, at };
}

/** A foot bridge of short boards on two ropes from `a` to `b` ([u, y, v]), with hand ropes. */
export function* ropeBridge(k, g, a, b, { sag = 0.55, wide = 0.9 } = {}) {
  const { M } = k, L = Math.hypot(b[0] - a[0], b[2] - a[2]), d = [(b[0] - a[0]) / L, (b[2] - a[2]) / L], s = [-d[1], d[0]], yaw = Math.atan2(-d[1], d[0]), n = Math.round(L / 0.27), line = slack(a, b, sag, n), side = (p, e, up) => [p[0] + s[0] * e, p[1] + up, p[2] + s[1] * e];
  for (let i = 0; i < n; i++) { const p = line[i], q = line[i + 1], j = noise3(i * 2.3, 1, 7, 6) - 0.5; k.board(g, [L / n - 0.035, 0.042, wide + j * 0.16], i % 4 ? M.timber : M.timberDark, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], [0, yaw + j * 0.05, Math.atan2(q[1] - p[1], L / n)]); if (i % 14 === 13) yield; }
  for (const e of [-1, 1]) {
    cord(k, g, line.map(p => side(p, e * (wide / 2 - 0.08), -0.045)), 0.028, M.sack, 6);
    const hand = slack([a[0], a[1] + 1.0, a[2]], [b[0], b[1] + 1.0, b[2]], sag * 1.15, n).map(p => side(p, e * (wide / 2 + 0.05), 0));
    cord(k, g, hand, 0.022, M.sack, 5);
    for (let i = 3; i < n - 1; i += 4) k.bar(g, side(line[i], e * (wide / 2 - 0.07), -0.03), hand[i], 0.009, M.sack, { seg: 4 });
    yield;
  }
}

/* ------------------------------------------------------------------ every trunk */

/** Hoops, cuts and cups on every tapped tree. Yields finished things; adds what stops a walker to `solids`. */
export function* buildTrunks(k, forest, solids, stems) {
  const { M } = k;
  for (const t of TREES) {
    const stem = stems[t.id] = new Stem(forest, t); yield;
    // The spread foot stops a walker as it is drawn: one disc for the stem and one for each root that stands out.
    const y = stem.ground + 0.45, { pts, mid } = stem.ring(y), body = pts.reduce((s, p) => s + Math.hypot(p[0] - mid[0], p[1] - mid[1]), 0) / pts.length;
    solids.push({ x: mid[0], z: mid[1], radius: body });
    for (const p of pts) { const d = Math.hypot(p[0] - mid[0], p[1] - mid[1]); if (d > body * 1.05) solids.push({ x: mid[0] + (p[0] - mid[0]) * (1 - 0.3 / d), z: mid[1] + (p[1] - mid[1]) * (1 - 0.3 / d), radius: 0.32 }); }
    if (!t.tap || t.tap === 'post') continue;
    const g = new THREE.Group(); g.name = `trunk-iron-${t.id}`;
    const G = stem.ground, a = lookedAt(t), big = t.tap === 'elder';
    const faces = t.tap === 'mast' ? [] : big ? [-1.25, -0.42, 0.42, 1.25, 2.3, 3.6].map(o => a + o) : t.tap === 2 || t.tap === 'watch' ? [a - 0.55, a + 0.62] : [a];
    for (const [i, f] of faces.entries()) {
      const y0 = G + 1.05 + 0.14 * noise3(i * 3, t.id, 1, 5), side = ridge(stem, f, y0 + 0.7, big ? 0.24 : 0.36), w = Math.min(0.92, 0.42 + stem.radius(side, y0 + 0.7) * 0.2);
      cutFace(k, g, stem, side, y0, { w, tall: 1.35 + 0.35 * noise3(t.id, i * 2, 4, 5), cup: t.id + i, seed: t.seed + i }); yield;
    }
    // A face worked out years ago, healing, on the side less looked at.
    if (t.tap !== 1 && t.tap !== 'mast') { cutFace(k, g, stem, ridge(stem, a + 1.75, G + 2, 0.3), G + 1.2, { w: 0.5, tall: 1.1, age: 1, seed: t.seed + 9 }); yield; }
    for (const [i, h] of (big ? [3.1, 3.95, 9.6] : t.tap === 1 ? [3.35] : t.tap === 'mast' ? [3.75, 9.5] : t.tap === 'watch' ? [3.2, 4.1] : [3.3, 4.7]).entries()) { hoop(k, g, stem, G + h, a + i * 0.3, { h: big ? 0.24 : 0.17, t: big ? 0.05 : 0.035 }); yield; }
    yield { node: g };
  }
}

/** The Elder's floor and the Watch tree's, and the rope bridge between them. */
export function* buildHeights(k, stems) {
  const by = q => stems[TREES.find(t => t.u === q.u && t.v === q.v).id], e = by(ELDER), w = by(WATCH), dir = Math.atan2(WATCH.v - ELDER.v, WATCH.u - ELDER.u), G = e.ground, { M } = k;
  const g = new THREE.Group(); g.name = 'elder-floor';
  const y = G + 6.4, seen = lookedAt(e.t), up = seen + 2.95, big = yield* treeFloor(k, g, e, y, 1.75, [dir, up]);
  // Higher taps, worked from the floor.
  for (const [i, o] of [-1.0, 0.75, 2.9].entries()) { cutFace(k, g, e, ridge(e, dir + o, y + 1.6, 0.3), y + 1.0, { w: 0.8, tall: 1.25, cup: i, seed: 400 + i }); yield; }
  // The way up: a ladder standing out from the roots to the floor's edge.
  const top = big.at(up, big.r - 0.05, y + 0.95), foot = big.at(up, big.r + 1.15, G), L = Math.hypot(1.2, 0.95 + y - land(foot[0], foot[2])), ground = land(foot[0], foot[2]) - 0.05;
  for (const s of [-1, 1]) { const o = [-Math.sin(up) * 0.24 * s, Math.cos(up) * 0.24 * s]; cord(k, g, [[foot[0] + o[0], ground, foot[2] + o[1]], [(foot[0] + top[0]) / 2 + o[0], (ground + top[1]) / 2, (foot[2] + top[2]) / 2 + o[1]], [top[0] + o[0], top[1], top[2] + o[1]]], 0.042, M.barkShell, 7); }
  const n = Math.round(L / 0.32); for (let i = 1; i < n - 1; i++) { const t = i / n, p = [0, 1, 2].map(q => lerp([foot[0], ground, foot[2]][q], top[q], t)); k.bar(g, [p[0] - Math.sin(up) * 0.29, p[1], p[2] + Math.cos(up) * 0.29], [p[0] + Math.sin(up) * 0.29, p[1], p[2] - Math.cos(up) * 0.29], 0.02, M.timber, { seg: 6 }); }
  // A hoist: a beam out of the floor, a wheel, and a cask on its way down.
  const ho = seen - 1.95, beam = big.at(ho, big.r + 0.95, y + 2.35);
  k.spar(g, e.skin(ho, y + 2.5, -0.12), beam, [0.17, 0.2], M.timberDark); k.spar(g, e.skin(ho, y + 1.2, -0.05), big.at(ho, big.r - 0.3, y + 2.25), [0.11, 0.12], M.timberDark);
  const drop = big.at(ho, big.r + 0.72, y + 2.0); k.disc(g, [0.17, 0.17, 0.07, 14], M.darkSteel, drop, [Math.PI / 2, 0, -ho]);
  cord(k, g, [[drop[0], drop[1], drop[2]], [drop[0], G + 4.5, drop[2]]], 0.016, M.sack, 5, false);
  k.cask(g, [drop[0], G + 3.85, drop[2]], { r: 0.3, h: 0.78 }); for (const s of [-1, 1]) cord(k, g, [[drop[0] + s * 0.29, G + 4.05, drop[2]], [drop[0], G + 4.52, drop[2]]], 0.011, M.sack, 4, false);
  yield { node: g };
  const q = new THREE.Group(); q.name = 'watch-floor'; const yw = w.ground + 6.1, small = yield* treeFloor(k, q, w, yw, 1.35, [dir + Math.PI]);
  yield { node: q };
  const b = new THREE.Group(); b.name = 'rope-bridge'; b.userData.joins = 'elder-floor';
  yield* ropeBridge(k, b, big.at(dir, big.r + 0.07, y + 0.01), small.at(dir + Math.PI, small.r + 0.07, yw + 0.01));
  yield { node: b };
  return { ladder: [foot[0], foot[2]] };
}
