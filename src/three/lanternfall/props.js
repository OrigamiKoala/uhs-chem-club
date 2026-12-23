/**
 * lanternfall/props.js — Everything that stands on the ice but is not a bench.
 *
 * The aurora masts, the camps, the sled, the comms mast, the lantern road and the pad the Avalon lands on. (The hosts the
 * benches are built into, with the crawler, are `stations.js`.) Each builder takes the world's `ctx` (its materials,
 * its `own()` and its lamp list) and returns ONE group in the landmark's own
 * frame, so the overlap check can measure it as the single object it is.
 *
 * ONLY LAMPS ARE LIT. The lanterns are the only warm light in a world of cold colour. A lantern pushes a `lampMark` and
 * never a PointLight (the world pools them: see `lamp-pool.js`).
 *
 * Every footprint here is inside the radius the layout generator reserved for
 * it (`tools/gen-lanternfall-layout.mjs`), and `verify:lanternfall` measures
 * the built result to prove it.
 */

import * as THREE from 'three';
import { Buckets, rng } from './kit.js';
import { pieceGeometry } from './pictures.js';
import { fbm2, smooth } from './glacier-plan.js';

/** One landmark: the pieces in `b` as one group, one mesh a material. */
const landmark = (ctx, b, name) => b.build(ctx.M, name, { phys: null, shadows: ctx.t4 });

/** A scanned piece (`world-data/lanternfall-props.json`) standing at `p`, turned `yaw`, `s` times its size. */
function piece(b, key, name, p, yaw = 0, s = 1, tip = 0) {
  const g = pieceGeometry(name);
  if (tip) g.rotateZ(tip);
  g.scale(s, s, s).rotateY(yaw).translate(...p);
  return b.add(key, g);
}

/** A turned part from its half-profile `[[radius, height], ...]`. */
function turned(b, key, pts, p, seg = 14) {
  const g = new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(Math.max(0, q[0]), q[1])), seg);
  g.translate(...p);
  return b.add(key, g);
}

/**
 * Snow drifted against the foot of something standing on it, from `r0` out to `r` and up to `h`: scoured low on the windward side (the west), long
 * and higher behind, uneven all round. Its rim lies a little below the ground, so a slope never shows its edge.
 */
function snowDrift(b, x, z, r0, r, h, seed = 1, seg = 20) {
  b.sheet('snow', seg, 6, (u, v) => {
    const a = -u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), lee = 0.5 + 0.5 * c;
    const n = fbm2(c * 1.6 + seed * 3.1, s * 1.6 + 7, 131, 3), out = r0 + (r - r0) * v * (0.62 + 0.38 * lee) * (0.8 + 0.2 * n);
    return [x + c * out, h * Math.pow(1 - v, 1.7) * (0.45 + 0.55 * lee) * (0.6 + 0.8 * n) - 0.06 * v, z + s * out];
  });
}

/* ------------------------------------------------------------------- masts */

