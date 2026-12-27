/**
 * kettle/grand/yard.js — what stands about the open ground: a steam crane at work over the scrap, a traction engine and its dray by the gate, the
 * castings laid out for collection (a ship's screw, a bell, an anchor, a spur wheel), an old boiler on its cradles, a train of tubs, a pair of timber
 * cooling towers, and the stacks every works leaves lying: rails, pipes, wheels on their axles, moulds, drums of cable.
 */

import * as THREE from 'three';
import { Rig, TAU, polar, mix, mix3 } from './kit.js';
import { track } from './railway.js';
import { crate, pallet } from './interior.js';
import { tub } from './power.js';

const H2 = Math.PI / 2;
/** Baulks to keep a thing off the wet. */
const baulks = (A, list, h = 0.22) => { for (const [x0, z0, x1, z1] of list) A.beam('timber', [x0, h / 2, z0], [x1, h / 2, z1], [0.24, h], { c: 0.02 }); };

/** THE TRACTION ENGINE: single-cylinder, a canopy over it, its flywheel on the near side; a dray hooked on behind with a casting under ropes. */
export function buildTraction(w) {
  const A = new Rig(w, 'traction-engine'), g = 'paintGreen', bk = 'paintBlack';
  A.at(24.5, 0, 86.5, -H2 + 0.12, () => {
    // z is ahead. The hind wheels, their strakes set slantwise; the fore pair on a perch that swivels under the smokebox.
    for (const s of [-1, 1]) {
      A.within([s * 1.02, 1.0, -0.95], () => { A.wheel('paintRed', 1.0, { rim: 0.07, thick: 0.46, spokes: 14, hub: 0.17, hubT: 0.6, arm: [0.03, 0.06], n: 40 }); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; A.box('oldIron', [0.05, 0.035, 0.52], [Math.cos(a) * 1.01, Math.sin(a) * 1.01, 0], { rot: [0.45, 0, a + H2], solid: false, tier: 1 }); } }, [0, H2, 0]);
      A.within([s * 0.72, 0.58, 2.1], () => A.wheel('paintRed', 0.58, { rim: 0.06, thick: 0.24, spokes: 10, hub: 0.11, hubT: 0.36, arm: [0.025, 0.05], n: 32 }), [0, H2, 0]);
      A.slab(g, [[-1.75, 0.75], [0.35, 0.75], [0.45, 1.2], [0.4, 2.15], [-0.25, 2.3], [-0.9, 2.1], [-1.1, 1.65], [-1.75, 1.5]].map(([z, y]) => [z, y]), 0.03, [s * 0.52, 0, 0], { ry: -H2 });
      A.slab(g, [[-1.95, 1.5], [0.05, 1.5], ...Array.from({ length: 11 }, (_, i) => { const a = i / 10 * Math.PI; return [-0.95 + Math.cos(a) * 1.12, 1.0 + 0.5 + Math.sin(a) * 0.62]; })].slice(2), 0.03, [s * 0.76, 0, 0], { ry: -H2 });
    }
    A.rod('steel', [-1.3, 1.0, -0.95], [1.3, 1.0, -0.95], 0.06, 10); A.rod('oldIron', [-0.9, 0.58, 2.1], [0.9, 0.58, 2.1], 0.055, 10); A.lathe('oldIron', [[0.2, 0.6], [0.2, 0.72], [0.1, 0.8], [0.1, 1.05], [0.3, 1.12]], 14, [0, 0, 2.1]);
    // Boiler: lagged and banded with brass; smokebox, door, chimney with its copper cap.
    A.turn(g, [[0.44, 0], [0.44, 1.75]], 28, [0, 1.52, 0.2], [0, 0, 1]); for (const z of [0.3, 0.88, 1.46, 1.92]) A.turn('brass', [[0.443, 0], [0.45, 0], [0.45, 0.04], [0.443, 0.04]], 28, [0, 1.52, z], [0, 0, 1], { solid: false });
    A.turn(bk, [[0.47, 0], [0.47, 0.6], [0.44, 0.61], [0.36, 0.63], [0.2, 0.69], [0.001, 0.71]], 28, [0, 1.52, 1.95], [0, 0, 1]); A.beam('steel', [0, 1.52, 2.7], [0.16, 1.4, 2.72], [0.03, 0.03], { tier: 1 }); A.beam(bk, [-0.4, 1.52, 2.62], [0.36, 1.52, 2.62], [0.03, 0.05], { tier: 1, solid: false }); for (let i = 0; i < 16; i++) { const [a, b] = polar(0.42, i / 16 * TAU); A.head(bk, [a, 1.52 + b, 2.57], [0, 0, 1]); }
    A.lathe(bk, [[0.3, 1.88], [0.2, 1.98], [0.17, 2.1], [0.2, 3.1], [0.23, 3.12], [0.23, 3.2], [0.19, 3.22], [0.17, 3.2]], 22, [0, 0, 2.25]); A.lathe('copper', [[0.2, 3.2], [0.27, 3.24], [0.32, 3.36], [0.29, 3.42], [0.2, 3.42], [0.17, 3.2]], 24, [0, 0, 2.25]);
    // The cylinder and valve chest over the smokebox end, its rod to the crank; safety valves; the governor's two balls.
    A.box(g, [0.36, 0.34, 0.62], [0.05, 2.12, 1.32], { c: 0.05 }); A.box('brass', [0.38, 0.02, 0.5], [0.05, 2.2, 1.32], { solid: false }); A.lathe('brass', [[0.1, 0], [0.1, 0.12], [0.05, 0.16], [0.05, 0.3], [0.07, 0.32], [0.001, 0.36]], 14, [0.05, 2.28, 1.45]); A.bar('ingot', [0.05, 2.12, 1.0], [0.05, 2.14, 0.55], 0.025, 8, { tier: 0 }); for (const y of [2.02, 2.24]) A.box('steel', [0.09, 0.03, 0.6], [0.05, y, 0.72], { solid: false, tier: 0 }); A.beam('ingot', [0.05, 2.14, 0.6], [0.05, 2.36, -0.3], [0.045, 0.08], { solid: false, tier: 0 });
    A.bar('brass', [-0.22, 2.28, 1.1], [-0.22, 2.74, 1.1], 0.016, 6); for (const e of [-1, 1]) { A.bar('brass', [-0.22, 2.7, 1.1], [-0.22 + e * 0.13, 2.52, 1.1], 0.01, 5); A.geo('brass', A.ball(0.04, 10), new THREE.Matrix4().makeTranslation(-0.22 + e * 0.13, 2.5, 1.1), { tier: 1 }); }
    // Crankshaft across the hornplates; the flywheel with its curved arms; the gears behind it under a guard.
    A.rod('ingot', [-0.85, 2.18, -0.28], [0.98, 2.18, -0.28], 0.05, 10); A.within([0.86, 2.18, -0.28], () => A.wheel('paintRed', 0.68, { rim: 0.09, thick: 0.15, spokes: 6, hub: 0.1, n: 44, curved: true, arm: [0.055, 0.05] }), [0, H2, 0]);
    A.within([-0.66, 2.18, -0.28], () => A.gear('oldIron', 0.17, 14, 0.12, { holes: 0 }), [0, H2, 0]); A.within([-0.66, 1.64, -0.62], () => A.gear('oldIron', 0.47, 38, 0.1, {}), [0, H2, 0]);
    // The footplate and tender: coal in it, the draw-pin; the steersman's wheel, regulator, reversing lever, gauge.
    A.box(g, [1.02, 1.15, 0.04], [0, 1.28, -2.35], {}); for (const s of [-1, 1]) A.box(g, [0.04, 1.15, 0.78], [s * 0.5, 1.28, -1.97], {}); A.box(bk, [1.0, 0.05, 1.7], [0, 0.74, -1.5], {}); A.heap('coal', 0, 1.35, -2.0, 0.45, 0.34, 0.5, { seed: 8 }); A.box('oldIron', [0.3, 0.12, 0.3], [0, 0.72, -2.45], {}); A.drum(g, 0.2, 0.7, 16, [0, 0.95, -2.62], 'x', {});
    A.within([-0.36, 2.02, -0.95], () => A.wheel(bk, 0.24, { rim: 0.03, thick: 0.03, spokes: 5, n: 24, arm: [0.01, 0.02] }), [-0.5, 0, 0]); A.bar('steel', [-0.36, 2.02, -0.95], [-0.36, 1.3, 0.2], 0.018, 6); A.bar('steel', [0.3, 1.6, -0.8], [0.3, 2.35, -0.95], 0.015, 6); A.gauge(0.1, 2.3, -0.35, Math.PI, 0.08); A.rod('oldIron', [-0.6, 0.98, 0.34], [0.6, 0.98, 0.34], 0.06, 10); for (const s of [-1, 1]) A.chain('oldIron', [s * 0.42, 0.98, 0.36], [s * 0.56, 0.62, 2.06], 0.04, 0.05);
    // The canopy on its six stanchions, a boarded edge round it; lamps.
    A.skin('roofSheet', 14, 1, (u, v) => [mix(-1.12, 1.12, u), 3.16 + Math.sin(u * Math.PI) * 0.17, mix(-2.4, 1.85, v)], { flip: true, tier: 0 }); A.skin('timber', 14, 1, (u, v) => [mix(-1.12, 1.12, u), 3.13 + Math.sin(u * Math.PI) * 0.17, mix(-2.4, 1.85, v)], { tier: 0 }); for (const s of [-1, 1]) { A.box(g, [0.03, 0.17, 4.25], [s * 1.12, 3.1, -0.27], { solid: false, tier: 0 }); for (const z of [-2.2, -0.25, 1.6]) A.bar('steel', [s * (z > 0 ? 0.44 : 0.54), z > 0 ? 1.6 : 1.4, z], [s * 1.04, 3.14, z], 0.024, 8, { tier: 0 }); }
    for (const z of [-2.4, 1.85]) A.box(g, [2.24, 0.17, 0.03], [0, 3.1, z], { solid: false, tier: 0 }); for (const s of [-1, 1]) { A.box(bk, [0.15, 0.2, 0.14], [s * 0.4, 1.94, 2.42], { c: 0.02, tier: 1 }); A.drum('brass', 0.05, 0.05, 12, [s * 0.4, 1.95, 2.51], 'z', { tier: 1 }); }
    // The dray.
    A.beam('timber', [0, 0.72, -2.7], [0, 0.72, -4.1], [0.14, 0.14], {}); for (const s of [-1, 1]) { for (const z of [-4.5, -7.4]) A.within([s * 1.0, 0.5, z], () => A.wheel('timber', 0.5, { rim: 0.09, thick: 0.14, spokes: 12, hub: 0.12, hubT: 0.3, arm: [0.03, 0.06], n: 30 }), [0, H2, 0]); A.beam('timber', [s * 0.72, 0.92, -3.9], [s * 0.72, 0.92, -8.2], [0.12, 0.18], {}); }
    for (const z of [-4.5, -7.4]) A.rod('oldIron', [-1.05, 0.5, z], [1.05, 0.5, z], 0.05, 8); for (const z of [-4.5, -7.4]) A.box('timber', [1.5, 0.34, 0.2], [0, 0.69, z], {}); for (let i = 0; i < 22; i++) A.box('timber', [2.0, 0.05, 0.18], [0, 1.035, -3.95 - i * 0.194], { solid: i % 4 === 0, tier: 0 });
    for (const z of [-5.2, -6.8]) A.box('timber', [1.4, 0.2, 0.22], [0, 1.16, z], {}); A.within([0, 1.82, -6.0], () => { A.lathe('oldIron', [[0.36, -1.35], [0.82, -1.35], [0.82, -1.18], [0.56, -1.12], [0.56, 1.12], [0.82, 1.18], [0.82, 1.35], [0.36, 1.35], [0.36, -1.35]], 30, [0, 0, 0]); for (let i = 0; i < 12; i++) { const [a, b] = polar(0.7, i / 12 * TAU); for (const s of [-1, 1]) A.cyl('caseDark', 0.05, 0.05, 0.02, 8, [a, s * 1.355, b], { tier: 1 }); } }, [H2, 0, 0]);
    for (const z of [-5.3, -6.7]) A.run('lag', Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [Math.cos(a) * (i % 12 ? 0.6 : 0.95), i % 12 ? 1.82 + Math.sin(a) * 0.6 : 1.08, z]; }), 0.022, 5, { tier: 1 });
  });
  for (const [x, z, y] of [[33.6, 88.6, 0.3], [34.8, 89.2, 1.1]]) reel(A, x, z, y);
  return A.done();
}
/** A drum of cable, standing on its flanges. */
function reel(A, x, z, yaw, R = 0.72, W = 0.8) {
  A.within([x, R + 0.02, z], () => {
    for (const s of [-1, 1]) { A.lathe('timber', [[0.05, 0], [R, 0], [R, 0.06], [0.05, 0.06], [0.05, 0]], 26, [0, s * W / 2 - 0.03, 0]); for (let i = 0; i < 6; i++) { const [a, b] = polar(1, i / 6 * TAU); A.beam('timber', [a * 0.1, s * (W / 2 + 0.05), b * 0.1], [a * R * 0.96, s * (W / 2 + 0.05), b * R * 0.96], [0.03, 0.1], { solid: false, tier: 0 }); } A.hoop('darkSteel', 0, s * W / 2 - 0.03, 0, R, 0.06, 0.008, 26); }
    const p = [[0.001, -W / 2 + 0.03]]; for (let i = 0; i <= 13; i++) p.push([R * 0.74 + (i % 2) * 0.024, mix(-W / 2 + 0.03, W / 2 - 0.03, i / 13)]); p.push([0.001, W / 2 - 0.03]); A.lathe('rubber', p, 26, [0, 0, 0]); A.cyl('oldIron', 0.09, 0.09, W + 0.2, 10, [0, 0, 0], {});
  }, [H2, yaw, 0]);
}

