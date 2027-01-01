/**
 * avalon-shape.js — the outside of the Avalon, written down once.
 *
 * Every picture of the ship is built from this list of parts: the ship that flies and lands in the 3D worlds (`src/three/ship-exterior.js`, and
 * through it the films and the 3D Off sprites) and the one on the landing page (`src/landing/build.js`). Change a part here and it changes in
 * all of them. `verify:avalon` holds that, and `node tools/avalon-views.mjs <dir>` shows them side by side.
 *
 * It is numbers and arrays only, with nothing to load, because the landing page carries it inside index.html. Metres, ship-local: +z the bow,
 * +x starboard, the deck at y = 0. The legs and the stair are not here: they reach for the ground, so they belong to the 3D ship, and in
 * flight they are folded away.
 */
import { HULL, HULL_WINDOWS, AIRLOCK_HATCH } from '../three/ship-rooms.js';

/** Outer face of the side plating. */
export const OUT_X = HULL.maxX + HULL.plate;               // 6.1
/** The belly of the mid-body, and its roof. */
export const BELLY_Y = -1.15;
export const ROOF_Y = 4.85;
/** The body's stern plate, and the blunt tip of the nose. */
export const STERN_Z = -12.6;
export const TIP_Z = 16.0;
/** The chin guns reach a little past the tip. */
export const BARREL_TIP_Z = 16.55;
/** Engine nacelles: two a side, stacked, their fronts level at `front`. */
export const NAC = { x: 6.85, ys: [0.3, 3.35], r: 1.4, band: 1.47, front: -9.6, len: 8.32 };

/* ------------------------------------------------------------ the hull loft */

/*
 * The hull is ONE loft: a faceted cross-section, the same ten points a side
 * everywhere, whose parameters are keyed along z. From the stern to z 3.2 it
 * is the mid-body — the interior's own plate on the flanks, chamfered at the
 * roof and the belly. Forward of that it narrows and drops into the nose, a
 * channel opens down each flank, and the belly rises into a chin.
 *
 * Half-profile, starboard, top to bottom:
 *   ridge · top shoulder · upper chine · channel top · channel back wall (2)
 *   · channel bottom · lower chine · belly shoulder · keel
 */
const BODY = {
  W: OUT_X, xTop: 5.2, yRidge: ROOF_Y, yTop: ROOF_Y, yCU: 4.3,
  yGT: 3.1, yGB: 2.9, gd: 0, yCL: -0.45, xBot: 4.9, yBot: BELLY_Y
};
export const KEYS = [
  { z: STERN_Z, ...BODY },
  { z: 3.2, ...BODY },
  { z: 5.0, W: 5.35, xTop: 3.6, yRidge: 5.0, yTop: 4.72, yCU: 4.05, yGT: 2.95, yGB: 2.25, gd: 0.28, yCL: -0.3, xBot: 4.2, yBot: BELLY_Y },
  { z: 9.0, W: 3.25, xTop: 1.9, yRidge: 4.15, yTop: 3.95, yCU: 3.45, yGT: 2.75, yGB: 2.15, gd: 0.26, yCL: 0.8, xBot: 2.2, yBot: 0.4 },
  { z: 13.0, W: 1.8, xTop: 0.95, yRidge: 3.35, yTop: 3.2, yCU: 2.85, yGT: 2.5, yGB: 2.0, gd: 0.18, yCL: 1.3, xBot: 1.1, yBot: 0.95 },
  { z: TIP_Z, W: 0.75, xTop: 0.35, yRidge: 2.75, yTop: 2.65, yCU: 2.45, yGT: 2.25, yGB: 1.95, gd: 0.02, yCL: 1.5, xBot: 0.42, yBot: 1.28 }
];
const PARAMS = Object.keys(BODY);

/** The hull's cross-section parameters at `z`, interpolated between keys. */
export function paramsAt(z) {
  const zc = Math.max(KEYS[0].z, Math.min(KEYS[KEYS.length - 1].z, z));
  let i = 0;
  while (i < KEYS.length - 2 && zc > KEYS[i + 1].z) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = (zc - a.z) / (b.z - a.z);
  const out = { z };
  for (const k of PARAMS) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}

