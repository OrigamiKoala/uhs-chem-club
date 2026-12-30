/**
 * quicklight-anims.js — Quicklight's (unit11, kinetics) particle animations, drawn on a 2D canvas.
 *
 * Each painter draws one idea from a bench, at particle scale, inside a box `b` = { x, y, w, h } of whatever canvas it is
 * given, from `clock` (seconds, for motion that loops) and `u` (0..1, for a picture that builds once). No words are drawn:
 * only particles, curves, axes and bars. The same painters stand under a stage's reward card (`mountQuicklightAnim`, from a
 * `reward.model` of type `quicklight-scene`) and play again in the quest's debrief (`story-scenes-quicklight.js`).
 *
 *   steeper       two product curves reaching the same height, one sooner (q1 s2)
 *   thinning      a box of reactant: reactions come often while it is crowded, then rarely as it empties; the curve follows (q1 s4)
 *   two-for-one   two A join into one B, over and over; A's bar falls twice as fast as B's rises (q1 s5, s7)
 *   lump-powder   the same solid as one lump and as a powder: the gas hits the powder far more often (q1 s6)
 *   order-one     twice the A, twice the reactions each second (q2: first order)
 *   order-two     twice the B, about four times the B–B meetings (q2: second order)
 *   order-zero    twice the C, no change: C is not in the slow meeting (q2: zero order)
 *   halving       half of what is left reacts in each equal span of time (q3: first order)
 *   halving-second  each halving takes twice as long as the one before (q3: second order)
 *   ln-straight   first-order readings bend from a curve ([A]) into a straight line (ln[A]) (q3)
 *   energy        a slow pair bounces apart, a fast pair reacts (q4: activation energy)
 *   facing        a sideways pair bounces apart, a head-on pair reacts (q4: orientation)
 *   warming       the energy spread slides right when warmed: more particles pass the barrier line (q4: temperature)
 *   hill          a ball rolls up the energy hill: short of the top it rolls back, with enough energy it crosses (q4: profile)
 *   steps-sum     the bench's two steps as collisions: two NO₂ make NO₃ + NO, then NO₃ hands an O to CO; NO₃ is gone again (q5)
 *   slow-step     A meets A rarely (slow step); the intermediate it makes is used at once (fast step) (q5)
 *   two-hills     a two-step profile: particles try the tall first hill again and again, and cross the low second one at once (q5)
 *   catalyst      a lower hill beside the high one, and a catalyst particle that holds a reactant, lets the product go and is left as it was (q6)
 *   cat-hold      three catalyst particles each take an A, hold it, and let it go as B; the catalyst count never changes (q6 s2)
 *   low-hill      the tall hill and the dashed low catalyzed path: the ball rolls back on one and crosses the other (q6 s3)
 *   surface       a gas molecule drops onto the top row of a solid's atoms, its bond stretches there, its atoms leave (q6 s5)
 */

import { stepScene, ATOM_INK } from '../learn/table/kits/rate-steps-data.js';
import { paintPlate } from './explainer-kit.js';

const BG = '#0d0c0a';
const STEEL = '#6b625a';
const GRID = 'rgba(214,196,168,0.06)';
const A_COL = '#e59b24';
const B_COL = '#628786';
const I_COL = '#78a142';
const C_COL = '#877178';
const FB_COL = '#7d8b96'; // feed B on the rate-law bench (`rate-sim.js` INK.FB)
const CAT_COL = '#d44d3d';
const W_COL = '#dcd6cc'; // the middle atom B of the collision bench (`rate-collide.js` W_INK)
const FLASH = '#f5b742';
const DIM = '#544e46';
const AMBER = '#e59b24';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = v => v * v * (3 - 2 * v);
/** A position bouncing between 0 and 1: `d` is the distance travelled in widths. */
const tri = d => { const m = ((d % 2) + 2) % 2; return m <= 1 ? m : 2 - m; };
const hash = (i, s = 0) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };

/** A lit ball (a particle). */
function ball(ctx, x, y, r, col, a = 1) {
  ctx.save();
  ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#fff6e0');
  g.addColorStop(0.25, col);
  g.addColorStop(1, shade(col, 0.45));
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.round(v * k));
  return `rgb(${c.join(',')})`;
}

function flash(ctx, x, y, r, a) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.fillStyle = FLASH;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function frame(ctx, b) {
  ctx.fillStyle = '#100f0c';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  ctx.strokeStyle = STEEL; ctx.lineWidth = 2;
  ctx.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
}

function axes(ctx, b) {
  ctx.strokeStyle = STEEL; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x, b.y + b.h); ctx.lineTo(b.x + b.w, b.y + b.h); ctx.stroke();
  ctx.strokeStyle = GRID; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(b.x, b.y + b.h / 2); ctx.lineTo(b.x + b.w, b.y + b.h / 2); ctx.stroke();
}

