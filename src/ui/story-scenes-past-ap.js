/**
 * story-scenes-past-ap.js — the story painters of the optional benches past AP in Quicklight, Mirrowen, Teeter, Verdigris and Brinewire.
 * Spread into their worlds' scene lists.
 *
 * A 960-wide plate, a pure function of `t`. Every curve, point and printed number comes from the planners the benches read
 * (`ratedata-*.js`, `matterdata-closed.js`, `eqdata-*.js`, `phdata-*.js`, `celldata-*.js`). `TOS` are the beats' `to` values in `quest-story.js`.
 */

import { paintGraph, paintWindow, paintCrowd, sample } from '../learn/table/kits/graph-draw.js';
import { NOCL, NOCL_ASK, concAfter, FLOOD, TWO_PATHS, kSeen } from '../learn/engine/ratedata-orders.js';
import { bedRatio, HILLS, COLD, HOT, STEPS, chainAt, peakTime } from '../learn/engine/ratedata-paths.js';
import { HEATED, BEND, closedWater, ETHANOL_PTS, ethanolLnP, PISTON, FIRST_DROP, pistonAt, waterP } from '../learn/engine/matterdata-closed.js';
import { NOX, dGat, K0, LNK_PTS, lnK, LIME, T_LIME, dG0 } from '../learn/engine/eqdata-slope.js';
import { P_START, settleFixed, settlePiston, NHS, overSolid, V_GONE } from '../learn/engine/eqdata-pressure.js';
import { PAIR, AG_FOR_CRO4, HALIDES, inAmmonia, agIn, agcl2In, CL_LEAST } from '../learn/engine/eqdata-select.js';
import { PHOSPHORIC, PKA_P, shares, bothPH, V_STRONG, V_BOTH } from '../learn/engine/phdata-forms.js';
import { FLUORITE, S_WATER, SULFIDE, metalLeft, PH_FE, znMost } from '../learn/engine/phdata-solids.js';
import { KW25 } from '../learn/engine/phdata.js';
import { FROST_MN, oxygenAt, SEA_PH, MAP, mapTop, mapOxide, mapMetal } from '../learn/engine/celldata-ladder.js';
import { NERNST_LOG } from '../learn/engine/celldata.js';
import { SILVER as SILVER_CELL, AG_FOUND, CERIUM, ceriumAt, E_EQUIV, FUEL, fuelAt, DS_FUEL } from '../learn/engine/celldata-meter.js';
import { C, text, ground, win, ease, lerp } from './story-kit.js';

export const TOS = Object.freeze({
  'orders-by-number': [0.3, 0.6, 0.95],
  'two-ways-on': [0.26, 0.52, 0.95],
  'closed-water': [0.3, 0.6, 0.95],
  'heat-from-a-line': [0.3, 0.62, 0.95],
  'split-gas': [0.3, 0.62, 0.95],
  'first-to-fall': [0.3, 0.6, 0.95],
  'proton-by-proton': [0.32, 0.64, 0.95],
  'acid-lets-go': [0.32, 0.64, 0.95],
  'ladder-to-map': [0.32, 0.62, 0.95],
  'volts-tell': [0.32, 0.64, 0.95]
});

const U = 9.6;
const F = { x: v => v * U, y: v => v * U, len: v => v * U, size: a => Math.max(17, a * U * 1.12) };
const RUST = '#c0652b'; const COOL = '#6f8fb0'; const LEAF = '#78a142';

/** Which beat is on, and how far through it (0 to 1). */
function beat(id, t) {
  const tos = TOS[id]; let i = tos.findIndex(to => t <= to + 1e-6); if (i < 0) i = tos.length - 1;
  const from = i ? tos[i - 1] : 0;
  return [i, ease(win(t, from, from + (tos[i] - from) * 0.8))];
}
const title = (ctx, s) => text(ctx, s, 480, 46, { size: 26, color: C.text, weight: 700, align: 'center' });
const foot = (ctx, s, color = C.amber) => text(ctx, s, 480, 505, { size: 25, color, weight: 700, align: 'center' });
const upTo = (pts, p) => pts.slice(0, Math.max(2, Math.ceil(pts.length * p)));
const G = { x: 14, y: 10, w: 72, h: 32 };

