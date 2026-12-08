/**
 * kits/matter-strip.js — the instruments and pieces of Mirrowen's q7 bench (Pulling Apart), registered on the matter kit.
 *
 * Five instruments, one family: the PAPER STRIP (a drawn ruler, a solvent that climbs, spots that stop where the model puts them),
 * the FILTER (paper, cup and a dried drop of the cup), the STILL (a flask, a column and a receiver that fills cut by cut), the
 * BOILING FLASK (a thermometer that reads where a salted pot boils) and the PLAN BOARD (where sand, salt and water end up for a list of
 * steps). One piece, the sample card (`smp`). Every figure is `engine/matterdata-strip.js` asked about what the table holds; a painter
 * decides nothing. The strip is a SIMULATION and the bench says so on the plate.
 *
 * What a run leaves is written on the card that was run (`stamp`), as the probe's card keeps its reading, or in a dial with no control of
 * its own (`props.hidden`), so a table is plain data and an undo gives back the bench exactly.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { contentTop } from './heat-draw.js';
import { seatedIn } from './heat-read.js';
import { say, slab, frameOf } from './matter-draw.js';
import { registerFixture, registerPiece } from './matter-registry.js';
import { glide, gasAt, slideAt, h01 } from './matter-motion.js';
import { addTourText } from '../tour.js';
import {
  FRONT_CM, SOLVENT_ORDER, SOLVENT_LABEL, SOLVENT_SHORT, DYE_COLOUR, DYE_NAME, INKS, spotCm,
  MIXTURES, pourThrough, STILL_LIQUIDS, STILL_NAME, STILL_INK, STILL_CUTS, COLUMN_STAGES, stillCuts,
  KB_WATER, WATER_BP, BOIL_AMOUNTS, BOIL_SOLUTES, boilingRise, PLAN_PARTS, PLAN_INK, planSeparation
} from '../../engine/matterdata-strip.js';

const AMBER = PLATE_COLORS.amber;
const DUST = PLATE_COLORS.dust;
const DIM = PLATE_COLORS.dim;
const STEEL = PLATE_COLORS.steel;
const TEXT = PLATE_COLORS.text;
const GLASS = 'rgba(111,143,176,0.22)';
const r1 = v => Math.round(v * 10) / 10;

const rect = (ctx, F, x, y, w, h, fill, stroke = null) => {
  if (fill) { ctx.fillStyle = fill; ctx.fillRect(F.x(x), F.y(y), F.len(w), F.len(h)); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.strokeRect(Math.round(F.x(x)) + 0.5, Math.round(F.y(y)) + 0.5, Math.round(F.len(w)), Math.round(F.len(h))); }
};
const disc = (ctx, F, x, y, r, fill, stroke = null) => {
  ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(F.x(x), F.y(y), Math.max(1, F.len(r)), 0, Math.PI * 2); ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
};
const seg = (ctx, F, x0, y0, x1, y1, color) => { ctx.strokeStyle = color; ctx.beginPath(); ctx.moveTo(F.x(x0), F.y(y0)); ctx.lineTo(F.x(x1), F.y(y1)); ctx.stroke(); };
const word = (ctx, F, t, x, y, k, o = {}) => say(ctx, t, F.x(x), F.y(y), F.size(k, 6), { color: DIM, ...o, ...(o.maxW ? { maxW: F.len(o.maxW) } : {}) });
/** A dial's value, counted from 1. */
const dialAt = (state, fid, name) => Math.round(state.fixtures[fid].dials[name].value);

/* ==================================================================
   THE PAPER STRIP
   ================================================================== */

const STRIP_K = 2.6; // table units to a centimetre of paper

/** The strip: a slot for the ink, a ruler, one lane of paper per solvent. With more than one solvent, a Solvent dial picks the lane the Run key fills. */
export function stripFixture(id, at, { solvents = ['water'], title = 'Paper strip', polarNote = false } = {}) {
  const multi = solvents.length > 1;
  const top = contentTop(multi ? 1 : 0);
  const h = r1(top + 5 + 11 * STRIP_K + 8.5);
  const w = 38 + solvents.length * 12 + 8;
  const slotId = `${id}.ink`;
  const x0 = at.x - w / 2; const y0 = at.y - h / 2;
  const dials = multi ? { solvent: { min: 1, max: solvents.length, step: 1, value: 1, label: 'Solvent', labels: solvents.map(s => SOLVENT_LABEL[s]) } } : {};
  return {
    fixture: { id, kind: 'strip', label: title, at: { ...at }, size: { w, h }, dials, runLabel: 'Run Strip', props: { backdrop: true, slot: slotId, solvents: [...solvents], ctop: top, tickLabels: true, polarNote } },
    slot: { id: slotId, label: ' ', at: { x: x0 + 15, y: y0 + top + 12.5 }, size: { w: 24, h: 20 } },
    slotId, size: { w, h }
  };
}

