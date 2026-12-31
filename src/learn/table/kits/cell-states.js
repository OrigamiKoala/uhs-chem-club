/**
 * kits/cell-states.js — the instruments of Brinewire's q9-ladder (Reduction Ladders), on the cell kit (`instrument.js`).
 *
 *   LADDER (`ldladder`)      states of one element in a row with E° on each step, over a glass of it: 'cu' or 'mn'
 *   THREE IONS (`ldthree`)   three ions, each with the step above it and the step below it
 *   STATE GRAPH (`ldstates`) n E° against oxidation state: 'set' (three heights to choose) or 'read' (oxygen)
 *   WATER LINE (`ldwater`)   the oxygen couple's voltage, with pH
 *   IRON MAP (`ldmap`)       voltage against pH, with the borders of iron's forms; tap a border to read its reaction
 *   PILE (`ldpile`)          an iron pile in sea water with a wire to a supply
 *
 * Ladders, graphs and maps are notation and stay flat; the glasses and metals beside them are solid at 3D On. Figures: `engine/celldata-ladder.js`.
 */

import { registerFixture } from './cell-registry.js';
import { say } from './matter-draw.js';
import { INKS, dialAt, paintGraph, sample } from './graph-draw.js';
import { defineInstrument, instrumentFixture, column, table, standAt } from './instrument.js';
import { rigWith, flatStrip, flatProbe } from './instrument-rigs.js';
import { COPPER, MANGANESE, MIDDLES, FROST_O, OXYGEN, SEA_PH, MAP, mapTop, mapOxide, mapMetal, PILE } from '../../engine/celldata-ladder.js';
import { COUPLES, METALS } from '../../engine/celldata.js';
import { sciTex } from '../../engine/phdata.js';
import { addTourText } from '../tour.js';

