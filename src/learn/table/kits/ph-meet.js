/**
 * kits/ph-meet.js — the meeting close-up (`phmeet`), registered on the ph kit. Verdigris's `q3-weak` 6 (why diluting a weak acid raises the
 * share that is ionized).
 *
 * The same fourteen acetic acid molecules, moving about, in a box of water that grows with the flask's Dilute dial (water not drawn). Two
 * things happen in it, each played as it happens, never scripted to a count:
 *   SPLIT   any CH₃COOH, on its own, now and then hands its proton to a water beside it (the water is shown for that moment): CH₃COO⁻ and
 *           H₃O⁺. Each molecule does this at the same pace in any box: it needs no partner.
 *   REJOIN  an H₃O⁺ that bumps into a CH₃COO⁻ hands the proton back: CH₃COOH and a water. This needs the two ions to meet.
 * Diluting spreads the same molecules over more water (each step makes them 10^(1/3) ≈ 2.2 times farther apart, the real spacing ratio for
 * tenfold dilution), so ions meet less often while splits keep their pace: more molecules stay split until the two rates match again. The
 * tallies under the window count both over the last 10 s, so the moment after a Dilute (splits ahead of rejoins) can be read.
 *
 * Honest about its limits on the bench: the view is sped up and drawn in a flat layer, so its share is not the flask's (the flask window
 * gives the real counts); what it shows is why the share moves. A seeded simulation: the same moves play the same way.
 */

import { PLATE_COLORS, mulberry32 } from '../../engine/plates.js';
import { registerFixture } from './ph-registry.js';
import { frameOf } from './matter-draw.js';
import { put, ball, H_INK, ACID_INK, BASE_INK } from './ph-flask.js';
import { WATER_INK } from './ph-pour.js';
import { PROTON_INK } from './ph-pairs.js';
import { lensFrame, keyRow, memo } from './ph-lens.js';
import { addTourText } from '../tour.js';

const DIM = PLATE_COLORS.dim;
const TEXT = PLATE_COLORS.text;
const WIN_TOP = 6.5;
const GROW = Math.cbrt(10);

/** The simulation's constants, in table units and seconds. */
export const MEET = Object.freeze({ N: 14, R: 0.55, CONTACT: 1.15, SPEED: 9, TURN: 5, SPLIT: 0.16, COOL: 0.45, HOP: 0.35, DT: 1 / 60, WINDOW: 10 });

/** A fresh box: every molecule whole, spread over the box by a fixed seed. */
export function meetStart(seed = 7) {
  const rnd = mulberry32(seed);
  const parts = [];
  for (let i = 0; i < MEET.N; i++) {
    const a = rnd() * Math.PI * 2;
    parts.push({ id: i, kind: 'HA', u: 0.06 + rnd() * 0.88, v: 0.1 + rnd() * 0.8, a, cool: 0, show: 0, life: 0 });
  }
  return { t: 0, rnd, parts, next: MEET.N, hops: [], log: [] };
}

