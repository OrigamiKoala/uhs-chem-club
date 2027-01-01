/**
 * thornmere/regions/snags-plan.js — The High Snags, the region of site 6, as one declaration. Pure data and arithmetic, no THREE.
 *
 * THE PLACE. The highest ground in Thornmere: flow upon flow of pitch, each set before the next ran over it, heaped to a hill whose top
 * stands clear of the mist. Nothing taller is near, so the lightning comes here, and every tree on it is dead: bare trunks forty metres high,
 * split, burned black below and weathered silver above. The Fifth's listeners strung wire between them, from snag to snag and down into their
 * rooms, and listen on it to the whole swamp. The three tracks climb from the lake and meet at the top, before the last room's door,
 * where the ground falls away to the south-west and everything one has driven through lies below. A fourth, the crown road, goes round behind.
 *
 * COORDINATES. Everything here is LOCAL: [u, v] metres from the region's middle, u east and v south (the world's x and z). `map-plan.js`
 * places it. Heights are the world's.
 *
 * THE GROUND is a skin stretched over what has a height of its own (the rooms' floors, the tracks, the shore, a few knolls), worked out once on
 * a grid (`skin`), and then broken into the steps of the old flows wherever no one drives or lives.
 */

import { vnoise } from './channels-plan.js';

const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = (a, b, t) => { const x = clamp01((t - a) / (b - a)); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };

const LAKE = -0.35;
const BED = -1.6;

/* ------------------------------------------------------------------ the tracks */

/** Where the three tracks meet, at the top. A fourth number marks a point on a climb: the height runs on through it without a step. */
const MEET = [-2, 0, 10.5, 1];
export const TRACK_IN = Object.freeze([[-40, 60, 0.9, 1], [-33.5, 47.5, 1.7, 1], [-28, 37, 3.1, 1], [-22, 27, 4.9, 1], [-14.5, 17, 7.1, 1], [-7.5, 8, 9.2, 1], MEET]);
export const RING_IN = Object.freeze([[-66, -28, 0.9, 1], [-53, -22, 2.0, 1], [-41, -17, 3.7, 1], [-29, -12, 5.6, 1], [-17, -7.5, 7.9, 1], [-8, -3, 9.7, 1], MEET]);
export const RING_OUT = Object.freeze([MEET, [6, 8, 9.6, 1], [14, 17, 7.9, 1], [19.5, 29, 5.6, 1], [22, 41, 3.4, 1], [24, 53, 1.7, 1], [28, 66, 0.9, 1]]);
/** The crown road: off the west track below the top, round behind the summit past three doors, and down onto the south track. */
export const CROWN = Object.freeze([[-8, -3, 9.7, 1], [-9.6, -13, 9.5, 1], [-4.5, -25, 8.9, 1], [7, -31.4, 8.4, 1], [19.5, -28.6, 8.2, 1], [26.6, -18, 8.1, 1], [25.4, -4, 8.0, 1], [20, 8, 7.9, 1], [14, 17, 7.9, 1]]);

/* ------------------------------------------------------------------ the stations */

/** The seven rooms: [id, station key, label, builder, at, the floor's height there, looks at, plate, skin, walk from the track]. */
const ROOMS = [
  ['s6-1', 's6-spectra@1', 'Station 1 - Mass Spectra', 'blasted-bole', [-40, 19.5], 3.3, [-25, 32], 'THM-31', 'deck', [[-25.4, 32.2]]],
  ['s6-2', 's6-spectra@2', 'Station 2 - Infrared Spectra', 'dug-house', [-33, -35.5], 4.4, [-36.6, -15], 'THM-32', 'shelf', [[-36.4, -15.4]]],
  ['s6-3', 's6-spectra@3', 'Station 3 - Carbon-13 NMR', 'pole-lodge', [-6.5, -44], 7.9, [-2.5, -26.6], 'THM-33', 'desk', [[-2.6, -26.8]]],
  ['s6-4', 's6-spectra@4', 'Station 4 - Proton NMR', 'horn-house', [35, -36], 7.4, [20.6, -27.6], 'THM-34', 'deck', [[21, -27.8]]],
  ['s6-5', 's6-spectra@5', 'Station 5 - Splitting', 'harp-house', [42.4, -0.5], 7.2, [25, -3.4], 'THM-35', 'shelf', [[25.6, -3.4]]],
  ['s6-6', 's6-spectra@6', 'Station 6 - Chemical Tests', 'iron-vault', [41, 27], 5.9, [20, 28.4], 'THM-48', 'desk', [[21.4, 28.3], [28, 27.9]]],
  ['s6-7', 's6-spectra@7', 'Station 7 - Combining Spectra', 'wire-loft', [10, -14], 11.1, [-2, 0], 'THM-36', 'desk', [[-1.6, -0.4]]]
];
export const STATIONS = Object.freeze(ROOMS.map(([id, questId, label, structure, at, top, looks, plate, skin, walk], i) => Object.freeze({
  id, questId, label, structure, at, top, face: unit(at, looks), plate, skin, stage: i + 1, walk
})));
export const ROOM_FLAT = 10.2;
const ROOM_FADE = 13.4;

