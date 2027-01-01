/**
 * chamber/touch.js — The canvas over the chamber: it takes every touch and draws everything a student adds (arrows, rings, numbers), plus the
 * letters and charges on the atoms. It is the same at 3D On and 3D Off; at 3D Off, and for skeletal drawings, the molecule is painted here too.
 *
 *   arrows  drag from a pair to where it goes, or tap one then the other. Tap an arrow to take it away.
 *           With `half` each arrow moves one electron: it has half a head and starts at a single dot or a bond.
 *   pick    tap a place to mark it, tap again to unmark it.
 *   rank    tap places in order; tapping a marked one takes it out.
 *   tap     a tap on a place is handed to `onTap` (a drawing the student builds, `sketch.js`).
 *   anywhere else: drag to turn the model, two fingers or the wheel to come closer. In a `loose` scene a drag that starts on a molecule turns
 *                  that one by itself, and the arrow keys turn the one turned last.
 */
import { siteOf, siteId, sameSite } from './chem.js';
import { ballOf, inkOn, PAIR } from './look.js';
import { ease, letterSide, unseen, spinMolecule } from './scene.js';
import { drawMathText } from '../../ui/math-canvas.js';
import { paintModel, paintDrawing } from './view2d.js';

const AMBER = '#f5b742'; const BONE = '#fbf9f5'; const DARK = '#080708'; const RED = '#e05a55';
const TAU = Math.PI * 2;

