/**
 * bellows/decks.js — Everything built of steel and concrete that the walk stands on or inside: the decks, catwalks and ramps with their
 * rails and the lattice legs under them, the six rooms, the passages, and the structures the rooms are part of (the tower's plinth, the
 * sphere on its skirt, the piston holder, the cold box, the gondola and the two bladders).
 *
 * All of it stands on `works-plan.js`: a deck is drawn where a volume is declared, a rail where the plan found a drop, a wall where a room's
 * side is closed. Everything here is `phys: 'ground'` (the walk's own fabric), built from `parts.js` and merged per material.
 *
 * The deck plate is its own mesh (`buildDeckPlate`): tread plate, with the works' dirt, wear and white lines drawn over it by its material
 * (`skin.js` `wearDeck`).
 */

import * as THREE from 'three';
import { floorOf } from '../lib/workings.js';
import { kit } from '../lib/lite.js';
import { SEA, LEVEL, PLINTH, SPHERE, HOLDER, COLDBOX, BAGS, bagBelly, WALL_HALF, OPEN_KINDS } from './works-plan.js';
import { bucketer, flush, turned, tube, geometry } from './parts.js';
import { pieceGeometry } from './props.js';

export const LAMP = 0xffd3a0;

/** A side's segment `{ ax, az, bx, bz, side }` as a box spanning ±`half` about its plane between heights y0 and y1. */
function wallBox(B, key, seg, y0, y1, half = WALL_HALF, ext = half) {
  if (y1 - y0 < 0.01) return;
  if (seg.side === 'minX' || seg.side === 'maxX') B.span(key, seg.ax - half, seg.ax + half, y0, y1, Math.min(seg.az, seg.bz) - ext, Math.max(seg.az, seg.bz) + ext);
  else B.span(key, Math.min(seg.ax, seg.bx) - ext, Math.max(seg.ax, seg.bx) + ext, y0, y1, seg.az - half, seg.az + half);
}
/** An opening's segment on its volume's side. */
function openingSeg(v, op) {
  const plane = v.rect[op.side];
  return op.side === 'minX' || op.side === 'maxX'
    ? { side: op.side, ax: plane, az: op.lo, bx: plane, bz: op.hi } : { side: op.side, ax: op.lo, az: plane, bx: op.hi, bz: plane };
}
/** Points along a wall segment at most `step` apart, `inset` in from each end. */
function along(seg, step, inset = 0) {
  const L = Math.hypot(seg.bx - seg.ax, seg.bz - seg.az), n = Math.max(1, Math.round((L - 2 * inset) / step));
  return Array.from({ length: n + 1 }, (_, i) => { const t = (inset + (L - 2 * inset) * i / n) / (L || 1); return [seg.ax + (seg.bx - seg.ax) * t, seg.az + (seg.bz - seg.az) * t]; });
}
const inwardOf = seg => ({ minX: [1, 0], maxX: [-1, 0], minZ: [0, 1], maxZ: [0, -1] })[seg.side];

/* ======================================================================
   THE LATTICE LEG: what every deck stands on, down into the cloud
   ====================================================================== */

/** A four-legged tower of tube from `top` down past the cloud's top, `w` across: gusseted joints, crossed braces, a cap plate. */
function latticeLeg(B, x, z, top, w = 1.6) {
  const h = w / 2, bottom = SEA - 9, r = w > 2 ? 0.15 : 0.11, step = w > 2 ? 4.6 : 3.6;
  const C = [[-h, -h], [h, -h], [h, h], [-h, h]], bar = (a, b, q) => B.geo('leg', tube([a, b], q, { seg: 3 }));
  for (const [dx, dz] of C) B.geo('leg', tube([[x + dx, bottom, z + dz], [x + dx, top, z + dz]], r, { seg: 8 }));
  for (let y = top - 0.5; y > bottom + 1; y -= step) {
    // The cloud takes the lower half: what can still be made out down there is the bars.
    const near = y > top - 26 && !kit.lite;
    for (let k = 0; k < 4; k++) {
      const [ax, az] = C[k], [bx, bz] = C[(k + 1) % 4];
      bar([x + ax, y, z + az], [x + bx, y, z + bz], 0.05);
      bar([x + ax, y, z + az], [x + bx, y - step, z + bz], 0.034);
      if (!kit.lite) bar([x + bx, y, z + bz], [x + ax, y - step, z + az], 0.034);
      // The gusset the braces are welded to, in the plane of the face.
      const alongX = !(ax + bx), s = 0.34;
      if (near) for (const f of [0, Math.PI]) B.geo('leg', new THREE.PlaneGeometry(s, 0.42).translate(0, 0, 0.01).rotateY(f + (alongX ? 0 : Math.PI / 2)).translate(x + ax * 0.93, y - 0.06, z + az * 0.93));
    }
    if (near) for (const [dx, dz] of C) B.geo('leg', new THREE.CylinderGeometry(r * 1.02, r * 1.45, 0.1, 8, 1, true).translate(x + dx, y - step / 2, z + dz));
  }
  B.span('darkSteel', x - h - 0.25, x + h + 0.25, top - 0.05, top, z - h - 0.25, z + h + 0.25);
}

/* ======================================================================
   THE DECK PLATE
   ====================================================================== */

/** The walking surface of every open volume: quads on the grade, broken where the grade changes. */
export function buildDeckPlate(plan) {
  const pos = [], nor = [], uv = [], idx = [];
  for (const v of plan.openVols) {
    const r = v.rect, f = v.floor, cut = axis => {
      const [a, b] = axis === 'x' ? [r.minX, r.maxX] : [r.minZ, r.maxZ], n = Math.max(1, Math.round((b - a) / 4));
      const out = Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
      if (f.axis === axis) for (const q of [f.from, f.to]) if (q > a + 0.01 && q < b - 0.01) out.push(q);
      return out.sort((p, q) => p - q);
    };
    const xs = cut('x'), zs = cut('z'), base = pos.length / 3;
    for (const z of zs) for (const x of xs) {
      pos.push(x, floorOf(v, Math.min(r.maxX - 1e-4, x), Math.min(r.maxZ - 1e-4, z)) + 0.005, z);
      nor.push(0, 1, 0);
      uv.push(x / 3, z / 3);
    }
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) { const a = base + j * xs.length + i, c = a + xs.length; idx.push(a, c, a + 1, a + 1, c, c + 1); }
  }
  const g = geometry(pos, nor, uv, idx);
  g.computeVertexNormals();
  return g;
}

/* ======================================================================
   THE WORKS
   ====================================================================== */

/**
 * @returns {{ group: THREE.Group, lamps: object[] }} the whole built fabric of the works, merged, and the lamps it carries (rail lamps and
 *   passage lamps) as `{ x, y, z, fixture }` for the world to make pooled lamp marks of.
 */
export function buildWorks(ctx, plan) {
  const group = new THREE.Group();
  group.name = 'bellows-works';
  group.userData.phys = 'ground';
  group.userData.noWeather = true;
  const B = bucketer(), lamps = [];
  for (const v of plan.openVols) openFrame(B, plan, v);
  rails(B, plan, lamps);
  mains(B, plan);
  plinth(B, plan);
  for (const v of plan.roofedVols) {
    if (v.kind === 'room') room(B, plan, v, lamps);
    else if (v.id === 'holder-door') holderPassage(B, v, lamps);
    else towerPassage(B, v, lamps);
  }
  doorFrames(B, plan);
  sphere(B, plan);
  holder(B);
  coldBox(B);
  bags(B);
  flush(ctx, B.buckets, group, 'works');
  return { group, lamps };
}

/* ---------------------------------------------- the open floors and their legs */