/** A curve y = f(s), s in 0..1, f in 0..1, drawn up to `u` of its length. */
function curve(ctx, b, f, u, col, width = 3, dash = null) {
  ctx.save();
  ctx.strokeStyle = col; ctx.lineWidth = width;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  const n = 60; const last = Math.max(1, Math.round(clamp(u, 0, 1) * n));
  for (let i = 0; i <= last; i++) {
    const s = i / n;
    const px = b.x + s * b.w; const py = b.y + b.h - clamp(f(s), 0, 1.05) * b.h;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
}

/** Where particle `i` of a crowd is at `clock`, inside box `b` with margin `m`. */
function wander(b, i, clock, m, speed = 0.12, seed = 0) {
  const vx = (0.5 + hash(i, 1 + seed)) * speed; const vy = (0.5 + hash(i, 2 + seed)) * speed * 0.8;
  return [b.x + m + tri(hash(i, 3 + seed) * 2 + clock * vx) * (b.w - 2 * m), b.y + m + tri(hash(i, 4 + seed) * 2 + clock * vy) * (b.h - 2 * m)];
}

const split = (b, k = 0.5, gap = 24) => [
  { x: b.x, y: b.y, w: b.w * k - gap / 2, h: b.h },
  { x: b.x + b.w * k + gap / 2, y: b.y, w: b.w * (1 - k) - gap / 2, h: b.h }
];

/* ------------------------------------------------------------------------------------------------ q1 */

/** Two product curves: the same end, one sooner. */
function steeper(ctx, b, { u = 1 } = {}) {
  const g = { x: b.x + b.w * 0.08, y: b.y + b.h * 0.1, w: b.w * 0.84, h: b.h * 0.8 };
  axes(ctx, g);
  ctx.strokeStyle = GRID; ctx.setLineDash([5, 5]);
  ctx.beginPath(); ctx.moveTo(g.x, g.y + g.h * 0.08); ctx.lineTo(g.x + g.w, g.y + g.h * 0.08); ctx.stroke();
  ctx.setLineDash([]);
  const top = 0.92;
  curve(ctx, g, s => top * (1 - Math.exp(-4.2 * s)), ease(u), DIM, 3.5);
  curve(ctx, g, s => top * (1 - Math.exp(-11 * s)), ease(u), A_COL, 3.5);
}

/** Pre-simulated collision run for `thinning`: two reactant particles must physically meet to react. */
let THINNING_CACHE = null;
function thinningFrames() {
  if (THINNING_CACHE) return THINNING_CACHE;
  const N = 20; const R = 0.045; const DT = 1 / 60; const RUN = 8.0; const STEPS = Math.round(RUN / DT);
  const ps = [];
  for (let i = 0; i < N; i++) {
    const col = i % 5; const row = Math.floor(i / 5);
    const x = 0.12 + col * 0.19 + (hash(i, 11) - 0.5) * 0.05;
    const y = 0.14 + row * 0.24 + (hash(i, 12) - 0.5) * 0.05;
    const ang = hash(i, 13) * Math.PI * 2;
    const spd = 0.36 + hash(i, 14) * 0.18;
    ps.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, reactedAt: -1 });
  }
  const frames = [];
  for (let st = 0; st <= STEPS; st++) {
    const t = st * DT;
    if (st % 2 === 0) {
      let left = 0;
      const snap = ps.map(p => { if (p.reactedAt < 0) left++; return [p.x, p.y, p.reactedAt]; });
      frames.push({ t, left, snap });
    }
    for (const p of ps) {
      p.x += p.vx * DT; p.y += p.vy * DT;
      if (p.x < R) { p.x = R; p.vx = Math.abs(p.vx); } else if (p.x > 1 - R) { p.x = 1 - R; p.vx = -Math.abs(p.vx); }
      if (p.y < R) { p.y = R; p.vy = Math.abs(p.vy); } else if (p.y > 1 - R) { p.y = 1 - R; p.vy = -Math.abs(p.vy); }
    }
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        const a = ps[i]; const b = ps[j];
        const dx = b.x - a.x; const dy = b.y - a.y; const rr = R * 2;
        const d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr || d2 < 1e-9) continue;
        const d = Math.sqrt(d2); const nx = dx / d; const ny = dy / d;
        const push = (rr - d) / 2;
        a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        if (rel > 0) {
          a.vx -= rel * nx; a.vy -= rel * ny; b.vx += rel * nx; b.vy += rel * ny;
          if (a.reactedAt < 0 && b.reactedAt < 0) {
            a.reactedAt = t; b.reactedAt = t;
          }
        }
      }
    }
  }
  THINNING_CACHE = { frames, N, RUN };
  return THINNING_CACHE;
}

