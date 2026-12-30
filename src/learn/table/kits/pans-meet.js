/**
 * kits/pans-meet.js — molecules meeting: why a coefficient becomes a power. Teeter `q2-k` 3 and `q5-ice` 1.
 *
 *   MEETING BOX (`meet`)   a close-up of a few molecules of H₂, I₂ and HI flying in straight lines and bouncing off the walls, each drawn as
 *                          its two atoms. Two molecules closer than a set distance are meeting; the box counts the meetings of each kind it
 *                          watches over the last 30 seconds. Its key doubles one gas: the meetings that need two of that gas go up four
 *                          times, the ones that need one go up twice. Only some meetings react, a share fixed at a given temperature, so a
 *                          rate follows its meetings. The motion is a pure function of the clock (straight lines folded at the walls), so a
 *                          still clock holds the box still and the same box is drawn flat and in 3D.
 *   ONE MEETING (`swap`)   one H₂ and one I₂ meet and their atoms change partners: the two molecules that fly off are both HI.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './pans-registry.js';
import { say, frameOf } from './matter-draw.js';
import { rng } from '../../engine/eqdata.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const AMBER = PLATE_COLORS.amber;
const TEXT = PLATE_COLORS.text;

/** The atoms: hydrogen small and pale, iodine large and violet (its vapour's colour). */
const ATOM = { H: { r: 0.62, ink: '#dcd6cc' }, I: { r: 1.05, ink: '#8b5fa8' } };
const MOL = { H2: ['H', 'H'], I2: ['I', 'I'], HI: ['H', 'I'] };
const NAME = { H2: 'H₂', I2: 'I₂', HI: 'HI' };
/** Two molecules whose centres are this close (table units) are meeting. */
const MEET = 2.8;
const WINDOW = 30;
const STEP = 1 / 20;

function frame(ctx, F, x, y, w, h) {
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(w)), Math.round(F.len(h)));
}

/** A coordinate folded back and forth between lo and hi: the path of a molecule bouncing off two walls. */
const fold = (v, lo, hi) => { const L = hi - lo; let m = (v - lo) % (2 * L); if (m < 0) m += 2 * L; return lo + (m <= L ? m : 2 * L - m); };

/** The molecules of a box: kind, start, velocity and spin, fixed by the seed. `counts` maps a kind to how many. */
function molecules(counts, box, seed) {
  const g = rng(seed);
  const out = [];
  for (const [kind, n] of Object.entries(counts)) for (let i = 0; i < n; i++) {
    const a = g() * Math.PI * 2; const sp = 6 + g() * 4;
    out.push({ kind, x0: box.x + g() * box.w, y0: box.y + g() * box.h, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: g() * 6.28, spin: (g() - 0.5) * 3 });
  }
  return out;
}

const where = (m, box, t) => ({ x: fold(m.x0 + m.vx * t, box.x + 1.3, box.x + box.w - 1.3), y: fold(m.y0 + m.vy * t, box.y + 1.3, box.y + box.h - 1.3) });

const pairKey = (a, b) => [a, b].sort().join('+');

const SECONDS = new Map();
/** Meetings that begin in second k, by kind of pair; cached, since the motion of second k never changes for a given box. */
function meetingsIn(key, mols, box, k) {
  const ck = `${key}|${k}`;
  let c = SECONDS.get(ck);
  if (c) return c;
  c = {};
  const n = mols.length;
  let prev = null;
  for (let s = 0; s <= 1 / STEP; s++) {
    const t = k + s * STEP;
    const pos = mols.map(m => where(m, box, t));
    const near = new Uint8Array(n * n);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      if (Math.hypot(pos[i].x - pos[j].x, pos[i].y - pos[j].y) < MEET) {
        near[i * n + j] = 1;
        if (prev && !prev[i * n + j] && s > 0) { const pk = pairKey(mols[i].kind, mols[j].kind); c[pk] = (c[pk] || 0) + 1; }
      }
    }
    prev = near;
  }
  SECONDS.set(ck, c);
  if (SECONDS.size > 4000) SECONDS.delete(SECONDS.keys().next().value);
  return c;
}

