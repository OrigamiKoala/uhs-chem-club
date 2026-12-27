/**
 * verdigris/works/mills.js — The two that turn all day: the noria and its launder, and the smock mill.
 *
 * THE NORIA lifts marsh water in copper buckets round its rim and tips it into a launder: a trough on trestles that crosses over the boardwalk (its
 * floor is seven metres up) and runs the length of the copper yard. THE MILL is an eight-sided timber drainage mill on a brick base, four sails.
 */

import * as THREE from 'three';
import { VdWorks, TAU, WATER, polar, mix } from './kit.js';

const W = { x: -49.2, y: 3.6, z: -9.6, R: 5.9 };          // the wheel's axle and its rim's radius; it turns in the plane x = const
const RUN = { y: 7.6, z: -12.6, x0: -46.4, x1: -3.2 };    // the launder's floor and its line

export function buildNoria(w) {
  const A = new VdWorks(w, 'works-noria'), G = [];
  // Two stone piers carrying the axle, stepped, each with its bronze bearing; a sluice wall between them that the wheel dips behind.
  for (const s of [-1, 1]) {
    const x = W.x + s * 1.75;
    for (const [y0, y1, hx, hz] of [[-2.6, 0.2, 0.75, 2.3], [0.2, 1.7, 0.6, 1.7], [1.7, 3.1, 0.5, 1.05]]) { A.span('stoneG', x - hx, x + hx, y0, y1, W.z - hz, W.z + hz); for (const e of [-1, 1]) A.courseLine([x - hx - 0.03, W.z + e * (hz - 0.2)], [x + hx + 0.03, W.z + e * (hz - 0.2)], y1 - 0.14, 0.2, 0.5, { len: 0.6 }); }
    A.box('gearRust', [0.7, 0.2, 1.0], [x, 3.2, W.z]); A.box('gearIron', [0.5, 0.42, 0.62], [x, 3.5, W.z], { c: 0.05 }); A.cyl('brass', 0.28, 0.28, 0.56, 16, [x, W.y, W.z], { rot: [0, 0, Math.PI / 2], solid: false });
    // Raking timbers from the piers to the staging at the wheel's head.
    for (const e of [-1, 1]) A.beam('timberG', [x + s * 0.2, 0.2, W.z + e * 2.0], [x + s * 0.2, RUN.y - 0.4, W.z + e * 1.2 - 1.6], [0.24, 0.24], { c: 0.02 });
    A.beam('timberG', [x + s * 0.2, RUN.y - 0.35, W.z - 3.2], [x + s * 0.2, RUN.y - 0.35, W.z + 0.2], [0.26, 0.28], { c: 0.02 });
  }
  for (const e of [-1, 1]) for (const s of [-1, 1]) A.span('stoneG', W.x + s * 1.35 - 0.3, W.x + s * 1.35 + 0.3, -2.6, 0.1, W.z + e * 4.4 - 1.6, W.z + e * 4.4 + 1.6);
  // The head trough beside the rim, then the launder on its trestles.
  launder(A);
  G.push(A.done());
  /* ---- the wheel: two rims with a double set of arms, drum boards between, buckets. */
  const B = new VdWorks(w, 'works-noria-wheel', { cell: 1e6 });
  B.within([0, 0, 0], () => {
    B.cyl('pile', 0.3, 0.3, 4.4, 14, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], bevel: 0.03, solid: false });
    for (const z of [-1.95, -0.85, 0.85, 1.95]) B.cyl('gearRust', 0.325, 0.325, 0.12, 16, [0, 0, z], { rot: [Math.PI / 2, 0, 0], solid: false });
    const N = 24, R = W.R;
    for (const z of [-0.72, 0.72]) {
      for (let i = 0; i < N; i++) {       // the rim: fellies in two layers, breaking joint
        const a0 = i / N * TAU, a1 = (i + 1) / N * TAU, p = (a, r) => [Math.cos(a) * r, Math.sin(a) * r, z];
        B.beam('timberDark', p(a0, R), p(a1, R), [0.32, 0.1], { solid: false }); B.beam('timber', p(a0 + 0.13, R - 0.02), p(a1 + 0.13, R - 0.02), [0.24, 0.17], { solid: false });
        B.beam('timberDark', p(a0, R * 0.62), p(a1, R * 0.62), [0.14, 0.1], { solid: false });
      }
      // Eight pairs of clasp arms passing either side of the shaft, and the braces between them.
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = Math.cos(a), s = Math.sin(a), o = 0.3; for (const e of [-1, 1]) B.beam('timber', [-s * o * e, c * o * e, z], [c * R - s * o * e * 0.55, s * R + c * o * e * 0.55, z], [0.15, 0.13], { solid: false }); const b = a + TAU / 16; B.beam('timberDark', [Math.cos(b) * R * 0.62, Math.sin(b) * R * 0.62, z], [Math.cos(b) * R, Math.sin(b) * R, z], [0.13, 0.1], { solid: false }); }
    }
    for (let i = 0; i < N; i++) {
      const a = (i + 0.5) / N * TAU, c = Math.cos(a), s = Math.sin(a);
      B.within(new THREE.Matrix4().makeRotationZ(a), () => {
        // A paddle, its struts, and at the rim's side a copper bucket.
        B.box('timberG', [0.95, 0.05, 1.5], [R - 0.12, 0, 0], { rot: [0, 0, 0.25], solid: false }); B.box('timberDark', [0.1, 0.1, 1.62], [R - 0.5, 0, 0], { solid: false });
        if (i % 2 === 0) { B.box('sheetCopper', [0.5, 0.62, 0.52], [R + 0.08, 0.36, -1.08], { rot: [0, 0, 0.35], c: 0.05, solid: false }); B.box('slit', [0.4, 0.02, 0.42], [R - 0.02, 0.665, -1.08], { rot: [0, 0, 0.35], solid: false }); for (const q of [0.2, 0.52]) B.box('gearRust', [0.54, 0.04, 0.56], [R + 0.13 - q * 0.17, q, -1.08], { rot: [0, 0, 0.35], solid: false }); }
      });
      void c; void s;
    }
  });
  const wheel = B.mover(); wheel.position.set(W.x, W.y, W.z); G.push(wheel);
  wheel.rotation.order = 'YXZ'; wheel.rotation.y = -Math.PI / 2;
  return { groups: G, update: t => { wheel.rotation.z = -t * 0.16; } };
}

