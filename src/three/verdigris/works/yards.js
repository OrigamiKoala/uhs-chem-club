/**
 * verdigris/works/yards.js — The working yards on the flooded ward, each on its own raft.
 *
 *   the copper yard    where the fort made the green pigment the world is named for: copper plates hung in racks over vinegar until they bloom, two
 *                      stills on their furnaces, pots stacked under a roof
 *   the lime kilns     two bottle kilns that burnt the stone the acid was killed with, a shed of quicklime
 *   the dosing vats    three staved vats, their copper mains and a travelling hoist
 *   the conduit house  an eight-arched fountain house with an ogee copper roof, still running
 */

import * as THREE from 'three';
import { VdWorks, TAU, WATER, polar, mix, rng, hoop } from './kit.js';
import { chimney } from './gate.js';

/** A raft: piles, bearers and a boarded deck. */
export function raft(A, x0, x1, z0, z1, y, { axis = 'x', gone = 0.02, pitch = 3.4 } = {}) {
  A.deck('timberG', x0, x1, z0, z1, y, { axis, gone, w: 0.23 });
  const nx = Math.max(1, Math.round((x1 - x0) / pitch)), nz = Math.max(1, Math.round((z1 - z0) / pitch));
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = mix(x0 + 0.25, x1 - 0.25, i / nx), z = mix(z0 + 0.25, z1 - 0.25, j / nz), edge = i === 0 || j === 0 || i === nx || j === nz; if (edge) A.pile(x, z, -2.6, y - 0.05 - (A.rnd() < 0.2 ? 0 : 0), 0.15); }
  for (let j = 0; j <= nz; j++) A.beam('timberG', [x0, y - 0.17, mix(z0 + 0.25, z1 - 0.25, j / nz)], [x1, y - 0.17, mix(z0 + 0.25, z1 - 0.25, j / nz)], [0.2, 0.22]);
  for (const z of [z0 - 0.03, z1 + 0.03]) A.beam('timberG', [x0, y - 0.04, z], [x1, y - 0.04, z], [0.18, 0.06], { solid: false });
  for (const x of [x0 - 0.03, x1 + 0.03]) A.beam('timberG', [x, y - 0.04, z0], [x, y - 0.04, z1], [0.06, 0.18], { solid: false });
}
/** An open shed's oak frame: posts on pads, plates, braces, tie beams, king posts. Its roof is a copper gable. */
function shed(A, x0, x1, z0, z1, y, h, rise, bays) {
  const cz = (z0 + z1) / 2;
  for (let i = 0; i <= bays; i++) {
    const x = mix(x0 + 0.15, x1 - 0.15, i / bays);
    for (const z of [z0 + 0.15, z1 - 0.15]) {
      A.box('copingG', [0.42, 0.24, 0.42], [x, y + 0.12, z], { c: 0.03, solid: false }); A.beam('timberG', [x, y + 0.22, z], [x, y + h, z], [0.22, 0.22], { c: 0.02 });
      const s = z < cz ? 1 : -1; A.beam('timberG', [x, y + h - 0.85, z], [x, y + h - 0.05, z + s * 0.8], [0.12, 0.14], { solid: false });
      for (const e of [-1, 1]) if ((i || e > 0) && (i < bays || e < 0)) A.beam('timberG', [x, y + h - 0.8, z], [x + e * 0.75, y + h - 0.02, z], [0.12, 0.12], { solid: false });
    }
    A.beam('timberG', [x, y + h + 0.02, z0 - 0.1], [x, y + h + 0.02, z1 + 0.1], [0.2, 0.24]); A.beam('timberG', [x, y + h, cz], [x, y + h + rise - 0.1, cz], [0.18, 0.18], { solid: false });
    for (const s of [-1, 1]) A.beam('timberG', [x, y + h + 0.3, cz + s * 0.1], [x, y + h + rise * 0.52, cz + s * (z1 - z0) * 0.23], [0.11, 0.11], { solid: false });
  }
  for (const z of [z0 + 0.15, z1 - 0.15]) A.beam('timberG', [x0 - 0.3, y + h + 0.02, z], [x1 + 0.3, y + h + 0.02, z], [0.22, 0.24]);
  A.copperGable([x0, x1, z0, z1], y + h + 0.22, rise, { axis: 'x', over: 0.55, rafters: 0.62, rkey: 'timberG' });
}

