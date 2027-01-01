/**
 * kettle/grand/far.js — what stands round the horizon, 130 to 300 m off: the cold works to the north, the viaduct to the north-east, the big gasholder
 * to the east, the power line to the south, the pit head to the south-west, the coke ovens to the west.
 *
 * Nobody walks here. Everything is built whole (no part drops out with distance), with nothing smaller than can be told from the works' fence, and
 * what lies along a line of sight is what was modelled: the outline against the sky first.
 */

import * as THREE from 'three';
import { Rig, TAU, polar, mix, mix3 } from './kit.js';

const farRig = (w, name, cell = 400) => { const A = new Rig(w, name, { cell }); A.forced = 0; return A; };
const done = A => A.done({ phys: 'ambient', shadow: false });
/** The lowest ground under a footprint, so that nothing stands on air where the flat begins to climb. */
const bed = (w, x0, x1, z0, z1) => { let y = Infinity; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) y = Math.min(y, w.getTerrainHeight(mix(x0, x1, i / 6), mix(z0, z1, j / 6))); return y; };

/** THE COLD WORKS, north: a saw-toothed shed, a furnace blown out with its downcomer hanging, stoves, stacks of unequal height. */
export function buildColdWorks(w) {
  const A = farRig(w, 'far-cold-works'), z0 = -258, z1 = -226, x0 = -118, x1 = -10, y = bed(w, x0 - 14, x1 + 60, z0, z1) - 0.2, H = 13, bays = 9, bw = (x1 - x0) / bays;
  A.span('farBrick', x0, x1, y, y + H, z1 - 0.8, z1, {}); A.span('farBrick', x0, x1, y, y + H, z0, z0 + 0.8, {});
  for (const x of [x0, x1 - 0.8]) A.span('farBrick', x, x + 0.8, y, y + H, z0, z1, {});
  A.span('wallConcrete', x0 - 0.3, x1 + 0.3, y, y + 1.4, z0 - 0.3, z1 + 0.35, {});
  for (let i = 0; i < bays; i++) {
    const a = x0 + i * bw, b = a + bw, top = y + H + 6.2;
    // One tooth of the roof: a glazed upright face to the west, a long sheeted slope to the east, its end walled.
    A.skin('window', 1, 1, (u, v) => [a + 0.4 + v * 0.7, mix(y + H, top, v), mix(z1, z0, u)], { flip: true });
    A.skin('roofSheet', 1, 1, (u, v) => [mix(b + 0.4, a + 1.0, v), mix(y + H - 0.1, top + 0.15, v), mix(z1 + 0.6, z0 - 0.6, u)], {});
    A.skin('roofSheet', 1, 1, (u, v) => [mix(b + 0.4, a + 1.0, v), mix(y + H - 0.2, top + 0.05, v), mix(z1 + 0.6, z0 - 0.6, u)], { flip: true });
    A.slab('farBrick', [[a, y + H - 0.02], [b, y + H - 0.02], [a + 1.0, top - 0.1], [a + 0.4, y + H + 0.1]], 0.6, [0, 0, z1 - 0.4]);
    A.beam('wallConcrete', [a + 0.7, top + 0.1, z1 + 0.05], [b + 0.2, y + H + 0.1, z1 + 0.05], [0.7, 0.3], {});
    for (let k = 0; k <= 7; k++) { const zz = mix(z1, z0, k / 7); A.beam('darkSteel', [a + 0.35, y + H, zz], [a + 1.05, top, zz], 0.18, {}); }
    // Pilasters and tall round-headed lights, two to a bay; one bay is stove in.
    A.span('farBrick', a - 0.5, a + 0.5, y, y + H + 0.5, z1, z1 + 0.5, {});
    for (const q of [0.3, 0.7]) {
      const x = a + bw * q, ww = 2.9;
      A.slab(i === 5 ? 'caseDark' : 'window', [[x - ww / 2, y + 3], [x + ww / 2, y + 3], ...Array.from({ length: 9 }, (_, k) => { const t = k / 8 * Math.PI; return [x + Math.cos(t) * ww / 2, y + 9 + Math.sin(t) * ww / 2]; })], 0.1, [0, 0, z1 + 0.04]);
      for (let k = 0; k < 9; k++) { const t = (k + 0.5) / 9 * Math.PI; A.box('brick', [0.62, 0.62, 0.3], [x + Math.cos(t) * (ww / 2 + 0.25), y + 9 + Math.sin(t) * (ww / 2 + 0.25), z1 + 0.12], { rot: [0, 0, t] }); }
      A.box('wallConcrete', [ww + 0.8, 0.35, 0.5], [x, y + 2.85, z1 + 0.2], {});
      if (i !== 5) { for (const e of [-0.5, 0.5]) A.box('darkSteel', [0.12, 7, 0.1], [x + e, y + 6.5, z1 + 0.12], {}); for (let k = 0; k < 4; k++) A.box('darkSteel', [ww, 0.1, 0.1], [x, y + 4.4 + k * 1.5, z1 + 0.12], {}); }
    }
  }
  // The furnace, blown out: its bosh, its shaft, its bands, the cast house roof sagging at its foot.
  const fx = 28, fz = -240, fy = bed(w, fx - 9, fx + 9, fz - 9, fz + 9) - 0.2;
  A.lathe('farBrick', [[8.2, 0], [8.2, 1.4], [7.6, 1.5], [7.6, 6]], 28, [fx, fy, fz]);
  for (let i = 0; i < 10; i++) { const [a, b] = polar(8.6, i / 10 * TAU); A.rod('darkSteel', [fx + a, fy, fz + b], [fx + a, fy + 11.5, fz + b], 0.42, 10); }
  A.lathe('rusted', [[6.4, 6], [7.9, 11], [7.9, 12.6], [5.2, 31], [5.2, 33], [3.4, 35.2], [3.2, 37.5]], 32, [fx, fy, fz]);
  for (let i = 0; i < 8; i++) A.hoop('darkSteel', fx, fy + 12.8 + i * 2.5, fz, mix(7.9, 5.3, i / 7), 0.3, 0.16, 32);
  for (const [h, r] of [[11.6, 9.6], [22, 8.4], [33, 7.2]]) {
    A.lathe('deckPlate', [[r - 3.4, 0], [r, 0], [r, 0.22], [r - 3.4, 0.22]], 32, [fx, fy + h, fz]);
    A.ring('rusted', fx, fy + h + 1.3, fz, r - 0.1, 0.07, { n: 32, sides: 5 }); for (let i = 0; i < 20; i++) { const [a, b] = polar(r - 0.1, i / 20 * TAU); A.rod('rusted', [fx + a, fy + h, fz + b], [fx + a, fy + h + 1.3, fz + b], 0.05, 4); }
  }
  for (const s of [-1, 1]) A.tube('rusted', [[fx + s * 1.6, fy + 36, fz], [fx + s * 2.8, fy + 42, fz], [fx, fy + 46.5, fz]], 0.85, 14, 12);
  A.tube('rusted', [[fx, fy + 46, fz], [fx + 5, fy + 45.5, fz], [fx + 17, fy + 26, fz], [fx + 19, fy + 20, fz]], 1.25, 16, 20);
  A.lathe('rusted', [[0.5, 3.5], [1.4, 5], [3.9, 9], [3.9, 18], [1.4, 21.5], [1.2, 23]], 24, [fx + 19, fy, fz]); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) A.beam('darkSteel', [fx + 19 + a * 3.2, fy, fz + b * 3.2], [fx + 19 + a * 2.8, fy + 11, fz + b * 2.8], 0.4, {});
  A.lattice('rusted', [fx - 2, fy + 34, fz - 3], [fx - 30, fy + 0.5, fz - 6], 2.6, 2.6, { n: 16, chord: 0.36, brace: 0.2 });
  // Stoves, domed, in a row; the one with its dome fallen in.
  for (let i = 0; i < 3; i++) {
    const x = fx + 30 + i * 9.4, h = 25 + (i % 2) * 1.5, p = [[3.6, 0], [3.6, h]]; if (i !== 1) for (let k = 1; k <= 8; k++) { const t = k / 8 * Math.PI / 2; p.push([Math.max(0.02, Math.cos(t) * 3.6), h + Math.sin(t) * 3.2]); } else p.push([3.3, h + 0.2], [3.3, h - 4], [0.02, h - 5]);
    const sy = w.getTerrainHeight(x, fz) - 0.4;
    A.lathe('shell', p, 28, [x, sy, fz]); for (let k = 1; k < 7; k++) A.hoop('darkSteel', x, sy + k * h / 7, fz, 3.6, 0.22, 0.1, 28); A.lathe('deckPlate', [[3.6, 0], [4.7, 0], [4.7, 0.2], [3.6, 0.2]], 28, [x, sy + h - 0.4, fz]); A.ring('rusted', x, sy + h + 0.8, fz, 4.6, 0.07, { n: 28, sides: 5 }); for (let k = 0; k < 14; k++) { const [a, b] = polar(4.6, k / 14 * TAU); A.rod('rusted', [x + a, sy + h - 0.3, fz + b], [x + a, sy + h + 0.8, fz + b], 0.05, 4); }
    if (i < 2) A.lattice('rusted', [x + 4.6, sy + h - 0.2, fz], [x + 4.8, sy + h - 0.2, fz], 1, 1, { n: 1, chord: 0.16, brace: 0.1 });
  }
  for (const [dx, h, r] of [[-12, 50, 2.6], [-22, 41, 2.3], [2, 34, 2.0]]) { const x = dx < 0 ? x0 + dx : x1 + 9, zz = z0 + 4; A.chimney(x, zz, h, r, r * 0.62, { sides: 8, key: 'farBrick', y: w.getTerrainHeight(x, zz) - 0.3, hoops: 9 }); }
  return done(A);
}

