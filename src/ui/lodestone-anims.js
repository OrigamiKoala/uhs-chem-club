/**
 * lodestone-anims.js — Lodestone's (unit12, transition metals) explainer animations, drawn on a 2D canvas.
 *
 * Each painter draws one mechanism from a bench inside a box `b` = { x, y, w, h } from `clock` (seconds, looping). No words are drawn: only
 * orbital boxes with their electrons (arrows), energy levels, photons, ions, ligands and bars. Energy runs up the page, as on the benches.
 * Colours are the benches' own (`lode-draw.js`): 4s gold, 3d blue, the inner 3p violet, electrons bone white. The painters stand under a
 * stage's reward card (`mountLodestoneAnim`, from a `reward.model` of type `lodestone-scene`) and replay in the quests' debriefs
 * (`story-scenes-lodestone.js`).
 *
 *   pair-repel     two electrons forced into one orbital shove each other and sit higher; spread over two equal orbitals they sit lower (q1 s1)
 *   ion-reorder    iron's ladder: as it becomes an ion 3d sinks below 4s, so both 4s electrons leave from the top (q1 s4)
 *   pair-leaves    after 4s is empty, the electron sharing an orbital is pushed out first (q1 s5)
 *   inner-hold     two outer electrons drift off easily; an inner one is held close by the nucleus, and its bar is far taller (q2 s1)
 *   pair-vs-lone   Mn²⁺ (five lone electrons) and Fe²⁺ (one pair) each lose one: Fe²⁺'s paired electron costs less (q2 s4)
 *   ammonia-swap   four waters round Cu²⁺ leave one by one as ammonia takes each place; the solution deepens to dark blue (q3 s1)
 *   bond-pairs     an ordinary bond (one electron from each H) beside a coordinate bond (both from N's lone pair) (q3 s3)
 *   cl-room        four big chloride ions fit round Cu²⁺; a fifth touches them and is pushed off (q3 s5)
 *   chelate-grip   three en molecules close onto Ni²⁺, each by both of its nitrogens (q3 s7)
 *   crowded        six waters fill the places round Fe³⁺; a seventh comes in, finds no room, and drifts off (q3)
 *   photon-lift    a photon whose energy matches the gap is taken in and lifts the d electron across it (q5 s3)
 *   gap-widen      a new ligand widens the gap; the photon that fits it moves toward violet, and the colour seen changes (q5 s5)
 *   no-lift        three ions under light: no d electron, some, all ten; only the middle one can lift one across the gap (q5 s7)
 *   two-gaps       a narrow and a wide gap side by side, each taking in the photon that fits it (q5 s8)
 *   spins-align    in a field, lone electrons' arrows swing into line and the sample is drawn in; paired arrows cancel (q6 s1)
 *   d5-gaps        five electrons go in one at a time: across a narrow gap they spread out (five lone), under a wide one they pair (q6)
 */

import { paintPlate } from './explainer-kit.js';

const BG = '#0d0c0a';
const S4 = '#c9a35a';
const D3 = '#6f8fb0';
const P3 = '#8f6a8a';
const E = '#e8dcc0';
const STEEL = '#6b625a';
const DIM = '#544e46';
const AMBER = '#e59b24';
const METAL = '#b88a5a';
const O_COL = '#c2443a';
const H_COL = '#e8e2d4';
const BANDS = { violet: '#7a5bb8', blue: '#3f6fc4', green: '#4f9a52', yellow: '#d8c23e', orange: '#dc8a32', red: '#c2443a' };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = v => { const t = clamp(v, 0, 1); return t * t * (3 - 2 * t); };
/** 0..1 across [a, b] of the loop time. */
const seg = (t, a, b) => ease((t - a) / (b - a));
const lerp = (a, b, u) => a + (b - a) * u;

/** One electron as an arrow, up or down, centred at x, y. */
function arrow(ctx, x, y, len, up, col = E, a = 1) {
  if (a <= 0) return;
  ctx.save();
  ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(2, len * 0.09);
  const d = up ? -1 : 1; const hd = len * 0.3;
  ctx.beginPath(); ctx.moveTo(x, y - d * len / 2); ctx.lineTo(x, y + d * (len / 2 - hd * 0.7)); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + d * len / 2); ctx.lineTo(x - hd * 0.6, y + d * (len / 2 - hd)); ctx.lineTo(x + hd * 0.6, y + d * (len / 2 - hd)); ctx.closePath(); ctx.fill();
  ctx.restore();
}

/** An orbital box at (x, y) top-left. */
function box(ctx, x, y, w, h, col, a = 1, lit = false) {
  ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = lit ? AMBER : col; ctx.lineWidth = lit ? 3 : 2;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

/** A row of `n` boxes with their electrons: `occ` per box (0, 1 or 2); `shake` per box in px. Returns the boxes' centres. */
function row(ctx, x, y, n, bw, bh, col, occ, { shake = [], alpha = 1, gone = [] } = {}) {
  const gap = bw * 0.18; const out = [];
  for (let i = 0; i < n; i++) {
    const bx = x + i * (bw + gap);
    box(ctx, bx, y, bw, bh, col, alpha);
    const cx = bx + bw / 2; const cy = y + bh / 2; const L = bh * 0.72; const k = shake[i] || 0;
    if (occ[i] === 1) arrow(ctx, cx, cy, L, true, E, alpha * (1 - (gone[i]?.up || 0)));
    if (occ[i] === 2) {
      arrow(ctx, cx - bw * 0.2 - k, cy, L, true, E, alpha * (1 - (gone[i]?.up || 0)));
      arrow(ctx, cx + bw * 0.2 + k, cy, L, false, E, alpha * (1 - (gone[i]?.down || 0)));
    }
    out.push({ x: cx, y: cy, bx, w: bw });
  }
  return out;
}

/** An energy axis up the left of a box. */
function energyAxis(ctx, x, y0, y1) {
  ctx.strokeStyle = STEEL; ctx.fillStyle = STEEL; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1 + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x - 6, y1 + 10); ctx.lineTo(x + 6, y1 + 10); ctx.closePath(); ctx.fill();
}