/** An aurora watch mast: a braced lattice of steel angle, tapering, with a crossbar and the all-sky camera's bowl at the top. */
export function buildAuroraMast(ctx) {
  const b = new Buckets(), H = 13.5, bays = 9, half = y => 0.62 - 0.44 * (y / H);
  const at = (i, y) => { const h = half(y), [sx, sz] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i % 4]; return [sx * h, y, sz * h]; };
  for (let i = 0; i < 4; i++) {
    b.beam('mastSteel', at(i, 0.1), at(i, H), 0.075, 0.075);
    for (let k = 0; k < bays; k++) {
      // Bays shorten toward the top as the faces narrow.
      const y = t => 0.35 + (H - 0.5) * (1 - Math.pow(1 - t / bays, 1.25)), y0 = y(k), y1 = y(k + 1);
      b.rod('mastSteel', at(i, y1), at(i + 1, y1), 0.018, 5);
      b.rod('mastSteel', at(i, y0), at(i + 1, y1), 0.014, 5);
      b.rod('mastSteel', at(i + 1, y0), at(i, y1), 0.014, 5);
    }
    // The foot: a plate bolted to a block.
    const f = at(i, 0);
    b.box('steelOut', [0.26, 0.04, 0.26], [f[0], 0.15, f[2]]);
    b.chunk('footing', [0.42, 0.36, 0.42], [f[0], -0.04, f[2]], null, { round: 0.2, wear: 0.02, cell: 0.2 });
  }
  b.box('steelOut', [0.62, 0.05, 0.62], [0, H + 0.02, 0]);
  b.rod('mastSteel', [-2, H - 0.6, 0], [2, H - 0.6, 0], 0.035, 8);
  for (const s of [-1, 1]) {
    b.rod('mastSteel', [s * 0.25, H - 1.6, 0], [s * 1.5, H - 0.62, 0], 0.016, 5);
    // A whip and a cup of a wind gauge at each end.
    b.rod('mastSteel', [s * 1.92, H - 0.6, 0], [s * 1.92, H + 0.1, 0], 0.012, 5);
    for (let k = 0; k < 3 && s > 0; k++) {
      const a = k * 2.094;
      b.rod('mastSteel', [s * 1.92, H + 0.1, 0], [s * 1.92 + Math.cos(a) * 0.17, H + 0.1, Math.sin(a) * 0.17], 0.006, 4);
      b.add('steelOut', new THREE.SphereGeometry(0.045, 8, 6).translate(s * 1.92 + Math.cos(a) * 0.19, H + 0.1, Math.sin(a) * 0.19));
    }
    if (s < 0) b.box('steelOut', [0.34, 0.16, 0.01], [s * 1.92 + 0.1, H + 0.04, 0]);
  }
  // The bowl, turned up to the sky, and the camera on three legs over it.
  turned(b, 'steelOut', [[0, 0.02], [0.3, 0.05], [0.52, 0.16], [0.66, 0.34], [0.68, 0.34], [0.55, 0.12], [0.3, 0.0], [0.12, -0.06], [0.1, -0.12]], [0, H + 0.16, 0], 24);
  for (let k = 0; k < 3; k++) { const a = k * 2.094 + 0.4; b.rod('mastSteel', [Math.cos(a) * 0.62, H + 0.48, Math.sin(a) * 0.62], [Math.cos(a) * 0.05, H + 1.0, Math.sin(a) * 0.05], 0.01, 5); }
  b.cyl('steelOut', 0.06, 0.06, 0.2, 12, [0, H + 1.04, 0]);
  // The cable down one leg, and the box it goes to.
  b.box('steelOut', [0.34, 0.46, 0.2], [half(1.3) * 0, 1.45, half(1.4) + 0.1]);
  b.rod('rubber', [0.1, 1.65, half(1.6) + 0.04], [0.08, H - 0.2, half(H) + 0.02], 0.014, 5);
  snowDrift(b, 0, 0, 0.0, 1.04, 0.2, 2);
  return landmark(ctx, b, 'aurora-mast');
}

