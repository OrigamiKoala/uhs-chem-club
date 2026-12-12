/**
 * hitch-log.js — names what happened around a frozen frame, in the dev build.
 *
 * A freeze shows up as a long gap between two frames. Work that can cause one (a pipeline built while drawing, a
 * resolution change, a sun map redraw) is noted here as it happens; when a gap passes HITCH_MS, the console gets one
 * line with the gap and everything noted in that frame and the one before it (a GPU stall delays the frame after the
 * work, so the cause is usually in the earlier one). Nothing is noted or logged in a production build.
 */

const ON = Boolean(import.meta.env?.DEV);
const HITCH_MS = 80;

let cur = new Map();
let prev = new Map();
let lastAt = 0;

/** Record that `what` happened this frame (counted if it happens more than once). */
export function noteHitchCause(what) {
  if (!ON) return;
  cur.set(what, (cur.get(what) || 0) + 1);
}

/** Called once at the start of every drawn frame with its rAF time. */
export function hitchFrame(now) {
  if (!ON || !(now > 0)) return;
  const gap = lastAt ? now - lastAt : 0;
  lastAt = now;
  if (gap > HITCH_MS && !(typeof document !== 'undefined' && document.hidden)) {
    const seen = new Map(prev);
    for (const [k, n] of cur) seen.set(k, (seen.get(k) || 0) + n);
    const list = [...seen].map(([k, n]) => (n > 1 ? `${k} x${n}` : k));
    console.warn(`[hitch] ${Math.round(gap)} ms frame` + (list.length ? `: ${list.join(', ')}` : ': nothing noted (GC, the browser, or the GPU)'));
  }
  prev = cur;
  cur = new Map();
}
