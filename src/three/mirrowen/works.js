/**
 * mirrowen/works.js — What works on the quays, and what stands about on them: the portal cranes, the railway and its train, the transit shed, the cargo, the
 * square on the terrace with its frozen fountain and bare trees; and out in the ice, buoys, bergs, the breakwater.
 *
 * `buildQuayside(ctx, plan)` returns the structures (each one owner to the overlap check) and the ground each keeps a walker off: `solids`, boxes
 * `{ minX, maxX, minZ, maxZ }` and circles `{ x, z, radius }` in the world's frame.
 */

import * as THREE from 'three';
import { structure, lerp3 } from './forge.js';
import { piece, windjammer, farShip, dockedTug } from './ships.js';
import { clockTower, church, town, lighthouse, townHouse } from './town.js';
import { rng } from './kit.js';
import { ICE, WATER, TERRACE, QUAY, CANAL, DOCK, DOCK_PIT, PUMP_HOUSE } from './harbour-plan.js';

const PI = Math.PI;

/* ================================================================== cranes */

/**
 * A level-luffing portal crane. Its portal stands on four legs at (±5, ±3), 7.6 m clear underneath; on it a slewing deck, a machine house with a cab,
 * and a lattice jib. `slew` turns the upper works, `luff` is the jib's angle, `reach` its length, `load` what hangs from the hook.
 */
export function portalCrane(F, { slew = 0, luff = 0.95, reach = 22, load = null, drop = 9, key = 'craneGreen' } = {}) {
  const T = 8.0;
  for (const x of [-5, 5]) {
    for (const z of [-3, 3]) {
      F.box('darkSteel', 1.9, 0.5, 0.42, x, 0.62, z); for (const d of [-0.55, 0.55]) { F.cyl('steel', 0.27, 0.27, 0.16, 16, x + d, 0.3, z, PI / 2); F.cyl('worn', 0.12, 0.12, 0.3, 10, x + d, 0.3, z, PI / 2); }
      F.beam(key, [x, 0.85, z], [x * 0.86, T, z * 0.86], 0.62, 0.62); for (let i = 1; i < 6; i++) { const p = lerp3([x, 0.85, z], [x * 0.86, T, z * 0.86], i / 6); F.box('darkSteel', 0.7, 0.05, 0.7, ...p); }
    }
    F.beam(key, [x * 0.955, 2.6, -2.8], [x * 0.955, 2.6, 2.8], 0.3, 0.36); F.beam(key, [x * 0.95, 2.8, -2.8], [x * 0.88, 7.4, 2.6], 0.2, 0.2); F.beam(key, [x * 0.95, 2.8, 2.8], [x * 0.88, 7.4, -2.6], 0.2, 0.2);
  }
  for (const z of [-2.6, 2.6]) { F.beam(key, [-4.7, T + 0.1, z], [4.7, T + 0.1, z], 0.5, 1.1); for (const s of [-1, 1]) F.beam(key, [s * 4.6, T - 2.0, z * 1.04], [s * 2.6, T - 0.4, z], 0.24, 0.24); } for (const x of [-4.4, 0, 4.4]) F.beam(key, [x, T + 0.1, -2.6], [x, T + 0.1, 2.6], 0.45, 1.0);
  F.span('deckPlate', -4.9, 4.9, T + 0.66, T + 0.76, -3.1, 3.1); F.snow(-4.8, 4.8, -3.0, 3.0, T + 0.76, 0.15, { cell: 0.9 }); F.railing('railWhite', [[-4.8, T + 0.76, -3], [4.8, T + 0.76, -3], [4.8, T + 0.76, 3], [-4.8, T + 0.76, 3], [-4.8, T + 0.76, -3]], { rails: 2 }); F.ladder('darkSteel', [5.25, 0.9, 1.1], [4.95, T + 1.7, 1.1], 0.45, 0.02, [0, 0, 1]);
  F.icicles([-4.9, T + 0.66, 3.1], [4.9, T + 0.66, 3.1], 0.55, 2.4); F.icicles([-4.9, T + 0.66, -3.1], [4.9, T + 0.66, -3.1], 0.55, 2.4);
  F.cyl('darkSteel', 1.55, 1.75, 0.9, 24, 0, T + 1.2, 0); F.ring('steel', 1.6, 0.1, 0, T + 1.7, 0, PI / 2, 0, 28, 6);
  // THE UPPER WORKS: forward is +x.
  F.at(0, T + 1.75, 0, slew, () => {
    F.span('darkSteel', -4.4, 2.6, 0, 0.35, -1.5, 1.5); F.span('sheet', -4.3, -0.4, 0.35, 2.9, -1.4, 1.4, 0.04); F.at(-2.35, 0, 0, 0, f => f.roof('sheet', 4.0, 2.9, 2.9, 0.7, { over: 0.15, snow: 0.18, barge: null, gutter: false, ice: 0.4, thick: 0.07 })); for (const s of [-1, 1]) F.at(-2.4, 0, s * 1.4, s > 0 ? 0 : PI, () => { for (const x of [-1.1, 0.2]) F.window(x, 1.8, 0.75, 0.75, { frame: 'darkSteel', sill: null, bars: [2, 2], deep: 0.05 }); });
    F.box('rusted', 1.1, 1.5, 2.7, -4.9, 0.7, 0); // the counterweight
    // The driver's cab, hung out to one side of the jib's foot, glazed down to the floor.
    F.span('sheet', 0.2, 2.5, 0.35, 1.2, 1.5, 2.9, 0.03); F.span('pane', 0.23, 2.47, 1.2, 2.3, 1.53, 2.87, 0); for (const x of [0.24, 1.35, 2.46]) for (const z of [1.54, 2.86]) F.box('sheet', 0.09, 1.12, 0.09, x, 1.75, z); F.span('sheet', 0.1, 2.65, 2.3, 2.42, 1.4, 3.0); F.snow(0.15, 2.6, 1.45, 2.95, 2.42, 0.14, { cell: 0.5 }); F.beam('darkSteel', [0.5, 0.0, 1.4], [2.2, 0.3, 2.8], 0.12, 0.16);
    // The A-frame, the jib, its ropes.
    const A = [-1.5, 6.6, 0], foot = [2.2, 0.7, 0], tip = [2.2 + Math.cos(luff) * reach, 0.7 + Math.sin(luff) * reach, 0];
    for (const s of [-1, 1]) { F.beam(key, [1.4, 0.35, s * 1.1], [A[0], A[1], s * 0.3], 0.22, 0.26); F.beam(key, [-4.0, 0.35, s * 1.1], [A[0], A[1], s * 0.3], 0.18, 0.2); F.beam(key, [-0.2, 3.0, s * 0.85], [-2.6, 3.0, s * 0.85], 0.12, 0.14); }
    F.cyl('rusted', 0.42, 0.42, 0.5, 18, A[0], A[1] + 0.15, 0, PI / 2); F.lattice(key, foot, tip, 1.5, 0.55, Math.round(reach / 1.5), { chord: 0.075, brace: 0.038, up: [-Math.sin(luff), Math.cos(luff), 0], h0: 0.7, h1: 0.5 }); { const m = lerp3(foot, tip, 0.45), n = [-Math.sin(luff), Math.cos(luff)]; F.tube('steel', foot, [foot[0] - 0.01, foot[1], 0], 0.2); for (const s of [-1, 1]) F.beam('darkSteel', [m[0], m[1], s * 0.4], [m[0] + n[0] * 1.1, m[1] + n[1] * 1.1, 0], 0.09, 0.09); }
    F.cyl('rusted', 0.45, 0.45, 0.18, 18, tip[0], tip[1], 0, PI / 2); for (const s of [-0.22, 0.22]) { F.tube('rope', [A[0], A[1] + 0.5, s], [tip[0], tip[1] + 0.3, s], 0.022, 5); F.tube('rope', [A[0], A[1] + 0.2, s], lerp3(foot, tip, 0.62).map((v, i) => (i === 2 ? s : v + (i === 1 ? 0.4 : 0))), 0.022, 5); } F.tube('rope', [-2.2, 3.2, 0], [A[0], A[1] + 0.5, 0], 0.022, 5);
    for (const s of [-1, 1]) F.ladder('darkSteel', lerp3(foot, tip, 0.05).map((v, i) => (i === 2 ? s * 0.0 : v + (i === 1 ? 0.45 : 0))), lerp3(foot, tip, 0.9).map((v, i) => (i === 2 ? 0 : v + (i === 1 ? 0.33 : 0))), 0.34, 0.014, [0, 0, 1]);
    const hook = [tip[0] + 0.45, tip[1] - drop, 0]; for (const s of [-0.1, 0.1]) F.tube('rope', [hook[0], tip[1], s], [hook[0], hook[1] + 0.5, s], 0.018, 5); F.box('hullPaintRed', 0.34, 0.62, 0.3, hook[0], hook[1] + 0.25, 0); F.cyl('steel', 0.2, 0.2, 0.36, 14, hook[0], hook[1] + 0.3, 0, PI / 2); F.ring('steel', 0.17, 0.045, hook[0], hook[1] - 0.2, 0, 0, 0, 14, 6);
    if (load) F.at(hook[0], hook[1] - 0.35, 0, 0, load);
  });
}
/** A netful of crates, its ring at y = 0. */
const slingload = F => { for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) F.tube('rope', [0, 0, 0], [x * 0.95, -1.5, z * 0.7], 0.018, 4); F.span('timber', -1.05, 1.05, -2.62, -2.5, -0.8, 0.8); for (const [n, x, y, z, a] of [['crate', -0.5, -2.5, -0.4, 0], ['crate', 0.5, -2.5, -0.4, 0.05], ['crate', -0.5, -2.5, 0.35, 0.03], ['crate', 0.5, -2.5, 0.35, -0.04], ['crate', -0.4, -2.09, 0, 0.1], ['crate', 0.5, -2.09, 0, -0.08]]) piece(F, n, x, y, z, a); };

