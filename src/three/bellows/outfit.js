/**
 * bellows/outfit.js — the fittings of the walk itself: what a gas works bolts to its decks to use every day. Reels, winches, jib cranes, bottle
 * racks, scrubbers, a vaporiser, light masts, the watch hut; the coolers on the Compressor's plinth; the drench rings on the sphere; pipework, cable
 * and boards along the walls of the rooms; the drums slung under the decks.
 *
 * WHERE THEY STAND. Along the rails, off the crew's rounds, the guide's way and the boss's ground. What stands on a floor is walked round: each piece
 * hands back its box (`userData.colliders`, bellows.js).
 */

import * as THREE from 'three';
import { bucketer, turned, vesselProfile } from './parts.js';
import { SPHERE, HOLDER, COLDBOX, PLINTH, LEVEL, ROOMS } from './works-plan.js';
import { placed, stand, moving, tower, ringWalk, winder, pump, gate, floods, stairTower, FOOT, TAU } from './frames.js';

/* ---------------------------------------------- pieces, each about its own foot, its face toward +z */

/** What is wound on a reel lying along x: turns of radius `t` side by side from -w to w, the outermost layer at radius r. */
function coil(T, key, y, r, t, w, seg = 28) {
  const n = Math.round(w / t), prof = [[r * 0.4, -w]];
  for (let i = 0; i < n; i++) { const m = -w + (i + 0.5) * 2 * w / n; for (const [a, b] of [[0, -0.98], [0.8, -0.6], [1, 0], [0.8, 0.6]]) prof.push([r + a * t, m + b * w / n]); }
  prof.push([r, w], [r * 0.4, w]);
  T.turn(key, prof, 0, y, 0, { axis: 'x', seg });
}

