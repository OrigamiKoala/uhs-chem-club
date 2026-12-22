/**
 * thornmere/regions/channels-plan.js — The Channels, the region of site 2, as one declaration. Pure data and arithmetic, no THREE.
 *
 * THE PLACE. Everywhere else in the swamp the tar lies still. Here it moves: a pond of it stands behind a great timber sluice on the high
 * south-west side, and three slow streams run down from the pond between steep banks of hardened pitch, held back every so often by a
 * smaller sluice, until they reach the lake. The banks between the streams are the walk. Log bridges carry the track over two of the
 * streams and narrow footbridges carry people over the third and to the far banks.
 *
 * COORDINATES. Everything here is LOCAL: [u, v] metres from the region's middle, u east and v south (the world's x and z). `map-plan.js`
 * places it. Heights are the world's.
 */

const smooth = (a, b, t) => { const x = Math.max(0, Math.min(1, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;

/** Value noise, 0 to 1, smooth over about a metre of `p`. */
function hash(i, j) { let n = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
export function vnoise(x, y) {
  const i = Math.floor(x), j = Math.floor(y); const fx = x - i, fy = y - j;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return lerp(lerp(hash(i, j), hash(i + 1, j), sx), lerp(hash(i, j + 1), hash(i + 1, j + 1), sx), sy);
}

const LAKE = -0.35;
const BED = -1.6;

/** The pond behind the head sluice. */
export const POND = Object.freeze({ u: -28, v: 37, r: 8.5, level: 5.6 });

/**
 * The streams. `pts` is the middle line; `half` half its width at the tar; `reaches` the tar's level from each distance along it (m) on:
 * between two reaches stands a sluice. The last reach is the lake's own level, so there the lake itself fills the cut.
 */
const STREAMS_RAW = [
  { id: 'A', half: 3.2, pts: [[-28, 37], [-20.5, 29], [-12, 22], [2, 10], [5, 0], [5.6, -10], [6, -22], [5, -34], [6, -48], [9, -66]],
    sluices: [[-20.5, 29, 5.6, 2.4], [4.3, 2.4, 2.4, 1.0], [5.6, -42, 1.0, LAKE]] },
  { id: 'B', half: 3.0, pts: [[-28, 37], [-33.5, 28.5], [-36, 14], [-35.4, -4], [-36, -20], [-38, -38], [-44, -66]],
    sluices: [[-33.5, 28.5, 5.6, 3.4], [-35.9, -17, 3.4, 1.2], [-39, -43, 1.2, LAKE]] },
  { id: 'C', half: 3.0, pts: [[-12, 22], [-2, 27], [10, 30], [26, 28], [38.5, 15], [42, -3], [38.5, -21], [36.5, -38], [40, -66]],
    sluices: [[41.6, 3, 2.4, 0.8], [37, -44, 0.8, LAKE]], from: 2.4 }
];

/** A polyline smoothed (Catmull-Rom) and cut into steps of about a metre: [{ u, v, s }]. */
function dense(pts, step = 1) {
  const out = [];
  let s = 0;
  const P = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = q => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3);
      const u = f(0), v = f(1);
      const last = out[out.length - 1];
      if (last) s += Math.hypot(u - last.u, v - last.v);
      out.push({ u, v, s });
    }
  }
  return out;
}

const nearestOn = (line, u, v) => {
  let best = { d: Infinity, s: 0, i: 0 };
  for (let i = 0; i < line.length - 1; i++) {
    const a = line[i], b = line[i + 1];
    const du = b.u - a.u, dv = b.v - a.v;
    const t = Math.max(0, Math.min(1, ((u - a.u) * du + (v - a.v) * dv) / (du * du + dv * dv || 1)));
    const d = Math.hypot(u - a.u - du * t, v - a.v - dv * t);
    if (d < best.d) best = { d, s: a.s + (b.s - a.s) * t, i };
  }
  return best;
};

export const STREAMS = Object.freeze(STREAMS_RAW.map(raw => {
  const line = dense(raw.pts);
  const sluices = raw.sluices.map(([u, v, above, below], i) => {
    const at = nearestOn(line, u, v);
    const a = line[at.i], b = line[Math.min(line.length - 1, at.i + 1)];
    const L = Math.hypot(b.u - a.u, b.v - a.v) || 1;
    // `dir` points down the stream.
    return Object.freeze({ id: `${raw.id}${i}`, u: a.u, v: a.v, s: a.s, above, below, half: raw.half, dir: [(b.u - a.u) / L, (b.v - a.v) / L], head: raw.id === 'A' && i === 0 });
  });
  return Object.freeze({ id: raw.id, half: raw.half, line, length: line[line.length - 1].s, sluices });
}));

/** The tar's level in a stream `s` metres along it. */
export function levelAt(stream, s) {
  let level = stream.sluices[0].above;
  for (const q of stream.sluices) if (s >= q.s) level = q.below;
  return level;
}

/* A grid of the streams' points, so a height is a look at the few near it. */
const CELL = 8;
const streamGrid = new Map();
STREAMS.forEach((st, k) => st.line.forEach((p, i) => {
  if (i === st.line.length - 1) return;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
    const key = (Math.floor(p.u / CELL) + a + 64) * 256 + Math.floor(p.v / CELL) + b + 64;
    let l = streamGrid.get(key);
    if (!l) streamGrid.set(key, l = [new Set(), new Set(), new Set()]);
    l[k].add(i);
  }
}));

