/**
 * ember-textures.js — The ripple on Ember Reach's hot springs, computed off one height field. The sets that scans replaced are in
 * /Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-23/ember-procedural/ and /Volumes/hard-drive/Builds/avalon-archive/archive/2026-12-27/cinderhalo-procedural/shared/.
 */

import { texSize, heightField, canvas2d, fbm, hashStr } from './pbr-kit.js';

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
