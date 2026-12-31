/**
 * verdigris/lab-tables.js — The two laboratory tables of the newest cisterns, furnished from the shared labware (`src/three/labware.js`).
 *
 *   titrationTable     (bench 10) four burettes over four flasks, an acid let down one proton further in each; standards; indicators; a sink
 *   precipitateTable   (bench 11) five precipitates standing in tall cylinders, a suction filter, crucibles, a balance
 *
 * Built in the HOST'S FRAME along a side wall. Every piece of one material is drawn as one body, so a table of two hundred things is a dozen draws.
 */

import { tableware, splashback as splash } from '../lib/lab-table.js';

const H = Math.PI / 2;
/** The oak's picture as the joinery reads it: one broad board of straight grain, running up the picture. */
const LAY = { along: 'v', planks: 1, tile: 0.85, from: 0 };
const gathered = (h, lab) => tableware({ mats: h.M, lab, wood: h.M.timber, woodLay: LAY, own: g => h.w.own(g), group: h.g, shadow: h.w.t4 });

/** The table along the right-hand wall, its front to the room: +x of its own frame is toward the door. */
export function titrationTable(h, lab) {
  const { L, done } = gathered(h, lab), T = 0.93, D = 0.66;
  const x0 = -2.25, x1 = 3.35, bz = 0.34;
  L.at(h.room.x1 + 0.24, 0, 0, { ry: -H }, () => {
    L.cupboards(x0, x1 - 0.9, 0, { d: D, bays: 8, stone: h.M.coping });
    L.cupboards(x1 - 0.9, x1, 0, { d: D, bays: 1, hollow: 0.22 });
    // The stone runs round the sink.
    const sx = x1 - 0.45, sw = 0.5;
    L.slab(h.M.coping, 0.2, 0.04, D + 0.045, x1 - 0.8, 0.91, (D + 0.045) / 2, 0.008); L.slab(h.M.coping, 0.23, 0.04, D + 0.045, x1 - 0.085, 0.91, (D + 0.045) / 2, 0.008);
    L.slab(h.M.coping, sw, 0.04, 0.14, sx, 0.91, 0.07, 0.006); L.slab(h.M.coping, sw, 0.04, 0.165, sx, 0.91, D - 0.037, 0.008);
    L.at(sx, 0.92, 0.33, () => L.sink(sw, 0.38, 0.2)); L.at(sx, T, 0.09, () => L.swanTap(0.36));
    splash(L, lab, x0, x1, T, T + 0.36, 7);

    // FOUR BURETTES of alkali, each let down further than the last, each over the acid it has brought to its next colour.
    const flask = [lab.straw, lab.straw, lab.pale, lab.blue];
    for (let i = 0; i < 4; i++) L.at(-0.95 + i * 0.46, T, bz - 0.04, () => {
      L.stand(0.92, { w: 0.17, d: 0.25 }); L.clamp(0.66, 0.11, 0.0088); L.clamp(0.48, 0.11, 0.0088);
      L.at(0, 0.24, 0.11, () => L.burette(0.66, { of: lab.water, level: 0.92 - i * 0.24 }));
      L.slab(lab.china, 0.15, 0.008, 0.15, 0, 0.026, 0.115, 0.003);
      L.at(0, 0.031, 0.115, { ry: 0.4 + i }, () => L.open('conical', 0.17, { of: flask[i], level: 0.34 }));
    });
    // Standards made up to their marks; a cylinder and a pipette; the wash bottle.
    for (let i = 0; i < 3; i++) L.at(-2.0 + i * 0.19, T, 0.2 + (i % 2) * 0.05, () => L.open('volumetric', 0.31 - i * 0.03, { of: lab.water, level: 0.84, stopper: true }));
    L.at(-1.42, T, 0.2, () => L.cylinder(0.3, { of: lab.water, level: 0.5 }));
    L.at(-1.3, T, 0.46, () => L.washBottle(0.25));
    L.at(-1.86, T, 0.48, { ry: 0.15 }, () => L.notebook());
    L.at(-1.58, T, 0.52, { ry: -0.35 }, () => { L.bent(lab.ink, [[-0.07, 0.004, 0], [0.07, 0.004, 0]], 0.0035, 8); });
    // Test tubes of the same acid with a drop of each indicator; beakers draining by the sink.
    L.at(0.98, T, 0.25, { ry: -0.1 }, () => L.tubeRack(8, [{ of: lab.straw, level: 0.5 }, { of: lab.straw, level: 0.55 }, { of: lab.pale, level: 0.5 }, { of: lab.blue, level: 0.45 }, { of: lab.deep, level: 0.5 }, null, { of: lab.pale, level: 0.4 }, null]));
    for (const [x, z, s] of [[1.42, 0.2, 0.15], [1.6, 0.3, 0.12], [1.77, 0.2, 0.18]]) L.at(x, T, z, { ry: x * 5 }, () => L.open('beaker', s, x < 1.5 ? { of: lab.water, level: 0.4 } : {}));
    L.at(2.12, T, 0.24, () => L.open('conical', 0.2, {}));
    L.at(1.3, T, 0.5, { ry: 0.3 }, () => L.papers(3));

    // Two shelves of reagents: the indicators in amber, the salts in clear glass with their stoppers.
    for (const [y, n, a] of [[1.52, 15, 0], [1.9, 13, 1]]) {
      L.shelf(x0 + 0.1, x1 - 1.0, y, 0, 0.2);
      for (let i = 0; i < n; i++) {
        const q = (i * 7 + a * 3) % 5, hh = [0.2, 0.24, 0.17, 0.22, 0.19][q];
        L.at(x0 + 0.24 + i * (x1 - 1.24 - x0) / (n - 1), y, 0.1, { ry: ((i * 13) % 7 - 3) * 0.05 }, () => (a
          ? L.bottle({ h: hh, powder: i % 3 !== 1, of: [lab.white, lab.blueSalt, lab.white, lab.yellow, lab.green][q], full: 0.4 + (i % 4) * 0.12 })
          : L.bottle({ h: hh, kind: ['amber', 'amber', 'clear', 'green', 'amber'][q], of: [lab.deep, lab.straw, lab.water, lab.pale, lab.deep][q], full: 0.35 + (i % 5) * 0.12, stop: i % 4 === 2 ? 'cork' : 'glass' })));
      }
    }
  });
  done();
  h.solid(h.room.x1 - 0.1, (x0 + x1) / 2, 0.36, (x1 - x0) / 2);
}

