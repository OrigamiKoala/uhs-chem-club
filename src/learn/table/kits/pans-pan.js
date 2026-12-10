/**
 * kits/pans-pan.js — the pan and its fixtures, registered on the pans kit (`pans-registry.js`). Teeter's first bench (`q1-both`).
 *
 *   PAN   a shallow dish seen from above. Its WINDOW shows 48 particles, each A (orange) or B (blue); its PLOT draws the number of each
 *         against time; two TALLIES count the changes of the last ten ticks, A turning to B and B turning to A. The Run key lets ten
 *         more ticks go by. With `tracer` eight particles are ringed and a strip below the plot keeps their colour tick by tick.
 *
 * Simulation: each particle changes with a fixed chance per tick (see `engine/eqdata.js`). A painter prints what `panRead` says.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture, registerPiece } from './pans-registry.js';
import { say, slab, frameOf } from './matter-draw.js';
import { rng } from '../../engine/eqdata.js';
import { panRead, historyOf, systemOf, stateOfParticle, PAN_TICKS, PAN_STEP, TRACERS } from './pans-read.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const AMBER = PLATE_COLORS.amber;
/** A is orange and B is blue on every pan; these are the colours the plot, the window and the strip share. */
export const A_INK = '#c0652b';
export const B_INK = '#4c9be8';

function frame(ctx, F, x, y, w, h) {
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(w)), Math.round(F.len(h)));
}

/**
 * The mechanism view. Each particle drifts about its own patch of the dish (a sum of two slow sines, fixed by its number), and its colour
 * is the planner's colour at the tick being shown. After Run the shown tick climbs from the old tick to the new one over about a second, so
 * a change of colour happens in time, one particle after another, and a particle that just changed wears a ring. Every colour and
 * every count is `panRead`; only the drift is drawn. With the clock frozen (reduced motion) the dish shows the tick reached, standing still.
 */
const SHOWN = new Map();
const TICKS_PER_SECOND = 6;
const REPLAY_PER_SECOND = 28;
let restarting = false;
/** A miss replays the cause: every vessel plays its run again from the first tick, faster, with the changes ringed as they happen. */
export function replayPans() {
  SHOWN.clear();
  restarting = true;
  setTimeout(() => { restarting = false; }, 300);
}
function shownTick(f, r, clock, scope = "") {
  const key = scope + f.id;
  if (!clock) { SHOWN.delete(key); return r.t; }
  let s = SHOWN.get(key);
  if (!s || s.hist !== r.hist) s = { hist: r.hist, tick: restarting ? 0 : r.t, clock, fast: restarting };
  const dt = Math.max(0, Math.min(0.1, clock - s.clock));
  if (s.tick < r.t) s.tick = Math.min(r.t, s.tick + dt * (s.fast ? REPLAY_PER_SECOND : TICKS_PER_SECOND));
  else if (s.tick > r.t) s.tick = r.t;
  s.clock = clock;
  SHOWN.set(key, s);
  return Math.floor(s.tick);
}

/** Where particle i is at clock c inside its patch (fractions of the patch, -1 to 1 about its centre). */
export function driftOf(i, c, speed = 1) {
  const g = rng(i * 2654435761 + 99)();
  const g2 = rng(i * 40503 + 7)();
  const w1 = 0.7 + g * 0.9; const w2 = 0.6 + g2 * 1.0;
  return { dx: Math.sin(c * speed * w1 + g * 6.28), dy: Math.sin(c * speed * w2 + g2 * 6.28 + 1.3) };
}

