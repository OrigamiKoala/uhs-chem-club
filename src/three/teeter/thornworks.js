/**
 * teeter/thornworks.js — The thorn works (a graduation tower): a timber nave twenty metres high and sixty long, packed with
 * blackthorn. Brine let in along the top trickles down through the thorns; the wind takes the water and what reaches the basin
 * is stronger. The thorns carry a skin of stone, pale at the foot where it is thickest.
 *
 * It stands on the drying floor's terrace, north of the walk, its south gable facing the floor (behind the Tipper). Beside
 * it an overshot wheel, fed by a launder from the aqueduct's head tower, works the pumps that lift the basin's brine back up.
 */

import * as THREE from 'three';
import { Assembly, sheet, saltDrape, saltTeeth, saltHeap, gableRoof } from './assembly.js';
import { AQ } from './aqueduct.js';

const T = { x: -51.6, z0: -57, z1: -117, h: 18.6, base: 4.9, top: 2.3 };
export const WHEEL = { x: -58.6, y: 5.7, z: -42.4, r: 5.0, w: 1.5, period: 16 };

/** Half the frame's width at height y. */
const halfAt = y => T.base + (T.top - T.base) * Math.min(1, y / T.h);

function nave(A) {
  const { x, z0, z1, h } = T, L = z0 - z1, n = 20;
  const levels = [0.55, 4.6, 9.2, 13.8, h];
  // The basin: a stone kerb round a floor of brine, crusted white.
  for (const s of [-1, 1]) A.span('kerb', x + s * 6.2 - 0.3, x + s * 6.2 + 0.3, -0.3, 0.62, z1 - 1.4, z0 + 1.4, { c: 0.05 });
  for (const z of [z0 + 1.1, z1 - 1.1]) A.span('kerb', x - 5.9, x + 5.9, -0.3, 0.62, z - 0.3, z + 0.3, { c: 0.05 });
  A.span('brine', x - 5.9, x + 5.9, 0.1, 0.3, z1 - 0.8, z0 + 0.8, { solid: false });
  for (const s of [-1, 1]) saltDrape(A, [x + s * 6.5, 0.6, z1], [x + s * 6.5, 0.6, z0], [s, 0, 0], 0.55, 7 + s, { step: 0.6 });
  for (let i = 0; i <= n; i++) {
    const z = z0 - L * i / n, end = i === 0 || i === n;
    // A bent: two raking legs a side, two posts, ledgers at every stage, braces.
    for (const s of [-1, 1]) {
      A.beam('timber', [x + s * T.base, 0, z], [x + s * T.top, h, z], [0.3, 0.3], { c: 0.02 });
      A.beam('timber', [x + s * 1.5, 0, z], [x + s * 1.5, h, z], [0.24, 0.24]);
      A.beam('timberDark', [x + s * (T.base + 1.1), 0.4, z], [x + s * halfAt(7.2), 7.2, z], [0.2, 0.22]);
      A.span('kerb', x + s * (T.base + 0.5) - 0.9, x + s * (T.base + 0.5) + 0.9, 0, 0.5, z - 0.32, z + 0.32, { c: 0.04 });
    }
    for (const y of levels) A.span('timber', x - halfAt(y) - 0.45, x + halfAt(y) + 0.45, y - 0.14, y + 0.14, z - 0.2, z - 0.02);
    if (end || i % 4 === 0) for (let k = 0; k < levels.length - 1; k++) {
      const a = levels[k], b = levels[k + 1], zz = z + (i === n ? -0.12 : 0.12);
      A.beam('timberDark', [x - halfAt(a) + 0.2, a, zz], [x + halfAt(b) - 0.2, b, zz], [0.16, 0.12]);
      A.beam('timberDark', [x + halfAt(a) - 0.2, a, zz + 0.13], [x - halfAt(b) + 0.2, b, zz + 0.13], [0.16, 0.12]);
    }
  }
  // Wall plates and rails from bent to bent.
  for (const y of levels) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) A.span('timber', x + s * (halfAt(y) + 0.18) - 0.1, x + s * (halfAt(y) + 0.18) + 0.1, y - 0.13, y + 0.15, z0 - L * (i + 1) / 5, z0 - L * i / 5);
}

