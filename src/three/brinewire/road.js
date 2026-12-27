/**
 * brinewire/road.js — THE BARRAGE'S RAILWAY AND ITS GATE HOUSES' OUTSIDES. A narrow line let into the crest road runs from the pad's yard to the
 * south yard, where a small tank engine stands with two wagons of plates in front of the hall. The two gate houses wear dressed corners, a
 * cornice, gutters and hoods over their doors, and carry their sluices' lifting gear on the lagoon side.
 */

import * as THREE from 'three';
import { CREST, WALL, WALL_T, ROOMS, LAGOON } from './barrage-plan.js';
import { bucketer, flush, dome, dial, standPieces } from './build.js';
import { plateRack } from './pier.js';

const F = CREST, G2 = 0.38, LINE = -26.6;

/** Two rails let into the paving along a list of points: a flush head with its groove. */
function track(B, pts) {
  const v = pts.map(p => new THREE.Vector3(p[0], 0, p[1])), c = new THREE.CatmullRomCurve3(v, false, 'catmullrom', 0.0), n = Math.max(2, Math.round(c.getLength() / 1.4));
  for (let i = 0; i < n; i++) {
    const a = c.getPointAt(i / n), b = c.getPointAt((i + 1) / n), ta = c.getTangentAt(i / n), tb = c.getTangentAt((i + 1) / n);
    for (const s of [-G2, G2]) { const p = [a.x + ta.z * s, F + 0.004, a.z - ta.x * s], q = [b.x + tb.z * s, F + 0.004, b.z - tb.x * s], o = s < 0 ? 0.06 : -0.06; B.beam('machined', p, q, 0.055, 0.02); B.beam('void', [p[0] + ta.z * o, F - 0.002, p[2] - ta.x * o], [q[0] + tb.z * o, F - 0.002, q[2] - tb.x * o], 0.05, 0.014); }
  }
}

