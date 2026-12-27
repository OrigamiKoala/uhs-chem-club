/**
 * kettle/grand/power.js — where the blast is made: the blowing engine house with its great flywheel turning in the arch, the boilers beside it,
 * the works' great chimney, and the cold blast main carried north on trestles to the stoves.
 */

import { Rig, TAU, polar, mix } from './kit.js';

/** The engine house's floor plan, its shaft, and the two engines on it. */
export const ENGINE = { x0: -49, x1: -34, z0: 43, z1: 57, eaves: 12, rise: 4.4, shaft: [4.3, 50], wheel: -36.7, units: [-40.4, -44.8], crank: 0.72, rod: 2.7, rate: 1.5 };

export function buildBlowingHouse(w) {
  const E = ENGINE, A = new Rig(w, 'blowing-house'), { x0, x1, z0, z1, eaves: H, rise } = E, zc = (z0 + z1) / 2, xc = (x0 + x1) / 2, T = 0.5;
  // The floor: brick on edge inside a stone kerb.
  A.span('paver', x0, x1, -0.05, 0.12, z0, z1, { solid: false });
  /* THE WALLS. East: the gable with the great arch the flywheel turns in. */
  const gable = [[z1, H], [zc, H + rise * (z1 - zc) / (z1 - zc)], [z0, H]];
  const east = [{ x: 0, w: 8.6, y0: 0.0, y1: 9.4, rise: 3.9 }, { x: -5.7, w: 1.3, y0: 0, y1: 3.3 }, { x: 5.7, w: 1.3, y0: 0, y1: 3.3 }];
  const round = { x: 0, w: 2.3, y0: 11.6, y1: 13.9, rise: 1.15 };
  A.at(x1 - T / 2, 0, zc, Math.PI / 2, () => {
    A.wall('brick', -7, 7, 0, H, 0, T, [...east, round], { top: [[7, H], [0, H + rise], [-7, H]] });
    A.glaze(round, 0, { nx: 4, step: 0.5 });
    for (const s of [-1, 1]) {
      // The gable's coping, stepped out over the sheets.
      A.beam('wallConcrete', [s * 7.35, H - 0.05, 0.04], [0, H + rise + 0.2, 0.04], [T + 0.34, 0.2], {});
      A.beam('brick', [s * 7.2, H - 0.2, T / 2 + 0.05], [0, H + rise - 0.02, T / 2 + 0.05], [0.12, 0.34], { solid: false });
      A.span('brick', s * 7 - 0.55 + (s < 0 ? 0.1 : -0.1), s * 7 + 0.55 + (s < 0 ? 0.1 : -0.1), 0, H + 0.1, T / 2 - 0.1, T / 2 + 0.16, { solid: false });
      A.span('brick', s * 4.75 - 0.24, s * 4.75 + 0.24, 0, H - 0.9, T / 2 - 0.1, T / 2 + 0.12, { solid: false });
    }
    A.corbel('brick', -6.5, 6.5, T / 2, [[H - 0.9, 0.1, 0.06], [H - 0.8, 0.1, 0.12], [H - 0.7, 0.16, 0.18]]);
    A.box('wallConcrete', [0.9, 0.9, 0.7], [0, H + rise + 0.5, 0.04], { c: 0.05 });
    A.lathe('wallConcrete', [[0.36, 0], [0.4, 0.1], [0.18, 0.24], [0.34, 0.5], [0.34, 0.66], [0.12, 0.95], [0.001, 1.0]], 16, [0, H + rise + 0.95, 0.04]);
    A.span('wallConcrete', -7.1, 7.1, 0, 0.7, T / 2 - 0.05, T / 2 + 0.05, { solid: false, tier: 1 });
  });
  // West and north: blind arches; south: three tall ones, open.
  A.at(x0 + T / 2, 0, zc, -Math.PI / 2, () => {
    const h = [-4.2, 0, 4.2].map(x => ({ x, w: 2.2, y0: 2.2, y1: 8.4 }));
    A.wall('brick', -7, 7, 0, H, 0, T, h, { top: [[7, H], [0, H + rise], [-7, H]] });
    for (const q of h) A.glaze(q, 0, { nx: 3, step: 0.6 });
    for (const s of [-1, 1]) A.beam('wallConcrete', [s * 7.35, H - 0.05, 0.04], [0, H + rise + 0.2, 0.04], [T + 0.34, 0.2], {});
  });
  for (const s of [-1, 1]) A.at(xc, 0, s > 0 ? z1 - T / 2 : z0 + T / 2, s > 0 ? 0 : Math.PI, () => {
    const h = [-4.9, 0, 4.9].map(x => (s > 0 ? { x, w: 3.2, y0: 0, y1: 7.6 } : { x, w: 2.4, y0: 2.4, y1: 8.4 }));
    A.wall('brick', -7.5 + T, 7.5 - T, 0, H, 0, T, h);
    if (s < 0) for (const q of h) A.glaze(q, 0, { nx: 3, step: 0.6 });
    for (const x of [-6.7, -2.45, 2.45, 6.7]) { A.span('brick', x - 0.32, x + 0.32, 0, H - 0.9, T / 2 - 0.1, T / 2 + 0.14, { solid: false }); A.span('wallConcrete', x - 0.38, x + 0.38, 0, 0.6, T / 2 - 0.1, T / 2 + 0.2, { solid: false }); }
    A.corbel('brick', -7.4, 7.4, T / 2, [[H - 0.9, 0.1, 0.06], [H - 0.8, 0.1, 0.12], [H - 0.7, 0.5, 0.18]]);
    // Iron lattice across the heads of the open arches: the works closes them with these when it freezes.
    if (s > 0) for (const q of h) for (let i = -2; i <= 2; i++) A.bar('darkSteel', [q.x + i * 0.52, 6.0, 0], [q.x + i * 0.52, 6.0 + Math.sqrt(1.6 * 1.6 - i * i * 0.27), 0], 0.02, 5);
    if (s > 0) for (const q of h) A.beam('darkSteel', [q.x - 1.6, 6.0, 0], [q.x + 1.6, 6.0, 0], 0.08, { solid: false });
    A.drum('rusted', 0.09, 15.6, 8, [0, H - 0.12, T / 2 + 0.3], 'x', { solid: false });
    for (const x of [-7.1, 7.1]) A.pipe('rusted', [[x, H - 0.15, T / 2 + 0.3], [x, H - 0.8, T / 2 + 0.24], [x, 0.3, T / 2 + 0.24]], 0.06, { every: 3, ends: false, solid: false });
  });
  A.gable(x0 + T, x1 - T, z0, z1, H, rise, { axis: 'x', over: 0.35, frames: [-46.3, -42.6, -38.9], vent: 0.5 });
  // Crane rail and its travelling chain block, for lifting a cover.
  for (const z of [z0 + 1.0, z1 - 1.0]) { A.joist('steel', [x0 + T, 10.6, z], [x1 - T, 10.6, z], 0.4, 0.22); for (const x of [-47, -43, -39, -35.4]) A.box('wallConcrete', [0.5, 0.3, 0.6], [x, 10.25, z < zc ? z0 + 0.75 : z1 - 0.75], { c: 0.02, solid: false }); }
  for (const dx of [-0.45, 0.45]) A.joist('paintYellow', [-42.4 + dx, 10.95, z0 + 1], [-42.4 + dx, 10.95, z1 - 1], 0.44, 0.2);
  A.box('darkSteel', [1.3, 0.5, 0.9], [-42.4, 11.35, 47], { c: 0.03 }); A.drum('steel', 0.2, 1.0, 14, [-42.4, 11.7, 47], 'x', { solid: false });
  A.chain('darkSteel', [-42.4, 11.1, 47], [-42.4, 9.4, 47], 0, 0.11); A.hook('oldIron', [-42.4, 9.4, 47], 0.8);

  /* THE ENGINES: each a pair of cast A-frames over a bed, an entablature, the blowing tub on it and the steam cylinder over that. */
  const [sy, sz] = E.shaft;
  for (const x of E.units) {
    A.span('wallConcrete', x - 1.5, x + 1.5, 0, 0.55, sz - 3.1, sz + 3.1, { c: 0.05 });
    A.span('oldIron', x - 1.25, x + 1.25, 0.55, 0.85, sz - 2.8, sz + 2.8, { c: 0.03 });
    for (const dx of [-0.95, 0.95]) {
      for (const s of [-1, 1]) {
        // One leg: a tapering web with its lightening holes, a rib down each edge.
        const o = [[s * 2.5, 0.85], [s * 1.55, 0.85], [s * 0.86, 8.1], [s * 1.35, 8.1]];
        A.at(x + dx, 0, sz, -Math.PI / 2, () => {
          const hole = (t, r) => Array.from({ length: 14 }, (_, i) => [s * mix(2.02, 1.12, t) + Math.cos(i / 14 * TAU) * r, mix(0.85, 8.1, t) + Math.sin(i / 14 * TAU) * r * 1.9]);
          A.slab('oldIron', s > 0 ? o : o.slice().reverse(), 0.13, [0, 0, 0], { holes: [hole(0.14, 0.2), hole(0.3, 0.19), hole(0.47, 0.17), hole(0.74, 0.14), hole(0.88, 0.12)] });
          A.beam('oldIron', [s * 2.5, 0.85, 0], [s * 1.35, 8.1, 0], [0.09, 0.32], { c: 0.02 }); A.beam('oldIron', [s * 1.55, 0.85, 0], [s * 0.86, 8.1, 0], [0.09, 0.32], { c: 0.02 });
          A.box('oldIron', [1.25, 0.16, 0.5], [s * 2.0, 0.92, 0], { c: 0.02 });
          for (const q of [1.55, 2.5]) for (const e of [-0.18, 0.18]) A.bolt('steel', [s * q, 1.0, e], 0.045);
          // The guide the crosshead runs on.
          A.box('ingot', [0.1, 2.7, 0.2], [s * 0.72, 6.6, 0], { solid: false }); A.box('oldIron', [0.34, 0.2, 0.24], [s * 0.86, 5.3, 0], { solid: false });
        });
      }
      // The bearing: a deep beam between the legs, its plummer block split and bolted.
      A.box('oldIron', [0.3, 0.62, 3.6], [x + dx, sy - 0.6, sz], { c: 0.04 });
      A.box('oldIron', [0.42, 0.42, 1.1], [x + dx, sy - 0.1, sz], { c: 0.05 }); A.drum('oldIron', 0.38, 0.4, 20, [x + dx, sy + 0.05, sz], 'x', { bevel: 0.03 });
      A.drum('brass', 0.25, 0.46, 18, [x + dx, sy, sz], 'x', { solid: false }); for (const e of [-0.44, 0.44]) A.rod('steel', [x + dx, sy + 0.1, sz + e], [x + dx, sy + 0.42, sz + e], 0.05, 6);
      A.cyl('brass', 0.07, 0.09, 0.16, 10, [x + dx, sy + 0.5, sz], { solid: false });
    }
    A.span('oldIron', x - 1.45, x + 1.45, 8.1, 8.45, sz - 1.7, sz + 1.7, { c: 0.05 });
    for (const s of [-1, 1]) A.span('oldIron', x - 1.52, x + 1.52, 8.38, 8.5, sz + s * 1.7 - 0.08, sz + s * 1.7 + 0.08, { solid: false });
    // The blowing tub, ribbed and hooped, its valve chests round the ends.
    A.lathe('oldIron', [[0.4, 8.45], [1.5, 8.45], [1.5, 8.6], [1.3, 8.62], [1.28, 8.7], [1.28, 9.0], [1.33, 9.02], [1.33, 9.1], [1.28, 9.12], [1.28, 9.6], [1.33, 9.62], [1.33, 9.7], [1.28, 9.72], [1.28, 10.1], [1.5, 10.14], [1.5, 10.28], [0.9, 10.32], [0.2, 10.32]], 36, [x, 0, sz]);
    for (let i = 0; i < 20; i++) { const [a, b] = polar(1.4, i / 20 * TAU); A.bolt('steel', [x + a, 10.28, sz + b], 0.036); A.bolt('steel', [x + a, 8.6, sz + b], 0.036); }
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, [p, q] = polar(1.4, a); for (const y of [8.86, 9.86]) A.within([x + p, y, sz + q], () => A.box('darkSteel', [0.5, 0.26, 0.28], [0, 0, 0], { c: 0.02, solid: false }), [0, a, 0]); }
    // The steam cylinder on its distance piece, lagged in timber strips under brass bands.
    for (let i = 0; i < 6; i++) { const [a, b] = polar(0.62, i / 6 * TAU); A.rod('oldIron', [x + a, 10.3, sz + b], [x + a, 10.75, sz + b], 0.07, 10); }
    A.lathe('oldIron', [[0.1, 10.72], [0.95, 10.72], [0.95, 10.84], [0.78, 10.86]], 28, [x, 0, sz]); A.lathe('oldIron', [[0.78, 12.0], [0.95, 12.02], [0.95, 12.14], [0.7, 12.24], [0.15, 12.3], [0.001, 12.3]], 28, [x, 0, sz]);
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, [p, q] = polar(0.8, a); A.within([x + p, 11.43, sz + q], () => A.box('timber', [0.185, 1.14, 0.035], [0, 0, 0], { solid: false, tier: 0 }), [0, a, 0]); }
    for (const y of [11.05, 11.45, 11.85]) A.hoop('brass', x, y - 0.03, sz, 0.82, 0.06, 0.012, 28);
    A.box('oldIron', [0.5, 1.3, 0.42], [x, 11.42, sz - 0.98], { c: 0.04 });
    A.bar('steel', [x, 10.7, sz - 0.98], [x, 8.6, sz - 1.1], 0.03, 8, { solid: true });
  }
  // The shaft itself does not turn against the eye: its keyed boss and the flywheel do (a mover); here its outer bearing, on a pier.
  A.span('wallConcrete', -35.75, -34.95, 0, 0.5, sz - 1, sz + 1, { c: 0.04 }); A.slab('oldIron', [[-0.85, 0.5], [0.85, 0.5], [0.34, sy - 0.34], [-0.34, sy - 0.34]], 0.42, [-35.35, 0, sz], { ry: Math.PI / 2 });
  A.box('oldIron', [0.5, 0.36, 1.0], [-35.35, sy - 0.2, sz], { c: 0.04 }); A.drum('oldIron', 0.34, 0.44, 20, [-35.35, sy + 0.02, sz], 'x', { bevel: 0.03 });
  // The wheel's rail, close round it.
  A.rail('paintYellow', [[-37.5, 0.12, sz - 4.3], [-37.5, 0.12, sz + 4.3]], { toe: null }); A.rail('paintYellow', [[-35.9, 0.12, sz + 1.3], [-35.9, 0.12, sz + 4.3], [-37.5, 0.12, sz + 4.3]], { toe: null }); A.rail('paintYellow', [[-35.9, 0.12, sz - 1.3], [-35.9, 0.12, sz - 4.3], [-37.5, 0.12, sz - 4.3]], { toe: null });
  // The galleries: at the shaft and at the tubs, a stair up to each.
  for (const y of [4.3, 8.4]) {
    const g0 = y < 5 ? 2.75 : 2.0;
    A.deck(x0 + T, -38.2, sz + g0, sz + g0 + 1.3, y, { sides: 'ns' }); A.deck(x0 + T, -38.2, sz - g0 - 1.3, sz - g0, y, { sides: 'ns' }); A.deck(x0 + T, x0 + T + 1.2, sz - g0, sz + g0, y, { sides: 'e' });
    for (const x of [-48, -42.6, -38.4]) for (const s of [-1, 1]) if (y < 5) A.beam('darkSteel', [x, 0.1, sz + s * (g0 + 1.2)], [x, 4.1, sz + s * (g0 + 1.2)], 0.14, {}); else A.beam('darkSteel', [x, 4.3, sz + s * (g0 + 1.2)], [x, 8.2, sz + s * (g0 + 1.2)], 0.12, {});
  }
  A.stair('steel', [-39.2, 0.12, sz + 4.75], [-44.6, 4.3, sz + 4.75], 0.9); A.stair('steel', [-38.6, 4.3, sz - 3.85], [-44.2, 8.4, sz - 3.75], 0.75);
  // Steam in, blast out: the steam main along the south wall, the blast main under the tubs and out through the north wall.
  A.pipe('lag', [[-36, 5.6, 60], [-36.0, 5.6, 55.9], [-39.8, 11.4, 55.9], [-48, 11.4, 55.9]], 0.2, { every: 3, flange: 'oldIron' });
  for (const x of E.units) { A.pipe('lag', [[x, 11.4, 55.7], [x, 11.6, 52.5], [x, 11.6, 51.0]], 0.13, { every: 0, flange: 'oldIron' }); A.valve('oldIron', [x, 11.56, 53.6], [0, 0, 1], 0.13, { up: [0, -1, 0], h: 0.8 }); }
  for (const x of E.units) A.pipe('rusted', [[x, 9.3, sz - 1.3], [x, 9.3, sz - 3.4], [x, 6.2, sz - 4.9]], 0.42, { every: 0 });
  A.pipe('rusted', [[-39.4, 6.2, sz - 5.1], [-47.2, 6.2, sz - 5.1]], 0.62, { every: 2.4 });
  A.pipe('rusted', [[-43.5, 6.2, sz - 5.1], [-43.5, 6.2, z0 + 0.1]], 0.62, { every: 0, ends: false });
  // The driver's stand: a gauge board, the stop valve's wheel, an oil can or two, a lamp.
  A.box('timber', [0.08, 1.7, 1.5], [-37.9, 1.75, 47.0], { c: 0.02 }); A.box('darkSteel', [0.12, 0.08, 1.7], [-37.9, 2.64, 47.0], {});
  for (let i = 0; i < 4; i++) A.gauge(-37.84, 2.2 - (i > 1 ? 0.55 : 0), 46.7 + (i % 2) * 0.62, Math.PI / 2, 0.2);
  for (const z of [46.4, 47.6]) A.beam('darkSteel', [-37.95, 0.1, z], [-37.95, 1.0, z], 0.07, {});
  A.rod('oldIron', [-38.6, 0.1, 46], [-38.6, 1.0, 46], 0.07, 10); A.handwheel('paintRed', [-38.6, 1.1, 46], [0, 1, 0], 0.34);
  A.lamp(-34.3 + 0.75, 8.0, 44.0, { intensity: 24, distance: 24, s: 1.6, arm: [-34.0, 8.0, 44.0] }); A.lamp(-34.3 + 0.75, 8.0, 56.0, { s: 1.6, arm: [-34.0, 8.0, 56.0] });
  A.lamp(-42.6, 7.4, 47.6, { intensity: 30, distance: 20, s: 1.6, arm: [-42.6, 8.2, 47.4] });
  return A.done();
}

