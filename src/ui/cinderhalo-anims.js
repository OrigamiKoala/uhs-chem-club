/**
 * cinderhalo-anims.js — Cinder Halo's (unit14, nuclear chemistry) explainer animations, drawn on a 2D canvas.
 *
 * Each painter draws one mechanism from a bench on a 900 × 360 field from `t` (seconds), looping. No words are drawn: only nuclei with their
 * nucleons, atoms, shields, tracks, tubes, bars and squares of the chart. Colours are the benches' own (`nuke-draw.js`): protons rust,
 * neutrons grey, alpha tracks amber, beta tracks blue, gamma a pale wave. They stand under a stage's reward card (`mountCinderhaloAnim`,
 * from a `reward.model` of type `cinderhalo-scene`) and replay in the quests' debriefs (`story-scenes-cinderhalo.js`).
 *
 *   ore-tracks    a radioactive rock fires tracks into its counter tube; a plain rock's tube only meets the odd stray (q1 s1)
 *   lead-housing  strays reach a bare tube from every side; lead closes round it and stops nearly all of them (q1 s2)
 *   alpha-out     two protons and two neutrons leave a uranium nucleus together (q1 s3)
 *   cold-hot      cold atoms hardly move, hot ones shake; both samples' nuclei decay at the same moments (q1 s5)
 *   heat-wall     tracks stop inside a steel wall, and the atoms they hit shake harder and harder (q1 s7)
 *   warm-cold     a drum warmed by a pipe sends out nothing; a cold drum sends out tracks (q1 s8)
 *   plates-sort   gamma goes straight between charged plates, beta bends sharply toward the positive one (q2 s1)
 *   plates-alpha  a heavy alpha bends only a little, toward the negative plate (q2 s2)
 *   plates-all    all three between the plates (debrief)
 *   shields       alpha stops in paper, beta in aluminum, most gamma in thick lead (q2 s4)
 *   dense-trail   through living cells alpha breaks molecules packed into two cells, beta a few over many, gamma hardly any (q2 s5)
 *   mixed-ag      alpha and gamma from one source, met by paper, then aluminum, then lead (q2 s6)
 *   mixed-bg      beta and gamma from one source, met the same way (boss p2)
 *   beta          a neutron turns into a proton as an electron leaves (q3 s3)
 *   positron      a proton turns into a neutron as a positron leaves (q3 s4)
 *   capture       an inner electron falls into the nucleus, and a proton turns into a neutron (q3 s5)
 *   gamma-drop    a shaking nucleus gives off a wave and settles, its nucleons unchanged (q3 s6)
 *   series-walk   uranium-238's fourteen steps down the chart to lead-206 (debrief)
 *   pairs-light   light stable nuclei: as many neutrons as protons (q4 s1)
 *   pairs-heavy   heavier stable nuclei: the neutrons pull ahead (debrief)
 *   repel-hold    one proton repels every other proton; the strong force holds only its neighbours; neutrons add hold alone (q4 s3)
 *   move-beta, move-positron, move-alpha   the decay's step across the chart onto a stable square (q4 s4, s5, s6)
 *   halve-1, halve-2, halve-3              a grid of nuclei through one, two and three half-lives, its bars halving (q5)
 *   two-samples   a big and a small sample reach half in the same time (q5 s4)
 *   vial-match    readings land on one of three falling curves (q5 s7)
 *   join-mass     four nucleons join; a wave leaves and their mass bar comes up short (q6 s2)
 *   pull-apart    a light, a middling and a heavy nucleus taken apart; the bar is the work done for each nucleon (q6 s4)
 *   fission       a slow neutron splits uranium-235 into two nuclei and three neutrons (q6 s5)
 *   chain         rods out, fissions triple each generation; rods taking two of three, one follows one (q6 s6)
 *   fusion        two hydrogen-2 nuclei join into helium-4 and a wave leaves (q6 s7)
 *   ice-can       three cans, hot, mild and frozen: only the frozen one sends out tracks (boss p1)
 */

import { nucleusOf, turned } from '../learn/table/kits/nuke-pack.js';
import { stable, BE_PER_NUCLEON } from '../learn/engine/nucdata.js';

import { paintPlate } from './explainer-kit.js';

const BG = '#0d0c0a';
const P = '#d96b38';
const N = '#a8a294';
const ALPHA = '#d99e42';
const BETA = '#7f9fd0';
const POS = '#c98fb0';
const GAMMA = '#e0dab4';
const AMBER = '#e59b24';
const ION = '#e5be72';
const STEEL = '#8d887c';
const DARK = '#2a2620';
const LEAD = '#5b6068';
const BONE = '#e8dcc0';
const TAU = Math.PI * 2;

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = v => { const x = clamp(v); return x * x * (3 - 2 * x); };
const seg = (t, a, b) => ease((t - a) / (b - a));
const lerp = (a, b, u) => a + (b - a) * u;
/** A steady 0..1 for a whole number: the same sample every loop. */
const rnd = k => { const v = Math.sin(k * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const mix = (a, b, k) => {
  const q = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); const A = q(a); const B = q(b); const u = clamp(k);
  return `#${A.map((v, i) => Math.round(lerp(v, B[i], u)).toString(16).padStart(2, '0')).join('')}`;
};

function ball(ctx, x, y, r, c, a = 1) {
  if (a <= 0 || r <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.08, x, y, r);
  g.addColorStop(0, mix(c, '#ffffff', 0.5)); g.addColorStop(0.45, c); g.addColorStop(1, mix(c, '#000000', 0.6));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.restore();
}
function line(ctx, x0, y0, x1, y1, c, w = 2, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore();
}
function rect(ctx, x, y, w, h, fill, stroke = null, lw = 2) {
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); }
}
/** A gamma ray: a short wave packet whose front is at (x, y), travelling along `ang`. */
function wave(ctx, x, y, ang = 0, a = 1, L = 78) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(ang); ctx.strokeStyle = GAMMA; ctx.lineWidth = 3; ctx.beginPath();
  for (let s = 0; s <= L; s += 2) { const yy = Math.sin((s / 15) * TAU) * 10 * Math.sin((Math.PI * s) / L); if (s) ctx.lineTo(s - L, yy); else ctx.moveTo(-L, yy); }
  ctx.stroke(); ctx.restore();
}
/** A charged particle at the head of its fading track. */
function track(ctx, x0, y0, x1, y1, c, r = 6, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, c);
  ctx.strokeStyle = g; ctx.lineWidth = r * 0.7; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.restore();
  ball(ctx, x1, y1, r, c, a);
}
/** An alpha particle: two protons and two neutrons, two by two. */
const alphaAt = (ctx, x, y, r, a = 1) => [[-1, -1, P], [1, -1, N], [-1, 1, N], [1, 1, P]].forEach(([dx, dy, c]) => ball(ctx, x + dx * r * 0.85, y + dy * r * 0.85, r, c, a));

