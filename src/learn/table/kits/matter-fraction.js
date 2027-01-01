/**
 * kits/matter-fraction.js — the instruments of Mirrowen's q8-fraction (Mole Fraction and Vapor), on the matter kit.
 *
 *   COUNTS (`xcount`)     three mixtures of ethanol and water, counted by the molecule
 *   WARMING (`warmsol`)   one solution at three temperatures: its moles, its water, its volume
 *   BALANCE (`densol`)    a liter of glycol solution, on the balance
 *   MIXING (`mixvol`)     ethanol and water apart, then together
 *   PRESSURE (`loadsol`)  water at 60 °C with a dissolved solid in it, its vapor pressure on a gauge
 *   TWO LIQUIDS (`duo`)   pentane and hexane in one sealed flask: the pressure of each vapor, and the vapor beside the liquid
 *   THREE FLASKS (`devline`) the measured pressure of three unlabelled pairs against the straight line
 *
 * Each is one pure `view` (`panel-draw.js` `panelHandler`), so the flat picture and the 3D glass say the same thing. Every figure is
 * `engine/matterdata-fraction.js`'s.
 */

import { registerFixture } from './matter-registry.js';
import { INKS, dialAt, sample } from './graph-draw.js';
import { panelFixture, panelHandler } from './panel-draw.js';
import { COUNTS, WARM, GLYCOL, GLYCOL_G, POURED, LOADS, SOLIDS, loadAt, PURE_WATER, DUO, duoAt, DUO_ASKED, PAIRS, pairAt, FLASKS } from '../../engine/matterdata-fraction.js';

const WATER = '#6f9cc0'; const OIL = '#e59b24'; const SECOND = '#8a9a5a'; const SOLID = '#e8e0d0';
const FLASKW = { x: 5, y: 15, w: 38, h: 36 };
const MOLAR = '\\frac{\\text{mol}}{\\text{L}}';

/* ------------------------------------------------------------------ xcount */

export const countFixture = (id, at, { title = 'Three mixtures, counted' } = {}) =>
  panelFixture('xcount', id, at, { clear: 44, title, cells: [{ dial: 'mix', name: 'Mixture', labels: ['Mixture A', 'Mixture B', 'Mixture C'], x0: 3, x1: 72, y: 2, h: 6.6 }] });
registerFixture('xcount', panelHandler(f => {
  const i = dialAt(f, 'mix') - 1; const m = COUNTS[i];
  return {
    glass: [{ key: 'mix', win: FLASKW, shape: 'beaker', h: 22, level: 0.8, tint: '#a9bcc9', contents: [{ f: 'C2H5OH', phase: 'l', n: m.a, color: OIL, r: 1.7 }, { f: 'H2O', phase: 'l', n: m.w, color: WATER, r: 1.2 }] }],
    key: { list: [{ color: OIL, f: 'C2H5OH', label: 'ethanol' }, { color: WATER, f: 'H2O', label: 'water' }], x: 9, y: 55.4, w: 32 },
    rows: { x: 54, y: 20, w: 60, step: 9, size: 2.8, list: [['Ethanol molecules', String(m.a)], ['Water molecules', String(m.w)], ['Mole fraction of ethanol', i === 2 ? '?' : (m.a / (m.a + m.w)).toFixed(2)]] }
  };
}));

/* ------------------------------------------------------------------ warmsol */

export const warmFixture = (id, at, { title = 'One solution, warmed' } = {}) =>
  panelFixture('warmsol', id, at, { clear: 44, title, cells: [{ dial: 't', name: 'Temperature', label: '$^\\circ\\text{C}$', lead: 8, labels: WARM.runs.map(r => String(r.t)), x0: 3, x1: 60, y: 2, h: 6.6 }] });
