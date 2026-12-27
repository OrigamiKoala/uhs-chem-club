/**
 * brinewire/deck.js — THE DECK between the tower and the hall, seen from the road and never walked, and THE SWITCHYARD at the foot. On the deck the
 * goliath crane carries a turbine's runner to its pit; the transformers stand in a row, their bushings up to the bars overhead; each sluice's
 * winding house faces its gate house over the road. At the foot two more transformers and the gantry the grid's line leaves from.
 */

import * as THREE from 'three';
import { DECK, WALL, ROOMS } from './barrage-plan.js';
import { bucketer, flush, wall, rectPts, frame, insulator, wire, dome, standPieces } from './build.js';

const Y = DECK, HATCH = [-45, -36, -27, -18, -9, 0, 9, 18, 27];

/** A turbine's runner: a bronze hub like a pear and five broad blades, twisted from the boss to the tip. Its middle at (x, y, z), its shaft up. */
export function runner(B, x, y, z, R = 2.1) {
  B.turn('bronze', [[0.001, -1.35 * R / 2.1], [0.25, -1.3], [0.55, -0.95], [0.78, -0.4], [0.82, 0.1], [0.78, 0.5], [0.9, 0.62], [0.9, 0.85], [0.42, 0.9], [0.42, 1.5], [0.6, 1.52], [0.6, 1.68], [0.001, 1.7]].map(([r, h]) => [r * R / 2.1, h * R / 2.1]), x, y, z, { seg: 36 });
  for (let b = 0; b < 5; b++) {
    const a0 = b / 5 * Math.PI * 2, n = 7, m = 9, pos = [], nor = [], uv = [], idx = [];
    for (const side of [1, -1]) for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const t = i / n, r = R * (0.36 + 0.64 * t), s = j / m - 0.5, chord = 0.62 + 0.5 * t, a = a0 + s * chord * (1 - 0.35 * Math.abs(s * 2) ** 3 * t), pitch = 1.0 - 0.62 * t;
      const h = Math.sin(pitch) * s * chord * r * 0.95 + side * 0.055 * (1 - (2 * s) ** 2) * (1.2 - 0.8 * t);
      pos.push(x + Math.sin(a) * r, y + h, z + Math.cos(a) * r); nor.push(0, side, 0); uv.push(r, s * r);
    }
    const w = m + 1, o = (n + 1) * w;
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = i * w + j; idx.push(p, p + w, p + 1, p + 1, p + w, p + w + 1, o + p, o + p + 1, o + p + w, o + p + 1, o + p + w + 1, o + p + w); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    // Wound so that the upper face looks up.
    const N = g.attributes.normal; if (N.getY(Math.floor(o / 2)) < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
    B.geo('bronze', g);
  }
}

/** A transformer on its plinth at (x, y, z), long side along z: finned tank, conservator, bushings. Returns the tops of its three high bushings. */
export function transformer(B, x, y, z, { s = 1, high = 1.5 } = {}) {
  const bx = (k, w, h, d, a, b, c) => B.box(k, w * s, h * s, d * s, x + a * s, y + b * s, z + c * s);
  bx('concrete', 3.0, 0.4, 4.6, 0, 0.2, 0); for (const a of [-0.7, 0.7]) bx('machined', 0.1, 0.12, 4.4, a, 0.46, 0); for (const c of [-1.3, 1.3]) for (const a of [-0.7, 0.7]) B.cyl('castIron', 0.17 * s, 0.17 * s, 0.1 * s, 16, x + a * s, y + 0.6 * s, z + c * s, 0, 0, Math.PI / 2);
  bx('enamelGrey', 1.5, 2.1, 3.0, 0, 1.75, 0); bx('enamelGrey', 1.75, 0.14, 3.25, 0, 2.86, 0); bx('enamelGrey', 1.75, 0.14, 3.25, 0, 0.75, 0);
  for (let i = 0; i < 12; i++) for (const q of [-1, 1]) B.bolts([[x + q * 0.8 * s, y + 2.93 * s, z + (-1.5 + i * 0.272) * s]], [0, 1, 0], 0.035 * s, 0.05 * s);
  // Radiators: banks of thin plates hung off the tank on two headers.
  for (const q of [-1, 1]) for (const c of [-0.95, 0, 0.95]) { for (const h of [1.0, 2.5]) B.cyl('enamelGrey', 0.07 * s, 0.07 * s, 0.4 * s, 10, x + q * 0.92 * s, y + h * s, z + c * s, 0, 0, Math.PI / 2); for (let i = 0; i < 9; i++) bx('enamelGrey', 0.42, 1.72, 0.022, q * 1.2, 1.75, c + (i - 4) * 0.085); }
  B.cyl('enamelGrey', 0.33 * s, 0.33 * s, 2.5 * s, 22, x + 0.45 * s, y + 3.75 * s, z, Math.PI / 2, 0, 0); for (const c of [-0.8, 0.8]) bx('enamelGrey', 0.1, 0.7, 0.1, 0.45, 3.2, c); B.pipe('enamelGrey', [[x + 0.45 * s, y + 3.45 * s, z + 0.3 * s], [x + 0.45 * s, y + 2.9 * s, z + 0.3 * s]], 0.05 * s); B.cyl('glass', 0.05, 0.05, 0.3, 10, x + 0.8 * s, y + 3.75 * s, z + 1.27 * s);
  const tops = []; for (const c of [-0.95, 0, 0.95]) { B.cyl('enamelGrey', 0.2 * s, 0.22 * s, 0.25 * s, 16, x - 0.42 * s, y + 3.05 * s, z + c * s); tops.push(insulator(B, x - 0.42 * s, y + 3.15 * s, z + c * s, high * s, 0.17 * s, { cap: 'copper' })); }
  bx('enamelDark', 0.35, 0.8, 0.6, 0, 1.5, 1.7); B.pipe('darkSteel', [[x, y + 1.1 * s, z + 1.75 * s], [x, y + 0.02, z + 1.75 * s]], 0.045 * s);
  return tops;
}

