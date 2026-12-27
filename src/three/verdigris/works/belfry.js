/**
 * verdigris/works/belfry.js — The flood bell: a tall square tower of banded stone and brick in the north-west of the ward, an open belfry with three
 * bells that swing, a broached copper spire over it. The tallest thing in the fort, so that a boat in the fog could steer by it (`PLOTS.belfry`).
 */

import * as THREE from 'three';
import { VdWorks, TAU, WATER, polar, mix } from './kit.js';
import { pinnacle, gargoyle } from './crowns.js';

const X = -20.8, Z = -56.2, H = 3.1;     // its middle; half its width

export function buildBelfry(w) {
  const A = new VdWorks(w, 'works-belfry'), G = [];
  A.at(X, 0, Z, 0, () => {
    // The foot: a battered plinth in three stages out of the water, clasping buttresses that step in as they rise.
    A.within([0, 0, 0], () => A.lathe('drum', [[(H + 1.5) * 1.414, -2.6], [(H + 1.3) * 1.414, WATER], [(H + 0.8) * 1.414, 1.4], [(H + 0.6) * 1.414, 1.6]], 4, [0, 0, 0]), [0, Math.PI / 4, 0]);
    A.within([0, 0, 0], () => A.box('stoneG', [(H + 0.55) * 2, 1.0, (H + 0.55) * 2], [0, 2.0, 0]), [0, 0, 0]);
    const y0 = 2.5, y1 = 19.5;
    A.box('stoneG', [H * 2, y1 - y0, H * 2], [0, (y0 + y1) / 2, 0]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const [a, b, d] of [[2.5, 8.6, 0.72], [8.6, 14.2, 0.5], [14.2, 18.6, 0.28]]) {
      A.box('copingG', [1.35 + d, b - a, 1.35 + d], [sx * (H + d / 2 - 0.55), (a + b) / 2, sz * (H + d / 2 - 0.55)], { c: 0.04 });
      A.cyl('capG', (1.35 + d - 0.3) * 0.7071, (1.5 + d) * 0.7071, 0.4, 4, [sx * (H + d / 2 - 0.55), b + 0.2, sz * (H + d / 2 - 0.55)], { rot: [0, Math.PI / 4, 0], solid: false });
    }
    // Bands of brick between the stone; strings at each stage.
    for (let y = 3.6; y < 18.6; y += 1.55) A.box('brickG', [H * 2 + 0.03, 0.42, H * 2 + 0.03], [0, y, 0], { solid: false });
    for (const y of [8.4, 14.0, 19.0]) for (let k = 0; k < 4; k++) A.at(0, 0, 0, k * Math.PI / 2, () => A.courseLine([-H - 0.1, H + 0.12], [H + 0.1, H + 0.12], y, 0.3, 0.36, { solid: false }));
    for (let k = 0; k < 4; k++) A.at(0, 0, 0, k * Math.PI / 2, () => {
      A.lancet(0, 4.6, H + 0.02, 0, 0.7, 1.5, {}); A.lancet(0, 10.0, H + 0.02, 0, 0.95, 2.0, { lights: 2 });
      // A blind arcade under the belfry.
      for (let i = 0; i < 4; i++) { const p = (i - 1.5) * 1.02; A.slab('copingG', VdWorks.ogive(1.0, 1.7, 1, 0, 7).concat(VdWorks.ogive(0.72, 1.66, 1, 0, 7).reverse()), 0.14, [p, 15.0, H + 0.06]); A.box('slit', [0.12, 1.3, 0.02], [p, 15.95, H + 0.02], { solid: false }); }
    });
    // The bell stage: corner piers, two tall openings a side with louvres half gone, a traceried head.
    const b0 = 19.4, bh = 6.6;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { A.box('stoneG', [1.3, bh, 1.3], [sx * (H - 0.55), b0 + bh / 2, sz * (H - 0.55)]); A.lathe('drum', [[0.2, 0], [0.26, 0.12], [0.15, 0.26], [0.15, bh - 0.8], [0.26, bh - 0.5], [0.26, bh - 0.3]], 10, [sx * (H + 0.12), b0, sz * (H + 0.12)], { solid: false }); }
    for (let k = 0; k < 4; k++) A.at(0, b0, 0, k * Math.PI / 2, () => {
      const O = VdWorks.ogive, w2 = 1.55;
      A.slab('stoneG', [[-H + 0.7, 0], [-H + 0.7, bh], [H - 0.7, bh], [H - 0.7, 0], [w2 + 0.08, 0], ...O(w2, 3.9, 1, 0, 8).map(([a, b]) => [a + w2 / 2 + 0.08, b]).slice(1), [0.08, 0], [-0.08, 0], ...O(w2, 3.9, 1, 0, 8).map(([a, b]) => [a - w2 / 2 - 0.08, b]).slice(1), [-H + 0.75, 0]], 0.55, [0, 0, H - 0.36]);
      for (const s of [-1, 1]) A.within([s * (w2 / 2 + 0.08), 0, H - 0.02], () => {
        A.slab('copingG', O(w2 + 0.1, 3.9, 1, 0, 9).concat(O(w2 - 0.22, 3.88, 1, 0, 9).reverse()), 0.2, [0, 0, 0]);
        for (let i = 0; i < 9; i++) { if ((i * 7 + k * 3 + (s > 0 ? 2 : 0)) % 5 === 0) continue; A.box('timberG', [w2 - 0.2, 0.04, 0.34], [0, 0.5 + i * 0.36, -0.36], { rot: [0.7, 0, 0], solid: false }); }
      });
      A.box('copingG', [H * 2 + 0.3, 0.24, 0.5], [0, 0.04, H], { c: 0.03, solid: false });
      A.courseLine([-H - 0.15, H + 0.12], [H + 0.15, H + 0.12], bh - 0.25, 0.36, 0.5, { solid: false });
      // The pierced parapet, a gargoyle under it at each corner's turn.
      for (let i = 0; i < 6; i++) A.slab('copingG', [[-0.5, 0], [0.5, 0], [0.5, 0.95], [-0.5, 0.95]], 0.18, [(i - 2.5) * 1.02, bh + 0.1, H + 0.1], { holes: [VdWorks.ogive(0.56, 0.42, 1, 0.12, 5).reverse()] });
      A.box('copingG', [H * 2 + 0.4, 0.16, 0.36], [0, bh + 1.12, H + 0.1], { c: 0.02, solid: false });
      gargoyle(A, 0, bh - 0.35, H + 0.2, 0, 1.0);
    });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) pinnacle(A, sx * (H + 0.02), b0 + bh, sz * (H + 0.02), 0.85, 4.8);
    // The spire: an octagon on a square, its broaches, lucarnes on the four faces, copper from eaves to vane.
    A.spire(0, 0, H - 0.15, b0 + bh + 0.15, 14.5, { sides: 8, finial: 1.3, vane: 'retort', flare: 0.05, cusp: 0.95 });
    for (let k = 0; k < 4; k++) A.dormer(...polar(0, 0, 2.15, k * Math.PI / 2 + Math.PI / 8).flatMap((v, i) => (i ? [b0 + bh + 1.6, v] : [v])), k * Math.PI / 2 + Math.PI / 8, 0.85, 1.5, 1.1);
    // The bell frame inside, oak on two levels.
    for (const z of [-1.5, 0, 1.5]) A.beam('timberDark', [-2.2, b0 + 3.7, z], [2.2, b0 + 3.7, z], [0.26, 0.3]);
    for (const x of [-2.0, 2.0]) { A.beam('timberDark', [x, b0 + 0.1, -1.5], [x, b0 + 3.7, -1.5], [0.24, 0.24]); A.beam('timberDark', [x, b0 + 0.1, 1.5], [x, b0 + 3.7, 1.5], [0.24, 0.24]); A.beam('timberDark', [x, b0 + 0.3, -1.4], [x, b0 + 3.5, 1.4], [0.18, 0.18], { solid: false }); }
    A.box('timberDark', [5.4, 0.16, 5.4], [0, b0 + 0.0, 0], { solid: false });
    // A door over the water, its landing stage and a ladder; the rope's worn wheel beside it.
    A.lancet(0, 2.4, H + 0.6, 0, 1.2, 1.3, { bars: false });
  });
  G.push(A.done());
  /* ---- the bells: a big one and two lesser, each hung from its headstock, swinging out of step. */
  const bells = [[0, 1.05, 0, 0.42], [-1.25, 0.66, 0, 0.56], [1.25, 0.72, 0, 0.5]].map(([x, r, , amp], i) => {
    const B = new VdWorks(w, `works-bell-${i}`, { cell: 1e6 }), h = r * 1.75;
    B.lathe('stillCopper', [[r * 0.94, -h - r * 0.28], [r, -h - r * 0.24], [r * 0.9, -h], [r * 0.72, -h + r * 0.35], [r * 0.6, -h + r * 0.9], [r * 0.56, -r * 0.42], [r * 0.46, -r * 0.2], [r * 0.18, -r * 0.1], [0.01, -r * 0.08]], 32, [0, 0, 0], { solid: false });
    for (const q of [0.35, 0.95]) B.ring('stillCopper', 0, -h + r * q * 0.95, 0, r * (q < 0.5 ? 0.725 : 0.6), 0.018, { n: 32 });
    B.box('timberDark', [0.24, 0.34, 1.42], [0, 0.12, 0], { c: 0.03, solid: false }); for (const z of [-0.2, 0.2]) B.box('gearRust', [0.28, 0.42, 0.06], [0, 0.1, z], { solid: false });
    B.cyl('gearIron', 0.05, 0.05, 1.7, 10, [0, 0.12, 0], { rot: [Math.PI / 2, 0, 0], solid: false });
    B.bar('gearIron', [0, -r * 0.3, 0], [0, -h - r * 0.1, 0], 0.03, 6); B.geo('gearIron', new THREE.SphereGeometry(r * 0.15, 12, 8), new THREE.Matrix4().makeTranslation(0, -h - r * 0.08, 0), { solid: false });
    const g = B.mover(); g.userData.reach = 95; g.position.set(X + x * 1.05, 19.4 + 3.95, Z); G.push(g);
    return { g, amp, rate: 1.25 / Math.sqrt(r), at: i * 1.7 };
  });
  // Rung by the wind: a slow swing that swells and dies away.
  return { groups: G, update: t => { for (const b of bells) b.g.rotation.z = b.amp * (0.45 + 0.55 * Math.sin(t * 0.11 + b.at)) * Math.sin(t * b.rate + b.at); } };
}
void TAU; void mix;