/** THE VIADUCT, north-east: brick arches from hill to hill, a train of pots standing on it. */
export function buildViaduct(w) {
  const A = farRig(w, 'far-viaduct'), a = [96, -226], b = [262, -104], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = 15, p = L / n, deck = 19.5, W = 5.4, yaw = -Math.atan2(b[1] - a[1], b[0] - a[0]);
  const at = u => [mix(a[0], b[0], u / L), mix(a[1], b[1], u / L)], g = u => { const q = at(u); return w.getTerrainHeight(q[0], q[1]); };
  A.within([a[0], 0, a[1]], () => {
    const R = (p - 2.0) / 2, spring = deck - 2.0 - R;
    for (let i = 0; i <= n; i++) {
      const u = i * p, y0 = Math.min(g(u), g(Math.max(0, u - 2)), g(Math.min(L, u + 2))) - 1.2, thick = i % 5 === 0 ? 2.6 : 2.0;
      if (y0 < spring) { A.box('farBrick', [thick, spring - y0, W], [u, (spring + y0) / 2, 0], { taper: null }); A.box('farBrick', [thick + 0.7, 1.6, W + 0.7], [u, Math.max(y0 + 0.8, g(u) + 0.2), 0], {}); A.box('wallConcrete', [thick + 0.4, 0.4, W + 0.4], [u, spring, 0], {}); }
      for (const s of [-1, 1]) A.box('farBrick', [thick * 0.6, deck - y0, 0.6], [u, (deck + y0) / 2, s * (W / 2 + 0.2)], {});
    }
    for (let i = 0; i < n; i++) {
      const c = (i + 0.5) * p, hole = [[c - R, spring - 0.05]]; for (let k = 0; k <= 16; k++) { const t = Math.PI - k / 16 * Math.PI; hole.push([c + Math.cos(t) * R, spring + Math.sin(t) * R]); }
      // A spandrel with its arch cut in it, and the arch's ring of dressed stone.
      A.slab('farBrick', [[c - p / 2, spring], ...hole.slice(1), [c + p / 2, spring], [c + p / 2, deck], [c - p / 2, deck]], W, [0, 0, 0]);
      for (const s of [-1, 1]) for (let k = 0; k < 13; k++) { const t = (k + 0.5) / 13 * Math.PI; A.box(k === 6 ? 'wallConcrete' : 'brick', [0.7, R * Math.PI / 13 * 0.98, 0.16], [c + Math.cos(t) * (R + 0.33), spring + Math.sin(t) * (R + 0.33), s * (W / 2 + 0.06)], { rot: [0, 0, t] }); }
    }
    A.box('wallConcrete', [L + 6, 0.45, W + 1.0], [L / 2, deck + 0.2, 0], {}); for (const s of [-1, 1]) { A.box('farBrick', [L + 6, 1.0, 0.4], [L / 2, deck + 0.9, s * (W / 2 + 0.2)], {}); A.box('wallConcrete', [L + 6, 0.2, 0.6], [L / 2, deck + 1.5, s * (W / 2 + 0.2)], {}); }
    // Pots standing on it, and the engine that left them.
    for (let i = 0; i < 6; i++) { const u = 62 + i * 6.4; A.box('darkSteel', [5.2, 0.6, 2.2], [u, deck + 1.5, 0], {}); for (const s of [-1.7, 1.7]) A.cyl('oldIron', 0.55, 0.55, 2.3, 12, [u + s, deck + 1.0, 0], { rot: [Math.PI / 2, 0, 0] }); A.lathe('rusted', [[0.02, 0], [1.1, 0.2], [1.7, 1.2], [1.9, 2.5], [1.75, 2.5], [1.4, 1.2]], 16, [u, deck + 1.9, 0]); }
    A.cyl('paintBlack', 1.05, 1.05, 5.2, 16, [104, deck + 2.7, 0], { rot: [0, 0, Math.PI / 2] }); A.box('darkSteel', [7.6, 0.5, 2.4], [103.2, deck + 1.55, 0], {}); A.box('paintBlack', [2.2, 2.6, 2.6], [100.6, deck + 3.1, 0], {}); A.box('paintBlack', [2.8, 0.14, 3.0], [100.5, deck + 4.5, 0], {}); A.lathe('oldIron', [[0.3, 0], [0.3, 1.2], [0.42, 1.3], [0.42, 1.5]], 14, [106, deck + 3.6, 0]); A.lathe('oldIron', [[0.45, 0], [0.45, 0.5], [0.02, 0.85]], 14, [104, deck + 3.6, 0]); for (const s of [100.8, 102.6, 104.4, 105.9]) A.cyl('oldIron', 0.66, 0.66, 2.3, 14, [s, deck + 1.15, 0], { rot: [Math.PI / 2, 0, 0] });
  }, [0, yaw, 0]);
  return done(A);
}

