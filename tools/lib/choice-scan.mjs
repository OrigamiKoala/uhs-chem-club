/**
 * choice-scan.mjs — Find the stages whose answer is one card dropped into one slot (`src/learn/table/choice.js`).
 *
 * A slot is a CHOICE when, over the stage's SOLUTIONS and MISSES:
 *   - pieces are placed in it, and every piece of those pieces' kinds (the cards on offer) is placed nowhere else, is never
 *     joined, run, flipped or scaled, and is not fixed: the cards do nothing on the bench but answer;
 *   - there are two or more such cards;
 *   - the slot stands on its own, not in an instrument (an instrument's slots are named `fixture.slot`).
 * A prediction table (tokens and a prediction slot) is always one and is not listed here.
 * Used by `verify-choice.mjs`, which holds every such stage to the choice bar unless `choice-exempt.json` lists it.
 */

import { createTable } from '../../src/learn/table/model.js';

const touched = step => {
  const verb = Object.keys(step)[0];
  const a = step[verb];
  if (verb === 'place') return [[a.piece, a.to || 'at']];
  if (verb === 'join') return [[a[0], 'join'], [a[1], 'join']];
  if (verb === 'split') return [[Array.isArray(a) ? a[0] : a, 'split']];
  if (verb === 'flip') return [[a, 'flip']];
  if (verb === 'scale') return [[a.piece, 'scale']];
  if (verb === 'run') return [[a, 'run']];
  return [];
};

const scriptsOf = (mod, i) => {
  const miss = mod.MISSES?.[i];
  return [mod.SOLUTIONS?.[i] || [], ...(Array.isArray(miss?.[0]) ? miss : [miss || []])];
};

/** Every choice slot in a quest module: `{ stage (1-based), slot, options, labels, declared }`. */
export function findChoices(mod) {
  const out = [];
  (mod.STAGES || []).forEach((st, i) => {
    if (!st?.table || st.widget?.type !== 'table') return;
    const t = createTable(st.table, st.title);
    if (t.prediction) return;
    const uses = {};
    for (const scr of scriptsOf(mod, i)) for (const step of scr) for (const [id, to] of touched(step)) (uses[id] ||= new Set()).add(to);
    const bySlot = {};
    for (const [id, set] of Object.entries(uses)) for (const to of set) if (to.startsWith('slot:')) (bySlot[to.slice(5)] ||= new Set()).add(id);
    for (const [slot, ids] of Object.entries(bySlot)) {
      if (slot.includes('.') || !t.zones.slots[slot]) continue;
      const kinds = new Set([...ids].map(id => t.pieces[id]?.kind));
      const cards = Object.values(t.pieces).filter(p => kinds.has(p.kind));
      if (cards.length < 2) continue;
      const only = cards.every(p => !p.fixed && [...(uses[p.id] || [])].every(to => to === `slot:${slot}` || to.startsWith('free')));
      if (!only) continue;
      out.push({ stage: i + 1, slot, options: cards.map(p => p.id), labels: cards.map(p => p.label), declared: st.choice?.slot === slot });
    }
  });
  return out;
}
