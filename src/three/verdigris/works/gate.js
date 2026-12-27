/**
 * verdigris/works/gate.js — The gate, made a gate: two round towers against the gatehouse's front, a machicolated gallery and a copper cone on each,
 * a fighting bridge between them over the arch, and the lifting beams and chains that once raised the bridge.
 *
 * All of it stands in the moat either side of the bridge (`PLOTS['gate-west'|'gate-east']`): the passage, the bridge and the winch chamber are as they were.
 */

import { VdWorks, TAU, WATER, polar } from './kit.js';

const Z = 42.3, R = 4.15, BED = -2.8;
const TOWERS = [{ x: 4.3, vane: 'retort', h: 12.4 }, { x: 19.7, vane: 'pennant', h: 12.4 }];

export function buildGate(w) {
  const A = new VdWorks(w, 'works-gate');
  for (const t of TOWERS) {
    const x = t.x, face = 14.2;
    // A battered foot out of the water, a roll moulding, the drum.
    A.drum(x, Z, [[R + 0.46, BED], [R + 0.42, WATER], [R + 0.3, 2.4], [R + 0.18, 2.7]], { seg: 48 });
    A.course(x, Z, R + 0.24, 2.62, 0.32, 0.5, { shake: 0.006 });
    A.drum(x, Z, [[R, 2.9], [R, face]], { seg: 48 });
    for (const y of [6.6, 10.4]) A.course(x, Z, R + 0.11, y, 0.26, 0.4, { shake: 0.006 });
    // Loops that look along the bridge and over the moat; a window above them in every other bay.
    for (const [y, n, o] of [[4.0, 5, 0.15], [7.7, 5, 0.75], [11.3, 6, 0.2]]) for (let i = 0; i < n; i++) {
      const a = -1.75 + (i + o) / n * 3.7, [px, pz] = polar(x, Z, R + 0.0, a);
      if (y > 11 && i % 2 === 0) A.lancet(px, y, pz, a, 0.62, 1.15, {});
      else A.at(px, y, pz, a, () => {
        for (const s of [-1, 1]) A.box('copingG', [0.24, 1.7, 0.2], [s * 0.18, 0.75, 0.0], { c: 0.02, solid: false });
        A.box('copingG', [0.75, 0.2, 0.24], [0, 1.68, 0.0], { c: 0.02, solid: false }); A.box('copingG', [0.75, 0.16, 0.3], [0, -0.1, 0.02], { c: 0.02, solid: false });
        A.box('slit', [0.13, 1.5, 0.02], [0, 0.78, 0.075], { solid: false }); A.box('copingG', [0.02, 0.02, 0.02], [0, 0, 0], { solid: false });
      });
    }
    const top = A.galleryRound(x, Z, R, face - 0.2, { out: 0.72 });
    // The storey under the cone, set back behind the wall-walk, its little windows under the eaves.
    A.drum(x, Z, [[3.45, face + 0.4], [3.45, top + 1.15]], { seg: 40 });
    A.course(x, Z, 3.58, top + 0.98, 0.24, 0.4, { shake: 0.005 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, [px, pz] = polar(x, Z, 3.46, a); A.lancet(px, top - 0.05, pz, a, 0.42, 0.62, { drip: false, bars: false }); }
    for (let i = 0; i < 22; i++) A.at(x, top + 1.12, Z, i / 22 * TAU, () => A.beam('timberDark', [0, -0.12, 3.3], [0, -0.02, 4.02], [0.12, 0.15], { solid: false }));
    A.spire(x, Z, 4.12, top + 1.22, t.h, { finial: 1.05, vane: t.vane, seams: 26 });
    // Two lucarnes in the cone, and a run of iron rungs to the finial.
    for (const a of [0.0, 1.9, -1.9]) { const rr = 3.0, [px, pz] = polar(x, Z, rr, a); A.dormer(px, top + 2.6, pz, a, 0.8, 0.95, 1.3); }
  }
  /* ---- the fighting bridge over the arch, from drum to drum: a pointed arch of cut stone, corbels, a parapet with its merlons. */
  const cx = 12, z0 = 40, z1 = 41.7, half = 3.9;
  A.at(cx, 0, 0, 0, () => {
    A.arch(7.2, 7.4, 0.5, 1.1, { z: 41.1, n: 25, k: 0.86, proud: 0.06 });
    const O = VdWorks.ogive(7.2, 7.4, 0.86, 7.4, 14);
    A.slab('stoneG', [[-half, 7.4], [-half, 13.9], [half, 13.9], [half, 7.4], ...O.slice(1, -1).map(p => p)], 1.0, [0, 0, 41.05]);
    A.courseLine([-half, 41.62], [half, 41.62], 13.55, 0.3, 0.3);
    const y = 13.6, n = 8, s = (half * 2) / n;
    for (let i = 1; i < n; i++) A.within([-half + i * s, y + 1.0, z1 - 0.14], () => A.corbel(0.32, 1.0, 0.62));
    for (let i = 0; i < n; i++) A.within([-half + (i + 0.5) * s, 0, z1 - 0.14], () => A.biteStone(s, 0.42, s - 0.34, 0.3, y + 1.0, 0.48));
    A.box('stoneG', [half * 2, 0.95, 0.45], [0, y + 1.88, z1 + 0.26]);
    A.courseLine([-half, z1 + 0.28], [half, z1 + 0.28], y + 2.34, 0.2, 0.66);
    for (const p of [-2.3, 0, 2.3]) A.within([p, y + 2.53, z1 - 0.1], () => A.merlon(1.2, 0.95, 0.5, { z: 0.36, loop: true }));
    A.box('flags', [half * 2, 0.2, 1.5], [0, y + 0.95, z1 - 0.75]);
    // The slots the lifting beams worked in, and between them a niche with a stone figure's stump and its canopy.
    for (const s of [-1, 1]) { A.box('slit', [0.42, 3.6, 0.03], [s * 1.85, 11.7, 41.57], { solid: false }); for (const e of [-1, 1]) A.box('copingG', [0.18, 3.8, 0.14], [s * 1.85 + e * 0.3, 11.7, 41.58], { c: 0.02, solid: false }); }
    A.lancet(0, 10.75, 41.56, 0, 1.15, 1.5, { lights: 2 });
  });
  /* ---- the lifting beams: two oaks through the slots, their heads out over the bridge, a counterweight behind, chains to the bridge's edge. */
  for (const s of [-1, 1]) {
    const x = cx + s * 1.85, a = [x, 13.05, 41.9], b = [x, 12.1, 48.6];
    A.beam('timberDark', a, b, [0.34, 0.42], { c: 0.03 });
    for (const t of [0.12, 0.45, 0.8, 0.97]) { const p = [x, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; A.box('rusted', [0.39, 0.47, 0.09], p, { rot: [0.14, 0, 0], solid: false }); }
    A.box('timberDark', [0.3, 0.3, 0.3], [x, 12.0, 47.0], { solid: false });
    A.chain('rusted', [x + s * 0.08, 11.95, 48.45], [cx + s * 1.98, 0.35, 48.8], 0.12, 0.26, 0.03);
    A.chain('rusted', [x, 12.7, 44.4], [cx + s * 1.98, 0.35, 44.9], 0.05, 0.2, 0.022);
    // The ring bolts at the bridge.
    for (const z of [48.8, 44.9]) { A.ring('rusted', cx + s * 1.98, 0.3, z, 0.09, 0.022, { n: 12 }); A.box('rusted', [0.1, 0.36, 0.3], [cx + s * 1.92, 0.05, z], { solid: false }); }
  }
  A.beam('timberDark', [cx - 1.95, 12.12, 48.2], [cx + 1.95, 12.12, 48.2], [0.24, 0.26], { c: 0.02 });
  A.beam('timberDark', [cx - 1.95, 12.62, 45], [cx + 1.95, 12.62, 45], [0.2, 0.22], { c: 0.02 });
  for (const s of [-1, 1]) A.beam('timberDark', [cx - s * 1.8, 12.62, 45], [cx + s * 1.8, 12.16, 48.1], [0.16, 0.16], { solid: false });
  /* ---- the gatehouse behind: a steep copper roof between its battlements, chimneys, a louvred lantern. */
  const y = 11.7, ridge = A.hipped([-1.6, 27.6, 26.4, 36.4], y + 0.5, 6.6, {});
  A.box('stoneG', [28.6, 0.9, 9.4], [13, y + 0.1, 31.4]);
  for (const p of ridge) A.finial(p[0], p[1], p[2], 0.7);
  for (const x of [1.5, 7.2, 18.8, 24.5]) { A.dormer(x, y + 1.3, 35.2, 0, 1.0, 1.25, 1.7); A.dormer(x, y + 1.3, 27.6, Math.PI, 1.0, 1.25, 1.7); }
  A.at(13, y + 6.6, 31.4, 0, () => {
    A.box('sheetCopper', [2.3, 1.0, 2.3], [0, 0.25, 0]);
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, [px, pz] = polar(0, 0, 0.95, a); A.box('timberDark', [0.13, 1.7, 0.13], [px, 1.55, pz], { rot: [0, a, 0] }); }
    for (let i = 0; i < 8; i++) A.at(0, 0, 0, i / 8 * TAU, () => { for (let k = 0; k < 6; k++) A.box('timberDark', [0.62, 0.025, 0.14], [0, 0.9 + k * 0.24, 0.86], { rot: [0.6, 0, 0], solid: false }); });
    A.spire(0, 0, 1.45, 2.4, 3.6, { sides: 8, finial: 0.6, vane: 'fish' });
  });
  for (const [x, z] of [[-0.6, 33.9], [26.6, 29]]) chimney(A, x, y, z, 1.5, 1.0, 7.4, 3);
  return A.done();
}

/** A brick stack with a stone foot and cap, its flues in tall pots. */
export function chimney(A, x, y, z, sx, sz, h, pots = 2, key = 'brickG') {
  A.at(x, y, z, 0, () => {
    A.box('copingG', [sx + 0.3, 0.5, sz + 0.3], [0, 0.25, 0], { c: 0.04 });
    A.box(key, [sx, h, sz], [0, h / 2, 0]);
    for (const [k, d] of [[h - 0.9, 0.08], [h - 0.72, 0.17], [h - 0.54, 0.26]]) A.box(key, [sx + d * 2, 0.18, sz + d * 2], [0, k, 0], { solid: false });
    A.box('capG', [sx + 0.62, 0.18, sz + 0.62], [0, h - 0.36, 0], { c: 0.04, solid: false });
    for (let i = 0; i < pots; i++) A.lathe('drumBrick', [[0.17, 0], [0.19, 0.08], [0.14, 0.16], [0.125, 0.75], [0.17, 0.82], [0.17, 0.9], [0.1, 0.9], [0.1, 0.6]], 12, [(i - (pots - 1) / 2) * (sx - 0.1) / pots, h - 0.28, 0], { solid: false });
    for (let i = 0; i < 2; i++) A.box('rusted', [sx + 0.03, 0.05, sz + 0.03], [0, h * (0.3 + i * 0.28), 0], { solid: false });
  });
}
