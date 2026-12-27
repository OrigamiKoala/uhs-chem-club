/**
 * lanternfall/works/camp.js — the winter camp along the yard's south edge: two canvas arch huts, a boarded mess house, the fuel park, the weather
 * station, two tracked snow tractors and their sledges, and the duckboards and flag lines that join them.
 */

import * as THREE from 'three';
import { Works, TAU, mix, mix3, rng, fbm2 } from './kit.js';

/** A canvas hut on hoops: quilted blankets laced over wooden ribs, boarded ends. Its middle at (x, z), its door end toward +z of its own frame. */
function archHut(A, x, z, yaw, len, seed) {
  const g = A.w.plan.landHeight(x, z), W = 2.75, H = 3.0, r = rng(seed * 71);
  const arc = (t, k = 1) => { const a = mix(-0.06, Math.PI + 0.06, t), c = Math.cos(a), s = Math.sin(a); return [-Math.sign(c) * Math.abs(c) ** 0.86 * W * k, Math.max(0, Math.sign(s) * Math.abs(s) ** 0.9 * H * k) + 0.35]; };
  A.at(x, g, z, yaw, () => {
    A.box('logOut', [W * 2 + 0.3, 0.3, len + 0.5], [0, 0.18, 0], { c: 0.02 });
    const bays = Math.round(len / 1.22), bw = len / bays;
    for (let b = 0; b < bays; b++) {
      const z0 = -len / 2 + b * bw, sag = 0.03 + r() * 0.03;
      A.skin('tentOut', 22, 6, (u, v) => { const [px, py] = arc(u), q = sag * Math.sin(Math.PI * v) * (1 + 0.6 * Math.sin(u * 19 + b)), l = Math.hypot(px, py) || 1; return [px - px / l * q, py - py / l * q, z0 + bw * v]; }, { flip: true, solid: b % 2 === 0 });
      // The lap where one blanket meets the next, laced to its neighbour.
      A.skin('tarpOut', 22, 1, (u, v) => { const [px, py] = arc(u, 1.006); return [px, py + 0.004, z0 - 0.07 + 0.14 * v]; }, { flip: true });
      if (b % 2) for (const s of [0.13, 0.87]) { const [px, py] = arc(s), q = Math.sign(px) * (W + 1.5); A.bar('rope', [px, py, z0], [q, A.land(q, z0) + 0.05, z0 + 0.3], 0.012, 4); A.bar('logOut', [q + Math.sign(px) * 0.08, A.land(q, z0) + 0.28, z0 + 0.34], [q - Math.sign(px) * 0.04, A.land(q, z0) - 0.15, z0 + 0.28], 0.03, 5); }
    }
    for (const e of [-1, 1]) {
      const zz = e * (len / 2 + 0.02);
      for (let k = 0; k < 24; k++) { const px = -W + (k + 0.5) / 24 * 2 * W, t = 1 - Math.pow(Math.min(1, Math.abs(px) / W), 1 / 0.86) ** 2, h = Math.max(0, Math.pow(t, 0.45) * H); if (h > 0.1) A.box('paintGreenOut', [2 * W / 24 - 0.008, h, 0.05], [px, 0.35 + h / 2, zz], { solid: false }); }
      A.run('logOut', Array.from({ length: 17 }, (_, i) => [...arc(i / 16, 1.01), zz + e * 0.04]), 0.06, 6);
      if (e > 0) { A.door(0, 0.36, zz + 0.04, 0, 0.95, 1.95); A.window(-1.45, 1.6, zz + 0.05, 0, 0.6, 0.6, { nx: 2, ny: 2 }); A.window(1.45, 1.6, zz + 0.05, 0, 0.6, 0.6, { nx: 2, ny: 2 }); A.lamp(0.78, 2.5, zz + 0.32, { s: 1.35, intensity: 10, distance: 13 }); A.bar('steelOut', [0.78, 2.72, zz], [0.78, 2.7, zz + 0.34], 0.014, 5); A.box('logOut', [1.7, 0.1, 1.0], [0, 0.32, zz + 0.55]); A.box('logOut', [1.7, 0.1, 0.45], [0, 0.16, zz + 1.2], { solid: false }); }
    }
    A.cyl('steelOut', 0.09, 0.09, 1.5, 12, [0.7, H + 0.85, -len * 0.2]); A.cyl('steelOut', 0.02, 0.17, 0.14, 12, [0.7, H + 1.7, -len * 0.2], { solid: false }); A.cyl('ironBlack', 0.24, 0.24, 0.04, 14, [0.7, H + 0.34, -len * 0.2], { solid: false });
    for (const q of [-0.28, 0.24]) { A.box('cladOut', [0.42, 0.4, 0.42], [0, H + 0.42, q * len], { c: 0.03 }); A.box('cladOut', [0.56, 0.05, 0.56], [0, H + 0.68, q * len], { solid: false }); A.snow(-0.27, 0.27, q * len - 0.27, q * len + 0.27, H + 0.7, 0.16, { step: 0.13, seed: q * 9 }); }
    // Snow along its crown, slid thin on the shoulders; deep along its sides.
    A.skin('snow', 14, 26, (u, v) => { const [px, py] = arc(mix(0.26, 0.74, u)), rim = u === 0 || u === 1 || v === 0 || v === 1, d = Math.min(1, 5 * Math.min(u, 1 - u), 10 * Math.min(v, 1 - v)), n = fbm2(u * 4 + seed, v * 9, 33, 3), l = Math.hypot(px, py); const h = rim ? -0.01 : 0.03 + 0.3 * Math.sqrt(d) * n; return [px + px / l * h * 0.4, py + h, mix(-len / 2 + 0.1, len / 2 - 0.1, v)]; }, { flip: true });
    A.bank([-W - 0.02, 0, -len / 2], [-W - 0.02, 0, len / 2], 1.9, 1.35, 1, seed); A.bank([W + 0.02, 0, -len / 2], [W + 0.02, 0, len / 2], 2.6, 1.6, -1, seed + 3); A.bank([-W, 0, -len / 2 - 0.05], [W, 0, -len / 2 - 0.05], 2.4, 1.5, -1, seed + 6);
  });
}

