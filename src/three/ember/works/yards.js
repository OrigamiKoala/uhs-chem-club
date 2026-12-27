/**
 * ember/works/yards.js — what stands on the terraces between the roads: the exchangers and the pipe rack (third terrace), the shelter garden (the
 * one below it), the core yard under its travelling crane and the switchyard (below that), the old brick steam domes, and the gas station on the rim.
 *
 * All of it is outside the roads' rails, a few metres from the walk and looked at from beside it.
 */

import { EmberWorks, TAU, mix, rng, kit } from './kit.js';

/* --------------------------------------------- the third terrace: exchangers and rack */

function exchangers(W) {
  const w = new EmberWorks(W, 'works-exchangers', { cell: 40 }), Y = 17.8;
  w.at(0, Y, 0, 0, () => {
    w.span('concrete', -24.5, -5.4, -0.6, 0.12, 23.9, 31.6, { c: 0.04 });
    for (const [i, x] of [-22.4, -19.2, -16].entries()) w.at(x, 0.1, 27.8, Math.PI / 2, () => { w.exchanger(i === 1 ? 'greenP' : 'lagging', 1.15, 0.62, 5.4, { foot: 0 }); w.gauge([-1.6, 1.95, 0.1], [0, 0.5, 1], 0.09); });
    // Headers over and beside them: hot in along the north, cool out along the south.
    w.pipe('lagging', [[-24.2, 2.7, 25.8], [-13.4, 2.7, 25.8], [-13.4, 0.9, 25.8]], 0.26, { every: 1.6, lap: 'galv', ends: true }); w.pipe('greenP', [[-24.2, 2.35, 29.45], [-12.2, 2.35, 29.45], [-12.2, 0.75, 29.45]], 0.2, { every: 2.4, ends: true });
    for (const x of [-22.4, -19.2, -16]) { w.pipe('lagging', [[x, 2.7, 25.8], [x, 2.05, 26.18]], 0.16, {}); w.pipe('greenP', [[x, 2.35, 29.45], [x, 2.05, 29.42]], 0.15, {}); w.valve([x + 1.5, 2.7, 25.8], [1, 0, 0], 0.26, { key: 'greyP' }); }
    for (const x of [-23.8, -17.6, -14.4]) { w.beam('blueP', [x, 0.1, 25.8], [x, 2.42, 25.8], [0.12, 0.12]); w.beam('blueP', [x, 0.1, 29.45], [x, 2.13, 29.45], [0.12, 0.12]); }
    // Two pumps, a dosing tank, a desk of instruments under its hood.
    for (const z of [26, 28.4]) w.at(-9.6, 0.1, z, 0, () => w.pump({ s: 1 })); w.pipe('greenP', [[-10.2, 0.6, 26.1], [-10.2, 1.9, 26.1], [-10.2, 1.9, 28.5], [-10.2, 0.6, 28.5]], 0.13, { bend: 0.3 }); w.pipe('greenP', [[-13.4, 0.76, 25.8], [-10.7, 0.76, 26]], 0.16, {});
    w.vessel('whiteP', -7.0, 1.2, 30.2, 0.62, 1.5, { skirt: 0.7, bands: 2 }); w.at(-11.6, 0.1, 31, 0, () => { for (const x of [-0.8, 0.8]) w.beam('darkSteel', [x, 0, 0], [x, 2.1, 0], [0.07, 0.07]); w.box('greyP', [1.8, 1.0, 0.28], [0, 1.2, 0], { c: 0.02 }); w.box('greenP', [2.1, 0.05, 0.8], [0, 2.12, 0.1], { rot: [0.14, 0, 0], solid: false }); for (let k = 0; k < 6; k++) w.gauge([-0.65 + (k % 3) * 0.65, 1.45 - Math.floor(k / 3) * 0.45, 0.15], [0, 0, 1], 0.12); });
    for (let i = 0; i < 4; i++) w.cyl(i % 2 ? 'drum' : 'drumB', 0.29, 0.29, 0.88, 16, [-6.2 - (i % 2) * 0.64, 0.56, 24.6 + Math.floor(i / 2) * 0.66], { bevel: 0.02 });
  });
  // The rack: six bents, two tiers, the pipes and the tray they carry; it goes over the gallery's roof and dives at either end.
  const X = [-2.6, 5.2, 13, 20.4, 27.8, 35.2, 41.6], Z0 = 26.4, Z1 = 29.6, L1 = 21.6, L2 = 22.9;
  for (const x of X) {
    for (const z of [Z0, Z1]) { const g = w.land(x, z); w.column('blueP', x, z, g + 0.12, L2 + 0.35, { d: 0.26, b: 0.24, ry: Math.PI / 2 }); w.span('concrete', x - 0.4, x + 0.4, g - 0.7, g + 0.12, z - 0.4, z + 0.4, { c: 0.03 }); }
    for (const y of [L1, L2]) w.joist('blueP', [x, y - 0.14, Z0 - 0.5], [x, y - 0.14, Z1 + 0.5], 0.26, 0.2); w.bar('blueP', [x, L1 - 1.1, Z0], [x, L1 - 0.3, Z0 + 0.8], 0.035, 5); w.bar('blueP', [x, L1 - 1.1, Z1], [x, L1 - 0.3, Z1 - 0.8], 0.035, 5);
  }
  for (const z of [Z0, Z1]) for (const y of [L1, L2]) w.joist('blueP', [X[0], y - 0.4, z], [X[X.length - 1], y - 0.4, z], 0.22, 0.16, 0.016, { solid: false }); for (const i of [1, 4]) for (const z of [Z0, Z1]) w.cross('blueP', [X[i], 18.6, z], [X[i], L1 - 0.6, z], [X[i + 1], 18.6, z], [X[i + 1], L1 - 0.6, z], 0.028);
  const lines = [['lagging', 0.3, 0.55, L1, 0], ['lagging', 0.22, 1.3, L1, 1], ['greenP', 0.17, 1.9, L1, 0], ['greyP', 0.12, 2.35, L1, 1], ['rusted', 0.14, 2.8, L1, 0], ['lagging', 0.24, 0.7, L2, 0], ['greenP', 0.12, 1.25, L2, 1], ['copper', 0.06, 1.6, L2, 0]];
  for (const [key, r, dz, y, k] of lines) { const z = Z0 + dz, a = X[0] - 1.6 - k * 1.1, b = X[X.length - 1] + 1.4 + k * 1.0, py = y + r + 0.01; w.pipe(key, [[a, w.land(a, z) - 0.4, z], [a, py, z], [b, py, z], [b, w.land(b, z) - 0.4, z]], r, { bend: Math.max(0.3, r * 2.2), every: key === 'lagging' ? 2.4 : 5, lap: key === 'lagging' ? 'galv' : null }); if (r > 0.1) for (const x of [a, b]) w.cyl('concrete', r + 0.2, r + 0.26, 0.5, 18, [x, w.land(x, z) + 0.1, z], { bevel: 0.03, solid: false }); }
  // Cable tray on the outside, its rungs, and the cables in it.
  for (const s of [-1, 1]) w.beam('galv', [X[0], L2 + 0.08, Z1 - 0.35 + s * 0.22], [X[X.length - 1], L2 + 0.08, Z1 - 0.35 + s * 0.22], [0.02, 0.12], { solid: false }); w.fine(() => { for (let x = X[0]; x < X[X.length - 1]; x += 0.5) w.box('galv', [0.03, 0.02, 0.44], [x, L2 + 0.03, Z1 - 0.35], { solid: false }); }); for (let i = 0; i < 6; i++) w.tube('cable', Array.from({ length: 14 }, (_, k) => [mix(X[0], X[X.length - 1], k / 13), L2 + 0.075 + (i % 2) * 0.03, Z1 - 0.5 + i * 0.06 + Math.sin(k * 1.7 + i) * 0.015]), 0.022, 5, 26);
  // Halfway: a valve platform with its stair, where the lines can be shut.
  w.deck(28.8, 34.2, Z1 + 0.3, Z1 + 1.8, L1 - 0.5); for (const x of [29, 34]) { w.beam('blueP', [x, w.land(x, Z1 + 1.7) - 0.4, Z1 + 1.7], [x, L1 - 0.6, Z1 + 1.7], [0.12, 0.12]); } w.rail('yellowP', [[28.8, L1 - 0.5, Z1 + 1.75], [34.2, L1 - 0.5, Z1 + 1.75], [34.2, L1 - 0.5, Z1 + 0.35]], { toe: 'yellowP', step: 1.2 }); w.stair('darkSteel', [25.2, w.land(25.2, Z1 + 1.1) + 0.02, Z1 + 1.1], [28.8, L1 - 0.52, Z1 + 1.1], 0.9, { rail: 'yellowP', tread: 'perf' });
  w.valve([31.4, L1 + 0.31, Z0 + 0.55], [1, 0, 0], 0.3, { motor: true, key: 'greyP' }); w.valve([32.6, L1 + 0.15, Z0 + 2.8], [1, 0, 0], 0.14, { key: 'redP' }); w.valve([30.4, L1 + 0.18, Z0 + 1.9], [1, 0, 0], 0.17, {});
  w.sign('cond', 1.1, [22.4, L1 - 0.16, Z1 + 0.62], 0); w.sign('steam', 1.1, [18.8, L1 - 0.16, Z1 + 0.62], 0); w.sign('brine', 1.1, [15.2, L1 - 0.16, Z1 + 0.62], 0);
  return { g: w.done(), vents: [{ x: -13.4, y: Y + 0.8, z: 25.4, size: 0.4, rise: 8, life: 7, rate: 0.45, alpha: 0.28 }, { x: 32.6, y: L1 + 0.9, z: Z0 + 2.8, size: 0.35, rise: 7, life: 7, rate: 0.4, alpha: 0.28 }] };
}

