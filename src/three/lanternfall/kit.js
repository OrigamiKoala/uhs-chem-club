/**
 * lanternfall/kit.js — Geometry by the bucket: Lanternfall's ground and room shells are built as many small pieces
 * and drawn as one mesh per material.
 *
 * A `Buckets` collects geometries under a material key, each already placed in the frame it is built in, and `build`
 * merges each bucket into one mesh. Pieces with vertex colours go in buckets of their own (a merge needs every piece to
 * carry the same attributes). Shells and ground are `phys: 'ground'`: they are the land and the rock, not props, so the
 * world's bake leaves them alone and they arrive merged.
 */

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const UP = new THREE.Vector3(0, 1, 0);
const ZED = new THREE.Vector3(0, 0, 1);

/** Seeded 3D value noise in [0, 1]: smooth, the same at the same point every build. */
function hash3(x, y, z, s) {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(z | 0, 0x1b873593) ^ Math.imul(s | 0, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
function noise3(x, y, z, s) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t;
  const c = (dx, dy, dz) => hash3(ix + dx, iy + dy, iz + dz, s);
  return L(
    L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
    L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
}

/**
 * A slab or block as it lies in nature, not as a box is cut: its edges rounded off, its faces worn uneven, chipped at
 * the corners, optionally tapering toward its top. Seeded, so every build draws the same piece.
 *
 * EVERY VERTEX ONLY EVER MOVES INWARD. The piece is the box `sx, sy, sz` with material taken away and never added, so
 * swapping a box for a chunk of the same size cannot open a new overlap or reach into a bay.
 *
 * @param {{ seed?: number, round?: number, wear?: number, chip?: number, taper?: number, cell?: number }} o
 *   round: edge radius as a fraction of the half-thickness; wear: how deep (m) the faces are worn at most;
 *   chip: how deep (m) a corner may be broken; taper: how much narrower the top is (fraction); cell: grid size (m)
 */
export function chunkGeometry(sx, sy, sz, { seed = 1, round = 0.45, wear = 0.04, chip = 0, taper = 0, cell = 0.45 } = {}) {
  const seg = v => Math.max(1, Math.min(24, Math.round(v / cell)));
  const g = new THREE.BoxGeometry(sx, sy, sz, seg(sx) + 1, seg(sy) + 1, seg(sz) + 1);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  const hx = sx / 2, hy = sy / 2, hz = sz / 2;
  const rad = Math.max(0.005, Math.min(hx, hy, hz) * round);
  const pos = g.attributes.position;
  const f = 1 / Math.max(0.35, Math.min(sx, sy, sz) * 0.9);
  const cl = (v, h) => Math.max(-h + rad, Math.min(h - rad, v));
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    // Round: the point on a box shrunk by `rad`, pushed back out by `rad` toward where it was.
    const ix = cl(x, hx), iy = cl(y, hy), iz = cl(z, hz);
    let dx = x - ix, dy = y - iy, dz = z - iz;
    const len = Math.hypot(dx, dy, dz) || 1;
    dx /= len; dy /= len; dz /= len;
    x = ix + dx * rad; y = iy + dy * rad; z = iz + dz * rad;
    // Wear the faces in, two octaves; break the corners deeper.
    const n = 0.65 * noise3(x * f * 1.7, y * f * 1.7, z * f * 1.7, seed) + 0.35 * noise3(x * f * 4.1, y * f * 4.1, z * f * 4.1, seed + 7);
    const corner = Math.max(0, (Math.abs(x) / hx + Math.abs(y) / hy + Math.abs(z) / hz - 2.2) / 0.8);
    const chipD = chip * corner * noise3(x * f * 2.3 + 9, y * f * 2.3, z * f * 2.3, seed + 13);
    const d = wear * n + chipD;
    x -= dx * d; y -= dy * d; z -= dz * d;
    // Taper toward the top (inward only).
    if (taper > 0) {
      const t = 1 - taper * (y + hy) / sy;
      x *= t; z *= t;
    }
    pos.setXYZ(i, x, y, z);
  }
  const welded = mergeVertices(g, 1e-4);
  g.dispose();
  welded.computeVertexNormals();
  return welded;
}

/**
 * How far a broken face stands back at (u, v), 0 to 1: the plane is split into blocks (about one a unit), each broken off at its own depth and
 * its own slant, with a crack between it and the next.
 */
export function facets(u, v, seed) {
  const iu = Math.floor(u), iv = Math.floor(v);
  let d1 = 9, d2 = 9, a = 0, b = 0, c = 0, du = 0, dv = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const x = iu + i, y = iv + j, px = x + 0.15 + 0.7 * hash3(x, y, 1, seed), py = y + 0.15 + 0.7 * hash3(x, y, 2, seed);
    const d = Math.hypot(u - px, v - py);
    if (d < d1) { d2 = d1; d1 = d; a = hash3(x, y, 3, seed); b = hash3(x, y, 4, seed) - 0.5; c = hash3(x, y, 5, seed) - 0.5; du = u - px; dv = v - py; } else if (d < d2) d2 = d;
  }
  const crack = Math.max(0, 1 - (d2 - d1) / 0.12);
  return Math.max(0, Math.min(1, a * 0.62 + 0.15 + b * du * 0.9 + c * dv * 0.7 + crack * crack * 0.25));
}