export function buildCopperworks(w) {
  const A = new VdWorks(w, 'works-copper-yard'), y = 0.12, z0 = -20.4, z1 = -15.0;
  raft(A, -34, 0.6, z0, z1, y);
  /* ---- the drying sheds: racks of plates, some fresh from the still's copper, most gone green, a few white with salt. */
  for (const [x0, x1] of [[-33.6, -23.2], [-10.2, 0.2]]) {
    shed(A, x0, x1, z0 + 0.3, z1 - 0.4, y, 3.3, 1.75, 3);
    if (x0 > -20) continue;
    for (const z of [-19.0, -17.7, -16.4]) for (let b = 0; b < 3; b++) {
      const a0 = x0 + 0.5 + b * 3.3, a1 = a0 + 2.9;
      for (const x of [a0, a1]) for (const e of [-0.32, 0.32]) A.beam('timberDark', [x, y, z + e], [x, y + 2.7, z + e], [0.08, 0.08], { solid: e > 0 });
      for (const h of [0.28, 1.5, 2.68]) { for (const e of [-0.32, 0.32]) A.beam('timberDark', [a0 - 0.1, y + h, z + e], [a1 + 0.1, y + h, z + e], [0.06, 0.07], { solid: false }); for (const x of [a0, a1]) A.beam('timberDark', [x, y + h, z - 0.4], [x, y + h, z + 0.4], [0.06, 0.06], { solid: false }); }
      for (const h of [0.34, 1.55]) for (let i = 0; i < 13; i++) {
        if (A.rnd() < 0.13) continue;
        const x = a0 + 0.2 + i * 0.208, r = A.rnd(); A.box(r < 0.16 ? 'stillCopper' : r < 0.3 ? 'bloom' : 'sheetCopper', [0.012, 0.95 + A.rnd() * 0.08, 0.66], [x, y + h + 0.5, z], { rot: [0, (A.rnd() - 0.5) * 0.12, (A.rnd() - 0.5) * 0.16], solid: false });
      }
    }
    for (let i = 0; i < 9; i++) A.box(i % 3 ? 'sheetCopper' : 'stillCopper', [0.9, 0.014, 0.62], [-23.9 + (A.rnd() - 0.5) * 0.1, y + 0.02 + i * 0.022, -15.8 + (A.rnd() - 0.5) * 0.1], { rot: [0, (A.rnd() - 0.5) * 0.3, 0], solid: false });
  }
  /* ---- the pots: glazed stoneware in tiers under the second roof, lids on, straw between; the wide pickling vats. */
  const jar = (x, yy, z, s, key = 'drumBrick') => { A.lathe(key, [[0.02, 0], [0.2, 0], [0.27, 0.1], [0.32, 0.32], [0.3, 0.52], [0.19, 0.64], [0.2, 0.7], [0.23, 0.72], [0.23, 0.76], [0.14, 0.76]].map(([a, b]) => [a * s, b * s]), 16, [x, yy, z], { solid: false }); A.cyl('timberDark', 0.2 * s, 0.2 * s, 0.05 * s, 12, [x, yy + 0.78 * s, z], { solid: false }); };
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const x = -9.4 + i * 0.7, z = -19.6 + j * 0.7; if (i > 6 && j > 2) continue; jar(x + (A.rnd() - 0.5) * 0.05, y, z, 1); if (i < 8 && j < 3 && A.rnd() < 0.75) jar(x + 0.35, y + 0.8, z + 0.35, 0.95); }
  A.boxes.push(new THREE.Box3(new THREE.Vector3(-9.7, y, -19.9), new THREE.Vector3(-4.0, y + 1.5, -17.2)));
  for (const [x, z, r, h] of [[-2.0, -18.6, 1.05, 1.15], [-2.0, -16.4, 0.85, 1.0]]) vat(A, x, y, z, r, h, { fill: 'bloom' });
  /* ---- the still yard: two copper pots over brick furnaces, their necks to worm tubs, the stack. */
  for (const [x, s] of [[-20.0, 1], [-14.6, 1]]) {
    A.at(x, y, -18.3, 0, () => {
      A.lathe('drumBrick', [[1.42, 0], [1.42, 1.2], [1.34, 1.3], [1.0, 1.36]], 24, [0, 0, 0]);
      for (let k = 0; k < 3; k++) A.cyl('gearRust', 1.44, 1.44, 0.07, 24, [0, 0.25 + k * 0.42, 0], { open: true, solid: false });
      A.within([0, 0, 1.36], () => { A.arch(0.62, 0.42, 0.16, 0.22, { pointed: false, n: 9 }); A.box('slit', [0.6, 0.66, 0.02], [0, 0.35, 0.08], { solid: false }); A.box('gearRust', [0.36, 0.5, 0.04], [0.42, 0.34, 0.24], { rot: [0, 1.0, 0], solid: false }); });
      A.lathe('stillCopper', [[0.6, 1.28], [1.02, 1.36], [1.14, 1.62], [1.12, 1.95], [0.92, 2.3], [0.56, 2.52], [0.44, 2.62], [0.46, 2.72], [0.36, 2.78], [0.4, 3.0], [0.5, 3.25], [0.44, 3.5], [0.26, 3.68]], 36, [0, 0, 0]);
      for (const [h, r] of [[1.62, 1.155], [2.72, 0.475]]) A.ring('stillCopper', 0, h, 0, r, 0.028, { n: 36 });
      A.rivets('stillCopper', [-1.1, 1.8, 0.35], [1.1, 1.8, 0.35], 0.4, 0.01);
      // The swan neck, over and down into the worm tub.
      A.tube('stillCopper', [[0, 3.55, 0], [0.1, 4.1, 0.05], [0.6, 4.42, 0.15], [1.5, 4.2, 0.35], [2.4, 3.3, 0.6], [2.72, 2.5, 0.7], [2.75, 1.9, 0.7]].map(([a, b, c]) => [a * s, b, c]), 0.17, 14, 40);
      A.cyl('brass', 0.2, 0.2, 0.1, 16, [2.75 * s, 2.35, 0.7], { solid: false });
      vat(A, 2.75 * s, 0, 0.7, 0.85, 2.1, { fill: 'water', worm: true });
      A.bar('stillCopper', [2.75 * s, 0.35, 1.5], [2.75 * s, 0.3, 1.95], 0.035, 8); A.piece('bucket', [2.75 * s, 0, 2.15], 0.3, 1.0);
      A.valve(2.75 * s, 0.52, 1.78, 0.09, { key: 'brass' });
    });
  }
  chimney(A, -17.4, y, -19.6, 1.1, 0.9, 7.6, 1);
  // Peat for the fires, copper pigs, sacks, a hand-barrow, a balance beam hung from a tripod.
  A.piece('log', [-22.2, y + 0.18, -19.7], 1.57, 0.5); for (let i = 0; i < 16; i++) A.box('earth', [0.34, 0.14, 0.18], [-22.4 + (i % 4) * 0.37, y + 0.07 + Math.floor(i / 8) * 0.15, -18.9 + Math.floor((i % 8) / 4) * 0.21], { rot: [0, (A.rnd() - 0.5) * 0.3, 0], solid: false });
  for (let i = 0; i < 9; i++) A.box('stillCopper', [0.5, 0.09, 0.16], [-12.0 + (i % 3) * 0.55, y + 0.05 + Math.floor(i / 6) * 0.1, -19.6 + (Math.floor(i / 3) % 2) * 0.24], { c: 0.02, solid: false });
  for (const [x, z, a] of [[-11.8, -16.0, 0.2], [-11.2, -16.3, 1.1], [-22.6, -16.2, 0.4]]) A.piece('sack', [x, y, z], a, 1);
  A.piece('barrel', [-12.6, y, -16.0], 0.4); A.piece('cask', [-21.8, y, -15.8], 1.2);
  // The downcomer from the launder's end into the yard's settling tank, and what it spills.
  A.tube('sheetCopper', [[-3.0, 7.55, -12.6], [-2.4, 7.5, -12.8], [-2.1, 6.9, -13.3], [-2.05, 5.0, -14.2], [-2.0, 3.0, -15.2], [-2.0, 1.5, -15.7]], 0.17, 12, 36);
  for (const [px, py, pz] of [[-2.08, 6.0, -13.75], [-2.02, 4.0, -14.7]]) A.within([px, py, pz], () => A.cyl('gearRust', 0.2, 0.2, 0.1, 14, [0, 0, 0], { solid: false }), [0.45, 0, 0]);
  return A.done();
}

