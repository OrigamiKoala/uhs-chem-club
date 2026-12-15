/**
 * story-scenes-teeter-q5.js — the story painter of Teeter's bench 5 (`q5-ice`), spread into `TEETER_SCENES` (`story-scenes-teeter.js`).
 * A 960-wide plate, a pure function of `t`. Single bar per substance with dotted starting outline, numbers atop bars, and difference
 * labeled by x in beat 0 (no 5% dotted line).
 */

import { Q5, iceAmounts } from '../learn/engine/eqdata.js';
import { C, text, ground, win, ease } from './story-kit.js';

const INK = ['#c0652b', '#6f8fb0', '#8a9a5b'];
const fs = h => Math.max(13, h * 0.042);

function panel(ctx, x, y, w, h, cols, max, k, { showDelta = false } = {}) {
  ctx.fillStyle = '#100f0c'; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = C.steel; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  const base = y + h - 38; const full = h - 84;
  const cw = w / cols.length;
  const bw = 54;
  cols.forEach((c, i) => {
    const sh = (c.init / max) * full;
    const eh = (c.now / max) * full;
    const cx = x + i * cw + cw / 2;
    ctx.fillStyle = INK[i % 3];
    ctx.fillRect(cx - bw / 2, base - eh, bw, Math.max(1, eh));
    if (c.init > 0) {
      ctx.strokeStyle = C.dust; ctx.setLineDash([5, 4]);
      ctx.strokeRect(cx - bw / 2, base - sh, bw, sh);
      ctx.setLineDash([]);
    }
    // Live number on top of the bar
    text(ctx, c.now.toFixed(2), cx, base - eh - 16, { size: 19, color: C.amber, weight: 700 });
    // Difference bracket labeled -x / +2x
    if (showDelta && k > 0.35 && Math.abs(eh - sh) > 14) {
      const midY = base - (sh + eh) / 2;
      const bx = cx + bw / 2 + 12;
      ctx.strokeStyle = C.amber; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bx, base - sh); ctx.lineTo(bx + 8, base - sh);
      ctx.lineTo(bx + 8, base - eh); ctx.lineTo(bx, base - eh);
      ctx.stroke(); ctx.lineWidth = 1;
      text(ctx, c.delta, bx + 28, midY, { size: 20, color: C.amber, weight: 700 });
    }
    text(ctx, c.name, cx, base + 22, { size: 22, weight: 700 });
  });
}

function iceBars(ctx, w, h, t) {
  ground(ctx, w, h);
  const beat = t <= 0.32 ? 0 : t <= 0.64 ? 1 : 2;
  const [lo, hi] = [[0, 0.32], [0.32, 0.64], [0.64, 1]][beat];
  const k = ease(win(t, lo + 0.03, hi - 0.1));
  const sets = [
    { rx: Q5.hi, init: { 'H₂': 1, 'I₂': 1 }, max: 2, deltas: { 'H₂': '−x', 'I₂': '−x', HI: '+2x' } },
    { rx: Q5.n2o4, init: { 'N₂O₄': 1 }, max: 1, deltas: {} },
    { rx: Q5.n2o4, init: { 'N₂O₄': 0.02 }, max: 0.02, deltas: {} }
  ][beat];
  const end = iceAmounts(sets.rx.species, sets.init, sets.rx.K).amounts;
  const cols = Object.keys(sets.rx.species).map(name => {
    const s = sets.init[name] ?? 0;
    return { name, init: s, now: s + (end[name] - s) * k, delta: sets.deltas[name] || '' };
  });
  panel(ctx, w * 0.1, h * 0.14, w * 0.8, h * 0.66, cols, sets.max, k, { showDelta: beat === 0 });
  text(ctx, sets.rx.eq, w * 0.5, h * 0.07, { size: fs(h) * 1.1, color: C.dust, weight: 700 });
}

export const TEETER_Q5_SCENES = { 'ice-bars': iceBars };
