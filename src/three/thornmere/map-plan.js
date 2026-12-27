/**
 * thornmere/map-plan.js — Everything round the swamp: the bounds, the six regions of sites 2 to 7, the tracks that join them, the gates,
 * the one ground they all stand on, and the ways the guide follows. Pure data and arithmetic, no THREE: the world, the walk, the ATV, the
 * pixel map, the layout generator and `verify:thornmere` all read this file. The swamp itself is `site-plan.js`; a finished region has a
 * plan of its own in `regions/`.
 *
 * THE SHAPE. The swamp (site 1) is the middle. Six regions stand round it, 190 m out. One track leaves the pad's mound to the west and
 * one to the east; branches go to every region, and a ring joins neighbours. Tracks run on causeways of packed pitch in the open tar: they
 * never cross a mound or a ridge, so nothing about the swamp's own walk changes except where they leave the first mound.
 *
 * THE GROUND. `landHeight` is the ground as drawn; `groundHeight` is where feet and wheels stand (the same, but for the deck of a bridge).
 * `offGround` says where a body may not be: over the tar, in a stream, at a shut gate.
 */

import { height as swampHeight, MOUNDS, TAR_LEVEL, LAKE_BED, SHORE_ABOVE, shoreColliders as swampShore, SPAWN, HOST_PLAN, ROOM, APPROACH, routeTo as swampRoute } from './site-plan.js';
import * as CHANNELS from './regions/channels-plan.js';
import * as GROVE from './regions/grove-plan.js';
import * as POOLS from './regions/pools-plan.js';
import * as RINGS from './regions/rings-plan.js';
import * as SNAGS from './regions/snags-plan.js';
import * as MIRE from './regions/mire-plan.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;

/** The walk's outermost square, and the swamp's own (its walk grid and its baked light). */
export const MAP_BOUND = 262;
export const BOUNDS = Object.freeze({ minX: -MAP_BOUND, maxX: MAP_BOUND, minZ: -MAP_BOUND, maxZ: MAP_BOUND });
export const REGION_R = 62;

/** The regions, in the order of their sites. `plan` is a finished region's own file; without one there is only its bare foot of ground. */
export const REGIONS = Object.freeze([
  { id: 's2-nucleophiles', key: 'channels', name: 'The Channels', x: -134, z: 134, plan: CHANNELS },
  { id: 's3-groups', key: 'grove', name: 'The Tapped Grove', x: -190, z: 0, plan: GROVE },
  { id: 's4-stereo', key: 'pools', name: 'The Still Pools', x: -134, z: -134, plan: POOLS },
  { id: 's5-rings', key: 'rings', name: 'The Root Rings', x: 0, z: -190, plan: RINGS },
  { id: 's6-spectra', key: 'snags', name: 'The High Snags', x: 134, z: -134, plan: SNAGS },
  { id: 's7-biochem', key: 'mire', name: 'The Green Mire', x: 190, z: 0, plan: MIRE }
].map(r => Object.freeze({ ...r, r: REGION_R, built: Boolean(r.plan) })));
export const regionOf = id => REGIONS.find(r => r.id === id) || null;

/* ------------------------------------------------------------------ the tracks */

/** Half the track, half the causeway's level crown (the track and 1.5 m clear of it on each side), and where its shoulder meets the bed. */
export const TRACK_HALF = 2.5;
export const TRACK_CLEAR = 4.0;
export const SHOULDER = 7.2;

