/**
 * lab/view2d.js — The bench at 3D Off: the same glass, levels and colors as the built one, drawn from the front.
 *
 * It reads the same places (`layout.js`) and the same profiles (`ware.js`). Draws only when something has changed.
 */
import { places, standing, TOOL_SIZE, SHELF } from './layout.js';
import { wareOf, displays, show, under } from './bench.js';
import { tippedLevel } from './ware.js';
import { FACE } from './gesture.js';
import { DYES_ON_PAPER, STRIP } from './plates.js';
import { drawMathText } from '../../ui/math-canvas.js';
import { stripMath } from '../../ui/math-strip.js';

const INK = '#d9d2c4'; const DIM = '#8d867a'; const AMBER = '#e0a13a'; const PLATE = '#1c1b1d'; export const LEAN = 0.34;
export const css = (rgb, a = 1) => `rgba(${rgb.map(v => Math.round(255 * Math.min(1, v) ** (1 / 2.2))).join(',')},${a})`;
/** What a liquid looks like in a vessel this wide: [color, how solid it looks]. */
export function liquidLook(look, cm = 4) { if (!look) return [[0.8, 0.86, 0.9], 0.2]; const rgb = look.rgb.map(v => Math.max(0.002, v) ** Math.max(1, cm * 0.55)); const dark = 1 - Math.min(...rgb); return [rgb.map(v => 0.03 + v * 0.9), 0.26 + 0.66 * Math.min(1, dark * 1.3)]; }

export class View2D {
  constructor(host, eye) { this.eye = eye; this.canvas = document.createElement('canvas'); this.canvas.className = 'lab-glass'; host.appendChild(this.canvas); this.g = this.canvas.getContext('2d'); this.dirty = true; this.hand = {}; this.stream = null; }
  set(s, hand, L) { this.s = s; this.hand = hand; this.L = L; this.dirty = true; }
  /** Centimeters on the bench to pixels on the screen. */
  project(x, y, z) { const e = this.eye; const k = e.scale; const [cx, cy] = e.centre; return [cx + (x - e.now.x) * k, cy - (y - z * LEAN - e.now.y) * k, k]; }
  unproject(px, py, z) { const e = this.eye; const k = e.scale; const [cx, cy] = e.centre; return [(px - cx) / k + e.now.x, (cy - py) / k + e.now.y + z * LEAN]; }
  resize(W, H) { const r = Math.min(2, window.devicePixelRatio || 1); if (this.canvas.width !== Math.round(W * r) || this.canvas.height !== Math.round(H * r)) { this.canvas.width = Math.round(W * r); this.canvas.height = Math.round(H * r); this.canvas.style.width = `${W}px`; this.canvas.style.height = `${H}px`; this.dirty = true; } this.r = r; this.W = W; this.H = H; }
  update(dt) { if (this.stream) { this.stream.t -= dt; this.dirty = true; if (this.stream.t <= 0) this.stream = null; } if (!this.dirty || !this.s) return; this.dirty = false; this.paint(); }
  flow(m) { this.stream = { ...m, t: 0.22 }; this.dirty = true; }

