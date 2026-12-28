/**
 * kits/cell-ledger.js — Kettle-style inline half-reaction equation board and electron tally, registered on the cell kit (`cell-registry.js`).
 *
 *   LEDGER  draws the actual half-reaction equation (Reactants → Products) with inline clickable + / − coefficient steppers
 *           (matching Kettle's `eqboard`, NO dials!). Under the equation, a live table counts each atom and total charge on
 *           both sides (Reactants vs Products). In multiplier mode (`mult`), an inline + / − stepper in front of the reaction
 *           scales the whole half-reaction.
 *   TALLY   displays total "Electrons emitted" and "Electrons absorbed" across the watched half-reaction cards.
 *
 * A THIN WRAPPER over `engine/celldata-q1.js`: a painter prints what the planners compute and never decides.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './cell-registry.js';
import { frameOf } from './matter-draw.js';
import { fixtureLayout } from '../layout.js';
import { SPECIES, rowsFor, scaleHalf, sideText } from '../../engine/celldata-q1.js';
import { put } from './cell-board.js';
import './cell-ledger-tour.js';

const AMBER = PLATE_COLORS.amber;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const TEXT = PLATE_COLORS.text;
const OK_GREEN = '#8bd478';

const val = (f, name) => Math.round(f.dials?.[name]?.value ?? 0);

/** The half a ledger card now holds: its fixed species, the multiplier, and the terms its inline steppers have added. */
export function halfOf(f) {
  const p = f.props;
  const k = p.mult ? Math.max(1, val(f, 'k')) : 1;
  const half = scaleHalf(p.base, k);
  for (const c of p.free || []) {
    const n = val(f, c.dial);
    if (!n) continue;
    if (c.kind === 'e') half[c.side === 'left' ? 'eLeft' : 'eRight'] += n;
    else half[c.side][c.species] = (half[c.side][c.species] || 0) + n;
  }
  return half;
}

/** The rows a card prints now: `[{ label, left, right }]` for the card's own row labels. */
export function ledgerRead(state, fid) {
  const f = state.fixtures[fid];
  const half = halfOf(f);
  const rows = f.props.rows ? rowsFor(half, f.props.rows) : [];
  return { f, half, rows, leftText: sideText(half.left, half.eLeft), rightText: sideText(half.right, half.eRight) };
}

/** The electrons the watched cards emit and absorb, as they now stand. */
export function tallyRead(state, fid) {
  const f = state.fixtures[fid];
  let g = 0; let t = 0;
  for (const id of f.props.cards) {
    const fx = state.fixtures[id];
    if (!fx) continue;
    const h = halfOf(fx);
    g += h.eRight;
    t += h.eLeft;
  }
  return { f, given: g, taken: t };
}

/* ------------------------------------------------------------------ inline equation layout */

