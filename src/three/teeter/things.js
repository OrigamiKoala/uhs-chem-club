/**
 * teeter/things.js — the loose things people have left about the works, scanned from real ones (`pictures.js`): casks, crates, tools, lamps, furniture. What stands
 * on a floor brings its collider.
 */

import * as THREE from 'three';
import { pieceGeometry, pieceSize, BARE } from './pictures.js';
import { WALL_IN } from './host-plan.js';

/** A scanned thing as it is seen from past thirty metres. */
export const coarse = name => pieceGeometry(name, Math.max(...pieceSize(name)) * 0.09);

const Q = new THREE.Quaternion(), E = new THREE.Euler();
/** A scanned thing on (x, y, z), turned by `ry` and scaled by `k`; `lean` tips it back (radians) about its foot, after the turn. */
export function thing(A, name, x, y, z, ry = 0, k = 1, { lean = 0, key = BARE.has(name) ? 'sack' : 'props', solid = true } = {}) {
  A.geo(key, pieceGeometry(name), new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(lean, ry, 0, 'YXZ')), new THREE.Vector3(k, k, k)), { solid, plain: () => coarse(name) });
}

/** A filled sack of `w` x `h` x `d` metres lying flat, its middle on the origin. */
export function sackGeometry(w, h, d, plain = false) {
  const [a, b, c] = pieceSize('sack'), g = plain ? coarse('sack') : pieceGeometry('sack');
  g.translate(0, -b / 2, 0); g.rotateY(Math.PI / 2); g.scale(w / c, h / b, d / a); return g;
}
/** The same, laid. */
export const sack = (A, size, m) => A.geo('sack', sackGeometry(...size), m, { plain: () => sackGeometry(...size, true) });

const CASKS = ['barrel', 'barrelb', 'cask'];
/** A cask standing on (x, y, z). */
export function barrel(A, x, y, z) { const n = A.casks = (A.casks || 0) + 1; thing(A, CASKS[n % 3], x, y, z, n * 1.7, 0.92); }

/**
 * What lies in each room, in the host's frame: [name, x, y, z, turn, scale, collider, lean]. A collider is a radius, or [half width, half depth], or 0 for what stands
 * on something else or against a wall already closed off.
 */
