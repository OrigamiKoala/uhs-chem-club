/**
 * verdigris-flask-anims.js — the titration animations of Verdigris: the bench's own particle window (`ph-flask-window.js`) played from a
 * clock instead of a burette. Each scene is a list of the moments at which OH⁻ comes down to a place, so the animation and the bench show the
 * same molecules doing the same thing. Spread into `VERDIGRIS_ANIMS`.
 *
 *   one-for-one    four OH⁻ take the H⁺ of four H₃O⁺, one each (q9-titrate debrief)
 *   two-protons    two H₂SO₄ have made four H₃O⁺, which need four OH⁻ (q9-titrate debrief)
 *   dye-turns      with no H₃O⁺ left, OH⁻ takes the H⁺ off phenolphthalein and its ring turns pink (q9-titrate s6)
 *   dye-compare    methyl orange loses its H⁺ while an H₃O⁺ is left; phenolphthalein only once none is (q9-titrate s8)
 *   dye-weak       the same with acetic acid: methyl orange lets go while acetic acid is left, phenolphthalein after it (q6-titrate s5)
 *   half-shared    two of four acetic acids have reacted: as much acetate as acid (q6-titrate debrief)
 *   two-steps      one H2SO3 gives up one H+ to an OH-, then its second to another (q6-titrate s6)
 *   curve-strong   a titration curve drawn as it is poured, with the flask's molecules beside it (q6-titrate s1)
 *   water-or-buffer   H₃O⁺ into water stays; into acetic acid and acetate it gives its H⁺ away (q7-buffer s2)
 *   buffer-both       a buffer given an H₃O⁺, then an OH⁻ (q7-buffer s3)
 *   buffer-made       two OH⁻ turn half of four acetic acids into acetate (q7-buffer debrief)
 *   ammonia-buffer    the same two jobs done by ammonia and ammonium (q7-buffer s8)
 *   order-buffer      three ammonia to one ammonium, given an H₃O⁺ (boss debrief)
 *   give-take         NH₄⁺ gives an H⁺ to water; CO₃²⁻ takes one from it (boss phase 3)
 *   small-big         the same three H₃O⁺ into a little buffer and into a lot of it (q8-capacity s4)
 *   low-high          acetate gains H⁺ from H₃O⁺ at low pH; acetic acid loses it to OH⁻ at high pH (q8-capacity debrief)
 *   acid-on-hydroxide H₃O⁺ on Mg(OH)₂, which dissolves, and on AgCl, which does not (q8-capacity s8)
 */

import { paintFlaskWindow } from '../learn/table/kits/ph-flask-window.js';
import { INDICATOR_DYE, drawSpecies, drawProton, protonSite, nameSpecies } from '../learn/table/kits/ph-atoms.js';
import { mixCells, paintMixWindow } from '../learn/table/kits/ph-mix-window.js';
import { paintSolidWindow } from '../learn/table/kits/ph-solid.js';
import { put } from '../learn/table/kits/ph-flask.js';
import { titrationML } from '../learn/engine/phdata.js';
import { PLATE_COLORS } from '../learn/engine/plates.js';

const cl = n => Array(n).fill('Cl-');

/** One window in `b`, `play` being when each place, dye and spare OH⁻ changes (seconds into a loop of `T`). */
export function flaskPlay(ctx, b, clock, spec, play, T) {
  const t = clock % T;
  // A reward card's strip is wide and low: everything stands in one row there, and in two rows on a debrief slide.
  const cells = spec.places + (spec.dyes || 0) + (spec.spareCell ? 1 : 0);
  const wide = spec.oneRow || b.w / b.h > 4.2;
  const h = wide ? 35 : 52; const s = Math.min(b.h / h, b.w / (wide ? cells * 27 : spec.cols2 ? 54 : 62));
  const w = Math.min(wide ? cells * 48 : 104, b.w / s);
  const ox = b.x + (b.w - w * s) / 2; const oy = b.y + (b.h - h * s) / 2;
  const F = { x: v => ox + v * s, y: v => oy + v * s, len: v => v * s, size: k => k * s * 1.12 };
  const at = (list = [], n) => Array.from({ length: n }, (_, i) => (list[i] != null && t >= list[i] ? list[i] : Infinity));
  const count = list => list.filter(x => x !== Infinity).length;
  const m = { reacted: at(play.reacted, spec.places), lost: at(play.lost, spec.dyes || 0), spare: at(play.spare, 3) };
  const now = { reacted: count(m.reacted), lost: count(m.lost), spare: count(m.spare), dye: spec.dye || null };
  ctx.save();
  ctx.globalAlpha *= Math.max(0, Math.min(1, (T - t) / 0.5));
  paintFlaskWindow(ctx, F, { x: 0, y: 0, w, h }, { dyes: 0, cols: wide ? cells : spec.cols2 ? 2 : 3, full: Boolean(spec.cols2), ...spec }, now, m, t);
  ctx.restore();
}

