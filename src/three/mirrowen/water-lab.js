/**
 * mirrowen/water-lab.js — THE WATER LABORATORY (site-7, q11-measure, Measuring and Making), and what every bench of the harbour keeps beside its cased
 * instrument. A brick house on the main quay where the wells' water is tested. Under the long window, on one painted bench: burettes in their stands,
 * one blue solution let down five times over, the meter that reads how much light each lets through, the filter flask and its pump, the sink. The
 * balance on its own stone to the left; the drying oven and the samples as they came in to the right. Glass, joinery and small metalwork: `labware.js`.
 */

import { labware } from '../labware.js';

const H = Math.PI / 2;
/** The grey boards' picture: five planks up a 1.5 m tile, the grain running up it. */
const LAY = { along: 'v', planks: 5, tile: 1.5, from: 0.5 };

/** What stands beside the case, by the bench's subject, about its own middle. */
const STANDS = {
  window(L, M) {                              // sealed jars of the one stuff, a lens on its stand before them
    for (const [i, of] of [M.white, M.water, null].entries()) L.at(-0.2 + i * 0.17, 0, -0.03, () => L.bottle({ h: 0.23, r: 0.055, of, powder: i === 0, full: 0.6, stop: 'glass', tag: false }));
    L.at(0.32, 0, 0.06, () => { L.lathe(M.iron, L.soft([[0, 0], [0.06, 0], [0.06, 0.012], [0.012, 0.024], [0.008, 0.2]], 0.004), 0, 0, 0, { n: 22 }); L.ring(M.brass, 0.062, 0.006, 0, 0.262, 0); L.lathe(M.glass, [[0.058, 0], [0.04, 0.008], [0, 0.012]], 0, 0.262, 0, { n: 26, rot: [H, 0, 0] }); });
  },
  probe(L, M) {                               // a spring balance hung from a stand, pulling at a slip of card
    L.at(0, 0, -0.06, () => { L.stand(0.6, { w: 0.2, d: 0.26 }); L.clamp(0.55, 0.1, 0.012); L.lathe(M.brass, L.soft([[0, 0.24], [0.016, 0.24], [0.016, 0.44], [0.006, 0.46], [0.006, 0.52]], 0.004), 0, 0, 0.1, { n: 16 }); L.slab(M.sheet, 0.014, 0.15, 0.002, 0, 0.34, 0.117, 0); for (let i = 0; i < 9; i++) L.slab(M.ink, i % 4 ? 0.006 : 0.011, 0.0012, 0.001, 0, 0.28 + i * 0.015, 0.1186, 0); L.bent(M.steelBright, [[0, 0.24, 0.1], [0, 0.2, 0.1], [0.012, 0.18, 0.1], [0, 0.166, 0.1], [-0.01, 0.178, 0.1]], 0.0028, 6, 18); L.slab(M.paper, 0.06, 0.12, 0.002, 0, 0.11, 0.1, 0.0005); });
    L.at(0.26, 0, 0.05, () => L.weights([2]));
  },
  flask(L, M) {                               // a sealed round flask on its tripod over a burner, a gauge on its neck
    L.tripod(0.16); L.bunsen({ h: 0.12 }); L.at(0, 0.166, 0, () => L.open('round', 0.3, { of: M.water, level: 0.35 })); L.lathe(M.gum, [[0.016, 0.455], [0.021, 0.478], [0, 0.479]], 0, 0, 0, { n: 16 }); L.rod(M.brass, [0, 0.47, 0], [0, 0.535, 0], 0.005); L.at(0, 0.58, 0.012, () => L.dial(0.052, { needle: 0.3 })); L.at(0.28, 0, 0.03, () => L.washBottle(0.24));
  },
  tester(L, M) {                              // an anvil, a striker on its guide rods over it, samples waiting
    L.slab(M.darkSteel, 0.34, 0.05, 0.28, 0, 0.025, 0, 0.01); L.slab(M.steelBright, 0.12, 0.06, 0.12, 0, 0.08, 0, 0.008); for (const s of [-1, 1]) L.rod(M.steelBright, [s * 0.11, 0.05, 0], [s * 0.11, 0.62, 0], 0.01, 12); L.slab(M.darkSteel, 0.28, 0.04, 0.09, 0, 0.62, 0, 0.008); L.slab(M.darkSteel, 0.27, 0.09, 0.1, 0, 0.42, 0, 0.012); L.lathe(M.steelBright, L.soft([[0, 0.3], [0.02, 0.3], [0.028, 0.375], [0, 0.375]], 0.004), 0, 0, 0, { n: 18 }); L.lathe(M.brass, L.soft([[0, 0], [0.016, 0], [0.016, 0.03], [0, 0.03]], 0.003), 0, 0.42, 0.05, { n: 14, rot: [H, 0, 0] });
    L.slab(M.white, 0.05, 0.03, 0.05, 0, 0.125, 0, 0.004); for (const [i, of] of [M.white, M.black, M.steelBright].entries()) L.slab(of, 0.045, 0.028, 0.045, 0.24 + i * 0.03, 0.014, -0.06 + i * 0.075, 0.004);
  },
  curve(L, M) {                               // a lagged cup with its thermometer, a recorder with its roll of paper
    L.lathe(M.darkSteel, L.soft([[0, 0], [0.15, 0], [0.155, 0.035], [0.13, 0.045], [0, 0.045]], 0.006), -0.13, 0, 0, { n: 30 }); L.lathe(M.insul, L.soft([[0.09, 0.046], [0.125, 0.046], [0.128, 0.26], [0.1, 0.268], [0.085, 0.258], [0.085, 0.24], [0, 0.24]], 0.01), -0.13, 0, 0, { n: 30 }); for (const y of [0.09, 0.2]) L.ring(M.steelBright, 0.128, 0.003, -0.13, y, 0, [H, 0, 0]); L.rod(M.glass, [-0.15, 0.2, 0], [-0.17, 0.54, 0], 0.005, 10); L.rod(M.deep, [-0.151, 0.21, 0], [-0.162, 0.4, 0], 0.0018, 6);
    L.slab(M.caseDark, 0.32, 0.12, 0.22, 0.26, 0.06, 0, 0.012); L.lathe(M.sheet, L.soft([[0, -0.12], [0.036, -0.12], [0.036, 0.12], [0, 0.12]], 0.003), 0.26, 0.165, -0.03, { n: 24, rot: [0, 0, H] }); for (const s of [-1, 1]) L.slab(M.darkSteel, 0.012, 0.09, 0.06, 0.26 + s * 0.134, 0.155, -0.03, 0.004); L.slab(M.sheet, 0.235, 0.001, 0.13, 0.26, 0.131, 0.045, 0, [0.12, 0, 0]); for (let i = 0; i < 12; i++) L.slab(M.ink, 0.017, 0.0008, 0.0025, 0.165 + i * 0.0165, 0.1335 - i * 0.0002, 0.03 + Math.min(i, 5) * 0.006, 0, [0.12, 0, 0]);
  },
  volumetric(L, M) {                          // flasks filled to their marks, a pipette on its rest
    for (const [i, of] of [M.testDeep, M.testMid, M.testPale].entries()) L.at(-0.2 + i * 0.17, 0, -0.03, () => L.open('volumetric', 0.34 - i * 0.03, { of, level: 0.86, stopper: true })); L.at(0.32, 0, 0.02, () => L.basin(0.06, { of: M.blueSalt })); for (const x of [-0.12, 0.12]) L.board(0.02, 0.03, 0.05, x, 0.015, 0.14); L.at(0.13, 0.036, 0.14, { rot: [0, 0, H] }, () => L.pipette(0.32));
  },
  strip(L, M) {                               // a paper strip hung in a tall jar with a little liquid in its foot
    L.at(-0.12, 0, 0, () => { L.open('beaker', 0.36, { of: M.straw, level: 0.12, marks: false }); L.rod(M.glass, [-0.13, 0.366, 0], [0.13, 0.366, 0], 0.004); L.slab(M.sheet, 0.045, 0.31, 0.0015, 0, 0.205, 0, 0); for (const [y, m] of [[0.12, M.blue], [0.2, M.yellow], [0.27, M.rust]]) L.slab(m, 0.022, 0.018, 0.0022, 0, y, 0, 0.0008); }); L.at(0.16, 0, 0.02, () => L.open('conical', 0.17, { of: M.straw, level: 0.4 })); L.at(0.33, 0, 0.05, () => L.bottle({ h: 0.17, kind: 'amber' }));
  }
};