/** THE CASTINGS YARD, left of the gate: what the works has poured, dressed and set out on baulks to be fetched. */
export function buildCastings(w) {
  const A = new Rig(w, 'castings-yard');
  // A ship's screw, four blades, four metres across, lying on its boss with one side propped.
  A.at(-17.5, 0, 77.5, 0.5, () => {
    baulks(A, [[-1.6, -0.9, 1.6, -0.9], [-1.6, 0.9, 1.6, 0.9]]); A.beam('timber', [-1.1, 0.34, -1.3], [-1.1, 0.34, 1.3], [0.24, 0.24], { c: 0.02 });
    A.within([0, 0.74, 0], () => {
      A.lathe('bronze', [[0.16, -0.5], [0.42, -0.5], [0.46, -0.44], [0.44, 0.1], [0.36, 0.42], [0.3, 0.46], [0.16, 0.46], [0.16, -0.5]], 34, [0, 0, 0]);
      for (let b = 0; b < 4; b++) {
        // Each point of a blade lies on its helix: turned by `q` about the boss, raised by the same turn's share of the pitch.
        const at = (u, v, t) => { const r = mix(0.36, 2.1, v), half = 0.62 * Math.sqrt(Math.max(0, 1 - ((v - 0.52) / 0.5) ** 2)) + (v < 0.5 ? 0.22 : 0) * (1 - v) + 0.02, q = b / 4 * TAU + (u - 0.5) * 2 * half / Math.max(0.55, r) - v * 0.28, y = (u - 0.5) * 2 * half * 0.62 * (0.75 / Math.max(0.55, r)) + v * 0.12, th = 0.075 * (1 - v * 0.8) * (1 - (2 * u - 1) ** 2) + 0.006; const [x, z] = polar(r, q); return [x, y + t * th, z]; };
        A.skin('bronze', 14, 16, (u, v) => at(u, v, 1), { flip: true, tier: 0, solid: true }); A.skin('bronze', 14, 16, (u, v) => at(u, v, -1), { tier: 0 });
      }
    }, [0.13, 0, 0.08]);
  });
  // A bell, two and a half metres across the lip, on a cradle; its clapper beside it.
  A.at(-31, 0, 76, -0.4, () => {
    baulks(A, [[-1.5, -0.8, 1.5, -0.8], [-1.5, 0.8, 1.5, 0.8]], 0.3);
    A.lathe('bellMetal', [[1.12, 0.34], [1.26, 0.32], [1.25, 0.42], [1.1, 0.66], [0.94, 1.0], [0.82, 1.4], [0.76, 1.8], [0.72, 2.02], [0.6, 2.16], [0.3, 2.22], [0.001, 2.23]], 48, [0, 0, 0]); for (const [y, r] of [[0.52, 1.2], [0.6, 1.15], [1.24, 0.87], [1.72, 0.775], [1.8, 0.765]]) A.ring('bellMetal', 0, y, 0, r, 0.014, { n: 48, sides: 6, tier: 1 });
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; A.tube('bellMetal', Array.from({ length: 9 }, (_, k) => { const q = k / 8 * Math.PI; return [Math.cos(a) * Math.cos(q) * 0.27, 2.2 + Math.sin(q) * 0.3, Math.sin(a) * Math.cos(q) * 0.27]; }), 0.05, 8, 18, { tier: 0 }); }
    A.rod('oldIron', [1.9, 0.13, -0.7], [1.9, 0.13, 0.7], 0.05, 8); A.geo('oldIron', A.ball(0.17, 16), new THREE.Matrix4().makeTranslation(1.9, 0.17, 0.8), {});
  });
  // An anchor of the old pattern, its stock crossed over the shank, and its cable in a heap.
  A.at(-21, 0, 90.5, 1.0, () => {
    baulks(A, [[-0.9, -1.2, 0.9, -1.2], [-0.9, 1.0, 0.9, 1.0]]);
    A.rod('oldIron', [0, 0.42, -1.7], [0, 0.4, 1.75], 0.13, 12, { r2: 0.1 }); A.beam('timber', [0, 1.35, 1.3], [0, 0.02, 1.3], [0.2, 0.26], { c: 0.02 }); A.beam('timber', [-1.25, 0.6, 1.3], [1.25, 0.6, 1.3], [0.24, 0.26], { c: 0.03 }); for (const x of [-0.8, -0.3, 0.3, 0.8]) A.box('darkSteel', [0.06, 0.3, 0.29], [x, 0.6, 1.3], { solid: false, tier: 1 });
    A.tube('oldIron', Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - 0.5) * 2.1; return [Math.sin(a) * 1.45, 0.42, -1.72 + (1 - Math.cos(a)) * 1.45]; }), 0.13, 10, 26, { solid: true, tier: 0 });
    for (const s of [-1, 1]) { const x = s * Math.sin(1.05) * 1.45, z = -1.72 + (1 - Math.cos(1.05)) * 1.45; A.at(x, 0.42, z, s * 0.62, () => A.slab('oldIron', [[-0.3, -0.3], [0.3, -0.3], [0, 0.46]], 0.09, [0, 0, 0], { ry: 0 })); }
    A.within([0, 0.42, 1.95], () => A.ring('oldIron', 0, 0, 0, 0.22, 0.045, { n: 20, sides: 7, tier: 0 }), [0, 0, H2]);
    for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.22 + (i % 7) * 0.09; const x = 1.7 + Math.cos(a) * r, z = 1.6 + Math.sin(a) * r, y = 0.09 + (1 - r / 0.9) * 0.36 * (i / 26); const t = new THREE.TorusGeometry(0.12, 0.034, 5, 10); t.scale(0.8, 1.5, 1); A.geo('oldIron', t, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(H2 + Math.sin(i * 3.3) * 0.7, i * 1.7, 0)).setPosition(x, y, z), { solid: false, tier: 1 }); }
  });
  // A mortice wheel, its teeth cast, leaning on a trestle; a stack of ingots chocked beside it.
  A.at(-31.6, 0, 67.2, 0.5, () => {
    A.within([0, 1.52, 0], () => A.gear('oldIron', 1.55, 48, 0.26, { holes: 6 }), [-0.2, 0, 0]);
    for (const s of [-0.8, 0.8]) { A.beam('timber', [s, 0.05, -1.35], [s, 1.95, -0.6], [0.14, 0.14], {}); A.beam('timber', [s, 0.1, -1.4], [s, 0.1, 0.5], [0.14, 0.18], {}); } A.beam('timber', [-1.0, 1.86, -0.62], [1.0, 1.86, -0.62], [0.14, 0.14], {}); for (const s of [-1, 1]) A.slab('timber', [[0, 0], [0.5, 0], [0, 0.4]], 0.2, [s * 0.6, 0.18, 0.28], { ry: s > 0 ? 0 : Math.PI });
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) A.at(2.7 + (j % 2 ? i * 0.4 - 0.6 : 0), 0.13 + j * 0.24, j % 2 ? 0 : i * 0.4 - 0.6, j % 2 ? 0 : H2, () => A.box('oldIron', [0.32, 0.22, 1.5], [0, 0, 0], { c: 0.03, taper: null }));
  });
  A.at(-26, 0, 91, 0, () => { crate(A, 0, 0, 0, 1.3, 1.0, 1.0); crate(A, 1.4, 0, 0.3, 0.9, 0.7, 0.9); });
  return A.done();
}

