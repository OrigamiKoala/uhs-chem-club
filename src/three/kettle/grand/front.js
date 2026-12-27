/**
 * kettle/grand/front.js — the works' face to the yard: the brick front over the charge door between its two towers, the gate on the road, the
 * gatehouse, the forge with its steam hammer, and the water tower.
 */

import { Rig, TAU, polar, mix } from './kit.js';
import { barrow, tub } from './power.js';

/** A square brick tower on (x, z), `s` half its width, to `h`: plinth, corner piers, string courses, blind arches, a corbelled head. */
function tower(A, x, z, s, h, { floors = [6.4, 12.4] } = {}) {
  A.span('wallConcrete', x - s - 0.22, x + s + 0.22, -0.1, 0.8, z - s - 0.22, z + s + 0.22, { c: 0.04 });
  A.span('brick', x - s, x + s, 0.8, h, z - s, z + s, {});
  for (const a of [-1, 1]) for (const b of [-1, 1]) A.span('brick', x + a * s - 0.36 + a * 0.02, x + a * s + 0.36 + a * -0.02 + (a > 0 ? -0.24 : 0) + 0.0, 0.8, h - 0.7, z + b * s - 0.24 - (b < 0 ? 0 : 0.0), z + b * s + 0.24, { solid: false });
  let y0 = 0.8;
  for (const f of [...floors, h - 0.7]) {
    for (let q = 0; q < 4; q++) A.at(x, 0, z, q * Math.PI / 2, () => {
      // A recess is what the piers and a round arch between them leave.
      const w = s * 2 - 0.9, n = 9, R = w / 2, sp = f - 0.5 - R, face = s + 0.1;
      for (let i = 0; i < n; i++) { const t = Math.PI * (i + 0.5) / n; A.box(i === 4 ? 'wallConcrete' : 'firebrickWall', [R * Math.PI / n * 1.12, 0.3, 0.16], [Math.cos(t) * (R + 0.02), sp + Math.sin(t) * (R + 0.02), face], { rot: [0, 0, t - Math.PI / 2], c: 0.012, solid: false }); }
      for (const e of [-1, 1]) A.box('wallConcrete', [0.42, 0.2, 0.2], [e * (R + 0.04), sp - 0.1, face + 0.02], { c: 0.02, solid: false });
      if (f - y0 > 3.4) {
        // A slit window, glazed and barred, on its sill.
        A.box('window', [0.52, 1.5, 0.04], [0, sp - 0.7, s + 0.02], { solid: false }); for (const e of [-1, 1]) A.box('firebrickWall', [0.16, 1.66, 0.12], [e * 0.34, sp - 0.7, s + 0.04], { solid: false }); A.box('wallConcrete', [0.9, 0.12, 0.24], [0, sp - 1.52, s + 0.08], { c: 0.02, solid: false }); A.box('wallConcrete', [0.9, 0.18, 0.16], [0, sp + 0.13, s + 0.05], { c: 0.02, solid: false });
        for (const v of [-0.4, 0, 0.4]) A.box('darkSteel', [0.52, 0.03, 0.04], [0, sp - 0.7 + v, s + 0.05], { solid: false }); A.box('darkSteel', [0.03, 1.5, 0.04], [0, sp - 0.7, s + 0.05], { solid: false });
      }
    });
    for (const [dy, o, k] of [[-0.05, 0.16, 'brick'], [0.07, 0.24, 'wallConcrete'], [0.2, 0.12, 'brick']]) A.span(k, x - s - o, x + s + o, f + dy, f + dy + 0.13, z - s - o, z + s + o, { c: 0.015, solid: false });
    y0 = f + 0.3;
  }
  // The head: small brackets of brick carrying the last courses.
  for (let q = 0; q < 4; q++) A.at(x, 0, z, q * Math.PI / 2, () => { const n = Math.round(s * 2 / 0.42); for (let i = 0; i <= n; i++) A.box('brick', [0.2, 0.34, 0.2], [-s + 2 * s * i / n, h - 0.2, s + 0.1], { solid: false }); });
  for (const [dy, o] of [[-0.04, 0.22], [0.1, 0.3]]) A.span('brick', x - s - o, x + s + o, h + dy, h + dy + 0.15, z - s - o, z + s + o, {});
  A.span('wallConcrete', x - s - 0.4, x + s + 0.4, h + 0.25, h + 0.4, z - s - 0.4, z + s + 0.4, { c: 0.03 });
}
/** A four-sided roof, slated in courses, its hips capped, a finial over it. */
function spire(A, x, z, s, y, h, key = 'slate') {
  const n = 12, prof = [];
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, f = t => (s + 0.35) * Math.SQRT2 * (1 - t) * (1 + 0.16 * Math.pow(1 - t, 6)); prof.push([f(t0) + 0.03, h * t0], [Math.max(0.05, f(t1) + 0.0), h * t1 + 0.0]); }
  A.within([x, y, z], () => A.faceted(key, prof, 4), [0, Math.PI / 4, 0]);
  A.span('timber', x - s - 0.42, x + s + 0.42, y - 0.04, y + 0.06, z - s - 0.42, z + s + 0.42, {});
  for (const a of [-1, 1]) for (const b of [-1, 1]) A.rod('rusted', [x + a * (s + 0.36), y + 0.05, z + b * (s + 0.36)], [x, y + h, z], 0.07, 6, { solid: false, tier: 0 });
  A.lathe('rusted', [[0.16, 0], [0.18, 0.1], [0.08, 0.2], [0.14, 0.34], [0.04, 0.5], [0.03, 1.5], [0.001, 1.55]], 12, [x, y + h - 0.05, z]);
}