/** No streams here, so no bridges. */
export const BRIDGES = Object.freeze([]);
export const onBridge = () => [Infinity, Infinity];

/* ------------------------------------------------------------------ the snags */

const STEM = { snagA: 1.35, snagB: 1.12, deadA: 0.85, deadB: 1.0, oldA: 1.25, oldB: 1.0, oldC: 1.5 };
/** The burned trunks: [name, kind, u, v, size, turn, lean]. The first is the great one, in the fork of the two tracks from the west. */
const BURNED = [
  ['great', 'snagA', -21.5, 7, 1.42, 0.4, [0.03, -0.02]],
  ['south', 'snagB', 1.5, 33, 1.12, 2.1, [-0.04, 0.03]],
  ['west', 'snagB', -47, -4, 1.1, 0.9, [-0.05, 0]],
  ['fork', 'snagA', -21, -25, 0.94, 3.6, [0.02, 0.05]],
  ['north', 'snagB', 12, -51, 1.2, 5.2, [0.02, -0.05]],
  ['cliff', 'snagA', 53, -22, 1.0, 1.3, [0.07, -0.02]],
  ['east', 'snagB', 33, 17, 1.14, 4.0, [0.03, 0.04]],
  ['low', 'snagA', 37, 40, 0.86, 2.7, [0.04, 0.05]],
  ['door', 'snagB', -52, 37, 0.95, 5.9, [-0.06, 0.04]],
  ['back', 'snagA', -21.5, -56, 0.84, 0.2, [-0.04, -0.06]],
  ['point', 'snagB', 2, 55.5, 0.98, 1.0, [0, 0.08]],
  ['brow', 'snagB', 20.4, -55.5, 0.86, 3.3, [0.05, -0.08]],
  ['end', 'snagB', 62, 13, 0.92, 0.6, [0.1, 0.02]]
];
/** Down by the shore the forest begins again: dead, then living, out in the tar. [kind, u, v, size] */
const SHORE = [
  ['deadB', -61, 8, 0.85], ['deadA', 48, 55, 0.95], ['deadA', 55, -52, 0.95],
  ['oldC', -22, 74, 0.72], ['oldA', 62, 44, 0.8]
];
/** Every tree of the region, as `Forest.stand` takes them but for its height: { kind, u, v, s, turn, tilt, r }, `r` the room its foot takes. */
export const TREES = Object.freeze([
  ...BURNED.map(([name, kind, u, v, s, turn, tilt]) => ({ name, kind, u, v, s, turn, tilt, r: STEM[kind] * s * 1.55, great: name === 'great' })),
  ...SHORE.map(([kind, u, v, s], i) => ({ kind, u, v, s, turn: i * 2.4, tilt: null, r: STEM[kind] * s * 1.5, great: false }))
].map(t => Object.freeze(t)));

/**
 * The listening wires: from one snag to another, or to a room (its id), and how far up each end is tied, a share of the trunk's height. The
 * great snag gathers most of them, and hands them on to the last room.
 */
