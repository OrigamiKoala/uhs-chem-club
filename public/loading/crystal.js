/**
 * crystal.js — The loading screen's picture: a salt crystal growing out of its melt, one ion at a time.
 *
 * It runs in a worker on its own canvas, because the page's main thread is what a load blocks: a picture drawn
 * there would stop exactly when it is needed. index.html starts it before any of the game's code has arrived, so
 * this file is served as it is (public/, not bundled) and imports nothing.
 *
 * WHAT IS TRUE IN IT
 *   - Rock salt: sodium and chloride alternate along all three axes, and the two radii (102 and 181 pm) add up to
 *     the spacing between them (283 pm), so neighbours touch and are drawn at their real relative size.
 *   - An ion joins where it touches the most oppositely charged neighbours, so a layer fills before the next one
 *     starts and the faces come out flat.
 *   - Rubbing heats it. Heat is only ever shown as motion: hot ions shake harder, pass the shaking to their
 *     neighbours, and the ones with the fewest neighbours come loose first (corners, then edges, then faces).
 *
 * `Crystal` is the model, `Painter` draws it; both load in plain Node (tools/verify-crystal.mjs).
 * The rest, at the foot, is the worker: messages in, frames out.
 */

export const HALF = 4;
const SIDE = HALF * 2 + 1;
export const SITES = SIDE ** 3;
/** Radii in units of the sodium to chloride spacing. */
export const RADIUS = [181 / 283, 102 / 283];
const CL = 0;

const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const siteAt = (i, j, k) => ((i + HALF) * SIDE + j + HALF) * SIDE + k + HALF;
const CENTER = siteAt(0, 0, 0);
const POS = [];
const KIND = new Uint8Array(SITES);
const NEAR = new Int16Array(SITES * 6).fill(-1);
for (let i = -HALF; i <= HALF; i++) for (let j = -HALF; j <= HALF; j++) for (let k = -HALF; k <= HALF; k++) {
  const s = siteAt(i, j, k);
  POS[s] = [i, j, k];
  KIND[s] = (i + j + k) & 1;
  DIRS.forEach(([a, b, c], d) => {
    const x = i + a, y = j + b, z = k + c;
    if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <= HALF) NEAR[s * 6 + d] = siteAt(x, y, z);
  });
}
export const kindOf = s => KIND[s];
export const neighbours = s => Array.from(NEAR.subarray(s * 6, s * 6 + 6)).filter(n => n >= 0);

/** How readily an ion stays at a site touching 1, 2, 3... neighbours. */
const HOLD = [0, 0.00002, 0.008, 1, 1.3, 1.6, 2];
const JOINS_PER_S = 15;
const LEAST = 8;

export class Crystal {
  constructor(rand = Math.random) {
    this.rand = rand;
    this.occ = new Uint8Array(SITES);
    this.taken = new Uint8Array(SITES);
    this.heat = new Float32Array(SITES);
    this.off = new Float32Array(SITES * 3);
    this.vel = new Float32Array(SITES * 3);
    this.phase = Float32Array.from({ length: SITES * 3 }, () => rand() * 6.283);
    this.free = [];
    this.t = rand() * 20;
    this.due = 0;
    this.hot = false;
    this.tiltX = 0;
    this.tiltY = 0;
    this.wantTiltX = 0;
    this.wantTiltY = 0;
    this.box = { x: 9, y: 6, z: 6.4 };
    this.reset();
  }

  /** The melt round it, all through the view at once: for the first picture, before any ion has had time to drift in. */
  fill(rand) {
    const prev = this.rand;
    if (rand) this.rand = rand;
    this.turn();
    for (let i = this.want - this.free.length; i > 0; i--) this.spawn(i & 1, true);
    const near = this.far + 1.6;
    this.free = this.free.filter(f => Math.max(...this.local(f.x, f.y, f.z).map(Math.abs)) > near);
    for (const f of this.free) {
      f.vx = (this.rand() * 2 - 1) * 1.8;
      f.vy = (this.rand() * 2 - 1) * 1.8;
      f.vz = (this.rand() * 2 - 1) * 1.0;
    }
    this.rand = prev;
    for (let i = 0; i < 3; i++) this.join();
  }

  /** Loose ions kept in view. */
  get want() { return Math.round(Math.min(40, Math.max(20, this.box.x * this.box.y * 0.36))); }

  /** A new seed: 3 by 3 by 3. */
  reset() {
    this.occ.fill(0); this.taken.fill(0); this.heat.fill(0); this.off.fill(0); this.vel.fill(0);
    this.hot = false;
    for (const f of this.free) f.to = -1;
    for (let s = 0; s < SITES; s++) if (Math.max(...POS[s].map(Math.abs)) <= 1) this.occ[s] = 1;
    this.measure();
  }