/** The ink in the strip's slot, the solvents on the paper and what has run. */
export function stripRead(state, fid) {
  const f = state.fixtures[fid];
  const item = seatedIn(state, f.props.slot);
  const solvents = f.props.solvents;
  const selected = solvents.length > 1 ? solvents[dialAt(state, fid, 'solvent') - 1] : solvents[0];
  return { item, solvents, selected, ran: item?.props.ran || {} };
}

function runStrip(state, fid) {
  const r = stripRead(state, fid);
  if (!r.item) return { noop: 'Put an ink in the strip first.' };
  return { stamp: { [r.item.id]: { ran: { ...r.ran, [r.selected]: FRONT_CM } } } };
}

function paintStrip(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props; const r = stripRead(state, f.id);
  const top = p.ctop; const k = STRIP_K;
  const cmY = cm => top + 5 + (11 - cm) * k;
  const multi = r.solvents.length > 1;
  // The ruler: millimetres where the picture is big enough to tell them apart, else half centimetres.
  const rx = 35;
  const fine = F.len(k) / 10 >= 2.2;
  seg(ctx, F, rx, cmY(0), rx, cmY(11), DUST);
  for (let mm = 0; mm <= 110; mm++) {
    const cm = mm / 10;
    const major = mm % 10 === 0; const half = mm % 5 === 0;
    if (!major && !(fine || half)) continue;
    seg(ctx, F, rx, cmY(cm), rx - (major ? 2.2 : half ? 1.5 : 0.9), cmY(cm), major ? DUST : STEEL);
  }
  const every = F.len(k) >= 8 ? 1 : 2;
  for (let cm = 0; cm <= 11; cm += every) word(ctx, F, String(cm), rx - 2.8, cmY(cm), 2.0, { align: 'right', color: DUST });
  word(ctx, F, 'cm', rx - 1, top + 2.2, 2.0, { align: 'right', color: DUST });
  r.solvents.forEach((s, i) => {
    const xc = 38 + 6 + 12 * i;
    const lit = multi && s === r.selected;
    word(ctx, F, SOLVENT_SHORT[s], xc, top + 2.2, 2.0, { align: 'center', color: lit ? AMBER : DUST, maxW: 11, weight: lit ? 700 : 500 });
    rect(ctx, F, xc - 4, cmY(11.2), 8, cmY(0) + 1 - cmY(11.2), '#1c1a16', STEEL);
    const did = r.item && r.ran[s] != null;
    // The solvent climbs the paper after the key is pressed, and each dye is carried up behind it.
    const rise = did ? glide(`${b.scope || ''}strip:${f.id}:${r.item.id}:${s}:${r.ran[s]}`, 1, b.clock || 0, { dur: 3 }) : 0;
    if (did) {
      const frontCm = r.ran[s] * rise;
      const fy = cmY(frontCm);
      rect(ctx, F, xc - 3.6, fy, 7.2, cmY(0) + 0.8 - fy, 'rgba(111,143,176,0.22)');
      // Bright amber dashed solvent-front line across the strip + tick on the ruler so the wet edge is unmistakable.
      ctx.save(); ctx.strokeStyle = AMBER; ctx.lineWidth = Math.max(1.5, F.len(0.35)); ctx.setLineDash([3, 2]);
      ctx.beginPath(); ctx.moveTo(F.x(xc - 4.4), F.y(fy)); ctx.lineTo(F.x(xc + 4.4), F.y(fy)); ctx.stroke();
      ctx.restore();
      if (i === 0 || lit) {
        seg(ctx, F, rx - 1.4, fy, rx + 2.0, fy, AMBER);
        const rxLabel = 38 + r.solvents.length * 12 + 1.2;
        word(ctx, F, `${frontCm.toFixed(1)}`, rxLabel, fy, 1.85, { align: 'left', color: AMBER, weight: 700, maxW: 6.2 });
      }
    }
    seg(ctx, F, xc - 4, cmY(0), xc + 4, cmY(0), DIM);
    if (!r.item) return;
    const dyes = INKS[r.item.props.ink]?.dyes || [];
    if (!did) {
      // Starting ink line on the baseline
      rect(ctx, F, xc - 2.6, cmY(0) - 0.55, 5.2, 1.1, '#2a2620', STEEL);
      return;
    }
    {
      for (const d of dyes) {
        const y = cmY(spotCm(d, s, r.ran[s]) * rise);
        // Horizontal chromatography band/line across the paper strip (with a soft outer edge)
        ctx.save();
        ctx.globalAlpha = 0.35;
        rect(ctx, F, xc - 3.2, y - 0.85, 6.4, 1.7, DYE_COLOUR[d]);
        ctx.globalAlpha = 1;
        rect(ctx, F, xc - 2.9, y - 0.48, 5.8, 0.96, DYE_COLOUR[d]);
        ctx.restore();
      }
    }
  });
  if (p.polarNote) {
    word(ctx, F, 'PAPER: POLAR', 3, top + 24.5, 1.85, { color: DUST, maxW: 26 });
    const solPol = r.selected === 'water' ? 'SOLVENT: POLAR' : r.selected === 'hexane' ? 'SOLVENT: NONPOLAR' : 'SOLVENT: MIXED';
    word(ctx, F, solPol, 3, top + 27.6, 1.85, { color: AMBER, weight: 700, maxW: 26 });
  }
}

