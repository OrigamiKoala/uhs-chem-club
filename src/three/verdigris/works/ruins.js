/**
 * verdigris/works/ruins.js — What the marsh has had longest.
 *
 *   the cloister       a chapel's nave down to its arcade and its west window, standing alone in the reeds
 *   the bastions       the curtain's two north corners: round towers split open, the stair inside one of them hanging in the air
 *   the glasshouse     a copper-ribbed dome over a stone drum, half its panes gone, a tree grown up through it
 *   the curtain        buttresses to the outer faces, privies on corbels, stairs up to the wall-walk
 */

import * as THREE from 'three';
import { VdWorks, TAU, WATER, polar, mix, rng, hoop } from './kit.js';

const BED = -2.7;

/** A clustered pier: base, a core with four shafts, its cap. */
function pier(A, x, y, z, h, r = 0.42, broken = 0) {
  A.at(x, y, z, 0, () => {
    A.lathe('shaft', [[r + 0.42, -2.6], [r + 0.42, 0.3], [r + 0.3, 0.42], [r + 0.34, 0.55], [r + 0.16, 0.7], [r + 0.2, 0.8], [r, 0.92]], 8, [0, 0, 0]);
    for (const [dx, dz, q] of [[0, 0, r], [r * 0.9, 0, r * 0.42], [-r * 0.9, 0, r * 0.42], [0, r * 0.9, r * 0.42], [0, -r * 0.9, r * 0.42]]) { const top = h - (broken ? A.rnd() * broken : 0); A.lathe('shaft', [[q, 0.6], [q, top - 0.02], [0.01, top]], q === r ? 16 : 10, [dx, 0, dz], { solid: q === r }); for (let k = 1.9; k < top - 0.4; k += 1.6) A.cyl('copingG', q + 0.015, q + 0.015, 0.05, 12, [dx, k, dz], { open: true, solid: false }); }
    if (!broken) { A.lathe('shaft', [[r + 0.02, h - 0.62], [r + 0.1, h - 0.56], [r + 0.04, h - 0.5], [r + 0.2, h - 0.2], [r + 0.4, h - 0.1], [r + 0.42, h + 0.08]], 8, [0, 0, 0], { solid: false }); for (let k = 0; k < 8; k++) A.at(0, h - 0.3, 0, k / 8 * TAU, () => A.box('copingG', [0.16, 0.26, 0.1], [0, 0, r + 0.26], { rot: [-0.5, 0, 0], c: 0.03, solid: false })); }
  });
}