/** The goliath crane astride the deck at z: riveted box legs on bogies, twin girders, the crab with its drum, the runner hung over its pit. */
function crane(B, z) {
  const xs = [-20.6, 0.6], top = Y + 10.2, C = 'paintYellow';
  for (const x of xs) {
    B.box(C, 0.75, 0.7, 7.4, x, Y + 1.0, z);
    for (const d of [-2.9, -1.9, 1.9, 2.9]) { B.cyl('castIron', 0.36, 0.36, 0.16, 22, x, Y + 0.5, z + d, 0, 0, Math.PI / 2); B.cyl('machined', 0.09, 0.09, 0.6, 12, x, Y + 0.5, z + d, 0, 0, Math.PI / 2); }
    for (const d of [-2.4, 2.4]) B.box(C, 0.6, 0.35, 1.9, x, Y + 0.62, z + d);
    for (const s of [-1, 1]) {
      const q = (w, d, y, c) => [[x - w, y, c + d], [x + w, y, c + d], [x + w, y, c - d], [x - w, y, c - d]]; B.hexa(C, q(0.24, 0.3, Y + 1.3, z + s * 2.9), q(0.42, 0.42, top, z + s * 1.5));
      for (let i = 1; i < 12; i++) { const t = i / 12, y = Y + 1.3 + (top - Y - 1.3) * t, c = z + s * (2.9 - 1.4 * t), w = 0.24 + 0.18 * t, d = 0.3 + 0.12 * t; B.box(C, w * 2 + 0.07, 0.06, d * 2 + 0.07, x, y, c); }
    }
    B.box(C, 0.4, 0.45, 4.4, x, Y + 5.2, z); for (const s of [-1, 1]) B.beam(C, [x, Y + 1.4, z + s * 2.7], [x, Y + 5.0, z - s * 1.9], 0.16, 0.16);
  }
  for (const d of [-1.5, 1.5]) {
    B.box(C, 24.6, 1.5, 0.62, -10, top + 0.75, z + d); B.box(C, 24.7, 0.07, 0.8, -10, top + 1.5, z + d); B.box(C, 24.7, 0.07, 0.8, -10, top, z + d); B.box('machined', 24, 0.08, 0.08, -10, top + 1.57, z + d);
    for (let x = -21.6; x < 2; x += 1.2) B.box(C, 0.07, 1.42, 0.72, x, top + 0.75, z + d);
  }
  for (const x of [-22, 2]) B.box(C, 0.5, 1.2, 3, x, top + 0.75, z);
  B.box('tread', 24, 0.05, 0.7, -10, top + 1.5, z + 2.3); B.handrail([-22, top + 1.52, z + 2.62], [2, top + 1.52, z + 2.62], { feet: false }); B.ladder([0.6, Y + 1.4, z - 3.6], top - Y, 'x', -1, {});
  for (let y = Y + 1.6; y < top; y += 1.7) for (const s of [-0.2, 0.2]) B.beam('rail', [0.6 + s, y, z - 3.55], [0.6 + s, y, z - 2.9 + 1.4 * (y - Y - 1.3) / (top - Y - 1.3)], 0.05, 0.05); B.box('tread', 1.2, 0.05, 2.0, 0.6, top + 1.5, z - 2.7);
  // The crab: drum, gears, motor under a tin roof; its rope, block and beam.
  const cx = -7.4; B.box('enamelGrey', 2.8, 0.3, 3.5, cx, top + 1.85, z); B.cyl('castIron', 0.5, 0.5, 2.2, 26, cx - 0.3, top + 2.6, z, Math.PI / 2, 0, 0); for (const d of [-1.2, 1.2]) B.cyl('castIron', 0.78, 0.78, 0.09, 30, cx - 0.3, top + 2.6, z + d, Math.PI / 2, 0, 0); B.cyl('enamel', 0.36, 0.36, 1.0, 20, cx + 0.9, top + 2.4, z + 0.5, Math.PI / 2, 0, 0);
  for (const a of [-1.3, 1.3]) for (const d of [-1.6, 1.6]) B.box(C, 0.09, 2.0, 0.09, cx + a, top + 3.0, z + d); const P = 3.2; B.hexa('roofSheet', [[cx - 1.6, top + 4, z + 1.9], [cx + 1.6, top + 4, z + 1.9], [cx + 1.6, top + 4, z - 1.9], [cx - 1.6, top + 4, z - 1.9]], [[cx - 1.6, top + 4.05, z + 1.9], [cx + 1.6, top + 4.05, z + 1.9], [cx + 1.6, top + 4.4, z - 1.9], [cx - 1.6, top + 4.4, z - 1.9]]); void P;
  const ry = Y + 4.2; for (const s of [-1, 1]) for (const d of [-0.22, 0.22]) B.rod('darkSteel', [cx + s * 0.16, ry + 3.5, z + d], [cx + s * 0.16, top + 2.3, z + d], 0.02, 5); B.box(C, 0.55, 0.9, 0.7, cx, ry + 3.2, z); for (const s of [-1, 1]) B.cyl('machined', 0.4, 0.4, 0.09, 24, cx + s * 0.18, ry + 3.4, z, 0, 0, Math.PI / 2); B.ring('machined', 0.24, 0.07, cx, ry + 2.5, z, { axis: 'x', seg: 20 });
  for (let i = 0; i < 3; i++) { const a = i * 2.094; B.rod('darkSteel', [cx, ry + 2.35, z], [cx + Math.sin(a) * 0.5, ry + 1.6, z + Math.cos(a) * 0.5], 0.03, 6); }
  runner(B, cx, ry, z, 2.2);
}

