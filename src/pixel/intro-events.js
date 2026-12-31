/**
 * intro-events.js — what goes wrong at the start of each quest, drawn in pixels: the same events as the 3D game's
 * (`three/mystery/events.js`), from the same data (`npc/intros/<world>.js` `event`), for the scenes at 3D Off
 * (`intro-scene.js`) and for the damage that stays on the map until the quest is solved.
 *
 * Eight pixels are a metre here, as on the people (a grown person is 14 pixels tall), not the map's four, so that what
 * happened can be made out beside them. Each kind gives
 *   w, h             how far it reaches each side of its middle, and how tall it stands (pixels)
 *   flat(g, p, t)    what lies on the ground, under everyone's feet
 *   up(g, p, t, run) what stands; `run` is seconds into its shot while it plays, null when it is only standing there
 * `p` is 0 before it happened and 1 once it is done, `t` a clock for what keeps moving. Everything is `fillRect`, so the
 * checks paint it in Node (`verify:intros`).
 */
import { hash } from './draw.js';
import { personFrame } from './sprites.js';

const clamp01 = v => (v < 0 ? 0 : v > 1 ? 1 : v);
const seg = (p, a, b) => { const k = clamp01((p - a) / (b - a)); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;
const num = c => (typeof c === 'number' ? c : parseInt(c.slice(1), 16));
const css = n => `#${(n & 0xffffff).toString(16).padStart(6, '0')}`;
const cache = new Map();
/** Between two colours. */
function mix(a, b, k) {
  const q = Math.round(clamp01(k) * 32), id = `${a}|${b}|${q}`;
  let c = cache.get(id);
  if (!c) {
    const A = num(a), B = num(b), f = s => Math.round(lerp((A >> s) & 255, (B >> s) & 255, q / 32)) << s;
    c = css(f(16) | f(8) | f(0));
    if (cache.size > 4000) cache.clear();
    cache.set(id, c);
  }
  return c;
}
const lit = (c, k = 0.35) => mix(c, 0xffffff, k), dim = (c, k = 0.35) => mix(c, 0x08080c, k);

const OUT = '#121015', STEEL = '#7d818c', STEEL_HI = '#aeb2bb', STEEL_LO = '#4b4e58', IRON = '#34363e', WOOD = '#7a5634', WOOD_HI = '#9c7446', WOOD_LO = '#523820', RUST = '#8c4a26', PAPER = '#e8e2d0', ICE = '#d3e8f2', ICE_LO = '#9fc4d8', GLASS = '#a9c9d2';
const CLOAK = { H: '#1d1d23', S: '#0a0a0c', E: '#0a0a0c', C: '#26272e', A: '#33343d', B: '#17130f', L: '#1b1a1e' };

/** The hooded figure, as a person's frame. */
export const cloakFrame = (face, frame) => personFrame('fifth-cloak', CLOAK, face, frame);

/** Drawing round one point: x to the right, y up being negative, in whole pixels. */
export class Pen {
  constructor() { this.ctx = null; this.x = 0; this.y = 0; }
  at(ctx, x, y) { this.ctx = ctx; this.x = Math.round(x); this.y = Math.round(y); ctx.globalAlpha = 1; return this; }
  a(v) { this.ctx.globalAlpha = clamp01(v); return this; }
  r(x, y, w, h, c) { if (w <= 0 || h <= 0) return this; this.ctx.fillStyle = typeof c === 'number' ? css(c) : c; this.ctx.fillRect(this.x + Math.round(x), this.y + Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); return this; }
  /** A box with an outline, lit from the left and above. */
  box(x, y, w, h, c) { this.r(x - 1, y - 1, w + 2, h + 2, OUT).r(x, y, w, h, c).r(x, y, w, 1, lit(c, 0.3)).r(x + w - 1, y + 1, 1, h - 1, dim(c, 0.3)); return this; }
  /** A filled ellipse. */
  oval(cx, cy, rx, ry, c) { for (let j = -Math.round(ry); j <= Math.round(ry); j++) { const q = 1 - (j / (ry + 0.5)) ** 2; if (q > 0) { const w = Math.round(rx * Math.sqrt(q)); this.r(cx - w, cy + j, w * 2 + 1, 1, c); } } return this; }
  line(x0, y0, x1, y1, c, th = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) this.r(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, th, th, c); return this; }
  /** A ragged sheet on the ground, `k` of the way spread. */
  sheet(cx, cy, rx, ry, k, c, tint = c, seed = 1) {
    if (k <= 0.01) return this;
    const R = Math.round(ry * k);
    for (let j = -R; j <= R; j++) {
      const q = 1 - (j / (R + 0.6)) ** 2; if (q <= 0) continue;
      const wob = 1 - 0.22 * hash(j * 7 + seed) - 0.1 * Math.sin(j * 1.3 + seed), w = Math.max(1, Math.round(rx * k * Math.sqrt(q) * wob)), sh = Math.round((hash(j * 3 + seed * 5) - 0.5) * 3 * k);
      this.r(cx - w + sh, cy + j, w * 2, 1, c);
      if (tint !== c) for (let i = 0; i < w / 4; i++) { const u = hash(j * 131 + i * 17 + seed); this.r(cx - w + sh + u * (w * 2 - 3), cy + j, 1 + hash(i + j) * 3, 1, tint); }
    }
    return this;
  }
  /** Smoke or steam: `n` puffs rising from a point. */
  puff(x, y, t, { n = 6, rise = 16, wide = 6, c = '#cfd3d8', a = 0.5, s = 3, life = 2.6, lean = 3 } = {}) {
    if (a <= 0.02) return this;
    for (let i = 0; i < n; i++) { const k = (i / n + t / life) % 1, z = s * (0.6 + k); this.a(a * (1 - k)).r(x + Math.sin(i * 12.9 + t) * wide * (0.2 + k) + lean * k - z / 2, y - rise * k - z / 2, z, z, c); }
    return this.a(1);
  }
  /** A stream of drops from a point, falling. */
  jet(x, y, dx, dy, fall, t, c, a = 1, n = 8, life = 0.7) { if (a <= 0.02) return this; this.a(a); for (let i = 0; i < n; i++) { const k = (i / n + t / life) % 1; this.r(x + dx * k, y + dy * k + fall * k * k, k > 0.6 ? 2 : 1, 1, c); } return this.a(1); }
  sparks(x, y, t, c = '#ffd88a', a = 1, n = 9, r = 12) { if (a <= 0.02) return this; const b = Math.floor(t / 0.4), k = (t / 0.4) % 1; this.a(a * (1 - k)); for (let i = 0; i < n; i++) { const u = hash(i * 31 + b * 97), v = hash(i * 57 + b * 13); this.r(x + (u - 0.5) * 2 * r * k, y - v * r * k + r * 0.9 * k * k, 1, 1, i % 3 ? c : '#fff4d6'); } return this.a(1); }
  flame(x, y, w, h, t, c = '#ff9a3c') { for (let i = 0; i < w; i++) { const u = (i + 0.5) / w, k = Math.sin(u * Math.PI) * (0.65 + 0.35 * Math.sin(t * 13 + i * 2.1) * Math.sin(t * 7.3 + i)); const H = Math.max(1, h * k); this.r(x - w / 2 + i, y - H, 1, H, dim(c, 0.25)); this.r(x - w / 2 + i, y - H * 0.7, 1, H * 0.7, c); this.r(x - w / 2 + i, y - H * 0.38, 1, H * 0.38, '#fff0c4'); } return this; }
  /** Things thrown from a point that land round about and lie there. */
  bits(n, k, from, spread, c, { s = 2, up = 8, seed = 1, squash = 0.45, c2 = c, dir = 0 } = {}) {
    if (k <= 0) return this;
    for (let i = 0; i < n; i++) {
      const a = hash(i * 31 + seed) * Math.PI * 2, d = spread * Math.sqrt(0.08 + 0.92 * hash(i * 57 + seed)), q = clamp01((k - hash(i * 7 + seed) * 0.35 * (k < 1 ? 1 : 0)) / (1 - hash(i * 7 + seed) * 0.35));
      if (q <= 0) continue;
      const x = lerp(from[0], Math.cos(a) * d + dir * d, q), y = lerp(from[1], Math.sin(a) * d * squash, q * q) - up * 4 * q * (1 - q) * hash(i * 3 + seed), z = s * (0.6 + 0.8 * hash(i * 11 + seed));
      this.r(x, y - z, z, z, hash(i * 5) > 0.5 ? c : c2); if (z > 2) this.r(x, y - 1, z, 1, dim(c, 0.4));
    }
    return this;
  }
  drum(x, y, c, { label = 0, band = null, over = 0, lid = true } = {}) {
    if (over) { const s = over < 0 ? -1 : 1; this.r(x - 6, y - 8, 12, 9, OUT).r(x - 5, y - 7, 10, 7, c).r(x - 5, y - 6, 10, 1, lit(c)).r(x - 2, y - 7, 1, 7, dim(c)).r(x + 2, y - 7, 1, 7, dim(c)).r(x + (s > 0 ? 4 : -5), y - 6, 1, 5, '#15151a'); return this; }
    this.r(x - 5, y - 11, 10, 12, OUT).r(x - 4, y - 9, 8, 9, c).r(x - 4, y - 9, 1, 9, lit(c)).r(x + 3, y - 9, 1, 9, dim(c)).r(x - 4, y - 6, 8, 1, dim(c, 0.25)).r(x - 4, y - 3, 8, 1, dim(c, 0.25)).r(x - 3, y - 10, 6, 2, lid ? lit(c, 0.25) : '#15151a');
    if (band) this.r(x - 4, y - 5, 8, 1, band);
    if (label > 0) this.r(x - 2, y - 8, 4, Math.round(4 * label), PAPER);
    return this;
  }
  tank(x, y, w, h, c) { this.r(x - w / 2 - 1, y - h - 1, w + 2, h - 1, OUT).r(x - w / 2 + 2, y - h - 3, w - 4, 3, OUT); this.r(x - w / 2, y - h, w, h - 3, c).r(x - w / 2 + 3, y - h - 2, w - 6, 2, lit(c, 0.2)).r(x - w / 2, y - h, 2, h - 3, lit(c)).r(x + w / 2 - 2, y - h, 2, h - 3, dim(c)); for (const k of [0.35, 0.75]) this.r(x - w / 2, y - h * k - 1, w, 1, dim(c, 0.25)); this.r(x - w / 2 + 1, y - 3, 2, 4, IRON).r(x + w / 2 - 3, y - 3, 2, 4, IRON); return this; }
  pipe(x0, x1, y, c = STEEL, legs = true) { const H = 9; if (legs) for (const x of [x0 + 5, x1 - 6]) this.r(x, y - H, 2, H, IRON).r(x - 1, y - 1, 4, 1, IRON); this.r(x0, y - H - 4, x1 - x0, 5, OUT).r(x0, y - H - 3, x1 - x0, 3, c).r(x0, y - H - 3, x1 - x0, 1, lit(c)); for (const x of [x0, x1 - 2]) this.r(x, y - H - 5, 2, 7, STEEL_LO); return this; }
  dial(x, y, r, k, red = 0.72) { this.oval(x, y, r + 1, r + 1, IRON).oval(x, y, r, r, PAPER); const A = q => (0.75 - 1.5 * q) * Math.PI; for (let i = 0; i <= 6; i++) { const a = A(i / 6); this.r(x - Math.sin(a) * (r - 0.6) , y - Math.cos(a) * (r - 0.6), 1, 1, i / 6 >= red ? '#b03224' : '#57534a'); } const a = A(clamp01(k)); this.line(x, y, x - Math.sin(a) * (r - 1.6), y - Math.cos(a) * (r - 1.6), '#b03224'); return this; }
  /** An open steel tub, its liquid `k` of the way up. */
  tub(x, y, w, h, c, k = 0.8, { clear = false } = {}) {
    const L = Math.round((h - 3) * (1 - k));
    this.r(x - w / 2 - 1, y - h - 2, w + 2, h + 3, OUT).r(x - w / 2, y - h + 1, w, h - 1, clear ? mix(c, 0xffffff, 0.12) : STEEL);
    if (clear) this.r(x - w / 2, y - h + 1, w, L + 1, '#3a4249').r(x - w / 2, y - h + 1, 1, h - 1, GLASS).r(x + w / 2 - 1, y - h + 1, 1, h - 1, GLASS);
    else this.r(x - w / 2, y - h + 1, 2, h - 1, STEEL_HI).r(x + w / 2 - 2, y - h + 1, 2, h - 1, STEEL_LO).r(x - w / 2, y - h * 0.45, w, 1, STEEL_LO);
    this.r(x - w / 2 + 1, y - h - 1, w - 2, 3, '#22252b');
    if (!clear || L < 2) this.r(x - w / 2 + 2, y - h - 1 + Math.min(2, L * 0.4), w - 4, 3 - Math.min(2, L * 0.4), c).r(x - w / 2 + 3, y - h - 1 + Math.min(2, L * 0.4), 4, 1, lit(c, 0.4));
    return this;
  }
  sack(x, y, c = '#b59a6c', over = false) { if (over) this.r(x - 5, y - 4, 10, 5, OUT).r(x - 4, y - 3, 8, 3, c).r(x - 4, y - 3, 8, 1, lit(c, 0.25)); else this.r(x - 4, y - 8, 8, 9, OUT).r(x - 3, y - 6, 6, 6, c).r(x - 3, y - 6, 1, 6, lit(c)).r(x - 1, y - 7, 2, 1, dim(c)); return this; }
  rock(x, y, s, c) { this.r(x - s / 2 - 1, y - s * 0.8, s + 2, s * 0.8 + 1, OUT).r(x - s / 2, y - s * 0.8 + 1, s, s * 0.8 - 1, c).r(x - s / 2 + 1, y - s * 0.8, s - 2, 1, lit(c, 0.25)).r(x - s / 2, y - s * 0.8 + 1, s * 0.45, s * 0.3, lit(c, 0.2)).r(x + s * 0.15, y - s * 0.3, s * 0.35, s * 0.3, dim(c, 0.3)); return this; }
  person(x, y, look, face, frame) { const img = look === 'cloak' ? cloakFrame(face, frame) : null; if (img) this.ctx.drawImage(img, this.x + Math.round(x - img.width / 2), this.y + Math.round(y - img.height + 1)); return this; }
}

