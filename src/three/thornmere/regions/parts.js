/**
 * thornmere/regions/parts.js — Small builders the regions share.
 */

import * as THREE from 'three';
import { ROOM } from '../site-plan.js';
import { trunkGeometry } from '../trunk.js';

const CZ = ROOM.cz;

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

/** A round log between two points of a room, bark on, cut ends showing. */
export const log = (k, g, a, b, r, mat, seed, cols = 12, rows = 8) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const m = k.add(g, trunkGeometry(r * 0.92, r, va.distanceTo(vb), { seed, flare: 0, cols, rows, depth: 0.05, bottom: true }), mat, [0, 0, 0]);
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
  return m;
};
/** Colliders along a straight wall from `a` to `b` in the room's plan. */
export const wall = (h, [ax, az], [bx, bz], r = 0.45) => { const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / (r * 1.3))); for (let i = 0; i <= n; i++) h.colliders.push({ lx: ax + (bx - ax) * i / n, lz: az + (bz - az) * i / n, r }); };

/**
 * A roof of `n` boards fanned round the room's middle: from radius `r0` at height `y0` down to `r1` at `y1`, each board a slab `t` thick, its
 * edges lapped over the next.
 */
export function fanRoof(k, g, { n, r0, r1, y0, y1, t = 0.12, mats, turn = 0, cz = CZ }) {
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * Math.PI * 2, da = Math.PI / n * 1.04, lift = (i % 2) * 0.05;
    const pos = [], uv = [], idx = [];
    const P = (r, s, y) => { const q = a + s * da; const f = Math.cos(da); return [Math.sin(q) * r / f, y + lift, cz + Math.cos(q) * r / f]; };
    const top = [P(r0, -1, y0), P(r0, 1, y0), P(r1, 1, y1), P(r1, -1, y1)];
    const bot = top.map(([x, y, z]) => [x, y - t, z]);
    const L = Math.hypot(r1 - r0, y1 - y0);
    const quad = (q, w, h) => { const b = pos.length / 3; for (const p of q) pos.push(...p); uv.push(0, 0, w, 0, w, h, 0, h); idx.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    quad(top, 2 * r1 * da, L); quad([bot[1], bot[0], bot[3], bot[2]], 2 * r1 * da, L);
    quad([top[1], bot[1], bot[2], top[2]], t, L); quad([bot[0], top[0], top[3], bot[3]], t, L); quad([top[2], bot[2], bot[3], top[3]].map((p, j, q) => q[(j + 1) % 4]), t, 2 * r1 * da); quad([top[0], bot[0], bot[1], top[1]], t, 1);
    k.add(g, mesh(pos, uv, idx), mats[i % mats.length], [0, 0, 0]);
  }
}

