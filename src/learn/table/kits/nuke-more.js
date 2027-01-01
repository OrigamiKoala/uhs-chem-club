/**
 * kits/nuke-more.js — the instruments of the three stages added to Cinder Halo (q4-stability and q5-half-gone).
 *
 *   MASSES (`nmass`)     three nuclei that are not on the chart, each beside its element's average atomic mass
 *   ACTIVITY (`nactive`) a vial of iodine-131: how many nuclei it holds, and its half-life in seconds
 *   PART WAY (`npartway`) iodine-131's curve, and a vial that stands between two half-lives
 *
 * The masses are the elements' standard atomic weights; iodine-131's half-life is 8.02 days.
 */

import { registerFixture } from './nuke-registry.js';
import { INKS, dialAt, sample } from './graph-draw.js';
import { panelFixture, panelHandler } from './panel-draw.js';
import { rigOf } from './rig3d.js';

export const HALF_I = 8.02;
export const NUCLEI = 2.00e10;
export const SECONDS = HALF_I * 86400;
export const ACTIVITY = (Math.LN2 / SECONDS) * NUCLEI;
export const PART = 0.30;
export const PART_DAYS = (HALF_I * Math.log(1 / PART)) / Math.LN2;

export const ODD = Object.freeze([
  { name: 'Cobalt-55', Z: 27, A: 55, mean: 58.93, way: 'positron emission' }, { name: 'Strontium-90', Z: 38, A: 90, mean: 87.62, way: 'beta decay' }, { name: 'Antimony-133', Z: 51, A: 133, mean: 121.76, way: null }
]);

export const nmassFixture = (id, at, { title = 'Three nuclei' } = {}) =>
  panelFixture('nmass', id, at, { title, cells: [{ dial: 'n', name: 'Nucleus', labels: ODD.map(o => o.name), x0: 3, x1: 90, y: 2, h: 6.6 }] });
registerFixture('nmass', panelHandler(f => {
  const o = ODD[dialAt(f, 'n') - 1];
  return { rows: { x: 14, y: 18, w: 92, step: 9.6, size: 2.8, split: 0.66, list: [['Protons', String(o.Z), INKS.text], ['Neutrons', String(o.A - o.Z), INKS.text], ['Mass number', String(o.A)], [`Average atomic mass of ${o.name.split('-')[0].toLowerCase()}`, o.mean.toFixed(2)], ['How it decays', o.way || '?']] } };
}, { live: false }));

export const nactiveFixture = (id, at, { title = 'A vial of iodine-131' } = {}) => panelFixture('nactive', id, at, { title });
registerFixture('nactive', panelHandler(() => ({
  rows: { x: 46, y: 19, w: 70, step: 11, size: 2.8, split: 0.6, list: [['$\\ce{^{131}I}$ nuclei in the vial', '$2.00 \\times 10^{10}$'], ['Half-life', `${HALF_I} days`], ['Seconds in a day', '86,400', INKS.text], ['$\\ln 2$', '0.693', INKS.text]] }
}), {
  live: false,
  draw(ctx, F, f, b) {
    if (b.bodies) return; const q = (x, y, w, h, ink) => { ctx.fillStyle = ink; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h)); };
    q(16, 22, 14, 30, 'rgba(160,185,195,0.16)'); q(16, 38, 14, 14, '#8a7a5c'); q(18, 14, 10, 8, '#3c3f41'); q(17.4, 30, 11.2, 7, '#cfc7b2'); ctx.strokeStyle = '#a9b4b8'; ctx.strokeRect(F.x(16), F.y(22), F.len(14), F.len(30));
  },
  build: (f, state, c) => rigOf(c, ({ M, L, piece, std }) => {
    const tea = std({ color: '#b59a62', roughness: 0.06, transparent: true, opacity: 0.72 }); const label = std({ color: '#d8d0bb', roughness: 0.9 }); const lead = std({ color: '#5a5d60', roughness: 0.6, metalness: 0.7 }); const r = 0.024;
    // A septum vial with its crimped cap, in the lead pot it travels in, the lid laid beside it.
    piece(23, 0, 34, 190, () => {
      L.lathe(lead, [[0, 0], [0.041, 0], [0.043, 0.003], [0.043, 0.034], [0.041, 0.037], [0.029, 0.037], [0.028, 0.034], [0.028, 0.006], [0, 0.006]], 0, 0, 0, { n: 48 }); L.lathe(lead, [[0, 0], [0.041, 0], [0.043, 0.002], [0.043, 0.011], [0.041, 0.013], [0.01, 0.013], [0.01, 0.02], [0, 0.021]], 0.074, 0, 0.034, { n: 48 });
      L.lathe(M.glass, [[0, 0.001], [r - 0.002, 0], [r, 0.003], [r, 0.052], [r * 0.9, 0.059], [r * 0.52, 0.065], [r * 0.5, 0.071], [r * 0.62, 0.0725], [r * 0.62, 0.077], [r * 0.4, 0.077], [r * 0.4, 0.066], [r - 0.0022, 0.054], [r - 0.0022, 0.004], [0, 0.003]], 0, 0.007, 0, { n: 48 }); L.lathe(tea, [[0, 0.0035], [r - 0.0026, 0.0045], [r - 0.0026, 0.034], [0, 0.034]], 0, 0.007, 0, { n: 40 });
      L.lathe(M.nickel, [[r * 0.64, 0], [r * 0.66, 0.0005], [r * 0.66, 0.0085], [r * 0.5, 0.0095], [r * 0.3, 0.0095]], 0, 0.0785, 0, { n: 40 }); L.lathe(M.gum, [[0, 0], [r * 0.32, 0], [r * 0.32, 0.001], [0, 0.0015]], 0, 0.0874, 0, { n: 24 }); L.lathe(label, [[r + 0.0002, 0], [r + 0.0003, 0.0002], [r + 0.0003, 0.0165], [r + 0.0002, 0.0167]], 0, 0.0445, 0, { n: 48 });
    });
    return {};
  })
}));

export const npartwayFixture = (id, at, { title = 'Iodine-131, day by day' } = {}) => panelFixture('npartway', id, at, { title });
registerFixture('npartway', panelHandler(() => ({
  graph: { x: 15, y: 10, w: 60, h: 41, xr: [0, 26], yr: [0, 100], xTicks: [0, 8, 16, 24], yTicks: [0, 25, 50, 75, 100], xLabel: 'Days', yLabel: 'Iodine-131 left, %', yLabelY: 7.4, curves: [{ pts: sample(t => 100 * 2 ** (-t / HALF_I), 0, 26, 50), color: INKS.blue, lw: 0.5 }], points: [{ x: HALF_I, y: 50, color: INKS.blue, r: 1 }, { x: 2 * HALF_I, y: 25, color: INKS.blue, r: 1 }], hlines: [{ y: 100 * PART, color: INKS.amber }] },
  lines: [['Vial from the clinic', 98, 19, 2.3, INKS.dust], [`${100 * PART}% is left`, 98, 27, 3.2], ['Half-life', 98, 39, 2.3, INKS.dust], [`${HALF_I} days`, 98, 46, 3]]
}), { live: false }));
