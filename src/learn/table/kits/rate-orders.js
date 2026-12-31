/**
 * kits/rate-orders.js — the instruments of Quicklight's q7-orders (Rate Laws in the Lab), on the rate kit.
 *
 *   PLOT BENCH (`kinplot`)   a reaction in glass at the time picked, and its concentration readings as [A], ln[A] or 1/[A]. On the straight
 *                            plot the slope is printed. The dye reaction fades in its flask as it is used up.
 *   CLOCK (`clockrun`)       a colourless flask that turns blue at once when the last of the clock's reagent is gone; each run is a row.
 *   pH BENCH (`phbench`)     a beaker at the pH picked; each pH tested adds a point to a graph of log k against pH.
 *
 * Every figure is `engine/ratedata-orders.js`'s. At 3D On the glass, its liquid and its molecules are the 3D reaction kit's
 * (`vessel-dress.js`); the graphs and tables stay flat on the plate.
 */

import { registerFixture } from './rate-registry.js';
import { say, frameOf } from './matter-draw.js';
import { vesselDress } from './vessel-dress.js';
import { INKS, zonesOf, paintCells, cellDial, dialAt, paintGraph, paintWindow, paintCrowd, paintKey, mix } from './graph-draw.js';
import { PLOTS, planRun, concAfter, clockTime, CLOCK_MIXES, kSeen, PHS, THIO } from '../../engine/ratedata-orders.js';

const INK = { NOCl: '#c9a227', NO: '#6f8fb0', Cl2: '#7c9a5a', CO: '#8e8679', NO2: '#b5694a', CO2: '#d8d2c4', 'OH-': '#6f8fb0', 'H3O+': '#e59b24' };
const VIOLET = '#5b2a86';
const WATER = '#a9bcc9';
const BLUE_BLACK = '#1b2350';

/* ------------------------------------------------------------------ kinplot */

/**
 * `run`: { order, k, a0, tMax, every } as the planner takes it. `glass`: { kind: 'gas', a: ['NOCl', ...], out: [[species, per A]...], n } or
 * { kind: 'dye' }. `sci`: the power of ten the concentrations are printed in. `slope`: how the slope is written (`null` hides it).
 */
export function kinplotFixture(id, at, { title = 'Plot bench', run, species = 'A', glass, sci = 0, slope = null, ask = null, plots = [1, 2, 3], note = '', w = 120, h = 64 } = {}) {
  const times = planRun(run).pts.map(p => p.t);
  const names = [`$[\\ce{${species}}]$`, `$\\ln[\\ce{${species}}]$`, `$\\frac{1}{[\\ce{${species}}]}$`];
  return {
    id, kind: 'kinplot', label: title, at: { ...at }, size: { w, h }, noRun: true,
    dials: { plot: cellDial('Plot', ['[A]', 'ln[A]', '1/[A]']), t: cellDial('Time', times.map(t => `${t} s`)) },
    props: { title, run: { ...run }, species, glass, sci, slope, ask, plots, note, names, times, hidden: ['plot', 't'], hideLabel: true }
  };
}

const kinRows = f => [
  { dial: 'plot', labels: f.props.names, x0: 47, x1: f.size.w - 3, y: 2, h: 6.6 },
  { dial: 't', label: '$t$, s', lead: 8, labels: f.props.times.map(String), x0: 2, x1: 42, y: 2, h: 6.6, gap: 0.7 }
];
const KIN_WIN = { x: 4, y: 17, w: 36, h: 32 };

export function kinRead(f) {
  const r = f.props.run;
  const t = f.props.times[dialAt(f, 't') - 1] ?? 0;
  const a = concAfter(r.order, r.k, r.a0, t);
  return { t, a, left: a / r.a0, plot: dialAt(f, 'plot') - 1, plan: planRun(r) };
}

/** The molecules in the glass at the time picked: a share of `n` of each reactant left, the rest turned to product. */
function gasCounts(f) {
  const g = f.props.glass; const { left } = kinRead(f);
  const used = Math.round(g.n * (1 - left));
  return [...g.a.map(s => [s, g.n - used]), ...g.out.map(([s, per]) => [s, Math.round(used * per)])].filter(([, n]) => n > 0);
}

