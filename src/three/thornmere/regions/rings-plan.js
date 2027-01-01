/**
 * thornmere/regions/rings-plan.js — The Root Rings, the region of site 5, as one declaration. Pure data and arithmetic, no THREE.
 *
 * THE PLACE. The largest trees of the swamp stood here, each on the stump of one larger still, and rotted from the middle out. What is left
 * is what they stood on: walls of root, broken but still round, one inside another. The outermost is half drowned at the shore. The middle
 * one stands on a bank of its own, with a gap wherever a track or a path goes through. The innermost still does its work: a seed took
 * on top of the last stump, its roots ran down over the wood to the ground, the wood rotted away, and the tree stands to this day on a
 * cage of its own roots, sixteen metres in the air. It is seen from every track in.
 *
 * The people here are coopers: tar goes out of Thornmere in barrels, and a root is grown bent already. They steam wood, bend it round pegs,
 * and close it into hoops, wheels and casks.
 *
 * COORDINATES. Everything here is LOCAL: [u, v] metres from the region's middle, u east and v south (the world's x and z). `map-plan.js`
 * places it. Heights are the world's.
 */

import { vnoise } from './channels-plan.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
const angleTo = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const DEG = Math.PI / 180;
const polar = (deg, r) => [Math.cos(deg * DEG) * r, Math.sin(deg * DEG) * r];

const LAKE = -0.35;
const BED = -1.6;

/* ------------------------------------------------------------------ the stations */

/** How far out five of the outer rooms stand, each at its own angle (degrees, from east toward south). */
const OUT = 44;
/** [id, station key, label, builder, at, the floor's height there, looks at, plate, skin, walk from the track]. The last is in the middle. */
const ROOMS = [
  ['s5-1', 's5-rings@1', 'Station 1 - Strain and Chairs', 'bent-house', polar(123, OUT), 1.6, [0, 0], 'THM-25', 'deck', [[1.4, 26.4], [-6.4, 23.3], [-13, 21.4], polar(123, 29.2)]],
  ['s5-2', 's5-rings@2', 'Station 2 - Aromatic Rings', 'crib-house', polar(57, OUT), 1.7, [0, 0], 'THM-26', 'shelf', [[11.6, 19.8], polar(57, 29.2)]],
  ['s5-3', 's5-rings@3', 'Station 3 - Nitrogen Bases and Extraction', 'settling-tower', [45, 2], 1.6, [30, 6.4], 'THM-47', 'deck', [[29.4, 7], [33.4, 5.4]]],
  ['s5-4', 's5-rings@4', 'Station 4 - Substitution', 'root-hall', polar(-25, OUT), 1.6, [0, 0], 'THM-27', 'desk', [[20.2, -8], polar(-25, 28.3)]],
  ['s5-5', 's5-rings@5', 'Station 5 - Directing Groups', 'wheel-house', polar(270, OUT), 1.7, [0, 0], 'THM-28', 'shelf', [[0, -21.4], polar(270, 28.3)]],
  ['s5-6', 's5-rings@6', 'Station 6 - Closing a Ring', 'great-cask', polar(205, OUT), 1.6, [0, 0], 'THM-29', 'deck', [[-19.9, -7], polar(205, 28.3)]],
  ['s5-7', 's5-rings@7', 'Station 7 - Diels–Alder', 'heart', [0, 0], 2.1, [0, 10], 'THM-30', 'desk', [[3.2, 24.6], [0.8, 19], [0, 15.6]]]
];
export const STATIONS = Object.freeze(ROOMS.map(([id, questId, label, structure, at, top, looks, plate, skin, walk], i) => Object.freeze({
  id, questId, label, structure, at, top, face: unit(at, looks), plate, skin, stage: i + 1, walk
})));
export const ROOM_FLAT = 10.2;
const ROOM_FADE = 13.5;

/* ------------------------------------------------------------------ the tracks */

