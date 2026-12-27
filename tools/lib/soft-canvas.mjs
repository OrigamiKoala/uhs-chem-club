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
  constructor(canvas) { this.canvas = canvas; this.imageSmoothingEnabled = true; }
  createImageData(w, h) { return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }; }
  putImageData(img) { this.canvas.data.set(img.data); }

  drawImage(src, dx, dy, dw, dh) {
    const { data: D, _w: W, _h: H } = this.canvas, S = src.data, sw = src._w, sh = src._h;
    const kx = sw / dw, ky = sh / dh, n = this.imageSmoothingEnabled ? Math.max(1, Math.min(4, Math.ceil(kx))) : 1;
    for (let y = Math.max(0, Math.floor(dy)); y < Math.min(H, Math.ceil(dy + dh)); y++) {
      for (let x = Math.max(0, Math.floor(dx)); x < Math.min(W, Math.ceil(dx + dw)); x++) {
        let r = 0, g = 0, b = 0, a = 0;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
          const u = Math.floor((x + (i + 0.5) / n - dx) * kx), v = Math.floor((y + (j + 0.5) / n - dy) * ky);
          if (u < 0 || v < 0 || u >= sw || v >= sh) continue;
          const q = (v * sw + u) * 4, k = S[q + 3];
          r += S[q] * k; g += S[q + 1] * k; b += S[q + 2] * k; a += k;
        }
        if (!a) continue;
        const m = n * n * 255, k = a / m, q = (y * W + x) * 4;
        D[q] = r / m + D[q] * (1 - k); D[q + 1] = g / m + D[q + 1] * (1 - k); D[q + 2] = b / m + D[q + 2] * (1 - k);
        D[q + 3] = 255;
      }
    }
  }
}