/* ================================================================== the railway */

const GAUGE = 1.435;
function track(F, x0, x1, z, buffers = true) {
  for (const s of [-1, 1]) { F.span('railTop', x0, x1, 0.0, 0.035, z + s * GAUGE / 2 - 0.036, z + s * GAUGE / 2 + 0.036, 0); F.span('rusted', x0, x1, 0.0, 0.028, z + s * (GAUGE / 2 - 0.10) - 0.018, z + s * (GAUGE / 2 - 0.10) + 0.018, 0); }
  if (!buffers) return;
  for (const [x, d] of [[x0, -1], [x1, 1]]) { for (const s of [-1, 1]) { F.beam('rusted', [x - d * 1.9, 0, z + s * 0.72], [x + d * 0.1, 1.05, z + s * 0.72], 0.12, 0.16); F.beam('rusted', [x + d * 0.7, 0, z + s * 0.72], [x + d * 0.1, 1.05, z + s * 0.72], 0.12, 0.16); F.cyl('steel', 0.19, 0.19, 0.08, 16, x - d * 0.22, 1.05, z + s * 0.86, 0, 0, PI / 2); } F.box('timberDark', 0.26, 0.34, 2.5, x, 1.05, z); F.snow(x - 0.13, x + 0.13, z - 1.25, z + 1.25, 1.22, 0.12, { cell: 0.5 }); }
}
/** A wheelset on the rails; the axle along z. */
function wheels(F, x, r = 0.48) { for (const s of [-1, 1]) { F.cyl('steel', r, r, 0.12, 22, x, r + 0.035, s * GAUGE / 2, PI / 2); F.cyl('worn', r + 0.03, r + 0.03, 0.03, 22, x, r + 0.035, s * (GAUGE / 2 - 0.07), PI / 2, 0, 0, 0); F.cyl('worn', r * 0.62, r * 0.62, 0.14, 8, x, r + 0.035, s * GAUGE / 2, PI / 2); F.box('worn', 0.3, 0.32, 0.18, x, r + 0.1, s * (GAUGE / 2 + 0.22)); } F.tube('steel', [x, r + 0.035, -GAUGE / 2], [x, r + 0.035, GAUGE / 2], 0.07, 8); }
/** A two-axle underframe, `L` over its headstocks, its floor at y = 1.2. */
function underframe(F, L) {
  for (const s of [-1, 1]) { F.box('darkSteel', L, 0.26, 0.12, 0, 1.03, s * 1.0); F.box('darkSteel', 0.16, 0.34, 2.5, s * L / 2, 1.03, 0); for (const z of [-0.86, 0.86]) { F.cyl('darkSteel', 0.09, 0.09, 0.4, 10, s * (L / 2 + 0.24), 1.05, z, 0, 0, PI / 2); F.cyl('steel', 0.2, 0.2, 0.05, 16, s * (L / 2 + 0.45), 1.05, z, 0, 0, PI / 2); } F.ring('rusted', 0.1, 0.03, s * (L / 2 + 0.2), 0.92, 0, 0, 0, 10, 5); for (const x of [-1, 1]) for (let i = 0; i < 4; i++) F.box('worn', 1.1 - i * 0.2, 0.035, 0.09, x * L * 0.28, 0.86 - i * 0.04, s * 0.96, 0, 0, 0, 0); }
  for (const x of [-1, 1]) wheels(F, x * L * 0.28); F.beam('darkSteel', [-L * 0.16, 0.5, 1.02], [L * 0.16, 0.5, 1.02], 0.05, 0.05);
}
function vanWagon(F, wall = 'wagonRed') {
  const L = 7.0; underframe(F, L); F.span(wall, -L / 2, L / 2, 1.18, 3.35, -1.28, 1.28, 0.03);
  for (const s of [-1, 1]) { for (let x = -L / 2 + 0.05; x <= L / 2; x += L / 6 - 0.017) F.box('darkSteel', 0.09, 2.15, 0.07, x, 2.27, s * 1.31); F.beam('darkSteel', [-L / 2 + 0.1, 1.3, s * 1.32], [-1.3, 3.2, s * 1.32], 0.07, 0.05); F.beam('darkSteel', [L / 2 - 0.1, 1.3, s * 1.32], [1.3, 3.2, s * 1.32], 0.07, 0.05); F.box(wall, 1.9, 2.0, 0.08, 0.1, 2.22, s * 1.36); F.tube('steel', [-1.6, 3.28, s * 1.42], [2.4, 3.28, s * 1.42], 0.025, 5); F.box('steel', 0.06, 0.34, 0.06, 0.92, 2.1, s * 1.43); }
  const arc = (k, y0) => { const r = []; for (let i = 0; i <= 10; i++) { const a = (i / 10 - 0.5) * 2; r.push([a * 1.42 * k, y0 + (1 - a * a) * 0.42]); } return r; }; const a = arc(1, 3.33); F.loft('sheet', [-L / 2 - 0.1, L / 2 + 0.1].map(x => a.map(([z, y]) => [x, y, z])), { flip: true }); F.loft('drift', [[-L / 2 - 0.12, 0], [-L / 2 - 0.05, 0.15], [-L / 4, 0.2], [0, 0.17], [L / 4, 0.21], [L / 2 + 0.05, 0.15], [L / 2 + 0.12, 0]].map(([x, t]) => a.map(([z, y], i) => [x, y + (i === 0 || i === 10 ? 0.01 : t), z])), { flip: true });
  for (const s of [-1, 1]) { F.prism(wall, a.map(([z, y]) => [z, y - 0.02]), 0.06, g => { g.rotateY(-PI / 2); g.translate(s * (L / 2 - 0.02) + 0.03, 0, 0); }); F.icicles([-L / 2, 3.32, s * 1.42], [L / 2, 3.32, s * 1.42], 0.4, 3); }
}
function openWagon(F, what = 'coal') {
  const L = 7.0; underframe(F, L); F.span('timberDark', -L / 2, L / 2, 1.17, 1.24, -1.3, 1.3); for (const s of [-1, 1]) { for (let i = 0; i < 4; i++) F.box('wagonGrey', L, 0.27, 0.07, 0, 1.4 + i * 0.285, s * 1.27); for (let i = 0; i < 4; i++) F.box('wagonGrey', 0.07, 0.27, 2.5, s * (L / 2 - 0.04), 1.4 + i * 0.285, 0); for (let x = -L / 2 + 0.1; x < L / 2; x += 1.13) F.box('darkSteel', 0.08, 1.2, 0.06, x, 1.82, s * 1.33); }
  if (what === 'coal') { F.span('coal', -L / 2 + 0.08, L / 2 - 0.08, 1.24, 2.0, -1.22, 1.22); F.heap('coal', L / 2 - 0.2, 1.15, 0.62, 0, 1.98, 0, { seg: 22, rings: 7, lump: 0.25 }); F.heap('drift', L / 2 - 1.0, 0.8, 0.30, 0.1, 2.36, 0, { seg: 18, rings: 5 }); }
  else { for (let y = 0; y < 3; y++) for (let z = 0; z < 5 - y; z++) F.cyl('log', 0.23, 0.25, L - 0.5, 12, 0, 1.48 + y * 0.43, (z - (4 - y) / 2) * 0.48, 0, 0, PI / 2); F.snow(-L / 2 + 0.3, L / 2 - 0.3, -0.7, 0.7, 2.58, 0.18, { cell: 0.7 }); }
}
/** A six-wheeled shunting engine, side tanks, a tall chimney, its rods. Forward is +x. */
function shunter(F) {
  const L = 7.4; F.box('darkSteel', L, 0.32, 1.9, 0, 1.12, 0); for (const s of [-1, 1]) { F.box('hullPaintRed', 0.18, 0.5, 2.6, s * L / 2, 1.08, 0); for (const z of [-0.86, 0.86]) { F.cyl('darkSteel', 0.1, 0.1, 0.4, 10, s * (L / 2 + 0.26), 1.05, z, 0, 0, PI / 2); F.cyl('steel', 0.21, 0.21, 0.05, 16, s * (L / 2 + 0.48), 1.05, z, 0, 0, PI / 2); } }
  for (const x of [-1.7, 0, 1.7]) wheels(F, x, 0.56); for (const s of [-1, 1]) { const z = s * 1.06; F.beam('steel', [-1.95, 0.42, z], [1.5, 0.42, z], 0.06, 0.14); for (const x of [-1.95, -0.25, 1.45]) F.cyl('steel', 0.13, 0.13, 0.12, 12, x, 0.42, z, PI / 2); F.cyl('locoBlack', 0.36, 0.36, 1.0, 18, 2.75, 0.72, s * 1.02, 0, 0, PI / 2); F.tube('steel', [2.2, 0.72, z + s * 0.02], [0.4, 0.62, z + s * 0.02], 0.05, 8); F.beam('steel', [0.5, 0.62, z + s * 0.08], [-1.9, 0.42, z + s * 0.08], 0.05, 0.12); F.span('locoGreen', -1.2, 1.7, 1.3, 2.45, s * 0.86 - 0.36, s * 0.86 + 0.36, 0.04); F.snow(-1.15, 1.65, s * 0.86 - 0.33, s * 0.86 + 0.33, 2.45, 0.13, { cell: 0.5 }); F.tube('brass', [-1.2, 2.62, s * 1.25], [2.9, 2.1, s * 0.75], 0.02, 5); }
  F.cyl('locoBlack', 0.62, 0.62, 3.6, 24, 1.2, 2.05, 0, 0, 0, PI / 2); F.cyl('darkSteel', 0.68, 0.68, 0.75, 24, 3.15, 2.05, 0, 0, 0, PI / 2); F.cyl('locoBlack', 0.6, 0.6, 0.08, 24, 3.56, 2.05, 0, 0, 0, PI / 2); F.box('steel', 0.06, 0.09, 0.95, 3.62, 2.05, 0); for (const x of [-0.3, 0.9, 2.1]) F.cyl('brass', 0.632, 0.632, 0.05, 24, x, 2.05, 0, 0, 0, PI / 2, 0);
  F.lathe('locoBlack', [[0.34, 0], [0.24, 0.12], [0.2, 0.3], [0.24, 1.05], [0.34, 1.12], [0.34, 1.22], [0.2, 1.24], [0.18, 1.0]], 3.15, 2.62, 0, 18); F.lathe('brass', [[0.42, 0], [0.36, 0.16], [0.34, 0.42], [0.2, 0.62], [0, 0.68]], 1.5, 2.6, 0, 18); F.lathe('locoGreen', [[0.38, 0], [0.32, 0.14], [0.32, 0.36], [0.16, 0.52], [0, 0.54]], 0.3, 2.6, 0, 18);
  F.span('locoGreen', -3.4, -1.25, 1.28, 2.35, -1.25, 1.25, 0.03); for (const x of [-3.36, -1.3]) for (const z of [-1.2, 1.2]) F.box('locoGreen', 0.1, 1.2, 0.1, x, 2.9, z); for (const x of [-1.27, -3.38]) { F.box('locoGreen', 0.05, 1.15, 2.4, x, 2.9, 0); for (const z of [-0.6, 0.6]) { F.ring('brass', 0.26, 0.03, x + (x > -2 ? 0.04 : -0.04), 3.0, z, 0, PI / 2, 18, 5); F.cyl('pane', 0.25, 0.25, 0.07, 18, x, 3.0, z, 0, 0, PI / 2, 0); } }
  { const a = Array.from({ length: 11 }, (_, i) => { const k = i / 5 - 1; return [k * 1.42, 3.46 + (1 - k * k) * 0.34]; }); F.loft('locoBlack', [-3.65, -1.0].map(x => a.map(([z, y]) => [x, y, z])), { flip: true }); F.loft('drift', [[-3.66, 0], [-3.55, 0.13], [-2.3, 0.17], [-1.1, 0.13], [-0.99, 0]].map(([x, t]) => a.map(([z, y], i) => [x, y + (i % 10 === 0 ? 0.01 : t), z])), { flip: true }); }
  F.cyl('shipWhite', 0.15, 0.15, 0.2, 14, 3.75, 2.75, 0, 0, 0, PI / 2); F.cyl('pane', 0.12, 0.12, 0.03, 14, 3.86, 2.75, 0, 0, 0, PI / 2, 0);
}