/* ---------------------------------------------------- the shelter garden */

function glasshouse(w, x0, x1, z0, z1, y, seed) {
  const E = 2.35, R = 3.75, zc = (z0 + z1) / 2, half = (z1 - z0) / 2, q = rng(seed), n = Math.round((x1 - x0) / 0.95);
  w.at(0, y, 0, 0, () => {
    w.span('concrete', x0 - 0.15, x1 + 0.15, -0.8, 0.06, z0 - 0.15, z1 + 0.15, { c: 0.03 });
    for (const z of [z0, z1 - 0.2]) { w.span('brick', x0, x1, 0.06, 0.62, z, z + 0.2, {}); w.span('concrete', x0 - 0.04, x1 + 0.04, 0.62, 0.69, z - 0.04, z + 0.24, { c: 0.01, solid: false }); } w.span('brick', x0, x0 + 0.2, 0.06, 0.62, z0 + 0.2, z1 - 0.2, {}); w.span('brick', x1 - 0.2, x1, 0.06, 0.62, z0 + 0.2, zc - 0.6, {}); w.span('brick', x1 - 0.2, x1, 0.06, 0.62, zc + 0.6, z1 - 0.2, {});
    // Frame: posts, rafters, purlins, ridge and gutter.
    for (let i = 0; i <= n; i++) { const x = mix(x0 + 0.05, x1 - 0.05, i / n), big = i % 3 === 0, s = big ? [0.07, 0.1] : [0.035, 0.06]; for (const [z, d] of [[z0 + 0.1, 1], [z1 - 0.1, -1]]) { w.beam('whiteP', [x, 0.66, z], [x, E, z], s, { solid: big }); w.beam('whiteP', [x, E, z], [x, R, zc - d * 0.02], s, { solid: false }); } if (big) { w.bar('whiteP', [x, E + 0.35, zc - half * 0.7], [x, E + 0.35, zc + half * 0.7], 0.018, 5); w.bar('whiteP', [x, E + 0.35, zc], [x, R, zc], 0.018, 5); } }
    for (const z of [z0 + 0.1, z1 - 0.1]) { w.beam('whiteP', [x0, E, z], [x1, E, z], [0.1, 0.1], {}); w.beam('whiteP', [x0, 1.5, z], [x1, 1.5, z], [0.04, 0.04], { solid: false }); w.beam('galv', [x0 - 0.1, E + 0.03, z + Math.sign(z - zc) * 0.12], [x1 + 0.1, E + 0.03, z + Math.sign(z - zc) * 0.12], [0.12, 0.1], { solid: false }); } w.beam('whiteP', [x0, R + 0.02, zc], [x1, R + 0.02, zc], [0.09, 0.14], {}); for (const s of [-1, 1]) w.beam('whiteP', [x0, mix(E, R, 0.5), zc + s * half * 0.5], [x1, mix(E, R, 0.5), zc + s * half * 0.5], [0.04, 0.05], { solid: false });
    // Glass: four sides and two slopes, some panes propped open along the ridge.
    for (const [z, zz] of [[z0 + 0.1, 0], [z1 - 0.1, 0]]) { w.skin('pane', 1, 1, (u, v) => [mix(x0, x1, u), mix(0.69, E, v), z], {}); w.skin('pane', 1, 1, (u, v) => [mix(x0, x1, u), mix(E, R, v), mix(z, zc, v)], {}); }
    for (const x of [x0 + 0.04, x1 - 0.04]) { const s = x < x0 + 1; w.skin('pane', 1, 2, (u, v) => { const yy = v < 0.5 ? mix(0.69, E, v * 2) : mix(E, R, v * 2 - 1), h = v < 0.5 ? half - 0.1 : mix(half - 0.1, 0.01, v * 2 - 1); return [x, yy, zc + mix(-h, h, u)]; }, {}); for (const k of [-0.6, -0.2, 0.2, 0.6]) w.beam('whiteP', [x, 0.66, zc + k * half * (s ? 1 : 1.25)], [x, mix(R, E, Math.min(1, Math.abs(k) * (s ? 1 : 1.25))), zc + k * half * (s ? 1 : 1.25)], [0.05, 0.05], { solid: false }); w.beam('whiteP', [x, E, zc - half + 0.1], [x, E, zc + half - 0.1], [0.06, 0.08], { solid: false }); }
    for (let i = 1; i < n; i += 4) w.within([mix(x0, x1, (i + 0.5) / n), R - 0.02, zc + 0.05], () => { w.box('whiteP', [1.6, 0.04, 0.05], [0, 0, 0.75], { solid: false }); w.skin('pane', 1, 1, (u, v) => [mix(-0.8, 0.8, u), 0, mix(0, 0.75, v)], {}); for (const s of [-0.8, 0.8]) w.box('whiteP', [0.04, 0.04, 0.78], [s, 0, 0.38], { solid: false }); w.bar('galv', [0, 0, 0.7], [0, -0.7, 0.6], 0.012, 4); }, [0.12, 0, 0]);
    w.box('greenP', [0.06, 2.0, 1.1], [x1 + 0.01, 1.08, zc], { solid: false });
    // Warm pipes along the walls, beds, vines up their strings, fruit.
    for (const z of [z0 + 0.34, z1 - 0.34]) for (const h of [0.28, 0.46]) w.bar('copper', [x0 + 0.3, h, z], [x1 - 0.3, h, z], 0.035, 7);
    for (const z of [zc - half * 0.5, zc + half * 0.5]) {
      w.span('timber', x0 + 0.8, x1 - 1.2, 0.06, 0.5, z - 0.45, z + 0.45, { c: 0.01 }); w.span('mud', x0 + 0.86, x1 - 1.26, 0.5, 0.52, z - 0.39, z + 0.39, { solid: false }); w.bar('galv', [x0 + 0.4, 2.5, z], [x1 - 0.4, 2.5, z], 0.012, 4);
      for (let x = x0 + 1.15; x < x1 - 1.3; x += kit.lite ? 0.8 : 0.5) { const h = 1.45 + q() * 0.5; w.vine([x, 0.5, z], h, q); w.bar('timber', [x, 0.5 + h, z], [x, 2.5, z], 0.004, 3); }
    }
    for (let i = 0; i < 3; i++) { const x = mix(x0, x1, (i + 0.5) / 3); w.bar('cable', [x, R, zc], [x, 2.75, zc], 0.006, 3); w.lamp(x, 2.6, zc, { intensity: i === 1 ? 5 : 0, distance: 10, s: 1.2 }); }
  });
}
function garden(W) {
  const w = new EmberWorks(W, 'works-garden', { cell: 40 });
  glasshouse(w, -17.2, -2.4, 0.9, 8.2, 12.0, 5); glasshouse(w, 38.4, 56.4, 0.6, 7.9, 11.85, 6);
  // The lane between: tanks of warm water, a barrow's worth of pots, the feed off the terrace's main.
  w.at(0, 11.85, 0, 0, () => {
    for (const x of [27.6, 30.6]) { w.cyl('timber', 1.15, 1.15, 1.9, 26, [x, 0.95, 5.4], {}); for (const h of [0.3, 0.95, 1.6]) w.cyl('darkSteel', 1.17, 1.17, 0.06, 26, [x, h, 5.4], { open: true, solid: false }); w.cyl('water', 1.08, 1.08, 0.02, 22, [x, 1.86, 5.4], { solid: false }); w.lathe('timber', [[1.15, 1.9], [1.15, 1.94], [1.05, 1.94], [1.05, 1.8]], 26, [x, 0, 5.4], { solid: false }); }
    w.pipe('copper', [[27.6, 0.4, 4.3], [27.6, 0.4, 2.2], [38.5, 0.4, 2.2]], 0.07, { bend: 0.2 }); w.pipe('copper', [[30.6, 0.4, 4.3], [30.6, 0.4, 2.6], [38.5, 0.4, 2.6]], 0.07, { bend: 0.2 }); w.pipe('lagging', [[24.4, -0.4, 7.4], [24.4, 1.0, 7.4], [26.5, 1.0, 5.6]], 0.14, { bend: 0.3 });
    w.at(34.4, 0, 6.2, 0, () => { w.span('timber', -1.4, 1.4, 0.82, 0.88, -0.45, 0.45, {}); for (const x of [-1.25, 1.25]) for (const z of [-0.35, 0.35]) w.beam('timber', [x, -0.1, z], [x, 0.82, z], [0.08, 0.08], {}); for (let i = 0; i < 9; i++) w.lathe('terracotta', [[0.06, 0], [0.09, 0.15], [0.105, 0.15], [0.105, 0.19], [0.08, 0.19], [0.07, 0.1]], 12, [-1.1 + (i % 5) * 0.5, 0.88, i < 5 ? -0.2 : 0.2], { solid: false }); });
    w.sign('glass', 2.2, [34.4, 1.9, 7.5], 0, { post: 1.9 });
  });
  return w.done();
}

