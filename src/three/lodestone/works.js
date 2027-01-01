/**
 * lodestone/works.js — The ironworks on the tableland: what is seen over the canyon's rims, and what crosses it.
 *
 *   the railway     an ore line on steel, x = 8, from the headframe's bin over run 3 and run 1 to the mill's tip; a locomotive and its wagons work it
 *   the headframe   four laced legs and two rakers, two sheaves turning, its ropes over run 1 to the winding house, whose drum turns with them
 *   the mill        four sheds down the slope, crushers at the top, a gallery up its face, stacks, cyclones, two thickeners with their rakes going round
 *   the ropeway     a bicable line from the hollow's south rim to the pothole's west one, over the spawn and four canyon runs, its buckets always coming
 *
 * All of it stands eight metres and more from an edge or on piers sunk through what the edge has lost, and nothing hangs under 2.4 m over the walk.
 */

import * as THREE from 'three';
import { structure, moving, lerp3, PI } from './build.js';

/** Rail level's foot, and the line it runs on. */
const RAIL = { x: 8, y: 10.7, z0: 25.5, z1: 98 };
/** The headframe's shaft and its sheaves; the winding house's drum. */
const HEAD = { x: 23, z: 54.5, top: 25.5 }, SHEAVE = { r: 1.55, y: 27.3, z: 56.05 }, DRUM = { r: 1.5, y: 7.3, z: 95.5 };

/* ----------------------------------------------------------------- the railway */