/** Reactant pairs must meet to react: crowded early on (fast drop), sparse later (long waits, flat curve). */
function thinning(ctx, b, { clock = 0 } = {}) {
  const [box, gr] = split(b, 0.5, 40);
  frame(ctx, box);
  const g = { x: gr.x + 10, y: gr.y + gr.h * 0.1, w: gr.w - 20, h: gr.h * 0.8 };
  axes(ctx, g);
  const { frames, N, RUN } = thinningFrames();
  const PERIOD = 9.5;
  const t = clock % PERIOD;
  const s = Math.min(1, t / RUN);
  const fi = Math.min(frames.length - 1, Math.round(s * (frames.length - 1)));
  const fr = frames[fi];
  const r = Math.max(5, Math.min(box.w, box.h) * 0.045);
  for (let i = 0; i < N; i++) {
    const [ux, uy, reactedAt] = fr.snap[i];
    const x = box.x + ux * box.w; const y = box.y + uy * box.h;
    if (reactedAt < 0) { ball(ctx, x, y, r, A_COL); continue; }
    const age = fr.t - reactedAt;
    ball(ctx, x, y, r, B_COL, 0.85);
    flash(ctx, x, y, r * 1.9, 1 - age / 0.45);
  }
  // Curve of remaining reactant drawn directly from the live collision count.
  ctx.save();
  ctx.strokeStyle = A_COL; ctx.lineWidth = 3.5;
  ctx.beginPath();
  for (let k = 0; k <= fi; k++) {
    const px = g.x + (k / (frames.length - 1)) * g.w;
    const py = g.y + g.h - (frames[k].left / N) * g.h;
    if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.restore();
  const ny = g.y + g.h - (fr.left / N) * g.h;
  ball(ctx, g.x + (fi / (frames.length - 1)) * g.w, ny, 6, A_COL);
  return fr.left;
}

/** Two A meet and become one B; bars beside the box keep the count. */
function twoForOne(ctx, b, { clock = 0 } = {}) {
  const [box, bars] = split(b, 0.62, 40);
  frame(ctx, box);
  const PAIRS = 5; const PERIOD = 10; const t = clock % PERIOD;
  const r = Math.max(6, Math.min(box.w, box.h) * 0.05);
  let made = 0;
  for (let p = 0; p < PAIRS; p++) {
    const tm = 1 + p * 1.6; // this pair's meeting moment
    const cx = box.x + box.w * (0.18 + 0.64 * hash(p, 5)); const cy = box.y + box.h * (0.22 + 0.56 * hash(p, 6));
    if (t < tm) {
      const k = ease(clamp((t - (tm - 1.2)) / 1.2, 0, 1));
      const d = (1 - k) * box.w * 0.16 + r;
      const a = hash(p, 7) * Math.PI;
      const inX = x => clamp(x, box.x + r + 3, box.x + box.w - r - 3);
      const inY = y => clamp(y, box.y + r + 3, box.y + box.h - r - 3);
      ball(ctx, inX(cx - Math.cos(a) * d), inY(cy - Math.sin(a) * d), r, A_COL);
      ball(ctx, inX(cx + Math.cos(a) * d), inY(cy + Math.sin(a) * d), r, A_COL);
    } else {
      made++;
      const drift = (t - tm) * 6;
      ball(ctx, cx + Math.sin(drift * 0.05 + p) * 6, cy + Math.cos(drift * 0.04 + p) * 6, r * 1.3, B_COL);
      flash(ctx, cx, cy, r * 2.4, 1 - (t - tm) / 0.5);
    }
  }
  // Bars: A starts at ten and loses two at each meeting; B starts at none and gains one.
  const unit = bars.h * 0.8 / (2 * PAIRS);
  const bw = bars.w * 0.32; const base = bars.y + bars.h * 0.9;
  const aH = (2 * PAIRS - 2 * made) * unit; const bH = made * unit;
  ctx.fillStyle = A_COL; ctx.fillRect(bars.x + bars.w * 0.1, base - aH, bw, aH);
  ctx.fillStyle = B_COL; ctx.fillRect(bars.x + bars.w * 0.58, base - bH, bw, bH);
  ctx.strokeStyle = STEEL; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(bars.x, base); ctx.lineTo(bars.x + bars.w, base); ctx.stroke();
}

/** The same solid, one lump against a powder; gas particles flash where they strike it. */
function lumpPowder(ctx, b, { clock = 0 } = {}) {
  const halves = split(b, 0.5, 30);
  halves.forEach((box, side) => {
    frame(ctx, box);
    const floor = box.y + box.h - 6;
    // The solid: 16 small cubes; as a lump they sit packed, as a powder they lie apart across the floor.
    const cs = Math.max(8, Math.min(box.w * 0.075, box.h * 0.09));
    const cubes = [];
    for (let i = 0; i < 16; i++) {
      if (side === 0) cubes.push([box.x + box.w / 2 - 2 * cs + (i % 4) * cs, floor - cs * (1 + Math.floor(i / 4))]);
      else cubes.push([box.x + 10 + (i * (box.w - 20 - cs)) / 15, floor - cs - (i % 3) * cs * 0.6]);
    }
    // Only the faces that touch the gas can be struck.
    const exposed = side === 0 ? cubes.filter((c, i) => i % 4 === 0 || i % 4 === 3 || i >= 12) : cubes;
    for (const [x, y] of cubes) {
      ctx.fillStyle = '#9e845c'; ctx.fillRect(x, y, cs - 1, cs - 1);
      ctx.strokeStyle = '#5a4a30'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, cs - 2, cs - 2);
    }
    // Gas: the same eight particles in both; each strikes the solid on its own beat, aimed at an exposed cube.
    const gasBox = { x: box.x, y: box.y, w: box.w, h: box.h - cs * 5 };
    for (let i = 0; i < 8; i++) {
      const gr = Math.max(5, Math.min(box.w, box.h) * 0.04);
      const [x, y] = wander(gasBox, i, clock, gr + 4, 0.09, side * 0.5);
      ball(ctx, x, y, gr, A_COL);
    }
    // Strikes: the powder's exposed surface is about twice the lump's, so twice the strikes per second.
    const rate = side === 0 ? 1.1 : 2.6;
    const t = clock * rate;
    for (let j = Math.floor(t) - 2; j <= Math.floor(t); j++) {
      if (j < 0) continue;
      const age = (t - j) / rate;
      const c = exposed[Math.floor(hash(j, side + 11) * exposed.length)];
      flash(ctx, c[0] + cs / 2, c[1], cs * 0.7, 1 - age / 0.45);
    }
  });
}

/* ------------------------------------------------------------------------------------------------ q2 */

/** Meetings in a box: particles of `kind` meet partners; each meeting flashes. Two boxes, the right with twice `kind`. */
function orderBoxes(ctx, b, clock, { kind, partner, nLeft, partnerN, self }) {
  const halves = split(b, 0.5, 30);
  halves.forEach((box, side) => {
    frame(ctx, box);
    const n = side === 0 ? nLeft : nLeft * 2;
    const r = Math.max(6, Math.min(box.w, box.h) * 0.05);
    const list = [];
    for (let i = 0; i < n; i++) list.push({ col: kind, pos: wander(box, i, clock, r + 4, 0.16, 1) });
    for (let j = 0; j < partnerN; j++) list.push({ col: partner, pos: wander(box, 40 + j, clock, r + 4, 0.16, 1), partner: true });
    for (const p of list) ball(ctx, p.pos[0], p.pos[1], r, p.col);
    // Meeting rate: per pair that can meet. A with C: n × partners. B with B: n(n-1)/2.
    // Meetings: B with B is n(n-1)/2 pairs; A with a partner is n × partners; A alone reacts at its own chance, n per beat.
    const pairs = self ? (n * (n - 1)) / 2 : partnerN ? n * partnerN : n;
    const rate = pairs * 0.32;
    const t = clock * rate;
    for (let j = Math.floor(t) - 3; j <= Math.floor(t); j++) {
      if (j < 0) continue;
      const age = (t - j) / Math.max(rate, 0.01);
      const q = list[Math.floor(hash(j, side + 3) * n)];
      flash(ctx, q.pos[0], q.pos[1], r * 2, 1 - age / 0.4);
    }
  });
}

