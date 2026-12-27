/**
 * lanternfall/works/lake.js — what stands on the lake's ice besides the light: the ice cutters' channel with its hoist and its stacks, an iceboat
 * frozen in, an arch of old berg ice, and the frozen fall at the foot of the snout.
 */

import * as THREE from 'three';
import { Works, solid, wheel, TAU, mix, mix3, rng, fbm2 } from './kit.js';

/** Smooth union of two distances. */
const melt = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k / 4; };
const n3 = (x, y, z, s) => fbm2(x + z * 0.73, y + z * 0.31, s, 3) + fbm2(z - x * 0.4, y * 0.8 + x * 0.2, s + 3, 3) - 1;

/** Ice cutting: a channel of open water sawn in the ice, blocks afloat in it and stacked beside it, a sheer-legs, an incline with its chain. */
function harvest(A, x, z, yaw) {
  const r = rng(909), W = 2.3, L = 8.2;
  A.at(x, 0, z, yaw, () => {
    A.box('water', [W, 0.012, L], [0, 0.012, 0], { solid: false });
    // The sawn edge, wet and a little proud, slush frozen along it.
    for (const s of [-1, 1]) { for (let q = -L / 2; q < L / 2 - 0.05; q += 0.62) A.box('carved', [0.3, 0.15, 0.6], [s * (W / 2 + 0.15), 0.05 + r() * 0.02, q + 0.31], { c: 0.03, solid: false }); A.box('carved', [W + 0.6, 0.15, 0.3], [0, 0.05, s * (L / 2 + 0.15)], { c: 0.03, solid: false }); }
    A.bank([-W / 2 - 0.3, 0, L / 2], [-W / 2 - 0.3, 0, -L / 2], 0.9, 0.22, -1, 5);
    const block = (px, py, pz, ry = 0, tip = 0, s = 1) => A.chunk('carved', [0.92 * s, 0.6, 0.62 * s], [px, py, pz], { rot: [tip, ry, 0], seed: Math.round(px * 7 + pz * 3 + py * 11), round: 0.16, wear: 0.02, chip: 0.06, cell: 0.31, solid: true });
    for (const [px, pz, a] of [[-0.4, -3.2, 0.1], [0.55, -2.5, 1.7], [-0.5, -1.6, 0.05], [0.35, -0.5, 0.4], [-0.45, 0.9, 1.5]]) block(px, -0.14, pz, a, 0.03);
    // The stack: courses of blocks, the top one unfinished, a tarpaulin half over it.
    for (let c = 0; c < 4; c++) for (let i = 0; i < 5 - (c > 2 ? 2 : 0); i++) for (let k = 0; k < 3; k++) if (!(c === 3 && k === 2) && r() > 0.04) block(-3.4 - k * 0.68, 0.32 + c * 0.61, -2.1 + i * 0.97 + (c % 2) * 0.12, Math.PI / 2 + (r() - 0.5) * 0.05);
    A.snow(-5.2, -3.0, -2.6, 2.3, 1.85, 0.12, { seed: 8 });
    // Sheer-legs over the channel's end, tackle, tongs and a block in them.
    const top = [0.2, 5.2, 2.0]; for (const f of [[-2.0, 0, 3.4], [2.3, 0, 3.4], [0.3, 0, -0.9 + 0.2]]) if (f[2] > 0) A.rod('logOut', f, top, 0.12, 9, { r2: 0.08 }); A.rod('logOut', [0.3, 0.05, 6.4], top, 0.12, 9, { r2: 0.08 });
    A.ring('rope', top[0], top[1] - 0.18, top[2], 0.17, 0.035, { n: 12 }); A.ring('rope', top[0], top[1] - 0.28, top[2], 0.18, 0.035, { n: 12 });
    for (const y of [4.5, 2.7]) A.within([0.2, y, 2.0], () => { wheel(A, 'ironBlack', 0.17, { rim: 0.04, spokes: 4, hub: 0.04, thick: 0.05 }); for (const s of [-1, 1]) A.box('logOut', [0.24, 0.44, 0.03], [0, 0, s * 0.06], { c: 0.01, solid: false }); }); for (const s of [-0.14, 0, 0.14]) A.bar('rope', [0.2 + s, 4.5, 2.0], [0.2 + s * 0.9, 2.7, 2.0], 0.012, 4); A.bar('steelOut', [0.2, 5.1, 2], [0.2, 4.7, 2], 0.02, 5);
    A.run('rope', [[0.34, 4.5, 2.0], [0.6, 3.0, 4.6], [0.55, 1.05, 5.4]], 0.014, 4); A.cyl('logOut', 0.13, 0.13, 0.9, 12, [0.55, 1.0, 5.4], { rot: [0, 0, Math.PI / 2] }); for (const s of [-1, 1]) { A.beam('logOut', [0.55 + s * 0.5, 0, 5.1], [0.55 + s * 0.5, 1.15, 5.45], [0.08, 0.1]); A.bar('steelOut', [0.55 + s * 0.6, 1.0, 5.4], [0.55 + s * 0.6, 1.0 + 0.3 * s, 5.55], 0.018, 5); }
    for (const s of [-1, 1]) A.tube('ironBlack', [[0.2 - s * 0.05, 2.45, 2.0], [0.2 + s * 0.2, 2.25, 2.0], [0.2 + s * 0.52, 1.85, 2.0], [0.2 + s * 0.45, 1.55, 2.0]], 0.022, 6, 14); block(0.2, 1.6, 2.0, 0, 0.02);
    // The incline up to a loading stage: rails, sleepers, an endless chain with its dogs, two blocks riding.
    const a = [3.2, 0.1, 2.9], b = [3.2, 2.5, -3.6]; A.at(0, 0, 0, 0, () => {
      for (const s of [-1, 1]) A.beam('logOut', [a[0] + s * 0.5, a[1], a[2]], [b[0] + s * 0.5, b[1], b[2]], [0.12, 0.2]); for (let i = 0; i <= 14; i++) { const p = mix3(a, b, i / 14); A.box('logOut', [1.15, 0.07, 0.14], [p[0], p[1] - 0.1, p[2]], { rot: [0.35, 0, 0], solid: false }); }
      for (const s of [-1, 1]) A.bar('steelOut', [a[0] + s * 0.42, a[1] + 0.12, a[2]], [b[0] + s * 0.42, b[1] + 0.12, b[2]], 0.02, 5); A.run('ironBlack', [[a[0], a[1] + 0.05, a[2]], [b[0], b[1] + 0.05, b[2]]], 0.025, 5); for (let i = 1; i < 12; i++) { const p = mix3(a, b, i / 12); A.box('ironBlack', [0.3, 0.12, 0.05], [p[0], p[1] + 0.1, p[2]], { rot: [0.35, 0, 0], solid: false }); }
      for (const t of [0.32, 0.68]) { const p = mix3(a, b, t); block(p[0], p[1] + 0.42, p[2], Math.PI / 2 * 0, 0.355); }
      for (const t of [0.35, 0.7, 1]) { const p = mix3(a, b, t); for (const s of [-1, 1]) A.rod('logOut', [p[0] + s * 0.75, -0.05, p[2]], [p[0] + s * 0.5, p[1] - 0.1, p[2]], 0.08, 8); if (t > 0.5) A.beam('logOut', [p[0] - 0.7, 0.4, p[2]], [p[0] + 0.55, p[1] - 0.3, p[2]], [0.04, 0.12], { solid: false }); }
      A.box('logOut', [2.4, 0.1, 1.6], [3.2, 2.45, -4.4]); for (const s of [-1, 1]) A.rod('logOut', [3.2 + s * 1.1, -0.05, -5.1], [3.2 + s * 1.1, 2.4, -5.1], 0.09, 8); block(2.6, 2.82, -4.4, 0.2); block(3.7, 2.82, -4.5, 1.4);
      A.within([b[0], b[1] + 0.1, b[2] - 0.1], () => wheel(A, 'ironRed', 0.4, { rim: 0.07, spokes: 6, hub: 0.08, thick: 0.1 }), [0, Math.PI / 2, 0]); A.icicles([2.1, 2.4, -3.62], [4.3, 2.4, -3.62], { len: 0.6, per: 5, seed: 8 });
    });
    // Tools left standing: long saws, pike poles, a plough for scoring the ice, a sledge with its load.
    for (const [px, pz, k] of [[-1.7, -3.6, 0.12], [-1.95, -3.2, -0.08]]) { A.beam('steelOut', [px, 0.1, pz], [px + k, 1.35, pz + 0.05], [0.13, 0.006], { solid: false }); A.bar('logOut', [px + k - 0.2, 1.42, pz + 0.05], [px + k + 0.2, 1.42, pz + 0.05], 0.018, 6); }
    for (let i = 0; i < 4; i++) A.bar('logOut', [-2.75 + i * 0.05, 0.02, -2.0 + i * 0.35], [-3.02, 2.6 + i * 0.12, -1.8 + i * 0.4], 0.016, 5);
    A.lamp(0.2, 3.6, 2.32, { s: 1.4, intensity: 12, distance: 15 }); A.bar('steelOut', [0.2, 3.8, 2.02], [0.2, 3.78, 2.32], 0.01, 4);
  });
}

