/**
 * thornmere/grain.js — Shapes and uvs for sawn wood and rolled sheet, so that a part reads as the thing it is close to.
 *
 * The planks photo (`public/textures/thornmere/planks_*`, 2 m a tile) is nine boards side by side, their grain running up the picture. Laid
 * on a timber any other way it shows grain across the wood and seams down its middle. `alongGrain` turns a box's uvs so that the grain
 * follows its longest side and each face lies on whole boards of the photo; `plankGeometry` is a board that is also a little bowed,
 * twisted and worn at its edges, as sawn wood is once it has stood in the wet.
 */

import * as THREE from 'three';

/** The photo's boards, in metres: the first seam, and the width of one. */
const SEAM = 0.122, BOARD = 0.2227;
const hash = (i, s = 1) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };

/** The u of a face `w` wide at `t` (0..1) across it: whole boards of the photo, starting at a seam. `wide`: how much real width one may cover. */
const across = (t, w, seed, k = 0, wide = 0.36) => { const n = Math.max(1, Math.round(w / wide)); return SEAM + BOARD * (Math.floor(hash(seed, k + 3) * 9) + 0.02 + t * (n - 0.04)); };

/** Turn a box's uvs along its longest side. `wood`: seat each face on whole boards of the planks photo; otherwise metres both ways. */
export function alongGrain(geo, size, { seed = 1, wood = true } = {}) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, L = size.indexOf(Math.max(...size)), v0 = hash(seed, 9) * 7;
  const get = (a, i) => [a.getX(i), a.getY(i), a.getZ(i)];
  for (let i = 0; i < uv.count; i++) {
    const q = get(p, i), m = get(n, i).map(Math.abs), f = m.indexOf(Math.max(...m)), rest = [0, 1, 2].filter(a => a !== f);
    const v = f === L ? rest[1] : L, u = rest.find(a => a !== v);
    uv.setXY(i, wood ? across(q[u] / size[u] + 0.5, size[u], seed, f) : q[u] + hash(seed) * 3, q[v] + v0);
  }
  uv.needsUpdate = true;
  return geo;
}

/**
 * A board `size` ([x, y, z] metres), its length along whichever is longest: its four long edges worn round, bowed, twisted and slightly
 * uneven in width along its length. `warp` 1 is an old plank; 0 is straight. `wood` false lays plain metric uvs (a sheet of iron).
 */
