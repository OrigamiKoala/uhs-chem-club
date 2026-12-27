/**
 * lanternfall/works/lighthouse.js — the great light of the lake: a keeper's house and an iron tower on a crib of logs and stone, frozen into the
 * ice, with the footbridge that goes out to it from the yard.
 *
 * A crib light, as they were built on the northern lakes: a raft of notched logs, filled with stone until it sat on the bottom, floating ice broken
 * and heaped against it every winter since. On its deck the keeper's house; round and over the house eight iron legs, tied by struts and
 * by rods with strainers, lean in to carry the watch room and the lantern; up the middle a riveted cylinder with the stair in it.
 *
 * THE LENS turns. It is a drum of ring prisms with four bull's eyes, so it throws four beams, and it and they are dark until the
 * keeper's bench (photons) is done: `light(on)`.
 */

import * as THREE from 'three';
import { Works, polygon, TAU, mix, mix3, rng, fbm2 } from './kit.js';

export const LIGHT = { x: -3, z: 3, deck: 3.4, gallery: 19.4, lens: 23.4 };
const N8 = 8;

/**
 * A Fresnel lens about its own axis, its middle at y 0: `R` across the drum, `H` high in all. Ring prisms, each a wedge of glass standing clear of
 * the next: the middle belt bends the light level, the tiers above and below turn it by reflection inside each prism, and a bull's eye gathers
 * it into a beam on each of `eyes` sides. `A` is any assembly that has the materials `glass` and `metal`.
 */
export function fresnelLens(A, { R = 0.9, H = 2.5, eyes = 4, glass = 'lensGlass', metal = 'brass', seg = 48, core = 'beacon' } = {}) {
  const belt = H * 0.2, n = 9;
  // The belt: wedges that lean back further the farther they are from the middle.
  for (let i = -n; i <= n; i++) {
    const y = i / n * belt, h = belt / n * 0.94, t = R * (0.05 + 0.11 * Math.abs(i / n)), out = R * 0.965;
    const s = Math.sign(i) || 1;
    A.lathe(glass, [[out - t * 0.4, y - h / 2], [out + (s > 0 ? t * 0.6 : 0), y - h / 2], [out + (s > 0 ? 0 : t * 0.6), y + h / 2], [out - t * 0.4, y + h / 2], [out - t * 0.4, y - h / 2]], seg, [0, 0, 0], { solid: false });
  }
  // The tiers over and under it, closing in.
  for (const s of [-1, 1]) {
    const m = s > 0 ? 8 : 5, top = s > 0 ? H * 0.5 : H * 0.4;
    for (let i = 0; i < m; i++) {
      const t = (i + 0.7) / m, y = s * mix(belt * 1.12, top, t), r = R * (1 - 0.62 * t * t), w = R * 0.115, h = (top - belt) / m * 0.42;
      A.lathe(glass, [[r - w * 0.5, y - h], [r + w * 0.55, y - h * 0.1 * s], [r - w * 0.5, y + h], [r - w * 0.5, y - h]], seg, [0, 0, 0], { solid: false });
    }
  }
  // The brass that holds them: ribs up the drum and in over the tiers, hoops at the belt's edges, a crown.
  const ribs = eyes * 2;
  for (let i = 0; i < ribs; i++) {
    const a = (i + 0.5) / ribs * TAU, c = Math.cos(a), d = Math.sin(a), pts = [];
    for (let k = -8; k <= 10; k++) {
      const s = Math.sign(k) || 1, u = Math.abs(k) / (s > 0 ? 10 : 8), y = s * u * (s > 0 ? H * 0.52 : H * 0.42), t = Math.max(0, (Math.abs(y) - belt) / ((s > 0 ? H * 0.5 : H * 0.4) - belt));
      const r = (R * (1 - 0.62 * t * t)) + R * 0.075; pts.push([c * r, y, d * r]);
    }
    A.run(metal, pts, R * 0.018, 6);
  }
  for (const y of [-belt * 1.03, belt * 1.03]) A.ring(metal, 0, y, 0, R * 1.05, R * 0.022, { n: seg });
  A.ring(metal, 0, H * 0.5, 0, R * 0.42, R * 0.03, { n: 24 }); A.ring(metal, 0, -H * 0.405, 0, R * 0.44, R * 0.03, { n: 24 });
  A.cyl(metal, R * 0.1, R * 0.42, H * 0.05, 20, [0, H * 0.53, 0], { solid: false });
  // Bull's eyes: a dome of glass and its rings, in a brass rim.
  for (let i = 0; i < eyes; i++) {
    const a = i / eyes * TAU, er = Math.min(R * 0.42, belt * 0.98);
    A.within(new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).setPosition(Math.sin(a) * R * 1.0, 0, Math.cos(a) * R * 1.0), () => {
      A.lathe(glass, [[0.001, R * 0.15], [er * 0.16, R * 0.135], [er * 0.27, R * 0.08], [er * 0.28, 0]], 24, [0, 0, 0], { solid: false });
      for (let k = 0; k < 6; k++) { const r0 = er * (0.31 + k * 0.112), r1 = r0 + er * 0.1; A.lathe(glass, [[r0, 0], [r0 + er * 0.012, R * 0.115], [r1, R * 0.035], [r1, 0]], 32, [0, 0, 0], { solid: false }); }
      A.ring(metal, 0, R * 0.05, 0, er * 1.02, R * 0.03, { n: 32, seg: 6 });
    });
  }
  // The burner inside it.
  A.cyl(core, R * 0.09, R * 0.12, H * 0.13, 12, [0, 0, 0], { solid: false });
  A.cyl(metal, R * 0.16, R * 0.2, H * 0.05, 14, [0, -H * 0.1, 0], { solid: false });
  A.cyl(metal, R * 0.06, R * 0.06, H * 0.3, 10, [0, -H * 0.27, 0], { solid: false });
  return A;
}

