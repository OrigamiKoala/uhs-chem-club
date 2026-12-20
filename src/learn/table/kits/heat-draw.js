/**
 * kits/heat-draw.js — What the heat kit's pieces and fixtures look like.
 *
 * The drawn tabletop (`engine/table2d.js` `drawTable`) and the built one (`engine/table3d.js`) call THESE functions with the same
 * arguments, so a block, an equation card and a cup are one picture in both views. Every figure printed is read from `heat-read.js`,
 * which asks `thermodata.js`; a painter decides nothing.
 *
 * THE PICTURE IS HONEST: a bath's thermometer column stands at the bath's temperature, a shelf stands as high as its energy, a well is
 * as deep as its bond, a cell holds the particle the table holds. SCOURED PLATE: phosphor and dust on a recessed plate, hairline rims,
 * nothing blooms, the warm and the cold are inks on a hairline.
 */

import { hasCanvasMath, drawMathText } from '../../../ui/math-canvas.js';
import { PLATE_COLORS } from '../../engine/plates.js';
import {
  blockRead, cupRead, shelvesRead, wellRead, ledgerRead, stackRead, cardTerms, fmtEqn, fmtSide, signedKJ, fixed, markerRead, plotRead, warmRead,
  cellsOpen, loggedArrangements, waysOf, shakesOf, occupiedCells, sig, WELL, LID_LOSS, whereIs, seededRng
} from './heat-read.js';
import { bondAtoms, inkOfElement, phaseDots } from './heat-parts.js';
import { moleculeOf, ATOM_INK, atomRadius } from './heat-mols.js';
import { glide, bathShown, speedAt, vigour, tempInk, chamberFlight, replayHeat, curvePath, curveAt, curveShown, curveFoot, contentTopOf, latticeLayout, cupParts, BLOCK_GLIDE_S, LEAD_MEET } from './heat-motion.js';
import { isCommitted, isRevealed } from './commit-gate.js';
void replayHeat;

const AMBER = PLATE_COLORS.amber;
const PHOS = PLATE_COLORS.phosphor;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const WARM = '#c0652b';
const COLD = '#6f8fb0';

function say(ctx, text, x, y, size, o = {}) {
  if (hasCanvasMath(text)) {
    drawMathText(ctx, text, x, y, { size: Math.max(6, size), weight: o.weight || 500, color: o.color || PLATE_COLORS.text, align: o.align || 'left', base: o.base || 'middle', maxW: o.maxW || 0 });
    return;
  }
  ctx.font = `${o.weight || 500} ${Math.max(6, size)}px "JetBrains Mono", "Quantico", monospace`;
  ctx.textAlign = o.align || 'left';
  ctx.textBaseline = o.base || 'middle';
  ctx.fillStyle = o.color || PLATE_COLORS.text;
  if (o.maxW) ctx.fillText(text, x, y, o.maxW); else ctx.fillText(text, x, y);
}

/** The cards and slabs the kit's pieces are drawn as (half widths and heights, in table units). */
export const RECTS = Object.freeze({
  block: { hw: 10, hh: 7 },
  charge: { hw: 9.5, hh: 6 },
  eqn: { hw: 24, hh: 5.6 },
  bond: { hw: 13, hh: 5.6 },
  shelf: { hw: 12.5, hh: 9.5 },
  phase: { hw: 12.5, hh: 9.5 },
  stmt: { hw: 17, hh: 5 },
  shift: { hw: 17, hh: 10 },
  num: { hw: 8, hh: 4.6 },
  chip: { hw: 9, hh: 4.2 },
  tag: { hw: 13, hh: 5.6 },
  note: { hw: 22, hh: 8 },
  gcard: { hw: 15, hh: 10.5 }
});

/** Words broken into at most two lines of `cap` characters. */
export const STMT_CAP = 24;
export function wrap(text, cap = STMT_CAP) {
  const words = String(text).split(/\s+/);
  const lines = [''];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    if (!cur || (cur + ' ' + w).length <= cap) lines[lines.length - 1] = cur ? `${cur} ${w}` : w;
    else lines.push(w);
  }
  return lines.length <= 2 ? lines : [lines.slice(0, lines.length - 1).join(' ').slice(0, cap), lines[lines.length - 1]];
}

/** Words broken into at most `maxLines` lines of `cap` characters (the last line takes whatever is left). */
export function wrapN(text, cap = 30, maxLines = 3) {
  const words = String(text).split(/\s+/);
  const lines = [''];
  for (const w of words) {
    const cur = lines[lines.length - 1];
    if (!cur || (cur + ' ' + w).length <= cap) lines[lines.length - 1] = cur ? `${cur} ${w}` : w;
    else lines.push(w);
  }
  return lines.length <= maxLines ? lines : [...lines.slice(0, maxLines - 1), lines.slice(maxLines - 1).join(' ')];
}

/** The ink a temperature is printed in: warm over 45 °C, cold under 15 °C, the plate's amber between. */
const inkOf = T => (T > 45 ? WARM : T < 15 ? COLD : AMBER);

/* ------------------------------------------------------------------
   PIECES
   ------------------------------------------------------------------ */