const H = Math.PI / 2;
const ROOM_THINGS = {
  'site-1': X => [['crate', -X + 0.55, 0, 8.35, H, 1.15, [0.28, 0.5]], ['basketb', -X + 0.5, 0.40, 8.3, 0.6, 1.1, 0], ['truck', X - 0.35, 0, 4.4, -H, 1, 0.42], ['bucket', X - 0.55, 0, 7.15, 0.7, 1, 0.24], ['broom', X + 0.14, 0, 2.6, -H, 1, 0.2, -0.13], ['oillamp', X - 0.45, 0.84, 8.5, 0, 0.8, 0]],
  'site-2': X => [['crateb', -X + 0.35, 0, -1.7, 0, 1, [0.3, 0.6]], ['crateb', X - 0.4, 0, 4.9, 0.06, 1.05, [0.32, 0.64]], ['basket', X - 0.4, 0.49, 4.7, 0.4, 1.2, 0], ['stool', X - 0.5, 0, -0.6, 0.3, 1.05, 0.26], ['spade', X + 0.2, 0, 0.35, -H, 1.1, 0.16, -0.12], ['can', X - 0.4, 0.49, 5.25, 1.2, 1, 0]],
  'site-3': X => [['barrelb', -X + 0.4, 0, 8.9, 0.4, 0.95, 0.38], ['tub', -X + 0.45, 0, 7.9, 0, 1.05, 0.34], ['bucket', X - 0.4, 0, 6.5, 1.1, 1, 0.24], ['bench', X - 0.15, 0, 8.2, -H, 1.05, [0.3, 0.62]], ['broom', -X - 0.14, 0, 7.05, H, 1, 0.2, -0.13], ['can', X - 0.15, 0.47, 8.5, 0.4, 1, 0]],
  'site-4': X => [['crate', -X + 0.8, 0.602, 7.6, 0.1, 1, 0], ['basketb', X - 1.85, 0.93, 7.35, 0.3, 1, 0], ['oillamp', X - 0.9, 0.93, 5.9, 0.4, 0.85, 0], ['stool', X - 2.55, 0, 6.6, 0.8, 1.05, 0.26], ['jug', X - 0.95, 0.93, 7.4, 2.2, 0.9, 0]],
  'site-5': X => [['tallclock', X - 0.12, 0, 7.4, -H, 1.02, [0.24, 0.36]], ['oillamp', -X + 0.55, 1.05, 3.95, 0.5, 0.75, 0], ['crate', -X + 0.35, 0, 5.4, H, 1.1, [0.26, 0.48]], ['basket', -X + 0.35, 0.385, 5.35, 1.5, 1.1, 0], ['hatchet', -3.6, 0.48, -1.9, 1.2, 1.2, 0, 1.45], ['bucket', -X + 0.45, 0, -0.5, 0.3, 1, 0.24]],
  'site-6': X => [['table', X - 0.15, 0, 6.1, H, 1.05, [0.4, 0.62]], ['oillamp', X - 0.2, 0.84, 5.75, 0, 0.85, 0], ['jugb', X - 0.1, 0.84, 6.45, 1, 1, 0], ['stool', X - 0.95, 0, 6.2, 0.4, 1.05, 0.26], ['crateb', X - 0.1, 0, 8.0, 0, 1.05, [0.32, 0.64]], ['barrel', X - 0.15, 0, 9.5, 0, 0.95, 0.38], ['sledge', X + 0.2, 0, 7.0, -H, 1.1, 0.12, -0.14]],
  'site-7': X => [['tub', X - 0.35, 0, 5.75, 0.2, 1.05, 0.34], ['bucket', X - 0.3, 0, 6.5, 2, 1, 0.24], ['spade', X + 0.2, 0, 7.05, -H, 1.15, 0.14, -0.12], ['bench', X - 0.15, 0, 8.05, -H, 1.05, [0.3, 0.62]], ['jug', X - 0.1, 0.47, 7.8, 0, 1, 0]],
  'site-8': X => [['chalkboard', X - 0.55, 0, 6.6, -H - 0.2, 1.05, [0.5, 0.5]], ['stool', X - 2.4, 0, 3.0, 0.5, 1.1, 0.26], ['crateb', X - 0.05, 0, 4.55, 0, 0.95, [0.3, 0.58]], ['clock', X - 0.05, 0.445, 4.4, -H, 1, 0], ['basketb', X - 0.1, 0.445, 4.9, 0.4, 1, 0]],
  'site-9': X => [['truck', -X + 0.7, 0, 6.1, 2.2, 1, 0.42], ['spade', -X - 0.18, 0, 4.4, H, 1.15, 0.14, -0.12], ['sledge', -X - 0.18, 0, 4.9, H, 1.1, 0.12, -0.14], ['bucket', -X + 0.5, 0, 7.1, 1.4, 1, 0.24], ['table', X - 0.15, 0, 6.4, H, 1.05, [0.4, 0.62]], ['oillamp', X - 0.2, 0.84, 6.0, 0, 0.85, 0], ['jug', X - 0.1, 0.84, 6.8, 1, 1, 0], ['stool', X - 0.95, 0, 6.3, 0.4, 1.05, 0.26]],
  'site-10': X => [['table', X - 0.15, 0, 6.2, H, 1.05, [0.4, 0.62]], ['oillamp', X - 0.2, 0.84, 5.8, 0, 0.85, 0], ['jugb', X - 0.1, 0.84, 6.6, 1, 1, 0], ['stool', X - 0.95, 0, 6.1, 0.4, 1.05, 0.26], ['crate', -X + 0.35, 0, 6.3, H, 1.1, [0.26, 0.48]], ['bucket', -X + 0.45, 0, 7.2, 1.4, 1, 0.24], ['sledge', -X - 0.18, 0, 5.5, H, 1.1, 0.12, -0.14]],
  'site-11': X => [['bench', X - 0.15, 0, 7.6, -H, 1.05, [0.3, 0.62]], ['jug', X - 0.1, 0.47, 7.35, 0, 1, 0], ['bucket', X - 0.35, 0, 6.5, 2, 1, 0.24], ['tub', -X + 0.4, 0, 6.6, 0.2, 1.05, 0.34], ['spade', -X - 0.18, 0, 5.7, H, 1.15, 0.14, -0.12], ['basket', -X + 0.35, 0, 7.5, 1.2, 1.1, 0.26], ['crateb', X - 0.05, 0, 8.7, 0, 0.95, [0.3, 0.58]]]
};
const FACE_OFF = WALL_IN - 0.02;
export function furnish(h, A) {
  const box = new THREE.Box3(), m = new THREE.Matrix4(), one = new THREE.Vector3(), at = new THREE.Vector3();
  for (const [name, x0, y, z0, ry, k, c, lean = 0] of ROOM_THINGS[h.siteId]?.(h.room.x1) || []) {
    // Pushed back until it touches the wall and no further.
    const g = pieceGeometry(name); g.applyMatrix4(m.compose(at.set(x0, y, z0), Q.setFromEuler(E.set(lean, ry, 0, 'YXZ')), one.setScalar(k))); g.computeBoundingBox(); box.copy(g.boundingBox); g.dispose();
    const { x0: L, x1: R, z1: D } = h.room, x = x0 + Math.max(0, L - FACE_OFF - box.min.x) - Math.max(0, box.max.x - R - FACE_OFF), z = z0 - Math.max(0, box.max.z - D - FACE_OFF);
    thing(A, name, x, y + (y ? 0.002 : 0), z, ry, k, { lean });
    if (Array.isArray(c)) h.solid(x, z, ...c); else if (c) h.round(x, z, c);
  }
}

