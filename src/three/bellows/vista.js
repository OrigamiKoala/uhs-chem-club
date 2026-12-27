/**
 * bellows/vista.js — What stands in the far country, beyond the walk. Ambient: nothing collides with it, nothing is checked for overlaps, and
 * it is merged per material.
 *
 *   north   two other works, a few hundred metres off, each a deck on legs with a sphere, a drum and a stack, riding under bladders on their cables
 *           a pipeline bridge hung between them, its towers standing up out of the cloud; four great cooling towers off to the north-west
 *   south   a third works, past the wind engines
 *   east    a line of scoop pylons standing up out of the cloud tops, their scoops turned into the wind
 *   west    a bladder train: four bladders hung from a cable strung between two masts, under the sun
 */

import * as THREE from 'three';
import { bucketer, flush, turned } from './parts.js';
import { bagSkin } from './decks.js';
import { SEA } from './works-plan.js';

const FOOT = SEA - 16;

function mast(B, x, z, top, w = 2.4) {
  const h = w / 2, C = [[-h, -h], [h, -h], [h, h], [-h, h]], step = w * 1.9;
  for (const [dx, dz] of C) B.rod('darkSteel', [x + dx, FOOT, z + dz], [x + dx, top, z + dz], 0.16, 6);
  for (let y = top; y > FOOT + step; y -= step) for (let k = 0; k < 4; k++) {
    const [ax, az] = C[k], [bx, bz] = C[(k + 1) % 4];
    B.beam('darkSteel', [x + ax, y, z + az], [x + bx, y, z + bz], 0.13, 0.13);
    B.beam('darkSteel', [x + ax, y, z + az], [x + bx, y - step, z + bz], 0.1, 0.1);
    B.beam('darkSteel', [x + bx, y, z + bz], [x + ax, y - step, z + az], 0.1, 0.1);
  }
}
/** A far bladder: the works' own envelope at a coarser cut. */
const bag = (B, x, y, z, a, b, c, rotY = 0) => B.geo('skin', bagSkin({ x: 0, y: 0, z: 0, a, b, c }, [36, 40]).rotateY(rotY).translate(x, y, z));

/** A whole works seen from far off. */
function rig(B, x, z, y, s = 1) {
  const X = v => x + v * s, Z = v => z + v * s;
  B.span('steel', X(-22), X(22), y - 0.25, y, Z(-14), Z(14));
  for (let q = -14; q <= 14.1; q += 7) B.ibeam('darkSteel', [X(-22), y - 0.8, Z(q)], [X(22), y - 0.8, Z(q)], 1.1, 0.4);
  for (let q = -22; q <= 22.1; q += 5.5) B.ibeam('darkSteel', [X(q), y - 0.7, Z(-14)], [X(q), y - 0.7, Z(14)], 0.9, 0.35);
  for (const [dx, dz] of [[-18, -10], [18, -10], [-18, 10], [18, 10], [0, 0]]) mast(B, X(dx), Z(dz), y - 1.3, 3 * s);
  for (const [a, b] of [[[-22, -14], [22, -14]], [[22, -14], [22, 14]], [[22, 14], [-22, 14]], [[-22, 14], [-22, -14]]]) {
    for (const h of [0.6, 1.15]) B.beam('rail', [X(a[0]), y + h, Z(a[1])], [X(b[0]), y + h, Z(b[1])], 0.05, 0.05);
    const n = 14; for (let i = 0; i < n; i++) B.beam('rail', [X(a[0] + (b[0] - a[0]) * i / n), y, Z(a[1] + (b[1] - a[1]) * i / n)], [X(a[0] + (b[0] - a[0]) * i / n), y + 1.15, Z(a[1] + (b[1] - a[1]) * i / n)], 0.05, 0.05);
  }
  const sp = new THREE.SphereGeometry(8.5 * s, 48, 32), uv = sp.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 55, uv.getY(i) * 25);
  B.geo('plates', sp.translate(X(-10), y + 10.5 * s, z));
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, px = X(-10) + Math.cos(a) * 8.2 * s, pz = z + Math.sin(a) * 8.2 * s; B.rod('plates', [px, y, pz], [px, y + 11 * s, pz], 0.32 * s, 10); }
  B.turn('drum', [[7 * s, 0], [7 * s, 24 * s], [6.4 * s, 25.4 * s], [3 * s, 26.6 * s], [0.01, 27 * s]], X(9), y, Z(-2), { seg: 48, tile: 4 });
  for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2; B.beam('darkSteel', [X(9) + Math.cos(a) * 7.2 * s, y, Z(-2) + Math.sin(a) * 7.2 * s], [X(9) + Math.cos(a) * 7.2 * s, y + 24 * s, Z(-2) + Math.sin(a) * 7.2 * s], 0.3, 0.3); }
  for (const h of [8, 16, 24]) B.ring('darkSteel', 7.35 * s, 0.22, X(9), y + h * s, Z(-2), { seg: 48, tubeSeg: 6 });
  B.turn('darkSteel', [[1.5 * s, 0], [1.05 * s, 33 * s], [1.3 * s, 33 * s], [1.3 * s, 34 * s], [1 * s, 34 * s]], X(18), y, Z(8), { seg: 20 });
  B.span('casing', X(-20), X(-14), y, y + 9 * s, Z(8), Z(13)); B.span('cladding', X(1), X(6), y, y + 5 * s, Z(8), Z(13));
  bag(B, X(-4), y + 46 * s, z, 22 * s, 8 * s, 9 * s, 0.3);
  bag(B, X(14), y + 58 * s, Z(6), 18 * s, 7 * s, 7 * s, -0.2);
  for (const [dx, dz, tx, ty] of [[-16, -8, -11, 40.5], [-16, 8, -9, 40.5], [10, -6, 3, 40.5], [6, 12, 2, 40.5], [22, 10, 19, 53], [21, -12, 17, 53]]) B.rod('cable', [X(dx), y, Z(dz)], [X(tx), y + ty * s, Z(dz * 0.55)], 0.06, 5);
}