function slab(ctx, o, { hw, hh }, tone = '#2a2620') {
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

/** The temperature a block shows: its own while alone, the shared one while joined. */
export function blockFace(p, state) {
  const r = blockRead(state, p.id);
  return { T: r.T, joined: r.joined, label: p.label, mass: p.props.mass ?? `${sig(p.props.m, 4)} g ${p.props.mat || ''}`.trim() };
}

function paintBlock(ctx, p, state, o) {
  const f = blockFace(p, state);
  // A block standing in a bath reads what the bath settled at (`settle` keeps how far it fell).
  if (String(p.zone || '').startsWith('slot:') && p.props.trial) f.T = p.props.T - p.props.trial.fall;
  // The reading walks to its new value over a couple of seconds, as the energy crosses (flat table only: the built face has no clock).
  if (o.clock > 0) f.T = glide(`${o.scope || ''}${state?.title || ''}|blk:${p.id}`, o.clock, blockRead(state, p.id).T0, f.T, BLOCK_GLIDE_S);
  const hot = f.T > 45;
  const cold = f.T < 15;
  const box = slab(ctx, o, RECTS.block, hot ? '#321f15' : cold ? '#1b232b' : '#2a2620');
  const sc = o.sc;
  say(ctx, f.label, o.x, box.y0 + 2.2 * sc, Math.max(6.4, 2.1 * sc), { align: 'center', weight: 700, maxW: box.w - 2 * sc });
  say(ctx, f.mass, o.x, box.y0 + 5.2 * sc, Math.max(6.4, 2.05 * sc), { align: 'center', weight: 600, color: PLATE_COLORS.text, maxW: box.w - 2 * sc });
  // The thermometer: a short column that stands as high as the reading.
  const ink = inkOf(f.T);
  say(ctx, `${fixed(f.T, 1)} °C`, o.x, box.y0 + 9.6 * sc, Math.max(7, 2.9 * sc), { align: 'center', weight: 700, color: ink, maxW: box.w - 2 * sc });
  if (f.joined) {
    ctx.strokeStyle = AMBER;
    ctx.beginPath(); ctx.moveTo(box.x0 + 2, box.y0 + box.h - 2.5); ctx.lineTo(box.x0 + box.w - 2, box.y0 + box.h - 2.5); ctx.stroke();
  }
}

function paintCharge(ctx, p, state, o) {
  const box = slab(ctx, o, RECTS.charge, '#1d1a16');
  const sc = o.sc;
  const sub = p.props.shown !== undefined ? p.props.shown : (p.props.moles != null ? `${sig(p.props.moles, 3)} mol` : '');
  const dots = p.props.batch ? batchDots(p.props.moles, p.props.batch) : 0;
  const lift = dots ? 1.2 : 0;
  say(ctx, p.label, o.x, box.y0 + ((sub ? 3.4 : 6.0) - lift) * sc, Math.max(6.5, 2.15 * sc), { align: 'center', weight: 700, maxW: box.w - 2 * sc });
  if (sub) say(ctx, sub, o.x, box.y0 + (8.2 - lift * 1.9) * sc, Math.max(6.2, 1.9 * sc), { align: 'center', color: DUST, maxW: box.w - 2 * sc });
  // The sample as batches of molecules, one dot to a batch (the 3D tin stands them up as balls on its lid).
  if (dots && !o.flat) {
    ctx.fillStyle = PHOS;
    batchSpots(dots, RECTS.charge.hw * 2 - 3, 9.0, 11.0).forEach(([x, y], k) => {
      const j = o.clock > 0 ? Math.sin(o.clock * 7 + k * 1.7) * 0.12 : 0;
      ctx.beginPath(); ctx.arc(o.x + (x + j) * sc, box.y0 + (y + j * 0.6) * sc, Math.max(1, 0.36 * sc), 0, Math.PI * 2); ctx.fill();
    });
  }
}
/** How many batches of `batch` moles a sample of `moles` holds, to the nearest whole batch (at least one). */
export const batchDots = (moles, batch) => Math.max(1, Math.round(moles / batch));
/** Where `n` batch dots stand on a tin, in up to two rows across `w` units centred on 0, between heights `y0` and `y1`. */
export function batchSpots(n, w, y0, y1) {
  const per = Math.ceil(n / (n > 10 ? 2 : 1));
  const pitch = Math.min(1.0, w / Math.max(1, per));
  return Array.from({ length: n }, (_, k) => {
    const row = n > 10 ? Math.floor(k / per) : 0;
    const i = k - row * per; const inRow = row === 0 ? Math.min(per, n) : n - per;
    return [(i - (inRow - 1) / 2) * pitch, n > 10 ? (row ? y1 : y0) : (y0 + y1) / 2];
  });
}

function paintEqn(ctx, p, state, o) {
  const t = cardTerms(p);
  const marked = t.flipped || t.scale > 1;
  const box = slab(ctx, o, RECTS.eqn, marked ? '#2c2412' : '#2a2620');
  const sc = o.sc;
  const size = Math.max(6.6, 2.3 * sc);
  say(ctx, fmtEqn(t), o.x, box.y0 + 3.0 * sc, size, { align: 'center', weight: 700, color: PLATE_COLORS.text, maxW: box.w - 2.2 * sc });
  const shown = p.props.hideDH ? '' : `${p.props.symbol || 'ΔH'} ${signedKJ(t.dH)} kJ`;
  say(ctx, shown, o.x, box.y0 + 8.0 * sc, Math.max(6.4, 2.2 * sc), { align: 'center', weight: 700, color: AMBER, maxW: box.w - 3 * sc });
  if (t.scale > 1) say(ctx, `×${t.scale}`, box.x0 + box.w - 1.2 * sc, box.y0 + 8.0 * sc, Math.max(6.8, 2.3 * sc), { align: 'right', weight: 700, color: AMBER });
}

/** The picture of a bond: two atoms with the rod (or rods) between them, flat. The built table stands the same two atoms up as solids. */
/** Is this chip lying in a ledger's Broken tray? */
function inBrokenTray(p, state) {
  const lg = Object.values(state.fixtures).find(f => f.kind === 'ledger');
  return Boolean(lg) && p.zone === `tray:${lg.props.broken}`;
}

/**
 * `live` (flat table only) makes the bond move: its two atoms shake along the bond, and a bond lying in the Broken tray is pulled apart,
 * the atoms drifting away from each other and back, while one in the Formed tray stays joined.
 */
export function paintBondIcon(ctx, which, cx, cy, size, live = null) {
  const { a, b, order } = bondAtoms(which);
  const r = size * 0.2;
  let gap = size * 0.62;
  let shake = 0;
  if (live) {
    const k = live.broken ? (0.5 + 0.5 * Math.sin(live.clock * 1.6)) : 0;
    gap *= 1 + 0.5 * k;
    shake = Math.sin(live.clock * 9 + live.id.length) * size * 0.03 * (live.broken ? 0.4 : 1);
  }
  for (let k = 0; k < order; k++) {
    const off = (k - (order - 1) / 2) * r * 0.55;
    ctx.strokeStyle = DUST; ctx.lineWidth = Math.max(1, r * 0.3);
    ctx.beginPath(); ctx.moveTo(cx - gap / 2, cy + off); ctx.lineTo(cx + gap / 2, cy + off); ctx.stroke();
  }
  ctx.lineWidth = 1;
  for (const [x, el] of [[cx - gap / 2 - shake, a], [cx + gap / 2 + shake, b]]) {
    ctx.fillStyle = inkOfElement(el); ctx.strokeStyle = '#2e2a26';
    ctx.beginPath(); ctx.arc(x, cy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
}

function paintBond(ctx, p, state, o) {
  const box = slab(ctx, o, RECTS.bond, '#1d1a16');
  const sc = o.sc;
  // The left third holds the two atoms: drawn here on the drawn table, stood up as solids on the built one (`o.flat`).
  if (!o.flat) paintBondIcon(ctx, p.props.which, box.x0 + box.w * 0.19, o.y, box.h * 0.9, o.clock > 0 ? { clock: o.clock, id: p.id, broken: inBrokenTray(p, state) } : null);
  const cx = o.x + box.w * 0.15;
  const maxW = box.w * 0.66;
  say(ctx, `${p.label}${(p.props.scale || 1) > 1 ? ` ×${p.props.scale}` : ''}`, cx, box.y0 + 3.0 * sc, Math.max(6.2, 2.1 * sc), { align: 'center', weight: 700, maxW });
  say(ctx, p.props.note || '', cx, box.y0 + 6.2 * sc, Math.max(5.6, 1.6 * sc), { align: 'center', color: DUST, maxW });
  say(ctx, `${p.props.dH} kJ`, cx, box.y0 + 9.0 * sc, Math.max(5.8, 1.7 * sc), { align: 'center', color: AMBER, maxW });
}

/** Two shelves drawn the way an energy diagram draws them: before on the left, after on the right, at their heights. */
function paintShelfPair(ctx, x0, y0, w, h, up, down) {
  const mid = y0 + h * 0.5;
  const rise = h * 0.3;
  const ya = mid + (up ? rise * 0.5 : down ? -rise * 0.5 : 0);
  const yb = mid + (up ? -rise * 0.5 : down ? rise * 0.5 : 0);
  const bw = w * 0.36;
  ctx.strokeStyle = STEEL; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0 + w * 0.04, ya); ctx.lineTo(x0 + w * 0.04 + bw, ya); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0 + w * 0.96 - bw, yb); ctx.lineTo(x0 + w * 0.96, yb); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = DIM; ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(x0 + w * 0.04 + bw, ya); ctx.lineTo(x0 + w * 0.96 - bw, yb); ctx.stroke();
  ctx.setLineDash([]);
}

function paintShelfCard(ctx, p, state, o) {
  const box = slab(ctx, o, RECTS.shelf, '#16140f');
  const sc = o.sc;
  const up = p.props.dH > 0;
  const down = p.props.dH < 0;
  say(ctx, p.label, box.x0 + 1.3 * sc, box.y0 + 1.9 * sc, Math.max(6, 1.8 * sc), { weight: 700, maxW: box.w - 2 * sc });
  paintShelfPair(ctx, box.x0 + 1 * sc, box.y0 + 3.4 * sc, box.w - 2 * sc, box.h - 8.4 * sc, up, down);
  say(ctx, `${p.props.from ?? ''} → ${p.props.to ?? ''}`, box.x0 + box.w / 2, box.y0 + box.h - 1.9 * sc, Math.max(5.5, 1.5 * sc), { align: 'center', color: DUST, maxW: box.w - 2 * sc });
}

/** The dozen particles of a phase (`heat-parts.js`), moving according to their state and temperature (no trajectory sticks). */
function particles(ctx, p, x0, y0, w, h, sc, clock = 0) {
  const dots = phaseDots(p.props.phase, p.props.T ?? 20);
  const r = Math.max(1.2, sc * 0.55);
  ctx.fillStyle = PHOS;
  for (const d of dots) {
    const sh = clock > 0 ? Math.sin(clock * (4 + d.tail * 14) + d.u * 40 + d.v * 17) * d.tail * sc * 1.6 : 0;
    const sv = clock > 0 ? Math.cos(clock * (5 + d.tail * 12) + d.w * 31) * d.tail * sc * 1.2 : 0;
    const px = x0 + (d.u * 0.86 + d.w * 0.12) * w + sh;
    const py = y0 + (d.v * 0.86 + (1 - d.w) * 0.12) * h + sv;
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
  }
}

function paintPhaseCard(ctx, p, state, o) {
  const box = slab(ctx, o, RECTS.phase, '#16140f');
  const sc = o.sc;
  if (!o.flat) particles(ctx, p, box.x0 + 1.4 * sc, box.y0 + 1.4 * sc, box.w - 2.8 * sc, box.h - 8 * sc, sc, o.clock || 0);
  const title = p.props.T != null ? `${p.label} · ${p.props.T} °C` : p.label;
  say(ctx, title, box.x0 + box.w / 2, box.y0 + box.h - 3.2 * sc, Math.max(6.4, 2.1 * sc), { align: 'center', weight: 700, color: PLATE_COLORS.text, maxW: box.w - 1.6 * sc });
}

function paintStmt(ctx, p, state, o) {
  const marked = Boolean(p.props.flipped);
  const box = slab(ctx, o, RECTS.stmt, marked ? '#33290f' : '#2a2620');
  if (marked) { ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.strokeRect(box.x0 + 1.5, box.y0 + 1.5, box.w - 3, box.h - 3); ctx.lineWidth = 1; }
  const lines = wrap(p.label, STMT_CAP);
  const size = Math.max(7.2, (lines.length === 1 ? 2.9 : 2.55) * o.sc);
  lines.forEach((ln, i) => say(ctx, ln, o.x, o.y + (i - (lines.length - 1) / 2) * size * 1.2, size, { align: 'center', weight: 600, maxW: box.w - 2.6 * o.sc, color: marked ? AMBER : PLATE_COLORS.text }));
}

/**
 * A change drawn as two small boxes of particles, before and after, one dot per particle: a solid sits in rows at the bottom, a liquid
 * in a loose heap, a gas spread over the whole box. `props.before` and `props.after` are lists of `[phase, count]`.
 */
function paintShift(ctx, p, state, o) {
  const box = slab(ctx, o, RECTS.shift, '#2a2620');
  const sc = o.sc;
  say(ctx, p.label, o.x, box.y0 + 2.6 * sc, Math.max(6, 1.9 * sc), { align: 'center', weight: 600, maxW: box.w - 2 * sc });
  const bw = box.w * 0.38;
  const bh = box.h * 0.56;
  const by = box.y0 + box.h - bh - 1.4 * sc;
  const side = (x0, groups, seed) => {
    ctx.strokeStyle = DUST; ctx.strokeRect(x0 + 0.5, by + 0.5, bw - 1, bh - 1);
    const rnd = seededRng(`${p.id}|${seed}`);
    const r = Math.max(2.2, 1.05 * sc);
    let row = 0;
    for (const [phase, n] of groups) {
      for (let k = 0; k < n; k++) {
        let x; let y;
        if (phase === 'gas') { x = x0 + r + 1 + rnd() * (bw - 2 * r - 2); y = by + r + 1 + rnd() * (bh - 2 * r - 2); } else {
          const per = Math.max(1, Math.floor((bw - 2) / (2.4 * r)));
          const cx = k % per; const cy = Math.floor(k / per) + row;
          x = x0 + 1 + r + cx * 2.4 * r + (phase === 'liquid' && cy % 2 ? r : 0) + (phase === 'liquid' ? (rnd() - 0.5) * r * 0.5 : 0);
          y = by + bh - 1 - r - cy * 2.2 * r;
        }
        ctx.fillStyle = phase === 'gas' ? PHOS : phase === 'liquid' ? COLD : AMBER;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      }
      if (phase !== 'gas') row += Math.ceil(n / Math.max(1, Math.floor((bw - 2) / (2.4 * r))));
    }
  };
  side(box.x0 + box.w * 0.05, p.props.before || [], 'b');
  side(box.x0 + box.w * 0.57, p.props.after || [], 'a');
  say(ctx, '→', o.x, by + bh / 2, Math.max(7, 2.4 * sc), { align: 'center', color: DIM });
  if (isRevealed(state) && p.zone?.startsWith('tray:')) {
    const gasOf = g => g.filter(([ph]) => ph === 'gas').reduce((s, [, n]) => s + n, 0);
    const gb = gasOf(p.props.before || []);
    const ga = gasOf(p.props.after || []);
    const tag = gb !== ga ? `gas ${gb}→${ga}` : `${p.props.before?.[0]?.[0] || ''}→${p.props.after?.[0]?.[0] || ''}`;
    say(ctx, tag, o.x, box.y0 + box.h - 0.8 * sc, Math.max(5.2, 1.45 * sc), { align: 'center', color: AMBER, weight: 700 });
  }
}

function paintTag(ctx, p, state, o) {
  const marked = Boolean(p.props.flipped);
  const box = slab(ctx, o, RECTS.tag, marked ? '#33290f' : '#2a2620');
  if (marked) { ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.strokeRect(box.x0 + 1.5, box.y0 + 1.5, box.w - 3, box.h - 3); ctx.lineWidth = 1; }
  const lines = wrap(p.label, 17);
  const short = lines.length === 1 && p.label.length <= 10;
  const size = Math.max(7.4, (short ? 3.5 : lines.length === 1 ? 2.75 : 2.35) * o.sc);
  lines.forEach((ln, i) => say(ctx, ln, o.x, o.y + (i - (lines.length - 1) / 2) * size * 1.2, size, { align: 'center', weight: 700, maxW: box.w - 2 * o.sc, color: marked ? AMBER : PLATE_COLORS.text }));
}

/** A note card's lines and their size in table units: as large as the card takes (24 to a line at 2.5 units) where the words
 * go in three lines, else 30 to a line at 1.95. `printed` reads the same lines. */
export function noteLines(label) {
  const big = wrapN(label, 24, 99).length <= 3;
  return big ? { lines: wrapN(label, 24, 3), units: 2.5 } : { lines: wrapN(label, 30, 3), units: 1.95 };
}

function paintNote(ctx, p, state, o) {
  const marked = Boolean(p.props.flipped);
  const box = slab(ctx, o, RECTS.note, marked ? '#33290f' : '#2a2620');
  if (marked) { ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.strokeRect(box.x0 + 1.5, box.y0 + 1.5, box.w - 3, box.h - 3); ctx.lineWidth = 1; }
  const { lines, units } = noteLines(p.label);
  const size = Math.max(5.8, units * o.sc);
  lines.forEach((ln, i) => say(ctx, ln, o.x, o.y + (i - (lines.length - 1) / 2) * size * 1.25, size, { align: 'center', weight: 600, maxW: box.w - 3 * o.sc, color: marked ? AMBER : PLATE_COLORS.text }));
}

/** A free-energy card: the line of ΔG against temperature, with the stretch where it is below zero marked. */
function paintGCard(ctx, p, state, o) {
  const box = slab(ctx, o, RECTS.gcard, '#16140f');
  const sc = o.sc;
  const { dH, dS, Tmin, Tmax } = p.props;
  if (p.props.hideCurve && !isRevealed(state)) {
    const lines = wrap(p.label, 16);
    const sz = Math.max(6.8, 2.35 * sc);
    lines.forEach((ln, idx) => say(ctx, ln, o.x, o.y + (idx - (lines.length - 1) / 2) * sz * 1.35, sz, { align: 'center', weight: 700, color: PLATE_COLORS.text, maxW: box.w - 2.4 * sc }));
    return;
  }
  say(ctx, p.label, box.x0 + 1.3 * sc, box.y0 + 1.9 * sc, Math.max(5.8, 1.8 * sc), { weight: 700, maxW: box.w - 2 * sc });
  const px = box.x0 + 2 * sc; const py = box.y0 + 4.2 * sc; const pw = box.w - 4 * sc; const ph = box.h - 7.2 * sc;
  const dG = T => dH - (T * dS) / 1000;
  const lo = Math.min(dG(Tmin), dG(Tmax), 0); const hi = Math.max(dG(Tmin), dG(Tmax), 0);
  const span = Math.max(1e-6, hi - lo);
  const X = T => px + ((T - Tmin) / (Tmax - Tmin)) * pw;
  const Y = v => py + ph - ((v - lo) / span) * ph;
  ctx.strokeStyle = DIM;
  ctx.beginPath(); ctx.moveTo(px, Y(0)); ctx.lineTo(px + pw, Y(0)); ctx.stroke();
  // Where ΔG is below zero, the strip under the zero line is shaded.
  ctx.fillStyle = 'rgba(111,143,63,0.28)';
  const n = 24;
  for (let i = 0; i < n; i++) {
    const T = Tmin + ((i + 0.5) / n) * (Tmax - Tmin);
    if (dG(T) < 0) ctx.fillRect(X(Tmin + (i / n) * (Tmax - Tmin)), Y(0), pw / n + 0.5, 2.2 * sc);
  }
  ctx.strokeStyle = PHOS; ctx.lineWidth = Math.max(1.3, sc * 0.3);
  ctx.beginPath(); ctx.moveTo(X(Tmin), Y(dG(Tmin))); ctx.lineTo(X(Tmax), Y(dG(Tmax))); ctx.stroke(); ctx.lineWidth = 1;
  say(ctx, 'ΔG against T', box.x0 + box.w / 2, box.y0 + box.h - 1.6 * sc, Math.max(5.5, 1.5 * sc), { align: 'center', color: DUST });
  // A ball runs along the line from cold to hot and back: it is green where it is below zero (the change runs by itself) and orange above.
  if (o.clock > 0) {
    const t = o.clock * 0.18 + p.id.length * 0.13;
    const u = 1 - Math.abs(((t % 2) + 2) % 2 - 1);
    const T = Tmin + u * (Tmax - Tmin);
    ctx.fillStyle = dG(T) < 0 ? PHOS : WARM;
    ctx.beginPath(); ctx.arc(X(T), Y(dG(T)), Math.max(1.6, sc * 0.55), 0, Math.PI * 2); ctx.fill();
  }
  if (isRevealed(state) && p.zone?.startsWith('tray:')) {
    const g0 = dG(Tmin); const g1 = dG(Tmax);
    say(ctx, `${g0 < 0 ? '−' : '+'}@${Tmin}K`, px, py + 1.4 * sc, Math.max(5, 1.35 * sc), { color: g0 < 0 ? PHOS : WARM, weight: 700 });
    say(ctx, `${g1 < 0 ? '−' : '+'}@${Tmax}K`, px + pw, py + 1.4 * sc, Math.max(5, 1.35 * sc), { align: 'right', color: g1 < 0 ? PHOS : WARM, weight: 700 });
  }
}

function paintNum(ctx, p, state, o) {
  const box = slab(ctx, o, RECTS.num);
  say(ctx, p.label, o.x, o.y, Math.max(7, 2.8 * o.sc), { align: 'center', weight: 700, maxW: box.w - 2 * o.sc });
}

function paintChip(ctx, p, state, o) {
  const box = slab(ctx, o, RECTS.chip, '#1d1a16');
  const short = String(p.label).length <= 5;
  say(ctx, p.label, o.x, o.y, Math.max(7.6, (short ? 3.8 : 2.75) * o.sc), { align: 'center', weight: 700, maxW: box.w - 1.6 * o.sc });
}

function paintParticle(ctx, p, state, o) {
  ctx.fillStyle = '#2a2620';
  ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = o.lit ? AMBER : DUST; ctx.lineWidth = o.lit ? 2 : 1.2; ctx.stroke(); ctx.lineWidth = 1;
  ctx.fillStyle = PHOS;
  ctx.beginPath(); ctx.arc(o.x, o.y, o.r * 0.45, 0, Math.PI * 2); ctx.fill();
}

const PAINTERS = { block: paintBlock, charge: paintCharge, eqn: paintEqn, bond: paintBond, shelf: paintShelfCard, phase: paintPhaseCard, stmt: paintStmt, shift: paintShift, tag: paintTag, note: paintNote, gcard: paintGCard, num: paintNum, chip: paintChip, ptc: paintParticle };

export function paintPiece(ctx, p, state, o) {
  const fn = PAINTERS[p.kind];
  if (!fn) return false;
  fn(ctx, p, state, o);
  return true;
}

export function faceKey(p, state) {
  const pr = p.props;
  let extra = '';
  if (p.kind === 'block') { const r = blockRead(state, p.id); extra = `${r.T.toFixed(1)}|${r.joined ? 1 : 0}`; }
  if (p.kind === 'block' && String(p.zone || '').startsWith('slot:') && pr.trial) extra += `|in${pr.trial.fall}`;
  return `${p.kind}|${p.label}|${pr.flipped ? 1 : 0}|${pr.scale || 1}|${pr.shown ?? ''}|${pr.rise ?? ''}|${pr.T ?? ''}|${extra}`;
}

/* ------------------------------------------------------------------
   THE FIXTURES
   ------------------------------------------------------------------ */

const frameOf = b => ({
  x: d => b.X(b.lay.box.x0 + d),
  y: d => b.Y(b.lay.box.y0 + d),
  len: d => d * b.sc,
  size: (k, min = 6.5) => Math.max(min, k * b.sc)
});

/** Where a fixture's own picture starts, below its dial tracks, in units from its top edge. */
export const contentTop = nd => (nd ? 8 + (nd - 1) * 5 + 3.6 : 10);

function cupGeometry(f, lay) {
  const top = lay.dials.length ? lay.dials.reduce((a, d) => Math.max(a, d.y), 0) - lay.box.y0 + 3.6 : 10;
  return { top };
}

function paintCup(ctx, f, state, b) {
  const F = frameOf(b);
  const r = cupRead(state, f.id);
  const p = f.props;
  const { top } = cupGeometry(f, b.lay);
  // The cup under its mouth (the slot): a lagged wall, the bath inside it, a lid band when the lid is on.
  const cx0 = 3; const cx1 = 23;
  const cy0 = top + 15.5; const cy1 = top + 31.5;
  ctx.fillStyle = '#100f0c';
  ctx.fillRect(F.x(cx0), F.y(cy0), F.len(cx1 - cx0), F.len(cy1 - cy0));
  const level = Math.min(1, 0.45 + (r.mWater / (p.vmax || 220)) * 0.5);
  ctx.fillStyle = Math.abs(r.c - 4.184) > 0.01 ? 'rgba(119,121,122,0.45)' : r.Tf > r.T0 + 0.05 ? 'rgba(192,101,43,0.30)' : r.Tf < r.T0 - 0.05 ? 'rgba(111,143,176,0.32)' : 'rgba(111,143,63,0.22)';
  ctx.fillRect(F.x(cx0), F.y(cy1 - (cy1 - cy0) * level), F.len(cx1 - cx0), F.len((cy1 - cy0) * level));
  ctx.strokeStyle = STEEL; ctx.lineWidth = 2;
  ctx.strokeRect(Math.round(F.x(cx0)) + 0.5, Math.round(F.y(cy0)) + 0.5, Math.round(F.len(cx1 - cx0)), Math.round(F.len(cy1 - cy0)));
  ctx.lineWidth = 1;
  if (p.boundary) {
    // The line round what is being studied: the mouth, and the band under it where the sample's particles are drawn.
    ctx.strokeStyle = AMBER; ctx.setLineDash([4, 3]);
    ctx.strokeRect(F.x(1.5), F.y(top - 0.5), F.len(23), F.len(20.3));
    ctx.setLineDash([]);
    say(ctx, 'SYSTEM', F.x(13), F.y(top + 1.4), F.size(1.85, 5.6), { align: 'center', weight: 700, color: AMBER });
    say(ctx, 'SURROUNDINGS', F.x((cx0 + cx1) / 2), F.y(cy1 - 6.2), F.size(1.7, 5.2), { align: 'center', weight: 700, color: COLD });
  }
  // The thermometer column: its fill stands as high as the reading, between 0 and 100.
  const tx = 27; const ty0 = top + 1; const ty1 = top + 31;
  ctx.strokeStyle = DUST;
  ctx.strokeRect(Math.round(F.x(tx)) + 0.5, Math.round(F.y(ty0)) + 0.5, Math.round(F.len(3)), Math.round(F.len(ty1 - ty0)));
  const shown = bathShown(f, state, b).T;
  const hideReadings = Boolean(p.hideUntilCommit) && !isCommitted(state, p.gate) && !isRevealed(state, f.id);
  const frac = hideReadings ? 0.2 : Math.max(0.02, Math.min(1, shown / 100));
  ctx.fillStyle = hideReadings ? DIM : inkOf(shown);
  ctx.fillRect(F.x(tx) + 1, F.y(ty1 - (ty1 - ty0) * frac), F.len(3) - 1, F.len((ty1 - ty0) * frac));
  // The readouts.
  const isMetal = Math.abs(r.c - 4.184) > 0.01;
  let line = 0;
  const put = (k, v, color = PHOS) => { say(ctx, k, F.x(32), F.y(top + 3 + line * 6), F.size(1.9, 5.8), { color: DIM }); say(ctx, v, F.x(32), F.y(top + 5.7 + line * 6), F.size(2.7, 6.5), { color, weight: 700, maxW: F.len(f.size.w - 34) }); line++; };
  put(isMetal ? 'TEMP' : 'BATH', hideReadings ? '— °C' : `${fixed(shown, 1)} °C`, hideReadings ? DIM : inkOf(shown));
  put('RISE', hideReadings ? '— °C' : `${fixed(shown - r.T0, 1, true)} °C`, hideReadings ? DIM : shown - r.T0 > 0.05 ? WARM : shown - r.T0 < -0.05 ? COLD : DUST);
  if (p.showHeat) put('HEAT', `${Math.round(r.q).toLocaleString('en-US')} J`, AMBER);
  if (p.showVerdict) put('BATH', r.dT > 0.05 ? 'WARMED' : r.dT < -0.05 ? 'COOLED' : 'SAME', DUST);
  if (p.showLid && r.lidOff) say(ctx, 'LID OFF', F.x(32), F.y(top + 29), F.size(2.2, 6), { color: AMBER, weight: 700 });
}

/** The particle strip's own print: a box for each block, standing under that block, with the block's name over it. */
function paintLatticeFace(ctx, f, state, b) {
  const F = frameOf(b);
  const boxes = latticeLayout(f, state);
  ctx.lineWidth = 1;
  for (const q of boxes) {
    const x0 = Math.round(F.x(q.x)) + 0.5; const x1 = Math.round(F.x(q.x + q.w)) + 0.5;
    const y0 = Math.round(F.y(q.y)) + 0.5; const y1 = Math.round(F.y(q.y + q.h)) + 0.5;
    ctx.strokeStyle = DUST;
    ctx.beginPath();
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y0); ctx.moveTo(x0, y1); ctx.lineTo(x1, y1);
    if (!q.contact.left) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); }
    if (!q.contact.right) { ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); }
    ctx.stroke();
    // The wall two joined blocks share is where they touch: a broken line, so the particles each side of it are seen to be neighbours.
    if (q.contact.right) {
      ctx.strokeStyle = AMBER; ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); ctx.stroke();
      ctx.setLineDash([]);
    }
    say(ctx, q.label.toUpperCase(), F.x(q.x + q.w / 2), F.y(q.y - 1.9), F.size(1.85, 5.6), { color: PLATE_COLORS.text, align: 'center', maxW: F.len(Math.max(4, q.w - 2.4)) });
  }
}

