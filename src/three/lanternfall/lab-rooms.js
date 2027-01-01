/**
 * lanternfall/lab-rooms.js — What stands in the two newest rooms round the lake: hosts 11 and 12 (`stations.js` digs them and finishes them).
 *
 *   11 spectrum vault   the grating spectrograph on its piers behind the plate; a frame of discharge tubes with the coil that fires them and the
 *                       mercury pump that empties them; a reading table for the plates, its travelling microscope on a long screw
 *   12 element store    a cabinet with a place for every element, in the order of the table; a hood with the chlorides in it; a table for
 *                       opening what comes in, a furnace, racks of metal stock
 *
 * THE HOST FRAME is `stations.js`'s: origin on the floor under the plate, +z to the door, +x to the player's right. Both rooms are 14 m wide
 * (x -7 to 7), their back wall at -3.8, their door at +10.2. Nothing stands in |x| < 2.75 from z -1.95 forward.
 */

import * as THREE from 'three';
import { tableware, splashback, panel, bottles, hood, TOP } from '../lib/lab-table.js';
import { TAU, rng } from './works/kit.js';
import { fit } from './works/fittings.js';

const H = Math.PI / 2;
/** Where the panelled side walls stand, and the back one. */
const SIDE_X = 6.86, BACK = -3.66;

/** Labware for a host: `L.at` frames are the host's own. */
function laid(w, h) {
  const M = w.M, { L, done } = tableware({ mats: { ...M, steelBright: M.steel }, lab: w.lab, wood: M.timber, own: g => w.own(g), group: h.g, shadow: false, detail: 0.5 });
  /** Work along one wall: local x runs along it, z out into the room. side 1 is the player's right (x is the host's z), -1 the left (x is -z), 0 the back. */
  const along = (side, fn) => (side ? L.at(side * SIDE_X, 0, 0, { ry: -side * H }, fn) : L.at(0, 0, BACK, fn));
  const table = (a0, a1, { bays = Math.round((a1 - a0) / 0.62), d = 0.68, seed = 5, top = 2.5 } = {}) => {
    panel(L, { board: M.limed, iron: M.darkSteel, grooves: false }, a0 - 0.06, a1 + 0.06, top);
    L.cupboards(a0, a1, 0, { d, bays, stone: M.benchStone }); splashback(L, w.lab, a0, a1, TOP, TOP + 0.36, seed);
  };
  return { L, M, lab: w.lab, done, along, table };
}
const block = (h, lx, lz, hw, hd) => h.colliders.push({ lx, lz, hw, hd });

/* ====================================================================== 11. the spectrum vault */

/** A discharge tube standing on y = 0: two bulbs with a fine bore between, a cap and a loop of wire at each end. `of` what little colour its glass has. */
function dischargeTube(L, lab, h = 0.34) {
  const b = h * 0.08, c = h * 0.014;
  L.lathe(lab.glass, [[0, 0], [b * 0.7, h * 0.006], [b, h * 0.05], [b, h * 0.2], [b * 0.6, h * 0.27], [c, h * 0.31], [c, h * 0.69], [b * 0.6, h * 0.73], [b, h * 0.8], [b, h * 0.95], [b * 0.7, h * 0.994], [0, h]], 0, 0, 0, { n: 18 });
  for (const [y, s] of [[0, 1], [h, -1]]) { L.lathe(lab.brass, [[0, -0.008 * s], [b * 0.55, -0.008 * s], [b * 0.62, 0.0], [b * 0.62, 0.014 * s]].sort((p, q) => p[1] - q[1]), 0, y, 0, { n: 14 }); L.lathe(lab.nickel, [[b * 0.42, y + s * h * 0.07], [b * 0.42, y + s * h * 0.17]], 0, 0, 0, { n: 12 }); L.rod(lab.nickel, [0, y, 0], [0, y + s * h * 0.07, 0], 0.0012, 5); }
}
/** The induction coil: a wound drum between two ebonite cheeks on a mahogany box, its contact breaker, two pillars with a ball and a point. */
function inductionCoil(L, M, lab) {
  L.board(0.66, 0.1, 0.3, 0, 0.05, 0, { c: 0.008 }); L.board(0.7, 0.018, 0.33, 0, 0.109, 0, { c: 0.006 });
  const y = 0.262; L.lathe(lab.rubber, [[0.1, -0.2], [0.112, -0.185], [0.112, 0.185], [0.1, 0.2]], 0, y, 0, { n: 40, rot: [0, 0, H] });
  for (let i = 0; i < 9; i++) L.ring(lab.ink, 0.1125, 0.0018, -0.17 + i * 0.0425, y, 0, [0, H, 0], TAU, 34);
  for (const s of [-1, 1]) L.lathe(lab.rubber, [[0, -0.011], [0.14, -0.011], [0.144, 0], [0.14, 0.011], [0, 0.011]], s * 0.212, y, 0, { n: 40, rot: [0, 0, H] });
  L.lathe(M.gearDark, [[0, -0.25], [0.022, -0.25], [0.022, 0.25], [0, 0.25]], 0, y, 0, { n: 16, rot: [0, 0, H] });
  for (const s of [-1, 1]) {
    L.lathe(lab.rubber, [[0.02, 0], [0.02, 0.012], [0.011, 0.02], [0.011, 0.24]], s * 0.1, y + 0.1, 0, { n: 14 }); L.lathe(lab.brass, [[0, 0], [0.014, 0], [0.018, 0.012], [0.018, 0.028], [0.01, 0.036], [0, 0.038]], s * 0.1, y + 0.34, 0, { n: 16 });
    L.rod(lab.brass, [s * 0.1, y + 0.36, 0], [s * 0.022, y + 0.36, 0], 0.003, 8); if (s < 0) L.ball(lab.brass, 0.011, -0.022, y + 0.36, 0); L.lathe(lab.rubber, [[0, 0], [0.012, 0], [0.012, 0.05], [0, 0.05]], s * 0.118, y + 0.36, 0, { n: 12, rot: [0, 0, -s * H] });
  }
  // The breaker on the end: an iron hammer on its spring before the core, the screw that it touches.
  L.slab(lab.brass, 0.02, 0.15, 0.03, -0.3, 0.19, 0, 0.002); L.lathe(M.gearDark, [[0, 0], [0.019, 0], [0.019, 0.02], [0, 0.02]], -0.268, y, 0, { n: 16, rot: [0, 0, -H] }); L.slab(lab.nickel, 0.002, 0.14, 0.016, -0.285, 0.19, 0, 0); L.rod(lab.brass, [-0.34, 0.235, 0], [-0.287, 0.235, 0], 0.004, 8); L.lathe(lab.brass, [[0, 0], [0.014, 0], [0.014, 0.008], [0, 0.008]], -0.345, 0.235, 0, { n: 16, rot: [0, 0, H] });
  for (const z of [-0.09, 0.09]) L.lathe(lab.brass, [[0, 0], [0.012, 0], [0.012, 0.006], [0.005, 0.01], [0.005, 0.018], [0.01, 0.022], [0.01, 0.034], [0, 0.036]], 0.29, 0.118, z, { n: 14 });
}
/** A spectrum plate on edge: dark glass `a` wide, its lines where `lines` says (0 to 1), each [place, strength]. */
function plate(L, lab, a, b, lines, x, y, z, rot = [0, 0, 0]) {
  L.at(x, y, z, { rot }, () => { L.slab(lab.ink, a, b, 0.004, 0, b / 2, 0, 0.001); for (const [p, k] of lines) L.slab(lab.sheet, 0.0016 + k * 0.0026, b * 0.52, 0.0006, (p - 0.5) * a * 0.92, b * 0.52, 0.0023, 0); });
}

