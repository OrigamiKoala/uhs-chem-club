/**
 * chamber/eye.js — Where the chamber is looked at from. Pure: no THREE, no DOM.
 *
 * One eye serves the 3D model, the 2D drawing and the touch layer over both, so a place on a molecule is at the same spot on the glass in
 * all three, and an arrow drawn at 3D Off is the arrow that would have been drawn at 3D On.
 */

import { moleculeAt } from './scene.js';

const FOV = 34 * Math.PI / 180;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

export class Eye {
  constructor() {
    this.W = 1; this.H = 1; this.box = null; this.want = null;
    this.half = [3, 2, 2]; this.fixed = false; this.strip = 0;
    this.home();
  }

  /** The glass, and the part of it no panel covers. The first box is taken at once; later ones are eased to. */
  setGlass(W, H, box) {
    const first = !this.box || this.W !== W || this.H !== H;
    this.W = W; this.H = H; this.want = box;
    if (first) this.box = { ...box };
  }

  /** What has to fit: every scene the stage will show. `fixed` is a flat drawing, which does not turn. */
  frame(scenes, { fixed = false } = {}) {
    const h = [0.8, 0.8, 0.8];
    for (const s of scenes) {
      for (const { at } of s.sites) for (let d = 0; d < 3; d++) h[d] = Math.max(h[d], Math.abs(at[d]));
      // A molecule that turns by itself may come to lie any way round.
      if (s.loose) for (const mol of new Set(s.graph.atoms.map(A => A.mol))) { const { c, r } = moleculeAt(s, mol); for (let d = 0; d < 3; d++) h[d] = Math.max(h[d], Math.abs(c[d]) + r); }
    }
    // Molecules that carry names (`tags`) leave a strip of the glass at their right for them.
    this.strip = scenes.some(s => s.tags && Object.keys(s.tags).length) ? 92 : 0;
    this.half = fixed ? [h[0] + 0.7, h[1] + 0.7, 0] : [h[0] + 1.3, h[1] + 1.3, h[2]];
    this.fixed = fixed;
  }

  home() { this.yaw = 0; this.pitch = 0; this.zoom = 1; this.toYaw = 0; this.toPitch = 0; this.toZoom = 1; }
  turn(dx, dy) { if (this.fixed) return; this.toYaw += dx; this.toPitch = clamp(this.toPitch + dy, -1.45, 1.45); }
  scale(k) { this.toZoom = clamp(this.toZoom * k, 0.6, 3); }

  /** Ease towards what was asked for. Returns whether anything is still moving. */
  step(dt) {
    const k = 1 - Math.exp(-dt * 14); let moving = false;
    const to = (v, w, eps) => { if (Math.abs(w - v) < eps) return w; moving = true; return v + (w - v) * k; };
    this.yaw = to(this.yaw, this.toYaw, 1e-4); this.pitch = to(this.pitch, this.toPitch, 1e-4); this.zoom = to(this.zoom, this.toZoom, 1e-4);
    if (this.want) for (const d of ['x', 'y', 'w', 'h']) this.box[d] = to(this.box[d], this.want[d], 0.3);
    return moving;
  }

  get fov() { return FOV; }
  /** Pixels per angstrom at one angstrom away. */
  get focal() { return this.H / 2 / Math.tan(FOV / 2); }
  /** Far enough back for the whole scene to fit the open part of the glass. */
  get dist() {
    const o = this.box || { w: this.W, h: this.H }; const b = { w: Math.max(o.w - this.strip, o.w / 2), h: o.h };
    return (Math.max(this.half[0] / (b.w / 2), this.half[1] / (b.h / 2)) * this.focal + this.half[2] * 0.6) / this.zoom;
  }
  get centre() { const b = this.box; return b ? [b.x + Math.max(b.w - this.strip, b.w / 2) / 2, b.y + b.h / 2] : [this.W / 2, this.H / 2]; }

  rotate(v) {
    const cy = Math.cos(this.yaw); const sy = Math.sin(this.yaw); const cp = Math.cos(this.pitch); const sp = Math.sin(this.pitch);
    const x = v[0] * cy + v[2] * sy; const z = -v[0] * sy + v[2] * cy;
    return [x, v[1] * cp - z * sp, v[1] * sp + z * cp];
  }
  /** A place in the scene as { x, y } on the glass, `s` pixels per angstrom there, and how far off it is. */
  project(v) {
    const [x, y, z] = this.rotate(v); const depth = Math.max(0.5, this.dist - z); const s = this.focal / depth; const [cx, cy] = this.centre;
    return { x: cx + x * s, y: cy - y * s, s, depth };
  }
}
export const FOV_DEG = FOV * 180 / Math.PI;

/**
 * The part of a W by H glass that nothing covers. The card stands on the left of a laptop, along the foot of an upright phone and on the right
 * of a phone held sideways, where a boss's plate stands over it. Each of `top`, `card`, `panel` and `plate` is { l, t, r, b, w } or null.
 */
export function freeBox(W, H, { top = null, card = null, panel = null, plate = null }) {
  let l = 0; let t = top ? top.b : 0; let R = W; let b = H;
  if (card) { if (card.w > W * 0.55) b = Math.min(b, card.t); else if (card.b - card.t > H * 0.2) { if (card.l > W - card.r) R = Math.min(R, card.l); else l = Math.max(l, card.r); } }
  if (panel) { if (panel.w > W * 0.7) t = Math.max(t, panel.b); else R = Math.min(R, panel.l); }
  if (plate && plate.t < H * 0.4 && plate.l < R - 20 && plate.r > l + 20) t = Math.max(t, plate.b);
  if (R - l < 120) { l = 0; R = W; } if (b - t < 120) { t = Math.min(t, H * 0.2); b = Math.max(b, H * 0.6); }
  return { x: l + 10, y: t + 10, w: R - l - 20, h: b - t - 20 };
}
