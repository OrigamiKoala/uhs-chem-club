/**
 * gas-flat.js — The gas at `3D Off`: a crowd that moves on the plate, strikes the walls, and leaves a mark where each strike lands.
 *
 * WHY THIS FILE EXISTS (Bellows why-audit, `docs/teaching-pass/bellows-why-audit.md`, fixes W, S, D, V, E, R). Every Bellows question
 * rests on one picture: pressure is particles striking a wall. The flat vessels used to draw a still scatter of dots with one streak
 * (the mean speed) for all of them, so at `3D Off` nothing ever struck anything. This is the 3D field's (`gas-particles.js`) twin on
 * the plate, held to the same numbers:
 *
 *   - THE SAME CROWD. One particle per dot the planner gives, each at its own speed from the gas's Maxwell-Boltzmann distribution
 *     (`speedQuantiles`, shuffled by `rankOf`), starting where the 3D field starts it (`hashUnit`).
 *   - THE ROOM IS THE VOLUME. The room is set by the painter from the planner; a smaller room is crossed more often, so it is struck
 *     more often, without anything being scripted.
 *   - A STRIKE IS A MARK. Each bounce off a wall records where it landed and how hard it pushed (molar mass × the speed into the wall),
 *     so a cold gas leaves fewer, shorter marks and a heavy one fewer, longer marks. `tally` counts them for the checks.
 *   - EACH GAS ITS OWN CROWD. Particles do not strike each other (the ideal gas), and a gas joining the vessel does not touch the
 *     others' places or speeds: neon keeps striking as it did when helium comes in.
 *   - A HOLE LETS THEM OUT (`hole`). When the planner says fewer are left, the ones that have gone fly out through the hole.
 *   - WATER TAKES AND GIVES (`reenter`). A vapour molecule that strikes the water surface goes back in, and another leaves it
 *     elsewhere, so the vapour's share holds while molecules keep changing places.
 *   - NEIGHBOURS PULL (`pull`, the planner's `pullShare`). A particle closing on a wall has its speed into the wall cut by that share,
 *     so its strike is that much softer: the share of the push the attraction takes off, drawn as the push it takes off.
 *
 * Pure (no DOM, no THREE), so `verify:bellows-why` runs it in Node. Units are whatever the room is given in (the painter uses table
 * units); speeds are m/s times `FLAT_SPEED`.
 */

import { hashUnit, rankOf } from './gas-particles.js';

/** Table units a particle crosses each second, per m/s of the gas: helium at 300 K (1260 m/s) crosses about 38 units a second. */
export const FLAT_SPEED = 0.03;
/** How long a strike's mark stays on the wall, seconds. */
export const STRIKE_LIFE = 0.5;
/** How close to a wall (in particle radii, at least 2 units) a particle feels its neighbours pulling it back. */
const PULL_ZONE = 2.4;

/** The push one strike gives: molar mass times the speed into the wall (g/mol × m/s). Only its size against other strikes is drawn. */
export const strikePush = (M, vNormal) => M * Math.abs(vNormal);

export class FlatCrowd {
  constructor(seed = 0) {
    this.seed = seed;
    this.kinds = [];
    this.room = { x0: 0, x1: 1, y0: 0, y1: 1 };
    this.r = 0.5;
    this.strikes = [];
    this.leaving = [];
    this.swaps = [];
    this.hole = null;
    this.pull = 0;
    this.clock = 0;
  }

  kind(ki) {
    if (!this.kinds[ki]) {
      this.kinds[ki] = { n: 0, seeded: 0, M: 1, x: [], y: [], vx: [], vy: [], sp: [], pulled: [], reenter: false, swapsN: [], tally: 0, push: 0 };
    }
    return this.kinds[ki];
  }