/* ==================================================================
   THE FILTER
   ================================================================== */

/** The filter: a slot for a mixture, paper in a funnel, and a cup underneath. */
export function filterFixture(id, at, { title = 'Filter' } = {}) {
  const top = contentTop(0);
  const h = r1(top + 40); const w = 54;
  const slotId = `${id}.mix`;
  const x0 = at.x - w / 2; const y0 = at.y - h / 2;
  return {
    fixture: { id, kind: 'filter', label: title, at: { ...at }, size: { w, h }, dials: {}, runLabel: 'Pour Through', props: { backdrop: true, slot: slotId, ctop: top } },
    slot: { id: slotId, label: ' ', at: { x: x0 + 14, y: y0 + top + 12 }, size: { w: 23, h: 20 } },
    slotId, size: { w, h }
  };
}

export function filterRead(state, fid) {
  const f = state.fixtures[fid];
  const item = seatedIn(state, f.props.slot);
  return { item, poured: item?.props.poured || null };
}

function runFilter(state, fid) {
  const r = filterRead(state, fid);
  if (!r.item) return { noop: 'Put a mixture in the filter first.' };
  const res = pourThrough(r.item.props.mix);
  return { stamp: { [r.item.id]: { poured: { onPaper: res.onPaper, dried: res.dried, cup: res.cup } } } };
}

function paintFilter(ctx, f, state, b) {
  const F = frameOf(b);
  const top = f.props.ctop; const r = filterRead(state, f.id);
  const pr = r.poured;
  const fx = 40;
  word(ctx, F, 'FILTER PAPER', 52, top + 2.0, 1.85, { align: 'right', color: DUST });
  // The funnel and its filter paper cone.
  ctx.lineWidth = 1.2;
  seg(ctx, F, fx - 10, top + 4, fx, top + 16, STEEL); seg(ctx, F, fx + 10, top + 4, fx, top + 16, STEEL);
  seg(ctx, F, fx - 8.5, top + 4.5, fx, top + 14.5, DUST); seg(ctx, F, fx + 8.5, top + 4.5, fx, top + 14.5, DUST);
  ctx.lineWidth = 1;
  const clock = b.clock || 0;
  // After pressing Pour Through: grains collect inside the filter paper cone; liquid drips into the cup below.
  const fall = pr ? glide(`${b.scope || ''}filter:${f.id}:${r.item.id}`, 1, clock, { dur: 1.5 }) : 1;
  if (pr?.onPaper) {
    const col = MIXTURES[r.item.props.mix].id === 'sand' ? '#c8a968' : '#9c7848';
    const grains = [
      [0, 12.6], [-1.7, 11.4], [1.7, 11.4], [-3.2, 10.1], [0, 10.3], [3.2, 10.1],
      [-4.6, 8.8], [-1.5, 8.9], [1.6, 8.9], [4.6, 8.8], [-2.6, 7.6], [0.2, 7.7], [2.7, 7.6]
    ];
    for (let i = 0; i < grains.length; i++) {
      const [gx, gy] = grains[i];
      const yNow = top + 1.5 + (top + gy - (top + 1.5)) * fall;
      disc(ctx, F, fx + gx, yNow, 0.85, col, '#4a3d28');
    }
  }
  if (pr) {
    const dropCol = pr.cup ? pr.cup : '#7fb2d9';
    for (let i = 0; i < 4; i++) {
      const k = (clock * 0.95 + i / 4) % 1;
      disc(ctx, F, fx + Math.sin(i * 2.1) * 0.45, top + 15.6 + k * 6.8, 0.55, dropCol);
    }
  }
  // The cup underneath.
  word(ctx, F, 'CUP', 52, top + 17.2, 1.9, { align: 'right', color: DUST });
  rect(ctx, F, fx - 9, top + 18.2, 18, 13.4, '#100f0c', STEEL);
  if (pr) {
    rect(ctx, F, fx - 8.4, top + 21.8, 16.8, 9.2, pr.cup ? `${pr.cup}66` : GLASS);
    if (!pr.onPaper) {
      // Dissolved solute passed through the filter paper into the cup water: show visible salt or dye particles in the water.
      const pCol = pr.cup ? '#e06054' : '#ece6d8';
      for (let i = 0; i < 14; i++) {
        const [dx, dy] = slideAt(i + 12, clock, 0.55);
        const px = fx - 6.8 + ((i * 3.7) % 13.6) + dx;
        const py = top + 23.4 + ((i * 2.3) % 6.2) + dy;
        disc(ctx, F, px, py, pr.cup ? 0.52 : 0.6, pCol);
      }
    }
  }
}

