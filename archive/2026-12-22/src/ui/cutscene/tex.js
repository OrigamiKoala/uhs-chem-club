/**
 * cutscene/tex.js — texture and sprite caches for the painted cutscenes.
 *
 * Texture tiles (grit, rock, grime, cloth) are generated once from seeded noise and laid over a shape as a pattern, so
 * rock, ground, metal and cloth carry real surface detail without thousands of strokes a frame. Sprites are soft things
 * (cloud banks, smoke) painted once into an offscreen canvas and then drawn as images.
 *
 * Both need a real canvas. Where there is none (the stub context `verify:story` paints on), `tile` and `sprite` return
 * null and callers draw their plain fallback, so a scene still paints in Node.
 */

import { fbm2, vnoise2, hash2 } from './noise.js';

const tiles = new Map();
const sprites = new Map();

function canvas(w, h) {
  try {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    if (!c || !c.getContext) return null;
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    const g = c.getContext('2d');
    return g ? [c, g] : null;
  } catch (err) { return null; }
}

const TILE = 256;

/** Grey value (0..255) at a texel for each kind. Mid grey (128) leaves an overlay unchanged. */
const KINDS = {
  // Fine speckle: sand, grit, film-like tooth on any surface.
  grit: (x, y) => 128 + (hash2(x, y, 3) - 0.5) * 90 + (vnoise2(x / 6, y / 6, 5) - 0.5) * 50,
  // Mottled stone with fine bedding: broad blotches, crisp pits, faint horizontal lines.
  rock: (x, y) => {
    const blot = fbm2(x / 48, y / 48, 11, 4) - 0.5;
    const bed = Math.sin(y * 0.55 + fbm2(x / 40, y / 90, 7, 3) * 9) * 0.5;
    const pit = hash2(x, y, 9) > 0.985 ? -70 : 0;
    return 128 + blot * 120 + bed * 14 + (hash2(x, y, 4) - 0.5) * 40 + pit;
  },
  // Vertical streaks of grime and rust run-off down a wall or hull.
  grime: (x, y) => {
    const streak = fbm2(x / 5, y / 160, 21, 3) - 0.5;
    const blot = fbm2(x / 30, y / 30, 23, 3) - 0.5;
    return 128 + streak * 110 + blot * 50 + (hash2(x, y, 6) - 0.5) * 22;
  },
  // Woven cloth: a fine cross-hatch under soft blotches.
  cloth: (x, y) => 128 + ((x + y) % 3 === 0 ? 10 : -4) + ((x - y + 300) % 4 === 0 ? 8 : 0) + (fbm2(x / 20, y / 20, 31, 3) - 0.5) * 60,
  // Snow and ice: soft drifts and glints.
  snow: (x, y) => 128 + (fbm2(x / 36, y / 14, 41, 4) - 0.5) * 70 + (hash2(x, y, 8) > 0.992 ? 90 : 0)
};

/** A texture tile canvas for `kind`, or null with no real canvas. */
export function tile(kind) {
  if (tiles.has(kind)) return tiles.get(kind);
  let out = null;
  const made = canvas(TILE, TILE);
  if (made && KINDS[kind]) {
    const [c, g] = made;
    try {
      const img = g.createImageData(TILE, TILE);
      const f = KINDS[kind];
      for (let y = 0; y < TILE; y++) {
        for (let x = 0; x < TILE; x++) {
          // Blend four shifted copies by position so the tile repeats without a seam.
          const u = x / TILE;
          const w = y / TILE;
          const v = f(x, y) * (1 - u) * (1 - w) + f(x - TILE, y) * u * (1 - w) + f(x, y - TILE) * (1 - u) * w + f(x - TILE, y - TILE) * u * w;
          // Blending flattens the middle of the tile; stretch the contrast back.
          const k = 1 / Math.sqrt((1 - u) ** 2 + u ** 2) / Math.sqrt((1 - w) ** 2 + w ** 2);
          const val = Math.max(0, Math.min(255, Math.round(128 + (v - 128) * k)));
          const i = (y * TILE + x) * 4;
          img.data[i] = val; img.data[i + 1] = val; img.data[i + 2] = val; img.data[i + 3] = 255;
        }
      }
      g.putImageData(img, 0, 0);
      out = c;
    } catch (err) { out = null; }
  }
  tiles.set(kind, out);
  return out;
}

/**
 * Lay texture `kind` over whatever the current clip allows, across the rectangle (x, y, w, h), at strength `a`, with
 * the tile shifted by (ox, oy) so it can scroll with the ground. `scale` stretches the tile.
 */
export function texture(ctx, kind, a, { x = 0, y = 0, w = 1280, h = 720, ox = 0, oy = 0, scale = 1, op = 'overlay' } = {}) {
  if (a <= 0.003) return;
  const t = tile(kind);
  if (!t) return;
  let pat;
  try { pat = ctx.createPattern(t, 'repeat'); } catch (err) { pat = null; }
  if (!pat) return;
  ctx.save();
  ctx.globalCompositeOperation = op;
  ctx.globalAlpha *= a;
  ctx.translate(ox, oy);
  if (scale !== 1) ctx.scale(scale, scale);
  ctx.fillStyle = pat;
  ctx.fillRect((x - ox) / scale, (y - oy) / scale, w / scale, h / scale);
  ctx.restore();
}

/**
 * A cached sprite: `paint(g, w, h)` draws it once into a w x h canvas under `key`. Returns the canvas, or null with no
 * real canvas (the caller then draws a plain fallback).
 */
export function sprite(key, w, h, paint) {
  if (sprites.has(key)) return sprites.get(key);
  let out = null;
  const made = canvas(w, h);
  if (made) {
    try { paint(made[1], made[0].width, made[0].height); out = made[0]; } catch (err) { out = null; }
  }
  if (sprites.size > 400) sprites.clear();
  sprites.set(key, out);
  return out;
}

/** True where a real canvas can be made (not in the Node stub). */
export const canPaintOffscreen = () => Boolean(tile('grit'));