/* ================================================================== the transit shed */

/** An open iron shed: riveted columns, trusses, a glazed ridge, cargo in its bays. x0..x1 by z0..z1. */
function transitShed(F, x0, x1, z0, z1, group) {
  const H = 5.6, rise = 3.0, w = z1 - z0, cz = (z0 + z1) / 2, n = Math.round((x1 - x0) / 6), step = (x1 - x0) / n;
  for (let i = 0; i <= n; i++) {
    const x = x0 + i * step;
    for (const z of [z0, z1]) { const s = z === z0 ? 1 : -1; F.chunk('granite', 0.8, 0.5, 0.8, x, 0.25, z, 0, { round: 0.15, wear: 0.01, chip: 0.04 }); F.lathe('ironGreen', [[0.26, 0.5], [0.26, 0.62], [0.17, 0.72], [0.15, 1.0], [0.13, H - 0.5], [0.2, H - 0.36], [0.24, H - 0.2], [0.24, H]], x, 0, z, 14); { let p = [x, H - 1.6, z + s * 0.14]; for (let k = 1; k <= 5; k++) { const a = k / 5 * PI / 2, q = [x, H - 1.6 + Math.sin(a) * 1.5, z + s * (0.14 + (1 - Math.cos(a)) * 1.5)]; F.beam('ironGreen', p, q, 0.06, 0.14); p = q; } } if (i < n) { F.beam('ironGreen', [x, H + 0.1, z], [x + step, H + 0.1, z], 0.16, 0.3); for (const d of [1, -1]) { let p = [d > 0 ? x + 0.14 : x + step - 0.14, H - 1.4, z]; for (let k = 1; k <= 4; k++) { const a = k / 4 * PI / 2, q = [(d > 0 ? x : x + step) + d * (0.14 + (1 - Math.cos(a)) * 1.35), H - 1.4 + Math.sin(a) * 1.38, z]; F.beam('ironGreen', p, q, 0.12, 0.06); p = q; } } } }
    // A truss.
    const top = [x, H + rise, cz]; for (const z of [z0, z1]) { F.beam('ironGreen', [x, H + 0.2, z], top, 0.10, 0.18); for (const [a, b] of [[0.33, 0.33], [0.33, 0.62], [0.66, 0.62]]) F.beam('ironGreen', lerp3([x, H + 0.2, z], top, a), [x, H + 0.35 + b * 0.35, z + (cz - z) * b * 1.0], 0.05, 0.07); F.tube('ironGreen', [x, H + 0.2, z], [x, H + 0.62, cz], 0.028, 6); } F.tube('ironGreen', [x, H + 0.62, cz], top, 0.028, 6);
  }
  F.at((x0 + x1) / 2, 0, cz, 0, () => { for (const t of [0.15, 0.38, 0.6, 0.82]) for (const s of [-1, 1]) F.beam('ironGreen', [-(x1 - x0) / 2, H + 0.24 + rise * (1 - t), s * w / 2 * t], [(x1 - x0) / 2, H + 0.24 + rise * (1 - t), s * w / 2 * t], 0.08, 0.12); F.roof('sheet', x1 - x0, w, H + 0.42, rise, { over: 0.7, thick: 0.05, snow: 0.2, barge: 'ironGreen', ice: 0.8 }); });
  // Cargo: bales, casks, cases on boards.
  const r = F.r; const bays = [[x0 + 3.5, z0 + 2.2], [x0 + 9.4, z0 + 2.4], [x0 + 15.6, z0 + 2.2], [x0 + 21.4, z0 + 2.3], [x0 + 27, z0 + 2.4]];
  bays.forEach(([x, z], b) => {
    if (b % 3 === 0) for (let l = 0; l < 3; l++) for (let i = 0; i < 4 - l; i++) for (let j = 0; j < 2; j++) F.chunk('sackcloth', 1.05, 0.66, 0.8, x + (i - (3 - l) / 2) * 1.1, 0.33 + l * 0.66, z + (j - 0.5) * 0.84, (r() - 0.5) * 0.08, { round: 0.42, wear: 0.03, cell: 0.35 });
    else if (b % 3 === 1) for (let l = 0; l < 2; l++) for (let i = 0; i < 4 - l; i++) for (let j = 0; j < 3 - l; j++) piece(F, 'cask', x + (i - (3 - l) / 2) * 0.82, l * 0.88, z + (j - (2 - l) / 2) * 0.82, r() * 6);
    else for (let l = 0; l < 3; l++) for (let i = 0; i < 2; i++) for (let j = 0; j < 4 - l; j++) piece(F, 'case', x + (i - 0.5) * 1.9, l * 0.3, z + (j - (3 - l) / 2) * 1.0, (r() - 0.5) * 0.06);
  });
  piece(F, 'truck', x0 + 12.5, 0.02, z1 - 2.2, 0.8);
  for (let i = 0; i < n; i += 2) F.lamp(group, x0 + step * (i + 0.5), H - 0.3, cz, { intensity: 9, distance: 16, w: 0.2, h: 0.22 }), F.tube('darkSteel', [x0 + step * (i + 0.5), H - 0.15, cz], [x0 + step * (i + 0.5), H + 3.1, cz], 0.012, 4), F.lathe('ironGreen', [[0.36, -0.08], [0.1, 0.1], [0.04, 0.16], [0, 0.16]], x0 + step * (i + 0.5), H - 0.2, cz, 16);
  return bays.map(([x, z], b) => ({ minX: x - 2.3, maxX: x + 2.3, minZ: z - 2.0, maxZ: z + 2.0 }));
}

