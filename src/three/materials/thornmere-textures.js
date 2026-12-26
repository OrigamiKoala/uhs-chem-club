/**
 * thornmere-textures.js — Procedural PBR sets for Thornmere, the tar swamps.
 *
 * Same contract as the other worlds' sets: each function takes `{ size, seed }` and returns `{ albedo, height, roughness, ao,
 * normalStrength }` canvases for `buildMaterial`. Maps come off one height field.
 *
 *   crackedPitch  the ground: hardened pitch broken into plates, pale so the terrain's own vertex colours tint it
 *   ribbedBark    the bark of the great stumps: deep vertical furrows, plates between them
 */

import { texSize, heightField, readHeight, writeField, canvas2d, heightToAO, fbm, worley, hashStr } from './pbr-kit.js';

const hex = h => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = v => Math.max(0, Math.min(1, v));

function paint(S, fn) {
  const c = canvas2d(S, S);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const rgb = fn(i, i % S, (i / S) | 0);
    for (let k = 0; k < 3; k++) img.data[i * 4 + k] = Math.max(0, Math.min(255, rgb[k]));
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function surface(S, height, colour, { aoRadius = 6, aoStrength = 1.2, normalStrength = 2.4 } = {}) {
  const hf = readHeight(height);
  const rough = new Float32Array(S * S);
  const albedo = paint(S, (i, x, y) => colour(hf.data[i], x / S, y / S, (r) => { rough[i] = clamp01(r); }));
  return {
    albedo, height,
    roughness: writeField({ data: rough, w: S, h: S }),
    ao: heightToAO(height, { radius: Math.max(3, aoRadius), strength: aoStrength }),
    normalStrength
  };
}

/** Hardened pitch: plates a hand wide to a stride wide, cracks between them, a little grit. Pale: the terrain's colours tint it. */
export function crackedPitch(opts = {}) {
  const { size = texSize(512), seed = 23 } = opts;
  const S = size;
  const sd = hashStr(`crackedpitch${seed}`);
  const height = heightField(S, (u, v) => {
    const big = worley(u * 5, v * 5, 5, sd);
    const small = worley(u * 14, v * 14, 14, sd ^ 9);
    const grain = fbm(u * 30, v * 30, { octaves: 3, period: 30, seed: sd ^ 5 });
    return 0.25 + Math.min(1, big.border * 4.0) * 0.4 + Math.min(1, small.border * 3.0) * 0.18 + (grain - 0.5) * 0.14;
  });
  const [crack, plate, bloom] = [hex('#4a4640'), hex('#c9c2b4'), hex('#e6dfd0')];
  return surface(S, height, (h, u, v, rough) => {
    let c = mix(crack, plate, clamp01((h - 0.3) * 2.4));
    c = mix(c, bloom, clamp01(fbm(u * 5, v * 5, { octaves: 3, period: 5, seed: sd ^ 0x71 }) - 0.55) * 1.2 * clamp01((h - 0.45) * 3));
    rough(0.55 + h * 0.4);
    return c;
  }, { normalStrength: 2.8 });
}

/** Bark: furrows running up the trunk, plates of bark between them, lichen in the furrows. */
export function ribbedBark(opts = {}) {
  const { size = texSize(512), seed = 7, tint = ['#1c1814', '#5a4a3a', '#7a6a52'] } = opts;
  const S = size;
  const sd = hashStr(`ribbedbark${seed}`);
  const height = heightField(S, (u, v) => {
    const wob = fbm(u * 3, v * 2, { octaves: 2, period: 3, seed: sd }) * 0.12;
    const rib = Math.abs(Math.sin((u + wob) * Math.PI * 9));
    const plate = worley(u * 9, v * 3, 9, sd ^ 3);
    const grain = fbm(u * 40, v * 8, { octaves: 3, period: 8, seed: sd ^ 5 });
    return 0.15 + Math.pow(rib, 0.6) * 0.5 + Math.min(1, plate.border * 3) * 0.2 + (grain - 0.5) * 0.15;
  });
  const [furrow, body, ridge] = tint.map(hex);
  return surface(S, height, (h, u, v, rough) => {
    let c = mix(furrow, body, clamp01((h - 0.2) * 2.2));
    c = mix(c, ridge, clamp01((h - 0.7) * 3));
    rough(0.92 - h * 0.1);
    return c;
  }, { normalStrength: 3.2, aoStrength: 1.5 });
}

/**
 * Sailcloth: flax threads over and under one another, uneven in thickness and colour as hand-spun yarn is, weathered in faint patches. One tile
 * is some 0.6 m of cloth.
 */
export function sailcloth(opts = {}) {
  const { size = texSize(512), seed = 23, tint = ['#6f6250', '#a8987c', '#c4b698'] } = opts;
  const S = size, sd = hashStr(`sailcloth${seed}`), N = 84;
  // Each thread's own thickness and tone; warp and weft take turns on top.
  const own = (i, k) => fbm((((i % N) + N) % N) / N * 41, k * 0.37 + 0.2, { octaves: 1, period: 41, seed: sd ^ (k + 1) });
  const height = heightField(S, (u, v) => {
    const a = u * N, b = v * N, i = Math.floor(a), j = Math.floor(b), across = (i + j) % 2, p = Math.sin((a - i) * Math.PI), q = Math.sin((b - j) * Math.PI);
    const thick = across ? own(i, 1) : own(j, 2);
    return 0.2 + (across ? p * (0.55 + 0.45 * q) : q * (0.55 + 0.45 * p)) * (0.42 + 0.4 * thick);
  });
  const [gap, body, ridge] = tint.map(hex);
  return surface(S, height, (h, u, v, rough) => {
    const i = Math.floor(u * N), j = Math.floor(v * N), yarn = (i + j) % 2 ? own(i, 3) : own(j, 4), worn = fbm(u * 4, v * 4, { octaves: 3, period: 4, seed: sd ^ 9 });
    rough(0.94);
    return mix(mix(gap, body, clamp01(h * 1.7)), ridge, clamp01(yarn * 0.7 + (worn - 0.5) * 0.7));
  }, { normalStrength: 1.1, aoStrength: 0.6 });
}

/**
 * The tar lake's skin (the realism pass): a slow surface of low folds and bulges where the tar has crept, a few shallow wrinkles,
 * and patches dulled by dust and dried skin. Near black everywhere; the roughness is what makes it tar: wet-glossy in the folds,
 * matte on the dusty skin. The world lays one tile over 24 m.
 */
export function tarSkin(opts = {}) {
  const { size = texSize(512), seed = 41 } = opts;
  const S = size;
  const sd = hashStr(`tarskin${seed}`);
  const height = heightField(S, (u, v) => {
    const swell = fbm(u * 3, v * 3, { octaves: 3, period: 3, seed: sd });
    const fold = Math.abs(fbm(u * 6 + swell * 0.8, v * 6, { octaves: 2, period: 6, seed: sd ^ 3 }) - 0.5) * 2;
    const wrinkle = fbm(u * 22, v * 22, { octaves: 2, period: 22, seed: sd ^ 7 });
    return 0.5 + (swell - 0.5) * 0.6 - Math.pow(1 - fold, 3) * 0.08 + (wrinkle - 0.5) * 0.03;
  });
  const [wet, skin] = [hex('#0c0c0b'), hex('#1e1d1a')];
  return surface(S, height, (h, u, v, rough) => {
    const dust = clamp01((fbm(u * 4, v * 4, { octaves: 3, period: 4, seed: sd ^ 0x31 }) - 0.56) * 2.5);
    rough(0.08 + dust * 0.3 + clamp01(h - 0.55) * 0.08);
    return mix(wet, skin, dust * 0.8);
  }, { normalStrength: 0.8, aoStrength: 0.3 });
}