function halfProfile(p) {
  return [
    [0, p.yRidge], [p.xTop, p.yTop], [p.W, p.yCU], [p.W, p.yGT],
    [p.W - p.gd, p.yGT - 0.08], [p.W - p.gd, p.yGB + 0.08], [p.W, p.yGB],
    [p.W, p.yCL], [p.xBot, p.yBot], [0, p.yBot]
  ];
}

/**
 * A closed ring from a starboard half-profile, counter-clockwise seen from the
 * bow: the top centre, down the port side, the bottom centre, up starboard.
 * For a half of n points the starboard point i sits at index 2(n-1) - i.
 */
export function ringFromHalf(h, z) {
  const out = [[h[0][0], h[0][1], z]];
  for (let i = 1; i < h.length - 1; i++) out.push([-h[i][0], h[i][1], z]);
  out.push([0, h[h.length - 1][1], z]);
  for (let i = h.length - 2; i >= 1; i--) out.push([h[i][0], h[i][1], z]);
  return out;
}

export const hullRing = z => ringFromHalf(halfProfile(paramsAt(z)), z);

/** Starboard facets of the hull ring, by index (facet k runs ring[k] → ring[k+1]). */
export const F = { lowChamfer: 10, lowFlank: 11, chanLow: 12, chanBack: 13, chanTop: 14, upFlank: 15, chine: 16, top: 17 };

/** The underside of the hull at (x, z): the belly, or its chamfer. */
export function bottomAt(x, z) {
  const p = paramsAt(z);
  const ax = Math.abs(x);
  if (ax <= p.xBot) return p.yBot;
  return p.yBot + (Math.min(ax, p.W) - p.xBot) / Math.max(1e-3, p.W - p.xBot) * (p.yCL - p.yBot);
}

/* ------------------------------------------------------------ triangle kit */

export function quadInto(tris, a, b, c, d) { tris.push([a, b, c], [a, c, d]); }

/** A six-sided solid from a base quad and a top quad, both CCW seen from outside the top. */
function hexaTris(b, t) {
  const tris = [];
  quadInto(tris, t[0], t[1], t[2], t[3]);
  quadInto(tris, b[0], b[3], b[2], b[1]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quadInto(tris, b[i], b[j], t[j], t[i]);
  }
  return tris;
}

/** The same triangles on the port side: mirrored in x, wound the other way. */
const mirrorTris = tris => { const m = p => [-p[0], p[1], p[2]]; return tris.map(([a, b, c]) => [m(a), m(c), m(b)]); };

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const along = (a, d, s) => [a[0] + d[0] * s, a[1] + d[1] * s, a[2] + d[2] * s];
const size = a => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);

/**
 * A plate bolted to facet `k` of a ring function, covering u (across the
 * facet, 0…1) and z. It stands `t` proud, its top edge chamfered in by
 * `inset` metres, and its foot is sunk a centimetre so no seam shows.
 */
function plateTris(ringFn, k, u0, u1, za, zb, t, inset = 0.05) {
  const at = (u, z) => { const r = ringFn(z), a = r[k], b = r[(k + 1) % r.length]; return along(a, sub(b, a), u); };
  const base = [at(u0, za), at(u1, za), at(u1, zb), at(u0, zb)];
  const e = sub(base[1], base[0]), f = sub(base[3], base[0]);
  const c = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = size(c), n = c.map(v => v / l);
  const width = size(e) / Math.max(1e-3, u1 - u0);
  const du = Math.min((u1 - u0) * 0.3, inset / Math.max(1e-3, width));
  const dz = Math.min((zb - za) * 0.3, inset);
  const top = [at(u0 + du, za + dz), at(u1 - du, za + dz), at(u1 - du, zb - dz), at(u0 + du, zb - dz)].map(p => along(p, n, t));
  return hexaTris(base.map(p => along(p, n, -0.012)), top);
}

/* ---------------------------------------------------------- the other blocks */

