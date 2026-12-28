/**
 * draw.js — The palette and the smallest drawing steps shared by the pixel scenes (`scenes.js`, `page-scenes.js`).
 *
 * Everything is whole pixels filled with `fillRect`, so a scene can be painted in Node by the checks as well as in the browser.
 */

export const PAL = {
  void: '#08070a',
  plate0: '#0d0c0f',
  plate1: '#151419',
  plate2: '#1f1e24',
  plate3: '#2c2c34',
  plate4: '#42434d',
  steel: '#686b76',
  steelHi: '#9397a3',
  seam: '#060608',
  amberDim: '#6e4211',
  amberMid: '#b8721b',
  amber: '#e59b24',
  amberHi: '#f5c76b',
  gold: '#ffe4a3',
  rust: '#8c3b1e',
  rustHi: '#c4592c',
  sandDark: '#3b2416',
  sandMid: '#6b4226',
  sand: '#9c6438',
  sandHi: '#c78c54',
  skyDusk: '#1a1214',
  skyHaze: '#382218',
  skyGlow: '#6e3d21',
  starDim: '#5c5a63',
  starMid: '#9a9691',
  starHi: '#e6dfd3',
  earth: '#8f6b47',
  air: '#8a99a8',
  fire: '#d95b26',
  water: '#4f7a8c'
};

/** Deterministic pseudo-random in [0, 1). */
export function hash(n) {
  let x = Math.imul((n | 0) + 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  x = Math.imul(x ^ (x >>> 16), 0x27d4eb2f);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function dot(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

/** Draw a pixel-stepped line using integer coordinates. */
export function pxLine(ctx, x0, y0, x1, y1, color) {
  x0 = Math.round(x0); y0 = Math.round(y0);
  x1 = Math.round(x1); y1 = Math.round(y1);
  ctx.fillStyle = color;
  const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
  const dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (let steps = 0; steps < 600; steps++) {
    ctx.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

/** Draw a pixel circle outline or filled disc. */
export function pxCircle(ctx, cx, cy, r, color, fill = false) {
  cx = Math.round(cx); cy = Math.round(cy); r = Math.round(r);
  ctx.fillStyle = color;
  if (r <= 0) { ctx.fillRect(cx, cy, 1, 1); return; }
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d2 = x * x + y * y;
      if (fill ? d2 <= r * r : (d2 <= r * r && d2 >= (r - 1) * (r - 1))) {
        ctx.fillRect(cx + x, cy + y, 1, 1);
      }
    }
  }
}
