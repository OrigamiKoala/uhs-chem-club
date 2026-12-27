/**
 * soft-canvas.mjs — Just enough of a 2D canvas, in plain Node, to run the loading screen's Painter
 * (public/loading/crystal.js) with no browser: image data, and drawImage with scaling and transparency.
 */
import { deflateSync, crc32 } from 'node:zlib';

export class SoftCanvas {
  constructor(w, h) { this._w = w; this._h = h; this._new(); }
  _new() { this.data = new Uint8ClampedArray(this._w * this._h * 4); }
  get width() { return this._w; }
  set width(v) { this._w = v; this._new(); }
  get height() { return this._h; }
  set height(v) { this._h = v; this._new(); }
  getContext() { return (this.ctx ||= new SoftContext(this)); }

  png() {
    const { _w: w, _h: h, data } = this, raw = Buffer.alloc((w * 4 + 1) * h);
    for (let y = 0; y < h; y++) Buffer.from(data.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
    const chunk = (type, body) => {
      const b = Buffer.concat([Buffer.from(type), body]), out = Buffer.alloc(b.length + 8);
      out.writeUInt32BE(body.length, 0); b.copy(out, 4); out.writeUInt32BE(crc32(b) >>> 0, b.length + 4);
      return out;
    };
    const head = Buffer.alloc(13);
    head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8);
    return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
  }
}

class SoftContext {
  constructor(canvas) {
    this.canvas = canvas;
    this.imageSmoothingEnabled = true;
    this.fillStyle = '#000000';
    this.globalAlpha = 1;
    this._arc = null;
  }
  createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  putImageData(img) { this.canvas.data.set(img.data); }

  _rgba() {
    const s = String(this.fillStyle || '#000');
    if (s[0] === '#') {
      return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16), this.globalAlpha];
    }
    const m = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/);
    return m ? [+m[1], +m[2], +m[3], (m[4] !== undefined ? +m[4] : 1) * this.globalAlpha] : [0, 0, 0, this.globalAlpha];
  }

  fillRect(dx, dy, dw, dh) {
    const { data: D, _w: W, _h: H } = this.canvas;
    const [r, g, b, a] = this._rgba();
    const x0 = Math.max(0, Math.floor(dx)), x1 = Math.min(W, Math.ceil(dx + dw));
    const y0 = Math.max(0, Math.floor(dy)), y1 = Math.min(H, Math.ceil(dy + dh));
    const inv = 1 - a;
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const q = (y * W + x) * 4;
        D[q] = r * a + D[q] * inv; D[q + 1] = g * a + D[q + 1] * inv; D[q + 2] = b * a + D[q + 2] * inv; D[q + 3] = 255;
      }
    }
  }

  beginPath() { this._arc = null; }
  arc(cx, cy, r) { this._arc = [cx, cy, r]; }
  fill() {
    if (!this._arc) return;
    const [cx, cy, rad] = this._arc;
    if (rad <= 0) return;
    const { data: D, _w: W, _h: H } = this.canvas;
    const [r, g, b, a] = this._rgba();
    const r2 = rad * rad;
    const x0 = Math.max(0, Math.floor(cx - rad)), x1 = Math.min(W - 1, Math.ceil(cx + rad));
    const y0 = Math.max(0, Math.floor(cy - rad)), y1 = Math.min(H - 1, Math.ceil(cy + rad));
    const inv = 1 - a;
    for (let y = y0; y <= y1; y++) {
      const dy = y + 0.5 - cy, dy2 = dy * dy;
      for (let x = x0; x <= x1; x++) {
        const dx = x + 0.5 - cx;
        if (dx * dx + dy2 > r2) continue;
        const q = (y * W + x) * 4;
        D[q] = r * a + D[q] * inv; D[q + 1] = g * a + D[q + 1] * inv; D[q + 2] = b * a + D[q + 2] * inv; D[q + 3] = 255;
      }
    }
  }

  drawImage(src, a, b, c, d, e, f, g, h) {
    let sx = 0, sy = 0, sw = src._w, sh = src._h, dx = a, dy = b, dw = c, dh = d;
    if (h !== undefined) { sx = a; sy = b; sw = c; sh = d; dx = e; dy = f; dw = g; dh = h; }
    const { data: D, _w: W, _h: H } = this.canvas, S = src.data, sW = src._w, sH = src._h;
    const kx = sw / dw, ky = sh / dh, n = this.imageSmoothingEnabled ? Math.max(1, Math.min(4, Math.ceil(kx))) : 1;
    for (let y = Math.max(0, Math.floor(dy)); y < Math.min(H, Math.ceil(dy + dh)); y++) {
      for (let x = Math.max(0, Math.floor(dx)); x < Math.min(W, Math.ceil(dx + dw)); x++) {
        let r = 0, gc = 0, bl = 0, al = 0;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const u = Math.floor((x + (i + 0.5) / n - dx) * kx), v = Math.floor((y + (j + 0.5) / n - dy) * ky);
          if (u < 0 || v < 0 || u >= sw || v >= sh) continue;
          const su = sx + u, sv = sy + v;
          if (su < 0 || sv < 0 || su >= sW || sv >= sH) continue;
          const q = (sv * sW + su) * 4, k = S[q + 3];
          r += S[q] * k; gc += S[q + 1] * k; bl += S[q + 2] * k; al += k;
        }
        if (!al) continue;
        const m = n * n * 255, k = al / m, q = (y * W + x) * 4;
        D[q] = r / m + D[q] * (1 - k); D[q + 1] = gc / m + D[q + 1] * (1 - k); D[q + 2] = bl / m + D[q + 2] * (1 - k);
        D[q + 3] = 255;
      }
    }
  }
}
