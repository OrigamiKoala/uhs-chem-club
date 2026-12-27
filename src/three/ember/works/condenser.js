/**
 * ember/works/condenser.js — THE AIR CONDENSER and the small turbine house it serves, on the second terrace, west.
 *
 * Eight fans, each wider than a room, blow up through roofs of finned tube. The spent steam comes in at the ridges, gives its heat to the
 * air through the fins, and runs back down inside the tubes as water. No water is lost, which is why it stands beside towers that lose it.
 */

import { EmberWorks, TAU, mix, kit } from './kit.js';

const CX = -118, CZ = -15.2, NX = 4, NZ = 2, C = 7.6, DECK = 12.6, RIDGE = 20.4;

export function buildCondenser(W) {
  const y = 5.95, w = new EmberWorks(W, 'works-condenser', { cell: 60 }), movers = [], hx = NX * C / 2, hz = NZ * C / 2;
  w.at(CX, y, CZ, 0, () => {
    // Legs: cast columns, braced crosswise, on pads.
    for (let i = 0; i <= NX; i++) for (let j = 0; j <= NZ; j++) {
      const x = -hx + i * C, z = -hz + j * C, g = w.land(x, z);
      w.span('concrete', x - 0.9, x + 0.9, g - 1.4, Math.max(g + 0.25, 0.3), z - 0.9, z + 0.9, { c: 0.05 }); w.rod('concrete', [x, g, z], [x, DECK - 1.2, z], 0.42, 18); w.cyl('concrete', 0.75, 0.45, 0.8, 18, [x, DECK - 1.5, z], { solid: false });
      if (i < NX && j !== 1) w.cross('greyP', [x + 0.3, 1.2, z], [x + 0.3, DECK - 2, z], [x + C - 0.3, 1.2, z], [x + C - 0.3, DECK - 2, z], 0.07);
      if (j < NZ && i % 2 === 0) w.cross('greyP', [x, 1.2, z + 0.3], [x, DECK - 2, z + 0.3], [x, 1.2, z + C - 0.3], [x, DECK - 2, z + C - 0.3], 0.07);
    }
    for (let j = 0; j <= NZ; j++) w.joist('greyP', [-hx - 0.4, DECK - 0.7, -hz + j * C], [hx + 0.4, DECK - 0.7, -hz + j * C], 1.0, 0.42); for (let i = 0; i <= NX; i++) w.joist('greyP', [-hx + i * C, DECK - 0.72, -hz - 0.4], [-hx + i * C, DECK - 0.72, hz + 0.4], 0.94, 0.4, 0.02, { solid: false });
    // The deck with its fan rings, a walk all round it.
    const ring = (r, n = 28) => Array.from({ length: n }, (_, i) => [Math.cos(-i / n * TAU) * r, Math.sin(-i / n * TAU) * r]);
    for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) {
      const x = -hx + (i + 0.5) * C, z = -hz + (j + 0.5) * C;
      w.within([x, 0, z], () => {
        w.plate('greyP', [[-C / 2, -C / 2], [C / 2, -C / 2], [C / 2, C / 2], [-C / 2, C / 2]], DECK, 0.12, { holes: [ring(2.95)] });
        w.lathe('greyP', [[3.35, DECK - 1.95], [3.0, DECK - 1.5], [2.95, DECK - 0.1], [2.88, DECK - 0.1], [2.93, DECK - 1.5], [3.3, DECK - 1.97], [3.35, DECK - 1.95]], kit.lite ? 20 : 36, [0, 0, 0], { solid: false });
        // The bridge the motor hangs on, and the guard under the blades.
        for (const s of [-1, 1]) w.beam('darkSteel', [-C / 2, DECK - 2.3, s * 0.45], [C / 2, DECK - 2.3, s * 0.45], [0.1, 0.24], { solid: false }); w.box('perf', [C, 0.04, 0.86], [0, DECK - 2.16, 0], { solid: false }); w.cyl('blueP', 0.36, 0.36, 0.9, 16, [0, DECK - 2.0, 0], { bevel: 0.05, solid: false });
        w.fine(() => { for (const r of [1, 1.7, 2.4, 3.0]) w.ring('galv', 0, DECK - 1.86, 0, r, 0.015, { n: 28, seg: 4 }); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; w.bar('galv', [Math.cos(a) * 0.4, DECK - 1.86, Math.sin(a) * 0.4], [Math.cos(a) * 3.1, DECK - 1.86, Math.sin(a) * 3.1], 0.012, 4); } });
      });
      const f = new EmberWorks(W, `works-fan-${i}${j}`, { cell: 1e4, sink: false });
      f.lathe('gearDark', [[0, 0.3], [0.42, 0.2], [0.5, 0], [0.5, -0.24], [0, -0.24]].reverse(), 18, [0, 0, 0]);
      for (let b = 0; b < 6; b++) { const a = b / 6 * TAU; f.within([0, 0, 0], () => { f.skin('gearRed', 5, 6, (u, v) => { const r = mix(0.45, 2.8, v), c = mix(0.34, 0.62, Math.sin(Math.min(1, v * 1.5) * Math.PI / 2)) * (1 - 0.35 * v * v), tw = mix(0.62, 0.24, v), s = (u - 0.5) * c * 2, camber = 0.09 * (1 - (2 * u - 1) ** 2); return [r, Math.sin(tw) * s + camber, Math.cos(tw) * s]; }, { flip: true }); f.skin('gearRed', 5, 6, (u, v) => { const r = mix(0.45, 2.8, v), c = mix(0.34, 0.62, Math.sin(Math.min(1, v * 1.5) * Math.PI / 2)) * (1 - 0.35 * v * v), tw = mix(0.62, 0.24, v), s = (u - 0.5) * c * 2, camber = 0.09 * (1 - (2 * u - 1) ** 2); return [r, Math.sin(tw) * s + camber - 0.02, Math.cos(tw) * s]; }, {}); }, [0, a, 0]); }
      const g = f.mover(); g.position.set(CX + x, y + DECK - 1.05, CZ + z); movers.push([g, 1.9 + 0.23 * ((i * 3 + j * 5) % 4)]);
    }
    // The roofs of finned tube: a pair of banks to each row, on frames, meeting at the steam duct along the ridge.
    for (let j = 0; j < NZ; j++) {
      const zc = -hz + (j + 0.5) * C, half = C / 2 - 0.3, top = RIDGE - 0.75, L = Math.hypot(half - 0.4, top - DECK - 0.5), lean = Math.atan2(half - 0.4, top - DECK - 0.5);
      for (const s of [-1, 1]) for (let i = 0; i < NX * 3; i++) {
        const x = -hx + (i + 0.5) * C / 3;
        w.within([x, (top + DECK + 0.5) / 2, zc + s * (half + 0.4) / 2], () => {
          w.box('fins', [C / 3 - 0.1, L, 0.2], [0, 0, 0], { solid: i % 3 === 1 }); for (const e of [-1, 1]) w.box('galv', [0.05, L + 0.1, 0.28], [e * (C / 6 - 0.03), 0, 0], { solid: false }); w.box('galv', [C / 3 - 0.08, 0.16, 0.36], [0, -L / 2, 0], { solid: false });
          w.fine(() => { for (let k = 1; k < 5; k++) w.box('galv', [C / 3 - 0.1, 0.04, 0.25], [0, L * (k / 5 - 0.5), 0], { solid: false }); });
        }, [-s * lean, 0, 0]);
      }
      w.rod('lagging', [-hx - 0.2, RIDGE - 0.2, zc], [hx + 1.4, RIDGE - 0.2, zc], 0.78, 24); for (let i = 0; i <= NX * 2; i++) w.along([-hx + i * C / 2, RIDGE - 0.2, zc], [1, 0, 0], () => w.cyl('galv', 0.81, 0.81, 0.1, 24, [0, 0, 0], { open: true, solid: false }));
      // Steelwork at the open gable ends.
      for (const x of [-hx + 0.05, hx - 0.05]) { for (const s of [-1, 1]) w.bar('greyP', [x, DECK, zc + s * half], [x, RIDGE - 0.9, zc + s * 0.4], 0.08, 6); w.bar('greyP', [x, DECK, zc], [x, RIDGE - 0.9, zc], 0.07, 6); w.bar('greyP', [x, 16, zc - 2.2], [x, 16, zc + 2.2], 0.06, 6); }
    }
    // The wind wall round the banks' feet and the walk outside it.
    for (const [a, b, z] of [[-hx, hx, -hz], [-hx, hx, hz]]) { w.sheetWall('sheetR', a, b, DECK + 0.05, DECK + 3.4, z); for (let i = 0; i <= NX * 2; i++) w.beam('greyP', [mix(a, b, i / (NX * 2)), DECK, z + Math.sign(z) * 0.1], [mix(a, b, i / (NX * 2)), DECK + 3.5, z + Math.sign(z) * 0.1], [0.12, 0.14], { solid: false }); w.beam('greyP', [a, DECK + 3.44, z], [b, DECK + 3.44, z], [0.16, 0.12], { solid: false }); }
    for (const s of [-1, 1]) { w.deck(-hx - 1.3, hx + 1.3, s > 0 ? hz + 0.25 : -hz - 1.35, s > 0 ? hz + 1.35 : -hz - 0.25, DECK - 0.02); for (let i = 0; i <= NX; i++) w.bar('greyP', [-hx + i * C, DECK - 1.3, s * hz], [-hx + i * C, DECK - 0.2, s * (hz + 1.25)], 0.05, 5); }
    w.rail('yellowP', [[-hx - 1.25, DECK, hz + 1.3], [hx + 1.25, DECK, hz + 1.3]], { toe: 'yellowP' }); w.rail('yellowP', [[-hx - 1.25, DECK, -hz - 1.3], [hx + 1.25, DECK, -hz - 1.3]], { toe: 'yellowP' });
    w.at(-hx - 1.35, 0, 0, Math.PI / 2, () => w.stairTower('greyP', -2.5, -2.35, 0.1, DECK, 5));
    // The duct: out of the turbine house, up the end, and split to the two ridges.
    const X = hx + 3.4;
    w.pipe('lagging', [[X + 6.6, 3.2, 0], [X, 3.2, 0], [X, 15.6, 0]], 1.35, { bend: 2.6, every: 3.2, lap: 'galv' });
    for (const s of [-1, 1]) w.pipe('lagging', [[X, 14.6, 0], [X, 16.4, s * C / 2], [X, RIDGE - 0.2, s * C / 2], [hx + 1.0, RIDGE - 0.2, s * C / 2]], 0.8, { bend: 1.5, every: 2.4, lap: 'galv' });
    for (const s of [-1, 1]) w.beam('greyP', [X + s * 1.6, -0.6, 1.9], [X + s * 1.6, 12.9, 1.9], [0.24, 0.24]); for (const h of [6, 9.5, 12.7]) w.beam('greyP', [X - 1.7, h, 1.7], [X + 1.7, h, 1.7], [0.2, 0.24], { solid: false }); w.cross('greyP', [X - 1.6, 0.4, 1.95], [X - 1.6, 6, 1.95], [X + 1.6, 0.4, 1.95], [X + 1.6, 6, 1.95], 0.05);
    // Condensate: a tank under the near cells and two pumps that send it back.
    w.at(-4, 0, 3.8, 0, () => w.drum('greenP', 2.1, 1.2, 6.4, { foot: 0.0 })); for (const k of [0, 1]) w.at(4 + k * 3.4, 0, 3.8, 0, () => w.pump({ s: 1.1 }));
    w.pipe('greenP', [[-4, 0.95, 3.8], [-4, 0.62, 3.8], [2.4, 0.62, 3.8], [2.9, 0.62, 3.8]], 0.16, {}); w.sign('acc', 3, [hx * 0.4, DECK - 0.7, hz + 0.62], 0);
  });

  // The turbine house: a poured plinth, sheet over a frame, a crane bay's clerestory, vents on its roof.
  const X0 = -97.6, X1 = -85, Z0 = -22.5, Z1 = -7.5, H = 8.2, b = w, mx = (X0 + X1) / 2;
  b.at(0, y, 0, 0, () => {
    b.span('concrete', X0 - 0.4, X1 + 0.4, -1.4, 0.9, Z0 - 0.4, Z1 + 0.4, { c: 0.05 });
    b.span('sheetR', X0, X1, 0.9, H, Z0, Z0 + 0.12, {}); b.span('sheetR', X0, X1, 0.9, H, Z1 - 0.12, Z1, {}); b.span('sheetR', X0, X0 + 0.12, 0.9, H, Z0 + 0.12, Z1 - 0.12, {}); b.span('sheetR', X1 - 0.12, X1, 0.9, H, Z0 + 0.12, Z1 - 0.12, {});
    for (let i = 0; i <= 4; i++) { const x = mix(X0, X1, i / 4); for (const z of [Z0 - 0.06, Z1 + 0.06]) b.span('greyP', x - 0.13, x + 0.13, 0.9, H + 0.1, z - 0.08, z + 0.08, { solid: false }); } for (let i = 0; i <= 5; i++) { const z = mix(Z0, Z1, i / 5); for (const x of [X0 - 0.06, X1 + 0.06]) b.span('greyP', x - 0.08, x + 0.08, 0.9, H + 0.1, z - 0.13, z + 0.13, { solid: false }); }
    // Clerestory glass and the roof.
    for (const [z, yaw] of [[Z0 - 0.01, Math.PI], [Z1 + 0.01, 0]]) for (let i = 0; i < 4; i++) b.window(mix(X0, X1, (i + 0.5) / 4), 6.6, z, yaw, 2.5, 1.5, { frame: 'greyP', nx: 5, ny: 3, hood: false }); for (let i = 0; i < 5; i++) b.window(X1 + 0.01, 6.6, mix(Z0, Z1, (i + 0.5) / 5), Math.PI / 2, 2.3, 1.5, { frame: 'greyP', nx: 5, ny: 3, hood: false });
    const P = 0.13, hw = (Z1 - Z0) / 2 + 0.6, zc = (Z0 + Z1) / 2; for (const s of [-1, 1]) b.box('roofSheet', [X1 - X0 + 1.2, 0.08, hw / Math.cos(P)], [mx, H + 0.1 + hw * Math.tan(P) / 2, zc + s * hw / 2], { rot: [s * P, 0, 0], solid: s > 0 });
    for (const x of [X0 + 0.06, X1 - 0.06]) b.slab('sheetR', [[-hw + 0.6, H], [hw - 0.6, H], [0, H + (hw - 0.6) * Math.tan(P)]], 0.12, [x, 0, zc], { ry: Math.PI / 2 });
    for (const x of [-94.5, -91.3, -88.1]) { const t = H + 0.1 + hw * Math.tan(P); b.cyl('galv', 0.5, 0.5, 0.7, 20, [x, t + 0.3, zc], { solid: false }); b.lathe('galv', [[0.5, 0], [0.86, 0.14], [0.86, 0.62], [0.5, 0.8], [0, 0.9]], 20, [x, t + 0.6, zc], { solid: false }); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; b.box('darkSteel', [0.02, 0.44, 0.16], [x + Math.cos(a) * 0.86, t + 0.98, zc + Math.sin(a) * 0.86], { rot: [0, -a + 0.7, 0], solid: false }); } }
    // Doors on the side the road sees, exhausts, an outside stair to the crane.
    const dx = -87.6; b.span('greenP', dx - 1.8, dx + 1.8, 0.9, 5.2, Z1 + 0.02, Z1 + 0.1, { solid: false }); for (let k = 0; k < 11; k++) b.box('darkSteel', [3.6, 0.03, 0.03], [dx, 1.2 + k * 0.38, Z1 + 0.11], { solid: false });
    for (const z of [-19.5, -10.6]) { b.pipe('rusted', [[X1 - 0.1, 5, z], [X1 + 0.9, 5, z], [X1 + 0.9, 12.5, z]], 0.24, { every: 3 }); b.beam('greyP', [X1, 8, z], [X1 + 0.9, 8, z], [0.08, 0.08], { solid: false }); }
    b.bulkhead(mx - 3, 5, Z1 + 0.1, 0); b.bulkhead(mx + 3, 5, Z1 + 0.1, 0); b.sign('hv', 1.6, [X1 + 0.12, 2.6, -13], Math.PI / 2);
  });
  return {
    groups: [w.done(), ...movers.map(m => m[0])],
    vents: [{ x: X1 + 0.9, y: y + 12.6, z: -19.5, size: 0.7, rise: 26, life: 14, rate: 0.7, alpha: 0.32 }],
    update(t, dt) { for (const [g, r] of movers) g.rotation.y += r * dt; }
  };
}
