/**
 * kettle/ion-rooms.js — The hosts of the four optional benches: the flame room, the analysis room, the metal store, the gas room. Built as the rest are
 * (`stations.js` has the frame and the rules); glass, joinery and small metalwork are `labware.js`'s, the drums, casks and crates are scans.
 */

import * as THREE from 'three';
import { TINT } from './gear.js';
import { start, finish, rack, bottle, carboy, chain, fumeCupboard, sinkBench } from './bay-parts.js';

const H = Math.PI / 2, TAU = Math.PI * 2, T = 0.93;

/** A stone-topped run of cupboards along the back wall from x0 to x1, its tiled back, and its collider. */
function backBench(h, x0, x1, { seed = 5, d = 0.64 } = {}) {
  const { L, M, S, room } = h, zb = room.z0 + 0.02;
  L.cupboards(x0, x1, zb, { d, stone: M.stone });
  L.slab(S.bisque, x1 - x0, 0.36, 0.008, (x0 + x1) / 2, T + 0.18, zb - 0.012, 0); L.tiles(M.tile, x0, x1, T, T + 0.3, zb - 0.008, { seed }); L.board(x1 - x0, 0.03, 0.03, (x0 + x1) / 2, T + 0.317, zb + 0.004, { grain: 'x' });
  h.solid((x0 + x1) / 2, zb + d / 2 + 0.02, (x1 - x0) / 2 + 0.03, d / 2 + 0.04);
  return zb + 0.33;
}
/** Two shelves of bottles on the back wall between a and b, taller below. */
function bottles(h, a, b, seed = 1) {
  const { G, L, F, M, room } = h, zb = room.z0 + 0.01;
  for (const [y, s] of [[1.72, 0.3], [2.16, 0.26]]) {
    L.shelf(a, b, y, zb, 0.23); const rnd = G.rand(y * 100 + seed * 37);
    for (let x = a + 0.12; x < b - 0.08; x += 0.15 + rnd() * 0.06) if (rnd() > 0.13) bottle({ ...h, L: F }, x, y, zb + 0.1 + rnd() * 0.05, s * (0.72 + rnd() * 0.3), rnd() < 0.42 ? M.glassDark : rnd() < 0.66 ? M.glass : M.paint2);
  }
}
/** `n` broken lumps of `mat` lying within rx by rz of (x, z), the pile's top in the middle at y + `up`. */
function lumps(h, mat, x, y, z, rx, rz, n, s, { up = 0.1, seed = 1, flat = 0.7 } = {}) {
  const rnd = h.G.rand(seed * 131 + 7), { L } = h;
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, r = Math.sqrt(rnd()), q = s * (0.55 + rnd() * 0.75), g = new THREE.IcosahedronGeometry(q, 1), p = g.attributes.position, k = [rnd() * 9, rnd() * 9, rnd() * 9], w = 0.75 + rnd() * 0.6;
    for (let j = 0; j < p.count; j++) { const X = p.getX(j) / q, Y = p.getY(j) / q, Z = p.getZ(j) / q, f = 1 + 0.16 * Math.sin(X * 3.1 + k[0]) * Math.cos(Z * 2.7 + k[1]) + 0.1 * Math.sin(Y * 5.3 + k[2]); p.setXYZ(j, X * q * f * w, Y * q * f * flat, Z * q * f); }
    g.computeVertexNormals(); g.setIndex([...Array(p.count).keys()]);
    L.add(mat, g, x + Math.cos(a) * r * rx, y + q * flat * 0.5 + up * (1 - r), z + Math.sin(a) * r * rz, rnd() * 0.6, rnd() * 6, rnd() * 0.5);
  }
}
/** Lathe turnings: bright curls sprung loose in a pile. */
function curls(h, mat, x, y, z, rx, rz, n, { seed = 1, up = 0.1 } = {}) {
  const rnd = h.G.rand(seed * 71 + 3), { L } = h;
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, r = Math.sqrt(rnd()), R = 0.014 + rnd() * 0.022, turns = 1.5 + rnd() * 2.5, len = 0.05 + rnd() * 0.09, pts = [];
    for (let j = 0; j <= 20; j++) { const t = j / 20, b = t * turns * TAU; pts.push([Math.cos(b) * R * (1 - t * 0.3), Math.sin(b) * R * (1 - t * 0.3), (t - 0.5) * len]); }
    L.at(x + Math.cos(a) * r * rx, y + 0.015 + up * (1 - r) * (0.6 + rnd() * 0.5), z + Math.sin(a) * r * rz, { rot: [(rnd() - 0.5) * 1.2, rnd() * 6, (rnd() - 0.5) * 1.2] }, () => L.bent(mat, pts, 0.0022, 4, 40));
  }
}
/** A wooden stool at a bench, tucked where somebody left it. */
const stool = (h, x, z, ry) => { h.G.piece(h.g, 'stool', x, 0, z, { ry }); h.round(x, z, 0.25); };
/** A heavy slab on two brick piers against the right wall (`side` 1) or the left (-1), 0.74 deep, its middle at z: what must not shake stands on it. Gives back its middle's x. */
function pier(h, side, z, len) {
  const { k, L, M, g, room } = h, x = side > 0 ? room.x1 - 0.5 : room.x0 + 0.5;
  for (const s of [-1, 1]) k.box(g, [0.58, 0.8, 0.28], M.firebrickWall, [x, 0.4, z + s * (len / 2 - 0.27)]);
  L.slab(M.stone, 0.74, 0.08, len, x, 0.84, z, 0.014); h.solid(x, z, 0.42, len / 2 + 0.03);
  return x;
}

/** Places a piece on a wall: `side` 'x0', 'x1', 'z0' or 'z1', `at` along it. Inside, +x runs along the wall, +z out into the room, and the wall's face is z = 0. */
function onWall(h, side, at, fn) {
  const { L, room } = h, [x, z, ry] = { x0: [room.x0, at, H], x1: [room.x1, at, -H], z0: [at, room.z0, 0], z1: [at, room.z1, Math.PI] }[side];
  L.at(x, 0, z, { ry }, fn);
}
/** A cast-iron radiator of `n` columns under a wall, its valve and its two pipes up from the floor. */
function radiator(h, side, at, n = 9) {
  const { L, M, S, room } = h, step = 0.064, W = n * step;
  onWall(h, side, at, () => {
    for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * step; for (const z of [0.1, 0.17, 0.24]) L.rod(M.paintCream, [x, 0.14, z], [x, 0.7, z], 0.021, 8); for (const y of [0.13, 0.71]) L.slab(M.paintCream, 0.056, 0.07, 0.2, x, y, 0.17, 0.024); }
    for (const y of [0.13, 0.71]) L.rod(M.paintCream, [-W / 2, y, 0.17], [W / 2, y, 0.17], 0.02, 8); for (const x of [-W / 2 + 0.03, W / 2 - 0.03]) L.slab(M.paintCream, 0.03, 0.12, 0.15, x, 0.06, 0.17, 0.01);
    for (const s of [-1, 1]) { L.bent(M.darkIron, [[s * W / 2, 0.13, 0.17], [s * (W / 2 + 0.07), 0.13, 0.17], [s * (W / 2 + 0.1), 0.1, 0.17], [s * (W / 2 + 0.1), 0.0, 0.17]], 0.014, 8, 14); L.lathe(M.darkIron, L.soft([[0, 0], [0.032, 0], [0.032, 0.008], [0.015, 0.012]], 0.002), s * (W / 2 + 0.1), 0, 0.17, { n: 14 }); }
    L.lathe(S.brass, L.soft([[0.02, 0], [0.02, 0.05], [0.01, 0.056], [0.01, 0.075]], 0.003), W / 2 + 0.07, 0.1, 0.17, { n: 14 }); L.lathe(M.rubber, L.soft([[0, 0], [0.027, 0], [0.031, 0.007], [0.027, 0.016], [0, 0.018]], 0.003), W / 2 + 0.07, 0.175, 0.17, { n: 16 });
  });
  const [x, z] = side[0] === 'x' ? [room[side] + (side === 'x0' ? 0.16 : -0.16), at] : [at, room[side] + (side === 'z0' ? 0.16 : -0.16)];
  side[0] === 'x' ? h.solid(x, z, 0.16, W / 2 + 0.12) : h.solid(x, z, W / 2 + 0.12, 0.16);
}
/** Conduit in saddles along a wall from a to b at height `y`, with drops at each of `drops` to an iron switch. */
function conduit(h, side, a, b, y, drops = []) {
  const { L, M, S } = h, s = side === 'x0' || side === 'z1' ? -1 : 1, run = (n, q) => { const z = 0.03, yy = y + n * 0.055; L.rod(q, [0, yy, z], [(b - a) * s, yy, z], 0.011, 7); };
  onWall(h, side, a, () => {
    run(0, M.darkIron); run(1, M.darkIron); L.rod(M.lag, [0, y + 0.17, 0.05], [(b - a) * s, y + 0.17, 0.05], 0.034, 10);
    for (let d = 0.35; d < b - a; d += 1.15) { L.slab(S.iron, 0.03, 0.27, 0.01, d * s, y + 0.07, 0.008, 0.002); for (const n of [0, 1]) L.slab(S.iron, 0.024, 0.03, 0.032, d * s, y + n * 0.055, 0.028, 0.006); L.slab(S.iron, 0.03, 0.078, 0.086, d * s, y + 0.17, 0.05, 0.014); }
    for (const d of drops) {
      const x = (d - a) * s; L.slab(S.iron, 0.07, 0.07, 0.05, x, y, 0.03, 0.008); L.rod(M.darkIron, [x, 1.5, 0.03], [x, y, 0.03], 0.011, 7); L.slab(M.darkIron, 0.13, 0.19, 0.075, x, 1.42, 0.04, 0.012);
      L.slab(S.iron, 0.07, 0.11, 0.012, x, 1.42, 0.083, 0.003); L.lathe(S.brass, L.soft([[0.013, 0], [0.013, 0.008], [0.008, 0.012]], 0.001), x, 1.42, 0.088, { n: 12, rot: [H, 0, 0] }); L.rod(S.brass, [x, 1.42, 0.09], [x, 1.438, 0.118], 0.006, 8);
      for (const q of [-1, 1]) for (const r of [-1, 1]) L.lathe(S.brass, [[0.006, 0], [0.005, 0.003], [0, 0.004]], x + q * 0.05, 1.42 + r * 0.08, 0.077, { n: 8, rot: [H, 0, 0] });
    }
  });
}
/** A board of iron hooks with aprons, a coat and gauntlets on it. */
function pegs(h, side, at, n, what) {
  const { L, M, S } = h, step = 0.34, W = n * step + 0.06;
  onWall(h, side, at, () => {
    L.board(W, 0.11, 0.024, 0, 1.78, 0.013, { grain: 'x', c: 0.005 });
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * step, k = what[i % what.length]; L.slab(S.iron, 0.024, 0.07, 0.006, x, 1.78, 0.028, 0.002); L.bent(S.iron, [[x, 1.77, 0.03], [x, 1.745, 0.06], [x, 1.75, 0.09], [x, 1.785, 0.097]], 0.005, 7, 12); if (!k) continue;
      if (k === 'gloves') { for (const q of [-1, 1]) { L.lathe(M.rubber, L.soft([[0.03, 0], [0.045, -0.02], [0.036, -0.14], [0.03, -0.2], [0.043, -0.27], [0.036, -0.35], [0, -0.37]].reverse(), 0.01), x + q * 0.042, 1.72, 0.06 + q * 0.006, { n: 14, rot: [0, 0, q * 0.06] }); L.lathe(M.rubber, [[0, -0.07], [0.012, -0.06], [0.014, 0], [0, 0.01]], x + q * 0.08, 1.5, 0.06, { n: 9, rot: [0, 0, q * 0.5] }); } }
      else L.at(x, 1.775, 0.072, () => L.hung(k === 'coat' ? M.coatCloth : k === 'rubber' ? M.apron : M.cloth, 0.3, k === 'coat' ? 1.05 : 0.86, 0.1, i * 3 + n));
    }
  });
}
/** A round wall clock in a turned case, stopped. */
function clock(h, side, at, y) {
  const { L, S } = h;
  onWall(h, side, at, () => L.at(0, y, 0.05, () => { L.lathe(h.M.joinery, L.soft([[0, -0.05], [0.2, -0.05], [0.215, -0.02], [0.2, 0.015], [0.172, 0.02], [0.17, 0.0]], 0.008), 0, 0, 0, { n: 40, rot: [H, 0, 0] }); L.lathe(S.sheet, [[0.172, 0.0], [0, 0.0005]], 0, 0, 0, { n: 34, rot: [H, 0, 0] });
    for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, l = i % 5 ? 0.008 : 0.026; L.slab(S.ink, i % 5 ? 0.0016 : 0.005, l, 0.0006, Math.sin(a) * (0.155 - l / 2), Math.cos(a) * (0.155 - l / 2), 0.0012, 0, [0, 0, -a]); }
    for (const [a, l, w] of [[2.35, 0.13, 0.005], [5.1, 0.088, 0.008]]) L.slab(S.ink, w, l, 0.001, Math.sin(a) * l * 0.4, Math.cos(a) * l * 0.4, 0.004 + w * 0.3, 0.0004, [0, 0, -a]); L.lathe(S.brass, [[0.007, 0], [0.006, 0.008], [0, 0.009]], 0, 0, 0.002, { n: 12, rot: [H, 0, 0] }); }));
}
/** Long-handled iron hung on a rail: tongs, a rake, a skimmer, a ladle, a hoe; as `kinds` says. */
function hungIron(h, side, at, kinds) {
  const { L, M, S } = h, step = 0.3, W = kinds.length * step + 0.1;
  onWall(h, side, at, () => {
    L.slab(M.darkSteel, W, 0.05, 0.012, 0, 1.95, 0.05, 0.003); for (const q of [-1, 1]) L.slab(M.darkSteel, 0.04, 0.06, 0.05, q * (W / 2 - 0.08), 1.95, 0.025, 0.004);
    kinds.forEach((kind, i) => {
      const x = (i - (kinds.length - 1) / 2) * step, y = 1.95, z = 0.085; L.bent(S.iron, [[x, y + 0.02, 0.05], [x, y - 0.01, 0.075], [x, y - 0.01, 0.1], [x, y + 0.02, 0.108]], 0.006, 7, 10);
      if (kind === 'tongs') { for (const s of [-1, 1]) L.bent(M.darkIron, [[x + s * 0.02, y, z], [x + s * 0.035, y - 0.5, z], [x + s * 0.006, y - 0.86, z + s * 0.006], [x - s * 0.06, y - 0.98, z], [x - s * 0.055, y - 1.1, z], [x - s * 0.012, y - 1.18, z]], 0.0085, 8, 34); L.lathe(S.iron, [[0.016, 0], [0.013, 0.01], [0, 0.011]], x, y - 0.86, z + 0.013, { n: 10, rot: [H, 0, 0] }); return; }
      L.rod(M.darkIron, [x, y + 0.0, z], [x, y - 1.28, z], 0.0095, 9); L.ring(M.darkIron, 0.026, 0.008, x, y + 0.022, z, [0, 0, 0], TAU, 16);
      if (kind === 'ladle') { L.lathe(M.darkIron, L.soft([[0, 0.006], [0.05, 0.0], [0.082, 0.03], [0.096, 0.095], [0.1, 0.097], [0.1, 0.103], [0.09, 0.1], [0.075, 0.035], [0, 0.014]], 0.008), x, y - 1.37, z + 0.06, { n: 24 }); }
      else if (kind === 'skimmer') { L.lathe(M.darkIron, L.soft([[0, 0], [0.085, 0.004], [0.1, 0.02], [0.095, 0.021], [0.08, 0.01], [0, 0.006]], 0.003), x, y - 1.38, z, { n: 26, rot: [H, 0, 0] }); for (let j = 0; j < 12; j++) L.lathe(S.ink, [[0.006, 0], [0, 0.0005]], x + Math.cos(j * 2.4) * 0.016 * Math.sqrt(j + 1), y - 1.38 + Math.sin(j * 2.4) * 0.016 * Math.sqrt(j + 1), z + 0.0078, { n: 8, rot: [H, 0, 0] }); }
      else { L.slab(M.darkIron, 0.24, 0.05, 0.012, x, y - 1.3, z, 0.003); if (kind === 'rake') for (let j = 0; j < 6; j++) L.bent(M.darkIron, [[x - 0.105 + j * 0.042, y - 1.3, z], [x - 0.105 + j * 0.042, y - 1.34, z + 0.005], [x - 0.105 + j * 0.042, y - 1.39, z + 0.03]], 0.006, 6, 8); }
    });
  });
}
/** Two shelves of ledgers, cloth-backed, some leaning, `W` wide at breast height and over. */
function ledgers(h, side, at, W) {
  const { G, L, M, S } = h, spines = [M.joinery, S.gum, M.apron, S.cork, M.coatCloth, M.paintGreen];
  onWall(h, side, at, () => {
    for (const y of [1.5, 1.9]) {
      L.board(W, 0.026, 0.26, 0, y - 0.013, 0.135, { grain: 'x' }); for (const q of [-1, 1]) { L.slab(S.iron, 0.02, 0.2, 0.008, q * (W / 2 - 0.2), y - 0.12, 0.006, 0.002); L.bent(S.iron, [[q * (W / 2 - 0.2), y - 0.2, 0.01], [q * (W / 2 - 0.2), y - 0.14, 0.12], [q * (W / 2 - 0.2), y - 0.03, 0.22]], 0.006, 6, 12); }
      const rnd = G.rand(Math.round(y * 100) + 9); for (let x = -W / 2 + 0.06; x < W / 2 - 0.08;) { const w = 0.03 + rnd() * 0.032, t = 0.25 + rnd() * 0.06, of = spines[Math.floor(rnd() * 6)], lean = rnd() < 0.1 ? 0.16 : 0; if (rnd() < 0.09) { x += 0.13; continue; }
        L.at(x + w / 2 + lean * 0.12, y + lean * w * 0.5, 0.13, { rot: [0, 0, -lean] }, () => { for (const q of [-1, 1]) L.slab(of, 0.003, t, 0.19, q * (w / 2 - 0.0015), t / 2, 0, 0.001); L.slab(S.paper, w - 0.007, t - 0.012, 0.178, 0, t / 2, -0.004, 0); L.slab(of, w, t, 0.006, 0, t / 2, 0.094, 0.0025); L.slab(S.paper, w * 0.72, 0.045, 0.0006, 0, t * 0.72, 0.0974, 0); for (const r of [0.2, 0.5, 0.9]) L.slab(of, w + 0.002, 0.005, 0.003, 0, t * r, 0.0975, 0.001); });
        x += w + 0.002 + lean * 0.3; }
    }
  });
}
/** Soot on a wall or a floor: one stain over another, each larger, so that it fades out. */
const soot = (h, r, seed, opts) => { for (let i = 0; i < 9; i++) h.L.spill(h.M.scorch, r * (0.35 + i * 0.1), seed + i, { drops: 0, ...opts }); };

