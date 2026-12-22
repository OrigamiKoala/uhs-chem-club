/**
 * thornmere/works/yards.js — The six yards of the tar works, one beside each station's mound, in the order the tar goes through them:
 *
 *   pans     pitch from the tapped stump is boiled down in two long iron pans over brick fires, and cast into blocks
 *   engine   the still's engine house, in brick: a boiler, and a beam engine that turns a flywheel; walked into
 *   quay     where casks and crates come and go: a derrick, an open shed, a barge lying alongside
 *   kilns    two beehive kilns that bake wood without air, their flues led underground to one chimney; stacked wood, charcoal
 *   store    a long timber hall of racked casks, with a cooper's corner and a loading door over the lake; walked into
 *   plates   armour plates lifted by a travelling gantry, racked on edge, stacked flat, cut on a table
 *
 * A yard's frame has +z toward its mound (`site-plan.js` `YARDS`). The strip from z 6.4 to the mound is the way round and stays clear.
 */

import * as THREE from 'three';
import { yardOf, HALLS } from '../site-plan.js';
import { roughLathe } from '../../ember/kit.js';
import { Piece, worksKit, jit, TAU } from './kit.js';

const start = (w, id, name) => { const q = yardOf(id); return { P: new Piece(w, name, { x: q.x, z: q.z, yaw: q.yaw, y: q.top }), K: worksKit(w), M: w.M }; };
const FLAT = [Math.PI / 2, 0, 0];

/* ------------------------------------------------------------------ the pitch pans */

export function buildPans(w) {
  const { P, K, M } = start(w, 'pans', 'pitch-pans'); const { g, d } = P;
  for (const s of [-1, 1]) {
    const x = s * 3.7, z0 = -5.4, z1 = 2.6, L = z1 - z0, mid = (z0 + z1) / 2;
    // A brick hearth as long as the pan, a fire mouth at its near end and a flue at its far end.
    K.box(g, [2.5, 0.78, L], M.brickwork, [x, 0.39, mid]);
    K.box(g, [2.7, 0.14, L + 0.2], M.concrete, [x, 0.07, mid]);
    K.board(g, [0.9, 0.5, 0.06], M.darkSteel, [x, 0.42, z1 + 0.03]); K.board(d, [0.56, 0.14, 0.03], M.ember, [x, 0.27, z1 + 0.07], null, false);
    for (const e of [-0.3, 0.3]) K.board(d, [0.05, 0.4, 0.05], M.rusted, [x + e, 0.45, z1 + 0.08], null, false);
    // The pan: riveted iron, its sides leaning out, the pitch lying in it a hand below the lip.
    for (const e of [-1, 1]) K.board(g, [0.05, 0.46, L - 0.1], M.rusted, [x + e * 1.2, 1.0, mid], [0, 0, -e * 0.16]);
    for (const e of [-1, 1]) K.board(g, [2.44, 0.44, 0.05], M.rusted, [x, 0.99, mid + e * (L / 2 - 0.06)]);
    K.board(g, [2.34, 0.05, L - 0.2], M.pitch, [x, 1.06, mid], null, false);
    for (let i = 0; i < 9; i++) K.board(d, [0.07, 0.44, 0.07], M.darkSteel, [x + s * 1.29, 1.0, z0 + 0.5 + i * 0.88], null, false);
    // Froth gathered at the far end, and the paddles that push it there.
    for (let i = 0; i < 7; i++) K.disc(d, [0.1 + jit(i, s) * 0.1, 0.16 + jit(i, s) * 0.12, 0.05, 8], M.timber, [x + (jit(i, 3 + s) - 0.5) * 1.9, 1.1, z0 + 0.35 + jit(i, 5 + s) * 1.1]);
    P.block(x - 1.35, x + 1.35, z0 - 0.1, z1 + 0.15, 0.45);
  }
  // The left pan is roofed: posts, trusses and sheets, a copper hood drawing its fumes to an iron chimney.
  for (const z of [-5.6, -1.4, 2.8]) for (const x of [-5.5, -1.9]) { K.box(g, [0.2, 3.5, 0.2], M.timberDark, [x, 1.75, z]); P.stop(x, z, 0.3); }
  for (const z of [-5.6, -1.4, 2.8]) K.truss(g, z, 3.6, 3.5, 1.1, M.timberDark, 0.16, -3.7);
  for (const x of [-5.5, -1.9]) K.spar(g, [x, 3.6, -5.9], [x, 3.6, 3.1], [0.16, 0.16], M.timber);
  K.roof(g, { w: 3.6, z0: -6.1, z1: 3.3, eave: 3.68, rise: 1.1, over: 0.55, pitch: 0.94, thick: 0.03, seed: 3, gone: 0.05, cx: -3.7, cap: M.rusted }, [M.sheet, M.sheet, M.rusted]);
  K.disc(g, [0.3, 0.95, 0.7, 4], M.copper, [-3.7, 2.75, -4.4], [0, Math.PI / 4, 0], true);
  K.run(g, [[-3.7, 3.05, -4.4], [-3.7, 3.32, -4.4], [-3.7, 3.32, -7.4]], 0.17, M.copper, { every: 1.4 });
  K.cyl(g, [0.3, 0.36, 10.5, 14], M.darkSteel, [-3.7, 5.1, -7.6]); K.disc(g, [0.44, 0.3, 0.22, 14], M.rusted, [-3.7, 10.4, -7.6]);
  for (const y of [2.6, 5.4, 8.2]) K.disc(g, [0.37, 0.37, 0.12, 14], M.rusted, [-3.7, y, -7.6]);
  for (const [x, z] of [[-6.3, -5.6], [-1.2, -8.4], [-5.8, -9.4]]) { K.bar(g, [-3.7, 8.2, -7.6], [x, P.ground(x, z), z], 0.018, M.darkSteel, { seg: 5 }); P.bar([x, z], [x + (-3.7 - x) * 0.3, z + (-7.6 - z) * 0.3], 0.3); }
  P.stop(-3.7, -7.6, 0.5);
  // The right pan is open, and skimmed by a carriage that runs on its two edges.
  for (const e of [-1, 1]) { K.board(g, [0.07, 0.07, 8.2], M.steel, [3.7 + e * 1.36, 1.27, -1.4]); for (const z of [-3.4, -2.2]) K.disc(g, [0.16, 0.16, 0.07, 12], M.darkSteel, [3.7 + e * 1.36, 1.46, z], [0, 0, Math.PI / 2]); K.spar(g, [3.7 + e * 1.36, 1.5, -3.4], [3.7 + e * 1.36, 1.5, -2.2], [0.1, 0.12], M.timber); K.spar(g, [3.7 + e * 1.36, 1.5, -2.8], [3.7 + e * 1.36, 2.5, -2.8], [0.1, 0.1], M.timber); }
  K.spar(g, [2.2, 2.5, -2.8], [5.2, 2.5, -2.8], [0.14, 0.16], M.timber); K.spar(g, [2.4, 1.56, -3.4], [5.0, 1.56, -3.4], [0.1, 0.1], M.timber);
  for (const x of [2.9, 3.7, 4.5]) { K.bar(g, [x, 2.45, -2.8], [x, 1.3, -3.2], 0.03, M.darkSteel); K.board(g, [0.7, 0.3, 0.04], M.timberDark, [x, 1.2, -3.24], [0.3, 0, 0]); }
  // Raw pitch comes from the stump down a wooden launder on trestles, a spout to each pan.
  for (const z of [5.2, 2.0, -1.2]) { for (const e of [-0.42, 0.42]) K.spar(g, [e * 1.5, 0, z], [e * 0.5, 2.6, z], [0.12, 0.12], M.timberDark); K.board(g, [0.9, 0.12, 0.12], M.timberDark, [0, 2.62, z]); P.stop(0, z, 0.72); }
  K.board(g, [0.62, 0.05, 8.2], M.timber, [0, 2.7, 1.6]); for (const e of [-1, 1]) K.board(g, [0.05, 0.3, 8.2], M.timber, [e * 0.31, 2.85, 1.6]); K.board(g, [0.56, 0.03, 8.1], M.pitch, [0, 2.76, 1.6], null, false);
  for (const s of [-1, 1]) K.spar(g, [s * 0.3, 2.74, -1.9], [s * 2.7, 2.3, -1.9], [0.24, 0.1], M.timber);
  // Moulds in rows at the back, and the blocks knocked out of them.
  for (let i = 0; i < 6; i++) { const x = -0.9 + (i % 3) * 0.86, z = -4.9 - Math.floor(i / 3) * 1.15; K.board(g, [0.74, 0.3, 1.0], M.rusted, [x, 0.15, z]); K.board(d, [0.62, 0.02, 0.88], M.pitch, [x, 0.31, z], null, false); }
  P.block(-1.35, 1.25, -6.6, -4.4, 0.4);
  for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - j; i++) K.box(g, [0.78, 0.3, 0.56], M.pitch, [1.4 + i * 0.86 + j * 0.43, 0.16 + j * 0.31, -7.6], [0, (jit(i, j + 2) - 0.5) * 0.1, 0]);
  P.block(0.9, 5.4, -8.0, -7.2, 0.4);
  // Tar oil from the kilns comes in over the bridge, to thin the left pan.
  K.run(g, [[-7.1, 2.42, -9.2], [-4.7, 2.42, -9.2], [-4.7, 2.42, -6.3], [-4.7, 0.5, -6.3], [-4.7, 0.5, -5.4]], 0.11, M.copper, { every: 2.2 }); P.stop(-4.7, -6.3, 0.35);
  // Tools leaning where they were left.
  // Their feet stand on the hearth's kerb side, their handles rest on the pan's lip (1.27 m up) and reach over it.
  for (const [x, z, a] of [[-1.72, 1.5, -0.66], [-1.78, 0.95, -0.6], [1.72, 1.6, 0.6]]) { const t = Math.atan2(a, 1.27); K.bar(d, [x + a * 0.05, 0.08, z], [x + a * 1.38, 1.75, z], 0.02, M.timber); K.board(d, [0.03, 0.3, 0.24], M.darkSteel, [x + a * 0.08, 0.14, z], [0, 0, -t], false); }
  for (const [x, z] of [[5.7, 3.9], [5.0, 4.5], [-5.8, 4.3]]) { K.cask(g, [x, 0.49, z]); P.stop(x, z, 0.45); }
  K.lamp(g, -3.7, 2.6, 0.6, { intensity: 7, distance: 13 }); K.lantern(d, [3.7, 2.28, -2.8], 0.1); K.lantern(d, [0, 2.4, 5.2], 0.1);
  return P;
}

