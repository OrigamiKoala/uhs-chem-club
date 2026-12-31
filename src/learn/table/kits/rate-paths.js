/**
 * kits/rate-paths.js — the instruments of Quicklight's q9-paths (Competing Reactions), on the rate kit.
 *
 *   RACE (`race`)            one reactant turning into two products at once in a sealed box of gas, at the time (or temperature) picked.
 *   TWO HILLS (`twohills`)   one reactant between two barriers: the energy profile either way from it, and what a flask holds after a run.
 *   CHAIN (`chainrun`)       A to B to C: the sample at the time picked, beside its three curves (a reaction, or a decay chain).
 *   MEETING (`meeting`)      two molecules brought together six ways round; which of the six react.
 *   BOND WELL (`bondwell`)   the energy of a C–H or a C–D bond: its lowest level, and the climb from there to the top of the barrier.
 *
 * Every figure is `engine/ratedata-paths.js`'s. At 3D On the glass and the molecules are the 3D reaction kit's; graphs stay flat.
 */

import { registerFixture } from './rate-registry.js';
import { say, frameOf } from './matter-draw.js';
import { vesselDress } from './vessel-dress.js';
import { drivenDress } from './vessel-drive.js';
import { molecule } from '../../engine/molecules3d.js';
import { INKS, zonesOf, paintCells, cellDial, dialAt, paintGraph, paintWindow, paintCrowd, paintKey, sample } from './graph-draw.js';
import { BED, bedAt, BED_TIMES, HILLS, COLD, HOT, chainAt, STEPS, DECAY, DECAY_K, MEETINGS, ZPE, SOLVENTS } from '../../engine/ratedata-paths.js';

const A_INK = '#f0a030';
const B_INK = '#6f8fb0';
const C_INK = '#7c9a5a';
const WIN = { x: 4, y: 17, w: 36, h: 32 };
const pct = v => (v < 0.005 ? '<1' : (v * 100).toFixed(0));

/* ------------------------------------------------------------------ race */

const RACE_INK = { C2H5OH: A_INK, C2H4: C_INK, H2O: '#8fb0c9', CH3CHO: '#b5694a', H2: '#d8d2c4' };

/** `Ts`: the temperatures to pick from. With one temperature the time is picked; with more, each run is shown at its end. */
export function raceFixture(id, at, { title = 'Two products', Ts = [BED.T0], w = 120, h = 64 } = {}) {
  const byT = Ts.length > 1;
  const labels = byT ? Ts.map(T => `${T} K`) : BED_TIMES.map(t => `${t}`);
  return { id, kind: 'race', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: { pick: cellDial(byT ? 'Temperature' : 'Time', labels) }, props: { title, Ts: Ts.slice(), byT, labels, hidden: ['pick'], hideLabel: true } };
}
const raceRows = f => [{ dial: 'pick', label: f.props.byT ? 'Bed at' : '$t$, s', lead: 9, labels: f.props.labels, x0: 2, x1: 46, y: 2, h: 6.6, gap: 0.8 }];
export function raceRead(f) {
  const i = dialAt(f, 'pick') - 1;
  const T = f.props.byT ? f.props.Ts[i] : f.props.Ts[0];
  const t = f.props.byT ? BED_TIMES[BED_TIMES.length - 1] : BED_TIMES[i];
  return { T, t, ...bedAt(T, t) };
}
function raceCounts(f) {
  const r = raceRead(f);
  const used = Math.round(BED.n * (1 - r.a)); const ethene = Math.round((used * r.ratio) / (1 + r.ratio));
  return [['C2H5OH', BED.n - used], ['C2H4', ethene], ['H2O', ethene], ['CH3CHO', used - ethene], ['H2', used - ethene]].filter(([, n]) => n > 0);
}
const RACE_NAMES = [['C2H5OH', 'ethanol'], ['C2H4', 'ethene'], ['CH3CHO', 'ethanal']];