/** The engine: a saddle tank on four coupled wheels, headed along +x. Its middle at (x, z). */
function engine(B, x, z) {
  const y = F, E = 'enamel', at = (a, h, c) => [x + a, y + h, z + c];
  B.box('paintRed', 4.6, 0.24, 1.15, ...at(0, 0.72, 0)); for (const a of [-2.35, 2.35]) { B.box('paintRed', 0.12, 0.42, 1.5, ...at(a, 0.72, 0)); B.cyl('machined', 0.17, 0.17, 0.06, 18, ...at(a + Math.sign(a) * 0.3, 0.74, 0), 0, 0, Math.PI / 2); B.cyl('castIron', 0.08, 0.08, 0.3, 12, ...at(a + Math.sign(a) * 0.15, 0.74, 0), 0, 0, Math.PI / 2); }
  for (const a of [-0.75, 0.75]) for (const s of [-1, 1]) {
    B.cyl('castIron', 0.4, 0.4, 0.09, 30, ...at(a, 0.41, s * G2), Math.PI / 2, 0, 0); B.ring('machined', 0.4, 0.028, ...at(a, 0.41, s * (G2 + 0.045)), { axis: 'z', seg: 30 }); for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; B.beam('paintRed', at(a, 0.41, s * (G2 + 0.055)), at(a + Math.sin(t) * 0.36, 0.41 + Math.cos(t) * 0.36, s * (G2 + 0.055)), 0.05, 0.03); }
    B.cyl('machined', 0.06, 0.06, 0.12, 12, ...at(a + 0.12, 0.28, s * (G2 + 0.14)), Math.PI / 2, 0, 0);
  }
  for (const s of [-1, 1]) { B.beam('machined', at(-0.72, 0.28, s * 0.54), at(0.96, 0.28, s * 0.54), 0.03, 0.08); B.cyl('enamelDark', 0.2, 0.2, 0.62, 20, ...at(1.95, 0.6, s * 0.64), 0, 0, Math.PI / 2); B.beam('machined', at(1.6, 0.6, s * 0.62), at(0.9, 0.32, s * 0.6), 0.025, 0.06); B.box(E, 3.4, 0.05, 0.42, ...at(0.6, 0.92, s * 0.62)); for (const a of [-0.75, 0.75]) for (let i = 0; i < 8; i++) { const t0 = 0.12 + i * 0.363, t1 = t0 + 0.363; B.beam(E, at(a + Math.cos(t0) * 0.47, 0.43 + Math.sin(t0) * 0.47, s * 0.56), at(a + Math.cos(t1) * 0.47, 0.43 + Math.sin(t1) * 0.47, s * 0.56), 0.2, 0.025); } }
  // Boiler, smokebox and door, saddle tank, chimney with its copper cap, dome, whistle.
  B.cyl('enamelDark', 0.46, 0.46, 0.75, 32, ...at(1.95, 1.4, 0), 0, 0, Math.PI / 2); B.cyl(E, 0.44, 0.44, 2.6, 32, ...at(0.4, 1.4, 0), 0, 0, Math.PI / 2); B.turn('enamelDark', [[0.4, 0], [0.38, 0.05], [0.2, 0.11], [0.001, 0.12]], ...at(2.32, 1.4, 0), { axis: 'x', seg: 30 }); for (const c of [-1, 1]) B.rod('machined', at(2.47, 1.4, 0), at(2.47, 1.4 + c * 0.13, 0.1), 0.012, 6);
  { const s = new THREE.Shape(); s.absarc(0, 0, 0.66, -0.35, Math.PI + 0.35, false); s.absarc(0, 0, 0.45, Math.PI + 0.35, -0.35, true); B.geo(E, new THREE.ExtrudeGeometry(s, { depth: 1.9, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 22 }).rotateY(Math.PI / 2).translate(...at(-0.35, 1.4, 0))); for (const a of [0.0, 1.2]) B.turn('brass', [[0.672, -0.02], [0.69, -0.02], [0.69, 0.02], [0.672, 0.02]], ...at(a, 1.4, 0), { axis: 'x', seg: 40 }); }
  B.turn('enamelDark', [[0.2, 0.42], [0.15, 0.55], [0.13, 1.1], [0.17, 1.12]], ...at(1.95, 1.4, 0), { seg: 24 }); B.turn('copper', [[0.14, 1.1], [0.2, 1.14], [0.21, 1.22], [0.12, 1.24]], ...at(1.95, 1.4, 0), { seg: 24 }); B.cyl('brass', 0.12, 0.14, 0.12, 20, ...at(1.0, 2.1, 0)); B.turn('brass', [[0.17, 0.6], [0.17, 0.86], ...dome(0.17, 0.86, 0.14, 5).slice(1)], ...at(-0.7, 1.4, 0), { seg: 24 }); B.cyl('brass', 0.02, 0.02, 0.2, 8, ...at(-0.95, 2.35, 0.1));
  B.cyl('brass', 0.1, 0.1, 0.16, 18, ...at(2.36, 2.02, 0), 0, 0, Math.PI / 2); B.cyl('glass', 0.085, 0.085, 0.02, 18, ...at(2.45, 2.02, 0), 0, 0, Math.PI / 2); B.box('enamelDark', 0.16, 0.12, 0.06, ...at(2.33, 1.9, 0));
  // The cab: side sheets cut low, spectacle plates with round lights, an arched roof, the backhead's pipes.
  for (const s of [-1, 1]) { B.box(E, 1.35, 0.85, 0.04, ...at(-1.6, 1.35, s * 0.74)); for (const a of [-2.24, -0.96]) B.box(E, 0.07, 1.0, 0.05, ...at(a, 2.2, s * 0.74)); B.rod('brass', at(-2.1, 1.0, s * 0.79), at(-2.1, 2.3, s * 0.79), 0.014, 6); B.box('tread', 0.45, 0.04, 0.3, ...at(-1.6, 0.42, s * 0.72)); }
  B.box(E, 0.04, 0.9, 1.45, ...at(-0.96, 2.25, 0)); B.box(E, 0.04, 0.95, 1.45, ...at(-2.24, 1.35, 0)); for (const s of [-1, 1]) { B.cyl('brass', 0.16, 0.16, 0.06, 20, ...at(-0.96, 2.4, s * 0.45), 0, 0, Math.PI / 2); B.cyl('glassDark', 0.13, 0.13, 0.07, 20, ...at(-0.96, 2.4, s * 0.45), 0, 0, Math.PI / 2); }
  { const s = new THREE.Shape(); s.moveTo(-0.86, 0); s.quadraticCurveTo(0, 0.32, 0.86, 0); s.lineTo(0.86, 0.05); s.quadraticCurveTo(0, 0.37, -0.86, 0.05); B.geo('enamelDark', new THREE.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: false, curveSegments: 12 }).rotateY(Math.PI / 2).translate(...at(-2.45, 2.7, 0))); }
  B.cyl(E, 0.42, 0.42, 0.5, 26, ...at(-1.1, 1.4, 0), 0, 0, Math.PI / 2); for (const c of [-0.18, 0.18]) dial(B, ...at(-1.36, 1.95, c), 0.09, '-x', 0.6, { ticks: 5 }); B.rod('machined', at(-1.4, 1.62, -0.2), at(-1.42, 1.72, 0.22), 0.016, 6); B.box('castIron', 0.05, 0.26, 0.3, ...at(-1.37, 1.18, 0));
}

