/**
 * quicklight/plant.js — What works on the refinery besides its rooms: the pipe racks over the alleys and the lamps on them, the process units packed between
 * the alleys, the tanks in the bund and the manifold on the cellar's deck, the feed heater, the flare stack, the rod pylons, and the far country. The
 * structures a visitor finds their way by are `works.js`; what a unit is made of is `units.js`; the parts of both are `parts.js`.
 *
 * Each builder in `PLANT_BUILDERS` takes the world and returns a Group (or several) in the WORLD frame, with `userData.colliders` in the world frame where
 * a player could touch it (discs `{ x, z, r }`, boxes `{ minX, maxX, minZ, maxZ }`). The far country is `phys: 'ambient'`: it is the horizon, not a place.
 *
 * NOTHING IS SCATTER. Every vessel, frame and pipe belongs to a unit: the packer (`buildUnits`) fills each block between the alleys with whole units, each
 * on its own plot, a metre and more back from the kerb, none on another; a line that comes down off a rack has a plot of its own.
 *
 * ONLY LAMPS ARE LIT: a lamp is a mark the world pools; nothing here owns a light. NO SIGN STANDS IN THE REFINERY: nothing here carries lettering.
 */

import * as THREE from 'three';
import { rng } from '../ember/kit.js';
import { boxUv } from '../mirrowen/kit.js';
import { Forge, structure } from '../mirrowen/forge.js';
import { PLOT, BUND, PIT, SKIRT, STACK, ROOMS, PLANT, PLANT_YARD, land, inPlant } from './refinery-plan.js';
import { BLOCK_FOOT } from './terrain.js';
import { out, shell, vessel, hvessel, band, pipe, flange, valve, nozzle, gauge, cagedLadder, ringPlatform, bulkhead, stairTower, hsec, frame, deck, tray } from './parts.js';
import { UNITS } from './units.js';
import { WORKS, buildWorks, tank, sphere } from './works.js';


const PI = Math.PI, TAU = PI * 2;
/** A filament's light behind clear glass. */
const LAMP = 0xffb866;

/** The walk's nearest edge to a rectangle (m). */
const walkGap = (plan, r) => {
  let d = Infinity;
  for (const v of plan.openVols) {
    const q = v.rect;
    const dx = Math.max(q.minX - r.maxX, 0, r.minX - q.maxX), dz = Math.max(q.minZ - r.maxZ, 0, r.minZ - q.maxZ);
    d = Math.min(d, Math.hypot(dx, dz));
  }
  return d;
};
/** How finely a thing that far from the walk is made (`parts.js`, HOW FINE). */
const lodAt = gap => (gap < 7 ? 0 : gap < 24 ? 1 : 2);

/** A lamp on a bracket off a post or a wall at (x, y, z), reaching `arm` out: a bent arm, an enamelled shade, the glass in its cage. */
function bracketLamp(F, g, ctx, x, y, z, arm, { intensity = 8, distance = 14 } = {}) {
  const X = x + arm[0], Z = z + arm[1];
  pipe(F, 'darkSteel', [[x, y + 0.18, z], [x + arm[0] * 0.3, y + 0.62, z + arm[1] * 0.3], [X, y + 0.62, Z], [X, y + 0.34, Z]], 0.026, { seg: 7, bend: 0.16 });
  F.beam('darkSteel', [x, y - 0.12, z], [x + arm[0] * 0.55, y + 0.6, z + arm[1] * 0.55], 0.03, 0.03);
  shell(F, 'darkSteel', [[0.33, 0], [0.31, 0.04], [0.13, 0.17], [0.09, 0.32], [0.03, 0.34]], X, y + 0.1, Z, 18); shell(F, 'paint', [[0.12, 0.15], [0.3, 0.035], [0.325, 0]], X, y + 0.1, Z, 18);
  F.cyl('lantern', 0.09, 0.11, 0.2, 12, X, y + 0.1, Z); if (!F.lod) for (let i = 0; i < 4; i++) { const [a, b] = out(i * PI / 2, 0.13); F.tube('darkSteel', [X + a, y + 0.2, Z + b], [X + a * 0.8, y - 0.03, Z + b * 0.8], 0.007, 3); }
  const mark = new THREE.Object3D(); mark.position.set(X, y, Z); mark.userData.lamp = { color: LAMP, intensity, distance, decay: 1.4 }; mark.userData.lampMount = { kind: 'bracket', anchor: [x, y + 0.18, z], arm };
  g.add(mark); ctx.lamps.push(mark);
}

/* ================================================================== where things may stand */

/**
 * The rod pylons: three on the plant (the plot's corners and the lower grid's east tank field), six on the lava field round it. Their tips are what the
 * lightning strikes.
 */
const ROD_SITES = [
  [76, 26, 'plant'], [-47.5, 66, 'plant'], [76, -82, 'plant'],
  [-190, -140, 'far'], [-40, -300, 'far'], [170, -220, 'far'], [300, 60, 'far'], [110, 290, 'far'], [-260, 150, 'far']
];
const ROD_H = { plant: 36, far: 44 };
export const ROD_TIPS = ROD_SITES.map(([x, z, k]) => [x, land(x, z) + ROD_H[k] + 3.5, z]);

/** The feed heater, on the plot west of the cracking reactor, its stack, and the stair up its west end. */
export const HEATER = { x: -48.5, z: 22, w: 14, d: 9, h: 11, stack: 42 };
const HEATER_STAIR = { minX: -61.6, maxX: -56.6, minZ: 18.4, maxZ: 25.6 };

/** Rectangles nothing of the plant may stand in: the walk and its walls, the rooms and their walls, the built structures. */
function keepOuts(plan) {
  const out = [];
  const grow = (r, m) => ({ minX: r.minX - m, maxX: r.maxX + m, minZ: r.minZ - m, maxZ: r.maxZ + m });
  for (const v of plan.volumes) out.push(grow(v.rect, v.kind === 'room' ? (v.room.doorT + 0.8) : 1.3));
  out.push(grow(BLOCK_FOOT, 1.0));
  out.push({ ...grow({ minX: SKIRT.x - SKIRT.r - 2, maxX: SKIRT.x + SKIRT.r + 2, minZ: SKIRT.z - SKIRT.r - 2, maxZ: SKIRT.z + SKIRT.r + 2 }, 0), skirt: true });
  out.push({ minX: SKIRT.x - SKIRT.r - 4, maxX: SKIRT.x - SKIRT.r - 0.5, minZ: SKIRT.z - 2.5, maxZ: SKIRT.z + 2.5 });  // the riser
  out.push({ ...grow(BUND, BUND.wall + 0.8), bund: true });
  out.push(grow({ minX: HEATER.x - HEATER.w / 2, maxX: HEATER.x + HEATER.w / 2, minZ: HEATER.z - HEATER.d / 2, maxZ: HEATER.z + HEATER.d / 2 }, 1.5));
  for (const [x, z, k] of ROD_SITES) if (k === 'plant') out.push({ minX: x - 4, maxX: x + 4, minZ: z - 4, maxZ: z + 4 });
  // The earth over the bunkers.
  for (const r of ROOMS) if (r.mound) out.push({ ...grow(r.rect, 7.5), mound: true });
  // The reactor train's table and its edge platform.
  const t = ROOMS.find(r => r.shell === 'table').rect;
  out.push(grow(t, 3.2));
  // The flare's knock-out drum outside the yard's fence.
  out.push({ minX: 86, maxX: 96, minZ: 66, maxZ: 92 });
  // The flare header along the yard's south fence.
  out.push({ minX: 36, maxX: 96, minZ: 90.4, maxZ: 94 });
  // The heater's stair, and every named structure (`works.js`).
  out.push(HEATER_STAIR, ...Object.values(WORKS));
  return out;
}
const hit = (list, r, gap = 0) => list.some(k => r.minX < k.maxX + gap && r.maxX > k.minX - gap && r.minZ < k.maxZ + gap && r.maxZ > k.minZ - gap);