/* ---- q7-orders: a straight plot runs on past the last reading; a flood that never thins; a flat stretch where acid no longer matters ---- */
function ordersByNumber(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('orders-by-number', t);
  if (i === 0) {
    title(ctx, 'One plot is straight, so it can be run on');
    const inv = x => 1 / concAfter(NOCL.order, NOCL.k, NOCL.a0, x);
    const read = []; for (let s = 0; s <= NOCL.tMax; s += NOCL.every) read.push({ x: s, y: inv(s), color: C.text });
    const past = NOCL.tMax + (NOCL.ask - NOCL.tMax) * win(p, 0.45, 1);
    paintGraph(ctx, F, { ...G, xr: [0, 100], yr: [0, 6], xTicks: [0, 30, 60, 90], yTicks: [0, 2, 4, 6], xLabel: 'Time (s)', yLabel: '1/[NOCl]',
      curves: [{ pts: upTo(sample(inv, 0, NOCL.tMax), Math.min(1, p / 0.45)), color: COOL }, ...(p > 0.45 ? [{ pts: sample(inv, NOCL.tMax, past, 20), color: C.amber, dash: true }] : [])],
      points: [...read.slice(0, 1 + Math.floor(Math.min(1, p / 0.45) * (read.length - 1))), ...(p > 0.96 ? [{ x: NOCL.ask, y: inv(NOCL.ask), color: C.amber, r: 0.9 }] : [])] });
    if (p > 0.96) foot(ctx, `${NOCL.ask} s: ${NOCL_ASK.toFixed(2)} mol/L left`);
  } else if (i === 1) {
    title(ctx, 'Flood one reactant and it hardly changes');
    const dye = concAfter(1, FLOOD.k, 1, p * 200); const oh = 1 - (1 - dye) * (FLOOD.a0 / FLOOD.oh);
    [['dye', dye, RUST, 250], ['OH⁻', oh, COOL, 710]].forEach(([name, left, ink, x]) => {
      ctx.fillStyle = '#100f0c'; ctx.fillRect(x - 80, 100, 160, 320); ctx.strokeStyle = C.steel; ctx.strokeRect(x - 79.5, 100.5, 159, 319);
      ctx.fillStyle = ink; ctx.fillRect(x - 70, 410 - 300 * left, 140, 300 * left);
      text(ctx, name, x, 82, { size: 24, color: C.text, weight: 700, align: 'center' });
      text(ctx, `${(left * 100).toFixed(name === 'dye' ? 0 : 2)}% left`, x, 452, { size: 23, color: ink, weight: 700, align: 'center' });
    });
    foot(ctx, 'The run follows the dye alone');
  } else {
    title(ctx, 'Two paths on one graph');
    const y = x => Math.log10(kSeen(TWO_PATHS, x)); const acid = x => Math.log10(kSeen({ kH: TWO_PATHS.kH }, x));
    paintGraph(ctx, F, { ...G, xr: [1, 7], yr: [-8.2, -1.6], xTicks: [1, 2, 3, 4, 5, 6, 7], yTicks: [-8, -6, -4, -2], xLabel: 'pH', yLabel: 'log k',
      curves: [{ pts: sample(acid, 1, 7, 40), color: RUST, dash: true, lw: 0.24 }, { pts: sample(() => Math.log10(TWO_PATHS.k0), 1, 7, 2), color: COOL, dash: true, lw: 0.24 }, { pts: upTo(sample(y, 1, 7, 80), p), color: C.amber, lw: 0.5 }] });
    foot(ctx, 'Acid path on the left, the path without acid on the right');
  }
}

/* ---- q9-paths: two barriers, warmed; the way back; the middle product ---- */
function twoWaysOn(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('two-ways-on', t);
  if (i === 0) {
    title(ctx, 'Warm it, and the taller barrier gains more');
    const T = lerp(500, 550, p);
    const r = bedRatio(T); const share = r / (1 + r);
    [['ethene', share, C.amber], ['ethanal', 1 - share, COOL]].forEach(([name, v, ink], k) => {
      const y = 170 + k * 130; ctx.fillStyle = '#100f0c'; ctx.fillRect(250, y, 560, 70); ctx.fillStyle = ink; ctx.fillRect(250, y, 560 * v, 70); ctx.strokeStyle = C.steel; ctx.strokeRect(250.5, y + 0.5, 559, 69);
      text(ctx, name, 225, y + 44, { size: 25, color: C.text, weight: 700, align: 'right' }); text(ctx, `${(v * 100).toFixed(0)}%`, 830, y + 44, { size: 25, color: ink, weight: 700 });
    });
    foot(ctx, `${T.toFixed(0)} K: ${r.toFixed(1)} ethene for each ethanal`);
  } else if (i === 1) {
    title(ctx, 'Fast product first, deeper well in the end');
    const X = v => 480 + v * 330; const Y = e => 330 - e * 1.9;
    // A stands in the middle; B is over the lower barrier to the left, C over the taller one to the right.
    const prof = s => { const a = Math.abs(s); const [ts, end] = s < 0 ? [HILLS.tsB, HILLS.b] : [HILLS.tsC, HILLS.c]; return a < 0.4 ? ts * ease(a / 0.4) : a < 0.8 ? lerp(ts, end, ease((a - 0.4) / 0.4)) : end; };
    ctx.strokeStyle = C.dust; ctx.lineWidth = 4; ctx.beginPath(); for (let k = 0; k <= 160; k++) { const s = -1 + k / 80; if (k) ctx.lineTo(X(s), Y(prof(s))); else ctx.moveTo(X(s), Y(prof(s))); } ctx.stroke(); ctx.lineWidth = 1;
    const show = p < 0.5 ? COLD : HOT; const at = { A: show.a, B: show.b, C: show.c };
    [['A', 0, C.dust], ['B', -0.9, COOL], ['C', 0.9, C.amber]].forEach(([k, s, ink]) => { text(ctx, `${k}  ${Math.round((at[k] || 0) * 100)}%`, X(s), Y(prof(s)) + 42, { size: 25, color: ink, weight: 700, align: 'center' }); });
    foot(ctx, p < 0.5 ? 'Six hours cold: mostly B' : 'Six hours hot: mostly C');
  } else {
    title(ctx, 'A middle product rises, then falls');
    const tp = peakTime(STEPS.k1, STEPS.k2); const all = sample(x => x, 0, 120, 120).map(([x]) => [x, chainAt(STEPS.k1, STEPS.k2, x)]);
    const of = k => upTo(all.map(([x, v]) => [x, v[k.toLowerCase()]]), p);
    paintGraph(ctx, F, { ...G, xr: [0, 120], yr: [0, 1], xTicks: [0, 30, 60, 90, 120], yTicks: [0, 0.5, 1], xLabel: 'Time (s)', yLabel: 'Amount (mol)',
      curves: [{ pts: of('A'), color: C.dust }, { pts: of('B'), color: C.amber, lw: 0.5 }, { pts: of('C'), color: COOL }], vlines: p > tp / 120 ? [{ x: tp, color: C.amber, label: `peak, ${tp.toFixed(0)} s` }] : [] });
    foot(ctx, 'At the peak it is made as fast as it is used');
  }
}