function railway(F, foot) {
  const { x, y, z0, z1 } = RAIL;
  F.track([x, y, z0], [x, y, z1], { gauge: 0.9, step: 0.62 });
  // Over run 1: a through truss, the train between its sides. Over run 3: a deck truss under the rails.
  { const a = 60.6, b = 87.4, n = 8, h = 3.5; for (const s of [-1, 1]) F.truss('bridge', [x + s * 1.75, y - 0.45, a], [x + s * 1.75, y - 0.45, b], h, n, { chord: 0.34, web: 0.2, ends: false }); for (let i = 0; i <= n; i++) { const z = a + (b - a) * i / n; F.iBeam('bridge', [x - 1.75, y - 0.42, z], [x + 1.75, y - 0.42, z], 0.42, 0.2); if (i && i < n) { F.iBeam('bridge', [x - 1.75, y - 0.45 + h, z], [x + 1.75, y - 0.45 + h, z], 0.22, 0.16); for (const s of [-1, 1]) F.angle('bridge', [x + s * 1.75, y - 1.2 + h, z], [x + s * 0.95, y - 0.55 + h, z], 0.08); } if (i < n) { const q = z + (b - a) / n; if (i && i < n - 1) { F.angle('bridge', [x - 1.75, y - 0.4 + h, z], [x + 1.75, y - 0.4 + h, q], 0.09); F.angle('bridge', [x + 1.75, y - 0.4 + h, z], [x - 1.75, y - 0.4 + h, q], 0.09); } F.angle('bridge', [x - 1.75, y - 0.62, z], [x + 1.75, y - 0.62, q], 0.09); F.angle('bridge', [x + 1.75, y - 0.62, z], [x - 1.75, y - 0.62, q], 0.09); } } for (const s of [-1, 1]) F.iBeam('bridge', [x + s * 0.45, y - 0.12, a], [x + s * 0.45, y - 0.12, b], 0.3, 0.16); F.at(x + 1.28, 0, 0, 0, () => F.grating('steel', [0, y + 0.1, a], [0, y + 0.1, b], 0.62)); for (const z of [a, b]) for (const s of [-1, 1]) F.box('castIron', 0.6, 0.18, 0.6, x + s * 1.75, y - 0.72, z); }
  { const a = 26.6, b = 53.4, n = 9, h = 2.5; for (const s of [-1, 1]) F.truss('bridge', [x + s * 0.95, y - 0.3 - h, a], [x + s * 0.95, y - 0.3 - h, b], h, n, { chord: 0.3, web: 0.17, cross: true }); for (let i = 0; i <= n; i++) { const z = a + (b - a) * i / n; F.angle('bridge', [x - 0.95, y - 0.3 - h, z], [x + 0.95, y - 0.35, z], 0.09); F.angle('bridge', [x + 0.95, y - 0.3 - h, z], [x - 0.95, y - 0.35, z], 0.09); if (i < n) { const q = z + (b - a) / n; F.angle('bridge', [x - 0.95, y - 0.3 - h, z], [x + 0.95, y - 0.3 - h, q], 0.09); } F.iBeam('bridge', [x - 0.95, y - 0.3 - h, z], [x + 0.95, y - 0.3 - h, z], 0.2, 0.14); F.beam('darkSteel', [x + 0.9, y - 0.18, z], [x + 2.0, y + 0.02, z], 0.08, 0.1); } F.walkway([x + 1.65, y + 0.1, a], [x + 1.65, y + 0.1, b], 0.7, { rails: 'l' }); }
  // Plate girders on bents between, and the stone piers at the canyon's edges.
  const pier = (z, top, w = 4.4) => { const g = Math.min(foot(x - 2, z), foot(x + 2, z)); let q = g - 5; while (q < top - 0.4) { const t = Math.min(0.62, top - 0.35 - q); if (t < 0.05) break; const k = 1 + (top - q) * 0.03; for (let i = 0; i < 4; i++) F.sunk('chunk', 'granite', w * k / 4 - 0.02, t - 0.015, 1.6 * k, x - w * k / 2 + (i + 0.5) * w * k / 4 + ((q / 0.62 | 0) % 2 ? 0.12 : -0.12), q + t / 2, z, 0, { cell: 0.5, chip: 0.05, round: 0.08, wear: 0.02 }); q += t; } F.foot('concrete', w + 0.5, 0.35, 2.0, x, top - 0.175, z); };
  pier(60.2, y - 0.8); pier(87.8, y - 0.8); pier(53.8, y - 2.95, 3.0); pier(26.2, y - 2.95, 3.0);
  const deck = (a, b) => { for (const s of [-1, 1]) F.iBeam('bridge', [x + s * 0.5, y - 0.33, a], [x + s * 0.5, y - 0.33, b], 0.62, 0.24); for (let z = a + 0.8; z < b; z += 1.7) F.angle('bridge', [x - 0.5, y - 0.4, z], [x + 0.5, y - 0.4, z], 0.1); }; deck(53.6, 60.6); deck(87.4, z1); for (const z of [57.1, 92.6, 97.4]) F.bent('bridge', x, z, y - 0.62, 1.5, foot);
  // The end of the line: a block of old sleepers against a bank.
  { const g = foot(x, 24); F.foot('concrete', 3.4, y - g + 3, 2.6, x, (y + g - 3) / 2 - 0.02, 25.0); for (let i = 0; i < 4; i++) F.box('timberDark', 1.9, 0.24, 0.26, x, y + 0.3 + i * 0.25, 25.75); for (const s of [-1, 1]) F.beam('girder', [x + s * 0.6, y + 0.05, 24.1], [x + s * 0.6, y + 1.2, 25.55], 0.16, 0.16); }
}
/** The train: a small electric locomotive and six ore wagons, out from the bin to the mill's tip and back, standing a while at each end. */
function train(ctx) {
  const n = 6, step = 2.9, len = 4.0 + n * step, lo = RAIL.z0 + 1.2, hi = RAIL.z1 - 0.6 - len, run = hi - lo, v = 1.7, stand = 16, leg = run / v + stand;
  const g = moving(ctx, 'ore-train', (F, group) => {
    const wheels = (z, r = 0.24) => { F.tube('darkSteel', [-0.52, 0.2 + r, z], [0.52, 0.2 + r, z], 0.04, 8); for (const s of [-1, 1]) F.turned(s * 0.45, 0.2 + r, z, 0, 0, PI / 2, () => { F.cyl('castIron', r, r, 0.07, 18, 0, 0, 0); F.cyl('castIron', r + 0.035, r + 0.035, 0.018, 18, 0, s * 0.04, 0); }); };
    // The locomotive: a steeple cab between two bonnets.
    for (const z of [0.9, 1.9, 2.9]) wheels(z, 0.28); for (const s of [-1, 1]) { F.box('darkSteel', 0.09, 0.34, 3.5, s * 0.62, 0.56, 1.9); for (const z of [0.9, 1.9, 2.9]) F.box('castIron', 0.12, 0.26, 0.3, s * 0.68, 0.5, z); } F.box('darkSteel', 1.5, 0.1, 3.7, 0, 0.78, 1.9); for (const z of [0.05, 3.75]) { F.box('paintRed', 1.5, 0.34, 0.09, 0, 0.62, z); F.cyl('castIron', 0.13, 0.13, 0.12, 12, 0, 0.62, z + (z > 1 ? 0.1 : -0.1), PI / 2); }
    for (const z of [0.72, 3.08]) { F.box('truck', 1.1, 0.72, 1.16, 0, 1.19, z); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) F.box('caseDark', 0.02, 0.44, 0.09, s * 0.56, 1.2, z - 0.36 + i * 0.145, 0, 0, 0, 0); F.cyl('brass', 0.11, 0.11, 0.09, 14, 0, 1.38, z + (z > 1 ? 0.62 : -0.62), PI / 2); }
    F.box('truck', 1.26, 0.86, 1.2, 0, 1.26, 1.9); for (const s of [-1, 1]) for (const z of [1.33, 2.47]) F.box('truck', 0.08, 0.7, 0.08, s * 0.59, 2.03, z); F.box('truck', 1.4, 0.07, 1.5, 0, 2.42, 1.9); F.box('pane', 1.1, 0.56, 0.02, 0, 2.03, 1.34); F.box('pane', 1.1, 0.56, 0.02, 0, 2.03, 2.46);
    for (let i = 0; i < n; i++) F.at(0, 0, 4.0 + (i + 0.5) * step, 0, () => {
      for (const z of [-0.75, 0.75]) wheels(z); F.box('darkSteel', 1.2, 0.14, 2.5, 0, 0.72, 0); for (const s of [-1, 1]) { F.box('castIron', 0.1, 0.22, 0.26, s * 0.6, 0.46, -0.75); F.box('castIron', 0.1, 0.22, 0.26, s * 0.6, 0.46, 0.75); F.cyl('castIron', 0.1, 0.1, 0.2, 10, 0, 0.64, s * 1.34, PI / 2); }
      const P = [[-0.5, 0.8], [0.5, 0.8], [0.92, 1.35], [0.92, 1.95], [-0.92, 1.95], [-0.92, 1.35]]; for (const s of [-1, 1]) F.prism('rusted', P, 0.03, q => q.translate(0, 0, s * 1.2 - 0.015));
      for (const s of [-1, 1]) { F.box('rusted', 0.03, 0.62, 2.4, s * 0.92, 1.65, 0, 0, 0, 0, 0); F.beam('rusted', [s * 0.5, 0.8, 0], [s * 0.92, 1.35, 0], 0.03, 2.4); F.box('rusted', 0.07, 0.07, 2.5, s * 0.94, 1.96, 0); for (const z of [-0.8, 0, 0.8]) F.box('rusted', 0.06, 0.62, 0.07, s * 0.96, 1.64, z); } F.box('rusted', 1.84, 0.07, 0.06, 0, 1.96, 1.22); F.box('rusted', 1.84, 0.07, 0.06, 0, 1.96, -1.22); F.box('ore', 1.8, 0.1, 2.34, 0, 1.78, 0, 0, 0, 0, 0); F.heap('ore', 0.95, 1.2, 0.42, 0, 1.8, 0, { rings: 6, seg: 16 });
    });
  }, { move: (o, t) => { const c = t % (leg * 2), f = c < leg, q = Math.min(1, Math.max(0, ((f ? c : c - leg) - stand / 2) * v / run)), e = q * q * (3 - 2 * q); o.position.z = lo + (f ? e : 1 - e) * run; } });
  g.position.set(RAIL.x, RAIL.y, lo); return g;
}

/* ----------------------------------------------------------------- the headframe */