/* ------------------------------------------------ core yard and travelling crane */

function coreYard(W) {
  const w = new EmberWorks(W, 'works-coreyard', { cell: 40 }), Y = 5.9, Z0 = -22.4, Z1 = -15.6, HT = 7.2;
  w.at(0, Y, 0, 0, () => {
    // Runway: rails on sleepers and plinths, stops at the ends.
    for (const z of [Z0, Z1]) { w.span('concrete', -20.6, 14.6, -1.2, 0.14, z - 0.42, z + 0.42, { c: 0.03 }); w.joist('darkSteel', [-20.4, 0.24, z], [14.4, 0.24, z], 0.18, 0.13, 0.03); for (const x of [-20.2, 14.2]) w.box('redP', [0.3, 0.5, 0.4], [x, 0.4, z], { c: 0.03, solid: false }); w.fine(() => { for (let x = -20; x < 14.4; x += 0.8) w.box('steel', [0.16, 0.04, 0.34], [x, 0.155, z], { solid: false }); }); }
    // Racks of pipe and casing.
    const rack = (x0, x1, z, r, n, rows, key) => { for (const x of [x0 + 0.7, x1 - 0.7]) { w.beam('blueP', [x, 0.35, z - n * r - 0.2], [x, 0.35, z + n * r + 0.2], [0.18, 0.2]); for (const s of [-1, 1]) w.beam('blueP', [x, -0.2, z + s * (n * r + 0.14)], [x, 0.5 + rows * r * 1.8, z + s * (n * r + 0.14)], [0.12, 0.12]); } for (let k = 0; k < rows; k++) for (let i = 0; i < n - k; i++) { const j = (w.rnd() - 0.5) * 0.3, y = 0.46 + r + k * r * 1.74, zz = z + (i - (n - k - 1) / 2) * r * 2.02; w.rod(key, [x0 + j, y, zz], [x1 + j, y, zz], r, r > 0.12 ? 16 : 8, { solid: i === 0 }); if (r > 0.12) for (const e of [x0 + j - 0.004, x1 + j + 0.004]) w.cyl('blackP', r * 0.88, r * 0.88, 0.006, 14, [e, y, zz], { rot: [0, 0, Math.PI / 2], solid: false }); } };
    rack(-19.4, -10.6, -20.6, 0.21, 5, 2, 'rusted'); rack(-19.0, -10.8, -17.4, 0.065, 11, 4, 'pipeSteel'); rack(-8.6, -1.6, -20.9, 0.32, 3, 2, 'greyP');
    // Core trays: the rock brought up, lying in order in its timber boxes under a lean-to.
    w.at(3.2, 0, -20.4, 0, () => { for (const z of [-0.45, 0.45]) w.span('timber', -2.4, 2.4, -0.2, 0.3, z - 0.07, z + 0.07, {}); for (let s = 0; s < 3; s++) for (let k = 0; k < 6; k++) { const x = -1.6 + s * 1.6, y = 0.3 + k * 0.2; w.span('timber', x - 0.72, x + 0.72, y, y + 0.03, -0.62, 0.62, { solid: k % 3 === 0 }); for (const z of [-0.62, 0.6]) w.span('timber', x - 0.72, x + 0.72, y, y + 0.13, z, z + 0.02, { solid: false }); for (const e of [-0.72, 0.7]) w.span('timber', x + e, x + e + 0.02, y, y + 0.13, -0.6, 0.6, { solid: false }); if (k === 5 || !kit.lite) for (let i = 0; i < 7; i++) { let a = -0.68; while (a < 0.6) { const L = 0.15 + w.rnd() * 0.45, b = Math.min(0.68, a + L); w.rod(['basalt', 'sinter', 'terracotta', 'basalt', 'concrete'][Math.floor(w.rnd() * 5)], [x + a, y + 0.085, -0.51 + i * 0.17], [x + b, y + 0.085, -0.51 + i * 0.17], 0.052, 7, { solid: false }); a = b + 0.012; if (k < 5) a += 0.4; } } } for (const x of [-2.6, 2.6]) for (const z of [-0.9, 1.1]) w.beam('blueP', [x, -0.2, z], [x, z > 0 ? 2.9 : 2.4, z], [0.1, 0.1]); w.box('roofSheet', [6, 0.06, 2.9], [0, 2.72, 0.1], { rot: [-0.24, 0, 0] }); w.sign('core', 1.6, [0, 2.5, 1.2], 0); });
    // Reels of cable, a rack of bits, spare valves on pallets, a store.
    for (const [x, z, R, ry] of [[8.4, -20.8, 0.85, 0.3], [10.6, -21, 0.7, 0.1], [9.6, -18.9, 0.62, 1.2]]) w.at(x, R + 0.02, z, ry, () => { for (const s of [-1, 1]) { w.cyl('timber', R, R, 0.07, 26, [0, 0, s * 0.42], { rot: [Math.PI / 2, 0, 0], solid: s > 0 }); w.cyl('darkSteel', R * 0.16, R * 0.16, 0.09, 14, [0, 0, s * 0.42], { rot: [Math.PI / 2, 0, 0], solid: false }); } w.cyl('cable', R * 0.72, R * 0.72, 0.76, 24, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], solid: false }); w.fine(() => { for (let k = 0; k < 9; k++) w.along([0, 0, -0.34 + k * 0.085], [0, 0, 1], () => w.ring('cable', 0, 0, 0, R * 0.73, 0.03, { n: 26, seg: 5 })); }); });
    w.at(12.6, 0, -17.4, 0, () => { w.span('timber', -0.8, 0.8, 0, 0.14, -0.6, 0.6, {}); for (const [x, z] of [[-0.45, 0], [0.4, -0.15]]) w.valve([x, 0.62, z], [0, 0, 1], 0.2, { key: 'redP' }); });
    for (let i = 0; i < 5; i++) w.at(-6.6 + i * 0.72, 0, -17.2, 0, () => { w.span('timber', -0.3, 0.3, 0, 0.2, -0.3, 0.3, { solid: i % 2 === 0 }); w.bit([0, 0.2, 0], 0.17); });
    // The crane's own steel is a mover (below); here its cable reel post and the bay's lamp standards.
    for (const x of [-15, 0, 12]) { w.beam('greyP', [x, -0.4, -23.3], [x, 6.2, -23.3], [0.12, 0.12]); w.bar('greyP', [x, 6.1, -23.3], [x, 6.4, -22.3], 0.035, 5); w.lamp(x, 6.24, -22.25, { intensity: 0, s: 1.6 }); }
    w.rail('yellowP', [[-20.4, 0, -23.4], [-14.2, 0, -23.5]], {});
  });
  const c = new EmberWorks(W, 'works-crane', { cell: 1e4, sink: false }), zc = (Z0 + Z1) / 2, hz = (Z1 - Z0) / 2;
  for (const s of [-1, 1]) { const z = s * hz; c.box('gearYellow', [3.6, 0.42, 0.34], [0, 0.72, z], { c: 0.04 }); for (const x of [-1.35, 1.35]) c.cyl('gearSteel', 0.24, 0.24, 0.12, 20, [x, 0.57, z], { rot: [Math.PI / 2, 0, 0], bevel: 0.02 }); for (const q of [-1, 1]) c.beam('gearYellow', [q * 1.4, 0.9, z], [q * 0.42, HT - 0.4, z], [0.24, 0.24]); c.beam('gearYellow', [-1.0, 2.9, z], [1.0, 2.9, z], [0.14, 0.14]); c.box('gearRed', [0.5, 0.4, 0.4], [1.75, 0.8, z], { c: 0.03 }); }
  for (const q of [-1, 1]) { c.beam('gearYellow', [q * 0.45, HT, -hz - 1.3], [q * 0.45, HT, hz + 1.3], [0.28, 0.66]); c.beam('gearSteel', [q * 0.45, HT + 0.36, -hz - 1.2], [q * 0.45, HT + 0.36, hz + 1.2], [0.06, 0.07]); } for (const s of [-1, 1]) c.beam('gearYellow', [-0.5, HT, s * (hz + 1.2)], [0.5, HT, s * (hz + 1.2)], [0.2, 0.4]);
  c.box('gearDark', [1.3, 0.3, 1.5], [0, HT + 0.56, 0.8], { c: 0.04 }); c.cyl('gearSteel', 0.24, 0.24, 1.0, 18, [0, HT + 0.9, 0.8], { rot: [0, 0, Math.PI / 2] }); c.box('gearRed', [0.4, 0.4, 0.5], [0.3, HT + 0.9, 1.4], { c: 0.04 });
  c.box('gearWhite', [1.0, 1.5, 1.1], [-0.95, HT - 1.5, -hz + 0.9], { c: 0.05 }); c.box('gearDark', [0.03, 0.7, 0.9], [-1.46, HT - 1.3, -hz + 0.9], {}); c.box('gearDark', [0.86, 0.7, 0.03], [-0.95, HT - 1.3, -hz + 1.46], {});
  for (const x of [-0.12, 0.12]) c.bar('gearDark', [x, HT + 0.5, 0.8], [x, 3.1, 0.8], 0.014, 4); c.box('gearYellow', [0.42, 0.5, 0.24], [0, 2.95, 0.8], { c: 0.05 }); c.tube('gearSteel', [[0, 2.7, 0.8], [0, 2.45, 0.8], [0.14, 2.3, 0.8], [0.02, 2.14, 0.8], [-0.14, 2.26, 0.8]], 0.045, 7, 18);
  c.sign('load', 2.2, [0.61, HT, 0], Math.PI / 2, { back: null }); c.sign('load', 2.2, [-0.61, HT, 0], -Math.PI / 2, { back: null });
  const crane = c.mover(); crane.position.set(0, Y, zc);
  const place = t => { const u = (t % 170) / 170, s = x => x * x * (3 - 2 * x); crane.position.x = u < 0.32 ? mix(-14, 9, s(u / 0.32)) : u < 0.5 ? 9 : u < 0.82 ? mix(9, -14, s((u - 0.5) / 0.32)) : -14; };
  place(20);
  return { groups: [w.done(), crane], update: place };
}

