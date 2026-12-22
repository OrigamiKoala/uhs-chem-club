/**
 * kits/ph-strip.js — the fraction strip (`phstrip`), registered on the ph kit. Verdigris's `q8-capacity`.
 *
 *   STRIP  a flat plot of how much of a weak acid is in its acid form (HA) and how much in its base form (A⁻) at each pH, from
 *          `engine/phdata.js` `fractions(pKa, pH)`. A dial sets the pH (2 to 8, steps of a half); the strip draws each curve ONLY over the
 *          pH range the dial has been moved across (`dialed` keeps it), never the whole curve, and prints the two percentages at the
 *          dial. In indicator mode the two forms are two colours and a swatch shows the solution's colour, the two colours mixed in
 *          the proportion of the forms. Below stand four molecules, as many of them without their H⁺ as that share rounds to. Several acids share the one
 *          pH dial: a curve of each acid form, and a row of molecules for each.
 *
 * Flat things are drawn flat: the strip has no 3D dress. A thin wrapper over the planner; a painter decides nothing.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './ph-registry.js';
import { isRevealed } from './commit-gate.js';
import { frameOf } from './matter-draw.js';
import { fractions } from '../../engine/phdata.js';
import { ACID_INK, BASE_INK } from './ph-read.js';
import { drawSpecies, drawDye, EL } from './ph-atoms.js';
import { put, ball } from './ph-flask.js';
import './ph-strip-tour.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const AMBER = PLATE_COLORS.amber;

export const PH_MIN = 2;
export const PH_MAX = 8;
const RED = [192, 80, 58];
const YELLOW = [212, 177, 60];
const mix = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`;

/** The strip's reading: the acid on the dial, the pH, the range painted so far and the percentages at the dial. */
export function stripRead(state, fid) {
  const f = state.fixtures[fid];
  const p = f.props;
  const pH = f.dials.ph.value;
  const ai = 0;
  const acid = p.acids[ai];
  const reach = p.reach[ai] || { lo: pH, hi: pH };
  const fr = fractions(acid.pKa, pH);
  const HA = Math.round(fr.HA * 100);
  return { f, pH, acid, ai, lo: reach.lo, hi: reach.hi, fr, pctHA: HA, pctA: 100 - HA };
}

const MULTI_INKS = [
  ['#d99423', '#a66b1a'],
  ['#78a142', '#4c8c64'],
  ['#6f8fb0', '#5a6fa8']
];

