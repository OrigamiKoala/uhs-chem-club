/**
 * teeter/incline.js — The water-balance incline: a twin-track viaduct from the shelf down to the drying floor, its winding
 * house at the head, and the salt barn at its foot.
 *
 * HOW IT WORKS, and why it stands on this world: two cars hang on one rope over the great sheaves. The car at the top has
 * its tank filled with brine until it is the heavier; it runs down and draws the other, loaded with salt, up past it. At the
 * bottom it empties. Nothing drives it but the difference between the two sides, and it runs both ways all day.
 *
 * It keeps south of the walk (the dikes end at z 40.6, the shelf at z 44.6); its trestles stand clear of every wall and kerb.
 */

import * as THREE from 'three';
import { LEVEL, FACE, PAN, DIKE_W, SHELF } from './terrace-plan.js';
import { Assembly, sheet, saltHeap, saltDrape, gableRoof } from './assembly.js';
import { barrel, sack } from './things.js';

export const INC = { x0: -50, x1: 66, y0: 5.4, y1: 30.6, z: 52, gauge: 1.5, tracks: [49.6, 54.4], period: 96 };
const SL = (INC.y1 - INC.y0) / (INC.x1 - INC.x0);
const ANG = Math.atan(SL);
const deckY = x => INC.y0 + (x - INC.x0) * SL;
const floorAt = x => { let k = 0; for (const w of [1, 2, 3, 4]) if (x < FACE[w] + 0.5) k = w; return LEVEL[k] + (k === 4 ? 0 : PAN.floor); };

