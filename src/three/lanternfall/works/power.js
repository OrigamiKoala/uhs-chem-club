/**
 * lanternfall/works/power.js — the wind towers on the hillsides, and the poles that carry their line round the camp.
 *
 * Each tower is an iron lattice with a machine on its head: gearcase, dynamo, a tail vane that holds it to the wind, three blades. The wind here
 * is always from the west, so all of them look that way; they turn at rates of their own.
 */

import * as THREE from 'three';
import { Works, TAU, mix, rng } from './kit.js';

/** [x, z, how high its hub stands, blade length, turns: rad/s] */
export const WINDMILLS = [[-78, 47, 18, 6.6, 1.05], [-93, 36, 19, 7, 0.9], [-105, 18, 19, 7, 1.2], [83, 25, 17, 6.4, 1.1], [95, 6, 18, 7, 0.86]];
/** The pole line's runs, pole by pole. */
export const POLES = [[[-74, 52], [-69, 64], [-57, 76], [-40, 79.5], [-19, 77.5], [-1, 76.8]], [[34, 78], [45.2, 77.6], [55.5, 68], [58.5, 56]], [[83, 32], [72, 40], [66, 48]]];

function tower(A, x, z, H, seed) {
  const g = A.w.plan.landHeight(x, z);
  A.at(x, g, z, 0, () => {
    const r = rng(seed * 91), foot = 2.1, head = 0.42, at = (i, y) => { const [sx, sz] = [[-1, -1], [1, -1], [1, 1], [-1, 1]][((i % 4) + 4) % 4], q = mix(foot, head, Math.pow(y / H, 0.9)); return [sx * q, y, sz * q]; };
    const n = 8, lv = Array.from({ length: n + 1 }, (_, k) => H * (1 - Math.pow(1 - k / n, 1.22)));
    for (let i = 0; i < 4; i++) {
      const f = [at(i, 0)[0], at(i, 0)[2]], fy = A.land(...f);
      A.beam('ironGrey', [f[0], fy - 0.2, f[1]], at(i, lv[1]), [0.12, 0.12]);
      for (let k = 1; k < n; k++) A.beam('ironGrey', at(i, lv[k]), at(i, lv[k + 1]), [0.11, 0.11]);
      A.chunk('footing', [0.95, 0.9, 0.95], [f[0], fy + 0.1, f[1]], { round: 0.2, wear: 0.04, seed: seed + i, solid: true });
      for (let k = 0; k < n; k++) { const a = k ? lv[k] : Math.max(0.5, fy + 0.5); A.bar('ironGrey', at(i, a), at(i + 1, lv[k + 1]), 0.026, 5); A.bar('ironGrey', at(i + 1, a), at(i, lv[k + 1]), 0.026, 5); A.beam('ironGrey', at(i, lv[k + 1]), at(i + 1, lv[k + 1]), 0.055, { solid: false }); A.box('ironGrey', [0.24, 0.26, 0.24], at(i, lv[k + 1]), { solid: false }); }
    }
    // Head: a landing to work from, the bedplate, the machine under its cowl.
    A.plate('steelOut', [[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]], H - 1.15, 0.06); A.rail('steelOut', [[-1.05, H - 1.15, -1.05], [1.05, H - 1.15, -1.05], [1.05, H - 1.15, 1.05], [-1.05, H - 1.15, 1.05]], { close: true, step: 1.05, r: 0.018, h: 0.9 });
    A.cyl('ironBlack', 0.3, 0.36, 0.5, 16, [0, H - 0.35, 0], { solid: false }); A.box('ironGrey', [1.9, 0.14, 0.7], [0.1, H - 0.1, 0], { c: 0.02 });
    A.within([0, H + 0.42, 0], () => A.lathe('ironRed', [[0.001, -1.15], [0.3, -1.1], [0.44, -0.85], [0.47, -0.2], [0.47, 0.6], [0.4, 1.05], [0.22, 1.35], [0.001, 1.4]], 22, [0, 0, 0]), [0, 0, -Math.PI / 2]);
    for (const q of [-0.55, 0.1, 0.7]) A.within([q, H + 0.42, 0], () => A.ring('ironGrey', 0, 0, 0, 0.485, 0.018, { n: 22 }), [0, 0, -Math.PI / 2]);
    A.skin('snow', 10, 6, (u, v) => { const a = (v - 0.5) * 1.7, q = mix(-0.9, 1.05, u), rr = 0.45 + 0.13 * Math.cos(a * 1.8) * Math.min(1, 6 * Math.min(u, 1 - u) + 0.1); return [q, H + 0.42 + Math.cos(a) * rr, Math.sin(a) * rr]; }, { flip: true });
    // The tail: a boom of three rods, and the vane.
    for (const [y, z0] of [[0.75, 0], [0.2, 0.25], [0.2, -0.25]]) A.bar('ironGrey', [0.9, H + y, z0], [4.1, H + 0.45 + (y - 0.45) * 0.3, z0 * 0.2], 0.03, 6, { solid: true });
    for (let k = 1; k < 5; k++) { const q = mix(0.9, 4.1, k / 5), f = 1 - k / 5 * 0.75; A.bar('ironGrey', [q, H + 0.45 + 0.3 * f, 0], [q, H + 0.45 - 0.25 * f, 0.25 * f], 0.014, 4); A.bar('ironGrey', [q, H + 0.45 + 0.3 * f, 0], [q, H + 0.45 - 0.25 * f, -0.25 * f], 0.014, 4); }
    A.slab('ironRed', [[3.6, -0.3], [4.0, -1.0], [5.5, -1.25], [5.5, 1.35], [4.0, 1.1], [3.6, 0.4]], 0.03, [0, H + 0.45, 0]); A.slab('ironWhite', [[4.45, -1.09], [4.95, -1.17], [4.95, 1.26], [4.45, 1.18]], 0.045, [0, H + 0.45, 0]);
    for (const y of [-0.75, 0.1, 0.9]) A.beam('ironGrey', [3.75, H + 0.45 + y * 0.9, 0.04], [5.45, H + 0.45 + y, 0.04], [0.05, 0.03], { solid: false });
    A.ladder('steelOut', 0, 0.3, H - 0.4, foot + 0.12, 0, { hoops: 0, off: 0.12 });
    // (its ladder leans in with the face)
    A.tube('ironBlack', [[0.2, H - 0.4, 0.2], at(1, H * 0.7).map((v, i) => v * (i === 1 ? 1 : 0.9)), at(1, H * 0.3).map((v, i) => v * (i === 1 ? 1 : 0.95)), [at(1, 0)[0] * 0.98, 0.6, at(1, 0)[2] * 0.98]], 0.035, 5, 24);
    A.box('ironGrey', [0.8, 1.25, 0.45], [at(1, 0)[0] * 0.55, A.land(at(1, 0)[0] * 0.55, -foot) + 0.65, -foot + 0.05], { c: 0.03 });
    A.drift(0, 0, 1.7, 5, 0.9, seed, 24);
    for (let i = 0; i < 5; i++) { const a = r() * TAU; A.chunk('boulder', [0.7, 0.5, 0.6], [Math.cos(a) * 3, A.land(Math.cos(a) * 3, Math.sin(a) * 3) + 0.05, Math.sin(a) * 3], { seed: seed * 9 + i, rot: [0, r() * 6, 0], round: 0.8, wear: 0.1, cell: 0.3 }); }
  });
}

