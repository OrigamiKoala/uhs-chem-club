/**
 * view2d.js — An assault at 3D Off: the same rules, the same moves, drawn in pixels. The boss stands at the back of its ground and the player is
 * seen from behind on the line in front of it. The body is the built one taken apart into pictures (`tools/foe-forge/sprites.mjs`) and hung back
 * together, so every wind-up here is the wind-up of 3D On.
 */
import { Pose, handOf } from './pose.js';
import { Motion } from './motion.js';
import { sweepAt } from './sim.js';
import { personFrame, PLAYER_LOOK } from '../../pixel/sprites.js';

const files = new Map(); const rnd = (a, b) => a + (b - a) * Math.random(); const clamp = (v, a, b) => Math.max(a, Math.min(b, v)); const smooth = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = src; });
export function loadSprite(id) { if (!files.has(id)) { const got = Promise.all([fetch(`/foes/${id}/sprite.json`).then(r => { if (!r.ok) throw new Error(r.url); return r.json(); }), img(`/foes/${id}/sprite.png`)]).then(([meta, sheet]) => ({ meta, sheet })); got.catch(() => files.delete(id)); files.set(id, got); } return files.get(id); }

const RED = '#d23a22', AMBER = '#f0a637', PALE = '#f3e3c2', INK = '#0c0908';
const MARK = { zone: RED, wall: RED, beam: RED, wave: PALE, sweep: PALE, bolt: AMBER, charge: AMBER, seeker: AMBER };
const FLAME = ['#fff1cf', '#ffc45a', '#f07a24', '#8f2f14'], ROCK = ['#c0b29a', '#8d8069', '#5d5243', '#332c24'], WET = ['#e6eeee', '#a9bcbf', '#6f868b', '#3f5054'], ACID = ['#e8f0b0', '#a9c860', '#6d8f35', '#33451c'], STEEL = ['#e2dccf', '#a39a8c', '#69625a', '#322e2b'], TAR = ['#6a6258', '#3a342e', '#1e1a17', '#0c0908'], SPARK = ['#ffffff', '#ffeab8', '#ffc45a', '#a86a24'];
const LOOKS = { slag: FLAME, flame: FLAME, fire: FLAME, ember: FLAME, boulder: ROCK, drop: ROCK, dust: ROCK, slam: ROCK, erupt: ROCK, salt: STEEL, scrap: STEEL, rivet: STEEL, limb: ROCK, steam: WET, water: WET, mine: WET, acid: ACID, pool: ACID, tar: TAR, spark: SPARK, arc: SPARK, body: ROCK };
/** The place behind each boss: sky from the top down, the far shapes, the ground near and far, and what kind of shapes they are. */
const PLACES = {
  hopper: [['#46648c', '#8fa9c2', '#dcdfda'], '#8b8476', ['#c2bbb0', '#8c857b'], 'works'], eater: [['#0b1220', '#1d2b40', '#4a5f74'], '#1a2433', ['#5e6e7c', '#34414f'], 'peaks'], warden: [['#2b2a30', '#6d5a52', '#b58a62'], '#2c2622', ['#4d443c', '#2f2925'], 'peaks'], compressor: [['#4a5560', '#8b9294', '#c9c0ac'], '#51504a', ['#75695a', '#4d463d'], 'works'], crucible: [['#160d0c', '#4a1d12', '#b04d1c'], '#1f1310', ['#43342c', '#251a16'], 'peaks'], undertow: [['#4b5966', '#93a2a8', '#d5d5cb'], '#5d6b72', ['#8d9a9c', '#5c6a6e'], 'peaks'], golem: [['#120d0b', '#33211a', '#6b3a1e'], '#1c1512', ['#4a4038', '#28211d'], 'works'], tipper: [['#5c7486', '#a9b5b4', '#e6d6b6'], '#8a7d68', ['#c4b69a', '#8d8068'], 'peaks'], leach: [['#2b3632', '#5f7066', '#a5a886'], '#2e3a31', ['#55594a', '#353b30'], 'works'], clamp: [['#33404a', '#728086', '#b7b09a'], '#3f4649', ['#6b655a', '#45413a'], 'works'], flare: [['#0d0f16', '#2d2730', '#7a4a2a'], '#17161a', ['#4a443e', '#2a2623'], 'works'], coil: [['#3b3038', '#8a5f4c', '#d6a06a'], '#5c3d30', ['#8d6246', '#5a3d2d'], 'peaks'], core: [['#0a0c12', '#1f2632', '#50524f'], '#1b1d22', ['#55524c', '#302f2d'], 'peaks'],
  bog: [['#141a1a', '#36423e', '#7d8674'], '#1a211d', ['#3a3426', '#1f1d16'], 'trees']
};
const mix = (a, b, u) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * u)).join(',')})`; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

export class View2D {
  /** @param {{ id: string, sprite, boss, half: number, shed?: string[], place?: string, flies?: boolean }} o */
  constructor(o) {
    this.o = o; this.boss = o.boss; this.half = o.half; this.sheet = o.sprite.sheet; const { meta } = o.sprite; this.ppm = meta.ppm; this.pose = new Pose(meta.parts.map(p => ({ ...p, reach: Math.max(p.at[2], p.at[3]) / meta.ppm / 2 }))); this.tall = meta.height; this.pics = new Map(meta.parts.map(p => [p.name, p])); this.hidden = new Set(); const lose = n => { this.hidden.add(n); for (const p of meta.parts) if (p.parent === n) lose(p.name); }; (o.shed || []).forEach(lose);
    for (const p of this.pose.parts) { const w = p.at[2], h = p.at[3]; p.long = w > 1.5 * h ? 1 : h > 1.5 * w ? 2 : 0; p.thin = Math.max(0.05, Math.min(w, h) / this.ppm * 0.42); }
    const mid = l => l.map(n => this.pose.by.get(n)).filter(p => p && !this.hidden.has(p.name)).map(p => ({ part: p.name, at: p.pivot.map((v, i) => v + p.mid[i]) }))[0]; this.marks = meta.marks || { weak1: mid(['lamp', 'core', 'body']), weak2: mid(['face', 'head', 'headL', 'coil', 'web', 'arc3', 'body']), muzzle: mid(['face', 'head', 'headR', 'coil', 'lamp', 'body']) };
    this.motion = new Motion({ flies: Boolean(o.flies), dist: 8.2, reach: 3 }); this.white = document.createElement('canvas'); this.white.width = this.sheet.width; this.white.height = this.sheet.height; const g = this.white.getContext('2d'); g.drawImage(this.sheet, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#ffe9bf'; g.fillRect(0, 0, 9999, 9999);
    this.sight = { x: 0, y: 0 }; this.held = new Map(); this.bits = []; this.lines = []; this.t = 0; this.in = 0; this.out = null; this.trauma = 0; this.kick = 0; this.walk = 0; this.ghosts = []; this.back = null; this.W = 320; this.H = 200; this.flashT = 0;
  }
  attach(canvas) { this.canvas = canvas; this.g = canvas.getContext('2d'); this.size(); }
  size() { const c = this.canvas, w = c.clientWidth || innerWidth, h = c.clientHeight || innerHeight, s = Math.max(1, Math.min(h / 200, w / 170)), W = Math.round(w / s), H = Math.round(h / s); if (W === this.W && H === this.H && this.back) return; this.W = c.width = W; this.H = c.height = H; this.g.imageSmoothingEnabled = false; this.PP = Math.min(17, W / (this.half * 2 + 1.6)); this.hz = Math.round(H * (H > W ? 0.46 : 0.44)); this.ln = Math.round(H * (H > W ? 0.74 : 0.86)); this.k = 0.176; this.big = clamp((H > W ? W / 170 : 1) * Math.min(1.12, 3.35 / this.tall), 0.75, 1.5); this.paint(); }
  enter() { this.in = 0; this.out = null; }
  leave(sec = 0.7) { this.out = { t: 0, sec: Math.min(sec, 0.6) }; }
  get left() { return Boolean(this.out && this.out.t >= this.out.sec); }
  clear() { this.held.clear(); }
  again() { this.trauma = 0; }
  release() { this.held.clear(); }

  /* ------------------------------------------------------------ where things are */

  k1(z) { return 1 / (1 + Math.max(-2, z) * this.k); }
  /** A place `x` along the line, `y` up and `z` metres off toward the boss, in pixels. */
  px(x, y = 0, z = 0) { const k = this.k1(z), eye = this.W / 2 - (this.camX || 0) * this.PP * 0.30 * k; return [eye + x * this.PP * k, this.hz + (this.ln - this.hz) * k - y * this.PP * k, k]; }
  foot() { const M = this.motion.v, z = 8.2 - M.z, [x, y] = this.px(M.x * 1.2, 0, Math.max(3, z)); return [x, y, this.big * (1 + M.z * 0.06)]; }
  /**
   * Lay the pose flat. A part that points at the eye would shrink to nothing, so none is drawn shorter than half; what hangs on it is then hung on
   * the drawn part and not on the true one, or a raised arm would come apart at the elbow.
   */
  lay() {
    const full = (x, y) => { const l = Math.hypot(x, y), k = l < 0.5 ? 0.5 / Math.max(0.05, l) : 1; return [x * k, y * k]; }; this.laid ||= new Map();
    for (const p of this.pose.order) { const e = p.world.elements, q = p.pivot, own = m => [m[0] * q[0] + m[4] * q[1] + m[8] * q[2] + m[12], m[1] * q[0] + m[5] * q[1] + m[9] * q[2] + m[13]], here = own(e), up = p.parent && !p.loose && this.laid.get(p.parent), f = { x: full(e[0], e[1]), y: full(e[4], e[5]), pivot: q, at: here }; if (up) { const true0 = own(this.pose.by.get(p.parent).world.elements), drawn = this.on(up, q); f.at = [drawn[0] + here[0] - true0[0], drawn[1] + here[1] - true0[1]]; } this.laid.set(p.name, f); }
  }
  on(f, q) { const a = q[0] - f.pivot[0], b = q[1] - f.pivot[1]; return [f.at[0] + f.x[0] * a + f.y[0] * b, f.at[1] + f.x[1] * a + f.y[1] * b]; }
  /** A mark on the body, in pixels. */
  spotOn(m) { const f = m && this.laid?.get(m.part), [fx, fy, s] = this.foot(); if (!f) return [fx, fy - 30]; const [x, y] = this.on(f, m.at); return [fx + x * this.ppm * s, fy - y * this.ppm * s]; }
  at(n) { return this.spotOn(this.marks[n] || this.marks.weak1); }
  limb(n) { const p = n === 'armL' || n === 'armR' ? handOf(this.pose.by, n.slice(-1)) : null; return p ? this.spotOn({ part: p.name, at: p.pivot.map((v, i) => v + p.mid[i]) }) : this.at('muzzle'); }
  from(h) { return h.limb === 'both' ? this.limb(h.id % 2 ? 'armL' : 'armR') : this.limb(h.limb); }

  aim(s, inp) {
    const weak = Object.keys(s.open), seekers = s.haz.filter(h => h.kind === 'seeker' && !h.gone && h.t > h.at * 0.1), W = this.W, H = this.H, to = p => [p[0] / W * 2 - 1, 1 - p[1] / H * 2];
    if (inp.auto) { const near = seekers.sort((a, b) => (a.at - a.t) - (b.at - b.t))[0], v = near && near.at - near.t < 2 ? this.held.get(near.id)?.at : null, q = to(v || this.at(weak[0] || 'weak1')), k = 1 - Math.exp(-14 * (inp.dt || 0.016)); this.sight.x += (q[0] - this.sight.x) * k; this.sight.y += (q[1] - this.sight.y) * k; } else { this.sight.x = inp.sx; this.sight.y = inp.sy; }
    const X = (this.sight.x * 0.5 + 0.5) * W, Y = (0.5 - this.sight.y * 0.5) * H, near = (p, r) => p && Math.hypot(p[0] - X, p[1] - Y) < r; this.goal = [X, Y]; for (const h of seekers) if (near(this.held.get(h.id)?.at, 13)) return { seeker: h.id }; for (const w of weak) if (near(this.at(w), 13)) return { weak: w }; const [fx, fy, k] = this.foot(); return Math.abs(X - fx) < 34 * k && Y < fy + 4 && Y > fy - this.tall * this.ppm * k ? { body: true } : {};
  }
  weakSpots(s) { return s.state === 'over' ? [] : Object.keys(s.open).map(w => { const p = this.at(w); return { x: p[0] / this.W, y: p[1] / this.H, id: w }; }); }
  spotOf(h) { const p = this.held.get(h.id)?.at; return p ? { x: p[0] / this.W, y: p[1] / this.H } : null; }

  /* ------------------------------------------------------------ what happens */

  shake(n) { this.trauma = Math.min(1, this.trauma + n); }
  puff(x, y, n, cols, { v = 60, g = 120, life = 0.6, size = 2, up = 0.6 } = {}) { for (let i = 0; i < n && this.bits.length < 520; i++) { const a = rnd(0, 6.283), s = v * rnd(0.2, 1); this.bits.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7 - v * up * Math.random(), g, t: 0, life: life * rnd(0.5, 1.3), c: cols, s: Math.random() < 0.35 ? size + 1 : size }); } }
  boom(p, k = 1) { this.puff(p[0], p[1], Math.round(26 * k), FLAME, { v: 95 * k, life: 0.55, size: 2 }); this.puff(p[0], p[1], Math.round(14 * k), TAR, { v: 40 * k, g: -30, life: 1.1, size: 3 }); this.puff(p[0], p[1], Math.round(8 * k), STEEL, { v: 110 * k, g: 260, life: 0.8 }); this.flashT = Math.max(this.flashT, 0.05 * k); }
  slam(x, z, k, cols) { const [X, Y] = this.px(x, 0, z); this.puff(X, Y, Math.round(20 * k), cols, { v: 80 * k, life: 0.6, up: 1, g: 200 }); this.puff(X, Y, Math.round(14 * k), ROCK, { v: 55 * k, life: 0.9, g: 30, size: 3 }); }
  event(e, s) {
    const M = this.motion, h = e.h, orb = this.hand(s);
    switch (e.type) {
      case 'tell': { const lead = { bolt: 0.42, wave: 0.45, seeker: 0.12 }[h.kind] ?? 1; this.held.set(h.id, { h, lead }); M.strike(h.kind, h.limb, Math.max(0.16, h.at * lead), h.kind === 'beam' ? h.stay : h.kind === 'sweep' ? h.span * 0.7 : 0.05, h.kind === 'zone' && h.look === 'slam' ? h.x : null); break; }
      case 'shot': { const g = this.goal || [this.W / 2, 60], to = [g[0] + rnd(-1.5, 1.5), g[1] + rnd(-1.5, 1.5)]; this.lines.push({ a: orb, b: to, t: 0 }); this.kick = 1; this.puff(orb[0], orb[1], 2, SPARK, { v: 20, life: 0.12, g: 0, size: 1 }); if (e.on) { this.puff(to[0], to[1], e.on === 'weak' ? 6 : 2, e.on === 'weak' ? SPARK : FLAME, { v: e.on === 'weak' ? 80 : 50, life: 0.3, size: 1 }); if (e.on === 'weak') M.hit(0.1); else if (e.on === 'body') M.flash = Math.max(M.flash, 0.1); } break; }
      case 'land_blow': this.land(h); break;
      case 'hurt': this.shake(0.8); this.puff(orb[0], orb[1] + 6, 18, FLAME, { v: 80 }); break;
      case 'parry': { this.shake(0.4); this.puff(orb[0], orb[1] - 4, 34, SPARK, { v: 130, life: 0.45, size: 1 }); this.flashT = 0.06; const v = this.held.get(h.id); if (v?.at) this.lines.push({ a: v.at, b: this.at('weak1'), t: 0, fat: 3 }); if (h.kind === 'charge') { M.cancel(); M.hit(1); } else M.hit(0.5); break; }
      case 'popped': { const p = this.held.get(h.id)?.at; if (p) this.boom(p, 0.6); break; }
      case 'dash': this.dashT = 0.22; break;
      case 'crack': this.boom(this.at(e.weak), 1.3); M.cancel(); M.hit(1); this.shake(0.4); break;
      case 'down': M.setMode('down'); M.hit(1); this.boom(this.at('weak1'), 1.5); this.shake(0.6); break;
      case 'up': M.setMode('fight'); M.roar(0.8); break;
      case 'rage': M.anger = 1; M.roar(1); this.shake(0.5); break;
      case 'burst': case 'finisher': { const big = e.type === 'finisher'; this.lines.push({ a: orb, b: this.at('weak1'), t: 0, fat: big ? 9 : 6, life: big ? 0.5 : 0.3 }); this.boom(this.at('weak1'), big ? 3 : 1.8); this.shake(big ? 1 : 0.6); M.hit(big ? 1.5 : 0.9); break; }
      case 'broken': M.setMode('broken'); M.hit(1); this.shake(0.8); this.boom(this.at('weak1'), 1.6); break;
      default:
    }
  }
  hand(s) { const [x, y] = this.px(s.you.x, s.you.y + 1.15, 0); return [x + 7, y]; }
  land(h) {
    const c = LOOKS[h.look] || ROCK; if (h.kind === 'zone') { this.slam(h.x, 0.2, 0.7 + h.r * 0.35, c); if (h.look === 'erupt') this.spikes = { x: h.x, r: h.r, t: 0 }; if (h.look === 'arc') this.arc = { a: this.at('weak2'), b: this.px(h.x), t: 0 }; this.shake(h.look === 'slam' ? 0.5 : 0.3); }
    else if (h.kind === 'wall') { for (const x of [-1, 1]) for (let i = 0; i < 3; i++) { const X = h.x + x * (h.r + 0.6 + i * 1.4); if (Math.abs(X) < this.half + 1.2) this.slam(X, rnd(-0.2, 1.4), 1.1, c); } this.shake(0.7); } else if (h.kind === 'charge') { this.slam(h.x, 0.6, 1.8, ROCK); this.shake(0.8); } else if (h.kind === 'wave') this.shake(0.2);
  }

  /* ------------------------------------------------------------ the picture */

  /** The place behind, painted once for the size of the glass. */
  paint() {
    const { W, H, hz } = this, [sky, far, ground, kind] = PLACES[this.o.place || this.o.id] || PLACES.hopper, m = 30, c = document.createElement('canvas'); c.width = W + m * 2; c.height = H; const g = c.getContext('2d'), w = c.width; const seed = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5; return v - Math.floor(v); };
    const step = (y0, y1, stops, bands) => { for (let y = y0; y < y1; y++) { const u = (y - y0) / (y1 - y0) * bands; for (let x = 0; x < w; x++) { const q = Math.min(bands, Math.floor(u + BAYER[(y & 3) * 4 + (x & 3)] / 16)) / bands * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(q)); g.fillStyle = mix(stops[i], stops[i + 1], q - i); g.fillRect(x, y, 1, 1); } } };
    step(0, hz, sky, 9); step(hz, H, [far, ground[1], ground[0]], 8);
    for (let layer = 0; layer < 2; layer++) { g.fillStyle = mix(far, sky[2], layer ? 0.05 : 0.45); const base = hz + (layer ? 1 : 0); if (kind === 'peaks') for (let x = 0; x < w; x++) { const y = 7 + layer * 2 + 12 * Math.abs(Math.sin(x * 0.021 + layer * 2)) * (1 - layer * 0.35) + 5 * Math.sin(x * 0.083 + layer) + 3 * seed(Math.floor(x / 2) + layer * 99); g.fillRect(x, base - Math.round(y), 1, Math.round(y)); } else if (kind === 'trees') for (let i = 0; i < (layer ? 24 : 46); i++) { const x = Math.floor(seed(i + layer * 50) * w), t = 1 + Math.floor(seed(i * 3 + 1) * (layer ? 5 : 3)); g.fillRect(x, 0, t, base); if (seed(i * 7) > 0.4) g.fillRect(x + t, Math.floor(base * seed(i * 5)), 3 + Math.floor(seed(i) * 8), 1); } else for (let i = 0; i < (layer ? 13 : 20); i++) { const x = Math.floor(seed(i + layer * 40) * w), W2 = 8 + Math.floor(seed(i * 3) * 26), h = 6 + Math.floor(seed(i * 5 + layer) * (layer ? 18 : 30)); g.fillRect(x, base - h, W2, h); if (seed(i * 9) > 0.55) g.fillRect(x + 3, base - h - 14, 3, 14); if (seed(i * 11) > 0.6) for (let q = 0; q < W2; q += 6) g.fillRect(x + q, base - h - 2, 4, 2); } }
    for (let i = 0; i < 520; i++) { const v = seed(i * 1.7) ** 1.6, y = Math.floor(hz + 2 + v * (H - hz - 2)), x = Math.floor(seed(i * 2.3) * w), l = 1 + Math.floor(v * 7 * seed(i)); g.fillStyle = seed(i * 4.1) > 0.5 ? mix(ground[0], '#fff2d8', 0.10 + 0.08 * v) : mix(ground[1], '#000000', 0.25); g.fillRect(x, y, l, v > 0.6 ? 2 : 1); } this.back = c; this.margin = m;
  }
  /** A strip of ground from the boss to the line, row by row. */
  lane(x0, x1, col, fill, on, z0 = -0.7, z1 = 5.6) {
    const g = this.g, a = this.px(0, 0, z1)[1], b = this.px(0, 0, z0)[1]; g.fillStyle = col; for (let y = Math.round(a); y < b; y++) { const z = ((this.ln - this.hz) / Math.max(1, y - this.hz) - 1) / this.k, l = Math.round(this.px(x0, 0, z)[0]), r = Math.round(this.px(x1, 0, z)[0]), u = (y - a) / (b - a); g.globalAlpha = 0.95 * on; g.fillRect(l, y, 1 + (y > this.ln - 14), 1); g.fillRect(r - 1, y, 1 + (y > this.ln - 14), 1); if (u < fill) { g.globalAlpha = 0.5 * on; g.fillRect(l, y, r - l, 1); } else if (((y + Math.floor(this.t * 26)) & 7) < 3) { g.globalAlpha = 0.28 * on; g.fillRect(l, y, r - l, 1); } } g.globalAlpha = 1;
  }
  ball(p, r, cols) { const g = this.g; r = Math.max(1, r); for (const [k, c] of [[1.35, INK], [1.12, cols[3]], [0.95, cols[2]], [0.62, cols[1]], [0.3, cols[0]]]) { const R = r * k; g.fillStyle = c; for (let y = -Math.ceil(R); y <= R; y++) { const w = Math.floor(Math.sqrt(Math.max(0, R * R - y * y))); if (w > 0 || R < 1) g.fillRect(Math.round(p[0] - w - (k < 1 ? r * 0.15 : 0)), Math.round(p[1] + y - (k < 1 ? r * 0.15 : 0)), Math.max(1, w * 2), 1); } } }
  stroke(a, b, w, cols, jag = 0) { const g = this.g, n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); let j = 0; for (const [k, c] of [[1, cols[2]], [0.6, cols[1]], [0.25, cols[0]]]) { const q = Math.max(1, Math.round(w * k)); g.fillStyle = c; j = 0; for (let i = 0; i <= n; i++) { const u = i / n; if (jag) j = Math.round(Math.sin(i * 0.9 + Math.floor(this.t * 40)) * jag + Math.sin(i * 0.31 + Math.floor(this.t * 40) * 2) * jag); g.fillRect(Math.round(a[0] + (b[0] - a[0]) * u - q / 2) + j, Math.round(a[1] + (b[1] - a[1]) * u - q / 2), q, q); } } }

  body() {
    const g = this.g, M = this.motion, [fx, fy, s] = this.foot(), P = this.ppm, list = this.pose.order.filter(p => !this.hidden.has(p.name)).map(p => { const e = p.world.elements; return { p, z: e[2] * (p.pivot[0] + p.mid[0]) + e[6] * (p.pivot[1] + p.mid[1]) + e[10] * (p.pivot[2] + p.mid[2]) + e[14] }; }).sort((a, b) => a.z - b.z);
    const lift = Math.max(0, M.v.y); g.fillStyle = 'rgba(8,6,5,0.45)'; const rw = 40 * s * (1 - Math.min(0.5, lift * 0.1)); for (let y = -5; y <= 5; y++) { const w = rw * Math.sqrt(1 - (y / 6) ** 2); g.fillRect(Math.round(fx - w), Math.round(fy + y), Math.round(w * 2), 1); }
    for (const pass of M.flash > 0.04 ? [0, 1] : [0]) { g.globalAlpha = pass ? Math.min(0.85, M.flash) : 1; for (const { p, z } of list) { const q = this.pics.get(p.name), k = s * (1 + clamp(z, -1, 3) * 0.10); const f = this.laid.get(p.name), [X, Y] = this.on(f, [q.x, q.y]), a = f.x[0], b = -f.x[1], c = -f.y[0], d = f.y[1]; g.setTransform(a * k, b * k, c * k, d * k, fx + X * P * k, fy - Y * P * k); g.drawImage(pass ? this.white : this.sheet, q.at[0], q.at[1], q.at[2], q.at[3], 0, 0, q.at[2], q.at[3]); } } g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  }
  me(s) {
    const g = this.g, you = s.you, [x, y] = this.px(you.x, 0, 0), up = you.y * this.PP, K = 2, f = personFrame('fight-me', PLAYER_LOOK, 'up', you.y > 0 ? 1 : Math.abs(you.vx) > 0.6 ? 1 + (Math.floor(this.walk) & 1) : 0), w = f.width * K, h = f.height * K; g.fillStyle = 'rgba(8,6,5,0.5)'; g.fillRect(Math.round(x - 9), Math.round(y - 1), 18, 3); g.fillRect(Math.round(x - 6), Math.round(y - 2), 12, 5);
    if (this.dashT > 0) for (const [i, gx] of this.ghosts.entries()) { g.globalAlpha = 0.12 + i * 0.07; g.drawImage(f, Math.round(gx - w / 2), Math.round(y - h + 2 - up), w, h); } g.globalAlpha = you.hurtT > 0 && Math.floor(this.t * 24) % 2 ? 0.35 : 1; const down = s.state === 'floored' ? Math.min(1, s.st * 3) : 0; g.drawImage(f, Math.round(x - w / 2), Math.round(y - h + 2 - up + down * 14), w, Math.round(h * (1 - down * 0.5))); g.globalAlpha = 1;
    if (!down) { const [ox, oy] = this.hand(s).map(Math.round), hot = you.jam > 0 ? RED : you.charge >= 100 ? AMBER : mix('#c9a26a', '#f07a24', you.heat), r = 5 + Math.round(this.kick * 2), turn = Math.abs(Math.cos(this.t * (2 + you.heat * 6))) * r; g.fillStyle = INK; g.fillRect(ox - 3, oy - 3, 7, 7); g.fillStyle = hot; g.fillRect(ox - 2, oy - 2, 5, 5); g.fillStyle = SPARK[0]; g.fillRect(ox - 1, oy - 1, 2, 2); g.fillStyle = '#b08a4e'; for (let k = 0; k < 20; k++) { const q = k * 0.3142; g.fillRect(Math.round(ox + Math.cos(q) * r), Math.round(oy + Math.sin(q) * r), 1, 1); g.fillRect(Math.round(ox + Math.cos(q) * turn), Math.round(oy + Math.sin(q) * r), 1, 1); } }
    if (you.parryT > 0) { g.strokeStyle = SPARK[1]; g.lineWidth = 2; g.beginPath(); g.arc(x, y - 14 - up, 17, Math.PI * 1.15, Math.PI * 1.85); g.stroke(); }
  }

  hazards(s, dt, front) {
    const seen = new Set(), g = this.g, W = this.half + 0.9;
    for (const h of s.haz) {
      const v = this.held.get(h.id); if (!v) continue; seen.add(h.id); const u = clamp(h.t / h.at, 0, 1), past = Math.max(0, h.t - h.at), on = past ? Math.max(0, 1 - past / 0.22) : Math.min(1, h.t * 8) * (0.8 + 0.2 * Math.sin(this.t * (10 + 24 * u))), C = LOOKS[h.look] || ROCK, col = MARK[h.kind];
      if (!front) { if (h.kind === 'zone' || h.kind === 'bolt' || h.kind === 'charge') this.lane(h.x - h.r, h.x + h.r, col, u, h.look === 'pool' && past ? 0.8 : on); if (h.kind === 'wall') { if (h.x - h.r > -W) this.lane(-W, h.x - h.r, col, u, on); if (h.x + h.r < W) this.lane(h.x + h.r, W, col, u, on); } if (h.kind === 'sweep') this.lane(-W, W, col, u, on, -0.4, 0.5); if (h.kind === 'wave' && u < 0.45) this.lane(-W, W, col, u * 2, on, -0.4, 0.5); }
      const lead = h.at * v.lead;
      if (h.kind === 'wave' && h.t > lead) { const q = (h.t - lead) / (h.at - lead), z = 7.2 * (1 - q); if ((z > 0.25) !== front && z > -1.6) { const [, y, k] = this.px(0, 0, z), tall = 16 * k; for (let x = -4; x < this.W + 4; x += 2) { const b = Math.abs(x - this.W / 2) / this.W, t = Math.round(tall * (0.7 + 0.3 * Math.sin(x * 0.4 + this.t * 20)) * (1 - b * 0.4)), Y = Math.round(y - b * b * 14 * (1 - q)); g.fillStyle = C[2]; g.fillRect(x, Y - t, 2, t); g.fillStyle = C[1]; g.fillRect(x, Y - t, 2, Math.ceil(t * 0.45)); g.fillStyle = C[0]; g.fillRect(x, Y - t, 2, 1); } if (Math.random() < dt * 60) this.puff(rnd(0, this.W), y - tall, 1, C, { v: 25, life: 0.35 }); } }
      if (!front) continue;
      if (h.kind === 'bolt' || (h.kind === 'zone' && ['drop', 'slag', 'salt', 'scrap', 'pool'].includes(h.look) && !past)) { const fall = h.kind === 'zone', a0 = fall && h.look !== 'pool'; const l = fall ? h.at * 0.5 : lead; if (h.t < l) { if (!fall) { v.at = this.from(h); v.a = v.at; this.ball(v.at, 4 * smooth(h.t / l), C); } } else { v.a ||= a0 ? null : this.from(h); const q = clamp((h.t - l) / (h.at - l), 0, 1.3), to = this.px(h.x, fall ? 0 : 1.1, 0), a = v.a || [to[0] + rnd(-1, 1), -20]; v.at = [a[0] + (to[0] - a[0]) * q, a[1] + (to[1] - a[1]) * (a0 ? q * q : q) - (a0 ? 0 : Math.sin(Math.min(1, q) * Math.PI) * 14)]; this.ball(v.at, (h.r > 0.85 ? 7 : 5.5) * (0.45 + 0.55 * Math.min(1, q)), C); if (Math.random() < dt * 50) this.puff(v.at[0], v.at[1], 1, C, { v: 14, life: 0.35, g: 0 }); } }
      if (h.kind === 'zone' && h.look === 'pool' && past) { const [x, y] = this.px(h.x, 0, 0), w = h.r * this.PP; const hot = this.boss.shot === 0xff6b2b ? FLAME : ACID; for (let j = -4; j <= 4; j++) { const q = w * Math.sqrt(1 - (j / 5) ** 2); g.fillStyle = hot[2]; g.fillRect(Math.round(x - q), Math.round(y + j), Math.round(q * 2), 1); if ((j + Math.floor(this.t * 6)) % 3 === 0) { g.fillStyle = hot[1]; g.fillRect(Math.round(x - q * 0.6), Math.round(y + j), Math.round(q * 0.7), 1); } } }
      if (h.kind === 'seeker') { v.a ||= this.from(h); const q = clamp(h.t / h.at, 0, 1), w = Math.sin(h.t * 5 + h.id), to = this.px(h.x, 1.1 + 1.4 * (1 - q) + 0.5 * w * (1 - q), (1 - q) * 3), e = smooth(Math.min(1, q * 1.7)); v.at = [v.a[0] + (to[0] - v.a[0]) * e, v.a[1] + (to[1] - v.a[1]) * e]; this.ball(v.at, 3.5 + 2.5 * q + Math.sin(this.t * 16) * 0.5, C); if (Math.random() < dt * 40) this.puff(v.at[0], v.at[1], 1, C, { v: 10, life: 0.4, g: 0 }); }
      if (h.kind === 'sweep' && h.t > h.at - 0.06) { const x = sweepAt(s, h), p = this.px(x, 0.35, 0); for (let i = 0; i < 9; i++) { const q = this.px(x - h.dir * i * 0.34, 0.35 + 0.05 * i, i * 0.12); this.ball(q, 6 - i * 0.55, STEEL); } this.puff(p[0], p[1] + 5, 3, ROCK, { v: 60, life: 0.35 }); this.shake(dt * 2.4); }
      if (h.kind === 'beam') { const a = this.from(h), b = this.px(h.x, 0.4, 0); if (past) { this.stroke(a, b, 9 + Math.sin(this.t * 50) * 2, C, h.look === 'arc' ? 2 : 0.6); this.puff(b[0], b[1], 2, C, { v: 70, life: 0.3 }); this.shake(dt * 1.4); } else if (Math.floor(this.t * 20) % 2 || u > 0.8) this.stroke(a, b, 1 + u, [RED, RED, RED]); }
    }
    if (front) for (const id of [...this.held.keys()]) if (!seen.has(id)) this.held.delete(id);
  }

  update(s, dt, inp, still = false) {
    const g = this.g, M = this.motion, slow = s.scale ?? 1; if (!g) return; this.size(); this.t += dt; const you = s.you; this.camX = (this.camX || 0) + (you.x - (this.camX || 0)) * Math.min(1, dt * 7); this.walk += Math.abs(you.vx) * dt * 1.1; this.dashT = Math.max(0, (this.dashT || 0) - dt); this.kick = Math.max(0, this.kick - dt * 9); this.trauma = Math.max(0, this.trauma - dt * 1.8);
    this.ghosts.push(this.px(you.x)[0]); if (this.ghosts.length > 5) this.ghosts.shift(); M.eyeX = you.x; M.step(dt * slow); this.pose.set(M, dt * slow); this.lay(); for (const e of M.steps) { const [x, y] = this.foot(); this.puff(x, y, e === 'land' ? 40 : 8, ROCK, { v: e === 'land' ? 120 : 50, life: 0.7 }); this.shake(e === 'land' ? 0.9 : 0.14); this.onStep?.(e); }
    const n = this.trauma ** 2, sx = Math.round(Math.sin(this.t * 71) * n * 7), sy = Math.round(Math.sin(this.t * 83 + 1) * n * 6); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(this.back, Math.round(-this.margin - clamp(this.camX * 2.2, -20, 20)) + sx, sy); if (sy > 0) g.drawImage(this.back, 0, 0, this.back.width, 1, 0, 0, this.back.width, sy);
    if (!still) this.hazards(s, dt * slow, false); this.body(); if (s.hp < s.max * 0.8 && Math.random() < dt * 12 * (1 - s.hp / s.max)) { const p = this.at(Math.random() < 0.5 ? 'weak1' : 'weak2'); this.puff(p[0], p[1], 2, TAR, { v: 14, g: -40, life: 1.2, size: 3 }); }
    if (this.spikes) { const q = this.spikes; q.t += dt; const u = q.t < 0.08 ? q.t / 0.08 : Math.max(0, 1 - (q.t - 0.45) / 0.2); for (let i = 0; i < 7; i++) { const [x, y] = this.px(q.x + (i / 6 - 0.5) * 2 * q.r * 0.85, 0, (i * 5 % 7) * 0.14), h = (20 + (i * 37 % 14)) * Math.min(1, u); for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((1 - j / h) * 5)); g.fillStyle = j % 7 < 2 ? ROCK[1] : ROCK[2]; g.fillRect(Math.round(x - w / 2), Math.round(y - j), w, 1); g.fillStyle = ROCK[0]; g.fillRect(Math.round(x - w / 2), Math.round(y - j), 1, 1); } } if (q.t > 0.65) this.spikes = null; }
    this.me(s); if (!still) this.hazards(s, dt * slow, true); if (this.arc) { this.arc.t += dt; this.stroke(this.arc.a, this.arc.b, 4, SPARK, 3); if (this.arc.t > 0.14) this.arc = null; }
    for (const l of this.lines) { l.t += dt; const L = l.life || 0.07, u = l.t / L; if (u >= 1) continue; if (l.fat) this.stroke(l.a, l.b, l.fat * (1 - u * u), SPARK, 0.5); else { const a = u * 0.6, b = Math.min(1, a + 0.45); this.stroke([l.a[0] + (l.b[0] - l.a[0]) * a, l.a[1] + (l.b[1] - l.a[1]) * a], [l.a[0] + (l.b[0] - l.a[0]) * b, l.a[1] + (l.b[1] - l.a[1]) * b], 2, [SPARK[0], SPARK[1], FLAME[1]]); } } this.lines = this.lines.filter(l => l.t < (l.life || 0.07));
    const bs = dt * (slow < 0.5 ? 0.5 : 1); for (const b of this.bits) { b.t += bs; b.vy += b.g * bs; b.x += b.vx * bs; b.y += b.vy * bs; const u = b.t / b.life; if (u >= 1) continue; g.fillStyle = b.c[Math.min(3, Math.floor(u * 4))]; const q = u > 0.7 ? Math.max(1, b.s - 1) : b.s; g.fillRect(Math.round(b.x), Math.round(b.y), q, q); } this.bits = this.bits.filter(b => b.t < b.life);
    if (this.flashT > 0) { this.flashT -= dt; g.globalAlpha = 0.35; g.fillStyle = '#ffe9bf'; g.fillRect(0, 0, this.W, this.H); g.globalAlpha = 1; }
    // It opens and shuts like a hatch.
    this.in = Math.min(1, this.in + dt / 0.35); if (this.out) this.out.t += dt; const shut = this.out ? Math.min(1, this.out.t / this.out.sec) : 1 - this.in; if (shut > 0) { const h = Math.ceil(this.H / 2 * smooth(shut)); g.fillStyle = INK; g.fillRect(0, 0, this.W, h); g.fillRect(0, this.H - h, this.W, h); }
  }
}
