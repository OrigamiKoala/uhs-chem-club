/**
 * kits/heat-entropy.js — two entropy instruments for the silencer bay (Ember Reach, `q6-entropy`).
 *
 *   spread  a box with a halfway line and N particles drifting at random; a dial picks N (4, 10, 20, 200). A trace beside it follows the
 *           share of particles on the left over the last twelve seconds. With 4 the trace swings from wall to wall; with 200 it hugs the
 *           halfway line. Nothing is printed about odds or ways: the student watches the spread narrow.
 *   freeze  a crystal of atoms on their lattice sites, and a dial that cools it (300 K down to 0 K). Each atom shakes about its own site,
 *           as far as the temperature allows, and a faint ring marks how far it goes; at 0 K every atom sits still on its site.
 *
 * Every position is a pure function of the clock (`spreadAt`, `freezeAt`), so the flat bench and the solids (`engine/heat-entropy-3d.js`)
 * draw the same motion. At 3D On the plate keeps the words and axes; the particles, the rings and the trace stand up as solids.
 *
 * SIMPLIFICATIONS, said on the bench: the motion is slowed so it can be followed; and a real crystal at 0 K keeps a tiny zero-point quiver
 * (quantum motion that never stops), drawn here as still because it has only its one lowest state to be in.
 */

import { hasCanvasMath, drawMathText } from '../../../ui/math-canvas.js';
import { PLATE_COLORS } from '../../engine/plates.js';
import { glide } from './heat-motion.js';

const AMBER = PLATE_COLORS.amber;
const PHOS = PLATE_COLORS.phosphor;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;

export const SPREAD_NS = Object.freeze([4, 10, 20, 200]);
export const FREEZE_TS = Object.freeze([300, 150, 50, 10, 0]);
export const SPREAD_WINDOW_S = 12;
export const SPREAD_SAMPLES = 64;

const tri = u => { const m = ((u % 2) + 2) % 2; return m < 1 ? m : 2 - m; };
const rnd = (i, k) => { let h = Math.imul(i + 1, 2654435761) ^ Math.imul(k + 7, 40503); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };

/** Where particle `i` of a spread box stands at `t`: three coordinates from 0 to 1 (across, deep, up), each bouncing between the walls. */
export function spreadAt(i, t) {
  const s = k => 0.05 + 0.09 * rnd(i, k);
  return [tri(rnd(i, 1) * 2 + t * s(2)), tri(rnd(i, 3) * 2 + t * s(4)), tri(rnd(i, 5) * 2 + t * s(6))];
}
/** The share of `n` particles on the left half at `t`, 0 to 1. */
export function leftShare(n, t) {
  let left = 0;
  for (let i = 0; i < n; i++) if (spreadAt(i, t)[0] < 0.5) left++;
  return left / n;
}
/** The trace: the left share at evenly spaced times over the last `SPREAD_WINDOW_S` seconds, oldest first. */
export function spreadTrace(n, t) {
  return Array.from({ length: SPREAD_SAMPLES }, (_, k) => leftShare(n, t - SPREAD_WINDOW_S * (1 - k / (SPREAD_SAMPLES - 1))));
}
export const spreadN = f => SPREAD_NS[Math.round(f.dials.n?.value ?? 1) - 1] ?? SPREAD_NS[0];
export const freezeT = f => FREEZE_TS[Math.round(f.dials.temp?.value ?? 1) - 1] ?? FREEZE_TS[0];
/** How far an atom swings from its site at `T` kelvin, 1 at 300 K (the swing of a vibration goes as the square root of T). */
export const swingAt = T => Math.sqrt(Math.max(0, T) / 300);
/** Atom `i`'s offset from its site, in units of the full swing, at `t` (three axes, -1 to 1). */
export function freezeAt(i, t) {
  const w = k => 5 + 3 * rnd(i, k);
  return [Math.sin(t * w(1) + rnd(i, 2) * 6.3), Math.sin(t * w(3) + rnd(i, 4) * 6.3), Math.sin(t * w(5) + rnd(i, 6) * 6.3)];
}

/* ------------------------------------------------------------------ layout, in units from the fixture's top-left */

const TOP = 15.5;
/** The spread box and its trace. */
export function spreadLayout(f) {
  const h = f.size.h;
  const bw = Math.round(f.size.w * 0.46);
  return { box: { x0: 3, y0: TOP + 1, x1: 3 + bw, y1: h - 6 }, trace: { x0: bw + 12, y0: TOP + 4, x1: f.size.w - 3, y1: h - 6 } };
}
/** The crystal and its words. */
/** The full swing at 300 K, as a share of the distance between sites. */
export const AMP = 0.24;
export const FREEZE_GRID = Object.freeze({ cols: 6, rows: 4 });
export function freezeLayout(f) {
  const h = f.size.h;
  const x0 = 4; const x1 = Math.round(f.size.w * 0.52); const y0 = TOP + 2; const y1 = h - 5;
  const pitch = Math.min((x1 - x0) / FREEZE_GRID.cols, (y1 - y0) / FREEZE_GRID.rows);
  return { x0, y0, x1, y1, pitch, site: (c, r) => ({ x: x0 + (c + 0.5) * pitch, y: y0 + (r + 0.5) * pitch }) };
}