/** The labware of a world's own surfaces, its meshes handed to `put(mesh-making arguments)`. */
const wareOf = (M, lab, put, detail) => labware({ mats: { ...M, ...lab, joinery: M.joinery }, wood: M.joinery, woodLay: LAY, detail, emit: put });

/** The cased instrument of a bench, `height` its top, and the things of its subject beside it. */
export function dressBench(M, lab, kind, height, put) {
  const L = wareOf(M, lab, put, 0.8);
  L.cased(-0.35, height, -0.2);
  L.at(0.62, height + 0.045, 0.12, () => (STANDS[kind] || STANDS.strip)(L, { ...M, ...lab }));
}

/** The room. `h` is a host begun by `stations.js`; `hang(x, y, z, opts)` a lamp from its roof at `top`. */
export function waterLab(h, lab, { top, hang }) {
  const { k, M, g, colliders } = h, S = lab;
  // What is seen through is gathered, and drawn as one body a kind.
  const put = (geo, mat, cast) => { const m = new h.Mesh(k.own(geo), mat); if (cast) k.shade(m); g.add(m); };
  const L = wareOf(M, lab, put, 0.75), few = wareOf(M, lab, put, 0.5), fine = wareOf({ ...M, joinery: M.oiled }, lab, put, 0.8);
  const T = 0.93, zb = -3.22, D = 0.68, bz = zb + 0.36, xa = -5.6, xs = 3.3, xb = 5.0;

  // THE BENCH: painted cupboards under a dark stone top the length of the window, tile up to the sill.
  L.cupboards(xa, xs, zb, { d: D, bays: 12, stone: M.stone }); L.cupboards(xs, xb, zb, { d: D, bays: 2, hollow: 0.22 });
  L.slab(M.stone, 0.44, 0.04, D + 0.045, xs + 0.22, 0.91, zb + (D + 0.045) / 2, 0.009); L.slab(M.stone, 0.62, 0.04, D + 0.045, xb - 0.31 + 0.03, 0.91, zb + (D + 0.045) / 2, 0.009); L.slab(M.stone, 0.7, 0.04, 0.15, 4.06, 0.91, zb + 0.075, 0.006); L.slab(M.stone, 0.7, 0.04, 0.11, 4.06, 0.91, zb + D - 0.01, 0.009);
  L.slab(S.bisque, xb - xa, 0.18, 0.006, (xa + xb) / 2, T + 0.09, zb - 0.012, 0); L.tiles(M.tile, xa, xb, T, T + 0.18, zb - 0.009, { size: 0.09, seed: 3 });

  // Still water in its jar, on a box high enough to run from the tap at its foot.
  L.at(-5.15, T, bz - 0.08, () => {
    for (const s of [-1, 1]) L.board(0.035, 0.36, 0.3, s * 0.17, 0.18, 0, { grain: 'y', mat: M.oiled }); L.board(0.42, 0.03, 0.34, 0, 0.375, 0, { grain: 'x', mat: M.oiled }); L.board(0.3, 0.05, 0.02, 0, 0.06, -0.12, { grain: 'x', mat: M.oiled });
    L.lathe(S.glass, L.soft([[0.001, 0], [0.13, 0], [0.142, 0.02], [0.142, 0.3], [0.1, 0.38], [0.045, 0.41], [0.04, 0.46], [0.052, 0.468]], 0.02), 0, 0.39, 0, { n: 34 }); L.lathe(S.water, [[0, 0.396], [0.13, 0.4], [0.136, 0.42], [0.136, 0.62], [0, 0.621]], 0, 0, 0, { n: 30 }); L.lathe(S.cork, [[0.035, 0.835], [0.044, 0.87], [0, 0.872]], 0, 0, 0, { n: 18 }); L.label(0.142, 0.55, 0.075, { wide: 0.8 });
    L.rod(S.gum, [0, 0.425, 0.13], [0, 0.425, 0.16], 0.014); L.rod(S.brass, [0, 0.425, 0.155], [0, 0.425, 0.22], 0.006); L.lathe(S.brass, L.soft([[0, 0.408], [0.01, 0.408], [0.01, 0.442], [0, 0.444]], 0.002), 0, 0, 0.2, { n: 12 }); L.slab(S.brass, 0.034, 0.005, 0.008, 0, 0.449, 0.2, 0.002); L.bent(S.gum, [[0, 0.425, 0.22], [0, 0.42, 0.245], [0, 0.34, 0.25], [0.01, 0.23, 0.24]], 0.0065, 8, 18);
  });
  L.at(-5.13, T, bz + 0.17, () => L.open('beaker', 0.15, { of: S.water, level: 0.35 })); L.at(-4.72, T, bz + 0.1, () => L.washBottle(0.25)); L.at(-4.55, T, bz - 0.12, () => L.cylinder(0.32, { of: S.water, level: 0.55 }));
  // THREE BURETTES, each over a flask on a white tile, let down by different amounts.
  for (const [i, x] of [-3.95, -3.4, -2.85].entries()) L.at(x, T, bz - 0.09, () => {
    L.stand(0.84, { w: 0.16, d: 0.24 }); L.clamp(0.6, 0.11, 0.0085); L.clamp(0.44, 0.11, 0.0085); L.at(0, 0.21, 0.11, () => L.burette(0.6, { of: [M.testPale, S.straw, S.water][i], level: 0.8 - i * 0.22 }));
    L.slab(S.china, 0.13, 0.008, 0.13, 0, 0.026, 0.12, 0.002); L.at(0, 0.03, 0.11, () => L.open('conical', 0.16, { of: [M.testFaint, S.water, S.pale][i], level: 0.3 }));
  });
  L.at(-2.45, T, bz + 0.16, { ry: 0.25 }, () => L.notebook());
  // ONE SOLUTION, let down five times over: ground stoppers, a ring round each neck at its mark. Before them the pipette that did it, on its rest.
  for (const [i, of] of [M.testDeep, M.testFull, M.testMid, M.testPale, M.testFaint].entries()) L.at(-1.72 + i * 0.27, T, bz - 0.1 + (i % 2) * 0.015, { ry: i * 0.7 }, () => L.open('volumetric', 0.37, { of, level: 0.86, stopper: true }));
  for (const x of [-1.4, -1.02]) L.board(0.022, 0.035, 0.06, x, T + 0.0175, bz + 0.2, { mat: M.oiled }); L.at(-1.0, T + 0.042, bz + 0.2, { rot: [0, 0, H] }, () => L.pipette(0.42, { of: M.testMid, level: 0.3 }));
  L.at(-0.6, T, bz + 0.17, () => L.open('beaker', 0.1, { of: M.testDeep, level: 0.4 }));
  // THE METER: a steel case with a sloped panel, its lamp house at the left with a slotted hood, the well the little cell stands in under a hinged lid.
  L.at(0.55, T, bz - 0.03, () => {
    L.slab(M.case, 0.56, 0.17, 0.36, 0, 0.1, 0, 0.012); L.slab(M.case, 0.56, 0.012, 0.21, 0, 0.226, -0.045, 0.004, [0.42, 0, 0]); for (const s of [-1, 1]) { const w = 0.012; L.slab(M.case, w, 0.09, 0.2, s * 0.274, 0.2, -0.06, 0.003); for (const b of [-1, 1]) L.lathe(M.rubber, [[0, 0], [0.018, 0], [0.018, 0.016]], s * 0.23, 0, b * 0.13, { n: 12 }); }
    L.at(0.11, 0.2345, -0.041, { rot: [0.42 - H, 0, 0] }, () => L.dial(0.076, { needle: 0.55 }));
    L.slab(M.caseDark, 0.2, 0.2, 0.22, -0.39, 0.115, -0.03, 0.012); L.slab(M.caseDark, 0.13, 0.05, 0.15, -0.39, 0.235, -0.03, 0.01); for (let i = 0; i < 6; i++) L.slab(S.ink, 0.13, 0.006, 0.003, -0.39, 0.07 + i * 0.022, 0.0805, 0); L.rod(M.rubber, [-0.49, 0.08, -0.06], [-0.52, 0.08, -0.06], 0.012);
    L.bent(M.rubber, [[-0.52, 0.08, -0.06], [-0.58, 0.07, -0.08], [-0.6, 0.008, -0.1], [-0.68, 0.006, -0.2], [-0.62, 0.006, -0.29]], 0.0055, 7, 30);
    L.slab(M.caseDark, 0.1, 0.03, 0.1, -0.16, 0.2, 0.11, 0.005); L.slab(M.caseDark, 0.1, 0.012, 0.1, -0.16, 0.262, 0.045, 0.004, [-1.15, 0, 0]); L.slab(S.glass, 0.018, 0.045, 0.018, -0.16, 0.235, 0.11, 0); L.slab(M.testMid, 0.014, 0.03, 0.014, -0.16, 0.23, 0.11, 0);
    for (const [x, r] of [[-0.16, 0.022], [0.02, 0.026], [0.14, 0.018]]) L.lathe(M.caseDark, L.soft([[r * 1.2, 0], [r * 1.2, 0.005], [r, 0.008], [r * 0.9, 0.026], [0, 0.028]], 0.002), x, 0.08, 0.18, { n: 18, rot: [H, 0, 0] }); for (const a of [-1, 1]) for (const b of [-1, 1]) L.screw(M.steelBright, 0.005, a * 0.262, 0.1 + b * 0.065, 0.18);
  });
  L.at(1.03, T, bz + 0.13, () => { L.board(0.26, 0.045, 0.075, 0, 0.0225, 0, { grain: 'x', mat: M.oiled }); for (const [i, of] of [M.testDeep, M.testFull, M.testPale, M.testFaint].entries()) { const x = -0.09 + i * 0.06; L.slab(S.glass, 0.02, 0.055, 0.02, x, 0.062, 0, 0); L.slab(of, 0.016, 0.036, 0.016, x, 0.056, 0, 0); } });
  L.at(1.3, T, bz - 0.14, () => L.tubeRack(6, [{ of: S.straw, level: 0.4 }, { of: M.testPale, level: 0.4 }, {}, { of: S.water, level: 0.5 }, {}, null])); L.at(1.42, T, bz + 0.17, { ry: -0.3 }, () => L.papers(3));
  // THE FILTER: a thick-walled flask with its arm, the white funnel in its neck, stiff hose to the pump. What is caught is blue.
  L.at(2.02, T, bz - 0.02, () => {
    L.lathe(S.glass, L.soft([[0.001, 0], [0.105, 0], [0.112, 0.014], [0.04, 0.19], [0.036, 0.235], [0.044, 0.245]], 0.014), 0, 0, 0, { n: 32 }); L.lathe(M.testFaint, [[0, 0.006], [0.1, 0.007], [0.104, 0.016], [0.083, 0.07], [0, 0.071]], 0, 0, 0, { n: 28 }); L.rod(S.glass, [0.036, 0.185, 0], [0.105, 0.2, 0], 0.009, 14); L.ring(S.glass, 0.0095, 0.002, 0.1, 0.199, 0, [0, H, 0]);
    L.lathe(S.gum, [[0.026, 0.226], [0.037, 0.266], [0.02, 0.267]], 0, 0, 0, { n: 20 }); L.lathe(S.china, L.soft([[0.01, 0.15], [0.012, 0.29], [0.022, 0.305], [0.075, 0.32], [0.08, 0.33], [0.082, 0.415], [0.087, 0.42], [0.076, 0.42], [0.074, 0.342], [0, 0.34]], 0.006), 0, 0, 0, { n: 34 }); L.lathe(S.paper, [[0.072, 0.343], [0, 0.3435]], 0, 0, 0, { n: 26 }); L.lathe(S.blueSalt, [[0.064, 0.3445], [0.05, 0.355], [0.02, 0.36], [0, 0.357]], 0, 0, 0, { n: 17 });
    L.bent(S.gum, [[0.095, 0.198, 0], [0.16, 0.21, 0], [0.24, 0.16, 0.05], [0.3, 0.06, 0.09], [0.37, 0.05, 0.03], [0.43, 0.105, 0]], 0.0125, 10, 40);
  });
  L.at(2.62, T, bz, () => {
    L.slab(M.oiled, 0.46, 0.025, 0.26, 0.02, 0.0125, 0, 0.005); L.lathe(M.tankGreen, L.soft([[0, -0.12], [0.06, -0.12], [0.075, -0.1], [0.078, 0.08], [0.066, 0.1], [0, 0.1]], 0.01), 0.1, 0.115, 0, { n: 26, rot: [0, 0, H] }); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; L.slab(M.tankGreen, 0.15, 0.012, 0.004, 0.11, 0.115 + Math.sin(a) * 0.081, Math.cos(a) * 0.081, 0.001, [H - a, 0, 0]); } L.slab(M.darkSteel, 0.14, 0.05, 0.13, 0.1, 0.045, 0, 0.008);
    L.lathe(M.darkSteel, L.soft([[0, -0.035], [0.062, -0.035], [0.07, -0.02], [0.07, 0.02], [0.062, 0.035], [0, 0.035]], 0.008), -0.13, 0.105, 0, { n: 26, rot: [0, 0, H] }); for (let i = 0; i < 6; i++) L.screw(M.steelBright, 0.006, -0.168, 0.105 + Math.sin(i * 1.047) * 0.052, Math.cos(i * 1.047) * 0.052, [0, -H, 0]); L.slab(M.darkSteel, 0.05, 0.05, 0.09, -0.13, 0.045, 0, 0.006); L.rod(M.steelBright, [-0.1, 0.115, 0], [0, 0.115, 0], 0.012, 12); L.rod(S.brass, [-0.13, 0.17, 0], [-0.13, 0.205, 0], 0.008); L.at(-0.13, 0.235, 0.008, () => L.dial(0.034, { needle: -0.8 }));
  });
  // THE SINK in the end of the bench, a tap over it, a slatted board of upturned glass beside it.
  L.at(4.06, T - 0.015, zb + 0.385, () => L.sink(0.7, 0.48, 0.2)); L.at(4.06, T, zb + 0.075, () => L.swanTap(0.36, { reach: 0.25 }));
  for (let i = 0; i < 8; i++) L.slab(M.oiled, 0.024, 0.009, 0.46, 4.5 + i * 0.055, T + 0.012, bz + 0.02, 0.002); for (const z of [-0.18, 0.2]) L.slab(M.oiled, 0.44, 0.0075, 0.026, 4.69, T + 0.004, bz + z, 0.001);
  for (const [x, z, f] of [[4.56, -0.1, () => L.open('beaker', 0.14)], [4.72, -0.06, () => L.open('conical', 0.15)], [4.87, -0.12, () => L.open('beaker', 0.1)], [4.6, 0.12, () => L.open('beaker', 0.09)], [4.82, 0.11, () => L.open('conical', 0.12)]]) { const hh = x === 4.56 ? 0.14 : x === 4.72 ? 0.15 : x === 4.87 ? 0.1 : x === 4.6 ? 0.09 : 0.12; L.at(x, T + 0.0175 + hh, bz + z, { rot: [Math.PI, x, 0] }, f); }
  L.at(3.45, T, bz + 0.16, () => { L.slab(S.yellow, 0.09, 0.028, 0.055, 0, 0.014, 0, 0.01); }); L.at(3.42, T, bz - 0.12, () => L.bottle({ h: 0.27, kind: 'green', stop: 'cork' })); L.at(3.6, T, bz - 0.17, () => L.bottle({ h: 0.23, kind: 'amber' }));
  L.at(4.4, 0.86, zb + D + 0.03, () => { L.rod(S.brass, [-0.2, 0, 0.022], [0.2, 0, 0.022], 0.005, 8); L.at(0, 0, 0.022, () => L.hung(M.cloth, 0.28, 0.4, 0.28, 6)); });
  for (const [x, z, r, s] of [[-3.1, 0.24, 0.04, 2], [-0.35, 0.05, 0.05, 5], [2.3, 0.24, 0.045, 8]]) L.at(x, T + 0.0012, bz + z, () => L.spill(s % 2 ? M.spillDark : M.spillBlue, r, s));

  // THE BALANCE on a stone slab on two piers, away from the bench and whatever shakes it.
  const bx = -5.78, wz = 0.35;
  for (const s of [-1, 1]) k.box(g, [0.66, 0.78, 0.3], M.ashlar, [bx, 0.39, wz + s * 0.62], null, true); L.slab(M.stone, 0.84, 0.09, 1.86, bx, 0.825, wz, 0.016);
  fine.at(bx - 0.08, 0.87, wz - 0.3, { ry: H }, () => fine.balance({ w: 0.58, tilt: -0.02, left: () => { fine.weight(0.0095); fine.at(0.024, 0, 0.012, () => fine.weight(0.006)); }, right: () => fine.basin(0.036, { of: S.blueSalt }) }));
  fine.at(bx + 0.27, 0.87, wz - 0.28, { ry: H }, () => fine.weights([1, 5])); L.at(bx + 0.05, 0.87, wz + 0.28, () => L.bottle({ h: 0.2, of: S.blueSalt, powder: true, full: 0.6 })); L.at(bx + 0.2, 0.87, wz + 0.4, () => L.basin(0.06, { of: S.white })); L.at(bx - 0.05, 0.871, wz + 0.68, { ry: 0.3 + H }, () => L.notebook());

  // THE DRYING OVEN in the right corner: enamelled sheet on a brick foot, a framed door on strap hinges, a dial thermometer, its flue to the roof.
  const ox = 5.85, oz = -1.5;
  k.box(g, [1.08, 0.62, 1.0], M.brickDark, [ox, 0.31, oz], null, true); L.slab(M.concrete, 1.12, 0.05, 1.04, ox, 0.645, oz, 0.01); L.slab(M.tankWhite, 0.98, 0.94, 0.92, ox, 1.15, oz, 0.035); L.slab(M.darkSteel, 1.02, 0.035, 0.96, ox, 1.635, oz, 0.01);
  L.at(ox - 0.49, 1.15, oz, { ry: -H }, () => {
    L.slab(M.darkSteel, 0.84, 0.82, 0.012, 0, 0, 0.004, 0.004); L.slab(M.tankWhite, 0.78, 0.76, 0.04, 0, 0, 0.03, 0.014); L.slab(M.tankWhite, 0.62, 0.6, 0.012, 0, 0, 0.054, 0.005); for (const y of [-0.24, 0.24]) { L.slab(M.steelBright, 0.24, 0.035, 0.008, 0.28, y, 0.062, 0.003); L.lathe(M.steelBright, L.soft([[0, -0.035], [0.013, -0.035], [0.013, 0.035], [0, 0.035]], 0.003), 0.405, y, 0.055, { n: 12 }); for (const q of [0.2, 0.27]) L.screw(S.iron, 0.007, q, y, 0.066); }
    L.slab(M.darkSteel, 0.05, 0.13, 0.014, -0.34, 0, 0.056, 0.004); L.bent(M.steelBright, [[-0.34, 0.03, 0.062], [-0.34, 0.03, 0.1], [-0.31, 0.02, 0.112], [-0.2, -0.05, 0.112]], 0.009, 8, 16); L.at(0, 0.13, 0.06, () => L.dial(0.06, { needle: 0.9 })); for (let i = 0; i < 5; i++) L.slab(S.ink, 0.2, 0.007, 0.003, 0, -0.2 + i * 0.02, 0.0605, 0);
  });
  L.lathe(M.darkSteel, L.soft([[0, 1.65], [0.16, 1.65], [0.12, 1.72], [0.1, 1.75]], 0.01), ox + 0.2, 0, oz + 0.2, { n: 24 }); L.lathe(M.worn, [[0.1, 1.74], [0.1, top - 0.01]], ox + 0.2, 0, oz + 0.2, { n: 24 }); for (const y of [2.5, 3.7]) L.lathe(M.darkSteel, L.soft([[0.099, 0], [0.118, 0], [0.118, 0.04], [0.099, 0.04]], 0.004), ox + 0.2, y, oz + 0.2, { n: 24 });
  for (const [dx, dz, of] of [[-0.3, 0.3, S.white], [-0.32, 0.1, S.rust], [-0.1, 0.32, null]]) L.at(ox + dx, 1.653, oz + dz, () => (of ? L.basin(0.07, { of, level: 0.6 }) : L.crucible(0.06, { lid: true }))); L.at(ox - 0.28, 1.653, oz - 0.25, { ry: 0.7 }, () => L.tongs());

  // THE SAMPLES as they came, rack on rack of corked bottles, water in all of them, not all of it clear.
  const rx = 6.4, r0 = 0.1, r1 = 2.4, rc = (r0 + r1) / 2;
  for (const z of [r0, rc, r1]) for (const dx of [-0.19, 0.19]) L.board(0.045, 1.98, 0.045, rx + dx, 0.99, z, { grain: 'y', mat: M.oiled }); for (const y of [0.24, 0.74, 1.24, 1.74]) { L.board(0.42, 0.024, r1 - r0 + 0.08, rx, y, rc, { grain: 'z', mat: M.oiled }); L.board(0.016, 0.05, r1 - r0, rx - 0.208, y + 0.022, rc, { grain: 'z', mat: M.oiled }); }
  let n = 5; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 20; i++) rnd();
  for (const y of [0.252, 0.752, 1.252, 1.752]) for (let z = r0 + 0.13; z < r1 - 0.06; z += 0.15) { if (Math.abs(z - rc) < 0.05 || rnd() < 0.2) continue; const of = [S.water, S.water, S.pale, S.straw][Math.floor(rnd() * 4)]; few.at(rx - 0.09 + rnd() * 0.05, y, z + (rnd() - 0.5) * 0.03, { ry: -H + (rnd() - 0.5) * 0.6 }, () => few.bottle({ h: 0.24 + Math.floor(rnd() * 3) * 0.03, of, full: 0.55 + rnd() * 0.3, stop: 'cork' })); }
  // What came this morning stands by the balance: two big jars in slatted crates.
  for (const [z, t] of [[1.72, 0.1], [2.3, -0.08]]) L.at(-6.3, 0, z, { ry: t }, () => {
    L.board(0.44, 0.02, 0.44, 0, 0.03, 0, { grain: 'x', mat: M.oiled }); for (const a of [-1, 1]) for (const b of [-1, 1]) L.board(0.035, 0.34, 0.035, a * 0.195, 0.18, b * 0.195, { grain: 'y', mat: M.oiled }); for (const y of [0.09, 0.2, 0.31]) for (const s of [-1, 1]) { L.board(0.46, 0.055, 0.013, 0, y, s * 0.22, { grain: 'x', mat: M.oiled }); L.board(0.013, 0.055, 0.43, s * 0.22, y, 0, { grain: 'z', mat: M.oiled }); }
    L.lathe(S.glass, L.soft([[0.001, 0.045], [0.15, 0.045], [0.17, 0.07], [0.172, 0.27], [0.13, 0.4], [0.045, 0.47], [0.036, 0.53], [0.046, 0.54]], 0.03), 0, 0, 0, { n: 34 }); L.lathe(S.water, [[0, 0.052], [0.15, 0.054], [0.164, 0.076], [0.165, 0.27], [0.15, 0.32], [0, 0.321]], 0, 0, 0, { n: 30 }); L.lathe(S.cork, [[0.032, 0.5], [0.041, 0.565], [0, 0.568]], 0, 0, 0, { n: 16 });
  });
  L.at(-5.75, 0.007, 2.1, () => L.spill(M.spillDark, 0.2, 7, { long: 1.5 })); L.at(3.6, 0.007, -1.9, () => L.spill(M.spillDark, 0.22, 12, { long: 1.7 }));
  // A whiter lamp than the harbour's: colours are judged here.
  hang(0, 3.75, -0.3, { intensity: 8, distance: 12, color: 0xf2dcb4 }); hang(4.2, 3.95, 0.8, { intensity: 5, distance: 9, color: 0xf2dcb4 });
  colliders.push({ lx: -0.3, lz: zb + 0.36, hw: 5.35, hd: 0.42 }, { lx: bx, lz: wz, hw: 0.46, hd: 0.96 }, { lx: ox, lz: oz, hw: 0.6, hd: 0.56 }, { lx: rx, lz: rc, hw: 0.26, hd: 1.22 }, { lx: -6.3, lz: 2.01, hw: 0.28, hd: 0.55 });
}