/* ----------------------------------------------------------------------- 11 */

/**
 * THE FLAME ROOM. Salts are held in a flame here and the light is looked at through a prism. A row of burners stands on the long bench, each with its salt and
 * its wire; solutions of the colored ions stand in tall glasses where the day comes through them. The spectroscope has a pier of its own by the left
 * wall, and the salts are kept down the right.
 */
export function buildFlameRoom(w) {
  const h = start(w, 'site-12', 'flame-room');
  const { G, L, F, M, S, g, room } = h;
  const bz = backBench(h, -4.9, 4.9, { seed: 7 });
  bottles(h, -3.45, -1.05, 2); bottles(h, 1.05, 3.45, 3);

  // The burners: a rubber hose each to the gas main along the back of the bench, a dish of salt beside it, the wire in its glass handle across the dish.
  const salts = [S.white, S.blueSalt, S.yellow, S.rust, S.white, S.green], main = bz - 0.235;
  L.rod(S.brass, [-4.6, T + 0.05, main], [4.5, T + 0.05, main], 0.011, 12); for (const x of [-4.6, 4.5]) L.lathe(S.brass, L.soft([[0, 0], [0.016, 0], [0.016, 0.02], [0, 0.022]], 0.003), x, T + 0.05, main, { n: 12, rot: [0, 0, x > 0 ? -H : H] });
  for (let x = -4.4; x < 4.5; x += 1.1) { L.slab(S.iron, 0.02, 0.05, 0.03, x, T + 0.025, main, 0.003); L.slab(S.iron, 0.03, 0.006, 0.05, x, T + 0.065, main, 0.002); }
  salts.forEach((of, i) => {
    const x = -4.2 + i * 0.62 + (i > 2 ? 4.55 : 0), z = bz + 0.02 + (i % 2) * 0.03;
    L.lathe(S.brass, L.soft([[0.007, 0], [0.007, 0.03], [0.011, 0.032], [0.011, 0.05], [0.006, 0.055], [0.006, 0.075]], 0.001), x - 0.1, T + 0.05, main, { n: 10, rot: [H, 0, 0] }); L.slab(S.brass, 0.026, 0.005, 0.008, x - 0.1, T + 0.063, main + 0.04, 0.001);
    L.at(x, T, z, () => L.bunsen({ h: 0.17, hose: [[-0.035, 0.016, -0.06], [-0.1, 0.011, -0.1], [-0.12, 0.02, -0.16], [-0.1, 0.05, main + 0.078 - z]] }));
    L.at(x + 0.17, T, z + 0.03, () => L.basin(0.05, { of, level: 0.75 }));
    L.at(x + 0.13, T, z + 0.17, { ry: 0.3 + i * 0.37 }, () => { L.rod(S.glass, [-0.08, 0.005, 0], [0.05, 0.005, 0], 0.0042, 9); L.rod(S.nickel, [0.05, 0.005, 0], [0.105, 0.006, 0], 0.0007, 5); L.ring(S.nickel, 0.0032, 0.0007, 0.108, 0.006, 0, [H, 0, 0], TAU, 10); });
  });
  for (const [x, z, r, s] of [[-3.3, 0.2, 0.05, 3], [-2.2, 0.24, 0.03, 9], [3.1, 0.2, 0.06, 5]]) L.at(x, T + 0.0012, bz + z, () => L.spill(s % 2 ? M.spillBlue : M.spillDark, r, s));

  // The colored solutions, on a stepped stand before the middle window, where the light comes through them.
  L.board(1.62, 0.1, 0.13, 0, T + 0.05, bz - 0.12, { grain: 'x', c: 0.006 }); L.board(1.62, 0.02, 0.14, 0, T + 0.108, bz - 0.12, { grain: 'x', c: 0.004 });
  [[M.solYellow, 0.62], [M.solGreen, 0.74], [S.blue, 0.68], [M.solPink, 0.56], [S.water, 0.7], [M.solPurple, 0.6]].forEach(([of, level], i) => L.at(-0.66 + i * 0.265, T + 0.118, bz - 0.12, () => L.cylinder(0.42, { of, level, r: 0.033 })));
  [[S.pale, 0.5], [M.solGreen, 0.35], [S.water, 0.55], [M.solPink, 0.4]].forEach(([of, level], i) => L.at(-0.52 + i * 0.34, T, bz + 0.1 + (i % 2) * 0.04, () => L.open(i % 2 ? 'conical' : 'beaker', 0.15, { of, level })));
  L.at(0.95, T, bz + 0.12, { ry: -0.25 }, () => L.notebook()); L.at(-1.15, T, bz + 0.14, { ry: 0.2 }, () => L.tubeRack(8, [S.blue, M.solGreen, M.solPink, M.solYellow, S.water, null, S.pale, S.water].map(of => (of ? { of, level: 0.42 } : {}))));
  L.at(1.35, T, bz - 0.1, () => L.washBottle());
  stool(h, 3.35, -1.95, 0.7);

  // THE SPECTROSCOPE, on a pier by the left wall: a divided brass circle on a cast tripod, the prism under its cap, the slit tube one side and the telescope the other.
  const px = pier(h, -1, 1.5, 1.9);
  L.at(px + 0.02, 0.88, 1.45, { ry: 0.35 }, () => {
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.4; L.bent(M.darkIron, [[Math.cos(a) * 0.025, 0.1, Math.sin(a) * 0.025], [Math.cos(a) * 0.07, 0.085, Math.sin(a) * 0.07], [Math.cos(a) * 0.13, 0.03, Math.sin(a) * 0.13], [Math.cos(a) * 0.165, 0.022, Math.sin(a) * 0.165]], 0.013, 9, 18); L.lathe(S.brass, L.soft([[0, 0], [0.013, 0], [0.013, 0.006], [0.005, 0.009], [0.005, 0.04], [0.012, 0.042], [0.012, 0.05], [0, 0.051]], 0.0015), Math.cos(a) * 0.165, 0, Math.sin(a) * 0.165, { n: 14 }); }
    L.lathe(M.darkIron, L.soft([[0.03, 0.06], [0.034, 0.1], [0.02, 0.13], [0.018, 0.2], [0.03, 0.215]], 0.006), 0, 0, 0, { n: 24 });
    L.lathe(S.brass, L.soft([[0, 0.212], [0.118, 0.212], [0.122, 0.217], [0.122, 0.224], [0.118, 0.229], [0.06, 0.229], [0.06, 0.236], [0, 0.236]], 0.0015), 0, 0, 0, { n: 48 });
    for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, l = i % 6 ? 0.006 : 0.011; L.slab(S.ink, l, 0.0005, 0.0007, Math.cos(a) * (0.116 - l / 2), 0.2294, Math.sin(a) * (0.116 - l / 2), 0, [0, -a, 0]); }
    L.lathe(M.darkIron, L.soft([[0, 0.236], [0.05, 0.236], [0.05, 0.3], [0.045, 0.306], [0.012, 0.31], [0.012, 0.32], [0, 0.322]], 0.003), 0, 0, 0, { n: 30 });
    const tube = (ang, slit) => L.at(0, 0.272, 0, { ry: ang }, () => {
      L.rod(S.brass, [0.045, 0, 0], [0.2, 0, 0], 0.0185, 24); L.rod(M.darkIron, [0.2, 0, 0], [0.25, 0, 0], 0.016, 20); for (const x of [0.06, 0.125, 0.196]) L.lathe(S.brass, L.soft([[0.0185, -0.004], [0.0225, -0.004], [0.0225, 0.004], [0.0185, 0.004]], 0.0012), x, 0, 0, { n: 24, rot: [0, 0, -H] });
      if (slit) { L.lathe(S.brass, L.soft([[0, 0], [0.027, 0], [0.027, 0.008], [0.016, 0.012], [0, 0.012]], 0.0015), 0.25, 0, 0, { n: 26, rot: [0, 0, -H] }); L.slab(S.ink, 0.0008, 0.013, 0.0018, 0.2626, 0, 0, 0); L.lathe(S.brass, [[0.003, 0], [0.003, 0.02], [0.007, 0.022], [0.007, 0.03], [0, 0.031]], 0.257, 0, 0.026, { n: 10, rot: [H, 0, 0] }); }
      else { L.lathe(M.darkIron, L.soft([[0.016, 0], [0.019, 0.004], [0.013, 0.03], [0.02, 0.042], [0.02, 0.046], [0.006, 0.04]], 0.0015), 0.25, 0, 0, { n: 24, rot: [0, 0, -H] }); L.lathe(S.brass, L.soft([[0, 0], [0.011, 0], [0.011, 0.006], [0.004, 0.008], [0.004, 0.022]], 0.001), 0.165, -0.02, 0, { n: 14, rot: [Math.PI, 0, 0] }); }
      L.slab(S.brass, 0.1, 0.008, 0.018, 0.075, -0.034, 0, 0.002); L.slab(S.brass, 0.012, 0.02, 0.014, 0.115, -0.022, 0, 0.002);
    });
    tube(-0.5, true); tube(2.05, false);
    L.at(0.33, 0, 0.19, () => { L.bunsen({ h: 0.2 }); }); L.at(0.27, 0, 0.35, { ry: 0.9 }, () => { L.stand(0.34, { w: 0.09, d: 0.13 }); L.clamp(0.25, 0.07, 0.004); });
  });
  L.at(px + 0.05, 0.881, 2.15, { ry: 1.45 }, () => L.papers(3)); L.at(px - 0.16, 0.88, 0.82, { ry: 0.6 }, () => { L.board(0.24, 0.07, 0.13, 0, 0.035, 0, { grain: 'x', c: 0.005 }); L.slab(S.brass, 0.016, 0.02, 0.004, 0, 0.05, 0.067, 0.001); });
  stool(h, px + 0.85, 1.75, 1.2);

  // The plates of spectra over it, framed: black strips, each with the few bright lines its metal gives.
  { const lines = [[S.rust, [0.2, 0.71]], [S.yellow, [0.52]], [S.rust, [0.13]], [S.green, [0.3, 0.38, 0.47, 0.56]], [S.blueSalt, [0.72, 0.8]]];
    L.at(room.x0 + 0.03, 0, 1.5, { ry: H }, () => { for (const [x, y, n] of [[-0.55, 2.0, 0], [0.55, 2.0, 2]]) { L.slab(S.paper, 0.92, 0.72, 0.006, x, y, 0.004, 0.001); for (const q of [-1, 1]) { L.board(1.0, 0.045, 0.026, x, y + q * 0.38, 0.016, { grain: 'x', c: 0.006 }); L.board(0.045, 0.72, 0.026, x + q * 0.478, y, 0.016, { grain: 'y', c: 0.006 }); } L.slab(S.glass, 0.9, 0.7, 0.002, x, y, 0.018, 0);
      for (let r = 0; r < 4; r++) { const Y = y + 0.24 - r * 0.16; L.slab(S.ink, 0.72, 0.08, 0.0012, x + 0.04, Y, 0.0078, 0); L.slab(S.ink, 0.05, 0.006, 0.0008, x - 0.38, Y, 0.0078, 0); const [of, at] = lines[(r + n) % 5]; for (const u of at) L.slab(of, 0.006, 0.078, 0.001, x - 0.3 + u * 0.68, Y, 0.0088, 0); } } }); }

  // THE SALTS, down the right wall: shelf over shelf of wide-mouthed bottles, each kind in its row; what is used most stands lowest.
  const jars = [];
  L.at(room.x1 - 0.02, 0, 1.2, { ry: -H }, () => {
    const W = 3.4; for (const x of [-W / 2, 0, W / 2]) L.board(0.035, 2.5, 0.3, x, 1.25, 0.16, { grain: 'y' }); L.board(W + 0.08, 0.04, 0.34, 0, 2.52, 0.17, { grain: 'x', c: 0.008 }); L.board(W, 0.12, 0.27, 0, 0.06, 0.15, { grain: 'x' });
    const kinds = [S.white, S.blueSalt, S.white, S.green, S.yellow, S.white, S.rust, S.white, S.black]; let n = 0;
    for (const [r, y] of [0.14, 0.62, 1.06, 1.46, 1.84, 2.18].entries()) for (const s of [-1, 1]) {
      L.board(W / 2 - 0.04, 0.024, 0.28, s * W / 4, y - 0.012, 0.16, { grain: 'x' }); const size = [0.34, 0.3, 0.27, 0.25, 0.23, 0.22][r], step = size * 0.5;
      for (let x = -W / 4 + 0.13; x < W / 4 - 0.1; x += step) { n++; if (n % 11 === 4) continue; const of = kinds[(n * 2 + r) % 9]; jars.push([s * W / 4 + x, y, 0.16 + ((n * 7) % 5 - 2) * 0.008, ((n * 13) % 7 - 3) * 0.05, { h: size, kind: n % 5 === 2 ? 'amber' : 'clear', powder: true, of, full: 0.35 + (n * 3 % 5) * 0.12, stop: n % 3 ? 'glass' : 'cork' }]); }
    }
  });
  F.at(room.x1 - 0.02, 0, 1.2, { ry: -H }, () => { for (const [x, y, z, ry, what] of jars) F.at(x, y, z, { ry }, () => F.bottle(what)); });
  h.solid(room.x1 - 0.18, 1.2, 0.2, 1.76);

  // By the front wall: the table where plates are measured, a chest under the charts, a cask of spirit, the cases the salts came in.
  const dz = room.z1 - 0.58; G.piece(g, 'desk', -2.2, 0, dz, { ry: Math.PI }); L.at(-2.5, 0.788, dz, { ry: Math.PI - 0.15 }, () => L.notebook()); L.at(-1.75, 0.789, dz + 0.05, { ry: 2.7 }, () => L.papers(5)); L.at(-2.95, 0.788, dz + 0.12, () => L.bottle({ h: 0.1, r: 0.036, kind: 'clear', of: S.black, full: 0.6, stop: 'cork', tag: false }));
  h.solid(-2.2, dz, 1.02, 0.5); stool(h, -2.3, dz - 0.95, 2.6);
  G.piece(g, 'cabinet', -4.15, 0, room.z1 - 0.26, { ry: Math.PI }); h.solid(-4.15, room.z1 - 0.26, 0.28, 0.24); bottle(h, -4.2, 1.12, room.z1 - 0.26, 0.28, M.glassDark); L.at(-4.0, 1.12, room.z1 - 0.3, () => L.open('round', 0.2));
  G.crates(g, room.x0 + 0.5, 0, room.z1 - 0.8, 2, { ry: H, seed: 9, scale: 0.85 }); h.solid(room.x0 + 0.5, room.z1 - 0.8, 0.34, 0.6);
  G.piece(g, 'cask', 6.1, 0, room.z1 - 0.7, { ry: 1.1, scale: 0.85 }); h.round(6.1, room.z1 - 0.7, 0.36); carboy(h, 6.15, 0, 6.5, 0.95); h.round(6.15, 6.5, 0.32);
  // The walls: steam heat, conduit, a clock, coats; the ledgers of every salt tried, over the writing table.
  radiator(h, 'x0', 4.35, 12); radiator(h, 'x1', 4.45, 11); conduit(h, 'x0', -2.0, 8.3, 3.0, [3.25]); conduit(h, 'x1', -3.0, 8.3, 3.0, [3.35]); conduit(h, 'z1', -6.7, 0.9, 3.0, [0.55]); pegs(h, 'x0', 5.75, 4, ['coat', 'cloth', null, 'coat']); clock(h, 'z1', -4.3, 2.35);
  ledgers(h, 'z1', -2.2, 2.2);
  h.hang(-3.9, 4.4, 4.0); h.hang(4.0, 4.4, 4.0);
  return finish(h);
}

