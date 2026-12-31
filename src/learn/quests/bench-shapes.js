/**
 * quests/bench-shapes.js — the two table shapes most of the optional olympiad benches use, so a quest file holds chemistry and not coordinates.
 *
 *   choiceShape(stmt, cards, slot)   one instrument with a row of statement cards answered from the choice bar over Submit. `cards` is
 *                                    [[id, text], ...]; returns { choice, pieces, zones } to spread into the stage and its table.
 *   CHOICE_BOUNDS, CHOICE_AT         the table round it, and where the instrument stands (120 x 64).
 *   TYPED_BOUNDS, TYPED_AT           the table of a stage answered by typing a number.
 *   picked(state)                    the card chosen, or null.
 */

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