function wagon(B, x, z) {
  for (const a of [-0.8, 0.8]) for (const s of [-1, 1]) { B.cyl('castIron', 0.26, 0.26, 0.08, 24, x + a, F + 0.27, z + s * G2, Math.PI / 2, 0, 0); B.box('castIron', 0.34, 0.2, 0.1, x + a, F + 0.32, z + s * 0.52); }
  B.box('timberDark', 3.3, 0.16, 1.4, x, F + 0.62, z); for (const s of [-1, 1]) { B.channel('darkSteel', [x - 1.65, F + 0.46, z + s * 0.5], [x + 1.65, F + 0.46, z + s * 0.5], 0.16, 0.08); B.box('castIron', 0.3, 0.09, 0.09, x + s * 1.8, F + 0.5, z); }
  plateRack(B, x, F + 0.7, z, 11);
}

/** A gate house's stonework and gear, standing off its walls. */
function gateHouse(B, r) {
  const q = r.rect, T = WALL_T, x0 = q.minX - T, x1 = q.maxX, z0 = q.minZ - T, z1 = q.maxZ + T, eave = F + r.top, win = r.window;
  // Dressed quoins, a plinth, a string course; the window's voussoirs and its sill's brackets.
  for (const [x, sx] of [[x0, -1]]) for (const [z, sz] of [[z0, -1], [z1, 1]]) for (let i = 0, y = F - 0.1; y < eave - 0.35; i++, y += 0.42) { const L = i % 2 ? 0.75 : 0.45; B.box('coping', L, 0.4, 0.14, x - sx * (L / 2 - 0.07), y + 0.2, z + sz * 0.05); B.box('coping', 0.14, 0.4, i % 2 ? 0.45 : 0.75, x + sx * 0.05, y + 0.2, z - sz * ((i % 2 ? 0.45 : 0.75) / 2 - 0.05)); }
  for (const [z, s] of [[z0, -1], [z1, 1]]) { B.span('coping', x0 - 0.1, x1, F - 0.12, F + 0.5, Math.min(z, z + s * 0.1), Math.max(z, z + s * 0.1)); B.span('coping', x0 - 0.08, x1, eave - 0.32, eave - 0.06, Math.min(z, z + s * 0.12), Math.max(z, z + s * 0.12)); }
  B.span('coping', x0 - 0.1, x0, F - 0.12, F + 0.5, z0, z1);
  const n = Math.round((win.x[1] - win.x[0]) / 0.42), W = (win.x[1] - win.x[0]) / n; for (let i = 0; i < n; i++) B.box('coping', W * 0.95, i === (n >> 1) ? 0.75 : 0.5, 0.12, win.x[0] + W * (i + 0.5), F + win.y[1] + (i === (n >> 1) ? 0.37 : 0.25), z1 + 0.05, 0, 0, -(i + 0.5 - n / 2) * 0.045);
  // Gutters and downpipes in copper.
  for (const [z, s] of [[z0, -1], [z1, 1]]) { B.rod('copperBox', [x0 - 0.3, eave - 0.0, z + s * 0.42], [x1 + 0.6, eave - 0.0, z + s * 0.42], 0.085, 10); B.pipe('copperBox', [[x0 + 0.35, eave, z + s * 0.42], [x0 + 0.35, eave - 0.5, z + s * 0.16], [x0 + 0.35, F - 0.2, z + s * 0.16]], 0.055, { bend: 1.2 }); B.box('copperBox', 0.24, 0.3, 0.2, x0 + 0.35, eave - 0.62, z + s * 0.17); }
  // THE SLUICE'S LIFTING GEAR on the lagoon side: two screws through a cast frame, the gate's head in its grooves, a gallery along it.
  const gx = x0 - 1.5, zc = (z0 + z1) / 2, wy = LAGOON.water;
  for (const s of [-1, 1]) { B.box('ashlar', 2.4, F + 0.9 - 3.5, 1.1, gx + 0.35, (F + 0.9 + 3.5) / 2, zc + s * 3.4); B.box('coping', 2.7, 0.22, 1.4, gx + 0.35, F + 1.0, zc + s * 3.4); B.box('castIron', 0.32, 2.5, 0.32, gx, F + 2.3, zc + s * 2.6); B.cyl('machined', 0.09, 0.09, 4.4, 16, gx, F + 1.6, zc + s * 1.5); B.turn('castIron', [[0.45, 0], [0.45, 0.2], [0.3, 0.3], [0.3, 0.6], [0.16, 0.68], [0.16, 1.7], [0.001, 1.75]], gx, F + 3.7, zc + s * 1.5, { seg: 22 }); }
  B.box('castIron', 0.5, 0.5, 6.0, gx, F + 3.5, zc); B.cyl('machined', 0.05, 0.05, 3.4, 12, gx, F + 4.0, zc, Math.PI / 2, 0, 0); B.box('enamelDark', 0.7, 0.7, 0.9, gx, F + 4.1, zc); B.ring('paintYellow', 0.55, 0.035, gx - 0.45, F + 4.1, zc, { axis: 'x', seg: 30 }); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; B.rod('paintYellow', [gx - 0.45, F + 4.1 + Math.sin(a) * 0.55, zc + Math.cos(a) * 0.55], [gx - 0.45, F + 4.1 - Math.sin(a) * 0.55, zc - Math.cos(a) * 0.55], 0.02, 6); } B.rod('machined', [gx - 0.5, F + 4.1, zc], [gx, F + 4.1, zc], 0.035);
  B.box('gateLeaf', 0.25, 3.6, 5.7, gx, wy + 0.6, zc); for (let i = 0; i < 4; i++) B.box('gateLeaf', 0.45, 0.16, 5.7, gx - 0.12, wy - 0.7 + i * 0.95, zc); B.span('tread', gx - 1.2, gx - 0.35, F + 0.98, F + 1.03, zc - 3.9, zc + 3.9); B.handrail([gx - 1.15, F + 1.03, zc - 3.9], [gx - 1.15, F + 1.03, zc + 3.9]);
}