/*
 * The walk, the wheels and the ground ask this thousands of times a second, so each metre of ground remembers which few pieces of a
 * stream can be the nearest to anything on it: those no further from its middle than the nearest one and its own diagonal.
 */
const nearCells = new Map();
const segAway = (st, i, u, v) => { const a = st.line[i], b = st.line[i + 1], du = b.u - a.u, dv = b.v - a.v, t = Math.max(0, Math.min(1, ((u - a.u) * du + (v - a.v) * dv) / (du * du + dv * dv || 1))); return Math.hypot(u - a.u - du * t, v - a.v - dv * t); };
function nearCell(iu, iv, key) {
  const u = iu + 0.5, v = iv + 0.5;
  const l = streamGrid.get((Math.floor(u / CELL) + 64) * 256 + Math.floor(v / CELL) + 64);
  const cell = l ? l.map((set, k) => { const all = [...set].map(i => [i, segAway(STREAMS[k], i, u, v)]), min = Math.min(...all.map(q => q[1])); return all.filter(q => q[1] <= min + 1.42).map(q => q[0]); }) : null;
  nearCells.set(key, cell);
  return cell;
}

/** For each stream within reach of (u, v): how far its middle line is and the tar's level there. */
export function streamsNear(u, v) {
  const iu = Math.floor(u), iv = Math.floor(v), key = (iu + 1024) * 4096 + iv + 1024;
  let l = nearCells.get(key);
  if (l === undefined) l = nearCell(iu, iv, key);
  if (!l) return [];
  const out = [];
  for (let k = 0; k < STREAMS.length; k++) {
    if (!l[k].length) continue;
    const st = STREAMS[k];
    let d = Infinity, s = 0;
    for (const i of l[k]) {
      const a = st.line[i], b = st.line[i + 1];
      const du = b.u - a.u, dv = b.v - a.v;
      const t = Math.max(0, Math.min(1, ((u - a.u) * du + (v - a.v) * dv) / (du * du + dv * dv || 1)));
      const dd = Math.hypot(u - a.u - du * t, v - a.v - dv * t);
      if (dd < d) { d = dd; s = a.s + (b.s - a.s) * t; }
    }
    out.push({ stream: st, d, s, level: levelAt(st, s) });
  }
  return out;
}

/* ------------------------------------------------------------------ the stations */

const unit = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
/**
 * The six rooms: where each stands (`at`, its middle), the ground's height there, where its door looks, and the way in on foot from the
 * track (`walk`, first point beside the track). [id, station key, label, builder, at, top, looks at, plate, skin, walk]
 */
const ROOMS = [
  ['s2-1', 's2-nucleophiles@1', 'Station 1 - Partners', 'log-crib', [20.5, -34], 2.8, [27, -13], 'THM-07', 'deck', [[27, -14.5], [24.5, -20]]],
  ['s2-2', 's2-nucleophiles@2', 'Station 2 - One Step', 'skimmers-shed', [-9.5, -27], 3.7, [-9, -5], 'THM-08', 'shelf', [[-9, -5.5], [-9.2, -12]]],
  ['s2-3', 's2-nucleophiles@3', 'Station 3 - Leaving Groups', 'winding-house', [-16, 7], 5.0, [-11, -9], 'THM-09', 'desk', [[-11.6, -6.5]]],
  ['s2-4', 's2-nucleophiles@4', 'Station 4 - Two Steps', 'bank-gallery', [-51, -3], 5.8, [-35, -6], 'THM-10', 'shelf', [[-23, -8], [-30, -6], [-40.6, -6]]],
  ['s2-5', 's2-nucleophiles@5', 'Station 5 - Elimination', 'wheelhouse', [2, 45], 6.0, [8, 31], 'THM-11', 'deck', [[-7, -4], [-6, 6], [-5.4, 8.4], [2.4, 17.6], [10, 20.5], [13.2, 23.4], [14.8, 35.6], [10, 36.5]]],
  ['s2-6', 's2-nucleophiles@6', 'Station 6 - Competition', 'flanker-bowl', [22, 9], 4.3, [18, -8], 'THM-12', 'desk', [[18, -7.5]]]
];
export const STATIONS = Object.freeze(ROOMS.map(([id, questId, label, structure, at, top, looks, plate, skin, walk], i) => Object.freeze({
  id, questId, label, structure, at, top, face: unit(at, looks), plate, skin, stage: i + 1, walk
})));
/** The ground is level this far round a room's middle, and back to the bank's own shape this far out. */
export const ROOM_FLAT = 10.2;
const ROOM_FADE = 13.5;

/* ------------------------------------------------------------------ the track and the bridges */

