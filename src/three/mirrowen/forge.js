/**
 * mirrowen/forge.js — The verbs everything in the harbour is built with, and the merging of what they make.
 *
 * A `Forge` collects pieces by material; `finish` leaves one mesh a material. Solid pieces come out with their edges chamfered and their round parts
 * smooth, laid in metres, so one texel density runs over a ship and a crate. `at(x, y, z, turn, build)` builds in a frame of its own (a crane on its
 * portal, a wagon on its rails), and frames nest.
 *
 * WHAT A STRUCTURE ANSWERS FOR. Unless it is part of the ground (`phys: 'ground'`) or the far country (`'ambient'`), a finished structure is one owner to
 * the overlap check (`tools/lib/overlap.mjs`), piece by piece; what is long and slanted (a jib, a stay) answers in short lengths, so its box is not the
 * empty air under it.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { chamferBoxGeometry, turnedGeometry } from '../kettle/kit.js';
import { chunkGeometry } from '../lanternfall/kit.js';
import { boxUv, rng } from './kit.js';
import { kit, round } from '../lib/lite.js';

const Y = new THREE.Vector3(0, 1, 0);
const V = a => new THREE.Vector3(a[0], a[1], a[2]);
export const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** A surface through rings of points (all the same number long), smooth across them. `close` joins each ring's end to its start; caps close the ends. */
/** Would these rings, wound as they come, face inward (closed) or away from `toward`? */
function facesIn(rings, close, toward) {
  const n = rings[0].length, m = close ? n : n - 1, c = [0, 0, 0]; let k = 0, sum = 0;
  for (const r of rings) for (const p of r) { c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; k++; }
  for (let i = 0; i < 3; i++) c[i] /= k;
  const tri = (a, b, d) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const w = toward || [(a[0] + b[0] + d[0]) / 3 - c[0], (a[1] + b[1] + d[1]) / 3 - c[1], (a[2] + b[2] + d[2]) / 3 - c[2]];
    sum += x[0] * w[0] + x[1] * w[1] + x[2] * w[2];
  };
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < m; i++) { const A = rings[j][i], B = rings[j][(i + 1) % n], C = rings[j + 1][i], D = rings[j + 1][(i + 1) % n]; tri(A, B, C); tri(B, D, C); }
  return sum < 0;
}
export function loftGeometry(rings, { close = false, capA = false, capB = false, flip = false, toward = null } = {}) {
  // Which way it faces is worked out, not trusted to the order of the points: a closed one outward, an open one `toward` a direction when it is given.
  if (close || toward) flip = facesIn(rings, close, toward);
  const n = rings[0].length, pos = [], idx = [], cols = close ? n + 1 : n;
  for (const r of rings) for (let i = 0; i < cols; i++) pos.push(...r[i % n]);
  const quad = (a, b, c, d) => (flip ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c));
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < cols - 1; i++) { const a = j * cols + i; quad(a, a + 1, a + cols, a + cols + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (close) {
    // The seam's two columns are one line of points: they share a normal.
    const N = g.attributes.normal, v = new THREE.Vector3();
    for (let j = 0; j < rings.length; j++) { const a = j * cols, b = a + cols - 1; v.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  }
  const out = [boxUv(g, 1)];
  for (const [on, r, up] of [[capA, rings[0], !flip], [capB, rings[rings.length - 1], flip]]) {
    if (!on) continue;
    const c = r.reduce((m, p) => [m[0] + p[0] / n, m[1] + p[1] / n, m[2] + p[2] / n], [0, 0, 0]), p = [...c], ix = [];
    for (const q of r) p.push(...q);
    for (let i = 0; i < n; i++) { const a = 1 + i, b = 1 + (i + 1) % n; if (!close && i === n - 1) continue; up ? ix.push(0, b, a) : ix.push(0, a, b); }
    const cap = new THREE.BufferGeometry(); cap.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); cap.setIndex(ix); cap.computeVertexNormals(); out.push(boxUv(cap, 1));
  }
  return out.length > 1 ? mergeGeometries(out.map(q => { q.deleteAttribute('uv1'); return q; }), false) : out[0];
}

/** Snow lying on a flat top: deepest in the middle, rounded over the edges and hanging a little past them, blown uneven. Its foot is y = 0. */
export function snowGeometry(sx, sz, t, { seed = 1, cell = 0.6, over = 0.04, lee = 0.25 } = {}) {
  const nx = Math.max(2, Math.min(22, Math.round(sx / cell))) + 2, nz = Math.max(2, Math.min(22, Math.round(sz / cell))) + 2, r = rng(seed * 131 + 7);
  const px = [], pz = [];
  const line = (n, s, out) => { const e = Math.min(t * 0.9, s * 0.28); out.push(-s / 2 - over, -s / 2 + e * 0.32); for (let i = 1; i < n - 2; i++) out.push(-s / 2 + e + (s - 2 * e) * (i - 1) / Math.max(1, n - 4)); out.push(s / 2 - e * 0.32, s / 2 + over); };
  line(nx, sx, px); line(nz, sz, pz);
  const pos = [], idx = [], W = px.length, H = pz.length, ph = r() * 9;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const ex = Math.min(i, W - 1 - i), ez = Math.min(j, H - 1 - j), e = Math.min(ex, ez);
    const wave = 1 + Math.sin(px[i] * 1.7 + ph) * Math.cos(pz[j] * 1.3 + ph * 2) * lee + (r() - 0.5) * 0.10;
    const y = e === 0 ? -0.015 : e === 1 ? t * 0.74 * wave : t * wave;
    pos.push(px[i] + (e > 1 ? (r() - 0.5) * 0.06 : 0), y, pz[j] + (e > 1 ? (r() - 0.5) * 0.06 : 0));
  }
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const a = j * W + i, b = a + 1, c = a + W, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return boxUv(g, 1);
}

