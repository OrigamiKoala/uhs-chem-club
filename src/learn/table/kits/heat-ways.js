/**
 * kits/heat-ways.js — why temperature decides whether a change that takes in heat can happen on its own (Ember Reach, `q7-gibbs`).
 *
 *   ways  the system and its surroundings side by side, at one temperature (fixed, or read from a free-energy plot's dial):
 *         - the SYSTEM: a crystal (salt ions, or ice molecules) whose particles leave their places one by one and spread out, which is
 *           the arrangements the change gains;
 *         - the SURROUNDINGS: particles on an energy ladder at the temperature. As the system takes in its heat, the surroundings' particles
 *           step down rungs (a fixed amount of energy in all). In cold surroundings most particles are already near the bottom, so the
 *           same energy crowds nearly all of them onto the lowest rung: many arrangements lost. In warm ones the particles are spread
 *           over many rungs and the same step barely changes the spread;
 *         - two bars: the arrangements the system gains (ΔS) and those the surroundings lose (ΔH ÷ T), with no figures. They are equal
 *           where ΔG = 0, so the plot beside it crosses zero at the same temperature.
 *
 * Energy is never drawn as a thing that moves between them: the system's particles leave, and the surroundings' particles step down.
 * The ladder uses the real kelvin temperature (k T doubles from 200 K to 400 K) with rungs 160 K apart (ε ÷ k).
 *
 * Every position is a pure function of the table state and the clock.
 */

import { hasCanvasMath, drawMathText } from '../../../ui/math-canvas.js';
import { PLATE_COLORS, fillFit } from '../../engine/plates.js';
import { plotRead } from './heat-read.js';

const AMBER = PLATE_COLORS.amber;
const PHOS = PLATE_COLORS.phosphor;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const WARM = '#c0652b';

/** Seconds in one loop: the crystal stands, its particles leave one by one, all spread, then the loop starts again. */
export const WAYS_PERIOD = 8;
export const WAYS_N = 12;
export const WAYS_RUNGS = 8;
/** Rung spacing as a temperature (ε ÷ k), and the energy the surroundings give up in one loop, in rungs. */
export const WAYS_RUNG_K = 160;
export const WAYS_Q = 3;
const SYS_N = 8;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = t => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
const tri = u => { const m = ((u % 2) + 2) % 2; return m < 1 ? m : 2 - m; };
const rnd = (i, k) => { let h = Math.imul(i + 1, 2654435761) ^ Math.imul(k + 7, 40503); h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };

/** The mean rung of a particle at temperature `T` kelvin. */
export const meanRung = T => 1 / (Math.exp(WAYS_RUNG_K / Math.max(1, T)) - 1);
/** The temperature whose mean rung is `n`. */
const tempOfMean = n => WAYS_RUNG_K / Math.log(1 + 1 / Math.max(1e-6, n));
/** The surroundings' temperature after they give up `q` rungs in all (negative q: they take energy in). */
export const tempAfter = (T, q) => tempOfMean(Math.max(0.02, meanRung(T) - q / WAYS_N));

/** The rung of each of the ladder's particles at temperature `T` (K): Boltzmann shares, particle `i` at the (slot + ½) ÷ N point. */
export function waysRungs(T) {
  const q = Math.exp(-WAYS_RUNG_K / Math.max(1, T));
  return Array.from({ length: WAYS_N }, (_, i) => {
    const target = ((i * 5) % WAYS_N + 0.5) / WAYS_N;
    const n = Math.ceil(Math.log(1 - target) / Math.log(q) - 1);
    return clamp(Number.isFinite(n) ? n : 0, 0, WAYS_RUNGS - 1);
  });
}

/** The temperature the view stands at: the linked plot's dial, or its own. */
export const waysT = (state, f) => (f.props.follows && state.fixtures[f.props.follows] ? plotRead(state, f.props.follows, true).T : f.props.T);

/** The two bars, as shares of the longest either reaches over the temperatures the view can stand at. */
export function waysBars(f, T) {
  const { dH, dS, Ts } = f.props;
  const lost = Tk => (Math.abs(dH) * 1000) / Tk;
  const span = Math.max(Math.abs(dS), ...(Ts || [T]).map(lost)) || 1;
  return { gained: Math.abs(dS) / span, lost: lost(T) / span };
}

const frameOf = b => ({ x: d => b.X(b.lay.box.x0 + d), y: d => b.Y(b.lay.box.y0 + d), len: d => d * b.sc, size: (k, min = 6.5) => Math.max(min, k * b.sc) });
function say(ctx, text, x, y, size, o = {}) {
  if (hasCanvasMath(text)) {
    drawMathText(ctx, text, x, y, { size: Math.max(6, size), weight: o.weight || 500, color: o.color || PLATE_COLORS.text, align: o.align || 'left', base: o.base || 'middle', maxW: o.maxW || 0 });
    return;
  }
  const font = px => `${o.weight || 600} ${Math.max(6, px)}px "JetBrains Mono", "Quantico", monospace`;
  ctx.font = font(size);
  // Shrink a label that would overrun its column, rather than squeezing its letters.
  if (o.maxW) { const wide = ctx.measureText(text).width; if (wide > o.maxW) ctx.font = font(size * o.maxW / wide); }
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = o.color || PLATE_COLORS.text;
  if (o.maxW) fillFit(ctx, text, x, y, o.maxW); else ctx.fillText(text, x, y);
}
const dot = (ctx, F, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(1.2, F.len(r)), 0, Math.PI * 2); ctx.fill(); };