/* ----------------------------------------------------------------------- 12 */

/** A Kipp's apparatus, 0.5 m tall: three bulbs of blown glass one in another, lumps in the middle one, acid in the lowest and standing up the stem into the top. */
function kipp(h, of, acid) {
  const { L, S } = h;
  L.lathe(S.glass, L.soft([[0, 0.006], [0.075, 0], [0.082, 0.02], [0.05, 0.05], [0.084, 0.09], [0.092, 0.13], [0.07, 0.175], [0.034, 0.195], [0.034, 0.212], [0.07, 0.235], [0.088, 0.28], [0.072, 0.325], [0.032, 0.345], [0.032, 0.36]], 0.01), 0, 0, 0, { n: 28 });
  L.lathe(S.glass, L.soft([[0.007, 0.075], [0.0085, 0.2], [0.0085, 0.345], [0.026, 0.362], [0.072, 0.4], [0.084, 0.44], [0.066, 0.49], [0.026, 0.51], [0.022, 0.53], [0.028, 0.536]], 0.008), 0, 0, 0, { n: 28 });
  L.lathe(acid, L.soft([[0, 0.056], [0.048, 0.056], [0.08, 0.092], [0.088, 0.128], [0.078, 0.152], [0, 0.152]], 0.006), 0, 0, 0, { n: 24 }); L.lathe(acid, L.soft([[0, 0.366], [0.026, 0.367], [0.068, 0.402], [0.078, 0.43], [0, 0.43]], 0.006), 0, 0, 0, { n: 24 });
  lumps(h, of, 0, 0.222, 0, 0.055, 0.055, 26, 0.0135, { up: 0.03, seed: 5 });
  L.lathe(S.cork, [[0.009, 0], [0.013, 0.022], [0, 0.023]], 0.072, 0.29, 0, { n: 12, rot: [0, 0, -H] }); L.bent(S.glass, [[0.085, 0.29, 0], [0.13, 0.29, 0], [0.15, 0.3, 0]], 0.004, 8, 10); L.lathe(S.glass, L.soft([[0.004, -0.014], [0.009, -0.01], [0.009, 0.01], [0.004, 0.014]], 0.002), 0.115, 0.29, 0, { n: 12 }); L.slab(S.glass, 0.026, 0.012, 0.005, 0.115, 0.31, 0, 0.002);
}

/**
 * THE ANALYSIS ROOM. A solution is taken apart here one reagent at a time. Racks of tubes stand along the bench with what fell in each, the solids are
 * filtered on a row of stands, spun down in the hand centrifuge and dried in the copper oven by the wall. The gas that is used for the soft ions is made in the fume
 * cupboard. Two drums that leaked into each other lie in a tray by the front, waiting to be named.
 */