function paintStrip(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const r = stripRead(state, f.id);
  const w = f.size.w;
  // Align plot left/right edges with the pH dial track (margin 10) so the knob and cursor line up vertically.
  const x0 = p.margin ?? 10; const pw = w - x0 * 2; const y0 = p.plotTop; const ph = p.plotH;
  const X = v => x0 + ((v - PH_MIN) / (PH_MAX - PH_MIN)) * pw;
  const Y = v => y0 + ph - (v / 100) * ph;
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(x0), F.y(y0), F.len(pw), F.len(ph));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(x0)) + 0.5, Math.round(F.y(y0)) + 0.5, Math.round(F.len(pw)), Math.round(F.len(ph)));
  const size = F.size(2.5, 7.5);
  for (const v of [0, 50, 100]) {
    ctx.strokeStyle = '#2a2622'; ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(Y(v))); ctx.lineTo(F.x(x0 + pw), F.y(Y(v))); ctx.stroke();
    put(ctx, String(v), F.x(x0 - 1.4), F.y(Y(v)), size, { align: 'right', color: DUST });
  }
  for (let v = PH_MIN; v <= PH_MAX; v++) put(ctx, String(v), F.x(X(v)), F.y(y0 + ph + 2.8), size, { color: DUST });
  put(ctx, 'pH', F.x(x0 + pw + 3.2), F.y(y0 + ph + 2.8), size, { align: 'left', color: DUST });
  put(ctx, '% of molecules', F.x(x0), F.y(y0 - 2.6), F.size(2.4, 6.8), { align: 'left', color: DUST });
  const multi = p.acids.length > 1;
  const inkFor = idx => (p.indicator
    ? [mix(RED, RED, 0), mix(YELLOW, YELLOW, 0)]
    : multi ? MULTI_INKS[idx % MULTI_INKS.length] : [ACID_INK, BASE_INK]);
  const [inkHA, inkA] = inkFor(r.ai);
  // Draw curves over each acid's explored pH range; keep previously explored acids visible as ghost curves.
  const drawCurve = (acid, reach, key, ink, ghost = false) => {
    if (!reach) return;
    ctx.save();
    if (ghost) { ctx.globalAlpha = 0.42; ctx.setLineDash([4, 3]); }
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(ghost ? 1.2 : 1.8, F.len(ghost ? 0.35 : 0.55)); ctx.beginPath();
    let first = true;
    for (let v = reach.lo; v <= reach.hi + 1e-9; v += 0.1) {
      const q = fractions(acid.pKa, Math.min(v, reach.hi));
      const px = F.x(X(Math.min(v, reach.hi))); const py = F.y(Y(q[key] * 100));
      if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py);
    }
    if (reach.hi === reach.lo) { ctx.lineTo(F.x(X(reach.hi)) + 0.01, F.y(Y(fractions(acid.pKa, reach.hi)[key] * 100))); }
    ctx.stroke();
    ctx.restore();
  };
  if (multi) p.acids.forEach((ac, j) => drawCurve(ac, { lo: r.lo, hi: r.hi }, 'HA', inkFor(j)[0]));
  if (!multi) { drawCurve(r.acid, { lo: r.lo, hi: r.hi }, 'HA', inkHA, false); drawCurve(r.acid, { lo: r.lo, hi: r.hi }, 'A', inkA, false); }
  // The dial's pH: a line, and a dot on each curve.
  ctx.strokeStyle = AMBER; ctx.beginPath(); ctx.moveTo(F.x(X(r.pH)), F.y(y0)); ctx.lineTo(F.x(X(r.pH)), F.y(y0 + ph)); ctx.stroke();
  const dots = multi ? p.acids.map((ac, j) => [fractions(ac.pKa, r.pH).HA, inkFor(j)[0]]) : [[r.fr.HA, inkHA], [r.fr.A, inkA]];
  for (const [share, ink] of dots) { ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(F.x(X(r.pH)), F.y(Y(share * 100)), Math.max(2.2, F.len(0.75)), 0, Math.PI * 2); ctx.fill(); }
  const hidePct = p.hidePct && !isRevealed(state, f.id);
  let by = y0 + ph + 8.5;
  if (multi) {
    // One row for each acid at the marker's pH: its name, its two shares, and four of its molecules.
    p.acids.forEach((ac, j) => {
      const y = by + 4 + j * ROW; const s = fractions(ac.pKa, r.pH); const pct = Math.round(s.HA * 100);
      put(ctx, ac.name, F.x(3), F.y(y), F.size(3, 7.5), { align: 'left', color: inkFor(j)[0], weight: 700 });
      put(ctx, `${pct}% $${ac.texHA}$`, F.x(24), F.y(y), F.size(3, 7.5), { align: 'left', color: PLATE_COLORS.text, weight: 700 });
      put(ctx, `${100 - pct}% $${ac.texA}$`, F.x(48), F.y(y), F.size(3, 7.5), { align: 'left', color: PLATE_COLORS.text, weight: 700 });
      forms(ctx, F, ac, inkFor(j)[0], s.A, { x: 70, w: w - 73, y, u: 2.1 }, b.clock || 0);
    });
    return;
  }
  const label = (form, tex, pct) => `${tex ? `$${tex}$` : form}${hidePct ? '' : ` ${pct}%`}`;
  put(ctx, label(r.acid.HA, r.acid.texHA, r.pctHA), F.x(x0), F.y(by), F.size(3.3, 8.5), { align: 'left', color: inkHA, weight: 700 });
  put(ctx, label(r.acid.A, r.acid.texA, r.pctA), F.x(x0 + pw), F.y(by), F.size(3.3, 8.5), { align: 'right', color: inkA, weight: 700 });
  if (p.indicator) {
    ctx.fillStyle = mix(RED, YELLOW, r.fr.A); ctx.fillRect(F.x(w / 2 - 14), F.y(by - 2.4), F.len(28), F.len(4.8));
    ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(w / 2 - 14)) + 0.5, Math.round(F.y(by - 2.4)) + 0.5, Math.round(F.len(28)), Math.round(F.len(4.8)));
  }
  forms(ctx, F, r.acid, inkHA, r.fr.A, { x: 3, w: w - 6, y: by + 10.5, u: 2.7 }, b.clock || 0);
}

