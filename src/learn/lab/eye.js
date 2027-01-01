/**
 * lab/eye.js — What part of the bench is looked at. One camera for the built bench and the drawn one.
 *
 * It wants a rectangle of bench (centimeters, `want`), and fits it into the part of the screen no panel covers (`box`, pixels). `slide` is a finger pushing the bench along.
 */
export class Eye {
  constructor() { this.W = 1; this.H = 1; this.to = this.box = { l: 0, t: 0, w: 1, h: 1 }; this.now = null; this.want = { x: 0, y: 28, w: 100, h: 66 }; this.slide = 0; this.limit = 50; this.calm = false; }
  setGlass(W, H, box) { const k = JSON.stringify([W, H, box]); if (k === this.was) return false; this.was = k; const same = W === this.W && H === this.H; this.W = W; this.H = H; this.to = box; if (!same || this.calm) this.box = { ...box }; return true; } // a panel that opens moves the bench over, and does not jump it
  look(want, jump = false) { this.want = want; if (jump || !this.now || this.calm) this.now = { ...want }; }
  push(cm) { this.slide = Math.max(-this.limit, Math.min(this.limit, this.slide + cm)); }
  /** Eases toward what is wanted; true while it is still moving. */
  step(dt) {
    if (!this.now) this.now = { ...this.want }; const k = 1 - Math.exp(-dt * 6); let far = 0;
    for (const a of ['x', 'y', 'w', 'h']) { const d = (a === 'x' ? this.want.x + this.slide : this.want[a]) - this.now[a]; far = Math.max(far, Math.abs(d)); this.now[a] += Math.abs(d) < 0.01 ? d : d * k; }
    for (const a of ['l', 't', 'w', 'h']) { const d = this.to[a] - this.box[a]; if (!d) continue; far = Math.max(far, Math.abs(d) / 20); this.box[a] += Math.abs(d) < 0.3 ? d : d * k; }
    return far > 0.01;
  }
  /** Pixels in a centimeter, at the plane z = 0. */
  get scale() { return Math.min(this.box.w / this.now.w, this.box.h / this.now.h); }
  get centre() { return [this.box.l + this.box.w / 2, this.box.t + this.box.h / 2]; }
}
/** The rectangle that holds these boxes with room round them. */
export function around(list, pad = 5, least = 24) { const x0 = Math.min(...list.map(b => b.x - b.w)); const x1 = Math.max(...list.map(b => b.x + b.w)); const y0 = Math.min(...list.map(b => b.y)); const y1 = Math.max(...list.map(b => b.y + b.h)); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, w: Math.max(least, x1 - x0 + pad * 2), h: Math.max(least * 0.8, y1 - y0 + pad * 2) }; }
