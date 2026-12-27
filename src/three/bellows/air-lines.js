/**
 * bellows/air-lines.js — what the works has strung out over the cloud to the south and the east: wind engines that turn all day in the thin steady
 * wind, and the ropeway that brings the tubs in from the far stations and takes them round and out again.
 */

import * as THREE from 'three';
import { bucketer } from './parts.js';
import { platform, truss, tower, stand, moving, catenary, floods, FOOT, TAU } from './frames.js';
import { blade } from './yard-east.js';

/* ---------------------------------------------- the wind engines */

/** [x, z, hub height, wheel radius, turns a second (radians)] */
const ENGINES = [[-2, 121, 27, 7.4, 0.52], [-31, 131, 34, 8.4, 0.44], [31, 129, 31, 7.4, 0.5], [118, -8, 30, 8.4, 0.46], [126, 26, 38, 8.4, 0.4]];

/** The wheel: twenty-four sheet blades between two rims on spokes, a cast hub. It turns about x. */
function wheel(R) {
  const M = bucketer(), N = 24;
  for (let k = 0; k < N; k++) M.geo('creamRound', blade(R * 0.34, R, R * 0.13, R * 0.235, 0.62, 0.42, 3).rotateX(Math.PI / 2).rotateZ(k / N * TAU).rotateY(Math.PI / 2));
  for (const r of [R * 0.36, R * 0.94]) for (const o of [-0.16, 0.2]) M.ring('darkSteel', r, 0.045, o, 0, 0, { axis: 'x', seg: 48, tubeSeg: 5 });
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, c = Math.cos(a), s = Math.sin(a); for (const o of [-0.45, 0.5]) M.rod('darkSteel', [o, c * 0.35, s * 0.35], [o * 0.42, c * R * 0.94, s * R * 0.94], 0.05, 6); }
  M.turn('oxide', [[0.001, -0.75], [0.3, -0.7], [0.5, -0.5], [0.5, 0.5], [0.34, 0.7], [0.001, 0.7]], 0, 0, 0, { axis: 'x', seg: 20 });
  return M;
}

export function buildWindEngines(ctx) {
  return ENGINES.map(([x, z, h, R, rate], i) => {
    const B = bucketer(), F = bucketer();
    tower(B, x, z, FOOT, h - 1.5, 9, 1.5, { r: 0.17, brace: 0.06, key: 'darkSteel', seg: 8 });
    B.ladder([x + 1.0, h - 26, z], 25, 'z', 1, { cage: false });
    // The working platform under the head, the head itself: a gear case on a turntable, a tail boom and its vane.
    B.span('grating', x - 1.8, x + 1.8, h - 3.05, h - 3, z - 1.8, z + 1.8);
    for (const [a, b] of [[[-1.76, -1.76], [1.76, -1.76]], [[1.76, -1.76], [1.76, 1.76]], [[1.76, 1.76], [-1.76, 1.76]], [[-1.76, 1.76], [-1.76, -1.76]]]) B.handrail([x + a[0], h - 3, z + a[1]], [x + b[0], h - 3, z + b[1]], { feet: false });
    B.turn('darkSteel', [[0.001, -1.5], [0.85, -1.5], [0.85, -1.2], [0.5, -1.1], [0.5, -0.7], [0.001, -0.7]], x, h, z, { seg: 24 });
    B.turn('oxideRound', [[0.001, -1.1], [0.5, -1.05], [0.72, -0.7], [0.72, 0.9], [0.5, 1.2], [0.001, 1.25]], x + 0.2, h, z, { axis: 'x', seg: 22 });
    B.rod('bright', [x - 1.7, h, z], [x - 0.8, h, z], 0.13, 12);
    for (const o of [0.35, -0.35]) B.rod('darkSteel', [x + 1.2, h + o, z], [x + 8.2, h + o * 0.4, z], 0.07, 8);
    for (let u = 2; u < 8; u += 1) B.beam('darkSteel', [x + u, h + 0.34 - u * 0.02, z], [x + u + 1, h - 0.34 + u * 0.02, z], 0.05, 0.05);
    B.hexa('navyFlat', [[x + 6.2, h - 1.5, z - 0.03], [x + 6.2, h - 1.5, z + 0.03], [x + 10.2, h - 2.3, z + 0.03], [x + 10.2, h - 2.3, z - 0.03]], [[x + 6.2, h + 1.5, z - 0.03], [x + 6.2, h + 1.5, z + 0.03], [x + 10.2, h + 2.3, z + 0.03], [x + 10.2, h + 2.3, z - 0.03]]);
    for (const u of [7.2, 8.4, 9.6]) for (const s of [-1, 1]) B.beam('darkSteel', [x + u, h - 1.5 - (u - 6.2) * 0.18, z + s * 0.05], [x + u, h + 1.5 + (u - 6.2) * 0.18, z + s * 0.05], 0.06, 0.05);
    // The drive down to the pump at the foot of the platform, the main it blows into.
    B.rod('bright', [x + 0.2, h - 24, z], [x + 0.2, h - 1.1, z], 0.06, 8);
    B.pipe('lag', [[x - 0.45, h - 3.4, z - 0.45], [x - 0.45 , FOOT, z - 0.45]], 0.16, { seg: 10 });
    const g = stand(ctx, `wind-engine-${i + 1}`, B, { fine: F, seen: 40 });
    const spin = moving(ctx, `wind-wheel-${i + 1}`, wheel(R), (o, t) => { o.rotation.x = -t * rate - i; }, { shadow: false });
    spin.position.set(x - 2.2, h, z);
    g.add(spin);
    return g;
  });
}