/* ---- q10-closed: heat a little water shut in a flask; press the vapor; read a heat from a line ---- */
function closedWaterScene(ctx, w, h, t, clock = 0) {
  ground(ctx, w, h);
  const [i, p] = beat('closed-water', t);
  if (i === 0) {
    title(ctx, 'Water shut in a flask, warming');
    const at = x => closedWater(HEATED.g, HEATED.V, x); const now = lerp(40, 80, p); const s = at(now);
    const win2 = { x: 7, y: 11, w: 22, h: 30 }; const liquid = s.liquid;
    paintWindow(ctx, F, win2); if (liquid > 0) { ctx.fillStyle = '#3f5f74'; ctx.fillRect(F.x(win2.x) + 1, F.y(win2.y + win2.h * (1 - 0.22 * Math.min(1, liquid * 2))), F.len(win2.w) - 2, F.len(win2.h * 0.22 * Math.min(1, liquid * 2)) - 1); }
    paintCrowd(ctx, F, { ...win2, h: win2.h * 0.78 }, Array.from({ length: Math.round(8 + 22 * Math.min(1, (now - 40) / (BEND - 40))) }, () => ({ color: COOL, r: 0.9, v: 5 })), clock);
    paintGraph(ctx, F, { ...G, x: 42, w: 48, xr: [40, 80], yr: [0, 24], xTicks: [40, 50, 60, 70, 80], yTicks: [0, 10, 20], xLabel: 'Temperature (°C)', yLabel: 'Pressure (kPa)',
      curves: [{ pts: sample(x => at(x).P, 40, now, 60), color: C.amber, lw: 0.5 }], vlines: now > BEND ? [{ x: BEND, color: C.dust, label: 'last drop gone' }] : [] });
    foot(ctx, now < BEND ? 'Liquid keeps turning to vapor' : 'Only the same vapor, moving faster');
  } else if (i === 1) {
    title(ctx, 'Press the vapor');
    const V = lerp(PISTON.V0, 2, p);
    paintGraph(ctx, F, { ...G, xr: [2, 10], yr: [0, 24], xTicks: [2, 4, 6, 8, 10], yTicks: [0, 10, 20], xLabel: 'Volume (L)', yLabel: 'Pressure (kPa)',
      curves: [{ pts: sample(v => pistonAt(v).P, V, PISTON.V0, 60), color: C.amber, lw: 0.5 }], points: [{ x: V, y: pistonAt(V).P, color: C.text, r: 0.9 }], vlines: V < FIRST_DROP ? [{ x: FIRST_DROP, color: C.dust, label: 'first drop' }] : [] });
    foot(ctx, V > FIRST_DROP ? 'Pressure climbs' : `Level at ${waterP(PISTON.t).toFixed(1)} kPa while vapor turns to liquid`);
  } else {
    title(ctx, 'Pressures of ethanol, drawn as a line');
    const xs = ETHANOL_PTS.map(q => q[0]); const a = Math.min(...xs); const b = Math.max(...xs);
    paintGraph(ctx, F, { ...G, xr: [2.95, 3.45], yr: [1.4, 4.4], xTicks: [[3.0, '3.0'], [3.2, '3.2'], [3.4, '3.4']], yTicks: [2, 3, 4], xLabel: '1000/T (1/K)', yLabel: 'ln P',
      curves: [{ pts: upTo(sample(x => ethanolLnP(1000 / x), a, b, 40), win(p, 0.4, 1)), color: C.amber }], points: ETHANOL_PTS.slice(0, Math.ceil(p * 2.2 * ETHANOL_PTS.length)).map(([x, y]) => ({ x, y, color: C.text })) });
    if (p > 0.95) foot(ctx, 'Steeper line, stronger hold between molecules');
  }
}

