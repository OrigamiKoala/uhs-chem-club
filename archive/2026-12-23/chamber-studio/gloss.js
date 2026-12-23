/**
 * chamber/gloss.js — How 3D Off paints a molecule to look like the photographed model `view3d.js` draws: the same lamps, worked out pixel by
 * pixel for a ball (once for each element, then stamped), along a rod, and over the gel round a molecule.
 *
 * Without a browser's canvas (a check in Node) there is nothing to work pixels out on: `ballStamp` and `gel` give null and the caller paints plainly.
 */
import { ballOf, chargeRgb, STICK } from './look.js';
import { pieces } from './chem.js';

const TAU = Math.PI * 2;
const norm = v => { const m = Math.hypot(...v) || 1; return v.map(x => x / m); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lin = hex => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map(v => (v / 255) ** 2.5); };
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Light to a screen value: a film's shoulder, then the screen's own curve. */
const film = v => 255 * (1 - Math.exp(-1.8 * Math.max(0, v))) ** (1 / 2.2);

export const KEY = norm([-4, 7, 6]);
/** The soft boxes: where each hangs, half its width and height, its color and how bright it is. The same four as the 3D studio. */
const BOXES = [[[-9, 13, 9], 7.5, 5, [1, 0.9, 0.77], 9], [[16, 3, 5], 2, 8.5, [0.74, 0.79, 0.88], 5.5], [[0, 9, -16], 10, 1.2, [1, 0.81, 0.58], 7], [[-16, -3, -3], 4.5, 2.5, [1, 0.73, 0.47], 1.4]].map(([at, w, h, hue, k]) => {
  const d = Math.hypot(...at); const n = norm(at); const u = norm([n[2], 0, -n[0]]); const v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]]; return { n, u, v, w: w / d, h: h / d, hue, k };
});
/** What a mirror pointing along `r` would show, `soft` blurring the edge of each box. */
function studio(r, soft, out) {
  const up = r[1] * 0.5 + 0.5; for (let c = 0; c < 3; c++) out[c] = 0.012 + (r[1] < 0 ? 0.03 * -r[1] : 0.018 * up);
  for (const b of BOXES) { const f = dot(r, b.n); if (f <= 0.05) continue; const k = b.k * (1 - step(b.w - soft, b.w + soft, Math.abs(dot(r, b.u) / f))) * (1 - step(b.h - soft, b.h + soft, Math.abs(dot(r, b.v) / f))); if (k) for (let c = 0; c < 3; c++) out[c] += b.hue[c] * k; }
  return out;
}
const seen = [0, 0, 0];
/** A glossy surface of colour `col` facing `n`, seen from straight in front, into `out` as light. */
function lit(n, col, soft, out) {
  const face = Math.max(0, n[2]); const key = Math.max(0, dot(n, KEY)); const sky = 0.5 + 0.5 * n[1];
  studio([2 * face * n[0], 2 * face * n[1], 2 * face * face - 1], soft, seen); const F = 0.045 + 0.955 * (1 - face) ** 5;
  for (let c = 0; c < 3; c++) out[c] = col[c] * (0.95 * key + 0.1 + 0.16 * sky) + F * seen[c];
  return out;
}

const browser = () => typeof document !== 'undefined' && typeof ImageData !== 'undefined';
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const stamps = new Map(); const SIZE = 192;
/** One element's ball as a picture to stamp, or null where pictures cannot be worked out. */
export function ballStamp(el) {
  if (!browser()) return null;
  const hex = ballOf(el)[0]; if (stamps.has(hex)) return stamps.get(hex);
  const c = sheet(SIZE, SIZE); const x = c.getContext('2d'); const img = new ImageData(SIZE, SIZE); const col = lin(hex); const out = [0, 0, 0]; const R = SIZE / 2 - 1;
  for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) {
    const a = (i + 0.5 - SIZE / 2) / R; const b = -(j + 0.5 - SIZE / 2) / R; const r = Math.hypot(a, b); if (r > 1 + 1 / R) continue;
    const k = Math.min(1, 0.9995 / Math.max(r, 1e-6)); const n = [a * k, b * k, 0]; n[2] = Math.sqrt(Math.max(0, 1 - n[0] * n[0] - n[1] * n[1])); lit(n, col, 0.1, out);
    const at = (j * SIZE + i) * 4; for (let d = 0; d < 3; d++) img.data[at + d] = film(out[d]); img.data[at + 3] = 255 * Math.max(0, Math.min(1, (1 - r) * R + 0.5));
  }
  x.putImageData(img, 0, 0); stamps.set(hex, c); return c;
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

