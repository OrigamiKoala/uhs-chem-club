/**
 * talk.js — what a crew member says when the player talks to them. Pure: no THREE, no DOM, no session.
 *
 * `talkFor(def, ctx)` picks one line set. A side lead that answers through this person comes first
 * (`lead-state.js` `talkAction`: their step's lines, the giver's reminder, or why the next step waits). Then
 * sets unlocked by progress (a clue the player holds, then a bench they cleared, latest declared first), then
 * the member's everyday sets; `ctx.turn` (how many times this member has been talked to this visit) walks
 * through the pool, so talking again moves on.
 *
 * The caller applies `lead.next` (the lead's new flag value) and files what a finished step files; this module
 * only decides. The old ask → remind → thanks side task is archived (archive/2026-12-04/npc-tasks/); a world
 * that has not been given leads yet runs its task as a lead (`leads.js` `leadFromTask`).
 */
import { talkAction } from './lead-state.js';

/**
 * Topics this member currently offers, filtered by optional `when` conditions:
 *   bench / beforeBench   a quest id on this world (in `ctx.cleared`)
 *   clue / beforeClue     a clue id (in `ctx.clues`)
 */
export function availableTopics(def, ctx = {}) {
  const topics = def?.topics || [];
  const out = [];
  for (const t of topics) {
    const w = t.when;
    if (w) {
      if (w.bench && !ctx.cleared?.has(w.bench)) continue;
      if (w.beforeBench && ctx.cleared?.has(w.beforeBench)) continue;
      if (w.clue && !ctx.clues?.has(w.clue)) continue;
      if (w.beforeClue && ctx.clues?.has(w.beforeClue)) continue;
    }
    out.push({ id: t.id, ask: t.ask, say: t.say });
  }
  return out;
}

/**
 * @param {object} def   a crew declaration
 * @param {{ cleared?: Set<string>, clues?: Set<string>, turn?: number,
 *           leads?: { lead: object, raw: any }[], leadCtx?: { cleared: Set<string>, clues: Set<string> } }} ctx
 *   `cleared` holds this world's bench ids ('q6-weigh'); `leadCtx.cleared` full keys ('unit01/q6-weigh').
 * @returns {{ lines: string[], topics: { id: string, ask: string, say: string[] }[], lead?: { id: string, next: any } }}
 */
export function talkFor(def, ctx = {}) {
  const topics = availableTopics(def, ctx);
  for (const { lead, raw } of ctx.leads || []) {
    const act = talkAction(lead, raw, def.id, ctx.leadCtx || { cleared: new Set(), clues: ctx.clues || new Set() });
    if (act) return act.next !== undefined ? { lines: act.lines, lead: { id: lead.id, next: act.next }, topics } : { lines: act.lines, topics };
  }
  const pool = [];
  const t = def.talk || {};
  for (const [clue, sets] of Object.entries(t.afterClue || {}).reverse()) if (ctx.clues?.has(clue)) pool.push(...sets);
  for (const [quest, sets] of Object.entries(t.afterBench || {}).reverse()) if (ctx.cleared?.has(quest)) pool.push(...sets);
  pool.push(...(t.default || []));
  if (!pool.length) return { lines: [], topics };
  return { lines: pool[(ctx.turn || 0) % pool.length], topics };
}

/** Every line a crew file can say (its old side tasks included, while a world still has one), for the checks. */
export function allLines(crew, tasks) {
  const out = [];
  for (const def of crew) {
    if (def.bio) out.push({ who: def.id, l: def.bio });
    const t = def.talk || {};
    for (const set of t.default || []) out.push(...set.map(l => ({ who: def.id, l })));
    for (const sets of Object.values(t.afterBench || {})) for (const set of sets) out.push(...set.map(l => ({ who: def.id, l })));
    for (const sets of Object.values(t.afterClue || {})) for (const set of sets) out.push(...set.map(l => ({ who: def.id, l })));
    for (const topic of def.topics || []) {
      if (topic.ask) out.push({ who: def.id, l: topic.ask });
      for (const l of topic.say || []) out.push({ who: def.id, l });
    }
  }
  for (const task of Object.values(tasks || {})) {
    for (const k of ['ask', 'remind', 'thanks']) out.push(...task[k].map(l => ({ who: task.giver, l })));
    out.push({ who: task.giver, l: task.note.text });
  }
  return out;
}