/** The comms mast: a tube in three lengths, stayed, with its folded dipoles and a whip. */
export function buildCommsMast(ctx) {
  const b = new Buckets(), H = 9;
  for (const [y0, y1, r] of [[0.2, 3.4, 0.075], [3.3, 6.4, 0.058], [6.3, H, 0.042]]) {
    b.cyl('mastSteel', r, r, y1 - y0, 12, [0, (y0 + y1) / 2, 0]);
    b.cyl('steelOut', r + 0.022, r + 0.022, 0.1, 12, [0, y1 - 0.05, 0]);
  }
  for (let y = 1.2; y < 7.6; y += 0.42) b.rod('mastSteel', [y % 0.84 < 0.42 ? -0.19 : 0.02, y, 0], [y % 0.84 < 0.42 ? -0.02 : 0.19, y, 0], 0.011, 5);
  // Three folded dipoles on arms, and the whip.
  [4.1, 6.0, 7.9].forEach((y, k) => {
    const s = k % 2 ? -1 : 1;
    b.rod('mastSteel', [0, y, 0], [s * 0.62, y, 0], 0.016, 6);
    b.rod('mastSteel', [s * 0.62, y - 0.5, 0], [s * 0.62, y + 0.5, 0], 0.011, 6);
    b.rod('mastSteel', [s * 0.7, y - 0.5, 0], [s * 0.7, y + 0.5, 0], 0.011, 6);
    for (const e of [-0.5, 0.5]) b.rod('mastSteel', [s * 0.62, y + e, 0], [s * 0.7, y + e, 0], 0.011, 6);
  });
  b.rod('mastSteel', [0, H, 0], [0.03, H + 1.7, 0.01], 0.008, 5);
  for (let i = 0; i < 6; i++) {
    const a = (i % 3) * Math.PI * 2 / 3 + 0.4, top = i < 3 ? H * 0.9 : H * 0.5, x = Math.cos(a) * 1.25, z = Math.sin(a) * 1.25;
    b.rod('rope', [Math.cos(a) * 0.06, top, Math.sin(a) * 0.06], [x, 0.16, z], 0.007, 4);
    if (i < 3) { b.rod('steelOut', [x * 0.985, -0.2, z * 0.985], [x * 1.01, 0.2, z * 1.01], 0.016, 6); snowDrift(b, x, z, 0, 0.26, 0.07, i + 5, 10); }
  }
  b.box('steelOut', [0.5, 0.05, 0.5], [0, 0.2, 0]);
  b.chunk('footing', [0.62, 0.3, 0.62], [0, 0.03, 0], null, { round: 0.2, wear: 0.02, cell: 0.2 });
  b.box('steelOut', [0.26, 0.36, 0.16], [0, 1.3, 0.14]);
  snowDrift(b, 0, 0, 0.1, 0.72, 0.2, 3);
  return landmark(ctx, b, 'comms-mast');
}

/* ------------------------------------------------------------ the lantern road */

/**
 * One lantern post: a steel tube set in the snow, not quite upright, a bracket, and a storm lantern hung from it.
 * The glass is the one emissive thing; the lamp itself is a `lampMark` the world
 * pools, so no prop in the world ever owns a PointLight.
 */
export function buildLanternPost(ctx, index = 0) {
  const b = new Buckets(), r = rng(index * 71 + 9), H = 3.4, X = 0.5, Y = H - 0.43;
  const lx = (r() - 0.5) * 0.09, lz = (r() - 0.5) * 0.09;
  b.rod('mastSteel', [-lx, -0.25, -lz], [0, H, 0], 0.046, 12);
  b.cyl('steelOut', 0.056, 0.056, 0.05, 12, [0, H, 0]);
  // The bracket: an arm, its stay, a hook.
  b.rod('mastSteel', [0, H - 0.12, 0], [X + 0.05, H - 0.06, 0], 0.017, 8);
  b.rod('mastSteel', [0, H - 0.52, 0], [X - 0.12, H - 0.08, 0], 0.012, 6);
  b.rod('mastSteel', [X, H - 0.07, 0], [X, H - 0.15, 0], 0.007, 5);
  for (const y of [H - 0.12, H - 0.52]) b.cyl('steelOut', 0.055, 0.055, 0.05, 12, [0, y, 0]);
  // The lantern: tank, burner, glass, chimney cap, the two tubes up its sides, the wire round the glass, the bail.
  const p = [X, Y, 0];
  turned(b, 'steelOut', [[0, -0.2], [0.098, -0.2], [0.104, -0.185], [0.104, -0.14], [0.085, -0.122], [0.05, -0.11], [0.05, -0.085], [0.06, -0.078]], p, 18);
  turned(b, 'lantern', [[0.045, -0.08], [0.074, -0.045], [0.083, 0.0], [0.072, 0.05], [0.05, 0.088], [0.045, 0.095]], p, 18);
  turned(b, 'steelOut', [[0.056, 0.085], [0.066, 0.095], [0.05, 0.12], [0.052, 0.15], [0.085, 0.165], [0.08, 0.178], [0.03, 0.198], [0, 0.2]], p, 18);
  for (const s of [-1, 1]) {
    b.rod('steelOut', [X + s * 0.09, Y - 0.16, 0], [X + s * 0.118, Y - 0.03, 0], 0.009, 6);
    b.rod('steelOut', [X + s * 0.118, Y - 0.03, 0], [X + s * 0.108, Y + 0.09, 0], 0.009, 6);
    b.rod('steelOut', [X + s * 0.108, Y + 0.09, 0], [X + s * 0.05, Y + 0.14, 0], 0.009, 6);
    b.rod('mastSteel', [X + s * 0.112, Y + 0.06, 0], [X + s * 0.07, Y + 0.24, 0], 0.0035, 4);
    b.rod('mastSteel', [X + s * 0.07, Y + 0.24, 0], [X, Y + 0.285, 0], 0.0035, 4);
  }
  for (const y of [-0.02, 0.04]) b.add('mastSteel', new THREE.TorusGeometry(0.088, 0.003, 4, 18).rotateX(Math.PI / 2).translate(X, Y + y, 0));
  snowDrift(b, 0, 0, 0.03, 0.5, 0.16, index, 14);
  const g = landmark(ctx, b, 'lantern-post');

  const mark = new THREE.Object3D();
  mark.position.set(X, Y, 0);
  mark.userData.lamp = { color: 0xe6a443, intensity: 6, distance: 14, decay: 1.6 };
  g.add(mark);
  ctx.lamps.push(mark);
  g.rotation.y = (index * 2.399) % (Math.PI * 2);
  return g;
}