const C = CHANNELS.TRACK.map(([u, v, y]) => [u - 134, v + 134, y]);
const inPools = pts => pts.map(([u, v, y]) => [u - 134, v - 134, y]);
const inRings = pts => pts.map(([u, v, y]) => [u, v - 190, y]);
const inSnags = pts => pts.map(([u, v, ...y]) => [u + 134, v - 134, ...y]);
const inMire = pts => pts.map(([u, v, ...y]) => [u + 190, v, ...y]);
const hub = id => { const r = regionOf(id); return [r.x, r.z, 1.2]; };
/** Each track as its control points [x, z, height], or [x, z, height, 1] on a climb. A branch starts on a point of the track it leaves. */
const TRACKS_RAW = [
  ['west', [[-17, 58, 0.5], [-25, 63.5, 0.5], [-31, 73, 0.6], [-42, 81, 0.9], [-55, 77, 0.8], [-65, 62, 0.6], [-70, 40, 0.9], [-72, 15, 0.7], [-73, -4, 0.9], [-74, -24, 0.7], [-75, -44, 0.9], [-73, -68, 0.7], [-62, -90, 1.0], [-44, -106, 0.8], [-22, -120, 0.7], ...inRings(RINGS.TRACK_IN)]],
  ['to-channels', [[-42, 81, 0.9], [-57, 91, 1.0], [-71, 98, 1.2], ...C]],
  ['to-grove', [[-73, -4, 0.9], [-92, -7, 0.8], [-112, -3, 0.7], [-130, 0, 0.9], [-160, 1, 1.1], hub('s3-groups')]],
  ['to-pools', [[-75, -44, 0.9], [-87, -58, 0.8], [-97, -73, 0.7], ...inPools(POOLS.TRACK_IN)]],
  ['east', [[-17, 58, 0.5], [-7, 53.5, 0.5], [7, 51.5, 0.5], [22, 53, 0.5], [36, 58, 0.8], [50, 59, 0.9], [63, 51, 0.7], [73, 36, 0.8], [78, 18, 0.7], [79, 8, 0.9], [81, -8, 0.8], [84, -30, 0.7], [88, -54, 0.9], ...inSnags(SNAGS.TRACK_IN)]],
  ['to-mire', [[79, 8, 0.9], [95, 3, 0.8], [112, 0, 0.7], ...inMire(MIRE.TRACK_IN)]],
  ['ring-2-3', [C[C.length - 1], [-164, 67, 0.9], [-170, 53, 0.9], [-180, 26, 1.1], hub('s3-groups')]],
  ['ring-3-4', [hub('s3-groups'), [-180, -26, 1.1], [-169, -53, 0.9], [-162, -67, 0.8], ...inPools(POOLS.RING_IN)]],
  ['ring-4-5', [...inPools(POOLS.RING_OUT), [-67, -163, 0.8], ...inRings(RINGS.RING_IN)]],
  ['ring-5-6', [...inRings(RINGS.RING_OUT), ...inSnags(SNAGS.RING_IN)]],
  ['ring-6-7', [...inSnags(SNAGS.RING_OUT), ...inMire(MIRE.RING_IN)]],
  ['snags-crown', inSnags(SNAGS.CROWN)]
];

/** Smoothed and cut into metre steps: [{ x, z, y, s, tx, tz }] with (tx, tz) the way along. */
function dense(pts) {
  const out = [];
  const P = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  let s = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1])));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3);
      const p = { x: f(0), z: f(1), y: b[3] && c[3] ? Math.max(Math.min(b[2], c[2]), Math.min(Math.max(b[2], c[2]), f(2))) : lerp(b[2], c[2], smooth(0, 1, t)), s: 0, tx: 0, tz: 1 };
      const last = out[out.length - 1];
      if (last) s += Math.hypot(p.x - last.x, p.z - last.z);
      p.s = s;
      out.push(p);
    }
  }
  for (let i = 0; i < out.length; i++) {
    const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)];
    const L = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    out[i].tx = (b.x - a.x) / L; out[i].tz = (b.z - a.z) / L;
  }
  return out;
}
export const TRACKS = Object.freeze(TRACKS_RAW.map(([id, pts]) => { const line = dense(pts); return Object.freeze({ id, line, length: line[line.length - 1].s }); }));

/* The tracks' points in a grid, each point put in every cell within reach of it, so a query looks in one cell. */
const CELL = 8;
const REACH = 9;
const grid = new Map();
const cellKey = (x, z) => (Math.floor(x / CELL) + 64) * 256 + Math.floor(z / CELL) + 64;
TRACKS.forEach((t, k) => {
  for (let i = 0; i < t.line.length - 1; i++) {
    const p = t.line[i];
    for (let gx = Math.floor((p.x - REACH) / CELL); gx <= Math.floor((p.x + REACH) / CELL); gx++) {
      for (let gz = Math.floor((p.z - REACH) / CELL); gz <= Math.floor((p.z + REACH) / CELL); gz++) {
        const key = (gx + 64) * 256 + gz + 64;
        let m = grid.get(key);
        if (!m) grid.set(key, m = new Map());
        if (!m.has(k)) m.set(k, []);
        m.get(k).push(i);
      }
    }
  }
});