const PH = INDICATOR_DYE.phenolphthalein; const MO = INDICATOR_DYE['methyl orange'];

const clamp01 = v => Math.max(0, Math.min(1, v));
const ease = v => { const u = clamp01(v); return u * u * (3 - 2 * u); };

/** One H2SO3 between two OH-: the right-hand one takes an H+ first, and only then the left-hand one. */
function twoSteps(ctx, b, { clock }) {
  const T = 8; const t = clock % T;
  const s = Math.min(b.h / 34, b.w / 84);
  const ox = b.x + b.w / 2; const oy = b.y + b.h * 0.42;
  const F = { x: v => ox + v * s, y: v => oy + v * s, len: v => v * s, size: k => k * s };
  const u = 4.6;
  ctx.save(); ctx.globalAlpha *= clamp01((T - t) / 0.5);
  const h1 = ease((t - 1.6) / 0.9); const h2 = ease((t - 4.6) / 0.9);
  const mid = h1 <= 0 ? 'H2SO3' : h2 <= 0 ? 'HSO3-' : 'SO3-2';
  drawSpecies(ctx, F, mid, 0, 0, u, { flip: true });
  nameSpecies(ctx, F, h1 >= 1 && h2 <= 0 ? 'HSO3-' : h2 >= 1 ? 'SO3-2' : h1 > 0 && h2 <= 0 ? 'H2SO3' : mid === 'SO3-2' ? 'HSO3-' : mid, 0, 17, 3.4, h1 >= 1 ? PLATE_COLORS.amber : PLATE_COLORS.text);
  for (const [side, from, hop] of [[1, 0.5, h1], [-1, 3.5, h2]]) {
    if (t < from) continue;
    const x = side * (25 + 16 * (1 - ease((t - from) / 1)));
    const flip = side > 0; const y = 1.25 * u;
    drawSpecies(ctx, F, hop >= 1 ? 'H2O*' : 'OH-', x, y, u, { flip });
    nameSpecies(ctx, F, hop >= 1 ? 'H2O' : 'OH-', x, 17, 3.4, hop >= 1 ? PLATE_COLORS.amber : PLATE_COLORS.text);
    if (hop > 0 && hop < 1) drawProton(ctx, F, protonSite('H2SO3', 0, 0, u, { flip: side < 0 }), protonSite('OH-', x, y, u, { flip }), hop, u);
  }
  ctx.restore();
}

const STRONG = { analyte: { type: 'strongAcid' }, c0: 0.1, V0: 25, ct: 0.1 };

/** pH against mL, each curve of `list` ([spec, ink]) drawn out to `v` mL, a dot at its end and a light line at pH 7. */
function plot(ctx, b, list, v, vMax = 50) {
  const k = Math.min(b.h / 40, b.w / 60); const fs = Math.max(11, 3.1 * k);
  const x0 = b.x + fs * 2.4; const y0 = b.y + fs * 1.3; const w = b.w - fs * 3.4; const h = b.h - fs * 3.6;
  const X = m => x0 + (m / vMax) * w; const Y = p => y0 + h - (p / 14) * h;
  ctx.fillStyle = '#14120f'; ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = PLATE_COLORS.steel; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, w, h);
  ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.moveTo(x0, Y(7)); ctx.lineTo(x0 + w, Y(7)); ctx.stroke(); ctx.setLineDash([]);
  const small = { color: PLATE_COLORS.dust };
  for (const p of [0, 7, 14]) put(ctx, String(p), x0 - fs * 0.5, Y(p), fs, { ...small, align: 'right' });
  put(ctx, 'pH', x0 - fs * 0.5, y0 + h * 0.25, fs, { ...small, align: 'right' });
  for (let m = 0; m < vMax; m += 25) put(ctx, String(m), X(m), y0 + h + fs * 0.9, fs, small);
  put(ctx, 'mL', x0 + w, y0 + h + fs * 0.9, fs, { ...small, align: 'right' });
  for (const [spec, ink] of list) {
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(2, k * 0.55); ctx.lineJoin = 'round'; ctx.beginPath();
    for (let m = 0; m <= v + 1e-9; m += 0.1) { const y = Y(titrationML(spec, m)); if (m) ctx.lineTo(X(m), y); else ctx.moveTo(X(m), y); }
    ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(X(v), Y(titrationML(spec, v)), Math.max(4, k), 0, Math.PI * 2); ctx.fill();
  }
}
const POUR = 6; const LOOP = 8.5;
const poured = clock => 40 * clamp01((clock % LOOP - 0.4) / POUR);
const whenAt = v => 0.4 + (v / 40) * POUR;
const INK = '#dcd6cc';