/** THE FRONT. It is the building's own (`phys: 'ground'`), standing on the nave's end wall. */
export function buildFacade(w) {
  const A = new Rig(w, 'works-front', { cell: 1e6 }), z = 46.36, T = 0.5, W = 6.7;
  // Brick to a stepped gable, the charge door's wide arch and the great half-round light over it cut out of it.
  const gate = { x: 0, w: 8.7, y0: 0, y1: 7.5, rise: 1.15 }, light = { x: 0, w: 7.4, y0: 9.0, y1: 12.7, rise: 3.7 };
  const steps = [[W, 13.4], [5.2, 13.4], [5.2, 14.5], [3.8, 14.5], [3.8, 15.6], [2.4, 15.6], [2.4, 16.7], [-2.4, 16.7], [-2.4, 15.6], [-3.8, 15.6], [-3.8, 14.5], [-5.2, 14.5], [-5.2, 13.4], [-W, 13.4]];
  A.wall('brick', -W, W, 0, 13.4, z, T, [gate, light], { top: steps, ringKey: 'firebrickWall' });
  A.glaze(light, z - 0.08, { nx: 10, step: 0.62 });
  // A second ring round the light, and its keystones; the sill course right across.
  for (let i = 0; i < 31; i++) { const a = Math.PI * (i + 0.5) / 31; A.box(i % 5 === 2 ? 'wallConcrete' : 'brick', [0.46, 0.26, T + 0.22], [Math.cos(a) * 4.16, 9.0 + Math.sin(a) * 4.16, z], { rot: [0, 0, a - Math.PI / 2], c: 0.015, solid: false }); }
  A.span('wallConcrete', -W, W, 8.62, 8.86, z - 0.1, z + T / 2 + 0.14, { c: 0.03, solid: false }); A.span('firebrickWall', -W, W, 8.4, 8.62, z - 0.1, z + T / 2 + 0.06, { solid: false });
  for (let i = 0; i <= 26; i++) A.box('brick', [0.22, 0.24, 0.16], [-W + 0.25 + i * (2 * W - 0.5) / 26, 8.28, z + T / 2 + 0.05], { solid: false });
  // Coping stones on every step, and the panel of rubbed brick in the head with an iron rose for a vent.
  for (const [x0, x1, y] of [[5.1, W, 13.4], [3.7, 5.3, 14.5], [2.3, 3.9, 15.6], [-2.5, 2.5, 16.7], [-3.9, -2.3, 15.6], [-5.3, -3.7, 14.5], [-W, -5.1, 13.4]]) A.span('wallConcrete', x0 - 0.06, x1 + 0.06, y, y + 0.17, z - T / 2 - 0.12, z + T / 2 + 0.12, { c: 0.03 });
  A.within([0, 14.9, z + T / 2], () => { for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; A.box('firebrickWall', [0.33, 0.22, 0.12], [Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0.03], { rot: [0, 0, a - Math.PI / 2], c: 0.01, solid: false }); } A.drum('glassDark', 0.9, 0.04, 28, [0, 0, 0.0], 'z', { solid: false }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; A.beam('darkSteel', [Math.cos(a) * 0.16, Math.sin(a) * 0.16, 0.05], [Math.cos(a) * 0.9, Math.sin(a) * 0.9, 0.05], [0.05, 0.05], { solid: false }); const p = []; for (let k = 0; k <= 6; k++) { const b = a + (k / 6) * TAU / 8; p.push([Math.cos(b) * (0.52 + 0.14 * Math.sin(k / 6 * Math.PI)), Math.sin(b) * (0.52 + 0.14 * Math.sin(k / 6 * Math.PI)), 0.05]); } A.run('darkSteel', p, 0.025, 5); } A.drum('darkSteel', 0.17, 0.1, 14, [0, 0, 0.05], 'z', { solid: false }); });
  // Piers either side of the door, on stone, tied by an iron strap; bollards take the wheels.
  for (const s of [-1, 1]) {
    A.span('brick', s * 5.45 - 0.5, s * 5.45 + 0.5, 0, 8.4, z + 0.2, z + T / 2 + 0.2, { solid: false }); A.span('wallConcrete', s * 5.45 - 0.58, s * 5.45 + 0.58, 0, 0.9, z + 0.2, z + T / 2 + 0.28, { c: 0.03 }); A.span('wallConcrete', s * 5.45 - 0.56, s * 5.45 + 0.56, 6.1, 6.35, z + 0.2, z + T / 2 + 0.28, { c: 0.03, solid: false });
    A.lathe('oldIron', [[0.3, -0.05], [0.3, 0.1], [0.22, 0.2], [0.2, 0.8], [0.14, 1.0], [0.001, 1.06]], 18, [s * 4.55, 0, 47.05]);
    // The iron plates that tie the wall's bars through it.
    for (const [x, y] of [[5.45, 7.4], [4.7, 11.6], [5.9, 11.6]]) { A.within([s * x, y, z + T / 2 + (x === 5.45 ? 0.2 : 0)], () => { for (const q of [0, 1, 2, 3]) A.box('darkSteel', [0.62, 0.09, 0.05], [0, 0, 0.04], { rot: [0, 0, q * Math.PI / 4], solid: false }); A.drum('darkSteel', 0.09, 0.14, 8, [0, 0, 0.06], 'z', { solid: false }); }); }
    A.lamp(s * 5.45, 5.1, z + 1.35, { intensity: 26, distance: 20, s: 1.9, arm: [s * 5.45, 5.1, z + T / 2 + 0.2] });
    // The leaves of the charge door, folded back into the yard: boarded, ledged and strapped, on strap hinges as long as a man.
    A.at(s * 4.42, 0.12, 46.7, s > 0 ? -Math.PI / 2 - 0.1 : -Math.PI / 2 + 0.1, () => A.leaf(3.7, 6.1, { key: 'timber', brace: -1 }));
  }
  // The hoist beam out of the front: a pulley block over the road, its chain tied back.
  A.joist('steel', [0, 8.05, z - 0.1], [0, 8.05, z + 2.5], 0.36, 0.2); A.beam('steel', [0, 10.4 - 1.4, z + 0.25], [0, 8.24, z + 2.2], 0.07, { solid: false });
  /* THE TOWERS: the right one plain; the left carries the works' clock and its bell. */
  tower(A, 8.35, 45.72, 1.3, 14.6, { floors: [7.4] }); spire(A, 8.35, 45.72, 1.3, 15.0, 3.6);
  tower(A, -8.35, 45.4, 1.55, 17.2, { floors: [6.6, 12.2] });
  const X = -8.35, Z = 45.4;
  // The clock's stage: a stone frame and a dial on each side.
  A.span('brick', X - 1.6, X + 1.6, 17.6, 20.5, Z - 1.6, Z + 1.6, {});
  for (let q = 0; q < 4; q++) A.at(X, 19.1, Z, q * Math.PI / 2, () => {
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; A.box(i % 6 === 0 ? 'wallConcrete' : 'firebrickWall', [0.33, 0.24, 0.16], [Math.cos(a) * 1.24, Math.sin(a) * 1.24, 1.64], { rot: [0, 0, a - Math.PI / 2], c: 0.012, solid: false }); }
    A.drum('paint2', 1.14, 0.05, 40, [0, 0, 1.62], 'z', { solid: false }); A.within([0, 0, 1.66], () => A.ring('darkSteel', 0, 0, 0, 1.12, 0.035, { n: 40, tier: 0 }), [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, h = i % 5 === 0; A.box('caseDark', [h ? 0.06 : 0.016, h ? 0.2 : 0.07, 0.012], [Math.sin(a) * (h ? 0.93 : 1.0), Math.cos(a) * (h ? 0.93 : 1.0), 1.655], { rot: [0, 0, -a], solid: false, tier: h ? 0 : 1 }); }
    const hand = (a, L, b) => A.box('caseDark', [b, L, 0.02], [Math.sin(a) * L * 0.4, Math.cos(a) * L * 0.4, 1.69], { rot: [0, 0, -a], solid: false, tier: 0 });
    hand(3.92, 0.72, 0.09); hand(2.62, 1.05, 0.055); A.drum('caseDark', 0.08, 0.06, 12, [0, 0, 1.68], 'z', { solid: false, tier: 0 });
    for (const e of [-1, 1]) A.box('brick', [0.42, 2.9, 0.14], [e * 1.42, -0.05, 1.62], { solid: false });
  });
  for (const [dy, o] of [[0, 0.14], [0.14, 0.26], [0.28, 0.4]]) A.span(o > 0.3 ? 'wallConcrete' : 'brick', X - 1.6 - o, X + 1.6 + o, 20.5 + dy, 20.64 + dy, Z - 1.6 - o, Z + 1.6 + o, { solid: o > 0.3 });
  // The bell in its open lantern: eight posts, arched braces, louvres to knee height, and the roof on them.
  for (const a of [-1, 1]) for (const b of [-1, 1]) { A.beam('timber', [X + a * 1.2, 20.9, Z + b * 1.2], [X + a * 1.2, 23.3, Z + b * 1.2], 0.2, { c: 0.02 }); }
  for (let q = 0; q < 4; q++) A.at(X, 0, Z, q * Math.PI / 2, () => {
    A.beam('timber', [-1.2, 23.2, 1.2], [1.2, 23.2, 1.2], [0.2, 0.22], { c: 0.02 }); A.beam('timber', [-1.2, 21.7, 1.2], [1.2, 21.7, 1.2], [0.12, 0.14], { solid: false }); for (let i = 0; i < 4; i++) A.box('timber', [2.2, 0.18, 0.03], [0, 21.05 + i * 0.17, 1.2], { rot: [0.7, 0, 0], solid: false });
    for (const e of [-1, 1]) A.beam('timber', [e * 1.15, 22.4, 1.2], [e * 0.5, 23.15, 1.2], [0.1, 0.12], { solid: false });
  });
  A.lathe('brass', [[0.001, 0.86], [0.16, 0.84], [0.26, 0.76], [0.34, 0.46], [0.42, 0.18], [0.58, 0], [0.55, -0.02], [0.4, 0.1]], 28, [X, 21.95, Z], { solid: false }); A.cyl('oldIron', 0.09, 0.09, 0.18, 10, [X, 21.93, Z]); A.beam('timber', [X - 1.2, 22.92, Z], [X + 1.2, 22.92, Z], 0.18, {}); A.wheelAt(X + 0.72, 22.92, Z, 0.4, 'timber');
  spire(A, X, Z, 1.35, 23.3, 3.9);
  // The vane: an arrow over the four winds' arms.
  A.within([X, 28.1, Z], () => { A.bar('darkSteel', [-0.62, 0, 0], [0.62, 0, 0], 0.02, 6, { tier: 1 }); A.bar('darkSteel', [0, 0, -0.62], [0, 0, 0.62], 0.02, 6, { tier: 1 }); A.beam('darkSteel', [-0.75, 0.36, 0.2], [0.8, 0.36, -0.2], [0.03, 0.05], { solid: false, tier: 1 }); A.slab('darkSteel', [[-0.85, -0.2], [-0.45, 0], [-0.85, 0.2]], 0.015, [0.05, 0.36, 0.0], { ry: 0.25 }); });
  return A.done({ phys: 'ground' });
}

