/**
 * thornmere/regions/mire-plan.js — The Green Mire, the region of site 7, as one declaration. Pure data and arithmetic, no THREE.
 *
 * THE PLACE. The swamp's biggest trees came down here in one storm, across one another, and nothing was ever cleared. The tar has skinned over
 * and moss has crept out on it, so the ground is low, soft and green from shore to shore, heaped where the moss is thick and open in round black
 * pools where it has not met yet. It is the one part of Thornmere where things grow, and what they grow on is what fell: a row of young trees
 * stands along the back of the greatest trunk, with their roots down both its sides. That trunk went over with its roots, which hold one end
 * nine metres in the air; the other end lies on the next trunk, and the track from the swamp goes underneath.
 *
 * The people here gather and grow: moss to dry, fungus from sown logs, thread to spin. They build with whatever lies or grows nearest.
 *
 * COORDINATES. Everything here is LOCAL: [u, v] metres from the region's middle, u east and v south (the world's x and z). `map-plan.js`
 * places it. Heights are the world's.
 */

import { vnoise } from './channels-plan.js';

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
const angleTo = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

const LAKE = -0.35;
const BED = -1.6;

/* ------------------------------------------------------------------ the stations */

/** The seven rooms: [id, station key, label, builder, at, the floor's height there, looks at, plate, skin, walk from the track]. */
const ROOMS = [
  ['s7-1', 's7-biochem@1', 'Station 1 - Amino Acids', 'moss-dome', [-31, -37], 1.25, [-13.5, -40], 'THM-37', 'deck', [[-14.6, -39.6]]],
  ['s7-2', 's7-biochem@2', 'Station 2 - Peptides and Proteins', 'root-lean', [16, -42.5], 1.3, [10, -17], 'THM-38', 'shelf', [[10.4, -18.6]]],
  ['s7-3', 's7-biochem@3', 'Station 3 - Sugars', 'shelf-house', [47.5, -12.5], 1.25, [27, -6], 'THM-39', 'desk', [[28.8, -6.6]]],
  ['s7-4', 's7-biochem@4', 'Station 4 - Fats and Membranes', 'log-hall', [35, 32.5], 1.3, [21, 18], 'THM-40', 'deck', [[22, 19]]],
  ['s7-5', 's7-biochem@5', 'Station 5 - Enzyme Mechanisms', 'spawn-house', [0, 44.5], 1.25, [0.5, 21], 'THM-41', 'shelf', [[0.5, 22.6]]],
  ['s7-6', 's7-biochem@6', 'Station 6 - DNA and RNA', 'weaver-lodge', [8, 2], 1.35, [-14, 9.6], 'THM-42', 'desk', [[-12.6, 9.2]]],
  ['s7-7', 's7-biochem@7', 'Station 7 - Polymers', 'pleated-house', [54.2, 20], 1.25, [37, 13.6], 'THM-49', 'deck', [[28.2, 8.6], [36.6, 13.5]]]
];
export const STATIONS = Object.freeze(ROOMS.map(([id, questId, label, structure, at, top, looks, plate, skin, walk], i) => Object.freeze({
  id, questId, label, structure, at, top, face: unit(at, looks), plate, skin, stage: i + 1, walk
})));
export const ROOM_FLAT = 10.2;
/** From here up, metres over the floor's cover, the outside of a roof keeps the sun (`cover.js` `skin`): these roofs come down low over round rooms. */
export const ROOF_SKIN = 3.2;
const ROOM_FADE = 13.5;

/* ------------------------------------------------------------------ the tracks */

/** The track from the swamp goes under the great trunk and round the lodge by the south, the ring track round it by the north; they meet on its far side. */
const MEET = [29, 2, 1.0];
export const TRACK_IN = Object.freeze([[-60, 0, 0.9], [-47, -1.4, 0.95], [-34, 0, 1.0], [-23, 3.6, 1.0], [-14, 11.6, 1.0], [-4, 18.8, 1.0], [8, 21.8, 1.0], [18.6, 19.6, 1.0], [26.4, 12, 1.0], MEET]);
export const RING_IN = Object.freeze([[-21, -53, 0.9], [-13.4, -40, 0.95], [-7.4, -28, 1.0], [0.6, -19.8, 1.0], [10.4, -17.6, 1.0], [20, -14.4, 1.0], [26.6, -7, 1.0], MEET]);
/** No tar is crossed here, so nothing is bridged. */
export const BRIDGES = Object.freeze([]);
export const onBridge = () => [Infinity, Infinity];
export const deckAt = () => null;
export const wet = () => false;

/* ------------------------------------------------------------------ what fell */

/**
 * The great trunks: { id, a, b: [u, v, height of its middle line] at the root and at the broken end, ra, rb: radius there, bend: metres its middle
 * lies off the straight line, plate: how wide its roots stand up at the end `a` (0: none left) }. Where two cross, the second lies on the first.
 */