/** The track from the swamp comes in from the south and ends before the heart; the ring track goes the long way round the heart to meet it. */
const MEET = [10, 20.4, 1.35];
/** Where the way on to the next region leaves the round. */
const FORK = [20.8, 4, 1.3];
export const TRACK_IN = Object.freeze([[-6, 57, 0.9], [-0.6, 46, 1.1], [-0.4, 35, 1.25], [3, 25.6, 1.35], MEET]);
export const RING_IN = Object.freeze([[-53, 22, 0.9], [-41, 16.6, 1.1], [-29.4, 10.4, 1.25], [-21.6, 1, 1.3], [-18.2, -10.8, 1.3], [-9, -19.4, 1.3], [3, -21.4, 1.3], [14, -16, 1.3], [20.2, -6.6, 1.3], FORK, [17.6, 13.4, 1.3], MEET]);
export const RING_OUT = Object.freeze([FORK, [28.6, 8.8, 1.25], [40, 15.6, 1.1], [53, 22, 0.9]]);
/** No tar is crossed here, so nothing is bridged. */
export const BRIDGES = Object.freeze([]);
export const onBridge = () => [Infinity, Infinity];
export const deckAt = () => null;
export const wet = () => false;

/* ------------------------------------------------------------------ the walls of root */

/** Where tracks and paths go through the middle and the outer wall: [degrees, metres clear to each side at the wall]. */
const GATES_MID = [[87.5, 6.4], [159, 6.6], [17, 6.6], [124.5, 6.6], [57, 5.0], [-25, 5.0], [270, 5.0], [205, 5.8]];
const GATES_OUT = [[100.4, 9.2], [157.4, 6.8], [22.6, 6.8], [126.5, 4.6], [57, 5.5], [-6, 5], [-52, 4], [-97, 3], [207, 7]];
const openings = (R, list) => list.map(([d, half]) => [((d % 360) + 360) % 360 * DEG, half / R]).sort((a, b) => a[0] - b[0]);
/** The walls' standing pieces, each an arc: { ring, R, a0, a1, tall }, angles from east toward south. */
const pieces = (ring, R, list, tall) => {
  const g = openings(R, list);
  return g.map(([a, half], i) => { const [b, next] = g[(i + 1) % g.length]; const a0 = a + half, a1 = (i + 1 === g.length ? b + Math.PI * 2 : b) - next; return { ring, R, a0, a1, tall, seed: 11 + i * 7 + ring * 101 }; }).filter(p => (p.a1 - p.a0) * R > 2.4).map(p => Object.freeze(p));
};
export const MID = 28.4, OUTER = 61;
export const WALLS = Object.freeze([...pieces(1, MID, GATES_MID, 9.4), ...pieces(2, OUTER, GATES_OUT, 8.2)]);
/** How high a piece stands at angle `a`: lower at its broken ends, uneven between. */
export const wallTop = (p, a) => {
  const run = (a - p.a0) * p.R, left = (p.a1 - a) * p.R, ends = 0.5 + 0.5 * smooth(0, 4, Math.min(run, left));
  return p.tall * ends * (0.62 + 0.55 * vnoise(run * 0.17 + p.seed, p.seed * 1.7) + 0.12 * Math.sin(run * 0.9 + p.seed));
};
/** How far (u, v) is from the middle line of the nearest standing piece. */
export function wallAway(u, v) {
  const d = Math.hypot(u, v), a = (Math.atan2(v, u) + Math.PI * 2) % (Math.PI * 2); let best = Infinity;
  for (const p of WALLS) {
    if (Math.abs(d - p.R) > 14) continue;
    const at = a < p.a0 && a + Math.PI * 2 <= p.a1 + 1 ? a + Math.PI * 2 : a, over = Math.max(p.a0 - at, at - p.a1, 0);
    best = Math.min(best, Math.hypot(d - p.R, Math.min(over, 1) * p.R));
  }
  return best;
}

/* ------------------------------------------------------------------ the trees */