export function buildCloister(w) {
  const A = new VdWorks(w, 'works-cloister'), X0 = -13.2, S = 3.5, zN = -41.2, zS = -34.2, y = -0.2, h = 3.7;
  // Two arcades of four bays along x; the south one keeps three arches and a length of clerestory, the north one two.
  const O = VdWorks.ogive, bay = (x, z, wall) => A.at(x + S / 2, y, z, 0, () => {
    A.arch(S - 0.95, h + 0.08, 0.34, 0.72, { n: 17, k: 0.92 });
    if (!wall) return;
    const W = S, top = wall, spand = O(S - 0.95 + 0.6, h + 0.08, 0.92, h + 0.08, 9), rag = Array.from({ length: 8 }, (_, i) => { const t = i / 7; return [mix(W / 2, -W / 2, t), top + (A.rnd() - 0.5) * 0.7]; });
    const steps = []; for (let i = 0; i < rag.length; i++) { steps.push(rag[i]); if (i < 7) steps.push([rag[i + 1][0], rag[i][1]]); }
    A.slab('stoneG', [[-W / 2, h + 0.08], ...spand.slice(1, -1).reverse(), [W / 2, h + 0.08], ...steps].reverse(), 0.66, [0, 0, 0], top > h + 5.4 ? { holes: [O(1.05, h + 4.5, 1, h + 3.3, 7).reverse()] } : {});
    A.box('copingG', [W, 0.2, 0.84], [0, h + 2.95, 0], { c: 0.03, solid: false });
    if (top > h + 5.4) for (const s of [0, Math.PI]) A.lancet(Math.sin(s) * 0, h + 3.3, Math.cos(s) * 0.33, s, 1.05, 1.2, { open: true, lights: 2, bars: false });
  });
  for (let i = 0; i <= 4; i++) { pier(A, X0 + 0.5 + i * S, y, zS, h, 0.42, i === 4 ? 1.6 : 0); pier(A, X0 + 0.5 + i * S, y, zN, i === 3 ? 2.4 : i === 4 ? 1.3 : h, 0.42, i > 2 ? 1 : 0); }
  bay(X0 + 0.5, zS, h + 6.6); bay(X0 + 0.5 + S, zS, h + 6.1); bay(X0 + 0.5 + 2 * S, zS, h + 3.6); bay(X0 + 0.5, zN, h + 5.8); bay(X0 + 0.5 + S, zN, h + 2.4);
  // Half an arch still reaching out from the next pier.
  A.at(X0 + 0.5 + 3 * S + S / 2, y, zS, 0, () => { const R = (S - 0.95) * 0.92, cx = (S - 0.95) / 2 - R; for (let i = 0; i < 5; i++) { const a = i * 0.155, b = a + 0.15; const p = (r, t) => [-(cx + Math.cos(t) * r), h + 0.08 + Math.sin(t) * r]; A.slab('copingG', [p(R, a), p(R + 0.34, a), p(R + 0.34, b), p(R, b)].reverse(), 0.72, [0, 0, 0]); } });
  // The west front: a gable to its shoulders, a door, and a window of five lights whose tracery has outlasted its glass.
  const zc = (zN + zS) / 2, W = zS - zN + 1.5;
  A.at(X0 - 0.45, y, zc, -Math.PI / 2, () => {
    const win = O(4.4, 6.6, 0.98, 3.4, 14), T = 12.6, gable = [[W / 2, -2.4], [W / 2, 8.4], [W / 2 - 0.7, 8.4], [W / 2 - 0.9, 9.6], [2.6, 10.9], [2.2, 11.9], [1.2, T], [0.3, T + 0.5], [-0.4, T - 0.2], [-1.5, T - 0.6], [-2.4, 11.0], [-3.1, 10.8], [-W / 2 + 0.5, 9.0], [-W / 2, 8.8], [-W / 2, -2.4]];
    A.slab('stoneG', [...gable], 0.95, [0, 0, 0], { holes: [win.slice().reverse(), O(1.5, 1.6, 1, 0.2, 8).reverse()] });
    for (const f of [0, Math.PI]) A.at(0, 0, 0, f, () => {
      A.slab('copingG', hoop(O(5.1, 6.62, 0.98, 3.4, 14), O(4.4, 6.6, 0.98, 3.4, 14)), 0.2, [0, 0, 0.5]); A.slab('copingG', hoop(O(2.2, 1.62, 1, 0.1, 9), O(1.5, 1.6, 1, 0.1, 9)), 0.24, [0, 0, 0.5]);
      A.box('copingG', [5.4, 0.24, 0.42], [0, 3.3, 0.5], { c: 0.04, solid: false }); for (const v of [2.75, 8.3]) A.box('copingG', [W - 0.1, 0.22, 0.24], [0, v, 0.52], { c: 0.03, solid: false });
    });
    const lw = 4.4 / 5; for (let i = 1; i < 5; i++) if (i !== 3) A.box('copingG', [0.13, 3.2 + (i === 2 ? 1.6 : 1.1), 0.3], [-2.2 + i * lw, 3.4 + (3.2 + (i === 2 ? 1.6 : 1.1)) / 2, 0], { c: 0.035, solid: false }); else A.box('copingG', [0.13, 0.8, 0.3], [-2.2 + i * lw, 3.8, 0], { c: 0.035, solid: false });
    for (const i of [0, 1, 2, 4]) A.slab('copingG', hoop(O(lw, 6.4, 1, 6.1), O(lw - 0.2, 6.36, 1, 6.1)).map(([a, b]) => [a - 2.2 + (i + 0.5) * lw, b]), 0.24, [0, 0, 0]);
    // The rose in the head.
    const cy = 8.35, R = 1.12, circle = (r, n) => Array.from({ length: n }, (_, k) => [Math.cos(k / n * TAU) * r, cy + Math.sin(k / n * TAU) * r]);
    const foil = Array.from({ length: 6 }, (_, k) => { const a = k / 6 * TAU + 0.52; return Array.from({ length: 12 }, (_, j) => { const t = -j / 12 * TAU; return [Math.cos(a) * 0.62 + Math.cos(t) * 0.29, cy + Math.sin(a) * 0.62 + Math.sin(t) * 0.29]; }); });
    A.slab('copingG', circle(R, 32), 0.24, [0, 0, 0], { holes: [...foil, circle(0.22, 12).reverse()] });
    for (const s of [-1, 1]) { A.box('stoneG', [1.0, 8.6, 1.9], [s * (W / 2 - 0.3), 1.9, 0.6], { c: 0.03 }); A.slab('capG', [[0, 0], [1.2, 0], [0, 1.6]], 1.1, [s * (W / 2 - 0.3), 6.2, 0.4], { ry: -Math.PI / 2 }); }
  });
  // Fallen drums, a length of vault rib in the water, slabs of the floor above it, a tomb chest with its lid slid off.
  A.rubble(-6, WATER, zN + 2.0, 3.0, 34, { s: 0.6, seed: 11 }); A.rubble(-1.4, WATER, zS - 1.6, 1.8, 20, { s: 0.55, seed: 12 });
  for (const [x, z, a, l] of [[-3.6, -36.6, 0.5, 1.3], [-2.2, -37.8, 1.3, 1.1], [-5.2, -38.4, 2.2, 0.9]]) A.within([x, WATER + 0.18, z], () => A.lathe('shaft', [[0.01, 0], [0.42, 0.01], [0.42, l], [0.01, l + 0.01]], 16, [0, -l / 2, 0]), [Math.PI / 2, 0, a]);
  for (let i = 0; i < 11; i++) A.box('flags', [1.3 + A.rnd() * 0.5, 0.18, 1.1 + A.rnd() * 0.5], [-11 + (i % 6) * 1.7, WATER + 0.12 + A.rnd() * 0.1, zc - 1.3 + Math.floor(i / 6) * 2.0], { rot: [(A.rnd() - 0.5) * 0.18, A.rnd() * 0.5, (A.rnd() - 0.5) * 0.18], c: 0.04, solid: false });
  A.at(-10.4, -0.1, zc, 0.12, () => { A.box('copingG', [2.3, 1.0, 1.1], [0, 0.1, 0], { c: 0.05 }); for (let k = 0; k < 4; k++) A.slab('slit', O(0.34, 0.34, 1, 0, 5), 0.02, [-0.75 + k * 0.5, -0.1, 0.562]); A.box('capG', [2.6, 0.2, 1.3], [0.35, 0.72, 0.12], { rot: [0.04, 0.14, -0.06], c: 0.05, solid: false }); });
  return A.done();
}