/* ================================================================== the square */

/** A bare tree with snow along its limbs. `h` metres. */
export function bareTree(F, h = 9, seed = 1) {
  const r = rng(seed * 577 + 9), grow = (p, d, len, rad, lvl) => {
    const q = [p[0] + d[0] * len, p[1] + d[1] * len, p[2] + d[2] * len]; F.tube('bark', p, q, rad, lvl < 2 ? 9 : lvl < 4 ? 5 : 3, rad * 0.7); if (lvl > 0 && lvl < 4 && d[1] < 0.88) F.tube('drift', [p[0], p[1] + rad * 0.75, p[2]], [q[0], q[1] + rad * 0.6, q[2]], rad * 0.62, 4, rad * 0.4);
    if (lvl >= 5 || rad < 0.008) return; const k = lvl === 0 ? 4 : lvl < 3 ? 3 : 2 + (r() < 0.5 ? 1 : 0), a0 = r() * 6;
    for (let i = 0; i < k; i++) { const a = a0 + i / k * PI * 2 + (r() - 0.5) * 0.7, sp = i === 0 && lvl < 3 ? 0.16 : 0.45 + r() * 0.35, u = new THREE.Vector3(d[0], d[1], d[2]), s = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); s.sub(u.clone().multiplyScalar(s.dot(u))).normalize(); u.multiplyScalar(Math.cos(sp)).addScaledVector(s, Math.sin(sp)); u.y += 0.10; u.normalize(); grow(q, u.toArray(), len * (i === 0 ? 0.82 : 0.68 + r() * 0.14), rad * (i === 0 ? 0.72 : 0.52), lvl + 1); }
  };
  F.lathe('bark', [[0.05 * h, -0.1], [0.032 * h, 0.12], [0.023 * h, 0.5]], 0, 0, 0, 10); grow([0, 0.4, 0], [0.03, 0.999, 0.02], h * 0.26, h * 0.021, 0);
}
/** The fountain: a granite basin, a bronze whale on a rock, the water frozen as it fell. */
function fountain(F) {
  F.lathe('granite', [[0, 0], [4.3, 0], [4.3, 0.2], [3.95, 0.2], [3.95, 0.72], [4.12, 0.78], [4.12, 0.95], [3.55, 0.95], [3.5, 0.5], [0, 0.5]], 0, 0, 0, 40); F.lathe('ice', [[0, 0.70], [2.4, 0.68], [3.52, 0.66]], 0, 0, 0, 30); F.lathe('drift', [[3.56, 0.94], [3.62, 1.07], [3.85, 1.12], [4.06, 1.06], [4.12, 0.94]], 0, 0, 0, 40);
  F.heap('rock', 1.5, 1.4, 1.5, 0, 0.55, 0, { seg: 16, rings: 7, lump: 0.35, steep: 2 }); piece(F, 'whale', 0, 1.85, 0, 0.6, 1.9); F.heap('drift', 0.7, 0.75, 0.22, 0.05, 1.98, 0.75, { seg: 12, rings: 4 });
  const r = F.r; for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2 + r() * 0.2, d = 1.15 + r() * 0.5, h = 0.7 + r() * 0.9, g = new THREE.ConeGeometry(0.09 + r() * 0.12, h, 7, 2); g.translate(Math.cos(a) * d, 0.62 + h / 2, Math.sin(a) * d); F.add(i % 3 ? 'ice' : 'icicle', g); }
  for (let j = 0; j < 7; j++) { const a = j / 7 * PI * 2 + 0.3; let p = null; for (let i = 0; i <= 8; i++) { const t = i / 8, q = [Math.cos(a) * (0.35 + t * 1.9), 3.3 + t * 1.3 - t * t * 4.0, Math.sin(a) * (0.35 + t * 1.9)]; if (p) F.tube('ice', p, q, 0.045 + t * 0.04, 6, 0.04 + t * 0.04); if (p && i > 3) for (let k = 0; k < 2; k++) { const l = 0.2 + r() * 0.55, g = new THREE.ConeGeometry(0.03, l, 5); g.rotateX(PI); const m = lerp3(p, q, r()); g.translate(m[0], m[1] - l / 2, m[2]); F.add('icicle', g); } p = q; } }
}
/** A street lamp of the town, two lanterns on scrolls. */
function townLamp(F, group, x, y, z) { F.at(x, y, z, 0, () => { piece(F, 'streetlamp', 0, 0, 0, 0); F.lamp(group, 0, 3.55, 0, { intensity: 4, distance: 11, glass: false }); }); }

