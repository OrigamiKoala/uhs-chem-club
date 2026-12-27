/**
 * teeter/aqueduct.js — The brine aqueduct: it leaves the hill at the shelf's level and strides west over every terrace on
 * two tiers of arches, each pier a terrace taller than the last, to a head tower thirty metres over the drying floor.
 *
 * It runs along z = AQ.z, past the north ends of the dikes. Its piers stand clear of every terrace wall and kerb (`PIERS`
 * is worked out from `FACE`). Brine has wept through its joints for a century: salt hangs from the string courses and the
 * crowns of the arches. One bay is under repair, in timber centring.
 */

import * as THREE from 'three';
import { LEVEL, FACE, PAN, land } from './terrace-plan.js';
import { relief } from './terrain.js';
import { Assembly, saltDrape, saltTeeth } from './assembly.js';

/** Its line, the channel's floor, the crowns of the upper tier, the lower tier's deck, its thickness, its bay. */
export const AQ = { z: -50, top: 31, spring: 25.4, low: 15.6, t: 2.6, bay: 28 / 3, pier: 2.0, tower: { x: -60, w: 5.4 } };

/** The piers' middles, east to west. */
const PIERS = [];
for (let x = 110.53; x > -58; x -= AQ.bay) PIERS.push(Math.round(x * 100) / 100);

/** The terrace's floor under a point (the pan's, where there is one). */
const footAt = (x) => { let k = 0; for (const w of [1, 2, 3, 4]) if (x < FACE[w] + 0.5) k = w; return LEVEL[k] + (k === 4 ? 0 : PAN.floor); };

const arc = (R, n, a0 = Math.PI, a1 = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [Math.cos(a) * R, Math.sin(a) * R]; });

/** One arch between two piers: the spandrel wall over it, and its ring of cut stones standing proud on both faces. */
function arch(A, cx, spring, R, top, { ring = true } = {}) {
  const hb = AQ.bay / 2, T = AQ.t;
  A.slab('masonry', [[-hb, 0], [-R, 0], ...arc(R, 16).slice(1, -1), [R, 0], [hb, 0], [hb, top - spring], [-hb, top - spring]], T, [cx, spring, AQ.z]);
  if (!ring) return;
  const n = 15;
  for (let i = 0; i < n; i++) {
    const a = Math.PI * (i + 0.5) / n, key = i === 7, r = R + (key ? 0.38 : 0.3), len = key ? 0.92 : 0.66;
    A.box('coping', [Math.PI * r / n * 0.985, len, T + (key ? 0.36 : 0.2)], [cx + Math.cos(a) * r, spring + Math.sin(a) * r, AQ.z], { rot: [0, 0, a - Math.PI / 2], taper: ['x', r], c: cx < 45 && spring < 20 ? 0.03 : 0 });
  }
}

/** A string course: a moulded ledge round a run of wall, brine-stained, with salt grown under it. */
function ledge(A, x0, x1, y, { h = 0.3, out = 0.26 } = {}) {
  const T = AQ.t / 2;
  A.span('coping', x0, x1, y - h, y, AQ.z - T - out, AQ.z + T + out, { c: 0.04 });
  A.span('coping', x0, x1, y - h - 0.16, y - h, AQ.z - T - out * 0.5, AQ.z + T + out * 0.5, { c: 0.02 });
}

