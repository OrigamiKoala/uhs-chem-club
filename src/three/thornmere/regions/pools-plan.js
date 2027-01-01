/**
 * thornmere/regions/pools-plan.js — The Still Pools, the region of site 4, as one declaration. Pure data and arithmetic, no THREE.
 *
 * THE PLACE. Low ground, hardly a man's height over the tar, holed by pools that are the lake itself come up from below: one level, no
 * wind, no current, so flat that everything on the shore stands in them a second time, upside down. The people here use that. A sheet of
 * hot resin poured on still tar spreads until it is perfectly level, as window glass does on molten tin, and sets as a pane. The pools are
 * their casting floors: frames float on them, boats tend the frames, and the panes are cooled in a kiln, stored on edge and hoisted out.
 * Dead trees lean over the tar in pairs, each pair turned to face itself. The greatest pair stands in the middle pool and crosses high
 * over the boardwalk; with its reflection it closes a ring that is seen from every track in.
 *
 * COORDINATES. Everything here is LOCAL: [u, v] metres from the region's middle, u east and v south (the world's x and z). `map-plan.js`
 * places it. Heights are the world's.
 */

import { vnoise } from './channels-plan.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };

const LAKE = -0.35;
const BED = -1.6;
/** Land lower than this over the tar is no place to stand (`offGround` in map-plan.js). */
const SHORE = LAKE + 0.3;

/* ------------------------------------------------------------------ the pools */

/** Each pool: its middle, its radius, and `seed` for the wander of its shore. All lie at the lake's own level: the lake fills them. */
export const POOLS = Object.freeze([
  { id: 'great', u: -3, v: -7, r: 18.5, seed: 3 },
  { id: 'west', u: -45, v: -12, r: 13.5, seed: 17 },
  { id: 'east', u: 47, v: 4, r: 8.5, seed: 29 },
  { id: 'north', u: 5, v: -43.5, r: 4.4, seed: 41 },
  { id: 'reed', u: -40, v: 8.5, r: 5.0, seed: 53 }
].map(p => Object.freeze(p)));
/** How far the shore takes to come up out of the tar. Long and gentle, so reeds stand along it. */
const BANK = 5.4;
/** The shore's own shape, `t` 0 (under the tar) to 1 (up on the land): off the bed quickly, then a beach. */
const beach = (y, t) => (t <= 0 ? BED : t >= 1 ? y : t < 0.24 ? lerp(BED, LAKE - 0.04, t / 0.24) : lerp(LAKE - 0.04, y, 0.45 * (t - 0.24) / 0.76 + 0.55 * smooth(0.24, 1, t)));
/** How far (u, v) is from a pool's edge: less than 0 over its floor. The edge wanders a metre or so. */
const fromPool = (p, u, v) => {
  const du = u - p.u, dv = v - p.v, d = Math.hypot(du, dv);
  if (d > p.r + BANK + 2) return d - p.r;
  const a = Math.atan2(dv, du), k = Math.min(1, p.r / 12);
  return d - p.r - k * (0.8 * Math.sin(a * 3 + p.seed) + 0.5 * Math.sin(a * 7 + p.seed * 2) + 0.25 * Math.sin(a * 13 + p.seed));
};
/** How far (u, v) is from the nearest pool's edge. */
export const poolAway = (u, v) => Math.min(...POOLS.map(p => fromPool(p, u, v)));

/* ------------------------------------------------------------------ the stations */

/**
 * The eight rooms: [id, station key, label, builder, at, the floor's height there, looks at, plate, skin, walk from the track].
 * The seventh stands on piles over the west pool: its floor is a deck (`HOUSE`).
 */