const CACHE = new Map();
const nucOf = (Z, n) => { const k = `${Z}:${n}`; if (!CACHE.has(k)) CACHE.set(k, nucleusOf(Z, n)); return CACHE.get(k); };
/** Where every nucleon of a nucleus is on the page, back to front. `rn` is a nucleon's radius in px. */
function placed(nuc, cx, cy, rn, { turn = 0, shake = 0, t = 0 } = {}) {
  return nuc.pts.map((p0, i) => {
    const q = turned(p0, turn, 0.35);
    return { i, x: cx + q.x * rn * 2 + Math.sin(t * 9 + i * 2.4) * shake, y: cy + q.y * rn * 2 + Math.cos(t * 8 + i * 1.7) * shake, z: q.z, p: nuc.isP[i] };
  }).sort((a, b) => a.z - b.z);
}
function nucleus(ctx, Z, n, cx, cy, rn, o = {}) {
  const nuc = nucOf(Z, n); const at = placed(nuc, cx, cy, rn, o);
  for (const q of at) { if (o.skip?.has(q.i)) continue; let c = q.p ? P : N; if (o.dim) c = mix(c, BG, o.dim); ball(ctx, q.x, q.y, rn, c, o.a ?? 1); }
  return at;
}
/** A counter's tube with its window toward the left; it lights when something gets in. */
function tube(ctx, x, y, lit = 0, w = 120, h = 46) {
  rect(ctx, x, y - h / 2, w, h, mix('#3a352e', AMBER, lit * 0.75), STEEL, 3);
  rect(ctx, x - 8, y - h / 2 + 5, 8, h - 10, '#c9bfae');
}
const ROCK = [[-1, 0.15], [-0.72, -0.62], [-0.1, -0.86], [0.55, -0.66], [0.98, -0.05], [0.72, 0.62], [0.05, 0.8], [-0.66, 0.68]];
function rock(ctx, x, y, s, c) {
  ctx.fillStyle = c; ctx.strokeStyle = mix(c, '#ffffff', 0.25); ctx.lineWidth = 2; ctx.beginPath();
  ROCK.forEach(([a, b], i) => (i ? ctx.lineTo(x + a * s, y + b * s) : ctx.moveTo(x + a * s, y + b * s))); ctx.closePath(); ctx.fill(); ctx.stroke();
  line(ctx, x - s * 0.4, y - s * 0.5, x + s * 0.1, y + s * 0.1, mix(c, '#000000', 0.35), 2); line(ctx, x + s * 0.1, y + s * 0.1, x + s * 0.6, y - s * 0.1, mix(c, '#000000', 0.35), 2);
}

/* ------------------------------------------------------------------ quest 1 */

function oreTracks(ctx, t) {
  for (const [y, hot] of [[95, true], [265, false]]) {
    let lit = 0;
    if (hot) for (let k = 0; k < 7; k++) {
      const u = (t * 0.55 + k / 7) % 1; const a = (rnd(k) - 0.5) * 0.24;
      const x = lerp(170, 660, u); const yy = y + (x - 170) * Math.tan(a) * 0.32;
      if (x < 650) track(ctx, Math.max(170, x - 70), y + (Math.max(170, x - 70) - 170) * Math.tan(a) * 0.32, x, yy, ALPHA, 6); else lit = 1;
    }
    else {
      const u = (t / 5) % 1; const x = lerp(900, 720, u * 3); const yy = lerp(y - 100, y, u * 3);
      if (u < 0.33) track(ctx, x + 40, yy - 24, x, yy, BONE, 4); else if (u < 0.4) lit = 1;
    }
    rock(ctx, 130, y, 58, hot ? '#5d5a3c' : '#5a4640');
    tube(ctx, 660, y, lit);
  }
}

function leadHousing(ctx, t) {
  const s = t % 9; const shut = seg(s, 3.4, 4.6) * (1 - seg(s, 8.4, 9)); const cx = 450; const cy = 180;
  let lit = 0;
  for (let k = 0; k < 12; k++) {
    const ang = (k / 12) * TAU + rnd(k) * 0.4; const u = (t * 0.32 + rnd(k + 40)) % 1;
    const wall = shut > 0.5 ? (k === 5 ? 34 : 118) : 34;
    const d = lerp(430, 20, u); const a = d < wall ? 0 : 1;
    if (!a) { if (wall === 34 && d > 22) lit = 1; continue; }
    const X = q => cx + Math.cos(ang) * q; const Y = q => cy + Math.sin(ang) * q * 0.72;
    track(ctx, X(d + 60), Y(d + 60), X(d), Y(d), BONE, 4);
  }
  tube(ctx, cx - 56, cy, lit);
  if (shut > 0) {
    const g = lerp(260, 0, shut);
    ctx.save(); ctx.globalAlpha = shut;
    for (const d of [-1, 1]) { rect(ctx, cx - 120, cy + d * (76 + g) - 20, 240, 40, LEAD, '#868c95', 2); rect(ctx, cx + d * (110 + g) - 20, cy - 56, 40, 112, LEAD, '#868c95', 2); }
    ctx.restore();
  }
}