registerFixture('warmsol', panelHandler(f => {
  const r = WARM.runs[dialAt(f, 't') - 1];
  return {
    glass: [{ key: 'flask', win: FLASKW, shape: 'flask', h: 28, sig: 'warm', tempC: r.t, level: 0.5 + (r.mL - 509) / 90, tint: '#8fb0c9', contents: [{ f: 'Na+', phase: 'aq', n: 5, color: '#a78bc0', r: 1.2 }, { f: 'Cl-', phase: 'aq', n: 5, color: SECOND, r: 1.5 }] }],
    key: { list: [{ color: '#a78bc0', f: 'Na+', label: '$\\ce{Na+}$' }, { color: SECOND, f: 'Cl-', label: '$\\ce{Cl-}$' }], x: 11, y: 55.4, w: 28 },
    rows: { x: 54, y: 20, w: 60, step: 9, size: 2.8, list: [['Dissolved $\\ce{NaCl}$', `${WARM.mol.toFixed(3)} mol`], ['Water', `${WARM.kg.toFixed(3)} kg`], ['Volume of solution', `${r.mL} mL`]] }
  };
}));

/* ------------------------------------------------------------------ densol */

export const densityFixture = (id, at, { title = 'One liter on the balance' } = {}) =>
  panelFixture('densol', id, at, { title });
registerFixture('densol', panelHandler(() => ({
  glass: [{ key: 'liter', win: { ...FLASKW, y: 11, h: 40 }, shape: 'flask', h: 30, level: 0.72, tint: '#9db98a', deep: true, contents: [{ f: 'C2H6O2', phase: 'aq', n: 4, color: OIL, r: 1.8 }, { f: 'H2O', phase: 'aq', n: 14, color: WATER, r: 1.1 }] }],
  key: { list: [{ color: OIL, f: 'C2H6O2', label: '$\\ce{C2H6O2}$' }, { color: WATER, f: 'H2O', label: 'water' }], x: 6, y: 55.4, w: 36 },
  rows: { x: 54, y: 14, w: 60, step: 9, size: 2.8, list: [['Volume of solution', '1.000 L'], ['Mass of solution', `${GLYCOL_G.toFixed(0)} g`], ['Dissolved $\\ce{C2H6O2}$', `${GLYCOL.mol.toFixed(2)} mol`], ['Molar mass of $\\ce{C2H6O2}$', `$${GLYCOL.M}\\,\\frac{\\text{g}}{\\text{mol}}$`], ['Molarity', `$${GLYCOL.mol.toFixed(2)}\\,${MOLAR}$`]] }
})));

/* ------------------------------------------------------------------ mixvol */

export const mixVolumeFixture = (id, at, { title = 'Apart, then together' } = {}) =>
  panelFixture('mixvol', id, at, { title, cells: [{ dial: 'go', name: 'Mix', labels: ['Apart', 'Mixed'], x0: 38, x1: 82, y: 2, h: 6.6 }] });
registerFixture('mixvol', panelHandler(f => {
  const mixed = dialAt(f, 'go') === 2; const e = POURED.ethanol; const w = POURED.water;
  const eth = n => ({ f: 'C2H5OH', phase: 'l', n, color: OIL, r: 1.6 }); const wat = n => ({ f: 'H2O', phase: 'l', n, color: WATER, r: 1.1 });
  const glass = mixed
    ? [{ key: 'both', win: { x: 45, y: 16, w: 30, h: 27 }, shape: 'beaker', h: 24, level: 0.8, tint: '#a9bcc9', name: 'Together', contents: [eth(8), wat(16)] }]
    : [{ key: 'e', win: { x: 14, y: 16, w: 30, h: 27 }, shape: 'beaker', h: 24, level: 0.42, tint: '#cbb38a', name: 'Ethanol', contents: [eth(8)] }, { key: 'w', win: { x: 76, y: 16, w: 30, h: 27 }, shape: 'beaker', h: 24, level: 0.42, tint: '#8fb0c9', name: 'Water', contents: [wat(16)] }];
  return {
    glass,
    lines: mixed
      ? [[`${POURED.total.toFixed(1)} mL`, 60, 49, 3.2, INKS.amber], [`${(e.mL * e.d + w.mL * w.d).toFixed(1)} g`, 60, 56, 2.6]]
      : [[`${e.mL.toFixed(1)} mL`, 29, 49, 3.2, INKS.amber], [`${(e.mL * e.d).toFixed(1)} g`, 29, 56, 2.6], [`${w.mL.toFixed(1)} mL`, 91, 49, 3.2, INKS.amber], [`${(w.mL * w.d).toFixed(1)} g`, 91, 56, 2.6]]
  };
}));