/* ------------------------------------------------------------------ the engine house */

export function buildEngineHouse(w) {
  const { P, K, M } = start(w, 'engine', 'engine-house'); const { g, d } = P;
  const [x0, x1, z0, z1, H] = HALLS.engine; const W = x1 - x0, D = z1 - z0, cz = (z0 + z1) / 2, t = 0.5, rise = 2.8;
  // Four brick walls with real openings, on a stone footing; the front gable has the doorway and a louvred eye over it.
  K.wall(g, { w: W, h: H, rise, t, door: [-2.2, 2.2, 4.1], holes: [[-0.85, 0.85, 5.75, 7.2]] }, M.brickwork, [0, 0, z1 - t / 2]);
  K.wall(g, { w: W, h: H, rise, t, holes: [[1.0, 2.5, 2.4, 4.7], [3.6, 5.1, 2.4, 4.7]] }, M.brickwork, [0, 0, z0 + t / 2]);
  const bays = [[-4.6, -3.0], [-0.8, 0.8], [3.0, 4.6]];
  for (const s of [-1, 1]) {
    K.wall(g, { w: D - 2 * t, h: H, t, holes: bays.map(([a, b]) => [a, b, 1.7, 4.5]) }, M.brickwork, [s * (x1 - t / 2), 0, cz], Math.PI / 2);
    // Piers between the windows, a stone sill under each, iron glazing bars and dark old glass.
    for (const z of [-5.4, -1.9, 1.9, 5.4]) K.box(g, [0.3, H - 0.3, 0.7], M.brickwork, [s * (x1 + 0.14), (H - 0.3) / 2, cz + z]);
    for (const [a, b] of bays) { const z = cz + (a + b) / 2; K.box(g, [0.3, 0.16, b - a + 0.3], M.concrete, [s * (x1 + 0.06), 1.62, z]); K.board(g, [0.02, 2.9, b - a], M.glassDark, [s * (x1 - t / 2 + 0.012), 3.12, z], null, false); K.board(g, [0.01, 2.9, b - a], M.daylit, [s * (x1 - t / 2 - 0.012), 3.12, z], null, false); for (const e of [-0.27, 0.27]) K.board(d, [0.06, 2.8, 0.05], M.darkSteel, [s * (x1 - t / 2), 3.05, z + e], null, false); for (const y of [2.3, 2.95, 3.6]) K.board(d, [0.06, 0.05, b - a], M.darkSteel, [s * (x1 - t / 2), y, z], null, false); }
  }
  for (const x of [1.75, 4.35]) { K.board(g, [1.5, 2.5, 0.02], M.glassDark, [x, 3.6, z0 + t / 2 - 0.012], null, false); K.board(g, [1.5, 2.5, 0.01], M.daylit, [x, 3.6, z0 + t / 2 + 0.012], null, false); for (const e of [-0.25, 0.25]) K.board(d, [0.05, 2.4, 0.07], M.darkSteel, [x + e, 3.6, z0 + t / 2], null, false); for (const y of [3.0, 3.6, 4.2]) K.board(d, [1.5, 0.05, 0.07], M.darkSteel, [x, y, z0 + t / 2], null, false); K.box(g, [1.8, 0.16, 0.3], M.concrete, [x, 2.32, z0 - 0.06]); }
  for (let i = 0; i < 6; i++) K.board(g, [1.66, 0.05, 0.3], M.timberDark, [0, 5.9 + i * 0.22, z1 - t / 2], [0.6, 0, 0], false);
  K.box(g, [W + 0.5, 0.32, 0.24], M.concrete, [0, 0.1, z0 - 0.1]); for (const s of [-1, 1]) { K.box(g, [0.24, 0.32, D + 0.2], M.concrete, [s * (x1 + 0.1), 0.1, cz]); K.box(g, [4.6, 0.32, 0.24], M.concrete, [s * 4.6, 0.1, z1 + 0.1]); }
  K.box(g, [5.2, 0.42, 0.74], M.timberDark, [0, 4.3, z1 - t / 2]);
  // A floor of bricks on edge, worn down the middle.
  K.box(g, [W - 2 * t, 0.1, D - 2 * t + 0.5], M.brickwork, [0, -0.02, cz + 0.25], null, false);
  // Two plank doors on a rail, slid back.
  K.box(g, [9.6, 0.1, 0.1], M.darkSteel, [0, 4.42, z1 + 0.22]);
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) K.board(g, [0.44, 3.95, 0.06], i % 2 ? M.timber : M.timberDark, [s * (2.5 + i * 0.455), 2.12, z1 + 0.2]); for (const y of [0.6, 3.5]) K.board(g, [2.3, 0.16, 0.05], M.darkSteel, [s * 3.41, y, z1 + 0.26]); K.spar(g, [s * 2.45, 0.7, z1 + 0.26], [s * 4.35, 3.4, z1 + 0.26], [0.14, 0.05], M.timberDark, false); }
  // Trusses and a sheet roof with a louvred ridge.
  for (const z of [-6.0, -3.2, -0.4, 2.4]) K.truss(g, z, W - 2 * t, H - 0.1, rise * 0.92, M.timberDark, 0.22);
  for (const s of [-1, 1]) for (const f of [0.34, 0.7]) K.spar(g, [s * W / 2 * (1 - f), H + rise * f - 0.1, z0 + t], [s * W / 2 * (1 - f), H + rise * f - 0.1, z1 - t], [0.12, 0.14], M.timber, false);
  K.roof(g, { w: W, z0: z0 - 0.35, z1: z1 + 0.35, eave: H, rise, over: 0.55, pitch: 0.96, thick: 0.035, seed: 11, cap: M.rusted }, [M.sheet, M.sheet, M.sheet, M.rusted]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) K.board(g, [0.3, 0.04, 5.4], M.timberDark, [s * 0.72, H + rise - 0.1 + i * 0.2, -1.8], [0, 0, -s * 0.7]);
  for (const z of [-4.5, -1.8, 0.9]) for (const s of [-1, 1]) K.board(g, [0.1, 1.05, 0.1], M.timberDark, [s * 0.66, H + rise + 0.2, z]);
  K.roof(g, { w: 1.5, z0: -4.8, z1: 1.2, eave: H + rise + 0.72, rise: 0.42, over: 0.32, pitch: 1.0, thick: 0.03, seed: 12, cap: M.rusted }, [M.sheet]);
  P.bar([x0 + 0.25, z1 - 0.25], [-2.5, z1 - 0.25], 0.42).bar([2.5, z1 - 0.25], [x1 - 0.25, z1 - 0.25], 0.42).bar([x0 + 0.25, z0 + 0.25], [x1 - 0.25, z0 + 0.25], 0.42).bar([x0 + 0.2, z0 + 0.25], [x0 + 0.2, z1 - 0.25], 0.48).bar([x1 - 0.2, z0 + 0.25], [x1 - 0.2, z1 - 0.25], 0.48);

  // The boiler: an iron drum half sunk in its brick setting, fire doors in front, a dome on top, its flue out through the back wall.
  const bx = -4.25;
  K.box(g, [2.9, 1.7, 6.3], M.brickwork, [bx, 0.85, -3.7]); K.cyl(g, [1.18, 1.18, 6.2, 24], M.rusted, [bx, 1.95, -3.7], FLAT);
  for (const z of [-6.0, -4.5, -3.0, -1.5]) K.disc(g, [1.21, 1.21, 0.12, 24], M.darkSteel, [bx, 1.95, z], FLAT);
  K.box(g, [2.7, 2.5, 0.14], M.darkSteel, [bx, 1.5, -0.5]);
  for (const s of [-1, 1]) { K.box(g, [0.82, 0.66, 0.1], M.rusted, [bx + s * 0.62, 0.86, -0.39]); K.board(g, [0.62, 0.13, 0.03], M.ember, [bx + s * 0.62, 0.42, -0.41], null, false); K.board(d, [0.3, 0.05, 0.06], M.steel, [bx + s * 0.62, 0.9, -0.31], null, false); for (const y of [0.64, 1.08]) K.board(d, [0.86, 0.05, 0.05], M.darkSteel, [bx + s * 0.62, y, -0.33], null, false); }
  K.disc(d, [0.36, 0.36, 0.08, 18], M.rusted, [bx, 2.15, -0.4], FLAT); for (let i = 0; i < 10; i++) K.disc(d, [0.03, 0.03, 0.05, 6], M.steel, [bx + Math.sin(i / 10 * TAU) * 0.3, 2.15 + Math.cos(i / 10 * TAU) * 0.3, -0.35], FLAT);
  K.gauge(d, [bx - 0.75, 2.35, -0.42], 0, 0.14); K.gauge(d, [bx + 0.75, 2.35, -0.42], 0, 0.14); K.bar(d, [bx + 0.98, 1.6, -0.36], [bx + 0.98, 2.3, -0.36], 0.03, M.glass, { seg: 6 });
  K.cyl(g, [0.42, 0.42, 0.8, 16], M.copper, [bx, 3.4, -3.0]); K.disc(g, [0.18, 0.42, 0.24, 16], M.copper, [bx, 3.92, -3.0]);
  K.run(g, [[bx, 3.95, -3.0], [bx, 4.75, -3.0], [bx, 4.75, -6.75], [1.9, 4.75, -6.75], [1.9, 2.1, -6.75], [2.75, 2.1, -6.3]], 0.12, M.copper, { every: 2.4 });
  K.valve(d, [bx, 4.75, -4.9], 0.12, [1, 0, 0]); K.valve(d, [1.9, 3.1, -6.75], 0.12, [0, 0, 1]); K.run(g, [[bx + 0.8, 3.0, -5.2], [bx + 0.8, 3.7, -5.2], [bx + 0.8, 3.7, z0 + 0.6]], 0.05, M.darkSteel);
  K.box(g, [1.3, 1.5, 3.6], M.brickwork, [bx, 0.55, -8.4]);
  P.block(bx - 1.5, bx + 1.5, -7.2, -0.35, 0.45);
  // The chimney, on its own footing in the lake.
  K.box(g, [3.2, 5.0, 3.2], M.brickwork, [bx, -0.1, -11.4]); K.box(g, [3.5, 0.3, 3.5], M.concrete, [bx, 2.5, -11.4]);
  K.cyl(g, [0.86, 1.38, 21, 22], M.brickwork, [bx, 13.1, -11.4]); K.disc(g, [1.16, 0.9, 0.5, 22], M.brickwork, [bx, 23.7, -11.4], null, true); K.disc(g, [1.0, 1.16, 0.3, 22], M.concrete, [bx, 24.05, -11.4]);
  for (let i = 0; i < 6; i++) { const y = 5 + i * 3.1, r = 1.38 - (0.52 * (y - 2.6)) / 21; K.disc(g, [r + 0.03, r + 0.045, 0.12, 22], M.darkSteel, [bx, y, -11.4]); }
  K.ladder(d, [bx, 2.7, -9.98], 8, 0); P.stop(bx, -10.3, 1.0).stop(bx, -9.0, 0.9);

  K.run(g, [[3.05, 3.05, z0 + 0.3], [3.05, 3.05, -9.3]], 0.2, M.steel, { every: 1.2 });
  // The beam engine: steam lifts the piston at the back, the beam rocks on its column, and the rod at the front turns the crank.
  const ex = 3.2, pz = -2.9, py = 4.2, arm = 2.7, rod = 2.6, throwR = 0.5, cy = 1.62;
  K.box(g, [2.9, 0.34, 8.2], M.concrete, [ex + 0.35, 0.17, -2.7]);
  K.cyl(g, [0.56, 0.56, 1.9, 22], M.steel, [ex, 1.4, pz - arm]); for (const y of [0.45, 2.36]) { K.disc(g, [0.72, 0.72, 0.12, 22], M.darkSteel, [ex, y, pz - arm]); for (let i = 0; i < 10; i++) K.disc(d, [0.035, 0.035, 0.08, 6], M.steel, [ex + Math.sin(i / 10 * TAU) * 0.64, y + 0.09, pz - arm + Math.cos(i / 10 * TAU) * 0.64]); }
  K.disc(g, [0.14, 0.2, 0.24, 12], M.brass, [ex, 2.54, pz - arm]); K.box(g, [0.34, 1.3, 0.3], M.darkSteel, [ex - 0.7, 1.35, pz - arm + 0.1]);
  for (const sx of [-1, 1]) { for (const sz of [-1, 1]) K.spar(g, [ex + sx * 0.42, 0.34, pz + sz * 0.85], [ex + sx * 0.36, py - 0.2, pz + sz * 0.16], [0.18, 0.2], M.darkSteel); K.box(g, [0.24, 0.34, 0.56], M.darkSteel, [ex + sx * 0.36, py, pz]); }
  for (const y of [1.5, 2.8]) K.board(g, [0.96, 0.1, 0.1], M.darkSteel, [ex, y, pz]);
  const beam = P.mover('engine-beam', [ex, py, pz]);
  for (const s of [-1, 1]) { K.box(beam, [0.16, 0.5, arm * 0.62], M.rusted, [0, 0, s * arm * 0.31]); K.box(beam, [0.14, 0.32, arm * 0.44], M.rusted, [0, 0, s * arm * 0.78]); }
  K.disc(beam, [0.3, 0.3, 0.3, 16], M.steel, [0, 0, 0], [0, 0, Math.PI / 2]); K.bar(beam, [-0.5, 0, 0], [0.5, 0, 0], 0.09, M.steel, { seg: 10 });
  const rods = [P.mover('engine-piston-rod', [ex, 0, pz - arm]), P.mover('engine-connecting-rod', [ex, cy, pz + arm])];
  K.bar(rods[0], [0, -0.85, 0], [0, 0.85, 0], 0.055, M.steel, { seg: 10 }); K.disc(rods[0], [0.12, 0.12, 0.22, 10], M.brass, [0, 0.85, 0], [0, 0, Math.PI / 2]);
  K.bar(rods[1], [0, 0, 0], [0, rod, 0], 0.07, M.steel, { seg: 10 }); for (const y of [0, rod]) K.disc(rods[1], [0.14, 0.14, 0.22, 10], M.brass, [0, y, 0], [0, 0, Math.PI / 2]);
  const wheel = P.mover('engine-flywheel', [ex, cy, pz + arm]); const wx = 1.0;
  K.turned(wheel, [[1.22, -0.09], [1.42, -0.1], [1.42, 0.1], [1.22, 0.09], [1.22, -0.09]], M.darkSteel, [wx, 0, 0], 48).rotation.z = Math.PI / 2; K.disc(wheel, [0.26, 0.26, 0.34, 14], M.darkSteel, [wx, 0, 0], [0, 0, Math.PI / 2]);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; K.spar(wheel, [wx, Math.sin(a) * 0.2, Math.cos(a) * 0.2], [wx, Math.sin(a) * 1.28, Math.cos(a) * 1.28], [0.1, 0.1], M.darkSteel); }
  K.bar(wheel, [0.2, 0, 0], [1.75, 0, 0], 0.08, M.steel, { seg: 10 }); K.box(wheel, [0.12, 0.2, throwR + 0.3], M.steel, [0.24, 0, throwR / 2]); K.bar(wheel, [-0.12, 0, throwR], [0.24, 0, throwR], 0.07, M.brass, { seg: 8 });
  for (const x of [0.6, 1.55]) { K.box(g, [0.24, cy - 0.44, 0.7], M.darkSteel, [ex + x, 0.34 + (cy - 0.44) / 2, pz + arm]); K.disc(g, [0.17, 0.17, 0.2, 14], M.brass, [ex + x, cy, pz + arm], [0, 0, Math.PI / 2]); }
  P.animate = time => {
    const a = time * 1.5, py2 = cy + Math.sin(a) * throwR, dz = Math.cos(a) * throwR; const end = py2 + Math.sqrt(rod * rod - dz * dz); const tilt = Math.asin(Math.max(-0.4, Math.min(0.4, (end - py) / arm)));
    beam.rotation.x = -tilt; wheel.rotation.x = -a; rods[1].position.set(ex, py2, pz + arm + dz); rods[1].rotation.x = Math.atan2(-dz, end - py2); rods[0].position.y = py - Math.sin(tilt) * arm - 0.87;
  };
  P.animate(0.6);
  P.block(1.75, 5.15, -6.95, 1.5, 0.4);
  K.rail(d, [[1.75, 0, -6.6], [1.75, 0, 1.45], [5.2, 0, 1.45]], { h: 1.0, every: 1.6 });
  K.bar(d, [2.2, 0.34, -1.2], [2.2, 2.1, -1.2], 0.03, M.steel); for (const s of [-1, 1]) { K.bar(d, [2.2, 2.05, -1.2], [2.2 + s * 0.3, 1.75, -1.2], 0.014, M.steel); K.add(d, new THREE.SphereGeometry(0.075, 10, 8), M.brass, [2.2 + s * 0.31, 1.72, -1.2], null, false); }

  // The gauge board, the bench, the wood for the fire, a chain hoist.
  K.box(g, [1.7, 1.2, 0.07], M.timberDark, [-0.6, 1.75, -6.6]); for (const s of [-1, 1]) K.board(g, [0.09, 2.3, 0.09], M.timberDark, [-0.6 + s * 0.8, 1.15, -6.68]); for (let i = 0; i < 6; i++) K.gauge(d, [-1.1 + (i % 3) * 0.5, 2.05 - Math.floor(i / 3) * 0.5, -6.56], 0, 0.15); P.block(-1.5, 0.3, -6.9, -6.4, 0.3);
  K.box(g, [0.95, 0.1, 2.3], M.timber, [5.4, 0.92, 3.2]); for (const z of [2.2, 4.2]) for (const x of [5.05, 5.75]) K.board(g, [0.11, 0.88, 0.11], M.timberDark, [x, 0.44, z]); K.board(g, [0.8, 0.04, 2.0], M.timberDark, [5.4, 0.3, 3.2]); P.block(4.85, 5.95, 2.0, 4.4, 0.4);
  K.box(d, [0.16, 0.2, 0.3], M.darkSteel, [5.05, 1.08, 2.6], null, false); K.bar(d, [4.86, 1.14, 2.6], [5.12, 1.14, 2.6], 0.018, M.steel); for (const [x, z, a] of [[5.3, 3.2, 0.3], [5.42, 3.45, -0.2], [5.6, 3.9, 1.1]]) { K.bar(d, [x, 0.99, z], [x + Math.cos(a) * 0.34, 0.99, z + Math.sin(a) * 0.34], 0.014, M.steel); K.board(d, [0.05, 0.03, 0.08], M.darkSteel, [x, 0.99, z], [0, -a, 0], false); } K.disc(d, [0.07, 0.09, 0.2, 10], M.copper, [5.7, 1.07, 2.4]); K.crate(d, [0.6, 0.4, 0.7], [5.4, 0.32, 3.7]);
  K.logs(g, [-4.6, 0, 2.7], 8, 5, 1.3, 0.16, 5); P.block(-6.0, -3.2, 2.0, 3.4, 0.4); K.cask(g, [-5.6, 0.49, 4.2]); P.stop(-5.6, 4.2, 0.45);
  K.box(g, [0.3, 0.4, 0.3], M.darkSteel, [-1.6, 5.2, 2.4]); for (const e of [-0.06, 0.06]) K.bar(d, [-1.6 + e, 5.0, 2.4], [-1.6 + e, 2.7, 2.4], 0.012, M.steel, { seg: 4 }); K.add(d, new THREE.TorusGeometry(0.1, 0.025, 6, 12, 4.4), M.rusted, [-1.6, 2.56, 2.4], [0, 0, -0.6], false);
  K.coil(d, [4.0, 0, 4.1]); K.bar(d, [-2.55, 0, -0.2], [-2.7, 1.7, -0.62], 0.02, M.steel); K.board(d, [0.26, 0.32, 0.04], M.darkSteel, [-2.54, 0.16, -0.17], [0.2, 0, 0], false);
  K.lamp(g, 0, 4.5, 2.4, { intensity: 10, distance: 15 }); K.lamp(g, -1.5, 4.5, -3.2, { intensity: 10, distance: 14 }); K.lamp(g, 5.0, 4.5, -3.2, { intensity: 8, distance: 13 }); K.lantern(d, [-2.75, 3.4, z1 + 0.42], 0.1); K.lantern(d, [2.75, 3.4, z1 + 0.42], 0.1);
  for (const [x, z] of [[-5.9, 6.0], [-5.1, 6.1], [5.8, 6.0]]) { K.cask(g, [x, 0.49, z]); P.stop(x, z, 0.45); }
  return P;
}