/** THE WORKS GATE on the road from the pad: brick piers with their lanterns, iron leaves standing open, an iron arch over, railings either side. */
export function buildGate(w) {
  const A = new Rig(w, 'works-gate'), z = 67.4;
  for (const s of [-1, 1]) {
    const x = s * 4.6;
    A.span('wallConcrete', x - 0.62, x + 0.62, -0.1, 0.5, z - 0.62, z + 0.62, { c: 0.04 }); A.span('brick', x - 0.5, x + 0.5, 0.5, 3.3, z - 0.5, z + 0.5, {});
    for (const e of [-1, 1]) for (const f of [-1, 1]) A.span('firebrickWall', x + e * 0.5 - 0.12, x + e * 0.5 + 0.12 - (e > 0 ? 0.06 : -0.0), 0.5, 3.1, z + f * 0.5 - 0.12, z + f * 0.5 + 0.06, { solid: false });
    for (const [y, h, o, k] of [[3.1, 0.1, 0.06, 'brick'], [3.2, 0.1, 0.12, 'brick'], [3.3, 0.18, 0.22, 'wallConcrete'], [3.48, 0.1, 0.1, 'wallConcrete']]) A.span(k, x - 0.5 - o, x + 0.5 + o, y, y + h, z - 0.5 - o, z + 0.5 + o, { c: 0.02, solid: false });
    // A lantern of glass and iron on each.
    A.lathe('darkSteel', [[0.2, 0], [0.12, 0.08], [0.06, 0.2], [0.06, 0.4], [0.2, 0.5], [0.2, 0.54]], 12, [x, 3.58, z], { solid: false });
    A.within([x, 4.12, z], () => { A.faceted('glass', [[0.16, 0], [0.27, 0.5]], 6, { solid: false }); for (let i = 0; i < 6; i++) { const [a, b] = polar(1, i / 6 * TAU); A.bar('darkSteel', [a * 0.16, 0, b * 0.16], [a * 0.27, 0.5, b * 0.27], 0.014, 5, { tier: 1 }); } A.faceted('darkSteel', [[0.29, 0.5], [0.32, 0.53], [0.14, 0.72], [0.14, 0.78], [0.05, 0.86], [0.02, 1.0]], 6, { solid: false }); });
    A.lamp(x, 4.42, z, { intensity: 20, distance: 16, s: 1.0 });
    // The leaf, swung back along the road: bars with spear heads between rails, a braced heel.
    A.at(x - s * 0.55, 0, z - 0.1, s > 0 ? Math.PI / 2 - 0.12 : Math.PI / 2 + 0.12, () => {
      const L = 3.4, top = u => 2.5 + 0.7 * Math.sin(u * Math.PI / 2 + Math.PI / 2 * 0) * (1 - u) + 0.0;
      for (const y of [0.25, 1.15, 2.2]) A.beam('darkSteel', [0, y, 0], [L, y, 0], [0.05, 0.07], { tier: 0 }); for (const u of [0, 1]) A.beam('darkSteel', [u * L, 0.12, 0], [u * L, u ? 2.5 : 3.0, 0], 0.08, { tier: 0 }); A.beam('darkSteel', [0.05, 0.3, 0], [L - 0.05, 2.15, 0], [0.03, 0.05], { solid: false, tier: 1 });
      for (let i = 1; i < 22; i++) { const u = i / 22; A.bar('darkSteel', [u * L, 0.18, 0], [u * L, top(u), 0], 0.013, 5, { tier: 1 }); A.cyl('darkSteel', 0.002, 0.03, 0.14, 4, [u * L, top(u) + 0.06, 0], { tier: 2 }); if (i % 2) A.within([(u + 0.5 / 22) * L, 1.34, 0], () => A.ring('darkSteel', 0, 0, 0, 0.07, 0.009, { n: 10, sides: 4, tier: 2 }), [Math.PI / 2, 0, 0]); }
    });
    // Railings on a low wall, away from the road.
    const x0 = x + s * 0.62, x1 = x + s * 3.9; A.span('brick', Math.min(x0, x1), Math.max(x0, x1), 0, 0.55, z - 0.18, z + 0.18, {}); A.span('wallConcrete', Math.min(x0, x1), Math.max(x0, x1), 0.55, 0.66, z - 0.23, z + 0.23, { c: 0.02, solid: false });
    for (const y of [0.85, 1.85]) A.beam('darkSteel', [x0, y, z], [x1, y, z], [0.045, 0.03], { solid: false, tier: 1 }); for (let i = 0; i <= 22; i++) { const u = mix(x0, x1, i / 22); A.bar('darkSteel', [u, 0.6, z], [u, 2.1, z], 0.013, 5, { tier: 1 }); A.cyl('darkSteel', 0.002, 0.03, 0.14, 4, [u, 2.16, z], { tier: 2 }); }
    A.span('brick', x1 - 0.28, x1 + 0.28, 0, 1.9, z - 0.28, z + 0.28, {}); A.span('wallConcrete', x1 - 0.36, x1 + 0.36, 1.9, 2.06, z - 0.36, z + 0.36, { c: 0.03, solid: false }); A.within([x1, 2.27, z], () => A.geo('wallConcrete', A.ball(0.24), null, { solid: false }));
  }
  // The iron arch: two bent rails laced with scrolls, a lantern hung in its crown.
  const at = (t, r) => { const a = Math.PI * t; return [-Math.cos(a) * (4.6 - 0.0) * (r / 4.6), 3.75 + Math.sin(a) * (2.0 + (r - 4.6)), z]; };
  for (const r of [4.6, 5.0]) A.tube('darkSteel', Array.from({ length: 13 }, (_, i) => at(i / 12, r)), 0.035, 6, 40, { tier: 0 });
  for (let i = 0; i < 28; i++) A.bar('darkSteel', at((i + (i % 2 ? 0 : 1)) / 28, 4.6), at((i + (i % 2 ? 1 : 0)) / 28, 5.0), 0.014, 5, { tier: 1 });
  return A.done();
}

