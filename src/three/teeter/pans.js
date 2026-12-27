/**
 * teeter/pans.js — the salt pans as shapes: round every one a bank of trodden clay, lumpy along its crest and worn to a slope under the water, its corners rounded
 * by the rake; its floor; and the brine lying in it, no depth at the shore. Neighbours meet along the middle of the bank between them, at one height.
 */

import * as THREE from 'three';
import { makeRng, hashStr, fbm } from '../materials/pbr-kit.js';
import { kit } from '../lib/lite.js';
import { PAN, FACE } from './terrace-plan.js';
import { HARVEST, ripeness, brineColour } from './brine.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const noise = (x, z, k, seed) => fbm(x * k + 11.3, z * k + 5.9, { octaves: 2, period: 4096, seed }) - 0.5;

/** The bank's crest under the terrace's level, its floor, and how far the bank between two pans reaches past each one's edge. */
const CREST = 0.10, FLOOR = PAN.floor + 0.03, HALF_BANK = 0.3;
/** Past this (m) nobody walks: a coarser step. */
const near = p => !kit.lite && Math.abs((p.minZ + p.maxZ) / 2) < 54 && p.maxX > FACE[4] - 30;

/**
 * Points round the pan at `d` metres in from its edge (negative: out on the bank): the sharp rectangle outside, where neighbours meet, rounding as it goes in.
 */
function outline(p, step, out = HALF_BANK) {
  const x0 = p.minX - out, x1 = p.maxX + out, z0 = p.minZ - out, z1 = p.maxZ + out, R = Math.min(1.9, (x1 - x0) / 2.6, (z1 - z0) / 2.6);
  const cols = [];
  for (const [cx, cz, a0, nx, nz] of [[x1 - R, z0 + R, -Math.PI / 2, x1 - R, z1 - R], [x1 - R, z1 - R, 0, x0 + R, z1 - R], [x0 + R, z1 - R, Math.PI / 2, x0 + R, z0 + R], [x0 + R, z0 + R, Math.PI, x1 - R, z0 + R]]) {
    const n = Math.max(3, Math.round(R * 1.57 / step));
    for (let i = 0; i <= n; i++) { const a = a0 + i / n * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); cols.push([cx, cz, c, s, 1 / Math.max(Math.abs(c), Math.abs(s))]); }
    const L = Math.hypot(nx - cx, nz - cz), m = Math.max(1, Math.round(L / step)), c = Math.cos(a0 + Math.PI / 2), s = Math.sin(a0 + Math.PI / 2);
    for (let i = 1; i < m; i++) cols.push([cx + (nx - cx) * i / m, cz + (nz - cz) * i / m, c, s, 1]);
  }
  return { n: cols.length, at(i, d) { const [x, z, c, s, k] = cols[i % cols.length], q = d + out, sq = 1 + (k - 1) * (1 - smooth(0, 0.55, q)), r = (R - q) * sq; return [x + c * r, z + s * r]; } };
}

/** How wide the bank's slope is here, and how high it stands: from the place, so both sides of a seam agree. */
const slope = (x, z) => 0.62 + noise(x, z, 0.55, 41) * 1.1;
const crest = (x, z) => -CREST + noise(x, z, 0.5, 42) * 0.07 + noise(x, z, 2.1, 43) * 0.05;
/** The bank's height over the terrace's level, `d` m in from the pan's edge. */
function bank(x, z, d) {
  const w = slope(x, z), t = smooth(-0.16, w, d), c = crest(x, z) - 0.02 * smooth(-0.12, -0.3, d);
  return c + (FLOOR - c) * t + noise(x, z, 3.1, 44) * 0.035 * t * (1 - t) * 4;
}