/** A staved vat standing on (x, y, z), hooped; open, with what is in it. */
export function vat(A, x, y, z, r, h, { fill = 'water', worm = false, lid = false, level = 0.86, hoops = 4 } = {}) {
  const n = Math.max(14, Math.round(TAU * r / 0.19));
  for (let i = 0; i < n; i++) A.at(x, y, z, i / n * TAU, () => { const o = (A.rnd() - 0.5) * 0.02; A.box('staves', [2 * r * Math.tan(Math.PI / n) - 0.004, h + (A.rnd() - 0.5) * 0.02, 0.07], [0, h / 2, r - 0.035 + o * 0.4], { solid: false }); });
  A.boxes.push(new THREE.Box3().setFromPoints([[x - r * 0.7, y, z - r * 0.7], [x + r * 0.7, y + h, z + r * 0.7]].map(p => new THREE.Vector3(...A.world(p)))));
  A.cyl('slit', r - 0.07, r - 0.07, h, n, [x, y + h / 2, z], { open: true, solid: false });
  for (let k = 0; k < hoops; k++) A.cyl('rusted', r + 0.012, r + 0.012, 0.075, n * 2, [x, y + h * (0.1 + 0.8 * k / (hoops - 1)), z], { open: true, solid: false });
  if (lid) { A.cyl('timberDark', r - 0.02, r - 0.02, 0.06, n, [x, y + h + 0.02, z], { solid: false }); A.box('timberDark', [r * 1.7, 0.07, 0.16], [x, y + h + 0.08, z], { solid: false }); } else A.cyl(fill, r - 0.08, r - 0.08, 0.03, n, [x, y + h * level, z], { solid: false });
  if (worm) for (let k = 0; k < 3; k++) A.ring('stillCopper', x, y + h * level + 0.02 - k * 0.09, z, r * 0.6, 0.04, { n: 24 });
}

