/**
 * quests/bench-shapes.js — the two table shapes most of the optional olympiad benches use, so a quest file holds chemistry and not coordinates.
 *
 *   choiceShape(stmt, cards, slot)   one instrument with a row of statement cards answered from the choice bar over Submit. `cards` is
 *                                    [[id, text], ...]; returns { choice, pieces, zones } to spread into the stage and its table.
 *   CHOICE_BOUNDS, CHOICE_AT         the table round it, and where the instrument stands (120 x 64).
 *   TYPED_BOUNDS, TYPED_AT           the table of a stage answered by typing a number.
 *   picked(state)                    the card chosen, or null.
 *   typedNumber(state, id)           the number typed, whichever minus sign was used (NaN when the field is empty).
 *   typedCheck(id, want, {...})      a stage's whole `check` for one typed number: its tolerance, and what to say about each likely slip.
 *   choiceCheck(want, says, ask)     the same for a stage answered from the choice bar.
 */

import { entryNumber } from '../engine/stagerunner.js';

const STRIP = { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } };
export const CHOICE_BOUNDS = Object.freeze({ w: 148, h: 88, recorder: STRIP });
export const CHOICE_AT = Object.freeze({ x: 74, y: 35 });
export const TYPED_BOUNDS = Object.freeze({ w: 126, h: 72 });
export const TYPED_AT = Object.freeze({ x: 63, y: 34 });

export function choiceShape(stmt, cards, label = 'Answer') {
  const step = 100 / cards.length;
  return {
    choice: { slot: 'ans', options: cards.map(c => c[0]) },
    pieces: cards.map(([id, text], i) => stmt(id, text, { x: 6 + step * (i + 0.5), y: 75 })),
    zones: { slots: [{ id: 'ans', label, at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }] }
  };
}

export const picked = state => Object.values(state.table.pieces).find(p => p.zone === 'slot:ans') || null;

/** Whether a typed number is the answer, within a relative tolerance (2% unless given). */
export const near = (v, want, tol = 0.02) => Math.abs(v - want) <= Math.abs(want) * tol;

export function typedNumber(state, id) {
  const t = String(state.table.entries?.[id] ?? '').trim().replace('−', '-');
  return t === '' ? NaN : entryNumber({ entries: { [id]: t } }, id);
}

/**
 * `tol` is relative, `abs` an absolute margin used in its place (a pH, a voltage). `misses` is [[value, message, tol?], ...], tried in order;
 * `other` answers everything else.
 */
export function typedCheck(id, want, { ask, tol = 0.02, abs = null, misses = [], other }) {
  const hit = (v, w, t = tol) => (abs != null ? Math.abs(v - w) <= abs + 1e-9 : near(v, w, t));
  return state => {
    const v = typedNumber(state, id);
    if (Number.isNaN(v)) return { ok: false, notYet: true, msg: ask };
    if (hit(v, want)) return { ok: true };
    for (const [w, msg, t] of misses) if (hit(v, w, t)) return { ok: false, msg };
    return { ok: false, msg: other };
  };
}

export const choiceCheck = (want, says, ask = 'Choose an answer.') => state => {
  const card = picked(state);
  if (!card) return { ok: false, notYet: true, msg: ask };
  return card.id === want ? { ok: true } : { ok: false, msg: says[card.id] };
};
