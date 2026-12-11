/**
 * kits/nuke-pack.js — a nucleus packed in three dimensions, for Cinder Halo's close-ups (`docs/teaching-pass/cinderhalo-why-audit.md`).
 *
 * A nucleus is drawn as hard balls packed as tightly as balls can pack (face-centred cubic), filled outward from the middle: the A
 * places nearest a point between four touching balls, so helium-4 is four balls each touching the other three. Distances are in
 * nucleon diameters (touching balls are 1 apart). Two nucleons touch when their centres are at most `TOUCH` apart. Which places hold
 * protons is a seeded shuffle (`protonSlots`), so a nucleus always looks the same. Pure functions; packings are cached by A.
 */

import { protonSlots } from './nuke-draw.js';

export const TOUCH = 1.05;
const CACHE = new Map();

/** The A places of a packed nucleus, `{ x, y, z }` about its centre, nearest the middle first. */
export function packNucleus(A) {
  if (CACHE.has(A)) return CACHE.get(A);
  const pts = [];
  const span = Math.ceil(Math.cbrt(A) * 1.6) + 2;
  const c = 0.5;
  for (let i = -span; i <= span; i++) for (let j = -span; j <= span; j++) for (let k = -span; k <= span; k++) {
    if ((i + j + k) % 2 !== 0) continue;
    const x = (i - c) / Math.SQRT2; const y = (j - c) / Math.SQRT2; const z = (k - c) / Math.SQRT2;
    pts.push({ x, y, z, d: x * x + y * y + z * z, key: i * 1e6 + j * 1e3 + k });
  }
  pts.sort((a, b) => a.d - b.d || a.key - b.key);
  const out = pts.slice(0, A).map(({ x, y, z }) => ({ x, y, z }));
  CACHE.set(A, out);
  return out;
}

/** For each place, the indices of the places touching it. */
export function touching(pts) {
  const lim = TOUCH * TOUCH;
  return pts.map((p, i) => {
    const out = [];
    for (let j = 0; j < pts.length; j++) {
      if (j === i) continue;
      const dx = p.x - pts[j].x; const dy = p.y - pts[j].y; const dz = p.z - pts[j].z;
      if (dx * dx + dy * dy + dz * dz <= lim) out.push(j);
    }
    return out;
  });
}

/** The average number of nucleons each nucleon touches. */
export function meanTouching(A) {
  const t = touching(packNucleus(A));
  return t.reduce((s, l) => s + l.length, 0) / A;
}

/** A packed nucleus of Z protons and N neutrons: its places, which are protons, and who touches whom. */
export function nucleusOf(Z, N, seed = 'pack') {
  const A = Z + N;
  const pts = packNucleus(A);
  return { Z, N, A, pts, isP: protonSlots(Z, N, `${seed}:${Z}:${N}`), touch: touching(pts), R: Math.max(...pts.map(p => Math.hypot(p.x, p.y, p.z))) + 0.5 };
}

/** A place turned about the vertical by `a` (radians) and tipped toward the viewer by `tip`. */
export function turned(p, a, tip = 0) {
  const ca = Math.cos(a); const sa = Math.sin(a);
  const x = p.x * ca - p.y * sa; const y0 = p.x * sa + p.y * ca;
  const ct = Math.cos(tip); const st = Math.sin(tip);
  return { x, y: y0 * ct - p.z * st, z: y0 * st + p.z * ct };
}

/**
 * Liquid-drop estimates per nucleon, in MeV: the hold of the strong force (volume less surface) and the push between protons. The
 * standard fitted coefficients (15.8, 18.3, 0.714 MeV). A model, stated as one where it is shown.
 */
export function dropPerNucleon(Z, N) {
  const A = Z + N;
  const c = Math.cbrt(A);
  return { hold: 15.8 - 18.3 / c, push: (0.714 * Z * (Z - 1)) / (A * c) };
}
