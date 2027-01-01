/**
 * build.js — every shape on the landing page, worked out in code: the Avalon (the ship of the 3D worlds, part for part: both are built from
 * src/shared/avalon-shape.js, in the same metres: +z the bow, -x the port side), the person, and the places the shards build.
 */
import { AIRLOCK_HATCH } from '../three/ship-rooms.js';
import { avalonParts, hullRing, KEYS, NAC, OUT_X } from '../shared/avalon-shape.js';
import { M4, add3, sub3, mix3, cross, dot, norm, len, clamp, mix, smooth, rng } from './gl.js';

const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];

/* ------------------------------------------------------------ solid things: triangles with a colour, a part and a middle */

/** Floats to a corner: place 3, facing 3, colour 3 + glow 1, part 1, middle of its triangle 3. */
export const SOLID_STRIDE = 14;

class Solid {
  constructor() { this.v = []; this.part = 0; }
  tri(a, b, c, col, glow = 0, na, nb, nc) {
    const n = na ? null : norm(cross(sub3(b, a), sub3(c, a))), m = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3];
    for (const [p, q] of [[a, na], [b, nb], [c, nc]]) this.v.push(...p, ...(q || n), ...col, glow, this.part, ...m);
  }
  quad(a, b, c, d, col, glow) { this.tri(a, b, c, col, glow); this.tri(a, c, d, col, glow); }
  /** Cut into about `s`-sized pieces, so it can burst into many. */
  sheet(a, b, c, d, col, s = 1.4) {
    const nu = Math.max(1, Math.round(Math.max(len(sub3(b, a)), len(sub3(c, d))) / s)), nv = Math.max(1, Math.round(Math.max(len(sub3(d, a)), len(sub3(c, b))) / s));
    const at = (u, v) => mix3(mix3(a, b, u), mix3(d, c, u), v);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) this.quad(at(i / nu, j / nv), at((i + 1) / nu, j / nv), at((i + 1) / nu, (j + 1) / nv), at(i / nu, (j + 1) / nv), col);
  }
  box(col, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0, glow = 0) {
    const m = M4.trs([x, y, z], ry, rx, rz), p = (a, b, c) => M4.at(m, [a * w / 2, b * h / 2, c * d / 2]);
    const q = (a, b, c, e) => this.quad(p(...a), p(...b), p(...c), p(...e), col, glow);
    q([1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]); q([-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]);
    q([-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]); q([-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]);
    q([-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]); q([1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]);
  }
  /** A round body along any line: rings of [distance along, radius, radius across], smooth round, crisp along. */
  tube(a, b, rings, col, seg = 10, glow = 0, up = [0, 1, 0]) {
    const d = norm(sub3(b, a)), L = len(sub3(b, a)), x = norm(cross(Math.abs(dot(d, up)) > .95 ? [0, 0, 1] : up, d)), y = cross(d, x);
    const p = (r, k) => { const t = k / seg * Math.PI * 2, c = Math.cos(t) * r[1], s = Math.sin(t) * (r[2] ?? r[1]); return add3(add3(add3(a, d, r[0] * L), x, c + (r[3] ?? 0)), y, s + (r[4] ?? 0)); };
    for (let i = 0; i < rings.length - 1; i++) {
      const A = rings[i], B = rings[i + 1], sl = (A[1] - B[1]) / Math.max(1e-4, Math.abs((B[0] - A[0]) * L)) * Math.sign((B[0] - A[0]) || 1);
      const back = (B[0] - A[0]) < 0 ? -1 : 1;
      const n = k => { const t = k / seg * Math.PI * 2; return norm(add3(add3(add3([0, 0, 0], x, Math.cos(t) * back), y, Math.sin(t) * back), d, sl * back)); };
      for (let k = 0; k < seg; k++) {
        const c = Array.isArray(col[0]) ? col[i % col.length] : col, a0 = p(A, k), a1 = p(A, k + 1), b0 = p(B, k), b1 = p(B, k + 1), n0 = n(k), n1 = n(k + 1);
        this.tri(a0, a1, b1, c, glow, n0, n1, n1); this.tri(a0, b1, b0, c, glow, n0, n1, n0);
      }
    }
  }
  cyl(col, a, b, r, seg = 8, r2 = r) { this.tube(a, b, [[0, 0], [0, r], [1, r2], [1, 0]], col, seg); }
  data() { return new Float32Array(this.v); }
}

const HULL = hex(0x8f897e), DARK = hex(0x3f3d3a);
/** The Avalon's materials (src/shared/avalon-shape.js) as this page paints them; the lit ones carry a glow. */
export const PAINT = {
  hull: [HULL], plate: [hex(0x8b7b61)], engine: [hex(0x837b6d)], dark: [DARK], steel: [hex(0xa09b92)], glass: [hex(0x14181c)], tarp: [hex(0x74714e)], can: [hex(0x5a673f)], hazard: [hex(0x8c6a2a)],
  port: [hex(0xd8944a), .16], nozzle: [hex(0xe08a3c), .3], red: [hex(0xd04a30), .5], green: [hex(0x6fae3c), .5], amber: [hex(0xe0a040), .4]
};
export const NOZZLES = [-1, 1].flatMap(s => NAC.ys.map(y => [s * NAC.x, y, NAC.front - NAC.len]));
/** The flat of the port side the name lies on, over the portholes: x, the letters' foot, the middle of the line, metres to the em. */
export const NAMEPLATE = [-6.19, 2.2, -3.2, 1.72];
/** The ship's parts: 0 the frame, 1-4 the panels that lift away over the middle of the ship: the roof aft and forward, the starboard side aft and forward. */
export const SHIP_PARTS = 5;
/** Where the panels part, along the ship. */
const CUTS = [-10, -4.4, .8];