const ROWS = [-0.3, -0.14, 0.02, 0.16, 0.3, 0.46, 0.66, 0.95, 1.35], ROWS_FAR = [-0.3, -0.02, 0.3, 0.66, 1.3];
/** @returns {THREE.BufferGeometry} the bank and the floor of one pan, with the ground's own attributes (`ground.js`) */
export function panBowl(p, { lite = false } = {}) {
  const fine = near(p) && !lite, rows = p.skirt ? [-1.1, ...ROWS_FAR] : fine ? ROWS : ROWS_FAR, o = outline(p, fine ? 0.5 : 1.5), N = o.n, r = ripeness(p), drained = r >= HARVEST;
  const pos = [], shade = [], G = [], S = [], idx = [];
  const put = (x, y, z, pan, salt, k) => { pos.push(x, p.level + y, z); shade.push(k, k, k); G.push(pan, r, 0, 1); S.push(salt); };
  rows.forEach((d, j) => { for (let i = 0; i < N; i++) {
    const [x, z] = o.at(i, d), y = j === rows.length - 1 ? FLOOR : p.skirt && !j ? -p.skirt : bank(x, z, d), under = y - PAN.water;
    // Dried salt stands in a line where the brine laps, wider the riper it is; the crest is trodden clean.
    const lap = Math.exp(-((under - 0.015) ** 2) / 0.0022), salt = lap * (0.28 + r * 0.62) + 0.10 + r * 0.12 + noise(x, z, 0.9, 45) * 0.2;
    put(x, y, z, smooth(0.02, -0.10, under), Math.max(0, salt), 1 - 0.18 * smooth(0.03, -0.03, under) * (drained ? 0.3 : 1));
    if (j) { const a = (j - 1) * N + i, b = (j - 1) * N + (i + 1) % N, c = a + N, e = b + N; idx.push(a, c, b, b, c, e); }
  } });
  const c = pos.length / 3, last = (rows.length - 1) * N; put((p.minX + p.maxX) / 2, FLOOR, (p.minZ + p.maxZ) / 2, 1, 0.1, 0.82 + (drained ? 0.15 : 0));
  for (let i = 0; i < N; i++) idx.push(last + i, c, last + (i + 1) % N);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(shade, 3));
  g.setAttribute('aG', new THREE.Float32BufferAttribute(G, 4)); g.setAttribute('aSalt', new THREE.Float32BufferAttribute(S, 1));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** The brine in one pan, or null where it is drained. `aDeep`: how deep it is, and how ripe. */
export function panBrine(p, { lite = false } = {}) {
  const r = ripeness(p); if (r >= HARVEST) return null;
  const fine = near(p) && !lite, rows = fine ? [0.05, 0.2, 0.34, 0.5, 0.7, 1.0, 1.35] : [0.05, 0.4, 1.3], o = outline(p, fine ? 0.5 : 1.5), N = o.n, c = p.colour || brineColour(r / HARVEST), pos = [], col = [], deep = [], idx = [];
  const put = (x, z, d) => { pos.push(x, p.level + PAN.water, z); col.push(...c); deep.push(d, r); };
  rows.forEach((d, j) => { for (let i = 0; i < N; i++) {
    const [x, z] = o.at(i, d); put(x, z, PAN.water - (j === rows.length - 1 ? FLOOR : bank(x, z, d)));
    if (j) { const a = (j - 1) * N + i, b = (j - 1) * N + (i + 1) % N, e = a + N, f = b + N; idx.push(a, e, b, b, e, f); }
  } });
  const m = pos.length / 3, last = (rows.length - 1) * N; put((p.minX + p.maxX) / 2, (p.minZ + p.maxZ) / 2, PAN.water - FLOOR);
  for (let i = 0; i < N; i++) idx.push(last + i, m, last + (i + 1) % N);
  const g = new THREE.BufferGeometry(), n = new Float32Array(pos.length); for (let i = 1; i < n.length; i += 3) n[i] = 1;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aDeep', new THREE.Float32BufferAttribute(deep, 2));
  g.setIndex(idx);
  return g;
}

/** Where a drained pan's salt has been raked into heaps, a barrow-load each, in rows: `{ x, y, z, r, seed }`. */
export function heapsOf(p) {
  if (ripeness(p) < HARVEST) return [];
  const rnd = makeRng(hashStr(`tt-pan:${p.minX}:${p.minZ}`)), n = near(p), sx = n ? 1.85 : 2.3, out = [];
  const cx = Math.floor((p.maxX - p.minX - 2.6) / sx), cz = Math.floor((p.maxZ - p.minZ - 2.4) / sx);
  for (let i = 0; i <= cx; i++) for (let j = 0; j <= cz; j++) {
    if (rnd() < (n ? 0.14 : 0.3)) continue;
    out.push({ x: p.minX + 1.3 + i * sx + (rnd() - 0.5) * 0.3, y: p.level + FLOOR - 0.01, z: p.minZ + 1.2 + j * sx + (rnd() - 0.5) * 0.3, r: (n ? 0.52 : 0.68) + rnd() * 0.2, seed: Math.floor(rnd() * 1e6), near: n });
  }
  return out;
}