/* ------------------------------------------------------------------ the flat bench */

const frameOf = b => ({ x: d => b.X(b.lay.box.x0 + d), y: d => b.Y(b.lay.box.y0 + d), len: d => d * b.sc, size: (k, min = 6.5) => Math.max(min, k * b.sc) });
function say(ctx, text, x, y, size, o = {}) {
  if (hasCanvasMath(text)) {
    drawMathText(ctx, text, x, y, { size: Math.max(6, size), weight: o.weight || 500, color: o.color || PLATE_COLORS.text, align: o.align || 'left', base: o.base || 'middle', maxW: o.maxW || 0 });
    return;
  }
  ctx.font = `${o.weight || 500} ${Math.max(6, size)}px "JetBrains Mono", "Quantico", monospace`;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = o.color || PLATE_COLORS.text;
  if (o.maxW) ctx.fillText(text, x, y, o.maxW); else ctx.fillText(text, x, y);
}
const line = (ctx, F, x0, y0, x1, y1, color, dash = null, width = 1) => {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash || []);
  ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(y0)); ctx.lineTo(F.x(x1), F.y(y1)); ctx.stroke(); ctx.setLineDash([]);
};

export function paintSpread(ctx, f, state, b) {
  const F = frameOf(b);
  const L = spreadLayout(f);
  const n = spreadN(f);
  const t = b.clock > 0 ? b.clock : 0;
  const { box: X, trace: R } = L;
  if (!b.bodies) {
    ctx.fillStyle = '#100f0c';
    ctx.fillRect(F.x(X.x0), F.y(X.y0), F.len(X.x1 - X.x0), F.len(X.y1 - X.y0));
    ctx.strokeStyle = STEEL; ctx.lineWidth = 1;
    ctx.strokeRect(Math.round(F.x(X.x0)) + 0.5, Math.round(F.y(X.y0)) + 0.5, Math.round(F.len(X.x1 - X.x0)), Math.round(F.len(X.y1 - X.y0)));
    const r = Math.max(1, F.len(n > 20 ? 0.42 : 0.85));
    ctx.fillStyle = PHOS;
    for (let i = 0; i < n; i++) {
      const [u, , v] = spreadAt(i, t);
      const pad = n > 20 ? 0.6 : 1.1;
      ctx.beginPath(); ctx.arc(F.x(X.x0 + pad + u * (X.x1 - X.x0 - 2 * pad)), F.y(X.y1 - pad - v * (X.y1 - X.y0 - 2 * pad)), r, 0, Math.PI * 2); ctx.fill();
    }
  }
  const mid = (X.x0 + X.x1) / 2;
  line(ctx, F, mid, X.y0 - 0.6, mid, X.y1 + 0.6, DUST, [3, 3]);
  say(ctx, `${n} PARTICLES`, F.x(X.x0), F.y(X.y0 - 2), F.size(1.8, 6), { color: AMBER, weight: 700 });
  if (!b.bodies) {
    const left = Math.round(leftShare(n, t) * n);
    say(ctx, `LEFT ${left}`, F.x(X.x0), F.y(X.y1 + 2.4), F.size(1.7, 5.6), { color: DUST });
    say(ctx, `RIGHT ${n - left}`, F.x(X.x1), F.y(X.y1 + 2.4), F.size(1.7, 5.6), { color: DUST, align: 'right' });
  } else {
    say(ctx, 'LEFT', F.x(X.x0), F.y(X.y1 + 2.4), F.size(1.7, 5.6), { color: DUST });
    say(ctx, 'RIGHT', F.x(X.x1), F.y(X.y1 + 2.4), F.size(1.7, 5.6), { color: DUST, align: 'right' });
  }
  // The trace: share on the left, oldest at the left edge, now at the right.
  say(ctx, 'SHARE ON THE LEFT, LAST 12 s', F.x(R.x0 - 8), F.y(R.y0 - 3.2), F.size(1.6, 5.4), { color: DIM, maxW: F.len(R.x1 - R.x0 + 8) });
  line(ctx, F, R.x0, R.y0, R.x0, R.y1, DUST);
  line(ctx, F, R.x0, R.y1, R.x1, R.y1, DUST);
  line(ctx, F, R.x0, (R.y0 + R.y1) / 2, R.x1, (R.y0 + R.y1) / 2, DIM, [2, 3]);
  say(ctx, 'ALL', F.x(R.x0 - 1), F.y(R.y0), F.size(1.5, 5.2), { color: DIM, align: 'right' });
  say(ctx, 'HALF', F.x(R.x0 - 1), F.y((R.y0 + R.y1) / 2), F.size(1.5, 5.2), { color: DIM, align: 'right' });
  say(ctx, 'NONE', F.x(R.x0 - 1), F.y(R.y1), F.size(1.5, 5.2), { color: DIM, align: 'right' });
  if (!b.bodies) {
    const tr = spreadTrace(n, t);
    ctx.strokeStyle = PHOS; ctx.lineWidth = 1.4; ctx.beginPath();
    tr.forEach((s, k) => {
      const x = F.x(R.x0 + (R.x1 - R.x0) * (k / (tr.length - 1)));
      const y = F.y(R.y1 - s * (R.y1 - R.y0));
      if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y);
    });
    ctx.stroke();
  }
  say(ctx, 'Motion slowed so it can be followed.', F.x(R.x1), F.y(f.size.h - 2.4), F.size(1.45, 5.2), { color: DIM, align: 'right', maxW: F.len(f.size.w - 6) });
}