/**
 * A plate of ice as it breaks: flat above and below, five to eight straight edges, each broken through at its own slant. Seeded. It lies inside
 * the box `sx, sy, sz`, centred on the origin; every face keeps its own flat normal.
 */
export function slabGeometry(sx, sy, sz, seed = 1) {
  const r = rng(seed * 7919 + 17), n = 5 + Math.floor(r() * 4), top = [], bot = [];
  const a0 = r() * 6.28;
  for (let i = 0; i < n; i++) {
    const a = a0 + (i + (r() - 0.5) * 0.7) / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    // Out to the box's own edge, then broken back.
    const m = 1 / Math.max(Math.abs(c), Math.abs(s)), k = m * (0.72 + 0.26 * r()), lean = 0.86 + 0.14 * r(), t = r() < 0.5;
    top.push([c * k * (t ? lean : 1) * sx / 2, sy / 2 * (1 - 0.16 * r()), s * k * (t ? lean : 1) * sz / 2]);
    bot.push([c * k * (t ? 1 : lean) * sx / 2, -sy / 2, s * k * (t ? 1 : lean) * sz / 2]);
  }
  const pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c);
  const mid = l => [0, 1, 2].map(i => l.reduce((q, p) => q + p[i], 0) / n), T = mid(top), B = mid(bot);
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(T, top[j], top[i]); tri(B, bot[i], bot[j]);
    // The broken edge, bowed at half its height.
    const e = [0, 1, 2].map(q => (top[i][q] + top[j][q] + bot[i][q] + bot[j][q]) / 4 * (q === 1 ? 1 : 0.95 + 0.05 * r()));
    tri(top[i], top[j], e); tri(top[j], bot[j], e); tri(bot[j], bot[i], e); tri(bot[i], top[i], e);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** A seeded random in [0, 1). */
export function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Lines from `a` to `b` about `step` apart, with one on each of `at` that lies between them. */
export function linesOver(a, b, step, at = []) {
  const marks = [a, ...at.filter(v => v > a + 1e-3 && v < b - 1e-3).sort((p, q) => p - q), b], out = [a];
  for (let i = 1; i < marks.length; i++) {
    const n = Math.max(1, Math.round((marks[i] - marks[i - 1]) / step));
    for (let k = 1; k <= n; k++) out.push(marks[i - 1] + (marks[i] - marks[i - 1]) * k / n);
  }
  return out;
}

/** A box with its edges worn round, as steel sheet, sawn timber and cast blocks have them. Thin and tiny pieces stay plain. */
export function wornBox(sx, sy, sz) {
  const least = Math.min(sx, sy, sz);
  return least < 0.035 || Math.max(sx, sy, sz) < 0.12 ? new THREE.BoxGeometry(sx, sy, sz) : new RoundedBoxGeometry(sx, sy, sz, 1, Math.min(0.018, least * 0.16));
}