/* ------------------------------------------------------------------- camps */

/**
 * A pyramid tent on four poles: cloth drawn tight along the poles and blown a little hollow between them, wrinkled where it is
 * pegged, a sleeve to go in by, and snow shovelled on its valance to hold it down.
 */
function pyramidTent(b, x, z, s, yaw, seed) {
  const H = 1.95 * s, half = 0.86 * s, tip = 0.07, c = Math.cos(yaw), q = Math.sin(yaw);
  const put = (lx, y, lz) => [x + lx * c + lz * q, y, z - lx * q + lz * c];
  for (let f = 0; f < 4; f++) {
    const a = f * Math.PI / 2, dx = Math.cos(a), dz = Math.sin(a);
    b.sheet('tentOut', 14, 14, (u, v) => {
      const w = half + (tip - half) * v, t = u * 2 - 1, slack = Math.cos(t * Math.PI / 2) * Math.sin(Math.PI * Math.min(1, v * 0.9 + 0.05));
      const crease = (fbm2(t * 3.1 + f * 7, v * 4 + seed, 141, 3) - 0.5) * 0.075 * slack + Math.sin((t * 9 + v * 4) + seed) * 0.012 * Math.pow(1 - v, 3) * Math.cos(t * Math.PI / 2);
      const n = w - 0.085 * s * slack + crease;
      return put(dx * n - dz * w * t, 0.02 + (H - 0.02) * v, dz * n + dx * w * t);
    });
    // The pole's sleeve down the corner, its end out of the top, and a guy from the middle of the side.
    const k = (dx - dz), m = (dz + dx);
    b.rod('tentOut', put(k * half, 0, m * half), put(k * tip, H, m * tip), 0.022, 6);
    b.rod('timberOut', put(k * tip, H - 0.02, m * tip), put(-k * 0.02, H + 0.2 * s, -m * 0.02), 0.018, 6);
    const gx = dx * half * 0.62, gz = dz * half * 0.62, gy = H * 0.36, ex = dx * (half + 0.42), ez = dz * (half + 0.42);
    if (f) { b.rod('rope', put(gx, gy, gz), put(ex, 0.05, ez), 0.005, 4); b.rod('timberOut', put(ex * 1.02, -0.1, ez * 1.02), put(ex * 0.99, 0.12, ez * 0.99), 0.013, 5); }
  }
  // The sleeve: a tube of cloth sewn into the front, its mouth gathered and tied.
  b.sheet('tentOut', 18, 7, (u, v) => {
    const a = -u * Math.PI * 2, R = 0.31 * s * (1 - 0.62 * smooth(0.45, 1, v)) * (1 + 0.07 * Math.sin(a * 6 + seed) * v);
    return put(half * 0.62 + v * 0.46 * s, 0.52 * s + Math.sin(a) * R - v * v * 0.13, Math.cos(a) * R);
  });
  // Snow over the valance.
  b.sheet('snow', 40, 6, (u, v) => {
    const a = -u * Math.PI * 2, sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), n = fbm2(Math.cos(a) * 2.2 + seed, Math.sin(a) * 2.2, 143, 3);
    const R = Math.min(sq, 1.25) * half * 0.97 + v * (0.3 + 0.24 * n), y = (0.1 + 0.26 * n) * Math.sin(Math.PI * (0.32 + 0.68 * v)) - 0.07 * v;
    return put(Math.cos(a) * R, y, Math.sin(a) * R);
  });
}