/* ---------------------------------------------- the ropeway */

const RW = { x0: -122, x1: 62, z: 106, r: 2.3, y: 21, sag: 2.3, speed: 2.1, tubs: 14 };
const SUP = [-122, -76, -30, 16, 62];
/** The rope's height at x: it hangs between the saddles. */
function rope(x) {
  for (let i = 0; i < SUP.length - 1; i++) if (x <= SUP[i + 1]) { const t = Math.max(0, (x - SUP[i]) / (SUP[i + 1] - SUP[i])); return RW.y - RW.sag * 4 * t * (1 - t); }
  return RW.y;
}
const LEN = RW.x1 - RW.x0, HALF = Math.PI * RW.r, LOOP = 2 * (LEN + HALF);
/** Where a tub is `s` metres along the loop: [x, y, z, heading]. */
function along(s) {
  s = ((s % LOOP) + LOOP) % LOOP;
  if (s < LEN) return [RW.x0 + s, rope(RW.x0 + s), RW.z - RW.r, 0];
  s -= LEN;
  if (s < HALF) { const a = s / RW.r; return [RW.x1 + Math.sin(a) * RW.r, RW.y, RW.z - Math.cos(a) * RW.r, -a]; }
  s -= HALF;
  if (s < LEN) return [RW.x1 - s, rope(RW.x1 - s), RW.z + RW.r, Math.PI];
  s -= LEN;
  const a = s / RW.r;
  return [RW.x0 - Math.sin(a) * RW.r, RW.y, RW.z + Math.cos(a) * RW.r, Math.PI - a];
}

/** A tub on its hanger, the rope at the origin: riveted sides raked in to the foot, rolled rim, trunnions, a grip on the rope. */
function tub() {
  const M = bucketer(), T = -2.6;
  const at = (x, z, y) => [x, y, z];
  M.hexa('oxide', [at(-0.55, -0.42, T - 1.1), at(-0.55, 0.42, T - 1.1), at(0.55, 0.42, T - 1.1), at(0.55, -0.42, T - 1.1)], [at(-0.95, -0.62, T), at(-0.95, 0.62, T), at(0.95, 0.62, T), at(0.95, -0.62, T)]);
  for (const s of [-1, 1]) { M.beam('darkSteel', [-0.98, T, s * 0.64], [0.98, T, s * 0.64], 0.07, 0.09); M.beam('darkSteel', [s * 0.98, T, -0.64], [s * 0.98, T, 0.64], 0.07, 0.09); for (const u of [-0.45, 0.45]) M.beam('darkSteel', [u, T, s * 0.63], [u * 0.65, T - 1.08, s * 0.43], 0.05, 0.05); }
  // Bottles of gas stood in it, their caps over the rim.
  for (const u of [-0.6, -0.2, 0.2, 0.6]) for (const s of [-0.24, 0.24]) M.turn(u * s > 0 ? 'navy' : 'machine', [[0.15, -0.6], [0.15, 0.3], [0.1, 0.42], [0.05, 0.46], [0.05, 0.56], [0.001, 0.57]], u, T, s, { seg: 10 });
  for (const s of [-1, 1]) { M.beam('darkSteel', [s * 1.06, T - 0.25, 0], [s * 1.06, T + 1.55, 0], 0.05, 0.1); M.beam('darkSteel', [s * 1.06, T + 1.55, 0], [0, -0.75, 0], 0.05, 0.1); }
  M.beam('darkSteel', [0, -0.8, 0], [0, 0.05, 0], 0.06, 0.12); M.box('darkSteel', 0.5, 0.16, 0.14, 0, 0.0, 0);
  return M;
}