/** A heap: a low dome of `rx` x `rz` and height `h`, lumped. */
export function heapGeometry(rx, rz, h, { seed = 1, lump = 0.18, rings = 7, seg = 18, steep = 1.5 } = {}) {
  const r = rng(seed * 977 + 3), ph = [r() * 6, r() * 6, r() * 6], R = [];
  for (let j = 0; j <= rings; j++) {
    const f = j / rings, k = 1 - f, row = [];
    for (let i = 0; i < seg; i++) {
      const a = (i / seg) * Math.PI * 2, w = 1 + Math.sin(a * 2 + ph[0]) * 0.10 + Math.sin(a * 5 + ph[1]) * 0.06, b = (Math.sin(a * 3 + f * 5 + ph[2]) * 0.5 + (r() - 0.5)) * lump * Math.min(1, k * 2.2);
      row.push([Math.cos(a) * rx * k * w, h * Math.pow(Math.cos(k * Math.PI / 2), 1 / steep) * (1 + b * (k > 0.02 && k < 0.98 ? 1 : 0)) - (j === 0 ? 0.05 : 0), Math.sin(a) * rz * k * w]);
    }
    R.push(row);
  }
  return loftGeometry(R, { close: true, flip: false });
}

/** Lies on what casts for it, or too thin to. */
const CASTS_NONE = new Set(['pane', 'sash', 'drift', 'icicle', 'floe', 'brass']);

export class Forge {
  constructor(ctx, seed = 1) { this.ctx = ctx; this.buckets = new Map(); this.stack = []; this.m = new THREE.Matrix4(); this.n = seed * 4099; this.r = rng(seed * 7919 + 11); }