function paintRace(ctx, f, state, b) {
  const F = frameOf(b); const r = raceRead(f); const W = f.size.w;
  paintCells(ctx, F, f, raceRows(f));
  paintWindow(ctx, F, WIN);
  if (!b.bodies) paintCrowd(ctx, F, WIN, raceCounts(f).flatMap(([s, n]) => Array.from({ length: n }, () => ({ color: RACE_INK[s], r: s === 'H2' || s === 'H2O' ? 0.85 : 1.4, v: 8 }))), b.clock);
  paintKey(ctx, F, [{ color: RACE_INK.C2H4, f: 'C2H4', label: '$\\ce{C2H4}$' }, { color: RACE_INK.CH3CHO, f: 'CH3CHO', label: '$\\ce{CH3CHO}$' }], 5, 52, 36, b);
  const curve = key => sample(t => bedAt(r.T, t)[key], 0, 300, 80);
  const tint = [A_INK, C_INK, '#b5694a'];
  const cols = ['a', 'ethene', 'ethanal'];
  paintGraph(ctx, F, {
    x: 58, y: 9, w: W - 62, h: 29, xr: [0, 300], yr: [0, 1.05], xTicks: [0, 100, 200, 300], yTicks: [0, 0.5, 1], xLabel: 'Time, s', yLabel: 'Concentration, $\\frac{\\text{mol}}{\\text{L}}$', yLabelY: 6,
    curves: cols.map((k, i) => ({ pts: curve(k), color: tint[i] })),
    vlines: f.props.byT ? [] : [{ x: r.t, color: INKS.amber }],
    points: cols.map((k, i) => ({ x: r.t, y: r[k], color: tint[i], r: 0.95 }))
  });
  RACE_NAMES.forEach(([s, name], i) => {
    const x = 60 + i * 19.5;
    say(ctx, name, F.x(x + 8), F.y(50.6), F.size(2.1, 5.2), { align: 'center', color: tint[i], weight: 700, maxW: F.len(18.5) });
    say(ctx, r[cols[i]].toFixed(2), F.x(x + 8), F.y(55.6), F.size(2.8, 6.4), { align: 'center', color: INKS.text, weight: 700 });
  });
  say(ctx, `At ${r.t} s`, F.x(22), F.y(57.6), F.size(2.2, 5.4), { align: 'center', color: INKS.text, weight: 700 });
}
registerFixture('race', {
  paint: paintRace, live: () => true, tapZones: f => zonesOf(raceRows(f)),
  dress3d: vesselDress(f => [{ key: 'bed', shape: 'tank', real: true, x: WIN.x + WIN.w / 2, y: WIN.y + WIN.h / 2 + 3, w: WIN.w - 3, d: WIN.h - 9, h: 12, sealed: true, sig: 'bed', tempC: raceRead(f).T - 273, contents: raceCounts(f).map(([s, n]) => ({ f: s, phase: 'g', n })), solvent: false }])
});

/* ------------------------------------------------------------------ twohills */

/** `mode` 'yield': the same hills, and what a cold and a hot flask hold after six hours. 'solvent': two solvents, two sets of barriers. */
export function twohillsFixture(id, at, { title = 'Two hills', mode = 'yield', w = 120, h = 64 } = {}) {
  const labels = mode === 'yield' ? ['300 K for 6 h', '400 K for 6 h'] : ['First solvent', 'New solvent'];
  return { id, kind: 'twohills', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: { view: cellDial('Run', labels) }, props: { title, mode, labels, seen: 0, hidden: ['view'], hideLabel: true } };
}
const hillRows = f => [{ dial: 'view', labels: f.props.labels, x0: f.props.mode === 'yield' ? 3 : 30, x1: f.props.mode === 'yield' ? 62 : 90, y: 2, h: 6.6 }];
const HILL_X = [0.08, 0.29, 0.5, 0.71, 0.92];
function hillCurve(E) {
  const at = x => {
    if (x <= HILL_X[0]) return E[0]; if (x >= HILL_X[4]) return E[4];
    const i = HILL_X.findIndex((v, k) => x >= v && x <= HILL_X[k + 1]);
    const u = (x - HILL_X[i]) / (HILL_X[i + 1] - HILL_X[i]);
    return E[i] + (E[i + 1] - E[i]) * (0.5 - 0.5 * Math.cos(Math.PI * u));
  };
  return sample(at, 0, 1, 120);
}
const hillCounts = m => { const n = 24; const b = Math.round(n * m.b); const c = Math.round(n * m.c); return { a: Math.max(0, n - b - c), b, c }; };

