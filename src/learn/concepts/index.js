/**
 * concepts/index.js — the pictures that go with a briefing.
 *
 * A briefing that introduces an idea names a picture of it (`briefing.see: 'mole-batch'`, or `see` on one of `briefing.parts`), and the
 * Tour card draws that picture above the words: the idea happening on a neighbouring case, so the student sees what the words mean
 * before touching the bench (PRODUCT.md principles 2 and 7: telling before doing, never the answer to this stage).
 *
 * Every scene is a pure painter of progress `p` in [0, 1] (and an optional `clock` in seconds for idle motion such as jiggling
 * particles), drawn in a 640 x 360 logical space. The card loops it and holds the last frame; reduced motion and a missing canvas show
 * the last frame, which on its own must carry the whole idea.
 * A picture prints no sentence: only symbols, names, axis words and readouts of four words or fewer; the briefing beside it carries
 * the words (`verify:concepts` fails a scene that calls `caption()` or draws a longer string).
 * Pure over a 2D context, so Node draws every scene (`verify:concepts`).
 */

import { SCENES_MATTER } from './scenes-matter.js';
import { SCENES_LIGHT } from './scenes-light.js';
import { SCENES_ENERGY } from './scenes-energy.js';
import { SCENES_REACT } from './scenes-react.js';
import { SCENES_PHYSICAL } from './scenes-physical.js';
import { SCENES_ORGANIC } from './scenes-organic.js';

export const LOGICAL_W = 640;
export const LOGICAL_H = 360;

/** id -> { dur: seconds of motion before the hold, alt: one plain sentence saying what the picture shows, paint(ctx, p, clock) }. */
export const CONCEPTS = { ...SCENES_MATTER, ...SCENES_LIGHT, ...SCENES_ENERGY, ...SCENES_REACT, ...SCENES_PHYSICAL, ...SCENES_ORGANIC };

export const hasConcept = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(CONCEPTS, id);

/** Seconds the last frame is held before the picture starts again. */
export const HOLD = 2.2;

/** Progress for a looping card at `t` seconds: runs over `dur`, then holds the last frame. */
export function progressAt(id, t) {
  const sc = CONCEPTS[id];
  if (!sc) return 1;
  const cycle = sc.dur + HOLD;
  return Math.min(1, (t % cycle) / sc.dur);
}

/** Paint scene `id` at progress `p` onto a canvas of `w` x `h` pixels (scaled from the logical 640 x 360). */
export function paintConcept(id, ctx, w, h, p, clock = 0) {
  const sc = CONCEPTS[id];
  if (!sc || !ctx) return false;
  ctx.save();
  const k = Math.min(w / LOGICAL_W, h / LOGICAL_H);
  ctx.translate((w - LOGICAL_W * k) / 2, (h - LOGICAL_H * k) / 2);
  ctx.scale(k, k);
  sc.paint(ctx, Math.max(0, Math.min(1, p)), clock);
  ctx.restore();
  return true;
}