export function buildRopeway(ctx) {
  const B = bucketer(), F = bucketer(), { x0, x1, z, r, y } = RW;
  // The ropes, and a saddle of sheaves on every pylon.
  for (const s of [-1, 1]) for (let i = 0; i < SUP.length - 1; i++) catenary(B, 'cable', [SUP[i], y, z + s * r], [SUP[i + 1], y, z + s * r], RW.sag, 0.045, 16, 6);
  for (const x of SUP.slice(1, -1)) {
    tower(B, x, z, FOOT, y - 1.2, 6.4, 1.5, { r: 0.15, brace: 0.055, seg: 8 });
    B.ibeam('darkSteel', [x, y + 1.0, z - r - 1.4], [x, y + 1.0, z + r + 1.4], 0.4, 0.26);
    for (const s of [-1, 1]) {
      B.beam('darkSteel', [x, y - 1.4, z + s * 0.6], [x, y + 0.9, z + s * 0.7], 0.2, 0.2);
      // The sheave train hangs outside the rope, clear of the tubs' hangers.
      B.beam('darkSteel', [x, y + 0.9, z + s * (r + 0.42)], [x, y - 0.1, z + s * (r + 0.42)], 0.1, 0.14);
      B.beam('darkSteel', [x - 1.1, y - 0.16, z + s * (r + 0.36)], [x + 1.1, y - 0.16, z + s * (r + 0.36)], 0.09, 0.14);
      for (const u of [-0.9, -0.3, 0.3, 0.9]) B.turn('crane2', [[0.001, -0.07], [0.24, -0.07], [0.2, 0], [0.24, 0.07], [0.001, 0.07]], x + u, y - 0.29, z + s * (r + 0.13), { axis: 'z', seg: 14 });
    }
    B.ladder([x + 0.95, y - 22, z], 21, 'z', 1, { cage: false });
  }
  // The two ends: a deck, a portal frame with a sheet roof on it, the bull wheel's pit and its drive.
  for (const [x, d] of [[x1, 1], [x0, -1]]) {
    const xa = d > 0 ? x - 3.5 : x - 8.5, xb = xa + 12, fl = y - 5.4;
    platform(B, { x0: xa, x1: xb, z0: z - 6, z1: z + 6, y: fl, legs: [[xa + 1.5, z - 4.5], [xb - 1.5, z - 4.5], [xa + 1.5, z + 4.5], [xb - 1.5, z + 4.5]], rail: d > 0 ? { minX: [[z - 6, z + 6]], maxX: [], minZ: [[xa, xa + 4]], maxZ: [] } : { minX: [], maxX: [[z - 6, z + 6]], minZ: [], maxZ: [] } });
    for (let q = xa + 0.4; q <= xb; q += 3.7) {
      for (const s of [-1, 1]) { B.ibeam('oxide', [q, fl, z + s * 5.4], [q, y + 3.2, z + s * 5.4], 0.34, 0.24); B.beam('oxide', [q, y + 1.9, z + s * 5.3], [q, y + 3.6, z + s * 3.4], 0.14, 0.14); B.ibeam('oxide', [q, y + 3.2, z + s * 5.4], [q, y + 4.6, z], 0.36, 0.2); }
      B.beam('oxide', [q, y + 3.1, z - 5.3], [q, y + 3.1, z + 5.3], 0.12, 0.12);
    }
    for (const s of [-1, 1]) {
      B.hexa('casing', [[xa - 0.5, y + 3.2, z + s * 6.1], [xb + 0.5, y + 3.2, z + s * 6.1], [xb + 0.5, y + 4.82, z], [xa - 0.5, y + 4.82, z]], [[xa - 0.5, y + 3.28, z + s * 6.1], [xb + 0.5, y + 3.28, z + s * 6.1], [xb + 0.5, y + 4.9, z], [xa - 0.5, y + 4.9, z]]);
      for (const h of [y + 0.6, y + 2.2]) B.channel('oxide', [xa, h, z + s * 5.58], [xb, h, z + s * 5.58], 0.16, 0.08 * s);
      B.span('casing', xa + 4, xb, y - 1.2, y + 3.2, Math.min(z + s * 5.62, z + s * 5.7), Math.max(z + s * 5.62, z + s * 5.7));
    }
    B.ibeam('darkSteel', [x, y + 1.7, z - 5.3], [x, y + 1.7, z + 5.3], 0.5, 0.3);
    B.turn('darkSteel', [[0.001, 0.3], [0.32, 0.3], [0.32, 1.5], [0.001, 1.5]], x, y, z, { seg: 18 });
    B.box('navyFlat', 1.2, 0.9, 0.9, x, y + 2.4, z + 1.2); B.turn('navy', [[0.001, -0.8], [0.4, -0.8], [0.45, -0.7], [0.45, 0.7], [0.001, 0.8]], x, y + 2.45, z - 0.8, { axis: 'z', seg: 18 });
    if (d > 0) floods(B, [xb + 0.2, y + 2.6, z - 5.4], 2.2, 2, 1, 0.5);
  }
  // A gallery with a belt in it, down from the head station to the crane's floor.
  const a = [47, 1.75, 82.6], b = [60.4, RW.y - 4.4, z - 6.2];
  truss(B, a, b, { w: 1.8, h: 2.0, bay: 2 });
  const n = 26, P = (t, h, o = 0) => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), s = [-(b[2] - a[2]) / L, (b[0] - a[0]) / L]; return [a[0] + (b[0] - a[0]) * t + s[0] * o, a[1] + (b[1] - a[1]) * t + h, a[2] + (b[2] - a[2]) * t + s[1] * o]; };
  B.beam('rubber', P(0, 0.22), P(1, 0.22), 0.8, 0.03);
  for (let i = 0; i <= n; i++) B.rod('bright', P(i / n, 0.14, -0.46), P(i / n, 0.14, 0.46), 0.06, 8);
  for (const o of [-0.6, 0.6]) B.beam('steel', P(0, 0.12, o), P(1, 0.12, o), 0.06, 0.24);
  for (const [t, w] of [[0.04, 1.3], [0.36, 1.3]]) { const q = P(t, -2.1); if (t > 0.1) tower(B, q[0], q[2], FOOT, q[1], w, w, { bay: 3, r: 0.1, brace: 0.04, key: 'leg' }); }
  const g = stand(ctx, 'ropeway', B, { fine: F, seen: 40 });

  for (const [x, d] of [[x1, 1], [x0, -1]]) {
    const W = bucketer();
    W.turn('crane', [[r - 0.32, -0.12], [r + 0.06, -0.12], [r - 0.05, 0], [r + 0.06, 0.12], [r - 0.32, 0.12], [r - 0.32, -0.12]], 0, 0, 0, { seg: 44 });
    for (let k = 0; k < 6; k++) { const a2 = k / 6 * TAU; W.beam('crane', [0, 0, 0], [Math.cos(a2) * (r - 0.3), 0, Math.sin(a2) * (r - 0.3)], 0.2, 0.12); }
    W.turn('darkSteel', [[0.001, -0.24], [0.34, -0.24], [0.34, 0.22], [0.001, 0.22]], 0, 0, 0, { seg: 18 });
    const o = moving(ctx, `ropeway-wheel-${d > 0 ? 'head' : 'tail'}`, W, (m, t) => { m.rotation.y = -t * RW.speed / r; }, { shadow: false });
    o.position.set(x, y, z);
    g.add(o);
  }

  // The tubs, one drawing a material however many there are.
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);
  const tubs = moving(ctx, 'ropeway-tubs', tub(), (o, t) => {
    for (let i = 0; i < RW.tubs; i++) {
      const [px, py, pz, ry] = along(t * RW.speed + (i + 0.4) / RW.tubs * LOOP);
      M.compose(V.set(px, py - 0.03, pz), Q.setFromEuler(E.set(Math.sin(t * 0.9 + i * 2.1) * 0.03, ry, 0)), ONE);
      for (const m of o.children) m.setMatrixAt(i, M);
    }
    for (const m of o.children) m.instanceMatrix.needsUpdate = true;
  }, { shadow: false });
  for (const m of [...tubs.children]) {
    const q = new THREE.InstancedMesh(m.geometry, m.material, RW.tubs);
    q.name = m.name; q.frustumCulled = false; q.castShadow = false; q.receiveShadow = m.receiveShadow; q.userData.noWeather = true;
    tubs.remove(m); tubs.add(q);
  }
  tubs.userData.mover.run(0, 0);
  g.add(tubs);
  return g;
}