  /* ------------------------------------------------ frames */
  at(x, y, z, turn, build) { return this.in(new THREE.Matrix4().makeRotationY(turn || 0).setPosition(x, y, z), build); }
  in(matrix, build) { const was = this.m; this.m = was.clone().multiply(matrix); build(this); this.m = was; return this; }
  /** A frame at (x, y, z) turned by Euler angles. */
  turned(x, y, z, rx, ry, rz, build) { return this.in(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z), build); }

  add(key, g, line = null) {
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) boxUv(g, 1);
    if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
    g.applyMatrix4(this.m);
    // A point no face with any area meets has no normal, and a shader makes a black speck of that: it takes the up of its piece.
    { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (!(Math.abs(n.getX(i)) + Math.abs(n.getY(i)) + Math.abs(n.getZ(i)) > 0.01)) n.setXYZ(i, 0, 1, 0); }
    g.userData = { line: line && [V(line[0]).applyMatrix4(this.m), V(line[1]).applyMatrix4(this.m), line[2]] };
    let a = this.buckets.get(key); if (!a) this.buckets.set(key, a = []); a.push(g);
    return this;
  }

  /* ------------------------------------------------ solids */
  box(key, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0, c = null) {
    if (this.far || kit.lite) c = 0;
    if (sx <= 0.001 || sy <= 0.001 || sz <= 0.001) return this;
    const least = Math.min(sx, sy, sz), g = chamferBoxGeometry(sx, sy, sz, c ?? (least < 0.05 ? 0 : Math.min(0.02, least * 0.12)), [this.r() * 3, 0]);
    if (rx || ry || rz) g.rotateX(rx).rotateY(ry).rotateZ(rz);
    g.translate(x, y, z);
    return this.add(key, g);
  }
  /** A plain box, for what is far off or many. */
  slab(key, sx, sy, sz, x, y, z, ry = 0) { const g = new THREE.BoxGeometry(sx, sy, sz); boxUv(g, 1); if (ry) g.rotateY(ry); g.translate(x, y, z); return this.add(key, g); }
  /** A flat face looking along +z: two triangles, for a window a hundred metres off. */
  card(key, w, h, x, y, z) { const g = new THREE.PlaneGeometry(w, h); g.translate(x, y, z); return this.add(key, boxUv(g, 1)); }
  geo(key, g) { return this.add(key, g); }
  span(key, x0, x1, y0, y1, z0, z1, c = null) { return this.box(key, x1 - x0, y1 - y0, z1 - z0, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, 0, 0, c); }
  cyl(key, rt, rb, h, seg, x, y, z, rx = 0, ry = 0, rz = 0, bevel = 0.02) {
    const g = turnedGeometry(rt, rb, h, kit.lite ? round(seg, Math.max(rt, rb)) : seg, { bevel: kit.lite ? 0 : Math.min(bevel, Math.max(rt, rb) * 0.2) });
    if (rx || ry || rz) g.rotateX(rx).rotateY(ry).rotateZ(rz);
    g.translate(x, y, z);
    return this.add(key, g);
  }
  /** Turned in one piece from a profile of [radius, height]. */
  lathe(key, pts, x, y, z, seg = 16) { if (kit.lite) seg = round(seg, Math.max(...pts.map(p => p[0]))); const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(Math.max(r, 0.0005), h)), seg); g.translate(x, y, z); return this.add(key, boxUv(g, 1)); }
  ball(key, r, x, y, z, sy = 1, seg = 12) { if (kit.lite) seg = round(seg, r); const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg * 0.6 | 0)); g.scale(1, sy, 1); g.translate(x, y, z); return this.add(key, boxUv(g, 1)); }
  ring(key, r, t, x, y, z, rx = 0, ry = 0, seg = 18, tube = 6) { if (kit.lite) { seg = Math.min(seg, r > 0.6 ? 14 : 9); tube = 4; } const g = new THREE.TorusGeometry(r, t, tube, seg); g.rotateX(rx).rotateY(ry); g.translate(x, y, z); return this.add(key, boxUv(g, 1)); }
  /** A worn stone or block. */
  chunk(key, sx, sy, sz, x, y, z, ry = 0, o = {}) {
    if (sx <= 0.001 || sy <= 0.001 || sz <= 0.001) return this;
    this.n += 37;
    const g = kit.lite ? chamferBoxGeometry(sx, sy, sz, 0.03) : chunkGeometry(sx, sy, sz, { seed: this.n, ...o });
    if (ry) g.rotateY(ry);
    g.translate(x, y, z);
    return this.add(key, boxUv(g, 1));
  }
  /** A flat outline [[x, y], ...] `depth` thick along +z, set down by `place(g)`. */
  prism(key, pts, depth, place = null, holes = []) {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); place?.(g); g.computeVertexNormals(); g.deleteAttribute('uv');
    return this.add(key, boxUv(g, 1));
  }
  loft(key, rings, o) { return this.add(key, loftGeometry(rings, o)); }

  /* ------------------------------------------------ bars, ropes, lattices */
  tube(key, a, b, r, seg = 7, r1 = r) {
    const va = V(a), vb = V(b), d = vb.clone().sub(va), len = d.length();
    if (len < 0.01) return this;
    if (kit.lite) seg = Math.min(seg, r > 0.07 ? 7 : r > 0.03 ? 4 : 3);
    const g = new THREE.CylinderGeometry(r1, r, len, seg, 1, len < 0.5 || r > 0.07 ? false : true);
    const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * r * 6.3, u.getY(i) * len);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return this.add(key, g, [a, b, r]);
  }
  beam(key, a, b, w, h) {
    const va = V(a), vb = V(b), d = vb.clone().sub(va), len = d.length();
    if (len < 0.01) return this;
    const g = chamferBoxGeometry(w, h, len, kit.lite || Math.min(w, h) < 0.06 ? 0 : 0.012, [this.r() * 3, 0]);
    // Its width stays level, whatever way it leans.
    const side = new THREE.Vector3().crossVectors(Y, d.normalize()); if (side.lengthSq() < 1e-6) side.set(1, 0, 0); side.normalize();
    g.applyMatrix4(new THREE.Matrix4().makeBasis(side, new THREE.Vector3().crossVectors(d, side), d)); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    return this.add(key, g, [a, b, Math.max(w, h) / 2]);
  }
  path(key, pts, r, seg = 6) { for (let i = 0; i < pts.length - 1; i++) this.tube(key, pts[i], pts[i + 1], r, seg); return this; }
  /** A rope from a to b hanging `sag` under the straight line at its middle. */
  rope(key, a, b, sag = 0, r = 0.02, seg = 5, n = null) {
    n = n || (sag > 0.02 ? Math.max(4, Math.min(12, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.4))) : 1);
    if (kit.lite && n > 1) n = Math.max(4, n >> 1);
    let p = a; for (let i = 1; i <= n; i++) { const t = i / n, q = lerp3(a, b, t); q[1] -= sag * 4 * t * (1 - t); this.tube(key, p, q, r, seg); p = q; }
    return this;
  }
  /** A square lattice girder from a to b, `w0` wide at a and `w1` at b, `bays` long; `up` is the way its top faces. */
  lattice(key, a, b, w0, w1, bays, { chord = 0.07, brace = 0.035, up = [0, 1, 0], h0 = w0, h1 = w1, seg = 5 } = {}) {
    const d = V(b).sub(V(a)).normalize(), s = new THREE.Vector3().crossVectors(V(up), d); if (s.lengthSq() < 1e-6) s.set(1, 0, 0); s.normalize();
    const u = new THREE.Vector3().crossVectors(d, s), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    const at = (t, c) => { const p = lerp3(a, b, t), w = (w0 + (w1 - w0) * t) / 2, h = (h0 + (h1 - h0) * t) / 2; return [p[0] + s.x * c[0] * w + u.x * c[1] * h, p[1] + s.y * c[0] * w + u.y * c[1] * h, p[2] + s.z * c[0] * w + u.z * c[1] * h]; };
    for (const c of C) this.tube(key, at(0, c), at(1, c), chord, seg);
    for (let i = 0; i < bays; i++) for (let f = 0; f < 4; f++) {
      const c = C[f], e = C[(f + 1) % 4];
      this.tube(key, at(i / bays, i % 2 ? c : e), at((i + 1) / bays, i % 2 ? e : c), brace, 4);
      if (f % 2 === 0 || i === 0) this.tube(key, at(i / bays, c), at(i / bays, e), brace, 4);
    }
    return this;
  }
  /** A run of railing through points: rails at `h` and half of it, posts every `step`. */
  railing(key, pts, { h = 1.0, step = 1.5, r = 0.022, rails = 2, toe = false } = {}) {
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L / step));
      for (let k = 1; k <= rails; k++) this.tube(key, [a[0], a[1] + h * k / rails, a[2]], [b[0], b[1] + h * k / rails, b[2]], k === rails ? r * 1.25 : r, 5);
      for (let k = 0; k < n + (i === pts.length - 2 ? 1 : 0); k++) { const p = lerp3(a, b, k / n); this.tube(key, p, [p[0], p[1] + h, p[2]], r, 5); }
      if (toe) this.beam(key, [a[0], a[1] + 0.05, a[2]], [b[0], b[1] + 0.05, b[2]], 0.02, 0.1);
    }
    return this;
  }
  ladder(key, a, b, w = 0.42, r = 0.02, across = [1, 0, 0]) {
    const s = V(across).multiplyScalar(w / 2).toArray(), off = (p, k) => [p[0] + s[0] * k, p[1] + s[1] * k, p[2] + s[2] * k];
    for (const k of [-1, 1]) this.tube(key, off(a, k), off(b, k), r, 5);
    const n = Math.round(Math.hypot(...a.map((v, i) => b[i] - v)) / 0.32); for (let i = 1; i < n; i++) { const p = lerp3(a, b, i / n); this.tube(key, off(p, -1), off(p, 1), r * 0.7, 4); }
    return this;
  }

  /* ------------------------------------------------ what the night left */
  /** Snow on a flat top [x0, x1] x [z0, z1] at height y, `t` deep. */
  snow(x0, x1, z0, z1, y, t = 0.16, o = {}) { if (this.far) o = { ...o, cell: 6 }; else if (kit.lite) o = { ...o, cell: (o.cell || 0.6) * 2.4 }; const g = snowGeometry(x1 - x0, z1 - z0, t, { seed: (this.n += 13), ...o }); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return this.add(o.key || 'drift', g); }
  heap(key, rx, rz, h, x, y, z, o = {}) { if (kit.lite) o = { ...o, rings: 5, seg: 11 }; const g = heapGeometry(rx, rz, h, { seed: (this.n += 17), ...o }); g.translate(x, y, z); return this.add(key, g); }
  /** Icicles along an edge from a to b, up to `len` long, in clusters. */
  icicles(a, b, len = 0.5, per = 5, key = 'icicle') {
    if (this.far) return this;
    const L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(L * per)), r = this.r;
    for (let i = 0; i < n; i++) {
      const t = (i + r()) / n, c = 0.5 + 0.5 * Math.sin(t * L * 1.9 + a[0] * 3.1 + a[2]), l = len * (0.12 + c * c * (0.35 + 0.65 * r()));
      if (l < 0.05 || (kit.lite && i % 2)) continue;
      const p = lerp3(a, b, t), g = new THREE.ConeGeometry(0.012 + l * 0.045, l, 4, 1, true); g.rotateX(Math.PI); g.translate(p[0], p[1] - l / 2 + 0.01, p[2]); this.add(key, g);
    }
    return this;
  }

  /* ------------------------------------------------ house parts */
  /**
   * A pitched roof `len` along x (turn the frame for another way), `depth` across z, eaves at y, ridge `rise` higher. Two slabs, a ridge, barge boards, gutters, and
   * last night's snow slid a little toward the eaves, with icicles under it.
   */
  roof(key, len, depth, y, rise, { over = 0.35, thick = 0.14, snow = 0.22, barge = 'timberDark', gutter = true, ice = 0.45 } = {}) {
    const half = depth / 2 + over, L = len + over * 2, run = Math.hypot(half, rise * half / (depth / 2)), pitch = Math.atan2(rise, depth / 2), top = y + rise;
    for (const s of [-1, 1]) this.turned(0, top, 0, s > 0 ? pitch : -pitch, 0, 0, f => {
      f.box(key, L, thick, run, 0, -thick / 2, s * run / 2);
      if (snow) f.snow(-L / 2 + 0.05, L / 2 - 0.05, s > 0 ? 0.05 : -run + 0.12, s > 0 ? run - 0.12 : -0.05, 0, snow, { cell: 1.1 });
      if (barge) for (const e of [-1, 1]) f.box(barge, 0.05, 0.26, run, e * (L / 2 + 0.02), -0.1, s * run / 2);
    });
    if (snow) this.snow(-L / 2 + 0.05, L / 2 - 0.05, -0.32, 0.32, top - 0.03, snow * 0.95, { cell: 1.1 }); else this.tube('darkSteel', [-L / 2, top + 0.02, 0], [L / 2, top + 0.02, 0], 0.07, 7);
    const eave = top - Math.sin(pitch) * run - thick * 0.9;
    for (const s of [-1, 1]) {
      const z = s * Math.cos(pitch) * run;
      if (gutter) this.tube('darkSteel', [-L / 2, eave + 0.02, z + s * 0.05], [L / 2, eave + 0.02, z + s * 0.05], 0.065, 6);
      if (ice) this.icicles([-L / 2, eave - 0.03, z + s * 0.06], [L / 2, eave - 0.03, z + s * 0.06], ice, 2.2);
    }
    return this;
  }
  /** The wall under a pitched roof's end: a triangle `depth` wide and `rise` high, `t` thick, its foot at y, standing at x. */
  gable(key, depth, rise, y, x, t = 0.3) { return this.prism(key, [[-depth / 2, 0], [depth / 2, 0], [0, rise]], t, g => { g.rotateY(Math.PI / 2); g.translate(x - t / 2, y, 0); }); }
  /** The same for a roof whose ridge runs along z: `w` wide across x, standing at z. */
  gableZ(key, w, rise, y, z, t = 0.3) { return this.prism(key, [[-w / 2, 0], [w / 2, 0], [0, rise]], t, g => g.translate(0, y, z - t / 2)); }
  /**
   * A window in a wall that faces +z at z = 0: a dark reveal, glass set back in it, glazing bars, a stone sill with snow, a lintel. `arch` rounds its head.
   */
  window(x, y, w, h, { frame = 'sash', sill = 'granite', bars = [2, 3], arch = false, lit = false, lintel = true, snow = true, deep = 0.10 } = {}) {
    const top = y + h / 2, bot = y - h / 2;
    if (this.far) { this.slab(frame, w + 0.16, h + 0.16, 0.05, x, y, 0.025); for (const s of bars[0] > 2 ? [-1, 0, 1] : [-1, 1]) this.slab('pane', w / (bars[0] > 2 ? 3 : 2) - 0.07, h - 0.05, 0.03, x + s * w / (bars[0] > 2 ? 3 : 4), y, 0.045); return this; }
    if (arch) {
      const pts = [[-w / 2, bot], [w / 2, bot], [w / 2, top - w / 2]]; for (let i = 1; i < 8; i++) { const a = Math.PI * i / 8; pts.push([Math.cos(a) * w / 2, top - w / 2 + Math.sin(a) * w / 2]); } pts.push([-w / 2, top - w / 2]);
      const big = pts.map(([a, b]) => [a * (1 + 0.24 / w), b > top - w / 2 ? top - w / 2 + (b - top + w / 2) * (1 + 0.24 / w) : b - (b === bot ? 0 : 0)]);
      this.prism(frame, big, deep, g => g.translate(x, 0, 0), [pts.slice().reverse()]);
      this.prism(lit ? 'lantern' : 'pane', pts, 0.02, g => g.translate(x, 0, 0.012));
    } else {
      for (const s of [-1, 1]) this.box(frame, 0.09, h + 0.1, deep, x + s * (w / 2), y, deep / 2);
      for (const s of [-1, 1]) this.box(frame, w, 0.09, deep, x, y + s * (h / 2), deep / 2);
      this.box(lit ? 'lantern' : 'pane', w, h, 0.02, x, y, 0.022, 0, 0, 0, 0);
    }
    for (let i = 1; i < bars[0]; i++) this.box(frame, 0.035, h - (arch ? w * 0.1 : 0), 0.035, x - w / 2 + w * i / bars[0], y - (arch ? w * 0.05 : 0), 0.045, 0, 0, 0, 0);
    for (let i = 1; i < bars[1]; i++) this.box(frame, w, 0.035, 0.035, x, bot + (arch ? h - w / 2 : h) * i / (arch ? bars[1] - 1 || 1 : bars[1]), 0.045, 0, 0, 0, 0);
    if (sill) { this.box(sill, w + 0.34, 0.12, deep + 0.12, x, bot - 0.1, (deep + 0.12) / 2); if (snow) this.snow(x - w / 2 - 0.15, x + w / 2 + 0.15, 0.01, deep + 0.12, bot - 0.045, 0.09, { cell: 0.5, over: 0.015 }); }
    if (sill && lintel && !arch) this.box(sill, w + 0.4, 0.2, deep + 0.03, x, top + 0.14, (deep + 0.03) / 2);
    return this;
  }
  /** A lamp: the glass that glows, and the mark the pool lights from. */
  lamp(group, x, y, z, { intensity = 5, distance = 13, w = 0.15, h = 0.24, glass = true } = {}) {
    if (glass) this.cyl('lantern', w / 2, w / 2, h, 8, x, y, z);
    const mark = new THREE.Object3D(); mark.position.set(x, y, z).applyMatrix4(this.m); mark.userData.lamp = { color: 0xe6a443, intensity, distance, decay: 1.6 };
    group.add(mark); this.ctx.lamps.push(mark);
    return this;
  }

  /* ------------------------------------------------ done */
  /**
   * Merge what was made into `group`, a mesh a material. `phys` as the overlap check reads it, or null for a structure of its own.
   */
  finish(group, name, { phys = null, shadow = true } = {}) {
    const { ctx } = this;
    for (const [key, geos] of this.buckets) {
      if (!geos.length) continue;
      const parts = phys ? null : [];
      if (parts) for (const g of geos) {
        const L = g.userData.line;
        if (!L) { g.computeBoundingBox(); parts.push(g.boundingBox.clone()); continue; }
        const [a, b, r] = L, n = Math.max(1, Math.min(60, Math.ceil(a.distanceTo(b) / 0.7)));
        for (let i = 0; i < n; i++) parts.push(new THREE.Box3().setFromPoints([a.clone().lerp(b, i / n), a.clone().lerp(b, (i + 1) / n)]).expandByScalar(r * 0.7));
      }
      // A world that draws its small parts only near by has to know them apart again (`quicklight/economy.js`).
      const cuts = ctx.keepParts ? geos.map(partCut) : null;
      const merged = mergeGeometries(geos, false);
      for (const g of geos) g.dispose();
      if (!merged) throw new Error(`${name}: ${key} did not merge`);
      merged.setAttribute('uv1', merged.attributes.uv);
      if (cuts) merged.userData.parts = cuts;
      ctx.own(merged);
      const mat = ctx.M[key]; if (!mat) throw new Error(`${name}: no material "${key}"`);
      const mesh = new THREE.Mesh(merged, mat);
      mesh.name = `${name}:${key}`;
      mesh.castShadow = Boolean(ctx.t4 && shadow && !mat.transparent && !CASTS_NONE.has(key));
      mesh.receiveShadow = Boolean(ctx.t4);
      mesh.userData.ownGeometry = merged;
      if (phys === 'ground') mesh.userData.probed = true;
      if (phys) mesh.userData.phys = phys; else (group.userData.partBoxes = group.userData.partBoxes || []).push(...parts);
      mesh.userData.noWeather = true;
      group.add(mesh);
    }
    this.buckets.clear();
    return group;
  }
}

