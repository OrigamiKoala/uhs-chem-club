/**
 * kits/ph-titr.js — the titration close-up (`phtitr`), registered on the ph kit. Verdigris's `q6-titrate` 1, 3, 4 and 6, following the
 * burette (`phburette`, `ph-burette.js`): one window for each flask it names.
 *
 * Ten units of the acid the flask started with. Each pour drops OH⁻ in from the top, one for each unit's worth the pour brings, and each
 * takes a proton from an acid unit, leaving a water beside it:
 *   strong acid   H₃O⁺ + OH⁻    → 2 H₂O
 *   weak acid     HA + OH⁻      → A⁻ + H₂O         (half way, five HA and five A⁻)
 *   diprotic      H₂A → HA⁻ (every unit gives its first proton) → A²⁻ (then every unit its second)
 * When no unit has a proton left to give, the OH⁻ that falls in has nothing to react with and stays: that is where the meter jumps. The
 * counts are stoichiometric from the burette's volume (moles of OH⁻ in over moles of acid at the start), in tenths of the starting acid,
 * rounded down: a unit is drawn holding its proton while any of it is left, and spare OH⁻ appears a whole unit at a time; the small amounts the meter reads (the acid's own ionizing, acetate taking a
 * proton from water) are under one unit and are left to the meter and to the salt close-up of `q5-salts`.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './ph-registry.js';
import { frameOf } from './matter-draw.js';
import { put, ball, ionText, H_INK, OH_INK, ACID_INK, BASE_INK } from './ph-flask.js';
import { buretteRead } from './ph-burette.js';
import { WATER_INK } from './ph-pour.js';
import { PROTON_INK } from './ph-pairs.js';
import { lensFrame, keyRow, memo, ease, clamp01 } from './ph-lens.js';
import { addTourText } from '../tour.js';

const DIM = PLATE_COLORS.dim;
const TEXT = PLATE_COLORS.text;
const UNITS = 10;
const FALL = 0.8; const HOP = 0.4;
const TITLE_H = 4;
const DEEP_INK = '#4c8c64';

/** Each acid's forms, by how many protons a unit has given: [name, ink, 3D species]. */
export const TITR_ACIDS = {
  hcl: { forms: [['H₃O⁺', H_INK, 'H3O+'], ['H₂O', WATER_INK, 'H2O']] },
  acetic: { forms: [['CH₃COOH', ACID_INK, 'CH3COOH'], ['CH₃COO⁻', BASE_INK, 'CH3COO-']] },
  formic: { forms: [['HCOOH', ACID_INK, 'HCOOH'], ['HCOO⁻', BASE_INK, 'HCOO-']] },
  weak: { forms: [['HA', ACID_INK, null], ['A⁻', BASE_INK, null]] },
  sulfurous: { forms: [['H₂SO₃', ACID_INK, 'H2SO3'], ['HSO₃⁻', BASE_INK, 'HSO3-'], ['SO₃²⁻', DEEP_INK, 'SO3 2-']] }
};

/** Protons taken so far (in units, 0 to 10 × protons per molecule) and OH⁻ left with nothing to take, from the burette's volume. */
export function titrCounts(s, mL) {
  const np = s.analyte.type === 'diprotic' ? 2 : 1;
  const x = (s.ct * mL) / (s.c0 * s.V0);
  // A unit counts as still holding its proton while any of it does, and OH⁻ counts as spare only once a whole unit's worth is in: the window
  // never shows the acid gone before it is.
  const brought = Math.floor(UNITS * x + 1e-9);
  return { taken: Math.min(UNITS * np, brought), spare: Math.max(0, brought - UNITS * np), np };
}
const levelOf = (i, taken) => (i < taken ? 1 : 0) + (i < taken - UNITS ? 1 : 0);