function viaduct(A) {
  // Trestles every seven metres or so, shifted off any wall, dike strip edge or kerb they would land on.
  const xs = [];
  for (let x = INC.x0 + 3; x < INC.x1 - 2; x += 7) {
    let q = x;
    for (const w of [1, 2, 3, 4]) { if (Math.abs(q - (FACE[w] + 0.5)) < 1.6) q = FACE[w] + 0.5 + (q > FACE[w] + 0.5 ? 1.8 : -1.8); const kb = FACE[w] - DIKE_W - 0.3; if (w < 4 && Math.abs(q - kb) < 1.1) q = kb + (q > kb ? 1.2 : -1.2); }
    if (Math.abs(q - 61.7) < 1.1) q = 60.4;
    xs.push(q);
  }
  for (const x of xs) {
    const g = floorAt(x), top = deckY(x) - 1.15, h = top - g;
    for (const [i, zc] of [INC.tracks[0] - 1.35, INC.tracks[0] + 1.35, INC.tracks[1] - 1.35, INC.tracks[1] + 1.35].entries()) {
      const lean = (i === 0 ? -1 : i === 3 ? 1 : 0) * h * 0.14;
      A.beam('redLead', [x, g + 0.5, zc + lean], [x, top, zc], [0.26, 0.26]);
      for (const s of [-1, 1]) A.box('redLead', [0.03, 0.34, 0.34], [x + s * 0.14, top - 0.15, zc], { solid: false });
      A.box('masonry', [1.1, 0.9, 1.1], [x, g + 0.2, zc + lean], { c: 0.05 });
      A.box('coping', [1.2, 0.12, 1.2], [x, g + 0.68, zc + lean], { c: 0.03 });
    }
    A.span('redLead', x - 0.15, x + 0.15, top - 0.02, top + 0.26, INC.tracks[0] - 2.1, INC.tracks[1] + 2.1);
    const n = Math.max(1, Math.round(h / 3.4)), a = INC.tracks[0] - 1.35, b = INC.tracks[1] + 1.35;
    for (let i = 0; i < n; i++) {
      const y0 = g + 0.8 + (h - 1) * i / n, y1 = g + 0.8 + (h - 1) * (i + 1) / n, l0 = (top - y0) * 0.14, l1 = (top - y1) * 0.14;
      A.beam('redLead', [x + 0.1, y0, a - l0], [x + 0.1, y1, INC.z - 1.05], 0.1); A.beam('redLead', [x - 0.1, y1, a - l1], [x - 0.1, y0, INC.z - 1.05], 0.1);
      A.beam('redLead', [x + 0.1, y0, b + l0], [x + 0.1, y1, INC.z + 1.05], 0.1); A.beam('redLead', [x - 0.1, y1, b + l1], [x - 0.1, y0, INC.z + 1.05], 0.1);
      A.span('redLead', x - 0.09, x + 0.09, y1 - 0.1, y1 + 0.08, a - l1, b + l1);
    }
  }
  // Four lattice girders, their chords and web in one plane under each rail.
  const p = 1.75, N = Math.round((INC.x1 - INC.x0) / p), dx = (INC.x1 - INC.x0) / N;
  for (const zt of INC.tracks) for (const s of [-1, 1]) {
    const z = zt + s * INC.gauge / 2 * 1.5;
    for (let i = 0; i < N; i += 8) {
      const a = INC.x0 + i * dx, b = Math.min(INC.x1, a + 8 * dx);
      for (const o of [-0.18, -0.92]) A.beam('redLead', [a, deckY(a) + o, z], [b, deckY(b) + o, z], [0.14, 0.2]);
    }
    for (let i = 0; i < N; i++) {
      const a = INC.x0 + i * dx, b = a + dx, up = i % 2;
      A.beam('redLead', [a, deckY(a) + (up ? -0.18 : -0.92), z], [b, deckY(b) + (up ? -0.92 : -0.18), z], [0.08, 0.1]);
      if (up) A.beam('redLead', [a, deckY(a) - 0.92, z], [a, deckY(a) - 0.18, z], 0.08);
    }
  }
  // Sleepers, rails, the rope's rollers, and a boarded walk between the tracks with its handrails.
  for (const zt of INC.tracks) {
    for (let x = INC.x0 + 0.4; x < INC.x1; x += 0.92) A.box('timberDark', [0.22, 0.14, 2.7], [x, deckY(x) - 0.04, zt], { rot: [0, 0, ANG] });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const a = INC.x0 + (INC.x1 - INC.x0) * i / 6, b = INC.x0 + (INC.x1 - INC.x0) * (i + 1) / 6; A.beam('steel', [a, deckY(a) + 0.1, zt + s * INC.gauge / 2], [b, deckY(b) + 0.1, zt + s * INC.gauge / 2], [0.13, 0.07]); }
    for (let x = INC.x0 + 4; x < INC.x1 - 2; x += 6) A.cyl('rusted', 0.1, 0.1, 0.4, 8, [x, deckY(x) + 0.12, zt], { rot: [Math.PI / 2, 0, 0], solid: false });
    A.rod('rubber', [INC.x0 + 2, deckY(INC.x0 + 2) + 0.26, zt], [INC.x1 + 4, deckY(INC.x1 + 4) + 0.26, zt], 0.022, 5, { solid: false });
  }
  for (let b = 0; b < 3; b++) for (let i = 0; i < 20; i++) { const a = INC.x0 + (INC.x1 - INC.x0) * i / 20, c = INC.x0 + (INC.x1 - INC.x0) * (i + 0.995) / 20; A.beam('timber', [a, deckY(a) + 0.06, INC.z - 0.42 + b * 0.42], [c, deckY(c) + 0.06, INC.z - 0.42 + b * 0.42], [0.05, 0.38]); }
  for (const s of [-1, 1]) {
    const z = s > 0 ? INC.tracks[1] + 1.9 : INC.tracks[0] - 1.9;
    for (let x = INC.x0; x <= INC.x1; x += 2.9) A.beam('redLead', [x, deckY(x) - 0.2, z], [x, deckY(x) + 1.05, z], 0.06);
    for (const h of [0.55, 1.05]) A.rod('redLead', [INC.x0, deckY(INC.x0) + h, z], [INC.x1, deckY(INC.x1) + h, z], 0.03, 5);
    for (let x = INC.x0; x <= INC.x1; x += 5.8) A.beam('redLead', [x, deckY(x) - 0.22, z], [x, deckY(x) - 0.22, z - s * 0.9], 0.08);
  }
}

