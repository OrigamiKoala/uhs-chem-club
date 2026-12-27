/**
 * bellows/plant.js — The Compressor on top of its plinth: a landmark here, and the boss the player fights on the apron in front of it.
 *
 * It is the same machine the boss engine draws (`engine/boss-compressor.js`): a sole plate, a tapering cast block with a cylinder on each
 * diagonal, a housing and a crown over it with the piston rod standing out of the top, a flywheel on the face the player lands in front of,
 * and an exhaust stack. Here it is built as such a machine is: castings bolted flange to flange, valve chests and jacket water on the
 * cylinders, a suction ring and a delivery ring feeding all four, a railed walk round the block to reach them by.
 *
 * ONLY LAMPS ARE LIT. A moving part (the rod and the flywheel) is tagged `userData.mover` and held out of the bake.
 */

import * as THREE from 'three';
import { PAD_R } from './works-plan.js';
import { bucketer, flush, turned, geometry } from './parts.js';

const TAU = Math.PI * 2;

/** One of the flywheel's six arms: an oval casting, thick at the hub, waisted, thick again at the rim. */
function arm(r0, r1, w) {
  const seg = 14, n = 12, pos = [], idx = [], uv = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, r = r0 + (r1 - r0) * t, k = w * (1 - 0.42 * Math.sin(Math.PI * (0.15 + 0.7 * t)) + 0.5 * Math.max(0, t - 0.86) / 0.14 + 0.35 * Math.max(0, 0.12 - t) / 0.12);
    for (let j = 0; j <= seg; j++) { const a = j / seg * TAU; pos.push(Math.cos(a) * k, r, Math.sin(a) * k * 0.55); uv.push(j / seg, r); }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) { const a = i * (seg + 1) + j, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = geometry(pos, new Array(pos.length).fill(0), uv, idx);
  g.computeVertexNormals();
  return g;
}