/** The names on a lead-in clip, where it shows more than one kind of thing. */
function paintLeadFace(ctx, f, state, b) {
  const F = frameOf(b);
  const w = f.size.w; const h = f.size.h;
  if (f.props.scene === 'meet') {
    if (f.props.asymmetric) {
      say(ctx, 'TINY HOT SPECK', F.x(w * 0.18), F.y(h - 2.6), F.size(1.85, 5.6), { color: WARM, align: 'center', maxW: F.len(w * 0.34) });
      say(ctx, 'LARGE FROZEN VALVE', F.x(w * 0.66), F.y(h - 2.6), F.size(1.85, 5.6), { color: COLD, align: 'center', maxW: F.len(w * 0.56) });
    } else {
      const cw = LEAD_MEET.cw(w);
      say(ctx, 'HOT BLOCK', F.x(w / 2 - cw / 2), F.y(h - 2.6), F.size(1.9, 5.8), { color: WARM, align: 'center', maxW: F.len(cw) });
      say(ctx, 'COLD BLOCK', F.x(w / 2 + cw / 2), F.y(h - 2.6), F.size(1.9, 5.8), { color: COLD, align: 'center', maxW: F.len(cw) });
    }
  } else if (f.props.scene === 'heater') {
    const halfW = (w - 10) / 2;
    say(ctx, f.props.leftLabel || 'WATER', F.x(3 + halfW / 2), F.y(h - 2.4), F.size(1.9, 5.8), { color: COLD, align: 'center', weight: 700 });
    say(ctx, 'IRON', F.x(7 + halfW * 1.5), F.y(h - 2.4), F.size(1.9, 5.8), { color: WARM, align: 'center', weight: 700 });
    say(ctx, 'SAME HEATER', F.x(w / 2), F.y(4.2), F.size(1.75, 5.4), { color: AMBER, align: 'center' });
  } else if (f.props.scene === 'air') {
    say(ctx, 'N₂ AND O₂ PAIRS IN AIR', F.x(w / 2), F.y(h - 2.2), F.size(1.8, 5.5), { color: DUST, align: 'center' });
  } else if (f.props.scene === 'routes') {
    say(ctx, '1 STEP: C → CO₂', F.x(w * 0.26), F.y(h - 2.4), F.size(1.85, 5.6), { color: AMBER, align: 'center', maxW: F.len(w * 0.44) });
    say(ctx, '2 STEPS: C → CO → CO₂', F.x(w * 0.74), F.y(h - 2.4), F.size(1.85, 5.6), { color: PHOS, align: 'center', maxW: F.len(w * 0.44) });
  } else if (f.props.scene === 'bond') {
    say(ctx, 'H — H BOND', F.x(w / 2), F.y(h - 2.2), F.size(1.9, 5.8), { color: DUST, align: 'center' });
  }
}