/** An iceboat: a narrow hull on a plank with three steel runners, mast raked aft, its sail half down and stiff with frost. */
function iceboat(A, x, z, yaw) {
  A.at(x, 0, z, yaw, () => {
    const L = 3.6, sec = (t, k) => { const w = 0.42 * (1 - Math.abs(t) ** 2.6), a = k * TAU; return [Math.cos(a) * w, 0.62 + Math.sin(a) * 0.2 * (1 - Math.abs(t) ** 3), t * L]; };
    A.skin('boardWhite', 16, 20, (u, v) => sec(v * 2 - 1, -u), { solid: true }); for (const s of [-1, 1]) A.run('ironRed', Array.from({ length: 17 }, (_, i) => { const t = i / 8 - 1, w = 0.43 * (1 - Math.abs(t) ** 2.6); return [s * w, 0.63, t * L]; }), 0.02, 5);
    A.box('ironBlack', [0.5, 0.05, 1.1], [0, 0.82, -1.7], { c: 0.02, solid: false }); A.snow(-0.24, 0.24, -2.2, -1.2, 0.83, 0.1, { step: 0.14 });
    A.tube('logOut', [[-2.4, 0.42, 0.5], [-1.2, 0.56, 0.5], [0, 0.6, 0.5], [1.2, 0.56, 0.5], [2.4, 0.42, 0.5]], 0.09, 8, 24, { solid: true });
    for (const [px, pz] of [[-2.35, 0.5], [2.35, 0.5], [0, -3.3]]) { A.box('logOut', [0.09, 0.3, 0.7], [px, 0.28, pz], { c: 0.02 }); A.slab('steelOut', [[-0.6, 0.06], [0.45, 0.06], [0.62, 0.17], [0.5, 0.2], [-0.6, 0.2]], 0.02, [px, -0.03, pz], { ry: -Math.PI / 2 }); }
    const mast = [0, 0.8, 0.9], head = [0, 7.2, 0.15]; A.rod('logOut', mast, head, 0.075, 9, { r2: 0.045 }); A.rod('logOut', [0, 1.35, 0.75], [0.35, 1.25, -2.9], 0.05, 8);
    for (const s of [-1, 1]) A.stay('steelOut', [s * 2.3, 0.5, 0.5], [0, 6.3, 0.25], 0.01); A.stay('steelOut', [0, 0.75, 3.4], [0, 6.3, 0.25], 0.01);
    A.skin('envelope', 14, 14, (u, v) => { const y = mix(1.4, 5.2, v), m = mix3(mast, head, (y - 0.8) / 6.4), foot = mix(3.5, 0.25, v), bel = 0.32 * Math.sin(Math.PI * u) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.1)), fold = 0.06 * Math.sin(v * 38) * Math.pow(1 - v, 2.5); return [bel + fold + 0.33 * u * (1 - v), y - 0.12 * u, m[2] - 0.08 - foot * u]; });
    for (let i = 0; i < 9; i++) { const y = 1.5 + i * 0.45, m = mix3(mast, head, (y - 0.8) / 6.4); A.ring('rope', m[0], y, m[2], 0.1, 0.012, { n: 10 }); } A.skin('ironRed', 6, 3, (u, v) => [0.02 + 0.07 * Math.sin(u * 6) * u, 7.15 - v * 0.24 * (1 - u) - 0.1 * u, 0.1 - u * 0.7]);
    A.drift(0, 0.4, 0.3, 2.3, 0.35, 5, 18); A.icicles([-2.2, 0.38, 0.5], [2.2, 0.38, 0.5], { len: 0.28, per: 5, seed: 3 });
  });
}

