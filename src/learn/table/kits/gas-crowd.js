/**
 * kits/gas-crowd.js — A vessel's gas on the flat plate: the moving crowd, the mark each strike leaves on a wall, the pull at the wall,
 * the water's give and take, and the ones leaving through a hole (`engine/gas-flat.js` moves them; this draws them).
 *
 * Every vessel painter in `gas-draw.js` calls `paintCrowd` with its room in table units and the planner's gas. At `3D On` the plate
 * keeps only the vessel's outline (the glass and the 3D field show the crowd), so this is called only when the table has no bodies.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { crowdAt, STRIKE_LIFE } from '../../engine/gas-flat.js';
import { speedQuantiles } from '../../engine/gas-particles.js';
import { GASES } from '../../engine/gasdata.js';

const AMBER = PLATE_COLORS.amber;
const PHOS = PLATE_COLORS.phosphor;
const WATER = '#8fb3cf';

/** A strike's push (g/mol × m/s) drawn as this many table units of mark: a nitrogen strike at room temperature is about 2. */
const PUSH_UNIT = 4600;
export const markLength = push => Math.min(4.6, 1.0 + push / PUSH_UNIT);

function shapePath(ctx, kind, x, y, r) {
  ctx.beginPath();
  if (kind === 'square') ctx.rect(x - r, y - r, r * 2, r * 2);
  else if (kind === 'triangle') { ctx.moveTo(x, y - r * 1.15); ctx.lineTo(x + r * 1.1, y + r * 0.85); ctx.lineTo(x - r * 1.1, y + r * 0.85); ctx.closePath(); }
  else if (kind === 'diamond') { ctx.moveTo(x, y - r * 1.2); ctx.lineTo(x + r * 1.1, y); ctx.lineTo(x, y + r * 1.2); ctx.lineTo(x - r * 1.1, y); ctx.closePath(); }
  else ctx.arc(x, y, r, 0, Math.PI * 2);
}

/** The groups a crowd is set from: `{gas, count, T}` entries (and `reenter` for water vapour), speeds from the gas's distribution. */
export const groupsOf = list => list.map(g => ({ count: g.count, M: GASES[g.gas]?.M || 1, reenter: Boolean(g.reenter), speeds: speedQuantiles(g.gas, g.T, Math.max(1, g.count)) }));

/**
 * Step and draw one vessel's crowd. `key` names the vessel on its plate; `room` is in table units; `groups` from `groupsOf`; `shapes`
 * and `water` (the index of a vapour kind, drawn as an open blue ring) say how each kind looks; `hole`, `pull` pass to the crowd.
 * `setUp(e, dt)` may change the room each frame (a piston catching up). Returns the crowd's entry (`e.extra` keeps a painter's state).
 */