function paintShelves(ctx, f, state, b) {
  const F = frameOf(b);
  const r = shelvesRead(state, f.id);
  // The shelves follow the dial while the hand drags it (`glide.js`); the printed change is the setting's.
  const g = shelvesRead(state, f.id, true);
  const p = f.props;
  const { top } = cupGeometry(f, b.lay);
  const x0 = b.X(b.lay.box.x0 + 2); const w = F.len(f.size.w - 4);
  const y0 = F.y(top + 1); const h = F.len(f.size.h - top - 10);
  // The shelves, as high as their energies: the scale is the stage's own, so two charts on one table are drawn alike.
  const scale = p.scale || Math.max(Math.abs(r.dH), 1);
  const mid = y0 + h * 0.5;
  const dy = Math.max(-0.42, Math.min(0.42, g.dH / (scale * 2.2))) * h;
  let ya = mid + dy * 0.5; let yb = mid - dy * 0.5;
  // A reaction-progress diagram: the shelves stand at their printed levels and a curve climbs over the barrier between them.
  const lv = p.levels;
  let yPeak = null;
  if (lv) {
    const lo = Math.min(lv.r, lv.p); const span = Math.max(lv.peak - lo, 1);
    const yOf = L => y0 + h * 0.92 - ((L - lo) / span) * h * 0.78;
    ya = yOf(lv.r); yb = yOf(lv.p); yPeak = yOf(lv.peak);
  }
  const bw = w * 0.34;
  ctx.strokeStyle = STEEL; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x0 + w * 0.03, ya); ctx.lineTo(x0 + w * 0.03 + bw, ya); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x0 + w * 0.97 - bw, yb); ctx.lineTo(x0 + w * 0.97, yb); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.strokeStyle = yPeak == null ? DIM : DUST; ctx.setLineDash(yPeak == null ? [3, 3] : []);
  ctx.beginPath(); ctx.moveTo(x0 + w * 0.03 + bw, ya);
  if (yPeak == null) ctx.lineTo(x0 + w * 0.97 - bw, yb);
  else ctx.quadraticCurveTo(x0 + w * 0.5, 2 * yPeak - (ya + yb) / 2, x0 + w * 0.97 - bw, yb);
  ctx.stroke();
  ctx.setLineDash([]);
  say(ctx, r.from, x0 + w * 0.03, Math.min(y0 + h + F.len(1.8), ya + F.len(3)), F.size(2.1, 5.8), { color: DUST, maxW: bw + F.len(4) });
  say(ctx, r.to, x0 + w * 0.97, Math.min(y0 + h + F.len(1.8), yb + F.len(3)), F.size(2.1, 5.8), { color: DUST, align: 'right', maxW: bw + F.len(4) });
  const ty = F.y(f.size.h - 3.6);
  if (!p.hideValue) say(ctx, `ΔH ${signedKJ(r.dH)} kJ/mol`, F.x(f.size.w - 2), ty, F.size(2.7, 6.5), { color: AMBER, weight: 700, align: 'right' });
  if (!p.hideVerdict) say(ctx, r.up ? 'TAKES IN ENERGY' : r.down ? 'GIVES OUT ENERGY' : 'NO CHANGE', F.x(2), ty, F.size(2.2, 6), { color: DUST });
}