/** The table along the left-hand wall: +x of its own frame is away from the door. */
export function precipitateTable(h, lab) {
  const { L, done } = gathered(h, lab), T = 0.93, D = 0.66;
  const x0 = -2.75, x1 = 2.2, bz = 0.34;                     // host z = -x
  L.at(h.room.x0 - 0.24, 0, 0, { ry: H }, () => {
    L.cupboards(x0, x1, 0, { d: D, bays: 7, stone: h.M.coping });
    splash(L, lab, x0, x1, T, T + 0.3, 11);
    // FIVE PRECIPITATES thrown down together and left: each has settled its own depth under clear water.
    const solids = [lab.white, lab.blueSalt, lab.green, lab.rust, lab.yellow], deep = [0.34, 0.24, 0.42, 0.29, 0.17];
    for (let i = 0; i < 5; i++) L.at(-2.45 + i * 0.27, T, bz - 0.1, () => {
      const hh = 0.42, r = hh * 0.085;
      L.cylinder(hh, { of: lab.water, level: 0.86, r });
      L.lathe(solids[i], [[0, hh * 0.056], [r * 0.9, hh * 0.058], [r * 0.93, hh * 0.08], [r * 0.93, hh * deep[i]], [r * 0.5, hh * (deep[i] + 0.012)], [0, hh * (deep[i] + 0.004)]], 0, 0, 0, { n: 20 });
    });
    // The suction filter: a funnel with a cake of solid in a side-armed flask, its hose, and a second one draining by itself.
    L.at(-0.85, T, bz - 0.02, () => {
      L.open('filter', 0.24, { of: lab.pale, level: 0.3 });
      L.lathe(lab.gum, [[0.026, 0.232], [0.036, 0.262], [0, 0.264]], 0, 0, 0, { n: 16 });
      L.at(0, 0.21, 0, () => { L.lathe(lab.china, L.soft([[0.009, 0], [0.01, 0.06], [0.05, 0.075], [0.055, 0.08], [0.055, 0.14], [0.05, 0.14], [0.05, 0.098], [0, 0.098]], 0.004), 0, 0, 0, { n: 26 }); L.lathe(lab.blueSalt, [[0, 0.112], [0.03, 0.11], [0.049, 0.104]].reverse(), 0, 0, 0, { n: 22 }); });
      L.bent(lab.gum, [[0.075, 0.203, 0], [0.13, 0.17, 0.0], [0.17, 0.06, 0.02], [0.24, 0.012, 0.05], [0.42, 0.011, -0.04], [0.52, 0.03, -0.2]], 0.0075, 10);
    });
    L.at(-0.25, T, bz, () => {
      L.stand(0.42, { w: 0.15, d: 0.22 }); L.ringArm(0.27, 0.11, 0.032);
      L.at(0, 0.2, 0.11, () => L.funnel(0.052, { paper: true, cake: lab.rust }));
      L.at(0, 0.022, 0.11, () => L.open('beaker', 0.13, { of: lab.straw, level: 0.35 }));
    });
    // A balance in its case, its weights, crucibles of dried solid, samples in their bottles.
    L.at(0.42, T, bz - 0.02, () => L.balance());
    L.at(0.82, T, 0.5, { ry: 0.2 }, () => L.weights([3]));
    for (let i = 0; i < 4; i++) L.at(1.0 + i * 0.1, T, 0.22 + (i % 2) * 0.09, () => L.crucible(0.05, { of: [lab.white, lab.green, lab.rust, lab.white][i], level: 0.55 }));
    L.at(1.6, T, 0.26, () => L.mortar(0.065, lab.white));
    L.at(1.9, T, 0.3, () => { L.tripod(0.17); L.bunsen({ h: 0.12 }); L.at(0, 0.172, 0, () => L.basin(0.058, { of: lab.white })); });
    L.at(1.45, T, 0.5, { ry: -0.12 }, () => L.notebook());
    L.shelf(x0 + 0.15, x1 - 0.15, 1.5, 0, 0.21); L.shelf(x0 + 0.15, x1 - 0.15, 1.87, 0, 0.21);
    for (const [y, n, a] of [[1.5, 14, 0], [1.87, 12, 1]]) for (let i = 0; i < n; i++) {
      const q = (i * 3 + a * 2) % 5, hh = [0.19, 0.22, 0.17, 0.24, 0.2][q];
      L.at(x0 + 0.3 + i * (x1 - x0 - 0.6) / (n - 1), y, 0.105, { ry: ((i * 11) % 7 - 3) * 0.05 }, () => (a
        ? L.bottle({ h: hh, kind: ['clear', 'amber', 'green', 'clear', 'amber'][q], of: [lab.water, lab.straw, lab.water, lab.blue, lab.deep][q], full: 0.3 + (i % 5) * 0.13 })
        : L.bottle({ h: hh, powder: true, of: solids[(i * 2 + 1) % 5], full: 0.35 + (i % 4) * 0.14, stop: i % 5 === 3 ? 'cork' : 'glass' })));
    }
  });
  done();
  h.solid(h.room.x0 + 0.1, -(x0 + x1) / 2, 0.36, (x1 - x0) / 2);
}