const none = () => {};
const E = {};

/* ---------------- water and cold ---------------- */

E.freeze = ({ r = 7, boat = false, trough = false }) => (trough ? {
  w: 14, h: 12,
  flat: (g, p) => g.sheet(0, 1, 18, 7, seg(p, 0.3, 1), '#e6eef3', '#c6d7e1', 4),
  up(g, p, t) {
    const k = seg(p, 0.1, 0.8);
    g.r(-12, -2, 2, 3, WOOD_LO).r(10, -2, 2, 3, WOOD_LO).box(-13, -8, 26, 7, WOOD).r(-11, -9, 22, 3, mix(0x3f6a78, 0xdbe9f1, k)).r(-6, -8, 1, 6, IRON).r(6, -8, 1, 6, IRON);
    if (k < 0.6) g.r(-8 + Math.sin(t * 2) * 2, -8, 4, 1, lit(0x3f6a78, 0.4));
    g.r(1, -11 + (1 - k) * Math.sin(t * 2.4) * 0.8, 3, 3, STEEL_HI);
    for (let i = 0; i < 7 * seg(p, 0.45, 1); i++) g.r(-12 + i * 4, -1, 1, 1 + hash(i) * 3, ICE);
  }
} : {
  w: Math.round(r * 4), h: 26,
  flat(g, p) {
    const k = seg(p, 0, 0.92), X = r * 5, Y = r * 3.8;
    g.sheet(0, 0, X, Y, k, '#dfeaf0', '#bcd4e0', 2);
    // Cracks across it, and plates of it pushed up.
    const q = seg(p, 0.5, 1);
    for (let i = 0; i < 9 * q; i++) { const a = i * 0.7, d = X * 0.72; g.line(Math.cos(a) * 14, Math.sin(a) * 9, Math.cos(a + 0.12) * d * (0.5 + 0.4 * hash(i)), Math.sin(a + 0.12) * d * 0.6 * (0.5 + 0.4 * hash(i)), '#8fb3c6'); }
    for (let i = 0; i < 22 * q; i++) { const a = hash(i * 3) * 6.3, d = 0.35 + 0.5 * hash(i * 7), x = Math.cos(a) * X * d, y = Math.sin(a) * Y * d; g.r(x, y, 4 + hash(i) * 4, 2, '#f6fbfd').r(x, y + 2, 4 + hash(i) * 4, 1, '#86a9bd'); }
  },
  up(g, p, t) {
    if (!boat) return;
    const k = seg(p, 0.12, 0.62), y = Math.round((1 - k) * Math.sin(t * 1.6) - k * 2), lean = k * 2;
    // The hull, longer than it is high, heeled over once the ice has it.
    for (let i = -17; i <= 17; i++) { const e = Math.abs(i + 2) / 19, top = -7 - Math.max(0, i - 8) * 0.35 + y + (i / 17) * lean, bot = 1 - e * e * 4 + y + (i / 17) * lean; g.r(i, top - 1, 1, 1, '#d8c7a0').r(i, top, 1, bot - top, i % 6 ? '#6b4d33' : '#533a26').r(i, bot, 1, 1, OUT); }
    g.box(-10, -18 + y, 10, 10, '#2f6b45').r(-9, -16 + y, 3, 4, '#cfe0dc').r(-4, -16 + y, 3, 4, '#cfe0dc').r(-12, -20 + y, 14, 2, '#24523a');
    g.r(5, -27 + y, 1, 19, WOOD_LO).r(4, -28 + y, 3, 2, '#f5c76b').box(8, -13 + y, 5, 4, WOOD_HI);
  }
});

E.frost = ({ what = 'pipe', clamp = false, leak = false, needle = [0.62, 0.62] }) => ({
  w: what === 'tank' ? 12 : 20, h: 24,
  flat: (g, p) => g.sheet(0, 1, what === 'tank' ? 16 : 22, 6, seg(p, 0.3, 1), '#e6eef3', '#c6d7e1', 3),
  up(g, p, t) {
    const k = seg(p, clamp ? 0.36 : 0, clamp ? 0.96 : 0.9);
    if (what === 'tank') {
      g.tank(0, 0, 16, 22, '#7d848c');
      g.a(0.92); for (let i = 0; i < 16; i++) { const h = 19 * k * (0.75 + 0.25 * hash(i * 5)); g.r(-8 + i, -3 - h, 1, h, i % 4 ? '#e9f2f6' : '#c8dbe6'); } g.a(1);
      for (let i = 0; i < 5 * k; i++) g.r(-7 + i * 3.4, -4, 1, 2 + hash(i) * 3, ICE);
      g.dial(0, -14, 4, lerp(needle[0], needle[1], k));
    } else {
      g.pipe(-20, 20, 0, '#7d848c');
      const R = 19 * k; g.r(-R, -13, R * 2, 4, '#eef5f8'); for (let i = -Math.round(R); i < R; i += 2) g.r(i, -14 - hash(i + 90) * 2, 1, 1, '#ffffff').r(i, -9, 1, 1 + hash(i + 50) * 4 * k, ICE);
      if (clamp) { const q = clamp01(p / 0.16); g.y -= Math.round(16 * (1 - q * q)); }
      if (clamp) g.box(-3, -18, 6, 10, '#a8762c').r(-1, -22, 2, 5, RUST).r(-1, -23, 8, 2, RUST).r(-2, -17, 1, 1, STEEL_HI).r(2, -17, 1, 1, STEEL_HI);
      if (leak) g.jet(8, -13, 13, -9, 0, t, '#f2f7fa', 0.9 * seg(p, 0, 0.1), 10, 0.5);
    }
    g.puff(0, -10, t, { n: 6, rise: 8, wide: 14, c: '#e6f0f5', a: 0.35 * k, s: 3, life: 4 });
  }
});

