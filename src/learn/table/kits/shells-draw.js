/**
 * kits/shells-draw.js — What the box rack's pieces and fixtures look like.
 *
 * The drawn tabletop (`engine/table2d.js` `drawTable`) and the built one (`engine/table3d.js`) call THESE functions with the same
 * arguments, so a box, an arrow and an address strip are one picture in both views. Every figure printed is read from
 * `shells-read.js`, which asks `electrons.js`; a painter decides nothing.
 *
 * SCOURED PLATE: phosphor arrows in milled boxes on a dark plate. Spin is told by the direction of the arrow and a label, never
 * by colour; a lit box is an amber rim, never a glow.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import {
  arrowsOf, readOf, finderLight, addressOfFinder, magnetRead, wellRead, reachPm, rowOf, mlOf, fmtMl, groundConfig, LADDER, capacityOf, fmtMs, zOf, symbolOf, findRoom, addressOfToken, pairsLayout
} from './shells-read.js';

const AMBER = PLATE_COLORS.amber;
const PHOS = PLATE_COLORS.phosphor;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const RIM = PLATE_COLORS.rim;
const INK = '#0a0908';

function say(ctx, text, x, y, size, o = {}) {
  ctx.font = `${o.weight || 500} ${Math.max(6, size)}px "JetBrains Mono", "Quantico", monospace`;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.base || 'middle';
  ctx.fillStyle = o.color || PLATE_COLORS.text;
  if (o.maxW) ctx.fillText(text, x, y, o.maxW); else ctx.fillText(text, x, y);
}

/** An arrow standing in a box: a shaft with its head, up or down. */
function arrow(ctx, x, y, len, up, color) {
  const h = len / 2;
  const tip = up ? y - h : y + h;
  const tail = up ? y + h : y - h;
  const d = up ? 1 : -1;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.3, len * 0.1);
  ctx.beginPath(); ctx.moveTo(x, tail); ctx.lineTo(x, tip); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, tip); ctx.lineTo(x - len * 0.22, tip + d * len * 0.32); ctx.lineTo(x + len * 0.22, tip + d * len * 0.32); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 1;
}

/* ------------------------------------------------------------------
   PIECES
   ------------------------------------------------------------------ */

export const RECTS = Object.freeze({
  box: { hw: 3, hh: 3 },
  etok: { hw: 17, hh: 6.5 },
  ccard: { hw: 11, hh: 6.5 },
  tag: { hw: 8, hh: 6.5 },
  estrip: { hw: 8, hh: 8 }
});

function slab(ctx, o, hw, hh, tone = '#2a2620') {
  const x0 = o.x - hw * o.sc;
  const y0 = o.y - hh * o.sc;
  const w = hw * 2 * o.sc;
  const h = hh * 2 * o.sc;
  ctx.fillStyle = tone;
  ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = o.lit ? AMBER : DUST;
  ctx.lineWidth = o.lit ? 2 : 1;
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
  ctx.lineWidth = 1;
  return { x0, y0, w, h };
}

/** Is a box lit by the address strip? (a whole floor, a suite's row, or the one box) */
function litBy(state, p) {
  const id = p.props.finder;
  if (!id || !state.fixtures[id]) return false;
  const lit = finderLight(state, id);
  if (lit.box) return lit.box.row === p.props.row && lit.box.idx === p.props.idx;
  if (lit.row) return lit.row === p.props.row;
  if (lit.floor != null) return rowOf(p.props.row).n === lit.floor;
  return false;
}

