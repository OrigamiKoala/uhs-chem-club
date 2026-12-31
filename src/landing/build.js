/**
 * build.js — every shape on the landing page, worked out in code: the Avalon (the same hull sections, cockpit and engines as
 * src/three/ship-exterior.js, in the same metres: +z the bow, -x the port side), the person, and the places the shards build.
 */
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

const HULL = hex(0x8f897e), PLATE = hex(0x8c7552), ENG = hex(0x837b6d), DARK = hex(0x3f3d3a), STEEL = hex(0xa09b92), GLASS = hex(0x14181c), TARP = hex(0x74714e), CAN = hex(0x5a673f);
export const NOZZLES = [[-6.85, .3, -17.9], [-6.85, 3.35, -17.9], [6.85, .3, -17.9], [6.85, 3.35, -17.9]];
/** The flat of the port side the name lies on: x, the letters' foot, the middle of the line, metres to the em. */
export const NAMEPLATE = [-6.17, 1.12, -3.15, 2.18];
/** The ship's parts: 0 the frame, 1-4 the panels that lift away over the middle of the ship. */
export const SHIP_PARTS = 5;

export function buildShip() {
  const g = new Solid();
  const BODY = { W: 6.1, xTop: 5.2, yRidge: 4.85, yTop: 4.85, yCU: 4.3, yGT: 3.1, yGB: 2.9, gd: 0, yCL: -.45, xBot: 4.9, yBot: -1.15 };
  const KEYS = [{ z: -12.6, ...BODY }, { z: 3.2, ...BODY },
    { z: 5, W: 5.35, xTop: 3.6, yRidge: 5, yTop: 4.72, yCU: 4.05, yGT: 2.95, yGB: 2.25, gd: .28, yCL: -.3, xBot: 4.2, yBot: -1.15 },
    { z: 9, W: 3.25, xTop: 1.9, yRidge: 4.15, yTop: 3.95, yCU: 3.45, yGT: 2.75, yGB: 2.15, gd: .26, yCL: .8, xBot: 2.2, yBot: .4 },
    { z: 13, W: 1.8, xTop: .95, yRidge: 3.35, yTop: 3.2, yCU: 2.85, yGT: 2.5, yGB: 2, gd: .18, yCL: 1.3, xBot: 1.1, yBot: .95 },
    { z: 16, W: .75, xTop: .35, yRidge: 2.75, yTop: 2.65, yCU: 2.45, yGT: 2.25, yGB: 1.95, gd: .02, yCL: 1.5, xBot: .42, yBot: 1.28 }];
  const at = z => {
    let i = 0; while (i < KEYS.length - 2 && z > KEYS[i + 1].z) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = clamp((z - a.z) / (b.z - a.z)), o = {};
    for (const k in BODY) o[k] = mix(a[k], b[k], t);
    return o;
  };
  /** Closed ring from a starboard half-profile: top middle, down the port side, up starboard. */
  const ring = (h, z) => [[0, h[0][1], z], ...h.slice(1, -1).map(p => [-p[0], p[1], z]), [0, h[h.length - 1][1], z], ...h.slice(1, -1).reverse().map(p => [p[0], p[1], z])];
  const hull = z => { const p = at(z); return ring([[0, p.yRidge], [p.xTop, p.yTop], [p.W, p.yCU], [p.W, p.yGT], [p.W - p.gd, p.yGT - .08], [p.W - p.gd, p.yGB + .08], [p.W, p.yGB], [p.W, p.yCL], [p.xBot, p.yBot], [0, p.yBot]], z); };
  const cap = (r, back) => { const m = [0, (r[0][1] + r[r.length >> 1][1]) / 2, r[0][2]]; r.forEach((p, i) => { const q = r[(i + 1) % r.length]; back ? g.tri(m, q, p, HULL) : g.tri(m, p, q, HULL); }); };
  const loft = (rs, col, part) => { for (let i = 0; i < rs.length - 1; i++) for (let k = 0; k < rs[i].length; k++) { const j = (k + 1) % rs[i].length; g.part = part ? part(i, k) : 0; g.sheet(rs[i][k], rs[i][j], rs[i + 1][j], rs[i + 1][k], col); } g.part = 0; };
  /** A plate bolted to one face of a ring, standing `t` proud. */
  const plate = (fn, k, u0, u1, za, zb, t, col, glow = 0) => {
    const P = (u, z) => { const r = fn(z); return mix3(r[k], r[(k + 1) % r.length], u); };
    const b = [P(u0, za), P(u1, za), P(u1, zb), P(u0, zb)], n = norm(cross(sub3(b[1], b[0]), sub3(b[3], b[0]))), c = [P(mix(u0, u1, .04), za + .06), P(mix(u0, u1, .96), za + .06), P(mix(u0, u1, .96), zb - .06), P(mix(u0, u1, .04), zb - .06)].map(p => add3(p, n, t));
    g.quad(c[0], c[1], c[2], c[3], col, glow);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.quad(b[i], b[j], c[j], c[i], col, 0); }
  };
  const both = (fn, k, ...a) => { const n = fn(4).length; plate(fn, k, ...a); const [u0, u1, ...r] = a; plate(fn, n - 1 - k, 1 - u1, 1 - u0, ...r); };

  // The hull. Over the middle its roof and starboard side are separate panels, so the ship can open.
  const zs = [-12.6, -10, -4.4, .8, 3.2, 5, 9, 13, 16], rs = zs.map(hull);
  loft(rs, HULL, (i, k) => (i !== 1 && i !== 2) ? 0 : (k >= 16 || k <= 1) ? i : (k >= 11 && k <= 15) ? i + 2 : 0);
  cap(rs[0], true); cap(rs[8], false);
  for (const [a, b] of [[5, 9], [9, 13]]) {
    const m = (a + b) / 2;
    both(hull, 16, .08, .92, a + .3, m - .08, .08, PLATE); both(hull, 16, .08, .92, m + .08, b - .35, .08, HULL);
    both(hull, 15, .1, .9, a + .45, b - .4, .07, a < 6 ? PLATE : HULL); both(hull, 11, .12, .9, a + .35, m - .1, .09, PLATE);
    both(hull, 11, .12, .9, m + .1, b - .3, .09, a < 6 ? HULL : PLATE); both(hull, 17, .12, .8, a + .6, b - .6, .06, HULL);
  }
  // Cockpit.
  const block = (K, half) => z => { let i = 0; while (i < K.length - 2 && z > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], t = clamp((z - a[0]) / (b[0] - a[0])); return ring(half(mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)), z); };
  const CK = [[.9, 3.3, 5.75, 4.6], [3.8, 3, 5.75, 4.6], [7.4, 1.3, 4.35, 3.8]], cock = block(CK, (W, t, b) => [[0, t + .05], [.55 * W, t], [W, t - .5], [W, b], [0, b]]);
  const cr = CK.map(k => cock(k[0])); loft(cr, HULL); cap(cr[0], true);
  const WIN = hex(0xe8a24a);
  for (const [a, b] of [[1.3, 1.95], [2.1, 2.75], [2.9, 3.5]]) { both(cock, 6, .24, .8, a - .06, b + .06, .02, DARK); both(cock, 6, .32, .72, a, b, .04, WIN, .22); }
  both(cock, 6, .34, .86, 3.95, 5.05, .02, DARK); both(cock, 6, .42, .78, 4.02, 4.98, .04, WIN, .22);
  both(cock, 7, .06, .94, 3.95, 4.75, .02, DARK); both(cock, 7, .12, .88, 4.02, 4.68, .04, WIN, .22);
  both(cock, 5, .1, .9, 1.1, 3.4, .06, PLATE);
  g.box(DARK, .7, .24, 1.1, 0, 5.9, 2); g.cyl(DARK, [.2, 6, 1.8], [.2, 6.85, 1.8], .035, 5); g.cyl(DARK, [-.25, 6, 2.3], [-.25, 6.5, 2.3], .03, 5);
  // The turret hump, on the after roof panel with the spine and the cargo.
  g.part = 1;
  const HP = [[-10, 2.1, 5.8, 4.8], [-9.4, 2.3, 5.95, 4.8], [-7.1, 2.3, 5.95, 4.8], [-6.2, 1.7, 5.5, 4.8]], hump = block(HP, (W, t, b) => [[0, t], [.6 * W, t], [W, t - .4], [W, b], [0, b]]);
  const hr = HP.map(k => hump(k[0]));
  for (let i = 0; i < 3; i++) for (let k = 0; k < 8; k++) g.quad(hr[i][k], hr[i][(k + 1) % 8], hr[i + 1][(k + 1) % 8], hr[i + 1][k], HULL);
  for (const [i, back] of [[0, true], [3, false]]) { const p = g.part; cap(hr[i], back); g.part = p; }
  g.cyl(DARK, [0, 5.9, -8.4], [0, 6.38, -8.4], 1.05, 8, .95); g.box(HULL, 1.1, .45, 1.3, 0, 6.57, -8.3); g.box(DARK, .5, .3, .35, 0, 6.57, -7.55);
  for (const s of [-1, 1]) g.cyl(DARK, [s * .16, 6.57, -7.5], [s * .16, 6.57, -5.9], .06, 6);
  g.cyl(DARK, [.95, 5.9, -9.6], [.95, 8.2, -9.6], .05, 5, .03);
  for (let i = 0; i < 7; i++) g.box(DARK, 1.8, .3, .06, 3.4, 5, -5.2 - i * .3);
  g.box(DARK, 1.4, .18, 2.2, -3.4, 4.94, -5.9);
  g.part = 2;
  for (const z of [-1.15, -3.3]) { g.box(TARP, 2, 1.1, 2, 1.6, 5.4, z); for (const r of [.5, -.5]) g.box(DARK, 2.04, .1, 2.1, 1.6, 5.42, z, r, 0, 0); }
  for (const x of [-1.2, -1.85, -2.5]) g.cyl(CAN, [x, 4.85, -.4], [x, 5.75, -.4], .28, 9);
  g.box(DARK, 1.2, .2, 1.2, -2.8, 4.95, -2.6);
  // Flanks: strakes and panels. The port side is kept clear for the name.
  for (const s of [1, -1]) {
    for (const y of [.1, 3.95]) for (const [a, b, i] of [[-9.35, -4.45, 1], [-4.35, .75, 2], [.85, 2.95, 0]]) { g.part = s > 0 && i ? i + 2 : 0; g.box(DARK, .16, .14, b - a, s * 6.17, y, (a + b) / 2); }
    if (s > 0) for (let c = 0; c < 8; c++) { const z = -8.6 + c * 1.54; g.part = z < -4.4 ? 3 : z < .8 ? 4 : 0; if (Math.abs(z + 4.4) < .7 || Math.abs(z - .8) < .7) continue; g.box(c % 3 ? PLATE : HULL, .07, 1.5, 1.35, 6.13, 1.14, z); if (c % 2) g.box(HULL, .07, .9, 1.35, 6.13, 3.5, z); else for (let k = 0; k < 5; k++) g.box(DARK, .1, .06, 1.2, 6.16, 3.15 + k * .16, z); }
  }
  g.part = 0;
  // Belly, stern.
  g.box(DARK, 2.6, .2, 13.6, 0, -1.25, -4.4);
  for (const [x, z] of [[-2.8, -9], [2.8, -9], [-2.6, 2.4], [2.6, 2.4]]) g.box(DARK, 1.1, .22, 1.1, x, -1.26, z);
  g.box(DARK, 3.6, 1.6, .14, 0, 2.1, -12.67);
  for (let k = 0; k < 7; k++) g.box(HULL, 3.4, .08, .16, 0, 1.45 + k * .21, -12.76, .5, 0, 0);
  // Chin guns.
  for (const s of [1, -1]) { g.box(DARK, .68, .5, 3.4, s * 1.02, .55, 10.6, -.19, 0, 0); g.cyl(DARK, [s * 1.02, .82, 12], [s * 1.02, .82, 13.5], .14, 8); g.cyl(STEEL, [s * 1.02, .82, 13.5], [s * 1.02, .82, 16.5], .07, 6); }
  // Inside, seen when it opens: deck, ribs, the port wall's lamps.
  const DECK = hex(0x5d5a55);
  g.box(DECK, 11.9, .1, 12.9, 0, 0, -4.6, 0, 0, 0, .03); g.box(DARK, 11.9, 4.7, .15, 0, 2.35, 1, 0, 0, 0, .03); g.box(DARK, 11.9, 4.7, .15, 0, 2.35, -10.2, 0, 0, 0, .03);
  g.box(hex(0x55524e), .1, 4.6, 11, -5.97, 2.3, -4.6, 0, 0, 0, .03);
  for (let i = 0; i < 6; i++) { const z = -9.4 + i * 1.95; g.box(DARK, .3, 4.3, .24, -5.8, 2.1, z, 0, 0, 0, .03); if (i < 5) { g.box(hex(0xf0b060), .06, .1, 1.3, -5.88, 3.7, z + .97, 0, 0, 0, .5); g.box(hex(0x7a7468), .4, 1.1, 1.4, -5.7, .7, z + .97, 0, 0, 0, .03); } }
  for (let i = 0; i < 9; i++) g.box(DARK, 11.8, .03, .05, 0, .06, -9.8 + i * 1.3);
  // Engines, two a side.
  const COWL = [[.55, 1.02], [.2, 1.05], [.04, 1.12], [0, 1.24], [.05, 1.34], [.2, 1.4], [.95, 1.4], [1, 1.47], [1.35, 1.47], [1.4, 1.4], [2.75, 1.4], [2.8, 1.46], [3.05, 1.46], [3.1, 1.4], [4.4, 1.4], [4.45, 1.47], [4.8, 1.47], [4.85, 1.4], [5.5, 1.4], [5.95, 1.3], [6.35, 1.12], [6.45, .96], [6.4, .8]];
  const BELL = [[6.2, .8], [6.6, .84], [7.3, .93], [8.05, 1.04], [8.3, 1.08], [8.32, 1.01], [8.2, .95], [7.3, .78], [6.6, .5], [6.6, 0]];
  for (const s of [-1, 1]) {
    for (const y of [.3, 3.35]) {
      const a = [s * 6.85, y, -9.6], b = [s * 6.85, y, -10.6];
      g.tube(a, b, COWL, ENG, 22); g.tube(a, b, BELL, DARK, 18); g.tube(a, b, [[.95, 1.02], [.95, .34], [.7, .3], [.42, 0]], DARK, 16);
      for (let k = 0; k < 3; k++) g.box(DARK, .06, 2, .08, s * 6.85, y, -10.4, 0, 0, k * Math.PI / 3);
      g.box(ENG, .2, 1.1, 2.8, s * 8.23, y, -12.3);
    }
    g.box(HULL, 1.6, .5, 5.4, s * 6.9, 1.82, -12.6); g.box(DARK, .3, 4.6, 3.4, s * 6.15, 1.85, -11.8);
  }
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