const sig = v => { const a = Math.abs(v); return a >= 100 ? v.toFixed(0) : a >= 10 ? v.toFixed(1) : a >= 1 ? v.toFixed(2) : v.toFixed(3); };

function paintKin(ctx, f, state, b) {
  const F = frameOf(b); const p = f.props; const r = kinRead(f);
  paintCells(ctx, F, f, kinRows(f));
  // The glass.
  const g = p.glass;
  if (g.kind === 'dye') {
    if (!b.bodies) { paintWindow(ctx, F, KIN_WIN, { color: mix(WATER, VIOLET, r.left), alpha: 0.35 + 0.6 * r.left, level: 0.8 }); paintCrowd(ctx, F, KIN_WIN, Array.from({ length: 12 }, () => ({ color: INK['OH-'], r: 0.9, y0: 0.22, v: 3 })), b.clock); }
    else paintWindow(ctx, F, KIN_WIN);
    paintKey(ctx, F, [{ color: VIOLET, label: 'dye' }, { color: INK['OH-'], f: 'OH-', label: '$\\ce{OH-}$' }], 5, 52.6, 34, b);
  } else {
    paintWindow(ctx, F, KIN_WIN);
    const counts = gasCounts(f);
    if (!b.bodies) paintCrowd(ctx, F, KIN_WIN, counts.flatMap(([s, n]) => Array.from({ length: n }, () => ({ color: INK[s], r: 1.25, v: 9 }))), b.clock);
    const all = [...g.a, ...g.out.map(o => o[0])];
    paintKey(ctx, F, all.map(s => ({ color: INK[s], f: s, label: `$\\ce{${s}}$` })), 3, 52.6, 40, b);
  }
  const conc = v => (p.sci ? `${(v / 10 ** p.sci).toFixed(2)} \\times 10^{${p.sci}}` : v.toFixed(v < 0.1 ? 3 : 2));
  say(ctx, `$[\\ce{${p.species}}] = ${conc(r.a)}\\,\\frac{\\text{mol}}{\\text{L}}$`, F.x(22), F.y(58), F.size(2.3, 5.8), { align: 'center', color: INKS.amber, weight: 700, maxW: F.len(40) });
  if (p.note) say(ctx, p.note, F.x(22), F.y(12.6), F.size(2.0, 5.2), { align: 'center', color: INKS.text, weight: 700, maxW: F.len(41) });

  // The graph: readings up to the last one taken, and a straightedge from the first to the last.
  const of = v => (r.plot === 0 && p.sci ? v / 10 ** p.sci : PLOTS[r.plot].of(v));
  const pts = r.plan.pts.map(q => [q.t, of(q.a)]);
  let lo = Math.min(...pts.map(q => q[1])); let hi = Math.max(...pts.map(q => q[1])); const pad = (hi - lo) * 0.16; lo -= pad; hi += pad;
  const end = p.ask || p.run.tMax;
  const sl = r.plot === r.plan.straight;
  const yTicks = [pts[0], pts[pts.length - 1]].map(q => [q[1], sig(q[1])]);
  paintGraph(ctx, F, {
    x: 60, y: 16, w: f.size.w - 65, h: 36, xr: [0, end * 1.04], yr: [lo, hi],
    xTicks: r.plan.pts.map(q => q.t), yTicks, xLabel: 'Time, s',
    yLabel: `${p.names[r.plot]}${r.plot === 0 && p.sci ? `, $10^{${p.sci}}\\,\\frac{\\text{mol}}{\\text{L}}$` : r.plot === 0 ? ', $\\frac{\\text{mol}}{\\text{L}}$' : r.plot === 2 ? ', $\\frac{\\text{L}}{\\text{mol}}$' : ''}`, yLabelY: 13.4,
    curves: [{ pts: [pts[0], pts[pts.length - 1]], color: INKS.amber, dash: true, lw: 0.3 }],
    points: pts.map(q => ({ x: q[0], y: q[1], color: q[0] === r.t ? INKS.amber : INKS.text, r: q[0] === r.t ? 1.05 : 0.75 }))
  });
  if (sl && p.slope) say(ctx, p.slope, F.x(f.size.w - 7), F.y(p.run.order === 2 ? 48.5 : 19.6), F.size(2.1, 5.4), { align: 'right', color: INKS.amber, weight: 700, maxW: F.len(46) });
}