/** A split round tower. `tall(a)`: how high the wall still stands at angle a (its height over the water). */
function splitTower(A, x, z, R, tall, seed, stair) {
  const r = rng(seed), n = 72, T = 1.35, hs = Array.from({ length: n }, (_, i) => { const a = i / n * TAU; return Math.max(0.4, tall(a) + (Math.floor(r() * 4) - 1.5) * 0.42); });
  const at = i => hs[((i % n) + n) % n];
  for (let i = 0; i < n; i++) {
    const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, h = at(i), hn = at(i + 1), P = (q, a, y) => { const [px, pz] = polar(x, z, q, a); return [px, y, pz]; };
    const face = (key, a, b, c, d, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, d].flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); A.geo(key, g, null, { solid: false }); };
    const bat = y => R + Math.max(0, 1.6 - y) * 0.22, u0 = a0 * R, u1 = a1 * R;
    for (const [ya, yb] of [[BED, 1.6], [1.6, h]]) if (yb > ya) face('drum', P(bat(ya), a0, ya), P(bat(ya), a1, ya), P(bat(yb), a1, yb), P(bat(yb), a0, yb), [u0, ya, u1, ya, u1, yb, u0, yb]);
    face('drum', P(R - T, a1, BED), P(R - T, a0, BED), P(R - T, a0, h), P(R - T, a1, h), [u1, BED, u0, BED, u0, h, u1, h]);
    face('stoneG', P(R - T, a0, h), P(R, a0, h), P(R, a1, h), P(R - T, a1, h), [0, 0, 1, 0, 1, 1, 0, 1]);
    if (Math.abs(h - hn) > 0.02) { const lo = Math.min(h, hn), hi = Math.max(h, hn), p = [P(R, a1, lo), P(R - T, a1, lo), P(R - T, a1, hi), P(R, a1, hi)]; if (h > hn) face('stoneG', p[1], p[0], p[3], p[2], [0, lo, 1, lo, 1, hi, 0, hi]); else face('stoneG', ...p, [0, lo, 1, lo, 1, hi, 0, hi]); }
    // Loose stones along the break.
    if (r() < 0.75) { const [px, pz] = polar(x, z, R - T * (0.2 + r() * 0.6), a0 + 0.04); A.box(r() < 0.4 ? 'capG' : 'stoneG', [0.5 + r() * 0.4, 0.3 + r() * 0.3, 0.5 + r() * 0.4], [px, h + 0.1, pz], { rot: [(r() - 0.5) * 0.3, r() * 3, (r() - 0.5) * 0.3], c: 0.05, solid: false }); }
  }
  for (let k = 0; k < 4; k++) { const [px, pz] = polar(x, z, R - T / 2, k * 1.57); A.boxes.push(new THREE.Box3(new THREE.Vector3(px - 0.4, BED, pz - 0.4), new THREE.Vector3(px + 0.4, Math.max(0.4, tall(k * 1.57) - 1), pz + 0.4))); }
  // Strings of cut stone where the wall still reaches them; loops and windows in the tall side.
  for (const y of [3.2, 7.4, 11.4]) for (let i = 0; i < 36; i++) { const a = (i + 0.5) / 36 * TAU; if (Math.min(at(i * 2), at(i * 2 + 1)) < y + 0.5) continue; const [px, pz] = polar(x, z, R + 0.02, a); A.at(px, y, pz, a, () => A.box('copingG', [TAU * R / 36 - 0.01, 0.28, 0.3], [0, 0, 0], { c: 0.03, solid: false })); }
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; for (const y of [1.6, 4.4, 8.4]) if (tall(a) > y + 3.2 && tall(a - 0.3) > y + 2 && tall(a + 0.3) > y + 2) { const [px, pz] = polar(x, z, R, a), [qx, qz] = polar(x, z, R - T, a); if (y > 4) { A.lancet(px, y, pz, a, 0.75, 1.25, {}); A.lancet(qx, y, qz, a + Math.PI, 0.75, 1.25, { drip: false }); } } }
  // The floors: joist holes, the burnt ends of the joists, a hearth hanging on the second storey's wall.
  for (const y of [4.0, 8.0]) for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; if (tall(a) < y + 0.8) continue; const [px, pz] = polar(x, z, R - T + 0.2, a), len = 0.6 + r() * 2.0, [qx, qz] = polar(x, z, R - T - len, a); A.beam('timberDark', [px, y, pz], [qx, y - r() * 0.12, qz], [0.2, 0.24], { solid: false }); }
  if (stair) {   // the stair: stone treads round a newel, bare since its wall fell
    const N = 34, [sx, sz] = polar(x, z, 0.4, stair);
    A.cyl('shaft', 0.2, 0.24, N * 0.21 + 1.2, 12, [sx, (N * 0.21 + 1.2) / 2 - 0.6, sz]);
    for (let i = 0; i < N; i++) A.at(sx, -0.3 + i * 0.21, sz, stair + i * 0.33, () => A.slab('copingG', [[-0.1, 0.05], [0.1, 0.05], [0.42, 1.65], [-0.42, 1.65]].map(([a, b]) => [a, b]), 0.19, [0, 0, 0]) && 0);
  }
  A.rubble(...[polar(x, z, R + 0.6, stair || 1)].flatMap(([a, b]) => [a, WATER, b]), 3.0, 46, { s: 0.75, seed: seed + 5 });
}

