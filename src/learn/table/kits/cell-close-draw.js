/**
 * kits/cell-close-draw.js — what Brinewire's close-ups share (`cell-face.js`, `cell-pair.js`, `cell-charge.js`, `cell-ladder.js`, `cell-mno4.js`):
 * the window, a particle, a ring, a particle's label, a key swatch, and the event clock.
 *
 * Every close-up is a pure function of the table state and the clock. Events (a hand-off, a bounce, a landing) come from `events`: time is cut
 * into short slots and each slot holds as many events as the rate gives, so the same clock always draws the same picture and a still clock
 * holds it still. At 3D On (`b.bodies`) a particle's disc is left to the 3D dress (`pans-3d.js` `dressRecorded`, which reads this painter),
 * and its label moves beside it so the standing sphere does not hide it.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { put } from './cell-board.js';
import { frameOf } from './matter-draw.js';

export const STEEL = PLATE_COLORS.steel;
export const DUST = PLATE_COLORS.dust;
export const DIM = PLATE_COLORS.dim;
export const TEXT = PLATE_COLORS.text;
export const E_INK = '#e59b24';
export const WATER_INK = '#22343d';
export { put };

/** Strip metal and ion inks (the Model's own, `cell-scenes.js`). */
export const METAL = { mg: '#b4b6b0', al: '#bcc0c2', zn: '#8f9ca4', fe: '#7a7a78', ni: '#a8aba5', sn: '#b6b9bb', pb: '#7e7d84', cu: '#b66a3e', ag: '#cfd0cc', au: '#c9a43a', pt: '#9a9690', na: '#d6d2c4' };
/** Ion inks: each unlike its own metal's atom ink, so an ion and the atom it came from never look alike. */
export const ION = { cu: '#4f86a8', fe: '#8bb06a', zn: '#a99bd0', mg: '#d8b46a', ag: '#e3a7c0', pb: '#7fa6a0', ni: '#5fb38a', sn: '#a8b8c8', al: '#d0c0e8', h: '#f0d9a8', na: '#e0b52c', cl: '#78a142', so4: '#8c8376', no3: '#8a7d92', k: '#c79a6a', oh: '#8fb0c8' };

export const hash = (a, b = 0) => { let v = Math.imul(a ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 0x85ebca6b, 2246822519); v ^= v >>> 13; v = Math.imul(v, 3266489917); v ^= v >>> 16; return (v >>> 0) / 4294967296; };
export const ease = p => p * p * (3 - 2 * p);
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/** The dark window a close-up is drawn in, with a steel edge; `liquid` fills it as water. */
export function windowBox(ctx, F, x, y, w, h, liquid = WATER_INK) {
  if (F.bodies) return;
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h));
  if (liquid) { ctx.fillStyle = liquid; ctx.fillRect(F.x(x + 0.4), F.y(y + 0.4), F.len(w - 0.8), F.len(h - 0.8)); }
  ctx.strokeStyle = STEEL; ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(w)), Math.round(F.len(h)));
}

/** A particle: a filled disc of radius `r` (table units). At 3D On the dress stands it up, so only its label is painted, beside it. */
export function dot(ctx, F, b, x, y, r, ink, label = '', o = {}) {
  const R = Math.max(1.4, F.len(r));
  if (!b.bodies) {
    if (ctx.__vesselDrive === true && (o.alpha ?? 1) >= 0.15) {
      ctx.__ball(F.x(x), F.y(y), R, ink, label, o.id ?? null);
    } else {
      ctx.globalAlpha = o.alpha ?? 1;
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), R, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  // At 3D On the particle stands up in glass at its own depth, so a label on the plate would point at the wrong place: the key names it.
  if (!label || b.bodies) return;
  const size = Math.max(6, Math.min(R * (label.length > 3 ? 0.62 : 0.85), F.size(2.2, 6)));
  // A label that would land on one already printed is left off: the particle's ink and the key still say what it is.
  const inside = R >= 4.5;
  const lx = inside ? F.x(x) : F.x(x) + R + 1; const ly = inside ? F.y(y) : F.y(y) - R * 0.6;
  const px = inside ? size : Math.max(6, F.size(1.9, 6));
  const w = Math.min(inside ? R * 2.1 : 1e9, label.length * px * 0.6);
  const box = inside ? { x0: lx - w / 2, x1: lx + w / 2, y0: ly - px / 2, y1: ly + px / 2 } : { x0: lx, x1: lx + w, y0: ly - px / 2, y1: ly + px / 2 };
  if (!inside && !o.always) return;
  if (F.labels && F.labels.some(q => q.x0 < box.x1 && box.x0 < q.x1 && q.y0 < box.y1 && box.y0 < q.y1)) return;
  F.labels?.push(box);
  if (inside) put(ctx, label, lx, ly, size, { color: o.labelInk || '#0d0c0a', weight: 700, maxW: R * 2.1 });
  else put(ctx, label, lx, ly, px, { color: DUST, weight: 700, align: 'left' });
}

/** The fixture frame (`matter-draw.js` `frameOf`) that also knows whether the 3D dress stands the particles up (`bodies`). */
export const closeFrame = b => ({ ...frameOf(b), bodies: Boolean(b.bodies), labels: [] });

/** A ring round a particle: amber marks something the student should look at (a leftover charge, an unmatched part). */
export function ringAt(ctx, F, x, y, r, ink = E_INK, width = 0.3) {
  if (F.bodies) return; // at 3D On the glass marks the particle itself
  ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.2, F.len(width));
  ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(2.6, F.len(r)), 0, Math.PI * 2); ctx.stroke(); ctx.lineWidth = 1;
}