const FALLEN = [
  ['nurse', [-37.6, 19.4, 9.7], [-31, -21, 5.75], 2.75, 1.65, 0.9, 9.2],
  ['bearer', [-48, -16.6, 2.5], [-16.6, -11.6, 2.0], 2.45, 1.9, -0.7, 0],
  ['south', [13.8, 57, 2.3], [14, 36, 1.9], 2.25, 1.75, 0.6, 0],
  ['over-south', [23.4, 54, 2.6], [10.6, 35.8, 5.9], 1.55, 1.1, 0.4, 0],
  ['north', [40.6, -38.4, 2.4], [26.8, -23.2, 1.9], 2.35, 1.75, -0.6, 0],
  ['over-north', [53.4, -32, 2.4], [31.4, -31.6, 6.1], 1.5, 1.0, 0.3, 0],
  ['east', [59.4, 5.6, 2.1], [40.8, 9.8, 1.8], 2.05, 1.6, 0.5, 0],
  ['west', [-33.4, 44, 2.2], [-15, 28.8, 1.85], 2.2, 1.7, 0.6, 0],
  ['over-west', [-33.8, 31, 2.5], [-18, 42.6, 7.6], 1.5, 1.05, -0.3, 0]
];
export const GIANTS = Object.freeze(FALLEN.map(([id, a, b, ra, rb, bend, plate], i) => Object.freeze({ id, a, b, ra, rb, bend, plate, seed: 21 + i * 13, L: Math.hypot(b[0] - a[0], b[1] - a[1]) })));
/** The middle line of trunk `g` at `t` (0 at the root, 1 at the broken end): [u, v, y, radius]. */
export function along(g, t) {
  const nx = -(g.b[1] - g.a[1]) / g.L, nz = (g.b[0] - g.a[0]) / g.L, off = Math.sin(t * Math.PI) * g.bend;
  return [lerp(g.a[0], g.b[0], t) + nx * off, lerp(g.a[1], g.b[1], t) + nz * off, lerp(g.a[2], g.b[2], t), lerp(g.ra, g.rb, t)];
}
/** How far (u, v) is from the side of the nearest trunk that lies low enough to stop a body there. */
export function trunkAway(u, v, low = 3) {
  let best = Infinity;
  for (const g of GIANTS) {
    if (Math.hypot(u - (g.a[0] + g.b[0]) / 2, v - (g.a[1] + g.b[1]) / 2) > g.L / 2 + 16) continue;
    for (let i = 0, n = Math.ceil(g.L / 1.5); i <= n; i++) { const [x, z, y, r] = along(g, i / n); if (y - r < low) best = Math.min(best, Math.hypot(u - x, v - z) - r); }
  }
  return best;
}

/* ------------------------------------------------------------------ the trees */

/** What took root on the great trunk after it fell: [t along it, size, kind]. They stand on its back. */
export const NURSED = Object.freeze([[0.1, 0.42, 'oldB'], [0.235, 0.5, 'oldA'], [0.36, 0.36, 'oldB'], [0.5, 0.47, 'oldA'], [0.62, 0.34, 'oldB'], [0.735, 0.43, 'oldB'], [0.88, 0.32, 'oldA']]);
/** Living and dead, between the rooms and out in the tar: [kind, u, v, size]. */
const WOOD = [
  ['oldA', -48, 31, 0.8], ['oldB', -12, -56, 0.78], ['oldC', 70, 24, 0.9], ['oldB', 2, -31.6, 0.46], ['oldA', -23, -22.6, 0.44]
];
const STEM = { oldA: 1.25, oldB: 1.0, oldC: 1.5, deadA: 0.85, deadB: 1.0 };
/** Every tree of the region, as `Forest.stand` takes them: { kind, u, v, s, turn, tilt, r }, `r` the room its foot takes; `y` where it does not stand on the ground. */
export const TREES = Object.freeze([
  ...NURSED.map(([t, s, kind], i) => { const [u, v, y, r] = along(GIANTS[0], t); return { kind, u, v, s, turn: i * 1.9, tilt: [Math.sin(i * 2.3) * 0.07, Math.cos(i * 1.3) * 0.05], r: 0, y: y + r - 0.12 }; }),
  ...WOOD.map(([kind, u, v, s], i) => ({ kind, u, v, s, turn: i * 2.4, tilt: kind.startsWith('dead') ? [Math.sin(i) * 0.1, Math.cos(i * 1.7) * 0.1] : null, r: STEM[kind] * s * 1.5 }))
].map(t => Object.freeze(t)));

/* ------------------------------------------------------------------ the ground */