export function buildBastions(w) {
  const A = new VdWorks(w, 'works-bastions'), bump = (a, c, wide) => Math.max(0, Math.cos(a - c)) ** wide;
  splitTower(A, 48.6, -68.6, 5.6, a => 2.0 + 12.5 * bump(a, 0.9, 1.1) + 4 * bump(a, -1.6, 4), 41, 0);
  splitTower(A, -63.2, -68.8, 5.6, a => 1.6 + 10.8 * bump(a, 1.2, 1.3) + 3 * bump(a, 3.6, 4), 57, 0);
  // Bare stair in the north-east one.
  const [sx, sz] = [48.2, -69.4], N = 40;
  A.cyl('shaft', 0.2, 0.26, N * 0.2 + 1.6, 12, [sx, N * 0.1 - 0.4, sz]);
  for (let i = 0; i < N; i++) A.at(sx, -0.6 + i * 0.2, sz, 2.2 + i * 0.36, () => { A.within([0, 0, 0], () => A.slab('copingG', [[-0.12, 0.1], [0.12, 0.1], [0.5, 1.75], [-0.5, 1.75]], 0.18, [0, 0, 0]), [-Math.PI / 2, 0, Math.PI]); });
  // A gallows crane left on the north-west one's stump.
  A.beam('timberDark', [-60.6, 3.4, -65.4], [-60.6, 8.6, -65.4], [0.26, 0.26]); A.beam('timberDark', [-60.6, 8.2, -65.4], [-57.2, 8.9, -63.2], [0.2, 0.24]); A.beam('timberDark', [-60.6, 6.2, -65.4], [-58.6, 8.5, -64.1], [0.15, 0.15], { solid: false }); A.chain('rusted', [-57.3, 8.8, -63.3], [-57.3, 3.6, -63.3], 0, 0.14, 0.014); A.ring('rusted', -57.3, 3.3, -63.3, 0.4, 0.03, { n: 18 });
  return A.done();
}

