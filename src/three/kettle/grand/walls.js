/**
 * kettle/grand/walls.js — what is fixed to the outside of the building: fans and their ducts, cable and pipe on brackets, hose reels, fire buckets,
 * ladders to the roof, lamps over blind doors, the stair to the charge floor, the acid house's lead flues, the transformers behind the refinery.
 *
 * Each piece is drawn in a frame of its own standing on the wall's outer face: x along the wall, z out into the yard, y up from the ground there. They
 * go on the piers between the windows (`roof-plan.js` says where those are), clear of the downpipes.
 */

import { Rig, TAU, polar, mix } from './kit.js';

const H2 = Math.PI / 2, YAW = { maxX: H2, minX: -H2, maxZ: 0, minZ: Math.PI };
/** The frame of the wall on `side` of room `id`, at `s` along it (world x or z). */
function on(A, w, id, side, s, fn) {
  const r = w.plan.byId.get(id).rect, x = side.endsWith('X') ? r[side] : s, z = side.endsWith('X') ? s : r[side], out = [Math.sin(YAW[side]), Math.cos(YAW[side])];
  return A.at(x, w.getTerrainHeight(x + out[0] * 0.6, z + out[1] * 0.6), z, YAW[side], fn);
}

/** An extraction fan on a bracket: its snail case, motor, belt guard, and the duct going up past the eaves (at `top`) to a cowl. */
function fan(A, top, { y = 2.5, r = 0.42, key = 'rusted', duct = 0.21 } = {}) {
  for (const s of [-0.42, 0.42]) { A.beam('steel', [s, y - r - 0.12, 0], [s, y - r - 0.12, 0.98], [0.07, 0.09], {}); A.beam('steel', [s, y - r - 0.8, 0.02], [s, y - r - 0.14, 0.9], [0.06, 0.06], {}); } A.box('steel', [1.1, 0.05, 0.96], [0, y - r - 0.06, 0.5], {});
  A.within([0, y, 0.5], () => { A.turn(key, [[0.001, -0.17], [r, -0.17], [r, 0.17], [0.001, 0.17]], 30, [0, 0, 0], [0, 0, 1]); for (const z of [-0.18, 0.18]) A.turn(key, [[r - 0.03, -0.02], [r + 0.03, -0.02], [r + 0.03, 0.02], [r - 0.03, 0.02]], 30, [0, 0, z], [0, 0, 1], { solid: false }); A.turn('darkSteel', [[0.2, 0], [0.2, 0.1], [0.16, 0.1], [0.05, 0.03]], 20, [0, 0, 0.17], [0, 0, 1], { solid: false }); for (let i = 0; i < 12; i++) { const [a, b] = polar(r + 0.005, i / 12 * TAU); A.box('darkSteel', [0.03, 0.03, 0.4], [a, b, 0], { solid: false, tier: 1 }); } });
  A.drum('paintGreen', 0.15, 0.4, 16, [0.66, y - r + 0.14, 0.42], 'z', { bevel: 0.02 }); for (let i = 0; i < 10; i++) { const [a, b] = polar(0.155, i / 10 * TAU); A.box('paintGreen', [0.014, 0.014, 0.34], [0.66 + a, y - r + 0.14 + b, 0.42], { solid: false, tier: 1 }); } A.box('steel', [0.34, 0.04, 0.4], [0.66, y - r - 0.03, 0.42], {}); A.beam('steel', [0.42, y - r - 0.8, 0.02], [0.7, y - r - 0.05, 0.3], [0.05, 0.05], {});
  A.beam('paintYellow', [0.02, y + 0.03, 0.75], [0.66, y - r + 0.14, 0.75], [0.12, 0.3], { c: 0.03, solid: false });
  // The duct: out of the case's top, in to the wall, up it in seamed lengths, a strap to each.
  A.pipe(key, [[-r + 0.1, y + 0.1, 0.5], [-r + 0.1, y + r + 0.5, 0.5], [-r + 0.1, y + r + 0.9, 0.62], [-r + 0.1, top + 0.5, 0.62]], duct, { every: 1.6, bend: 0.3, ends: false, hoops: true }); for (let h = y + r + 1.4; h < top - 0.3; h += 1.6) A.beam('steel', [-r + 0.1, h, 0], [-r + 0.1, h, 0.44], [0.05, 0.05], { solid: false, tier: 0 }); A.cowl(-r + 0.1, top + 0.4, 0.62, duct * 1.05, 0.8, key);
  A.pipe('darkSteel', [[0.86, y - r + 0.1, 0.42], [1.0, y - r + 0.1, 0.42], [1.0, y - r + 0.1, 0.05], [1.0, 1.55, 0.05]], 0.02, { every: 0, ends: false }); A.box('case', [0.3, 0.42, 0.16], [1.0, 1.35, 0.09], { c: 0.015 }); A.box('paintRed', [0.05, 0.1, 0.06], [1.0, 1.38, 0.19], { tier: 1 });
}
/** A hose on its reel, the standpipe and valve that feed it. */
function hose(A) {
  A.within([0, 1.25, 0.26], () => { A.turn('paintRed', [[0.05, -0.12], [0.34, -0.12], [0.34, -0.1], [0.12, -0.09], [0.12, 0.09], [0.34, 0.1], [0.34, 0.12], [0.05, 0.12]], 26, [0, 0, 0], [0, 0, 1]); for (let i = 0; i < 5; i++) for (const z of [-0.055, 0, 0.055]) A.within([0, 0, z], () => A.ring('lag', 0, 0, 0, 0.15 + i * 0.04, 0.026, { n: 22, sides: 5, tier: 1 }), [H2, 0, 0]); }); A.box('steel', [0.1, 0.3, 0.14], [0, 1.25, 0.06], {});
  A.pipe('paintRed', [[0.5, 0, 0.12], [0.5, 1.25, 0.12], [0.1, 1.25, 0.12]], 0.035, { every: 0 }); A.valve('brass', [0.5, 0.75, 0.12], [0, 1, 0], 0.035, { up: [0, 0, 1] }); A.tube('lag', [[0.22, 1.05, 0.34], [0.26, 0.6, 0.36], [0.1, 0.2, 0.4], [-0.3, 0.06, 0.5], [-0.2, 0.05, 0.75]], 0.026, 7, 18);
}
/** Four fire buckets on their hooks. */
function buckets(A) { A.box('timber', [1.5, 0.14, 0.04], [0, 1.62, 0.05], {}); for (let i = 0; i < 4; i++) { const x = -0.54 + i * 0.36; A.lathe('paintRed', [[0.001, 1.14], [0.1, 1.14], [0.15, 1.42], [0.158, 1.42], [0.158, 1.4], [0.105, 1.12], [0.001, 1.12]], 16, [x, 0, 0.21]); A.tube('steel', [[x - 0.15, 1.41, 0.21], [x - 0.11, 1.54, 0.17], [x, 1.6, 0.14], [x + 0.11, 1.54, 0.17], [x + 0.15, 1.41, 0.21]], 0.007, 5, 12); A.heap('sand', x, 1.36, 0.21, 0.13, 0.13, 0.05, { n: 12, m: 3, seed: i }); A.bar('steel', [x, 1.62, 0.05], [x, 1.6, 0.16], 0.01, 5, { tier: 1 }); } }
/** Switchgear in iron cases, conduit up out of it; the meter. */
function cases(A, up = 4.2) { for (const [x, y, ww, h] of [[-0.42, 1.45, 0.5, 0.7], [0.2, 1.55, 0.42, 0.5], [0.2, 1.08, 0.42, 0.3]]) { A.box('paint2', [ww, h, 0.2], [x, y, 0.12], { c: 0.02 }); A.box('paint2', [ww - 0.08, h - 0.08, 0.02], [x, y, 0.225], { c: 0.008, solid: false }); A.box('darkSteel', [0.03, 0.09, 0.04], [x + ww * 0.36, y, 0.25], { solid: false, tier: 1 }); } A.gauge(0.2, 1.62, 0.235, 0, 0.09); A.box('oldIron', [0.05, 0.16, 0.06], [-0.74, 1.5, 0.12], { tier: 0 }); for (const x of [-0.52, -0.4, -0.28, 0.14, 0.24]) A.pipe('darkSteel', [[x, 1.78, 0.06], [x, up, 0.06]], 0.018, { every: 0, ends: false }); for (let y = 2.3; y < up; y += 0.8) A.box('steel', [0.92, 0.03, 0.03], [-0.13, y, 0.04], { solid: false, tier: 0 }); }
/** A blind iron door under a lamp and a little sheet hood, two steps to it. */
function door(A, { key = 'paintGreen', light = 0 } = {}) {
  A.box('caseDark', [1.24, 2.3, 0.06], [0, 1.5, 0.02], { solid: false }); for (const s of [-1, 1]) A.box('wallConcrete', [0.2, 2.45, 0.2], [s * 0.7, 1.55, 0.06], { c: 0.02 }); A.box('wallConcrete', [1.7, 0.28, 0.26], [0, 2.86, 0.09], { c: 0.02 }); A.within([-0.6, 0.38, 0.09], () => A.leaf(1.2, 2.32, { key, strap: 'darkSteel' })); A.span('wallConcrete', -0.85, 0.85, 0, 0.36, 0, 0.7, { c: 0.02 }); A.span('wallConcrete', -0.85, 0.85, 0, 0.18, 0.7, 1.05, { c: 0.02 });
  A.corrugated('roofSheet', [-1.0, 3.12, 0.95], [1.0, 3.12, 0.95], [0, 0.34, -0.95], { pitch: 0.12 }); for (const s of [-0.85, 0.85]) { A.beam('steel', [s, 2.55, 0.02], [s, 3.08, 0.86], [0.04, 0.04], {}); A.beam('steel', [s, 3.4, 0.02], [s, 3.08, 0.92], [0.04, 0.04], {}); } A.lamp(1.3, 2.6, 0.5, { intensity: light, distance: 14, s: 1.2, arm: [1.3, 2.9, 0.02] });
}
/** Pipes and cable along the wall on brackets from `a` to `b` (metres along x), at `y`. */
function run(A, a, b, y, list, step = 2.4) { let z = 0.18; for (const [key, r] of list) { z += r; A.pipe(key, [[a, y + r + 0.05, z], [b, y + r + 0.05, z]], r, { every: r > 0.06 ? 4.2 : 0 }); z += r + 0.07; } for (let x = a + 0.4; x < b; x += step) { A.beam('steel', [x, y, 0], [x, y, z + 0.04], [0.06, 0.08], { solid: false, tier: 0 }); A.beam('steel', [x, y - 0.34, 0.01], [x, y - 0.02, z - 0.05], [0.04, 0.04], { solid: false, tier: 0 }); } }