function alphaOut(ctx, t) {
  const s = t % 7; const k = seg(s, 1.6, 4.6); const cx = 300; const cy = 180;
  const nuc = nucOf(92, 146); const at = placed(nuc, cx, cy, 11, { turn: 0.4, shake: 1.2, t });
  const front = [...at].filter(q => q.z > 0).sort((a, b) => (b.x - a.x));
  const four = [...front.filter(q => q.p).slice(0, 2), ...front.filter(q => !q.p).slice(0, 2)]; const ids = new Set(four.map(q => q.i));
  nucleus(ctx, 92, 146, cx, cy, 11, { turn: 0.4, shake: 1.2, t, skip: ids, dim: 0.35 * seg(s, 0.8, 1.6) });
  const spot = [[-1, -1], [1, 1], [1, -1], [-1, 1]];
  const ax = lerp(cx + 120, 960, k); const j = seg(s, 1.0, 1.9);
  four.forEach((q, i) => ball(ctx, lerp(q.x, ax + spot[i][0] * 12, j), lerp(q.y, cy + spot[i][1] * 12, j), lerp(11, 14, j), q.p ? P : N, 1 - seg(s, 6.4, 7)));
}

/** A square of atoms, shaking by `shake` px; `fires(i, t)` gives an atom's age since it decayed (or null). */
function atoms(ctx, x, y, cols, rows, gap, r, shake, t, c, fires) {
  const out = [];
  for (let i = 0; i < cols * rows; i++) {
    const ax = x + (i % cols) * gap + Math.sin(t * (5 + rnd(i) * 3) + i * 2.1) * shake; const ay = y + Math.floor(i / cols) * gap + Math.cos(t * (5 + rnd(i + 9) * 3) + i * 1.3) * shake;
    const age = fires?.(i, t);
    out.push({ x: ax, y: ay, age, i });
    ball(ctx, ax, ay, r, age != null ? mix('#ffd27a', c, age / 0.6) : c);
  }
  for (const a of out) if (a.age != null) { const ang = rnd(a.i + 77) * TAU; const d = 40 + a.age * 190; const back = Math.max(r, d - 60); track(ctx, a.x + Math.cos(ang) * back, a.y + Math.sin(ang) * back, a.x + Math.cos(ang) * d, a.y + Math.sin(ang) * d, ALPHA, 5, 1 - a.age / 1.1); }
  return out;
}
function coldHot(ctx, t) {
  const fires = (i, tt) => { const at = [3, 11, 18, 7, 14, 1]; const k = at.indexOf(i); if (k < 0) return null; const age = (tt % 7.2) - k * 1.2; return age >= 0 && age < 1.1 ? age : null; };
  for (const [x, shake, tint] of [[20, 1, '#7d8aa0'], [470, 11, '#b0644a']]) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, 10, 410, 340); ctx.clip();
    rect(ctx, x, 10, 410, 340, mix(tint, BG, 0.82));
    atoms(ctx, x + 65, 60, 5, 4, 70, 22, shake, t, mix('#8f8a5a', tint, 0.35), fires);
    ctx.restore(); rect(ctx, x, 10, 410, 340, null, tint, 3);
  }
}

function heatWall(ctx, t) {
  const s = t % 10; const heat = clamp(s / 8);
  rock(ctx, 110, 180, 74, '#5d5a3c');
  const hits = [];
  for (let k = 0; k < 9; k++) {
    const t0 = 0.4 + k; const u = (s - t0) / 0.9; const row = [2, 0, 4, 1, 3, 2, 4, 0, 3][k]; const col = [1, 0, 1, 2, 0, 0, 0, 1, 1][k];
    const X = 480 + col * 72; const Y = 36 + row * 72;
    if (u > 0 && u < 1) { const x = lerp(170, X - 24, u); const y = lerp(180, Y, u); track(ctx, lerp(x, 170, 0.25), lerp(y, 180, 0.25), x, y, ALPHA, 7); }
    if (u >= 1 && u < 2) hits.push([row, col, u - 1]);
  }
  for (let r = 0; r < 5; r++) for (let c = 0; c < 6; c++) {
    const near = hits.find(h => h[0] === r && h[1] === c); const sh = 1.2 + heat * 10 * (1 - c * 0.05) + (near ? 9 * (1 - near[2]) : 0); const i = r * 6 + c;
    ball(ctx, 480 + c * 72 + Math.sin(t * 13 + i * 2.3) * sh, 36 + r * 72 + Math.cos(t * 12 + i * 1.6) * sh, 26, near ? mix('#ffd27a', STEEL, near[2]) : mix(STEEL, '#c4583a', heat * 0.7));
  }
}

