/**
 * bellows/yard-west.js — the storage side of the works, out over the cloud past the sphere: a gasholder in a cast guide frame whose bell rides
 * up and down as the works draws on it, a farm of bullet tanks, a battery of smaller spheres, and the bridges their lines go by.
 */

import * as THREE from 'three';
import { bucketer, turned, vesselProfile } from './parts.js';
import { SPHERE, LEVEL } from './works-plan.js';
import { platform, ringWalk, trestle, stand, moving, pipeBridge, flight, gate, winder, TAU, pump, floods, tower } from './frames.js';

/* ---------------------------------------------- the guide-framed gasholder */

const GH = { x: -73, z: -42, r: 12.2, frame: 14.1, y: -8, tank: 1.2, head: 25 };

export function buildGuideHolder(ctx) {
  const B = bucketer(), F = bucketer(), { x, z, r, frame, y, tank, head } = GH, N = 16, tiers = [tank + 7.8, tank + 15.8, head];
  const on = (q, a, h) => [x + Math.sin(a) * q, h, z + Math.cos(a) * q], A = k => (k + 0.5) / N * TAU;
  // The ring it all stands on: plate, a deep girder at each edge, radial beams, eight legs.
  B.geo('floor', turned([[0.001, y - 0.14], [frame + 1.6, y - 0.14], [frame + 1.6, y], [0.001, y]], 64, { tile: 0.75 }).translate(x, 0, z));
  for (const q of [frame + 1.5, frame - 1.7, 6]) B.turn('darkSteel', [[q - 0.14, -0.9], [q + 0.14, -0.9], [q + 0.14, -0.14], [q - 0.14, -0.14]], x, y, z, { seg: 64 });
  for (let k = 0; k < N; k++) B.ibeam('darkSteel', on(1, A(k), y - 0.45), on(frame + 1.4, A(k), y - 0.45), 0.56, 0.24);
  for (let k = 0; k < 8; k++) { const [lx, , lz] = on(frame - 1.2, k / 8 * TAU, 0); trestle(B, lx, lz, y - 0.9, 2.2); }
  for (let k = 0; k < 4; k++) { const [lx, , lz] = on(5, (k + 0.5) / 4 * TAU, 0); trestle(B, lx, lz, y - 0.9, 2.0); }

  // The water tank: riveted courses between angle rings, buttressed at every column, a walk round its lip.
  B.turn('drum', [[r + 0.45, y], [r + 0.45, tank]], x, 0, z, { seg: 80, tile: 4 });
  B.turn('drum', [[r + 0.25, tank], [r + 0.25, tank - 1.2]], x, 0, z, { seg: 80, tile: 4 });
  B.turn('steel', [[r + 0.25, tank], [r + 0.7, tank], [r + 0.7, tank + 0.12], [r + 0.25, tank + 0.12], [r + 0.25, tank]], x, 0, z, { seg: 80 });
  // The seal's water, dark and still between the tank and the bell.
  B.geo('glassDark', turned([[r - 0.1, tank - 0.35], [r + 0.3, tank - 0.35]].reverse(), 80).translate(x, 0, z));
  for (const h of [2.3, 4.6, 6.9]) B.turn('darkSteel', [[r + 0.45, y + h - 0.09], [r + 0.62, y + h - 0.09], [r + 0.62, y + h + 0.09], [r + 0.45, y + h + 0.09]], x, 0, z, { seg: 80 });
  ringWalk(B, x, tank, z, r + 0.62, r + 1.5, { seg: 80, knees: 32, posts: 48 });

  // The columns: a plinth, a fluted cast shaft in three lengths with a capital at every girder, a ball on top.
  for (let k = 0; k < N; k++) {
    const [cx, , cz] = on(frame, A(k), 0);
    B.box('oxide', 1.1, 0.7, 1.1, cx, y + 0.35, cz, 0, A(k), 0);
    const seg = [y + 0.7, ...tiers];
    for (let i = 0; i < 3; i++) {
      const a = seg[i], b = seg[i + 1], q = 0.33 - i * 0.035;
      B.turn('creamRound', [[q + 0.16, a], [q + 0.16, a + 0.22], [q + 0.03, a + 0.34], [q, a + 0.6], [q - 0.03, b - 0.75], [q + 0.02, b - 0.7], [q + 0.02, b - 0.6], [q + 0.14, b - 0.42], [q + 0.2, b - 0.38], [q + 0.2, b]], cx, 0, cz, { seg: 14 });
      F.bolts(Array.from({ length: 6 }, (_, j) => [cx + Math.sin(j / 6 * TAU) * (q + 0.1), a + 0.25, cz + Math.cos(j / 6 * TAU) * (q + 0.1)]), [0, 1, 0], 0.03, 0.07);
    }
    B.turn('oxideRound', [[0.3, 0], [0.12, 0.12], [0.1, 0.24], [0.26, 0.42], [0.3, 0.6], [0.2, 0.82], [0.05, 0.98], [0.04, 1.5], [0.001, 1.55]], cx, head, cz, { seg: 14 });
    // The guide rail up its inner face.
    B.beam('darkSteel', on(frame - 0.5, A(k), tank + 0.3), on(frame - 0.5, A(k), head - 0.2), 0.14, 0.1);
    for (let h = tank + 1; h < head; h += 2.4) B.beam('darkSteel', on(frame - 0.5, A(k), h), on(frame - 0.2, A(k), h), 0.07, 0.07);
    // Girders between the capitals: two flanges, a web of diamonds, a round of iron in the middle; long crossed ties below each.
    const b = (k + 1) % N;
    tiers.forEach((h, i) => {
      const P = (t, dy) => { const p = on(frame, A(k), h + dy), q = on(frame, A(b), h + dy); return p.map((v, j) => v + (q[j] - v) * t); }, D = 0.95;
      for (const dy of [-0.05, -D]) B.beam('oxide', P(0.045, dy), P(0.955, dy), 0.24, 0.09);
      const n = 6;
      for (let j = 0; j < n; j++) { const t0 = 0.05 + 0.9 * j / n, t1 = 0.05 + 0.9 * (j + 1) / n; B.beam('oxide', P(t0, -0.09), P(t1, -D + 0.05), 0.045, 0.08); B.beam('oxide', P(t0, -D + 0.05), P(t1, -0.09), 0.045, 0.08); }
      const lo = i ? tiers[i - 1] : tank + 0.4;
      B.rod('rail', on(frame, A(k), h - 1.1), on(frame, A(b), lo + 0.1), 0.024, 5);
      B.rod('rail', on(frame, A(b), h - 1.1), on(frame, A(k), lo + 0.1), 0.024, 5);
    });
  }
  winder(B, x, z, r + 0.66, y + 0.1, tank, 1.2, 0.86, { w: 0.8 });
  // The inlet and outlet: two mains up through the ring beside the tank, each with its valve, into a dip pipe over the lip.
  for (const a of [2.55, 2.95]) {
    B.pipe('lag', [on(frame + 4.4, a, y + 1.2), on(frame + 0.95, a, y + 1.2)], 0.46, { seg: 20 });
    B.flange('steel', on(frame + 1.3, a, y + 1.2), [Math.sin(a), 0, Math.cos(a)], 0.46, { bolts: 18 });
  }
  gate(B, on(frame + 2.4, 2.55, y + 1.2), 0.3, [Math.sin(2.55), 0, Math.cos(2.55)]); gate(B, on(frame + 2.4, 2.95, y + 1.2), 0.3, [Math.sin(2.95), 0, Math.cos(2.95)]);

  const g = stand(ctx, 'guide-holder', B, { fine: F, seen: 60 });
  // The bell: riveted sheet, a cup at its foot, a shallow crown on ribs, a roller carriage to every guide. It breathes with the works.
  const M = bucketer(), H = 9.6;
  M.turn('bell', [[r, -5], [r, H]], 0, 0, 0, { seg: 80, tile: 4 });
  for (const h of [0.6, 3.6, 6.6, H]) M.turn('oxideRound', [[r, h - 0.08], [r + 0.1, h - 0.08], [r + 0.1, h + 0.08], [r, h + 0.08]], 0, 0, 0, { seg: 80 });
  const crown = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [Math.max(0.001, r * (1 - t)), H + 1.9 * (1 - (1 - t) ** 2)]; });
  M.turn('bell', crown, 0, 0, 0, { seg: 72, tile: 4 });
  for (let k = 0; k < N; k++) {
    const a = A(k), P = (q, h) => [Math.sin(a) * q, h, Math.cos(a) * q];
    for (let i = 0; i < 7; i++) M.beam('oxide', P(crown[i][0], crown[i][1] + 0.03), P(crown[i + 1][0], crown[i + 1][1] + 0.03), 0.12, 0.08);
    M.beam('oxide', P(r - 0.7, H + 0.35), P(r + 1.05, H + 0.75), 0.16, 0.2); M.beam('oxide', P(r + 0.05, H - 1.1), P(r + 0.95, H + 0.62), 0.1, 0.12);
    M.rod('rubber', [Math.sin(a) * (r + 1.16) - Math.cos(a) * 0.12, H + 0.72, Math.cos(a) * (r + 1.16) + Math.sin(a) * 0.12], [Math.sin(a) * (r + 1.16) + Math.cos(a) * 0.12, H + 0.72, Math.cos(a) * (r + 1.16) - Math.sin(a) * 0.12], 0.17, 12);
  }
  ringWalk(M, 0, H + 0.42, 0, r - 1.6, r - 0.5, { seg: 72, knees: 0.1, posts: 36 });
  M.turn('steel', [[0.7, H + 1.8], [0.7, H + 2.3], [0.9, H + 2.3], [0.9, H + 2.42], [0.001, H + 2.6]], 0, 0, 0, { seg: 24 });
  const bell = moving(ctx, 'guide-holder-bell', M, (o, t) => { o.position.y = tank + 2.6 + Math.sin(t * TAU / 70 + 1) * 1.7; });
  bell.position.set(x, tank + 2.6, z);
  g.add(bell);
  return g;
}