function kinVessels(f) {
  const g = f.props.glass; const r = kinRead(f);
  if (g.kind === 'dye') {
    return [{ key: 'dye', shape: 'flask', real: true, x: KIN_WIN.x + KIN_WIN.w / 2, y: KIN_WIN.y + KIN_WIN.h - 11, w: 24, d: 24, h: 21, sig: 'dye', contents: [{ f: 'OH-', phase: 'aq', n: 8 }], liquid: { level: 0.55, tint: mix(WATER, VIOLET, Math.min(1, r.left * 1.1)), deep: r.left > 0.06 } }];
  }
  return [{ key: 'gas', shape: 'tank', real: true, x: KIN_WIN.x + KIN_WIN.w / 2, y: KIN_WIN.y + KIN_WIN.h / 2 + 3, w: KIN_WIN.w - 3, d: KIN_WIN.h - 9, h: 12, sealed: true, sig: 'gas', tempC: g.tempC ?? 200, contents: gasCounts(f).map(([s, n]) => ({ f: s, phase: 'g', n })), solvent: false }];
}

registerFixture('kinplot', { paint: paintKin, live: () => true, tapZones: f => zonesOf(kinRows(f)), dress3d: vesselDress(kinVessels) });

/* ------------------------------------------------------------------ clockrun */

/** `mixes`: which rows of CLOCK_MIXES stand on the bench (by index). `table: false` shows one run with the reagent's figure instead of a log. */
export function clockFixture(id, at, { title = 'Clock reaction', mixes = [0], table = true, w = 120, h = 52 } = {}) {
  return {
    id, kind: 'clockrun', label: title, at: { ...at }, size: { w, h }, runLabel: 'Mix',
    dials: mixes.length < 2 ? {} : { mix: cellDial('Mixture', mixes.map((_, i) => `Mix ${i + 1}`)) },
    props: { title, mixes: mixes.slice(), table, done: {}, runs: 0, hidden: mixes.length < 2 ? [] : ['mix'], hideLabel: true, runRect: { x0: 18.5, x1: 29.5, y0: h - 6.4, y1: h - 1.6 } }
  };
}

const clockRows = f => (f.props.mixes.length > 1 ? [{ dial: 'mix', labels: f.props.mixes.map((_, i) => `Mix ${i + 1}`), x0: 3, x1: 46, y: 2, h: 6.4 }] : []);
const CLOCK_WIN = { x: 10, y: 12, w: 28, h: 26 };
export const clockRead = f => { const i = dialAt(f, 'mix') - 1; const m = CLOCK_MIXES[f.props.mixes[i] ?? 0]; const s = clockTime(m); return { i, mix: m, s, done: f.props.done[i] != null }; };