/** An opening's dressed stone surround: jambs, an arch of cut stones and a sill, on a wall whose face is at z = `f` (local). */
export function dressedArch(A, w, h, f, { y = 0, sill = true, dark = 'glassDark', bars = true, out = 0.16, c = 0.025 } = {}) {
  const R = w / 2;
  for (const s of [-1, 1]) for (let i = 0; i < Math.round(h / 0.5); i++) A.box('coping', [i % 2 ? 0.34 : 0.48, 0.48, 0.5], [s * (R + (i % 2 ? 0.17 : 0.24)), y + 0.25 + i * 0.5, f - 0.25 + out], { c });
  const n = 9;
  for (let i = 0; i < n; i++) { const a = Math.PI * (i + 0.5) / n, k = i === 4; A.box('coping', [Math.PI * (R + 0.23) / n * 0.985, k ? 0.62 : 0.46, 0.5 + (k ? 0.1 : 0)], [Math.cos(a) * (R + 0.23), y + h + Math.sin(a) * (R + 0.23), f - 0.25 + out], { rot: [0, 0, a - Math.PI / 2], c, taper: ['x', R + 0.23] }); }
  if (sill) A.box('coping', [w + 1.0, 0.24, 0.62], [0, y - 0.1, f - 0.22 + out], { c: 0.03 });
  if (dark) {
    const g = [[-R, 0], [R, 0], [R, h], ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (i + 1) / 10; return [Math.cos(a) * R, h + Math.sin(a) * R]; }), [-R, h]];
    A.slab(dark, g, 0.06, [0, y, f + 0.01]);
    if (bars) { for (let i = 1; i < 4; i++) A.box('timberDark', [0.06, h + R * (i === 2 ? 1 : 0.72), 0.06], [-R + w * i / 4, y + (h + R * (i === 2 ? 1 : 0.72)) / 2, f + 0.05], { solid: false }); for (let yy = 0.7; yy <= h + 0.2; yy += 0.8) A.box('timberDark', [w, 0.06, 0.06], [0, y + yy, f + 0.05], { solid: false }); }
  }
}