  /**
   * Set the gas. `room` {x0,x1,y0,y1}; `radius`; `groups` [{count, speeds (m/s, rank order), M, reenter}]; `hole` {x, y0, y1} on the
   * right wall or null; `pull` 0..1, the share of each strike's push the neighbours take off.
   */
  set({ room, radius, groups, hole = null, pull = 0 }) {
    this.room = { ...room };
    this.r = radius;
    this.hole = hole;
    this.pull = Math.max(0, Math.min(0.95, pull || 0));
    const w = Math.max(1e-6, room.x1 - room.x0 - 2 * radius);
    const h = Math.max(1e-6, room.y1 - room.y0 - 2 * radius);
    groups.forEach((g, ki) => {
      const k = this.kind(ki);
      k.M = g.M || 1;
      k.reenter = Boolean(g.reenter);
      const n = Math.max(0, Math.round(g.count));
      // The ones the planner no longer counts leave through the hole (or simply go, in a vessel without one).
      if (n < k.n && hole) {
        for (let i = n; i < k.n; i++) {
          const tx = hole.x + 1.6; const ty = (hole.y0 + hole.y1) / 2;
          const dx = tx - k.x[i]; const dy = ty - k.y[i]; const L = Math.hypot(dx, dy) || 1;
          const sp = Math.max(k.sp[i] || 0, 8);
          this.leaving.push({ ki, i, x: k.x[i], y: k.y[i], vx: (dx / L) * sp, vy: (dy / L) * sp, out: tx });
        }
      }
      // Ones that come back (the stopwatch turned back) are no longer leaving.
      if (n > k.n) this.leaving = this.leaving.filter(p => p.ki !== ki || p.i >= n);
      for (let i = 0; i < n; i++) {
        const sp = (g.speeds[rankOf(i, n)] ?? g.speeds[g.speeds.length - 1] ?? 0) * FLAT_SPEED;
        if (i >= k.seeded) {
          k.x[i] = room.x0 + radius + hashUnit(i, 1 + ki * 7 + this.seed) * w;
          k.y[i] = room.y0 + radius + hashUnit(i, 2 + ki * 7 + this.seed) * h;
          const a = hashUnit(i, 12 + ki * 5 + this.seed) * Math.PI * 2;
          k.vx[i] = Math.cos(a); k.vy[i] = Math.sin(a);
          k.swapsN[i] = 0;
        }
        // Only the speed changes when a gas is heated or swapped: each particle keeps its heading.
        const L = Math.hypot(k.vx[i], k.vy[i]) || 1;
        k.vx[i] = (k.vx[i] / L) * sp; k.vy[i] = (k.vy[i] / L) * sp;
        k.sp[i] = sp;
      }
      k.seeded = Math.max(k.seeded, n);
      k.n = n;
    });
    for (let ki = groups.length; ki < this.kinds.length; ki++) if (this.kinds[ki]) this.kinds[ki].n = 0;
    this.constrain();
  }

  /** Squeeze every particle back inside a (possibly smaller) room: the piston moving in carries them with it. */
  constrain() {
    const { x0, x1, y0, y1 } = this.room; const r = this.r;
    for (const k of this.kinds) {
      if (!k) continue;
      for (let i = 0; i < k.n; i++) {
        k.x[i] = x1 - r < x0 + r ? (x0 + x1) / 2 : Math.min(x1 - r, Math.max(x0 + r, k.x[i]));
        k.y[i] = y1 - r < y0 + r ? (y0 + y1) / 2 : Math.min(y1 - r, Math.max(y0 + r, k.y[i]));
      }
    }
  }

  /** Move the room's right wall (a piston) without touching the gas: the particles meet it where it now stands. */
  reshape(room) {
    this.room = { ...room };
    this.constrain();
  }

  strike(ki, wall, x, y, vn) {
    const k = this.kinds[ki];
    const push = strikePush(k.M, vn);
    k.tally++; k.push += push;
    this.strikes.push({ ki, wall, x, y, push, age: 0 });
  }

