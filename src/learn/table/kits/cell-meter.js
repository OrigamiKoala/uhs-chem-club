/**
 * kits/cell-meter.js — the instruments of Brinewire's q10-meter (The Voltmeter as an Analyst), on the cell kit (`instrument.js`).
 *
 *   ANALYST CELL (`mtcell`)     two beakers of one metal and a meter: 'silver', 'iodide' or 'ammine'; or 'daniell', zinc and copper with a graph to set
 *   GOLD TEST (`mtgold`)        gold in nitric acid, alone and with chloride
 *   CERIUM BURETTE (`mtcerium`) cerium(IV) run into iron(II), followed by a platinum strip
 *   HEATED CELL (`mtheat`)      the hydrogen–oxygen cell's voltage at four temperatures
 *   SLOPE GRAPH (`lineplot`)    the slope tool of `line-tool.js`
 *
 * Every figure is `engine/celldata-meter.js`'s.
 */

import { registerFixture } from './cell-registry.js';
import { say } from './matter-draw.js';
import { INKS, dialAt, paintGraph, sample } from './graph-draw.js';
import { defineInstrument, instrumentFixture, column, table, standAt } from './instrument.js';
import { rigWith, flatCell, flatStrip, flatBurette } from './instrument-rigs.js';
import { LINE_HANDLER } from './line-tool.js';
import { SILVER, IODIDE, E_IODIDE, AMMINE, E_AMMINE, GOLD, CERIUM, ceriumAt, FUEL, fuelAt, DANIELL } from '../../engine/celldata-meter.js';
import { sciTex } from '../../engine/phdata.js';
import { addTourText } from '../tour.js';

export { lineplotFixture } from './line-tool.js';
registerFixture('lineplot', LINE_HANDLER);

const A = { x: 4, y: 25, w: 21, h: 26 }; const B = { x: 33, y: 25, w: 21, h: 26 }; const METER = { x: 29, y: 10 };
const base = standAt;
const line = (ctx, F, t, x, y, { color = INKS.text, u = 2.4, align = 'center', w } = {}) => say(ctx, t, F.x(x), F.y(y), F.size(u, 5.4), { align, color, weight: 700, ...(w ? { maxW: F.len(w) } : {}) });

/* ------------------------------------------------------------------ two beakers and a meter */