/**
 * A pipeline carried on cables from a to b: two portal towers out of the cloud, two main cables over their heads, hangers, a stiffening truss with the
 * pipes along it.
 */
function hungLine(B, a, b, { head = 62, at = [0.24, 0.76], w = 9 } = {}) {
  const P = (t, o = 0, h = 0) => { const dx = b[0] - a[0], dz = b[2] - a[2], L = Math.hypot(dx, dz); return [a[0] + dx * t - dz / L * o, a[1] + (b[1] - a[1]) * t + h, a[2] + dz * t + dx / L * o]; };
  const [t0, t1] = at, top = t => head - P(t)[1];
  const rope = t => { const e = t < t0 ? t / t0 : t > t1 ? (1 - t) / (1 - t1) : null, m = (t0 + t1) / 2; return e !== null ? 3 + (top(t < m ? t0 : t1) - 3) * e * (0.55 + 0.45 * e) : 5 + (top(t) - 5) * ((t - m) / (t1 - m)) ** 2; };
  const n = 64;
  for (const s of [-w / 2, w / 2]) {
    for (let i = 0; i < n; i++) B.rod('darkSteel', P(i / n, s, rope(i / n)), P((i + 1) / n, s, rope((i + 1) / n)), 0.28, 6);
    for (let i = 1; i < n; i++) B.rod('cable', P(i / n, s), P(i / n, s, rope(i / n)), 0.07, 4);
    for (const h of [0, -3.6]) B.beam('steel', P(0, s, h), P(1, s, h), 0.4, 0.5);
    for (let i = 0; i < n; i++) { B.beam('steel', P(i / n, s), P(i / n, s, -3.6), 0.22, 0.22); B.beam('steel', P(i / n, s, i % 2 ? 0 : -3.6), P((i + 1) / n, s, i % 2 ? -3.6 : 0), 0.22, 0.22); }
  }
  for (let i = 0; i <= n; i += 2) B.beam('steel', P(i / n, -w / 2), P(i / n, w / 2), 0.3, 0.3);
  for (const [o, r, k] of [[-2.4, 1.1, 'plates'], [0.4, 0.8, 'plates'], [2.6, 0.6, 'machine']]) B.pipe(k, [P(0, o, r), P(1, o, r)], r, { seg: 14 });
  for (const t of at) {
    const q = top(t), y0 = FOOT - P(t)[1], S = [-1, 1];
    for (const s of S) { B.beam('concrete', P(t, s * (w / 2 + 3.4), y0 - 30), P(t, s * (w / 2 + 0.4), q + 1.5), 3.2, 3.2); B.beam('darkSteel', P(t, s * (w / 2), q + 1.4), P(t, s * (w / 2), q + 2.6), 3.8, 2.4); }
    for (const h of [-6, q * 0.5, q * 0.94]) B.beam('concrete', P(t, -(w / 2 + 2.2), h), P(t, w / 2 + 2.2, h), 2.2, 2.4);
  }
}

