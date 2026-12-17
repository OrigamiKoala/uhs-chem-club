/**
 * _shared.js — what Bellows' benches have in common: the bench widget, the script helpers, and the predict stage.
 *
 * A PREDICT STAGE (`engine/predict.js`, plan `docs/plans/bellows-world.md`) is its own part of the bench: it shows only the question and
 * the guesses, as statement cards that go in one slot, and NO instrument. The player cannot go on until a card is in the slot; the card is
 * remembered (`remember`) and comes back in the NEXT stage's prompt and reward. It is never graded and cannot be changed after the result.
 *
 * Not a quest: nothing here is on the chart.
 */

import { gasTable, stmt, whereIs } from '../../table/kits/gas.js';
import { remember, recall } from '../../engine/predict.js';

export const widget = { type: 'table', label: 'The bench' };

/** Script steps (a player's own actions), the same words every Bellows quest uses. */
export const put = (piece, to) => ({ place: { piece, to } });
export const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
export const mark = ids => ids.map(id => ({ flip: id }));
export const sort = spec => Object.entries(spec).map(([id, tray]) => put(id, `tray:${tray}`));

/** The card standing in slot `slotId`, or null. */
export function cardIn(t, slotId) {
  return Object.values(t.pieces).find(p => p.zone === `slot:${slotId}`) || null;
}

/** Statement cards for a guess or a verdict, stacked in a column: `items` is `[[id, label], ...]`. */
export function cardColumn(items, { x = 19, y0 = null, pitch = 11.5 } = {}) {
  const start = y0 ?? (26 - ((items.length - 1) * pitch) / 2);
  return items.map(([id, label], i) => stmt(id, label, { x, y: start + i * pitch }));
}

/** Compact hidden choice column on the right of an instrument (`choice: { slot, options }` hides it in `viewOf`). Slot sits below cards so its label stays clear. */
export function choiceColumn(items, { x = 96, slotId = 'answer', slotLabel = 'Answer', cardY0 = null, pitch = null, slotY = null } = {}) {
  const n = items.length;
  const p = pitch ?? (n >= 4 ? 13.2 : 13.5);
  const y0 = cardY0 ?? (n >= 4 ? 8 : 9);
  const sy = slotY ?? Math.round((y0 + (n - 1) * p + 11.5) * 10) / 10;
  return {
    pieces: items.map(([id, label], i) => stmt(id, label, { x, y: y0 + i * p })),
    slot: { id: slotId, label: slotLabel, at: { x, y: sy }, size: { w: 34, h: 9 } }
  };
}

/**
 * The table of a predict stage: the guesses as cards on the left, one slot on the top right, and optional fixed sample
 * tank(s) below the slot so the live table (`viewOf` hides choice cards and slot) shows what the prediction is about.
 */
export function predictTable(items, { slot = 'predict', label = 'Prediction', props = [] } = {}) {
  const four = items.length >= 4;
  const w = four ? 84 : 80;
  const h = four ? 58 : 52;
  const y0 = four ? 8 : 10;
  const pitch = four ? 13.5 : 14;
  const placedProps = props.map((p, i) => ({
    ...p,
    at: props.length === 1 ? { x: 60, y: 36 } : { x: 52 + i * 16, y: 36 }
  }));
  return gasTable({
    pieces: [...cardColumn(items, { x: 20, y0, pitch }), ...placedProps],
    zones: { slots: [{ id: slot, label, at: { x: 60, y: 12 }, size: { w: 34, h: 9 } }] }
  }, { w, h });
}

/** The check, onClear and reward-verdict wiring of a predict stage, so every quest's is the same. */
export function predictStage({ key, title, prompt, items, hints, reward, slot = 'predict', label = 'Prediction', props = [] }) {
  return {
    title,
    predict: true,
    prompt,
    // The guesses are given from the choice bar (`table/choice.js`), not dragged.
    choice: { slot, options: items.map(i => i[0]) },
    widget,
    table: predictTable(items, { slot, label, props }),
    hints,
    check(state) {
      if (!cardIn(state.table, slot)) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = cardIn(state.table, slot);
      if (card) remember(key, card.id);
    },
    reward
  };
}

/** The player's remembered guess for a quest, as `{id, label}` among `items`, or null. */
export function guessOf(key, items) {
  const id = recall(key);
  const hit = items.find(([i]) => i === id);
  return hit ? { id: hit[0], label: hit[1] } : null;
}

/**
 * ANSWER CARDS: a figure to lay in one slot, for a stage whose answer is worked out and cannot be built. `items` is `[[id, label, value], ...]`;
 * the cards stand two by two under the slot, the way a predict stage's guesses do, and `answerOf` reads the figure of the card laid.
 */
export function answerCards(items, { x = 90, y = 44.5 } = {}) {
  return items.map(([id, label], i) => stmt(id, label, { x: x + (i % 2) * 38, y: y + Math.floor(i / 2) * 13 }));
}
export const answerSlot = (label = 'Your figure') => ({ id: 'answer', label, at: { x: 109, y: 27 }, size: { w: 38, h: 12 } });
export function answerOf(t, items) {
  const card = cardIn(t, 'answer');
  const hit = card && items.find(i => i[0] === card.id);
  return hit ? hit[2] : null;
}

/** A script step that types `value` in the stage's number field `id` (`stage.entry`; read with `entryNumber` from the stage runner). */
export const typed = (id, value) => ({ type: { entry: id, value: String(value) } });

/** The number in a stage's field when a minus sign is allowed (a percentage error): "−1.7", "-1.7 %" and "1,7" are read as numbers; NaN when empty. */
export function entrySigned(t, id) {
  const x = String(t.entries?.[id] ?? '').trim().replace('\u2212', '-').replace(',', '.').replace('%', '').trim();
  return x === '' ? NaN : Number(x);
}

/** Direct prompt without prediction echo text. */
export const youPredicted = (key, items, rest, plain) => plain;

export { whereIs };