/* ---- q9-slope: free energy on the way to equilibrium; ln K against 1/T; the lime kiln ---- */
function heatFromALine(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('heat-from-a-line', t);
  if (i === 0) {
    title(ctx, 'Free energy as product builds up');
    const lo = -3; const hi = 0.3; const q = lerp(lo, hi, p); const f = x => dGat(10 ** x);
    paintGraph(ctx, F, { ...G, xr: [lo, hi], yr: [-14, 7], xTicks: [[-3, '0.001'], [-2, '0.01'], [-1, '0.1'], [0, '1']], yTicks: [-10, -5, 0, 5], xLabel: 'Q', yLabel: 'ΔG (kJ/mol)',
      curves: [{ pts: sample(f, lo, q, 40), color: C.amber, lw: 0.5 }], points: [{ x: q, y: f(q), color: C.text, r: 0.9 }], hlines: [{ y: 0, color: C.dust, dash: false }], vlines: q > Math.log10(K0) ? [{ x: Math.log10(K0), color: LEAF, label: `K = ${K0.toFixed(2)}`, align: 'right' }] : [] });
    foot(ctx, q < Math.log10(K0) ? 'Forward is favored' : 'Past K, the reverse is favored');
  } else if (i === 1) {
    title(ctx, 'Four sealed bulbs, one straight line');
    paintGraph(ctx, F, { ...G, xr: [2.8, 3.75], yr: [-5, 2], xTicks: [[2.8, '2.8'], [3.1, '3.1'], [3.4, '3.4'], [3.7, '3.7']], yTicks: [-4, -2, 0, 2], xLabel: '1000/T (1/K)', yLabel: 'ln K',
      curves: [{ pts: upTo(sample(x => lnK(NOX, 1000 / x), LNK_PTS[0][0], LNK_PTS[3][0], 40), win(p, 0.45, 1)), color: C.amber }], points: LNK_PTS.slice(0, Math.max(1, Math.ceil(p * 8))).map(([x, y]) => ({ x, y, color: C.text, r: 0.9 })) });
    if (p > 0.95) foot(ctx, `Slope: ${(NOX.dH / 1000).toFixed(1)} kJ/mol taken in`);
  } else {
    title(ctx, 'Limestone in the kiln');
    const T = lerp(700, 1300, p); const f = x => dG0(LIME, x) / 1000;
    paintGraph(ctx, F, { ...G, xr: [700, 1300], yr: [-35, 70], xTicks: [700, 900, 1100, 1300], yTicks: [-30, 0, 30, 60], xLabel: 'Temperature (K)', yLabel: 'ΔG° (kJ/mol)',
      curves: [{ pts: sample(f, 700, T, 30), color: C.amber, lw: 0.5 }], points: [{ x: T, y: f(T), color: C.text, r: 0.9 }], hlines: [{ y: 0, color: C.dust, dash: false }], vlines: T > T_LIME ? [{ x: T_LIME, color: LEAF, label: `K = 1 at ${Math.round(T_LIME)} K` }] : [] });
    foot(ctx, T < T_LIME ? 'The gas stays in the stone' : 'The gas leaves and lime is left', T < T_LIME ? C.dust : C.amber);
  }
}

const L10 = Math.log10;
/** Ticks at powers of ten, on a log axis. */
const tens = (...e) => e.map(v => [v, v ? `$10^{${v}}$` : '1']);
/** One upright bar with its name under it and its value over it. */
function bar(ctx, x, share, ink, name, value, wide = 120) {
  const y0 = 420; const tall = 300; ctx.fillStyle = '#100f0c'; ctx.fillRect(x - wide / 2, y0 - tall, wide, tall);
  ctx.fillStyle = ink; ctx.fillRect(x - wide / 2, y0 - tall * share, wide, tall * share); ctx.strokeStyle = C.steel; ctx.strokeRect(x - wide / 2 + 0.5, y0 - tall + 0.5, wide - 1, tall - 1);
  text(ctx, name, x, 455, { size: 24, color: C.text, weight: 700, align: 'center' }); text(ctx, value, x, 102, { size: 24, color: ink, weight: 700, align: 'center' });
}

