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
    this.box = { x: 9, y: 6, z: 6.4 };
    this.reset();
  }

  /** The melt round it, all through the view at once: for the first picture, before any ion has had time to drift in. */
  fill() {
    this.turn();
    for (let i = this.want - this.free.length; i > 0; i--) this.spawn(i & 1, true);
    const near = this.far + 1.6;
    this.free = this.free.filter(f => Math.max(...this.local(f.x, f.y, f.z).map(Math.abs)) > near);
  }

  /** Loose ions kept in view. */
  get want() { return Math.round(Math.min(52, Math.max(22, this.box.x * this.box.y * 0.42))); }

  /** A new seed: 3 by 3 by 3. */
  reset() {
    this.occ.fill(0); this.taken.fill(0); this.heat.fill(0); this.off.fill(0); this.vel.fill(0);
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

  /** The crystal's slow turn, as a rotation matrix (rows). */
  turn() {
    const a = this.t * 0.17, b = 0.52 + Math.sin(this.t * 0.11) * 0.16;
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
    const a = 0.016 + 0.13 * Math.min(1.2, this.heat[s]);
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
    for (let s = 0; s < SITES; s++) {
      if (!occ[s]) { heat[s] = 0; continue; }
      let flow = 0;
      for (let d = s * 6; d < s * 6 + 6; d++) { const n = NEAR[d]; if (n >= 0 && occ[n]) flow += heat[n] - heat[s]; }
      heat[s] = Math.max(0, heat[s] + (flow * 0.35 - heat[s] * 0.5) * dt);
      for (let q = s * 3; q < s * 3 + 3; q++) {
        if (!off[q] && !vel[q]) continue;
        vel[q] += (-420 * off[q] - 13 * vel[q]) * dt;
        off[q] += vel[q] * dt;
        if (Math.abs(off[q]) < 1e-4 && Math.abs(vel[q]) < 1e-3) off[q] = vel[q] = 0;
      }
    }
  }

  loosen(dt) {
    for (let s = 0; s < SITES && this.count > LEAST; s++) {
      if (!this.occ[s] || this.heat[s] < 0.3) continue;
      const over = this.heat[s] - 0.085 * this.contacts(s);
      if (over > 0 && this.contacts(s) < 6 && this.rand() < over * 20 * dt) this.release(s);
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
      const l = this.local(f.x, f.y, f.z), ax = l.map(Math.abs), m = Math.max(...ax);
      if (m < wall + 0.5) {
        const e = [0, 0, 0], i = ax.indexOf(m);
        e[i] = Math.sign(l[i]) || 1;
        const o = this.world(...e), k = (wall + 0.5 - m) * 34 * dt;
        f.vx += o[0] * k; f.vy += o[1] * k; f.vz += o[2] * k;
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
    if (this.contacts(s) === 0 || this.heatRound(s) > 0.6) { this.taken[s] = 0; f.to = -1; return false; }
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

const LEVELS = 16;
const BLURS = 3;
/** Sprite half width in ball radii: room for the shade a ball throws on what is behind it. */
const REACH = 1.5;
/** Eye distance, in ion spacings. */
const EYE = 24;
const KEY = norm(-0.5, 0.68, 0.54);
/** Chloride the green the benches use, sodium a pale gold. Linear light. */
const TINT = [[0.115, 0.205, 0.05], [0.56, 0.36, 0.165]];
const PIXEL_RAMP = [
  ['#10150a', '#24301a', '#3f5a24', '#5e8233', '#78a142', '#b3cf82'],
  ['#1a130b', '#3b2a17', '#74552f', '#a8834f', '#cca56e', '#f3dfb4']
].map(r => r.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))));

function norm(x, y, z) { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l]; }
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const film = v => { v = Math.max(0, v); return 255 * Math.pow(clamp(v * (2.51 * v + 0.03) / (v * (2.43 * v + 0.59) + 0.14), 0, 1), 1 / 2.2); };