/** Four beams of light going out from the lens, brightest along their middle, fading as they go. Drawn only by what they add. */
function buildBeams(w) {
  const g = new THREE.Group(), L = 210, col = new THREE.Color(1.0, 0.80, 0.50);
  g.name = 'lanternfall-beam-glow';
  const mat = w.own(new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
  mat.name = 'lanternfall-beam-glow';
  const pos = [], c = [], idx = [], seg = 18, rows = 14;
  for (let e = 0; e < 4; e++) for (const [k, amp] of [[0.2, 1], [0.34, 0.9], [0.48, 0.75], [0.62, 0.55], [0.76, 0.38], [0.88, 0.24], [1, 0.12]]) {
    const b = pos.length / 3, a = e / 4 * TAU, sn = Math.sin(a), cs = Math.cos(a);
    for (let j = 0; j <= rows; j++) {
      const t = (j / rows) ** 1.6, d = 1.5 + L * t, r = (0.36 + d * 0.028) * k, f = 0.0105 * amp * Math.exp(-2.6 * t) * (1 - t);
      for (let i = 0; i <= seg; i++) { const q = i / seg * TAU, x = Math.cos(q) * r, y = Math.sin(q) * r; pos.push(sn * d + cs * x, y, cs * d - sn * x); c.push(col.r * f, col.g * f, col.b * f); }
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) { const p = b + j * (seg + 1) + i; idx.push(p, p + 1, p + seg + 1, p + 1, p + seg + 2, p + seg + 1); }
  }
  const geo = w.own(new THREE.BufferGeometry());
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  geo.setIndex(idx);
  const m = new THREE.Mesh(geo, mat);
  m.name = 'lanternfall-beam-glow';
  Object.assign(m.userData, { phys: 'ambient', noBake: true, noMerge: true, noWeather: true, mover: true });
  Object.assign(g.userData, { phys: 'ambient', noMerge: true, mover: true });
  g.add(m);
  return g;
}

/** The crib: courses of notched logs, stone inside them, straps down the corners, the lake's ice shoved up all round. */
function buildCrib(A) {
  const r = rng(301), ap = 5.35, side = 2 * ap * Math.tan(Math.PI / N8), D = 0.4;
  A.cyl('stackOut', ap - 0.25, ap - 0.1, 3.0, 8, [0, 1.5, 0], { rot: [0, Math.PI / 8, 0] });
  for (let i = 0; i < 70; i++) {
    const a = r() * TAU, y = 0.3 + r() * 2.5, s = 0.35 + r() * 0.5;
    A.chunk('boulder', [s, s * 0.8, s], [Math.sin(a) * (ap - 0.1), y, Math.cos(a) * (ap - 0.1)], { seed: 40 + i, rot: [r() * 3, r() * 3, 0], wear: 0.08, round: 0.7, cell: 0.3 });
  }
  for (let c = 0; c < 8; c++) for (let i = 0; i < N8; i++) {
    const y = 0.12 + c * D + (i % 2) * D * 0.5, a = i / N8 * TAU, L = side + 0.75 + r() * 0.5, d = D * (0.92 + r() * 0.12);
    A.at(Math.sin(a) * ap, y, Math.cos(a) * ap, a + (r() - 0.5) * 0.02, () => {
      A.cyl('logOut', d / 2, d / 2 * (0.94 + r() * 0.08), L, 10, [(r() - 0.5) * 0.15, 0, 0], { rot: [0, 0, Math.PI / 2] });
    });
  }
  for (const [px, pz] of polygon(8, ap + 0.24)) {
    A.box('rustOut', [0.16, 3.2, 0.05], [px, 1.65, pz], { rot: [0, Math.atan2(px, pz), 0], solid: false });
    for (let y = 0.4; y < 3.2; y += 0.42) A.cyl('rustOut', 0.035, 0.035, 0.05, 6, [px * 1.006, y, pz * 1.006], { rot: [Math.PI / 2, 0, -Math.atan2(px, pz)], solid: false });
  }
  // Rubbing piles where the ice comes from.
  for (let i = -3; i <= 3; i++) { const a = Math.PI + i * 0.27, R = ap + 0.62; A.rod('logOut', [Math.sin(a) * (R + 0.4), -0.2, Math.cos(a) * (R + 0.4)], [Math.sin(a) * R, 3.9 + (i % 2) * 0.3, Math.cos(a) * R], 0.19, 9, { r2: 0.15 }); }
  // Shoved ice, plate on plate, leaning in.
  for (let i = 0; i < 95; i++) {
    const a = r() * TAU, south = Math.cos(a) > 0.86;
    if (south) continue;
    const q = Math.pow(r(), 1.4), R = ap + 0.7 + q * 3.6, s = mix(2.0, 0.7, q) * (0.6 + r() * 0.7), lean = mix(1.05, 0.12, q) * (0.6 + r() * 0.6);
    const m = new THREE.Matrix4().makeRotationY(a + (r() - 0.5) * 0.7).multiply(new THREE.Matrix4().makeRotationX(-lean)).setPosition(Math.sin(a) * R, Math.sin(lean) * s * 0.36 + 0.02, Math.cos(a) * R);
    A.within(m, () => A.floe([s * 1.25, 0.16 + r() * 0.2, s], [0, 0, 0], [0, r() * 6, 0], 900 + i));
  }
  A.drift(0, 0, ap - 0.2, ap + 4.4, 0.9, 4, 34);
  A.icicles([-ap, 3.12, ap * 0.4], [-ap, 3.12, -ap * 0.4], { len: 1.1, seed: 5 });
}

/** The deck, the keeper's house on it, and what a keeper leaves outside. */
function buildHouse(A) {
  const D = LIGHT.deck, ap = 5.6, r = rng(77);
  // Boards laid across, cut to the eight sides, on joists.
  const half = x => (Math.abs(x) > ap ? -1 : Math.min(ap, ap * Math.SQRT2 - Math.abs(x)));
  for (let x = -ap + 0.12; x < ap; x += 0.235) { const h = half(x) - 0.02; if (h > 0.2) A.box('logOut', [0.215, 0.06, h * 2], [x, D - 0.03 + (r() - 0.5) * 0.008, 0], { solid: false }); }
  A.plate('logOut', polygon(8, ap - 0.1), D - 0.065, 0.2);
  // House: board walls on eight sides, a hipped roof run in round the tower's cylinder.
  const w = 3.35, W = 2 * w * Math.tan(Math.PI / 8), y0 = D, H = 3.7;
  A.cyl('logOut', (w + 0.04) / Math.cos(Math.PI / 8), (w + 0.05) / Math.cos(Math.PI / 8), 0.24, 8, [0, y0 + 0.12, 0], { rot: [0, Math.PI / 8, 0], solid: false });
  A.cyl('boardWhite', w / Math.cos(Math.PI / 8), w / Math.cos(Math.PI / 8), H, 8, [0, y0 + H / 2, 0], { rot: [0, Math.PI / 8, 0] });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU;
    A.at(0, y0, 0, a, () => {
      // Lapped boards, corner boards, a frieze.
      for (let y = 0.24; y < H - 0.25; y += 0.2) A.box('boardWhite', [W - 0.1, 0.205, 0.028], [0, y + 0.1, w + 0.006], { rot: [-0.06, 0, 0], solid: false });
      for (const s of [-1, 1]) A.box('trimWhite', [0.13, H, 0.07], [s * (W / 2 - 0.05), H / 2, w + 0.02], { c: 0.01, solid: false });
      A.box('trimWhite', [W, 0.24, 0.08], [0, H - 0.13, w + 0.03], { c: 0.01, solid: false });
      if (i === 1) A.door(0, 0.02, w + 0.03, 0, 0.95, 2.05);
      else if (i !== 5) A.window(0, 1.85, w + 0.045, 0, 0.82, 1.25, { ny: 4, shutters: i % 2 ? 'paintRedOut' : null });
      if (i === 1) { A.box('logOut', [1.5, 0.09, 1.0], [0, 2.75, w + 0.5], { rot: [0.22, 0, 0], solid: false }); A.snow(-0.72, 0.72, w + 0.08, w + 0.95, 2.74, 0.16, { step: 0.25 }); for (const s of [-1, 1]) A.beam('logOut', [s * 0.66, 1.95, w + 0.05], [s * 0.66, 2.62, w + 0.85], 0.07, { solid: false }); A.lamp(0.8, 2.2, w + 0.2, { intensity: 10, distance: 13, s: 1.3 }); }
    });
  }
  // The roof: standing seams on eight slopes, its eaves over the wall, snow on it, a dormer on every other side.
  const e = w + 0.42, ye = y0 + H - 0.12, yt = y0 + H + 1.75, rt = 1.12;
  A.lathe('verdigris', [[e / Math.cos(Math.PI / 8), ye], [rt / Math.cos(Math.PI / 8), yt]], 8, [0, 0, 0], { solid: true });
  A.cyl('trimWhite', e / Math.cos(Math.PI / 8) - 0.02, (w + 0.05) / Math.cos(Math.PI / 8), 0.12, 8, [0, ye - 0.05, 0], { rot: [0, Math.PI / 8, 0], solid: false });
  for (let i = 0; i < 8; i++) A.at(0, 0, 0, i / 8 * TAU + Math.PI / 8, () => {
    const We = 2 * e * Math.tan(Math.PI / 8), Wt = 2 * rt * Math.tan(Math.PI / 8);
    for (let k = -4; k <= 4; k++) { const f = k / 8.4; A.beam('verdigris', [We * f, ye + 0.03, e], [Wt * f, yt + 0.03, rt], [0.025, 0.05], { solid: false }); }
    // Snow, slid a little, thickest over the eave.
    A.skin('snow', 10, 9, (u, v) => {
      const sag = 0.06 + 0.1 * fbm2(u * 3 + i * 5, 1, 9, 2), t = v * (0.82 - sag), edge = Math.min(1, 6 * Math.min(u, 1 - u), 5 * v + 0.0, 4 * (1 - v)), lift = v === 0 || v === 1 || u === 0 || u === 1 ? -0.02 : 0.2 * (0.5 + fbm2(u * 4 + i * 7, v * 3, 5, 3)) * Math.sqrt(Math.max(0.1, edge));
      const rr = mix(e, rt, t), W2 = mix(We, Wt, t) * 0.98, y = mix(ye, yt, t);
      return [W2 * (0.5 - u), y + lift + (v < 0.12 ? -0.08 : 0), rr + (v < 0.12 ? 0.1 : 0)];
    });
    A.icicles([-We / 2, ye - 0.03, e], [We / 2, ye - 0.03, e], { len: 0.62, per: 6, seed: 60 + i });
  });
  // A stovepipe, its cowl and its stays.
  A.cyl('steelOut', 0.11, 0.11, 2.5, 12, [1.9, yt + 0.15, -1.6]); A.cyl('steelOut', 0.02, 0.2, 0.16, 12, [1.9, yt + 1.55, -1.6]); A.cyl('steelOut', 0.15, 0.15, 0.08, 12, [1.9, yt + 0.9, -1.6]);
  // The rail round the deck, and what stands on it.
  const P = polygon(8, ap - 0.12), gate = 0;
  for (let i = 0; i < 8; i++) { const a = [P[(i + 7) % 8][0], D, P[(i + 7) % 8][1]], b = [P[i][0], D, P[i][1]]; if (i === gate) { const m = 1.25 / 2.35; A.rail('steelOut', [a, mix3(a, b, 0.5 - m / 2)], { toe: 'logOut' }); A.rail('steelOut', [mix3(a, b, 0.5 + m / 2), b], { toe: 'logOut' }); } else A.rail('steelOut', [a, b], { toe: 'logOut', step: 1.1 }); }
  A.piece('drum', [-4.3, D, 1.3], 0.4); A.piece('drumb', [-4.45, D, 0.55], 1.4); A.piece('drum', [-4.35, D, -0.3], 2.4);
  A.piece('crate', [4.35, D, -0.9], 0.2); A.piece('box', [4.3, D, 0.3], 1.7); A.piece('gas', [4.5, D, 1.2], 0.6); A.piece('gas', [4.3, D, 1.55], 2.6);
  A.snow(-5.0, 5.0, -5.1, -3.55, D, 0.3, { seed: 3 });
  A.snow(3.75, 5.2, -2.2, 2.2, D, 0.12, { seed: 6 });
  // The dory in its davits on the west side, under a cover of snow.
  A.at(-6.35, D + 0.55, -0.4, 0, () => {
    A.skin('boardWhite', 14, 9, (u, v) => { const t = u * 2 - 1, b = 0.68 * (1 - Math.abs(t) ** 2.4), q = v * Math.PI, sheer = 0.16 * t * t; return [Math.cos(q) * b * (1 - 0.22 * Math.sin(q)), 0.62 + sheer - Math.sin(q) ** 0.75 * (0.62 + sheer * 0.4), t * 2.0]; });
    for (const s of [-1, 1]) A.tube('paintRedOut', Array.from({ length: 9 }, (_, i) => { const t = i / 4 - 1; return [s * 0.68 * (1 - Math.abs(t) ** 2.4), 0.62 + 0.16 * t * t, t * 2.0]; }), 0.035, 5, 24);
    for (const z of [-0.9, 0, 0.9]) A.box('logOut', [1.1 - Math.abs(z) * 0.18, 0.04, 0.22], [0, 0.45, z], { solid: false });
    A.skin('snow', 8, 14, (u, v) => { const t = v * 2 - 1, b = 0.6 * (1 - Math.abs(t) ** 2.4), x = (u * 2 - 1) * b; return [x, 0.55 + 0.16 * t * t + 0.12 * (1 - (u * 2 - 1) ** 2) * (1 - t ** 4), t * 1.9]; }, { flip: true });
    for (const z of [-1.35, 1.35]) { A.tube('steelOut', [[0.95, -0.6, z], [0.95, 1.1, z], [0.6, 1.75, z], [0.05, 1.8, z]], 0.05, 7, 18, { solid: true }); A.bar('rope', [0.05, 1.78, z], [0.05, 0.7, z], 0.014, 4); A.box('logOut', [0.1, 0.2, 0.08], [0.05, 1.5, z], { c: 0.015, solid: false }); }
  });
}