const LEVEL = 0.32; let held = { key: '', canvas: null, at: null };
/** The gel round every molecule, coloured by charge: { canvas, x, y, w, h } to draw, or null. Held until the scene or the view of it changes. */
export function gel(eye, scene) {
  if (!browser()) return null;
  const key = [eye.W, eye.H, eye.yaw, eye.pitch, eye.dist, ...eye.centre].join('|'); if (held.scene === scene && held.key === key) return held.at;
  const g = scene.graph; const p = scene.p; const of = pieces(g);
  const all = g.atoms.map((A, n) => { const s = eye.project([p[n * 3], p[n * 3 + 1], p[n * 3 + 2]]); const w = A.el === 'H' ? 0.62 : 1.05 + ballOf(A.el)[1] * 0.5; return { ...s, z: -s.depth, w, q: scene.charges[n], c: of.at[n], out: Math.sqrt(w) * 3 * s.s }; });
  const x0 = Math.max(0, Math.min(...all.map(a => a.x - a.out))); const y0 = Math.max(0, Math.min(...all.map(a => a.y - a.out))); const x1 = Math.min(eye.W, Math.max(...all.map(a => a.x + a.out))); const y1 = Math.min(eye.H, Math.max(...all.map(a => a.y + a.out)));
  if (x1 - x0 < 4 || y1 - y0 < 4) return null;
  const pitch = Math.max(1.5, Math.sqrt((x1 - x0) * (y1 - y0) / 42000)); const W = Math.ceil((x1 - x0) / pitch); const H = Math.ceil((y1 - y0) / pitch); const N = W * H;
  const img = new ImageData(W, H); const out = [0, 0, 0]; const far = eye.focal / eye.dist;
  // Far molecules first, so a near one lies over them.
  const near = c => Math.max(...all.filter(a => a.c === c).map(a => a.z));
  for (const c of Array.from({ length: of.count }, (_, k) => k).sort((a, b) => near(a) - near(b))) {
    const T = new Float32Array(N); const X = new Float32Array(N); const Y = new Float32Array(N); const Z = new Float32Array(N); const K = new Float32Array(N); const V = new Float32Array(N); const Q = new Float32Array(N); const J = new Float32Array(N); const top = near(c);
    for (const a of all) if (a.c === c) {
      const lean = Math.exp((a.z - top) * 0.9); const i0 = Math.max(0, Math.floor((a.x - a.out - x0) / pitch)); const i1 = Math.min(W - 1, Math.ceil((a.x + a.out - x0) / pitch)); const j0 = Math.max(0, Math.floor((a.y - a.out - y0) / pitch)); const j1 = Math.min(H - 1, Math.ceil((a.y + a.out - y0) / pitch));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const dx = (x0 + (i + 0.5) * pitch - a.x) / a.s; const dy = -(y0 + (j + 0.5) * pitch - a.y) / a.s; const e = Math.exp(-(dx * dx + dy * dy) / a.w); const o = j * W + i; const f = e * lean;
        T[o] += e; X[o] -= 2 * dx / a.w * e; Y[o] -= 2 * dy / a.w * e; Z[o] += f * a.z; V[o] += f * a.w; K[o] += f; const h = f * f; Q[o] += h * a.q; J[o] += h;
      }
    }
    for (let o = 0; o < N; o++) if (K[o]) Z[o] /= K[o];
    const slope = pitch / far;
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
      const o = j * W + i; if (T[o] <= LEVEL * 0.8) continue; const over = Math.log(T[o] / LEVEL); const wide = V[o] / K[o]; const deep = Math.sqrt(wide * Math.max(over, 0.004));
      const zx = K[o - 1] && K[o + 1] ? (Z[o + 1] - Z[o - 1]) / (2 * slope) : 0; const zy = K[o - W] && K[o + W] ? (Z[o - W] - Z[o + W]) / (2 * slope) : 0;
      const n = norm([-(wide * X[o] / T[o]) / (2 * deep) - zx, -(wide * Y[o] / T[o]) / (2 * deep) - zy, 1]);
      const rgb = chargeRgb(Q[o] / J[o]).map(v => (v / 255) ** 2.2); lit(n, rgb, 0.16, out); const shine = Math.max(...seen) * (0.045 + 0.955 * (1 - n[2]) ** 5); const edge = step(-0.9, 0.9, over / Math.max(1e-6, Math.hypot(X[o], Y[o]) / T[o] * slope));
      const alpha = Math.min(0.96, 0.3 + 0.52 * (1 - n[2]) ** 2 + shine * 0.9) * edge; const at = o * 4; const was = img.data[at + 3] / 255; const sum = alpha + was * (1 - alpha);
      for (let d = 0; d < 3; d++) img.data[at + d] = (film(out[d]) * alpha + img.data[at + d] * was * (1 - alpha)) / sum; img.data[at + 3] = sum * 255;
    }
  }
  if (!held.canvas) held.canvas = sheet(W, H); const cv = held.canvas; cv.width = W; cv.height = H; cv.getContext('2d').putImageData(img, 0, 0);
  held = { scene, key, canvas: cv, at: { canvas: cv, x: x0, y: y0, w: W * pitch, h: H * pitch } }; return held.at;
}

