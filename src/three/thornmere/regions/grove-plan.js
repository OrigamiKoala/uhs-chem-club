/**
 * thornmere/regions/grove-plan.js — The Tapped Grove, the region of site 3, as one declaration. Pure data and arithmetic, no THREE.
 *
 * THE PLACE. The one stand in Thornmere where the giants were never felled. They grow close together on a low island of dry, level ground,
 * and their crowns meet overhead. Every trunk along the ways wears iron hoops, and below the hoops the bark has been cut away in strips and
 * the wood scored, so that resin runs down the cuts into a cup. What each tree gives is carried to the vat and sorted there by what it holds:
 * the trees look alike, and what hangs from them does not. Three tracks meet at the grove's middle, beside the Elder, its oldest tree.
 *
 * COORDINATES. Everything here is LOCAL: [u, v] metres from the region's middle, u east and v south (the world's x and z). `map-plan.js`
 * places it. Heights are the world's.
 *
 * THE TREES are whole living ones, drawn with all the world's trees (`trees.js` `Forest`), so they stand whether the region is built or not:
 * `country.js` stands `TREES` once, and what the region builds (hoops, cuts, cups, floors) is fitted to them.
 */

import { vnoise } from './channels-plan.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const BED = -1.6;

/* ------------------------------------------------------------------ the stations */

const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
/** [id, station key, label, builder, at, the ground's height there, looks at, plate, skin, the way in on foot from the track] */
const ROOMS = [
  ['s3-1', 's3-groups@1', 'Station 1 - Families', 'great-vat', [30, 23], 1.75, [27.5, 1], 'THM-13', 'shelf', [[27.8, 4], [28.4, 8.5]]],
  ['s3-2', 's3-groups@2', 'Station 2 - From a Name to a Structure', 'tally-house', [52, -15.5], 1.85, [48.5, -1], 'THM-43', 'desk', [[49.1, -3.4]]],
  ['s3-3', 's3-groups@3', 'Station 3 - Carbonyls', 'four-trunks', [33, -24], 1.9, [28, -1], 'THM-14', 'deck', [[28.6, -3.5], [29.6, -8.5]]],
  ['s3-4', 's3-groups@4', 'Station 4 - Acyl Groups', 'press-house', [-11, -36], 2.0, [8, -21], 'THM-15', 'desk', [[5.2, -22.5], [0.5, -26.9]]],
  ['s3-5', 's3-groups@5', 'Station 5 - Oxidation', 'turf-house', [-38, -14], 2.1, [-15, -10], 'THM-16', 'shelf', [[-3, -5], [-13, -9.8], [-22, -11.2]]],
  ['s3-6', 's3-groups@6', 'Station 6 - Enolates', 'canvas-house', [-36, 17], 2.0, [-14, 11.5], 'THM-17', 'deck', [[-3, 5], [-12, 11.2], [-21, 13.2]]],
  ['s3-7', 's3-groups@7', 'Station 7 - More From the Next Carbon', 'leaning-roof', [53, 17], 1.8, [49, 1], 'THM-44', 'shelf', [[49.5, 3.4]]],
  ['s3-8', 's3-groups@8', 'Station 8 - Selectivity', 'bark-house', [-9, 38], 1.8, [7, 22], 'THM-18', 'desk', [[5.4, 22.6], [1.2, 27.8]]]
];
export const STATIONS = Object.freeze(ROOMS.map(([id, questId, label, structure, at, top, looks, plate, skin, walk], i) => Object.freeze({
  id, questId, label, structure, at, top, face: unit(at, looks), plate, skin, stage: i + 1, walk
})));
export const ROOM_FLAT = 10.2;
const ROOM_FADE = 13.5;
/** From the middle of a room out by the shore to the corner of its walls. */
const FLOOR = 10.6;
/** The station built so, by its builder's name. */
export const roomOf = structure => STATIONS.find(s => s.structure === structure);
/** A point of a room's own plan (x to the right of someone going in, z toward the door, from the room's middle) in the region's. */
export const inRoom = (s, x, z) => [s.at[0] + x * s.face[1] + z * s.face[0], s.at[1] - x * s.face[0] + z * s.face[1]];

/* ------------------------------------------------------------------ the works between the trees */