const orderOne = (ctx, b, { clock = 0 } = {}) => orderBoxes(ctx, b, clock, { kind: A_COL, partner: C_COL, nLeft: 3, partnerN: 0, self: false });
const orderTwo = (ctx, b, { clock = 0 } = {}) => orderBoxes(ctx, b, clock, { kind: FB_COL, partner: FB_COL, nLeft: 3, partnerN: 0, self: true });

/** Twice the C changes nothing: the meetings that make product never wait on C. */
function orderZero(ctx, b, { clock = 0 } = {}) {
  const halves = split(b, 0.5, 30);
  halves.forEach((box, side) => {
    frame(ctx, box);
    const r = Math.max(6, Math.min(box.w, box.h) * 0.05);
    const nc = side === 0 ? 3 : 6;
    const bs = []; for (let i = 0; i < 3; i++) bs.push(wander(box, i, clock, r + 4, 0.16, 2));
    for (let i = 0; i < nc; i++) { const [x, y] = wander(box, 20 + i, clock, r + 4, 0.16, 2); ball(ctx, x, y, r, C_COL); }
    for (const [x, y] of bs) ball(ctx, x, y, r, FB_COL);
    const rate = 1.2; const t = clock * rate;
    for (let j = Math.floor(t) - 3; j <= Math.floor(t); j++) {
      if (j < 0) continue;
      const q = bs[Math.floor(hash(j, 21) * bs.length)];
      flash(ctx, q[0], q[1], r * 2, 1 - (t - j) / rate / 0.4);
    }
  });
}

/* ------------------------------------------------------------------------------------------------ q3 */

/**
 * Sixteen particles: half of those left react in each halving. First order (`second` false): every halving takes the same
 * time. Second order: each takes twice as long as the one before, because fewer particles left means far fewer meetings.
 * The curve beside drops by half at each mark under the axis.
 */
function halving(ctx, b, { clock = 0, second = false } = {}) {
  const [box, gr] = split(b, 0.46, 40);
  frame(ctx, box);
  const g = { x: gr.x + 10, y: gr.y + gr.h * 0.1, w: gr.w - 20, h: gr.h * 0.8 };
  axes(ctx, g);
  const spans = second ? [1, 2, 4] : [1, 1, 1, 1];
  const ends = spans.reduce((a, d) => [...a, (a[a.length - 1] || 0) + d], []);
  const total = ends[ends.length - 1];
  const UNIT = second ? 1.4 : 2.2; // seconds of animation per unit of halving time
  const PERIOD = total * UNIT + 2.4;
  const t = clock % PERIOD; const tu = Math.min(total, t / UNIT); // time in halving units
  const r = Math.max(6, Math.min(box.w, box.h) * 0.045);
  // Particle i reacts in halving k: 8 in the first, 4 in the second, 2, then 1.
  const spanOf = i => (i < 8 ? 0 : i < 12 ? 1 : i < 14 ? 2 : i < 15 ? 3 : 99);
  for (let i = 0; i < 16; i++) {
    const [x, y] = wander(box, i, clock, r + 4, 0.08, 3);
    const k = spanOf(i);
    const tr = k >= spans.length ? Infinity : (ends[k] - spans[k]) + spans[k] * (0.15 + 0.7 * hash(i, 13));
    if (tu < tr) ball(ctx, x, y, r, A_COL);
    else { ball(ctx, x, y, r * 0.9, I_COL, 0.6); flash(ctx, x, y, r * 1.8, 1 - (tu - tr) * UNIT / 0.45); }
  }
  // Each halving's end marked under the axis, with the half-height it reached.
  ends.forEach((e, k) => {
    const x = g.x + (e / total) * g.w; const reached = tu >= e - 1e-6;
    ctx.strokeStyle = reached ? B_COL : DIM; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, g.y + g.h); ctx.lineTo(x, g.y + g.h + 10); ctx.stroke();
    if (reached) {
      const y = g.y + g.h - Math.pow(0.5, k + 1) * g.h;
      ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = 'rgba(92,200,240,0.55)';
      ctx.beginPath(); ctx.moveTo(x, g.y + g.h); ctx.lineTo(x, y); ctx.lineTo(g.x, y); ctx.stroke(); ctx.restore();
    }
  });
  // First order: [A] = (1/2)^(t/T). Second order: [A] = 1 / (1 + t/T).
  const f = s2 => (second ? 1 / (1 + s2 * total) : Math.pow(0.5, s2 * total));
  curve(ctx, g, f, tu / total, A_COL, 3.5);
}

const halvingSecond = (ctx, b, o = {}) => halving(ctx, b, { ...o, second: true });

/**
 * The same first-order readings plotted as [A] (a falling curve), then bending into ln[A] (a straight line along the dashed
 * straightedge). Each halving lowers ln[A] by the same 0.693, so equal steps down in equal times.
 */
function lnStraight(ctx, b, { clock = 0 } = {}) {
  const g = { x: b.x + b.w * 0.1, y: b.y + b.h * 0.1, w: b.w * 0.8, h: b.h * 0.8 };
  axes(ctx, g);
  const PERIOD = 7; const ph = (clock % PERIOD) / PERIOD;
  const k = ph < 0.25 ? 0 : ph < 0.45 ? ease((ph - 0.25) / 0.2) : ph < 0.85 ? 1 : 1 - ease((ph - 0.85) / 0.15);
  const N = 4;
  const yAt = s2 => (1 - k) * Math.pow(0.5, s2 * N) * 0.95 + k * (0.95 - 0.85 * s2);
  ctx.save(); ctx.setLineDash([8, 6]); ctx.strokeStyle = AMBER; ctx.globalAlpha = 0.7; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(g.x, g.y + g.h - yAt(0) * g.h); ctx.lineTo(g.x + g.w, g.y + g.h - yAt(1) * g.h); ctx.stroke();
  ctx.restore();
  curve(ctx, g, yAt, 1, B_COL, 3.5);
  for (let i = 0; i <= N * 2; i++) {
    const s2 = i / (N * 2);
    ball(ctx, g.x + s2 * g.w, g.y + g.h - yAt(s2) * g.h, 6, '#e8e2d6');
  }
}


