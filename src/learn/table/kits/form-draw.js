/**
 * kits/form-draw.js — the `form` kit's drawing with nothing of the 3D table in it: molecules as models, electrons in boxes, energy levels, Lewis
 * structures, bars. `form-parts.js` hands these on to the instruments; the story pictures (`ui/story-scenes-structure.js`) draw with them too.
 */

import { ballStick } from '../../engine/solid-model.js';
import { colourOf } from '../../engine/molecules3d.js';
import { say } from './matter-draw.js';
import { INKS } from './graph-draw.js';

/* ------------------------------------------------------------------ molecules */

/** The size and color an atom of a ball-and-stick model wears. Bond lengths are 1, whatever the bond. */
const SIZE = { H: 0.2, B: 0.27, C: 0.27, N: 0.26, O: 0.26, F: 0.24, Cl: 0.33, Br: 0.37, P: 0.33, S: 0.34, Al: 0.34, Ni: 0.38, Xe: 0.38, Ca: 0.36 };
const PAINT = { C: '#4d4943', B: '#c98f6a', H: '#dcd6c8' };
export const lookOf = el => ({ r: SIZE[el] ?? 0.3, color: PAINT[el] || colourOf(el) });
export const mol = (atoms, bonds, o) => ballStick(atoms, bonds, lookOf, o);
export const lone = (p, d, o = {}) => ({ p: p.map((v, i) => v + d[i] * 0.36), d, long: 0.34, wide: 0.19, color: '#c98a34', ...o });

/* ------------------------------------------------------------------ flat figures */

/** One arrow for one electron, in a box `s` units across. */
function arrow(ctx, F, x, y, s, up, color) {
  const h = s * 0.34; const d = up ? -1 : 1; ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = Math.max(1.5, F.len(0.34));
  ctx.beginPath(); ctx.moveTo(F.x(x), F.y(y - d * h)); ctx.lineTo(F.x(x), F.y(y + d * h * 0.5)); ctx.stroke(); ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(F.x(x), F.y(y + d * h * 1.15)); ctx.lineTo(F.x(x - s * 0.13), F.y(y + d * h * 0.35)); ctx.lineTo(F.x(x + s * 0.13), F.y(y + d * h * 0.35)); ctx.closePath(); ctx.fill();
}
/** A row of orbital boxes centred on `cx`. `fill`: what each box holds: '', 'u', 'd' or 'ud'. */
export function boxes(ctx, F, cx, y, fill, { s = 5, gap = 0.8, label = null, color = INKS.amber, line = INKS.steel, lit = -1, labelX = null } = {}) {
  const w = fill.length * s + (fill.length - 1) * gap; const x0 = cx - w / 2;
  fill.forEach((e, i) => {
    const x = x0 + i * (s + gap); ctx.fillStyle = i === lit ? 'rgba(229,155,36,0.2)' : '#14130f'; ctx.fillRect(F.x(x), F.y(y - s / 2), F.len(s), F.len(s)); ctx.strokeStyle = i === lit ? INKS.amber : line; ctx.lineWidth = 1; ctx.strokeRect(F.x(x), F.y(y - s / 2), F.len(s), F.len(s));
    if (e.includes('u')) arrow(ctx, F, x + s * (e.length > 1 ? 0.32 : 0.5), y, s, true, color); if (e.includes('d')) arrow(ctx, F, x + s * (e.length > 1 ? 0.68 : 0.5), y, s, false, color);
  });
  if (label) say(ctx, label, F.x(labelX ?? x0 - 1.4), F.y(y), F.size(2.3, 5.4), { align: 'right', color: INKS.text, weight: 700 });
  return { x0, x1: x0 + w };
}
/** `n` electrons spread over `m` boxes: one each first, then pairs. */
export const spread = (n, m) => Array.from({ length: m }, (_, i) => (n > m + i ? 'ud' : n > i ? 'u' : ''));

/** Horizontal energy levels: list [{ E, label, right, color, w }], `E` from 0 (foot) to 1 (top) of the height. */
export function levels(ctx, F, { x, y, w, h }, list, { axis = 'Energy' } = {}) {
  ctx.strokeStyle = INKS.axis; ctx.lineWidth = Math.max(1, F.len(0.2)); ctx.beginPath(); ctx.moveTo(F.x(x), F.y(y + h)); ctx.lineTo(F.x(x), F.y(y)); ctx.stroke();
  ctx.fillStyle = INKS.axis; ctx.beginPath(); ctx.moveTo(F.x(x), F.y(y - 1.6)); ctx.lineTo(F.x(x - 0.9), F.y(y + 0.3)); ctx.lineTo(F.x(x + 0.9), F.y(y + 0.3)); ctx.closePath(); ctx.fill();
  if (axis) say(ctx, axis, F.x(x), F.y(y - 4), F.size(2, 5), { align: 'center', color: INKS.dust, weight: 700 });
  for (const l of list) {
    const yy = y + h * (1 - l.E); ctx.strokeStyle = l.color || INKS.text; ctx.lineWidth = Math.max(1.6, F.len(l.lw ?? 0.45)); ctx.beginPath(); ctx.moveTo(F.x(x + (l.x0 ?? 9)), F.y(yy)); ctx.lineTo(F.x(x + (l.x1 ?? w)), F.y(yy)); ctx.stroke(); ctx.lineWidth = 1;
    if (l.label) say(ctx, l.label, F.x(x + (l.x0 ?? 9) - 1.2), F.y(yy), F.size(2.1, 5.2), { align: 'right', color: l.color || INKS.text, weight: 700 });
    if (l.right) say(ctx, l.right, F.x(x + (l.x1 ?? w) + 1.4), F.y(yy), F.size(2.1, 5.2), { color: l.color || INKS.text, weight: 700 });
  }
}