export function buildLimeworks(w) {
  const A = new VdWorks(w, 'works-lime-kilns');
  /* ---- the bottle kilns. */
  for (const [x, z, R, H, seed] of [[-42.0, 14.0, 4.1, 13.2, 1], [-32.6, 15.2, 3.5, 11.6, 2]]) {
    A.drum(x, z, [[R + 1.0, -2.6], [R + 0.9, WATER], [R + 0.62, 0.55], [R + 0.5, 0.7]], { seg: 40 });
    A.course(x, z, R + 0.55, 0.52, 0.26, 0.5);
    const prof = [[R, 0.7], [R + 0.08, 2.2], [R + 0.04, 3.6], [R * 0.93, 5.0], [R * 0.76, 6.6], [R * 0.56, 8.0], [R * 0.41, 9.2], [R * 0.335, 10.4], [R * 0.31, 12.2], [R * 0.33, 13.0], [R * 0.39, 13.2], [R * 0.39, 13.6], [R * 0.3, 13.6], [R * 0.26, 11]].map(([r, y]) => [r, y > 0.7 ? 0.7 + (y - 0.7) * (H / 13.6) : y]);
    A.drum(x, z, prof, { key: 'drumBrick', seg: 48 });
    for (const i of [1, 2, 3, 4, 5, 6]) { const [r, y] = prof[i]; A.lathe('gearRust', [[r + 0.015, y - 0.07], [r + 0.05, y - 0.05], [r + 0.035, y + 0.07], [r - 0.005, y + 0.09]], 48, [x, 0, z], { solid: false }); for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + 0.6 * i, [px, pz] = polar(x, z, r + 0.07, a); A.at(px, y, pz, a, () => { A.box('gearRust', [0.3, 0.2, 0.09], [0, 0, 0], { solid: false }); A.cyl('gearRust', 0.03, 0.03, 0.5, 6, [0, 0, 0.05], { rot: [0, 0, Math.PI / 2], solid: false }); }); } }
    // The stoke holes: stone-arched mouths round the foot, black with soot, one with its iron door, ash fallen out of another.
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.5 * seed, [px, pz] = polar(x, z, R + 0.02, a); A.at(px, 0.72, pz, a, () => { A.arch(0.95, 0.85, 0.26, 0.5, { pointed: false, n: 11, z: 0.02 }); for (const s of [-1, 1]) A.box('copingG', [0.27, 0.85, 0.5], [s * 0.61, 0.42, 0.02], { c: 0.03, solid: false }); A.slab('slit', [[-0.475, 0], [-0.475, 0.85], ...Array.from({ length: 9 }, (_, i) => [-Math.cos(i / 8 * Math.PI) * 0.475, 0.85 + Math.sin(i / 8 * Math.PI) * 0.475]), [0.475, 0]].reverse(), 0.03, [0, 0, 0.1]); for (let g = 0; g < 5; g++) A.bar('gearRust', [-0.4 + g * 0.2, 0.02, 0.17], [-0.4 + g * 0.2, 0.5, 0.17], 0.016, 4); if (k === 1) A.rubble(0, 0, 0.75, 0.5, 14, { key: 'lime', s: 0.2, seed }); }); }
    // The charging door halfway up, its iron stair and landing round the bottle.
    const N = 20, a0 = 0.9, y0 = 0.8, y1 = 5.4;
    for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, a = a0 + t * 2.3, yy = mix(y0, y1, t), r = R + 0.62; A.at(x, yy, z, a, () => { A.box('gearRust', [0.55, 0.045, 0.95], [0, 0, r], { solid: false }); A.bar('gearRust', [0, 0, r + 0.42], [0, 1.0, r + 0.42], 0.018, 5); if (i % 3 === 0) A.beam('gearRust', [0, -0.05, r + 0.4], [0, -0.95, r - 0.5], [0.05, 0.05], { solid: false }); }); }
    A.tube('gearRust', Array.from({ length: 12 }, (_, i) => { const t = i / 11, [px, pz] = polar(x, z, R + 1.04, a0 + t * 2.3); return [px, mix(y0, y1, t) + 1.12, pz]; }), 0.024, 6, 40);
    const ad = a0 + 2.3 + 0.18, k = prof.findIndex(q => q[1] > y1 + 0.5), rd = mix(prof[k - 1][0], prof[k][0], (y1 + 0.5 - prof[k - 1][1]) / (prof[k][1] - prof[k - 1][1])) + 0.12, [dx, dz] = polar(x, z, rd, ad); A.at(dx, y1 - 0.05, dz, ad, () => { A.box('gearRust', [1.6, 0.06, 1.4], [0, 0, 0.4]); A.box('brickG', [1.5, 1.9, 1.6], [0, 0.95, -0.72]); A.copperGable([-0.75, 0.75, -1.7, 0.08], 1.9, 0.55, { axis: 'z', over: 0.12 }); A.lancet(0, 0.1, 0.08, 0, 0.8, 0.95, { bars: false, drip: false }); A.rail('gearRust', [[-0.8, 0, 1.08], [0.8, 0, 1.08], [0.8, 0, 0.1]], {}); });
  }
  /* ---- the lime shed on its raft: heaps under a patched roof, sacks, a slaking trough, a boat to fetch it. */
  raft(A, -44.6, -31.4, 20.6, 26.2, 0.12); shed(A, -44.2, -31.8, 21.0, 25.8, 0.12, 2.9, 1.6, 4);
  A.at(-38, 0.12, 25.6, 0, () => A.boards('timberG', -6.1, 6.1, 0.1, 2.85, 0, { gone: 0.1, ragged: 0.12, w: 0.22 }));
  for (const [x, z, r, h, s] of [[-41.6, 23.4, 1.75, 1.35, 1], [-37.6, 23.8, 1.5, 1.05, 2], [-34.6, 23.2, 1.2, 0.8, 3]]) { const q = rng(s * 71); const bump = Array.from({ length: 12 }, () => q()); A.skin('lime', 30, 9, (u, v) => { const a = -u * TAU, k = 1 + 0.12 * Math.sin(a * 3 + s) + 0.06 * bump[Math.floor(u * 11.9)], rr = r * v * k; return [x + Math.sin(a) * rr, 0.12 + h * Math.pow(1 - v, 1.05) * (1 + 0.1 * Math.sin(a * 5 + s * 2) * v), z + Math.cos(a) * rr]; }, { solid: true, flip: true }); A.rubble(x, 0.14, z, r * 1.15, 22, { key: 'lime', s: 0.14, seed: s + 30 }); }
  for (let i = 0; i < 9; i++) A.piece('sack', [-32.6 - (i % 3) * 0.05, 0.12 + Math.floor(i / 3) * 0.24, 21.7 + (i % 3) * 0.72], 1.5 + (i % 2) * 0.2, 1, { solid: false });
  A.box('timberDark', [2.4, 0.5, 0.9], [-39.6, 0.4, 21.6]); A.box('lime', [2.2, 0.03, 0.72], [-39.6, 0.6, 21.6], { solid: false });
  A.piece('bucket', [-37.8, 0.12, 21.5], 0.3); A.beam('timber', [-40.4, 0.14, 21.0], [-39.7, 1.5, 21.15], [0.04, 0.04], { solid: false });
  A.at(-30.6, WATER, 8.6, 1.3, () => { A.hull(6.2, 1.9, 0.85, { stern: 0.75, thwarts: 0 }); for (let i = 0; i < 8; i++) A.piece('sack', [((i % 2) - 0.5) * 0.7, 0.05 + Math.floor(i / 6) * 0.24, -1.6 + (i % 6 >> 1) * 0.95], 0.1 * i, 0.95, { solid: false }); A.beam('timber', [0.5, 0.55, -2.2], [0.35, 0.62, 2.4], [0.05, 0.05], { solid: false }); });
  return A.done();
}

