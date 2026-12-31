/**
 * kits/glass-shapes.js — laboratory glassware as outlines. Each profile is `[radius, height]` in heights of the piece, foot to rim, so
 * the flat picture (its silhouette) and the solid at `3D On` (the same outline turned on a lathe) are one shape. Pure: no THREE.
 */

import { PLATE_COLORS } from '../../engine/plates.js';

const STEEL = PLATE_COLORS.steel;

/** A filled, outlined rectangle in a fixture's units. */
export function box(ctx, F, x, y, w, h, fill = '#100f0c', stroke = STEEL) {
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h)); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(w)), Math.round(F.len(h))); }
}

/** A filled and outlined polygon in a fixture's units; `open` leaves the last side undrawn. */
export function poly(ctx, F, pts, fill, stroke, open = false) {
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(F.x(x), F.y(y)) : ctx.moveTo(F.x(x), F.y(y)))); if (!open) ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.4; ctx.stroke(); ctx.lineWidth = 1; }
}

export const PROFILES = Object.freeze({
  volflask: [[0.2, 0], [0.27, 0.05], [0.305, 0.15], [0.29, 0.25], [0.21, 0.35], [0.1, 0.42], [0.055, 0.48], [0.05, 0.96], [0.072, 1]],
  beaker: [[0.4, 0], [0.43, 0.03], [0.43, 0.96], [0.47, 1]],
  cylinder: [[0.1, 0.05], [0.1, 0.97], [0.125, 1]],
  buret: [[0.008, 0], [0.01, 0.07], [0.034, 0.1], [0.034, 0.98], [0.042, 1]],
  pipet: [[0.006, 0], [0.012, 0.2], [0.05, 0.31], [0.058, 0.36], [0.058, 0.52], [0.05, 0.57], [0.013, 0.68], [0.013, 1]],
  cuvette: [[0.22, 0], [0.22, 1]]
});
/** Where the one mark stands on glass that has one, as a share of its height. */
export const MARK = Object.freeze({ volflask: 0.76, pipet: 0.86 });

/** The radius of a profile at a height (both in heights of the piece). */
export function radiusAt(shape, k) {
  const P = PROFILES[shape];
  for (let i = 1; i < P.length; i++) if (k <= P[i][1]) { const [r0, y0] = P[i - 1]; const [r1, y1] = P[i]; return y1 === y0 ? r1 : r0 + ((r1 - r0) * (k - y0)) / (y1 - y0); }
  return P[P.length - 1][0];
}
/** The part of a profile below `level`, for the liquid: pulled `inset` in from the glass. */
export function fillProfile(shape, level, inset = 0.008) {
  const P = PROFILES[shape]; const out = P.filter(p => p[1] < level).map(([r, y]) => [Math.max(0.003, r - inset), y]);
  return [...out, [Math.max(0.003, radiusAt(shape, level) - inset), level]];
}

/** Draw glass `shape`, `h` tall, its foot's middle at (x, y); `level` its liquid's height as a share, `mark` where its line is. */
export function glassFlat(ctx, F, shape, x, y, h, { level = 0, tint = '#4b6072', mark = MARK[shape] ?? null, foot = shape === 'cylinder' } = {}) {
  const side = P => [...P.map(([r, k]) => [x + r * h, y - k * h]), ...P.slice().reverse().map(([r, k]) => [x - r * h, y - k * h])];
  if (foot) box(ctx, F, x - 0.2 * h, y - 0.045 * h, 0.4 * h, 0.045 * h, '#2b2f31', STEEL);
  poly(ctx, F, side(PROFILES[shape]), '#100f0c', null);
  if (level > 0) poly(ctx, F, side(fillProfile(shape, level)), tint, null);
  poly(ctx, F, side(PROFILES[shape]), null, STEEL);
  if (mark) box(ctx, F, x - radiusAt(shape, mark) * h - 0.6, y - mark * h - 0.12, 2 * radiusAt(shape, mark) * h + 1.2, 0.24, PLATE_COLORS.dust, null);
}