/** What stands on the ground between the trees: its middle, the room it needs, and which way it is turned. */
export const WORKS = Object.freeze({
  sorting: { u: 15.5, v: -10.5, r: 4.2, yaw: 0.15 },
  staves: { u: 15, v: 10.8, r: 3.4, yaw: -0.35 },
  settling: { u: -13.5, v: -20.2, r: 3.8, yaw: 0.5 },
  cart: { u: -9, v: 20.5, r: 2.7, yaw: 1.0 },
  kegs: { u: 14.5, v: 30.5, r: 2.4, yaw: 0.9 }
});

/* ------------------------------------------------------------------ the trees */

/** Each kind's stem radius above its foot, in metres, and its height (`trees.js` KINDS). */
const STEM = Object.freeze({ oldA: [1.25, 34], oldB: [1.0, 29], oldC: [1.5, 38], elder: [2.55, 47] });
/** The tracks as they run here, near enough to keep trees off them (`map-plan.js` has the curves). */
const WAYS = [[[62, 0], [30, 1], [0, 0]], [[0, 0], [10, -26], [21, -53], [28, -66]], [[0, 0], [10, 26], [20, 53], [26, 67]]];
const segD = (u, v, a, b) => { const du = b[0] - a[0], dv = b[1] - a[1], t = Math.max(0, Math.min(1, ((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv || 1))); return [Math.hypot(u - a[0] - du * t, v - a[1] - dv * t), a[0] + du * t, a[1] + dv * t]; };
const nearest = (lines, u, v) => { let b = [Infinity, 0, 0]; for (const l of lines) for (let i = 0; i < l.length - 1; i++) { const q = segD(u, v, l[i], l[i + 1]); if (q[0] < b[0]) b = q; } return b; };
const walksOf = list => list.map(s => [...s.walk, inRoom(s, 0, 9)]), WALKS = walksOf(STATIONS);
/** The two rooms that were built after the stand was: the trees in their way were taken out, and the rest stand where they always did. */
const LATE = [roomOf('tally-house'), roomOf('leaning-roof')], FIRST = STATIONS.filter(s => !LATE.includes(s)), FIRST_WALKS = walksOf(FIRST);

export const ELDER = Object.freeze({ u: -15.5, v: 0.8 }), WATCH = Object.freeze({ u: -5, v: -14.8 });
/**
 * [{ id, kind, u, v, s, tall, turn, rb, tap }]: `rb` the stem's radius, `tap` how it is worked: 0 left alone, 1 hooped and cut once, 2 twice,
 * 'elder', 'watch', 'post' (a corner of the room hung between four of them) or 'mast' (the canvas house's own).
 */
export const TREES = Object.freeze((() => {
  let n = 0x51f3; const r = () => { n = (Math.imul(n ^ (n >>> 15), 0x2c1b3c6d) + 0x9e3779b9) | 0; const t = Math.imul(n ^ (n >>> 13), 0x297a2d39); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
  const out = [], put = (kind, u, v, s, tall, tap, turn = r() * 6.283) => out.push(Object.freeze({ id: out.length, kind, u, v, s, tall, turn, rb: STEM[kind][0] * s, tap, seed: 100 + out.length * 7 }));
  put('elder', ELDER.u, ELDER.v, 1, 1, 'elder', 0.8);
  put('oldC', WATCH.u, WATCH.v, 0.92, 1, 'watch', 2.1);
  const [hung, tent] = [roomOf('four-trunks'), roomOf('canvas-house')];
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) put('oldA', ...inRoom(hung, x * 7.1, z * 7.1), 0.96, 1.06, 'post');
  put('oldC', ...inRoom(tent, 0, -9.4), 0.95, 0.96, 'mast');
  // The rest are scattered, as close as trees this size grow, off the ways, the rooms and the works.
  for (let tries = 0; tries < 6000 && out.length < 41; tries++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * 54, u = Math.cos(a) * d, v = Math.sin(a) * d, kind = ['oldA', 'oldC', 'oldB', 'oldA'][Math.floor(r() * 4)], s = 0.82 + r() * 0.3, foot = STEM[kind][0] * s * 1.75;
    const way = nearest(WAYS, u, v), walk = nearest(FIRST_WALKS, u, v);
    if (way[0] < foot + 5.6 || walk[0] < foot + 2.1) continue;
    if (FIRST.some(q => Math.hypot(u - q.at[0], v - q.at[1]) < (q.structure === 'turf-house' ? 12.4 : 11.2) + foot)) continue;
    if (Object.values(WORKS).some(q => Math.hypot(u - q.u, v - q.v) < q.r + foot + 0.4)) continue;
    if (out.some(q => Math.hypot(u - q.u, v - q.v) < 3.4 + foot + q.rb * 1.75)) continue;
    const seen = Math.min(way[0], walk[0]) - foot;
    put(kind, u, v, s, 0.92 + r() * 0.2, seen < 9 ? 2 : seen < 15 ? 1 : 0);
  }
  const late = walksOf(LATE), stays = t => !LATE.some(q => Math.hypot(t.u - q.at[0], t.v - q.at[1]) < 11.2 + t.rb * 1.75) && nearest(late, t.u, t.v)[0] > t.rb * 1.75 + 2.1;
  return out.filter(stays).map((t, id) => Object.freeze({ ...t, id }));
})());
/** Which way a tree is looked at from: the nearest point of a track or a walk. An angle, 0 east, a quarter turn south. */
export function lookedAt(t) { const a = nearest(WAYS, t.u, t.v), b = nearest(WALKS, t.u, t.v), q = a[0] < b[0] + 2 ? a : b; return Math.atan2(q[2] - t.v, q[1] - t.u); }
/** How deep a tree's drawn foot is let into the ground. */
const sunk = t => t.rb * 0.95;

/* ------------------------------------------------------------------ the ground */

/** No streams here, so no bridges: the ways lie on the ground. */
export const BRIDGES = Object.freeze([]);
export const onBridge = (b, u, v) => { const du = u - b.at[0], dv = v - b.at[1]; return [du * b.dir[0] + dv * b.dir[1], -du * b.dir[1] + dv * b.dir[0]]; };
export const deckAt = () => null;
export const carve = (u, v, y) => y;
export const wet = () => false;

/** How far the ground reaches from the middle in the direction of (u, v). */
export function rimAt(u, v) {
  const a = Math.atan2(v, u);
  let R = 59.5 + 1.7 * Math.sin(a * 3 + 2.2) + 1.2 * Math.sin(a * 5 + 0.4) + 0.7 * Math.sin(a * 11);
  // Out past the two later rooms, and back again before the gate that stands between them.
  for (const s of LATE) R = lerp(R, Math.max(R, Math.hypot(...s.at) + 14), 1 - smooth(0.13, 0.25, Math.abs(Math.atan2(Math.sin(a - Math.atan2(s.at[1], s.at[0])), Math.cos(a - Math.atan2(s.at[1], s.at[0]))))));
  return R;
}

/* The trees near a point, looked up by 8 m squares: the ground is asked for thousands of times a second. */
const CELL = 8, cells = new Map(), cellOf = (u, v) => (Math.floor(u / CELL) + 32) * 128 + Math.floor(v / CELL) + 32;
for (const t of TREES) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = cellOf(t.u + i * CELL, t.v + j * CELL); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(t); }