const NEW_V = [0.96, 0.98, 1.10, 1.22]; const VOLT = NEW_V.map(v => v.toFixed(2));
const CELLS = {
  silver: { metal: ['ag', 'ag'], E: SILVER.E, a: [{ f: 'Ag+', phase: 'aq', n: 1 }], b: [{ f: 'Ag+', phase: 'aq', n: 9 }], names: ['Sample', '1.0 M $\\ce{Ag+}$'], half: '$\\ce{Ag+ + e- -> Ag}$' },
  iodide: { metal: ['ag', 'ag'], E: E_IODIDE, a: [{ f: 'AgI', phase: 's', n: 7 }, { f: 'I-', phase: 'aq', n: 4 }], b: [{ f: 'Ag+', phase: 'aq', n: 9 }], names: ['$\\ce{AgI}$, 0.10 M $\\ce{I-}$', '1.0 M $\\ce{Ag+}$'], half: '$\\ce{Ag+ + e- -> Ag}$' },
  ammine: { metal: ['cu', 'cu'], E: E_AMMINE, a: [{ f: 'Cu(NH3)4 2+', phase: 'aq', n: 3 }, { f: 'NH3', phase: 'aq', n: 5 }], b: [{ f: 'Cu 2+', phase: 'aq', n: 8 }], names: ['With ammonia', '1.0 M $\\ce{Cu^2+}$'], half: '$\\ce{Cu^2+ + 2 e- -> Cu}$', tint: ['#2f55a8', '#4f8fbf'] },
  daniell: { metal: ['zn', 'cu'], a: [{ f: 'Zn 2+', phase: 'aq', n: 7 }], b: [{ f: 'Cu 2+', phase: 'aq', n: 1 }], names: ['1.0 M $\\ce{Zn^2+}$', `$${sciTex(DANIELL.c, 2)}$ M $\\ce{Cu^2+}$`], tint: [undefined, '#7f9bb0'] }
};
export const mtcellFixture = (id, at, mode, title = 'Cell and voltmeter') => instrumentFixture('mtcell', id, at, { title, mode, cells: mode === 'daniell' ? { cold: ['Voltage at 298 K', VOLT, 3], hot: ['Voltage at 348 K', VOLT, 3] } : {} });
export const lineNow = f => ({ cold: NEW_V[dialAt(f, 'cold', 3) - 1], hot: NEW_V[dialAt(f, 'hot', 3) - 1] });
const cellRig = f => { const c = CELLS[f.props.mode]; return { a: A, b: B, left: c.metal[0], right: c.metal[1], meter: METER, needle: c.E == null ? 0 : -0.9 + c.E * 1.6 }; };
defineInstrument(registerFixture, 'mtcell', {
  rows: f => (f.props.mode === 'daniell' ? [{ dial: 'cold', label: '298 K', lead: 11, labels: VOLT, x0: 60, x1: 118, y: 1.6, h: 6.4 }, { dial: 'hot', label: '348 K', lead: 11, labels: VOLT, x0: 60, x1: 118, y: 9.4, h: 6.4 }] : []),
  glass(f) {
    const c = CELLS[f.props.mode];
    return [['a', A, 0], ['b', B, 1]].map(([key, g, i]) => ({ key, shape: 'beaker', ...g, tall: 22, fit: 0.86, water: 3, contents: c[key], liquid: { level: 0.74, tint: c.tint?.[i] }, name: c.names[i], nameY: 4, nameW: 27 }));
  },
  rig: rigWith(f => ({ cell: cellRig(f) })),
  draw(ctx, F, f, b) {
    const c = CELLS[f.props.mode]; const mode = f.props.mode;
    if (!b.bodies) flatCell(ctx, F, cellRig(f));
    if (mode === 'daniell') {
      const v = lineNow(f); const at = [[298, 348], [v.cold, v.hot]];
      paintGraph(ctx, F, { x: 72, y: 24, w: 44, h: 28, xr: [288, 358], yr: [0.9, 1.3], xTicks: [298, 323, 348], yTicks: [0.9, 1.0, 1.1, 1.2, 1.3].map(t => [t, t.toFixed(1)]), xLabel: 'Temperature, K', yLabel: 'Cell voltage, V', yLabelY: 20.6,
        curves: [{ pts: [[288, DANIELL.E0], [358, DANIELL.E0]], color: INKS.blue, dash: true }, { pts: [[298, v.cold], [348, v.hot]], color: INKS.amber }], points: at[0].map((x, i) => ({ x, y: at[1][i], r: 1.1, color: INKS.amber })) });
      line(ctx, F, 'Dashed: both ions at 1.0 M', 94, 61.4, { u: 2, color: INKS.dust, w: 50 });
      return;
    }
    line(ctx, F, 'Meter', 88, 7, { u: 2.2, color: INKS.dust }); line(ctx, F, `${c.E.toFixed(3)} V`, 88, 15, { u: 4, color: INKS.amber });
    line(ctx, F, c.half, 88, 28, { u: 2.6, w: 58 });
    const rows = { silver: [['Both strips are silver', 38], ['$25\\,^\\circ\\text{C}$', 46]], iodide: [[`$[\\ce{I-}] = ${IODIDE.c.toFixed(2)}$ M over the solid`, 38], ['$\\ce{AgI(s) <=> Ag+ + I-}$', 47]], ammine: [[`$[\\ce{Cu(NH3)4^2+}] = ${AMMINE.held.toFixed(3)}$ M`, 37], [`$[\\ce{NH3}] = ${AMMINE.nh3.toFixed(1)}$ M`, 45], ['$\\ce{Cu^2+ + 4 NH3 <=> Cu(NH3)4^2+}$', 54]] }[mode];
    for (const [t, y] of rows) line(ctx, F, t, 88, y, { u: 2.3, w: 60 });
  }
});

/* ------------------------------------------------------------------ gold */

