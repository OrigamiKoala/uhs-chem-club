/**
 * kits/matter-closed.js — the instruments of Mirrowen's q10-closed (Closed Containers), on the matter kit.
 *
 *   CLOSED FLASK (`closedflask`)  water sealed in ten litres: pick how much goes in at one temperature, or warm one amount and plot its pressure
 *   VAPOR PISTON (`vpiston`)      water vapor under a piston at one temperature: push it down and read the pressure
 *   BOILING CHAMBER (`boilpot`)   ethanol boiling with the outside pressure picked
 *   PRESS CELL (`presscell`)      a sample at the temperature and pressure picked, beside its phase diagram
 *   GRAPH (`lineplot`)            the straight-line tool it shares with Teeter (`line-tool.js`)
 *
 * Every figure is `engine/matterdata-closed.js`'s. At 3D On the glass and the molecules are the 3D reaction kit's; graphs stay flat.
 */

import { registerFixture } from './matter-registry.js';
import { say, frameOf } from './matter-draw.js';
import { vesselDress } from './vessel-dress.js';
import { drivenDress } from './vessel-drive.js';
import { LINE_HANDLER } from './line-tool.js';
import { INKS, zonesOf, paintCells, cellDial, dialAt, paintGraph, paintWindow, paintCrowd, sample } from './graph-draw.js';
import { FLASK, HEATED, closedWater, PISTON, pistonAt, OUTSIDE, ETHANOL, CO2, co2Melt, co2Phase, SULFUR, sulfurPhase, sulfurVapor, rhombicFrom, solidFrom } from '../../engine/matterdata-closed.js';

export { lineplotFixture } from './line-tool.js';
registerFixture('lineplot', LINE_HANDLER);

const WET = '#7fa3bf';
const seenOf = f => f.props.seen || [];
const mark = (f, id) => { const v = dialAt(f, id); if (!seenOf(f).includes(v)) f.props.seen = [...seenOf(f), v]; };

/* ------------------------------------------------------------------ closedflask */

/** `mode` 'mass': one temperature, five amounts. 'heat': one amount, seven temperatures and the graph they make. */
export function closedFlaskFixture(id, at, { title = 'Sealed flask', mode = 'mass', w = 120, h = 64 } = {}) {
  const labels = mode === 'mass' ? FLASK.masses.map(m => m.toFixed(1)) : HEATED.temps.map(String);
  return { id, kind: 'closedflask', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: { pick: cellDial(mode === 'mass' ? 'Water, g' : 'Temperature, °C', labels) }, props: { title, mode, labels, seen: [1], hidden: ['pick'], hideLabel: true } };
}
const flaskRows = f => [{ dial: 'pick', label: f.props.mode === 'mass' ? 'Water, g' : '$^\\circ\\text{C}$', lead: f.props.mode === 'mass' ? 17 : 8, labels: f.props.labels, x0: f.props.mode === 'mass' ? 42 : 52, x1: 117, y: 2, h: 6.6, gap: 1 }];
export function flaskNow(f) {
  const i = dialAt(f, 'pick') - 1;
  return f.props.mode === 'mass' ? { g: FLASK.masses[i], t: FLASK.t, ...closedWater(FLASK.masses[i], FLASK.V, FLASK.t) } : { g: HEATED.g, t: HEATED.temps[i], ...closedWater(HEATED.g, HEATED.V, HEATED.temps[i]) };
}
const FL = { x: 9, y: 15, w: 34, h: 38 };
/** One molecule of vapor in the flask for each kilopascal, so equal pressures are equal crowds. */
const vaporN = r => Math.round(r.P);
const pool = r => (r.liquid < 0.005 ? 0 : 0.05 + 0.25 * Math.min(1, r.liquid / 19));
const grams = v => (v < 0.005 ? '0' : v < 9.95 ? v.toFixed(2) : v.toFixed(1));