export function buildCamp(ctx, rotY = 0, seed = 1) {
  const b = new Buckets(), r = rng(seed * 311 + 7);
  pyramidTent(b, -1.15, -0.4, 1, 1.9 + r() * 0.4, seed);
  pyramidTent(b, 1.05, 0.5, 0.88, 1.2 + r() * 0.4, seed + 4);
  // Stores by the tents: a fuel drum, boxes, a can and a spade stuck in the snow.
  piece(b, 'propsOut', 'drum', [0.2, -0.05, -1.25], r() * 6, 0.92);
  snowDrift(b, 0.2, -1.25, 0.2, 0.62, 0.3, seed + 1, 14);
  const y = 0.3 + r() * 0.4;
  piece(b, 'propsOut', 'crate', [-0.45, -0.03, 1.2], y);
  piece(b, 'propsOut', 'crate', [-0.42, 0.31, 1.19], y + 0.22, 0.82);
  piece(b, 'propsOut', 'can', [0.18, -0.03, 1.45], 1 + r() * 2, 0.85);
  snowDrift(b, -0.42, 1.2, 0.3, 0.75, 0.2, seed + 2, 14);
  piece(b, 'propsOut', 'spade', [-0.05, -0.2, 0.55], r() * 3, 1, 0.12);
  const g = landmark(ctx, b, 'camp');
  g.rotation.y = rotY;
  return g;
}