/** How far (u, v) is from the straight line between `a` and `b`. */
export const segD = (u, v, a, b) => { const du = b[0] - a[0], dv = b[1] - a[1], t = Math.max(0, Math.min(1, ((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv || 1))); return Math.hypot(u - a[0] - du * t, v - a[1] - dv * t); };

const SEAM = 0.122, BOARD = 0.2227;
/**
 * A board that follows two edges: `A` and `B` are its long edges, point for point ([x, y, z]), and it is `t` thick away from its upper face
 * (the side A to B turns up from). Its uvs lie on one board of the planks photo, the grain running along it.
 */
export function bentBoard(A, B, t, seed = 1) {
  const pos = [], uv = [], idx = [], n = A.length, u0 = SEAM + BOARD * (Math.floor(Math.abs(Math.sin(seed * 12.9898) * 43758.5) % 9) + 0.02), u1 = u0 + BOARD * 0.96;
  const a = A.map(p => new THREE.Vector3(...p)), b = B.map(p => new THREE.Vector3(...p)), v0 = (seed * 0.37) % 5;
  const down = a.map((p, i) => { const along = a[Math.min(n - 1, i + 1)].clone().sub(a[Math.max(0, i - 1)]), over = b[i].clone().sub(p); return along.cross(over).normalize().multiplyScalar(t); });
  let run = 0; const at = a.map((p, i) => (run += i ? p.distanceTo(a[i - 1]) : 0));
  const strip = (P, Q, ua, ub) => {
    const k = pos.length / 3;
    for (let i = 0; i < n; i++) { pos.push(P[i].x, P[i].y, P[i].z, Q[i].x, Q[i].y, Q[i].z); uv.push(ua, at[i] + v0, ub, at[i] + v0); }
    for (let i = 0; i < n - 1; i++) { const q = k + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
  };
  const a2 = a.map((p, i) => p.clone().add(down[i])), b2 = b.map((p, i) => p.clone().add(down[i]));
  strip(a, b, u0, u1); strip(b2, a2, u0, u1); strip(a2, a, u0, u0 + 0.03); strip(b, b2, u0, u0 + 0.03);
  for (const i of [0, n - 1]) { const k = pos.length / 3, q = i ? [a[i], b[i], b2[i], a2[i]] : [b[i], a[i], a2[i], b2[i]]; for (const p of q) pos.push(p.x, p.y, p.z); uv.push(u0, v0, u1, v0, u1, v0 + t, u0, v0 + t); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  return mesh(pos, uv, idx);
}

/** A squared timber `w` across and `d` deep swept along a curve lying in one plane; `side` is the way square to that plane. */
export function bentBeam(points, w, d, side, seed = 1) {
  const S = new THREE.Vector3(...side).normalize(), P = points.map(p => new THREE.Vector3(...p)), n = P.length;
  const up = P.map((p, i) => P[Math.min(n - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).cross(S).normalize());
  const corner = (i, x, y) => P[i].clone().addScaledVector(S, x * w / 2).addScaledVector(up[i], y * d / 2);
  const pos = [], uv = [], idx = [], u0 = SEAM + BOARD * (Math.floor(Math.abs(Math.sin(seed * 78.233) * 43758.5) % 9) + 0.02), v0 = (seed * 0.61) % 5;
  let run = 0; const at = P.map((p, i) => (run += i ? p.distanceTo(P[i - 1]) : 0));
  const C = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  for (let f = 0; f < 4; f++) {
    const [x0, y0] = C[f], [x1, y1] = C[(f + 1) % 4], k = pos.length / 3;
    for (let i = 0; i < n; i++) { for (const [q, u] of [[corner(i, x0, y0), u0], [corner(i, x1, y1), u0 + BOARD * 0.96]]) { pos.push(q.x, q.y, q.z); uv.push(u, at[i] + v0); } }
    for (let i = 0; i < n - 1; i++) { const q = k + i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  for (const i of [0, n - 1]) { const k = pos.length / 3; for (const [x, y] of C) { const q = corner(i, x, y); pos.push(q.x, q.y, q.z); uv.push(u0 + (x + 1) * w / 4, v0 + (y + 1) * d / 4); } idx.push(...(i ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3])); }
  return mesh(pos, uv, idx);
}

/** The mirror image of a shape across the plane x = 0: its faces wound again so that they still look outward. */
export function mirrored(geo) {
  const g = geo.clone().scale(-1, 1, 1), i = g.index;
  for (let k = 0; k < i.count; k += 3) { const q = i.getX(k + 1); i.setX(k + 1, i.getX(k + 2)); i.setX(k + 2, q); }
  const n = geo.attributes.normal, N = g.attributes.normal;
  for (let k = 0; k < n.count; k++) N.setXYZ(k, -n.getX(k), n.getY(k), n.getZ(k));
  return g;
}

/** A rope from `a` to `b`, hanging `sag` metres below the straight line at its middle. */
export function ropeGeometry(a, b, r, sag, { steps = 10, seg = 5 } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), pts = [];
  for (let i = 0; i <= steps; i++) { const t = i / steps, p = A.clone().lerp(B, t); p.y -= sag * 4 * t * (1 - t); pts.push(p); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), steps, r, seg);
}
