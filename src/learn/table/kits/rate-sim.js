/**
 * kits/rate-sim.js — the particles inside Quicklight's reaction vessel (`kvessel`), as a seeded collision simulation.
 *
 * Before this the window drew dots drifting in straight lines through one another, recoloured in the share the curve gave: nothing
 * collided and nothing reacted. Now every particle is a hard disc that bounces off the walls, off the others and off any solid, and
 * every reaction happens at a moment the student can see:
 *
 *   'self'     an A breaks down on its own (first order: every A has the same chance each second, whatever the others do)
 *   'hit'      an A that is struck by any particle reacts (a collision passes it the energy)
 *   'pair'     two A must meet (second order, or 2 A → B); 2 A → B merges them, 3 A → 2 B also takes the nearest third A
 *   'surface'  an A reacts where it strikes the solid; a lump shows only its outside, a powder shows nearly every grain
 *   'cat'      an A reacts only on a catalyst particle: it is held there a moment and leaves as B, and the catalyst is free again
 *   two steps  'seq' (A → I on its own, then I → P on its own) and 'preeq' (2 A ⇌ I fast both ways, then I + O → 2 P on contact)
 *   feeds      the initial-rates bench: reactant counts set by the concentration dials, kept topped up from the left wall; the slow step's
 *              particles react on their own (order 1) or when two meet (order 2); anything else waits for what the slow step makes
 *
 * WHEN a vessel reacts comes from the planner (`ratedata.js`), so the particles always follow the curve the bench draws: a reaction is
 * due when the planner's count has fallen below the window's, and it happens at the next qualifying collision. WHERE it happens, and
 * how often particles meet, is the simulation's own (more particles, faster particles, a bigger box, more exposed solid). The feed
 * bench is not tied to a curve: there, every qualifying meeting reacts, so its tallies come from the motion alone.
 *
 * A pure stepper: `simStart(spec)` and `simStep(state, spec, dt)`; the painter keeps one state per fixture and painter (`simFor`).
 */

import { mulberry32 } from '../../engine/plates.js';
import { planKineticsRun, planTwoStepRun } from '../../engine/ratedata.js';

/** Table units and seconds. PLAY: how long a run takes on screen. */
export const SIM = Object.freeze({ R: 0.6, SPEED: 16, DT: 1 / 120, PLAY: 8, TALLY: 2, HOLD: 0.45, FLASH: 0.45, BACK: 1.4, FEED_TALLY: 10 });

export const INK = Object.freeze({
  A: '#f0a030', B: '#628786', I: '#c89be0', O: '#c8bfae', CAT: '#cca56e', SOLID: '#9e845c',
  FA: '#f0a030', FB: '#8fb2e6', FC: '#c89be0', FP: '#6fd0b0'
});

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ------------------------------------------------------------------ the spec: what this vessel holds and how it reacts */

function presetOf(f) {
  const p = f.props;
  if (!p.changeDial || !f.dials?.change) return null;
  return p.changeDial.presets[Math.round(f.dials.change.value) - 1] || null;
}

function twoStepOf(f) {
  const p = f.props;
  if (!p.twoStep) return null;
  const ts = { ...p.twoStep };
  if (p.twoStepDial && f.dials?.stepSpeed) {
    const pr = p.twoStepDial.presets[Math.round(f.dials.stepSpeed.value) - 1];
    if (pr?.k1f != null) ts.k1f = pr.k1f;
    if (pr?.k2 != null) ts.k2 = pr.k2;
  }
  return ts;
}

/** Interpolate a planner series at time t. */
function at(points, t, key) {
  if (t <= points[0].t) return points[0][key];
  for (let i = 1; i < points.length; i++) {
    if (points[i].t >= t) {
      const a = points[i - 1]; const b = points[i];
      const u = (t - a.t) / Math.max(1e-9, b.t - a.t);
      return a[key] + (b[key] - a[key]) * u;
    }
  }
  return points[points.length - 1][key];
}

