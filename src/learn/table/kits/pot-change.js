/**
 * kits/pot-change.js — the instruments and pieces of Kettle's q3-change (Physical or Chemical): the change pot, its balance, its lamps
 * and the sample jar, registered on the pot kit (`pot-registry.js`).
 *
 * THE CHANGE POT (fixture `changepot`): a seat for a sample jar (or one change fixed on the pot), a Lid dial (Open or Sealed) where a
 * stage uses it, an amount dial where a stage uses it, a key, a 3D reaction chamber showing the molecules colliding and reacting in real
 * time (with fire, bubbling, or vapor where appropriate), and a before/after molecular slate.
 * THE BALANCE (fixture `potscale`): weighs the contents of the vessel before and after the run.
 * THE LAMPS (fixture `evidence`): gas given off, new color, solid forms, temperature change. They light after a run, only from what
 * the planner says the vessel did, and a lamp never says what kind of change it was.
 * THE SAMPLE JAR (piece `cjar`): holds one change to try; a jar may keep what it holds off its face (Sample A).
 *
 * A THIN WRAPPER over `engine/reactdata-change.js`; it authors nothing.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { addTourText } from '../tour.js';
import { addTourDemo, stageDemo } from '../tour-demo.js';
import { registerFixture, registerPiece } from './pot-registry.js';
import { frameOf, say, slab } from './pot-draw.js';
import { seatedIn, dialAt } from './pot-read.js';
import { contentTop } from './heat-draw.js';
import { planChange, CASES } from '../../engine/reactdata-change.js';
import { pretty } from '../../engine/reactdata.js';
import { vesselDress } from './vessel-dress.js';
import { buildLabContainer3d } from './pot-props3d.js';
import { pourable, pourBusy } from './pour-show.js';
import { molecule } from '../../engine/molecules3d.js';
import { regroupScene, paintRegroup, playClock } from './regroup-flat.js';

const AMBER = PLATE_COLORS.amber;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;

export { planChange, CASES };

/* ------------------------------------------------------------------
   READING
   ------------------------------------------------------------------ */

/**
 * What a change pot reads: which change stands in it, the lid, the amount, the planner's answer, and whether the key has been
 * pressed for exactly this set-up (a different jar, lid or amount is a new set-up).
 */
export function changeRead(state, fid) {
  const f = state.fixtures[fid];
  const p = f.props;
  const jar = p.seat ? seatedIn(state, p.seat) : null;
  const caseId = p.caseId || jar?.props?.case || null;
  const sealed = p.lidDial ? dialAt(state, fid, 'lid') === 2 : p.lid === 'sealed';
  const scale = p.amounts ? p.amounts.scales[dialAt(state, fid, 'amount') - 1] : 1;
  const plan = caseId ? planChange(caseId, { sealed, scale }) : null;
  const sig = `${fid}|${caseId}|${sealed ? 1 : 0}|${scale}`;
  const ran = Boolean(plan) && state.recorder.rows.some(r => r.label === sig);
  return { f, jar, caseId, sealed, scale, plan, sig, ran, unit: p.unit ?? plan?.unit ?? 0.25 };
}

/** What the balance beside a pot reads: the pot's whole contents before the key and after it. */
export function scaleRead(state, fid) {
  const f = state.fixtures[fid];
  const r = changeRead(state, f.props.of);
  return { f, pot: r, has: Boolean(r.plan), before: r.plan?.massBefore ?? null, after: r.ran ? r.plan.massAfter : null };
}

/** What the lamps beside a pot show: nothing before the key, and after it the four lamps the planner lights. */
export function lampsRead(state, fid) {
  const f = state.fixtures[fid];
  const r = changeRead(state, f.props.of);
  return { f, pot: r, ran: r.ran, lamps: r.ran ? r.plan.lamps : null };
}

/* ------------------------------------------------------------------
   MOLECULAR SHAPES (2D SLATE + 3D CHAMBER)
   ------------------------------------------------------------------ */

const ATOM_INK = {
  H: '#ebe5d8',
  O: '#c84b31',
  C: '#58534c',
  Fe: '#9aa4ae',
  Mg: '#cfd6dc',
  Na: '#b8b09c',
  Cl: '#78a142'
};

const ATOM_RAD = {
  H: 0.48,
  O: 0.78,
  C: 0.82,
  Fe: 0.98,
  Mg: 0.96,
  Na: 0.95,
  Cl: 0.92
};