/** Where the moss has not met yet and the tar lies open: [u, v, radius]. The second is the pit the great trunk's roots came out of. */
export const POOLS = Object.freeze([
  [-49, 10.6, 3.0], [-39.4, 29.4, 3.5], [-11, -7, 3.6], [35, -46.5, 3.0], [42.6, 3.6, 2.5], [-17.5, 52, 2.9], [-3.6, -45, 3.4], [-21, 22.6, 3.0], [-53, -24.6, 3.2]
]);
export const poolAway = (u, v) => Math.min(...POOLS.map(([x, y, r]) => { const du = u - x, dv = v - y, a = Math.atan2(dv, du); return Math.hypot(du, dv) - r * (1 + 0.15 * Math.sin(a * 2 + x) + 0.1 * Math.sin(a * 5 + y)); }));
const beach = (y, t) => (t <= 0 ? BED : t >= 1 ? y : t < 0.24 ? lerp(BED, LAKE - 0.04, t / 0.24) : lerp(LAKE - 0.04, y, 0.45 * (t - 0.24) / 0.76 + 0.55 * smooth(0.24, 1, t)));

/** The outer shore: how far the ground reaches from the middle in the direction of (u, v). Past a room, and past a trunk's end, it is wider. */
export function rimAt(u, v) {
  const a = Math.atan2(v, u);
  let R = 55.5 + 3.4 * Math.sin(a * 4 + 0.7) + 1.8 * Math.sin(a * 9 + 1.4) + 0.7 * Math.sin(a * 21);
  for (const s of STATIONS) {
    const far = Math.hypot(...s.at); if (far < 20) continue;
    R = lerp(R, Math.max(R, far + 17), 1 - smooth(0.27, 0.6, angleTo(a, Math.atan2(s.at[1], s.at[0]))));
  }
  return R;
}
/** The heaps the moss makes, 0 to 1: round on top, meeting in creases. */
const heaps = (u, v) => { const n = Math.abs(2 * vnoise(u * 0.34 + 7, v * 0.34 + 3) - 1), m = Math.abs(2 * vnoise(u * 0.83 + 31, v * 0.83 + 19) - 1); return smooth(0, 0.6, n) * 0.7 + smooth(0, 0.6, m) * 0.3; };

/** The ground: low and level, heaped with moss, higher along the foot of what lies on it. */
export function baseHeight(u, v) {
  const d = Math.hypot(u, v), R = rimAt(u, v);
  if (d > R) return BED;
  let h = 0.62 + (vnoise(u * 0.06 + 20, v * 0.06 + 71) - 0.5) * 0.7 + heaps(u, v) * 0.5;
  const w = trunkAway(u, v, 1.6);
  if (w < 6) h += 0.5 * Math.exp(-((Math.max(0, w) / 2.2) ** 2));
  for (const s of STATIONS) {
    const q = Math.hypot(u - s.at[0], v - s.at[1]);
    if (q < ROOM_FADE) h = lerp(s.top, h, smooth(ROOM_FLAT, ROOM_FADE, q));
  }
  return beach(h, (R - d) / 6.8);
}
/** The pools cut into ground of height `y`: a lip of moss, then black. */
export function carve(u, v, y) {
  const e = poolAway(u, v);
  return e < 2.6 ? Math.min(y, beach(y, (e + 0.6) / 3.2)) : y;
}

/** How much more moss grows here than elsewhere in the swamp; it thins out at the shore. */
export const lushAt = (u, v) => 0.2 * (1 - smooth(56, 70, Math.hypot(u, v)));

/* ------------------------------------------------------------------ what grows on what fell */

/** Ferns and grass on the backs of the trunks: [{ u, v, y, kind, s, turn }], the same every time. `undergrowth.js` draws them with its own. */
const perches = (() => {
  const out = [];
  GIANTS.forEach((g, gi) => {
    const n = Math.round(g.L * (g.id === 'nurse' ? 4.2 : 3.2));
    for (let i = 0; i < n; i++) {
      const q = k => { const v = Math.sin((i + 1) * 12.9898 * k + gi * 7.7) * 43758.5453; return v - Math.floor(v); };
      const t = 0.02 + 0.95 * (i + q(1)) / n, [u, v, y, r] = along(g, t), side = (q(2) - 0.5) * 1.7, across = Math.sin(side) * r * 1.02, nx = -(g.b[1] - g.a[1]) / g.L, nz = (g.b[0] - g.a[0]) / g.L;
      if (vnoise(t * g.L * 0.4 + gi * 9, 3.3) < 0.36) continue;
      const kind = q(3) < 0.34 ? 'ferns' : 'grass';
      out.push({ u: u + nx * across, v: v + nz * across, y: y + Math.cos(side) * r * 1.02 + 0.1, kind, s: kind === 'ferns' ? 0.9 + q(4) * 1.1 : 1.2 + q(4) * 1.3, turn: q(5) * 6.28, sx: -nx * Math.sin(side) * 1.2, sz: -nz * Math.sin(side) * 1.2 });
    }
  });
  return out;
})();
/** Those of them in the square `size` metres wide with its corner at (u, v). */
export const perchedIn = (u, v, size) => perches.filter(p => p.u >= u && p.u < u + size && p.v >= v && p.v < v + size);