/* ================================================================== ice and sea */

/** The Fifth's ice: tall clear prisms with broken heads, grown out of a heave of slabs. `s` as the landmark's scale; within 4.4 s of the middle. */
export function iceWall(F, s, seed = 1) {
  const r = rng(0x1ce + seed * 31), N = F.far ? 6 : 11, discs = [];
  for (let i = 0; i < N; i++) {
    const a = i / N * PI * 2 + r() * 0.5, d = i === 0 ? 0 : (0.9 + r() * 1.45) * s, cr = (i === 0 ? 1.25 : 0.42 + r() * 0.62) * s, h = (i === 0 ? 10.5 : 3.6 + r() * 5.4) * s, x = Math.sin(a) * d, z = Math.cos(a) * d;
    // A six-sided prism whose faces are not equal, cut across its head at a slant, twice.
    const ang = [], rad = []; for (let k = 0; k < 6; k++) { ang.push((k + (r() - 0.5) * 0.5) / 6 * PI * 2); rad.push(cr * (0.86 + r() * 0.26)); }
    const cut = r() * 6, ring = (y, k, slope) => ang.map((b, q) => [Math.cos(b) * rad[q] * k, y + Math.cos(b - cut) * slope * cr, Math.sin(b) * rad[q] * k]);
    const g = prismOf([ring(-0.3, 1.06, 0), ring(h * 0.42, 1.0, 0), ring(h - 1.15 * cr, 0.93, 0.35), ring(h - 0.2 * cr, 0.42, 0.5)]); g.rotateX((r() - 0.5) * (i ? 0.34 : 0.10)).rotateZ((r() - 0.5) * (i ? 0.34 : 0.10)); g.translate(x, 0.05, z); F.add(i % 3 === 2 ? 'iceDeep' : 'ice', g); discs.push({ x, z, r: cr * 1.15 + 0.3 });
  }
  for (let i = 0; i < (F.far ? 0 : 16); i++) { const a = i / 16 * PI * 2 + r() * 0.3, d = (2.1 + r() * 1.35) * s, k = (0.6 + r() * 0.8) * s; F.turned(Math.sin(a) * d, 0.12 + k * 0.12, Math.cos(a) * d, (r() - 0.5) * 1.1, r() * 3, (r() - 0.5) * 1.1, () => F.chunk(r() < 0.6 ? 'ice' : 'iceDeep', k * 1.3, k * 0.34, k, 0, 0, 0, 0, { round: 0.12, chip: 0.2 * k, cell: 0.5 })); }
  F.heap('drift', 2.9 * s, 2.7 * s, 0.75 * s, 0, -0.08, 0, F.far ? { seg: 9, rings: 3, lump: 0.35 } : { seg: 26, rings: 7, lump: 0.35 });
  return discs;
}
/** A park bench: cast ends, oak slats, last night's snow on the seat. */
function bench(F) {
  for (const x of [-0.95, 0, 0.95]) {
    F.beam('ironGreen', [x, 0, 0.24], [x, 0.42, 0.2], 0.05, 0.06); F.beam('ironGreen', [x, 0, -0.26], [x, 0.44, -0.18], 0.05, 0.06); F.beam('ironGreen', [x, 0.42, 0.24], [x, 0.42, -0.2], 0.05, 0.05); F.beam('ironGreen', [x, 0.42, -0.18], [x, 0.9, -0.32], 0.05, 0.05);
    if (x) { F.beam('ironGreen', [x, 0.42, 0.2], [x, 0.64, 0.22], 0.04, 0.04); F.beam('ironGreen', [x, 0.64, 0.24], [x, 0.66, -0.25], 0.05, 0.04); }
  }
  for (let i = 0; i < 4; i++) F.box('timber', 2.1, 0.035, 0.09, 0, 0.462, 0.17 - i * 0.115); for (let i = 0; i < 3; i++) F.box('timber', 2.1, 0.09, 0.035, 0, 0.6 + i * 0.12, -0.215 - i * 0.034);
  F.snow(-1.02, 1.02, -0.17, 0.2, 0.48, 0.11, { cell: 0.35, over: 0.01 }); F.snow(-1.03, 1.03, -0.33, -0.27, 0.885, 0.05, { cell: 0.4, over: 0.0 });
}
/** Rings of points joined by flat, unshared faces: cut ice. */
function prismOf(R) { const pos = [], n = R[0].length, tri = (a, b, c) => pos.push(...a, ...b, ...c); for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = R[j][i], b = R[j][(i + 1) % n], c = R[j + 1][i], d = R[j + 1][(i + 1) % n]; tri(a, c, b); tri(b, c, d); } const T = R[R.length - 1], m = T.reduce((q, p) => q.map((v, k) => v + p[k] / n), [0, 0, 0]); for (let i = 0; i < n; i++) tri(T[i], m, T[(i + 1) % n]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; }

