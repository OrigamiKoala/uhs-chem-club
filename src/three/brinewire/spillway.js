/**
 * brinewire/spillway.js — THE FALLING WATER. Four arched draft-tube mouths in the ramp's wall, their cutwaters between them, where the turbines
 * and the sluices let the lagoon's brine out into the tideway; and south of the wall the overflow: three arched culverts under the yard and a
 * stepped spillway that breaks the fall on its way down.
 *
 * Every sheet of water wears `M.fall`, whose clock the world turns.
 */

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RAMP, OUTFALLS, SPILLWAY, BASIN, LAGOON, CREST } from './barrage-plan.js';
import { landAt } from './land.js';
import { bucketer, flush, wall, rectPts, sheet } from './build.js';

const WY = BASIN.water, FACE = RAMP.maxX + 0.9;
const hash = i => { const s = Math.sin(i * 91.7 + 1.3) * 43758.5; return s - Math.floor(s); };
const row = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

/** One group's water, merged into one mesh. */
function water(w, group, geos, name) {
  const m = new THREE.Mesh(w.own(mergeGeometries(geos, false)), w.M.fall);
  geos.forEach(g => g.dispose());
  m.name = name; m.renderOrder = 3;
  Object.assign(m.userData, { phys: 'ambient', noMerge: true, noWeather: true });
  group.add(m);
  return m;
}

function outfalls(B, falls) {
  for (const z of OUTFALLS) {
    const half = z > 20 ? 1.9 : 1.6, top = WY + 2.7, x1 = FACE + 1.5;
    // A block standing out from the wall with the arch through it, raked cutwaters either side, a sill lip, a grating walk over.
    wall(B, 'ashlar', 'x', FACE - 0.05, x1, rectPts(z - half - 0.9, z + half + 0.9, WY - 2, top + 0.9), [{ c: z, half, y0: WY - 1.9, y1: top }]);
    B.span('coping', FACE, x1 + 0.2, top + 0.9, top + 1.2, z - half - 1.1, z + half + 1.1);
    B.span('void', FACE - 0.02, FACE + 0.02, WY - 1.9, top, z - half, z + half);
    for (const s of [-1, 1]) { const c = z + s * (half + 0.55), q = (d, y, e) => [[FACE, y, c + d], [x1 + e, y, c + 0.05], [x1 + e, y, c - 0.05], [FACE, y, c - d]]; B.hexa('concrete', q(0.5, WY - 2, 3.4), q(0.5, WY + 1.1, 2.2)); B.hexa('coping', q(0.58, WY + 1.1, 2.3), q(0.5, WY + 1.32, 2.0)); }
    for (let i = 0; i < 11; i++) { const a = Math.PI * (i + 0.5) / 11, r = half + 0.28; B.box('coping', 0.26, i === 5 ? 0.75 : 0.5, Math.PI * r / 11 * 0.96, x1 + 0.08, top - half + Math.sin(a) * r, z + Math.cos(a) * r, Math.PI / 2 - a, 0, 0); }
    // The gate's leaf, raised, in its slot, on two screws.
    B.box('gateLeaf', 0.14, 1.1, half * 2 + 0.3, FACE + 0.4, top - 0.2, z);
    for (const s of [-1, 1]) B.rod('machined', [FACE + 0.75, top + 1.2, z + s * 0.8], [FACE + 0.75, top + 2.3, z + s * 0.8], 0.05); B.box('castIron', 0.5, 0.4, 2.4, FACE + 0.75, top + 1.75, z); B.cyl('paintYellow', 0.34, 0.34, 0.05, 20, FACE + 0.75, top + 2.35, z + 0.8);
    // The jet: out flat, arching over, breaking on the tail; and the boil where it goes in.
    const y0 = WY + 1.15, run = 7.5;
    for (const [lift, wide, off] of [[0, 1, 0], [0.32, 0.72, 5]]) falls.push(sheet(Array.from({ length: 15 }, (_, j) => { const t = j / 14, x = FACE + 0.2 + run * t, y = y0 + lift + 0.55 * t - 2.35 * t * t; return row(10, u => { const v = u * 2 - 1; return [x + (hash(j * 11 + off) - 0.5) * 0.15, y - v * v * (0.28 + t * 0.7) + (hash(j * 17 + u * 31 + off) - 0.5) * 0.3 * t, z + v * (half * 0.94 * wide + t * 0.9)]; }); }), v => 0.25 + v * 0.55));
    falls.push(sheet(Array.from({ length: 8 }, (_, j) => { const t = j / 7; return row(10, u => { const v = u * 2 - 1; return [FACE + 5.5 + t * 9, WY + 0.06 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - v * v) * (0.6 + hash(j * 7 + u * 13)), z + v * (3.2 + t * 2.4)]; }); }), v => 0.45 + v * 0.55));
  }
}