export const mtgoldFixture = (id, at, title = 'Gold in nitric acid') => instrumentFixture('mtgold', id, at, { title });
const G1 = { x: 4, y: 14, w: 23, h: 32 }; const G2 = { x: 31, y: 14, w: 23, h: 32 };
defineInstrument(registerFixture, 'mtgold', {
  glass: () => [
    { key: 'a', shape: 'beaker', ...G1, fit: 0.82, water: 2, contents: [{ f: 'NO3-', phase: 'aq', n: 4 }, { f: 'H3O+', phase: 'aq', n: 5 }], liquid: { level: 0.72 }, name: '$\\ce{HNO3}$', nameY: 4 },
    { key: 'b', shape: 'beaker', ...G2, fit: 0.82, water: 2, contents: [{ f: 'NO3-', phase: 'aq', n: 2 }, { f: 'H3O+', phase: 'aq', n: 3 }, { f: 'Cl-', phase: 'aq', n: 4 }, { f: 'Au(Cl)4-', phase: 'aq', n: 2 }], liquid: { level: 0.72, tint: '#c98f2a' }, name: '$\\ce{HNO3}$ and $\\ce{HCl}$', nameY: 4, nameW: 28 }
  ],
  rig: rigWith(() => ({ strips: [{ x: G1.x + 16, y: base(G1), h: 28, metal: 'au', w: 2.4 }, { x: G2.x + 16, y: base(G2), h: 20, metal: 'au', w: 1.5, lift: 9 }] })),
  draw(ctx, F, f, b) {
    if (!b.bodies) { flatStrip(ctx, F, { x: G1.x + 17, y0: 10, y1: 42, metal: 'au', w: 2.6 }); flatStrip(ctx, F, { x: G2.x + 17, y0: 10, y1: 32, metal: 'au', w: 1.5 }); }
    line(ctx, F, 'Gold unchanged', 15.5, 57, { u: 2.1, w: 27 }); line(ctx, F, 'Gold dissolving', 42.5, 57, { u: 2.1, color: INKS.amber, w: 27 });
    table(ctx, F, { cols: [['Reduction', 84], ['$E^\\circ$, V', 111]], y: 12, step: 11, x0: 60, x1: 118, u: 2.2, rows: [['$\\ce{Au^3+ -> Au}$', GOLD.bare.toFixed(2)], ['$\\ce{Au(Cl)4- -> Au + 4 Cl-}$', GOLD.held.toFixed(2)], ['$\\ce{NO3- -> NO(g)}$, in acid', GOLD.nitrate.toFixed(2)]] });
  }
});

/* ------------------------------------------------------------------ cerium into iron */

const FLASK = { x: 5, y: 30, w: 24, h: 24 }; const STOPS = [2, 10, 18, 22, 30];
export const mtceriumFixture = (id, at, title = 'Cerium into iron') => instrumentFixture('mtcerium', id, at, { title, cells: { v: ['Cerium added, mL', STOPS.map(String)] } });
defineInstrument(registerFixture, 'mtcerium', {
  rows: () => [{ dial: 'v', label: 'mL in', lead: 12, labels: STOPS.map(String), x0: 34, x1: 117, y: 2, h: 6.4 }],
  glass(f) {
    const v = STOPS[dialAt(f, 'v') - 1]; const q = Math.min(1, v / CERIUM.mL); const n = Math.round(6 * q);
    return [{ key: 'b', shape: 'beaker', ...FLASK, tall: 23, fit: 0.72, water: 3, sig: `ce${v}`, contents: [{ f: 'Fe 2+', phase: 'aq', n: 6 - n }, { f: 'Fe 3+', phase: 'aq', n }, { f: 'Ce 3+', phase: 'aq', n }, { f: 'Ce 4+', phase: 'aq', n: Math.max(0, Math.round((6 * (v - CERIUM.mL)) / CERIUM.mL)) }], liquid: { level: 0.45 + v * 0.008, tint: v > CERIUM.mL ? '#d0a040' : '#b8a878' } }];
  },
  rig: rigWith(f => ({ strips: [{ x: FLASK.x + 18, y: base(FLASK) + 2, h: 24, metal: 'pt', w: 1.6 }], burettes: [{ x: FLASK.x + 11, y: base(FLASK), h: 30, lift: 23, level: 0.9 - 0.02 * STOPS[dialAt(f, 'v') - 1], tint: '#d8a23a' }] })),
  draw(ctx, F, f, b) {
    const v = STOPS[dialAt(f, 'v') - 1];
    if (!b.bodies) { flatBurette(ctx, F, { x: FLASK.x + 11, y0: 3, y1: 28.6, level: 0.9 - 0.02 * v, tint: '#d8a23a' }); flatStrip(ctx, F, { x: FLASK.x + 19, y0: 25, y1: 50, metal: 'pt', w: 1.8 }); }
    line(ctx, F, 'Platinum strip in $\\ce{Fe^2+}$', 18, 60, { u: 2, w: 34 });
    // The middle of the jump is left off the curve: it is what the stage asks for.
    paintGraph(ctx, F, {
      x: 48, y: 15, w: 68, h: 28, xr: [0, 40], yr: [0.5, 1.8], xTicks: [0, 10, 20, 30, 40], yTicks: [0.6, 1.0, 1.4, 1.8].map(t => [t, t.toFixed(1)]), xLabel: 'Cerium(IV) solution added, mL', yLabel: 'Voltage against hydrogen, V', yLabelY: 12.6,
      curves: [{ pts: sample(ceriumAt, 0.5, 19.6, 80), color: INKS.blue }, { pts: sample(ceriumAt, 20.4, 40, 80), color: INKS.blue }], vlines: [{ x: CERIUM.mL, color: INKS.text, label: 'all iron used up', at: 24 }],
      points: [{ x: v, y: ceriumAt(v), color: INKS.amber, r: 1.3 }]
    });
    line(ctx, F, `$\\ce{Fe^3+ + e- -> Fe^2+}$: $${CERIUM.fe.toFixed(2)}$ V`, 82, 54.4, { u: 2.1, w: 70 }); line(ctx, F, `$\\ce{Ce^4+ + e- -> Ce^3+}$: $${CERIUM.ce.toFixed(2)}$ V`, 82, 60.6, { u: 2.1, w: 70 });
  }
});