/** The arch: a berg's last standing piece, undercut and holed by the sun and the wind, set in the lake. */
function arch(A, x, z, yaw) {
  const g = solid([-7.5, -0.6, -4], [7.5, 9.6, 4], 0.3, (px, py, pz) => {
    const legA = Math.hypot(px + 4.3 - 0.13 * py, pz * 1.05 + 0.3) - mix(2.0, 1.25, Math.min(1, py / 6)), legB = Math.hypot(px - 4.0 + 0.2 * py, pz + 0.25 * Math.sin(py * 0.5)) - mix(2.4, 1.0, Math.min(1, py / 6));
    const R = Math.hypot((px + 0.2) / 4.4, (py - 3.2) / 3.4), span = Math.max(Math.abs(R - 1) * 3.6 - 1.15 + 0.2 * Math.sin(px), Math.abs(pz + 0.2) - 1.5 + 0.09 * Math.abs(px), 2.6 - py);
    const spire = Math.hypot(px + 3.4, pz + 0.3) - Math.max(0.05, (9.3 - py) * 0.24), body = melt(melt(legA, legB, 1.2), melt(span, spire, 1.0), 1.4), foot = Math.hypot(px / 1.0, pz * 1.2) > 9 ? 9 : py - 0.45 + 0.12 * (Math.abs(Math.abs(px) - 4.2) + Math.abs(pz));
    return melt(body, Math.max(foot, Math.abs(Math.abs(px) - 4.2) - 3), 0.8) + n3(px * 0.42, py * 0.42, pz * 0.42, 51) * 1.0 + n3(px * 1.3, py * 0.75, pz * 1.3, 57) * 0.24;
  });
  A.at(x, 0, z, yaw, () => {
    A.geo('faceIce', g, null, { solid: false });
    for (const s of [-1, 1]) A.boxes.push(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...A.world([s * 4.2, 2, 0])), new THREE.Vector3(2, 4, 2)));
    const r = rng(33); for (let i = 0; i < 26; i++) { const px = -2.2 + r() * 4.6, top = 3.2 + 3.4 * Math.sqrt(Math.max(0, 1 - ((px + 0.2) / 4.4) ** 2)) - 1.0; A.cyl('icicle', 0.035 + r() * 0.05, 0.004, 0.5 + r() * r() * 2.0, 6, [px, top - 0.2, -0.9 + r() * 1.5], { open: true, solid: false }); }
    for (let i = 0; i < 34; i++) { const a = r() * TAU, q = 3.2 + r() * 4.6, s = 0.3 + r() * r() * 1.3; A.floe([s, s * 0.6, s * 0.8], [Math.cos(a) * q * 1.25, s * 0.16, Math.sin(a) * q * 0.7], [(r() - 0.5) * 0.8, r() * 6, (r() - 0.5) * 0.8], 2200 + i); }
  });
}

