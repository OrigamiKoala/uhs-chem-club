/**
 * bake/probes.js — the scenery's baked indirect light: a grid of light probes, its layout and how it is read.
 *
 * WHY. The ground lightmap (`runtime.js`) darkens the sky's light on the ground where less sky is seen. Every wall,
 * rock and roof kept a flat ambient: an alcove as bright as an open face, the underside of an overhang as bright as
 * its top, a wall beside sunlit sand with none of the sand's warm bounce. The probe grid carries that light.
 *
 * WHAT A PROBE HOLDS. A probe is a point in the air. The bake (`tools/bake-lightmaps.mjs`, `tools/lib/probe-worker.mjs`)
 * casts rays from it over the whole sphere against the static scenery and, for each of the six axis directions
 * (+X, -X, +Y, -Y, +Z, -Z), measures the light a surface facing that way would receive there (the open sky, and the
 * light bounced off what the rays hit), then divides it by what the same surface would receive standing alone on an
 * open plain of the same ground. So a probe stores RATIOS: 1 means "as the live light already lights it", 0.5 "half
 * of it". The live sky colour, sun and environment stay live; the bake never stores absolute light, so a bench and
 * the wall beside it are lit by the same light. A probe also holds one colour tint (the hue of what bounces onto it
 * from the sides and from below), applied in full to a surface facing sideways or down and not at all to one facing
 * straight up. Ratios are held to 0.2–1.6 (`RATIO_FLOOR`, `RATIO_CAP` in `tools/lib/probe-trace.mjs`: the floor
 * stands for the bounces the bake does not trace; the cap for colours guessed from materials).
 *
 * LAYOUT. Columns every `PROBE_CELL` m over the walked square (`BAKE_SQUARE`), and in each column `PROBE_LAYERS`
 * probes at heights above that column's top ground surface (`layerHeight`): close together near the ground, where
 * most of the scenery is, further apart higher up. Above the top layer, and near the square's edge, the light fades
 * back to the live light. Following the ground keeps a hill's foot and its top equally well covered.
 *
 * STORAGE: one 8-bit RGB atlas (lossless WebP), `public/lightmaps/<world>/probes.webp`. Tiles of N x N texels (N = PROBE_N):
 *   columns  0: (+X, -X, +Y)   1: (-Y, +Z, -Z)   2: (tint r, tint b, 128)
 *   rows     0 .. PROBE_LAYERS-1: one row of tiles per layer;  row PROBE_LAYERS, column 0: the ground height (R)
 * A ratio or a tint is byte / 128 (128 = 1 exactly). The ground height is hMin + R/255 * (hMax - hMin), from the
 * manifest. RGB only, so a browser's image decoder (alpha premultiplication) cannot change a value.
 *
 * READING (shader in `runtime.js`, mirrored on the CPU by `sampleProbes` for the bake's own checks): the point is
 * moved `PROBE_BIAS` m off the surface along its normal (so a wall reads the air in front of it, not the air behind
 * it), the column is interpolated bilinearly, the two layers round its height linearly, and the six ratios are
 * blended by the normal's squared components (an "ambient cube").
 *
 * Which worlds have probes: `PROBE_WORLDS` (the fourteen Learn worlds and Erebus). `verify:bake` holds the list to the files.
 */

import { BAKE_SQUARE } from './static-set.js';

/** Worlds baked with a probe grid. */
export const PROBE_WORLDS = Object.freeze([
  'tallow', 'lanternfall', 'ligar', 'bellows', 'ember', 'mirrowen', 'kettle',
  'teeter', 'verdigris', 'brinewire', 'quicklight', 'lodestone', 'thornmere', 'cinderhalo', 'touchstone',
  'erebus',
  'thornmere-channels', 'thornmere-grove', 'thornmere-pools', 'thornmere-rings', 'thornmere-snags', 'thornmere-mire'
]);

/** Bump when the probes' method or encoding changes (`verify:bake` then reports every probe bake stale). */
export const PROBE_VERSION = 7;

/**
 * The most a face tilted up may read over 1, per unit of (1 - its normal's up component): a face looking straight
 * up reads at most 1, a wall at most 1 + the cap. Per world, absent = no cap. The six facings are blended by the
 * normal's squared components (an ambient cube), which cannot tell where in a hemisphere the light comes from. Under
 * Erebus's 17-degree sun a sunlit cliff is two to three times brighter than its sky, so a level face at its foot
 * truly gets about 1.5x, and the blend handed half of that to rock tops tilted away from the cliff (traced 1.05,
 * read 1.3-1.5). With 0.3, Erebus's up-facing error against traced light is 0.08 (0.11 without; 0.09 doing nothing)
 * and no up face is lit brighter than doing nothing would. The bake writes the value into the manifest
 * (`probes.tiltCap`), which the shader and `sampleProbes` read.
 */
export const PROBE_TILT_CAP = Object.freeze({ erebus: 0.3 });

/** Probe columns per side of the square, and the spacing that gives. */
export const PROBE_N = 147;
export const PROBE_CELL = (BAKE_SQUARE.maxX - BAKE_SQUARE.minX) / PROBE_N; // 2 m
/** Probe layers per column. */
export const PROBE_LAYERS = 9;
/** How far off its surface a fragment reads the grid (m). */
export const PROBE_BIAS = 0.8;
/** Over this far inside the square's edge, and this far above the top layer, the ratios fade back to 1 (m). */
export const PROBE_EDGE_FADE = 6;
export const PROBE_TOP_FADE = 6;