export function buildShip() {
  const g = new Solid(), H = AIRLOCK_HATCH;
  /** The panel a thing stands on, by its middle. */
  const partAt = (x, y, z) => { const i = z < CUTS[0] || z > CUTS[2] ? 0 : z < CUTS[1] ? 1 : 2; return !i ? 0 : y > 4.6 ? i : x > OUT_X - .3 && x < 6.6 && y > -.5 ? i + 2 : 0; };
  /** Do `f(from, to)` for a run along the ship, cut where the panels part. */
  const cutUp = (x, y, z0, z1, f) => {
    const at = [z0, ...CUTS.filter(c => c > z0 + .05 && c < z1 - .05 && (partAt(x, y, c - .01) || partAt(x, y, c + .01))), z1];
    for (let i = 0; i < at.length - 1; i++) { g.part = partAt(x, y, (at[i] + at[i + 1]) / 2); f(at[i], at[i + 1]); } g.part = 0;
  };
  const cap = (r, back, c) => { const m = r.reduce((t, p) => t.map((v, i) => v + p[i] / r.length), [0, 0, 0]); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; back ? g.tri(m, q, p, c) : g.tri(m, p, q, c); }); };
  const mid = t => [0, 1, 2].map(i => t.reduce((n, c) => n + c.reduce((k, p) => k + p[i], 0) / 3, 0) / t.length);

  // The hull. Over the middle its roof and starboard side are separate panels, so the ship can open.
  const rs = [KEYS[0].z, ...CUTS, ...KEYS.slice(1).map(k => k.z)].map(hullRing), last = rs.length - 1;
  for (let i = 0; i < last; i++) for (let k = 0; k < 18; k++) {
    const j = (k + 1) % 18; g.part = (i !== 1 && i !== 2) ? 0 : (k >= 16 || k <= 1) ? i : (k >= 11 && k <= 15) ? i + 2 : 0;
    g.sheet(rs[i][k], rs[i][j], rs[i + 1][j], rs[i + 1][k], HULL);
  }
  g.part = 0; cap(rs[0], true, HULL); cap(rs[last], false, HULL);

  // Everything on it. Round things are cut with fewer sides than in the worlds: nobody stands beside this one.
  const V = { '+x': [1, 0, 0], '-x': [-1, 0, 0], '-y': [0, -1, 0], '+z': [0, 0, 1], '-z': [0, 0, -1] };
  const flat = (mat, pts, p, face) => {
    const n = V[face], x = Math.abs(n[1]) ? [1, 0, 0] : cross([0, 1, 0], n), y = cross(n, x), at = ([a, b]) => add3(add3(p, x, a), y, b);
    g.part = partAt(...p); for (let i = 1; i < pts.length - 1; i++) g.tri(at(pts[0]), at(pts[i]), at(pts[i + 1]), ...PAINT[mat]); g.part = 0;
  };
  avalonParts({
    tris: (mat, t) => { g.part = partAt(...mid(t)); for (const [a, b, c] of t) g.tri(a, b, c, ...PAINT[mat]); g.part = 0; },
    loft: (mat, r) => {
      const [c] = PAINT[mat], n = r[0].length, z0 = r[0][0][2], z1 = r[r.length - 1][0][2];
      // The spine runs on past the aft panel, so it is cut there; the hump goes up whole.
      if (r.length === 2) { cutUp(0, 5, z0, z1, (a, b) => { const A = r[0].map(p => [p[0], p[1], a]), B = r[0].map(p => [p[0], p[1], b]); for (let k = 0; k < n; k++) g.quad(A[k], A[(k + 1) % n], B[(k + 1) % n], B[k], c); const q = g.part; cap(A, true, c); cap(B, false, c); g.part = q; }); return; }
      g.part = partAt(0, 5, (z0 + z1) / 2); for (let i = 0; i < r.length - 1; i++) for (let k = 0; k < n; k++) g.quad(r[i][k], r[i][(k + 1) % n], r[i + 1][(k + 1) % n], r[i + 1][k], c);
      cap(r[0], true, c); cap(r[r.length - 1], false, c); g.part = 0;
    },
    box: (mat, w, h, d, x, y, z, rx = 0, ry = 0, rz = 0) => { const one = (a, b) => g.box(PAINT[mat][0], w, h, b - a, x, y, (a + b) / 2, rx, ry, rz); rx || ry || rz ? (g.part = partAt(x, y, z), one(z - d / 2, z + d / 2), g.part = 0) : cutUp(x, y, z - d / 2, z + d / 2, one); },
    rod: (mat, a, b, r, seg, r2 = r) => {
      const one = (p, q) => g.cyl(PAINT[mat][0], p, q, r, Math.min(seg, 6), r2);
      if (a[0] !== b[0] || a[1] !== b[1]) { g.part = partAt(...mix3(a, b, .5)); one(a, b); g.part = 0; return; }
      const f = a[2] > b[2]; cutUp(a[0], a[1], f ? b[2] : a[2], f ? a[2] : b[2], (z0, z1) => one([a[0], a[1], f ? z1 : z0], [a[0], a[1], f ? z0 : z1]));
    },
    drum: (mat, r0, r1, h, seg, x, y, z, { rz = 0 } = {}) => { const d = rz ? [h / 2, 0, 0] : [0, h / 2, 0]; g.part = partAt(x, y, z); g.cyl(PAINT[mat][0], sub3([x, y, z], d), add3([x, y, z], d), r1, Math.min(seg, 8), r0); g.part = 0; },
    ball: (mat, r, x, y, z) => { g.part = partAt(x, y, z); const [c, e] = PAINT[mat]; g.tube([x, y - r, z], [x, y + r, z], [[0, 0], [.25, r * .87], [.75, r * .87], [1, 0]], c, 6, e); g.part = 0; },
    disc: (mat, r, seg, x, y, z, face) => flat(mat, Array.from({ length: Math.min(seg, 16) }, (_, i, { length: n } = { length: Math.min(seg, 16) }) => [Math.cos(i / n * 2 * Math.PI) * r, Math.sin(i / n * 2 * Math.PI) * r]), [x, y, z], face),
    pane: (mat, w, h, x, y, z, face) => flat(mat, face === '-y' ? [[-h / 2, -w / 2], [h / 2, -w / 2], [h / 2, w / 2], [-h / 2, w / 2]] : [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], [x, y, z], face),
    hoop: (mat, r, t, x, y, z, side) => { g.part = partAt(x, y, z); const e = [side * t, 0, 0]; g.tube([x, y, z], add3([x, y, z], e), [[0, r + t], [1, r + t * .4], [1, r - t * .4], [0, r - t]], PAINT[mat][0], 16); g.part = 0; },
    lathe: (mat, profile, cx, cy) => g.tube([cx, cy, NAC.front], [cx, cy, NAC.front - 1], profile.map(([r, a]) => [a, r]), PAINT[mat][0], 22)
  });
  // The airlock hatch, shut: on the ground it stands open.
  g.part = partAt(H.side * OUT_X, H.y, H.z); g.box(PAINT.plate[0], .1, H.h, H.w, OUT_X + .01, H.y, H.z); g.box(DARK, .06, .08, H.w, OUT_X + .07, H.y, H.z); g.part = 0;

  // Inside, seen when it opens: deck, ribs, the port wall's lamps.
  const DECK = hex(0x5d5a55);
  g.box(DECK, 11.9, .1, 12.9, 0, 0, -4.6, 0, 0, 0, .03); for (const z of [1, -10.2]) { g.box(DARK, 11.9, 4.3, .15, 0, 2.15, z, 0, 0, 0, .03); g.box(DARK, 10.3, .5, .15, 0, 4.55, z, 0, 0, 0, .03); } // stepped in under the roof's slope
  g.box(hex(0x55524e), .1, 4.3, 11, -5.97, 2.15, -4.6, 0, 0, 0, .03);
  for (let i = 0; i < 6; i++) { const z = -9.4 + i * 1.95; g.box(DARK, .3, 4.3, .24, -5.8, 2.1, z, 0, 0, 0, .03); if (i < 5) { g.box(hex(0xf0b060), .06, .1, 1.3, -5.88, 3.7, z + .97, 0, 0, 0, .5); g.box(hex(0x7a7468), .4, 1.1, 1.4, -5.7, .7, z + .97, 0, 0, 0, .03); } }
  for (let i = 0; i < 9; i++) g.box(DARK, 11.8, .03, .05, 0, .06, -9.8 + i * 1.3);
  return g.data();
}