export function paintWays(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const top = 10;
  const t = b.clock > 0 ? b.clock : 0;
  const tt = t % WAYS_PERIOD;
  const T = waysT(state, f);
  const w = f.size.w; const h = f.size.h;
  const capY = h - 2.2;
  const bodyH = h - top - 4.6;
  // The system: a crystal whose particles leave in turn and spread through the box.
  const sx0 = 2; const sw = w * 0.3; const sy0 = top; const sh = bodyH;
  ctx.strokeStyle = STEEL; ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(F.x(sx0)) + 0.5, Math.round(F.y(sy0)) + 0.5, Math.round(F.len(sw)), Math.round(F.len(sh)));
  const ice = p.system === 'ice';
  const leave = i => 0.6 + i * 0.6;
  const fade = tt > WAYS_PERIOD - 0.6 ? 1 - (tt - (WAYS_PERIOD - 0.6)) / 0.6 : tt < 0.3 ? tt / 0.3 : 1;
  ctx.globalAlpha = clamp(fade, 0, 1);
  for (let i = 0; i < SYS_N; i++) {
    const gx = i % 2; const gy = Math.floor(i / 2);
    const lx = sx0 + 1.6 + gx * 1.9; const ly = sy0 + 1.6 + gy * ((sh - 3.2) / 3);
    const k = ease((tt - leave(i)) / 0.8);
    const wx = sx0 + 2 + (sw - 3) * tri(rnd(i, 1) * 2 + t * (0.05 + 0.04 * rnd(i, 2)));
    const wy = sy0 + 1.2 + (sh - 2.4) * tri(rnd(i, 3) * 2 + t * (0.05 + 0.04 * rnd(i, 4)));
    const x = lx + (wx - lx) * k + Math.sin(t * 9 + i) * 0.12; const y = ly + (wy - ly) * k + Math.cos(t * 10 + i) * 0.12;
    const color = ice ? '#a9c4d8' : (i + Math.floor(i / 2)) % 2 ? '#c9b66a' : '#9fa4c0';
    dot(ctx, F, x, y, ice ? 0.62 : (i + Math.floor(i / 2)) % 2 ? 0.7 : 0.5, color);
  }
  ctx.globalAlpha = 1;
  say(ctx, ice ? 'ICE' : 'SALT', F.x(sx0 + sw / 2), F.y(capY), F.size(1.8, 6), { align: 'center', color: DUST });
  // The surroundings: particles on an energy ladder, stepping down as the system takes in its heat.
  const lx0 = sx0 + sw + 3; const lw = w * 0.26; const ly0 = top + 0.6; const ly1 = top + bodyH - 0.4;
  const yOf = n => ly1 - (n / (WAYS_RUNGS - 1)) * (ly1 - ly0);
  ctx.strokeStyle = DIM;
  for (let n = 0; n < WAYS_RUNGS; n++) { ctx.beginPath(); ctx.moveTo(F.x(lx0), F.y(yOf(n))); ctx.lineTo(F.x(lx0 + lw), F.y(yOf(n))); ctx.stroke(); }
  const taken = ease((tt - leave(0)) / (leave(SYS_N - 1) + 0.8 - leave(0)));
  const Tnow = T + (tempAfter(T, Math.sign(p.dH || 1) * WAYS_Q) - T) * taken;
  const rungs = waysRungs(Tnow);
  const per = new Map();
  const step = (lw - 2) / WAYS_N * 1.6;
  rungs.forEach(n => {
    const slot = per.get(n) || 0; per.set(n, slot + 1);
    dot(ctx, F, Math.min(lx0 + 1 + slot * step, lx0 + lw - 0.8), yOf(n) - 0.6, 0.5, PHOS);
  });
  say(ctx, 'SURROUNDINGS', F.x(lx0 + lw / 2), F.y(capY), F.size(1.8, 6), { align: 'center', color: DUST, maxW: F.len(lw + 2) });
  // The bars: arrangements gained by the system, and lost by the surroundings, at this temperature.
  const bx0 = lx0 + lw + 3; const bw = w - bx0 - 2;
  const bars = waysBars(f, T);
  const bar = (y, share, color, label) => {
    say(ctx, label, F.x(bx0), F.y(y - 2.2), F.size(1.6, 6), { color: DUST, maxW: F.len(bw) });
    ctx.strokeStyle = DIM; ctx.strokeRect(Math.round(F.x(bx0)) + 0.5, Math.round(F.y(y - 0.9)) + 0.5, Math.round(F.len(bw)), Math.round(F.len(1.8)));
    ctx.fillStyle = color; ctx.fillRect(F.x(bx0), F.y(y - 0.9), F.len(bw * clamp(share, 0, 1)), F.len(1.8));
  };
  say(ctx, 'WAYS', F.x(bx0), F.y(top + 0.6), F.size(1.8, 6), { color: AMBER, weight: 700 });
  bar(top + bodyH * 0.45, bars.gained, PHOS, `${ice ? 'ICE' : 'SALT'} GAINS`);
  bar(top + bodyH * 0.95, bars.lost, WARM, 'SURROUNDINGS LOSE');
}
