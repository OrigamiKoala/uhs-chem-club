/**
 * lab/loupe.js — The close-up: what an eye level with the liquid sees on the glass, or what an instrument's window shows.
 *
 * The scale is drawn from the vessel's own marks at the height the liquid stands, so a buret is read here exactly as it is on the stand. Nothing says the number.
 */
import { wareOf, displays, show, under } from './bench.js';
import { css, liquidLook, paperColor } from './view2d.js';
import { DYES_ON_PAPER, STRIP } from './plates.js';
import { stripMath } from '../../ui/math.js';

/** Centimeters of glass shown, by kind. */
const SPAN = { buret: 1.5, cylinder: 2.2, volumetric: 2.4, pipet: 2.4, beaker: 6, conical: 7 };
export const hasLoupe = (s, id) => { const i = s.items[id]; if (!i) return Boolean(s.tools[id] && displays(s).some(d => d.id === id)); if (i.bottle) return false; if (i.ware === 'plate') return true; return Boolean(SPAN[wareOf(i).kind]) && !i.c.org; };

export function paintLoupe(canvas, s, id) {
  const r = Math.min(2, window.devicePixelRatio || 1); const box = canvas.getBoundingClientRect(); const W = box.width || 200; const H = box.height || 200; if (canvas.width !== Math.round(W * r)) canvas.width = Math.round(W * r); if (canvas.height !== Math.round(H * r)) canvas.height = Math.round(H * r);
  const g = canvas.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); g.fillStyle = '#171618'; g.fillRect(0, 0, W, H); const i = s.items[id]; const t = s.tools[id];
  if (t) return dial(g, W, H, s, t); if (!i) return; if (i.ware === 'plate') return strip(g, W, H, i);
  const w = wareOf(i); const span = SPAN[w.kind]; if (!span) return; const k = H / span; const level = w.levelOf(i.c.ml); const ringy = w.ring && Math.abs(level - w.ring) < 4; const mid = w.ring && !ringy ? Math.min(level, w.ring) : w.ring ? w.ring * 0.5 + level * 0.5 : level - (w.down ? 0 : span * 0.06);
  const Y = y => H / 2 - (y - mid) * k; const ir = Math.min(W * 0.31, Math.max(W * 0.15, w.radiusAt(level) * k)); const wall = Math.max(5, ir * 0.16); const cx = W * 0.42; const surf = Y(level);
  // The wall behind: bright where the window is, darker toward the edge.
  const wallLight = g.createLinearGradient(0, 0, W, 0); wallLight.addColorStop(0, '#35322d'); wallLight.addColorStop(0.5, '#5b564c'); wallLight.addColorStop(1, '#2f2c28'); g.fillStyle = wallLight; g.fillRect(0, 0, W, H);
  const inside = g.createLinearGradient(cx - ir, 0, cx + ir, 0); inside.addColorStop(0, 'rgba(210,222,224,0.30)'); inside.addColorStop(0.2, 'rgba(232,238,238,0.52)'); inside.addColorStop(0.75, 'rgba(226,232,232,0.42)'); inside.addColorStop(1, 'rgba(190,204,208,0.24)'); g.fillStyle = inside; g.fillRect(cx - ir, 0, ir * 2, H);
  const [rgb, a] = liquidLook(i.look, w.R * 1.4); const deep = 0.5 + 0.5 * a; const sag = Math.min(ir * 0.42, k * 0.16);
  if (i.c.ml > 0.01) {
    g.save(); g.beginPath(); g.moveTo(cx - ir, surf - sag); g.bezierCurveTo(cx - ir * 0.72, surf - sag * 0.1, cx - ir * 0.3, surf, cx, surf); g.bezierCurveTo(cx + ir * 0.3, surf, cx + ir * 0.72, surf - sag * 0.1, cx + ir, surf - sag); g.lineTo(cx + ir, H + 4); g.lineTo(cx - ir, H + 4); g.closePath(); g.clip();
    const body = g.createLinearGradient(cx - ir, 0, cx + ir, 0); const shade = f => css(rgb.map(v => v * f), deep); body.addColorStop(0, shade(0.42)); body.addColorStop(0.16, shade(0.86)); body.addColorStop(0.55, shade(1)); body.addColorStop(0.86, shade(0.8)); body.addColorStop(1, shade(0.36)); g.fillStyle = body; g.fillRect(cx - ir, 0, ir * 2, H + 4); g.restore();
    // The curve itself: a dark line where the surface turns light away, and a bright one over it.
    g.lineWidth = Math.max(2, k * 0.03); g.strokeStyle = 'rgba(28,30,32,0.72)'; g.beginPath(); g.moveTo(cx - ir, surf - sag); g.bezierCurveTo(cx - ir * 0.72, surf - sag * 0.1, cx - ir * 0.3, surf, cx, surf); g.bezierCurveTo(cx + ir * 0.3, surf, cx + ir * 0.72, surf - sag * 0.1, cx + ir, surf - sag); g.stroke();
    g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,255,255,0.62)'; g.beginPath(); g.ellipse(cx, surf - sag * 0.9, ir * 0.96, sag * 0.5, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
  }
  for (const side of [-1, 1]) { const x = side < 0 ? cx - ir - wall : cx + ir; const q = g.createLinearGradient(x, 0, x + wall, 0); q.addColorStop(0, 'rgba(36,42,44,0.9)'); q.addColorStop(0.35, 'rgba(236,243,243,0.85)'); q.addColorStop(0.7, 'rgba(120,134,138,0.55)'); q.addColorStop(1, 'rgba(36,42,44,0.85)'); g.fillStyle = q; g.fillRect(x, 0, wall, H); }
  g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(cx - ir * 0.66, 0, ir * 0.14, H); g.fillRect(cx + ir * 0.5, 0, ir * 0.05, H);
  // Marks fired into the front of the glass.
  g.strokeStyle = '#1b1712'; g.fillStyle = '#1b1712'; g.textBaseline = 'middle'; g.textAlign = 'left'; const size = Math.max(11, Math.min(20, H * 0.085)); g.font = `600 ${size}px Quantico, "JetBrains Mono", monospace`; let gap = 1e9; for (let n = 1; n < w.marks.length; n++) gap = Math.min(gap, Math.abs(w.marks[n].y - w.marks[n - 1].y) * k);
  for (const m of w.marks) { const y = Y(m.y); if (y < -20 || y > H + 20) continue; if (gap < 4 && !m.big) continue; g.lineWidth = m.big ? 1.9 : 1.2; g.beginPath(); g.moveTo(cx - ir * 0.96, y); g.lineTo(cx - ir * 0.96 + ir * (m.big ? 1.15 : m.mid ? 0.85 : 0.6), y); g.stroke(); if (m.label) g.fillText(m.label, cx + ir * 0.28, y); }
  if (w.ring) { const y = Y(w.ring); g.lineWidth = 2.4; g.strokeStyle = '#1b1712'; g.beginPath(); g.moveTo(cx - ir - wall * 0.4, y); g.lineTo(cx + ir + wall * 0.4, y); g.stroke(); }
  const head = g.createLinearGradient(0, 0, 0, H); head.addColorStop(0, 'rgba(0,0,0,0.55)'); head.addColorStop(0.16, 'rgba(0,0,0,0)'); head.addColorStop(0.84, 'rgba(0,0,0,0)'); head.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = head; g.fillRect(0, 0, W, H);
}
function dial(g, W, H, s, t) {
  const d = displays(s).find(q => q.id === t.id); if (!d) return; g.fillStyle = '#0c0c0d'; g.fillRect(W * 0.05, H * 0.18, W * 0.9, H * 0.5); g.strokeStyle = '#4c473f'; g.strokeRect(W * 0.05, H * 0.18, W * 0.9, H * 0.5); g.textAlign = 'center'; g.textBaseline = 'middle';
  if (t.kind === 'paper') { g.fillStyle = '#d8c37a'; g.fillRect(W * 0.44, H * 0.2, W * 0.12, H * 0.46); g.fillStyle = paperColor(t.read); g.fillRect(W * 0.44, H * 0.44, W * 0.12, H * 0.22); for (let p = 0; p <= 14; p++) { g.fillStyle = paperColor(p); g.fillRect(W * (0.06 + p * 0.0588), H * 0.76, W * 0.052, H * 0.1); g.fillStyle = '#a9a294'; g.font = `${Math.max(9, H * 0.065)}px "JetBrains Mono", monospace`; if (p % 2 === 0) g.fillText(String(p), W * (0.086 + p * 0.0588), H * 0.925); } return; }
  const text = `${d.text || show(d)}${d.unit ? ` ${d.unit}` : ''}`; let size = Math.min(H * 0.26, 44); g.font = `600 ${size}px "JetBrains Mono", monospace`; while (g.measureText(text).width > W * 0.82 && size > 10) { size -= 1; g.font = `600 ${size}px "JetBrains Mono", monospace`; } g.fillStyle = '#e0a13a'; g.fillText(text, W / 2, H * 0.44); g.fillStyle = '#a9a294'; g.font = `${Math.max(10, H * 0.075)}px Quantico, monospace`; const on = under(s, t.id); g.fillText(on ? stripMath(on.label) : d.label, W / 2, H * 0.82);
}
function strip(g, W, H, i) {
  const k = H / (STRIP.h + 0.8); const X = STRIP.w / 2 * k; const cx = W * 0.56; const Y = y => H - 0.4 * k - y * k; g.fillStyle = '#e4dfd0'; g.fillRect(cx - X, Y(STRIP.h), X * 2, STRIP.h * k); if (i.front > 0) { g.fillStyle = 'rgba(120,120,110,0.26)'; g.fillRect(cx - X, Y(i.front), X * 2, i.front * k); g.strokeStyle = '#8b8677'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(cx - X, Y(i.front)); g.lineTo(cx + X, Y(i.front)); g.stroke(); g.setLineDash([]); }
  if (i.line) { g.strokeStyle = '#4a463f'; g.beginPath(); g.moveTo(cx - X, Y(i.line)); g.lineTo(cx + X, Y(i.line)); g.stroke(); }
  i.lanes.forEach((l, n) => { const x = cx - X + (n + 0.5) * (X * 2 / STRIP.lanes); for (const d of l.dyes) { g.fillStyle = css(DYES_ON_PAPER[d.id].rgb, Math.min(0.95, 0.22 + d.amount * 0.6)); g.beginPath(); g.ellipse(x, Y(d.at), 0.42 * k, 0.34 * k, 0, 0, 7); g.fill(); } });
  // A ruler beside it, zero at the pencil line once there is one.
  const from = i.line || 0; g.fillStyle = '#b99a58'; g.fillRect(cx - X - 1.5 * k, Y(STRIP.h), 1.2 * k, STRIP.h * k); g.strokeStyle = '#2b2419'; g.fillStyle = '#2b2419'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.font = `600 ${Math.max(8, 0.55 * k)}px Quantico, monospace`; for (let n = 0; from + n / 10 <= STRIP.h; n++) { const y = Y(from + n / 10); g.lineWidth = n % 10 ? 0.8 : 1.4; g.beginPath(); g.moveTo(cx - X - 0.3 * k, y); g.lineTo(cx - X - (n % 10 === 0 ? 0.62 : n % 5 === 0 ? 0.5 : 0.42) * k, y); g.stroke(); if (n % 10 === 0) g.fillText(String(n / 10), cx - X - 0.72 * k, y); }
}