/* ==================================================================
   THE STILL
   ================================================================== */

/** The still: a heated flask of three liquids, a column, a condenser tube, and three collection vials. */
export function stillFixture(id, at, { title = 'Still' } = {}) {
  const top = contentTop(0);
  const h = r1(top + 44); const w = 78;
  return {
    fixture: { id, kind: 'still', label: title, at: { ...at }, size: { w, h }, dials: { cuts: { min: 0, max: STILL_CUTS, step: 1, value: 0, label: 'Fractions' } }, runLabel: 'Boil & Collect', props: { backdrop: true, ctop: top, hidden: ['cuts'] } },
    size: { w, h }
  };
}

export function stillRead(state, fid) {
  const f = state.fixtures[fid];
  const cuts = Math.round(f.dials.cuts.value);
  return { cuts, all: stillCuts(), done: stillCuts().slice(0, cuts) };
}

function runStill(state, fid) {
  const r = stillRead(state, fid);
  if (r.cuts >= STILL_CUTS) return { noop: 'The flask is empty. Press Restart to refill it.' };
  return { dials: { [fid]: { cuts: r.cuts + 1 } } };
}

function paintStill(ctx, f, state, b) {
  const F = frameOf(b);
  const top = f.props.ctop; const r = stillRead(state, f.id);
  const clock = b.clock || 0;
  const level = 1 - r.cuts / STILL_CUTS;
  const activeIdx = Math.max(0, r.cuts - 1);
  const activeCut = r.done[activeIdx] || null;
  const fillG = r.cuts > 0 ? glide(`${b.scope || ''}still:${f.id}:${r.cuts}`, 1, clock, { dur: 2.2 }) : 1;
  const activeVaporCol = activeCut
    ? STILL_INK[STILL_LIQUIDS[activeCut.shares.indexOf(Math.max(...activeCut.shares))]]
    : '#d8cfbc';

  // Connecting tubes: flask neck -> column bottom, and column top -> active collection vial (condenser).
  ctx.lineWidth = 1.4;
  seg(ctx, F, 15, top + 2.2, 34, top + 2.2, STEEL);
  seg(ctx, F, 34, top + 2.2, 34, top + 26, STEEL);
  const activeXv = 48.5 + (r.cuts > 0 ? activeIdx : 0) * 9.5;
  seg(ctx, F, 39, top + 3.2, activeXv + 3.2, top + 3.2, STEEL);
  seg(ctx, F, activeXv + 3.2, top + 3.2, activeXv + 3.2, top + 6.4, STEEL);
  ctx.lineWidth = 1;

  // Burner flame under the boiling flask (pulses when heating/boiling).
  const flameOn = r.cuts > 0 && (level > 0 || fillG < 1);
  const flicker = flameOn ? 0.8 + 0.35 * Math.sin(clock * 11) : 0.35;
  ctx.fillStyle = flameOn ? 'rgba(224,142,48,0.85)' : 'rgba(180,120,60,0.28)';
  ctx.beginPath();
  ctx.moveTo(F.x(15 - 3.6 * flicker), F.y(top + 28.4));
  ctx.lineTo(F.x(15), F.y(top + 28.4 - 2.6 * flicker));
  ctx.lineTo(F.x(15 + 3.6 * flicker), F.y(top + 28.4));
  ctx.closePath();
  ctx.fill();

  // The boiling flask: its level falls by a third with each collected vial.
  seg(ctx, F, 12, top + 2.2, 12, top + 8, STEEL); seg(ctx, F, 18, top + 2.2, 18, top + 8, STEEL);
  seg(ctx, F, 12, top + 8, 5, top + 25.5, STEEL); seg(ctx, F, 18, top + 8, 25, top + 25.5, STEEL); seg(ctx, F, 5, top + 25.5, 25, top + 25.5, STEEL);
  const drawLevel = r.cuts > 0 ? level + (1 / STILL_CUTS) * (1 - fillG) : 1;
  if (drawLevel > 0.02) {
    const yl = top + 25.5 - 13.5 * drawLevel;
    const w2 = 3 + (yl - (top + 8)) / 17.5 * 10;
    ctx.fillStyle = 'rgba(160,150,120,0.36)';
    ctx.beginPath(); ctx.moveTo(F.x(15 - w2), F.y(yl)); ctx.lineTo(F.x(15 + w2), F.y(yl)); ctx.lineTo(F.x(25), F.y(top + 25.5)); ctx.lineTo(F.x(5), F.y(top + 25.5)); ctx.closePath(); ctx.fill();
  }

  // Legend under the flask
  STILL_LIQUIDS.forEach((id, i) => {
    const y = top + 31.4 + i * 3.2;
    rect(ctx, F, 3, y - 0.9, 2, 1.8, STILL_INK[id]);
    word(ctx, F, STILL_NAME[id], 6.4, y, 1.9, { color: DUST, maxW: 19 });
  });

  // Boiling bubbles in the flask, vapor climbing the column, and condensed drops falling into the active vial.
  if (flameOn) {
    for (let i = 0; i < 7; i++) {
      const k = (clock * 0.65 + h01(i, 1)) % 1;
      const by = top + 24.8 - k * 11 * Math.max(0.2, drawLevel);
      disc(ctx, F, 9 + h01(i, 2) * 12, by, 0.45 + k * 0.45, activeVaporCol);
    }
    // Vapor moving along the upper neck tube into the column
    for (let i = 0; i < 4; i++) {
      const k = (clock * 0.5 + i / 4) % 1;
      disc(ctx, F, 15 + k * 19, top + 2.2, 0.55, activeVaporCol);
    }
    // Vapor rising up through the fractionating column
    for (let i = 0; i < 7; i++) {
      const k = (clock * 0.42 + i / 7) % 1;
      disc(ctx, F, 35.4 + (i % 2) * 2.4, top + 27.5 - k * 24, 0.62, activeVaporCol);
    }
    // Condensed vapor traveling across the condenser tube & dripping into the active vial
    for (let i = 0; i < 4; i++) {
      const k = (clock * 0.55 + i / 4) % 1;
      const dx = 39 + k * (activeXv + 3.2 - 39);
      disc(ctx, F, dx, top + 3.2, 0.5, activeVaporCol);
    }
    for (let i = 0; i < 4; i++) {
      const k = (clock * 0.95 + i * 0.25) % 1;
      disc(ctx, F, activeXv + 3.2, top + 6.8 + k * 19.5, 0.55, activeVaporCol);
    }
  }

  // The fractionating column and its top temperature reading.
  rect(ctx, F, 33.5, top + 3.2, 6, 25.5, '#100f0c', STEEL);
  for (let i = 1; i <= COLUMN_STAGES; i++) seg(ctx, F, 33.5, top + 3.2 + i * 6.3, 39.5, top + 3.2 + i * 6.3, DIM);
  seg(ctx, F, 36.5, top + 28.7, 36.5, top + 31.5, STEEL);
  const last = r.done[r.done.length - 1];
  word(ctx, F, last ? `VAPOR ${last.T.toFixed(1)} °C` : 'VAPOR —', 28, top + 33.8, 2.0, { color: last ? AMBER : DIM, weight: 700, maxW: 24 });

  // The three collection vials: ten color-coded slices per vial, filling smoothly as each vial is collected.
  [0, 1, 2].forEach(i => {
    const xv = 48.5 + i * 9.5;
    word(ctx, F, `Vial ${i + 1}`, xv + 3.2, top + 5.0, 1.65, { align: 'center', color: DUST });
    rect(ctx, F, xv, top + 7.2, 6.4, 21.5, null, STEEL);
    const cut = r.done[i];
    if (!cut) return;
    const prog = i === activeIdx ? fillG : 1;
    const maxCells = Math.max(1, Math.round(10 * prog));
    let cell = 0;
    STILL_LIQUIDS.forEach((id, j) => {
      for (let c = 0; c < cut.cells[j]; c++) {
        if (cell < maxCells) rect(ctx, F, xv + 0.45, top + 28.2 - (cell + 1) * 2.05, 5.5, 1.85, STILL_INK[id]);
        cell++;
      }
    });
    word(ctx, F, `${cut.T.toFixed(0)}°C`, xv + 3.2, top + 31.4, 1.8, { align: 'center', color: DUST, maxW: 9 });
  });
}