/** The winding house: a stone base of arches from the shelf up to the platform, a hall over it, the sheaves in the open gable. */
function windingHouse(A) {
  const x0 = 67.5, x1 = 83, z0 = 45.8, z1 = 58.2, y0 = LEVEL[0], yP = 30.4, yE = 37.2;
  const cz = (z0 + z1) / 2;
  A.span('masonry', x0 - 0.35, x1 + 0.35, y0 - 0.5, y0 + 0.9, z0 - 0.35, z1 + 0.35, { c: 0.05 });
  A.span('masonry', x0, x1, y0 + 0.9, yP, z0, z1, { c: 0.05 });
  for (const y of [yP - 0.3, yE - 0.1]) A.span('coping', x0 - 0.35, x1 + 0.35, y, y + 0.34, z0 - 0.35, z1 + 0.35, { c: 0.06 });
  // Corner quoins, long and short.
  for (const x of [x0, x1]) for (const z of [z0, z1]) for (let i = 0; i < 30; i++) { const l = i % 2, y = y0 + 0.9 + i * 0.5; if (y > yE - 0.6 || (y > yP - 0.8 && y < yP + 0.05)) continue; A.box('coping', [l ? 0.98 : 0.6, 0.485, l ? 0.6 : 0.98], [x + (x === x0 ? 1 : -1) * (l ? 0.4 : 0.21), y + 0.25, z + (z === z0 ? 1 : -1) * (l ? 0.21 : 0.4)], { c: y < y0 + 5 ? 0.03 : 0 }); }
  // The north front, to the shelf: three tall arches at the ground, five windows over them.
  A.at(0, 0, z0, Math.PI, () => {
    for (const x of [-70.4, -75.25, -80.1]) A.at(x, y0 + 0.9, 0, 0, () => dressedArch(A, 2.6, 3.4, 0, { sill: false, dark: 'timberDark', bars: false }));
    for (let i = 0; i < 5; i++) A.at(-69.6 - i * 2.85, yP + 1.6, 0, 0, () => dressedArch(A, 1.3, 2.3, 0));
  });
  // Door leaves: boards, ledges, ring handles on the three arches.
  for (const x of [70.4, 75.25, 80.1]) { for (let b = 0; b < 6; b++) A.box('paintBlue', [0.4, 3.9, 0.08], [x - 1.05 + b * 0.42, y0 + 2.85, z0 - 0.07]); for (const y of [1.6, 4.2]) A.box('darkSteel', [2.3, 0.12, 0.04], [x, y0 + y, z0 - 0.13], { solid: false }); }
  A.at(x1, 0, cz, Math.PI / 2, () => { for (const z of [-3.4, 0, 3.4]) A.at(z, yP + 1.6, 0, 0, () => dressedArch(A, 1.5, 2.3, 0, { c: 0 })); });
  A.at(0, 0, z1, 0, () => { for (let i = 0; i < 5; i++) A.at(69.6 + i * 2.85, yP + 1.6, 0, 0, () => dressedArch(A, 1.3, 2.3, 0, { c: 0 })); });
  // The hall's walls: the west end is open to the tracks between three piers.
  A.span('masonry', x0, x1, yP, yE, z0, z0 + 0.7, { c: 0.03 });
  A.span('masonry', x0, x1, yP, yE, z1 - 0.7, z1, { c: 0.03 });
  A.span('masonry', x1 - 0.7, x1, yP, yE, z0 + 0.7, z1 - 0.7, { c: 0.03 });
  for (const z of [z0 + 0.8, cz, z1 - 0.8]) A.span('masonry', x0, x0 + 1.0, yP, yE, z - 0.6, z + 0.6, { c: 0.04 });
  for (const zt of INC.tracks) A.at(x0 + 0.5, yP, zt, -Math.PI / 2, () => { for (let i = 0; i < 11; i++) { const a = Math.PI * (i + 0.5) / 11; A.box('coping', [0.562, 0.6, 1.2], [Math.cos(a) * 2.0, 4.4 + Math.sin(a) * 2.0, 0], { rot: [0, 0, a - Math.PI / 2], c: 0.03, taper: ['x', 2.0] }); } });
  // The wall over the two arches, up to the eaves.
  {
    const o = [[(z1 - z0) / 2 - 0.1, 0], [(z1 - z0) / 2 - 0.1, yE - yP - 4.35], [-(z1 - z0) / 2 + 0.1, yE - yP - 4.35], [-(z1 - z0) / 2 + 0.1, 0]];
    for (const zt of [...INC.tracks].sort((a, b) => b - a)) for (let i = 0; i <= 10; i++) { const a = Math.PI * (1 - i / 10); o.push([cz - zt + Math.cos(a) * 1.8, Math.sin(a) * 1.8]); }
    A.slab('masonry', o, 0.8, [x0 + 0.5, yP + 4.4, cz], { ry: Math.PI / 2 });
  }
  gableRoof(A, x0, x1, z0, z1, yE + 0.24, 3.9, { axis: 'x', over: 0.8, pitch: 0.52, course: 0.78 });
  for (const x of [x0 + 0.3, x1 - 0.3]) A.slab('masonry', [[-(z1 - z0) / 2, 0], [(z1 - z0) / 2, 0], [0, 3.75]], 0.6, [x, yE + 0.2, cz], { ry: Math.PI / 2 });
  // The headframe over the west gable: four steel legs carrying the sheaves' bearings.
  for (const zt of INC.tracks) {
    for (const s of [-1, 1]) {
      A.beam('redLead', [x0 - 0.4, yP - 0.2, zt + s * 0.85], [x0 - 1.7, yP + 5.3, zt + s * 0.62], 0.26);
      A.beam('redLead', [x0 - 4.6, yP - 0.8, zt + s * 0.85], [x0 - 2.1, yP + 5.3, zt + s * 0.62], 0.26);
      A.beam('redLead', [x0 - 4.0, yP + 0.8, zt + s * 0.8], [x0 - 0.9, yP + 2.6, zt + s * 0.76], 0.12);
      A.box('castIron', [1.0, 0.5, 0.3], [x0 - 1.9, yP + 5.4, zt + s * 0.62], { c: 0.04 });
    }
    // The platform's edge and the rope from sheave to hall.
    A.rod('rubber', [x0 - 1.9, yP + 7.35, zt], [x0 + 3, yP + 6.0, zt], 0.022, 5, { solid: false });
  }
  A.span('timber', x0 - 5.2, x0, yP - 0.14, yP, cz - 0.7, cz + 0.7);
  for (const z of [INC.tracks[0] - 2.3, INC.tracks[1] + 2.3]) { A.span('timber', x0 - 5.2, x0 + 0.1, yP - 0.14, yP, z - 0.6, z + 0.6); for (let i = 0; i < 5; i++) A.span('redLead', x0 - 5.1 + i * 1.2, x0 - 5.03 + i * 1.2, yP, yP + 1.1, z + Math.sign(z - cz) * 0.55 - 0.03, z + Math.sign(z - cz) * 0.55 + 0.03); A.span('redLead', x0 - 5.1, x0, yP + 1.05, yP + 1.12, z + Math.sign(z - cz) * 0.55 - 0.03, z + Math.sign(z - cz) * 0.55 + 0.03); }
  for (const x of [x0 - 4.8, x0 - 1.0]) for (const z of [INC.tracks[0] - 2.6, INC.tracks[1] + 2.6]) A.beam('timberDark', [x, y0 - 0.4, z], [x, yP - 0.14, z], 0.3, { c: 0.02 });
  // The brine tank that weights the cars, on iron columns by the house's east end, and its filling pipe.
  A.cyl('redLead', 2.2, 2.2, 3.0, 26, [87.2, y0 + 8.6, 53.4], { bevel: 0.05 });
  A.lathe('rusted', [[0.02, 0.9], [1.2, 0.65], [2.3, 0]], 26, [87.2, y0 + 10.1, 53.4]);
  for (const y of [7.3, 8.6, 9.9]) A.cyl('rusted', 2.25, 2.25, 0.1, 26, [87.2, y0 + y, 53.4], { open: true, solid: false });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; A.rod('castIron', [87.2 + Math.cos(a) * 1.9, y0 - 0.3, 53.4 + Math.sin(a) * 1.9], [87.2 + Math.cos(a) * 1.9, y0 + 7.1, 53.4 + Math.sin(a) * 1.9], 0.11, 10); const b = a + 6.283 / 6; A.rod('darkSteel', [87.2 + Math.cos(a) * 1.9, y0 + 0.5, 53.4 + Math.sin(a) * 1.9], [87.2 + Math.cos(b) * 1.9, y0 + 6.5, 53.4 + Math.sin(b) * 1.9], 0.03, 5); }
  A.rod('redLead', [85.2, y0 + 9.4, 53.4], [x1 - 0.2, y0 + 9.4, 53.4], 0.14, 10);
  // A chimney for the hall's stove.
  A.span('brick', 80.2, 81.3, yE, yE + 5.4, z1 - 3.4, z1 - 2.3, { c: 0.02 }); A.span('coping', 80.05, 81.45, yE + 5.4, yE + 5.65, z1 - 3.55, z1 - 2.15, { c: 0.04 });
  for (const e of [80.5, 81.0]) A.cyl('tileRoof', 0.15, 0.19, 0.6, 10, [e, yE + 5.95, z1 - 2.85], { tint: [0.9, 0.85, 0.8] });
}

