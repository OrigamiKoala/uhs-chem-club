/** True when the primary input is a finger (the same test as `three/tier.js`, kept here so kits import nothing heavy). */
function touchPrimary() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  if (window.matchMedia('(pointer: coarse)').matches) return true;
  return !window.matchMedia('(pointer: fine)').matches && (navigator.maxTouchPoints || 0) > 0;
}

/**
 * Pixels a bench's painted canvas (labels, cards, the mat, tags) carries per unit it is laid out in. The table is seen
 * at a slant across most of the screen, so a canvas at layout size is magnified on screen and its letters smear.
 * Painting through `ctx.scale(TEXT_RES, TEXT_RES)` keeps every layout and font size as written and only adds pixels.
 * A phone gets less: its texture memory and repaint time are tighter, and its screen is small.
 */
export const TEXT_RES = touchPrimary() ? 1.5 : 2;
/** Anisotropic filtering for text on the slanted table: what keeps letters crisp toward the far edge. */
export const TEXT_ANISO = 8;

/**
 * Size `canvas` to `w` x `h` layout units at TEXT_RES and return its 2D context, scaled so drawing stays in layout
 * units. Null where there is no 2D context (Node).
 */
export function sharpCanvas(canvas, w, h) {
  canvas.width = Math.round(w * TEXT_RES);
  canvas.height = Math.round(h * TEXT_RES);
  const ctx = canvas.getContext?.('2d');
  if (ctx) ctx.setTransform(TEXT_RES, 0, 0, TEXT_RES, 0, 0);
  return ctx || null;
}