/** A sluice's winding house on the deck: brick and dressed stone, an arched door, louvred sides, a hipped copper roof, its shaft out over the parapet. */
function windingHouse(B, z) {
  const x0 = -21.9, x1 = -17.7, z0 = z - 2.5, z1 = z + 2.5, top = Y + 3.6, d = [{ c: z, half: 0.8, y0: Y, y1: Y + 2.6 }];
  for (const [a, b, h] of [[x0, x0 + 0.35, [{ c: z, half: 1.0, y0: Y + 1.3, y1: Y + 3.0 }]], [x1 - 0.35, x1, d]]) wall(B, 'block', 'x', a, b, rectPts(z0, z1, Y, top), h);
  for (const [a, b] of [[z0, z0 + 0.35], [z1 - 0.35, z1]]) { wall(B, 'block', 'z', a, b, rectPts(x0 + 0.35, x1 - 0.35, Y, top), [{ c: (x0 + x1) / 2, half: 0.9, y0: Y + 1.2, y1: Y + 2.6, flat: true }]); for (let i = 0; i < 9; i++) B.box('enamel', 1.8, 0.03, 0.2, (x0 + x1) / 2, Y + 1.28 + i * 0.155, (a + b) / 2, 0.6, 0, 0); }
  frame(B, 'x', x0 + 0.18, { c: z, half: 1.0, y0: Y + 1.3, y1: Y + 3.0 }, { nu: 3, pane: 0.6, sill: 'coping', out: -0.3, glass: 'glassDark' }); B.box('enamel', 0.08, 2.5, 1.55, x1 - 0.2, Y + 1.25, z); for (const h of [0.6, 1.4]) B.box('timberDark', 0.03, 0.6, 1.1, x1 - 0.15, Y + h, z);
  for (const x of [x0, x1]) for (const c of [z0, z1]) B.box('ashlar', 0.55, top - Y, 0.55, x, (top + Y) / 2, c); B.box('coping', x1 - x0 + 0.8, 0.28, 5.8, (x0 + x1) / 2, top + 0.1, z);
  const q = (e, y, r) => [[x0 - e, y, z1 + r], [x1 + e, y, z1 + r], [x1 + e, y, z0 - r], [x0 - e, y, z0 - r]]; B.hexa('copperBox', q(0.5, top + 0.24, 0.5), [[x0 + 1.9, top + 1.9, z + 0.5], [x1 - 1.9, top + 1.9, z + 0.5], [x1 - 1.9, top + 1.9, z - 0.5], [x0 + 1.9, top + 1.9, z - 0.5]]); B.turn('copperBox', [[0.3, 1.8], [0.3, 2.2], [0.42, 2.3], [0.1, 2.7], [0.001, 3.1]], (x0 + x1) / 2, top, z, { seg: 14 });
}

