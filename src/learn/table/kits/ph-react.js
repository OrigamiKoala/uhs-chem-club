/**
 * kits/ph-react.js — the reaction close-up (`phreact`), registered on the ph kit. Verdigris's `q5-salts` 1, 3 and 4 (what neutralization
 * does to the particles), following a mixing flask (`phneut`, `ph-mix.js`).
 *
 * Ten units of what the flask held, each drawn as its particle, with the ions that never react (Cl⁻ of the acid, Na⁺ of the jug, or the
 * reverse) in a row beside them. Every pour drops the jug's particles in from the top, one for each unit it uses up, and plays what each one
 * does to the unit it lands on:
 *   HCl flask      H₃O⁺ + OH⁻   → the proton moves to OH⁻ → two H₂O
 *   acetic acid    CH₃COOH + OH⁻ → the proton moves to OH⁻ → CH₃COO⁻ + H₂O
 *   ammonia        NH₃ + H₃O⁺   → the proton moves to NH₃  → NH₄⁺ + H₂O
 * Once every unit has reacted, what is poured next has nothing to react with and stays as it fell. Na⁺ and Cl⁻ drop in or stand by and never
 * change. The counts are the planner's (`ph-read.js` `mixOf`): one drawn unit is a tenth of what the flask held at the start.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './ph-registry.js';
import { frameOf } from './matter-draw.js';
import { put, ball, H_INK, OH_INK, ACID_INK, BASE_INK } from './ph-flask.js';
import { mixOf } from './ph-read.js';
import { WATER_INK } from './ph-pour.js';
import { PROTON_INK } from './ph-pairs.js';
import { lensFrame, keyRow, memo, ease, clamp01 } from './ph-lens.js';
import { speciesKey } from '../../engine/molecules3d.js';
import { addTourText } from '../tour.js';

const DIM = PLATE_COLORS.dim;
const NA_INK = '#a3705f';
const CL_INK = '#7fa38a';
const WIN_TOP = 6.5;
const UNITS = 10;
const FALL = 0.9; const HOP = 0.45;

/** What each flask's unit is, what the jug brings, and what they make. */
export const REACTIONS = {
  strongAcid: { unit: ['H₃O⁺', H_INK, 'H3O+'], drop: ['OH⁻', OH_INK, 'OH-'], made: ['H₂O', WATER_INK, 'H2O'], madeAlso: ['H₂O', WATER_INK, 'H2O'], stand: ['Cl⁻', CL_INK], comes: ['Na⁺', NA_INK], toDrop: true },
  weakAcid: { unit: ['CH₃COOH', ACID_INK, 'CH3COOH'], drop: ['OH⁻', OH_INK, 'OH-'], made: ['CH₃COO⁻', BASE_INK, 'CH3COO-'], madeAlso: ['H₂O', WATER_INK, 'H2O'], stand: null, comes: ['Na⁺', NA_INK], toDrop: true },
  weakBase: { unit: ['NH₃', BASE_INK, 'NH3'], drop: ['H₃O⁺', H_INK, 'H3O+'], made: ['NH₄⁺', ACID_INK, 'NH4+'], madeAlso: ['H₂O', WATER_INK, 'H2O'], stand: null, comes: ['Cl⁻', CL_INK], toDrop: false }
};

/** Drawn units: reacted (of 10) and the jug's particles left over with nothing to react with. */
export function reactCounts(src) {
  const r = mixOf(src);
  // Rounded down, so a unit is drawn unreacted while any of it is left.
  const brought = Math.floor(UNITS * (r.nT / r.nA) + 1e-9);
  return { reacted: Math.min(UNITS, brought), spare: Math.max(0, brought - UNITS), pours: r.k, brought };
}

function layout(x, y, ww, wh) {
  // Units on two rows of five in the left two thirds; spare and standing ions in the right third.
  const lw = ww * 0.64;
  const cw = (lw - 1.2) / 5; const ch = (wh - 1.2) / 2;
  const unit = i => ({ x: x + 0.6 + (i % 5 + 0.5) * cw, y: y + 0.6 + (Math.floor(i / 5) + 0.5) * ch });
  const rx = x + lw; const rw = ww - lw;
  const sw = (rw - 1.2) / 5; const sh = (wh - 1.2) / 4;
  const side = i => ({ x: rx + 0.6 + (i % 5 + 0.5) * sw, y: y + 0.6 + (Math.floor(i / 5) % 4 + 0.5) * sh });
  return { unit, side, R: Math.min(cw / 2, ch) * 0.34, r: Math.min(sw, sh) * 0.3, cw };
}