export function plankGeometry(size, { seed = 1, warp = 1, edge = null, wood = true, seg = null } = {}) {
  const L = size.indexOf(Math.max(...size)), [A, B] = [0, 1, 2].filter(a => a !== L).sort((a, b) => size[b] - size[a]), len = size[L], W = size[A], T = size[B];
  const c = edge ?? (T < 0.024 ? 0 : Math.min(0.012, T * 0.22)), n = seg ?? (warp ? Math.max(1, Math.min(5, Math.round(len / 1.3))) : 1);
  const h = k => hash(seed, k) - 0.5, bowT = h(1) * 0.012 * len * warp, bowW = h(2) * 0.006 * len * warp, twist = h(4) * 0.05 * warp * Math.min(1, 0.4 / W + 0.2), cup = h(5) * 0.3 * warp;
  const hw = W / 2, ht = T / 2;
  // The section, once round: each side its own pair of points with its own normal, so that edges are crisp.
  const S = c ? [[hw, -ht + c, hw, ht - c, 1, 0], [hw, ht - c, hw - c, ht, 0.7071, 0.7071], [hw - c, ht, -hw + c, ht, 0, 1], [-hw + c, ht, -hw, ht - c, -0.7071, 0.7071], [-hw, ht - c, -hw, -ht + c, -1, 0], [-hw, -ht + c, -hw + c, -ht, -0.7071, -0.7071], [-hw + c, -ht, hw - c, -ht, 0, -1], [hw - c, -ht, hw, -ht + c, 0.7071, -0.7071]]
    : [[hw, -ht, hw, ht, 1, 0], [hw, ht, -hw, ht, 0, 1], [-hw, ht, -hw, -ht, -1, 0], [-hw, -ht, hw, -ht, 0, -1]];
  const pos = [], nor = [], uv = [], idx = [], v0 = hash(seed, 9) * 7;
  const at = (a, b, t, s) => { const k = 1 - (2 * t - 1) ** 2, w = 1 + 0.03 * warp * Math.sin(t * 5 + seed), q = twist * (2 * t - 1); void s; return [a * w * Math.cos(q) - b * Math.sin(q) + bowW * k, a * w * Math.sin(q) + b * Math.cos(q) + bowT * k + cup * T * (a / hw) ** 2 * 0.5, (t - 0.5) * len, q]; };
  const out = (a, b, l) => { const v = [0, 0, 0]; v[A] = a; v[B] = b; v[L] = l; return v; };
  // (A, B, L) may be a left-handed set of axes: then every face is wound the other way.
  const flip = new THREE.Vector3(...out(1, 0, 0)).cross(new THREE.Vector3(...out(0, 1, 0))).dot(new THREE.Vector3(...out(0, 0, 1))) < 0;
  const tri = (i, j, k) => idx.push(i, ...(flip ? [k, j] : [j, k]));
  S.forEach(([a0, b0, a1, b1, na, nb], s) => {
    const base = pos.length / 3, flat = Math.abs(nb) > 0.9, u = (a, b) => (wood ? (flat || c && Math.abs(na) < 0.8 ? across(a / W + 0.5, W, seed, 0) : across(b / T + 0.5, T, seed, 5) ) : a + b + hash(seed) * 3);
    for (let i = 0; i <= n; i++) for (const [a, b] of [[a0, b0], [a1, b1]]) { const [x, y, z, q] = at(a, b, i / n, s); pos.push(...out(x, y, z)); nor.push(...out(na * Math.cos(q) - nb * Math.sin(q), na * Math.sin(q) + nb * Math.cos(q), 0)); uv.push(u(a, b), z + v0); }
    for (let i = 0; i < n; i++) { const k = base + i * 2; tri(k, k + 1, k + 3); tri(k, k + 3, k + 2); }
  });
  for (const t of [0, 1]) {
    const base = pos.length / 3;
    for (const [a, b] of S) { const [x, y, z] = at(a, b, t, 0); pos.push(...out(x, y, z)); nor.push(...out(0, 0, t ? 1 : -1)); uv.push(across(a / W + 0.5, W, seed, 7) * 0.6, b + v0); }
    for (let i = 1; i < S.length - 1; i++) t ? tri(base, base + i, base + i + 1) : tri(base, base + i + 1, base + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}

/** A rolled section `len` long along y: an I (`w` across the flanges, `d` deep along z) or, `angle`, an L. */
export function sectionGeometry(len, w, d, { angle = false, off = [0, 0] } = {}) {
  const t = Math.max(0.012, Math.min(w, d) * 0.12), hw = w / 2, hd = d / 2;
  const P = angle ? [[-hw, -hd], [hw, -hd], [hw, -hd + t], [-hw + t, -hd + t], [-hw + t, hd], [-hw, hd]]
    : [[-hw, -hd], [hw, -hd], [hw, -hd + t], [t * 0.4, -hd + t], [t * 0.4, hd - t], [hw, hd - t], [hw, hd], [-hw, hd], [-hw, hd - t], [-t * 0.4, hd - t], [-t * 0.4, -hd + t], [-hw, -hd + t]];
  const pos = [], nor = [], uv = [], idx = []; let run = 0;
  for (let i = 0; i < P.length; i++) {
    const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % P.length], L = Math.hypot(x1 - x0, z1 - z0), b = pos.length / 3;
    for (const y of [-len / 2, len / 2]) for (const [x, z, u] of [[x0, z0, run], [x1, z1, run + L]]) { pos.push(x, y, z); nor.push((z1 - z0) / L, 0, -(x1 - x0) / L); uv.push(u + off[0], y + off[1]); }
    idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); run += L;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