/* ---- q10-pressure: one gas splits in two; argon behind walls and under a piston; a gas over its solid ---- */
function splitGas(ctx, w, h, t, clock = 0) {
  ground(ctx, w, h);
  const [i, p] = beat('split-gas', t);
  if (i === 0) {
    title(ctx, 'One molecule becomes two');
    const now = settleFixed(P_START); const x = now.pcl3 * p; const n = v => Math.round(v * 12);
    const box = { x: 8, y: 11, w: 38, h: 31 }; paintWindow(ctx, F, box);
    paintCrowd(ctx, F, box, [...Array(n(P_START - x)).fill([RUST, 1.5]), ...Array(n(x)).fill([COOL, 1.2]), ...Array(n(x)).fill([LEAF, 1]) ].map(([color, r]) => ({ color, r, v: 6 })), clock);
    const total = P_START + x; ctx.fillStyle = '#100f0c'; ctx.fillRect(560, 110, 110, 300); ctx.fillStyle = C.amber; ctx.fillRect(560, 410 - 300 * (total / 4), 110, 300 * (total / 4)); ctx.strokeStyle = C.steel; ctx.strokeRect(560.5, 110.5, 109, 299);
    text(ctx, 'Pressure', 700, 230, { size: 24, color: C.text, weight: 700 }); text(ctx, `${total.toFixed(2)} atm`, 700, 270, { size: 30, color: C.amber, weight: 700 });
    foot(ctx, `Up by ${x.toFixed(2)} atm: that much has split`);
  } else if (i === 1) {
    title(ctx, 'Argon goes in');
    const a = settleFixed(P_START).split; const b0 = settlePiston(P_START).split; const b1 = settlePiston(P_START / 2).split;
    bar(ctx, 300, a, COOL, 'Fixed walls', `${(a * 100).toFixed(0)}% split`, 170); const b = lerp(b0, b1, p); bar(ctx, 660, b, C.amber, 'Under a piston', `${(b * 100).toFixed(0)}% split`, 170);
    foot(ctx, 'Only the piston lets the gases spread out');
  } else {
    title(ctx, 'A gas over its solid');
    const V = lerp(1, 7, p); const f = v => overSolid(v).total;
    paintGraph(ctx, F, { ...G, xr: [1, 7], yr: [0, 0.8], xTicks: [1, 2, 3, 4, 5, 6, 7], yTicks: [0, 0.2, 0.4, 0.6, 0.8], xLabel: 'Volume (L)', yLabel: 'Pressure (atm)', curves: [{ pts: sample(f, 1, V, 80), color: C.amber, lw: 0.5 }], points: [{ x: V, y: f(V), color: C.text, r: 0.9 }], vlines: V > V_GONE ? [{ x: V_GONE, color: LEAF, label: 'last of the solid', align: 'right', at: 26 }] : [] });
    foot(ctx, V < V_GONE ? `Solid left: the pressure stays at ${NHS.total} atm` : 'No solid left: the pressure falls');
  }
}

/* ---- q11-select: the first solid out; what ammonia lets dissolve; chloride down and up ---- */
function firstToFall(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('first-to-fall', t);
  if (i === 0) {
    title(ctx, 'Silver goes in, a drop at a time');
    const lo = -9.4; const hi = -4.6; const now = lerp(lo, hi, p); const cl = x => L10(Math.min(PAIR.cl, PAIR.kCl / 10 ** x)); const cro = x => L10(Math.min(PAIR.cro4, PAIR.kCro4 / 10 ** (2 * x)));
    paintGraph(ctx, F, { ...G, xr: [lo, hi], yr: [-6, 0], xTicks: tens(-9, -8, -7, -6, -5), yTicks: tens(-6, -4, -2, 0), xLabel: '$[\\ce{Ag+}]$, M', yLabel: 'Still dissolved, M', curves: [{ pts: sample(cl, lo, now, 60), color: C.dust, lw: 0.5 }, { pts: sample(cro, lo, now, 60), color: RUST, lw: 0.5 }], vlines: now > L10(AG_FOR_CRO4) ? [{ x: L10(AG_FOR_CRO4), color: LEAF, label: 'second solid starts', align: 'right', at: 28 }] : [] });
    text(ctx, 'chloride', 170, 160, { size: 23, color: C.dust, weight: 700 }); text(ctx, 'chromate', 170, 232, { size: 23, color: RUST, weight: 700 });
    foot(ctx, now < L10(AG_FOR_CRO4) ? 'Only the white solid falls' : 'By now the chloride is almost gone');
  } else if (i === 1) {
    title(ctx, 'What 1 M ammonia can dissolve');
    HALIDES.forEach((s, k) => { const v = inAmmonia(s.K, 1); const top = inAmmonia(HALIDES[0].K, 1); bar(ctx, 230 + k * 250, (v / top) * 0.92 * p, [C.amber, RUST, COOL][k], `$\\ce{${s.f}}$`, p > 0.95 ? (v > 1e-3 ? `${v.toFixed(3)} M` : `${(v * 1e6).toFixed(0)} millionths M`) : '', 130); });
    foot(ctx, 'Ammonia lifts the first and leaves the last');
  } else {
    title(ctx, 'Chloride: first less, then more');
    const f = x => L10(agIn(10 ** x) + agcl2In(10 ** x)); const x = lerp(-5, 0, p);
    paintGraph(ctx, F, { ...G, xr: [-5, 0], yr: [-7, -4.4], xTicks: tens(-5, -4, -3, -2, -1, 0), yTicks: tens(-7, -6, -5), xLabel: '$[\\ce{Cl-}]$, M', yLabel: 'Dissolved silver, M', curves: [{ pts: sample(f, -5, x, 80), color: C.amber, lw: 0.5 }], points: [{ x, y: f(x), color: C.text, r: 0.9 }], vlines: x > L10(CL_LEAST) ? [{ x: L10(CL_LEAST), color: LEAF, label: 'least silver' }] : [] });
    foot(ctx, x < L10(CL_LEAST) ? 'Chloride brings silver down' : 'Now chloride holds silver in solution');
  }
}