E.dry = ({ color = 0x4f7480 }) => ({
  w: 16, h: 6,
  flat(g, p) { const k = 1 - seg(p, 0.05, 0.95); g.sheet(0, 0, 21, 9, 1, '#6a6760', '#5c5a54', 6); g.sheet(0, 0, 19, 8, k, css(color), lit(color, 0.35), 6); if (k < 0.7) for (let i = 0; i < 8; i++) g.r(-15 + i * 4, -3 + hash(i) * 6, 2, 1, '#8a867b'); },
  up: (g, p, t) => g.puff(0, 0, t, { n: 8, rise: 16, wide: 16, c: '#dfe8ec', a: 0.4 * Math.sin(Math.PI * clamp01(p * 0.9 + 0.05)), s: 2, life: 3 })
});

E.torch = () => ({
  w: 16, h: 18,
  flat: (g, p) => g.sheet(-2, 1, 15, 5, seg(p, 0.3, 1), '#4f7480', '#7da3ae', 3),
  up(g, p, t) {
    const k = seg(p, 0.1, 1);
    g.box(-13, -6, 19, 2, IRON).r(-12, -4, 2, 5, IRON).r(3, -4, 2, 5, IRON);
    g.box(-10 + k * 2, -17 + k * 3, 13 - k * 4, 10 - k * 3, ICE).r(-9 + k * 2, -16 + k * 3, 4, 3, '#ffffff').r(-4, -14 + k * 2, 1, 7 - k * 2, ICE_LO);
    g.r(-5, -24, 2, 9, '#f2f0e8').r(-5, -19 + (1 - seg(p, 0, 0.35)) * 3, 1, 6, '#c03a2a').r(-6, -25, 4, 1, STEEL_LO);
    g.box(13, -9, 5, 9, '#a3382c').r(14, -12, 3, 2, STEEL).line(14, -12, 8, -13, IRON, 1).r(6, -14, 3, 2, '#b5753a');
    g.a(0.9).flame(3, -10, 5, 5, t, '#6fa8ff').a(1);
    for (let i = 0; i < 4; i++) { const q = (t * 0.9 + i / 4) % 1; if (p > 0.15) g.r(-8 + i * 3, -4 + q * 5, 1, 1, '#7da3ae'); }
  }
});

E.saw = () => ({
  w: 18, h: 18,
  flat: (g, p) => g.bits(26, seg(p, 0.15, 1), [2, -8], 15, '#eef6fa', { s: 2, up: 4, seed: 4 }),
  up(g, p, t) {
    const cut = seg(p, 0.05, 0.6), snapped = p > 0.72, x = snapped ? 0 : Math.sin(t * 9) * 4 * (p > 0.02 ? 1 : 0);
    g.r(-14, -5, 3, 6, WOOD).r(10, -5, 3, 6, WOOD).box(-17, -14, 34, 9, ICE).r(-16, -13, 32, 2, '#ffffff').r(-16, -7, 32, 1, ICE_LO).r(2, -14, 1, 1 + cut * 3, '#4f7480');
    if (!snapped) g.line(-9 + x, -17 + cut * 2, 13 + x, -15 + cut * 2, STEEL_HI, 2).box(13 + x, -18 + cut * 2, 4, 5, WOOD_LO);
    else { const q = seg(p, 0.72, 0.95); g.line(-4, -16, 4, -14, STEEL_HI, 2).line(8, lerp(-15, 0, q), 15, lerp(-15, 2, q), STEEL_HI, 2).box(15, lerp(-18, -2, q), 4, 4, WOOD_LO); }
  }
});

/* ---------------- liquids ---------------- */

E.spill = ({ from = 'drum', color = 0x5d8db0, tint = color, n = 2, r = 3, band = 0xc9a23a, body = 0x4d5b4a, crust = false }) => {
  const R = r * 6.5;
  return {
    w: Math.round(Math.max(16, R * 0.75, from === 'drum' ? 9 * (n - 1) + 11 : 0)), h: from === 'tank' ? 24 : 16,
    flat(g, p) { const k = seg(p, 0.1, 1); g.sheet(from === 'pipe' ? 3 : 0, 3, R, R * 0.42, k, css(color), lit(color, 0.3), 5); if (crust) { const q = seg(p, 0.5, 1); for (let i = 0; i < 40 * q; i++) { const a = hash(i) * 6.3, d = 0.55 + 0.4 * hash(i * 3); g.r(Math.cos(a) * R * d, 3 + Math.sin(a) * R * 0.42 * d, 2, 1, css(tint)); } } },
    up(g, p, t) {
      const run = p > 0.05 && p < 0.98 ? 1 : 0.6;
      if (from === 'pipe') { g.pipe(-20, 20, -2, '#a8693c'); g.jet(3, -9, 1, 2, 9, t, css(color), p > 0.04 ? 1 : 0, 9, 0.5).r(2, -10, 3, 1, '#2a1a12'); }
      else if (from === 'tank') { g.tank(0, -2, 18, 22, '#7f8a86'); g.jet(6, -8, 6, 0, 9, t, css(color), p > 0.04 ? run : 0, 9, 0.55).r(5, -9, 2, 3, '#1c1d20'); }
      else if (from === 'cart') { const q = seg(p, 0, 0.22); g.r(-14, -4, 16, 3, WOOD).r(-15, -5, 18, 1, WOOD_HI); g.oval(-10, 0, 3, 3, IRON).oval(-2, 0, 3, 3, IRON).oval(-10, 0, 1, 1, STEEL); if (q < 0.5) g.box(-10, -16 + q * 8, 9, 11, '#d6dfda').r(-9, -11 + q * 8, 7, 5, css(color)); else { g.box(2, -6, 11, 7, '#d6dfda').r(3, -2, 9, 2, css(color)).r(13, -5, 1, 4, '#33383a'); } }
      else for (let i = 0; i < n; i++) { const x = -9 * (n - 1) / 1 + i * 18 - 4, q = seg(p, i * 0.14, i * 0.14 + 0.16); g.drum(x + q * 5, -3 + (i % 2) * 5, css(body), q > 0.5 ? { over: 1 } : { band: css(band) }); if (q > 0.5) g.jet(x + 10, -7 + (i % 2) * 5, 3, 0, 5, t, css(color), p < 0.97 ? 1 : 0, 5, 0.5); }
    }
  };
};

E.vat = ({ n = 1, from = 0x5d8db0, to = 0x5d8db0, colors = null, level = [0.75, 0.75], bubbles = 0, grit = null, pour = null, clamps = null, solid = null, lids = false, coat = null, streams = null, clear = 0.9 }) => {
  const w = n > 1 ? 14 : 24, gap = 20, x0 = -(n - 1) * gap / 2;
  return {
    w: Math.round((n - 1) * gap / 2 + w / 2 + (streams ? 8 : 0)), h: 18,
    flat: none,
    up(g, p, t) {
      const k = seg(p, 0.12, 0.9);
      for (let i = 0; i < n; i++) {
        const x = x0 + i * gap, [a, b] = colors ? colors[i] : [from, to], L = lerp(level[0], level[1], k), c = mix(a, b, k), top = -14 + (1 - L) * 11;
        g.tub(x, 0, w, 14, c, L, { clear: true });
        g.a(clear > 0.8 ? 1 : 0.85).r(x - w / 2 + 1, top + 1, w - 2, -top - 2, c).a(1).r(x - w / 2 + 1, top, w - 2, 1, lit(c, 0.4));
        for (let q = 0; q < 6 * (bubbles || 0) * (0.35 + 0.65 * (1 - k)); q++) { const u = (t * 0.8 + hash(q + i * 9)) % 1; g.r(x - w / 2 + 3 + hash(q * 7) * (w - 6), lerp(-2, top + 1, u), 1, 1, lit(c, 0.6)); }
        const settle = solid ?? grit;
        if (settle !== null) { const q = seg(p, 0.3, 1); g.r(x - w / 2 + 1, -1 - 3 * q, w - 2, 3 * q, css(settle)); if (q < 1 && q > 0) for (let j = 0; j < 10; j++) g.r(x - w / 2 + 2 + hash(j * 3) * (w - 4), lerp(top + 2, -2, (t * 0.5 + hash(j)) % 1), 1, 1, css(settle)); if (grit !== null) for (let j = 0; j < 14 * q; j++) g.r(x - w / 2 + 2 + hash(j * 5 + 1) * (w - 4), lerp(top + 2, -4, hash(j * 9)), 1, 1, css(grit)); }
        if (lids) { g.box(x - w / 2 - 1, -18, w + 2, 2, STEEL).r(x - 2, -20, 4, 2, IRON); }
      }
      if (coat !== null) { const q = seg(p, 0.1, 0.85); g.r(-1, -21, 3, 19, STEEL).r(-1, -13, 3, 11 * q, css(coat)).r(-4, -22, 9, 2, IRON); for (let j = 0; j < 9 * q; j++) g.r(-3 + hash(j) * 6, -12 + hash(j * 3) * 10, 1, 1, lit(coat, 0.2)); }
      if (clamps !== null) { const q = seg(p, 0.15, 0.95); for (const s of [-1, 1]) g.r(s * 6 - 1, -19, 2, 16, IRON).line(s * 6, -19, s * 17, -15, s > 0 ? '#a3382c' : '#2a2b30').line(s * 17, -15, s * 18, 0, s > 0 ? '#a3382c' : '#2a2b30'); g.r(-8, -11, 4, 9 * q, css(clamps)); g.sparks(6, -18, t, '#ffd88a', q < 1 ? 0.7 : 0.15, 5, 6); for (let j = 0; j < 5; j++) { const u = (t + hash(j)) % 1; g.r(5 + hash(j * 5) * 3, lerp(-3, -12, u), 1, 1, '#ffffff'); } }
      if (streams) [[-1, streams[0]], [1, streams[1]]].forEach(([s, c]) => { g.r(s > 0 ? 9 : -20, -20, 11, 2, STEEL).r(s > 0 ? 8 : -9, -19, 2, 2, STEEL_LO); g.a(p < 0.97 ? 1 : 0.5).r(s * 8, -17, 1, 6, css(c)).a(1); });
      if (pour && p > 0.04 && p < 0.72) { g.box(9, -26, 8, 8, '#c9ced2').r(10, -23, 6, 4, css(pour.color)); g.jet(9, -20, -4, 2, 5, t, css(pour.color), 1, 8, 0.4); } else if (pour) g.box(w / 2 + 4, -8, 7, 8, '#c9ced2').r(w / 2 + 5, -2, 5, 1, css(pour.color));
    }
  };
};