const SHOWN = 4; const ROW = 11;
/** Four molecules of an acid, as many of them without their H⁺ as the share `A` rounds to. */
function forms(ctx, F, acid, ink, A, { x, w, y, u }, clock) {
  const bare = Math.round(SHOWN * A);
  for (let i = 0; i < SHOWN; i++) {
    const cx = x + ((i + 0.5) / SHOWN) * w + Math.sin(clock * 1.2 + i * 1.9) * 0.25; const cy = y + Math.cos(clock + i * 2.4) * 0.25;
    const held = i < SHOWN - bare;
    if (acid.dye) drawDye(ctx, F, acid.dye, held, cx, cy, u, !held);
    else if (acid.species) drawSpecies(ctx, F, acid.species[held ? 0 : 1], cx, cy, u);
    else {
      ball(ctx, F.x(cx), F.y(cy), F.len(1.2 * u), ink, acid.letter);
      if (held) ball(ctx, F.x(cx + 1.6 * u), F.y(cy), F.len(0.6 * u), EL.H, 'H');
    }
  }
}


/** Keep the pH range the hand has moved the dial across, per acid. */
function dialed(state, f) {
  const r = stripRead(state, f.id);
  const reach = { ...f.props.reach };
  const cur = reach[r.ai];
  reach[r.ai] = cur ? { lo: Math.min(cur.lo, r.pH), hi: Math.max(cur.hi, r.pH) } : { lo: r.pH, hi: r.pH };
  return { props: { reach } };
}

registerFixture('phstrip', { bodies3d: true, paint: paintStrip, dialed, live: () => true });

/**
 * A fraction strip. `acids`: `[{ name, pKa, HA, A }]` (one for a plain strip, several for a comparison; `species`, `dye` or `letter` says how its molecules are drawn, `texHA`/`texA` name them); `indicator` draws the two forms as
 * two colours with a swatch; `start` is the pH the dial begins at (and the first point painted).
 */
export function stripFixture(id, at, { acids, indicator = false, start = 5, w = 84, plotH = 22, title = 'Fraction strip', hidePct = false, noDials = false } = {}) {
  const dials = { ph: { min: PH_MIN, max: PH_MAX, step: 0.5, value: start, label: 'pH' } };
  const nd = noDials ? 0 : Object.keys(dials).length;
  const rowPitch = nd > 1 ? 10.5 : 6.0;
  const plotTop = 9.5;
  const bottomPad = 6.5;
  const dialBlock = nd ? (nd - 1) * rowPitch + 12.5 : 3.5;
  const h = Math.round((plotTop + plotH + 8.5 + (acids.length > 1 ? acids.length * ROW + 2 : 17) + dialBlock) * 10) / 10;
  return {
    fixture: {
      id, kind: 'phstrip', label: title, at: { ...at }, size: { w, h }, noRun: true, dials,
      props: { backdrop: true, ...(noDials ? { hidden: ['ph'] } : { dialsBelow: true, bottomPad, rowPitch }), margin: 10, grab: { ph: 3.5 }, acids, indicator, plotTop, plotH, reach: { 0: { lo: start, hi: start } }, ...(hidePct ? { hidePct: true } : {}) }
    },
    size: { w, h }
  };
}
