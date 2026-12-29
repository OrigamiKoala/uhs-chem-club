/**
 * scan/pile.js — Growing arrays that many parts are laid into and come out as one mesh, near (as built) or plain (rods with few sides, turned parts at
 * half their facets). What the photographed worlds' own `economy.js` files are made with.
 */

import * as THREE from 'three';

const V = new THREE.Vector3(), N = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

/**
 * A list of numbers that grows, kept as the numbers will be sent. A plain list holds each in eight bytes, not four, and a refinery's worth of them
 * was more than a gigabyte while it was being built: more than a phone's browser is given.
 */
class Grow {
  constructor(Kind) { this.a = new Kind(384); this.n = 0; }
  room(k) { if (this.n + k > this.a.length) { const b = new this.a.constructor(Math.max(this.n + k, Math.ceil(this.a.length * 1.5))); b.set(this.a.subarray(0, this.n)); this.a = b; } }
  two(x, y) { this.room(2); this.a[this.n++] = x; this.a[this.n++] = y; }
  three(x, y, z) { this.room(3); this.a[this.n++] = x; this.a[this.n++] = y; this.a[this.n++] = z; }
  /** The numbers at their own length, as `Kind`; the list is empty after. */
  out(Kind = this.a.constructor) { const r = Kind === this.a.constructor ? this.a.slice(0, this.n) : new Kind(this.a.subarray(0, this.n)); this.a = new this.a.constructor(0); this.n = 0; return r; }
}

/**
 * For a world being joined up: `spend(g)` when one of the meshes wearing `g` has been laid into the piles. With the last of them its numbers are let
 * go, so the loose shapes and the joined ones do not both stand in memory whole.
 */
export function spender(scene) {
  const users = new Map();
  scene.traverse(o => { if (o.geometry) users.set(o.geometry, (users.get(o.geometry) || 0) + 1); });
  return g => {
    const n = (users.get(g) || 1) - 1; users.set(g, n);
    if (n > 0) return;
    g.dispose(); for (const k of Object.keys(g.attributes)) g.deleteAttribute(k); g.setIndex(null); g.userData.parts = null;
  };
}