/** An electron leaving: an arrow flying up and off from (x, y) by `u` 0..1. */
function leaving(ctx, x, y, len, up, u) {
  if (u <= 0 || u >= 1) return;
  arrow(ctx, x + u * 60, y - u * 120, len, up, AMBER, 1 - u);
}

/** A lit ball. */
function ball(ctx, x, y, r, col, a = 1) {
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#fff6e0'); g.addColorStop(0.28, col); g.addColorStop(1, '#1a1612');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** A photon: a short wave packet of colour `col` travelling from x0 to x1 by `u`; `nm` sets how tight the wave is (shorter is tighter). */
function photon(ctx, x0, x1, y, u, col, nm = 550, a = 1) {
  if (u <= 0 || u >= 1 || a <= 0) return;
  const x = lerp(x0, x1, u); const lam = 10 + (nm - 400) * 0.06; const L = 70;
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = col; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let s = 0; s <= L; s += 2) {
    const env = Math.sin(Math.PI * s / L);
    const yy = y + Math.sin((s / lam) * Math.PI * 2) * 9 * env;
    if (s === 0) ctx.moveTo(x - L + s, yy); else ctx.lineTo(x - L + s, yy);
  }
  ctx.stroke(); ctx.restore();
}

/** A split ladder: three lower boxes, two upper, `gap` px apart. Returns the box centres (0-2 lower, 3-4 upper). */
function split(ctx, x, yLow, gap, bw, bh, occ, { alpha = 1, lift = null } = {}) {
  const lower = row(ctx, x, yLow, 3, bw, bh, D3, occ.slice(0, 3), { alpha, gone: lift ? { [lift.from]: { up: lift.u > 0 ? 1 : 0 } } : [] });
  const upX = x + (bw * 1.18) * 0.5;
  const upper = row(ctx, upX, yLow - gap - bh, 2, bw, bh, D3, occ.slice(3), { alpha });
  // The gap, bracketed.
  ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = AMBER; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.6;
  const gx = x + 3 * bw * 1.18 + 10;
  ctx.beginPath(); ctx.moveTo(gx, yLow); ctx.lineTo(gx, yLow - gap); ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(gx - 5, yLow); ctx.lineTo(gx + 5, yLow); ctx.moveTo(gx - 5, yLow - gap); ctx.lineTo(gx + 5, yLow - gap); ctx.stroke();
  ctx.restore();
  // An electron crossing the gap.
  if (lift && lift.u > 0) {
    const a = lower[lift.from]; const z = upper[lift.to - 3];
    const u = ease(lift.u);
    arrow(ctx, lerp(a.x, z.x, u), lerp(a.y, z.y, u), bh * 0.72, true, u >= 1 ? E : AMBER);
  }
  return { lower, upper, gx };
}

/* ------------------------------------------------------------------ q1 */

/** Left: two electrons pushed into one orbital tremble apart and the pair sits higher. Right: the same two in two orbitals, calm, lower. */
function pairRepel(ctx, b, { clock }) {
  const t = clock % 6;
  const bw = b.w * 0.09; const bh = bw * 1.15; const base = b.y + b.h * 0.72;
  energyAxis(ctx, b.x + 10, base + bh, b.y + 12);
  // Left: forced pair.
  const lx = b.x + b.w * 0.14;
  const drop = seg(t, 0.2, 1.2);
  const crowd = seg(t, 1.4, 2.6);
  const rise = crowd * bh * 0.9;
  const shake = crowd * Math.sin(clock * 38) * bw * 0.07;
  const y = base - rise;
  row(ctx, lx, y, 3, bw, bh, D3, [crowd > 0.02 ? 2 : 1, 0, 0], { shake: [shake] });
  if (crowd <= 0.02) arrow(ctx, lx + bw / 2 + bw * 0.2, lerp(b.y + 10, y + bh / 2, drop), bh * 0.72, false, AMBER, drop > 0 ? 1 : 0);
  if (crowd > 0.2) {
    // The shove between them, both ways.
    ctx.strokeStyle = AMBER; ctx.globalAlpha = 0.4 + 0.4 * Math.abs(Math.sin(clock * 9)); ctx.lineWidth = 2;
    const cx = lx + bw / 2; const cy = y + bh / 2;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * bw * 0.05, cy - bh * 0.5); ctx.lineTo(cx + s * bw * 0.34, cy - bh * 0.62); ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  // Right: spread out.
  const rx = b.x + b.w * 0.58;
  row(ctx, rx, base, 3, bw, bh, D3, [1, drop >= 1 ? 1 : 0, 0]);
  if (drop < 1) arrow(ctx, rx + bw * 1.18 + bw / 2, lerp(b.y + 10, base + bh / 2, drop), bh * 0.72, true, AMBER, drop > 0 ? 1 : 0);
  // Where each pair of electrons sits: a level line across.
  ctx.setLineDash([3, 5]); ctx.strokeStyle = DIM; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(b.x + 20, base + bh / 2); ctx.lineTo(b.x + b.w - 10, base + bh / 2); ctx.stroke(); ctx.setLineDash([]);
}