export function buildWalls(w) {
  const A = new Rig(w, 'wall-works');
  // The east side: the gas room beyond the stores, the flame room beyond the pickling hall. What is given off in them leaves through lead flues over the wall, a fan to each.
  on(A, w, 'gas', 'maxX', 32, () => { fan(A, 5.4); }); on(A, w, 'gas', 'maxX', 36, () => hose(A)); on(A, w, 'gas', 'maxX', 40, () => cases(A, 4.6)); on(A, w, 'gas', 'maxX', 28.9, () => buckets(A));
  on(A, w, 'flame', 'maxX', 23.25, () => fan(A, 5.8, { key: 'lag', y: 2.7, r: 0.5, duct: 0.28 })); on(A, w, 'flame', 'maxX', 18.75, () => fan(A, 5.8, { key: 'lag', y: 2.7, r: 0.5, duct: 0.28 })); on(A, w, 'flame', 'maxX', 14.9, () => { A.ladder('steel', 0, 0.2, 6.6, 0.22, 0, { hoops: 2.4 }); });
  on(A, w, 'flame', 'maxX', 21, () => run(A, -5.4, 5.4, 4.3, [['lag', 0.1], ['oldIron', 0.05], ['copper', 0.035]]));
  // The charge bank's long blank dado: a stair up to a door at the bank's own floor, the dust main and its cyclones, cases, a blind door.
  on(A, w, 'charge', 'maxX', -4, () => {
    const y = 3.2; A.box('caseDark', [1.2, 2.2, 0.06], [0, y + 1.1, 0.02], { solid: false }); A.within([-0.58, y + 0.02, 0.07], () => A.leaf(1.16, 2.2, { key: 'paintGreen' })); for (const s of [-1, 1]) A.box('wallConcrete', [0.18, 2.35, 0.2], [s * 0.7, y + 1.15, 0.06], {}); A.box('wallConcrete', [1.7, 0.26, 0.24], [0, y + 2.42, 0.08], {});
    A.span('deckPlate', -1.0, 1.0, y - 0.06, y, 0, 1.4, {}); A.beam('steel', [-1, y - 0.14, 1.36], [1, y - 0.14, 1.36], [0.07, 0.16], {}); for (const s of [-1, 1]) A.beam('steel', [s * 0.96, y - 1.3, 0.02], [s * 0.96, y - 0.1, 1.2], [0.07, 0.07], {}); A.rail('paintYellow', [[-1, y, 0.05], [-1, y, 1.36], [1, y, 1.36]], { step: 1.0 }); A.stair('steel', [5.4, 0, 0.72], [1.0, y, 0.72], 0.9, {}); A.lamp(-1.35, y + 2.2, 0.55, { s: 1.2, arm: [-1.35, y + 2.5, 0.02] });
  });
  on(A, w, 'charge', 'maxX', -21.5, () => {
    // Two cyclones on a frame, the main along the wall into them, a sleeve from each cone to its bin.
    A.pipe('sheet', [[-2.6, 5.9, 0.55], [2.4, 5.9, 0.55]], 0.32, { every: 1.7, flange: 'steel' }); for (const s of [-1, 1]) {
      const x = s * 1.05; A.lathe('sheet', [[0.12, 2.0], [0.16, 2.1], [0.66, 3.7], [0.66, 5.1], [0.6, 5.16], [0.26, 5.2], [0.26, 5.7]], 28, [x, 0, 1.05]); for (const h of [3.7, 4.4, 5.05]) A.hoop('steel', x, h, 1.05, 0.66, 0.07, 0.03, 28); A.pipe('rubber', [[x, 2.02, 1.05], [x, 1.12, 1.05]], 0.13, { every: 0, hoops: true }); A.box('rusted', [0.95, 0.95, 0.95], [x, 0.62, 1.05], { c: 0.03 }); for (const y of [0.3, 0.95]) A.box('rusted', [1.0, 0.07, 1.0], [x, y, 1.05], { solid: false }); for (const e of [-0.36, 0.36]) for (const q of [-0.36, 0.36]) A.box('oldIron', [0.1, 0.16, 0.1], [x + e, 0.08, 1.05 + q], {});
    }
    for (const x of [-1.95, 0, 1.95]) { A.beam('steel', [x, 0, 1.8], [x, 4.2, 1.8], [0.12, 0.12], {}); A.beam('steel', [x, 4.1, 0], [x, 4.1, 1.8], [0.1, 0.12], {}); A.beam('steel', [x, 2.2, 1.8], [x, 4.0, 0.1], [0.06, 0.06], {}); } for (const z of [0.36, 1.8]) A.beam('steel', [-1.95, 4.1, z], [1.95, 4.1, z], [0.1, 0.12], {}); A.pipe('sheet', [[-2.6, 5.9, 0.55], [-3.1, 5.9, 0.55], [-3.1, 7.2, 0.55], [-3.1, 7.2, 0.0]], 0.32, { every: 0 });
  });
  on(A, w, 'charge', 'maxX', -15.9, () => cases(A, 7.0)); on(A, w, 'charge', 'maxX', -0.1, () => hose(A)); on(A, w, 'charge', 'maxX', -9.6, () => run(A, -3.6, 5.6, 6.4, [['oldIron', 0.09], ['rusted', 0.05]]));
  // The pit's wall: heat goes out by three hooded flues; ladder, a run of water pipe, moulds' tackle.
  for (const s of [-59.5, -53, -46.6]) on(A, w, 'pit', 'maxX', s, () => { A.box('sheet', [1.5, 1.0, 0.7], [0, 2.9, 0.36], { c: 0.02 }); A.slab('sheet', [[-0.75, 3.4], [0.75, 3.4], [0.3, 3.95], [-0.3, 3.95]], 0.6, [0, 0, 0.36]); for (let i = 0; i < 5; i++) A.box('darkSteel', [1.3, 0.03, 0.14], [0, 2.52 + i * 0.18, 0.74], { rot: [0.6, 0, 0], solid: false, tier: 0 }); A.pipe('sheet', [[0, 3.9, 0.4], [0, 6.0, 0.4]], 0.27, { every: 1.1, flange: 'steel' }); A.cowl(0, 5.9, 0.4, 0.29, 0.6, 'rusted'); for (const e of [-0.6, 0.6]) A.beam('steel', [e, 2.0, 0.02], [e, 2.42, 0.6], [0.05, 0.05], {}); });
  on(A, w, 'pit', 'maxX', -53, () => { run(A, -8.2, 8.2, 1.35, [['oldIron', 0.08], ['paintBlue', 0.05]]); A.ladder('steel', 3.3, 0.2, 5.2, 0.42, 0, { hoops: 0 }); });
  // The refinery, west and north: the transformers that feed its converters, busbars in through the wall; fans; a blind door.
  on(A, w, 'refining', 'minX', -57.7, () => { fan(A, 7.2); }); on(A, w, 'refining', 'minX', -44.7, () => cases(A, 5.8)); on(A, w, 'refining', 'minX', -49, () => door(A, { light: 14 }));
  on(A, w, 'refining', 'minX', -53.4, () => {
    A.span('concrete', -1.9, 1.9, 0, 0.22, 0.75, 3.5, { c: 0.02 });
    for (const s of [-1, 1]) A.at(s * 0.95, 0.22, 2.05, 0, () => {
      A.box('paintGreen', [1.0, 1.5, 0.85], [0, 0.95, 0], { c: 0.04 }); A.box('paintGreen', [1.16, 0.08, 1.0], [0, 1.72, 0], { c: 0.01 }); for (const e of [-1, 1]) A.box('oldIron', [1.0, 0.18, 0.1], [0, 0.1, e * 0.32], {});
      // Fins down both faces, the oil conservator on top, bushings of ribbed porcelain, their bars.
      for (const e of [-1, 1]) for (let i = 0; i < 9; i++) A.box('paintGreen', [0.022, 1.15, 0.24], [-0.42 + i * 0.105, 0.95, e * 0.55], { tier: 0, solid: i % 4 === 0 }); A.drum('paintGreen', 0.15, 0.95, 18, [0, 2.12, 0.34], 'x', { bevel: 0.02 }); for (const e of [-0.36, 0.36]) A.box('steel', [0.05, 0.3, 0.05], [e, 1.9, 0.34], {}); A.gauge(0.3, 1.3, 0.69, 0, 0.07);
      for (let i = 0; i < 3; i++) { const x = -0.32 + i * 0.32, p = [[0.05, 0]]; for (let k = 0; k < 6; k++) p.push([0.09, 0.05 + k * 0.08], [0.05, 0.09 + k * 0.08]); p.push([0.03, 0.55], [0.001, 0.56]); A.lathe('paintCream', p, 14, [x, 1.76, -0.22], { tier: 0 }); A.pipe('copper', [[x, 2.3, -0.22], [x, 3.4 + i * 0.12, -0.22], [x, 3.4 + i * 0.12, -2.05]], 0.014, { every: 0, ends: false }); }
    });
    A.box('timber', [3.6, 0.7, 0.1], [0, 3.55, 0.06], {}); for (let i = 0; i < 6; i++) A.turn('paintCream', [[0.07, 0], [0.09, 0.05], [0.05, 0.08], [0.09, 0.13], [0.03, 0.2]], 12, [i < 3 ? -1.27 + i * 0.32 : 0.63 + (i - 3) * 0.32, 3.4 + (i % 3) * 0.12, 0.1], [0, 0, 1], { tier: 0 });
    // Its fence.
    const F = [[-2.05, 0.3], [-2.05, 3.7], [2.05, 3.7], [2.05, 0.3]]; for (let k = 0; k < 3; k++) { const [a, b] = [F[k], F[k + 1]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.14); for (const y of [0.25, 1.75]) A.beam('darkSteel', [a[0], y, a[1]], [b[0], y, b[1]], [0.03, 0.05], { solid: y > 1 }); for (let i = 0; i <= n; i++) A.bar('darkSteel', [mix(a[0], b[0], i / n), 0.05, mix(a[1], b[1], i / n)], [mix(a[0], b[0], i / n), 1.95, mix(a[1], b[1], i / n)], 0.01, 4, { tier: 1 }); } for (const [x, z] of F) { A.rod('darkSteel', [x, 0, z], [x, 2.05, z], 0.045, 8); A.geo('darkSteel', A.ball(0.07, 8).translate(x, 2.1, z), null, { tier: 1 }); }
  });
  for (const s of [-32, -24]) on(A, w, 'refining', 'minZ', s, () => fan(A, 7.2, { y: 3.0 })); on(A, w, 'refining', 'minZ', -28, () => hose(A)); on(A, w, 'refining', 'minZ', -20, () => { A.ladder('steel', 0, 0.2, 7.2, 0.22, 0, { hoops: 2.4 }); });
  on(A, w, 'refining', 'minZ', -25, () => run(A, -8.4, 8.8, 4.7, [['oldIron', 0.09], ['lag', 0.07], ['copper', 0.03]]));
  // The scale house and the lobby, the west face the sun is on.
  on(A, w, 'scale', 'minX', 22.4, () => fan(A, 7.7, { y: 3.1 })); on(A, w, 'scale', 'minX', 31.2, () => door(A, { light: 14 })); on(A, w, 'scale', 'minX', 26.8, () => buckets(A)); on(A, w, 'scale', 'minX', 35.6, () => { A.ladder('steel', 0, 0.2, 7.7, 0.22, 0, { hoops: 2.4 }); }); on(A, w, 'scale', 'minX', 28, () => run(A, -8.6, 10.4, 4.9, [['lag', 0.1], ['oldIron', 0.05]]));
  on(A, w, 'lobby', 'minX', 14, () => cases(A, 5.2)); on(A, w, 'lobby', 'minX', 10, () => { for (const y of [1.5]) { A.box('timber', [1.8, 0.07, 0.42], [0, 0.46, 0.34], { c: 0.01 }); for (const s of [-0.7, 0.7]) A.beam('oldIron', [s, 0, 0.34], [s, 0.44, 0.34], [0.05, 0.36], {}); A.box('timber', [1.8, 0.16, 0.04], [0, y - 0.62, 0.1], {}); } });
  // Over the sump's coping: the three rising mains of the pump inside, each with its valve, down into the culvert.
  on(A, w, 'sump', 'minX', -18, () => {
    const top = 2.4; for (const [i, x] of [-3.4, -2.3, -1.2].entries()) { A.pipe(['paintBlue', 'oldIron', 'paintBlue'][i], [[x, top + 0.55, -0.5], [x, top + 0.55, 0.62], [x, 0.9, 0.62], [x, 0.3, 1.0], [x, 0.3, 2.4], [x, -0.2, 2.4]], 0.19, { every: 0 }); for (const p of [[x, top + 0.55, 0.1], [x, 0.3, 1.5]]) A.flange('oldIron', p, p[1] > 1 ? [0, 0, 1] : [0, 0, 1], 0.19); A.valve('oldIron', [x, 1.6, 0.62], [0, 1, 0], 0.19, { up: [0, 0, 1] }); A.beam('steel', [x - 0.34, 1.1, 0], [x - 0.34, 1.1, 0.7], [0.07, 0.07], {}); A.beam('steel', [x + 0.34, 1.1, 0], [x + 0.34, 1.1, 0.7], [0.07, 0.07], {}); A.beam('steel', [x - 0.34, 1.1, 0.66], [x + 0.34, 1.1, 0.66], [0.07, 0.07], {}); }
    A.span('wallConcrete', -4.1, -0.5, 0, 0.18, 2.0, 2.9, { c: 0.02 }); for (let i = 0; i < 22; i++) A.box('darkSteel', [0.05, 0.04, 0.6], [-3.95 + i * 0.157, 0.2, 2.45], { solid: false, tier: 0 });
    A.rail('paintYellow', [[-9, top + 0.05, -0.15], [9, top + 0.05, -0.15]], { step: 1.8 }); for (const s of [2.4, 5.6]) { A.box('sheet', [1.5, 0.9, 0.5], [s, 1.35, 0.27], { c: 0.02 }); for (let i = 0; i < 5; i++) A.box('darkSteel', [1.36, 0.03, 0.12], [s, 1.02 + i * 0.165, 0.54], { rot: [0.6, 0, 0], solid: false, tier: 0 }); } run(A, 0.4, 8.6, 0.55, [['oldIron', 0.07]]);
  });
  return A.done();
}