/** A natural-draught tower: a thin cast shell drawn in at the waist, rolled at the lip, ribbed. */
function coolingTower(B, x, z, r, h) {
  const prof = Array.from({ length: 23 }, (_, i) => { const t = i / 22; return [r * Math.sqrt(0.36 + 0.95 * (t - 0.74) ** 2 * 1.23), FOOT + t * h]; });
  prof[0][1] -= 40;   // the cloud lies in deep troughs out there: its foot goes down past them
  prof.push([prof[22][0] + 0.8, FOOT + h], [prof[22][0] + 0.8, FOOT + h + 1.2], [prof[22][0] - 0.6, FOOT + h + 1.2]);
  B.geo('concreteRound', turned(prof, 72, { tile: 6 }).translate(x, 0, z));
  B.geo('concreteRound', turned(prof.slice(0, 23).map(([a, b]) => [a - 0.6, b]).reverse(), 72, { tile: 6 }).translate(x, 0, z));
  for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2, s = Math.sin(a), c = Math.cos(a); for (let i = 0; i < 22; i += 2) B.beam('concrete', [x + s * prof[i][0], prof[i][1], z + c * prof[i][0]], [x + s * prof[i + 2][0], prof[i + 2][1], z + c * prof[i + 2][0]], 0.5, 0.35); }
  for (const i of [12, 16, 20]) B.ring('darkSteel', prof[i][0] + 0.5, 0.35, x, prof[i][1], z, { seg: 72, tubeSeg: 5 });
}

export function buildVista(ctx) {
  const group = new THREE.Group();
  group.name = 'bellows-vista';
  group.userData.phys = 'ambient';
  const B = bucketer();

  // North: two other works.
  rig(B, -170, -390, 6, 1.2);
  rig(B, 230, -330, -4, 1.0);

  hungLine(B, [-141, 5.4, -386], [206, -4.6, -334]);
  for (const [x, z, r, h] of [[-330, -300, 34, 128], [-258, -352, 34, 128], [-392, -226, 30, 112]]) coolingTower(B, x, z, r, h);

  // South: a third works.
  rig(B, -150, 400, 0, 1.2);

  // East: scoop pylons out of the cloud tops, their scoops turned into the wind, a line strung from each to the next.
  let was = null;
  for (let i = 0; i < 6; i++) {
    const x = 300 + (i % 2) * 24, z = -150 + i * 62, top = 18 + (i % 3) * 7;
    mast(B, x, z, top, 2.6);
    B.turn('steel', [[1.0, -3.4], [1.25, -2.4], [2.6, 1.6], [3.3, 3], [3.45, 3], [3.45, 2.85], [2.72, 1.5], [1.35, -2.45], [1.35, -3.4]], 0, 0, 0, { seg: 32 }).rotateZ(Math.PI / 2).translate(x - 2.5, top + 3.4, z);
    B.turn('darkSteel', [[1.3, 0], [1.3, 0.5], [0.7, 0.6], [0.7, 2.6]], x, top, z, { seg: 24 });
    B.pipe('steel', [[x + 0.9, top + 3.4, z], [x + 2.3, top + 3.4, z], [x + 2.3, FOOT, z]], 0.6, { bend: 2 });
    if (was) { const pts = Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [was[0] + (x - was[0]) * t, was[1] + (top - was[1]) * t - Math.sin(Math.PI * t) * 4, was[2] + (z - was[2]) * t]; }); for (let k = 0; k < 8; k++) B.rod('cable', pts[k], pts[k + 1], 0.05, 4); }
    was = [x, top, z];
  }

  // West: a bladder train between two masts, under the sun.
  const a = [-340, 50, -110], b = [-370, 50, 150], at = t => [a[0] + (b[0] - a[0]) * t, 50 - Math.sin(t * Math.PI) * 7, a[2] + (b[2] - a[2]) * t];
  for (const m of [a, b]) { mast(B, m[0], m[2], m[1] + 1, 3.4); }
  for (let i = 0; i < 20; i++) B.rod('cable', at(i / 20), at((i + 1) / 20), 0.12, 6);
  for (let i = 1; i <= 4; i++) {
    const [x, y, z] = at(i / 5);
    bag(B, x, y - 12, z, 16, 7, 7.5, Math.PI / 2 - 0.1);
    for (const o of [-9, -3, 3, 9]) B.rod('cable', [x, y - 0.3, z + o * 0.3], [x, y - 5.6, z + o], 0.05, 5);
  }
  flush(ctx, B.buckets, group, 'vista', { phys: 'ambient', shadow: false, cell: 500 });
  return group;
}