function openFrame(B, plan, v) {
  const r = v.rect, f = v.floor;
  const graded = f.y1 !== undefined && f.y1 !== f.y0;
  const alongX = graded ? f.axis === 'x' : (r.maxX - r.minX) >= (r.maxZ - r.minZ);
  const len = alongX ? r.maxX - r.minX : r.maxZ - r.minZ, wid = alongX ? r.maxZ - r.minZ : r.maxX - r.minX;
  const s0 = alongX ? r.minX : r.minZ, s1 = alongX ? r.maxX : r.maxZ, t0 = alongX ? r.minZ : r.minX, t1 = alongX ? r.maxZ : r.maxX;
  const y = s => { const q = Math.min(s1 - 1e-4, Math.max(s0, s)); return alongX ? floorOf(v, q, (t0 + t1) / 2) : floorOf(v, (t0 + t1) / 2, q); };
  const P = (s, h, t) => (alongX ? [s, h, t] : [t, h, s]);
  // Where the grade changes: every long member is straight between these.
  const cuts = [s0, ...(graded ? [f.from, f.to].filter(q => q > s0 + 0.01 && q < s1 - 0.01).sort((a, b) => a - b) : []), s1];
  const runs = cuts.slice(1).map((e, i) => [cuts[i], e]);

  // The plate's own thickness.
  for (const [a, b] of runs) {
    const lo = [P(a, y(a) - 0.05, t0), P(b, y(b) - 0.05, t0), P(b, y(b) - 0.05, t1), P(a, y(a) - 0.05, t1)], hi = lo.map(p => [p[0], p[1] + 0.045, p[2]]);
    if (alongX) { lo.reverse(); hi.reverse(); }
    B.hexa('steel', lo, hi);
  }

  if (v.kind === 'deck') {
    const Y = f.y0;
    // A deep channel round the edge, main girders under it both ways, joists between them, and the plate's stiffeners.
    for (const t of [t0 + 0.09, t1 - 0.09]) B.ibeam('darkSteel', P(s0, Y - 0.36, t), P(s1, Y - 0.36, t), 0.6, 0.2);
    for (const s of [s0 + 0.09, s1 - 0.09]) B.ibeam('darkSteel', P(s, Y - 0.36, t0), P(s, Y - 0.36, t1), 0.6, 0.2);
    for (let s = s0 + 3; s < s1 - 1; s += 3) B.ibeam('darkSteel', P(s, Y - 0.33, t0 + 0.1), P(s, Y - 0.33, t1 - 0.1), 0.54, 0.22);
    for (let t = t0 + 1; t < t1 - 0.4; t += 1) B.ibeam('steel', P(s0 + 0.1, Y - 0.12, t), P(s1 - 0.1, Y - 0.12, t), 0.13, 0.08);
    for (const t of [t0 + 1.5, t1 - 1.5]) B.ibeam('darkSteel', P(s0, Y - 0.93, t), P(s1, Y - 0.93, t), 0.62, 0.32);
    // Legs: at the corners, and along the long sides at most 14 m apart, braced to one another under the girders.
    const n = Math.max(1, Math.ceil((len - 3) / 14)), at = Array.from({ length: n + 1 }, (_, i) => s0 + 1.5 + (len - 3) * i / n);
    for (const s of at) {
      for (const t of [t0 + 1.5, t1 - 1.5]) { const [x, , z] = P(s, 0, t); latticeLeg(B, x, z, Y - 1.24, 1.6); }
      const h = Math.min(6, wid * 0.4), a = t0 + 2.3, b = t1 - 2.3, m = (a + b) / 2;
      B.rod('darkSteel', P(s, Y - 1.3 - h, a), P(s, Y - 0.7, m), 0.09, 8);
      B.rod('darkSteel', P(s, Y - 1.3 - h, b), P(s, Y - 0.7, m), 0.09, 8);
    }
    for (let i = 0; i < n; i++) for (const t of [t0 + 1.5, t1 - 1.5]) {
      const a = at[i] + 0.8, b = at[i + 1] - 0.8, m = (a + b) / 2;
      B.rod('darkSteel', P(a, Y - 5.6, t), P(m, Y - 1.25, t), 0.08, 8);
      B.rod('darkSteel', P(b, Y - 5.6, t), P(m, Y - 1.25, t), 0.08, 8);
    }
    return;
  }

  // A catwalk or a ramp: two trusses of tube along its sides, floor joists on them, a leg at mid-span when it is long.
  const n = Math.ceil(len / 2), pt = i => s0 + len * i / n;
  for (const t of [t0 + 0.12, t1 - 0.12]) {
    for (const [a, b] of runs) {
      B.channel('darkSteel', P(a, y(a) - 0.2, t), P(b, y(b) - 0.2, t), 0.3, t === t0 + 0.12 ? 0.09 : -0.09);
      B.rod('darkSteel', P(a, y(a) - 1.75, t), P(b, y(b) - 1.75, t), 0.075, 10);
    }
    for (let i = 0; i < n; i++) {
      const a = pt(i), b = pt(i + 1);
      B.rod('darkSteel', P(a, y(a) - 0.34, t), P(a, y(a) - 1.75, t), 0.045, 8);
      if (i % 2) B.rod('darkSteel', P(a, y(a) - 1.72, t), P(b, y(b) - 0.36, t), 0.04, 8); else B.rod('darkSteel', P(a, y(a) - 0.36, t), P(b, y(b) - 1.72, t), 0.04, 8);
    }
  }
  for (let i = 0; i <= n; i++) {
    const s = Math.min(s1 - 0.06, Math.max(s0 + 0.06, pt(i)));
    B.ibeam('darkSteel', P(s, y(s) - 0.16, t0 + 0.12), P(s, y(s) - 0.16, t1 - 0.12), 0.2, 0.1);
    B.rod('darkSteel', P(s, y(s) - 1.75, t0 + 0.12), P(s, y(s) - 1.75, t1 - 0.12), 0.035, 6);
    if (i < n) { const e = Math.min(s1 - 0.06, pt(i + 1)); B.rod('darkSteel', P(s, y(s) - 1.75, i % 2 ? t0 + 0.12 : t1 - 0.12), P(e, y(e) - 1.75, i % 2 ? t1 - 0.12 : t0 + 0.12), 0.026, 6); }
  }
  for (const t of [t0 + wid / 3, t1 - wid / 3]) for (const [a, b] of runs) B.ibeam('steel', P(a, y(a) - 0.1, t), P(b, y(b) - 0.1, t), 0.1, 0.07);
  if (len > 18) { const s = (s0 + s1) / 2, [x, , z] = P(s, 0, (t0 + t1) / 2); latticeLeg(B, x, z, y(s) - 1.85, Math.min(2.4, wid - 0.4)); }
}

/* ---------------------------------------------- door frames */

/** Where a door frame is built: the plated rooms and the plinth's passage, each on its face to the open deck. */
const FRAMED = { 'room-1': WALL_HALF, 'room-4': WALL_HALF, 'room-6': WALL_HALF, 'tower-door': 0 };

/**
 * A steel frame round every doorway that opens from a plated room (or the plinth) onto a deck: two channel jambs and a head bolted to the
 * outer face, a drip over it, hazard paint worn off its edges, and a chequer threshold across the wall's thickness. 0.06 m proud of the face,
 * so nothing reaches into the walk.
 */
function doorFrames(B, plan) {
  for (const v of plan.roofedVols) {
    const face = FRAMED[v.id];
    if (face === undefined) continue;
    const y0 = v.floor.y0, head = y0 + (v.kind === 'room' ? 4.4 : 4.2);
    for (const op of v.openings) {
      if (op.kind === 'window' || !op.to || !OPEN_KINDS.includes(plan.byId.get(op.to)?.kind)) continue;
      const out = op.side === 'maxX' || op.side === 'maxZ' ? 1 : -1, plane = v.rect[op.side];
      const a = plane + out * face, b = a + out * 0.06, n0 = Math.min(a, b) - 0.01, n1 = Math.max(a, b), alongZ = op.side === 'minX' || op.side === 'maxX', W = 0.24;
      const put = (t0, t1, ya, yb, p0 = n0, p1 = n1, key = 'darkSteel') => (alongZ ? B.span(key, p0, p1, ya, yb, t0, t1) : B.span(key, t0, t1, ya, yb, p0, p1));
      put(op.lo - W, op.lo, y0, head + W); put(op.hi, op.hi + W, y0, head + W); put(op.lo, op.hi, head, head + W);
      put(op.lo - W - 0.1, op.hi + W + 0.1, head + W, head + W + 0.03, Math.min(a, a + out * 0.22), Math.max(a, a + out * 0.22), 'steel');
      const heads = [];
      for (const t of [op.lo - W + 0.05, op.hi + W - 0.05]) for (let y = y0 + 0.3; y < head + W; y += 0.45) heads.push(alongZ ? [b + out * 0.01, y, t] : [t, y, b + out * 0.01]);
      for (let t = op.lo + 0.2; t < op.hi; t += 0.5) heads.push(alongZ ? [b + out * 0.01, head + W - 0.06, t] : [t, head + W - 0.06, b + out * 0.01]);
      B.bolts(heads, alongZ ? [out, 0, 0] : [0, 0, out]);
      const t0 = plane - (face || 0.3), t1 = plane + (face || 0.3);
      put(op.lo, op.hi, y0 - 0.02, y0 + 0.012, Math.min(t0, t1), Math.max(t0, t1), 'steel');
    }
  }
}

/* ---------------------------------------------- the gas mains */

/**
 * The mains that carry gas between the structures, slung on brackets outside one side of each catwalk and ramp, below the walk: a lagged main
 * and a small bare line beside it. `[volume, side]`: the side of the volume they run outside.
 */
const MAINS = [['ramp-west', 'minZ'], ['ramp-tower', 'maxX'], ['cw-north', 'maxX'], ['ramp-holder', 'minZ'], ['ramp-east', 'minZ'], ['ramp-cold', 'maxX'], ['cw-south', 'maxX']];

function mains(B, plan) {
  MAINS.forEach(([id, side], k) => {
    const v = plan.byId.get(id), r = v.rect, alongX = side.endsWith('Z'), out = side.startsWith('min') ? -1 : 1, f = v.floor;
    const s0 = alongX ? r.minX : r.minZ, s1 = alongX ? r.maxX : r.maxZ;
    const y = s => { const q = Math.min(s1 - 1e-4, Math.max(s0, s)); return alongX ? floorOf(v, q, (r.minZ + r.maxZ) / 2) : floorOf(v, (r.minX + r.maxX) / 2, q); };
    const P = (s, h, o) => (alongX ? [s, y(s) + h, r[side] + out * o] : [r[side] + out * o, y(s) + h, s]);
    const at = [s0, ...(f.axis ? [f.from, f.to].filter(q => q > s0 + 0.3 && q < s1 - 0.3).sort((a, b) => a - b) : []), s1];
    const main = k % 3 === 1 ? 'pipePaint' : 'lag';
    B.pipe(main, at.map(s => P(s, -0.75, 0.72)), 0.27, { bend: 4 });
    B.pipe('copper', at.map(s => P(s, -0.42, 0.4)), 0.035, { bend: 8 });
    B.pipe('steel', at.map(s => P(s, -0.42, 1.06)), 0.055, { bend: 8 });
    const d = alongX ? [1, 0, 0] : [0, 0, 1];
    for (let s = s0 + 5.5; s < s1 - 3; s += 11) B.flange('darkSteel', P(s, -0.75, 0.72), d, 0.27, { bolts: 14 });
    for (let s = s0 + 1; s < s1; s += 3) {
      // The bracket: a cantilevered beam off the stringer, a knee under it, a saddle and a strap for each line.
      B.ibeam('darkSteel', P(s, -1.12, 0), P(s, -1.12, 1.2), 0.12, 0.08);
      B.rod('darkSteel', P(s, -1.7, 0), P(s, -1.16, 1.1), 0.03, 6);
      B.box('darkSteel', alongX ? 0.1 : 0.4, 0.1, alongX ? 0.4 : 0.1, ...P(s, -1.03, 0.72));
      B.ring('darkSteel', 0.283, 0.012, ...P(s, -0.75, 0.72), { axis: alongX ? 'x' : 'z', seg: 20, tubeSeg: 4 });
      for (const o of [0.4, 1.06]) B.rod('darkSteel', P(s, -1.08, o), P(s, -0.4, o), 0.012, 5);
    }
  });
}