/** A drum seen from the side. `c` its paint, lifted toward red by `warm`. */
function drum(ctx, x, y, w, h, warm, frost = 0) {
  const c = mix(mix('#5c6660', '#b5482e', warm), '#a9bccb', frost * 0.7);
  rect(ctx, x - w / 2, y - h / 2, w, h, c, mix(c, '#ffffff', 0.3), 3);
  for (const k of [0.33, 0.66]) line(ctx, x - w / 2, y - h / 2 + h * k, x + w / 2, y - h / 2 + h * k, mix(c, '#000000', 0.4), 5);
}
function drumTracks(ctx, x, y, w, h, t, tubeX) {
  let lit = 0;
  for (let k = 0; k < 6; k++) { const u = (t * 0.6 + k / 6) % 1; const X = lerp(x + w / 2, tubeX, u); const Y = y + (rnd(k + 5) - 0.5) * h * 0.4; if (u < 0.95) track(ctx, Math.max(x + w / 2, X - 60), Y, X, Y, GAMMA, 5); else lit = 1; }
  return lit;
}
function warmCold(ctx, t) {
  for (const [y, hot] of [[92, true], [268, false]]) {
    if (hot) { const g = 0.6 + 0.2 * Math.sin(t * 2); rect(ctx, 40, y - 80, 34, 160, mix('#6b4a38', '#d9622e', g), '#a8765a', 3); for (let k = 0; k < 4; k++) { const u = (t * 0.5 + k / 4) % 1; ball(ctx, lerp(80, 140, u), y - 54 + k * 36, 5, '#d9622e', 1 - u); } }
    drum(ctx, 220, y, 140, 150, hot ? 0.8 : 0);
    const lit = hot ? 0 : drumTracks(ctx, 220, y, 140, 150, t, 650);
    tube(ctx, 660, y, lit);
  }
}
function iceCan(ctx, t) {
  [[62, 0.8, 0], [180, 0.15, 0], [298, 0, 1]].forEach(([y, warm, frost]) => {
    drum(ctx, 200, y, 150, 92, warm, frost);
    const lit = frost ? drumTracks(ctx, 200, y, 150, 92, t, 650) : 0;
    tube(ctx, 660, y, lit);
  });
}

/* ------------------------------------------------------------------ quest 2 */

/** Charged plates, positive above and negative below, and the beams named in `kinds` between them. */
function plates(ctx, t, kinds) {
  const x0 = 250; const x1 = 690;
  rect(ctx, x0, 20, x1 - x0, 22, '#a85a3e'); rect(ctx, x0, 318, x1 - x0, 22, '#4f6a98');
  for (let x = x0 + 30; x < x1; x += 54) { line(ctx, x - 8, 31, x + 8, 31, BONE, 3); line(ctx, x, 23, x, 39, BONE, 3); line(ctx, x - 8, 329, x + 8, 329, BONE, 3); }
  const bend = { gamma: 0, beta: -0.00098, alpha: 0.00026 };
  const Y = (kind, x) => 180 + bend[kind] * Math.max(0, Math.min(x, x1) - x0) ** 2 + (x > x1 ? 2 * bend[kind] * (x1 - x0) * (x - x1) : 0);
  kinds.forEach((kind, i) => {
    ctx.save(); ctx.strokeStyle = { gamma: GAMMA, beta: BETA, alpha: ALPHA }[kind]; ctx.globalAlpha = 0.35; ctx.lineWidth = 2; ctx.beginPath();
    let end = 880; for (let x = 130; x <= 880; x += 6) { const y = Y(kind, x); if (y < 44) { end = x; break; } if (x === 130) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); ctx.restore();
    for (let k = 0; k < 2; k++) {
      const u = (t * 0.28 + k / 2 + i / (2 * kinds.length)) % 1; const x = lerp(130, end, u); const y = Y(kind, x); const ang = Math.atan2(Y(kind, x + 4) - y, 4);
      if (kind === 'gamma') { if (u > 0.09) wave(ctx, x, y, ang); } else if (kind === 'beta') track(ctx, x - 40, Y(kind, x - 40), x, y, BETA, 8); else alphaAt(ctx, x, y, 9);
    }
  });
  rect(ctx, 40, 130, 100, 100, LEAD, '#868c95', 3); rect(ctx, 120, 172, 22, 16, BG);
}

const SHEETS = [['paper', '#d8cfb8', 8], ['aluminum', '#a5abb2', 26], ['lead', LEAD, 84]];
function rays(ctx, t, kind, y, stopX, share = 0, end = 905) {
  const x0 = 130;
  for (let k = 0; k < 4; k++) {
    const n = Math.floor(t * 0.32 + k / 4); const u = (t * 0.32 + k / 4) % 1; const through = rnd(n * 7 + k * 3 + 1) < share;
    const x = lerp(x0, 1000, u); const lim = through ? end : stopX; const yy = y + (k % 2 ? 9 : -9);
    if (x > lim) { const past = (x - lim) / 60; if (!through && lim < end && past < 1) ball(ctx, lim, yy, 10 * (1 - past), ION, 0.8 * (1 - past)); continue; }
    if (kind === 'gamma') wave(ctx, x, yy, 0, 1, 60); else if (kind === 'alpha') alphaAt(ctx, x, yy, 8); else track(ctx, Math.max(x0, x - 46), yy, x, yy, BETA, 8);
  }
}
function shields(ctx, t) {
  const X = [330, 500, 680];
  SHEETS.forEach(([, c, w], i) => rect(ctx, X[i], 14, w, 332, c, mix(c, '#ffffff', 0.3), 2));
  rays(ctx, t, 'alpha', 70, X[0]); rays(ctx, t, 'beta', 180, X[1] + 12); rays(ctx, t, 'gamma', 290, X[2] + 55, 0.12);
  [70, 180, 290].forEach(y => rect(ctx, 50, y - 32, 80, 64, '#4a443a', STEEL, 3));
}
/** One source giving off two radiations, met by paper, by aluminum and by lead in three rows. */
function mixed(ctx, t, kinds) {
  SHEETS.forEach(([name, c, w], i) => {
    const y = 62 + i * 118; const x = 430;
    rect(ctx, x, y - 50, w, 100, c, mix(c, '#ffffff', 0.3), 2);
    kinds.forEach((k, j) => {
      const stops = k === 'alpha' || (k === 'beta' && name !== 'paper') || (k === 'gamma' && name === 'lead');
      rays(ctx, t + j * 0.4, k, y + (j ? 24 : -24), stops ? x + (k === 'alpha' ? 0 : w * 0.6) : 772, 0, 772);
    });
    rect(ctx, 50, y - 42, 80, 84, '#4a443a', STEEL, 3);
    tube(ctx, 780, y, kinds.some(k => !(k === 'alpha' || (k === 'beta' && name !== 'paper') || (k === 'gamma' && name === 'lead'))) ? 0.7 : 0, 110, 92);
  });
}