/** A Lewis structure. atoms: [[symbol, x, y, [angles of its lone pairs, in quarter turns from east]], ...]; bonds: [[i, j, order]]. */
export function lewis(ctx, F, { atoms, bonds, charge = '', box = null }, cx, cy, u = 1, { lit = -1, size = 3.2 } = {}) {
  const at = a => [cx + a[1] * u, cy + a[2] * u];
  for (const [i, j, n = 1] of bonds) {
    const [x0, y0] = at(atoms[i]); const [x1, y1] = at(atoms[j]); const L = Math.hypot(x1 - x0, y1 - y0); const d = [(x1 - x0) / L, (y1 - y0) / L]; const cut = size * 0.72;
    ctx.strokeStyle = INKS.text; ctx.lineWidth = Math.max(1.4, F.len(0.32));
    for (let k = 0; k < n; k++) { const o = (k - (n - 1) / 2) * 1.05; ctx.beginPath(); ctx.moveTo(F.x(x0 + d[0] * cut - d[1] * o), F.y(y0 + d[1] * cut + d[0] * o)); ctx.lineTo(F.x(x1 - d[0] * cut - d[1] * o), F.y(y1 - d[1] * cut + d[0] * o)); ctx.stroke(); }
    ctx.lineWidth = 1;
  }
  atoms.forEach((a, i) => {
    const [x, y] = at(a); say(ctx, a[0], F.x(x), F.y(y), F.size(size, 7), { align: 'center', color: i === lit ? INKS.amber : INKS.text, weight: 700 });
    for (const q of a[3] || []) { const t = q * Math.PI / 2; const r = size * 0.74; for (const s of [-1, 1]) { ctx.fillStyle = INKS.amber; ctx.beginPath(); ctx.arc(F.x(x + Math.cos(t) * r - Math.sin(t) * s * 0.62), F.y(y - Math.sin(t) * r - Math.cos(t) * s * 0.62), Math.max(1.5, F.len(0.34)), 0, Math.PI * 2); ctx.fill(); } }
  });
  if (box) {
    const { x0, x1, y0, y1 } = { x0: cx + box[0] * u, x1: cx + box[1] * u, y0: cy + box[2] * u, y1: cy + box[3] * u }; ctx.strokeStyle = INKS.text; ctx.lineWidth = Math.max(1.2, F.len(0.26));
    for (const [x, d] of [[x0, 1], [x1, -1]]) { ctx.beginPath(); ctx.moveTo(F.x(x + d * 1.2), F.y(y0)); ctx.lineTo(F.x(x), F.y(y0)); ctx.lineTo(F.x(x), F.y(y1)); ctx.lineTo(F.x(x + d * 1.2), F.y(y1)); ctx.stroke(); } ctx.lineWidth = 1;
    if (charge) say(ctx, charge, F.x(x1 + 0.8), F.y(y0 + 0.4), F.size(2.2, 5.2), { color: INKS.text, weight: 700 });
  }
}

/** Bars across: list [[label, value, text, color]], the longest `w` units long. */
export function bars(ctx, F, { x, y, w, step = 8, h = 4.2, max = null, lead = 12 }, list) {
  const top = max ?? Math.max(...list.map(l => l[1]));
  list.forEach(([label, v, text, color = INKS.blue], i) => {
    const yy = y + i * step; say(ctx, label, F.x(x + lead - 1.4), F.y(yy), F.size(2.3, 5.4), { align: 'right', color: INKS.text, weight: 700, maxW: F.len(lead - 1) });
    ctx.fillStyle = color; ctx.fillRect(F.x(x + lead), F.y(yy - h / 2), F.len((w * v) / top), F.len(h));
    say(ctx, text, F.x(x + lead + (w * v) / top + 1.4), F.y(yy), F.size(2.2, 5.3), { color: INKS.text, weight: 700 });
  });
}

export const tx = (ctx, F, text, x, y, u = 2.3, color = INKS.text, align = 'center', maxW = null) => say(ctx, text, F.x(x), F.y(y), F.size(u, 5.3), { align, color, weight: 700, ...(maxW ? { maxW: F.len(maxW) } : {}) });