/**
 * The track nearest (x, z), or null beyond `REACH` metres: `d` the distance to its middle line, `y` the causeway's height there (blended
 * where two tracks run together), `left` the side of the line (1 or -1), `track`, `s` and the way along `tx, tz`.
 */
export function trackAt(x, z) {
  const m = grid.get(cellKey(x, z));
  if (!m) return null;
  let best = null, sum = 0, ys = 0;
  for (const [k, list] of m) {
    const line = TRACKS[k].line;
    let d2 = Infinity, y = 0, s = 0, at = 0, left = 1;
    for (const i of list) {
      const a = line[i], b = line[i + 1];
      const dx = b.x - a.x, dz = b.z - a.z;
      const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      const ex = x - a.x - dx * t, ez = z - a.z - dz * t;
      const e = ex * ex + ez * ez;
      if (e < d2) { d2 = e; y = a.y + (b.y - a.y) * t; s = a.s + (b.s - a.s) * t; at = i; left = dx * ez - dz * ex < 0 ? -1 : 1; }
    }
    const d = Math.sqrt(d2);
    if (d > REACH) continue;
    const w = (1 - smooth(0, REACH, d)) ** 2 + 1e-9;
    sum += w; ys += w * y;
    if (!best || d < best.d) best = { d, left, s, track: TRACKS[k], tx: line[at].tx, tz: line[at].tz, y };
  }
  if (best) best.y = ys / sum;
  return best;
}

/* ------------------------------------------------------------------ the ground */

/** A region with no plan yet: a low swell of bare pitch for its tracks to meet on. */
function footHeight(r, x, z) {
  const d = Math.hypot(x - r.x, z - r.z);
  if (d > 34) return LAKE_BED;
  return lerp(1.0, LAKE_BED, smooth(22, 34, d));
}
export function regionAt(x, z, pad = 8) {
  for (const r of REGIONS) if (Math.hypot(x - r.x, z - r.z) < r.r + pad) return r;
  return null;
}
const inSwamp = (x, z) => x > -70 && x < 76 && z > -98 && z < 104;

function surface(x, z, deck) {
  let y = inSwamp(x, z) ? swampHeight(x, z) : LAKE_BED;
  const reg = regionAt(x, z, 12);
  const u = reg ? x - reg.x : 0, v = reg ? z - reg.z : 0;
  if (reg) y = Math.max(y, reg.plan ? reg.plan.baseHeight(u, v) : footHeight(reg, x, z));
  const t = trackAt(x, z);
  if (t && t.d < SHOULDER) y = lerp(t.y, y, smooth(TRACK_CLEAR, SHOULDER, t.d));
  if (reg?.plan) {
    if (deck) { const top = reg.plan.deckAt(u, v, t ? t.y : y); if (top !== null) return top; }
    y = reg.plan.carve(u, v, y);
  }
  return y;
}
/** The ground as it is drawn. */
export const landHeight = (x, z) => surface(x, z, false);
/** Where feet and wheels stand: the ground, or the deck of a bridge over it. */
export const groundHeight = (x, z) => surface(x, z, true);

/* ------------------------------------------------------------------ the gates */

/** A gate stands this far from its region's middle, on the causeway before the region's own ground. */
const GATE_AT = REGION_R + 4;
/** Half the width a shut gate closes: past the causeway's shore on both sides. */
export const GATE_HALF = 7;
export const GATE_DEEP = 0.45;
/** Where a region's gate posts stand, either side of the track. */
export const GATE_POST = 4.5;

const GATES_RAW = [
  ['s2-nucleophiles', 'to-channels'], ['s3-groups', 'to-grove'], ['s3-groups', 'ring-2-3'], ['s4-stereo', 'to-pools'], ['s4-stereo', 'ring-3-4'],
  ['s5-rings', 'west'], ['s5-rings', 'ring-4-5'], ['s6-spectra', 'east'], ['s6-spectra', 'ring-5-6'], ['s7-biochem', 'to-mire'], ['s7-biochem', 'ring-6-7']
];
/** The gates: each on a track, `out` the way out of its region along the track. The ring's gates belong to the later of the two sites. */
export const GATES = Object.freeze(GATES_RAW.map(([region, trackId]) => {
  const r = regionOf(region);
  const track = TRACKS.find(t => t.id === trackId);
  let best = null;
  for (const p of track.line) { const e = Math.abs(Math.hypot(p.x - r.x, p.z - r.z) - GATE_AT); if (!best || e < best.e) best = { e, p }; }
  const { x, z, y, tx, tz, s } = best.p;
  const away = tx * (x - r.x) + tz * (z - r.z) > 0 ? 1 : -1;
  return Object.freeze({ id: `gate-${trackId}`, region, track: trackId, x, z, y, s, out: [tx * away, tz * away] });
}));

