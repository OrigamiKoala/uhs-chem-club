/**
 * kits/matter-reasons.js — reason cards that carry their particle picture (Mirrowen, `q4-solids` 6–7).
 *
 * Each card states a particle-level reason in words, as before, and above the words shows that reason happening: a moving strip of
 * particles. The picture shows only what the words say; it names no kind of solid, so the matching is still the student's to make.
 *
 *   sea      positive ions in rows, shaking in place, with electrons drifting through them all the time
 *   ions     ions locked in a grid on the left (SOLID), the same ions wandering free on the right (MELTED)
 *   bound    neutral molecules: atoms joined in pairs, nothing charged and nothing free
 *   slide    two rows of positive ions in the electrons: the top row slides along and the rows stay together
 *   repel    two rows of alternating ions: the top row shifts by one place, like charges meet, and the rows spring apart
 *   network  atoms each bonded to all their neighbours across the strip, shaking only a little
 *   molecular  small separate molecules, loosely packed with gaps between them
 *
 * Positions are pure functions of the clock (`reasonScene`): the flat card draws them and the solid card stands them up as balls and rods.
 * At 3D On the painted face keeps only the words.
 */

import { registerPiece } from './matter-registry.js';
import { PLATE_COLORS } from '../../engine/plates.js';
import { say, slab } from './matter-draw.js';
import { noteLines } from './heat-draw.js';
import { h01, shakeAt, gasAt } from './matter-motion.js';
import { addTourText } from '../tour.js';
import { buildReasonCard } from '../../engine/reasons-3d.js';

export const REASON_RECT = Object.freeze({ hw: 22, hh: 11 });
/** The picture band on the card, in units from its top-left corner. */
export const BAND = Object.freeze({ x0: 2, y0: 1.4, w: 40, h: 10.6 });
export const INK = Object.freeze({ cat: '#b8bdd6', an: '#c0652b', e: PLATE_COLORS.phosphor, atom: '#a89f8f' });
export const RADIUS = Object.freeze({ cat: 0.95, an: 1.15, e: 0.4, atom: 0.85 });

const ease = k => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

/** The particles of a scene at `t`: `{ parts: [[x, y, kind]], links: [[i, j]], words: [[text, x]] }`, in band units. */
export function reasonScene(scene, t) {
  const W = BAND.w; const H = BAND.h;
  const parts = []; const links = []; const words = [];
  const grid = (cols, rows, x0, x1, y0, y1, kindAt, amp, id0 = 0) => {
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = id0 + r * cols + c;
      const [dx, dy] = shakeAt(i, t, amp, 1);
      parts.push([x0 + (c + 0.5) * (x1 - x0) / cols + dx, y0 + (r + 0.5) * (y1 - y0) / rows + dy, kindAt(c, r)]);
    }
  };
  const electrons = (n, x0, x1) => {
    for (let i = 0; i < n; i++) {
      const u = ((h01(i, 31) + t * (0.05 + 0.03 * h01(i, 32))) % 1 + 1) % 1;
      parts.push([x0 + u * (x1 - x0), 1 + (H - 2) * (0.5 + 0.45 * Math.sin(t * (1 + h01(i, 33)) + i * 2.1)), 'e']);
    }
  };
  if (scene === 'sea') { grid(8, 2, 0, W, 1, H - 1, () => 'cat', 0.25); electrons(12, 0, W); }
  else if (scene === 'ions') {
    grid(4, 2, 0, W / 2 - 2, 1, H - 1, (c, r) => ((c + r) % 2 ? 'an' : 'cat'), 0.25);
    for (let i = 0; i < 8; i++) { const [u, v] = gasAt(i + 20, t, 0.8); parts.push([W / 2 + 3 + u * (W / 2 - 5), 1.4 + v * (H - 2.8), i % 2 ? 'an' : 'cat']); }
    words.push(['SOLID', W / 4 - 1], ['MELTED', W * 0.75]);
  } else if (scene === 'bound') {
    for (let i = 0; i < 5; i++) {
      const cx = (i + 0.5) * W / 5; const cy = H / 2 + Math.sin(t * 1.3 + i * 2) * 1.6; const a = t * 0.8 + i * 1.3;
      parts.push([cx - Math.cos(a) * 1.3, cy - Math.sin(a) * 1.3, 'atom'], [cx + Math.cos(a) * 1.3, cy + Math.sin(a) * 1.3, 'atom']);
      links.push([i * 2, i * 2 + 1]);
    }
  } else if (scene === 'slide') {
    const shift = (W / 8) * 2 * Math.sin(t * 0.7);
    grid(8, 1, 0, W, 1, H / 2, () => 'cat', 0.2);
    for (const p of parts) p[0] = ((p[0] + shift) % W + W) % W;
    grid(8, 1, 0, W, H / 2, H - 1, () => 'cat', 0.2, 10);
    electrons(10, 0, W);
  } else if (scene === 'repel') {
    // The top row shifts by one place, so each ion faces one of its own charge; the rows then spring apart, and the cycle starts again.
    const u = (t % 5) / 5;
    const shift = (W / 8) * ease((u - 0.1) / 0.25) * (u > 0.85 ? 1 - ease((u - 0.85) / 0.15) : 1);
    const apart = 2.0 * ease((u - 0.4) / 0.15) * (u > 0.8 ? 1 - ease((u - 0.8) / 0.1) : 1);
    grid(8, 1, 0, W, 1.5, H / 2, c => (c % 2 ? 'an' : 'cat'), 0.15);
    for (const q of parts) { q[0] = ((q[0] + shift) % W + W) % W; q[1] -= apart; }
    grid(8, 1, 0, W, H / 2, H - 1.5, c => (c % 2 ? 'cat' : 'an'), 0.15, 10);
    for (let i = 8; i < 16; i++) parts[i][1] += apart;
  } else if (scene === 'network') {
    const cols = 9; const rows = 3;
    grid(cols, rows, 0, W, 0.6, H - 0.6, () => 'atom', 0.12);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const i = r * cols + c;
      if (c + 1 < cols) links.push([i, i + 1]);
      if (r + 1 < rows) links.push([i, i + cols]);
    }
  } else if (scene === 'molecular') {
    for (let i = 0; i < 6; i++) {
      const [dx, dy] = shakeAt(i + 40, t, 0.6, 0.6);
      const cx = (i + 0.5) * W / 6 + dx; const cy = H / 2 + (i % 2 ? 1.6 : -1.6) + dy; const a = Math.sin(t * 0.9 + i) * 0.5 + i;
      const k = parts.length;
      parts.push([cx, cy, 'atom'], [cx - Math.cos(a) * 1.4, cy - Math.sin(a) * 1.4, 'atom'], [cx + Math.cos(a + 0.9) * 1.4, cy + Math.sin(a + 0.9) * 1.4, 'atom']);
      links.push([k, k + 1], [k, k + 2]);
    }
  }
  return { parts, links, words };
}