export function buildDeck(w) {
  const g = new THREE.Group(); g.name = 'deck-plant'; g.userData.noMerge = true;
  const B = bucketer(), z0 = -48.6, z1 = 32.4;
  // The crane's rails in their chairs; the cable trench's lids; the hatches over the turbines' pits, one drawn off beside its hole.
  for (const x of [-20.6, 0.6]) { B.span('concrete', x - 0.45, x + 0.45, Y, Y + 0.1, z0, z1); B.span('machined', x - 0.05, x + 0.05, Y + 0.1, Y + 0.24, z0, z1); for (let z = z0 + 0.5; z < z1; z += 1.1) B.box('castIron', 0.42, 0.06, 0.2, x, Y + 0.13, z); }
  for (let z = z0; z < z1 - 0.9; z += 1.0) B.span('tread', 1.6, 3.0, Y + 0.0, Y + 0.05, z + 0.01, z + 0.99);
  for (const z of HATCH) {
    if (z === 9) { B.span('concrete', -10.4, -4.4, Y, Y + 0.35, z - 2.95, z - 2.6); B.span('concrete', -10.4, -4.4, Y, Y + 0.35, z + 2.6, z + 2.95); for (const x of [-10.4, -4.75]) B.span('concrete', x, x + 0.35, Y, Y + 0.35, z - 2.6, z + 2.6); B.span('void', -10.05, -4.75, Y + 0.005, Y + 0.02, z - 2.6, z + 2.6); continue; }
    B.box('concrete', 6.0, 0.3, 5.9, -7.4, Y + 0.15, z); B.box('rivet', 5.5, 0.14, 5.4, -7.4, Y + 0.36, z); for (const a of [-2.75, -0.92, 0.92, 2.75]) B.box('darkSteel', 0.12, 0.2, 5.4, -7.4 + a, Y + 0.4, z); for (const a of [-1.8, 1.8]) for (const c of [-1.8, 1.8]) B.ring('castIron', 0.16, 0.035, -7.4 + a, Y + 0.58, z + c, { axis: 'x', seg: 16 });
  }
  crane(B, 9);
  for (const r of ROOMS.slice(0, 2)) windingHouse(B, (r.rect.minZ + r.rect.maxZ) / 2);
  // THE TRANSFORMERS in their bays between blast walls, the bars over them on porcelain, two portals carrying the lines away.
  const bays = [-29.5, -22.5, -15.5], tx = -14, by = Y + 7.0;
  for (const z of [-33.1, -26, -19, -11.9]) { B.box('cast', 4.4, 3.6, 0.35, tx, Y + 1.8, z); B.box('coping', 4.6, 0.18, 0.55, tx, Y + 3.69, z); }
  for (const z of bays) { const t = transformer(B, tx, Y, z); t.forEach((p, i) => { const x = tx - 1.6 + i * 1.6; wire(B, 'copper', p, [x, by, p[2]], -0.15, 0.022, 6, 8); }); }
  for (const z of [-34.6, -22.5 + 0.0, -10.4]) { for (const x of [tx - 2.8, tx + 2.8]) { for (const [a, c] of [[-0.22, -0.22], [0.22, -0.22], [0.22, 0.22], [-0.22, 0.22]]) B.angle('steel', [x + a, Y, z + c], [x + a, by + 1.3, z + c], 0.08); for (let i = 0; i < 9; i++) for (const c of [-0.22, 0.22]) B.beam('steel', [x - 0.22, Y + 0.3 + i * 0.86, z + c], [x + 0.22, Y + 1.16 + i * 0.86, z + c], 0.05, 0.02); B.box('concrete', 0.9, 0.3, 0.9, x, Y + 0.15, z); } if (z === -22.5) { /* between two plinth walls the middle portal stands astride the tank */ } for (const c of [-0.22, 0.22]) for (const h of [0.9, 1.3]) B.angle('steel', [tx - 3, by + h, z + c], [tx + 3, by + h, z + c], 0.07); for (let i = 0; i < 3; i++) insulator(B, tx - 1.6 + i * 1.6, by + 0.85, z, 0.72, 0.13, { dir: [0, -1, 0], cap: 'copper' }); }
  for (let i = 0; i < 3; i++) B.rod('copper', [tx - 1.6 + i * 1.6, by + 0.08, -34.9], [tx - 1.6 + i * 1.6, by + 0.08, -10.1], 0.04, 10);
  // The spare runner on its timbers, and a length of shaft.
  for (const s of [-1.0, 1.0]) B.box('timberDark', 0.35, 0.35, 4.4, -14 + s, Y + 0.17, 25.5); runner(B, -14, Y + 1.72, 25.5, 2.2); B.cyl('machined', 0.42, 0.42, 5.2, 28, -14.6, Y + 0.8, 18.6, Math.PI / 2, 0, 0); for (const s of [-2.6, 2.6]) B.cyl('machined', 0.72, 0.72, 0.18, 28, -14.6, Y + 0.8, 18.6 + s, Math.PI / 2, 0, 0); for (const s of [-1.5, 1.5]) B.box('timberDark', 1.6, 0.38, 0.35, -14.6, Y + 0.19, 18.6 + s);
  flush(w.ctx, B.buckets, g, 'deck', { cell: 200 });
  standPieces(w, g, [['bellows:compressor', -16.4, Y, 3.0, 0.4], ['bellows:drum', -12.4, Y, 3.2, 0.3], ['bellows:drum', -11.8, Y, 3.5, 1.2], ['bellows:crate', -16.2, Y, 29.8, 0.3], ['bellows:crate', -15.4, Y, 30.4, 1.2], ['bellows:trolley', -11.6, Y, 21.6, 0.8]], { name: 'deck-things' });
  void dome; void WALL;
  g.userData.colliders = [];
  return g;
}