E.pond = ({ from = 0x4d7f86, to = 0x9a9a3c, dead = true }) => ({
  w: 24, h: 8,
  flat(g, p, t) {
    const k = seg(p, 0.05, 0.9), c = mix(from, to, k);
    g.sheet(0, 0, 32, 13, 1, '#7a7568', '#8f8a7c', 3).sheet(0, 0, 28, 11, 1, c, lit(c, 0.2), 3);
    for (let i = 0; i < 26 * k; i++) { const a = hash(i * 7) * 6.3, d = 0.45 + 0.5 * hash(i * 13); g.r(Math.cos(a) * 26 * d, Math.sin(a) * 10 * d, 2 + hash(i) * 4, 1, lit(to, 0.45)); }
    if (k < 0.8) for (let i = 0; i < 4; i++) g.a(1 - k).r(-18 + i * 11 + Math.sin(t + i) * 2, -5 + i * 3, 5, 1, lit(c, 0.4)).a(1);
    if (dead) for (let i = 0; i < 4 * seg(p, 0.5, 1); i++) g.r(-13 + i * 8, -4 + hash(i) * 8, 4, 2, '#d9dcd6').r(-9 + i * 8, -4 + hash(i) * 8, 1, 2, '#a4a89f');
  },
  up: none
});

E.pump = ({ color = 0x4d7f86 }) => ({
  w: 20, h: 24,
  flat: g => g.sheet(4, 3, 26, 9, 1, '#7a7568', '#8f8a7c', 2).sheet(5, 3, 22, 7, 1, css(color), lit(color, 0.25), 2),
  up(g, p, t) {
    const v = 1 - seg(p, 0.15, 0.9), a = Math.sin(t * 2.6) * v + 0.55 * (1 - v);
    g.r(-3, -20, 2, 19, IRON).line(-8, 0, -2, -18, IRON, 2).line(5, 0, -1, -18, IRON, 2);
    g.line(-16, -20 + a * 4, 14, -20 - a * 4, RUST, 3).r(12, -21 - a * 4, 5, 6, dim(RUST, 0.2)).r(14, -15 - a * 4, 1, 14 + a * 4, STEEL_HI);
    g.box(-19, -9, 9, 9, '#3f5a48').line(-15, -9, -15, -18 + a * 4, STEEL, 2).r(17, -9, 6, 2, STEEL);
    if (v > 0.05) g.jet(23, -8, 3, 0, 8, t, lit(color, 0.35), v, 7, 0.5);
  }
});

E.crust = ({ color = 0xf1ece2, brine = 0x7fa09a }) => ({
  w: 20, h: 14,
  flat: (g, p) => g.bits(20, seg(p, 0.4, 1), [6, -6], 13, css(color), { s: 1.6, up: 2, seed: 8 }),
  up(g, p, t) {
    const k = seg(p, 0.05, 0.95);
    g.pipe(-20, 20, 0, '#7d848c').oval(8, -11, 6, 6, OUT).oval(8, -11, 5, 5, STEEL).oval(8, -11, 4, 4, '#23262b').oval(8, -11, 4 * (1 - k * 0.8), 4 * (1 - k * 0.8), css(brine)).r(8 - 1 + k, -11, 2 - k, 1, '#1d3a3a');
    for (let i = 0; i < 34 * k; i++) { const a = hash(i * 3) * 6.3, d = 3 + hash(i * 7) * 3.5 * k; g.r(8 + Math.cos(a) * d, -11 + Math.sin(a) * d, 2, 1, i % 3 ? css(color) : lit(color, 0.6)); }
    for (let i = 0; i < 14 * k; i++) g.r(-18 + i * 2.6, -9, 1, 1 + hash(i) * 3, css(color));
    g.jet(10, -9, 2, 0, 9, t, css(brine), 1 - k * 0.85, 6, 0.6);
  }
});

/* ---------------- things letting go ---------------- */

E.burst = ({ what = 'pipe', color = 0x7d98a4, steam = 0.4, soot = false, frost = false, wet = true }) => ({
  w: what === 'tank' ? 16 : 20, h: 24,
  flat(g, p) {
    const k = seg(p, 0.3, 0.75);
    if (soot) g.sheet(0, 1, 24, 9, k, '#1f1c1a', '#35302c', 5);
    else if (frost) g.sheet(0, 1, 22, 8, k, '#e2ebf0', '#c1d3dd', 5);
    else if (wet) g.sheet(0, 1, 22, 8, k, css(color), lit(color, 0.25), 5);
    g.bits(14, seg(p, 0.28, 0.6), [0, -10], 24, STEEL_LO, { s: 3, up: 14, c2: STEEL, seed: 7 });
  },
  up(g, p, t) {
    const gone = p > 0.3, sh = p > 0.05 && !gone ? Math.round(Math.sin(t * 40) * p * 4) : 0, blast = gone ? Math.max(0, 1 - (p - 0.3) / 0.28) : 0;
    if (what === 'tank') {
      g.tank(sh, 0, 18, 22, '#8a6f52');
      if (gone) { g.r(-5, -20, 11, 14, OUT).r(-3, -18, 7, 11, '#1a1614'); for (const [x, y, w, h] of [[-9, -17, 5, 3], [5, -20, 6, 3], [5, -9, 6, 3], [-8, -8, 4, 2]]) g.r(x, y, w, h, '#a98a68').r(x, y + h, w, 1, OUT); }
      else g.r(-7 + sh, -14, 14, 1, dim('#8a6f52', 0.3));
    } else if (!gone) g.pipe(-20 + sh, 20 + sh, 0, '#7d848c');
    else { g.pipe(-20, -4, 0, '#7d848c').pipe(6, 20, 0, '#7d848c'); g.line(-5, -13, 0, -17, STEEL_HI, 2).line(-5, -10, 0, -7, STEEL, 2).line(6, -13, 2, -16, STEEL_HI, 2); }
    if (blast > 0) { g.a(blast).oval(0, -11, 20 * (1 - blast) + 5, 14 * (1 - blast) + 4, soot ? '#ffb45a' : '#eef2f4').a(1); g.sparks(0, -11, t, soot ? '#ffb45a' : '#ffffff', blast, 12, 22); }
    if (gone) g.puff(0, -12, t, { n: 9, rise: 22, wide: 9, c: soot ? '#4b4744' : '#dde4e8', a: Math.max(steam, blast) * 0.9, s: 5 });
  }
});

E.rockfall = ({ of = 'rock', brace = false, gas = false, hot = false, dust = 0x8a8078, n = 26, color = null }) => {
  const base = color ?? (of === 'brick' ? 0x9c5238 : of === 'cut' ? 0x8f8b86 : 0x6d655d), N = of === 'cut' ? 11 : 20;
  const pile = Array.from({ length: N }, (_, i) => { const row = i < N * 0.5 ? 0 : i < N * 0.82 ? 1 : 2, m = row === 0 ? N * 0.5 : row === 1 ? N * 0.32 : N * 0.18, j = row === 0 ? i : row === 1 ? i - N * 0.5 : i - N * 0.82; return { x: ((j + 0.5) / m - 0.5) * (44 - row * 15) + (hash(i * 7) - 0.5) * 3, y: 1 - row * 7 + hash(i * 5) * 3, s: (of === 'brick' ? 6 : 8) + hash(i * 3) * 4, at: hash(i * 11) * 0.45, c: mix(base, i % 2 ? 0xffffff : 0x000000, 0.12 * hash(i)) }; });
  pile.sort((a, b) => a.y - b.y);
  return {
    w: 23, h: 24,
    flat: (g, p) => g.sheet(0, 2, 29, 9, seg(p, 0.35, 1), dim(dust, 0.15), dim(dust, 0.35), 4).bits(n, seg(p, 0.2, 0.9), [0, -20], 30, css(base), { s: 2, up: 5, c2: dim(base), seed: 3 }),
    up(g, p, t) {
      // Melted rock run out in front of the heap: a black skin with the light showing through its cracks.
      const run = hot ? seg(p, 0.45, 1) : 0;
      if (run > 0) { for (const [x, y, w] of [[-14, 3, 9], [-6, 4, 12], [5, 3, 13]]) g.r(x, y - 2, w * run, 4, '#241a17').r(x + 1, y - 3, (w - 2) * run, 1, '#3a2a24'); g.a(0.75 + 0.25 * Math.sin(t * 1.3)).r(-12, 3, 5 * run, 1, '#ff7a2c').r(-3, 2, 6 * run, 1, '#ffb45a').r(-1, 4, 4 * run, 1, '#ff7a2c').r(8, 2, 6 * run, 1, '#ff7a2c').r(11, 4, 3 * run, 1, '#ffb45a').a(1); }
      for (const q of pile) {
        const k = clamp01((p - q.at) / 0.4); if (k <= 0) continue;
        const y = lerp(-70, q.y, k * k);
        if (of === 'brick') g.box(q.x - q.s / 2, y - 4, q.s, 4, q.c);
        else if (of === 'cut') g.box(q.x - q.s / 2, y - q.s * 0.8, q.s, q.s * 0.8, q.c).r(q.x - q.s / 2 + 1, y - q.s * 0.8 + 1, q.s - 2, 1, '#d9d6d0');
        else g.rock(q.x, y, q.s, q.c);
        if (hot && k >= 1) { const e = 0.55 + 0.45 * Math.sin(t * 2 + q.x); g.a(e).r(q.x - q.s / 2, y - 2, q.s, 1, '#ff7a2c').r(q.x, y - q.s * 0.5, 1, q.s * 0.4, '#ffb45a').a(1); }
      }
      if (brace) { const k = seg(p, 0.55, 0.95); if (k > 0) g.r(-19, -22, 2, 23, WOOD).r(17, -22, 2, 23, WOOD).r(-21, -24, 42, 3, WOOD_HI).line(-18, -8, -8, -21, WOOD_LO, 2); }
      const cloud = p < 1 ? Math.sin(Math.PI * clamp01(p * 0.92)) : 0;
      g.puff(0, 0, t, { n: 12, rise: 16, wide: 26, c: lit(dust, 0.25), a: cloud * 0.7, s: 7, life: 1.8 });
      if (gas) g.puff(5, -8, t, { n: 9, rise: 14, wide: 5, c: '#c9d6c4', a: 0.5 * seg(p, 0.5, 1), s: 4, life: 2.2, lean: 10 });
    }
  };
};