const PIECE = {
  /** A hose on a big horizontal reel: [half width, half depth] is the ground each takes. */
  hoseReel: { half: [0.95, 0.62], make(T) {
    for (const s of [-0.78, 0.78]) { T.beam('darkSteel', [s, 0.05, -0.5], [s, 1.0, 0], 0.09, 0.09); T.beam('darkSteel', [s, 0.05, 0.5], [s, 1.0, 0], 0.09, 0.09); T.box('darkSteel', 0.12, 0.08, 1.2, s, 0.05, 0); T.turn('paintRound', [[0.09, -0.02], [0.66, -0.02], [0.7, 0], [0.66, 0.02], [0.09, 0.02]], s * 0.8, 1.0, 0, { axis: 'x', seg: 32 }); }
    T.rod('bright', [-0.9, 1.0, 0], [0.98, 1.0, 0], 0.045, 10);
    coil(T, 'rubber', 1.0, 0.5, 0.055, 0.56);
    T.pipe('rubber', [[0.3, 0.44, 0.1], [0.32, 0.1, 0.3], [0.1, 0.07, 0.52], [-0.45, 0.07, 0.5]], 0.05, { bend: 2 }); T.rod('brass', [-0.45, 0.07, 0.5], [-0.72, 0.07, 0.49], 0.045, 10);
  } },
  /** A pillar jib with a chain hoist. */
  jib: { half: [0.36, 0.36], make(T) {
    T.box('darkSteel', 0.7, 0.04, 0.7, 0, 0.03, 0); T.turn('crane2', [[0.17, 0.04], [0.15, 3.6], [0.17, 3.62], [0.17, 3.9], [0.001, 3.95]], 0, 0, 0, { seg: 20 });
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; T.beam('crane', [Math.sin(a) * 0.3, 0.06, Math.cos(a) * 0.3], [Math.sin(a) * 0.16, 0.45, Math.cos(a) * 0.16], 0.02, 0.09); }
    T.bolts(Array.from({ length: 8 }, (_, k) => [Math.sin(k / 8 * TAU + 0.4) * 0.3, 0.07, Math.cos(k / 8 * TAU + 0.4) * 0.3]), [0, 1, 0], 0.022, 0.05);
    T.ibeam('crane', [-0.1, 3.72, 0], [0, 3.72, 3.0], 0.24, 0.14); T.beam('crane', [0, 3.0, 0.14], [0, 3.6, 1.5], 0.08, 0.08);
    T.box('navyFlat', 0.24, 0.3, 0.42, 0, 3.4, 2.3); T.turn('navy', [[0.001, -0.2], [0.13, -0.2], [0.13, 0.2], [0.001, 0.2]], 0.2, 3.4, 2.3, { axis: 'x', seg: 14 });
    for (const o of [-0.04, 0.04]) T.rod('bright', [o, 3.25, 2.3], [o, 2.72, 2.3], 0.012, 5);
    T.box('crane', 0.12, 0.16, 0.12, 0, 2.66, 2.3);
  } },
  /** A capstan winch with a mooring line on its drum. */
  winch: { half: [1.0, 0.75], make(T) {
    T.box('darkSteel', 1.95, 0.14, 1.4, 0, 0.08, 0);
    for (const s of [-1, 1]) T.hexa('machineFlat', [[s * 0.62 - 0.06, 0.14, -0.5], [s * 0.62 - 0.06, 0.14, 0.5], [s * 0.62 + 0.06, 0.14, 0.5], [s * 0.62 + 0.06, 0.14, -0.5]], [[s * 0.62 - 0.06, 0.95, -0.18], [s * 0.62 - 0.06, 0.95, 0.18], [s * 0.62 + 0.06, 0.95, 0.18], [s * 0.62 + 0.06, 0.95, -0.18]]);
    T.turn('machine', [[0.18, -0.54], [0.52, -0.54], [0.52, -0.5], [0.24, -0.48], [0.24, 0.48], [0.52, 0.5], [0.52, 0.54], [0.18, 0.54]], 0, 0.76, 0, { axis: 'x', seg: 30 });
    coil(T, 'cable', 0.76, 0.37, 0.028, 0.47, 24);
    T.turn('machine', [[0.001, 0.0], [0.42, 0.0], [0.46, 0.05], [0.46, 0.17], [0.42, 0.22], [0.001, 0.24]], 0.7, 0.76, 0, { axis: 'x', seg: 26 });
    T.turn('navy', [[0.001, -0.3], [0.19, -0.3], [0.22, -0.24], [0.22, 0.24], [0.001, 0.28]], 0.42, 0.42, 0.42, { axis: 'x', seg: 18 });
    T.beam('paintRed', [-0.72, 0.8, 0.1], [-0.8, 1.35, 0.42], 0.035, 0.05); T.turn('rubber', [[0.001, -0.02], [0.05, 0], [0.05, 0.12], [0.001, 0.14]], -0.8, 1.34, 0.42, { seg: 10 });
  } },
  /** A fire monitor on its pedestal, a valve at its foot. */
  monitor: { half: [0.4, 0.4], make(T) {
    T.box('darkSteel', 0.6, 0.03, 0.6, 0, 0.025, 0); T.pipe('paintRound', [[0, 0, 0], [0, 1.1, 0]], 0.09, { seg: 14 }); T.flange('steel', [0, 0.08, 0], [0, 1, 0], 0.09, { bolts: 8, t: 0.03 }); T.flange('steel', [0, 0.95, 0], [0, 1, 0], 0.09, { bolts: 8, t: 0.03 });
    gate(T, [0, 0.52, 0], 0.09, [0, 1, 0], [0, 0, 1]);
    T.turn('brass', [[0.001, 0], [0.13, 0], [0.13, 0.2], [0.001, 0.22]], 0, 1.05, 0, { seg: 16 });
    T.pipe('paintRound', [[0, 1.2, 0], [-0.24, 1.3, 0], [-0.24, 1.55, -0.1], [0, 1.66, -0.14], [0, 1.72, -0.5]], 0.065, { bend: 1.6 });
    T.geo('brass', turned([[0.075, 0], [0.045, 0.55], [0.06, 0.57], [0.06, 0.62], [0.04, 0.62], [0.034, 0.56]], 16).rotateX(-1.35).translate(0, 1.73, -0.5));
    T.rod('rail', [0, 1.6, -0.1], [0.1, 1.5, 0.4], 0.016, 6);
  } },
  /** Two tall scrubbers and their pipework on one skid. */
  scrubbers: { half: [1.75, 0.72], make(T) {
    for (const z of [-0.6, 0.6]) T.ibeam('darkSteel', [-1.7, 0.1, z], [1.7, 0.1, z], 0.18, 0.12); for (const x of [-1.6, -0.4, 0.4, 1.6]) T.ibeam('darkSteel', [x, 0.1, -0.6], [x, 0.1, 0.6], 0.16, 0.1);
    for (const x of [-0.95, 0.45]) {
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5; T.beam('darkSteel', [x + Math.sin(a) * 0.36, 0.18, Math.cos(a) * 0.36], [x + Math.sin(a) * 0.36, 0.9, Math.cos(a) * 0.36], 0.08, 0.08); }
      T.turn('creamRound', vesselProfile(0.42, 0.45, 2.2, 6), x, 0, 0, { seg: 26 }); for (const h of [0.95, 2.15]) T.flange('steel', [x, h, 0], [0, 1, 0], 0.42, { bolts: 20, t: 0.04, out: 1.16 });
      T.pipe('pipePaint', [[x, 2.62, 0], [x, 2.95, 0], [x + 0.7, 2.95, 0], [x + 0.7, 0.55, 0], [x + (x < 0 ? 1.0 : 1.05), 0.55, 0]], 0.075, { bend: 1.6 });
      T.rod('brass', [x, 1.5, 0.42], [x, 1.5, 0.52], 0.03, 8); T.turn('steel', [[0.001, 0], [0.1, 0], [0.11, 0.02], [0.11, 0.05], [0.09, 0.06]], x, 1.5, 0.52, { axis: 'z', seg: 18 }); T.geo('dial', new THREE.CircleGeometry(0.09, 18).translate(x, 1.5, 0.578)); T.box('paint2', 0.099, 0.008, 0.004, x + 0.020, 1.5 + 0.018, 0.578 + 0.004, 0, 0, 0.72);
    }
    gate(T, [-0.25, 1.4, 0], 0.075, [0, 1, 0], [0, 0, 1]); gate(T, [1.15, 1.4, 0], 0.075, [0, 1, 0], [0, 0, 1]);
  } },
  /** Accumulators: eight steel bottles in a strapped frame, one manifold over them. */
  accumulators: { half: [1.35, 0.42], make(T) {
    T.box('darkSteel', 2.6, 0.12, 0.76, 0, 0.08, 0); for (const x of [-1.27, 1.27]) for (const z of [-0.33, 0.33]) T.beam('darkSteel', [x, 0.1, z], [x, 1.95, z], 0.07, 0.07);
    for (const h of [0.75, 1.5]) for (const z of [-0.34, 0.34]) T.beam('darkSteel', [-1.27, h, z], [1.27, h, z], 0.05, 0.08);
    for (let i = 0; i < 8; i++) { const x = -1.08 + i * 0.309; T.turn(i % 4 === 3 ? 'navy' : 'machine', [[0.001, 0.15], [0.1, 0.16], [0.14, 0.24], [0.14, 1.6], [0.1, 1.74], [0.045, 1.8], [0.045, 1.9]], x, 0, 0, { seg: 16 }); T.rod('brass', [x, 1.9, 0], [x, 2.04, 0], 0.03, 8); T.rod('copper', [x, 2.04, 0], [x, 2.16, 0], 0.012, 6); }
    T.rod('steel', [-1.27, 2.18, 0], [1.35, 2.18, 0], 0.035, 10); T.rod('brass', [1.0, 2.18, 0], [1.0, 2.18, 0.12], 0.02, 6); T.turn('steel', [[0.001, 0], [0.09, 0], [0.1, 0.05], [0.08, 0.06]], 1.0, 2.18, 0.12, { axis: 'z', seg: 16 }); T.geo('dial', new THREE.CircleGeometry(0.08, 16).translate(1.0, 2.18, 0.175)); T.box('paint2', 0.088, 0.007, 0.004, 1.0 + 0.018, 2.18 + 0.016, 0.175 + 0.004, 0, 0, 0.72);
  } },
  /** A lobed blower and its motor, silencers on suction and delivery. */
  blower: { half: [1.55, 0.72], make(T) {
    T.box('concrete', 3.0, 0.16, 1.36, 0, 0.08, 0); T.box('darkSteel', 2.8, 0.14, 1.1, 0, 0.23, 0);
    T.hexa('machineFlat', [[-0.2, 0.3, -0.42], [-0.2, 0.3, 0.42], [0.75, 0.3, 0.42], [0.75, 0.3, -0.42]], [[-0.2, 0.62, -0.42], [-0.2, 0.62, 0.42], [0.75, 0.62, 0.42], [0.75, 0.62, -0.42]]);
    for (const z of [-0.2, 0.2]) T.turn('machine', [[0.001, -0.22], [0.36, -0.2], [0.36, 0.76], [0.001, 0.78]], 0, 0.78, z, { axis: 'x', seg: 26 });
    for (let i = 0; i < 6; i++) T.box('machineFlat', 0.05, 0.86, 0.92, -0.08 + i * 0.15, 0.78, 0);
    T.turn('navy', [[0.001, -0.95], [0.24, -0.95], [0.29, -0.88], [0.29, -0.1], [0.001, -0.08]], -0.42, 0.68, 0, { axis: 'x', seg: 20 }); for (let i = 0; i < 8; i++) T.ring('navy', 0.29, 0.014, -1.24 + i * 0.09, 0.68, 0, { axis: 'x', seg: 20, tubeSeg: 4 });
    T.turn('crane2', [[0.12, -0.2], [0.2, -0.2], [0.2, 0.2], [0.12, 0.2]], -0.36, 0.68, 0, { axis: 'x', seg: 16 });
    T.turn('lagUv', [[0.14, 1.1], [0.14, 1.3], [0.34, 1.4], [0.34, 2.5], [0.16, 2.62], [0.16, 2.8], [0.3, 2.86], [0.3, 2.96], [0.001, 3.02]], 0.28, 0, 0, { seg: 22 });
    T.pipe('pipePaint', [[0.75, 0.78, 0], [1.15, 0.78, 0], [1.15, 0.78, 0.5], [1.15, 0.0, 0.5]], 0.13, { bend: 1.7 });
  } },
  /** A tall cold tank on three legs, frosted at its foot, a panel of valves on its front. */
  dewar: { half: [1.3, 1.45], make(T) {
    for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + Math.PI; const [s, c] = [Math.sin(a), Math.cos(a)]; T.beam('steel', [s * 0.95, 0.04, c * 0.95], [s * 0.95, 1.2, c * 0.95], 0.16, 0.16); T.box('darkSteel', 0.36, 0.04, 0.36, s * 0.95, 0.03, c * 0.95); }
    T.turn('creamRound', vesselProfile(1.12, 0.75, 5.2, 8), 0, 0, 0, { seg: 40, tile: 2 }); for (const h of [1.5, 3.2, 4.9]) T.ring('steel', 1.125, 0.02, 0, h, 0, { seg: 40, tubeSeg: 5 });
    T.pipe('rime', [[0, 0.72, 0], [0, 0.35, 0], [0, 0.35, 0.9], [0, 0.9, 1.3]], 0.07, { bend: 1.8 });
    T.box('steel', 1.0, 0.9, 0.06, 0, 1.45, 1.2); for (const x of [-0.3, 0, 0.3]) gate(T, [x, 1.2, 1.32], 0.035, [0, 1, 0], [0, 0, 1]);
    for (const x of [-0.2, 0.2]) { T.turn('steel', [[0.001, 0], [0.13, 0], [0.14, 0.02], [0.14, 0.05], [0.12, 0.06]], x, 1.72, 1.23, { axis: 'z', seg: 20 }); T.geo('dial', new THREE.CircleGeometry(0.12, 20).translate(x, 1.72, 1.285)); T.box('paint2', 0.132, 0.011, 0.004, x + 0.026, 1.72 + 0.024, 1.285 + 0.004, 0, 0, 0.72); }
    T.pipe('copper', [[-0.3, 1.3, 1.32], [-0.3, 1.95, 1.32], [-0.3, 1.95, 1.17], [-0.3, 5.0, 1.17]], 0.018, { bend: 2 }); T.ladder([1.2, 0.8, 0], 5.6, 'z', 1, { cage: false, half: 0.2 });
    T.rod('brass', [0, 5.9, 0], [0, 6.3, 0], 0.05, 8); T.turn('paintRound', [[0.001, 0], [0.12, 0], [0.12, 0.1], [0.05, 0.2], [0.001, 0.2]], 0, 6.3, 0, { seg: 12 });
  } },
  /** An ambient vaporiser: a stand of finned tubes, white with frost at the end the liquid comes in. */
  vaporiser: { half: [1.15, 0.85], make(T) {
    for (const x of [-1.05, 1.05]) for (const z of [-0.75, 0.75]) T.beam('steel', [x, 0, z], [x, 3.6, z], 0.08, 0.08);
    for (const h of [0.3, 3.4]) { for (const z of [-0.75, 0.75]) T.beam('steel', [-1.05, h, z], [1.05, h, z], 0.07, 0.07); for (const x of [-1.05, 1.05]) T.beam('steel', [x, h, -0.75], [x, h, 0.75], 0.07, 0.07); }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) {
      const x = (i - 2) * 0.42, z = (j - 1.5) * 0.4, key = i < 2 ? 'rime' : 'pipePaint';
      T.rod(key === 'rime' ? 'rime' : 'steel', [x, 0.35, z], [x, 3.35, z], 0.022, 6); for (let k = 0; k < 4; k++) T.box(key === 'rime' ? 'rime' : 'steel', 0.32, 2.7, key === 'rime' ? 0.022 : 0.008, x, 1.85, z, 0, k * Math.PI / 4, 0);
      if (j < 3) T.pipe(key, [[x, j % 2 ? 3.35 : 0.35, z], [x, j % 2 ? 3.5 : 0.2, z + 0.02], [x, j % 2 ? 3.5 : 0.2, z + 0.38], [x, j % 2 ? 3.35 : 0.35, z + 0.4]], 0.022, { bend: 2, seg: 6 });
    }
  } },
  /** Electric cable on a timber drum, chocked. */
  cableDrum: { half: [0.62, 0.95], make(T) {
    for (const s of [-0.48, 0.48]) { T.turn('strap', [[0.12, -0.04], [0.85, -0.04], [0.85, 0.04], [0.12, 0.04]], s, 0.86, 0, { axis: 'x', seg: 30 }); T.ring('darkSteel', 0.86, 0.02, s, 0.86, 0, { axis: 'x', seg: 30, tubeSeg: 5 }); for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI + 0.3; T.beam('darkSteel', [s * 1.1, 0.86 - Math.cos(a) * 0.8, -Math.sin(a) * 0.8], [s * 1.1, 0.86 + Math.cos(a) * 0.8, Math.sin(a) * 0.8], 0.02, 0.09); } }
    coil(T, 'rubber', 0.86, 0.64, 0.045, 0.43);
    for (const z of [-0.5, 0.5]) T.hexa('canvas', [[-0.5, 0, z - 0.14], [-0.5, 0, z + 0.14], [0.5, 0, z + 0.14], [0.5, 0, z - 0.14]], [[-0.5, 0.16, z - (z > 0 ? -0.04 : 0.12)], [-0.5, 0.16, z + (z > 0 ? 0.12 : -0.04)], [0.5, 0.16, z + (z > 0 ? 0.12 : -0.04)], [0.5, 0.16, z - (z > 0 ? -0.04 : 0.12)]]);
  } },
  /** Lengths of pipe on a cantilever rack. */
  pipeRack: { half: [3.0, 0.5], make(T) {
    for (const x of [-2.2, 0, 2.2]) { T.ibeam('darkSteel', [x, 0, -0.36], [x, 1.9, -0.36], 0.16, 0.12); T.box('darkSteel', 0.12, 0.1, 0.95, x, 0.06, 0); for (const h of [0.5, 1.05, 1.6]) { T.beam('darkSteel', [x, h, -0.3], [x, h + 0.02, 0.45], 0.07, 0.09); T.rod('darkSteel', [x, h, 0.45], [x, h + 0.14, 0.45], 0.02, 6); } }
    const lay = (h, r, key, n, L, o = 0) => { for (let i = 0; i < n; i++) { const z = -0.24 + r + i * r * 2.04; T.turn(key, [[r * 0.86, -L / 2], [r, -L / 2], [r, L / 2], [r * 0.86, L / 2], [r * 0.86, -L / 2]], o, h + 0.055 + r, z, { axis: 'x', seg: 14 }); } };
    lay(0.5, 0.11, 'pipePaint', 3, 5.6); lay(1.05, 0.07, 'copper', 4, 5.2, 0.1); lay(1.6, 0.045, 'brass', 3, 4.6, -0.3); lay(1.6, 0.05, 'steel', 6, 5.4); lay(0.1, 0.16, 'lag', 2, 5.0, 0.2);
  } },
  /** Gas bottles stood in a lifting cage. */
  cage: { half: [0.78, 0.78], make(T) {
    for (const a of [-0.7, 0.7]) for (const b of [-0.7, 0.7]) T.box('crane', 0.07, 1.9, 0.07, a, 0.95, b);
    for (const q of [0.08, 1.05, 1.86]) for (const s of [-0.7, 0.7]) { T.box('crane', 1.46, 0.07, 0.05, 0, q, s); T.box('crane', 0.05, 0.07, 1.46, s, q, 0); }
    T.box('darkSteel', 1.4, 0.05, 1.4, 0, 0.1, 0);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) T.turn((i + j) % 3 ? 'machine' : 'navy', [[0.14, 0], [0.14, 1.2], [0.1, 1.33], [0.045, 1.38], [0.045, 1.5], [0.001, 1.5]], (i - 1.5) * 0.33, 0.13, (j - 1.5) * 0.33, { seg: 10 });
  } },
  /** The ground crew's hut: panelled, glazed on three sides, a stove pipe, a bench under its window. */
  hut: { half: [1.45, 1.6], make(T) {
    const W = 1.35, D = 1.5, H = 2.55;
    T.span('darkSteel', -W, W, 0.0, 0.1, -D, D); T.span('cream', -W, W, 0.1, 1.05, -D, -D + 0.08); T.span('cream', -W, -W + 0.08, 0.1, 1.05, -D, D); T.span('cream', W - 0.08, W, 0.1, 1.05, -D, D);
    T.span('cream', -W, -0.1, 0.1, 1.05, D - 0.08, D); T.span('navyFlat', 0.0, 0.95, 0.1, 2.15, D - 0.07, D - 0.01); T.span('glassDark', 0.2, 0.75, 1.2, 1.95, D - 0.012, D + 0.004); T.rod('brass', [0.12, 1.1, D], [0.12, 1.1, D + 0.07], 0.025, 8);
    T.span('glass', -W + 0.02, W - 0.02, 1.05, 2.2, -D + 0.03, -D + 0.05); T.span('glass', -W + 0.03, -W + 0.05, 1.05, 2.2, -D, D); T.span('glass', W - 0.05, W - 0.03, 1.05, 2.2, -D, D); T.span('glass', -W, -0.1, 1.05, 2.2, D - 0.05, D - 0.03);
    for (const [x, z] of [[-W, -D], [W, -D], [-W, D], [W, D], [0, -D], [-W, 0], [W, 0], [-0.05, D], [1.0, D]]) T.box('darkSteel', 0.1, H - 0.1, 0.1, x * 0.985, H / 2, z * 0.985);
    for (const y of [1.05, 2.2]) { for (const z of [-D, D]) if (y > 2 || z < 0) T.box('darkSteel', W * 2, 0.08, 0.12, 0, y, z * 0.985); for (const x of [-W, W]) T.box('darkSteel', 0.12, 0.08, D * 2, x * 0.985, y, 0); }
    T.span('cream', -W, W, 2.2, H - 0.1, -D, D); T.span('roofPlate', -W - 0.25, W + 0.25, H - 0.1, H, -D - 0.3, D + 0.35);
    T.pipe('darkSteel', [[-0.9, H, -0.9], [-0.9, H + 0.9, -0.9]], 0.08); T.turn('darkSteel', [[0.16, 0], [0.02, 0.16], [0.001, 0.16]], -0.9, H + 0.95, -0.9, { seg: 14 });
    T.span('strap', -W + 0.1, W - 0.1, 0.78, 0.84, -D + 0.1, -D + 0.6); T.box('case', 0.5, 0.3, 0.3, -0.5, 0.99, -D + 0.35); T.turn('enamel', [[0.05, 0], [0.05, 0.11], [0.044, 0.11], [0.04, 0.02]], 0.3, 0.84, -D + 0.35, { seg: 12 });
    T.box('steel', 0.8, 0.5, 0.35, 0.5, H + 0.25, -0.4); for (let i = 0; i < 5; i++) T.box('paint2', 0.66, 0.05, 0.02, 0.5, H + 0.1 + i * 0.08, -0.215);
  } }
};