export function buildGlasshouse(w) {
  const A = new VdWorks(w, 'works-glasshouse'), x = 33.6, z = -19.8, R = 5.5, y0 = 1.5, ribs = 24, H = 5.9;
  // The drum: battered stone, a kerb, twelve sunk panels, a flight of steps on the south into the water.
  A.drum(x, z, [[R + 1.0, BED], [R + 0.85, WATER], [R + 0.45, 0.2], [R + 0.35, 0.3]]); A.drum(x, z, [[R + 0.22, 0.2], [R + 0.22, y0 - 0.1]]);
  A.course(x, z, R + 0.42, 0.16, 0.26, 0.5); A.course(x, z, R + 0.36, y0 - 0.16, 0.26, 0.8);
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU, [px, pz] = polar(x, z, R + 0.24, a); A.at(px, 0.88, pz, a, () => { A.box('slit', [1.5, 0.46, 0.02], [0, 0, -0.02], { solid: false }); for (let k = 0; k < 7; k++) A.box('copingG', [0.08, 0.5, 0.08], [-0.6 + k * 0.2, 0, 0.0], { solid: false }); }); }
  A.skin('earth', 40, 5, (u, v) => { const p = polar(x, z, 0.01 + (R - 0.3) * v, u * TAU); return [p[0], y0 - 0.25 + 0.2 * Math.sin(p[0] * 1.7) * Math.cos(p[1] * 1.3), p[1]]; }, { solid: true });
  // The dome: cast ribs, purlin rings, sashes between; a cupola with its own little dome; panes, about half of them left.
  const at = (t, a, k = 0) => { const q = t * 1.36, p = polar(x, z, (R + k) * Math.cos(q) ** 0.8, a); return [p[0], y0 + 0.05 + 1.5 * Math.min(1, t * 5) + (H + k) * Math.sin(q) * (t > 0 ? 1 : 0) * Math.min(1, 0.25 + t * 4), p[1]]; };
  const lev = [0, 0.13, 0.27, 0.41, 0.55, 0.69, 0.83, 1];
  for (let i = 0; i < ribs; i++) { const a = i / ribs * TAU, big = i % 2 === 0; A.tube('patina', Array.from({ length: 12 }, (_, k) => at(k / 11 * (big ? 1 : 0.83), a)), big ? 0.065 : 0.035, big ? 8 : 5, 26); if (big) { const p = at(0, a); A.lathe('patina', [[0.2, 0], [0.2, 0.12], [0.1, 0.2], [0.09, 1.0], [0.15, 1.1]], 10, [p[0], y0 - 0.02, p[2]]); } }
  for (const t of lev) A.tube('patina', Array.from({ length: 48 }, (_, k) => at(t, k / 48 * TAU)), t === 0 || t === 1 ? 0.09 : 0.032, 6, 96, { closed: true });
  const r = rng(77), g = [];
  for (let i = 0; i < ribs; i++) for (let j = 0; j < lev.length - 1; j++) {
    const hole = Math.cos((i / ribs) * TAU - 2.0) > 0.45 && j > 1; if (r() < (hole ? 0.93 : 0.34)) continue;
    const a0 = i / ribs * TAU, a1 = (i + 1) / ribs * TAU, t0 = lev[j], t1 = lev[j + 1], sag = (r() - 0.5) * 0.05, p = [at(t0, a0, sag), at(t0, a1), at(t1, a1, sag * 0.5), at(t1, a0)];
    if (r() < 0.2) { const c = 0.35 + r() * 0.4; p[2] = p[1].map((v, k) => mix(v, p[2][k], c)); }   // broken off slantwise
    g.push(p);
  }
  { const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(g.flat(2), 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.flatMap(() => [0, 0, 1, 0, 1, 1, 0, 1]), 2)); geo.setIndex(g.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map(k => i * 4 + k))); geo.computeVertexNormals(); A.geo('pane', geo, null, { solid: false }); }
  const c = at(1, 0), ct = c[1];
  A.at(x, ct, z, 0, () => { const q = Math.hypot(c[0] - x, c[2] - z); for (let i = 0; i < 12; i++) { const [px, pz] = polar(0, 0, q, i / 12 * TAU); A.bar('patina', [px, 0, pz], [px, 1.1, pz], 0.035, 6); } A.cyl('patina', q + 0.1, q + 0.1, 0.12, 24, [0, 1.1, 0]); A.spire(0, 0, q + 0.22, 1.15, 1.5, { seams: 12, seg: 24, cusp: 0.5, flare: 0.5, finial: 0.8, vane: 'pennant' }); });
  // The porch on the west side, toward the keep: two columns, a pediment, a door hanging open; steps.
  A.at(x, 0, z, -Math.PI / 2, () => { for (const s of [-1, 1]) A.lathe('patina', [[0.2, y0 - 0.05], [0.2, y0 + 0.1], [0.12, y0 + 0.2], [0.1, y0 + 2.4], [0.2, y0 + 2.6], [0.2, y0 + 2.7]], 14, [s * 0.95, 0, R + 0.75]); A.box('patina', [2.4, 0.22, 1.5], [0, y0 + 2.8, R + 0.3]); A.slab('patina', [[-1.3, 0], [1.3, 0], [0, 0.75]], 0.1, [0, y0 + 2.92, R + 1.0]); A.slope([-1.35, y0 + 2.9, R + 1.1], [-1.35, y0 + 2.9, R - 0.9], [0, y0 + 3.68, R - 0.9], [0, y0 + 3.68, R + 1.1], { laps: 0 }); A.slope([1.35, y0 + 2.9, R - 0.9], [1.35, y0 + 2.9, R + 1.1], [0, y0 + 3.68, R + 1.1], [0, y0 + 3.68, R - 0.9], { laps: 0 }); for (let k = 0; k < 5; k++) A.box('copingG', [2.8, 0.34, 0.42], [0, y0 - 0.3 - k * 0.34, R + 0.95 + k * 0.38], { c: 0.03, solid: k === 0 }); });
  // Inside: a potting bench of slabs with its bell jars; a dead tree up through the broken side.
  for (let i = 0; i < 7; i++) { const a = -0.9 + i * 0.36, [px, pz] = polar(x, z, 3.9, a); A.at(px, y0 - 0.2, pz, a, () => { A.box('copingG', [1.3, 0.12, 0.8], [0, 0.95, 0], { c: 0.02, solid: false }); A.box('stoneG', [0.2, 0.9, 0.6], [-0.5, 0.45, 0], { solid: false }); if (i % 2) { A.lathe('pane', [[0.24, 0], [0.25, 0.3], [0.2, 0.48], [0.08, 0.56], [0.03, 0.62], [0.04, 0.68]], 18, [0.1, 1.01, 0], { solid: false }); A.lathe('drumBrick', [[0.02, 0], [0.12, 0], [0.17, 0.24], [0.19, 0.28], [0.13, 0.28]], 12, [-0.4, 1.01, 0], { solid: false }); } else for (const q of [-0.35, 0.05, 0.4]) A.lathe('drumBrick', [[0.02, 0], [0.11, 0], [0.16, 0.22], [0.18, 0.26], [0.12, 0.26]], 12, [q, 1.01, 0.1], { solid: false }); }); }
  tree(A, x + 1.2, y0 - 0.3, z - 0.7, 8.6, 5);
  return A.done();
}