  measure() {
    let count = 0, far = 1;
    for (let s = 0; s < SITES; s++) if (this.occ[s]) { count++; far = Math.max(far, Math.abs(POS[s][0]), Math.abs(POS[s][1]), Math.abs(POS[s][2])); }
    this.count = count;
    this.far = far;
  }

  get full() { return this.count === SITES; }

  save() { return Array.from(this.occ).join(''); }

  load(text) {
    if (typeof text !== 'string' || text.length !== SITES || /[^01]/.test(text)) return;
    const n = text.split('1').length - 1;
    if (n < LEAST || n === SITES) return;
    for (let s = 0; s < SITES; s++) this.occ[s] = text[s] === '1' ? 1 : 0;
    this.measure();
  }

  contacts(s) {
    let n = 0;
    for (let d = s * 6; d < s * 6 + 6; d++) if (NEAR[d] >= 0 && this.occ[NEAR[d]]) n++;
    return n;
  }

  /** The way out of a site: the sum of the directions with nobody there, in the crystal's own frame. */
  outward(s) {
    let x = 0, y = 0, z = 0;
    for (let d = 0; d < 6; d++) {
      const n = NEAR[s * 6 + d];
      if (n < 0 || !this.occ[n]) { x += DIRS[d][0]; y += DIRS[d][1]; z += DIRS[d][2]; }
    }
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  }

  /** The crystal's turn, as a rotation matrix (rows). */
  turn() {
    const a = this.t * 0.26 + this.tiltX, b = Math.max(0.18, Math.min(0.95, 0.52 + Math.sin(this.t * 0.16) * 0.16 + this.tiltY));
    const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    this.m = [ca, 0, sa, sb * sa, cb, -sb * ca, -cb * sa, sb, cb * ca];
    return this.m;
  }

