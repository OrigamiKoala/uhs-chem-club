/**
 * journey.js — the landing page's picture: a night sky whose stars move to the pointer's touch, and the Avalon's flight through six scenes as the
 * page is scrolled. Everything is made here in code; nothing is downloaded. It touches no page, only a canvas, so it runs in a worker
 * (worker.js) and keeps moving while the game's own files arrive.
 *
 * The clock is `p`, 0 to 6, a whole number at each resting scene (pace.js). Where everything is depends only on `p` and the time, so
 * scrolling back plays it backwards.
 */
import { M4, clamp, mix, smooth, add3, sub3, mix3, cross, dot, norm, len, rng, track, program, target } from './gl.js';
import * as S from './shaders.js';
import { GLYPHS, KERN } from './glyphs.js';
import { MAST_LAMP, NAV_LAMP } from '../shared/avalon-shape.js';
import { buildShip, buildPerson, posePerson, buildShape, shardMesh, groundAt, GATE, NOZZLES, NAMEPLATE, SOLID_STRIDE, PERSON_PARTS } from './build.js';
import { LAST, follow } from './pace.js';

const PI = Math.PI, HP = PI / 2;
/** Where each scene stands in the world. */
const O2 = [0, -24, 170], O3 = [0, 12, 300], O4 = [0, -20, 440], O5 = [0, -10, 650], O6 = [0, 104, 1080];

/** One phrase a scene: its lines on a wide screen and an upright one, where it sits (-1 to 1 across and up), and its side. */
export const PHRASES = {
  2: { wide: ['EXPLORE', 'THE MYSTERIES'], at: [.9, -.6], side: 1 },
  3: { wide: ['LEARN', 'CHEMISTRY'], at: [-.9, .46], side: -1 },
  4: { wide: ['DISMANTLE', 'THE GUARDIANS'], at: [.9, -.6], side: 1 },
  5: { wide: ['PRACTICE WHAT', 'YOU LEARN'], at: [.9, -.74], side: 1 }
};

/* ---- p, eye x y z, looking at x y z, angle of view, roll */
const CAMERA = track([
  [0, -34, 4, 34, -31, 10, -70, 45, 0],
  [.55, -34, 4, 31, -14, 7, -60, 45, .02],
  [.8, -35, 4, 24, -2, 3, -16, 42, .05],
  [1, -37, 5.2, 13, 0, 1.6, -1.6, 40, 0],
  [1.35, -27, 9, 38, 2, 2, 66, 46, -.08],
  [1.7, -12, -8, 128, 3, -14, 196, 46, .05],
  [2, O2[0] - 1.9, O2[1] + 1.7, O2[2] - 7.2, O2[0] - 2.1, O2[1] + 5.9, O2[2] + 26, 45, 0],
  [2.35, 2, -14, 205, 4, 4, 262, 46, .06],
  [2.7, 30, 26, 312, 0, 13, 299, 42, -.05],
  [3, 20.5, 22.5, 301.9, 0, 17.1, 298.4, 41, 0],
  [3.35, 30, 24, 322, 0, 12, 350, 44, .07],
  [3.7, 12, -2, 404, -3, -9, 455, 46, -.05],
  [4, O4[0] - 2.3, O4[1] + 1.5, O4[2] - 7, O4[0] - 2.4, O4[1] + 7.4, O4[2] + 24, 47, 0],
  [4.4, -20, 0, 520, 2, 0, 600, 46, .07],
  [4.75, -16, 3, 626, 0, -2, 652, 44, .04],
  [5, O5[0] - 6.8, O5[1] + 2.1, O5[2] - 8.2, O5[0] + 1.6, O5[1] + 5.9, O5[2] + 9, 48, 0],
  [5.4, -10, 16, 672, 4, 18, 800, 46, -.05],
  [6, 0, 16, 742, 0, 27, 1000, 45, 0]
]);
/* ---- p, x y z, yaw, pitch, roll */
const SHIP = track([
  [0, 300, 150, -1500, -.22, .06, 0],
  [.26, 110, 56, -520, -.24, .06, .1],
  [.46, 26, 12, -120, -.24, .06, .3],
  [.64, 5, 3, -42, -.12, .04, .22],
  [.84, .5, .5, -8, -.03, .01, .05],
  [1, 0, 0, 0, 0, 0, 0],
  [1.4, 6, 2, 84, -.3, .12, -.25],
  [1.75, 20, 2, 190, -1.0, .1, -.2],
  [2, 13, 9, 247, -HP, .02, 0],
  [2.45, 5, 10, 262, -.7, -.12, .3],
  [2.8, 0, 12, 296, -.05, 0, .05],
  [3, ...O3, 0, 0, 0],
  [3.2, 0, 13, 306, 0, -.05, 0],
  [3.6, 14, 16, 404, -.35, .12, -.35],
  [4, 15.5, 1.5, 476, -2.05, .1, .1],
  [4.4, 8, 14, 560, -.5, -.15, .35],
  [4.75, 22, 16, 660, -.9, 0, -.2],
  [5, 12, 15, 688, -HP + .25, 0, -.14],
  [5.45, 0, 10, 740, -.1, -.06, .18],
  [6, 0, -3.6, 828, 0, -.1, 0]
]);
/* ---- p, sky colours 9, light from 3, its colour 3, light above 3, light below 3, haze colour 3, haze */
const MOOD = track([
  [0, .03, .05, .17, .10, .10, .42, .62, .36, .14, -.5, .75, .45, 2.0, 1.72, 1.4, .07, .09, .17, .025, .02, .03, .01, .012, .02, .0006],
  [1, .025, .06, .17, .07, .14, .42, .6, .36, .15, -.45, .8, .5, 2.0, 1.72, 1.4, .08, .11, .22, .035, .028, .035, .01, .012, .02, .0006],
  [2, .018, .05, .085, .06, .2, .23, .5, .42, .24, .5, .6, .35, .95, 1.1, 1.1, .12, .19, .25, .03, .04, .05, .016, .04, .055, .0085],
  [3, .05, .035, .085, .22, .13, .2, .7, .42, .17, .45, .8, .4, 1.15, .95, .85, .10, .11, .17, .05, .035, .03, .02, .015, .02, .001],
  [4, .08, .016, .03, .36, .05, .05, .75, .25, .07, .55, .75, -.25, 1.7, 1.15, .9, .17, .12, .16, .1, .035, .02, .035, .009, .011, .0055],
  [5, .03, .038, .12, .12, .12, .34, .62, .42, .2, -.4, .7, -.5, 1.5, 1.35, 1.25, .11, .13, .22, .05, .04, .04, .012, .014, .03, .002],
  [6, .045, .035, .12, .22, .12, .34, .8, .5, .2, -.3, .7, -.6, 1.3, 1.1, .95, .16, .13, .22, .1, .07, .05, .01, .01, .02, .0003]
]);

/* ------------------------------------------------------------ letters */