/** The mess house: squared logs, a steep snowy roof, a porch, a chimney of stone. */
function messHouse(A, x, z, yaw) {
  const g = A.w.plan.landHeight(x, z), W = 3.3, D = 4.4, H = 2.9, rise = 2.3, r = rng(4242), y0 = 0.45;
  A.at(x, g, z, yaw, () => {
    A.box('footing', [2 * W + 0.3, 0.8, 2 * D + 0.3], [0, 0.05, 0]);
    // Courses of logs, crossing at the corners.
    const c = 0.29, n = Math.round(H / c);
    for (let i = 0; i < n; i++) { const y = y0 + c * (i + 0.5); for (const s of [-1, 1]) { A.cyl('logOut', c * 0.53, c * 0.53, 2 * D + 0.7 + r() * 0.2, 9, [s * W, y, 0], { rot: [Math.PI / 2, 0, 0] }); A.cyl('logOut', c * 0.53, c * 0.53, 2 * W + 0.7 + r() * 0.2, 9, [0, y + c * 0.5, s * D], { rot: [0, 0, Math.PI / 2] }); } }
    A.box('logOut', [2 * W, H + 0.1, 2 * D], [0, y0 + H / 2, 0]);
    const e = W + 0.75, top = y0 + H + rise, eave = y0 + H - 0.75 * rise / W, pitch = Math.atan2(rise, W), run = Math.hypot(e, top - eave);
    for (const s of [-1, 1]) for (let yy = 0; yy < rise; yy += 0.24) { const w = W * (1 - yy / rise); A.box('logOut', [2 * w, 0.235, 0.05], [0, y0 + H + 0.12 + yy, s * (D + 0.02 + (Math.round(yy / 0.24) % 2) * 0.012)], { solid: false }); }
    for (const s of [-1, 1]) {
      A.box('logOut', [run, 0.09, 2 * D + 1.5], [s * e / 2, (top + eave) / 2, 0], { rot: [0, 0, -s * pitch], solid: false });
      A.span('logOut', s > 0 ? 0.2 : -e + 0.1, s > 0 ? e - 0.1 : -0.2, eave + 0.55, eave + 0.6, -D - 0.6, -D - 0.55);
      for (let i = 0; i < 9; i++) A.beam('logOut', [s * (e + 0.1), eave - 0.1, -D - 0.6 + i * (2 * D + 1.2) / 8], [s * (e - 0.75), eave + 0.55, -D - 0.6 + i * (2 * D + 1.2) / 8], [0.09, 0.13], { solid: false });
      A.skin('snow', 12, 24, (u, v) => { const rim = u === 0 || u === 1 || v === 0 || v === 1, d = Math.min(1, 5 * u + 0.15, 9 * Math.min(v, 1 - v)), h = rim ? 0 : 0.1 + 0.46 * Math.sqrt(d) * (0.55 + 0.7 * fbm2(u * 3 + s, v * 7, 35, 3)), q = 1 - u; return [s * (e + 0.1) * q, mix(eave - 0.06, top + 0.04, u) + h - (u < 0.12 ? 0.06 : 0), mix(-D - 0.78, D + 0.78, v)]; }, { flip: s < 0 });
      A.icicles([s * (e + 0.05), eave - 0.03, -D - 0.7], [s * (e + 0.05), eave - 0.03, D + 0.7], { len: 0.9, per: 5, seed: 31 + s });
      for (const q of [-1, 1]) A.beam('trimWhite', [s * (e + 0.05), eave + 0.0, q * (D + 0.76)], [0, top + 0.08, q * (D + 0.76)], [0.05, 0.24], { solid: false });
      for (const q of [-2.3, 0.3, 2.6]) A.window(s * (W + 0.17), y0 + 1.6, q, s * Math.PI / 2, 0.85, 1.05, { shutters: 'paintRedOut' });
    }
    A.window(-1.75, y0 + 1.6, D + 0.18, 0, 1.0, 1.05); A.door(0.5, y0, D + 0.17, 0, 1.05, 2.05); A.window(0, y0 + H + 0.95, D + 0.06, 0, 0.7, 0.7, { nx: 2, ny: 2 });
    // Porch, a bench, firewood stacked under it, snowshoes and a spade by the door.
    A.box('logOut', [4.6, 0.12, 1.7], [0, y0 - 0.05, D + 1.0]); for (const q of [-2.1, 2.1]) A.rod('logOut', [q, 0, D + 1.7], [q, y0 + 2.5, D + 1.7], 0.09, 9); A.box('logOut', [4.7, 0.14, 0.14], [0, y0 + 2.55, D + 1.7], { solid: false });
    A.box('logOut', [4.9, 0.07, 2.0], [0, y0 + 2.72, D + 1.0], { rot: [0.17, 0, 0], solid: false }); A.within(new THREE.Matrix4().makeRotationX(0.17).setPosition(0, y0 + 2.76, D + 1.0), () => A.snow(-2.45, 2.45, -0.95, 1.05, 0, 0.42, { seed: 3 })); A.icicles([-2.4, y0 + 2.55, D + 2.02], [2.4, y0 + 2.55, D + 2.02], { len: 0.55, per: 5, seed: 37 });
    A.stair('logOut', [0.5, 0.0, D + 2.7], [0.5, y0, D + 1.9], 1.3, { rails: 'none', snow: false });
    for (let i = 0; i < 46; i++) { const row = Math.floor(i / 11), px = -2.05 + (i % 11) * 0.135 + (row % 2) * 0.06; A.cyl('logOut', 0.062, 0.068, 0.42, 7, [px, y0 + 0.08 + row * 0.118, D + 0.45], { rot: [Math.PI / 2, 0, 0], solid: false }); }
    A.piece('spade', [1.4, y0, D + 0.3], 0.3, 1, { solid: false }); A.piece('pick', [1.62, y0, D + 0.3], 0.1, 1, { solid: false }); A.lamp(1.35, y0 + 2.2, D + 0.6, { s: 1.4, intensity: 12, distance: 15 });
    // Chimney, stone by stone.
    for (let i = 0; i < 17; i++) for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + (i % 2) * 0.785, y = i * 0.36; A.chunk('stackOut', [0.72, 0.38, 0.62], [Math.cos(a) * 0.3 + 0.2, y + 0.1, -D - 0.5 + Math.sin(a) * 0.28], { seed: i * 5 + k, wear: 0.05, round: 0.5, cell: 0.24 }); }
    A.box('stackOut', [1.05, 6.1, 0.95], [0.2, 3.0, -D - 0.5]); A.snow(-0.35, 0.75, -D - 1.0, -D, 6.08, 0.2, { step: 0.2 });
    A.bank([W + 0.2, 0, -D], [W + 0.2, 0, D], 2.4, 1.1, -1, 41); A.bank([-W - 0.2, 0, -D], [-W - 0.2, 0, D], 1.6, 0.8, 1, 43);
  });
}