/** What turns and slides in the engine house. `advance(t)` sets it all from one crank angle, so rod, crosshead and wheel stay joined. */
export function buildEngineMotion(w) {
  const E = ENGINE, [sy, sz] = E.shaft, out = [];
  const wheel = new Rig(w, 'flywheel', { whole: true });
  wheel.within([E.wheel, 0, 0], () => {
    const R = 3.85;
    // The rim: cast in eight pieces, a joint plate and its bolts at each; the arms tapered, the boss keyed and hooped.
    wheel.lathe('mvIron', [[R - 0.42, -0.24], [R - 0.05, -0.28], [R, -0.26], [R, 0.26], [R - 0.05, 0.28], [R - 0.42, 0.24], [R - 0.42, -0.24]], 72, [0, 0, 0]);
    wheel.cyl('mvIron', 0.72, 0.72, 0.62, 28, [0, 0, 0], { bevel: 0.05 }); for (const s of [-1, 1]) wheel.lathe('mvSteel', [[0.44, 0], [0.58, 0], [0.58, 0.1], [0.44, 0.1]], 24, [0, s > 0 ? 0.31 : -0.41, 0]);
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * TAU, [p, q] = polar(1, a), [m, n] = polar(1, a + TAU / 16);
      wheel.rod('mvIron', [p * 0.6, 0, q * 0.6], [p * (R - 0.3), 0, q * (R - 0.3)], 0.21, 12, { r2: 0.15 });
      wheel.rod('mvIron', [p * (R - 0.75), 0, q * (R - 0.75)], [p * (R - 0.36), 0, q * (R - 0.36)], 0.15, 12, { r2: 0.24 });
      for (const s of [-1, 1]) wheel.within([m * (R - 0.22), s * 0.27, n * (R - 0.22)], () => { wheel.box('mvIron', [0.62, 0.05, 0.3], [0, 0, 0], {}); for (const e of [-0.22, -0.08, 0.08, 0.22]) wheel.cyl('mvSteel', 0.026, 0.026, 0.05, 6, [e, s * 0.04, 0]); }, [0, a + TAU / 16, 0]);
      const [u, v] = polar(1, a + 0.1); wheel.cyl('mvSteel', 0.05, 0.05, 0.12, 6, [u * 0.6, 0.33, v * 0.6]);
    }
  }, [0, 0, Math.PI / 2]);
  // The shaft and its cranks turn with it. Each crank: a disc web with its balance, and the pin.
  wheel.rod('mvBright', [-46.4, 0, 0], [-35.0, 0, 0], 0.22, 20);
  E.units.forEach((x, i) => wheel.within([x, 0, 0], () => {
    for (const s of [-1, 1]) wheel.within([s * 0.36, 0, 0], () => {
      const o = []; for (let k = 0; k <= 12; k++) { const a = Math.PI * k / 12; o.push([Math.cos(a) * 0.26, E.crank + Math.sin(a) * 0.26]); } for (let k = 0; k <= 16; k++) { const a = Math.PI * 0.94 + (Math.PI * 1.12) * k / 16; o.push([Math.cos(a) * 0.86, Math.sin(a) * 0.86]); }
      wheel.slab('mvIron', o, 0.24, [0, 0, 0], { ry: Math.PI / 2 });
    });
    wheel.rod('mvBright', [-0.5, E.crank, 0], [0.5, E.crank, 0], 0.13, 16);
  }, [i * Math.PI / 2, 0, 0]));
  const spin = wheel.mover(); spin.position.set(0, sy, sz); spin.name = 'engine-shaft';
  out.push(spin);
  const slides = E.units.map((x, i) => {
    const c = new Rig(w, `crosshead-${i}`, { whole: true });
    c.box('mvIron', [1.9, 0.34, 0.46], [0, 0, 0], { c: 0.05 }); c.rod('mvBright', [-0.62, 0, 0], [0.62, 0, 0], 0.14, 16);
    for (const s of [-1, 1]) for (const e of [-1, 1]) c.box('brass', [0.24, 0.5, 0.16], [s * 0.95, 0, e * 0.62], { c: 0.02 }), c.box('mvIron', [0.3, 0.3, 0.8], [s * 0.95, 0, e * 0.3], { c: 0.03 });
    c.rod('mvBright', [0, 0.1, 0], [0, 3.6, 0], 0.09, 14); c.cyl('mvIron', 0.22, 0.26, 0.34, 16, [0, 0.3, 0], { bevel: 0.03 });
    const g = c.mover(); g.position.set(x, 0, sz); out.push(g);
    const r = new Rig(w, `conrod-${i}`, { whole: true }), L = E.rod;
    // Drawn hanging from the crosshead pin: a fish-bellied rod, a strapped brass at each end.
    r.lathe('mvBright', [[0.09, -L + 0.3], [0.1, -L + 0.5], [0.15, -L * 0.5], [0.1, -0.4], [0.09, -0.24]], 14, [0, 0, 0]);
    for (const [y, s] of [[0, 0.8], [-L, 1]]) { r.box('mvIron', [0.3 * s, 0.62 * s, 0.4 * s], [0, y, 0], { c: 0.05 }); r.box('brass', [0.34 * s, 0.34 * s, 0.32 * s], [0, y, 0], { c: 0.03 }); for (const e of [-1, 1]) r.rod('mvSteel', [0, y - 0.38 * s, e * 0.15 * s], [0, y + 0.38 * s, e * 0.15 * s], 0.03, 8); }
    const h = r.mover(); h.position.set(x, 0, sz); out.push(h);
    return { slide: g, rod: h, lead: i * Math.PI / 2 };
  });
  // The governor: two balls on their arms, spun off the shaft.
  const gov = new Rig(w, 'governor', { whole: true });
  gov.rod('mvBright', [0, 0, 0], [0, 1.1, 0], 0.03, 8); gov.cyl('brass', 0.08, 0.08, 0.1, 12, [0, 0.45, 0]); gov.cyl('brass', 0.06, 0.06, 0.1, 12, [0, 1.05, 0]);
  for (const s of [-1, 1]) { gov.rod('mvSteel', [0, 1.05, 0], [s * 0.42, 0.62, 0], 0.016, 6); gov.rod('mvSteel', [s * 0.42, 0.62, 0], [0, 0.45, 0], 0.014, 6); gov.within([s * 0.42, 0.62, 0], () => gov.geo('brass', gov.ball(0.11))); }
  const gg = gov.mover(); gg.position.set(-42.6, 8.45, sz + 2.6); out.push(gg);
  const advance = t => {
    const a = t * E.rate;
    spin.rotation.x = a;
    for (const s of slides) {
      const q = a + s.lead, cy = Math.cos(q) * E.crank, cz = Math.sin(q) * E.crank, y = cy + Math.sqrt(E.rod * E.rod - cz * cz);
      s.slide.position.y = s.rod.position.y = sy + y; s.rod.rotation.x = Math.asin(cz / E.rod) * -1;
    }
    gg.rotation.y = a * 3.1;
  };
  advance(0);
  return { nodes: out, advance };
}

