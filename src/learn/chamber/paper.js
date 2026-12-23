/**
 * chamber/paper.js — A sheet of chart paper as it would look photographed on the chamber's dark set: warm fibrous stock, a printed grid, sprocket
 * holes along its long edges, a curl at the end where it was torn off, held under a satin steel bar and lit by the same key lamp as the
 * molecules (`gloss.js`). What is written on it (`spectrum.js`) is flat ink. Without a browser's canvas the sheet is plain color.
 */
import { rodPaint } from './gloss.js';

export const INK = '#1b2030'; export const PENCIL = '#b0301f'; export const PEN2 = '#1f5c66';
const browser = () => typeof document !== 'undefined' && typeof ImageData !== 'undefined';
const TILE = 256; let fibers = null;
/** A square of paper fibers that repeats: fine grain, and a few hundred short hairs, darker or lighter than the stock. */
function fiberTile() {
  if (fibers) return fibers; const c = document.createElement('canvas'); c.width = c.height = TILE; const x = c.getContext('2d'); const img = new ImageData(TILE, TILE); let s = 7; const next = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const soft = new Float32Array(TILE * TILE); for (let k = 0; k < soft.length; k++) soft[k] = next();
  for (let j = 0; j < TILE; j++) for (let i = 0; i < TILE; i++) { let v = 0; for (let d = -1; d <= 1; d++) v += soft[((j + d + TILE) % TILE) * TILE + (i + TILE) % TILE] + soft[j * TILE + (i + d + TILE) % TILE]; const k = (j * TILE + i) * 4; const t = (v / 6 - 0.5) * 2; const dark = t < 0; img.data[k] = dark ? 70 : 255; img.data[k + 1] = dark ? 58 : 250; img.data[k + 2] = dark ? 40 : 238; img.data[k + 3] = Math.min(34, Math.abs(t) * 30); }
  x.putImageData(img, 0, 0); x.lineCap = 'round';
  for (let k = 0; k < 320; k++) { const a = next() * Math.PI * 2; const L = 4 + next() * 13; const px = next() * TILE; const py = next() * TILE; const b = a + (next() - 0.5) * 1.6; x.strokeStyle = next() < 0.6 ? `rgba(96,78,52,${0.03 + next() * 0.05})` : `rgba(255,252,244,${0.05 + next() * 0.1})`; x.lineWidth = 0.5 + next() * 0.6; for (const ox of [0, -TILE, TILE]) for (const oy of [0, -TILE, TILE]) { x.beginPath(); x.moveTo(px + ox, py + oy); x.quadraticCurveTo(px + ox + Math.cos(a) * L * 0.6, py + oy + Math.sin(a) * L * 0.6, px + ox + Math.cos(b) * L, py + oy + Math.sin(b) * L); x.stroke(); } }
  return (fibers = c);
}
const deep = (h, w) => Math.max(h < 120 ? 3.6 : 5, Math.min(9, Math.min(h, w) * 0.024));
/** Where on a W by H canvas the paper lies, and the part of it inside the holes. */
export function sheetBox(W, H) { const small = H < 220; const m = small ? 5 : 12; const p = { x: m, y: small ? 5 : 11, w: W - m * 2 - (small ? 2 : 6), h: H - (small ? 12 : 28) }; const r = deep(p.h, p.w); return { ...p, hole: r, in: { x: p.x + 4, y: p.y + r * 2.1, w: p.w - 10, h: p.h - r * 4.2 } }; }