/** THE SWITCHYARD at the foot, north of the cage: transformers behind it, the gantry over them, breakers and isolators on their posts. */
export function buildSwitchyard(w) {
  const g = new THREE.Group(); g.name = 'switchyard'; g.userData.noMerge = true;
  const B = bucketer(), cols = [], z = -90.6;
  for (const x of [8.6, 13.8]) {
    const t = transformer(B, x, 0, -86.4, { s: 0.92, high: 1.4 }); cols.push({ minX: x - 1.6, maxX: x + 1.6, minZ: -88.7, maxZ: -84.1 });
    t.forEach((p, i) => wire(B, 'copper', p, [x - 0.9 + i * 0.9, 6.0, z], 0.25, 0.02, 6, 10));
    for (let i = 0; i < 3; i++) insulator(B, x - 0.9 + i * 0.9, 6.8, z, 0.72, 0.12, { dir: [0, -1, 0], cap: 'copper' });
  }
  for (const x of [5.4, 18.4]) { for (const [a, c] of [[-0.4, -0.4], [0.4, -0.4], [0.4, 0.4], [-0.4, 0.4]]) B.angle('steel', [x + a, 0, z + c], [x + a * 0.7, 7.6, z + c * 0.7], 0.11); for (let i = 0; i < 7; i++) for (const c of [-1, 1]) { const k = t => 0.4 - 0.12 * t / 7.6, a = i * 1.05 + 0.2, b = a + 1.05; B.beam('steel', [x - k(a), a, z + c * k(a)], [x + k(b), b, z + c * k(b)], 0.06, 0.02); B.beam('steel', [x + c * k(a), a, z + k(a)], [x + c * k(b), b, z - k(b)], 0.02, 0.06); } B.box('concrete', 1.3, 0.3, 1.3, x, 0.15, z); cols.push({ x, z, r: 0.75 }); }
  for (const c of [-0.28, 0.28]) for (const h of [6.9, 7.6]) B.angle('steel', [5.2, h, z + c], [18.6, h, z + c], 0.09);
  for (let i = 0; i < 12; i++) for (const c of [-0.28, 0.28]) B.beam('steel', [5.4 + i * 1.083, i % 2 ? 6.9 : 7.6, z + c], [5.4 + (i + 1) * 1.083, i % 2 ? 7.6 : 6.9, z + c], 0.05, 0.02);
  for (const c of [-0.35, 0.35]) B.rod('copper', [6, 6.02, z + c * 0.0], [16, 6.02, z + c * 0.0], 0.035, 8);
  flush(w.ctx, B.buckets, g, 'switchyard', { cell: 200 });
  g.userData.colliders = cols;
  return g;
}
