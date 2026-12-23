/**
 * thornmere/regions/moss.js — The shapes the Green Mire is built from: moss lying thick on a thing, a wall of cut turf, a shelf of fungus, and
 * the roots of a tree that went over with them. Pure geometry, seeded, uvs in metres.
 */

import * as THREE from 'three';
import { noise3 } from '../../ember/kit.js';

const TAU = Math.PI * 2;
const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
function pack(pos, uv, col, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/**
 * Moss lying on a surface. `at(u, v)` -> [x, y, z] is the bare surface, u and v 0 to 1, u to v turning up out of it; `nu` by `nv` steps. It is
 * `thick` metres at its deepest, in cushions `lump` metres across, and wherever `cover(u, v)` (0 to 1) runs out it sinks under the surface, so
 * its edge is as ragged as the noise. Black where a cushion meets the next.
 */
export function quilt(at, nu, nv, { thick = 0.3, lump = 1.1, cover = () => 1, seed = 1, tone = 1, sink = 0.12 } = {}) {
  const W = nu + 1, P = [], pos = [], uv = [], col = [], idx = [], a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(new THREE.Vector3(...at(i / nu, j / nv)));
  const p = (i, j) => P[Math.max(0, Math.min(nv, j)) * W + Math.max(0, Math.min(nu, i))];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const q = p(i, j); a.subVectors(p(i + 1, j), p(i - 1, j)); b.subVectors(p(i, j + 1), p(i, j - 1)); a.cross(b).normalize();
    const n = Math.abs(2 * noise3(q.x / lump, q.y / lump, q.z / lump, seed) - 1), m = noise3(q.x / lump * 2.7, q.y / lump * 2.7, q.z / lump * 2.7, seed ^ 9), heap = smooth(0, 0.55, n) * 0.72 + m * 0.42;
    const c = Math.max(0, Math.min(1, cover(i / nu, j / nv))), k = smooth(0.12, 0.62, c + (m - 0.5) * 0.5 + (n - 0.4) * 0.25);
    const h = lerp(-sink, thick * (0.22 + heap * 0.8), k), s = Math.min(1, (0.42 + 0.58 * smooth(0.05, 0.6, heap)) * tone);
    pos.push(q.x + a.x * h, q.y + a.y * h, q.z + a.z * h); uv.push(q.x, q.z); col.push(s, s, s * 0.96);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * W + i; idx.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); }
  return pack(pos, uv, col, idx);
}

/**
 * A wall or a roof of cut turf laid in courses: outside, living moss with the courses still to be read in it; inside, the brown cut face. `at(u, v)`
 * -> [x, y, z] is its outer face, u and v 0 to 1, u to v turning up out of it. `rows` courses up v, `blocks` along u.
 */
export function turf(at, nu, nv, thick, { rows = 4, blocks = 3, seed = 1, shag = 0.16 } = {}) {
  const W = nu + 1, P = [], N = [], pos = [], uv = [], col = [], idx = [], a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(new THREE.Vector3(...at(i / nu, j / nv)));
  const p = (i, j) => P[Math.max(0, Math.min(nv, j)) * W + Math.max(0, Math.min(nu, i))];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { a.subVectors(p(i + 1, j), p(i - 1, j)); b.subVectors(p(i, j + 1), p(i, j - 1)); N.push(a.clone().cross(b).normalize()); }
  const joint = (u, v) => { const r = v * rows, c = Math.floor(r), f = Math.abs(r - Math.round(r)), x = u * blocks + (c % 2) * 0.5, e = Math.abs(x - Math.round(x)); return Math.min(smooth(0, 0.17, f), smooth(0, 0.1, e)); };
  const put = (q, s, warm) => { pos.push(q.x, q.y, q.z); uv.push(q.x + q.y, q.z); col.push(s, s * (warm ? 0.74 : 1), s * (warm ? 0.5 : 0.96)); };
  const q = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const k = j * W + i, o = P[k], n = noise3(o.x * 0.9, o.y * 0.9, o.z * 0.9, seed), m = noise3(o.x * 2.6, o.y * 2.6, o.z * 2.6, seed ^ 5), jn = joint(i / nu, j / nv), edge = i === 0 || i === nu || j === 0 || j === nv ? 0 : 1;
    q.copy(o).addScaledVector(N[k], edge * (shag * (n * 0.9 + m * 0.6 - 0.25) - 0.1 * (1 - jn))); put(q, Math.min(1, (0.5 + 0.5 * jn) * (0.72 + m * 0.42)), false);
  }
  // The cut face inside is flatter, and drawn with half the steps; its edges have the outer face's points.
  const o = pos.length / 3, half = n => { const l = []; for (let i = 0; i < n; i += 2) l.push(i); l.push(n); return l; }, I = half(nu), J = half(nv), V = I.length;
  for (const j of J) for (const i of I) { const k = j * W + i, s = P[k], m = noise3(s.x * 3.1, s.y * 3.1, s.z * 3.1, seed ^ 7), jn = joint(i / nu, j / nv); q.copy(s).addScaledVector(N[k], -thick - 0.05 * m + 0.05 * (1 - jn)); put(q, (0.36 + 0.5 * jn) * (0.7 + m * 0.5), true); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * W + i; idx.push(k, k + 1, k + W, k + 1, k + W + 1, k + W); }
  for (let j = 0; j + 1 < J.length; j++) for (let i = 0; i + 1 < V; i++) { const l = o + j * V + i; idx.push(l, l + V, l + 1, l + 1, l + V, l + V + 1); }
  const rim = (list, inner) => { for (let i = 0; i + 1 < inner.length; i++) { const x = list[i], y = list[i + 1], c = pos.length / 3; for (const e of [x, inner[i], y, inner[i + 1]]) { pos.push(pos[e * 3], pos[e * 3 + 1], pos[e * 3 + 2]); uv.push(uv[e * 2], uv[e * 2 + 1]); col.push(0.34, 0.27, 0.19); } idx.push(c, c + 1, c + 2, c + 1, c + 3, c + 2); } };
  const row = j => [I.map(i => J[j] * W + i), I.map((_, i) => o + j * V + i)], side = i => [J.map(j => j * W + I[i]), J.map((_, j) => o + j * V + i)], back = q => q.map(l => l.reverse());
  rim(...row(0)); rim(...back(row(J.length - 1))); rim(...back(side(0))); rim(...side(V - 1));
  return pack(pos, uv, col, idx);
}