/* ---------------------------------------------- the bullet tanks */

const TF = { x0: -50.4, x1: -25, z0: 38.6, z1: 73, y: -4 };

/** A horizontal pressure tank: white shell between dished heads, saddles, manway, relief valves, a level glass, deluge hoops with their nozzles. */
function bullet(B, F, x, z0, z1, y, r) {
  const L = z1 - z0, zm = (z0 + z1) / 2;
  B.turn('creamRound', vesselProfile(r, -L / 2, L, 8), x, y, zm, { axis: 'z', seg: 40, tile: 2.4 });
  for (let z = z0 + r * 0.6; z < z1 - r * 0.4; z += 2.7) B.ring('creamRound', r + 0.004, 0.02, x, y, z, { axis: 'z', seg: 40, tubeSeg: 4 });
  for (const z of [z0 + L * 0.2, z0 + L * 0.5, z0 + L * 0.8]) {
    // A cast saddle: the tank lies in it to a third of its girth.
    const n = 10, a0 = 1.05;
    for (let i = 0; i < n; i++) {
      const a = -a0 + 2 * a0 * i / n, b = -a0 + 2 * a0 * (i + 1) / n, P = q => [x + Math.sin(q) * (r + 0.02), y - Math.cos(q) * (r + 0.02)], [ax, ay] = P(a), [bx, by] = P(b), foot = TF.y;
      B.hexa('concrete', [[ax, foot, z + 0.3], [bx, foot, z + 0.3], [bx, foot, z - 0.3], [ax, foot, z - 0.3]], [[ax, ay, z + 0.3], [bx, by, z + 0.3], [bx, by, z - 0.3], [ax, ay, z - 0.3]]);
    }
  }
  // Deluge water: a header along the back, hoops over the shell.
  B.pipe('paintRound', [[x + r + 0.3, y + 0.4, z0 + 1], [x + r + 0.3, y + 0.4, z1 + 0.6]], 0.08);
  for (let z = z0 + 2; z < z1 - 1; z += 3.6) {
    B.pipe('paintRound', Array.from({ length: 11 }, (_, i) => { const a = 1.44 - 2.88 * i / 10; return [x + Math.sin(a) * (r + 0.3), y + Math.cos(a) * (r + 0.3), z]; }), 0.035, { bend: 1, seg: 6 });
    for (const a of [-1.1, -0.55, 0, 0.55, 1.1]) F.rod('brass', [x + Math.sin(a) * (r + 0.3), y + Math.cos(a) * (r + 0.3), z], [x + Math.sin(a) * (r + 0.16), y + Math.cos(a) * (r + 0.16), z], 0.03, 6);
  }
  for (const z of [zm - 4.2, zm + 4.2]) {
    B.pipe('pipePaint', [[x, y + r - 0.1, z], [x, y + r + 0.4, z]], 0.12);
    B.turn('paintRed', [[0.14, 0], [0.2, 0.1], [0.2, 0.4], [0.1, 0.5], [0.1, 1.0], [0.05, 1.08], [0.001, 1.08]], x, y + r + 0.4, z, { seg: 14 });
    B.pipe('pipePaint', [[x, y + r + 0.62, z], [x + 0.4, y + r + 0.62, z], [x + 0.4, y + r + 3.6, z]], 0.1);
  }
  B.turn('creamRound', [[0.42, r - 0.12], [0.42, r + 0.34]], x, y, z0 + 3.2, { seg: 20 });
  B.flange('steel', [x, y + r + 0.38, z0 + 3.2], [0, 1, 0], 0.42, { bolts: 16, out: 1.3 });
  // The liquid line out of its belly, and the glass on its end.
  B.pipe('lag', [[x, y - r + 0.05, z1 - 2.5], [x, TF.y + 0.55, z1 - 2.5], [x, TF.y + 0.55, z1 + 1.6]], 0.16);
  F.rod('glassDark', [x - 0.5, y - r * 0.5, z1 + 0.05], [x - 0.5, y + r * 0.5, z1 + 0.05], 0.05, 8);
  gate(B, [x, TF.y + 0.55, z1 + 0.7], 0.15, [0, 0, 1], [0, 1, 0]);
}