/** AN OLD BOILER, drawn and stood on cradles in the open: a two-flued Lancashire with its front off and one plate cut out. */
export function buildOldBoiler(w) {
  const A = new Rig(w, 'old-boiler');
  A.at(-43, 0, 90, 0.16 + H2, () => {
    const R = 1.25, L = 8.4, y = R + 0.42;
    for (const z of [-2.9, 0, 2.9]) { A.slab('timber', [[-1.5, 0], [1.5, 0], [1.5, 0.55], ...Array.from({ length: 9 }, (_, i) => { const a = mix(0.75, -0.75, i / 8); return [Math.sin(a) * (R + 0.01), y - Math.cos(a) * (R + 0.01)]; }), [-1.5, 0.55]], 0.34, [0, 0, z]); }
    A.turn('rusted', [[R, 0], [R, L]], 40, [0, y, -L / 2], [0, 0, 1]); A.turn('rusted', [[R - 0.03, L], [R - 0.03, 0]], 40, [0, y, -L / 2], [0, 0, 1], { solid: false });
    for (let i = 0; i <= 5; i++) { const z = -L / 2 + 0.06 + i * (L - 0.12) / 5; A.turn('rusted', [[R, -0.07], [R + 0.018, -0.07], [R + 0.018, 0.07], [R, 0.07]], 40, [0, y, z], [0, 0, 1], { solid: false }); for (let k = 0; k < 44; k++) for (const d of [-0.035, 0.035]) { const [a, b] = polar(R + 0.018, k / 44 * TAU); A.head('rusted', [a, y + b, z + d], [a, b, 0], 0.02); } }
    // The front tube-plate with its two flues, open right through; gussets; the mudhole.
    const ring = (cx, cy, r) => Array.from({ length: 22 }, (_, i) => [cx + Math.cos(i / 22 * TAU) * r, cy + Math.sin(i / 22 * TAU) * r]); for (const z of [-L / 2 + 0.3, L / 2 - 0.3]) A.slab('rusted', ring(0, y, R - 0.035), 0.03, [0, 0, z], { holes: [ring(-0.55, y - 0.18, 0.45), ring(0.55, y - 0.18, 0.45), ring(0, y - 0.9, 0.16)] });
    for (const s of [-1, 1]) { A.turn('rusted', [[0.45, 0], [0.45, L - 0.4]], 26, [s * 0.55, y - 0.18, -L / 2 + 0.2], [0, 0, 1], { solid: false }); A.turn('caseDark', [[0.43, L - 0.4], [0.43, 0]], 26, [s * 0.55, y - 0.18, -L / 2 + 0.2], [0, 0, 1], { solid: false }); }
    A.lathe('rusted', [[0.36, R - 0.08], [0.36, R + 0.34], [0.46, R + 0.36], [0.46, R + 0.42], [0.001, R + 0.44]], 22, [0, y, -1.2]); A.lathe('oldIron', [[0.16, R - 0.04], [0.16, R + 0.26], [0.25, R + 0.27], [0.25, R + 0.33], [0.13, R + 0.33]], 18, [0, y, 1.6]);
    for (let i = 0; i < 9; i++) A.rod('oldIron', [2.0 + (i % 5) * 0.11, 0.06 + Math.floor(i / 5) * 0.1, -2.2], [2.0 + (i % 5) * 0.11, 0.06 + Math.floor(i / 5) * 0.1, 1.6], 0.045, 8, { open: true }); A.lumps('rusted', -1.9, 0.02, -1, 0.8, 12, 0.1);
  });
  return A.done();
}