/* ---------------------------------------------------------- the switchyard */

function switchyard(W) {
  const w = new EmberWorks(W, 'works-switchyard', { cell: 40 }), Y = 5.9;
  w.at(0, Y, 0, 0, () => {
    // Two portals of lattice, the busbars strung between, their droppers.
    const PX = [-60.5, -52.4, -33.2], ZA = -24.2, ZB = -17.2, HT = 7.4;
    for (const x of PX) { for (const z of [ZA, ZB]) { w.lattice('galv', [x, w.land(x, z) - 0.2, z], [x, HT, z], 0.62, 0.42, { chord: 0.055, brace: 0.016 }); w.span('concrete', x - 0.5, x + 0.5, w.land(x, z) - 0.9, w.land(x, z) + 0.2, z - 0.5, z + 0.5, { c: 0.03 }); } w.lattice('galv', [x, HT - 0.2, ZA - 0.6], [x, HT - 0.2, ZB + 0.6], 0.5, 0.5, { chord: 0.05, brace: 0.014 }); }
    const bus = [-23, -20.7, -18.4];
    for (let i = 0; i < 2; i++) for (const z of bus) { const a = [PX[i] + 0.3, HT - 0.3, z], b = [PX[i + 1] - 0.3, HT - 0.3, z]; w.sheds(a, [a[0] + 1.0, HT - 0.48, z], 0.12, { pitch: 0.13 }); w.sheds(b, [b[0] - 1.0, HT - 0.48, z], 0.12, { pitch: 0.13 }); w.cable('steel', [a[0] + 1.0, HT - 0.48, z], [b[0] - 1.0, HT - 0.48, z], i ? 0.5 : 0.25, 0.022, 12, 5); }
    // Breakers, disconnectors and current transformers in their rows of three.
    for (const [x, kind] of [[-58, 'cb'], [-55.4, 'ds'], [-52.8, 'ct'], [-37.8, 'ct'], [-35.4, 'ds']]) for (const z of bus) {
      const g = w.land(x, z); w.span('concrete', x - 0.32, x + 0.32, g - 0.7, g + 0.14, z - 0.32, z + 0.32, { c: 0.02 }); w.beam('galv', [x, g + 0.1, z], [x, 1.9, z], [0.16, 0.16]);
      if (kind === 'cb') { w.box('greyP', [0.6, 0.7, 0.44], [x, 1.25, z], { c: 0.03 }); w.sheds([x, 1.9, z], [x, 3.0, z], 0.15); w.cyl('greyP', 0.13, 0.13, 0.12, 12, [x, 3.06, z], { solid: false }); w.sheds([x, 3.1, z], [x, 4.3, z], 0.17); w.cyl('steel', 0.1, 0.1, 0.12, 12, [x, 4.36, z], { solid: false }); w.bar('steel', [x, 4.4, z], [x + 0.2, 6.62, z], 0.016, 5); }
      if (kind === 'ds') { w.beam('galv', [x - 0.95, 1.95, z], [x + 0.95, 1.95, z], [0.16, 0.12]); for (const s of [-0.8, 0.8]) { w.sheds([x + s, 2.0, z], [x + s, 3.1, z], 0.12); w.cyl('copper', 0.05, 0.05, 0.14, 8, [x + s, 3.16, z], { solid: false }); } w.bar('copper', [x - 0.8, 3.22, z], [x + 0.8, 3.22, z], 0.032, 7); w.bar('steel', [x + 0.8, 3.2, z], [x + 0.6, 6.7, z], 0.016, 5); }
      if (kind === 'ct') { w.cyl('greyP', 0.24, 0.28, 0.5, 16, [x, 2.15, z], { bevel: 0.04, solid: false }); w.sheds([x, 2.4, z], [x, 3.5, z], 0.16); w.cyl('greyP', 0.24, 0.2, 0.34, 16, [x, 3.7, z], { bevel: 0.05, solid: false }); w.bar('steel', [x, 3.86, z], [x + 0.1, 6.7, z], 0.016, 5); }
    }
    // Relay house, cable trench with its lids, fence toward the road, lightning masts.
    w.span('concrete', -33.4, -28.8, -0.8, 0.16, -26, -22.6, { c: 0.03 }); w.span('creamP', -33.1, -29.1, 0.16, 2.9, -25.7, -22.9, { c: 0.04 }); w.box('roofSheet', [4.7, 0.08, 3.5], [-31.1, 3.0, -24.3], { rot: [0.05, 0, 0] }); w.box('greenP', [0.95, 2.05, 0.05], [-30.2, 1.2, -22.88], { solid: false }); w.window(-32.1, 1.8, -22.89, 0, 0.9, 0.8, { frame: 'whiteP', hood: false }); w.box('greyP', [0.9, 0.6, 0.4], [-28.95, 2.0, -24.4], { c: 0.03, solid: false }); w.sign('sub', 1.7, [-31.1, 2.62, -22.86], 0);
    for (let x = -61.6; x < -48; x += 0.62) w.box('concrete', [0.56, 0.09, 0.9], [x, w.land(x, -16.2) + 0.03, -16.2], { rot: [0, 0, (w.rnd() - 0.5) * 0.02], solid: false });
    for (const [a, b] of [[-62.6, -48.4], [-39.8, -27.8]]) { const n = Math.round((b - a) / 2.4), z = -15.1; for (let i = 0; i <= n; i++) { const x = mix(a, b, i / n), g = w.land(x, z); w.bar('galv', [x, g - 0.3, z], [x, g + 2.2, z], 0.035, 7, { solid: true }); w.bar('galv', [x, g + 2.18, z], [x, g + 2.45, z + 0.24], 0.02, 5); } const g = w.land((a + b) / 2, z); for (const y of [0.15, 1.15, 2.14]) w.bar('galv', [a, g + y, z], [b, g + y, z], 0.018, 5); w.skin('mesh', 1, 1, (u, v) => [mix(a, b, u), g + mix(0.12, 2.12, v), z], {}); for (let k = 0; k < 3; k++) w.bar('cable', [a, g + 2.26 + k * 0.08, z + 0.07 + k * 0.08], [b, g + 2.26 + k * 0.08, z + 0.07 + k * 0.08], 0.007, 4); w.sign('hv', 1.2, [(a + b) / 2, g + 1.5, z + 0.04], 0); }
    for (const [x, z] of [[-62, -20.8], [-47.6, -25.2]]) { const g = w.land(x, z); w.rod('galv', [x, g - 0.3, z], [x, 9, z], 0.11, 10, { r2: 0.07 }); w.bar('galv', [x, 9, z], [x, 14, z], 0.045, 6); w.span('concrete', x - 0.4, x + 0.4, g - 0.8, g + 0.15, z - 0.4, z + 0.4, { c: 0.03 }); }
  });
  return w.done();
}