const HIDE = [[0, [0.2, 0.17, 0.12]], [0.2, [0.3, 0.22, 0.14]], [0.36, [0.17, 0.11, 0.07]], [0.5, [0.42, 0.25, 0.12]], [0.62, [0.24, 0.13, 0.07]], [0.76, [0.56, 0.35, 0.16]], [0.86, [0.66, 0.46, 0.24]], [0.95, [0.86, 0.76, 0.56]], [1, [0.9, 0.84, 0.7]]];
const hide = t => { let i = 0; while (i < HIDE.length - 2 && HIDE[i + 1][0] < t) i++; const [a, A] = HIDE[i], [b, B] = HIDE[i + 1], k = Math.max(0, Math.min(1, (t - a) / (b - a))); return A.map((x, c) => lerp(x, B[c], k)); };
/**
 * A shelf of fungus growing out of wood: half a disc `wide` metres to each side and `deep` out (+z) from the wood at z 0, `thick` where it leaves
 * it, its flat pale underside at y 0. It is zoned from the wood to the lip, a ridge for every year; its lip is lobed and hangs a little.
 */
export function bracket(wide, deep, thick, { seed = 1, na = 20, nr = 9, droop = 0.06 } = {}) {
  const pos = [], uv = [], col = [], idx = [], W = na + 1, years = 3 + seed % 3;
  const lobe = a => 1 + 0.1 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 7 + seed * 2.1) + 0.03 * Math.sin(a * 13 + seed * 0.7);
  const edge = a => { const s = Math.sin(a), c = Math.cos(a); return [c * wide * lobe(a), s * deep * lobe(a)]; };
  for (const top of [true, false]) for (let j = 0; j <= nr; j++) {
    const t = j / nr, f = top ? t : t ** 0.8;
    for (let i = 0; i <= na; i++) {
      const a = Math.PI * i / na, [x, z] = edge(a), n = noise3(x * f * 1.3 + seed, 3, z * f * 1.3, seed), wave = Math.sin(a * 5 + seed) * 0.35 + Math.sin(a * 2 + seed * 3) * 0.4;
      const ridge = Math.abs(Math.sin(f * Math.PI * years)) ** 0.6, sag = -deep * droop * f * f + thick * 0.13 * wave * f * f, lip = Math.sqrt(Math.max(0, 1 - f ** 5));
      const y = top ? sag + thick * (0.1 * lip + 0.9 * (1 - f) ** 0.75 * (0.8 + 0.2 * n) + 0.07 * ridge * lip) : sag + thick * (-0.16 * (1 - f) - 0.05 * lip * (0.6 + n * 0.6));
      pos.push(x * f, y, z * f - (1 - f) * 0.12); uv.push(a * (wide + deep) / 2 + seed, f * deep);
      const c = top ? hide(Math.min(1, f + (n - 0.5) * 0.1)) : [0.78 - 0.24 * (1 - f), 0.7 - 0.26 * (1 - f), 0.54 - 0.24 * (1 - f)], s = top ? 1 : 0.92; col.push(c[0] * s, c[1] * s, c[2] * s);
    }
  }
  const o = (nr + 1) * W;
  for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const k = j * W + i, l = o + k; idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); idx.push(l, l + 1, l + W, l + 1, l + W + 1, l + W); }
  const g = pack(pos, uv, col, idx);
  // Which way the top faces is settled by looking.
  const n = g.attributes.normal; let up = 0; for (let k = W; k < o; k++) up += n.getY(k);
  if (up < 0) { const ix = g.index.array; for (let k = 0; k < ix.length; k += 3) { const t = ix[k]; ix[k] = ix[k + 1]; ix[k + 1] = t; } g.computeVertexNormals(); }
  return g;
}