export function spectrumVault(w, h) {
  const { L, M, lab, done, along, table } = laid(w, h), r = rng(1101);

  // BACK: the spectrograph. A long light-tight case on two stone piers, the slit's tube out of its left end, the concave grating's housing on the
  // right, the plate carriage across the front on a bent rail.
  const z = -2.98;
  fit(w, h, A => {
    for (const x of [-1.75, 1.75]) { A.box('footing', [0.62, 0.62, 0.95], [x, 0.31, z], { c: 0.03 }); A.box('darkSteel', [0.72, 0.05, 1.02], [x, 0.645, z], { c: 0.008 }); for (const s of [-1, 1]) for (const q of [-1, 1]) A.cyl('steel', 0.03, 0.03, 0.05, 6, [x + s * 0.27, 0.69, z + q * 0.4]); }
    for (const q of [-0.34, 0.34]) A.joist('darkSteel', [-2.35, 0.79, z + q], [2.35, 0.79, z + q], 0.18, 0.1);
    // The case: panels in a frame, its lid clamped down, a brass strap round each joint.
    A.box('gearDark', [3.7, 0.72, 0.86], [0, 1.25, z], { c: 0.02 }); A.box('gearDark', [3.78, 0.05, 0.94], [0, 1.63, z], { c: 0.012 });
    for (const x of [-1.6, -0.53, 0.53, 1.6]) { A.box('brassIn', [0.05, 0.74, 0.012], [x, 1.25, z + 0.436]); for (const y of [0.95, 1.25, 1.55]) A.cyl('brassIn', 0.011, 0.011, 0.012, 8, [x, y, z + 0.446], { rot: [H, 0, 0] }); A.box('brassIn', [0.07, 0.1, 0.05], [x, 1.62, z + 0.49], { c: 0.008 }); }
    for (const x of [-1.07, 0, 1.07]) { A.box('gearDark', [0.9, 0.52, 0.016], [x, 1.25, z + 0.436], { c: 0.006 }); A.cyl('brassIn', 0.02, 0.02, 0.05, 12, [x + 0.36, 1.25, z + 0.465], { rot: [H, 0, 0] }); }
    // Collimator: a brass tube with two collars, the slit's head with its micrometer, a lamp house on a slide before it.
    A.within([-1.85, 1.25, z], () => { A.lathe('brassIn', [[0.17, 0], [0.17, 0.05], [0.115, 0.07], [0.115, 0.3], [0.13, 0.31], [0.13, 0.35], [0.1, 0.36], [0.1, 0.62], [0.125, 0.63], [0.125, 0.67], [0.02, 0.675], [0.001, 0.675]], 32, [0, 0, 0]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; A.cyl('darkSteel', 0.01, 0.01, 0.016, 6, [Math.cos(a) * 0.145, 0.056, Math.sin(a) * 0.145]); } A.cyl('brassIn', 0.016, 0.016, 0.1, 12, [0.15, 0.65, 0], { rot: [0, 0, H] }); A.cyl('brassIn', 0.03, 0.03, 0.028, 20, [0.21, 0.65, 0], { rot: [0, 0, H] }); }, [0, 0, H]);
    A.box('darkSteel', [1.2, 0.05, 0.16], [-3.2, 0.9, z]); for (const x of [-3.7, -2.75]) { A.box('darkSteel', [0.08, 0.88, 0.08], [x, 0.44, z]); A.box('darkSteel', [0.3, 0.03, 0.34], [x, 0.015, z]); }
    A.lathe('gearDark', [[0.13, 0.93], [0.13, 1.42], [0.1, 1.46], [0.1, 1.5], [0.15, 1.51], [0.15, 1.54], [0.06, 1.6], [0.001, 1.6]], 28, [-3.2, 0, z]); for (let i = 0; i < 4; i++) A.ring('gearDark', -3.2, 1.0 + i * 0.03, z, 0.133, 0.006, { n: 28 }); A.cyl('brassIn', 0.045, 0.045, 0.1, 20, [-3.03, 1.25, z], { rot: [0, 0, H] });
    // The grating's housing on the right: a flanged drum with the turning circle under it and its reading glass.
    A.within([1.85, 1.25, z], () => { A.lathe('gearDark', [[0.34, 0], [0.34, 0.05], [0.28, 0.07], [0.28, 0.42], [0.2, 0.52], [0.001, 0.54]], 36, [0, 0, 0]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; A.cyl('steel', 0.012, 0.012, 0.018, 6, [Math.cos(a) * 0.31, 0.056, Math.sin(a) * 0.31]); } }, [0, 0, -H]);
    A.cyl('brassIn', 0.27, 0.27, 0.02, 48, [2.12, 0.92, z]); A.ring('paper', 2.12, 0.932, z, 0.25, 0.006, { n: 48, seg: 4 }); A.tube('brassIn', [[2.12, 0.95, z + 0.25], [2.14, 1.0, z + 0.34], [2.18, 1.05, z + 0.4]], 0.016, 10, 8); A.within([2.45, 0.9, z + 0.1], () => A.ring('brassIn', 0, 0, 0, 0.07, 0.01, { n: 20 }), [0, 0, H]);
    // The plate carriage: a holder that runs along a bent rail before the case.
    A.run('steel', Array.from({ length: 21 }, (_, i) => { const u = i / 20 * 2 - 1; return [u * 1.55, 1.0, z + 0.62 - 0.08 * u * u]; }), 0.014, 8); for (const u of [-1, -0.5, 0, 0.5, 1]) A.bar('steel', [u * 1.55, 1.0, z + 0.62 - 0.08 * u * u], [u * 1.55, 0.86, z + 0.4], 0.012, 6);
    A.box('brassIn', [0.5, 0.06, 0.05], [0.72, 1.02, z + 0.63], { rot: [0, 0.05, 0], c: 0.008 }); A.box('gearDark', [0.46, 0.2, 0.035], [0.72, 1.15, z + 0.63], { rot: [0, 0.05, 0], c: 0.006 }); for (const s of [-1, 1]) A.cyl('brassIn', 0.014, 0.014, 0.05, 10, [0.72 + s * 0.2, 1.27, z + 0.63]);
  });
  block(h, 0, z + 0.06, 2.55, 0.62); block(h, -3.2, z, 0.62, 0.22);
  // Over it on the boards: three plates in a wooden frame, each a different gas.
  along(0, () => {
    L.board(2.5, 0.04, 0.03, 0, 2.16, 0.02); L.board(2.5, 0.05, 0.05, 0, 2.52, 0.02); for (const x of [-1.24, -0.42, 0.42, 1.24]) L.board(0.04, 0.36, 0.03, x, 2.34, 0.02, { grain: 'y' });
    plate(L, lab, 0.74, 0.28, [[0.06, 0.3], [0.09, 0.4], [0.17, 0.7], [0.42, 0.9], [0.94, 1]], -0.83, 2.19, 0.03); plate(L, lab, 0.74, 0.28, [[0.2, 0.5], [0.26, 0.9], [0.38, 0.4], [0.4, 0.5], [0.68, 1], [0.91, 0.6]], 0, 2.19, 0.03); plate(L, lab, 0.74, 0.28, [[0.05, 0.8], [0.16, 0.9], [0.55, 1], [0.66, 0.7], [0.68, 0.7]], 0.83, 2.19, 0.03);
  });

  // RIGHT: the frame of discharge tubes, the coil, the pump.
  along(1, () => {
    table(-1.6, 6.9, { seed: 11 });
    // The frame: an oak back with seven tubes held upright in spring clips, each to its own stopcock on the glass main above.
    L.board(2.3, 0.05, 0.22, 1.35, TOP + 0.025, 0.24); for (const x of [0.24, 2.46]) L.board(0.05, 0.86, 0.05, x, TOP + 0.48, 0.18, { grain: 'y' }); L.board(2.3, 0.05, 0.05, 1.35, TOP + 0.9, 0.18);
    L.bent(lab.glass, [[0.1, TOP + 0.76, 0.24], [1.35, TOP + 0.76, 0.24], [2.9, TOP + 0.76, 0.24]], 0.0085, 12, 12);
    for (let i = 0; i < 7; i++) {
      const x = 0.42 + i * 0.31; L.at(x, TOP + 0.09, 0.24, () => dischargeTube(L, lab, 0.42)); for (const y of [TOP + 0.062, TOP + 0.545]) { L.slab(lab.brass, 0.03, 0.006, 0.07, x, y, 0.215, 0.001); L.lathe(lab.rubber, [[0.011, -0.02], [0.011, 0]], x, y, 0.19, { n: 10 }); }
      L.bent(lab.glass, [[x + 0.03, TOP + 0.48, 0.24], [x + 0.07, TOP + 0.5, 0.24], [x + 0.08, TOP + 0.6, 0.24], [x + 0.08, TOP + 0.755, 0.24]], 0.0042, 8, 10); L.lathe(lab.glass, [[0.0085, -0.018], [0.0105, 0], [0.0085, 0.018]], x + 0.08, TOP + 0.66, 0.24, { n: 10 }); L.slab(lab.glass, 0.034, 0.011, 0.007, x + 0.08, TOP + 0.66, 0.268, 0.001); L.rod(lab.glass, [x + 0.08, TOP + 0.66, 0.24], [x + 0.08, TOP + 0.66, 0.266], 0.004, 8);
      L.at(x, TOP + 0.9 - 0.045, 0.207, () => { L.slab(lab.paper, 0.07, 0.03, 0.001, 0, 0, 0, 0); L.slab(lab.ink, 0.03 + (i % 3) * 0.008, 0.004, 0.0006, 0, 0.002, 0.0009, 0); });
    }
    // The pump: a mercury reservoir on a cord, the fall tube, the bulb it empties into, a gauge beside it.
    L.at(3.25, TOP, 0.26, () => {
      L.board(0.5, 0.04, 0.34, 0, 0.02, 0); L.board(0.44, 1.34, 0.03, 0, 0.71, -0.11, { grain: 'y' }); for (const y of [0.3, 0.9]) L.board(0.44, 0.06, 0.02, 0, y, -0.088);
      const bulb = (x, y, q) => L.lathe(lab.glass, [[0.006, -q * 1.35], [0.009, -q * 1.02], [q * 0.6, -q * 0.8], [q, 0], [q * 0.6, q * 0.8], [0.009, q * 1.02], [0.006, q * 1.35]], x, y, 0, { n: 26, r: 0.01 });
      bulb(-0.1, 1.06, 0.075); bulb(-0.1, 0.36, 0.07); L.lathe(lab.nickel, [[0, -0.065], [0.04, -0.052], [0.064, -0.012], [0.064, 0.012], [0, 0.014]], -0.1, 0.36, 0, { n: 24 }); L.bent(lab.glass, [[-0.1, 0.46, 0], [-0.1, 0.7, 0], [-0.1, 0.96, 0]], 0.006, 10, 4);
      L.bent(lab.glass, [[-0.1, 1.16, 0], [-0.1, 1.22, 0], [-0.03, 1.26, 0], [0.06, 1.22, 0], [0.07, 1.0, 0], [0.07, 0.3, 0], [0.1, 0.24, 0], [0.13, 0.3, 0], [0.13, 1.08, 0]], 0.0052, 10, 28); L.lathe(lab.nickel, [[0, 0], [0.0036, 0], [0.0036, 0.34], [0, 0.34]], 0.07, 0.3, 0, { n: 8 }); L.lathe(lab.nickel, [[0, 0], [0.0036, 0], [0.0036, 0.52], [0, 0.52]], 0.13, 0.3, 0, { n: 8 });
      L.slab(lab.sheet, 0.05, 0.86, 0.002, 0.1, 0.72, -0.085, 0); for (let i = 0; i < 29; i++) L.slab(lab.ink, i % 5 ? 0.012 : 0.022, 0.0012, 0.0006, 0.1, 0.32 + i * 0.028, -0.0836, 0);
      L.bent(lab.gum, [[-0.1, 0.26, 0], [-0.1, 0.16, 0.02], [-0.16, 0.1, 0.05], [-0.28, 0.12, 0.05], [-0.33, 0.3, 0.04]], 0.011, 10, 20); bulb(-0.33, 0.4, 0.06); L.lathe(lab.nickel, [[0, -0.05], [0.04, -0.042], [0.053, 0.0], [0, 0.002]], -0.33, 0.4, 0, { n: 22 }); L.rod(lab.sheet, [-0.33, 0.48, 0], [-0.33, 1.36, 0], 0.002, 5); L.rod(M.darkSteel, [-0.35, 1.36, 0], [-0.1, 1.36, -0.1], 0.006, 8);
    });
    L.at(4.35, TOP, 0.34, { ry: 0.08 }, () => inductionCoil(L, M, lab));
    L.bent(lab.rubber, [[4.26, TOP + 0.62, 0.34], [4.0, TOP + 0.55, 0.42], [3.7, TOP + 0.06, 0.56], [2.9, TOP + 0.02, 0.5], [2.5, TOP + 0.05, 0.4], [2.28, TOP + 0.07, 0.24]], 0.0035, 6, 34); L.bent(lab.gum, [[4.47, TOP + 0.62, 0.34], [4.6, TOP + 0.5, 0.5], [4.3, TOP + 0.03, 0.6], [2.8, TOP + 0.02, 0.58], [2.5, TOP + 0.2, 0.4], [2.3, TOP + 0.55, 0.24]], 0.0035, 6, 34);
    // Jars of battery plates that run the coil; a tray of blown blanks waiting; the glass blower's lamp.
    for (let i = 0; i < 5; i++) L.at(5.15 + i * 0.2, TOP, 0.24, () => { L.slab(lab.glass, 0.16, 0.24, 0.2, 0, 0.12, 0, 0.006); L.slab(lab.water, 0.146, 0.19, 0.186, 0, 0.1, 0, 0.002); for (let k = 0; k < 4; k++) L.slab(k % 2 ? M.darkSteel : lab.nickel, 0.008, 0.18, 0.16, -0.05 + k * 0.033, 0.12, 0, 0.001); for (const s of [-1, 1]) L.lathe(lab.brass, [[0, 0], [0.008, 0], [0.008, 0.03], [0, 0.03]], s * 0.04, 0.24, 0.02, { n: 10 }); if (i < 4) L.slab(lab.brass, 0.12, 0.004, 0.014, 0.1, 0.262, 0.02, 0.001); });
    L.at(-0.95, TOP, 0.32, { ry: 0.1 }, () => { L.board(0.56, 0.03, 0.3, 0, 0.015, 0); for (let i = 0; i < 5; i++) L.at(-0.18 + 0.006 * i, 0.05, -0.1 + i * 0.05, { rot: [0, 0, -H] }, () => L.at(0, -0.18, 0, () => dischargeTube(L, lab, 0.36))); });
    L.at(-0.3, TOP, 0.4, () => L.bunsen({ h: 0.15, hose: [[-0.08, 0.03, 0], [-0.2, 0.012, -0.05], [-0.26, 0.03, -0.2], [-0.27, 0.09, -0.28]] })); L.at(-0.57, TOP, 0.1, () => L.gasTap({}));
    L.at(6.5, TOP, 0.34, { ry: -0.2 }, () => L.notebook());
    bottles(L, -1.4, 6.7, 1.98, 20, i => ({ h: [0.2, 0.23, 0.18, 0.21][(i * 7) % 4], kind: ['amber', 'clear', 'clear', 'green'][i % 4], of: [lab.water, lab.straw, lab.water][i % 3], powder: i % 5 === 2, full: 0.3 + (i % 5) * 0.12 }));
  });
  block(h, SIDE_X - 0.36, 2.65, 0.4, 4.35);
  // Cylinders of the gases the tubes are filled with, chained by the back wall on the right.
  for (let i = 0; i < 4; i++) { L.at(3.35 + i * 0.36, 0, BACK + 0.3, { ry: 0.1 * i }, () => L.gasCylinder([M.paintRed, M.gearSteel, M.gearDark, M.enamel][i], { h: 1.35, r: 0.12, reg: i < 2, cap: i > 1, band: i === 2 ? lab.brass : null })); }
  L.at(3.9, 0, BACK + 0.13, () => { L.board(1.7, 0.1, 0.06, 0, 0.95, 0); }); block(h, 3.9, BACK + 0.28, 0.76, 0.2);

  // LEFT: the reading table. The travelling microscope on its bed, plates standing in racks to dry, the trays they were washed in.
  along(-1, () => {
    table(-6.9, 1.6, { seed: 12 });
    L.at(-1.1, TOP, 0.36, () => {
      for (const s of [-1, 1]) { L.slab(M.gearDark, 0.1, 0.06, 0.34, s * 0.62, 0.03, 0, 0.012); } L.slab(M.gearDark, 1.5, 0.05, 0.2, 0, 0.085, 0, 0.01); for (const q of [-0.07, 0.07]) L.slab(M.steel, 1.44, 0.016, 0.022, 0, 0.118, q, 0.002); L.lathe(M.steel, [[0, -0.74], [0.011, -0.74], [0.011, 0.74], [0, 0.74]], 0, 0.125, 0, { n: 12, rot: [0, 0, H] });
      L.lathe(lab.brass, [[0, 0], [0.055, 0], [0.06, 0.006], [0.06, 0.03], [0.055, 0.036], [0, 0.036]], 0.76, 0.125, 0, { n: 32, rot: [0, 0, -H] }); L.rod(lab.brass, [0.8, 0.165, 0], [0.85, 0.165, 0], 0.006, 10); L.slab(lab.sheet, 1.4, 0.014, 0.002, 0, 0.09, 0.101, 0); for (let i = 0; i <= 70; i++) L.slab(lab.ink, 0.0014, i % 5 ? 0.005 : 0.01, 0.0006, -0.69 + i * 0.0197, 0.092, 0.1025, 0);
      // The carriage and the microscope over the plate.
      L.slab(lab.brass, 0.16, 0.03, 0.19, 0.12, 0.14, 0, 0.005); L.slab(M.gearDark, 0.05, 0.3, 0.05, 0.12, 0.3, -0.08, 0.008); L.slab(M.gearDark, 0.045, 0.05, 0.13, 0.12, 0.42, -0.03, 0.006); L.lathe(lab.brass, [[0.006, 0.2], [0.011, 0.205], [0.013, 0.24], [0.022, 0.25], [0.022, 0.4], [0.025, 0.402], [0.025, 0.44], [0.02, 0.442], [0.02, 0.52], [0.026, 0.524], [0.026, 0.545], [0, 0.548]], 0.12, 0, 0.03, { n: 22 }); for (const s of [-1, 1]) L.lathe(lab.brass, [[0, 0.03], [0.018, 0.03], [0.018, 0.042], [0, 0.042]], 0.12, 0.4, -0.03, { n: 18, rot: [0, 0, s * H] });
      plate(L, lab, 0.62, 0.12, [[0.06, 0.3], [0.1, 0.5], [0.2, 0.7], [0.45, 0.9], [0.93, 1]], 0.05, 0.158, 0.06, [-H, 0, 0]);
    });
    for (const [x, n] of [[0.35, 9], [0.95, 7]]) L.at(x, TOP, 0.3, { ry: 0.06 }, () => { L.board(0.42, 0.03, 0.2, 0, 0.015, 0); for (const q of [-0.07, 0.07]) { L.board(0.42, 0.02, 0.018, 0, 0.12, q); } for (const s of [-1, 1]) for (const q of [-0.07, 0.07]) L.rod(lab.brass, [s * 0.19, 0.03, q], [s * 0.19, 0.13, q], 0.004, 8); for (let i = 0; i < n; i++) { const at = -0.16 + i * 0.32 / (n - 1); L.at(at, 0.03, 0, { rot: [0, H, 0.1] }, () => plate(L, lab, 0.17, 0.22, [[0.2, 0.4], [0.3, 0.6], [0.55, 0.9], [0.85, 1]], 0, 0, 0)); } });
    for (const [x, m] of [[-2.5, lab.water], [-2.95, lab.straw], [-3.4, lab.water]]) L.at(x, TOP, 0.34, () => { const a = 0.36, d = 0.28, t = 0.014; L.slab(lab.china, a, t, d, 0, t / 2, 0, 0.004); for (const s of [-1, 1]) { L.slab(lab.china, a, 0.05, t, 0, 0.025, s * (d - t) / 2, 0.004); L.slab(lab.china, t, 0.05, d, s * (a - t) / 2, 0.025, 0, 0.004); } L.slab(m, a - 0.03, 0.022, d - 0.03, 0, 0.022, 0, 0); });
    L.at(-3.95, TOP, 0.34, () => L.sink(0.5, 0.4)); L.at(-3.95, TOP, 0.07, () => L.swanTap(0.34));
    L.at(-4.6, TOP, 0.3, () => L.balance()); L.at(-5.25, TOP, 0.42, { ry: 0.15 }, () => L.notebook()); L.at(-5.65, TOP, 0.4, { ry: -0.2 }, () => L.papers(4)); for (const [x, q, s] of [[-6.1, 0.24, 0.18], [-6.32, 0.36, 0.14], [-6.55, 0.22, 0.2]]) L.at(x, TOP, q, { ry: x * 3 }, () => L.open('beaker', s, {}));
    // Boxes of plates on the shelves, and bottles of what they are washed with.
    L.shelf(-6.7, 1.4, 1.56, 0, 0.24); for (let i = 0; i < 30; i++) { const x = -6.52 + i * 0.268, a = 0.1 + r() * 0.1, b = 0.13 + r() * 0.09; if (r() < 0.12) continue; L.at(x, 1.56, 0.12, { ry: (r() - 0.5) * 0.12 }, () => { L.slab([lab.ink, lab.gum, M.enamel, lab.paper][Math.floor(r() * 4)], a, b, 0.17, 0, b / 2, 0, 0.003); L.slab(lab.sheet, a * 0.7, b * 0.34, 0.001, 0, b * 0.58, 0.0856, 0); }); }
    bottles(L, -6.7, 1.4, 1.98, 19, i => ({ h: [0.22, 0.2, 0.24, 0.18][(i * 3) % 4], kind: ['amber', 'amber', 'clear', 'green'][i % 4], of: [lab.straw, lab.water, lab.water][i % 3], powder: i % 4 === 3, full: 0.35 + (i % 4) * 0.14 }));
  });
  block(h, -SIDE_X + 0.36, 2.65, 0.4, 4.35);
  done();
}