/** 3D/2D atom offsets for each species in `reactdata-change.js` (units of ~1 atom radius). */
const MOL_SHAPE = {
  H2O: [
    { el: 'O', x: 0, y: -0.22, z: 0 },
    { el: 'H', x: -0.78, y: 0.42, z: 0.12 },
    { el: 'H', x: 0.78, y: 0.42, z: -0.12 }
  ],
  O2: [
    { el: 'O', x: -0.62, y: 0, z: 0 },
    { el: 'O', x: 0.62, y: 0, z: 0 }
  ],
  CO2: [
    { el: 'C', x: 0, y: 0, z: 0 },
    { el: 'O', x: -1.32, y: 0, z: 0 },
    { el: 'O', x: 1.32, y: 0, z: 0 }
  ],
  Fe: [{ el: 'Fe', x: 0, y: 0, z: 0 }],
  Mg: [{ el: 'Mg', x: 0, y: 0, z: 0 }],
  C: [{ el: 'C', x: 0, y: 0, z: 0 }],
  Fe2O3: [
    { el: 'Fe', x: -0.82, y: 0.15, z: 0.15 },
    { el: 'Fe', x: 0.82, y: 0.15, z: -0.15 },
    { el: 'O', x: 0, y: -0.72, z: 0 },
    { el: 'O', x: -1.42, y: -0.58, z: -0.15 },
    { el: 'O', x: 1.42, y: -0.58, z: 0.15 }
  ],
  MgO: [
    { el: 'Mg', x: -0.68, y: 0, z: 0 },
    { el: 'O', x: 0.68, y: 0, z: 0 }
  ],
  C12H22O11: [
    // Recognizable hexagonal sugar ring (C/O ring with peripheral O/H groups)
    { el: 'C', x: -1.1, y: -0.65, z: 0.15 },
    { el: 'C', x: 0, y: -1.15, z: -0.15 },
    { el: 'C', x: 1.1, y: -0.65, z: 0.15 },
    { el: 'C', x: 1.1, y: 0.65, z: -0.15 },
    { el: 'C', x: 0, y: 1.15, z: 0.15 },
    { el: 'O', x: -1.1, y: 0.65, z: -0.15 },
    { el: 'O', x: 2.05, y: 0, z: 0 },
    { el: 'H', x: -1.85, y: -1.1, z: 0.25 },
    { el: 'H', x: 0, y: -1.95, z: -0.25 },
    { el: 'H', x: 1.85, y: 1.1, z: -0.25 },
    { el: 'H', x: 0, y: 1.95, z: 0.25 }
  ],
  C6H10O5: [
    // Cellulose monomer ring (tan-tinted carbon/oxygen ring with hydrogens)
    { el: 'C', x: -1.0, y: -0.55, z: 0.12 },
    { el: 'C', x: 0, y: -1.05, z: -0.12 },
    { el: 'C', x: 1.0, y: -0.55, z: 0.12 },
    { el: 'C', x: 1.0, y: 0.55, z: -0.12 },
    { el: 'C', x: 0, y: 1.05, z: 0.12 },
    { el: 'O', x: -1.0, y: 0.55, z: -0.12 },
    { el: 'H', x: 1.75, y: -0.95, z: 0.2 },
    { el: 'H', x: 0, y: 1.8, z: 0.2 }
  ],
  'Na+': [{ el: 'Na', x: 0, y: 0, z: 0 }],
  'Cl-': [{ el: 'Cl', x: 0, y: 0, z: 0 }]
};

const shapeFor = f => MOL_SHAPE[f] || [{ el: 'C', x: 0, y: 0, z: 0 }];

const CHARGE = { '+': '⁺', '-': '⁻' };
/** A formula as the window prints it: true subscripts, and an ion's charge. */
const label = f => (f.endsWith('+') || f.endsWith('-') ? `${pretty(f.slice(0, -1))}${CHARGE[f.slice(-1)]}` : pretty(f));

const SAMPLE_INK = { ice: '#e8e4dc', sugarwater: '#d8d2c4', saltwater: '#d8d2c4', dryice: '#eeeae0', sugarheat: '#d8d2c4', wool: '#9aa0a6', magnesium: '#b8bcc0', wood: '#b89868' };

/* ------------------------------------------------------------------
   THE SAMPLE JAR
   ------------------------------------------------------------------ */

export const CJAR_RECT = Object.freeze({ hw: 8.5, hh: 6.6 });

/** A sample jar holding change `caseId`. `shown` is the amount line printed on it (omit for none). */
export const cjar = (id, name, at, caseId, { shown = null } = {}, extra = {}) => ({
  id, kind: 'cjar', label: name, at, props: { case: caseId, ...(shown ? { shown } : {}) }, ...extra
});