/** The light on a glazed ball at normal (x, y, z), y up, z to the eye: [diffuse rgb, reflection rgb]. */
function lit(x, y, z, tint) {
  const kd = Math.max(0, (x * KEY[0] + y * KEY[1] + z * KEY[2] + 0.12) / 1.12);
  const sky = 0.5 + 0.5 * y, back = Math.pow(Math.max(0, x * 0.78 - y * 0.5 - z * 0.25), 3);
  // What the glaze mirrors: a tall lamp up on the left, a dim room.
  const rx = 2 * z * x, ry = 2 * z * y, rz = 2 * z * z - 1;
  const u = rx + 0.62, v = ry - 0.6;
  const lamp = ease(0.24, 0.13, Math.abs(u + v * 0.14)) * ease(0.33, 0.2, Math.abs(v)) * (rz > -0.2 ? 1 : 0);
  const f = 0.045 + 0.955 * Math.pow(1 - z, 5), room = 0.05 + 0.16 * ease(-0.4, 1, ry);
  const g = f * (lamp * 9 + room);
  return [
    [0, 1, 2].map(c => tint[c] * (kd * [1.95, 1.75, 1.45][c] + sky * [0.09, 0.09, 0.1][c] + (1 - sky) * [0.05, 0.035, 0.02][c] + back * [1.5, 1.0, 0.5][c])),
    [g, g * 0.93, g * 0.8]
  ];
}