const cockHalf = (W, top, base) => [[0, top + 0.05], [0.55 * W, top], [W, top - 0.5], [W, base], [0, base]];
const COCK = [
  { z: 0.9, W: 3.3, top: 5.75, base: 4.6 },
  { z: 3.8, W: 3.0, top: 5.75, base: 4.6 },
  { z: 7.4, W: 1.3, top: 4.35, base: 3.8 }
];
const cockAt = z => {
  const i = z <= COCK[1].z ? 0 : 1;
  const a = COCK[i], b = COCK[i + 1];
  const t = Math.max(0, Math.min(1, (z - a.z) / (b.z - a.z)));
  const L = k => a[k] + (b[k] - a[k]) * t;
  return ringFromHalf(cockHalf(L('W'), L('top'), L('base')), z);
};

const humpHalf = (W, top, base) => [[0, top], [0.6 * W, top], [W, top - 0.4], [W, base], [0, base]];
const HUMP = [
  { z: -11.2, W: 1.8, top: 5.6 }, { z: -10.4, W: 2.3, top: 5.95 },
  { z: -7.1, W: 2.3, top: 5.95 }, { z: -6.2, W: 1.7, top: 5.55 }
];

/*
 * A nacelle is lathed from one profile: in at the throat, round the lip,
 * aft along a banded cowling, and in over the rear face. [radius, metres aft
 * of the lip]. The nozzle bell and the intake are lathed the same way in the
 * dark, burnt plate.
 */
const COWL = [
  [1.02, 0.55], [1.05, 0.2], [1.12, 0.04], [1.24, 0.0], [1.34, 0.05], [1.40, 0.2],
  [1.40, 0.95], [1.47, 1.0], [1.47, 1.35], [1.40, 1.4],
  [1.40, 2.75], [1.46, 2.8], [1.46, 3.05], [1.40, 3.1],
  [1.40, 4.4], [1.47, 4.45], [1.47, 4.8], [1.40, 4.85],
  [1.40, 5.5], [1.30, 5.95], [1.12, 6.35], [0.96, 6.45], [0.86, 6.4]
];
const BELL = [
  [0.80, 6.2], [0.84, 6.6], [0.93, 7.3], [1.04, 8.05], [1.08, NAC.len - 0.02],
  [1.01, NAC.len], [0.95, 8.2], [0.78, 7.3], [0.6, 6.7], [0.42, 6.5]
];
const INTAKE = [[1.0, 0.95], [1.02, 0.5]];
const HUB = [[0.001, 0.42], [0.3, 0.72], [0.34, 0.95]];