/** THE BIG GASHOLDER, east: a bell in two lifts inside a frame of twenty lattice standards tied by three rings of girder. */
export function buildBigHolder(w) {
  const A = farRig(w, 'far-gasholder'), x = 215, z = 70, R = 20, F = R + 2.2, n = 20, y = bed(w, x - F, x + F, z - F, z + F) - 0.3, H = 37;
  A.lathe('wallConcrete', [[F + 1.4, 0], [F + 1.4, 7.4], [F - 0.4, 7.4], [F - 0.4, 6.6]], 60, [x, y, z]);
  A.lathe('shell', [[R, 5], [R, 16], [R + 0.35, 16.1], [R + 0.35, 16.9], [R - 0.7, 17], [R - 0.7, 26.4], [R - 1.1, 26.9], [R * 0.6, 28.6], [R * 0.3, 29.3], [0.02, 29.6]], 60, [x, y, z]);
  for (let i = 0; i < 40; i++) { const [a, b] = polar(R - 0.62, i / 40 * TAU); A.box('rusted', [0.16, 9.2, 0.16], [x + a, y + 21.7, z + b], { rot: [0, i / 40 * TAU, 0] }); }
  A.ring('rusted', x, y + 28, z, R - 1.3, 0.07, { n: 60, sides: 5 });
  const at = i => { const [a, b] = polar(F, i / n * TAU); return [x + a, z + b]; };
  for (let i = 0; i < n; i++) {
    const [px, pz] = at(i), [qx, qz] = at(i + 1), out = [px - x, 0, pz - z];
    A.lattice('rusted', [px, y + 7, pz], [px, y + H, pz], 0.9, 0.6, { h0: 1.2, h1: 0.7, n: 14, chord: 0.2, brace: 0.11, batten: false, ref: out });
    A.lathe('rusted', [[0.5, 0], [0.5, 0.3], [0.14, 0.5], [0.3, 0.9], [0.02, 1.4]], 10, [px, y + H, pz]);
    for (const h of [16.6, 26.4, H - 0.5]) A.truss('rusted', [px, y + h - 1.1, pz], [qx, y + h - 1.1, qz], 1.3, 6, { chord: 0.18, post: 0.11, brace: 0.1, plates: false });
    // The wind ties, crossed in every other bay.
    if (i % 2) for (const [h0, h1] of [[7.4, 15.4], [16.8, 25.2], [26.6, H - 1.6]]) { A.rod('rusted', [px, y + h0, pz], [qx, y + h1, qz], 0.07, 5); A.rod('rusted', [px, y + h1, pz], [qx, y + h0, qz], 0.07, 5); }
  }
  A.stair('steel', [x - F - 1.9, y + 0.2, z + 8], [x - F - 1.9, y + 7.4, z - 4], 1.1, { rise: 0.6 });
  return done(A);
}