/* ==================================================================
   THE BOILING FLASK (beyond the exam)
   ================================================================== */

/** The boiling flask: a slot for what is dissolved, an Amount dial (mol in 1.00 kg of water), a thermometer. */
export function boilerFixture(id, at, { title = 'Boiling flask' } = {}) {
  const top = contentTop(1);
  const h = r1(top + 36); const w = 82;
  const slotId = `${id}.pot`;
  const x0 = at.x - w / 2; const y0 = at.y - h / 2;
  return {
    fixture: {
      id, kind: 'boiler', label: title, at: { ...at }, size: { w, h },
      dials: { amount: { min: 1, max: BOIL_AMOUNTS.length, step: 1, value: 1, label: 'Dissolved', labels: BOIL_AMOUNTS.map(a => `${a.toFixed(2)} mol`) } },
      runLabel: 'Boil', props: { backdrop: true, slot: slotId, ctop: top }
    },
    slot: { id: slotId, label: ' ', at: { x: x0 + 15, y: y0 + top + 11 }, size: { w: 24, h: 20 } },
    slotId, size: { w, h }
  };
}

export function boilerRead(state, fid) {
  const f = state.fixtures[fid];
  const item = seatedIn(state, f.props.slot);
  const idx = dialAt(state, fid, 'amount');
  const boiled = item?.props.boiled || {};
  return { item, idx, amount: BOIL_AMOUNTS[idx - 1], reading: boiled[idx] ?? null };
}

