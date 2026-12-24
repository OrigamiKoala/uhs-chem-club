/**
 * ember-textures.js — Two painted map sets first made for Ember Reach: the cinder road (Cinderhalo's) and the ripple on a hot spring (Ember's).
 * Every map comes off one height field, so a crack registers with its own shadow and gloss. The five sets that Ember's scans replaced are in
 * archive/2026-12-23/ember-procedural/.
 */

import {
  texSize, heightField, readHeight, writeField, canvas2d, heightToAO, fbm, worley, hashStr
} from './pbr-kit.js';

function hexToRgb(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbLerp(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
const clamp01 = v => Math.max(0, Math.min(1, v));

/** Write an RGB float triple per pixel into a canvas. */
function paint(S, fn) {
  const c = canvas2d(S, S);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(S, S);
  for (let i = 0; i < S * S; i++) {
    const rgb = fn(i, i % S, (i / S) | 0);
    img.data[i * 4] = Math.max(0, Math.min(255, rgb[0]));
    img.data[i * 4 + 1] = Math.max(0, Math.min(255, rgb[1]));
    img.data[i * 4 + 2] = Math.max(0, Math.min(255, rgb[2]));
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

/**
 * Red and black cinder: the roads. Porous clinker crushed and rolled, with
 * oxidised red grains among the black and fines packed between the stones.
 */
export function cinderRoad(opts = {}) {
  const { size = texSize(512), seed = 3 } = opts;
  const S = size;
  const sd = hashStr(`cinder${seed}`);
  const height = heightField(S, (u, v) => {
    const a = worley(u * 22, v * 22, 22, sd);
    const b = worley(u * 55, v * 55, 55, sd ^ 0x2b);
    // Stones are round-topped; the fines between them sit low.
    let h = 0.35 + Math.max(0, 0.55 - a.f1) * 0.9;
    // Vesicles: the gas bubbles frozen into the cinder.
    h -= Math.max(0, 0.18 - b.f1) * 1.4;
    h += (fbm(u * 70, v * 70, { octaves: 2, period: 70, seed: sd ^ 0x5 }) - 0.5) * 0.08;
    return h;
  });
  const hf = readHeight(height);
  const black = hexToRgb('#2b2624'), red = hexToRgb('#6e3524'), fines = hexToRgb('#5a4d45');
  const rough = new Float32Array(S * S);
  const albedo = paint(S, (i, x, y) => {
    const u = x / S, v = y / S;
    const h = hf.data[i];
    const cell = worley(u * 22, v * 22, 22, sd);
    let c = rgbLerp(black, red, clamp01(cell.id * 2.2 - 1.2));
    c = rgbLerp(fines, c, clamp01((h - 0.32) * 4));
    rough[i] = clamp01(0.9 - (h - 0.4) * 0.15);
    return c;
  });
  return {
    albedo, height,
    roughness: writeField({ data: rough, w: S, h: S }),
    ao: heightToAO(height, { radius: Math.max(3, S >> 7), strength: 1.3 }),
    normalStrength: 2.6
  };
}

/**
 * Ripples on hot water: a soft, isotropic chop with no crack in it. Only the
 * height is used (as a normal map that drifts), so the spring is a mirror that
 * moves.
 */
export function springRipple(opts = {}) {
  const { size = texSize(256), seed = 17 } = opts;
  const S = size;
  const sd = hashStr(`ripple${seed}`);
  const height = heightField(S, (u, v) =>
    0.5 + (fbm(u * 6, v * 6, { octaves: 4, period: 6, seed: sd }) - 0.5) * 0.6);
  const flat = paint(S, () => [255, 255, 255]);
  return { albedo: flat, height, normalStrength: 1.0 };
}