/* ================================================================== the pipe racks */

const LINES = [[0.3, 'cladding'], [0.16, 'pipeGrey'], [0.38, 'cladding'], [0.12, 'pipeBare'], [0.2, 'pipeGreen'], [0.11, 'pipeOchre'], [0.26, 'jacketDull'], [0.14, 'pipeBlue'], [0.32, 'cladding'], [0.1, 'galv']];
const UPPER = [[0.15, 'pipeOchre'], [0.24, 'cladding'], [0.1, 'pipeGrey'], [0.33, 'cladding'], [0.18, 'pipeBare'], [0.12, 'hydrant'], [0.26, 'cladding'], [0.09, 'galv']];

/**
 * A rack over every alley: steel bents every 6 m, their two stanchions standing just outside the kerbs, two tiers of pipes running the alley's length. The
 * east-west racks carry their tiers at 5.6 and 7.4 m and run on over the junctions; the north-south racks at 6.5 and 8.3 m, so where two cross their pipes
 * pass one over the other. A lamp on a bracket off every other bent, leaning out over the alley, alternate sides. Every so often a line leaves the rack,
 * comes down beside the alley through a valve at hand height and goes into the ground: `w.rackPlots` is where, for the packer.
 */
function buildRacks(w) {
  const plan = w.plan, ctx = w.ctx, groups = [];
  w.rackPlots = [];
  // What a stanchion may not stand in: the structures (not the walk, which is tested on its own), the bund only to its wall.
  const solid = keepOuts(plan).slice(plan.volumes.length).filter(r => !r.bund && !r.skirt && !r.mound);
  solid.push({ minX: BUND.minX - BUND.wall, maxX: BUND.maxX + BUND.wall, minZ: BUND.minZ - BUND.wall, maxZ: BUND.maxZ + BUND.wall });
  /** A building face a bent's end may be bolted to instead: the control block, or a room's outer wall. */
  const faceAt = (x, z) => {
    const B = BLOCK_FOOT;
    if (x > B.minX - 0.05 && x < B.maxX && z > B.minZ && z < B.maxZ) return true;
    for (const r of plan.roofed) { const q = r.rect, m = (r.room?.doorT ?? 0.6); if (x > q.minX - m - 0.05 && x < q.maxX + m + 0.05 && z > q.minZ - m && z < q.maxZ + m) return true; }
    return false;
  };
  /**
   * Where a bent's leg goes at (x, z): `{ base }` a stanchion from the land there (level with the alley or higher, as on the
   * earth by a bunker); `{ wall: true }` the beam's end in a shoe on a building's face at the alley's edge; or null.
   */
  const leg = (x0, z0, y, edge, out) => {
    // Try the leg just outside the kerb; where the land behind is higher (a retaining wall stands there), further out.
    for (const extra of [0, 0.45]) {
      const x = x0 + out[0] * extra, z = z0 + out[1] * extra;
      let bad = false;
      for (const [dx, dz] of [[0.2, 0.2], [-0.2, 0.2], [0.2, -0.2], [-0.2, -0.2]]) if (plan.volumeAt(x + dx, z + dz)) bad = true;
      if (bad) return null;
      if (faceAt(edge[0], edge[1]) || faceAt(x, z)) return { wall: true };
      for (const r of plan.roofed) { const q = r.rect, m = (r.room?.doorT ?? 0.6) + 0.5; if (x > q.minX - m && x < q.maxX + m && z > q.minZ - m && z < q.maxZ + m) return null; }
      if (hit(solid, { minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3 })) return null;
      if (Math.hypot(x - SKIRT.x, z - SKIRT.z) < SKIRT.r + SKIRT.t + 0.9) return null;
      const lb = Math.max(land(x - 0.3, z - 0.3), land(x + 0.3, z + 0.3), land(x - 0.3, z + 0.3), land(x + 0.3, z - 0.3));
      if (lb < y - 0.3 || lb > y + 4) return null;
      if (lb > y + 0.3 && extra === 0) continue;
      return { base: Math.max(y, lb), at: [x, z] };
    }
    return null;
  };
  let lampSide = 0;
  for (const v of plan.openVols) {
    if (v.kind !== 'alley') continue;
    const r = v.rect, y = v.floor.y0, alongX = r.maxX - r.minX > r.maxZ - r.minZ;
    const [a0, a1] = alongX ? [r.minX, r.maxX] : [r.minZ, r.maxZ], [s0, s1] = alongX ? [r.minZ, r.maxZ] : [r.minX, r.maxX];
    const tiers = alongX ? [5.6, 7.4] : [6.5, 8.3], off = 0.55, P = (a, s) => (alongX ? [a, s] : [s, a]), Q = (a, h, s) => (alongX ? [a, y + h, s] : [s, y + h, a]);
    groups.push(structure(ctx, `pipe-rack:${v.id}`, (F, g) => {
      F.lod = 0;
      const bents = []; let lastLamp = -Infinity;
      for (let a = a0 + 3; a <= a1 - 3 + 1e-6; a += 6) {
        let p0 = P(a, s0 - off), p1 = P(a, s1 + off);
        const out0 = alongX ? [0, -1] : [-1, 0], out1 = alongX ? [0, 1] : [1, 0], L0 = leg(p0[0], p0[1], y, P(a, s0 - 0.1), out0), L1 = leg(p1[0], p1[1], y, P(a, s1 + 0.1), out1);
        if (!L0 || !L1 || (L0.wall && L1.wall)) continue;
        if (L0.at) p0 = L0.at; if (L1.at) p1 = L1.at;
        // A leg on a face is no leg: the beam runs to the wall and sits in a shoe there.
        if (L0.wall) p0 = P(a, s0); if (L1.wall) p1 = P(a, s1);
        bents.push({ a, p0, p1, L0, L1 });
        for (const [p, L] of [[p0, L0], [p1, L1]]) {
          if (L.wall) { for (const t of tiers) F.box('darkSteel', 0.36, 0.5, 0.36, p[0], y + t - 0.3, p[1]); continue; }
          // Its foot is cased in concrete against a pool fire, on a base plate with its bolts.
          F.box('concrete', 0.56, 0.16, 0.56, p[0], L.base + 0.06, p[1]); F.box('steel', 0.46, 0.03, 0.46, p[0], L.base + 0.155, p[1], 0, 0, 0, 0); for (const i of [-1, 1]) for (const j of [-1, 1]) F.tube('steel', [p[0] + i * 0.19, L.base + 0.15, p[1] + j * 0.19], [p[0] + i * 0.19, L.base + 0.23, p[1] + j * 0.19], 0.016, 5);
          F.box('concrete', 0.38, 2.2, 0.38, p[0], L.base + 1.27, p[1], 0, 0, 0, 0.03); hsec(F, 'frame', [p[0], L.base + 0.17, p[1]], [p[0], y + tiers[1] + 0.25, p[1]], 0.3, 0.26, { turned: !alongX });
          F.box('steel', 0.34, 0.025, 0.34, p[0], y + tiers[1] + 0.26, p[1], 0, 0, 0, 0);
        }
        for (const t of tiers) hsec(F, 'frame', [p0[0], y + t - 0.2, p0[1]], [p1[0], y + t - 0.2, p1[1]], 0.3, 0.2);
        for (const [p, sgn, L] of [[p0, 1, L0], [p1, -1, L1]]) if (!L.wall) for (const t of tiers) { const h = y + t; F.beam('frame', [p[0], h - 1.25, p[1]], alongX ? [p[0], h - 0.34, p[1] + sgn * 0.9] : [p[0] + sgn * 0.9, h - 0.34, p[1]], 0.08, 0.08); }
        // A lamp every 9 m or so, alternately on each side, 0.9 m out over the alley at 4.6 m; and on the last bent before the alley's end.
        if (a - lastLamp >= 8.5 || (a + 6 > a1 - 3 && a - lastLamp >= 5)) {
          lastLamp = a; let side = (lampSide++) % 2; if ((side ? L1 : L0).wall) side = 1 - side;
          const p = side ? p1 : p0, sgn = side ? -1 : 1; bracketLamp(F, g, ctx, p[0], y + 4.6, p[1], alongX ? [0, sgn * 0.9] : [sgn * 0.9, 0]);
        }
      }
      if (bents.length < 2) return;
      // The struts that tie bent to bent, and the crossed bay in the middle of the run.
      const mid = bents.length >> 1;
      for (let i = 0; i < bents.length - 1; i++) { const A = bents[i], B = bents[i + 1]; if (B.a - A.a > 6.5) continue; for (const k of ['p0', 'p1']) { const l = k === 'p0' ? 'L0' : 'L1'; if (A[l].wall || B[l].wall || Math.hypot(A[k][0] - B[k][0], A[k][1] - B[k][1]) > 6.2) continue; for (const t of tiers) hsec(F, 'frame', [A[k][0], y + t - 0.62, A[k][1]], [B[k][0], y + t - 0.62, B[k][1]], 0.2, 0.14); if (i === mid) { F.beam('frame', [A[k][0], y + 3.4, A[k][1]], [B[k][0], y + tiers[0] - 0.75, B[k][1]], 0.07, 0.07); F.beam('frame', [B[k][0], y + 3.4, B[k][1]], [A[k][0], y + tiers[0] - 0.75, A[k][1]], 0.07, 0.07); } } }
      const from = Math.max(a0, bents[0].a - 3), to = Math.min(a1, bents[bents.length - 1].a + 3), plots = [];
      tiers.forEach((t, ti) => {
        // A full rack: pipes side by side across its whole width, the big lines jacketed, a gap between each for the shoes.
        const rows = ti === 0 ? LINES : UPPER, lay = []; let s = s0 - off + 0.3;
        for (let i = 0; s + 2 * rows[i % rows.length][0] < s1 + off - (ti ? 0.75 : 0.25); i++) { const [rr, key] = rows[i % rows.length]; lay.push([s + rr, rr, key]); s += 2 * rr + 0.16; }
        lay.forEach(([c, rr, key], i) => {
          const h = t - 0.05 + rr + (rr > 0.22 ? 0.06 : 0), f = from + (i * 0.37 % 0.8), e = to - (i * 0.53 % 0.8), pts = [Q(f, h, c)], jacket = rr >= 0.22;
          // Some of the hot lines on top jump up and over and down again, to take up their own growth.
          if (ti === 1 && i % 3 === 1 && bents.length > 4) { const m = bents[mid].a + 1.2 + i * 0.12; pts.push(Q(m, h, c), Q(m, h + 1.3 + i * 0.05, c), Q(m + 2.6 - i * 0.1, h + 1.3 + i * 0.05, c), Q(m + 2.6 - i * 0.1, h, c)); }
          // Its ends: a blind flange, or a riser off to the next rack's height with its valve shut.
          const up = i % 4 === 2 && ti === 0; if (up) { pts.unshift(Q(f, h + 0.8, c)); pts.push(Q(e, h, c), Q(e, h + 0.8, c)); } else pts.push(Q(e, h, c));
          pipe(F, key, pts, rr, { seg: rr > 0.2 ? 16 : 10, bend: rr * 2.2, laps: jacket ? 3 : 0, ends: true });
          if (jacket) for (const b of bents) if (b.a > f + 0.3 && b.a < e - 0.3) F.box('steel', alongX ? 0.36 : 0.09, 0.1, alongX ? 0.09 : 0.36, ...Q(b.a, t - 0.02, c), 0, 0, 0, 0);
          if (!jacket && rr > 0.1 && i % 3 === 0 && e - f > 14) { const q = f + 4 + (i * 5.3 % (e - f - 8)); valve(F, Q(q, h, c), alongX ? [1, 0, 0] : [0, 0, 1], rr); }
        });
        if (ti === 1) { const w0 = s1 + off - 0.4; if (alongX) tray(F, from + 0.5, to - 0.5, y + t + 0.05, w0, 0.42); else F.at(w0, 0, 0, -PI / 2, () => tray(F, from + 0.5, to - 0.5, y + t + 0.05, 0, 0.42)); }
        if (ti === 0) for (let i = 1, side = 0; i < bents.length; i++) {
          // A line off the rack: up over its neighbours, out past the stanchions, down through a valve and into the ground.
          const a = bents[i].a - 3 + (i % 3 - 1) * 0.7; side ^= 1; if (i % 2 === 0 && bents.length > 5) continue;
          for (const sd of [side, 1 - side]) {
            const S = sd ? s1 + off + 0.95 : s0 - off - 0.95, [px, pz] = P(a, S), b = { minX: px - 0.62, maxX: px + 0.62, minZ: pz - 0.62, maxZ: pz + 0.62 };
            const flat = [[b.minX, b.minZ], [b.maxX, b.maxZ], [b.minX, b.maxZ], [b.maxX, b.minZ]].every(([X, Z]) => inPlant(X, Z) && Math.abs(land(X, Z) - y) < 0.03);
            if (!flat || hit(solid, b, 0.2) || hit(plan.volumes.map(q => q.rect), b, 0.7) || hit(plots, b, 2) || hit(w.rackPlots, b, 0.4) || Math.hypot(px - SKIRT.x, pz - SKIRT.z) < SKIRT.r + 3) continue;
            const [c, rr, key] = lay[sd ? lay.length - 2 - (i % 2) : 1 + (i % 2)], q = Math.min(rr, 0.15), h = t + 0.98 + q, ax = alongX ? [1, 0, 0] : [0, 0, 1], sg = sd ? 1 : -1;
            pipe(F, key, [Q(a, t + rr, c), Q(a, h, c), Q(a, h, S), Q(a, 0.05, S)], q, { seg: 11, bend: q * 3, laps: key === 'cladding' ? 2 : 0 }); valve(F, Q(a, 1.25, S), [0, 1, 0], q, { up: alongX ? [0, 0, -sg] : [-sg, 0, 0], wheel: i % 3 ? 'paintRed' : 'pipeBlue' });
            pipe(F, 'pipeGrey', [Q(a, 2.1, S), Q(a + 0.42, 2.1, S), Q(a + 0.42, 0.05, S)], 0.045, { seg: 7, bend: 0.12 }); gauge(F, [Q(a + 0.42, 2.12, S)[0], y + 2.12, Q(a + 0.42, 2.12, S)[2]], alongX ? [0, 0, -sg] : [-sg, 0, 0], 0.14); F.box('concrete', 1.1, 0.16, 1.1, ...Q(a, 0.04, S)); void ax;
            plots.push(b); w.rackPlots.push(b); break;
          }
        }
      });
    }, { seed: 100 + groups.length }));
  }
  return groups;
}

