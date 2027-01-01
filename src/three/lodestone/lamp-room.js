/**
 * lodestone/lamp-room.js — What stands in the lamp pocket (host 7, `stations.js` starts and finishes it): the working where silicon is pulled, sawn and tried.
 *
 *   back    the crystal puller: a water-cooled steel chamber on its frame, the lift column over it, a finished boule on a cradle, the control cabinet
 *   right   the slicing table: the saw, wafers in their cradles, etching trays, the four-point probe with its hotplate and meter
 *   left    the panel that gives nothing, on its stand under a bank of heat lamps, its leads run to a moving-coil meter
 *
 * THE HOST FRAME is `stations.js`'s: origin on the floor under the plate, +z to the mouth, +x to the player's right. Nothing stands in the lane (|x| < 2.8 from z 0.65 out).
 */

import { tableware, splashback, panel, bottles, TOP } from '../lib/lab-table.js';
import { PI } from './build.js';

const H = PI / 2;

/** A wafer standing on its edge at (x, y, z), its face along x: silicon ground flat, a notch of it missing. */
const wafer = (L, mat, r, x, y, z) => L.lathe(mat, [[0, -0.0009], [r, -0.0009], [r, 0.0009], [0, 0.0009]], x, y + r, z, { n: 34, rot: [0, 0, H] });
/** A pulled crystal lying along x: the thin neck, the shoulder, the long ridged body, the tail. */
const boule = (L, mat, r, len, x, y, z) => {
  const P = [[0, 0], [r * 0.08, 0.002], [r * 0.08, len * 0.1], [r * 0.3, len * 0.13], [r * 0.82, len * 0.18], [r, len * 0.23]];
  for (let i = 1; i < 30; i++) P.push([r * (1 + 0.012 * Math.sin(i * 2.4)), len * (0.23 + 0.62 * i / 30)]);
  P.push([r * 0.96, len * 0.86], [r * 0.5, len * 0.95], [0, len]); L.lathe(mat, P, x, y, z, { n: 40, rot: [0, 0, -H] });
};

/** A moving-coil meter on a sloped case, its needle at `at` (0 to 1). */
function meter(L, M, lab, at) {
  L.slab(M.caseDark, 0.24, 0.1, 0.2, 0, 0.05, 0, 0.01); L.at(0, 0.1, -0.02, { rot: [-0.5, 0, 0] }, () => {
    L.slab(M.caseDark, 0.24, 0.17, 0.05, 0, 0.085, 0, 0.01); L.slab(lab.sheet, 0.19, 0.11, 0.002, 0, 0.1, 0.0262, 0);
    for (let i = 0; i <= 20; i++) { const a = (i / 20 - 0.5) * 1.5, r0 = 0.082, r1 = i % 5 ? 0.088 : 0.094; L.rod(lab.ink, [Math.sin(a) * r0, 0.05 + Math.cos(a) * r0, 0.0276], [Math.sin(a) * r1, 0.05 + Math.cos(a) * r1, 0.0276], 0.0006, 4); }
    const a = (at - 0.5) * 1.5; L.rod(lab.ink, [0, 0.05, 0.029], [Math.sin(a) * 0.087, 0.05 + Math.cos(a) * 0.087, 0.029], 0.0008, 5); L.lathe(M.caseDark, [[0, 0], [0.012, 0], [0.01, 0.008], [0, 0.009]], 0, 0.05, 0.026, { n: 14, rot: [H, 0, 0] });
    L.slab(lab.glass, 0.2, 0.12, 0.002, 0, 0.1, 0.034, 0);
  });
  for (const s of [-1, 1]) L.lathe(lab.brass, [[0, 0], [0.012, 0], [0.012, 0.008], [0.006, 0.012], [0.011, 0.018], [0.011, 0.028], [0, 0.03]], s * 0.085, 0.1, 0.075, { n: 12 });
}

