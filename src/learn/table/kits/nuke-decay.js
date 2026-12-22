/**
 * kits/nuke-decay.js — Cinder Halo's decaying sample (`ndecay`).
 *
 * One or two grids of nuclei on one clock. Each nucleus decays at its own moment (`decayTimes` in `nucdata.js`: the moments are spread so
 * a grid keeps to the large-sample law, and the fixture says so). A decayed nucleus is drawn as the nucleus it became (`daughter`, named
 * in a key on the plot beside `parent`); as the clock moves, each one that decays flashes and sends out what it gives off (`emit`). "Wait" moves the clock one step on,
 * "Back" one step back. Beside the grid a plot of what is left (or of its natural log, a straight line for first-order decay) fills in
 * point by point as the clock moves; nothing is drawn ahead of the clock. In counter mode the rig prints a count rate (in step with the
 * nuclei left) instead of a count of nuclei.
 */

import { decayTimes, gridLeft, scatter } from '../../engine/nucdata.js';
import { registerFixture } from './nuke-registry.js';
import { C, frameOf, say, title, foot, box, key, keyRow, progress, commas, clamp, fadeTo } from './nuke-draw.js';
import { paintScene, sceneDress, since } from './lantern-scene.js';

/** The colour of a nucleus that has decayed into another (steel grey-blue; the parent is ochre). */
const DAUGHTER = '#7d8aa0';

/**
 * @param {object} o `grids` [{ N0, seed, label }]; `half` the half-life in clock units; `unit` the clock's unit word (singular);
 *   `step` clock units per tap; `max` the clock's end; `plot` 'count' | 'ln' | null; `rate` a count rate at time 0 (counter mode) with
 *   `rateUnit`, `rateDp` decimals.
 */
export function ndecayFixture(id, at, { grids = [{ N0: 256, seed: 7 }], half, unit = 'day', step = 1, bigStep = 0, max = 24, plot = 'count', rate = null, rateUnit = 'counts per minute', rateDp = 0, parent = null, daughter = null, emit = 'beta', w = 116, h = 58, title: ttl = 'Decaying sample' } = {}) {
  return {
    id, kind: 'ndecay', label: ttl, at: { ...at }, size: { w, h }, noRun: true,
    dials: { t: { min: 0, max: Math.round(max / step), step: 1, value: 0, label: 'Clock' } },
    props: { grids, half, unit, step, bigStep, max, plot, rate, rateUnit, rateDp, parent, daughter, emit, hidden: ['t'] }
  };
}
/** The clock's time, in its units. */
export const clockOf = (state, id) => Math.round(state.fixtures[id].dials.t.value) * state.fixtures[id].props.step;
/** Nuclei left in grid `g` at time `t`. */
export function leftIn(f, g, t) {
  const G = f.props.grids[g];
  return gridLeft(decayTimes(G.N0, f.props.half, G.seed ?? 7), t);
}
/** The count rate at time `t` (counter mode): in step with the nuclei left, by the law. */
export const rateAt = (f, t) => f.props.rate * Math.pow(2, -t / f.props.half);
export const decayRead = (state, id) => { const f = state.fixtures[id]; const t = clockOf(state, id); return { t, left: f.props.grids.map((_, g) => leftIn(f, g, t)), rate: f.props.rate != null ? rateAt(f, t) : null }; };

const plural = (n, word) => `${word}${n === 1 ? '' : 's'}`;
const keysOf = f => {
  const wait = `Wait ${f.props.step === 1 ? '1' : commas(f.props.step)} ${plural(f.props.step, f.props.unit)}`;
  const labels = ['Back', wait];
  const steps = [-1, 1];
  if (f.props.bigStep) {
    labels.push(`Wait ${commas(f.props.bigStep * f.props.step)} ${plural(f.props.bigStep * f.props.step, f.props.unit)}`);
    steps.push(f.props.bigStep);
  }
  const zs = keyRow(labels, 0, 1.0, { h: 4.6 });
  const width = zs[zs.length - 1].x1;
  return zs.map((z, i) => ({ ...z, x0: z.x0 + f.size.w - width - 2, x1: z.x1 + f.size.w - width - 2, step: steps[i], text: labels[i] }));
};
const fmtRate = (f, v) => (f.props.rateDp ? v.toFixed(f.props.rateDp) : commas(v));

/** Where the grids sit, in fixture units: their top and their width (each grid is square). */
function gridGeom(f) {
  const gTop = 8; const gH = f.size.h - gTop - 9;
  return { gTop, gW: Math.min(gH, (f.size.w * 0.42) / f.props.grids.length - 2) };
}

/**
 * The grids' nuclei at clock step `steps`, `k` of the way through the last step (0 to 1): each a ball shaking a little in its place (the
 * atoms of a solid), ochre while it is the parent, steel once it has become the daughter, amber as it decays; what it gives off leaves in a
 * direction of its own and fades. A scene (`lantern-scene.js`): flat at 3D Off, standing at 3D On.
 */
