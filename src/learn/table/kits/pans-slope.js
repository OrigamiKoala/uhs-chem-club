/**
 * kits/pans-slope.js — the instruments of Teeter's q9-slope (ΔG at Any Moment), on the pans kit.
 *
 *   GAUGED VESSEL (`gvessel`)  a mixture of N2O4 and NO2 at 298 K, its pressures, and a gauge of ΔG; 'ask' leaves the gauge for the player
 *   FOUR BULBS (`bulbs`)       the same gas sealed at four temperatures, settled; K of the first three is on the log
 *   KILN TUBE (`kiln`)         calcium carbonate in a closed tube, with its ΔH° and ΔS°
 *   GRAPH (`lineplot`)         the straight-line tool it shares with Mirrowen (`line-tool.js`)
 *
 * Every figure is `engine/eqdata-slope.js`'s. At 3D On the glass and the molecules are the 3D reaction kit's; graphs stay flat.
 */

import { registerFixture } from './pans-registry.js';
import { say, frameOf } from './matter-draw.js';
import { vesselDress } from './vessel-dress.js';
import { LINE_HANDLER } from './line-tool.js';
import { INKS, zonesOf, paintCells, cellDial, dialAt, paintWindow, paintCrowd, paintKey } from './graph-draw.js';
import { MIXES, ASK_MIX, DG0, dGat, BULB_T, bulb, LIME } from '../../engine/eqdata-slope.js';
import { addTourText } from '../tour.js';

export { lineplotFixture } from './line-tool.js';
registerFixture('lineplot', LINE_HANDLER);

const N2O4 = '#c9a877'; const NO2 = '#b0452a';
const WIN = { x: 5, y: 15, w: 36, h: 34 };
const signed = v => `${v < 0 ? '−' : '+'}${Math.abs(v).toFixed(1)}`;
const gasDress = (key, tempC, counts) => ({ key, shape: 'round', real: true, x: WIN.x + WIN.w / 2, y: WIN.y + WIN.h / 2 + 5, w: 32, d: 32, h: 33, sealed: true, sig: key, tempC, contents: counts.filter(([, n]) => n > 0).map(([f, n]) => ({ f, phase: 'g', n })), solvent: false });
const crowdOf = (a, b) => [...Array(a).fill({ color: N2O4, r: 1.6, v: 7 }), ...Array(b).fill({ color: NO2, r: 1.2, v: 9 })];
const gasKey = (ctx, F, b) => paintKey(ctx, F, [{ color: N2O4, f: 'N2O4', label: '$\\ce{N2O4}$' }, { color: NO2, f: 'NO2', label: '$\\ce{NO2}$' }], 8, 53.6, 34, b);

/* ------------------------------------------------------------------ gvessel */

/** `start`: the vessel as it is filled, before anything has reacted, with no gauge (a prediction stage's look at what it asks about). */
export function gvesselFixture(id, at, { title = 'Free energy gauge', ask = false, start = false, w = 120, h = 64 } = {}) {
  return { id, kind: 'gvessel', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: ask || start ? {} : { mix: cellDial('Mixture', MIXES.map((_, i) => `Mix ${i + 1}`)) }, props: { title, ask, start, hidden: ask || start ? [] : ['mix'], hideLabel: true } };
}
const mixRows = f => (f.props.ask || f.props.start ? [] : [{ dial: 'mix', labels: MIXES.map((_, i) => `Mix ${i + 1}`), x0: 46, x1: 117, y: 2, h: 6.6, gap: 1 }]);
const START_MIX = Object.freeze({ a: 1, b: 0, Q: 0 });
export const mixNow = f => (f.props.start ? START_MIX : f.props.ask ? ASK_MIX : MIXES[dialAt(f, 'mix') - 1]);
/** Twelve molecules to an atmosphere, so both crowds are to one scale. */
const mixCounts = m => [Math.round(m.a * 12), Math.max(m.b > 0.02 ? 1 : 0, Math.round(m.b * 12))];
const qText = Q => (Q < 0.1 ? Q.toPrecision(2) : Q.toPrecision(2));