export function buildAqueduct(w) {
  const A = new Assembly(w, 'aqueduct', { cell: 1000 });
  A.ground = (x, zz) => land(x, zz) + relief(x, zz);
  const { z, top, spring, low, t: T, pier: PW, bay } = AQ;
  const R = (bay - PW) / 2, deck = top - 0.5;
  for (const x of PIERS) {
    const g = land(x, z), buried = g > spring;
    const y0 = Math.min(footAt(x), g) - 0.4;
    if (buried) continue;
    // A plinth in two steps with cutwaters, the shaft in lifts that draw in as they rise, a moulded impost.
    const base = x > 95 ? g - 1.5 : y0;
    const tall = spring - base;
    if (tall > 8) {
      A.span('masonry', x - PW / 2 - 0.55, x + PW / 2 + 0.55, base, base + 1.5, z - T / 2 - 0.75, z + T / 2 + 0.75, { c: 0.05 });
      A.span('coping', x - PW / 2 - 0.62, x + PW / 2 + 0.62, base + 1.5, base + 1.72, z - T / 2 - 0.82, z + T / 2 + 0.82, { c: 0.05 });
      A.span('masonry', x - PW / 2 - 0.25, x + PW / 2 + 0.25, base + 1.72, base + 3.0, z - T / 2 - 0.4, z + T / 2 + 0.4, { c: 0.05 });
    }
    A.span('masonry', x - PW / 2, x + PW / 2, base, spring - 0.45, z - T / 2, z + T / 2, { c: 0.04 });
    // Pilasters up both faces.
    for (const s of [-1, 1]) A.span('masonry', x - 0.55, x + 0.55, base + (tall > 8 ? 3.0 : 0), deck - 0.6, z + s * (T / 2 + 0.11) - 0.13, z + s * (T / 2 + 0.11) + 0.13, { c: 0.03 });
    A.span('coping', x - PW / 2 - 0.2, x + PW / 2 + 0.2, spring - 0.45, spring, z - T / 2 - 0.3, z + T / 2 + 0.3, { c: 0.05 });
  }
  for (let i = 0; i < PIERS.length - 1; i++) {
    const cx = (PIERS[i] + PIERS[i + 1]) / 2;
    if (land(PIERS[i + 1], z) > spring || land(cx, z) > deck) continue;
    arch(A, cx, spring, R, deck);
    // The lower tier braces the tall piers: from the second terrace down.
    if (cx < 12) {
      arch(A, cx, low - R - 1.1, R, low, {});
      ledge(A, cx - bay / 2, cx + bay / 2, low + 0.02, { h: 0.24, out: 0.3 });
    }
    // Where the joints weep: teeth under the crown, drapes under the ledges.
    if (A.rnd() < 0.75) saltTeeth(A, cx + (A.rnd() - 0.5) * 2, spring + R - 0.02, z, 7, 2.4, 1.3);
    if (cx < 12 && A.rnd() < 0.8) saltTeeth(A, cx + (A.rnd() - 0.5) * 2, low - 1.1, z + 0.4, 6, 2.6, 1.1);
  }
  // The channel: from where it leaves the hill to the head tower.
  const x0 = AQ.tower.x + AQ.tower.w / 2 - 0.2;
  let x1 = PIERS[0]; for (const x of PIERS) if (land(x, z) > spring) x1 = x;
  x1 += bay;
  for (let x = x0; x < x1 - 0.1; x += 12) {
    const b = Math.min(x1, x + 12);
    ledge(A, x, b, deck);
    for (const s of [-1, 1]) {
      A.span('masonry', x, b, deck, top + 0.55, z + s * (T / 2 - 0.2) - 0.24, z + s * (T / 2 - 0.2) + 0.24, { c: 0.02 });
      for (let q = x; q < b - 0.3; q += 1.35) A.span('coping', q + 0.01, Math.min(b, q + 1.34), top + 0.55, top + 0.72 + A.rnd() * 0.03, z + s * (T / 2 - 0.2) - 0.32, z + s * (T / 2 - 0.2) + 0.32);
      if (A.rnd() < 0.85) { const a = x + A.rnd() * 4, l = 3 + A.rnd() * 5; saltDrape(A, [a, deck - 0.46, z + s * T / 2], [Math.min(b, a + l), deck - 0.46, z + s * T / 2], [0, 0, s], 1.6 + A.rnd() * 2.2, Math.round(x * 3 + s)); }
      if (x < 6 && A.rnd() < 0.8) { const a = x + A.rnd() * 3, l = 3 + A.rnd() * 4; saltDrape(A, [a, low - 0.38, z + s * T / 2], [Math.min(b, a + l), low - 0.38, z + s * T / 2], [0, 0, s], 1.4 + A.rnd() * 2.0, Math.round(x * 5 + s)); }
    }
    A.span('brine', x, b, deck, top + 0.1, z - T / 2 + 0.42, z + T / 2 - 0.42, { solid: false });
  }
  // Iron ties through the piers, their plates on both faces.
  for (const x of PIERS) if (x < 40 && land(x, z) < 20) for (const y of [low + 4.4, spring - 2.6]) for (const s of [-1, 1]) {
    A.box('rusted', [0.09, 1.1, 0.06], [x, y, z + s * (T / 2 + 0.27)], { rot: [0, 0, 0.75] });
    A.box('rusted', [0.09, 1.1, 0.06], [x, y, z + s * (T / 2 + 0.27)], { rot: [0, 0, -0.75] });
  }
  repairs(A);
  headTower(A);
  return A.done({ walkThrough: true });
}