function launder(A) {
  const { y, z, x0, x1 } = RUN, w = 0.62, h = 0.6;
  // The catch box under the buckets' tipping side.
  A.box('timberG', [1.9, 0.08, 1.5], [W.x + 1.95, y + 0.02, z + 0.3]); for (const e of [-1, 1]) A.box('timberG', [1.9, 0.8, 0.07], [W.x + 1.95, y + 0.4, z + 0.3 + e * 0.75]);
  const n = Math.round((x1 - x0) / 4.6), s = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * s, b = a + s;
    // One length: two floor boards, sides of two boards, cramps over the top, a leak or two of green down it.
    for (const e of [-1, 1]) { A.box('timberG', [s - 0.02, 0.07, w / 2 - 0.01], [(a + b) / 2, y, z + e * w / 4], { solid: e > 0 }); for (const k of [0, 1]) A.box('timberG', [s - 0.02, h / 2 - 0.01, 0.06], [(a + b) / 2, y + 0.03 + h * (k + 0.5) / 2, z + e * (w / 2 + 0.03)], { solid: k === 0 }); }
    for (const q of [0.02, 0.35, 0.68]) { const x = a + q * s; A.box('timberDark', [0.13, 0.12, w + 0.5], [x, y - 0.09, z], { solid: false }); for (const e of [-1, 1]) A.box('timberDark', [0.11, h + 0.3, 0.09], [x, y + h / 2 - 0.02, z + e * (w / 2 + 0.11)], { solid: false }); A.box('timberDark', [0.1, 0.09, w + 0.42], [x, y + h + 0.1, z], { solid: false }); }
    A.box('patina', [0.1, 0.05, w + 0.2], [a, y + 0.0, z], { solid: false });
    // The water in it.
    A.box('water', [s, 0.02, w - 0.02], [(a + b) / 2, y + 0.3, z], { solid: false });
  }
  for (const e of [-1, 1]) A.beam('timberG', [x0, y - 0.26, z + e * 0.34], [x1, y - 0.26, z + e * 0.34], [0.2, 0.24]);
  // The trestles, clear of the boardwalk at x -39.2 .. -36.
  const legs = [-45.6, -41.4, -34.2, -30.0, -25.4, -20.6, -16.0, -11.4, -6.8, -3.4];
  for (const x of legs) {
    const H = y - 0.36;
    for (const e of [-1, 1]) { A.beam('pileG', [x, -2.6, z + e * 1.55], [x, H, z + e * 0.42], [0.25, 0.25], { c: 0.02 }); }
    A.beam('timberG', [x, H, z - 0.75], [x, H, z + 0.75], [0.26, 0.24], { c: 0.02 });
    for (const [q0, q1] of [[0.32, 0.6], [0.62, 0.9]]) for (const e of [-1, 1]) A.beam('timberG', [x + 0.13 * e, mix(-2.6, H, q0), z + e * mix(1.55, 0.42, q0)], [x + 0.13 * e, mix(-2.6, H, q1), z - e * mix(1.55, 0.42, q1)], [0.12, 0.07], { solid: false });
    for (const q of [0.31, 0.61, 0.9]) A.beam('timberG', [x, mix(-2.6, H, q), z - mix(1.55, 0.42, q) - 0.2], [x, mix(-2.6, H, q), z + mix(1.55, 0.42, q) + 0.2], [0.16, 0.18], { solid: false });
    for (const e of [-1, 1]) A.beam('timberG', [x, y - 1.5, z + e * 0.6], [x + (x > -41 && x < -35 ? 0 : 1.4), y - 0.4, z + e * 0.36], [0.11, 0.11], { solid: false });
  }
  // The bridging length over the walk is trussed with iron.
  for (const e of [-1, 1]) { const zz = z + e * 0.5; A.bar('rusted', [-41.4, y - 0.3, zz], [-39.2, y - 1.0, zz], 0.028, 6); A.bar('rusted', [-39.2, y - 1.0, zz], [-36.4, y - 1.0, zz], 0.028, 6); A.bar('rusted', [-36.4, y - 1.0, zz], [-34.2, y - 0.3, zz], 0.028, 6); for (const x of [-39.2, -36.4]) A.beam('timberG', [x, y - 1.0, zz], [x, y - 0.3, zz], [0.14, 0.14], { solid: false }); }
}

