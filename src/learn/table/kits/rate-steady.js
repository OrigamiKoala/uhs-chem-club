/**
 * kits/rate-steady.js — the instruments of Quicklight's q8-steady (A Steady Middle), on the rate kit.
 *
 *   LEVEL (`olevel`)      a hot tank of ozone in its first 60 microseconds: how many oxygen atoms it holds, how fast they are made and used.
 *   STEPS (`osteps`)      each step of the mechanism run once, atom by atom: how many oxygen atoms there are before and after.
 *   TANKS (`otanks`)      three mixtures of ozone and oxygen; two have their level measured, the third is worked out.
 *   LIMITS (`olimit`)     four amounts of oxygen: where each 100 oxygen atoms go, and how fast the ozone is lost.
 *   BALANCE (`gasback`)   three mixtures of CO, Cl₂ and COCl₂ at equilibrium, and the one rate they run at both ways.
 *   ENZYME (`enzyme`)     eight enzyme molecules among their substrate, and the rate against how much substrate there is.
 *
 * Every figure is `engine/ratedata-steady.js`'s. At 3D On the glass and the molecules are the 3D reaction kit's; graphs stay flat.
 */

import { registerFixture } from './rate-registry.js';
import { say, frameOf } from './matter-draw.js';
import { vesselDress } from './vessel-dress.js';
import { drivenDress } from './vessel-drive.js';
import { INKS, dialAt, paintGraph, paintWindow, paintCrowd, paintKey, sample } from './graph-draw.js';
import { panelFixture, panelZones, paintPanelCells, paintRows, paintBars } from './panel-draw.js';
import { OZONE, START, TANKS, ASKED, O2_RUNS, makes, lossOf, steadyO, oAfter, ozoneLoss, goBack, GAS, gasAt, ENZYME, speed, filled } from '../../engine/ratedata-steady.js';

const OX = '#d44d3d';
const WIN = { x: 4, y: 14, w: 36, h: 36 };
const MOLAR = '\\frac{\\text{mol}}{\\text{L}}';
const RATE = '\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}';
const sci = (v, digits = 1) => { if (!v) return '0'; const e = Math.floor(Math.log10(Math.abs(v)) + 1e-9); return `$${(v / 10 ** e).toFixed(digits)} \\times 10^{${e}}$`; };

/* ------------------------------------------------------------------ olevel */