export const WIRES = Object.freeze([
  ['great', 0.62, 'west', 0.66], ['great', 0.58, 'south', 0.7], ['great', 0.66, 'fork', 0.68], ['great', 0.55, 'door', 0.68], ['great', 0.68, 'south', 0.8], ['great', 0.64, 'fork', 0.62],
  ['fork', 0.66, 'north', 0.6], ['north', 0.68, 'cliff', 0.62], ['cliff', 0.56, 'east', 0.64], ['east', 0.7, 'south', 0.62], ['south', 0.56, 'low', 0.6], ['west', 0.58, 'fork', 0.58], ['fork', 0.52, 'back', 0.6], ['south', 0.5, 'point', 0.6], ['north', 0.52, 'brow', 0.6], ['east', 0.56, 'end', 0.62],
  ['great', 0.5, 's6-7'], ['fork', 0.44, 's6-7'], ['north', 0.44, 's6-7'], ['cliff', 0.48, 's6-7'], ['east', 0.46, 's6-7'], ['south', 0.44, 's6-7'],
  ['great', 0.4, 's6-1'], ['fork', 0.4, 's6-3'], ['cliff', 0.42, 's6-4'], ['east', 0.4, 's6-5'], ['west', 0.4, 's6-2']
]);

/* ------------------------------------------------------------------ the ground */

const angleTo = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
/** The outer shore: how far the ground reaches from the middle in the direction of (u, v). Tongues of old flows, and wider past a room. */
export function rimAt(u, v) {
  const a = Math.atan2(v, u);
  let R = 56 + 2.8 * Math.sin(a * 4 + 1.1) + 1.9 * Math.sin(a * 9 + 0.4) + 0.8 * Math.sin(a * 21 + 2);
  for (const s of STATIONS) {
    const need = Math.hypot(...s.at) + 16.5; if (need < 50) continue;
    R = lerp(R, Math.max(R, need), 1 - smooth(0.26, 0.6, angleTo(a, Math.atan2(s.at[1], s.at[0]))));
  }
  return R;
}
/** How high the ground stands where it breaks off to the lake: a beach to the south-west, where the tracks come in; a cliff behind. */
const brinkAt = (u, v) => { const L = Math.hypot(u, v) || 1, back = (u * 0.62 - v * 0.78) / L; return lerp(1.15, 5.2, smooth(-0.35, 0.75, back)); };

/** Knolls and hollows that are nobody's floor: [u, v, radius, height]. */
const KNOLLS = [[-21.5, 7, 4.6, 7.4], [1.5, 33, 3.4, 5.6], [33, 17, 3.4, 7.2], [53, -22, 3, 7.4], [12, -51, 3, 7.0], [37, 40, 3, 3.6], [-47, -4, 3, 3.4], [-21, -25, 3, 6.6]];
const STEP = 2, N = 75, HALF = (N - 1) / 2 * STEP;
const ROADS = [TRACK_IN, RING_IN, RING_OUT, CROWN];
/** How near (u, v) is to a road's line of points, and the height there. */
function road(u, v) {
  let best = { d: Infinity, y: 0 };
  for (const line of ROADS) for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], du = b[0] - a[0], dv = b[1] - a[1], t = clamp01(((u - a[0]) * du + (v - a[1]) * dv) / (du * du + dv * dv)), d = Math.hypot(u - a[0] - du * t, v - a[1] - dv * t);
    if (d < best.d) best = { d, y: lerp(a[2], b[2], t) };
  }
  return best;
}
let SKIN = null, FREE = null;
/** Work the skin out: what has its own height holds it, and everything between settles to the mean of its neighbours. */
function skin() {
  if (SKIN) return;
  const h = new Float64Array(N * N), held = new Uint8Array(N * N), free = new Float32Array(N * N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = i * STEP - HALF, v = j * STEP - HALF, d = Math.hypot(u, v), R = rimAt(u, v), k = j * N + i, w = road(u, v);
    h[k] = lerp(9.5, 1.2, clamp01(d / R)); let away = Math.min((w.d - 6.5) / 5, 1);
    for (const s of STATIONS) { const q = Math.hypot(u - s.at[0], v - s.at[1]); away = Math.min(away, (q - 12.5) / 4); if (q < 11.4) { h[k] = s.top; held[k] = 1; } }
    if (d > R - 2.5) { h[k] = brinkAt(u, v); held[k] = 1; }
    for (const [ku, kv, kr, ky] of KNOLLS) if (Math.hypot(u - ku, v - kv) < kr) { h[k] = ky; held[k] = 1; }
    if (w.d < 3.6) { h[k] = w.y; held[k] = 1; }
    free[k] = clamp01(away);
  }
  // Red and black in turn, each carried a little past the mean, which settles it in a few dozen passes.
  for (let pass = 0; pass < 90; pass++) for (const q of [0, 1]) for (let j = 1; j < N - 1; j++) for (let i = 1 + (j + q) % 2; i < N - 1; i += 2) { const k = j * N + i; if (!held[k]) h[k] += 1.72 * ((h[k - 1] + h[k + 1] + h[k - N] + h[k + N]) / 4 - h[k]); }
  SKIN = h; FREE = free;
}
const spline = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
const at = (F, i, j) => F[Math.max(0, Math.min(N - 1, j)) * N + Math.max(0, Math.min(N - 1, i))];