export function furnishLampRoom(w, h) {
  // Brass, bright metal and black rubber are the world's own here, and what is made of any of the world's materials goes in with the host's works.
  const { F, M, room } = h, lab = { ...w.lab, brass: M.brass, nickel: M.bright, rubber: M.rubber, black: M.rubber, ink: M.caseDark, white: w.lab.china }, own = g => w.ctx.own(g);
  const keys = new Map(Object.entries(M).map(([k, m]) => [m, k])), take = (g, m) => { if (!keys.has(m)) return false; F.add(keys.get(m), g); return true; };
  const { L, done } = tableware({ mats: { ...M, steelBright: M.bright }, lab, wood: M.timber, own, group: h.g, shadow: false, detail: 0.48, take });
  const side = room.x1 - 0.18, zb = room.z0;

  /* ------------------------------------------------ the puller, behind the plate */
  const px = -1.25, pz = zb + 1.05;
  F.box('concrete', 2.1, 0.14, 1.7, px, 0.07, pz);
  for (const x of [-0.78, 0.78]) for (const z of [-0.62, 0.62]) { F.box('darkSteel', 0.12, 0.78, 0.12, px + x, 0.53, pz + z); F.box('darkSteel', 0.24, 0.02, 0.24, px + x, 0.15, pz + z); F.cyl('bright', 0.016, 0.016, 0.05, 6, px + x + 0.08, 0.18, pz + z + 0.08); }
  for (const z of [-0.62, 0.62]) F.iBeam('darkSteel', [px - 0.9, 0.98, pz + z], [px + 0.9, 0.98, pz + z], 0.14, 0.1); F.box('darkSteel', 1.8, 0.03, 1.44, px, 1.06, pz);
  // The chamber: double-walled steel, its flanges bolted, a cooling coil let into the wall, a port to watch the melt by.
  F.lathe('steel', [[0, 0], [0.6, 0], [0.66, 0.01], [0.66, 0.07], [0.56, 0.08], [0.56, 0.8], [0.66, 0.81], [0.66, 0.93], [0.57, 0.94], [0.52, 1.04], [0.4, 1.16], [0.24, 1.24], [0.19, 1.26], [0.19, 1.32], [0.27, 1.33], [0.27, 1.4], [0.15, 1.41], [0.15, 2.35], [0.21, 2.36], [0.21, 2.43], [0, 2.44]], px, 1.075, pz, 44);
  for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2; for (const y of [1.15, 2.01]) F.cyl('bright', 0.017, 0.017, 0.05, 6, px + Math.cos(a) * 0.61, y, pz + Math.sin(a) * 0.61); } F.ring('darkSteel', 0.662, 0.006, px, 1.945, pz, PI / 2, 0, 44);
  for (let i = 0; i < 6; i++) F.ring('copper', 0.575, 0.017, px, 1.26 + i * 0.1, pz, PI / 2, 0, 44);
  F.turned(px, 1.5, pz + 0.52, H, 0, 0, () => { F.lathe('steel', [[0.11, 0], [0.11, 0.12], [0.16, 0.13], [0.16, 0.17], [0.1, 0.18], [0.1, 0.17], [0, 0.165]], 0, 0, 0, 28); F.cyl('pane', 0.098, 0.098, 0.006, 28, 0, 0.171, 0); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; F.cyl('bright', 0.01, 0.01, 0.02, 6, Math.cos(a) * 0.135, 0.18, Math.sin(a) * 0.135); } });
  F.turned(px + 0.36, 2.2, pz + 0.26, 0.85, 0.94, 0, () => { F.lathe('steel', [[0.06, 0], [0.06, 0.16], [0.09, 0.165], [0.09, 0.19], [0, 0.192]], 0, 0, 0, 20); F.cyl('pane', 0.055, 0.055, 0.006, 20, 0, 0.194, 0); });
  // The lift: two bright guide columns with a ball screw between, the carriage and the motor that turns the seed.
  for (const s of [-1, 1]) F.tube('bright', [px + s * 0.34, 2.3, pz - 0.42], [px + s * 0.34, 4.25, pz - 0.42], 0.028, 14); F.box('darkSteel', 0.95, 0.06, 0.22, px, 2.3, pz - 0.42); F.box('darkSteel', 0.95, 0.08, 0.22, px, 4.27, pz - 0.42);
  F.tube('steel', [px, 2.32, pz - 0.42], [px, 4.25, pz - 0.42], 0.02, 10); for (let i = 0; i < 60; i++) F.ring('steel', 0.021, 0.0035, px, 2.34 + i * 0.032, pz - 0.42, PI / 2 + 0.06, 0, 10);
  F.box('ironBox', 0.86, 0.3, 0.16, px, 3.7, pz - 0.38); F.box('ironBox', 0.3, 0.1, 0.5, px, 3.62, pz - 0.14); F.cyl('ironBox', 0.11, 0.11, 0.28, 22, px, 3.81, pz); F.cyl('bright', 0.03, 0.03, 0.14, 14, px, 3.58, pz); F.motor('ironBox', px + 0.58, 4.34, pz - 0.42, 0.36, 0.1, 0); for (const s of [-1, 1]) F.beam('darkSteel', [px + s * 0.42, 1.1, pz - 0.6], [px + s * 0.42, 4.25, pz - 0.5], 0.06, 0.06);
  // Its water and its vacuum: two rubber lines with cocks, a fat bellows line to the pump on the slab.
  for (const [s, y] of [[-1, 1.26], [1, 1.78]]) { F.path('rubber', [[px + s * 0.58, y, pz + 0.1], [px + s * 0.85, y - 0.05, pz + 0.05], [px + s * 0.95, 0.7, pz - 0.2], [px + s * 1.0, 0.2, pz - 0.55], [px + s * 1.0, 0.1, zb + 0.15]], 0.026, 9); F.valve(px + s * 0.86, y - 0.02, pz + 0.06, 0.035); }
  F.path('steel', [[px - 0.55, 1.5, pz - 0.2], [px - 0.85, 1.5, pz - 0.3], [px - 1.1, 1.3, pz - 0.3], [px - 1.25, 0.85, pz - 0.2], [px - 1.3, 0.62, pz - 0.1]], 0.05, 14); F.box('concrete', 0.8, 0.1, 1.0, px - 1.5, 0.05, pz); F.cyl('ironBox', 0.24, 0.24, 0.5, 26, px - 1.42, 0.36, pz - 0.1); F.motor('ironBox', px - 1.5, 0.28, pz + 0.3, 0.5, 0.15, H);
  h.solid(px, pz, 1.1, 0.88); h.solid(px - 1.5, pz, 0.42, 0.52);
  // The control cabinet: dials, two recorders, a row of switches, hazard at the foot.
  const cx = 1.15, cz = zb + 0.62; F.box('ironBox', 1.1, 1.95, 0.62, cx, 1.03, cz); F.box('darkSteel', 1.14, 0.1, 0.66, cx, 0.05, cz); F.box('paintGrey', 1.0, 0.86, 0.02, cx, 1.5, cz + 0.315); F.box('paintGrey', 1.0, 0.86, 0.02, cx, 0.58, cz + 0.315);
  for (let i = 0; i < 4; i++) F.gauge(cx - 0.36 + i * 0.24, 1.78, cz + 0.33, 0.085); for (const s of [-1, 1]) { F.box('caseDark', 0.36, 0.26, 0.05, cx + s * 0.24, 1.46, cz + 0.34); F.box('paintWhite', 0.3, 0.18, 0.004, cx + s * 0.24, 1.46, cz + 0.367, 0, 0, 0, 0); F.path('rubber', Array.from({ length: 12 }, (_, i) => [cx + s * 0.24 - 0.13 + i * 0.024, 1.46 + Math.sin(i * 1.1 + s) * 0.018 + i * 0.003, cz + 0.371]), 0.0016, 4); }
  for (let i = 0; i < 8; i++) { F.cyl('bright', 0.016, 0.016, 0.012, 12, cx - 0.42 + i * 0.12, 1.2, cz + 0.33, H); F.cyl(i % 3 ? 'caseDark' : 'paintRed', 0.011, 0.014, 0.03, 10, cx - 0.42 + i * 0.12, 1.2, cz + 0.35, H); } F.box('darkSteel', 0.03, 0.16, 0.03, cx + 0.42, 0.6, cz + 0.34); for (let i = 0; i < 7; i++) F.box('darkSteel', 0.6, 0.012, 0.012, cx - 0.1, 0.3 + i * 0.045, cz + 0.33, 0, 0, 0, 0);
  F.path('rubber', [[cx - 0.45, 1.95, cz], [cx - 0.5, 2.5, cz - 0.05], [px + 0.9, 2.55, pz - 0.5], [px + 0.45, 2.3, pz - 0.45]], 0.03, 8); h.solid(cx, cz, 0.58, 0.34);
  // A boule on a timber cradle by the cabinet, its end catching the lamp.
  L.at(2.95, 0, zb + 0.62, { ry: 0.12 }, () => { for (const s of [-1, 1]) { for (const q of [-0.2, 0.2]) L.board(0.06, 0.72, 0.06, s * 0.5, 0.36, q, { grain: 'y' }); L.board(0.06, 0.07, 0.5, s * 0.5, 0.73, 0, { grain: 'z' }); L.board(0.08, 0.12, 0.34, s * 0.32, 0.86, 0, { grain: 'z' }); } L.board(1.16, 0.045, 0.52, 0, 0.785, 0); boule(L, lab.silicon, 0.1, 1.05, -0.5, 1.01, 0); });
  h.solid(2.95, zb + 0.62, 0.62, 0.32);

  /* ------------------------------------------------ the slicing table, right */
  const wall = (s, fn) => L.at(s * side, 0, 0, { ry: -s * H }, fn);
  wall(1, () => {
    const a0 = -2.9, a1 = 5.3; panel(L, { board: M.paintWhite, iron: M.darkSteel, grooves: true }, a0 - 0.06, a1 + 0.06, 2.45); L.cupboards(a0, a1, 0, { d: 0.7, bays: 13, stone: M.magnetite, metal: lab.nickel }); splashback(L, lab, a0, a1, TOP, TOP + 0.48, 31);
    // The saw: a disc in a hood over a tray, the boule clamped to a table that feeds it along.
    L.at(-1.75, TOP, 0.36, () => {
      L.slab(M.ironBox, 1.15, 0.07, 0.58, 0, 0.035, 0, 0.01); L.slab(M.bright, 1.02, 0.03, 0.46, 0, 0.08, 0, 0.004); for (const q of [-0.13, 0.13]) L.slab(M.bright, 1.0, 0.026, 0.03, 0, 0.108, q, 0.002);
      L.slab(M.ironBox, 0.18, 0.5, 0.16, 0.2, 0.33, -0.2, 0.012); L.slab(M.ironBox, 0.16, 0.14, 0.36, 0.2, 0.5, -0.06, 0.012); L.lathe(lab.nickel, [[0, -0.001], [0.155, -0.001], [0.155, 0.001], [0, 0.001]], 0.07, 0.42, 0.04, { n: 44, rot: [0, 0, H] }); L.lathe(M.bright, [[0, -0.02], [0.045, -0.02], [0.045, 0.02], [0, 0.02]], 0.07, 0.42, 0.04, { n: 24, rot: [0, 0, H] }); L.lathe(M.bright, [[0, 0], [0.018, 0], [0.018, 0.1], [0, 0.1]], 0.07, 0.42, 0.04, { n: 14, rot: [0, 0, -H] });
      L.slab(lab.glass, 0.1, 0.2, 0.34, 0.06, 0.52, 0.04, 0.002); L.slab(M.bright, 0.5, 0.03, 0.22, -0.2, 0.135, 0.04, 0.003); for (const x of [-0.36, -0.12]) L.board(0.06, 0.08, 0.18, x, 0.19, 0.04); boule(L, lab.silicon, 0.07, 0.56, -0.5, 0.29, 0.04);
      L.lathe(M.castIron, [[0, 0], [0.075, 0], [0.08, 0.01], [0.08, 0.022], [0.06, 0.026], [0, 0.026]], -0.58, 0.09, 0.0, { n: 30, rot: [0, 0, H] }); L.rod(lab.brass, [-0.6, 0.15, 0], [-0.66, 0.15, 0], 0.009, 10); L.bent(lab.gum, [[0.28, 0.62, -0.1], [0.24, 0.7, 0.0], [0.12, 0.66, 0.04], [0.08, 0.585, 0.04]], 0.007, 8, 14);
    });
    // Wafers on edge in their cradles, as sawn and then polished.
    for (const [x, m, r] of [[-0.75, lab.silicon, 0.07], [-0.35, lab.silicon, 0.07], [0.05, lab.wafer, 0.07]]) L.at(x, TOP, 0.34, { ry: 0.05 }, () => { for (const q of [-0.05, 0.05]) L.slab(lab.white, 0.3, 0.05, 0.012, 0, 0.03, q, 0.002); for (const s of [-1, 1]) L.slab(lab.white, 0.012, 0.06, 0.13, s * 0.15, 0.03, 0, 0.002); for (let i = 0; i < 16; i++) if (i % 7 !== 4) wafer(L, m, r, -0.13 + i * 0.0173, 0.012, 0); });
    // Etching trays, a beaker of acid in each, tongs across one.
    for (const [x, of] of [[0.55, lab.water], [0.98, lab.straw]]) L.at(x, TOP, 0.34, () => { const a = 0.34, d = 0.28, t = 0.014; L.slab(lab.white, a, t, d, 0, t / 2, 0, 0.004); for (const s of [-1, 1]) { L.slab(lab.white, a, 0.07, t, 0, 0.035, s * (d - t) / 2, 0.004); L.slab(lab.white, t, 0.07, d, s * (a - t) / 2, 0.035, 0, 0.004); } L.slab(of, a - t * 2, 0.03, d - t * 2, 0, 0.03, 0, 0.001); L.lathe(lab.wafer, [[0, 0], [0.07, 0], [0.07, 0.0018], [0, 0.0018]], -0.05, 0.017, 0, { n: 32 }); }); L.at(1.02, TOP + 0.075, 0.38, { ry: 0.7 }, () => L.tongs());
    // The four-point probe: a hotplate with a chip on it, an arm let down on the chip, its meter.
    L.at(1.75, TOP, 0.34, () => { L.slab(M.ironBox, 0.3, 0.09, 0.3, 0, 0.05, 0, 0.012); L.slab(lab.china, 0.22, 0.012, 0.22, 0, 0.101, 0, 0.003); L.lathe(M.caseDark, [[0, 0], [0.02, 0], [0.017, 0.02], [0, 0.022]], 0.08, 0.05, 0.15, { n: 18, rot: [H, 0, 0] }); L.slab(lab.silicon, 0.07, 0.006, 0.05, 0, 0.11, 0, 0.001); L.lathe(lab.nickel, [[0, 0], [0.011, 0], [0.011, 0.34], [0, 0.34]], 0.18, 0.02, -0.14, { n: 14 }); L.rod(lab.nickel, [0.18, 0.28, -0.14], [0.0, 0.24, 0], 0.007, 10); L.slab(lab.rubber, 0.06, 0.04, 0.022, 0, 0.225, 0, 0.003); for (let i = 0; i < 4; i++) L.rod(lab.brass, [-0.018 + i * 0.012, 0.205, 0], [-0.015 + i * 0.01, 0.114, 0], 0.0013, 5); });
    L.at(2.2, TOP, 0.34, { ry: -0.1 }, () => meter(L, M, lab, 0.62)); for (const s of [0, 1]) L.bent(s ? lab.rubber : lab.gum, [[1.75, TOP + 0.24, 0.34], [1.86, TOP + 0.3, 0.42], [1.97, TOP + 0.02, 0.56 - s * 0.05], [2.08 + s * 0.17, TOP + 0.03, 0.52], [2.12 + s * 0.17, TOP + 0.125, 0.43]], 0.003, 6, 24);
    // Small stoppered bottles of what goes in by the speck: phosphorus, boron, arsenic.
    L.at(2.75, TOP, 0.22, () => { L.board(0.44, 0.03, 0.14, 0, 0.015, 0); for (let i = 0; i < 5; i++) L.at(-0.16 + i * 0.08, 0.03, 0, () => L.bottle({ h: 0.09, kind: i % 2 ? 'amber' : 'clear', powder: true, of: [lab.white, lab.rust, lab.black, lab.white, lab.yellow][i], full: 0.3 })); });
    L.at(3.3, TOP, 0.3, () => L.balance()); L.at(3.8, TOP, 0.44, { ry: 0.15 }, () => L.notebook()); L.at(4.45, TOP, 0.34, () => L.sink(0.46, 0.38)); L.at(4.45, TOP, 0.07, () => L.swanTap(0.32)); L.at(4.95, TOP, 0.3, () => L.washBottle(0.25));
    bottles(L, a0 + 0.1, a1 - 0.1, 1.6, 20, i => ({ h: [0.2, 0.23, 0.17, 0.21][(i * 7) % 4], powder: i % 3 === 1, kind: ['amber', 'clear', 'green', 'clear'][i % 4], of: [lab.water, lab.black, lab.straw, lab.white, lab.water][(i * 3) % 5], full: 0.32 + (i % 5) * 0.12 }));
    bottles(L, a0 + 0.1, a1 - 0.1, 2.02, 17, i => ({ h: [0.22, 0.18, 0.24][(i * 5) % 3], powder: i % 4 === 2, kind: ['clear', 'amber', 'amber', 'green'][i % 4], of: [lab.white, lab.water, lab.straw][i % 3], full: 0.4 + (i % 4) * 0.12 }));
  });
  h.solid(side - 0.36, 1.2, 0.4, 4.18);

  /* ------------------------------------------------ the panel under its lamps, left */
  F.at(-side + 1.02, 0, 1.15, H, () => {
    // The stand: a tilted table of angle steel on two trestles.
    const tilt = 0.5, W = 2.16, D = 1.26;
    for (const s of [-1, 1]) { F.angle('darkSteel', [s * 0.86, 0, 0.5], [s * 0.86, 0.78, 0.5], 0.05, 0.006); F.angle('darkSteel', [s * 0.86, 0, -0.5], [s * 0.86, 1.34, -0.5], 0.05, 0.006); F.angle('darkSteel', [s * 0.86, 0.2, -0.5], [s * 0.86, 0.2, 0.5], 0.04, 0.006); F.angle('darkSteel', [s * 0.86, 0.22, 0.48], [s * 0.86, 1.0, -0.48], 0.03, 0.005); for (const z of [-0.5, 0.5]) F.box('rubber', 0.09, 0.02, 0.09, s * 0.86, 0.01, z); } for (const [y, z] of [[0.2, 0.5], [0.2, -0.5]]) F.angle('darkSteel', [-0.86, y, z], [0.86, y, z], 0.04, 0.006);
    F.turned(0, 1.09, 0, tilt, 0, 0, () => {
      for (const s of [-1, 1]) { F.box('bright', W, 0.05, 0.035, 0, 0, s * (D / 2 - 0.017)); F.box('bright', 0.035, 0.05, D - 0.07, s * (W / 2 - 0.017), 0, 0); } F.box('paintWhite', W - 0.07, 0.006, D - 0.07, 0, 0.006, 0, 0, 0, 0, 0);
      // Eight by five cells, square with their corners off, two bright ribbons and fine fingers on each.
      const nx = 8, nz = 5, c = 0.236, gx = 0.253, gz = 0.234; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const x = (i - (nx - 1) / 2) * gx, z = (k - (nz - 1) / 2) * gz, q = c / 2, e = 0.026, qz = q * 0.93; F.prism('cell', [[-q + e, -qz], [q - e, -qz], [q, -qz + e], [q, qz - e], [q - e, qz], [-q + e, qz], [-q, qz - e], [-q, -qz + e]], 0.003, g => { g.rotateX(-H); g.translate(x, 0.0095, z); }); for (let f = 0; f < 11; f++) F.box('sash', c * 0.97, 0.0007, 0.0012, x, 0.0131, z - qz * 0.88 + f * qz * 0.176, 0, 0, 0, 0); }
      for (let i = 0; i < nx; i++) for (const s of [-1, 1]) F.box('bright', 0.005, 0.0012, D - 0.1, (i - (nx - 1) / 2) * gx + s * 0.055, 0.0138, 0, 0, 0, 0, 0);
      F.box('glass', W - 0.07, 0.004, D - 0.07, 0, 0.021, 0, 0, 0, 0, 0); F.box('caseDark', 0.2, 0.04, 0.14, 0.5, -0.03, -0.36);
    });
    // The heat lamps: six red-dark reflector bulbs in spun hoods on two rails, a chain at each end to set their height.
    for (const s of [-1, 1]) { F.tube('steel', [s * 1.24, 0.02, -0.66], [s * 1.24, 2.62, -0.66], 0.03, 12); F.cyl('castIron', 0.17, 0.2, 0.05, 20, s * 1.24, 0.025, -0.66); F.tube('steel', [s * 1.24, 2.6, -0.68], [s * 1.24, 2.6, 0.5], 0.024, 10); F.ball('steel', 0.04, s * 1.24, 2.6, -0.66, 1, 12); for (const z of [-0.2, 0.36]) F.chain('darkSteel', [s * 1.24, 2.58, z], [s * 1.24, 2.3 - (z > 0 ? 0.16 : 0), z], 0.008); }
    for (const [z, y] of [[-0.2, 2.3], [0.36, 2.14]]) { F.box('steel', 2.56, 0.04, 0.04, 0, y, z); for (const x of [-0.78, 0, 0.78]) F.turned(x, y - 0.02, z, 0.42, 0, 0, () => { F.cyl('caseDark', 0.03, 0.03, 0.09, 16, 0, -0.045, 0); F.lathe('bright', [[0.032, -0.09], [0.06, -0.11], [0.12, -0.2], [0.135, -0.26], [0.13, -0.26], [0.115, -0.2], [0.056, -0.115], [0.03, -0.096]], 0, 0, 0, 26); F.lathe('heatLamp', [[0.02, -0.1], [0.05, -0.13], [0.085, -0.2], [0.088, -0.225], [0.06, -0.245], [0, -0.252]], 0, 0, 0, 22); }); F.path('rubber', [[-1.2, y + 0.03, z], [-0.78, y + 0.03, z], [0, y + 0.035, z], [0.78, y + 0.03, z], [1.2, y + 0.03, z], [1.24, y - 0.2, -0.5], [1.26, 0.9, -0.6], [1.3, 0.06, -0.62]], 0.012, 7); }
  });
  h.solid(-side + 1.02, 1.15, 0.84, 1.4);
  // The meter the panel is wired to, on a small table toward the mouth: its needle lies on zero.
  L.at(-side + 0.62, 0, 3.25, { ry: H }, () => {
    for (const s of [-1, 1]) for (const q of [-0.26, 0.26]) L.board(0.055, 0.78, 0.055, s * 0.5, 0.39, q, { grain: 'y' }); L.board(1.14, 0.04, 0.66, 0, 0.8, 0); for (const q of [-0.26, 0.26]) L.board(1.0, 0.08, 0.025, 0, 0.73, q);
    L.at(-0.25, 0.82, 0, { ry: 0.1 }, () => meter(L, M, lab, 0.0)); L.at(0.22, 0.82, 0.06, { ry: -0.25 }, () => L.notebook()); L.at(0.42, 0.82, -0.2, () => L.washBottle(0.2));
  });
  F.path('rubber', [[-side + 1.4, 0.98, 1.7], [-side + 1.0, 0.5, 2.1], [-side + 0.9, 0.05, 2.4], [-side + 0.7, 0.05, 2.62], [-side + 0.45, 0.5, 2.68], [-side + 0.5, 0.86, 2.9], [-side + 0.68, 0.95, 3.4]], 0.009, 7); h.solid(-side + 0.62, 3.25, 0.36, 0.6);
  // Cylinders of argon against the rock, and the crates the panels came in.
  for (let i = 0; i < 3; i++) L.at(-side + 0.3, 0, -3.1 + i * 0.36, { ry: i }, () => L.gasCylinder([M.ironBox, M.plant, M.ironBox][i], { h: 1.4, r: 0.12, reg: i === 1, cap: i !== 1, band: lab.brass })); F.tube('bright', [-side + 0.18, 1.0, -3.35], [-side + 0.46, 1.0, -2.9], 0.006, 5); h.solid(-side + 0.3, -2.74, 0.18, 0.56);
  for (let i = 0; i < 4; i++) F.at(-side + 0.42, 0, 5.1 + i * 0.16, 0.0, () => { F.turned(0, 0.72, 0, 0.06, 0, 0, () => { F.box('timber', 0.9, 1.4, 0.03, 0, 0, 0); for (const s of [-1, 1]) { F.box('timberDark', 0.9, 0.09, 0.02, 0, s * 0.5, 0.026); F.box('timberDark', 0.09, 1.4, 0.02, s * 0.4, 0, 0.046); } }); }); h.solid(-side + 0.42, 5.36, 0.46, 0.36);
  done();
}