function paintFlask(ctx, f, state, b) {
  const F = frameOf(b); const r = flaskNow(f); const heat = f.props.mode === 'heat'; const W = f.size.w;
  paintCells(ctx, F, f, flaskRows(f));
  const lvl = pool(r);
  if (!b.bodies) {
    paintWindow(ctx, F, FL, lvl ? { color: WET, alpha: 0.55, level: lvl } : null);
    paintCrowd(ctx, F, FL, Array.from({ length: vaporN(r) }, () => ({ color: '#b9d0e2', r: 1.05, v: 6 + r.t / 20, y1: 1 - lvl })), b.clock);
  }
  say(ctx, '10.0 L, sealed', F.x(26), F.y(58.6), F.size(2.1, 5.2), { align: 'center', color: INKS.text, weight: 700 });
  if (heat) {
    const pts = seenOf(f).map(i => HEATED.temps[i - 1]).sort((a, z) => a - z);
    paintGraph(ctx, F, {
      x: 60, y: 17, w: W - 64, h: 32, xr: [35, 85], yr: [0, 20], xTicks: [40, 50, 60, 70, 80], yTicks: [0, 5, 10, 15, 20], xLabel: 'Temperature, $^\\circ\\text{C}$', yLabel: 'Pressure, kPa', yLabelY: 14,
      curves: [{ pts: pts.map(t => [t, closedWater(HEATED.g, HEATED.V, t).P]), color: INKS.blue }],
      points: pts.map(t => ({ x: t, y: closedWater(HEATED.g, HEATED.V, t).P, color: t === r.t ? INKS.amber : INKS.text, r: t === r.t ? 1.3 : 0.9 }))
    });
    say(ctx, `Liquid: ${grams(r.liquid)} g`, F.x(88), F.y(60), F.size(2.5, 6), { align: 'center', color: INKS.amber, weight: 700 });
    return;
  }
  const row = (name, v, y, color) => { say(ctx, name, F.x(56), F.y(y), F.size(2.4, 5.8), { color: INKS.dust, weight: 700 }); say(ctx, v, F.x(W - 6), F.y(y), F.size(2.9, 6.6), { align: 'right', color, weight: 700, maxW: F.len(34) }); };
  row('Temperature', `$${FLASK.t}\\,^\\circ\\text{C}$`, 20, INKS.text);
  row('Vapor pressure', `${r.P.toFixed(1)} kPa`, 31, INKS.amber);
  row('Liquid in the flask', r.wet ? 'yes' : 'none', 42, INKS.text);
}
registerFixture('closedflask', {
  paint: paintFlask, live: () => true, tapZones: f => zonesOf(flaskRows(f)), settle: state => { for (const f of Object.values(state.fixtures || {})) if (f.kind === 'closedflask' || f.kind === 'presscell') mark(f, 'pick'); },
  dress3d: vesselDress(f => { const r = flaskNow(f); const lvl = pool(r); return [{ key: 'flask', shape: 'round', real: true, x: FL.x + FL.w / 2, y: FL.y + FL.h / 2 + 4, w: 32, d: 32, h: 34, sealed: true, sig: 'flask', tempC: r.t, contents: [{ f: 'H2O', phase: 'g', n: vaporN(r) }, ...(lvl ? [{ f: 'H2O', phase: 'l', n: lvl > 0.1 ? 8 : 3 }] : [])], liquid: lvl ? { level: lvl } : null, solvent: false }]; })
});

/* ------------------------------------------------------------------ vpiston */