export function gridShapes(f, steps, k, clock) {
  const p = f.props;
  const t = steps * p.step;
  const { gTop, gW } = gridGeom(f);
  const out = [];
  p.grids.forEach((G, gi) => {
    const times = decayTimes(G.N0, p.half, G.seed ?? 7);
    const side = Math.round(Math.sqrt(G.N0));
    const gx = 2.5 + gi * (gW + 3); const cell = gW / side;
    const r = cell * 0.36; const shake = cell * 0.05;
    for (let i = 0; i < G.N0; i++) {
      const x = gx + (i % side + 0.5) * cell + Math.sin(clock * 7 + i * 1.9) * shake;
      const y = gTop + (Math.floor(i / side) + 0.5) * cell + Math.cos(clock * 6 + i * 2.7) * shake;
      const gone = times[i] <= t + 1e-9;
      const justNow = gone && times[i] > t - p.step + 1e-9 && k < 1;
      // A decayed nucleus is the nucleus it became (drawn in the daughter's colour), not a gap.
      out.push({ t: 'ball', x, y, r, c: gone ? (justNow && k < 0.4 ? C.amber : DAUGHTER) : C.alpha, z: 0 });
      if (justNow && p.emit) {
        const a = (scatter(`ndecay:${gi}:${i}`) * 0.5 + 0.5) * Math.PI * 2;
        const d = cell * (0.5 + k * 2.6);
        const dim = 1 - clamp(1.3 - k, 0, 1);
        if (p.emit === 'gamma') {
          const x0 = x + Math.cos(a) * cell * 0.4; const y0 = y + Math.sin(a) * cell * 0.4;
          out.push({ t: 'wave', x: x0 + Math.cos(a) * d / 2, y: y0 + Math.sin(a) * d / 2, ang: a, len: d, lam: d, amp: cell * 0.18, c: fadeTo(C.gamma, dim), w: 0.14, z: r });
        } else {
          // It flies out across the grid and stops at the grid's edge, so it never crosses the plot or leaves the fixture.
          const er = cell * 0.14;
          const ex = clamp(x + Math.cos(a) * d, gx + er, gx + gW - er); const ey = clamp(y + Math.sin(a) * d, gTop + er, gTop + gW - er);
          out.push({ t: 'ball', x: ex, y: ey, r: er, c: fadeTo(p.emit === 'alpha' ? C.alpha : C.e, dim), z: r });
        }
      }
    }
  });
  return out;
}
/** The grids stood up at 3D On: the same scene, the step's change timed from the moment the clock moved. */
function gridScene(f, state, t, mem) {
  const steps = Math.round(f.dials.t.value);
  return gridShapes(f, steps, clamp(since(mem, 'clock', steps, t) / 1.2, 0, 1), t);
}