/** A mixing flask's window in `b`: what it holds (`spec`), and `events` as `[[seconds, 'acid' | 'base'], ...]` in a loop of `T`. */
function mixPlay(ctx, b, clock, spec, events, T, fade = true) {
  const t = clock % T;
  const start = mixCells(spec, []);
  // One row on a reward card's low strip, two rows on a debrief slide.
  const cols = b.w / b.h > 4 || start.length < 4 ? start.length : Math.ceil(start.length / 2);
  const rows = Math.ceil(start.length / cols);
  const s = Math.min(b.h / (rows * 19), b.w / (cols * 29));
  const w = Math.min(cols * 44, b.w / s); const h = rows * 19;
  const ox = b.x + (b.w - w * s) / 2; const oy = b.y + (b.h - h * s) / 2;
  const F = { x: v => ox + v * s, y: v => oy + v * s, len: v => v * s, size: k => k * s * 1.12 };
  const done = events.filter(([at]) => t >= at);
  ctx.save(); if (fade) ctx.globalAlpha *= clamp01((T - t) / 0.5);
  paintMixWindow(ctx, F, { x: 0, y: 0, w, h }, { cells: mixCells(spec, done.map(e => e[1])), cols, HA: spec.HA || 'CH3COOH', A: spec.A || 'CH3COO-' }, { t: done.map(e => e[0]) }, t, done.length);
  ctx.restore();
}
/** Two windows side by side, given the same things at the same moments. */
const beside = (left, right, events, T) => (ctx, b, { clock }) => {
  const g = 20; const [l, r] = [left, right].map(x => { const n = mixCells(x, []).length; return b.w / b.h > 4 || n < 4 ? n : Math.ceil(n / 2); });
  const w = (b.w - g) * (l / (l + r));
  mixPlay(ctx, { ...b, w }, clock, left, events, T);
  mixPlay(ctx, { ...b, x: b.x + w + g, w: b.w - g - w }, clock, right, events, T);
};
const one = (spec, events, T) => (ctx, b, { clock }) => mixPlay(ctx, b, clock, spec, events, T);
/** One H+ moving between an ion and a water molecule, in two panes: off NH4+, then onto CO3 2-. */
function giveTake(ctx, b, { clock }) {
  const T = 6; const t = clock % T; const hop = ease((t - 1.2) / 1.1); const done = hop >= 1;
  const w = (b.w - 20) / 2; const s = Math.min(b.h / 24, w / 44); const u = 3;
  ctx.save(); ctx.globalAlpha *= clamp01((T - t) / 0.5);
  [['NH4+', 'NH3', 'H2O', 'H3O+', true], ['CO3-2', 'HCO3-', 'H2O*', 'OH-', false]].forEach(([ion, ionAfter, water, waterAfter, gives], i) => {
    const ox = b.x + i * (w + 20) + w / 2; const oy = b.y + b.h * 0.42;
    const F = { x: v => ox + v * s, y: v => oy + v * s, len: v => v * s, size: k => k * s };
    ctx.strokeStyle = PLATE_COLORS.steel; ctx.lineWidth = 1; ctx.strokeRect(b.x + i * (w + 20) + 0.5, b.y + 0.5, w - 1, b.h - 1);
    const L = { x: -10, y: 0 }; const R = { x: 11, y: 0 }; const moving = hop > 0 && !done;
    drawSpecies(ctx, F, done ? ionAfter : moving && gives ? 'NH3' : ion, L.x, L.y, u);
    drawSpecies(ctx, F, done ? waterAfter : moving && !gives ? 'OH-' : water, R.x, R.y, u, { flip: true });
    const ink = done ? PLATE_COLORS.amber : PLATE_COLORS.text;
    nameSpecies(ctx, F, done ? ionAfter : ion, L.x, 10.5, 3, ink); nameSpecies(ctx, F, done ? waterAfter : 'H2O', R.x, 10.5, 3, ink);
    if (!moving) return;
    const a = protonSite(gives ? 'NH4+' : 'CO3-2', L.x, L.y, u); const c = protonSite('OH-', R.x, R.y, u, { flip: true });
    if (gives) drawProton(ctx, F, a, c, hop, u); else drawProton(ctx, F, c, a, hop, u);
  });
  ctx.restore();
}
function solids(ctx, b, { clock }) {
  // One dose of acid: four waters and an ion are as many as can be told apart in half a card.
  const T = 6; const t = clock % T; const g = 20; const w = (b.w - g) / 2; const done = [0.8].filter(x => t >= x);
  const s = Math.min(b.h / 38, w / 54); const W = Math.min(w / s, 66);
  ctx.save(); ctx.globalAlpha *= clamp01((T - t) / 0.5);
  [{ basic: true, cation: 'Mg+2', anion: 'OH-', units: 2 }, { basic: false, cation: 'Ag+', anion: 'Cl-', units: 2 }].forEach((p, i) => {
    const ox = b.x + i * (w + g) + (w - W * s) / 2; const oy = b.y + (b.h - 38 * s) / 2;
    const F = { x: v => ox + v * s, y: v => oy + v * s, len: v => v * s, size: k => k * s * 1.15 };
    paintSolidWindow(ctx, F, { x: 0, y: 0, w: W, h: 38 }, p, done.length, done, t);
  });
  ctx.restore();
}