/** A key entry: a square swatch and a name, from x; returns the width it took (table units). */
export function key(ctx, F, x, y, ink, name, size) {
  const sw = 1.6;
  ctx.fillStyle = ink; ctx.fillRect(F.x(x), F.y(y - sw / 2), F.len(sw), F.len(sw));
  put(ctx, name, F.x(x + sw + 0.6), F.y(y), size, { align: 'left', color: DUST });
  ctx.font = `500 ${size}px "Quantico", "JetBrains Mono", sans-serif`;
  return sw + 1.6 + ctx.measureText(name).width / F.len(1);
}

/** A line of text inside the fixture, left-aligned at x, clipped to `maxW` (table units). */
export function line(ctx, F, text, x, y, size, { color = DUST, align = 'left', weight = 500, maxW = null, alt = [] } = {}) {
  // `alt`: shorter wordings, longest first, used when the text would have to be squeezed into maxW (a monospace glyph is ~0.6 em)
  if (maxW && alt.length) for (const a of [text, ...alt]) { text = a; if (a.length * size * 0.6 <= F.len(maxW)) break; }
  put(ctx, text, F.x(x), F.y(y), size, { color, align, weight, maxW: maxW ? F.len(maxW) : null });
}

/**
 * The events alive at `clock` of a stream that happens `rate` times a second, each lasting `life` seconds: `{ age, g, j, sl, h }` where g is
 * the share of its life gone (0–1), and h(k) a fixed random number for the event (where it happens, which particle). `seed` keeps streams apart.
 */
export function events(clock, rate, seed, life, slot = 0.25) {
  const out = [];
  if (!(rate > 0) || !clock) return out;
  const lam = rate * slot;
  const s0 = Math.floor((clock - life) / slot); const s1 = Math.floor(clock / slot);
  for (let sl = s0; sl <= s1; sl++) {
    const count = Math.floor(lam + hash(sl, seed + 11));
    for (let j = 0; j < count; j++) {
      const t0 = (sl + hash(sl * 7 + j, seed + 2)) * slot;
      const age = clock - t0;
      if (age < 0 || age > life) continue;
      out.push({ age, g: age / life, j, sl, h: k => hash(sl * 31 + j * 5 + k, seed + 4) });
    }
  }
  return out;
}

/**
 * A loose particle's spot at `clock`: its own home cell in the box (cells handed out in a fixed shuffled order from `i` and `seed`, so two
 * loose particles of one view never share a cell) and a slow wander that stays inside it. `r` is the particle's radius.
 */
export function wander(i, seed, clock, box, amp = 1.2, r = 1.2) {
  const cell = Math.max(2 * r + 1.2, 3);
  const cols = Math.max(1, Math.floor(box.w / cell)); const rows = Math.max(1, Math.floor(box.h / cell));
  const n = cols * rows;
  const order = ORDERS.get(n) || (() => { const o = [...Array(n).keys()]; for (let k = n - 1; k > 0; k--) { const j = Math.floor(hash(k, 77) * (k + 1)); [o[k], o[j]] = [o[j], o[k]]; } ORDERS.set(n, o); return o; })();
  const c = order[(i + Math.floor(hash(seed, 5) * n)) % n];
  const cw = box.w / cols; const ch = box.h / rows;
  const room = Math.max(0, Math.min(cw, ch) / 2 - r - 0.15);
  const a = Math.min(amp, room);
  const x = box.x + ((c % cols) + 0.5) * cw + Math.sin(clock * (0.5 + hash(i, seed + 2) * 0.6) + i) * a;
  const y = box.y + (Math.floor(c / cols) + 0.5) * ch + Math.cos(clock * (0.4 + hash(i, seed + 3) * 0.6) + i * 1.7) * a * 0.7;
  return { x, y };
}
const ORDERS = new Map();

/** Superscript charge text: 2 → '²⁺', -1 → '⁻'. */
export function chargeText(q) {
  if (!q) return '';
  const sup = { 1: '', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷' };
  return `${sup[Math.abs(q)] ?? Math.abs(q)}${q > 0 ? '⁺' : '⁻'}`;
}