/* ================================================================== the lamps on the ramps and courts */

/**
 * The ramps and the courts are lit from their walls: a standard on the coping (or, where the wall is only a kerb, beside it) every 8 m, its bracket leaning
 * over the walk.
 */
function buildWalkLamps(w) {
  const plan = w.plan, ctx = w.ctx;
  return structure(ctx, 'walk-lamps', (F, g) => {
    F.lod = 0;
    for (const id of ['rise', 'down-1', 'court-1', 'down-3', 'court-3', 'down-6', 'court-6']) {
      const v = plan.byId.get(id), r = v.rect, alongX = r.maxX - r.minX > r.maxZ - r.minZ;
      // The wall on the side away from the room it serves (the court's far side) or the east/south side of a ramp.
      const sideIsMax = id.startsWith('court') ? !(v.openings.some(o => o.to?.startsWith('door-') && o.side.startsWith('max'))) : true;
      const [a0, a1] = alongX ? [r.minX, r.maxX] : [r.minZ, r.maxZ], plane = alongX ? (sideIsMax ? r.maxZ : r.minZ) : (sideIsMax ? r.maxX : r.minX), sgn = sideIsMax ? 1 : -1, step = id.startsWith('court') ? (a1 - a0) / 2 : 8;
      for (let a = a0 + step / 2; a < a1 - 0.5; a += step) {
        const floor = plan.height(alongX ? a : plane - sgn * 0.5, alongX ? plane - sgn * 0.5 : a), beyond = land(alongX ? a : plane + sgn * 1.0, alongX ? plane + sgn * 1.0 : a);
        const retaining = beyond > floor + 0.5, drop = beyond < floor - 0.5;
        // On a retaining wall the standard stands on its coping; on a parapet, on its coping; on a kerb, just outside it.
        const o = retaining ? 0.3 : drop ? 0.4 : 0.55, [sx, sz] = alongX ? [a, plane + sgn * o] : [plane + sgn * o, a], base = retaining ? beyond + 0.3 : drop ? floor + 1.1 : land(sx, sz), top = Math.max(base + 0.6, floor + 3.9);
        F.box('darkSteel', 0.26, 0.03, 0.26, sx, base + 0.015, sz); for (const i of [-0.09, 0.09]) for (const j of [-0.09, 0.09]) F.tube('steel', [sx + i, base, sz + j], [sx + i, base + 0.06, sz + j], 0.014, 5); F.tube('galv', [sx, base + 0.02, sz], [sx, top, sz], 0.055, 10, 0.04); if (top - base > 1.4) F.box('galv', 0.13, 0.3, 0.1, sx, base + 0.6, sz);
        bracketLamp(F, g, ctx, sx, top - 0.2, sz, alongX ? [0, -sgn * 1.0] : [-sgn * 1.0, 0], { intensity: 7, distance: 12 });
      }
    }
  }, { seed: 90 });
}