/** Is a point within a gate's bar? (`r`: the body's radius) */
export function atGate(g, x, z, r = 0) {
  const dx = x - g.x, dz = z - g.z;
  return Math.abs(dx * g.out[0] + dz * g.out[1]) < GATE_DEEP + r && Math.abs(-dx * g.out[1] + dz * g.out[0]) < GATE_HALF + r;
}

/* ------------------------------------------------------------------ what stands beside the tracks */

const trackOf = id => TRACKS.find(t => t.id === id);
/** The point `s` metres along a track, moved `off` metres to its right (negative: left). */
export function beside(id, s, off = 0) {
  const line = trackOf(id).line;
  let p = line[0];
  for (const q of line) if (Math.abs(q.s - s) < Math.abs(p.s - s)) p = q;
  return { x: p.x - p.tz * off, z: p.z + p.tx * off, y: p.y, tx: p.tx, tz: p.tz };
}

/** A lamp post stands this far from the middle of the track: 1.5 m clear of its edge and the post's own radius more. */
const POST_OFF = 4.55;
/** The lamp posts along the tracks, about every 38 m, first one side and then the other, as far as each region's gate. */
export const TRACK_POSTS = Object.freeze(TRACKS.flatMap(t => {
  const out = [];
  for (let s = 24, side = 1; s < t.length - 6; s += 38, side = -side) {
    for (const off of [side * POST_OFF, -side * POST_OFF]) {
      const p = beside(t.id, s, off);
      const near = trackAt(p.x, p.z);
      // Not where another track runs, not on the pad's mound (it has its own lamps), not past an unfinished region's gate, not at a gate.
      if (!near || near.d < POST_OFF - 0.15) continue;
      if (Math.hypot(p.x - MOUNDS.M0.x, p.z - MOUNDS.M0.z) < MOUNDS.M0.r - 2) continue;
      if (REGIONS.some(r => Math.hypot(p.x - r.x, p.z - r.z) < REGION_R + 2)) continue;
      if (GATES.some(g => Math.hypot(p.x - g.x, p.z - g.z) < 9)) continue;
      out.push(Object.freeze({ x: p.x, z: p.z, yaw: Math.atan2(-(p.z - beside(t.id, s).z), beside(t.id, s).x - p.x), track: t.id }));
      break;
    }
  }
  return out;
}));

/**
 * Something to see every few seconds of a drive, standing in the tar off the causeway: [track, metres along it, metres to its right, kind].
 * An `arch` lies across the track overhead and stands on both sides of it.
 */
export const SIGHTS = Object.freeze([
  ['west', 62, 12, 'barge'], ['west', 104, 0, 'arch'], ['west', 148, 12, 'derrick'], ['west', 212, -13, 'stumps'], ['west', 238, -13, 'rootplate'], ['west', 266, -13, 'snags'],
  ['to-channels', 20, -13, 'snags'],
  ['to-grove', 32, 13, 'logs'], ['to-pools', 32, -14, 'stumps'],
  ['east', 58, 13, 'pump'], ['east', 92, 12, 'logs'], ['east', 128, -13, 'rootplate'], ['east', 176, 0, 'arch'], ['east', 214, -12, 'barge'], ['east', 196, -13, 'snags'],
  ['to-mire', 26, 13, 'derrick']
].map(([track, s, off, kind], i) => { const p = beside(track, s, off); return Object.freeze({ ...p, yaw: Math.atan2(p.tx, p.tz), kind, seed: 0x900 + i * 7, track }); }));