function feedSpec(f) {
  const p = f.props;
  const counts = {};
  for (const [sp, cfg] of Object.entries(p.concDials)) {
    const idx = clamp(Math.round(f.dials?.[sp]?.value ?? 1) - 1, 0, cfg.values.length - 1);
    counts[sp] = clamp(Math.round((cfg.values[idx] / 0.10) * 5), 1, 30);
  }
  const orders = p.concRateLaw?.orders || { A: 1 };
  const slow = Object.entries(orders).filter(([, o]) => o > 0);
  const waiting = Object.keys(counts).filter(sp => !(orders[sp] > 0));
  const [sp, ord] = slow[0] || ['A', 1];
  // A held steady (it is not on a dial here) joins the bench when the rate law needs it.
  for (const [hsp, n] of Object.entries(p.feedHold || {})) { counts[hsp] = n; }
  const rule = p.feedRule || (ord >= 2 ? 'pair' : 'self');
  return {
    kind: 'feed', counts, slowSp: sp, slowRule: rule, waiting: waiting.filter(x => !(x in (p.feedHold || {}))),
    // A first-order particle's chance per second; a meeting of two always reacts.
    chance: 0.22, play: SIM.PLAY, zoom: 1, speed: SIM.SPEED * 1.1, sig: `feed|${JSON.stringify(counts)}|${sp}|${ord}|${rule}`
  };
}

/** What the vessel `f` holds now (its dials included) and when its reactions are due. */
export function simSpec(f) {
  const p = f.props;
  if (p.concDials) return feedSpec(f);
  const pr = presetOf(f);
  const ts = twoStepOf(f);
  const sa = p.stoich?.a || 1; const sb = p.stoich?.b || 1;
  const tMax = p.tMax;
  const zoom = pr?.bigger ? 1.45 : 1;
  const speed = SIM.SPEED * (pr?.hot ? 1.75 : 1);
  const solid = p.changeDial?.presets?.some(x => x.powder) ? (pr?.powder ? 'powder' : 'lump') : null;
  if (ts) {
    const plan = planTwoStepRun({ ...ts, tMax }).points;
    const pre = ts.mode !== 'seq';
    const n0 = pre ? 20 : 22;
    const per = pre ? n0 / 2 : n0; // step events if every A went all the way through
    const targets = u => {
      const t = u * tMax;
      return {
        e1: Math.round(((ts.a0 - at(plan, t, 'A')) / ts.a0) * per),
        e2: Math.round((at(plan, t, 'P') / ts.a0) * per * (pre ? 1 : 1))
      };
    };
    return {
      kind: pre ? 'preeq' : 'seq', n0, partners: pre ? Math.round((ts.b0 / ts.a0) * per) : 0, rule: pre ? 'pair' : 'self',
      zoom, speed, solid: null, cats: 0, a: pre ? 2 : 1, b: 1, targets, play: p.play || SIM.PLAY,
      sig: `ts|${ts.mode}|${ts.k1f}|${ts.k1r}|${ts.k2}|${ts.a0}|${ts.b0}|${tMax}`
    };
  }
  const k = pr?.k ?? p.k; const a0 = pr?.a0 ?? p.a0;
  const plan = planKineticsRun({ order: p.order, k, a0, tMax, stoich: p.stoich, nSteps: 160 }).points;
  // The same particles fill a larger vessel: its concentration falls, its count does not. More A means more particles.
  const base = sa > 1 ? 24 : 22;
  const n0 = pr?.bigger ? base : Math.round(base * (a0 / p.a0));
  const rule = p.rule || (p.catalystCount > 0 ? 'cat' : solid ? 'surface' : (p.order === 2 || sa > 1) ? 'pair' : 'hit');
  const per = Math.floor(n0 / sa);
  const targets = u => ({ e1: Math.round(((a0 - at(plan, u * tMax, 'A')) / a0) * per), e2: 0 });
  return {
    kind: 'one', n0, partners: 0, rule, zoom, speed, solid, cats: p.catalystCount || 0, a: sa, b: sb, targets, play: p.play || SIM.PLAY,
    sig: `one|${p.order}|${k}|${a0}|${tMax}|${sa}|${sb}|${rule}|${solid}|${zoom}|${speed}|${n0}`
  };
}

/* ------------------------------------------------------------------ the box */