/** The iron: eight legs, their struts and tie rods, the stair's cylinder, the two galleries and the lantern. */
function buildTower(A, M) {
  const D = LIGHT.deck, G = LIGHT.gallery, r0 = 4.95, r1 = 1.95, legs = polygon(8, 1).map(p => { const l = Math.hypot(...p); return [p[0] / l, p[1] / l]; });
  const rad = y => mix(r0, r1, (y - D) / (G - D)), at = (i, y) => { const q = legs[((i % 8) + 8) % 8], R = rad(y); return [q[0] * R, y, q[1] * R]; };
  const lv = [D, 8.6, 12.7, 16.3, G];
  for (let i = 0; i < 8; i++) {
    A.rod('ironRed', at(i, D), at(i, G), 0.115, 10, { r2: 0.085 });
    const f = at(i, D); A.box('steelOut', [0.5, 0.07, 0.5], [f[0], D + 0.035, f[2]], { rot: [0, Math.atan2(f[0], f[2]), 0], solid: false }); A.cyl('steelOut', 0.16, 0.2, 0.3, 10, [f[0], D + 0.2, f[2]], { solid: false });
    for (let k = 1; k < lv.length; k++) {
      const a = at(i, lv[k]), b = at(i + 1, lv[k]);
      A.beam('ironRed', a, b, [0.1, 0.13], { solid: true });
      A.cyl('ironRed', 0.17, 0.17, 0.26, 10, a, { bevel: 0.03, solid: false });
      A.bar('ironRed', a, [0, lv[k], 0], 0.045, 6);
      // Tie rods, both ways across each panel, each with its strainer, a ring where they cross.
      A.stay('steelOut', at(i, lv[k - 1] + 0.25), at(i + 1, lv[k] - 0.15), 0.022, 0.2); A.stay('steelOut', at(i + 1, lv[k - 1] + 0.25), at(i, lv[k] - 0.15), 0.022, 0.2);
      const p = at(i, (lv[k - 1] + lv[k]) / 2), q = at(i + 1, (lv[k - 1] + lv[k]) / 2), m = mix3(p, q, 0.5);
      A.within(new THREE.Matrix4().makeRotationY(Math.atan2(m[0], m[2])).setPosition(...m), () => A.within(new THREE.Matrix4().makeRotationX(Math.PI / 2), () => A.ring('steelOut', 0, 0, 0, 0.13, 0.018, { n: 14 })));
    }
  }
  // The stair cylinder: courses of plate, lapped and riveted, with round lights in it.
  const c0 = 8.6, R = 1.02;
  for (let k = 0; k < 8; k++) {
    const y = c0 + k * 1.36, rr = R + (k % 2) * 0.018;
    A.cyl('ironWhite', rr, rr, 1.4, 28, [0, y + 0.68, 0], { open: true, solid: k === 0 });
    for (let i = 0; i < 28; i++) { const a = (i + 0.5) / 28 * TAU; A.cyl('ironWhite', 0.018, 0.026, 0.02, 5, [Math.sin(a) * (R + 0.03), y + 0.05, Math.cos(a) * (R + 0.03)], { rot: [Math.PI / 2, 0, -a], solid: false }); }
    A.box('ironWhite', [0.16, 1.36, 0.02], [Math.sin(k * 2.1) * (R + 0.02), y + 0.68, Math.cos(k * 2.1) * (R + 0.02)], { rot: [0, k * 2.1, 0], solid: false });
  }
  for (const [a, y] of [[0.3, 10.6], [2.4, 12.2], [4.3, 13.9], [0.9, 15.6], [3.2, 17.3], [5.3, 11.4], [5.6, 16.5]]) A.within(new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).setPosition(Math.sin(a) * (R + 0.03), y, Math.cos(a) * (R + 0.03)), () => {
    A.cyl('glassDark', 0.2, 0.2, 0.05, 16, [0, 0, 0], { solid: false }); A.ring('brassOut', 0, 0.03, 0, 0.22, 0.035, { n: 20 });
    for (let i = 0; i < 6; i++) A.cyl('brassOut', 0.018, 0.018, 0.03, 6, [Math.cos(i) * 0.22, 0.06, Math.sin(i) * 0.22], { solid: false });
  });
  // The main gallery on its brackets.
  const g1 = 3.15, G2 = 22.0, g2 = 2.35;
  const deckOf = (y, ap, inner) => A.plate('ironBlack', polygon(16, ap), y, 0.09, { holes: [polygon(16, inner)] });
  deckOf(G + 0.1, g1, 0.9); A.ring('ironBlack', 0, G + 0.02, 0, g1 * 1.01, 0.07, { n: 32, seg: 6 });
  for (let i = 0; i < 16; i++) A.at(0, G, 0, (i + 0.5) / 16 * TAU, () => {
    A.beam('ironBlack', [0, -0.05, 1.0], [0, -0.05, g1 - 0.05], [0.06, 0.14], { solid: false });
    A.tube('ironBlack', [[0, -1.15, 1.85], [0, -0.95, 2.05], [0, -0.45, 2.45], [0, -0.12, 3.0]], 0.035, 6, 12);
  });
  const circle = (ap, y, n = 16) => polygon(n, ap).map(p => [p[0], y, p[1]]);
  A.rail('ironBlack', circle(g1 - 0.08, G + 0.1), { close: true, pickets: 0.16, step: 2, r: 0.026 });
  for (let i = 0; i < 16; i++) { const p = circle(g1, G)[i], q = circle(g1, G)[(i + 1) % 16]; A.icicles(p, q, { len: 0.75, per: 7, seed: 300 + i }); }
  // The watch room.
  A.cyl('ironWhite', 1.95, 1.95, G2 - G, 32, [0, (G + G2) / 2 + 0.05, 0]);
  for (const y of [G + 0.18, G2 - 0.12]) A.ring('ironBlack', 0, y, 0, 1.97, 0.05, { n: 32 });
  for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * TAU; A.box('ironWhite', [0.07, G2 - G - 0.3, 0.04], [Math.sin(a) * 1.96, (G + G2) / 2, Math.cos(a) * 1.96], { rot: [0, a, 0], solid: false }); }
  for (let i = 0; i < 4; i++) A.at(0, 0, 0, i / 4 * TAU, () => (i === 1 ? A.door(0, G + 0.12, 1.95, 0, 0.72, 1.85, { key: 'ironRed', frame: 'ironBlack' }) : A.window(0, G + 1.45, 1.96, 0, 0.6, 0.9, { frame: 'ironBlack', ny: 2 })));
  // The upper gallery and the lantern.
  deckOf(G2 + 0.1, g2, 0.5); A.rail('ironBlack', circle(g2 - 0.06, G2 + 0.1), { close: true, h: 0.85, step: 2, r: 0.02, pickets: 0.2 });
  for (let i = 0; i < 16; i++) A.at(0, G2, 0, i / 16 * TAU, () => A.beam('ironBlack', [0, -0.42, 1.95], [0, 0.0, g2 - 0.1], [0.04, 0.07], { solid: false }));
  const L0 = G2 + 0.1, Rl = 1.62, h0 = 0.55, h1 = 3.0;
  A.cyl('ironRed', Rl, Rl, h0, 16, [0, L0 + h0 / 2, 0]);
  A.ring('ironBlack', 0, L0 + h0, 0, Rl, 0.05, { n: 16 }); A.ring('ironBlack', 0, L0 + h1, 0, Rl, 0.06, { n: 16 });
  // Glazing bars wound both ways, as a storm wants them; panes between.
  for (let i = 0; i < 16; i++) for (const s of [-1, 1]) { const pts = []; for (let k = 0; k <= 6; k++) { const a = (i + s * k / 6 * 2) / 16 * TAU; pts.push([Math.sin(a) * Rl, L0 + mix(h0, h1, k / 6), Math.cos(a) * Rl]); } A.run('ironBlack', pts, 0.02, 5); }
  A.cyl('paneOut', Rl - 0.01, Rl - 0.01, h1 - h0, 32, [0, L0 + (h0 + h1) / 2, 0], { open: true, solid: false });
  // The roof: a copper bell with ribs, a ball for the smoke, a rod for the lightning.
  const yr = L0 + h1, bell = [[Rl + 0.28, 0], [Rl + 0.24, 0.1], [Rl - 0.05, 0.42], [1.1, 0.82], [0.62, 1.12], [0.3, 1.34], [0.22, 1.5], [0.2, 1.62]];
  A.lathe('verdigris', bell, 32, [0, yr, 0], { solid: true });
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; A.run('verdigris', bell.map(([r, y]) => [Math.sin(a) * (r + 0.012), yr + y + 0.01, Math.cos(a) * (r + 0.012)]), 0.025, 5); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, b = (i + 1) / 16 * TAU, q = Rl + 0.27; A.icicles([Math.sin(a) * q, yr, Math.cos(a) * q], [Math.sin(b) * q, yr, Math.cos(b) * q], { len: 0.4, per: 6, seed: 400 + i }); }
  A.lathe('verdigris', [[0.2, 0], [0.34, 0.12], [0.4, 0.32], [0.34, 0.52], [0.16, 0.66], [0.05, 0.72]], 20, [0, yr + 1.62, 0], { solid: false });
  A.bar('steelOut', [0, yr + 2.3, 0], [0, yr + 4.1, 0], 0.022, 6, { r2: 0.008, solid: true });
  // A vane under the rod's point.
  A.bar('ironBlack', [-0.5, yr + 3.1, 0], [0.55, yr + 3.1, 0], 0.015, 5); A.slab('ironBlack', [[-0.75, -0.16], [-0.4, 0], [-0.75, 0.2]], 0.012, [0, yr + 3.1, 0]); A.slab('ironBlack', [[0.5, -0.07], [0.72, 0], [0.5, 0.07]], 0.012, [0, yr + 3.1, 0]);
  // What the lens stands on: a table with its clockwork.
  A.cyl('ironBlack', 0.5, 0.62, 0.22, 20, [0, L0 + 0.1, 0], { solid: false }); A.cyl('brassOut', 0.42, 0.42, 0.1, 24, [0, L0 + 0.26, 0], { solid: false });
}