/** The finger posts where tracks part: [track, metres along, metres to its right, [[region, track to follow]]]. */
const forkS = (id, x, z) => trackOf(id).line.reduce((b, p) => { const d = Math.hypot(p.x - x, p.z - z); return d < b.d ? { d, s: p.s } : b; }, { d: Infinity, s: 0 }).s;
export const FINGER_POSTS = Object.freeze([
  ['west', forkS('west', -42, 81), 7.4, [['s2-nucleophiles', 'to-channels'], ['s3-groups', 'west']]],
  ['west', forkS('west', -73, -4), 7.4, [['s3-groups', 'to-grove'], ['s4-stereo', 'west']]],
  ['west', forkS('west', -75, -44), 7.4, [['s4-stereo', 'to-pools'], ['s5-rings', 'west']]],
  ['east', forkS('east', 79, 8), -7.4, [['s7-biochem', 'to-mire'], ['s6-spectra', 'east']]]
].map(([track, s, off, arms]) => {
  const p = beside(track, s, off);
  return Object.freeze({ x: p.x, z: p.z, arms: arms.map(([region, along]) => {
    const line = trackOf(along).line;
    const from = line.reduce((b, q, i) => { const d = Math.hypot(q.x - beside(track, s).x, q.z - beside(track, s).z); return d < b.d ? { d, i } : b; }, { d: Infinity, i: 0 }).i;
    const q = line[Math.min(line.length - 1, from + 14)];
    const c = beside(track, s);
    const L = Math.hypot(q.x - c.x, q.z - c.z);
    return { region, dir: [(q.x - c.x) / L, (q.z - c.z) / L] };
  }) });
}));

/** Everything solid beside the tracks, as discs: lamp posts, gate posts and the logs that close a gate's sides. */
export const TRACK_SOLIDS = Object.freeze([
  ...TRACK_POSTS.map(p => ({ x: p.x, z: p.z, radius: 0.3 })),
  ...GATES.flatMap(g => [-1, 1].flatMap(s => [GATE_POST, 5.2, 5.9, 6.6].map(o => ({ x: g.x - g.out[1] * o * s, z: g.z + g.out[0] * o * s, radius: 0.36 })))),
  // Behind each post hang the pole's bracket and the barrel that balances it.
  ...GATES.flatMap(g => [-1, 1].map(s => ({ x: g.x - g.out[1] * 4.85 * s - g.out[0] * 0.75, z: g.z + g.out[0] * 4.85 * s - g.out[1] * 0.75, radius: 0.5 })))
]);

/* ------------------------------------------------------------------ where a body may not be */

/** Over the tar, or in a stream: no place for a body of radius `r`. */
export function offGround(x, z, r = 0.25) {
  if (Math.abs(x) > MAP_BOUND - r || Math.abs(z) > MAP_BOUND - r) return true;
  if (landHeight(x, z) < TAR_LEVEL + SHORE_ABOVE) {
    const reg = regionAt(x, z, 0);
    if (!reg?.plan) return true;
    const t = trackAt(x, z);
    if (reg.plan.deckAt(x - reg.x, z - reg.z, t ? t.y : 0) === null) return true;
  }
  const reg = regionAt(x, z, 4);
  if (!reg?.plan) return false;
  if (reg.plan.wet(x - reg.x, z - reg.z, r)) return true;
  // A face too steep to climb stops a body as a wall does (never on a track, whose shoulders are dug to be crossed).
  const E = 0.6;
  return Boolean(reg.plan.TOO_STEEP) && Math.hypot(landHeight(x + E, z) - landHeight(x - E, z), landHeight(x, z + E) - landHeight(x, z - E)) > reg.plan.TOO_STEEP * 2 * E && !((trackAt(x, z)?.d ?? 9) < TRACK_CLEAR);
}

/** The swamp's chain of shore discs, opened where a track leaves the pad's mound. */
export function shoreColliders() {
  return swampShore().filter(c => { const t = trackAt(c.x, c.z); return !t || t.d > TRACK_CLEAR + c.radius + 0.3; });
}

/* ------------------------------------------------------------------ the stations of the regions */

/** A region station in the world, in the shape of `HOST_PLAN`'s rows (its room's frame is the same: `hostToWorld`). */
export const REGION_HOSTS = Object.freeze(Object.fromEntries(REGIONS.filter(r => r.plan).flatMap(r => r.plan.STATIONS.map(s => {
  const centre = [r.x + s.at[0], r.z + s.at[1]];
  return [s.id, Object.freeze({ ...s, region: r.id, centre, pos: [centre[0] - s.face[0] * ROOM.cz, centre[1] - s.face[1] * ROOM.cz], walk: s.walk.map(([u, v]) => [r.x + u, r.z + v]) })];
}))));

