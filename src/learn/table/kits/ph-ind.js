/**
 * kits/ph-ind.js — the dye close-up (`phind`), registered on the ph kit. Verdigris's `q6-titrate` 5 (what an indicator is doing when it
 * changes colour), following the burette's first flask (`phburette`).
 *
 * An indicator is a weak acid whose two forms have two colours: HIn, the dye molecule holding its proton, and In⁻, the same molecule
 * without it. Twenty molecules of the dye the "Dye" dial picks. The share without the proton is the planner's at the flask's pH
 * (`phdata.js` `indicatorShare`, from the dye's pKa); the molecules trade protons while that share holds (`phmotion.js` `windowAt`): one
 * gives its proton to an OH⁻ beside it (which becomes water), another takes one from an H₃O⁺ (which becomes water). The solution's colour
 * is the two colours mixed in that share, so the colour changes only over the pH range where the share moves, about the dye's pKa.
 * The bench says the dye is drawn far larger and more plentiful than the trace a flask holds.
 */

import { PLATE_COLORS } from '../../engine/plates.js';
import { registerFixture } from './ph-registry.js';
import { frameOf } from './matter-draw.js';
import { put, ball, H_INK, OH_INK } from './ph-flask.js';
import { buretteRead, INDICATOR_INK, indicatorColour } from './ph-burette.js';
import { INDICATORS, indicatorShare, fmt } from '../../engine/phdata.js';
import { windowAt, shuffle } from '../../engine/phmotion.js';
import { WATER_INK } from './ph-pour.js';
import { PROTON_INK } from './ph-pairs.js';
import { lensFrame, keyRow } from './ph-lens.js';
import { addTourText } from '../tour.js';

const DIM = PLATE_COLORS.dim;
const TEXT = PLATE_COLORS.text;
const STEEL = PLATE_COLORS.steel;
const N = 20; const COLS = 10;
const WIN_TOP = 6.5;
const ORDER = shuffle(N, 13);

/** The dye on the dial and how many of its molecules have given their proton up, at the flask's pH. */
export function indRead(state, f) {
  const p = f.props;
  const id = p.dyes[Math.round(f.dials.dye.value) - 1];
  const r = buretteRead(state, p.of);
  const pH = r.samples[0].pH;
  const share = indicatorShare(INDICATORS[id], pH);
  return { id, pH, share, without: Math.round(N * share) };
}