/* ================================================================== the units */

/**
 * The process units packed between the alleys. Each block is filled from its alley sides inward, plot by plot, with whole units; a plot that would touch
 * the walk, a room, a heap, a structure or another unit is skipped. What stands in one 40 m square is one structure, so what is out of view is not drawn.
 */
function buildUnits(w) {
  const plan = w.plan, ctx = w.ctx, keep = [...keepOuts(plan), ...w.rackPlots], placed = [], squares = new Map(), counts = {};
  // Each plot draws its own lots, so a room set down in one block leaves the others as they stood.
  const lots = (x, z, n) => rng((1 ^ Math.imul(Math.round(x * 10), 73856093) ^ Math.imul(Math.round(z * 10), 19349663) ^ n) >>> 0); let R;
  const fits = r => !hit(keep, r, 0) && !hit(placed, r, 0.6) && inPlant(r.minX, r.minZ) && inPlant(r.maxX, r.maxZ) && inPlant(r.minX, r.maxZ) && inPlant(r.maxX, r.minZ);
  const flatUnder = r => { const ys = [[r.minX, r.minZ], [r.maxX, r.minZ], [r.minX, r.maxZ], [r.maxX, r.maxZ], [(r.minX + r.maxX) / 2, (r.minZ + r.maxZ) / 2]].map(([x, z]) => land(x, z)); return Math.max(...ys) - Math.min(...ys) < 0.05 ? ys[4] : null; };
  /** Try to stand a unit with its middle at (x, z); true when it stood. It looks toward the walk, so its valves and gauges are on that side. */
  const tryUnit = (x, z, u, s, ax) => {
    const f = u.fp(s, ax), [fx, fz] = Array.isArray(f) ? f : [f, f], r = { minX: x - fx / 2, maxX: x + fx / 2, minZ: z - fz / 2, maxZ: z + fz / 2 };
    if (!fits(r)) return false;
    const y = flatUnder(r); if (y === null) return false;
    const key = `${Math.floor(x / 40)},${Math.floor(z / 40)}`; if (!squares.has(key)) squares.set(key, new Forge(ctx, 7 + squares.size * 31));
    const F = squares.get(key); F.lod = lodAt(walkGap(plan, r));
    const flip = ax ? walkGap(plan, { ...r, minZ: z }) < walkGap(plan, { ...r, maxZ: z }) : walkGap(plan, { ...r, minX: x }) < walkGap(plan, { ...r, maxX: x });
    F.at(x, y, z, (ax || typeof f === 'number' ? 0 : fx < fz ? PI / 2 : 0) + (typeof f === 'number' || flip ? 0 : PI), () => u.build(F, s));
    placed.push(r); counts[u.name] = (counts[u.name] || 0) + 1;
    return true;
  };

  // The blocks between the alleys, and the land beyond them inside the fence: swept on a 7.5 m lattice, nearest the walk first.
  const B = { minX: Math.max(PLANT.minX, -66), maxX: PLANT.maxX - 2, minZ: PLANT.minZ + 2, maxZ: PLANT.maxZ - 2 };
  const cells = [];
  for (let x = B.minX + 4; x < B.maxX - 3; x += 7.5) for (let z = B.minZ + 4; z < B.maxZ - 3; z += 7.5) {
    // Nearest the walk first: what lines an alley is what a player sees.
    let d = Infinity;
    for (const v of plan.openVols) {
      const q = v.rect;
      d = Math.min(d, Math.hypot(Math.max(q.minX - x, 0, x - q.maxX), Math.max(q.minZ - z, 0, z - q.maxZ)));
    }
    cells.push([x, z, d]);
  }
  for (let x = PLANT_YARD.minX + 4; x < PLANT_YARD.maxX - 3; x += 7.5) for (let z = PLANT_YARD.minZ + 4; z < PLANT_YARD.maxZ - 3; z += 7.5) cells.push([x, z, 50]);
  cells.sort((a, b) => a[2] - b[2] || a[0] - b[0] || a[1] - b[1]);
  for (const [x, z] of cells) {
    const order = [0, 1, 2, 3, 4, 5].sort((a, b) => ((a * 7 + Math.floor(x * 13 + z * 7)) % 6) - ((b * 7 + Math.floor(x * 13 + z * 7)) % 6));
    R = lots(x, z, 1);
    for (const i of order) {
      const s = R(), ax = R() > 0.5;
      // Nudge a little off the lattice so the rows do not line up like a parade.
      const jx = (R() - 0.5) * 1.5, jz = (R() - 0.5) * 1.5;
      if (tryUnit(x + jx, z + jz, UNITS[i], s, ax) || tryUnit(x, z, UNITS[i], s, ax)) break;
    }
  }
  // The gaps the big units leave: a finer sweep along every alley's sides, 2.4 to 6 m back from its edge, with the small
  // units and the drums and exchangers turned along the alley.
  for (const v of plan.openVols) {
    if (v.kind !== 'alley' && v.kind !== 'yard') continue;
    const q = v.rect, alongX = q.maxX - q.minX > q.maxZ - q.minZ;
    for (const back of [2.9, 4.6, 7.0]) {
      for (const side of [-1, 1]) {
        const [a0, a1] = alongX ? [q.minX, q.maxX] : [q.minZ, q.maxZ];
        const s = alongX ? (side < 0 ? q.minZ - back : q.maxZ + back) : (side < 0 ? q.minX - back : q.maxX + back);
        for (let a = a0 + 1.5; a < a1 - 1.5; a += 1.5) {
          const [x, z] = alongX ? [a, s] : [s, a]; R = lots(x, z, 2);
          for (const i of [6, 7, 3, 4, 5, 8]) if (tryUnit(x, z, UNITS[i], R(), i === 7 ? false : alongX)) break;
        }
      }
    }
  }
  // And whatever room is left between units anywhere in the plant: the small units on a 3 m lattice.
  for (let x = B.minX + 2; x < B.maxX - 2; x += 3) for (let z = B.minZ + 2; z < B.maxZ - 2; z += 3) {
    R = lots(x, z, 3);
    for (const i of [6, 7, 8]) if (tryUnit(x, z, UNITS[i], R(), R() > 0.5)) break;
  }
  const groups = [];
  for (const [key, F] of squares) { const g = new THREE.Group(); g.name = `units:${key}`; g.userData.colliders = []; F.finish(g, g.name, {}); groups.push(g); }
  w.unitCounts = counts;
  return groups;
}

