/**
 * ember/works/gather.js — THE STEAM LADDER: the pad of three wells on the rim, and the pipes that come down the four terraces from it to the
 * turbine house, with a stair beside them.
 *
 * Steam goes in the fat pipe, the brine that came up with it in the next, and the third carries cooled water back up to be put under again. Each
 * grows most of a millimetre a metre when it is warmed, so every straight ends in a loop that can bend, and the shoes let it slide.
 */

import { EmberWorks, mix } from './kit.js';

/** A completed well: its cellar, the tree of valves, and the wing that takes the steam away along +x. */
export function tree(w, { s = 1, r = 0.17 } = {}) {
  w.span('concrete', -1.5, 1.5, -0.6, 0.16, -1.5, 1.5, { c: 0.04 }); w.span('perf', -0.95, 0.95, 0.16, 0.2, -0.95, 0.95, { solid: false });
  w.cyl('greyP', r * 1.5, r * 1.7, 0.5, 18, [0, 0.42, 0], { bevel: 0.03 }); w.flange([0, 0.74, 0], [0, 1, 0], r * 1.35);
  w.valve([0, 1.15, 0], [0, 1, 0], r, { up: [0, 0, 1], key: 'redP' });
  w.box('greyP', [r * 3, r * 3, r * 3], [0, 1.75, 0], { c: 0.04 }); w.flange([0, 2.08, 0], [0, 1, 0], r);
  w.valve([0, 2.4, 0], [0, 1, 0], r * 0.8, { up: [0, 0, 1], key: 'redP' }); w.cyl('greyP', r * 0.7, r, 0.4, 14, [0, 2.86, 0], { bevel: 0.03, solid: false }); w.gauge([0, 3.12, 0.02], [0, 0.2, 1], 0.11);
  w.valve([-0.72, 1.75, 0], [1, 0, 0], r * 0.6, { key: 'redP' }); w.bar('greyP', [-0.2, 1.75, 0], [-1.25, 1.75, 0], r * 0.6, 12); w.pipe('greyP', [[-1.2, 1.75, 0], [-1.45, 1.75, 0], [-1.45, 0.2, 0]], r * 0.45, { bend: 0.2 });
  w.valve([0.85, 1.75, 0], [1, 0, 0], r, { key: 'redP', motor: true });
}

