/**
 * tallow-rations.js — Tallow's field check (side lead `tallow-check`, docs/plans/side-leads/tallow.md).
 *
 * Gated on `unit01/q6-weigh` (counting by weight). The bench counts atoms by weighing them; this is the same
 * idea on a new case with no atoms in it: the raiders broke open a ration crate, nobody counted the packs, and
 * the crate and one pack can be weighed. Missing mass ÷ mass of one pack = packs taken. One decision (a typed
 * count), every value on the table: the packed mass on the stores tally, the rest only on the scale.
 *
 * The bench's own cases (methane, oxygen pours, the 72 g water drum, the carbon/oxygen/hydrogen drums, water's
 * percent, the formula stages) and their numbers do not appear here.
 */

import { createRunner, stateFromScript, entryNumber } from '../../learn/engine/stagerunner.js';
import { massTable, crate } from '../../learn/table/kits/mass.js';

export const meta = { stageCount: 1, worldId: 'unit01', gate: 'unit01/q6-weigh' };

/** Terms this check defines: none. It uses only what q6-weigh earned. */
export const VOCABULARY = [];
export const BUILDS_ON = ['unit01/q6-weigh'];

export function toolNoteFor() { return null; }

const FULL = 18600;   // g, the crate as packed (stores tally)
const NOW = 6000;     // g, the crate as the raiders left it
const PACK = 350;     // g, one ration pack

export const STAGES = [
  {
    title: 'The Ration Crate',
    noTour: true,
    prompt: 'How many ration packs did the raiders take from the crate?',
    entry: { id: 'ans', label: 'Packs taken', unit: 'packs' },
    widget: { type: 'table', label: 'The stores scale' },
    table: massTable({
      pieces: [
        crate('crate', 'RATION CRATE', { x: 30, y: 44 }, { goods: true, grams: NOW, note: 'broken open' }),
        crate('pack', 'RATION PACK', { x: 62, y: 44 }, { goods: true, grams: PACK, note: 'one pack' })
      ],
      zones: {
        slots: [{ id: 'weigh', label: 'Scale pan', at: { x: 116, y: 54 }, size: { w: 22, h: 18 } }]
      },
      fixtures: [
        { id: 'scale', kind: 'scale', label: 'Scale', at: { x: 116, y: 22 }, size: { w: 56, h: 30 }, noRun: true, props: { pan: 'slot:weigh', unit: 'g' } },
        { id: 'plate', kind: 'plate', label: 'Stores tally', at: { x: 46, y: 16 }, size: { w: 60, h: 16 }, noRun: true, props: { lines: [`ration crate, packed full: ${FULL} g`] } }
      ]
    }),
    hints: [
      'Use the scale pan and the "Stores tally" plate.',
      'Compare what the crate weighs now with what it weighed packed full, and weigh one pack on its own.',
      'The missing mass is all whole packs, each as heavy as the one you weighed.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ans');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type how many packs were taken.' };
      if (Math.abs(v - (FULL - NOW) / PACK) < 0.01) return { ok: true };
      if (Math.abs(v - FULL / PACK) < 1) return { ok: false, msg: `${v} packs would weigh about ${FULL} g, the whole crate as it was packed, not what went missing.` };
      if (Math.abs(v - NOW / PACK) < 1) return { ok: false, msg: `${v} packs would weigh about ${NOW} g, what the crate weighs now, not what went missing.` };
      if (Math.abs(v - (FULL - NOW)) < 1) return { ok: false, msg: `${v} is a mass in grams; the answer is a number of packs.` };
      return { ok: false, msg: `${v} packs would weigh ${Math.round(v * PACK)} g, which is not what the crate lost.` };
    },
    reward: {
      title: 'Counting by Mass',
      body: `The crate is ${FULL - NOW} g lighter than when it was packed, and one pack is ${PACK} g, so ${(FULL - NOW) / PACK} packs are gone. The scale counted what nobody saw taken.`,
      log: `${(FULL - NOW) / PACK} ration packs taken.`
    }
  }
];

const typed = (id, value) => ({ type: { entry: id, value: String(value) } });

export const SOLUTIONS = [[typed('ans', (FULL - NOW) / PACK)]];

/** Each a slip a student makes: the whole crate, what is left, the mass itself. */
export const MISSES = [[typed('ans', Math.round(FULL / PACK))]];
export const MORE_MISSES = [
  [typed('ans', Math.round(NOW / PACK))],
  [typed('ans', FULL - NOW)],
  [typed('ans', 30)]
];

export const DEBRIEF = { title: '', body: '' };

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

/** `onFinish` runs after the reward card: the caller files the step and closes the check. */
export function mount(container, ctx, { onFinish } = {}) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor, onFinish,
    onLoad() { }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}