/* ================================================================== the bund and the cellar's deck */

/** The tank bund's four tanks on their ring walls, and the manifold on the pump cellar's roof, its lines to the tanks. */
function buildBund(w) {
  const plan = w.plan;
  return structure(w.ctx, 'tank-bund', F => {
    F.lod = 0; const y = PIT;
    for (const [x, z, r, h, key, face] of [[-29.5, -13.4, 2.6, 7.5, 'tankWhite', -1], [-20, -13.4, 2.6, 6.5, 'tankGrey', -1], [-29.5, 1.65, 2.9, 7.0, 'tankGrey', -1], [-20, 1.65, 2.9, 8.0, 'tankWhite', -1]]) tank(F, x, y, z, r, h, { key, seg: 40, t0: 0.9 + face * PI / 2 });
    // The manifold on the cellar's deck: four lines along it, a valve on each, two pumps, and a railing round.
    const room = plan.roomById.get('room-3'), rr = room.vol.rect, D = room.level + room.top + 0.66, K = ['pipeOchre', 'pipeGreen', 'pipeBare', 'pipeBlue'];
    for (let i = 0; i < 4; i++) { const z = rr.minZ + 1.6 + i * 2.8, x0 = rr.minX + 0.5, x1 = rr.maxX - 0.5; pipe(F, K[i], [[x0, D + 0.6, z], [x1, D + 0.6, z]], 0.15, { ends: true }); valve(F, [rr.minX + 3.4 + i * 1.1, D + 0.6, z], [1, 0, 0], 0.15); valve(F, [rr.maxX - 2.6 - i * 0.6, D + 0.6, z], [1, 0, 0], 0.15, { wheel: 'pipeBlue' }); gauge(F, [rr.minX + 5.6 + i, D + 0.75, z]); for (const x of [x0 + 1, x1 - 1.3]) { F.box('concrete', 0.32, 0.4, 0.42, x, D + 0.2, z); F.box('steel', 0.16, 0.05, 0.36, x, D + 0.425, z, 0, 0, 0, 0); } }
    pipe(F, 'cladding', [[rr.minX + 1.2, D + 0.75, rr.minZ + 1.6], [rr.minX + 1.2, D + 1.7, rr.minZ + 1.6], [rr.minX + 1.2, D + 1.7, rr.maxZ - 1.9], [rr.minX + 1.2, D + 0.75, rr.maxZ - 1.9]], 0.12, { laps: 2 });
  }, { seed: 71 });
}

/* ================================================================== the heater, the flare, the pylons */