/* ------------------------------------------------------------ the person */

/** 0 body, 1 head, 2-4 left arm, 5-7 right arm (upper, fore, hand), 8-10 left leg, 11-13 right leg. */
export const PERSON_PARTS = 14;
export function buildPerson() {
  const g = new Solid(), SUIT = hex(0xd8d0c0), JOIN = hex(0x37353b), PACK = hex(0x8d877b), AMB = hex(0xf0a63a);
  const V = [0, 0, 1];
  const limb = (y0, y1, rings, col, seg = 12) => g.tube([0, y0, 0], [0, y1, 0], rings, col, seg, 0, V);
  g.part = 0; // hips at the origin
  limb(-.08, .5, [[0, .02], [.03, .13, .1], [.14, .165, .12], [.3, .15, .11], [.42, .145, .108], [.6, .175, .125], [.78, .195, .135], [.9, .18, .125], [.97, .11, .09], [1, .07, .07]], SUIT, 16);
  limb(.075, .125, [[0, .16, .122], [.05, .166, .128], [.95, .166, .128], [1, .158, .12]], JOIN, 16);
  g.box(PACK, .3, .4, .15, 0, .28, -.19); g.box(JOIN, .2, .1, .17, 0, .43, -.19); g.box(AMB, .2, .025, .02, 0, .36, -.272, 0, 0, 0, .8);
  for (const s of [-1, 1]) { g.cyl(JOIN, [s * .09, .1, -.27], [s * .09, .3, -.27], .035, 8); g.box(JOIN, .035, .34, .02, s * .1, .3, .128, -.08, 0, 0); }
  g.box(PACK, .15, .1, .03, 0, .28, .13); g.box(AMB, .03, .03, .02, .04, .29, .145, 0, 0, 0, 1);
  g.part = 1; // the neck at the origin
  limb(-.03, .03, [[0, .1], [.1, .115], [.9, .115], [1, .1]], JOIN, 16);
  const ball = (r, col, y, z, sx = 1, sy = 1, sz = 1, from = 0, to = Math.PI, test = null, glow = 0) => {
    const p = (a, b) => [Math.sin(a) * Math.sin(b) * r * sx, y + Math.cos(a) * r * sy, z + Math.sin(a) * Math.cos(b) * r * sz], n = (a, b) => norm([Math.sin(a) * Math.sin(b) / sx, Math.cos(a) / sy, Math.sin(a) * Math.cos(b) / sz]);
    for (let i = 0; i < 9; i++) for (let k = 0; k < 18; k++) {
      const a0 = mix(from, to, i / 9), a1 = mix(from, to, (i + 1) / 9), b0 = k / 18 * 6.2832, b1 = (k + 1) / 18 * 6.2832;
      if (test && !test((a0 + a1) / 2, ((b0 + b1) / 2 + Math.PI) % 6.2832 - Math.PI)) continue;
      g.tri(p(a0, b0), p(a1, b0), p(a1, b1), col, glow, n(a0, b0), n(a1, b0), n(a1, b1)); g.tri(p(a0, b0), p(a1, b1), p(a0, b1), col, glow, n(a0, b0), n(a1, b1), n(a0, b1));
    }
  };
  const visor = (a, b) => a > 1.0 && a < 1.98 && Math.abs(b) < 1.15;
  ball(.142, SUIT, .155, 0, 1, 1.06, 1.05, 0, Math.PI, (a, b) => !visor(a, b)); ball(.136, hex(0xc98a34), .155, .002, 1, 1.06, 1.05, 0, Math.PI, null, .12);
  g.box(PACK, .03, .07, .09, .147, .16, -.01); g.box(PACK, .03, .07, .09, -.147, .16, -.01); g.box(AMB, .022, .03, .03, .15, .21, .05, 0, 0, 0, 1);
  for (const [s, k] of [[1, 2], [-1, 5]]) {
    g.part = k; limb(.05, -.3, [[0, .02], [.06, .062], [.18, .075], [.4, .062], [.75, .052], [1, .05]], SUIT); limb(-.255, -.315, [[0, .055], [.3, .06], [.7, .06], [1, .05]], JOIN);
    g.box(AMB, .012, .05, .07, s * .066, -.09, 0, 0, 0, 0, .3);
    g.part = k + 1; limb(0, -.27, [[0, .048], [.25, .056], [.6, .048], [.86, .042], [.88, .054], [1, .054], [1, 0]], SUIT);
    g.part = k + 2; g.box(JOIN, .05, .1, .085, 0, -.055, .005); g.box(JOIN, .045, .07, .07, 0, -.13, .012, -.35, 0, 0); g.box(JOIN, .03, .07, .03, -s * .012, -.06, .055, -.6, 0, 0);
  }
  for (const k of [8, 11]) {
    g.part = k; limb(.05, -.44, [[0, .06], [.1, .095, .1], [.3, .092, .1], [.7, .068, .075], [1, .06, .064]], SUIT); limb(-.39, -.47, [[0, .064], [.25, .072, .076], [.75, .072, .076], [1, .06]], JOIN);
    g.part = k + 1; limb(0, -.4, [[0, .058], [.28, .068, .076], [.65, .052, .056], [.8, .05], [.82, .066, .07], [1, .064, .068]], [SUIT, SUIT, SUIT, JOIN, JOIN]);
    g.part = k + 2; g.box(JOIN, .11, .075, .16, 0, -.05, -.005); g.box(JOIN, .105, .055, .13, 0, -.06, .13); g.box(DARK, .118, .025, .3, 0, -.095, .05);
  }
  return g.data();
}