/** THE BOILERS: four Lancashire shells side by side in their brick setting, fired from the east, under an open roof. */
export function buildBoilers(w) {
  const A = new Rig(w, 'boiler-house'), xb = -49, xf = -38.2, zs = [61.6, 64.7, 67.8, 70.9], R = 1.3, y = 1.95;
  A.span('paver', xb, -34.2, -0.05, 0.1, 59.6, 73, { solid: false });
  A.span('brick', xb, xf + 0.1, 0, 2.3, 59.9, 72.6, {});
  for (let i = 0; i <= 4; i++) A.span('brick', xb, xf + 0.18, 2.3, 2.9, 60.05 + i * 3.1 - 0.36, 60.05 + i * 3.1 + 0.36, {});
  A.span('wallConcrete', xb - 0.05, xf + 0.25, 2.24, 2.36, 59.8, 72.7, { solid: false });
  for (const z of zs) {
    A.turn('shell', [[0.001, -0.22], [0.7, -0.18], [R - 0.1, -0.02], [R, 0.08], [R, 10.05], [R - 0.1, 10.16], [0.001, 10.24]], 34, [xb + 0.4, y, z], [1, 0, 0]);
    // Rings of plate, lapped and riveted, and the rows of rivets along the crown.
    for (let i = 0; i < 7; i++) { const x = xb + 1.1 + i * 1.55; A.turn('shell', [[R, 0], [R + 0.014, 0.005], [R + 0.014, 0.13], [R, 0.135]], 34, [x, y, z], [1, 0, 0], { solid: false }); for (let k = 0; k < 14; k++) { const a = -1.15 + k * 0.177; A.head('darkSteel', [x + 0.066, y + Math.cos(a) * (R + 0.014), z + Math.sin(a) * (R + 0.014)], [0, Math.cos(a), Math.sin(a)], 0.024); } }
    // The front: an iron plate in the brick, two furnace mouths with their doors and dampers, the gauge glasses and cocks over them.
    A.turn('oldIron', [[0.001, 0], [R + 0.16, 0], [R + 0.16, 0.08], [0.001, 0.1]], 34, [xf + 0.1, y, z], [1, 0, 0]);
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; A.head('darkSteel', [xf + 0.19, y + Math.cos(a) * (R + 0.05), z + Math.sin(a) * (R + 0.05)], [1, 0, 0], 0.03); }
    for (const s of [-1, 1]) {
      const c = [xf + 0.18, y - 0.42, z + s * 0.62];
      A.turn('oldIron', [[0.36, 0], [0.52, 0], [0.54, 0.05], [0.52, 0.1], [0.4, 0.12]], 24, c, [1, 0, 0], { solid: false }); A.turn('darkSteel', [[0.001, 0], [0.42, 0], [0.4, 0.05], [0.001, 0.09]], 20, [c[0] + 0.05, c[1], c[2]], [1, 0, 0], { solid: false });
      A.box('oldIron', [0.05, 0.3, 0.46], [c[0] + 0.15, c[1] + 0.06, c[2]], { c: 0.01, solid: false }); A.box('steel', [0.05, 0.05, 0.3], [c[0] + 0.2, c[1] + 0.02, c[2]], { solid: false });
      A.box('darkSteel', [0.12, 0.05, 0.9], [c[0] + 0.12, c[1] - 0.6, c[2]], { solid: false }); A.box('darkSteel', [0.03, 0.36, 0.74], [c[0] + 0.03, 0.78, c[2]], { solid: false });
      A.bar('steel', [c[0] + 0.12, c[1] + 0.5, c[2] - 0.2], [c[0] + 0.12, c[1] + 0.5, c[2] + 0.2], 0.018, 6);
      // A gauge glass in its brass cocks.
      A.bar('glassDark', [xf + 0.3, y + 0.3, z + s * 0.24], [xf + 0.3, y + 0.85, z + s * 0.24], 0.018, 6); for (const e of [0.26, 0.88]) { A.box('brass', [0.16, 0.06, 0.06], [xf + 0.24, y + e, z + s * 0.24], { solid: false }); A.bar('brass', [xf + 0.3, y + e, z + s * 0.24], [xf + 0.3, y + e, z + s * 0.4], 0.014, 5); }
    }
    A.gauge(xf + 0.24, y + 0.72, z, Math.PI / 2, 0.17);
    A.cyl('oldIron', 0.14, 0.14, 0.1, 12, [xf + 0.2, y - 1.0, z], { rot: [0, 0, Math.PI / 2], solid: false });
    // On the crown: the manhole, the dead-weight safety valve, the stop valve into the steam main.
    A.lathe('oldIron', [[0.34, 0], [0.34, 0.24], [0.44, 0.26], [0.44, 0.34], [0.001, 0.38]], 20, [-41, y + R - 0.05, z]); for (let k = 0; k < 10; k++) { const [a, b] = polar(0.39, k / 10 * TAU); A.bolt('steel', [-41 + a, y + R + 0.3, z + b], 0.03); }
    A.lathe('oldIron', [[0.15, 0], [0.12, 0.3], [0.2, 0.34], [0.3, 0.36], [0.3, 0.44], [0.28, 0.45], [0.3, 0.47], [0.3, 0.56], [0.28, 0.57], [0.3, 0.59], [0.3, 0.68], [0.16, 0.72], [0.001, 0.76]], 18, [-43.6, y + R - 0.04, z]);
    A.pipe('lag', [[-46.4, y + R - 0.05, z], [-46.4, 5.4, z]], 0.13, { every: 0, flange: 'oldIron' }); A.valve('oldIron', [-46.4, 4.2, z], [0, 1, 0], 0.12, { up: [1, 0, 0], h: 0.7 });
    A.pipe('oldIron', [[xf + 0.2, y + 0.1, z], [xf + 0.6, y + 0.1, z], [xf + 0.6, 0.16, z]], 0.05, { every: 0 });
  }
  // The steam main over them, out to the engines; the feed main along the fronts, low.
  A.pipe('lag', [[-46.4, 5.5, 72.2], [-46.4, 5.5, 60.4], [-36, 5.6, 60.4], [-36, 5.6, 60.0]], 0.22, { every: 2.6, flange: 'oldIron' });
  A.pipe('oldIron', [[-37.6, 0.32, 60.4], [-37.6, 0.32, 72.4]], 0.07, { every: 3.1 });
  // Open roof on iron columns, the eaves boarded.
  for (const z of [60.05, 64.2, 68.4, 72.6]) { A.column('steel', -35.2, z, 0, 6.7, { d: 0.28, f: 0.24 }); A.column('steel', -48.9, z, 2.3, 6.7, { d: 0.28, f: 0.24, base: false }); }
  for (const x of [-35.2, -48.9]) A.joist('steel', [x, 6.85, 59.7], [x, 6.85, 73], 0.32, 0.2);
  A.gable(-49.1, -35, 59.9, 72.8, 7.05, 2.5, { axis: 'z', over: 0.5, frames: [60.05, 64.2, 68.4, 72.6], vent: 0.55 });
  // The firing floor: coal in a boarded bunker, barrows, rakes, ash in its tub, a lamp over each pair.
  for (const [a, b] of [[[-36.0, 73.2], [-34.4, 73.2]], [[-34.4, 73.2], [-34.4, 69.6]]]) for (let i = 0; i < 5; i++) A.beam('timber', [a[0], 0.2 + i * 0.25, a[1]], [b[0], 0.2 + i * 0.25, b[1]], [0.07, 0.24], { c: 0.01 });
  A.heap('coal', -35.4, 0.08, 71.6, 1.5, 2.1, 1.05, { seed: 3 }); A.lumps('coal', -35.9, 0.12, 69.6, 1.0, 26, 0.09);
  for (const z of [64.2, 68.4]) A.lamp(-36.4, 5.0, z, { intensity: 22, distance: 16, s: 1.4, arm: [-35.25, 5.2, z] });
  for (let i = 0; i < 4; i++) A.bar('steel', [-37.75, 0.1, 63.0 + i * 0.12], [-38.02, 2.2, 62.9 + i * 0.16], 0.014, 5, { tier: 1 });
  barrow(A, -36.6, 65.4, 0.5); tub(A, -36.4, 0.1, 62.6, 0.42, 0.6);
  // The flue: a brick culvert out of the setting's back to the great chimney is under the ground; what shows is its damper house.
  A.span('brick', -36.6, -34.6, 0, 1.5, 57.75, 59.0, {}); A.span('wallConcrete', -36.75, -34.45, 1.5, 1.66, 57.65, 59.1, { c: 0.02 }); for (const x of [-36.1, -35.1]) { A.bar('steel', [x, 1.66, 58.4], [x, 2.9, 58.4], 0.02, 6, { solid: true }); A.beam('darkSteel', [x - 0.2, 1.66, 58.4], [x - 0.2, 3.2, 58.4], 0.07, {}); A.wheelAt(x, 3.1, 58.4, 0.2); }
  return A.done();
}