export function buildCompressorTower(ctx) {
  const g = new THREE.Group();
  g.userData.vents = [];
  const B = bucketer();
  const on = (r, a, y) => [Math.sin(a) * r, y, Math.cos(a) * r];

  // The sole plate: grouted concrete, a machined steel plate on it, holding-down bolts round the block's foot.
  B.geo('concrete', new THREE.CylinderGeometry(11.4, 11.6, 0.85, 8).toNonIndexed().rotateY(Math.PI / 8).translate(0, 0.425, 0));
  B.geo('concrete', new THREE.CylinderGeometry(11.28, 11.4, 0.12, 8).toNonIndexed().rotateY(Math.PI / 8).translate(0, 0.91, 0));
  B.turn('darkSteel', [[0.001, 0.97], [8.7, 0.97], [8.7, 1.1], [0.001, 1.1]], 0, 0, 0, { seg: 64 });
  for (let k = 0; k < 28; k++) { const [x, , z] = on(8.25, k / 28 * TAU, 0); B.cyl('bolt', 0.09, 0.09, 0.16, 6, x, 1.2, z); B.cyl('bolt', 0.05, 0.05, 0.4, 8, x, 1.3, z); }

  // The block: a bolted foot, a tapering casting ribbed up its face between bands, a cornice at its head.
  const taper = y => 7.55 - (y - 1.6) * 0.045;
  B.turn('machine', [[7.95, 1.1], [7.95, 1.42], [7.62, 1.52], [taper(1.7), 1.7], [taper(4.4), 4.4]], 0, 0, 0, { seg: 72, tile: 2.4 });
  for (const [a, b] of [[4.6, 8.4], [8.6, 12.4], [12.6, 14.35]]) B.turn('machine', [[taper(a), a], [taper(b), b]], 0, 0, 0, { seg: 72, tile: 2.4 });
  for (const y of [4.5, 8.5, 12.5]) {
    const R = taper(y);
    B.turn('machine', [[R, y - 0.1], [R + 0.3, y - 0.1], [R + 0.3, y - 0.008], [R + 0.285, y], [R + 0.3, y + 0.008], [R + 0.3, y + 0.1], [R, y + 0.1]], 0, 0, 0, { seg: 72, tile: 2.4 });
    for (let k = 0; k < 56; k++) { const [x, , z] = on(R + 0.17, k / 56 * TAU, 0); B.cyl('bolt', 0.055, 0.055, 0.32, 6, x, y, z); }
  }
  B.turn('machine', [[taper(14.35), 14.35], [7.25, 14.5], [7.25, 14.95], [7.1, 15.1], [0.001, 15.1]], 0, 0, 0, { seg: 72, tile: 2.4 });
  for (let k = 0; k < 24; k++) {
    // Cast ribs, clear of the cylinders and of the wheel.
    const a = k / 24 * TAU, near = Math.min(...[1, 3, 5, 7].map(q => Math.abs(Math.atan2(Math.sin(a - q * Math.PI / 4), Math.cos(a - q * Math.PI / 4)))));
    for (const [y0, y1] of [[1.75, 4.35], [4.65, 8.35], [8.65, 12.35]]) {
      if (near < 0.36 && y1 > 6.2) continue;
      const [x0, , z0] = on(taper(y0) + 0.06, a, 0), [x1, , z1] = on(taper(y1) + 0.06, a, 0);
      B.beam('machineFlat', [x0, y0, z0], [x1, y1, z1], 0.16, 0.34);
    }
  }
  // Inspection covers round its foot.
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 24, [x, , z] = on(taper(3) + 0.1, a, 0), d = [Math.sin(a), 0, Math.cos(a)];
    B.turn('machine', [[0.001, 0.12], [0.7, 0.1], [0.74, 0.04], [0.74, -0.1]].reverse(), 0, 0, 0, { seg: 28 }).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d))).translate(x, 3, z);
    B.bolts(Array.from({ length: 12 }, (_, i) => { const b = i / 12 * TAU, u = Math.cos(b) * 0.64, v = Math.sin(b) * 0.64; return [x + d[2] * u + d[0] * 0.12, 3 + v, z - d[0] * u + d[2] * 0.12]; }), d, 0.03, 0.05);
  }

  // The four cylinders on the diagonals: a bolted foot on the block, a barrel in its water jacket, a head with its nuts, valve chests over and
  // under it, and the pipes that go to the rings.
  const Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), CY = 8.6;
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + k * Math.PI / 2, d = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), side = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a));
    Q.setFromUnitVectors(UP, d);
    const lie = (key, prof, at, seg = 40, tile = 2.4) => B.turn(key, prof, 0, 0, 0, { seg, tile }).applyQuaternion(Q).translate(d.x * at, CY, d.z * at);
    const P = (out, up, sd = 0) => [d.x * out + side.x * sd, CY + up, d.z * out + side.z * sd];
    lie('machine', [[1.75, 6.2], [2.5, 6.9], [2.5, 7.25], [2.05, 7.3], [2.05, 7.7], [2.2, 7.75], [2.2, 10.1], [2.05, 10.15], [2.05, 10.4], [2.42, 10.45], [2.42, 10.72]], 0);
    lie('darkSteel', [[2.42, 10.74], [2.42, 11.0], [2.2, 11.08], [1.5, 11.12], [1.42, 11.3], [0.8, 11.36], [0.001, 11.36]], 0);
    for (const [r, at, n, h] of [[2.32, 7.07, 24, 0.5], [2.24, 10.86, 22, 0.62], [1.05, 11.36, 10, 0.12]]) for (let i = 0; i < n; i++) { const b = (i + 0.5) / n * TAU; B.geo('bolt', new THREE.CylinderGeometry(0.06, 0.06, h, 6).applyQuaternion(Q).translate(...P(at, Math.sin(b) * r, Math.cos(b) * r))); }
    for (const s of [1, -1]) {
      // A valve chest, its cover studded, a flanged branch out of it.
      const c = P(8.95, s * 2.42), box = new THREE.BoxGeometry(1.5, 0.75, 1.9).rotateY(a).translate(...c);
      B.geo('machineFlat', box);
      B.geo('darkSteel', new THREE.BoxGeometry(1.62, 0.1, 2.02).rotateY(a).translate(...P(8.95, s * 2.82)));
      B.bolts([[-0.72, -0.85], [0, -0.92], [0.72, -0.85], [-0.72, 0], [0.72, 0], [-0.72, 0.85], [0, 0.92], [0.72, 0.85]].map(([u, v]) => P(8.95 + v, s * 2.89, u)), [0, s, 0], 0.045, 0.06);
      const sd = 0.98;
      B.pipe(s > 0 ? 'machine' : 'pipePaint', [P(8.95, s * 2.42, 0.6), P(8.95, s * 2.42, sd + 0.35), P(8.95, s > 0 ? 4.55 : -4.2, sd + 0.35), P(8.4, s > 0 ? 4.55 : -4.2, sd + 0.35)], 0.24, { bend: 1.8, seg: 16 });
      B.flange('steel', P(8.95, s * 3.3, sd + 0.35), [0, 1, 0], 0.24, { bolts: 10 });
    }
    // Jacket water, in at the bottom and out at the top.
    B.pipe('copper', [P(9.4, 1.95, -0.9), P(9.4, 2.35, -1.15), P(7.7, 2.35, -1.15), P(7.3, 3.3, -1.15)], 0.055, { bend: 3 });
    B.pipe('copper', [P(9.4, -1.95, -0.9), P(9.4, -2.35, -1.15), P(7.9, -2.35, -1.15), P(7.9, -7.4, -1.15)], 0.055, { bend: 3 });
    // The oiler, its brass box and drips.
    B.box('brass', 0.34, 0.3, 0.34, ...P(10.0, 2.36, 0.1), 0, a, 0);
    for (const o of [-0.1, 0.02, 0.14]) B.rod('copper', P(10.0 + o, 2.25, 0.1), P(9.9 + o * 2, 2.05, 0.1), 0.012, 5);
  }
  // The delivery ring over them and the suction ring under, on hangers.
  for (const [y, r, key] of [[13.15, 0.3, 'machine'], [4.4, 0.34, 'pipePaint']]) {
    B.ring(key, 8.42, r, 0, y, 0, { seg: 88, tubeSeg: 16 });
    for (let k = 0; k < 16; k++) { const a = (k + 0.5) / 16 * TAU; B.beam('darkSteel', on(taper(y), a, y), on(8.5, a, y), 0.08, 0.16); }
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, [x, , z] = on(8.42, a, 0); B.flange('steel', [x, y, z], [Math.cos(a), 0, -Math.sin(a)], r, { bolts: 12 }); }
  }

  // The walk round the block's head, to the cylinders' upper valves: grating on knees, railed, a ladder down to the sole plate.
  const W = 15.1;
  B.turn('grating', [[7.0, W], [8.75, W], [8.75, W + 0.05], [7.0, W + 0.05]], 0, 0, 0, { seg: 72 });
  for (const [h, r] of [[1.12, 0.024], [0.6, 0.019], [0.12, 0.03]]) B.ring('rail', 8.7, r, 0, W + h, 0, { seg: 72, tubeSeg: 6 });
  for (let k = 0; k < 36; k++) { const a = k / 36 * TAU, [x, , z] = on(8.7, a, 0); B.rod('rail', [x, W, z], [x, W + 1.12, z], 0.022, 6); if (k % 3 === 0) B.beam('darkSteel', on(8.6, a, W - 0.06), on(7.1, a, W - 1.0), 0.06, 0.12); }

  // The housing: bolted where it sits on the block, a joint at mid-height, louvred windows, the domed crown and its gland.
  B.turn('machine', [[4.75, 15.1], [4.75, 15.4], [4.42, 15.5], [4.05, 19.5]], 0, 0, 0, { seg: 56, tile: 2.4 });
  B.turn('machine', [[4.05, 19.5], [4.36, 19.5], [4.36, 19.71], [4.34, 19.72], [4.36, 19.73], [4.36, 19.94], [3.98, 19.94], [3.62, 23.85], [3.95, 23.9], [3.95, 24.2], [3.6, 24.22]], 0, 0, 0, { seg: 56, tile: 2.4 });
  for (const [R, y, n, h] of [[4.6, 15.45, 30, 0.14], [4.22, 19.72, 28, 0.56], [3.8, 24.22, 24, 0.12]]) for (let k = 0; k < n; k++) { const [x, , z] = on(R, k / n * TAU, 0); B.cyl('bolt', 0.055, 0.055, h, 6, x, y, z); }
  const dome = Array.from({ length: 12 }, (_, i) => { const t = i / 11 * 1.32; return [Math.cos(t) * 3.58, 24.2 + Math.sin(t) * 2.3]; });
  B.turn('darkSteel', [...dome, [0.9, 26.44]], 0, 0, 0, { seg: 48 });
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) / 8 * TAU, R = 4.27, [x, , z] = on(R, a, 0);
    B.box('darkSteel', 1.1, 2.3, 0.12, x, 17.5, z, 0, a, 0);
    for (let q = 0; q < 9; q++) B.geo('machineFlat', new THREE.BoxGeometry(0.94, 0.17, 0.03).rotateX(-0.6).translate(0, 16.62 + q * 0.22, R + 0.09).rotateY(a));
  }
  B.turn('steel', [[1.45, 26.2], [1.45, 26.5], [1.12, 26.55], [1.12, 27.15], [1.3, 27.2], [1.3, 27.42], [0.66, 27.42]], 0, 0, 0, { seg: 32 });
  for (let k = 0; k < 10; k++) { const [x, , z] = on(1.2, k / 10 * TAU, 0); B.cyl('bolt', 0.05, 0.05, 0.3, 6, x, 27.45, z); }

  // The flywheel's bearings: a pedestal each side of the hub, off the sole plate, and the shaft out of the block.
  for (const z of [9.9]) {
    B.hexa('machineFlat', [[-1.5, 1.1, z - 0.42], [-1.5, 1.1, z + 0.42], [1.5, 1.1, z + 0.42], [1.5, 1.1, z - 0.42]], [[-0.75, 8.5, z - 0.32], [-0.75, 8.5, z + 0.32], [0.75, 8.5, z + 0.32], [0.75, 8.5, z - 0.32]]);
    B.turn('machine', [[0.9, -0.42], [0.9, 0.42]], 0, 9.2, z, { seg: 28, axis: 'z' });
    B.turn('darkSteel', [[0.42, 0.42], [0.9, 0.42]].reverse(), 0, 9.2, z, { seg: 28, axis: 'z' });
    B.bolts([[-0.62, 0.62], [0.62, 0.62], [-0.62, -0.62], [0.62, -0.62]].map(([x, y]) => [x, 9.2 + y, z + 0.44]), [0, 0, 1], 0.07, 0.1);
    B.box('brass', 0.26, 0.3, 0.26, 0, 10.24, z);
  }
  B.turn('bright', [[0.38, 6.8], [0.38, 10.5], [0.34, 10.55], [0.001, 10.55]], 0, 9.2, 0, { seg: 24, axis: 'z' });

  // The exhaust stack: a lagged uptake off the housing, banded, laddered, stayed to the crown, a cowl at its mouth.
  const SX = 4.6, SZ = -3.2;
  B.turn('darkSteel', [[1.75, 15.12], [1.75, 15.35], [1.42, 15.45], [1.28, 18]], SX, 0, SZ, { seg: 32 });
  B.turn('lagUv', [[1.28, 18], [1.02, 30], [0.96, 36.5]], SX, 0, SZ, { seg: 32, tile: 2 });
  for (let y = 18; y < 36; y += 2.25) { const r = 1.28 - (y - 18) * 0.0175; B.turn('darkSteel', [[r, y - 0.05], [r + 0.03, y - 0.05], [r + 0.03, y + 0.05], [r, y + 0.05]], SX, 0, SZ, { seg: 32 }); }
  B.turn('darkSteel', [[0.96, 36.5], [1.18, 36.5], [1.18, 37.1], [1.1, 37.3], [0.86, 37.3], [0.86, 34]], SX, 0, SZ, { seg: 32 });
  B.ladder([SX + 1.34, 15.15, SZ], 20.6, 'z', 1);
  for (const [x, z] of [[1.2, -2.2], [2.6, -0.4]]) B.rod('rail', [x, 24.3, z], [SX - 0.8, 29.5, SZ + 0.4], 0.04, 6);
  B.pipe('steel', [[2.6, 21.5, -2.2], [SX - 0.9, 21.5, SZ + 0.6]], 0.5, { seg: 20 });
  g.userData.vents.push([SX, 37.6, SZ]);

  flush(ctx, B.buckets, g, 'compressor', { phys: null, cell: Infinity });
  for (const m of g.children) delete m.userData.phys;

  // The piston rod: ground steel, a collar and a crosshead's lifting eye on its end. It strokes, so it is held out of any bake.
  const rod = new THREE.Mesh(ctx.own(turned([[0.001, -6], [0.6, -6], [0.6, 5.2], [0.74, 5.25], [0.74, 5.75], [0.6, 5.8], [0.5, 5.98], [0.001, 6]], 32)), ctx.M.bright);
  rod.position.set(0, 31, 0);
  rod.castShadow = rod.receiveShadow = ctx.t4;
  rod.userData.noMerge = true;
  rod.userData.mover = { kind: 'stroke', base: 31, amp: 1.6, rate: 1.9 };
  g.add(rod);

  // The flywheel: a rim of I section turned bright on its face, six oval arms, a split hub, turning slowly.
  const wheel = new THREE.Group(), WB = bucketer();
  wheel.position.set(0, 9.2, 8.95);
  wheel.userData.noMerge = true;
  wheel.userData.mover = { kind: 'spin', rate: 0.5 };
  WB.turn('wheel', [[6.05, -0.42], [6.95, -0.42], [6.95, -0.4]], 0, 0, 0, { seg: 96, axis: 'z', tile: 2.4 });
  WB.turn('bright', [[6.95, -0.4], [7.0, -0.36], [7.0, 0.36], [6.95, 0.4]], 0, 0, 0, { seg: 96, axis: 'z' });
  WB.turn('wheel', [[6.95, 0.4], [6.95, 0.42], [6.05, 0.42], [6.05, 0.2], [5.9, 0.16], [5.9, -0.16], [6.05, -0.2], [6.05, -0.42]], 0, 0, 0, { seg: 96, axis: 'z', tile: 2.4 });
  for (let i = 0; i < 6; i++) WB.geo('wheel', arm(0.7, 5.95, 0.46).rotateZ(i * TAU / 6));
  WB.turn('wheel', [[0.4, -0.62], [1.12, -0.62], [1.2, -0.5], [1.2, 0.5], [1.12, 0.62], [0.4, 0.62]], 0, 0, 0, { seg: 40, axis: 'z', tile: 2.4 });
  WB.bolts([[-0.86, 0.3], [0.86, 0.3], [-0.86, -0.3], [0.86, -0.3]].map(([x, y]) => [x, y, 0.62]), [0, 0, 1], 0.09, 0.14);
  // Barring holes round the rim's face.
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; WB.geo('glassDark', new THREE.CylinderGeometry(0.075, 0.075, 0.012, 12).rotateX(Math.PI / 2).translate(Math.cos(a) * 6.5, Math.sin(a) * 6.5, 0.418)); }
  flush(ctx, WB.buckets, wheel, 'flywheel', { phys: null, cell: Infinity });
  for (const m of wheel.children) delete m.userData.phys;
  g.add(wheel);
  return g;
}

/** The pad the Avalon lands on: its rings are painted on the deck (`deck.jpg`); here are its tie-downs, a ring in a cup, flush. */
export function buildLandingPad(ctx) {
  const g = new THREE.Group(), B = bucketer();
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + Math.PI / 8, x = Math.cos(a) * (PAD_R - 0.95), z = Math.sin(a) * (PAD_R - 0.95);
    B.turn('darkSteel', [[0.001, 0.006], [0.2, 0.006], [0.23, 0.02], [0.27, 0.02], [0.29, 0.004]].reverse(), x, 0.004, z, { seg: 24 });
    B.geo('bright', new THREE.TorusGeometry(0.12, 0.018, 8, 24).rotateX(-Math.PI / 2 + 0.12).translate(x, 0.045, z));
    B.bolts([0, 1, 2, 3].map(k => [x + Math.cos(k * TAU / 4 + 0.4) * 0.25, 0.03, z + Math.sin(k * TAU / 4 + 0.4) * 0.25]), [0, 1, 0], 0.016, 0.016);
  }
  flush(ctx, B.buckets, g, 'pad', { cell: Infinity, shadow: false });
  return g;
}