/* ------------------------------------------------------------------------------------------------ q4 */

/** Two pairs collide, one above the other: the top pair is slow and bounces apart, the bottom pair is fast and joins. */
function energy(ctx, b, { clock = 0, facing = false } = {}) {
  frame(ctx, b);
  const PERIOD = 4.2; const t = clock % PERIOD;
  const lanes = [b.y + b.h * 0.3, b.y + b.h * 0.72];
  const r = Math.max(9, b.h * 0.07);
  lanes.forEach((y, lane) => {
    const reacts = lane === 1;
    const speed = facing ? 1 : (reacts ? 1.5 : 0.75); // the fast pair covers its distance sooner
    const meet = 1.6 / speed; // when they touch
    const cx = b.x + b.w / 2; const span = b.w * 0.36;
    let dx;
    if (t < meet) dx = span * (1 - t / meet);
    else if (reacts) dx = 0;
    else dx = Math.min(span, span * ((t - meet) / meet));
    const joined = reacts && t >= meet;
    const xl = cx - dx - r * (joined ? 0.7 : 1.05); const xr = cx + dx + r * (joined ? 0.7 : 1.05);
    if (facing) {
      // Each molecule is a blue atom with an amber reactive atom, as on the bench. Head-on, the two amber atoms touch at the
      // centre; turned sideways, the right molecule's amber atom points up and its blue atom takes the hit.
      const ra = r * 0.8;
      if (!joined) {
        drawFaced(ctx, cx - dx - ra - r * 1.5, y, r, 0);
        if (reacts) drawFaced(ctx, cx + dx + ra + r * 1.5, y, r, Math.PI);
        else drawFaced(ctx, cx + dx + r, y, r, -Math.PI / 2);
      } else {
        // The two amber atoms bond; the left blue atom's old bond breaks and it leaves alone, while the new three-atom molecule
        // moves off to the right (as on the bench).
        const go = Math.min(1, (t - meet) / 1.4) * b.w * 0.12;
        ball(ctx, cx - ra - r * 1.5 - go, y, r, B_COL);
        const ax = cx - ra + go * 0.5;
        ctx.strokeStyle = '#c9c2b4'; ctx.lineWidth = Math.max(3, r * 0.3);
        ctx.beginPath(); ctx.moveTo(ax, y); ctx.lineTo(ax + ra * 2 + r * 1.5, y); ctx.stroke();
        ball(ctx, ax, y, ra, AMBER); ball(ctx, ax + ra * 2, y, ra, AMBER); ball(ctx, ax + ra * 2 + r * 1.5, y, r, B_COL);
      }
    } else {
      // As on the bench: molecule A–B (orange–white) meets atom C (blue). Too slow, it is squeezed and both fly back; fast enough,
      // the A–B bond breaks and B–C forms, A leaving alone.
      const bondTo = (x1, x2) => { ctx.strokeStyle = '#c9c2b4'; ctx.lineWidth = Math.max(3, r * 0.3); ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke(); };
      const L = r * 2.6;
      if (!joined) {
        const bx = cx - dx - r; const ax = bx - L; const ccx = cx + dx + r;
        bondTo(ax, bx); ball(ctx, ax, y, r, A_COL); ball(ctx, bx, y, r, W_COL); ball(ctx, ccx, y, r, B_COL);
      } else {
        const go = Math.min(1, (t - meet) / 1.4) * b.w * 0.14;
        const bx = cx - r + go; const ccx = bx + L; const ax = cx - r - L - go;
        bondTo(bx, ccx); ball(ctx, ax, y, r, A_COL); ball(ctx, bx, y, r, W_COL); ball(ctx, ccx, y, r, B_COL);
      }
    }
  });
}

const REACTIVE = AMBER;
/** A two-atom molecule: a blue atom with its amber reactive atom bonded on the side `ang` points to. */
function drawFaced(ctx, x, y, r, ang) {
  const bx = x + Math.cos(ang) * r * 1.5; const by = y + Math.sin(ang) * r * 1.5;
  ctx.strokeStyle = '#c9c2b4'; ctx.lineWidth = Math.max(3, r * 0.3);
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(bx, by); ctx.stroke();
  ball(ctx, x, y, r, B_COL);
  ball(ctx, bx, by, r * 0.8, REACTIVE);
}

const facing = (ctx, b, o = {}) => energy(ctx, b, { ...o, facing: true });

/** The energy spread at a low and then a high temperature, with the barrier line fixed. Bars past the line are lit. */
function warming(ctx, b, { clock = 0 } = {}) {
  const g = { x: b.x + b.w * 0.08, y: b.y + b.h * 0.1, w: b.w * 0.84, h: b.h * 0.8 };
  axes(ctx, g);
  const PERIOD = 6; const ph = (clock % PERIOD) / PERIOD;
  const warm = ph < 0.4 ? 0 : ph < 0.55 ? ease((ph - 0.4) / 0.15) : ph < 0.85 ? 1 : 1 - ease((ph - 0.85) / 0.15);
  const kT = 0.16 + 0.1 * warm; // spread width in units of the axis
  const N = 30; const ea = 0.62;
  const dens = s => (s / (kT * kT)) * Math.exp(-s / kT);
  let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, dens((i + 0.5) / N));
  const peakCold = (() => { let p = 0; for (let i = 0; i < N; i++) { const s = (i + 0.5) / N; p = Math.max(p, (s / 0.0256) * Math.exp(-s / 0.16)); } return p; })();
  const bw = g.w / N;
  for (let i = 0; i < N; i++) {
    const s = (i + 0.5) / N; const hgt = (dens(s) / peakCold) * g.h * 0.9;
    ctx.fillStyle = s >= ea ? A_COL : '#48586b';
    ctx.fillRect(g.x + i * bw + 1, g.y + g.h - hgt, bw - 2, hgt);
  }
  const ex = g.x + ea * g.w;
  ctx.strokeStyle = '#d6cebd'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(ex, g.y); ctx.lineTo(ex, g.y + g.h); ctx.stroke();
  void peak;
}