/** THE GATEHOUSE: a small brick office with a slated roof and a fire lit in winter, the weighbridge's steelyard beside it, its plate in the road. */
export function buildGatehouse(w) {
  const A = new Rig(w, 'gatehouse'), x0 = 8.4, x1 = 12.9, z0 = 71.9, z1 = 75.7, H = 2.9, xc = (x0 + x1) / 2, zc = (z0 + z1) / 2, T = 0.3;
  A.span('wallConcrete', x0 - 0.12, x1 + 0.12, -0.05, 0.3, z0 - 0.12, z1 + 0.12, { c: 0.03 });
  A.at(x0 + T / 2, 0, zc, -Math.PI / 2, () => { const h = [{ x: -0.95, w: 1.0, y0: 0.3, y1: 2.45, rise: 0.16 }, { x: 0.8, w: 1.1, y0: 1.05, y1: 2.45, rise: 0.16 }]; A.wall('brick', -1.9, 1.9, 0.3, H, 0, T, h, { ringKey: 'firebrickWall' }); A.glaze(h[1], 0.02, { nx: 3, step: 0.36, key: 'paintCream' }); A.at(-1.45, 0.3, 0.06, 0, () => A.leaf(1.0, 2.05, { key: 'paintGreen', t: 0.04 })); A.box('wallConcrete', [1.3, 0.16, 0.5], [-0.95, 0.24, 0.35], { c: 0.02 }); });
  A.at(xc, 0, z0 + T / 2, Math.PI, () => { const h = [{ x: 0, w: 1.5, y0: 1.0, y1: 2.45, rise: 0.2 }]; A.wall('brick', -2.25 + T, 2.25 - T, 0.3, H, 0, T, h, { ringKey: 'firebrickWall' }); A.glaze(h[0], 0.02, { nx: 4, step: 0.36, key: 'paintCream' }); });
  A.at(xc, 0, z1 - T / 2, 0, () => { const h = [{ x: 0.6, w: 1.1, y0: 1.0, y1: 2.45, rise: 0.16 }]; A.wall('brick', -2.25 + T, 2.25 - T, 0.3, H, 0, T, h, { ringKey: 'firebrickWall' }); A.glaze(h[0], 0.02, { nx: 3, step: 0.36, key: 'paintCream' }); });
  A.at(x1 - T / 2, 0, zc, Math.PI / 2, () => A.wall('brick', -1.9, 1.9, 0.3, H, 0, T, []));
  for (const [y, o] of [[H - 0.26, 0.05], [H - 0.13, 0.1]]) A.span('brick', x0 - o, x1 + o, y, y + 0.13, z0 - o, z1 + o, { solid: false });
  // Slates in courses on a hipped roof, a lead ridge, the gutter, the stack with two pots.
  const n = 9, rise = 1.7, ov = 0.38;
  for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1.18) / n, k = t => [mix(x0 - ov, xc - 0.35, t), mix(x1 + ov, xc + 0.35, t), mix(z0 - ov, zc, t), mix(z1 + ov, zc, t), H + 0.02 + rise * t]; const a = k(t0), b = k(Math.min(1, t1)); const q = (p, r, s, t) => A.skin('slate', 1, 1, (u, v) => { const l = [p, r].map(c => c), m = [s, t]; return [0, 1, 2].map(c => mix(mix(l[0][c], l[1][c], u), mix(m[0][c], m[1][c], u), v)); }, { flip: true, tier: 0 }); const L = 0.035;
    q([a[0], a[4] + L, a[3]], [a[1], a[4] + L, a[3]], [b[0], b[4], b[3]], [b[1], b[4], b[3]]); q([a[1], a[4] + L, a[2]], [a[0], a[4] + L, a[2]], [b[1], b[4], b[2]], [b[0], b[4], b[2]]); q([a[1], a[4] + L, a[3]], [a[1], a[4] + L, a[2]], [b[1], b[4], b[3]], [b[1], b[4], b[2]]); q([a[0], a[4] + L, a[2]], [a[0], a[4] + L, a[3]], [b[0], b[4], b[2]], [b[0], b[4], b[3]]); }
  A.span('timber', x0 - ov, x1 + ov, H - 0.06, H + 0.03, z0 - ov, z1 + ov, {}); A.rod('darkSteel', [xc - 0.4, H + rise + 0.04, zc], [xc + 0.4, H + rise + 0.04, zc], 0.07, 8, { solid: false, tier: 0 });
  for (const a of [[x0 - ov, z0 - ov, -0.35], [x0 - ov, z1 + ov, -0.35], [x1 + ov, z0 - ov, 0.35], [x1 + ov, z1 + ov, 0.35]]) A.rod('darkSteel', [a[0], H + 0.07, a[1]], [xc + a[2], H + rise + 0.04, zc], 0.05, 6, { solid: false, tier: 0 });
  for (const z of [z0 - ov - 0.05, z1 + ov + 0.05]) A.drum('rusted', 0.06, x1 - x0 + 2 * ov, 7, [xc, H - 0.02, z], 'x', { solid: false, tier: 0 }); A.pipe('rusted', [[x1 + 0.1, H - 0.05, z1 + ov], [x1 + 0.1, H - 0.4, z1 + 0.1], [x1 + 0.1, 0.1, z1 + 0.1]], 0.045, { every: 0, ends: false });
  A.span('brick', x1 - 0.85, x1 - 0.15, 1.0, 5.3, zc - 0.3, zc + 0.5, {}); A.span('brick', x1 - 0.92, x1 - 0.08, 5.0, 5.12, zc - 0.37, zc + 0.57, { solid: false }); A.span('wallConcrete', x1 - 0.95, x1 - 0.05, 5.3, 5.4, zc - 0.4, zc + 0.6, { c: 0.02 }); for (const z of [zc - 0.08, zc + 0.28]) A.lathe('firebrick', [[0.13, 0], [0.11, 0.1], [0.1, 0.42], [0.13, 0.46], [0.13, 0.52], [0.09, 0.52], [0.08, 0.1]], 12, [x1 - 0.5, 5.4, z], { tier: 1 });
  A.lamp(x0 - 0.45, 2.75, zc - 0.05, { intensity: 14, distance: 12, s: 1.1, arm: [x0, 2.85, zc - 0.05] });
  // The weighbridge: a chequered plate let into the road in an iron kerb, and its pillar with the beam and the poise under a hood.
  A.box('deckPlate', [3.4, 0.05, 5.0], [0.0, 0.035, 72.9], { solid: false }); for (const s of [-1, 1]) { A.box('oldIron', [0.14, 0.07, 5.3], [s * 1.78, 0.035, 72.9], { solid: false }); A.box('oldIron', [3.7, 0.07, 0.14], [0, 0.035, 72.9 + s * 2.58], { solid: false }); }
  A.span('wallConcrete', 6.4, 7.2, 0, 0.25, 73.0, 73.8, { c: 0.03 }); A.lathe('paintGreen', [[0.26, 0.25], [0.28, 0.35], [0.14, 0.5], [0.12, 1.2], [0.18, 1.28], [0.18, 1.34]], 16, [6.8, 0, 73.4]);
  A.box('paintGreen', [0.16, 0.16, 1.7], [6.8, 1.42, 73.4], { c: 0.02 }); A.box('brass', [0.03, 0.09, 1.5], [6.7, 1.56, 73.4], { solid: false }); A.cyl('brass', 0.09, 0.09, 0.14, 14, [6.7, 1.46, 73.75], { solid: false }); for (const s of [-1, 1]) A.bar('darkSteel', [6.8, 1.5, 73.4 + s * 0.8], [6.8, 2.0, 73.4 + s * 0.8], 0.014, 5); A.slab('rusted', [[-0.4, 0], [0, 0.24], [0.4, 0], [0.4, 0.03], [0, 0.27], [-0.4, 0.03]], 1.9, [6.8, 2.0, 73.4]);
  // What stands about a gatehouse: a bench by the door, a bucket, a bicycle against the wall, a noticeboard with nothing on it that matters.
  A.box('timber', [0.4, 0.06, 1.5], [8.02, 0.48, 74.95], { c: 0.01 }); for (const z of [74.4, 75.5]) A.box('timber', [0.36, 0.45, 0.07], [8.02, 0.23, z], {});
  bicycle(A, 8.15, 72.9, 0.06);
  return A.done();
}
/** A bicycle leaning on a wall, along z. */
export function bicycle(A, x, z, lean = 0.1) {
  A.within([x, 0.02, z], () => A.tier(1, () => {
    for (const d of [-0.53, 0.53]) A.within([0, 0.34, d], () => { A.ring('rubber', 0, 0, 0, 0.33, 0.017, { n: 28, sides: 5 }); A.ring('steel', 0, 0, 0, 0.308, 0.009, { n: 28, sides: 4 }); for (let i = 0; i < 14; i++) { const [a, b] = polar(0.3, i / 14 * TAU); A.bar('steel', [0, 0.03 * (i % 2 ? 1 : -1), 0], [a, 0, b], 0.002, 3); } A.cyl('steel', 0.025, 0.025, 0.09, 8, [0, 0, 0]); }, [0, 0, Math.PI / 2]);
    const b = (p, q, r = 0.014) => A.bar('paintBlack', p, q, r, 6);
    b([0, 0.34, -0.53], [0, 0.32, -0.06]); b([0, 0.34, -0.53], [0, 0.82, -0.17]); b([0, 0.32, -0.06], [0, 0.88, -0.19]); b([0, 0.8, -0.16], [0, 0.82, 0.34]); b([0, 0.32, -0.06], [0, 0.66, 0.37]); b([0, 0.34, 0.53], [0, 0.95, 0.31]);
    A.tube('steel', [[-0.27, 0.98, 0.16], [-0.22, 1.0, 0.33], [0, 1.0, 0.36], [0.22, 1.0, 0.33], [0.27, 0.98, 0.16]], 0.011, 6, 14); A.box('rubber', [0.15, 0.05, 0.25], [0, 0.93, -0.2], { c: 0.02 }); A.within([0.05, 0.32, -0.06], () => A.ring('steel', 0, 0, 0, 0.09, 0.008, { n: 16, sides: 4 }), [0, 0, Math.PI / 2]); A.bar('steel', [0.06, 0.32, -0.06], [0.06, 0.18, 0.04], 0.01, 5); A.bar('steel', [-0.06, 0.32, -0.06], [-0.06, 0.46, -0.16], 0.01, 5);
  }), [0, 0, lean]);
}

