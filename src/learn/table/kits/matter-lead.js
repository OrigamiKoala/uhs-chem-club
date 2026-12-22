/**
 * kits/matter-lead.js — the clips that play before a Mirrowen prediction (no controls, three to ten seconds, looped).
 *
 * A clip shows a NEIGHBOURING case, never the one being predicted, so the student has a picture to guess from and the clip cannot give the
 * answer away. The heat kit's own clips (`heater`, `salt`) are used where they fit; these are the ones this world needs:
 *
 *   pull    two krypton atoms held together, pulled apart and let go: separating them takes energy
 *   sealed  ether in a sealed flask as it warms: more molecules leave the liquid and fly about above it
 *   sieve   sand in water poured through a mesh: the water goes through, the sand stays
 *
 * The painter is a pure function of the clock, drawn on the flat bench and read by the recording context for the 3D crowd.
 */

import { registerFixture } from './matter-registry.js';
import { PLATE_COLORS } from '../../engine/plates.js';
import { say, frameOf, paintGlyph } from './matter-draw.js';
import { gasAt, slideAt, shakeAt, h01, tri } from './matter-motion.js';

const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const AMBER = PLATE_COLORS.amber;
const ease = k => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };

/** A clip with no controls. `scene` is 'pull', 'sealed' or 'sieve'. */
export function mleadFixture(id, at, { scene, w = 62, h = 30, title = 'Watch first' } = {}) {
  return { id, kind: 'mlead', label: title, at: { ...at }, size: { w, h }, noRun: true, dials: {}, props: { scene } };
}

const dot = (ctx, F, x, y, r, color) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(1.3, F.len(r)), 0, Math.PI * 2); ctx.fill(); };