/** Give every vertex of `geo` the colour `[r, g, b]` (0..1), or the colour `fn(x, y, z)` returns. */
export function paint(geo, col) {
  const p = geo.attributes.position;
  const c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const v = typeof col === 'function' ? col(p.getX(i), p.getY(i), p.getZ(i)) : col;
    c[i * 3] = v[0]; c[i * 3 + 1] = v[1]; c[i * 3 + 2] = v[2];
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}

export class Buckets {
  constructor() { this.map = new Map(); }

  add(key, geo) {
    const g = geo.index ? geo : geo;
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    let arr = this.map.get(key);
    if (!arr) { arr = []; this.map.set(key, arr); }
    arr.push(g.index ? g.toNonIndexed() : g);
    return g;
  }

  /** A box of size `s` at `p`, turned by Euler `r`. */
  box(key, s, p, r = null) {
    const g = wornBox(s[0], s[1], s[2]);
    if (r) g.rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]);
    g.translate(p[0], p[1], p[2]);
    return this.add(key, g);
  }

  /**
   * A worn, rounded block in place of a box of size `s` at `p`, turned by Euler `r` (`chunkGeometry`). It lies inside
   * the box it replaces. Seeded from `o.seed`, or from this bucket's own running count.
   */
  chunk(key, s, p, r = null, o = {}) {
    this.chunks = (this.chunks || 0) + 1;
    const g = chunkGeometry(s[0], s[1], s[2], { seed: 977 + this.chunks * 31, ...o });
    if (r) g.rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]);
    g.translate(p[0], p[1], p[2]);
    return this.add(key, g);
  }

  /** A plate of broken ice inside a box of size `s` at `p`, turned by Euler `r` (`slabGeometry`). */
  slab(key, s, p, r = null, seed = null) {
    this.chunks = (this.chunks || 0) + 1;
    const g = slabGeometry(s[0], s[1], s[2], seed ?? 311 + this.chunks * 7);
    if (r) g.rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]);
    g.translate(p[0], p[1], p[2]);
    return this.add(key, g);
  }

  /** A cylinder (radii `rt`, `rb`, height `h`, `seg` sides) at `p`, turned by Euler `r`. */
  cyl(key, rt, rb, h, seg, p, r = null) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg);
    if (r) g.rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]);
    g.translate(p[0], p[1], p[2]);
    return this.add(key, g);
  }

  /** A rod of radius `r` from `a` to `b`. */
  rod(key, a, b, r, seg = 6) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    if (len < 0.01) return null;
    const g = new THREE.CylinderGeometry(r, r, len, seg);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, vb.clone().sub(va).normalize()));
    const m = va.add(vb).multiplyScalar(0.5);
    g.translate(m.x, m.y, m.z);
    return this.add(key, g);
  }

  /** A beam `w` wide and `h` deep from `a` to `b`, its depth kept vertical. */
  beam(key, a, b, w, h) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const d = vb.clone().sub(va);
    const len = d.length();
    if (len < 0.01) return null;
    const g = new THREE.BoxGeometry(w, h, len);
    const yaw = Math.atan2(d.x, d.z), pitch = -Math.asin(d.y / len);
    g.rotateX(pitch).rotateY(yaw);
    const m = va.add(vb).multiplyScalar(0.5);
    g.translate(m.x, m.y, m.z);
    return this.add(key, g);
  }

  /**
   * A sheet: a grid of `nu` x `nv` quads from `fn(u, v) -> [x, y, z]` (u, v in 0..1), its front the side the
   * winding faces. `col(x, y, z)` paints it; a quad `skip(u, v, [x, y, z])` is true for (at its middle) is left out.
   */
  sheet(key, nu, nv, fn, col = null, skip = null) {
    const even = n => Array.from({ length: n + 1 }, (_, i) => i / n);
    return this.grid(key, even(nu), even(nv), fn, col, skip);
  }

  /** A sheet over the lines `us` and `vs` (any values, in order): `fn` and `skip` are handed them as they are. `flat`: every quad its own flat face. */
  grid(key, us, vs, fn, col = null, skip = null, flat = false) {
    const pos = [], uv = [], idx = [], nu = us.length - 1, nv = vs.length - 1;
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const p = fn(us[i], vs[j]);
        pos.push(p[0], p[1], p[2]);
        uv.push(i / nu, j / nv);
      }
    }
    const W = nu + 1;
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const um = (us[i] + us[i + 1]) / 2, vm = (vs[j] + vs[j + 1]) / 2;
        if (skip && skip(um, vm, fn(um, vm))) continue;
        const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    }
    let g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    if (flat) g = g.toNonIndexed();
    g.computeVertexNormals();
    if (col) paint(g, col);
    return this.add(key, g);
  }

  /**
   * Merge every bucket into one mesh per material (`M[key]`) under one group. `cell`: one mesh for each square of that many metres instead, so
   * what is behind the eye is not drawn. `shadows`: true, false, or a test of the material's key.
   */
  build(M, name, { phys = 'ground', shadows = false, cell = 0 } = {}) {
    const group = new THREE.Group();
    group.name = name;
    if (phys) group.userData.phys = phys;
    group.userData.noWeather = true;
    for (const [key, geos] of this.map) {
      const mat = M[key];
      if (!mat) throw new Error(`no material "${key}" for ${name}`);
      const withColour = geos.filter(g => g.attributes.color), without = geos.filter(g => !g.attributes.color);
      for (const set of [withColour, without].flatMap(l => (cell ? bySquare(l, cell) : [l]))) {
        if (!set.length) continue;
        const merged = mergeGeometries(set, false);
        const coloured = Boolean(merged.attributes.color);
        for (const g of set) g.dispose();
        merged.computeBoundingBox();
        merged.computeBoundingSphere();
        const m = new THREE.Mesh(merged, coloured ? colourVariant(M, key) : mat);
        m.name = `${name}-${key}`;
        m.castShadow = typeof shadows === 'function' ? shadows(key) : shadows;
        m.receiveShadow = true;
        m.userData.ownGeometry = merged;
        group.add(m);
      }
    }
    return group;
  }
}