/* ------------------------------------------------------------------ a cell in a warm bath */

const TEMPS = FUEL.T.map(String);
export const mtheatFixture = (id, at, title = 'Cell in a warm bath') => instrumentFixture('mtheat', id, at, { title, cells: { T: ['Temperature, K', TEMPS] } });
const FA = { ...A, y: 26 }; const FB = { ...B, y: 26 };
const heatNow = f => FUEL.T[dialAt(f, 'T') - 1];
defineInstrument(registerFixture, 'mtheat', {
  rows: () => [{ dial: 'T', label: 'K', lead: 6, labels: TEMPS, x0: 61, x1: 118, y: 2, h: 6.6 }],
  glass: f => [['a', FA, 'H2', '$\\ce{H2}$ side'], ['b', FB, 'O2', '$\\ce{O2}$ side']].map(([key, g, gas, name]) => ({ key, shape: 'beaker', ...g, tall: 22, fit: 0.86, water: 6, tempC: heatNow(f) - 273, contents: [{ f: gas, phase: 'aq', n: 4 }, { f: 'H3O+', phase: 'aq', n: 2 }], liquid: { level: 0.74 }, name, nameY: 4 })),
  rig: rigWith(f => ({ cell: { a: FA, b: FB, left: 'pt', right: 'pt', meter: METER, needle: 0.5 - (heatNow(f) - 298) * 0.006 } })),
  draw(ctx, F, f, b) {
    const T = heatNow(f); if (!b.bodies) flatCell(ctx, F, { a: FA, b: FB, left: 'pt', right: 'pt', meter: METER, needle: 0.5 - (T - 298) * 0.006 });
    line(ctx, F, `Meter at ${T} K`, 89, 20, { u: 2.3, color: INKS.dust }); line(ctx, F, `${fuelAt(T).toFixed(3)} V`, 89, 30, { u: 4.2, color: INKS.amber });
    line(ctx, F, '$\\ce{2 H2(g) + O2(g) -> 2 H2O(l)}$', 89, 44, { u: 2.5, w: 58 }); line(ctx, F, 'Both gases at 1 atm', 89, 53, { u: 2.2 });
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'cell:mtcell': T('Cell and voltmeter', f => (f.props?.mode === 'daniell' ? 'Tap a voltage for each temperature to draw the line.' : 'Two strips of one metal, joined through a voltmeter.')),
  'cell:mtgold': T('Gold in nitric acid', 'Gold in nitric acid alone, and with hydrochloric acid added.'),
  'cell:mtcerium': T('Cerium into iron', 'Tap a volume to see the flask and the voltage there.'),
  'cell:mtheat': T('Cell in a warm bath', 'Tap a temperature to read the voltage of the same cell.'),
  'cell:lineplot': T('Voltage and temperature', 'Tap two points to draw the triangle between them.')
});