function paintWin(ctx, F, x, y, ww, wh, acid, now, prev, u, clock) {
  lensFrame(ctx, F, x, y, ww, wh);
  const lw = ww * 0.66;
  const cw = (lw - 1.2) / 5; const ch = (wh - 1.2) / 2;
  const R = Math.min(cw / 2.4, ch * 0.36);
  const rw = ww - lw; const sw = (rw - 1.2) / 4; const sh = (wh - 1.2) / 3;
  const jig = (i, a = 0.08) => ({ x: Math.sin(clock * 2.1 + i * 1.7) * a * cw, y: Math.cos(clock * 1.8 + i * 2.3) * a * cw });
  const forms = TITR_ACIDS[acid].forms;
  // Which units are reacting now: the protons taken since the pour began, in the order they are taken.
  const fresh = [];
  for (let k = prev.taken; k < now.taken; k++) fresh.push(k);
  for (let i = 0; i < UNITS; i++) {
    const c = { x: x + 0.6 + (i % 5 + 0.3) * cw, y: y + 0.6 + (Math.floor(i / 5) + 0.5) * ch };
    const j = jig(i); const at = { x: c.x + j.x, y: c.y + j.y };
    const lvNow = levelOf(i, now.taken);
    const k = fresh.findIndex(t => t % UNITS === i);
    const tF = k < 0 ? 1 : clamp01((u - 0.12 * k) / FALL);
    const tH = k < 0 ? 1 : clamp01((u - 0.12 * k - FALL) / HOP);
    const lv = k >= 0 && tH < 1 ? lvNow - 1 : lvNow;
    // The water each proton taken has made, beside its unit (a strong acid's unit becomes a water itself).
    for (let q = 0; q < lv; q++) ball(ctx, F.x(at.x + R * (1.9 + q * 1.5)), F.y(at.y + (q ? R * 0.6 : 0)), Math.max(1.1, F.len(R * 0.7)), WATER_INK);
    ball(ctx, F.x(at.x), F.y(at.y), Math.max(1.4, F.len(R)), forms[Math.min(lv, forms.length - 1)][1]);
    if (k >= 0 && tH < 1) {
      const dest = { x: at.x + R * (1.9 + (lvNow - 1) * 1.5), y: at.y + (lvNow - 1 ? R * 0.6 : 0) };
      const from = { x: x + 1 + ((i * 7 + k * 3) % 11) / 11 * (lw - 2), y: y + 0.6 };
      const d = { x: from.x + (dest.x - from.x) * ease(tF), y: from.y + (dest.y - from.y) * ease(tF) };
      ball(ctx, F.x(d.x), F.y(d.y), Math.max(1.1, F.len(R * 0.7)), OH_INK);
      if (tH > 0) ball(ctx, F.x(at.x + (dest.x - at.x) * ease(tH)), F.y(at.y + (dest.y - at.y) * ease(tH)), Math.max(0.9, F.len(R * 0.36)), PROTON_INK);
    }
  }
  // OH⁻ with nothing left to react with: it stays where it falls.
  for (let i = 0; i < Math.min(now.spare, 12); i++) {
    const c = { x: x + lw + 0.6 + (i % 4 + 0.5) * sw, y: y + 0.6 + (Math.floor(i / 4) + 0.5) * sh };
    const j = jig(30 + i, 0.05);
    let at = { x: c.x + j.x, y: c.y + j.y };
    if (i >= prev.spare) { const t = ease(clamp01((u - 0.1 * (i - prev.spare)) / FALL)); at = { x: at.x, y: y + 0.6 + (at.y - y - 0.6) * t }; }
    ball(ctx, F.x(at.x), F.y(at.y), Math.max(1.1, F.len(Math.min(sw, sh) * 0.3)), OH_INK);
  }
}

