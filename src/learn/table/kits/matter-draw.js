/**
 * kits/matter-draw.js — What the matter kit's pieces and fixtures look like (Mirrowen).
 *
 * The drawn tabletop (`engine/table2d.js`) and the built one (`engine/table3d.js`) call THESE functions with the same arguments. Every
 * figure printed is read from `matter-read.js`, which asks `matterdata.js`; a painter decides nothing. A kind this file does not draw
 * is the heat kit's (`heat-draw.js`), which the matter kit extends.
 */

import { hasCanvasMath, drawMathText } from '../../../ui/math-canvas.js';
import { PLATE_COLORS, fillFit } from '../../engine/plates.js';
import { paintPiece as heatPiece, paintFixture as heatFixture, faceKey as heatFaceKey, RECTS as HEAT_RECTS, contentTop } from './heat-draw.js';
import { probeRead } from './matter-read.js';
import { fixtureHandler, pieceDef } from './matter-registry.js';
import { glyphOf, inkOf, cloudRadius, fmtKJ, markOf } from './matter-parts.js';
import { SUBSTANCES } from '../../engine/matterdata.js';
import { glide, shakeAt, speedAt } from './matter-motion.js';
import { paintMotion as heatMotion, isLive as heatLive } from './heat-motion.js';

const AMBER = PLATE_COLORS.amber;
const PHOS = PLATE_COLORS.phosphor;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;

export function say(ctx, text, x, y, size, o = {}) {
  if (hasCanvasMath(text)) {
    drawMathText(ctx, text, x, y, { size: Math.max(6, size), weight: o.weight || 500, color: o.color || PLATE_COLORS.text, align: o.align || 'left', base: o.base || 'middle', maxW: o.maxW || 0 });
    return;
  }
  ctx.font = `${o.weight || 500} ${Math.max(6, size)}px "JetBrains Mono", "Quantico", monospace`;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.base || 'middle';
  ctx.fillStyle = o.color || PLATE_COLORS.text;
  if (o.maxW) fillFit(ctx, text, x, y, o.maxW); else ctx.fillText(text, x, y);
}

export const RECTS = Object.freeze({ ...HEAT_RECTS, mol: { hw: 10.2, hh: 9.5 } });

export function slab(ctx, o, { hw, hh }, tone = '#2a2620') {
  const x0 = o.x - hw * o.sc; const y0 = o.y - hh * o.sc; const w = hw * 2 * o.sc; const h = hh * 2 * o.sc;
  ctx.fillStyle = tone; ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = o.lit ? AMBER : DUST; ctx.lineWidth = o.lit ? 2 : 1;
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1); ctx.lineWidth = 1;
  return { x0, y0, w, h };
}

