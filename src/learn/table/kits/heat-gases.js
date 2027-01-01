/**
 * kits/heat-gases.js — the instruments of the four stages added to Bellows (q3-ideal and q6-real), on the heat kit.
 *
 *   WEIGHED FLASK (`gweigh`)  a flask of known volume, weighed empty and full
 *   REAL AND IDEAL (`gzfact`) one cylinder: what the law says and what the gauge says
 *   TWO CORRECTIONS (`gvdw`)  nitrogen's curve, with the pull and the room its particles take put in one at a time
 *   PRESSED (`gpress`)        carbon dioxide pressed at three temperatures
 *
 * Every figure is `engine/gasdata-real.js`'s. At 3D On the balance, the flask and the cylinder are the laboratories' own parts (`rig3d.js`).
 */

import { registerFixture } from './heat-registry.js';
import { INKS, dialAt, sample } from './graph-draw.js';
import { panelFixture, panelHandler } from './panel-draw.js';
import { rigOf } from './rig3d.js';
import { FLASK, FULL, gasIn, CO2, REAL_P, IDEAL_P, N2, zAt, PRESS, PRESS_V, liquidShare } from '../../engine/gasdata-real.js';

const rect = (ctx, F, x, y, w, h, ink) => { ctx.fillStyle = ink; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h)); };

/* ------------------------------------------------------------------ gweigh */

export const gWeighFixture = (id, at, { title = 'One flask, weighed twice' } = {}) =>
  panelFixture('gweigh', id, at, { clear: 54, title, cells: [{ dial: 's', name: 'Flask', labels: ['Pumped empty', 'Full of the gas'], x0: 3, x1: 58, y: 2, h: 6.6 }] });
registerFixture('gweigh', panelHandler(f => {
  const full = dialAt(f, 's') === 2;
  return { rows: { x: 60, y: 16, w: 56, step: 8.8, size: 2.6, split: 0.6, list: [['Balance reads', `${(full ? FULL : FLASK.empty).toFixed(3)} g`], ['Volume of the flask', `${FLASK.V.toFixed(3)} L`], ['Pressure when full', `${FLASK.P.toFixed(1)} kPa`], ['Temperature', `$${FLASK.TC}\\,^\\circ\\text{C}$`], ['Air, in the same flask', `${gasIn(FLASK.air).toFixed(3)} g`, INKS.text]] } };
}, {
  live: false,
  draw(ctx, F, f, b) {
    if (b.bodies) return; const full = dialAt(f, 's') === 2; const line = pts => { ctx.beginPath(); pts.forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](F.x(x), F.y(y))); ctx.stroke(); };
    rect(ctx, F, 10, 55, 38, 3, '#6b4c33'); rect(ctx, F, 28.2, 17, 1.6, 38, '#a8874a'); ctx.strokeStyle = '#a8874a'; ctx.lineWidth = Math.max(2, F.len(0.6)); line([[15, 19], [29, 17], [43, 19]]); ctx.lineWidth = 1; ctx.strokeStyle = '#8d9294'; line([[15, 19], [8.5, 49]]); line([[15, 19], [21.5, 49]]); line([[43, 19], [36.5, 49]]); line([[43, 19], [49.5, 49]]); rect(ctx, F, 7.5, 49, 15, 1.2, '#a8874a'); rect(ctx, F, 35.5, 49, 15, 1.2, '#a8874a');
    ctx.fillStyle = full ? 'rgba(160,185,195,0.38)' : 'rgba(160,185,195,0.08)'; ctx.strokeStyle = '#a9b4b8'; ctx.beginPath(); ctx.arc(F.x(15), F.y(43.4), F.len(5.4), 0, Math.PI * 2); ctx.fill(); ctx.stroke(); rect(ctx, F, 13.7, 32, 2.6, 6.4, 'rgba(160,185,195,0.3)'); rect(ctx, F, 13.4, 31, 3.2, 2, '#d8d4c8');
    for (const [x, w, h] of [[37.5, 4, 6], [42.4, 3, 4.4], [46.2, 2.2, 3]]) rect(ctx, F, x, 49 - h, w, h, '#b08d4a');
  },
  build: (f, state, c) => rigOf(c, ({ M, L, piece }) => {
    piece(28, 0, 42, 66, () => L.balance({
      w: 0.5, sash: 0.24,
      left: () => { L.open('round', 0.13, { stopper: true, marks: false }); }, right: () => { for (const [x, z, r] of [[-0.018, 0.004, 0.0125], [0.012, 0.012, 0.0095], [0.014, -0.014, 0.007]]) L.lathe(M.brass, [[0, 0], [r, 0], [r, r * 1.7], [r * 0.4, r * 1.9], [r * 0.4, r * 2.3], [r * 0.62, r * 2.5], [r * 0.62, r * 2.9], [0, r * 3]], x, 0, z, { n: 20 }); }
    }));
    return {};
  })
}));

