/**
 * chamber/gloss.js — The light across a satin steel bar, for the one that holds down a sheet of chart paper (`paper.js`): four lamps and a key
 * light, worked out across its width. The molecules are painted plainly, by `view2d.js` and `view3d.js`.
 */
import { STICK } from './look.js';

const norm = v => { const m = Math.hypot(...v) || 1; return v.map(x => x / m); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lin = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map(v => (v / 255) ** 2.5); };
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Light to a screen value: a film's shoulder, then the screen's own curve. */
const film = v => 255 * (1 - Math.exp(-1.8 * Math.max(0, v))) ** (1 / 2.2);

const KEY = norm([-4, 7, 6]);
/** The soft boxes: where each hangs, half its width and height, its color and how bright it is. */
const BOXES = [[[-9, 13, 9], 7.5, 5, [1, 0.9, 0.77], 9], [[16, 3, 5], 2, 8.5, [0.74, 0.79, 0.88], 5.5], [[0, 9, -16], 10, 1.2, [1, 0.81, 0.58], 7], [[-16, -3, -3], 4.5, 2.5, [1, 0.73, 0.47], 1.4]].map(([at, w, h, hue, k]) => {
  const d = Math.hypot(...at); const n = norm(at); const u = norm([n[2], 0, -n[0]]); const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; return { n, u, v, w: w / d, h: h / d, hue, k };
});
/** What a mirror pointing along `r` would show, `soft` blurring the edge of each box. */
function studio(r, soft, out) {
  const up = r[1] * 0.5 + 0.5; for (let c = 0; c < 3; c++) out[c] = 0.012 + (r[1] < 0 ? 0.03 * -r[1] : 0.018 * up);
  for (const b of BOXES) { const f = dot(r, b.n); if (f <= 0.05) continue; const k = b.k * (1 - step(b.w - soft, b.w + soft, Math.abs(dot(r, b.u) / f))) * (1 - step(b.h - soft, b.h + soft, Math.abs(dot(r, b.v) / f))); if (k) for (let c = 0; c < 3; c++) out[c] += b.hue[c] * k; }
  return out;
}

const steel = lin(STICK);
/** The light across a satin steel rod lying from `a` to `b` on the glass, as a gradient to stroke it with. */
export function rodPaint(ctx, a, b, w) {
  const L = Math.hypot(b.x - a.x, b.y - a.y) || 1; const p = [-(b.y - a.y) / L, (b.x - a.x) / L]; const mx = (a.x + b.x) / 2; const my = (a.y + b.y) / 2;
  const G = ctx.createLinearGradient(mx - p[0] * w / 2, my - p[1] * w / 2, mx + p[0] * w / 2, my + p[1] * w / 2); const out = [0, 0, 0];
  for (let k = 0; k <= 10; k++) {
    const t = k / 5 - 1; const f = Math.sqrt(Math.max(0, 1 - t * t * 0.98)); const n = [p[0] * t, -p[1] * t, f]; studio([2 * f * n[0], 2 * f * n[1], 2 * f * f - 1], 0.7, out);
    const key = Math.max(0, dot(n, KEY)); G.addColorStop(k / 10, `rgb(${steel.map((s, c) => Math.round(film(s * (out[c] * 0.34 + key * 0.85 + 0.06)))).join(',')})`);
  }
  return G;
}