/** A platelayer's barrow, its wheel to the front, `yaw` its way. */
export function barrow(A, x, z, yaw = 0, { load = null } = {}) {
  A.at(x, 0.04, z, yaw, () => {
    A.slab('rusted', [[-0.5, 0.34], [0.3, 0.34], [0.62, 0.74], [-0.62, 0.74]], 0.6, [0, 0, 0], { ry: Math.PI / 2 });
    for (const s of [-1, 1]) { A.beam('timber', [s * 0.2, 0.3, 0.85], [s * 0.3, 0.44, -1.1], [0.06, 0.07], {}); A.beam('timber', [s * 0.28, 0.4, -0.45], [s * 0.3, 0.02, -0.5], 0.05, {}); }
    A.within([0, 0.2, 0.82], () => A.wheel('oldIron', 0.2, { rim: 0.04, thick: 0.06, spokes: 6, n: 16 }), [0, Math.PI / 2, 0]);
    if (load) A.heap(load, 0, 0.7, 0, 0.3, 0.52, 0.26, { n: 12, m: 4 });
  });
}
/** A riveted tub standing on the ground. */
export function tub(A, x, y, z, r, h, key = 'rusted') { A.lathe(key, [[0.001, 0.02], [r * 0.9, 0.02], [r, h], [r + 0.03, h], [r + 0.03, h - 0.05], [r - 0.03, h - 0.02], [r * 0.86, 0.1], [0.001, 0.08]], 18, [x, y, z]); A.hoop('darkSteel', x, y + h * 0.3, z, r * 0.94, 0.05, 0.02, 18); }