/** Meltwater that ran over the rock at the snout's west foot and froze as it ran: three steps, each hung with a curtain of tapering pillars that stand on the step below. */
function frozenFall(A, x, z, top) {
  const r = rng(717), hung = [];
  // Each step: its height, how far out it stands, half its width.
  const steps = [[top, -0.9, 4.1], [top * 0.64, 0.2, 5.2], [top * 0.33, 1.2, 6.0]];
  steps.forEach(([y, out, half], k) => {
    const drop = y - (steps[k + 1]?.[0] ?? 0);
    for (let px = -half + 0.3; px < half - 0.2; px += 0.42 + r() * 0.62) {
      const big = r(), edge = 1 - 0.35 * Math.abs(px / half);
      hung.push([px, out + 0.35 + r() * 0.45, y - r() * 0.5 - 0.7 * Math.abs(px / half), 0.2 + big * big * 0.42, drop * (big > 0.45 ? 1.25 : 0.35 + r() * 0.55) * edge, big > 0.45]);
    }
  });
  const g = solid([-7.6, -0.5, -2.8], [7.6, top + 1.2, 3.8], 0.2, (px, py, pz) => {
    let d = 9;
    for (const [y, out, half] of steps) d = Math.min(d, Math.max(pz - out - 0.18 * Math.sin(px * 2.3 + y), -pz - 2.4, Math.abs(px) - half, py - y + 0.05 * px * px / half + 0.3 * n3(px * 0.9, y, pz * 0.9, 63)));
    for (const [cx, cz, y, cr, len, stands] of hung) {
      const u = (y - py) / len; if (u < -0.25 || u > 1.15) continue;
      const dx = px - cx - 0.1 * Math.sin(py * 1.7 + cx * 9), dz = pz - cz; if (Math.abs(dx) > 1.5 || Math.abs(dz) > 1.5) continue;
      // A free pillar runs to a point; one that has reached the step below is waisted and splays at its foot.
      const w = cr * (stands ? 1.05 - 0.75 * u + 0.75 * u * u : 1.05 * Math.sqrt(Math.max(0, 1 - u)));
      d = melt(d, Math.max(Math.hypot(dx, dz) - w - 0.035 * Math.sin(py * 9 + cx * 4), u * len - len, -u * len - 0.25), 0.2);
    }
    const skirt = Math.max(Math.hypot(px / 7.2, (pz - 0.4) / 3.1) * 3 - 3 + py * 2.2, -py - 0.4);
    return melt(d, skirt, 0.5) + n3(px * 2.1, py * 0.6, pz * 2.1, 61) * 0.13;
  });
  A.at(x, 0, z, 0.6, () => {
    A.geo('faceIce', g, null, { solid: false }); A.boxes.push(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x, top / 2, z - 1), new THREE.Vector3(8, top * 0.8, 1)));
    // Small clear icicles along each step's lip.
    for (const [y, out, half] of steps) for (let i = 0; i < 30; i++) { const px = (r() * 2 - 1) * (half - 0.5), h = 0.35 + r() * r() * 1.5, y0 = y - 0.35 - 0.05 * px * px / half; A.cyl('icicle', 0.025 + h * 0.03, 0.004, h, 6, [px, y0 - h / 2, out + 0.05 + r() * 0.3], { open: true, solid: false }); }
  });
}