/* ------------------------------------------------------------------ the ways */

const hostPoint = (plan, lx, lz) => [plan.pos[0] + lx * plan.face[1] + lz * plan.face[0], plan.pos[1] - lx * plan.face[0] + lz * plan.face[1]];

let ways = null;
/**
 * Every way there is, as one net of points: the swamp's paths from mound to mound, the tracks every few metres, and each region station's
 * path from the track to its plate. Built once, when the first way across the map is asked for.
 */
function net() {
  if (ways) return ways;
  const nodes = [], edges = [], ids = new Map();
  const node = (x, z) => { const k = `${Math.round(x * 4)},${Math.round(z * 4)}`; if (!ids.has(k)) { ids.set(k, nodes.length); nodes.push([x, z]); edges.push([]); } return ids.get(k); };
  const link = (a, b) => { if (a === b || edges[a].some(e => e[0] === b)) return; const d = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]); edges[a].push([b, d]); edges[b].push([a, d]); };
  const along = pts => { let last = -1; for (const [x, z] of pts) { const n = node(x, z); if (last >= 0) link(last, n); last = n; } return last; };
  const ends = {};
  for (const id of Object.keys(HOST_PLAN)) ends[id] = along(swampRoute(id));
  const onTrack = [];
  const starts = new Set();
  const mark = p => `${p.x.toFixed(2)},${p.z.toFixed(2)}`;
  for (const t of TRACKS) starts.add(mark(t.line[0])).add(mark(t.line[t.line.length - 1]));
  for (const t of TRACKS) {
    let last = -1;
    t.line.forEach((p, i) => {
      // Every fifth point, both ends, and any point where another track starts or ends.
      if (i % 5 && i !== t.line.length - 1 && !starts.has(mark(p))) return;
      const n = node(p.x, p.z);
      onTrack.push(n);
      if (last >= 0) link(last, n);
      last = n;
    });
  }
  const nearestTrack = (x, z) => { let b = -1, bd = Infinity; for (const n of onTrack) { const d = Math.hypot(nodes[n][0] - x, nodes[n][1] - z); if (d < bd) { bd = d; b = n; } } return b; };
  // The swamp's paths start on the pad's mound, a few steps from the track.
  link(node(SPAWN[0], SPAWN[2]), nearestTrack(SPAWN[0], SPAWN[2]));
  for (const [id, plan] of Object.entries(REGION_HOSTS)) {
    const pts = [...plan.walk, hostPoint(plan, 0, ROOM.cz + ROOM.r + 2.2), hostPoint(plan, 0, APPROACH)];
    link(nearestTrack(...plan.walk[0]), node(...plan.walk[0]));
    ends[id] = along(pts);
  }
  ways = { nodes, edges, ends };
  return ways;
}

/**
 * The way from `from` [x, z] to a station of any site: joined at the nearest point of the net, then the shortest run of it. An array of
 * points, `from` first, or null for a station with no way.
 */
export function wayTo(siteId, from) {
  const { nodes, edges, ends } = net();
  const goal = ends[siteId];
  if (goal === undefined) return null;
  // The nearest point of any leg.
  let join = { d: Infinity };
  for (let a = 0; a < nodes.length; a++) for (const [b] of edges[a]) {
    if (b < a) continue;
    const [ax, az] = nodes[a], [bx, bz] = nodes[b];
    const L2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((from[0] - ax) * (bx - ax) + (from[1] - az) * (bz - az)) / L2));
    const p = [ax + (bx - ax) * t, az + (bz - az) * t];
    const d = Math.hypot(from[0] - p[0], from[1] - p[1]);
    if (d < join.d) join = { d, p, a, b };
  }
  const cost = new Float64Array(nodes.length).fill(Infinity), prev = new Int32Array(nodes.length).fill(-1), done = new Uint8Array(nodes.length);
  for (const n of [join.a, join.b]) cost[n] = Math.hypot(nodes[n][0] - join.p[0], nodes[n][1] - join.p[1]);
  for (;;) {
    let k = -1;
    for (let i = 0; i < nodes.length; i++) if (!done[i] && cost[i] < Infinity && (k < 0 || cost[i] < cost[k])) k = i;
    if (k < 0 || k === goal) break;
    done[k] = 1;
    for (const [m, d] of edges[k]) if (cost[k] + d < cost[m]) { cost[m] = cost[k] + d; prev[m] = k; }
  }
  if (cost[goal] === Infinity) return null;
  const out = [];
  for (let k = goal; k >= 0; k = prev[k]) out.push([...nodes[k]]);
  return [[from[0], from[1]], join.p, ...out.reverse()];
}

