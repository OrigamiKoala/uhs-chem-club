#!/usr/bin/env node
/**
 * verify-choice.mjs — Multiple-choice answers come from the choice bar, not from dragging a card (`src/learn/table/choice.js`).
 *
 * Run with `npm run verify:choice`. It holds four things.
 *
 * 1. COVERAGE. Every stage whose answer is one plain-text card dropped in one slot (`tools/lib/choice-scan.mjs`) declares
 *    `choice`, unless `tools/choice-exempt.json` lists it with the reason (its options are 3D models, specimens, colours,
 *    or the card completes something built on the bench). A prediction table is always a choice.
 * 2. FIT. A declared choice names a slot on the table and two or more of its pieces, and the cards do nothing else on the
 *    bench (the scan finds the same slot and the same cards).
 * 3. SAME ANSWER. Each stage's SOLUTION, with its card moves replaced by the bar's own action (`pickAction`), still
 *    passes `check()`; and the view the bench draws (`viewOf`) shows none of the option cards and not the slot.
 * 4. WORDING. Nothing the player reads on a choice stage (prompt, hints, notes on the plate, the Tour, the messages
 *    `check()` gives) still tells them to drag a card or use a slot.
 */

import { readFileSync } from 'node:fs';
import { installUiStub } from './lib/ui-stub.mjs';

installUiStub();

const { allQuests } = await import('../src/learn/curriculum.js');
const { findChoices } = await import('./lib/choice-scan.mjs');
const { blankAnswer } = await import('../src/learn/engine/stagerunner.js');
const { apply } = await import('../src/learn/table/model.js');
const { choiceOf, pickAction, viewOf } = await import('../src/learn/table/choice.js');
const { tourSteps } = await import('../src/learn/table/tour.js');
const { stripMath } = await import('../src/ui/math.js');

const EXEMPT = new Map(JSON.parse(readFileSync(new URL('./choice-exempt.json', import.meta.url), 'utf8')).map(e => [e.stage, e.why]));
let failures = 0;
let wired = 0;
const fail = msg => { console.log(`  FAIL ${msg}`); failures++; };

/** Words that send the player to an answer card or an answer slot the bench no longer shows (`label` is the slot's). */
const dragTalk = (s, label) => {
  const quoted = label && label.trim() ? new RegExp(`["“]${label.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["”]`, 'i') : null;
  return /\b(the|a|an|prediction|answer|that|this|its) slot\b/i.test(s)
    || /\b(prediction|answer|explanation|reason|mechanism|number|metal|formula|comparison|statement|guess) (card|cards|token|tokens|tile|tiles|chip|chips)\b/i.test(s)
    || /\b(drag|lay|place|put|drop|pick|choose)\b[^.?!]{0,25}\b(card|cards|guess|guesses|token|tokens)\b/i.test(s)
    || Boolean(quoted && quoted.test(s) && /\b(into|in|onto)\b/i.test(s));
};

/** Lines about OTHER pieces on a choice stage's bench (samples, reaction cards, liquids, the probe), which are still dragged. */
const OTHER_PIECES = new Set([
  'Drag onto an atom card to add one electron.',
  'Put a card in the slot and press the button to measure the energy.',
  'Drag a liquid into the instrument, then onto the rail or into a slot.',
  'Put each sample card in the cooler and press "Cool", then choose an explanation.',
  'Put a sample in the slot and press "Cool".',
  'Drag a sample card into the cooler to test it.',
  'Place cards above or below the line; ² squares that amount.',
  'Place a reaction card on the tray, then press "Read K".',
  'Place reaction cards on the K analyzer to test their combined K.',
  'Place both nitrogen cards on the K reader and press "Read K" first.',
  'Two reactions run one after the other add up to one combined reaction. Put both nitrogen cards on the K reader and compare their two K values with the combined K.'
]);