/** The lower station and the salt barn: an open timber hall over a mountain of salt, a chute from the track feeding it. */
function barn(A) {
  const x0 = -64.2, x1 = -45.8, z0 = 58.5, z1 = 103, eave = 7.2, rise = 5.6, cx = (x0 + x1) / 2;
  // The station's stone platform under the track's end, with buffers.
  A.span('masonry', INC.x0 - 5.6, INC.x0 + 1.6, -0.3, INC.y0 - 1.15, 47.4, 56.8, { c: 0.05 });
  A.span('coping', INC.x0 - 5.8, INC.x0 + 1.8, INC.y0 - 1.15, INC.y0 - 0.9, 47.2, 57.0, { c: 0.05 });
  for (const zt of INC.tracks) { A.span('timberDark', INC.x0 - 1.6, INC.x0 - 1.1, INC.y0 - 0.9, INC.y0 + 1.1, zt - 1.3, zt + 1.3, { c: 0.04 }); for (const s of [-1, 1]) { A.cyl('castIron', 0.22, 0.22, 0.5, 12, [INC.x0 - 0.9, INC.y0 + 0.6, zt + s * 0.7], { rot: [0, 0, Math.PI / 2] }); A.beam('timberDark', [INC.x0 - 1.4, INC.y0 + 0.9, zt + s * 0.8], [INC.x0 - 3.6, INC.y0 - 0.9, zt + s * 0.8], 0.24); } }
  A.at(INC.x0 - 1.9, 0, 47.4, Math.PI, () => dressedArch(A, 2.2, 1.5, 0, { sill: false }));
  // Posts on stone pads, trusses, purlins, tiles.
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const z = z0 + (z1 - z0) * i / n;
    for (const s of [-1, 1]) {
      const x = s < 0 ? x0 : x1;
      A.box('coping', [0.9, 0.8, 0.9], [x, 0.25, z], { c: 0.05 });
      A.beam('timber', [x, 0.6, z], [x, eave, z], 0.38, { c: 0.03 });
      A.beam('timber', [x, eave - 2.3, z], [x - s * 2.4, eave + 0.05, z], 0.22);
      if (i < n) { const z2 = z0 + (z1 - z0) * (i + 1) / n; A.beam('timber', [x, eave - 1.6, z], [x, eave - 0.1, z + 1.6], 0.17); A.beam('timber', [x, eave - 1.6, z2], [x, eave - 0.1, z2 - 1.6], 0.17); }
    }
    A.span('timber', x0, x1, eave - 0.2, eave + 0.18, z - 0.16, z + 0.16, { c: 0.02 });
    A.beam('timber', [cx, eave, z], [cx, eave + rise - 0.2, z], 0.26);
    for (const s of [-1, 1]) { A.beam('timber', [cx + s * (x1 - x0) / 2, eave + 0.1, z], [cx, eave + rise - 0.1, z], [0.24, 0.24]); A.beam('timber', [cx, eave + 0.4, z], [cx + s * (x1 - x0) / 4, eave + rise / 2 - 0.1, z], 0.16); A.beam('timberDark', [cx + s * (x1 - x0) / 4, eave, z], [cx + s * (x1 - x0) / 4, eave + rise / 2 - 0.15, z], 0.14); }
  }
  for (const s of [-1, 1]) A.span('timber', (s < 0 ? x0 : x1) - 0.18, (s < 0 ? x0 : x1) + 0.18, eave - 0.05, eave + 0.3, z0 - 0.3, z1 + 0.3);
  gableRoof(A, x0, x1, z0, z1, eave + 0.32, rise, { axis: 'z', over: 1.2, pitch: 0.6, course: 0.95 });
  // Boarded retaining sides, waist high, bowed out by the salt.
  for (const x of [x0 + 0.25, x1 - 0.25]) for (let b = 0; b < 6; b++) for (let i = 0; i < n; i++) A.span('timber', x - 0.04, x + 0.04, 0.3 + b * 0.4, 0.68 + b * 0.4, z0 + (z1 - z0) * i / n + 0.2, z0 + (z1 - z0) * (i + 1) / n - 0.2);
  // THE MOUNTAIN: a ridge of salt as long as the barn, dug away at the near end.
  const rows = [], NZ = 40, NX = 22;
  for (let j = 0; j <= NZ; j++) {
    const t = j / NZ, z = z0 + 1.6 + (z1 - z0 - 3) * t, row = [];
    const H = 7.4 * Math.min(1, 0.12 + Math.pow(Math.min(1, t * 3.4), 0.8)) * Math.min(1, (1 - t) * 5 + 0.05) * (0.93 + 0.07 * Math.sin(t * 21));
    for (let i = 0; i <= NX; i++) {
      const u = i / NX * 2 - 1, y = H * Math.max(0, 1 - Math.pow(Math.abs(u), 1.12)) + (0.16 * Math.sin(u * 17 + t * 9) + (A.rnd() - 0.5) * 0.16) * (1 - Math.abs(u));
      row.push([cx + u * 8.6, y + 0.02, z + 0.35 * Math.sin(u * 5 + j)]);
    }
    rows.push(row);
  }
  A.geo('saltPile', sheet(rows, { plan: true }), null);
  for (const [x, z, r] of [[-59.6, 56.2, 1.7], [-48.0, 44.8, 1.9], [-63, 52.4, 1.5]]) saltHeap(A, x, 0, z, r, Math.round(x * z), { seg: 18, rings: 5 });
  // The chute from the station down into the barn, and a gantry conveyor along the ridge.
  A.beam('timber', [-54.2, INC.y0 - 0.8, 57], [-55, 3.2, 63.6], [0.1, 1.2]);
  for (const s of [-1, 1]) A.beam('timber', [-54.2 + s * 0.6, INC.y0 - 0.5, 57], [-55 + s * 0.6, 3.5, 63.6], [0.5, 0.06]);
  for (const s of [-1, 1]) A.span('darkSteel', cx + s * 0.5 - 0.06, cx + s * 0.5 + 0.06, eave + 0.24, eave + 0.44, z0, z1);
  A.span('rubber', cx - 0.4, cx + 0.4, eave + 0.44, eave + 0.5, z0, z1);
  for (let z = z0 + 1; z < z1; z += 1.5) A.cyl('steel', 0.07, 0.07, 1.0, 7, [cx, eave + 0.36, z], { rot: [0, 0, Math.PI / 2], solid: false });
  // Sacks and barrels waiting at the barn's door.
  for (let i = 0; i < 14; i++) sack(A, [0.85, 0.26, 0.5], new THREE.Matrix4().makeRotationY((A.rnd() - 0.5) * 0.3 + (Math.floor(i / 5) % 2) * 1.57).setPosition(-62.8 + (i % 5) * 0.62 * (i % 2 ? 1 : 0.95), 0.14 + Math.floor(i / 5) * 0.24, 45.4));
  for (const [x, z] of [[-60.2, 46.4], [-59.4, 46.7], [-59.9, 47.2]]) barrel(A, x, 0, z);
}