export function buildRoad(w) {
  const g = new THREE.Group(); g.name = 'railway'; g.userData.noMerge = true;
  const B = bucketer(), z = 70.6;
  track(B, [[LINE, -78], [LINE, -40], [LINE, 0], [LINE, 40], [LINE, 61], [LINE + 0.7, 65], [LINE + 3.2, 68.6], [LINE + 7.2, z], [LINE + 14, z], [1.5, z]]);
  // The buffer stop: sleepers and bent rail.
  for (const s of [-G2, G2]) { B.beam('rusted', [2.6, F, z + s], [1.7, F + 1.0, z + s], 0.1, 0.12); B.beam('rusted', [1.6, F, z + s], [1.7, F + 1.05, z + s], 0.1, 0.12); } B.box('timberDark', 0.3, 0.34, 1.7, 1.55, F + 0.84, z);
  engine(B, -4.0, z); wagon(B, -8.6, z); wagon(B, -12.6, z);
  for (const x of [-6.6, -10.6]) B.rod('castIron', [x - 0.2, F + 0.52, z], [x + 0.2, F + 0.52, z], 0.03, 6);
  for (const r of ROOMS.slice(0, 2)) gateHouse(B, r);
  flush(w.ctx, B.buckets, g, 'railway', { cell: 60 });
  const cols = [{ minX: -14.5, maxX: 2.8, minZ: z - 0.95, maxZ: z + 0.95 }];
  cols.push(...standPieces(w, g, [['bellows:drum', -0.2, F, 63.0, 0.2], ['bellows:drum', 0.5, F, 63.2, 1.0], ['bellows:crate', -17.8, F, 62.9, 0.1], ['bellows:crate', -16.4, F, 62.9, -0.06], ['bellows:crate', -17.2, F + 0.464, 62.95, 0.15], ['bellows:cart', -14.4, F, 63.2, 0.5], ['bellows:bottle', -10.2, F, 62.7, 0], ['bellows:bottle', -9.8, F, 62.7, 0.8]], { name: 'yard-things', phys: 'ground' }));
  void WALL;
  g.userData.colliders = cols;
  return g;
}