const ROOMS = [
  ['s4-1', 's4-stereo@1', 'Station 1 - Mirror Images', 'split-trunk', [4, 43], 1.5, [6, 24], 'THM-19', 'deck', [[5.8, 27.4]]],
  ['s4-2', 's4-stereo@2', 'Station 2 - Several Centers', 'cruck-store', [-31, 27], 1.6, [-10, 31], 'THM-20', 'shelf', [[-10.4, 31.6], [-15.4, 30.2]]],
  ['s4-3', 's4-stereo@3', 'Station 3 - Rotation', 'swing-house', [36.5, 24], 1.7, [20, 14.6], 'THM-21', 'desk', [[22.4, 15.6]]],
  ['s4-4', 's4-stereo@4', 'Station 4 - Which End', 'hull-house', [24, -38], 1.5, [16.5, -22], 'THM-22', 'shelf', [[25.4, -7], [22.4, -15.4], [18.6, -23.4]]],
  ['s4-5', 's4-stereo@5', 'Station 5 - One Electron at a Time', 'pane-house', [45.5, -36.5], 1.5, [43, -19], 'THM-45', 'shelf', [[42.4, -20.6]]],
  ['s4-6', 's4-stereo@6', 'Station 6 - Two Products', 'bottle-kiln', [-15, -42.5], 1.6, [-6, -28], 'THM-23', 'deck', [[1.6, 21], [-3, 15.4], [-3, -29.2]]],
  ['s4-7', 's4-stereo@7', 'Station 7 - Which Face', 'pile-house', [-45, -12], 0.75, [-26, -7.5], 'THM-24', 'desk', [[-0.6, 22], [-12.4, 16.8], [-22.2, 8.8], [-26.4, -1.4], [-28.4, -7.6]]],
  ['s4-8', 's4-stereo@8', 'Station 8 - Alkynes and Cutting Double Bonds', 'saw-shed', [-41, -38], 1.5, [-28.6, -25], 'THM-46', 'deck', [[-0.6, 22], [-12.4, 16.8], [-22.2, 8.8], [-26.4, -1.4], [-27.4, -12], [-28.8, -22.4]]]
];
export const STATIONS = Object.freeze(ROOMS.map(([id, questId, label, structure, at, top, looks, plate, skin, walk], i) => Object.freeze({
  id, questId, label, structure, at, top, face: unit(at, looks), plate, skin, stage: i + 1, walk
})));
export const ROOM_FLAT = 10.2;
const ROOM_FADE = 13.5;
/** The house on piles: a round deck at `y`, `r` out to its edge, walls on it. */
const ON_PILES = STATIONS.find(s => s.structure === 'pile-house');
export const HOUSE = Object.freeze({ at: ON_PILES.at, r: 9.9, y: ON_PILES.top, face: ON_PILES.face });

/* ------------------------------------------------------------------ the tracks and the boardwalks */

/** Where the three tracks meet, south of the great pool, and each track's way to it, [u, v, height]. */
const MEET = [6, 24, 1.35];
export const TRACK_IN = Object.freeze([[28, 48, 0.9], [22, 38, 1.15], [15, 30, 1.3], MEET]);
export const RING_IN = Object.freeze([[-22, 53, 0.9], [-14, 41, 1.15], [-6, 30.4, 1.3], MEET]);
export const RING_OUT = Object.freeze([MEET, [15, 19, 1.35], [23, 9, 1.3], [29, -4, 1.2], [38, -15, 1.0], [53, -22, 0.9]]);

const F = HOUSE.face;
/**
 * The boardwalks: `at` the middle, `dir` along the deck, `hl` and `hw` its half length and half width, `y` the height of its two ends.
 * The long one crosses the great pool between the great pair; the short one runs out to the house on piles.
 */
export const BRIDGES = Object.freeze([
  { id: 'great', kind: 'foot', at: [-3, -7.2], dir: [0, 1], hl: 22.3, hw: 1.5, y: [0.75, 0.75] },
  { id: 'house', kind: 'foot', at: [HOUSE.at[0] + F[0] * 13.2, HOUSE.at[1] + F[1] * 13.2], dir: F, hl: 4.0, hw: 1.5, y: [HOUSE.y, 0.75] }
].map(b => Object.freeze(b)));

/** How far along and across a boardwalk a point lies. */
export const onBridge = (b, u, v) => { const du = u - b.at[0], dv = v - b.at[1]; return [du * b.dir[0] + dv * b.dir[1], -du * b.dir[1] + dv * b.dir[0]]; };

/* ------------------------------------------------------------------ the trees */

/**
 * The leaning pairs. Two trees of one kind and size, one turned half round about the upright line midway between them: [kind, u, v, the
 * way from the middle to the first (radians), half the distance between their feet, size, lean toward each other (metres a metre; less
 * than 0 leans apart)].
 */
