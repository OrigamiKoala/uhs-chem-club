/** pace.js — how scrolling becomes the journey's clock. Shared by the page (boot.js) and the picture (journey.js), so words and keys keep step. */

/** The scenes, in order: the name, the ship, the mystery, the bench, the guardian, practice, the name again. */
export const LAST = 6;
/** Scenes ease in and out of their resting places, but scrolling always moves something. */
export function journeyAt(s) {
  s = Math.min(LAST, Math.max(0, s));
  const k = Math.min(LAST - 1, Math.floor(s)), u = s - k, e = u * u * u * (u * (u * 6 - 15) + 10);
  return k + u * .3 + e * .7;
}
/** One frame nearer to where the scroll is. */
export const follow = (p, to, dt) => { const d = to - p; return Math.abs(d) < 1e-5 ? to : p + d * (1 - Math.exp(-dt * 4.2)); };