/** A Nansen sledge: ash runners turned up at the front, bridges lashed on uprights, slats, a load roped down under canvas. */
export function buildSled(ctx, rotY = 0) {
  const b = new Buckets(), L = 1.12;
  for (const s of [-1, 1]) {
    const z = s * 0.3, run = [[-L, 0.02], [-0.6, 0.0], [0.45, 0.0], [0.72, 0.05], [0.92, 0.17], [1.04, 0.33]];
    for (let i = 1; i < run.length; i++) b.beam('timberOut', [run[i - 1][0], run[i - 1][1] + 0.02, z], [run[i][0] + 0.01, run[i][1] + 0.02, z], 0.085, 0.032);
    for (const x of [-0.85, -0.35, 0.15, 0.6]) {
      b.beam('timberOut', [x, 0.03, z], [x, 0.22, z * 0.9], 0.03, 0.045);
      b.cyl('rope', 0.032, 0.032, 0.04, 8, [x, 0.2, z * 0.9]);
    }
    b.beam('timberOut', [-1.02, 0.25, z * 0.92], [0.72, 0.25, z * 0.92], 0.035, 0.035);
    b.beam('timberOut', [0.7, 0.25, z * 0.92], [1.04, 0.35, z], 0.032, 0.032);
    // The bar at the back to steer it by.
    b.beam('timberOut', [-0.86, 0.24, z * 0.9], [-1.06, 0.92, z * 0.86], 0.034, 0.034);
  }
  b.rod('timberOut', [-1.06, 0.92, -0.3], [-1.06, 0.92, 0.3], 0.018, 8);
  b.rod('timberOut', [1.05, 0.35, -0.31], [1.05, 0.35, 0.31], 0.018, 8);
  for (const x of [-0.85, -0.35, 0.15, 0.6]) b.beam('timberOut', [x, 0.225, -0.3], [x, 0.225, 0.3], 0.045, 0.03);
  for (const z of [-0.2, -0.07, 0.07, 0.2]) b.beam('timberOut', [-1.0, 0.255, z], [0.72, 0.255, z], 0.07, 0.014);
  // The load: a box, and what is under the canvas; three ropes over it.
  piece(b, 'propsOut', 'box', [-0.3, 0.265, 0], 0, 0.72);
  b.chunk('tarpOut', [0.72, 0.34, 0.5], [0.33, 0.43, 0], null, { seed: 7, round: 0.7, wear: 0.06, cell: 0.07 });
  b.chunk('tentOut', [0.8, 0.2, 0.26], [-0.32, 0.7, 0.01], null, { seed: 8, round: 0.9, wear: 0.035, cell: 0.06 });
  for (const [x, h] of [[-0.55, 0.81], [-0.1, 0.81], [0.2, 0.61], [0.5, 0.61]]) {
    const w = 0.265;
    b.rod('rope', [x, 0.25, -w - 0.01], [x + 0.02, h - 0.14, -w + 0.015], 0.008, 5);
    b.rod('rope', [x + 0.02, h - 0.14, -w + 0.015], [x + 0.03, h, -0.1], 0.008, 5);
    b.rod('rope', [x + 0.03, h, -0.1], [x + 0.02, h, 0.1], 0.008, 5);
    b.rod('rope', [x + 0.02, h, 0.1], [x, h - 0.14, w - 0.015], 0.008, 5);
    b.rod('rope', [x, h - 0.14, w - 0.015], [x - 0.02, 0.25, w + 0.01], 0.008, 5);
  }
  snowDrift(b, -0.3, 0, 0.1, 0.9, 0.12, 9, 16);
  const g = landmark(ctx, b, 'sled');
  g.rotation.y = rotY;
  return g;
}

/* --------------------------------------------------------------- the pad */

/** The pad the Avalon lands on: planks of pressed steel pinned on the snow, painted, blown over at the rim (`surfaces.js` padLook). */
export function buildLandingPad(ctx, field) {
  const g = new THREE.Group();
  const R = field.PAD_R;
  // Sit cleanly 4 cm above the raised terrain apron (`PAD_TOP`) so the snow never z-fights through the deck.
  const deckTop = field.PAD_TOP + 0.04;
  // Snow banked on the rim, from under the ground up onto the deck's edge, ragged.
  const b = new Buckets();
  b.sheet('snow', 120, 7, (u, v) => {
    const a = -u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), n = fbm2(c * 7 + 9, s * 7, 151, 3), oct = Math.cos(Math.PI / 8) / Math.cos(((((a % 0.7854) + 0.7854) % 0.7854) - Math.PI / 8));
    const inner = R * oct - 0.5 - n * 1.0, d = inner + v * (R * oct + 0.75 - inner);
    return [c * d, (deckTop - 0.02) + (0.035 + 0.12 * n) * Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.95)) - (deckTop + 0.02) * smooth(0.62, 1, v), s * d];
  });
  const deckGeo = new THREE.CylinderGeometry(R, R + 0.05, 0.3, 8, 1);
  deckGeo.rotateY(Math.PI / 8).translate(0, deckTop - 0.15, 0);
  b.add('deck', deckGeo);
  // Flush perimeter lamps, dark: the pad is cold.
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8, x = Math.cos(a) * (R - 0.75), z = Math.sin(a) * (R - 0.75);
    turned(b, 'steelOut', [[0.15, 0], [0.13, 0.022], [0.09, 0.03], [0.085, 0.02], [0, 0.018]], [x, deckTop, z], 16);
    turned(b, 'glassDark', [[0.085, 0.018], [0.05, 0.03], [0, 0.034]], [x, deckTop, z], 12);
  }
  g.add(b.build(ctx.M, 'landing-pad', { phys: 'ground', shadows: false }));
  return g;
}