const PAIRS = [
  ['deadB', -3, -7, 0, 11.6, 1.42, 0.4],
  ['deadA', 47.5, 3.5, 1.3, 4.8, 0.86, -0.42], ['deadB', -60, -34, 0.5, 6.2, 0.9, 0.5], ['deadA', -62, 12, 1.9, 5.4, 0.95, -0.5],
  ['deadA', 4.8, -65, 0.15, 6.4, 1.02, 0.46], ['deadB', 62, -50, 2.3, 5.6, 0.86, -0.38], ['deadA', 63, 25, 1.2, 5.8, 0.98, 0.52],
  ['deadB', 0, 68, 0.1, 6.0, 0.9, -0.44], ['deadA', -53, 42, 2.4, 5.6, 0.9, 0.48], ['deadB', -32, -58, 2.7, 5.6, 0.92, -0.4]
];
/** Living ones, on the land and out in the tar behind the rooms: [kind, u, v, size]. */
const ALIVE = [
  ['oldB', 40.6, -5.6, 0.8], ['oldA', -27.5, 42.4, 0.86], ['oldC', -27, -36.5, 0.78], ['oldB', 6.4, -31, 0.74], ['oldA', -47.5, 19.5, 0.8], ['oldC', 47, 40, 0.85],
  ['oldB', 16, 71, 0.9], ['oldA', -40, 62, 0.95], ['oldC', -70, -30, 0.95], ['oldA', -14, -72, 0.95], ['oldB', 33, -64, 0.9], ['oldC', 71, -6, 0.95], ['oldB', -72, 34, 0.9]
];
const STEM = { oldA: 1.25, oldB: 1.0, oldC: 1.5, deadA: 0.85, deadB: 1.0 };
/** Every tree of the region, as `Forest.stand` takes them but for its height: { kind, u, v, s, turn, tilt, r }, `r` the room its foot takes. */
export const TREES = Object.freeze([
  ...PAIRS.flatMap(([kind, u, v, a, half, s, lean], i) => [1, -1].map(q => ({
    kind, u: u + Math.cos(a) * half * q, v: v + Math.sin(a) * half * q, s, turn: i * 1.7 + (q > 0 ? 0 : Math.PI), tilt: [-Math.cos(a) * lean * q, -Math.sin(a) * lean * q], r: STEM[kind] * s * 1.3, great: i === 0
  }))),
  ...ALIVE.map(([kind, u, v, s], i) => ({ kind, u, v, s, turn: i * 2.4, tilt: null, r: STEM[kind] * s * 1.5, great: false }))
].map(t => Object.freeze(t)));

/* ------------------------------------------------------------------ the ground */

const angleTo = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
/** The outer shore: how far the ground reaches from the middle in the direction of (u, v). Coves run in between the rooms; past a room it is wider. */
export function rimAt(u, v) {
  const a = Math.atan2(v, u);
  let R = 54.5 + 3.6 * Math.sin(a * 5 + 0.6) + 1.8 * Math.sin(a * 11 + 2) + 0.7 * Math.sin(a * 23);
  for (const s of STATIONS) {
    if (s.structure === 'pile-house') continue;
    const need = Math.hypot(...s.at) + 17, d = angleTo(a, Math.atan2(s.at[1], s.at[0]));
    R = lerp(R, Math.max(R, need), 1 - smooth(0.27, 0.62, d));
  }
  return R;
}

/** The ground before a pool is cut into it: low, uneven underfoot, long slopes down to the lake. */
export function baseHeight(u, v) {
  const d = Math.hypot(u, v), R = rimAt(u, v);
  if (d > R) return BED;
  let h = 1.3 + (vnoise(u * 0.07 + 12, v * 0.07 + 31) - 0.5) * 0.9 + (vnoise(u * 0.29 + 5, v * 0.29 + 9) - 0.5) * 0.22;
  for (const s of STATIONS) {
    if (s.structure === 'pile-house') continue;
    const q = Math.hypot(u - s.at[0], v - s.at[1]);
    if (q < ROOM_FADE) h = lerp(s.top, h, smooth(ROOM_FLAT, ROOM_FADE, q));
  }
  return beach(h, (R - d) / 6.8);
}

/** The west pool's shore stands back from the saw shed's corner. */
const SHED = STATIONS.find(s => s.structure === 'saw-shed');
/** The pools cut into ground of height `y`. */
export function carve(u, v, y) {
  const keep = smooth(11, 14.5, Math.hypot(u - SHED.at[0], v - SHED.at[1])), whole = y;
  for (const p of POOLS) {
    if (Math.abs(u - p.u) > p.r + 7 || Math.abs(v - p.v) > p.r + 7) continue;
    const e = fromPool(p, u, v);
    if (e < BANK) y = Math.min(y, beach(y, (e + 0.6) / (BANK + 0.6)));
  }
  return lerp(whole, y, keep);
}

/** Inside the house on piles, `pad` metres in from its deck's edge. */
const inHouse = (u, v, pad = 0) => Math.hypot(u - HOUSE.at[0], v - HOUSE.at[1]) < HOUSE.r - pad;
/** The boards at (u, v), or null. */
export function deckAt(u, v) {
  if (inHouse(u, v)) return HOUSE.y;
  for (const b of BRIDGES) {
    const [a, c] = onBridge(b, u, v);
    if (Math.abs(a) > b.hl || Math.abs(c) > b.hw) continue;
    return lerp(b.y[0], b.y[1], (a + b.hl) / (2 * b.hl));
  }
  return null;
}

/** On boards over the tar a body `r` wide keeps inside the ropes. (Off the boards, the shore itself says where the ground ends.) */
export function wet(u, v, r = 0) {
  if (inHouse(u, v, 0.2 + r)) return false;
  let over = inHouse(u, v);
  for (const b of BRIDGES) {
    const [a, c] = onBridge(b, u, v);
    if (Math.abs(a) > b.hl + 0.4) continue;
    if (Math.abs(c) <= b.hw - 0.22 - r) return false;
    if (Math.abs(c) <= b.hw) over = true;
  }
  return over && carve(u, v, baseHeight(u, v)) < SHORE;
}