/** Iron, neutral to Fe²⁺: 3d glides below 4s as the first electron leaves, and both 4s electrons leave from the top. */
function ionReorder(ctx, b, { clock }) {
  const t = clock % 8;
  const bw = b.w * 0.07; const bh = bw * 1.15;
  const yHigh = b.y + b.h * 0.22; const yLow = b.y + b.h * 0.66;
  energyAxis(ctx, b.x + 10, b.y + b.h - 8, b.y + 10);
  const flip = seg(t, 1.2, 3.0);
  const out1 = clamp((t - 1.2) / 1.6, 0, 1);
  const out2 = clamp((t - 3.6) / 1.6, 0, 1);
  const y4s = lerp(yLow, yHigh, flip); const y3d = lerp(yHigh, yLow + bh * 0.2, flip);
  const sx = b.x + b.w * 0.22; const dx = b.x + b.w * 0.38;
  const sOcc = t < 1.2 ? 2 : t < 3.6 ? 1 : 0;
  row(ctx, sx, y4s, 1, bw, bh, S4, [sOcc]);
  row(ctx, dx, y3d, 5, bw, bh, D3, [2, 1, 1, 1, 1]);
  const c = sx + bw / 2;
  if (t >= 1.2) leaving(ctx, c + bw * 0.2, lerp(yLow, y4s, 0.5) + bh / 2, bh * 0.72, false, out1);
  if (t >= 3.6) leaving(ctx, c, y4s + bh / 2, bh * 0.72, true, out2);
}

/** Cobalt(II) to cobalt(III): 4s is gone, and of the 3d electrons the one sharing an orbital is pushed out. */
function pairLeaves(ctx, b, { clock }) {
  const t = clock % 6;
  const bw = b.w * 0.09; const bh = bw * 1.15; const y = b.y + b.h * 0.55;
  energyAxis(ctx, b.x + 10, b.y + b.h - 8, b.y + 10);
  const x = b.x + b.w * 0.2;
  const shove = seg(t, 0.6, 2.0);
  const out = clamp((t - 2.2) / 1.6, 0, 1);
  const gone = t >= 2.2;
  const sh = (gone ? 0 : shove) * Math.sin(clock * 34) * bw * 0.06;
  const occ = [2, gone ? 1 : 2, 1, 1, 1];
  const cs = row(ctx, x, y, 5, bw, bh, D3, occ, { shake: [sh, sh] });
  // The pairs push apart; the second pair's down electron goes.
  if (gone) leaving(ctx, cs[1].x + bw * 0.2, cs[1].y, bh * 0.72, false, out);
}

/* ------------------------------------------------------------------ q2 */

/** A nucleus with an inner shell close in and two outer electrons far out: the outer two drift away; an inner one tries and is pulled back. */
function innerHold(ctx, b, { clock }) {
  const t = clock % 9;
  const cx = b.x + b.w * 0.32; const cy = b.y + b.h * 0.52;
  const rIn = b.h * 0.15; const rOut = b.h * 0.38;
  ctx.strokeStyle = 'rgba(143,106,138,0.35)'; ctx.beginPath(); ctx.arc(cx, cy, rIn, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(201,163,90,0.25)'; ctx.beginPath(); ctx.arc(cx, cy, rOut, 0, Math.PI * 2); ctx.stroke();
  ball(ctx, cx, cy, b.h * 0.07, AMBER);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + clock * 0.8;
    let r = rIn;
    if (i === 0) {
      // The inner electron that is tried: out a little, then pulled back.
      const k = clamp((t - 5) / 2.4, 0, 1);
      r = rIn + Math.sin(Math.PI * k) * rIn * 0.9;
    }
    ball(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, b.h * 0.025, P3);
  }
  const outs = [clamp((t - 0.8) / 1.8, 0, 1), clamp((t - 2.8) / 1.8, 0, 1)];
  outs.forEach((u, i) => {
    const a = i * Math.PI + clock * 0.35;
    const r = rOut + ease(u) * b.w * 0.5;
    ball(ctx, cx + Math.cos(a) * r, cy + Math.sin(a) * r, b.h * 0.03, S4, 1 - u * 0.9);
  });
  // The cost of each: two short bars, then a tall one.
  const bx = b.x + b.w * 0.72; const base = b.y + b.h - 12; const bwid = b.w * 0.06;
  const hs = [0.12, 0.24, 0.92];
  const grow = [outs[0], outs[1], clamp((t - 5) / 1.2, 0, 1)];
  ctx.strokeStyle = STEEL; ctx.beginPath(); ctx.moveTo(bx - 8, base); ctx.lineTo(bx + 3 * bwid * 1.5, base); ctx.stroke();
  hs.forEach((h, i) => {
    ctx.fillStyle = i < 2 ? S4 : P3;
    const hh = h * (b.h - 30) * ease(grow[i]);
    ctx.fillRect(bx + i * bwid * 1.5, base - hh, bwid, hh);
  });
}

