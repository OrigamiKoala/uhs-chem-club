/**
 * kettle/grand/yards.js — the west side: the haulage incline and trestle that built the slag tip, the gasholder in its guide frame, the thickener that
 * settles the washer's mud, and the pig machine whose moulds go round past the ladle.
 */

import * as THREE from 'three';
import { Rig, TAU, polar, mix } from './kit.js';
import { slagPot, track } from './railway.js';

/** THE SLAG TRESTLE: a rope-worked incline on timber bents up the tip's north side, then level along its crest. */
export function buildSlagTrestle(w) {
  const A = new Rig(w, 'slag-trestle'), tip = w.plan.hills.find(h => h.id === 'slag-tip'), x = tip.rect.maxX - 26, y = tip.H + 2.4, g = z => w.getTerrainHeight(x, z);
  const za = 23, zb = 51, zc = tip.rect.maxZ - 20, deck = z => z < zb ? mix(0.35, y, (z - za) / (zb - za)) : y, th = Math.atan2(y - 0.35, zb - za);
  const bent = z => {
    const d = deck(z) - 0.62, y0 = Math.min(g(z - 0.1), g(z)) - 0.25, h = d - y0; if (h < 0.7) return; const sp = 1.15 + h * 0.13;
    for (const s of [-1, 1]) { A.beam('timber', [x + s * sp, w.getTerrainHeight(x + s * sp, z) - 0.25, z], [x + s * 1.05, d, z], 0.28, { c: 0.02 }); A.beam('timber', [x + s * 0.45, y0, z], [x + s * 0.45, d, z], 0.24, { c: 0.02 }); }
    A.box('timber', [3.1, 0.3, 0.32], [x, d + 0.12, z], { c: 0.02 });
    const n = Math.max(1, Math.round(h / 3.2)); for (let i = 0; i < n; i++) { const a = y0 + 0.4 + (h - 0.7) * i / n, b = y0 + 0.4 + (h - 0.7) * (i + 1) / n, q = v => mix(sp, 1.05, (v - y0) / h) + 0.02; A.beam('timber', [x - q(a), a, z + 0.17], [x + q(b), b, z + 0.17], [0.2, 0.08], { solid: false }); A.beam('timber', [x + q(a), a, z - 0.17], [x - q(b), b, z - 0.17], [0.2, 0.08], { solid: false }); if (i) A.beam('timber', [x - q(a) - 0.2, a, z], [x + q(a) + 0.2, a, z], [0.16, 0.44], { solid: false }); }
    for (const s of [-1, 1]) for (const v of [0.12, -0.12]) A.bolt('rusted', [x + s * 1.05 + v, d + 0.12, z + 0.17], 0.03, [0, 0, 1]);
  };
  const zs = []; for (let z = za + 3.4; z < zb - 1; z += 3.45) zs.push(z); for (let z = zb; z <= zc; z += 3.7) zs.push(z); zs.forEach(bent);
  // Stringers, ties, rails, a plank walk with a handrail; two lines on the slope's one road.
  const road = (z0, z1) => { const a = [x, deck(z0), z0], b = [x, deck(z1), z1]; A.way(a, b, L => { for (const s of [-0.72, 0.72]) { A.box('timber', [0.3, 0.42, L], [s, -0.42 + 0.03, 0], {}); A.box('rusted', [0.13, 0.03, L], [s, 0.01, 0], { solid: false }); A.box('rusted', [0.03, 0.08, L], [s, 0.06, 0], { solid: false }); A.box('ingot', [0.07, 0.035, L], [s, 0.115, 0], { solid: false }); } for (let q = -L / 2 + 0.3; q < L / 2; q += 0.68) A.box('timber', [2.9, 0.15, 0.22], [0.12, -0.09, q], { solid: false, c: 0.012 }); for (const u of [1.28, 1.5]) A.box('timber', [0.2, 0.05, L], [u, 0.02, 0], { solid: false }); }); };
  road(za, zb); road(zb, zc + 1.2);
  const hr = [[x + 1.68, deck(za + 2), za + 2], [x + 1.68, y, zb], [x + 1.68, y, zc + 1]]; for (const h of [0.55, 1.05]) for (let i = 1; i < 3; i++) A.beam('timber', [hr[i - 1][0], hr[i - 1][1] + h, hr[i - 1][2]], [hr[i][0], hr[i][1] + h, hr[i][2]], [0.05, 0.1], {}); for (let z = za + 2; z < zc + 1; z += 2.1) A.beam('timber', [x + 1.68, deck(z) - 0.1, z], [x + 1.68, deck(z) + 1.1, z], 0.09, { solid: false, tier: 0 });
  // The head gear at the crest: a winding drum in a little house of planks, its rope down the slope over rollers.
  A.span('timber', x - 1.75, x + 1.5, y + 0.05, y + 0.12, zc + 0.4, zc + 3.4, {}); for (const [a, b] of [[-1.6, zc + 0.8], [1.3, zc + 0.8], [-1.6, zc + 3.2], [1.3, zc + 3.2]]) { A.beam('timber', [x + a, w.getTerrainHeight(x + a, b) - 0.3, b], [x + a, y + 2.9, b], 0.2, {}); }
  A.gable(x - 1.6, x + 1.3, zc + 0.6, zc + 3.4, y + 2.95, 0.8, { axis: 'z', over: 0.4, tie: false }); for (let i = 0; i < 14; i++) A.box('timber', [0.04, 2.6 - (i % 5 === 2 ? 0.2 : 0), 0.19], [x + 1.42, y + 1.5, zc + 0.85 + i * 0.2], { solid: i === 7 }); A.drum('timber', 0.62, 1.7, 22, [x - 0.15, y + 1.05, zc + 2.1], 'x', {}); for (const s of [-1, 1]) A.within([x - 0.15 + s * 0.95, y + 1.05, zc + 2.1], () => A.wheel('oldIron', 0.85, { rim: 0.1, thick: 0.12, spokes: 6, n: 28 }), [0, Math.PI / 2, 0]);
  for (let z = za + 5; z < zb; z += 5) A.drum('oldIron', 0.09, 0.3, 10, [x, deck(z) + 0.05, z], 'x', { solid: false, tier: 1 }); A.cable('darkSteel', [x - 0.15, y + 1.6, zc + 1.6], [x, deck(40) + 0.95, 40 + 2.5], 0.7, 0.025, 14, 4);
  // One pot climbing, one tipped at the crest, the cold skulls it has thrown on the slope.
  slagPot(w, '', x, 61.0, 0, { y, tip: 0.62, A });
  A.within(new THREE.Matrix4().compose(new THREE.Vector3(x, deck(37.4), 37.4), new THREE.Quaternion().setFromEuler(new THREE.Euler(-th, 0, 0)), new THREE.Vector3(1, 1, 1)), () => slagPot(w, '', 0, 0, 0, { A }));
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 5 + (i * 3.7) % 13, px = x + Math.abs(Math.cos(a)) * r + 2, pz = 60 + Math.sin(a) * 15, s = 0.34 + (i % 4) * 0.12, h = w.getTerrainHeight(px, pz); A.within([px, h + 0.1 * s, pz], () => A.lathe('slagRock', [[0.001, -1.0 * s], [0.5 * s, -0.9 * s], [0.95 * s, -0.3 * s], [1.15 * s, 0.5 * s], [0.95 * s, 0.62 * s], [0.4 * s, 0.4 * s], [0.001, 0.5 * s]], 9, [0, 0, 0], { solid: false }), [Math.sin(i * 5.1) * 1.4, i, Math.cos(i * 3.3) * 1.3]); }
  for (const z of [za + 2, 58, 70]) A.lamp(x + 1.3, deck(z) + 3.2, z, { s: 1.4, arm: [x + 1.68, deck(z) + 3.5, z] }), A.beam('timber', [x + 1.68, deck(z), z], [x + 1.68, deck(z) + 3.7, z], 0.12, {});
  return A.done();
}