/** A low, level island, a little uneven, that rises round each tree's foot where its roots have lifted it. */
export function baseHeight(u, v) {
  const d = Math.hypot(u, v), R = rimAt(u, v);
  // The shore never cuts into the floor of the two rooms that stand out by it.
  let keep = 1; for (const s of LATE) keep = Math.min(keep, smooth(FLOOR, FLOOR + 3, Math.hypot(u - s.at[0], v - s.at[1])));
  if (d > R && keep === 1) return BED;
  let h = 1.85 + (vnoise(u * 0.07 + 17, v * 0.07 + 5) - 0.5) * 0.8 + (vnoise(u * 0.27 + 3, v * 0.27 + 9) - 0.5) * 0.2, up = 0;
  for (const t of cells.get(cellOf(u, v)) || []) { const q = Math.hypot(u - t.u, v - t.v) / t.rb; if (q < 5) up = Math.max(up, 0.34 * Math.min(1.5, t.rb) * (1 - smooth(1.3, 5, q))); }
  h += up;
  for (const s of STATIONS) {
    const q = Math.hypot(u - s.at[0], v - s.at[1]);
    if (q < ROOM_FADE) h = lerp(s.top, h, smooth(ROOM_FLAT, ROOM_FADE, q));
  }
  return lerp(h, BED, smooth(R - 6, R, d) * keep);
}
/** The height a tree's own zero stands at. */
export const rootOf = t => baseHeight(t.u, t.v) - sunk(t);

/** `trees.js` `Forest.stand` places, in the world's frame round (x, z). */
export const standing = (x, z) => TREES.map(t => ({ kind: t.kind, x: x + t.u, y: rootOf(t), z: z + t.v, s: t.s, tall: t.tall, turn: t.turn }));