/** One of a snow tractor's four tracks: a float with its rollers, and the belt of steel cleats round it. */
function track(A, x, z, len) {
  const R = 0.4, h = len / 2 - R;
  A.at(x, 0, z, 0, () => {
    A.box('ironBlack', [0.4, 0.3, len - 0.55], [0, R + 0.03, 0], { c: 0.05 });
    for (const q of [-h, -h * 0.34, h * 0.34, h]) A.cyl('ironBlack', q === -h || q === h ? 0.33 : 0.24, q === -h || q === h ? 0.33 : 0.24, 0.3, 18, [0, q === -h || q === h ? R + 0.02 : 0.3, q], { rot: [0, 0, Math.PI / 2], bevel: 0.02, solid: false });
    const all = 4 * h + TAU * R, n = Math.round(all / 0.145);
    for (let i = 0; i < n; i++) {
      let d = i / n * all, y, zz, a;
      if (d < 2 * h) { y = 0; zz = -h + d; a = 0; } else if ((d -= 2 * h) < Math.PI * R) { const q = d / R; y = R - Math.cos(q) * R; zz = h + Math.sin(q) * R; a = -q; } else if ((d -= Math.PI * R) < 2 * h) { y = 2 * R; zz = h - d; a = Math.PI; } else { const q = (d - 2 * h) / R; y = R + Math.cos(q) * R; zz = -h - Math.sin(q) * R; a = Math.PI - q; }
      A.box('steelOut', [0.62, 0.035, 0.12], [0, y + 0.03, zz], { rot: [a, 0, 0], solid: false }); A.box('steelOut', [0.62, 0.05, 0.022], [0, y + 0.03 - Math.cos(a) * 0.03, zz + Math.sin(a) * 0.03], { rot: [a, 0, 0], solid: false });
    }
  });
}