export class Touch {
  constructor(host, eye, { flat }) {
    this.eye = eye; this.flat = flat; this.scene = null; this.mode = null; this.kinds = null; this.locked = true;
    this.arrows = []; this.sites = []; this.armed = null; this.over = null; this.drag = null; this.frame = null; this.cloud = true;
    this.onTap = () => {}; this.notes = null; this.onChange = () => {}; this.onSpin = () => {}; this.held = null; this.dirty = true; this.fingers = new Map(); this.shakeT = 0;
    const c = this.canvas = document.createElement('canvas'); c.className = 'ch-glass'; c.tabIndex = 0; c.setAttribute('role', 'application'); c.setAttribute('aria-label', 'Molecule view');
    host.appendChild(c); this.ctx = c.getContext('2d');
    const on = (el, ev, f, o) => { el.addEventListener(ev, f, o); (this.offs ||= []).push(() => el.removeEventListener(ev, f, o)); };
    on(c, 'pointerdown', e => this.down(e)); on(window, 'pointermove', e => this.move(e)); on(window, 'pointerup', e => this.up(e)); on(window, 'pointercancel', e => this.cancel(e));
    on(c, 'wheel', e => { e.preventDefault(); this.eye.scale(Math.exp(-e.deltaY * 0.0012)); this.dirty = true; }, { passive: false });
    on(c, 'contextmenu', e => e.preventDefault());
    on(c, 'keydown', e => { const t = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] }[e.key]; if (t) { e.preventDefault(); if (this.scene?.loose && !this.frame) this.spin(this.held || this.scene.graph.atoms[0].mol, ...t); else this.eye.turn(...t); this.dirty = true; } });
  }

  /** `mode` is 'arrows' | 'pick' | 'rank' | null. `kinds`: which sites answer a touch. `one`: a pick replaces the one before. */
  set(scene, { mode = null, kinds = null, one = false, half = false } = {}) { this.scene = scene; this.mode = mode; this.kinds = kinds; this.one = one; this.half = half; this.held = null; this.names = null; this.notes = null; this.clear(true); this.frame = null; this.dirty = true; }
  clear(quiet = false) { this.arrows = []; this.sites = []; this.armed = null; this.drag = null; this.dirty = true; if (!quiet) this.changed(); }
  changed() { this.dirty = true; this.onChange(this.payload()); }
  payload() { return this.mode === 'arrows' ? { arrows: this.arrows.map(a => ({ ...a })) } : { sites: [...this.sites] }; }
  /** Turn one molecule of a loose scene by itself. */
  spin(mol, dx, dy) { this.held = mol; spinMolecule(this.scene, mol, dx, dy, this.eye); this.dirty = true; this.onSpin(); }
  shake() { this.shakeT = 0.4; this.dirty = true; }

  /* ---------------------------------------------------------------- touch */

  where(e) { const r = this.canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }

  /** The site under a point. A pair or a bond in front of an atom wins over the atom behind it. */
  hit(pt, wide = 0) {
    if (!this.scene || !this.mode) return null;
    if (this.kinds?.includes('molecule')) return wholeAt(this.scene, this.eye, pt, wide);
    let win = null;
    for (const s of this.scene.sites) {
      if (this.kinds && !this.kinds.includes(s.kind)) continue;
      const q = this.eye.project(s.at); const d = Math.hypot(q.x - pt.x, q.y - pt.y);
      const own = s.kind === 'atom' ? (this.scene.drawing ? 0.24 : ballOf(this.scene.graph.atoms[s.a].el)[1]) * q.s : s.kind === 'lp' || s.kind === 'e' ? 0.22 * q.s : 0.2 * q.s;
      const reach = Math.max(own, s.kind === 'atom' ? 12 : 11) + wide; if (d > reach) continue;
      const score = d / reach + (q.depth - this.eye.dist) * 0.12; if (!win || score < win.score) win = { score, id: s.id };
    }
    return win?.id || null;
  }
  arrowAt(pt) {
    for (let k = this.arrows.length - 1; k >= 0; k--) { const c = this.curve(this.arrows[k]); if (!c) continue; for (let t = 0.1; t <= 1; t += 0.05) { const q = along(c, t); if (Math.hypot(q[0] - pt.x, q[1] - pt.y) < 12) return k; } }
    return -1;
  }

  down(e) {
    this.canvas.focus?.({ preventScroll: true }); this.fingers.set(e.pointerId, this.where(e)); this.canvas.setPointerCapture?.(e.pointerId);
    if (this.fingers.size === 2) { this.drag = null; const [a, b] = [...this.fingers.values()]; this.pinch = Math.hypot(a.x - b.x, a.y - b.y); return; }
    if (this.fingers.size > 2) return;
    const pt = this.where(e); const site = this.locked || e.button === 2 ? null : this.hit(pt, e.pointerType === 'touch' ? 8 : 0);
    this.drag = { from: site, start: pt, at: pt, moved: false, turn: !(site && this.mode === 'arrows'), touch: e.pointerType === 'touch', mol: this.scene?.loose && !this.frame ? wholeAt(this.scene, this.eye, pt, 0)?.split('.')[0] : null };
  }
  move(e) {
    const pt = this.where(e);
    if (this.fingers.has(e.pointerId)) {
      const was = this.fingers.get(e.pointerId); this.fingers.set(e.pointerId, pt);
      if (this.fingers.size === 2) { const [a, b] = [...this.fingers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (this.pinch > 0) this.eye.scale(d / this.pinch); this.pinch = d; this.eye.turn((pt.x - was.x) * 0.004, (pt.y - was.y) * 0.004); this.dirty = true; return; }
    }
    const g = this.drag;
    if (!g) { const o = this.locked ? null : this.hit(pt); if (o !== this.over) { this.over = o; this.canvas.style.cursor = o ? 'pointer' : 'grab'; this.dirty = true; } return; }
    if (!g.moved && Math.hypot(pt.x - g.start.x, pt.y - g.start.y) > (g.touch ? 9 : 5)) g.moved = true;
    if (!g.moved) return;
    if (g.turn && g.mol) this.spin(g.mol, (pt.x - g.at.x) * 0.0085, (pt.y - g.at.y) * 0.0085); else if (g.turn) this.eye.turn((pt.x - g.at.x) * 0.0085, (pt.y - g.at.y) * 0.0085); else this.over = this.hit(pt, g.touch ? 10 : 4);
    g.at = pt; this.dirty = true;
  }
  up(e) {
    const g = this.drag; const pt = this.where(e); this.fingers.delete(e.pointerId); if (this.fingers.size) return; this.drag = null; this.pinch = 0; this.dirty = true;
    if (!g || this.locked) return;
    if (g.moved) { if (!g.turn) { const to = this.hit(pt, g.touch ? 10 : 4); if (to && to !== g.from) this.addArrow(g.from, to); this.armed = null; } return; }
    if (this.mode === 'arrows') {
      if (this.armed && g.from) { if (this.armed !== g.from) this.addArrow(this.armed, g.from); this.armed = null; return; }
      if (g.from) { this.armed = g.from; return; }
      this.armed = null; const k = this.arrowAt(pt); if (k >= 0) { this.arrows.splice(k, 1); this.changed(); }
    } else if (this.mode === 'tap') { if (g.from) this.onTap(g.from); } else if (g.from) {
      const k = this.sites.findIndex(s => sameSite(this.scene.graph, s, g.from));
      if (k >= 0) this.sites.splice(k, 1); else if (this.one) this.sites = [g.from]; else this.sites.push(g.from);
      this.changed();
    }
  }
  cancel(e) { this.fingers.delete(e.pointerId); this.drag = null; this.dirty = true; }
  addArrow(from, to) { const g = this.scene.graph; const id = x => siteId(g, siteOf(g, x)); if (this.arrows.some(a => id(a.from) === id(from) && id(a.to) === id(to))) return; this.arrows.push(this.half ? { from, to, half: true } : { from, to }); this.changed(); }

  /* ---------------------------------------------------------------- paint */

  spot(id) { const g = this.scene.graph; const k = siteId(g, siteOf(g, id)); const s = this.scene.sites.find(x => x.id === k); return s ? { ...this.eye.project(s.at), kind: s.kind, a: s.a } : null; }
  /** An arrow's curve on the glass: three points, bowed away from the middle of the scene, stopping short of the atom it points at. */
  curve(w, free = null) {
    const a = this.spot(w.from); const b = free || this.spot(w.to); if (!a || !b) return null;
    const dx = b.x - a.x; const dy = b.y - a.y; const L = Math.hypot(dx, dy) || 1; const [cx, cy] = this.eye.centre; const n = [-dy / L, dx / L]; const m = [(a.x + b.x) / 2, (a.y + b.y) / 2];
    const s = (m[0] - cx) * n[0] + (m[1] - cy) * n[1] > 0 ? 1 : (m[0] - cx) * n[0] + (m[1] - cy) * n[1] < -1 ? -1 : (n[1] < 0 ? 1 : -1); const bow = Math.max(26, L * 0.36);
    const mid = [m[0] + n[0] * bow * s, m[1] + n[1] * bow * s]; const back = b.kind === 'atom' ? (this.scene.drawing ? 0.26 : ballOf(this.scene.graph.atoms[b.a].el)[1] + 0.05) * b.s : b.kind === 'bond' ? 0.13 * b.s : 0;
    const e = [b.x - mid[0], b.y - mid[1]]; const E = Math.hypot(...e) || 1; return [[a.x, a.y], mid, [b.x - e[0] / E * back, b.y - e[1] / E * back]];
  }

  resize(W, H) { const d = Math.min(1.5, window.devicePixelRatio || 1); const w = Math.round(W * d); const h = Math.round(H * d); if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; this.dirty = true; } this.dpr = d; }

  paint(dt) {
    if (this.shakeT > 0) { this.shakeT -= dt; this.dirty = true; }
    if (!this.dirty || !this.dpr) return;
    this.dirty = false; const x = this.ctx; const E = this.eye; const S = this.scene;
    x.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); x.clearRect(0, 0, E.W, E.H); if (!S) return;
    if (this.shakeT > 0) x.translate(Math.sin(this.shakeT * 60) * 5 * this.shakeT / 0.4, 0);
    if (S.mirror) this.mirror(x, S.mirror);
    if (S.drawing) paintDrawing(x, E, S); else if (this.flat) paintModel(x, E, S, { frame: this.frame, cloud: this.cloud });
    if (S.links?.length && !this.frame) this.holds(x);
    if (!S.drawing) this.letters(x);
    const whole = this.kinds?.includes('molecule');
    const ring = (id, col, w) => { if (whole) { const b = boxOf(S, E, id); const m = this.notes ? 13 : 0; frameRound(x, { l: b.l - m, t: b.t - m, r: b.r + m, b: b.b + m }, col, w); return; } const q = this.spot(id); if (!q) return; const r = q.kind === 'atom' ? Math.max(11, (S.drawing ? 0.3 : ballOf(S.graph.atoms[q.a].el)[1] + 0.07) * q.s) : Math.max(9, 0.24 * q.s); x.strokeStyle = DARK; x.lineWidth = w + 2.5; x.beginPath(); x.arc(q.x, q.y, r, 0, TAU); x.stroke(); x.strokeStyle = col; x.lineWidth = w; x.stroke(); };
    if (!this.frame) {
      if (this.over && !this.locked) ring(this.over, BONE, 1.5);
      if (this.armed) ring(this.armed, AMBER, 2.5);
      if (this.drag?.moved && !this.drag.turn) ring(this.drag.from, AMBER, 2.5);
      this.sites.forEach((id, k) => { ring(id, AMBER, 2.5); if (this.mode === 'rank') this.number(x, id, k + 1); });
    }
    if (!this.frame && this.names) for (const [id, text] of Object.entries(this.names)) { const q = this.spot(id); if (!q) continue; const [cx, cy] = E.centre; const L = Math.hypot(q.x - cx, q.y - cy) || 1; const r = (S.drawing ? 0.3 : 0.45) * q.s + 10; const side = (q.x - cx) / L; drawMathText(x, text, q.x + (q.x - cx) / L * r + side * 6, q.y + (q.y - cy) / L * (r + 6) + 5, { size: 15, weight: 600, color: BONE, align: side > 0.3 ? 'left' : side < -0.3 ? 'right' : 'center' }); }
    if (!this.frame && this.notes) for (const [id, text] of Object.entries(this.notes)) this.note(x, id, text);
    const fade = this.frame ? Math.max(0, 1 - this.frame.t * 1.6) : 1;
    for (const a of this.arrows) this.drawArrow(x, this.curve(a), fade, a.half);
    if (this.drag?.moved && !this.drag.turn) { const t = this.over && this.over !== this.drag.from ? this.spot(this.over) : { ...this.drag.at, s: 1 }; this.drawArrow(x, this.curve({ from: this.drag.from }, t), 0.75, this.half); }
    this.badges(x); if (!this.frame && S.tags) this.tags(x);
    if (this.frame) for (const a of this.arrows) { const c = this.curve(a); if (c) this.pairAt(x, c, ease(Math.min(1, this.frame.t / 0.6)), Math.min(1, (1 - this.frame.t) * 4), a.half); }
  }

  /** A letter beside an atom, in the widest gap between its bonds. */
  note(x, id, text) {
    const S = this.scene; const q = this.spot(id); if (!q) return; const E = this.eye; const spot = n => (S.drawing ? E.project(S.place.get(n)) : E.project([0, 1, 2].map(d => S.p[n * 3 + d]))); const used = (S.drawing ? S.bonds : S.graph.bonds).filter(b => b.a === q.a || b.b === q.a).map(b => { const o = spot(b.a === q.a ? b.b : b.a); return Math.atan2(o.y - q.y, o.x - q.x); });
    if (S.drawing) { const s = letterSide(S.graph, S.place, S.bonds, q.a); if (s) used.push(s > 0 ? 0 : Math.PI); } for (const s of S.sites) if ((s.kind === 'lp' || s.kind === 'e') && s.a === q.a) { const o = E.project(s.at); used.push(Math.atan2(o.y - q.y, o.x - q.x)); } let best = { d: -1, t: 0 }; for (let k = 0; k < 48; k++) { const t = -Math.PI / 2 + k / 48 * TAU; const d = Math.min(9, ...used.map(u => Math.abs(Math.atan2(Math.sin(t - u), Math.cos(t - u))))); if (d > best.d + 1e-3) best = { d, t }; }
    const lettered = S.drawing && S.graph.atoms[q.a].el !== 'C'; const ringed = !this.kinds?.includes('molecule') && this.sites.some(k => sameSite(S.graph, k, id)); const r = Math.max((S.drawing ? (lettered ? 0.38 : 0.26) : 0.52) * q.s + 7, ringed ? Math.max(11, 0.3 * q.s) + 11 : 0) + (S.graph.atoms[q.a].q ? 2.6 * Math.max(8, Math.min(13, 0.2 * q.s)) : 0); const wide = (text.length - 1) * 4 * Math.abs(Math.cos(best.t)); const X = q.x + Math.cos(best.t) * (r + wide); const Y = q.y + Math.sin(best.t) * r; const size = Math.max(13, Math.min(19, q.s * 0.36));
    x.font = `italic 700 ${size}px Quantico, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 4; x.strokeStyle = DARK; x.strokeText(text, X, Y); x.fillStyle = AMBER; x.fillText(text, X, Y);
  }

  /** Two electrons on their way along an arrow, or one along a half arrow. */
  pairAt(x, c, t, alpha, half = false) { const p = along(c, t); const q = along(c, Math.min(1, t + 0.02)); const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; const n = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L]; x.globalAlpha = alpha; for (const s of half ? [0] : [-5, 5]) { x.beginPath(); x.arc(p[0] + n[0] * s, p[1] + n[1] * s, 4.2, 0, TAU); x.fillStyle = DARK; x.fill(); x.beginPath(); x.arc(p[0] + n[0] * s, p[1] + n[1] * s, 3, 0, TAU); x.fillStyle = PAIR; x.fill(); } x.globalAlpha = 1; }
  drawArrow(x, c, alpha = 1, half = false) {
    if (!c || alpha <= 0) return; const [a, m, b] = c; const e = [b[0] - m[0], b[1] - m[1]]; const L = Math.hypot(...e) || 1; const u = [e[0] / L, e[1] / L]; const h = 13; const base = [b[0] - u[0] * h * 0.8, b[1] - u[1] * h * 0.8];
    const k = half && (m[0] - (a[0] + b[0]) / 2) * -u[1] + (m[1] - (a[1] + b[1]) / 2) * u[0] < 0 ? -1 : 1; // the one barb of a half arrow stands on the outside of its bow
    x.globalAlpha = alpha; x.lineCap = 'round'; x.lineJoin = 'round';
    for (const [col, w, g] of [[DARK, 7, 2.5], [AMBER, 3.2, 0]]) {
      x.strokeStyle = col; x.fillStyle = col; x.lineWidth = w; x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(...m, ...base); x.stroke();
      x.beginPath(); x.moveTo(b[0] + u[0] * g, b[1] + u[1] * g); x.lineTo(b[0] - u[0] * h - u[1] * k * (h * 0.55 + g), b[1] - u[1] * h + u[0] * k * (h * 0.55 + g)); if (half) x.lineTo(...base); else x.lineTo(b[0] - u[0] * h + u[1] * (h * 0.55 + g), b[1] - u[1] * h - u[0] * (h * 0.55 + g)); x.closePath(); x.fill();
    }
    x.globalAlpha = 1;
  }

  /** Each atom's symbol, unless a nearer atom is in front of it. */
  letters(x) {
    const g = this.scene.graph; const p = this.frame ? this.frame.p : this.scene.p; const q = g.atoms.map((A, n) => ({ ...this.eye.project([p[n * 3], p[n * 3 + 1], p[n * 3 + 2]]), r: ballOf(A.el)[1] })); this.spots = q;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    const gone = n => !this.frame && unseen(this.scene, n);
    g.atoms.forEach((A, n) => { if (gone(n)) return; const s = q[n]; if (q.some((o, k) => k !== n && !gone(k) && o.depth < s.depth - 0.1 && Math.hypot(o.x - s.x, o.y - s.y) < o.r * o.s * 0.9)) return; const size = s.r * s.s * (A.el.length > 1 ? 0.95 : 1.12); if (size < 7) return; x.font = `700 ${size}px Quantico, sans-serif`; x.fillStyle = inkOn(A.el); x.fillText(A.el, s.x, s.y + size * 0.05); });
  }
  /** Hydrogen bonds: a dashed line from each hydrogen to the atom it is attracted to. */
  holds(x) { x.save(); x.lineCap = 'butt'; for (const [col, w] of [[DARK, 5], [BONE, 2.2]]) { x.strokeStyle = col; x.lineWidth = w; x.setLineDash([6, 5]); for (const [h, a] of this.scene.links) { const q = this.spot(h); const r = this.spot(a); if (!q || !r) continue; const L = Math.hypot(r.x - q.x, r.y - q.y) || 1; const [i, j] = [0.27 * q.s / L, 0.37 * r.s / L]; if (i + j > 0.95) continue; x.beginPath(); x.moveTo(q.x + (r.x - q.x) * i, q.y + (r.y - q.y) * i); x.lineTo(r.x + (q.x - r.x) * j, r.y + (q.y - r.y) * j); x.stroke(); } } x.restore(); }
  /** The mirror between a molecule and its image: a pane seen edge on, which opens as the view is turned. */
  mirror(x, { y, z }) { const c = [[y, z], [y, -z], [-y, -z], [-y, z]].map(([a, b]) => this.eye.project([0, a, b])); x.beginPath(); c.forEach((q, k) => (k ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y))); x.closePath(); x.fillStyle = 'rgba(200, 206, 212, 0.10)'; x.fill(); x.strokeStyle = 'rgba(200, 206, 212, 0.75)'; x.lineWidth = 1.5; x.lineJoin = 'round'; x.stroke(); }
  badges(x) { if (!this.frame) paintCharges(x, this.eye, this.scene, this.spots); }
  /** The line under each molecule; beside it where the next molecule down leaves no room (a phone held sideways). */
  tags(x) {
    const S = this.scene; const boxes = new Map(); for (const A of S.graph.atoms) if (!boxes.has(A.mol)) boxes.set(A.mol, boxOf(S, this.eye, A.id));
    const room = b => Math.min(...[...boxes.values()].filter(o => o !== b && o.t > b.t + 4 && o.l < b.r && o.r > b.l).map(o => o.t - b.b), Infinity);
    const beside = Object.keys(S.tags).some(m => room(boxes.get(m)) < 34);
    for (const [mol, text] of Object.entries(S.tags)) { const b = boxes.get(mol); const wide = text.replace(/[\\${}]|ce/g, '').length * 9 + 14; const out = this.eye.box; const left = beside && out && b.r + wide > out.x + out.w && b.l - wide > out.x; drawMathText(x, text, left ? b.l - 14 : beside ? b.r + 14 : (b.l + b.r) / 2, beside ? (b.t + b.b) / 2 + 4 : b.b + 15, { size: 15, weight: 600, color: BONE, align: left ? 'right' : beside ? 'left' : 'center' }); }
  }
  number(x, id, k) { const q = this.spot(id); if (!q) return; const r = 10; const d = Math.max(14, 0.42 * q.s); const b = this.kinds?.includes('molecule') ? boxOf(this.scene, this.eye, id) : null; const X = b ? b.r : q.x + d * 0.75; const Y = b ? b.t : q.y - d * 0.75; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fillStyle = AMBER; x.fill(); x.fillStyle = DARK; x.font = '700 13px Quantico, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(k), X, Y + 1); }

  dispose() { this.offs.forEach(f => f()); this.canvas.remove(); }
}
/** The part of the glass a whole molecule covers, from any one of its atoms. */
export function boxOf(scene, eye, id) {
  const mol = scene.graph.atoms.find(A => A.id === id)?.mol; const b = { l: Infinity, t: Infinity, r: -Infinity, b: -Infinity };
  for (const s of scene.sites) { if (scene.graph.atoms[s.a].mol !== mol) continue; const q = eye.project(s.at); const r = (scene.drawing ? 0.34 : s.kind === 'atom' ? ballOf(scene.graph.atoms[s.a].el)[1] + 0.1 : 0.15) * q.s; b.l = Math.min(b.l, q.x - r); b.r = Math.max(b.r, q.x + r); b.t = Math.min(b.t, q.y - r); b.b = Math.max(b.b, q.y + r); }
  return b;
}
/** The molecule under a point, named by its first atom. Where two overlap, the one whose middle is nearer. */
function wholeAt(scene, eye, pt, wide) {
  let win = null; const seen = new Set();
  for (const A of scene.graph.atoms) { if (seen.has(A.mol)) continue; seen.add(A.mol); const b = boxOf(scene, eye, A.id); const m = 6 + wide; if (pt.x < b.l - m || pt.x > b.r + m || pt.y < b.t - m || pt.y > b.b + m) continue; const d = Math.hypot((pt.x - (b.l + b.r) / 2) / (b.r - b.l), (pt.y - (b.t + b.b) / 2) / (b.b - b.t)); if (!win || d < win.d) win = { d, id: A.id }; }
  return win?.id || null;
}
function frameRound(x, b, col, w) { for (const [c, k] of [[DARK, w + 2.5], [col, w]]) { x.strokeStyle = c; x.lineWidth = k; x.strokeRect(b.l - 4, b.t - 4, b.r - b.l + 8, b.b - b.t + 8); } }
function along([a, m, b], t) { const k = 1 - t; return [0, 1].map(d => k * k * a[d] + 2 * k * t * m[d] + t * t * b[d]); }
/** A formal charge, beside its atom in the widest gap between its bonds, its lone pairs and its letters. */
export function paintCharges(x, eye, S, spots = []) {
  if (S.off?.has('charges')) return;
  const g = S.graph; const spot = n => (S.drawing ? eye.project(S.place.get(n)) : spots[n]);
  g.atoms.forEach((A, n) => {
    if (!A.q || (S.drawing && !S.place.has(n))) return; const s = spot(n); const way = o => Math.atan2(o.y - s.y, o.x - s.x);
    const used = (S.drawing ? S.bonds : g.bonds).filter(b => b.a === n || b.b === n).map(b => way(spot(b.a === n ? b.b : b.a))); for (const l of S.sites) if ((l.kind === 'lp' || l.kind === 'e') && l.a === n) { const q = eye.project(l.at); if (Math.hypot(q.x - s.x, q.y - s.y) > 0.3 * s.s * (S.drawing ? 0.5 : 1)) used.push(way(q)); }
    if (S.drawing) { const side = letterSide(g, S.place, S.bonds, n); if (side) used.push(side > 0 ? 0 : Math.PI); }
    let best = { d: -1, t: -0.8 }; for (let k = 0; k < 32; k++) { const t = -0.8 + k / 32 * TAU; const d = Math.min(9, ...used.map(u => Math.abs(Math.atan2(Math.sin(t - u), Math.cos(t - u))))); if (d > best.d + 1e-3) best = { d, t }; }
    const r = Math.max(8, Math.min(13, 0.2 * s.s)); const d = (S.drawing ? 0.28 : ballOf(A.el)[1]) * s.s + r * (S.drawing ? 1.15 : 0.9); const X = s.x + Math.cos(best.t + 0.3) * d; const Y = s.y + Math.sin(best.t + 0.3) * d;
    x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fillStyle = DARK; x.fill(); x.strokeStyle = A.q < 0 ? RED : '#5aa9cf'; x.lineWidth = 1.5; x.stroke(); x.fillStyle = BONE; x.font = `700 ${r * 1.25}px Quantico, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${Math.abs(A.q) > 1 ? Math.abs(A.q) : ''}${A.q < 0 ? '\u2212' : '+'}`, X, Y + 1);
  });
}