/* ------------------------------------------------------------------ loadsol */

export const loadFixture = (id, at, { title = 'Vapor over a solution' } = {}) =>
  panelFixture('loadsol', id, at, { title, seen: [1], cells: [{ dial: 'run', name: 'Solid in 18.0 g of water', labels: LOADS.map(l => `${l.g.toFixed(l.g < 10 ? 2 : 1)} g ${l.s}`), x0: 3, x1: 117, y: 2, h: 6.6 }] });
const loadSettle = state => { for (const f of Object.values(state.fixtures || {})) if (f.kind === 'loadsol') { const v = dialAt(f, 'run'); if (!(f.props.seen || []).includes(v)) f.props.seen = [...(f.props.seen || []), v]; } };
registerFixture('loadsol', panelHandler(f => {
  const now = dialAt(f, 'run') - 1; const r = loadAt(LOADS[now]); const n = Math.max(1, Math.round(r.n * 12));
  const seen = f.props.seen || [1];
  return {
    glass: [{ key: 'still', win: { x: 5, y: 15, w: 32, h: 36 }, shape: 'round', h: 30, sealed: true, tempC: 60, level: 0.4, tint: '#8fb0c9', sig: `${r.s}${r.g}`, contents: [{ f: SOLIDS[r.s].f, phase: 'aq', n, color: SOLID, r: r.s === 'urea' ? 1.3 : 1.9 }, { f: 'H2O', phase: 'aq', n: 12, color: WATER, r: 1.1 }, { f: 'H2O', phase: 'g', n: Math.round(r.P / 2), color: '#b9d0e2', r: 1.1 }] }],
    key: { list: [{ color: SOLID, f: SOLIDS[r.s].f, label: r.s }, { color: WATER, f: 'H2O', label: 'water' }], x: 6, y: 55.4, w: 32 },
    lines: [
      ['Solid', 50, 17, 2.1, INKS.dust], ['Solid, mol', 71, 17, 2.1, INKS.dust], ['$x_{\\text{water}}$', 90, 17, 2.4, INKS.dust], ['$P$, kPa', 108, 17, 2.4, INKS.dust],
      ['none', 50, 24.4, 2.3], ['0', 71, 24.4, 2.4], ['1.00', 90, 24.4, 2.4], [PURE_WATER.toFixed(1), 108, 24.4, 2.4],
      ...LOADS.flatMap((l, i) => { const q = loadAt(l); const y = 31.8 + i * 7.4; const ink = i === now ? INKS.amber : INKS.text; const got = seen.includes(i + 1);
        return [[`${l.g.toFixed(l.g < 10 ? 2 : 1)} g ${l.s}`, 50, y, 2.1, ink, { maxW: 24 }], [got ? q.n.toFixed(3) : '', 71, y, 2.4, ink], [got ? q.x.toFixed(2) : '', 90, y, 2.4, ink], [got ? q.P.toFixed(1) : '', 108, y, 2.4, ink]].filter(t => t[0]); })
    ]
  };
}, { settle: loadSettle }));

/* ------------------------------------------------------------------ duo */

/** `mode` 'sum': the total pressure at three mixtures, one asked for. 'vapor': the asked mixture with its vapor counted beside it. */
export const duoFixture = (id, at, { title = 'Pentane and hexane', mode = 'sum' } = {}) =>
  panelFixture('duo', id, at, { title, mode, cells: mode === 'sum' ? [{ dial: 'x', name: 'Mole fraction of pentane', label: '$x_{\\text{pentane}}$', lead: 19, labels: ['0', '0.25', '0.50', '1.00'], x0: 3, x1: 92, y: 2, h: 6.8 }] : [] });