  world(x, y, z) {
    const m = this.m;
    return [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
  }

  local(x, y, z) {
    const m = this.m;
    return [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];
  }

  /** Where the ion at site `s` is now, shaking included. */
  place(s) {
    const [i, j, k] = POS[s], o = this.off, p = this.phase, q = s * 3, t = this.t;
    const a = 0.016 + 0.17 * Math.min(1.3, this.heat[s]);
    return this.world(
      i + o[q] + a * Math.sin(t * 17 + p[q]),
      j + o[q + 1] + a * Math.sin(t * 19.3 + p[q + 1]),
      k + o[q + 2] + a * Math.sin(t * 15.7 + p[q + 2]));
  }

  gauss() { return (this.rand() + this.rand() + this.rand() - 1.5) * 2; }

  spawn(kind, anywhere) {
    const r = this.rand, b = this.box;
    const f = { kind, x: (r() * 2 - 1) * b.x, y: (r() * 2 - 1) * b.y, z: (r() * 2 - 1) * b.z, vx: 0, vy: 0, vz: 0, to: -1, rest: 0 };
    if (!anywhere) {
      if (r() < b.y / (b.x + b.y)) f.x = (r() < 0.5 ? -1 : 1) * (b.x + 1); else f.y = (r() < 0.5 ? -1 : 1) * (b.y + 1);
    }
    this.free.push(f);
    return f;
  }

  /** Send a loose ion to the best open site it can reach without crossing the crystal. */
  join() {
    if (this.count === 0) {
      if (this.taken[CENTER]) return false;
      let best = null, bestD = Infinity;
      for (const f of this.free) {
        if (f.kind !== KIND[CENTER] || f.to >= 0 || f.rest > 0) continue;
        const d = Math.hypot(f.x, f.y, f.z);
        if (d < bestD) { best = f; bestD = d; }
      }
      if (!best) return false;
      best.to = CENTER;
      this.taken[CENTER] = 1;
      return true;
    }
    const sites = [];
    let sum = 0;
    for (let s = 0; s < SITES; s++) {
      if (this.occ[s] || this.taken[s]) continue;
      const w = HOLD[this.contacts(s)] * Math.max(0, 1 - this.heatRound(s) * 2.2);
      if (w > 0) { sum += w; sites.push(s, w); }
    }
    if (!sites.length) return false;
    let pick = this.rand() * sum, s = sites[0];
    for (let i = 0; i < sites.length; i += 2) { s = sites[i]; pick -= sites[i + 1]; if (pick <= 0) break; }
    const p = this.world(...POS[s]), n = this.world(...this.outward(s));
    let best = null, bestD = Infinity;
    for (const f of this.free) {
      if (f.kind !== KIND[s] || f.to >= 0 || f.rest > 0) continue;
      const dx = f.x - p[0], dy = f.y - p[1], dz = f.z - p[2], d = Math.hypot(dx, dy, dz);
      if ((dx * n[0] + dy * n[1] + dz * n[2]) / d > 0.12 && d < bestD) { best = f; bestD = d; }
    }
    if (!best) return false;
    best.to = s;
    this.taken[s] = 1;
    return true;
  }

  heatRound(s) {
    let h = 0;
    for (let d = s * 6; d < s * 6 + 6; d++) if (NEAR[d] >= 0 && this.occ[NEAR[d]]) h = Math.max(h, this.heat[NEAR[d]]);
    return h;
  }

  step(dt) {
    this.t += dt;
    const k = 1 - Math.exp(-dt * 24);
    this.tiltX += (this.wantTiltX - this.tiltX) * k;
    this.tiltY += (this.wantTiltY - this.tiltY) * k;
    this.turn();
    this.conduct(dt);
    this.loosen(dt);
    this.wander(dt);
    this.due = Math.min(3, this.due + dt * JOINS_PER_S);
    // The best site may have no ion on its side just now, so a few are tried.
    while (this.due >= 1) { this.due -= 1; for (let i = 0; i < 5 && !this.join(); i++); }
  }

  /** Shaking spreads to touching ions and dies away; a jolt from an arrival rings and settles. */
  conduct(dt) {
    const { occ, heat, off, vel } = this;
    const doHeat = this.hot;
    let anyHeat = false;
    for (let s = 0; s < SITES; s++) {
      if (!occ[s]) { if (doHeat) heat[s] = 0; continue; }
      if (doHeat) {
        let flow = 0;
        for (let d = s * 6; d < s * 6 + 6; d++) { const n = NEAR[d]; if (n >= 0 && occ[n]) flow += heat[n] - heat[s]; }
        const h = Math.max(0, heat[s] + (flow * 0.35 - heat[s] * 0.5) * dt);
        heat[s] = h > 1e-4 ? h : 0;
        if (heat[s]) anyHeat = true;
      }
      for (let q = s * 3; q < s * 3 + 3; q++) {
        if (!off[q] && !vel[q]) continue;
        vel[q] += (-420 * off[q] - 13 * vel[q]) * dt;
        off[q] += vel[q] * dt;
        if (Math.abs(off[q]) < 1e-4 && Math.abs(vel[q]) < 1e-3) off[q] = vel[q] = 0;
      }
    }
    if (doHeat) this.hot = anyHeat;
  }

  loosen(dt) {
    if (!this.hot) return;
    for (let s = 0; s < SITES && this.count > 0; s++) {
      if (!this.occ[s] || this.heat[s] < 0.3) continue;
      const c = this.contacts(s);
      const over = this.heat[s] - 0.085 * c;
      if (over > 0 && c < 6 && this.rand() < over * 20 * dt) this.release(s);
    }
  }

  release(s) {
    const p = this.place(s), n = this.world(...this.outward(s)), v = 2.5 + this.heat[s] * 2.5;
    this.occ[s] = 0;
    this.off.fill(0, s * 3, s * 3 + 3);
    this.vel.fill(0, s * 3, s * 3 + 3);
    this.free.push({ kind: KIND[s], x: p[0], y: p[1], z: p[2], vx: n[0] * v + this.gauss(), vy: n[1] * v + this.gauss(), vz: n[2] * v + this.gauss(), to: -1, rest: 1.4 });
    this.measure();
  }

  wander(dt) {
    const b = this.box, free = this.free;
    const want = this.want;
    while (free.length < want) this.spawn(free.filter(f => f.kind === CL).length * 2 > free.length ? 1 : 0);
    const kick = 5.2 * Math.sqrt(dt), drag = Math.exp(-1.7 * dt), wall = this.far + 1.15;
    for (let a = free.length - 1; a >= 0; a--) {
      const f = free[a];
      f.rest = Math.max(0, f.rest - dt);
      if (f.to >= 0) { if (this.approach(f, dt)) free.splice(a, 1); continue; }
      f.vx = f.vx * drag + this.gauss() * kick; f.vy = f.vy * drag + this.gauss() * kick; f.vz = f.vz * drag + this.gauss() * kick;
      for (let c = a - 1; c >= 0; c--) {
        const g = free[c], dx = f.x - g.x, dy = f.y - g.y, dz = f.z - g.z, d = Math.hypot(dx, dy, dz) || 1, gap = RADIUS[f.kind] + RADIUS[g.kind] + 0.08 - d;
        if (gap > 0) { const k = gap * 40 * dt / d; f.vx += dx * k; f.vy += dy * k; f.vz += dz * k; if (g.to < 0) { g.vx -= dx * k; g.vy -= dy * k; g.vz -= dz * k; } }
      }
      // Kept off the crystal's faces until a site takes it.
      if (this.count > 0) {
        const l = this.local(f.x, f.y, f.z), ax = l.map(Math.abs), m = Math.max(...ax);
        if (m < wall + 0.5) {
          const e = [0, 0, 0], i = ax.indexOf(m);
          e[i] = Math.sign(l[i]) || 1;
          const o = this.world(...e), k = (wall + 0.5 - m) * 34 * dt;
          f.vx += o[0] * k; f.vy += o[1] * k; f.vz += o[2] * k;
        }
      }
      f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
      const out = Math.abs(f.x) > b.x + 1.2 || Math.abs(f.y) > b.y + 1.2;
      if (out && free.length > want) { free.splice(a, 1); continue; }
      if (Math.abs(f.x) > b.x) f.vx -= Math.sign(f.x) * 9 * dt;
      if (Math.abs(f.y) > b.y) f.vy -= Math.sign(f.y) * 9 * dt;
      if (Math.abs(f.z) > b.z) f.vz -= Math.sign(f.z) * 9 * dt;
    }
  }

  /** Pulled in by the opposite charges round its site, faster as it nears. True once it has joined. */
  approach(f, dt) {
    const s = f.to;
    const isNucleus = s === CENTER && this.count === 0;
    if ((!isNucleus && this.contacts(s) === 0) || this.heatRound(s) > 0.6) { this.taken[s] = 0; f.to = -1; return false; }
    const p = this.world(...POS[s]), n = this.world(...this.outward(s));
    let dx = p[0] - f.x, dy = p[1] - f.y, dz = p[2] - f.z;
    const d = Math.hypot(dx, dy, dz);
    if (d < 0.22) {
      const o = this.local(-dx, -dy, -dz), v = this.local(f.vx, f.vy, f.vz);
      this.occ[s] = 1; this.taken[s] = 0; this.heat[s] = this.heatRound(s) * 0.5;
      for (let c = 0; c < 3; c++) { this.off[s * 3 + c] = o[c]; this.vel[s * 3 + c] = v[c] * 0.35; }
      for (let e = s * 6; e < s * 6 + 6; e++) if (NEAR[e] >= 0 && this.occ[NEAR[e]]) for (let c = 0; c < 3; c++) this.vel[NEAR[e] * 3 + c] += v[c] * 0.12;
      this.measure();
      return true;
    }
    const lift = Math.min(1.2, Math.max(0, d - 0.5) * 0.4);
    dx += n[0] * lift; dy += n[1] * lift; dz += n[2] * lift;
    const l = Math.hypot(dx, dy, dz) || 1, v = Math.min(3 + 5 / (d + 0.4), d / dt), k = 1 - Math.exp(-(4 + 6 / (d + 0.2)) * dt);
    f.vx += (dx / l * v - f.vx) * k; f.vy += (dy / l * v - f.vy) * k; f.vz += (dz / l * v - f.vz) * k;
    f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
    return false;
  }
}

/* ---------------------------------------------------------------- drawing */

const LEVELS = 5;
const BLURS = 1;
const COLS = LEVELS + BLURS;
/** Sprite half width in ball radii. */
const REACH = 1.18;
/** Eye distance, in ion spacings. */
const EYE = 24;
/** Lock to ~60 fps even on 120 Hz ProMotion screens; never skips a frame on 60 Hz (16.7 ms). */
const MIN_FRAME_MS = 12;
const KEY = norm(-0.5, 0.68, 0.54);
const HALF_V = norm(KEY[0], KEY[1], KEY[2] + 1);
/** Chloride green, sodium pale gold (sRGB 0..255 base colors). */
const BASE = [[124, 168, 66], [218, 178, 108]];
const PIXEL_RAMP = [
  ['#10150a', '#24301a', '#3f5a24', '#5e8233', '#78a142', '#b3cf82'],
  ['#1a130b', '#3b2a17', '#74552f', '#a8834f', '#cca56e', '#f3dfb4']
].map(r => r.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))));