function headframe(F, g, foot) {
  const { x, z, top } = HEAD, y0 = foot(x, z), leg = (sx, sz, t) => [x + sx * (3.0 - t * 1.1), y0 + 0.3 + (top - y0 - 0.3) * t, z + sz * (2.6 - t * 0.7)], bays = 6, K = 'frame';
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { F.iBeam(K, leg(sx, sz, 0), leg(sx, sz, 1), 0.42, 0.36); const p = leg(sx, sz, 0); F.foot('concrete', 1.5, 4.4, 1.5, p[0], p[1] - 2.2, p[2]); }
  for (let i = 0; i < bays; i++) { const a = i / bays, b = (i + 1) / bays; for (const [p, q] of [[[-1, -1], [1, -1]], [[-1, 1], [1, 1]], [[-1, -1], [-1, 1]], [[1, -1], [1, 1]]]) { F.angle(K, leg(...p, a), leg(...q, b), 0.14); F.angle(K, leg(...q, a), leg(...p, b), 0.14); F.iBeam(K, leg(...p, b), leg(...q, b), 0.24, 0.18); for (const e of [p, q]) { const c = leg(...e, b); F.box(K, 0.5, 0.5, 0.03, c[0], c[1], c[2] + e[1] * 0.2, 0, 0, 0, 0); F.box(K, 0.03, 0.5, 0.5, c[0] + e[0] * 0.2, c[1], c[2], 0, 0, 0, 0); } } }
  // The rakers, down toward the winding house, tied to the tower.
  for (const s of [-1, 1]) { const a = [x + s * 3.6, foot(x, 64) + 0.2, 64.2], b = [x + s * 1.9, top - 0.4, z + 1.9]; F.iBeam(K, a, b, 0.5, 0.4); F.foot('concrete', 1.8, 5, 1.8, a[0], a[1] - 2.3, a[2]); for (const t of [0.3, 0.55, 0.78]) { const p = lerp3(a, b, t); F.iBeam(K, p, [x + s * (3.0 - (p[1] - y0) / (top - y0) * 1.1), p[1], z + 2.6 - (p[1] - y0) / (top - y0) * 0.7], 0.2, 0.16); } } for (const t of [0.12, 0.42, 0.7]) { const q = s => lerp3([x + s * 3.6, foot(x, 64) + 0.2, 64.2], [x + s * 1.9, top - 0.4, z + 1.9], t), r = s => lerp3([x + s * 3.6, foot(x, 64) + 0.2, 64.2], [x + s * 1.9, top - 0.4, z + 1.9], t + 0.26); F.iBeam(K, q(-1), q(1), 0.24, 0.18); F.angle(K, q(-1), r(1), 0.14); F.angle(K, q(1), r(-1), 0.14); }
  // The sheave deck: a landing round it, bearings, a hood of sheet over the wheels, a jib to lift them by.
  for (const s of [-1, 1]) F.iBeam(K, [x + s * 2.0, top, z - 2.4], [x + s * 2.0, top, z + 4.2], 0.4, 0.26); for (const q of [z - 2.2, SHEAVE.z, z + 4.0]) F.iBeam(K, [x - 2.6, top + 0.02, q], [x + 2.6, top + 0.02, q], 0.36, 0.24); for (const s of [-1, 1]) F.walkway([x + s * 2.55, top + 0.32, z - 2.4], [x + s * 2.55, top + 0.32, z + 4.3], 1.0, { rails: s > 0 ? 'l' : 'r' }); F.walkway([x - 2.9, top + 0.33, z + 4.4], [x + 2.9, top + 0.33, z + 4.4], 0.9, { rails: 'l' });
  for (const s of [-1, 0, 1]) { F.box('castIron', 0.34, SHEAVE.y - top - 0.1, 0.8, x + s * 1.45, (SHEAVE.y + top + 0.1) / 2, SHEAVE.z); F.cyl('castIron', 0.24, 0.24, 0.42, 14, x + s * 1.45, SHEAVE.y, SHEAVE.z, 0, 0, PI / 2); } F.tube('bright', [x - 1.6, SHEAVE.y, SHEAVE.z], [x + 1.6, SHEAVE.y, SHEAVE.z], 0.11, 12);
  for (const s of [-1, 1]) for (const q of [z - 1.6, z + 3.8]) F.iBeam(K, [x + s * 1.95, top + 0.2, q], [x + s * 1.95, top + 4.4, q], 0.18, 0.16); F.at(x, 0, z + 1.1, PI / 2, () => F.roof('sheetRust', 6.0, 4.4, top + 4.4, 1.0, { over: 0.3, thick: 0.06 })); F.iBeam(K, [x, top + 5.15, z - 3.4], [x, top + 5.15, z + 5.2], 0.24, 0.16); F.hook(x, top + 5.0, z - 3.0, 0.6);
  // The shaft: its collar shed clad in sheet, the guides, the skip's bin and the chute to the gallery.
  F.at(x, y0, z, 0, () => { for (const s of [-1, 1]) { F.sheeting('sheet', [-3.3, 0.1, s * 3.0], [3.3, 0.1, s * 3.0], 5.0); F.sheeting('sheet', [s * 3.3, 0.1, -3.0], [s * 3.3, 0.1, 3.0], 5.0); } F.box('sheetRust', 7.0, 0.07, 6.4, 0, 5.2, 0, 0, 0, 0.05, 0); F.foot('concrete', 7.0, 3.4, 6.4, 0, -1.5, 0); F.at(3.36, 0, 0, PI / 2, () => F.bigDoor(0, 0.2, 2.6, 3.2)); F.at(0, 0, 3.05, 0, () => { F.window(-1.8, 3.2, 1.5, 1.2, { bars: [3, 2], sill: null }); F.window(1.8, 3.2, 1.5, 1.2, { bars: [3, 2], sill: null }); }); }); for (const s of [-1, 1]) for (const q of [-0.8, 0.8]) F.box('timberDark', 0.16, top - y0 - 5, 0.2, x + s * 0.75 + q * 0.6, (top + y0 + 5) / 2, z + 0.02);
  F.box('rusted', 1.2, 2.2, 1.1, x + 0.75, 19.5, z + 0.2); F.box('darkSteel', 1.3, 0.1, 1.2, x + 0.75, 20.6, z + 0.2);
  // The bin on the tower's west side, its gate, and the gallery that carries ore across to the bin over the line.
  F.hopper('plant', x - 5.6, z, 14.4, 19.0, 4.4, 4.0, 1.0, 1.0); F.box('plant', 4.5, 1.4, 4.1, x - 5.6, 19.7, z); for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.iBeam(K, [x - 5.6 + sx * 2.3, foot(x - 6, z) - 0.4, z + sz * 2.1], [x - 5.6 + sx * 2.3, 20.4, z + sz * 2.1], 0.28, 0.22); for (const y of [7.5, 11, 14.3]) for (const s of [-1, 1]) { F.iBeam(K, [x - 7.9, y, z + s * 2.1], [x - 3.3, y, z + s * 2.1], 0.2, 0.16); F.iBeam(K, [x - 5.6 + s * 2.3, y, z - 2.1], [x - 5.6 + s * 2.3, y, z + 2.1], 0.2, 0.16); F.angle(K, [x - 7.9, y - 3.2, z + s * 2.1], [x - 3.3, y, z + s * 2.1], 0.1); } F.at(x - 5.6, 0, z, 0, () => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.foot('concrete', 0.9, 3, 0.9, sx * 2.3, foot(x - 6, z) - 1.4, sz * 2.1); }); F.box('sheetRust', 5.2, 0.07, 4.9, x - 5.6, 21.9, z, 0, 0, 0.06, 0); F.loft('rusted', [[[x - 1.9, 21.2, z - 0.7], [x - 1.9, 21.2, z + 0.7]], [[x - 4.6, 20.3, z - 0.7], [x - 4.6, 20.3, z + 0.7]]], { toward: [0, 1, 0] }); F.loft('rusted', [[[x - 1.9, 21.14, z - 0.7], [x - 1.9, 21.14, z + 0.7]], [[x - 4.6, 20.24, z - 0.7], [x - 4.6, 20.24, z + 0.7]]], { toward: [0, -1, 0] });
  gallery(F, [x - 5.6, 13.6, z], [RAIL.x + 0.4, 17.5, 57.1], { bents: [0.42], foot, w: 2.1 });
  { const X = RAIL.x, Z = 57.1; F.hopper('plant', X, Z, 13.5, 16.3, 3.4, 3.0, 0.8, 0.8); F.box('plant', 3.5, 1.6, 3.1, X, 17.1, Z); F.box('sheetRust', 4.2, 0.07, 3.8, X, 19.5, Z, 0, 0, 0.05, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) { F.iBeam(K, [X + sx * 2.3, foot(X, Z) - 0.3, Z + sz * 1.7], [X + sx * 1.8, 19.4, Z + sz * 1.6], 0.24, 0.2); F.foot('concrete', 0.9, 3, 0.9, X + sx * 2.3, foot(X, Z) - 1.3, Z + sz * 1.7); } for (const s of [-1, 1]) { F.iBeam(K, [X - 2.0, 13.3, Z + s * 1.6], [X + 2.0, 13.3, Z + s * 1.6], 0.24, 0.18); F.angle(K, [X + s * 2.1, 9.0, Z - 1.6], [X + s * 2.0, 13.2, Z + 1.6], 0.1); F.angle(K, [X + s * 2.1, 9.0, Z + 1.6], [X + s * 2.0, 13.2, Z - 1.6], 0.1); } F.box('darkSteel', 1.0, 0.12, 1.0, X, 13.45, Z); }
  // Up the tower: flights zig-zag inside its north face.
  { let y = y0 + 5.4, s = 1; while (y < top - 2.6) { const h = 2.9; F.stair([x + s * 1.5, y, z - 3.2], [x - s * 1.5, y + h, z - 3.2], 0.7, { rails: 'lr' }); F.box('steel', 1.1, 0.05, 1.0, x - s * 2.0, y + h - 0.02, z - 3.2); y += h; s = -s; } }
  // The ropes: down the shaft, and over the canyon to the drum.
  for (const s of [-1, 1]) { F.tube('darkSteel', [x + s * 0.75, SHEAVE.y, z - 0.02], [x + s * 0.75, y0 + 5, z - 0.02], 0.022, 5); const a = Math.atan2(DRUM.z - SHEAVE.z, SHEAVE.y - DRUM.y); F.rope('darkSteel', [x + s * 0.75, SHEAVE.y + Math.sin(a) * SHEAVE.r, SHEAVE.z + Math.cos(a) * SHEAVE.r], [x + s * 0.75, DRUM.y + Math.sin(a) * DRUM.r, DRUM.z + Math.cos(a) * DRUM.r], 0.7, 0.022, 5, 10); }
  // The winding house: brick to the sill and sheet over it, its rope slot, the drum's bed seen through its open end.
  { const X = x, Z = 98.6, y1 = foot(X, Z), D = 9; F.shed(X, y1, Z, PI / 2, 11, D, 6.4, 2.4, { wall: 'sheetGreen', roof: 'sheetRust', open: { 1: 5.2 }, win: 2.8, monitor: 0.5 }); for (const s of [-1, 1]) F.foot('concrete', 0.34, 1.5, 11, X + s * (D / 2 + 0.05), y1 + 1.05, Z); for (const s of [-1, 1]) F.foot('concrete', 0.9, DRUM.y - y1 - 0.2, 2.6, X + s * 2.5, (DRUM.y + y1) / 2 - 0.05, DRUM.z + 0.1); F.cyl('castIron', 0.3, 0.3, 0.6, 16, X - 2.5, DRUM.y, DRUM.z, 0, 0, PI / 2); F.cyl('castIron', 0.3, 0.3, 0.6, 16, X + 2.5, DRUM.y, DRUM.z, 0, 0, PI / 2); F.tube('bright', [X - 2.6, DRUM.y, DRUM.z], [X + 2.6, DRUM.y, DRUM.z], 0.13, 12); F.box('caseDark', D - 0.3, 5, 0.1, X, y1 + 2.9, Z + 1.8); F.motor('castIron', X + 3.3, DRUM.y - 0.5, DRUM.z + 0.1, 0.9, 0.4); for (const s of [-1, 1]) F.iBeam('frame', [X + s * 2.9, y1 + 5.2, Z - 5.5], [X + s * 2.9, y1 + 0.2, Z - 5.5], 0.2, 0.16); F.railing('paintYellow', [[X - 4.3, y1 + 0.35, Z - 5.6], [X + 4.3, y1 + 0.35, Z - 5.6]], { h: 1.05 }); F.lamp(g, X, y1 + 5.0, Z - 4.6, { intensity: 9, distance: 12 }); F.drum('drumRed', X - 5.4, y1 + 0.05, Z - 1.4); F.drum('drumBlue', X - 5.5, y1 + 0.05, Z - 0.75); F.chimney(X + 1.8, y1 + 7.2, Z + 3.6, 0.22, 4.6, { guys: 0 }); }
}
/** An enclosed conveyor gallery from a to b: trussed sides, sheet over them, windows, on bents at the fractions given. */
function gallery(F, a, b, { bents = [], foot, w = 2.2, h = 2.3, key = 'frame', skin = 'sheet', roof = 'sheetRust' } = {}) {
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2.6));
  F.along(a, b, L => {
    const p = L / n; for (const s of [-1, 1]) { for (const y of [0, h]) F.box(key, 0.14, 0.18, L, s * w / 2, y, L / 2, 0, 0, 0, 0); for (let i = 0; i < n; i++) { F.box(key, 0.1, h, 0.12, s * w / 2, h / 2, i * p + 0.06, 0, 0, 0, 0); F.beam(key, [s * (w / 2 + 0.05), i % 2 ? h : 0, i * p], [s * (w / 2 + 0.05), i % 2 ? 0 : h, (i + 1) * p], 0.07, 0.09); const gone = F.r() < 0.08; if (!gone) F.box(skin, 0.03, h * 0.98, p - 0.05, s * (w / 2 - 0.05), h * 0.5, (i + 0.5) * p, 0, 0, 0, 0); if (i % 2) F.at(s * (w / 2 - 0.02), 0, (i + 0.5) * p, s * PI / 2, () => F.window(0, h * 0.62, 1.1, 0.7, { bars: [3, 2], sill: null })); } F.beam(roof, [s * (w / 2 + 0.14), h + 0.12, L / 2], [0, h + 0.62, L / 2], 0.05, 0.05); }
    for (const s of [-1, 1]) F.turned(0, h + 0.6, L / 2, 0, 0, s > 0 ? -0.42 : 0.42, () => F.box(roof, w / 2 + 0.32, 0.04, L + 0.3, s * (w / 4 + 0.14), 0, 0, 0, 0, 0, 0)); F.box(skin, w - 0.05, 0.05, L, 0, 0.02, L / 2, 0, 0, 0, 0); for (let i = 0; i <= n; i++) F.box(key, w, 0.14, 0.1, 0, -0.06, i * p, 0, 0, 0, 0);
    F.tube('plant', [w / 2 + 0.24, 0.35, 0], [w / 2 + 0.24, 0.35, L], 0.07, 8); F.tube('rubber', [w / 2 + 0.2, 0.6, 0], [w / 2 + 0.2, 0.6, L], 0.03, 6);
  });
  const turn = Math.atan2(b[0] - a[0], b[2] - a[2]); for (const t of bents) { const p = lerp3(a, b, t); F.bent(key, p[0], p[2], p[1] - 0.1, w, foot, { turn, splay: 0.09 }); }
}