export function buildAnalysisRoom(w) {
  const h = start(w, 'site-13', 'analysis-room');
  const { k, G, L, M, S, g, room } = h;
  const bz = backBench(h, -3.9, 5.5, { seed: 13 });
  bottles(h, 0.2, 2.5, 5); bottles(h, 2.75, 5.35, 6);

  // The racks: in every one a row of solids, settled, the liquid clear over them.
  const settled = (n, cols, gap = 0.04) => { const s = n * gap + 0.02; L.tubeRack(n, cols.map(() => ({})), { gap, h: 0.17 }); cols.forEach((of, i) => { if (!of) return; L.at((i - (n - 1) / 2) * gap, 0.014, 0, () => { const r = 0.17 * 0.055; L.lathe(of, [[0, 0.001], [r * 0.5, 0.002], [r * 0.9, r], [r * 0.9, 0.026 + (i * 5 % 4) * 0.006], [r * 0.5, 0.03 + (i * 5 % 4) * 0.006], [0, 0.031 + (i * 5 % 4) * 0.006]], 0, 0, 0, { n: 12 }); L.lathe(i % 4 === 1 ? S.pale : S.water, [[0, 0.03 + (i * 5 % 4) * 0.006], [r * 0.9, 0.028 + (i * 5 % 4) * 0.006], [r * 0.9, 0.095], [0, 0.095]], 0, 0, 0, { n: 12 }); }); }); return s; };
  L.at(0.55, T, bz + 0.1, { ry: 0.1, s: 1.15 }, () => settled(8, [S.white, S.black, S.yellow, S.white, S.rust, null, S.green, S.white]));
  L.at(1.15, T, bz + 0.04, { ry: -0.12, s: 1.15 }, () => settled(8, [S.black, S.black, S.white, S.blueSalt, null, S.white, S.yellow, S.rust]));
  L.at(0.95, T, bz + 0.25, { ry: 0.04, s: 1.05 }, () => settled(6, [S.white, null, S.white, S.black, S.green, S.white]));
  // The filters: two long-stemmed funnels to a stand, a paper in each, and the solid that stayed on it.
  [[S.black, S.water], [S.white, S.pale], [S.yellow, S.water], [S.white, S.water]].forEach(([cake, of], i) => L.at(1.95 + i * 0.44, T, bz - 0.1, () => {
    L.stand(0.54); L.ringArm(0.31, 0.105, 0.045); L.at(0, 0.252, 0.105, () => L.funnel(0.056, { paper: true, cake })); L.at(0, 0.0205, 0.105, () => L.open(i % 2 ? 'conical' : 'beaker', 0.16, { of, level: 0.28 + i * 0.07 }));
  }));
  // THE CENTRIFUGE: a cast frame clamped to the bench's edge, a crank and its gears, two brass buckets on a yoke.
  L.at(4.05, T, bz + 0.13, () => {
    L.slab(M.paintGreen, 0.13, 0.022, 0.15, 0, 0.011, 0, 0.005); L.lathe(M.paintGreen, L.soft([[0.045, 0.02], [0.036, 0.05], [0.027, 0.1], [0.033, 0.145], [0.033, 0.19], [0.016, 0.2], [0, 0.2]], 0.008), 0, 0, 0, { n: 24 });
    L.lathe(M.paintGreen, L.soft([[0, -0.02], [0.056, -0.02], [0.06, -0.012], [0.06, 0.012], [0.056, 0.02], [0, 0.02]], 0.005), 0, 0.145, 0.038, { n: 30, rot: [H, 0, 0] }); L.rod(S.nickel, [0, 0.145, 0.05], [0, 0.145, 0.085], 0.006, 10); L.bent(S.nickel, [[0, 0.145, 0.083], [0.05, 0.12, 0.085], [0.1, 0.098, 0.086]], 0.0055, 8, 10); L.lathe(M.joinery, L.soft([[0, 0], [0.01, 0.002], [0.014, 0.02], [0.012, 0.045], [0.008, 0.055], [0, 0.056]], 0.002), 0.1, 0.098, 0.088, { n: 16, rot: [H, 0, 0] });
    L.rod(S.nickel, [0, 0.19, 0], [0, 0.262, 0], 0.0065, 12); L.at(0, 0.25, 0, { ry: 0.6 }, () => { L.slab(S.nickel, 0.2, 0.01, 0.022, 0, 0, 0, 0.002); for (const s of [-1, 1]) { for (const q of [-1, 1]) L.slab(S.nickel, 0.046, 0.009, 0.005, s * 0.12, 0, q * 0.0165, 0.001); L.at(s * 0.123, -0.075, 0, () => { L.lathe(S.brass, L.soft([[0, 0], [0.008, 0.002], [0.0125, 0.014], [0.0125, 0.086], [0.0155, 0.088], [0.0155, 0.094], [0.0118, 0.095]], 0.001), 0, 0, 0, { n: 16 }); L.at(0, 0.012, 0, () => L.tube(0.115, { of: S.water, level: 0.5, r: 0.0098 })); }); } });
  });
  // A water bath over a burner with four tubes stood in it, the wash bottles, what has been left about.
  L.at(4.75, T, bz - 0.02, () => { L.tripod(0.19, 0.075); L.bunsen({ h: 0.15, hose: [[0.04, 0.014, -0.05], [0.14, 0.01, -0.14], [0.22, 0.02, -0.19]] }); L.at(0, 0.193, 0, () => { L.open('beaker', 0.16, { of: S.water, level: 0.6 }); for (let i = 0; i < 4; i++) L.at(Math.cos(i * 1.7) * 0.032, 0.012, Math.sin(i * 1.7) * 0.032, { rot: [Math.sin(i) * 0.16, 0, Math.cos(i * 2) * 0.16] }, () => L.tube(0.17, { of: [S.white, S.water, S.black, S.pale][i], level: 0.24 })); }); });
  L.at(4.97, T, bz - 0.21, () => L.gasTap({ open: true })); L.at(3.72, T, bz + 0.2, () => L.washBottle(0.26)); L.at(0.1, T, bz - 0.08, () => L.washBottle(0.24)); L.at(5.2, T, bz + 0.16, { ry: 0.5 }, () => L.cloth(M.cloth, 0.2)); L.at(1.62, T, bz + 0.24, { ry: -0.2 }, () => L.notebook());
  for (const [x, z, r, s] of [[0.3, 0.27, 0.05, 2], [2.4, 0.22, 0.045, 7], [3.35, 0.26, 0.03, 11], [-1.2, 0.2, 0.06, 4]]) L.at(x, T + 0.0012, bz + z, () => L.spill(s % 2 ? M.spillDark : M.spillBlue, r, s));
  // Left of the plate: the reagents in the order they go in, in tall stoppered bottles with their droppers, and a burette stand.
  [[S.water, 'clear'], [S.water, 'amber'], [S.straw, 'green'], [S.water, 'clear'], [S.pale, 'clear']].forEach(([of, kind], i) => L.at(-3.6 + i * 0.25, T, bz - 0.06 + (i % 2) * 0.05, () => L.bottle({ h: 0.3, kind, of, full: 0.45 + (i * 3 % 4) * 0.12 })));
  for (const x of [-2.1, -1.5]) L.at(x, T, bz - 0.1, () => { L.stand(0.78); L.clamp(0.56, 0.1, 0.0085); L.at(0, 0.2, 0.1, () => L.burette(0.56, { of: x < -2 ? S.water : S.pale, level: 0.6 })); L.at(0, 0.021, 0.1, () => L.open('conical', 0.16, { of: S.water, level: 0.3 })); });
  L.at(-3.1, T, bz + 0.2, { ry: 0.15, s: 1.1 }, () => settled(6, [S.white, S.white, null, S.rust, S.blueSalt, S.white])); L.at(-0.75, T, bz + 0.16, () => { for (const [x, of] of [[0, S.white], [0.14, S.black], [0.28, S.yellow]]) L.at(x, 0, x * 0.2, () => L.basin(0.055, { of, level: 0.5 })); });

  // THE FUME CUPBOARD: the gas is made in a Kipp's apparatus and washed on its way to the tubes.
  const fx = room.x0 + 0.85, fz = room.z0 + 0.47; fumeCupboard(h, fx);
  L.at(fx - 0.3, T, fz + 0.02, () => kipp(h, S.black, S.pale));
  L.at(fx + 0.1, T, fz + 0.04, () => { L.open('conical', 0.19, { of: S.water, level: 0.42, marks: false }); L.lathe(S.gum, [[0.021, 0.178], [0.026, 0.202], [0, 0.203]], 0, 0, 0, { n: 14 }); L.rod(S.glass, [-0.008, 0.03, 0], [-0.008, 0.25, 0], 0.0036, 8); L.bent(S.glass, [[0.009, 0.19, 0], [0.009, 0.235, 0], [0.03, 0.25, 0], [0.07, 0.25, 0]], 0.0036, 8, 14); });
  L.bent(S.gum, [[fx - 0.15, T + 0.3, fz + 0.02], [fx - 0.06, T + 0.35, fz + 0.03], [fx + 0.05, T + 0.33, fz + 0.04], [fx + 0.092, T + 0.25, fz + 0.04]], 0.006, 8, 26); L.bent(S.gum, [[fx + 0.17, T + 0.25, fz + 0.04], [fx + 0.27, T + 0.24, fz + 0.05], [fx + 0.36, T + 0.19, fz + 0.06], [fx + 0.4, T + 0.15, fz + 0.06]], 0.006, 8, 22);
  L.at(fx + 0.42, T, fz + 0.06, () => { L.open('beaker', 0.14, { of: S.black, level: 0.3 }); L.rod(S.glass, [-0.02, 0.155, 0], [0.012, 0.014, 0], 0.0036, 8); });

  // The balance on its stone, down the right wall; then the oven the solids are dried in: double-walled copper on iron legs, its thermometer standing out of the top.
  const wx = pier(h, 1, 0.9, 1.7);
  L.at(wx + 0.06, 0.88, 0.6, { ry: -H }, () => L.balance({ w: 0.56, tilt: -0.02, left: () => L.basin(0.03, { of: S.white }), right: () => { L.weight(0.0095); L.at(0.024, 0, 0.012, () => L.weight(0.006)); } })); L.at(wx - 0.24, 0.88, 0.62, { ry: -H }, () => L.weights([2, 4]));
  for (const [z, of] of [[1.16, S.white], [1.34, S.black], [1.52, S.yellow]]) L.at(wx - 0.1, 0.88, z, () => L.basin(0.065, { of, level: 0.6 })); L.at(wx - 0.22, 0.881, 1.44, { ry: 1.2 }, () => L.papers(2));
  const ox = pier(h, 1, 2.95, 1.3);
  L.at(ox + 0.04, 0.88, 2.9, { ry: -H }, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) L.bent(S.iron, [[a * 0.2, 0.19, b * 0.15], [a * 0.205, 0.08, b * 0.155], [a * 0.23, 0.004, b * 0.18]], 0.009, 7, 10); L.slab(S.iron, 0.46, 0.014, 0.36, 0, 0.19, 0, 0.003);
    L.slab(M.copper, 0.44, 0.38, 0.34, 0, 0.39, 0, 0.012); for (const y of [0.21, 0.57]) L.slab(S.brass, 0.452, 0.016, 0.352, 0, y, 0, 0.003); for (let i = 0; i < 9; i++) for (const y of [0.225, 0.555]) L.lathe(M.copper, [[0.005, 0], [0.004, 0.003], [0, 0.004]], -0.2 + i * 0.05, y, 0.17, { n: 8, rot: [H, 0, 0] });
    L.slab(M.copper, 0.34, 0.27, 0.014, 0, 0.385, 0.177, 0.005); for (const q of [-1, 1]) L.slab(S.brass, 0.045, 0.014, 0.008, -0.168, 0.385 + q * 0.09, 0.186, 0.002); L.lathe(S.brass, L.soft([[0.006, 0], [0.006, 0.014], [0.014, 0.02], [0.014, 0.028], [0, 0.03]], 0.002), 0.14, 0.385, 0.184, { n: 16, rot: [H, 0, 0] });
    L.lathe(S.brass, L.soft([[0.014, 0], [0.014, 0.014], [0.009, 0.016]], 0.001), 0.08, 0.578, 0, { n: 14 }); L.rod(S.glass, [0.08, 0.5, 0], [0.08, 0.82, 0], 0.0038, 10); L.rod(S.rust, [0.08, 0.58, 0], [0.08, 0.7, 0], 0.0011, 6); L.lathe(M.copper, [[0.012, 0], [0.012, 0.03], [0.018, 0.034]], -0.1, 0.578, 0, { n: 14 });
    L.at(0, 0, 0.02, () => L.bunsen({ h: 0.13 }));
  });
  L.at(ox - 0.1, 0.88, 3.4, { ry: 0.3 }, () => L.tongs());

  // The sink with its draining board, past the door to the gas room.
  sinkBench(h, 10.3); G.piece(g, 'bucket', room.x1 - 0.5, 0, 11.75, { ry: 0.9, scale: 0.8 }); h.round(room.x1 - 0.5, 11.75, 0.26);

  // THE TWO DRUMS, in a welded tray by the front wall: one on its side across a pair of baulks, its bung weeping; one stood up; what came out of them pooled together.
  const tx = -3.5, tz = room.z1 - 1.25;
  L.slab(M.deckPlate, 2.5, 0.012, 1.7, tx, 0.014, tz, 0.003); for (const s of [-1, 1]) { L.slab(M.darkSteel, 2.5, 0.13, 0.012, tx, 0.07, tz + s * 0.85, 0.003); L.slab(M.darkSteel, 0.012, 0.13, 1.7, tx + s * 1.25, 0.07, tz, 0.003); }
  L.slab(M.pool, 2.46, 0.012, 1.66, tx, 0.034, tz, 0.002);
  for (const x of [-0.95, -0.35]) L.board(0.11, 0.11, 0.9, tx + x, 0.08, tz - 0.1, { grain: 'z', c: 0.008 }); G.piece(g, 'drum', tx - 0.65 + 0.0, 0.135, tz - 0.1, { ry: 0, roll: H, tint: TINT.blue }); G.piece(g, 'drum', tx + 0.72, 0.04, tz + 0.12, { ry: 2.2, tint: TINT.ochre });
  h.solid(tx, tz, 1.28, 0.88); L.at(tx + 1.7, 0.007, tz - 0.4, () => L.spill(M.spillDark, 0.24, 6, { long: 1.5 }));
  G.piece(g, 'bucket', tx + 1.62, 0, tz + 0.5, { ry: 2.0, scale: 0.85 }); h.round(tx + 1.62, tz + 0.5, 0.28); L.at(tx + 1.25, 0.136, tz - 0.25, { ry: H }, () => L.hung(M.cloth, 0.3, 0.1, 0.06, 7));
  // Sample cases and the writing table, left wall, beyond the door from the stores.
  rack(h, 0.3, 2.9, room.z1 - 0.42, { depth: 0.6, top: 2.3, shelves: [0.3, 1.05, 1.75], bay: 1.3, load: (x, y, z, i, j) => { const rnd = G.rand(i * 19 + j * 7 + 2); if (j === 0) for (const dx of [-0.32, 0.3]) carboy(h, x + dx, y, z, 0.8); else if (j === 1) { G.piece(g, 'crate', x - 0.1, y, z, { ry: 0.05 * i, tint: G.shade(rnd) }); bottle(h, x + 0.47, y, z, 0.3, M.glassDark); } else for (let n = 0; n < 5; n++) bottle(h, x - 0.46 + n * 0.22, y, z + (rnd() - 0.5) * 0.18, 0.26 + rnd() * 0.08, n % 2 ? M.glassDark : M.paint2); } });
  stool(h, 3.12, -1.75, 0.3);
  radiator(h, 'x0', 0.9, 13); radiator(h, 'x0', 8.6, 13); pegs(h, 'x0', 10.15, 4, ['rubber', 'cloth', 'gloves', null]); conduit(h, 'x0', -2.0, 12.3, 3.5, [2.3, 7.2]); conduit(h, 'x1', -3.0, 12.3, 3.5, [3.95, 9.0]); ledgers(h, 'x1', 2.0, 1.5); clock(h, 'x0', 1.0, 2.45);
  h.hang(-3.3, 7.2, 3.7); h.hang(3.2, 7.6, 3.7);
  return finish(h);
}