/** A stranded berg: two worn pinnacles on one foot, tilted since it last floated, the old waterlines still cut round it as sloping grooves. */
function berg(A, x, z, yaw) {
  const c = Math.cos(0.2), s0 = Math.sin(0.2);
  const g = solid([-6.6, -0.6, -4.6], [6.6, 8.8, 4.6], 0.3, (px, py, pz) => {
    const qx = px * c + py * s0, qy = -px * s0 + py * c, a = Math.hypot(qx + 1.9, pz * 1.15) - Math.max(0.05, (8.6 - qy) * 0.4), b = Math.hypot((qx - 2.6) * 0.9, pz + 0.7) - Math.max(0.05, (5.6 - qy) * 0.47);
    const cave = Math.hypot((px - 0.6) / 1.2, (py - 0.6) / 1.7, (pz - 3.0) / 2.6) - 1, line = 0.16 * Math.pow(Math.max(0, Math.sin(qy * 5.2)), 6) + 0.3 * Math.exp(-(((qy - 1.5) / 0.35) ** 2));
    const d = melt(a, b, 1.3) + line + n3(px * 0.5, py * 0.5, pz * 0.5, 71) * 0.95 + n3(px * 1.5, py * 1.5, pz * 1.5, 73) * 0.16;
    return Math.max(d, -melt(cave, 9, 0.4) * 1.1);
  });
  const r = rng(77);
  A.at(x, 0, z, yaw, () => {
    A.geo('faceIce', g, null, { solid: false }); A.boxes.push(new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(x, 1.8, z), new THREE.Vector3(4, 3.4, 3)));
    for (let i = 0; i < 30; i++) { const a = r() * TAU, q = 4.4 + r() * 3.4, s = 0.25 + r() * r() * 1.2; A.floe([s, s * 0.6, s * 0.8], [Math.cos(a) * q, s * 0.15, Math.sin(a) * q * 0.75], [(r() - 0.5) * 0.7, r() * 6, (r() - 0.5) * 0.7], 2400 + i); }
    A.bank([-5.6, 0, -3.2], [5.6, 0, -3.2], 2.2, 1.3, -1, 63);
  });
}

export function buildLake(w) {
  const A = new Works(w, 'lanternfall-ice-harvest', { cell: 1000 }), B = new Works(w, 'lanternfall-iceboat', { cell: 1000 }), C = new Works(w, 'lanternfall-ice-arch', { cell: 1000 }), D = new Works(w, 'lanternfall-frozen-fall', { cell: 1000, sink: false }), E = new Works(w, 'lanternfall-stranded-berg', { cell: 1000 });
  harvest(A, 4.1, 15.2, 0.04); iceboat(B, -9.4, 18.6, 0.5); arch(C, -15.5, -4.5, 0.25); frozenFall(D, -35.4, -12.2, 9.5); berg(E, 16.5, -7.2, -0.35);
  return { groups: [A.done(), B.done(), C.done(), D.done(), E.done()] };
}