/** Build the ordered tokens of the reaction line (`Reactants → Products`) with inline +/- stepper boxes. */
function ledgerCells(f) {
  const p = f.props;
  const hasFree = (p.free || []).length > 0;
  const hasMult = Boolean(p.mult);
  const cy = hasFree || hasMult ? 16.4 : 11.2;
  const tokens = [];

  if (hasMult) {
    const k = Math.max(1, val(f, 'k'));
    const h = halfOf(f);
    const boxW = 5.6;
    const eqText = `${sideText(h.left, h.eLeft)}  →  ${sideText(h.right, h.eRight)}`;
    const btnH = 3.8;
    const digH = 4.6;
    const bx = 3.6 + boxW / 2;
    const eqX0 = 3.6 + boxW + 4.4;
    const eqW = Math.max(20, f.size.w - eqX0 - 3.0);
    // Keep the multiplier stepper pinned at a fixed x so repeated clicks on + / − never shift the button.
    const items = [
      {
        kind: 'stepper', dial: 'k', n: k, text: '×',
        x: 3.6, w: boxW + 3.6, bx, bw: boxW, digH, btnH,
        plusY: cy - digH / 2 - btnH / 2 - 0.55,
        minusY: cy + digH / 2 + btnH / 2 + 0.55,
        fx: 3.6 + boxW + 1.0, fw: 2.6
      },
      { kind: 'eq', text: eqText, x: eqX0, w: eqW, cx: eqX0 + eqW / 2 }
    ];
    const scale = Math.min(1, eqW / Math.max(1, eqText.length * 1.95));
    return { cy, scale, arrowX: eqX0 + eqW / 2, items, hasSteppers: true };
  }
    const pushSide = (sideName, fixedObj, fixedE) => {
      let first = true;
      const pushPlus = () => { if (!first) tokens.push({ kind: 'op', text: '+', rawW: 3.0 }); first = false; };
      for (const [sp, count] of Object.entries(fixedObj || {})) {
        if (!count) continue;
        pushPlus();
        const label = `${count > 1 ? `${count} ` : ''}${SPECIES[sp].text}`;
        tokens.push({ kind: 'fixed', text: label, rawW: Math.max(4.6, label.length * 2.15) });
      }
      if (fixedE > 0) {
        pushPlus();
        const label = `${fixedE > 1 ? `${fixedE} ` : ''}e⁻`;
        tokens.push({ kind: 'fixed', text: label, rawW: Math.max(4.4, label.length * 2.15) });
      }
      for (const c of (p.free || []).filter(q => q.side === sideName)) {
        pushPlus();
        const label = c.kind === 'e' ? 'e⁻' : SPECIES[c.species].text;
        const n = val(f, c.dial);
        const boxW = 5.2;
        const formW = Math.max(3.8, label.length * 2.05);
        tokens.push({ kind: 'stepper', dial: c.dial, n, text: label, boxW, gap: 0.85, formW, rawW: boxW + 0.85 + formW });
      }
    };
    pushSide('left', p.base.left, p.base.eLeft || 0);
    tokens.push({ kind: 'arrow', text: '→', rawW: 5.0 });
    pushSide('right', p.base.right, p.base.eRight || 0);

  const gapX = 1.0;
  const totalRaw = tokens.reduce((sum, t) => sum + t.rawW, 0) + Math.max(0, tokens.length - 1) * gapX;
  const availW = f.size.w - 5.2;
  const scale = Math.min(1, availW / Math.max(1, totalRaw));
  const totalW = totalRaw * scale;
  let x = (f.size.w - totalW) / 2;
  const items = [];
  let arrowX = f.size.w / 2;
  const btnH = 3.8;
  const digH = 4.6;

  tokens.forEach((t, idx) => {
    const w = t.rawW * scale;
    if (t.kind === 'arrow') arrowX = x + w / 2;
    if (t.kind === 'stepper') {
      const bw = Math.max(4.2, t.boxW * scale);
      const gap = t.gap * scale;
      const fw = t.formW * scale;
      const bx = x + bw / 2;
      items.push({
        ...t, x, w, bx, bw, digH, btnH,
        plusY: cy - digH / 2 - btnH / 2 - 0.55,
        minusY: cy + digH / 2 + btnH / 2 + 0.55,
        fx: x + bw + gap, fw
      });
    } else {
      items.push({ ...t, x, w, cx: x + w / 2 });
    }
    x += w + (idx < tokens.length - 1 ? gapX * scale : 0);
  });

  return { cy, scale, arrowX, items, hasSteppers: hasFree || hasMult };
}

function ledgerHotspots(f) {
  const { box } = fixtureLayout(f);
  const { items } = ledgerCells(f);
  const out = [];
  for (const it of items) {
    if (it.kind !== 'stepper') continue;
    const dial = f.dials[it.dial];
    if (!dial) continue;
    const cur = val(f, it.dial);
    if (cur < dial.max) {
      out.push({
        id: `${f.id}:${it.dial}+`,
        x: box.x0 + it.bx,
        y: box.y0 + it.plusY,
        r: 2.5,
        action: { setDial: { fixture: f.id, dial: it.dial, value: cur + 1 } }
      });
    }
    if (cur > dial.min) {
      out.push({
        id: `${f.id}:${it.dial}-`,
        x: box.x0 + it.bx,
        y: box.y0 + it.minusY,
        r: 2.5,
        action: { setDial: { fixture: f.id, dial: it.dial, value: cur - 1 } }
      });
    }
  }
  return out;
}