function paintHills(ctx, f, state, b) {
  const F = frameOf(b); const W = f.size.w; const H = f.size.h; const yields = f.props.mode === 'yield'; const v = dialAt(f, 'view');
  paintCells(ctx, F, f, hillRows(f));
  const s = v === 1 ? SOLVENTS.old : SOLVENTS.new;
  const E = yields ? [HILLS.b, HILLS.tsB, 0, HILLS.tsC, HILLS.c] : [HILLS.b, s.b, 0, s.c, HILLS.c];
  const gx = yields ? 58 : 16;
  const g = { x: gx, y: 14, w: W - gx - 4, h: H - 22 };
  const { toX, toY } = paintGraph(ctx, F, { ...g, xr: [0, 1], yr: [-62, 130], yTicks: [0, 50, 100], yLabel: 'Energy, $\\frac{\\text{kJ}}{\\text{mol}}$', yLabelY: 11.6, curves: [{ pts: hillCurve(E), color: INKS.blue, lw: 0.5 }] });
  ['B', '', 'A', '', 'C'].forEach((t, i) => { if (t) say(ctx, `$\\ce{${t}}$`, F.x(toX(HILL_X[i])), F.y(toY(E[i]) + 3.4), F.size(2.6, 6.2), { align: 'center', color: [B_INK, '', A_INK, '', C_INK][i], weight: 700 }); });
  for (const i of [1, 3]) say(ctx, `${E[i]}`, F.x(toX(HILL_X[i])), F.y(toY(E[i]) - 2.4), F.size(2.4, 5.8), { align: 'center', color: INKS.amber, weight: 700 });
  if (!yields) { say(ctx, 'Barriers from $\\ce{A}$, both products at 298 K', F.x(W / 2), F.y(H - 3.6), F.size(2.1, 5.2), { align: 'center', color: INKS.text, weight: 700 }); return; }
  const mix = v === 1 ? COLD : HOT;
  paintWindow(ctx, F, WIN);
  const n = hillCounts(mix);
  // The dots are drawn at 3D On too when the 3D kit asks for them (`vessel-drive.js` reads the painter), never on the plate under the glass.
  if (!b.bodies) paintCrowd(ctx, F, WIN, [...Array(n.a).fill(A_INK), ...Array(n.b).fill(B_INK), ...Array(n.c).fill(C_INK)].map(color => ({ color, r: 1.25, v: v === 1 ? 5 : 9 })), b.clock);
  say(ctx, `$\\ce{B}$ ${pct(mix.b)}%, $\\ce{C}$ ${pct(mix.c)}%`, F.x(22), F.y(52.6), F.size(2.5, 6), { align: 'center', color: INKS.amber, weight: 700, maxW: F.len(40) });
  say(ctx, `$\\ce{A}$ ${pct(mix.a)}%`, F.x(22), F.y(57.4), F.size(2.2, 5.4), { align: 'center', color: INKS.text, weight: 700 });
}
const glassWindow = (key, height, more = {}) => f => (more.when && !more.when(f) ? [] : [{ key, x: WIN.x, y: WIN.y, w: WIN.w, h: WIN.h, view: 'top', shape: 'tank', height, real: true, sealed: true, dotScale: 1, ...more.win }]);
registerFixture('twohills', { paint: paintHills, live: f => f.props.mode === 'yield', tapZones: f => zonesOf(hillRows(f)), dress3d: drivenDress({ windows: glassWindow('hills', 8, { when: f => f.props.mode === 'yield' }) }) });

/* ------------------------------------------------------------------ chainrun */

const CHAINS = {
  steps: { k1: STEPS.k1, k2: STEPS.k2, times: STEPS.times, unit: 's', names: ['A', 'B', 'C'], n: 24 },
  decay: { k1: DECAY_K.k1, k2: DECAY_K.k2, times: DECAY.times, unit: 'd', names: ['^{210}Bi', '^{210}Po', '^{206}Pb'], n: 40 }
};
export function chainFixture(id, at, { title = 'One feeds the next', chain = 'steps', w = 120, h = 64 } = {}) {
  const c = CHAINS[chain];
  return { id, kind: 'chainrun', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: { t: cellDial('Time', c.times.map(t => `${t} ${c.unit}`)) }, props: { title, chain, hidden: ['t'], hideLabel: true } };
}
const chainRows = f => { const c = CHAINS[f.props.chain]; return [{ dial: 't', label: `$t$, ${c.unit}`, lead: 8, labels: c.times.map(String), x0: 2, x1: 50, y: 2, h: 6.6, gap: 0.8 }]; };
export const chainRead = f => { const c = CHAINS[f.props.chain]; const t = c.times[dialAt(f, 't') - 1]; return { t, chain: c, ...chainAt(c.k1, c.k2, t) }; };