export function paintFreeze(ctx, f, state, b) {
  const F = frameOf(b);
  const L = freezeLayout(f);
  const T = freezeT(f);
  const shownT = glide(`${b.scope || ''}freeze:${f.id}`, b.clock, T, T);
  const amp = swingAt(shownT) * L.pitch * AMP;
  const t = b.clock > 0 ? b.clock : 0;
  const { cols, rows } = FREEZE_GRID;
  // The sites: small crosses where each atom belongs.
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const s = L.site(c, r);
    line(ctx, F, s.x - 0.7, s.y, s.x + 0.7, s.y, DIM);
    line(ctx, F, s.x, s.y - 0.7, s.x, s.y + 0.7, DIM);
  }
  if (!b.bodies) {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      const s = L.site(c, r);
      if (amp > 0.05) {
        ctx.strokeStyle = DIM; ctx.lineWidth = 1; ctx.setLineDash([1.5, 2]);
        ctx.beginPath(); ctx.arc(F.x(s.x), F.y(s.y), F.len(amp + L.pitch * 0.17), 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
      }
      const d = freezeAt(i, t);
      ctx.fillStyle = '#b8bdd6';
      ctx.beginPath(); ctx.arc(F.x(s.x + d[0] * amp), F.y(s.y + d[1] * amp), F.len(L.pitch * 0.17), 0, Math.PI * 2); ctx.fill();
    }
  }
  const wx = L.x1 + 4;
  const ww = f.size.w - wx - 3;
  say(ctx, `${Math.round(shownT)} K`, F.x(wx), F.y(TOP + 3), F.size(3.2, 8), { color: AMBER, weight: 700 });
  const words = T === 0
    ? ['EVERY ATOM AT REST', 'ON ITS OWN SITE']
    : ['EACH ATOM SHAKES', 'ABOUT ITS OWN SITE;', 'RING: HOW FAR IT GOES'];
  words.forEach((w, k) => say(ctx, w, F.x(wx), F.y(TOP + 9 + k * 3.6), F.size(1.6, 5.4), { color: DUST, maxW: F.len(ww) }));
  say(ctx, 'Drawn still at 0 K: a real crystal keeps a tiny', F.x(wx), F.y(f.size.h - 6.4), F.size(1.35, 5), { color: DIM, maxW: F.len(ww) });
  say(ctx, 'zero-point quiver, in its one lowest state.', F.x(wx), F.y(f.size.h - 3.6), F.size(1.35, 5), { color: DIM, maxW: F.len(ww) });
}

/* ------------------------------------------------------------------ fixtures */

/** The spread box: `ns` are the particle counts on its dial. */
export function spreadFixture(id, at, { w = 70, h = 42, title = 'Particles drifting at random' } = {}) {
  return {
    id, kind: 'spread', label: title, at: { ...at }, size: { w, h }, noRun: true,
    dials: { n: { min: 1, max: SPREAD_NS.length, step: 1, value: 1, label: 'Particles', labels: SPREAD_NS.map(String) } },
    props: {}
  };
}
/** The cooling crystal. */
export function freezeFixture(id, at, { w = 74, h = 44, title = 'A perfect crystal, cooled' } = {}) {
  return {
    id, kind: 'freeze', label: title, at: { ...at }, size: { w, h }, noRun: true,
    dials: { temp: { min: 1, max: FREEZE_TS.length, step: 1, value: 1, label: 'Cool to', labels: FREEZE_TS.map(T => `${T} K`) } },
    props: {}
  };
}