export function vpistonFixture(id, at, { title = 'Vapor under a piston', w = 120, h = 64 } = {}) {
  return { id, kind: 'vpiston', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: { V: cellDial('Volume, L', PISTON.vols) }, props: { title, seen: [1], hidden: ['V'], hideLabel: true } };
}
const pistonRows = () => [{ dial: 'V', label: '$V$, L', lead: 11, labels: PISTON.vols.map(String), x0: 48, x1: 117, y: 2, h: 6.6 }];
export const pistonNow = f => { const V = PISTON.vols[dialAt(f, 'V') - 1]; return { V, ...pistonAt(V) }; };
const CYL = { x: 11, y: 20, w: 26, h: 35 };
function paintPiston(ctx, f, state, b) {
  const F = frameOf(b); const r = pistonNow(f); const W = f.size.w; const room = r.V / 10; const gone = r.liquid / (r.vapor + r.liquid); const wet = r.liquid > 0.005 ? 0.03 + gone * 0.05 : 0;
  paintCells(ctx, F, f, pistonRows());
  if (!b.bodies) {
    paintWindow(ctx, F, CYL);
    const y0 = CYL.y + CYL.h * (1 - room * 0.92);
    ctx.fillStyle = '#767c84'; ctx.fillRect(F.x(CYL.x), F.y(y0 - 2.2), F.len(CYL.w), F.len(2.2)); ctx.fillRect(F.x(CYL.x + CYL.w / 2 - 1.2), F.y(CYL.y - 1), F.len(2.4), F.len(y0 - CYL.y));
    if (wet) { ctx.fillStyle = WET; ctx.fillRect(F.x(CYL.x), F.y(CYL.y + CYL.h * (1 - wet)), F.len(CYL.w), F.len(CYL.h * wet)); }
  }
  const N = 20; const n = Math.round(N * (1 - gone));
  if (!b.bodies) {
    paintCrowd(ctx, F, CYL, Array.from({ length: n }, () => ({ color: '#b9d0e2', r: 1.05, v: 8, y0: 1 - room * 0.92 + 0.02, y1: 1 - wet })), b.clock);
    for (let i = 0; i < N - n; i++) { ctx.fillStyle = '#b9d0e3'; ctx.beginPath(); ctx.arc(F.x(CYL.x + 2 + ((i * 7) % 12) * 2), F.y(CYL.y + CYL.h - 1.3 - (i >= 12 ? 1.8 : 0)), Math.max(1.8, F.len(1.05)), 0, Math.PI * 2); ctx.fill(); }
  }
  say(ctx, `$60\\,^\\circ\\text{C}$ throughout`, F.x(24), F.y(59.6), F.size(2.1, 5.2), { align: 'center', color: INKS.text, weight: 700 });
  const seen = PISTON.vols.filter((_, i) => seenOf(f).includes(i + 1));
  paintGraph(ctx, F, {
    x: 60, y: 17, w: W - 64, h: 33, xr: [0, 11], yr: [0, 25], xTicks: [0, 2, 4, 6, 8, 10], yTicks: [0, 5, 10, 15, 20], xLabel: 'Volume, L', yLabel: 'Pressure, kPa', yLabelY: 14,
    points: seen.map(V => ({ x: V, y: pistonAt(V).P, color: V === r.V ? INKS.amber : INKS.text, r: V === r.V ? 1.3 : 0.9 }))
  });
  say(ctx, `$P = ${r.P.toFixed(1)}$ kPa`, F.x(W - 4), F.y(13.6), F.size(2.7, 6.2), { align: 'right', color: INKS.amber, weight: 700 });
}
registerFixture('vpiston', {
  paint: paintPiston, live: () => true, tapZones: () => zonesOf(pistonRows()), settle: state => { for (const f of Object.values(state.fixtures || {})) if (f.kind === 'vpiston') mark(f, 'V'); },
  dress3d: drivenDress({ windows: f => { const r = pistonNow(f); return [{ key: 'cyl', ...CYL, view: 'side', shape: 'jar', depth: 26, real: true, piston: (r.V / 10) * 0.92, species: () => 'H2O', spin: d => (d.color === '#b9d0e3' ? 0.1 : 0.7), liquid: r.liquid > 0.005 ? { level: 0.05 } : null }]; } })
});

/* ------------------------------------------------------------------ boilpot */