  /** Advance `dt` seconds. */
  step(dt) {
    if (!(dt > 0)) return;
    const h = Math.min(dt, 0.05);
    this.clock += h;
    const { x0, x1, y0, y1 } = this.room; const r = this.r;
    const zone = Math.max(2, PULL_ZONE * r);
    for (const s of this.strikes) s.age += h;
    for (const s of this.swaps) s.age += h;
    this.strikes = this.strikes.filter(s => s.age < STRIKE_LIFE).slice(-240);
    this.swaps = this.swaps.filter(s => s.age < STRIKE_LIFE * 2).slice(-40);
    this.kinds.forEach((k, ki) => {
      if (!k) return;
      for (let i = 0; i < k.n; i++) {
        let vx = k.vx[i]; let vy = k.vy[i];
        // Closing on a wall, the neighbours behind pull the particle back: its speed into that wall is cut by the pull's share.
        let fx = 1; let fy = 1; let pulled = null;
        if (this.pull > 0) {
          if (vx > 0 && x1 - r - k.x[i] < zone) { fx = 1 - this.pull; pulled = 'R'; } else if (vx < 0 && k.x[i] - x0 - r < zone) { fx = 1 - this.pull; pulled = 'L'; }
          if (vy > 0 && y1 - r - k.y[i] < zone) { fy = 1 - this.pull; pulled = pulled || 'B'; } else if (vy < 0 && k.y[i] - y0 - r < zone) { fy = 1 - this.pull; pulled = pulled || 'T'; }
        }
        k.pulled[i] = pulled;
        let x = k.x[i] + vx * fx * h;
        let y = k.y[i] + vy * fy * h;
        if (x1 - r <= x0 + r) x = (x0 + x1) / 2;
        else if (x < x0 + r) { x = 2 * (x0 + r) - x; this.strike(ki, 'L', x0, y, vx * fx); vx = Math.abs(vx); }
        else if (x > x1 - r) { x = 2 * (x1 - r) - x; this.strike(ki, 'R', x1, y, vx * fx); vx = -Math.abs(vx); }
        if (y1 - r <= y0 + r) y = (y0 + y1) / 2;
        else if (y < y0 + r) { y = 2 * (y0 + r) - y; this.strike(ki, 'T', x, y0, vy * fy); vy = Math.abs(vy); }
        else if (y > y1 - r) {
          if (k.reenter) {
            // A water molecule meets the water and goes back in; another leaves the surface somewhere else.
            this.swaps.push({ x, y: y1, into: true, age: 0 });
            k.swapsN[i] = (k.swapsN[i] || 0) + 1;
            x = x0 + r + hashUnit(i * 31 + k.swapsN[i], 77 + this.seed) * Math.max(1e-6, x1 - x0 - 2 * r);
            y = y1 - r;
            this.swaps.push({ x, y: y1, into: false, age: 0 });
          } else {
            y = 2 * (y1 - r) - y; this.strike(ki, 'B', x, y1, vy * fy);
          }
          vy = -Math.abs(vy);
        }
        k.x[i] = Math.min(Math.max(x, x0 + r), Math.max(x0 + r, x1 - r));
        k.y[i] = Math.min(Math.max(y, y0 + r), Math.max(y0 + r, y1 - r));
        k.vx[i] = vx; k.vy[i] = vy;
      }
    });
    for (const p of this.leaving) { p.x += p.vx * h; p.y += p.vy * h; }
    this.leaving = this.leaving.filter(p => p.x < p.out);
  }

  /** Every particle standing, as { ki, i, x, y, vx, vy, pulled }, then the ones on their way out. */
  particles() {
    const out = [];
    this.kinds.forEach((k, ki) => { if (k) for (let i = 0; i < k.n; i++) out.push({ ki, i, x: k.x[i], y: k.y[i], vx: k.vx[i], vy: k.vy[i], pulled: k.pulled[i] || null }); });
    return out;
  }

  /** For the checks: strikes counted and push summed, per kind, since the last `reset()`. */
  tallies() { return this.kinds.map(k => ({ strikes: k?.tally || 0, push: k?.push || 0, n: k?.n || 0 })); }
  reset() { for (const k of this.kinds) if (k) { k.tally = 0; k.push = 0; } }
}

/* ------------------------------------------------------------------
   ONE CROWD PER VESSEL ON A PLATE
   ------------------------------------------------------------------ */

const CROWDS = new Map();

/**
 * The crowd of one vessel on one plate (`key`: the plate's scope, the fixture and the vessel), stepped to the plate's clock. A jump in
 * the clock (a new table, a paused tab) steps nothing; the first call for a key starts the crowd where the 3D field starts it.
 */
export function crowdAt(key, clock, setUp) {
  let e = CROWDS.get(key);
  const fresh = !e;
  if (!e) {
    if (CROWDS.size > 96) CROWDS.clear();
    e = { crowd: new FlatCrowd(0), clock, sig: null, extra: {} };
    CROWDS.set(key, e);
  }
  let dt = clock - e.clock;
  e.clock = clock;
  // A plate whose clock never runs (reduced motion, a still paint) or that jumped shows every catch-up already caught up (`snap`).
  const snap = fresh || clock <= 0.0011 || dt < 0 || dt >= 0.5;
  if (snap) dt = 0;
  setUp(e, dt, snap);
  if (dt) e.crowd.step(dt);
  return e;
}

/** Ease `from` toward `to` over about `tau` seconds of `dt`. */
export const easeToward = (from, to, dt, tau = 0.5) => (Number.isFinite(from) ? from + (to - from) * (1 - Math.exp(-Math.max(0, dt) / tau)) : to);