function paintWell(ctx, f, state, b) {
  const F = frameOf(b);
  const r = wellRead(state, f.id);
  // The atoms, the bond and the dot follow the crank while the hand drags it (`glide.js`); the printed energy is the setting's.
  const g = wellRead(state, f.id, true);
  const p = f.props;
  const { top } = cupGeometry(f, b.lay);
  // Two atoms, as far apart as the crank has pulled them, and the bond between while there is one.
  const ay = top + 6;
  const gap = 2 + g.frac * (f.size.w - 20);
  const cx = f.size.w / 2;
  // A bonded pair shakes along the bond; a free pair drifts a little. Not on the built table, whose solid atoms are its own.
  const shk = b.clock > 0 && !b.bodies ? Math.sin(b.clock * 9) * (g.frac < 0.98 ? 0.5 * (1 - g.frac) + 0.15 : 0.1) : 0;
  const x1 = cx - gap / 2 - shk; const x2 = cx + gap / 2 + shk;
  ctx.strokeStyle = g.frac < 0.98 ? AMBER : DIM;
  ctx.lineWidth = Math.max(1, F.len(1.4 * (1 - g.frac)));
  ctx.beginPath(); ctx.moveTo(F.x(x1), F.y(ay)); ctx.lineTo(F.x(x2), F.y(ay)); ctx.stroke();
  ctx.lineWidth = 1;
  ctx.fillStyle = '#2a2620'; ctx.strokeStyle = DUST;
  for (const [x, t] of [[x1, p.atoms?.[0] ?? ''], [x2, p.atoms?.[1] ?? '']]) {
    ctx.beginPath(); ctx.arc(F.x(x), F.y(ay), F.len(3.4), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    say(ctx, t, F.x(x), F.y(ay), F.size(2.6, 6.5), { align: 'center', weight: 700 });
  }
  // The well: the energy against the distance, at the crank's seven settings, and a dot where the atoms are.
  const wy0 = top + 11; const wy1 = Math.min(top + 24, f.size.h - 7.5); const wx0 = 4; const wx1 = f.size.w - 4;
  ctx.strokeStyle = DIM;
  ctx.beginPath(); ctx.moveTo(F.x(wx0), F.y(wy0)); ctx.lineTo(F.x(wx0), F.y(wy1)); ctx.lineTo(F.x(wx1), F.y(wy1)); ctx.stroke();
  const fracAt = k => (r.forming ? WELL[WELL.length - 1 - k] : WELL[k]);
  ctx.strokeStyle = PHOS; ctx.lineWidth = Math.max(1.2, b.sc * 0.3);
  ctx.beginPath();
  WELL.forEach((_, k) => { const x = wx0 + 1 + (k / (WELL.length - 1)) * (wx1 - wx0 - 2); const y = wy1 - fracAt(k) * (wy1 - wy0 - 1); if (k) ctx.lineTo(F.x(x), F.y(y)); else ctx.moveTo(F.x(x), F.y(y)); });
  ctx.stroke(); ctx.lineWidth = 1;
  const dx = wx0 + 1 + ((g.at - 1) / (WELL.length - 1)) * (wx1 - wx0 - 2);
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.arc(F.x(dx), F.y(wy1 - g.frac * (wy1 - wy0 - 1)), F.len(1.2), 0, Math.PI * 2); ctx.fill();
  say(ctx, p.bondLabel || '', F.x(2), F.y(f.size.h - 3.4), F.size(2.4, 6), { color: DUST, weight: 700 });
  const tested = state.recorder.rows.some(r => r.label === f.id);
  if (!p.hideCost || tested) {
    const word = r.forming ? 'ENERGY OUT' : 'ENERGY IN';
    const v = r.forming ? r.released : r.E;
    say(ctx, `${word} ${Math.round(v)} kJ/mol`, F.x(f.size.w - 2), F.y(f.size.h - 3.4), F.size(2.6, 6.4), { color: AMBER, weight: 700, align: 'right', maxW: F.len(f.size.w - 16) });
  }
}

function paintLedger(ctx, f, state, b) {
  const F = frameOf(b);
  const r = ledgerRead(state, f.id);
  const committed = isCommitted(state, f.props.gate) || isRevealed(state, f.id);
  const hideTotals = f.props.hideTotals || (f.props.hideTotalsUntilCommit && !committed);
  const hideNet = f.props.hideNet || (f.props.hideNetUntilCommit && !committed);
  const col = (x, name, n, total, color) => {
    say(ctx, name, F.x(x), F.y(5.5), F.size(2.2, 6), { color: DIM });
    if (!hideTotals) say(ctx, `${total} kJ`, F.x(x), F.y(10), F.size(3.4, 7.5), { color, weight: 700 });
    say(ctx, `${n} bond${n === 1 ? '' : 's'}`, F.x(x), F.y(14.4), F.size(2.2, 6), { color: DUST });
  };
  col(3, 'BROKEN', r.nBroken, r.broken, WARM);
  col(f.size.w / 2 + 2, 'FORMED', r.nFormed, r.formed, COLD);
  if (!hideNet) say(ctx, `BROKEN − FORMED = ${signedKJ(r.net)} kJ`, F.x(3), F.y(f.size.h - 3.2), F.size(2.7, 6.5), { color: AMBER, weight: 700, maxW: F.len(f.size.w - 6) });
}

function paintStack(ctx, f, state, b) {
  const F = frameOf(b);
  const r = stackRead(state, f.id);
  const p = f.props;
  const size = F.size(1.8, 5.0);
  const maxW = F.len(f.size.w - 4.5 - (p.ladder ? 14 : 0));
  // Target equation; rule; stacked sum. Each is one line, or two lines broken at the arrow when one would squeeze the letters.
  const line = (lhs, rhs, y, o) => {
    const one = `${lhs} → ${rhs}`;
    say(ctx, '', 0, 0, size, o);
    if (ctx.measureText(one).width <= maxW) { say(ctx, one, F.x(2), F.y(y), size, { ...o, maxW }); return; }
    say(ctx, `${lhs} →`, F.x(2), F.y(y - 1.9), size, { ...o, maxW });
    say(ctx, rhs, F.x(2), F.y(y + 1.9), size, { ...o, maxW });
  };
  // With `hideTarget` the wanted equation is the question: only the stack's own sum is printed, in its place.
  const sumY = p.hideTarget ? 9.6 : 18.0;
  if (!p.hideTarget) {
    line(p.targetText[0], p.targetText[1], 9.6, { color: DUST, weight: 600 });
    ctx.strokeStyle = DIM;
    ctx.beginPath(); ctx.moveTo(F.x(2), F.y(13.6)); ctx.lineTo(F.x(f.size.w - (p.ladder ? 16 : 2)), F.y(13.6)); ctx.stroke();
  }
  if (r.empty) say(ctx, 'nothing stacked', F.x(2), F.y(sumY), size, { color: DIM, maxW });
  else {
    const sumCol = p.neutralSum ? PLATE_COLORS.text : PHOS;
    line(fmtSide(r.lhs) || '—', fmtSide(r.rhs) || '—', sumY, { color: sumCol, weight: 700 });
  }
  paintStackStrip(ctx, F, f, r, b.clock > 0 ? b.clock : 0);
  if (!p.hideSum) say(ctx, `${p.symbol || 'ΔH'} ${r.empty ? '—' : signedKJ(r.dH)} kJ`, F.x(f.size.w - 2), F.y(f.size.h - 3.2), F.size(2.9, 6.5), { align: 'right', weight: 700, color: AMBER });
  if (p.ladder) {
    // The energy ladder: it starts at the reactants' level, and each card in the stack steps down (heat given out) or up (heat taken in)
    // by its own ΔH as it stands. Where the last step ends is the stack's total.
    const { lo, hi } = p.ladder;
    const lx0 = f.size.w - 14; const lx1 = f.size.w - 2.5; const ly0 = 8.5; const ly1 = f.size.h - 7.5;
    const yOf = v => ly0 + ((hi - Math.max(lo, Math.min(hi, v))) / (hi - lo)) * (ly1 - ly0);
    say(ctx, 'ENERGY', F.x(lx0), F.y(ly0 - 2.2), F.size(1.7, 5.4), { color: DIM });
    const n = r.cards.length;
    const sw = (lx1 - lx0) / (n + 1);
    ctx.strokeStyle = DIM; ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.moveTo(F.x(lx0), F.y(yOf(0))); ctx.lineTo(F.x(lx1), F.y(yOf(0))); ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = DUST; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(F.x(lx0), F.y(yOf(0))); ctx.lineTo(F.x(lx0 + sw), F.y(yOf(0))); ctx.stroke();
    let acc = 0;
    r.cards.forEach((c, i) => {
      const from = acc; acc += cardTerms(c).dH;
      const x = lx0 + sw * (i + 1);
      ctx.strokeStyle = DIM; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(F.x(x), F.y(yOf(from))); ctx.lineTo(F.x(x), F.y(yOf(acc))); ctx.stroke();
      ctx.strokeStyle = i === n - 1 ? AMBER : PHOS; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(F.x(x), F.y(yOf(acc))); ctx.lineTo(F.x(x + sw), F.y(yOf(acc))); ctx.stroke();
    });
    ctx.lineWidth = 1;
  }
}

/**
 * The stack's molecules (Hess benches with room under the sum): what the stacked steps start from, the molecules one step makes and the
 * next uses (two copies that meet and go, again and again), and what they end with. Each species is drawn as its molecule
 * (`heat-mols.js`); halves are doubled so every molecule is whole.
 */
function paintStackStrip(ctx, F, f, r, clock) {
  const x0 = 2; const x1 = f.size.w - (f.props.ladder ? 16 : 2);
  const y0 = 22.5; const y1 = f.size.h - 7;
  if (y1 - y0 < 8 || r.empty) return;
  const made = {}; const used = {};
  for (const c of r.cards) {
    const t = cardTerms(c);
    for (const [n, sp] of t.rhs) made[sp] = (made[sp] || 0) + n;
    for (const [n, sp] of t.lhs) used[sp] = (used[sp] || 0) + n;
  }
  const mid = Object.keys(made).filter(sp => used[sp]).map(sp => [Math.min(made[sp], used[sp]), sp]);
  const groups = [r.lhs, mid, r.rhs];
  const half = groups.flat().some(([n]) => Math.abs(n - Math.round(n)) > 1e-6);
  const gw = (x1 - x0) / 3;
  const L = Math.min(1.5, (y1 - y0) / 6, gw / 5.5);
  groups.forEach((list, gi) => {
    const mols = [];
    for (const [n, sp] of list) for (let k = 0; k < Math.min(4, Math.round(n * (half ? 2 : 1))); k++) mols.push(sp);
    const shown = mols.slice(0, 6);
    const cols = shown.length > 3 ? 2 : 1;
    const rows = Math.ceil(shown.length / cols);
    shown.forEach((sp, i) => {
      const cx = x0 + gi * gw + gw * (((i % cols) + 0.5) / cols);
      const cy = y0 + (y1 - y0) * ((Math.floor(i / cols) + 0.5) / Math.max(1, rows));
      const m = moleculeOf(sp);
      // Each molecule shrinks to fit its cell, so neighbours in a crowded group never touch.
      const colW = gw / cols; const rowH = (y1 - y0) / Math.max(1, rows);
      const ex = Math.max(...m.xy.map(([ax]) => Math.abs(ax))) + 0.6;
      const ey = Math.max(...m.xy.map(([, ay]) => Math.abs(ay))) + 0.6;
      const Lm = Math.min(L, (colW * (gi === 1 ? 0.3 : 0.42)) / ex, (rowH * 0.45) / ey);
      // The middle group: the copy one step makes and the copy the next uses meet and go.
      const ph = gi === 1 ? (clock * 0.45 + i * 0.2) % 1 : 0;
      const copies = gi === 1 ? [-1, 1] : [0];
      for (const side of copies) {
        const dx = side * (1 - ph) * colW * 0.18;
        ctx.globalAlpha = gi === 1 ? 1 - ph : 1;
        const at = m.xy.map(([ax, ay]) => [cx + dx + ax * Lm, cy + ay * Lm]);
        for (const [a, bb, order] of m.bonds) drawBondFlat(ctx, F, at[a], at[bb], order);
        m.atoms.forEach((el, k) => { ctx.fillStyle = ATOM_INK[el] || inkOfElement(el); ctx.beginPath(); ctx.arc(F.x(at[k][0]), F.y(at[k][1]), Math.max(1, F.len(atomRadius(el) * Lm * 0.42)), 0, Math.PI * 2); ctx.fill(); });
      }
      ctx.globalAlpha = 1;
    });
  });
  ctx.fillStyle = DIM;
  say(ctx, '→', F.x(x0 + gw), F.y((y0 + y1) / 2), F.size(2.2, 6), { color: DIM, align: 'center' });
  say(ctx, '→', F.x(x0 + 2 * gw), F.y((y0 + y1) / 2), F.size(2.2, 6), { color: DIM, align: 'center' });
}
/** A flat bond of `order` lines between two points. */
function drawBondFlat(ctx, F, a, b, order) {
  const dx = b[0] - a[0]; const dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1;
  const nx = -dy / d; const ny = dx / d;
  ctx.strokeStyle = DUST; ctx.lineWidth = 1;
  for (let n = 0; n < order; n++) {
    const off = (n - (order - 1) / 2) * 0.22;
    ctx.beginPath(); ctx.moveTo(F.x(a[0] + nx * off), F.y(a[1] + ny * off)); ctx.lineTo(F.x(b[0] + nx * off), F.y(b[1] + ny * off)); ctx.stroke();
  }
}

function paintCells(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const g = cellsOpen(state, f.id);
  const { top } = cupGeometry(f, b.lay);
  const cw = p.pitch ?? 13;
  const ch = p.ch ?? 13;
  const x0 = p.x0 ?? 4;
  const y0 = top + 1;
  for (let i = 1; i <= p.cells; i++) {
    const behind = i > g.count;
    ctx.fillStyle = behind ? '#0a0908' : '#16140f';
    ctx.fillRect(F.x(x0 + (i - 1) * cw), F.y(y0), F.len(cw - 0.8), F.len(ch));
    ctx.strokeStyle = behind ? DIM : STEEL;
    ctx.strokeRect(Math.round(F.x(x0 + (i - 1) * cw)) + 0.5, Math.round(F.y(y0)) + 0.5, Math.round(F.len(cw - 0.8)), Math.round(F.len(ch)));
  }
  if (!g.open) {
    const gx = x0 + p.leftCells * cw - 0.4;
    ctx.fillStyle = AMBER;
    ctx.fillRect(F.x(gx) - 1, F.y(y0 - 1.5), 3, F.len(ch + 3));
  }
  say(ctx, g.open ? 'GATE OPEN' : 'GATE SHUT', F.x(3), F.y(y0 + ch + 4.4), F.size(2.3, 6), { color: DUST });
  say(ctx, `ARRANGEMENTS LOGGED ${loggedArrangements(state, f.id)}`, F.x(f.size.w - 3), F.y(y0 + ch + 4.4), F.size(2.6, 6.4), { color: PHOS, weight: 700, align: 'right' });
  if (!p.hideWays) say(ctx, `W = ${waysOf(g.count, p.particles)}`, F.x(3), F.y(f.size.h - 2.6), F.size(3, 7), { color: AMBER, weight: 700 });
}

function paintChamber(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const shakes = shakesOf(state, f.id);
  const { top } = cupGeometry(f, b.lay);
  const twoBox = p.cells <= 2;
  const cw = twoBox ? (f.size.w - 6) / p.cells : 8.2;
  const x0 = 3; const y0 = top + 1;
  const last = shakes[shakes.length - 1] || [];
  for (let i = 1; i <= p.cells; i++) {
    ctx.fillStyle = '#16140f';
    ctx.fillRect(F.x(x0 + (i - 1) * cw), F.y(y0), F.len(cw - 0.8), F.len(9));
    ctx.strokeStyle = STEEL;
    ctx.strokeRect(Math.round(F.x(x0 + (i - 1) * cw)) + 0.5, Math.round(F.y(y0)) + 0.5, Math.round(F.len(cw - 0.8)), Math.round(F.len(9)));
    if (twoBox) {
      say(ctx, i === 1 ? 'LEFT BOX' : 'RIGHT BOX', F.x(x0 + (i - 1) * cw + (cw - 0.8) / 2), F.y(y0 + 1.4), F.size(1.6, 5.0), { align: 'center', color: DIM });
    }
    if (!twoBox && !b.bodies && !(b.clock > 0) && last.includes(i)) { ctx.fillStyle = PHOS; ctx.beginPath(); ctx.arc(F.x(x0 + (i - 1) * cw + (cw - 0.8) / 2), F.y(y0 + 4.5), F.len(2.1), 0, Math.PI * 2); ctx.fill(); }
  }
  if (!b.bodies && last.length) {
    if (twoBox) {
      const countsBox = { 1: 0, 2: 0 };
      last.forEach(c => { countsBox[c] = (countsBox[c] || 0) + 1; });
      const idxIn = { 1: 0, 2: 0 };
      last.forEach((c, k) => {
        const j = idxIn[c]++;
        const n = countsBox[c];
        const bx = x0 + (c - 1) * cw + (cw - 0.8) / 2 + (j - (n - 1) / 2) * 5.2;
        const by = y0 + 5.3 + (b.clock > 0 ? Math.sin(b.clock * 6 + k * 2) * 0.5 : 0);
        ctx.fillStyle = PHOS; ctx.beginPath(); ctx.arc(F.x(bx), F.y(by), F.len(1.9), 0, Math.PI * 2); ctx.fill();
      });
    } else if (b.clock > 0) {
      const fl = chamberFlight(`${b.scope || ''}chamber:${f.id}`, b.clock, shakes, f);
      const centre = c => [x0 + (c - 1) * cw + (cw - 0.8) / 2, y0 + 4.5];
      last.forEach((c, k) => {
        const a = centre(fl.from[k] ?? c); const z = centre(c);
        const e = fl.u;
        const lift = Math.sin(e * Math.PI) * 5 * (fl.settled ? 0 : 1);
        const jx = fl.settled ? Math.sin(b.clock * 6 + k * 2) * 0.9 : 0; const jy = fl.settled ? Math.cos(b.clock * 7 + k) * 0.9 : 0;
        ctx.fillStyle = PHOS; ctx.beginPath();
        ctx.arc(F.x(a[0] + (z[0] - a[0]) * e + jx), F.y(a[1] + (z[1] - a[1]) * e - lift + jy), F.len(2.1), 0, Math.PI * 2); ctx.fill();
      });
    }
  }
  // Overall distribution across all shakes: how many times 0, 1, 2, 3, or 4 particles landed in the left box.
  const counts = Array.from({ length: p.particles + 1 }, () => 0);
  for (const s of shakes) counts[s.filter(c => c <= p.cells / 2).length]++;
  const hy1 = f.size.h - 6.5; const hh = f.size.h - top - 25;
  const bw = (f.size.w - 22) / counts.length;
  const mx = Math.max(1, ...counts);
  counts.forEach((n, i) => {
    ctx.fillStyle = i === p.particles ? WARM : PHOS;
    const hgt = (n / mx) * hh;
    const bx = 4 + i * bw;
    ctx.fillRect(F.x(bx), F.y(hy1) - F.len(hgt), F.len(bw - 1.4), F.len(hgt));
    say(ctx, String(n), F.x(bx + (bw - 1.4) / 2), F.y(hy1 - hgt - 2.0), F.size(2.0, 5.6), { align: 'center', weight: 700, color: n > 0 ? PLATE_COLORS.text : DIM });
    say(ctx, String(i), F.x(bx + (bw - 1.4) / 2), F.y(hy1 + 2.4), F.size(2.1, 5.8), { align: 'center', weight: 700, color: DUST });
  });
  say(ctx, `TOTAL SHAKES: ${shakes.length}`, F.x(2.5), F.y(top + 12.4), F.size(2.2, 5.8), { color: DUST });
  say(ctx, 'PARTICLES IN LEFT BOX (0–4)', F.x(f.size.w - 2.5), F.y(top + 12.4), F.size(1.9, 5.4), { color: DIM, align: 'right' });
}

function drawCompBars(ctx, F, b, bx, by, bw, bh, dH, TdS, { words = false, showNums = false } = {}) {
  const maxMag = Math.max(Math.abs(dH), Math.abs(TdS), 1) * 1.08;
  const zeroY = by + bh * 0.54;
  const scale = (bh * 0.50) / maxMag;
  ctx.strokeStyle = DIM;
  ctx.setLineDash([2, 2]);
  ctx.beginPath(); ctx.moveTo(F.x(bx), F.y(zeroY)); ctx.lineTo(F.x(bx + bw), F.y(zeroY)); ctx.stroke();
  ctx.setLineDash([]);
  const barW = Math.max(4, (bw - 6) / 2);
  const drawBar = (x, val, col, lbl) => {
    const h = Math.abs(val) * scale;
    const topY = val >= 0 ? zeroY - h : zeroY;
    ctx.fillStyle = col;
    ctx.fillRect(F.x(x), F.y(topY), F.len(barW), Math.max(2, F.len(h)));
    if (showNums) {
      const numY = val >= 0 ? topY - 2.1 : topY + h + 2.1;
      say(ctx, `${signedKJ(val)}`, F.x(x + barW / 2), F.y(numY), F.size(1.85, 5.4), { align: 'center', weight: 700, color: col });
    }
    say(ctx, lbl, F.x(x + barW / 2), F.y(by + bh + 2.4), F.size(1.85, 5.2), { align: 'center', color: DUST, weight: 600 });
  };
  drawBar(bx + 1.5, dH, AMBER, words ? 'HEAT' : 'ΔH');
  drawBar(bx + 3.5 + barW, TdS, PHOS, words ? 'ENTROPY' : 'TΔS');
}

function paintPlot(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const r = plotRead(state, f.id);
  const g = plotRead(state, f.id, true);
  const { top } = cupGeometry(f, b.lay);
  const totalW = f.size.w - 10;
  const px = 6; const pw = p.bars ? totalW * 0.55 : totalW; const py = top + 1.5; const ph = f.size.h - top - 11.5;
  const Tmin = p.Ts[0]; const Tmax = p.Ts[p.Ts.length - 1];
  const dGat = T => p.dH - (T * p.dS) / 1000;
  const lo = Math.min(dGat(Tmin), dGat(Tmax), 0); const hi = Math.max(dGat(Tmin), dGat(Tmax), 0);
  const span = Math.max(1e-6, hi - lo) * 1.1;
  const X = T => px + ((T - Tmin) / (Tmax - Tmin)) * pw;
  const Yv = v => py + ph - ((v - lo + (hi - lo) * 0.05) / span) * ph;
  ctx.strokeStyle = DIM;
  ctx.strokeRect(Math.round(F.x(px)) + 0.5, Math.round(F.y(py)) + 0.5, Math.round(F.len(pw)), Math.round(F.len(ph)));
  ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(F.x(px), F.y(Yv(0))); ctx.lineTo(F.x(px + pw), F.y(Yv(0))); ctx.stroke();
  ctx.setLineDash([]);
  say(ctx, '0', F.x(px - 1.2), F.y(Yv(0)), F.size(1.8, 5.2), { align: 'right', color: DUST });
  say(ctx, p.words ? 'NET' : 'ΔG', F.x(px + 1.4), F.y(py + 2.0), F.size(1.8, 5.2), { color: PHOS, weight: 700 });
  say(ctx, `${Tmin} K`, F.x(px), F.y(py + ph + 2.1), F.size(1.6, 4.8), { color: DIM });
  say(ctx, `${Tmax} K`, F.x(px + pw), F.y(py + ph + 2.1), F.size(1.6, 4.8), { align: 'right', color: DIM });
  ctx.strokeStyle = PHOS; ctx.lineWidth = Math.max(1.4, b.sc * 0.3);
  ctx.beginPath(); ctx.moveTo(F.x(X(Tmin)), F.y(Yv(dGat(Tmin)))); ctx.lineTo(F.x(X(Tmax)), F.y(Yv(dGat(Tmax)))); ctx.stroke(); ctx.lineWidth = 1;
  if (r.cross != null && r.cross > Tmin && r.cross < Tmax && !p.hideCrossing) {
    ctx.fillStyle = AMBER; ctx.fillRect(F.x(X(r.cross)) - 1, F.y(Yv(0)) - F.len(1.6), 3, F.len(3.2));
    say(ctx, `${Math.round(r.cross)} K`, F.x(X(r.cross)), F.y(Yv(0)) + F.len(3.4), F.size(2.1, 5.8), { align: 'center', color: AMBER });
  }
  const curX = X(g.T);
  const curY = Yv(dGat(g.T));
  ctx.strokeStyle = AMBER;
  ctx.beginPath(); ctx.moveTo(F.x(curX), F.y(py)); ctx.lineTo(F.x(curX), F.y(py + ph)); ctx.stroke();
  // Clean 2D marker dot directly on the line (no floating 3D sphere).
  ctx.fillStyle = dGat(g.T) < 0 ? PHOS : WARM;
  ctx.beginPath(); ctx.arc(F.x(curX), F.y(curY), Math.max(2.5, F.len(1.0)), 0, Math.PI * 2); ctx.fill();
  // Sliding temperature display anchored directly under the vertical yellow line!
  const slideX = Math.max(px + 4, Math.min(px + pw - 4, curX));
  say(ctx, `${Math.round(g.T)} K`, F.x(slideX), F.y(py + ph + 5.2), F.size(2.3, 6.0), { align: 'center', color: AMBER, weight: 700 });
  if (p.bars) {
    // Bars sit lower with their numbers right beside them and ONE label each (no duplicate labels).
    drawCompBars(ctx, F, b, px + pw + 3.5, py + 3.2, totalW - pw - 3.5, ph - 1.2, g.dH, g.TdS, { words: p.words, showNums: !p.hideTug });
  } else if (!p.hideTug) {
    // Below the sliding temperature label, so the two never share a line.
    const y = f.size.h - 1.7;
    say(ctx, p.words ? `HEAT ${signedKJ(r.dH)}   ENTROPY ${signedKJ(r.TdS)}` : `ΔH ${signedKJ(r.dH)}   TΔS ${signedKJ(r.TdS)}`, F.x(f.size.w / 2), F.y(y), F.size(2.1, 5.8), { color: DUST, align: 'center', maxW: F.len(f.size.w * 0.55) });
  }
  if (!p.hideDG) say(ctx, `${p.words ? 'NET' : 'ΔG'} ${signedKJ(r.dG)} kJ`, F.x(f.size.w - 2.5), F.y(f.size.h - 1.9), F.size(2.5, 6.2), { color: AMBER, weight: 700, align: 'right' });
}

function paintGibbsBars(ctx, f, state, b) {
  const F = frameOf(b);
  const { dH, dS, T } = f.props;
  const TdS = (T * dS) / 1000;
  const top = contentTopOf(f);
  drawCompBars(ctx, F, b, 5, top + 2, f.size.w - 10, f.size.h - top - 11, dH, TdS);
  say(ctx, `ΔH ${signedKJ(dH)} kJ   T = ${Math.round(T)} K`, F.x(f.size.w / 2), F.y(f.size.h - 3.2), F.size(2.1, 5.8), { align: 'center', color: DUST, maxW: F.len(f.size.w - 6) });
}

/** The energy ladder beside a warm sample: `LADDER_N` particles on `LADDER_RUNGS` evenly spaced rungs. */
export const LADDER_N = 12;
export const LADDER_RUNGS = 10;
/**
 * The rung each of the ladder's particles stands on at temperature `Tc` (°C): the shares follow the Boltzmann rule, p(n) ∝ e^(−n·ε/kT),
 * and particle `i` takes the rung where the running share passes (slot + ½) ÷ N. `turn` rotates the slots, so particles trade rungs while
 * the shares stay as the temperature says.
 *
 * DRAWN LARGER THAN LIFE, as the kit's motion is (`vigour`): from 10 °C to 90 °C kT grows by only 28 %, which would barely move a
 * dozen particles, so kT is taken as growing with `vigour` (about four times over that range). The direction and the rule are real:
 * a warmer sample spreads over more rungs.
 */
export function ladderRungs(Tc, turn = 0) {
  const x = 0.23 / vigour(Tc);
  const q = Math.exp(-x);
  const out = [];
  for (let i = 0; i < LADDER_N; i++) {
    const slot = (i * 5 + turn) % LADDER_N;
    const target = (slot + 0.5) / LADDER_N;
    // Geometric shares: the share at or below rung n is 1 − q^(n+1).
    let n = Math.ceil(Math.log(1 - target) / Math.log(q) - 1);
    n = Math.max(0, Math.min(LADDER_RUNGS - 1, n));
    out.push(n);
  }
  return out;
}

function paintWarm(ctx, f, state, b) {
  const F = frameOf(b);
  const r = warmRead(state, f.id);
  const { top } = cupGeometry(f, b.lay);
  const live = b.clock > 0;
  const shownT = glide(`${b.scope || ''}warm:${f.id}`, b.clock, f.props.Ts[0], r.T);
  // Left: the sample's particles in a box, moving faster as it warms.
  const bw = (f.size.w - 9) * 0.45; const bh = 13;
  ctx.fillStyle = '#100f0c';
  ctx.fillRect(F.x(3), F.y(top + 1), F.len(bw), F.len(bh));
  ctx.strokeStyle = STEEL;
  ctx.strokeRect(Math.round(F.x(3)) + 0.5, Math.round(F.y(top + 1)) + 0.5, Math.round(F.len(bw)), Math.round(F.len(bh)));
  const streak = F.len(0.8 + (r.T + 40) / 90 * 2.6);
  ctx.strokeStyle = PHOS; ctx.fillStyle = PHOS;
  const tri = u => { const m = ((u % 2) + 2) % 2; return m < 1 ? m : 2 - m; };
  const sp = speedAt(shownT);
  for (let i = 0; i < 6; i++) {
    // Live: each particle bounces about the box at a speed that goes as the square root of the kelvin temperature. Still: the streak.
    const x = live ? F.x(4.5 + (bw - 3) * tri(i * 0.37 + b.clock * 0.16 * sp * (0.8 + (i % 3) * 0.2))) : F.x(6 + i * ((bw - 6) / 5));
    const y = live ? F.y(top + 2.5 + (bh - 3) * tri(i * 0.53 + b.clock * 0.13 * sp * (0.9 + (i % 2) * 0.3))) : F.y(top + 3.2 + (i % 2) * 5.2);
    ctx.beginPath(); ctx.arc(x, y, Math.max(1.2, F.len(0.55)), 0, Math.PI * 2); ctx.fill();
    if (!live) { ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - streak, y + streak * 0.35); ctx.stroke(); ctx.globalAlpha = 1; }
  }
  // Right: the energy ladder. Each particle stands on a rung; they trade rungs, and the shares follow the temperature.
  const lx0 = 3 + bw + 3; const lx1 = f.size.w - 3;
  const ly0 = top + 1.2; const ly1 = top + bh + 0.6;
  const yOf = n => ly1 - (n / (LADDER_RUNGS - 1)) * (ly1 - ly0);
  ctx.strokeStyle = DIM; ctx.lineWidth = 1;
  for (let n = 0; n < LADDER_RUNGS; n++) { ctx.beginPath(); ctx.moveTo(F.x(lx0), F.y(yOf(n))); ctx.lineTo(F.x(lx1), F.y(yOf(n))); ctx.stroke(); }
  const HOP = 1.3;
  const turn = live ? Math.floor(b.clock / HOP) : 0;
  const k = live ? Math.min(1, ((b.clock / HOP) % 1) / 0.35) : 1;
  const now = ladderRungs(shownT, turn); const was = ladderRungs(shownT, Math.max(0, turn - 1));
  const per = new Map();
  now.forEach((n, i) => {
    const slot = per.get(n) || 0; per.set(n, slot + 1);
    const x = lx0 + 1.4 + slot * 1.9 + (i % 2) * 0.2;
    const kk = k * k * (3 - 2 * k);
    const y = yOf(was[i]) + (yOf(n) - yOf(was[i])) * kk;
    ctx.fillStyle = PHOS;
    ctx.beginPath(); ctx.arc(F.x(Math.min(x, lx1 - 0.8)), F.y(y) - F.len(0.6), Math.max(1.2, F.len(0.55)), 0, Math.PI * 2); ctx.fill();
  });
  say(ctx, `${Math.round(r.T)} °C`, F.x(3), F.y(top + 18.5), F.size(3, 7), { color: inkOf(r.T), weight: 700 });
  if (!f.props.hideS || state.recorder.rows.some(r => r.label === 'ΔS')) say(ctx, `ENTROPY GAINED ${fixed(r.dS, 1, true)} J/K`, F.x(f.size.w - 3), F.y(top + 18.5), F.size(2.4, 6), { color: AMBER, weight: 700, align: 'right', maxW: F.len(f.size.w - 20) });
}

