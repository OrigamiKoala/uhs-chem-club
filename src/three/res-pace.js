/**
 * res-pace.js — the decision behind stage.paceResolution (see the comment there), kept apart so verify:pacing can
 * drive it without a browser.
 */

/** A frame longer than this missed its vsync at 60 Hz. */
export const LATE_FRAME_S = 1 / 50;
/** Frames judged together, and the share of them late that counts as a steady shortfall (under about 50 fps). */
export const WINDOW = 60;
export const LATE_SHARE = 0.2;
/** Seconds on a planet before anything is judged (textures uploading), and after a step (the resize itself). */
export const SETTLE_S = 5;
export const COOL_S = 2;
export const STEP = 0.25;

export function newResWindow() {
  return { n: 0, late: 0, age: 0, cool: 0 };
}

/** One frame of `delta` seconds at ratio `cur` (full ratio `base`). Returns the ratio to step down to, or null. */
export function paceStep(w, delta, cur, base) {
  // A stall (a tab coming back, a shader compiling) is not a frame rate.
  if (!(delta > 0) || delta > 0.25) return null;
  w.age += delta;
  if (w.age < SETTLE_S) return null;
  w.cool = Math.max(0, w.cool - delta);
  w.n++;
  if (delta > LATE_FRAME_S) w.late++;
  if (w.n < WINDOW) return null;
  const slow = w.late / w.n > LATE_SHARE;
  w.n = 0;
  w.late = 0;
  if (w.cool > 0 || !slow) return null;
  const floor = base >= 1.5 ? 1 : Math.min(base, 0.8);
  if (cur <= floor) return null;
  w.cool = COOL_S;
  return Math.max(floor, cur - STEP);
}