/** [piece, x, z, quarter turns]: 0 faces +z, 1 faces +x. */
const GEAR = [
  // The landing stage.
  ['hut', 22.2, 79.6, 3], ['hoseReel', 23.1, 74.6, 3], ['winch', -18.6, 74.6, 1], ['jib', -19.3, 84.4, 1], ['cage', -18.9, 92.7, 0], ['cage', -17.2, 92.7, 0], ['pipeRack', -9.6, 93.3, 2], ['monitor', 23.4, 93.4, 3], ['monitor', -19.4, 53.0, 1],
  ['cableDrum', 12.2, 53.2, 1], ['scrubbers', 16.6, 93.1, 2], ['accumulators', -11.0, 52.7, 0],
  // The apron.
  ['scrubbers', -13.1, 17.0, 1], ['accumulators', -13.35, 21.4, 1], ['blower', 13.1, 16.4, 3], ['hoseReel', 13.2, 20.2, 3], ['monitor', 13.35, 39.35, 3], ['monitor', -13.35, 39.35, 1], ['cage', -13.0, 25.6, 0],
  // The sphere deck and the holder deck.
  ['scrubbers', -55.0, 22.8, 3], ['jib', -54.7, 13.0, 3], ['winch', -60.6, 39.1, 2], ['blower', -14.4, -65.1, 0], ['hoseReel', -7.0, -50.6, 3], ['monitor', -21.4, -44.6, 1],
  // The mooring deck, the cold deck, the cradle's deck.
  ['winch', 45.2, 18.4, 1], ['winch', 45.2, 31.6, 1], ['jib', 57.2, 42.6, 3], ['cableDrum', 45.0, 36.8, 0], ['monitor', 57.3, 8.8, 3], ['dewar', 70.4, -50.6, 3], ['dewar', 70.4, -47.2, 3], ['vaporiser', 70.6, -38.2, 1], ['pipeRack', 63.6, -32.7, 2], ['accumulators', 40.8, -36.6, 1],
  ['hoseReel', -70.4, 85.1, 2]
];