/** THE GASHOLDER: a riveted bell afloat in its tank, in a frame of columns cast like a colonnade, tied by two rings of lattice. */
export const HOLDER = { x: -78, z: 5, R: 9.4 };
export function buildGasholder(w) {
  const A = new Rig(w, 'gasholder'), { x, z, R } = HOLDER, N = 14, C = R + 1.0, H = 17.5;
  A.lathe('brick', [[C + 0.95, -0.1], [C + 0.95, 1.5]], 56, [x, 0, z]); A.lathe('wallConcrete', [[C + 1.05, 1.5], [C + 1.05, 1.72], [R + 0.35, 1.72], [R + 0.35, 1.2]], 56, [x, 0, z]); A.lathe('pool', [[R + 0.36, 1.3], [R - 0.2, 1.3]], 56, [x, 0, z], { solid: false });
  const P = (i, r = C) => { const a = i / N * TAU; return [x + Math.sin(a) * r, z + Math.cos(a) * r]; };
  for (let i = 0; i < N; i++) {
    const [px, pz] = P(i), a = i / N * TAU, [qx, qz] = P(i + 1);
    A.lathe('paintGreen', [[0.42, 1.7], [0.42, 1.95], [0.3, 2.1], [0.26, 2.3], [0.2, 9.2], [0.3, 9.35], [0.3, 9.65], [0.2, 9.8], [0.16, H - 0.6], [0.28, H - 0.4], [0.32, H], [0.32, H + 0.12], [0.1, H + 0.2], [0.14, H + 0.45], [0.001, H + 0.75]], 14, [px, 0, pz]); A.box('paintGreen', [0.95, 0.12, 0.95], [px, 1.76, pz], { rot: [0, a, 0], solid: false });
    for (const [dy, d] of [[9.5, 0.8], [H - 0.3, 0.9]]) A.truss('paintGreen', [px, dy - d, pz], [qx, dy - d, qz], d, 7, { chord: 0.09, post: 0.045, brace: 0.045, plates: false });
    // Diagonal ties, two crossed to a bay, tightened at a ring in the middle.
    for (const [y0, y1] of [[2.4, 8.6], [9.9, H - 1.3]]) { A.bar('darkSteel', [px, y0, pz], [qx, y1, qz], 0.02, 5, { tier: 0 }); A.bar('darkSteel', [qx, y0, qz], [px, y1, pz], 0.02, 5, { tier: 0 }); }
    A.box('steel', [0.1, H - 2.2, 0.1], [x + Math.sin(a) * (C - 0.27), (H + 1.7) / 2, z + Math.cos(a) * (C - 0.27)], { rot: [0, a, 0], solid: false });
  }
  A.at(x, 0, z, 1.1, () => { A.stair('steel', [0, 0.02, C + 5.2], [0, 1.72, C + 2.6], 0.9); A.span('deckPlate', -0.5, 0.5, 1.66, 1.72, C + 0.9, C + 2.7, {}); A.ladder('steel', 0.9, 1.7, H - 0.3, C + 0.35, 0, { off: 0.2 }); });
  // Its inlet: two mains up out of a valve pit, and a governor house.
  for (const s of [-0.9, 0.9]) A.pipe('rusted', [[x + C + 0.9, 0.95, z + s], [x + C + 3.4, 0.95, z + s], [x + C + 3.4, -0.2, z + s]], 0.36, { every: 0, flange: 'oldIron' }); for (const s of [-0.9, 0.9]) A.valve('oldIron', [x + C + 2.1, 0.95, z + s], [1, 0, 0], 0.34, { up: [0, 1, 0], h: 1.2 });
  return A.done();
}
/** The bell: it rises and settles as the furnaces make gas and the engines burn it. */
export function buildBell(w) {
  const { x, z, R } = HOLDER, c = new Rig(w, 'gas-bell', { whole: true }), N = 14, h = 9.6;
  c.lathe('mvRust', [[R, -h], [R, 0], [R - 0.05, 0.1], [R * 0.8, 0.85], [R * 0.4, 1.5], [0.001, 1.75]], 72, [0, 0, 0]);
  for (let y = -h + 1.3; y < 0; y += 1.35) c.hoop('mvRust', 0, y, 0, R, 0.12, 0.03, 72);
  for (let i = 0; i < 42; i++) { const a = i / 42 * TAU, [p, q] = polar(R + 0.02, a); c.box('mvRust', [0.12, h, 0.03], [p, -h / 2, q], { rot: [0, a, 0] }); }
  for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, s = Math.sin(a), k = Math.cos(a), pts = [[R, 0.06], [R * 0.8, 0.9], [R * 0.4, 1.55], [0.4, 1.8]]; for (let j = 1; j < 4; j++) c.beam('mvRust', [s * pts[j - 1][0], pts[j - 1][1], k * pts[j - 1][0]], [s * pts[j][0], pts[j][1], k * pts[j][0]], [0.12, 0.05]); c.slab('mvIron', [[-0.35, 0], [0.42, 0.0], [0.42, 0.7], [0.2, 0.8]], 0.08, [s * (R + 0.02), 0.06, k * (R + 0.02)], { ry: a - Math.PI / 2 }); c.within([s * (R + 0.55), 0.6, k * (R + 0.55)], () => c.drum('mvSteel', 0.17, 0.12, 14, [0, 0, 0], 'x'), [0, a, 0]); }
  c.rail('mvYellow', Array.from({ length: 28 }, (_, i) => { const [p, q] = polar(R - 0.35, i / 28 * TAU); return [p, 0.16, q]; }), { close: true }); c.cyl('mvIron', 0.45, 0.5, 0.4, 16, [0, 1.85, 0]);
  const g = c.mover(); g.position.set(x, 9, z);
  const advance = t => { g.position.y = 9.6 + Math.sin(t / 37) * 1.6; }; advance(0); return { nodes: [g], advance };
}

