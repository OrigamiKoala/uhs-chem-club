/**
 * lib/lite.js — THE LIGHT VERSION of a photographed world, for a phone and for any browser without WebGPU: the same places in the same places,
 * made with fewer triangles and drawn in fewer pieces, and no mirror in the water (the sky's own picture lies in it instead).
 *
 * A world asks `isLite(renderer)` once, sets `kit.lite` while it builds and clears it after. The makers of its shapes (`mirrowen/forge.js`,
 * `brinewire/build.js`, the scanned pieces) read `kit.lite`. The checks, the light bake and the 3D Off map build with no renderer: always the full one.
 * Nothing the player walks on, bumps into or works at may differ between the two.
 */

import * as THREE from 'three';
import { isWebGPUTier } from '../gpu/renderer.js';

/** `lite`: being built light, now. `asked`: true or false makes the next world light or full whatever draws it (`tools/verify-lite.mjs`). */
export const kit = { lite: false, asked: null };

export const isLite = renderer => kit.asked ?? (Boolean(renderer) && !isWebGPUTier(renderer));

/** Segments round a body of radius `r`, on a phone. */
export const round = (seg, r) => Math.min(seg, r > 1.5 ? 18 : r > 0.4 ? 12 : r > 0.12 ? 8 : r > 0.03 ? 5 : 4);

/**
 * A scanned shape with fewer triangles: its points are gathered in cells of `cell` metres, each cell's to their mean. Points whose places in the
 * picture lie apart stay apart (or the picture would be dragged across the seam), but they move together, so no crack opens.
 */
export function thin(g, cell) {
  const p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal, at = new Map(), of = new Map(), to = new Uint32Array(p.count), pos = [], nor = [], tex = [], home = [], sums = [];
  for (let i = 0; i < p.count; i++) {
    const c = `${Math.round(p.getX(i) / cell)},${Math.round(p.getY(i) / cell)},${Math.round(p.getZ(i) / cell)}`;
    let k = at.get(c); if (k === undefined) { at.set(c, k = sums.length); sums.push([0, 0, 0, 0]); }
    const s = sums[k]; s[0] += p.getX(i); s[1] += p.getY(i); s[2] += p.getZ(i); s[3]++;
    // The side it faces keeps the two faces of a thin plate apart.
    const o = `${k}|${uv ? `${Math.round(uv.getX(i) * 40)},${Math.round(uv.getY(i) * 40)}` : ''}|${n.getX(i) > 0.3 ? 1 : n.getX(i) < -0.3 ? 2 : 0}${n.getY(i) > 0.3 ? 1 : n.getY(i) < -0.3 ? 2 : 0}${n.getZ(i) > 0.3 ? 1 : n.getZ(i) < -0.3 ? 2 : 0}`;
    let v = of.get(o); if (v === undefined) { of.set(o, v = home.length); home.push(k); nor.push(n.getX(i), n.getY(i), n.getZ(i)); if (uv) tex.push(uv.getX(i), uv.getY(i)); }
    to[i] = v;
  }
  for (const k of home) { const s = sums[k]; pos.push(s[0] / s[3], s[1] / s[3], s[2] / s[3]); }
  const idx = [], ix = g.index, count = ix ? ix.count : p.count;
  for (let i = 0; i < count; i += 3) {
    const [a, b, c] = [0, 1, 2].map(q => to[ix ? ix.getX(i + q) : i + q]);
    if (home[a] !== home[b] && home[b] !== home[c] && home[a] !== home[c]) idx.push(a, b, c);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (uv) { out.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2)); if (g.attributes.uv1) out.setAttribute('uv1', out.attributes.uv); }
  out.setIndex(idx); out.userData = { ...g.userData };
  return out;
}

/**
 * The grid lines of a ground that matter only by the walk (`xs` and `zs` are sorted, `keep(v)` says a line is one of the land's own): away from
 * `core`, a point on any other line is moved to the nearest line that is kept, and the cells it flattens are not drawn. Every cell asks for the
 * same point by the same rule, so the fine part and the coarse part meet without a crack. Returns (i, j) -> point.
 */
export function landLines(xs, zs, core, keep) {
  const nearest = list => { const kept = list.map((v, i) => i).filter(i => i === 0 || i === list.length - 1 || keep(list[i])); return list.map(v => kept.reduce((a, b) => (Math.abs(list[b] - v) < Math.abs(list[a] - v) ? b : a))); };
  const X = nearest(xs), Z = nearest(zs), nx = xs.length;
  return (i, j) => (xs[i] < core.minX || xs[i] > core.maxX || zs[j] < core.minZ || zs[j] > core.maxZ ? Z[j] * nx + X[i] : j * nx + i);
}