/** THE GREAT CHIMNEY: forty-four metres of eight-sided brick over the yard. */
export function buildChimneys(w) {
  const A = new Rig(w, 'great-chimney');
  A.chimney(-20, 45, 44, 2.15, 1.35, { sides: 8, hoops: 9 });
  A.ladder('steel', -20 - 0.0, 9.4, 40.5, 45 + 2.15, 0, { off: 0.4 });
  A.bar('copper', [-18.0, 0.3, 46.9], [-18.75, 45.6, 46.0], 0.018, 4); A.bar('copper', [-18.75, 45.6, 46.0], [-18.75, 47.2, 46.0], 0.02, 5);
  // An iron door at its foot to rake the flue, and the soot that came out of it.
  A.box('oldIron', [1.3, 1.6, 0.14], [-20, 1.3, 47.72], { c: 0.02 }); A.box('darkSteel', [1.05, 1.35, 0.08], [-20, 1.3, 47.82], { c: 0.02 }); for (const y of [0.9, 1.7]) A.box('darkSteel', [1.2, 0.07, 0.05], [-20, y, 47.88], { solid: false }); A.bar('steel', [-19.6, 1.1, 47.92], [-19.6, 1.5, 47.92], 0.02, 6);
  A.heap('coal', -20.1, 0.02, 48.5, 1.0, 0.5, 0.26, { n: 18, m: 5, seed: 8 });
  return A.done();
}