function paintCjar(ctx, p, state, o) {
  const box = slab(ctx, o, CJAR_RECT, '#1d1a16');
  const sc = o.sc;
  const bx = o.x - 3.4 * sc; const by = box.y0 + 1.6 * sc; const bw = 6.8 * sc; const bh = 4.4 * sc;
  ctx.strokeStyle = DUST; ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(bx) + 0.5, Math.round(by) + 0.5, Math.round(bw), Math.round(bh));
  ctx.fillStyle = SAMPLE_INK[p.props.case] || '#b8afa0'; ctx.globalAlpha = 0.65;
  ctx.fillRect(bx + 1, by + bh * 0.35, bw - 2, bh * 0.65 - 1); ctx.globalAlpha = 1;
  ctx.fillStyle = STEEL; ctx.fillRect(bx - 0.4 * sc, by - 0.9 * sc, bw + 0.8 * sc, 0.9 * sc);
  const size = Math.max(6.2, 1.95 * sc);
  let y = box.y0 + box.h - 5.1 * sc;
  say(ctx, p.label, o.x, y, size, { align: 'center', weight: 700, maxW: box.w - 1.4 * sc });
  y += 2.5 * sc;
  if (p.props.shown) say(ctx, p.props.shown, o.x, y, Math.max(5.8, 1.8 * sc), { align: 'center', color: AMBER, weight: 700, maxW: box.w - 1.4 * sc });
}

registerPiece('cjar', {
  kind: { r: 7, rect: CJAR_RECT, nojoin: true },
  paint: paintCjar,
  // Every sample is a solid (the water for sugar and salt is poured from a bottle of its own): the jar holds it as a powder or pieces.
  piece3d: (p, state, c) => pourable(buildLabContainer3d(c, {
    shape: 'jar',
    fillKind: 'powder',
    fillColor: SAMPLE_INK[p.props.case] || '#b8afa0',
    fillAlpha: 0.68,
    fillLevel: 0.58,
    title: p.label,
    accent: p.props.shown || ''
  }), p.id),
  faceKey: p => `cjar|${p.label}|${p.props.shown ?? ''}`,
  printed: p => String(p.label)
});

/* ------------------------------------------------------------------
   THE CHANGE POT
   ------------------------------------------------------------------ */

const SEAT = { w: 18, h: 13 };
const WINDOW_H = 24;

/**
 * The change pot. `caseId` fixes the change on the pot (no seat); otherwise `seat` gives a seat for a sample jar. `lid` is `'open'` or
 * `'sealed'` for a fixed lid, or `'dial'` for a Lid dial. `amounts` is `{ label, list: [grams...], scales: [...] }` for an amount dial.
 * `unit` is the moles one unit stands for (the change's own when omitted). Returns the fixture, its seat slot and its size.
 */
export function changePotFixture(id, at, o = {}) {
  const { caseId = null, seat = !caseId, lid = 'open', lidStart = 1, amounts = null, unit = null, hideAir = false, title = 'Reaction vessel', runLabel = 'Run', w = 76 } = o;
  const dials = {};
  const lidDial = lid === 'dial';
  if (lidDial) dials.lid = { min: 1, max: 2, step: 1, value: lidStart, label: 'Lid', labels: ['Open', 'Sealed'] };
  if (amounts) dials.amount = { min: 1, max: amounts.list.length, step: 1, value: 1, label: amounts.label, labels: amounts.list.map(g => `${g} g`) };
  const nd = Object.keys(dials).length;
  const rowPitch = 8.8;
  const top = nd ? 9.6 + (nd - 1) * rowPitch + 6.4 : contentTop(0);
  const seatH = seat ? 16.8 : 11.8;
  const winH = seat ? WINDOW_H : 17.0;
  const h = Math.round((top + seatH + winH + 6.0) * 10) / 10;
  const x0 = at.x - w / 2;
  const y0 = at.y - h / 2;
  const slots = [];
  let seatId = null;
  if (seat) {
    seatId = `${id}.in`;
    slots.push({ id: seatId, label: ' ', at: { x: x0 + 11, y: y0 + top + 9.0 }, size: { ...SEAT } });
  }
  const grab = {};
  for (const k of Object.keys(dials)) grab[k] = 3.4;
  return {
    fixture: {
      id, kind: 'changepot', label: title, at: { ...at }, size: { w, h }, dials, runLabel,
      props: {
        backdrop: true, live: true, seat: seatId, caseId, lid, lidDial, hideAir,
        amounts: amounts ? { ...amounts } : null, unit,
        ...(nd ? { rowPitch, grab, tickLabels: true, dialIndent: 5.5 } : {}),
        ctop: Math.round(top * 10) / 10,
        seatH: Math.round(seatH * 10) / 10,
        panelTop: Math.round((top + seatH) * 10) / 10
      }
    },
    slots, seatSlot: seatId, size: { w, h }
  };
}

