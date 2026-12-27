/**
 * ember/works/separators.js — THE SEPARATOR STATION, on the second terrace, east: where steam and water are parted, and the bridge that takes the dry
 * steam over the road to the turbine hall.
 *
 * The two-phase flow goes into each tall vessel along its side, so it spins: the heavy water is thrown to the wall and drains, the steam goes up the
 * pipe in the middle. What the hall cannot take is let go through the two concrete silencers, slowed down in them until it only sighs.
 */

import { EmberWorks, TAU, mix } from './kit.js';

export function buildSeparators(W) {
  const w = new EmberWorks(W, 'works-separators', { cell: 40 }), Y = 5.9, vents = [];
  w.at(0, Y, 0, 0, () => {
    const Z = -18.2, XS = [98, 105, 112];
    for (const [i, x] of XS.entries()) {
      const R = 1.55, b = 3.0, h = 8.4;
      w.vessel('lagging', x, b, Z, R, h, { skirt: 1.5, bands: 5, band: 'galv', man: Math.PI * 0.9 });
      w.span('concrete', x - 2.2, x + 2.2, -1.3, 0.3, Z - 2.2, Z + 2.2, { c: 0.06 });
      // In along its side, out at the top and down, the brine from its foot.
      w.pipe('lagging', [[x - 1.05, 7.2, Z + 5.2], [x - 1.05, 7.2, Z + 0.2]], 0.42, { every: 2.2, lap: 'galv' }); w.pipe('lagging', [[x - 1.05, 7.2, Z + 5.4], [x - 1.05, 2.1, Z + 5.4]], 0.42, { every: 2.2, lap: 'galv' });
      w.pipe('lagging', [[x, b + h + 0.6, Z], [x, b + h + 2.4, Z], [x + 2.6, b + h + 2.4, Z], [x + 2.6, 8.8, Z], [x + 2.6, 8.8, Z - 3.6]], 0.4, { every: 2.2, lap: 'galv' });
      w.pipe('lagging', [[x + 1.2, 2.6, Z + 0.4], [x + 2.4, 2.6, Z + 0.4], [x + 2.4, 1.0, Z + 0.4], [x + 2.4, 1.0, Z + 7.4]], 0.24, { every: 2.4, lap: 'galv' });
      w.valve([x - 1.05, 4.4, Z + 5.4], [0, 1, 0], 0.42, { up: [0, 0, 1], motor: true, key: 'greyP' }); w.gauge([x + 0.9, 6.2, Z + 1.36], [0.5, 0, 0.9], 0.13);
      // Level glass, relief valve, platform round the head.
      w.bar('brass', [x - 1.0, 3.6, Z + 1.35], [x - 1.0, 5.6, Z + 1.35], 0.05, 8); w.cyl('redP', 0.16, 0.2, 0.8, 12, [x - 0.8, b + h + 1.0, Z], { bevel: 0.03, solid: false }); w.pipe('greyP', [[x - 0.8, b + h + 1.3, Z], [x - 1.5, b + h + 1.3, Z], [x - 1.5, b + h + 3.6, Z]], 0.11, { bend: 0.24 });
      w.lathe('perf', [[R + 0.12, b + h - 0.95], [R + 1.25, b + h - 0.95], [R + 1.25, b + h - 0.9], [R + 0.12, b + h - 0.9]], 24, [x, 0, Z], { solid: false }); const n = 18, ring = Array.from({ length: n }, (_, k) => [x + Math.cos(k / n * TAU) * (R + 1.2), b + h - 0.9, Z + Math.sin(k / n * TAU) * (R + 1.2)]); w.rail('yellowP', ring, { close: true, step: 1.2 }); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; w.bar('darkSteel', [x + Math.cos(a) * R, b + h - 2.1, Z + Math.sin(a) * R], [x + Math.cos(a) * (R + 1.2), b + h - 1, Z + Math.sin(a) * (R + 1.2)], 0.045, 5); }
      if (i < 2) { w.deck(x + R + 1.2, XS[i + 1] - R - 1.2, Z - 2.0, Z - 1.0, b + h - 0.9); }
      w.ladder('galv', x - 0.2, 0.3, b + h + 0.2, Z - R - 0.35, Math.PI, { hoops: 2.4 });
      vents.push({ x: x - 1.5, y: Y + b + h + 3.7, z: Z, size: 0.45, rise: 12, life: 9, rate: 0.35, alpha: 0.28 });
    }
    // The feed: steam and water together, along one header into all three.
    w.pipe('lagging', [[95.6, 2.1, Z + 5.4], [119.6, 2.1, Z + 5.4], [122.6, 2.1, Z + 1.4], [122.6, 1.0, Z - 2.3]], 0.5, { every: 2.4, lap: 'galv', bend: 1.2 }); w.along([95.55, 2.1, Z + 5.4], [1, 0, 0], () => w.cyl('darkSteel', 0.66, 0.66, 0.1, 24, [0, 0, 0], { solid: false })); for (const x of [99.4, 107.6, 114.2]) w.shoe([x, 2.1, Z + 5.4], 0.5, Math.PI / 2);
    // The steam main behind them, on goalposts, to the bridge.
    w.pipe('lagging', [[116.6, 8.8, Z - 3.6], [80, 8.8, Z - 3.6], [80, 8.8, -20.6], [61, 8.8, -20.6]], 0.62, { every: 2.6, lap: 'galv', bend: 1.4 });
    for (const x of [115, 108.2, 101.2, 94.5, 84.4]) { const z = Z - 3.6; for (const s of [-1, 1]) { const g = w.land(x, z + s * 1.0); w.beam('blueP', [x, Math.min(0, g) - 0.8, z + s * 1.0], [x, 8.05, z + s * 1.0], [0.24, 0.24]); w.span('concrete', x - 0.45, x + 0.45, Math.min(0, g) - 1.2, g + 0.25, z + s - 0.45, z + s + 0.45, { c: 0.04 }); } w.beam('blueP', [x, 8.05, z - 1.3], [x, 8.05, z + 1.3], [0.26, 0.26], { solid: false }); w.cross('blueP', [x, 0.4, z - 1], [x, 7.8, z - 1], [x, 0.4, z + 1], [x, 7.8, z + 1], 0.04); }
    // Brine: the drum under the platforms, and its way to the ponds.
    w.at(107, 0, -9.4, 0, () => { w.drum('lagging', 2.3, 1.15, 10.5, { foot: 0.1, bands: 5 }); w.pipe('lagging', [[-4.4, 1.15, 0], [-4.4, 0.6, 0], [-10.5, 0.6, 0]], 0.24, { every: 2.5, lap: 'galv' }); w.gauge([0, 3.0, 1.0], [0, 0.5, 1], 0.14); });
    for (const k of [0, 1]) w.at(116.4, 0, -11.4 + k * 2.7, 0, () => w.pump({ s: 1.25 }));
    w.pipe('greenP', [[115.7, 1.6, -11.1], [115.7, 2.6, -11.1], [115.7, 2.6, -8.4], [115.7, 1.6, -8.4]], 0.16, {}); w.pipe('greenP', [[115.7, 2.6, -9.8], [119.5, 2.6, -9.8], [119.5, 0.6, -9.8], [122.8, 0.6, -9.8]], 0.2, { ends: true });
    // Silencers: concrete tubs with steel crowns, their inlet pipes and splash.
    for (const x of [90.2, 81.6]) {
      const z = -12.2; w.lathe('tower', [[2.75, -1.2], [2.75, 0.35], [2.45, 0.35], [2.45, 6.4], [2.6, 6.5], [2.6, 6.9], [2.2, 6.9], [2.2, 0.6], [0, 0.6]], 36, [x, 0, z]); w.lathe('rusted', [[2.3, 6.85], [2.3, 8.2], [2.36, 8.2], [2.36, 6.85]], 32, [x, 0, z], { solid: false });
      for (const yy of [2, 4]) w.cyl('darkSteel', 2.48, 2.48, 0.12, 36, [x, yy, z], { open: true, solid: false }); w.cyl('water', 2.18, 2.18, 0.03, 24, [x, 1.4, z], { solid: false });
      w.pipe('lagging', [[x + 2.3, 1.4, z + 0.8], [x + 2.95, 1.4, z + 0.8], [x + 2.95, 1.4, z - 6.2], [x + 2.95, 8.8, z - 7.6], [x + 2.95, 8.8, z - 9.0]], 0.34, { every: 2.4, lap: 'galv' }); w.valve([x + 2.95, 1.4, z - 2.4], [0, 0, 1], 0.34, { motor: true, key: 'greyP' }); w.ladder('galv', x, 0.3, 7.6, z + 2.75, 0, { hoops: 2.4 });
      vents.push({ x, y: Y + 7.6, z, size: 2.0, rise: 34, life: 18, rate: 1.0, alpha: 0.34 });
    }
    w.sign('sep', 3, [105, 2.4, -5.3], 0, { post: 2.4 }); w.sign('hot', 1.2, [94.4, 1.7, -8.6], 0, { post: 1.7 });
    w.lamp(101.5, 7.4, -14.8, { intensity: 0 });
  });
  // The bridge over the fourth turn: a truss on two towers, the main on it, a walk beside the main.
  const b = w, T = 13.6;
  b.at(0, 0, -20.6, 0, () => {
    const x0 = 60.8, x1 = 79.2, n = 8;
    for (const z of [-1.15, 1.15]) { for (const y of [T, T + 2.5]) b.beam('blueP', [x0, y, z], [x1, y, z], [0.24, 0.24]); for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n); b.beam('blueP', [x, T, z], [x, T + 2.5, z], [0.13, 0.13], { solid: false }); if (i < n) b.bar('blueP', [x, i % 2 ? T + 2.4 : T, z], [mix(x0, x1, (i + 1) / n), i % 2 ? T : T + 2.4, z], 0.055, 6); } }
    for (let i = 0; i <= n; i++) { const x = mix(x0, x1, i / n); b.beam('blueP', [x, T, -1.15], [x, T, 1.15], [0.14, 0.2], { solid: false }); b.beam('blueP', [x, T + 2.5, -1.15], [x, T + 2.5, 1.15], [0.12, 0.12], { solid: false }); }
    b.span('perf', x0, x1, T + 0.08, T + 0.13, -2.2, -1.2, {}); b.rail('yellowP', [[x0, T + 0.13, -2.16], [x1, T + 0.13, -2.16]], { toe: 'yellowP' }); for (let i = 0; i <= n; i++) b.beam('blueP', [mix(x0, x1, i / n), T + 0.02, -2.2], [mix(x0, x1, i / n), T + 0.02, -1.1], [0.08, 0.14], { solid: false });
    for (const x of [x0 + 0.3, x1 - 0.3]) { for (const z of [-1.5, 1.5]) { const g = b.land(x, z); b.beam('blueP', [x, g - 0.6, z * 1.25], [x, T - 0.1, z * 0.77], [0.28, 0.28]); b.span('concrete', x - 0.65, x + 0.65, g - 1.4, g + 0.3, z * 1.25 - 0.65, z * 1.25 + 0.65, { c: 0.05 }); } const g = Math.max(b.land(x, 1.5), b.land(x, -1.5)); b.cross('blueP', [x, g + 0.6, -1.8], [x, T - 0.4, -1.2], [x, g + 0.6, 1.8], [x, T - 0.4, 1.2], 0.055); }
    b.sign('main', 5.2, [70, T + 1.25, 1.31], 0, {}); b.sign('main', 5.2, [70, T + 1.25, -1.31], Math.PI, {});
    // Down to the hall: a loop, a valve, and in through the wall.
    b.pipe('lagging', [[61.2, T + 1.1, 0], [57.4, T + 1.1, 0], [57.4, 5.2, 0], [44.7, 5.2, 0]], 0.62, { every: 2.4, lap: 'galv', bend: 1.4 });
    for (const x of [54, 49.4]) { const g = b.land(x, 0); for (const s of [-1, 1]) { b.beam('blueP', [x, g - 0.7, s * 0.95], [x, 4.4, s * 0.95], [0.2, 0.2]); } b.beam('blueP', [x, 4.42, -1.2], [x, 4.42, 1.2], [0.22, 0.24], { solid: false }); }
    b.valve([51.7, 5.2, 0], [1, 0, 0], 0.62, { motor: true, key: 'greyP' }); b.along([45.2, 5.2, 0], [1, 0, 0], () => b.cyl('darkSteel', 1.0, 1.0, 0.08, 24, [0, 0, 0], { solid: false }));
  });
  return { groups: [w.done()], vents };
}