/** THE THICKENER: a wide shallow tank where the washer's mud settles, a bridge across it, the rakes turned from its middle. */
export const THICK = { x: -62, z: -21, R: 7.6 };
export function buildThickener(w) {
  const A = new Rig(w, 'thickener'), { x, z, R } = THICK, h = 2.5;
  A.lathe('wallConcrete', [[R + 0.7, -0.1], [R + 0.7, 0.35], [R + 0.35, 0.5], [R + 0.32, h], [R + 0.4, h + 0.02], [R + 0.4, h + 0.16], [R, h + 0.16], [R, h - 0.5]], 64, [x, 0, z]); for (const y of [1.0, 1.7]) A.hoop('darkSteel', x, y, z, R + 0.33, 0.1, 0.03, 60);
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; A.at(x, 0, z, a, () => A.slab('wallConcrete', [[-0.2, 0], [0.75, 0], [0.7, 0.3], [0.25, h - 0.1], [-0.2, h - 0.1]].map(([p, q]) => [p, q]), 0.35, [0, 0, R + 0.4], { ry: -Math.PI / 2 })); }
  // Launder round the inside with a notched weir, the water a hand's breadth down, dark; the scum ring.
  A.lathe('acid', [[R, h - 0.28], [0.1, h - 0.28]], 48, [x, 0, z], { solid: false }); A.lathe('rusted', [[R - 0.55, h - 0.75], [R - 0.55, h - 0.12], [R - 0.52, h - 0.12], [R - 0.52, h - 0.75]], 64, [x, 0, z], { solid: false }); for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, [p, q] = polar(R - 0.535, a); A.box('rusted', [0.2, 0.09, 0.03], [x + p, h - 0.08, z + q], { rot: [0, a, 0], solid: false, tier: 1 }); }
  // The bridge: two trusses, a planked walk between, the drive's house in the middle.
  for (const s of [-1, 1]) A.truss('steel', [x - R - 0.35, h + 0.2, z + s * 0.8], [x + R + 0.35, h + 0.2, z + s * 0.8], 1.15, 14, { chord: 0.12, post: 0.07, brace: 0.06 }); A.box('timber', [2 * R + 0.7, 0.06, 1.4], [x, h + 0.42, z], {}); for (let i = 0; i <= 14; i++) A.beam('steel', [mix(x - R - 0.3, x + R + 0.3, i / 14), h + 0.3, z - 0.8], [mix(x - R - 0.3, x + R + 0.3, i / 14), h + 0.3, z + 0.8], 0.09, { solid: false });
  A.stair('steel', [x + R + 4.3, 0.02, z], [x + R + 0.5, h + 0.44, z], 1.1); A.cyl('oldIron', 0.62, 0.72, 0.5, 24, [x, h + 0.7, z], { bevel: 0.05 }); A.within([x, h + 1.05, z], () => A.gear('oldIron', 0.62, 40, 0.12, { holes: 5 }), [Math.PI / 2, 0, 0]); A.drum('paintGreen', 0.26, 0.6, 18, [x - 0.95, h + 0.9, z], 'x', { bevel: 0.04 }); A.box('paintGreen', [0.7, 0.25, 0.5], [x - 0.95, h + 0.56, z], { c: 0.03 }); A.cyl('oldIron', 0.32, 0.32, 1.0, 16, [x, h - 0.2, z]);
  // The feed launder on its trestles from the washer's settling box, and the mud pump at its foot.
  const a = [x + 0.6, h + 1.7, z - 0.95], b = [x + 26, h + 2.6, z - 21]; A.way(a, b, L => { A.box('timber', [0.7, 0.05, L], [0, 0, 0], {}); for (const s of [-0.34, 0.34]) A.box('timber', [0.05, 0.4, L], [s, 0.2, 0], {}); for (let q = -L / 2 + 0.6; q < L / 2; q += 1.5) { A.box('timber', [0.86, 0.09, 0.09], [0, -0.06, q], { solid: false }); for (const s of [-0.4, 0.4]) A.box('timber', [0.07, 0.46, 0.08], [s, 0.18, q], { solid: false }); } A.box('acid', [0.62, 0.01, L], [0, 0.14, 0], { solid: false }); });
  for (const t of [0.36, 0.55, 0.74, 0.95]) { const p = [0, 1, 2].map(c => mix(a[c], b[c], t)), yw = Math.atan2(b[0] - a[0], b[2] - a[2]); A.at(p[0], 0, p[2], yw, () => { for (const s of [-1, 1]) A.beam('timber', [s * 1.0, -0.15, 0], [s * 0.36, p[1] - 0.1, 0], 0.17, { c: 0.015 }); A.beam('timber', [-0.55, p[1] - 0.12, 0], [0.55, p[1] - 0.12, 0], [0.16, 0.16], {}); A.beam('timber', [-0.66, 2.55, 0.08], [0.66, 2.55, 0.08], [0.14, 0.06], { solid: false }); }); }
  A.lathe('paintBlue', [[0.001, 0], [0.42, 0.02], [0.5, 0.1], [0.5, 0.34], [0.3, 0.42], [0.2, 0.42]], 22, [x + 3.0, 0.3, z + R + 2.6]); A.span('wallConcrete', x + 2.2, x + 5.0, -0.05, 0.32, z + R + 2.0, z + R + 3.2, { c: 0.03 }); A.drum('paintGreen', 0.3, 0.8, 20, [x + 4.2, 0.78, z + R + 2.6], 'x', { bevel: 0.04 }); A.pipe('rusted', [[x + 3.0, 0.8, z + R + 2.6], [x + 3.0, 1.9, z + R + 2.6], [x + 3.0, 1.9, z + R + 0.5], [x + 3.0, 0.4, z + R + 0.2]], 0.13, { every: 0 });
  for (const s of [-1, 1]) A.lamp(x + s * 4.4, h + 2.6, z - 0.8, { s: 1.3, arm: [x + s * 4.4, h + 3.0, z - 0.8] }), A.beam('steel', [x + s * 4.4, h + 1.3, z - 0.8], [x + s * 4.4, h + 3.1, z - 0.8], 0.06, {});
  return A.done();
}
export function buildRakes(w) {
  const c = new Rig(w, 'thickener-rakes', { whole: true }), { x, z, R } = THICK, L = R - 1.0;
  for (let q = 0; q < 2; q++) c.within([0, 0, 0], () => { for (const s of [-0.3, 0.3]) c.beam('mvRust', [0, 0.2, s], [L, 0, s], [0.09, 0.09]); c.beam('mvRust', [0, 0.95, 0], [L, 0.02, 0], [0.08, 0.08]); for (let i = 1; i < 9; i++) { const u = i / 9; for (const s of [-0.3, 0.3]) c.beam('mvRust', [u * L, 0.2 * (1 - u), s], [u * L - 0.35, 0.95 - 0.93 * (u - 0.35 / L), 0], [0.05, 0.05]); c.box('mvRust', [0.5, 0.5, 0.03], [u * L, -0.3, 0.3], { rot: [0, 0.6, 0] }); } }, [0, q * Math.PI, 0]);
  const g = c.mover(); g.position.set(x, 2.3, z); const advance = t => { g.rotation.y = t * 0.085; }; advance(3); return { nodes: [g], advance };
}