/* ----------------------------------------------------------------- the mill */

const RAKES = [[27.5, 112, 5.6], [27.5, 125, 5.6]];
function mill(F, g, foot) {
  // Four sheds down the slope, the ridge of each across it but the last's.
  F.shed(-29.5, 12.4, 109, 0, 10, 13, 15.5, 3.0, { wall: 'sheet', roof: 'sheetRust', rows: 3, win: 3.2, monitor: 0.7 });
  F.shed(-18.2, 10.6, 108.5, PI / 2, 15, 12.2, 11.0, 3.4, { wall: 'sheetRust', roof: 'sheet', rows: 2, win: 3.4, monitor: 0.7 });
  F.shed(-5.2, 8.6, 108.5, PI / 2, 17, 13.4, 8.2, 3.4, { wall: 'sheet', roof: 'sheetRust', rows: 1, win: 3.6, winH: 2.2, monitor: 0.75 });
  F.shed(7.6, 7.0, 110, 0, 12, 15, 6.2, 2.8, { wall: 'sheetGreen', roof: 'sheetRust', win: 3.0, monitor: 0.6 });
  // Doors, stairs up between the floors, canopies, down the side that faces the canyon.
  F.at(-5.2, 8.95, 99.94, PI, () => { F.bigDoor(0, 0, 3.6, 3.8); F.box('sheetRust', 5.0, 0.05, 1.7, 0, 4.5, 0.8, 0.16, 0, 0, 0); for (const s of [-1, 1]) F.beam('darkSteel', [s * 2.2, 3.5, 0.05], [s * 2.2, 4.35, 1.5], 0.06, 0.06); }); F.at(7.6, 7.35, 102.45, PI, () => F.bigDoor(-3, 0, 3.0, 3.2));
  F.stair([-11.6, 8.8, 99.3], [-17.2, 13.6, 99.3], 1.0); F.walkway([-17.2, 13.6, 99.3], [-23.5, 13.6, 99.3], 1.1, { rails: 'lr' }); F.stair([-23.5, 13.6, 100.6], [-28.6, 18.4, 100.6], 1.0); F.walkway([-28.6, 18.4, 101.2], [-34.4, 18.4, 101.2], 1.2, { rails: 'lr' }); for (const [x, y, z] of [[-17.4, 13.5, 99.3], [-20.4, 13.5, 99.3], [-23.4, 13.5, 99.3], [-28.7, 18.3, 100.8], [-34.0, 18.3, 100.8]]) F.bent('frame', x, z, y - 0.1, 0.9, foot, { turn: PI / 2, splay: 0.03, s: 0.16 });
  // The gallery up its face, from the tip beside the line's end to the crusher house.
  { F.hopper('plant', 4.6, 95.6, 7.0, 10.0, 4.2, 3.4, 1.0, 1.0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) F.iBeam('frame', [4.6 + sx * 2.2, foot(4.6, 95.6) - 0.5, 95.6 + sz * 1.8], [4.6 + sx * 2.2, 10.2, 95.6 + sz * 1.8], 0.24, 0.2); F.foot('concrete', 5.4, 2.6, 4.6, 4.6, foot(4.6, 95.6) - 1.1, 95.6); F.loft('rusted', [[[7.1, 10.8, 94.4], [7.1, 10.8, 96.8]], [[5.6, 9.9, 94.4], [5.6, 9.9, 96.8]]], { toward: [0, 1, 0] }); gallery(F, [3.2, 7.0, 95.6], [-29.6, 25.4, 98.6], { bents: [0.16, 0.38, 0.6, 0.82], foot, w: 2.4, h: 2.4 }); F.shed(-30.6, 24.6, 100.4, PI / 2, 5.4, 4.6, 4.2, 1.2, { down: 0.3, win: 2.4, monitor: 0, wall: 'sheetRust' }); for (const s of [-1, 1]) F.bent('frame', -30.6 + s * 1.9, 98.3, 24.4, 1.4, foot, { turn: PI / 2, splay: 0.04 }); }
  // Two stacks, the dust plant's cyclones and their ducts, tanks.
  F.chimney(-15.5, foot(-15.5, 119), 119, 0.85, 27, { foot, key: 'girder' }); F.chimney(-9.2, foot(-9.2, 120), 120, 0.65, 22, { foot, key: 'rusted' }); F.pipe('girder', [[-15.5, 14, 119], [-15.5, 14, 116.4], [-17, 14, 114]], 0.45, { every: 2 }); F.pipe('rusted', [[-9.2, 13, 120], [-6, 13, 117.2], [-5.4, 12, 115]], 0.35, { every: 2 });
  for (let i = 0; i < 4; i++) { const x = -0.2 + (i % 2) * 2.2, z = 96.6 - Math.floor(i / 2) * 2.2 + 1.2, X = -9.5 + x, y = 13.2; void z; F.at(X, y, 97.4 + (i > 1 ? -2.1 : 0), 0, () => { F.cyl('tank', 0.85, 0.85, 1.9, 20, 0, 3.0, 0); F.cyl('tank', 0.85, 0.18, 2.4, 20, 0, 0.85, 0); F.cyl('tank', 0.3, 0.3, 1.0, 14, 0, 4.3, 0); F.ring('darkSteel', 0.88, 0.04, 0, 2.1, 0, PI / 2, 0, 20, 5); }); }
  F.pipe('tank', [[-9.7, 18, 97.4], [-9.7, 18.6, 97.4], [-7.5, 18.6, 97.4], [-7.5, 18.6, 100.5], [-7.5, 17.2, 101.5]], 0.32, { every: 1.6 }); for (const x of [-10.7, -6.5]) for (const z of [94.3, 98.4]) { F.iBeam('frame', [x, foot(x, z) - 0.2, z], [x, 16.4, z], 0.22, 0.18); F.foot('concrete', 0.8, 2.6, 0.8, x, foot(x, z) - 1.1, z); } for (const y of [12, 15.6]) { for (const z of [94.3, 98.4]) F.iBeam('frame', [-10.7, y, z], [-6.5, y, z], 0.2, 0.16); for (const x of [-10.7, -6.5]) F.iBeam('frame', [x, y, 94.3], [x, y, 98.4], 0.2, 0.16); } for (const x of [-10.7, -6.5]) { F.angle('frame', [x, 8.6, 94.3], [x, 12, 98.4], 0.1); F.angle('frame', [x, 8.6, 98.4], [x, 12, 94.3], 0.1); }
  F.drumTank('tank', 2.6, 5.4, 18.4, foot(18.4, 109), 109, { rail: true, ladder: 3.6 }); F.drumTank('tank', 1.9, 4.2, 18.6, foot(18.6, 115.5), 115.5, { rail: true, ladder: 3.3 }); F.pipe('plant', [[13.7, 9.2, 108], [15.9, 9.2, 108]], 0.14); F.pipe('plant', [[18.4, 10, 111.6], [18.4, 10, 113.6]], 0.12);
  // The thickeners: round tanks, each with its launder, a bridge out to the middle, the water in them.
  for (const [x, z, r] of RAKES) { const y = foot(x, z); F.sunk('cyl', 'concrete', r, r, 3.6, 40, x, y - 0.2, z); F.lathe('concrete', [[r - 0.3, 1.4], [r - 0.3, 2.1], [r, 2.1], [r, 1.4]], x, y, z, 40); F.cyl('water', r - 0.3, r - 0.3, 0.05, 40, x, y + 1.85, z, 0, 0, 0, 0); F.walkway([x + r + 0.8, y + 2.9, z], [x - 0.8, y + 2.9, z], 1.2); for (const s of [-1, 1]) F.iBeam('frame', [x + r + 0.8, y + 2.6, z + s * 0.55], [x - 0.9, y + 2.6, z + s * 0.55], 0.4, 0.18); F.iBeam('frame', [x + r + 0.5, y, z], [x + r + 0.5, y + 2.5, z], 0.26, 0.2); F.cyl('castIron', 0.45, 0.6, 2.8, 16, x, y + 1.3, z); F.motor('plant', x, y + 3.0, z, 0.9, 0.26); F.stair([x + r + 4.2, y + 0.1, z], [x + r + 0.8, y + 2.95, z], 0.9); }
  F.pipe('plant', [[13.7, 7.6, 114], [18.4, 7.6, 119], [21.8, 6.4, 119]], 0.16, { every: 2.4 });
  for (const [x, y, z, t] of [[-12, 9.0, 98.0, 0.4], [-2, 8.4, 99.2, -0.3]]) { F.at(x, y, z, t, () => { F.box('timberDark', 1.2, 0.12, 1.2, 0, 0.06, 0); F.put('crateb', 0, 0.12, 0, 0.3); }); }
}
/** The rake arms that sweep a thickener's floor, seen where they come up through the water. */
const rake = (ctx, r) => moving(ctx, 'rake', F => { for (const a of [0, PI]) F.turned(0, 0, 0, 0, a, 0, () => { F.box('rusted', 0.12, 0.16, r - 0.8, 0, 0.2, r / 2, 0, 0, 0, 0); for (let i = 1; i < 6; i++) { F.box('rusted', 0.05, 0.7, 0.05, 0, -0.1, i * r / 6.4, 0, 0, 0, 0); F.beam('rusted', [0, 1.0, 0.3], [0, 0.26, i * r / 6.4], 0.03, 0.03); } }); }, { move: (o, t) => { o.rotation.y = t * 0.07; } });