/* ---- q10-polyprotic: the four forms over pH; two acids under one burette; an acid thinned out ---- */
function protonByProton(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('proton-by-proton', t);
  if (i === 0) {
    title(ctx, 'Four forms of phosphate');
    const x = lerp(0.2, 14, p); const inks = [RUST, C.amber, COOL, LEAF];
    paintGraph(ctx, F, { ...G, xr: [0, 14], yr: [0, 1.12], xTicks: [0, 2, 4, 6, 8, 10, 12, 14], yTicks: [0, 0.5, 1], xLabel: 'pH', yLabel: 'Share of each form', curves: inks.map((color, k) => ({ pts: sample(v => shares(PHOSPHORIC.Ka, v)[k], 0, x, 90), color, lw: 0.5 })), vlines: PKA_P.filter(v => v < x).map(v => ({ x: v, color: C.dust })) });
    ['$\\ce{H3PO4}$', '$\\ce{H2PO4-}$', '$\\ce{HPO4^2-}$', '$\\ce{PO4^3-}$'].forEach((s, k) => { if (x > [0.6, 4.6, 9.7, 13][k]) text(ctx, s, 134 + [0.9, 4.65, 9.75, 13.1][k] * (691 / 14), 118, { size: 22, color: inks[k], weight: 700, align: 'center' }); });
    foot(ctx, 'Each border is a pKa');
  } else if (i === 1) {
    title(ctx, 'Two acids under one burette');
    const v = lerp(0, 50, p);
    paintGraph(ctx, F, { ...G, xr: [0, 50], yr: [0, 14], xTicks: [0, 10, 20, 30, 40, 50], yTicks: [0, 4, 8, 12], xLabel: 'Base added (mL)', yLabel: 'pH', curves: [{ pts: sample(bothPH, 0, v, 120), color: C.amber, lw: 0.5 }], vlines: [[V_STRONG, 'strong acid gone'], [V_BOTH, 'weak acid gone']].filter(([x]) => v > x).map(([x, label], k) => ({ x, color: LEAF, label, align: k ? 'right' : 'left', at: 3 })) });
    foot(ctx, v < V_STRONG ? 'The strong acid goes first' : 'Then the weak one');
  } else {
    title(ctx, 'An acid, thinned and thinned');
    const pH = x => { const c = 10 ** x; return -L10((c + Math.sqrt(c * c + 4 * KW25)) / 2); }; const x = lerp(-2, -10, p);
    paintGraph(ctx, F, { ...G, xr: [-10, -2], yr: [0, 11], xTicks: tens(-10, -8, -6, -4, -2), yTicks: [0, 2, 4, 6, 8, 10], xLabel: 'Acid put in, M', yLabel: 'pH', curves: [{ pts: sample(v => -v, -10, -2, 2), color: C.dust, dash: true, lw: 0.24 }, { pts: sample(pH, -2, x, 60), color: C.amber, lw: 0.5 }], hlines: [{ y: 7, color: LEAF, label: 'neutral' }], points: [{ x, y: pH(x), color: C.text, r: 0.9 }] });
    foot(ctx, x > -6.5 ? 'Ten times thinner, one pH unit higher' : 'Water\'s own ions take over');
  }
}