/** One equilibrium arrow (shaft + open chevron head) from (x1, y) to (x2, y). */
function eqArrow(ctx, F, x1, x2, y, col, thick = 0.55, alpha = 1) {
  if (alpha <= 0.02) return;
  const dir = x2 > x1 ? 1 : -1;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.strokeStyle = col;
  ctx.lineWidth = Math.max(1.2, F.len(thick));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(F.x(x1), F.y(y));
  ctx.lineTo(F.x(x2), F.y(y));
  ctx.moveTo(F.x(x2 - dir * 2.4), F.y(y - 1.55));
  ctx.lineTo(F.x(x2), F.y(y));
  ctx.lineTo(F.x(x2 - dir * 2.4), F.y(y + 1.55));
  ctx.stroke();
  ctx.restore();
}

/**
 * Le Chatelier's Principle on CH3COOH + H2O <=> CH3COO- + H3O+.
 * Shows the two opposing reactions running together, then adding H3O+ (mode 'acid', shifts left to consume H3O+)
 * and, when mode === 'both', adding OH- to remove H3O+ (shifts right to replenish H3O+).
 */
function leChatelierBuffer(ctx, b, clock, mode = 'acid') {
  const T = mode === 'both' ? 9.0 : 6.5;
  const t = clock % T;
  const s = Math.min(b.h / 30, b.w / 108);
  const ox = b.x + b.w / 2;
  const oy = b.y + b.h * 0.48;
  const F = { x: v => ox + v * s, y: v => oy + v * s, len: v => v * s, size: k => k * s };
  const u = 2.65;
  const AMBER = PLATE_COLORS.amber;
  const TEXT = PLATE_COLORS.text;
  const STEEL = PLATE_COLORS.steel;

  const isBaseHalf = mode === 'both' && t >= 4.5;
  const local = isBaseHalf ? t - 4.5 : t;
  const addStart = mode === 'both' ? 0.9 : 1.8;
  const shiftStart = mode === 'both' ? 2.1 : 3.2;
  const shiftDur = 1.6;
  const hop = ease((local - shiftStart) / shiftDur);
  const done = hop >= 1;
  const drop = ease((local - addStart) / 0.85);
  const pulsing = local < addStart;
  const shiftingLeft = !isBaseHalf && local >= shiftStart;
  const shiftingRight = isBaseHalf && local >= shiftStart;

  ctx.save();
  ctx.globalAlpha *= clamp01((T - t) / 0.45);
  // Subtle left/right equilibrium frame
  const bx = -50; const by = -13; const bw = 100; const bh = 26;
  ctx.fillStyle = '#14120f';
  ctx.fillRect(F.x(bx), F.y(by), F.len(bw), F.len(bh));
  ctx.strokeStyle = STEEL; ctx.lineWidth = 1;
  ctx.strokeRect(F.x(bx), F.y(by), F.len(bw), F.len(bh));

  // Left side: CH3COOH + H2O
  const xHA = -35; const xW = -16;
  drawSpecies(ctx, F, shiftingRight && hop > 0 && !done ? 'CH3COO-' : 'CH3COOH', xHA, -0.5, u);
  nameSpecies(ctx, F, 'CH3COOH', xHA, 8.6, 2.7, shiftingRight && done ? AMBER : TEXT);
  put(ctx, '+', F.x(-23.6), F.y(-0.5), F.size(3.5), { color: PLATE_COLORS.dust, weight: 700 });
  drawSpecies(ctx, F, shiftingRight && hop > 0 && !done ? 'H2O' : 'H2O', xW, -0.5, u, { flip: true });
  nameSpecies(ctx, F, 'H2O', xW, 8.6, 2.7, TEXT);

  // Center: reversible equilibrium arrows
  const pulse = 0.55 + 0.35 * Math.sin(clock * 4.5);
  const fwdCol = shiftingRight ? AMBER : TEXT;
  const revCol = shiftingLeft ? AMBER : TEXT;
  const fwdThick = shiftingRight ? 1.05 : pulsing ? 0.55 : 0.35;
  const revThick = shiftingLeft ? 1.05 : pulsing ? 0.55 : 0.35;
  const fwdAlpha = shiftingRight ? 1 : pulsing ? pulse : 0.25;
  const revAlpha = shiftingLeft ? 1 : pulsing ? (1.25 - pulse) : 0.25;
  eqArrow(ctx, F, -7.2, 7.2, -2.5, fwdCol, fwdThick, fwdAlpha);
  eqArrow(ctx, F, 7.2, -7.2, 2.5, revCol, revThick, revAlpha);

  // Right side: CH3COO- + H3O+
  const xA = 18; const xH = 38;
  drawSpecies(ctx, F, 'CH3COO-', xA, -0.5, u);
  nameSpecies(ctx, F, 'CH3COO-', xA, 8.6, 2.7, shiftingLeft && done ? AMBER : TEXT);
  put(ctx, '+', F.x(29.8), F.y(-0.5), F.size(3.5), { color: PLATE_COLORS.dust, weight: 700 });
  drawSpecies(ctx, F, 'H3O+', xH, -0.5, u, { flip: true });
  nameSpecies(ctx, F, 'H3O+', xH, 8.6, 2.7, TEXT);

  // Disturbance particle entering from above right
  if (local >= addStart) {
    const enterY = -10.5 + 4.8 * drop;
    if (!isBaseHalf) {
      // Added H3O+ arrives near CH3COO-, glows amber, then shifts left as H+ hops to CH3COO-
      const pX = shiftingLeft ? 38 - 14 * hop : 38;
      const pY = shiftingLeft ? enterY - 0.5 * hop : enterY;
      ctx.save();
      ctx.globalAlpha *= done ? 0.35 : 1;
      drawSpecies(ctx, F, hop >= 1 ? 'H2O' : 'H3O+', pX, pY, u * 0.85, { flip: true });
      nameSpecies(ctx, F, hop >= 1 ? 'H2O' : 'H3O+', pX, pY - 4.4, 2.2, AMBER);
      ctx.restore();
      if (shiftingLeft && hop > 0 && hop < 1) {
        drawProton(ctx, F, protonSite('H3O+', pX, pY, u * 0.85, { flip: true }), protonSite('CH3COO-', xA, -0.5, u), hop, u * 0.9);
      }
    } else {
      // Added OH- arrives beside H3O+ on the right, turning it to H2O; left CH3COOH donates H+ to H2O to replace it
      const pX = 38 + (1 - drop) * 8;
      drawSpecies(ctx, F, hop >= 1 ? 'H2O*' : 'OH-', pX, enterY, u * 0.85, { flip: true });
      nameSpecies(ctx, F, hop >= 1 ? 'H2O' : 'OH-', pX, enterY - 4.4, 2.2, AMBER);
      if (shiftingRight && hop > 0 && hop < 1) {
        drawProton(ctx, F, protonSite('CH3COOH', xHA, -0.5, u), protonSite('H2O', xW, -0.5, u, { flip: true }), hop, u * 0.9);
      }
    }
  }
  ctx.restore();
}