function paintReason(ctx, p, state, o) {
  const box = slab(ctx, o, REASON_RECT, '#2a2620');
  const sc = o.sc;
  const X = u => box.x0 + (BAND.x0 + u) * sc; const Y = v => box.y0 + (BAND.y0 + v) * sc;
  ctx.fillStyle = '#100f0c'; ctx.fillRect(X(0), Y(0), BAND.w * sc, BAND.h * sc);
  const S = reasonScene(p.props.scene, o.clock > 0 ? o.clock : 0);
  for (const [w, x] of S.words) say(ctx, w, X(x), Y(BAND.h - 0.9), Math.max(5, 1.2 * sc), { align: 'center', color: PLATE_COLORS.dim });
  if (!o.flat) {
    ctx.strokeStyle = PLATE_COLORS.dust; ctx.lineWidth = Math.max(1, 0.3 * sc);
    for (const [i, j] of S.links) { ctx.beginPath(); ctx.moveTo(X(S.parts[i][0]), Y(S.parts[i][1])); ctx.lineTo(X(S.parts[j][0]), Y(S.parts[j][1])); ctx.stroke(); }
    for (const [x, y, k] of S.parts) {
      ctx.fillStyle = INK[k]; ctx.beginPath(); ctx.arc(X(x), Y(y), Math.max(1, RADIUS[k] * sc * 0.8), 0, Math.PI * 2); ctx.fill();
      if (k === 'cat' || k === 'an') say(ctx, k === 'cat' ? '+' : '−', X(x), Y(y), Math.max(5, 1.3 * sc), { align: 'center', color: '#100f0c', weight: 700 });
    }
  }
  const { lines } = noteLines(p.label);
  const size = Math.max(5.6, 1.75 * sc);
  lines.forEach((ln, i) => say(ctx, ln, o.x, box.y0 + (16.6 + (i - (lines.length - 1) / 2) * 2.3) * sc, size, { align: 'center', weight: 600, maxW: box.w - 3 * sc }));
}

/** A reason card: its words, and `scene`, the particle picture above them. */
export const reasonCard = (id, label, at, scene) => ({ id, kind: 'reason', label, at, props: { scene } });

registerPiece('reason', {
  kind: { r: 11, rect: REASON_RECT, nojoin: true },
  paint: paintReason,
  faceKey: p => `reason|${p.label}|${p.props.scene}`,
  piece3d: (p, state, c) => buildReasonCard(p, c),
  printed: p => noteLines(p.label).lines[0]
});

addTourText({}, { 'matter:reason': ['Reason cards', 'Each card shows its reason happening. Drag it into the matching tray.'] });
