/**
 * touchstone/build.js — The verbs the old laboratory is built with: the harbour's forge (`mirrowen/forge.js`), and masonry over it: walls with their openings
 * left in them, sash windows, courses of slate, scanned things put down.
 */

import * as THREE from 'three';
import { Forge } from '../mirrowen/forge.js';
import { pieceGeometry } from './pictures.js';

export const PI = Math.PI;
/** A lamp's colours: the laboratories' white mantles, and the warm ones of the hall and the yard. */
export const MANTLE = 0xffe9cc, WARM = 0xffc98a;

export class Mason extends Forge {
  /** A scanned thing stood at (x, y, z). */
  put(name, x, y, z, turn = 0, { scale = 1, tilt = null } = {}) {
    const g = pieceGeometry(name); if (scale !== 1) g.scale(scale, scale, scale);
    if (tilt) { g.rotateX(tilt[0]).rotateZ(tilt[1]); g.computeBoundingBox(); g.translate(0, -g.boundingBox.min.y, 0); }
    if (turn) g.rotateY(turn); g.translate(x, y, z); return this.add('props', g);
  }
  /** A mark where a lamp burns; the world's pool gives it a real light (`lamp-pool.js`). */
  lamp(g, x, y, z, { intensity = 9, distance = 12, color = MANTLE, decay = 1.7 } = {}) {
    const m = new THREE.Object3D(); m.position.set(x, y, z).applyMatrix4(this.m); m.userData.lamp = { color, intensity, distance, decay }; m.userData.noMerge = true; g.add(m); this.ctx.lamps.push(m); return this;
  }
  /**
   * A straight wall along x from x0 to x1, y0 to y1, its thickness z0 to z1, with `holes` ({ a, b, lo, hi } along x and up) left open: piers between them,
   * an apron under each, its head over.
   */
  wall(key, x0, x1, y0, y1, z0, z1, holes = []) {
    let x = x0; const put = (a, b, c, d) => { if (b - a > 0.002 && d - c > 0.002) this.box(key, b - a, d - c, z1 - z0, (a + b) / 2, (c + d) / 2, (z0 + z1) / 2, 0, 0, 0, 0); };
    for (const h of [...holes].sort((p, q) => p.a - q.a)) { put(x, h.a, y0, y1); put(h.a, h.b, y0, h.lo); put(h.a, h.b, h.hi, y1); x = h.b; }
    put(x, x1, y0, y1); return this;
  }
  /**
   * A tall window in an opening `w` by `h` whose sill's middle is the origin; +z is outdoors, the wall runs from z = 0 (its inner face) to `deep`.
   * Painted frame, glazing bars, glass; a stone sill, jambs and lintel outside; an oak board inside.
   */
  sash(w, h, deep, { cols = 4, rows = 4, pane = 'pane', stone = 'dressed', light = true } = {}) {
    const z = deep * 0.5, f = 0.075, b = 0.032;
    for (const s of [-1, 1]) this.box('joinery', f, h, 0.11, s * (w / 2 - f / 2), h / 2, z, 0, 0, 0, 0.008);
    this.box('joinery', w - f * 2, f, 0.11, 0, h - f / 2, z, 0, 0, 0, 0.008); this.box('joinery', w - f * 2, f * 1.3, 0.13, 0, f * 0.65, z, 0, 0, 0, 0.01); this.box('joinery', w - f * 2, 0.06, 0.09, 0, h * 0.66, z, 0, 0, 0, 0.006);
    for (let i = 1; i < cols; i++) this.box('joinery', i * 2 === cols ? f : b, h - f * 2, 0.05, -w / 2 + w * i / cols, h / 2, z, 0, 0, 0, 0); for (let j = 1; j < rows; j++) if (Math.abs(j / rows - 0.66) > 0.1) this.box('joinery', w - f * 2, b, 0.045, 0, h * j / rows, z, 0, 0, 0, 0);
    if (light) { const g = new THREE.BoxGeometry(w - f, h - f, 0.006); g.translate(0, h / 2, z); this.add(pane, g); }
    if (stone) {
      this.box(stone, w + 0.5, 0.14, 0.2, 0, -0.07, deep + 0.04, 0, 0, 0, 0.015); this.box(stone, w + 0.6, 0.3, 0.07, 0, h + 0.15, deep + 0.034, 0, 0, 0, 0.012); this.box(stone, w + 0.72, 0.07, 0.15, 0, h + 0.335, deep + 0.074, 0, 0, 0, 0.012);
      for (const s of [-1, 1]) for (let i = 0, n = Math.round(h / 0.35); i < n; i++) this.box(stone, i % 2 ? 0.2 : 0.3, h / n - 0.006, 0.05, s * (w / 2 + (i % 2 ? 0.1 : 0.15)), h / n * (i + 0.5), deep + 0.024, 0, 0, 0, 0.008);
    }
    this.box('oak', w + 0.16, 0.04, 0.2, 0, -0.02, -0.08, 0, 0, 0, 0.008); return this;
  }
  /** A pitched plane of slate from its eaves line a-b up to c-d, its courses running along the eaves, `t` thick. */
  pitch(key, a, b, c, d, t = 0.07) {
    const V = p => new THREE.Vector3(...p), A = V(a), B = V(b), C = V(c), D = V(d), along = B.clone().sub(A), up = C.clone().sub(A), L = along.length(), H = up.length(), n = along.clone().cross(up).normalize(); if (n.y < 0) n.negate();
    const g = new THREE.BufferGeometry(), P = [], U = [], I = [], N = [], low = n.clone().multiplyScalar(-t);
    const quad = (q, uv, m) => { const k = P.length / 3; q.forEach((v, i) => { P.push(v.x, v.y, v.z); N.push(m.x, m.y, m.z); U.push(...uv[i]); }); const w = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0])).dot(m) > 0; I.push(...(w ? [k, k + 1, k + 2, k + 2, k + 1, k + 3] : [k, k + 2, k + 1, k + 2, k + 3, k + 1])); };
    quad([A, B, C, D], [[0, 0], [L, 0], [0, H], [L, H]], n); quad([A, B, C, D].map(v => v.clone().add(low)), [[0, 0], [L, 0], [0, H], [L, H]], n.clone().negate()); quad([A, B, A.clone().add(low), B.clone().add(low)], [[0, 0], [L, 0], [0, t], [L, t]], up.clone().negate().normalize());
    for (const [p, q, s] of [[A, C, -1], [B, D, 1]]) quad([p, q, p.clone().add(low), q.clone().add(low)], [[0, 0], [H, 0], [0, t], [H, t]], along.clone().normalize().multiplyScalar(s));
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return this.add(key, g);
  }
  /** A moulded run from a to b (level, along x or z): a fillet, a bead and a fillet, standing out `out` from its back. */
  cornice(key, a, b, h, out, toward) {
    for (const [k, y, o] of [[0.45, 0.225, 0.55], [0.3, 0.6, 0.8], [0.25, 0.875, 1]]) { const d = out * o; this.beam(key, [a[0] + toward[0] * d / 2, a[1] + h * (y), a[2] + toward[1] * d / 2], [b[0] + toward[0] * d / 2, b[1] + h * y, b[2] + toward[1] * d / 2], d, h * k); }
    return this;
  }
  /** A board of painted words, facing +z. */
  get own() { return this.ctx.own; }
}

/** One structure in the world's frame, its meshes merged by material. `phys` as in `mirrowen/forge.js`; `own` keeps it one thing that can be hidden. */
export function structure(ctx, name, build, { phys = null, seed = 1, own = false, shadow = true } = {}) {
  const g = new THREE.Group(); g.name = name; if (phys) g.userData.phys = phys; if (own) g.userData.noMerge = true;
  const F = new Mason(ctx, seed); build(F, g); return F.finish(g, name, { phys, shadow });
}