/** The heating curve face: axes, dashed full guide, solid traced line up to burner position `u`, and readouts (rendered in both 2D and 3D!). */
function paintCurveFace(ctx, f, state, b) {
  const F = frameOf(b);
  const top = contentTopOf(f);
  const gx = 29; const gw = f.size.w - gx - 4; const gy = top + 1; const gh = f.size.h - top - curveFoot(f);
  const path = curvePath(f.props);
  const lo = Math.min(...path.list.map(q => Math.min(q.a, q.b)));
  const hi = Math.max(...path.list.map(q => Math.max(q.a, q.b)));
  const px = uu => F.x(gx + uu * gw);
  const py = T => gy + gh - ((T - lo) / Math.max(1, hi - lo)) * (gh - 2) - 1;
  const u = curveShown(f, b);
  const at = curveAt(path, u);

  // Axes
  ctx.strokeStyle = DUST; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(F.x(gx), F.y(gy)); ctx.lineTo(F.x(gx), F.y(gy + gh)); ctx.lineTo(F.x(gx + gw), F.y(gy + gh)); ctx.stroke();
  // Faint full heating curve guide
  ctx.strokeStyle = DIM; ctx.lineWidth = 1; ctx.setLineDash([2, 2]);
  ctx.beginPath();
  path.list.forEach((q, idx) => {
    if (idx === 0) ctx.moveTo(px(q.u0), F.y(py(q.a)));
    ctx.lineTo(px(q.u1), F.y(py(q.b)));
  });
  ctx.stroke();
  ctx.setLineDash([]);
  // Solid traced curve up to current heat added `u`
  ctx.strokeStyle = PHOS; ctx.lineWidth = Math.max(2, F.len(0.6));
  ctx.beginPath();
  let started = false;
  for (const q of path.list) {
    if (q.u0 > u) break;
    const endU = Math.min(u, q.u1);
    const k = q.u1 > q.u0 ? (endU - q.u0) / (q.u1 - q.u0) : 0;
    const endT = q.a + (q.b - q.a) * Math.max(0, Math.min(1, k));
    if (!started) { ctx.moveTo(px(q.u0), F.y(py(q.a))); started = true; }
    ctx.lineTo(px(endU), F.y(py(endT)));
  }
  ctx.stroke();
  ctx.lineWidth = 1;
  // Current point marker on the traced line
  ctx.fillStyle = AMBER;
  ctx.beginPath(); ctx.arc(px(u), F.y(py(at.T)), Math.max(2.5, F.len(1.1)), 0, Math.PI * 2); ctx.fill();

  say(ctx, `${f.props.m} g`, F.x(14), F.y(gy + 2.0), F.size(2.0, 5.8), { align: 'center', weight: 700, color: AMBER });
  say(ctx, 'T (°C)', F.x(gx + 1.4), F.y(gy + 1.8), F.size(1.85, 5.5), { color: DUST });
  say(ctx, `${Math.round(hi)}°`, F.x(gx - 1.0), F.y(py(hi)), F.size(1.65, 5.0), { align: 'right', color: DIM });
  if (lo < 0 && hi > 0) say(ctx, '0°', F.x(gx - 1.0), F.y(py(0)), F.size(1.65, 5.0), { align: 'right', color: DUST });
  if (lo < 100 && hi > 100) say(ctx, '100°', F.x(gx - 1.0), F.y(py(100)), F.size(1.65, 5.0), { align: 'right', color: DUST });
  say(ctx, `${Math.round(lo)}°`, F.x(gx - 1.0), F.y(py(lo)), F.size(1.65, 5.0), { align: 'right', color: DIM });
  say(ctx, path.rising ? 'HEAT ADDED (J) →' : 'HEAT REMOVED (J) →', F.x(gx + gw), F.y(gy + gh + 2.3), F.size(1.85, 5.6), { color: DUST, align: 'right' });
  if (!f.props.readout) return;
  const y = f.size.h - 2.6;
  say(ctx, `${Math.round(at.T)} °C`, F.x(3), F.y(y), F.size(2.7, 6.5), { color: inkOf(at.T), weight: 700 });
  if (f.props.readout === 'both') say(ctx, `HEAT ${path.rising ? 'ADDED' : 'REMOVED'} ${sig(u * path.total, 3).toLocaleString('en-US')} J`, F.x(f.size.w - 3), F.y(y), F.size(2.5, 6.2), { color: AMBER, weight: 700, align: 'right', maxW: F.len(f.size.w - 18) });
}