/** Where the forge stands and its hammer in it. */
export const FORGE = { x0: 15, x1: 30, z0: 56.4, z1: 68, eaves: 8.4, hammer: [20.4, 62.0] };

/** THE FORGE: open to the road, brick behind; the steam hammer in the middle of its floor, the reheating furnace, a jib crane to swing a bloom under the tup. */
export function buildForge(w) {
  const F = FORGE, A = new Rig(w, 'forge'), { x0, x1, z0, z1, eaves: H } = F, zc = (z0 + z1) / 2, xc = (x0 + x1) / 2, T = 0.4;
  A.span('paver', x0, x1, -0.05, 0.1, z0, z1, { solid: false });
  // Brick behind and beside, to the eaves on the north, a low wall on the east with windows over.
  const nh = [-5.2, -1.75, 1.75, 5.2].map(x => ({ x, w: 1.9, y0: 2.4, y1: 6.6 }));
  A.at(xc, 0, z0 + T / 2, Math.PI, () => { A.wall('brick', -7.5, 7.5, 0, H, 0, T, nh, { ringKey: 'firebrickWall' }); for (const q of nh) A.glaze(q, 0, { nx: 3, step: 0.6 }); for (const x of [-7.1, -3.47, 0, 3.47, 7.1]) A.span('brick', x - 0.3, x + 0.3, 0, H - 0.5, T / 2 - 0.05, T / 2 + 0.14, { solid: false }); A.corbel('brick', -7.4, 7.4, T / 2, [[H - 0.5, 0.12, 0.08], [H - 0.38, 0.38, 0.16]]); });
  A.at(x1 - T / 2, 0, zc, Math.PI / 2, () => { const h = [-3.4, 0, 3.4].map(x => ({ x, w: 1.9, y0: 2.4, y1: 6.6 })); A.wall('brick', -5.8, 5.8, 0, H, 0, T, h, { top: [[5.8, H], [0, H + 3.0], [-5.8, H]], ringKey: 'firebrickWall' }); for (const q of h) A.glaze(q, 0, { nx: 3, step: 0.6 }); for (const x of [-5.4, -1.7, 1.7, 5.4]) A.span('brick', x - 0.3, x + 0.3, 0, H - 0.5, T / 2 - 0.05, T / 2 + 0.14, { solid: false }); });
  for (const x of [15.3, 20.2, 25.1]) A.column('steel', x, z1 - 0.3, 0, H - 0.1, { d: 0.34, f: 0.28, yaw: 0 });
  A.column('steel', x0 + 0.3, z0 + 3.9, 0, H - 0.1, { d: 0.34, f: 0.28 }); A.column('steel', x0 + 0.3, z0 + 7.7, 0, H - 0.1, { d: 0.34, f: 0.28 });
  A.joist('steel', [x0, H + 0.1, z1 - 0.3], [x1, H + 0.1, z1 - 0.3], 0.44, 0.24); A.joist('steel', [x0 + 0.3, H + 0.1, z0], [x0 + 0.3, H + 0.1, z1], 0.44, 0.24);
  // Knees at the columns' heads.
  for (const x of [15.3, 20.2, 25.1]) for (const s of [-1, 1]) if (!(x < 16 && s < 0)) A.beam('steel', [x, H - 1.3, z1 - 0.3], [x + s * 1.2, H - 0.1, z1 - 0.3], [0.09, 0.12], { solid: false });
  A.gable(x0, x1 - 0.3, z0, z1, H + 0.36, 2.9, { axis: 'x', over: 0.5, frames: [15.3, 20.2, 25.1, 29.4], vent: 0.6 });
  // The gable over the open end is sheeted, a louvre in it.
  for (let i = 0; i < 26; i++) { const z = z0 + 0.4 + i * 0.42, h = (1 - Math.abs(z - zc) / 5.8) * 2.9; if (h > 0.15) A.box('sheet', [0.03, h, 0.4], [x0 + 0.02 + (i % 2) * 0.03, H + 0.4 + h / 2, z], { solid: false }); }

  /* THE HAMMER: two arched cast legs, the cylinder on their crown, the tup between them, the anvil on its own block. */
  const [hx, hz] = F.hammer;
  A.span('wallConcrete', hx - 2.7, hx + 2.7, 0, 0.3, hz - 1.6, hz + 1.6, { c: 0.05 });
  const leg = s => { const o = []; const add = (x, y) => o.push([s * x, y]); add(2.35, 0.42); add(2.2, 1.6); add(1.9, 3.0); add(1.45, 4.1); add(0.62, 4.75); add(0.62, 3.75); add(1.0, 3.35); add(1.18, 2.7); add(1.22, 1.6); add(1.3, 0.42); return s > 0 ? o.reverse() : o; };
  for (const s of [-1, 1]) {
    for (const d of [-0.42, 0.42]) A.slab('oldIron', leg(s), 0.12, [hx, 0, hz + d], {});
    A.slab('oldIron', leg(s).map(([x, y]) => [x * 0.995 + s * 0.02, y]), 0.74, [hx, 0, hz], { holes: [] , tint: null });
    A.box('oldIron', [1.6, 0.16, 1.6], [hx + s * 1.8, 0.38, hz], { c: 0.03 }); for (const e of [-0.62, 0.62]) for (const q of [1.2, 2.4]) { A.rod('steel', [hx + s * q, 0.42, hz + e], [hx + s * q, 0.62, hz + e], 0.05, 8, { tier: 1 }); A.cyl('steel', 0.09, 0.09, 0.09, 6, [hx + s * q, 0.52, hz + e], { tier: 1 }); }
    // The slides the tup runs in, planed bright.
    A.box('oldIron', [0.24, 2.7, 0.5], [hx + s * 0.78, 3.6, hz], { c: 0.02 }); A.box('ingot', [0.05, 2.6, 0.3], [hx + s * 0.645, 3.6, hz], { solid: false });
    for (const y of [2.6, 3.4, 4.2]) A.bolt('steel', [hx + s * 0.92, y, hz + 0.26], 0.045, [0, 0, 1]);
  }
  A.box('oldIron', [2.3, 0.34, 1.35], [hx, 4.95, hz], { c: 0.05 });
  A.lathe('oldIron', [[0.4, 5.1], [0.78, 5.1], [0.78, 5.24], [0.58, 5.28], [0.56, 5.4], [0.56, 7.0], [0.76, 7.05], [0.76, 7.2], [0.5, 7.3], [0.16, 7.36], [0.001, 7.36]], 30, [hx, 0, hz]); for (let i = 0; i < 12; i++) { const [a, b] = polar(0.68, i / 12 * TAU); for (const y of [5.24, 7.2]) A.bolt('steel', [hx + a, y, hz + b], 0.036); }
  for (const y of [5.7, 6.2, 6.7]) A.hoop('darkSteel', hx, y, hz, 0.56, 0.08, 0.03, 28);
  A.box('oldIron', [0.42, 1.2, 0.5], [hx + 0.74, 6.15, hz], { c: 0.04 }); A.pipe('lag', [[hx + 0.9, 6.3, hz], [hx + 1.9, 6.3, hz], [hx + 1.9, 8.0, hz], [hx + 1.9, 8.0, z0 + 1.5], [27.6, 8.0, z0 + 1.5], [27.6, 5.4, z0 + 1.5]], 0.11, { every: 2.8, flange: 'oldIron' }); A.pipe('rusted', [[hx + 0.74, 6.75, hz], [hx + 0.74, 11.9, hz]], 0.12, { every: 1.8 });
  // The driver's gear: a rod down the leg to the hand lever and its quadrant, on a little plate.
  A.bar('steel', [hx + 0.95, 5.7, hz + 0.5], [hx + 2.0, 1.5, hz + 0.62], 0.022, 6, { solid: true }); A.beam('steel', [hx + 1.7, 1.42, hz + 0.62], [hx + 2.7, 1.62, hz + 0.62], [0.03, 0.06], {}); A.beam('oldIron', [hx + 2.35, 0.3, hz + 0.62], [hx + 2.35, 1.56, hz + 0.62], [0.09, 0.09], {}); A.drum('timber', 0.03, 0.22, 8, [hx + 2.76, 1.64, hz + 0.62], 'x', { tier: 1 });
  // The anvil block, stepped, sunk to the floor in its timber packing, the lower die keyed on; a bloom lying across it, gone cold.
  A.span('timber', hx - 1.0, hx + 1.0, 0.1, 0.36, hz - 0.95, hz + 0.95, { c: 0.02 }); A.span('oldIron', hx - 0.8, hx + 0.8, 0.3, 0.85, hz - 0.72, hz + 0.72, { c: 0.05 }); A.span('oldIron', hx - 0.55, hx + 0.55, 0.85, 1.25, hz - 0.5, hz + 0.5, { c: 0.05 }); A.span('steel', hx - 0.42, hx + 0.42, 1.25, 1.42, hz - 0.32, hz + 0.32, { c: 0.03 });
  A.box('rusted', [0.3, 0.3, 2.2], [hx, 1.58, hz + 0.65], { c: 0.05 }); A.rod('steel', [hx, 1.6, hz + 1.7], [hx, 1.72, hz + 4.6], 0.055, 10); for (const s of [-1, 1]) A.bar('steel', [hx + s * 0.45, 1.72, hz + 4.2], [hx, 1.69, hz + 4.1], 0.022, 6);
  A.chain('darkSteel', [hx, 6.2, hz + 3.0], [hx, 1.95, hz + 3.0], 0, 0.1); A.within([hx, 1.7, hz + 3.0], () => A.ring('darkSteel', 0, 0, 0, 0.22, 0.03, { n: 14 }), [Math.PI / 2, 0, 0]);
  // The jib that carries it: a post foot to roof, its arm and tie, a crab on the arm.
  A.span('wallConcrete', 23.9, 24.9, 0, 0.3, 64.5, 65.5, { c: 0.03 }); A.rod('oldIron', [24.4, 0.3, 65], [24.4, 8.2, 65], 0.16, 14, { r2: 0.12 }); A.joist('steel', [24.4, 6.6, 65], [18.6, 6.6, 65], 0.3, 0.16); A.bar('steel', [24.4, 8.0, 65], [18.9, 6.75, 65], 0.035, 8, { solid: true }); A.beam('steel', [24.4, 4.6, 65], [21.6, 6.45, 65], [0.12, 0.14], {}); A.box('oldIron', [0.7, 0.3, 0.4], [hx, 6.35, 65], { c: 0.03 }); A.wheelAt(hx, 6.15, 65, 0.16);
  /* THE REHEATING FURNACE: firebrick in an iron corset, its door hung on a chain over sheaves with a weight, its flue through the roof. */
  const fx = 27.1, fz = 59.6;
  A.span('firebrickWall', fx - 1.9, fx + 1.9, 0, 2.5, fz - 1.7, fz + 1.7, {}); A.skin('firebrickWall', 14, 1, (u, v) => { const a = Math.PI * u; return [fx - Math.cos(a) * 1.9, 2.5 + Math.sin(a) * 0.55, fz + (v * 2 - 1) * 1.7]; }, { flip: false }); for (const s of [-1, 1]) A.slab('firebrickWall', Array.from({ length: 15 }, (_, i) => [Math.cos(i / 14 * Math.PI) * 1.9, 2.5 + Math.sin(i / 14 * Math.PI) * 0.55]), 0.06, [fx, 0, fz + s * 1.68], {});
  for (const x of [fx - 1.95, fx + 1.95]) for (const z of [-1.4, -0.45, 0.45, 1.4]) A.beam('oldIron', [x, 0, fz + z], [x, 3.2, fz + z], [0.12, 0.14], {}); for (const z of [-1.4, -0.45, 0.45, 1.4]) A.bar('darkSteel', [fx - 2.05, 3.1, fz + z], [fx + 2.05, 3.1, fz + z], 0.026, 6, { solid: true }); for (const s of [-1, 1]) for (const x of [-1.5, 1.5]) A.beam('oldIron', [fx + x, 0, fz + s * 1.76], [fx + x, 2.7, fz + s * 1.76], [0.14, 0.12], {});
  A.at(fx - 1.98, 0, fz, -Math.PI / 2, () => { A.box('glassDark', [1.1, 0.7, 0.04], [0, 1.15, 0.0], { solid: false }); A.box('oldIron', [1.7, 0.16, 0.3], [0, 0.7, 0.1], { c: 0.02 }); A.box('oldIron', [1.3, 0.95, 0.14], [0, 1.62, 0.14], { c: 0.03 }); for (const e of [-0.45, 0.45]) A.box('oldIron', [0.08, 0.95, 0.07], [e, 1.62, 0.24], { solid: false }); for (const e of [-1, 1]) A.box('oldIron', [0.1, 2.0, 0.12], [e * 0.74, 1.7, 0.12], {}); A.beam('oldIron', [-0.9, 3.5, 0.2], [0.9, 3.5, 0.2], 0.1, {}); for (const e of [-1, 1]) A.beam('oldIron', [e * 0.85, 2.6, 0.1], [e * 0.85, 3.5, 0.2], 0.08, {}); A.chain('darkSteel', [0, 3.35, 0.2], [0, 2.1, 0.16], 0, 0.08); A.wheelAt(0, 3.5, 0.2, 0.2); A.chain('darkSteel', [0.0, 3.6, 0.2], [1.3, 3.3, 0.2], 0.02, 0.08); A.cyl('oldIron', 0.16, 0.16, 0.5, 12, [1.32, 2.6, 0.2]); A.bar('darkSteel', [1.32, 3.3, 0.2], [1.32, 2.85, 0.2], 0.015, 5); });
  A.lathe('rusted', [[0.55, 2.8], [0.42, 3.4], [0.4, 12.4], [0.46, 12.44], [0.46, 12.56], [0.36, 12.56]], 20, [fx + 0.6, 0, fz]); for (const y of [5, 7, 9]) A.hoop('darkSteel', fx + 0.6, y, fz, 0.41, 0.1, 0.02, 20); A.hoop('rusted', fx + 0.6, 10.7, fz, 0.45, 0.5, 0.26, 20); A.lathe('rusted', [[0.7, 0], [0.72, 0.05], [0.03, 0.42]], 18, [fx + 0.6, 12.95, fz], { solid: false }); for (let i = 0; i < 4; i++) { const [a, b] = polar(0.42, i * 1.57 + 0.5); A.bar('darkSteel', [fx + 0.6 + a, 12.5, fz + b], [fx + 0.6 + a, 13.0, fz + b], 0.016, 5); }
  // An upright boiler in the corner for the hammer's steam.
  A.lathe('shell', [[0.8, 0.3], [0.8, 3.0], [0.72, 3.25], [0.44, 3.45], [0.3, 3.5]], 26, [18.4, 0, 57.9]); A.cyl('oldIron', 0.92, 0.98, 0.34, 24, [18.4, 0.2, 57.9]); for (const y of [0.9, 1.9, 2.9]) A.hoop('darkSteel', 18.4, y, 57.9, 0.8, 0.09, 0.02, 26), A.rivetRing('darkSteel', 18.4, y + 0.045, 57.9, 0.82, 24, 0.024); A.lathe('rusted', [[0.3, 3.4], [0.26, 3.7], [0.26, 11.9], [0.34, 12.0], [0.34, 12.2], [0.22, 12.2]], 16, [18.4, 0, 57.9]); A.box('oldIron', [0.62, 0.5, 0.1], [18.4, 0.8, 58.68], { c: 0.02 }); A.gauge(18.4, 2.5, 58.75, 0, 0.13); A.lathe('oldIron', [[0.12, 0], [0.09, 0.24], [0.2, 0.28], [0.2, 0.46], [0.001, 0.5]], 14, [18.95, 3.25, 57.9]);
  // The smiths' end: two hearths' worth of anvils on elm blocks, leg vices on a bench, tongs on a rack, a slack tub, coal.
  for (const [x, z, y] of [[17.4, 66.0, 0.4], [22.8, 66.3, -0.5]]) anvil(A, x, z, y);
  A.span('timber', 25.6, 29.2, 0.82, 0.94, 66.3, 67.2, { c: 0.02 }); for (const x of [25.8, 27.4, 29.0]) for (const z of [66.4, 67.1]) A.beam('timber', [x, 0.1, z], [x, 0.82, z], 0.12, {}); A.beam('timber', [25.7, 0.3, 66.75], [29.1, 0.3, 66.75], [0.5, 0.05], { solid: false });
  for (const x of [26.2, 28.4]) vice(A, x, 66.25); for (let i = 0; i < 6; i++) A.box(['rusted', 'steel', 'oldIron'][i % 3], [0.09 + (i % 3) * 0.05, 0.07, 0.42 - (i % 2) * 0.16], [26.7 + i * 0.27, 0.98, 66.8 + (i % 2) * 0.12], { rot: [0, i * 1.1, 0], c: 0.01, tier: 1 });
  A.beam('oldIron', [21.2, 1.5, z0 + 0.62], [25.0, 1.5, z0 + 0.62], [0.05, 0.05], { tier: 0 }); for (const x of [21.3, 24.9]) A.beam('oldIron', [x, 0.1, z0 + 0.62], [x, 1.5, z0 + 0.62], 0.05, {}); for (let i = 0; i < 13; i++) tongs(A, 21.55 + i * 0.27, 1.5, z0 + 0.68, 0.9 + (i % 4) * 0.12);
  tub(A, 24.9, 0.1, 62.4, 0.42, 0.72, 'timber'); A.cyl('pool', 0.36, 0.36, 0.02, 16, [24.9, 0.68, 62.4], { solid: false, tier: 1 }); A.heap('coke', 24.3, 0.08, 58.3, 1.2, 0.9, 0.62, { seed: 5 }); A.lumps('coke', 23.9, 0.12, 59.3, 0.8, 18, 0.07);
  for (const [i, x] of [16.4, 16.75, 17.1].entries()) A.box('rusted', [0.26, 0.26, 2.4 - i * 0.3], [x, 0.24 + 0, 62.8 + i * 0.1], { c: 0.03 }); A.box('rusted', [0.24, 0.24, 1.9], [16.58, 0.5, 62.7], { c: 0.03, rot: [0, 0.06, 0] });
  barrow(A, 16.6, 59.6, 2.4, { load: 'coal' });
  A.lamp(20.2, 6.4, 65.4, { intensity: 34, distance: 20, s: 1.9, arm: [20.2, 8.7, 65.4] }); A.lamp(25.1, 6.4, 62.9, { intensity: 30, distance: 18, s: 1.9, arm: [25.1, 8.7, 62.9] });
  return A.done();
}
/** An anvil on a banded elm block. */
export function anvil(A, x, z, yaw = 0) {
  A.at(x, 0.1, z, yaw, () => {
    A.cyl('timber', 0.3, 0.33, 0.56, 14, [0, 0.28, 0]); for (const y of [0.1, 0.42]) A.hoop('darkSteel', 0, y, 0, 0.318, 0.05, 0.012, 14);
    const o = [[-0.24, 0.56], [0.24, 0.56], [0.2, 0.64], [0.1, 0.72], [0.12, 0.8], [0.32, 0.84], [0.32, 0.94], [-0.3, 0.94], [-0.62, 0.9], [-0.3, 0.83], [-0.12, 0.8], [-0.1, 0.72], [-0.2, 0.64]].reverse(); A.slab('oldIron', o, 0.2, [0, 0, 0], {}); A.box('ingot', [0.6, 0.02, 0.2], [0.02, 0.945, 0], { solid: false, tier: 1 });
    A.bar('timber', [-0.1, 0.99, 0.02], [0.3, 1.0, 0.24], 0.018, 6, { tier: 1 }); A.box('steel', [0.1, 0.1, 0.18], [-0.1, 1.0, 0.02], { rot: [0, 1.05, 0], c: 0.015, tier: 1 });
  });
}
function vice(A, x, z) { A.beam('oldIron', [x, 0.1, z], [x, 1.1, z], [0.06, 0.07], {}); A.box('oldIron', [0.17, 0.12, 0.1], [x, 1.1, z], { c: 0.02, tier: 1 }); A.box('oldIron', [0.17, 0.12, 0.1], [x, 1.1, z - 0.14], { c: 0.02, tier: 1 }); A.beam('oldIron', [x, 0.45, z], [x, 1.06, z - 0.14], [0.05, 0.05], { tier: 1 }); A.bar('steel', [x, 0.92, z + 0.1], [x, 0.92, z - 0.34], 0.022, 7, { tier: 1 }); A.bar('steel', [x - 0.16, 0.92, z - 0.32], [x + 0.16, 0.92, z - 0.32], 0.01, 5, { tier: 1 }); }
function tongs(A, x, y, z, L) { for (const s of [-1, 1]) { A.bar('steel', [x + s * 0.035, y + 0.04, z], [x - s * 0.012, y - L * 0.72, z + 0.02], 0.009, 5, { tier: 1 }); A.bar('steel', [x - s * 0.012, y - L * 0.72, z + 0.02], [x - s * 0.05, y - L * 0.88, z + 0.02], 0.012, 5, { tier: 1 }); A.bar('steel', [x - s * 0.05, y - L * 0.88, z + 0.02], [x - s * 0.014, y - L, z + 0.02], 0.012, 5, { tier: 1 }); } }