/** The feed heater: a firebox lined with refractory over its burners, its convection section over that, the breeching, and the stack. */
function buildHeater(w) {
  return structure(w.ctx, 'feed-heater', F => {
    F.lod = 0; const { x, z, w: W, d: D, h: H } = HEATER, y = PLOT, T = y + 3 + H;
    for (const sx of [-W / 2 + 0.35, -W / 6, W / 6, W / 2 - 0.35]) for (const sz of [-D / 2 + 0.35, D / 2 - 0.35]) { F.box('concrete', 0.8, 0.4, 0.8, x + sx, y + 0.18, z + sz); hsec(F, 'steel', [x + sx, y + 0.38, z + sz], [x + sx, y + 3.0, z + sz], 0.36, 0.3); }
    F.box('heaterRed', W, H, D, x, y + 3 + H / 2, z, 0, 0, 0, 0.03); F.box('steel', W + 0.3, 0.3, D + 0.3, x, y + 3.1, z); F.box('steel', W + 0.3, 0.3, D + 0.3, x, T - 0.1, z);
    // The casing is stiffened with channels, up and across, and has peep doors on its long sides.
    for (let i = 0; i <= 7; i++) for (const s of [-1, 1]) hsec(F, 'heaterRed', [x - W / 2 + 0.15 + i * (W - 0.3) / 7, y + 3.2, z + s * (D / 2 + 0.09)], [x - W / 2 + 0.15 + i * (W - 0.3) / 7, T - 0.2, z + s * (D / 2 + 0.09)], 0.18, 0.16); for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) hsec(F, 'heaterRed', [x + s * (W / 2 + 0.09), y + 3.2, z - D / 2 + 0.15 + i * (D - 0.3) / 4], [x + s * (W / 2 + 0.09), T - 0.2, z - D / 2 + 0.15 + i * (D - 0.3) / 4], 0.18, 0.16, { turned: true });
    for (const q of [6.2, 9.2]) for (const s of [-1, 1]) { F.box('heaterRed', W, 0.16, 0.12, x, y + q, z + s * (D / 2 + 0.06)); for (let i = 0; i < 7; i++) { F.box('darkSteel', 0.4, 0.5, 0.1, x - W / 2 + 1.12 + i * (W - 0.3) / 7, y + q - 1.1, z + s * (D / 2 + 0.05)); F.tube('steel', [x - W / 2 + 0.98 + i * (W - 0.3) / 7, y + q - 1.1, z + s * (D / 2 + 0.12)], [x - W / 2 + 0.98 + i * (W - 0.3) / 7, y + q - 0.9, z + s * (D / 2 + 0.12)], 0.02, 5); } }
    // Two galleries round it, and the stair tower that serves them.
    for (const q of [4.7, T - y + 0.1]) { const Y = y + q; for (const s of [-1, 1]) { const z0 = s > 0 ? z + D / 2 + 0.2 : z - D / 2 - 1.3; deck(F, 'grating', x - W / 2 - 1.2, x + W / 2 + 0.1, z0, z0 + 1.1, Y); F.railing('rail', [[x - W / 2 - 1.2, Y, s > 0 ? z0 + 1.1 : z0], [x + W / 2 + 0.1, Y, s > 0 ? z0 + 1.1 : z0]], { h: 1.08, step: 1.4, r: 0.02, toe: true }); for (let i = 0; i <= 6; i++) F.beam('steel', [x - W / 2 + 0.2 + i * (W - 0.4) / 6, Y - 0.7, z + s * D / 2], [x - W / 2 + 0.2 + i * (W - 0.4) / 6, Y - 0.06, z + s * (D / 2 + 1.15)], 0.06, 0.06); bulkhead(F, x - 3, Y + 2.1, z + s * (D / 2 + 0.2), s > 0 ? 0 : PI); bulkhead(F, x + 3, Y + 2.1, z + s * (D / 2 + 0.2), s > 0 ? 0 : PI); } deck(F, 'grating', x - W / 2 - 1.25, x - W / 2 - 0.2, z - D / 2 - 1.3, z + D / 2 + 1.3, Y); }
    stairTower(F, -58.4, y, z, 0, T - y + 0.1, { rise: 2.35 }); for (const q of [T + 0.1]) { deck(F, 'grating', -57.4, x - W / 2 - 1.1, z + 0.4, z + 1.5, q); F.beam('steel', [-57.4, q - 0.1, z + 0.4], [x - W / 2 - 1.1, q - 0.1, z + 0.4], 0.1, 0.2); F.beam('steel', [-57.4, q - 0.1, z + 1.5], [x - W / 2 - 1.1, q - 0.1, z + 1.5], 0.1, 0.2); }
    // The burners under the floor on their fuel ring.
    for (const sx of [-5.2, -3.1, -1.0, 1.1, 3.2, 5.3]) { F.cyl('darkSteel', 0.36, 0.46, 0.9, 16, x + sx, y + 2.5, z); F.cyl('stainless', 0.2, 0.2, 0.5, 14, x + sx, y + 1.85, z); pipe(F, 'pipeOchre', [[x + sx, y + 1.65, z], [x + sx, y + 1.3, z], [x + sx, y + 1.3, z + 1.3]], 0.045, { seg: 8 }); valve(F, [x + sx, y + 1.3, z + 0.75], [0, 0, 1], 0.045); }
    pipe(F, 'pipeOchre', [[x - W / 2 + 0.6, y + 1.3, z + 1.35], [x + W / 2 - 0.6, y + 1.3, z + 1.35]], 0.1, { ends: true });
    // The convection section, its header boxes and the tubes that come back out at its ends; the breeching; the stack in its courses.
    F.box('cladding', W - 3, 4, D - 3, x, T + 2, z, 0, 0, 0, 0.03); for (const e of [-1, 1]) { F.box('pipeGrey', 0.5, 3.4, D - 3.6, x + e * (W / 2 - 1.25), T + 2, z); for (let i = 0; i < 5; i++) for (const q of [-1, 1]) { const g = new THREE.TorusGeometry(0.26, 0.085, 8, 12, PI); g.rotateZ(-PI / 2); if (e < 0) g.rotateY(PI); g.translate(x + e * (W / 2 - 1.0), T + 0.8 + i * 0.62, z + q * 1.3); F.add('pipeBare', g); } }
    F.prism('cladding', [[-3.6, 0], [3.6, 0], [1.5, 2.6], [-1.5, 2.6]], D - 3.4, g => g.translate(x, T + 4, z - (D - 3.4) / 2)); const sy = T + 6.6, sh = y + HEATER.stack - sy; shell(F, 'rusted', [[1.5, 0], [1.38, 1.2], [1.22, sh]], x, sy - 0.2, z, 32); for (let q = 3; q < sh; q += 3) band(F, 'darkSteel', x, sy + q, z, 1.42 - 0.2 * q / sh, 0.12, 0.05, 32); shell(F, 'stainless', [[1.24, sh - 2.2], [1.25, sh - 0.2], [1.3, sh - 0.2], [1.3, sh], [1.1, sh]], x, sy - 0.2, z, 32); F.cyl('void', 1.1, 1.1, 0.04, 20, x, sy + sh - 0.5, z);
    ringPlatform(F, x, sy + 11, z, 1.38, 1.05, 0, TAU); cagedLadder(F, x, z, 1.42, 1.2, T + 4.2, sy + 12); F.tube('steel', [x + 1.35, sy + sh - 1, z], [x + 1.35, sy + sh + 2, z], 0.03, 5);
    // The transfer line from the heater's outlet to the riser's foot.
    const rx = SKIRT.x - SKIRT.r - SKIRT.t - 0.15 - 1.6; pipe(F, 'cladding', [[x + W / 2, y + 6, z], [rx - 2.5, y + 6, z], [rx - 2.5, y + 6, SKIRT.z], [rx - 1.03, y + 6, SKIRT.z]], 0.35, { seg: 18, bend: 0.9, laps: 2 }); for (const q of [z + 1.2]) hsec(F, 'frame', [rx - 2.5, y, q + 1.2], [rx - 2.5, y + 5.62, q + 1.2], 0.24, 0.2);
  }, { seed: 73 });
}

/** A lattice mast that tapers to a head, a rod of copper on it, and its strap down one leg to an earth pit. */
function rodMast(F, x, y, z, h, base, bays) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) F.box('concrete', 1.0, 0.7, 1.0, x + a * base, y + 0.3, z + b * base);
  F.lattice('galv', [x, y + 0.6, z], [x, y + h * 0.55, z], base * 2, base * 0.95, Math.round(bays * 0.45), { chord: 0.1, brace: 0.045, up: [0, 0, 1] }); F.lattice('galv', [x, y + h * 0.55, z], [x, y + h, z], base * 0.95, 0.5, Math.round(bays * 0.55), { chord: 0.075, brace: 0.036, up: [0, 0, 1] });
  F.tube('copper', [x, y + h - 0.6, z], [x, y + h + 3.5, z], 0.05, 7, 0.02); F.tube('copper', [x + base, y + 0.4, z + base], [x + 0.25, y + h, z + 0.25], 0.03, 5);
}
/** The rod pylons on the plant. (Those on the lava field are the far country's.) */
function buildPylons(w) {
  return structure(w.ctx, 'rod-pylons', F => { F.lod = 1; for (const [x, z, kind] of ROD_SITES) if (kind === 'plant') { rodMast(F, x, land(x, z), z, ROD_H.plant, 1.8, 15); F.ladder('steel', [x - 1.75, land(x, z) + 0.7, z], [x - 0.35, land(x, z) + ROD_H.plant - 1, z], 0.4, 0.016, [0, 0, 1]); } }, { seed: 79 });
}

/**
 * The flare: the stack in the flare yard's south-east corner, held up in a three-legged derrick; the flare header coming in along the yard's south fence
 * from the plant to the knock-out drum outside the east fence, and up to the stack's foot. Its flame is the air's (`effects.js`).
 */
