/**
 * bellows/lungs.js — the pair of bellows the works is called after: two leather lungs, ten metres across, in a guide cage each, worked by one
 * rocking beam on an A-frame between them. As one is drawn up it fills through the flap valves in its pan; as the other is pressed down it
 * sends its gas along the trunk behind them. Two hydraulic rams rock the beam.
 *
 * WHAT MOVES. The beam turns on its trunnions; each lung is stretched and pressed between its fixed pan and its lid; the lid rides its guides
 * and hangs from the beam's end by a rod whose length never changes; the rams' rods follow the beam. `PERIOD` is one whole breath.
 */

import * as THREE from 'three';
import { bucketer, turned } from './parts.js';
import { platform, stairTower, stand, moving, tower, truss, TAU, floods, gate, pump } from './frames.js';

const Y = -2, Z = -4, XS = [-42, -26], PIVOT = [-34, 17.4, Z], ARM = 8, ROD = 6.6;
const PAN = Y + 1.5, REST = PIVOT[1] - ROD - PAN - 0.55, SWING = 0.225, PERIOD = 15;
const R_OUT = 5.1, R_IN = 4.25, FOLDS = 11;

/** The lung's cloth at its middle height: folds round in the hollow, sharper at the rim where the leather is creased. */
function pleats() {
  const prof = [], N = 8;
  for (let i = 0; i <= FOLDS * N; i++) { const t = i / N, s = Math.abs(Math.sin(Math.PI * t)); prof.push([R_IN + (R_OUT - R_IN) * (1 - (1 - s) ** 1.5), REST * i / (FOLDS * N)]); }
  return turned(prof, 72, { tile: 1.2 });
}

/** The beam: a cast web between two flanges, deep at the trunnion and drawn in to its ends, lightened by round holes. */
function beam(B) {
  const depth = x => 0.42 + 0.95 * (1 - (Math.abs(x) / (ARM + 0.7)) ** 2) , n = 28, X = i => -ARM - 0.7 + (2 * ARM + 1.4) * i / n;
  const holes = [-6.1, -4.3, -2.35, 2.35, 4.3, 6.1], sh = new THREE.Shape();
  for (let i = 0; i <= n; i++) sh[i ? 'lineTo' : 'moveTo'](X(i), depth(X(i)));
  for (let i = n; i >= 0; i--) sh.lineTo(X(i), -depth(X(i)));
  for (const h of holes) { const p = new THREE.Path(); p.absellipse(h, 0, 0.62, depth(h) * 0.58, 0, TAU, true); sh.holes.push(p); }
  for (const z of [-0.62, 0.62]) {
    B.geo('oxide', new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false, curveSegments: 14 }).translate(0, 0, z - 0.06));
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) B.beam('oxide', [X(i), s * depth(X(i)), z], [X(i + 1), s * depth(X(i + 1)), z], 0.42, 0.1);
    for (const h of holes) B.geo('oxide', new THREE.TorusGeometry(1, 0.07, 6, 24).scale(0.64, depth(h) * 0.6, 1).translate(h, 0, z));
    for (const x of [-7.1, -5.2, -3.3, -1.25, 1.25, 3.3, 5.2, 7.1]) B.span('oxide', x - 0.05, x + 0.05, -depth(x) + 0.04, depth(x) - 0.04, z - 0.19, z + 0.19);
  }
  // Distance pieces between the two webs, the trunnion boss and its shaft, the pins at the ends.
  for (const x of [-6.9, -3.3, 3.3, 6.9]) B.rod('steel', [x, 0.2, -0.6], [x, 0.2, 0.6], 0.1, 12);
  B.turn('oxideRound', [[0.75, -0.82], [0.9, -0.76], [0.9, 0.76], [0.75, 0.82], [0.4, 0.84]], 0, 0, 0, { axis: 'z', seg: 32 });
  B.rod('bright', [0, 0, -2.45], [0, 0, 2.45], 0.36, 28);
  for (const s of [-1, 1]) { B.rod('bright', [s * ARM, 0, -0.95], [s * ARM, 0, 0.95], 0.2, 20); B.turn('oxideRound', [[0.2, -0.76], [0.46, -0.72], [0.46, 0.72], [0.2, 0.76]], s * ARM, 0, 0, { axis: 'z', seg: 24 }); B.rod('bright', [s * 2.2, -depth(2.2) - 0.18, -0.7], [s * 2.2, -depth(2.2) - 0.18, 0.7], 0.12, 14); }
}