/** THE PIG MACHINE: an endless chain of moulds climbing out from under a pouring spout, sprayed as they go, dropping the pigs into a wagon. */
export const PIG = { z: -61, x0: -53.0, x1: -80.0, y0: 1.5, y1: 5.3 };
export function buildPigMachine(w) {
  const A = new Rig(w, 'pig-machine'), { z, x0, x1, y0, y1 } = PIG, at = x => mix(y0, y1, (x - x0) / (x1 - x0));
  for (const s of [-1, 1]) {
    A.beam('steel', [x0 + 0.6, at(x0) - 0.62, z + s * 1.05], [x1 - 0.6, at(x1) - 0.62, z + s * 1.05], [0.16, 0.5], {}); A.beam('ingot', [x0, at(x0) - 0.33, z + s * 0.92], [x1, at(x1) - 0.33, z + s * 0.92], [0.09, 0.07], { solid: false }); A.beam('rusted', [x0, at(x0) - 1.12, z + s * 0.92], [x1, at(x1) - 1.12, z + s * 0.92], [0.09, 0.07], { solid: false });
    for (const [x, r] of [[x0, 0.5], [x1, 0.5]]) A.within([x, at(x) - 0.55, z + s * 0.72], () => A.gear('oldIron', r, 14, 0.12, { holes: 5 }));
  }
  for (let i = 0; i <= 8; i++) { const x = mix(x0 - 0.6, x1 + 0.6, i / 8), t = at(x) - 0.85; for (const s of [-1, 1]) { A.span('wallConcrete', x - 0.35, x + 0.35, -0.12, 0.2, z + s * 1.25 - 0.3, z + s * 1.25 + 0.3, { c: 0.03 }); A.beam('steel', [x, 0.2, z + s * 1.25], [x, t, z + s * 1.05], 0.18, {}); } if (t > 1.2) { A.beam('steel', [x, 0.4, z - 1.22], [x, t - 0.1, z + 1.08], [0.05, 0.08], { solid: false }); A.beam('steel', [x, 0.4, z + 1.22], [x, t - 0.1, z - 1.08], [0.05, 0.08], { solid: false }); } }
  // The spray main over its middle, its nozzles; a walk along the side, a stair to it.
  const px0 = mix(x0, x1, 0.3), px1 = mix(x0, x1, 0.86); A.pipe('rusted', [[px0, at(px0) + 1.0, z], [px1, at(px1) + 1.0, z]], 0.09, { every: 3 }); for (let i = 0; i < 18; i++) { const x = mix(px0, px1, (i + 0.5) / 18); A.bar('rusted', [x, at(x) + 1.0, z], [x, at(x) + 0.72, z], 0.03, 6, { tier: 1 }); A.cyl('brass', 0.05, 0.02, 0.08, 8, [x, at(x) + 0.7, z], { tier: 1 }); } for (let i = 0; i <= 4; i++) { const x = mix(px0, px1, i / 4); for (const s of [-1, 1]) A.beam('steel', [x, at(x) - 0.5, z + s * 1.15], [x, at(x) + 1.1, z + s * 1.15], 0.07, {}); A.beam('steel', [x, at(x) + 1.12, z - 1.15], [x, at(x) + 1.12, z + 1.15], 0.08, {}); }
  A.way([x0 - 1, at(x0 - 1) - 0.5, z + 1.75], [x1, at(x1) - 0.5, z + 1.75], L => { A.box('deckPlate', [0.95, 0.05, L], [0, 0, 0], {}); for (const h of [0.55, 1.05]) A.bar('paintYellow', [-0.48, h, -L / 2], [-0.48, h, L / 2], 0.022, 6, { solid: true, tier: 0 }); for (let q = -L / 2; q <= L / 2; q += 1.6) A.bar('darkSteel', [-0.48, 0, q], [-0.48, 1.05, q], 0.022, 5, { tier: 1 }); }); for (let i = 1; i < 8; i++) { const x = mix(x0, x1, i / 8); A.beam('steel', [x, at(x) - 0.6, z + 1.1], [x, at(x) - 0.56, z + 2.2], 0.08, {}); A.beam('steel', [x, at(x) - 1.3, z + 1.1], [x, at(x) - 0.6, z + 2.1], 0.06, { solid: false }); }
  // The head: a sheeted tower with the drive, the chute, the wagon under it on a stub of track.
  const X = x1 - 0.2; for (const a of [-2.4, 1.4]) for (const s of [-1, 1]) A.beam('steel', [X + a, 0, z + s * 2.4], [X + a, 8.4, z + s * 2.4], 0.24, {}); for (const s of [-1, 1]) { A.joist('steel', [X - 2.4, 8.3, z + s * 2.4], [X + 1.4, 8.3, z + s * 2.4], 0.3, 0.16); A.corrugated('sheet', [X + (s > 0 ? -2.5 : 1.5), 6.6, z + s * 2.53], [X + (s > 0 ? 1.5 : -2.5), 6.6, z + s * 2.53], [0, 1.9, 0.0001], { pitch: 0.3, courses: 1 }); } A.gable(X - 2.4, X + 1.4, z - 2.4, z + 2.4, 8.5, 1.3, { axis: 'x', over: 0.5, tie: false, frames: [X - 2.4, X - 0.5, X + 1.4] });
  A.box('paintGreen', [1.0, 0.8, 0.8], [X - 0.2, 5.4, z - 1.8], { c: 0.04 }); A.within([X + 0.2, at(x1) - 0.55, z - 1.3], () => A.gear('oldIron', 0.85, 44, 0.14, { holes: 6 })); A.deck(X - 1.4, X + 1.3, z - 2.35, z - 1.4, 4.9, { sides: '' }); A.slab('rusted', [[-1.9, 0.2], [0.7, 1.5], [0.7, 1.6], [-1.95, 0.3]], 1.9, [X - 1.2, 2.55, z], {}); for (const s of [-1, 1]) A.slab('rusted', [[-1.9, 0.2], [0.7, 1.5], [0.7, 2.1], [-1.95, 0.8]], 0.05, [X - 1.2, 2.55, z + s * 0.95], {});
  // Pigs, stacked as they are stacked: rows crossed on rows. And the ones that missed.
  for (const [px, pz, R] of [[-60, -66.2, 6], [-64.4, -66.4, 5], [-69.4, -66.0, 4]]) for (let j = 0; j < R; j++) for (let i = 0; i < 8; i++) { const cross = j % 2; A.at(px + (cross ? 0 : (i - 3.5) * 0.24), 0, pz + (cross ? (i - 3.5) * 0.24 : 0), cross ? Math.PI / 2 : 0, () => pig(A, 0, 0.0 + j * 0.16, 0, i === 3 || i === 4)); }
  track(A, [X - 3.7, z - 6.4], [X - 3.7, z + 6.4]);
  // The pouring end: a roofed bay over the spout, a ladle in its cradle on a stand, the runner lip.
  const Q = x0 + 1.8; for (const a of [-1.8, 3.2]) for (const s of [-1, 1]) { A.column('steel', Q + a, z + s * 3.0, 0, 7.4, { d: 0.3, f: 0.26 }); } for (const s of [-1, 1]) { A.joist('steel', [Q - 1.8, 7.5, z + s * 3.0], [Q + 3.2, 7.5, z + s * 3.0], 0.36, 0.18); } A.gable(Q - 1.9, Q + 3.3, z - 3.0, z + 3.0, 7.75, 1.6, { axis: 'x', over: 0.6, frames: [Q - 1.8, Q + 0.7, Q + 3.2], vent: 0.5 });
  for (const s of [-1, 1]) { A.slab('oldIron', [[-0.7, 0], [0.7, 0], [0.25, 3.3], [-0.25, 3.3]], 0.14, [Q + 1.5, 0, z + s * 1.6], { holes: [[[-0.35, 0.4], [0.35, 0.4], [0.12, 2.5], [-0.12, 2.5]]] }); A.drum('oldIron', 0.2, 0.5, 16, [Q + 1.5, 3.35, z + s * 1.5], 'z', { tier: 0 }); } A.within([Q + 1.5, 3.35, z], () => { A.lathe('rusted', [[0.001, -1.35], [0.85, -1.3], [0.95, -1.2], [1.15, 0.75], [1.22, 0.75], [1.22, 0.9], [1.05, 0.9], [0.85, -1.05], [0.001, -1.1]], 32, [0, 0, 0]); for (const y of [-0.8, 0.05, 0.6]) A.hoop('oldIron', 0, y, 0, 1.03 + y * 0.1, 0.14, 0.04, 32); A.slab('rusted', [[-1.6, 0.72], [-1.05, 0.5], [-1.05, 0.9], [-1.6, 0.95]], 0.5, [0, 0, 0]); }, [0, 0, 0.35]);
  A.slab('burntSand', [[-1.0, 1.9], [0.7, 2.35], [0.7, 2.6], [-1.0, 2.15]], 0.8, [Q - 0.9, -0.1, z], {}); for (const s of [-1, 1]) A.slab('oldIron', [[-1.0, 1.75], [0.7, 2.2], [0.7, 2.85], [-1.0, 2.4]], 0.08, [Q - 0.9, -0.1, z + s * 0.44], {}); A.beam('steel', [Q - 0.6, 0, z], [Q - 0.6, 1.95, z], 0.2, {});
  for (const x of [Q + 0.6]) A.lamp(x + 0.1, 5.8, z + 2.0, { s: 1.6, arm: [x + 0.1, 7.8, z + 2.0] }); A.lamp(X - 0.5, 6.4, z + 1.6, { s: 1.5, arm: [X - 0.5, 8.6, z + 1.6] });
  return A.done();
}
/** One pig of iron, notched in its middle to break. */
function pig(A, x, y, z, solid) { A.slab('oldIron', [[-0.1, 0], [0.1, 0], [0.07, 0.13], [-0.07, 0.13]], 0.74, [x, y + 0.01, z - 0.4], { solid }); A.slab('oldIron', [[-0.1, 0], [0.1, 0], [0.07, 0.13], [-0.07, 0.13]], 0.74, [x, y + 0.01, z + 0.4], { solid }); A.box('oldIron', [0.13, 0.08, 0.1], [x, y + 0.05, z], { solid: false }); }