/** Lines of capitals as small triangles: point 2, middle 2, place along the line 1. Centred on the origin; the foot of the last line is y 0. */
function letters(lines, spacing, side, size) {
  const out = [], width = l => { let x = 0; [...l].forEach((c, i) => { x += c === ' ' ? .3 : GLYPHS[c][0] / 1000; if (i < l.length - 1) x += spacing + (KERN[c + l[i + 1]] ?? 0) / 1000; }); return x; };
  const ws = lines.map(width), W = Math.max(...ws);
  lines.forEach((l, n) => {
    let x = side < 0 ? -W / 2 : side > 0 ? W / 2 - ws[n] : -ws[n] / 2;
    const y0 = (lines.length - 1 - n) * 1.02;
    [...l].forEach((ch, i) => {
      if (ch !== ' ') {
        const [, pts, idx] = GLYPHS[ch], P = k => [x + pts[k * 2] / 1000, y0 + pts[k * 2 + 1] / 1000];
        const cut = (a, b, c) => {
          const e = [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1]), Math.hypot(a[0] - c[0], a[1] - c[1])], m = Math.max(...e);
          if (m > size) { if (m === e[0]) { const h = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; cut(a, h, c); cut(h, b, c); return; } if (m === e[1]) return cut(b, c, a); return cut(c, a, b); }
          const mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3;
          for (const q of [a, b, c]) out.push(q[0], q[1], mx, my, clamp(q[0] / W + .5));
        };
        for (let k = 0; k < idx.length; k += 3) cut(P(idx[k]), P(idx[k + 1]), P(idx[k + 2]));
      }
      x += (ch === ' ' ? .3 : GLYPHS[ch][0] / 1000) + spacing + (KERN[ch + l[i + 1]] ?? 0) / 1000;
    });
  });
  return { data: new Float32Array(out), W };
}

/* ------------------------------------------------------------ the journey */

