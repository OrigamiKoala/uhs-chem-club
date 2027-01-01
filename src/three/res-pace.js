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

/**
 * Pixel budget on desktop WebGPU (TRAA + GTAO + MRT). Prevents Retina laptops (16" MBP) and 4K/5K external
 * monitors from rendering 4–8 million pixels per frame at DPR 1.5; with TRAA active, 1.0–1.4x stays sharp
 * at a fraction of the thermal load.
 */
export const MAX_WEBGPU_PIXELS = 2_400_000;
export const FRAME_MS_60 = 1000 / 60;
export const FRAME_MS_30 = 1000 / 30;
export const FRAME_MS_15 = 1000 / 15;
export const IDLE_SOFT_MS = 2500;
/** No input for this long (and nothing moving the camera): the scene's slow ambient motion is drawn at 15 fps. */
export const IDLE_DEEP_MS = 8000;

/** Base pixel ratio for a viewport, capped to 1.5 and (on desktop WebGPU) to MAX_WEBGPU_PIXELS. */
export function computeBaseDpr(dpr, cssWidth, cssHeight, { allowHighDpr = true, isWebGPU = false } = {}) {
  if (!allowHighDpr) return 1;
  let cap = Math.min(dpr || 1, 1.5);
  if (isWebGPU && cssWidth > 0 && cssHeight > 0) {
    const budgetDpr = Math.sqrt(MAX_WEBGPU_PIXELS / (cssWidth * cssHeight));
    const quant = Math.floor(budgetDpr * 20) / 20;
    cap = Math.max(1, Math.min(cap, quant));
  }
  return cap;
}

/**
 * The ratio for a scene drawn without the post effects (gpu/post.js `crisp`: a laboratory bench, whose labels and scales are read): a dense screen's own, up to 2,
 * held to a budget of its own. It is put on and taken off where the picture changes altogether, never while it is looked at.
 */
export const MAX_CRISP_PIXELS = 4_600_000;
export function crispDpr(dpr, cssWidth, cssHeight) {
  const budget = cssWidth > 0 && cssHeight > 0 ? Math.sqrt(MAX_CRISP_PIXELS / (cssWidth * cssHeight)) : 2;
  return Math.max(1, Math.min(dpr || 1, 2, Math.floor(budget * 20) / 20));
}

/** Target frame interval in ms: 60 fps while active, 30 fps while stationary/reading, 15 fps when deep-idle or occluded by a modal. */
export function targetFrameMs({ active = true, modalOpen = false, unfocused = false, idleMs = 0 } = {}) {
  if (modalOpen) return FRAME_MS_15;
  if (active) return FRAME_MS_60;
  if (unfocused || idleMs >= IDLE_DEEP_MS) return FRAME_MS_15;
  if (idleMs >= IDLE_SOFT_MS) return FRAME_MS_30;
  return FRAME_MS_60;
}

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
  const floor = paceFloor(base);
  if (cur <= floor) return null;
  w.cool = COOL_S;
  return Math.max(floor, cur - STEP);
}

/** The lowest ratio paceStep steps down to from `base`: a dense screen never goes below one pixel to a CSS pixel. (A laptop held to 1.35 by the budget above once went to 0.8.) */
export function paceFloor(base) {
  return base > 1 ? 1 : Math.min(base, 0.8);
}

/**
 * A DESKTOP NEVER CHANGES IT WHILE ANYONE IS LOOKING. A step down in the middle of a walk is the whole picture going soft at once, with a freeze.
 * What the pacer asks for is noted for that world, and put on behind a loading plate: the next time the player goes there, for the whole of that visit.
 * Kept until the page is closed and no longer: a machine that was busy today is not tomorrow.
 */
export function newDeskPace() {
  const wanted = new Map();
  let here;   // where the ratio in use was chosen for: a bench opened there raises the plate too, and changes nothing
  return {
    note(world, ratio) { if (world && ratio > 0) wanted.set(world, ratio); },
    /** The ratio to put on now, or null to leave it: `hidden` is a loading plate over the picture, `world` where the player is or is being flown to. */
    ratio({ hidden, world, cur, base }) {
      if (world === here && cur <= base) return null;
      if (!hidden) { if (world) here = world; return null; }
      here = world;
      const to = Math.min(base, Math.max(paceFloor(base), wanted.get(world) ?? base));
      return to !== cur ? to : null;
    }
  };
}

/**
 * A PHONE STEPS DOWN ONCE PER WORLD, NOT ONCE PER VISIT. Each step is a canvas resize, which on a phone is a freeze of
 * its own, and it came a few seconds into every walk on the same world (the window refilled on each landing). On a
 * touch device the ratio a world settled at is kept (`TOUCH_DPR_KEY`, per world) and put on the canvas as the player
 * arrives, so later visits start there and the walk is not interrupted. A desktop does it unseen (`newDeskPace`).
 */
export const TOUCH_DPR_KEY = 'avalon_touch_dpr';

function readKept(store) {
  try { return JSON.parse(store?.getItem(TOUCH_DPR_KEY) || '{}') || {}; } catch (e) { return {}; }
}

/** The ratio kept for `world` on this device, held between `base` and its floor; null when none is kept. */
export function keptTouchDpr(world, base, store = globalThis.localStorage) {
  if (!world || !(base > 0)) return null;
  const v = Number(readKept(store)[world]);
  if (!(v > 0)) return null;
  return Math.min(base, Math.max(paceFloor(base), v));
}

/** Keep `ratio` as where `world` settled on this device. */
export function keepTouchDpr(world, ratio, store = globalThis.localStorage) {
  if (!world || !(ratio > 0) || !store) return;
  const all = readKept(store);
  all[world] = ratio;
  try { store.setItem(TOUCH_DPR_KEY, JSON.stringify(all)); } catch (e) { /* private mode: not kept */ }
}