/** What one part is in its merged mesh: how many vertices and indices are its, how thick and how long it is, and its line if it is a rod. */
function partCut(g) {
  const L = g.userData.line, n = { v: g.attributes.position.count, i: g.index ? g.index.count : 0, grid: g.userData.grid };
  if (L) return { ...n, thin: L[2] * 2, long: L[0].distanceTo(L[1]), line: L };
  if (!g.boundingBox) g.computeBoundingBox();
  const s = g.boundingBox.getSize(new THREE.Vector3()).toArray().sort((a, b) => a - b);
  return { ...n, thin: g.parameters?.tube ? g.parameters.tube * 2 : s[1], long: s[2] };
}

/**
 * One structure of its own, in the world's frame. `far`: seen from a hundred metres and more, so edges are not eased and a window is a pane with its frame.
 * `own`: it stays one object (it is hidden as one). Any other is baked, and its meshes are merged with its neighbours' (`consolidateStatic`).
 */
export function structure(ctx, name, build, { phys = null, shadow = true, seed = 1, colliders = [], far = false, own = false } = {}) {
  const g = new THREE.Group(); g.name = name;
  if (phys) g.userData.phys = phys;
  if (phys === 'ambient' || own) g.userData.noMerge = true;
  g.userData.colliders = colliders;
  const F = new Forge(ctx, seed);
  F.far = far;
  build(F, g);
  return F.finish(g, name, { phys, shadow });
}