function buildFlare(w) {
  const { x, z, h } = STACK, y = PLOT, legs = [0, 1, 2].map(i => { const a = i * TAU / 3 + 0.4; return [x + Math.cos(a) * 4.5, z + Math.sin(a) * 4.5]; });
  const colliders = [{ x, z, r: 1.4 }, ...legs.map(([lx, lz]) => ({ x: lx, z: lz, r: 0.9 }))];
  return structure(w.ctx, 'flare-stack', F => {
    F.lod = 0; const at = (i, q) => { const t = (q - 0.6) / (h - 4.6), [lx, lz] = legs[i % 3]; return [x + (lx - x) * (1 - 0.86 * t), y + q, z + (lz - z) * (1 - 0.86 * t)]; };
    const tiers = [0.6, 6, 12, 18, 24, 30, 36, h - 4]; for (let i = 0; i < 3; i++) { F.box('concrete', 1.2, 0.8, 1.2, legs[i][0], y + 0.3, legs[i][1]); F.tube('galv', at(i, 0.6), at(i, h - 4), 0.17, 12, 0.11); disc3(F, legs[i], y + 0.71); for (let k = 0; k < tiers.length - 1; k++) { if (k) F.tube('galv', at(i, tiers[k]), at(i + 1, tiers[k]), 0.07, 8); if (k) { F.tube('galv', at(i, tiers[k]), at(i + 1, tiers[k + 1]), 0.055, 7); F.tube('galv', at(i + 1, tiers[k]), at(i, tiers[k + 1]), 0.055, 7); } F.tube('galv', at(i, tiers[k + 1]), [x, y + tiers[k + 1], z], 0.05, 6); } }
    // The water seal at its foot, the riser, the molecular seal near its head, the tip in its shield.
    F.cyl('concrete', 1.25, 1.3, 0.5, 20, x, y + 0.2, z); vessel(F, 'pipeGrey', x, y + 0.45, z, 1.05, 3.0, { seg: 28, top: 0.5 }); shell(F, 'rusted', [[0.45, 3.7], [0.45, h - 7], [0.85, h - 6.4], [0.85, h - 4.2], [0.45, h - 3.6], [0.45, h - 0.4]], x, y, z, 22); for (let q = 9; q < h - 8; q += 6) flange(F, [x, y + q, z], [0, 1, 0], 0.45, { pair: true });
    shell(F, 'stainless', [[0.46, h - 0.6], [0.62, h - 0.1], [0.72, h + 0.6], [0.72, h + 1.7]], x, y, z, 22); shell(F, 'void', [[0.7, h + 1.7], [0.7, h + 0.6], [0.4, h + 0.2]], x, y, z, 22); for (let i = 0; i < 4; i++) { const [a, b] = out(i / 4 * TAU + 0.3, 0.86); F.tube('stainless', [x + a, y + h - 3, z + b], [x + a, y + h + 1.9, z + b], 0.05, 7); if (i < 3) F.tube('steel', [x + a * 0.68, y + 4, z + b * 0.68], [x + a * 0.68, y + h - 7, z + b * 0.68], 0.03, 5); }
    ringPlatform(F, x, y + h - 3.4, z, 0.5, 1.35, 0, TAU); ringPlatform(F, x, y + 21, z, 0.48, 1.1, 0, TAU); cagedLadder(F, x, z, 0.5, 2.0, y + 3.8, y + 22, { off: 0.45 }); cagedLadder(F, x, z, 0.5, 2.8, y + 21, y + h - 7.2, { off: 0.45 }); cagedLadder(F, x, z, 0.85, 2.8, y + h - 7.2, y + h - 2.4, { off: 0.2 });
    // The header on its stools, to the knock-out drum, and to the stack's foot.
    pipe(F, 'pipeBare', [[38, y + 3.4, 91.6], [89.5, y + 3.4, 91.6], [89.5, y + 3.4, 81.6]], 0.4, { seg: 20, bend: 1.2, ends: true }); for (let px = 40; px < 89; px += 6) { F.box('concrete', 0.7, 0.4, 0.7, px, y + 0.15, 91.6); for (const s of [-1, 1]) hsec(F, 'frame', [px, y + 0.35, 91.6 + s * 0.42], [px, y + 2.86, 91.6 + s * 0.42], 0.16, 0.16); F.box('frame', 0.2, 0.14, 1.2, px, y + 2.92, 91.6); }
    F.turned(89.5, y + 2.9, 76, 0, PI / 2, 0, () => { hvessel(F, 'pipeGrey', 0, 0, 0, 1.75, 8.6, { seg: 36 }); for (const q of [-3.6, 3.6]) F.turned(q, 0, 0, 0, 0, PI / 2, () => band(F, 'galv', 0, 0, 0, 1.75, 0.1, 0.03, 36)); nozzle(F, 'pipeGrey', [1.6, 1.65, 0], [0, 1, 0], 0.4, 0.3); }); for (const q of [72.9, 79.1]) { F.box('concrete', 3.4, 1.7, 0.5, 89.5, y + 0.8, q); } cagedLadder(F, 91.2, 76, 0, PI / 2, y + 0.1, y + 5.4, { cage: false, off: 0.15 });
    pipe(F, 'pipeBare', [[89.5, y + 4.6, 76], [89.5, y + 6.3, 76], [87.3, y + 6.3, 76], [87.3, y + 6.3, z], [x + 0.4, y + 6.3, z]], 0.3, { seg: 18, bend: 0.8 }); pipe(F, 'pipeGrey', [[90.6, y + 1.3, 74], [92.6, y + 1.3, 74], [92.6, y + 1.3, 80]], 0.1, { ends: true }); valve(F, [92.6, y + 1.3, 77], [0, 0, 1], 0.1);
  }, { seed: 83, colliders });
}
const disc3 = (F, [x, z], y) => { F.box('steel', 0.7, 0.03, 0.7, x, y, z, 0, 0, 0, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) F.tube('steel', [x + a * 0.27, y, z + b * 0.27], [x + a * 0.27, y + 0.12, z + b * 0.27], 0.025, 6); };

/* ================================================================== the far country */

/**
 * The shield volcano east of the plant, centred at its own origin: 520 m to its foot (at y -45), its summit about 130 m.
 * Height falls off as a shield's does (steep near the top, long and low at the foot); overlapping flow lobes swell the
 * flanks; gullies are cut down the fall line, deepest mid-slope; a crater sits in the summit with a notched rim.
 */