function norm(x, y, z) { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Bake every ball (two kinds × five light steps + one soft melt tier) into ONE tiny sprite sheet (~300x100, ~0.6 ms). */
function bakeSprites(make) {
  const R = 20, S = Math.ceil(R * REACH * 2), STEP = S + 2;
  const W = COLS * STEP, H = 2 * STEP;
  const c = make(W, H), g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data;
  const invR = 1 / R, half = S * 0.5;
  const k0 = KEY[0], k1 = KEY[1], k2 = KEY[2];
  const h0 = HALF_V[0], h1 = HALF_V[1], h2 = HALF_V[2];
  const c0 = BASE[0], c1 = BASE[1];

  for (let py = 0; py < S; py++) {
    const y = -(py + 0.5 - half) * invR;
    const sy0 = py * W, sy1 = (STEP + py) * W;
    for (let px = 0; px < S; px++) {
      const x = (px + 0.5 - half) * invR;
      const r2 = x * x + y * y;
      if (r2 > 1.4) continue;
      const r = Math.sqrt(r2);
      const cover = clamp((1 - r) * R + 0.5, 0, 1);
      const e = r > 0.98 ? 0.98 / r : 1, nx = x * e, ny = y * e, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const kd = 0.22 + 0.78 * Math.max(0, nx * k0 + ny * k1 + nz * k2);
      const sp0 = Math.max(0, nx * h0 + ny * h1 + nz * h2);
      const sp2 = sp0 * sp0, sp4 = sp2 * sp2, sp8 = sp4 * sp4, spec = sp8 * sp8 * 115;

      if (cover > 0) {
        const aByte = Math.round(cover * 255);
        for (let lv = 0; lv < LEVELS; lv++) {
          const face = 0.32 + 0.68 * (lv / (LEVELS - 1));
          const mul = kd * face, hi = spec * face;
          const ox = lv * STEP + px;
          const q0 = (sy0 + ox) * 4;
          d[q0] = Math.min(255, c0[0] * mul + hi);
          d[q0 + 1] = Math.min(255, c0[1] * mul + hi);
          d[q0 + 2] = Math.min(255, c0[2] * mul + hi * 0.85);
          d[q0 + 3] = aByte;
          const q1 = (sy1 + ox) * 4;
          d[q1] = Math.min(255, c1[0] * mul + hi);
          d[q1 + 1] = Math.min(255, c1[1] * mul + hi);
          d[q1 + 2] = Math.min(255, c1[2] * mul + hi * 0.85);
          d[q1 + 3] = aByte;
        }
      }

      const sa = ease(1.16, 0.72, r);
      if (sa > 0.01) {
        const aByte = Math.round(sa * 170), mul = kd * 0.6;
        const ox = LEVELS * STEP + px;
        const q0 = (sy0 + ox) * 4;
        d[q0] = c0[0] * mul; d[q0 + 1] = c0[1] * mul; d[q0 + 2] = c0[2] * mul; d[q0 + 3] = aByte;
        const q1 = (sy1 + ox) * 4;
        d[q1] = c1[0] * mul; d[q1 + 1] = c1[1] * mul; d[q1 + 2] = c1[2] * mul; d[q1 + 3] = aByte;
      }
    }
  }
  g.putImageData(img, 0, 0);
  return { sheet: c, S, STEP };
}

export class Painter {
  /** `make(w, h)` returns a canvas; the worker passes OffscreenCanvas, the checks a stand-in. */
  constructor(canvas, make) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.make = make;
    this.list = [];
    this._pool = [];
    this.span = 0;
  }

  /** `w`, `h` in CSS pixels. `pixel` is the 3D Off form: a small canvas scaled up in hard squares. */
  size(w, h, dpr, pixel) {
    this.args = [w, h, dpr, pixel];
    this.pixel = Boolean(pixel);
    this.scale = this.pixel ? 1 / Math.max(2, Math.round(Math.min(w, h) / 210)) : Math.min(1, dpr || 1);
    this.w = this.canvas.width = Math.max(1, Math.ceil(w * this.scale));
    this.h = this.canvas.height = Math.max(1, Math.ceil(h * this.scale));
    this.cx = this.w / 2;
    this.cy = this.h * 0.42;
    this.reach = Math.min(this.w * 0.41, this.h * 0.335);
    this.backdrop();
    this.ctx.drawImage(this.back, 0, 0, this.w, this.h);
    if (this.pixel) this.pixelSprites(); else if (!this.sprites) this.bake();
  }

  backdrop() {
    const c = this.make(1, 1), g = c.getContext('2d'), img = g.createImageData(1, 1);
    img.data.set([10, 9, 10, 255]);
    g.putImageData(img, 0, 0);
    this.back = c;
  }

  bake() {
    this.sprites = bakeSprites(this.make);
  }

  pixelSprites() {
    this.unit = Math.max(4, this.reach / 6.6);
    const radii = [0, 1].map(k => Math.max(2, Math.round(RADIUS[k] * this.unit * 2) / 2));
    const sizes = radii.map(r => Math.ceil(r) * 2 + 2);
    const stride = Math.max(sizes[0], sizes[1]);
    const W = LEVELS * stride, H = 2 * stride;
    const c = this.make(W, H), g = c.getContext('2d'), img = g.createImageData(W, H), d = img.data;
    for (let kind = 0; kind < 2; kind++) {
      const ramp = PIXEL_RAMP[kind], r = radii[kind], S = sizes[kind];
      for (let level = 0; level < LEVELS; level++) {
        const ox = level * stride, oy = kind * stride;
        const scale = 1.2 + 2.9 * level / (LEVELS - 1);
        for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) {
          const x = (px + 0.5 - S / 2) / r, y = -(py + 0.5 - S / 2) / r, q = x * x + y * y;
          if (q > 1.05) continue;
          const z = Math.sqrt(Math.max(0, 1 - q)), k = Math.max(0, x * KEY[0] + y * KEY[1] + z * KEY[2]);
          const tone = q > 1 - 1.5 / r ? 1 : clamp(1 + Math.round(k * scale), 1, 5);
          const col = ramp[q > 1 - 1.5 / r && k < 0.35 ? 0 : tone];
          const idx = ((oy + py) * W + (ox + px)) * 4;
          d[idx] = col[0]; d[idx + 1] = col[1]; d[idx + 2] = col[2]; d[idx + 3] = 255;
        }
      }
    }
    g.putImageData(img, 0, 0);
    this.dots = { sheet: c, sizes, stride };
  }

  /** Lens for this frame: the view draws back as the crystal grows. */
  frame(model, dt) {
    const want = this.pixel ? 6.6 : 2.6 + model.far * 1.16;
    this.span = this.span ? this.span + (want - this.span) * (1 - Math.exp(-dt * 0.9)) : want;
    if (this.pixel) this.span = want;
    this.unit = this.reach / this.span;
    model.box = { x: this.w / 2 / this.unit, y: this.h / 2 / this.unit, z: 6.4 };
  }

  project(p) {
    const k = this.pixel ? this.unit : this.unit * EYE / (EYE - p[2]);
    return [this.cx + p[0] * k, this.cy - p[1] * k, k];
  }

  draw(model) {
    const { ctx, list, _pool: pool, cx, cy, unit, pixel } = this;
    const m = model.turn();
    const m0 = m[0], m1 = m[1], m2 = m[2], m3 = m[3], m4 = m[4], m5 = m[5], m6 = m[6], m7 = m[7], m8 = m[8];
    const { occ, heat, off, phase, t, free } = model;
    const k0 = KEY[0], k1 = KEY[1], k2 = KEY[2], maxLv = LEVELS - 1;
    let count = 0;

    for (let s = 0; s < SITES; s++) {
      if (!occ[s]) continue;
      let ox = 0, oy = 0, oz = 0, contacts = 0;
      const base = s * 6;
      for (let d = 0; d < 6; d++) {
        const n = NEAR[base + d];
        if (n >= 0 && occ[n]) contacts++;
        else { const dir = DIRS[d]; ox += dir[0]; oy += dir[1]; oz += dir[2]; }
      }
      if (contacts === 6) continue;
      const pos = POS[s], q = s * 3;
      const a = 0.016 + 0.17 * Math.min(1.3, heat[s]);
      const lx = pos[0] + off[q] + a * Math.sin(t * 17 + phase[q]);
      const ly = pos[1] + off[q + 1] + a * Math.sin(t * 19.3 + phase[q + 1]);
      const lz = pos[2] + off[q + 2] + a * Math.sin(t * 15.7 + phase[q + 2]);
      const wx = m0 * lx + m1 * ly + m2 * lz;
      const wy = m3 * lx + m4 * ly + m5 * lz;
      const wz = m6 * lx + m7 * ly + m8 * lz;
      const ol = Math.hypot(ox, oy, oz) || 1;
      ox /= ol; oy /= ol; oz /= ol;
      const wox = m0 * ox + m1 * oy + m2 * oz;
      const woy = m3 * ox + m4 * oy + m5 * oz;
      const woz = m6 * ox + m7 * oy + m8 * oz;
      const k = pixel ? unit : unit * EYE / (EYE - wz);
      // A face takes the light it is turned to, so the crystal reads as a block and not as a heap of balls.
      const l = 0.17 + 0.83 * clamp((wox * k0 + woy * k1 + woz * k2 + 0.3) / 1.3, 0, 1);
      const item = pool[count] || (pool[count] = { z: 0, x: 0, y: 0, r: 0, kind: 0, level: 0, soft: false, s: -1 });
      const kind = KIND[s];
      item.z = wz; item.x = cx + wx * k; item.y = cy - wy * k; item.r = RADIUS[kind] * k;
      item.kind = kind; item.level = Math.round(l * maxLv); item.soft = false; item.s = s;
      list[count++] = item;
    }

    for (let i = 0; i < free.length; i++) {
      const f = free[i];
      const k = pixel ? unit : unit * EYE / (EYE - f.z);
      const far = Math.abs(f.z) + (f.z < 0 ? 0.6 : 0);
      const soft = !(f.to >= 0 || f.rest > 0.7 || far < 1.6);
      const item = pool[count] || (pool[count] = { z: 0, x: 0, y: 0, r: 0, kind: 0, level: 0, soft: false, s: -1 });
      item.z = f.z; item.x = cx + f.x * k; item.y = cy - f.y * k; item.r = RADIUS[f.kind] * k;
      item.kind = f.kind; item.level = Math.round(maxLv * clamp(0.5 + f.z * 0.06, 0.2, 0.75)); item.soft = soft; item.s = -1;
      list[count++] = item;
    }

    list.length = count;
    list.sort((a, b) => a.z - b.z);
    ctx.imageSmoothingEnabled = !pixel;
    ctx.drawImage(this.back, 0, 0, this.w, this.h);
    if (pixel) {
      const { sheet, sizes, stride } = this.dots;
      for (let i = 0; i < count; i++) {
        const b = list[i], sz = sizes[b.kind];
        ctx.drawImage(sheet, b.level * stride, b.kind * stride, sz, sz, Math.round(b.x - sz / 2), Math.round(b.y - sz / 2), sz, sz);
      }
    } else {
      const { sheet, S, STEP } = this.sprites;
      for (let i = 0; i < count; i++) {
        const b = list[i], e = b.r * REACH;
        const col = b.soft ? LEVELS : b.level;
        ctx.drawImage(sheet, col * STEP, b.kind * STEP, S, S, b.x - e, b.y - e, e * 2, e * 2);
      }
    }
  }

  /** Push floating free ions radially away from the pointer at (x, y) in CSS pixels. */
  repelFree(model, x, y, strength) {
    if (!model.free.length || strength <= 0) return;
    const px = x * this.scale, py = y * this.scale;
    const r = Math.max(this.unit * 3.4, 90 * this.scale);
    for (const f of model.free) {
      if (f.to >= 0) continue;
      const k = this.pixel ? this.unit : this.unit * EYE / (EYE - f.z);
      const sx = this.cx + f.x * k, sy = this.cy - f.y * k;
      const ddx = sx - px, ddy = sy - py, d = Math.hypot(ddx, ddy);
      if (d >= r) continue;
      const t = d / r, w = 1 - t * t;
      let nx, ny;
      if (d > 1e-3) { nx = ddx / d; ny = -ddy / d; }
      else { const a = model.rand() * 6.283; nx = Math.cos(a); ny = Math.sin(a); }
      const push = strength * w;
      f.vx += nx * push;
      f.vy += ny * push;
    }
  }

  /** Rubbing at (x, y) in CSS pixels heats and jolts ions under the pointer, and pushes nearby free ions away. */
  rub(model, x, y, amount, vx = 0, vy = 0) {
    const px = x * this.scale, py = y * this.scale, r = Math.max(this.unit * 2.8, 52 * this.scale);
    const kickScale = Math.min(26, Math.hypot(vx, vy) * 0.55 + amount * 22);
    const dirLen = Math.hypot(vx, vy);
    const dxw = dirLen > 0.5 ? vx / dirLen : 0;
    const dyw = dirLen > 0.5 ? -vy / dirLen : 0;
    const localDir = dirLen > 0.5 ? model.local(dxw, dyw, -0.3) : null;
    for (const b of this.list) {
      const d = Math.hypot(b.x - px, b.y - py) / r;
      if (d >= 1) continue;
      const w = 1 - d * d;
      if (b.s >= 0 && model.occ[b.s]) {
        const zw = b.z >= 0 ? 1 : Math.max(0.4, 1 + b.z / (model.far + 1.5));
        model.heat[b.s] = Math.min(1.35, model.heat[b.s] + amount * w * zw);
        model.hot = true;
        if (kickScale > 0.1) {
          const q = b.s * 3;
          const kw = kickScale * w * zw;
          if (localDir) {
            model.vel[q] += localDir[0] * kw;
            model.vel[q + 1] += localDir[1] * kw;
            model.vel[q + 2] += localDir[2] * kw;
          } else {
            const out = model.outward(b.s);
            model.vel[q] -= out[0] * kw * 0.7;
            model.vel[q + 1] -= out[1] * kw * 0.7;
            model.vel[q + 2] -= out[2] * kw * 0.7;
          }
        }
      }
    }
    this.repelFree(model, x, y, Math.min(12, 4.5 + dirLen * 0.28 + amount * 4));
  }
}