/* ----------------------------------------------------------------------- 13 */

/**
 * THE METAL STORE. The metals that burn, and the cell some of them are won in. Alkali metals lie under oil along the bench behind a screen; down the left
 * wall stand the scrap bins, one of them burnt out; at the right a cell for molten salt, its carbon rod let down into the pot and its busbars coming off the
 * wall. Sand, and no hose.
 */
export function buildMetalStore(w) {
  const h = start(w, 'site-14', 'metal-store');
  const { k, G, L, M, S, g, room } = h;
  const bz = backBench(h, -4.6, 4.6, { seed: 21 });
  // Lumps of soft metal, cut, gone dull, under their oil: three big bottles and a row of small ones.
  const oiled = (x, z, s, n, cut) => L.at(x, T, z, { ry: x * 3 }, () => { L.bottle({ h: s, r: s * 0.27, of: S.straw, full: 0.82, wideMouth: true }); const rnd = G.rand(Math.round(x * 50) + 300); for (let i = 0; i < n; i++) { const a = i * 2.4, r = s * 0.13 * (i ? 1 : 0); L.slab(i % 3 === cut ? S.nickel : M.silver, s * 0.17, s * 0.1, s * 0.13, Math.cos(a) * r, s * (0.09 + Math.floor(i / 3) * 0.12), Math.sin(a) * r, s * 0.02, [rnd() * 0.5, a, rnd() * 0.5]); } });
  for (const [x, z, s, n] of [[-4.2, -0.05, 0.36, 7], [-3.8, 0.02, 0.33, 6], [-3.42, -0.06, 0.36, 8], [-3.95, 0.24, 0.2, 4], [-3.66, 0.27, 0.18, 3], [-3.18, 0.2, 0.2, 5]]) oiled(x, bz + z, s, n, Math.round(s * 30) % 3);
  // Where a piece is cut: a slab of firebrick, the knife, paper, the bright face of what was left.
  L.at(-2.55, T, bz + 0.1, { ry: 0.12 }, () => { L.slab(S.bisque, 0.34, 0.035, 0.24, 0, 0.0175, 0, 0.006); L.slab(S.paper, 0.2, 0.0012, 0.16, 0.02, 0.0362, 0, 0); L.slab(M.silver, 0.055, 0.034, 0.04, -0.01, 0.054, 0.01, 0.005); L.slab(S.nickel, 0.001, 0.03, 0.036, 0.0185, 0.054, 0.01, 0); L.slab(S.nickel, 0.13, 0.003, 0.02, 0.07, 0.04, -0.05, 0.001, [0, 0.3, 0]); L.slab(M.joinery, 0.1, 0.014, 0.022, 0.18, 0.044, -0.084, 0.005, [0, 0.3, 0]); });
  // THE TROUGH AND ITS SCREEN: water in stoneware, a wired glass in an iron frame stood before it, long tongs.
  L.at(-1.72, T, bz - 0.06, () => { L.lathe(S.china, L.soft([[0, 0.012], [0.17, 0.012], [0.19, 0], [0.2, 0.02], [0.205, 0.12], [0.215, 0.13], [0.205, 0.134], [0.192, 0.124], [0.185, 0.03], [0, 0.024]], 0.008), 0, 0, 0, { n: 36 }); L.lathe(S.water, [[0, 0.096], [0.189, 0.096]], 0, 0, 0, { n: 30 }); });
  L.at(-1.72, T, bz + 0.27, () => { for (const s of [-1, 1]) { L.slab(S.iron, 0.02, 0.5, 0.02, s * 0.3, 0.25, 0, 0.003); L.slab(S.iron, 0.03, 0.014, 0.17, s * 0.3, 0.007, 0, 0.003); } for (const y of [0.05, 0.49]) L.slab(S.iron, 0.6, 0.02, 0.016, 0, y, 0, 0.003); L.slab(S.glass, 0.58, 0.43, 0.004, 0, 0.27, 0, 0); for (let i = 1; i < 12; i++) L.rod(S.iron, [-0.29 + i * 0.0483, 0.06, 0], [-0.29 + i * 0.0483, 0.48, 0], 0.0005, 4); for (let i = 1; i < 9; i++) L.rod(S.iron, [-0.29, 0.06 + i * 0.0467, 0], [0.29, 0.06 + i * 0.0467, 0], 0.0005, 4); });
  L.at(-1.15, T, bz + 0.15, { ry: 0.5, s: 1.7 }, () => L.tongs());
  // Right of the plate: crucibles of ash, a reel of ribbon, turnings in a dish, a tube of hydrogen being caught over water.
  L.at(1.0, T, bz + 0.06, () => { L.tripod(0.19); L.bunsen({ h: 0.15, hose: [[-0.04, 0.014, -0.06], [-0.12, 0.011, -0.15], [-0.16, 0.05, -0.24]] }); L.at(0, 0.194, 0, () => L.crucible(0.07, { of: S.white, level: 0.5 })); }); L.at(0.84, T, bz - 0.2, () => L.gasTap({ open: true }));
  L.at(1.42, T, bz + 0.1, { rot: [0, 0.5, 0] }, () => { L.lathe(M.joinery, L.soft([[0.008, 0], [0.055, 0], [0.055, 0.006], [0.02, 0.01], [0.02, 0.026], [0.055, 0.03], [0.055, 0.036], [0.008, 0.036]], 0.0015), 0, 0, 0, { n: 26 }); L.lathe(S.nickel, L.soft([[0.02, 0.0102], [0.045, 0.0102], [0.045, 0.0258], [0.02, 0.0258]], 0.001), 0, 0, 0, { n: 30 }); L.bent(S.nickel, [[0.045, 0.018, 0], [0.08, 0.012, 0.03], [0.12, 0.004, 0.09], [0.13, 0.003, 0.16]], 0.0016, 4, 24); });
  L.at(1.8, T, bz + 0.05, () => L.basin(0.085, { of: null })); curls(h, M.steelBright, 1.8, T + 0.03, bz + 0.05, 0.05, 0.05, 16, { seed: 4, up: 0.03 });
  L.at(2.4, T, bz - 0.02, () => { L.open('beaker', 0.17, { of: S.water, level: 0.6 }); L.at(0.01, 0.045, 0, { rot: [Math.PI, 0, 0] }, () => L.at(0, -0.19, 0, () => L.tube(0.19, { r: 0.013 }))); lumps(h, M.silver, 0.01, 0.008, 0, 0.012, 0.012, 4, 0.008, { up: 0.004, seed: 8 }); }); L.at(2.78, T, bz + 0.02, () => L.open('conical', 0.19, { of: S.water, level: 0.35 }));
  for (const [i, of] of [S.white, S.white, S.rust, S.black].entries()) L.at(3.15 + i * 0.14, T, bz + 0.1 + (i % 2) * 0.05, () => L.crucible(0.055, { of, lid: i === 2 })); L.at(4.0, T, bz + 0.04, { ry: -0.2 }, () => L.notebook()); L.at(4.32, T, bz - 0.14, () => L.bottle({ h: 0.26, kind: 'white' }));
  for (const [x, z, r, s] of [[-2.9, 0.26, 0.06, 3], [0.6, 0.2, 0.05, 5], [2.1, 0.24, 0.05, 9]]) L.at(x, T + 0.0012, bz + z, () => L.spill(M.spillDark, r, s));
  bottles(h, -2.85, -0.95, 8); bottles(h, 0.95, 2.85, 9);

  // THE SCRAP BINS down the left wall: pressed steel, ribbed, on skids. Turnings, punchings, plate, offcuts; and the last, scorched blue and black, with what the fire left in it.
  const bin = (z, fill, burnt) => {
    const x = room.x0 + 0.62, W = 0.94, D = 0.98, Hh = 0.74, mat = burnt ? M.rusted : M.paintBlue || M.panel;
    L.at(x, 0, z, () => {
      for (const s of [-1, 1]) { L.slab(M.darkSteel, W - 0.06, 0.07, 0.07, 0, 0.035, s * 0.34, 0.006); L.slab(mat, 0.012, Hh, D, s * W / 2, 0.07 + Hh / 2, 0, 0.004); L.slab(mat, W, Hh, 0.012, 0, 0.07 + Hh / 2, s * D / 2, 0.004); L.slab(M.darkSteel, 0.05, 0.04, D + 0.06, s * W / 2, 0.07 + Hh, 0, 0.008); L.slab(M.darkSteel, W + 0.06, 0.04, 0.05, 0, 0.07 + Hh, s * D / 2, 0.008);
        for (const q of [-0.3, 0, 0.3]) { L.slab(mat, 0.03, Hh - 0.08, 0.05, s * (W / 2 + 0.014), 0.07 + Hh / 2 - 0.02, q * 1.05, 0.01); L.slab(mat, 0.05, Hh - 0.08, 0.03, q, 0.07 + Hh / 2 - 0.02, s * (D / 2 + 0.014), 0.01); } }
      L.slab(mat, W - 0.01, 0.012, D - 0.01, 0, 0.08, 0, 0.003); L.slab(M.burntSand, W - 0.03, 0.02, D - 0.03, 0, 0.5, 0, 0.004);
    });
    fill(x, 0.5, z); h.solid(x, z, W / 2 + 0.04, D / 2 + 0.04);
  };
  bin(0.15, (x, y, z) => { curls(h, M.steelBright, x, y, z, 0.38, 0.4, 70, { seed: 11, up: 0.16 }); });
  bin(1.35, (x, y, z) => { const rnd = G.rand(40); for (let i = 0; i < 26; i++) L.slab(i % 5 ? M.silver : M.steel, 0.12 + rnd() * 0.3, 0.004 + rnd() * 0.01, 0.08 + rnd() * 0.24, x + (rnd() - 0.5) * 0.5, y + 0.02 + i * 0.0065, z + (rnd() - 0.5) * 0.52, 0.002, [(rnd() - 0.5) * 0.5, rnd() * 3, (rnd() - 0.5) * 0.5]); });
  bin(2.55, (x, y, z) => lumps(h, M.rusted, x, y, z, 0.36, 0.38, 46, 0.07, { up: 0.15, seed: 14 }));
  bin(3.75, (x, y, z) => { lumps(h, M.copper, x, y, z, 0.36, 0.38, 20, 0.05, { up: 0.1, seed: 16 }); for (let i = 0; i < 9; i++) L.bent(M.copper, [[x - 0.3 + i * 0.06, y + 0.1, z - 0.34], [x - 0.1 + i * 0.03, y + 0.2 + (i % 3) * 0.02, z - 0.05], [x + 0.2 - i * 0.05, y + 0.14, z + 0.3]], 0.008, 7, 18); });
  bin(4.95, (x, y, z) => { lumps(h, S.white, x, y - 0.02, z, 0.38, 0.4, 40, 0.05, { up: 0.07, seed: 19, flat: 0.45 }); lumps(h, S.black, x + 0.05, y + 0.02, z, 0.34, 0.36, 22, 0.045, { up: 0.08, seed: 20, flat: 0.5 }); }, true);
  L.at(room.x0 + 0.014, 1.55, 4.95, { rot: [0, 0, -H] }, () => soot(h, 1.15, 31, { long: 1.25 })); L.at(room.x0 + 1.5, 0.007, 5.0, () => soot(h, 0.75, 51));
  // Over them, dry sand: red buckets on a rail, a hinged bin of it past the last, a shovel stood in the heap.
  L.board(0.035, 0.12, 3.4, room.x0 + 0.03, 1.66, 1.9, { grain: 'z' });
  for (let i = 0; i < 6; i++) { const z = 0.5 + i * 0.56, x = room.x0 + 0.2; L.bent(S.iron, [[room.x0 + 0.045, 1.66, z], [room.x0 + 0.13, 1.63, z], [room.x0 + 0.2, 1.64, z], [room.x0 + 0.215, 1.67, z]], 0.006, 6, 10); L.lathe(M.paintRed, L.soft([[0, 1.18], [0.095, 1.18], [0.142, 1.42], [0.15, 1.424], [0.15, 1.43], [0.138, 1.43], [0.134, 1.4], [0, 1.4]], 0.004), x, 0, z, { n: 24 }); L.lathe(M.sand, [[0.133, 1.395], [0.07, 1.414], [0, 1.418]], x, 0, z, { n: 18 }); L.bent(S.iron, [[x, 1.425, z - 0.143], [x, 1.54, z - 0.11], [x, 1.632, z], [x, 1.54, z + 0.11], [x, 1.425, z + 0.143]], 0.0035, 6, 20); }
  L.at(room.x0 + 0.66, 0, 6.5, () => { for (const s of [-1, 1]) { L.board(1.1, 0.62, 0.035, 0, 0.36, s * 0.5, { grain: 'x', mat: M.crate }); L.board(0.035, 0.62, 0.98, s * 0.54, 0.36, 0, { grain: 'z', mat: M.crate }); } for (const a of [-1, 1]) for (const b of [-1, 1]) L.slab(M.darkSteel, 0.05, 0.62, 0.05, a * 0.55, 0.36, b * 0.5, 0.004); });
  G.heap(g, 0.5, 0.3, M.sand, room.x0 + 0.66, 0.5, 6.5, { lumps: 4, spill: -0.4, rz: 0.45 }); h.solid(room.x0 + 0.66, 6.5, 0.6, 0.55);
  L.at(room.x0 + 0.72, 0.62, 6.45, { rot: [0.24, 0.6, 0.12] }, () => { L.rod(M.joinery, [0, 0.1, 0], [0, 1.05, 0], 0.016, 12); L.bent(M.joinery, [[-0.055, 1.09, 0], [0, 1.1, 0], [0.055, 1.09, 0]], 0.014, 8, 10); L.slab(M.darkSteel, 0.24, 0.26, 0.006, 0, 0, 0.012, 0.002, [0.1, 0, 0]); });

  // THE CELL: an iron pot bricked in to its rim, a carbon rod through the middle of the lid, a bell to catch what comes off it, and the metal drawn to a covered pan at the side.
  const cx = room.x1 - 1.35, cz = 2.2;
  L.lathe(M.firebrickWall, [[1.02, 0], [1.02, 0.78], [0.95, 0.82], [0.62, 0.82]], cx, 0, cz, { n: 40 }); for (const y of [0.14, 0.44, 0.72]) { L.lathe(M.darkSteel, L.soft([[1.022, y - 0.035], [1.034, y - 0.035], [1.034, y + 0.035], [1.022, y + 0.035]], 0.003), cx, 0, cz, { n: 44 }); L.slab(M.darkSteel, 0.12, 0.05, 0.05, cx - 0.72, y, cz + 0.755, 0.005, [0, 0.76, 0]); }
  L.lathe(M.darkIron, L.soft([[0.68, 0.8], [0.7, 0.86], [0.68, 0.9], [0.6, 0.9], [0.56, 0.86], [0.55, 0.6], [0, 0.55]], 0.012), cx, 0, cz, { n: 40 }); L.lathe(M.lime, [[0.55, 0.8], [0.4, 0.83], [0.22, 0.79], [0, 0.78]], cx, 0, cz, { n: 30 }); lumps(h, M.lime, cx, 0.79, cz, 0.44, 0.44, 30, 0.035, { up: 0.015, seed: 23 });
  L.lathe(M.darkIron, L.soft([[0.2, 0.74], [0.215, 0.98], [0.2, 1.06], [0.13, 1.14], [0.13, 1.18]], 0.012), cx, 0, cz, { n: 30 }); L.rod(S.black, [cx, 0.7, cz], [cx, 1.72, cz], 0.085, 26); L.lathe(M.copper, L.soft([[0.086, 1.5], [0.125, 1.5], [0.125, 1.6], [0.086, 1.6]], 0.006), cx, 0, cz, { n: 26 });
  for (const q of [-1, 1]) { L.slab(M.copper, 0.05, 0.08, 0.05, cx + q * 0.14, 1.55, cz, 0.006); L.lathe(S.iron, L.soft([[0, 0], [0.014, 0], [0.014, 0.012], [0, 0.014]], 0.002), cx + q * 0.14, 1.55, cz + 0.026, { n: 6, rot: [H, 0, 0] }); }
  // Its gas main goes up from the bell; the busbars, two flat copper bars to a side on porcelain, come from the wall.
  L.bent(M.lag, [[cx - 0.17, 1.06, cz - 0.05], [cx - 0.34, 1.2, cz - 0.16], [cx - 0.4, 1.5, cz - 0.22], [cx - 0.4, 2.4, cz - 0.22], [cx - 0.4, 3.2, cz - 0.22]], 0.06, 14, 30); L.lathe(M.lag, [[0.06, 3.15], [0.06, room.top - 0.02]], cx - 0.4, 0, cz - 0.22, { n: 18 }); for (const y of [1.9, 3.15, 4.3]) L.lathe(M.darkSteel, L.soft([[0.06, 0], [0.1, 0], [0.1, 0.03], [0.06, 0.03]], 0.003), cx - 0.4, y, cz - 0.22, { n: 18 });
  for (const dy of [0, 0.1]) { L.slab(M.copper, room.x1 - cx - 0.13, 0.07, 0.012, (cx + 0.13 + room.x1) / 2, 1.52 + dy * 0.6, cz + 0.03 - dy * 0.6, 0.002); L.slab(M.copper, room.x1 - cx - 0.62, 0.07, 0.012, (cx + 0.62 + room.x1) / 2, 0.97, cz + 0.28 + dy * 0.3, 0.002); }
  L.slab(M.copper, 0.012, 0.2, 0.07, cx + 0.62, 0.9, cz + 0.295, 0.002);
  for (const [y, z] of [[1.55, cz], [0.97, cz + 0.29]]) { L.lathe(S.china, L.soft([[0, 0], [0.09, 0], [0.09, 0.02], [0.05, 0.03], [0.075, 0.05], [0.045, 0.065], [0, 0.066]], 0.005), room.x1 - 0.002, y, z, { n: 24, rot: [0, 0, H] }); L.slab(M.caseDark, 0.03, 0.3, 0.3, room.x1 - 0.012, y, z, 0.008); }
  L.at(room.x1 - 0.06, 1.95, cz - 0.9, { ry: -H }, () => { L.slab(M.caseDark, 0.5, 0.62, 0.09, 0, 0, 0.0, 0.014); for (const s of [-1, 1]) L.at(s * 0.12, 0.14, 0.05, () => L.dial(0.085, { needle: s * 0.3 })); L.slab(S.china, 0.34, 0.2, 0.012, 0, -0.15, 0.05, 0.003); for (const s of [-0.09, 0.09]) { L.slab(M.copper, 0.022, 0.15, 0.01, s, -0.15, 0.064, 0.002, [-0.25, 0, 0]); L.lathe(M.rubber, L.soft([[0, 0], [0.013, 0.003], [0.014, 0.05], [0, 0.055]], 0.003), s, -0.085, 0.085, { n: 12, rot: [0.5, 0, 0] }); } });
  // The well at its side, and the ladle and moulds the metal is taken away in.
  L.bent(M.darkIron, [[cx - 0.5, 0.86, cz + 0.35], [cx - 0.72, 0.95, cz + 0.52], [cx - 0.95, 0.9, cz + 0.7]], 0.05, 14, 18); L.lathe(M.darkIron, L.soft([[0, 0.5], [0.15, 0.5], [0.19, 0.56], [0.2, 0.8], [0.215, 0.81], [0.215, 0.825], [0.185, 0.825], [0.17, 0.6], [0, 0.56]], 0.008), cx - 1.0, 0, cz + 0.78, { n: 26 }); L.lathe(M.silver, [[0.178, 0.7], [0, 0.702]], cx - 1.0, 0, cz + 0.78, { n: 22 });
  for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.3; L.bent(S.iron, [[cx - 1.0 + Math.cos(a) * 0.17, 0.56, cz + 0.78 + Math.sin(a) * 0.17], [cx - 1.0 + Math.cos(a) * 0.22, 0.02, cz + 0.78 + Math.sin(a) * 0.22]], 0.014, 8, 6); }
  h.round(cx, cz, 1.06); h.round(cx - 1.0, cz + 0.78, 0.26);

  // Won metal: pigs crossed row on row on a pallet, and cylinders of nitrogen and argon chained by the door.
  const gx = 4.3, gz = 6.2; for (const q of [-0.45, 0, 0.45]) L.board(1.3, 0.09, 0.1, gx, 0.045, gz + q, { grain: 'x', mat: M.timber }); for (let i = 0; i < 7; i++) L.board(0.15, 0.022, 1.1, gx - 0.57 + i * 0.19, 0.101, gz, { grain: 'z', mat: M.timber });
  for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) { if (r === 4 && i > 2) continue; const o = -0.46 + i * 0.184 + Math.sin(r * 7 + i * 3) * 0.008, y = 0.16 + r * 0.094; r % 2 ? L.slab(M.silver, 1.02, 0.085, 0.13, gx + Math.sin(i * 5) * 0.02, y, gz + o, 0.022) : L.slab(M.silver, 0.13, 0.085, 1.02, gx + o, y, gz + Math.sin(i * 4) * 0.02, 0.022); }
  h.solid(gx, gz, 0.68, 0.58);
  const ax = room.x1 - 0.3; [[M.paintBlack, 8.3], [M.paintGreen, 8.58], [M.paintBlack, 8.86]].forEach(([p, z], i) => L.at(ax, 0, z, { ry: -H + 0.3 * i }, () => L.gasCylinder(p, { h: 1.3, reg: i === 1, band: S.china })));
  chain(L, S.iron, [room.x1 - 0.02, 0.94, 8.1], [ax - 0.1, 0.9, 8.3]); chain(L, S.iron, [ax - 0.1, 0.9, 8.3], [ax - 0.1, 0.9, 8.86]); chain(L, S.iron, [ax - 0.1, 0.9, 8.86], [room.x1 - 0.02, 0.94, 9.08]); h.solid(ax, 8.58, 0.16, 0.45);
  G.crates(g, 2.3, 0, room.z1 - 0.5, 2, { seed: 3, scale: 0.85 }); G.piece(g, 'toolbox', 3.25, 0, room.z1 - 0.4, { ry: 2.9 }); h.solid(2.6, room.z1 - 0.46, 1.0, 0.36);
  hungIron(h, 'x1', 5.3, ['tongs', 'ladle', 'rake', 'skimmer', 'tongs', 'hoe']); pegs(h, 'z1', 0.6, 5, ['rubber', 'gloves', 'rubber', null, 'coat']); conduit(h, 'x0', -3.0, 10.3, 3.7, [7.6]); conduit(h, 'x1', 3.3, 10.3, 3.7, [7.3]); conduit(h, 'z1', -0.7, 5.7, 3.7, []);
  radiator(h, 'x0', 8.6, 13);
  h.hang(-2.6, 5.4, 4.0); h.hang(3.2, 4.9, 4.0);
  return finish(h);
}