/** The box as it stands: the molecules for the key's setting, and the meetings per second of each watched pair over the last 30 s. */
export function meetRead(f, clock) {
  const p = f.props;
  const doubled = Math.round(f.dials.k.value) === 2;
  const counts = { ...p.counts };
  if (doubled) counts[p.more] *= 2;
  const box = { x: 3.5, y: 9, w: f.size.w - 7, h: f.size.h - 9 - p.rows * 3.4 - 3 - (f.noRun ? 0 : 6) };
  const key = `${f.id}|${JSON.stringify(counts)}|${p.seed}`;
  const mols = molecules(counts, box, p.seed);
  const now = Math.floor(clock || 0);
  const per = {};
  for (const pr of p.watch) per[pairKey(...pr)] = 0;
  for (let k = now - WINDOW; k < now; k++) {
    const c = meetingsIn(key, mols, box, k);
    for (const pk of Object.keys(per)) per[pk] += c[pk] || 0;
  }
  for (const pk of Object.keys(per)) per[pk] /= WINDOW;
  return { doubled, counts, box, mols, per };
}

function atomBall(ctx, F, x, y, el, bodies) {
  if (bodies) return;
  ctx.fillStyle = ATOM[el].ink;
  ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(1.4, F.len(ATOM[el].r)), 0, Math.PI * 2); ctx.fill();
}

/** One molecule: its two atoms either side of its centre, turned by `ang`, joined by a bond. */
function molecule(ctx, F, kind, x, y, ang, bodies) {
  const [a, b] = MOL[kind];
  const d = (ATOM[a].r + ATOM[b].r) * 0.5;
  const ax = x - Math.cos(ang) * d; const ay = y - Math.sin(ang) * d;
  const bx = x + Math.cos(ang) * d; const by = y + Math.sin(ang) * d;
  ctx.strokeStyle = DIM; ctx.lineWidth = Math.max(1, F.len(0.3));
  ctx.beginPath(); ctx.moveTo(F.x(ax), F.y(ay)); ctx.lineTo(F.x(bx), F.y(by)); ctx.stroke(); ctx.lineWidth = 1;
  atomBall(ctx, F, ax, ay, a, bodies);
  atomBall(ctx, F, bx, by, b, bodies);
}

function paintMeet(ctx, f, state, b) {
  const F = frameOf(b);
  const clock = b.clock || 0;
  const p = f.props;
  const r = meetRead(f, clock);
  frame(ctx, F, r.box.x, r.box.y, r.box.w, r.box.h);
  const pos = r.mols.map(m => where(m, r.box, clock));
  r.mols.forEach((m, i) => molecule(ctx, F, m.kind, pos[i].x, pos[i].y, m.rot + m.spin * clock, b.bodies));
  // A meeting of a watched pair shows a small starburst spark while it lasts.
  const watched = new Set(p.watch.map(pr => pairKey(...pr)));
  for (let i = 0; i < pos.length; i++) for (let j = i + 1; j < pos.length; j++) {
    if (!watched.has(pairKey(r.mols[i].kind, r.mols[j].kind))) continue;
    if (Math.hypot(pos[i].x - pos[j].x, pos[i].y - pos[j].y) >= MEET) continue;
    const mx = F.x((pos[i].x + pos[j].x) / 2);
    const my = F.y((pos[i].y + pos[j].y) / 2);
    const r0 = Math.max(2, F.len(0.9));
    const r1 = Math.max(5.5, F.len(2.8));
    ctx.strokeStyle = AMBER; ctx.lineWidth = Math.max(1.3, F.len(0.35));
    ctx.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      ctx.moveTo(mx + Math.cos(a) * r0, my + Math.sin(a) * r0);
      ctx.lineTo(mx + Math.cos(a) * r1, my + Math.sin(a) * r1);
    }
    ctx.stroke(); ctx.lineWidth = 1;
  }
  // Under the box: how many of each gas, then the meetings per second of each watched pair.
  const sz = F.size(2.1, 5.6);
  let y = r.box.y + r.box.h + 2.6;
  say(ctx, Object.entries(r.counts).map(([k, n]) => `${n} ${NAME[k]}`).join(', '), F.x(r.box.x), F.y(y), sz, { color: DUST, maxW: F.len(r.box.w) });
  y += 3.4;
  say(ctx, 'meetings per second', F.x(r.box.x), F.y(y), sz, { color: DUST, maxW: F.len(r.box.w) });
  for (const pr of p.watch) {
    y += 3.4;
    const pk = pairKey(...pr);
    say(ctx, `${NAME[pr[0]]} meets ${NAME[pr[1]]}`, F.x(r.box.x), F.y(y), sz, { color: TEXT, weight: 700, maxW: F.len(r.box.w * 0.6) });
    say(ctx, clock ? r.per[pk].toFixed(1) : '–', F.x(r.box.x + r.box.w), F.y(y), sz, { color: AMBER, weight: 700, align: 'right' });
  }
}