/* ------------------------------------------------------------------ the quay */

export function buildQuay(w) {
  const { P, K, M } = start(w, 'quay', 'quay'); const { g, d } = P; const tar = -0.35 - P.g.position.y;
  // The edge: a heavy kerb on piles driven along the shelf's lip, iron bollards, rubbing timbers down to the tar.
  K.box(g, [16.6, 0.34, 0.42], M.timberDark, [0, 0.12, -8.7]);
  for (let i = 0; i < 9; i++) { const x = -8 + i * 2; K.disc(g, [0.2, 0.24, 3.6, 10], i % 2 ? M.timber : M.timberDark, [x, -1.55, -9.1 - jit(i) * 0.05], [0.03, 0, 0], true); }
  for (const x of [-7, -2.4, 2.4, 7]) { K.disc(g, [0.2, 0.16, 0.5, 12], M.darkSteel, [x, 0.25, -8.05]); K.disc(g, [0.14, 0.27, 0.1, 12], M.darkSteel, [x, 0.54, -8.05]); P.stop(x, -8.05, 0.32); }
  P.bar([-8.4, -8.75], [8.4, -8.75], 0.36);
  // The derrick: a mast stepped in an iron drum, a long jib out over the barge, a geared winch and a box of stones to balance it.
  const m = [-5.0, -5.2], tip = [0.6, 8.0, -13.2];
  K.disc(g, [1.15, 1.25, 0.5, 20], M.concrete, [m[0], 0.25, m[1]], null, true); K.disc(g, [0.9, 0.95, 0.44, 20], M.darkSteel, [m[0], 0.7, m[1]], null, true);
  K.cyl(g, [0.2, 0.3, 8.4, 12], M.timber, [m[0], 5.0, m[1]]); for (const y of [1.4, 4.4, 8.7]) K.disc(g, [0.33, 0.33, 0.2, 12], M.darkSteel, [m[0], y, m[1]]);
  const dir = [tip[0] - m[0], tip[2] - m[1]], L = Math.hypot(...dir), u = [dir[0] / L, dir[1] / L], root = [m[0] + u[0] * 0.5, 1.7, m[1] + u[1] * 0.5];
  for (const s of [-1, 1]) K.spar(g, [root[0] - u[1] * s * 0.34, root[1], root[2] + u[0] * s * 0.34], [tip[0] - u[1] * s * 0.08, tip[1], tip[2] + u[0] * s * 0.08], [0.16, 0.16], M.timberDark);
  for (let i = 1; i < 7; i++) { const f = i / 7.4, q = [0, 1, 2].map(j => root[j] + (tip[j] - root[j]) * f), h = 0.34 - 0.26 * f; K.spar(g, [q[0] - u[1] * h, q[1], q[2] + u[0] * h], [q[0] + u[1] * h, q[1], q[2] - u[0] * h], [0.08, 0.08], M.darkSteel, false); }
  for (const s of [-1, 1]) K.bar(g, [m[0] - u[1] * s * 0.2, 8.8, m[1] + u[0] * s * 0.2], tip, 0.03, M.darkSteel);
  K.disc(g, [0.26, 0.26, 0.12, 14], M.rusted, tip, [Math.PI / 2, 0, Math.atan2(-u[1], u[0])]); K.bar(g, tip, [tip[0], 2.0, tip[2]], 0.022, M.darkSteel, { seg: 4 }); K.disc(g, [0.12, 0.16, 0.3, 10], M.rusted, [tip[0], 1.9, tip[2]]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.4, x = tip[0] + Math.sin(a) * 0.42, z = tip[2] + Math.cos(a) * 0.42; K.cask(g, [x, 0.62, z]); K.bar(g, [tip[0], 1.75, tip[2]], [x, 1.1, z], 0.014, M.darkSteel, { seg: 4 }); }
  const back = [m[0] - u[0] * 2.1, m[1] - u[1] * 2.1]; K.spar(g, [m[0], 1.5, m[1]], [back[0], 1.5, back[1]], [0.3, 0.3], M.timberDark); K.crate(g, [1.3, 1.0, 1.3], [back[0], 1.0, back[1]], Math.atan2(u[0], u[1])); K.spar(g, [m[0], 8.7, m[1]], [back[0], 2.0, back[1]], [0.08, 0.08], M.darkSteel, false);
  K.disc(g, [0.2, 0.2, 0.7, 12], M.timber, [m[0] + 0.5, 1.9, m[1] + 0.35], [0, 0, Math.PI / 2]); K.disc(d, [0.42, 0.42, 0.07, 22], M.rusted, [m[0] + 0.9, 1.9, m[1] + 0.35], [0, 0, Math.PI / 2]); K.disc(d, [0.13, 0.13, 0.09, 12], M.rusted, [m[0] + 0.92, 1.42, m[1] + 0.42], [0, 0, Math.PI / 2]); K.bar(d, [m[0] + 0.95, 1.42, m[1] + 0.42], [m[0] + 1.25, 1.42, m[1] + 0.42], 0.02, M.steel); K.bar(d, [m[0] + 1.2, 1.42, m[1] + 0.42], [m[0] + 1.2, 1.12, m[1] + 0.52], 0.018, M.steel);
  P.stop(m[0], m[1], 1.45).stop(back[0], back[1], 1.05).stop((m[0] + back[0]) / 2, (m[1] + back[1]) / 2, 0.8);
  K.boards(g, [2.0, 8.2, -6.0, 2.1], [M.timber, M.timberDark]);
  // The open shed: six posts, a sheet roof falling one way, casks two high and crates under it.
  for (const x of [2.4, 5.1, 7.8]) { K.box(g, [0.22, 4.1, 0.22], M.timberDark, [x, 2.05, 1.6]); K.box(g, [0.22, 3.2, 0.22], M.timberDark, [x, 1.6, -5.6]); K.spar(g, [x, 4.15, 2.2], [x, 3.2, -6.2], [0.18, 0.2], M.timberDark); for (const [z, y, e] of [[1.6, 3.0, -1], [-5.6, 2.35, 1]]) K.spar(g, [x, y, z], [x, y + 0.85, z + e * 0.95], [0.12, 0.12], M.timber, false); P.stop(x, 1.6, 0.32).stop(x, -5.6, 0.32); }
  for (const z of [2.0, 0.1, -1.9, -3.9, -5.9]) K.board(g, [6.4, 0.12, 0.14], M.timber, [5.1, 4.3 + (z - 2.2) * 0.113, z]);
  for (let i = 0; i < 7; i++) K.board(g, [0.93, 0.03, 9.0 - jit(i) * 0.3], jit(i, 4) > 0.7 ? M.rusted : M.sheet, [2.25 + i * 0.95, 3.93 + 0.012 * (i % 2), -2.0], [-0.1129, 0, 0]);
  for (let j = 0; j < 2; j++) for (let i = 0; i < 4 - j; i++) for (let q = 0; q < 2; q++) K.cask(g, [7.1 - q * 1.02, 0.36 + j * 0.62, -4.7 + i * 0.76 + j * 0.38], { rot: [0, 0, Math.PI / 2] });
  P.block(5.4, 7.8, -5.3, -1.8, 0.45);
  K.crate(g, [1.2, 0.9, 1.0], [6.9, 0, 0.2], 0.1); K.crate(g, [1.0, 0.8, 1.0], [6.8, 0.92, 0.25], -0.2); K.crate(g, [0.9, 0.7, 0.8], [5.4, 0, 0.5], 0.4); P.stop(6.9, 0.2, 0.85).stop(5.4, 0.5, 0.65);
  K.lamp(g, 5.1, 2.85, -1.9, { intensity: 7, distance: 13 }); K.lantern(d, [2.4, 2.7, 1.85], 0.1); K.coil(d, [3.2, 0, -7.4], 0.36); K.coil(d, [-7.6, 0, -6.6], 0.3);
  // A hand cart on rails from the mound to the edge.
  K.track(g, d, [-1.2, 7.4], [-1.2, -7.6]); const c = [-1.2, -3.4];
  K.box(g, [1.4, 0.14, 2.0], M.timber, [c[0], 0.55, c[1]]); for (const e of [-0.5, 0.5]) for (const z of [-0.65, 0.65]) K.disc(g, [0.22, 0.22, 0.09, 14], M.darkSteel, [c[0] + e, 0.32, c[1] + z], [0, 0, Math.PI / 2]); for (const [x, z] of [[-0.32, -0.45], [0.34, -0.4], [0, 0.4]]) K.cask(g, [c[0] + x, 1.12, c[1] + z]); P.block(c[0] - 0.8, c[0] + 0.8, c[1] - 1.1, c[1] + 1.1, 0.45);
  // The barge, moored alongside: a flat hull of planks, washboards, a cabin aft, casks in its well.
  const B = new THREE.Group(); B.position.set(0.8, tar, -13.0); B.rotation.set(0.012, Math.PI / 2 + 0.03, 0.02); g.add(B);
  for (let i = 0; i < 7; i++) K.board(B, [0.56, 0.12, 9.6], i % 2 ? M.timber : M.timberDark, [-1.71 + i * 0.57, 0.12, 0]);
  for (const s of [-1, 1]) { for (let q = 0; q < 3; q++) K.board(B, [0.09, 0.36, 9.7 - q * 0.05], q % 2 ? M.timberDark : M.timber, [s * (2.02 + q * 0.05), 0.12 + q * 0.37, 0], [0, 0, -s * 0.12]); K.board(B, [0.3, 0.07, 9.8], M.timberDark, [s * 2.16, 1.1, 0]); for (let z = -4; z <= 4; z += 1.6) K.board(B, [0.1, 1.0, 0.13], M.timberDark, [s * 1.92, 0.6, z], null, false); K.board(B, [4.2, 1.1, 0.12], M.timberDark, [0, 0.56, s * 4.84]); }
  K.box(B, [3.2, 1.5, 2.2], M.timber, [0, 0.95, 3.4]); K.box(B, [3.6, 0.12, 2.6], M.timberDark, [0, 1.76, 3.4]); K.board(B, [0.5, 0.4, 0.04], M.lantern, [0.7, 1.15, 2.28], null, false); K.board(B, [0.7, 1.2, 0.05], M.timberDark, [-0.7, 0.85, 2.27]); K.cyl(B, [0.09, 0.09, 1.0, 10], M.darkSteel, [-1.0, 2.2, 3.9]);
  for (let i = 0; i < 9; i++) K.cask(B, [-1.1 + (i % 3) * 1.05, 0.67, -3.9 + Math.floor(i / 3) * 0.9 + (i % 3) * 0.06]);
  for (const x of [-2.4, 2.4]) K.bar(g, [x, 0.5, -8.05], [x * 1.4, tar + 1.1, -11.0], 0.02, M.sack, { seg: 5 });
  // The loading arm that fills casks from the towers' pipe.
  K.cyl(g, [0.13, 0.16, 3.0, 12], M.darkSteel, [4.4, 1.5, -7.6]); K.run(g, [[8.2, 2.95, -9.4], [8.2, 2.95, -7.6], [4.4, 2.95, -7.6], [2.9, 2.95, -7.0], [2.9, 1.6, -7.0]], 0.07, M.copper, { every: 1.2 }); K.valve(d, [3.6, 2.95, -7.28], 0.07); P.stop(4.4, -7.6, 0.35);
  return P;
}