/* ------------------------------------------------------------------- the scrap yard and its crane */

export const CRANE = { x: 63, z: 29 };
/** THE SCRAP YARD's ground: the crane's own length of line, the truck it runs on, the heap it feeds from, girders, plates, pigs in stacks. */
export function buildScrapyard(w) {
  const A = new Rig(w, 'scrap-yard'), { x: X, z: Z } = CRANE;
  track(A, [X, Z - 9.5], [X, Z + 10.5], {}); for (const s of [-1, 1]) { const z = Z + (s < 0 ? -9.3 : 10.3); for (const e of [-0.72, 0.72]) { A.beam('timber', [X + e, 0, z], [X + e, 1.15, z], [0.28, 0.28], {}); A.beam('timber', [X + e, 0.1, z + s * 1.1], [X + e, 0.9, z + s * 0.1], [0.2, 0.2], {}); } A.beam('timber', [X - 1.2, 1.0, z - s * 0.2], [X + 1.2, 1.0, z - s * 0.2], [0.3, 0.3], { c: 0.02 }); }
  // The truck: a deep frame on four axles, screw jacks let down on packing, the toothed ring the crane slews on.
  A.at(X, 0, Z, 0, () => {
    A.box('paintYellow', [2.3, 0.42, 5.0], [0, 1.12, 0], { c: 0.03 }); for (const z of [-1.9, -0.75, 0.75, 1.9]) { A.rod('oldIron', [-0.95, 0.6, z], [0.95, 0.6, z], 0.06, 8); for (const s of [-1, 1]) { A.drum('oldIron', 0.42, 0.13, 26, [s * 0.76, 0.6, z], 'x', { bevel: 0.02 }); A.drum('steel', 0.12, 0.2, 12, [s * 0.82, 0.6, z], 'x', { solid: false }); A.box('darkSteel', [0.14, 0.34, 0.3], [s * 1.0, 0.66, z], { c: 0.02 }); } }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { A.beam('paintYellow', [sx * 1.0, 1.1, sz * 2.2], [sx * 1.95, 1.1, sz * 2.2], [0.24, 0.26], {}); A.rod('steel', [sx * 1.85, 0.24, sz * 2.2], [sx * 1.85, 1.35, sz * 2.2], 0.05, 10); A.cyl('oldIron', 0.17, 0.2, 0.1, 14, [sx * 1.85, 0.27, sz * 2.2], {}); A.box('timber', [0.6, 0.22, 0.5], [sx * 1.85, 0.11, sz * 2.2], {}); }
    A.lathe('oldIron', [[0.4, 1.33], [1.08, 1.33], [1.08, 1.46], [0.4, 1.46]], 40, [0, 0, 0]); for (let i = 0; i < 48; i++) { const [a, b] = polar(1.11, i / 48 * TAU); A.box('oldIron', [0.07, 0.11, 0.08], [a, 1.39, b], { rot: [0, i / 48 * TAU, 0], solid: false, tier: 1 }); }
  });
  // A rail round the reach of its tail, a bar across the line at either end: nobody is to stand where the ballast weight comes round.
  for (const s of [-1, 1]) { A.rail('paintYellow', [[X + s * 1.15, 0.02, Z - 3.45], [X + s * 3.3, 0.02, Z - 3.45], [X + s * 3.3, 0.02, Z + 3.45], [X + s * 1.15, 0.02, Z + 3.45]], { step: 1.15, toe: null }); for (const e of [-0.62, 0]) A.beam('paintRed', [X - 1.2, 1.05 + e, Z + s * 3.45], [X + 1.2, 1.05 + e, Z + s * 3.45], [0.06, 0.09], {}); }
  // The heap: ends of girder, plate, gear, pipe, a flywheel broken in three, thrown together and settled.
  const hx = 74.5, hz = 24, rnd = i => { const s = Math.sin(i * 127.1 + 3.3) * 43758.5453; return s - Math.floor(s); };
  A.heap('rusted', hx, -0.05, hz, 3.6, 3.0, 1.1, { seed: 21, rough: 0.3 });
  for (let i = 0; i < 46; i++) {
    const a = i * 2.399, r = 3.1 * Math.sqrt((i + 0.5) / 46), x = hx + Math.cos(a) * r, z = hz + Math.sin(a) * r * 0.86, y = 0.18 + 1.05 * Math.max(0, 1 - r / 3.5) + rnd(i) * 0.15, th = rnd(i + 9) * TAU, tilt = (rnd(i + 20) - 0.5) * 0.9, L = 0.8 + rnd(i + 31) * 1.7, key = ['rusted', 'oldIron', 'rusted', 'steel'][i % 4];
    const d = [Math.cos(th) * Math.cos(tilt) * L / 2, Math.sin(tilt) * L / 2, Math.sin(th) * Math.cos(tilt) * L / 2], p = [x - d[0], Math.max(0.1, y - d[1]), z - d[2]], q = [x + d[0], Math.max(0.1, y + d[1]), z + d[2]];
    if (i % 5 === 0) A.joist(key, p, q, 0.26, 0.18, 0.025, { turn: rnd(i) * 3 }); else if (i % 5 === 1) A.turn(key, [[0.12, 0], [0.12, L], [0.1, L], [0.1, 0], [0.12, 0]], 12, p, [(q[0] - p[0]) / L, (q[1] - p[1]) / L, (q[2] - p[2]) / L], { tier: 0 }); else if (i % 5 === 2) A.box(key, [0.5 + rnd(i) * 0.7, 0.03, 0.4 + rnd(i + 4) * 0.8], [x, y + 0.1, z], { rot: [tilt, th, tilt * 0.6], tier: 0 }); else if (i % 5 === 3) A.within([x, y + 0.15, z], () => A.gear(key, 0.22 + rnd(i + 2) * 0.28, 18, 0.09, { holes: 0 }), [tilt + 1, th, 0]); else A.beam(key, p, q, [0.09, 0.09], { tier: 0 });
  }
  for (const [px, pz, yaw, a0] of [[70.4, 21.6, 0.4, 0.3], [71.6, 27.6, 2.2, 1.9]]) A.within([px, 0.9, pz], () => { const n = 12, at = (r, q) => [Math.cos(q) * r, Math.sin(q) * r]; A.slab('oldIron', [...Array.from({ length: n + 1 }, (_, i) => at(1.5, a0 + i / n * 1.9)), ...Array.from({ length: n + 1 }, (_, i) => at(1.27, a0 + 1.9 - i / n * 1.9))], 0.24, [0, 0, 0]); for (const q of [a0 + 0.5, a0 + 1.4]) A.beam('oldIron', [...at(1.3, q), 0], [...at(0.45, q), 0], [0.09, 0.14], {}); }, [-0.35, yaw, 0]);
  // Girders and pigs in their stacks.
  A.at(74, 0, 35.5, 0.06, () => { baulks(A, [[-0.9, -2, 0.9, -2], [-0.9, 2, 0.9, 2]]); for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) A.joist(i % 2 ? 'rusted' : 'steel', [-0.62 + i * 0.4 + j * 0.2, 0.22 + 0.17 + j * 0.34, -3.2 + (i + j) % 3 * 0.14], [-0.62 + i * 0.4 + j * 0.2, 0.22 + 0.17 + j * 0.34, 3.2 + (i * 2 + j) % 3 * 0.12], 0.32, 0.26); });
  for (const [px, pz] of [[54.6, 33.5], [54.6, 36.2]]) A.at(px, 0, pz, 0, () => { for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) { const t = j % 2, o = (i - 2.5) * 0.26; A.box('oldIron', t ? [1.6, 0.13, 0.17] : [0.17, 0.13, 1.6], [t ? 0 : o, 0.07 + j * 0.135, t ? o : 0], { c: 0.03, tier: 0, solid: true }); } });
  for (let i = 0; i < 5; i++) A.at(54.4, 0, 22 + i * 1.02, H2, () => { A.within([0, 0.5, 0], () => { for (const s of [-1, 1]) { A.lathe('steel', [[0.36, s * 0.7 - 0.06], [0.48, s * 0.7 - 0.06], [0.5, s * 0.7 + 0.05 * s], [0.46, s * 0.7 + 0.06], [0.36, s * 0.7 + 0.06], [0.36, s * 0.7 - 0.06]], 26, [0, 0, 0]); A.lathe('oldIron', [[0.09, s * 0.7 - 0.07], [0.37, s * 0.7 - 0.025], [0.37, s * 0.7 + 0.025], [0.09, s * 0.7 + 0.07]], 22, [0, 0, 0], { solid: false }); } A.cyl('oldIron', 0.075, 0.075, 1.75, 12, [0, 0, 0], {}); }, [0, 0, H2]); });
  return A.done();
}
/** THE STEAM CRANE's upper works, slewing over the scrap: vertical boiler, winding engine and gears, the lattice jib, its hook on two falls. */
export function buildCrane(w) {
  const c = new Rig(w, 'steam-crane', { whole: true }), Y = 'mvYellow', I = 'mvIron';
  c.box(Y, [2.0, 0.24, 4.6], [0, 0.12, -0.6], { c: 0.03 }); for (const s of [-1, 1]) c.slab(Y, [[-1.0, 0.24], [1.5, 0.24], [1.2, 0.7], [0.45, 2.5], [0.1, 2.5], [-1.0, 0.9]], 0.05, [s * 0.86, 0, 0], { ry: -H2 });
  // Boiler, chimney, water tank and its weight behind; the driver's roof.
  c.lathe('mvGreen', [[0.62, 0.24], [0.62, 2.35], [0.5, 2.5], [0.2, 2.56], [0.17, 2.6], [0.15, 3.7], [0.2, 3.74], [0.2, 3.82], [0.14, 3.82]], 30, [0, 0, -1.65]); for (const y of [0.5, 1.2, 1.9, 2.32]) c.hoop('mvBright', 0, y, -1.65, 0.62, 0.05, 0.012, 30); for (let i = 0; i < 26; i++) { const [a, b] = polar(0.625, i / 26 * TAU); c.head(I, [a, 2.4, -1.65 + b * 0.97], [a, 0.4, b], 0.02); }
  c.box(I, [0.44, 0.36, 0.1], [0, 0.72, -1.03], { c: 0.04 }); c.box(I, [2.0, 0.85, 0.5], [0, 0.6, -2.65], { c: 0.04 }); for (const s of [-1, 1]) c.box('mvGreen', [0.3, 1.1, 1.3], [s * 0.84, 0.8, -1.7], { c: 0.04 });
  c.skin('mvRust', 12, 1, (u, v) => [mix(-1.1, 1.1, u), 2.95 + Math.sin(u * Math.PI) * 0.16, mix(-1.1, 0.75, v)], { flip: true }); c.skin('mvRust', 12, 1, (u, v) => [mix(-1.1, 1.1, u), 2.93 + Math.sin(u * Math.PI) * 0.16, mix(-1.1, 0.75, v)], {}); for (const s of [-1, 1]) for (const z of [-1.0, 0.65]) c.rod(I, [s * 1.02, 0.24, z], [s * 1.02, 2.96, z], 0.025, 8);
  // Two drums geared together, the cylinder at one side, levers, the hand brake.
  for (const [y, z, r] of [[1.0, 0.25, 0.24], [1.66, 0.12, 0.2]]) { c.drum(I, r, 1.3, 22, [0, y, z], 'x'); for (let i = 0; i < 11; i++) c.within([-0.5 + i * 0.1, y, z], () => c.ring('mvSteel', 0, 0, 0, r + 0.012, 0.022, { n: 20, sides: 5 }), [0, 0, H2]); for (const s of [-1, 1]) c.drum(I, r + 0.12, 0.05, 24, [s * 0.62, y, z], 'x'); }
  c.within([0.74, 1.0, 0.25], () => c.gear(I, 0.46, 40, 0.09, {}), [0, H2, 0]); c.within([0.74, 1.66, 0.12], () => c.gear(I, 0.22, 18, 0.09, { holes: 0 }), [0, H2, 0]); c.box('mvGreen', [0.3, 0.32, 0.7], [-0.98, 0.95, -0.6], { c: 0.04 }); c.rod('mvBright', [-0.98, 0.95, -0.25], [-0.98, 1.0, 0.25], 0.025, 8); c.within([-0.98, 1.0, 0.45], () => c.wheel(I, 0.36, { rim: 0.06, thick: 0.08, spokes: 6, n: 28 }), [0, H2, 0]); for (let i = 0; i < 4; i++) c.rod('mvSteel', [-0.45 + i * 0.12, 0.24, -0.55], [-0.45 + i * 0.12, 1.2, -0.68 - (i % 2) * 0.12], 0.014, 6);
  // The jib: two latticed sides drawing together to the head; stays back to the frame's top; ropes over the sheave.
  const foot = 1.45, reach = 9.4, top = 7.9; for (const s of [-1, 1]) { const a = [s * 0.72, 0.34, foot], b = [s * 0.2, top, reach], a2 = [s * 0.72, 0.86, foot - 0.1], b2 = [s * 0.2, top + 0.28, reach - 0.25], m = mix3(a, b, 0.5), m2 = mix3(a2, b2, 0.5); m2[1] += 0.36; c.beam(Y, a, b, [0.1, 0.12], {}); c.beam(Y, a2, m2, [0.09, 0.1], {}); c.beam(Y, m2, b2, [0.09, 0.1], {}); const up = t => (t < 0.5 ? mix3(a2, m2, t * 2) : mix3(m2, b2, t * 2 - 1)), lo = t => mix3(a, b, t); for (let i = 0; i < 14; i++) { c.beam(Y, i % 2 ? lo(i / 14) : up(i / 14), i % 2 ? up((i + 1) / 14) : lo((i + 1) / 14), [0.05, 0.03], {}); } }
  for (let i = 0; i <= 12; i++) { const t = i / 12, x = mix(0.72, 0.2, t), p = mix3([0, 0.34, foot], [0, top, reach], t); c.beam(Y, [-x, p[1], p[2]], [x, p[1], p[2]], [0.05, 0.05], {}); if (i < 12) { const t1 = (i + 1) / 12, x1 = mix(0.72, 0.2, t1), q = mix3([0, 0.34, foot], [0, top, reach], t1); c.beam(Y, [i % 2 ? -x : x, p[1], p[2]], [i % 2 ? x1 : -x1, q[1], q[2]], [0.045, 0.02], {}); } }
  c.within([0, top + 0.1, reach], () => c.wheel(I, 0.36, { rim: 0.09, thick: 0.13, spokes: 5, n: 26 }), [0, H2, 0]); for (const s of [-1, 1]) { c.rod('mvSteel', [s * 0.86, 2.46, 0.25], [s * 0.18, top + 0.2, reach - 0.2], 0.022, 6); c.rod('mvSteel', [s * 0.86, 2.46, 0.25], [s * 0.86, 0.3, -2.4], 0.03, 6); } c.rod('mvSteel', [0, 1.88, 0.12], [0, top + 0.42, reach - 0.2], 0.018, 5);
  const upper = c.mover(); upper.position.set(CRANE.x, 1.47, CRANE.z);
  const hk = new Rig(w, 'crane-hook', { whole: true }); hk.hook('mvIron', [0, 0, 0], 0.55); hk.rod('mvSteel', [-0.07, 0, 0], [-0.07, 12, 0], 0.014, 5); hk.rod('mvSteel', [0.07, 0, 0], [0.07, 12, 0], 0.014, 5);
  // On its hook: a girder's end, slung by a chain.
  hk.chain('mvSteel', [0, -0.55, 0], [-0.7, -1.4, 0], 0, 0.07); hk.chain('mvSteel', [0, -0.55, 0], [0.7, -1.4, 0], 0, 0.07); hk.joist('mvRust', [-1.2, -1.58, 0], [1.2, -1.58, 0], 0.32, 0.24);
  // The falls are cut to the sheave's height.
  const hook = hk.mover();
  const ropeTop = 1.47 + top + 0.1;
  for (const m of hook.children) { const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 2) p.setY(i, ropeTop - 4.6); p.needsUpdate = true; }
  const advance = t => {
    // Out over the scrap, a wait, round to the stacks by the line, a wait, and back; never a jerk at either end.
    const p = (t / 54) % 1, s = q => { const k = Math.min(1, Math.max(0, q)); return k * k * (3 - 2 * k); }, a = mix(1.92, -1.15, s((p - 0.12) / 0.3) - s((p - 0.62) / 0.3));
    upper.rotation.y = a; hook.position.set(CRANE.x + Math.sin(a) * (reach + 0.36), 4.6, CRANE.z + Math.cos(a) * (reach + 0.36)); hook.rotation.y = a * 0.6 + Math.sin(t * 0.35) * 0.12;
  };
  advance(3); return { nodes: [upper, hook], advance };
}

