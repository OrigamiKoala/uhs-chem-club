/**
 * verdigris/works/dressing.js — What hangs on the fort's walk: portals over it, pipes along its outer edge, boats tied under it, life rings,
 * traps and rope.
 *
 * Nothing here stands in a walk volume (`fort-plan.js`): a portal's posts are outside the rails and its beam is over 3 m; the rest is on the
 * outer face of the deck.
 */

import { DECK } from '../fort-plan.js';
import { VdWorks, TAU, WATER, mix } from './kit.js';

const BED = -2.7;

/** A timber portal astride a walk: posts, braces, a coped beam, a copper hood; from it hangs `sign`. `yaw` 0: the walk runs along z. */
function portal(A, x, z, yaw, hw, sign) {
  A.at(x, 0, z, yaw, () => {
    const H = 3.55, P = hw + 0.42;
    for (const s of [-1, 1]) {
      A.pile(s * P, 0, BED, DECK + 0.2, 0.19); A.box('timberDark', [0.24, H - DECK, 0.24], [s * P, (H + DECK) / 2, 0], { c: 0.025 }); A.box('copper', [0.28, 0.1, 0.28], [s * P, DECK + 0.32, 0], { c: 0.01, solid: false }); A.box('timberDark', [0.36, 0.14, 0.36], [s * P, H - 0.02, 0], { c: 0.03, solid: false });
      A.run('timberDark', Array.from({ length: 7 }, (_, k) => { const t = k / 6; return [s * (P - 0.08 - 1.0 * t), mix(2.45, H + 0.02, Math.sin(t * Math.PI / 2)), 0]; }), 0.075, 7, { solid: false });
      for (const dz of [-0.7, 0.7]) A.beam('timberDark', [s * P, 2.75, 0], [s * P, H + 0.1, dz], [0.1, 0.11], { solid: false }); A.beam('timberDark', [s * P, H + 0.14, -0.95], [s * P, H + 0.14, 0.95], [0.17, 0.18], { c: 0.015, solid: false });
    }
    A.beam('timberDark', [-P - 0.45, H + 0.16, 0], [P + 0.45, H + 0.16, 0], [0.24, 0.26], { c: 0.03 }); for (const s of [-1, 1]) A.box('copper', [0.05, 0.3, 0.28], [s * (P + 0.46), H + 0.16, 0], { c: 0.008, solid: false });
    A.copperGable([-P - 0.35, P + 0.35, -0.85, 0.85], H + 0.3, 0.62, { axis: 'x', over: 0.16, rafters: 0.62, gap: 0.5 }); for (const s of [-1, 1]) A.finial(s * (P + 0.45), H + 0.95, 0, 0.42);
    // The sign: a retort, a flask or a crucible in beaten copper on two chains. No word on it.
    const y = H - 0.16; for (const s of [-1, 1]) A.chain('rusted', [s * 0.3, H + 0.02, 0], [s * 0.16, y - 0.26, 0], 0, 0.1, 0.012);
    if (sign === 'retort') { A.lathe('copperClad', [[0.01, -0.62], [0.13, -0.58], [0.19, -0.46], [0.17, -0.34], [0.08, -0.26], [0.03, -0.22]], 22, [0, y, 0], { solid: false }); A.tube('copperClad', [[0, y - 0.3, 0], [0.16, y - 0.24, 0], [0.44, y - 0.36, 0], [0.62, y - 0.52, 0]], 0.036, 10, 18); }
    else if (sign === 'flask') A.lathe('copperClad', [[0.01, -0.68], [0.21, -0.66], [0.23, -0.62], [0.09, -0.36], [0.055, -0.3], [0.055, -0.2], [0.075, -0.18]], 24, [0, y, 0], { solid: false });
    else { A.lathe('copperClad', [[0.01, -0.62], [0.11, -0.62], [0.16, -0.4], [0.18, -0.26], [0.16, -0.26], [0.12, -0.45], [0.01, -0.52]], 22, [0, y, 0], { solid: false }); A.ring('rusted', 0, y - 0.3, 0, 0.185, 0.014, { n: 22 }); }
  });
}

/** A copper main on brackets along the outer face of a deck, valves and a leaking joint's stain left out of it. */
function main(A, a, b, out, n = 2) {
  const y = DECK - 0.16, L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L];
  A.pipe('copperClad', [[a[0], WATER - 0.5, a[1]], [a[0], y, a[1]], [b[0], y, b[1]], [b[0], WATER - 0.5, b[1]]], 0.1, { every: 2.2, seg: 16, flange: 'copperClad' });
  for (let d = 0.7; d < L; d += 2.1) { const x = a[0] + u[0] * d, z = a[1] + u[1] * d; A.beam('rusted', [x - out[0] * 0.24, y - 0.13, z - out[1] * 0.24], [x + out[0] * 0.14, y - 0.13, z + out[1] * 0.14], [0.05, 0.05], { solid: false }); A.beam('rusted', [x - out[0] * 0.22, y - 0.5, z - out[1] * 0.22], [x + out[0] * 0.08, y - 0.15, z + out[1] * 0.08], [0.035, 0.035], { solid: false }); }
  for (let k = 0; k < n; k++) { const d = L * (k + 0.6) / (n + 0.2); A.valve(a[0] + u[0] * d, y + 0.3, a[1] + u[1] * d, 0.17); A.cyl('castIron', 0.075, 0.1, 0.24, 12, [a[0] + u[0] * d, y + 0.15, a[1] + u[1] * d], { solid: false }); }
}