/** What stands still about one lung: its pan with the flap valves, its guide cage, its walk. */
function cage(B, F, x) {
  // The pan: a riveted drum on feet, a rolled rim the cloth is clamped under.
  B.turn('drum', [[5.3, Y + 0.25], [5.3, PAN - 0.12]], x, 0, Z, { seg: 64, tile: 4 });
  B.turn('steel', [[5.3, PAN - 0.12], [5.55, PAN - 0.12], [5.55, PAN + 0.02], [4.6, PAN + 0.02]], x, 0, Z, { seg: 64 });
  F.bolts(Array.from({ length: 60 }, (_, i) => [x + Math.sin(i / 60 * TAU) * 5.42, PAN + 0.04, Z + Math.cos(i / 60 * TAU) * 5.42]), [0, 1, 0], 0.035, 0.06);
  for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TAU; B.box('darkSteel', 0.4, 0.5, 0.5, x + Math.sin(a) * 5.1, Y + 0.16, Z + Math.cos(a) * 5.1, 0, a, 0); }
  // Four flap-valve chests round the front and sides: a cast frame, louvred leather flaps behind a guard.
  for (const a of [-0.62, 0, 0.62]) {
    const px = x + Math.sin(a) * 5.45, pz = Z + Math.cos(a) * 5.45, at = (u, h, o) => [px + Math.cos(a) * u + Math.sin(a) * o, Y + h, pz - Math.sin(a) * u + Math.cos(a) * o];
    B.box('machineFlat', 1.7, 0.98, 0.3, ...at(0, 0.75, 0), 0, a, 0);
    for (let k = 0; k < 4; k++) B.box('paint2', 1.4, 0.16, 0.04, ...at(0, 0.42 + k * 0.22, 0.18), 0, a, 0);
    for (const u of [-0.76, 0.76]) F.bolts([0.36, 0.75, 1.14].map(h => at(u, h, 0.17)), [Math.sin(a), 0, Math.cos(a)], 0.03, 0.05);
  }
  // Four guide columns of rolled section, tied at the head by a ring of lattice with a walk on it.
  const top = PIVOT[1] - 3.4, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + a * 4.45, Z + b * 4.45]);
  for (const [cx, cz] of C) {
    B.ibeam('darkSteel', [cx, Y, cz], [cx, top, cz], 0.46, 0.36, new THREE.Vector3(cx - x, 0, cz - Z).normalize());
    B.box('darkSteel', 0.8, 0.06, 0.8, cx, Y + 0.05, cz, 0, Math.PI / 4, 0);
    B.beam('bright', [cx - Math.sign(cx - x) * 0.2, PAN + 1, cz - Math.sign(cz - Z) * 0.2], [cx - Math.sign(cx - x) * 0.2, top - 0.6, cz - Math.sign(cz - Z) * 0.2], 0.09, 0.09);
  }
  for (let k = 0; k < 4; k++) {
    const [a, b] = [C[k], C[(k + 1) % 4]];
    truss(B, [a[0], top, a[1]], [b[0], top, b[1]], { w: 0.5, h: 0.9, bay: 1.1, r: 0.05, brace: 0.045 });
    // Tie rods crossed down each side, above and below the lid's travel.
    for (const [p, q] of [[a, b], [b, a]]) B.rod('rail', [p[0], top - 1, p[1]], [q[0], PAN + 0.6, q[1]], 0.022, 6);
  }
}