/* ------------------------------------------------------------------- tubs, towers, stacks */

/** A TRAIN OF TUBS on the narrow line down the east side: a pot-boilered engine, five side-tipping tubs of ore, one over on its side. */
export function buildTubTrain(w) {
  const A = new Rig(w, 'tub-train'), X = 84, z0 = 14, z1 = 60, g = 0.36, y = 0.1;
  for (let z = z0; z <= z1; z += 0.72) A.box('timber', [1.15, 0.1, 0.2], [X, 0.04, z], { solid: false, tier: 0 }); for (const s of [-1, 1]) { A.box('rusted', [0.05, 0.09, z1 - z0], [X + s * g, 0.135, (z0 + z1) / 2], { solid: false }); }
  const axle = (z, r) => { A.rod('oldIron', [X - g - 0.1, 0.18 + r, z], [X + g + 0.1, 0.18 + r, z], 0.035, 8); for (const s of [-1, 1]) { A.drum('oldIron', r, 0.07, 20, [X + s * g, 0.18 + r, z], 'x', { bevel: 0.01 }); A.drum('oldIron', r + 0.03, 0.02, 20, [X + s * (g - 0.045), 0.18 + r, z], 'x', { solid: false }); } };
  // The engine.
  const e = 20; for (const d of [-0.55, 0.55]) axle(e + d, 0.23); A.box('paintBlack', [1.05, 0.16, 2.5], [X, 0.6, e], { c: 0.02 }); A.lathe('paintRed', [[0.36, 0.68], [0.36, 1.75], [0.3, 1.86], [0.12, 1.92], [0.1, 1.96], [0.09, 2.7], [0.14, 2.8], [0.14, 2.9], [0.08, 2.9]], 26, [X, 0, e - 0.55]); for (const h of [0.8, 1.25, 1.68]) A.hoop('brass', X, h, e - 0.55, 0.36, 0.05, 0.008, 26); A.lathe('brass', [[0.05, 1.86], [0.05, 2.02], [0.08, 2.04], [0.001, 2.12]], 12, [X + 0.2, 0, e - 0.55]); A.box('paintRed', [0.95, 0.72, 0.5], [X, 1.04, e + 0.95], { c: 0.03 }); A.drum('paintBlack', 0.13, 0.42, 16, [X + 0.42, 0.95, e + 0.1], 'z', {}); A.bar('ingot', [X + 0.42, 0.95, e - 0.1], [X + 0.46, 0.44, e - 0.45], 0.025, 7, { tier: 0 }); for (const s of [-1, 1]) for (const z of [-0.95, 1.1]) A.bar('steel', [X + s * 0.48, 0.68, e + z], [X + s * 0.48, 2.25, e + z], 0.02, 7, { tier: 0 }); A.skin('roofSheet', 10, 1, (u, v) => [X + mix(-0.62, 0.62, u), 2.24 + Math.sin(u * Math.PI) * 0.12, e + mix(-0.2, 1.3, v)], { flip: true, tier: 0 }); A.skin('roofSheet', 10, 1, (u, v) => [X + mix(-0.62, 0.62, u), 2.22 + Math.sin(u * Math.PI) * 0.12, e + mix(-0.2, 1.3, v)], { tier: 0 }); A.gauge(X, 1.5, e - 0.16, 0, 0.07);
  // The tubs: a V of plate hung between two horned ends.
  const vee = (load) => { A.slab('rusted', [[-0.12, 0], [0.12, 0], [0.62, 0.62], [0.62, 0.72], [-0.62, 0.72], [-0.62, 0.62]], 0.03, [0, 0, -0.72]); A.slab('rusted', [[-0.12, 0], [0.12, 0], [0.62, 0.62], [0.62, 0.72], [-0.62, 0.72], [-0.62, 0.62]], 0.03, [0, 0, 0.72]); for (const s of [-1, 1]) { A.beam('rusted', [s * 0.37, 0.31, -0.72], [s * 0.37, 0.31, 0.72], [0.8 * 0.02, 0.02], { solid: false }); A.geo('rusted', new THREE.BoxGeometry(0.02, 0.8, 1.46), new THREE.Matrix4().makeRotationZ(-s * 0.68).setPosition(s * 0.37, 0.31, 0), { tier: 0 }); A.box('rusted', [0.05, 0.12, 1.5], [s * 0.62, 0.68, 0], { tier: 0 }); } A.box('rusted', [0.26, 0.03, 1.46], [0, 0, 0], { tier: 0 }); if (load) A.heap(load, 0, 0.55, 0, 0.56, 0.68, 0.32, { seed: 5 }); };
  for (let i = 0; i < 5; i++) { const z = 23.2 + i * 2.35; for (const d of [-0.42, 0.42]) axle(z + d, 0.17); A.box('darkSteel', [0.6, 0.1, 1.9], [X, 0.44, z], {}); for (const s of [-1, 1]) { A.beam('darkSteel', [X - 0.26, 0.46, z + s * 0.84], [X, 0.95, z + s * 0.84], [0.07, 0.05], {}); A.beam('darkSteel', [X + 0.26, 0.46, z + s * 0.84], [X, 0.95, z + s * 0.84], [0.07, 0.05], {}); A.box('oldIron', [0.2, 0.14, 0.18], [X, 0.44, z + s * 1.04], { c: 0.03 }); } A.at(X, 0.56, z, 0, () => vee(i === 3 ? null : 'ore')); }
  A.within([X + 2.1, 0.62, 38], () => vee(null), [0, 0.5, 1.9]); A.lumps('ore', X + 2.6, 0.02, 38.4, 1.1, 40, 0.13);
  for (const z of [z0 - 0.2, z1 + 0.2]) { A.box('timber', [1.3, 0.3, 0.3], [X, 0.5, z], { c: 0.02 }); for (const s of [-1, 1]) A.beam('timber', [X + s * 0.45, 0, z], [X + s * 0.45, 0.7, z], [0.2, 0.2], {}); }
  return A.done();
}