/** A solid at the floor: a packed lump (only its outside reachable) or the same particles as a scattered powder. */
function solidSites(kind, bw, bh) {
  const r = SIM.R * 0.95; const d = r * 2;
  const out = [];
  if (kind === 'lump') {
    const cols = 8; const rows = 3;
    const x0 = bw / 2 - (cols - 1) * d / 2;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) out.push({ x: x0 + i * d, y: bh - r - j * d * 0.87, r });
  } else if (kind === 'powder') {
    // Eight grains of three particles, spread over the floor and low in the box.
    for (let g = 0; g < 8; g++) {
      const cx = bw * (0.1 + 0.8 * ((g % 4) + 0.5) / 4) + (g >= 4 ? bw * 0.06 : -bw * 0.06);
      const cy = bh - r - (g >= 4 ? bh * 0.3 : 0);
      out.push({ x: cx - r, y: cy, r }, { x: cx + r, y: cy, r }, { x: cx, y: cy - d * 0.87, r });
    }
  }
  return out;
}

const vel = (rnd, speed) => { const a = rnd() * Math.PI * 2; const s = speed * (0.7 + 0.6 * rnd()); return [Math.cos(a) * s, Math.sin(a) * s]; };

/** A fresh vessel in a box `bw` × `bh` (window units, before the zoom). */
export function simStart(spec, bw, bh, seed = 11) {
  const rnd = mulberry32(seed);
  const W = bw * spec.zoom; const H = bh * spec.zoom;
  const maxHits = Math.max(1, Math.ceil((spec.n0 || 22) / 24));
  const solids = spec.solid ? solidSites(spec.solid, W, H).map(q => ({ ...q, baseR: q.r, hits: 0, maxHits })) : [];
  const parts = [];
  let id = 0;
  const free = (r) => {
    for (let tries = 0; tries < 200; tries++) {
      const x = r + rnd() * (W - 2 * r); const y = r + rnd() * (H - 2 * r);
      if ([...parts, ...solids].every(q => Math.hypot(q.x - x, q.y - y) > (q.r || SIM.R) + r + 0.15)) return [x, y];
    }
    return [r + rnd() * (W - 2 * r), r + rnd() * (H - 2 * r)];
  };
  const add = (kind, r = SIM.R) => { const [x, y] = free(r); const [vx, vy] = vel(rnd, spec.speed); parts.push({ id: id++, kind, x, y, vx, vy, r, hold: 0, flash: 0, held: null }); };
  if (spec.kind === 'feed') {
    for (const [sp, n] of Object.entries(spec.counts)) for (let i = 0; i < n; i++) add(`F${sp}`);
  } else {
    for (let i = 0; i < spec.n0; i++) add('A');
    for (let i = 0; i < spec.partners; i++) add('O');
    for (let i = 0; i < spec.cats; i++) add('CAT', SIM.R * 1.35);
  }
  return { t: 0, rnd, W, H, parts, solids, next: id, e1: 0, e2: 0, used: 0, made: 0, log: [], runT: null };
}

function newPart(s, spec, kind, x, y, vx, vy) {
  const p = { id: s.next++, kind, x, y, vx, vy, r: SIM.R, hold: 0, flash: SIM.FLASH, held: null };
  s.parts.push(p);
  return p;
}

/* ------------------------------------------------------------------ one step */

/**
 * Advance `dt` seconds. `u` is how far through the run the vessel is (0..1, or null before Run), which sets the reactions due.
 * Returns the state; collisions and reactions are logged for the tallies.
 */