/** The dark paper the model stands on: a pool of light under it, and the shadow the key lamp throws. `p` are the atoms' places now. */
export function paintSet(ctx, eye, graph, p, bonds, hidden = () => false) {
  let far = 0; for (let i = 0; i < p.length; i += 3) far = Math.max(far, Math.hypot(p[i], p[i + 1], p[i + 2])); const drop = far + 1.25;
  const [cx, cy] = eye.centre; const base = cy + drop * eye.focal / eye.dist; const rx = eye.W * 0.62; const flat = 0.42;
  ctx.save(); ctx.translate(cx, base); ctx.scale(1, flat); const G = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); G.addColorStop(0, 'rgba(62,56,51,1)'); G.addColorStop(0.35, 'rgba(44,40,37,0.85)'); G.addColorStop(0.7, 'rgba(24,22,21,0.45)'); G.addColorStop(1, 'rgba(11,10,12,0)');
  ctx.fillStyle = G; ctx.beginPath(); ctx.arc(0, 0, rx, 0, TAU); ctx.fill(); ctx.restore();
  const fall = n => { const [x, y, z] = eye.rotate([p[n * 3], p[n * 3 + 1], p[n * 3 + 2]]); const t = (y + drop) / KEY[1]; const Z = z - KEY[2] * t; const depth = Math.max(0.5, eye.dist - Z); const s = eye.focal / depth; return { x: cx + (x - KEY[0] * t) * s, y: cy + drop * s, s, squash: Math.min(0.5, drop / depth + 0.06) }; };
  const at = graph.atoms.map((_, n) => fall(n)); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(5,4,5,0.5)';
  for (const b of bonds) if (!hidden(b.a) && !hidden(b.b)) { const u = at[b.a]; const v = at[b.b]; ctx.lineWidth = 0.13 * u.s; ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(v.x, v.y); ctx.stroke(); }
  graph.atoms.forEach((A, n) => {
    if (hidden(n)) return; const q = at[n]; const r = ballOf(A.el)[1] * q.s * 1.35; ctx.save(); ctx.translate(q.x, q.y); ctx.scale(1, q.squash);
    const S = ctx.createRadialGradient(0, 0, r * 0.35, 0, 0, r); S.addColorStop(0, 'rgba(5,4,5,0.72)'); S.addColorStop(1, 'rgba(5,4,5,0)'); ctx.fillStyle = S; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.restore();
  });
}