/* ----------------------------------------------------------------- worker */

/** How far a load moves the crystal on for a player who has motion turned off: it is grown unseen and shown still. */
const STILL_SECONDS = 4;

if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
  const model = new Crystal();
  // Pre-bake the single tiny sprite sheet (~0.6 ms) as soon as the worker starts.
  const prebaked = typeof OffscreenCanvas !== 'undefined' ? bakeSprites((w, h) => new OffscreenCanvas(w, h)) : null;
  let painter = null, still = false, on = false, stopAt = 0, last = 0, queued = false, dirty = false, hand = null;
  const next = self.requestAnimationFrame ? fn => self.requestAnimationFrame(fn) : fn => setTimeout(() => fn(performance.now()), 16);

  const paint = dt => { painter.frame(model, dt); painter.draw(model); };
  const grow = seconds => { for (let t = 0; t < seconds; t += 1 / 30) model.step(1 / 30); };
  const seeded = seed => { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; };

  const tick = () => {
    queued = false;
    if (!painter || still) return;
    const t0 = performance.now();
    if (!on && t0 > stopAt) return;
    const elapsed = t0 - last;
    if (!dirty && elapsed < MIN_FRAME_MS) { ask(); return; }
    dirty = false;
    const dt = Math.min(0.035, Math.max(0.001, elapsed / 1000));
    last = t0;
    if (hand?.down) painter.rub(model, hand.x, hand.y, dt * 2.2);
    else if (hand) painter.repelFree(model, hand.x, hand.y, dt * 28);
    // Two substeps keep the ion arrival spring (-420 * off) well inside Euler stability.
    model.step(dt / 2); model.step(dt / 2);
    paint(dt);
    ask();
  };
  const ask = () => { if (!queued) { queued = true; next(tick); } };

  const start = () => {
    if (model.full) model.reset();
    if (still) { grow(STILL_SECONDS); paint(9); } else { paint(0.016); last = performance.now(); ask(); }
  };

  self.onmessage = ({ data: m }) => {
    if (m.type === 'init') {
      painter = new Painter(m.canvas, (w, h) => new OffscreenCanvas(w, h));
      if (!m.pixel && prebaked) painter.sprites = prebaked;
      still = m.still;
      on = m.on;
      painter.size(m.w, m.h, m.dpr, m.pixel);
      model.load(m.saved);
      if (typeof m.t === 'number') model.t = m.t;
      painter.frame(model, 9);
      model.fill(typeof m.seed === 'number' ? seeded(m.seed) : undefined);
      if (model.full) model.reset();
      if (m.ptr && !still) {
        const cw = painter.w / painter.scale || 1, ch = painter.h / painter.scale || 1;
        model.wantTiltX = clamp((m.ptr.x / cw - 0.5) * 0.9, -0.45, 0.45);
        model.wantTiltY = clamp((m.ptr.y / ch - 0.5) * 0.56, -0.28, 0.28);
        model.tiltX = model.wantTiltX * 0.5;
        model.tiltY = model.wantTiltY * 0.5;
        hand = { x: m.ptr.x, y: m.ptr.y, down: Boolean(m.ptr.down) };
      }
      if (still && on) grow(STILL_SECONDS);
      paint(still ? 9 : 0.016);
      if (m.ptr && !still && (m.ptr.move || m.ptr.down)) {
        painter.rub(model, m.ptr.x, m.ptr.y, m.ptr.down ? 0.45 : 0.22, 0, 0);
      }
      self.postMessage('ready');
      if (on && !still) { last = performance.now(); ask(); }
    } else if (!painter) {
      return;
    } else if (m.type === 'size') {
      still = m.still;
      // Sent each time the screen comes up; nothing to redo unless the window has changed.
      if (painter.args.some((v, i) => v !== [m.w, m.h, m.dpr, m.pixel][i])) { painter.size(m.w, m.h, m.dpr, m.pixel); paint(9); }
      if (on && !still) { last = performance.now(); ask(); }
    } else if (m.type === 'run' && m.on !== on) {
      on = m.on;
      hand = null;
      model.wantTiltX = 0;
      model.wantTiltY = 0;
      if (on) start();
      // Keeps moving while the screen fades out.
      else { stopAt = performance.now() + 260; self.postMessage(model.save()); }
    } else if (m.type === 'leave') {
      hand = null;
      model.wantTiltX = 0;
      model.wantTiltY = 0;
    } else if (m.type === 'rub' && !still) {
      const cw = painter.w / painter.scale || 1, ch = painter.h / painter.scale || 1;
      model.wantTiltX = clamp((m.x / cw - 0.5) * 0.9, -0.45, 0.45);
      model.wantTiltY = clamp((m.y / ch - 0.5) * 0.56, -0.28, 0.28);
      model.tiltX += (model.wantTiltX - model.tiltX) * 0.28;
      model.tiltY += (model.wantTiltY - model.tiltY) * 0.28;
      if (m.move) {
        const vx = hand ? m.x - hand.x : 0;
        const vy = hand ? m.y - hand.y : 0;
        const amt = hand ? Math.min(0.85, Math.max(0.18, Math.hypot(vx, vy) * painter.scale / painter.reach * 4.2)) : 0.22;
        painter.rub(model, m.x, m.y, amt, vx, vy);
      } else if (m.down) {
        painter.rub(model, m.x, m.y, 0.45, 0, 0);
      }
      hand = { x: m.x, y: m.y, down: m.down };
      dirty = true;
      if (on) ask();
    }
  };
}