export function buildTankFarm(ctx) {
  const B = bucketer(), F = bucketer(), { x0, x1, z0, z1, y } = TF, r = 2.45, cy = y + r + 1.3, X = [-45.8, -37.7, -29.6];
  platform(B, { x0, x1, z0, z1, y, legs: [[x0 + 2, z0 + 2], [x1 - 2, z0 + 2], [x0 + 2, z1 - 2], [x1 - 2, z1 - 2], [x0 + 2, 55.8], [x1 - 2, 55.8]], legW: 2.2, rail: { minX: [], maxX: [[64.2, 66.2]], minZ: [], maxZ: [] } });
  for (const x of X) bullet(B, F, x, z0 + 2.6, z1 - 7.4, cy, r);
  // A walk over the three of them, and the stair to it.
  const wz = 54.2, wy = cy + r + 0.55;
  B.span('grating', X[0] - 3.2, X[2] + 3.4, wy - 0.05, wy, wz - 0.6, wz + 0.6);
  for (const s of [-0.6, 0.6]) { B.handrail([X[0] - 3.2, wy, wz + s], [X[2] + (s < 0 ? 3.4 : 2.2), wy, wz + s], { feet: false }); B.beam('darkSteel', [X[0] - 3.2, wy - 0.16, wz + s * 0.9], [X[2] + 3.4, wy - 0.16, wz + s * 0.9], 0.08, 0.2); }
  for (const x of [X[0] - 3.1, -41.75, -33.65, X[2] + 3.3]) for (const s of [-0.5, 0.5]) B.ibeam('darkSteel', [x, y, wz + s], [x, wy - 0.26, wz + s], 0.16, 0.14);
  flight(B, [X[2] + 2.8, y, wz + 9.4], [X[2] + 2.8, wy, wz + 0.6], 0.95);
  // The manifold along the south end: three headers on sleepers, a drop to each tank, meters, two transfer pumps.
  for (const [k, [key, q]] of [['lag', 0.26], ['paintRound', 0.16], ['pipePaint', 0.2]].entries()) {
    const z = z1 - 4.6 + k * 0.85, h = y + 0.55 + k * 0.06;
    B.pipe(key, [[x0 + 1.4, h, z], [x1 - 0.4, h, z]], q);
    for (let x = x0 + 3; x < x1 - 1; x += 4) B.box('darkSteel', 0.16, h - q - y, 0.4, x, y + (h - q - y) / 2, z);
    for (const x of [-41.6, -33.4]) { gate(B, [x + k * 1.3, h, z], Math.max(0.13, q * 0.8), [1, 0, 0]); F.flange('steel', [x + k * 1.3 + 0.8, h, z], [1, 0, 0], q, { bolts: 10 }); }
  }
  pump(B, F, -44.2, y, z1 - 1.3, 0); pump(B, F, -36, y, z1 - 1.3, 0, { key: 'machine' });
  for (const [x, z, yaw] of [[x0 + 0.7, z0 + 0.7, 0.8], [x1 - 0.7, z1 - 0.7, -2.4]]) { tower(B, x, z, y, y + 12, 0.7, 0.5, { r: 0.05, brace: 0.03, bay: 1 }); floods(B, [x, y + 12.7, z], yaw, 2, 2, 0.5); }
  // The way across to the landing stage: a short bridge that carries the headers under its deck.
  pipeBridge(B, F, [x1 + 0.1, y - 0.2, z1 - 3.8], [-20.4, y - 0.2, z1 - 3.8], { w: 2.4, h: 1.5, lines: [['lag', 0.26, -0.7], ['pipePaint', 0.2, 0], ['paintRound', 0.16, 0.6]] });
  return stand(ctx, 'tank-farm', B, { fine: F, seen: 65 });
}