function paintClock(ctx, f, state, b) {
  const F = frameOf(b); const p = f.props; const r = clockRead(f); const H = f.size.h;
  paintCells(ctx, F, f, clockRows(f));
  if (b.bodies) paintWindow(ctx, F, CLOCK_WIN);
  else paintWindow(ctx, F, CLOCK_WIN, { color: r.done ? BLUE_BLACK : WATER, alpha: r.done ? 0.95 : 0.4, level: 0.8 });
  say(ctx, r.done ? `Blue after ${r.s.toFixed(0)} s` : 'Not mixed yet', F.x(24), F.y(H - 9.6), F.size(2.4, 5.8), { align: 'center', color: r.done ? INKS.amber : INKS.text, weight: 700, maxW: F.len(44) });
  if (!p.table) {
    const lines = ['$\\ce{H2O2 + 2 I- + 2 H+ -> I2 + 2 H2O}$', '$\\ce{I2 + 2 S2O3^{2-} -> 2 I- + S4O6^{2-}}$', `At the start: $[\\ce{S2O3^{2-}}] = ${THIO.toFixed(4)}\\,\\frac{\\text{mol}}{\\text{L}}$`, 'Blue: the last $\\ce{S2O3^{2-}}$ is gone'];
    lines.forEach((t, i) => say(ctx, t, F.x(52), F.y(12 + i * 9.4), F.size(2.6, 6), { color: i === 2 ? INKS.amber : INKS.text, weight: 700, maxW: F.len(f.size.w - 55) }));
    return;
  }
  const cols = ['Mix', '$[\\ce{I-}]$', '$[\\ce{H2O2}]$', '$[\\ce{H+}]$', 'Time, s']; const x = [54, 67, 82, 97, 111];
  cols.forEach((c, i) => say(ctx, c, F.x(x[i]), F.y(6), F.size(2.1, 5.2), { align: 'center', color: INKS.dust, weight: 700 }));
  ctx.strokeStyle = INKS.dust; ctx.beginPath(); ctx.moveTo(F.x(49), F.y(9)); ctx.lineTo(F.x(f.size.w - 2), F.y(9)); ctx.stroke();
  const step = Math.min(8.6, (H - 14) / p.mixes.length);
  p.mixes.forEach((mi, i) => {
    const m = CLOCK_MIXES[mi]; const y = 13.6 + i * step; const got = p.done[i] != null;
    if (i === r.i && p.mixes.length > 1) { ctx.fillStyle = 'rgba(229,155,36,0.12)'; ctx.fillRect(F.x(49), F.y(y - step / 2), F.len(f.size.w - 51), F.len(step)); }
    [`${i + 1}`, m.i.toFixed(3), m.p.toFixed(3), m.h.toFixed(2), got ? clockTime(m).toFixed(0) : '?'].forEach((t, c) => say(ctx, t, F.x(x[c]), F.y(y), F.size(2.2, 5.4), { align: 'center', color: c === 4 ? INKS.amber : INKS.text, weight: c === 4 ? 700 : 500 }));
  });
}

function clockVessels(f) {
  const r = clockRead(f);
  return [{ key: 'clock', shape: 'beaker', real: true, x: CLOCK_WIN.x + CLOCK_WIN.w / 2, y: CLOCK_WIN.y + CLOCK_WIN.h - 10.5, w: 20, d: 20, h: 16, sig: 'clock', contents: r.done ? [{ f: 'I-', phase: 'aq', n: 4 }, { f: 'I2', phase: 'aq', n: 3 }] : [{ f: 'I-', phase: 'aq', n: 5 }, { f: 'H2O2', phase: 'aq', n: 4 }, { f: 'S2O3 2-', phase: 'aq', n: 2 }], solvent: { n: 6 }, liquid: { level: 0.66, tint: r.done ? BLUE_BLACK : WATER, deep: r.done } }];
}

registerFixture('clockrun', {
  paint: paintClock,
  tapZones: f => zonesOf(clockRows(f)),
  run: (state, fid) => { const f = state.fixtures[fid]; const r = clockRead(f); f.props.done = { ...f.props.done, [r.i]: r.s }; f.props.runs = Object.keys(f.props.done).length; f.props.ran = true; return { ok: true }; },
  dress3d: vesselDress(clockVessels)
});

/* ------------------------------------------------------------------ phbench */

/** `rates`: { k0, kH } for `kSeen`; `from`: the pH values the beaker can be set to. `known`: every point already plotted (a finished graph). */
export function phbenchFixture(id, at, { title = 'Rate and pH', rates, phs = PHS, known = false, name = '', yr = [-10, -2], w = 120, h = 64 } = {}) {
  return {
    id, kind: 'phbench', label: title, at: { ...at }, size: { w, h }, ...(known ? { noRun: true } : { runLabel: 'Measure' }),
    dials: known ? {} : { ph: cellDial('pH', phs.map(String)) },
    props: { title, rates: { ...rates }, phs: phs.slice(), known, name, yr, seen: known ? phs.map((_, i) => i) : [], hidden: ['ph'], hideLabel: true, ...(known ? {} : { runRect: { x0: 15.5, x1: 32.5, y0: h - 6.4, y1: h - 1.6 } }) }
  };
}

