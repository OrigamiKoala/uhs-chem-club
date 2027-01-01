/**
 * quests/bench-checks.js — what the second set of optional olympiad benches share: how a chosen card or a typed number is judged, and the
 * scripts of a player's own actions. A quest file then holds its chemistry, its words and its numbers.
 *
 *   judgeCard({ right, none, wrong })            wrong: { cardId: 'why, from the bench' }
 *   judgeNumber({ entry, want, tol, none, cases, other })
 *                                                cases: [[value, message, tolerance?], ...], tried in order after the right answer
 *   judgePrediction                              any card clears; a prediction is never graded
 */

import { entryNumber } from '../engine/stagerunner.js';
import { picked, near } from './bench-shapes.js';

const text = (m, state) => (typeof m === 'function' ? m(state) : m);

export const judgeCard = ({ right, none = 'Choose an answer.', wrong = {}, before = null }) => state => {
  const wait = before?.(state);
  if (wait) return { ok: false, notYet: true, msg: wait };
  const card = picked(state);
  if (!card) return { ok: false, notYet: true, msg: none };
  if (card.id === right) return { ok: true };
  return { ok: false, msg: text(wrong[card.id], state) };
};

export const judgeNumber = ({ entry, want, tol = 0.02, none = 'Type a number.', cases = [], other, before = null }) => state => {
  const wait = before?.(state);
  if (wait) return { ok: false, notYet: true, msg: wait };
  const v = entryNumber(state.table, entry);
  if (Number.isNaN(v)) return { ok: false, notYet: true, msg: none };
  if (near(v, want, tol)) return { ok: true };
  for (const [value, msg, t = tol] of cases) if (near(v, value, t)) return { ok: false, msg };
  return { ok: false, msg: text(other, state) };
};

export const judgePrediction = state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' });

/* ---- the player's own actions, for a stage's scripted solution and its scripted miss ---- */
export const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
export const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
export const run = fixture => ({ run: { fixture } });
export const typed = (entry, value) => ({ type: { entry, value: String(value) } });
/** Which piece stands in a slot, or null. */
export const inSlot = (state, slot) => Object.values(state.table.pieces).find(p => p.zone === `slot:${slot}`)?.id || null;