export class Journey {
  /** @param {HTMLCanvasElement|OffscreenCanvas} canvas  @param {{ small?: boolean, still?: boolean }} o  small: a phone; still: less motion was asked for */
  constructor(canvas, o = {}) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no WebGL 2');
    this.canvas = canvas; this.gl = gl; this.small = Boolean(o.small); this.still = Boolean(o.still);
    this.t = 40; this.p = 0; this.to = 0; this.age = 0; this.words = 1; this.wordsTo = 1; this.flat = 0; this.quality = 1; this.slow = 0; this.veil = 0; this.shown = 0;
    this.pointer = [0, 0]; this.lean = [0, 0]; this.touch = [0, 0]; this.aim = [0, 0]; this.hold = 0; this.held = false; this.tap = [0, 0, 9]; this.fly = [0, 0, 0]; this.last = null; this.stage = 0;
    this.word = { x: 0, y: 0, em: .3, gap: .18 };
    const q = this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.qv = this.vao([[q, 0, [[0, 2, 0]]]]);
    const P = (vs, fs, a) => program(gl, vs, fs, a);
    this.pr = {
      sky: P(S.QUAD_VS, S.SKY_FS, ['aQ']), up: P(S.QUAD_VS, S.SKY_UP_FS, ['aQ']), star: P(S.STAR_VS, S.STAR_FS, ['aS', 'aT', 'aO']), word: P(S.WORD_VS, S.WORD_FS, ['aP', 'aM', 'aK']),
      stir: program(gl, S.STIR_VS, S.NONE_FS, ['aS', 'aT', 'aO'], 'oO')
    };
    this.makeNoise(); this.makeStars();
  }

  vao(sets, index) {
    const gl = this.gl, v = gl.createVertexArray();
    gl.bindVertexArray(v);
    for (const [buf, stride, attrs, div] of sets) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      for (const [loc, n, off, bytes] of attrs) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, n, bytes ? gl.UNSIGNED_BYTE : gl.FLOAT, Boolean(bytes), stride, off); if (div) gl.vertexAttribDivisor(loc, 1); }
    }
    if (index) gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    gl.bindVertexArray(null);
    return v;
  }
  buffer(data) { const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }

  makeNoise() {
    const gl = this.gl, r = rng(5), d = new Uint8Array(32 ** 3);
    for (let i = 0; i < d.length; i++) d[i] = r() * 256;
    this.noise = gl.createTexture();
    gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_3D, this.noise);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.R8, 32, 32, 32, 0, gl.RED, gl.UNSIGNED_BYTE, d);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_3D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, k, gl.REPEAT);
    gl.activeTexture(gl.TEXTURE0);
  }

  /** The far stars (crowded along the galaxy's band) and the near dust. */
  makeStars() {
    const r = rng(11), far = this.small ? 30000 : 70000, dust = this.small ? 500 : 1100, d = new Float32Array((far + dust) * 8), bn = norm([.34, .8, .5]);
    const TINT = [[1, .62, .38], [1, .8, .56], [1, .93, .82], [.88, .93, 1], [.68, .8, 1]];
    for (let i = 0; i < far + dust; i++) {
      const near = i >= far; let v;
      if (near) v = [r(), r(), r()]; else do { v = [r() * 2 - 1, r() * 2 - 1, r() * 2 - 1]; const l = len(v); if (l > 1 || l < .05) { v = null; continue; } v = v.map(q => q / l); if (r() > .28 + .72 * Math.exp(-((dot(v, bn) / .3) ** 2))) v = null; } while (!v);
      const m = r() ** 22, c = TINT[Math.floor(r() * 5)], b = near ? .5 : .2 + .85 * r() ** 3 + m * 1.8;
      d.set([...v, near ? 1 : 0, c[0] * b, c[1] * b, c[2] * b, near ? .8 : .56 + r() * .4 + m * 2.5], i * 8);
    }
    // Where each has been drawn to is kept in two buffers: read from one while the next moment is written to the other.
    const gl = this.gl, n = far + dust, at = this.buffer(d), drawn = [0, 1].map(() => this.buffer(new Float32Array(n * 4)));
    this.stars = { n, now: 0, vao: drawn.map(b => this.vao([[at, 32, [[0, 4, 0], [1, 4, 16]]], [b, 16, [[2, 4, 0]]]])), into: drawn.map(b => { const x = gl.createTransformFeedback(); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, x); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, b); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); return x; }) };
  }

  /** The rest, a piece a frame, once the sky and the name are up. */
  build() {
    const gl = this.gl, st = this.stage++, N = this.small ? 11000 : 26000;
    if (st === 0) {
      this.pr.solid = program(gl, S.SOLID_VS, S.SOLID_FS, ['aP', 'aN', 'aC', 'aI', 'aM']);
      this.pr.swarm = program(gl, S.SWARM_VS, S.SWARM_FS, ['aV', 'aVn', 'a0', 'a1', 'a2', 'b0', 'b1', 'b2']);
      this.pr.glow = program(gl, S.GLOW_VS, S.GLOW_FS, ['aQ', 'g0', 'g1', 'g2']);
      this.pr.veil = program(gl, S.QUAD_VS, S.VEIL_FS, ['aQ']);
      this.shape = {};
    } else if (st === 1 || st === 2) {
      const d = st === 1 ? buildShip() : buildPerson(), a = [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 1, 40], [4, 3, 44]];
      this[st === 1 ? 'ship' : 'person'] = { n: d.length / SOLID_STRIDE, vao: this.vao([[this.buffer(d), SOLID_STRIDE * 4, a]]) };
    } else if (st < 9) this.shape[st - 2] = this.buffer(buildShape(st - 2, N, this.asp < 1));
    else if (st === 9) {
      const shard = this.buffer(shardMesh());
      this.swarm = {};
      for (let k = 1; k < LAST; k++) this.swarm[k] = this.vao([[shard, 24, [[0, 3, 0], [1, 3, 12]]], [this.shape[k], 36, [[2, 4, 0], [3, 4, 16], [4, 4, 32, 1]], 1], [this.shape[k + 1], 36, [[5, 4, 0], [6, 4, 16], [7, 4, 32, 1]], 1]]);
      this.N = N;
      this.glowData = new Float32Array(12 * 200); this.glowBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.glowBuf); gl.bufferData(gl.ARRAY_BUFFER, this.glowData.byteLength, gl.DYNAMIC_DRAW);
      this.glowVao = this.vao([[this.quad, 0, [[0, 2, 0]]], [this.glowBuf, 48, [[1, 4, 0], [2, 4, 16], [3, 4, 32]], 1]]);
      this.phrases();
    } else this.built = true;
  }

  /* ---- what the page tells it */

  /** The size of the glass in CSS pixels, and where the name goes on it: its middle, its em and the gap between letters. tag: the tagline's box. */
  size(w, h, dpr, word, tag) {
    this.w = Math.max(1, w); this.h = Math.max(1, h); this.dpr = dpr;
    if (word) this.word = { x: (word.x - w / 2) / (h / 2), y: (h / 2 - word.y) / (h / 2), em: word.em / (h / 2), gap: word.gap };
    if (tag) this.tag = [(tag.x - w / 2) / (h / 2), (h / 2 - tag.y) / (h / 2), tag.w / h, tag.h / h];
    this.resize();
  }
  resize() {
    const gl = this.gl, k = Math.min(this.dpr, this.small ? 1.75 : 1.5) * this.quality, W = Math.round(this.w * k), H = Math.round(this.h * k);
    this.asp = this.w / this.h; this.px = 2 / this.h;
    if (this.canvas.width !== W || this.canvas.height !== H || !this.skyT) {
      this.canvas.width = W; this.canvas.height = H;
      const c = Math.min(this.small ? 300 : 560, W / 2.5) / W;
      this.skyT?.free(); this.skyT = target(gl, Math.max(2, Math.round(W * c)), Math.max(2, Math.round(H * c)), gl.LINEAR, gl.RGBA8);
    }
    if (this.name?.gap !== this.word.gap) { const l = letters(['AVALON'], this.word.gap, 0, .075); this.name = { ...this.wordBuffer(l), gap: this.word.gap }; }
    if (this.phrase && this.phraseTall !== this.asp < 1) this.phrases();
  }
  wordBuffer(l) { return { n: l.data.length / 5, W: l.W, vao: this.vao([[this.buffer(l.data), 20, [[0, 2, 0], [1, 2, 8], [2, 1, 16]]]]) }; }
  phrases() { const tall = this.phraseTall = this.asp < 1; this.phrase = {}; for (const k in PHRASES) this.phrase[k] = this.wordBuffer(letters(PHRASES[k].wide, .07, tall ? 0 : PHRASES[k].side, .1)); }

  /** The pointer, 0 to 1 across and down. jump: it was put down here, not moved here. */
  stir(x, y, jump) {
    const a = this.asp ?? 1; this.pointer = [x * 2 - 1, 1 - y * 2]; this.aim = [this.pointer[0] * a, this.pointer[1]];
    if (jump || !this.held && this.hold < .05) this.touch = [...this.aim];
    if (jump) this.tap = [...this.aim, 0];
    this.held = true;
  }
  /** The finger was lifted, or the pointer left the page. */
  letGo() { this.held = false; }

  /* ---- a frame */

  frame(now) {
    if (!this.w) return;
    const dt = this.last === null ? 1 / 60 : Math.min(.05, Math.max(.001, (now - this.last) / 1000));
    this.pace(now); this.last = now; this.age += dt;
    if (!this.still) this.t += dt;
    if (!this.pr.sky.ready() || !this.pr.up.ready() || !this.pr.word.ready() || !this.pr.star.ready()) return false;
    if (this.age > .1 && !this.built) this.build();
    if (this.still) { // No flight: a scene gives way to the next through the dark.
      const k = Math.round(this.to);
      if (k !== this.p) { this.veil = Math.min(1, this.veil + dt * 3.5); if (this.veil === 1) this.p = k; } else this.veil = Math.max(0, this.veil - dt * 3.5);
    } else this.p = follow(this.p, this.to, dt);
    if (!this.built || !this.everything()) this.p = Math.min(this.p, .02);
    this.words += clamp(this.wordsTo - this.words, -dt * 1.6, dt * 1.6);
    this.shown = Math.min(1, this.shown + dt * 1.1);
    this.lean = [mix(this.lean[0], this.still ? 0 : this.pointer[0], 1 - Math.exp(-dt * 3)), mix(this.lean[1], this.still ? 0 : this.pointer[1], 1 - Math.exp(-dt * 3))];
    this.place(dt); this.drift(dt); this.draw();
    return true;
  }
  everything() { return ['solid', 'swarm', 'glow', 'veil'].every(k => this.pr[k].ready()); }

  /** Too slow for this machine: a smaller picture, not a slower one. */
  pace(now) {
    if (this.last === null || !this.built) return;
    const ms = now - this.last; if (ms > 250) return;
    this.slow = this.slow * .97 + (ms > 21 ? .03 : 0);
    if (this.slow > .55 && this.quality > .5 && now - (this.paced ?? 0) > 1500) { this.quality *= .82; this.slow = 0; this.paced = now; this.resize(); }
  }

  /** Where the camera, the ship and its lights are. */
  place(dt) {
    const p = this.p, t = this.t, C = CAMERA(p), H = SHIP(p), rest = 1 - smooth(.02, .35, Math.abs(p - Math.round(p))), tall = smooth(1.25, .55, this.asp);
    this.rest = rest;
    const bob = (p > .5 ? 1 : 0) * (.4 + .6 * rest);
    const ship = [H[0] + Math.sin(t * .43) * .35 * bob, H[1] + Math.sin(t * .61) * .4 * bob, H[2] + Math.sin(t * .37) * .4 * bob];
    this.heading = [Math.sin(H[3]) * Math.cos(H[4]), -Math.sin(H[4]), Math.cos(H[3]) * Math.cos(H[4])];
    this.shipAt = ship; this.shipM = M4.trs(ship, H[3], H[4] + Math.sin(t * .5) * .012 * bob, H[5] + Math.sin(t * .39) * .022 * bob);
    let eye = [C[0], C[1], C[2]], at = [C[3], C[4], C[5]], f = norm(sub3(at, eye));
    if (p > .5 && p < 3.2 && Math.abs(p - 2) > .5) { const d = sub3(ship, [H[0], H[1], H[2]]), k = p > 1.5 ? rest : 1; eye = add3(eye, d, k); at = add3(at, d, k); }
    // Between scenes the camera keeps its eye on the ship.
    if (p > 1 && p < 5.7) at = mix3(at, ship, .8 * smooth(.1, .4, Math.abs(p - Math.round(p))) * (1 - smooth(5.45, 5.7, p)));
    // An upright screen is narrow: stand further back, and look so that the subject sits under the words.
    let tan = Math.tan(C[6] * PI / 360); const wide = tan * this.asp, need = Math.tan(C[6] * PI / 360) * mix(1.05, 1.0, rest);
    const back = tall * [0, .55, .22, .42, .3, .35, .0][Math.round(p)];
    if (wide < need) tan = Math.min(mix(tan, need / this.asp, .52), 1.0);
    let x = norm(cross(f, [0, 1, 0])), y = cross(x, f);
    const D = len(sub3(at, eye)), sway = this.still ? 0 : 1, k = Math.min(D, 60) * (p < .5 ? .012 : .035);
    eye = add3(add3(add3(eye, [f[0], Math.min(0, f[1]), f[2]], -Math.min(D, 40) * back), x, (this.lean[0] + Math.sin(t * .17) * .4 * sway) * k), y, (this.lean[1] * .6 + Math.sin(t * .23) * .3 * sway) * k);
    f = norm(sub3(at, eye)); x = norm(cross(f, [0, 1, 0])); y = cross(x, f);
    const R = C[7], x2 = add3(x.map(q => q * Math.cos(R)), y, Math.sin(R)), y2 = add3(y.map(q => q * Math.cos(R)), x, -Math.sin(R));
    this.eye = eye; this.X = x2; this.Y = y2; this.F = f; this.tan = tan;
    this.cam = new Float32Array([...x2, ...y2, -f[0], -f[1], -f[2]]);
    this.VP0 = this.VP; this.eye0 = this.eyeL ?? eye; this.eyeL = eye;
    this.VP = M4.mul(M4.persp(tan, this.asp, .25, 2600), M4.view(eye, x2, y2, [-f[0], -f[1], -f[2]])); this.VP0 ??= this.VP;
    const v = p < 1.4 || p > 5.5 ? 26 : 5;
    if (!this.still) this.fly = add3(this.fly, this.heading, -v * dt);
    this.mood = MOOD(p);
    this.pt = [0, 0, 0]; this.ptC = [0, 0, 0]; this.glows = 0;
    if (this.built) this.scene(dt);
  }

  glow(a, b, r0, r1, c, kind = 0) { if (this.glows < 200) this.glowData.set([...a, r0, ...b, r1, ...c, kind], 12 * this.glows++); }
  light(at, c) { this.pt = at; this.ptC = c; }

  /** Everything that lives in the scenes: the person, the panels, the shards' bones, the lights. */
  scene() {
    const p = this.p, t = this.t, k = Math.round(p), near = Math.abs(p - k), SM = this.shipM, on = (c, a, b) => 1 - smooth(a, b, Math.abs(p - c));
    const HS = add3([0, 0, 0], this.heading);
    // Engines and lamps.
    const thrust = p < .9 ? 1 : mix(.42, 1, smooth(.03, .3, near)) * (p > 5.5 ? 1.3 : 1), fl = 1 + .08 * Math.sin(t * 31) + .06 * Math.sin(t * 47);
    for (const n of NOZZLES) {
      const a = M4.at(SM, n), L = (5 + 13 * thrust) * fl, b = add3(a, HS, -L);
      this.glow(a, b, 1.05, .25, [2.0 * thrust, .92 * thrust, .34 * thrust], 1); this.glow(a, add3(a, HS, -L * .4), .6, .15, [1.5, 1.25, .9], 1); this.glow(a, a, 2.1, 2.1, [.75 * thrust, .34 * thrust, .12 * thrust]);
    }
    const blink = Math.max(0, Math.sin(t * 2.2)) ** 6;
    const [nx, ny, nz] = NAV_LAMP, lamp = (q, r, c) => { const a = M4.at(SM, q); this.glow(a, a, r, r, c); };
    lamp([-nx, ny, nz], .5, [1.2, .16, .1]); lamp([nx, ny, nz], .5, [.3, .85, .2]); lamp(MAST_LAMP, .7, [1.4 * blink, .3 * blink, .15 * blink]);
    // Far away it is one more star, brightening.
    const far = len(sub3(this.shipAt, this.eye)), star = smooth(90, 420, far) * smooth(.004, .06, p);
    if (star > 0 && p < 1) this.glow(this.shipAt, this.shipAt, far * .03, far * .03, [1.5 * star, 1.15 * star, .75 * star]);

    this.partsM = new Float32Array(14 * 16);
    const open = this.open = on(3, .1, .42), lift = i => { const e = clamp(open * 1.45 - i * .12); return e * e * (3 - 2 * e); };
    const hover = i => Math.sin(t * .7 + i * 1.9) * .16 * open;
    const panel = [[0, 0, 0], [-1.5, 5.6, -5.2, -.16, .1], [-1.5, 6.1, 5.2, .16, .08], [2.6, -4.2, -6.8, 0, -.5], [3, -4.6, 4.6, 0, -.5]];
    for (let i = 0; i < 5; i++) {
      const e = i ? lift(i - 1) : 0, q = panel[i], c = [0, i < 3 ? 4.5 : 1.5, i % 2 ? -7.2 : -1.8]; // each panel turns about its own middle
      const m = i ? M4.mul(M4.trs(add3(c, [q[0] * e, q[1] * e + hover(i), q[2] * e]), 0, q[3] * e, q[4] * e), M4.trs(c.map(v => -v))) : M4.trs([0, 0, 0]);
      this.partsM.set(M4.mul(SM, m), i * 16);
    }

    /* the person */
    const q = { armL: [.1, .12, .25], armR: [.1, .12, .25], legL: [.04, .06], legR: [-.04, .06], up: Math.sin(t * 1.7) * .004 }; let root = M4.trs([0, 0, 0]), see = 0, toStar = this.shipAt;
    const bones = kind => { const B = new Float32Array(192), I = M4.trs(kind === 2 ? O2 : kind === 3 ? [0, 0, 0] : kind === 4 ? add3(O4, [-2.5, 0, 34]) : kind === 5 ? O5 : kind === 6 ? O6 : [0, 0, 60], 0, 0, 0); const put = (i, m) => { for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) B[i * 12 + r * 4 + c] = m[c * 4 + r]; }; for (let i = 0; i < 16; i++) put(i, I); this.bonesOf(kind, put, I, SM); return B; };
    if (k === 2) {
      see = on(2, .2, .36); const z = p < 2 ? -5.5 * smooth(2, 1.78, p) : 7 * smooth(2.02, 2.3, p), st = z * 3.3, go = smooth(.02, .1, near);
      root = M4.trs([O2[0] + .12 * Math.sin(z * .3), O2[1] + groundAt(0, z) + .02, O2[2] + z], -.1, 0, 0);
      const s = Math.sin(st), c = Math.cos(st);
      Object.assign(q, { legL: [.05 + go * s * .5, .08 + go * Math.max(0, c) * .8], legR: [-.09 - go * s * .5, .1 + go * Math.max(0, -c) * .8], armL: [-go * s * .4 + .08, .14, .3], armR: [1.62 + .05 * Math.sin(t * .9), .42, .42, 0, .3], look: -.12 + .22 * Math.sin(t * .37) * (1 - go), nod: -.2, lean: .03 + go * .06, up: q.up - go * .03 * Math.abs(s) });
    } else if (k === 3) {
      see = on(3, .16, .3); const w = this.react;
      root = M4.mul(SM, M4.trs([0, .05, -6.9], 0, 0, 0, 2));
      const lift2 = .25 * Math.sin(t * .8) + (w?.burst ?? 0) * .5;
      Object.assign(q, { armL: [1.75 + lift2, .34, .5 - .2 * lift2, 0, -.3], armR: [1.55 - lift2 * .5 + .1 * Math.sin(t * 1.1), .36, .6, 0, -.3], nod: -.42, look: .1 * Math.sin(t * .6), lean: .02, legL: [.12, .1], legR: [-.14, .1] });
    } else if (k === 4) {
      see = on(4, .2, .36); const sh = this.shot ?? 1, rec = Math.exp(-sh * 7), side = Math.sin(t * .55) * .55;
      root = M4.trs([O4[0] + side, O4[1], O4[2]], -.02);
      const st = Math.cos(t * .55) * .3;
      Object.assign(q, { armR: [1.5 + rec * .35, -.12, .08 + rec * .35, 0, 0], armL: [1.42 + rec * .3, -.34, .42 + rec * .2, 0, 0], twist: -.1, lean: .1 - rec * .1, nod: -.24, legL: [.5 + st * .2, .55, .2], legR: [-.42 + st * .2, .3, .2], up: -.09 + q.up });
    } else if (k === 5) {
      see = on(5, .2, .36); const T = this.tile ?? { a: 0, y: 6, f: 1 }, reach = .5 + .5 * Math.exp(-T.f * 2.5), el = Math.atan2(T.y - 1.4, 16);
      this.turn = mix(this.turn ?? 0, T.a, .06);
      root = M4.trs(O5, this.turn, 0, 0, 1.12);
      const r = T.right, up = 1.45 + el, down = .35;
      Object.assign(q, { armR: [mix(down, up, r ? reach : .15), .2, r ? .15 : .7], armL: [mix(down, up, r ? .15 : reach), .2, r ? .7 : .15], nod: -el * .8, twist: (r ? 1 : -1) * .16 * reach, legL: [.16, .12, .12], legR: [-.14, .12, .12] });
    } else if (k === 6) {
      see = smooth(5.62, 5.85, p); root = M4.mul(SM, M4.trs([0, 5.98, -9.2], 0, 0, 0, 2.2));
      Object.assign(q, { armL: [-.12, .5, 1.25, .5], armR: [-.12, .5, 1.25, .5], nod: -.12, legL: [.06, .04, .13], legR: [-.02, .04, .13] });
    }
    this.see = see; this.personM = posePerson(root, q); this.toStar = toStar;
    const hand = i => M4.at(this.personM.subarray(i * 16, i * 16 + 16), [0, -.13, .02]);

    /* the shards */
    const seg = clamp(Math.floor(p), 1, LAST - 1);
    this.seg = seg; this.u = p - seg; this.kA = seg; this.kB = seg + 1; this.hits = new Float32Array(20);
    this.motion = { t, p, hand };
    this.bA = bones(seg); this.bB = bones(seg + 1);

    /* lights */
    if (k === 2) {
      const L = add3(hand(7), [0, -.22, 0]), G = add3(O2, GATE), v = see, breathe = .8 + .2 * Math.sin(t * .8);
      this.glow(L, L, .16, .16, [2.2 * v, 1.5 * v, .7 * v]); this.glow(L, L, 1.5, 1.5, [.5 * v, .28 * v, .1 * v]); this.glow(hand(7), L, .012, .012, [.5 * v, .4 * v, .3 * v], .2);
      const b = on(2, .1, .4) * breathe; this.glow(G, G, 15, 15, [.28 * b, .24 * b, .22 * b]); this.glow(add3(G, [0, 0, 2]), add3(G, [0, 0, 2]), 4.5, 4.5, [.6 * b, .45 * b, .25 * b]);
      const a = M4.at(SM, [0, -1.3, 4]), aim = add3(O2, [13 + Math.sin(t * .4) * 5, .3, 33 + Math.cos(t * .31) * 5]), s = on(2, .06, .3);
      this.glow(a, add3(a, sub3(aim, a), 1.1), .4, 6.5, [1.5 * s, 1.6 * s, 1.35 * s], 2); this.glow(aim, aim, 7, 7, [.12 * s, .14 * s, .12 * s]); this.glow(a, a, 1.6, 1.6, [1 * s, 1 * s, .85 * s]);
      const m = smooth(0, 1, v); this.light(add3(L, [0, .2, -.4]), [3.2 * m, 2 * m, .95 * m]);
    } else if (k === 3) {
      const b = this.react.burst, C = M4.at(SM, [0, 6.2, -3.4]);
      this.light(M4.at(SM, [3, 6.4, -3.4]), [(3.2 + 3.5 * b) * open, (2.3 + 2.2 * b) * open, (1.35 + 1 * b) * open]);
      this.glow(C, C, 3 + 4 * b, 3 + 4 * b, [.9 * b, .55 * b, .22 * b]);
      const e = on(3, .06, .22);
      for (const [i, j, w] of this.react.bonds) if (w > .01) this.glow(M4.at(SM, this.react.at[i]), M4.at(SM, this.react.at[j]), .3, .3, [1.5 * w * e, 1.15 * w * e, .7 * w * e], .2);
      for (const i of [4, 7]) this.glow(hand(i), hand(i), .3, .3, [.8 * see, .5 * see, .2 * see]);
    } else if (k === 4) this.battle(on(4, .1, .32), hand, SM);
    else if (k === 5) {
      const T = this.tile, v = on(5, .1, .3), a = hand(T.right ? 7 : 4), f = clamp(T.f / .45), e = f * f * (3 - 2 * f), q0 = mix3(a, T.at, e), q1 = mix3(a, T.at, Math.max(0, e - .16));
      if (f < 1) { q0[1] += Math.sin(e * PI) * 1.4; q1[1] += Math.sin(Math.max(0, e - .16) * PI) * 1.4; this.glow(q1, q0, .06, .22, [2.2 * v, 1.5 * v, .6 * v], .2); this.glow(q0, q0, .8, .8, [.8 * v, .5 * v, .18 * v]); }
      else { const g = Math.exp(-(T.f - .45) * 3) * v; this.glow(T.at, T.at, 2.4, 2.4, [1.1 * g, .7 * g, .25 * g]); }
      this.glow(a, a, .3, .3, [.8 * v, .5 * v, .2 * v]);
      this.light(add3(O5, [0, 5, 5]), [2.1 * v, 1.5 * v, .8 * v]);
    } else if (k === 6) { const e = smooth(5.5, 6, p); this.glow(O6, O6, 46, 46, [.55 * e, .38 * e, .2 * e]); this.glow(O6, O6, 15, 15, [.9 * e, .68 * e, .4 * e]); this.light(add3(this.shipAt, [0, 12, 30]), [1.8 * e, 1.2 * e, .7 * e]); }
  }

  bonesOf(kind, put, I, SM) {
    const { t, p } = this.motion;
    if (kind === 1) put(0, M4.trs(add3(this.shipAt, [0, 0, 40]), 0, 0, t * .02));
    if (kind === 2) { put(1, M4.mul(I, M4.trs([Math.sin(t * .3) * .3, Math.sin(t * .5) * .5, 0]))); put(2, M4.mul(I, M4.trs(GATE, 0, 0, -t * .32))); }
    if (kind === 3) {
      const r = this.react = reaction(t);
      put(0, SM); put(7, M4.mul(SM, M4.mul(M4.trs([0, 0, -3.6], t * .5), M4.trs([0, 0, 3.6]))));
      r.at.forEach((a, i) => put(i + 1, M4.mul(SM, M4.trs(a, t * .4 + i, t * .3, 0, r.size))));
    }
    if (kind === 4) {
      const y = Math.sin(t * .9) * .28, S = M4.mul(I, M4.trs([Math.sin(t * .45) * .7, y, Math.sin(t * .6) * .4], Math.sin(t * .4) * .05, Math.sin(t * .8) * .018, Math.sin(t * .45) * .03));
      this.beast = S; put(0, S); put(13, I);
      for (let i = 0; i < 6; i++) { const s = i < 3 ? 1 : -1, j = i % 3, st = Math.max(0, Math.sin(t * 1.5 + i * 2.1 + (s > 0 ? 0 : 1))) ** 4; put(i + 1, M4.mul(I, M4.trs([s * 9.2, 5 + y, [-6, 2.5, 9.5][j]], s * [.5, 0, -.45][j], 0, s * st * .24))); }
      for (const [s, b] of [[1, 7], [-1, 10]]) {
        const a = M4.mul(S, M4.trs([s * 9.6, 4.6, -7], s * (.12 + .1 * Math.sin(t * .7 + s)), -.05 + .1 * Math.sin(t * .8 + s), s * .05)), snap = Math.max(0, Math.sin(t * 1.1 + s)) ** 8;
        put(b, a); const w = M4.mul(a, M4.trs([s * 5.4, 5.6, -3.2], 0, .1 * Math.sin(t + s), s * -.1)); put(b + 1, M4.mul(w, M4.trs([0, 0, 0], 0, 0, s * (.12 - snap * .1)))); put(b + 2, M4.mul(w, M4.trs([0, 0, 0], 0, 0, s * (-.06 + snap * .34 * s * s))));
      }
      // Shots: one every so often, each at another scale of its shell.
      const T = .85, n = Math.floor(t / T); this.fire = [];
      for (let i = 0; i < 5; i++) {
        const j = n - i, a = t - j * T, h = [[3.5, 11.6, -6.6], [-5.5, 10.6, -5.8], [0, 13.2, -4.6], [6.8, 8.8, -5.4], [-8.2, 8.4, -3.6], [-2.6, 12.4, -5.8], [8, 10.4, -1.8]][((j * 5) % 7 + 7) % 7], ship = j % 3 === 0;
        this.fire.push({ h, a, ship }); this.hits.set([...h, a - .28], i * 4);
      }
      this.shot = Math.min(...this.fire.filter(f => !f.ship).map(f => f.a));
    }
    if (kind === 5) {
      const cyc = 150, k = clamp(.2 + (t % cyc) / cyc * .75 + (p - 5) * .5); this.lit = [k, cyc / .75];
      // The tile whose turn it is: the one the order (its number times the golden ratio) has just reached.
      const order = this.order ??= TILES.map(id => ({ id, k: (id * .61803 + .31) % 1 })).sort((a, b) => a.k - b.k);
      let i = order.findIndex(o => o.k > k); if (i < 0) i = order.length; const o = order[Math.max(0, i - 1)], nx = order[Math.min(order.length - 1, i)];
      const s = (k - o.k) * this.lit[1], w = (nx.k - k) * this.lit[1], use = w < .45 ? nx : o, id = use.id, c = id % 18, r = Math.floor(id / 18), a = (c - 8.5) * .118, y = r < 7 ? 17.2 - r * 1.62 : 16.5 - r * 1.62;
      this.tile = { at: add3(O5, [Math.sin(a) * 16, y, Math.cos(a) * 16]), a, y, right: id % 2 === 0, f: use === nx ? .45 - w : .45 + s };
    }
    if (kind === 6) put(0, M4.mul(I, M4.trs([0, 0, 0], .4, .62, .24)));
  }

  battle(v, hand, SM) {
    const E = (x, y) => M4.at(this.beast, [x, y, -10.2]), f = 1 + .1 * Math.sin(this.t * 9);
    for (const [x, y, r] of [[-1.75, 5, 3], [1.75, 5, 3], [-4.3, 5.3, 2.1], [4.3, 5.3, 2.1]]) { const e = E(x, y); this.glow(e, e, r, r, [.9 * v * f, .26 * v * f, .06 * v * f]); }
    const core = M4.at(this.beast, [0, 7, 0]); this.glow(core, core, 8, 8, [.35 * v, .13 * v, .04 * v]);
    const muzzle = mix3(hand(7), hand(4), .5);
    let flash = Math.exp(-(this.shot ?? 1) * 9);
    for (const s of this.fire) {
      const to = M4.at(this.beast, s.h), from = s.ship ? [M4.at(SM, [1.02, .82, 16.6]), M4.at(SM, [-1.02, .82, 16.6])] : [muzzle];
      for (const a of from) {
        const b = clamp(s.a / .28), c = clamp(s.a / .28 - .3), k = s.ship ? 1.5 : 1;
        if (b < 1) this.glow(mix3(a, to, c), mix3(a, to, b), .07 * k, .2 * k, [2.6 * v, 1.7 * v, .75 * v], .2);
        const m = Math.exp(-s.a * 14) * v; if (m > .02) this.glow(a, a, .9 * k, .9 * k, [1.7 * m, 1.1 * m, .5 * m]);
      }
      if (s.a > .28) { const m = Math.exp(-(s.a - .28) * 4.5) * v; this.glow(to, to, 2.5 + (s.a - .28) * 9, 2.5 + (s.a - .28) * 9, [1.6 * m, .75 * m, .25 * m]); }
    }
    this.light(add3(muzzle, [0, .5, .3]), [(1.3 + 3 * flash) * v, (.6 + 2 * flash) * v, (.3 + .9 * flash) * v]);
  }

  /* ---- the stars */

  pass(pr, to, set) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null); gl.viewport(0, 0, to ? to.w : this.canvas.width, to ? to.h : this.canvas.height);
    gl.useProgram(pr.p); set(pr.u); gl.bindVertexArray(this.qv); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  tex(i, t, u) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.uniform1i(u, i); }
  /** What the two star programs share: where every star's place is on the glass. */
  sky(u) {
    const gl = this.gl;
    gl.uniformMatrix4fv(u.uVP, false, this.VP); gl.uniformMatrix4fv(u.uVPl, false, this.VP0); gl.uniform3fv(u.uEye, this.eye); gl.uniform3fv(u.uEyel, this.eye0); gl.uniform3fv(u.uFly, this.fly);
    gl.uniform1f(u.uAsp, this.asp); gl.uniform1f(u.uDust, smooth(.0, .5, this.p) * mix(1, .5, smooth(1.5, 2, this.p)));
  }
  /** Every star answers the pointer. */
  drift(dt) {
    const gl = this.gl, P = this.pr.stir, s = this.stars, k = 1 - Math.exp(-dt * 16);
    if (this.still || !P.ready()) return;
    const to = [mix(this.touch[0], this.aim[0], k), mix(this.touch[1], this.aim[1], k)], go = [0, 1].map(i => clamp((to[i] - this.touch[i]) / dt, -2.5, 2.5));
    this.touch = to; this.tap[2] += dt; this.hold += ((this.held ? 1 : 0) - this.hold) * (1 - Math.exp(-dt * (this.held ? 5 : 2.5)));
    gl.useProgram(P.p); const u = P.u; this.sky(u);
    gl.uniform4f(u.uTouch, ...this.touch, this.hold, dt); gl.uniform2fv(u.uMove, go); gl.uniform3fv(u.uTap, this.tap);
    gl.bindVertexArray(s.vao[s.now]); s.now = 1 - s.now;
    gl.enable(gl.RASTERIZER_DISCARD); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, s.into[s.now]); gl.beginTransformFeedback(gl.POINTS); gl.drawArrays(gl.POINTS, 0, s.n); gl.endTransformFeedback();
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); gl.bindVertexArray(null);
  }

  /* ---- the picture */

  lights(u) {
    const gl = this.gl, m = this.mood;
    gl.uniform3fv(u.uSun, norm(m.slice(9, 12))); gl.uniform3fv(u.uSunC, m.slice(12, 15)); gl.uniform3fv(u.uUp, m.slice(15, 18)); gl.uniform3fv(u.uDn, m.slice(18, 21)); gl.uniform3fv(u.uFogC, m.slice(21, 24));
    gl.uniform1f(u.uFog, m[24]); gl.uniform3fv(u.uPt, this.pt); gl.uniform3fv(u.uPtC, this.ptC); gl.uniform3fv(u.uEye, this.eye);
    if (u.uNoise) gl.uniform1i(u.uNoise, 7);
    gl.uniform1f(u.uFade, 1); gl.uniformMatrix4fv(u.uVP, false, this.VP);
  }

  draw() {
    const gl = this.gl, P = this.pr, m = this.mood, fade = smooth(0, 1, this.shown), p = this.p;
    gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE);
    this.pass(P.sky, this.skyT, u => { gl.uniform1i(u.uNoise, 7); gl.uniformMatrix3fv(u.uCam, false, this.cam); gl.uniform1f(u.uTan, this.tan); gl.uniform1f(u.uAsp, this.asp); gl.uniform3fv(u.uC0, m.slice(0, 3)); gl.uniform3fv(u.uC1, m.slice(3, 6)); gl.uniform3fv(u.uC2, m.slice(6, 9)); });
    this.pass(P.up, null, u => { this.tex(0, this.skyT, u.uSky); gl.uniform1f(u.uFade, fade); });
    gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    gl.useProgram(P.star.p); { const u = P.star.u; this.sky(u); gl.uniform1f(u.uTime, this.t); gl.uniform1f(u.uPx, 1 / this.canvas.height); gl.uniform1f(u.uFade, fade * mix(.75, 1.15, fade)); const g = this.tag, q = g && this.words > 0 && (p < .3 || p > 5.7); gl.uniform4f(u.uHush, ...(q ? g : [0, 99, 0, 0])); }
    gl.bindVertexArray(this.stars.vao[this.stars.now]); gl.drawArrays(gl.POINTS, 0, this.stars.n);
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    if (this.built && this.everything() && p > .003) this.things();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    // A soft dark under the tagline and keys, where the galaxy is behind them.
    const e = this.built && this.everything() ? smooth(5.75, 6, p) : 0;
    if (e > 0) { const D = 13, K = this.tan * D, c = add3(add3(this.eye, this.F, D), this.Y, (this.word.y - this.word.em * 1.15) * K), h = .32 * K; this.glows = 0; this.glow(add3(c, this.X, -h), add3(c, this.X, h), .36 * K, .36 * K, [0, 0, 0], -.5 - .75 * e); gl.disable(gl.DEPTH_TEST); this.lamps(0, 1); }
    this.say(fade);
    if (this.veil > 0 && P.veil?.u) { gl.disable(gl.DEPTH_TEST); this.pass(P.veil, null, u => gl.uniform1f(u.uA, this.veil)); }
    gl.bindVertexArray(null);
  }

  things() {
    const gl = this.gl, P = this.pr, p = this.p;
    gl.useProgram(P.solid.p); const u = P.solid.u; this.lights(u);
    const solid = (o, M, hull, shat, size, to) => { gl.uniformMatrix4fv(u.uM, false, M); gl.uniform1f(u.uHull, hull); gl.uniform1f(u.uShat, shat); gl.uniform1f(u.uSize, size); gl.uniform3fv(u.uTo, to); gl.bindVertexArray(o.vao); gl.drawArrays(gl.TRIANGLES, 0, o.n); };
    solid(this.ship, this.partsM, 1, 0, 0, this.shipAt);
    if (this.see > .001) solid(this.person, this.personM, 0, 1 - this.see, 5, this.toStar);
    gl.useProgram(P.swarm.p); const w = P.swarm.u; this.lights(w);
    gl.uniform4fv(w.uA, this.bA); gl.uniform4fv(w.uB, this.bB); gl.uniform1f(w.uU, this.u); gl.uniform1f(w.uTime, this.t); gl.uniform1f(w.uScale, (this.small ? 1.42 : 1) * smooth(.75, 1, p)); gl.uniform1f(w.uMote, 1);
    gl.uniform1i(w.uKA, this.kA); gl.uniform1i(w.uKB, this.kB); gl.uniform3fv(w.uShip, this.shipAt); gl.uniform3fv(w.uAx, this.heading); gl.uniform4fv(w.uHit, this.hits); gl.uniform2fv(w.uLit, this.lit ?? [0, 1]);
    if (p > .75) { gl.bindVertexArray(this.swarm[this.seg]); gl.drawArraysInstanced(gl.TRIANGLES, 0, 12, this.N); }
    // Lights last: seen through nothing, added to everything.
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
    this.lamps(0, this.glows); gl.depthMask(true); gl.disable(gl.BLEND);
  }
  lamps(from, n) {
    const gl = this.gl, P = this.pr;
    gl.useProgram(P.glow.p); gl.uniformMatrix4fv(P.glow.u.uVP, false, this.VP); gl.uniform3fv(P.glow.u.uEye, this.eye); gl.uniform1f(P.glow.u.uFade, 1);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.glowBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.glowData, from * 12, n * 12);
    gl.bindVertexArray(this.glowVao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }

  /** The name, on the glass or on the ship; and the scene's phrase, blown together out of shards and away again. */
  say(fade) {
    const gl = this.gl, P = this.pr, u = P.word.u, p = this.p, D = 13, k = this.tan * D;
    const sheet = (x, y, em) => { gl.uniform3fv(u.uO, add3(add3(add3(this.eye, this.F, D), this.X, x * k), this.Y, y * k)); gl.uniform3fv(u.uX, this.X.map(v => v * em * k)); gl.uniform3fv(u.uY, this.Y.map(v => v * em * k)); gl.uniform3fv(u.uZ, this.F.map(v => -v * em * k)); };
    gl.useProgram(P.word.p); this.lights(u); gl.uniform1f(u.uTime, this.t);
    if (this.name) {
      const wrap = p < 3 ? smooth(.4, .98, p) : 1 - smooth(5.4, 5.93, p), W = this.word;
      gl.enable(gl.DEPTH_TEST); if (wrap < .02) gl.disable(gl.DEPTH_TEST);
      sheet(W.x, W.y - .35 * W.em, W.em); gl.uniform1f(u.uWrap, wrap); gl.uniform1f(u.uLine, this.name.W); gl.uniform1f(u.uIn, 1); gl.uniform1f(u.uOut, 0); gl.uniformMatrix4fv(u.uHullM, false, this.shipM ?? M4.trs([0, 0, 0]));
      gl.uniform4fv(u.uSide, NAMEPLATE); gl.uniform1f(u.uAlpha, .9); gl.uniform1f(u.uGrad, 1); gl.uniform1f(u.uFade, fade); gl.uniform1f(u.uSee, wrap > .5 ? 1 : smooth(0, 1, this.words)); gl.uniform1f(u.uSpread, 1); gl.uniform2fv(u.uTilt, [this.lean[0] * .05, this.lean[1] * .05]);
      gl.uniform3fv(u.uFrom, this.eye); gl.uniform3fv(u.uGo, this.eye);
      gl.bindVertexArray(this.name.vao); gl.drawArrays(gl.TRIANGLES, 0, this.name.n);
    }
    if (!this.phrase || !this.built) return;
    const n = Math.round(p), w = this.phrase[n]; if (!w) return;
    const go = this.still ? 1 : smooth(-.42, -.1, p - n), out = this.still ? 0 : smooth(.12, .44, p - n); if (go <= 0 || out >= 1) return;
    const tall = this.asp < 1, q = PHRASES[n], a = this.asp;
    const em = tall ? Math.min(.24, 1.72 * a / w.W) : Math.min(.235, .92 * a / w.W), H = 1.72 * em;
    const x = tall ? 0 : q.at[0] * a - q.side * w.W * em / 2, y = tall ? .66 - H / 2 : Math.min(q.at[1] - H / 2 + .1, 1 - 76 * this.px - H * .93);
    // A soft dark behind the words, so they read over anything.
    const c = add3(add3(add3(this.eye, this.F, D * 1.01), this.X, x * k), this.Y, (y + H / 2) * k), hw = Math.max(0, (w.W * em / 2 - H * .3) * k), r = H * 1.15 * k, s = go * (1 - out) * .62;
    this.glows = 0; this.glow(add3(c, this.X, -hw), add3(c, this.X, hw), r, r, [0, 0, 0], -s - .5);
    gl.disable(gl.DEPTH_TEST); this.lamps(0, 1);
    gl.useProgram(P.word.p); sheet(x, y, em); gl.uniform1f(u.uWrap, 0); gl.uniform1f(u.uLine, w.W); gl.uniform1f(u.uIn, go); gl.uniform1f(u.uOut, out); gl.uniform1f(u.uAlpha, 1); gl.uniform1f(u.uGrad, 0); gl.uniform1f(u.uFade, 1); gl.uniform1f(u.uSee, 1); gl.uniform1f(u.uSpread, 9);
    gl.uniform2fv(u.uTilt, [this.lean[0] * .06, this.lean[1] * .05]);
    const from = add3(add3(this.eye, this.F, 26), this.X, -q.side * 14), to = add3(add3(this.eye, this.F, 9), this.X, q.side * 16);
    gl.uniform3fv(u.uFrom, from); gl.uniform3fv(u.uGo, add3(to, this.Y, 5));
    gl.bindVertexArray(w.vao); gl.drawArrays(gl.TRIANGLES, 0, w.n);
  }
}