/* ====================================================================== 12. the element store */

/** The places of the table: column and row of each element from 1 to 86, its f block left out. */
const PLACES = (() => {
  const out = []; for (const [row, cols] of [[0, [1, 18]], [1, [1, 2, 13, 14, 15, 16, 17, 18]], [2, [1, 2, 13, 14, 15, 16, 17, 18]], ...[3, 4, 5].map(k => [k, Array.from({ length: 18 }, (_, i) => i + 1)])]) for (const c of cols) out.push([c, row]);
  return out;
})();

export function elementStore(w, h) {
  const { L, M, lab, done, along, table } = laid(w, h), r = rng(1202);

  // BACK: the cabinet, an oak carcase with a place for each element in the table's own shape, a jar in each, glazed doors slid aside.
  along(0, () => {
    const nx = 18, ny = 6, dx = 0.262, dy = 0.3, W = nx * dx, y0 = 0.78, D = 0.3, X = c => (c - 9.5) * dx, Y = q => y0 + (ny - 1 - q) * dy;
    L.cupboards(-W / 2 - 0.06, W / 2 + 0.06, 0, { d: 0.44, h: y0 - 0.04, bays: 8 });
    L.board(W + 0.08, ny * dy + 0.08, 0.02, 0, y0 + ny * dy / 2, 0.01, { grain: 'x' });
    for (const s of [-1, 1]) L.board(0.04, ny * dy + 0.06, D, s * (W / 2 + 0.02), y0 + ny * dy / 2, D / 2, { grain: 'y' }); L.board(W + 0.16, 0.06, D + 0.06, 0, y0 + ny * dy + 0.05, D / 2, { c: 0.01 });
    for (let q = 0; q <= ny; q++) L.board(W, 0.014, D - 0.03, 0, y0 + q * dy - 0.007, D / 2); for (let c = 1; c < nx; c++) L.board(0.01, ny * dy, D - 0.04, -W / 2 + c * dx, y0 + ny * dy / 2, D / 2 - 0.005, { grain: 'y' });
    const metal = [lab.nickel, M.steel, M.gearSteel, M.darkSteel, M.copperIn, lab.brass];
    for (const [c, q] of PLACES) {
      const gas = c === 18 || (q === 0) || (q === 1 && c > 14), n = (c * 7 + q * 3) % 6; L.at(X(c) + (r() - 0.5) * 0.02, Y(q), 0.15, { ry: r() * 6 }, () => {
        if (gas) { L.lathe(lab.glass, [[0, 0.07], [0.03, 0.078], [0.042, 0.11], [0.03, 0.142], [0.008, 0.156], [0.005, 0.2], [0, 0.204]], 0, 0, 0, { n: 16 }); L.lathe(lab.cork, [[0, 0], [0.036, 0], [0.036, 0.016], [0.024, 0.07], [0.02, 0.078], [0.03, 0.084]], 0, 0, 0, { n: 14 }); return; }
        L.lathe(lab.glass, [[0, 0.002], [0.044, 0.002], [0.048, 0.01], [0.048, 0.13], [0.036, 0.15], [0.036, 0.165], [0.04, 0.168]], 0, 0, 0, { n: 16 }); L.lathe(lab.rubber, [[0, 0.17], [0.038, 0.168], [0.038, 0.19], [0, 0.192]], 0, 0, 0, { n: 14 });
        // Lumps, foil and powder: a metal to the left and the middle, darker and duller toward the right.
        if (c < 13 || (c < 16 && q > 3)) { const m = c === 11 && q === 3 ? M.copperIn : c === 11 && q === 5 ? lab.brass : metal[n % 4]; for (let i = 0; i < 4; i++) L.slab(m, 0.022 + r() * 0.02, 0.016 + r() * 0.018, 0.02 + r() * 0.02, (r() - 0.5) * 0.04, 0.016 + i * 0.012, (r() - 0.5) * 0.04, 0.004, [r() * 2, r() * 3, r()]); }
        else L.lathe([lab.black, lab.yellow, lab.rust, lab.white][c === 16 && q === 2 ? 1 : c === 15 && q === 2 ? 2 : c === 17 ? 3 : 0], [[0, 0.006], [0.043, 0.006], [0.044, 0.05 + n * 0.006], [0, 0.064 + n * 0.006]], 0, 0, 0, { n: 14 });
      });
      L.slab(lab.sheet, 0.07, 0.03, 0.001, X(c), Y(q) - 0.0 + 0.004, D - 0.012, 0, [0, 0, 0]);
    }
    // The glazed doors, slid back to the two ends, and the rail they run on.
    for (const y of [y0 - 0.02, y0 + ny * dy + 0.012]) L.slab(lab.brass, W + 0.1, 0.01, 0.02, 0, y, D + 0.02, 0.001);
    for (const s of [-1, 1]) L.at(s * (W / 2 - 0.5), y0, D + 0.025, () => { const a = 1.04, b = ny * dy; for (const q of [-1, 1]) { L.board(0.05, b, 0.022, q * (a / 2 - 0.025), b / 2, 0, { grain: 'y' }); L.board(a, 0.05, 0.022, 0, q > 0 ? b - 0.025 : 0.025, 0); } L.slab(lab.glass, a - 0.09, b - 0.09, 0.004, 0, b / 2, 0, 0); L.lathe(lab.brass, [[0, 0], [0.014, 0], [0.018, 0.012], [0.012, 0.022], [0, 0.024]], -s * (a / 2 - 0.025), b * 0.45, 0.011, { n: 14, rot: [H, 0, 0] }); });
  });
  block(h, 0, BACK + 0.25, 2.5, 0.28);

  // RIGHT: the hood with the chlorides under it, and the table beside it.
  along(1, () => {
    panel(L, { board: M.limed, iron: M.darkSteel, grooves: false }, -2.1, 0.3, 2.56);
    L.at(-0.9, 0, 0, () => {
      hood(L, lab, { board: M.limed, stone: M.benchStone, duct: M.darkSteel, iron: M.gearDark, red: M.paintRed }, 2.0, 2.5);
      L.at(-0.5, TOP, 0.34, () => L.bottle({ h: 0.25, kind: 'amber', powder: true, of: lab.white, full: 0.42 })); L.at(-0.2, TOP, 0.42, () => L.basin(0.06, { of: lab.white, level: 0.6 }));
      // A jar of the gas that came off it, its plate greased down; a second, empty.
      for (const [x, of] of [[0.12, lab.chlorine], [0.34, null]]) L.at(x, TOP, 0.3, () => { L.lathe(lab.glass, [[0, 0.003], [0.05, 0.003], [0.052, 0.01], [0.052, 0.19], [0.056, 0.2], [0.056, 0.204]], 0, 0, 0, { n: 26 }); if (of) L.lathe(of, [[0, 0.008], [0.048, 0.008], [0.048, 0.196], [0, 0.197]], 0, 0, 0, { n: 22 }); L.slab(lab.glass, 0.13, 0.005, 0.13, 0, 0.207, 0, 0.001); });
      L.at(0.62, TOP, 0.34, () => { L.tripod(0.18); L.bunsen({ h: 0.13 }); L.at(0, 0.184, 0, () => L.crucible(0.05, { of: lab.yellow, level: 0.5 })); });
    });
    table(0.45, 6.9, { seed: 21 });
    L.at(0.95, TOP, 0.3, () => L.balance()); L.at(1.4, TOP, 0.46, { ry: 0.2 }, () => L.weights([0]));
    L.at(1.95, TOP, 0.3, { ry: 0.05 }, () => L.tubeRack(9, [lab.white, lab.yellow, null, lab.rust, lab.black, lab.white, lab.blueSalt, null, lab.green].map(of => of && { of, powder: true, level: 0.28 })));
    // Ceramic dishes with a metal shaving and its oxide side by side, each on its card.
    for (let i = 0; i < 6; i++) L.at(2.55 + i * 0.3, TOP, 0.3 + (i % 2) * 0.12, () => { L.slab(lab.sheet, 0.2, 0.002, 0.12, 0, 0.001, 0, 0); L.at(-0.045, 0.002, 0, () => { L.basin(0.036, {}); for (let k = 0; k < 5; k++) L.slab([lab.nickel, M.steel, M.copperIn, lab.nickel, M.gearSteel, lab.brass][i], 0.03, 0.002, 0.008, (k % 2) * 0.01 - 0.005, 0.018 + k * 0.003, 0, 0, [0, k * 1.3, 0.2]); }); L.at(0.05, 0.002, 0, () => L.basin(0.036, { of: [lab.white, lab.rust, lab.black, lab.green, lab.yellow, lab.white][i], level: 0.55 })); });
    L.at(4.6, TOP, 0.42, { ry: -0.1 }, () => L.notebook()); L.at(5.0, TOP, 0.36, { ry: 0.3 }, () => L.papers(4)); L.at(5.4, TOP, 0.3, () => L.mortar(0.07, lab.black)); L.at(5.75, TOP, 0.28, () => L.washBottle(0.25)); for (const [x, q, s] of [[6.1, 0.24, 0.18], [6.3, 0.36, 0.14], [6.55, 0.22, 0.2]]) L.at(x, TOP, q, { ry: x * 3 }, () => L.open('beaker', s, {}));
    bottles(L, 0.6, 6.7, 1.56, 18, i => ({ h: [0.2, 0.23, 0.17, 0.21, 0.19][(i * 7) % 5], powder: i % 4 !== 1, kind: ['clear', 'amber', 'clear', 'amber'][i % 4], of: [lab.white, lab.yellow, lab.black, lab.rust, lab.white, lab.blueSalt, lab.green][(i * 5) % 7], full: 0.35 + (i % 4) * 0.14 }));
    bottles(L, 0.6, 6.7, 1.98, 15, i => ({ h: [0.19, 0.22, 0.24, 0.17][(i * 3) % 4], powder: i % 3 === 0, kind: ['amber', 'green', 'amber', 'clear'][i % 4], of: [lab.white, lab.straw, lab.water][i % 3], full: 0.4 + (i % 5) * 0.1 }));
  });
  block(h, SIDE_X - 0.42, -0.9, 0.44, 1.1); block(h, SIDE_X - 0.36, 3.67, 0.4, 3.3);

  // LEFT: the muffle furnace on its stand with the tongs and trays, then a rack of metal stock in bar and sheet.
  along(-1, () => {
    table(-4.3, 1.9, { seed: 22 });
    L.at(0.9, TOP, 0.36, () => {
      for (const s of [-1, 1]) for (const q of [-1, 1]) L.slab(M.gearDark, 0.05, 0.06, 0.05, s * 0.24, 0.03, q * 0.2, 0.004); L.slab(M.enamel, 0.62, 0.5, 0.52, 0, 0.31, -0.02, 0.02); L.slab(M.gearDark, 0.5, 0.38, 0.03, 0, 0.32, 0.25, 0.01); L.slab(lab.bisque, 0.34, 0.24, 0.02, 0, 0.32, 0.262, 0.01); L.slab(lab.black, 0.26, 0.16, 0.012, 0, 0.32, 0.27, 0.004);
      // Its brick door, let down on the sill; a crucible standing in the mouth.
      L.slab(lab.bisque, 0.3, 0.05, 0.2, 0, 0.17, 0.36, 0.01); L.slab(M.gearDark, 0.34, 0.016, 0.22, 0, 0.138, 0.36, 0.004); L.at(0.02, 0.195, 0.36, () => L.crucible(0.055, { of: lab.black, level: 0.6 })); L.lathe(lab.brass, [[0, 0], [0.05, 0], [0.05, 0.02], [0, 0.022]], 0.2, 0.52, 0.246, { n: 24, rot: [H, 0, 0] }); L.lathe(M.darkSteel, [[0.05, 0], [0.05, 0.5], [0.056, 0.5]], -0.1, 0.56, -0.1, { n: 20 });
    });
    L.at(0.2, TOP, 0.42, { ry: 0.5 }, () => L.tongs()); L.slab(lab.bisque, 0.34, 0.03, 0.26, -0.15, TOP + 0.015, 0.32, 0.004); for (const x of [-0.24, -0.12, 0.0]) L.at(x - 0.02, TOP + 0.03, 0.3, () => L.crucible(0.045, { lid: x < -0.2, of: [lab.white, lab.rust, lab.black][Math.round((x + 0.24) / 0.12)], level: 0.5 }));
    for (let i = 0; i < 6; i++) L.at(-0.8 - i * 0.16, TOP, 0.26 + (i % 2) * 0.1, { ry: i }, () => L.slab([lab.nickel, M.copperIn, M.steel, lab.brass, M.gearSteel, M.darkSteel][i], 0.09, 0.05, 0.16, 0, 0.025, 0, 0.01));
    L.at(-2.2, TOP, 0.3, () => L.cylinder(0.32, { of: lab.water, level: 0.55 })); L.at(-2.5, TOP, 0.3, () => L.open('conical', 0.2, { of: lab.blue, level: 0.4 })); L.at(-2.75, TOP, 0.36, () => L.open('conical', 0.18, { of: lab.straw, level: 0.35 })); L.at(-3.2, TOP, 0.34, () => L.sink(0.46, 0.38)); L.at(-3.2, TOP, 0.07, () => L.swanTap(0.34)); L.at(-3.85, TOP, 0.4, { ry: 0.2 }, () => L.cloth());
    bottles(L, -4.1, 0.3, 1.56, 13, i => ({ h: [0.2, 0.18, 0.23, 0.21][(i * 3) % 4], powder: i % 3 !== 2, kind: ['amber', 'clear', 'clear'][i % 3], of: [lab.white, lab.rust, lab.black, lab.yellow, lab.water][(i * 3) % 5], full: 0.4 + (i % 4) * 0.12 })); bottles(L, -4.1, 0.3, 1.98, 12, i => ({ h: [0.24, 0.2, 0.18][i % 3], kind: ['clear', 'amber', 'green'][i % 3], of: [lab.water, lab.straw, lab.blue][(i * 2) % 3], full: 0.3 + (i % 4) * 0.15 }));
    // The stock: uprights with arms, rounds and flats on them, sheets on edge below.
    for (const x of [-6.7, -5.7, -4.75]) { L.slab(M.darkSteel, 0.07, 2.3, 0.07, x, 1.15, 0.05, 0.004); for (let k = 0; k < 5; k++) L.slab(M.darkSteel, 0.05, 0.05, 0.42, x, 0.55 + k * 0.38, 0.27, 0.004, [-0.06, 0, 0]); L.slab(M.darkSteel, 0.1, 0.05, 0.5, x, 0.025, 0.25, 0.004); }
    const stock = [M.steel, lab.brass, M.copperIn, lab.nickel, M.gearSteel]; for (let k = 0; k < 5; k++) for (let i = 0; i < 6; i++) { const q = 0.016 + r() * 0.016, a = -6.95 + r() * 0.15, b = -4.6 + r() * 0.15, y = 0.595 + k * 0.38 - i * 0.0036 + q, z = 0.1 + i * 0.062; if (i % 3) L.rod(stock[k], [a, y, z], [b, y, z], q, 12); else L.slab(stock[k], b - a, q * 1.2, 0.05, (a + b) / 2, y - q * 0.4, z, 0.002); }
    for (let i = 0; i < 5; i++) L.slab(stock[(i * 2) % 5], 1.5 + r() * 0.5, 0.36 + r() * 0.1, 0.008, -5.7, 0.26, 0.12 + i * 0.055, 0.001, [-0.08, 0, 0]);
  });
  block(h, -SIDE_X + 0.36, 1.2, 0.4, 3.2); block(h, -SIDE_X + 0.28, 5.75, 0.32, 1.3);
  done();
}