export function levelFixture(id, at, { title = 'Hot ozone', w = 120, h = 64 } = {}) {
  return panelFixture('olevel', id, at, { clear: 42, title, w, h, cells: [{ dial: 't', name: 'Time', label: '$t$, $\\mu$s', lead: 11, labels: START.timesUs.map(String), x0: 2, x1: 50, y: 2, h: 6.6, gap: 0.8 }] });
}
export function levelRead(f) {
  const us = START.timesUs[dialAt(f, 't') - 1]; const { o3, o2 } = START; const O = oAfter(o3, o2, us * 1e-6);
  return { us, O, made: makes(o3), used: O * lossOf(o3, o2) };
}
function paintLevel(ctx, f, state, b) {
  const F = frameOf(b); const r = levelRead(f); const { o3, o2, endUs } = START; const W = f.size.w;
  paintPanelCells(ctx, F, f);
  paintWindow(ctx, F, WIN);
  if (!b.bodies) paintCrowd(ctx, F, WIN, [...Array(8).fill({ color: '#b8402f', r: 1.7, v: 7 }), ...Array(10).fill({ color: '#e08a78', r: 1.3, v: 9 }), ...Array(r.us ? 1 : 0).fill({ color: INKS.amber, r: 0.95, v: 12 })], b.clock);
  paintKey(ctx, F, [{ color: '#b8402f', f: 'O3', label: '$\\ce{O3}$' }, { color: '#e08a78', f: 'O2', label: '$\\ce{O2}$' }, { color: INKS.amber, f: 'O', label: '$\\ce{O}$' }], 5, 54, 34, b);
  paintGraph(ctx, F, {
    x: 58, y: 14, w: W - 62, h: 21, xr: [0, endUs], yr: [0, 2.6], xTicks: [0, 20, 40, 60], yTicks: [0, 1, 2], xLabel: 'Time, $\\mu$s', yLabel: `$[\\ce{O}]$, $10^{-9}\\,${MOLAR}$`, yLabelY: 11.4,
    curves: [{ pts: sample(us => oAfter(o3, o2, us * 1e-6) * 1e9, 0, endUs, 80), color: INKS.blue }], vlines: [{ x: r.us, color: INKS.amber }], points: [{ x: r.us, y: r.O * 1e9, color: INKS.amber, r: 1.1 }]
  });
  paintRows(ctx, F, [
    [`$\\ce{O}$ made, $10^{-4}\\,${RATE}$`, (r.made * 1e4).toFixed(2)],
    [`$\\ce{O}$ used, $10^{-4}\\,${RATE}$`, (r.used * 1e4).toFixed(2)],
    [`$[\\ce{O3}]$, $${MOLAR}$`, o3.toFixed(4), INKS.text]
  ], { x: 50, y: 46, w: W - 53, step: 6.4, size: 2.4, split: 0.72 });
}
registerFixture('olevel', {
  paint: paintLevel, live: () => true, tapZones: panelZones,
  dress3d: vesselDress(f => [{ key: 'hot', shape: 'round', real: true, x: WIN.x + WIN.w / 2, y: WIN.y + WIN.h / 2 + 2, w: 28, d: 28, h: 26, sealed: true, sig: 'hot', tempC: 90, contents: [{ f: 'O3', phase: 'g', n: 8 }, { f: 'O2', phase: 'g', n: 10 }, ...(levelRead(f).us ? [{ f: 'O', phase: 'g', n: 1 }] : [])] }])
});

/* ------------------------------------------------------------------ osteps */