/* ---- q11-solids: fluoride and iodide in acid; two sulfides; zinc hydroxide at both ends ---- */
function acidLetsGo(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('acid-lets-go', t);
  if (i === 0) {
    title(ctx, 'More acid goes in');
    const s = pH => { const free = FLUORITE.Ka / (FLUORITE.Ka + 10 ** -pH); return (FLUORITE.ksp / (4 * free * free)) ** (1 / 3) / S_WATER; }; const x = lerp(5, 1.4, p);
    paintGraph(ctx, F, { ...G, xr: [1, 5], yr: [0, 16], xTicks: [1, 2, 3, 4, 5], yTicks: [0, 4, 8, 12, 16], xLabel: 'pH', yLabel: 'Dissolved, times as much as in water', curves: [{ pts: sample(s, 5, x, 60), color: C.amber, lw: 0.5 }, { pts: [[5, 1], [x, 1]], color: COOL, lw: 0.5 }] });
    text(ctx, '$\\ce{CaF2}$', 330, 250, { size: 26, color: C.amber, weight: 700, align: 'center' }); text(ctx, '$\\ce{PbI2}$', 700, 355, { size: 26, color: COOL, weight: 700, align: 'center' });
    foot(ctx, 'Acid takes fluoride away and leaves iodide');
  } else if (i === 1) {
    title(ctx, 'Two metals under hydrogen sulfide');
    const f = K => v => L10(metalLeft(K, v)); const x = lerp(0, 4, p);
    paintGraph(ctx, F, { ...G, xr: [0, 4], yr: [-8, -1], xTicks: [0, 1, 2, 3, 4], yTicks: tens(-8, -6, -4, -2), xLabel: 'pH', yLabel: 'Metal still dissolved, M', curves: [{ pts: sample(f(SULFIDE.zn), 0, x, 80), color: COOL, lw: 0.5 }, { pts: sample(f(SULFIDE.fe), 0, x, 80), color: LEAF, lw: 0.5 }], vlines: x > PH_FE ? [{ x: PH_FE, color: C.amber, label: 'iron starts to leave' }] : [] });
    text(ctx, 'zinc', 330, 330, { size: 25, color: COOL, weight: 700 }); text(ctx, 'iron', 330, 135, { size: 25, color: LEAF, weight: 700 });
    foot(ctx, x < PH_FE ? 'Zinc leaves and iron stays' : 'Past this pH both leave');
  } else {
    title(ctx, 'Zinc hydroxide at both ends');
    const f = v => Math.min(0, L10(znMost(v))); const x = lerp(6.4, 14, p);
    paintGraph(ctx, F, { ...G, xr: [6, 14], yr: [-10, 0], xTicks: [6, 8, 10, 12, 14], yTicks: tens(-10, -8, -6, -4, -2, 0), xLabel: 'pH', yLabel: 'Dissolved zinc, M', curves: [{ pts: sample(f, 6.4, x, 90), color: C.amber, lw: 0.5 }], points: [{ x, y: f(x), color: C.text, r: 0.9 }] });
    foot(ctx, x < 10.2 ? 'More hydroxide, less zinc' : 'Now hydroxide holds the zinc in solution');
  }
}

/* ---- q9-ladder: heights that add up; oxygen and pH; the iron map ---- */
function ladderToMap(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('ladder-to-map', t);
  if (i === 0) {
    title(ctx, 'The states of manganese');
    const s = p * 3; const k = Math.min(2, Math.floor(s)); const a = FROST_MN[k]; const b = FROST_MN[k + 1]; const end = [lerp(a[0], b[0], s - k), lerp(a[1], b[1], s - k)];
    paintGraph(ctx, F, { ...G, xr: [-0.3, 7.6], yr: [-3, 6], xTicks: [0, 2, 4, 7].map(v => [v, v ? `+${v}` : '0']), yTicks: [[-2, '−2'], 0, 2, 4, 6], xLabel: 'Oxidation state', yLabel: 'Energy for each unit of charge, V', curves: [{ pts: [...FROST_MN.slice(0, k + 1), end], color: C.amber, lw: 0.5 }], points: FROST_MN.slice(0, k + 1 + (p > 0.99 ? 1 : 0)).map(([x, y]) => ({ x, y, color: C.text, r: 0.9 })) });
    foot(ctx, 'Each slope is the voltage of one step');
  } else if (i === 1) {
    title(ctx, 'Oxygen, from acid to sea water');
    const x = lerp(0, SEA_PH, p);
    paintGraph(ctx, F, { ...G, xr: [0, 14], yr: [0, 1.4], xTicks: [0, 2, 4, 6, 8, 10, 12, 14], yTicks: [0, 0.4, 0.8, 1.2], xLabel: 'pH', yLabel: 'Voltage, V', curves: [{ pts: [[0, oxygenAt(0)], [14, oxygenAt(14)]], color: C.dust, dash: true, lw: 0.24 }, { pts: [[0, oxygenAt(0)], [x, oxygenAt(x)]], color: C.amber, lw: 0.5 }], points: [{ x, y: oxygenAt(x), color: C.text, r: 0.9 }] });
    foot(ctx, `pH ${x.toFixed(1)}: ${oxygenAt(x).toFixed(2)} V`);
  } else {
    title(ctx, 'A map for iron');
    const v = lerp(0.2, -0.75, p);
    paintGraph(ctx, F, { ...G, xr: [0, 7], yr: [-0.9, 1.3], xTicks: [0, 1, 2, 3, 4, 5, 6, 7], yTicks: [[-0.8, '−0.8'], [-0.4, '−0.4'], 0, 0.4, 0.8, 1.2], xLabel: 'pH', yLabel: 'Voltage, V', curves: [{ pts: [[0, mapTop], [MAP.corner, mapTop], [MAP.corner, 1.3]], color: C.dust }, { pts: [[MAP.corner, mapTop], [7, mapOxide(7)]], color: C.dust }, { pts: [[0, mapMetal], [7, mapMetal]], color: C.amber, lw: 0.5 }], points: [{ x: 6.6, y: v, color: C.text, r: 1.1 }] });
    text(ctx, 'dissolved', 300, 270, { size: 24, color: LEAF, weight: 700, align: 'center' }); text(ctx, 'rust', 620, 160, { size: 24, color: RUST, weight: 700, align: 'center' }); text(ctx, 'metal', 400, 392, { size: 24, color: C.amber, weight: 700, align: 'center' });
    foot(ctx, v > mapMetal ? 'The pile sits where iron dissolves' : 'Held here, iron stays metal');
  }
}