/** A bare tree: a trunk that forks and forks again, each limb thinner and more bent. */
export function tree(A, x, y, z, h, seed, lean = [0.12, 0.05]) {
  const r = rng(seed * 311);
  const limb = (p, d, len, rad, depth) => {
    const pts = [p], n = 5; let q = p, v = d;
    for (let i = 0; i < n; i++) { v = v.map((c, k) => c + (r() - 0.5) * 0.42 + (k === 1 ? 0.07 : 0)); const L = Math.hypot(...v); v = v.map(c => c / L); q = q.map((c, k) => c + v[k] * len / n); pts.push(q); }
    for (let i = 1; i < pts.length; i++) A.bar('deadwood', pts[i - 1], pts[i], rad * (1 - 0.11 * (i - 1)), depth > 2 ? 9 : depth ? 6 : 4, { r2: rad * (1 - 0.11 * i) });
    if (depth <= 0) return;
    const k = depth > 2 ? 3 : 2 + Math.floor(r() * 2);
    for (let i = 0; i < k; i++) { const a = r() * TAU, s = 0.55 + r() * 0.5; limb(i ? pts[3 + (i % 3)] : q, [v[0] + Math.sin(a) * s, v[1] * 0.7 + 0.2, v[2] + Math.cos(a) * s], len * (0.55 + r() * 0.25), rad * 0.52, depth - 1); }
  };
  limb([x, y, z], [lean[0], 1, lean[1]], h * 0.45, h * 0.028, 4);
}