function paintBox(ctx, p, state, o) {
  const { hw, hh } = RECTS.box;
  const x0 = o.x - hw * o.sc;
  const y0 = o.y - hh * o.sc;
  const w = hw * 2 * o.sc;
  const h = hh * 2 * o.sc;
  const here = arrowsOf(state, p);
  const lit = litBy(state, p);
  ctx.fillStyle = lit ? 'rgba(229, 155, 36, 0.34)' : INK;
  ctx.fillRect(x0, y0, w, h);
  ctx.strokeStyle = lit ? AMBER : here ? STEEL : RIM;
  ctx.lineWidth = lit ? Math.max(3, 0.55 * o.sc) : 1.4;
  ctx.strokeRect(x0 + 0.5, y0 + 0.5, w - 1, h - 1);
  if (lit) {
    // Crisp inner highlight frame so the selected orbital is unmistakable.
    ctx.strokeStyle = '#fde68a';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x0 + 3, y0 + 3, w - 6, h - 6);
  }
  ctx.lineWidth = 1;
  if (p.props.target) {
    // The target box: drawn clearly inside the piece boundary so it is visible in both 2D and 3D.
    ctx.strokeStyle = AMBER;
    ctx.lineWidth = Math.max(2, 1.8 * o.sc);
    ctx.beginPath();
    ctx.arc(o.x, o.y, Math.min(w, h) * 0.32, 0, Math.PI * 2);
    ctx.stroke();
    // Inner dot
    ctx.fillStyle = AMBER;
    ctx.beginPath();
    ctx.arc(o.x, o.y, Math.max(1.5, 1.5 * o.sc), 0, Math.PI * 2);
    ctx.fill();
    // Corner brackets
    const bsz = Math.min(w, h) * 0.22;
    ctx.lineWidth = Math.max(1.5, 1.2 * o.sc);
    ctx.beginPath();
    // top-left
    ctx.moveTo(x0 + 2.5, y0 + 2.5 + bsz); ctx.lineTo(x0 + 2.5, y0 + 2.5); ctx.lineTo(x0 + 2.5 + bsz, y0 + 2.5);
    // top-right
    ctx.moveTo(x0 + w - 2.5 - bsz, y0 + 2.5); ctx.lineTo(x0 + w - 2.5, y0 + 2.5); ctx.lineTo(x0 + w - 2.5, y0 + 2.5 + bsz);
    // bottom-left
    ctx.moveTo(x0 + 2.5, y0 + h - 2.5 - bsz); ctx.lineTo(x0 + 2.5, y0 + h - 2.5); ctx.lineTo(x0 + 2.5 + bsz, y0 + h - 2.5);
    // bottom-right
    ctx.moveTo(x0 + w - 2.5 - bsz, y0 + h - 2.5); ctx.lineTo(x0 + w - 2.5, y0 + h - 2.5); ctx.lineTo(x0 + w - 2.5, y0 + h - 2.5 - bsz);
    ctx.stroke();
    ctx.lineWidth = 1;
  }
  const pre = p.props.pre || '';
  const len = h * 0.78;
  for (const spin of ['u', 'd']) {
    if (!here.includes(spin)) continue;
    const both = here.length === 2;
    const ax = both ? (spin === 'u' ? x0 + w * 0.3 : x0 + w * 0.7) : x0 + w / 2;
    arrow(ctx, ax, o.y, len, spin === 'u', pre.includes(spin) ? DIM : PHOS);
  }
}

function paintDispenser(ctx, p, state, o) {
  ctx.fillStyle = STEEL;
  ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = o.lit ? AMBER : DUST;
  ctx.lineWidth = o.lit ? 2 : 1;
  ctx.stroke();
  ctx.lineWidth = 1;
  if (p.kind === 'lift') {
    ctx.strokeStyle = '#16140f';
    ctx.lineWidth = Math.max(1.5, o.r * 0.13);
    ctx.beginPath();
    ctx.moveTo(o.x - o.r * 0.26, o.y - o.r * 0.54); ctx.lineTo(o.x + o.r * 0.26, o.y + o.r * 0.02);
    ctx.moveTo(o.x + o.r * 0.26, o.y - o.r * 0.54); ctx.lineTo(o.x - o.r * 0.26, o.y + o.r * 0.02);
    ctx.stroke();
    ctx.lineWidth = 1;
  } else {
    arrow(ctx, o.x, o.y - o.r * 0.24, o.r * 0.9, p.kind === 'up', '#16140f');
  }
  say(ctx, p.label, o.x, o.y + o.r * 0.56, Math.max(7, o.r * (p.label.length > 5 ? 0.3 : 0.36)), { align: 'center', weight: 700, color: '#16140f' });
}

/** A text size that lets `label` fit the card without being squeezed: the height's share, or what the width allows. */
function fitSize(label, box, share) {
  return Math.max(6, Math.min(box.h * share, (box.w - 5) / (String(label).length * 0.62)));
}