/** An iceberg grounded in the pack: fluted cliffs, a tilted table under snow, an arch of blue at its foot. */
function berg(F, L, B, H, seed) {
  const r = rng(seed * 313), n = 46, rim = [], ph = [r() * 6, r() * 6, r() * 6]; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, k = 1 + 0.16 * Math.sin(a * 3 + ph[0]) + 0.09 * Math.sin(a * 7 + ph[1]) + (r() - 0.5) * 0.10; rim.push([Math.cos(a) * L / 2 * k, Math.sin(a) * B / 2 * k, H * (0.86 + 0.18 * Math.sin(a + ph[2]) + 0.08 * Math.sin(a * 5 + ph[1]) + (r() - 0.5) * 0.07)]); }
  const row = (f, k) => rim.map(([x, z, h], i) => { const flute = 1 + (i % 2 ? 0.022 : -0.022) * Math.sin(f * 3 + i); return [x * k * flute, h * f, z * k * flute]; });
  F.add('berg', prismOf([row(-0.12, 1.10), row(0.05, 1.03), row(0.12, 0.96), row(0.45, 0.955), row(0.8, 0.93), row(0.985, 0.915)])); F.loft('drift', [row(0.975, 0.93), row(1.02, 0.88), row(1.05, 0.6), row(1.06, 0.25), row(1.06, 0.01)], { close: true, flip: true });
  for (let i = 0; i < 22; i++) { const a = r() * PI * 2, d = 1.04 + r() * 0.25, k = 1.5 + r() * 4.5; F.turned(Math.cos(a) * L / 2 * d, k * 0.18, Math.sin(a) * B / 2 * d, r() - 0.5, r() * 3, r() - 0.5, () => F.chunk('berg', k * 1.4, k * 0.7, k, 0, 0, 0, 0, { round: 0.15, chip: k * 0.2, wear: k * 0.05, cell: k * 0.35 })); }
}

/* ================================================================== put together */

