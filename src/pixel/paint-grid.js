/** paint-grid.js — A sprite's grid of palette letters, painted once into a small canvas with a one-pixel dark outline. */
const OUTLINE = [14, 12, 14];

const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

/** Paint a grid with `pal` (slot letter -> '#rrggbb'), outlined, into a canvas. `flip` mirrors it. */
export function paintGrid(rows, pal, { flip = false, outline = true } = {}) {
  const gw = rows[0].length, gh = rows.length;
  const pad = outline ? 1 : 0;
  const W = gw + pad * 2, H = gh + pad * 2;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(W, H);
  const d = img.data;
  const filled = new Uint8Array(W * H);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const ch = rows[y][flip ? gw - 1 - x : x];
      if (ch === '.' || !pal[ch]) continue;
      const [r, g, b] = hexRgb(pal[ch]);
      const p = ((y + pad) * W + (x + pad));
      d[p * 4] = r; d[p * 4 + 1] = g; d[p * 4 + 2] = b; d[p * 4 + 3] = 255;
      filled[p] = 1;
    }
  }
  if (outline) {
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const p = y * W + x;
        if (filled[p]) continue;
        const near = (x > 0 && filled[p - 1]) || (x < W - 1 && filled[p + 1]) || (y > 0 && filled[p - W]) || (y < H - 1 && filled[p + W]);
        if (!near) continue;
        d[p * 4] = OUTLINE[0]; d[p * 4 + 1] = OUTLINE[1]; d[p * 4 + 2] = OUTLINE[2]; d[p * 4 + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