/** An energy hill and a ball rolling up it: once short of the top (it rolls back), once with enough (it crosses). */
function hill(ctx, b, { clock = 0, low = null } = {}) {
  const g = { x: b.x + b.w * 0.08, y: b.y + b.h * 0.08, w: b.w * 0.84, h: b.h * 0.84 };
  axes(ctx, g);
  const prof = (s, peak) => {
    const start = 0.42; const end = 0.2;
    if (s < 0.48) return start + (peak - start) * (0.5 - 0.5 * Math.cos(Math.PI * s / 0.48));
    return peak + (end - peak) * (0.5 - 0.5 * Math.cos(Math.PI * (s - 0.48) / 0.52));
  };
  const peak = 0.9;
  curve(ctx, g, s => prof(s, peak), 1, B_COL, 3.5);
  if (low != null) curve(ctx, g, s => prof(s, low), 1, I_COL, 3.5, [9, 6]);
  const PERIOD = 7; const t = clock % PERIOD;
  // Trip 1 (0–3 s): climbs to 70% of the way up, rolls back. Trip 2 (3.5–6.5 s): crosses.
  let s;
  if (t < 3) { const k = t / 3; s = 0.48 * 0.72 * Math.sin(Math.PI * k); }
  else if (t < 3.5) s = 0;
  else s = Math.min(1, ease((t - 3.5) / 3));
  const path = low != null && t >= 3.5 ? low : peak;
  const y = g.y + g.h - prof(s, path) * g.h;
  ball(ctx, g.x + s * g.w, y - 9, 9, A_COL);
}

/* ------------------------------------------------------------------------------------------------ q5 */

/** The step viewer's two collisions (`rate-steps-data.js`), drawn as balls and sticks with no names, filling the box. */
function stepsSum(ctx, b, { clock = 0 } = {}) {
  frame(ctx, b);
  const S = stepScene('no2co', clock);
  const u = Math.min(b.w / 26, b.h / 11);
  const X = x => b.x + b.w / 2 + x * u; const Y = y => b.y + b.h / 2 + y * u;
  ctx.save();
  ctx.beginPath(); ctx.rect(b.x + 2, b.y + 2, b.w - 4, b.h - 4); ctx.clip();
  for (const [i, j, dash] of S.bonds) {
    const A = S.atoms[i]; const B = S.atoms[j];
    if (A.r < 0.01 || B.r < 0.01) continue;
    ctx.strokeStyle = dash ? DIM : '#bdb5a6'; ctx.lineWidth = Math.max(3, u * (dash ? 0.12 : 0.2));
    ctx.setLineDash(dash ? [6, 5] : []);
    ctx.beginPath(); ctx.moveTo(X(A.x), Y(A.y)); ctx.lineTo(X(B.x), Y(B.y)); ctx.stroke();
  }
  ctx.setLineDash([]);
  for (const a of S.atoms) if (a.r > 0.01) ball(ctx, X(a.x), Y(a.y), a.r * u, ATOM_INK[a.el]);
  ctx.restore();
}

/**
 * A two-step energy profile (a tall first hill, a valley, a lower second hill). Particles try the first hill one after another and most
 * roll back; each one that gets over rests a moment in the valley (the intermediate) and then crosses the second hill straight away.
 */
function twoHills(ctx, b, { clock = 0 } = {}) {
  const g = { x: b.x + b.w * 0.06, y: b.y + b.h * 0.08, w: b.w * 0.88, h: b.h * 0.84 };
  axes(ctx, g);
  const K = [[0, 0.32], [0.28, 0.92], [0.52, 0.52], [0.74, 0.7], [1, 0.14]];
  const prof = s => {
    for (let i = 0; i < K.length - 1; i++) {
      const [s0, e0] = K[i]; const [s1, e1] = K[i + 1];
      if (s <= s1 || i === K.length - 2) { const k = clamp((s - s0) / (s1 - s0), 0, 1); return e0 + (e1 - e0) * (0.5 - 0.5 * Math.cos(Math.PI * k)); }
    }
    return K[K.length - 1][1];
  };
  curve(ctx, g, prof, 1, B_COL, 3.5);
  const r = Math.max(8, b.h * 0.028);
  const at = s => [g.x + s * g.w, g.y + g.h - prof(s) * g.h - r];
  // One try every 1.4 s; tries 3 and 7 of each loop of 8 get over the first hill.
  const LOOP = 11.2; const lt = clock % LOOP;
  for (let i = 0; i < 8; i++) {
    const dt = lt - i * 1.4;
    if (dt < 0) continue;
    const over = i === 3 || i === 7;
    let s;
    if (!over) {
      if (dt > 1.4) continue;
      const reach = 0.16 + 0.07 * hash(i, 9);                     // how far up the first hill it gets
      s = reach * Math.sin(Math.PI * dt / 1.4);
    } else if (dt < 1.4) s = 0.52 * ease(dt / 1.4);             // over the tall hill into the valley
    else if (dt < 1.9) s = 0.52;                                 // a moment in the valley
    else if (dt < 2.9) s = 0.52 + 0.48 * ease((dt - 1.9) / 1.0); // straight over the low hill
    else s = i === 3 ? 0.95 : 1;                                // the two that crossed rest side by side
    const [x, y] = at(s);
    ball(ctx, x, y, r, s >= 0.9 ? B_COL : s >= 0.45 ? C_COL : A_COL);
  }
}