export function boilpotFixture(id, at, { title = 'Boiling chamber', w = 120, h = 64 } = {}) {
  return { id, kind: 'boilpot', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: { P: cellDial('Outside pressure', OUTSIDE.map(p => `${p} kPa`)) }, props: { title, hidden: ['P'], hideLabel: true } };
}
const potRows = f => [{ dial: 'P', label: 'Outside', lead: 15, labels: OUTSIDE.map(p => `${p.toFixed(1)} kPa`), x0: 46, x1: f.size.w - 3, y: 2, h: 6.6 }];
const POT = { x: 6, y: 13, w: 40, h: 40 };
function paintPot(ctx, f, state, b) {
  const F = frameOf(b); const low = dialAt(f, 'P') === 2; const W = f.size.w;
  paintCells(ctx, F, f, potRows(f));
  if (!b.bodies) {
    paintWindow(ctx, F, POT, { color: '#a9b8a4', alpha: 0.4, level: 0.5 });
    paintCrowd(ctx, F, POT, [...Array(10).fill(0).map(() => ({ color: '#cfa36a', r: 1.4, v: 3, y0: 0.52 })), ...Array(low ? 5 : 7).fill(0).map(() => ({ color: '#cfa36a', r: 1.4, v: 9, y1: 0.5 }))], b.clock);
  }
  say(ctx, 'Ethanol, boiling', F.x(26), F.y(58.6), F.size(2.1, 5.2), { align: 'center', color: INKS.text, weight: 700 });
  const row = (name, v, y, color) => { say(ctx, name, F.x(54), F.y(y), F.size(2.3, 5.6), { color: INKS.dust, weight: 700, maxW: F.len(28) }); say(ctx, v, F.x(W - 5), F.y(y), F.size(2.7, 6.2), { align: 'right', color, weight: 700, maxW: F.len(36) }); };
  row('Outside pressure', `${OUTSIDE[low ? 1 : 0].toFixed(1)} kPa`, 21, INKS.text);
  row('Boils at', low ? '?' : `${ETHANOL.Tb.toFixed(1)} K`, 33, INKS.amber);
  row('$\\Delta H_{\\text{vap}}$', '$41.9\\,\\frac{\\text{kJ}}{\\text{mol}}$', 45, INKS.text);
}
registerFixture('boilpot', {
  paint: paintPot, live: () => true, tapZones: f => zonesOf(potRows(f)),
  dress3d: vesselDress(f => [{ key: 'pot', shape: 'beaker', real: true, x: POT.x + POT.w / 2, y: POT.y + POT.h / 2 + 1, w: 26, d: 26, h: 21, sig: 'pot', tempC: 78, contents: [{ f: 'C2H5OH', phase: 'l', n: 9 }, { f: 'C2H5OH', phase: 'g', n: dialAt(f, 'P') === 2 ? 3 : 4, escape: true }], liquid: { level: 0.5 }, solvent: false }])
});

/* ------------------------------------------------------------------ presscell */