function paintG(ctx, f, state, b) {
  const F = frameOf(b); const m = mixNow(f); const W = f.size.w; const g = dGat(m.Q); const ask = f.props.ask;
  paintCells(ctx, F, f, mixRows(f));
  if (!b.bodies) { paintWindow(ctx, F, WIN); paintCrowd(ctx, F, WIN, crowdOf(...mixCounts(m)), b.clock); }
  gasKey(ctx, F, b);
  say(ctx, '$298$ K', F.x(23), F.y(59.4), F.size(2.2, 5.4), { align: 'center', color: INKS.text, weight: 700 });
  if (f.props.start) {
    const line = (t, y, color, u) => say(ctx, t, F.x(82), F.y(y), F.size(u, 6), { align: 'center', color, weight: 700, maxW: F.len(70) });
    line('$\\ce{N2O4(g) <=> 2 NO2(g)}$', 17, INKS.text, 3);
    line('Start: 1.00 atm of $\\ce{N2O4}$ only', 33, INKS.amber, 2.8);
    line('It runs until nothing more changes', 47, INKS.dust, 2.5);
    return;
  }
  const y0 = ask ? 10 : 16;
  const col = (name, v, x, color = INKS.text) => { say(ctx, name, F.x(x), F.y(y0), F.size(2.2, 5.4), { align: 'center', color: INKS.dust, weight: 700 }); say(ctx, v, F.x(x), F.y(y0 + 6), F.size(2.9, 6.6), { align: 'center', color, weight: 700 }); };
  col('$P_{\\ce{N2O4}}$, atm', m.a.toFixed(2), 58); col('$P_{\\ce{NO2}}$, atm', m.b < 0.05 ? m.b.toFixed(3) : m.b.toFixed(2), 82);
  if (!ask) col('$Q$', qText(m.Q), 105, INKS.amber);
  // The gauge: a bar from zero, the way the mixture still has to go.
  const x0 = 52; const x1 = W - 6; const y = ask ? 38 : 40; const at = v => x0 + ((v + 15) / 30) * (x1 - x0);
  ctx.fillStyle = INKS.plot; ctx.fillRect(F.x(x0), F.y(y - 4), F.len(x1 - x0), F.len(8));
  if (!ask && Math.abs(g) > 0.05) { ctx.fillStyle = g < 0 ? INKS.blue : INKS.rust; ctx.fillRect(F.x(Math.min(at(0), at(g))), F.y(y - 3), F.len(Math.abs(at(g) - at(0))), F.len(6)); }
  ctx.strokeStyle = INKS.axis; ctx.beginPath();
  for (const v of [-10, 0, 10]) { ctx.moveTo(F.x(at(v)), F.y(y - 4)); ctx.lineTo(F.x(at(v)), F.y(y + 4)); }
  ctx.stroke();
  for (const v of [-10, 0, 10]) say(ctx, String(v).replace('-', '−'), F.x(at(v)), F.y(y + 6.8), F.size(1.8, 4.8), { align: 'center', color: INKS.text });
  say(ctx, `$\\Delta G = ${ask ? '\\,?' : signed(Math.abs(g) < 0.05 ? 0 : g).replace('+0.0', '0.0').replace('−', '-')}\\,\\frac{\\text{kJ}}{\\text{mol}}$`, F.x((x0 + x1) / 2), F.y(y - 9), F.size(2.7, 6.2), { align: 'center', color: INKS.amber, weight: 700 });
  if (ask) say(ctx, `$\\Delta G^\\circ = +${DG0.toFixed(1)}\\,\\frac{\\text{kJ}}{\\text{mol}}$ for $\\ce{N2O4 <=> 2 NO2}$`, F.x((x0 + x1) / 2), F.y(57), F.size(2.3, 5.6), { align: 'center', color: INKS.text, weight: 700, maxW: F.len(x1 - x0) });
  else say(ctx, '$\\ce{N2O4 <=> 2 NO2}$', F.x((x0 + x1) / 2), F.y(57), F.size(2.4, 5.8), { align: 'center', color: INKS.text, weight: 700 });
}
registerFixture('gvessel', { paint: paintG, live: () => true, tapZones: f => zonesOf(mixRows(f)), dress3d: vesselDress(f => { const [a, n] = mixCounts(mixNow(f)); return [gasDress('mix', 25, [['N2O4', a], ['NO2', n]])]; }) });

/* ------------------------------------------------------------------ bulbs */

export function bulbsFixture(id, at, { title = 'Four sealed bulbs', w = 120, h = 64 } = {}) {
  return { id, kind: 'bulbs', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: { T: cellDial('Temperature', BULB_T.map(T => `${T} K`)) }, props: { title, hidden: ['T'], hideLabel: true } };
}
const bulbRows = () => [{ dial: 'T', labels: BULB_T.map(T => `${T} K`), x0: 46, x1: 117, y: 2, h: 6.6 }];
export const bulbNow = f => bulb(BULB_T[dialAt(f, 'T') - 1]);
const bulbCounts = r => [Math.round(r.n2o4 * 16), Math.max(1, Math.round(r.no2 * 16))];
const HALF = r => r.no2 / 2;
function paintBulbs(ctx, f, state, b) {
  const F = frameOf(b); const r = bulbNow(f); const W = f.size.w;
  paintCells(ctx, F, f, bulbRows());
  // Warmer gas is browner: more of it is NO2.
  if (!b.bodies) { paintWindow(ctx, F, WIN, { color: '#7a3414', alpha: 0.08 + 0.55 * HALF(r) }); paintCrowd(ctx, F, WIN, crowdOf(...bulbCounts(r)), b.clock); }
  gasKey(ctx, F, b);
  say(ctx, `Settled at ${r.T} K`, F.x(23), F.y(59.4), F.size(2.2, 5.4), { align: 'center', color: INKS.text, weight: 700 });
  const cols = [52, 72, 90, 109]; const head = ['$T$, K', '$P_{\\ce{N2O4}}$', '$P_{\\ce{NO2}}$', '$K$'];
  head.forEach((t, i) => say(ctx, t, F.x(cols[i]), F.y(16), F.size(2.2, 5.4), { align: 'center', color: INKS.dust, weight: 700 }));
  BULB_T.forEach((T, i) => {
    const q = bulb(T); const y = 25 + i * 8.4; const on = T === r.T; const c = on ? INKS.amber : INKS.text;
    if (on) { ctx.fillStyle = 'rgba(229,155,36,0.12)'; ctx.fillRect(F.x(46), F.y(y - 3.9), F.len(W - 49), F.len(7.8)); }
    [String(T), q.n2o4.toFixed(3), q.no2.toFixed(3), i < 3 ? q.K.toPrecision(3) : '?'].forEach((t, k) => say(ctx, t, F.x(cols[k]), F.y(y), F.size(2.4, 5.8), { align: 'center', color: c, weight: 700 }));
  });
  say(ctx, 'Pressures in atm', F.x(82), F.y(59.4), F.size(2, 5), { align: 'center', color: INKS.text });
}
registerFixture('bulbs', { paint: paintBulbs, live: () => true, tapZones: () => zonesOf(bulbRows()), dress3d: vesselDress(f => { const r = bulbNow(f); const [a, n] = bulbCounts(r); return [gasDress('bulb', r.T - 273, [['N2O4', a], ['NO2', n]])]; }) });