/* ------------------------------------------------------------------ gzfact */

export const gFactorFixture = (id, at, { title = 'One mole of carbon dioxide' } = {}) => panelFixture('gzfact', id, at, { title });
registerFixture('gzfact', panelHandler(() => ({
  glass: [{ key: 'cyl', win: { x: 7, y: 9, w: 30, h: 44 }, piston: 0.55, speed: 1, contents: [{ f: 'CO2', phase: 'g', n: 14, color: '#8d8f86', r: 1.7 }] }],
  rows: { x: 48, y: 15, w: 68, step: 9.4, size: 2.7, split: 0.56, list: [['Amount', '1.000 mol'], ['Volume', `${CO2.V.toFixed(3)} L`], ['Temperature', `${CO2.T} K`], ['The gauge reads', `${REAL_P.toLocaleString('en-US')} kPa`], ['$R$', '$8.314\\,\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$', INKS.text]] }
})));

/* ------------------------------------------------------------------ gvdw */

const MODES = [{ a: false, b: false }, { a: true, b: false }, { a: false, b: true }, { a: true, b: true }];
export const gCorrectFixture = (id, at, { title = 'Nitrogen at 200 K' } = {}) =>
  panelFixture('gvdw', id, at, { title, cells: [{ dial: 'm', name: 'Corrections', labels: ['Neither', '$a$ only', '$b$ only', 'Both'], plain: ['Neither', 'a only', 'b only', 'Both'], x0: 3, x1: 78, y: 2, h: 6.6 }] });
registerFixture('gvdw', panelHandler(f => {
  const m = MODES[dialAt(f, 'm') - 1];
  return {
    graph: { x: 14, y: 16, w: 58, h: 36, xr: [0, 15], yr: [0, 2.4], xTicks: [0, 5, 10, 15], yTicks: [0, 0.5, 1, 1.5, 2], xLabel: 'Moles in each liter', yLabel: '$Z$', yLabelY: 13, hlines: [{ y: 1, color: INKS.dust }], curves: [{ pts: sample(c => zAt(c), 0, 15, 40), color: 'rgba(200,205,210,0.4)', lw: 0.4, dash: [4, 4] }, { pts: sample(c => zAt(c, m), 0, 15, 40), color: INKS.amber, lw: 0.65 }] },
    lines: [['$\\left(P + \\frac{an^2}{V^2}\\right)(V - nb) = nRT$', 97, 20, 2.8, INKS.text, { maxW: 40 }], [`$a = ${N2.a.toFixed(0)}\\,\\frac{\\text{kPa}\\cdot\\text{L}^2}{\\text{mol}^2}$`, 97, 32, 2.6, m.a ? INKS.amber : INKS.dust], [`$b = ${N2.b}\\,\\frac{\\text{L}}{\\text{mol}}$`, 97, 41, 2.6, m.b ? INKS.amber : INKS.dust], ['Dashed: measured nitrogen', 97, 51, 2, INKS.dust]]
  };
}, { live: false }));

/* ------------------------------------------------------------------ gpress */

export const gPressFixture = (id, at, { title = 'Carbon dioxide under a piston' } = {}) =>
  panelFixture('gpress', id, at, { title, cells: [{ dial: 'T', name: 'Temperature, K', label: 'K', lead: 6, labels: PRESS.map(p => String(p.T)), x0: 42, x1: 74, y: 2, h: 6.6 }, { dial: 'V', name: 'Volume, L', label: 'L', lead: 6, labels: PRESS_V.map(v => v.toFixed(2)), x0: 75, x1: 117, y: 2, h: 6.6 }] });