/** The track through the region, [u, v, height]: in from the pad's side (east), over two streams, out to the north. */
export const TRACK = Object.freeze([[49, -31, 1.5], [38.5, -21.5, 2.7], [28, -14, 3.3], [17, -8, 3.9], [5.3, -5.2, 4.2], [-8, -4.6, 4.5], [-18, -10.5, 4.4], [-23.5, -24, 3.9], [-24, -40, 2.9], [-23.5, -53.5, 1.6]]);

/**
 * The bridges: `at` the middle, `dir` along the deck, `hl` and `hw` its half length and half width. The track's bridges carry the
 * track's own height; a footbridge runs level-headed from bank to bank (`y`: its two ends).
 */
export const BRIDGES = Object.freeze([
  { id: 'track-C', kind: 'track', at: [38.6, -21.6], dir: unit([44, -26.4], [33, -17.6]), hl: 8.2, hw: 4.7 },
  { id: 'track-A', kind: 'track', at: [5.4, -5.2], dir: unit([12, -6.3], [-1, -4.8]), hl: 7.4, hw: 4.3 },
  { id: 'foot-A', kind: 'foot', at: [-1.5, 13], dir: unit([-5.5, 8.3], [2.5, 17.7]), hl: 6.2, hw: 1.5, y: [4.7, 4.7] },
  { id: 'foot-C', kind: 'foot', at: [14, 29.5], dir: unit([13.2, 23.3], [14.8, 35.7]), hl: 6.2, hw: 1.5, y: [5.05, 5.75] },
  { id: 'foot-B', kind: 'foot', at: [-35.5, -6], dir: [-1, 0], hl: 6.0, hw: 1.5, y: [4.85, 5.65] }
].map(b => Object.freeze(b)));

/** How far along and across a bridge a point lies. */
export const onBridge = (b, u, v) => { const du = u - b.at[0], dv = v - b.at[1]; return [du * b.dir[0] + dv * b.dir[1], -du * b.dir[1] + dv * b.dir[0]]; };

/* ------------------------------------------------------------------ the ground */

/** The rim of the banks: how far the ground reaches from the middle in the direction of (u, v). */
export function rimAt(u, v) {
  const a = Math.atan2(v, u);
  const west = Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI));
  return 58.5 + 2.2 * Math.sin(a * 3 + 1) + 1.3 * Math.sin(a * 7 + 2) + 9 * Math.exp(-((west / 0.36) ** 2)) + 3 * Math.exp(-(((a - 1.52) / 0.4) ** 2));
}

/** The banks before anything is cut into them: a slope rising to the pond, uneven underfoot. */
export function baseHeight(u, v) {
  const d = Math.hypot(u, v);
  const R = rimAt(u, v);
  if (d > R) return BED;
  let h = 4.6 + 0.045 * (u * -0.573 + v * 0.82);
  h += (vnoise(u * 0.09 + 40, v * 0.09 + 11) - 0.5) * 0.7 + (vnoise(u * 0.31 + 7, v * 0.31 + 3) - 0.5) * 0.16;
  for (const s of STATIONS) {
    const q = Math.hypot(u - s.at[0], v - s.at[1]);
    if (q < ROOM_FADE) h = lerp(s.top, h, smooth(ROOM_FLAT, ROOM_FADE, q));
  }
  // The dam: the bank round the pond stands a little over the tar it holds.
  const p = Math.hypot(u - POND.u, v - POND.v);
  h = Math.max(h, lerp(POND.level + 0.9, h, smooth(POND.r + 1.5, POND.r + 8, p)));
  return lerp(h, BED, smooth(R - 5.5, R, d));
}

const BANK = 2.1;
/** The streams and the pond cut into ground of height `y`. */
export function carve(u, v, y) {
  for (const { stream, d, level } of streamsNear(u, v)) {
    if (d < stream.half + BANK) y = Math.min(y, lerp(level - 1.1, y, smooth(stream.half - 0.5, stream.half + BANK, d)));
  }
  const p = Math.hypot(u - POND.u, v - POND.v);
  if (p < POND.r + BANK) y = Math.min(y, lerp(POND.level - 1.2, y, smooth(POND.r - 0.5, POND.r + BANK, p)));
  return y;
}

/** The deck of a bridge at (u, v), or null; `trackY` is the track's own height there. */
export function deckAt(u, v, trackY) {
  for (const b of BRIDGES) {
    const [a, c] = onBridge(b, u, v);
    if (Math.abs(a) > b.hl || Math.abs(c) > b.hw) continue;
    return b.kind === 'track' ? trackY : lerp(b.y[0], b.y[1], (a + b.hl) / (2 * b.hl));
  }
  return null;
}

/** A body `r` wide keeps off the streams and their banks, except on a bridge (inside its rails). */
export function wet(u, v, r = 0) {
  for (const b of BRIDGES) {
    const [a, c] = onBridge(b, u, v);
    if (Math.abs(a) <= b.hl + 0.4 && Math.abs(c) <= b.hw - 0.22 - r) return false;
  }
  if (Math.hypot(u - POND.u, v - POND.v) < POND.r + BANK - 0.7 + r) return true;
  return streamsNear(u, v).some(q => q.d < q.stream.half + BANK - 0.7 + r);
}