function spillway(B, falls, plan) {
  const S = SPILLWAY, z0 = S.minZ, z1 = S.maxZ, n = 12, foot = 30, y0 = S.sill, y1 = WY - 0.6, bays = [66.2, 70, 73.8], half = 1.45;
  // The culverts' block under the yard's edge: three arches between stone piers, a parapet walk over with its gate gear.
  wall(B, 'ashlar', 'x', S.minX - 0.1, S.minX + 2.0, rectPts(z0 - 0.8, z1 + 0.8, WY - 2.2, CREST - 0.2), bays.map(c => ({ c, half, y0, y1: y0 + 2.5 })));
  B.span('coping', S.minX - 0.1, S.minX + 2.3, CREST - 0.2, CREST + 0.12, z0 - 1.0, z1 + 1.0);
  B.span('void', S.minX - 0.06, S.minX - 0.02, y0, y0 + 2.5, z0 + 0.5, z1 - 0.5);
  for (const c of bays) {
    for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 0.5) / 9, r = half + 0.25; B.box('coping', 0.24, i === 4 ? 0.65 : 0.46, Math.PI * r / 9 * 0.96, S.minX + 2.08, y0 + 2.5 - half + Math.sin(a) * r, c + Math.cos(a) * r, Math.PI / 2 - a, 0, 0); }
    B.box('gateLeaf', 0.12, 1.0, half * 2 + 0.2, S.minX + 0.9, y0 + 2.1, c); B.box('castIron', 0.5, 0.9, 0.7, S.minX + 1.1, CREST + 0.55, c); B.rod('machined', [S.minX + 1.1, CREST + 0.1, c], [S.minX + 1.1, CREST + 2.1, c], 0.045); B.ring('paintYellow', 0.42, 0.028, S.minX + 1.1, CREST + 1.25, c, { seg: 28 }); for (const a of [0, 1.05, 2.1]) B.rod('paintYellow', [S.minX + 1.1 - Math.cos(a) * 0.42, CREST + 1.25, c - Math.sin(a) * 0.42], [S.minX + 1.1 + Math.cos(a) * 0.42, CREST + 1.25, c + Math.sin(a) * 0.42], 0.018, 6);
  }
  B.handrail([S.minX + 2.15, CREST + 0.12, z0 - 0.8], [S.minX + 2.15, CREST + 0.12, z1 + 0.8]);
  // The steps, each lip rounded by the water, and the training walls down both sides.
  const sx = S.minX + 2.0, dx = (foot - sx) / n, dy = (y0 - y1) / n, tread = i => [sx + i * dx, y0 - i * dy];
  for (let i = 0; i < n; i++) { const [x, y] = tread(i); B.span('concrete', x, x + dx + 0.3, y1 - 2.4, y - 0.02, z0, z1); B.box('coping', 0.5, 0.22, z1 - z0, x + dx + 0.12, y - 0.13, 70); }
  for (const [a, b] of [[z0 - 1.1, z0], [z1, z1 + 1.1]]) {
    for (let i = 0; i < n; i += 2) { const [x, y] = tread(i); B.span('concrete', x - 0.01, x + dx * 2, y1 - 2.4, y + 1.5, a, b); B.span('coping', x - 0.05, x + dx * 2 + 0.06, y + 1.5, y + 1.74, a - 0.1, b + 0.1); }
    B.span('concrete', foot, foot + 6, y1 - 2.4, WY + 0.9, a, b); B.span('coping', foot, foot + 6.1, WY + 0.9, WY + 1.12, a - 0.1, b + 0.1);
  }
  // Baffle blocks in the stilling pool.
  for (let i = 0; i < 5; i++) for (const k of [0, 1]) B.box('concrete', 0.9, 1.5, 1.1, foot + 1.8 + k * 1.8, WY + 0.1, z0 + 1.6 + i * 2.2 + k * 1.1 - (k ? 0.6 : 0));
  // THE WATER: over each lip and along each tread, one sheet down the whole flight; thicker below each arch.
  const rows = [];
  rows.push(row(24, u => [S.minX + 1.2, y0 + 0.5, z0 + 0.1 + u * (z1 - z0 - 0.2)]));
  for (let i = 0; i < n; i++) {
    const [x, y] = tread(i);
    for (const [f, h] of [[0.12, 0.13], [0.5, 0.2], [0.86, 0.17], [1.02, 0.1]]) rows.push(row(24, u => { const z = z0 + 0.1 + u * (z1 - z0 - 0.2), near = bays.reduce((m, c) => Math.max(m, 1 - Math.abs(z - c) / 1.9), 0) * Math.max(0, 1 - i / 5); return [x + dx * f + (hash(i * 5 + u * 41) - 0.5) * 0.2, y + h + near * 0.28 + hash(i * 9 + u * 57 + f * 7) * 0.14, z]; }));
    rows.push(row(24, u => [x + dx + 0.34 + hash(i * 3 + u * 23) * 0.12, y - dy * 0.55, z0 + 0.1 + u * (z1 - z0 - 0.2)]));
  }
  falls.push(sheet(rows, () => 0.42));
  for (const c of bays) falls.push(sheet(Array.from({ length: 7 }, (_, j) => { const t = j / 6; return row(8, u => { const v = u * 2 - 1; return [S.minX + 0.4 + t * 3.6, y0 + 0.95 - 0.9 * t * t - v * v * 0.2, c + v * (half * 0.95 + t * 0.4)]; }); }), v => 0.2 + v * 0.5));
  falls.push(sheet(Array.from({ length: 12 }, (_, j) => { const t = j / 11; return row(18, u => { const v = u * 2 - 1; return [foot - 0.6 + t * 15, WY + 0.08 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 1.5)) * (0.4 + hash(j * 7 + u * 19) * 0.7), 70 + v * (5.8 + t * 3)]; }); }), v => 0.38 + v * 0.62));
  // Rock at the foot of the bank, where the wall meets the headland.
  void plan; void LAGOON;
}

export function buildSpillway(w) {
  const group = new THREE.Group(); group.name = 'outfalls'; group.userData.noMerge = true;
  const B = bucketer(), falls = [], over = [];
  outfalls(B, falls); spillway(B, over, w.plan);
  flush(w.ctx, B.buckets, group, 'spillway', { cell: 60 });
  water(w, group, falls, 'outfall-water'); water(w, group, over, 'spillway-water');
  void landAt;
  group.userData.colliders = [];
  return group;
}