/** One rotor about the x axis: hub, spinner, three twisted blades with painted tips and tarred leading edges. */
function rotor(A, R) {
  A.within([0, 0, 0], () => { A.lathe('gearRed', [[0.36, 0], [0.38, 0.18], [0.33, 0.42], [0.2, 0.6], [0.001, 0.68]], 22, [0, 0, 0], { solid: false }); A.cyl('gearDark', 0.3, 0.3, 0.2, 18, [0, -0.08, 0], { solid: false }); }, [0, 0, Math.PI / 2]);
  for (let b = 0; b < 3; b++) A.within(new THREE.Matrix4().makeRotationX(b / 3 * TAU), () => {
    A.cyl('gearSteel', 0.09, 0.11, 0.5, 12, [-0.2, 0.5, 0], { solid: false });
    const sec = (r0, r1, key) => {
      const rows = 9, ring = 10, grid = [];
      for (let j = 0; j <= rows; j++) {
        const y = mix(r0, r1, j / rows), t = (y - 0.55) / (R - 0.55), c = (t < 0.14 ? mix(0.16, 0.62, t / 0.14) : mix(0.62, 0.2, (t - 0.14) / 0.86)) * (t > 0.985 ? 0.6 : 1), h = mix(0.1, 0.022, Math.min(1, t * 1.3)), tw = mix(0.55, 0.05, Math.sqrt(Math.max(0, t))), row = [];
        for (let i = 0; i <= ring; i++) { const a = i / ring * TAU, z = (Math.cos(a) * 0.5 + 0.15) * c, x = Math.sin(a) * h * (0.75 + 0.45 * Math.cos(a)); row.push([-0.2 + x * Math.cos(tw) - z * Math.sin(tw) * 0.9, y, z * Math.cos(tw) + x * Math.sin(tw)]); }
        grid.push(row);
      }
      A.skin(key, ring, rows, (u, v) => grid[Math.round(v * rows)][Math.round(u * ring)]);
    };
    sec(0.55, R * 0.86, 'gearWhite'); sec(R * 0.86, R, 'gearRed');
  });
}