const STATE_WORD = { s: 'solid', l: 'liquid', g: 'gas', aq: 'in water' };
const PLAIN_NAME = {
  H2O: 'Water', O2: 'Oxygen', CO2: 'Carbon dioxide', Fe: 'Iron', Fe2O3: 'Iron oxide',
  C12H22O11: 'Sugar', C: 'Carbon', Mg: 'Magnesium', MgO: 'Magnesium oxide',
  C6H10O5: 'Wood', NaCl: 'Salt', 'Na+': 'Na⁺ ion', 'Cl-': 'Cl⁻ ion'
};

/** Paint one multi-atom molecule cluster on the 2D slate. */
function paintMolecule(ctx, F, formula, cx, cy, scale, dim) {
  const atoms = shapeFor(formula);
  const isBig = atoms.length > 5;
  const u = isBig ? scale * 0.72 : scale;
  // Subtle bond lines between nearby atoms so molecules read as bonded units
  if (atoms.length > 1) {
    ctx.strokeStyle = dim ? '#3a3630' : '#7b7468';
    ctx.lineWidth = Math.max(0.8, F.len(0.24));
    for (let i = 0; i < atoms.length; i++) {
      for (let j = i + 1; j < atoms.length; j++) {
        const d = Math.hypot(atoms[i].x - atoms[j].x, atoms[i].y - atoms[j].y);
        if (d <= 1.65) {
          ctx.beginPath();
          ctx.moveTo(F.x(cx + atoms[i].x * u), F.y(cy + atoms[i].y * u));
          ctx.lineTo(F.x(cx + atoms[j].x * u), F.y(cy + atoms[j].y * u));
          ctx.stroke();
        }
      }
    }
  }
  for (const a of atoms) {
    const ar = Math.max(1.4, F.len((ATOM_RAD[a.el] || 0.75) * u));
    ctx.beginPath();
    ctx.arc(F.x(cx + a.x * u), F.y(cy + a.y * u), ar, 0, Math.PI * 2);
    ctx.fillStyle = dim ? '#524d45' : (ATOM_INK[a.el] || '#b8afa0');
    ctx.fill();
    ctx.strokeStyle = '#0c0b09';
    ctx.lineWidth = 0.6;
    ctx.stroke();
  }
}

/** One row of the window: plain name + state, multi-atom molecules, and a crisp readable count badge. */
function row(ctx, F, item, unit, x0, x1, y, size, dim = false, prefix = '') {
  const name = PLAIN_NAME[item.f] || label(item.f);
  const st = STATE_WORD[item.st] ? ` (${STATE_WORD[item.st]})` : '';
  const text = `${prefix}${name}${st}`;
  const labelW = 16.8;
  say(ctx, text, F.x(x0), F.y(y), size, { color: dim ? DIM : DUST, weight: 700, maxW: F.len(labelW) });
  const n = Math.max(1, Math.round(item.mol / unit));
  const atoms = shapeFor(item.f);
  const maxDraw = atoms.length > 5 ? 2 : atoms.length > 1 ? 3 : 4;
  // Each copy a molecule's own width apart, so the copies stand side by side instead of on each other.
  const k = atoms.length > 5 ? 0.72 : 1;
  const width = (Math.max(...atoms.map(a => a.x + (ATOM_RAD[a.el] || 0.75))) - Math.min(...atoms.map(a => a.x - (ATOM_RAD[a.el] || 0.75)))) * k;
  const molSpan = Math.max(2.3, width + 0.5);
  const startX = x0 + labelW + 1.8;
  // As many copies as fit before the count at the right-hand end.
  const fit = Math.max(1, Math.floor((x1 - 4.5 - startX - width) / molSpan) + 1);
  const shown = Math.min(n, maxDraw, fit);
  for (let i = 0; i < shown; i++) {
    paintMolecule(ctx, F, item.f, startX + width / 2 + i * molSpan, y, 1.0, dim);
  }
  if (n > shown) {
    say(ctx, `×${n}`, F.x(x1), F.y(y), F.size(2.4, 7.5), { align: 'right', color: dim ? DUST : AMBER, weight: 700 });
  }
}