/* ---------------------------------------------- rails, and the lamps on them */

function rails(B, plan, lamps) {
  for (const s of plan.railSegments()) {
    if (s.kind !== 'rail') continue;
    const len = Math.hypot(s.bx - s.ax, s.bz - s.az), at = t => [s.ax + (s.bx - s.ax) * t, s.ya + (s.yb - s.ya) * t, s.az + (s.bz - s.az) * t];
    B.handrail(at(0), at(1));
    if (len < 5) continue;
    // A lamp standard on the rail every 12 m or so: a tube on a bolted foot, its neck bent in over the walk, a flood in a wire guard at its end.
    const k = Math.max(1, Math.round(len / 12));
    for (let i = 0; i < k; i++) {
      const [x, y, z] = at((i + 0.5) / k), ix = x + s.dirX * 0.62, iz = z + s.dirZ * 0.62;
      B.box('darkSteel', 0.22, 0.02, 0.22, x, y + 0.02, z);
      B.bolts([[-0.08, -0.08], [0.08, -0.08], [0.08, 0.08], [-0.08, 0.08]].map(([a, b]) => [x + a, y + 0.04, z + b]), [0, 1, 0], 0.014, 0.03);
      B.pipe('darkSteel', [[x, y, z], [x, y + 3.3, z], [ix, y + 3.3, iz]], 0.038, { bend: 6, seg: 10 });
      B.box('darkSteel', 0.16, 0.26, 0.1, x - s.dirX * 0.07, y + 1.45, z - s.dirZ * 0.07, 0, Math.atan2(s.dirX, s.dirZ), 0);
      lampHead(B, ix, y + 3.29, iz);
      lamps.push({ x: ix, y: y + 2.98, z: iz, fixture: 'rail' });
    }
  }
}

/** An enamelled shade hung under (x, y, z): cap, cone and rolled rim. Its lamp stands 0.3 m under it. */
export function lampHead(B, x, y, z, key = 'enamel') {
  B.turn('darkSteel', [[0.001, -0.01], [0.055, -0.01], [0.055, -0.12], [0.001, -0.12]].reverse(), x, y, z, { seg: 12 });
  // Outside and inside.
  B.turn(key, [[0.215, -0.3], [0.2, -0.27], [0.09, -0.15], [0.055, -0.1]], x, y, z, { seg: 20 });
  B.turn('glassShade', [[0.05, -0.12], [0.085, -0.155], [0.195, -0.273], [0.213, -0.302]], x, y, z, { seg: 20 });
}

/* ---------------------------------------------- the Compressor's plinth, with the base hall and its passage in it */

function plinth(B, plan) {
  const hall = plan.byId.get('room-2').rect, door = plan.byId.get('tower-door').rect;
  const xs = [PLINTH.minX, hall.minX, hall.maxX, PLINTH.maxX], zs = [PLINTH.minZ, hall.minZ, door.minZ, door.maxZ, hall.maxZ, PLINTH.maxZ];
  const BOT = -6.5, TOP = PLINTH.top, HALL_ROOF = LEVEL.tower + 5.2, DOOR_ROOF = LEVEL.tower + 4.2;
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
    const inHall = cx > hall.minX && cx < hall.maxX && cz > hall.minZ && cz < hall.maxZ, inDoor = cx > door.minX && cx < door.maxX && cz > door.minZ && cz < door.maxZ;
    // Cast in one pour: the pieces meet without a chamfer between them.
    const cast = (ya, yb) => B.geo('concrete', new THREE.BoxGeometry(xs[i + 1] - xs[i], yb - ya, zs[j + 1] - zs[j]).translate(cx, (ya + yb) / 2, cz));
    if (inHall || inDoor) { cast(BOT, LEVEL.tower); cast(inHall ? HALL_ROOF : DOOR_ROOF, TOP); } else cast(BOT, TOP);
  }
  // The plinth's top: a steel cap with a kerb and a rail on the faces over the drop, and four great legs under it.
  B.span('darkSteel', PLINTH.minX - 0.15, PLINTH.maxX + 0.15, TOP, TOP + 0.12, PLINTH.minZ - 0.15, PLINTH.maxZ + 0.15);
  B.handrail([PLINTH.minX, TOP + 0.12, PLINTH.maxZ], [PLINTH.minX, TOP + 0.12, PLINTH.minZ]);
  B.handrail([PLINTH.minX, TOP + 0.12, PLINTH.minZ], [PLINTH.maxX, TOP + 0.12, PLINTH.minZ]);
  B.handrail([PLINTH.maxX, TOP + 0.12, PLINTH.minZ], [PLINTH.maxX, TOP + 0.12, PLINTH.maxZ]);
  for (const [a, b] of [[-14, -4.6], [4.6, 14]]) B.handrail([a, TOP + 0.12, PLINTH.maxZ], [b, TOP + 0.12, PLINTH.maxZ]);
  for (const [x, z] of [[-10, -24], [10, -24], [-10, 4], [10, 4]]) latticeLeg(B, x, z, BOT, 3.2);
  // Pilasters down the plinth's open faces (west, north), so the concrete reads as a cast block.
  for (let z = PLINTH.minZ + 2; z < PLINTH.maxZ - 1; z += 4) B.span('concrete', PLINTH.minX - 0.45, PLINTH.minX, BOT, TOP, z - 0.4, z + 0.4);
  for (let x = PLINTH.minX + 2; x < PLINTH.maxX - 1; x += 4) B.span('concrete', x - 0.4, x + 0.4, BOT, TOP, PLINTH.minZ - 0.45, PLINTH.minZ);
  // Its face to the apron: a splash kerb, a cable tray across it, conduits down to a row of switchboxes.
  const F = PLINTH.maxZ;
  B.span('concrete', PLINTH.minX, PLINTH.maxX, 0, 0.18, F, F + 0.14);
  B.channel('rail', [PLINTH.minX + 0.3, 1.62, F + 0.02], [PLINTH.maxX - 0.3, 1.62, F + 0.02], 0.16, 0.16);
  for (const x of [-9.4, -8.9, 8.6, 9.2]) { B.rod('rail', [x, 1.54, F + 0.08], [x, 1.0, F + 0.08], 0.016, 6); put(B, 'switchbox', x, 0.62, F + 0.11, 0); }
  // Inside the hall: two crane girders under the roof, running across the hall clear of the plate's line, a trolley and its hook on one.
  for (const z of [hall.minZ + 2.2, hall.maxZ - 2.2]) { B.ibeam('darkSteel', [hall.minX, HALL_ROOF - 0.3, z], [hall.maxX, HALL_ROOF - 0.3, z], 0.55, 0.3); }
  B.span('crane', hall.minX + 0.4, hall.minX + 1.0, HALL_ROOF - 0.9, HALL_ROOF - 0.57, hall.minZ + 2, hall.maxZ - 2);
  // Pilasters inside the hall's side walls, conduit along them, a duct under the roof.
  for (let x = hall.minX + 1.75; x < hall.maxX; x += 3.5) for (const z of [hall.minZ + 0.2, hall.maxZ - 0.2]) B.span('concrete', x - 0.3, x + 0.3, LEVEL.tower, HALL_ROOF, z - 0.2, z + 0.2);
  for (const h of [2.75, 2.9]) B.rod('rail', [hall.minX + 0.1, LEVEL.tower + h, hall.maxZ - 0.43], [hall.maxX - 0.1, LEVEL.tower + h, hall.maxZ - 0.43], 0.018, 6);
}

/** A scanned piece (props.js) stood in the works' own fabric: turned `ry`, its foot at y. */
export function put(B, name, x, y, z, ry = 0, scale = 1) {
  const g = pieceGeometry(name);
  if (scale !== 1) g.scale(scale, scale, scale);
  if (ry) g.rotateY(ry);
  return B.geo('props', g.translate(x, y, z));
}

/* ---------------------------------------------- the rooms */

/** The passage cast into the plinth: a cable tray and a pipe along it, its lamp in a guard on the ceiling. */
function towerPassage(B, v, lamps) {
  const r = v.rect, y0 = v.floor.y0, cz = (r.minZ + r.maxZ) / 2, cx = (r.minX + r.maxX) / 2;
  B.span('hallFloor', r.minX, r.maxX, y0 - 0.02, y0 + 0.005, r.minZ, r.maxZ);
  B.channel('rail', [r.minX, y0 + 3.75, r.minZ + 0.02], [r.maxX, y0 + 3.75, r.minZ + 0.02], 0.14, 0.3);
  for (const o of [0.08, 0.14, 0.2]) B.rod('rubber', [r.minX, y0 + 3.74, r.minZ + o], [r.maxX, y0 + 3.74, r.minZ + o], 0.022, 6);
  B.pipe('pipePaint', [[r.minX, y0 + 3.5, r.maxZ - 0.22], [r.maxX, y0 + 3.5, r.maxZ - 0.22]], 0.1);
  for (const x of [r.minX + 1.2, r.maxX - 1.2]) B.box('darkSteel', 0.05, 0.3, 0.3, x, y0 + 3.52, r.maxZ - 0.14);
  B.rod('rail', [cx, y0 + 4.2, cz], [cx, y0 + 3.92, cz], 0.014, 6);
  lampHead(B, cx, y0 + 3.93, cz);
  lamps.push({ x: cx, y: y0 + 3.62, z: cz, fixture: 'ceiling' });
}