/** The thorns: two leaning walls of brushwood, rough, bristling, stone-pale toward the foot. */
function thorns(A) {
  const { x, z0, z1, h } = T, L = z0 - z1;
  const tone = (y, r) => { const k = Math.max(0, 1 - y / 7); const v = 1.25 + r * 0.7; return [v + k * 0.75, v * 0.95 + k * 0.74, v * 0.85 + k * 0.7]; };
  for (const s of [-1, 1]) for (const [ya, yb] of [[0.9, 4.45], [4.85, 9.05], [9.45, 13.65], [14.05, h - 0.3]]) {
    const nx = 110, ny = 7, grid = [];
    for (let j = 0; j <= ny; j++) {
      const row = [], y = ya + (yb - ya) * j / ny, edge = j === 0 || j === ny;
      for (let i = 0; i <= nx; i++) row.push([x + s * (halfAt(y) - 0.75 + (edge ? -0.35 : (A.rnd() - 0.35) * 0.42)), y + (A.rnd() - 0.5) * 0.16, z0 - 0.35 - (L - 0.7) * i / nx]);
      grid.push(row);
    }
    A.geo('thorn', sheet(grid, { color: (j, i, p) => tone(p[1], A.rnd()) }), null);
    // Twigs standing out of the face.
    const pos = [], col = [], uv = [];
    for (let q = 0; q < 460; q++) {
      const y = ya + A.rnd() * (yb - ya), z = z0 - 0.4 - A.rnd() * (L - 0.8), px = x + s * (halfAt(y) - 0.75);
      const l = 0.3 + A.rnd() * 0.5, a = (A.rnd() - 0.5) * 2.4, dy = -0.35 + A.rnd() * 0.7, c = tone(y, A.rnd() * 0.8);
      const e = [px + s * l * 0.75, y + dy * l, z + a * l * 0.6], b = 0.022;
      pos.push(px, y - b, z, px, y + b, z, ...e, px, y, z - b, px, y, z + b, ...e);
      for (let k = 0; k < 6; k++) { col.push(...c); uv.push(q * 0.13, k * 0.1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    A.geo('thorn', g, null, { solid: false });
    if (ya > 1) for (let q = 0; q < 9; q++) saltTeeth(A, x + s * (halfAt(ya) + 0.2), ya - 0.5, z0 - 2 - A.rnd() * (L - 4), 5, 2.0, 0.8);
  }
  // The gable's thorns, between its posts.
  for (const [zz, f] of [[z0 - 0.4, 1], [z1 + 0.4, -1]]) for (const [ya, yb] of [[0.9, 4.45], [4.85, 9.05], [9.45, 13.65], [14.05, h - 0.3]]) {
    const grid = [];
    for (let j = 0; j <= 7; j++) { const y = ya + (yb - ya) * j / 7, hw = halfAt(y) - 0.7; grid.push(Array.from({ length: 19 }, (_, i) => [x - hw + 2 * hw * i / 18, y, zz + f * (j === 0 || j === 7 ? -0.3 : (A.rnd() - 0.4) * 0.35)])); }
    A.geo('thorn', sheet(grid, { color: (j, i, p) => tone(p[1], A.rnd()) }), null);
  }
}

/** The top: a plank walk each side of the drip troughs, railings, two small tiled houses, and the stair up the south gable. */
function crown(A) {
  const { x, z0, z1, h } = T;
  const y = h + 0.14, W = T.top + 1.3;
  for (let b = 0; b < 9; b++) { const px = x - W + 0.02 + b * (2 * W / 9); for (let i = 0; i < 6; i++) A.span('timber', px, px + 2 * W / 9 - 0.03, y, y + 0.07, z1 - 0.6 + (z0 - z1 + 1.2) * i / 6, z1 - 0.6 + (z0 - z1 + 1.2) * (i + 1) / 6 - 0.02); }
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 30; i++) { const z = z0 + 0.5 - (z0 - z1 + 1) * i / 30; A.span('timber', x + s * (W - 0.12) - 0.05, x + s * (W - 0.12) + 0.05, y, y + 1.15, z - 0.05, z + 0.05); if (i % 2 === 0) A.beam('timberDark', [x + s * (W + 0.05), y + 0.1, z], [x + s * halfAt(h - 2), h - 1.8, z], 0.12); }
    for (const hh of [0.6, 1.12]) for (let i = 0; i < 5; i++) A.span('timber', x + s * (W - 0.12) - 0.04, x + s * (W - 0.12) + 0.04, y + hh, y + hh + 0.09, z0 + 0.5 - (z0 - z1 + 1) * (i + 1) / 5, z0 + 0.5 - (z0 - z1 + 1) * i / 5);
    A.span('timberDark', x + s * 0.95 - 0.36, x + s * 0.95 + 0.36, y + 0.12, y + 0.2, z1, z0);
    for (const o of [-0.34, 0.34]) A.span('timberDark', x + s * 0.95 + o - 0.03, x + s * 0.95 + o + 0.03, y + 0.2, y + 0.55, z1, z0);
    A.span('brine', x + s * 0.95 - 0.3, x + s * 0.95 + 0.3, y + 0.2, y + 0.44, z1 + 0.05, z0 - 0.05, { solid: false });
  }
  for (const zc of [z0 - 7, z1 + 8]) {
    const hw = 2.5, hl = 3.4, y1 = y + 3.0;
    for (const sx of [-1, 1]) for (const sz of [-1, 0, 1]) A.span('timberDark', x + sx * hw - 0.1, x + sx * hw + 0.1, y, y1, zc + sz * hl - 0.1, zc + sz * hl + 0.1);
    for (const sx of [-1, 1]) for (let b = 0; b < 17; b++) A.span('timber', x + sx * hw - 0.03, x + sx * hw + 0.03, y + 0.06, y1 - (b % 4 === 1 ? 1.6 : 0.05), zc - hl + b * 0.4 + 0.02, zc - hl + b * 0.4 + 0.38);
    gableRoof(A, x - hw, x + hw, zc - hl, zc + hl, y1, 1.7, { axis: 'z', over: 0.45 });
  }
  // The stair: four flights back and forth up the south gable, with landings.
  const zs = z0 + 2.0, wd = 1.0, lv = [0, 4.6, 9.2, 13.8, y];
  for (let f = 0; f < 4; f++) {
    const a = lv[f], b = lv[f + 1], d = f % 2 ? -1 : 1, x0 = x - d * 2.6, x1 = x + d * 2.6, st = 18;
    for (const s of [-0.5, 0.5]) A.beam('timberDark', [x0, a, zs + s * wd], [x1, b, zs + s * wd], [0.24, 0.07]);
    for (let i = 0; i < st; i++) A.box('timber', [0.3, 0.045, wd], [x0 + (x1 - x0) * (i + 0.5) / st, a + (b - a) * (i + 0.6) / st, zs]);
    A.beam('timber', [x0, a + 1.05, zs + wd / 2], [x1, b + 1.05, zs + wd / 2], 0.07);
    for (let i = 0; i <= 4; i++) { const t = i / 4; A.span('timber', x0 + (x1 - x0) * t - 0.035, x0 + (x1 - x0) * t + 0.035, a + (b - a) * t, a + (b - a) * t + 1.05, zs + wd / 2 - 0.035, zs + wd / 2 + 0.035); }
    A.span('timber', x1 + d * 0.05 - (d < 0 ? 1.2 : 0), x1 + d * 0.05 + (d > 0 ? 1.2 : 0), b - 0.09, b, z0 + 0.1, zs + wd / 2 + 0.1);
    for (const px of [x1 + d * 1.15]) A.span('timberDark', px - 0.08, px + 0.08, 0, b + 1.05, zs + wd / 2 - 0.08, zs + wd / 2 + 0.08);
  }
}

/** The wheel's seat, its launder and tail, and the rocker that carries its stroke to the works. */
function wheelHouse(A) {
  const { x, y, z, r, w } = WHEEL;
  for (const s of [-1, 1]) {
    const zc = z + s * (w / 2 + 0.75);
    A.slab('masonry', [[-2.6, 0], [2.6, 0], [1.1, y - 0.3], [-1.1, y - 0.3]], 0.8, [x, 0, zc]);
    A.box('coping', [2.6, 0.24, 1.0], [x, y - 0.32, zc], { c: 0.03 });
    A.box('castIron', [0.9, 0.5, 0.5], [x, y - 0.05, zc], { c: 0.05 });
  }
  A.span('kerb', x - r - 0.9, x + r + 0.9, -0.1, 0.35, z - w / 2 - 0.35, z + w / 2 + 0.35, { c: 0.04 });
  A.span('brine', x - r - 0.6, x + r + 0.6, 0.3, 0.4, z - w / 2 - 0.1, z + w / 2 + 0.1, { solid: false });
  // The launder: a timber trough out of the head tower, on two trestles, over the wheel's crown.
  const ly = y + r + 0.55, zt = AQ.z + AQ.tower.w / 2;
  A.span('timber', x - 0.62, x + 0.62, ly, ly + 0.08, zt - 0.1, z + 0.35);
  for (const s of [-1, 1]) { A.span('timber', x + s * 0.62 - 0.04, x + s * 0.62 + 0.04, ly, ly + 0.55, zt - 0.1, z + 0.35); A.beam('timberDark', [x + s * 1.1, 0, zt + 1.1], [x + s * 0.6, ly, zt + 1.1], 0.2); }
  A.beam('timberDark', [x - 0.95, 4, zt + 1.1], [x + 0.75, 8.5, zt + 1.1], 0.12);
  A.span('brine', x - 0.55, x + 0.55, ly + 0.1, ly + 0.36, zt, z + 0.2, { solid: false });
  saltTeeth(A, x, ly, z - 1.0, 9, 1.2, 0.9);
  // The pump rods' rocker post between wheel and works, and salt shovelled out of the race.
  A.beam('timber', [x + 4.4, 0, z - 3.6], [x + 4.4, 7.2, z - 3.6], 0.34, { c: 0.03 });
  saltHeap(A, x - 4.2, 0, z + 3.6, 1.5, 31, { seg: 18, rings: 5 });
  saltHeap(A, -47.4, 0, -44.2, 1.9, 33, { seg: 18, rings: 5 });
}

/** The wheel itself, about its own axle: two rims, spokes, floats and a skin of wet salt. */
function wheel(w) {
  const { r, w: W } = WHEEL, A = new Assembly(w, 'brine-wheel', { cell: 1e6, whole: true });
  const n = 32;
  A.cyl('castIron', 0.24, 0.24, W + 2.4, 14, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) {
    const z = s * W / 2;
    A.cyl('castIron', 0.7, 0.7, 0.16, 18, [0, 0, z], { rot: [Math.PI / 2, 0, 0], bevel: 0.03 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28318; A.beam('timber', [Math.cos(a) * 0.4, Math.sin(a) * 0.4, z], [Math.cos(a) * (r - 0.25), Math.sin(a) * (r - 0.25), z], [0.2, 0.13]); }
    for (let i = 0; i < n; i++) {
      const a = i / n * 6.28318, b = (i + 1) / n * 6.28318;
      for (const [rr, d] of [[r - 0.2, 0.42], [r * 0.55, 0.14]]) A.beam(rr > 3 && d > 0.2 ? 'timber' : 'timberDark', [Math.cos(a) * rr, Math.sin(a) * rr, z], [Math.cos(b) * rr, Math.sin(b) * rr, z], [d, 0.1]);
    }
  }
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.28318;
    A.box('timberDark', [0.6, 0.045, W - 0.06], [Math.cos(a) * (r - 0.18), Math.sin(a) * (r - 0.18), 0], { rot: [0, 0, a + 0.55] });
    A.box('timberDark', [0.05, 0.55, W - 0.06], [Math.cos(a) * (r - 0.46), Math.sin(a) * (r - 0.46), 0], { rot: [0, 0, a] });
    if (i % 3 === 0) A.box('saltPile', [0.32, 0.07, W * 0.6], [Math.cos(a + 0.08) * (r + 0.02), Math.sin(a + 0.08) * (r + 0.02), (A.rnd() - 0.5) * 0.4], { rot: [0, 0, a + 0.6], c: 0.03 });
  }
  return A.mover();
}

export function buildThornWorks(w) {
  const A = new Assembly(w, 'thorn-works', { cell: 1000 });
  nave(A);
  thorns(A);
  crown(A);
  wheelHouse(A);
  // The rising main from the wheel's pumps up the gable, and the feed down from the head tower.
  A.rod('redLead', [T.x + 3.9, 0.3, T.z0 + 1.0], [T.x + 2.5, T.h + 0.9, T.z0 + 0.6], 0.13, 10);
  // (out of the tower's north face, clear of the first pier)
  const pz = AQ.z - AQ.tower.w / 2;
  A.rod('redLead', [AQ.tower.x, 24.6, pz + 0.1], [AQ.tower.x, 24.6, pz - 1.4], 0.2, 12);
  A.cyl('castIron', 0.32, 0.32, 0.5, 14, [AQ.tower.x, 24.6, pz - 1.4], { rot: [Math.PI / 2, 0, 0], bevel: 0.03 });
  A.rod('redLead', [AQ.tower.x, 24.6, pz - 1.5], [T.x - 0.95, T.h + 1.2, T.z0 - 0.4], 0.2, 12);
  const g = A.done({ walkThrough: true });
  const wh = wheel(w);
  wh.position.set(WHEEL.x, WHEEL.y, WHEEL.z);
  g.add(wh);
  // The rocker beam, worked by a crank on the wheel's axle.
  const R = new Assembly(w, 'thorn-rocker', { cell: 1e6, whole: true });
  R.beam('timber', [-3.4, 0, 0], [3.0, 0, 0], [0.34, 0.24], { c: 0.03 });
  R.box('castIron', [0.5, 0.6, 0.44], [0, 0, 0], { c: 0.05 });
  R.rod('darkSteel', [2.9, 0, 0], [2.9, -6.0, 0], 0.05, 8);
  const rock = R.mover();
  rock.position.set(WHEEL.x + 4.4, 7.3, WHEEL.z - 3.6);
  g.add(rock);
  g.userData.movers.push({
    update(t) {
      const a = (t / WHEEL.period) * Math.PI * 2;
      wh.rotation.z = a;                       // fed on the crown from the north, it turns the way the water falls
      rock.rotation.z = 0.1 * Math.sin(a * 2);
    }
  });
  return g;
}