/** TWO COOLING TOWERS of timber, north-east: eight-sided, boarded, louvred round the foot, over a basin; the pipes that feed them. */
export function buildCoolers(w) {
  const A = new Rig(w, 'cooling-towers');
  for (const [x, z] of [[70, -85], [87, -83]]) {
    const y = w.getTerrainHeight(x, z), R = 6.2, r1 = 3.9, H = 21, rot = Math.PI / 8, rad = h => { const t = h / H; return mix(R, r1, 1 - (1 - t) ** 1.7); };
    A.within([x, y - 0.2, z], () => {
      A.faceted('wallConcrete', [[7.6, 0], [7.6, 1.15], [7.3, 1.15], [7.3, 0.7]], 8, { solid: true }); A.faceted('pool', [[7.35, 0.82], [0.01, 0.82]], 8, {});
      const n = 9, courses = []; for (let i = 0; i <= n; i++) courses.push([rad(3.4 + (H - 3.4) * i / n), 3.4 + (H - 3.4) * i / n]);
      A.faceted('timber', courses, 8, { solid: true }); A.faceted('caseDark', courses.map(([r, h]) => [r - 0.16, h]).reverse(), 8, {});
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * TAU, P = (r, h, q = a) => [Math.sin(q) * r, h, Math.cos(q) * r], b = a + TAU / 8;
        A.beam('timber', P(R + 0.05, 0.6), P(rad(3.4) + 0.06, 3.4), [0.3, 0.3], {}); for (let i = 0; i < 6; i++) A.beam('timber', P(rad(3.4 + 2.93 * i) + 0.07, 3.4 + 2.93 * i), P(rad(3.4 + 2.93 * (i + 1)) + 0.07, 3.4 + 2.93 * (i + 1)), [0.24, 0.24], { solid: false });
        // The louvres round the foot, the ledges that hold the boards.
        for (let i = 0; i < 5; i++) A.beam('timber', P(R - 0.1, 1.15 + i * 0.48), P(R - 0.1, 1.15 + i * 0.48, b), [0.03, 0.34], { solid: false, tier: 0 }); for (let i = 0; i <= 6; i++) { const h = 3.45 + 2.9 * i, r = rad(h) + 0.12; A.beam('timber', P(r, h), P(r, h, b), [0.14, 0.2], { solid: false, tier: 0 }); }
        for (let i = 1; i < 7; i++) { const t = i / 7, q = h => { const p = P(rad(h) + 0.03, h), s = P(rad(h) + 0.03, h, b); return mix3(p, s, t); }; A.beam('timber', q(3.4), q(H * 0.52), [0.05, 0.03], { solid: false, tier: 1 }); A.beam('timber', q(H * 0.52), q(H), [0.05, 0.03], { solid: false, tier: 1 }); }
      }
      A.ladder('steel', 0, 1.0, H, 0, 0, { hoops: 0 });
    }, [0, rot, 0]);
    A.pipe('rusted', [[x + (x < 80 ? 6 : -6), y + 0.45, z + 9.4], [x + (x < 80 ? 6 : -6) * 0.9, y + 4.9, z + 4], [x, y + 4.9, z]], 0.3, { every: 3 });
  }
  const y = w.getTerrainHeight(78, -74) + 0.45; A.pipe('rusted', [[60, y, -74.6], [92, y, -74.6]], 0.34, { every: 4 }); for (let x = 62; x < 92; x += 5) A.box('wallConcrete', [0.5, 0.5, 0.9], [x, w.getTerrainHeight(x, -74.6) + 0.1, -74.6], {}); for (const x of [68, 88.6]) A.valve('oldIron', [x, y, -74.6], [1, 0, 0], 0.34);
  return A.done();
}