/** Mn²⁺ (five lone) and Fe²⁺ (one pair): each loses one 3d electron; the bar beside each grows to what it cost. */
function pairVsLone(ctx, b, { clock }) {
  const t = clock % 7;
  const bw = b.w * 0.06; const bh = bw * 1.1;
  const rows = [{ y: b.y + b.h * 0.2, occ: [1, 1, 1, 1, 1], cost: 0.82, from: 4, up: true }, { y: b.y + b.h * 0.62, occ: [2, 1, 1, 1, 1], cost: 0.66, from: 0, up: false }];
  const x = b.x + b.w * 0.1;
  const out = clamp((t - 1.6) / 1.6, 0, 1);
  rows.forEach((r, k) => {
    const shake = k === 1 && t < 1.6 ? Math.sin(clock * 34) * bw * 0.06 * seg(t, 0.2, 1.2) : 0;
    const occ = r.occ.slice();
    if (t >= 1.6) occ[r.from] -= 1;
    const cs = row(ctx, x, r.y, 5, bw, bh, D3, occ, { shake: [shake] });
    if (t >= 1.6) leaving(ctx, cs[r.from].x + (k === 1 ? bw * 0.2 : 0), cs[r.from].y, bh * 0.72, r.up, out);
    // The bar.
    const bx = b.x + b.w * 0.7; const maxW = b.w * 0.26;
    ctx.fillStyle = 'rgba(111,143,176,0.25)'; ctx.fillRect(bx, r.y + bh * 0.2, maxW, bh * 0.6);
    ctx.fillStyle = D3; ctx.fillRect(bx, r.y + bh * 0.2, maxW * r.cost * ease(out), bh * 0.6);
  });
}

/* ------------------------------------------------------------------ q3 */

/** A water molecule: red O with two white H, bent, facing angle `a` (the O's lone pair side toward the metal). */
function water(ctx, x, y, r, a, alpha = 1) {
  const hOff = 0.95 * r; const spread = 0.91; // half of 104.5°
  for (const s of [-1, 1]) {
    const ha = a + Math.PI + s * spread;
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = '#8a8174'; ctx.lineWidth = r * 0.22;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ha) * hOff * 1.25, y + Math.sin(ha) * hOff * 1.25); ctx.stroke(); ctx.restore();
    ball(ctx, x + Math.cos(ha) * hOff * 1.25, y + Math.sin(ha) * hOff * 1.25, r * 0.55, H_COL, alpha);
  }
  ball(ctx, x, y, r, O_COL, alpha);
}

/** Fe³⁺ with six waters in its places (four round it, one above and one below drawn in depth); a seventh drifts in, bumps, drifts away. */
function crowded(ctx, b, { clock }) {
  const t = clock % 8;
  const cx = b.x + b.w * 0.4; const cy = b.y + b.h * 0.5; const R = b.h * 0.36; const r = b.h * 0.075;
  // The far axial water first, then the metal, then the four around it and the near one.
  const spots = [
    { x: cx + R * 0.32, y: cy - R * 0.34, a: Math.atan2(R * 0.34, -R * 0.32), s: 0.8 },
    { x: cx - R, y: cy, a: 0 }, { x: cx + R, y: cy, a: Math.PI }, { x: cx, y: cy - R * 0.92, a: Math.PI / 2 }, { x: cx, y: cy + R * 0.92, a: -Math.PI / 2 },
    { x: cx - R * 0.32, y: cy + R * 0.34, a: Math.atan2(-R * 0.34, R * 0.32), s: 1.15 }
  ];
  const bond = (x, y) => { ctx.strokeStyle = 'rgba(184,175,160,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke(); };
  bond(spots[0].x, spots[0].y); water(ctx, spots[0].x, spots[0].y, r * spots[0].s, spots[0].a);
  for (const sp of spots.slice(1, 5)) bond(sp.x, sp.y);
  ball(ctx, cx, cy, r * 1.5, METAL);
  for (const sp of spots.slice(1)) { if (sp.s) bond(sp.x, sp.y); water(ctx, sp.x, sp.y, r * (sp.s || 1), sp.a); }
  // The seventh: comes in from the right toward the gap between two, is bumped, and leaves.
  const come = seg(t, 0.5, 3.0); const go = seg(t, 3.6, 6.4);
  const tx = cx + R * 1.25; const ty = cy - R * 0.6;
  const sx = b.x + b.w * 0.95; const sy = b.y + b.h * 0.12;
  const x7 = go > 0 ? lerp(tx, sx, go) : lerp(sx, tx, come);
  const y7 = go > 0 ? lerp(ty, b.y + b.h * 0.9, go) : lerp(sy, ty, come);
  const jolt = t > 3.0 && t < 3.6 ? Math.sin((t - 3) * 30) * r * 0.25 : 0;
  water(ctx, x7 + jolt, y7, r, Math.PI * 0.8, 1 - go * 0.6);
}

/** Ammonia: blue N with three white H, its lone pair side toward angle `a`. */
function ammonia(ctx, x, y, r, a, alpha = 1) {
  for (const deg of [-62, 0, 62]) {
    const ha = a + Math.PI + (deg * Math.PI) / 180;
    ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = '#8a8174'; ctx.lineWidth = r * 0.22;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(ha) * r * 1.25, y + Math.sin(ha) * r * 1.25); ctx.stroke(); ctx.restore();
    ball(ctx, x + Math.cos(ha) * r * 1.25, y + Math.sin(ha) * r * 1.25, r * 0.5, H_COL, alpha);
  }
  ball(ctx, x, y, r, D3, alpha);
}