/* ----------------------------------------------------------------------- 14 */

/**
 * THE GAS ROOM, which is the washroom too. In the two fume cupboards chlorine is made in a flask and nitric acid in a retort. The chlorine the works buys in
 * stands chained at the far end; sulfur lies in its bin and phosphorus under water. And by the sink, on one rack, is everything the floors are washed with.
 */
export function buildGasRoom(w) {
  const h = start(w, 'site-15', 'gas-room');
  const { k, G, L, M, S, g, room } = h;
  const c1 = -1.85, c2 = 2.0, fz = room.z0 + 0.47;
  const bz = backBench(h, 3.1, 6.9, { seed: 31 }); backBench(h, -5.3, -2.72, { seed: 32 }); backBench(h, -1.0, 1.15, { seed: 33 });
  fumeCupboard(h, c1); fumeCupboard(h, c2);

  // CHLORINE: a round flask of black powder over a low flame, acid dropped in from a tap funnel, the gas washed and run into tall covered glasses.
  L.at(c1 - 0.34, T, fz - 0.06, () => { L.stand(0.62); L.clamp(0.36, 0.13, 0.016); L.ringArm(0.17, 0.13, 0.055); L.at(0, 0.172, 0.13, () => { L.open('round', 0.21, { of: M.gasGreen, level: 0.9, marks: false }); lumps(h, S.black, 0, 0.012, 0, 0.038, 0.038, 22, 0.011, { up: 0.01, seed: 2 }); L.lathe(S.gum, [[0.017, 0.198], [0.021, 0.222], [0, 0.223]], 0, 0, 0, { n: 14 }); L.rod(S.glass, [-0.006, 0.05, 0], [-0.006, 0.29, 0], 0.0036, 8); L.lathe(S.glass, L.soft([[0.004, 0.29], [0.006, 0.32], [0.032, 0.36], [0.036, 0.4], [0.026, 0.43], [0.016, 0.44], [0.016, 0.455]], 0.006), -0.006, 0, 0, { n: 20 }); L.slab(S.glass, 0.032, 0.008, 0.006, -0.006, 0.3, 0.008, 0.002); L.lathe(S.water, [[0, 0.335], [0.012, 0.335], [0.03, 0.362], [0.033, 0.385], [0, 0.385]], -0.006, 0, 0, { n: 16 }); }); L.at(0, 0, 0.13, () => L.bunsen({ h: 0.11 })); });
  L.bent(S.glass, [[c1 - 0.33, T + 0.37, fz + 0.07], [c1 - 0.33, T + 0.43, fz + 0.07], [c1 - 0.27, T + 0.45, fz + 0.07], [c1 - 0.12, T + 0.45, fz + 0.07], [c1 - 0.05, T + 0.42, fz + 0.07], [c1 - 0.04, T + 0.34, fz + 0.07], [c1 - 0.04, T + 0.04, fz + 0.07]], 0.004, 8, 50);
  L.at(c1 - 0.03, T, fz + 0.07, () => { L.open('conical', 0.19, { of: S.water, level: 0.4, marks: false }); L.lathe(S.gum, [[0.021, 0.178], [0.026, 0.202], [0, 0.203]], 0, 0, 0, { n: 14 }); }); L.bent(S.gum, [[c1 - 0.015, T + 0.2, fz + 0.07], [c1 + 0.0, T + 0.27, fz + 0.07], [c1 + 0.12, T + 0.3, fz + 0.07], [c1 + 0.19, T + 0.28, fz + 0.07], [c1 + 0.2, T + 0.1, fz + 0.07]], 0.0052, 8, 30);
  const jar = (x, z, of) => L.at(x, T, z, () => { L.lathe(S.glass, L.soft([[0, 0.003], [0.046, 0], [0.05, 0.012], [0.042, 0.02], [0.042, 0.225], [0.05, 0.23], [0.05, 0.236]], 0.004), 0, 0, 0, { n: 24 }); if (of) { L.lathe(of, [[0, 0.02], [0.039, 0.022], [0.039, 0.222], [0, 0.222]], 0, 0, 0, { n: 20 }); L.slab(S.glass, 0.115, 0.004, 0.115, 0.004, 0.239, 0.003, 0.001); } });
  jar(c1 + 0.2, fz + 0.07, null); jar(c1 + 0.36, fz - 0.06, M.gasGreen); jar(c1 + 0.5, fz + 0.1, M.gasGreen); jar(c1 + 0.53, fz - 0.14, M.gasGreen);
  // NITRIC ACID: salts and acid in a retort, its long neck down into a receiver under a cold cloth, brown over the liquid.
  L.at(c2 - 0.3, T, fz + 0.02, () => { L.tripod(0.17, 0.075); L.bunsen({ h: 0.12 }); });
  { const X = c2 - 0.3, Y = T + 0.245, Z = fz + 0.02; L.lathe(S.glass, L.soft([[0, -0.072], [0.045, -0.06], [0.073, -0.02], [0.075, 0.015], [0.055, 0.055], [0.02, 0.072], [0.014, 0.1], [0.018, 0.104]], 0.012), X, Y, Z, { n: 28 }); L.lathe(M.gasBrown, L.soft([[0, -0.02], [0.07, -0.018], [0.07, 0.015], [0.05, 0.05], [0, 0.062]], 0.01), X, Y, Z, { n: 22 }); L.lathe(S.white, [[0, -0.068], [0.04, -0.058], [0.066, -0.026], [0.02, -0.02], [0, -0.019]], X, Y, Z, { n: 22 }); L.lathe(S.glass, [[0.012, 0.096], [0.011, 0.118], [0.016, 0.124], [0, 0.13]], X, Y, Z, { n: 12 });
    L.at(X + 0.03, Y + 0.045, Z, { rot: [0, 0, -H - 0.42] }, () => { L.lathe(S.glass, [[0.034, 0], [0.024, 0.06], [0.017, 0.2], [0.011, 0.36], [0.0095, 0.4]], 0, 0, 0, { n: 18 }); L.lathe(M.gasBrown, [[0.03, 0.004], [0.021, 0.06], [0.014, 0.2], [0.008, 0.37]], 0, 0, 0, { n: 14 }); });
    L.at(X + 0.455, T, Z, () => { L.ring(S.cork, 0.045, 0.014, 0, 0.014, 0); L.at(0.02, 0.016, 0, { rot: [0, 0, 0.42] }, () => L.open('round', 0.17, { of: S.straw, level: 0.3, marks: false })); }); L.at(X + 0.455, T + 0.115, Z, { ry: 0.3 }, () => L.hung(M.cloth, 0.1, 0.09, 0.09, 4)); }
  L.at(c2 + 0.52, T, fz - 0.14, () => L.bottle({ h: 0.27, kind: 'amber' })); L.at(c2 - 0.56, T, fz - 0.12, () => L.bottle({ h: 0.24, kind: 'clear', powder: true, of: S.white })); L.at(c2 + 0.1, T + 0.0012, fz + 0.25, () => L.spill(M.spillDark, 0.06, 8));
  // The two ducts meet over the cupboards and go out through the wall to the fan.
  const dy = room.top - 0.55; L.rod(M.lag, [c1 - 0.3, dy, fz - 0.08], [c2 + 0.3, dy, fz - 0.08], 0.17, 24); for (const x of [c1, 0.1, c2]) L.lathe(M.darkSteel, L.soft([[0.17, -0.02], [0.205, -0.02], [0.205, 0.02], [0.17, 0.02]], 0.004), x + 0.24, dy, fz - 0.08, { n: 24, rot: [0, 0, H] });

  // Behind the plate and to the right: flasks of the halogens, powders under water, flowers of sulfur, the little oxides; shelves between the lights.
  for (const [x, of, kind] of [[-0.75, M.gasGreen, 'green gas'], [-0.42, M.gasBrown, 'brown'], [-0.1, M.solPurple, 'violet']]) L.at(x, T, bz - 0.02, () => { L.ring(S.cork, 0.05, 0.013, 0, 0.013, 0); L.at(0, 0.014, 0, () => { L.open('round', 0.22, { of, level: kind === 'green gas' ? 0.95 : 0.24, stopper: true, marks: false }); }); });
  L.at(0.4, T, bz + 0.02, () => L.tubeRack(8, [{ of: M.solYellow, level: 0.4 }, { of: S.water, level: 0.4 }, { of: S.rust, level: 0.35, powder: true }, { of: M.solPurple, level: 0.4 }, {}, { of: S.water, level: 0.45 }, { of: S.straw, level: 0.4 }, {}])); L.at(0.85, T, bz + 0.05, { ry: -0.3 }, () => L.notebook());
  for (const [x, s] of [[3.45, 0.24], [3.68, 0.2]]) L.at(x, T, bz + 0.02, () => { L.bottle({ h: s, r: s * 0.26, of: S.water, full: 0.8, wideMouth: true }); for (let i = 0; i < 5; i++) L.rod(S.straw, [(i - 2) * s * 0.07, 0.014, (i % 2 - 0.5) * 0.02], [(i - 2) * s * 0.08, s * (0.4 + (i % 3) * 0.05), (i % 2 - 0.5) * 0.026], s * 0.03, 10); });
  L.at(4.05, T, bz + 0.06, () => L.basin(0.1, { of: S.yellow, level: 0.9 })); L.at(4.36, T, bz - 0.05, () => L.bottle({ h: 0.25, powder: true, of: S.rust })); L.at(4.62, T, bz + 0.07, () => L.mortar(0.06, S.yellow)); L.at(4.95, T, bz, () => { L.tripod(0.18); L.bunsen({ h: 0.14 }); L.at(0, 0.184, 0, () => L.crucible(0.06, { of: S.yellow })); });
  L.at(5.45, T, bz - 0.06, () => L.washBottle()); L.at(5.75, T, bz + 0.08, () => L.tubeRack(6, [{}, { of: M.solPink, level: 0.4 }, { of: M.solGreen, level: 0.4 }, { of: S.blue, level: 0.4 }, {}, { of: M.solYellow, level: 0.4 }])); L.at(6.35, T, bz, () => L.open('round', 0.24, { of: S.water, level: 0.35 })); L.at(6.62, T, bz + 0.15, { ry: 0.4 }, () => L.tongs());
  bottles(h, 4.75, 6.85, 11); bottles(h, -5.35, -4.7, 12);
  L.at(-4.9, T, bz, () => L.bottle({ h: 0.34, kind: 'amber' })); L.at(-4.6, T, bz - 0.05, () => L.bottle({ h: 0.34, kind: 'amber' })); L.at(-4.2, T, bz + 0.04, () => { L.stand(0.5); L.ringArm(0.27, 0.1, 0.04); L.at(0, 0.215, 0.1, () => L.funnel(0.052)); L.at(0, 0.021, 0.1, () => L.open('conical', 0.17, { of: S.straw, level: 0.35 })); }); L.at(-3.7, T, bz + 0.03, () => L.cylinder(0.3, { of: S.water, level: 0.5 })); L.at(-3.3, T, bz + 0.1, { ry: 0.5 }, () => L.papers(3));

  // THE CYLINDERS at the far end, yellow, in an iron crib with a chain across; a valve key hung by them, and a big one lying on its cradle.
  const wall = room.x1 - 0.06;
  for (const z of [-0.9, 2.35]) { L.slab(M.darkSteel, 0.06, 1.2, 0.06, wall - 0.52, 0.6, z, 0.005); L.slab(M.darkSteel, 0.55, 0.05, 0.05, wall - 0.27, 1.16, z, 0.004); L.slab(M.darkSteel, 0.14, 0.012, 0.14, wall - 0.52, 0.006, z, 0.003); }
  for (let i = 0; i < 8; i++) if (i !== 5) L.at(wall - 0.25 - (i % 2) * 0.06, 0, -0.64 + i * 0.37, { ry: -H + Math.sin(i * 4) * 0.5 }, () => L.gasCylinder(M.paintYellow, { h: 1.32, r: 0.125, reg: i === 2, band: i % 3 ? null : S.china }));
  for (let i = 0; i < 3; i++) chain(L, S.iron, [wall - 0.52, 1.0 - 0.03 * (i % 2), -0.9 + i * 1.0833], [wall - 0.52, 1.0 - 0.03 * ((i + 1) % 2), -0.9 + (i + 1) * 1.0833]); h.solid(wall - 0.28, 0.72, 0.34, 1.7);
  L.at(wall - 0.55, 0, 4.9, { rot: [H, 0, 0] }, () => L.at(0, -0.85, -0.42, () => { L.lathe(M.paintYellow, L.soft([[0, 0], [0.24, 0.02], [0.33, 0.1], [0.36, 0.1], [0.36, 0.03], [0.375, 0.03], [0.375, 1.67], [0.36, 1.67], [0.36, 1.6], [0.33, 1.6], [0.24, 1.68], [0, 1.7]], 0.02), 0, 0, 0, { n: 36 }); for (const y of [0.45, 1.25]) L.lathe(M.paintYellow, L.soft([[0.374, y - 0.03], [0.395, y - 0.02], [0.395, y + 0.02], [0.374, y + 0.03]], 0.006), 0, 0, 0, { n: 36 }); for (const s of [-1, 1]) { L.lathe(S.brass, L.soft([[0, 0], [0.022, 0], [0.022, 0.05], [0.012, 0.06], [0.012, 0.085], [0, 0.088]], 0.003), s * 0.11, 1.68, 0, { n: 14 }); } }));
  for (const z of [4.5, 5.3]) { L.board(0.78, 0.14, 0.14, wall - 0.55, 0.07, z, { grain: 'x', mat: M.timber, c: 0.01 }); for (const s of [-1, 1]) L.slab(M.timber, 0.16, 0.12, 0.12, wall - 0.55 + s * 0.3, 0.18, z, 0.01, [0, 0, s * 0.7]); } h.solid(wall - 0.5, 4.9, 0.44, 0.92);

  // Sulfur in its boarded bin, a shovel in it.
  const sx = 7.5, sz = room.z1 - 0.75; for (const s of [-1, 1]) { L.board(1.9, 0.66, 0.045, sx, 0.34, sz + s * 0.66, { grain: 'x', mat: M.crate }); L.board(0.045, 0.66, 1.28, sx + s * 0.93, 0.34, sz, { grain: 'z', mat: M.crate }); } for (const a of [-0.9, 0, 0.9]) L.board(0.09, 0.72, 0.03, sx + a, 0.36, sz - 0.7, { grain: 'y', mat: M.crate });
  G.heap(g, 0.86, 0.46, S.yellow, sx, 0.34, sz, { rz: 0.58, lumps: 26, size: 0.8, spill: -0.12 }); h.solid(sx, sz, 1.0, 0.72); L.at(sx + 1.25, 0.007, sz - 0.5, () => L.spill(M.spillDark, 0.14, 12));

  // THE WASHROOM END. The sink stands on the right wall in its own frame, so this is its mirror: a stoneware trough on brick piers by the left wall under two taps, a wooden board, towels.
  L.at(room.x0 + 0.02, 0, 2.15, { ry: H }, () => {
    L.slab(S.bisque, 3.0, 1.0, 0.008, 0, 1.4, 0.0, 0); L.tiles(M.tile, -1.5, 1.5, 0.9, 1.9, 0.004, { seed: 41 }); 
    L.at(-0.66, 0.86, 0.31, () => L.sink(1.24, 0.56, 0.34)); L.at(0.66, 0.86, 0.31, () => L.sink(1.24, 0.56, 0.34)); for (const x of [-0.95, -0.4, 0.4, 0.95]) L.at(x, 1.16, 0.014, () => { L.lathe(S.brass, L.soft([[0, 0], [0.026, 0], [0.026, 0.006], [0.011, 0.01], [0.011, 0.06]], 0.002), 0, 0, 0, { n: 16, rot: [H, 0, 0] }); L.bent(S.brass, [[0, 0, 0.05], [0, 0.002, 0.13], [0, -0.02, 0.16], [0, -0.06, 0.165]], 0.0105, 10, 16); L.rod(S.brass, [0, 0.008, 0.08], [0, 0.05, 0.08], 0.006, 8); for (const q of [0, H]) L.rod(S.brass, [-0.028 * Math.cos(q), 0.052, 0.08 - 0.028 * Math.sin(q)], [0.028 * Math.cos(q), 0.052, 0.08 + 0.028 * Math.sin(q)], 0.0045, 8); });
    L.rod(M.copper, [-1.35, 1.16, 0.02], [1.35, 1.16, 0.02], 0.011, 10); L.rod(M.copper, [1.35, 1.16, 0.02], [1.35, 2.6, 0.02], 0.011, 10); L.at(0.05, 0.875, 0.5, () => { L.slab(S.yellow, 0.095, 0.03, 0.06, 0, 0.015, 0, 0.011); });
    L.board(2.0, 0.05, 0.03, 0, 2.06, 0.016, { grain: 'x' }); for (let i = 0; i < 5; i++) { const x = -0.8 + i * 0.4; L.rod(M.joinery, [x, 2.05, 0.03], [x, 2.085, 0.12], 0.009, 9); if (i % 2 === 0) L.at(x, 2.07, 0.085, () => L.hung(M.cloth, 0.3, 0.55, 0.38, i + 2)); }
  }); h.solid(room.x0 + 0.34, 2.15, 0.34, 1.52); for (const s of [-1.2, 0, 1.2]) k.box(g, [0.5, 0.52, 0.25], M.firebrickWall, [room.x0 + 0.3, 0.26, 2.15 + s]);
  // Everything the floors are washed with, on one rack; and the tub, as it was left, with the mop in it.
  L.at(room.x0 + 0.02, 0, 5.45, { ry: H }, () => {
    const W = 2.6; for (const x of [-W / 2, 0, W / 2]) for (const z of [0.05, 0.47]) L.slab(M.steel, 0.04, 1.9, 0.04, x, 0.95, z, 0.004); for (const y of [0.34, 1.02, 1.66]) { L.board(W + 0.04, 0.03, 0.48, 0, y - 0.015, 0.26, { grain: 'x', mat: M.timber }); L.slab(M.steel, W, 0.04, 0.012, 0, y - 0.02, 0.495, 0.002); }
    for (let i = 0; i < 8; i++) L.at(-1.12 + i * 0.32, 1.035, 0.25 + (i % 2) * 0.05, { ry: Math.sin(i * 3) * 0.4 }, () => L.bottle({ h: 0.36, kind: i % 3 === 1 ? 'white' : i % 3 ? 'amber' : 'green', of: S.straw, full: 0.5 + (i % 4) * 0.1, stop: 'cork' })); for (let i = 0; i < 9; i++) if (i !== 6) L.at(-1.15 + i * 0.285, 1.675, 0.26, { ry: Math.sin(i * 5) * 0.4 }, () => L.bottle({ h: 0.27, kind: i % 2 ? 'white' : 'clear', powder: i % 2 === 0, of: S.white, full: 0.6 }));
  }); for (const z of [4.5, 5.15, 5.85, 6.45]) carboy(h, room.x0 + 0.34, 0.34, z, 0.86); h.solid(room.x0 + 0.3, 5.45, 0.32, 1.36);
  const ux = -4.2, uz = 7.1;
  L.lathe(M.steel, L.soft([[0, 0.02], [0.3, 0.02], [0.3, 0], [0.315, 0.01], [0.4, 0.38], [0.42, 0.385], [0.42, 0.4], [0.395, 0.4], [0.31, 0.05], [0, 0.04]], 0.006), ux, 0, uz, { n: 40 }); for (const y of [0.12, 0.3]) L.ring(M.steel, 0.318 + (y - 0.01) * 0.23, 0.006, ux, y, uz, [H, 0, 0], TAU, 40); for (const s of [-1, 1]) L.bent(S.iron, [[ux + s * 0.4, 0.34, uz - 0.06], [ux + s * 0.45, 0.36, uz - 0.05], [ux + s * 0.455, 0.37, uz], [ux + s * 0.45, 0.36, uz + 0.05], [ux + s * 0.4, 0.34, uz + 0.06]], 0.006, 7, 14); L.lathe(M.acid, [[0.367, 0.27], [0, 0.271]], ux, 0, uz, { n: 32 });
  L.at(ux + 0.1, 0.2, uz + 0.05, { rot: [0.05, 0, -0.34] }, () => { L.rod(M.joinery, [0, 0.05, 0], [0, 1.45, 0], 0.013, 12); L.lathe(M.cloth, L.soft([[0.014, 0.16], [0.05, 0.1], [0.1, 0.0], [0.085, -0.03], [0, -0.02]], 0.01), 0, 0, 0, { n: 16 }); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; L.bent(M.cloth, [[Math.cos(a) * 0.02, 0.14, Math.sin(a) * 0.02], [Math.cos(a) * 0.08, 0.08, Math.sin(a) * 0.08], [Math.cos(a) * (0.11 + (i % 3) * 0.012), -0.01, Math.sin(a) * 0.12]], 0.0085, 6, 12); } });
  h.round(ux, uz, 0.45); G.piece(g, 'jug', ux + 0.75, 0, uz + 0.2, { ry: 1.2 }); G.piece(g, 'jug', ux + 0.95, 0, uz - 0.08, { ry: 2.9, tint: TINT.pale }); G.piece(g, 'bucket', -2.5, 0, room.z1 - 0.5, { ry: 0.5, scale: 0.85 }); h.round(-2.5, room.z1 - 0.5, 0.28); h.round(ux + 0.85, uz + 0.05, 0.28); L.at(ux + 0.15, 0.007, uz - 0.75, () => L.spill(M.spillDark, 0.34, 17, { long: 1.5, drops: 12 }));

  // A drench shower by the door, its chain in reach.
  { const x = 0.7, z = room.z1 - 0.14; L.rod(M.paintGreen, [x, 0.02, z], [x, 2.5, z], 0.021, 14); L.bent(M.paintGreen, [[x, 2.48, z], [x, 2.6, z - 0.05], [x, 2.62, z - 0.2], [x, 2.62, z - 0.52]], 0.021, 12, 18); L.lathe(S.brass, L.soft([[0.11, 0], [0.115, 0.01], [0.03, 0.075], [0.022, 0.11], [0, 0.112]], 0.004), x, 2.49, z - 0.52, { n: 28 }); L.lathe(S.ink, [[0.108, 0], [0, 0.0005]].reverse(), x, 2.488, z - 0.52, { n: 24 }); for (const y of [0.5, 1.9]) L.slab(M.darkSteel, 0.09, 0.03, 0.14, x, y, z + 0.06, 0.004); L.slab(S.iron, 0.012, 0.01, 0.2, x + 0.05, 2.5, z - 0.1, 0.002); chain(L, S.iron, [x + 0.05, 2.49, z - 0.19], [x + 0.05, 1.56, z - 0.19]); L.ring(S.brass, 0.035, 0.005, x + 0.05, 1.525, z - 0.19, [0, 0.4, 0], TAU, 20); }
  h.round(0.7, room.z1 - 0.14, 0.08);
  pegs(h, 'z1', -0.75, 5, ['rubber', 'gloves', 'rubber', 'gloves', 'rubber']); conduit(h, 'x0', 0.9, 8.3, 3.45, [3.9]); conduit(h, 'z1', -5.7, 1.9, 3.45, [1.45]); conduit(h, 'z1', 6.1, 9.7, 3.45, []); radiator(h, 'x0', -1.15, 9); clock(h, 'z1', -3.1, 2.5);
  h.hang(-2.9, 4.6, 3.7); h.hang(6.2, 4.2, 3.7);
  return finish(h);
}