/** A snow tractor: a round-shouldered steel cab on four tracked floats, a load on its roof, a blade if asked. */
export function snowTractor(A, x, z, yaw, { plough = false, seed = 1, paint = 'ironRed' } = {}) {
  const g = Math.max(A.w.plan.landHeight(x, z)) - 0.04;
  A.at(x, g, z, yaw, () => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { track(A, sx * 1.12, sz * 1.42, 2.3); A.cyl('ironBlack', 0.09, 0.09, 1.2, 10, [sx * 0.55, 0.5, sz * 1.42], { rot: [0, 0, Math.PI / 2], solid: false }); }
    A.box('ironBlack', [0.9, 0.24, 4.9], [0, 0.72, 0], { c: 0.03 });
    // Body: a section carried along its length, its shoulders rounded, its nose dropped over the engine.
    const L = 2.55, prof = zz => { const nose = Math.max(0, (zz - 1.15) / 1.4), tail = Math.max(0, (-zz - 2.2) / 0.35); return { h: mix(2.62, 1.72, Math.min(1, nose * 2.6)) - 0.12 * nose - 0.14 * tail * tail, w: 0.98 - 0.1 * nose * nose - 0.05 * tail }; };
    const zs = [-L, -2.35, -1.5, -0.5, 0.5, 1.12, 1.3, 1.45, 1.75, 2.2, 2.45, L], N = 20;
    const sec = (zz, u) => { const { h, w } = prof(zz), a = mix(-0.0, Math.PI, u), c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.28 * w, 0.84 + (h - 0.84) * Math.abs(s) ** 0.32, zz]; };
    A.skin(paint, N, zs.length - 1, (u, v) => sec(zs[Math.round(v * (zs.length - 1))], u), { flip: false, solid: true });
    for (const e of [0, zs.length - 1]) A.skin(paint, N / 2, 4, (u, v) => { const p = sec(zs[e], u), q = [p[0], mix(0.84, p[1], v), zs[e] + (e ? 0.04 : -0.04) * Math.sin(Math.PI * v)]; return q; }, { flip: !e });
    A.box(paint, [1.94, 0.08, 5.0], [0, 0.85, 0], { solid: false });
    // Glass, its rubber, a door each side with its handle, ribs pressed in the panels.
    for (const s of [-1, 1]) {
      for (const [zz, ww] of [[-1.75, 0.8], [-0.75, 0.8], [0.42, 0.72]]) { A.box('rubberOut', [0.03, 0.62, ww + 0.1], [s * 0.985, 2.02, zz], { c: 0.01, solid: false }); A.box('glassDark', [0.035, 0.52, ww], [s * 0.99, 2.02, zz], { solid: false }); }
      for (const dz of [-0.02, 0.86]) A.box('ironBlack', [0.012, 1.5, 0.015], [s * 0.985, 1.65, dz], { solid: false }); A.bar('steelOut', [s * 1.02, 1.5, 0.7], [s * 1.02, 1.5, 0.82], 0.016, 5); A.box('steelOut', [0.3, 0.04, 0.6], [s * 1.12, 0.95, 0.42], { solid: false });
      for (const y of [1.15, 1.32, 1.49]) A.box(paint, [0.025, 0.05, 1.9], [s * 0.985, y, -1.3], { solid: false });
      A.lathe('steelOut', [[0.001, -0.12], [0.1, -0.09], [0.14, 0.02], [0.15, 0.05], [0.13, 0.05], [0.12, 0.03], [0.001, 0.035]], 16, [s * 0.62, 1.36, 2.62], { solid: false }); A.within([s * 0.62, 1.36, 2.6], () => { A.lathe('steelOut', [[0.001, -0.1], [0.12, -0.06], [0.16, 0.04], [0.14, 0.05]], 16, [0, 0, 0], { solid: false }); A.cyl('glassDark', 0.135, 0.135, 0.02, 16, [0, 0.04, 0], { solid: false }); }, [Math.PI / 2, 0, 0]);
    }
    for (const s of [-1, 1]) { A.within([s * 0.42, 2.08, 1.29], () => { A.box('rubberOut', [0.8, 0.62, 0.03], [0, 0, 0], { solid: false }); A.box('glassDark', [0.71, 0.52, 0.04], [0, 0, 0.003], { solid: false }); }, [-0.16, s * 0.06, 0]); A.bar('ironBlack', [s * 0.42, 1.8, 1.4], [s * 0.2, 2.15, 1.33], 0.01, 4); }
    for (let i = 0; i < 7; i++) A.box('ironBlack', [0.7, 0.028, 0.03], [0, 1.08 + i * 0.075, 2.6], { solid: false });
    A.box('steelOut', [1.9, 0.16, 0.1], [0, 0.78, 2.72], { c: 0.02 }); for (const s of [-1, 1]) A.tube('steelOut', [[s * 0.3, 0.72, 2.72], [s * 0.3, 0.7, 2.92], [s * 0.2, 0.7, 2.98]], 0.03, 6, 10);
    A.tube('rustOut', [[0.75, 1.55, 1.7], [1.06, 1.6, 1.7], [1.06, 2.1, 1.65], [1.06, 2.95, 1.6]], 0.055, 8, 18); A.bar('ironBlack', [-0.85, 1.7, 1.9], [-0.85, 3.6, 1.8], 0.008, 4);
    // Roof rack and its load, roped on; snow round it.
    for (const s of [-1, 1]) A.bar('steelOut', [s * 0.72, 2.75, -2.1], [s * 0.72, 2.75, 0.7], 0.022, 6); for (let i = 0; i < 6; i++) { A.bar('steelOut', [-0.72, 2.75, -2.1 + i * 0.56], [0.72, 2.75, -2.1 + i * 0.56], 0.018, 5); }
    A.piece('crate', [-0.25, 2.77, -1.55], 0.1 * seed, 0.85); A.piece('case', [0.2, 2.77, -0.55], 1.6, 1); A.piece('can', [-0.4, 2.77, 0.25], 0.3); A.piece('can', [-0.1, 2.77, 0.27], 0.5);
    for (const q of [-1.7, -1.2]) A.tube('rope', [[-0.72, 2.76, q], [-0.55, 3.3, q], [0.1, 3.36, q], [0.72, 2.76, q]], 0.012, 4, 14);
    A.snow(-0.82, 0.82, 0.55, 1.1, 2.6, 0.13, { step: 0.18, seed }); A.snow(-0.8, 0.8, 1.5, 2.45, 1.64, 0.14, { step: 0.2, seed: seed + 1 });
    if (plough) {
      A.within([0, 0.62, 3.75], () => A.skin('ironRed', 12, 8, (u, v) => { const a = mix(-0.9, 0.75, v), q = u * 2 - 1; return [q * 1.65, Math.sin(a) * 0.62 + 0.05, -Math.cos(a) * 0.4 - Math.abs(q) * 0.42]; }, { solid: true }), [0, 0, 0]);
      for (const s of [-1, 1]) { A.beam('ironBlack', [s * 0.62, 0.55, 2.7], [s * 0.75, 0.5, 3.25], [0.09, 0.14]); A.rod('steelOut', [s * 0.45, 1.05, 2.72], [s * 0.45, 0.85, 3.3], 0.045, 8); }
      A.bank([-1.7, 0, 3.75], [1.7, 0, 3.75], 1.4, 0.75, 1, seed);
    }
  });
}