/** STACKS: rails and sleepers by the line, pipes, moulds and chains by the pit, the pump and trough where the horses drank. */
export function buildStacks(w) {
  const A = new Rig(w, 'yard-stacks');
  A.at(-27.4, 0, 48.7, H2 + 0.05, () => { baulks(A, [[-1, -2.6, 1, -2.6], [-1, 0, 1, 0], [-1, 2.6, 1, 2.6]]); for (let j = 0; j < 4; j++) for (let i = 0; i < 9 - j; i++) { const x = -0.8 + i * 0.19 + j * 0.095, yy = 0.23 + j * 0.15, z = ((i * 7 + j * 3) % 5) * 0.05; A.box('rusted', [0.13, 0.02, 7.4], [x, yy, z], { tier: 0, solid: i % 4 === 0 }); A.box('rusted', [0.025, 0.12, 7.4], [x, yy + 0.06, z], { solid: false, tier: 0 }); A.box('steel', [0.07, 0.035, 7.4], [x, yy + 0.13, z], { solid: false, tier: 0 }); } });
  A.at(-20.6, 0, 49.1, 0.1, () => { for (let j = 0; j < 7; j++) for (let i = 0; i < 6; i++) A.box('timber', j % 2 ? [2.4, 0.13, 0.25] : [0.25, 0.13, 2.4], j % 2 ? [0, 0.07 + j * 0.135, -1.0 + i * 0.4] : [-1.0 + i * 0.4, 0.07 + j * 0.135, 0], { c: 0.01, tier: 0 }); });
  // Cast pipes, socketed, pyramided between chocks.
  A.at(-54, 0, -38, 0.12, () => { baulks(A, [[-1.8, -1.6, 1.8, -1.6], [-1.8, 1.6, 1.8, 1.6]]); for (let j = 0; j < 4; j++) for (let i = 0; i < 5 - j; i++) { const x = -1.2 + i * 0.6 + j * 0.3, yy = 0.22 + 0.3 + j * 0.52, f = (i + j) % 2 ? 1 : -1; A.turn('oldIron', [[0.26, 0], [0.26, 4.0], [0.31, 4.05], [0.31, 4.3], [0.26, 4.3], [0.24, 4.05], [0.22, 4.0], [0.22, 0], [0.26, 0]], 20, [x, yy, -f * 2.15], [0, 0, f]); } for (const s of [-1, 1]) for (const z of [-1.6, 1.6]) A.slab('timber', [[0, 0], [0.4, 0], [0, 0.34]], 0.24, [s * 1.52, 0.22, z], { ry: s > 0 ? 0 : Math.PI }); });
  // Ingot moulds, square, eared, standing in rows and one on its side; a heap of chain.
  const mould = (x, y, z, rot = [0, 0, 0]) => A.within([x, y, z], () => { const o = (s, n) => [[-s, -s], [s, -s], [s, s], [-s, s]]; A.lathe('oldIron', [[0.44, 0], [0.4, 1.9], [0.27, 1.9], [0.3, 0.02], [0.44, 0]], 4, [0, 0, 0]); for (const s of [-1, 1]) for (const h of [0.5, 1.5]) A.box('oldIron', [0.12, 0.2, 0.16], [s * 0.34, h, 0], { c: 0.02, solid: false }); }, rot);
  for (let i = 0; i < 6; i++) mould(36.6 + (i % 2) * 0.95, 0, -57.5 + Math.floor(i / 2) * 0.95, [0, Math.PI / 4, 0]); mould(38.6, 0.33, -52.8, [H2, 0.4, 0]); mould(36.7, 0.33, -52.6, [H2, 0.1, 0]);
  for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 0.75 * Math.sqrt(i / 40), t = new THREE.TorusGeometry(0.1, 0.026, 5, 9); t.scale(0.8, 1.5, 1); A.geo('oldIron', t, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(H2 + Math.sin(i * 3.1) * 0.8, i * 1.9, 0)).setPosition(36.8 + Math.cos(a) * r, 0.05 + 0.3 * (1 - r / 0.75), -47.6 + Math.sin(a) * r), { solid: false, tier: 1 }); }
  // Firebrick on pallets under a sheet; barrels.
  for (const [x, z, n] of [[35.8, 40.6, 7], [37.3, 40.8, 5]]) { pallet(A, x, 0, z); for (let j = 0; j < n; j++) A.box('firebrickWall', [1.06 - (j % 2) * 0.02, 0.105, 1.06 - (j % 2) * 0.02], [x, 0.195 + j * 0.11, z], { c: 0.006, tier: 0 }); }
  for (const [x, z] of [[39, 40.4], [39.8, 41], [39.1, 41.5]]) { A.lathe('timber', [[0.001, 0.02], [0.24, 0.02], [0.3, 0.3], [0.32, 0.45], [0.3, 0.6], [0.24, 0.88], [0.22, 0.88], [0.22, 0.83], [0.001, 0.83]], 18, [x, 0, z]); for (const h of [0.08, 0.26, 0.6, 0.78]) A.hoop('darkSteel', x, h, z, h < 0.1 || h > 0.7 ? 0.262 : 0.302, 0.04, 0.006, 18); }
  // The pump: a turned iron post, its handle, a stone trough.
  A.at(-37.6, 0, 14, -H2, () => { A.lathe('paintGreen', [[0.2, 0], [0.2, 0.1], [0.12, 0.16], [0.1, 0.9], [0.13, 0.94], [0.13, 1.1], [0.1, 1.14], [0.1, 1.34], [0.13, 1.38], [0.1, 1.5], [0.03, 1.58], [0.001, 1.64]], 16, [0, 0, 0]); A.tube('paintGreen', [[0, 1.0, 0.08], [0, 1.02, 0.3], [0, 0.9, 0.38]], 0.045, 9, 10, { tier: 0 }); A.tube('oldIron', [[0, 1.3, -0.1], [0, 1.36, -0.34], [0, 0.96, -0.6], [0, 0.6, -0.62]], 0.022, 7, 14); A.span('wallConcrete', -0.95, 0.95, 0, 0.12, 0.25, 0.95, {}); for (const [x0, x1, a0, a1] of [[-0.95, 0.95, 0.25, 0.35], [-0.95, 0.95, 0.85, 0.95], [-0.95, -0.85, 0.25, 0.95], [0.85, 0.95, 0.25, 0.95]]) A.span('wallConcrete', x0, x1, 0.1, 0.52, a0, a1, {}); A.box('pool', [1.7, 0.01, 0.5], [0, 0.42, 0.6], { solid: false }); tub(A, 1.35, 0, 0.55, 0.18, 0.3, 'steel'); });
  return A.done();
}