/** The tree on its cage of roots: where its own foot is, over the floor under it. */
export const HEART = Object.freeze({ kind: 'oldC', s: 1.16, foot: 16.4 });
/** Living and dead, on the banks between the rooms and out in the tar beyond the last wall: [kind, degrees, metres out, size]. */
const WOOD = [
  ['oldB', 304, 48, 0.78], ['oldA', 238, 49, 0.82], ['oldB', 181, 48, 0.72], ['oldC', -4, 73, 0.9], ['oldA', 142, 51, 0.72],
  ['oldA', 78, 71, 0.95], ['oldA', 200, 72, 1.0], ['oldA', 292, 73, 0.95], ['deadB', 46, 72, 0.95]
];
const STEM = { oldA: 1.25, oldB: 1.0, oldC: 1.5, deadA: 0.85, deadB: 1.0 };
/** Every tree of the region, as `Forest.stand` takes them: { kind, u, v, s, turn, tilt, r }, `r` the room its foot takes; `y` where it does not stand on the ground. */
export const TREES = Object.freeze([
  { kind: HEART.kind, u: 0, v: 0, s: HEART.s, turn: 0.6, tilt: null, r: 0, y: STATIONS.find(s => s.structure === 'heart').top + HEART.foot },
  ...WOOD.map(([kind, deg, d, s], i) => { const [u, v] = polar(deg, d); return { kind, u, v, s, turn: i * 2.4, tilt: kind.startsWith('dead') ? [Math.sin(i) * 0.1, Math.cos(i * 1.7) * 0.1] : null, r: STEM[kind] * s * 1.5 }; })
].map(t => Object.freeze(t)));

/* ------------------------------------------------------------------ the ground */

/** Hollows where a smaller tree stood and nothing is left of it: the lake has come up into them. [u, v, radius] */
export const HOLLOWS = Object.freeze([[-13.4, 14.6, 2.2], [31, -37, 3.4], [-29, -40, 3.0], [-48, 5.4, 2.8]]);
export const hollowAway = (u, v) => Math.min(...HOLLOWS.map(([x, y, r]) => { const du = u - x, dv = v - y, a = Math.atan2(dv, du); return Math.hypot(du, dv) - r * (1 + 0.16 * Math.sin(a * 3 + x) + 0.08 * Math.sin(a * 7 + y)); }));
const beach = (y, t) => (t <= 0 ? BED : t >= 1 ? y : t < 0.24 ? lerp(BED, LAKE - 0.04, t / 0.24) : lerp(LAKE - 0.04, y, 0.45 * (t - 0.24) / 0.76 + 0.55 * smooth(0.24, 1, t)));

/** The outer shore: how far the ground reaches from the middle in the direction of (u, v). Coves run in between the rooms; past a room it is wider. */
export function rimAt(u, v) {
  const a = Math.atan2(v, u);
  let R = 56 + 2.6 * Math.sin(a * 5 + 2.1) + 1.7 * Math.sin(a * 11 + 0.4) + 0.7 * Math.sin(a * 23);
  for (const s of STATIONS) {
    const far = Math.hypot(...s.at); if (far < 20) continue;
    R = lerp(R, Math.max(R, far + 17), 1 - smooth(0.27, 0.62, angleTo(a, Math.atan2(s.at[1], s.at[0]))));
  }
  return R;
}

/** The ground: level enough to drive on inside the walls, heaped up along the foot of each. */
export function baseHeight(u, v) {
  const d = Math.hypot(u, v), R = rimAt(u, v);
  if (d > R) return BED;
  let h = 1.3 + (vnoise(u * 0.07 + 40, v * 0.07 + 11) - 0.5) * 0.8 + (vnoise(u * 0.27 + 5, v * 0.27 + 9) - 0.5) * 0.24;
  const w = wallAway(u, v);
  if (w < 7) h += 0.75 * Math.exp(-((w / 2.7) ** 2)) * (0.7 + 0.6 * vnoise(u * 0.4, v * 0.4));
  for (const s of STATIONS) {
    const q = Math.hypot(u - s.at[0], v - s.at[1]);
    if (q < ROOM_FADE) h = lerp(s.top, h, smooth(ROOM_FLAT, ROOM_FADE, q));
  }
  return beach(h, (R - d) / 6.8);
}
/** The hollows cut into ground of height `y`. */
export function carve(u, v, y) {
  const e = hollowAway(u, v);
  return e < 3.4 ? Math.min(y, beach(y, (e + 0.6) / 4)) : y;
}