/** A freight sledge: runners turned up at the nose, a slatted bed, a load under a tarpaulin or bare. */
function freightSledge(A, x, z, yaw, seed, tarp) {
  const r = rng(seed * 53);
  A.at(x, A.w.plan.landHeight(x, z), z, yaw, () => {
    for (const s of [-1, 1]) { A.tube('logOut', [[s * 0.75, 0.06, -1.9], [s * 0.75, 0.05, 1.2], [s * 0.75, 0.12, 1.8], [s * 0.72, 0.5, 2.3]], 0.06, 6, 30, { solid: true }); for (const q of [-1.6, -0.6, 0.4, 1.3]) { A.beam('logOut', [s * 0.75, 0.08, q], [s * 0.62, 0.5, q], [0.08, 0.1], { solid: false }); } A.beam('logOut', [s * 0.72, 0.52, -1.95], [s * 0.72, 0.52, 2.25], [0.08, 0.1], { solid: false }); }
    for (let i = 0; i < 16; i++) A.box('logOut', [1.75, 0.045, 0.19], [0, 0.6, -1.85 + i * 0.235], { solid: false });
    A.bar('rope', [-0.7, 0.5, 2.3], [0, 0.35, 3.5], 0.018, 5); A.bar('rope', [0.7, 0.5, 2.3], [0, 0.35, 3.5], 0.018, 5);
    if (tarp) {
      A.skin('tarpOut', 16, 22, (u, v) => { const a = mix(0, Math.PI, u), q = v * 2 - 1, end = Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(q), 7))), lump = 1 + 0.18 * (fbm2(u * 4 + seed, v * 6, 91, 3) - 0.5); return [Math.cos(a) * 0.86 * (0.9 + 0.1 * end), 0.6 + Math.pow(Math.sin(a), 0.45) * 0.95 * end * lump, q * 1.7]; }, { flip: false, solid: true });
      for (const q of [-1.1, -0.2, 0.75]) A.tube('rope', [[-0.86, 0.6, q], [-0.82, 1.35, q + 0.1], [0, 1.62, q + 0.2], [0.82, 1.35, q + 0.1], [0.86, 0.6, q]], 0.014, 4, 20);
      A.skin('snow', 8, 12, (u, v) => { const q = mix(-1.35, 1.35, v), px = mix(-0.62, 0.62, u), rim = u === 0 || u === 1 || v === 0 || v === 1; return [px, 1.5 + (rim ? -0.1 : 0.16 * Math.sqrt(Math.min(1, 5 * Math.min(u, 1 - u, v, 1 - v)))), q]; }, { flip: true });
    } else { for (let i = 0; i < 3; i++) for (const s of [-1, 1]) A.piece(i % 2 ? 'drumb' : 'drum', [s * 0.38, 0.62, -1.3 + i * 0.72], r() * 6); A.piece('crate', [0, 0.62, 1.15], 0.05 + r() * 0.2, 1); }
  });
}

