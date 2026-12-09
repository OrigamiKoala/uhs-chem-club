/**
 * concepts/draw.js — the few shapes every concept picture is made of, on top of the story kit (`ui/story-kit.js`).
 *
 * All sizes are in the 640 x 360 logical space of `concepts/index.js`. Labels are large (the card is about 300 px wide on a phone,
 * so a 24-unit label reads at about 11 px). SCOURED PLATE: obsidian ground, titanium lines, amber only for the thing to watch.
 */

import { C, MATTER, plate, ball, disc, ring, line, text, tag, alpha, win, ease, lerp, clamp01 } from '../../ui/story-kit.js';

export { C, MATTER, ball, disc, ring, line, text, tag, alpha, win, ease, lerp, clamp01 };

export const W = 640;
export const H = 360;

/** The ground every picture sits on. */
export function ground(ctx, clock = 0) {
  plate(ctx, W, H, clock);
}

/** A small deterministic jiggle for particles at rest, so a still picture still reads as particles. */
export const jig = (seed, clock, amp = 2) => [Math.sin(clock * 3.1 + seed * 12.9898) * amp, Math.cos(clock * 2.7 + seed * 78.233) * amp];

/** A printed label in the picture's own type. */
export function label(ctx, str, x, y, { size = 22, color = C.dust, align = 'center', weight = 400, a = 1 } = {}) {
  alpha(ctx, a, () => text(ctx, str, x, y, { size, color, align, weight }));
}

/** A caption plate along the bottom. Retired 2026-12-09: pictures print no sentences, and `verify:concepts` fails a scene that calls it. */
export function caption(ctx, str, a = 1) {
  alpha(ctx, a, () => tag(ctx, str, W / 2, H - 26, { size: 20, color: C.text }));
}

/** An atom: a lit ball with its symbol on it. `kind` picks the colour from the story kit's MATTER table. */
export function atom(ctx, x, y, r, sym, kind = sym) {
  ball(ctx, x, y, r, MATTER[kind] ? kind : 'C');
  text(ctx, sym, x, y + 1, { size: Math.max(12, r * 0.82), color: kind === 'H' || kind === 'Na' || kind === 'Li' || kind === 'electron' ? '#1a1815' : C.text, weight: 700 });
}

/** An electron: a small pale ball. */
export function electron(ctx, x, y, r = 6) {
  ball(ctx, x, y, r, 'electron', { rim: false });
}

/** A proton (amber, +) or a neutron (grey, blank). */
export function nucleon(ctx, x, y, r, kind) {
  ball(ctx, x, y, r, kind === 'p' ? 'proton' : 'neutron');
  if (kind === 'p') text(ctx, '+', x, y + 1, { size: r * 1.3, color: '#3a2405', weight: 700 });
}

/** A covalent bond drawn as a titanium rod between two centres, trimmed to the atom edges. */
export function bond(ctx, x0, y0, x1, y1, r0 = 0, r1 = 0, a = 1, width = 7) {
  const d = Math.hypot(x1 - x0, y1 - y0) || 1;
  const ux = (x1 - x0) / d; const uy = (y1 - y0) / d;
  alpha(ctx, a, () => {
    line(ctx, x0 + ux * r0 * 0.7, y0 + uy * r0 * 0.7, x1 - ux * r1 * 0.7, y1 - uy * r1 * 0.7, '#000', width + 3);
    line(ctx, x0 + ux * r0 * 0.7, y0 + uy * r0 * 0.7, x1 - ux * r1 * 0.7, y1 - uy * r1 * 0.7, '#8a8274', width);
  });
}

/** A straight arrow with a head. */
export function arrow(ctx, x0, y0, x1, y1, color = C.amber, width = 3, head = 12) {
  line(ctx, x0, y0, x1, y1, color, width);
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - Math.cos(a - 0.45) * head, y1 - Math.sin(a - 0.45) * head);
  ctx.lineTo(x1 - Math.cos(a + 0.45) * head, y1 - Math.sin(a + 0.45) * head);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/** A dashed attraction line (between molecules, never a bond). */
export function attraction(ctx, x0, y0, x1, y1, a = 1) {
  alpha(ctx, a, () => line(ctx, x0, y0, x1, y1, C.amber, 2, [5, 6]));
}

/** A framed panel with a heading, for side-by-side comparisons. */
export function panel(ctx, x, y, w, h, heading, { edge = C.rim, headColor = C.pale } = {}) {
  ctx.fillStyle = 'rgba(12,11,9,0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  if (heading) text(ctx, heading, x + w / 2, y + 20, { size: 20, color: headColor });
}

/** A thermometer: a tube filled to `frac`, its reading printed under it. */
export function thermometer(ctx, x, y, h, frac, reading, color = C.amber) {
  ctx.fillStyle = '#100f0c';
  ctx.fillRect(x - 7, y, 14, h);
  ctx.strokeStyle = C.steel;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 7, y, 14, h);
  const f = clamp01(frac);
  ctx.fillStyle = color;
  ctx.fillRect(x - 4, y + h * (1 - f), 8, h * f);
  disc(ctx, x, y + h + 10, 12, color);
  if (reading) text(ctx, reading, x, y + h + 36, { size: 18, color: C.text });
}

/** A count-up readout: a number on a small dark plate. */
export function readout(ctx, x, y, str, { size = 22, color = C.text, edge = C.steel } = {}) {
  tag(ctx, str, x, y, { size, color, edge });
}

/** Ease helpers for phases of a scene: `ph(p, a, b)` is 0..1 eased inside [a, b]. */
export const ph = (p, a, b) => ease(win(p, a, b));