/** The tup: it drops, rings, and is lifted again. */
export function buildTup(w) {
  const c = new Rig(w, 'tup', { whole: true }), [hx, hz] = FORGE.hammer;
  c.box('mvIron', [1.2, 0.95, 0.62], [0, 0.55, 0], { c: 0.05 }); c.box('mvSteel', [0.8, 0.2, 0.56], [0, 0.0, 0], { c: 0.03 }); c.rod('mvBright', [0, 1.0, 0], [0, 3.4, 0], 0.1, 14); c.cyl('mvIron', 0.2, 0.24, 0.16, 14, [0, 1.08, 0]);
  const g = c.mover(); g.position.set(hx, 0, hz);
  const advance = t => { const p = (t % 3.4) / 3.4, y = p < 0.1 ? Math.max(0, 1 - Math.pow(p / 0.09, 2)) : p < 0.2 ? 0.07 * Math.sin((p - 0.1) / 0.1 * Math.PI) : p < 0.8 ? 0 + (p - 0.2) / 0.6 : 1; g.position.y = 1.84 + y * 1.28; };
  advance(1); return { nodes: [g], advance };
}

/** THE WATER TOWER: a tank of cast-iron panels bolted flange to flange, on four laced legs, its standpipe down the middle. */
export function buildWaterTower(w) {
  const A = new Rig(w, 'water-tower'), x = 41.5, z = 64, H = 13.2, a = 2.6, b = 1.9;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    A.span('wallConcrete', x + sx * a - 0.6, x + sx * a + 0.6, -0.1, 0.5, z + sz * a - 0.6, z + sz * a + 0.6, { c: 0.05 });
    A.lattice('steel', [x + sx * a, 0.5, z + sz * a], [x + sx * b, H, z + sz * b], 0.46, 0.46, { n: 26, chord: 0.09, brace: 0.045 });
  }
  for (const [y, t] of [[4.4, 0.31], [8.8, 0.65]]) {
    const r = mix(a, b, t);
    for (let q = 0; q < 4; q++) { const [p, s] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][q], [p2, s2] = [[1, -1], [1, 1], [-1, 1], [-1, -1]][q]; A.beam('steel', [x + p * r, y, z + s * r], [x + p2 * r, y, z + s2 * r], [0.12, 0.2], {}); }
  }
  for (let q = 0; q < 4; q++) { const C = [[-1, -1], [1, -1], [1, 1], [-1, 1]], p = C[q], s = C[(q + 1) % 4], P = (c, y) => { const r = mix(a, b, (y - 0.5) / (H - 0.5)); return [x + c[0] * r, y, z + c[1] * r]; };
    for (const [y0, y1] of [[0.7, 4.2], [4.6, 8.6], [9.0, 12.8]]) { A.bar('steel', P(p, y0), P(s, y1), 0.028, 6, { tier: 0 }); A.bar('steel', P(s, y0), P(p, y1), 0.028, 6, { tier: 0 }); const m = P(p, (y0 + y1) / 2), n = P(s, (y0 + y1) / 2); A.within([(m[0] + n[0]) / 2, m[1], (m[2] + n[2]) / 2], () => A.ring('steel', 0, 0, 0, 0.2, 0.03, { n: 14, tier: 1 }), q % 2 ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]); } }
  // The grillage, the tank's floor, its sides of panels: each a dished plate with a cross rib, flanged and bolted to the next.
  for (const s of [-1, 0, 1]) { A.joist('steel', [x - 3.3, H + 0.2, z + s * 1.9], [x + 3.3, H + 0.2, z + s * 1.9], 0.42, 0.22); A.joist('steel', [x + s * 1.9, H + 0.6, z - 3.3], [x + s * 1.9, H + 0.6, z + 3.3], 0.34, 0.2); }
  const S = 2.9, n = 4, pw = 2 * S / n, rows = 3, ph = 1.16, y0 = H + 0.82;
  A.span('rusted', x - S - 0.08, x + S + 0.08, y0 - 0.08, y0, z - S - 0.08, z + S + 0.08, {});
  for (let q = 0; q < 4; q++) A.at(x, y0, z, q * Math.PI / 2, () => {
    A.box('rusted', [2 * S, rows * ph, 0.04], [0, rows * ph / 2, S], {});
    for (let i = 0; i <= n; i++) A.box('oldIron', [0.05, rows * ph, 0.13], [-S + i * pw, rows * ph / 2, S + 0.06], { solid: false, tier: 0 });
    for (let j = 0; j <= rows; j++) A.box('oldIron', [2 * S, 0.05, 0.13], [0, j * ph, S + 0.06], { solid: false, tier: 0 });
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
      const cx = -S + (i + 0.5) * pw, cy = (j + 0.5) * ph;
      // A pyramid pressed outward in the panel, crossed by its two ribs.
      const g = [[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]].map(([u, v]) => [cx + u * pw * 0.86, cy + v * ph * 0.82, S + 0.022]), t = [cx, cy, S + 0.14];
      for (let k = 0; k < 4; k++) A.skin('rusted', 1, 1, (u, v) => { const p = g[k], r = g[(k + 1) % 4]; return v ? t : [0, 1, 2].map(c => mix(p[c], r[c], u)); }, { flip: true, tier: 0 });
      for (const e of [-1, 1]) A.beam('oldIron', [cx - pw * 0.42, cy - e * ph * 0.4, S + 0.03], [cx + pw * 0.42, cy + e * ph * 0.4, S + 0.03], [0.04, 0.05], { solid: false, tier: 1 });
      for (let k = 0; k < 5; k++) { A.bolt('steel', [cx - pw * 0.4 + k * pw * 0.2, j * ph + 0.05, S + 0.1], 0.024, [0, 1, 0]); A.bolt('steel', [-S + i * pw + 0.035, j * ph + 0.12 + k * 0.23, S + 0.1], 0.024, [1, 0, 0]); }
    }
  });
  const yt = y0 + rows * ph;
  A.box('pool', [2 * S - 0.1, 0.02, 2 * S - 0.1], [x, yt - 0.35, z], { solid: false });
  // A roof over half of it, a hatch, the float and its gauge board down the side, a rail round, and the ladder up.
  A.corrugated('roofSheet', [x - S - 0.2, yt + 0.12, z + S + 0.25], [x + S + 0.2, yt + 0.12, z + S + 0.25], [0, 1.1, -S - 0.25]); A.corrugated('roofSheet', [x + S + 0.2, yt + 0.12, z - S - 0.25], [x - S - 0.2, yt + 0.12, z - S - 0.25], [0, 1.1, S + 0.25]); A.rod('roofSheet', [x - S - 0.2, yt + 1.26, z], [x + S + 0.2, yt + 1.26, z], 0.1, 8, { solid: false, tier: 0 }); for (const s of [-1, 1]) A.slab('sheet', [[-S, 0], [S, 0], [0, 1.1]], 0.04, [x + s * S, yt + 0.08, z], { ry: Math.PI / 2 });
  A.box('paint2', [0.5, 2.9, 0.05], [x - 1.4, y0 + 1.75, z + S + 0.26], { c: 0.01 }); for (let i = 0; i <= 14; i++) A.box('caseDark', [i % 5 ? 0.16 : 0.34, 0.03, 0.02], [x - 1.4 - (i % 5 ? 0.12 : 0.03), y0 + 0.4 + i * 0.2, z + S + 0.295], { solid: false, tier: 1 }); A.cable('darkSteel', [x - 1.15, yt + 0.1, z + S + 0.3], [x - 1.15, y0 + 1.6, z + S + 0.3], 0, 0.012, 1); A.box('paintRed', [0.3, 0.1, 0.05], [x - 1.24, y0 + 1.6, z + S + 0.31], { solid: false, tier: 1 });
  for (const s of [-1, 1]) { A.span('deckPlate', x + (s < 0 ? -3.95 : 3.1), x + (s < 0 ? -3.1 : 3.95), H + 0.72, H + 0.77, z - 3.95, z + 3.95, {}); A.span('deckPlate', x - 3.1, x + 3.1, H + 0.72, H + 0.77, z + (s < 0 ? -3.95 : 3.1), z + (s < 0 ? -3.1 : 3.95), {}); for (const u of [-3, -1, 1, 3]) { A.beam('steel', [x + s * 3.1, H + 0.6, z + u], [x + s * 3.92, H + 0.6, z + u], 0.08, { solid: false, tier: 0 }); A.beam('steel', [x + u, H + 0.6, z + s * 3.1], [x + u, H + 0.6, z + s * 3.92], 0.08, { solid: false, tier: 0 }); } }
  A.rail('paintYellow', [[x - 3.9, H + 0.77, z - 3.9], [x + 3.9, H + 0.77, z - 3.9], [x + 3.9, H + 0.77, z + 3.9], [x - 3.9, H + 0.77, z + 3.9]], { close: true });
  A.ladder('steel', x + 3.62, 0.2, H + 0.7, z - 2.2, Math.PI / 2, { off: 0.6 });
  A.pipe('rusted', [[x, H + 0.8, z], [x, 0.0, z]], 0.24, { every: 3 }); A.valve('oldIron', [x, 1.5, z], [0, 1, 0], 0.23, { up: [0, 0, 1], h: 1.1 }); A.pipe('rusted', [[x, 0.7, z], [x - 1.6, 0.7, z], [x - 1.6, 0.0, z]], 0.12, { every: 0 });
  // The crane that fills the engine's tanks: a column with a swinging arm and a leather bag.
  A.lathe('oldIron', [[0.34, 0], [0.36, 0.12], [0.2, 0.3], [0.17, 3.2], [0.24, 3.3], [0.24, 3.45], [0.12, 3.6], [0.001, 3.8]], 18, [36.8, 0, 54.6]); A.pipe('oldIron', [[36.8, 3.3, 54.6], [36.8, 3.3, 52.6], [36.8, 2.9, 52.3]], 0.13, { every: 0, bend: 0.3 }); A.lathe('rubber', [[0.13, 0], [0.16, -0.3], [0.12, -0.8], [0.14, -0.82], [0.1, -0.1]].reverse(), 12, [36.8, 2.95, 52.25], { solid: false, tier: 1 }); A.bar('darkSteel', [36.8, 3.75, 54.6], [36.8, 3.42, 52.8], 0.016, 5); A.handwheel('paintRed', [37.1, 1.2, 54.6], [1, 0, 0], 0.22); A.lathe('oldIron', [[0.2, 0.0], [0.24, 0.1], [0.1, 0.2], [0.08, 0.5]], 10, [35.9, 0, 54.7]);
  return A.done();
}
