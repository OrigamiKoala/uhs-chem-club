/**
 * kits/ph-lens.js — what the ph kit's close-ups share: the dark window, a key of square swatches, and painter memory that lasts across the
 * table's moves.
 *
 * `memo` is keyed by the fixture's id and the painter (flat or 3D), not by the fixture object: a dial or a pour makes a new fixture object,
 * and a close-up that plays what a move changed (a pour arriving, a box of molecules spreading out) has to remember what stood there before.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { put, ionText } from './ph-flask.js';

const DUST = PLATE_COLORS.dust;
const STEEL = PLATE_COLORS.steel;
export const LENS_BG = '#1c1a16';

/** The close-up's window: a dark panel with a steel edge (the 3D glass is stood where this panel is). */
export function lensFrame(ctx, F, x, y, w, h) {
  ctx.fillStyle = LENS_BG; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h));
  ctx.strokeStyle = STEEL; ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(w)), Math.round(F.len(h)));
}

/**
 * One key entry: a square swatch (a label, so it stays on the plate at 3D On when the spheres stand up) and a name. Returns its width in
 * table units, so entries can be laid along a line.
 */
export function keyItem(ctx, F, x, y, ink, name, size) {
  const sw = F.len(1.6);
  ctx.fillStyle = ink; ctx.fillRect(F.x(x), F.y(y) - sw / 2, sw, sw);
  put(ctx, ionText(name), F.x(x) + sw + F.len(0.6), F.y(y), size, { align: 'left', color: DUST });
  ctx.font = `500 ${size}px "Quantico", "JetBrains Mono", sans-serif`;
  return (ctx.measureText(ionText(name)).width + sw + F.len(2.4)) / F.len(1);
}

/** A row of key entries from `x`, wrapping at `right`; returns the y of the last line. */
export function keyRow(ctx, F, x, y, right, items, size) {
  let cx = x; let cy = y;
  for (const [ink, name] of items) {
    ctx.font = `500 ${size}px "Quantico", "JetBrains Mono", sans-serif`;
    const need = (ctx.measureText(ionText(name)).width + F.len(4)) / F.len(1);
    if (cx + need > right && cx > x) { cx = x; cy += 3.3; }
    cx += keyItem(ctx, F, cx, cy, ink, name, size);
  }
  return cy;
}

const MEMO = new Map();
/** Painter memory for one close-up on one painter (`b.sk`): survives the new fixture object each move makes. */
export function memo(f, b) {
  const k = `${f.id}|${b?.sk || 'flat'}|${f.kind}`;
  if (!MEMO.has(k)) MEMO.set(k, {});
  return MEMO.get(k);
}

export const ease = p => p * p * (3 - 2 * p);
export const clamp01 = p => Math.max(0, Math.min(1, p));