/** Height above the column's ground of layer k (k may be fractional): 0.4, 1.12, 2.08, ... 12.88 m. */
export const layerHeight = k => 0.4 + 0.6 * k + 0.12 * k * k;
/** The (fractional) layer at height h above the ground, clamped to the grid. */
export function layerAt(h) {
  const k = (Math.sqrt(Math.max(0, 0.36 + 0.48 * (h - 0.4))) - 0.6) / 0.24;
  return Math.min(PROBE_LAYERS - 1, Math.max(0, k));
}
export const PROBE_TOP = layerHeight(PROBE_LAYERS - 1);

/** Atlas size in texels. */
export const ATLAS_W = 3 * PROBE_N;
export const ATLAS_H = (PROBE_LAYERS + 1) * PROBE_N;

/** Byte for a ratio or tint (1 -> 128). */
export const encodeRatio = v => Math.max(0, Math.min(255, Math.round(v * 128)));
export const decodeRatio = b => b / 128;

/** Luminance weights (linear sRGB primaries). */
export const LUM = [0.2126, 0.7152, 0.0722];

/** The green of a tint whose red and blue are given and whose luminance is 1. */
export const tintGreen = (r, b) => (1 - LUM[0] * r - LUM[2] * b) / LUM[1];

/** Byte offset of texel (i, j) of tile (col, row) in an RGB atlas. */
export const atlasIndex = (col, row, i, j) => (((row * PROBE_N + j) * ATLAS_W) + col * PROBE_N + i) * 3;

/**
 * Read the grid on the CPU exactly as the shader does: `rgb` the decoded atlas, `hMin`/`hMax` from the manifest,
 * `tiltCap` from the manifest too (`PROBE_TILT_CAP`), `p` a world point on a surface, `n` its unit normal. Returns [r, g, b] ratios (1 = the live light unchanged).
 */
export function sampleProbes(rgb, { hMin, hMax, tiltCap }, p, n, square = BAKE_SQUARE) {
  const N = PROBE_N;
  const qx = p[0] + n[0] * PROBE_BIAS, qy = p[1] + n[1] * PROBE_BIAS, qz = p[2] + n[2] * PROBE_BIAS;
  const W = square.maxX - square.minX, D = square.maxZ - square.minZ;
  const tx = (qx - square.minX) / W, tz = (qz - square.minZ) / D;
  // Bilinear over texel centres, clamped inside the tile (as the shader clamps its uv).
  const cu = Math.min(N - 0.5, Math.max(0.5, tx * N)) - 0.5;
  const cv = Math.min(N - 0.5, Math.max(0.5, tz * N)) - 0.5;
  const i0 = Math.min(N - 2, Math.floor(cu)), j0 = Math.min(N - 2, Math.floor(cv));
  const fu = cu - i0, fv = cv - j0;
  const tex = (col, row, c) => {
    const a = rgb[atlasIndex(col, row, i0, j0) + c], b = rgb[atlasIndex(col, row, i0 + 1, j0) + c];
    const d = rgb[atlasIndex(col, row, i0, j0 + 1) + c], e = rgb[atlasIndex(col, row, i0 + 1, j0 + 1) + c];
    return ((a * (1 - fu) + b * fu) * (1 - fv) + (d * (1 - fu) + e * fu) * fv) / 255;
  };
  const ground = hMin + tex(0, PROBE_LAYERS, 0) * (hMax - hMin);
  const h = qy - ground;
  const k = layerAt(h);
  const k0 = Math.min(PROBE_LAYERS - 2, Math.floor(k)), fk = k - k0;
  const lay = (col, c) => (tex(col, k0, c) * (1 - fk) + tex(col, k0 + 1, c) * fk) * 255 / 128;
  const fx = n[0] > 0 ? lay(0, 0) : lay(0, 1);
  const fy = n[1] > 0 ? lay(0, 2) : lay(1, 0);
  const fz = n[2] > 0 ? lay(1, 1) : lay(1, 2);
  let L = n[0] * n[0] * fx + n[1] * n[1] * fy + n[2] * n[2] * fz;
  if (tiltCap != null) L = Math.min(L, 1 + tiltCap * Math.max(0, 1 - n[1]));
  // The tint is the colour of what comes from the sides and below: none on a face looking straight up.
  const tw = Math.min(1, Math.max(0, 1 - n[1]));
  const tr = 1 + (lay(2, 0) - 1) * tw, tb = 1 + (lay(2, 1) - 1) * tw, tg = tintGreen(tr, tb);
  const fade = probeFade(tx, tz, h, W, D);
  return [tr, tg, tb].map(t => 1 + (L * t - 1) * fade);
}

/** 1 inside the grid, falling to 0 over the last metres before the square's edge and above the top layer. */
export function probeFade(tx, tz, h, W, D) {
  const edge = Math.min(tx * W, (1 - tx) * W, tz * D, (1 - tz) * D) / PROBE_EDGE_FADE;
  const top = 1 - (h - PROBE_TOP) / PROBE_TOP_FADE;
  return Math.max(0, Math.min(1, edge, top));
}