function runBoiler(state, fid) {
  const r = boilerRead(state, fid);
  if (!r.item) return { noop: 'Put something in the flask first.' };
  const rise = Math.round(boilingRise(r.item.props.solute, r.amount) * 1000) / 1000;
  return { stamp: { [r.item.id]: { boiled: { ...(r.item.props.boiled || {}), [r.idx]: rise } } } };
}

function paintBoiler(ctx, f, state, b) {
  const F = frameOf(b);
  const top = f.props.ctop; const r = boilerRead(state, f.id);
  word(ctx, F, 'IN 1.00 kg OF WATER', 3, top + 24.5, 2.0, { maxW: 26 });
  // The pot: shows water molecules trying to escape at the surface, and dissolved solute particles crowding the surface.
  seg(ctx, F, 32, top + 4, 32, top + 22, STEEL); seg(ctx, F, 52, top + 4, 52, top + 22, STEEL); seg(ctx, F, 32, top + 22, 52, top + 22, STEEL);
  rect(ctx, F, 32.6, top + 11.5, 18.8, 10.2, r.item ? GLASS : 'rgba(111,143,176,0.14)');
  const clock = b.clock || 0;
  // Water molecules inside the liquid
  for (let i = 0; i < 12; i++) {
    const [dx, dy] = slideAt(i, clock, 0.7);
    disc(ctx, F, 34.4 + (i % 6) * 3.0 + dx, top + 14.5 + Math.floor(i / 6) * 3.8 + dy, 0.45, '#8db9dc');
  }
  // Dissolved solute particles crowding the water & surface (more particles = harder for water to escape!)
  if (r.item) {
    const sol = BOIL_SOLUTES[r.item.props.solute];
    const nParts = Math.min(18, Math.round(sol.i * r.amount * 5));
    const pCol = sol.i === 1 ? '#d8d0c0' : '#8cb85c';
    for (let i = 0; i < nParts; i++) {
      const [dx, dy] = slideAt(i + 30, clock, 0.45);
      // Half crowd right along the surface line to visually show why water needs more heat to escape
      const onSurface = i % 2 === 0;
      const px = 34.0 + ((i * 2.9) % 16.0) + dx;
      const py = onSurface ? top + 12.2 + (dy * 0.4) : top + 15.8 + ((i * 1.9) % 4.5) + dy;
      disc(ctx, F, px, py, 0.62, pCol, '#1d1a16');
    }
    word(ctx, F, `${(sol.i * r.amount).toFixed(1)} mol particles`, 42, top + 25.0, 1.85, { align: 'center', color: AMBER, weight: 700, maxW: 24 });
  }
  // Escaping vapor bubbles rising above the liquid once boiled
  if (r.reading != null) {
    for (let i = 0; i < 6; i++) {
      const k = (clock * (0.55 + 0.25 * h01(i, 3)) + h01(i, 4)) % 1;
      disc(ctx, F, 35 + (i * 2.9) % 14, top + 20.5 - k * 14.5, 0.45 + k * 0.4, '#cfe2f1');
    }
  }
  // The thermometer: 99.5 to 103.5 °C, a mark at the boiling point of water alone, and a column that stands at the reading.
  const ty0 = top + 3; const ty1 = top + 30; const lo = 99.5; const hi = 103.5;
  const Y = T => ty1 - ((T - lo) / (hi - lo)) * (ty1 - ty0);
  rect(ctx, F, 60, ty0, 4, ty1 - ty0, '#100f0c', STEEL);
  for (let T = 100; T <= 103; T++) { seg(ctx, F, 58, Y(T), 60, Y(T), DUST); word(ctx, F, String(T), 57.5, Y(T), 2.0, { align: 'right', color: DUST }); }
  seg(ctx, F, 60, Y(WATER_BP), 66, Y(WATER_BP), AMBER);
  word(ctx, F, 'WATER ALONE', 66.5, Y(WATER_BP) + 2.2, 2.0, { maxW: 14 });
  if (r.reading != null) {
    const T = WATER_BP + r.reading;
    const rise = glide(`${b.scope || ''}boil:${f.id}:${r.idx}:${r.reading}`, 1, clock, { dur: 1.8 });
    const Ts = WATER_BP + (T - WATER_BP) * rise;
    rect(ctx, F, 60.6, Y(Ts), 2.8, ty1 - Y(Ts) - 0.4, AMBER);
    word(ctx, F, `${T.toFixed(2)} °C`, 66.5, Y(T) - 1.2, 2.4, { color: AMBER, weight: 700, maxW: 14 });
  }
}