function paintChangePot(ctx, f, state, b) {
  const F = frameOf(b);
  const read = changeRead(state, f.id);
  // While the 3D glass is still pouring and reacting, the after side waits for it.
  const r = read.ran && pourBusy(f.id) ? { ...read, ran: false, running: true } : read;
  const p = f.props;
  const px = 2.5; const pw = f.size.w - 5; const py = p.panelTop; const ph = f.size.h - py - 6.2;
  // Machined pad where the 3D reaction chamber stands (no 2D text inside at 3D On).
  const cx = p.seat ? 23 : 2.5;
  const cw = f.size.w - cx - 2.8;
  const cy = (p.ctop ?? p.top) + 0.8;
  const ch = p.seatH - 2.0;
  ctx.fillStyle = '#0d0c09';
  ctx.fillRect(F.x(cx), F.y(cy), F.len(cw), F.len(ch));
  ctx.strokeStyle = STEEL;
  ctx.strokeRect(Math.round(F.x(cx)) + 0.5, Math.round(F.y(cy)) + 0.5, Math.round(F.len(cw)), Math.round(F.len(ch)));
  if (!b.bodies) paintChamber(ctx, F, f, r, { x0: cx, y0: cy, x1: cx + cw, y1: cy + ch }, b.clock);
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(px), F.y(py), F.len(pw), F.len(ph));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(px)) + 0.5, Math.round(F.y(py)) + 0.5, Math.round(F.len(pw)), Math.round(F.len(ph)));
  const size = F.size(2.05, 6.5);
  const midx = px + pw / 2;
  ctx.strokeStyle = STEEL; ctx.beginPath(); ctx.moveTo(F.x(midx), F.y(py + 1)); ctx.lineTo(F.x(midx), F.y(py + ph - 1)); ctx.stroke();
  say(ctx, 'BEFORE', F.x(px + 1.5), F.y(py + 2.0), F.size(2.0, 6.2), { color: DIM });
  say(ctx, 'AFTER', F.x(midx + 1.5), F.y(py + 2.0), F.size(2.0, 6.2), { color: DIM });
  const plan = r.plan;
  if (!plan) {
    say(ctx, 'nothing in the vessel', F.x(px + pw / 2), F.y(py + ph / 2), F.size(2.1, 6.2), { align: 'center', color: DIM });
    return;
  }
  const rowStep = p.seat ? 5.6 : 4.8;
  const rowY = i => py + (p.seat ? 6.4 : 5.6) + i * rowStep;
  const left = [...plan.before];
  if (r.ran && !p.hideAir) left.push(...plan.air);
  left.forEach((it, i) => row(ctx, F, it, r.unit, px + 1.5, midx - 1.5, rowY(i), size, it.from === 'air', i > 0 ? '+ ' : ''));
  if (r.ran) {
    const right = [...plan.after, ...plan.escaped];
    right.forEach((it, i) => row(ctx, F, it, r.unit, midx + 1.5, px + pw - 1.5, rowY(i), size, it.from === 'escaped', i > 0 ? '+ ' : ''));
  } else {
    say(ctx, r.running ? 'reacting' : 'press Run', F.x(midx + pw / 4), F.y(py + ph / 2), F.size(2.1, 6.2), { align: 'center', color: DIM });
  }
  const foot = py + ph - 1.7;
  const bits = [];
  if (plan.sealed) bits.push('SEALED'); else if (CASES[r.caseId]?.air?.length) bits.push('OPEN TO AIR');
  if (plan.solvent) bits.push('IN WATER');
  if (bits.length) say(ctx, bits.join(' · '), F.x(px + 1.5), F.y(foot), F.size(1.9, 6.0), { color: DIM });
}

/**
 * Whole-number counts for a change's species, in the ratio of their moles (4 Fe, 3 O₂, 2 Fe₂O₃): the smallest that keep every atom, so a
 * picture of a few particles can play the change atom for atom. Moles that fit no ratio up to 12 are rounded.
 */
export function smallCounts(items) {
  const ms = items.map(i => i.mol);
  const lo = Math.min(...ms.filter(m => m > 0));
  for (let m = 1; m <= 12; m++) {
    const v = ms.map(x => (x / lo) * m);
    if (v.every(x => Math.abs(x - Math.round(x)) < 0.03)) return v.map(x => Math.max(1, Math.round(x)));
  }
  return ms.map(x => Math.max(1, Math.round(x / lo)));
}