/* ------------------------------------------------------------------ the kiln yard */

export function buildKilns(w) {
  const { P, K, M } = start(w, 'kilns', 'kiln-yard'); const { g, d } = P;
  for (const s of [-1, 1]) {
    const x = s * 4.3, z = -4.2, R = 2.55;
    const prof = [[R + 0.12, 0], [R + 0.12, 0.3], [R, 0.34], [R, 1.7], [R * 0.93, 2.35], [R * 0.76, 3.0], [R * 0.5, 3.5], [0.42, 3.74], [0.42, 4.3], [0.3, 4.3], [0.3, 3.9]];
    K.turned(g, prof, M.brickwork, [x, 0, z], 40, true, 0.035); for (const y of [0.75, 1.5]) K.disc(g, [R + 0.03, R + 0.03, 0.1, 30], M.darkSteel, [x, y, z]);
    K.disc(g, [0.5, 0.5, 0.06, 14], M.rusted, [x + 0.1, 4.36, z], [0.1, 0, s * 0.12], true);
    // The way in for the wood, bricked up while it bakes, and an eye in it to watch the fire by.
    K.box(g, [1.7, 1.95, 0.8], M.brickwork, [x, 0.97, z + R + 0.05]); K.box(g, [1.9, 0.2, 0.9], M.concrete, [x, 2.02, z + R + 0.05]); K.board(g, [1.1, 1.6, 0.06], M.darkSteel, [x, 0.8, z + R + 0.47]); K.board(d, [0.12, 0.08, 0.02], M.ember, [x, 1.15, z + R + 0.51], null, false); for (const y of [0.4, 1.3]) K.board(d, [1.2, 0.09, 0.05], M.rusted, [x, y, z + R + 0.52], null, false);
    for (let i = 0; i < 7; i++) { const a = -2.2 + i * 0.73; if (Math.abs(a) < 0.5) continue; K.box(d, [0.16, 0.14, 0.2], M.darkSteel, [x + Math.sin(a) * (R + 0.06), 1.12, z + Math.cos(a) * (R + 0.06)], [0, a, 0], false); }
    // Its vapour is drawn off through copper to a cooling barrel; its smoke goes by a brick flue to the chimney.
    K.run(g, [[x, 3.0, z - R * 0.72], [x, 3.75, z - R * 0.72], [x - s * 2.6, 3.75, z - R * 0.72], [x - s * 2.6, 1.9, z - R * 0.72]], 0.1, M.copper, { every: 1.5 });
    K.spar(g, [x - s * 1.4, 0.35, z - 2.9], [s * 0.6, 0.35, -9.0], [1.0, 0.9], M.brickwork); P.bar([x - s * 1.4, z - 2.9], [s * 0.6, -9.0], 0.62);
    P.stop(x, z, R + 0.22).stop(x, z + R + 0.1, 0.95).stop(x - 0.5, z + R + 0.1, 0.6).stop(x + 0.5, z + R + 0.1, 0.6);
  }
  K.tun(g, [0, 0, -6.05], { r: 1.0, h: 1.9, seed: 0xa1, cols: 22, rows: 5 }); K.run(g, [[0, 0.5, -5.0], [0, 0.5, -4.6], [0, 0.28, -4.6]], 0.045, M.brass, { every: 9 }); K.disc(g, [0.26, 0.2, 0.3, 12], M.rusted, [0, 0.15, -4.55]); K.disc(d, [0.22, 0.22, 0.02, 12], M.pitch, [0, 0.29, -4.55]); P.stop(0, -6.05, 1.2).stop(0, -4.6, 0.35);
  P.bar([-1.9, -7.6], [-0.6, -8.9], 0.6).bar([1.9, -7.6], [0.6, -8.9], 0.6);
  // Tar oil from the barrel goes off to the pans over the bridge.
  K.run(g, [[-8.6, 2.48, -1.0], [-7.3, 2.48, -1.0], [-7.3, 2.48, -7.7], [-0.75, 2.48, -7.7], [-0.75, 2.48, -6.4], [-0.75, 1.8, -6.4]], 0.11, M.copper, { every: 2.6 });
  // The square chimney.
  K.box(g, [2.0, 4.8, 2.0], M.brickwork, [0, -0.2, -10.0]); K.cyl(g, [0.72, 0.95, 12, 4], M.brickwork, [0, 8.2, -10.0], [0, Math.PI / 4, 0]); K.box(g, [1.42, 0.3, 1.42], M.concrete, [0, 14.1, -10.0]); K.box(g, [2.2, 0.2, 2.2], M.concrete, [0, 2.25, -10.0]); P.stop(0, -9.9, 1.2);
  // Wood: a lean-to of split logs down one side, a chopping block, a cart of it on rails to the kilns.
  for (const z of [-0.2, 2.4, 5.0]) { K.box(g, [0.18, 3.1, 0.18], M.timberDark, [6.9, 1.55, z]); K.box(g, [0.18, 2.4, 0.18], M.timberDark, [4.3, 1.2, z]); K.spar(g, [7.2, 3.2, z], [4.0, 2.42, z], [0.14, 0.16], M.timberDark); P.stop(4.3, z, 0.3); }
  for (let i = 0; i < 12; i++) K.board(g, [3.5, 0.04, 0.44], i % 3 ? M.timber : M.timberDark, [5.6, 2.94, -0.35 + i * 0.5], [0, 0, 0.239]);
  for (const x of [5.05, 6.35]) for (let q = 0; q < 2; q++) K.logs(g, [x, 0, 1.0 + q * 2.6], 4, 7, 2.3, 0.15, x + q); P.block(4.4, 7.0, -0.2, 4.9, 0.45);
  K.disc(g, [0.4, 0.44, 0.55, 12], M.bark, [2.6, 0.27, 3.4], null, true); K.board(d, [0.05, 0.75, 0.05], M.timber, [2.72, 0.86, 3.4], [0, 0, -0.5], false); K.board(d, [0.24, 0.2, 0.04], M.steel, [2.62, 0.62, 3.4], [0, 0, -0.5], false); for (let i = 0; i < 6; i++) K.disc(d, [0.09, 0.11, 0.5, 6], M.timber, [2.6 + Math.sin(i * 1.3) * 0.8, 0.09, 3.4 + Math.cos(i * 1.3) * 0.7], [Math.PI / 2, i, 0]); P.stop(2.6, 3.4, 0.55);
  // Charcoal: a heap raked out to cool, sacks of it.
  K.add(g, roughLathe([[1.75, 0], [1.4, 0.35], [0.95, 0.75], [0.5, 1.1], [0, 1.28]], 22, 0xc41, 0.14), M.char, [-5.3, -0.02, 2.3]); P.stop(-5.3, 2.3, 1.7);
  for (let i = 0; i < 110; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 110) * 1.95, h = Math.max(0.05, 1.3 * Math.max(0, 1 - q / 1.8) ** 0.9), L = 0.16 + jit(i, 2) * 0.34, r = 0.035 + jit(i, 3) * 0.06; K.disc(g, [r * 0.9, r, L, 6], M.char, [-5.3 + Math.sin(a) * q, h + r * 0.6, 2.3 + Math.cos(a) * q], [Math.PI / 2 + (jit(i, 4) - 0.5) * 1.1, jit(i, 5) * 6, (jit(i, 6) - 0.5) * 0.8], i % 3 === 0); }
  const sack = (x, y, z, a, lie) => { const b = K.turned(g, [[0, 0], [0.24, 0.0], [0.31, 0.08], [0.33, 0.24], [0.31, 0.44], [0.25, 0.6], [0.12, 0.69], [0.055, 0.72], [0.05, 0.75], [0.12, 0.84], [0.1, 0.85], [0, 0.78]], M.sack, [x, y, z], 22, true, 0.055); b.scale.set(1, 1, 0.74); b.rotation.set(lie ? 1.45 : (jit(x) - 0.5) * 0.16, a, 0, 'YXZ'); };
  for (let i = 0; i < 3; i++) sack(-6.5 + i * 0.64, 0, 4.9 + (i % 2) * 0.12, i * 0.5 - 0.4, false); sack(-6.45, 0.94, 4.72, 0.15, true); sack(-5.5, 0.2, 4.1, 1.3, true); P.stop(-5.3, 4.2, 0.5);
  P.bar([-6.6, 4.95], [-5.0, 4.95], 0.5);
  K.track(g, d, [0, 7.2], [0, -2.6]); const c = [0, 0.4];
  for (const e of [-0.5, 0.5]) for (const z of [-0.5, 0.5]) K.disc(g, [0.2, 0.2, 0.08, 14], M.darkSteel, [c[0] + e, 0.3, c[1] + z], [0, 0, Math.PI / 2]);
  K.box(g, [1.3, 0.12, 1.7], M.timberDark, [c[0], 0.52, c[1]]); for (const e of [-1, 1]) { K.board(g, [0.05, 0.55, 1.7], M.rusted, [c[0] + e * 0.66, 0.84, c[1]], [0, 0, -e * 0.1]); K.board(g, [1.3, 0.55, 0.05], M.rusted, [c[0], 0.84, c[1] + e * 0.83]); } K.logs(g, [0, 0.58, 0.4], 4, 2, 1.5, 0.15, 9); P.block(-0.8, 0.8, -0.6, 1.4, 0.45);
  K.box(g, [0.2, 3.3, 0.2], M.timberDark, [-2.0, 1.65, 4.6]); K.spar(g, [-2.0, 3.2, 4.6], [-2.0, 3.2, 3.5], [0.12, 0.12], M.timberDark); K.lamp(g, -2.0, 2.5, 3.6, { intensity: 7, distance: 13 }); P.stop(-2.0, 4.6, 0.3);
  return P;
}

