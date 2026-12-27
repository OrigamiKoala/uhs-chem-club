/**
 * ember/works/sulphur.js — THE SULPHUR WORKS, on the third terrace, east.
 *
 * The fumaroles' gas is led through long clay pipes. As it cools the sulphur in it goes from vapour to a red liquid, which runs out of the pipes' ends and
 * freezes yellow in pans. Broken up, it goes along the belt and over the stacker onto the block.
 */

import { EmberWorks, TAU, mix, noise3, rng, kit } from './kit.js';

export function buildSulphur(W) {
  const w = new EmberWorks(W, 'works-sulphur', { cell: 60 }), Y = 17.95, vents = [], land = (x, z) => W.plan.landHeight(x, z) - Y;
  w.at(0, Y, 0, 0, () => {
    // Clay condensing pipes: five runs down from the fumarole bank, jointed, on props, crusted where they leak.
    for (let i = 0; i < 5; i++) {
      const x0 = 101.4 + i * 1.7, z0 = 41.4, x1 = 101.0 + i * 1.9, z1 = 32.2, n = 11, P = Array.from({ length: n + 1 }, (_, k) => { const t = k / n; return [mix(x0, x1, t) + Math.sin(k * 1.9 + i) * 0.05, mix(3.4, 1.0, t) - Math.sin(t * Math.PI) * 0.25, mix(z0, z1, t)]; });
      for (let k = 0; k < n; k++) { w.rod('terracotta', P[k], P[k + 1], 0.24, 14, { solid: k % 3 === 0 }); const d = P[k + 1].map((v, q) => v - P[k][q]); w.along(P[k], d, () => { w.cyl('terracotta', 0.3, 0.3, 0.24, 14, [0, 0.06, 0], { bevel: 0.03, solid: false }); w.cyl('sulphur', 0.285 + w.rnd() * 0.04, 0.26, 0.1 + w.rnd() * 0.1, 10, [0, -0.08, 0], { solid: false }); }); if (k % 2 === 1) { w.beam('timber', [P[k][0] - 0.2, land(P[k][0], P[k][2]) - 0.3, P[k][2]], [P[k][0] - 0.05, P[k][1] - 0.2, P[k][2]], [0.1, 0.1], {}); w.beam('timber', [P[k][0] + 0.2, land(P[k][0], P[k][2]) - 0.3, P[k][2]], [P[k][0] + 0.05, P[k][1] - 0.2, P[k][2]], [0.1, 0.1], { solid: false }); } }
      const e = P[n]; for (let k = 0; k < 9; k++) { const a = w.rnd() * TAU, h = 0.2 + w.rnd() * 0.5; w.cyl('sulphur', 0.05, 0.01, h, 6, [e[0] + Math.cos(a) * 0.2, e[1] - 0.2 - h / 2, e[2] + Math.sin(a) * 0.08], { solid: false }); }
      // The pan it runs into: a tongue of frozen sulphur in a timber curb.
      w.skin('sulphur', 12, 12, (u, v) => { const x = e[0] + (u - 0.5) * 1.5, z = e[2] - 1.5 + v * 1.6, edge = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 6); return [x, land(x, z) + 0.12 + edge * (0.14 + 0.3 * Math.max(0, v - 0.4) + noise3(x * 2.2, 0, z * 2.2, 8) * 0.22), z]; }, { flip: true });
      for (const [a, b, c, d] of [[-0.82, 0.82, -1.62, -1.5], [-0.84, -0.74, -1.5, 0.14], [0.74, 0.84, -1.5, 0.14]]) w.span('timber', e[0] + a, e[0] + b, -0.3, 0.3, e[2] + c, e[2] + d, {});
      if (i % 2 === 0) vents.push({ x: e[0], y: Y + 0.8, z: e[2] - 0.2, size: 0.4, rise: 8, life: 8, rate: 0.45, tint: 0.95, alpha: 0.26 });
    }
    // The gathering hood over the bank they start from.
    w.span('brick', 100.4, 109.6, -0.6, 2.7, 41.6, 43.4, {}); w.span('brick', 100.1, 109.9, 2.7, 3.0, 41.4, 43.6, { solid: false }); for (const x of [102.6, 107.4]) { w.cyl('brick', 0.62, 0.8, 5.4, 18, [x, 5.6, 42.6], {}); w.cyl('rusted', 0.7, 0.7, 0.16, 18, [x, 8.2, 42.6], { solid: false }); vents.push({ x, y: Y + 8.6, z: 42.6, size: 1.0, rise: 24, life: 14, rate: 0.6, tint: 0.92, alpha: 0.3 }); }
    // The block: poured lift on lift inside sheets, its broken face toward the road.
    const X0 = 119, X1 = 131, Z0 = 27, Z1 = 38.4, H = 5.4, q = rng(4);
    const step = (x, z) => { const d = Math.max(0, 122.2 - x) / 3.4 + noise3(x * 0.5, 0, z * 0.5, 13) * 0.5; return Math.max(0.5, H - Math.floor(Math.max(0, d) * 4) * 1.15 + noise3(x * 0.8, 2, z * 0.8, 14) * 0.22); };
    const N = kit.lite ? 34 : 64; w.skin('sulphur', N, N, (u, v) => { const x = mix(X0 - 1, X1, u), z = mix(Z0, Z1, v), skirt = u === 0 || v === 0 || v === 1 || u === 1; const g = land(x, z) - 0.6; return [x, skirt ? g : Math.max(g, step(x, z)), z]; }, { flip: true });
    for (let k = 1; k < 5; k++) for (const z of [Z0 - 0.02, Z1 + 0.02]) w.span('sulphurPale', X0 + 3.4, X1 + 0.02, k * 1.05, k * 1.05 + 0.05, z - 0.03, z + 0.03, { solid: false });
    for (const z of [Z0 - 0.1, Z1 + 0.1]) { for (let x = X0 + 4; x <= X1; x += 1.8) w.beam('rusted', [x, land(x, z) - 0.4, z], [x, H + 0.5, z], [0.14, 0.12], {}); w.sheetWall('rusted', X0 + 6.4, X1 + 0.1, 3.2, H + 0.4, z, 0.04); }
    for (let i = 0; i < 40; i++) { const x = 118.4 - q() * q() * 5, z = mix(Z0 + 0.5, Z1 - 0.5, q()), s = 0.16 + q() * 0.6; w.lump('sulphur', [x, land(x, z) + s * 0.3, z], s, i); }
    // The stacker: a belt on a lattice boom, rising over the block, on a wheeled trestle.
    const a = [109.6, 1.5, 28.6], b = [124.4, 9.4, 32.2], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d);
    w.lattice('orangeP', [a[0], a[1] - 0.5, a[2]], [b[0], b[1] - 0.5, b[2]], 0.95, 0.8, { n: 16, chord: 0.08, brace: 0.024 }); w.beam('cable', a, b, [0.72, 0.03], { solid: false }); w.beam('cable', [a[0], a[1] - 0.95, a[2]], [b[0], b[1] - 0.95, b[2]], [0.72, 0.02], { solid: false });
    for (let k = 0; k <= 20; k++) { const p = [0, 1, 2].map(i => a[i] + d[i] * k / 20), yaw = Math.atan2(d[0], d[2]); w.at(p[0], p[1] - 0.05, p[2], yaw, () => { w.cyl('gearDark', 0.055, 0.055, 0.5, 8, [0, 0, 0], { rot: [0, 0, Math.PI / 2], solid: false }); for (const s of [-1, 1]) w.cyl('gearDark', 0.05, 0.05, 0.28, 8, [s * 0.36, 0.06, 0], { rot: [0, 0, Math.PI / 2 + s * 0.5], solid: false }); if (k % 2) w.lump('sulphur', [(w.rnd() - 0.5) * 0.2, 0.13, 0], 0.3 + w.rnd() * 0.16, k); }); }
    for (const [p, r] of [[a, 0.3], [b, 0.34]]) w.at(p[0], p[1] - 0.42, p[2], Math.atan2(d[0], d[2]), () => w.cyl('gearDark', r, r, 0.85, 16, [0, 0, 0], { rot: [0, 0, Math.PI / 2], solid: false }));
    w.at(116.2, 0, 30.2, Math.atan2(d[0], d[2]), () => { const g = land(116.2, 30.2); for (const s of [-1, 1]) { w.beam('orangeP', [s * 1.6, g + 0.7, 0.9], [s * 0.5, 4.3, 0], [0.18, 0.18]); w.beam('orangeP', [s * 1.6, g + 0.7, -0.9], [s * 0.5, 4.3, 0], [0.18, 0.18]); w.beam('orangeP', [s * 1.6, g + 0.75, -1.2], [s * 1.6, g + 0.75, 1.2], [0.2, 0.24], {}); for (const z of [-0.9, 0.9]) { w.cyl('rubber', 0.52, 0.52, 0.34, 22, [s * 1.92, g + 0.5, z], { rot: [0, 0, Math.PI / 2], bevel: 0.08 }); w.cyl('yellowP', 0.26, 0.26, 0.36, 14, [s * 1.92, g + 0.5, z], { rot: [0, 0, Math.PI / 2], solid: false }); } } w.beam('orangeP', [-1.6, g + 0.75, 0], [1.6, g + 0.75, 0], [0.2, 0.2], { solid: false }); });
    // The hopper it is fed from, with its grizzly and ramp; skips of broken sulphur on their rails.
    w.at(108.8, 0, 28.4, 0, () => { const g = land(108.8, 28.4); for (const x of [-1.1, 1.1]) for (const z of [-1.1, 1.1]) w.beam('blueP', [x, g - 0.3, z], [x, 2.4, z], [0.16, 0.16]); const o = 1.35, i = 0.4; for (const [p, r] of [[[[-o, 3.6, -o], [o, 3.6, -o]], [[-i, 1.9, -i], [i, 1.9, -i]]], [[[o, 3.6, -o], [o, 3.6, o]], [[i, 1.9, -i], [i, 1.9, i]]], [[[o, 3.6, o], [-o, 3.6, o]], [[i, 1.9, i], [-i, 1.9, i]]], [[[-o, 3.6, o], [-o, 3.6, -o]], [[-i, 1.9, i], [-i, 1.9, -i]]]]) for (const flip of [true, false]) w.skin('rusted', 1, 1, (u, v) => { const A = p[0].map((c, k) => mix(c, p[1][k], u)), B = r[0].map((c, k) => mix(c, r[1][k], u)); return B.map((c, k) => mix(c, A[k], v)); }, { flip }); w.lump('sulphur', [0, 3.35, 0], 2.1, 3, { squash: 0.6 }); w.span('blueP', -1.4, 1.4, 3.55, 3.7, -1.42, -1.32, { solid: false }); w.span('blueP', -1.4, 1.4, 3.55, 3.7, 1.32, 1.42, { solid: false }); });
    const rz = 25.6; for (const s of [-0.3, 0.3]) w.beam('steel', [98.4, 0.12, rz + s], [114.6, 0.12, rz + s], [0.06, 0.1], { solid: false }); for (let x = 98.6; x < 114.6; x += 0.7) w.box('timber', [0.18, 0.12, 1.2], [x, land(x, rz) + 0.02, rz], { solid: false });
    for (const [x, f] of [[101.2, 1], [103.5, 1], [111.6, 0]]) w.at(x, 0.17, rz, 0, () => { w.slab('rusted', [[-0.55, 0.36], [0.55, 0.36], [0.85, 1.15], [-0.85, 1.15]], 0.9, [0, 0, 0]); w.beam('darkSteel', [-0.8, 0.28, 0], [0.8, 0.28, 0], [0.12, 0.5], { solid: false }); for (const sx of [-0.42, 0.42]) for (const s of [-1, 1]) w.cyl('steel', 0.17, 0.17, 0.06, 16, [sx, 0.17, s * 0.3], { rot: [Math.PI / 2, 0, 0], solid: false }); if (f) for (let k = 0; k < 6; k++) w.lump('sulphur', [-0.5 + k * 0.2, 1.16, (w.rnd() - 0.5) * 0.4], 0.42, k); });
    w.sign('sulphur', 2.6, [99.2, 2.1, 31], -Math.PI / 2, { post: 2.1 });
  });
  return { groups: [w.done()], vents };
}