/**
 * The chamber at 3D Off: the vessel drawn flat, its mouth a dashed line (a lid: a solid one) with the air above it. Before Run, what is
 * in the vessel; after Run, the change played as its atoms regrouping (`regroup-flat.js`): oxygen from the air comes in through the
 * mouth and joins, a gas made in an open vessel ends up above the mouth, and a change that makes no new substance moves whole molecules.
 */
function paintChamber(ctx, F, f, r, B, clock) {
  const plan = r.plan;
  const mouth = B.y0 + (B.y1 - B.y0) * 0.3;
  ctx.save();
  ctx.strokeStyle = STEEL; ctx.lineWidth = r.sealed ? 1.6 : 1;
  if (!r.sealed) ctx.setLineDash?.([3, 2]);
  ctx.beginPath(); ctx.moveTo(F.x(B.x0 + 1), F.y(mouth)); ctx.lineTo(F.x(B.x1 - 1), F.y(mouth)); ctx.stroke();
  ctx.restore();
  say(ctx, r.sealed ? 'lid' : 'air', F.x(B.x1 - 1.2), F.y(B.y0 + 1.6), F.size(1.6, 5.4), { align: 'right', color: DIM });
  if (!plan) return;
  const beforeList = [...plan.before, ...(r.ran && !f.props.hideAir ? plan.air : [])];
  const afterList = [...plan.after, ...plan.escaped];
  const all = [...plan.before, ...plan.air, ...plan.after, ...plan.escaped];
  const counts = smallCounts(all);
  const nOf = it => counts[all.indexOf(it)];
  const inner = { x0: B.x0 + 1.2, x1: B.x1 - 1.2, y0: mouth + 0.8, y1: B.y1 - 0.6 };
  const above = { x0: B.x0 + 1.2, x1: B.x1 - 6, y0: B.y0 + 0.6, y1: mouth - 0.6 };
  // A bonded molecule's balls are drawn 1.7 times their 3D size (the 3D picture leaves room for sticks); an ion cluster's ions already
  // touch. Atoms are listed back to front, so the nearer ones are drawn over the farther ones.
  const fat = f => (molecule(f).bonds.length ? 1.7 : 1);
  const flat = f => [...molecule(f).atoms].sort((a, b) => a.z - b.z);
  // Molecules on a grid in their room: solids from the floor up, the rest above them. A gas made in an open vessel forms inside it
  // and then rises out through the mouth (`leave`). Every room is drawn at one scale, so an atom keeps its size as it moves.
  const grid = (list, R) => {
    const items = [];
    for (const it of list) for (let k = 0; k < nOf(it); k++) items.push(it);
    const W = R.x1 - R.x0; const H = Math.max(1, R.y1 - R.y0);
    const cols = Math.max(1, Math.min(items.length, Math.ceil(Math.sqrt((items.length * W) / H))));
    const rows = Math.max(1, Math.ceil(items.length / cols));
    const reach = f => Math.max(...molecule(f).atoms.map(a => Math.hypot(a.x, a.y) + a.r * fat(f)));
    const span = items.length ? Math.max(...items.map(it => reach(it.f))) : 1;
    return { items, R, cols, cw: W / cols, chh: H / rows, u: Math.min(W / cols, H / rows) / (2 * span + 0.2) };
  };
  const place = (g, u, floor, leave = () => 0) => {
    const items = floor ? [...g.items].sort((a, b) => (a.st === 's' ? 0 : 1) - (b.st === 's' ? 0 : 1)) : g.items;
    return items.map((it, i) => {
      const c = i % g.cols; const rr = Math.floor(i / g.cols);
      const mx = g.R.x0 + (c + 0.5) * g.cw; const my = floor ? g.R.y1 - (rr + 0.5) * g.chh : g.R.y0 + (rr + 0.5) * g.chh;
      return { f: it.f, leave: leave(it, my), atoms: flat(it.f).map(a => ({ el: a.el, x: mx + a.x * u, y: my + a.y * u, r: a.r * u * fat(it.f) })) };
    });
  };
  const gIn = grid(beforeList.filter(it => it.from !== 'air'), inner);
  const gAir = grid(beforeList.filter(it => it.from === 'air'), above);
  const gOut = grid(afterList, inner);
  const u = Math.min(gIn.u, gAir.items.length ? gAir.u : Infinity, r.ran ? gOut.u : Infinity);
  const ink = el => ATOM_INK[el] || '#b8afa0';
  const left = [...place(gIn, u, true), ...place(gAir, u, false)];
  if (!r.ran) { paintRegroup(ctx, { atoms: left.flatMap(m => m.atoms), hollows: [] }, { X: F.x, Y: F.y, L: F.len, ink, ring: AMBER }); return; }
  const right = place(gOut, u, true, (it, y) => (plan.escaped.includes(it) ? y - B.y0 + 1 : 0));
  // Where the bench keeps the air off the picture, the atoms the air brings simply appear in the product: where they came from is the
  // question.
  const scene = regroupScene(left, right, playClock(`changepot|${f.id}`, `${r.sig}|ran`, clock), { appear: Boolean(f.props.hideAir) });
  paintRegroup(ctx, scene, { X: F.x, Y: F.y, L: F.len, ink, ring: AMBER });
}

