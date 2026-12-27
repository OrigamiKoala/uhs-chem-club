/**
 * lanternfall/works/dish.js — the big listening dish on the plain southwest of the camp: twenty-one metres across, on a turning iron mount over a
 * ring of concrete, tilted at the aurora.
 */

import * as THREE from 'three';
import { Works, polygon, TAU, mix, mix3, rng, fbm2 } from './kit.js';

export const DISH = { x: -42, z: 106, axis: 11.2, R: 10.6, f: 8.2, az: 0.52, el: 0.72 };

export function buildDish(w) {
  const A = new Works(w, 'lanternfall-dish', { cell: 1000 }), g = w.plan.landHeight(DISH.x, DISH.z), { R, f, axis } = DISH, r = rng(606);
  A.at(DISH.x, g, DISH.z, Math.PI - DISH.az, () => {
    // The footing: a ring wall with its rail, a pintle block in the middle.
    A.lathe('footing', [[5.7, -0.6], [5.7, 0.75], [5.6, 0.85], [4.7, 0.85], [4.6, 0.75], [4.6, -0.6]], 48, [0, 0, 0]);
    A.ring('steelOut', 0, 0.92, 0, 5.15, 0.07, { n: 60, seg: 6 }); A.cyl('footing', 1.3, 1.5, 1.6, 24, [0, 0.2, 0]);
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; A.box('steelOut', [0.3, 0.05, 0.5], [Math.sin(a) * 5.15, 0.87, Math.cos(a) * 5.15], { rot: [0, a, 0], solid: false }); }
    // The mount: four bogies on the rail, a square of girders, two lattice towers to the bearings.
    const B = 3.64;
    for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      A.box('ironGrey', [1.5, 0.5, 0.5], [sx * B, 1.5, sz * B], { rot: [0, sx * sz * Math.PI / 4, 0], c: 0.04 });
      for (const q of [-0.45, 0.45]) { const c = Math.SQRT1_2 * q; A.cyl('steelOut', 0.24, 0.24, 0.16, 18, [sx * B + c, 1.2, sz * B - sx * sz * c], { rot: [0, -sx * sz * Math.PI / 4 * 1, Math.PI / 2 * 0 ], solid: false }); }
    }
    for (const s of [-1, 1]) { A.joist('ironGrey', [s * B, 1.95, -B - 0.3], [s * B, 1.95, B + 0.3], 0.5, 0.3, 0.035); A.joist('ironGrey', [-B, 1.95, s * B], [B, 1.95, s * B], 0.5, 0.3, 0.035); A.bar('ironGrey', [-B, 1.95, s * B], [B, 1.95, -s * B], 0.09, 8); }
    A.cyl('ironGrey', 0.8, 0.95, 1.2, 24, [0, 1.6, 0], { bevel: 0.05 });
    for (const s of [-1, 1]) {
      const X = s * B, top = [X * 1.0, axis - 0.55, 0], foot = [[X, 2.2, -B], [X, 2.2, B]];
      for (const q of foot) A.beam('ironGrey', q, top, [0.24, 0.24]);
      A.beam('ironGrey', [X, 2.2, 0], top, [0.18, 0.18]);
      for (let k = 1; k < 4; k++) { const t = k / 4, a = mix3(foot[0], top, t), b = mix3(foot[1], top, t); A.beam('ironGrey', a, b, [0.12, 0.12]); const p = mix3(foot[0], top, t - 0.25), q = mix3(foot[1], top, t - 0.25), m = [X, a[1], 0], m0 = [X, p[1], 0]; A.bar('ironGrey', p, m, 0.045, 6); A.bar('ironGrey', q, m, 0.045, 6); A.bar('ironGrey', m0, a, 0.045, 6); A.bar('ironGrey', m0, b, 0.045, 6); for (const v of [a, b, m]) A.box('ironGrey', [0.05, 0.42, 0.42], [v[0] + s * 0.14, v[1], v[2]], { solid: false }); }
      // Bearing: a cap, its bolts, the trunnion.
      A.box('ironRed', [0.7, 0.75, 0.9], [X, axis - 0.35, 0], { c: 0.06 }); A.cyl('ironRed', 0.5, 0.5, 0.7, 24, [X, axis, 0], { rot: [0, 0, Math.PI / 2], bevel: 0.05, solid: false }); A.cyl('steelOut', 0.24, 0.24, 1.2, 18, [X - s * 0.25, axis, 0], { rot: [0, 0, Math.PI / 2], solid: false });
      for (const z of [-0.36, 0.36]) A.cyl('steelOut', 0.06, 0.06, 0.24, 6, [X, axis + 0.42, z], { solid: false });
    }
    for (const z of [-1.8, 1.8]) A.bar('ironGrey', [-B, 5.0, z], [B, 5.0, z], 0.07, 8, { solid: true });
    // The control room between the towers, a stair round to it.
    A.box('ironWhite', [4.6, 2.5, 3.1], [0, 3.55, -0.2], { c: 0.04 }); A.box('ironGrey', [5.0, 0.12, 5.0], [0, 2.24, 0.3], { solid: true });
    for (let x = -2.2; x <= 2.21; x += 0.44) for (const z of [-1.77, 1.37]) A.box('ironWhite', [0.05, 2.5, 0.04], [x, 3.55, z], { solid: false });
    A.door(1.4, 2.3, 1.37, 0, 0.9, 2.0, { key: 'ironRed', frame: 'ironGrey' }); A.window(-0.6, 3.75, 1.37, 0, 1.7, 0.85, { nx: 4, ny: 1, frame: 'ironGrey' });
    A.snow(-2.3, 2.3, -1.75, 1.35, 4.8, 0.3, { seed: 4 }); A.rail('steelOut', [[2.45, 2.3, 2.75], [-2.45, 2.3, 2.75], [-2.45, 2.3, 1.45]], { step: 1.2 }); A.icicles([-2.3, 4.82, 1.36], [2.3, 4.82, 1.36], { len: 0.6, per: 5, seed: 12 });
    A.stair('ironGrey', [2.2, 0.05, 7.0], [2.2, 2.3, 4.2], 0.95, { snow: true }); A.box('ironGrey', [1.1, 0.08, 1.6], [2.2, 2.26, 3.5]); A.lamp(0.45, 4.35, 1.62, { s: 1.3, intensity: 11 });

    // THE DISH, about its own axis (+y), tipped back from the zenith.
    const tip = new THREE.Matrix4().makeRotationX(Math.PI / 2 - DISH.el).setPosition(0, axis, 0), hub = 2.1;
    A.within(tip, () => {
      const y0 = 1.5, bowl = q => y0 + q * q / (4 * f), P = (a, q, y) => [Math.sin(a) * q, y, Math.cos(a) * q];
      // Its panels, four courses, each a little apart from the next; the face white, the back bare.
      const course = [[1.15, 3.4, 12], [3.4, 5.9, 24], [5.9, 8.4, 24], [8.4, R, 48]];
      course.forEach(([q0, q1, n], c) => { for (let i = 0; i < n; i++) {
        const a0 = (i + 0.006 * n / 24) / n * TAU, a1 = (i + 1 - 0.006 * n / 24) / n * TAU, off = (r() - 0.5) * 0.016, G = 0.02;
        for (const [key, lift, back] of [['dishWhite', 0, false], ['ironGrey', -0.07, true]]) A.skin(key, 3, 4, (u, v) => { const q = mix(q0 + G, q1 - G, v); return P(mix(a0, a1, u), q, bowl(q) + lift + off); }, { flip: !back });
        A.run('ironGrey', [0, 1, 2, 3, 4].map(k => { const q = mix(q0, q1, k / 4); return P(a0, q, bowl(q) - 0.05); }), 0.03, 4);
      } });
      A.lathe('ironGrey', [[R - 0.02, bowl(R) - 0.12], [R + 0.05, bowl(R) - 0.1], [R + 0.05, bowl(R) + 0.05], [R - 0.02, bowl(R) + 0.04]], 72, [0, 0, 0], { solid: false });
      // The ribs that hold its shape: each a truss from the hub, hoops through them.
      const deep = q => bowl(q) - mix(2.3, 0.25, Math.pow((q - 1.2) / (R - 1.2), 0.8)), qs = [1.4, 3.0, 4.6, 6.2, 7.8, 9.3, R - 0.05];
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * TAU;
        for (let k = 1; k < qs.length; k++) {
          const p = P(a, qs[k - 1], bowl(qs[k - 1]) - 0.1), q = P(a, qs[k], bowl(qs[k]) - 0.1), u = P(a, qs[k - 1], deep(qs[k - 1])), v = P(a, qs[k], deep(qs[k]));
          A.bar('ironGrey', u, v, 0.05, 6, { solid: i % 6 === 0 }); A.bar('ironGrey', p, q, 0.035, 5); A.bar('ironGrey', q, v, 0.025, 5); A.bar('ironGrey', k % 2 ? u : p, k % 2 ? q : v, 0.025, 5);
          const b = (i + 1) / 24 * TAU; if (k > 0) A.bar('ironGrey', v, P(b, qs[k], deep(qs[k])), 0.03, 5); if (k > 1 && k % 2 === 0) { A.bar('ironGrey', v, P(b, qs[k - 1], deep(qs[k - 1])), 0.02, 4); }
        }
      }
      A.cyl('ironGrey', 1.45, 1.45, 2.6, 28, [0, 0.35, 0], { bevel: 0.06 }); A.cyl('ironRed', 1.2, 1.2, 0.5, 24, [0, -1.15, 0], { bevel: 0.05, solid: false });
      for (const s of [-1, 1]) { A.beam('ironGrey', [0, 0, 0], [s * 3.2, 0, 0], [0.55, 0.7], { c: 0.03, solid: false }); }
      // Four legs to the focus and what listens there.
      const F = y0 + f; for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU, q = 7.4; A.lattice('ironGrey', P(a, q, bowl(q)), P(a, 0.55, F - 0.1), 0.34, 0.24, { sides: 3, chord: 0.055, brace: 0.016, solid: true }); }
      A.cyl('ironRed', 0.55, 0.55, 1.3, 20, [0, F + 0.45, 0], { bevel: 0.05 }); A.lathe('brassOut', [[0.42, -0.62], [0.3, -0.3], [0.17, -0.12], [0.17, 0.1]], 20, [0, F - 0.15, 0], { solid: false }); A.ring('ironGrey', 0, F + 0.0, 0, 0.72, 0.05, { n: 24 });
      for (let i = 0; i < 10; i++) { const p = P(Math.PI / 4, mix(7.4, 0.6, i / 10), mix(bowl(7.4), F, i / 10) + 0.12), q = P(Math.PI / 4, mix(7.4, 0.6, (i + 1) / 10), mix(bowl(7.4), F, (i + 1) / 10) + 0.12); A.bar('ironBlack', p, q, 0.035, 5); }
      // Snow that has slid down and lodged in the low side of the bowl.
      A.skin('snow', 26, 10, (u, v) => { const a = (u - 0.5) * 1.75, q = mix(5.2 + 1.6 * Math.abs(u - 0.5) * 2, R - 0.12, v), rim = u === 0 || u === 1 || v === 0; return P(a, q, bowl(q) + (rim ? -0.02 : 0.5 * v * (0.5 + 0.7 * fbm2(u * 7, v * 3, 23, 3)) * Math.sqrt(Math.sin(Math.PI * u)))); }, { flip: true });
      // The toothed arc it is tipped by, and the weights that balance it.
      const arc = 3.1; for (const x of [-0.5, 0.5]) { A.run('ironRed', Array.from({ length: 21 }, (_, i) => { const a = mix(-1.1, 1.1, i / 20) + Math.PI; return [x, Math.cos(a) * arc, Math.sin(a) * arc]; }), 0.09, 6); for (const a of [-1.05, 0, 1.05]) A.beam('ironRed', [x, -0.8, 0], [x, Math.cos(a + Math.PI) * arc, Math.sin(a + Math.PI) * arc], [0.1, 0.16], { solid: false }); }
      for (let i = 0; i < 44; i++) { const a = mix(-1.08, 1.08, i / 43) + Math.PI; A.box('ironRed', [1.0, 0.1, 0.055], [0, Math.cos(a) * (arc + 0.07), Math.sin(a) * (arc + 0.07)], { rot: [a, 0, 0], solid: false }); }
      for (const s of [-1, 1]) A.box('ironBlack', [1.1, 1.0, 1.3], [s * 2.1, -1.9, 0], { c: 0.05 });
      for (const s of [-1, 1]) A.beam('ironGrey', [s * 2.1, -1.5, 0], [s * 2.1, 0, 0], [0.2, 0.3], { solid: false });
    });
    // Icicles along its lowest edge, straight down whatever way it tips.
    const v3 = (a, q, y) => new THREE.Vector3(Math.sin(a) * q, y, Math.cos(a) * q).applyMatrix4(tip).toArray(), yr = 1.5 + R * R / (4 * f);
    for (let i = -8; i < 8; i++) A.icicles(v3(i * 0.09, R + 0.04, yr - 0.06), v3((i + 1) * 0.09, R + 0.04, yr - 0.06), { len: 0.8, per: 4, seed: 90 + i });
    A.drift(0, 0, 5.6, 9.5, 1.1, 4, 40);
  });
  // The cable from it to the comms mast's hut, on short posts; a hut for the spares; three small dishes and a row of whip aerials listening with it.
  const y = (x, z) => w.plan.landHeight(x, z), run = [[-37, 98], [-33.5, 94], [-29.5, 90], [-26, 87.5]];
  run.forEach(([x, z], i) => { A.rod('logOut', [x, y(x, z) - 0.2, z], [x, y(x, z) + 1.0, z], 0.07, 8); if (i) { const [a, b] = run[i - 1]; for (const s of [0.95, 0.8]) A.cable('ironBlack', [a, y(a, b) + s, b], [x, y(x, z) + s, z], 0.22, 0.03, 8, 5); } });
  for (const [x, z, a] of [[-56, 92, 0.5], [-61, 99, 0.5], [-66, 106, 0.5]]) A.at(x, y(x, z), z, Math.PI - a, () => {
    A.cyl('footing', 0.9, 1.1, 0.7, 16, [0, 0.1, 0]); A.cyl('ironGrey', 0.2, 0.28, 2.6, 14, [0, 1.7, 0]); A.box('ironGrey', [0.7, 0.5, 0.6], [0, 3.0, 0], { c: 0.05 });
    A.within(new THREE.Matrix4().makeRotationX(0.85).setPosition(0, 3.2, 0), () => { const q = 1.9, fy = u => 0.45 + u * u / 5.2; A.skin('dishWhite', 28, 5, (u, v) => { const s = mix(0.05, q, v); return [Math.sin(u * TAU) * s, fy(s), Math.cos(u * TAU) * s]; }, { flip: true, solid: true }); A.skin('ironGrey', 28, 5, (u, v) => { const s = mix(0.05, q, v); return [Math.sin(u * TAU) * s, fy(s) - 0.05, Math.cos(u * TAU) * s]; }); A.ring('ironGrey', 0, fy(q), 0, q, 0.035, { n: 28 }); for (let i = 0; i < 3; i++) { const t = i / 3 * TAU; A.bar('ironGrey', [Math.sin(t) * q * 0.9, fy(q * 0.9), Math.cos(t) * q * 0.9], [0, 2.0, 0], 0.02, 5); } A.cyl('ironRed', 0.12, 0.12, 0.35, 12, [0, 2.05, 0], { solid: false }); for (let i = 0; i < 8; i++) { const t = i / 8 * TAU; A.bar('ironGrey', [0, 0.15, 0], [Math.sin(t) * q * 0.9, fy(q * 0.9) - 0.06, Math.cos(t) * q * 0.9], 0.022, 5); } });
    A.drift(0, 0, 0.9, 2.8, 0.5, x, 18);
  });
  return { groups: [A.done()] };
}