/* ------------------------------------------------- domes, gas station */

function domes(W) {
  // THE FIRST WORKS HERE: brick domes built over the hot pools, so that the pool boils itself dry by its own steam and leaves its salts.
  const w = new EmberWorks(W, 'works-domes', { cell: 40 }), vents = [];
  for (const [x, z, R] of [[-79.4, 32.6, 4.6], [-68.2, 34.6, 4.1]]) {
    const y = W.plan.landHeight(x, z);
    w.at(x, y, z, 0, () => {
      w.lathe('brick', [[R + 0.3, -0.8], [R + 0.3, 0.7], [R + 0.05, 0.82], [R, 1.0]], 40, [0, 0, 0]);
      const N = 11, prof = Array.from({ length: N + 1 }, (_, i) => { const a = i / N * 1.36; return [Math.cos(a) * R, 1 + Math.sin(a) * R * 0.66]; }); for (let i = 0; i < N; i++) w.lathe('brick', [prof[i], [prof[i + 1][0] + 0.035, prof[i + 1][1] - 0.0], prof[i + 1]], 40, [0, 0, 0], { solid: i % 3 === 0 });
      for (const h of [0, 3, 6]) { const [r, yy] = prof[h]; w.cyl('rusted', r + 0.05, r + 0.05, 0.12, 40, [0, yy + 0.06, 0], { open: true, solid: false }); }
      const [r, yy] = prof[N]; w.cyl('rusted', r, r + 0.1, 1.3, 20, [0, yy + 0.4, 0], { bevel: 0.03 }); w.cyl('blackP', r * 0.8, r * 0.8, 0.03, 20, [0, yy + 1.06, 0], { solid: false });
      // The arched mouths, and the channel that lets the strong water out.
      for (const a of [0.2, 2.2, 4.3]) w.at(Math.sin(a) * (R + 0.02), 0, Math.cos(a) * (R + 0.02), a, () => { w.slab('brick', [[-0.95, 0], [0.95, 0], [0.95, 1.2], ...Array.from({ length: 9 }, (_, i) => [Math.cos(i / 8 * Math.PI) * 0.95, 1.2 + Math.sin(i / 8 * Math.PI) * 0.6]), [-0.95, 1.2]], 0.9, [0, 0, 0.1]); w.slab('blackP', [[-0.55, 0.1], [0.55, 0.1], [0.55, 1.1], ...Array.from({ length: 7 }, (_, i) => [Math.cos(i / 6 * Math.PI) * 0.55, 1.1 + Math.sin(i / 6 * Math.PI) * 0.4]), [-0.55, 1.1]], 0.04, [0, 0, 0.56]); });
      for (const s of [-1, 1]) w.span('concrete', s * 0.42 - 0.08, s * 0.42 + 0.08, -0.4, 0.16, R + 0.5, R + 4.4, {}); w.span('water', -0.34, 0.34, 0.02, 0.05, R + 0.5, R + 4.4, { solid: false });
    });
    vents.push({ x, y: y + 1 + R * 0.66 + 1.0, z, size: 1.4, rise: 26, life: 15, rate: 0.9, alpha: 0.36 });
  }
  // Settling pans, fed by the channels: brick curbs, a skin of white salt.
  w.at(0, 17.95, 0, 0, () => { for (const [x, k] of [[-79.4, 'water'], [-74.6, 'sinter'], [-69.8, 'water']]) { for (const [a, b, c, d] of [[-2.1, 2.1, -1, -0.8], [-2.1, 2.1, 0.8, 1], [-2.1, -1.9, -0.8, 0.8], [1.9, 2.1, -0.8, 0.8]]) w.span('brick', x + a, x + b, -0.4, 0.34, 42.2 + c, 42.2 + d, {}); w.span(k, x - 1.9, x + 1.9, 0.16, 0.2, 41.4, 43.0, { solid: false }); } });
  return { g: w.done(), vents };
}