/* ------------------------------------------------------------------ kiln */

export function kilnFixture(id, at, { title = 'Lime kiln', w = 120, h = 64 } = {}) {
  return { id, kind: 'kiln', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { title, hideLabel: true } };
}
const KWIN = { x: 6, y: 12, w: 36, h: 38 };
function paintKiln(ctx, f, state, b) {
  const F = frameOf(b); const cx = 82;
  if (!b.bodies) {
    paintWindow(ctx, F, KWIN);
    for (let i = 0; i < 24; i++) { ctx.fillStyle = i % 2 ? '#c9c2b2' : '#8f8a7e'; ctx.beginPath(); ctx.arc(F.x(KWIN.x + 5 + (i % 8) * 3.8), F.y(KWIN.y + KWIN.h - 2.4 - Math.floor(i / 8) * 3.8), Math.max(2, F.len(1.8)), 0, Math.PI * 2); ctx.fill(); }
    paintCrowd(ctx, F, KWIN, Array(5).fill({ color: '#b0563a', r: 1.3, v: 11, y1: 0.66 }), b.clock);
  }
  say(ctx, 'Closed tube', F.x(24), F.y(56), F.size(2.2, 5.4), { align: 'center', color: INKS.text, weight: 700 });
  const line = (t, y, color, u = 2.8) => say(ctx, t, F.x(cx), F.y(y), F.size(u, 6.2), { align: 'center', color, weight: 700, maxW: F.len(70) });
  line('$\\ce{CaCO3(s) <=> CaO(s) + CO2(g)}$', 16, INKS.text, 2.6);
  line(`$\\Delta H^\\circ = +${(LIME.dH / 1000).toFixed(1)}\\,\\frac{\\text{kJ}}{\\text{mol}}$`, 31, INKS.amber);
  line(`$\\Delta S^\\circ = +${LIME.dS.toFixed(1)}\\,\\frac{\\text{J}}{\\text{mol}\\cdot\\text{K}}$`, 45, INKS.amber);
}
registerFixture('kiln', { paint: paintKiln, live: () => true, dress3d: vesselDress(() => [{ key: 'tube', shape: 'jar', real: true, x: KWIN.x + KWIN.w / 2, y: KWIN.y + KWIN.h / 2 + 5, w: 25, d: 25, h: 24, sealed: true, fit: 0.5, sig: 'kiln', tempC: 850, contents: [{ f: 'CaCO3', phase: 's', n: 10 }, { f: 'CaO', phase: 's', n: 6 }, { f: 'CO2', phase: 'g', n: 6 }], solvent: false }]) });

const T = (title, text) => ({ title, text, dials: false });
addTourText({
  'pans:gvessel': T('Free energy gauge', f => (f.props?.start ? 'A sealed vessel as it is filled, before any of the gas has reacted.' : f.props?.ask ? 'Two gases and their pressures. The gauge is left for you to work out.' : 'Tap a mixture to read its pressures and $Q$. The bar shows its $\\Delta G$.')),
  'pans:bulbs': T('Four sealed bulbs', 'Tap a temperature to look inside that bulb. The table lists its settled pressures.'),
  'pans:kiln': T('Lime kiln', 'A closed tube of calcium carbonate, with its standard enthalpy and entropy changes.'),
  'pans:lineplot': T('Straight-line graph', f => (f.props?.mode === 'slope' ? 'Tap two points, one in each row. The triangle shows the rise and the run.' : f.props?.mode === 'intercept' ? 'Tap the second view to carry the line back to where $\\frac{1}{T}$ is zero.' : 'Each line is one reaction. Compare how they lean.'))
});