function denseTrail(ctx, t) {
  const s = t % 7; const cw = 96; const x0 = 90;
  [['alpha', 2, 26, 60], ['beta', 8, 3, 180], ['gamma', 8, 1, 300]].forEach(([kind, cells, breaks, y]) => {
    for (let c = 0; c < 8; c++) { rect(ctx, x0 + c * cw + 3, y - 48, cw - 6, 96, '#4a2f2c', '#8a5a52', 2); ball(ctx, x0 + c * cw + cw * 0.5, y - 26, 12, '#6f4a63'); }
    const end = x0 + cells * cw - 10; const u = clamp((s - 0.4) / (kind === 'gamma' ? 1.4 : 3.4)); const x = lerp(30, end, u);
    for (let i = 0; i < breaks; i++) { const bx = x0 + 8 + ((i + 0.5) / breaks) * (end - x0 - 8); if (bx < x) { const by = y + 14 + (rnd(i * 5 + cells) - 0.5) * 34; ball(ctx, bx - 5, by - 3, 5, ION); ball(ctx, bx + 6, by + 4, 4, '#e0694a'); } }
    if (u < 1) { if (kind === 'gamma') wave(ctx, x, y + 14, 0, 1, 50); else if (kind === 'beta') track(ctx, x - 30, y + 14, x, y + 14, BETA, 7); else alphaAt(ctx, x, y + 14, 8); }
    ball(ctx, 30, y + 10, 14, '#8f8a5a');
  });
}

/* ------------------------------------------------------------------ quest 3 */

/** A nucleus in which one nucleon turns; `mode` beta, positron or capture. */
function turnOne(ctx, t, Z, n, rn, mode) {
  const s = t % 7; const cx = mode === 'capture' ? 450 : 330; const cy = 180; const nuc = nucOf(Z, n); const wantP = mode !== 'beta';
  const at = placed(nuc, cx, cy, rn, { turn: 0.5, shake: 1, t });
  const it = [...at].reverse().find(q => q.p === wantP && Math.hypot(q.x - cx, q.y - cy) < rn * 4) || at.at(-1);
  const hush = 0.6 * seg(s, 0.6, 1.4) * (1 - seg(s, 5.4, 6.2)); const turnAt = mode === 'capture' ? 3.2 : 2.2;
  nucleus(ctx, Z, n, cx, cy, rn, { turn: 0.5, shake: 1, t, skip: new Set([it.i]), dim: hush });
  const k = seg(s, turnAt - 0.3, turnAt + 0.5); const flash = clamp(1 - Math.abs(s - turnAt) / 0.5);
  ball(ctx, it.x, it.y, rn * 1.12, mix(mix(wantP ? P : N, wantP ? N : P, k), '#fff0c8', flash * 0.7));
  if (mode === 'capture') {
    const R = 150; const u = seg(s, 1.6, turnAt); const a = s < 1.6 ? s * 1.3 : 1.6 * 1.3; const sx = cx + Math.cos(a) * R; const sy = cy + Math.sin(a) * R;
    ctx.save(); ctx.strokeStyle = '#5d6d8a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke(); ctx.restore();
    ball(ctx, cx + Math.cos(s * 1.3 + 2.6) * R, cy + Math.sin(s * 1.3 + 2.6) * R, 10, BETA);
    if (u < 1) ball(ctx, lerp(sx, it.x, u), lerp(sy, it.y, u), 10, BETA);
  } else { const u = clamp((s - turnAt) / 2.4); if (u > 0 && u < 1) { const x = lerp(it.x, 940, u); const y = lerp(it.y, 120, u); track(ctx, lerp(x, it.x, 0.12), lerp(y, it.y, 0.12), x, y, mode === 'beta' ? BETA : POS, 11); } }
}
function gammaDrop(ctx, t) {
  const s = t % 7; const calm = seg(s, 2.4, 3.0) * (1 - seg(s, 6.4, 7));
  nucleus(ctx, 43, 56, 330, 180, 14, { turn: 0.4, shake: lerp(6, 0.8, calm), t: t * 1.6 });
  const u = clamp((s - 2.4) / 2.2); if (u > 0 && u < 1) wave(ctx, lerp(470, 980, u), 180, 0, 1, 110);
}

/* ------------------------------------------------------------------ the chart */