/** Duckboards laid from point to point over the snow. */
function duckboards(A, pts, w = 1.0, seed = 1) {
  const r = rng(seed * 17);
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 0.178), yaw = Math.atan2(bx - ax, bz - az), y = (x, z) => A.w.plan.landHeight(x, z);
    for (const s of [-1, 1]) { const o = [Math.cos(yaw) * s * w * 0.36, -Math.sin(yaw) * s * w * 0.36], m = Math.ceil(L / 3); for (let k = 0; k < m; k++) { const p = [mix(ax, bx, k / m) + o[0], mix(az, bz, k / m) + o[1]], q = [mix(ax, bx, (k + 1) / m) + o[0], mix(az, bz, (k + 1) / m) + o[1]]; A.beam('logOut', [p[0], y(...p) + 0.07, p[1]], [q[0], y(...q) + 0.07, q[1]], [0.08, 0.12]); } }
    for (let k = 0; k < n; k++) { if (r() < 0.03) continue; const x = mix(ax, bx, (k + 0.5) / n), z = mix(az, bz, (k + 0.5) / n); A.box('logOut', [w * (0.94 + r() * 0.1), 0.035, 0.155], [x, y(x, z) + 0.15 + r() * 0.012, z], { rot: [0, yaw + (r() - 0.5) * 0.06, 0], solid: false }); }
  }
}
/** Marker poles with a pennant each, blown from the west, a line between them if asked. */
export function flagLine(A, pts, { h = 2.1, rope = true, seed = 1 } = {}) {
  pts.forEach(([x, z, y], i) => {
    const g = y ?? A.w.plan.landHeight(x, z);
    A.rod('logOut', [x, g - 0.2, z], [x, g + h, z], 0.022, 6);
    const q = seed * 3 + i * 1.7; A.skin('flagCloth', 8, 3, (u, v) => { const wv = 0.09 * u * Math.sin(u * 7 + q); return [x + 0.02 + u * 0.55, g + h - 0.03 - v * 0.34 * (1 - u * 0.9) - 0.17 * u - 0.1 * u * u, z + wv]; });
    if (rope && i) { const [a, b, c] = pts[i - 1], g0 = c ?? A.w.plan.landHeight(a, b); A.cable('rope', [a, g0 + 1.05, b], [x, g + 1.05, z], 0.16, 0.011, 8, 4); }
  });
}

function weatherStation(A, x, z) {
  const y = (a, b) => A.w.plan.landHeight(a, b);
  A.at(x, y(x, z), z, 0.3, () => {
    // The screen: a louvred white box on legs.
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) A.box('trimWhite', [0.07, 1.3, 0.07], [sx * 0.36, 0.6, sz * 0.3], { solid: true });
    A.box('trimWhite', [0.86, 0.06, 0.74], [0, 1.2, 0]); for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { A.box('trimWhite', [0.8, 0.08, 0.02], [0, 1.28 + i * 0.075, s * 0.33], { rot: [s * 0.6, 0, 0], solid: false }); A.box('trimWhite', [0.02, 0.08, 0.68], [s * 0.39, 1.28 + i * 0.075, 0], { rot: [0, 0, -s * 0.6], solid: false }); }
    A.box('trimWhite', [0.74, 0.68, 0.6], [0, 1.57, 0]); A.box('trimWhite', [1.0, 0.05, 0.92], [0, 1.97, 0], { rot: [0.06, 0, 0] }); A.snow(-0.48, 0.48, -0.44, 0.44, 2.0, 0.17, { step: 0.16 });
    // The wind mast: cups and vane on a braced pole.
    A.rod('ironGrey', [2.4, -0.2, 0.4], [2.4, 7.6, 0.4], 0.05, 8); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + 0.4, px = 2.4 + Math.cos(a) * 2.6, pz = 0.4 + Math.sin(a) * 2.6; A.stay('steelOut', [px, A.land(px, pz), pz], [2.4, 5.4, 0.4], 0.01); }
    A.bar('ironGrey', [1.7, 7.2, 0.4], [3.1, 7.2, 0.4], 0.022, 6); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; A.bar('steelOut', [1.7, 7.5, 0.4], [1.7 + Math.cos(a) * 0.22, 7.5, 0.4 + Math.sin(a) * 0.22], 0.008, 4); A.geo('ironBlack', new THREE.SphereGeometry(0.06, 10, 6, 0, Math.PI), new THREE.Matrix4().makeRotationY(-a).setPosition(1.7 + Math.cos(a) * 0.22, 7.5, 0.4 + Math.sin(a) * 0.22), { solid: false }); } A.bar('steelOut', [1.7, 7.2, 0.4], [1.7, 7.52, 0.4], 0.012, 5);
    A.bar('steelOut', [3.1, 7.2, 0.4], [3.1, 7.5, 0.4], 0.012, 5); A.bar('ironBlack', [2.75, 7.5, 0.4], [3.45, 7.5, 0.4], 0.01, 5); A.slab('ironBlack', [[0.2, -0.12], [0.45, -0.18], [0.45, 0.18], [0.2, 0.12]], 0.008, [3.1, 7.5, 0.4]);
    // A snow gauge in its ring of slats, a sunshine globe on a pillar, depth stakes.
    A.cyl('verdigris', 0.13, 0.13, 0.9, 14, [-1.6, 1.0, 0.9]); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; A.beam('trimWhite', [-1.6 + Math.cos(a) * 0.62, 0.65, 0.9 + Math.sin(a) * 0.62], [-1.6 + Math.cos(a) * 0.5, 1.45, 0.9 + Math.sin(a) * 0.5], [0.06, 0.012], { solid: false }); } A.ring('steelOut', -1.6, 1.2, 0.9, 0.55, 0.014, { n: 18 }); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; A.bar('steelOut', [-1.6 + Math.cos(a) * 0.58, 0, 0.9 + Math.sin(a) * 0.58], [-1.6 + Math.cos(a) * 0.55, 1.2, 0.9 + Math.sin(a) * 0.55], 0.018, 5); }
    A.cyl('footing', 0.17, 0.2, 1.3, 12, [-0.7, 0.55, -1.7]); A.geo('paneOut', new THREE.SphereGeometry(0.1, 18, 12), new THREE.Matrix4().makeTranslation(-0.7, 1.36, -1.7), { solid: false }); A.ring('brassOut', -0.7, 1.28, -1.7, 0.13, 0.012, { n: 18 });
    for (let i = 0; i < 5; i++) { const px = -3 + i * 0.7, gy = A.land(px, 3); for (let k = 0; k < 8; k++) A.box(k % 2 ? 'ironRed' : 'trimWhite', [0.06, 0.2, 0.06], [px, gy + 0.1 + k * 0.2, 3], { solid: k === 0 }); }
  });
}