/** One car: a level deck on a wedge frame, a tank under it, a hopper of salt on it, a canopy for the brakesman. */
function car(w, i, paint) {
  const A = new Assembly(w, `incline-car-${i}`, { cell: 1e6, whole: true });
  const L = 5.4, W = 2.5, drop = L * SL;
  // The wedge: side frames that follow the track below and stand level above.
  for (const s of [-1, 1]) {
    A.slab('redLead', [[-L / 2, 0.32 - drop / 2], [L / 2, 0.32 + drop / 2], [L / 2, 1.35], [-L / 2, 1.35], [-L / 2, 1.12], [L / 2 - 0.7, 1.12], [-L / 2 + 0.3, 0.55 - drop / 2 + 0.05]], 0.12, [0, 0, s * (INC.gauge / 2 + 0.2)]);
    for (const x of [-1.75, 1.75]) { A.cyl('castIron', 0.36, 0.36, 0.14, 18, [x, 0.52 + x * SL, s * INC.gauge / 2], { rot: [Math.PI / 2, 0, 0], bevel: 0.03 }); A.cyl('castIron', 0.42, 0.42, 0.05, 18, [x, 0.52 + x * SL, s * (INC.gauge / 2 - 0.09)], { rot: [Math.PI / 2, 0, 0] }); }
  }
  for (const x of [-1.75, 1.75]) A.cyl('darkSteel', 0.07, 0.07, INC.gauge + 0.5, 8, [x, 0.52 + x * SL, 0], { rot: [Math.PI / 2, 0, 0] });
  // The tank under the deck's downhill half.
  A.cyl(paint, 0.42, 0.42, 1.9, 18, [-1.45, 0.92, 0], { rot: [Math.PI / 2, 0, 0], bevel: 0.05 });
  for (let b = 0; b < 13; b++) A.span('timber', -L / 2 + b * L / 13 + 0.01, -L / 2 + (b + 1) * L / 13 - 0.01, 1.35, 1.42, -W / 2, W / 2);
  // The hopper: painted boards between iron staves, heaped with salt.
  const hx0 = -L / 2 + 0.2, hx1 = 1.1, hy = 1.42;
  for (let r = 0; r < 4; r++) { for (const s of [-1, 1]) A.span(paint, hx0, hx1, hy + r * 0.33 + 0.01, hy + r * 0.33 + 0.32, s * (W / 2 - 0.1) - 0.04, s * (W / 2 - 0.1) + 0.04); for (const x of [hx0, hx1]) A.span(paint, x - 0.04, x + 0.04, hy + r * 0.33 + 0.01, hy + r * 0.33 + 0.32, -W / 2 + 0.14, W / 2 - 0.14); }
  for (const s of [-1, 1]) for (let q = 0; q < 5; q++) A.span('darkSteel', hx0 + q * (hx1 - hx0) / 4 - 0.04, hx0 + q * (hx1 - hx0) / 4 + 0.04, hy, hy + 1.38, s * (W / 2 - 0.03) - 0.03, s * (W / 2 - 0.03) + 0.03);
  const g = [];
  for (let j = 0; j <= 8; j++) g.push(Array.from({ length: 11 }, (_, k) => { const u = k / 10 * 2 - 1, v = j / 8 * 2 - 1; return [(hx0 + hx1) / 2 + u * ((hx1 - hx0) / 2 - 0.05), hy + 1.12 + 0.62 * Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v) + (A.rnd() - 0.5) * 0.05, v * (W / 2 - 0.15)]; }));
  A.geo('saltPile', sheet(g, { plan: true }), null);
  // The brakesman's end: four posts, a curved canopy, a wheel brake.
  for (const x of [1.35, L / 2 - 0.1]) for (const s of [-1, 1]) A.span('timberDark', x - 0.05, x + 0.05, hy, hy + 2.3, s * (W / 2 - 0.12) - 0.05, s * (W / 2 - 0.12) + 0.05);
  const roof = [[], []];
  for (let k = 0; k <= 10; k++) { const a = (k / 10 - 0.5) * 1.5; for (const [j, x] of [[0, 1.15], [1, L / 2 + 0.1]]) roof[j].push([x, hy + 2.05 + Math.cos(a) * 0.55 - 0.13, Math.sin(a) * 1.95]); }
  A.geo('canvas', sheet(roof, { color: () => (i ? [0.86, 0.42, 0.24] : [0.96, 0.78, 0.46]) }), null);
  A.rod('darkSteel', [2.0, hy, 0], [2.0, hy + 1.05, 0], 0.04, 7);
  const ring = new THREE.TorusGeometry(0.3, 0.03, 6, 18); ring.rotateX(Math.PI / 2); ring.translate(2.0, hy + 1.07, 0); A.geo('darkSteel', ring);
  A.rod('darkSteel', [L / 2, 0.62 + drop / 2, 0], [L / 2 + 0.9, 0.36 + drop / 2 + 0.9 * SL, 0], 0.05, 6);
  return A.mover();
}

