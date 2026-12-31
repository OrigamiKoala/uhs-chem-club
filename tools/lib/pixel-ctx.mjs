/**
 * pixel-ctx.mjs — a canvas for the pixel game's event painters in plain Node: solid `fillRect` with transparency, and people
 * drawn as a plain figure. Enough to paint `src/pixel/intro-events.js` for the checks and for previews.
 */
export class PixelCtx {
  constructor(w, h, bg = [92, 88, 82]) { this.w = w; this.h = h; this.globalAlpha = 1; this.fillStyle = '#000000'; this.rgb = new Uint8Array(w * h * 3); this.odd = 0; for (let i = 0; i < w * h; i++) this.rgb.set(bg, i * 3); }
  fillRect(x, y, w, h) {
    const m = /^#([0-9a-f]{6})$/i.exec(this.fillStyle);
    if (!m || ![x, y, w, h, this.globalAlpha].every(Number.isFinite)) { this.odd++; return; }
    if (x % 1 || y % 1 || w % 1 || h % 1) this.odd++;
    const n = parseInt(m[1], 16), c = [n >> 16, (n >> 8) & 255, n & 255], a = this.globalAlpha;
    for (let j = Math.max(0, y); j < Math.min(this.h, y + h); j++) for (let i = Math.max(0, x); i < Math.min(this.w, x + w); i++) { const k = (j * this.w + i) * 3; for (let q = 0; q < 3; q++) this.rgb[k + q] = this.rgb[k + q] * (1 - a) + c[q] * a; }
  }
  drawImage(img, x, y) { const was = this.fillStyle; this.fillStyle = '#26272e'; this.fillRect(Math.round(x), Math.round(y), img.width, img.height); this.fillStyle = was; }
}