/** The chain of moulds: 74 of them in a loop, up along the top strand and back beneath. */
export function buildMoulds(w) {
  const { z, x0, x1, y0, y1 } = PIG, c = new Rig(w, 'pig-moulds', { whole: true });
  // One mould: a trough with sloped sides, two pigs long, on its link and wheels.
  const o = [[-0.3, 0], [0.3, 0], [0.32, 0.2], [0.24, 0.2], [0.18, 0.05], [-0.18, 0.05], [-0.24, 0.2], [-0.32, 0.2]]; c.slab('mvIron', o, 1.3, [0, 0, 0]); for (const s of [-1, 1]) { c.box('mvIron', [0.6, 0.2, 0.05], [0, 0.1, s * 0.66]); c.drum('mvSteel', 0.13, 0.08, 10, [0, -0.1, s * 0.92], 'z'); c.box('mvSteel', [0.64, 0.09, 0.04], [0, -0.06, s * 0.8]); } c.drum('mvSteel', 0.03, 1.9, 6, [0, -0.1, 0], 'z');
  const proto = c.mover(), L = Math.hypot(x1 - x0, y1 - y0), r = 0.4, loop = 2 * L + TAU * r, N = Math.floor(loop / 0.66), th = Math.atan2(y1 - y0, x0 - x1), g = new THREE.Group(); g.name = 'pig-moulds';
  const parts = proto.children.filter(m => m.isMesh).map(m => { const i = new THREE.InstancedMesh(m.geometry, m.material, N); i.castShadow = m.castShadow; i.receiveShadow = true; i.frustumCulled = false; g.add(i); return i; });
  Object.assign(g.userData, proto.userData); g.userData.noMerge = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Vector3(0, 0, 1), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  const advance = t => {
    for (let i = 0; i < N; i++) {
      let s = (i * loop / N + t * 0.32) % loop, u, v, a;
      if (s < L) { u = s; v = r; a = 0; } else if ((s -= L) < Math.PI * r) { a = s / r; u = L + Math.sin(a) * r; v = Math.cos(a) * r; } else if ((s -= Math.PI * r) < L) { u = L - s; v = -r; a = Math.PI; } else { a = Math.PI + (s - L) / r; u = Math.sin(a) * r; v = Math.cos(a) * r; }
      // (u along the machine toward the head, v square off it) → the world; the mould turns over the head and comes back upside down.
      p.set(x0 - Math.cos(th) * u + Math.sin(th) * v, y0 - 0.55 + Math.sin(th) * u + Math.cos(th) * v, z); q.setFromAxisAngle(e, -th + a); m.compose(p, q, one); for (const k of parts) k.setMatrixAt(i, m);
    }
    for (const k of parts) k.instanceMatrix.needsUpdate = true;
  };
  advance(0); return { nodes: [g], advance };
}
