/**
 * lab/carry.js — How a thing moves while a hand has it, and on its way to where it was put. Nothing on the bench is ever in one place and then in another.
 *
 * HELD, it is under the finger in every picture, wherever the view has got to, and leans a little as it is swung (`carryStep`). OVER A MOUTH it goes to the pouring place and still
 * gives a little to the finger (`leanStep`). LET GO, or moved by two taps, it is taken there in an arc (`Glides`). Pure sums, no screen, so `verify:labs` can carry things too.
 */
export const FRONT = 11;   // centimeters in front of the middle of the bench: clear of everything that stands on it
const KEYS = ['x', 'y', 'z', 'tilt'];
const near = (dt, rate) => 1 - Math.exp(-dt * rate);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = t => t * t * (3 - 2 * t);

/**
 * One picture of carrying. `at` is changed: { x, y, z, tilt, sway }. `spot(z)` gives [x, y] of the finger on the plane z, less where on the thing it took hold. `free` is how long
 * ago it was picked up or came away from a mouth: for a quarter of a second it catches up with the finger, and then it is where the finger is.
 */
export function carryStep(at, spot, dt, free, calm = false) {
  at.z += (FRONT - at.z) * (calm ? 1 : near(dt, 12)); const [x, y] = spot(at.z); const was = at.x; const k = calm ? 1 : near(dt, 14 + 130 * smooth(clamp(free / 0.25, 0, 1)));
  at.x += (x - at.x) * k; at.y += (Math.max(0.3, y) - at.y) * k; at.tilt += (0 - at.tilt) * near(dt, 16); const v = dt > 0 ? (at.x - was) / dt : 0;
  at.sway = calm ? 0 : (at.sway || 0) + (clamp(v * 0.0022, -0.13, 0.13) - (at.sway || 0)) * near(dt, 9); return at;
}
/** Over a mouth: it goes to `want`, and gives a little to the finger, which is (dx, dy) centimeters from where it took hold there. `room`: how wide the mouth is. */
export function leanStep(at, want, dx, dy, room, dt, calm = false) {
  const give = Math.min(0.9, room * 0.45); const k = calm ? 1 : near(dt, 11); const x = want.x + give * Math.tanh(dx / 6); const y = want.y + 1.1 * Math.tanh(Math.max(0, dy) / 9);
  at.x += (x - at.x) * k; at.y += (y - at.y) * k; at.z += (want.z - at.z) * k; at.sway = (at.sway || 0) * (1 - near(dt, 14)); return at;
}

/** Where each thing was last drawn, and what is on its way somewhere. */
export class Glides {
  constructor(calm = false) { this.calm = calm; this.last = new Map(); this.going = new Map(); }
  clear() { this.last.clear(); this.going.clear(); }
  get busy() { return this.going.size > 0; }
  at(id) { return this.last.get(id) || null; }
  step(dt) { for (const [id, g] of this.going) { g.t += dt; if (g.t >= g.T) { this.going.delete(id); this.last.set(id, g.to); } } }
  /** Where to draw `id`, which belongs at `to`: null when that is where it is. `hand`: a hand has it, and it is drawn just there. */
  place(id, to, hand = false) {
    const here = { x: to.x, y: to.y, z: to.z, tilt: to.tilt || 0 }; const was = this.last.get(id); let g = this.going.get(id); if (hand || !was || this.calm) { this.going.delete(id); this.last.set(id, here); return null; }
    const off = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) + Math.abs(a.tilt - b.tilt) * 3;
    if (!g || off(g.to, here) > 3) { const d = off(was, here); if (d < 0.5) { if (!g) { this.last.set(id, here); return null; } } else { g = { from: was, t: 0, T: Math.min(0.55, 0.2 + d * 0.007), d }; this.going.set(id, g); } }
    if (!g) return null; g.to = here; const e = smooth(clamp(g.t / g.T, 0, 1)); const arc = Math.sin(Math.PI * e); const p = {}; for (const q of KEYS) p[q] = g.from[q] + (here[q] - g.from[q]) * e;
    p.y += arc * Math.min(5, g.d * 0.12); p.z += arc * Math.min(7, g.d * 0.2); this.last.set(id, p); return { ...to, ...p, held: e < 0.96, gliding: true };
  }
}