export function buildCurtain(w) {
  const A = new VdWorks(w, 'works-curtain');
  // Buttresses on the outer faces, each in two stages with a sloped head; between some of them a privy hung on corbels.
  const face = (cx, cz, yaw, privy) => A.at(cx, 0, cz, yaw, () => {
    if (privy) { for (const s of [-0.62, 0.62]) A.within([s, 2.5, 0], () => A.corbel(0.32, 1.1, 0.95)); A.box('stoneG', [1.7, 2.1, 1.0], [0, 3.55, 0.5]); A.box('slit', [0.09, 0.7, 0.02], [0, 3.8, 1.01], { solid: false }); A.slab('capG', [[0, 0], [1.25, 0], [1.25, 0.08], [0, 0.95]], 1.9, [0, 4.6, 0], { ry: -Math.PI / 2 }); return; }
    A.box('copingG', [1.7, 3.0, 1.5], [0, -1.2, 0.72], { c: 0.05 }); A.box('stoneG', [1.35, 2.9, 1.1], [0, 1.6, 0.52]); A.box('copingG', [1.45, 0.22, 1.24], [0, 0.42, 0.55], { c: 0.03, solid: false });
    A.slab('capG', [[0, 0], [1.2, 0], [1.2, 0.1], [0, 1.05]], 1.5, [0, 3.02, 0], { ry: -Math.PI / 2 });
  });
  const line = (n, f, from, to, step) => { let k = 0; for (let u = from; u <= to; u += step) { face(...f(u), n, k % 3 === 1); k++; } };
  line(0, u => [u, 30], -44, -31.6, 5.6); line(0, u => [u, 30], -12.4, -6, 6);
  line(Math.PI, u => [u, -66], -54, -28, 6.4); line(Math.PI, u => [u, -66], 4, 14, 8.5); line(Math.PI, u => [u, -66], 32, 41, 6);
  line(-Math.PI / 2, u => [-60, u], -59, -27, 6.4); line(-Math.PI / 2, u => [-60, u], -6.5, 15, 6.6);
  line(Math.PI / 2, u => [46, u], -60, -19, 6.6); line(Math.PI / 2, u => [46, u], 1, 9.5, 6.4);
  return A.done();
}
