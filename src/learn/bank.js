/**
 * bank.js — the question bank: every practice problem and worked problem in
 * the Learn track, one JSON file per world (`src/learn/bank/<worldId>.json`).
 *
 * The quest modules hold the teaching; the bank holds the revision. Nothing in
 * a quest file asks a practice question.
 *
 * File shape
 *   {
 *     "world": "unit01",
 *     "end":   [ Problem, ... ]            asked together once the world is worked
 *     "bench": {
 *       "<questId>": {
 *         "problems": [ Problem, Problem ]  two, asked after that bench's debrief
 *         "worked":   Worked | omitted      one guided problem, computational benches only
 *       }
 *     }
 *   }
 *
 *   Problem  { id, quest, question, options: [{ id, label }], answer, explanation }
 *   Worked   { id, quest, title, setup, steps: [Step], finish }
 *   Step     { say, kind: 'choice' | 'number', options?, answer, unit?, tol?, hint, explain }
 *            `say` is what the step asks; `explain` is the worked step shown after it
 *            is answered; `tol` is a relative tolerance for numbers (default 0.01).
 *
 * Ids: a world-end problem is `<questId>#<n>`, a bench problem `<questId>#b<n>`,
 * a worked problem `<questId>#w`. Stored mastery is keyed by these, so an id is
 * never reused for a different question.
 *
 * The files are plain data so Node (`tools/verify-bank.mjs`) and the browser read
 * the same thing. No XP, ever — see `learn/drills.js`.
 */

import unit01 from './bank/unit01.json' with { type: 'json' };
import unit02 from './bank/unit02.json' with { type: 'json' };
import unit03 from './bank/unit03.json' with { type: 'json' };
import unit04 from './bank/unit04.json' with { type: 'json' };
import unit05 from './bank/unit05.json' with { type: 'json' };
import unit06 from './bank/unit06.json' with { type: 'json' };
import unit07 from './bank/unit07.json' with { type: 'json' };
import unit08 from './bank/unit08.json' with { type: 'json' };
import unit09 from './bank/unit09.json' with { type: 'json' };
import unit10Base from './bank/unit10.json' with { type: 'json' };
/* Brinewire's bench problems live one file per bench (`bank/unit10/<quest>.json`: { problems, worked }) so builders never edit the same file.
   Add one import line and one entry to `unit10.bench` below for each bench. (marker: brinewire bench banks) */
import b10q1 from './bank/unit10/q1-halves.json' with { type: 'json' };
import b10q2 from './bank/unit10/q2-activity.json' with { type: 'json' };
import b10q3 from './bank/unit10/q3-galvanic.json' with { type: 'json' };
import b10q4 from './bank/unit10/q4-potential.json' with { type: 'json' };
import b10q6 from './bank/unit10/q6-electrolysis.json' with { type: 'json' };
import b10q5 from './bank/unit10/q5-load.json' with { type: 'json' };
import b10q9 from './bank/unit10/q9-ladder.json' with { type: 'json' };
import b10q10 from './bank/unit10/q10-meter.json' with { type: 'json' };
const unit10 = { ...unit10Base, bench: { ...unit10Base.bench, 'q1-halves': b10q1, 'q2-activity': b10q2, 'q3-galvanic': b10q3, 'q4-potential': b10q4, 'q5-load': b10q5, 'q6-electrolysis': b10q6, 'q9-ladder': b10q9, 'q10-meter': b10q10 } };
import unit11 from './bank/unit11.json' with { type: 'json' };
import unit12 from './bank/unit12.json' with { type: 'json' };
import unit13 from './bank/unit13.json' with { type: 'json' };
import unit14 from './bank/unit14.json' with { type: 'json' };
import unit15 from './bank/unit15.json' with { type: 'json' };
import deepWorkedRaw from './bank/worked-deep.json' with { type: 'json' };

export const BANKS = { unit01, unit02, unit03, unit04, unit05, unit06, unit07, unit08, unit09, unit10, unit11, unit12, unit13, unit14, unit15 };
export const DEEP_WORKED = deepWorkedRaw;