export function buildQuayside(ctx, plan) {
  const out = [], solids = [], smoke = []; let seed = 1;
  const solid = (minX, maxX, minZ, maxZ) => solids.push({ minX, maxX, minZ, maxZ }), disc = (x, z, radius) => solids.push({ x, z, radius });
  const make = (name, build, o = {}) => { const g = structure(ctx, name, build, { seed: ++seed, ...o }); out.push(g); return g; };

  // THE RAILWAY along the back of the main quay; the shunter has just backed its train down to the crane.
  make('rails', F => { track(F, -58, -25, 41.1); }, { phys: 'ground' });
  make('train', F => { for (const [x, f] of [[-51.6, shunter], [-43.2, G => vanWagon(G)], [-35.0, G => openWagon(G, 'coal')]]) F.at(x, 0, 41.1, 0, () => f(F)); });
  solid(-58.6, -30.6, 39.7, 42.6); smoke.push({ x: -48.45, y: 4.0, z: 41.1, size: 0.5, rate: 1.1, rise: 9, life: 6, alpha: 0.4, lean: 0.8 });

  // CRANES on the north quay, either side of the windjammer's cargo.
  for (const [x, z, o] of [[-14, -73, { slew: -0.55, luff: 1.0, reach: 21, load: slingload, drop: 12, key: 'craneGreen' }], [-37, -73, { slew: 2.5, luff: 0.82, reach: 22, drop: 13, key: 'craneGrey' }]]) { make(`portal-crane@${x}`, F => F.at(x, 0, z, 0, () => portalCrane(F, o))); for (const sx of [-5, 5]) for (const sz of [-3, 3]) solid(x + sx - 1, x + sx + 1, z + sz - 0.4, z + sz + 0.4); }
  make('crane-rails', F => { for (const z of [-76, -70]) for (const d of [-0.05, 0.05]) F.span('railTop', -56, 0.5, 0, 0.03, z + d - 0.03, z + d + 0.03, 0); }, { phys: 'ground' });

  // THE TRANSIT SHED behind them.
  { let bays; make('transit-shed', (F, g) => { bays = transitShed(F, -38, -8, -91.6, -80.4, g); }); for (const b of bays) solids.push(b); for (let i = 0; i <= 5; i++) for (const z of [-91.6, -80.4]) disc(-38 + i * 6, z, 0.45); }

  // THE WINDJAMMER at the mole, bow to the pump yard.
  make('windjammer', F => F.at(33.6, WATER, -33.6, PI / 2, () => windjammer(F)));
  make('windjammer-lines', F => { for (const [a, b] of [[[36.6, 2.0, -52.6], [40.6, 0.7, -46.5]], [[37.9, 0.9, -40], [40.6, 0.7, -34.5]], [[37.8, 0.8, -20], [40.6, 0.7, -25]]]) F.rope('rope', a, b, 0.25, 0.04, 6); }, { phys: 'ambient' });

  // THE TUG in the dry dock (its keel blocks, shores and stagings with it).
  make('tug', F => dockedTug(F));

  // THE SQUARE on the terrace: the fountain, the trees round it, benches, the town's lamps, motor cars under the snow.
  make('fountain', F => F.at(34, TERRACE, 70, 0, () => fountain(F))); disc(34, 70, 4.5);
  [[24, 61], [24, 79], [44, 61], [44, 80.5], [14, 63], [14, 77], [16, 88], [32, 88.5], [84, 58], [84, 66], [88.5, 84]].forEach(([x, z], i) => { make(`tree@${x},${z}`, F => F.at(x, TERRACE, z, i * 1.3, () => { bareTree(F, 7.5 + (i * 37 % 10) * 0.28, i + 3); F.lathe('drift', [[1.1, -0.05], [0.95, 0.12], [0.5, 0.24], [0.18, 0.34]], 0, 0, 0, 16); })); disc(x, z, 0.45); });
  make('square', (F, g) => {
    for (const [x, z, a] of [[34, 63.4, 0], [27.4, 70, PI / 2], [34, 76.6, PI], [40.6, 70, -PI / 2]]) F.at(x, TERRACE, z, a, () => { bench(F); });
    for (const [x, z] of [[27, 63], [41, 63], [27, 77], [41, 77], [56, 50], [72, 50], [88, 50], [12, 58], [54, 90]]) townLamp(F, g, x, TERRACE, z);
    for (const [x, z, a] of [[60.5, 91.4, 0.04], [63.4, 91.5, -0.05], [69.5, 91.4, 0.02], [75.8, 91.5, 0.06]]) piece(F, 'car', x, TERRACE, z, a);
  });
  for (const [x, z, a] of [[34, 63.4, 0], [34, 76.6, 0]]) solid(x - 2.1, x + 2.1, z - 0.4, z + 0.4); for (const x of [27.4, 40.6]) solid(x - 0.4, x + 0.4, 67.9, 72.1);
  for (const [x, z] of [[27, 63], [41, 63], [27, 77], [41, 77], [56, 50], [72, 50], [88, 50], [12, 58], [54, 90]]) disc(x, z, 0.35); for (const x of [60.5, 63.4, 69.5, 75.8]) solid(x - 1.05, x + 1.05, 89.1, 93.8);
  // Snow shovelled into banks, off the ways.
  make('snow-banks', F => { for (const [x, z, a, b, h] of [[50, 60, 2.6, 1.6, 1.1], [18, 70, 1.3, 2.8, 1.0], [88, 74, 1.7, 3.4, 1.3], [44, 92, 4.0, 1.2, 1.0], [-58, 27, 2.0, 1.4, 0.95], [-30, 36.8, 3.4, 1.3, 0.9], [8, 42.2, 5.0, 1.2, 1.0], [30, 42, 4.0, 1.3, 1.1], [-69.4, -10, 1.6, 4.5, 1.2], [-69.6, 12, 1.4, 4, 1.0], [-50, -92, 3.6, 1.6, 1.1], [-66, -78, 2, 3, 1.1], [47, -90, 1.5, 2.6, 1.0], [80, -72, 1.2, 3.2, 1.0]]) F.heap('drift', a, b, h, x, plan.height(x, z) - 0.04, z, { seg: 22, rings: 7, lump: 0.3 }); }, { phys: null });
  for (const [x, z, a, b] of [[50, 60, 2.6, 1.6], [18, 70, 1.3, 2.8], [88, 74, 1.7, 3.4], [44, 92, 4.0, 1.2], [-58, 27, 2.0, 1.4], [-30, 36.8, 3.4, 1.3], [8, 42.2, 5.0, 1.2], [30, 42, 4.0, 1.3], [-69.4, -10, 1.6, 4.5], [-69.6, 12, 1.4, 4], [-50, -92, 3.6, 1.6], [-66, -78, 2, 3], [47, -90, 1.5, 2.6], [80, -72, 1.2, 3.2]]) solid(x - a * 0.8, x + a * 0.8, z - b * 0.8, z + b * 0.8);

  // ON THE LAND: the clock tower over the stair, warehouses behind the main quay, the church, the streets.
  make('clock-tower', F => F.at(-6, TERRACE, 60, PI, () => clockTower(F)), { phys: 'ambient' });
  make('town-near', F => { F.at(-20, TERRACE, 61, PI, () => townHouse(F, { w: 13, d: 10, floors: 3, wall: 'plasterOchre', seed: 71, near: true })); F.at(-20, TERRACE, 82, PI, () => townHouse(F, { w: 14, d: 10, floors: 4, wall: 'plasterRed', seed: 72 })); F.at(-4, TERRACE, 84, PI / 2, () => townHouse(F, { w: 13, d: 9, floors: 3, wall: 'plasterBlue', seed: 73 })); }, { phys: 'ambient' });
  make('church', F => F.at(-44, plan.landHeight(-44, 96), 90, PI, () => church(F)), { phys: 'ambient' });
  const clear = (x, z, r) => Math.hypot(x + 44, z - 108) > 24 + r && !(Math.abs(x - 40) < 6 && z > 300);
  for (const [i, a, b] of [[0, -200, -40], [1, -40, 60], [2, 60, 230]]) make(`town-${i}`, F => { for (const s of town(F, plan, { clear: (x, z, r) => x >= a && x < b && clear(x, z, r) })) smoke.push({ ...s, size: 0.5, rate: 0.35, rise: 14, life: 9, alpha: 0.2, lean: 1.0 }); }, { phys: 'ambient', shadow: false, far: true });
  make('mast', F => { const y = plan.landHeight(90, 300); F.lattice('hullPaintRed', [90, y, 300], [90, y + 62, 300], 4.5, 1.0, 16, { chord: 0.16, brace: 0.08, up: [1, 0, 0] }); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + 0.6; F.tube('rope', [90, y + 50, 300], [90 + Math.cos(a) * 30, y - 1, 300 + Math.sin(a) * 30], 0.05, 4); } }, { phys: 'ambient', shadow: false });

  // OUT IN THE ICE.
  make('lighthouse', (F, g) => F.at(107, ICE, -84, 0, () => lighthouse(F, g)), { phys: 'ambient' });
  make('buoys', F => { const r = rng(77); for (const [x, z, n, s] of [[96, -52, 'buoy', 1.2], [72, -104, 'marker', 1], [30, -108, 'buoy', 1.2], [-20, -112, 'marker', 1], [112, -20, 'marker', 1], [-60, -106, 'buoy', 1.2]]) { piece(F, n, x, ICE - 0.6, z, r() * 6, s, 'props', [(r() - 0.5) * 0.3, (r() - 0.5) * 0.3]); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + r(); F.turned(x + Math.cos(a) * 1.7, ICE + 0.12, z + Math.sin(a) * 1.7, r() - 0.5, r() * 3, r() - 0.5, () => F.chunk('ice', 1.2, 0.28, 0.9, 0, 0, 0, 0, { round: 0.12, chip: 0.15, cell: 0.4 })); } } }, { phys: 'ambient', shadow: false });
  make('pressure-ice', F => { const r = rng(913); for (let k = 0; k < 9; k++) { const x0 = -190 + r() * 380, z0 = -122 - r() * 120, a = r() * 0.8 - 0.4, L = 26 + r() * 50; for (let t = 0; t < L; t += 1.0 + r() * 1.6) { const x = x0 + Math.cos(a) * t + (r() - 0.5) * 2.4, z = z0 + Math.sin(a) * t + (r() - 0.5) * 2.4 + Math.sin(t * 0.13) * 5, q = 0.9 + r() * 1.9; F.turned(x, plan.landHeight(x, z) + q * 0.2, z, (r() - 0.5) * 1.5, r() * 3, (r() - 0.5) * 1.3, () => F.chunk(r() < 0.35 ? 'berg' : 'drift', q * 1.5, 0.35 + q * 0.12, q, 0, 0, 0, 0, { round: 0.14, chip: 0.2, cell: 0.7 })); } } }, { phys: 'ambient', shadow: false, far: true });
  make('bergs', F => { for (const [x, z, L, B, H, a, s] of [[-60, -330, 130, 58, 30, 0.15, 3], [96, -420, 70, 44, 22, -0.4, 5], [-210, -470, 90, 50, 26, 0.6, 8], [240, -300, 46, 30, 15, 0.2, 11], [14, -262, 22, 15, 9, 0.9, 13]]) F.at(x, ICE - 1, z, a, () => berg(F, L, B, H, s)); }, { phys: 'ambient', shadow: false });
  make('beset-ships', F => { F.turned(150, plan.landHeight(150, -250) - 0.4, -250, 0.07, 0.62, 0.02, () => farShip(F, 'hullFar', 62)); F.turned(-196, ICE - 0.2, -49, 0.11, PI + 0.05, 0, () => farShip(F, 'hullRust', 44)); F.turned(-330, ICE, -50, -0.09, PI - 0.05, 0, () => farShip(F, 'hullFar', 46)); }, { phys: 'ambient', shadow: false, far: true });
  make('breakwater', F => { const r = rng(0xb4ea); for (let i = 0; i < 150; i++) { const t = r(), x = 128 + t * 150, z = -38 + t * 8, o = (r() + r() - 1) * 6.5; F.chunk('rock', 2.6 + r() * 2.6, 2 + r() * 1.8, 2.6 + r() * 2.4, x, ICE + 0.3 + (1 - Math.abs(o) / 6.5) * 2.6, z + o, r() * 3, { round: 0.3, wear: 0.3, chip: 0.8, cell: 2.4 }); } F.beam('granite', [128, ICE + 4.2, -38], [278, ICE + 4.2, -30], 4.6, 1.4); F.beam('drift', [128, ICE + 5.0, -38], [278, ICE + 5.0, -30], 4.2, 0.3); F.at(280, ICE + 4.4, -30, 0, () => { F.lathe('hullPaintRed', [[2.4, 0], [1.9, 1], [1.5, 11], [2.1, 11.6], [0, 11.6]], 0, 0, 0, 18); F.lathe('pane', [[1.1, 11.6], [1.1, 13.4]], 0, 0, 0, 12); F.lathe('verdigris', [[1.4, 13.4], [0.8, 14.3], [0, 14.8]], 0, 0, 0, 14); }); }, { phys: 'ambient', shadow: false });
  make('canal-ice', F => { const r = rng(41); for (let x = -136; x > -520; x -= 17 + r() * 14) for (const z of [CANAL.minZ - 4, CANAL.maxZ + 4]) F.at(x, plan.landHeight(x, z) - 0.6, z, r() * 6, () => iceWall(F, 0.9 + r() * 0.9, Math.round(-x + z))); }, { phys: 'ambient', shadow: false, far: true });
  return { groups: out, solids, smoke };
}