function paintDecay(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  title(ctx, f, F, b);
  for (const z of keysOf(f)) key(ctx, F, z, z.text);
  const steps = Math.round(f.dials.t.value);
  const t = steps * p.step;
  // The grids, left of the plot. A nucleus that has decayed since the clock last moved fades as the change plays. At 3D On the plate
  // keeps the words and the dress stands the nuclei up.
  const k = progress(`${f.id}:clock`, b, steps + 1, 1.2);
  const { gTop, gW } = gridGeom(f);
  p.grids.forEach((G, gi) => box(ctx, F, 2.5 + gi * (gW + 3) - 0.4, gTop - 0.4, gW + 0.8, gW + 0.8, C.win, C.steel));
  paintScene(ctx, F, b, gridShapes(f, steps, k, b.clock || 0));
  p.grids.forEach((G, gi) => {
    const times = decayTimes(G.N0, p.half, G.seed ?? 7);
    const gx = 2.5 + gi * (gW + 3);
    const left = gridLeft(times, t);
    say(ctx, p.rate != null ? `${G.label || ''}` : `${commas(left)} of ${commas(G.N0)} left`, F.x(gx + gW / 2), F.y(gTop + gW + 2.6), F.size(1.7, 6.2), { align: 'center', color: C.text, weight: 600, maxW: F.len(gW + 2) });
  });
  // The clock and (counter mode) the count rate.
  const clock = `${commas(t)} ${plural(t, p.unit)}`;
  foot(ctx, f, F, p.rate != null ? `${clock} · ${fmtRate(f, rateAt(f, t))} ${p.rateUnit}` : clock, C.text);
  if (!p.plot) return;
  // The plot: what is left (the fraction left when comparing two sample sizes, so both share one curve), or ln of it.
  const px0 = 2.5 + p.grids.length * (gW + 3) + 9; const px1 = f.size.w - 3; const py0 = 12.6; const py1 = f.size.h - 9.5;
  const N0 = p.grids[0].N0;
  const fracMode = p.grids.length > 1 && p.plot !== 'ln' && p.rate == null;
  const ln = p.plot === 'ln';
  const top = fracMode ? 1 : p.rate != null ? p.rate : N0;
  const yOf = v => (ln ? py1 - (Math.log(Math.max(v, 1)) / Math.log(N0)) * (py1 - py0) : py1 - (v / top) * (py1 - py0));
  const xOf = tt => px0 + (tt / p.max) * (px1 - px0);
  box(ctx, F, px0, py0, px1 - px0, py1 - py0, C.win, C.dust);
  const line = (x0, y0, x1, y1, c, w = 1) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(y0)); ctx.lineTo(F.x(x1), F.y(y1)); ctx.stroke(); ctx.lineWidth = 1; };
  // A line and its number at each quarter of the start, so a height can be read off.
  if (!ln) for (const q of [0, 0.25, 0.5, 0.75, 1]) {
    if (q > 0 && q < 1) line(px0, yOf(q * top), px1, yOf(q * top), '#4a443b');
    const v = q * top; const word = fracMode ? (q === 0 || q === 1 ? String(q) : String(q)) : p.rateDp ? v.toFixed(p.rateDp) : commas(v);
    say(ctx, word, F.x(px0 - 0.9), F.y(yOf(v)), F.size(1.75, 7), { align: 'right', color: C.dust, maxW: F.len(8) });
  }
  // Whole numbers along the bottom: quarters of the run, or thirds when quarters are not whole.
  const parts = Number.isInteger(p.max / 4) ? 4 : 3; const every = p.max / parts;
  for (let i = 0; i <= parts; i++) {
    const tt = every * i;
    if (i > 0 && i < parts) line(xOf(tt), py0, xOf(tt), py1, '#332e28');
    say(ctx, commas(tt), F.x(xOf(tt)), F.y(py1 + 2.2), F.size(1.75, 7), { align: i === parts ? 'right' : 'center', color: C.dust });
  }
  say(ctx, ln ? 'ln(nuclei left)' : fracMode ? 'Fraction left' : p.rate != null ? 'Count rate' : 'Nuclei left', F.x(px0), F.y(py0 - 1.9), F.size(1.9, 7.5), { color: C.text, weight: 600 });
  say(ctx, `${p.unit[0].toUpperCase()}${p.unit.slice(1)}s →`, F.x(px1), F.y(py1 + 5.6), F.size(1.9, 7.5), { align: 'right', color: C.text, weight: 600 });
  // What each colour of the grid is, under the grid's own count.
  if (p.parent && p.daughter) {
    const ky = f.size.h - 3.2; const sw = Math.max(5, F.len(1.5)); let kx = px1;
    ctx.font = `600 ${F.size(1.8, 7)}px "JetBrains Mono", monospace`;
    for (const [word, c] of [[p.daughter, DAUGHTER], [p.parent, C.alpha]]) {
      const wide = ctx.measureText(word).width / (F.len(1) || 1);
      say(ctx, word, F.x(kx - 13), F.y(ky), F.size(1.8, 7), { align: 'right', color: C.text, weight: 600 });
      ctx.fillStyle = c; ctx.fillRect(F.x(kx - 13 - wide - 1.5) - sw / 2, F.y(ky) - sw / 2, sw, sw);
      kx -= wide + 5;
    }
  }
  // What has been seen so far, joined point to point; nothing is drawn ahead of the clock.
  p.grids.forEach((G, gi) => {
    const times = decayTimes(G.N0, p.half, G.seed ?? 7);
    const at = s => { const v = p.rate != null ? rateAt(f, s * p.step) : gridLeft(times, s * p.step); return [xOf(s * p.step), clamp(yOf(fracMode ? v / G.N0 : v), py0, py1)]; };
    const c = gi ? C.e : C.amber;
    for (let s = 1; s <= steps; s++) line(...at(s - 1), ...at(s), c, gi ? 1.4 : 2.6);
    for (let s = 0; s <= steps; s++) {
      const [x, y] = at(s); const r = s === steps ? Math.max(5, F.len(1.0)) : Math.max(2.6, F.len(0.5));
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), gi ? r * 0.6 : r, 0, Math.PI * 2); ctx.fill();
    }
  });
}

registerFixture('ndecay', {
  paint: paintDecay,
  live: () => true,
  dress3d: (f, state, c) => sceneDress(f, state, c, gridScene, { caps: { ball: 700, seg: 1400, ring: 1, glass: 1, disc: 1 } }),
  tapZones: f => keysOf(f).map(z => ({ x0: z.x0, x1: z.x1, y0: z.y0, y1: z.y1, dial: 't', step: z.step }))
});