export function buildGather(W) {
  const w = new EmberWorks(W, 'works-gather', { cell: 40 }), G = (x, z) => W.plan.landHeight(x, z), vents = [], colliders = [];
  // Three wells on the pad, each with its wing pipe to the header.
  for (const [x, z] of [[-104, 66], [-104, 59], [-104, 52]]) {
    w.at(x, G(x, z), z, 0, () => tree(w));
    w.pipe('lagging', [[x + 1.2, G(x, z) + 1.75, z], [x + 4.4, G(x, z) + 1.75, z], [x + 4.4, 26.4, z], [x + 8.7, 26.4, z]], 0.24, { every: 2.5, lap: 'galv' }); w.shoe([x + 3.1, G(x, z) + 1.75, z], 0.24, Math.PI / 2, { w: 0.8 });
    vents.push({ x: x - 1.45, y: G(x, z) + 0.6, z, size: 0.3, rise: 6, life: 7, rate: 0.4, alpha: 0.28 });
    // The drill site's rail round it.
    w.rail('yellowP', [[x - 2.6, G(x, z), z - 2.4], [x + 2.4, G(x, z), z - 2.4]], {}); w.rail('yellowP', [[x - 2.6, G(x, z), z + 2.4], [x + 2.4, G(x, z), z + 2.4]], {}); w.rail('yellowP', [[x - 2.6, G(x, z), z + 2.4], [x - 2.6, G(x, z), z - 2.4]], {});
  }
  w.at(-103.8, G(-103.8, 70), 70, 0, () => w.sign('wells', 2.2, [0, 2.2, 0], 0.6, { post: 2.2 }));

  // The three lines. Each terrace has its height, its face its place (z of the lip, z of the foot).
  const T = [24, 18, 12, 6], LIP = [[48.4, 41.2], [25.0, 18.6], [1.4, -5.2]];
  const line = (key, x, r, lift, from, loops, o) => {
    const pts = [[x, T[0] + lift, from]];
    for (let i = 0; i < 3; i++) {
      const [a, b] = LIP[i], off = (r - 0.3) * 1.2;
      if (loops[i]) { const [z, d, up] = loops[i]; pts.push([x, T[i] + lift, z + 2], [x + d, T[i] + lift + up, z + 2], [x + d, T[i] + lift + up, z - 2], [x, T[i] + lift, z - 2]); }
      pts.push([x, T[i] + lift, a - off], [x, T[i + 1] + lift + 0.6, b - off], [x, T[i + 1] + lift, b - off - 1.2]);
    }
    pts.push([x, T[3] + lift, -7.54]);
    w.pipe(key, pts, r, { bend: r * 2.2, ...o });
    // Shoes along the flats, an anchor block at each lip and foot.
    for (const [a, b] of [[from - 2, 50.5], [38, 27.5], [15.6, 3.6]]) { const n = Math.max(1, Math.round((a - b) / 5.4)), lv = T.find((v, i) => a > (LIP[i]?.[0] ?? -99)); for (let k = 0; k <= n; k++) { const z = mix(a, b, k / n); if (loops.some(q => q && Math.abs(q[0] - z) < 2.8)) continue; w.shoe([x, lv + lift, z], r, 0, { w: Math.max(0.7, r * 2.6) }); } }
  };
  line('lagging', -95.2, 0.62, 2.4, 71, [[62, -2.6, 0], [33, -2.6, 0], [10, -2.6, 0]], { every: 2.4, lap: 'galv' });
  line('lagging', -92.9, 0.4, 1.7, 69, [null, null, null], { every: 2.4, lap: 'galv' });
  line('greenP', -91.4, 0.24, 1.35, 70, [null, null, null], { every: 5 });
  for (const [a, b] of LIP) for (const z of [a + 0.7, b < 0 ? b - 1.3 : b - 3.4]) { const g = Math.max(G(-94, z), G(-91, z)); w.span('concrete', -96.5, -90.6, g - 1.5, g + 0.55, z - 0.45, z + 0.45, { c: 0.06 }); for (const [x, r] of [[-95.2, 0.62], [-92.9, 0.4], [-91.4, 0.24]]) { for (const s of [-1, 1]) w.beam('darkSteel', [x + s * (r + 0.09), g + 0.5, z], [x + s * (r + 0.09), g + (r > 0.5 ? 2.5 : r > 0.3 ? 1.8 : 1.4), z], [0.12, 0.2], { solid: false }); } }
  for (const z of [36.6, 12.8, 53.6]) { const lv = z > 48 ? 24 : z > 25 ? 18 : 12; w.valve([-95.2, lv + 2.4, z], [0, 0, 1], 0.62, { motor: true, key: 'greyP' }); w.valve([-92.9, lv + 1.7, z], [0, 0, 1], 0.4, { key: 'greyP' }); w.valve([-91.4, lv + 1.35, z], [0, 0, 1], 0.24, {}); }
  w.sign('steam', 1.3, [-94.52, 26.5, 57.6], Math.PI / 2, { back: 'steel' }); w.sign('brine', 1.0, [-92.46, 25.75, 57.0], Math.PI / 2, { back: 'steel' }); w.sign('reinj', 0.9, [-91.14, 25.4, 56.0], Math.PI / 2, { back: 'steel' });
  // The header the wells feed, and a drip leg with its own small plume at each foot.
  w.pipe('lagging', [[-95.3, 26.4, 50.6 + 1.2], [-95.3, 26.4, 68]], 0.3, { every: 3, lap: 'galv', ends: true });
  for (const z of [38.6, 15.9]) { const lv = z > 25 ? 18 : 12; w.pipe('greyP', [[-95.2, lv + 1.9, z], [-95.2, lv + 0.7, z], [-97.4, lv + 0.7, z]], 0.09, { bend: 0.2 }); vents.push({ x: -97.6, y: lv + 0.7, z, size: 0.4, rise: 9, life: 8, rate: 0.5, alpha: 0.3 }); }

  // The stair beside them: a flight down each face, on its own stringers.
  for (const [i, [a, b]] of LIP.entries()) { const x = -88.4, yt = G(x, a + 1.4) + 0.12, zb = b < 0 ? b - 0.6 : b - 2.6, yb = G(x, zb) + 0.05; w.stair('darkSteel', [x, yb, zb], [x, yt, a + 0.6], 1.2, { rail: 'yellowP', tread: 'perf' }); w.span('concrete', x - 0.9, x + 0.9, yb - 0.8, yb + 0.03, zb - 1.2, zb + 0.1, { c: 0.04 }); w.span('concrete', x - 0.9, x + 0.9, yt - 1.2, yt - 0.01, a + 0.5, a + 2, { c: 0.04 }); for (const t of [0.34, 0.68]) { const z = mix(zb, a + 0.6, t), yy = mix(yb, yt, t); for (const s of [-1, 1]) w.beam('darkSteel', [x + s * 0.55, G(x, z) - 0.5, z], [x + s * 0.55, yy - 0.1, z], [0.12, 0.12]); } w.sign(`lvl${3 - i}`, 1.5, [x + 1.4, yb + 1.9, zb + 0.4], Math.PI, { post: 1.9 }); }
  return { groups: [w.done()], vents, colliders };
}