/** Pieces by the square of `cell` metres their middle is in. */
function bySquare(list, cell) {
  const by = new Map();
  for (const g of list) {
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox, k = `${Math.floor((b.min.x + b.max.x) / 2 / cell)},${Math.floor((b.min.z + b.max.z) / 2 / cell)}`;
    if (!by.has(k)) by.set(k, []);
    by.get(k).push(g);
  }
  return [...by.values()];
}

/** `geo` with its corners drawn together on a grid of `n` cells along its longest side: the same body in far fewer triangles, for a distance. */
export function coarse(geo, n) {
  const p = geo.attributes.position, idx = geo.index;
  geo.computeBoundingBox();
  const size = geo.boundingBox.getSize(new THREE.Vector3()), min = geo.boundingBox.min, c = Math.max(size.x, size.y, size.z) / n;
  const cells = new Map(), at = new Int32Array(p.count), sum = [];
  for (let i = 0; i < p.count; i++) {
    const k = [p.getX(i) - min.x, p.getY(i) - min.y, p.getZ(i) - min.z].map(v => Math.round(v / c)).join();
    if (!cells.has(k)) { cells.set(k, sum.length); sum.push([0, 0, 0, 0]); }
    const s = sum[at[i] = cells.get(k)];
    s[0] += p.getX(i); s[1] += p.getY(i); s[2] += p.getZ(i); s[3]++;
  }
  const out = [], seen = new Set();
  for (let i = 0; i < idx.count; i += 3) {
    const t = [at[idx.getX(i)], at[idx.getX(i + 1)], at[idx.getX(i + 2)]];
    if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue;
    const k = [...t].sort((a, b) => a - b).join();
    if (!seen.has(k)) { seen.add(k); out.push(...t); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(sum.flatMap(s => [s[0] / s[3], s[1] / s[3], s[2] / s[3]]), 3));
  g.setIndex(out);
  g.computeVertexNormals();
  return g;
}

/** The vertex-coloured twin of a material, made once and kept on `M`. */
function colourVariant(M, key) {
  const k = `${key}__vc`;
  if (!M[k]) {
    M[k] = M[key].clone();
    M[k].vertexColors = true;
    M.__made = M.__made || [];
    M.__made.push(M[k]);
  }
  return M[k];
}

export { UP, ZED };