/* ==================================================================
   THE PLAN BOARD
   ================================================================== */

/** The board: the mixture at the start, and where sand, salt and water end for the steps standing on the rail. Nothing to press. */
export function planFixture(id, at, { title = 'What the plan does' } = {}) {
  const top = contentTop(0);
  return { id, kind: 'plan', label: title, at: { ...at }, size: { w: 60, h: r1(top + 30) }, noRun: true, dials: {}, props: { ctop: top } };
}

/** The steps (`props.step` of each piece) in the order they stand on the rail. */
export function planSteps(state) {
  return (state.zones.rail?.order || []).map(id => state.pieces[id]?.props.step).filter(Boolean);
}
export const planRead = state => planSeparation(planSteps(state));

function paintPlan(ctx, f, state, b) {
  const F = frameOf(b);
  const top = f.props.ctop; const r = planRead(state);
  const revealed = Boolean(state.revealed || f.props.revealed);
  word(ctx, F, 'START: ONE FLASK HOLDS', 3, top + 1.6, 2.0, { maxW: 54 });
  PLAN_PARTS.forEach((k, i) => { rect(ctx, F, 3 + i * 14, top + 4.2, 2, 2, PLAN_INK[k]); word(ctx, F, k, 6 + i * 14, top + 5.2, 2.0, { color: DUST, maxW: 10 }); });
  if (!revealed) {
    seg(ctx, F, 3, top + 8.8, 57, top + 8.8, DIM);
    word(ctx, F, 'Order the steps on the rail, then press Submit.', 3, top + 14, 2.2, { color: DUST, maxW: 54 });
    return;
  }
  [['ON THE PAPER', 'paper'], ['IN THE FLASK', 'flask'], ['IN THE RECEIVER', 'receiver']].forEach(([label, key], i) => {
    const y = top + 11.5 + i * 6.6;
    seg(ctx, F, 3, y - 3.2, 57, y - 3.2, DIM);
    word(ctx, F, label, 3, y, 2.0, { maxW: 24 });
    if (!r[key].length) { word(ctx, F, '—', 29, y, 2.0); return; }
    r[key].forEach((k, j) => {
      const g = glide(`${b.scope || ''}plan:${f.id}:${k}:${key}`, 1, b.clock || 0, { dur: 1.4 });
      const sx = 3 + PLAN_PARTS.indexOf(k) * 14 + 1; const sy = top + 5.2;
      if (!b.bodies) disc(ctx, F, sx + (30 + j * 10 - sx) * g, sy + (y - sy) * g, 1, PLAN_INK[k]);
      word(ctx, F, k, 32 + j * 10, y, 2.0, { color: TEXT, maxW: 8 });
    });
  });
}

/* ==================================================================
   THE SAMPLE CARD
   ================================================================== */

const piece = (id, label, at, props, extra = {}) => ({ id, kind: 'smp', label, at, props, ...extra });
/** Black ink for the strip. `ran` is kept on the card once it has been run. */
export const inkCard = (id, at, { ran = null } = {}, extra = {}) => piece(id, 'Black ink', at, { pic: 'ink', ink: 'black', shown: 'on paper', ...(ran ? { ran } : {}) }, extra);
/** A dye, for ranking: a swatch and its name. */
export const dyeCard = (id, dye, at, extra = {}) => piece(id, DYE_NAME[dye], at, { pic: 'dot', colour: DYE_COLOUR[dye], dye }, extra);
/** A solid in water for the filter. */
export const mixCard = (id, mix, at, extra = {}) => piece(id, MIXTURES[mix].name, at, { pic: 'mix', mix, shown: 'in water' }, extra);
/** A solute for the boiling flask: a picture of the particles one formula unit makes in water. */
export const soluteCard = (id, solute, at, extra = {}) => piece(id, BOIL_SOLUTES[solute].label, at, { pic: 'solute', solute, ...(BOIL_SOLUTES[solute].shown ? { shown: BOIL_SOLUTES[solute].shown } : {}) }, extra);

const RECT = { hw: 10.2, hh: 9.5 };

/** Text lines under a card's picture. */
function linesOf(p) {
  const pr = p.props;
  return pr.shown ? [pr.shown] : [];
}