export class Painter {
  /** `make(w, h)` returns a canvas; the worker passes OffscreenCanvas, the checks a stand-in. */
  constructor(canvas, make) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.make = make;
    this.list = [];
    this.span = 0;
    this.quality = 1;
  }

  /** `w`, `h` in CSS pixels. `pixel` is the 3D Off form: a small canvas scaled up in hard squares. */
  size(w, h, dpr, pixel) {
    this.args = [w, h, dpr, pixel];
    this.pixel = Boolean(pixel);
    this.scale = this.pixel ? 1 / Math.max(2, Math.round(Math.min(w, h) / 210)) : Math.min(1.5, dpr || 1) * this.quality;
    this.w = this.canvas.width = Math.max(1, Math.ceil(w * this.scale));
    this.h = this.canvas.height = Math.max(1, Math.ceil(h * this.scale));
    this.cx = this.w / 2;
    this.cy = this.h * 0.42;
    this.reach = Math.min(this.w * 0.41, this.h * 0.335);
    this.backdrop();
    this.ctx.drawImage(this.back, 0, 0);
    if (this.pixel) this.pixelSprites(); else if (!this.sprites) this.bake();
  }

  coarser() {
    if (this.pixel || this.quality < 0.5) return;
    this.quality *= 0.75;
    this.size(...this.args);
  }

  backdrop() {
    const { w, h, pixel } = this, c = this.make(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
    const R = Math.hypot(w, h) * 0.55;
    for (let y = 0, q = 0; y < h; y++) for (let x = 0; x < w; x++, q += 4) {
      let v = Math.pow(1 - Math.min(1, Math.hypot(x - this.cx * 0.86, y - this.cy * 0.8) / R), 1.8);
      // Dithered, or so dark a slope shows as rings.
      if (pixel) v = Math.floor(v * 4 + (((x & 1) * 2) ^ ((y & 1) * 3)) / 4) / 4;
      const n = pixel ? 0 : Math.random() - 0.5;
      d[q] = 8 + v * 24 + n; d[q + 1] = 7 + v * 20 + n; d[q + 2] = 8 + v * 18 + n; d[q + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    this.back = c;
  }

  sprite(S, fill) {
    const c = this.make(S, S), g = c.getContext('2d'), img = g.createImageData(S, S);
    fill(img.data);
    g.putImageData(img, 0, 0);
    return c;
  }

  /** Every ball that can be drawn: two kinds, sixteen strengths of light, and out-of-focus ones for the loose ions. */
  bake() {
    const R = 72, S = Math.ceil(R * REACH * 2);
    this.sprites = TINT.map(tint => {
      const n = S * S, dif = new Float32Array(n * 3), ref = new Float32Array(n * 3), cover = new Float32Array(n), shade = new Float32Array(n);
      for (let p = 0; p < n; p++) {
        const x = ((p % S) + 0.5 - S / 2) / R, y = -(((p / S) | 0) + 0.5 - S / 2) / R, r = Math.hypot(x, y);
        cover[p] = clamp((1 - r) * R + 0.5, 0, 1);
        const far = Math.hypot(x - 0.09, y + 0.13);
        shade[p] = 0.78 * Math.pow(clamp((1.38 - far) / 0.42, 0, 1), 1.6);
        if (!cover[p]) continue;
        const e = Math.min(r, 0.999) / (r || 1), nx = x * e, ny = y * e;
        const [a, b] = lit(nx, ny, Math.sqrt(1 - nx * nx - ny * ny), tint);
        for (let c = 0; c < 3; c++) { dif[p * 3 + c] = a[c]; ref[p * 3 + c] = b[c]; }
      }
      const at = (p, c, level) => { const l = level / (LEVELS - 1); return film(dif[p * 3 + c] * (0.05 + 1.0 * l) + ref[p * 3 + c] * (0.1 + 0.9 * l)); };
      const sharp = Array.from({ length: LEVELS }, (_, level) => this.sprite(S, d => {
        for (let p = 0; p < n; p++) {
          const k = cover[p], a = k + shade[p] * (1 - k);
          if (!a) continue;
          for (let c = 0; c < 3; c++) d[p * 4 + c] = k ? at(p, c, level) * k / a : 0;
          d[p * 4 + 3] = a * 255;
        }
      }));
      const soft = Array.from({ length: BLURS }, (_, b) => {
        const light = [0.62, 0.42, 0.26][b], px = [];
        for (let c = 0; c < 4; c++) px.push(blur(Float32Array.from({ length: n }, (_, p) => cover[p] * (c < 3 ? at(p, c, light * (LEVELS - 1)) : 255)), S, Math.round(R * [0.05, 0.12, 0.2][b])));
        return this.sprite(S, d => { for (let p = 0; p < n; p++) { const a = px[3][p]; if (a < 0.5) continue; for (let c = 0; c < 3; c++) d[p * 4 + c] = px[c][p] * 255 / a; d[p * 4 + 3] = a; } });
      });
      return { sharp, soft };
    });
  }

  pixelSprites() {
    this.unit = Math.max(4, this.reach / 6.6);
    this.dots = PIXEL_RAMP.map((ramp, kind) => {
      const r = Math.max(2, Math.round(RADIUS[kind] * this.unit * 2) / 2), S = Math.ceil(r) * 2 + 2;
      return Array.from({ length: LEVELS }, (_, level) => this.sprite(S, d => {
        for (let p = 0; p < S * S; p++) {
          const x = ((p % S) + 0.5 - S / 2) / r, y = -(((p / S) | 0) + 0.5 - S / 2) / r, q = x * x + y * y;
          if (q > 1.05) continue;
          const z = Math.sqrt(Math.max(0, 1 - q)), k = Math.max(0, x * KEY[0] + y * KEY[1] + z * KEY[2]);
          const tone = q > 1 - 1.5 / r ? 1 : clamp(1 + Math.round(k * (1.2 + 2.9 * level / (LEVELS - 1))), 1, 5);
          const c = ramp[q > 1 - 1.5 / r && k < 0.35 ? 0 : tone];
          d.set([c[0], c[1], c[2], 255], p * 4);
        }
      }));
    });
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
    const { ctx, list } = this;
    list.length = 0;
    model.turn();
    for (let s = 0; s < SITES; s++) {
      if (!model.occ[s]) continue;
      const n = model.contacts(s);
      if (n === 6) continue;
      const p = model.place(s), o = model.world(...model.outward(s)), q = this.project(p);
      // A face takes the light it is turned to, so the crystal reads as a block and not as a heap of balls.
      const l = 0.17 + 0.83 * Math.pow(clamp(o[0] * KEY[0] + o[1] * KEY[1] + o[2] * KEY[2] + 0.3, 0, 1.3) / 1.3, 0.9);
      list.push({ z: p[2], x: q[0], y: q[1], r: RADIUS[KIND[s]] * q[2], kind: KIND[s], level: Math.round(l * (LEVELS - 1)), soft: -1, s });
    }
    for (const f of model.free) {
      const q = this.project([f.x, f.y, f.z]), far = Math.abs(f.z) + (f.z < 0 ? 0.6 : 0);
      const soft = f.to >= 0 || f.rest > 0.7 || far < 1.3 ? -1 : far < 2.6 ? 0 : far < 4 ? 1 : 2;
      list.push({ z: f.z, x: q[0], y: q[1], r: RADIUS[f.kind] * q[2], kind: f.kind, level: Math.round((LEVELS - 1) * clamp(0.5 + f.z * 0.06, 0.2, 0.75)), soft, s: -1 });
    }
    list.sort((a, b) => a.z - b.z);
    ctx.imageSmoothingEnabled = !this.pixel;
    ctx.drawImage(this.back, 0, 0, this.w, this.h);
    for (const b of list) {
      if (this.pixel) {
        const c = this.dots[b.kind][b.level];
        ctx.drawImage(c, Math.round(b.x - c.width / 2), Math.round(b.y - c.height / 2), c.width, c.height);
      } else {
        const set = this.sprites[b.kind], c = b.soft < 0 ? set.sharp[b.level] : set.soft[b.soft], e = b.r * REACH;
        ctx.drawImage(c, b.x - e, b.y - e, e * 2, e * 2);
      }
    }
  }

  /** Rubbing at (x, y) in CSS pixels heats the ions on the near side under the finger. */
  rub(model, x, y, amount) {
    const px = x * this.scale, py = y * this.scale, r = Math.max(this.unit * 2.1, 30 * this.scale);
    for (const b of this.list) {
      if (b.s < 0 || !model.occ[b.s]) continue;
      const d = Math.hypot(b.x - px, b.y - py) / r;
      if (d < 1 && b.z > -0.5) model.heat[b.s] = Math.min(1.25, model.heat[b.s] + amount * (1 - d * d));
    }
  }
}

function blur(src, S, r) {
  let a = src;
  for (let pass = 0; pass < 2; pass++) for (const [step, line] of [[1, S], [S, 1]]) {
    const out = new Float32Array(a.length);
    for (let l = 0; l < S; l++) {
      let sum = 0;
      for (let i = -r; i < S; i++) {
        if (i + r < S) sum += a[l * line + (i + r) * step];
        if (i - r - 1 >= 0) sum -= a[l * line + (i - r - 1) * step];
        if (i >= 0) out[l * line + i * step] = sum / (2 * r + 1);
      }
    }
    a = out;
  }
  return a;
}

/* ----------------------------------------------------------------- worker */

/** How far a load moves the crystal on for a player who has motion turned off: it is grown unseen and shown still. */
const STILL_SECONDS = 4;

if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
  const model = new Crystal();
  let painter = null, still = false, on = false, stopAt = 0, last = 0, queued = false, slow = 0, hand = null;
  const next = self.requestAnimationFrame ? fn => self.requestAnimationFrame(fn) : fn => setTimeout(() => fn(performance.now()), 16);

  const paint = dt => { painter.frame(model, dt); painter.draw(model); };
  const grow = seconds => { for (let t = 0; t < seconds; t += 1 / 30) model.step(1 / 30); };

  const tick = () => {
    queued = false;
    if (!painter || still) return;
    const t0 = performance.now();
    if (!on && t0 > stopAt) return;
    const dt = Math.min(0.05, Math.max(0.001, (t0 - last) / 1000));
    last = t0;
    if (hand?.down) painter.rub(model, hand.x, hand.y, dt * 1.5);
    model.step(dt / 2); model.step(dt / 2);
    paint(dt);
    // A slow machine gets a coarser picture, so the load it is waiting for keeps the processor.
    slow = performance.now() - t0 > 11 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 12) { slow = 0; painter.coarser(); }
    ask();
  };
  const ask = () => { if (!queued) { queued = true; next(tick); } };

  const start = () => {
    if (model.full) model.reset();
    if (still) { grow(STILL_SECONDS); paint(9); } else { last = performance.now(); ask(); }
  };

  self.onmessage = ({ data: m }) => {
    if (m.type === 'init') {
      painter = new Painter(m.canvas, (w, h) => new OffscreenCanvas(w, h));
      still = m.still;
      on = m.on;
      painter.size(m.w, m.h, m.dpr, m.pixel);
      model.load(m.saved);
      painter.frame(model, 9);
      model.fill();
      if (on) start();
      paint(0.016);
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
      if (on) start();
      // Keeps moving while the screen fades out.
      else { stopAt = performance.now() + 260; self.postMessage(model.save()); }
    } else if (m.type === 'rub' && !still) {
      if (hand && m.move) painter.rub(model, m.x, m.y, Math.min(0.55, Math.hypot(m.x - hand.x, m.y - hand.y) * painter.scale / painter.reach * 2.2));
      hand = { x: m.x, y: m.y, down: m.down };
    }
  };
}