const DUO_X = [0, 0.25, 0.5, 1];
const pent = (n, phase) => ({ f: 'C5H12', phase, n, color: OIL, r: 1.5 }); const hexa = (n, phase) => ({ f: 'C6H14', phase, n, color: SECOND, r: 1.7 });
const DUO_KEY = { list: [{ color: OIL, label: 'pentane' }, { color: SECOND, label: 'hexane' }], x: 7, y: 55.4, w: 34 };
registerFixture('duo', panelHandler(f => {
  if (f.props.mode === 'vapor') {
    const r = DUO_ASKED; const nv = 15; const up = Math.round(nv * r.y);
    return {
      glass: [
        { key: 'vapor', name: 'Vapor', win: { x: 5, y: 8, w: 40, h: 19 }, h: 9, sealed: true, contents: [pent(up, 'g'), hexa(nv - up, 'g')] },
        { key: 'liquid', name: 'Liquid', win: { x: 5, y: 32.6, w: 40, h: 19 }, h: 9, level: 0.9, tint: '#b9a77c', contents: [pent(4, 'l'), hexa(12, 'l')] }
      ],
      key: { ...DUO_KEY, y: 57.4 },
      rows: { x: 56, y: 14, w: 58, step: 9, size: 2.7, list: [['Pentane in the liquid', `$x = ${DUO.asked}$`], ['Pentane in the vapor', '?'], ['Pressure of pentane', `${r.a.toFixed(1)} kPa`, INKS.text], ['Pressure of hexane', `${r.b.toFixed(1)} kPa`, INKS.text], ['Total pressure', `${r.P.toFixed(1)} kPa`, INKS.text]] }
    };
  }
  const x = DUO_X[dialAt(f, 'x') - 1]; const r = duoAt(x); const ask = x === DUO.asked;
  return {
    glass: [{ key: 'flask', win: FLASKW, shape: 'round', h: 30, sealed: true, level: 0.5, tint: '#b9a77c', contents: [pent(Math.round(8 * x), 'l'), hexa(Math.round(8 * (1 - x)), 'l'), ...(ask ? [] : [pent(Math.round(r.a / 6), 'g'), hexa(Math.round(r.b / 6), 'g')])] }],
    key: DUO_KEY,
    rows: { x: 54, y: 19, w: 60, step: 9, size: 2.8, list: [['Pentane alone', `${DUO.pentane} kPa`, INKS.text], ['Hexane alone', `${DUO.hexane} kPa`, INKS.text], ['Pressure of pentane', ask ? '?' : `${r.a.toFixed(1)} kPa`], ['Pressure of hexane', ask ? '?' : `${r.b.toFixed(1)} kPa`], ['Total pressure', ask ? '?' : `${r.P.toFixed(1)} kPa`]] }
  };
}));

/* ------------------------------------------------------------------ devline */

export const devFixture = (id, at, { title = 'Three unlabeled flasks', w = 120, h = 56 } = {}) =>
  panelFixture('devline', id, at, { clear: 44, title, w, h, cells: [{ dial: 'fl', name: 'Flask', labels: ['Flask 1', 'Flask 2', 'Flask 3'], x0: 3, x1: 66, y: 2, h: 6.6 }] });
registerFixture('devline', panelHandler(f => {
  const id = FLASKS[dialAt(f, 'fl') - 1]; const p = PAIRS[id]; const mid = pairAt(id, 0.5); const top = Math.ceil(Math.max(p.Pa, p.Pb, mid.P) * 1.25 / 10) * 10;
  return {
    graph: {
      x: 14, y: 15, w: 66, h: 29, xr: [0, 1], yr: [0, top], xTicks: [0, [0.5, '0.5'], 1], yTicks: [0, top / 2, top], xLabel: 'Mole fraction of the first liquid', yLabel: 'Pressure, kPa', yLabelY: 12.6,
      curves: [{ pts: sample(x => pairAt(id, x).line, 0, 1, 2), color: INKS.axis, dash: true }, { pts: sample(x => pairAt(id, x).P, 0, 1, 60), color: INKS.blue, lw: 0.5 }],
      points: [0, 0.25, 0.5, 0.75, 1].map(x => ({ x, y: pairAt(id, x).P, color: INKS.amber, r: 0.9 }))
    },
    lines: [['Mixed half and half', 100, 19, 2.1, INKS.dust, { maxW: 34 }], [`${mid.P.toFixed(1)} kPa`, 100, 26, 3, INKS.amber], ['On the straight line', 100, 36, 2.1, INKS.dust, { maxW: 34 }], [`${mid.line.toFixed(1)} kPa`, 100, 43, 2.7]]
  };
}));