function paintPlaque(ctx, f, state, b) {
  const F = frameOf(b);
  const bars = f.props.bars;
  const textW = bars ? f.size.w * 0.56 : f.size.w - 4;
  (f.props.lines || []).forEach((line, i) => say(ctx, line, F.x(2.2), F.y(8.4 + i * 3.8), F.size(2.7, 6.5), { color: DUST, maxW: F.len(textW) }));
  if (bars) {
    const TdS = (bars.T * bars.dS) / 1000;
    drawCompBars(ctx, F, b, f.size.w * 0.6, 7.5, f.size.w * 0.36, f.size.h - 12, bars.dH, TdS);
  }
}

function paintMarker(ctx, f, state, b) {
  const F = frameOf(b);
  const v = markerRead(state, f.id);
  const shown = f.props.unit ? `${v} ${f.props.unit}` : String(v);
  say(ctx, shown, F.x(f.size.w - 3), F.y(f.size.h - 3.4), F.size(4.2, 9), { align: 'right', weight: 700, color: AMBER });
}

function paintSelector(ctx, f, state, b) {
  const F = frameOf(b);
  const i = Math.round(f.dials.value.value) - 1;
  if (f.props.list) {
    // Every option stands on the card in a clean vertical column; the one the dial points at is lit.
    const noDial = f.props?.hidden?.includes('value');
    const y0 = noDial ? 8.8 : 15.0;
    const step = 3.9;
    const fontSize = Math.min(F.size(2.75, 8), Math.max(7, F.len(step * 0.78)));
    let row = 0;
    f.props.options.forEach((o, k) => {
      if (!o.trim()) return;
      const prefix = k === i ? '▸ ' : '  ';
      say(ctx, prefix + o, F.x(2.4), F.y(y0 + row * step), fontSize, { align: 'left', weight: k === i ? 700 : 500, color: k === i ? AMBER : '#c8c0b4', maxW: F.len(f.size.w - 4.8) });
      row++;
    });
    return;
  }
  // When `table2d.js` already renders the dial's labels as ticks (and `Set to <shown>` above the track),
  // avoid painting a duplicate oversized amber label on top of the ticks.
  if (f.dials?.value?.labels?.some(l => String(l ?? '').trim())) return;
  say(ctx, f.props.options[i] ?? '', F.x(f.size.w - 3), F.y(f.size.h - 3.4), F.size(2.8, 7.5), { align: 'right', weight: 700, color: AMBER, maxW: F.len(f.size.w - 6) });
}