function runChangePot(state, fid) {
  const r = changeRead(state, fid);
  if (!r.plan) return { noop: 'Put a sample jar in the vessel first.' };
  return { x: r.plan.massBefore, y: r.plan.massAfter, label: r.sig };
}

/* ------------------------------------------------------------------
   3D REACTION CHAMBER (the 3D reaction kit, `vessel-dress.js`)
   ------------------------------------------------------------------ */

/**
 * The glass tank standing on the chamber pad at 3D On: what the pot holds before the key, and after it the reaction played from
 * before to after. Counts are the slate's (moles over the pot's unit), all multiplied by one factor so a small sample still fills a
 * lattice; the same factor on both sides keeps every atom. An open pot lets a gas made in it rise out of the mouth.
 */
function changeVessels(f, state) {
  const r = changeRead(state, f.id);
  const p = f.props;
  const cx = p.seat ? 23 : 2.5;
  const cw = f.size.w - cx - 2.8;
  const cy = (p.ctop ?? p.top) + 0.8;
  const ch = p.seatH - 2.0;
  const glass = { key: 'chamber', shape: 'jar', x: cx + cw / 2, y: cy + ch / 2, w: Math.min(20, cw - 3), d: Math.min(20, ch - 1.4), h: 14, sealed: r.sealed, labels: true };
  const plan = r.plan;
  if (!plan) return [{ ...glass, contents: [], sig: `${r.sig}|empty` }];
  const beforeList = [...plan.before, ...(p.hideAir ? [] : plan.air)];
  const afterList = [...plan.after, ...plan.escaped.filter(e => !plan.after.some(a => a.f === e.f && a.st === e.st))];
  // Counts in the ratio of the moles, so the glass plays the change atom for atom (`smallCounts`), scaled up so a small sample still
  // shows several particles and a larger amount shows more.
  const all = [...plan.before, ...plan.air, ...plan.after, ...plan.escaped];
  const small = smallCounts(all);
  const iOf = it => all.indexOf(it);
  const most = Math.max(...small);
  const target = Math.max(...all.map(it => Math.round(it.mol / r.unit)));
  const k = Math.max(1, Math.min(6, Math.round(Math.max(target, 4) / most)));
  const entry = (it, escape = false) => ({ f: it.f, phase: it.st, n: small[iOf(it)] * k, escape });
  const liquid = plan.solvent ? { level: 0.55 } : null;
  // A sample in a jar is poured in when the key is pressed, and the water for it after; one fixed on the pot is in it already.
  const fromJar = Boolean(p.seat && r.jar);
  if (!r.ran) {
    const inPot = fromJar ? plan.before.filter(it => it.from !== 'jar') : plan.before;
    return [{ ...glass, contents: inPot.map(it => entry(it)), liquid: fromJar ? null : liquid, sig: `${r.sig}|0` }];
  }
  const ran = { ...glass, liquid, play: true, sig: `${r.sig}|1`, contents: afterList.map(it => entry(it, it.st === 'g' && !r.sealed)) };
  if (!fromJar) return [{ ...ran, pour: true, before: beforeList.map(it => entry(it)) }];
  const pours = [{ piece: r.jar.id, kind: 'powder', tint: SAMPLE_INK[r.caseId] || '#b8afa0' }];
  if (plan.solvent) pours.push({ proxy: { name: 'Water', shape: 'bottle' }, kind: 'liquid', tint: '#6f8fb0' });
  return [{
    ...ran, pours, ...(plan.solvent ? { solventVia: 1 } : {}),
    before: beforeList.map(it => ({ ...entry(it), ...(it.from === 'jar' ? { via: 0 } : {}) }))
  }];
}

const dressChangePot = vesselDress(changeVessels);