/** The footbridge from the yard's edge to the crib: lattice sides on bents of piles driven through the ice. */
function buildBridge(A) {
  const x = LIGHT.x, z0 = LIGHT.z + 5.55, z1 = 29.35, yAt = z => mix(LIGHT.deck, 2.42, (z - z0) / (z1 - z0)), hw = 1.15, r = rng(91);
  const P = (s, y, z) => [x + s * hw, yAt(z) + y, z], n = 14, dz = (z1 - z0) / n, H = 1.45;
  for (const s of [-1, 1]) {
    A.beam('ironRed', P(s, -0.12, z0), P(s, -0.12, z1), [0.09, 0.16]); A.beam('ironRed', P(s, H, z0 + dz * 0.6), P(s, H, z1 - dz * 0.6), [0.12, 0.1]);
    A.beam('ironRed', P(s, -0.1, z0 + 0.05), P(s, H, z0 + dz * 0.6), [0.09, 0.09], { solid: false }); A.beam('ironRed', P(s, -0.1, z1 - 0.05), P(s, H, z1 - dz * 0.6), [0.09, 0.09], { solid: false });
    for (let i = 0; i <= n; i++) {
      const z = z0 + dz * i;
      if (i && i < n) { A.beam('ironRed', P(s, -0.1, z), P(s, H, z), [0.05, 0.07], { solid: false }); A.box('ironRed', [0.025, 0.26, 0.3], P(s * 1.05, H - 0.05, z), { solid: false }); A.box('ironRed', [0.025, 0.24, 0.3], P(s * 1.05, -0.05, z), { solid: false }); }
      if (i > 0 && i < n - 1) { A.bar('ironRed', P(s, -0.05, z), P(s, H - 0.03, z + dz), 0.022, 5); A.bar('ironRed', P(s, H - 0.03, z), P(s, -0.05, z + dz), 0.022, 5); }
      A.joist('ironRed', P(-1.12, -0.16, z), P(1.12, -0.16, z), 0.14, 0.09, 0.014, { solid: false });
    }
    A.bar('steelOut', P(s * 0.96, 1.02, z0), P(s * 0.96, 1.02, z1), 0.026, 6); A.bar('steelOut', P(s * 0.96, 0.55, z0), P(s * 0.96, 0.55, z1), 0.018, 5);
    A.icicles(P(s, -0.2, z0 + 0.4), P(s, -0.2, z1 - 1.2), { len: 0.55, per: 3.5, seed: 20 + s });
  }
  for (let z = z0 + 0.1; z < z1; z += 0.2) if (r() > 0.03) A.box('logOut', [hw * 1.86, 0.05, 0.18], [x + (r() - 0.5) * 0.04, yAt(z) + 0.0 + (r() - 0.5) * 0.01, z], { rot: [0.045, (r() - 0.5) * 0.02, 0], solid: false });
  A.within(new THREE.Matrix4().makeRotationX(Math.atan2(LIGHT.deck - 2.42, z1 - z0)).setPosition(x, (LIGHT.deck + 2.42) / 2 + 0.03, (z0 + z1) / 2), () => { A.snow(-1.0, -0.35, -(z1 - z0) / 2 + 0.5, (z1 - z0) / 2 - 0.4, 0, 0.16, { seed: 8 }); A.snow(0.4, 1.0, -(z1 - z0) / 2 + 0.5, (z1 - z0) / 2 - 0.4, 0, 0.12, { seed: 9 }); });
  // Bents.
  for (const z of [z0 + 4.4, z0 + 8.9, z0 + 13.4, z0 + 17.4]) {
    const y = yAt(z) - 0.26;
    for (const s of [-1, 1]) {
      A.rod('logOut', [x + s * 1.75, -0.3, z], [x + s * 1.05, y, z], 0.17, 9, { r2: 0.14 });
      A.rod('logOut', [x + s * 0.32, -0.3, z], [x + s * 0.3, y, z], 0.16, 9, { r2: 0.14 });
      for (const q of [0.45, 0.62]) A.ring('rustOut', x + s * mix(1.75, 1.05, q), mix(-0.3, y, q), z, 0.17, 0.02, { n: 10 });
      A.beam('logOut', [x + s * 1.6, 0.35, z + 0.18], [x - s * 1.0, y - 0.25, z + 0.18 * s], [0.07, 0.18], { solid: false });
      // Each pile has a collar of ice, where the lake has risen and frozen.
      for (let k = 0; k < 5; k++) { const a = r() * TAU, q = s * 1.7; A.floe([0.6 + r() * 0.4, 0.14, 0.5 + r() * 0.3], [x + q + Math.cos(a) * 0.42, 0.1, z + Math.sin(a) * 0.42], [-Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5], 1500 + k + Math.round(z * 7) + s); }
    }
    A.beam('logOut', [x - 1.5, y + 0.12, z], [x + 1.5, y + 0.12, z], [0.26, 0.26], { c: 0.015 });
  }
  // The gate at the yard's end, shut, with its chain; a lamp on each post and one half way.
  for (const s of [-1, 1]) { A.box('ironRed', [0.16, 2.5, 0.16], [x + s * 1.24, 2.42 + 1.1, z1 - 0.05], { c: 0.02 }); A.cyl('steelOut', 0.02, 0.13, 0.12, 4, [x + s * 1.24, 2.42 + 2.41, z1 - 0.05], { rot: [0, Math.PI / 4, 0], solid: false }); }
  for (let i = 0; i <= 9; i++) A.bar('ironBlack', [x - 1.08 + i * 0.24, 2.6, z1 - 0.05], [x - 1.08 + i * 0.24, 3.95 + (i % 2) * 0.08, z1 - 0.05], 0.014, 5);
  for (const y of [2.68, 3.2, 3.82]) A.beam('ironBlack', [x - 1.14, y, z1 - 0.05], [x + 1.14, y, z1 - 0.05], [0.03, 0.05], { solid: false });
  A.bar('ironBlack', [x - 1.08, 2.7, z1 - 0.05], [x + 1.08, 3.8, z1 - 0.05], 0.014, 5);
  A.lamp(x - 1.24, 5.1, z1 - 0.05, { s: 1.5, intensity: 11 });
  A.tube('steelOut', [[x + 1.2, 3.8 + yAt(19) - 2.4, 19], [x + 1.2, 5.4, 19], [x + 0.95, 5.85, 19], [x + 0.6, 5.75, 19]], 0.03, 6, 14); A.bar('steelOut', [x + 1.2, yAt(19), 19], [x + 1.2, 3.9 + yAt(19) - 2.4, 19], 0.035, 6, { solid: true }); A.lamp(x + 0.6, 5.55, 19, { s: 1.4, intensity: 10 });
  // The bank it comes ashore on.
  for (const s of [-1, 1]) for (let k = 0; k < 7; k++) A.chunk('boulder', [0.7 + r() * 0.5, 0.5 + r() * 0.35, 0.6 + r() * 0.3], [x + s * (1.7 + r() * 0.9), A.land(x + s * 2, z1 - 0.6 - k * 0.34) + 0.12, z1 - 0.6 - k * 0.42], { seed: 700 + k + s * 20, rot: [r(), r() * 6, r()], wear: 0.12, round: 0.8, cell: 0.3 });
}

/** The whole of it: `{ groups, update(t, dt), light(on) }`. */
export function buildLighthouse(w) {
  const A = new Works(w, 'lanternfall-lighthouse', { cell: 1000 });
  A.at(LIGHT.x, 0, LIGHT.z, 0, () => { buildCrib(A); buildHouse(A); buildTower(A); });
  const B = new Works(w, 'lanternfall-lighthouse-bridge', { cell: 1000 });
  buildBridge(B);
  const lens = new Works(w, 'lanternfall-lighthouse-lens', { cell: 1000, sink: false });
  fresnelLens(lens, { R: 0.84, H: 2.35 });
  const turn = lens.mover();
  turn.position.set(LIGHT.x, LIGHT.lens + 0.05, LIGHT.z);
  const beams = buildBeams(w);
  turn.add(beams);
  beams.visible = false;
  return {
    groups: [A.done(), B.done(), turn],
    update(t) { turn.rotation.y = t * 0.21; },
    light(on) { beams.visible = on; w.M.beacon.emissiveIntensity = on ? 6 : 0; w.M.lensGlass.emissiveIntensity = on ? 0.55 : 0; }
  };
}
