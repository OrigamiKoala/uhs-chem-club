/**
 * teeter/salt.js — salt as it lies and as it grows: a raked heap at its angle of rest, its flanks slumped and its toe strewn; and the curtain brine leaves down a
 * wall, thick at the lip, ribbed by the runs it came down in, each rib drawn out to its own length.
 */

import * as THREE from 'three';
import { makeRng, hashStr, fbm } from '../materials/pbr-kit.js';

const lump = (x, z, k, seed) => fbm(x * k + 7.7, z * k + 3.1, { octaves: 3, period: 4096, seed }) - 0.5;
const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };

/** A heap of radius `r` on the origin. `lx`, `lz` draw it out into a ridge. */
export function heapGeometry(r, { seed = 1, h = r * 0.62, seg = 28, rings = 9, lx = 0, lz = 0 } = {}) {
  const rnd = makeRng(hashStr(`heap:${seed}`)), sx = rnd() * 90, sz = rnd() * 90, px = (rnd() - 0.5) * r * 0.22, pz = (rnd() - 0.5) * r * 0.22, scoop = rnd() * 6.283, cut = rnd() < 0.45 ? 0.16 + rnd() * 0.14 : 0;
  const pos = [], idx = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i < seg; i++) {
    const t = j / rings, a = -(i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = 1 - t;
    // Out from the peak; the peak leans a little off the middle.
    const edge = r * (1 + lump(c * 1.2 + sx, s * 1.2 + sz, 1, 61) * 0.42), d = edge * q;
    const x = c * d + px * t * 1.4, z = s * d + pz * t * 1.4;
    // The flank runs straight; the top is blunt, the toe runs out thin; a shovel has been in some.
    let y = h * (1.0 - Math.sqrt(q * q + 0.012) * 0.995) * (1 + 0.0 * t); y = Math.max(0, y) * smooth(1.02, 0.80, q) + h * 0.03 * smooth(1.0, 0.9, q);
    const turned = Math.cos(a - scoop); if (cut && turned > 0) y *= 1 - cut * turned * turned * smooth(0.95, 0.6, q) * smooth(0.02, 0.35, q) * 1.6;
    y += (lump(x / r + sx, z / r + sz, 3.2, 62) * 0.17 + lump(x / r + sx, z / r + sz, 8.0, 63) * 0.07) * h * smooth(1.0, 0.75, q);
    pos.push(x + Math.sign(Math.round(c * 1e6)) * lx * (1 - t * 0.15), j ? Math.max(0.004, y) : -0.02, z + Math.sign(Math.round(s * 1e6)) * lz * (1 - t * 0.1));
    if (j) { const k = (i + 1) % seg, e = (j - 1) * seg; idx.push(e + i, e + k, j * seg + i, e + k, j * seg + k, j * seg + i); }
  }
  const last = rings * seg; for (let i = 1; i < seg - 1; i++) idx.push(last, last + i, last + i + 1);
  // A big one has an underside, which nobody sees: without it the light bake (`tools/lib/probe-worker.mjs`) takes its dark inside for air, and blackens the wall behind.
  if (r >= 1) { const at = pos.length / 3; for (let i = 0; i < seg; i++) pos.push(pos[i * 3] * 0.84, h * 0.05, pos[i * 3 + 2] * 0.84); for (let i = 1; i < seg - 1; i++) idx.push(at, at + i + 1, at + i); }
  const g = new THREE.BufferGeometry(), uv = new Float32Array(pos.length / 3 * 2); for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = pos[i * 3]; uv[i * 2 + 1] = pos[i * 3 + 2]; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** Salt grown down a face from the ledge `a`-`b`, off it along `n` (unit, level), `len` long at most, `out` thick. */
export function curtainGeometry(a, b, n, len, seed, { step = 0.04, out = 0.12, tail = false, rows = 8 } = {}) {
  const rnd = makeRng(hashStr(`drape:${seed}:${a[0].toFixed(1)}:${a[2].toFixed(1)}`)), L = Math.hypot(b[0] - a[0], b[2] - a[2]), N = Math.max(10, Math.round(L / step)), off = rnd() * 50;
  // A few broad runs, and off their hems the teeth: many, thin, mostly short.
  const nb = Math.max(1, Math.round(L / 0.7)), broad = Array.from({ length: nb }, (_, i) => ({ c: L * (i + 0.25 + rnd() * 0.5) / nb, w: 0.16 + rnd() * 0.24, h: 0.18 + rnd() * 0.3 }));
  const teeth = Array.from({ length: Math.max(3, Math.round(L / 0.11)) }, () => ({ c: rnd() * L, w: 0.018 + rnd() * 0.03, h: 0.12 + rnd() ** 3 * 0.75 }));
  const F = rows < 8 ? [0, 0.16, 0.6, 1.0] : [0, 0.04, 0.16, 0.34, 0.54, 0.74, 0.90, 1.0], pos = [], idx = [], M = F.length;
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = t * L, end = smooth(0, 1, Math.min(u, L - u) / Math.min(0.5, L * 0.5)); let run = 0.07 + lump(u, off, 1.7, 64) * 0.12, rib = 0.25;
    for (const q of broad) run = Math.max(run, q.h * Math.exp(-(((u - q.c) / q.w) ** 2)));
    let tooth = 0; for (const q of teeth) { const e = Math.exp(-(((u - q.c) / q.w) ** 2)); if (e > 0.02) { tooth = Math.max(tooth, q.h * e); rib = Math.max(rib, e * (0.4 + q.h * 0.6)); } }
    run += tooth * 0.72;
    // `tail`: one run, drawn in to a wandering tongue.
    if (tail) { const m = Math.abs(u / L * 2 - 1 + 0.2 * Math.sin(seed)); run = 1.05 * Math.pow(Math.max(0, 1 - m), 1.7) + tooth * 0.18 * (1 - m); rib = 0.5 + 0.5 * (1 - m); }
    const h = len * Math.max(0.04, run) * (0.25 + 0.75 * end) + 0.03, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t;
    for (const q of F) {
      const body = q === 0 ? 0 : Math.pow(Math.max(0, 1 - q ** 2.2), 0.6) * smooth(0, 0.1, q + 0.06), flute = 0.5 + 0.55 * rib + lump(u, y - q * h + off, 7, 65) * 0.55;
      const d = out * body * flute * (0.35 + 0.65 * end) * (0.7 + Math.min(1, h) * 0.45) - (q === 1 || q === 0 ? 0.015 : 0);
      pos.push(x + n[0] * d, y - h * q + (q === 0 ? 0.02 : 0), z + n[2] * d);
    }
    if (i) for (let j = 1; j < M; j++) { const e = (i - 1) * M + j - 1, f = i * M + j - 1; idx.push(e, e + 1, f, f, e + 1, f + 1); }
  }
  // Wound to face `n`.
  const cross = (b[0] - a[0]) * n[2] - (b[2] - a[2]) * n[0]; if (cross < 0) for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]];
  const g = new THREE.BufferGeometry(), uv = new Float32Array(pos.length / 3 * 2); for (let i = 0; i < uv.length / 2; i++) { uv[i * 2] = pos[i * 3] + pos[i * 3 + 2]; uv[i * 2 + 1] = pos[i * 3 + 1]; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