function buildGear(ctx) {
  const B = bucketer(), colliders = [];
  const floor = ctx.plan.height;
  for (const [name, x, z, q] of GEAR) {
    const { half: [w, d], make } = PIECE[name], [a, b] = q % 2 ? [d, w] : [w, d];
    placed(B, x, floor(x, z), z, q * Math.PI / 2, make);
    colliders.push({ minX: x - a, maxX: x + a, minZ: z - b, maxZ: z + b });
  }
  const g = stand(ctx, 'deck-gear', B, { seen: 40 });
  g.userData.colliders = colliders;
  return g;
}

/* ---------------------------------------------- light masts off the decks' edges */

/** [x, z, floor, height, the way the lamps look] */
const MASTS = [[-21.3, 90.4, 0, 15, 2.4], [25.3, 56, 0, 15, -2.2], [-15.3, 36.6, 0, 13, 2.3], [-61, 41.3, 8, 12, 3.0], [-4.7, -47.5, -8, 13, -1.9], [59.0, 10.2, 4, 12, -1.2], [73.3, -33.6, 12, 12, -2.3], [-75.3, 84.6, -5, 12, 2.2]];

function buildMasts(ctx) {
  const B = bucketer();
  for (const [x, z, y, h, yaw] of MASTS) {
    tower(B, x, z, y - 1.0, y + h, 0.9, 0.7, { r: 0.05, brace: 0.028, bay: 1.15 });
    B.span('grating', x - 0.95, x + 0.95, y + h, y + h + 0.05, z - 0.95, z + 0.95);
    for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) for (const k of [0.55, 1.05]) B.rod('rail', [x + a[0] * 0.93, y + h + k, z + a[1] * 0.93], [x + b[0] * 0.93, y + h + k, z + b[1] * 0.93], 0.02, 5);
    for (const a of [-1, 1]) for (const b of [-1, 1]) B.rod('rail', [x + a * 0.93, y + h, z + b * 0.93], [x + a * 0.93, y + h + 1.05, z + b * 0.93], 0.02, 5);
    floods(B, [x + Math.sin(yaw) * 1.1, y + h + 0.65, z + Math.cos(yaw) * 1.1], yaw, 3, 2, 0.55);
    B.rod('rail', [x, y + h, z], [x, y + h + 3.4, z], 0.03, 6);
  }
  const g = stand(ctx, 'light-masts', B, { seen: 40 });
  // The windsock on the stage's own mast.
  const [x, z, y, h] = MASTS[1], S = bucketer();
  for (let i = 0; i < 5; i++) { const r = 0.42 - i * 0.055, q = r - 0.055; S.geo(i % 2 ? 'strap' : 'paintRound', turned([[r, 0], [q, 0.62], [q - 0.004, 0.62], [r - 0.004, 0]], 20).rotateZ(-Math.PI / 2 - 0.06 * i).translate(0.05 + i * 0.6, -0.02 * i * i, 0)); }
  S.ring('darkSteel', 0.42, 0.016, 0.05, 0, 0, { axis: 'x', seg: 20, tubeSeg: 5 });
  const sock = moving(ctx, 'windsock', S, (o, t) => { o.rotation.y = Math.sin(t * 0.5) * 0.25 + Math.sin(t * 1.7) * 0.06; o.rotation.z = -0.1 + Math.sin(t * 1.1) * 0.05; }, { shadow: false });
  sock.position.set(x + 0.04, y + h + 3.2, z);
  g.add(sock);
  return g;
}