const STEP_LIST = [
  { eq: '$\\ce{O3 -> O2 + O}$', from: ['O3'], to: ['O2', 'O'], k: '$k_1$' },
  { eq: '$\\ce{O2 + O -> O3}$', from: ['O2', 'O'], to: ['O3'], k: '$k_{-1}$' },
  { eq: '$\\ce{O + O3 -> 2O2}$', from: ['O', 'O3'], to: ['O2', 'O2'], k: '$k_2$' }
];
export function stepsRunFixture(id, at, { title = 'The three steps', w = 120, h = 56 } = {}) {
  return panelFixture('osteps', id, at, { title, w, h, cells: [{ dial: 'step', name: 'Step', labels: STEP_LIST.map(s => s.eq), plain: ['O3 to O2 + O', 'O2 + O to O3', 'O + O3 to 2 O2'], x0: 3, x1: w - 3, y: 2, h: 6.8 }] });
}
export const stepOf = f => STEP_LIST[dialAt(f, 'step') - 1];
const PANES = [{ x: 4, y: 16, w: 46, h: 26 }, { x: 70, y: 16, w: 46, h: 26 }];
const SPOTS = { O3: [[-1.15, 0.42], [0, -0.28], [1.15, 0.42]], O2: [[-0.6, 0], [0.6, 0]], O: [[0, 0]] };
function paintStepsRun(ctx, f, state, b) {
  const F = frameOf(b); const s = stepOf(f);
  paintPanelCells(ctx, F, f);
  [s.from, s.to].forEach((list, k) => {
    const P = PANES[k]; paintWindow(ctx, F, P);
    say(ctx, k ? 'After' : 'Before', F.x(P.x + P.w / 2), F.y(P.y - 2.6), F.size(2.2, 5.4), { align: 'center', color: INKS.dust, weight: 700 });
    if (!b.bodies) list.forEach((key, i) => {
      const cx = P.x + (P.w / list.length) * (i + 0.5); const cy = P.y + P.h / 2 + Math.sin(b.clock * 1.4 + i * 2 + k) * 1.2; const lone = key === 'O';
      for (const [dx, dy] of SPOTS[key]) { ctx.fillStyle = lone ? INKS.amber : OX; ctx.beginPath(); ctx.arc(F.x(cx + dx * 3.6), F.y(cy + dy * 3.6), F.len(2.9), 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.stroke(); }
    });
    say(ctx, `Lone $\\ce{O}$ atoms: ${list.filter(x => x === 'O').length}`, F.x(P.x + P.w / 2), F.y(P.y + P.h + 4.2), F.size(2.5, 5.8), { align: 'center', color: INKS.amber, weight: 700 });
  });
  say(ctx, s.k, F.x(60), F.y(26), F.size(3, 6.6), { align: 'center', color: INKS.text, weight: 700 });
  ctx.strokeStyle = INKS.dust; ctx.lineWidth = Math.max(1.6, F.len(0.35)); ctx.beginPath(); ctx.moveTo(F.x(54), F.y(31)); ctx.lineTo(F.x(66), F.y(31)); ctx.moveTo(F.x(64), F.y(29.4)); ctx.lineTo(F.x(66), F.y(31)); ctx.lineTo(F.x(64), F.y(32.6)); ctx.stroke(); ctx.lineWidth = 1;
}
registerFixture('osteps', {
  paint: paintStepsRun, live: () => true, tapZones: panelZones,
  dress3d: vesselDress(f => { const s = stepOf(f); return [s.from, s.to].map((list, k) => ({ key: `pane${k}`, shape: 'tank', real: true, sealed: true, fit: 1.5, x: PANES[k].x + PANES[k].w / 2, y: PANES[k].y + PANES[k].h / 2 + 1, w: 40, d: 20, h: 13, sig: `${k}${s.eq}`, contents: [...new Set(list)].map(key => ({ f: key, phase: 'g', n: list.filter(x => x === key).length })) })); })
});

/* ------------------------------------------------------------------ otanks */

export function tanksFixture(id, at, { title = 'Three tanks', w = 120, h = 64 } = {}) {
  return panelFixture('otanks', id, at, { clear: 42, title, w, h, cells: [{ dial: 'tank', name: 'Tank', labels: ['Tank 1', 'Tank 2', 'Tank 3'], x0: 3, x1: 62, y: 2, h: 6.6 }] });
}
export const tankOf = f => TANKS[dialAt(f, 'tank') - 1];
function paintTanks(ctx, f, state, b) {
  const F = frameOf(b); const i = dialAt(f, 'tank') - 1; const m = TANKS[i];
  paintPanelCells(ctx, F, f);
  paintWindow(ctx, F, WIN);
  if (!b.bodies) paintCrowd(ctx, F, WIN, [...Array(Math.round(m.o3 * 400)).fill({ color: '#b8402f', r: 1.7, v: 7 }), ...Array(Math.round(m.o2 * 400)).fill({ color: '#e08a78', r: 1.2, v: 9 })], b.clock);
  paintKey(ctx, F, [{ color: '#b8402f', f: 'O3', label: '$\\ce{O3}$' }, { color: '#e08a78', f: 'O2', label: '$\\ce{O2}$' }], 9, 54, 28, b);
  paintRows(ctx, F, [
    [`$[\\ce{O3}]$, $${MOLAR}$`, m.o3.toFixed(3)], [`$[\\ce{O2}]$, $${MOLAR}$`, m.o2.toFixed(3)],
    ['$k_1$, $\\frac{1}{\\text{s}}$', OZONE.k1.toFixed(3), INKS.text], ['$k_{-1}$, $\\frac{\\text{L}}{\\text{mol}\\cdot\\text{s}}$', sci(OZONE.kBack), INKS.text], ['$k_2$, $\\frac{\\text{L}}{\\text{mol}\\cdot\\text{s}}$', sci(OZONE.k2), INKS.text],
    [`Level of $\\ce{O}$, $10^{-9}\\,${MOLAR}$`, i === ASKED ? '?' : (steadyO(m.o3, m.o2) * 1e9).toFixed(2)]
  ], { x: 48, y: 16, w: f.size.w - 52, step: 7.4, size: 2.6 });
}
const share = m => [{ f: 'O3', phase: 'g', n: Math.round(m.o3 * 400) }, { f: 'O2', phase: 'g', n: Math.round(m.o2 * 400) }];
registerFixture('otanks', {
  paint: paintTanks, live: () => true, tapZones: panelZones,
  dress3d: vesselDress(f => { const m = tankOf(f); return [{ key: 'tank', shape: 'tank', real: true, sealed: true, x: WIN.x + WIN.w / 2, y: WIN.y + WIN.h / 2 + 3, w: 32, d: 27, h: 13, sig: `${m.o3}|${m.o2}`, tempC: 90, contents: share(m) }]; })
});

/* ------------------------------------------------------------------ olimit */

export function limitFixture(id, at, { title = 'From a trace of oxygen to a flood', w = 120, h = 64 } = {}) {
  return panelFixture('olimit', id, at, { title, w, h, cells: [{ dial: 'o2', name: 'Oxygen', label: `$[\\ce{O2}]$, $${MOLAR}$`, lead: 22, labels: O2_RUNS.map(v => (v < 0.01 ? v.toFixed(4) : v.toFixed(1))), x0: 3, x1: 92, y: 2, h: 6.8 }] });
}
export const limitRead = f => { const o2 = O2_RUNS[dialAt(f, 'o2') - 1]; return { o2, back: goBack(START.o3, o2), rate: ozoneLoss(START.o3, o2) }; };
function paintLimit(ctx, f, state, b) {
  const F = frameOf(b); const r = limitRead(f); const W = f.size.w; const H = f.size.h;
  paintPanelCells(ctx, F, f);
  say(ctx, 'Of 100 oxygen atoms', F.x(32), F.y(14), F.size(2.2, 5.4), { align: 'center', color: INKS.dust, weight: 700 });
  paintBars(ctx, F, [{ v: r.back, name: 'back to $\\ce{O3}$', figure: r.back.toFixed(r.back > 99 || r.back < 10 ? 1 : 0), color: INKS.blue }, { v: 100 - r.back, name: 'on to $\\ce{2O2}$', figure: (100 - r.back).toFixed(r.back > 90 || r.back < 10 ? 1 : 0), color: OX }], { x: 6, y: 17, w: 52, h: H - 25, max: 100, size: 2.4 });
  say(ctx, `$\\ce{O3}$ lost, $${RATE}$`, F.x(92), F.y(18), F.size(2.2, 5.4), { align: 'center', color: INKS.dust, weight: 700 });
  O2_RUNS.forEach((v, i) => {
    const y = 26.4 + i * 8; const on = v === r.o2;
    if (on) { ctx.fillStyle = 'rgba(229,155,36,0.14)'; ctx.fillRect(F.x(66), F.y(y - 3.4), F.len(W - 70), F.len(6.8)); }
    say(ctx, `$\\ce{O2}$ ${v < 0.01 ? v.toFixed(4) : v.toFixed(1)}`, F.x(68), F.y(y), F.size(2.3, 5.4), { color: on ? INKS.amber : INKS.text, weight: 700 });
    say(ctx, sci(ozoneLoss(START.o3, v), 2), F.x(W - 6), F.y(y), F.size(2.5, 5.8), { align: 'right', color: on ? INKS.amber : INKS.text, weight: 700 });
  });
  say(ctx, `$[\\ce{O3}] = ${START.o3.toFixed(3)}\\,${MOLAR}$ in every run`, F.x(92), F.y(H - 4), F.size(2, 5), { align: 'center', color: INKS.text });
}
registerFixture('olimit', { paint: paintLimit, tapZones: panelZones });

/* ------------------------------------------------------------------ gasback */

export function balanceFixture(id, at, { title = 'Three mixtures at equilibrium', w = 120, h = 64 } = {}) {
  return panelFixture('gasback', id, at, { clear: 42, title, w, h, cells: [{ dial: 'mix', name: 'Mixture', labels: ['Mixture 1', 'Mixture 2', 'Mixture 3'], x0: 3, x1: 66, y: 2, h: 6.6 }] });
}
export const balanceRead = f => gasAt(GAS.mixes[dialAt(f, 'mix') - 1]);
const balanceCounts = f => { const r = balanceRead(f); return [['CO', Math.round(r.co * 40)], ['Cl2', Math.max(1, Math.round(r.cl2 * 40))], ['COCl2', Math.round(r.cocl2 * 40)]]; };
const GAS_INK = { CO: '#8a96a6', Cl2: '#7c9a5a', COCl2: '#c98f3a' };
function paintBalance(ctx, f, state, b) {
  const F = frameOf(b); const r = balanceRead(f); const W = f.size.w;
  paintPanelCells(ctx, F, f);
  paintWindow(ctx, F, WIN);
  if (!b.bodies) paintCrowd(ctx, F, WIN, balanceCounts(f).flatMap(([s, n]) => Array.from({ length: n }, () => ({ color: GAS_INK[s], r: s === 'COCl2' ? 1.8 : 1.3, v: 7 }))), b.clock);
  paintKey(ctx, F, Object.keys(GAS_INK).map(s => ({ color: GAS_INK[s], f: s, label: `$\\ce{${s}}$` })), 3, 54, 40, b);
  const rows = GAS.mixes.map(gasAt);
  const X = [58, 73, 90, 108];
  [`$[\\ce{CO}]$`, `$[\\ce{Cl2}]$`, `$[\\ce{COCl2}]$`, 'Rate, $10^{-3}$'].forEach((t, i) => say(ctx, t, F.x(X[i]), F.y(17), F.size(2.2, 5.2), { align: 'center', color: INKS.dust, weight: 700, maxW: F.len(16) }));
  rows.forEach((m, i) => {
    const y = 26 + i * 9; const on = i === dialAt(f, 'mix') - 1; const ink = on ? INKS.amber : INKS.text;
    if (on) { ctx.fillStyle = 'rgba(229,155,36,0.14)'; ctx.fillRect(F.x(48), F.y(y - 3.8), F.len(W - 51), F.len(7.6)); }
    [m.co.toFixed(2), m.cl2.toFixed(2), m.cocl2.toFixed(2), (m.rate * 1000).toFixed(1)].forEach((t, k) => say(ctx, t, F.x(X[k]), F.y(y), F.size(2.6, 6), { align: 'center', color: ink, weight: 700 }));
  });
  say(ctx, `Concentrations in $${MOLAR}$, the same rate both ways`, F.x(83), F.y(56.6), F.size(2, 5), { align: 'center', color: INKS.text, maxW: F.len(70) });
}
registerFixture('gasback', {
  paint: paintBalance, live: () => true, tapZones: panelZones,
  dress3d: vesselDress(f => [{ key: 'mix', shape: 'tank', real: true, sealed: true, x: WIN.x + WIN.w / 2, y: WIN.y + WIN.h / 2 + 3, w: 32, d: 27, h: 13, sig: `mix${dialAt(f, 'mix')}`, contents: balanceCounts(f).map(([s, n]) => ({ f: s, phase: 'g', n })) }])
});

/* ------------------------------------------------------------------ enzyme */

const conc = S => (S === 'flood' ? 'flood' : String(S));
/** `mode` 'fill': how the rate levels as the places fill. 'read': four measured rates. 'rival': the same runs with a second molecule that sits in the same place. */
export function enzymeFixture(id, at, { title = 'An enzyme at work', mode = 'fill', w = 120, h = 64 } = {}) {
  const list = mode === 'fill' ? ENZYME.fill : ENZYME.read;
  const cells = [{ dial: 'S', name: 'Substrate', label: '$[\\ce{S}]$', lead: 8, labels: list.map(conc), x0: 2, x1: mode === 'rival' ? 58 : 66, y: 2, h: 6.6, gap: 0.8 }];
  if (mode === 'rival') cells.push({ dial: 'inh', name: 'Inhibitor', labels: ['No inhibitor', 'Inhibitor'], x0: 62, x1: w - 3, y: 2, h: 6.6 });
  return panelFixture('enzyme', id, at, { title, w, h, mode, cells });
}
export function enzymeRead(f) {
  const { mode } = f.props; const list = mode === 'fill' ? ENZYME.fill : ENZYME.read; const S = list[dialAt(f, 'S') - 1]; const blocked = mode === 'rival' && dialAt(f, 'inh') === 2;
  const K = blocked ? ENZYME.KMblocked : ENZYME.KM; const n = Math.round(ENZYME.sites * filled(S, K));
  return { S, blocked, K, list, v: speed(S, K), n, held: blocked ? Math.min(ENZYME.sites - n, S === 'flood' ? 0 : S > 5 ? 2 : 4) : 0 };
}
/** One enzyme: a folded lump of balls with a hollow on one side, in units of its own radius; turned by `a` about its middle. */
const LUMPS = [[-0.62, 0.1], [-0.4, -0.52], [-0.42, 0.6], [0.12, -0.78], [0.1, 0.78], [0.56, -0.56], [0.56, 0.58], [-0.1, 0.18], [-0.12, -0.2]];
const ENZ_R = 3.2;
const enzymeAt = (i, clock) => ({ x: WIN.x + 5.2 + (i % 3) * 12.4 + (i > 5 ? 6.2 : 0), y: WIN.y + 5.6 + Math.floor(i / 3) * 12.3, a: i * 1.9 + Math.sin(clock * 0.25 + i) * 0.35 });
const hollow = e => ({ x: e.x + Math.cos(e.a) * ENZ_R * 0.86, y: e.y + Math.sin(e.a) * ENZ_R * 0.86 });
const S_INK = INKS.amber; const I_INK = '#6f8fb0'; const E_INK = '#8c7a66';
function crowdOf(f, clock) {
  const r = enzymeRead(f); const free = r.S === 'flood' ? 26 : Math.min(26, Math.round(2 + r.S * (f.props.mode === 'fill' ? 0.24 : 0.9)));
  const out = [];
  for (let i = 0; i < ENZYME.sites; i++) {
    const e = enzymeAt(i, clock); const kind = i < r.n ? 'S' : i < r.n + r.held ? 'I' : null;
    LUMPS.forEach(([x, y], k) => out.push({ x: e.x + (x * Math.cos(e.a) - y * Math.sin(e.a)) * ENZ_R, y: e.y + (x * Math.sin(e.a) + y * Math.cos(e.a)) * ENZ_R, r: ENZ_R * (k > 6 ? 0.5 : 0.42), ink: E_INK, up: 0.5 + ((k % 3) - 1) * 0.03 }));
    if (kind) { const at = hollow(e); out.push({ ...at, r: 1.15, ink: kind === 'S' ? S_INK : I_INK, up: 0.5 }); }
  }
  const drift = (i, L, k) => { const v = (Math.sin(i * 91.7 + k * 17.3) * 0.5 + 0.5) * L * 2 + clock * (2.2 + (i % 5) * 0.5) * (k ? 1 : -1); const m = ((v % (2 * L)) + 2 * L) % (2 * L); return m <= L ? m : 2 * L - m; };
  for (let i = 0; i < free; i++) out.push({ x: WIN.x + 1.2 + drift(i, WIN.w - 2.4, 0), y: WIN.y + 1.2 + drift(i, WIN.h - 2.4, 1), r: 0.8, ink: S_INK, up: 0.86, free: true });
  if (r.blocked) for (let i = 0; i < 5; i++) out.push({ x: WIN.x + 1.2 + drift(i + 40, WIN.w - 2.4, 0), y: WIN.y + 1.2 + drift(i + 40, WIN.h - 2.4, 1), r: 0.8, ink: I_INK, up: 0.86, free: true });
  return out;
}
function paintEnzyme(ctx, f, state, b) {
  const F = frameOf(b); const r = enzymeRead(f); const W = f.size.w; const { mode } = f.props;
  paintPanelCells(ctx, F, f);
  paintWindow(ctx, F, WIN, b.bodies ? null : { color: '#a9bcc9', alpha: 0.16 });
  if (!b.bodies) for (const p of crowdOf(f, b.clock)) { ctx.fillStyle = p.ink; ctx.beginPath(); ctx.arc(F.x(p.x), F.y(p.y), Math.max(1.6, F.len(p.r)), 0, Math.PI * 2); ctx.fill(); }
  paintKey(ctx, F, [{ color: E_INK, label: 'enzyme' }, { color: S_INK, label: mode === 'rival' ? 'S' : 'substrate, S' }, ...(mode === 'rival' ? [{ color: I_INK, label: 'inhibitor' }] : [])], 4, 53.4, mode === 'rival' ? 42 : 40);
  say(ctx, `${r.n} of ${ENZYME.sites} places hold S`, F.x(22), F.y(59), F.size(2.2, 5.4), { align: 'center', color: INKS.text, weight: 700, maxW: F.len(40) });
  const xMax = mode === 'fill' ? 100 : 12; const ticks = mode === 'fill' ? [0, 25, 50, 75, 100] : [0, 2, 4, 6, 8, 10, 12];
  const runs = [{ K: ENZYME.KM, color: INKS.blue, on: !r.blocked }, ...(mode === 'rival' ? [{ K: ENZYME.KMblocked, color: '#b5694a', on: r.blocked }] : [])];
  const known = r.list.filter(S => S !== 'flood');
  paintGraph(ctx, F, {
    x: 56, y: 15, w: W - 60, h: 31, xr: [0, xMax], yr: [0, 14], xTicks: ticks, yTicks: [0, 4, 8, 12], xLabel: '$[\\ce{S}]$, $\\frac{\\text{mmol}}{\\text{L}}$', yLabel: 'Rate, $\\frac{\\mu\\text{mol}}{\\text{L}\\cdot\\text{s}}$', yLabelY: 12.2,
    curves: runs.filter(q => q.on).map(q => ({ pts: sample(S => speed(S, q.K), 0, xMax, 90), color: q.color })),
    points: [...runs.filter(q => q.on).flatMap(q => known.map(S => ({ x: S, y: speed(S, q.K), color: q.color, r: 0.8 }))), ...(r.S === 'flood' ? [] : [{ x: r.S, y: r.v, color: INKS.amber, r: 1.2 }])]
  });
  say(ctx, `Rate ${r.v.toFixed(1)}${r.S === 'flood' ? ' with S in flood' : ` at $[\\ce{S}] = ${r.S}$`}`, F.x(56 + (W - 60) / 2), F.y(58.6), F.size(2.6, 6), { align: 'center', color: INKS.amber, weight: 700, maxW: F.len(W - 58) });
}
registerFixture('enzyme', {
  paint: paintEnzyme, live: () => true, tapZones: panelZones,
  dress3d: drivenDress({
    read: () => [],
    windows: f => [{
      key: 'enzyme', x: WIN.x, y: WIN.y, w: WIN.w, h: WIN.h, view: 'top', shape: 'tank', height: 10, real: true, liquid: { level: 0.94, tint: '#a9bcc9' }, species: () => null, unitScale: 1,
      extra: ({ room, clock, scale }) => crowdOf(f, clock).map(p => ({ colour: p.ink, r: p.r * scale, pos: [(p.x - WIN.x - WIN.w / 2) * scale, room.floor + (room.top - room.floor) * p.up * 0.9, (p.y - WIN.y - WIN.h / 2) * scale], spin: 0 }))
    }]
  })
});