export function buildVats(w) {
  const A = new VdWorks(w, 'works-vats'), y = 0.1;
  raft(A, 17, 30.6, 3.8, 10.8, y);
  for (const [x, r, h] of [[19.6, 1.55, 2.6], [23.8, 1.75, 3.0], [28.2, 1.5, 2.4]]) {
    for (const e of [-0.9, 0, 0.9]) A.beam('timberDark', [x + e, y + 0.16, 8.6 - r * 0.95], [x + e, y + 0.16, 8.6 + r * 0.8], [0.24, 0.32], { solid: false });
    vat(A, x, y + 0.32, 8.6, r, h, { fill: 'bloom', hoops: 5, lid: x > 27 });
    A.pipe('patina', [[x, y + 0.75, 8.6 - r - 0.02], [x, y + 0.75, 5.9]], 0.1, { every: 0.9, elbow: false }); A.valve(x, y + 1.18, 6.35, 0.19, {}); A.bar('gearRust', [x, y + 0.8, 6.35], [x, y + 1.1, 6.35], 0.035, 6);
    // A gauge glass and its brass cocks.
    A.bar('glassDark', [x + 0.55, y + 0.8, 8.6 - r + 0.02], [x + 0.55, y + h - 0.1, 8.6 - r + 0.02], 0.02, 6); for (const q of [0.8, h - 0.1]) A.box('brass', [0.07, 0.09, 0.16], [x + 0.55, y + q, 8.6 - r + 0.04], { solid: false });
  }
  A.pipe('patina', [[17.4, y + 0.75, 5.9], [30.2, y + 0.75, 5.9], [30.2, y + 0.75, 4.4], [30.2, -1.2, 4.4]], 0.15, { every: 2.1 });
  for (const x of [18, 21.7, 26, 29.4]) { A.box('copingG', [0.4, 0.55, 0.42], [x, y + 0.28, 5.9], { c: 0.03 }); A.box('gearRust', [0.08, 0.36, 0.4], [x, y + 0.72, 5.9], { solid: false }); }
  // The gantry: two A-frames, a joist, a trolley with its chain blocks and a stirring paddle hung from it.
  const gy = 6.0;
  for (const x of [17.6, 30.0]) { for (const e of [-1, 1]) A.beam('timberG', [x, y, 8.6 + e * 1.9], [x, gy, 8.6 + e * 0.2], [0.24, 0.24], { c: 0.02 }); A.beam('timberG', [x, y + 2.2, 7.2], [x, y + 2.2, 10.0], [0.16, 0.2]); A.beam('timberG', [x, y + 4.2, 7.9], [x, y + 4.2, 9.3], [0.14, 0.18], { solid: false }); const s = x < 20 ? 1 : -1; A.beam('timberG', [x, gy - 1.6, 8.6], [x + s * 1.5, gy - 0.1, 8.6], [0.16, 0.16], { solid: false }); }
  A.joist('rusted', [17.2, gy + 0.12, 8.6], [30.4, gy + 0.12, 8.6], 0.32, 0.2, 0.03);
  A.at(23.4, gy - 0.35, 8.6, 0, () => { for (const e of [-0.16, 0.16]) A.box('gearRed', [0.5, 0.36, 0.03], [0, 0.18, e], { solid: false }); for (const e of [-0.17, 0.17]) A.cyl('gearIron', 0.09, 0.09, 0.36, 12, [e, 0.36, 0], { rot: [Math.PI / 2, 0, 0], solid: false }); A.chain('rusted', [0, 0, 0], [0, -1.1, 0], 0, 0.11, 0.012); A.chain('rusted', [0.2, 0.05, 0.1], [0.25, -2.0, 0.6], 0.1, 0.08, 0.008); });
  A.beam('timber', [23.4, gy - 1.5, 8.6], [23.75, 2.2, 8.9], [0.07, 0.07], { solid: false }); A.box('timber', [0.5, 0.7, 0.05], [23.76, 2.75, 8.95], { solid: false });
  A.ladder('timberG', 25.0, y, y + 3.5, 6.75, Math.PI, { off: 0.12 });
  for (const [n, x, z, a, s] of [['barrel', 17.8, 4.6, 0.2, 1], ['barrel', 18.7, 4.5, 1.2, 1], ['cask', 21.3, 4.5, 0.4, 1], ['crate', 26.8, 4.6, 0.3, 1], ['sack', 25.6, 4.5, 1.2, 1], ['tub', 28.6, 4.7, 0, 1]]) A.piece(n, [x, y, z], a, s);
  A.coil(22.6, y, 4.6);
  return A.done();
}