E.smash = ({ what = 'lens', glow = null }) => {
  const wall = what === 'wall', solar = what === 'solar';
  return {
    w: wall ? 20 : 15, h: 22,
    flat: (g, p) => g.bits(wall ? 34 : 24, seg(p, 0.32, 0.8), [0, -12], wall ? 24 : 18, '#cfe6ec', { s: 2, up: 6, c2: wall ? '#f4fafc' : '#8fb7c2', seed: 6 }),
    up(g, p, t) {
      const hit = p > 0.32, k = seg(p, 0.32, 0.5);
      if (wall) { g.r(-21, -22, 42, 2, IRON).r(-21, -22, 2, 23, IRON).r(19, -22, 2, 23, IRON).r(-19, -20, 38, 20, '#9cc4d2').r(-16, -18, 2, 14, '#dff0f5').r(6, -17, 1, 12, '#dff0f5'); if (hit) { g.r(-6, -14, 14, 14, '#2d3a42').r(-9, -9, 4, 9, '#2d3a42').r(3, -17, 4, 4, '#2d3a42').line(-6, -14, -14, -20, '#eef8fb').line(8, -12, 17, -17, '#eef8fb').line(8, -6, 17, -2, '#eef8fb'); } }
      else if (what === 'gauges') for (let i = 0; i < 3; i++) { const x = -11 + i * 11; g.r(x, -8, 1, 9, IRON).dial(x, -13, 4, 0.3 + i * 0.15); if (p > 0.25 + i * 0.12) g.line(x - 3, -16, x + 3, -10, '#22252a').line(x + 2, -17, x - 1, -9, '#22252a').r(x, -14, 2, 3, '#22252a'); }
      else if (solar) { g.r(-2, -5, 2, 6, IRON).r(5, -5, 2, 6, IRON).box(-13, -18, 27, 12, '#24365c'); for (let i = 1; i < 5; i++) g.r(-13 + i * 5.4, -18, 1, 12, '#4d6390'); g.r(-13, -12, 27, 1, '#4d6390'); if (hit) g.line(-9, -18, 1, -12, '#e6f1f6').line(1, -12, 12, -8, '#e6f1f6').line(1, -12, 6, -18, '#e6f1f6').line(1, -12, -5, -7, '#e6f1f6').r(-1, -13, 4, 3, '#0f141d'); }
      else { g.r(-9, -2, 18, 3, IRON).r(-1, -5, 2, 4, IRON); if (!hit) g.oval(0, -13, 10, 9, STEEL_LO).oval(0, -13, 8, 7, '#bfe0ea').oval(-3, -16, 2, 2, '#ffffff'); else { for (let a = 0.4; a < 6; a += 0.12) if (a < 3.6 || a > 4.9) g.r(Math.cos(a) * 9, -13 + Math.sin(a) * 8, 2, 2, STEEL_LO); g.r(-8, -10, 4, 4, '#bfe0ea').r(5, -9, 3, 3, '#bfe0ea'); } }
      if (hit && k < 1) g.a(1 - k).oval(0, -12, 13 * k + 3, 10 * k + 3, '#ffffff').a(1);
      if (glow !== null) { const q = seg(p, 0.6, 1); g.r(11, 0, 9, 3, OUT).r(12, 0, 7, 2, mix(0x2c2c34, glow, q)); if (q > 0) g.a(0.25 * q).oval(15, 1, 9, 4, css(glow)).a(1); }
    }
  };
};

E.cable = ({ what = 'hook', load = 0x4d5b4a }) => ({
  w: 18, h: 30,
  flat(g, p) { if (what === 'hook') g.sheet(2, 1, 20, 7, seg(p, 0.6, 1), '#9fc04a', '#c4dc7a', 4); else g.bits(12, seg(p, 0.5, 0.8), [6, -10], 18, WOOD, { s: 2, seed: 4 }); },
  up(g, p, t) {
    const k = clamp01((p - 0.35) / 0.25), sway = p < 0.35 ? Math.sin(t * 5) * 2 : 0;
    if (what === 'pole') {
      const a = k * 1.25; g.r(-13, -28, 3, 29, WOOD_LO).r(-18, -26, 13, 2, WOOD).r(-17, -28, 2, 2, GLASS).r(-7, -28, 2, 2, GLASS);
      g.line(12, 0, 12 + Math.sin(a) * 26, -Math.cos(a) * 27, WOOD, 3).line(12 + Math.sin(a) * 21, -Math.cos(a) * 24 - 4, 12 + Math.sin(a) * 23, -Math.cos(a) * 22 + 4, WOOD, 2);
      if (k <= 0) g.line(-6, -26, 12, -25, '#1d1c20'); else g.line(-6, -26, -3, -2, '#1d1c20').line(-3, -2, 6, 0, '#1d1c20');
      if (p > 0.3) g.sparks(-3, -3, t, '#cfe2ff', p < 1 ? 1 : 0.55, 9, 9);
    } else {
      g.r(-16, -30, 2, 31, IRON).r(15, -30, 2, 31, IRON).r(-17, -31, 35, 3, STEEL_LO).r(-1, -28, 4, 3, IRON);
      if (k <= 0) g.line(1, -26, 1 + sway, -18, STEEL_HI).drum(1 + sway, -7, css(load), { band: '#c9a23a' });
      else { g.line(1, -26, 1 + Math.sin(t * 2) * (p < 1 ? 2 : 0.4), -20, STEEL_HI); if (k < 1) g.drum(1, lerp(-7, 1, k * k), css(load), { band: '#c9a23a' }); else g.drum(2, 2, css(load), { over: 1 }).r(-5, -2, 3, 1, OUT); }
    }
  }
});

E.lift = ({ magnet = false, colors = [0x4d5b4a, 0x4d5b4a, 0x4d5b4a] }) => ({
  w: 22, h: 32,
  flat: none,
  up(g, p, t) {
    g.r(-21, -31, 2, 32, IRON).r(20, -31, 2, 32, IRON).r(-22, -32, 45, 3, STEEL_LO);
    if (magnet) {
      const y = lerp(-18, -12, seg(p, 0, 0.3)) - 9 * seg(p, 0.55, 0.95);
      g.line(0, -29, 0, y - 5, STEEL_HI).box(-9, y - 5, 18, 5, '#a3382c').r(-9, y - 2, 18, 2, STEEL_HI);
      colors.forEach((c, i) => { const x = -14 + i * 9.4, up = i < colors.length - 1, k = up ? seg(p, 0.3, 0.55) : 0; g.drum(up ? lerp(x, -7 + i * 7, k) : x, up ? lerp(1, y + 12, k) : 1, css(c)); });
    } else { const a = Math.sin(t * 1.9) * (4 + 5 * seg(p, 0, 0.6)) * (p > 0.02 ? 1 : 0.2); g.line(0, -29, a, -17, STEEL_HI).drum(a, -6, css(colors[0])).drum(-15, 1, css(colors[1] ?? colors[0])).drum(14, 1, css(colors[2] ?? colors[0])); }
  }
});

/* ---------------- light, fire, power ---------------- */

E.flare = ({ what = 'vent', twin = false, feeds = 0, color = 0xff9a3c, soot = true }) => ({
  w: twin ? 21 : 17, h: 34,
  flat: (g, p) => { if (soot) g.sheet(twin ? 11 : 0, 1, 17, 6, seg(p, 0.3, 1), '#231f1d', '#37312d', 6); if (what === 'heap') g.sheet(0, 2, 17, 6, 1, '#d8c23c', '#f0dc6a', 2); },
  up(g, p, t) {
    const k = seg(p, 0.12, 0.4) * (1 - 0.72 * seg(p, 0.75, 1));
    const vent = (x, f) => { g.box(x - 6, -12, 12, 12, '#6b6f78').r(x - 4, -9, 8, 1, '#22242a').r(x - 4, -6, 8, 1, '#22242a').r(x - 4, -13, 8, 2, IRON); if (f > 0.02) g.flame(x, -13, 9, 21 * f, t, css(color)); g.puff(x, -16 - 14 * f, t, { n: 6, rise: 16, wide: 6, c: '#4b4744', a: 0.6 * f, s: 4 }); if (p > 0.5 && f > 0) g.a(0.7 * seg(p, 0.4, 0.9)).r(x - 6, -12, 12, 5, '#1c1918').a(1); };
    if (what === 'drum') { g.drum(-10, 0, '#4f6d86').drum(0, 1, '#a3462c', { lid: k < 0.05 }).drum(10, 0, '#4f6d86'); if (k > 0) g.flame(0, -9, 9, 20 * k, t, css(color)).puff(0, -26 * k, t, { n: 6, rise: 14, c: '#4b4744', a: 0.6 * k, s: 4 }); }
    else if (what === 'heap') { g.box(-9, -11, 18, 9, '#6b6f78').r(-7, -8, 14, 1, '#22242a').r(-7, -5, 14, 1, '#22242a'); for (let i = 0; i < 20; i++) g.r(-9 + hash(i) * 18, -13 + hash(i * 3) * 3, 2, 1, i % 2 ? '#e6cf4a' : '#c9b030'); g.flame(0, -12, 13, 5 + 22 * k, t, css(color)); g.puff(0, -20 - 12 * k, t, { n: 6, rise: 14, c: '#4b4744', a: 0.5 * k, s: 4 }); }
    else if (twin) { vent(-11, 0.22); vent(11, k); }
    else { vent(0, k); for (let i = 0; i < feeds; i++) { const y = -10 + i * 4; g.r(-22, y, 16, 2, ['#5d86b0', '#b08a3c', '#7fa05a'][i % 3]).r(-24, y - 1, 2, 4, IRON).r(-15, y - 2, 3, 2, '#a3382c'); } }
  }
});