/** Cu²⁺ with four waters in its plane: one by one a water lets go and drifts off as an ammonia comes in to its place; the solution deepens. */
function ammoniaSwap(ctx, b, { clock }) {
  const t = clock % 10;
  const cx = b.x + b.w * 0.42; const cy = b.y + b.h * 0.5; const R = b.h * 0.3; const r = b.h * 0.065;
  const done = clamp((t - 0.6) / 2, 0, 4);
  // The solution behind: pale blue to deep blue as ammonia takes the places.
  ctx.fillStyle = `rgba(${lerp(143, 59, done / 4)},${lerp(180, 63, done / 4)},${lerp(216, 158, done / 4)},0.18)`;
  ctx.fillRect(b.x, b.y, b.w, b.h);
  const dirs = [[-1, 0], [0, -1], [1, 0], [0, 1]];
  ball(ctx, cx, cy, r * 1.4, METAL);
  dirs.forEach(([dx, dy], i) => {
    const u = clamp(done - i, 0, 1);
    const px = cx + dx * R; const py = cy + dy * R; const a = Math.atan2(-dy, -dx);
    // The water leaves outward and fades; the ammonia comes from further out to the same place.
    if (u < 1) {
      const wx = px + dx * R * 1.2 * ease(u) + dy * R * 0.4 * ease(u); const wy = py + dy * R * 1.2 * ease(u) - dx * R * 0.4 * ease(u);
      water(ctx, wx, wy, r, a, 1 - ease(u));
    }
    if (u > 0) {
      const k = ease(u);
      ctx.strokeStyle = `rgba(184,175,160,${0.5 * k})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
      ammonia(ctx, px + dx * R * 1.4 * (1 - k), py + dy * R * 1.4 * (1 - k), r, a, k);
    } else {
      ctx.strokeStyle = 'rgba(184,175,160,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();
    }
  });
  ball(ctx, cx, cy, r * 1.4, METAL);
}

/** Two bonds forming side by side, each electron in its owner's colour. Left: two H atoms, one electron each, meet in the middle. Right: N
 *  brings its lone pair (two of its own) to Cu²⁺, which brings none. */
function bondPairs(ctx, b, { clock }) {
  const t = clock % 6;
  const u = seg(t, 0.8, 2.6);
  const cy = b.y + b.h * 0.5; const r = b.h * 0.1;
  const eR = b.h * 0.028;
  // Left pair: H ... H.
  const lx = b.x + b.w * 0.22; const gapL = lerp(b.w * 0.16, b.w * 0.075, u);
  const h1 = lx - gapL; const h2 = lx + gapL;
  ball(ctx, h1, cy, r * 0.8, H_COL); ball(ctx, h2, cy, r * 0.8, S4);
  ball(ctx, lerp(h1 + r * 0.95, lx, u), cy - eR * 1.6 * u, eR, H_COL);
  ball(ctx, lerp(h2 - r * 0.95, lx, u), cy + eR * 1.6 * u, eR, S4);
  // Right pair: N (with its lone pair) and Cu²⁺.
  const rx = b.x + b.w * 0.7; const gapR = lerp(b.w * 0.2, b.w * 0.12, u);
  const nx = rx - gapR; const ux = rx + gapR;
  ammonia(ctx, nx, cy, r, 0);
  ball(ctx, ux, cy, r * 1.3, METAL);
  const mid = lerp(nx + r * 1.15, rx, u);
  ball(ctx, mid, cy - eR * 1.6, eR, D3); ball(ctx, mid, cy + eR * 1.6, eR, D3);
  // A steady bond line once the pair sits between them.
  if (u > 0.95) {
    ctx.strokeStyle = 'rgba(184,175,160,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(h1, cy); ctx.lineTo(h2, cy); ctx.moveTo(nx + r, cy); ctx.lineTo(ux - r * 1.3, cy); ctx.stroke();
  }
}

/** Big chloride ions around Cu²⁺: four fit, set as far apart as they can (a tetrahedron); a fifth comes in, touches them, and is pushed off. */
function clRoom(ctx, b, { clock }) {
  const t = clock % 8;
  const cx = b.x + b.w * 0.4; const cy = b.y + b.h * 0.52; const R = b.h * 0.3; const r = b.h * 0.12;
  const spots = [[0, -1, 0.15], [-0.94, 0.34, 0.1], [0.94, 0.34, 0.1], [0.2, 0.7, 1]].map(([x, y, z]) => ({ x: cx + x * R, y: cy + y * R, z }));
  const back = spots.filter(s0 => s0.z < 0.5); const front = spots.filter(s0 => s0.z >= 0.5);
  const bond = sp => { ctx.strokeStyle = 'rgba(184,175,160,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(sp.x, sp.y); ctx.stroke(); };
  back.forEach(sp => { bond(sp); ball(ctx, sp.x, sp.y, r, '#7fa04a'); });
  ball(ctx, cx, cy, r * 0.75, METAL);
  front.forEach(sp => { bond(sp); ball(ctx, sp.x, sp.y, r * 1.05, '#7fa04a'); });
  const come = seg(t, 0.6, 3.0); const go = seg(t, 3.6, 6.2);
  const tx = cx + R * 0.95; const ty = cy - R * 0.95;
  const sx = b.x + b.w * 0.95; const sy = b.y + b.h * 0.12;
  const x5 = go > 0 ? lerp(tx, sx, go) : lerp(sx, tx, come);
  const y5 = go > 0 ? lerp(ty, b.y + b.h * 0.8, go) : lerp(sy, ty, come);
  const jolt = t > 3.0 && t < 3.6 ? Math.sin((t - 3) * 30) * r * 0.15 : 0;
  ball(ctx, x5 + jolt, y5, r, '#7fa04a', 1 - go * 0.6);
}

/** Ni²⁺ gripped by three en molecules, one after another: each brings both its nitrogens round to two neighbouring places. */
function chelateGrip(ctx, b, { clock }) {
  const t = clock % 9;
  const cx = b.x + b.w * 0.42; const cy = b.y + b.h * 0.5; const R = b.h * 0.34; const r = b.h * 0.06;
  const pairs = [[[-1, 0], [0, -1]], [[1, 0], [0, 1]], [[-0.42, 0.55], [0.42, -0.55]]];
  ball(ctx, cx, cy, r * 1.5, METAL);
  pairs.forEach((pr, k) => {
    const u = seg(t, 0.5 + k * 2, 2.0 + k * 2);
    if (u <= 0) return;
    // Arrives from outside, its two ends closing onto the two places.
    const far = (1 - u) * R * 1.4;
    const pts = pr.map(([dx, dy]) => ({ x: cx + dx * (R + far) , y: cy + dy * (R + far) }));
    const mx = cx + (pr[0][0] + pr[1][0]) * (R + far) * 0.95; const my = cy + (pr[0][1] + pr[1][1]) * (R + far) * 0.95;
    ctx.globalAlpha = u;
    ctx.strokeStyle = '#dfd0a8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); ctx.quadraticCurveTo(mx, my, pts[1].x, pts[1].y); ctx.stroke();
    if (u > 0.9) { ctx.strokeStyle = 'rgba(184,175,160,0.55)'; ctx.lineWidth = 3; for (const p0 of pts) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p0.x, p0.y); ctx.stroke(); } }
    for (const q of [0.36, 0.64]) ball(ctx, (1 - q) * (1 - q) * pts[0].x + 2 * q * (1 - q) * mx + q * q * pts[1].x, (1 - q) * (1 - q) * pts[0].y + 2 * q * (1 - q) * my + q * q * pts[1].y, r * 0.65, '#55524c', u);
    for (const p0 of pts) ball(ctx, p0.x, p0.y, r, D3, u);
    ctx.globalAlpha = 1;
  });
  ball(ctx, cx, cy, r * 1.5, METAL);
}

/* ------------------------------------------------------------------ q5 */

/** One d electron in the lower set; a photon of the matching colour comes in, is taken in, and the electron crosses the gap. */
function photonLift(ctx, b, { clock }) {
  const t = clock % 6;
  const bw = b.w * 0.07; const bh = bw * 1.1; const yLow = b.y + b.h * 0.72; const gap = b.h * 0.34;
  const x = b.x + b.w * 0.52;
  energyAxis(ctx, x - 22, yLow + bh, b.y + 12);
  const hit = 2.2;
  const lift = clamp((t - hit) / 0.9, 0, 1);
  const ld = split(ctx, x, yLow, gap, bw, bh, lift >= 1 ? [0, 0, 0, 1, 0] : [1, 0, 0, 0, 0], { lift: lift > 0 && lift < 1 ? { from: 0, to: 3, u: lift } : null });
  void ld;
  photon(ctx, b.x + 10, x + bw / 2, yLow - gap * 0.4, clamp(t / hit, 0, 1), BANDS.green, 520);
}

/** Copper in water, then ammonia: the gap widens and the photon that fits moves from red to orange; the vial's colour shifts with it. */
function gapWiden(ctx, b, { clock }) {
  const t = clock % 9;
  const bw = b.w * 0.06; const bh = bw * 1.1; const yLow = b.y + b.h * 0.76;
  const w = seg(t, 3.2, 4.6);
  const gap = lerp(b.h * 0.26, b.h * 0.38, w);
  const x = b.x + b.w * 0.42;
  energyAxis(ctx, x - 22, yLow + bh, b.y + 10);
  const cycle = t < 3.2 ? t : t - 4.6;
  const lift = t >= 3.2 && t < 4.6 ? 0 : clamp((cycle - 1.6) / 0.8, 0, 1);
  split(ctx, x, yLow, gap, bw, bh, lift >= 1 ? [2, 2, 2, 2, 1].map((v, i) => (i === 2 ? 1 : i === 4 ? 2 : v)) : [2, 2, 2, 2, 1], { lift: lift > 0 && lift < 1 ? { from: 2, to: 4, u: lift } : null });
  const col = w < 0.5 ? BANDS.red : BANDS.orange; const nm = w < 0.5 ? 660 : 605;
  if (!(t >= 3.2 && t < 4.6)) photon(ctx, b.x + 6, x + bw, yLow - gap * 0.45, clamp(cycle / 1.6, 0, 1), col, nm);
  // The vial: the light that is left, pale blue then deep blue-violet.
  const vx = b.x + b.w * 0.82; const vy = b.y + b.h * 0.3; const vw = b.w * 0.07; const vh = b.h * 0.52;
  ctx.fillStyle = w < 0.5 ? '#8fb4d8' : '#3b3f9e';
  ctx.globalAlpha = 0.9; ctx.fillRect(vx, vy + vh * 0.25, vw, vh * 0.75); ctx.globalAlpha = 1;
  ctx.strokeStyle = '#cfd8de'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(vx, vy + vh); ctx.lineTo(vx + vw, vy + vh); ctx.lineTo(vx + vw, vy); ctx.stroke();
}

/** Three ladders under the same light: no d electron, one, all ten. Only the middle one lifts an electron; light passes the other two. */
function noLift(ctx, b, { clock }) {
  const t = clock % 6;
  const bw = b.w * 0.035; const bh = bw * 1.15; const yLow = b.y + b.h * 0.74; const gap = b.h * 0.3;
  const cases = [[0, 0, 0, 0, 0], [1, 0, 0, 0, 0], [2, 2, 2, 2, 2]];
  const lift = clamp((t - 2.0) / 0.9, 0, 1);
  cases.forEach((occ, k) => {
    const x = b.x + b.w * (0.08 + k * 0.33);
    const can = occ.slice(0, 3).some(v => v > 0) && occ.slice(3).some(v => v < 2);
    const shown = can && lift >= 1 ? [0, 0, 0, 1, 0] : occ;
    split(ctx, x, yLow, gap, bw, bh, shown, { lift: can && lift > 0 && lift < 1 ? { from: 0, to: 3, u: lift } : null });
    // The photon: taken in where an electron can cross, passing through (and on) where none can.
    const px0 = x - b.w * 0.07; const px1 = x + b.w * 0.2;
    if (can) photon(ctx, px0, x + bw, yLow - gap * 0.45, clamp(t / 2.0, 0, 1), BANDS.green, 520);
    else photon(ctx, px0, px1, yLow - gap * 0.45, clamp(t / 3.4, 0, 1), BANDS.green, 520);
  });
}

/** A narrow gap takes in a red photon, a wide gap a blue one; each vial shows the colour opposite. */
function twoGaps(ctx, b, { clock }) {
  const t = clock % 6;
  const bw = b.w * 0.04; const bh = bw * 1.1; const yLow = b.y + b.h * 0.78;
  const sides = [{ x: b.x + b.w * 0.1, gap: b.h * 0.22, col: BANDS.red, nm: 660, vial: '#5f9e86' }, { x: b.x + b.w * 0.58, gap: b.h * 0.46, col: BANDS.blue, nm: 465, vial: '#d9a03a' }];
  const lift = clamp((t - 2.0) / 0.9, 0, 1);
  sides.forEach(sd => {
    split(ctx, sd.x, yLow, sd.gap, bw, bh, lift >= 1 ? [1, 2, 2, 1, 0] : [2, 2, 2, 0, 0], { lift: lift > 0 && lift < 1 ? { from: 0, to: 3, u: lift } : null });
    photon(ctx, sd.x - b.w * 0.08, sd.x + bw, yLow - sd.gap * 0.5, clamp(t / 2.0, 0, 1), sd.col, sd.nm);
    const vx = sd.x + b.w * 0.27; const vy = b.y + b.h * 0.3; const vw = b.w * 0.045; const vh = b.h * 0.5;
    ctx.fillStyle = sd.vial; ctx.globalAlpha = 0.9; ctx.fillRect(vx, vy + vh * 0.25, vw, vh * 0.75); ctx.globalAlpha = 1;
    ctx.strokeStyle = '#cfd8de'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(vx, vy + vh); ctx.lineTo(vx + vw, vy + vh); ctx.lineTo(vx + vw, vy); ctx.stroke();
  });
}

/* ------------------------------------------------------------------ q6 */

/** Two samples between magnet poles. Field on: the lone electrons' arrows swing into line and their sample slides toward the field; the
 *  paired one's arrows cancel and it stays. */
function spinsAlign(ctx, b, { clock }) {
  const t = clock % 8;
  const on = seg(t, 1.0, 2.0) * (1 - seg(t, 6.6, 7.6));
  // The poles: two dark blocks, one each side, the field between them shown as faint lines once on.
  const py0 = b.y + b.h * 0.12; const ph = b.h * 0.76; const pw = b.w * 0.07;
  ctx.fillStyle = '#5a3f3a'; ctx.fillRect(b.x + 4, py0, pw, ph);
  ctx.fillStyle = '#3a4250'; ctx.fillRect(b.x + b.w - pw - 4, py0, pw, ph);
  if (on > 0.02) {
    ctx.strokeStyle = `rgba(184,175,160,${0.4 * on})`; ctx.setLineDash([5, 5]);
    for (const f of [0.2, 0.5, 0.8]) { const y = py0 + ph * f; ctx.beginPath(); ctx.moveTo(b.x + pw + 6, y); ctx.lineTo(b.x + b.w - pw - 6, y); ctx.stroke(); }
    ctx.setLineDash([]);
  }
  const L = b.h * 0.12;
  const samples = [{ y: b.y + b.h * 0.3, lone: true }, { y: b.y + b.h * 0.72, lone: false }];
  samples.forEach((sm, k) => {
    const drift = sm.lone ? on * b.w * 0.1 : 0;
    for (let i = 0; i < 4; i++) {
      const x = b.x + b.w * (0.3 + i * 0.12) + drift;
      const y = sm.y + Math.sin(i * 1.7) * b.h * 0.04;
      ball(ctx, x, y, b.h * 0.035, METAL);
      if (sm.lone) {
        // One free arrow per ion: tumbling when off, swinging toward the field's direction when on, still jostling.
        const rand = Math.sin(clock * (1.3 + i * 0.4) + i * 2.1 + k) * Math.PI;
        const a = lerp(rand, Math.sin(clock * 4 + i) * 0.25, on);
        drawSpin(ctx, x + b.h * 0.06, y, L, a, E);
      } else {
        drawSpin(ctx, x + b.h * 0.08, y - b.h * 0.02, L * 0.85, Math.sin(clock + i) * 0.1, 'rgba(232,220,192,0.45)');
        drawSpin(ctx, x + b.h * 0.08, y + b.h * 0.02, L * 0.85, Math.PI + Math.sin(clock + i) * 0.1, 'rgba(232,220,192,0.45)');
      }
    }
  });
}

function drawSpin(ctx, x, y, len, a, col) {
  const dx = Math.cos(a) * len / 2; const dy = Math.sin(a) * len / 2;
  ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(x - dx, y - dy); ctx.lineTo(x + dx * 0.6, y + dy * 0.6); ctx.stroke();
  const hx = x + dx; const hy = y + dy; const ux = Math.cos(a); const uy = Math.sin(a); const hd = len * 0.32;
  ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - ux * hd - uy * hd * 0.55, hy - uy * hd + ux * hd * 0.55); ctx.lineTo(hx - ux * hd + uy * hd * 0.55, hy - uy * hd - ux * hd * 0.55); ctx.closePath(); ctx.fill();
}

/** Five d electrons go in, one at a time, beside two ladders: a narrow gap (smaller than the pairing cost, drawn as a violet bar) where they
 *  spread to all five orbitals, and a wide gap (bigger than the pairing cost) where they pair in the lower three. */
function d5Gaps(ctx, b, { clock }) {
  const t = clock % 9;
  const bw = b.w * 0.045; const bh = bw * 1.1; const yLow = b.y + b.h * 0.8;
  const pairH = b.h * 0.3;
  const narrow = [[1, 0, 0, 0, 0], [1, 1, 0, 0, 0], [1, 1, 1, 0, 0], [1, 1, 1, 1, 0], [1, 1, 1, 1, 1]];
  const wide = [[1, 0, 0, 0, 0], [1, 1, 0, 0, 0], [1, 1, 1, 0, 0], [2, 1, 1, 0, 0], [2, 2, 1, 0, 0]];
  const k = clamp(Math.floor((t - 0.4) / 1.1), -1, 4);
  [{ x: b.x + b.w * 0.06, gap: pairH * 0.55, seq: narrow }, { x: b.x + b.w * 0.55, gap: pairH * 1.45, seq: wide }].forEach(sd => {
    const occ = k < 0 ? [0, 0, 0, 0, 0] : sd.seq[k];
    const ld = split(ctx, sd.x, yLow, sd.gap, bw, bh, occ);
    // The pairing cost beside the gap, to the same scale.
    ctx.fillStyle = P3; ctx.fillRect(ld.gx + 10, yLow - pairH, 8, pairH);
    // The newest electron drops in, lit.
    if (k >= 0) {
      const prev = k ? sd.seq[k - 1] : [0, 0, 0, 0, 0];
      const i = occ.findIndex((v, j) => v !== prev[j]);
      const u = clamp(((t - 0.4) - k * 1.1) / 0.5, 0, 1);
      if (u < 1 && i >= 0) {
        const c = i < 3 ? ld.lower[i] : ld.upper[i - 3];
        arrow(ctx, c.x + (occ[i] === 2 ? bw * 0.2 : 0), lerp(c.y - 50, c.y, ease(u)), bh * 0.72, occ[i] !== 2, AMBER);
      }
    }
  });
}

export const LODESTONE_ANIMS = {
  'pair-repel': pairRepel, 'ion-reorder': ionReorder, 'pair-leaves': pairLeaves, 'inner-hold': innerHold, 'pair-vs-lone': pairVsLone,
  crowded, 'ammonia-swap': ammoniaSwap, 'bond-pairs': bondPairs, 'cl-room': clRoom, 'chelate-grip': chelateGrip, 'photon-lift': photonLift, 'gap-widen': gapWiden, 'no-lift': noLift, 'two-gaps': twoGaps, 'spins-align': spinsAlign, 'd5-gaps': d5Gaps
};

/** Paint animation `name` into box `b` of `ctx`. */
export function paintLodestoneAnim(ctx, name, b, opts = {}) {
  const fn = LODESTONE_ANIMS[name];
  if (!fn) return;
  ctx.save();
  try { fn(ctx, b, { clock: opts.clock ?? 0 }); } finally { ctx.restore(); }
}

/** Stand animation `spec.scene` under a reward card. Returns a stop function. With `still` it draws one late frame and stops. */
export function mountLodestoneAnim(view, spec, still = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 420;
  canvas.style.cssText = 'display:block;width:100%;height:100%;box-sizing:border-box;object-fit:contain;background:#0d0c0a;border:1px solid var(--border-durasteel);';
  view.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const box = { x: 30, y: 30, w: 900, h: 360 };
  const paint = clock => {
    paintPlate(ctx, canvas.width, canvas.height, clock);
    paintLodestoneAnim(ctx, spec.scene, box, { clock });
  };
  if (still) { paint(5.9); return () => canvas.remove(); }
  let raf = 0;
  const t0 = performance.now();
  const loop = now => { paint((now - t0) / 1000); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); canvas.remove(); };
}
