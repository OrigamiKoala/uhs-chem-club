/**
 * lead-state.js — the step machine behind a side lead. Pure: no THREE, no DOM, no session.
 *
 * A lead (`src/npc/leads/<world>.js`) is an ordered list of steps the player works through on one world.
 * Its state is one synced flag, `npc_lead_<id>`: the number of steps done (0 to n-1), or 'done'. Nothing
 * else is stored: what the player carries, which props answer [E], and what each person says are all read
 * off that number.
 *
 * Steps (`do`):
 *   talk     `who` (a crew id) says `say`; talking to them finishes the step
 *   find     `item` ({ kind, label, pos }) lies on the ground; [E] TAKE finishes the step, and it is carried
 *   deliver  talking to `to` while carrying finishes the step; they say `say`
 *   inspect  [E] LOOK at `prop` shows `say` on the line card; that finishes the step
 *   choose   [E] at one of `options` (each { prop, right?, miss }); the right one says `say` and finishes the
 *            step, a wrong one is a missed trial: its `miss` reason, and the step stays open
 *   check    [E] at `prop` opens the field check `check`; passing it finishes the step
 *
 * Any step may carry `requires` ({ benches: ['unitNN/qid'], clues: ['clue_*'] }); while they are not met the
 * step does not answer, and the giver says the step's `wait` line instead. While a step is open that is not
 * the giver's own talk, the giver says its `remind` line. A lead is offered once its own `requires` are met;
 * once begun it stays open.
 */

export const LEAD_FLAG = id => `npc_lead_${id}`;
export const STEP_KINDS = Object.freeze(['talk', 'find', 'deliver', 'inspect', 'choose', 'check']);

/** True when `requires` ({ benches, clues }) is met by `ctx` ({ cleared: Set of 'unitNN/qid', clues: Set }). */
export function meets(requires, ctx = {}) {
  if (!requires) return true;
  for (const b of requires.benches || []) if (!ctx.cleared?.has(b)) return false;
  for (const c of requires.clues || []) if (!ctx.clues?.has(c)) return false;
  return true;
}

/** How many steps are done, from a stored flag value (missing, a number, or 'done'). */
export function stepsDone(lead, raw) {
  if (raw === 'done') return lead.steps.length;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), lead.steps.length) : 0;
}

export function isDone(lead, raw) {
  return stepsDone(lead, raw) >= lead.steps.length;
}

/** The flag value after one more step. */
export function advance(lead, raw) {
  const n = stepsDone(lead, raw) + 1;
  return n >= lead.steps.length ? 'done' : n;
}

/** The open step and its index, or null when the lead is done. */
export function currentStep(lead, raw) {
  const i = stepsDone(lead, raw);
  return i < lead.steps.length ? { step: lead.steps[i], index: i } : null;
}

/** Offered: its requirements are met, or it is already begun (a lead never closes on a player once started). */
export function isOffered(lead, raw, ctx) {
  return stepsDone(lead, raw) > 0 || meets(lead.requires, ctx);
}

/** The label of what the player is carrying for this lead, or null: a found item stays in hand until a deliver step takes it. */
export function carrying(lead, raw) {
  const i = stepsDone(lead, raw);
  let held = null;
  for (let k = 0; k < Math.min(i, lead.steps.length); k++) {
    const s = lead.steps[k];
    if (s.do === 'find') held = s.item.label;
    else if (s.do === 'deliver') held = null;
  }
  return held;
}

/**
 * What talking to `memberId` does for this lead: `{ lines, next }` (`next` is the new flag value, or
 * undefined when the step stays as it is), or null when this lead has nothing to say through them.
 */
export function talkAction(lead, raw, memberId, ctx) {
  if (!isOffered(lead, raw, ctx)) return null;
  const cur = currentStep(lead, raw);
  if (!cur) return null;
  const { step, index } = cur;
  const ready = meets(step.requires, ctx);
  const isGiver = memberId === lead.giver;
  if (ready && ((step.do === 'talk' && step.who === memberId) || (step.do === 'deliver' && step.to === memberId))) {
    return { lines: step.say, next: advance(lead, raw) };
  }
  // The giver holds the thread: they say why it waits, or what is open, once it is begun.
  if (isGiver && index > 0) {
    if (!ready && step.wait) return { lines: step.wait };
    if (ready && step.remind) return { lines: step.remind };
  }
  return null;
}

/** The world targets this lead answers [E] on right now: `{ leadId, step, kind, ref, label }`. */
export function leadTargets(lead, raw, ctx) {
  if (!isOffered(lead, raw, ctx)) return [];
  const cur = currentStep(lead, raw);
  if (!cur || !meets(cur.step.requires, ctx)) return [];
  const { step } = cur;
  if (step.do === 'find') return [{ leadId: lead.id, kind: 'find', ref: step.item.id, label: step.item.label }];
  if (step.do === 'inspect' || step.do === 'check') return [{ leadId: lead.id, kind: step.do, ref: step.prop, label: lead.props[step.prop].label }];
  if (step.do === 'choose') return step.options.map(o => ({ leadId: lead.id, kind: 'choose', ref: o.prop, label: lead.props[o.prop].label }));
  return [];
}

/**
 * What [E] on target `ref` does: `{ lines?, next?, miss?, openCheck? }`, or null if the open step does not
 * answer there. `openCheck` is a field check id; the caller opens it and calls `advance` when it is passed.
 */
export function targetAction(lead, raw, ref, ctx) {
  const t = leadTargets(lead, raw, ctx).find(x => x.ref === ref);
  if (!t) return null;
  const { step } = currentStep(lead, raw);
  if (step.do === 'find') return { lines: step.say || null, next: advance(lead, raw) };
  if (step.do === 'inspect') return { lines: step.say, next: advance(lead, raw) };
  if (step.do === 'check') return { openCheck: step.check };
  if (step.do === 'choose') {
    const o = step.options.find(x => x.prop === ref);
    if (o.right) return { lines: step.say, next: advance(lead, raw) };
    return { lines: [o.miss], miss: true };
  }
  return null;
}

/**
 * The flag value for a lead that grew out of an old side task (`lead.fromTask`), from the task's flag
 * (`npc_task_<id>`: 'asked', 'carrying', 'done'). The task's ask, find and return are the lead's first three steps.
 */
export function migrateTask(lead, taskRaw) {
  const n = { asked: 1, carrying: 2, done: 3 }[taskRaw] || 0;
  if (!n) return null;
  return n >= lead.steps.length ? 'done' : n;
}

/** Every line a lead can put on a card, with who says it: for the checks. */
export function leadLines(lead) {
  const out = [];
  const add = (who, lines) => { for (const l of lines || []) out.push({ who, l }); };
  for (const s of lead.steps) {
    const who = s.do === 'talk' ? s.who : s.do === 'deliver' ? s.to : `prop:${s.prop || s.item?.id || 'choice'}`;
    add(who, s.say);
    add(lead.giver, s.remind);
    add(lead.giver, s.wait);
    for (const o of s.options || []) add(`prop:${o.prop}`, [o.miss]);
  }
  if (lead.note) add(lead.note.speaker, [lead.note.text]);
  return out;
}