const STEP = { alpha: [-2, -2], beta: [1, -1], positron: [-1, 1] };
function squares(ctx, z, n) {
  const cell = Math.min(860 / (z[1] - z[0] + 1), 340 / (n[1] - n[0] + 1)); const x0 = 450 - (cell * (z[1] - z[0] + 1)) / 2; const y0 = 180 - (cell * (n[1] - n[0] + 1)) / 2;
  const X = Z => x0 + (Z - z[0]) * cell; const Y = q => y0 + (n[1] - q) * cell;
  for (let Z = z[0]; Z <= z[1]; Z++) for (let q = n[0]; q <= n[1]; q++) rect(ctx, X(Z) + 1, Y(q) + 1, cell - 2, cell - 2, stable(Z, q) ? AMBER : '#1c1915', '#38322b', 1);
  return { X: Z => X(Z) + cell / 2, Y: q => Y(q) + cell / 2, cell };
}
function chartMove(ctx, t, kind, Z, q, z, n) {
  const s = t % 5.5; const G = squares(ctx, z, n); const [dZ, dN] = STEP[kind]; const k = seg(s, 1.2, 2.8);
  const x0 = G.X(Z); const y0 = G.Y(q); const x = lerp(x0, G.X(Z + dZ), k); const y = lerp(y0, G.Y(q + dN), k); const h = G.cell * 0.5;
  if (k > 0) line(ctx, x0, y0, x, y, BONE, 4);
  rect(ctx, x0 - h, y0 - h, 2 * h, 2 * h, null, '#8d887c', 2);
  rect(ctx, x - h, y - h, 2 * h, 2 * h, null, BONE, 5);
}
const SERIES = ['alpha', 'beta', 'beta', 'alpha', 'alpha', 'alpha', 'alpha', 'alpha', 'beta', 'beta', 'alpha', 'beta', 'beta', 'alpha'];
function seriesWalk(ctx, t) {
  const s = (t * 1.6) % (SERIES.length + 4); const G = squares(ctx, [80, 93], [122, 147]); let Z = 92; let q = 146; const w = 3;
  SERIES.forEach((m, i) => {
    const u = clamp(s - i); if (u <= 0) return; const [a, b] = STEP[m];
    line(ctx, G.X(Z), G.Y(q), G.X(Z + a * u), G.Y(q + b * u), m === 'alpha' ? ALPHA : BETA, w); if (u >= 1) { Z += a; q += b; } else { Z += a * u; q += b * u; }
  });
  ball(ctx, G.X(Z), G.Y(q), 9, BONE);
}

/* ------------------------------------------------------------------ quest 4 */

/** Nuclei side by side, each over two columns: its protons and its neutrons, to one scale. */
function pairs(ctx, t, list, rn, unit) {
  const s = t % 8;
  list.forEach(([Z, n], i) => {
    const cx = 900 * ((i + 0.5) / list.length); const k = seg(s, 0.4 + i * 1.1, 1.4 + i * 1.1);
    nucleus(ctx, Z, n, cx, 92, rn, { turn: t * 0.2 });
    rect(ctx, cx - 44, 344 - Z * unit * k, 36, Z * unit * k, P); rect(ctx, cx + 8, 344 - n * unit * k, 36, n * unit * k, N);
    line(ctx, cx - 58, 346, cx + 58, 346, STEEL, 3);
    line(ctx, cx - 44, 344 - Z * unit * k, cx + 44, 344 - Z * unit * k, BONE, 2, k * 0.8);
  });
}
function repelHold(ctx, t) {
  const s = t % 9; const nuc = nucOf(26, 30); const at = placed(nuc, 450, 180, 28, { turn: 0.5, shake: 0.7, t }); const by = []; at.forEach(q => { by[q.i] = q; });
  const it = at.filter(q => q.p && q.z > 0.4).sort((a, b) => a.x - b.x)[0]; const far = seg(s, 0.6, 1.2) * (1 - seg(s, 4, 4.5)); const near = seg(s, 4.6, 5.2) * (1 - seg(s, 8.3, 8.9));
  const nb = new Set(nuc.touch[it.i]);
  for (const q of at) { const on = q === it || (far > 0 && q.p) || (near > 0 && nb.has(q.i)); const c = q.p ? P : N; ball(ctx, q.x, q.y, 28 * 0.8, on ? c : mix(c, BG, 0.62 * Math.max(far, near))); }
  let k = 0;
  for (const q of at) if (q.p && q !== it) { k++; const u = clamp(far * 26 - k * 0.3); line(ctx, it.x, it.y, lerp(it.x, q.x, u), lerp(it.y, q.y, u), '#ff9a62', 2.6, far * 0.95); }
  for (const i of nb) line(ctx, it.x, it.y, by[i].x, by[i].y, AMBER, 14, near * 0.95);
  ball(ctx, it.x, it.y, 28, mix(P, '#ffffff', 0.25));
}

/* ------------------------------------------------------------------ quest 5 */

