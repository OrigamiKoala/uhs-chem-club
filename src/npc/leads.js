/**
 * leads.js — every world's side leads in one registry. Pure data, no THREE, no DOM, no session.
 *
 * Each world's leads live in `leads/<world key>.js` (one file per world, so the worlds can be built in parallel).
 * A world whose file is still empty keeps its old side task (`TASKS` in its crew file), run here as a plain
 * three-step lead (ask, find, return) that files `crew:<task id>` and no piece, until its builder replaces it.
 * A built story lead names the task it grew from (`fromTask`); that task's saved progress carries over
 * (`lead-state.js` `migrateTask`) and its old note keeps resolving as `crew:<task id>`.
 *
 * Read by the crew runtime (`three/npc/crew.js`), the lore notebook (`story/lore.js`), the Case Board
 * (`screens/casefile.js`) and the checks (`tools/verify-leads.mjs`).
 */
import { CREW_WORLDS } from './crews.js';
import * as tallow from './leads/tallow.js';
import * as lanternfall from './leads/lanternfall.js';
import * as ligar from './leads/ligar.js';
import * as bellows from './leads/bellows.js';
import * as ember from './leads/ember.js';
import * as mirrowen from './leads/mirrowen.js';
import * as kettle from './leads/kettle.js';
import * as teeter from './leads/teeter.js';
import * as verdigris from './leads/verdigris.js';
import * as brinewire from './leads/brinewire.js';
import * as quicklight from './leads/quicklight.js';
import * as lodestone from './leads/lodestone.js';
import * as thornmere from './leads/thornmere.js';
import * as cinderhalo from './leads/cinderhalo.js';
import * as touchstone from './leads/touchstone.js';

const FILES = { tallow, lanternfall, ligar, bellows, ember, mirrowen, kettle, teeter, verdigris, brinewire, quicklight, lodestone, thornmere, cinderhalo, touchstone };

/** An old side task as a lead: the ask, the find, the return. It files the task's note and no piece. */
export function leadFromTask(task) {
  return Object.freeze({
    id: task.id,
    worldId: task.worldId,
    kind: 'story',
    giver: task.giver,
    legacy: true,
    fromTask: task.id,
    requires: {},
    props: {},
    steps: [
      { do: 'talk', who: task.giver, say: task.ask },
      { do: 'find', item: { id: 'item', kind: task.item.kind, label: task.item.label, pos: task.item.pos }, remind: task.remind },
      { do: 'deliver', to: task.giver, say: task.thanks }
    ],
    pieces: [],
    taskNote: task.note,
    note: null
  });
}

/** Per world: its key, its leads in file order, and whether its lead file is still a stub. */
export const LEAD_WORLDS = Object.freeze(CREW_WORLDS.map(w => {
  const own = Object.values(FILES[w.key]?.LEADS || {});
  const stub = own.length === 0;
  const leads = stub ? Object.values(w.tasks || {}).map(leadFromTask) : own;
  return Object.freeze({ key: w.key, worldId: w.worldId, stub, leads });
}));

/** Every lead by id. */
export const ALL_LEADS = Object.freeze(Object.fromEntries(LEAD_WORLDS.flatMap(w => w.leads.map(l => [l.id, l]))));

/** A world's leads, by world id ('unit01') or key ('tallow'). */
export function leadsFor(id) {
  return LEAD_WORLDS.find(w => w.worldId === id || w.key === id)?.leads || [];
}

/** The lead that grew out of an old side task (the task's own lead while its world is a stub). */
export function leadForTask(taskId) {
  return Object.values(ALL_LEADS).find(l => l.fromTask === taskId) || null;
}

/** The lore id a lead files when it is done: its own note, or the old task's for a stub world's errand. */
export function leadLoreId(lead) {
  return lead.legacy ? `crew:${lead.fromTask}` : `lead:${lead.id}`;
}