registerFixture('changepot', { paint: paintChangePot, run: runChangePot, dress3d: dressChangePot });

/* ------------------------------------------------------------------
   THE BALANCE
   ------------------------------------------------------------------ */

/** A balance that weighs the whole of the pot `of`: its contents before the key and after it. */
export function potScaleFixture(id, of, at, { title = 'Balance', w = 34 } = {}) {
  return { id, kind: 'potscale', label: title, at: { ...at }, size: { w, h: 17.5 }, dials: {}, noRun: true, props: { of } };
}

function paintPotScale(ctx, f, state, b) {
  const F = frameOf(b);
  const read = scaleRead(state, f.id);
  const r = read.after != null && pourBusy(f.props.of) ? { ...read, after: null } : read;
  const w = f.size.w;
  ctx.fillStyle = '#100f0c'; ctx.fillRect(F.x(2.5), F.y(5.0), F.len(w - 5), F.len(10.2));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(2.5)) + 0.5, Math.round(F.y(5.0)) + 0.5, Math.round(F.len(w - 5)), Math.round(F.len(10.2)));
  const line = (name, v, y) => {
    say(ctx, name, F.x(4), F.y(y), F.size(2, 6), { color: DIM });
    say(ctx, v == null ? '— g' : `${v.toFixed(1)} g`, F.x(w - 4), F.y(y), F.size(3, 7.5), { align: 'right', color: v == null ? DIM : AMBER, weight: 700 });
  };
  line('BEFORE', r.before, 8.0);
  line('AFTER', r.after, 12.8);
}

registerFixture('potscale', { paint: paintPotScale });

/* ------------------------------------------------------------------
   THE LAMPS
   ------------------------------------------------------------------ */

export const LAMPS = Object.freeze([['gas', 'Gas given off'], ['colour', 'New color'], ['solid', 'Solid forms'], ['temp', 'Temperature change']]);

/** Four lamps that light from what the pot `of` did. */
export function evidenceFixture(id, of, at, { title = 'Signs of a reaction', w = 40, grid = false } = {}) {
  const size = grid ? { w: 66, h: 17.5 } : { w, h: 29 };
  return { id, kind: 'evidence', label: title, at: { ...at }, size, dials: {}, noRun: true, props: { of, grid } };
}

function paintEvidence(ctx, f, state, b) {
  const F = frameOf(b);
  const read = lampsRead(state, f.id);
  const r = read.ran && pourBusy(f.props.of) ? { ...read, ran: false, lamps: null } : read;
  LAMPS.forEach(([key, name], i) => {
    const grid = f.props.grid;
    const y = grid ? 8.2 + Math.floor(i / 2) * 5.2 : 9.2 + i * 5.4;
    const x = grid ? 5.5 + (i % 2) * 32 : 5.5;
    const lit = Boolean(r.lamps && r.lamps[key]);
    const cx = F.x(x); const cy = F.y(y); const rad = F.len(1.6);
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    if (lit) { ctx.fillStyle = AMBER; ctx.fill(); }
    ctx.strokeStyle = lit ? AMBER : STEEL; ctx.lineWidth = 1; ctx.stroke();
    say(ctx, name, F.x(x + 4), cy, F.size(2.2, 6.2), { color: lit ? PLATE_COLORS.text : DIM, weight: lit ? 700 : 500, maxW: F.len(grid ? 26 : f.size.w - 11) });
  });
}

registerFixture('evidence', { paint: paintEvidence });

/* ------------------------------------------------------------------
   TOUR WORDS
   ------------------------------------------------------------------ */

const POT_TEXT = f => {
  const p = f.props;
  const hasDials = Object.keys(f.dials || {}).length > 0;
  if (p.seat) return hasDials
    ? `Drag a jar into the seat, set the dials, and press "${f.runLabel || 'Run'}".`
    : `Drag a jar into the seat and press "${f.runLabel || 'Run'}".`;
  return `Set the dials and press "${f.runLabel || 'Run'}" to see before and after.`;
};

addTourText({
  'pot:changepot': { title: 'Reaction vessel', dials: false, text: POT_TEXT },
  'pot:potscale': { title: 'Balance', text: 'Shows the vessel\'s mass before and after Run.' },
  'pot:evidence': { title: 'Signs of a reaction', text: 'Lights up each sign observed after pressing Run.' }
}, {
  cjar: null
});

const loadQ3 = () => import('../../quests/unit07/q3-change.js');
addTourDemo('pot:fx_changepot', () => stageDemo(loadQ3, 0, { max: 2 }));