/** Step 1 is slow: two A meet rarely and make an intermediate. Step 2 is fast: the intermediate meets B at once. */
function slowStep(ctx, b, { clock = 0 } = {}) {
  frame(ctx, b);
  const r = Math.max(6, Math.min(b.w, b.h) * 0.045);
  const PERIOD = 3.2; const k = Math.floor(clock / PERIOD); const t = clock % PERIOD;
  // The crowd of A and B wanders; one step-1 meeting per period, then step 2 a moment later.
  for (let i = 0; i < 8; i++) { const [x, y] = wander(b, i, clock, r + 4, 0.1, 5); ball(ctx, x, y, r, A_COL); }
  for (let i = 0; i < 5; i++) { const [x, y] = wander(b, 20 + i, clock, r + 4, 0.1, 5); ball(ctx, x, y, r, B_COL); }
  const cx = b.x + b.w * (0.25 + 0.5 * hash(k, 31)); const cy = b.y + b.h * (0.3 + 0.4 * hash(k, 32));
  if (t < 1.2) {
    const d = (1 - ease(t / 1.2)) * b.w * 0.12 + r;
    ball(ctx, cx - d, cy, r, A_COL); ball(ctx, cx + d, cy, r, A_COL);
  } else if (t < 1.6) {
    ball(ctx, cx, cy, r * 1.35, C_COL); flash(ctx, cx, cy, r * 2.5, 1 - (t - 1.2) / 0.4);
    const bx = cx + b.w * 0.1 * (1 - (t - 1.2) / 0.4) + r * 1.5;
    ball(ctx, bx, cy, r, B_COL);
  } else {
    ball(ctx, cx, cy, r * 1.5, '#d6cebd', Math.max(0.35, 1 - (t - 1.6) / 1.2));
    flash(ctx, cx, cy, r * 2.2, 1 - (t - 1.6) / 0.35);
  }
}

/* ------------------------------------------------------------------------------------------------ q6 */

/** The catalysed hill beside the high one, and a catalyst particle that holds a reactant, lets the product go, and stays. */
function catalyst(ctx, b, { clock = 0 } = {}) {
  const [left, right] = split(b, 0.55, 30);
  hill(ctx, left, { clock, low: 0.62 });
  frame(ctx, right);
  catSite(ctx, right, right.x + right.w / 2, right.y + right.h * 0.6, clock);
}