export function paintFixture(ctx, f, state, b) {
  if (f.kind === 'cup') paintCup(ctx, f, state, b);
  else if (f.kind === 'shelves') paintShelves(ctx, f, state, b);
  else if (f.kind === 'well') paintWell(ctx, f, state, b);
  else if (f.kind === 'ledger') paintLedger(ctx, f, state, b);
  else if (f.kind === 'stack') paintStack(ctx, f, state, b);
  else if (f.kind === 'cells') paintCells(ctx, f, state, b);
  else if (f.kind === 'chamber') paintChamber(ctx, f, state, b);
  else if (f.kind === 'plot') paintPlot(ctx, f, state, b);
  else if (f.kind === 'gibbsbars') paintGibbsBars(ctx, f, state, b);
  else if (f.kind === 'warm') paintWarm(ctx, f, state, b);
  else if (f.kind === 'curve') paintCurveFace(ctx, f, state, b);
  else if (f.kind === 'lattice') paintLatticeFace(ctx, f, state, b);
  else if (f.kind === 'lead') paintLeadFace(ctx, f, state, b);
  else if (f.kind === 'plaque') paintPlaque(ctx, f, state, b);
  else if (f.kind === 'marker') paintMarker(ctx, f, state, b);
  else if (f.kind === 'selector') paintSelector(ctx, f, state, b);
}

void whereIs; void occupiedCells; void LID_LOSS; void PHOS;