const ORDER = new Map();
/** The order in which a grid's `n` nuclei decay: chance, the same every loop. */
const orderOf = n => { if (!ORDER.has(n)) ORDER.set(n, [...Array(n).keys()].sort((a, b) => rnd(a * 3 + n) - rnd(b * 3 + n)).reduce((m, id, k) => { m[id] = k; return m; }, [])); return ORDER.get(n); };
function dots(ctx, x, y, side, n, left) {
  const c = Math.sqrt(n); const g = side / c; const ord = orderOf(n);
  for (let i = 0; i < n; i++) ball(ctx, x + (i % c + 0.5) * g, y + (Math.floor(i / c) + 0.5) * g, g * 0.42, ord[i] < n - left ? '#59667c' : ALPHA);
}
const halfAt = (s, steps) => { const h = clamp((s - 0.8) / 2.2, 0, steps); return h; };
function halving(ctx, t, steps) {
  const s = t % (0.8 + 2.2 * steps + 2.4); const h = halfAt(s, steps); const N0 = 256; dots(ctx, 60, 20, 320, N0, Math.round(N0 * 2 ** -h));
  const w = 84; const gap = 26; const x0 = 470; line(ctx, x0 - 14, 342, 890, 342, STEEL, 3);
  for (let k = 0; k <= steps; k++) if (h >= k - 1e-6) rect(ctx, x0 + k * (w + gap), 340 - 310 * 2 ** -k, w, 310 * 2 ** -k, k === Math.floor(h + 1e-6) ? AMBER : '#a06f24');
}
function twoSamples(ctx, t) {
  const s = t % 7; const h = clamp((s - 0.8) / 3.2); const f = 2 ** -h;
  [[40, 280, 256], [500, 140, 64]].forEach(([x, side, n]) => {
    dots(ctx, x, 180 - side / 2, side, n, Math.round(n * f)); const bx = x + side + 36;
    rect(ctx, bx, 40, 40, 280, DARK, STEEL, 2); rect(ctx, bx, 40 + 280 * (1 - f), 40, 280 * f, ALPHA); line(ctx, bx - 12, 180, bx + 52, 180, BONE, 3);
  });
}
function vialMatch(ctx, t) {
  const s = t % 8; const x0 = 90; const x1 = 860; const y = v => 330 - 300 * v; const X = u => lerp(x0, x1, u);
  line(ctx, x0, 20, x0, 330, STEEL, 3); line(ctx, x0, 330, x1, 330, STEEL, 3);
  const k = seg(s, 4.8, 5.6);
  [1.8, 6.01, 192].forEach((hf, i) => { ctx.save(); ctx.strokeStyle = i === 1 ? mix('#8d887c', AMBER, k) : '#8d887c'; ctx.globalAlpha = i === 1 ? 1 : 1 - 0.6 * k; ctx.lineWidth = i === 1 ? 3 + 2 * k : 3; ctx.beginPath(); for (let u = 0; u <= 1.001; u += 0.02) ctx.lineTo(X(u), y(2 ** (-18 * u / hf))); ctx.stroke(); ctx.restore(); });
  for (let i = 0; i <= 6; i++) { const a = seg(s, 0.4 + i * 0.6, 0.7 + i * 0.6); ball(ctx, X(i / 6), lerp(y(2 ** (-3 * i / 6.01)) - 40, y(2 ** (-3 * i / 6.01)), a), 11, BONE, a); }
}

/* ------------------------------------------------------------------ quest 6 */

/** Two bodies of nucleons (or four loose ones) come together; a wave leaves; the mass bar under them comes up short. */
function join(ctx, t, from, short) {
  const s = t % 7.5; const k = seg(s, 1.0, 2.8); const cx = 450; const cy = 130; const r = 32;
  const home = [[-1, -1, P], [1, -1, N], [-1, 1, N], [1, 1, P]];
  home.forEach(([dx, dy, c], i) => { const [fx, fy] = from[i]; const j = (1 - k) * Math.sin(t * 3 + i) * 3; ball(ctx, lerp(cx + fx, cx + dx * r * 0.9, k) + j, lerp(cy + fy, cy + dy * r * 0.9, k) + j, r, c); });
  const u = clamp((s - 2.8) / 2.0); if (u > 0 && u < 1) wave(ctx, lerp(cx + 90, 1000, u), cy, 0, 1, 110);
  // The bar: the part that is lost is drawn larger than life, or it could not be seen.
  const w = 560; const lost = w * short; const m = seg(s, 2.8, 3.6);
  rect(ctx, cx - w / 2, 288, w - lost, 40, '#a79c8c'); ctx.save(); ctx.globalAlpha = 1 - m; rect(ctx, cx + w / 2 - lost, 288, lost, 40, AMBER); ctx.restore(); rect(ctx, cx - w / 2, 288, w, 40, null, STEEL, 2);
}
const LOOSE = [[-230, -40], [190, -70], [-150, 70], [240, 60]];
const PAIRS = [[-270, 0], [250, 0], [-212, 0], [308, 0]];

const PULL = [['H-2', 1, 1, 30], ['Fe-56', 26, 30, 12], ['U-238', 92, 146, 7]];
function pullApart(ctx, t) {
  const s = t % 7; const max = 9.4;
  PULL.forEach(([name, Z, n, rn], i) => {
    const be = BE_PER_NUCLEON.find(b => b.name === name).be; const cx = 120 + i * 300; const work = clamp((s - 0.6) / 4) * max; const u = clamp(work / be); const a = 1 + 0.75 * u * u;
    // The nucleons come apart as the work is done; once all of it is done they are free.
    for (const q of placed(nucOf(Z, n), 0, 0, rn, { turn: 0.5, shake: u >= 1 ? 2.5 : 0.6, t: t * 0.5 })) ball(ctx, cx + q.x * a, 180 + q.y * a, rn * 0.96, q.p ? P : N);
    const bx = cx + 128; const f = Math.min(work, be) / max; rect(ctx, bx, 40, 30, 280, DARK, STEEL, 2); rect(ctx, bx, 40 + 280 * (1 - f), 30, 280 * f, AMBER);
  });
}