const usedExempt = new Set();
for (const q of allQuests()) {
  if (typeof q.module !== 'function') continue;
  const mod = await q.module();
  const STAGES = mod.STAGES || [];
  const found = findChoices(mod);

  // 1 and 2.
  for (const c of found) {
    const id = `${q.key}#${c.stage}`;
    if (EXEMPT.has(id)) { usedExempt.add(id); if (c.declared) fail(`${id}: listed as exempt but declares a choice`); continue; }
    if (!c.declared) { fail(`${id}: its answer is a card in "${c.slot}" (${c.labels.join(' | ')}); declare choice: { slot: '${c.slot}', options: [...] } or list it in choice-exempt.json with the reason`); continue; }
    const decl = STAGES[c.stage - 1].choice;
    if (decl.options.slice().sort().join() !== c.options.slice().sort().join()) fail(`${id}: choice options [${decl.options}] are not the cards on offer [${c.options}]`);
  }
  STAGES.forEach((st, i) => {
    if (st?.choice && !found.some(c => c.stage === i + 1 && c.declared)) fail(`${q.key}#${i + 1}: declares a choice the scan does not find (its cards do something else on the bench)`);
  });

  // 3 and 4, on every stage that shows the bar.
  for (let i = 0; i < STAGES.length; i++) {
    const st = STAGES[i];
    if (st?.widget?.type !== 'table') continue;
    const id = `${q.key}#${i + 1}`;
    let base;
    try { base = blankAnswer(st); } catch (err) { fail(`${id}: ${err.message}`); continue; }
    const c = choiceOf(base.table);
    if (!c) continue;
    wired++;

    const view = viewOf(base.table);
    for (const o of c.options) if (!view.pieces[o.id]?.hidden) fail(`${id}: the bench still draws option "${o.id}"`);
    if (view.zones.slots[c.slot]) fail(`${id}: the bench still draws the answer slot "${c.slot}"`);

    // The solution with its card moves given through the bar.
    const key = `slot:${c.slot}`;
    const optionIds = new Set(c.options.map(o => o.id));
    const through = (mod.SOLUTIONS?.[i] || []).map(step => {
      if (step.predict && optionIds.has(step.predict)) return { bar: step.predict };
      if (step.place?.to === key && optionIds.has(step.place.piece)) return { bar: step.place.piece };
      return step;
    });
    let t = base.table;
    for (const step of through) t = step.bar ? apply(t, pickAction(t, step.bar)) : apply(t, step);
    const picked = choiceOf(t)?.picked;
    if (mod.SOLUTIONS?.[i] && !picked) fail(`${id}: the solution given through the bar leaves no answer picked`);
    if (mod.SOLUTIONS?.[i]) {
      try {
        const r = st.check({ ...base, table: t, choice: t.prediction?.token ?? null });
        if (!r?.ok) fail(`${id}: the solution given through the bar fails check(): ${r?.msg || ''}`);
      } catch (err) { fail(`${id}: check() threw on the bar's solution: ${err.message}`); }
    }

    // Wording.
    const texts = [];
    const add = (where, s) => { if (typeof s === 'string' && s) texts.push([where, s]); };
    add('prompt', st.prompt);
    const brief = typeof st.briefing === 'string' ? st.briefing : st.briefing?.body;
    add('briefing', brief);
    try { add('reward', st.reward?.body); } catch (err) { /* a reward that reads the session says nothing here */ }
    (st.hints || []).forEach((h, k) => add(`hint ${k + 1}`, h));
    (base.table.notes || []).forEach(n => add('note on the plate', n.text));
    try { for (const s of tourSteps(view, {})) add(`Tour "${s.name}"`, s.desc); } catch (err) { /* a Tour that cannot build is verify:table's */ }
    // The messages check() gives on the opening table, on each wrong pick, and on each miss.
    const tables = [base.table, ...c.options.map(o => apply(base.table, pickAction(base.table, o.id)))];
    const miss = mod.MISSES?.[i];
    for (const scr of Array.isArray(miss?.[0]) ? miss : [miss || []]) tables.push(scr.reduce(apply, base.table));
    for (const tb of tables) {
      try { add('check() message', st.check({ ...base, table: tb, choice: tb.prediction?.token ?? null })?.msg); } catch (err) { /* a check that needs more of the bench says nothing here */ }
    }
    const seen = new Set();
    for (const [where, s] of texts) {
      if (seen.has(s) || OTHER_PIECES.has(s) || OTHER_PIECES.has(stripMath(s)) || !dragTalk(s, c.label)) continue;
      seen.add(s);
      fail(`${id} ${where} still speaks of cards or slots: "${s}"`);
    }
  }
}
for (const idk of EXEMPT.keys()) if (!usedExempt.has(idk)) fail(`choice-exempt.json lists ${idk}, which is no longer a card-in-slot stage`);

console.log(failures ? `\nverify:choice — ${failures} failure(s) over ${wired} choice stages` : `verify:choice — ok (${wired} stages answer from the choice bar)`);
process.exit(failures ? 1 : 0);