/* ----------------------------------------------------------------- the ropeway */

const LINE = { a: [50, 105], b: [-16, -60] };
const on = z => LINE.a[0] + (LINE.b[0] - LINE.a[0]) * (LINE.a[1] - z) / (LINE.a[1] - LINE.b[1]);
const along2 = Math.atan2(LINE.b[0] - LINE.a[0], LINE.b[1] - LINE.a[1]);
/** The points the ropes pass over: both ends, and the towers between. [z, height over the ground, bays]. */
export const TOWERS = [[105, 7.5], [54, 13.5], [26, 12.5], [-5, 11.5], [-51.5, 8.0], [-60, 6.2]];
const GAUGE = 1.7;
export function ropewayPath(foot) {
  const P = TOWERS.map(([z, h]) => [on(z), foot(on(z), z) + h, z]), px = Math.cos(along2), pz = -Math.sin(along2);
  const legs = []; let s = 0; for (let i = 0; i < P.length - 1; i++) { const L = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][2] - P[i][2]); legs.push({ a: P[i], b: P[i + 1], L, s, sag: L * L * 0.0009 }); s += L; }
  const at = (d, side) => { const l = legs.find(q => d <= q.s + q.L) || legs.at(-1), t = Math.min(1, Math.max(0, (d - l.s) / l.L)), p = lerp3(l.a, l.b, t); p[1] -= l.sag * 4 * t * (1 - t); p[0] += px * side * GAUGE; p[2] += pz * side * GAUGE; return p; };
  return { P, legs, L: s, at, px, pz };
}
function buildRopeway(w) {
  const foot = (x, z) => w.field.height(x, z), R = ropewayPath(foot), turn = along2;
  const g = structure(w.ctx, 'ropeway', F => {
    for (const s of [-1, 1]) for (const l of R.legs) { const n = Math.max(6, Math.round(l.L / 3)); let p = R.at(l.s, s); for (let i = 1; i <= n; i++) { const q = R.at(l.s + l.L * i / n - 1e-4, s); F.tube('darkSteel', p, q, 0.032, 5); F.tube('darkSteel', [p[0], p[1] - 0.62, p[2]], [q[0], q[1] - 0.62 - (i < n ? 0.12 : 0), q[2]], 0.016, 4); p = q; } }
    R.P.slice(1, -1).forEach(([x, y, z]) => {
      const b = Math.max(foot(x - 2, z), foot(x + 2, z), foot(x, z - 2), foot(x, z + 2)); F.at(x, 0, z, turn, () => {
        F.lattice('bridge', [0, b + 0.2, 0], [0, y - 1.2, 0], 3.4, 1.0, Math.round((y - b) / 2.1), { chord: 0.09, brace: 0.045, up: [0, 0, 1], seg: 8 }); for (const p of [-1.7, 1.7]) for (const q of [-1.7, 1.7]) F.foot('concrete', 0.8, 5, 0.8, p, b - 2.1, q); for (const k of [-0.2, 0.2]) F.iBeam('bridge', [-GAUGE - 0.7, y - 1.05, k], [GAUGE + 0.7, y - 1.05, k], 0.3, 0.14);
        for (const s of [-1, 1]) { F.box('castIron', 0.16, 0.75, 1.5, s * GAUGE, y - 0.42, 0); F.box('castIron', 0.1, 0.1, 2.2, s * GAUGE, y - 0.07, 0); for (const q of [-0.5, 0.5]) F.wheel('castIron', 0.2, 0.06, s * GAUGE, y - 0.82, q, { spokes: 0, rim: 0.05 }); F.beam('bridge', [s * 0.4, y - 2.6, 0], [s * (GAUGE + 0.4), y - 1.2, 0], 0.1, 0.1); F.railing('paintYellow', [[s * 0.55, y - 0.88, 0.75], [s * (GAUGE + 0.6), y - 0.88, 0.75]], { h: 0.9, step: 1 }); } F.ladder('darkSteel', [0, b + 0.4, 1.85], [0, y - 1.0, 0.62], 0.4, 0.02);
      });
    });
    // The two stations: an open steel shed over the turn of the ropes, a bullwheel under its roof.
    for (const [i, s] of [[0, 1], [R.P.length - 1, -1]]) { const [x, y, z] = R.P[i], b = foot(x, z); F.at(x, 0, z, turn + (s > 0 ? PI : 0), () => {
      const H = y + 1.6; for (const q of [-3.2, 3.2]) for (const k of [-1, 2.6, 6.2]) { F.iBeam('frame', [q, b - 0.2, k], [q, H, k], 0.24, 0.2); F.foot('concrete', 0.9, 4.4, 0.9, q, b - 1.95, k); } for (const q of [-3.2, 3.2]) { F.iBeam('frame', [q, H, -1.4], [q, H, 6.6], 0.3, 0.18); for (const k of [-1, 2.6]) { F.angle('frame', [q, b + 0.3, k], [q, y - 2.2, k + 3.6], 0.1); F.angle('frame', [q, y - 2.2, k], [q, b + 0.3, k + 3.6], 0.1); } F.iBeam('frame', [q, y - 2.1, -1], [q, y - 2.1, 6.2], 0.24, 0.16); } for (const k of [-1, 2.6, 6.2]) { F.iBeam('frame', [-3.2, H, k], [3.2, H, k], 0.26, 0.18); F.iBeam('frame', [-3.2, y - 2.1, k], [3.2, y - 2.1, k], 0.26, 0.18); }
      F.at(0, 0, 2.6, PI / 2, () => F.roof('sheetRust', 8.2, 7.0, H + 0.1, 1.5, { over: 0.4, thick: 0.06 })); F.grating('steel', [0, y - 1.95, -1], [0, y - 1.95, 6.2], 6.2, { step: 0.16 }); F.railing('paintYellow', [[-3.0, y - 1.95, -1], [-3.0, y - 1.95, 6.2], [3.0, y - 1.95, 6.2], [3.0, y - 1.95, -1]], { h: 1.05 }); F.sheeting('sheet', [-3.3, y - 0.7, 6.3], [3.3, y - 0.7, 6.3], 2.2); for (const q of [-1, 1]) F.sheeting('sheet', [q * 3.34, y + 0.1, -1], [q * 3.34, y + 0.1, 6.2], 1.5, { gone: 0.12 });
      F.turned(0, y + 0.05, 1.4, 0, 0, PI / 2, () => F.wheel('castIron', GAUGE, 0.2, 0, 0, 0, { spokes: 8, rim: 0.2 })); F.cyl('castIron', 0.2, 0.2, 1.7, 14, 0, y + 0.7, 1.4); F.iBeam('frame', [-3.2, H - 0.3, 1.4], [3.2, H - 0.3, 1.4], 0.3, 0.2); F.motor('plant', 0, H - 0.05, 3.2, 1.0, 0.3); F.stair([-4.0, b + 0.1, 5.6], [-4.0, y - 1.95, -0.2], 0.9); F.grating('steel', [-4.0, y - 1.95, -1.0], [-4.0, y - 1.95, -0.2], 0.9);
    }); }
  }, { seed: 61 });
  // The buckets: every one the same three pieces, moved along together.
  const bucket = new THREE.Group(), n = 17, F = structure(w.ctx, 'ropeway-bucket', q => {
    for (const z of [-0.28, 0.28]) q.wheel('castIron', 0.15, 0.07, 0, 0.18, z, { spokes: 0, rim: 0.05 }); q.box('castIron', 0.07, 0.2, 0.8, 0.09, 0.2, 0); q.path('darkSteel', [[0.09, 0.2, 0], [0.24, -0.1, 0], [0.24, -0.9, 0], [0, -1.35, 0]], 0.035, 7); for (const s of [-1, 1]) q.path('darkSteel', [[0, -1.35, 0], [0, -1.45, s * 0.62], [0, -2.15, s * 0.62]], 0.03, 6);
    q.lathe('frame', [[0.02, -2.95], [0.36, -2.93], [0.46, -2.7], [0.56, -1.95], [0.6, -1.95], [0.6, -1.88], [0.54, -1.88], [0.44, -2.66], [0.3, -2.8]], 0, 0, 0, 16); q.ring('darkSteel', 0.555, 0.02, 0, -2.2, 0, PI / 2, 0, 18, 5); q.heap('ore', 0.52, 0.52, 0.3, 0, -2.0, 0, { rings: 4, seg: 12 });
  }, { phys: 'ambient', own: true });
  const parts = [...F.children].map(m => { const i = new THREE.InstancedMesh(m.geometry, m.material, n * 2); i.name = m.name; i.castShadow = m.castShadow; i.receiveShadow = m.receiveShadow; i.frustumCulled = false; Object.assign(i.userData, { phys: 'ambient', noMerge: true, ownGeometry: m.geometry }); bucket.add(i); return i; });
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), step = R.L / n;
  const place = t => { for (let k = 0; k < n; k++) for (const s of [0, 1]) { const d = (k * step + t * 1.4) % R.L, p = R.at(s ? R.L - d : d, s ? 1 : -1); Q.setFromAxisAngle(UP, along2 + (s ? PI : 0)); const sw = Math.sin(t * 0.9 + k * 1.7) * 0.03; M4.compose(V.set(p[0], p[1], p[2]), Q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), sw)), one); for (const i of parts) i.setMatrixAt(k * 2 + s, M4); } for (const i of parts) i.instanceMatrix.needsUpdate = true; };
  place(0); bucket.name = 'ropeway-buckets'; bucket.userData.phys = 'ambient'; bucket.userData.noMerge = true; bucket.userData.mover = { move: (o, t) => place(t) };
  return [g, bucket];
}