function paintLedger(ctx, f, state, b) {
  const F = frameOf(b);
  const r = ledgerRead(state, f.id);
  const { cy, scale, arrowX, items, hasSteppers } = ledgerCells(f);
  const w = f.size.w;
  const fontSize = F.size(Math.min(3.8, 3.8 * scale), 8.2);

  // Subtle side headers above the equation (Reactants / Products)
  if (!f.props.mult) {
    const headY = hasSteppers ? 6.4 : 5.8;
    put(ctx, 'Reactants', F.x(Math.max(14, arrowX - 4)), F.y(headY), F.size(2.0, 6.2), { align: 'right', color: DIM, weight: 700 });
    put(ctx, 'Products', F.x(Math.min(w - 14, arrowX + 4)), F.y(headY), F.size(2.0, 6.2), { align: 'left', color: DIM, weight: 700 });
  }

  for (const it of items) {
    if (it.kind === 'arrow') {
      put(ctx, '→', F.x(it.cx), F.y(cy), fontSize * 1.05, { align: 'center', color: AMBER, weight: 700 });
    } else if (it.kind === 'op') {
      put(ctx, '+', F.x(it.cx), F.y(cy), fontSize * 0.9, { align: 'center', color: DUST, weight: 700 });
    } else if (it.kind === 'fixed' || it.kind === 'eq') {
      put(ctx, it.text, F.x(it.cx), F.y(cy), fontSize, { align: 'center', color: '#f5ede0', weight: 700, maxW: F.len(it.w + 1.2) });
    } else if (it.kind === 'stepper') {
      const dial = f.dials[it.dial];
      const canPlus = dial && it.n < dial.max;
      const canMinus = dial && it.n > dial.min;
      const drawBtn = (yc, sym, enabled) => {
        const x0 = F.x(it.bx - it.bw / 2);
        const y0 = F.y(yc - it.btnH / 2);
        const bw = F.len(it.bw);
        const bh = F.len(it.btnH);
        ctx.fillStyle = enabled ? '#262119' : '#14120f';
        ctx.fillRect(x0, y0, bw, bh);
        ctx.strokeStyle = enabled ? AMBER : '#34302a';
        ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(x0) + 0.5, Math.round(y0) + 0.5, Math.round(bw), Math.round(bh));
        put(ctx, sym, F.x(it.bx), F.y(yc), F.size(2.7, 7.2), { align: 'center', color: enabled ? AMBER : DIM, weight: 700 });
      };
      drawBtn(it.plusY, '+', canPlus);
      // Digit box
      const dx0 = F.x(it.bx - it.bw / 2);
      const dy0 = F.y(cy - it.digH / 2);
      ctx.fillStyle = '#0e0d0a';
      ctx.fillRect(dx0, dy0, F.len(it.bw), F.len(it.digH));
      ctx.strokeStyle = it.n > 0 ? AMBER : DUST;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(Math.round(dx0) + 0.5, Math.round(dy0) + 0.5, Math.round(F.len(it.bw)), Math.round(F.len(it.digH)));
      put(ctx, String(it.n), F.x(it.bx), F.y(cy), F.size(3.3, 8.2), { align: 'center', color: it.n > 0 ? AMBER : '#c8c0b4', weight: 700 });
      drawBtn(it.minusY, '−', canMinus);
      // Formula beside the digit box
      put(ctx, it.text, F.x(it.fx), F.y(cy), fontSize, { align: 'left', color: it.n === 0 && !f.props.mult ? '#968d80' : '#f5ede0', weight: 700, maxW: F.len(it.fw + 1.0) });
    }
  }

  // Optional note strip (e.g. showing acid baseline when converting to base)
  let nextY = hasSteppers ? 27.6 : 18.6;
  if (f.props.note) {
    put(ctx, f.props.note, F.x(w / 2), F.y(nextY), F.size(2.2, 6.6), { align: 'center', color: DUST, weight: 600, maxW: F.len(w - 6) });
    nextY += 4.2;
  }

  // Atom and charge balance ledger below the equation
  if (!r.rows.length) return;
  const y0 = nextY + 1.8;
  ctx.strokeStyle = STEEL;
  ctx.beginPath();
  ctx.moveTo(F.x(3), F.y(y0 - 2.0));
  ctx.lineTo(F.x(w - 3), F.y(y0 - 2.0));
  ctx.stroke();

  put(ctx, 'Count', F.x(4), F.y(y0), F.size(2.3, 6.6), { align: 'left', color: DUST, weight: 700 });
  put(ctx, 'Reactants', F.x(w * 0.60), F.y(y0), F.size(2.3, 6.6), { align: 'right', color: DUST, weight: 700 });
  put(ctx, 'Products', F.x(w - 4), F.y(y0), F.size(2.3, 6.6), { align: 'right', color: DUST, weight: 700 });

  r.rows.forEach((row, i) => {
    const y = y0 + 4.0 + i * 3.8;
    const eq = row.left === row.right;
    const lbl = row.label === 'charge' ? 'Charge' : row.label;
    const fmtVal = v => (row.label === 'charge' ? (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : '0') : String(v));
    put(ctx, lbl, F.x(4), F.y(y), F.size(2.8, 7.8), { align: 'left', color: '#e6dfd4', weight: 700 });
    put(ctx, fmtVal(row.left), F.x(w * 0.60), F.y(y), F.size(3.1, 8.4), { align: 'right', color: eq ? OK_GREEN : AMBER, weight: 700 });
    put(ctx, fmtVal(row.right), F.x(w - 4), F.y(y), F.size(3.1, 8.4), { align: 'right', color: eq ? OK_GREEN : AMBER, weight: 700 });
  });
}