/* ---- q10-meter: volts against a concentration; the jump; the slope with temperature ---- */
function voltsTell(ctx, w, h, t) {
  ground(ctx, w, h);
  const [i, p] = beat('volts-tell', t);
  if (i === 0) {
    title(ctx, 'Thinner silver, higher reading');
    const f = x => -NERNST_LOG * x; const x = lerp(0, L10(AG_FOUND), p);
    paintGraph(ctx, F, { ...G, xr: [-8, 0], yr: [0, 0.5], xTicks: tens(-8, -6, -4, -2, 0), yTicks: [0, 0.1, 0.2, 0.3, 0.4, 0.5], xLabel: '$[\\ce{Ag+}]$ in the sample, M', yLabel: 'Reading, V', curves: [{ pts: [[0, 0], [x, f(x)]], color: C.amber, lw: 0.5 }], points: [{ x, y: f(x), color: C.text, r: 0.9 }] });
    foot(ctx, p > 0.98 ? `${SILVER_CELL.E} V: three ten-millionths of a mole in a liter` : `${f(x).toFixed(3)} V`);
  } else if (i === 1) {
    title(ctx, 'Cerium into iron');
    const v = lerp(0.6, 40, p);
    paintGraph(ctx, F, { ...G, xr: [0, 40], yr: [0.5, 1.8], xTicks: [0, 10, 20, 30, 40], yTicks: [[0.6, '0.6'], [1, '1.0'], [1.4, '1.4'], [1.8, '1.8']], xLabel: 'Cerium added (mL)', yLabel: 'Voltage, V', curves: [{ pts: sample(ceriumAt, 0.6, v, 160), color: C.amber, lw: 0.5 }], points: v > CERIUM.mL ? [{ x: CERIUM.mL, y: E_EQUIV, color: LEAF, r: 1 }] : [] });
    foot(ctx, v < CERIUM.mL ? 'Iron is still being used up' : `The last iron goes at ${E_EQUIV.toFixed(2)} V`);
  } else {
    title(ctx, 'One cell, warmed');
    const x = lerp(FUEL.T[0], FUEL.T[3], p);
    paintGraph(ctx, F, { ...G, xr: [290, 366], yr: [1.16, 1.24], xTicks: FUEL.T, yTicks: [1.16, 1.18, [1.2, '1.20'], 1.22, 1.24], xLabel: 'Temperature (K)', yLabel: 'Voltage, V', curves: [{ pts: [[FUEL.T[0], fuelAt(FUEL.T[0])], [x, fuelAt(x)]], color: C.amber, lw: 0.5 }], points: FUEL.T.filter(v => v <= x + 0.01).map(v => ({ x: v, y: fuelAt(v), color: C.text, r: 0.9 })) });
    if (p > 0.95) foot(ctx, `Slope: an entropy change of −${Math.abs(DS_FUEL).toFixed(0)} J/(mol·K)`);
  }
}

export const QUICKLIGHT_PAST_AP_SCENES = { 'orders-by-number': ordersByNumber, 'two-ways-on': twoWaysOn };
export const MIRROWEN_PAST_AP_SCENES = { 'closed-water': closedWaterScene };
export const TEETER_PAST_AP_SCENES = { 'heat-from-a-line': heatFromALine, 'split-gas': splitGas, 'first-to-fall': firstToFall };
export const VERDIGRIS_PAST_AP_SCENES = { 'proton-by-proton': protonByProton, 'acid-lets-go': acidLetsGo };
export const BRINEWIRE_PAST_AP_SCENES = { 'ladder-to-map': ladderToMap, 'volts-tell': voltsTell };