E.blackout = ({ what = 'lamps', then = null, left = null, n = 4 }) => ({
  w: what === 'windows' ? 24 : what === 'lamps' ? 24 : 15, h: 28,
  flat(g, p) { if (what === 'lamps') for (let i = 0; i < n; i++) { const on = p < 0.18 + i * 0.13; if (on) g.a(0.28).oval(-22 + i * 15, 1, 9, 4, '#ffd88a').a(1); } },
  up(g, p, t) {
    const on = i => p < 0.15 + i * 0.13 && !(p > 0.05 && Math.sin(t * 31 + i * 5) > 0.8);
    if (what === 'lamps') { for (let i = 0; i < n; i++) { const x = -22 + i * 15; g.r(x, -21, 1, 22, IRON).r(x - 2, -25, 5, 5, OUT).r(x - 1, -24, 3, 3, on(i) ? '#ffe4a3' : '#26262c'); } if (then) then.forEach((c, i) => { const q = p > 0.75 && Math.sin(t * 5) > 0; g.r(-4 + i * 8, -14, 1, 15, IRON).r(-5 + i * 8, -17, 4, 4, OUT).r(-4 + i * 8, -16, 2, 2, q ? css(c) : dim(c, 0.7)); if (q) g.a(0.3).oval(-3 + i * 8, -15, 6, 6, css(c)).a(1); }); }
    else if (what === 'windows') { g.box(-24, -27, 48, 27, '#6d5a4b').r(-26, -30, 52, 3, '#3f3a3c').r(-4, -9, 8, 9, '#2c231d'); for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { if (j && i === 2) continue; const q = i + j * 5; g.r(-21 + i * 9, -24 + j * 11, 6, 7, OUT).r(-20 + i * 9, -23 + j * 11, 4, 5, p < 0.12 + 0.075 * q ? '#ffd88a' : '#1b1d26').r(-18 + i * 9, -23 + j * 11, 1, 5, OUT); } }
    else if (what === 'rack') { g.box(-13, -23, 26, 23, IRON); for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) { const q = j * 4 + i; g.r(-12 + i * 6, -21 + j * 7, 5, 5, '#52606b').r(-11 + i * 6, -20 + j * 7, 2, 1, p < 0.1 + 0.07 * q ? '#97d05a' : '#2a1614'); } g.r(-12, -1, 24, 1, STEEL_LO); }
    else { g.r(-10, -4, 2, 5, IRON).r(8, -4, 2, 5, IRON).box(-14, -20, 28, 16, '#3d434c'); for (let j = 0; j < 2; j++) for (let i = 0; i < 5; i++) { const q = j * 5 + i, keep = left !== null && (q === 2 || q === 6); g.r(-12 + i * 5, -18 + j * 5, 3, 3, keep ? css(left) : p < 0.12 + 0.07 * q ? '#ffd88a' : '#1a1b20'); } g.dial(-7, -8, 2, 0.8 - 0.8 * seg(p, 0.2, 0.7)).r(0, -9, 10, 1, STEEL).r(0, -7, 10, 1, STEEL); if (left !== null && p > 0.6) g.a(0.22).oval(0, -14, 13, 6, css(left)).a(1); }
  }
});

E.short = ({ lamp = 0xffb45a }) => ({
  w: 13, h: 28,
  flat: (g, p) => { if (p < 0.55) g.a(0.25).oval(0, 2, 13, 5, css(lamp)).a(1); },
  up(g, p, t) {
    const on = p < 0.55 && !(p > 0.2 && Math.sin(t * 37) > 0);
    g.box(-12, -27, 24, 27, '#6b6f78').r(-3, -26, 6, 4, OUT).r(-2, -25, 4, 2, on ? '#ffe4a3' : '#26262c').box(-5, -16, 10, 10, '#4c535c').r(-3, -14, 6, 1, '#c9a23a').r(-1, -6, 2, 6, IRON);
    g.a(0.8 * seg(p, 0.3, 0.8)).r(-8, -20, 16, 7, '#17151a').r(-6, -23, 11, 3, '#17151a').r(-5, -10, 8, 3, '#17151a').a(1);
    if (p > 0.18) g.sparks(0, -11, t, '#cfe2ff', p < 0.8 ? 1 : 0.45, 12, 14);
    g.puff(0, -18, t, { n: 5, rise: 12, wide: 4, c: '#5a5654', a: 0.5 * seg(p, 0.4, 0.8) });
  }
});

E.cells = ({ cut = false, n = 5, liquid = 0x42877f }) => ({
  w: 22, h: 26,
  flat: none,
  up(g, p, t) {
    const x0 = -20;
    g.box(x0 - 2, -5, 38, 2, WOOD).r(x0, -3, 2, 4, WOOD_LO).r(x0 + 31, -3, 2, 4, WOOD_LO);
    for (let i = 0; i < n; i++) { const x = x0 + i * 7, on = cut ? 1 : 1 - seg(p, 0.1 + i * 0.15, 0.25 + i * 0.15); g.box(x, -14, 5, 9, GLASS).r(x, -11, 5, 6, mix(0x4a5254, liquid, 0.4 + 0.6 * on)).r(x + 1, -16, 1, 9, '#b5753a').r(x + 3, -16, 1, 9, STEEL_HI); if (i < n - 1 && !(cut && i === 2 && p > 0.4)) g.r(x + 3, -17, 6, 1, '#a3382c'); }
    if (cut && p > 0.4) g.line(-3, -17, -5, -7, '#a3382c').line(2, -17, 3, -8, '#a3382c');
    g.r(19, -20, 1, 21, IRON).r(17, -25, 5, 6, OUT); const q = cut ? (p < 0.4 ? 1 : 0) : 1 - 0.85 * seg(p, 0.1, 0.95); g.r(18, -24, 3, 4, mix(0x26262c, 0xffe4a3, q)); if (q > 0.1) g.a(0.3 * q).oval(19, -22, 8, 7, '#ffd88a').a(1);
    if (cut && p > 0.4 && p < 0.6) g.sparks(0, -17, t, '#cfe2ff', 1, 8, 8);
  }
});

E.glow = ({ n = 1, steam = 0.3, melt = false, color = 0xff7a2c, core = false, mixed = false }) => ({
  w: Math.max(14, n * 8), h: 28,
  flat(g, p) { if (melt) g.sheet(0, 1, 29, 10, 1, '#e6ecef', '#cdd9df', 3).sheet(0, 1, 24, 8, seg(p, 0.1, 1), '#4b4a49', '#5d5b57', 5); const k = seg(p, 0, 0.7); g.a(0.28 * k).oval(0, 2, n * 9 + 9, 6, css(color)).a(1); },
  up(g, p, t) {
    const k = seg(p, 0, 0.8) * (0.85 + 0.15 * Math.sin(t * 2.2));
    if (core) { g.box(-14, -16, 28, 16, '#6b6f78').r(-15, -4, 30, 2, IRON).r(-9, -13, 18, 8, OUT).r(-8, -12, 16, 6, mix(0x1b2a24, color, k)).r(-6, -11, 12, 2, mix(0x1b2a24, lit(color, 0.6), k)); for (let i = 0; i < 4; i++) g.r(-7 + i * 4, -22, 2, 7, STEEL).r(-7 + i * 4, -23, 2, 1, STEEL_HI); g.a(0.25 * k).oval(0, -9, 17, 10, css(color)).a(1); }
    else for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 13, q = mixed ? [0, 1, 0.4][i % 3] : 1; g.r(x - 6, -15, 12, 16, OUT).r(x - 5, -13, 10, 13, '#5c6068').r(x - 5, -13, 2, 13, '#858a94').r(x - 4, -14, 8, 2, '#7a7f88').r(x - 5, -9, 10, 1, '#3f424a').r(x - 5, -4, 10, 1, '#3f424a'); g.a(k * q).r(x - 4, -8, 8, 3, css(color)).r(x - 2, -8, 4, 2, lit(color, 0.5)).a(1); }
    g.puff(0, -15, t, { n: 8, rise: 14, wide: n * 6, c: '#e2e8ec', a: steam * 0.9 * seg(p, 0.2, 0.9), s: 4, life: 3 });
  }
});

E.stove = () => ({
  w: 16, h: 24,
  flat: none,
  up(g, p, t) {
    const k = 1 - seg(p, 0.15, 0.85) * (p < 0.85 ? 0.85 : 1);
    g.box(-9, -9, 14, 9, '#4c535c').r(-8, -8, 12, 1, STEEL).r(-7, -4, 3, 2, '#c9a23a').r(-9, 0, 2, 1, IRON).r(3, 0, 2, 1, IRON);
    if (k > 0.03) g.flame(-2, -9, 9, 5 * k + 1, t, '#6fa8ff');
    g.box(-8, -20, 12, 7, STEEL).r(-10, -18, 2, 1, IRON).r(4, -18, 2, 1, IRON).r(-7, -21, 10, 1, STEEL_LO);
    g.puff(-2, -21, t, { n: 6, rise: 12, wide: 4, a: 0.55 * k });
    g.box(10, -8, 5, 8, '#a3462c').r(11, -10, 3, 2, STEEL).line(10, -7, 5, -3, IRON); for (let i = 0; i < 3; i++) g.r(17, -2 - i * 3, 4, 2, ['#5d86b0', '#b08a3c', '#7fa05a'][i]);
  }
});