/** Draw a red enzyme body with a recessed U-shaped active-site notch facing upward. */
function drawEnzyme(ctx, cx, cy, R) {
  ctx.save();
  const rOuter = R * 1.45;
  const g = ctx.createRadialGradient(cx - rOuter * 0.25, cy - rOuter * 0.15, rOuter * 0.1, cx, cy + rOuter * 0.1, rOuter * 1.15);
  g.addColorStop(0, '#ee7868');
  g.addColorStop(0.5, CAT_COL);
  g.addColorStop(1, '#6e2119');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#40120d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  // Rounded horseshoe/pac-man silhouette with a crisp active-site pocket on top.
  ctx.arc(cx, cy + rOuter * 0.15, rOuter, -Math.PI * 0.22, Math.PI * 1.22, false);
  ctx.lineTo(cx - rOuter * 0.36, cy - rOuter * 0.12);
  ctx.arc(cx, cy - rOuter * 0.12, rOuter * 0.36, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

/** One enzyme catalyst at (cx, cy): a two-part substrate enters the active site, splits into two products, and the enzyme stays unchanged. */
function catSite(ctx, box, cx, cy, clock, R = Math.max(14, box.h * 0.11)) {
  const PERIOD = 4.6; const t = ((clock % PERIOD) + PERIOD) % PERIOD;
  drawEnzyme(ctx, cx, cy, R);
  const r = R * 0.42;
  const pocketY = cy - R * 0.38;
  const drawSubstrate = (sx, sy, half) => {
    ctx.strokeStyle = '#dcd6cc'; ctx.lineWidth = Math.max(3, r * 0.32);
    ctx.beginPath(); ctx.moveTo(sx - half, sy); ctx.lineTo(sx + half, sy); ctx.stroke();
    ball(ctx, sx - half, sy, r, A_COL);
    ball(ctx, sx + half, sy, r, A_COL);
  };
  if (t < 1.3) {
    const k = ease(t / 1.3);
    const sx = cx - box.w * 0.18 * (1 - k);
    const sy = pocketY - (1 - k) * box.h * 0.34;
    drawSubstrate(sx, sy, r * 0.9);
  } else if (t < 2.5) {
    const k = ease((t - 1.3) / 1.2);
    if (k < 0.7) {
      drawSubstrate(cx, pocketY, r * (0.9 + k * 0.45));
    } else {
      ball(ctx, cx - r * 1.25, pocketY, r, B_COL);
      ball(ctx, cx + r * 1.25, pocketY, r, B_COL);
    }
    flash(ctx, cx, pocketY, R * 0.7, 0.75 * (1 - Math.abs(k - 0.65) / 0.35));
  } else {
    const k = ease((t - 2.5) / 1.8);
    const spread = r * 1.25 + k * box.w * 0.14;
    const py = pocketY - k * box.h * 0.36;
    ball(ctx, cx - spread, py, r, B_COL);
    ball(ctx, cx + spread, py, r, B_COL);
  }
}

/** Three enzyme catalyst particles, each binding a substrate, splitting it into products, and remaining unchanged. */
function catHold(ctx, b, { clock = 0 } = {}) {
  frame(ctx, b);
  const R = Math.max(16, b.h * 0.12);
  for (let i = 0; i < 3; i++) catSite(ctx, b, b.x + b.w * (0.2 + 0.3 * i), b.y + b.h * 0.68, clock - i * 1.5, R);
}

/** The bench's energy profile: a ball rolls back on the tall uncatalyzed hill, then crosses on the low catalyzed path. */
function lowHill(ctx, b, { clock = 0 } = {}) {
  hill(ctx, b, { clock, low: 0.62 });
}

/**
 * A solid catalyst: two rows of metal atoms with gas above. A two-atom gas molecule drops onto the top row, its bond stretches
 * there, and its atoms leave. It never goes below the top row.
 */
function surface(ctx, b, { clock = 0 } = {}) {
  frame(ctx, b);
  const PERIOD = 6; const t = clock % PERIOD;
  const R = Math.max(16, b.w / 32);
  const stepX = R * 2.0;
  const stepY = R * Math.sqrt(3);
  const topY = b.y + b.h * 0.54;
  // Three tightly packed hexagonal close-packed rows spanning the entire width of the box.
  for (let row = 0; row < 3; row++) {
    const y = topY + row * stepY;
    const offset = row % 2 ? R : 0;
    const col = row === 0 ? '#cfd8e2' : '#85909e';
    for (let x = b.x + R + offset; x <= b.x + b.w - R + 2; x += stepX) {
      ball(ctx, x, y, R, col);
    }
  }
  const r = R * 0.72;
  const cx = b.x + b.w * 0.5;
  const top = b.y + b.h * 0.14; const land = topY - R - r + 2;
  let y = top; let half = r * 0.95; let stretched = false; let gone = false;
  if (t < 1.6) y = top + (land - top) * ease(t / 1.6);
  else if (t < 3.6) { y = land; half = r * 0.95 + r * 1.3 * ease((t - 1.6) / 2); stretched = true; }
  else if (t < 5.4) { const k = ease((t - 3.6) / 1.8); y = land - (land - top) * k; half = r * 2.25 + k * b.w * 0.12; gone = true; }
  else return;
  if (!gone) {
    ctx.save();
    ctx.strokeStyle = stretched ? AMBER : '#bdb5a6'; ctx.lineWidth = Math.max(3, r * 0.3);
    if (stretched) ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.moveTo(cx - half, y); ctx.lineTo(cx + half, y); ctx.stroke();
    ctx.restore();
  }
  ball(ctx, cx - half, y, r, A_COL);
  ball(ctx, cx + half, y, r, B_COL);
}

/**
 * Two paths from the same reactant level: a low hill (left) and a tall hill that ends lower (right). Particles try both hills at the same
 * rate with the same spread of energies; most clear the low hill, few clear the tall one, so product piles up faster on the left.
 */
function twoPaths(ctx, b, { clock = 0 } = {}) {
  const gap = b.w * 0.06; const pw = (b.w - gap) / 2;
  const paths = [{ x: b.x, peak: 0.62, end: 0.3 }, { x: b.x + pw + gap, peak: 0.92, end: 0.1 }];
  const start = 0.42;
  const prof = (s, P) => s < 0.48 ? start + (P.peak - start) * (0.5 - 0.5 * Math.cos(Math.PI * s / 0.48))
    : P.peak + (P.end - P.peak) * (0.5 - 0.5 * Math.cos(Math.PI * (s - 0.48) / 0.52));
  const r = Math.max(7, b.h * 0.025);
  paths.forEach((P, k) => {
    const g = { x: P.x + pw * 0.06, y: b.y + b.h * 0.06, w: pw * 0.88, h: b.h * 0.82 };
    axes(ctx, g);
    curve(ctx, g, s => prof(s, P), 1, B_COL, 3.5);
    // Product collected so far this loop: one ball per crossing, resting in the valley on the right.
    const LOOP = 12; const lt = clock % LOOP;
    let made = 0;
    for (let i = 0; i < 9; i++) {
      // Each try starts 1.2 s after the last; its energy is fixed by the try's number, the same for both hills.
      const t0 = i * 1.2; const dt = lt - t0;
      const e = 0.5 + 0.48 * hash(i, 5);          // the height this particle can reach, as a fraction of the plot
      const clears = e > P.peak;
      if (dt < 0) continue;
      const D = 1.6;
      if (dt >= D) { if (clears) made++; continue; }
      const u = dt / D;
      let sPos;
      if (clears) sPos = ease(u);
      else {
        // Climbs to the height it can reach, then rolls back.
        const sTop = 0.48 * Math.acos(1 - 2 * Math.min(1, (e - start) / (P.peak - start))) / Math.PI;
        sPos = sTop * Math.sin(Math.PI * u);
      }
      const y = g.y + g.h - prof(sPos, P) * g.h;
      ball(ctx, g.x + sPos * g.w, y - r, r, A_COL);
    }
    for (let j = 0; j < made; j++) {
      const x = g.x + g.w * (0.8 + (j % 3) * 0.06); const yv = g.y + g.h - P.end * g.h - r - Math.floor(j / 3) * r * 1.9;
      ball(ctx, x, yv, r, B_COL);
    }
    void k;
  });
}

export const QUICKLIGHT_ANIMS = {
  steeper, thinning, 'two-for-one': twoForOne, 'lump-powder': lumpPowder,
  'order-one': orderOne, 'order-two': orderTwo, 'order-zero': orderZero,
  halving, 'halving-second': halvingSecond, 'ln-straight': lnStraight, energy, facing, warming, hill, 'two-paths': twoPaths, 'steps-sum': stepsSum, 'slow-step': slowStep, 'two-hills': twoHills, catalyst,
  'cat-hold': catHold, 'low-hill': lowHill, surface
};

/** Paint animation `name` into box `b` of `ctx`. */
export function paintQuicklightAnim(ctx, name, b, opts = {}) {
  const fn = QUICKLIGHT_ANIMS[name];
  if (!fn) return;
  // Saved and restored here, so a painter that fails part-way cannot leave its state on the canvas for the next frame.
  ctx.save();
  try { fn(ctx, b, opts); } finally { ctx.restore(); }
}

/**
 * Stand animation `name` under a reward card. Returns a stop function. With `still` it draws one late frame and stops.
 */
export function mountQuicklightAnim(view, spec, still = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 420;
  canvas.style.cssText = 'display:block;width:100%;height:100%;box-sizing:border-box;object-fit:contain;background:#0d0c0a;border:1px solid var(--border-durasteel);';
  view.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const box = { x: 30, y: 30, w: 900, h: 360 };
  const paint = (clock, u) => {
    paintPlate(ctx, canvas.width, canvas.height, clock);
    paintQuicklightAnim(ctx, spec.scene, box, { clock, u });
  };
  if (still) { paint(6, 1); return () => canvas.remove(); }
  let raf = 0;
  const t0 = performance.now();
  const loop = now => {
    const s = (now - t0) / 1000;
    paint(s, Math.min(1, s / 2.5));
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); canvas.remove(); };
}