function paintInd(ctx, f, state, b) {
  const F = frameOf(b);
  const p = f.props;
  const w = f.size.w;
  const x = 2; const y = p.winTop; const ww = w - 4; const wh = p.wh;
  lensFrame(ctx, F, x, y, ww, wh);
  if (!state.fixtures?.[p.of]) return;
  const r = indRead(state, f);
  const [inkHIn, inkIn] = INDICATOR_INK[r.id];
  const clock = b.clock || 0;
  const cells = windowAt(N, r.without, 13, clock, ORDER);
  const cw = (ww - 1.2) / COLS; const ch = (wh - 1.2) / 2;
  const R = Math.min(cw, ch) * 0.26;
  cells.forEach((c, i) => {
    const at = { x: x + 0.6 + (i % COLS + 0.42 + c.wx * 0.5) * cw, y: y + 0.6 + (Math.floor(i / COLS) + 0.55 + c.wy * 0.5) * ch };
    // The proton's seat on the molecule, and the partner a trade is made with (an OH⁻ takes it, an H₃O⁺ gives it).
    const seat = { x: at.x + R * 1.05, y: at.y - R * 0.85 };
    const partner = { x: at.x + R * 2.4, y: at.y - R * 1.9 };
    const hasH = c.dir === 0 ? !c.ion : c.dir === 1 ? c.p < 0.5 : c.p >= 0.5;
    ball(ctx, F.x(at.x), F.y(at.y), Math.max(1.4, F.len(R)), hasH ? inkHIn : inkIn);
    if (c.dir !== 0) {
      // The partner stands by for the trade: OH⁻ before it takes the proton, water after; H₃O⁺ before it gives one, water after.
      const before = c.p < 0.5;
      const ink = c.dir === 1 ? (before ? OH_INK : WATER_INK) : (before ? H_INK : WATER_INK);
      ball(ctx, F.x(partner.x), F.y(partner.y), Math.max(1.1, F.len(R * 0.7)), ink);
      const t = Math.min(1, Math.max(0, (c.p - 0.3) / 0.4));
      const from = c.dir === 1 ? seat : partner; const to = c.dir === 1 ? partner : seat;
      if (t > 0 && t < 1) ball(ctx, F.x(from.x + (to.x - from.x) * t), F.y(from.y + (to.y - from.y) * t), Math.max(0.9, F.len(R * 0.38)), PROTON_INK);
      else if (hasH) ball(ctx, F.x(seat.x), F.y(seat.y), Math.max(0.9, F.len(R * 0.38)), PROTON_INK);
    } else if (hasH) ball(ctx, F.x(seat.x), F.y(seat.y), Math.max(0.9, F.len(R * 0.38)), PROTON_INK);
  });
  const size = F.size(2.0, 6.0);
  const ind = INDICATORS[r.id];
  let ly = keyRow(ctx, F, 2, y + wh + 2.8, w - 2, [[inkHIn, `HIn (${ind.acidColour})`], [inkIn, `In⁻ (${ind.baseColour})`], [PROTON_INK, 'H⁺'], [OH_INK, 'OH⁻'], [H_INK, 'H₃O⁺'], [WATER_INK, 'H₂O']], size);
  ly += 3.6;
  put(ctx, `Flask pH ${fmt(r.pH, 2)}:  ${N - r.without} hold H⁺,  ${r.without} gave it up`, F.x(2), F.y(ly), F.size(2.2, 6.4), { align: 'left', color: TEXT, weight: 700, maxW: F.len(ww - 14) });
  // The colour those molecules give the flask, the two colours mixed in that share.
  ctx.fillStyle = indicatorColour(r.id, r.pH); ctx.fillRect(F.x(w - 12), F.y(ly - 1.6), F.len(10), F.len(3.2));
  ctx.strokeStyle = STEEL; ctx.strokeRect(Math.round(F.x(w - 12)) + 0.5, Math.round(F.y(ly - 1.6)) + 0.5, Math.round(F.len(10)), Math.round(F.len(3.2)));
  ly += 3.4;
  put(ctx, 'HIn: a dye molecule holding its proton. In⁻: the same molecule without it.', F.x(2), F.y(ly), F.size(1.9, 5.8), { align: 'left', color: DIM, maxW: F.len(ww) });
  ly += 3.0;
  put(ctx, 'Drawn far larger and more plentiful than in a real flask.', F.x(2), F.y(ly), F.size(1.9, 5.8), { align: 'left', color: DIM, maxW: F.len(ww) });
}

registerFixture('phind', { bodies3d: true, paint: paintInd, inkSpecies: () => d => (String(d.color).toLowerCase() === WATER_INK ? 'H2O' : String(d.color).toLowerCase() === OH_INK ? 'OH-' : String(d.color).toLowerCase() === H_INK ? 'H3O+' : null), live: () => true });

/** A dye close-up following the burette `of`'s first flask; `dyes` are the indicator ids its "Dye" dial picks between. */
export function indFixture(id, at, { of, dyes, w = 84, wh = 13, label = 'Dye close-up' } = {}) {
  const winTop = 10.5 + 7.2;
  const h = Math.round((winTop + wh + 21) * 10) / 10;
  return {
    id, kind: 'phind', label, at: { ...at }, size: { w, h }, noRun: true,
    dials: { dye: { min: 1, max: dyes.length, step: 1, value: 1, label: 'Dye', labels: dyes.map(d => INDICATORS[d].name) } },
    props: { top: 10.5, backdrop: true, of, dyes: [...dyes], wh, winTop }
  };
}

addTourText({
  'ph:phind': {
    title: 'Dye close-up', dials: false,
    text: 'Pick a dye with the dial. Watch its molecules hold or give up a proton.'
  }
}, {});