/* ---------------------------------------------- on the structures */

function buildFittings(ctx) {
  const B = bucketer(), F = bucketer(), top = PLINTH.top + 0.12;
  // THE PLINTH: an intercooler at each corner of the Compressor's floor, piped in pairs to the main round its block; pumps along the back.
  for (const [x, z] of [[-12.2, -26.2], [12.2, -26.2], [-12.3, 5.6], [12.3, 5.6]]) {
    const s = Math.sign(x), f = z > 0;
    B.turn('darkSteel', [[1.2, 0], [1.2, 0.06], [0.98, 0.08], [0.95, 0.9]], x, top, z, { seg: 28 });
    B.turn(f ? 'machine' : 'lagUv', vesselProfile(1.0, 0.65, 3.9, 7), x, top, z, { seg: 32, tile: 2 });
    for (const h of [1.5, 3.7]) F.flange('steel', [x, top + h, z], [0, 1, 0], 1.0, { bolts: 28, t: 0.06, out: 1.12 });
    B.pipe('lag', [[x, top + 5.0, z], [x, top + 5.7, z], [x, top + 5.7, z + (f ? -3.4 : 3.4)], [x, top + 0.8, z + (f ? -3.4 : 3.4)], [x - s * 0.4, top + 0.8, z + (f ? -4.6 : 4.6)]], 0.26, { bend: 1.7, seg: 16 });
    gate(B, [x, top + 2.6, z + (f ? -3.4 : 3.4)], 0.26, [0, 1, 0], [s, 0, 0]);
    B.rod('brass', [x - s * 0.7, top + 2.2, z + (f ? 0.72 : -0.72)], [x - s * 0.8, top + 2.2, z + (f ? 0.82 : -0.82)], 0.03, 6);
  }
  for (const x of [-7.5, -4.4, 4.4, 7.5]) pump(B, F, x, top, -26.4, 0, { key: Math.abs(x) > 5 ? 'machine' : 'navy' });
  B.pipe('pipePaint', [[-9.4, top + 1.62, -26.12], [9.4, top + 1.62, -26.12]], 0.13);
  B.pipe('machine', [[-9.6, top + 0.36, -24.9], [9.6, top + 0.36, -24.9]], 0.2);
  // Service lines down the plinth's west face into the cloud.
  for (const [z, r, k] of [[-24, 0.3, 'lag'], [-23.2, 0.18, 'pipePaint'], [-11.9, 0.3, 'pipePaint'], [-11.1, 0.14, 'copper']]) B.pipe(k, [[-13.2, top + 0.4, z], [-15.0, top + 0.4, z], [-15.0, -40, z]], r, { bend: 1.6 });

  // THE SPHERE: four drench rings on standoffs with their risers.
  const { x: sx, z: sz, r: R } = SPHERE, cy = LEVEL.sphere + 5.65 + R;
  for (const lat of [18, 38, 58, 75]) {
    const a = lat * Math.PI / 180, rr = Math.cos(a) * R + 0.34, y = cy + Math.sin(a) * R + 0.2;
    B.ring('paintRed', rr, 0.055, sx, y, sz, { seg: 72, tubeSeg: 8 });
    const n = Math.round(rr * 2.6);
    for (let k = 0; k < n; k++) { const t = k / n * TAU, c = Math.cos(t), s = Math.sin(t); F.rod('brass', [sx + c * rr, y, sz + s * rr], [sx + c * (rr - 0.14), y - 0.08, sz + s * (rr - 0.14)], 0.022, 5); if (k % 4 === 0) B.rod('darkSteel', [sx + c * rr, y, sz + s * rr], [sx + c * (Math.cos(a) * R - 0.02), y - 0.2, sz + s * (Math.cos(a) * R - 0.02)], 0.018, 5); }
  }
  for (const t of [0.5, 2.6, 4.7]) { let was = null; for (let lat = 14; lat <= 80; lat += 6) { const a = lat * Math.PI / 180, p = [sx + Math.cos(t) * (Math.cos(a) * R + 0.34), cy + Math.sin(a) * R + 0.2, sz + Math.sin(t) * (Math.cos(a) * R + 0.34)]; if (was) B.rod('paintRed', was, p, 0.055, 8); was = p; } }

  // THE HOLDER: a stair that winds from its first walk to its second, and one on to its crown.
  const w1 = LEVEL.holder + 8.22, w2 = w1 + 14;
  winder(B, HOLDER.x, HOLDER.z, HOLDER.r + 1.56, w1, w2, 2.2, 1.55);
  ringWalk(B, HOLDER.x, w2, HOLDER.z, HOLDER.r + 1.5, HOLDER.r + 2.5, { from: 3.7, arc: 0.3, knees: 40, posts: 60 });
  winder(B, HOLDER.x, HOLDER.z, HOLDER.r + 1.56, w2, HOLDER.top, 4.05, 1.5);
  ringWalk(B, HOLDER.x, HOLDER.top, HOLDER.z, HOLDER.r + 0.1, HOLDER.r + 2.5, { from: 5.5, arc: 0.3, knees: 40, posts: 60 });

  // THE COLD BOX: its stair up the east face, a rack of lines up the north, coolers on its roof.
  const C = COLDBOX;
  stairTower(B, C.maxX + 1.55 + 0.9, -59.2, LEVEL.cold - 0.6, C.top + 0.3, { lx: 2.0 + 1.6, lz: 2.4, storey: 3.2 });
  for (let y = LEVEL.cold + 2; y < C.top; y += 6.4) B.beam('darkSteel', [C.maxX + 0.2, y, -58.2], [C.maxX + 0.75, y, -58.2], 0.12, 0.16);
  tower(B, C.maxX + 2.45, -59.2, FOOT, LEVEL.cold - 0.7, 2.6, 2.6, { bay: 4.6, r: 0.11, brace: 0.045, key: 'leg' });
  for (const [x, r, k, h] of [[52, 0.34, 'lag', 40], [53.1, 0.24, 'lag', 36.4], [54, 0.16, 'pipePaint', 36.4], [59.4, 0.4, 'lag', 38], [60.6, 0.2, 'copper', 34], [62, 0.3, 'lag', 40.6]]) {
    B.pipe(k, [[x, h, C.minZ + 0.1], [x, h, C.minZ - 0.95], [x, -4, C.minZ - 0.95]], r, { bend: 1.7 });
    for (let y = 14; y < h - 1; y += 4.5) { B.beam('darkSteel', [x, y, C.minZ - 0.1], [x, y, C.minZ - 0.95 + r], 0.08, 0.1); B.ring('darkSteel', r + 0.015, 0.018, x, y, C.minZ - 0.95, { seg: 18, tubeSeg: 4 }); }
  }
  for (const z of [-68, -65.6]) for (const x of [52.4, 55.4]) {
    B.span('casing', x - 1.2, x + 1.2, C.top + 0.75, C.top + 1.9, z - 1.0, z + 1.0); for (const a of [-1.1, 1.1]) for (const b of [-0.9, 0.9]) B.box('darkSteel', 0.1, 0.5, 0.1, x + a, C.top + 0.53, z + b);
    B.turn('darkSteel', [[0.8, 1.9], [0.86, 1.95], [0.86, 2.2], [0.8, 2.2]], x, C.top, z, { seg: 26 }); for (let k = 0; k < 3; k++) B.geo('grating', new THREE.BoxGeometry(1.6, 0.03, 0.05).rotateY(k / 3 * Math.PI).translate(x, C.top + 2.2, z));
    for (let k = 0; k < 5; k++) B.box('steel', 0.24, 0.02, 0.62, x + Math.sin(k / 5 * TAU) * 0.42, C.top + 2.05, z + Math.cos(k / 5 * TAU) * 0.42, 0.3, k / 5 * TAU, 0);
  }

  // UNDER THE DECKS: receivers slung in cradles beneath the stage and the mooring deck, a gangway between them.
  for (const [x, z, y, L, r, k] of [[-6, 60, -5.6, 17, 1.5, 'lagUv'], [-6, 66, -5.6, 17, 1.5, 'machine'], [10, 63, -5.2, 9, 1.1, 'creamRound'], [51, 36, -0.6, 7, 1.0, 'lagUv']]) {
    B.turn(k, vesselProfile(r, -L / 2, L, 8), x, y, z, { axis: 'x', seg: 32, tile: 2 });
    for (const s of [-1, 1]) { const u = x + s * L * 0.32; B.ring('darkSteel', r + 0.04, 0.05, u, y, z, { axis: 'x', seg: 32, tubeSeg: 5 }); for (const o of [-1, 1]) B.rod('darkSteel', [u, y + 0.1, z + o * (r + 0.06)], [u, (y < -3 ? 0 : 4) - 0.9, z + o * (r + 0.06)], 0.05, 8); }
    B.pipe('pipePaint', [[x + L * 0.42, y + r * 0.7, z], [x + L * 0.42, y + r + 1.0, z], [x + L * 0.42 + 2, y + r + 1.0, z]], 0.15);
  }
  B.span('grating', -15, 3.4, -6.2, -6.15, 62.3, 63.7); for (const z of [62.32, 63.68]) B.handrail([-15, -6.15, z], [3.4, -6.15, z], { feet: false });
  for (let x = -14.6; x < 3.5; x += 4.4) for (const z of [62.36, 63.64]) B.rod('darkSteel', [x, -6.2, z], [x, -0.9, z], 0.04, 6);
  const g = stand(ctx, 'fittings', B, { fine: F, seen: 60 });
  // Bolted to the works' own fabric all over, so it is that fabric to the overlap check.
  g.userData.phys = 'ground';
  return g;
}