/* ---------------------------------------------- the sphere battery */

export function buildSpheres(ctx) {
  const B = bucketer(), F = bucketer(), r = 7, y = 6, X = -107;
  for (const z of [4, 25, 46]) {
    platform(B, { x0: X - 8.5, x1: X + 8.5, z0: z - 8.5, z1: z + 8.5, y, legs: [[X - 6.5, z - 6.5], [X + 6.5, z - 6.5], [X - 6.5, z + 6.5], [X + 6.5, z + 6.5]], joists: 4, rail: { minX: [], maxX: [], minZ: z > 4 ? [[z ? X - 1 : 0, X + 1]] : [], maxZ: z < 46 ? [[X - 1, X + 1]] : [] } });
    const cy = y + r + 1.6, g = new THREE.SphereGeometry(r, 48, 30), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 45, uv.getY(i) * 20);
    B.geo('plates', g.translate(X, cy, z));
    for (const lat of [-0.75, 0, 0.75]) B.ring('plates', r * Math.cos(lat), 0.02, X, cy + r * Math.sin(lat), z, { seg: 60, tubeSeg: 4 });
    const leg = k => { const a = (k + 0.5) / 8 * TAU; return [X + Math.sin(a) * (r - 0.2), z + Math.cos(a) * (r - 0.2)]; };
    for (let k = 0; k < 8; k++) {
      const [px, pz] = leg(k), [qx, qz] = leg((k + 1) % 8);
      B.rod('plates', [px, y, pz], [px, cy + 0.7, pz], 0.3, 14);
      B.turn('concrete', [[0.46, 0], [0.46, 1.7], [0.31, 1.8]], px, y, pz, { seg: 14 });
      B.rod('rail', [px, y + 1.9, pz], [qx, cy - 0.9, qz], 0.03, 5); B.rod('rail', [qx, y + 1.9, qz], [px, cy - 0.9, pz], 0.03, 5);
    }
    // A winding stair to the crown, the walk there and the relief valves.
    let was = null;
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, lat = -0.55 + t * 1.85, a = 0.6 + t * 3.1, q = Math.cos(lat) * r + 0.55, p = [X + Math.sin(a) * q, cy + Math.sin(lat) * r + 0.1, z + Math.cos(a) * q];
      B.box('grating', 0.8, 0.04, 0.34, ...p, 0, a - Math.PI / 2, 0);
      if (i % 4 === 0) { const o = [X + Math.sin(a) * (q + 0.4), p[1], z + Math.cos(a) * (q + 0.4)]; B.beam('rail', o, [o[0], o[1] + 1.05, o[2]], 0.04, 0.04); if (was) { B.beam('rail', [was[0], was[1] + 1.05, was[2]], [o[0], o[1] + 1.05, o[2]], 0.04, 0.04); B.beam('darkSteel', was, o, 0.04, 0.18); } was = o; }
    }
    ringWalk(B, X, cy + r + 0.35, z, 0.5, 1.9, { seg: 24, knees: 6, posts: 10 });
    B.pipe('pipePaint', [[X, cy + r - 0.1, z], [X, cy + r + 1.6, z]], 0.18); B.turn('paintRed', [[0.2, 0], [0.26, 0.1], [0.26, 0.5], [0.12, 0.6], [0.12, 1.2], [0.001, 1.25]], X, cy + r + 1.6, z, { seg: 14 });
    B.pipe('lag', [[X, cy - r + 0.1, z], [X, y + 0.6, z], [X + 7.8, y + 0.6, z]], 0.24);
    gate(B, [X + 5.6, y + 0.6, z], 0.2, [1, 0, 0]);
    if (z < 46) pipeBridge(B, F, [X, y - 0.1, z + 8.6], [X, y - 0.1, z + 12.4], { w: 1.8, h: 1.2, lines: [['lag', 0.24, 0]] });
  }
  // The bridge that ties the battery to the great sphere's ring.
  pipeBridge(B, F, [X + 8.6, y - 0.1, 25], [SPHERE.skirt.minX - 0.5, LEVEL.sphere - 2.2, 25], { w: 2.4, h: 1.8 });
  return stand(ctx, 'sphere-battery', B, { fine: F, seen: 40, shadow: true });
}

/* ---------------------------------------------- the lines between them */

export function buildWestBridges(ctx) {
  const B = bucketer(), F = bucketer();
  // From the lungs' trunk toward the guide-framed holder.
  pipeBridge(B, F, [-50.4, -2.2, -13.6], [-57.2, -6.6, -25.9], { w: 2.6, h: 1.9, lines: [['lag', 0.46, -0.6], ['pipePaint', 0.16, 0.2], ['copper', 0.06, 0.55]], walk: false });
  // From the plinth to the lungs: the pressed gas on its way to the Compressor.
  pipeBridge(B, F, [-18.8, -2.2, -7.8], [-14.7, -2.2, -7.8], { w: 2.8, h: 1.5, lines: [['lag', 0.5, -0.55], ['pipePaint', 0.18, 0.35], ['copper', 0.06, 0.85]] });
  return stand(ctx, 'west-bridges', B, { fine: F, seen: 50 });
}