  paint() {
    const { g, s, L } = this; g.setTransform(this.r, 0, 0, this.r, 0, 0); g.fillStyle = '#0f0e10'; g.fillRect(0, 0, this.W, this.H); const k = this.eye.scale;
    const box = (x0, y0, x1, y1, z, fill, stroke = '#3a3733') => { const a = this.project(x0, y1, z); const b = this.project(x1, y0, z); g.fillStyle = fill; g.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); g.strokeStyle = stroke; g.lineWidth = 1; g.strokeRect(a[0] + 0.5, a[1] + 0.5, b[0] - a[0], b[1] - a[1]); };
    const far = this.project(0, 0, -28)[1]; const near = this.project(0, 0, 22)[1]; const low = this.project(0, -3, 22)[1]; g.fillStyle = '#2a2826'; g.fillRect(0, far, this.W, near - far); g.fillStyle = '#383530'; g.fillRect(0, near, this.W, low - near); g.fillStyle = '#171618'; g.fillRect(0, low, this.W, this.H); g.fillStyle = '#4a463f'; g.fillRect(0, far, this.W, 1); g.fillRect(0, near, this.W, 1);
    const s0 = L.shelf.x - L.shelf.w / 2 - 5; const s1 = L.shelf.x + L.shelf.w / 2 + 5; const lip = this.lip = Math.max(2.2, 38 / k); if (L.tiers) for (const x of [s0 + 1.4, s1 - 1.4]) box(x - 0.7, 0, x + 0.7, SHELF.y[L.tiers - 1], SHELF.z, '#232124'); for (let t = 0; t < L.tiers; t++) box(s0, SHELF.y[t] - lip, s1, SHELF.y[t], SHELF.z, '#34302a');
    const things = [...Object.values(s.tools).map(t => ({ t, p: L.ids[t.id] })), ...Object.values(s.items).map(i => ({ i, p: standing(s, L, i.id, this.hand) }))].sort((a, b) => a.p.z + (a.i ? (a.p.held ? 90 : a.p.inside ? -0.5 : a.i.on ? 8.1 : 0) : 0) - b.p.z - (b.i ? (b.p.held ? 90 : b.p.inside ? -0.5 : b.i.on ? 8.1 : 0) : 0));
    for (const h of L.holders) { const [x, y] = this.project(h.x, 0, h.z); g.strokeStyle = '#6a655c'; g.fillStyle = '#3c3935'; g.lineWidth = Math.max(1, 0.3 * k); if (h.kind === 'rack') { for (const q of [0, 3.6, 7.8]) g.fillRect(x - h.w / 2 * k, y - (q + 0.5) * k, h.w * k, 0.5 * k); for (const q of [-1, 1]) g.fillRect(x + q * h.w / 2 * k - (q > 0 ? 0.5 * k : 0), y - 8.3 * k, 0.5 * k, 8.3 * k); } else { g.fillRect(x - 3.2 * k, y - 0.8 * k, 6.4 * k, 0.8 * k); g.beginPath(); g.moveTo(x - 1.6 * k, y - 0.8 * k); g.lineTo(x - 1.6 * k, y - 25 * k); for (const q of [8, 23.4]) { g.moveTo(x - 1.6 * k, y - q * k); g.lineTo(x + 0.6 * k, y - q * k); } g.stroke(); } }
    for (const q of things) { if (q.t) this.tool(q.t, q.p, k); else this.item(q.i, q.p, k); }
    if (this.stream) this.drip(k);
  }
  /** A ring of corners round what is in the hand, or what the next act is for. */
  mark(x, y, w, h, color) { const g = this.g; g.strokeStyle = color; g.lineWidth = 2; const n = Math.min(10, w / 3, h / 3); g.beginPath(); for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) { g.moveTo(cx + sx * n, cy); g.lineTo(cx, cy); g.lineTo(cx, cy + sy * n); } g.stroke(); }
  /** A name under a thing, on two lines when it will not fit over its own place on the bench. */
  tag(text, x, y, on, wide = 9) { const g = this.g; const size = Math.max(9, Math.min(13, this.eye.scale * 1.5)); const room = wide * this.eye.scale; let lines = [text]; if (stripMath(text).length * size * 0.58 > room) { lines = text.includes(', ') ? text.split(/,\s+/) : !text.includes('$') && text.includes(' ') ? [text.slice(0, text.lastIndexOf(' ')), text.slice(text.lastIndexOf(' ') + 1)] : [text]; } lines.forEach((q, n) => drawMathText(g, q, x, y + (n - (lines.length - 1) / 2) * (size + 3), { size: Math.max(8, Math.min(size, room / (stripMath(q).length * 0.58))), color: on ? AMBER : INK, align: 'center' })); }
  state(id) { return id === this.hand.held || id === this.hand.over ? AMBER : this.hand.point?.includes(id) ? '#8fa67a' : null; }

  item(i, p, k) {
    const { g } = this; const w = wareOf(i); const [x, y] = this.project(p.x, p.y, p.z); g.save(); g.translate(x, y); const R = w.R * k; const c = this.state(i.id);
    if (i.ware === 'plate') { this.strip(i, k); g.restore(); if (c) this.mark(x - 4 * k, y - 11.4 * k, 8 * k, 11.8 * k, c); return; }
    if (i.ware === 'sheet') { g.fillStyle = '#d8d2c2'; g.beginPath(); g.ellipse(0, -0.15 * k, 3.4 * k, 1.1 * k, 0, 0, 7); g.fill(); this.heap(i, 3 * k, k); g.restore(); if (c) this.mark(x - 3.8 * k, y - 2.4 * k, 7.6 * k, 3.6 * k, c); return; }
    if (w.stand) { g.fillStyle = '#4c4a47'; g.fillRect(-5.5 * k, -1.2 * k, 11 * k, 1.2 * k); g.fillRect(-4.6 * k, -(w.lift + Math.min(58, w.h)) * k, 0.9 * k, (w.lift + Math.min(58, w.h)) * k); const arm = -(w.lift + (w.kind === 'sep' ? 13 : w.h * 0.55)) * k; g.fillRect(-4.6 * k, arm, 4.8 * k, 1 * k); g.translate(0, -w.lift * k); }
    if (p.tilt) { g.rotate(-p.tilt); }
    this.glass(i, w, k, p); g.restore();
    const top = w.stand ? w.lift + w.h : w.h; if (c && !p.held) { const wide = Math.max(R, 6) + 6; if (p.held) this.mark(x - wide * 1.6, y - w.h * k, wide * 3.2, w.h * k + 6, c); else this.mark(x - wide, y - top * k - 5, wide * 2, top * k + 9, c); }
    if (i.bottle && !p.held && !i.on && k > 3.2 && !this.worded(i, w, k) && y + this.lip * k / 2 > this.eye.box.t + 10) this.tag(i.short || i.label, x, y + this.lip * k / 2, c === AMBER, p.half ? p.half * 2 + 1 : 9);
  }

  glass(i, w, k, p) {
    const { g } = this; const path = (pts, close = true) => { g.beginPath(); pts.forEach(([r, y], n) => (n ? g.lineTo(r * k, -y * k) : g.moveTo(r * k, -y * k))); for (let n = pts.length - 1; n >= 0; n--) g.lineTo(-pts[n][0] * k, -pts[n][1] * k); if (close) g.closePath(); };
    const solidBody = { foam: '#d9d6cd', plastic: '#cfd2d2', china: '#d5d0c4' }[w.material];
    if (w.kind === 'cuvette') { const h = w.h * k; const r = w.R * k; const f = Math.min(1, i.c.ml / 3.5); const [rgb, a] = liquidLook(i.look, 1.4); g.fillStyle = css(rgb, a); g.fillRect(-r * 0.86, -h * 0.9 * f - 0.1 * k, r * 1.72, h * 0.9 * f); g.strokeStyle = '#aebac0'; g.lineWidth = 1.2; g.strokeRect(-r, -h, r * 2, h); if (i.smudge) { g.fillStyle = 'rgba(200,195,180,0.35)'; g.beginPath(); g.ellipse(0, -h * 0.5, r * 0.6, h * 0.18, 0.5, 0, 7); g.fill(); } return; }
    if (i.bottle) { // what is in a bottle on the shelf
      if (p.tilt && i.kind !== 'dropper') { path(w.outer); this.slosh(w, w.cap * (i.kind === 'jar' ? 0.5 : 0.55), p.tilt, k, i.kind === 'jar' ? css(i.rgb || [0.8, 0.8, 0.78], 0.95) : i.color ? css(i.color, 0.75) : 'rgba(150,175,185,0.35)'); path(w.outer); g.strokeStyle = '#9fa9ab'; g.lineWidth = 1.2; g.stroke(); this.paperLabel(i, w, k); return; }
      const full = w.kind === 'bottle' ? w.h * (i.kind === 'jar' ? 0.6 : 0.58) : w.h * 0.6; path(w.outer.filter(q => q[1] <= full).concat([[w.radiusAt(full) + w.wall, full]])); g.fillStyle = i.kind === 'jar' ? css(i.rgb || [0.8, 0.8, 0.78], 0.95) : i.color ? css(i.color, 0.75) : w.material === 'amber' ? 'rgba(120,66,20,0.75)' : 'rgba(150,175,185,0.3)'; g.fill();
      path(w.outer); g.fillStyle = w.material === 'amber' ? 'rgba(120,66,20,0.35)' : 'rgba(190,205,210,0.10)'; g.fill(); g.strokeStyle = '#9fa9ab'; g.lineWidth = 1.2; g.stroke(); g.fillStyle = i.bulb || i.kind === 'dropper' ? '#4a2a24' : '#383735'; g.fillRect(-(w.rim + 0.25) * k, -(w.h + (i.kind === 'dropper' ? 2.4 : 1.1)) * k, (w.rim + 0.25) * 2 * k, (i.kind === 'dropper' ? 2.4 : 1.4) * k);
      this.paperLabel(i, w, k); return;
    }
    if (solidBody) { path(w.outer); g.fillStyle = solidBody; g.fill(); g.strokeStyle = '#77736a'; g.stroke(); if (w.kind === 'cup' && i.c.ml > 0.5) { const y = w.levelOf(i.c.ml); g.fillStyle = css(liquidLook(i.look, 6)[0], 0.8); g.beginPath(); g.ellipse(0, -w.h * k, w.radiusAt(w.h) * 0.94 * k, 0.9 * k, 0, 0, 7); g.fill(); void y; } if (i.lid) { g.fillStyle = '#bcb8ad'; g.fillRect(-(w.rim + 0.3) * k, -(w.h + 0.9) * k, (w.rim + 0.3) * 2 * k, 1 * k); } this.heap(i, w.R * 0.75 * k, k, w.floor); return; }
    const ml = (i.look?.ml ?? i.c.ml) || 0;
    if (ml > 0.02 && Math.abs(p.tilt || 0) > 0.03 && w.kind !== 'pipet') { path(w.outer); const [rgb, a] = liquidLook(i.look, w.R * 1.5); this.slosh(w, ml, p.tilt, k, css(rgb, a)); }
    else if (ml > 0.02) { let from = w.floor; const bands = i.layers ? i.layers : [{ ml, rgb: null }]; let sum = 0; for (const b of bands) { sum += b.ml; const to = w.levelOf(sum); const pts = []; for (let n = 0; n <= 18; n++) { const y = from + (to - from) * n / 18; pts.push([w.radiusAt(y), y]); } path(pts); const [rgb, a] = b.rgb ? [b.rgb, 0.45] : liquidLook(i.look, w.R * 1.5); g.fillStyle = css(rgb, a); g.fill(); if (!p.tilt) { g.strokeStyle = 'rgba(235,240,240,0.55)'; g.lineWidth = 1; g.beginPath(); const r = w.radiusAt(to) * k; g.moveTo(-r, -to * k - 1); g.quadraticCurveTo(0, -to * k + 1.6, r, -to * k - 1); g.stroke(); } from = to; } }
    this.heap(i, w.radiusAt(w.floor + 0.3) * 0.85 * k, k, w.floor);
    if (i.fizz && ml > 1) { g.fillStyle = 'rgba(240,245,245,0.75)'; for (let n = 0; n < 16; n++) { const y = w.floor + (w.levelOf(ml) - w.floor) * ((n * 0.37) % 1); g.beginPath(); g.arc(((n * 0.61) % 1 - 0.5) * 1.4 * w.radiusAt(y) * k, -y * k, 1.3, 0, 7); g.fill(); } }
    path(w.outer, false); g.fillStyle = 'rgba(200,215,220,0.07)'; g.fill(); g.strokeStyle = '#b4c0c4'; g.lineWidth = 1.3; g.stroke();
    if (w.marks.length && k > 3) { g.strokeStyle = 'rgba(225,222,212,0.75)'; g.lineWidth = 0.8; g.beginPath(); const least = 2.2 / k; let last = -9; for (const m of w.marks) { if (!m.big && (k < 9 || Math.abs(m.y - last) < least)) continue; last = m.y; const r = w.radiusAt(m.y) * k; g.moveTo(-r, -m.y * k); g.lineTo(-r + (m.big ? 0.9 : 0.5) * r, -m.y * k); } g.stroke(); }
    if (w.ring) { g.strokeStyle = AMBER; g.lineWidth = 1; g.beginPath(); const r = (w.radiusAt(w.ring) + w.wall) * k + 1; g.moveTo(-r, -w.ring * k); g.lineTo(r, -w.ring * k); g.stroke(); }
    if (w.kind === 'buret' || w.kind === 'sep') { g.fillStyle = '#8c8579'; const y = -(w.kind === 'sep' ? 3.6 : 7) * k; g.fillRect(-1.1 * k, y - 0.35 * k, 2.2 * k, 0.7 * k); g.save(); g.translate(1.4 * k, y); g.rotate(-(this.hand.taps?.[i.id] || 0) * Math.PI / 2); g.fillStyle = '#e9e5da'; g.fillRect(-0.3 * k, -1.3 * k, 0.6 * k, 2.6 * k); g.restore(); }
    if (i.condenser) { g.strokeStyle = '#b4c0c4'; g.strokeRect(-1.4 * k, -(w.h + 17) * k, 2.8 * k, 17 * k); }
  }
  /** The label pasted on a bottle, with its words on it as soon as they are large enough to read. */
  worded(i, w, k) { const words = i.short || i.label; const lines = words.includes(', ') ? words.split(/,\s+/) : !words.includes('$') && words.includes(' ') ? words.split(/\s+(?=\S+$)/) : [words]; const size = Math.min(15, w.h * 0.27 * k / (lines.length * 1.35 + 0.3), (w.R * 1.64 * k - 6) / (Math.max(...lines.map(q => stripMath(q).length)) * 0.56)); return k > 14 && size > 8.5 ? { lines, size } : null; }
  paperLabel(i, w, k) {
    const { g } = this; const W = w.R * 1.64 * k; const H = w.h * 0.27 * k; const q = this.worded(i, w, k);
    g.fillStyle = '#d8d0bd'; g.fillRect(-W / 2, -w.h * 0.46 * k, W, H); if (!q) return; const { lines, size } = q; lines.forEach((q, n) => drawMathText(g, q, 0, -w.h * 0.46 * k + H / 2 + (n - (lines.length - 1) / 2) * size * 1.35, { size, color: '#2a211a', align: 'center', maxW: W - 6 }));
  }
  /** What is in a tipped vessel stays level: the shape already drawn is the glass it is cut off by. */
  slosh(w, ml, tilt, k, color) { const { g } = this; g.save(); g.clip(); g.rotate(tilt); g.fillStyle = color; const y = tippedLevel(w, ml, tilt); g.fillRect(-60 * k, -y * k, 120 * k, 120 * k); g.restore(); }
  /** What has settled, or lies dry. */
  heap(i, r, k, floor = 0) { const list = i.look?.solids || []; const g = this.g; const total = list.reduce((t, q) => t + q.g, 0); if (total < 0.003) return; const h = Math.min(2.2, 0.25 + Math.cbrt(total) * 0.7) * k; const main = list.reduce((a, b) => (b.g > a.g ? b : a)); g.fillStyle = css(main.rgb || [0.9, 0.9, 0.88]); g.beginPath(); g.moveTo(-r, -floor * k); g.quadraticCurveTo(-r * 0.4, -floor * k - h, 0, -floor * k - h); g.quadraticCurveTo(r * 0.4, -floor * k - h, r, -floor * k); g.closePath(); g.fill(); }
  strip(i, k) {
    const g = this.g; const X = STRIP.w / 2 * k; g.fillStyle = '#e4dfd0'; g.fillRect(-X, -STRIP.h * k, X * 2, STRIP.h * k); if (i.front > 0) { g.fillStyle = 'rgba(120,120,110,0.28)'; g.fillRect(-X, -i.front * k, X * 2, i.front * k); } if (i.line) { g.strokeStyle = '#55514a'; g.lineWidth = 1; g.beginPath(); g.moveTo(-X, -i.line * k); g.lineTo(X, -i.line * k); g.stroke(); }
    i.lanes.forEach((l, n) => { const x = -X + (n + 0.5) * (X * 2 / STRIP.lanes); for (const d of l.dyes) { g.fillStyle = css(DYES_ON_PAPER[d.id].rgb, Math.min(0.95, 0.25 + d.amount * 0.6)); g.beginPath(); g.ellipse(x, -d.at * k, 0.42 * k, 0.36 * k, 0, 0, 7); g.fill(); } });
  }

  tool(t, p, k) {
    const { g } = this; const z = TOOL_SIZE[t.kind]; const [x, y] = this.project(p.x, p.y, p.z); const X = a => x + a * k; const Y = b => y - b * k; const R = (x0, y0, w, h, fill = PLATE, line = '#57524a') => { g.fillStyle = fill; g.fillRect(X(x0), Y(y0 + h), w * k, h * k); g.strokeStyle = line; g.lineWidth = 1; g.strokeRect(X(x0), Y(y0 + h), w * k, h * k); };
    const d = displays(this.s).find(q => q.id === t.id); const text = (str, a, b, size, color = AMBER) => { g.fillStyle = color; g.font = `${Math.max(7, size * k)}px "JetBrains Mono", monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(str, X(a), Y(b)); g.textBaseline = 'alphabetic'; };
    const c = this.state(t.id);
    switch (t.kind) {
      case 'balance': R(-9, 0, 18, 4.4, '#3b3a38'); R(-1, 4.4, 2, 0.9, '#57524a'); R(-7, 5.2, 14, 0.8, '#8d8d8b'); R(-8.2, 1, 11.3, 2.4, '#101010'); text(`${show(d)} g`, -2.55, 2.15, 1.7); break;
      case 'hotplate': R(-8, 0, 16, 8, '#3b3a38'); R(-7.4, 8, 14.8, 2, t.level ? '#a8a49a' : '#77746d'); R(0.6, 2.6, 6.6, 2.8, '#101010'); text(['OFF', 'WARM', 'HOT'][t.level], 3.9, 3.95, 1.5, t.level ? AMBER : DIM); break;
      case 'ice': R(-8.6, 0, 17.2, 7, '#40505a'); for (let n = 0; n < 9; n++) R(-7.8 + n * 1.75, 6 + (n % 2) * 0.7, 1.5, 1.4, '#b9ccd4', '#8fa3ab'); break;
      case 'bath': R(-9, 0, 18, 8, '#4a4842'); R(-8, 7.2, 16, 0.8, '#7f979f'); R(-3.6, 2.2, 7.2, 2.8, '#101010'); text(`${(t.T - 273.15).toFixed(0)} °C`, 0, 3.55, 1.7); break;
      case 'oven': R(-14, 0, 28, 25, '#4a4843'); R(-11, 6, 22, 14, '#171614'); R(-11, 7.4, 22, 0.4, '#8a8579'); R(-3.8, 21.2, 7.6, 2.8, '#101010'); text('110 °C', 0, 22.55, 1.6); break;
      case 'spectro': R(-14, 0, 28, 8, '#454340'); R(-10.6, 8, 5.4, 2.4, '#1a1918'); R(-2.8, 3.9, 15.8, 3.2, '#101010'); text(d.text || show(d), 5.1, 5.45, 2); R(-0.1, 0.9, 5.1, 2.3, '#101010'); text(k > 7 ? `${t.nm} nm` : `${t.nm}`, 2.45, 2, 1.15, INK); break;
      case 'watch': R(-4, 0, 8, 8.4, '#3b3a38'); R(-3.3, 4.4, 6.6, 3, '#101010'); text(`${show(d)} s`, 0, 5.85, 1.6); break;
      case 'probe': case 'ph': { const held = this.hand.held === t.id && this.hand.at; const host = held ? this.hand.at : t.in && this.s.items[t.in] ? standing(this.s, this.L, t.in, this.hand) : null; const w = z.w; R(-w, 0, w * 2, 6.4, '#3b3a38'); R(-w + 0.6, 2.4, w * 2 - 1.2, 3, '#101010'); text(d.text || show(d), 0, 3.9, 1.5); const q = host ? this.project(host.x + 0.6, host.y + 2, host.z) : [X(0), Y(7)]; g.strokeStyle = '#c9cdcc'; g.lineWidth = Math.max(2, 0.5 * k); g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0], q[1] - 15 * k); g.stroke(); g.strokeStyle = '#2b2a28'; g.lineWidth = Math.max(1, 0.25 * k); g.beginPath(); g.moveTo(q[0], q[1] - 15 * k); g.quadraticCurveTo((q[0] + X(0)) / 2, q[1] - 19 * k, X(0), Y(6.4)); g.stroke(); break; }
      case 'paper': { R(-2.6, 0, 5.2, 3, '#b58a2c'); if (t.read !== null) { R(-0.5, 3, 1, 4, '#d8c37a'); R(-0.5, 5.4, 1, 1.6, paperColor(t.read)); } break; }
      case 'filter': { const f = (pts, fill) => { g.beginPath(); pts.forEach((q, n) => (n ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1])))); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = '#b4c0c4'; g.stroke(); }; f([[-4.4, 0], [4.4, 0], [2, 9], [2, 13.6], [-2, 13.6], [-2, 9]], 'rgba(200,215,220,0.08)'); if (t.passed > 0) { const h = Math.min(7, t.passed / 22); f([[-4.3, 0.2], [4.3, 0.2], [4.3 - h * 0.25, h], [-4.3 + h * 0.25, h]], 'rgba(160,185,195,0.35)'); } f([[-0.6, 10], [0.6, 10], [0.7, 16], [3.8, 18], [3.9, 23], [-3.9, 23], [-3.8, 18], [-0.7, 16]], '#d5d0c4'); break; }
      case 'syringe': { R(-4, 11, 18, 4.4, 'rgba(200,215,220,0.10)', '#b4c0c4'); const px = -3.4 + Math.min(100, t.ml) / 100 * 14; R(px, 11.3, 0.8, 3.8, '#77736a'); R(px, 12.8, 8, 0.7, '#8d8d8b'); R(4, 0, 1.4, 11, '#4c4a47'); g.strokeStyle = '#a8553a'; g.lineWidth = Math.max(2, 0.6 * k); g.beginPath(); g.moveTo(X(-4), Y(13.2)); g.quadraticCurveTo(X(-9), Y(20), X(-10), Y(14)); g.stroke(); text(`${show(d)} mL`, 5, 17.4, 1.7); if (t.vial) R(-13.5, 15, 2, 4.4, 'rgba(160,185,195,0.5)'); break; }
      case 'melt': R(-5.5, 0, 11, 12, '#454340'); R(-3.4, 7, 6.8, 3, '#101010'); text(d.text || show(d), 0, 8.5, 1.3); R(-1.4, 12, 2.8, 6, '#6c6a64'); break;
      default: R(-3, 0, 6, 6);
    }
    for (const f of FACE[t.kind] || []) {
      const [fx, fy, fw, fh] = f.at; const mx = X(fx + fw / 2); const my = Y(fy + fh / 2);
      if (f.knob) { const turn = q => -Math.PI / 2 + (q - 1) * 0.95; const r = 1.9 * k; for (const q of [0, 1, 2]) { const a = turn(q); g.strokeStyle = q === t.level ? AMBER : DIM; g.lineWidth = Math.max(1, 0.18 * k); g.beginPath(); g.moveTo(mx + Math.cos(a) * r * 1.2, my + Math.sin(a) * r * 1.2); g.lineTo(mx + Math.cos(a) * r * 1.5, my + Math.sin(a) * r * 1.5); g.stroke(); } g.fillStyle = '#57524a'; g.strokeStyle = '#8d867a'; g.lineWidth = 1; g.beginPath(); g.arc(mx, my, r, 0, 7); g.fill(); g.stroke(); const a = turn(t.level); g.strokeStyle = INK; g.lineWidth = Math.max(1.5, 0.3 * k); g.beginPath(); g.moveTo(mx + Math.cos(a) * r * 0.3, my + Math.sin(a) * r * 0.3); g.lineTo(mx + Math.cos(a) * r * 0.85, my + Math.sin(a) * r * 0.85); g.stroke(); continue; }
      R(fx, fy, fw, fh, '#57524a', '#8d867a'); text(f.name, fx + fw / 2, fy + fh / 2 - 0.05, f.name.length > 1 ? 1.15 : 1.7, INK);
    }
    if (c) this.mark(X(-z.w) - 3, Y(z.h) - 4, z.w * 2 * k + 6, z.h * k + 8, c);
  }
  drip(k) { const m = this.stream; const b = this.s.items[m.b]; const a = this.s.items[m.a]; if (!b || !a) return; const p = standing(this.s, this.L, m.b, this.hand); const w = wareOf(b); const top = p.y + (w.stand ? w.lift : 0) + w.h + 2; const [x, y0] = this.project(p.x, top, p.z); const to = (w.stand ? w.lift : 0) + p.y + (w.levelOf ? w.levelOf(b.c.ml) : 1); const [, y1] = this.project(p.x, to, p.z); const g = this.g; g.strokeStyle = m.verb === 'scoop' ? 'rgba(230,228,220,0.9)' : css(liquidLook(a.look || b.look, 2)[0], 0.8); g.lineWidth = m.ml > 2 ? 0.45 * k : m.ml > 0.1 ? 0.2 * k : 0.16 * k; g.setLineDash(m.ml <= 0.1 || m.verb === 'scoop' ? [3, 9] : []); g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); g.setLineDash([]); }
  dispose() { this.canvas.remove(); }
}
/** The colors of a universal strip, pH 0 to 14. */
const STRIPS = ['#b3261e', '#bf3a1f', '#c9541f', '#d27522', '#d99a2b', '#dcb83a', '#c9bf45', '#93a847', '#5f9149', '#3f7d56', '#2f6a66', '#2c5675', '#33457c', '#3f3679', '#452a6c'];
export const paperColor = pH => STRIPS[Math.max(0, Math.min(14, Math.round(pH)))];
void under;