/* ---------------------------------------------- along the rooms' walls */

/** The two side walls of a room, how far along them the run goes: [room, wall 'minZ' | 'maxZ' | 'minX' | 'maxX', from, to, where its board hangs or null]. */
const WALLS = [
  ['room-1', 'minZ', -75, -68.8, null], ['room-1', 'maxZ', -77.6, -68.8, -72.6],
  ['room-2', 'minZ', -1.4, 6.4, null], ['room-2', 'maxZ', 0, 6.4, null],
  ['room-4', 'minZ', 58.7, 70.6, 61.4], ['room-4', 'maxZ', 58.7, 66, 61.4],
  ['room-6', 'minX', -64, -56.8, null], ['room-6', 'maxX', -63.8, -56.8, -60.2]
];

function buildWallRuns(ctx) {
  const B = bucketer();
  for (const [id, side, t0, t1, board] of WALLS) {
    const rm = ROOMS.find(r => r.id === id), y = rm.floor, alongX = side.endsWith('Z'), n = side.startsWith('min') ? 1 : -1, w = rm.rect[side], face = id === 'room-2' ? 0.42 : 0.5;
    const P = (t, h, d) => (alongX ? [t, y + h, w + n * d] : [w + n * d, y + h, t]), turn = alongX ? (n > 0 ? 0 : Math.PI) : n * Math.PI / 2;
    // A round duct under the roof with a grille every few metres, a tray of cable under it.
    B.pipe('lag', [P(t0, 4.42, face + 0.3), P(t1, 4.42, face + 0.3)], 0.23, { seg: 18 });
    for (let t = t0 + 0.7; t < t1; t += 1.6) { B.ring('darkSteel', 0.24, 0.012, ...P(t, 4.42, face + 0.3), { axis: alongX ? 'x' : 'z', seg: 18, tubeSeg: 4 }); B.rod('rail', P(t, 4.66, face + 0.3), P(t, 5.1, face + 0.3), 0.01, 5); }
    for (let t = t0 + 1.5; t < t1 - 0.6; t += 3.2) B.box('steel', alongX ? 0.5 : 0.1, 0.18, alongX ? 0.1 : 0.5, ...P(t, 4.36, face + 0.53));
    B.beam('rail', P(t0, 3.72, face + 0.16), P(t1, 3.72, face + 0.16), 0.28, 0.02); for (const d of [0.02, 0.3]) B.beam('rail', P(t0, 3.75, face + d), P(t1, 3.75, face + d), 0.015, 0.07);
    for (const [d, r, k] of [[0.07, 0.022, 'rubber'], [0.12, 0.018, 'rubber'], [0.17, 0.024, 'rubber'], [0.23, 0.014, 'paintRed'], [0.26, 0.014, 'rubber']]) B.rod(k, P(t0, 3.75, face + d), P(t1, 3.75, face + d), r, 6);
    for (let t = t0 + 0.5; t < t1; t += 1.6) B.beam('darkSteel', P(t, 3.69, 0.3), P(t, 3.69, face + 0.32), 0.05, 0.05);
    if (board === null) continue;
    // A distribution board: its case, breakers behind a pane, a lever, conduits up to the tray.
    placed(B, ...P(board, 0, face), turn, T => {
      T.box('machineFlat', 1.15, 1.25, 0.2, 0, 1.75, 0.1); T.box('darkSteel', 1.2, 0.05, 0.26, 0, 2.4, 0.12); T.box('glassDark', 0.8, 0.42, 0.012, 0, 2.02, 0.206);
      for (let i = 0; i < 6; i++) T.box('case', 0.09, 0.2, 0.03, -0.32 + i * 0.128, 1.5, 0.215);
      T.turn('steel', [[0.001, 0], [0.09, 0], [0.1, 0.02], [0.08, 0.05]], -0.3, 1.27, 0.2, { axis: 'z', seg: 16 }); T.geo('dial', new THREE.CircleGeometry(0.075, 16).translate(-0.3, 1.27, 0.256)); T.box('paint2', 0.083, 0.007, 0.004, -0.3 + 0.017, 1.27 + 0.015, 0.256 + 0.004, 0, 0, 0.72); T.box('paintRed', 0.05, 0.22, 0.06, 0.4, 1.3, 0.24);
      for (const x of [-0.4, -0.3, 0, 0.3, 0.4]) T.rod('rail', [x, 2.4, 0.1], [x, 3.68, 0.1], 0.018, 6);
    });
  }
  return stand(ctx, 'wall-runs', B, { seen: 30 });
}

export const buildOutfit = ctx => [buildGear(ctx), buildMasts(ctx), buildFittings(ctx), buildWallRuns(ctx)];