/** Rolled uprights down the inside of a room's plated walls, a rail along them at the waist and at the head, and conduit clipped to it. */
function wallFrames(B, segs, y0, y1, { step = 1.75, key = 'darkSteel', depth = 0.16, face = WALL_HALF } = {}) {
  for (const s of segs) {
    const [nx, nz] = inwardOf(s), o = face + depth / 2;
    for (const [x, z] of along(s, step, 0.6)) B.ibeam(key, [x + nx * o, y0, z + nz * o], [x + nx * o, y1, z + nz * o], depth, 0.09, new THREE.Vector3(nx, 0, nz).cross(new THREE.Vector3(0, 1, 0)));
    const e = 0.3;
    const p = (q, h, d) => { const L = Math.hypot(s.bx - s.ax, s.bz - s.az), t = q ? 1 - e / L : e / L; return [s.ax + (s.bx - s.ax) * t + nx * d, h, s.az + (s.bz - s.az) * t + nz * d]; };
    for (const h of [y0 + 1.25, y0 + 3.2]) B.angle(key, p(0, h, face + 0.01), p(1, h, face + 0.01), 0.08);
    B.rod('rail', p(0, y0 + 3.45, face + 0.05), p(1, y0 + 3.45, face + 0.05), 0.016, 6);
  }
}

function room(B, plan, v, lamps) {
  const rm = v.room, r = rm.rect, y0 = rm.floor, roofY = y0 + rm.top, top = roofY + 0.45;
  const walls = plan.wallSegments(v);
  switch (rm.shell) {
    case 'skirt': {
      B.span('floor', r.minX + 0.25, r.maxX - 0.25, y0 - 0.4, y0, r.minZ + 0.25, r.maxZ - 0.25);
      for (const s of walls) wallBox(B, 'cladding', s, y0 - 0.6, top);
      for (const op of v.openings) wallBox(B, 'cladding', openingSeg(v, op), y0 + 4.4, top, WALL_HALF, 0);
      B.span('roofPlate', r.minX + 0.25, r.maxX - 0.25, roofY, top, r.minZ + 0.25, r.maxZ - 0.25);
      wallFrames(B, walls, y0, roofY);
      // Radial beams under the catch deck, and the sphere's drain nozzle through it.
      const { x: cx, z: cz } = SPHERE;
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; B.ibeam('darkSteel', [cx + Math.cos(a) * 0.8, roofY - 0.2, cz + Math.sin(a) * 0.8], [cx + Math.cos(a) * 6.6, roofY - 0.2, cz + Math.sin(a) * 6.6], 0.38, 0.2); }
      B.ring('darkSteel', 4.2, 0.09, cx, roofY - 0.14, cz, { seg: 40 });
      B.flange('steel', [cx, roofY - 0.2, cz], [0, 1, 0], 0.62, { bolts: 20, t: 0.07 });
      B.turn('steel', [[0.001, -0.5], [0.3, -0.5], [0.42, -0.2], [0.42, 0]], cx, roofY - 0.1, cz, { seg: 24 });
      B.flange('brass', [cx, roofY - 0.62, cz], [0, 1, 0], 0.2, { bolts: 8 });
      return;
    }
    case 'hall':
      // The hall is cast into the plinth (`plinth`). A machine hall's floor is chequer plate laid on the slab (flush to the eye), with a
      // grated drain along its back.
      B.span('hallFloor', r.minX, r.maxX, y0 - 0.02, y0 + 0.005, r.minZ, r.maxZ);
      for (let x = r.minX + 0.6; x < r.maxX - 0.6; x += 0.09) B.span('darkSteel', x, x + 0.03, y0, y0 + 0.015, r.minZ + 0.5, r.minZ + 0.8);
      return;
    case 'meter': {
      // Low plated partitions of the meter house inside the drum; the piston overhead is the roof (`holder`).
      for (const s of walls) {
        wallBox(B, 'steel', s, y0, y0 + 2.6, 0.1, 0.1);
        const [nx, nz] = inwardOf(s), heads = [];
        for (const [x, z] of along(s, 1.6)) {
          for (const d of [-1, 1]) B.ibeam('darkSteel', [x + nx * d * 0.15, y0, z + nz * d * 0.15], [x + nx * d * 0.15, y0 + 2.62, z + nz * d * 0.15], 0.1, 0.08, new THREE.Vector3(-nz, 0, nx));
          for (let y = 0.35; y < 2.5; y += 0.4) heads.push([x + nx * 0.21, y0 + y, z + nz * 0.21]);
        }
        B.bolts(heads, [nx, 0, nz], 0.014, 0.02);
        wallBox(B, 'darkSteel', s, y0 + 2.6, y0 + 2.7, 0.18, 0.18);
      }
      return;
    }
    case 'gondola': return gondola(B, plan, v);
    case 'cradle': return cradle(B, plan, v);
    case 'casing': {
      B.span('floor', r.minX - 0.3, r.maxX + 0.3, y0 - 0.4, y0, r.minZ - 0.3, r.maxZ + 0.3);
      for (const s of walls) wallBox(B, 'casing', s, y0 - 0.6, COLDBOX.top);
      for (const op of v.openings) wallBox(B, 'casing', openingSeg(v, op), y0 + 4.4, COLDBOX.top, WALL_HALF, 0);
      B.span('roofPlate', r.minX, r.maxX, roofY, top, r.minZ, r.maxZ);
      wallFrames(B, walls, y0, roofY - 0.4, { step: 2.4 });
      // The box's floor beams overhead, running across the plate's line at the walls only.
      for (let x = r.minX + 1.75; x < r.maxX; x += 3.5) B.ibeam('darkSteel', [x, roofY - 0.2, r.minZ], [x, roofY - 0.2, r.maxZ], 0.4, 0.22);
      for (const z of [r.minZ + 3.5, r.maxZ - 3.5]) B.ibeam('darkSteel', [r.minX, roofY - 0.12, z], [r.maxX, roofY - 0.12, z], 0.22, 0.14);
      // Frost on the casing's inside at the floor, where the cold leaks through the perlite: a bank of it, thinning upward.
      for (const s of walls) for (const [h, d] of [[0.16, 0.1], [0.34, 0.06], [0.55, 0.025]]) wallBox(B, 'rime', s, y0, y0 + h, WALL_HALF + d, 0);
      return;
    }
    default:
  }
}

/* ---------------------------------------------- the sphere */