/**
 * The person's matrices. `root` stands on the ground at the feet, facing +z. Angles in radians: arms [forward, out, elbow, turn],
 * legs [forward, knee], lean, twist, nod, look; `up` lifts the hips.
 */
export function posePerson(root, q) {
  const out = new Float32Array(PERSON_PARTS * 16), T = (p, y = 0, x = 0, z = 0) => M4.trs(p, y, x, z);
  const put = (i, m) => { out.set(m, i * 16); return m; };
  const hipM = M4.mul(root, T([q.side ?? 0, .92 + (q.up ?? 0), 0], q.hip ?? 0));
  const body = put(0, M4.mul(hipM, T([0, 0, 0], q.twist ?? 0, q.lean ?? 0)));
  put(1, M4.mul(body, T([0, .52, .005], q.look ?? 0, q.nod ?? 0)));
  [[1, 2, q.armL], [-1, 5, q.armR]].forEach(([s, k, a]) => {
    const u = put(k, M4.mul(body, M4.mul(T([s * .225, .43, 0], (a[3] ?? 0) * -s), T([0, 0, 0], 0, -a[0], s * a[1]))));
    const f = put(k + 1, M4.mul(u, T([0, -.29, 0], 0, -a[2]))); put(k + 2, M4.mul(f, T([0, -.27, 0], 0, -(a[4] ?? .1))));
  });
  [[1, 8, q.legL], [-1, 11, q.legR]].forEach(([s, k, a]) => {
    const u = put(k, M4.mul(hipM, T([s * .095, -.02, 0], 0, -a[0], s * (a[2] ?? .04)))), f = put(k + 1, M4.mul(u, T([0, -.43, 0], 0, a[1])));
    put(k + 2, M4.mul(f, T([0, -.37, 0], 0, a[0] - a[1])));
  });
  return out;
}

