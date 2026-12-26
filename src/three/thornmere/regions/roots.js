/**
 * thornmere/regions/roots.js — The shapes the Root Rings are built from: a root that bends, blades, forks and breaks; a sheet or a stave of
 * wood bent to any curve; a hoop. Pure geometry, seeded, uvs in metres.
 */

import * as THREE from 'three';
import { noise3 } from '../../ember/kit.js';
import { furrow } from '../trunk.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const UP = new THREE.Vector3(0, 1, 0);

function pack(pos, uv, idx, col = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/**
 * One root along `points` ([x, y, z], the thick end first). `r`: its radius at each point. `blade`: how much taller than wide it stands where it
 * runs along the ground (a buttress is a blade, not a pipe). `torn`: metres of splinter at the first end, where it broke; 0 leaves that end
 * buried in something. `soil` [y, y]: black and soaked below the first height, dry above the second.
 */
export function sinew(points, r, { seed = 1, seg = 10, steps = 16, blade = 0.5, torn = 0, soil = null, tone = 1, knots = 0.16 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'centripetal');
  const n = points.length - 1, rad = t => { const x = Math.min(n - 1e-6, t * n), j = Math.floor(x), f = x - j; return r[j] + (r[j + 1] - r[j]) * f; };
  const pos = [], uv = [], col = [], idx = [], W = seg + 1;
  const P = Array.from({ length: steps + 1 }, (_, j) => curve.getPoint(j / steps));
  const T = new THREE.Vector3(), N = new THREE.Vector3(1, 0.03, 0), B = new THREE.Vector3(), U = new THREE.Vector3(), q = new THREE.Vector3(), wide = Math.max(...r);
  let along = seed * 0.37 % 4;
  for (let j = 0; j <= steps; j++) {
    const t = j / steps, k = rad(t);
    T.subVectors(P[Math.min(j + 1, steps)], P[Math.max(j - 1, 0)]).normalize();
    N.addScaledVector(T, -N.dot(T)); if (N.lengthSq() < 1e-4) N.set(0, 0.03, 1).addScaledVector(T, -T.z); N.normalize(); B.crossVectors(T, N);
    if (j) along += P[j].distanceTo(P[j - 1]);
    // Straight up there is no up across it: the blade comes in as the root lies down.
    U.copy(UP).addScaledVector(T, -T.y); const flat = U.length(); if (flat > 0.05) U.divideScalar(flat);
    const lump = 1 + (noise3(along * 0.55, seed, 3, seed) - 0.5) * knots * 2;
    for (let i = 0; i <= seg; i++) {
      const a = (i % seg) / seg * Math.PI * 2, f = furrow(a, along, Math.max(0.35, k), seed);
      q.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a));
      const rr = k * lump * (1 + (noise3(Math.cos(a) * 1.2 + seed, along * 0.3, Math.sin(a) * 1.2, seed ^ 5) - 0.5) * 0.5) + (f - 0.5) * Math.min(0.16, k * 0.3);
      const up = q.y; q.multiplyScalar(rr); if (flat > 0.05) q.addScaledVector(U, q.dot(U) * blade * flat);
      const y = P[j].y + q.y, end = j ? 0 : torn * (0.1 + 0.9 * noise3(Math.cos(a) * 3.1, seed, Math.sin(a) * 3.1, seed ^ 0x2b) ** 1.5 + 0.4 * ((i % seg * 7 + seed) % 3) / 3);
      pos.push(P[j].x + q.x - T.x * end, y - T.y * end, P[j].z + q.z - T.z * end); uv.push(a * Math.max(0.12, wide), along - end);
      const wet = soil ? 0.5 + 0.5 * smooth(soil[0], soil[1], y + (noise3(P[j].x * 1.4 + a, 2, P[j].z * 1.4, 3) - 0.5) * 0.5) : 1;
      const c = Math.min(1, (0.66 + f * 0.34) * (0.66 + 0.34 * smooth(-0.8, 0.45, up)) * wet * tone); col.push(c, c * 0.97, c * 0.93);
    }
  }
  for (let j = 0; j < steps; j++) for (let i = 0; i < seg; i++) { const a = j * W + i; idx.push(a, a + 1, a + W, a + 1, a + W + 1, a + W); }
  // The broken end: rotted in, so it is a dark cup with the splinters round it.
  if (torn) {
    const c = pos.length / 3, d = P[1].clone().sub(P[0]).normalize().multiplyScalar(r[0] * 0.7);
    pos.push(P[0].x + d.x, P[0].y + d.y, P[0].z + d.z); uv.push(0, 0); col.push(0.2, 0.19, 0.18);
    for (let i = 0; i <= seg; i++) { pos.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); uv.push(Math.cos(i / seg * 6.283) * r[0], Math.sin(i / seg * 6.283) * r[0]); col.push(0.52, 0.48, 0.42); }
    for (let i = 0; i < seg; i++) idx.push(c, c + 2 + i, c + 1 + i);
  }
  const g = pack(pos, uv, idx, col), nr = g.attributes.normal;
  // Round the seam the two edges share one normal.
  for (let j = 0; j <= steps; j++) { const a = j * W, b = a + seg; q.set(nr.getX(a) + nr.getX(b), nr.getY(a) + nr.getY(b), nr.getZ(a) + nr.getZ(b)).normalize(); nr.setXYZ(a, q.x, q.y, q.z); nr.setXYZ(b, q.x, q.y, q.z); }
  return g;
}