/** The shore's own shape, `t` 0 (under the tar) to 1 (up on the land). */
const bank = (y, t) => (t <= 0 ? BED : t >= 1 ? y : lerp(BED, y, 0.35 * t + 0.65 * smooth(0, 1, t)));
/** The old flows: how high one lay on another, and how much of each step is its face. */
const FLOW = 1.55;

/** The ground, without the tracks (`map-plan.js` rolls those into it). */
export function baseHeight(u, v) {
  const d = Math.hypot(u, v), R = rimAt(u, v);
  if (d > R) return BED;
  skin();
  const x = (u + HALF) / STEP, z = (v + HALF) / STEP, i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j;
  const row = q => spline(at(SKIN, i - 1, j + q), at(SKIN, i, j + q), at(SKIN, i + 1, j + q), at(SKIN, i + 2, j + q), fx);
  let h = spline(row(-1), row(0), row(1), row(2), fz);
  const free = lerp(lerp(at(FREE, i, j), at(FREE, i + 1, j), fx), lerp(at(FREE, i, j + 1), at(FREE, i + 1, j + 1), fx), fz);
  if (free > 0) {
    // Each flow ran as far as it ran: its front is a line of lobes. In places the steps have worn down to a slope.
    const run = h + (vnoise(u * 0.1 + 31, v * 0.1 + 7) - 0.5) * 2.2 + (vnoise(u * 0.33 + 3, v * 0.33 + 19) - 0.5) * 0.7, n = run / FLOW, f = n - Math.floor(n);
    const step = FLOW * (Math.floor(n) + 0.16 * f / 0.7 * (f < 0.7 ? 1 : 0) + (f < 0.7 ? 0 : lerp(0.16, 1, smooth(0.7, 0.97, f)))), worn = smooth(0.46, 0.72, vnoise(u * 0.05 + 60, v * 0.05 + 22));
    h = lerp(h, h + (step - run) * 0.92 + 0.35, free * lerp(0.95, 0.2, worn));
  }
  h += ((vnoise(u * 0.16 + 12, v * 0.16 + 31) - 0.5) * 0.5 + (vnoise(u * 0.47 + 5, v * 0.47 + 9) - 0.5) * 0.18) * (0.3 + 0.7 * free);
  for (const s of STATIONS) {
    const q = Math.hypot(u - s.at[0], v - s.at[1]);
    if (q < ROOM_FADE) h = lerp(s.top, h, smooth(ROOM_FLAT, ROOM_FADE, q));
  }
  return bank(h, (R - d) / lerp(6.4, 4.2, smooth(1.5, 5, h)));
}

/** Nothing is cut into this ground, and nothing bridges it. */
export const carve = (u, v, y) => y;
export const deckAt = () => null;
export const wet = () => false;
/** Rise over run past which nobody climbs, on foot or on wheels: the faces of the flows and the cliff behind. */
export const TOO_STEEP = 1.05;
/** Up here the wind keeps the ground bare: how much moss and grass is left at height `y` (1 all of it). */
export const greenAt = y => lerp(1, 0.14, smooth(1.2, 5.5, y));
