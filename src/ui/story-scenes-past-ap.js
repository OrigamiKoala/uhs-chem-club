/**
 * story-scenes-past-ap.js — the story painters of the four optional benches past AP: Quicklight's `q7-orders` and `q9-paths`, Mirrowen's
 * `q10-closed` and Teeter's `q9-slope`. Spread into their worlds' scene lists.
 *
 * A 960-wide plate, a pure function of `t`. Every curve, point and printed number comes from the planners the benches read
 * (`ratedata-orders.js`, `ratedata-paths.js`, `matterdata-closed.js`, `eqdata-slope.js`). `TOS` are the beats' `to` values in `quest-story.js`.
 */

import { paintGraph, paintWindow, paintCrowd, sample } from '../learn/table/kits/graph-draw.js';
import { NOCL, NOCL_ASK, concAfter, FLOOD, TWO_PATHS, kSeen } from '../learn/engine/ratedata-orders.js';
import { bedRatio, HILLS, COLD, HOT, STEPS, chainAt, peakTime } from '../learn/engine/ratedata-paths.js';
import { HEATED, BEND, closedWater, ETHANOL_PTS, ethanolLnP, PISTON, FIRST_DROP, pistonAt, waterP } from '../learn/engine/matterdata-closed.js';
import { NOX, dGat, K0, LNK_PTS, lnK, LIME, T_LIME, dG0 } from '../learn/engine/eqdata-slope.js';
import { C, text, ground, win, ease, lerp } from './story-kit.js';

export const TOS = Object.freeze({
  'orders-by-number': [0.3, 0.6, 0.95],
  'two-ways-on': [0.26, 0.52, 0.95],
  'closed-water': [0.3, 0.6, 0.95],
  'heat-from-a-line': [0.3, 0.62, 0.95]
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

export const QUICKLIGHT_PAST_AP_SCENES = { 'orders-by-number': ordersByNumber, 'two-ways-on': twoWaysOn };
export const MIRROWEN_PAST_AP_SCENES = { 'closed-water': closedWaterScene };
export const TEETER_PAST_AP_SCENES = { 'heat-from-a-line': heatFromALine };