/** The same throws of the dice every time (`makeRng` of `three/materials/pbr-kit.js`): which plates are gone, which are vents. */
function dice(a) {
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------ the parts list */

/**
 * Hand every part of the ship but the hull's own skin to `k`, which makes them out of whatever it draws with:
 *
 *   tris(mat, [[a, b, c], ...])                     loose triangles, wound to face out
 *   loft(mat, rings)                                a faceted solid through rings, its ends closed
 *   box(mat, w, h, d, x, y, z, rx, ry, rz)          turned by rx, then ry, then rz (three's 'XYZ')
 *   rod(mat, a, b, r, sides, r2)                    a round bar from a to b, r2 thick at b
 *   drum(mat, r top, r foot, h, sides, x, y, z, { ry, rz })   an upright cylinder about its middle
 *   lathe(mat, profile, cx, cy, wrap)               a round body about a line along z: [radius, metres aft of NAC.front]; `wrap` lays its picture round it
 *   ball(mat, r, x, y, z), disc(mat, r, sides, x, y, z, face), pane(mat, w, h, x, y, z, face), hoop(mat, r, thick, x, y, z, side)
 *                                                   `face` is the way it looks: '+x', '-x', '-y', '+z' or '-z'
 *
 * Materials: hull, plate, engine, dark, steel, glass, tarp, can, hazard; lit: port, nozzle, red, green, amber.
 */
export function avalonParts(k) {
  const { box, rod } = k;
  const both = (mat, t) => { k.tris(mat, t); k.tris(mat, mirrorTris(t)); };
  const rnd = dice(9127);
  const H = AIRLOCK_HATCH, hy0 = H.y - H.h / 2, hy1 = H.y + H.h / 2;

  /* ---- armour on the nose: plates on its facets, two tones ---- */
  for (const [za, zb] of [[5.0, 9.0], [9.0, 13.0]]) {
    const mid = (za + zb) / 2;
    both('plate', plateTris(hullRing, F.chine, 0.08, 0.92, za + 0.3, mid - 0.08, 0.07, 0.06));
    both('hull', plateTris(hullRing, F.chine, 0.08, 0.92, mid + 0.08, zb - 0.35, 0.07, 0.06));
    both(zb < 10 ? 'hull' : 'plate', plateTris(hullRing, F.upFlank, 0.1, 0.9, za + 0.45, zb - 0.4, 0.06, 0.04));
    both('plate', plateTris(hullRing, F.lowFlank, 0.12, 0.9, za + 0.35, mid - 0.1, 0.08, 0.07));
    both(za < 6 ? 'hull' : 'plate', plateTris(hullRing, F.lowFlank, 0.12, 0.9, mid + 0.1, zb - 0.3, 0.08, 0.07));
    both('hull', plateTris(hullRing, F.top, 0.12, 0.8, za + 0.6, zb - 0.6, 0.05, 0.05));
  }
  // A pipe run along the back of each channel, on brackets.
  {
    const chanPt = z => { const r = hullRing(z), a = r[F.chanBack], m = along(a, sub(r[F.chanBack + 1], a), 0.5); return [m[0] + 0.09, m[1], m[2]]; };
    const pts = [5.4, 9.0, 12.6].map(chanPt);
    for (const s of [1, -1]) {
      const P = pts.map(p => [p[0] * s, p[1], p[2]]);
      for (let i = 0; i < P.length - 1; i++) rod('dark', P[i], P[i + 1], 0.075, 8);
      for (let z = 5.9; z < 12.4; z += 1.3) {
        const c = chanPt(z);
        box('dark', 0.16, 0.22, 0.1, s * (c[0] - 0.02), c[1], z);
      }
    }
  }

  /* ---- chin guns and the sensor in the tip ---- */
  for (const s of [1, -1]) {
    const x0 = 0.68, x1 = 1.36, za = 8.9, zb = 12.3;
    const topY = z => bottomAt(1.0, z) + 0.1;
    const botY = z => bottomAt(1.0, z) - 0.36;
    const b = [[x0, botY(za), za], [x1, botY(za), za], [x1, botY(zb), zb], [x0, botY(zb), zb]];
    // Base CCW seen from below (outside the underside), top CCW seen from above.
    const podTris = hexaTris(
      [b[0], b[3], b[2], b[1]],
      [[x0, topY(za), za], [x0, topY(zb), zb], [x1, topY(zb), zb], [x1, topY(za), za]]
    );
    k.tris('dark', s > 0 ? podTris : mirrorTris(podTris));
    const by = (botY(zb) + bottomAt(1.0, zb)) / 2 - 0.06;
    rod('dark', [s * 1.02, by, zb - 0.3], [s * 1.02, by, 13.5], 0.13, 10);
    rod('steel', [s * 1.02, by, 13.5], [s * 1.02, by, 16.3], 0.065, 8);
    rod('dark', [s * 1.02, by, 16.3], [s * 1.02, by, BARREL_TIP_Z], 0.1, 8);
  }
  rod('dark', [0, 1.62, TIP_Z - 0.1], [0, 1.62, TIP_Z + 0.42], 0.11, 10);
  box('glass', 0.7, 0.16, 0.04, 0, 2.28, TIP_Z + 0.02);

  /* ---- the cockpit: a raised faceted block where the nose meets the body ---- */
  k.loft('hull', COCK.map(c => cockAt(c.z)));
  // Cockpit ring: 0 top, 1-3 port, 4 keel, 5 base, 6 chine, 7 top shoulder (starboard).
  // Slit ports down the chamfers, and a pair raked forward as a windscreen.
  for (const [za, zb] of [[1.3, 1.95], [2.1, 2.75], [2.9, 3.5]]) {
    both('dark', plateTris(cockAt, 6, 0.26, 0.78, za - 0.05, zb + 0.05, 0.02, 0.0));
    both('glass', plateTris(cockAt, 6, 0.32, 0.72, za, zb, 0.035, 0.0));
  }
  both('dark', plateTris(cockAt, 6, 0.36, 0.84, 3.95, 5.05, 0.02, 0.0));
  both('glass', plateTris(cockAt, 6, 0.42, 0.78, 4.0, 5.0, 0.035, 0.0));
  both('dark', plateTris(cockAt, 7, 0.08, 0.92, 3.95, 4.65, 0.02, 0.0));
  both('glass', plateTris(cockAt, 7, 0.12, 0.88, 4.0, 4.6, 0.035, 0.0));
  // Armour over the cockpit sides, and a sensor blister on its roof.
  both('plate', plateTris(cockAt, 5, 0.1, 0.9, 1.1, 3.4, 0.06, 0.05));
  both('plate', plateTris(cockAt, 7, 0.15, 0.9, 1.2, 3.3, 0.05, 0.05));
  box('dark', 0.7, 0.24, 1.1, 0, 5.9, 2.0);
  rod('dark', [0.2, 6.0, 1.8], [0.2, 6.65, 1.8], 0.03, 6);
  rod('dark', [-0.25, 6.0, 2.3], [-0.25, 6.4, 2.3], 0.025, 6);

  /* ---- the dorsal spine and the turret hump aft ---- */
  const spine = [[-1.0, ROOF_Y - 0.05], [1.0, ROOF_Y - 0.05], [0.72, ROOF_Y + 0.42], [-0.72, ROOF_Y + 0.42]];
  k.loft('hull', [STERN_Z + 0.4, -4.8].map(z => spine.map(([x, y]) => [x, y, z])));
  // Rib plates across the spine.
  for (let z = -5.2; z > STERN_Z + 0.6; z -= 1.1) box('dark', 1.7, 0.36, 0.1, 0, ROOF_Y + 0.25, z);
  k.loft('hull', HUMP.map(h => ringFromHalf(humpHalf(h.W, h.top, ROOF_Y - 0.1), h.z)));
  both('plate', plateTris(z => ringFromHalf(humpHalf(2.3, 5.95, ROOF_Y - 0.1), z), 6, 0.1, 0.9, -10.2, -7.3, 0.05, 0.05));
  // A squat turret on the hump: an eight-sided ring, a gun housing, twin barrels.
  {
    const tz = -8.6, ty = 5.95;
    k.drum('dark', 0.95, 1.05, 0.42, 8, 0, ty + 0.2, tz, { ry: Math.PI / 8 });
    box('hull', 1.1, 0.45, 1.3, 0, ty + 0.62, tz + 0.1);
    box('dark', 0.5, 0.3, 0.35, 0, ty + 0.62, tz + 0.85);
    for (const s of [-1, 1]) rod('dark', [s * 0.16, ty + 0.62, tz + 0.9], [s * 0.16, ty + 0.62, tz + 2.5], 0.055, 8);
    // The mast and its obstruction lamp; a whip beside it.
    rod('dark', [0.95, ty, -10.0], [0.95, ty + 2.3, -10.0], 0.05, 6, 0.03);
    k.ball('red', 0.08, ...MAST_LAMP);
    rod('dark', [-1.0, ty - 0.1, -10.5], [-1.0, ty + 1.5, -10.5], 0.02, 5, 0.012);
    box('dark', 0.5, 0.08, 0.5, -1.2, ty + 0.05, -7.6);
  }

  /* ---- deck cargo: two tarped crates with X-straps, a rack of canisters ---- */
  for (const cz of [-1.15, -3.45]) {
    const cx = 1.4, w = 2.0, h = 1.1, d = 2.05, y0 = ROOF_Y;
    box('tarp', w, h, d, cx, y0 + h / 2, cz);
    box('tarp', w + 0.12, 0.22, d + 0.12, cx, y0 + 0.11, cz);
    // Folds where the tarp is pulled tight over the top edges.
    box('tarp', w + 0.05, 0.08, 0.14, cx, y0 + h, cz - d / 2 + 0.06, 0.6, 0, 0);
    box('tarp', w + 0.05, 0.08, 0.14, cx, y0 + h, cz + d / 2 - 0.06, -0.6, 0, 0);
    const a = Math.atan2(h, d);
    for (const sx of [1, -1]) {
      // X across the long faces...
      for (const r of [a, -a]) box('dark', 0.03, 0.1, Math.hypot(h, d) - 0.1, cx + sx * (w / 2 + 0.012), y0 + h / 2, cz, r, 0, 0);
    }
    // ...and over the top.
    const b = Math.atan2(w, d);
    for (const r of [b, -b]) box('dark', 0.1, 0.03, Math.hypot(w, d) - 0.15, cx, y0 + h + 0.012, cz, 0, r, 0);
    // Tie-downs at the corners.
    for (const [ox, oz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) box('dark', 0.16, 0.12, 0.16, cx + ox * (w / 2 + 0.1), y0 + 0.06, cz + oz * (d / 2 + 0.1));
  }
  for (const [x, z] of [[0.6, 0.38], [1.25, 0.38], [1.9, 0.38]]) {
    k.drum('can', 0.27, 0.27, 0.86, 12, x, ROOF_Y + 0.43, z);
    k.drum('dark', 0.1, 0.12, 0.1, 8, x, ROOF_Y + 0.9, z);
  }
  box('dark', 2.1, 0.06, 0.08, 1.25, ROOF_Y + 0.62, 0.7);
  box('dark', 2.1, 0.06, 0.08, 1.25, ROOF_Y + 0.62, 0.06);
  k.drum('can', 0.24, 0.24, 1.0, 12, -0.9, ROOF_Y + 0.24, 0.35, { rz: Math.PI / 2 });

  /* ---- the roof: hatches, vents, a radiator bank ---- */
  box('dark', 1.2, 0.12, 1.2, -2.8, ROOF_Y + 0.06, -2.0);
  box('dark', 1.0, 0.1, 1.0, -2.8, ROOF_Y + 0.17, -2.0);
  box('dark', 1.4, 0.18, 2.2, -3.4, ROOF_Y + 0.09, -5.6);
  for (let i = 0; i < 7; i++) box('dark', 1.8, 0.3, 0.06, 3.4, ROOF_Y + 0.15, -5.2 - i * 0.3);
  box('hull', 2.1, 0.08, 2.2, 3.4, ROOF_Y + 0.02, -6.1);
  box('plate', 2.6, 0.06, 3.0, -3.3, ROOF_Y + 0.02, 1.6);

  /* ---- the flanks: strakes, panels, vents, pipes ---- */
  const hatchClear = z => z > H.z - 1.05 && z < H.z + 1.05;
  const portClear = (z, y0, y1) => HULL_WINDOWS.some(w => {
    const hw = (w.r ? w.r : w.w / 2) + 0.3, hh = (w.r ? w.r : w.h / 2) + 0.25;
    return Math.abs(z - w.z) < hw + 0.7 && y1 > w.y - hh && y0 < w.y + hh;
  });
  const FLANK_Z0 = NAC.front + 0.25, FLANK_Z1 = 2.95;
  for (const s of [1, -1]) {
    const x = s * OUT_X;
    // Rub strakes, broken round the hatch on the starboard side.
    const runs = s > 0 ? [[FLANK_Z0, H.z - 0.95], [H.z + 0.95, FLANK_Z1]] : [[FLANK_Z0, FLANK_Z1]];
    for (const [z0, z1] of runs) {
      for (const y of [0.1, 3.95]) box('dark', 0.16, 0.14, z1 - z0, x + s * 0.07, y, (z0 + z1) / 2);
    }
    // Panels: two courses of plate, some missing, some vents.
    const cols = 8, cw = (FLANK_Z1 - FLANK_Z0) / cols;
    for (let c = 0; c < cols; c++) {
      const z0 = FLANK_Z0 + c * cw + 0.06, z1 = z0 + cw - 0.12, zc = (z0 + z1) / 2;
      for (const [y0, y1] of [[0.34, 1.92], [2.04, 3.8]]) {
        if (s > 0 && (hatchClear(z0) || hatchClear(z1) || (z0 < H.z && z1 > H.z))) continue;
        if (s < 0 && portClear(zc, y0, y1)) continue;
        const roll = rnd();
        if (roll < 0.14) continue;                     // a plate long gone
        if (roll < 0.3) {
          // A louvred vent: a dark recess with slats across it.
          const vh = Math.min(0.9, y1 - y0 - 0.3), vw = Math.min(1.1, z1 - z0 - 0.2), vy = (y0 + y1) / 2;
          box('dark', 0.08, vh + 0.12, vw + 0.12, x + s * 0.04, vy, zc);
          for (let i = 0; i < 5; i++) box('hull', 0.1, 0.05, vw, x + s * 0.09, vy - vh / 2 + 0.1 + i * (vh - 0.2) / 4, zc, 0, 0, s * 0.5);
          continue;
        }
        box(roll < 0.62 ? 'plate' : 'hull', 0.06, y1 - y0, z1 - z0, x + s * 0.03, (y0 + y1) / 2, zc);
      }
    }
    // A pipe run under the upper strake, on brackets.
    const pr = s > 0 ? [[FLANK_Z0 + 0.3, 2.4]] : [[FLANK_Z0 + 0.3, -7.2], [-5.6, 2.4]];
    for (const [z0, z1] of pr) {
      rod('dark', [x + s * 0.2, 3.55, z0], [x + s * 0.2, 3.55, z1], 0.07, 8);
      for (let z = z0 + 0.4; z < z1; z += 1.5) box('dark', 0.24, 0.1, 0.1, x + s * 0.12, 3.55, z);
    }
    // Service boxes low on the flank, forward.
    box('dark', 0.3, 0.6, 1.0, x + s * 0.15, 0.95, 1.9);
    box('dark', 0.22, 0.34, 0.6, x + s * 0.11, 1.5, 0.9);
    rod('dark', [x + s * 0.12, 0.65, 1.4], [x + s * 0.12, 0.65, -1.0], 0.045, 6);
  }

  /* ---- the belly: keel, housings ---- */
  box('dark', 2.6, 0.2, 13.6, 0, BELLY_Y - 0.1, -4.4);
  for (const [x, z] of [[-2.8, -9.0], [2.8, -9.0], [-2.6, 2.4], [2.6, 2.4], [0, -11.4]]) box('dark', 1.1, 0.22, 1.1, x, BELLY_Y - 0.11, z);
  for (const s of [-1, 1]) k.disc('amber', 0.12, 8, s * 2.6, BELLY_Y - 0.225, 2.4, '-y');

  /* ---- the stern plate, between the engines ---- */
  {
    const z = STERN_Z;
    box('dark', 3.6, 1.6, 0.14, 0, 2.1, z - 0.07);
    for (let i = 0; i < 7; i++) box('hull', 3.4, 0.08, 0.16, 0, 1.45 + i * 0.21, z - 0.16, 0.5, 0, 0);
    box('dark', 1.3, 1.0, 0.18, -2.6, 0.2, z - 0.09);
    box('dark', 1.3, 1.0, 0.18, 2.6, 0.2, z - 0.09);
    box('plate', 2.2, 0.9, 0.08, 0, 0.1, z - 0.04);
    box('plate', 4.4, 0.7, 0.08, 0, 3.8, z - 0.04);
    for (const s of [-1, 1]) k.ball('amber', 0.07, s * 4.9, 4.6, z - 0.05);
  }

  /* ---- ports: the portholes on the port side ---- */
  for (const w of HULL_WINDOWS) {
    const x = w.side * (OUT_X + 0.012), face = w.side > 0 ? '+x' : '-x';
    if (w.r) {
      k.disc('port', w.r, 18, x, w.y, w.z, face);
      k.hoop('dark', w.r + 0.06, 0.06, w.side * (OUT_X + 0.03), w.y, w.z, w.side);
    } else {
      k.pane('port', w.w, w.h, x, w.y, w.z, face);
      // A slot: a frame of four bars round it.
      const fx = w.side * (OUT_X + 0.04);
      for (const s of [-1, 1]) {
        box('dark', 0.08, 0.09, w.w + 0.18, fx, w.y + s * (w.h / 2 + 0.045), w.z);
        box('dark', 0.08, w.h, 0.09, fx, w.y, w.z + s * (w.w / 2 + 0.045));
      }
    }
  }

  /* ---- navigation lamps: red to port, green to starboard ---- */
  k.ball('red', 0.1, -NAV_LAMP[0], NAV_LAMP[1], NAV_LAMP[2]);
  k.ball('green', 0.1, ...NAV_LAMP);

  /* ---- round the airlock hatch ---- */
  {
    // A surround proud of the plate, a sill plate for the stair to land on.
    const fx = OUT_X + 0.11;
    for (const s of [-1, 1]) box('dark', 0.22, H.h + 0.42, 0.18, fx, H.y + 0.05, H.z + s * (H.w / 2 + 0.09));
    box('dark', 0.22, 0.2, H.w + 0.36, fx, hy1 + 0.1, H.z);
    box('dark', 0.3, 0.08, H.w + 0.36, OUT_X + 0.15, hy0 - 0.04, H.z);
    box('hazard', 0.02, 0.1, H.w + 0.3, OUT_X + 0.225, hy1 + 0.1, H.z);
    // A hood over it, and the work lamp under the hood.
    box('hull', 0.5, 0.07, H.w + 0.9, OUT_X + 0.25, hy1 + 0.42, H.z, 0, 0, -0.12);
    box('dark', 0.14, 0.1, 0.4, OUT_X + 0.34, hy1 + 0.32, H.z);
    k.pane('amber', 0.34, 0.1, OUT_X + 0.34, hy1 + 0.268, H.z, '-y');
    // The cycle panel beside the hatch.
    box('dark', 0.1, 0.45, 0.32, OUT_X + 0.05, 1.35, H.z + H.w / 2 + 0.55);
    k.pane('amber', 0.06, 0.06, OUT_X + 0.102, 1.48, H.z + H.w / 2 + 0.55, '+x');
  }

  /* ---- engines ---- */
  for (const s of [-1, 1]) {
    const cx = s * NAC.x;
    for (const cy of NAC.ys) {
      k.lathe('engine', COWL, cx, cy, true);
      k.lathe('dark', BELL, cx, cy);
      k.lathe('dark', INTAKE, cx, cy);
      k.lathe('dark', HUB, cx, cy);
      k.disc('dark', 1.01, 32, cx, cy, NAC.front - 0.95, '+z');
      // Stator vanes across the throat.
      for (let i = 0; i < 3; i++) box('dark', 0.05, 2.0, 0.07, cx, cy, NAC.front - 0.8, 0, 0, i * Math.PI / 3);
      k.disc('nozzle', 0.44, 20, cx, cy, NAC.front - 6.52, '-z');
      // Actuators round the nozzle's neck.
      for (let i = 0; i < 4; i++) {
        const ang = Math.PI / 4 + i * Math.PI / 2;
        const ux = Math.cos(ang), uy = Math.sin(ang);
        rod('steel', [cx + ux * 1.12, cy + uy * 1.12, NAC.front - 5.9], [cx + ux * 0.98, cy + uy * 0.98, NAC.front - 7.2], 0.05, 6);
      }
      // An access plate on the outboard side of the cowling.
      box('engine', 0.2, 1.1, 2.8, cx + s * (NAC.r - 0.02), cy, NAC.front - 2.1 - (cy > 1 ? 0.3 : 1.6));
    }
    // The saddle between the two nacelles and the hull.
    box('hull', 1.6, 0.5, 5.4, s * (OUT_X + 0.8), (NAC.ys[0] + NAC.ys[1]) / 2, NAC.front - 3.0);
    box('dark', 0.3, 4.6, 3.4, s * (OUT_X + 0.05), 1.85, NAC.front - 2.2);
  }
}

/** The lamps: on the mast, and the starboard one of the pair at the shoulders (the port one is its mirror image). */
export const MAST_LAMP = [0.95, 8.31, -10.0];
export const NAV_LAMP = [5.37, 4.07, 5.0];