/** The pump house over the well: brick on a granite plinth, tall round-headed iron windows, a slate roof with a lantern, a tapering chimney. */
export function pumpHouse(F) {
  const p = PUMP_HOUSE, w = p.maxX - p.minX, d = p.maxZ - p.minZ, cx = (p.minX + p.maxX) / 2, cz = (p.minZ + p.maxZ) / 2, H = p.top;
  F.span('brick', p.minX, p.maxX, QUAY - 0.3, H, p.minZ, p.maxZ, 0.04); F.span('granite', p.minX - 0.1, p.maxX + 0.1, QUAY - 0.3, 0.75, p.minZ - 0.1, p.maxZ + 0.1);
  F.at(cx, 0, cz, 0, () => {
    for (const [x, z, a, L, on] of [[0, d / 2, 0, w, 1], [w / 2, 0, PI / 2, d, 1], [0, -d / 2, PI, w, 1], [-w / 2, 0, -PI / 2, d, 1]]) F.at(x, 0, z, a, () => {
      const n = Math.round(L / 3.5), s = L / n; for (let i = 0; i <= n; i++) F.box('brick', 0.62, H - 1.3, 0.17, Math.max(-L / 2 + 0.31, Math.min(L / 2 - 0.31, -L / 2 + i * s)), 0.75 + (H - 1.3) / 2, 0.07);
      if (on) for (let i = 0; i < n; i++) F.window(-L / 2 + (i + 0.5) * s, 4.0, 1.7, 4.6, { arch: true, bars: [4, 7], frame: 'ironGreen' });
      F.span('granite', -L / 2 - 0.2, L / 2 + 0.2, H - 0.55, H - 0.2, -0.1, 0.32); for (let x2 = -L / 2 + 0.2; x2 < L / 2; x2 += 0.5) F.box('brick', 0.22, 0.26, 0.2, x2, H - 0.7, 0.1, 0, 0, 0, 0); F.snow(-L / 2, L / 2, 0, 0.3, H - 0.2, 0.07, { cell: 1.2, over: 0.01 }); F.icicles([-L / 2, H - 0.55, 0.32], [L / 2, H - 0.55, 0.32], 0.5, 2.4);
    });
    F.at(0, 0, 0, PI / 2, f => f.roof('slate', d, w, H, 4.2, { over: 0.45, snow: 0.26 })); for (const s of [-1, 1]) F.gableZ('brick', w, 4.1, H, s * (d / 2 - 0.22), 0.4);
    F.span('grey', -1.0, 1.0, H + 3.7, H + 5.0, -4, 4, 0.03); for (const s of [-1, 1]) for (let z = -3.4; z < 3.6; z += 1.13) for (let k = 0; k < 3; k++) F.box('timberDark', 0.16, 0.08, 0.95, s * 1.02, H + 4.1 + k * 0.28, z, 0, 0, s * 0.6, 0); F.at(0, 0, 0, PI / 2, f => f.roof('slate', 8, 2, H + 5.0, 0.7, { over: 0.2, snow: 0.18, barge: null, gutter: false, ice: 0.3, thick: 0.08 }));
  });
  // Its chimney, corbelled at the head, banded with iron.
  const x = p.minX + 2.2, z = p.minZ + 2.4, top = 23; F.span('granite', x - 1.5, x + 1.5, H - 0.5, H + 1.6, z - 1.5, z + 1.5); F.lathe('brick', [[1.25, H + 1.6], [1.18, H + 2.0], [0.86, top - 1.2], [0.98, top - 0.9], [1.1, top - 0.55], [1.1, top - 0.2], [0.9, top], [0.62, top], [0.6, top - 1]], x, 0, z, 24); for (let y = H + 3.5; y < top - 1.5; y += 2.4) F.ring('darkSteel', 1.24 - (y - H - 1.6) / (top - H) * 0.36, 0.035, x, y, z, PI / 2, 0, 24, 5); F.lathe('drift', [[0.62, top - 0.02], [0.72, top + 0.12], [0.9, top + 0.12], [1.02, top - 0.04]], x, 0, z, 20);
  // A bench of tools by its door side, a wall lamp over it.
  F.at(p.minX + 11, 0, p.maxZ, 0, () => { F.box('ironGreen', 2.0, 2.9, 0.14, 0.9, 2.2, 0.22); });
}

/** The dock's altars: the stepped sides the shores stand on. Inside the walls, under the quay's edge, clear of the floor a walker uses. */
export function dockAltars(F) {
  const r = DOCK_PIT; for (const [y0, y1, t] of [[DOCK, DOCK + 0.55, 0.62], [DOCK + 0.55, DOCK + 1.1, 0.34]]) F.span('ashlar', r.minX + 6.32, r.maxX - 0.3, y0, y1, r.minZ + 0.3, r.minZ + 0.3 + t);
  F.span('darkSteel', r.maxX - 1.15, r.maxX - 0.35, DOCK - 0.02, DOCK + 0.02, r.minZ + 0.4, r.maxZ - 0.4);
}