function pole(A, [x, z], dir, seed, stays) {
  const g = A.w.plan.landHeight(x, z), H = 7.4;
  A.at(x, g, z, dir, () => {
    A.rod('logOut', [0, -0.4, 0], [0, H, 0], 0.15, 10, { r2: 0.105 });
    for (const y of [H - 0.35, H - 1.05]) {
      A.box('logOut', [1.9, 0.12, 0.1], [0, y, 0.13], { c: 0.01 });
      for (const s of [-1, 1]) A.bar('steelOut', [s * 0.55, y - 0.05, 0.18], [0, y - 0.55, 0.12], 0.012, 4);
      for (const s of [-0.85, -0.45, 0.45, 0.85]) { A.bar('steelOut', [s, y + 0.05, 0.13], [s, y + 0.17, 0.13], 0.012, 4); A.lathe('insulator', [[0.03, 0], [0.055, 0.02], [0.035, 0.05], [0.055, 0.075], [0.03, 0.11], [0.001, 0.13]], 10, [s, y + 0.14, 0.13], { solid: false }); }
      A.snow(-0.93, 0.93, 0.085, 0.175, y + 0.06, 0.06, { step: 0.2, seed: seed + y });
    }
    for (let y = 2.4; y < H - 1.4; y += 0.42) A.bar('steelOut', [0, y, 0], [(Math.round(y / 0.42) % 2 ? 1 : -1) * 0.3, y, 0], 0.011, 4);
    A.drift(0, 0, 0.12, 1.5, 0.45, seed, 14);
    if (seed % 2) { A.box('ironGrey', [0.45, 0.7, 0.4], [0, H - 2.0, -0.32], { c: 0.03 }); for (const s of [-0.12, 0.12]) A.cyl('insulator', 0.03, 0.045, 0.16, 8, [s, H - 1.57, -0.32], { solid: false }); A.lamp(0, 4.6, 0.55, { s: 1.4, intensity: 9, distance: 14 }); A.tube('steelOut', [[0, 4.6, 0.08], [0, 5.0, 0.3], [0, 4.98, 0.5], [0, 4.8, 0.55]], 0.018, 5, 10); }
    if (stays) for (const s of [-1, 1]) { const px = s * 2.3, pz = -2.0; A.stay('steelOut', [px, A.land(px, pz), pz], [0, H - 0.6, 0], 0.012, 0.1); }
  });
}

export function buildPower(w) {
  const A = new Works(w, 'lanternfall-wind-towers', { cell: 40 });
  WINDMILLS.forEach(([x, z, H], i) => tower(A, x, z, H, i + 2));
  const P = new Works(w, 'lanternfall-pole-line', { cell: 40 });
  for (const run of POLES) {
    const y = p => w.plan.landHeight(p[0], p[1]);
    run.forEach((p, i) => {
      const a = run[Math.max(0, i - 1)], b = run[Math.min(run.length - 1, i + 1)], dir = Math.atan2(b[0] - a[0], b[1] - a[1]);
      pole(P, p, dir, Math.round(p[0] * 3 + p[1]) | 0, i === 0 || i === run.length - 1);
      if (!i) return;
      const q = run[i - 1], z0 = run[Math.max(0, i - 2)], d0 = Math.atan2(p[0] - z0[0], p[1] - z0[1]);
      for (const up of [7.4 - 0.35, 7.4 - 1.05]) for (const s of [-0.85, -0.45, 0.45, 0.85]) {
        const at = (o, d) => [o[0] + Math.cos(d) * s + Math.sin(d) * 0.13, y(o) + up + 0.27, o[1] - Math.sin(d) * s + Math.cos(d) * 0.13];
        P.cable('ironBlack', at(q, d0), at(p, dir), 0.55 + Math.abs(s) * 0.12, 0.011, 12, 3);
      }
    });
  }
  // The rotors: one shape, one draw a material for all five.
  const R = new Works(w, 'lanternfall-rotors', { cell: 1000, sink: false }); rotor(R, 6.8);
  const src = R.mover(), group = new THREE.Group();
  group.name = 'lanternfall-rotors';
  Object.assign(group.userData, { noMerge: true, mover: true, phys: 'ambient', noWeather: true });
  const meshes = src.children.map(m => { const o = new THREE.InstancedMesh(m.geometry, m.material, WINDMILLS.length); o.name = m.name; o.frustumCulled = false; Object.assign(o.userData, { phys: 'ambient', noBake: true, noMerge: true, mover: true, noWeather: true }); group.add(o); return o; });
  const m = new THREE.Matrix4(), s = new THREE.Matrix4(), base = WINDMILLS.map(([x, z, H, len]) => new THREE.Matrix4().makeScale(len / 6.8, len / 6.8, len / 6.8).setPosition(x - 1.35, w.plan.landHeight(x, z) + H + 0.42, z));
  const update = t => {
    WINDMILLS.forEach(([, , , , rate], i) => { m.copy(base[i]).multiply(s.makeRotationX(t * rate + i * 1.3)); for (const o of meshes) o.setMatrixAt(i, m); });
    for (const o of meshes) o.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { groups: [A.done(), P.done(), group], update };
}