/* ------------------------------------------------------------ the places the shards build */

/** One shape's shards: home and size, facing and bone (+.5 when it must lie square), colour and glow. */
class Crowd {
  constructor(n, seed) { this.n = n; this.i = 0; this.r = rng(seed); this.a = new Float32Array(n * 8); this.c = new Uint8Array(n * 4); }
  get left() { return this.n - this.i; }
  put(p, n, s, col, glow = 0, bone = 0, square = false) {
    if (this.i >= this.n) return;
    const o = this.i * 8; this.a.set(p, o); this.a[o + 3] = s; this.a.set(n, o + 4); this.a[o + 7] = bone + (square ? .5 : 0);
    const k = .88 + this.r() * .24; for (let j = 0; j < 3; j++) this.c[this.i * 4 + j] = clamp(col[j] * k) * 255; this.c[this.i * 4 + 3] = clamp(glow) * 255; this.i++;
  }
  /** Any left over hang in the air round `c` as motes. */
  motes(c, R, col, s = .05, bone = 0, s0 = s * .45) { while (this.left) { const d = norm([this.r() - .5, this.r() - .5, this.r() - .5]), k = Math.cbrt(this.r()); this.put([c[0] + d[0] * R[0] * k, c[1] + d[1] * R[1] * k, c[2] + d[2] * R[2] * k], d, s0 * (.3 + 1.2 * this.r() ** 3), col, .85, bone); } }
  /** A curved round body along points, `rad(t)` thick. */
  worm(pts, rad, n, col, bone = 0, s = .3, glow = 0, flat = false, sides = 0) {
    const L = pts.length - 1, w = []; let tot = 0;
    for (let i = 0; i < L; i++) { tot += len(sub3(pts[i + 1], pts[i])) * (rad((i + .5) / L) + .1); w.push(tot); }
    for (let k = 0; k < n; k++) {
      const x = this.r() * tot; let i = 0; while (w[i] < x) i++;
      const u = this.r(), t = (i + u) / L, d = norm(sub3(pts[i + 1], pts[i])), a = norm(cross(Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], d)), b = cross(d, a), h = sides ? (this.r() * sides | 0) / sides * 6.2832 : this.r() * 6.2832, nn = add3(add3([0, 0, 0], a, Math.cos(h)), b, Math.sin(h)), across = sides ? (this.r() * 2 - 1) * Math.tan(Math.PI / sides) : 0, R = rad(t);
      this.put(add3(add3(mix3(pts[i], pts[i + 1], u), nn, R), add3(add3([0, 0, 0], a, -Math.sin(h)), b, Math.cos(h)), across * R), nn, s * (.6 + this.r() * .6), typeof col === 'function' ? col(t, this.r()) : col, glow, bone, flat);
    }
  }
  ball(c, R, n, col, bone, s, glow = 0) { for (let k = 0; k < n; k++) { const y = 1 - 2 * (k + .5) / n, h = k * 2.39996, q = Math.sqrt(1 - y * y), d = [Math.cos(h) * q, y, Math.sin(h) * q]; this.put(add3(c, d, R), d, s, col, glow, bone); } }
  slab(c, x, y, z, w, h, n, col, bone = 0, s = .3, glow = 0) { for (let k = 0; k < n; k++) { const u = (this.r() - .5) * w, v = (this.r() - .5) * h; this.put(add3(add3(c, x, u), y, v), z, s * (.7 + this.r() * .5), typeof col === 'function' ? col(u / w, v / h) : col, glow, bone, true); } }
}

/** The ground of the mystery scene: level where the person stands, broken further out. */
export function groundAt(x, z) {
  const r = Math.hypot(x, z), w = smooth(7, 40, r), path = Math.exp(-((x + z * .13) ** 2) / 40) * smooth(-4, 30, z);
  return w * (1 - path * .8) * (2.4 * Math.sin(x * .13 + 1.7) * Math.cos(z * .09) + 1.5 * Math.sin(x * .29 - z * .21) + .7 * Math.sin(x * .7 + z * .5)) - r * r * .0011 + .12 * Math.sin(x * 1.9) * Math.sin(z * 1.6);
}
export const GATE = [-7, 11.5, 46];