export function paintCrowd(ctx, b, key, { room, radius, groups, shapes = null, water = -1, hole = null, pull = 0, sig = null, setUp = null }) {
  const e = crowdAt(`${b.scope || ''}|${key}`, b.clock || 0, (entry, dt, snap) => {
    const s = sig ?? JSON.stringify([groups.map(g => [g.count, g.M, Math.round(g.speeds[g.speeds.length >> 1] || 0)]), Boolean(hole), pull, radius]);
    const r0 = setUp ? setUp(entry, dt, snap) : room;
    if (entry.sig !== s) { entry.sig = s; entry.crowd.set({ room: r0, radius, groups, hole, pull }); } else entry.crowd.reshape(r0);
    // A plate that does not move (reduced motion) shows the ones that have left as gone.
    if (snap) entry.crowd.leaving = [];
  });
  const c = e.crowd;
  const k = b.sc;
  const X = b.X; const Y = b.Y;
  const pr = Math.max(1.1, c.r * k);
  const parts = c.particles();
  // The pull at the wall: a particle closing on a wall is joined to its nearest neighbours behind it.
  // The lines are as strong as the pull: cold carbon dioxide's are bold, cold helium's too faint to see.
  if (c.pull > 0.005) {
    ctx.save();
    ctx.strokeStyle = AMBER;
    ctx.globalAlpha = Math.min(0.9, c.pull * 4);
    ctx.lineWidth = 1;
    ctx.setLineDash?.([2, 2]);
    for (const p of parts) {
      if (!p.pulled) continue;
      const inner = q => (p.pulled === 'R' ? q.x < p.x : p.pulled === 'L' ? q.x > p.x : p.pulled === 'B' ? q.y < p.y : q.y > p.y);
      const near = parts.filter(q => q !== p && inner(q)).map(q => [q, Math.hypot(q.x - p.x, q.y - p.y)]).filter(([, d]) => d < 9).sort((a, z) => a[1] - z[1]).slice(0, 2);
      for (const [q] of near) { ctx.beginPath(); ctx.moveTo(X(p.x), Y(p.y)); ctx.lineTo(X(q.x), Y(q.y)); ctx.stroke(); }
    }
    ctx.setLineDash?.([]);
    ctx.restore();
  }
  // The particles, each with a streak as long as its own speed carries it in a twentieth of a second.
  for (const p of parts) {
    const x = X(p.x); const y = Y(p.y);
    const sp = Math.hypot(p.vx, p.vy);
    if (p.ki === water) {
      ctx.save(); ctx.strokeStyle = WATER; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(x, y, pr * 1.25, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      continue;
    }
    if (sp > 0) {
      const L = Math.min(3.5, sp * 0.06) * k;
      ctx.save(); ctx.strokeStyle = PHOS; ctx.globalAlpha = 0.45; ctx.lineWidth = Math.max(1, pr * 0.7);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - (p.vx / sp) * L, y - (p.vy / sp) * L); ctx.stroke(); ctx.restore();
    }
    ctx.fillStyle = PHOS;
    shapePath(ctx, shapes?.[p.ki] || 'circle', x, y, pr);
    ctx.fill();
  }
  // The ones the hole has let out, on their way.
  ctx.fillStyle = PHOS;
  for (const p of c.leaving) {
    if (hole && p.x > hole.x + 0.2) ctx.globalAlpha = Math.max(0.15, 1 - (p.x - hole.x) / Math.max(1, p.out - hole.x));
    shapePath(ctx, shapes?.[p.ki] || 'circle', X(p.x), Y(p.y), pr);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Each strike: a mark along the wall where it landed, as long as its push, fading.
  ctx.save();
  ctx.strokeStyle = AMBER;
  ctx.lineWidth = Math.max(2, 0.6 * k);
  for (const s of c.strikes) {
    const a = 1 - s.age / STRIKE_LIFE;
    if (a <= 0) continue;
    ctx.globalAlpha = Math.min(1, a * 1.4);
    const half = (markLength(s.push) / 2) * k;
    const x = X(s.x); const y = Y(s.y);
    ctx.beginPath();
    if (s.wall === 'L' || s.wall === 'R') { ctx.moveTo(x, y - half); ctx.lineTo(x, y + half); } else { ctx.moveTo(x - half, y); ctx.lineTo(x + half, y); }
    ctx.stroke();
  }
  // Water vapour going into the water, and leaving it elsewhere.
  ctx.strokeStyle = WATER;
  ctx.lineWidth = 1.2;
  for (const s of c.swaps) {
    const a = 1 - s.age / (STRIKE_LIFE * 2);
    if (a <= 0) continue;
    ctx.globalAlpha = a;
    ctx.beginPath(); ctx.arc(X(s.x), Y(s.y), pr * (s.into ? 1.2 + (1 - a) * 1.5 : 2.6 - (1 - a) * 1.2), Math.PI, 0); ctx.stroke();
  }
  ctx.restore();
  return e;
}

/** The radius that makes the crowd fill `crowd` of the room's area (a real gas drawn to scale), never below `floor`. */
export function trueRadius2d(crowd, count, area, floor) {
  if (!(count > 0) || !(crowd > 0)) return floor;
  return Math.max(floor, Math.sqrt((crowd * area) / (Math.PI * count)));
}