/** The fuel park: two tanks on cradles with their pipes, a stack of drums, a hand pump, a fence. */
function fuelPark(A, x, z) {
  A.at(x, A.w.plan.landHeight(x, z), z, 0, () => {
    for (const s of [-1, 1]) {
      const cx = s * 1.75, y = 1.95, R = 1.15, L = 5.6;
      A.within([cx, y, 0], () => { A.lathe('ironWhite', [[0.001, -L / 2 - 0.32], [0.55, -L / 2 - 0.26], [0.95, -L / 2 - 0.1], [R, -L / 2 + 0.1], [R, L / 2 - 0.1], [0.95, L / 2 + 0.1], [0.55, L / 2 + 0.26], [0.001, L / 2 + 0.32]], 32, [0, 0, 0]); for (const q of [-2.6, -1.3, 0, 1.3, 2.6]) A.ring('ironWhite', 0, q, 0, R + 0.004, 0.018, { n: 32 }); for (const q of [-1.75, 1.75]) A.ring('steelOut', 0, q, 0, R + 0.02, 0.035, { n: 32 }); }, [Math.PI / 2, 0, 0]);
      for (const q of [-1.75, 1.75]) { A.slab('footing', [[-1.15, -1.2], [1.15, -1.2], [1.05, 0.25], [0.8, -0.35], [0.4, -0.66], [0, -0.76], [-0.4, -0.66], [-0.8, -0.35], [-1.05, 0.25]], 0.45, [cx, 1.3 - 0.13, q]); }
      A.cyl('ironRed', 0.3, 0.3, 0.3, 18, [cx, y + R + 0.1, 0.4], { bevel: 0.02 }); A.cyl('ironRed', 0.36, 0.36, 0.05, 18, [cx, y + R + 0.27, 0.4], { solid: false }); A.tube('ironGrey', [[cx, y + R, -1], [cx, y + R + 0.6, -1], [cx + 0.15, y + R + 0.75, -1], [cx + 0.3, y + R + 0.6, -1]], 0.035, 6, 14);
      A.skin('snow', 8, 18, (u, v) => { const a = mix(-0.75, 0.75, u), rim = u === 0 || u === 1 || v === 0 || v === 1, q = R + (rim ? 0 : 0.05 + 0.22 * Math.cos(a * 1.9) * Math.sqrt(Math.min(1, 8 * Math.min(v, 1 - v)))); return [cx + Math.sin(a) * q, y + Math.cos(a) * q, mix(-L / 2, L / 2, v)]; }, { flip: true });
      A.icicles([cx + s * R, y - 0.05, -2.6], [cx + s * R, y - 0.05, 2.6], { len: 0.5, per: 4, seed: 50 + s });
      A.tube('ironGrey', [[cx, y - R + 0.05, 2.4], [cx, 0.55, 2.4], [cx, 0.42, 2.8], [cx * 0.4, 0.42, 3.4], [0, 0.42, 3.5]], 0.05, 8, 26); A.within([cx, 0.62, 2.4], () => { A.ring('ironRed', 0, 0.16, 0, 0.13, 0.016, { n: 14 }); A.cyl('brassOut', 0.075, 0.075, 0.2, 10, [0, 0, 0], { solid: false }); });
    }
    A.ladder('ironGrey', 0, 0, 3.4, -0.6, Math.PI / 2, { off: 0.3 }); A.box('ironGrey', [1.25, 0.05, 1.8], [0, 3.05, 0.4]); A.rail('steelOut', [[-0.55, 3.08, 1.3], [0.55, 3.08, 1.3]], { h: 0.9, step: 1 });
    A.box('ironRed', [0.6, 1.15, 0.45], [0, 0.72, 3.75], { c: 0.05 }); A.cyl('trimWhite', 0.19, 0.19, 0.04, 20, [0, 1.05, 3.985], { rot: [Math.PI / 2, 0, 0], solid: false }); A.tube('rubberOut', [[0.32, 0.95, 3.75], [0.62, 0.75, 3.85], [0.66, 0.25, 3.95], [0.95, 0.06, 4.2], [1.5, 0.05, 4.1]], 0.03, 6, 24);
    for (let i = 0; i < 18; i++) { const row = Math.floor(i / 6), px = -4.4 - (row % 3) * 0.66, pz = -2.0 + (i % 6) * 0.66; A.piece(i % 3 ? 'drum' : 'drumb', [px, A.land(px, pz) - 0.03, pz], i); if (i % 4 !== 1) A.snow(px - 0.2, px + 0.2, pz - 0.2, pz + 0.2, A.land(px, pz) + 0.84, 0.16, { step: 0.1, seed: i }); }
    A.drift(-5, -0.3, 1.3, 4, 0.55, 3, 24); A.drift(0, 0, 2.2, 5.5, 0.6, 6, 26);
  });
}