export function simStep(s, spec, dt, u) {
  const { rnd } = s;
  s.t += dt;
  const P = s.parts;
  // Move, and bounce off the walls.
  for (const p of P) {
    if (p.flash > 0) p.flash -= dt;
    if (p.held) continue;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.x < p.r) { p.x = 2 * p.r - p.x; p.vx = Math.abs(p.vx); } else if (p.x > s.W - p.r) { p.x = 2 * (s.W - p.r) - p.x; p.vx = -Math.abs(p.vx); }
    if (p.y < p.r) { p.y = 2 * p.r - p.y; p.vy = Math.abs(p.vy); } else if (p.y > s.H - p.r) { p.y = 2 * (s.H - p.r) - p.y; p.vy = -Math.abs(p.vy); }
  }
  // A particle held by another rides with it: on a catalyst it then leaves as product; in a feed's fast pair (A·B) it falls off again.
  for (const c of P) {
    if (!c.holding) continue;
    const a = c.holding;
    const ang0 = c.kind === 'CAT' ? 0 : Math.atan2(c.vy, c.vx) + Math.PI;
    // On a catalyst it sits just off the ring's centre (so the ring still reads as its own particle in 3D).
    a.x = c.kind === 'CAT' ? c.x + 0.2 : c.x + Math.cos(ang0) * (c.r + a.r); a.y = c.kind === 'CAT' ? c.y : c.y + Math.sin(ang0) * (c.r + a.r);
    c.hold -= dt;
    if (c.hold <= 0) {
      a.held = null;
      if (c.kind === 'CAT') { a.kind = 'B'; a.flash = SIM.FLASH; }
      const ang = rnd() * Math.PI * 2;
      a.x = clamp(c.x + Math.cos(ang) * (c.r + a.r + 0.05), a.r, s.W - a.r); a.y = clamp(c.y + Math.sin(ang) * (c.r + a.r + 0.05), a.r, s.H - a.r);
      a.vx = Math.cos(ang) * spec.speed; a.vy = Math.sin(ang) * spec.speed;
      c.holding = null;
    }
  }

  const due = u == null ? { e1: s.e1, e2: s.e2 } : spec.kind === 'feed' ? null : spec.targets(clamp(u, 0, 1));
  const want1 = () => due && s.e1 < due.e1;
  const want2 = () => due && s.e2 < due.e2;
  const kill = new Set();

  // Spontaneous events: a first-order A (or I) breaks down on its own; an I of a fast two-way step falls back apart.
  const pick = list => list[Math.floor(rnd() * list.length)];
  if (spec.kind === 'one' && spec.rule === 'self') {
    while (want1()) {
      const As = P.filter(p => p.kind === 'A' && !kill.has(p));
      if (!As.length) break;
      const a = pick(As); a.kind = 'B'; a.flash = SIM.FLASH; s.e1++; s.used++; s.made++;
      s.log.push({ t: s.t, e: 'react' });
    }
  }
  if (spec.kind === 'seq') {
    while (want1()) {
      const As = P.filter(p => p.kind === 'A');
      if (!As.length) break;
      const a = pick(As); a.kind = 'I'; a.flash = SIM.FLASH; s.e1++; s.log.push({ t: s.t, e: 'react' });
    }
    while (want2()) {
      const Is = P.filter(p => p.kind === 'I');
      if (!Is.length) break;
      const a = pick(Is); a.kind = 'B'; a.flash = SIM.FLASH; s.e2++; s.log.push({ t: s.t, e: 'react2' });
    }
  }
  if (spec.kind === 'preeq' && u != null) {
    for (const p of P) {
      if (p.kind !== 'I' || p.flash > 0 || rnd() >= SIM.BACK * dt) continue;
      // Falls back into its two A, which fly apart; the next due A–A meeting re-forms one.
      const ang = rnd() * Math.PI * 2; const c = Math.cos(ang); const sn = Math.sin(ang);
      p.kind = 'A'; p.x = clamp(p.x - c * p.r, p.r, s.W - p.r); p.y = clamp(p.y - sn * p.r, p.r, s.H - p.r);
      p.vx = -c * spec.speed; p.vy = -sn * spec.speed;
      newPart(s, spec, 'A', clamp(p.x + c * 2 * p.r, p.r, s.W - p.r), clamp(p.y + sn * 2 * p.r, p.r, s.H - p.r), c * spec.speed, sn * spec.speed).flash = 0;
      s.e1--; s.log.push({ t: s.t, e: 'back' });
    }
  }
  if (spec.kind === 'feed' && spec.slowRule === 'self') {
    for (const p of P) {
      if (p.kind !== `F${spec.slowSp}` || p.flash > 0 || rnd() >= spec.chance * dt) continue;
      p.kind = 'FP'; p.flash = SIM.FLASH; p.gone = 1.2; s.log.push({ t: s.t, e: 'react' }); feedTopUp(s, spec, `F${spec.slowSp}`);
    }
  }

  // Collisions between particles (equal masses: exchange the velocity along the line of centres).
  for (let i = 0; i < P.length; i++) {
    const a = P[i];
    if (a.held || kill.has(a)) continue;
    for (let j = i + 1; j < P.length; j++) {
      const b = P[j];
      if (b.held || kill.has(b) || kill.has(a)) continue;
      const dx = b.x - a.x; const dy = b.y - a.y; const rr = a.r + b.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr || d2 < 1e-9) continue;
      const d = Math.sqrt(d2); const nx = dx / d; const ny = dy / d;
      const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
      // Separate the overlap either way; only an approaching pair counts as a collision.
      const push = (rr - d) / 2;
      a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
      if (rel <= 0) continue;
      a.vx -= rel * nx; a.vy -= rel * ny; b.vx += rel * nx; b.vy += rel * ny;
      collide(s, spec, a, b, kill, want1, want2);
    }
  }
  // Collisions with the solid (fixed particles).
  const goneSolids = new Set();
  for (const p of P) {
    if (p.held || kill.has(p)) continue;
    for (const q of s.solids) {
      if (goneSolids.has(q)) continue;
      const dx = p.x - q.x; const dy = p.y - q.y; const rr = p.r + q.r;
      const d2 = dx * dx + dy * dy;
      if (d2 >= rr * rr || d2 < 1e-9) continue;
      const d = Math.sqrt(d2); const nx = dx / d; const ny = dy / d;
      p.x = q.x + nx * rr; p.y = q.y + ny * rr;
      const vn = p.vx * nx + p.vy * ny;
      if (vn >= 0) continue;
      p.vx -= 2 * vn * nx; p.vy -= 2 * vn * ny;
      if (p.kind === 'A') {
        s.log.push({ t: s.t, e: 'solid' });
        if (spec.rule === 'surface' && want1()) {
          p.kind = 'B'; p.flash = SIM.FLASH; s.e1++; s.used++; s.made++; s.log.push({ t: s.t, e: 'react' });
          // The solid visibly shrinks and erodes as it reacts.
          q.hits = (q.hits || 0) + 1;
          const cap = q.maxHits || 1;
          if (q.hits >= cap) goneSolids.add(q);
          else q.r = (q.baseR || q.r) * (1 - 0.35 * (q.hits / cap));
        }
      }
    }
  }
  if (goneSolids.size) s.solids = s.solids.filter(q => !goneSolids.has(q));
  if (kill.size) s.parts = s.parts.filter(p => !kill.has(p));
  // Feed products drift out through the right wall's outlet.
  if (spec.kind === 'feed') {
    for (const p of s.parts) if (p.gone != null) p.gone -= dt;
    s.parts = s.parts.filter(p => p.gone == null || p.gone > 0);
  }
  const keep = Math.max(SIM.TALLY, SIM.FEED_TALLY);
  if (s.log.length && s.t - s.log[0].t > keep) s.log = s.log.filter(l => s.t - l.t <= keep);
  return s;
}