/** One step of `dt` seconds in a box `bw` × `bh` (table units). Splits and rejoins are logged with their time. */
export function meetStep(s, bw, bh, dt = MEET.DT) {
  const { rnd } = s;
  s.t += dt;
  for (const p of s.parts) {
    if (p.kind === 'W') { p.life -= dt; continue; }
    p.a += (rnd() - 0.5) * MEET.TURN * dt * 2;
    let x = p.u * bw + Math.cos(p.a) * MEET.SPEED * dt; let y = p.v * bh + Math.sin(p.a) * MEET.SPEED * dt;
    const r = MEET.R;
    if (x < r) { x = 2 * r - x; p.a = Math.PI - p.a; } else if (x > bw - r) { x = 2 * (bw - r) - x; p.a = Math.PI - p.a; }
    if (y < r) { y = 2 * r - y; p.a = -p.a; } else if (y > bh - r) { y = 2 * (bh - r) - y; p.a = -p.a; }
    p.u = Math.min(1, Math.max(0, x / bw)); p.v = Math.min(1, Math.max(0, y / bh));
    if (p.cool > 0) p.cool -= dt;
    if (p.show > 0) { p.show -= dt; if (p.show <= 0 && p.kind === 'Hpending') p.kind = 'H'; }
  }
  // Split: each whole molecule on its own, at the same pace whatever the box.
  for (const p of [...s.parts]) {
    if (p.kind !== 'HA' || rnd() >= MEET.SPLIT * dt) continue;
    const ang = rnd() * Math.PI * 2;
    const d = MEET.CONTACT * 1.6;
    const x = Math.min(bw - MEET.R, Math.max(MEET.R, p.u * bw + Math.cos(ang) * d));
    const y = Math.min(bh - MEET.R, Math.max(MEET.R, p.v * bh + Math.sin(ang) * d));
    p.kind = 'A'; p.cool = MEET.COOL; p.a = ang + Math.PI;
    const h = { id: s.next++, kind: 'Hpending', u: x / bw, v: y / bh, a: ang, cool: MEET.COOL, show: MEET.HOP, life: 0 };
    s.parts.push(h);
    s.hops.push({ from: p.id, to: h.id, t0: s.t });
    s.log.push({ t: s.t, e: 'split' });
  }
  // Rejoin: an H₃O⁺ that touches a CH₃COO⁻ hands the proton back; the H₃O⁺ is a water again (shown for a moment).
  const ions = s.parts.filter(p => p.kind === 'A' && p.cool <= 0);
  for (const h of s.parts) {
    if (h.kind !== 'H' || h.cool > 0) continue;
    const hit = ions.find(a => a.kind === 'A' && Math.hypot((a.u - h.u) * bw, (a.v - h.v) * bh) < MEET.CONTACT);
    if (!hit) continue;
    hit.kind = 'HA'; hit.cool = MEET.COOL;
    h.kind = 'W'; h.life = 0.7;
    s.hops.push({ from: h.id, to: hit.id, t0: s.t });
    s.log.push({ t: s.t, e: 'rejoin' });
  }
  s.parts = s.parts.filter(p => p.kind !== 'W' || p.life > 0);
  s.hops = s.hops.filter(h => s.t - h.t0 < MEET.HOP);
  s.log = s.log.filter(l => s.t - l.t <= MEET.WINDOW);
  return s;
}

/** Split molecules now, and the tallies of the last 10 s. */
export function meetTally(s) {
  return {
    split: s.parts.filter(p => p.kind === 'A').length,
    splits: s.log.filter(l => l.e === 'split').length,
    rejoins: s.log.filter(l => l.e === 'rejoin').length
  };
}

/** The flask's dilutions: how many made, and how many it can make. */
function steps(f, state) {
  const src = state.fixtures?.[f.props.of];
  const d = src?.dials?.steps;
  return { n: d ? Math.round(d.value) : 0, max: d ? d.max : 2 };
}

const INK = { HA: ACID_INK, A: BASE_INK, H: H_INK, W: WATER_INK, Hpending: WATER_INK };