/** THE POWER LINE, south: steel towers of three arms going out over the flat, six conductors sagging between them. */
export function buildPowerLine(w) {
  const A = farRig(w, 'far-power-line', 400), N = 7, posts = [], yaw = Math.atan2(26, 44), across = [Math.cos(yaw), -Math.sin(yaw)];
  for (let i = 0; i < N; i++) {
    const x = 26 + i * 26, z = 128 + i * 44, y = w.getTerrainHeight(x, z) - 0.5, H = 33, tips = [];
    A.within([x, y, z], () => {
      A.lattice('steel', [0, 0, 0], [0, 19, 0], 6.4, 1.9, { n: 6, chord: 0.24, brace: 0.13, cross: true });
      A.lattice('steel', [0, 19, 0], [0, H - 2.4, 0], 1.9, 1.2, { n: 9, chord: 0.2, brace: 0.1 });
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { A.beam('steel', [a * 0.6, H - 2.4, b * 0.6], [0, H, 0], 0.16, {}); A.box('wallConcrete', [1.3, 1.6, 1.3], [a * 3.2, 0.4, b * 3.2], {}); }
      for (const [h, r] of [[20, 5.4], [24.6, 7.0], [29.2, 4.8]]) for (const s of [-1, 1]) {
        for (const q of [-0.7, 0.7]) { A.beam('steel', [s * 0.7, h, q], [s * r, h, 0], 0.14, {}); A.beam('steel', [s * 0.6, h + 1.7, q], [s * r, h + 0.06, 0], 0.12, {}); }
        for (const t of [0.35, 0.65]) A.beam('steel', [s * mix(0.7, r, t), h, 0], [s * mix(0.7, r, t), h + 1.7 * (1 - t), 0], 0.09, {});
        // The string of insulators, disc over disc, and the clamp the conductor lies in.
        for (let k = 0; k < 6; k++) A.lathe('paintCream', [[0.05, 0], [0.19, -0.1], [0.19, -0.05], [0.05, 0.12]], 5, [s * r, h - 0.25 - k * 0.2, 0]);
        A.rod('darkSteel', [s * r, h, 0], [s * r, h - 1.45, 0], 0.03, 5);
        tips.push([x + s * r * across[0], y + h - 1.45, z + s * r * across[1]]);
      }
    }, [0, yaw, 0]);
    tips.push([x, y + H, z]); posts.push(tips);
    if (i) tips.forEach((t, k) => A.cable('darkSteel', posts[i - 1][k], t, k === 6 ? 1.6 : 2.7, k === 6 ? 0.035 : 0.055, 14, 4));
  }
  return done(A);
}