/** THE COLD BLAST MAIN: a riveted pipe over a metre across, on braced trestles, from the engine house to the stoves. */
export function buildBlastMain(w) {
  const A = new Rig(w, 'cold-blast-main'), X = -43.5, Y = 6.6, r = 0.62, zN = -86.5;
  A.pipe('shell', [[X, 6.2, 43.2], [X, 6.2, 41.4], [X, Y, 39.6], [X, Y, zN], [-26, Y, zN], [-26, Y, -82.2]], r, { every: 3.4, flange: 'shell', hoops: true, bend: 2.0 });
  const bent = (x, z, yaw, k) => A.at(x, 0, z, yaw, () => {
    for (const s of [-1, 1]) {
      A.span('wallConcrete', s * 1.55 - 0.4, s * 1.55 + 0.4, -0.1, 0.3, -0.4, 0.4, { c: 0.03 });
      A.lattice('rusted', [s * 1.55, 0.3, 0], [s * 0.62, Y - r - 0.3, 0], 0.34, 0.24, { n: 9, chord: 0.06, brace: 0.035 });
    }
    A.joist('rusted', [-1.05, Y - r - 0.16, 0], [1.05, Y - r - 0.16, 0], 0.28, 0.22);
    A.beam('rusted', [-1.28, 2.1, 0], [1.28, 2.1, 0], [0.09, 0.12], { solid: false, tier: 0 }); A.beam('rusted', [-1.42, 0.6, 0], [0.95, 4.2, 0], [0.05, 0.09], { solid: false, tier: 0 }); A.beam('rusted', [1.42, 0.6, 0], [-0.95, 4.2, 0], [0.05, 0.09], { solid: false, tier: 0 });
    // The saddle and its roller.
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.72 + i / 6 * 0.56), [p, q] = polar(r + 0.05, a); A.within([p, Y + q, 0], () => A.box('darkSteel', [0.34, 0.06, 0.46], [0, 0, 0], { solid: false, tier: 0 }), [0, 0, -a]); }
    if (k % 3 === 1) for (const s of [-1, 1]) A.beam('rusted', [s * 0.5, Y - r - 0.3, 0], [s * 0.5, 0.2, 3.0], [0.1, 0.1], { solid: false, tier: 0 });
  });
  [36.5, 27, 17.5, 8, -5.5, -15, -24.5, -34, -53, -62.5, -72, -81].forEach((z, k) => bent(X, z, 0, k));
  bent(-34.5, zN, Math.PI / 2, 0);
  // One long bay is carried on a pair of girders, where the crew's path goes under.
  for (const s of [-1, 1]) A.truss('rusted', [X + s * 0.95, Y - r - 0.5, -34], [X + s * 0.95, Y - r - 0.5, -53], 1.6, 10, { chord: 0.14, post: 0.07, brace: 0.06 });
  for (let i = 0; i <= 10; i++) A.beam('rusted', [X - 0.95, Y - r - 0.42, -34 - i * 1.9], [X + 0.95, Y - r - 0.42, -34 - i * 1.9], 0.09, { solid: false });
  // An expansion joint, a snort valve and its horn, and a walkway along the crown for part of the way.
  A.turn('rubber', [[r + 0.02, 0], [r + 0.16, 0.1], [r + 0.04, 0.2], [r + 0.16, 0.3], [r + 0.04, 0.4], [r + 0.16, 0.5], [r + 0.02, 0.6]], 26, [X, Y, 2.6], [0, 0, -1], { solid: false }); for (const s of [-1, 1]) A.flange('shell', [X, Y, 2.3 + s * 0.42], [0, 0, 1], r, { out: 0.34, bolts: 16 });
  A.pipe('rusted', [[X, Y + r - 0.1, -20], [X, Y + 2.0, -20]], 0.26, { every: 0 }); A.valve('oldIron', [X, Y + 1.3, -20], [0, 1, 0], 0.25, { up: [1, 0, 0], h: 1.2 }); A.lathe('rusted', [[0.26, 0], [0.3, 0.4], [0.62, 0.9], [0.64, 0.94], [0.28, 0.5]], 20, [X, Y + 2.0, -20], { solid: false });
  A.span('deckPlate', X - 0.4, X + 0.4, Y + r + 0.14, Y + r + 0.18, -31, -10, {}); for (let z = -31; z <= -10; z += 1.75) A.box('darkSteel', [0.84, 0.2, 0.06], [X, Y + r + 0.05, z], { solid: false }); A.rail('paintYellow', [[X - 0.38, Y + r + 0.18, -31], [X - 0.38, Y + r + 0.18, -10]], { toe: null }); A.rail('paintYellow', [[X + 0.38, Y + r + 0.18, -31], [X + 0.38, Y + r + 0.18, -10]], { toe: null });
  A.ladder('steel', X + 0.9, 0.3, Y + r + 0.1, -10.2, Math.PI / 2, { hoops: 0, off: 0.3 });
  return A.done();
}