export function buildConduit(w) {
  const A = new VdWorks(w, 'works-conduit-house'), x = -25.0, z = -35.2, R = 3.7, y0 = 0.9, sp = 3.4, tw = Math.PI / 8;
  // Steps out of the water, eight clustered piers, eight arches.
  for (const [r, a, b] of [[R + 1.9, -2.6, -0.15], [R + 1.45, -0.15, 0.2], [R + 1.0, 0.2, 0.55], [R + 0.55, 0.55, y0]]) A.within([x, 0, z], () => A.lathe('shaft', [[r + 0.06, a], [r + 0.06, b - 0.05], [r, b], [0.4, b]], 8, [0, 0, 0]), [0, tw, 0]);
  const side = 2 * R * Math.tan(Math.PI / 8);
  for (let i = 0; i < 8; i++) {
    A.at(x, y0, z, (i + 0.5) / 8 * TAU, () => {
      const q = R / Math.cos(Math.PI / 8);
      for (const [dx, dz, r] of [[0, 0, 0.27], [0.24, -0.1, 0.13], [-0.24, -0.1, 0.13], [0, 0.26, 0.12], [0, -0.28, 0.12]]) A.lathe('shaft', [[r + 0.08, 0], [r + 0.08, 0.16], [r + 0.02, 0.24], [r + 0.05, 0.3], [r, 0.38], [r, sp - 0.55], [r + 0.04, sp - 0.48], [r, sp - 0.42], [r + 0.12, sp - 0.08], [r + 0.13, sp]], r > 0.2 ? 14 : 9, [dx, 0, q + dz], { solid: r > 0.2 });
      A.box('copingG', [0.95, 0.2, 0.95], [0, sp + 0.08, q], { c: 0.04 });
      A.box('copingG', [0.62, 2.2, 0.62], [0, sp + 1.2, q + 0.05], { c: 0.04, solid: false });
    });
    A.at(x, y0, z, i / 8 * TAU, () => {
      const cw = side - 0.75, O = VdWorks.ogive(cw, sp + 0.18, 0.9, sp + 0.18, 9), top = sp + 2.6;
      A.slab('stoneG', [[-side / 2, sp + 0.18], [-side / 2, top], [side / 2, top], [side / 2, sp + 0.18], ...O.slice(1, -1)], 0.42, [0, 0, R - 0.06]);
      A.arch(cw, sp + 0.18, 0.24, 0.56, { n: 13, k: 0.9, z: R - 0.04 });
      // A cusped head hung in the arch, a carved band, the cornice.
      A.slab('copingG', hoop(VdWorks.ogive(cw, sp + 0.2, 0.9, sp + 0.1, 9), VdWorks.ogive(cw - 0.26, sp + 0.14, 0.9, sp + 0.1, 9)), 0.12, [0, 0, R]);
      for (let k = 0; k < 5; k++) A.box('copingG', [0.2, 0.2, 0.16], [(k - 2) * side / 5, top - 0.3, R + 0.2], { rot: [0, 0, 0.785], c: 0.03, solid: false });
      A.box('copingG', [side + 0.34, 0.26, 0.8], [0, top + 0.12, R + 0.02], { c: 0.03 });
      A.slab('copingG', [[-side / 2 - 0.1, 0], [side / 2 + 0.1, 0], [0, 1.15]], 0.2, [0, top + 0.25, R + 0.2]); A.finial(0, top + 1.2, R + 0.2, 0.3);
    });
  }
  // The ogee roof, ribbed, and its tall finial.
  const ry = y0 + sp + 2.85, prof = [[R + 0.62, 0], [R + 0.4, 0.35], [R * 0.86, 1.0], [R * 0.74, 1.7], [R * 0.56, 2.4], [R * 0.33, 3.0], [R * 0.17, 3.7], [R * 0.09, 4.7], [R * 0.045, 6.0]];
  A.within([x, 0, z], () => { A.lathe('roof', prof.map(([r, h]) => [r, ry + h]), 8, [0, 0, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; A.run('roof', prof.map(([r, h]) => [Math.sin(a) * (r + 0.02), ry + h, Math.cos(a) * (r + 0.02)]), 0.06, 6); for (let k = 1; k < 7; k++) { const [r, h] = prof[k]; A.box('patina', [0.07, 0.2, 0.24], [Math.sin(a) * (r + 0.12), ry + h, Math.cos(a) * (r + 0.12)], { rot: [0, a, 0], solid: false }); } } }, [0, tw, 0]);
  A.finial(x, ry + 5.8, z, 1.0, 'fish');
  // The basin: a cut-stone octagon, a bronze stem with two shells, four spouts, water standing in all of it.
  A.within([x, y0, z], () => { A.lathe('shaft', [[1.75, 0], [1.75, 0.16], [1.6, 0.24], [1.55, 0.78], [1.72, 0.86], [1.72, 1.0], [1.46, 1.0], [1.42, 0.3], [0, 0.3]], 8, [0, 0, 0]); A.cyl('water', 1.43, 1.43, 0.02, 8, [0, 0.86, 0], { solid: false }); }, [0, tw, 0]);
  A.at(x, y0, z, 0.3, () => {
    A.lathe('patina', [[0.42, 0.3], [0.42, 0.95], [0.26, 1.05], [0.2, 1.3], [0.28, 1.42], [0.16, 1.52], [0.16, 1.9], [0.95, 2.12], [1.02, 2.24], [0.94, 2.24], [0.2, 2.02]], 28, [0, 0, 0]); A.cyl('water', 0.93, 0.93, 0.02, 24, [0, 2.2, 0], { solid: false });
    A.lathe('patina', [[0.12, 2.0], [0.1, 2.5], [0.17, 2.6], [0.1, 2.7], [0.42, 2.84], [0.46, 2.92], [0.12, 2.85], [0.1, 3.1], [0.05, 3.3], [0.09, 3.36], [0.01, 3.5]], 20, [0, 0, 0]);
    for (let i = 0; i < 6; i++) A.at(0, 0, 0, i / 6 * TAU, () => { A.pour((u, v) => [(u - 0.5) * 0.14, 2.22 - 1.36 * v * v, 0.99 + v * 0.22 * (1 - 0.1 * v)], 1.4); });
  });
  return A.done();
}