const phRows = f => (f.props.known ? [] : [{ dial: 'ph', label: 'pH', lead: 7, labels: f.props.phs.map(String), x0: 2, x1: 46, y: 2, h: 6.4, gap: 0.7 }]);
const PH_WIN = { x: 8, y: 15, w: 32, h: 30 };
export const phRead = f => { const i = f.props.known ? 0 : dialAt(f, 'ph') - 1; const pH = f.props.phs[i]; return { i, pH, k: kSeen(f.props.rates, pH), done: f.props.seen.includes(i) }; };
const sciK = v => { const e = Math.floor(Math.log10(v) + 1e-9); return `${(v / 10 ** e).toFixed(1)} \\times 10^{${e}}`; };

function paintPh(ctx, f, state, b) {
  const F = frameOf(b); const p = f.props; const r = phRead(f); const H = f.size.h;
  paintCells(ctx, F, f, phRows(f));
  const gx = p.known ? 16 : 62;
  if (!p.known) {
    if (b.bodies) paintWindow(ctx, F, PH_WIN);
    else { paintWindow(ctx, F, PH_WIN, { color: WATER, alpha: 0.4, level: 0.8 }); paintCrowd(ctx, F, PH_WIN, Array.from({ length: Math.max(1, 13 - 2 * r.pH) }, () => ({ color: INK['H3O+'], r: 1.1, y0: 0.22, v: 4 })), b.clock); }
    paintKey(ctx, F, [{ color: INK['H3O+'], f: 'H3O+', label: '$\\ce{H3O+}$' }], 17, 48.6, 18, b);
    say(ctx, r.done ? `$k_{\\text{obs}} = ${sciK(r.k)}\\text{ s}^{-1}$` : 'Not measured yet', F.x(24), F.y(H - 10), F.size(2.3, 5.8), { align: 'center', color: r.done ? INKS.amber : INKS.text, weight: 700, maxW: F.len(44) });
  }
  const pts = p.phs.map((v, i) => ({ i, x: v, y: Math.log10(kSeen(p.rates, v)) })).filter(q => p.seen.includes(q.i));
  const yTicks = []; for (let v = p.yr[0] + 1; v < p.yr[1]; v++) yTicks.push(v);
  paintGraph(ctx, F, {
    x: gx, y: 9, w: f.size.w - gx - 5, h: H - 18, xr: [p.phs[0] - 0.5, p.phs[p.phs.length - 1] + 0.5], yr: p.yr, xTicks: p.phs, yTicks, xLabel: 'pH', yLabel: '$\\log k_{\\text{obs}}$', yLabelY: 6,
    curves: pts.length > 1 ? [{ pts: pts.map(q => [q.x, q.y]), color: INKS.blue }] : [],
    points: pts.map(q => ({ x: q.x, y: q.y, color: !p.known && q.i === r.i ? INKS.amber : INKS.text, r: 0.95 }))
  });
}

/** Two times fewer H₃O⁺ in the glass for each step up in pH, not ten: ten would leave none to see (the Tour says so). */
function phVessels(f) {
  if (f.props.known) return [];
  const r = phRead(f);
  return [{ key: 'ph', shape: 'beaker', real: true, x: PH_WIN.x + PH_WIN.w / 2, y: PH_WIN.y + PH_WIN.h - 12, w: 22, d: 22, h: 17, sig: 'ph', contents: [{ f: 'H3O+', phase: 'aq', n: Math.max(1, 13 - 2 * r.pH) }], solvent: { n: 9 }, liquid: { level: 0.66 } }];
}

registerFixture('phbench', {
  paint: paintPh, live: f => !f.props.known,
  tapZones: f => zonesOf(phRows(f)),
  run: (state, fid) => { const f = state.fixtures[fid]; const r = phRead(f); if (!f.props.seen.includes(r.i)) f.props.seen = [...f.props.seen, r.i].sort((a, z) => a - z); f.props.ran = true; return { ok: true }; },
  dress3d: vesselDress(phVessels)
});