export function buildCamp(w) {
  const A = new Works(w, 'lanternfall-winter-camp', { cell: 44 });
  archHut(A, 29.5, 86.5, Math.PI, 9.8, 3); archHut(A, 38.6, 87.5, Math.PI + 0.05, 9.8, 6);
  messHouse(A, 49.5, 84.5, Math.PI - 0.12);
  snowTractor(A, 20.2, 77.4, -1.9, { plough: true, seed: 2 });
  snowTractor(A, -13.5, 79.6, 1.75, { seed: 4, paint: 'verdigris' }); freightSledge(A, -18.6, 80.4, 1.75, 5, true);
  freightSledge(A, 25.5, 78.4, -1.65, 3, false);
  weatherStation(A, -31.5, 82);
  fuelPark(A, 61.5, 80);
  duckboards(A, [[29.5, 74.2], [29.5, 80]], 1.1, 2); duckboards(A, [[23, 75.3], [36, 75.3], [49.8, 76]], 1.1, 3); duckboards(A, [[38.6, 75.6], [38.6, 81]], 1.1, 4); duckboards(A, [[49.8, 76], [50, 77.4]], 1.1, 5);
  flagLine(A, [[52, 74], [56, 74.6], [60, 74.6], [64.5, 74.4]], { seed: 2 }); flagLine(A, [[-22, 74.3], [-26.5, 76.4], [-30.6, 78.2]], { seed: 5 });
  // A signal mast with a halyard of flags, and a stack of stores roped under snow by the first hut.
  const g = w.plan.landHeight(24.2, 81); A.rod('logOut', [24.2, g - 0.3, 81], [24.2, g + 9, 81], 0.1, 10, { r2: 0.055 }); A.geo('brassOut', new THREE.SphereGeometry(0.09, 12, 8), new THREE.Matrix4().makeTranslation(24.2, g + 9.05, 81), { solid: false }); A.beam('logOut', [22.7, g + 7, 81], [25.7, g + 7, 81], 0.08);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y0 = g + 6.6 - i * 0.95, x0 = 24.2 + s * 1.35; A.skin(['flagCloth', 'envelope', 'verdigris', 'envelope'][(i + (s > 0 ? 1 : 0)) % 4], 8, 3, (u, v) => [x0 + u * 0.95, y0 - v * 0.62 - 0.12 * u * u, 81 + 0.1 * u * Math.sin(u * 6 + i * 2 + s)]); }
  for (const s of [-1, 1]) A.bar('rope', [24.2 + s * 1.35, g + 7, 81], [24.2 + s * 0.3, g + 0.9, 81], 0.008, 4);
  for (let i = 0; i < 3; i++) A.stay('steelOut', [24.2 + Math.cos(i * 2.1 + 0.5) * 3.2, g, 81 + Math.sin(i * 2.1 + 0.5) * 3.2], [24.2, g + 6.8, 81], 0.01);
  return { groups: [A.done()] };
}