function fission(ctx, t) {
  const s = t % 8; const cy = 180; const k = seg(s, 2.4, 5.4); const hit = s >= 1.6;
  if (!hit) { nucleus(ctx, 92, 143, 450, cy, 11, { turn: 0.4, shake: 1, t }); ball(ctx, lerp(40, 340, clamp(s / 1.6)), cy, 12, N); return; }
  const wob = 1 - seg(s, 2.4, 3); const st = clamp((s - 1.6) / 0.8);
  if (s < 2.4) { nucleus(ctx, 92, 144, 450, cy, 11, { turn: 0.4, shake: 2 + st * 7, t: t * 1.5 }); return; }
  nucleus(ctx, 56, 85, lerp(390, 190, k), cy, 11, { turn: 0.4, shake: 1 + 3 * wob, t }); nucleus(ctx, 36, 56, lerp(520, 700, k), cy, 11, { turn: 0.9, shake: 1 + 3 * wob, t });
  [[-0.55], [0.1], [0.62]].forEach(([a], i) => { const d = seg(s, 2.6, 6.6) * 520; ball(ctx, 450 + Math.sin(a * 1.6) * d * 0.5 + (i - 1) * 6, cy + (i === 1 ? 1 : -1) * d * 0.42 * Math.cos(a), 12, N); });
}
function chain(ctx, t) {
  const s = t % 9; const T = g => 0.6 + g * 1.7;
  const tree = (x0, keep, rods) => {
    let gen = [180];
    for (let g = 0; g < 4; g++) {
      const x = x0 + g * 118; const on = seg(s, T(g), T(g) + 0.3); const r = gen.length > 9 ? 5 : gen.length > 3 ? 10 : 16; const next = [];
      gen.forEach((y, i) => {
        ball(ctx, x, y, r, mix('#5d5a3c', AMBER, on)); if (g === 3 || !on) return;
        const span = 340 / (gen.length * 3); const u = clamp((s - T(g) - 0.3) / 1.4);
        for (let q = 0; q < 3; q++) {
          const live = !rods || q < keep; const ty = rods ? 180 + (q ? (q === 1 ? -95 : 95) : 0) : 180 + (i * 3 + q - (gen.length * 3 - 1) / 2) * span; const lim = live ? 1 : 0.55; const v = Math.min(u, lim);
          line(ctx, x, y, lerp(x, x + 118, v), lerp(y, ty, v), '#6b625a', 1.5, live || u < 1 ? 1 : 0.5); if (u < 1 && v < lim) ball(ctx, lerp(x, x + 118, v), lerp(y, ty, v), 5, N); if (live) next.push(ty);
        }
      });
      if (rods && g < 3) for (const d of [-1, 1]) rect(ctx, x + 58, d < 0 ? 40 : 212, 16, 108, '#4c5a4c', '#8a9a86', 2);
      if (g < 3) gen = next;
    }
  };
  tree(50, 3, false); line(ctx, 450, 20, 450, 340, '#38322b', 2); tree(510, 1, true);
}

/* ------------------------------------------------------------------ the table */

export const CINDERHALO_ANIMS = {
  'ore-tracks': oreTracks, 'lead-housing': leadHousing, 'alpha-out': alphaOut, 'cold-hot': coldHot, 'heat-wall': heatWall, 'warm-cold': warmCold, 'ice-can': iceCan,
  'plates-sort': (c, t) => plates(c, t, ['gamma', 'beta']), 'plates-alpha': (c, t) => plates(c, t, ['alpha']), 'plates-all': (c, t) => plates(c, t, ['gamma', 'beta', 'alpha']),
  shields, 'mixed-ag': (c, t) => mixed(c, t, ['alpha', 'gamma']), 'mixed-bg': (c, t) => mixed(c, t, ['beta', 'gamma']), 'dense-trail': denseTrail,
  beta: (c, t) => turnOne(c, t, 11, 13, 24, 'beta'), positron: (c, t) => turnOne(c, t, 9, 9, 26, 'positron'), capture: (c, t) => turnOne(c, t, 4, 3, 30, 'capture'), 'gamma-drop': gammaDrop,
  'series-walk': seriesWalk,
  'pairs-light': (c, t) => pairs(c, t, [[2, 2], [6, 6], [8, 8], [20, 20]], 11, 8), 'pairs-heavy': (c, t) => pairs(c, t, [[20, 20], [26, 30], [50, 70], [82, 126]], 7.5, 1.35),
  'repel-hold': repelHold,
  'move-beta': (c, t) => chartMove(c, t, 'beta', 6, 8, [2, 11], [3, 11]), 'move-positron': (c, t) => chartMove(c, t, 'positron', 8, 7, [2, 11], [3, 11]), 'move-alpha': (c, t) => chartMove(c, t, 'alpha', 84, 126, [78, 88], [120, 130]),
  'halve-1': (c, t) => halving(c, t, 1), 'halve-2': (c, t) => halving(c, t, 2), 'halve-3': (c, t) => halving(c, t, 3), 'two-samples': twoSamples, 'vial-match': vialMatch,
  'join-mass': (c, t) => join(c, t, LOOSE, 0.06), fusion: (c, t) => join(c, t, PAIRS, 0.05), 'pull-apart': pullApart, fission, chain
};

/** Paint animation `name` into box `b` of `ctx`. */
export function paintCinderhaloAnim(ctx, name, b, { clock = 0 } = {}) {
  const fn = CINDERHALO_ANIMS[name];
  if (!fn) return;
  const k = Math.min(b.w / 900, b.h / 360);
  ctx.save();
  try {
    ctx.translate(b.x + (b.w - 900 * k) / 2, b.y + (b.h - 360 * k) / 2); ctx.scale(k, k);
    ctx.beginPath(); ctx.rect(0, 0, 900, 360); ctx.clip();
    fn(ctx, clock);
  } finally { ctx.restore(); }
}

/** A moment of each animation that shows its point, for a still picture. */
export const STILL_AT = 3.4;

/** Stand animation `spec.scene` under a reward card. Returns a stop function. With `still` it draws one frame and stops. */
export function mountCinderhaloAnim(view, spec, still = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 420;
  canvas.style.cssText = 'display:block;width:100%;height:100%;box-sizing:border-box;object-fit:contain;background:#0d0c0a;border:1px solid var(--border-durasteel);';
  view.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const box = { x: 30, y: 30, w: 900, h: 360 };
  const paint = clock => {
    paintPlate(ctx, canvas.width, canvas.height, clock);
    paintCinderhaloAnim(ctx, spec.scene, box, { clock });
  };
  if (still) { paint(STILL_AT); return () => canvas.remove(); }
  let raf = 0;
  const t0 = performance.now();
  const loop = now => { paint((now - t0) / 1000); raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); canvas.remove(); };
}