/* ------------------------------------------------------------------ the cask store */

export function buildStore(w) {
  const { P, K, M } = start(w, 'store', 'cask-store'); const { g, d } = P; const tar = -0.35 - P.g.position.y;
  const [x0, x1, z0, z1, H] = HALLS.store; const W = x1 - x0, cz = (z0 + z1) / 2, rise = 2.5; const planks = [M.timber, M.timber, M.timberDark];
  // A frame of squared posts, boarded up and down, with slatted openings along the sides.
  const zs = [z0 + 0.15, -4.6, -1.8, 1.0, z1 - 0.15];
  for (const s of [-1, 1]) { for (const z of zs) K.box(g, [0.3, H, 0.3], M.timberDark, [s * (x1 - 0.2), H / 2, z]); K.spar(g, [s * (x1 - 0.2), H + 0.08, z0], [s * (x1 - 0.2), H + 0.08, z1], [0.26, 0.24], M.timberDark); K.spar(g, [s * (x1 - 0.2), 1.25, z0], [s * (x1 - 0.2), 1.25, z1], [0.14, 0.18], M.timberDark, false);
    const open = t => zs.slice(0, 4).some((z, i) => { const m = (z + zs[i + 1]) / 2 - z0; return Math.abs(t - m) < 0.8; });
    K.planking(g, [s * x1, z0], [s * x1, z1], t => (open(t) ? [[0.05, 2.3], [3.55, H]] : [[0.05 + 0.1 * jit(t), H]]), planks, { seed: 3 + s });
    for (let i = 0; i < 4; i++) { const z = (zs[i] + zs[i + 1]) / 2; for (let q = 0; q < 5; q++) K.board(g, [0.04, 0.2, 1.7], M.timberDark, [s * x1, 2.42 + q * 0.25, z], [0, 0, s * 0.6], false); }
    K.board(g, [0.12, 0.3, z1 - z0 + 0.2], M.concrete, [s * (x1 + 0.02), 0.08, cz]);
  }
  const gable = x => H + rise * (1 - Math.abs(x) / (W / 2)) - 0.05;
  K.planking(g, [x0, z1], [x1, z1], t => { const x = x0 + t; return Math.abs(x) < 2.1 ? [[4.0, gable(x)]] : [[0.05, gable(x)]]; }, planks, { seed: 7 });
  K.planking(g, [x0, z0], [x1, z0], t => { const x = x0 + t; return Math.abs(x) < 1.35 ? [[3.1, gable(x)]] : [[0.05, gable(x)]]; }, planks, { seed: 8 });
  for (const s of [-1, 1]) { K.box(g, [0.26, 4.1, 0.26], M.timberDark, [s * 2.2, 2.05, z1 - 0.18]); K.box(g, [0.22, 3.2, 0.22], M.timberDark, [s * 1.45, 1.6, z0 + 0.16]); }
  K.box(g, [4.9, 0.32, 0.28], M.timberDark, [0, 4.08, z1 - 0.18]); K.box(g, [3.3, 0.24, 0.24], M.timberDark, [0, 3.18, z0 + 0.16]);
  for (const s of [-1, 1]) { const D = new THREE.Group(); D.position.set(s * 2.34, 0, z1 + 0.12); D.rotation.y = -s * 0.32; g.add(D); for (let i = 0; i < 5; i++) K.board(D, [0.4, 3.8, 0.06], planks[i % 3], [s * (0.24 + i * 0.41), 2.0, 0.02]); for (const y of [0.5, 2.0, 3.4]) K.board(D, [2.0, 0.16, 0.05], M.darkSteel, [s * 1.05, y, 0.07]); }
  for (const z of [-4.6, -1.8, 1.0]) K.truss(g, z, W - 0.8, H + 0.05, rise - 0.12, M.timberDark, 0.22);
  for (const s of [-1, 1]) for (const f of [0.34, 0.7]) K.spar(g, [s * W / 2 * (1 - f), H + rise * f - 0.08, z0], [s * W / 2 * (1 - f), H + rise * f - 0.08, z1], [0.12, 0.14], M.timber, false);
  K.roof(g, { w: W, z0: z0 - 0.4, z1: z1 + 0.5, eave: H + 0.1, rise, over: 0.6, pitch: 0.5, thick: 0.045, seed: 21, cap: M.rusted }, [M.timber, M.timberDark, M.timberDark]);
  P.bar([x0, z1 - 0.1], [-2.6, z1 - 0.1], 0.36).bar([2.6, z1 - 0.1], [x1, z1 - 0.1], 0.36).bar([x0, z0], [x1, z0], 0.36).bar([x0 + 0.05, z0], [x0 + 0.05, z1], 0.4).bar([x1 - 0.05, z0], [x1 - 0.05, z1], 0.4); for (const s of [-1, 1]) P.bar([s * 2.6, z1 + 0.35], [s * 4.3, z1 + 0.85], 0.3);
  K.boards(g, [x0 + 0.1, x1 - 0.1, z0 + 0.1, z1 + 0.05], [M.timberDark, M.timber, M.timberDark]);
  // Racks down both sides, casks lying two high with their heads to the aisle.
  for (const s of [-1, 1]) {
    const len = s < 0 ? 8.2 : 9.2, a = -6.7; for (const y of [0.16, 1.32]) for (const x of [3.95, 5.15]) K.board(g, [0.14, 0.16, len], M.timberDark, [s * x, y, a + len / 2]);
    for (let z = a + 0.1; z <= a + len; z += len / 4 - 0.02) for (const x of [3.8, 5.3]) K.board(g, [0.14, 2.5, 0.14], M.timberDark, [s * x, 1.25, z]);
    const n = Math.floor((len - 0.3) / 0.84); for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { if (jit(i + j * 11, s + 4) < 0.1) continue; K.cask(g, [s * 4.55, 0.61 + j * 1.16, a + 0.62 + i * 0.84], { r: 0.37, h: 1.1, rot: [0, jit(i, 9) * 0.08, Math.PI / 2] }); if (!j) K.disc(d, [0.03, 0.045, 0.14, 8], M.brass, [s * 3.93, 0.4, a + 0.62 + i * 0.84], [0, 0, Math.PI / 2]); }
    P.block(s < 0 ? -5.6 : 3.7, s < 0 ? -3.7 : 5.6, a - 0.1, a + len + 0.1, 0.45);
  }
  // At the back a mixing tun with a ladder to it; over the loading door a beam and block that swing casks out to the jetty.
  K.tun(g, [-1.9, 0, -5.6], { r: 1.05, h: 2.2, seed: 0xb2, cols: 24, rows: 5 }); K.ladder(d, [-1.9, 0, -4.42], 2.5, 0); K.run(g, [[-1.2, 2.2, -6.0], [-1.2, 2.9, -6.0], [-1.2, 2.9, z0 + 0.3]], 0.05, M.copper, { every: 9 }); K.valve(d, [-0.72, 0.5, -5.6], 0.05, [1, 0, 0]); P.stop(-1.9, -5.6, 1.25);
  K.spar(g, [0, 4.3, z0 + 2.4], [0, 4.3, z0 - 2.6], [0.2, 0.26], M.timberDark); K.disc(g, [0.18, 0.18, 0.12, 12], M.rusted, [0, 4.0, z0 - 2.3], [0, 0, Math.PI / 2]); for (const e of [-0.07, 0.07]) K.bar(g, [e, 3.95, z0 - 2.3], [e, 1.7, z0 - 2.3], 0.014, M.darkSteel, { seg: 4 }); K.cask(g, [0, 1.1, z0 - 2.3]);
  // The jetty: a small deck on piles below the door, and a punt.
  const J = new THREE.Group(); J.position.set(0, 0, z0 - 3.4); g.add(J); K.deck(J, d, 5, 3.6, 0, { step: 2.1, foot: tar - 1.2 }); const N = new THREE.Group(); N.position.set(0, 0, z0 - 3.4); d.add(N); K.rail(N, [[-2.4, 0, 1.6], [-2.4, 0, -1.7], [-0.9, 0, -1.7]]); K.rail(N, [[0.9, 0, -1.7], [2.4, 0, -1.7], [2.4, 0, 1.6]]); K.ladder(N, [0, tar, -1.86], -tar + 0.1, Math.PI);
  P.bar([-1.3, z0 - 0.35], [1.3, z0 - 0.35], 0.4).bar([-2.9, z0 - 1.55], [2.9, z0 - 1.55], 0.45).bar([-2.9, z0 - 1.55], [-2.9, z0 - 2.8], 0.45).bar([2.9, z0 - 1.55], [2.9, z0 - 2.8], 0.45);
  const boat = new THREE.Group(); boat.position.set(0.6, tar, z0 - 6.7); boat.rotation.set(0.01, 1.35, 0.03); g.add(boat); for (let i = 0; i < 3; i++) K.board(boat, [0.42, 0.06, 3.6], M.timber, [-0.43 + i * 0.43, 0.08, 0]); for (const s of [-1, 1]) { K.board(boat, [0.05, 0.42, 3.7], M.timberDark, [s * 0.72, 0.26, 0], [0, 0, -s * 0.24]); K.board(boat, [1.5, 0.42, 0.05], M.timberDark, [0, 0.27, s * 1.84], [s * 0.2, 0, 0]); } K.board(boat, [1.4, 0.05, 0.3], M.timberDark, [0, 0.38, 0.6]);
  // The cooper's corner: a bench, a cask half raised with its staves still splayed, hoops on the wall.
  const cx = -4.7, c = 3.3; K.box(g, [0.8, 0.1, 2.0], M.timber, [-5.4, 0.85, c]); for (const z of [c - 0.8, c + 0.8]) K.board(g, [0.7, 0.8, 0.1], M.timberDark, [-5.4, 0.4, z]); P.block(-5.9, -4.95, c - 1.1, c + 1.1, 0.4);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; K.board(g, [0.15, 0.98, 0.03], i % 3 ? M.timber : M.timberDark, [-3.9 + Math.sin(a) * 0.4, 0.49, c + 0.7 + Math.cos(a) * 0.4], [Math.cos(a) * 0.17, a, -Math.sin(a) * 0.17], false); } K.bar(g, [-3.9, 0.2, c + 0.7], [-3.9, 0.26, c + 0.7], 0.36, M.rusted, { seg: 16 }); P.stop(-3.9, c + 0.7, 0.62); void cx;
  for (const [z, y, r] of [[2.2, 2.0, 0.36], [2.35, 1.9, 0.33], [4.2, 2.05, 0.36], [4.3, 1.85, 0.3]]) K.add(d, new THREE.TorusGeometry(r, 0.018, 5, 20), M.rusted, [x0 + 0.36, y, z], [0, Math.PI / 2, 0], false);
  for (const [z, a] of [[2.7, 0.2], [3.2, -0.3], [3.8, 0.9]]) { K.bar(d, [-5.4, 0.92, z], [-5.4 + Math.cos(a) * 0.32, 0.92, z + Math.sin(a) * 0.32], 0.016, M.timber); K.board(d, [0.1, 0.03, 0.07], M.steel, [-5.4, 0.92, z], [0, -a, 0], false); }
  // The scale by the door: a platform, a post and an arm with its weights.
  K.box(g, [1.0, 0.16, 1.0], M.darkSteel, [4.6, 0.08, 3.9]); K.box(g, [0.14, 1.5, 0.14], M.darkSteel, [5.05, 0.8, 3.9]); K.spar(g, [5.2, 1.6, 3.9], [4.2, 1.6, 3.9], [0.05, 0.08], M.brass, false); for (const x of [4.3, 4.5]) K.disc(d, [0.07, 0.07, 0.1, 10], M.brass, [x, 1.5, 3.9]); K.cask(g, [4.45, 0.66, 3.9]); P.stop(4.6, 3.9, 0.72);
  K.lamp(g, 0, 3.85, 1.0, { intensity: 10, distance: 15 }); K.lamp(g, 1.6, 3.85, -4.6, { intensity: 9, distance: 14 }); K.lamp(g, -2.4, 3.85, -1.8, { intensity: 7, distance: 12 }); K.lantern(d, [2.2, 3.3, z1 + 0.12], 0.1);
  return P;
}

