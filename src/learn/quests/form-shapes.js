/**
 * quests/form-shapes.js — what the structure benches' quest files share over `bench-shapes.js`: their tables on the `form` kit, the three
 * actions their scripts are written in, and the mount every quest has.
 */

import { createRunner, stateFromScript } from '../engine/stagerunner.js';
import { stmt } from '../table/kits/heat.js';
import { formTable } from '../table/kits/form.js';
import { choiceShape, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from './bench-shapes.js';

export { typedCheck, choiceCheck, picked, CHOICE_AT, TYPED_AT } from './bench-shapes.js';
export { dialAt } from '../table/kits/graph-draw.js';

export const widget = { type: 'table', label: 'The bench' };
const parked = { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } };

/** A stage answered by typing a number, or by the instrument's own cells. */
export const typedOn = fixture => formTable({ fixtures: [fixture] }, { ...TYPED_BOUNDS, recorder: parked });
/** A stage answered from the choice bar: `cards` [[id, text], ...]. Spread into the stage. */
export function choiceOn(cards, fixture, label = 'Answer') {
  const shape = choiceShape(stmt, cards, label);
  return { choice: shape.choice, table: formTable({ pieces: shape.pieces, zones: shape.zones, fixtures: [fixture] }, CHOICE_BOUNDS) };
}

export const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
export const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
export const typed = (entry, value) => ({ type: { entry, value } });

/** What each quest file exports to be opened and checked. */
export function opened(STAGES, DEBRIEF) {
  return {
    stateFor: (i, overrides) => stateFromScript(STAGES[i], overrides),
    mount(container, ctx) {
      const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState: () => ({}), toolNoteFor: () => null, onLoad() {} });
      runner.start();
      return { dispose: () => runner.dispose() };
    }
  };
}