function sphere(B, plan) {
  const S = SPHERE.skirt, R = SPHERE.r, { x: cx, z: cz } = SPHERE;
  const deck = LEVEL.sphere + 5.2 + 0.45, cy = deck + R;         // it rests on the catch deck at its lowest point
  // Its plates, as a Horton sphere's are: courses round it, u and v in metres.
  const g = new THREE.SphereGeometry(R, 96, 56), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 70, uv.getY(i) * 35);
  B.geo('plates', g.translate(cx, cy, cz));
  // The welds between the courses, and up the petals.
  for (const lat of [-52, -26, 0, 26, 52]) { const a = THREE.MathUtils.degToRad(lat); B.ring('plates', R * Math.cos(a), 0.022, cx, cy + R * Math.sin(a), cz, { seg: 96, tubeSeg: 5 }); }
  // Columns round the equator, each running into the shell at its tangent, crossed ties between them, on the skirt's deck.
  const N = 10, rc = R - 0.35, foot = [], sideTop = deck + 0.12;
  const inside = (x, z) => Math.abs(x - cx) < (S.maxX - S.minX) / 2 - 0.4 && Math.abs(z - cz) < (S.maxZ - S.minZ) / 2 - 0.4;
  for (let k = 0; k < N; k++) {
    const a = (k + 0.5) / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), x = cx + c * rc, z = cz + s * rc;
    // Those past the skirt's edge stand on a corbel off its corner; all lean on the ring beam.
    foot.push([x, z, inside(x, z)]);
    B.pipe('plates', [[x, sideTop - 0.04, z], [x, cy + 1.6, z]], 0.42, { seg: 20 });
    B.turn('plates', [[0.42, 0], [0.36, 0.2], [0.2, 0.36], [0.001, 0.42]], x, cy + 1.6, z, { seg: 20 });
    B.turn('darkSteel', [[0.001, 0], [0.62, 0], [0.62, 0.06], [0.001, 0.06]], x, sideTop, z, { seg: 20 });
    // Fireproofing cast round its foot.
    B.turn('concrete', [[0.6, 0.06], [0.6, 2.4], [0.44, 2.5]], x, sideTop, z, { seg: 20 });
  }
  for (let k = 0; k < N; k++) {
    const [x0, z0] = foot[k], [x1, z1] = foot[(k + 1) % N];
    B.rod('rail', [x0, sideTop + 1, z0], [x1, cy - 1.4, z1], 0.035, 8);
    B.rod('rail', [x1, sideTop + 1, z1], [x0, cy - 1.4, z0], 0.035, 8);
  }
  // The ring beam the columns stand on, carried out past the skirt's flat sides on brackets.
  B.turn('darkSteel', [[rc - 0.75, -0.43], [rc + 0.75, -0.43], [rc + 0.75, 0.08], [rc - 0.75, 0.08], [rc - 0.75, -0.43]], cx, deck, cz, { seg: 64 });
  B.span('cladding', S.minX, S.maxX, deck - 0.47, deck - 0.02, S.minZ, S.maxZ);   // a shade under the room's own roof plate, whose underside it is
  for (let k = 0; k < N; k++) {
    const [x, z, on] = foot[k];
    if (on) continue;
    const ix = THREE.MathUtils.clamp(x, S.minX + 0.05, S.maxX - 0.05), iz = THREE.MathUtils.clamp(z, S.minZ + 0.05, S.maxZ - 0.05);
    B.ibeam('darkSteel', [x, deck - 0.52, z], [ix, deck - 2.1, iz], 0.3, 0.24);
  }
  // Pilasters up the skirt's outside faces, a hazard band's worth of kick plate at its foot.
  for (const [x, z] of [[S.minX, S.minZ], [S.maxX, S.minZ], [S.maxX, S.maxZ], [S.minX, S.maxZ]]) B.span('darkSteel', x - 0.16, x + 0.16, LEVEL.sphere - 0.6, deck - 0.45, z - 0.16, z + 0.16);
  // The equator walk, railed.
  const w = R + 1.15, inR = R + 0.05;
  B.turn('grating', [[inR, -0.06], [w, -0.06], [w, 0], [inR, 0], [inR, -0.06]], cx, cy, cz, { seg: 80 });
  B.ring('rail', w, 0.024, cx, cy + 1.1, cz, { seg: 80, tubeSeg: 6 }); B.ring('rail', w, 0.019, cx, cy + 0.58, cz, { seg: 80, tubeSeg: 6 });
  for (let k = 0; k < 44; k++) {
    const a = k / 44 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    B.rod('rail', [cx + c * w, cy, cz + s * w], [cx + c * w, cy + 1.1, cz + s * w], 0.022, 6);
    if (k % 2 === 0) B.beam('darkSteel', [cx + c * (w - 0.05), cy - 0.1, cz + s * (w - 0.05)], [cx + c * (R + 0.02), cy - 0.9, cz + s * (R + 0.02)], 0.05, 0.09);
  }
  // The stair that winds from the equator walk to the top.
  const steps = 58, a0 = 0.5, sweep = 2.7, tread = i => {
    const t = i / steps, lat = t * 1.32, h = Math.sin(lat) * R + 0.12, rr = Math.cos(lat) * R + 0.62 - t * 0.3, a = a0 + sweep * t;
    return { a, x: cx + Math.cos(a) * rr, y: cy + h, z: cz + Math.sin(a) * rr, rr };
  };
  let last = null;
  for (let i = 0; i <= steps; i++) {
    const t = tread(i), side = o => [cx + Math.cos(t.a) * (t.rr + o), t.y, cz + Math.sin(t.a) * (t.rr + o)];
    B.box('grating', 0.8, 0.035, 0.27, t.x, t.y, t.z, 0, -t.a, 0);
    const now = { inn: side(-0.42), out: side(0.42) };
    if (last) for (const k of ['inn', 'out']) { B.beam('darkSteel', last[k], now[k], 0.012, 0.2); if (k === 'out') for (const h of [0.55, 1.05]) B.rod('rail', [last[k][0], last[k][1] + h, last[k][2]], [now[k][0], now[k][1] + h, now[k][2]], 0.02, 6); }
    if (i % 3 === 0) { B.rod('rail', now.out, [now.out[0], now.out[1] + 1.05, now.out[2]], 0.02, 6); B.rod('darkSteel', now.inn, [cx + (now.inn[0] - cx) * 0.93, now.inn[1] - 0.45, cz + (now.inn[2] - cz) * 0.93], 0.03, 6); }
    last = now;
  }
  // The top: a railed platform, the manway, two relief valves with their vents and a tail pipe.
  const ty = cy + R + 0.35;
  B.turn('grating', [[0.001, -0.06], [2.7, -0.06], [2.7, 0], [0.001, 0]], cx, ty, cz, { seg: 40 });
  B.ring('rail', 2.7, 0.024, cx, ty + 1.1, cz, { seg: 40, tubeSeg: 6 }); B.ring('rail', 2.7, 0.019, cx, ty + 0.58, cz, { seg: 40, tubeSeg: 6 });
  for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2, x = cx + Math.cos(a) * 2.7, z = cz + Math.sin(a) * 2.7; B.rod('rail', [x, ty, z], [x, ty + 1.1, z], 0.022, 6); B.rod('darkSteel', [x, ty - 0.03, z], [x, cy + Math.sqrt(R * R - 2.7 * 2.7), z], 0.04, 6); }
  B.turn('plates', [[0.45, 0], [0.45, 0.4]], cx, ty, cz, { seg: 24 });
  B.flange('steel', [cx, ty + 0.44, cz], [0, 1, 0], 0.45, { bolts: 20, out: 1.35 });
  for (const [dx, dz] of [[-1.5, 0.3], [1.4, -0.8]]) {
    B.pipe('pipePaint', [[cx + dx, ty, cz + dz], [cx + dx, ty + 0.5, cz + dz]], 0.09);
    B.flange('steel', [cx + dx, ty + 0.5, cz + dz], [0, 1, 0], 0.09, { bolts: 8, out: 2 });
    B.turn('paintRed', [[0.12, 0], [0.16, 0.12], [0.16, 0.34], [0.09, 0.42], [0.09, 0.85], [0.04, 0.92], [0.001, 0.92]], cx + dx, ty + 0.55, cz + dz, { seg: 16 });
    B.pipe('pipePaint', [[cx + dx, ty + 0.78, cz + dz], [cx + dx * 1.4, ty + 0.78, cz + dz], [cx + dx * 1.4, ty + 3.4, cz + dz]], 0.1);
  }
  // The skirt's own legs, into the cloud.
  for (const [x, z] of [[S.minX + 2, S.minZ + 2], [S.maxX - 2, S.minZ + 2], [S.minX + 2, S.maxZ - 2], [S.maxX - 2, S.maxZ - 2]]) latticeLeg(B, x, z, LEVEL.sphere - 0.61, 2.2);
  void plan;
}

/* ---------------------------------------------- the piston holder */

function holder(B) {
  const { x: hx, z: hz, r: R, top } = HOLDER, y0 = LEVEL.holder, doorTop = y0 + 4.2 + 0.45, EAST = Math.PI / 2, gap = Math.asin(3.2 / R), TAU = Math.PI * 2;
  const shell = (r, a, b, from, arc, seg, inward) => {
    const g = turned(inward ? [[r, b], [r, a]] : [[r, a], [r, b]], seg, { tile: 4, arc, from });
    return g.translate(hx, 0, hz);
  };
  // The shell, outside face and inside face, with the door left out at the foot. u runs on in metres from the door round, so the plates meet.
  const round = Math.round(TAU * R / 4) * 4;
  for (const [r, inward] of [[R + 0.1, false], [R - 0.1, true]]) {
    for (const [a, b, from, arc, seg] of [[y0 - 0.45, top, EAST + gap, TAU - 2 * gap, 96], [doorTop, top, EAST - gap, 2 * gap, 8]]) {
      const g = shell(r, a, b, from, arc, seg, inward), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) { const v = g.attributes.position.getY(i); uv.setXY(i, (from + arc * (uv.getX(i) / (arc * r))) / TAU * round, v); }
      B.geo('drum', g);
    }
  }
  B.span('darkSteel', hx + R - 0.3, hx + R + 0.35, doorTop - 0.2, doorTop, hz - 3.25, hz + 3.25);
  // The floor of the drum, and the domed crown: plate on radial ribs, a vent at its middle, a railed walk round its edge.
  B.cyl('floor', R, R, 0.4, 64, hx, y0 - 0.2, hz);
  const domeR = R * 1.9, th = Math.asin((R + 0.15) / domeR), lift = domeR * Math.cos(th), prof = Array.from({ length: 9 }, (_, i) => { const a = th * (1 - i / 8); return [Math.max(0.001, Math.sin(a) * domeR), top + Math.cos(a) * domeR - lift]; });
  B.geo('roofUv', turned(prof, 72, { tile: 4 }).translate(hx, 0, hz));
  for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < 7; i++) B.beam('darkSteel', [hx + c * prof[i][0], prof[i][1] + 0.03, hz + s * prof[i][0]], [hx + c * prof[i + 1][0], prof[i + 1][1] + 0.03, hz + s * prof[i + 1][0]], 0.07, 0.09); }
  const crown = prof[8][1];
  B.turn('steel', [[1.2, -0.3], [1.2, 1.2], [1.55, 1.2], [1.55, 1.3], [0.9, 1.75], [0.001, 1.9]], hx, crown, hz, { seg: 28 });
  B.ring('rail', R + 0.05, 0.024, hx, top + 1.15, hz, { seg: 80, tubeSeg: 6 }); B.ring('rail', R + 0.05, 0.019, hx, top + 0.62, hz, { seg: 80, tubeSeg: 6 });
  for (let k = 0; k < 44; k++) { const a = k / 44 * TAU, x = hx + Math.cos(a) * (R + 0.05), z = hz + Math.sin(a) * (R + 0.05); B.rod('rail', [x, top, z], [x, top + 1.15, z], 0.022, 6); }
  // Rolled stanchions round the outside, tied by ring girders with a walk on two of them; the door's two jambs left clear.
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * TAU + Math.PI / 24, c = Math.cos(a), s = Math.sin(a), blocked = Math.abs(Math.atan2(s, c)) < gap + 0.1;
    const x = hx + c * (R + 0.3), z = hz + s * (R + 0.3);
    B.ibeam('darkSteel', [x, blocked ? doorTop : y0 - 0.5, z], [x, top, z], 0.4, 0.3, new THREE.Vector3(-s, 0, c));
  }
  let level = 0;
  for (let y = y0 + 8; y < top - 1; y += 7, level++) {
    B.turn('darkSteel', [[R + 0.1, -0.16], [R + 0.62, -0.16], [R + 0.62, 0.16], [R + 0.1, 0.16]], hx, y, hz, { seg: 72 });
    if (level % 2) continue;
    B.turn('grating', [[R + 0.5, 0.16], [R + 1.5, 0.16], [R + 1.5, 0.22], [R + 0.5, 0.22]], hx, y, hz, { seg: 72 });
    for (const [h, r] of [[1.32, 0.024], [0.8, 0.019]]) B.ring('rail', R + 1.47, r, hx, y + h, hz, { seg: 72, tubeSeg: 6 });
    for (let k = 0; k < 48; k++) { const a = k / 48 * TAU, c = Math.cos(a), s = Math.sin(a), x = hx + c * (R + 1.47), z = hz + s * (R + 1.47); B.rod('rail', [x, y + 0.2, z], [x, y + 1.32, z], 0.022, 6); if (k % 2) B.beam('darkSteel', [x, y + 0.12, z], [hx + c * (R + 0.5), y - 0.75, hz + s * (R + 0.5)], 0.05, 0.08); }
  }
  // A caged ladder up the outside, north of the door.
  B.ladder([hx, y0 - 0.4, hz + R + 0.75], top - y0 + 1.4, 'x', 1);
  // The piston, parked on its stops: a ribbed disc with its seal, 5.2 m over the floor.
  const pY = y0 + 5.2;
  B.cyl('roofPlate', R - 0.25, R - 0.25, 0.5, 72, hx, pY + 0.3, hz);
  B.ring('rubber', R - 0.2, 0.14, hx, pY + 0.15, hz, { seg: 80 });
  for (let k = 0; k < 16; k++) {
    const a = k / 16 * TAU, c = Math.cos(a), s = Math.sin(a);
    B.ibeam('steel', [hx + c * 1.2, pY - 0.12, hz + s * 1.2], [hx + c * (R - 0.6), pY - 0.12, hz + s * (R - 0.6)], 0.34, 0.16);
    B.box('darkSteel', 0.5, 0.6, 0.24, hx + c * (R - 0.35), pY - 0.3, hz + s * (R - 0.35), 0, -a, 0);
    B.cyl('rubber', 0.14, 0.14, 0.12, 14, hx + c * (R - 0.35), pY + 0.02, hz + s * (R - 0.35));
  }
  for (const r of [4, 7.5]) B.turn('steel', [[r - 0.08, -0.32], [r + 0.08, -0.32], [r + 0.08, 0], [r - 0.08, 0], [r - 0.08, -0.32]], hx, pY + 0.04, hz, { seg: 56 });
  B.flange('steel', [hx, pY - 0.18, hz], [0, 1, 0], 0.9, { bolts: 24, t: 0.12, out: 1.4 });
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.3; latticeLeg(B, hx + Math.cos(a) * 7.5, hz + Math.sin(a) * 7.5, y0 - 0.41, 2.0); }
}