/* ------------------------------------------------------------------ the plate yard */

export function buildPlateYard(w) {
  const { P, K, M } = start(w, 'plates', 'plate-yard'); const { g, d } = P;
  // The travelling gantry: two braced legs on rails, a lattice bridge across the yard, a trolley with a plate in its chains.
  const G = -1.4, X = 7.3, Y = 6.6;
  for (const s of [-1, 1]) {
    K.board(g, [0.1, 0.14, 13.2], M.rusted, [s * X, 0.07, -0.9]); for (let z = -7.2; z <= 5.4; z += 0.9) K.board(d, [0.8, 0.06, 0.22], M.timberDark, [s * X, 0.0, z], null, false);
    for (const e of [-1, 1]) { K.spar(g, [s * X, 0.62, G + e * 1.5], [s * X, Y, G + e * 0.42], [0.24, 0.26], M.darkSteel); K.disc(g, [0.26, 0.26, 0.12, 16], M.steel, [s * X, 0.38, G + e * 1.5], [0, 0, Math.PI / 2]); P.stop(s * X, G + e * 1.5, 0.42); }
    K.box(g, [0.3, 0.3, 3.7], M.darkSteel, [s * X, 0.72, G]); K.board(g, [0.16, 0.16, 2.0], M.darkSteel, [s * X, 3.4, G]); K.spar(g, [s * X, 0.8, G - 1.35], [s * X, 3.4, G + 0.9], [0.1, 0.1], M.darkSteel, false); P.bar([s * X, G - 1.2], [s * X, G + 1.2], 0.35);
  }
  for (const e of [-1, 1]) { for (const y of [Y, Y + 1.1]) K.box(g, [2 * X + 1.4, 0.18, 0.16], M.rusted, [0, y, G + e * 0.42]); for (let i = 0; i < 11; i++) { const a = -X + (i / 11) * 2 * X, b = a + (2 * X) / 11; K.spar(g, [a, i % 2 ? Y + 1.05 : Y + 0.05, G + e * 0.42], [b, i % 2 ? Y + 0.05 : Y + 1.05, G + e * 0.42], [0.08, 0.08], M.rusted, false); } }
  for (let i = 0; i < 8; i++) K.board(g, [0.1, 0.1, 0.84], M.rusted, [-X + (i / 7) * 2 * X, Y + 1.1, G], null, false); K.rail(d, [[-X, Y + 1.18, G + 0.42], [X, Y + 1.18, G + 0.42]], { every: 2.4, h: 0.9 });
  const tx = 1.4; K.box(g, [1.2, 0.4, 1.2], M.darkSteel, [tx, Y + 1.4, G]); K.disc(g, [0.26, 0.26, 0.8, 14], M.steel, [tx, Y + 1.75, G], FLAT, true); K.disc(d, [0.4, 0.4, 0.08, 20], M.rusted, [tx, Y + 1.75, G + 0.5], FLAT); for (const e of [-1, 1]) K.bar(g, [tx, Y + 1.2, G], [tx + e * 0.95, 5.1, G], 0.03, M.darkSteel, { seg: 5 });
  K.box(g, [2.9, 2.3, 0.26], M.armour, [tx, 3.95, G], [0, 0.0, 0.03]); for (const e of [-1, 1]) K.box(g, [0.18, 0.34, 0.4], M.darkSteel, [tx + e * 0.95, 5.04, G]);
  // Racks: plates standing on edge between timbers, no two alike.
  for (const [rx, rz, n] of [[-4.5, -5.0, 6], [-4.5, 2.4, 5]]) {
    for (const e of [-1, 1]) { K.box(g, [3.5, 0.24, 0.24], M.timberDark, [rx, 0.12, rz + e * 0.9]); for (const q of [-1, 1]) K.spar(g, [rx + q * 1.65, 0.1, rz + e * 0.9], [rx + q * 1.35, 2.1, rz + e * 0.9], [0.14, 0.16], M.timberDark); }
    for (let i = 0; i < n; i++) K.box(g, [0.2, 1.9 + jit(i, rz) * 0.6, 2.2 + jit(i, rz + 2) * 0.5], i % 3 ? M.armour : M.armourDark, [rx - 1.05 + (i * 2.1) / (n - 1), 1.24 + 0.15 * jit(i, rz), rz], [0, 0, (jit(i, 5) - 0.5) * 0.1]);
    P.block(rx - 1.8, rx + 1.8, rz - 1.35, rz + 1.35, 0.45);
  }
  // Plates laid flat on dunnage, and the cutting table with a plate marked out on it.
  for (let i = 0; i < 5; i++) { K.box(g, [2.7 - jit(i) * 0.3, 0.2, 2.0], i % 2 ? M.armourDark : M.armour, [4.3 + (jit(i, 2) - 0.5) * 0.2, 0.26 + i * 0.32, -5.6], [0, (jit(i, 3) - 0.5) * 0.12, 0]); for (const e of [-0.8, 0.8]) K.board(g, [0.14, 0.12, 2.1], M.timberDark, [4.3 + e, 0.08 + i * 0.32, -5.6], null, false); } P.block(2.8, 5.8, -6.7, -4.5, 0.45);
  K.box(g, [2.8, 0.12, 1.7], M.steel, [4.0, 0.9, 2.5]); for (const x of [2.8, 5.2]) for (const z of [1.85, 3.15]) K.box(g, [0.16, 0.86, 0.16], M.darkSteel, [x, 0.43, z]); K.box(g, [1.9, 0.12, 1.1], M.armour, [3.8, 1.02, 2.5], [0, 0.08, 0]); P.block(2.5, 5.5, 1.55, 3.45, 0.45);
  K.board(d, [1.7, 0.005, 0.02], M.case, [3.8, 1.085, 2.4], [0, 0.3, 0], false); K.board(d, [0.02, 0.005, 1.0], M.case, [3.5, 1.085, 2.5], [0, 0.08, 0], false); K.box(d, [0.3, 0.16, 0.12], M.darkSteel, [4.9, 1.04, 2.1], [0, 0.5, 0], false); K.bar(d, [4.9, 1.0, 2.1], [5.1, 1.0, 2.7], 0.02, M.timber);
  // The shears: a cast frame with a long lever, worked by two people.
  K.box(g, [0.5, 1.3, 1.1], M.darkSteel, [6.0, 0.65, 4.6]); K.box(g, [0.24, 0.5, 1.5], M.rusted, [6.0, 1.45, 4.6], [0.1, 0, 0]); K.bar(g, [6.0, 1.6, 4.9], [6.0, 2.3, 2.9], 0.05, M.steel, { cast: true }); P.stop(6.0, 4.6, 0.75);
  // The forge: a brick hearth under a copper hood.
  K.box(g, [1.7, 0.85, 1.3], M.brickwork, [0, 0.42, -7.4]); K.disc(g, [0.6, 0.7, 0.1, 16], M.pitch, [0, 0.88, -7.4]); K.turned(g, [[0.42, 0], [0.32, 0.07], [0.12, 0.12], [0, 0.13]], M.ember, [0, 0.92, -7.4], 18, false, 0.05); K.disc(g, [0.22, 0.98, 0.8, 4], M.copper, [0, 2.45, -7.4], [0, Math.PI / 4, 0], true); K.cyl(g, [0.2, 0.2, 2.6, 12], M.darkSteel, [0, 4.1, -7.4]); for (const s of [-1, 1]) K.box(g, [0.12, 2.1, 0.12], M.darkSteel, [s * 0.75, 1.05, -7.95]); K.disc(g, [0.3, 0.34, 0.6, 12], M.bark, [1.7, 0.3, -7.0], null, true); K.box(d, [0.24, 0.2, 0.6], M.darkSteel, [1.7, 0.7, -7.0], [0, 0.4, 0], false); P.block(-1.0, 1.0, -8.2, -6.7, 0.4).stop(1.7, -7.0, 0.45);
  K.track(g, d, [0, 7.2], [0, -4.6]); K.box(g, [0.2, 3.2, 0.2], M.timberDark, [-1.9, 1.6, 5.3]); K.spar(g, [-1.9, 3.1, 5.3], [-1.9, 3.1, 4.2], [0.12, 0.12], M.timberDark); K.lamp(g, -1.9, 2.42, 4.3, { intensity: 7, distance: 13 }); P.stop(-1.9, 5.3, 0.3); K.lantern(d, [-X, 3.1, G], 0.1); K.lantern(d, [X, 3.1, G], 0.1);
  return P;
}