const GLASS = { x: 6, y: 12, w: 26, h: 38 };
const base = standAt;
const line = (ctx, F, t, x, y, { color = INKS.text, u = 2.4, align = 'center', w } = {}) => say(ctx, t, F.x(x), F.y(y), F.size(u, 5.4), { align, color, weight: 700, ...(w ? { maxW: F.len(w) } : {}) });
const arrow = (ctx, F, x0, x1, y, color = INKS.steel) => {
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = Math.max(1.4, F.len(0.28)); ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(y)); ctx.lineTo(F.x(x1 - 1.6), F.y(y)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(F.x(x1), F.y(y)); ctx.lineTo(F.x(x1 - 2.4), F.y(y - 1.1)); ctx.lineTo(F.x(x1 - 2.4), F.y(y + 1.1)); ctx.closePath(); ctx.fill(); ctx.lineWidth = 1;
};
const volts = v => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)} V`;

/* ------------------------------------------------------------------ a ladder */

const LADDERS = {
  cu: { states: [['$\\ce{Cu^2+}$', 48], ['$\\ce{Cu+}$', 78], ['$\\ce{Cu}$', 108]], over: '?', under: [volts(COPPER.first), volts(COPPER.second)], glass: [{ f: 'Cu 2+', phase: 'aq', n: 8 }], tint: '#3f7fae', name: '$\\ce{Cu^2+}$ and copper', counts: ['1 electron', '1 electron'], all: '2 electrons' },
  mn: { states: [['$\\ce{MnO4-}$', 48], ['$\\ce{MnO2}$', 78], ['$\\ce{Mn^2+}$', 108]], over: volts(MANGANESE.all), under: ['?', volts(MANGANESE.low)], glass: [{ f: 'MnO4-', phase: 'aq', n: 7 }], tint: '#6a1f63', name: '$\\ce{MnO4-}$ in acid', counts: ['', ''], all: '' }
};
export const ldladderFixture = (id, at, mode, title = 'Ladder') => instrumentFixture('ldladder', id, at, { title, mode });
defineInstrument(registerFixture, 'ldladder', {
  glass: f => { const m = LADDERS[f.props.mode]; return [{ key: 'b', shape: 'beaker', ...GLASS, fit: 0.72, water: 4, contents: m.glass, liquid: { level: 0.74, tint: m.tint, deep: f.props.mode === 'mn' }, name: m.name, nameW: 40 }]; },
  rig: rigWith(f => (f.props.mode === 'cu' ? { strips: [{ x: GLASS.x + 18, y: base(GLASS), h: 34, metal: 'cu', w: 2.4 }] } : {})),
  draw(ctx, F, f, b) {
    const m = LADDERS[f.props.mode];
    if (!b.bodies && f.props.mode === 'cu') flatStrip(ctx, F, { x: GLASS.x + 20, y0: 8, y1: 46, metal: 'cu', w: 2.6 });
    const y = 34; const [a, c, e] = m.states.map(s => s[1]);
    m.states.forEach(([t, x]) => line(ctx, F, t, x, y, { u: 3.2 }));
    const amber = t => (t === '?' ? INKS.amber : INKS.text);
    [[a, c, 0], [c, e, 1]].forEach(([p, q, i]) => { arrow(ctx, F, p + 8, q - 8, y); line(ctx, F, m.under[i], (p + q) / 2, y + 5.4, { u: 2.7, color: amber(m.under[i]) }); if (m.counts[i]) line(ctx, F, m.counts[i], (p + q) / 2, y + 11, { u: 2.1, color: INKS.dust }); });
    ctx.strokeStyle = INKS.steel; ctx.lineWidth = Math.max(1.4, F.len(0.28)); ctx.beginPath(); ctx.moveTo(F.x(a), F.y(y - 5)); ctx.lineTo(F.x(a), F.y(y - 11)); ctx.lineTo(F.x(e), F.y(y - 11)); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = INKS.steel; ctx.beginPath(); ctx.moveTo(F.x(e), F.y(y - 5)); ctx.lineTo(F.x(e - 1.2), F.y(y - 7.6)); ctx.lineTo(F.x(e + 1.2), F.y(y - 7.6)); ctx.closePath(); ctx.fill(); ctx.fillRect(F.x(e - 0.14), F.y(y - 11), F.len(0.28), F.len(4));
    line(ctx, F, m.over, c, y - 14.6, { u: 2.9, color: amber(m.over) }); if (m.all) line(ctx, F, m.all, c, y - 20, { u: 2.1, color: INKS.dust });
    line(ctx, F, 'Each arrow is a reduction, with its $E^\\circ$', c, 57, { u: 2.2, color: INKS.dust, w: 78 });
  }
});

/* ------------------------------------------------------------------ three ions */

export const ldthreeFixture = (id, at, title = 'Three ions, alone in water') => instrumentFixture('ldthree', id, at, { title });
defineInstrument(registerFixture, 'ldthree', {
  glass: () => MIDDLES.map((m, i) => ({ key: m.id, shape: 'beaker', x: 4 + i * 17, y: 14, w: 15, h: 30, fit: 0.86, water: 3, contents: [{ f: m.ion, phase: 'aq', n: 7 }], liquid: { level: 0.72, tint: m.id === 'fe' ? '#8fae8c' : undefined }, name: `$${m.tex}$`, nameY: 4 })),
  draw(ctx, F) {
    table(ctx, F, { cols: [['Reduction', 78], ['$E^\\circ$, V', 108]], y: 5, step: 7.2, x0: 60, x1: 118, u: 2.4, rows: MIDDLES.flatMap(m => [[`$${m.ends[0]} \\to ${m.tex}$`, m.up.toFixed(2)], [`$${m.tex} \\to ${m.ends[1]}$`, m.down.toFixed(2).replace('-', '−')]]) });
    line(ctx, F, 'Nothing else is in the beakers', 88, 58, { u: 2.1, color: INKS.dust });
  }
});

/* ------------------------------------------------------------------ n E° against oxidation state */

const HEIGHTS = { two: [-1.18, -2.36, 1.18, 2.36], four: [0.05, 0.10, 1.23, 2.46], seven: [1.70, 1.75, 5.10, 5.20] };
const labels = v => v.map(x => `${x < 0 ? '−' : ''}${Math.abs(x).toFixed(2)}`);
export const ldstatesFixture = (id, at, mode, title = 'State graph') => instrumentFixture('ldstates', id, at, { title, mode, cells: mode === 'set' ? { two: ['Height at +2', labels(HEIGHTS.two)], four: ['Height at +4', labels(HEIGHTS.four)], seven: ['Height at +7', labels(HEIGHTS.seven)] } : {} });
export const heightsNow = f => Object.fromEntries(Object.entries(HEIGHTS).map(([k, v]) => [k, v[dialAt(f, k) - 1]]));
defineInstrument(registerFixture, 'ldstates', {
  rows: f => (f.props.mode === 'set' ? [['two', '+2'], ['four', '+4'], ['seven', '+7']].map(([dial, label], i) => ({ dial, label, lead: 8, labels: labels(HEIGHTS[dial]), x0: 2, x1: 57, y: 27 + i * 9.4, h: 7 })) : []),
  glass: f => (f.props.mode === 'read' ? [{ key: 'b', shape: 'beaker', ...GLASS, fit: 0.72, water: 4, contents: [{ f: 'H2O2', phase: 'aq', n: 7 }], liquid: { level: 0.74 }, name: '$\\ce{H2O2}$ in acid', nameW: 34 }] : []),
  draw(ctx, F, f) {
    const y = '$nE^\\circ$ from the element, V';
    if (f.props.mode === 'set') {
      line(ctx, F, '$\\ce{Mn^2+ + 2 e- -> Mn}$', 24, 4.4, { u: 2.1 }); line(ctx, F, volts(MANGANESE.metal), 52, 4.4, { u: 2.2, color: INKS.amber });
      line(ctx, F, '$\\ce{MnO2 -> Mn^2+}$', 24, 11.4, { u: 2.1 }); line(ctx, F, volts(MANGANESE.low), 52, 11.4, { u: 2.2, color: INKS.amber });
      line(ctx, F, '$\\ce{MnO4- -> MnO2}$', 24, 18.4, { u: 2.1 }); line(ctx, F, '1.70 V', 52, 18.4, { u: 2.2, color: INKS.amber });
      const h = heightsNow(f); const pts = [[0, 0], [2, h.two], [4, h.four], [7, h.seven]];
      paintGraph(ctx, F, { x: 69, y: 8, w: 48, h: 44, xr: [-0.4, 7.4], yr: [-3, 6], xTicks: [0, 2, 4, 7].map(v => [v, v ? `+${v}` : '0']), yTicks: [-2, 0, 2, 4, 6].map(v => [v, String(v).replace('-', '−')]), xLabel: 'Oxidation state of Mn', yLabel: y, yLabelY: 4.6, curves: [{ pts, color: INKS.blue }], points: pts.map(([a, b2], i) => ({ x: a, y: b2, r: 1.1, color: i ? INKS.amber : INKS.text })) });
      return;
    }
    const names = { '-2': ['$\\ce{H2O}$', 2, 0.4, 'left'], '-1': ['$\\ce{H2O2}$', 0.6, 3.4, 'left'], 0: ['$\\ce{O2}$', -3.2, 1.2, 'right'] };
    paintGraph(ctx, F, { x: 52, y: 9, w: 64, h: 42, xr: [-2.2, 0.2], yr: [-3, 0.5], xTicks: [[-2, '−2'], [-1, '−1'], [0, '0']], yTicks: [-3, -2, -1, 0].map(v => [v, String(v).replace('-', '−')]), xLabel: 'Oxidation state of O', yLabel: y, yLabelY: 5.4, curves: [{ pts: FROST_O, color: INKS.blue }], points: FROST_O.map(([a, b2]) => ({ x: a, y: b2, r: 1.2, color: INKS.amber, label: `${names[a][0]} ${b2 ? volts(b2).replace(' V', '') : '0'}`, dx: names[a][1], dy: names[a][2], align: names[a][3] })) });
  }
});
export { OXYGEN };

/* ------------------------------------------------------------------ oxygen and pH */

export const ldwaterFixture = (id, at, title = 'Oxygen electrode') => instrumentFixture('ldwater', id, at, { title });
defineInstrument(registerFixture, 'ldwater', {
  glass: () => [{ key: 'b', shape: 'beaker', ...GLASS, fit: 0.72, water: 10, contents: [{ f: 'O2', phase: 'aq', n: 4 }], liquid: { level: 0.74 }, name: `Sea water, pH ${SEA_PH.toFixed(1)}`, nameW: 38 }],
  rig: rigWith(() => ({ strips: [{ x: GLASS.x + 8, y: base(GLASS), h: 34, metal: 'pt', w: 2 }], probe: { x: GLASS.x + 20, y: base(GLASS) - 3, h: 27 } })),
  draw(ctx, F, f, b) {
    if (!b.bodies) { flatStrip(ctx, F, { x: GLASS.x + 8, y0: 8, y1: 44, metal: 'pt', w: 2.2 }); flatProbe(ctx, F, { x: GLASS.x + 20, y0: 9, y1: 38 }); }
    column(ctx, F, 78, 78, [
      ['$\\ce{O2(g) + 4 H3O+ + 4 e- -> 6 H2O}$', 14, INKS.text, 2.6], [`$E^\\circ = ${COUPLES.o2.E0.toFixed(2)}$ V`, 23, INKS.amber, 3], ['at $[\\ce{H3O+}] = 1$ M', 31, INKS.text, 2.4], ['$\\ce{O2}$ at 1 atm, $25\\,^\\circ\\text{C}$', 43, INKS.text, 2.4], ['Platinum carries the electrons', 53, INKS.dust, 2.2]
    ]);
  }
});

/* ------------------------------------------------------------------ the iron map */

const BORDERS = [['A', '$\\ce{Fe^3+ + e- -> Fe^2+}$'], ['B', '$\\ce{Fe2O3 + 6 H3O+ -> 2 Fe^3+ + 9 H2O}$'], ['C', '$\\ce{Fe2O3 + 6 H3O+ + 2 e- -> 2 Fe^2+ + 9 H2O}$']];
export const ldmapFixture = (id, at, title = 'Map of iron') => instrumentFixture('ldmap', id, at, { title, cells: { line: ['Border', BORDERS.map(q => q[0])] } });
defineInstrument(registerFixture, 'ldmap', {
  rows: () => [{ dial: 'line', label: 'Border', lead: 15, labels: BORDERS.map(q => q[0]), x0: 78, x1: 128, y: 3, h: 6.6 }],
  draw(ctx, F, f) {
    const k = dialAt(f, 'line') - 1; const on = i => ({ color: i === k ? INKS.amber : INKS.blue, lw: i === k ? 0.7 : 0.4 });
    const { toX, toY } = paintGraph(ctx, F, {
      x: 11, y: 6, w: 62, h: 46, xr: [0, 7], yr: [-0.9, 1.3], xTicks: [0, 1, 2, 3, 4, 5, 6, 7], yTicks: [[-0.8, '−0.8'], [-0.4, '−0.4'], 0, 0.4, 0.8, 1.2], xLabel: 'pH', yLabel: 'Voltage, V', yLabelY: 3,
      curves: [{ pts: [[0, mapTop], [MAP.corner, mapTop]], ...on(0) }, { pts: [[MAP.corner, mapTop], [MAP.corner, 1.3]], ...on(1) }, { pts: sample(mapOxide, MAP.corner, 7, 2), ...on(2) }, { pts: [[0, mapMetal], [7, mapMetal]], color: INKS.steel, lw: 0.3 }]
    });
    const put = (t, x, y, o) => line(ctx, F, t, toX(x), toY(y), o);
    put('$\\ce{Fe^3+}$', 0.8, 1.06); put('$\\ce{Fe2O3}$, rust', 4.8, 0.86); put('$\\ce{Fe^2+}$', 2.2, 0.0); put('$\\ce{Fe}$, metal', 3.5, -0.76);
    for (const [i, x, y] of [[0, 0.8, 0.66], [1, 2.1, 1.12], [2, 4.6, 0.42]]) put(BORDERS[i][0], x, y, { color: i === k ? INKS.amber : INKS.blue, u: 2.8 });
    line(ctx, F, `Border ${BORDERS[k][0]}`, 103, 18, { color: INKS.amber, u: 2.9 }); line(ctx, F, BORDERS[k][1], 103, 27, { u: 2.2, w: 54 });
    line(ctx, F, 'Each region names the form', 103, 42, { u: 2.1, color: INKS.dust, w: 52 }); line(ctx, F, 'that is stable there', 103, 47.6, { u: 2.1, color: INKS.dust, w: 52 });
  }
});

/* ------------------------------------------------------------------ the pile */

export const ldpileFixture = (id, at, title = 'Iron pile on a wire') => instrumentFixture('ldpile', id, at, { title });
defineInstrument(registerFixture, 'ldpile', {
  glass: () => [{ key: 'b', shape: 'jar', ...GLASS, fit: 0.72, water: 6, contents: [{ f: 'Fe 2+', phase: 'aq', n: 1 }, { f: 'Na+', phase: 'aq', n: 4 }, { f: 'Cl-', phase: 'aq', n: 4 }], liquid: { level: 0.74 }, name: 'Test tank', nameW: 38 }],
  rig: rigWith(() => ({ strips: [{ x: GLASS.x + 13, y: base(GLASS), h: 36, metal: 'fe', w: 4 }] })),
  draw(ctx, F, f, b) {
    if (!b.bodies) flatStrip(ctx, F, { x: GLASS.x + 13, y0: 8, y1: 45, metal: 'fe', w: 4 });
    column(ctx, F, 78, 78, [['$\\ce{Fe^2+ + 2 e- -> Fe}$', 14, INKS.text, 2.8], [`$E^\\circ = ${METALS.fe.E0.toFixed(2)}$ V`, 23, INKS.amber, 3], [`Most $\\ce{Fe^2+}$ allowed: $${sciTex(PILE.c, 2)}$ M`, 38, INKS.amber, 2.6], ['$25\\,^\\circ\\text{C}$, against hydrogen', 50, INKS.text, 2.3]]);
  }
});

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'cell:ldladder': T('Ladder', 'One element\'s states, with the potential of each step between them.'),
  'cell:ldthree': T('Three ions, alone in water', 'The table gives the step into each ion and out of it.'),
  'cell:ldstates': T('State graph', f => (f.props?.mode === 'set' ? 'Tap a height for each state to place its point.' : 'Three states of oxygen, each drawn at its own height.')),
  'cell:ldwater': T('Oxygen electrode', 'Platinum in sea water with oxygen dissolved in it.'),
  'cell:ldmap': T('Map of iron', 'Tap a letter to light that border and its reaction.'),
  'cell:ldpile': T('Iron pile on a wire', 'Iron in sea water, held at the voltage of the wire.')
});