const SYSTEMS = {
  co2: { P: CO2.presses, T: null, name: '$\\ce{CO2}$ at 220 K', unit: 'bar' },
  sulfur: { P: SULFUR.presses, T: SULFUR.temps, name: 'Sulfur', unit: 'atm' }
};
const pText = P => (P < 0.01 ? '$10^{-7}$' : String(P));
export function pressCellFixture(id, at, { title = 'Press cell', sys = 'co2', w = 120, h = 64 } = {}) {
  const s = SYSTEMS[sys];
  return { id, kind: 'presscell', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: { pick: cellDial(`Pressure, ${s.unit}`, s.P.map(P => (P < 0.01 ? '0.0000001' : String(P)))), ...(s.T ? { T: cellDial('Temperature, °C', s.T, 3) } : {}) }, props: { title, sys, seen: [1], hidden: ['pick', 'T'], hideLabel: true } };
}
const cellRows = f => { const s = SYSTEMS[f.props.sys]; return [{ dial: 'pick', label: `$P$, ${s.unit}`, lead: 14, labels: s.P.map(pText), x0: 48, x1: 117, y: 2, h: 6.4, gap: 0.8 }, ...(s.T ? [{ dial: 'T', label: '$T$, $^\\circ\\text{C}$', lead: 14, labels: s.T.map(String), x0: 48, x1: 117, y: 9.4, h: 6.4, gap: 0.8 }] : [])]; };
export function cellNow(f) {
  const s = SYSTEMS[f.props.sys]; const P = s.P[dialAt(f, 'pick') - 1];
  if (f.props.sys === 'co2') return { P, T: CO2.T, phase: co2Phase(P) };
  const T = s.T[dialAt(f, 'T', 3) - 1]; return { P, T, phase: sulfurPhase(T, P) };
}
const KIND = { solid: 's', rhombic: 's', monoclinic: 's', liquid: 'l', vapor: 'g' };
const CELLW = { x: 6, y: 13, w: 36, h: 36 };
function paintCell(ctx, f, state, b) {
  const F = frameOf(b); const r = cellNow(f); const W = f.size.w; const co2 = f.props.sys === 'co2'; const ph = KIND[r.phase]; const ink = co2 ? '#c9c4b8' : '#d8b13a';
  paintCells(ctx, F, f, cellRows(f));
  if (!b.bodies) {
    paintWindow(ctx, F, CELLW, ph === 'l' ? { color: co2 ? '#8fa3b3' : '#8a5a20', alpha: 0.45, level: 0.62 } : null);
    if (ph === 's') {
      const lean = r.phase === 'monoclinic' ? 0.34 : 0; const step = r.phase === 'rhombic' ? 4 : 4.4;
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(F.x(CELLW.x + 6 + i * step + j * lean * step), F.y(CELLW.y + CELLW.h - 3 - j * step), Math.max(2, F.len(1.75)), 0, Math.PI * 2); ctx.fill(); }
    } else paintCrowd(ctx, F, CELLW, Array.from({ length: ph === 'l' ? 24 : 5 }, () => ({ color: ink, r: 1.75, v: ph === 'l' ? 3 : 11, y0: ph === 'l' ? 0.38 : 0 })), b.clock);
  }
  say(ctx, `${r.phase[0].toUpperCase()}${r.phase.slice(1)}${r.phase === 'rhombic' || r.phase === 'monoclinic' ? ' solid' : ''}`, F.x(24), F.y(55), F.size(2.7, 6.4), { align: 'center', color: INKS.amber, weight: 700 });
  const box = co2 ? { x: 62, y: 16, w: W - 66, h: 34 } : { x: 62, y: 21, w: W - 66, h: 31 };
  if (co2) {
    paintGraph(ctx, F, {
      ...box, xr: [215, 226], yr: [0, 450], xTicks: [216, 218, 220, 222, 224, 226], yTicks: [0, 100, 200, 300, 400], xLabel: 'Temperature, K', yLabel: 'Pressure, bar', yLabelY: 12.8,
      curves: [{ pts: sample(co2Melt, CO2.Tt, 225.2, 40), color: INKS.blue }],
      vlines: [{ x: 220, color: 'rgba(255,255,255,0.35)' }], points: [{ x: 220, y: r.P, color: INKS.amber, r: 1.4 }]
    });
    say(ctx, 'solid', F.x(68), F.y(26), F.size(2.2, 5.4), { color: INKS.text, weight: 700 }); say(ctx, 'liquid', F.x(100), F.y(43), F.size(2.2, 5.4), { color: INKS.text, weight: 700 });
    return;
  }
  // Sulfur's vapor lines lie millions of times lower than its solid lines, so the pressure axis is a logarithm.
  const L = Math.log10; const lo = L(2e-8); const log = fn => t => L(Math.max(2e-8, fn(t)));
  const { toX, toY } = paintGraph(ctx, F, {
    ...box, xr: [70, 165], yr: [lo, 4], xTicks: [80, 105, 130, 155], yTicks: [[-6, '$10^{-6}$'], [-3, '$10^{-3}$'], [0, '1'], [3, '$10^{3}$']], xLabel: 'Temperature, $^\\circ\\text{C}$', yLabel: 'Pressure, atm (log scale)', yLabelY: 18.4,
    curves: [
      { pts: sample(t => L(5.1e-6) - (95.4 - t) * 0.0475, 70, 95.4, 10), color: INKS.blue }, { pts: sample(log(sulfurVapor), 95.4, 165, 40), color: INKS.blue },
      { pts: sample(log(rhombicFrom), 95.41, 165, 200), color: INKS.blue }, { pts: sample(log(solidFrom), 115.21, 153, 160), color: INKS.blue }
    ],
    points: [{ x: r.T, y: L(r.P), color: INKS.amber, r: 1.4 }]
  });
  const tag = (t, x, y) => say(ctx, t, F.x(toX(x)), F.y(toY(y)), F.size(1.9, 4.9), { align: 'center', color: INKS.text, weight: 700 });
  tag('rhombic', 84, 1.4); tag('liquid', 142, -0.6); tag('vapor', 142, -5.4);
  tag('mono-', 109, 0.6); tag('clinic', 109, -0.5);
}
registerFixture('presscell', {
  paint: paintCell, live: () => true, tapZones: f => zonesOf(cellRows(f)),
  dress3d: vesselDress(f => { const r = cellNow(f); const ph = KIND[r.phase]; const co2 = f.props.sys === 'co2'; return [{ key: 'cell', shape: 'jar', real: true, x: CELLW.x + CELLW.w / 2, y: CELLW.y + CELLW.h / 2 + 1, w: 25, d: 25, h: 20, sealed: true, sig: `${f.props.sys}-${ph}`, tempC: co2 ? -53 : 130, contents: [{ f: co2 ? 'CO2' : 'S8', phase: ph, n: ph === 'g' ? (co2 ? 6 : 3) : co2 ? 18 : 8 }], liquid: ph === 'l' ? { level: 0.6, tint: co2 ? '#9fb4c2' : '#c98a28' } : null, solvent: false }]; })
});