function paintSmp(ctx, p, state, o) {
  const box = slab(ctx, o, RECT, '#1d1a16');
  const sc = o.sc; const pr = p.props;
  const cx = o.x; const cy = box.y0 + 4.8 * sc;
  const dot = (dx, dy, r, fill, stroke = null) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(cx + dx * sc, cy + dy * sc, Math.max(1, r * sc), 0, Math.PI * 2); ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); } };
  if (pr.pic === 'ink') dot(0, 0, 2.5, '#2a2620', STEEL);
  else if (pr.pic === 'dot') dot(0, 0, 2.6, pr.colour, STEEL);
  else if (pr.pic === 'mix') {
    const m = MIXTURES[pr.mix];
    ctx.fillStyle = m.colour ? `${m.colour}77` : GLASS; ctx.fillRect(cx - 5 * sc, cy - 2.6 * sc, 10 * sc, 5.8 * sc);
    ctx.strokeStyle = STEEL; ctx.strokeRect(cx - 5 * sc, cy - 2.6 * sc, 10 * sc, 5.8 * sc);
    if (m.sizeUm >= 11) for (let i = 0; i < 9; i++) { ctx.fillStyle = m.id === 'sand' ? '#b79a5f' : '#8a6a3f'; ctx.fillRect(cx + (-4 + (i % 5) * 1.9) * sc, cy + (0.9 + Math.floor(i / 5) * 1.3 - (i % 2) * 0.3) * sc, Math.max(1.5, 0.7 * sc), Math.max(1.5, 0.7 * sc)); }
  } else if (pr.pic === 'solute') {
    const i = BOIL_SOLUTES[pr.solute].i;
    const at = i === 1 ? [[0, 0, 1.7]] : i === 2 ? [[-1.7, 0, 1.2], [1.7, 0, 1.7]] : [[-3, 0.4, 1.3], [0, -0.4, 1.7], [3, 0.4, 1.3]];
    for (const [dx, dy, r] of at) dot(dx, dy, r, i === 1 ? '#b8afa0' : r > 1.5 ? '#5b7a32' : '#a39b8c', STEEL);
  }
  const lines = linesOf(p);
  const size = Math.max(6.2, 2.0 * sc);
  let y = box.y0 + box.h - (1.9 + lines.length * 3.1 + 1.2) * sc;
  say(ctx, p.label, o.x, y, size, { align: 'center', weight: 700, maxW: box.w - 2 * sc }); y += 3.4 * sc;
  for (const l of lines) { say(ctx, l, o.x, y, Math.max(5.8, 1.7 * sc), { align: 'center', color: DUST, maxW: box.w - 2 * sc }); y += 3.1 * sc; }
}

registerPiece('smp', {
  kind: { r: 7.5, rect: RECT, nojoin: true },
  paint: paintSmp,
  faceKey: p => `smp|${p.label}|${p.props.pic}|${p.props.mix ?? ''}|${JSON.stringify(p.props.ran ?? '')}|${JSON.stringify(p.props.poured ?? '')}|${p.props.shown ?? ''}`,
  printed: p => String(p.label)
});

registerFixture('strip', { paint: paintStrip, run: runStrip });
registerFixture('filter', { paint: paintFilter, run: runFilter });
registerFixture('still', { paint: paintStill, run: runStill });
registerFixture('boiler', { paint: paintBoiler, run: runBoiler });
registerFixture('plan', { paint: paintPlan });

/* ------------------------------------------------------------------
   TOUR WORDS (three beats each: what it is, what to do with it, what it tells you)
   ------------------------------------------------------------------ */

addTourText({
  'matter:strip': {
    title: 'Paper strip', dials: false,
    text: 'A strip of paper stands in a jar of liquid, with a ruler beside it in centimetres and a start line at zero. Drag an ink card into the slot, then press "Run Strip": the liquid climbs the paper and carries each dye as a horizontal band. Where each dye band stops on the ruler, and how far the solvent front (the wet edge of the liquid) got, are the readings. Where a dial lists solvents, the dial picks which strip runs.'
  },
  'matter:filter': {
    title: 'Filter', dials: false,
    text: 'A funnel holds a sheet of filter paper over a cup. Drag a mixture card into the slot and press "Pour Through". Watch whether grains stay trapped on the filter paper or pass right through into the cup.'
  },
  'matter:still': {
    title: 'Still', dials: false,
    text: 'A heated flask holds a mixture of three liquids connected to a column and three collection vials. Press "Boil & Collect" to heat the flask, vaporize the next fraction, and condense it into the next vial. Each vial is colored by the liquids collected, and the temperature shows the vapor temperature.'
  },
  'matter:boiler': {
    title: 'Boiling flask', dials: false,
    text: 'A flask of 1.00 kg of water has a thermometer beside it with a line where plain water boils. Drag a solute card into the slot, set how many moles are dissolved with the dial, and press "Boil" to watch the particles crowd the surface and raise the boiling point.'
  }
}, {
  smp: ['Sample cards', 'Each card is a sample to test in an instrument: an ink, a mixture, a dye, or a solute. Drag one into a slot, onto the rail, or into a tray.']
});