/** A reactant that reacted in a feed vessel is replaced by a fresh one coming in at the left wall. */
function feedTopUp(s, spec, kind) {
  const y = SIM.R + s.rnd() * (s.H - 2 * SIM.R);
  newPart(s, spec, kind, SIM.R, y, spec.speed * (0.6 + 0.4 * s.rnd()), spec.speed * (s.rnd() - 0.5)).flash = 0;
}

function nearestA(s, x, y, skip, kill, within) {
  let best = null; let bd = within;
  for (const p of s.parts) {
    if (p.kind !== 'A' || skip.includes(p) || kill.has(p) || p.held) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}

/** What a collision between a and b does, beyond the bounce. */
function collide(s, spec, a, b, kill, want1, want2) {
  const both = k => a.kind === k && b.kind === k;
  const has = k => a.kind === k || b.kind === k;
  const other = k => (a.kind === k ? b : a);
  if (spec.kind === 'feed') {
    const slow = `F${spec.slowSp}`;
    if (spec.slowRule === 'abb') {
      // Fast, both ways: an A and a B that touch cling together a moment (A·B) and fall apart again.
      if (has('FA') && has('FB') && !a.held && !b.held && a.flash <= 0 && b.flash <= 0) {
        const A = a.kind === 'FA' ? a : b; const B = other('FA');
        if (!A.holding && !B.holding) { B.held = A; A.holding = B; A.hold = 0.6; s.log.push({ t: s.t, e: 'cling' }); return; }
        // Slow: a B that strikes an A·B pair: the three join (I), which waits for a C.
        if (A.holding && A.holding.kind === 'FB' && !B.holding) {
          const B1 = A.holding; A.holding = null; B1.held = null;
          kill.add(B1); kill.add(B);
          A.kind = 'I'; A.flash = SIM.FLASH;
          s.log.push({ t: s.t, e: 'react' });
          feedTopUp(s, spec, 'FA'); feedTopUp(s, spec, 'FB'); feedTopUp(s, spec, 'FB');
          return;
        }
      }
    }
    if (spec.slowRule === 'pair' && both(slow) && a.flash <= 0 && b.flash <= 0) {
      // The slow step: two meet and join (I); one is gone and the other is now I, which waits for what the fast step needs.
      s.log.push({ t: s.t, e: 'react' });
      a.kind = 'I'; a.flash = SIM.FLASH; a.vx = (a.vx + b.vx) / 2; a.vy = (a.vy + b.vy) / 2;
      kill.add(b);
      feedTopUp(s, spec, slow); feedTopUp(s, spec, slow);
      return;
    }
    if (has('I')) {
      const w = other('I');
      const sp = spec.waiting.find(x => w.kind === `F${x}`);
      if (sp) {
        // The fast step: I takes the waiting particle it touches; the product leaves.
        const i = a.kind === 'I' ? a : b;
        i.kind = 'FP'; i.flash = SIM.FLASH; i.gone = 1.2; kill.add(w);
        s.log.push({ t: s.t, e: 'fast' });
        feedTopUp(s, spec, w.kind);
      }
    }
    return;
  }
  if (spec.kind === 'one' && has('A')) {
    s.log.push({ t: s.t, e: both('A') ? 'meet' : 'hit' });
    if (spec.rule === 'cat' && has('CAT')) {
      const c = other('A'); const x = c === a ? b : a;
      if (c.kind === 'CAT' && x.kind === 'A' && !c.holding && want1()) {
        // Taken onto the catalyst: held there a moment, then let go as B (the catalyst is free again, unchanged).
        x.held = c; c.holding = x; c.hold = SIM.HOLD; c.flash = SIM.HOLD; s.e1++; s.used++; s.made++;
        s.log.push({ t: s.t, e: 'react' });
      }
      return;
    }
    if (spec.rule === 'hit' && want1()) {
      const x = a.kind === 'A' ? a : b;
      x.kind = 'B'; x.flash = SIM.FLASH; s.e1++; s.used++; s.made++; s.log.push({ t: s.t, e: 'react' });
      return;
    }
    if (spec.rule === 'pair' && both('A') && want1()) {
      const mx = (a.x + b.x) / 2; const my = (a.y + b.y) / 2;
      const third = spec.a >= 3 ? nearestA(s, mx, my, [a, b], kill, 4.2) : null;
      if (spec.a >= 3 && !third) return;
      const gone = spec.a >= 3 ? [a, b, third] : spec.a === 2 ? [a, b] : [a, b];
      if (spec.a === 1) {
        // A + A → products, one for one (2 NO₂ → 2 NO + O₂ is drawn as its two NO₂ turning into products).
        a.kind = 'B'; b.kind = 'B'; a.flash = b.flash = SIM.FLASH; s.e1 += 2; s.used += 2; s.made += 2;
        s.log.push({ t: s.t, e: 'react' });
        return;
      }
      for (const g of gone) kill.add(g);
      const vx = (a.vx + b.vx) / 2; const vy = (a.vy + b.vy) / 2;
      for (let k = 0; k < spec.b; k++) {
        const off = spec.b > 1 ? (k - (spec.b - 1) / 2) * 2.1 * SIM.R : 0;
        const nx = -vy; const ny = vx; const nl = Math.hypot(nx, ny) || 1;
        newPart(s, spec, 'B', clamp(mx + (nx / nl) * off, SIM.R, s.W - SIM.R), clamp(my + (ny / nl) * off, SIM.R, s.H - SIM.R), vx + (nx / nl) * off * 2, vy + (ny / nl) * off * 2);
      }
      s.e1++; s.used += spec.a; s.made += spec.b;
      s.log.push({ t: s.t, e: 'react' });
    }
    return;
  }
  if (spec.kind === 'preeq') {
    if (both('A')) {
      s.log.push({ t: s.t, e: 'meet' });
      if (want1()) {
        a.kind = 'I'; a.flash = SIM.FLASH; a.x = (a.x + b.x) / 2; a.y = (a.y + b.y) / 2; a.vx = (a.vx + b.vx) / 2; a.vy = (a.vy + b.vy) / 2;
        kill.add(b); s.e1++; s.log.push({ t: s.t, e: 'react' });
      }
    } else if (has('I') && has('O') && want2()) {
      const i = a.kind === 'I' ? a : b; const o = other('I');
      i.kind = 'B'; i.flash = SIM.FLASH; o.kind = 'B'; o.flash = SIM.FLASH; s.e2++;
      s.log.push({ t: s.t, e: 'react2' });
    }
  }
}

/* ------------------------------------------------------------------ reading it */

export function simCounts(s) {
  const n = {};
  for (const p of s.parts) n[p.kind] = (n[p.kind] || 0) + 1;
  return n;
}

/** Tallies over the last `span` seconds. */
export function simTally(s, span = SIM.TALLY) {
  const out = { hit: 0, meet: 0, solid: 0, react: 0, react2: 0, back: 0, fast: 0, cling: 0 };
  for (const l of s.log) if (s.t - l.t <= span) out[l.e] = (out[l.e] || 0) + 1;
  return out;
}

/* ------------------------------------------------------------------ one state per fixture and painter */

const MEMO = new Map();

/**
 * The vessel `f`'s state at the painter's `clock`, stepped forward from the last call. A dial that changes what the vessel holds, or a new
 * Run, starts it afresh. A clock that jumps back (a probe of the picture, a dress built afresh) moves nothing and the state carries on
 * from there. At `clock` 0
 * (a still frame: reduced motion, a check) a vessel that has run shows its finished state at once.
 */
export function simFor(f, b, bw, bh) {
  const p = f.props;
  const spec = simSpec(f);
  const key = `${f.id}|${b.scope || b.sk || 'flat'}`;
  const sig = `${spec.sig}|${bw.toFixed(2)}|${bh.toFixed(2)}|${p.ran ? p.runSeq : 0}`;
  const clock = b.clock || 0;
  // At 3D On the plate's counts, tally and curve read the simulation the 3D glass is showing, without stepping it.
  if (b.bodies) {
    const shown = MEMO.get(`${f.id}|3d`);
    if (shown && shown.sig === sig) {
      const u = shown.done ? 1 : shown.runT == null ? null : Math.min(1, (shown.s.t - shown.runT) / spec.play);
      return { s: shown.s, spec, u };
    }
  }
  // A still frame, or a vessel shown already finished (`freezeAt`), starts at its end.
  const instant = clock === 0 || p.freezeAt != null;
  let m = MEMO.get(key);
  if (!m || m.sig !== sig) {
    m = { sig, s: simStart(spec, bw, bh, 11 + (p.seed || 0)), clock, runT: p.ran ? 0 : null };
    MEMO.set(key, m);
    if (instant && p.ran && spec.kind !== 'feed') { while (m.s.t < spec.play + 0.2) simStep(m.s, spec, SIM.DT * 2, Math.min(1, m.s.t / spec.play)); m.done = true; }
    return { s: m.s, spec, u: m.runT == null ? null : (m.done ? 1 : 0) };
  }
  if (instant && p.ran && !m.done && spec.kind !== 'feed') {
    while (m.runT == null || m.s.t - m.runT < spec.play + 0.2) { if (m.runT == null) m.runT = m.s.t; simStep(m.s, spec, SIM.DT * 2, Math.min(1, (m.s.t - m.runT) / spec.play)); }
    m.done = true;
  }
  let dt = clock - m.clock;
  // A painter whose clock started again (a 3D dress built afresh) carries on from here; a small step back is a probe and moves nothing.
  if (dt < -0.5) { m.clock = clock; dt = 0; }
  if (dt > 0) {
    m.clock = clock;
    dt = Math.min(dt, 0.25);
    while (dt > 1e-9) {
      const h = Math.min(SIM.DT, dt); dt -= h;
      const u = m.runT == null ? null : (m.s.t - m.runT) / spec.play;
      simStep(m.s, spec, h, u);
    }
  }
  const u = m.done ? 1 : m.runT == null ? null : Math.min(1, (m.s.t - m.runT) / spec.play);
  return { s: m.s, spec, u };
}