/** A life ring on the outer face of a rail, its line looped through it. */
const ring = (A, x, z, yaw) => A.within([x, DECK + 0.62, z], () => { for (let k = 0; k < 8; k++) A.within([0, 0, 0], () => A.ring(k % 2 ? 'paintRed' : 'paint2', 0, 0, 0, 0.32, 0.07, { n: 6, seg: 9, a0: k / 8 * TAU, a1: (k + 1) / 8 * TAU }), [Math.PI / 2, 0, 0]); A.tube('rope', Array.from({ length: 17 }, (_, k) => { const a = k / 16 * TAU, r = 0.4 + 0.05 * Math.sin(a * 4); return [Math.sin(a) * r, Math.cos(a) * r, 0.03]; }), 0.012, 5, 48); }, [0, yaw, 0]);

/** A withy trap hung from a deck's edge by a line. */
const trap = (A, x, z, y = -0.15) => { for (let k = 0; k < 10; k++) { const a = k / 10 * TAU, P = (r, h) => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]; A.run('wicker', [P(0.21, -0.35), P(0.24, -0.1), P(0.2, 0.2), P(0.07, 0.42)], 0.011, 4); } for (const [r, h] of [[0.21, -0.35], [0.245, -0.1], [0.205, 0.2], [0.08, 0.42]]) A.ring('wicker', x, y + h, z, r, 0.015, { n: 14, seg: 4 }); A.bar('rope', [x, y + 0.42, z], [x, DECK + 0.02, z], 0.012, 4); };

export function buildDressing(w) {
  const A = new VdWorks(w, 'works-dressing');
  portal(A, 44.5, 45, Math.PI / 2, 1.6, 'flask'); portal(A, 24, 56, Math.PI / 2, 1.6, 'retort'); portal(A, 12, 9.5, 0, 1.6, 'crucible'); portal(A, -11.5, -5.2, Math.PI / 2, 1.6, 'flask');
  portal(A, -37.6, -16, 0, 1.6, 'retort'); portal(A, -17.2, -37.4, 0, 1.6, 'crucible'); portal(A, 1.5, -46.4, Math.PI / 2, 1.6, 'retort');
  main(A, [14.05, 0.4], [14.05, 16.9], [1, 0], 3); main(A, [-34.9, -21.95], [-19.9, -21.95], [0, 1], 3); main(A, [-19.25, -43.9], [-19.25, -30.4], [-1, 0], 2); main(A, [-51.4, 5.05], [-40.0, 5.05], [0, 1], 2);
  ring(A, 40.4, 46.86, 0); ring(A, 18.6, 57.86, 0); ring(A, 10.14, 48, -Math.PI / 2); ring(A, 10.14, 3.4, -Math.PI / 2); ring(A, -28, -5.72, 0); ring(A, -46, 1.12, Math.PI); ring(A, -19.06, -34, -Math.PI / 2);
  for (const [x, z] of [[53, 47.0], [53.9, 47.05], [30.2, 54.05], [10.0, 51.6], [9.95, 12.4], [-9.4, -3.2], [-32, -5.6], [-44.6, 1.0], [-26, -26.0], [-13.1, -48.4]]) trap(A, x, z, -0.12 - A.rnd() * 0.12);
  // Boats tied under it, each on its own painter.
  for (const [x, z, a, L, stern] of [[8.0, 9.4, 0.06, 4.4, 0.7], [-14.6, -8.35, 1.52, 4.2, 0.7], [-24.4, -2.0, 1.75, 4.8, 0], [27.4, 59.1, 1.62, 4.6, 0.7], [-34.6, 0.2, 0.12, 3.8, 0.7], [-23.6, -28.6, 1.6, 3.6, 0]]) {
    A.within([x, WATER + 0.02, z], () => { A.hull(L, L * 0.33, 0.6, { stern, thwarts: L > 4.3 ? 3 : 2 }); if (stern) for (const s of [-1, 1]) A.rod('timber', [s * 0.3, 0.3, -L * 0.4], [s * 0.12, 0.38, L * 0.32], 0.022, 6); else A.coil(0, 0.02, L * 0.2, 0.2, 2); }, [0.01, a, (A.rnd() - 0.5) * 0.06]);
  }
  // Knees from the piles to the deck's edge, and a fender of rope here and there: what the walk stands on, seen from the water.
  for (const [x0, z0, x1, z1, out] of [[40, 46.6, 56, 46.6, [0, 1]], [15, 57.6, 32, 57.6, [0, 1]], [10.4, 42, 10.4, 53, [-1, 0]], [13.6, 42, 13.6, 53, [1, 0]], [10.4, -1, 10.4, 16.5, [-1, 0]], [-19.5, -3.6, -7, -3.6, [0, 1]], [-35, -6, -25, -6, [0, 1]], [-51, 1.4, -40.5, 1.4, [0, -1]], [-39.2, -21, -39.2, -10.5, [-1, 0]]]) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 2.6);
    for (let k = 0; k <= n; k++) { const x = mix(x0, x1, k / n), z = mix(z0, z1, k / n); A.beam('timberG', [x - out[0] * 0.3, WATER - 0.1, z - out[1] * 0.3], [x + out[0] * 0.13, DECK - 0.14, z + out[1] * 0.13], [0.09, 0.11], { solid: false }); if (k % 3 === 1) { const [px, pz] = [x + out[0] * 0.2, z + out[1] * 0.2]; A.lathe('rope', [[0.02, -0.52], [0.09, -0.46], [0.105, -0.2], [0.09, 0.02], [0.03, 0.08]], 10, [px, DECK - 0.1, pz], { solid: false }); A.bar('rope', [px, DECK - 0.04, pz], [x + out[0] * 0.03, DECK + 0.02, z + out[1] * 0.03], 0.014, 4); } }
  }
  return A.done();
}