/** One bay of the lower tier shored in timber: a scaffold of four standards a lift, ledgers, boards and a ladder. */
function repairs(A) {
  const i = PIERS.findIndex(x => x < 9), x0 = PIERS[i] + 1.7, z0 = AQ.z + AQ.t / 2 + 0.95, z1 = z0 + 1.5;
  const x1 = x0 + 5.4, base = footAt(x0) - 0.1;
  for (const x of [x0, (x0 + x1) / 2, x1]) for (const z of [z0, z1]) A.rod('timber', [x, base, z], [x, base + 13.4, z], 0.07, 7);
  for (let l = 1; l <= 6; l++) {
    const y = base + l * 2.1;
    for (const z of [z0, z1]) A.rod('timber', [x0 - 0.5, y, z + 0.09], [x1 + 0.5, y + 0.03, z + 0.09], 0.05, 6);
    for (const x of [x0, (x0 + x1) / 2, x1]) A.rod('timber', [x + 0.09, y, z0 - 0.4], [x + 0.09, y, z1 + 0.3], 0.05, 6);
    if (l % 2 === 0) for (let b = 0; b < 5; b++) A.span('timber', x0 - 0.4, x1 + 0.4 - (b % 2) * 0.5, y + 0.06, y + 0.11, z0 + 0.05 + b * 0.29, z0 + 0.31 + b * 0.29);
    A.rod('timber', l % 2 ? [x0, y - 2.0, z1 + 0.1] : [x1, y - 2.0, z1 + 0.1], l % 2 ? [x1, y, z1 + 0.1] : [x0, y, z1 + 0.1], 0.045, 6);
  }
  for (const d of [0, 0.42]) A.beam('timberDark', [x0 + 1 + d, base, z1 + 0.6], [x0 + 1 + d, base + 4.5, z1 - 0.1], [0.05, 0.08]);
  for (let r = 0; r < 13; r++) A.beam('timberDark', [x0 + 1, base + 0.35 + r * 0.33, z1 + 0.6 - r * 0.052], [x0 + 1.42, base + 0.35 + r * 0.33, z1 + 0.6 - r * 0.052], 0.035);
}