export const VERDIGRIS_FLASK_ANIMS = {
  'curve-strong': (ctx, b, { clock }) => {
    // The curve and the flask at the same moment: the pH jumps as the last H3O+ goes.
    const w = Math.min(b.w * 0.42, b.h * 1.8);
    plot(ctx, { ...b, w }, [[STRONG, INK]], poured(clock));
    flaskPlay(ctx, { ...b, x: b.x + w + 14, w: b.w - w - 14 }, clock, { acid: 'H3O+', places: 2, stand: cl(2), spareCell: true, oneRow: true },
      { reacted: [whenAt(12.5), whenAt(25)], spare: [whenAt(27)] }, LOOP);
  },
  'water-or-buffer': (ctx, b, { clock }) => leChatelierBuffer(ctx, b, clock, 'acid'),
  'buffer-both': (ctx, b, { clock }) => leChatelierBuffer(ctx, b, clock, 'both'),
  'buffer-made': one({ ha: 4 }, [[0.8, 'base'], [2.8, 'base']], 6.5),
  'ammonia-buffer': one({ a: 2, ha: 2, HA: 'NH4+', A: 'NH3' }, [[0.8, 'acid'], [3.4, 'base']], 7),
  'order-buffer': one({ a: 3, ha: 1, HA: 'NH4+', A: 'NH3' }, [[0.8, 'acid']], 5),
  'give-take': giveTake,
  'small-big': beside({ a: 1, ha: 1 }, { a: 3, ha: 3 }, [[0.8, 'acid'], [2.8, 'acid'], [4.8, 'acid']], 8.5),
  'low-high': (ctx, b, { clock }) => {
    const w = (b.w - 20) / 2;
    mixPlay(ctx, { ...b, w }, clock, { a: 2 }, [[0.8, 'acid'], [2.6, 'acid']], 6);
    mixPlay(ctx, { ...b, x: b.x + w + 20, w }, clock, { ha: 2 }, [[0.8, 'base'], [2.6, 'base']], 6);
  },
  'acid-on-hydroxide': solids,
  'half-shared': (ctx, b, { clock }) => flaskPlay(ctx, b, clock, { acid: 'CH3COOH', places: 4, stand: [], cols2: true }, { reacted: [0.8, 2.2] }, 7),
  'dye-weak': (ctx, b, { clock }) => {
    const w = (b.w - 24) / 2; const base = { acid: 'CH3COOH', places: 1, stand: [], dyes: 1, oneRow: true };
    flaskPlay(ctx, { ...b, w }, clock, { ...base, dye: MO }, { lost: [1.0], reacted: [4.0] }, 7.5);
    flaskPlay(ctx, { ...b, x: b.x + w + 24, w }, clock, { ...base, dye: PH }, { reacted: [1.0], lost: [4.0] }, 7.5);
  },
  'two-steps': twoSteps,
  'one-for-one': (ctx, b, { clock }) => flaskPlay(ctx, b, clock, { acid: 'H3O+', places: 4, stand: cl(4), cols2: true }, { reacted: [0.7, 2.0, 3.3, 4.6] }, 8),
  'two-protons': (ctx, b, { clock }) => flaskPlay(ctx, b, clock, { acid: 'H3O+', places: 4, stand: ['SO4-2', 'SO4-2'], cols2: true }, { reacted: [0.7, 0.9, 3.0, 3.2] }, 7),
  'dye-turns': (ctx, b, { clock }) => flaskPlay(ctx, b, clock, { acid: 'H3O+', places: 3, stand: cl(3), dyes: 2, dye: PH }, { reacted: [0.6, 1.8, 3.0], lost: [4.6, 5.0] }, 9),
  'dye-compare': (ctx, b, { clock }) => {
    const w = (b.w - 24) / 2; const base = { acid: 'H3O+', places: 1, stand: cl(1), dyes: 1, oneRow: true };
    flaskPlay(ctx, { ...b, w }, clock, { ...base, dye: MO }, { lost: [1.0], reacted: [4.0] }, 7.5);
    flaskPlay(ctx, { ...b, x: b.x + w + 24, w }, clock, { ...base, dye: PH }, { reacted: [1.0], lost: [4.0] }, 7.5);
  }
};