/** A molecule's atoms as discs and rods inside a box centred on (cx, cy), `unit` pixels to a bond. */
export function paintGlyph(ctx, id, cx, cy, unit, { alpha = 1, cloud = false, marks = false } = {}) {
  const g = glyphOf(id);
  ctx.globalAlpha = alpha;
  if (g.atoms.length === 1) {
    const r = (cloud ? cloudRadius(id) : 0.34) * unit;
    ctx.fillStyle = cloud ? '#8e8679' : inkOf(g.atoms[0][0]);
    if (cloud) ctx.globalAlpha = alpha * 0.45;
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = cloud ? DUST : STEEL; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = inkOf(g.atoms[0][0]);
    ctx.beginPath(); ctx.arc(cx, cy, Math.max(1.5, unit * 0.08), 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    return;
  }
  ctx.strokeStyle = DUST; ctx.lineWidth = Math.max(1.2, unit * 0.1);
  for (const [i, j] of g.bonds) {
    ctx.beginPath(); ctx.moveTo(cx + g.atoms[i][1] * unit, cy - g.atoms[i][2] * unit); ctx.lineTo(cx + g.atoms[j][1] * unit, cy - g.atoms[j][2] * unit); ctx.stroke();
  }
  for (const [el, x, y] of g.atoms) {
    const r = el === 'H' ? unit * 0.2 : unit * 0.3;
    ctx.fillStyle = inkOf(el);
    ctx.beginPath(); ctx.arc(cx + x * unit, cy - y * unit, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = STEEL; ctx.lineWidth = 1; ctx.stroke();
  }
  // The partial charges of a polar molecule: a small + or − beside each atom that carries one.
  if (marks && SUBSTANCES[id]?.polar) {
    const tall = Math.max(...g.atoms.map(q => q[2])) - Math.min(...g.atoms.map(q => q[2])) > 1;
    for (const [i, a] of g.atoms.entries()) {
      const m = markOf(a);
      // Above its atom; in a tall molecule, beside an atom with a bond straight up or down from it.
      const upright = tall && g.bonds.some(([p, q]) => (p === i || q === i) && Math.abs(g.atoms[p][1] - g.atoms[q][1]) < 0.2);
      if (m) say(ctx, m, cx + (a[1] + (upright ? 0.66 : 0)) * unit, cy - a[2] * unit - unit * (upright ? 0 : 0.62), Math.max(7, unit * 0.72), { align: 'center', weight: 700, color: m === '+' ? AMBER : PLATE_COLORS.text });
    }
  }
  ctx.lineWidth = 1;
  ctx.globalAlpha = 1;
}

function paintMol(ctx, p, state, o) {
  const box = slab(ctx, o, RECTS.mol, '#1d1a16');
  const sc = o.sc;
  const id = p.props.ion ? null : p.props.substance;
  if (p.props.ion) {
    // An ion is a disc as wide as its radius; the sign is its charge.
    const r = (p.props.r / 140) * 3.2 * sc;
    ctx.fillStyle = '#2f3d4a'; ctx.beginPath(); ctx.arc(o.x, box.y0 + 4.8 * sc, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = DUST; ctx.stroke();
  } else {
    // A tall molecule is drawn smaller and centred, so its top atom stays on the card.
    const ys = glyphOf(id).atoms.map(a => a[2]), top = Math.max(...ys), low = Math.min(...ys), unit = Math.min(3.4, 7.4 / (top - low + 0.7));
    const mid = top - low > 1 ? (top + low) / 2 : 0;
    paintGlyph(ctx, id, o.x, box.y0 + (4.8 + mid * unit) * sc, unit * sc, { cloud: Boolean(p.props.cloud), marks: Boolean(p.props.dipoles) });
  }
  // Up to three lines: its name, a second line (the mass), and what the probe read, each on a row of its own.
  const hasSecond = Boolean(p.props.shown);
  const hasReading = p.props.grip != null;
  const name = p.label;
  const rows = (hasSecond ? 1 : 0) + (hasReading ? 1 : 0);
  const size = Math.max(6.2, 2.0 * sc);
  let y = box.y0 + box.h - (1.9 + rows * 3.1 + (name ? 1.2 : 0)) * sc;
  if (name) { say(ctx, name, o.x, y, size, { align: 'center', weight: 700, maxW: box.w - 2 * sc }); y += 3.4 * sc; }
  if (hasSecond) { say(ctx, p.props.shown, o.x, y, Math.max(5.8, 1.7 * sc), { align: 'center', color: DUST, maxW: box.w - 2 * sc }); y += 3.1 * sc; }
  // A card that has been in the probe keeps what it read.
  if (hasReading) say(ctx, `${fmtKJ(p.props.grip)} kJ`, o.x, y, Math.max(6, 1.9 * sc), { align: 'center', weight: 700, color: AMBER, maxW: box.w - 2 * sc });
}

export function paintPiece(ctx, p, state, o) {
  if (p.kind === 'mol') { paintMol(ctx, p, state, o); return true; }
  const def = pieceDef(p.kind);
  if (def?.paint) { def.paint(ctx, p, state, o); return true; }
  return heatPiece(ctx, p, state, o);
}

export function faceKey(p, state) {
  const def = pieceDef(p.kind);
  if (def?.faceKey) return def.faceKey(p, state);
  if (p.kind === 'mol') return `mol|${p.label}|${p.props.substance ?? p.props.ion}|${p.props.grip ?? ''}|${p.props.shown ?? ''}|${p.props.cloud ? 1 : 0}|${p.props.dipoles ? 1 : 0}`;
  return heatFaceKey(p, state);
}

/* ------------------------------------------------------------------
   THE FIXTURES
   ------------------------------------------------------------------ */

export const frameOf = b => ({
  x: d => b.X(b.lay.box.x0 + d),
  y: d => b.Y(b.lay.box.y0 + d),
  len: d => d * b.sc,
  size: (k, min = 6.5) => Math.max(min, k * b.sc)
});

export const topOf = (f, lay) => (lay.dials.length ? lay.dials.reduce((a, d) => Math.max(a, d.y), 0) - lay.box.y0 + 3.6 : 10);

/**
 * The probe: the card in its slot, four of its molecules in a glass window at the right held to one another, and, once the key is
 * pressed, pulled apart; under it the heat the pull took, per mole. The molecules in the window are the card's own glyph.
 */
function paintProbe(ctx, f, state, b) {
  const F = frameOf(b);
  const r = probeRead(state, f.id);
  const p = f.props;
  const top = topOf(f, b.lay);
  const wx = 28; const wy = top + 1; const ww = f.size.w - wx - 3; const wh = 17;
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(wx), F.y(wy), F.len(ww), F.len(wh));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(wx)) + 0.5, Math.round(F.y(wy)) + 0.5, Math.round(F.len(ww)), Math.round(F.len(wh)));
  if (r.item) {
    const id = r.item.props.ion ? null : r.item.props.substance;
    const sub = id ? SUBSTANCES[id] : null;
    const force = sub?.force || 'dispersion';
    const unit = F.len(2.5);
    const cx = F.x(wx + ww / 2); const cy = F.y(wy + wh / 2);
    const g = glide(`${b.scope || ''}probe:${f.id}:${r.item.id}`, r.pulled ? 1 : 0, b.clock || 0, { dur: 1.8 });
    const t = b.clock || 0;
    const nearX = 4.8;
    const farX = ww * 0.34;
    const sep = nearX + (farX - nearX) * g;
    const linkAlpha = Math.max(0, 1 - g * 1.2);

    if (p.mode === 'ion') {
      // Ion in the centre; four water molecules turn their δ− (oxygen) ends toward it as it enters water.
      const ionR = F.len((r.item.props.r / 140) * 1.9);
      const [sx, sy] = shakeAt(0, t, 0.22, speedAt(20));
      const ix = cx + F.len(sx); const iy = cy + F.len(sy);
      ctx.fillStyle = '#2f3d4a'; ctx.beginPath(); ctx.arc(ix, iy, ionR, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = DUST; ctx.stroke();
      const close = Math.max(0.65, r.item.props.r / 130);
      const wOff = [[-sep * 1.05 * close, -3.4], [sep * 1.05 * close, 3.4], [-sep * 0.9 * close, 3.6], [sep * 0.9 * close, -3.6]];
      for (let i = 0; i < wOff.length; i++) {
        const [wx0, wy0] = wOff[i];
        const [wsx, wsy] = shakeAt(i + 1, t, 0.22, speedAt(20));
        const mx = cx + F.len(wx0 + wsx); const my = cy + F.len(wy0 + wsy);
        if (linkAlpha > 0.05) {
          ctx.save(); ctx.globalAlpha = linkAlpha; ctx.strokeStyle = AMBER; ctx.lineWidth = 1.4; ctx.setLineDash([2.2, 2]);
          ctx.beginPath(); ctx.moveTo(ix, iy); ctx.lineTo(mx, my); ctx.stroke(); ctx.restore();
        }
        paintGlyph(ctx, 'H2O', mx, my, unit * 0.56, { marks: true });
      }
    } else {
      // Two molecules approaching or pulled apart.
      const [s0x, s0y] = shakeAt(0, t, 0.25 * (1 - 0.5 * g), speedAt(20));
      const [s1x, s1y] = shakeAt(1, t, 0.25 * (1 - 0.5 * g), speedAt(20));
      const x0 = cx - F.len(sep - s0x); const y0 = cy + F.len(s0y);
      const x1 = cx + F.len(sep + s1x); const y1 = cy + F.len(s1y);

      if (force === 'dispersion') {
        // Clouds flicker lopsided in step; larger clouds lop further, with a visible attraction line.
        const cloudScale = sub?.r ? (sub.r / 216) : 0.7;
        const lop = Math.sin(t * 3.0) * cloudScale * (1 - 0.65 * g);
        const shift = F.len(lop * 1.2);
        if (linkAlpha > 0.05) {
          ctx.save(); ctx.globalAlpha = linkAlpha * (0.35 + 0.65 * Math.abs(lop)); ctx.strokeStyle = AMBER; ctx.lineWidth = 1.4; ctx.setLineDash([2, 2]);
          ctx.beginPath(); ctx.moveTo(x0 + F.len(1.8), y0); ctx.lineTo(x1 - F.len(1.8), y1); ctx.stroke(); ctx.restore();
        }
        for (const [mx, my] of [[x0, y0], [x1, y1]]) {
          if (r.item.props.cloud) {
            const cr = F.len(cloudRadius(id) * 1.9);
            ctx.save();
            ctx.globalAlpha = 0.16;
            ctx.fillStyle = lop >= 0 ? '#e0a84b' : '#82aad2';
            ctx.beginPath(); ctx.arc(mx + shift, my, cr, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          paintGlyph(ctx, id, mx, my, unit * 0.78, { cloud: Boolean(r.item.props.cloud) });
          if (linkAlpha > 0.15 && Math.abs(lop) > 0.15) {
            const sgn = lop > 0;
            say(ctx, sgn ? 'δ−' : 'δ+', mx + F.len(2.1), my - F.len(3.1), F.size(1.8, 6), { align: 'center', color: sgn ? PLATE_COLORS.text : AMBER, weight: 700 });
            say(ctx, sgn ? 'δ+' : 'δ−', mx - F.len(2.1), my - F.len(3.1), F.size(1.8, 6), { align: 'center', color: sgn ? AMBER : PLATE_COLORS.text, weight: 700 });
          }
        }
      } else if (force === 'dipole') {
        if (linkAlpha > 0.05) {
          ctx.save(); ctx.globalAlpha = linkAlpha * 0.9; ctx.strokeStyle = AMBER; ctx.lineWidth = 1.4; ctx.setLineDash([2, 2]);
          ctx.beginPath(); ctx.moveTo(x0 + F.len(1.8), y0); ctx.lineTo(x1 - F.len(1.8), y1); ctx.stroke(); ctx.restore();
        }
        paintGlyph(ctx, id, x0, y0, unit * 0.76, { marks: true });
        paintGlyph(ctx, id, x1, y1, unit * 0.76, { marks: true });
        say(ctx, 'δ+', x0 - F.len(2.2), y0 - F.len(3.2), F.size(1.8, 6), { align: 'center', color: AMBER, weight: 700 });
        say(ctx, 'δ−', x0 + F.len(2.2), y0 - F.len(3.2), F.size(1.8, 6), { align: 'center', color: PLATE_COLORS.text, weight: 700 });
        say(ctx, 'δ+', x1 - F.len(2.2), y1 - F.len(3.2), F.size(1.8, 6), { align: 'center', color: AMBER, weight: 700 });
        say(ctx, 'δ−', x1 + F.len(2.2), y1 - F.len(3.2), F.size(1.8, 6), { align: 'center', color: PLATE_COLORS.text, weight: 700 });
      } else {
        // Hydrogen bond: bright dashed amber line from H on N/O/F to lone pair on the neighbour.
        if (linkAlpha > 0.05) {
          ctx.save(); ctx.globalAlpha = linkAlpha; ctx.strokeStyle = AMBER; ctx.lineWidth = 2.0; ctx.setLineDash([2.6, 2]);
          ctx.beginPath(); ctx.moveTo(x0 + F.len(1.2), y0); ctx.lineTo(x1 - F.len(1.2), y1); ctx.stroke(); ctx.restore();
          say(ctx, 'H-bond', (x0 + x1) / 2, cy - F.len(4.2), F.size(1.6, 5.8), { align: 'center', color: AMBER, weight: 700 });
        }
        paintGlyph(ctx, id, x0, y0, unit * 0.78, { marks: true });
        paintGlyph(ctx, id, x1, y1, unit * 0.78, { marks: true });
      }
    }
  }
  const y = f.size.h - 3.6;
  say(ctx, p.mode === 'ion' ? 'ENERGY RELEASED, PER MOLE' : 'ENERGY TO SEPARATE ONE MOLE', F.x(3), F.y(y - 4.2), F.size(1.9, 5.8), { color: DIM });
  if (r.pulled) say(ctx, `${fmtKJ(r.value)} kJ`, F.x(3), F.y(y), F.size(3.4, 8), { color: AMBER, weight: 700 });
}

export function paintFixture(ctx, f, state, b) {
  if (f.kind === 'probe') return paintProbe(ctx, f, state, b);
  const h = fixtureHandler(f.kind);
  if (h?.paint) return h.paint(ctx, f, state, b);
  heatFixture(ctx, f, state, b);
  // The heat kit's moving models (the cup's water, a bond's atoms, the watch-first clip) over the plate's own picture.
  if (!b.bodies && heatLive(f)) heatMotion(ctx, f, state, b);
}

export { contentTop };

/**
 * A chemical formula or equation written in plain text or Unicode (`3 H₂ → 2 NH₃`), typeset as `\ce{...}` so it draws like
 * every other formula. Text that already holds `$` is left alone; a label with no formula in it ("Product P") is too.
 */
const SUBS = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
export function ceText(text) {
  const t = String(text ?? '');
  if (!t || t.includes('$')) return t;
  if (!/[₀-₉→⇌]|^[A-Z][a-z]?\d*(\s|$)/.test(t)) return t;
  const plain = t.replace(/[₀-₉]/g, c => SUBS[c]).replace(/→/g, '->').replace(/⇌/g, '<=>');
  return `$\\ce{${plain}}$`;
}