function shieldGeometry() {
  const R = 520, RINGS = 26, SEG = 112;
  const hash = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const vn = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
  };
  const fbm2 = (x, y) => vn(x, y) * 0.5 + vn(x * 2.1, y * 2.1) * 0.3 + vn(x * 4.3, y * 4.3) * 0.2;
  const pos = [], kind = [], idx = [];
  for (let i = 0; i <= RINGS; i++) {
    const t = i / RINGS;                      // 0 at the summit, 1 at the foot
    const rho = R * Math.pow(t, 1.15);
    for (let j = 0; j <= SEG; j++) {
      const th = (j / SEG) * Math.PI * 2;
      const x = Math.cos(th) * rho, z = Math.sin(th) * rho;
      const ca = Math.cos(th), sa = Math.sin(th);
      // The shield's profile, then the summit crater (a dish 9 m deep inside 34 m, the rim notched).
      // A shield is a broad dome: flat over the summit, its flanks a few degrees, easing out at its foot.
      let y = -45 + 175 * Math.pow(1 - Math.min(1, rho / R) ** 2, 1.7);
      const rim = 34 + (vn(th * 3, 1.7) - 0.5) * 10;
      if (rho < rim) y -= 9 * (1 - (rho / rim) ** 2) + (vn(th * 6, 3.1) < 0.3 ? 3 : 0);
      // Flow lobes: broad swells that run downhill, a few metres high, most on the mid and lower flanks.
      const lobe = (fbm2(ca * 2.2 + sa * 0.7 + 5, rho / 140) - 0.5) * 14 * Math.sin(Math.PI * Math.min(1, t * 1.2));
      // Gullies: narrow cuts down the fall line, deepest mid-slope, wandering a little as they go.
      const wander = (vn(rho / 90, th * 2) - 0.5) * 0.25;
      const g1 = Math.pow(1 - Math.abs(Math.sin((th + wander) * 23 + vn(th * 4, 0.5) * 3)), 8);
      const gDepth = g1 * 7 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * (0.5 + vn(th * 9, 2.2));
      y += lobe - gDepth;
      pos.push(x, y, z);
      // The flow's own rock (`ground.js`): gullies in shade, ash on the lobes' backs and up toward the summit, rust at the rim.
      const ash = Math.max(0, lobe / 14) * 0.3 + (1 - t) * 0.3;
      kind.push(0.95 - g1 * 0.4, 0.15, rho < rim * 1.8 ? 0.55 : 0.08, Math.min(1, ash));
    }
  }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) {
    const a = i * (SEG + 1) + j, b = a + 1, c = a + SEG + 1, d = c + 1;
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('kind', new THREE.Float32BufferAttribute(kind, 4));
  boxUv(geo, 1);
  geo.setIndex(idx);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  return geo;
}

/** A transmission tower: a waisted lattice with three arms a side. @returns where its six lines hang */
function gridTower(F, x, y, z, turn, h = 38) {
  const tips = [];
  F.at(x, y, z, turn, () => { F.lattice('galv', [0, 0, 0], [0, h * 0.62, 0], 6.4, 1.8, 7, { chord: 0.16, brace: 0.08, up: [0, 0, 1] }); F.lattice('galv', [0, h * 0.62, 0], [0, h, 0], 1.8, 0.8, 7, { chord: 0.13, brace: 0.07, up: [0, 0, 1] }); for (const [q, l] of [[0.66, 6.2], [0.79, 7.6], [0.91, 5.6]]) for (const s of [-1, 1]) { for (const d of [-0.6, 0.6]) { F.tube('galv', [0, h * q, d], [s * l, h * q + 0.5, 0], 0.09, 4); F.tube('galv', [0, h * q + 2.0, d], [s * l, h * q + 0.6, 0], 0.07, 4); } F.tube('porcelain', [s * l, h * q + 0.5, 0], [s * l, h * q - 2.2, 0], 0.16, 5); const [a, b] = out(turn + PI / 2, s * l); tips.push([x + a, y + h * q - 2.2, z + b]); } });
  return tips;
}
/** The neighbour to the north-east: another works on the same field, columns and stacks and lit platforms, too far to walk to. */
function neighbour(F, X, Z, seed) {
  const R = rng(seed);
  for (let i = 0; i < 26; i++) { const x = X + (R() - 0.5) * 130, z = Z + (R() - 0.5) * 60, y = land(x, z), r = 1.2 + R() * 2.4, h = 18 + R() * R() * 44; vessel(F, i % 3 ? 'cladding' : 'jacketDull', x, y, z, r, h, { seg: 16 }); for (let q = 9; q < h; q += 9) { band(F, 'grating', x, y + q, z, r, 0.25, 1.2, 14); band(F, 'rail', x, y + q + 1, z, r + 1.1, 0.12, 0.1, 14); if (i % 2) F.box('lantern', 0.5, 0.5, 0.5, x - r - 1, y + q + 2, z, 0, 0, 0, 0); } F.tube('cladding', [x + r + 0.8, y, z], [x + r + 0.8, y + h + 2, z], 0.4, 6); }
  for (let i = 0; i < 4; i++) { const x = X - 58 + i * 38, z = Z + 6 + (i % 2) * 14, y = land(x, z), h = 62 + (i * 17 % 30); shell(F, 'stackConc', [[2.8, 0], [1.7, h]], x, y, z, 18); shell(F, 'craneRed', [[1.86, h - 8], [1.76, h - 3]], x, y, z, 18); }
  for (let i = 0; i < 5; i++) { const x = X - 56 + i * 27, z = Z - 6, y = land(x, z); frame(F, x - 8, x + 8, z - 6, z + 6, y, [6, 12, 18 + (i % 2) * 6], { nx: 3, d: 0.6, rails: false, base: false, lamps: false }); }
}
/**
 * Beyond the fence, to the horizon: the rod pylons out on the lava, the shield volcano the flows came from in the east, the export tank farm in the south, a
 * row of pressure spheres in the west and the pipe to them, the grid's own line of towers marching off west from the substation, and the neighbour's works to
 * the north-east with a flare of its own. `phys: 'ambient'`.
 */
export const FAR_FLARE = [196, 92, -236];
function buildFarCountry(w) {
  const g = structure(w.ctx, 'far-country', F => {
    F.lod = 2; for (const [x, z, kind] of ROD_SITES) if (kind === 'far') rodMast(F, x, land(x, z), z, ROD_H.far, 2.6, 9);
    for (let i = 0; i < 6; i++) { const x = -120 + (i % 3) * 58, z = 250 + Math.floor(i / 3) * 56; tank(F, x, land(x, z), z, 22, 15, { key: i % 2 ? 'tankGrey' : 'tankWhite', roof: i % 3 ? 'floating' : 'cone', seg: 64, stairs: false, t0: 3 }); }
    for (let i = 0; i < 3; i++) sphere(F, -230, land(-230, -70 + i * 34), -70 + i * 34, 12);
    F.tube('cladding', [-216, land(-150, 0) + 1.4, -36], [-101, land(-101, -36) + 1.4, -36], 0.5, 10); F.tube('pipeBare', [-216, land(-150, 0) + 1.3, -38], [-101, land(-101, -38) + 1.3, -38], 0.35, 9);
    let was = null; for (const [x, z] of [[-128, -46], [-206, -112], [-300, -150], [-400, -176]]) { const t = gridTower(F, x, land(x, z), z, 0.42); if (was) t.forEach((p, i) => F.rope('darkSteel', was[i], p, 7, 0.06, 4, 10)); was = t; }
    neighbour(F, 130, -250, 77); const [fx, fy, fz] = FAR_FLARE, Y = land(fx, fz); F.lattice('galv', [fx, Y, fz], [fx, fy - 6, fz], 9, 1.6, 12, { chord: 0.2, brace: 0.1, up: [0, 0, 1] }); F.tube('rusted', [fx, Y, fz], [fx, fy, fz], 0.6, 8);
  }, { seed: 89, phys: 'ambient', far: true, shadow: false });
  // East: the shield the flows came from, low and broad, in the flow's own rock.
  const shield = new THREE.Mesh(w.own(shieldGeometry()), w.M.ground); shield.position.set(900, 0, -120); shield.name = 'shield-volcano'; shield.userData.noMerge = true; shield.userData.phys = 'ambient'; g.add(shield);
  return g;
}

/** The named structures, and where steam and smoke leave them (`w.vents`). */
function buildNamed(w) { const { groups, vents } = buildWorks(w); w.vents = vents; return groups; }

export const PLANT_BUILDERS = [buildRacks, buildWalkLamps, buildNamed, buildUnits, buildBund, buildHeater, buildPylons, buildFlare, buildFarCountry];