/* ------------------------------------------------------------------ the mill */

const MILL = { x: -51.8, z: -36.0, base: 3.6, cap: 14.2, hub: 14.9, R: 8.6 };
export function buildWindmill(w) {
  const A = new VdWorks(w, 'works-windmill'), G = [], { x, z } = MILL;
  // The brick base out of the water, its stone bands, an arched door, a reefing stage round it on struts.
  A.lathe('drumBrick', [[4.75, -2.6], [4.6, WATER], [4.3, MILL.base]], 8, [x, 0, z]);
  A.lathe('drum', [[4.95, -2.6], [4.85, 0.0], [4.6, 0.12]], 8, [x, 0, z]);
  for (const y of [1.6, 3.3]) A.lathe('drum', [[4.45, y], [4.6, y + 0.06], [4.55, y + 0.26], [4.35, y + 0.3]], 8, [x, 0, z], { solid: false });
  for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * TAU, [px, pz] = polar(x, z, 4.13, a); if (i % 2 === 0) A.lancet(px, 1.2, pz, a, 0.75, 0.95, { drip: false }); }
  const st = MILL.base + 0.35, RO = 6.1;
  for (let i = 0; i < 8; i++) {
    const a0 = i / 8 * TAU, a1 = (i + 1) / 8 * TAU, P = (r, a, y) => { const [px, pz] = polar(x, z, r, a); return [px, y, pz]; };
    A.beam('timberG', P(3.6, a0, st - 0.14), P(RO, a0, st - 0.14), [0.18, 0.2]); A.beam('timberG', P(4.4, a0, 1.6), P(RO - 0.35, a0, st - 0.25), [0.16, 0.16]);
    A.beam('timberG', P(RO, a0, st - 0.12), P(RO, a1, st - 0.12), [0.14, 0.18]);
    for (let k = 0; k < 9; k++) { const r = 4.1 + k * 0.23; A.beam('timberG', P(r, a0, st), P(r, a1, st), [0.21, 0.045], { solid: false }); }
    A.rail('timberG', [P(RO - 0.08, a0, st), P(RO - 0.08, a1, st)], { h: 1.05, step: 1.6, r: 0.04 });
  }
  // The smock: eight battered faces of lapped boards, corner posts, small windows, tarred.
  const n = 26, r0 = 4.05, r1 = 2.35, y0 = st, y1 = MILL.cap - 0.2;
  A.lathe('timberDark', [[r0 - 0.1, y0], [r1 - 0.1, y1]], 8, [x, 0, z]);
  for (let i = 0; i < 8; i++) {
    const a0 = i / 8 * TAU, a1 = (i + 1) / 8 * TAU, P = (r, a, y) => { const [px, pz] = polar(x, z, r, a); return [px, y, pz]; };
    for (let k = 0; k < n; k++) { if ((k * 13 + i * 7) % 61 === 0) continue; const t0 = k / n, t1 = (k + 1.12) / n, ra = mix(r0, r1, t0) + 0.05, rb = mix(r0, r1, Math.min(1, t1)), ya = mix(y0, y1, t0), yb = mix(y0, y1, Math.min(1, t1)), tone = 0.62 + A.rnd() * 0.34, p = [P(ra, a0, ya), P(ra, a1, ya), P(rb, a1, yb), P(rb, a0, yb)]; const g = new THREE.BufferGeometry(); const L = 2 * ra * Math.sin(Math.PI / 8), u = A.rnd() * 5; g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([u, 0, u, L, u + 0.42, L, u + 0.42, 0], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); A.geo('timberG', g, null, { tint: [tone, tone * 0.98, tone * 0.94], solid: false }); A.beam('timberDark', P(ra + 0.012, a0, ya), P(ra + 0.012, a1, ya), [0.035, 0.022], { solid: false }); }
    A.beam('timberDark', P(r0 + 0.09, a0, y0), P(r1 + 0.08, a0, y1), [0.2, 0.2], { solid: false });
    if (i % 2) { const am = (a0 + a1) / 2; for (const t of [0.22, 0.62]) { const rr = mix(r0, r1, t) * Math.cos(Math.PI / 8) + 0.1; A.window(...[polar(x, z, rr, am)].flatMap(([px, pz]) => [px, mix(y0, y1, t), pz]), am, 0.6, 0.8, { frame: 'timberDark', hood: false }); } }
  }
  A.course(x, z, r1 + 0.16, y1 - 0.05, 0.26, 0.4, { key: 'timberG', n: 16, shake: 0.003 });
  // The cap: a copper boat turned over, its gallery and tail pole; it looks south-east, down the ward.
  const face = 0.95;
  A.at(x, MILL.cap, z, face, () => {
    A.box('timberG', [3.4, 0.3, 5.2], [0, 0.16, 0]);
    const cap = (u, v) => { const a = u * Math.PI, t = v * 2 - 1, k = Math.pow(Math.max(0, 1 - Math.abs(t) ** 3.2), 0.5), hw = 1.85 * (0.55 + 0.45 * k), h = 2.0 * (0.62 + 0.38 * k); return [Math.cos(a) * hw * (1 - 0.12 * Math.sin(a)), 0.3 + Math.sin(a) ** 0.85 * h, t * 2.75]; };
    A.skin('roof', 20, 16, cap, { flip: false, solid: true });
    for (let i = 0; i <= 8; i++) A.run('roof', Array.from({ length: 13 }, (_, k) => { const p = cap(k / 12, i / 8); return [p[0] * 1.006, p[1] + 0.012, p[2]]; }), 0.024, 4);
    for (const e of [0, 1]) A.slab('timberG', Array.from({ length: 13 }, (_, k) => cap(k / 12, e).slice(0, 2)), 0.08, [0, 0, e ? 2.72 : -2.72]);
    A.finial(0, 2.25, -2.0, 0.55); A.box('timberDark', [0.5, 0.5, 1.0], [0, 0.72, 2.75], { c: 0.04 });
    // The tail pole and its braces down to the stage, the winch on it.
    for (const s of [-1, 1]) { A.beam('timberG', [s * 1.7, 0.3, -2.0], [0, -9.0, -5.6], [0.16, 0.16]); A.beam('timberG', [s * 1.5, 0.35, 1.0], [s * 0.25, -8.4, -5.3], [0.12, 0.12], { solid: false }); }
    A.beam('timberG', [0, 0.2, -2.6], [0, -9.6, -5.85], [0.24, 0.24]); A.cyl('timberDark', 0.16, 0.16, 1.1, 12, [0, -8.9, -5.75], { rot: [0, 0, Math.PI / 2], solid: false });
  });
  // The scoop wheel's housing and its race at the foot.
  A.at(x, 0, z, face + Math.PI / 2, () => { A.box('brickG', [1.3, 3.0, 3.2], [0, -0.6, 5.1]); A.cyl('timberDark', 1.55, 1.55, 1.0, 20, [0, 0.9, 5.1], { rot: [0, 0, Math.PI / 2] }); A.cyl('gearRust', 1.58, 1.58, 0.12, 20, [0.4, 0.9, 5.1], { rot: [0, 0, Math.PI / 2], open: true, solid: false }); });
  G.push(A.done());
  /* ---- the sails: four common sails, a lattice each, canvas on two of them furled to a rope and on two half spread. */
  const S = new VdWorks(w, 'works-windmill-sails', { cell: 1e6 }), R = MILL.R;
  S.cyl('gearIron', 0.26, 0.32, 1.0, 14, [0, 0, -0.35], { rot: [Math.PI / 2, 0, 0], solid: false }); S.box('gearIron', [0.7, 0.7, 0.5], [0, 0, 0.15], { c: 0.06, solid: false });
  for (let q = 0; q < 4; q++) S.within(new THREE.Matrix4().makeRotationZ(q * Math.PI / 2), () => {
    S.beam('timber', [0, 0, 0.15 + (q % 2) * 0.1], [0, R * 0.62, 0.2], [0.26, 0.22], { c: 0.02, solid: false }); S.beam('timber', [0, R * 0.18, 0.36], [0, R, 0.3], [0.16, 0.15], { c: 0.015, solid: false });
    const twist = t => mix(0.36, 0.08, t), n2 = 20;
    for (let i = 0; i <= n2; i++) { const t = i / n2, y = mix(R * 0.2, R - 0.06, t), k = twist(t); S.beam('timber', [-0.32 * Math.cos(k), y, 0.33 + 0.32 * Math.sin(k)], [1.62 * Math.cos(k), y, 0.33 - 1.62 * Math.sin(k)], [0.05, 0.035], { solid: false }); }
    for (const u of [0.54, 1.08, 1.6]) for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4, P = t => { const k = twist(t); return [u * Math.cos(k), mix(R * 0.2, R - 0.06, t), 0.33 - u * Math.sin(k) + 0.03]; }; S.beam('timber', P(a), P(b), [0.04, 0.035], { solid: false }); }
    const end = [0.97, 0.42, 0.97, 0.6][q];
    S.skin('canvas', 8, 14, (u, v) => { const t = mix(0.02, end, v), k = twist(t), a = mix(0.02, 1.6, u) * (v > 0.9 ? 1 - (v - 0.9) * (end < 0.9 ? 4 : 0.6) * u : 1), belly = Math.sin(u * Math.PI) * 0.11 + Math.sin(v * 21 + u * 4) * 0.012; return [a * Math.cos(k), mix(R * 0.2, R - 0.06, t), 0.40 - a * Math.sin(k) + belly]; });
    if (end < 0.9) S.tube('canvas', Array.from({ length: 7 }, (_, i) => { const t = mix(end, 0.98, i / 6); return [0.14 + Math.sin(i * 2.1) * 0.03, mix(R * 0.2, R - 0.06, t), 0.44]; }), 0.07, 7, 16);
    for (let i = 0; i < 5; i++) S.cable('rope', [1.6 * Math.cos(twist(0.2 * i)), mix(R * 0.2, R, 0.2 * i), 0.36 - 1.6 * Math.sin(twist(0.2 * i))], [0.05, mix(R * 0.2, R, 0.2 * i + 0.14), 0.42], 0.03, 0.01, 4, 3);
  });
  const sails = S.mover({ shadow: true }), hub = polar(x, z, 3.45, face);
  sails.position.set(hub[0], MILL.hub, hub[1]); sails.rotation.order = 'YXZ'; sails.rotation.y = face; sails.rotation.x = -0.1; G.push(sails);
  return { groups: G, update: t => { sails.rotation.z = -t * 0.33 - Math.sin(t * 0.21) * 0.25; } };
}