function paintTally(ctx, f, state, b) {
  const F = frameOf(b);
  const r = tallyRead(state, f.id);
  const w = f.size.w;
  const match = r.given === r.taken && r.given > 0;
  put(ctx, 'Electrons emitted', F.x(3.5), F.y(5.8), F.size(2.7, 7.6), { align: 'left', color: '#e6dfd4', weight: 700 });
  put(ctx, String(r.given), F.x(w - 3.5), F.y(5.8), F.size(4.0, 10.5), { align: 'right', color: match ? OK_GREEN : AMBER, weight: 700 });
  put(ctx, 'Electrons absorbed', F.x(3.5), F.y(11.4), F.size(2.7, 7.6), { align: 'left', color: '#e6dfd4', weight: 700 });
  put(ctx, String(r.taken), F.x(w - 3.5), F.y(11.4), F.size(4.0, 10.5), { align: 'right', color: match ? OK_GREEN : AMBER, weight: 700 });
}

registerFixture('cellledger', { paint: paintLedger, hotspots: ledgerHotspots });
registerFixture('celltally', { paint: paintTally });

/**
 * A Kettle-style half-reaction equation board (inline + / − steppers, zero dials!).
 * `base`: `{ left, right, eLeft, eRight }` fixed species.
 * `free`: adjustable species `[{ dial, kind: 'e' | 'sp', species?, side: 'left' | 'right', max, start? }]`.
 * `mult`: optional max integer multiplier for scaling the whole half-reaction.
 * `rows`: element symbols and 'charge' to count below the equation.
 */
export function ledgerFixture(id, at, { title, base, free = [], mult = null, rows = null, w = 84, note = null } = {}) {
  const dials = {};
  for (const c of free) {
    const name = c.kind === 'e' ? 'Electrons' : SPECIES[c.species].text;
    dials[c.dial] = { min: 0, max: c.max, step: 1, value: c.start ?? 0, label: `${name} on the ${c.side}` };
  }
  if (mult) dials.k = { min: 1, max: mult, step: 1, value: 1, label: 'Reaction multiplier' };
  const hasSteppers = free.length > 0 || Boolean(mult);
  const topH = hasSteppers ? 28.4 : 19.6;
  const noteH = note ? 4.2 : 0;
  const rowsH = rows && rows.length ? 4.2 + 3.8 * rows.length + 2.4 : 0;
  const h = Math.round((topH + noteH + rowsH + 2.2) * 10) / 10;
  return {
    id, kind: 'cellledger', label: title, at: { ...at }, size: { w, h }, noRun: true, dials,
    props: { backdrop: true, base, free, mult: Boolean(mult), rows, note, hidden: Object.keys(dials) }
  };
}

/** The electron tally for the watched half-reaction cards. */
export const tallyFixture = (id, at, cards, { w = 54 } = {}) => ({
  id, kind: 'celltally', label: 'Electron balance', at: { ...at }, size: { w, h: 16 }, noRun: true, dials: {}, props: { backdrop: true, cards }
});