/* ----------------------------------------------------------------- all of it */

export function buildWorks(w) {
  const { ctx } = w, foot = (x, z) => w.field.height(x, z);
  const g = structure(ctx, 'ironworks', (F, group) => { railway(F, foot); headframe(F, group, foot); mill(F, group, foot); }, { seed: 51 });
  const turn = (name, build, at, rate) => { const q = moving(ctx, name, build, { move: (o, t) => { const c = t % 76, k = c < 30 ? 1 : c < 38 ? 0 : c < 68 ? -1 : 0; o.userData.a = (o.userData.a || 0) + k * rate * Math.min(0.1, t - (o.userData.t ?? t)); o.userData.t = t; o.rotation.x = o.userData.a; } }); q.position.set(...at); return q; };
  const parts = [g, train(ctx)];
  for (const s of [-1, 1]) parts.push(turn('sheave', F => F.wheel('castIron', SHEAVE.r, 0.2, 0, 0, 0, { spokes: 10, rim: 0.2 }), [HEAD.x + s * 0.75, SHEAVE.y, SHEAVE.z], s * 1.5));
  parts.push(turn('winding-drum', F => { F.turned(0, 0, 0, 0, 0, PI / 2, () => { const P = []; for (let i = 0; i <= 120; i++) P.push([DRUM.r - 0.03 + Math.abs(Math.sin(i * PI / 4)) * 0.03, -1.8 + 3.6 * i / 120]); F.lathe('darkSteel', P, 0, 0, 0, 40); for (const s of [-1, 1]) { F.lathe('paintRed', [[0.3, s * 1.85 - 0.05], [DRUM.r + 0.35, s * 1.85 - 0.05], [DRUM.r + 0.35, s * 1.85 + 0.05], [0.3, s * 1.85 + 0.05], [0.3, s * 1.85 - 0.05]], 0, 0, 0, 40); for (let i = 0; i < 8; i++) F.turned(0, s * 1.94, 0, 0, i * PI / 4, 0, () => F.box('castIron', 0.12, 0.08, 1.4, 0, 0, 0.9)); } }); }, [HEAD.x, DRUM.y, DRUM.z], 1.5));
  for (const [x, z, r] of RAKES) { const k = rake(ctx, r); k.position.set(x, foot(x, z) + 1.85, z); parts.push(k); }
  parts.push(...buildRopeway(w));
  return parts;
}