/** The earth a tree took with it when it went over: a lumpy cake `R` metres round in the plane z 0, its open face toward +z, `deep` at the middle. */
export function cake(R, deep, { seed = 1, na = 34, nr = 8 } = {}) {
  const pos = [], uv = [], col = [], idx = [], W = na + 1;
  for (const face of [1, -1]) for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) {
    const a = (i % na) / na * TAU, f = j / nr, rim = 0.78 + 0.34 * noise3(Math.cos(a) * 2.2, seed, Math.sin(a) * 2.2, seed), x = Math.cos(a) * R * f * rim, y = Math.sin(a) * R * f * rim;
    const n = noise3(x * 0.8, y * 0.8, face, seed ^ 3), m = noise3(x * 2.4, y * 2.4, face, seed ^ 4), z = face * (deep * (1 - f ** 2.4) * (0.5 + n * 0.8) + 0.12 * m * (1 - f));
    pos.push(x, y, z); uv.push(x, y); const s = 0.45 + 0.4 * n + 0.2 * m; col.push(s, s * 0.9, s * 0.78);
  }
  const o = (nr + 1) * W;
  for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const k = j * W + i, l = o + k; idx.push(k, k + W, k + 1, k + 1, k + W, k + W + 1); idx.push(l, l + 1, l + W, l + 1, l + W + 1, l + W); }
  return pack(pos, uv, col, idx);
}

/**
 * Caps of fungus: [{ x, y, z, s, nx, nz, stalk }], each `s` metres round its rim, domed, tilted the way (nx, nz) points, on a stalk `stalk` metres
 * tall (0: straight on the wood). All in one body.
 */
export function caps(list, seed = 1, seg = 7) {
  const pos = [], uv = [], col = [], idx = [], q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(), p = new THREE.Vector3();
  const PROFILE = [[0.02, 0.62, [0.4, 0.26, 0.13]], [0.62, 0.46, [0.46, 0.3, 0.15]], [1, 0, [0.74, 0.6, 0.4]], [0.2, 0.1, [0.66, 0.57, 0.42]]];
  list.forEach((c, k) => {
    q.setFromUnitVectors(up, d.set(c.nx || 0, 1, c.nz || 0).normalize());
    const tone = 0.75 + 0.5 * noise3(k * 1.7, seed, 0, 3), rows = [...PROFILE.map(([r, y, C]) => [r * c.s, y * c.s, C, true])]; if (c.stalk) rows.push([0.22 * c.s, 0.1 * c.s, [0.8, 0.74, 0.6], false], [0.26 * c.s, -c.stalk, [0.66, 0.58, 0.44], false]);
    const o = pos.length / 3, W = seg + 1;
    rows.forEach(([r, y, C], j) => { for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, w = 1 + 0.12 * Math.sin(a * 2 + k) + 0.07 * Math.sin(a * 5 + k * 2); p.set(Math.sin(a) * r * w, y, Math.cos(a) * r * w).applyQuaternion(q); pos.push(c.x + p.x, c.y + p.y, c.z + p.z); uv.push(a * c.s * 2 + k, j * 0.11 + k * 0.3); col.push(Math.min(1, C[0] * tone), Math.min(1, C[1] * tone), Math.min(1, C[2] * tone)); } });
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < seg; i++) { const a = o + j * W + i; idx.push(a, a + W, a + 1, a + 1, a + W, a + W + 1); }
  });
  return pack(pos, uv, col, idx);
}

/** A thin round stick from `a` to `b`: five sides, no ends, uvs in metres. For what there are hundreds of. */
export function stick(a, b, r, sides = 5) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), g = new THREE.CylinderGeometry(r, r, L, sides, 1, true), t = g.attributes.uv, o = (a[0] * 7.3 + a[1] * 3.1 + a[2] * 5.7) % 3;
  for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * r * 6.28 + o, t.getY(i) * L + o);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize())); const m = A.add(B).multiplyScalar(0.5); g.translate(m.x, m.y, m.z);
  return g;
}