/* ------------------------------------------------------------------ the ATV's place */

/**
 * How fast it goes, m/s: on a track, off one, and backward; and how hard it pulls away, m/s². The 3D drive and the pixel map's both read
 * this. Even off a track it is twice as fast as a sprint on foot (`fps-controls.js`; `verify:pixel` holds that).
 */
export const RIDE = Object.freeze({ track: 24, off: 15, back: 8, pull: 18 });
/** Is this (`trackAt`'s answer) on a track, for a vehicle? The whole level crown counts, so clipping an edge does not slow it. */
export const onTrack = t => Boolean(t) && t.d < TRACK_CLEAR + 0.3;

/** Where a player stands on arriving: the foot of the Avalon's ramp, looking the way they walked down it (`verify:thornmere` checks both). */
export const ARRIVAL = Object.freeze({ pos: Object.freeze([-6.6, 1.6, 62.8]), lookAt: Object.freeze([-6.6, 1.6, 54]) });

/**
 * Where the ATV waits: straight ahead of the foot of the ramp, side on, its nose to the head of the tracks. It keeps clear of every guide's
 * way and of the ground the ship needs free to set down (`solveLanding`).
 */
export const ATV_PARK = Object.freeze({ x: -5.6, z: 56.3, yaw: -1.42 });

/**
 * The point of a track nearest (x, z) that can be driven to from the pad with the gates as they are (`isOpen(gate)`), at least `min` metres
 * away: where a vehicle left far behind is brought. { x, z, yaw }
 */
export function parkNear(x, z, isOpen, min = 9) {
  const open = openStretches(isOpen);
  let best = null;
  for (const { track, a, b } of open) for (let i = a; i <= b; i++) {
    const p = track.line[i];
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < min || (best && d >= best.d)) continue;
    best = { d, x: p.x, z: p.z, yaw: Math.atan2(p.tx, p.tz) };
  }
  return best;
}

/** The parts of the tracks that can be reached from the pad with the gates as they are: [{ track, a, b }], points `a` to `b`. */
export function openStretches(isOpen) {
  const out = [];
  const at = (track, p) => track.line.findIndex(q => Math.hypot(q.x - p.x, q.z - p.z) < 0.6);
  // Cut every track at its shut gates.
  const parts = TRACKS.flatMap(track => {
    const cuts = GATES.filter(g => g.track === track.id && !isOpen(g)).map(g => track.line.findIndex(p => p.s === g.s)).sort((p, q) => p - q);
    const runs = []; let a = 0;
    for (const c of cuts) { runs.push({ track, a, b: c - 3 }); a = c + 3; }
    runs.push({ track, a, b: track.line.length - 1 });
    return runs;
  });
  const reached = new Set();
  const seeds = parts.filter(p => p.a === 0 && (p.track.id === 'west' || p.track.id === 'east'));
  const queue = [...seeds]; seeds.forEach(p => reached.add(p));
  while (queue.length) {
    const run = queue.pop();
    out.push(run);
    for (const other of parts) {
      if (reached.has(other)) continue;
      // Joined where one's end lies on the other.
      const ends = [other.a === 0 && other.track.line[0], other.b === other.track.line.length - 1 && other.track.line[other.b]].filter(Boolean);
      const mine = [run.a === 0 && run.track.line[0], run.b === run.track.line.length - 1 && run.track.line[run.b]].filter(Boolean);
      const meets = ends.some(p => { const i = at(run.track, p); return i >= run.a && i <= run.b; }) || mine.some(p => { const i = at(other.track, p); return i >= other.a && i <= other.b; });
      if (meets) { reached.add(other); queue.push(other); }
    }
  }
  return out;
}