const SEAM = 0.122, BOARD = 0.2227;
/**
 * A sheet `thick` metres through whose outer face is `at(u, v)` -> [x, y, z], u and v 0 to 1, cut `nu` by `nv`. It lies on the side that u to v
 * turns up from. `board`: laid on one board of the planks photo with the grain along v; else the picture lies in metres, v up it.
 */
export function sheet(at, nu, nv, thick, { seed = 1, board = false, tint = null } = {}) {
  const W = nu + 1, P = [], pos = [], uv = [], idx = [], col = tint ? [] : null;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(new THREE.Vector3(...at(i / nu, j / nv)));
  const p = (i, j) => P[Math.max(0, Math.min(nv, j)) * W + Math.max(0, Math.min(nu, i))], a = new THREE.Vector3(), b = new THREE.Vector3();
  const Q = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { a.subVectors(p(i + 1, j), p(i - 1, j)); b.subVectors(p(i, j + 1), p(i, j - 1)); Q.push(p(i, j).clone().addScaledVector(a.cross(b).normalize(), -thick)); }
  const mid = nv >> 1, us = [0], vs = [0]; for (let i = 1; i <= nu; i++) us.push(us[i - 1] + p(i, mid).distanceTo(p(i - 1, mid))); for (let j = 1; j <= nv; j++) vs.push(vs[j - 1] + p(0, j).distanceTo(p(0, j - 1)));
  const u0 = board ? SEAM + BOARD * (Math.floor(Math.abs(Math.sin(seed * 12.9898) * 43758.5) % 9) + 0.02) : seed * 0.77 % 3, v0 = seed * 0.37 % 5, su = board ? BOARD * 0.96 / (us[nu] || 1) : 1;
  const put = (v, x, y, k = 1) => { pos.push(v.x, v.y, v.z); uv.push(u0 + x, v0 + y); if (col) { const c = tint(v) * k; col.push(c, c * 0.97, c * 0.93); } };
  for (const [L, out] of [[P, true], [Q, false]]) {
    const o = pos.length / 3; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) put(L[j * W + i], us[i] * su, vs[j], out ? 1 : 0.7);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = o + j * W + i; if (out) idx.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); else idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); }
  }
  const edge = (list, s, along) => { const o = pos.length / 3; list.forEach((k, i) => { const l = along ? vs[i] : us[i] * su; if (along) { put(P[k], s, l); put(Q[k], s + 0.02, l); } else { put(P[k], l, s); put(Q[k], l, s + thick); } }); for (let i = 0; i + 1 < list.length; i++) { const k = o + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } };
  const row = j => Array.from({ length: W }, (_, i) => j * W + i), side = i => Array.from({ length: nv + 1 }, (_, j) => j * W + i);
  edge(row(0), 0, false); edge(row(nv).reverse(), vs[nv], false); edge(side(0).reverse(), 0, true); edge(side(nu), us[nu] * su, true);
  return pack(pos, uv, idx, col);
}

/** A hoop: a strip `w` wide and `t` thick bent round to radius `R` about y, its middle at y 0; `arc` less than a whole turn leaves it open; `under` false leaves
 * out its lower edge. */
export function hoop(R, w, t, { seed = 1, seg = 30, arc = Math.PI * 2, out = 0, under = true } = {}) {
  const pos = [], uv = [], idx = [], u0 = SEAM + BOARD * (Math.floor(Math.abs(Math.sin(seed * 78.233) * 43758.5) % 9) + 0.05), n = Math.max(3, Math.round(seg * arc / (Math.PI * 2)));
  const C = [[R + t / 2, -w / 2], [R + t / 2 + out, w / 2], [R - t / 2 + out, w / 2], [R - t / 2, -w / 2]];
  for (let f = 0; f < (under ? 4 : 3); f++) {
    const [r0, y0] = C[f], [r1, y1] = C[(f + 1) % 4], k = pos.length / 3, wide = f % 2 ? 0.02 : Math.min(0.2, w);
    for (let i = 0; i <= n; i++) { const a = i / n * arc, s = Math.sin(a), c = Math.cos(a); pos.push(s * r0, y0, c * r0, s * r1, y1, c * r1); uv.push(u0, a * R, u0 + wide, a * R); }
    for (let i = 0; i < n; i++) { const q = k + i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  if (arc < 6.28) for (const [a, flip] of [[0, false], [arc, true]]) { const k = pos.length / 3; for (const [rr, y] of C) { pos.push(Math.sin(a) * rr, y, Math.cos(a) * rr); uv.push(u0 + rr - R, y); } idx.push(...(flip ? [k, k + 2, k + 1, k, k + 3, k + 2] : [k, k + 1, k + 2, k, k + 2, k + 3])); }
  return pack(pos, uv, idx);
}