const pressNow = f => { const row = PRESS[dialAt(f, 'T') - 1]; const i = dialAt(f, 'V') - 1; return { row, V: PRESS_V[i], P: row.P[i], share: liquidShare(row, PRESS_V[i]) }; };
const TALL = 36; const FLOOR = 57;
registerFixture('gpress', panelHandler(f => {
  const q = pressNow(f);
  return { rows: { x: 54, y: 22, w: 62, step: 10.5, size: 2.8, split: 0.56, list: [['Amount', '1.00 mol', INKS.text], ['Pressure', `${q.P.toFixed(2)} MPa`], ['Liquid in the cylinder', q.share > 0 ? `${Math.max(1, Math.round(q.share * 100))}% of the volume` : 'none']] } };
}, {
  draw(ctx, F, f, b) {
    if (b.bodies) return; const q = pressNow(f); const h = (q.V / 0.6) * TALL; const x = 14; const w = 22; const top = FLOOR - h;
    rect(ctx, F, x, top, w, h, 'rgba(150,165,170,0.22)'); if (q.share > 0) rect(ctx, F, x, FLOOR - h * q.share, w, h * q.share, '#7fa3bf');
    for (let i = 0; i < 26; i++) { const u = (i * 0.618 + b.clock * 0.05 * (1 + (i % 3))) % 1; const v = (i * 0.381 + b.clock * 0.07 * (1 + (i % 4))) % 1; const g = h * (1 - q.share); ctx.fillStyle = '#b9bfc0'; ctx.beginPath(); ctx.arc(F.x(x + 1.2 + u * (w - 2.4)), F.y(top + 1 + v * Math.max(0, g - 2)), Math.max(1.4, F.len(0.55)), 0, Math.PI * 2); ctx.fill(); }
    rect(ctx, F, x - 0.4, top - 2.6, w + 0.8, 2.6, '#8d9294'); rect(ctx, F, x + w / 2 - 1, 12.5, 2, top - 15.1 > 0 ? top - 15.1 : 0.1, '#6d7173'); ctx.strokeStyle = '#a9b4b8'; ctx.beginPath(); ctx.moveTo(F.x(x), F.y(15)); ctx.lineTo(F.x(x), F.y(FLOOR)); ctx.lineTo(F.x(x + w), F.y(FLOOR)); ctx.lineTo(F.x(x + w), F.y(15)); ctx.stroke();
  },
  build: (f, state, c) => rigOf(c, ({ M, L, piece, drop, std }) => {
    const wet = std({ color: '#9fc0d4', roughness: 0.05, transparent: true, opacity: 0.6 }); const r = 0.05; const H = 0.24; const K = 140;
    // A thick glass tube between two steel flanges held by four tie rods: the frame a gas is really liquefied in.
    piece(25, 0, 38, K, () => {
      for (const y of [0.012, 0.036 + H]) { L.slab(M.steel, 0.15, 0.022, 0.15, 0, y, 0, 0.003); for (const a of [-1, 1]) for (const z of [-1, 1]) L.lathe(M.nickel, [[0, 0], [0.0085, 0], [0.0085, 0.007], [0, 0.007]], a * 0.063, y + 0.011, z * 0.063, { n: 6 }); }
      for (const a of [-1, 1]) for (const z of [-1, 1]) L.rod(M.steel, [a * 0.063, 0.02, z * 0.063], [a * 0.063, 0.03 + H, z * 0.063], 0.0045, 14);
      L.lathe(M.glass, [[r, 0], [r + 0.006, 0], [r + 0.006, H], [r, H], [r, 0]], 0, 0.024, 0, { n: 48 }); L.ring(M.gum, r + 0.003, 0.002, 0, 0.0245, 0, [Math.PI / 2, 0, 0], Math.PI * 2, 40);
    });
    const stroke = q => piece(25, 0, 38, K, () => { const y = 0.024 + (q.V / 0.6) * (H - 0.03); L.lathe(M.steel, [[0, 0], [r - 0.001, 0], [r - 0.001, 0.006], [r - 0.003, 0.007], [r - 0.003, 0.011], [r - 0.001, 0.012], [r - 0.001, 0.02], [0.012, 0.021], [0.012, H + 0.09 - (y - 0.024)], [0, H + 0.09 - (y - 0.024)]], 0, y, 0, { n: 40 }); if (q.share > 0) L.lathe(wet, [[0, 0], [r - 0.0015, 0], [r - 0.0015, (y - 0.024) * q.share], [0, (y - 0.024) * q.share]], 0, 0.0245, 0, { n: 40 }); });
    let was = pressNow(f); let g = stroke(was);
    return { sync(fx) { const q = pressNow(fx); if (q.V === was.V && q.row === was.row) return; was = q; drop(g); g = stroke(q); } };
  })
}));