function paintChain(ctx, f, state, b) {
  const F = frameOf(b); const r = chainRead(f); const c = r.chain; const W = f.size.w; const H = f.size.h; const solid = f.props.chain === 'decay';
  paintCells(ctx, F, f, chainRows(f));
  paintWindow(ctx, F, WIN);
  if (!b.bodies) {
    const na = Math.round(c.n * r.a); const nc = Math.min(c.n - na, Math.round(c.n * r.c));
    const ink = i => (i < na ? A_INK : i < c.n - nc ? B_INK : C_INK);
    if (!solid) paintCrowd(ctx, F, WIN, Array.from({ length: c.n }, (_, i) => ({ color: ink(i), r: 1.25, v: 6 })), b.clock);
    else {
      // A solid sample: its atoms hold their places, and each one changes where it sits.
      for (let i = 0; i < c.n; i++) {
        const slot = (i * 17) % c.n;
        ctx.fillStyle = ink(i); ctx.beginPath(); ctx.arc(F.x(WIN.x + 3.4 + (slot % 8) * 4.17), F.y(WIN.y + 4 + Math.floor(slot / 8) * 6.5), Math.max(2, F.len(1.75)), 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  const inks = [A_INK, B_INK, C_INK];
  paintKey(ctx, F, c.names.map((s, i) => ({ color: inks[i], label: `$\\ce{${s}}$` })), 3, 52.4, 40);
  const end = c.times[c.times.length - 1];
  const top = solid ? 'Share of the atoms' : 'Share of the particles';
  paintGraph(ctx, F, {
    x: 60, y: 14, w: W - 64, h: H - 26, xr: [0, end], yr: [0, 1.05], xTicks: c.times.filter(t => t !== 5), yTicks: [0, 0.5, 1], xLabel: solid ? 'Time, days' : 'Time, s', yLabel: top, yLabelY: 11.6,
    curves: ['a', 'b', 'c'].map((k, i) => ({ pts: sample(t => chainAt(c.k1, c.k2, t)[k], 0, end, 120), color: inks[i] })),
    vlines: [{ x: r.t, color: INKS.amber }],
    points: ['a', 'b', 'c'].map((k, i) => ({ x: r.t, y: r[k], color: inks[i], r: 0.95 }))
  });
  if (solid) say(ctx, `Half-lives: $\\ce{^{210}Bi}$ ${DECAY.h1} d, $\\ce{^{210}Po}$ ${DECAY.h2} d`, F.x(W - 4), F.y(5.4), F.size(2.2, 5.4), { align: 'right', color: INKS.amber, weight: 700, maxW: F.len(62) });
  else say(ctx, '$\\ce{A -> B -> C}$', F.x(W - 4), F.y(5.4), F.size(2.6, 6), { align: 'right', color: INKS.amber, weight: 700 });
}
registerFixture('chainrun', {
  paint: paintChain, live: f => f.props.chain === 'steps', tapZones: f => zonesOf(chainRows(f)),
  dress3d: drivenDress({ windows: f => (f.props.chain === 'decay' ? [{ key: 'dish', x: WIN.x, y: WIN.y, w: WIN.w, h: WIN.h, view: 'top', shape: 'tank', height: 5, real: true, floorDots: () => true, dotScale: 1 }] : glassWindow('chain', 8)(f)) })
});

/* ------------------------------------------------------------------ meeting */

const PAIRS = {
  k: { name: '$\\ce{K + Br2}$', still: 'Br2', comes: 'K', made: ['KBr', 'Br'] },
  no2: { name: '$\\ce{NO2 + NO2}$', still: 'NO2', comes: 'NO2', made: ['O2', 'NO', 'NO'] },
  ethene: { name: '$\\ce{H2 + C2H4}$', still: 'C2H4', comes: 'H2', made: ['C2H6'] }
};
const PAIR_IDS = MEETINGS.map(m => m.id);
export function meetingFixture(id, at, { title = 'Six ways to meet', w = 120, h = 56 } = {}) {
  return { id, kind: 'meeting', label: title, at: { ...at }, size: { w, h }, runLabel: 'Try all six', dials: { pair: cellDial('Reaction', ['NO2 + NO2', 'H2 + C2H4', 'K + Br2']) }, props: { title, tried: [], hidden: ['pair'], hideLabel: true, runRect: { x0: 3, x1: 27, y0: h - 6.4, y1: h - 1.6 } } };
}
const meetRows = f => [{ dial: 'pair', labels: PAIR_IDS.map(k => PAIRS[k].name), x0: 3, x1: f.size.w - 3, y: 2, h: 6.6 }];
export const meetRead = f => { const m = MEETINGS[dialAt(f, 'pair') - 1]; return { m, pair: PAIRS[m.id], tried: f.props.tried.includes(m.id) }; };

const qAxis = (x, y, z, a) => { const s = Math.sin(a / 2); return [x * s, y * s, z * s, Math.cos(a / 2)]; };
const qMul = (p, q) => [p[3] * q[0] + p[0] * q[3] + p[1] * q[2] - p[2] * q[1], p[3] * q[1] - p[0] * q[2] + p[1] * q[3] + p[2] * q[0], p[3] * q[2] + p[0] * q[1] - p[1] * q[0] + p[2] * q[3], p[3] * q[3] - p[0] * q[0] - p[1] * q[1] - p[2] * q[2]];
const qTurn = (q, [x, y, z]) => { const [a, b, c, w] = q; const tx = 2 * (b * z - c * y); const ty = 2 * (c * x - a * z); const tz = 2 * (a * y - b * x); return [x + w * tx + b * tz - c * ty, y + w * ty + c * tx - a * tz, z + w * tz + a * ty - b * tx]; };
/** Turns a molecule built in the xy plane so it lies flat on the picture (x across, z down the picture), then turns it by `a` in it. */
const flat = a => qMul(qAxis(0, 1, 0, a), qAxis(1, 0, 0, Math.PI / 2));
const ease = u => { const v = Math.max(0, Math.min(1, u)); return v * v * (3 - 2 * v); };

/**
 * The molecules of one approach at progress `u` (0 to 1; they meet at 0.45), in ångström from the window's middle: x across, z down the
 * picture. One molecule waits; the other comes in from the side the approach names, turned the way it names.
 */
export function meetScene(id, way, u) {
  const { still, comes, made } = PAIRS[id]; const works = MEETINGS.find(m => m.id === id).ways[way] === 1;
  const from = (way * Math.PI) / 3; const touch = id === 'k' ? 3.0 : 3.3;
  // How the arriving molecule is turned: an NO₂ either leads with an oxygen or not, an H₂ either lies along both carbons or comes end on.
  let dir = from; let turnIn = from; let turnStill = 0;
  if (id === 'no2') { dir = 0; turnStill = 0; turnIn = works ? Math.PI : (way * Math.PI) / 3 + Math.PI / 2; }
  if (id === 'ethene') { dir = way === 2 ? Math.PI / 2 : way * (Math.PI / 3); turnIn = way === 2 ? 0 : dir; }
  const far = Math.min(8.5, 4.4 / Math.max(0.01, Math.abs(Math.sin(dir)))); // from the edge of the window, whichever side it comes from
  const d = u < 0.45 ? far - (far - touch) * ease(u / 0.45) : touch;
  if (u < 0.45 || !works) {
    const back = u < 0.45 ? 0 : (far - touch) * ease((u - 0.45) / 0.55);
    return [{ key: still, at: [0, 0], quat: flat(turnStill) }, { key: comes, at: [(d + back) * Math.cos(dir), -(d + back) * Math.sin(dir)], quat: flat(turnIn) }];
  }
  const out = ease((u - 0.45) / 0.55) * 2.6;
  return made.map((key, i) => { const a = dir + (i * 2 * Math.PI) / made.length; const r = made.length === 1 ? 0 : 1.6 + out; return { key, at: [r * Math.cos(a), -r * Math.sin(a)], quat: flat(a) }; });
}
const MEET_WIN = { x: 3, y: 15, w: 70, h: 33 };
const MEET_UNIT = 2.8; // fixture units to an ångström
const WAY_S = 2.4;
const meetNow = (f, clock) => { const r = meetRead(f); if (!r.tried) return { ...r, way: 0, u: 0 }; const t = clock / WAY_S; return { ...r, way: Math.floor(t) % 6, u: Math.min(1, (t % 1) * 1.12) }; };

function paintMeeting(ctx, f, state, b) {
  const F = frameOf(b); const now = meetNow(f, b.clock); const cx = MEET_WIN.x + MEET_WIN.w / 2; const cy = MEET_WIN.y + MEET_WIN.h / 2;
  paintCells(ctx, F, f, meetRows(f));
  paintWindow(ctx, F, MEET_WIN);
  if (!b.bodies) {
    for (const m of meetScene(now.m.id, now.way, now.u)) {
      const mol = molecule(m.key);
      const pts = mol.atoms.map(a => { const [x, y, z] = qTurn(m.quat, [a.x, a.y, a.z]); return { x: cx + (m.at[0] + x) * MEET_UNIT, y: cy + (m.at[1] + z) * MEET_UNIT, up: y, r: a.r * MEET_UNIT * 1.25, c: a.colour }; });
      ctx.strokeStyle = '#a49c8c'; ctx.lineWidth = Math.max(2, F.len(0.45));
      for (const [i, j] of mol.bonds) { ctx.beginPath(); ctx.moveTo(F.x(pts[i].x), F.y(pts[i].y)); ctx.lineTo(F.x(pts[j].x), F.y(pts[j].y)); ctx.stroke(); }
      ctx.lineWidth = 1;
      for (const p of [...pts].sort((a, z) => a.up - z.up)) { ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(F.x(p.x), F.y(p.y), Math.max(2, F.len(p.r)), 0, Math.PI * 2); ctx.fill(); }
    }
  }
  // The log: how many of the six reacted, for each reaction tried.
  say(ctx, 'Reacted, out of 6', F.x(97), F.y(13.4), F.size(2.3, 5.6), { align: 'center', color: INKS.dust, weight: 700 });
  MEETINGS.forEach((m, i) => {
    const y = 20.6 + i * 8.4; const got = f.props.tried.includes(m.id); const n = m.ways.filter(Boolean).length;
    say(ctx, PAIRS[m.id].name, F.x(77), F.y(y), F.size(2.4, 5.6), { color: INKS.text, weight: 700, maxW: F.len(25) });
    for (let k = 0; k < 6; k++) { const x0 = 103.4 + k * 2.4; ctx.fillStyle = got && k < n ? INKS.amber : 'rgba(255,255,255,0.12)'; ctx.fillRect(F.x(x0), F.y(y - 1.5), F.len(1.8), F.len(3)); }
  });
  if (now.tried) say(ctx, `Approach ${now.way + 1} of 6`, F.x(MEET_WIN.x + MEET_WIN.w - 1), F.y(f.size.h - 4), F.size(2.1, 5.2), { align: 'right', color: INKS.text, weight: 700 });
}
registerFixture('meeting', {
  paint: paintMeeting, live: f => f.props.tried.length > 0, tapZones: f => zonesOf(meetRows(f)),
  run: (state, fid) => { const f = state.fixtures[fid]; const { m } = meetRead(f); if (!f.props.tried.includes(m.id)) f.props.tried = [...f.props.tried, m.id]; f.props.ran = true; return { ok: true }; },
  dress3d: drivenDress({
    windows: f => [{
      key: 'meet', x: MEET_WIN.x, y: MEET_WIN.y, w: MEET_WIN.w, h: MEET_WIN.h, view: 'top', shape: 'tank', height: 9, real: true, sealed: true, species: () => null,
      extra: ({ room, clock, scale }) => { const now = meetNow(f, clock); return meetScene(now.m.id, now.way, now.u).map(m => ({ key: m.key, pos: [m.at[0] * MEET_UNIT * scale, room.floor + (room.top - room.floor) * 0.5, m.at[1] * MEET_UNIT * scale], quat: m.quat })); },
      unitScale: MEET_UNIT
    }],
    read: () => []
  })
});

/* ------------------------------------------------------------------ bondwell */

export function bondwellFixture(id, at, { title = 'Bond energy', w = 120, h = 64 } = {}) {
  return { id, kind: 'bondwell', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: { iso: cellDial('Hydrogen', ['C-H', 'C-D']) }, props: { title, hidden: ['iso'], hideLabel: true } };
}
const wellRows = f => [{ dial: 'iso', labels: ['$\\ce{C-H}$', '$\\ce{C-D}$'], x0: 54, x1: f.size.w - 3, y: 2, h: 6.6 }];
export const wellRead = f => { const D = dialAt(f, 'iso') === 2; const z = D ? ZPE.D : ZPE.H; return { D, z, climb: ZPE.top - z, rate: D ? '1.0' : '7.0' }; };
const wellE = x => ZPE.top * (1 - Math.exp(-1.5 * (x - 1))) ** 2; // a Morse curve, x in units of the bond length

function paintWell(ctx, f, state, b) {
  const F = frameOf(b); const r = wellRead(f); const W = f.size.w; const H = f.size.h; const win = { ...WIN, y: 9, h: 32 };
  paintCells(ctx, F, f, wellRows(f));
  paintWindow(ctx, F, win, b.bodies ? null : { color: '#a9bcc9', alpha: 0.35, level: 0.85 });
  if (!b.bodies) paintCrowd(ctx, F, win, [...Array(6).fill(A_INK), ...Array(4).fill('#5c3a78')].map((color, i) => ({ color, r: i < 6 ? 1.7 : 1.4, v: 4, y0: 0.16 })), b.clock);
  paintKey(ctx, F, [{ color: A_INK, f: 'C3H6O', label: 'acetone' }, { color: '#5c3a78', f: 'I2', label: '$\\ce{I2}$' }], 6, 44.6, 32, b);
  say(ctx, `Rate with $\\ce{${r.D ? 'C-D' : 'C-H'}}$: ${r.rate}`, F.x(22), F.y(50.4), F.size(2.5, 5.8), { align: 'center', color: INKS.amber, weight: 700, maxW: F.len(42) });
  say(ctx, 'More $\\ce{I2}$: same rate', F.x(22), F.y(56), F.size(2.2, 5.4), { align: 'center', color: INKS.text, weight: 700, maxW: F.len(42) });
  const g = { x: 62, y: 15, w: W - 66, h: H - 23, xr: [0.55, 3.6], yr: [-6, 100] };
  const turn = s => 1 - Math.log(1 + s * Math.sqrt(r.z / ZPE.top)) / 1.5; // where the level meets the curve
  const xl = turn(1); const xr = turn(-1); const ball = (xl + xr) / 2 + ((xr - xl) / 2) * Math.sin(b.clock * (r.D ? 5 : 7));
  const { toX, toY } = paintGraph(ctx, F, {
    ...g, yTicks: [0, 50, 100], xLabel: `Length of the $\\ce{${r.D ? 'C-D' : 'C-H'}}$ bond`, yLabel: 'Energy, $\\frac{\\text{kJ}}{\\text{mol}}$', yLabelY: 12,
    curves: [{ pts: sample(wellE, 0.62, 3.6, 120), color: INKS.blue, lw: 0.5 }, { pts: [[xl, r.z], [xr, r.z]], color: INKS.amber, lw: 0.5 }],
    hlines: [{ y: ZPE.top, color: INKS.axis, label: `Top, ${ZPE.top}`, align: 'left' }],
    points: [{ x: ball, y: r.z, color: r.D ? B_INK : INKS.text, r: 1.3 }]
  });
  const ax = toX(2.3);
  ctx.strokeStyle = INKS.amber; ctx.lineWidth = Math.max(1.6, F.len(0.3));
  ctx.beginPath(); ctx.moveTo(F.x(toX(xr)), F.y(toY(r.z))); ctx.lineTo(F.x(ax + 3), F.y(toY(r.z))); ctx.moveTo(F.x(ax), F.y(toY(r.z))); ctx.lineTo(F.x(ax), F.y(toY(ZPE.top))); ctx.stroke(); ctx.lineWidth = 1;
  say(ctx, `lowest level ${r.z.toFixed(1)}`, F.x(ax + 4), F.y(toY(r.z)), F.size(2, 5), { color: INKS.text, weight: 700, maxW: F.len(g.x + g.w - ax - 5) });
  say(ctx, `climb ${r.climb.toFixed(1)}`, F.x(ax + 1.4), F.y(toY((r.z + ZPE.top) / 2)), F.size(2.2, 5.4), { color: INKS.amber, weight: 700 });
}
registerFixture('bondwell', {
  paint: paintWell, live: () => true, tapZones: f => zonesOf(wellRows(f)),
  dress3d: vesselDress(() => [{ key: 'acetone', shape: 'beaker', real: true, x: WIN.x + WIN.w / 2, y: 9 + 32 - 11, w: 22, d: 22, h: 16, sig: 'acetone', contents: [{ f: 'C3H6O', phase: 'aq', n: 5 }, { f: 'I2', phase: 'aq', n: 4 }], solvent: { n: 8 }, liquid: { level: 0.68, tint: '#b98a4a' } }])
});