function paintWindow(ctx, F, r, x, y, w, h, tracer, clock, shown) {
  frame(ctx, F, x, y, w, h);
  const n = r.n;
  const cols = 8; const rows = Math.ceil(n / cols);
  const cw = w / cols; const ch = h / rows;
  const rad = Math.min(cw, ch) * 0.26;
  for (let i = 0; i < n; i++) {
    const d = driftOf(i, clock);
    const cx = x + (i % cols + 0.5) * cw + d.dx * cw * 0.2;
    const cy = y + (Math.floor(i / cols) + 0.5) * ch + d.dy * ch * 0.2;
    const isB = stateOfParticle(r.hist, i, shown);
    ctx.fillStyle = isB ? B_INK : A_INK;
    ctx.beginPath(); ctx.arc(F.x(cx), F.y(cy), Math.max(2, F.len(rad)), 0, Math.PI * 2); ctx.fill();
    const flipped = clock && shown > 0 && [0, 1, 2].some(k => shown - k > 0 && stateOfParticle(r.hist, i, shown - k) !== stateOfParticle(r.hist, i, shown - k - 1));
    if (flipped) {
      ctx.strokeStyle = AMBER; ctx.lineWidth = Math.max(1, F.len(0.25));
      ctx.beginPath(); ctx.arc(F.x(cx), F.y(cy), Math.max(3, F.len(rad * 1.5)), 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1;
    }
    if (tracer && TRACERS.includes(i)) {
      ctx.strokeStyle = '#dcd6cc'; ctx.lineWidth = Math.max(1.2, F.len(0.35));
      ctx.beginPath(); ctx.arc(F.x(cx), F.y(cy), Math.max(3, F.len(rad * 1.6)), 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1;
    }
  }
}

/** The plot: A and B against time, both numbers named on the axis. */
function paintPlot(ctx, F, f, r, x, y, w, h) {
  frame(ctx, F, x, y, w, h);
  const n = r.n;
  const X = t => x + (t / PAN_TICKS) * w;
  const Y = v => y + h - (v / n) * h;
  // The scale: 0, half and all of the particles, in numbers, so the curve can be read against it.
  ctx.strokeStyle = DIM; ctx.setLineDash([2, 3]);
  for (const v of [n / 2]) { ctx.beginPath(); ctx.moveTo(F.x(x), F.y(Y(v))); ctx.lineTo(F.x(x + w), F.y(Y(v))); ctx.stroke(); }
  ctx.setLineDash([]);
  const sz = F.size(2.2, 5.8);
  say(ctx, String(n), F.x(x) + 3, F.y(y) + sz * 0.7, sz, { color: DIM });
  say(ctx, String(n / 2), F.x(x) + 3, F.y(Y(n / 2)) - sz * 0.7, sz, { color: DIM });
  say(ctx, '0', F.x(x) + 3, F.y(y + h) - sz * 0.7, sz, { color: DIM });
  const draw = (pick, ink, width = 1.6) => {
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(width, F.len(0.3));
    ctx.beginPath();
    for (let t = 0; t <= r.t; t++) { const px = F.x(X(t)); const py = F.y(Y(pick(t))); if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.stroke(); ctx.lineWidth = 1;
  };
  const p = f.props;
  if (p.ghost) {
    const gh = historyOf({ ...r.sys, b0: p.ghost.b0, seed: p.ghost.seed });
    ctx.globalAlpha = 0.72;
    ctx.setLineDash([4, 3]);
    ctx.lineWidth = Math.max(1.8, F.len(0.35));
    for (const [pick, ink] of [[t => n - gh.b[t], A_INK], [t => gh.b[t], B_INK]]) {
      ctx.strokeStyle = ink; ctx.beginPath();
      for (let t = 0; t <= PAN_TICKS; t++) { const px = F.x(X(t)); const py = F.y(Y(pick(t))); if (t === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
      ctx.stroke();
    }
    ctx.lineWidth = 1;
    ctx.setLineDash([]); ctx.globalAlpha = 1;
    say(ctx, 'dashed: Stage 1', F.x(x + w) - 3, F.y(y + h) - sz * 0.7, sz, { color: DUST, align: 'right' });
  }
  draw(t => n - r.hist.b[t], A_INK);
  draw(t => r.hist.b[t], B_INK);
  // Key for the two curves inside the top of the plot.
  const aLab = p.aName ?? 'A';
  const bLab = p.bName ?? 'B';
  say(ctx, `${aLab}`, F.x(x + w * 0.24), F.y(y) + sz * 0.7, sz, { color: A_INK, weight: 700, maxW: F.len(w * 0.28) });
  say(ctx, `${bLab}`, F.x(x + w * 0.56), F.y(y) + sz * 0.7, sz, { color: B_INK, weight: 700, maxW: F.len(w * 0.38) });
  // The time reached.
  ctx.strokeStyle = DIM; ctx.beginPath(); ctx.moveTo(F.x(X(r.t)), F.y(y)); ctx.lineTo(F.x(X(r.t)), F.y(y + h)); ctx.stroke();
  // Under the plot, unless the ringed particles' strip stands there; then just inside its top right corner, clear of the curve labels.
  if (p.tracer) say(ctx, 'time (s) →', F.x(x + w) - 3, F.y(y) + sz * 1.9, sz, { color: DUST, align: 'right' });
  else say(ctx, 'time (s)', F.x(x + w) - 3, F.y(y + h) + sz * 1.0, sz, { color: DUST, align: 'right' });
}

/** The height of the rate graph a pan with `rates` draws under its amounts, and the room it takes with its gap. */
export const RATE_H = 11;
export const RATE_ROOM = RATE_H + 2.5;
/** Ticks averaged for one point of the rate graph; the graph prints changes per 10 s. */
const RATE_SPAN = 20;

/** Changes each way per 10 s at tick t, averaged over the last RATE_SPAN ticks (fewer at the very start). */
export function ratesAt(hist, t) {
  let f = 0, v = 0, k = 0;
  for (let i = Math.max(1, t - RATE_SPAN + 1); i <= t; i++) { f += hist.fwd[i]; v += hist.rev[i]; k++; }
  return k ? { fwd: (f * 10) / k, rev: (v * 10) / k } : { fwd: 0, rev: 0 };
}

/**
 * The rate graph: how many particles change each way per 10 s, against the same time axis as the amounts. The forward line (A turning to B)
 * is in A's colour, the reverse in B's. It is the reason the amount curves go flat: they stop moving when the two lines meet.
 */
function paintRates(ctx, F, f, r, x, y, w, h) {
  frame(ctx, F, x, y, w, h);
  const p = f.props;
  let top = 0;
  for (let t = 1; t <= PAN_TICKS; t++) { const q = ratesAt(r.hist, t); top = Math.max(top, q.fwd, q.rev); }
  top = Math.max(4, Math.ceil(top / 4) * 4);
  const X = t => x + (t / PAN_TICKS) * w;
  const Y = v => y + h - (v / top) * (h - 1);
  for (const [key, ink] of [['fwd', A_INK], ['rev', B_INK]]) {
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.4, F.len(0.3)); ctx.beginPath();
    for (let t = 1; t <= r.t; t++) { const px = F.x(X(t)); const py = F.y(Y(ratesAt(r.hist, t)[key])); if (t === 1) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.stroke(); ctx.lineWidth = 1;
  }
  ctx.strokeStyle = DIM; ctx.beginPath(); ctx.moveTo(F.x(X(r.t)), F.y(y)); ctx.lineTo(F.x(X(r.t)), F.y(y + h)); ctx.stroke();
  const sz = F.size(2.1, 5.6);
  const aShort = p.aName ?? 'A'; const bShort = p.bName ?? 'B';
  const narrow = w < 50;
  say(ctx, 'changes per 10 s', F.x(x) + 3, F.y(y) + sz * 0.7, sz, { color: DUST, maxW: F.len(w * 0.5) });
  say(ctx, narrow ? `${aShort[0]}→${bShort[0]}` : `${aShort}→${bShort}`, F.x(x + w) - 3, F.y(y) + sz * 0.7, sz, { color: A_INK, weight: 700, align: 'right', maxW: F.len(w * 0.42) });
  say(ctx, narrow ? `${bShort[0]}→${aShort[0]}` : `${bShort}→${aShort}`, F.x(x + w) - 3, F.y(y) + sz * 1.9, sz, { color: B_INK, weight: 700, align: 'right', maxW: F.len(w * 0.42) });
}

/** Eight rows, one per ringed particle; a cell per tick over the last forty, orange for A and blue for B. */
function paintStrip(ctx, F, r, x, y, w, h) {
  frame(ctx, F, x, y, w, h);
  const span = 40;
  const cw = w / span; const rh = h / TRACERS.length;
  for (let k = 0; k < TRACERS.length; k++) {
    for (let c = 0; c < span; c++) {
      const t = r.t - (span - 1) + c;
      if (t < 0) continue;
      ctx.fillStyle = stateOfParticle(r.hist, TRACERS[k], t) ? B_INK : A_INK;
      ctx.fillRect(F.x(x + c * cw), F.y(y + k * rh) + 0.5, Math.ceil(F.len(cw)), Math.ceil(F.len(rh)) - 1);
    }
  }
}

function paintPan(ctx, f, state, b) {
  const F = frameOf(b);
  const r = panRead(state, f.id);
  const p = f.props;
  const w = f.size.w; const h = f.size.h;
  const top = 9;
  const hasWin = p.window !== false;
  const ww = hasWin ? 30 : 0;
  const px = hasWin ? ww + 7 : 3.5;
  const extra = p.rates ? RATE_ROOM : 0;
  const ph = (p.tracer ? h - top - 30 : h - top - 11) - extra;
  if (hasWin) paintWindow(ctx, F, r, 3.5, top, ww, p.tracer ? ph : Math.min(ph, ww * 0.75), p.tracer, b.clock || 0, shownTick(f, r, b.clock || 0, b.scope || ""));
  paintPlot(ctx, F, f, r, px, top, w - px - 3.5, ph);
  if (p.tracer) {
    paintStrip(ctx, F, r, px, top + ph + 5, w - px - 3.5, 13.5);
    say(ctx, 'the 8 ringed particles, second by second', F.x(px), F.y(top + ph + 2.6), F.size(2.1, 5.8), { color: DUST, maxW: F.len(w - px - 3.5) });
  }
  if (p.rates) paintRates(ctx, F, f, r, px, top + ph + (p.tracer ? 18.5 : 0) + 2.5, w - px - 3.5, RATE_H);
  const y = h - 3.6;
  const sz = F.size(2.3, 6);
  const aName = p.aName ?? 'A';
  const bName = p.bName ?? 'B';
  say(ctx, `time ${r.t} s`, F.x(2.5), F.y(y - (hasWin ? 0 : 4.3)), sz, { color: DUST, weight: 700 });
  if (p.tallies !== false) {
    if (hasWin) say(ctx, `last 50 s: ${aName}→${bName} ${r.fwd}, ${bName}→${aName} ${r.rev}`, F.x(18), F.y(y), sz, { color: AMBER, weight: 700, maxW: F.len(w - 18 - 14) });
    else {
      const aShort = aName.length > 4 ? 'R' : aName;
      const bShort = bName.length > 4 ? 'P' : bName;
      const half = (w - 16) / 2;
      say(ctx, `${aShort}→${bShort} ${r.fwd}`, F.x(2.5), F.y(y - 0.2), sz, { color: AMBER, weight: 700, maxW: F.len(half - 1) });
      say(ctx, `${bShort}→${aShort} ${r.rev}`, F.x(2.5 + half), F.y(y - 0.2), sz, { color: AMBER, weight: 700, maxW: F.len(half - 1) });
    }
  }
}

function run(state, fid) {
  const f = state.fixtures[fid];
  const r = panRead(state, fid);
  if (r.t >= PAN_TICKS) return { noop: 'The vessel has run for its full time.' };
  const t = r.t + PAN_STEP;
  const hist = r.hist;
  return { x: t, y: hist.b[t], label: fid, dials: { [fid]: { t } } };
}

registerFixture('pan', {
  paint: paintPan,
  live: f => f.props.window !== false,
  run
});

/**
 * A pan. `kf` is the chance per tick that a particle of A turns to B and `kr` that a particle of B turns back; `b0` the particles of B at the
 * start; `start` the tick the pan has already been run to. Options: `tracer`, `window: false`, `tallies: false`, `rates` (a graph of the
 * changes per 10 s each way, under the amounts), `ghost: {b0, seed}`.
 */
export function panFixture(id, at, { kf, kr, b0 = 0, n = 48, seed = 1, start = 0, tracer = false, window = true, tallies = true, rates = false, ghost = null, title = 'Vessel', aName = 'A', bName = 'B', w = null, h = null } = {}) {
  const size = { w: w ?? (window ? 100 : 50), h: (h ?? (tracer ? 60 : 44)) + (rates ? RATE_ROOM : 0) };
  return {
    id, kind: 'pan', label: title, at: { ...at }, size, runLabel: 'Run',
    dials: { t: { min: 0, max: PAN_TICKS, step: PAN_STEP, value: start, label: 'Time' } },
    props: { hidden: ['t'], kf, kr, b0, n, seed, tracer, window, tallies, rates, aName, bName, ...(ghost ? { ghost } : {}) }
  };
}

/* ------------------------------------------------------------------
   THE DIAGRAM CARD: a pan's spheres, frozen, as a picture to be matched
   ------------------------------------------------------------------ */

const RECT_DGM = { hw: 10.5, hh: 9.5 };

function paintDiagram(ctx, p, state, o) {
  const sc = o.sc;
  const x0 = o.x - RECT_DGM.hw * sc; const y0 = o.y - RECT_DGM.hh * sc; const w = RECT_DGM.hw * 2 * sc; const h = RECT_DGM.hh * 2 * sc;
  ctx.fillStyle = '#16140f'; ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = o.lit ? AMBER : DUST; ctx.lineWidth = o.lit ? 2 : 1; ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1); ctx.lineWidth = 1;
  const { a, b } = p.props;
  const n = a + b; const cols = 8; const rows = Math.ceil(n / cols);
  const cw = (w - 3 * sc) / cols; const ch = (h - 7.5 * sc) / rows;
  const g = rng(a * 131 + b * 17 + 5);
  // The spheres are scattered in the grid, so the colours are mixed through the card and the count has to be made by eye.
  const order = Array.from({ length: n }, (_, i) => i).sort(() => g() - 0.5);
  for (let k = 0; k < n; k++) {
    const i = order[k];
    ctx.fillStyle = k < a ? A_INK : B_INK;
    ctx.beginPath(); ctx.arc(x0 + 1.5 * sc + (i % cols + 0.5) * cw, y0 + 1.5 * sc + (Math.floor(i / cols) + 0.5) * ch, Math.max(2, Math.min(cw, ch) * 0.34), 0, Math.PI * 2); ctx.fill();
  }
  say(ctx, String(p.label), o.x, y0 + h - 2.6 * sc, Math.max(6.2, 2.2 * sc), { align: 'center', weight: 700, maxW: w - 2 * sc });
}

registerPiece('dgm', {
  kind: { r: 8.5, rect: RECT_DGM, nojoin: true },
  paint: paintDiagram,
  faceKey: p => `dgm|${p.props.a}|${p.props.b}`,
  printed: p => String(p.label)
});

/** A diagram card of `a` orange and `b` blue spheres. */
export const diagramCard = (id, label, at, a, b, extra = {}) => ({ id, kind: 'dgm', label, at, props: { a, b }, ...extra });

/* ------------------------------------------------------------------
   THE ARROW CARD: a reaction written with one arrow or two
   ------------------------------------------------------------------ */

const RECT_ARW = { hw: 15, hh: 6.5 };

function paintArrow(ctx, p, state, o) {
  const box = slab(ctx, o, RECT_ARW, '#2a2620');
  say(ctx, String(p.label), o.x, o.y, Math.max(9, 4.4 * o.sc), { align: 'center', weight: 700, maxW: box.w - 2 * o.sc });
}

registerPiece('arw', {
  kind: { r: 7, rect: RECT_ARW, nojoin: true },
  paint: paintArrow,
  faceKey: p => `arw|${p.label}`,
  printed: p => String(p.label)
});

/** An arrow card; `label` is the written reaction. */
export const arrowCard = (id, label, at, extra = {}) => ({ id, kind: 'arw', label, at, props: {}, ...extra });