function sheave(w, i) {
  const A = new Assembly(w, `sheave-${i}`, { cell: 1e6, whole: true }), r = 1.95;
  for (const o of [-0.1, 0.1]) { const t = new THREE.TorusGeometry(r, 0.09, 8, 44); t.translate(0, 0, o); A.geo('castIron', t); }
  A.cyl('castIron', r - 0.03, r - 0.03, 0.16, 44, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], open: true });
  A.cyl('castIron', 0.3, 0.3, 0.7, 16, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], bevel: 0.04 });
  A.cyl('castIron', 0.1, 0.1, 1.6, 10, [0, 0, 0], { rot: [Math.PI / 2, 0, 0] });
  for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28318; A.beam('redLead', [Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0], [Math.cos(a) * (r - 0.03), Math.sin(a) * (r - 0.03), 0], [0.11, 0.07]); }
  return A.mover();
}

/** Where car 0 is at time t: 0 at the foot, 1 at the head; it waits at each end and eases in and out. */
export function carPhase(t) {
  const T = INC.period, u = ((t % T) + T) % T / T, hold = 0.07, go = 0.5 - hold;
  const ease = q => { const c = Math.max(0, Math.min(1, q)); return c * c * c * (c * (c * 6 - 15) + 10); };
  return u < 0.5 ? ease((u - hold) / go) : 1 - ease((u - 0.5 - hold) / go);
}

export function buildIncline(w) {
  const A = new Assembly(w, 'incline', { cell: 1000 });
  viaduct(A);
  windingHouse(A);
  barn(A);
  saltDrape(A, [68, 30.05, 45.42], [76, 30.05, 45.42], [0, 0, -1], 1.5, 5);
  const g = A.done({ walkThrough: true });
  const cars = [car(w, 0, 'paintBlue'), car(w, 1, 'paintYellow')], wheels = [sheave(w, 0), sheave(w, 1)];
  cars.forEach(c => g.add(c));
  wheels.forEach((s, i) => { s.position.set(65.6, 35.8, INC.tracks[i]); g.add(s); });
  const a = INC.x0 + 3.2, b = INC.x1 - 3.4, run = Math.hypot(b - a, deckY(b) - deckY(a));
  g.userData.movers.push({
    update(t) {
      const p = carPhase(t);
      [p, 1 - p].forEach((q, i) => { const x = a + (b - a) * q; cars[i].position.set(x, deckY(x) + 0.14 - 0.12, INC.tracks[i]); });
      wheels[0].rotation.z = -p * run / 1.95; wheels[1].rotation.z = p * run / 1.95;
    }
  });
  g.userData.movers[0].update(0);
  void SHELF;
  return g;
}