function paintMeet(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const w = f.size.w;
  const x = 2; const y = WIN_TOP; const ww = w - 4; const wh = p.wh;
  lensFrame(ctx, F, x, y, ww, wh);
  const st = steps(f, state);
  const m = memo(f, b);
  const clock = b.clock || 0;
  if (!m.sim) { m.sim = meetStart(p.seed); m.clock = clock; m.side = GROW ** (st.n - st.max); }
  // Grow the box toward the flask's dilution over about a second; the molecules keep their places in it, so they spread out.
  const target = GROW ** (st.n - st.max);
  let dt = Math.max(0, clock - m.clock);
  if (dt > 30) dt = 30;
  m.clock = clock;
  // A still frame (reduced motion, or a repaint at the same moment) shows the box at the flask's dilution at once.
  if (dt === 0) m.side = target;
  const iw = ww - 1.2; const ih = wh - 1.2;
  while (dt > 1e-9) {
    const h = Math.min(MEET.DT, dt); dt -= h;
    m.side += (target - m.side) * Math.min(1, h * 3);
    meetStep(m.sim, iw * m.side, ih * m.side, h);
  }
  const bw = iw * m.side; const bh = ih * m.side;
  const bx = x + 0.6 + (iw - bw) / 2; const by = y + 0.6 + (ih - bh) / 2;
  if (m.side < 0.999) {
    ctx.strokeStyle = '#3a352d'; ctx.setLineDash?.([3, 3]);
    ctx.strokeRect(F.x(bx), F.y(by), F.len(bw), F.len(bh));
    ctx.setLineDash?.([]);
  }
  const sim = m.sim;
  const pos = q => ({ x: bx + q.u * bw, y: by + q.v * bh });
  const byId = new Map(sim.parts.map(q => [q.id, q]));
  for (const q of sim.parts) {
    const c = pos(q);
    ball(ctx, F.x(c.x), F.y(c.y), Math.max(1.3, F.len(q.kind === 'H' || q.kind === 'A' ? MEET.R * 1.1 : MEET.R)), INK[q.kind]);
  }
  for (const hp of sim.hops) {
    const a = byId.get(hp.from); const c = byId.get(hp.to);
    if (!a || !c) continue;
    const t = Math.min(1, (sim.t - hp.t0) / MEET.HOP);
    const pa = pos(a); const pc = pos(c);
    ball(ctx, F.x(pa.x + (pc.x - pa.x) * t), F.y(pa.y + (pc.y - pa.y) * t), Math.max(1, F.len(MEET.R * 0.45)), PROTON_INK);
  }
  const size = F.size(2.1, 6.2);
  let ly = y + wh + 2.8;
  ly = keyRow(ctx, F, 2, ly, w - 2, [[ACID_INK, 'CH₃COOH'], [BASE_INK, 'CH₃COO⁻'], [H_INK, 'H₃O⁺'], [WATER_INK, 'H₂O taking part'], [PROTON_INK, 'H⁺ moving']], size);
  ly += 3.6;
  const tl = meetTally(sim);
  put(ctx, `Last 10 s:  split ${tl.splits}   rejoined ${tl.rejoins}`, F.x(2), F.y(ly), F.size(2.3, 6.6), { align: 'left', color: TEXT, weight: 700 });
  put(ctx, `Split now: ${tl.split} of ${MEET.N}`, F.x(w - 2), F.y(ly), F.size(2.3, 6.6), { align: 'right', color: TEXT, weight: 700 });
  ly += 3.4;
  put(ctx, `The same ${MEET.N} molecules each time. Each Dilute spreads them 2.2× farther apart. Sped up; water not drawn.`, F.x(2), F.y(ly), F.size(1.9, 5.8), { align: 'left', color: DIM, maxW: F.len(w - 4) });
}

const SPECIES = new Map([[ACID_INK, 'CH3COOH'], [BASE_INK, 'CH3COO-'], [H_INK, 'H3O+'], [WATER_INK, 'H2O']]);

registerFixture('phmeet', {
  bodies3d: true,
  paint: paintMeet,
  inkSpecies: () => d => SPECIES.get(String(d.color).toLowerCase()) || null,
  live: () => true
});

/** A meeting close-up following the Dilute dial of the flask `of`. */
export function meetFixture(id, at, { of, w = 92, wh = 22, seed = 7, label = 'Acid molecules close-up' } = {}) {
  const h = Math.round((WIN_TOP + wh + 14.5) * 10) / 10;
  return {
    id, kind: 'phmeet', label, at: { ...at }, size: { w, h }, noRun: true,
    dials: { x: { min: 0, max: 1, step: 1, value: 0, label: 'View' } },
    props: { hidden: ['x'], backdrop: true, of, wh, seed }
  };
}

addTourText({
  'ph:phmeet': {
    title: 'Acid molecules close-up', dials: false,
    text: 'Watch molecules split and rejoin. The counts below tally both over 10 seconds.'
  }
}, {});