/** Paint the bare sheet. `grid` is { x: [px, ...], y: [px, ...], major: Set of px } for its printed lines, or null for plain stock. */
export function paintSheet(ctx, W, H, grid = null) {
  const b = sheetBox(W, H); const { x, y, w, h } = b; const r = b.hole; const right = x + w;
  // The torn end: an edge that is not quite straight.
  const edge = []; const n = Math.max(8, Math.round(h / 7)); for (let k = 0; k <= n; k++) edge.push([right - 1.2 - Math.abs(Math.sin(k * 12.9898) * 43758.5453 % 1) * 1.8, y + h * k / n]);
  const outline = () => { ctx.beginPath(); ctx.moveTo(x, y); for (const p of edge) ctx.lineTo(...p); ctx.lineTo(x, y + h); ctx.closePath(); };
  // Its shadow on the set, thrown down and to the right by the key lamp: tight where it lies flat, wide under the curl.
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = Math.min(22, H * 0.05); ctx.shadowOffsetX = 5; ctx.shadowOffsetY = 8; ctx.fillStyle = '#cfc6b3'; outline(); ctx.fill(); ctx.restore();
  ctx.save(); outline(); ctx.clip();
  const stock = ctx.createLinearGradient(x, y, x + w * 0.9, y + h * 1.25); stock.addColorStop(0, '#f1ead9'); stock.addColorStop(0.45, '#e6dfcd'); stock.addColorStop(1, '#c6bda8'); ctx.fillStyle = stock; ctx.fillRect(x, y, w, h);
  if (grid) { ctx.lineWidth = 1; for (const [list, up] of [[grid.x, true], [grid.y, false]]) for (const v of list) { const strong = grid.major?.has(v); ctx.strokeStyle = strong ? 'rgba(124,104,66,0.42)' : 'rgba(124,104,66,0.2)'; const q = Math.round(v) + 0.5; ctx.beginPath(); if (up) { ctx.moveTo(q, b.in.y); ctx.lineTo(q, b.in.y + b.in.h); } else { ctx.moveTo(x, q); ctx.lineTo(right, q); } ctx.stroke(); } }
  if (browser()) { ctx.fillStyle = ctx.createPattern(fiberTile(), 'repeat'); ctx.fillRect(x, y, w, h); }
  // The lamp above and to the left, as a pool; then the curl: a soft bright ridge, and the far side of it falling away from the light.
  const pool = ctx.createRadialGradient(x + w * 0.24, y - h * 0.15, 0, x + w * 0.24, y - h * 0.15, w * 0.85); pool.addColorStop(0, 'rgba(255,246,226,0.34)'); pool.addColorStop(0.6, 'rgba(255,240,214,0.06)'); pool.addColorStop(1, 'rgba(40,28,14,0.16)'); ctx.fillStyle = pool; ctx.fillRect(x, y, w, h);
  const curl = Math.min(70, w * 0.13); const C = ctx.createLinearGradient(right - curl, 0, right, 0); for (const [t, col] of [[0, 'rgba(255,248,232,0)'], [0.42, 'rgba(255,248,232,0.3)'], [0.66, 'rgba(90,72,48,0.08)'], [1, 'rgba(52,38,22,0.46)']]) C.addColorStop(t, col); ctx.fillStyle = C; ctx.fillRect(right - curl, y, curl, h);
  ctx.restore();
  // Sprocket holes: the dark set seen through them, a shadow along the upper left lip and light on the lower right one.
  const gap = r * 3.1; const count = Math.floor((w - r * 3) / gap); const from = x + (w - (count - 1) * gap) / 2;
  for (let k = 0; k < count; k++) for (const cy of [y + r * 1.25, y + h - r * 1.25]) {
    const cx = from + k * gap; const R = r * 0.52; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fillStyle = '#131114'; ctx.fill();
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,250,236,0.75)'; ctx.beginPath(); ctx.arc(cx, cy, R + 0.4, -0.2, Math.PI * 0.75); ctx.stroke(); ctx.strokeStyle = 'rgba(60,44,24,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, R + 0.2, Math.PI * 0.85, Math.PI * 1.75); ctx.stroke();
  }
  // The steel bar that holds the near end down, and the shadow under it.
  const bw = Math.max(6, r * 1.15); const bx = x + bw * 0.2; const S = ctx.createLinearGradient(bx, 0, bx + bw * 2.3, 0); S.addColorStop(0, 'rgba(24,16,8,0.62)'); S.addColorStop(1, 'rgba(24,16,8,0)'); ctx.fillStyle = S; ctx.fillRect(bx, y, bw * 2.3, h);
  const a = { x: bx, y: y - 3 }; const c = { x: bx, y: y + h + 4 }; ctx.strokeStyle = rodPaint(ctx, a, c, bw); ctx.lineWidth = bw; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(c.x, c.y); ctx.stroke();
  return b;
}

/** A pencil line gone over twice, as a hand draws a ring: never quite round, never quite closed. */
export function pencilRing(ctx, cx, cy, rx, ry, seed = 1) {
  ctx.save(); ctx.strokeStyle = PENCIL; ctx.lineCap = 'round'; const r = k => { const v = Math.sin(seed * 91.7 + k * 47.3) * 43758.5453; return v - Math.floor(v) - 0.5; };
  for (let pass = 0; pass < 2; pass++) { ctx.globalAlpha = pass ? 0.55 : 0.92; ctx.lineWidth = pass ? 1.3 : 2.1; ctx.beginPath(); for (let k = 0; k <= 40; k++) { const t = -2 + pass * 0.4 + k / 40 * (Math.PI * 2 + 0.25); const w = 1 + 0.05 * Math.sin(t * 2 + r(pass) * 6) + 0.03 * Math.sin(t * 3 + r(pass + 4) * 6); ctx[k ? 'lineTo' : 'moveTo'](cx + Math.cos(t) * rx * w + r(9 + pass) * 1.4, cy + Math.sin(t) * ry * w + r(12 + pass) * 1.4); } ctx.stroke(); }
  ctx.restore();
}