function paintLeadClip(ctx, f, state, b) {
  const F = frameOf(b);
  const t = b.clock || 0;
  const w = f.size.w; const h = f.size.h; const top = 3;
  const box = (x, y, bw, bh) => { ctx.strokeStyle = DIM; ctx.lineWidth = 1; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(bw)), Math.round(F.len(bh))); };
  const scene = f.props.scene;
  if (scene === 'water-heat') {
    // Tiny water molecules (O-H-H) heating from solid -> liquid -> gas with intact bonds, no iron.
    const T = 9; const u = t % T;
    const phase = u < 3 ? 0 : u < 6 ? 1 : 2;
    box(3, top, w - 6, h - top - 3);
    const unit = F.len(1.8);
    const bx = 6; const by = top + 2.5; const bw = w - 12; const bh = h - top - 8;
    for (let i = 0; i < 6; i++) {
      let mx; let my;
      if (phase === 0) {
        const [dx, dy] = shakeAt(i, t, 0.35, 1.0);
        mx = bx + (i % 3 + 0.5) * (bw / 3) + dx;
        my = by + bh * 0.48 + Math.floor(i / 3) * (bh * 0.32) + dy;
      } else if (phase === 1) {
        const [dx, dy] = slideAt(i, t, 1.8, 1.1);
        mx = bx + (i % 3 + 0.5) * (bw / 3) + dx;
        my = by + bh * 0.4 + Math.floor(i / 3) * (bh * 0.36) + dy;
      } else {
        const [pu, pv] = gasAt(i, t, 1.6);
        mx = bx + pu * bw;
        my = by + pv * bh;
      }
      paintGlyph(ctx, 'H2O', F.x(mx), F.y(my), unit);
    }
    return;
  }
  if (scene === 'pull') {
    const T = 9; const u = t % T;
    const apart = ease((u - 2) / 2.2) * (1 - ease((u - 6) / 1.6));
    const cx = w / 2; const cy = top + (h - top) / 2;
    const gap = 3.2 + apart * 11;
    const [ax, ay] = shakeAt(1, t, 0.25 * (1 - apart * 0.6));
    const [bx, by] = shakeAt(2, t, 0.25 * (1 - apart * 0.6));
    box(3, top, w - 6, h - top - 3);
    ctx.strokeStyle = AMBER; ctx.lineWidth = Math.max(1, F.len(0.45 * (1 - apart * 0.7)));
    ctx.beginPath(); ctx.moveTo(F.x(cx - gap + ax), F.y(cy + ay)); ctx.lineTo(F.x(cx + gap + bx), F.y(cy + by)); ctx.stroke(); ctx.lineWidth = 1;
    dot(ctx, F, cx - gap + ax, cy + ay, 2.4, '#7a98b8'); dot(ctx, F, cx + gap + bx, cy + by, 2.4, '#7a98b8');
    return;
  }
  if (scene === 'sealed') {
    const T = 10; const u = t % T;
    const warm = ease(u / 8);
    const fx = 12; const fw = w - 24; const levelY = top + (h - top) * 0.62;
    box(fx, top, fw, h - top - 3);
    ctx.fillStyle = 'rgba(111,143,176,0.28)'; ctx.fillRect(F.x(fx) + 1, F.y(levelY), F.len(fw) - 1, F.len(h - 3 - levelY));
    for (let i = 0; i < 14; i++) {
      const [dx, dy] = slideAt(i, t, 0.6 + warm * 0.5, 0.8 + warm);
      dot(ctx, F, fx + 3 + (i % 7) * ((fw - 6) / 6) + dx, levelY + 3 + Math.floor(i / 7) * 3.2 + dy, 0.8, '#cfe2f1');
    }
    const n = Math.round(2 + warm * 14);
    for (let i = 0; i < n; i++) {
      const [pu, pv] = gasAt(i, t, 1 + warm * 1.4);
      dot(ctx, F, fx + 2 + pu * (fw - 4), top + 2 + pv * (levelY - top - 4), 0.8, DUST);
    }
    return;
  }
  if (scene === 'sieve') {
    const meshY = top + (h - top) * 0.55;
    box(8, top, w - 16, h - top - 3);
    ctx.strokeStyle = DUST; ctx.setLineDash([2, 1.5]);
    ctx.beginPath(); ctx.moveTo(F.x(8), F.y(meshY)); ctx.lineTo(F.x(w - 8), F.y(meshY)); ctx.stroke(); ctx.setLineDash([]);
    for (let i = 0; i < 10; i++) {
      const k = (t * (0.14 + 0.06 * h01(i, 1)) + h01(i, 2)) % 1;
      dot(ctx, F, 14 + (w - 28) * h01(i, 3), top + 1.5 + k * (meshY - top - 3), 0.85, i % 3 === 0 ? '#d8c49a' : '#7fb2d9');
    }
    return;
  }
  if (scene === 'water') {
    box(8, top, w - 16, h - top - 3);
    ctx.fillStyle = 'rgba(111,143,176,0.22)'; ctx.fillRect(F.x(8) + 1, F.y(top + 4), F.len(w - 16) - 2, F.len(h - top - 7));
    for (let i = 0; i < 12; i++) {
      const [dx, dy] = slideAt(i, t, 0.9, 1.0);
      dot(ctx, F, 14 + (i % 4) * ((w - 28) / 3) + dx, top + 8 + Math.floor(i / 4) * 5 + dy, 0.9, '#7fb2d9');
    }
    return;
  }
  if (scene === 'crystal-glass') {
    const pw = (w - 9) / 2; const ph = h - top - 3;
    for (let k = 0; k < 2; k++) {
      const x0 = 3 + k * (pw + 3);
      box(x0, top, pw, ph);
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
        const i = k * 12 + r * 4 + c;
        const [dx, dy] = shakeAt(i, t, 0.28, 1.1);
        const jx = k === 1 ? (h01(i, 7) - 0.5) * 3.6 : 0;
        const jy = k === 1 ? (h01(i, 9) - 0.5) * 3.0 : 0;
        const cx = x0 + (c + 0.5) * (pw / 4) + jx + dx;
        const cy = top + (r + 0.5) * (ph / 3) + jy + dy;
        dot(ctx, F, cx, cy, 1.05, k === 0 ? '#a8b8c8' : '#c8a882');
      }
    }
    return;
  }
  if (scene === 'ice-melt') {
    box(4, top, w - 8, h - top - 5);
    const bx = 8; const by = top + 3; const bw = w - 16; const bh = h - top - 11;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const i = r * 4 + c;
      const [dx, dy] = shakeAt(i, t, 0.45, 1.4);
      paintGlyph(ctx, 'H2O', F.x(bx + (c + 0.5) * (bw / 4) + dx), F.y(by + (r + 0.5) * (bh / 3) + dy), F.len(1.6));
    }
    ctx.strokeStyle = AMBER; ctx.lineWidth = Math.max(1.5, F.len(0.5));
    ctx.beginPath(); ctx.moveTo(F.x(10), F.y(h - 3)); ctx.lineTo(F.x(w - 10), F.y(h - 3)); ctx.stroke(); ctx.lineWidth = 1;
    return;
  }
  say(ctx, '', 0, 0, 6);
  void tri;
}

registerFixture('mlead', { paint: paintLeadClip });