const shapes = {
  /** Before anything is built: a long thin river of stars about the ship's way. */
  1(o) { while (o.left) { const h = o.r() * 6.2832, d = 16 + 60 * o.r() ** 2; o.put([Math.cos(h) * d, Math.sin(h) * d * .6, (o.r() - .5) * 260], [Math.cos(h), Math.sin(h), 0], .008 + .026 * o.r() ** 3, o.r() < .5 ? [1, .8, .5] : [.75, .82, 1], 1); } },

  /** A dark world, a broken ring standing on it, and something turning inside. */
  2(o) {
    const N = o.n, R = o.r, E = [-2, 0, -6.6], back = o.tall ? 8.5 : 0;
    for (let k = 0; k < N * .5; k++) {
      const a = (R() - .5) * (o.tall ? 1.9 : 2.7) + .1, d = 1.6 * Math.exp(R() * 4.45), x = E[0] - Math.sin(a) * d, z = E[2] - back + Math.cos(a) * d, y = groundAt(x, z), e = .3;
      const n = norm([groundAt(x - e, z) - groundAt(x + e, z), 2 * e, groundAt(x, z - e) - groundAt(x, z + e)]), v = Math.abs(Math.sin(x * .33 + Math.sin(z * .21) * 2.2) + Math.sin(z * .27 + Math.sin(x * .19) * 2.6));
      const vein = v < .06 && d > 8 && d < 40;
      o.put([x, y - .012 * d, z], norm(add3(n, [R() - .5, R() * .2, R() - .5], .5)), .034 * d * (.7 + R() * .6) * (vein ? .4 : 1), vein ? [.3, .62, .6] : mix3([.27, .29, .36], [.42, .4, .46], R()), vein ? .55 : 0);
    }
    // The ring: worn blocks, a gap at its shoulder, the fallen pieces hanging in it.
    const [gx, gy, gz] = GATE;
    for (let k = 0; k < N * .22; k++) {
      const h = R() * 6.2832, blk = Math.floor(h / 6.2832 * 26), gap = blk > 2 && blk < 6, f = R() * 4 | 0, u = (R() - .5) * 2, wob = (Math.sin(blk * 91.7) * .5) * .35, W = 1.5, D = 1.7, dr = [Math.cos(h), Math.sin(h), 0];
      const t = (h / 6.2832 * 26) % 1; if (t < .05) continue;
      const rr = 12.3 + wob + (f === 0 ? W : f === 1 ? -W : u * W), z = f === 2 ? -D : f === 3 ? D : u * D, n = f === 0 ? dr : f === 1 ? dr.map(q => -q) : [0, 0, f === 2 ? -1 : 1];
      const mark = f === 2 && Math.abs(u) < .3 && t > .3 && t < .7, push = gap ? 2.2 + (blk - 3) * 1.5 : 0;
      o.put([gx + dr[0] * (rr + push) + (gap ? 1 : 0), gy + dr[1] * (rr + push), gz + z - (gap ? (blk - 3) * 1.4 : 0)], n, (mark ? .16 : .25) * (.7 + R() * .5), mark ? [.5, .85, .78] : mix3([.5, .49, .52], [.64, .6, .56], R()), mark ? .9 : 0, gap ? 1 : 0);
    }
    for (let k = 0; k < N * .12; k++) { const q = Math.sqrt(R()), d = q * 10.2, h = d * .55 + (R() * 3 | 0) * 2.0944 + (R() - .5) * .9; o.put([Math.cos(h) * d, Math.sin(h) * d, (R() - .5) * .8 - (1 - q) * 3], [0, 0, -1], .05 + .13 * R() * (1.2 - q), mix3([1, .82, .5], [.42, .55, .85], q), .95, 2); }
    // Crystals.
    for (let c = 0; c < 15; c++) {
      const a = (R() - .5) * 1.9, d = 11 + R() * 42, x = E[0] - Math.sin(a) * d - 1, z = E[2] + Math.cos(a) * d, y = groundAt(x, z);
      if (Math.abs(x) < 4 && z < 14) { continue; }
      for (let s = 0; s < 3; s++) { const H = (1.2 + R() * 3.2) * (1 + d * .012), tilt = [(R() - .5) * 1.1, 1, (R() - .5) * 1.1], b = [x + (R() - .5) * 2, y - .3, z + (R() - .5) * 2]; o.worm([b, add3(b, tilt, H * .75), add3(b, tilt, H)], t => (t < .75 ? .34 : .34 * (1 - t) * 4) * H * .3, N * .0034 | 0, (t, q) => mix3([.32, .5, .55], [.6, .85, .8], t * .6 + q * .25), 0, .15, .16, true, 6); }
    }
    o.motes([-4, 9, 24], [30, 12, 28], [.75, .9, .85], .045);
  },

  /** The bench in the ship, and six atoms: bones 1-4 hydrogen, 5-6 oxygen. Two of hydrogen's molecules and one of oxygen's make two of water. */
  3(o) {
    const N = o.n, R = o.r, H = [.93, .92, .9], O = [.44, .085, .06];
    for (let i = 1; i <= 4; i++) o.ball([0, 0, 0], .62, N * .06 | 0, H, i, .075, .03);
    for (let i = 5; i <= 6; i++) o.ball([0, 0, 0], .98, N * .14 | 0, O, i, .083, .05);
    const B = [0, 0, -3.6];
    for (let k = 0; k < N * .13; k++) { const top = R() < .45, h = R() * 6.2832, hx = Math.cos(Math.PI / 6) / Math.cos(((h % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3) - Math.PI / 6); if (top) { const d = Math.sqrt(R()) * 1.9 * hx, e = d > 1.7 * hx; o.put([B[0] + Math.cos(h) * d, 1.62, B[2] + Math.sin(h) * d], [0, 1, 0], .055, e ? [.95, .66, .25] : [.34, .33, .36], e ? .7 : 0); } else { const y = R(), d = (y > .86 ? 1.9 : .5 + .7 * (1 - y) ** 3) * hx; o.put([B[0] + Math.cos(h) * d, .05 + y * 1.55, B[2] + Math.sin(h) * d], [Math.cos(h), 0, Math.sin(h)], .055, [.46, .44, .42]); } }
    for (let k = 0; k < N * .08; k++) { const t = R(), h = t * 19 + (R() < .5 ? 0 : Math.PI), d = .15 + t * 1.3 + R() * .12; o.put([B[0] + Math.cos(h) * d, 1.75 + t * 2.4, B[2] + Math.sin(h) * d], [Math.cos(h), .3, Math.sin(h)], .014 + .02 * R(), [1, .74, .36], .8, 7); }
    o.motes([0, 4, -3.6], [6, 4, 7], [1, .85, .6], .028);
  },

  /** The Carapace: scaled dome, plated face with four lamps, six legs (bones 1-6), two pincers (7-9, 10-12). It faces -z. */
  4(o) {
    const N = o.n, R = o.r, IRON = [.44, .43, .44], RUST = [.43, .22, .12], WET = [.29, .31, .37], LAMP = [1, .5, .15];
    const metal = q => mix3(mix3(IRON, WET, R()), RUST, q > .62 ? (q - .4) : 0);
    const dome = (h, v) => [Math.cos(h) * Math.cos(v) * 11.5, 5.6 + Math.sin(v) * 8.6, Math.sin(h) * Math.cos(v) * 10.5 + 1];
    for (let k = 0; k < N * .37; k++) {
      const h = R() * 6.2832, v = Math.asin(R() * 1.05 - .05), row = v / (Math.PI / 2) * 6.2, i = Math.floor(row), cols = Math.max(4, Math.round(18 * Math.cos((i + .4) / 6.2 * Math.PI / 2))), cu = h / 6.2832 * cols + (i & 1) * .5, u = cu - Math.floor(cu) - .5, w = row - i;
      const lip = 4 * u * u * .55, inb = w > lip, w2 = inb ? w : w + 1, lift = (1 - clamp((w2 - lip))) * .62, p = dome(h, v), n = norm([p[0] / 132, (p[1] - 5.6) / 74, (p[2] - 1) / 110]);
      const face = p[2] < -5.5 && p[1] < 7.4 && Math.abs(p[0]) < 7.2; if (face) continue;
      const id = Math.sin((Math.floor(cu) % cols) * 12.9 + i * 78.2) * 43758.5, q = id - Math.floor(id), edge = Math.abs(w2 - lip) < .13;
      const down = norm([-n[0] * n[1], 1 - n[1] * n[1], -n[2] * n[1]]);
      o.put(add3(p, n, lift), norm(add3(n, down, -.3 - .5 * lift)), .27 * (.75 + R() * .4), edge ? [.66, .61, .55] : metal(q), 0, 0, true);
    }
    // Face: a riveted plate, a lip of teeth, four barred lamps.
    const X = [1, 0, 0], Y = [0, 1, 0], F = [0, 0, -1];
    o.slab([0, 4.6, -9.6], X, Y, F, 13.4, 4.4, N * .065 | 0, (u, v) => (Math.abs(v) > .44 && Math.abs((u * 14 % 1 + 1) % 1 - .5) < .2) ? [.75, .7, .62] : metal(R()), 0, .24);
    o.slab([0, 6.9, -8.6], X, norm([0, .5, .85]), norm([0, .85, -.5]), 13, 2.2, N * .03 | 0, () => WET, 0, .24);
    for (let t = 0; t < 7; t++) o.worm([[-4.8 + t * 1.6, 3, -10], [-4.8 + t * 1.6, 2, -10.5], [-4.8 + t * 1.6, 1.1, -10]], q => .24 * (1.15 - q), N * .0035 | 0, () => [.55, .5, .44], 0, .13);
    for (const [x, y, q] of [[-1.75, 5, 1.12], [1.75, 5, 1.12], [-4.3, 5.3, .78], [4.3, 5.3, .78]]) {
      for (let k = 0; k < N * .016 * q; k++) { const h = R() * 6.2832, d = Math.sqrt(R()) * q, bar = Math.abs(((d * Math.cos(h)) / q * 2.5 % 1 + 1) % 1 - .5) > .36; o.put([x + Math.cos(h) * d, y + Math.sin(h) * d, -9.95], F, .12, bar ? [.1, .08, .06] : LAMP, bar ? 0 : 1); }
      o.worm(Array.from({ length: 13 }, (_, k) => [x + Math.cos(k / 12 * 6.2832) * q * 1.12, y + Math.sin(k / 12 * 6.2832) * q * 1.12, -10]), () => .17, N * .009 * q | 0, () => IRON, 0, .13);
    }
    // Legs: hip, knee above, a blade down to the ground. Each turns at its hip.
    for (let i = 0; i < 6; i++) { const s = i < 3 ? 1 : -1, j = i % 3, z = [-7, 1.5, 8][j], out_ = [4.4, 6.2, 5][j]; o.worm([[0, 0, 0], [s * out_ * .55, 1.6, 0], [s * out_, .9, -.4], [s * (out_ + 1), -2.2, -.7], [s * (out_ + .7), -4.9, -.8]], t => t < .5 ? .95 : .95 * (1 - (t - .5) * 1.9) + .04, N * .02 | 0, (t, q) => metal(q), i + 1, .27, 0, true); }
    // Pincers: arm, then two blades that work against each other.
    for (const [s, b] of [[1, 7], [-1, 10]]) {
      o.worm([[0, 0, 0], [s * 3.6, .4, -1.5], [s * 5.2, 1, -2.2], [s * 5.4, 4.4, -2.8]], t => 1.05 - .15 * t, N * .026 | 0, (t, q) => metal(q), b, .3, 0, true);
      o.ball([s * 5.4, 4.9, -2.9], 1.35, N * .012 | 0, IRON, b, .24);
      o.worm([[0, 0, 0], [s * .9, 2.6, -.3], [s * .3, 5.2, -.8], [s * -1.6, 7.3, -1.2]], t => .95 * (1 - t) + .05, N * .018 | 0, (t, q) => mix3(metal(q), [.7, .64, .56], t * .5), b + 1, .27, 0, true);
      o.worm([[0, 0, 0], [s * -1.7, .9, -.3], [s * -3.5, 2.3, -.6], [s * -4.3, 4.3, -.9]], t => .78 * (1 - t) + .05, N * .015 | 0, (t, q) => mix3(metal(q), [.7, .64, .56], t * .5), b + 2, .27, 0, true);
    }
    // What is inside, and the ground they stand on.
    o.ball([0, 7, 0], 3.4, N * .03 | 0, [1, .6, .25], 0, .28, 1);
    while (o.left > N * .02) { const a = (R() - .5) * (o.tall ? 1.8 : 2.5), d = 1.5 * Math.exp(R() * 3.75), x = -2.3 + 2.5 - Math.sin(a) * d, z = (o.tall ? -52 : -41) + Math.cos(a) * d; o.put([x, -.1 - .015 * d + .1 * Math.sin(x * 1.3) * Math.sin(z), z], norm([R() - .5, 1.7, R() - .5]), .062 * d * (.7 + R() * .6), mix3([.2, .19, .21], [.36, .31, .3], R()), 0, 13); }
    o.motes([0, 9, -6], [22, 10, 14], [1, .6, .3], .06);
  },

  /** The periodic table, a curved wall of 118 tiles (bones 2-119 name the tile), and the small stage the person works from (bone 1). */
  5(o) {
    const N = o.n, R = o.r, cells = [];
    const row = (r, cs) => cs.forEach(c => cells.push(r * 18 + c)), to = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
    row(0, [0, 17]); row(1, [0, 1, ...to(12, 17)]); row(2, [0, 1, ...to(12, 17)]); for (const r of [3, 4]) row(r, to(0, 17)); for (const r of [5, 6]) row(r, [0, 1, ...to(3, 17)]); row(7, to(2, 16)); row(8, to(2, 16));
    const tint = c => c < 1 ? [.6, .35, .25] : c < 2 ? [.58, .46, .3] : c < 12 ? [.42, .45, .53] : c < 16 ? [.38, .5, .48] : c < 17 ? [.5, .52, .36] : [.48, .4, .52];
    const side = Math.max(6, Math.floor(Math.sqrt(N * .86 / cells.length))), s = .74 / side;
    for (const id of cells) for (let i = 0; i < side; i++) for (let j = 0; j < side; j++) {
      const u = (i + .5) / side * 2 - 1, v = (j + .5) / side * 2 - 1, rim = Math.max(Math.abs(u), Math.abs(v)) > 1 - 2.1 / side, f = -1;
      o.put([u * .8, v * .74, 0], [0, 0, f], s * 1.5, rim ? mix3(tint(id % 18), [1, .95, .85], .25) : tint(id < 126 ? id % 18 : id < 144 ? 6 : 5), rim ? .22 : .015, id + 2, true);
    }
    for (let k = 0; k < N * .07; k++) { const h = R() * 6.2832, d = Math.sqrt(R()) * 2.9, e = d > 2.65; o.put([Math.cos(h) * d, e ? .02 : -.03, Math.sin(h) * d], norm([(R() - .5) * .3, 1, (R() - .5) * .3]), .085, e ? [1, .72, .3] : [.3, .3, .34], e ? .75 : 0, 1); }
    o.motes([0, 6, 4], [17, 9, 12], [1, .85, .55], .04, 1);
  },

  /** Every shard a star again: a galaxy. */
  6(o) {
    const R = o.r;
    while (o.left) {
      const core = R() < .2, d = core ? 26 * R() ** 1.7 : 14 + 150 * R() ** .8, h = Math.log(d + 6) * 2.9 + (R() * 2 | 0) * Math.PI + (R() - .5) * (core ? 6 : 1.05) * (R() + .3), th = (core ? 9 : 4.5) * (R() - .5) * (R() + .3), t = clamp(d / 110);
      o.put([Math.cos(h) * d, th, Math.sin(h) * d], [0, 1, 0], (.13 + .45 * R() ** 5) * (1 + t * .5), R() < .12 ? [1, .5, .4] : mix3([1, .8, .48], [.62, .74, 1], clamp(t * 1.3 + (R() - .5) * .5)), .9);
    }
  }
};
/** tall: an upright screen, where the camera stands further back and the ground has to reach it. */
export function buildShape(kind, n, tall = false) {
  const o = new Crowd(n, 7000 + kind * 131); o.tall = tall;
  shapes[kind](o);
  // Shuffled, so that every part of one shape goes to every part of the next.
  const r = rng(99 + kind), idx = Uint32Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
  const a = new Float32Array(n * 9), bytes = new Uint8Array(a.buffer);
  for (let i = 0; i < n; i++) { const k = idx[i]; a.set(o.a.subarray(k * 8, k * 8 + 8), i * 9); bytes.set(o.c.subarray(k * 4, k * 4 + 4), i * 36 + 32); }
  return a;
}

/** A shard: a low four-sided pyramid (its flat back is never missed). Corner and facing, 6 floats each. */
export function shardMesh() {
  const out = [], c = [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]], top = [0, 0, .55];
  for (let i = 0; i < 4; i++) { const a = c[i], b = c[(i + 1) % 4], n = norm(cross(sub3(b, a), sub3(top, a))); for (const p of [a, b, top]) out.push(...p, ...n); }
  return new Float32Array(out);
}