function paintToken(ctx, p, state, o) {
  // Once placed in the diagram, the big card vanishes (replaced by a small label next to the arrow).
  if (p.props.placed) return;
  const { hw, hh } = RECTS.etok;
  const box = slab(ctx, o, hw, hh, '#23201b');
  const a = p.props.address || { n: p.props.n, l: p.props.l, ml: p.props.ml, ms: p.props.ms };
  // Left amber badge with card letter (e.g. "A")
  const tag = String(p.label || '').split(':')[0].trim();
  const badgeW = Math.max(14, box.w * 0.16);
  ctx.fillStyle = 'rgba(229, 155, 36, 0.18)';
  ctx.fillRect(box.x0 + 1, box.y0 + 1, badgeW, box.h - 2);
  say(ctx, tag, box.x0 + 1 + badgeW / 2, o.y, Math.max(8, box.h * 0.36), { align: 'center', weight: 700, color: AMBER });
  // Right clean quantum-number readout: n=2  l=1  ml=0  ↑
  const bodyX = box.x0 + badgeW + (box.w - badgeW) / 2;
  const spinTxt = a.ms > 0 ? '+½ ↑' : '−½ ↓';
  const mlTxt = a.ml > 0 ? `+${a.ml}` : String(a.ml ?? 0);
  const line1 = `n=${a.n}   l=${a.l}   ml=${mlTxt}`;
  say(ctx, line1, bodyX, o.y - box.h * 0.17, Math.max(7, box.h * 0.25), { align: 'center', maxW: box.w - badgeW - 6, weight: 700, color: PLATE_COLORS.text });
  say(ctx, `ms = ${spinTxt}`, bodyX, o.y + box.h * 0.22, Math.max(7, box.h * 0.24), { align: 'center', maxW: box.w - badgeW - 6, weight: 600, color: a.ms > 0 ? AMBER : '#7dd3fc' });
}

function paintCard(ctx, p, state, o) {
  const { hw, hh } = RECTS[p.kind];
  const box = slab(ctx, o, hw, hh);
  say(ctx, p.label, o.x, o.y, fitSize(p.label, box, 0.4), { align: 'center', maxW: box.w - 4, weight: 700 });
}

/** An element strip: its symbol over a small ladder of bars, the row its last electron went into lit. */
function paintStrip(ctx, p, state, o) {
  const { hw, hh } = RECTS.estrip;
  const box = slab(ctx, o, hw, hh);
  const counts = groundConfig(zOf(p.props.sym));
  let last = null;
  for (const row of LADDER) if (counts[row.id]) last = row.id;
  say(ctx, p.label, o.x, box.y0 + box.h * 0.16, Math.max(8, box.h * 0.2), { align: 'center', weight: 700 });
  const rows = LADDER.slice(0, 12);
  const top = box.y0 + box.h * 0.3;
  const rh = (box.h * 0.64) / rows.length;
  rows.forEach((row, i) => {
    const y = box.y0 + box.h - 3 - (i + 1) * rh;
    const cap = capacityOf(row.id);
    const n = counts[row.id] || 0;
    const bw = box.w - 8;
    ctx.fillStyle = INK;
    ctx.fillRect(box.x0 + 4, y, bw, Math.max(1, rh - 1));
    if (n) {
      ctx.fillStyle = row.id === last ? AMBER : PHOS;
      ctx.fillRect(box.x0 + 4, y, bw * (n / cap), Math.max(1, rh - 1));
    }
  });
  void top;
}

function paintPiece(ctx, p, state, o) {
  switch (p.kind) {
    case 'box': paintBox(ctx, p, state, o); return true;
    case 'up': case 'down': case 'lift': paintDispenser(ctx, p, state, o); return true;
    case 'etok': paintToken(ctx, p, state, o); return true;
    case 'ccard': case 'tag': paintCard(ctx, p, state, o); return true;
    case 'estrip': paintStrip(ctx, p, state, o); return true;
    default: return false;
  }
}

function faceKey(p, state) {
  if (p.kind === 'box') return `${arrowsOf(state, p)}|${litBy(state, p) ? 1 : 0}|${p.props.pre || ''}|${p.props.target ? 1 : 0}`;
  if (p.kind === 'etok') return `${p.label}|${p.props.placed ? 1 : 0}`;
  return p.label;
}

