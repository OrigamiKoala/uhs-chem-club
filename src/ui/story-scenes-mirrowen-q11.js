/**
 * story-scenes-mirrowen-q11.js — Measuring and Making's story picture: one volumetric flask made up from a solid. Crystals go in, part of
 * the water dissolves them, water brings the level up to the mark, and turning the flask over spreads the ions evenly. No text.
 */

import { ground, disc, line, win, ease, lerp } from './story-kit.js';
import { PROFILES, MARK, radiusAt, fillProfile } from '../learn/table/kits/glass-shapes.js';
import { h01 } from '../learn/table/kits/matter-motion.js';

const N = 14;                                                   // formula units of NaCl: one Na+ and one Cl- each
const HALF = 0.24;

function outline(ctx, P, x, y, h) {
  ctx.beginPath();
  P.forEach(([r, k], i) => (i ? ctx.lineTo(x + r * h, y - k * h) : ctx.moveTo(x + r * h, y - k * h)));
  P.slice().reverse().forEach(([r, k]) => ctx.lineTo(x - r * h, y - k * h));
  ctx.closePath();
}

function cleanFlask(ctx, w, h, t) {
  ground(ctx, w, h);
  const H = h * 0.82; const x = w / 2; const y = h * 0.92;
  const drop = ease(win(t, 0.02, 0.2)); const fill = ease(win(t, 0.27, 0.42)); const apart = ease(win(t, 0.34, 0.5)); const top = ease(win(t, 0.55, 0.72)); const even = ease(win(t, 0.78, 0.95));
  const level = lerp(0, HALF, fill) + (MARK.volflask - HALF) * top;
  if (level > 0.01) { outline(ctx, fillProfile('volflask', level), x, y, H); ctx.fillStyle = '#33424d'; ctx.fill(); }
  for (let i = 0; i < N * 2; i++) {
    const unit = Math.floor(i / 2); const na = i % 2 === 0;
    // A cube of crystal on the floor of the flask, then ions through the lower half, then through all of it.
    const col = unit % 5; const row = Math.floor(unit / 5); const cx = x + (col - 2) * H * 0.042 + (na ? -1 : 1) * H * 0.0105; const cy = y - H * (0.024 + row * 0.03 + (na === (row % 2 === 0) ? 0 : 0.0));
    const spread = (k, seed) => { const at = 0.03 + (k - 0.06) * h01(i, seed); return [x + (h01(i, seed + 1) - 0.5) * 1.7 * (radiusAt('volflask', at) - 0.03) * H, y - at * H]; };
    const [ax, ay] = spread(HALF, 1); const [bx, by] = spread(0.42, 4);
    const px = lerp(lerp(cx, ax, apart), bx, even); const py = lerp(lerp(lerp(-0.2 * h + cy * 0.2, cy, drop), ay, apart), by, even);
    disc(ctx, px, py, H * (na ? 0.0105 : 0.015), na ? '#b4ab97' : '#7ba349');
  }
  outline(ctx, PROFILES.volflask, x, y, H); ctx.strokeStyle = '#8f8a80'; ctx.lineWidth = 3; ctx.stroke(); ctx.lineWidth = 1;
  const r = radiusAt('volflask', MARK.volflask) * H; line(ctx, x - r - 9, y - MARK.volflask * H, x + r + 9, y - MARK.volflask * H, '#e59b24', 3);
}

export const Q11_SCENES = { 'clean-flask': cleanFlask };