/** The passage through the drum's shell: plated walls on frames, a roof, and its lamp. */
function holderPassage(B, v, lamps) {
  const r = v.rect, y0 = v.floor.y0, top = y0 + 4.2, cx = (r.minX + r.maxX) / 2, cz = (r.minZ + r.maxZ) / 2;
  B.span('floor', r.minX, r.maxX, y0 - 0.4, y0, r.minZ, r.maxZ);
  for (const z of [r.minZ, r.maxZ]) B.span('steel', r.minX, r.maxX + 0.2, y0 - 0.4, top + 0.45, z - WALL_HALF, z + WALL_HALF);
  B.span('roofPlate', r.minX, r.maxX + 0.3, top, top + 0.45, r.minZ - WALL_HALF, r.maxZ + WALL_HALF);
  for (const x of [r.minX + 0.4, cx, r.maxX - 0.2]) {
    for (const [z, d] of [[r.minZ + WALL_HALF, 1], [r.maxZ - WALL_HALF, -1]]) B.ibeam('darkSteel', [x, y0, z + d * 0.06], [x, top, z + d * 0.06], 0.12, 0.1, new THREE.Vector3(1, 0, 0));
    B.ibeam('darkSteel', [x, top - 0.09, r.minZ + WALL_HALF], [x, top - 0.09, r.maxZ - WALL_HALF], 0.18, 0.1);
  }
  B.pipe('pipePaint', [[r.minX, y0 + 3.3, r.minZ + 0.55], [r.maxX + 0.2, y0 + 3.3, r.minZ + 0.55]], 0.07);
  B.rod('rail', [cx + 1.2, top, cz], [cx + 1.2, y0 + 3.92, cz], 0.014, 6);
  lampHead(B, cx + 1.2, y0 + 3.93, cz);
  lamps.push({ x: cx + 1.2, y: y0 + 3.62, z: cz, fixture: 'ceiling' });
}

/* ---------------------------------------------- the cold box above its foot */

function coldBox(B) {
  const C = COLDBOX, base = LEVEL.cold - 0.6;
  // Rolled stiffeners and girts outside the casing.
  for (const [fixed, out, a, b, alongX] of [[C.minZ, -1, C.minX, C.maxX, true], [C.maxZ, 1, C.minX, C.maxX, true], [C.minX, -1, C.minZ, C.maxZ, false], [C.maxX, 1, C.minZ, C.maxZ, false]]) {
    const P = (t, y, o) => (alongX ? [t, y, fixed + out * o] : [fixed + out * o, y, t]), n = Math.round((b - a) / 3.6), side = alongX ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
    for (let i = 0; i <= n; i++) {
      const t = a + (b - a) * i / n, door = fixed === C.maxZ && t > 53.5 && t < 60.5;
      B.ibeam('darkSteel', P(t, door ? LEVEL.cold + 4.7 : base, 0.13), P(t, C.top, 0.13), 0.26, 0.24, side);
    }
    for (let y = LEVEL.cold + 7; y < C.top; y += 4.5) {
      B.channel('darkSteel', P(a - 0.26, y, 0.04), P(b + 0.26, y, 0.04), 0.24, 0.1 * (alongX ? out : -out));
      for (let i = 0; i < n; i++) if ((i + Math.round(y)) % 3 === 0) B.rod('rail', P(a + (b - a) * i / n, y, 0.2), P(a + (b - a) * (i + 1) / n, y + 4.5 > C.top ? C.top : y + 4.5, 0.2), 0.026, 6);
    }
  }
  // Two gratings out over the drop on the west and south faces, where the valves are, and the ladder that joins them.
  for (const y of [LEVEL.cold + 11.5, LEVEL.cold + 20.5]) {
    B.span('grating', C.minX - 1.7, C.minX - 0.28, y - 0.05, y, C.minZ + 1, C.maxZ + 1.7);
    B.span('grating', C.minX - 0.28, C.minX + 9, y - 0.05, y, C.maxZ + 0.28, C.maxZ + 1.7);
    B.handrail([C.minX - 1.65, y, C.minZ + 1], [C.minX - 1.65, y, C.maxZ + 1.65]);
    B.handrail([C.minX - 1.65, y, C.maxZ + 1.65], [C.minX + 9, y, C.maxZ + 1.65]);
    B.handrail([C.minX + 9, y, C.maxZ + 1.65], [C.minX + 9, y, C.maxZ + 0.3]);
    B.handrail([C.minX - 1.65, y, C.minZ + 1], [C.minX - 0.3, y, C.minZ + 1]);
    for (let z = C.minZ + 1.6; z < C.maxZ + 1; z += 2.4) { B.ibeam('darkSteel', [C.minX - 0.2, y - 0.13, z], [C.minX - 1.7, y - 0.13, z], 0.14, 0.08); B.rod('darkSteel', [C.minX - 0.25, y - 1.3, z], [C.minX - 1.55, y - 0.2, z], 0.032, 6); }
    for (let x = C.minX + 1.2; x < C.minX + 9; x += 2.4) { B.ibeam('darkSteel', [x, y - 0.13, C.maxZ + 0.2], [x, y - 0.13, C.maxZ + 1.7], 0.14, 0.08); B.rod('darkSteel', [x, y - 1.3, C.maxZ + 0.25], [x, y - 0.2, C.maxZ + 1.55], 0.032, 6); }
  }
  B.ladder([C.minX - 0.75, LEVEL.cold + 11.5, C.minZ + 2.2], 9.9, 'z', -1);
  // The top: a rolled coping, a rail, the vent stack on guys, an exchanger's end, a davit, and the ladder up the east face.
  B.span('roofPlate', C.minX - 0.6, C.maxX + 0.6, C.top, C.top + 0.3, C.minZ - 0.6, C.maxZ + 0.6);
  const e = 0.5, y = C.top + 0.3, Q = [[C.minX - e, C.minZ - e], [C.maxX + e, C.minZ - e], [C.maxX + e, C.maxZ + e], [C.minX - e, C.maxZ + e]];
  Q.forEach(([x, z], i) => { const [u, w] = Q[(i + 1) % 4]; B.handrail([x, y, z], [u, y, w]); });
  const vx = C.maxX - 3, vz = C.minZ + 3;
  B.turn('lagUv', [[0.9, 0], [0.75, 1.1], [0.72, 8.6]], vx, y, vz, { seg: 28, tile: 2 });
  B.flange('steel', [vx, y + 1.2, vz], [0, 1, 0], 0.76, { bolts: 24, out: 1.25 });
  B.turn('steel', [[0.72, 8.6], [0.8, 8.6], [0.8, 8.9], [0.72, 8.9], [0.66, 8.9], [0.66, 7.6]], vx, y, vz, { seg: 28 });
  for (const a of [0.5, 2.6, 4.7]) B.rod('rail', [vx + Math.cos(a) * 0.75, y + 6.8, vz + Math.sin(a) * 0.75], [vx + Math.cos(a) * 2.7, y, vz + Math.sin(a) * 2.7], 0.012, 5);
  B.turn('lagUv', [[0.001, -2.2], [0.7, -2.1], [1.05, -1.7], [1.05, 1.7], [0.7, 2.1], [0.001, 2.2]], C.minX + 4, y + 1.5, C.maxZ - 5, { seg: 28, axis: 'z', tile: 2 });
  for (const z of [C.maxZ - 6.4, C.maxZ - 3.6]) B.span('darkSteel', C.minX + 3.1, C.minX + 4.9, y, y + 0.75, z - 0.15, z + 0.15);
  B.pipe('lag', [[C.minX + 4, y + 2.5, C.maxZ - 5], [C.minX + 4, y + 3.4, C.maxZ - 5], [vx - 3, y + 3.4, C.maxZ - 5], [vx - 3, y, C.maxZ - 5]], 0.22);
  B.pipe('crane', [[C.minX + 0.6, y, C.minZ + 1], [C.minX + 0.6, y + 3.4, C.minZ + 1], [C.minX - 1.8, y + 3.4, C.minZ + 1]], 0.09, { bend: 5 });
  B.ladder([C.maxX + 0.5, base, -63], C.top + 0.3 - base, 'z', 1);
  // Lagged lines down the west face from the box to the deck's edge and away under it, rimed where they leave the casing.
  for (const [i, z] of [-60, -62.5, -65].entries()) {
    const h = C.top - 17.4 + i * 0.9, r = [0.32, 0.26, 0.32][i];
    B.pipe('lag', [[C.minX + 0.1, h, z], [C.minX - 0.75, h, z], [C.minX - 0.75, base - 1.4, z], [C.minX + 2.5, base - 1.4, z]], r, { bend: 1.8 });
    B.pipe('rime', [[C.minX + 0.1, h, z], [C.minX - 0.42, h, z]], r + 0.07);
    for (let q = base + 2; q < h - 1; q += 3.2) B.ring('darkSteel', r + 0.02, 0.018, C.minX - 0.75, q, z, { seg: 20, tubeSeg: 4 });
    B.flange('steel', [C.minX - 0.75, base + 4, z], [0, 1, 0], r, { bolts: 14, out: 1.4 });
  }
  for (const [x, z] of [[C.minX + 2, C.minZ + 2], [C.maxX - 2, C.minZ + 2], [C.minX + 2, C.maxZ - 2], [C.maxX - 2, C.maxZ - 2]]) latticeLeg(B, x, z, base - 0.01, 2.4);
}