E.gauge = ({ from = 0.3, to = 0.95, shatter = false, leak = false, jets = 0, counter = null, ladder = false, jump = false }) => ({
  w: 17, h: 28,
  flat: (g, p) => { if (shatter) g.bits(14, seg(p, 0.86, 1), [0, -17], 13, '#cfe6ec', { s: 1.6, seed: 5 }); },
  up(g, p, t) {
    let k = lerp(from, to, jump ? (p >= 1 ? [1, 0.55, 0.85, 0.25, 0.7][Math.floor(t * 1.1) % 5] : [0, 0.35, 0.3, 0.75, 0.6, 1][Math.floor(p * 5.999)]) : seg(p, 0.05, 0.86));
    // Its warning lamp, once the reading is wrong.
    const warn = (x, y, c, rate) => { const lit = p > 0.35 && Math.sin(t * rate) > 0; g.r(x - 2, y - 2, 5, 5, OUT).r(x - 1, y - 1, 3, 3, lit ? css(c) : '#3a1614'); if (lit) g.a(0.32).oval(x, y, 7, 6, css(c)).a(1); }; if (p > 0.1 && p < 0.95) k += 0.015 * Math.sin(t * 23);
    if (jets) { for (let i = 0; i < 2; i++) { const x = -10 + i * 20; g.tank(x, 0, 11, 20, i ? '#6f7f8f' : '#8a7a5c').dial(x, -13, 3, 0.6 - (leak ? 0.25 * seg(p, 0, 1) : 0)); g.jet(x + 5, -8, 11, -5 + i * 7, 0, t, '#eef2f4', 0.8 * seg(p, 0.05, 0.2), 9, 0.5); } return; }
    if (counter !== null) { g.box(-9, -13, 18, 13, '#7a7350').r(-6, -16, 12, 2, IRON).dial(-2, -7, 4, k).r(5, -10, 3, 3, Math.sin(t * lerp(4, 40, k)) > 0.2 ? css(counter) : '#3a2a14').line(8, -3, 14, 0, IRON).r(13, -3, 6, 2, STEEL); warn(0, -19, counter, 14); return; }
    if (ladder) g.r(-17, -24, 1, 25, WOOD).r(-12, -24, 1, 25, WOOD); if (ladder) for (let i = 0; i < 6; i++) g.r(-16, -3 - i * 4, 4, 1, WOOD_HI);
    g.tank(0, 0, 18, 24, '#7f8a86'); g.dial(0, -16, 6, k);
    if (shatter && p > 0.86) g.line(-4, -20, 3, -12, '#22252a').line(4, -19, -2, -13, '#22252a').r(-1, -17, 3, 3, '#22252a');
    if (leak) g.jet(8, -7, 12, -6, 0, t, '#eef2f4', 0.8 * seg(p, 0.03, 0.15), 10, 0.5);
    warn(0, -29, 0xd8352a, 7);
  }
});

E.scale = ({ from = 0, to = 0.45, color = 0x4d5b4a, ingots = false }) => ({
  w: 15, h: 28,
  flat: none,
  up(g, p, t) {
    const free = p >= 0.3, k = free ? lerp(from, to, clamp01(1 - Math.exp(-(p - 0.3) * 9) * Math.cos((p - 0.3) * 30))) : from;
    g.box(-14, -3, 22, 3, STEEL_LO).r(-13, -4, 20, 1, STEEL_HI).r(8, -20, 2, 20, IRON).dial(9, -22, 5, k);
    // The locking lever goes over, then the needle swings.
    const a = lerp(2.2, -0.5, seg(p, 0.08, 0.3)); g.line(9, -13, 9 + Math.cos(a) * 6, -13 - Math.sin(a) * 6, STEEL_HI).r(8 + Math.cos(a) * 6, -14 - Math.sin(a) * 6, 2, 2, '#a8342a');
    const y = -4; if (ingots) for (let i = 0; i < 6; i++) g.box(-12 + (i % 3) * 6, y - 3 - Math.floor(i / 3) * 4, 5, 3, '#8a8f98'); else g.drum(-4, y, css(color), { label: 1 });
    void t;
  }
});

E.screen = ({ show = 'dots', color = 0xffc46a, colors = [0xd8352a, 0xe6a443, 0x4aa36a, 0x5a78d8] }) => ({
  w: 17, h: 28,
  flat: none,
  up(g, p, t) {
    g.r(-1, -6, 3, 6, IRON).r(-6, -1, 13, 2, IRON).box(-17, -27, 34, 21, IRON).r(-15, -25, 30, 17, '#0e1418');
    if (show === 'bands') { const N = colors.length; colors.forEach((c, i) => { const q = 0.5 + 0.5 * Math.sin(t * 1.6 - i * 1.1); g.a(0.25 + 0.75 * seg(p, i * 0.15, i * 0.15 + 0.3) * q).r(-15 + (i + 0.5) * 30 / N - 2, -25, 4, 17, css(c)).a(1); }); return; }
    const n = Math.round(90 * seg(p, 0.05, 0.98)); for (let i = 0; i < n; i++) { const a = hash(i * 7) * 6.3, d = Math.abs(hash(i * 13) + hash(i * 29) - 1); g.r(Math.cos(a) * d * 13, -17 + Math.sin(a) * d * 8, 1, 1, i % 4 ? css(color) : '#fff0c4'); }
  }
});

E.knock = () => ({
  w: 24, h: 18,
  // Each knock shakes a little more off the heap.
  flat: (g, p) => g.bits(16, 1, [12, 0], 14, '#5b534c', { s: 2, seed: 9, dir: 0.9 }).bits(22, seg(p, 0.05, 0.9), [6, -8], 19, '#8d8275', { s: 1.6, up: 3, seed: 14 }),
  up(g, p, t) {
    const beat = p > 0.05 && p < 0.92 ? Math.max(0, Math.sin(t * 7)) ** 6 * (1 - p * 0.7) : 0, y = -Math.round(beat * 2);
    g.r(-22, -14 + y, 34, 5, OUT).r(-22, -13 + y, 34, 3, '#7d848c').r(-22, -13 + y, 34, 1, STEEL_HI).r(-16, -9, 2, 9, IRON).r(-23, -16 + y, 3, 9, STEEL_LO);
    for (const [x, s, h] of [[12, 12, 0], [20, 13, 1], [15, 11, -8], [24, 9, -6], [9, 7, 1], [20, 8, -14]]) g.rock(x, h + 1, s, mix(0x6d655d, 0xffffff, hash(x) * 0.15));
    for (const q of [0, 1, 2]) if (beat > 0.2) g.a(beat * (1 - q * 0.3)).r(-6 - q * 5, -18 - q * 2, 3, 1, '#f5e6c2').a(1);
    g.puff(8, -12, t, { n: 5, rise: 5, wide: 7, c: '#b8aa98', a: beat * 0.8, s: 3, life: 1 });
  }
});

/* ---------------- metal, stores, papers ---------------- */

E.corrode = ({ what = 'plate', n = 1, runoff = 0x8a5a24 }) => ({
  w: what === 'pipe' ? 20 : 16, h: 22,
  flat: (g, p) => g.sheet(what === 'pipe' ? 2 : -8, 3, 18, 6, seg(p, 0.25, 1), css(runoff), lit(runoff, 0.25), 4),
  up(g, p, t) {
    const k = seg(p, 0.05, 0.95);
    if (what === 'pipe') { g.pipe(-20, 20, 0, '#7d848c'); for (let i = 0; i < 40 * k; i++) { const u = (hash(i * 3) - 0.5); g.r(2 + u * 26 * k, -12 + hash(i * 7) * 3, 2, 1, i % 3 ? RUST : '#b5642e'); } g.r(2 - 5 * k, -12, 10 * k, 3, '#15110f'); g.jet(3, -9, 0, 1, 10, t, css(runoff), k > 0.25 ? 1 : 0, 7, 0.6); }
    else for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 17; g.r(x - 7, -1, 14, 2, IRON).box(x - 6, -19, 12, 18, STEEL); if (i === 0) { for (let j = 0; j < 70 * k; j++) g.r(x - 6 + hash(j * 3) * 11, -19 + hash(j * 7) * 17, 2, 1, j % 3 ? RUST : '#5b2f18'); for (const [a, b, s] of [[-3, -14, 4], [1, -8, 5], [-4, -5, 3]]) g.r(x + a, b, s * seg(p, 0.45, 0.95), s * seg(p, 0.45, 0.95), '#15110f'); } else for (let j = 0; j < 8 * k; j++) g.r(x - 5 + hash(j * 3) * 9, -17 + hash(j * 7) * 14, 1, 1, RUST); }
  }
});

E.raid = ({ what = 'sacks', takers = 2, color = 0x4d5b4a }) => ({
  w: 21, h: 16,
  flat(g, p) { for (let i = 0; i < 16 * seg(p, 0.15, 1); i++) g.r(14 + i * 4, 1 + (i % 2) * 3, 2, 1, '#3a342c'); },
  up(g, p, t, run) {
    const item = (x, y, over) => (what === 'sacks' ? g.sack(x, y, '#c4ab7e', over) : g.drum(x, y, css(color), over ? { over: 1 } : { band: '#c9a23a' }));
    const went = i => p > 0.12 + i * 0.22;
    g.r(-19, 0, 34, 2, WOOD_LO); [[-13, -1], [-3, -1], [7, -1]].forEach(([x, y], i) => { if (i === 0 || !went(i - 1)) item(x, y, false); }); if (p > 0.6) item(1, 4, true);
    if (run !== null) for (let i = 0; i < takers; i++) { const a = 0.12 + i * 0.22, q = p < a ? 0 : (run - (0.5 + a * 4)) * 13, x = p < a ? 14 + i * 9 : 14 + i * 5 + q; g.person(x, 5 + i * 3, 'cloak', p < a ? 'left' : 'right', p < a ? 0 : 1 + (Math.floor(t * 6 + i) % 2)); if (p >= a) (what === 'sacks' ? g.sack(x + 4, 1 + i * 3, '#c4ab7e') : g.drum(x + 5, 1 + i * 3, css(color))); }
  }
});