/** THE PIT HEAD, south-west: the headframe with its two wheels, the winding house its ropes run to, the screens, the tip beyond. */
export function buildPitHead(w) {
  const A = farRig(w, 'far-pit-head'), x = -150, z = 118, y = bed(w, x - 14, x + 34, z - 12, z + 12) - 0.2, top = y + 27;
  A.within([x, 0, z], () => {
    for (const s of [-1, 1]) {
      for (const e of [-1, 1]) A.lattice('rusted', [e * 3.6, y, s * 3.4], [e * 2.2, top, s * 2.4], 0.9, 0.7, { n: 20, chord: 0.2, brace: 0.1 });
      A.lattice('rusted', [20, y, s * 5], [2.4, top - 0.4, s * 2.4], 1.3, 0.9, { n: 22, chord: 0.24, brace: 0.12 });
      for (let k = 0; k < 4; k++) { const h0 = k / 4, h1 = (k + 1) / 4, a = t => mix(3.6, 2.2, t), b = t => mix(3.4, 2.4, t); A.beam('rusted', [-a(h0), mix(y, top, h0), s * b(h0)], [a(h1), mix(y, top, h1), s * b(h1)], 0.2, {}); A.beam('rusted', [a(h0), mix(y, top, h0), s * b(h0)], [-a(h1), mix(y, top, h1), s * b(h1)], 0.2, {}); A.beam('rusted', [-a(h1), mix(y, top, h1), s * b(h1)], [a(h1), mix(y, top, h1), s * b(h1)], 0.26, {}); }
    }
    for (let k = 1; k <= 4; k++) for (const e of [-1, 1]) { const t = k / 4; A.beam('rusted', [e * mix(3.6, 2.2, t), mix(y, top, t), -mix(3.4, 2.4, t)], [e * mix(3.6, 2.2, t), mix(y, top, t), mix(3.4, 2.4, t)], 0.26, {}); }
    for (const t of [0.3, 0.6]) A.beam('rusted', [mix(20, 2.4, t), mix(y, top, t), -mix(5, 2.4, t)], [mix(20, 2.4, t), mix(y, top, t), mix(5, 2.4, t)], 0.4, {});
    A.span('deckPlate', -4, 4.4, top, top + 0.2, -4, 4, {}); A.rail('rusted', [[-3.9, top + 0.2, -3.9], [4.3, top + 0.2, -3.9], [4.3, top + 0.2, 3.9], [-3.9, top + 0.2, 3.9], [-3.9, top + 0.2, -3.9]], { step: 1.6, r: 0.05 });
    // The two wheels side by side over the shaft, a small roof over them, the ropes slanting to the drum.
    for (const s of [-1.1, 1.1]) {
      A.within([0, top + 3.1, s], () => { A.ring('paintBlack', 0, 0, 0, 2.6, 0.17, { n: 40, sides: 7 }); A.cyl('oldIron', 0.34, 0.34, 0.7, 12, [0, 0, 0], {}); for (let i = 0; i < 12; i++) { const [a, b] = polar(2.55, i / 12 * TAU); A.rod('oldIron', [0, i % 2 ? 0.25 : -0.25, 0], [a, 0, b], 0.06, 5); } }, [Math.PI / 2, 0, 0]);
      for (const q of [-0.6, 0.6]) { A.beam('rusted', [-1.5, top + 0.2, s + q], [0, top + 3.0, s + q], 0.24, {}); A.beam('rusted', [1.5, top + 0.2, s + q], [0, top + 3.0, s + q], 0.24, {}); }
      A.rod('darkSteel', [-2.6, top + 3.1, s], [-2.6, y, s], 0.05, 5); A.rod('darkSteel', [0.9, top + 5.5, s], [33, y + 5.2, s * 1.4], 0.05, 5);
    }
    // The bank: a boarded house round the shaft's mouth, a gantry for the tubs to the screens.
    A.span('farSheet', -6.5, 6.5, y, y + 6, -5.5, 5.5, {}); A.gable(-6.5, 6.5, -5.5, 5.5, y + 6, 2, { frames: [], pitch: 0.5, tie: false });
    A.box('farBrick', [12, 8.5, 13], [37.5, y + 4.25, 0], {}); for (const q of [31.75, 43.25]) A.skin('farBrick', 1, 1, (u, v) => [q, y + 8.4 + v * 3.3, (u - 0.5) * 12.6 * (1 - v) * 0.999], { flip: q > 40 }); A.gable(31.5, 43.5, -6.5, 6.5, y + 8.5, 3.4, { frames: [], pitch: 0.5, tie: false, vent: 0.5 }); for (const q of [-3.6, 0, 3.6]) { A.box('window', [0.1, 4.2, 1.7], [31.46, y + 3.6, q], {}); A.box('wallConcrete', [0.4, 0.3, 2.3], [31.4, y + 1.35, q], {}); }
    for (const s of [-6.55, 6.55]) for (let i = 0; i < 4; i++) { A.box('window', [1.6, 4.2, 0.1], [33.2 + i * 2.9, y + 3.8, s], {}); A.box('wallConcrete', [2.2, 0.3, 0.4], [33.2 + i * 2.9, y + 1.55, s], {}); }
    A.truss('rusted', [-6.4, y + 5.2, 1.3], [-30, y + 9, 1.3], 2.2, 10, { chord: 0.2, post: 0.14, brace: 0.12, plates: false }); A.truss('rusted', [-6.4, y + 5.2, -1.3], [-30, y + 9, -1.3], 2.2, 10, { chord: 0.2, post: 0.14, brace: 0.12, plates: false });
    for (let i = 0; i < 24; i++) { const p = mix3([-6.4, y + 5.2, 0], [-30, y + 9, 0], (i + 0.5) / 24); A.box('timber', [0.9, 0.14, 2.7], p, {}); } for (const t of [0.34, 0.68]) for (const s of [-1, 1]) A.beam('rusted', [mix(-6.4, -30, t), w.getTerrainHeight(x + mix(-6.4, -30, t), z) - 0.4, s * 2.2], [mix(-6.4, -30, t), mix(y + 5.2, y + 9, t), s * 1.2], 0.3, {});
    const sy = w.getTerrainHeight(x - 36, z) - 0.6; A.box('farSheet', [12, 9, 11], [-36, y + 10.5, 0], {}); A.gable(-42, -30, -5.5, 5.5, y + 15, 2.6, { frames: [], pitch: 0.5, tie: false }); for (const a of [-41.4, -36, -30.6]) for (const s of [-5, 0, 5]) A.beam('timber', [a, sy, s], [a, y + 6.2, s], 0.5, {}); for (const s of [-3, 0, 3]) A.lathe('rusted', [[1.4, 0], [0.5, -2.4], [0.5, -3]], 8, [-36, y + 6, s]);
  });
  A.chimney(x + 38, z + 15, 30, 1.9, 1.15, { sides: 8, key: 'farBrick', y: w.getTerrainHeight(x + 38, z + 15) - 0.3, hoops: 6 });
  return done(A);
}