/* ------------------------------------------------------------------
   FIXTURES
   ------------------------------------------------------------------ */

function frameOf(b) {
  const r = b.lay.box;
  return {
    r, sc: b.sc,
    x: d => b.X(r.x0 + d),
    y: d => b.Y(r.y0 + d),
    len: d => d * b.sc,
    size: (k, min = 7) => Math.max(min, k * b.sc)
  };
}

/** The rows of a rack as the boxes standing on the table lay them out, lowest first: `{id, y, x0, x1}` in table units. */
export function rowsOnTable(state, rackId) {
  const rows = new Map();
  for (const p of Object.values(state.pieces)) {
    if (p.kind !== 'box' || p.props.rack !== rackId) continue;
    const r = rows.get(p.props.row) || { id: p.props.row, y: p.at.y, x0: Infinity, x1: -Infinity };
    r.x0 = Math.min(r.x0, p.at.x - RECTS.box.hw);
    r.x1 = Math.max(r.x1, p.at.x + RECTS.box.hw);
    rows.set(p.props.row, r);
  }
  return [...rows.values()].sort((a, b) => b.y - a.y);
}

/** The board a rack stands on: its readings, its energy axis, its row labels, the lit floor and the clouds beside the rows. */
function paintShelf(ctx, f, state, b) {
  const F = frameOf(b);
  const rackId = f.props.rack;
  const read = readOf(state, rackId);
  const rows = rowsOnTable(state, rackId);
  const x0 = F.r.x0;
  const y0 = F.r.y0;
  const sz = F.size(2.5, 7);
  // The reading, always on the plate.
  if (f.props.readout !== false) {
    const core = f.props.core && state.fixtures[f.props.core]?.dials.core.value >= 1;
    say(ctx, `PLACED ${read.total}`, F.x(2), F.y(4.2), sz, { color: PHOS, weight: 700 });
    // The count of unpaired electrons is never printed here: the magnet is the instrument that finds it out.
    // `verdict: false` leaves the verdict to the energy test, so a stage is not passed by adding electrons until the diagram says GROUND STATE.
    const stText = read.total === 0 || f.props.verdict === false ? '' : (read.laddered && read.ruleHolds ? 'GROUND STATE' : 'EXCITED');
    const stColor = read.laddered && read.ruleHolds ? '#78a142' : AMBER;
    say(ctx, stText, F.x(f.size.w - 2), F.y(4.2), sz, { align: 'right', color: stColor, weight: 700 });
    const written = core ? read.short : read.config;
    say(ctx, written || 'NOTHING PLACED', F.x(f.size.w / 2), F.y(8.4), F.size(2.6, 7), { align: 'center', color: written ? DUST : DIM, weight: 600, maxW: F.len(f.size.w - 4) });
  }
  if (f.props.finder) {
    const lit = finderLight(state, f.props.finder);
    // Place invalid-address notice along the bottom edge so it never overlaps TARGET above the top row.
    if (lit.none) say(ctx, 'NO ORBITAL HAS THIS ADDRESS', F.x(f.size.w / 2), F.y(f.size.h - 2.8), sz, { align: 'center', color: AMBER, weight: 700, maxW: F.len(f.size.w - 4) });
    // Corner 3D-style orbital preview: when p is selected, show all three p orbitals and highlight the active ml.
    const addr = addressOfFinder(state, f.props.finder);
    const pw = 22;
    const ph = 15;
    const px = f.size.w - pw - 2;
    const py = f.size.h - ph - 5.2;
    ctx.save();
    ctx.fillStyle = 'rgba(13, 12, 10, 0.88)';
    ctx.fillRect(F.x(px), F.y(py), F.len(pw), F.len(ph));
    ctx.strokeStyle = lit.none ? RIM : AMBER;
    ctx.lineWidth = 1;
    ctx.strokeRect(F.x(px) + 0.5, F.y(py) + 0.5, F.len(pw) - 1, F.len(ph) - 1);
    const drawOrbLobe = (cx, cy, r, ang, active) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      const col = active ? AMBER : 'rgba(148, 163, 184, 0.45)';
      ctx.fillStyle = active ? 'rgba(229, 155, 36, 0.36)' : 'rgba(148, 163, 184, 0.14)';
      ctx.strokeStyle = col;
      ctx.lineWidth = active ? 1.6 : 1;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(s * r * 0.58, 0, r * 0.55, r * 0.30, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    };
    if (!lit.none && addr.l === 0) {
      const cx = F.x(px + pw / 2);
      const cy = F.y(py + ph * 0.46);
      const rr = F.len(4.2);
      const grad = ctx.createRadialGradient(cx - rr * 0.3, cy - rr * 0.3, rr * 0.1, cx, cy, rr);
      grad.addColorStop(0, '#fde68a');
      grad.addColorStop(0.5, 'rgba(229, 155, 36, 0.65)');
      grad.addColorStop(1, 'rgba(229, 155, 36, 0.12)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = AMBER; ctx.lineWidth = 1.4; ctx.stroke();
      say(ctx, `${addr.n}s (ml 0)`, F.x(px + pw / 2), F.y(py + ph - 2.2), F.size(1.8, 6), { align: 'center', color: AMBER, weight: 700 });
    } else if (!lit.none && addr.l === 1) {
      // Show all three p orbitals (ml = -1, 0, +1) and highlight whichever ml is active!
      const pSet = [
        { ml: -1, ang: 0, lbl: '−1' },
        { ml: 0, ang: Math.PI / 2, lbl: '0' },
        { ml: 1, ang: -Math.PI / 4, lbl: '+1' }
      ];
      pSet.forEach((po, idx) => {
        const cx = F.x(px + 4.2 + idx * 6.8);
        const cy = F.y(py + ph * 0.44);
        const active = addr.ml === po.ml;
        drawOrbLobe(cx, cy, F.len(2.9), po.ang, active);
        say(ctx, po.lbl, cx, F.y(py + ph - 2.2), F.size(1.8, 6), { align: 'center', color: active ? AMBER : DIM, weight: active ? 700 : 500 });
      });
    } else if (!lit.none && addr.l === 2) {
      const cx = F.x(px + pw / 2);
      const cy = F.y(py + ph * 0.44);
      drawOrbLobe(cx, cy, F.len(3.8), Math.PI / 4, true);
      drawOrbLobe(cx, cy, F.len(3.8), -Math.PI / 4, true);
      say(ctx, `${addr.n}d (ml ${fmtMl(addr.ml)})`, F.x(px + pw / 2), F.y(py + ph - 2.2), F.size(1.8, 6), { align: 'center', color: AMBER, weight: 700 });
    } else {
      say(ctx, 'NO ORBITAL', F.x(px + pw / 2), F.y(py + ph / 2), F.size(1.9, 6), { align: 'center', color: DIM });
    }
    ctx.restore();
  }
  if (!rows.length) return;
  // The energy arrow up the left edge.
  const top = rows[rows.length - 1].y - 5;
  const bottom = rows[0].y + 4;
  ctx.strokeStyle = DIM;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(F.x(6.5), F.y(bottom - y0)); ctx.lineTo(F.x(6.5), F.y(top - y0 + 2));
  ctx.moveTo(F.x(6.5), F.y(top - y0)); ctx.lineTo(F.x(5.0), F.y(top - y0 + 2.6)); ctx.lineTo(F.x(8.0), F.y(top - y0 + 2.6)); ctx.closePath();
  ctx.stroke();
  say(ctx, 'ENERGY', F.x(6.5), F.y(top - y0 - 2), F.size(2.1, 6), { align: 'center', color: DIM });
  const show = f.props.show || null;
  const lit = f.props.finder ? finderLight(state, f.props.finder) : null;
  for (const r of rows) {
    const row = rowOf(r.id);
    const qn = [show?.n ? `n=${row.n}` : '', show?.l ? `l=${row.l}` : ''].filter(Boolean).join(' ');
    const label = show
      ? (qn ? `${r.id} ${qn}` : r.id)
      : (f.props.labels === false ? '' : r.id);
    say(ctx, label, F.x(r.x0 - x0 - 1.4), F.y(r.y - y0), F.size(2.4, 7), { align: 'right', color: DIM });
    if (lit && lit.floor === row.n) {
      ctx.fillStyle = AMBER;
      ctx.fillRect(F.x(9.5), F.y(r.y - y0 - 3.2), F.len(1.2), F.len(6.4));
    }
    // If this row contains the target box, draw a TARGET indicator above it
    if (f.props.target && f.props.target.row === r.id) {
      const ti = f.props.target.idx;
      const count = 2 * row.l + 1;
      const bx = r.x0 + RECTS.box.hw + ti * ((r.x1 - r.x0) / count);
      say(ctx, 'TARGET', F.x(bx - x0), F.y(r.y - y0 - (show?.ml ? 8.8 : 5.6)), F.size(2.0, 7), { align: 'center', color: AMBER, weight: 700 });
    }
    // The ml of each box and the cloud this row's electrons make, drawn to scale beside it.
    if (show?.ml && rows.length <= 4) {
      for (let i = 0; i < 2 * row.l + 1; i++) {
        const bx = r.x0 + RECTS.box.hw + i * ((r.x1 - r.x0) / (2 * row.l + 1));
        say(ctx, `ml ${fmtMl(mlOf(r.id, i))}`, F.x(bx - x0), F.y(r.y - y0 - 5.4), F.size(1.9, 6), { align: 'center', color: DIM });
      }
    }
    // Small quantum-number labels next to arrows for any placed electron cards in this row
    const placedHere = Object.values(state.pieces).filter(p => p.kind === 'etok' && p.props?.placed && findRoom(addressOfToken(p))?.row === r.id);
    if (placedHere.length) {
      const byIdx = new Map();
      for (const tok of placedHere) {
        const rm = findRoom(addressOfToken(tok));
        const list = byIdx.get(rm.idx) || [];
        list.push(addressOfToken(tok));
        byIdx.set(rm.idx, list);
      }
      const count = 2 * row.l + 1;
      for (const [bIdx, list] of byIdx) {
        const bx = r.x0 + RECTS.box.hw + bIdx * ((r.x1 - r.x0) / count);
        const tagText = list.map(a => `${a.n},${a.l},${a.ml > 0 ? `+${a.ml}` : a.ml},${a.ms > 0 ? '↑' : '↓'}`).join('  ');
        say(ctx, tagText, F.x(bx - x0), F.y(r.y - y0 + 5.6), F.size(1.75, 6), { align: 'center', color: PHOS, weight: 600 });
      }
    }
    if (f.props.reach) {
      const lightRow = lit && (lit.floor === row.n || lit.row === r.id);
      const cx = F.x(f.size.w - 11);
      const rad = Math.min(F.len(3.1), F.len(0.5 + row.n * 0.9));
      ctx.strokeStyle = lightRow ? AMBER : DIM;
      ctx.beginPath(); ctx.arc(cx - F.len(5), F.y(r.y - y0), rad, 0, Math.PI * 2); ctx.stroke();
      say(ctx, `${reachPm(row.n, row.l)} pm`, F.x(f.size.w - 2), F.y(r.y - y0), F.size(2.2, 6), { align: 'right', color: lightRow ? AMBER : DIM, weight: 700 });
    }
  }
  void fmtMs;
}

function paintFinder(ctx, f, state, b) {
  const F = frameOf(b);
  const a = addressOfFinder(state, f.id);
  const parts = [];
  for (const k of ['n', 'l', 'ml']) if (f.dials[k] || f.props.fixed?.[k] != null) parts.push(`${k} ${k === 'ml' ? fmtMl(a.ml) : a[k]}`);
  if (f.dials.ms) parts.push(`ms ${a.ms > 0 ? '+1/2' : '-1/2'}`);
  say(ctx, parts.join('   '), F.x(f.size.w / 2), F.y(f.size.h - 3.2), F.size(2.5, 7), { align: 'center', color: PHOS, weight: 700, maxW: F.len(f.size.w - 3) });
}

/**
 * The exchange-pair panel: the rack's 3d row again, with an arc over the row for every two ↑ electrons and one under it for every two
 * ↓ electrons, and their count. At 3D On the boxes, electrons and arcs stand up (`shells-3d.js`); the plate keeps the words.
 */
function paintPairs(ctx, f, state, b) {
  const F = frameOf(b);
  const L = pairsLayout(f, state);
  const half = L.pitch * 0.42;
  if (!b.bodies) {
    ctx.lineWidth = 1;
    for (const bx of L.boxes) { ctx.strokeStyle = STEEL; ctx.strokeRect(F.x(bx.x - half), F.y(bx.y - half), F.len(half * 2), F.len(half * 2)); }
    for (const [i, j] of L.arcs) {
      const a = L.electrons[i]; const c = L.electrons[j];
      const up = a.spin === 'u';
      const lift = half + (up ? 1 + Math.abs(c.x - a.x) * 0.32 : 0.6 + Math.abs(c.x - a.x) * 0.16);
      ctx.strokeStyle = up ? PHOS : DUST;
      ctx.beginPath();
      ctx.moveTo(F.x(a.x), F.y(a.y + (up ? -half : half)));
      ctx.quadraticCurveTo(F.x((a.x + c.x) / 2), F.y(a.y + (up ? -lift : lift)), F.x(c.x), F.y(c.y + (up ? -half : half)));
      ctx.stroke();
    }
    for (const e of L.electrons) arrow(ctx, F.x(e.x), F.y(e.y), F.len(L.pitch * 0.6), e.spin === 'u', e.spin === 'u' ? PHOS : DUST);
  }
  say(ctx, L.row, F.x(1.6), F.y(15), F.size(2.4, 6.5), { color: DIM });
  say(ctx, `SAME-SPIN PAIRS ${L.count}`, F.x(f.size.w / 2), F.y(f.size.h - 6.8), F.size(2.6, 7), { align: 'center', color: PHOS, weight: 700, maxW: F.len(f.size.w - 3) });
  say(ctx, 'Simplified, beyond AP: each same-spin pair lowers the energy a little.', F.x(f.size.w / 2), F.y(f.size.h - 2.4), F.size(1.9, 6), { align: 'center', color: DIM, maxW: F.len(f.size.w - 3) });
}

function paintMagnet(ctx, f, state, b) {
  const F = frameOf(b);
  const read = magnetRead(state, f.id);
  const w = f.size.w;
  const cx = F.x(w / 2);
  const top = F.y(7);
  const r = Math.min(F.len(w * 0.17), F.len(4.6));
  ctx.strokeStyle = STEEL;
  ctx.lineWidth = Math.max(2, F.sc * 1.2);
  ctx.beginPath();
  ctx.moveTo(cx - r, top + r * 1.5); ctx.lineTo(cx - r, top + r);
  ctx.arc(cx, top + r, r, Math.PI, 0);
  ctx.lineTo(cx + r, top + r * 1.5);
  ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = DUST;
  ctx.fillRect(cx - r - F.sc, top + r * 1.5, 2 * F.sc, 1.3 * F.sc);
  ctx.fillRect(cx + r - F.sc, top + r * 1.5, 2 * F.sc, 1.3 * F.sc);

  // 2D Atom disc representing sample or rack state
  const isSample = f.props.sample != null;
  const sym = isSample ? f.props.sample : (symbolOf(readOf(state, f.props.rack || 'rack').total) || 'C');
  const atomY = !read.tested ? 19.5 : (read.pull > 0 ? 14.8 : 24.8);
  const atomR = F.len(2.4);
  const ay = F.y(atomY);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, ay, atomR, 0, Math.PI * 2);
  ctx.fillStyle = read.tested ? (read.pull > 0 ? 'rgba(217, 148, 35, 0.22)' : 'rgba(115, 109, 100, 0.22)') : 'rgba(255, 255, 255, 0.06)';
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = read.tested ? (read.pull > 0 ? AMBER : DUST) : DIM;
  ctx.stroke();
  say(ctx, sym, cx, ay + F.size(1.0, 3), F.size(2.0, 6), { align: 'center', color: read.tested ? (read.pull > 0 ? AMBER : DUST) : DIM, weight: 700 });
  ctx.restore();

  let l1 = 'NOT TESTED';
  let l2 = '';
  if (read.tested) {
    l1 = read.pull > 0 ? 'ATTRACTED' : 'REPELLED';
    l2 = read.pull > 0 ? `STRENGTH ${read.pull}` : 'SLIGHTLY';
  }
  const l1Y = !read.tested ? 24.5 : (read.pull > 0 ? 19.2 : 16.5);
  const l2Y = read.pull > 0 ? 22.8 : 19.8;
  say(ctx, l1, cx, F.y(l1Y), F.size(2.4, 7), { align: 'center', color: read.tested ? AMBER : DIM, weight: 700, maxW: F.len(w - 3) });
  if (l2) say(ctx, l2, cx, F.y(l2Y), F.size(2.4, 7), { align: 'center', color: AMBER, weight: 700, maxW: F.len(w - 3) });
}