function gasStation(W) {
  // The rim's instruments: what the air holds, how the ground leans, where the wind is from.
  const w = new EmberWorks(W, 'works-gasstation', { cell: 40 }), Y = 23.85, movers = [];
  w.at(0, Y, 0, 0, () => {
    w.span('concrete', 45.2, 58.6, -0.6, 0.07, 48.4, 55.4, { c: 0.03 });
    const P = [[45.4, 48.6], [58.4, 48.6], [58.4, 55.2], [45.4, 55.2]].map(([x, z]) => [x, 0.07, z]); w.rail('yellowP', P, { close: true, step: 1.9 });
    // Wind mast: ten metres, guyed, three arms.
    w.lattice('galv', [48, 0.07, 51.4], [48, 10.4, 51.4], 0.34, 0.26, { sides: 3, chord: 0.03, brace: 0.01 }); w.bar('galv', [48, 10.4, 51.4], [48, 11.6, 51.4], 0.02, 5); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.3; w.stay('cable', [48 + Math.sin(a) * 3, 0.1, 51.4 + Math.cos(a) * 2.4], [48, 9, 51.4], 0.008); }
    for (const [h, a] of [[4, 1.2], [7, 2.4]]) { w.bar('galv', [48, h, 51.4], [48 + Math.sin(a) * 1.1, h, 51.4 + Math.cos(a) * 1.1], 0.016, 5); w.cyl('whiteP', 0.09, 0.09, 0.22, 10, [48 + Math.sin(a) * 1.1, h + 0.08, 51.4 + Math.cos(a) * 1.1], { solid: false }); }
    const cup = new EmberWorks(W, 'works-anemometer', { cell: 1e4, sink: false }); cup.cyl('gearDark', 0.05, 0.05, 0.12, 10, [0, 0, 0]); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; cup.bar('gearDark', [0, 0, 0], [Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34], 0.01, 4); cup.within([Math.cos(a) * 0.34, 0, Math.sin(a) * 0.34], () => cup.lathe('gearWhite', [[0, -0.09], [0.06, -0.06], [0.09, 0], [0.075, 0], [0.05, -0.05], [0, -0.07]], 12, [0, 0, 0]), [Math.PI / 2, -a, 0]); } const cm = cup.mover(); cm.position.set(48, Y + 11.66, 51.4); movers.push(cm);
    // Louvred screen for the thermometers.
    w.at(51.4, 0, 53.4, 0, () => { for (const x of [-0.35, 0.35]) for (const z of [-0.3, 0.3]) w.beam('whiteP', [x, 0, z], [x, 2.05, z], [0.06, 0.06]); for (let k = 0; k < 8; k++) for (const [sx, sz, L, r] of [[0, 0.36, 0.76, 0], [0, -0.36, 0.76, 0], [0.4, 0, 0.7, 1], [-0.4, 0, 0.7, 1]]) w.box('whiteP', [r ? 0.012 : L, 0.012, r ? L : 0.1], [sx, 1.22 + k * 0.095, sz], { rot: r ? [0, 0, sx * 1.6] : [sz * -1.8, 0, 0], solid: false }); w.box('whiteP', [1.0, 0.05, 0.92], [0, 2.1, 0], { rot: [0.06, 0, 0] }); w.box('whiteP', [0.86, 0.04, 0.78], [0, 1.14, 0], { solid: false }); });
    // Sun panels on a tilted frame, batteries, the logger's cabinet with its telescope on the plume.
    w.at(55.4, 0, 53.2, Math.PI, () => { for (const x of [-1.2, 1.2]) { w.beam('galv', [x, 0, 0.5], [x, 0.7, 0.5], [0.06, 0.06]); w.beam('galv', [x, 0, -0.6], [x, 1.7, -0.6], [0.06, 0.06]); } w.within([0, 1.2, -0.05], () => { for (let i = 0; i < 3; i++) { w.box('glassDark', [0.92, 0.03, 1.5], [-0.98 + i * 0.98, 0.02, 0], {}); w.box('galv', [0.98, 0.04, 1.56], [-0.98 + i * 0.98, -0.01, 0], { solid: false }); w.fine(() => { for (let k = 1; k < 9; k++) w.box('galv', [0.92, 0.004, 0.008], [-0.98 + i * 0.98, 0.038, -0.75 + k * 0.167], { solid: false }); for (let k = 1; k < 5; k++) w.box('galv', [0.008, 0.004, 1.5], [-1.44 + i * 0.98 + k * 0.184, 0.038, 0], { solid: false }); }); } }, [0.74, 0, 0]); });
    w.box('greyP', [1.1, 1.5, 0.6], [57.4, 0.85, 49.9], { c: 0.03 }); for (let k = 0; k < 7; k++) w.box('blackP', [0.7, 0.02, 0.02], [57.4, 1.0 + k * 0.05, 50.21], { solid: false });
    w.at(54.2, 0, 49.8, 0.4, () => { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; w.bar('timber', [Math.sin(a) * 0.55, 0.05, Math.cos(a) * 0.55], [0, 1.25, 0], 0.024, 6, { solid: true }); } w.cyl('blackP', 0.1, 0.1, 0.12, 12, [0, 1.3, 0], { solid: false }); w.within([0, 1.48, 0], () => { w.cyl('whiteP', 0.12, 0.12, 0.8, 18, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], bevel: 0.02 }); w.cyl('blackP', 0.13, 0.13, 0.1, 18, [0, 0, -0.42], { rot: [Math.PI / 2, 0, 0], solid: false }); w.cyl('glassDark', 0.1, 0.1, 0.01, 18, [0, 0, -0.475], { rot: [Math.PI / 2, 0, 0], solid: false }); w.box('blueP', [0.16, 0.16, 0.24], [0, -0.02, 0.5], { c: 0.02, solid: false }); }, [0.16, 0, 0]); });
    // Tilt pits: capped rings of concrete, cables between; sampling flasks in their crate.
    for (const [x, z] of [[46.6, 54], [50, 49.8], [52.8, 51.6]]) { w.cyl('concrete', 0.45, 0.5, 0.36, 20, [x, 0.22, z], { bevel: 0.03 }); w.cyl('chequer', 0.38, 0.38, 0.03, 20, [x, 0.415, z], { solid: false }); w.box('darkSteel', [0.2, 0.03, 0.05], [x, 0.44, z], { solid: false }); w.tube('cable', [[x, 0.1, z], [mix(x, 57, 0.4), 0.09, z + 0.3], [mix(x, 57, 0.8), 0.09, 50.6], [57.2, 0.1, 50.2]], 0.014, 5, 18); }
    w.sign('h2s', 1.4, [52, 1.35, 55.24], 0, { back: 'steel' });
  });
  return { groups: [w.done(), ...movers], update(t, dt) { for (const m of movers) m.rotation.y += dt * (3.4 + Math.sin(t * 0.31) * 1.2); } };
}

export function buildYards(W) {
  const x = exchangers(W), c = coreYard(W), d = domes(W), s = gasStation(W);
  return { groups: [x.g, garden(W), ...c.groups, switchyard(W), d.g, ...s.groups], vents: [...x.vents, ...d.vents], update(t, dt) { c.update(t); s.update(t, dt); } };
}