function paintReact(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const w = f.size.w;
  const x = 2; const y = WIN_TOP; const ww = w - 4; const wh = p.wh;
  lensFrame(ctx, F, x, y, ww, wh);
  const src = state.fixtures?.[p.of];
  if (!src) return;
  const rx = REACTIONS[src.props.neut.type];
  const now = reactCounts(src);
  const clock = b.clock || 0;
  const m = memo(f, b);
  // A pour that has just been made plays from the counts before it; the first sight of the flask plays nothing.
  if (m.pours == null || now.pours < m.pours) { m.pours = now.pours; m.prev = now; m.at = -99; }
  if (now.pours > m.pours) { m.prev = { ...m.last }; m.pours = now.pours; m.at = clock; }
  m.last = now;
  const prev = m.prev && m.at > -99 ? m.prev : now;
  const u = clock - m.at;
  const L = layout(x, y, ww, wh);
  const jig = (i, s = 0.08) => ({ x: Math.sin(clock * 2.1 + i * 1.7) * s * L.cw, y: Math.cos(clock * 1.8 + i * 2.3) * s * L.cw });
  const drop = (from, to, t) => ({ x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t });
  const top = i => ({ x: x + 1.5 + ((i * 7) % 12) / 12 * (ww * 0.6), y: y + 0.6 });
  // The units: whole, reacted, or reacting now (a jug particle falls onto it, then the proton moves).
  for (let i = 0; i < UNITS; i++) {
    const c = L.unit(i); const j = jig(i);
    const at = { x: c.x + j.x, y: c.y + j.y };
    const fresh = i >= prev.reacted && i < now.reacted;
    const tFall = fresh ? clamp01((u - 0.15 * (i - prev.reacted)) / FALL) : 1;
    const tHop = fresh ? clamp01((u - 0.15 * (i - prev.reacted) - FALL) / HOP) : 1;
    const done = i < now.reacted && tHop >= 1;
    const pair = { x: at.x + L.R * 1.9, y: at.y };
    if (!done) {
      ball(ctx, F.x(at.x), F.y(at.y), Math.max(1.4, F.len(L.R)), rx.unit[1]);
      if (fresh) {
        const d = drop(top(i), pair, ease(tFall));
        ball(ctx, F.x(d.x), F.y(d.y), Math.max(1.3, F.len(L.R * 0.9)), rx.drop[1]);
        if (tHop > 0) {
          const pf = rx.toDrop ? at : pair; const pt = rx.toDrop ? pair : at;
          ball(ctx, F.x(pf.x + (pt.x - pf.x) * ease(tHop)), F.y(pf.y + (pt.y - pf.y) * ease(tHop)), Math.max(1, F.len(L.R * 0.42)), PROTON_INK);
        }
      }
    } else {
      ball(ctx, F.x(at.x), F.y(at.y), Math.max(1.4, F.len(L.R)), rx.made[1]);
      ball(ctx, F.x(pair.x), F.y(pair.y), Math.max(1.3, F.len(L.R * 0.9)), rx.madeAlso[1]);
    }
  }
  // The side: ions that never react, and jug particles left with nothing to react with.
  let k = 0;
  const side = (ink, n, fallFrom = -1) => {
    for (let i = 0; i < n && k < 20; i++, k++) {
      const c = L.side(k); const j = jig(40 + k, 0.05);
      let at = { x: c.x + j.x, y: c.y + j.y };
      if (fallFrom >= 0 && i >= fallFrom) {
        const t = ease(clamp01((u - 0.1 * (i - fallFrom)) / FALL));
        at = drop({ x: at.x, y: y + 0.6 }, at, t);
      }
      ball(ctx, F.x(at.x), F.y(at.y), Math.max(1.2, F.len(L.r)), ink);
    }
  };
  if (rx.stand) side(rx.stand[1], UNITS);
  side(rx.comes[1], now.brought, prev.brought);
  side(rx.drop[1], now.spare, prev.spare);
  const size = F.size(2.0, 6.0);
  const items = [[rx.unit[1], rx.unit[0]], [rx.drop[1], rx.drop[0]], [rx.made[1], rx.made[0]]];
  if (rx.made[0] !== 'H₂O') items.push([WATER_INK, 'H₂O']);
  if (rx.stand) items.push([rx.stand[1], rx.stand[0]]);
  items.push([rx.comes[1], rx.comes[0]], [PROTON_INK, 'H⁺ moving']);
  let ly = keyRow(ctx, F, 2, y + wh + 2.8, w - 2, items, size);
  ly += 3.4;
  put(ctx, now.pours ? 'One drawn unit is a tenth of what the flask held. Only the water each reaction makes is drawn.' : 'Pour to watch what the jug’s particles do.', F.x(2), F.y(ly), F.size(1.9, 5.8), { align: 'left', color: DIM, maxW: F.len(w - 4) });
}

function speciesOf(f) {
  const rx = REACTIONS[f.props.type];
  const map = new Map();
  for (const e of [rx.unit, rx.drop, rx.made, rx.madeAlso]) if (e[2]) map.set(e[1].toLowerCase(), e[2]);
  if (!map.has(WATER_INK)) map.set(WATER_INK, 'H2O');
  map.set(NA_INK, speciesKey('Na⁺')); map.set(CL_INK, speciesKey('Cl⁻'));
  return d => map.get(String(d.color).toLowerCase()) || null;
}

registerFixture('phreact', { bodies3d: true, paint: paintReact, inkSpecies: speciesOf, live: () => true });

/** A reaction close-up following the mixing flask `of`; `type` is that flask's analyte type (`strongAcid`, `weakAcid`, `weakBase`). */
export function reactFixture(id, at, { of, type, w = 84, wh = 15, label = 'Reaction close-up' } = {}) {
  const h = Math.round((WIN_TOP + wh + 11.5) * 10) / 10;
  return {
    id, kind: 'phreact', label, at: { ...at }, size: { w, h }, noRun: true,
    dials: { x: { min: 0, max: 1, step: 1, value: 0, label: 'View' } },
    props: { hidden: ['x'], backdrop: true, of, type, wh }
  };
}

addTourText({
  'ph:phreact': {
    title: 'Reaction close-up', dials: false,
    text: 'Each pour drops the jug’s particles in here. Watch where each proton goes.'
  }
}, {});