function paintWell(ctx, f, state, b) {
  const F = frameOf(b);
  const read = wellRead(state, f.id);
  const w = f.size.w;
  const cx = F.x(w / 2);
  const top = F.y(6);

  // Stylized potential energy well (tiered basin)
  const sc = F.sc;
  ctx.strokeStyle = STEEL;
  ctx.lineWidth = Math.max(1.4, sc * 0.8);
  ctx.beginPath();
  ctx.moveTo(cx - 10 * sc, top + 2 * sc);
  ctx.lineTo(cx - 7 * sc, top + 10 * sc);
  ctx.lineTo(cx - 4 * sc, top + 10 * sc);
  ctx.lineTo(cx - 3 * sc, top + 14 * sc);
  ctx.lineTo(cx + 3 * sc, top + 14 * sc);
  ctx.lineTo(cx + 4 * sc, top + 10 * sc);
  ctx.lineTo(cx + 7 * sc, top + 10 * sc);
  ctx.lineTo(cx + 10 * sc, top + 2 * sc);
  ctx.stroke();

  // Basin bottom rung (ground state well, 1s)
  ctx.strokeStyle = read?.isGround ? '#78a142' : DUST;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 3 * sc, top + 14 * sc);
  ctx.lineTo(cx + 3 * sc, top + 14 * sc);
  ctx.stroke();
  ctx.lineWidth = 1;

  // Potential gradient arrow pointing down into the well
  ctx.strokeStyle = read?.isExcited ? AMBER : DIM;
  ctx.beginPath();
  ctx.moveTo(cx, top + 3 * sc);
  ctx.lineTo(cx, top + 8 * sc);
  ctx.lineTo(cx - 1.5 * sc, top + 6.5 * sc);
  ctx.moveTo(cx, top + 8 * sc);
  ctx.lineTo(cx + 1.5 * sc, top + 6.5 * sc);
  ctx.stroke();

  // Readouts
  if (!read || !read.tested) {
    say(ctx, 'ENERGY TEST', cx, F.y(23.5), F.size(2.3, 7), { align: 'center', color: DIM, weight: 700 });
    say(ctx, 'NOT TESTED', cx, F.y(26.8), F.size(2.0, 6), { align: 'center', color: DIM });
  } else if (read.isGround) {
    say(ctx, 'LOWEST ENERGY', cx, F.y(23.5), F.size(2.4, 7), { align: 'center', color: '#78a142', weight: 700 });
    say(ctx, 'GROUND STATE', cx, F.y(26.8), F.size(2.0, 6), { align: 'center', color: '#78a142' });
  } else if (read.isExcited) {
    say(ctx, 'HIGHER ENERGY', cx, F.y(23.5), F.size(2.4, 7), { align: 'center', color: AMBER, weight: 700 });
    say(ctx, `CAN FALL TO ${(read.lowestOpen || 'LOWER').toUpperCase()}`, cx, F.y(26.8), F.size(2.0, 6), { align: 'center', color: AMBER });
  } else if (read.hundIssue) {
    say(ctx, 'HIGHER ENERGY', cx, F.y(23.5), F.size(2.4, 7), { align: 'center', color: AMBER, weight: 700 });
    say(ctx, read.pairedEarly ? 'PAIRED ELECTRONS REPEL' : 'SPINS NOT ALIKE', cx, F.y(26.8), F.size(2.0, 6), { align: 'center', color: AMBER });
  }
}

function paintFixture(ctx, f, state, b) {
  if (f.kind === 'shelf') paintShelf(ctx, f, state, b);
  else if (f.kind === 'finder') paintFinder(ctx, f, state, b);
  else if (f.kind === 'well') paintWell(ctx, f, state, b);
  else if (f.kind === 'magnet') paintMagnet(ctx, f, state, b);
  else if (f.kind === 'pairs') paintPairs(ctx, f, state, b);
}

export { paintPiece, paintFixture, faceKey, readOf };