function paintTitr(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const bur = state.fixtures?.[p.of];
  if (!bur) return;
  const r = buretteRead(state, p.of);
  const clock = b.clock || 0;
  const m = memo(f, b);
  if (m.tenths == null || r.tenths < m.tenths) { m.tenths = r.tenths; m.at = -99; m.prev = null; }
  if (r.tenths > m.tenths) { m.prevTenths = m.tenths; m.tenths = r.tenths; m.at = clock; }
  const u = clock - m.at;
  const n = p.windows.length;
  const gap = 2;
  const ww = (f.size.w - 4 - gap * (n - 1)) / n;
  const size = F.size(2.0, 6.0);
  let low = 0;
  p.windows.forEach((wdef, k) => {
    const s = r.samples[wdef.sample];
    const now = titrCounts(s, r.mL);
    const prev = m.at > -99 ? titrCounts(s, (m.prevTenths ?? r.tenths) / 10) : now;
    const x = 2 + k * (ww + gap);
    put(ctx, ionText(wdef.title || s.title), F.x(x), F.y(TITLE_H + 1.2), F.size(2.1, 6.2), { align: 'left', color: TEXT, weight: 700, maxW: F.len(ww) });
    const y = TITLE_H + 3.4;
    paintWin(ctx, F, x, y, ww, p.wh, wdef.acid, now, prev, u, clock);
    const forms = TITR_ACIDS[wdef.acid].forms;
    const items = forms.map(fm => [fm[1], fm[0]]);
    if (wdef.acid !== 'hcl') items.push([WATER_INK, 'H₂O']);
    items.push([OH_INK, 'OH⁻']);
    const ly = keyRow(ctx, F, x, y + p.wh + 2.8, x + ww, items, size);
    // The count of each form, read straight off the window.
    const counts = forms.map((fm, lv) => {
      let c = 0;
      for (let i = 0; i < UNITS; i++) if (levelOf(i, now.taken) === lv) c++;
      return `${ionText(fm[0])} ${c}`;
    }).filter((t, lv) => !(wdef.acid === 'hcl' && lv === 1));
    put(ctx, `${counts.join('  ')}  OH⁻ spare ${now.spare}`, F.x(x), F.y(ly + 3.4), F.size(2.1, 6.2), { align: 'left', color: TEXT, weight: 700, maxW: F.len(ww) });
    low = Math.max(low, ly + 3.4);
  });
  put(ctx, 'One drawn unit is a tenth of the acid at the start. Na⁺ and the flask’s other water not drawn.', F.x(2), F.y(low + 3.4), F.size(1.9, 5.8), { align: 'left', color: DIM, maxW: F.len(f.size.w - 4) });
}

function speciesOf(f) {
  const map = new Map([[WATER_INK, 'H2O'], [OH_INK, 'OH-']]);
  for (const w of f.props.windows) for (const fm of TITR_ACIDS[w.acid].forms) if (fm[2]) map.set(fm[1].toLowerCase(), fm[2]);
  return d => map.get(String(d.color).toLowerCase()) || null;
}

registerFixture('phtitr', { bodies3d: true, paint: paintTitr, inkSpecies: speciesOf, live: () => true });

/**
 * A titration close-up following the burette `of`. `windows`: [{ sample (the burette's flask index), acid (a key of `TITR_ACIDS`), title? }].
 */
export function titrFixture(id, at, { of, windows, w = 72, wh = 14, label = 'Flask close-up' } = {}) {
  const h = Math.round((TITLE_H + 3.4 + wh + 2.8 + 3.3 + 3.4 + 3.4 + 2.6) * 10) / 10;
  return {
    id, kind: 'phtitr', label, at: { ...at }, size: { w, h }, noRun: true,
    dials: { x: { min: 0, max: 1, step: 1, value: 0, label: 'View' } },
    props: { hidden: ['x'], backdrop: true, of, windows: windows.map(x => ({ ...x })), wh }
  };
}

addTourText({
  'ph:phtitr': {
    title: 'Flask close-up', dials: false,
    text: 'Each pour drops OH⁻ into the flask. Watch which particle it takes a proton from.'
  }
}, {});
