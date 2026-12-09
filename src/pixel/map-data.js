/**
 * map-data.js — Decode a baked place (`src/pixel/maps/<key>.json`, written by `tools/gen-pixel-maps.mjs`)
 * and turn it into what the game draws and walks on.
 *
 * Pure but for `paintPlace` (which needs a canvas), so the checks can decode maps in Node; fetching is
 * `map-load.js`. The picture is painted once into an
 * offscreen canvas at `cellPx` screen pixels per cell; every frame after that is one `drawImage` of the part
 * the camera sees. Inside each cell the pixels vary by a few percent (a fixed hash, so it never shimmers),
 * which gives flat ground the grain of hand-placed pixels instead of a smooth fill.
 */

/** Decode the bake's run-length base64 ([value, run, ...]) into `n` bytes. */
export function unRle(b64, n) {
  const bin = typeof atob === 'function' ? atob(b64) : Buffer.from(b64, 'base64').toString('binary');
  const out = new Uint8Array(n);
  let o = 0;
  for (let i = 0; i + 1 < bin.length; i += 2) {
    const v = bin.charCodeAt(i), r = bin.charCodeAt(i + 1);
    out.fill(v, o, o + r);
    o += r;
  }
  return out;
}

const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

/** A baked map as data: cells, walk mask and the coordinate conversions. No DOM. */
export function decodePlace(raw) {
  const { w, h, cell, bounds } = raw;
  const px = unRle(raw.px, w * h);
  const walk = unRle(raw.walk, w * h);
  const cellAt = (x, z) => {
    const i = Math.floor((x - bounds.minX) / cell), j = Math.floor((z - bounds.minZ) / cell);
    return i < 0 || j < 0 || i >= w || j >= h ? -1 : j * w + i;
  };
  return {
    key: raw.key, kind: raw.kind, w, h, cell, bounds, spawn: raw.spawn, palette: raw.palette.map(hexRgb), px, walk,
    cellAt,
    /** True where a body can stand: on the 3D walk's own reachable ground. */
    walkable(x, z) { const k = cellAt(x, z); return k >= 0 && walk[k] === 1; },
    /** The nearest walkable point to (x, z), searched outward to `maxR` metres; null if none. */
    nearestWalkable(x, z, maxR = 12) {
      if (this.walkable(x, z)) return [x, z];
      for (let r = cell; r <= maxR; r += cell) {
        let best = null, bd = Infinity;
        for (let a = 0; a < 32; a++) {
          const t = (a / 32) * Math.PI * 2;
          const px2 = x + Math.cos(t) * r, pz = z + Math.sin(t) * r;
          if (this.walkable(px2, pz)) {
            const d = Math.hypot(px2 - x, pz - z);
            if (d < bd) { bd = d; best = [px2, pz]; }
          }
        }
        if (best) return best;
      }
      return null;
    }
  };
}

/** Small fixed hash for the in-cell grain. */
function grain(i, j) {
  let n = (i * 374761393 + j * 668265263) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) & 255) / 255;
}

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];

/** Titanium deck plate aboard; the wall faces that meet it are lighter, so rooms read as rooms. */
const DECK = [96, 95, 104];
const FACE = [150, 146, 140];

/**
 * The place as RGBA pixels at `cellPx` per cell. Pure (no canvas), so the checks can measure it.
 *
 * READABILITY. The bake is honest but busy: floor, furniture and hull all come out in the same greys. So
 * what you can stand on is drawn as clean floor (aboard: titanium plates with a seam every metre; on a world:
 * the baked ground with its noise calmed), anything that blocks you is darker, and where the two meet the
 * blocking side gets an edge: a lit face when it stands north of the floor (a wall seen from the front, as
 * top-down games draw it), a dark rim on the other sides. The floor just south of a wall is in its shadow.
 */
export function paintPixels(place, cellPx) {
  const { w, h, walk, px, palette } = place;
  const W = w * cellPx, H = h * cellPx;
  const d = new Uint8ClampedArray(W * H * 4);
  const deck = place.kind === 'ship';
  const open = (i, j) => i >= 0 && j >= 0 && i < w && j < h && walk[j * w + i] === 1;
  // A world's ground: the mean of what is walkable, to pull the floor toward.
  let ground = [0, 0, 0], n = 0;
  for (let k = 0; k < w * h; k++) if (walk[k]) { const c = palette[px[k]]; ground[0] += c[0]; ground[1] += c[1]; ground[2] += c[2]; n++; }
  ground = n ? mul(ground, 1 / n) : [90, 90, 90];
  const metre = Math.max(1, Math.round(1 / place.cell));
  const floorOf = c => (deck ? mix(c, DECK, 0.72) : mul(mix(c, ground, 0.4), 1.08));
  // Blocked ground is darkened enough that the floor is at least 1.5 times as bright on average
  // (a snowfield or pale rock beside a path would otherwise read as just as walkable).
  const lum = c => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  let fl = 0, bl = 0, bn = 0;
  for (let k = 0; k < w * h; k++) { const c = palette[px[k]]; if (walk[k]) fl += lum(floorOf(c)); else { bl += lum(c); bn++; } }
  fl = n ? fl / n : 128; bl = bn ? bl / bn : 0;
  const blockK = Math.min(deck ? 0.5 : 0.72, bl ? fl / (1.5 * bl) : 1);

  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const k = j * w + i;
      const c = palette[px[k]];
      const isOpen = walk[k] === 1;
      let base, faceRows = 0, rim = null;
      if (isOpen) {
        base = floorOf(c);
      } else {
        const below = open(i, j + 1);
        const side = open(i - 1, j) || open(i + 1, j) || open(i, j - 1) ||
          open(i - 1, j + 1) || open(i + 1, j + 1) || open(i - 1, j - 1) || open(i + 1, j - 1);
        base = mul(c, blockK);
        if (below) { base = mix(c, FACE, deck ? 0.55 : 0.35); faceRows = 1; }
        else if (side) rim = [open(i - 1, j), open(i + 1, j), open(i, j - 1)];
      }
      const shaded = isOpen && !open(i, j - 1);
      for (let y = 0; y < cellPx; y++) {
        for (let x = 0; x < cellPx; x++) {
          const gx = i * cellPx + x, gy = j * cellPx + y;
          let col = base;
          if (isOpen) {
            if (deck && ((i % metre === 0 && x === 0) || (j % metre === 0 && y === 0))) col = mul(col, 0.8);
            if (shaded && y < Math.max(1, cellPx >> 1)) col = mul(col, 0.7);
          } else if (faceRows && y === cellPx - 1) {
            col = mul(col, 0.62);
          } else if (rim && ((rim[0] && x === 0) || (rim[1] && x === cellPx - 1) || (rim[2] && y === 0))) {
            col = [22, 21, 25];
          }
          const g = 0.96 + grain(gx, gy) * (deck && isOpen ? 0.04 : 0.07);
          const p = (gy * W + gx) * 4;
          d[p] = col[0] * g;
          d[p + 1] = col[1] * g;
          d[p + 2] = col[2] * g;
          d[p + 3] = 255;
        }
      }
    }
  }
  return { data: d, width: W, height: H };
}

/** Paint the place into an offscreen canvas at `cellPx` pixels a cell. */
export function paintPlace(place, cellPx) {
  const { data, width, height } = paintPixels(place, cellPx);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(width, height);
  img.data.set(data);
  ctx.putImageData(img, 0, 0);
  return canvas;
}