const TIER_LABEL = {
  ap: 'AP',
  olympiad: 'Olympiad'
};

const EMPTY = { world: null, end: [], bench: {} };

export function getBank(worldId) {
  return BANKS[worldId] || EMPTY;
}

/** Stamp a problem with where it came from, so a card can name its bench. */
function stamp(p, world, questTitle) {
  return {
    ...p,
    worldId: world.id,
    worldName: world.world,
    questId: p.quest,
    questTitle: questTitle(p.quest)
  };
}

function titler(world) {
  const by = new Map(world.quests.map(q => [q.id, q.title]));
  return id => by.get(id) || id;
}

/** The two problems asked after a bench (possibly none). */
export function benchProblems(world, questId) {
  const entry = getBank(world.id).bench[questId];
  const title = titler(world);
  return (entry?.problems || []).map(p => stamp(p, world, title));
}

/** The guided problem a bench offers, or null. */
export function benchWorked(world, questId) {
  const w = getBank(world.id).bench[questId]?.worked;
  if (!w) return null;
  return { ...w, worldId: world.id, worldName: world.world, questId: w.quest || questId, questTitle: titler(world)(questId) };
}

/** Every guided problem in a world, road order. */
export function worldWorked(world) {
  return world.quests
    .filter(q => q.status === 'live')
    .map(q => benchWorked(world, q.id))
    .filter(Boolean);
}

/** AP Synthesis and Olympiad worked problems (single-world and cross-unit). */
export function deepWorked(worlds, scope = 'all') {
  const byId = new Map((worlds || []).map(w => [w.id, w]));
  return DEEP_WORKED
    .filter(w => scope === 'all' || w.world === scope || (Array.isArray(w.worlds) && w.worlds.includes(scope)))
    .map(w => {
      const names = (w.worlds || []).map(id => byId.get(id)?.world || id);
      const worldName = w.world === 'cross'
        ? `Cross-Unit (${names.join(' + ')})`
        : (byId.get(w.world)?.world || w.world);
      return {
        ...w,
        worldId: w.world,
        worldName,
        questId: w.id,
        questTitle: TIER_LABEL[w.tier] || 'Synthesis',
        tierLabel: TIER_LABEL[w.tier] || 'Synthesis'
      };
    });
}

/**
 * The benches a deep problem draws on, from its `after` list ("<worldId>:<questId>").
 * It opens once every one of them is cleared.
 */
export function deepRefs(wk) {
  return (wk?.after || []).map(ref => {
    const [worldId, questId] = String(ref).split(':');
    return { worldId, questId };
  });
}

/**
 * Where on the road a deep problem sits: right after the last bench it needs,
 * in road order. `worlds` is the road (curriculum order). Null when a ref is unknown.
 */
export function deepAnchor(wk, worlds) {
  let best = null;
  let bestKey = -1;
  for (const r of deepRefs(wk)) {
    const wi = worlds.findIndex(w => w.id === r.worldId);
    const qi = wi < 0 ? -1 : worlds[wi].quests.findIndex(q => q.id === r.questId);
    if (wi < 0 || qi < 0) return null;
    const key = wi * 1000 + qi;
    if (key > bestKey) { bestKey = key; best = r; }
  }
  return best;
}

/** The deep problems that sit in `world`'s road, each stamped with `anchorQuestId`. */
export function worldDeepWorked(world, worlds) {
  return deepWorked(worlds, 'all')
    .map(wk => ({ wk, at: deepAnchor(wk, worlds) }))
    .filter(x => x.at && x.at.worldId === world.id)
    .map(({ wk, at }) => ({ ...wk, anchorQuestId: at.questId }));
}

/** The questions asked together at the end of a world. */
export function endProblems(world) {
  const title = titler(world);
  return getBank(world.id).end.map(p => stamp(p, world, title));
}

/** Every drillable multiple-choice problem in a world: bench pairs, then the end set. */
export function worldProblems(world) {
  const out = [];
  for (const q of world.quests.filter(x => x.status === 'live')) out.push(...benchProblems(world, q.id));
  out.push(...endProblems(world));
  return out;
}