function runMeet(state, fid) {
  const f = state.fixtures[fid];
  const next = Math.round(f.dials.k.value) === 2 ? 1 : 2;
  return { x: next, y: 0, label: fid, dials: { [fid]: { k: next } } };
}

registerFixture('meet', { paint: paintMeet, run: runMeet, live: () => true, flat3d: true });

/**
 * A meeting box. `counts` the molecules of each kind (`H2`, `I2`, `HI`); `watch` the pairs whose meetings are counted; `more` the gas the
 * key doubles (and halves back).
 */
export function meetFixture(id, at, { counts, watch, more, seed = 7, title = 'Close-up: molecules meeting', w = 60, h = 46 } = {}) {
  return {
    id, kind: 'meet', label: title, at: { ...at }, size: { w, h }, runLabel: `Double ${NAME[more]}`,
    dials: { k: { min: 1, max: 2, step: 1, value: 1, label: `${NAME[more]}`, labels: ['as set', 'doubled'] } },
    props: { hidden: ['k'], counts, watch, more, seed, rows: watch.length + 2 }
  };
}

/* ------------------------------------------------------------------ one meeting, close up */

/**
 * One H₂ and one I₂ meet and swap partners, on a 5 s loop: they fly in (0 to 1.6 s), touch (1.6 to 2.4 s, the two old bonds stretch and the
 * two new ones form, both dashed while they change), and two HI fly apart (2.4 to 4 s), then a pause.
 */
function paintSwap(ctx, f, state, b) {
  const F = frameOf(b);
  const { w, h } = f.size;
  const box = { x: 3.5, y: 9, w: w - 7, h: h - 12 };
  frame(ctx, F, box.x, box.y, box.w, box.h);
  const clock = b.clock || 0;
  const t = clock ? clock % 5 : 2.0;
  const cx = box.x + box.w / 2; const cy = box.y + box.h / 2;
  const ease = k => k * k * (3 - 2 * k);
  // Where the four atoms stand: H at the top and bottom of the left molecule, I of the right one.
  const dH = ATOM.H.r * 1.05; const dI = ATOM.I.r * 1.05;
  let lx, rx, spread, k;
  if (t < 1.6) { k = ease(t / 1.6); lx = cx - box.w * 0.36 + k * (box.w * 0.36 - 2.2); rx = cx + box.w * 0.36 - k * (box.w * 0.36 - 2.2); spread = 0; }
  else if (t < 2.4) { k = ease((t - 1.6) / 0.8); lx = cx - 2.2; rx = cx + 2.2; spread = k; }
  else { k = ease(Math.min(1, (t - 2.4) / 1.6)); lx = cx - 2.2; rx = cx + 2.2; spread = 1; }
  // Before the swap: H–H stand upright on the left, I–I on the right. After it: two H–I pairs, one up and one down, flying apart.
  const fly = t >= 2.4 ? k * box.h * 0.32 : 0;
  const yUp = cy - Math.max(dH, dI) - spread * 0.8 - fly; const yDn = cy + Math.max(dH, dI) + spread * 0.8 + fly;
  const H1 = { x: lx, y: spread ? yUp : cy - dH }; const H2 = { x: lx, y: spread ? yDn : cy + dH };
  const I1 = { x: rx, y: spread ? yUp : cy - dI }; const I2 = { x: rx, y: spread ? yDn : cy + dI };
  const bond = (a, c, dashed) => {
    ctx.strokeStyle = dashed ? DUST : DIM; ctx.lineWidth = Math.max(1, F.len(0.35)); if (dashed) ctx.setLineDash([2, 2]);
    ctx.beginPath(); ctx.moveTo(F.x(a.x), F.y(a.y)); ctx.lineTo(F.x(c.x), F.y(c.y)); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
  };
  const changing = t >= 1.6 && t < 2.4;
  if (t < 2.4) { bond(H1, H2, changing); bond(I1, I2, changing); }
  if (t >= 1.6) { bond(H1, I1, changing); bond(H2, I2, changing); }
  for (const [a, el] of [[H1, 'H'], [H2, 'H'], [I1, 'I'], [I2, 'I']]) atomBall(ctx, F, a.x, a.y, el, b.bodies);
}

registerFixture('swap', { paint: paintSwap, live: () => true, flat3d: true });

/** The close-up of one H₂ + I₂ meeting. */
export function swapFixture(id, at, { title = 'Close-up: one reaction', w = 44, h = 34 } = {}) {
  return { id, kind: 'swap', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: {} };
}