const TILES = (() => { const o = [], row = (r, a, b) => { for (let c = a; c <= b; c++) o.push(r * 18 + c); }; row(0, 0, 0); row(0, 17, 17); for (const r of [1, 2]) { row(r, 0, 1); row(r, 12, 17); } row(3, 0, 17); row(4, 0, 17); for (const r of [5, 6]) { row(r, 0, 1); row(r, 3, 17); } row(7, 2, 16); row(8, 2, 16); return o; })();

/**
 * 2 H2 + O2 -> 2 H2O, over and over, in the ship's own metres: where the six atoms are (four hydrogen, then two oxygen), which are bonded
 * and how strongly, and the flash as they join. Distances and the water's 104.5 degree angle are to scale (1.9 m to the angstrom).
 */
export function reaction(t) {
  const T = 11, a = t % T, C = [0, 6.3, -3.4], A = 1.9, S = (x, y) => smooth(x, y, a), spin = t * .5;
  const meet = S(.6, 3.2), apart = S(3.1, 4), join = S(4, 5.2), leave = S(5.6, 9.5), size = Math.min(smooth(0, .8, a), 1 - smooth(T - .8, T - .05, a));
  const before = [], after = [], rot = (v, h) => [v[0], v[1] * Math.cos(h) - v[2] * Math.sin(h), v[1] * Math.sin(h) + v[2] * Math.cos(h)];
  for (const s of [1, -1]) { const c = [0, s * .5 * (1 - meet), s * mix(5.4, 2.7, meet)], d = rot([0, .37 * A, 0], s * (spin * 1.6 + 1)); before.push(add3(c, d), sub3(c, d)); }
  { const d = rot([0, 0, .605 * A], spin * .3 * (1 - meet)); before.push(d, sub3([0, 0, 0], d)); }
  for (const s of [1, -1]) { const o = [0, s * .35 * leave, s * mix(1.75, 3.1, leave)], h = spin * .8 * leave * s + (s > 0 ? 0 : PI); for (const g of [1, -1]) after.push(add3(o, rot([0, Math.sin(g * .912) * .96 * A, Math.cos(g * .912) * .96 * A], -h))); after.o ??= []; after.o.push(o); }
  const end = [...after.slice(0, 4), ...after.o], at = before.map((b, i) => { const q = mix3(b, end[i], join), k = apart * (1 - join); return add3(C, add3(q, [Math.sin(i * 2.4 + t) * .5 * k, Math.cos(i * 1.9 + t * 1.3) * .9 * k, Math.sin(i * 3.1) * .5 * k])); });
  const old = (1 - S(3, 3.5)) * size, neu = S(4.7, 5.3) * size;
  return { at, size: Math.max(.001, size), bonds: [[0, 1, old], [2, 3, old], [4, 5, old], [0, 4, neu], [1, 4, neu], [2, 5, neu], [3, 5, neu]], burst: Math.exp(-(((a - 4.6) / .5) ** 2)) };
}