/* ---------------------------------------------- the gondola under the moored bladder */

function gondola(B, plan, v) {
  const rm = v.room, r = rm.rect, y0 = rm.floor, roofY = y0 + rm.top, top = roofY + 0.45, cz = (r.minZ + r.maxZ) / 2, hw = (r.maxZ - r.minZ) / 2 + 0.3;
  B.span('floor', r.minX - 0.3, r.maxX + 0.3, y0 - 0.4, y0, r.minZ - 0.3, r.maxZ + 0.3);
  const walls = plan.wallSegments(v);
  for (const s of walls) wallBox(B, 'carSkin', s, y0 - 0.6, top);
  wallFrames(B, walls, y0, roofY, { step: 2.2, key: 'steel', depth: 0.12 });
  for (const op of v.openings) {
    const seg = openingSeg(v, op);
    if (op.kind === 'window') {
      wallBox(B, 'carSkin', seg, y0 - 0.6, y0 + 1.15, WALL_HALF, 0);
      wallBox(B, 'carSkin', seg, y0 + 3.1, top, WALL_HALF, 0);
      wallBox(B, 'glass', seg, y0 + 1.15, y0 + 3.1, 0.012, 0);
      const plane = r[op.side], n = 8;
      for (let i = 0; i <= n; i++) { const t = op.lo + (op.hi - op.lo) * i / n; B.span('steel', t - 0.035, t + 0.035, y0 + 1.15, y0 + 3.1, plane - 0.09, plane + 0.09); }
      for (const h of [1.15, 3.1]) B.span('steel', op.lo, op.hi, y0 + h - 0.04, y0 + h + 0.04, plane - 0.34, plane + 0.34);
      B.span('rubber', op.lo, op.hi, y0 + 1.19, y0 + 1.215, plane - 0.03, plane + 0.03);
      continue;
    }
    wallBox(B, 'carSkin', seg, y0 + 4.4, top, WALL_HALF, 0);
  }
  B.span('carSkin', r.minX - 0.3, r.maxX + 0.3, roofY, top, r.minZ - 0.3, r.maxZ + 0.3);
  // Rivet rows along the car's laps, outside.
  const heads = [];
  for (const [z, d] of [[r.minZ - 0.3, -1], [r.maxZ + 0.3, 1]]) for (const y of [y0 - 0.45, y0 + 1.02, y0 + 3.26, top - 0.12]) for (let x = r.minX - 0.1; x < r.maxX; x += 0.24) heads.push([x, y, z + d * 0.004]);
  B.bolts(heads, [0, 0, 1], 0.014, 0.016, 'steel');
  // Frames across its roof, clear of the plate's line.
  for (let x = r.minX + 1.5; x < r.maxX; x += 3) B.ibeam('steel', [x, roofY - 0.12, r.minZ + 0.3], [x, roofY - 0.12, r.maxZ - 0.3], 0.24, 0.12);
  // The nose: the car's east end rounds to a blunt bow, glazed between two bands of plate.
  const bow = Array.from({ length: 15 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / 14; return [r.maxX + 0.3 + Math.cos(a) * 3.8, cz + (Math.sin(a) < 0 ? -1 : 1) * Math.abs(Math.sin(a)) ** 0.75 * hw]; });
  const skinBand = (key, ya, yb, inset) => { for (let i = 0; i < 14; i++) { const [x0, z0] = bow[i], [x1, z1] = bow[i + 1], q = inset ? 0.97 : 1, X = x => r.maxX + 0.3 + (x - r.maxX - 0.3) * q, Z = z => cz + (z - cz) * q; B.hexa(key, [[r.maxX, ya, cz], [X(x0), ya, Z(z0)], [X(x1), ya, Z(z1)], [r.maxX, ya, cz + 0.001]].reverse(), [[r.maxX, yb, cz], [X(x0), yb, Z(z0)], [X(x1), yb, Z(z1)], [r.maxX, yb, cz + 0.001]].reverse()); } };
  skinBand('carSkin', y0 - 0.6, y0 + 1.15); skinBand('carSkin', y0 + 3.1, top); skinBand('glassDark', y0 + 1.15, y0 + 3.1, true);
  for (let i = 0; i < 15; i++) B.rod('steel', [bow[i][0], y0 + 1.1, bow[i][1]], [bow[i][0], y0 + 3.15, bow[i][1]], 0.04, 6);
  // The keel girder under the car (it hangs from the bag; nothing stands under it).
  const tri = [[y0 - 0.62, r.minZ], [y0 - 0.62, r.maxZ], [y0 - 1.75, cz]];
  for (const [y, z] of tri) B.rod('darkSteel', [r.minX + 0.4, y, z === cz ? cz : cz + (z - cz) * 0.45], [r.maxX + 2.6, y, z === cz ? cz : cz + (z - cz) * 0.45], 0.06, 8);
  for (let x = r.minX + 0.5; x < r.maxX + 2; x += 1.5) for (const s of [-1, 1]) { const z = cz + s * hw * 0.42; B.rod('darkSteel', [x, y0 - 1.75, cz], [x + 0.75, y0 - 0.62, z], 0.03, 6); B.rod('darkSteel', [x + 1.5, y0 - 1.75, cz], [x + 0.75, y0 - 0.62, z], 0.03, 6); }
  // Suspension: cables from lugs on the roof up to the load patches on the bag's belly, and the gas trunk between.
  const bag = BAGS.find(b => b.id === 'moored');
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
    const x = r.minX + 1.4 + i * (r.maxX - r.minX - 2.8) / 5, z = cz + s * (hw - 0.6), bx = bag.x + (x - bag.x) * 1.55, bz = bag.z + s * 6.4, by = bagBelly(bag, bx, bz);
    B.rod('cable', [x, top, z], [bx, by + 0.05, bz], 0.018, 6);
    B.rod('cable', [x, top, z], [bx + 1.7, bagBelly(bag, bx + 1.7, bz) + 0.05, bz], 0.018, 6);
    B.box('steel', 0.14, 0.18, 0.05, x, top + 0.07, z);
  }
  const by = bagBelly(bag, 67, 25);
  B.geo('canvas', bellowsPipe(0.55, top - 0.02, by + 0.35).translate(67, 0, 25));
}

/** A cloth trunk held open by hoops: it draws in a little between them. */
export function bellowsPipe(r, y0, y1, pitch = 0.42) {
  const n = Math.max(1, Math.round((y1 - y0) / pitch)), prof = [];
  for (let i = 0; i <= n * 4; i++) prof.push([r * (1 - 0.09 * Math.sin(Math.PI * ((i / 4) % 1)) ** 2), y0 + (y1 - y0) * i / (n * 4)]);
  return turned(prof, 24);
}

/* ---------------------------------------------- the cradle under the hauled-down bladder */