/** The head tower the channel empties into: a square shaft with buttressed corners, blind arches, an iron tank under a tiled cap. */
function headTower(A) {
  const { x, w: W } = AQ.tower, z = AQ.z, h = W / 2, y1 = AQ.top - 1.6;
  A.span('masonry', x - h, x + h, -0.4, y1, z - h, z + h, { c: 0.05 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (const [a, b, o] of [[-0.4, 4, 0.55], [4, 14, 0.34], [14, y1, 0.16]]) A.span('coping', x + sx * h - 0.55 - (sx < 0 ? o : 0), x + sx * h + 0.55 + (sx > 0 ? o : 0), a, b, z + sz * h - 0.55 - (sz < 0 ? o : 0), z + sz * h + 0.55 + (sz > 0 ? o : 0), { c: 0.05 });
  }
  for (const y of [4, 14, y1]) A.span('coping', x - h - 0.4, x + h + 0.4, y - 0.05, y + 0.32, z - h - 0.4, z + h + 0.4, { c: 0.06 });
  // Tall blind arches on the south and west faces, a slit window in each.
  for (const [y, ht] of [[5.4, 5.6], [15.6, 9.0]]) for (const f of [0, 1]) A.at(x, 0, z, f ? -Math.PI / 2 : 0, () => {
    const R = 1.25;
    for (let i = 0; i < 9; i++) { const a = Math.PI * (i + 0.5) / 9; A.box('coping', [0.45, 0.5, 0.34], [Math.cos(a) * (R + 0.2), y + ht + Math.sin(a) * (R + 0.2), h + 0.08], { rot: [0, 0, a - Math.PI / 2], c: 0.02 }); }
    for (const s of [-1, 1]) A.span('coping', s * (R + 0.2) - 0.22, s * (R + 0.2) + 0.22, y, y + ht, h - 0.09, h + 0.25, { c: 0.02 });
    A.span('coping', -R - 0.6, R + 0.6, y - 0.28, y, h - 0.1, h + 0.36, { c: 0.03 });
    A.span('glassDark', -0.32, 0.32, y + 1, y + ht - 0.4, h - 0.1, h + 0.02, { solid: false });
    for (const yy of [y + 1.6, y + ht * 0.55]) A.span('timberDark', -0.4, 0.4, yy, yy + 0.08, h, h + 0.07, { solid: false });
  });
  // The tank: riveted iron under a pyramid of clay tiles on eight posts.
  A.cyl('redLead', 2.35, 2.35, 3.2, 28, [x, y1 + 2.0, z], { bevel: 0.05 });
  for (const y of [y1 + 0.5, y1 + 1.5, y1 + 2.5, y1 + 3.5]) { A.cyl('rusted', 2.4, 2.4, 0.1, 28, [x, y, z], { open: true, solid: false }); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; A.box('rusted', [0.06, 0.06, 0.06], [x + Math.cos(a) * 2.42, y, z + Math.sin(a) * 2.42], { solid: false }); } }
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * 6.283; A.rod('timberDark', [x + Math.cos(a) * 2.75, y1 + 0.3, z + Math.sin(a) * 2.75], [x + Math.cos(a) * 2.75, y1 + 5.0, z + Math.sin(a) * 2.75], 0.1, 7); }
  cone(A, x, y1 + 4.7, z, 3.5, 2.9);
  // It spills a little over the lip: a long salt beard down the sunny side.
  saltDrape(A, [x - 1.8, y1 + 0.02, z + h + 0.02], [x + 1.9, y1 + 0.02, z + h + 0.02], [0, 0, 1], 6.5, 91, { out: 0.16 });
  saltDrape(A, [x - h - 0.02, y1 + 0.02, z - 1.6], [x - h - 0.02, y1 + 0.02, z + 1.9], [-1, 0, 0], 5, 92, { out: 0.16 });
}

/** A round tiled cone: courses of clay tiles drawing in to a finial. */
export function cone(A, x, y, z, r, h, { seg = 30 } = {}) {
  const rows = Math.max(4, Math.round(Math.hypot(r, h) / 0.5));
  const pos = [], uv = [], col = [], idx = [];
  for (let j = 0; j < rows; j++) {
    const t0 = j / rows, t1 = Math.min(1, (j + 1.12) / rows), n = seg;
    for (let i = 0; i < n; i++) {
      const a0 = i / n * 6.28318, da = 6.28318 / n, tone = 0.72 + A.rnd() * 0.4, b = pos.length / 3;
      for (const [t, lift] of [[t0, 0.08], [t1, 0.015]]) for (const [f, k] of [[0, 0], [0.5, 1], [1, 0]]) {
        const a = a0 + da * f, rr = r * (1 - t) + lift * (0.5 + k * 0.8) * Math.min(1, (1 - t) * 3), sn = Math.sin(a), cs = Math.cos(a);
        pos.push(x + sn * rr, y + h * t + lift * (0.4 + k * 0.6), z + cs * rr); uv.push(a * r, t * h); col.push(tone, tone * 0.98, tone * 0.95);
      }
      idx.push(b, b + 1, b + 3, b + 1, b + 4, b + 3, b + 1, b + 2, b + 4, b + 2, b + 5, b + 4);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  A.geo('tileRoof', g, null);
  A.cyl('timberDark', r - 0.1, r - 0.1, 0.12, seg, [x, y - 0.02, z], { solid: false });
  A.lathe('copper', [[0.16, 0], [0.2, 0.12], [0.08, 0.3], [0.17, 0.5], [0.1, 0.68], [0.02, 1.25]], 10, [x, y + h - 0.1, z], { solid: false });
}