/** Growing arrays for one merged mesh. */
export class Pile {
  constructor() { this.pos = new Grow(Float32Array); this.nor = new Grow(Float32Array); this.uv = new Grow(Float32Array); this.col = new Grow(Float32Array); this.rm = new Grow(Float32Array); this.idx = new Grow(Uint32Array); this.n = 0; }
  /** Vertices [v0, v0 + vn) and indices [i0, i0 + in) of `g`, moved by `m`, in coat `c`. */
  take(g, v0, vn, i0, inn, m, nm, c) {
    const P = g.attributes.position, Q = g.attributes.normal, U = g.attributes.uv, at = this.n - v0;
    for (let k = v0; k < v0 + vn; k++) {
      V.fromBufferAttribute(P, k).applyMatrix4(m); N.fromBufferAttribute(Q, k).applyMatrix3(nm).normalize();
      this.pos.three(V.x, V.y, V.z); this.nor.three(N.x, N.y, N.z); this.uv.two(U.getX(k), U.getY(k));
      if (c) { this.col.three(c.r, c.g, c.b); if (c.rm) this.rm.two(c.rm[0], c.rm[1]); }
    }
    const idx = this.idx; idx.room(g.index ? inn : vn);
    if (g.index) { const I = g.index.array; for (let k = i0; k < i0 + inn; k++) idx.a[idx.n++] = I[k] + at; } else for (let k = 0; k < vn; k++) idx.a[idx.n++] = this.n + k;
    this.n += vn;
  }
  /** A rod from a to b, plain: few sides, and closed only when it is a disc. */
  rod(a, b, r, m, nm, c, sides = r > 0.24 ? 10 : r > 0.11 ? 7 : 5) {
    const A = a.clone().applyMatrix4(m), D = b.clone().applyMatrix4(m).sub(A), l = D.length(), s = sides, base = this.n; if (l < 1e-5) return; D.divideScalar(l);
    const X = new THREE.Vector3().crossVectors(D, Math.abs(D.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : UP).normalize(), Y = new THREE.Vector3().crossVectors(D, X), put = (p, n, u, v) => { this.pos.three(p.x, p.y, p.z); this.nor.three(n.x, n.y, n.z); this.uv.two(u, v); if (c) { this.col.three(c.r, c.g, c.b); if (c.rm) this.rm.two(c.rm[0], c.rm[1]); } this.n++; };
    for (let e = 0; e < 2; e++) for (let i = 0; i <= s; i++) { const t = i / s * Math.PI * 2; N.copy(X).multiplyScalar(Math.cos(t)).addScaledVector(Y, Math.sin(t)); V.copy(A).addScaledVector(D, e * l).addScaledVector(N, r); put(V, N, t * r, e * l); }
    for (let i = 0; i < s; i++) { const k = base + i, q = k + s + 1; this.idx.three(k, k + 1, q); this.idx.three(k + 1, q + 1, q); }
    if (l < r * 5) for (let e = 0; e < 2; e++) { const at = this.n, d = D.clone().multiplyScalar(e ? 1 : -1); for (let i = 0; i < s; i++) { const t = i / s * Math.PI * 2; V.copy(A).addScaledVector(D, e * l).addScaledVector(X, Math.cos(t) * r).addScaledVector(Y, Math.sin(t) * r); put(V, d, Math.cos(t) * r, Math.sin(t) * r); } for (let i = 1; i < s - 1; i++) e ? this.idx.three(at, at + i, at + i + 1) : this.idx.three(at, at + i + 1, at + i); }
  }
  /** A turned or bent part laid out as rows of a grid, at every second facet round it. `around` is the axis (0 rows, 1 columns) its facets run along. */
  sparse(g, v0, [rows, cols, around], m, nm, c) {
    const n = around ? cols : rows, keep = []; for (let k = 0; k < n; k += 2) keep.push(k); if (keep.at(-1) !== n - 1) keep.push(n - 1);
    const R = around ? Array.from({ length: rows }, (_, i) => i) : keep, C = around ? keep : Array.from({ length: cols }, (_, i) => i), base = this.n;
    for (const i of R) for (const j of C) this.take(g, v0 + i * cols + j, 1, 0, 0, m, nm, c);
    this.idx.n -= g.index ? 0 : R.length * C.length;
    const w = C.length, at = (k, a) => V.fromArray(a.a, k * 3).clone(); let turn = 0;
    for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j + 1 < w; j++) {
      const a = base + i * w + j, b = a + 1, d = a + w, e = d + 1;
      if (!turn) { const A = at(a, this.pos), f = at(b, this.pos).sub(A).cross(at(d, this.pos).sub(A)); if (f.length() > 1e-6) turn = Math.sign(f.dot(at(a, this.nor))) || 0; }
      if (turn < 0) { this.idx.three(a, d, b); this.idx.three(b, d, e); } else { this.idx.three(a, b, d); this.idx.three(b, e, d); }
    }
  }
  mesh(mat, name, own) {
    const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.BufferAttribute(a.out(), n));
    f('position', this.pos, 3); f('normal', this.nor, 3); f('uv', this.uv, 2); g.setAttribute('uv1', g.attributes.uv); if (this.col.n) f('color', this.col, 3); if (this.rm.n) f('rm', this.rm, 2);
    g.setIndex(new THREE.BufferAttribute(this.idx.out(this.n > 65535 ? Uint32Array : Uint16Array), 1)); g.computeBoundingSphere(); own(g);
    const m = new THREE.Mesh(g, mat); m.name = name; m.receiveShadow = true; m.userData.noWeather = true; m.userData.noMerge = true; m.userData.redrawn = true; m.userData.ownGeometry = g;
    return m;
  }
}