function cradle(B, plan, v) {
  const rm = v.room, r = rm.rect, y0 = rm.floor, bag = BAGS.find(b => b.id === 'cradled'), belly = (x, z) => bagBelly(bag, x, z) ?? y0 + 10;
  // The cradle's platform: wider than the room, carrying the trestles the bag's ends lie on.
  B.span('floor', bag.x - bag.a + 2, bag.x + bag.a - 2, y0 - 0.4, y0, r.minZ - 0.3, r.maxZ + 0.3);
  for (const z of [r.minZ - 0.3, r.maxZ + 0.3]) B.ibeam('darkSteel', [bag.x - bag.a + 2, y0 - 0.55, z], [bag.x + bag.a - 2, y0 - 0.55, z], 0.5, 0.2);
  for (const x of [bag.x - bag.a + 3, bag.x + bag.a - 3]) {
    const zr = Math.sqrt(Math.max(0, 1 - ((x - bag.x) / bag.a) ** 2)) * bag.c;
    for (const z of [bag.z - zr * 0.55, bag.z + zr * 0.55]) if (z >= r.minZ - 0.3 && z <= r.maxZ + 0.3) B.ibeam('darkSteel', [x, y0, z], [x, belly(x, z) + 0.1, z], 0.3, 0.28);
    B.ibeam('darkSteel', [x, belly(x, bag.z) - 0.14, r.minZ], [x, belly(x, bag.z) - 0.14, r.maxZ], 0.3, 0.26);
  }
  // The curtain: heavy cloth in one length on every closed side, gathered on a wire under the bag's belly, folded, its hem on the deck.
  const curtain = (s, ya) => {
    const L = Math.hypot(s.bx - s.ax, s.bz - s.az), n = Math.max(8, Math.ceil(L / 0.11)), [nx, nz] = inwardOf(s), pos = [], uv = [], idx = [], rows = 8;
    for (let i = 0; i <= n; i++) {
      const t = i / n, x = s.ax + (s.bx - s.ax) * t, z = s.az + (s.bz - s.az) * t, yb = belly(x, z) + 0.3, u = L * t;
      const fold = Math.sin(u * 5.1 + Math.sin(u * 1.3) * 1.4) * 0.07 + Math.sin(u * 11.7 + 1) * 0.025;
      for (let j = 0; j <= rows; j++) { const q = j / rows, o = fold * (0.45 + 0.55 * (1 - q)); pos.push(x + nx * o, ya + (yb - ya) * q, z + nz * o); uv.push(u * 1.15, (yb - ya) * q); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) { const a = i * (rows + 1) + j, b = a + rows + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = geometry(pos, new Array(pos.length).fill(0), uv, idx);
    g.computeVertexNormals();
    B.geo('curtain', g);
  };
  for (const s of plan.wallSegments(v)) curtain(s, y0 + 0.02);
  for (const op of v.openings) curtain(openingSeg(v, op), y0 + 4.4);
  // The cradle's frames: two arches of tube across the room under the belly, standing in the curtain line at the back and the front.
  for (const x of [-71.5, -62.5]) {
    const pts = [];
    for (let z = r.minZ; z <= r.maxZ + 1e-6; z += 1) pts.push([x, belly(x, z) - 0.16, z]);
    for (const [q, z] of [[0, r.minZ], [pts.length - 1, r.maxZ]]) { B.pipe('darkSteel', [[x, y0, z], [x, pts[q][1], z]], 0.09); B.box('darkSteel', 0.36, 0.03, 0.36, x, y0 + 0.02, z); }
    B.pipe('darkSteel', pts, 0.09, { bend: 1 });
    for (let i = 1; i < pts.length - 1; i++) { const at = (a, b) => a.map((v, k) => v + (b[k] - v) * 0.2); B.rod('rubber', at(pts[i], pts[i - 1]), at(pts[i], pts[i + 1]), 0.115, 14); }
  }
  for (let z = r.minZ + 3.5; z < r.maxZ - 1; z += 3.5) for (const x of [r.minX, r.maxX]) { B.pipe('darkSteel', [[x, y0, z], [x, belly(x, z) - 0.05, z]], 0.06); B.box('darkSteel', 0.28, 0.03, 0.28, x, y0 + 0.02, z); }
  for (const [x, z] of [[r.minX + 1.6, r.minZ + 1.6], [r.maxX - 1.6, r.minZ + 1.6], [r.minX + 1.6, r.maxZ - 1.6], [r.maxX - 1.6, r.maxZ - 1.6], [bag.x - bag.a + 4, bag.z], [bag.x + bag.a - 4, bag.z]]) latticeLeg(B, x, z, y0 - 0.41, 1.8);
}

/* ---------------------------------------------- the two bladders */

/** Load tapes round a bag's girth, as fractions of its half-length. */
const STRAPS = [-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72];
const GORES = 20;

/**
 * A bladder's envelope: an ellipsoid of aluminised fabric in twenty gores, each panel full between its seams and drawn in under every load
 * tape, with the slack wrinkles that run out from a tape, so the skin reads as cloth under pressure rather than a solid. Every vertex only ever
 * moves inward (at most 2.4 % of the radius), so whatever is built to the bag's belly (`bagBelly`) still meets it.
 */
export function bagSkin(bag, seg = [150, 80]) {
  const g = new THREE.SphereGeometry(1, seg[1], seg[0]).rotateZ(Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv;
  const girth = Math.round(Math.PI * (bag.b + bag.c) / 4) * 4;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ang = Math.atan2(y, z), ring = Math.hypot(y, z);
    const mid = Math.abs(Math.sin(ang * GORES / 2));                        // 0 on a seam, 1 mid-panel
    let near = 1, pull = 0;
    for (const f of STRAPS) { const d = Math.abs(x - f); near = Math.min(near, d); pull = Math.max(pull, Math.exp(-((d * bag.a) ** 2) / 0.12)); }
    const slack = Math.exp(-near * bag.a / 0.9) * (0.5 + 0.5 * Math.sin(ang * 61 + Math.sin(x * 40) * 1.5)) * 0.0028;
    const k = 1 - ring * (0.012 * (1 - mid ** 0.7) + 0.0075 * pull + slack);
    p.setXYZ(i, x, y * k, z * k);
    uv.setXY(i, uv.getX(i) * girth, x * bag.a);
  }
  g.scale(bag.a, bag.b, bag.c).translate(bag.x, bag.y, bag.z);
  g.computeVertexNormals();
  // The sphere's seam: its two edges share one normal.
  const n = g.attributes.normal, W = seg[1] + 1;
  for (let j = 0; j <= seg[0]; j++) { const a = j * W, b = a + W - 1, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}

function bags(B) {
  for (const bag of BAGS) {
    B.geo('skin', bagSkin(bag));
    for (const f of STRAPS) {
      // A flat woven tape, lying in the groove it draws.
      const k = Math.sqrt(1 - f * f), n = 96, at = (o, i) => { const a = i / n * Math.PI * 2, kk = Math.sqrt(1 - (f + o / bag.a) ** 2) * 0.9965; return [bag.x + f * bag.a + o, bag.y + Math.sin(a) * bag.b * kk, bag.z + Math.cos(a) * bag.c * kk]; };
      const pos = [], idx = [], uv = [];
      for (let i = 0; i <= n; i++) for (const o of [-0.09, 0.09]) { pos.push(...at(o, i)); uv.push(o, i * 0.6); }
      for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const g = geometry(pos, new Array(pos.length).fill(0), uv, idx);
      g.computeVertexNormals();
      B.geo('strap', g);
      // Finger patches where a tape's load goes into the skin, low on each flank.
      for (const s of [-1, 1]) for (let q = -1; q <= 1; q++) {
        const a = Math.asin(-0.62) + 0, z = s * Math.cos(a), y = Math.sin(a), nn = new THREE.Vector3(0, y / bag.b, z / bag.c).normalize();
        const pg = new THREE.PlaneGeometry(0.34, 1.5).translate(q * 0.42, 0, 0).rotateY(q * 0.0);
        pg.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), nn));
        B.geo('strap', pg.translate(bag.x + f * bag.a, bag.y + y * bag.b * k * 1.0 + nn.y * 0.03, bag.z + z * bag.c * k + nn.z * 0.03));
      }
    }
    // A battened nose and tail, the gas valve in its dome on top, a line along the ridge.
    for (const s of [-1, 1]) {
      const tip = bag.x + s * bag.a;
      B.turn('steel', [[0.001, 0.14], [0.28, 0.1], [0.5, 0], [0.5, -0.1]].map(([a, b]) => [a, b * 1]).reverse(), 0, 0, 0, { seg: 20 }).rotateZ(-s * Math.PI / 2).translate(tip - s * 0.02, bag.y, bag.z);
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * Math.PI * 2, P = f => { const q = Math.sqrt(1 - f * f) * 1.003; return [bag.x + s * f * bag.a, bag.y + Math.sin(a) * bag.b * q, bag.z + Math.cos(a) * bag.c * q]; };
        for (const [u, w] of [[0.9995, 0.992], [0.992, 0.975], [0.975, 0.95]]) B.rod('steel', P(u), P(w), 0.03, 6);
      }
    }
    B.turn('steel', [[0.7, -0.1], [0.7, 0.05], [0.5, 0.1], [0.5, 0.42], [0.62, 0.42], [0.62, 0.5], [0.3, 0.72], [0.001, 0.78]], bag.x, bag.y + bag.b, bag.z, { seg: 24 });
    B.rod('cable', [bag.x - bag.a * 0.3, bag.y + bag.b * 0.955, bag.z], [bag.x, bag.y + bag.b + 0.1, bag.z], 0.015, 5);
  }
  // The moored bag's lines: from its flank down to anchor brackets outside the mooring deck's east rail, a turnbuckle in each.
  const m = BAGS.find(b => b.id === 'moored');
  for (const [ax, az, fx] of [[59.4, 10, -0.35], [59.4, 42, -0.35], [80, 12, 0.45], [80, 38, 0.45]]) {
    const e = [m.x + fx * m.a, m.y - 2, az < m.z ? m.z - m.c * 0.9 : m.z + m.c * 0.9], a = [ax, LEVEL.moor - 0.2, az], T = t => [0, 1, 2].map(i => a[i] + (e[i] - a[i]) * t);
    B.rod('cable', a, e, 0.03, 8);
    B.rod('steel', T(0.06), T(0.11), 0.07, 10);
    if (ax < 70) { B.ibeam('darkSteel', [58, a[1] - 0.25, az], [ax + 0.3, a[1] - 0.25, az], 0.4, 0.3); B.rod('darkSteel', [58, a[1] - 1.7, az], [ax + 0.1, a[1] - 0.45, az], 0.06, 8); } else latticeLeg(B, ax, az, a[1], 1.2);
    B.box('steel', 0.24, 0.3, 0.05, ax, a[1] + 0.06, az);
  }
}

/* ======================================================================
   THE LAMP MARKS
   ====================================================================== */

/**
 * The pooled lamp marks for the lamps `buildWorks` hung (rails and passages), and the bulb in each.
 * @returns {THREE.Group}
 */
export function buildWorksLamps(ctx, lamps) {
  const g = new THREE.Group();
  g.name = 'bellows-works-lamps';
  g.userData.phys = 'ground';
  const B = bucketer();
  for (const l of lamps) {
    const mark = new THREE.Object3D();
    mark.position.set(l.x, l.y, l.z);
    mark.userData.lamp = { color: LAMP, intensity: l.fixture === 'ceiling' ? 26 : 9, distance: 14, decay: 1.6 };
    g.add(mark);
    ctx.lamps.push(mark);
    B.geo('lantern', bulb().translate(l.x, l.y + 0.12, l.z));
  }
  flush(ctx, B.buckets, g, 'bulbs', { shadow: false });
  return g;
}
/** A lamp's bulb: neck up, its middle at the origin. */
export const bulb = () => turned([[0.001, -0.075], [0.035, -0.062], [0.052, -0.03], [0.05, 0.0], [0.028, 0.05], [0.022, 0.09]], 12);

export { OPEN_KINDS };