/** Out of doors: [name, x, y, z, turn, scale, collider radius, lean]. `F(k)` is a terrace wall's face, `L(k)` its floor. */
export function strew(A, cols, F, L) {
  const put = ([name, x, y, z, ry, k, r = 0, lean = 0]) => { thing(A, name, x, y, z, ry, k, { lean }); if (r) cols.push({ x, z, r }); };
  const s = L(0);
  for (const t of [
    ['crateb', 71.4, s, 43.2, 0.05, 1.1, 0.6], ['crateb', 71.45, s + 0.512, 43.15, 0.14, 1.05], ['crate', 70.4, s, 43.4, 0.1, 1.1, 0.48], ['basketb', 70.4, s + 0.385, 43.4, 0.5, 1.2], ['truck', 86.1, s, 42.9, 2.9, 1.05, 0.42],
    ['bench', 68.8, s, 43.45, Math.PI, 1.1, 0.6], ['bucket', 66.1, s, 43.35, 0.4, 1, 0.24], ['tub', 91.7, s, 36.6, 0.4, 1.1, 0.36], ['cask', 94.2, s, 37.3, 0, 0.95, 0.4], ['staves', 94.1, s, 39.0, 0.8, 1, 0.45], ['ladder', 94.55, s, 22.9, -Math.PI / 2, 1.35, 0.6],
    ['oillamp', 93.4, s + 0.902, 33.7, 0, 0.8], ['jug', 93.2, s + 0.902, 31.85, 0, 1], ['crate', -63.6, 0, 33.2, 0.2, 1.1, 0.48], ['crateb', -63.7, 0, 35.0, 1.7, 1.05, 0.6], ['basket', -63.6, 0.385, 33.2, 0.8, 1.2], ['bucket', -62.6, 0, 32.4, 0, 1, 0.24]
  ]) put(t);
  for (const [k, z] of [[1, 8.3], [2, -0.1], [3, 9.9]]) {
    const f = F(k), y = L(k);
    for (const t of [['tub', f - 0.55, y, z, k, 1.1, 0.36], ['bucket', f - 0.42, y, z - 0.75, k * 2, 1, 0.24], ['spade', f - 0.06, y, z + 0.62, -Math.PI / 2, 1.15, 0, -0.1], ['basketb', f - 0.36, y, z - 1.35, k, 1.25, 0.24]]) put(t);
  }
}