E.stack = ({ what = 'sacks', color = 0xd2b12e }) => {
  const N = 6, put = Array.from({ length: N }, (_, i) => ({ x: i < 3 ? -10 + i * 10 : i < 5 ? -5 + (i - 3) * 10 : 0, y: i < 3 ? 0 : i < 5 ? -8 : -16, X: (i - 2.4) * 10 + hash(i) * 4, Y: 3 + hash(i * 3) * 6 - (i % 2) * 4, at: (N - i) * 0.05 }));
  return {
    w: 26, h: 24,
    flat: (g, p) => { if (what === 'ingots') return; g.sheet(2, 4, 27, 8, seg(p, 0.4, 1), css(color), lit(color, 0.35), 7); },
    up(g, p) {
      g.r(-17, 0, 34, 2, WOOD_LO);
      for (const [i, q] of put.entries()) {
        const k = clamp01((p - 0.12 - q.at) / 0.4), x = lerp(q.x, q.X, k), y = lerp(q.y, q.Y, k * k) - 10 * k * (1 - k), down = k > 0.6;
        if (what === 'sacks') g.sack(x, y, '#c4ab7e', down); else if (what === 'ingots') g.box(x - 5, y - 4, 10, 4, i % 2 ? '#8a8f98' : '#767b85').r(x - 4, y - 3, 7, 1, '#b7bbc3'); else g.box(x - 5, y - 8, 9, 8, WOOD).r(x - 5, y - 5, 9, 1, WOOD_LO).r(x - 1, y - 8, 1, 8, WOOD_LO);
      }
    }
  };
};

E.scrape = ({ what = 'drums', burn = false, n = 4, color = 0x4d5b4a }) => ({
  w: what === 'tank' ? 12 : 23, h: 22,
  flat: (g, p) => g.bits(what === 'tank' ? 14 : 24, seg(p, 0.15, 1), [0, -6], what === 'tank' ? 14 : 24, burn ? '#2a2422' : PAPER, { s: 1.8, up: 4, seed: 11, c2: burn ? '#4b413b' : '#c9c2ac' }),
  up(g, p, t) {
    const one = (x, k, mark) => { mark(1 - k); if (burn && k > 0 && k < 1) g.flame(x, -5, 5, 6, t); };
    if (what === 'tank') { const k = seg(p, 0.1, 0.9); g.tank(0, 0, 18, 23, '#7f8a86'); one(0, k, q => { g.r(-6, -18, 12, 8, '#8f9692'); g.r(-6, -18, 12 * q, 8, PAPER); if (q > 0.2) g.r(-5, -16, 9 * q, 1, '#57534a').r(-5, -14, 7 * q, 1, '#57534a'); for (let i = 0; i < 7 * (1 - q); i++) g.line(5 - i * 1.6, -18, 3 - i * 1.6, -11, '#c5cac7'); }); }
    else for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 12, k = seg(p, i * 0.2, i * 0.2 + 0.25); if (what === 'crates') { g.box(x - 5, -11, 10, 11, WOOD).r(x - 5, -8, 10, 1, WOOD_LO).r(x - 5, -3, 10, 1, WOOD_LO); one(x, k, q => { g.r(x - 3, -7, 6, 3, WOOD_HI).r(x - 3, -7, 6 * q, 3, PAPER); }); } else { g.drum(x, 0, css(color)); one(x, k, q => { g.r(x - 3, -8, 6, 4, burn && k > 0.5 ? '#1c1918' : lit(color, 0.35)).r(x - 3, -8, 6 * q, 4, PAPER); }); } }
  }
});

E.dust = ({ from = 'cask', color = 0x9a978f }) => ({
  w: 17, h: 26,
  flat: (g, p) => g.sheet(from === 'door' ? 0 : 5, 4, 23, 8, seg(p, 0.1, 1), css(color), lit(color, 0.3), 9),
  up(g, p, t) {
    const k = seg(p, 0.1, 1), air = p < 1 ? 0.55 * Math.sin(Math.PI * clamp01(p)) : 0;
    if (from === 'door') g.box(-14, -27, 28, 27, '#77716b').r(-8, -24, 16, 24, OUT).r(-7, -23, 14, 22, WOOD).r(-7, -16, 14, 1, WOOD_LO).r(-1, -23, 1, 22, WOOD_LO).r(4, -12, 2, 2, STEEL_HI).r(-7, -1, 14, 1, css(color));
    else if (from === 'cask') { const q = seg(p, 0, 0.25); if (q < 0.5) g.drum(-6, 0, '#5c6068'); else g.drum(-7, 1, '#5c6068', { over: 1 }).r(-2, 0, 5, 2, css(color)); }
    else g.box(-6, -26, 12, 10, STEEL).r(-2, -16, 4, 3, STEEL_LO).jet(0, -13, 0, 13, 0, t, css(color), 1 - k * 0.5, 9, 0.6);
    g.puff(0, 0, t, { n: 9, rise: 9, wide: 18, c: lit(color, 0.35), a: air, s: 5, life: 2 });
  }
});

E.bin = ({ grain = 0xd9b45e, grit = 0x2b2724 }) => ({
  w: 17, h: 24,
  flat: (g, p) => g.sheet(0, 5, 20, 6, seg(p, 0.05, 0.4), css(grain), dim(grain, 0.12), 3).bits(30, seg(p, 0.45, 0.95), [6, -18], 18, css(grit), { s: 1.6, up: 3, seed: 5 }),
  up(g, p, t) {
    const door = seg(p, 0.02, 0.25);
    g.box(-14, -20, 28, 20, WOOD).r(-15, -22, 30, 2, WOOD_HI).r(-12, -18, 24, 15, '#1c1712').r(-12, -13, 24, 10, css(grain)).r(-12, -14, 24, 1, lit(grain, 0.5));
    for (let i = 0; i < 46 * seg(p, 0.45, 0.95); i++) g.r(-11 + hash(i * 3) * 22, -13 + hash(i * 7) * 9, 1, 1, css(grit));
    if (door < 1) g.a(1).r(-12 + 24 * door, -18, 24 * (1 - door), 15, WOOD_HI); else g.r(15, -2, 9, 2, WOOD_HI).r(-25, 1, 10, 2, WOOD_HI);
    if (p > 0.4 && p < 0.9) g.jet(4, -24, -3, 3, 9, t, css(grit), 1, 12, 0.5);
  }
});

E.pages = () => ({
  w: 16, h: 22,
  flat(g, p, t) { const k = seg(p, 0.1, 1); for (let i = 0; i < 26; i++) { const q = clamp01((k - hash(i * 7) * 0.4) / 0.6); if (q <= 0) continue; const a = hash(i * 31) * 6.3, d = 8 + 20 * hash(i * 57), x = Math.cos(a) * d * q, y = lerp(-14, 3 + Math.sin(a) * d * 0.35, q * q) + (q < 1 ? Math.sin(t * 6 + i) * 2 : 0); g.r(x - 2, y, 5, 3, i % 4 ? PAPER : '#c9c2ac').r(x - 1, y + 1, 3, 1, '#8d887a'); } },
  up(g, p) { g.box(-10, -21, 20, 21, '#5a6350'); for (let i = 0; i < 3; i++) { const o = seg(p, 0.05 + i * 0.18, 0.2 + i * 0.18) * 4; g.r(-9, -20 + i * 7 + o * 0.5, 18, 6, OUT).r(-8, -19 + i * 7 + o * 0.5, 16, 4 + o * 0.4, '#77826a').r(-2, -17 + i * 7 + o * 0.5, 4, 1, STEEL_HI); if (o > 2) g.r(-7, -20 + i * 7, 14, 1, '#15151a'); } }
});

E.wilt = ({ green = 0x5e7d3a, dead = 0x7a5f34, water = 0x8d7a2f }) => ({
  w: 22, h: 24,
  flat: (g, p) => g.sheet(0, 2, 27, 8, 1, mix(0x4f7480, water, seg(p, 0, 0.7)), mix(0x7da3ae, lit(water, 0.3), seg(p, 0, 0.7)), 6),
  up(g, p, t) { for (let i = 0; i < 30; i++) { const x = -21 + i * 1.45, y = -3 + hash(i * 5) * 9, k = seg(p, 0.1 + hash(i * 3) * 0.35, 0.55 + hash(i * 3) * 0.4), H = 15 + hash(i * 7) * 7, a = k * (hash(i) > 0.5 ? 1 : -1) * (0.9 + 0.5 * hash(i * 9)) + (1 - k) * 0.08 * Math.sin(t * 1.4 + i), c = mix(green, dead, k); g.line(x, y, x + Math.sin(a) * H, y - Math.cos(a) * H, i % 3 ? c : dim(c, 0.2)); if (i % 4 === 0) g.r(x + Math.sin(a) * H - 1, y - Math.cos(a) * H - 2, 2, 4, mix(0x6b4a2c, 0x3b2a1e, k)); } }
});

E.camp = () => ({
  w: 24, h: 20,
  flat: (g, p) => g.sheet(8, 4, 9, 4, seg(p, 0.35, 0.9), '#2a2624', '#46403b', 3).bits(8, seg(p, 0.1, 0.6), [-6, -4], 22, '#9aa0a6', { s: 2, seed: 3, c2: '#b08a3c' }),
  up(g, p, t) {
    const k = seg(p, 0.15, 0.85), H = lerp(18, 9, k);
    for (let i = 0; i <= 22; i++) { const u = Math.abs(i - 11) / 11, h = H * (1 - u) + (k > 0.5 ? 2 * hash(i) : 0); g.r(-22 + i, -h, 1, h, i < 11 ? '#8f8a62' : '#716d4c'); } g.r(-12, -H, 3, H, '#1c1a16'); g.line(-22, 0, -26, 2, STEEL);
    g.r(3, 1, 12, 2, IRON); if (k < 0.7) g.flame(9, 2, 8, 9 * (1 - k), t); g.puff(9, -2, t, { n: 5, rise: 14, wide: 3, a: 0.5 * (1 - 0.6 * k), c: '#8d8986' });
    if (k > 0.4) g.r(17, 0, 7, 2, STEEL_LO).r(18, -1, 1, 1, STEEL_HI); else g.box(17, -6, 6, 6, STEEL_LO).r(18, -8, 4, 1, STEEL);
  }
});

export const PIXEL_KINDS = Object.keys(E);

/** A scene's event, ready to draw: `{ w, h, flat, up }`. */
export function pixelEvent(def) { const { kind, ...opts } = def; return E[kind](opts); }