export function buildLungs(ctx) {
  const B = bucketer(), F = bucketer();
  platform(B, { x0: -49, x1: -19, z0: -16.4, z1: 7.6, y: Y, legs: [[-47, -14], [-34, -14], [-21, -14], [-47, 5.6], [-34, 5.6], [-21, 5.6]], legW: 2.2, rail: { minX: [[-9, -6]], maxX: [[-9.4, -6.2]], minZ: [[-36, -32]], maxZ: [] } });
  for (const x of XS) cage(B, F, x);

  // The A-frame: two trestles of plate girder, a bearing on each, tied across under the beam.
  for (const s of [-1, 1]) {
    const z = Z + s * 1.95, y = PIVOT[1] - 0.62;
    for (const q of [-1, 1]) B.ibeam('oxide', [-34 + q * 1.35, Y, z + s * 2.4], [-34 + q * 0.42, y, z], 0.5, 0.34, new THREE.Vector3(1, 0, 0));
    for (const t of [0.22, 0.45, 0.68]) { const w = 1.35 - 0.93 * t, zz = z + s * 2.4 * (1 - t), yy = Y + (y - Y) * t; B.ibeam('oxide', [-34 - w, yy, zz], [-34 + w, yy, zz], 0.26, 0.2); }
    B.box('oxide', 1.9, 0.3, 0.9, -34, y + 0.1, z);
    B.turn('machine', [[0.38, -0.36], [0.72, -0.36], [0.72, 0.36], [0.38, 0.36]], -34, PIVOT[1], z, { axis: 'z', seg: 28 });
    B.box('machineFlat', 1.7, 0.5, 0.66, -34, PIVOT[1] - 0.3, z);
    B.box('brass', 0.2, 0.26, 0.2, -34, PIVOT[1] + 0.82, z);
    F.bolts([-0.66, 0.66].flatMap(u => [-0.2, 0.2].map(w => [-34 + u, PIVOT[1] - 0.02, z + w])), [0, 1, 0], 0.06, 0.12);
    for (const q of [-1, 1]) B.box('concrete', 1.1, 0.5, 1.2, -34 + q * 1.35, Y + 0.25, z + s * 2.4);
  }
  // A walk round the bearings, and the stair up to it from the deck.
  for (const s of [-1, 1]) {
    const z0 = Z + (s > 0 ? 2.75 : -4.15), z1 = z0 + 1.4, y = PIVOT[1] - 1.3;
    B.span('grating', -36.2, -31.8, y - 0.05, y, z0, z1);
    B.handrail([-36.2, y, s > 0 ? z1 : z0], [-31.8, y, s > 0 ? z1 : z0], { toe: false, feet: false });
    for (const x of [-36.2, -31.8]) B.handrail([x, y, z0], [x, y, z1], { toe: false, feet: false });
  }
  stairTower(B, -34, 3.0, Y, PIVOT[1] - 1.3, { lx: 4.4, lz: 2.2, storey: 3.2 });

  // The rams: a cylinder each side of the trestle, its foot in a clevis, its hoses to the power pack.
  for (const s of [-1, 1]) {
    const x = -34 + s * 2.2;
    B.turn('navy', [[0.001, Y + 0.5], [0.3, Y + 0.5], [0.34, Y + 0.6], [0.34, Y + 9.6], [0.4, Y + 9.65], [0.4, Y + 10], [0.2, Y + 10.05]], x, 0, Z, { seg: 24 });
    B.box('darkSteel', 0.8, 0.5, 0.8, x, Y + 0.25, Z);
    B.pipe('rubber', [[x, Y + 1, Z - 0.3], [x, Y + 1, Z - 1.4], [x, Y + 0.2, Z - 1.4], [-34, Y + 0.2, -9.2]], 0.045);
    B.pipe('steel', [[x + s * 0.36, Y + 9.2, Z], [x + s * 0.5, Y + 9.2, Z], [x + s * 0.5, Y + 0.7, Z], [x + s * 0.5, Y + 0.7, Z - 1.2]], 0.035);
  }
  B.box('navyFlat', 2.6, 1.3, 1.3, -34, Y + 0.65, -9.9);
  for (let i = 0; i < 7; i++) B.box('paint2', 0.9, 0.05, 0.03, -34.6, Y + 0.45 + i * 0.12, -9.23);
  B.box('caseDark', 0.7, 0.5, 0.06, -33.3, Y + 0.95, -9.22);
  for (const x of [-34.7, -33.3]) B.turn('navy', [[0.001, 1.3], [0.24, 1.3], [0.24, 1.9], [0.15, 1.98], [0.001, 1.98]], x, Y, -9.9, { seg: 18 });

  // The trunk behind them: a leg from each pan, one header, the way off to the plinth and to the gasholder.
  const T = [Y + 1.0, -13.4];
  for (const x of XS) {
    B.pipe('lag', [[x, T[0], Z - 5.0], [x, T[0], T[1]]], 0.62, { bend: 1.4, seg: 24 });
    B.flange('steel', [x, T[0], Z - 6.3], [0, 0, 1], 0.62, { bolts: 24, out: 1.25 });
    gate(B, [x, T[0], Z - 7.7], 0.3, [0, 0, 1], [0, 1, 0]);
  }
  B.pipe('lag', [[-48.6, T[0], T[1]], [-19.2, T[0], T[1]]], 0.72, { seg: 26 });
  for (let x = -47; x < -20; x += 4.5) { B.box('darkSteel', 0.3, 0.36, 1.2, x, Y + 0.18, T[1]); B.ring('darkSteel', 0.735, 0.02, x, T[0], T[1], { axis: 'x', seg: 24, tubeSeg: 4 }); }
  for (const x of [-44, -30.5, -23]) B.flange('steel', [x, T[0], T[1]], [1, 0, 0], 0.72, { bolts: 26, out: 1.22 });
  for (const [x, h] of [[-38, 7.5], [-30, 7.5]]) { B.pipe('lag', [[x, T[0] + 0.6, T[1]], [x, Y + h, T[1]]], 0.28); B.turn('steel', [[0.28, h - 0.1], [0.5, h + 0.1], [0.5, h + 0.16], [0.04, h + 0.5], [0.001, h + 0.5]], x, Y, T[1], { seg: 20 }); }
  pump(B, F, -46.2, Y, 5.4, 0); pump(B, F, -22.6, Y, 5.4, Math.PI, { key: 'machine' });
  for (const [x, yaw] of [[-48.3, 2.3], [-19.7, -2.3]]) { tower(B, x, 7, Y, Y + 11, 0.7, 0.5, { r: 0.05, brace: 0.03, bay: 1 }); floods(B, [x, Y + 11.7, 7], yaw, 2, 2, 0.5); }

  const g = stand(ctx, 'lungs', B, { fine: F, seen: 80 });

  /* ------------------------------------------------------------ what moves */
  const at = t => SWING * Math.sin(t * TAU / PERIOD);
  const arm = bucketer();
  beam(arm);
  const rocker = moving(ctx, 'lungs-beam', arm, (o, t) => { o.rotation.z = at(t); });
  rocker.position.set(...PIVOT);
  g.add(rocker);
  XS.forEach((x, i) => {
    const s = i ? 1 : -1;
    // The height of the lid's pin under the beam's end: the rod keeps its length while the end swings a little inward.
    const pin = t => { const a = at(t) * 1, ex = ARM * Math.cos(a), ey = s * ARM * Math.sin(a), dx = ex - ARM; return { y: PIVOT[1] + ey - Math.sqrt(ROD * ROD - dx * dx), tilt: s * dx / ROD }; };
    const L = bucketer();
    L.geo('leather', pleats());
    // A hoop of flat bar in every hollow holds the cloth out.
    for (let k = 1; k < FOLDS; k++) L.ring('darkSteel', R_IN + 0.02, 0.055, 0, REST * k / FOLDS, 0, { seg: 60, tubeSeg: 6 });
    const cloth = moving(ctx, `lungs-cloth-${i}`, L, (o, t) => { o.scale.y = (pin(t).y - 0.55 - PAN) / REST; });
    cloth.position.set(x, PAN, Z);
    g.add(cloth);

    const D = bucketer();
    // The lid: a ribbed iron plate clamped over the cloth, its weights, the crosshead, and a roller carriage to each guide.
    D.turn('machine', [[4.3, -0.02], [5.4, -0.02], [5.4, 0.16], [4.9, 0.22], [0.9, 0.34], [0.001, 0.34]], 0, 0, 0, { seg: 64, tile: 2.4 });
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; D.beam('machineFlat', [Math.sin(a) * 0.8, 0.42, Math.cos(a) * 0.8], [Math.sin(a) * 4.9, 0.27, Math.cos(a) * 4.9], 0.09, 0.26); }
    for (let k = 0; k < 6; k++) { const a = (k + 0.5) / 6 * TAU; D.turn('darkSteel', [[0.001, 0], [0.48, 0], [0.5, 0.03], [0.5, 0.44], [0.48, 0.47], [0.001, 0.47]], Math.sin(a) * 3.2, 0.3, Math.cos(a) * 3.2, { seg: 20 }); }
    for (const w of [-0.34, 0.34]) D.box('machineFlat', 0.7, 0.6, 0.12, 0, 0.55, w);
    D.rod('bright', [0, 0.55, -0.5], [0, 0.55, 0.5], 0.15, 16);
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      D.beam('machineFlat', [a * 2.9, 0.42, b * 2.9], [a * 4.05, 0.42, b * 4.05], 0.4, 0.3);
      for (const h of [0.1, 0.72]) D.rod('rubber', [a * 4.1 - b * 0.1, h, b * 4.1 + a * 0.1], [a * 4.1 + b * 0.1, h, b * 4.1 - a * 0.1], 0.15, 14);
    }
    const lid = moving(ctx, `lungs-lid-${i}`, D, (o, t) => { o.position.y = pin(t).y - 0.55; });
    lid.position.set(x, PAN + REST, Z);
    g.add(lid);

    const K = bucketer();
    K.rod('bright', [0, 0.35, 0], [0, ROD - 0.35, 0], 0.13, 18);
    for (const h of [0, ROD]) { K.turn('oxideRound', [[0.16, -0.24], [0.36, -0.24], [0.36, 0.24], [0.16, 0.24]], 0, h, 0, { axis: 'z', seg: 20 }); K.turn('steel', [[0.24, -0.3], [0.13, 0.3]].map(([r, y]) => [r, y * (h ? -1 : 1)]).sort((p, q) => p[1] - q[1]), 0, h + (h ? -0.6 : 0.6), 0, { seg: 16 }); }
    const rod = moving(ctx, `lungs-rod-${i}`, K, (o, t) => { const p = pin(t); o.position.y = p.y; o.rotation.z = -p.tilt; });
    rod.position.set(x, PIVOT[1] - ROD, Z);
    g.add(rod);

    const Q = bucketer();
    Q.rod('bright', [0, -6.2, 0], [0, -0.2, 0], 0.17, 18);
    Q.turn('darkSteel', [[0.13, -0.26], [0.27, -0.26], [0.27, 0.26], [0.13, 0.26]], 0, 0, 0, { axis: 'z', seg: 18 });
    const ram = moving(ctx, `lungs-ram-${i}`, Q, (o, t) => { const a = at(t), d = 0.42 + 0.95 * (1 - (2.2 / (ARM + 0.7)) ** 2) + 0.18; o.position.set(-34 + s * 2.2 * Math.cos(a) + d * Math.sin(a), PIVOT[1] + s * 2.2 * Math.sin(a) - d * Math.cos(a), Z); });
    ram.position.set(-34 + s * 2.2, PIVOT[1] - 1.45, Z);
    g.add(ram);
  });
  g.userData.vents = [[-38, Y + 8.4, T[1]], [-30, Y + 8.4, T[1]]];
  return g;
}