/** THE COKE OVENS, west: forty doors between their buckstays, standpipes and a collecting main, the larry car, the coal tower, the quench tower. */
export function buildOvens(w) {
  const A = farRig(w, 'far-coke-ovens'), x = -210, z0 = -86, z1 = 26, y = bed(w, x - 12, x + 16, z0 - 24, z1 + 4) - 0.2, H = 10, W = 6.6, n = 26, p = (z1 - z0) / n;
  A.span('farBrick', x - W, x + W, y, y + H, z0, z1, {}); A.span('wallConcrete', x - W - 1.6, x + W + 2.4, y, y + 2.2, z0 - 1, z1 + 1, {}); A.span('concrete', x - W - 0.4, x + W + 0.4, y + H, y + H + 0.5, z0 - 0.5, z1 + 0.5, {});
  for (let i = 0; i <= n; i++) {
    const z = z0 + i * p;
    for (const s of [-1, 1]) A.beam('darkSteel', [x + s * (W + 0.25), y + 2, z], [x + s * (W + 0.25), y + H + 1.3, z], [0.5, 0.36], {});
    A.rod('darkSteel', [x - W - 0.3, y + H + 1.1, z], [x + W + 0.3, y + H + 1.1, z], 0.06, 5);
    if (i === n) break;
    const c = z + p / 2, open = i === 17;
    // A door: its frame, its slab, the latch bars, the little leveller door over it; one stands open on the dark.
    A.box('rusted', [0.4, 7.0, 2.0], [x + W + 0.1, y + 5.8, c], {}); A.box(open ? 'caseDark' : 'oldIron', [0.4, 6.5, 1.35], [x + W + 0.24, y + 5.8, c], {});
    if (!open) for (const h of [4.0, 5.8, 7.6]) A.box('darkSteel', [0.26, 0.3, 2.3], [x + W + 0.5, y + h, c], {});
    // Its standpipe, goosenecked into the main, and three charging lids.
    A.tube('rusted', [[x - 4.6, y + H + 0.3, c], [x - 4.6, y + H + 3.2, c], [x - 5.2, y + H + 3.9, c], [x - 6.4, y + H + 3.5, c]], 0.3, 8, 8); for (const q of [-2, 0.6, 3.2]) A.cyl('oldIron', 0.42, 0.5, 0.22, 10, [x + q, y + H + 0.6, c], {});
  }
  A.rod('rusted', [x - 6.6, y + H + 3.3, z0], [x - 6.6, y + H + 3.3, z1], 0.75, 14); for (let i = 0; i <= 8; i++) A.beam('darkSteel', [x - 6.6, y + H, mix(z0 + 1, z1 - 1, i / 8)], [x - 6.6, y + H + 2.7, mix(z0 + 1, z1 - 1, i / 8)], 0.3, {});
  A.rail('rusted', [[x + W + 0.2, y + H + 0.5, z0], [x + W + 0.2, y + H + 0.5, z1]], { step: 2.4, r: 0.05 });
  // The larry car on its rails along the top, four hoppers on a frame.
  for (const q of [-3.4, 4.4]) A.box('steel', [0.14, 0.2, z1 - z0], [x + q, y + H + 0.6, (z0 + z1) / 2], {});
  A.box('darkSteel', [8.6, 0.5, 6], [x + 0.5, y + H + 1.7, -12], {}); for (const a of [-3.4, 4.4]) for (const b of [-2.4, 2.4]) A.cyl('oldIron', 0.5, 0.5, 0.3, 12, [x + a, y + H + 1.15, -12 + b], { rot: [0, 0, Math.PI / 2] }); for (const q of [-2, 0.6, 3.2]) A.lathe('rusted', [[0.4, -1], [0.5, 0], [1.25, 1.6], [1.25, 3.4], [1.15, 3.4], [1.1, 1.7]], 14, [x + q, y + H + 1.9, -12]); A.box('paintCream', [2, 2.4, 1.8], [x + 5.4, y + H + 3.1, -10.4], {}); A.box('caseDark', [2.05, 0.9, 1.5], [x + 5.4, y + H + 3.5, -10.4], {});
  // The coal tower over the battery's middle, on legs, with its slanting conveyor.
  const cz = -34; for (const a of [-5.6, 5.6]) for (const b of [-5, 5]) A.box('wallConcrete', [1.5, 8.6, 1.5], [x + a, y + H + 4.6, cz + b], {}); A.box('wallConcrete', [13, 13, 12], [x, y + H + 15.2, cz], {}); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) A.box('wallConcrete', [0.5, 13, 0.4], [x - 5.6 + i * 2.8, y + H + 15.2, cz + s * 6.1], {}); for (let i = 0; i < 5; i++) A.box('wallConcrete', [0.4, 13, 0.5], [x + 6.6, y + H + 15.2, cz - 5 + i * 2.5], {});
  A.box('farSheet', [9, 4, 9], [x, y + H + 23.6, cz], {}); A.gable(x - 4.5, x + 4.5, cz - 4.5, cz + 4.5, y + H + 25.6, 1.5, { frames: [], pitch: 0.5, tie: false }); for (let i = 0; i < 3; i++) A.box('window', [0.1, 1.4, 1.8], [x + 4.55, y + H + 23.8, cz - 2.8 + i * 2.8], {});
  const foot = [x + 44, w.getTerrainHeight(x + 44, cz) + 1.2, cz], head = [x + 5, y + H + 22.6, cz]; for (const s of [-1.1, 1.1]) A.truss('rusted', [foot[0], foot[1], cz + s], [head[0], head[1], cz + s], 2.4, 16, { chord: 0.2, post: 0.12, brace: 0.1, plates: false }); A.corrugated('farSheet', [foot[0], foot[1] + 2.6, cz + 1.4], [head[0], head[1] + 2.6, cz + 1.4], [0, 0.5, -1.4], { pitch: 0.5 }); A.corrugated('farSheet', [foot[0], foot[1] + 2.6, cz - 1.4], [head[0], head[1] + 2.6, cz - 1.4], [0, 0.5, 1.4], { pitch: 0.5 });
  for (const t of [0.3, 0.6]) { const q = mix3(foot, head, t); for (const s of [-1, 1]) A.beam('rusted', [q[0], w.getTerrainHeight(q[0], cz) - 0.4, cz + s * 3], [q[0], q[1], cz + s * 1.1], 0.34, {}); A.beam('rusted', [q[0], mix(0, q[1], 0.5), cz - 2.05], [q[0], mix(0, q[1], 0.5), cz + 2.05], 0.24, {}); } A.box('farSheet', [6, 5, 6], [foot[0], foot[1] + 0.6, cz], {});
  // The quench tower: a tapering box of boards in a timber frame, black at the mouth, the coke car on the track before it.
  const qz = z0 - 14, Q = 5.4, q1 = 3.6, qy = w.getTerrainHeight(x + 5, qz) - 0.4, T = 24;
  for (const s of [-1, 1]) for (const b of [-1, 1]) A.beam('timber', [x + 5 + s * Q, qy, qz + b * Q], [x + 5 + s * q1, qy + T, qz + b * q1], 0.7, {});
  for (let i = 0; i < 27; i++) { const t0 = 0.2 + i / 27 * 0.8, r = mix(Q, q1, t0) + 0.1, h = qy + T * t0; for (const s of [-1, 1]) { A.box('timber', [r * 2 + 0.3, 0.62, 0.12], [x + 5, h, qz + s * r], { rot: [-s * 0.18, 0, 0] }); A.box('timber', [0.12, 0.62, r * 2 + 0.3], [x + 5 + s * r, h, qz], { rot: [0, 0, s * 0.18] }); } }
  for (const t of [0.19, 0.46, 0.73, 1]) { const r = mix(Q, q1, t) + 0.3; for (const s of [-1, 1]) { A.box('timber', [r * 2 + 0.6, 0.5, 0.4], [x + 5, qy + T * t, qz + s * r], {}); A.box('timber', [0.4, 0.5, r * 2 + 0.6], [x + 5 + s * r, qy + T * t, qz], {}); } }
  A.box('caseDark', [q1 * 2, 0.1, q1 * 2], [x + 5, qy + T - 1.2, qz], {}); A.box('caseDark', [Q * 1.7, 4.2, Q * 1.7], [x + 5, qy + 2.2, qz], {});
  for (const q of [10.6, 12.6]) A.box('steel', [0.14, 0.2, z1 - qz + 6], [x + q, y + 0.55, (z1 + qz) / 2], {}); A.box('concrete', [4, 0.5, z1 - qz + 6], [x + 11.6, y + 0.2, (z1 + qz) / 2], {});
  A.box('darkSteel', [3, 0.5, 13], [x + 11.6, y + 1.5, -62], {}); A.box('rusted', [3.2, 2.0, 12.6], [x + 11.9, y + 2.7, -62], { taper: null }); for (let i = 0; i < 9; i++) A.box('darkSteel', [3.4, 2.1, 0.16], [x + 11.9, y + 2.7, -67.6 + i * 1.4], {}); for (const b of [-5, -3.4, 3.4, 5]) A.cyl('oldIron', 0.5, 0.5, 2.3, 12, [x + 11.6, y + 1.05, -62 + b], { rot: [0, 0, Math.PI / 2] });
  for (const [dz, h, r] of [[-72, 40, 2.0], [14, 46, 2.2]]) A.chimney(x - 15, dz, h, r, r * 0.62, { sides: 24, key: 'farBrick', y: w.getTerrainHeight(x - 15, dz) - 0.3, hoops: 8 });
  return done(A);
}

export const FAR_WORKS = [buildColdWorks, buildViaduct, buildBigHolder, buildPowerLine, buildPitHead, buildOvens];
