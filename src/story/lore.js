/**
 * lore.js — the registry behind the lore notebook.
 *
 * PURE DATA & LOGIC. Importable in Node (verify:story reads it).
 *
 * The notebook stores only IDS (`session.notebook`, synced to the Sheet), and
 * this file turns an id back into the words. Nothing here is copied from the
 * story files: an entry is a lookup into `saga.js`, so
 * correcting a line of story corrects it in every player's notebook, and a
 * notebook can never show a line the game did not.
 *
 * Id grammar:
 *   campaign:<n>            the main briefing, beat n
 *   world:<worldId>:<n>     a world's arrival briefing, paragraph n
 *   world-end:<worldId>     how that world's fight ended, and what the Case File made of it
 *   clue:<clueId>           a piece of evidence
 *   spine:<beatId>          a Vess transmission aboard the Avalon
 *   crew:<taskId>           a crew member's old side task, returned (`src/npc/leads.js` `leadForTask`)
 *   lead:<leadId>           a side lead, done: its field note (`src/npc/leads/<world>.js`)
 * An id of a retired quest (`erebus:...`) names nothing any more and is left out of the notebook.
 */

import { ACTS, CLUES, SPINE_BEATS, CAMPAIGN_STORY, EPISODES } from './saga.js';
import { ALL_LEADS, leadForTask } from '../npc/leads.js';

export const LORE_KINDS = {
  briefing: 'Briefing',
  transmission: 'Transmission',
  evidence: 'Evidence',
  outcome: 'Outcome',
  contract: 'Contract',
  fieldnote: 'Field note'
};

/** Story order: the prologue, the acts, then what stands outside the case (`aside`: Touchstone, the old laboratory). */
const ACT_ORDER = ['prologue', ...ACTS.map(a => a.id), 'aside'];

export function actTitle(actId) {
  if (actId === 'prologue') return 'Prologue: The Rim';
  if (actId === 'aside') return 'Touchstone: The Old Laboratory';
  return ACTS.find(a => a.id === actId)?.title || actId;
}

export function loreActs() {
  return ACT_ORDER.map(id => ({ id, title: actTitle(id) }));
}

function worldOrder(worldId) {
  if (worldId === 'erebus') return -1;
  const n = Number(String(worldId).replace('unit', ''));
  return isFinite(n) ? n : 99;
}

/** Resolve one id to a displayable entry, or null if it names nothing. */
export function getLore(id) {
  const [kind, a, b] = String(id || '').split(':');

  if (kind === 'campaign') {
    const i = Number(a);
    const beat = CAMPAIGN_STORY[i];
    if (!beat) return null;
    return {
      id, kind: 'briefing', act: 'prologue', worldId: null, sort: [0, -2, i],
      title: 'Prologue', speaker: beat.speaker, text: beat.text,
      source: `Main · ${i + 1} of ${CAMPAIGN_STORY.length}`
    };
  }

  if (kind === 'world') {
    const ep = EPISODES[a];
    const i = Number(b);
    const paras = ep && (ep.paragraphs?.length ? ep.paragraphs : [ep.arrival, ep.objective].filter(Boolean));
    if (!ep || !paras || !paras[i]) return null;
    return {
      id, kind: 'briefing', act: ep.act, worldId: a, sort: [ACT_ORDER.indexOf(ep.act), worldOrder(a), i],
      title: `${ep.worldName} · Arrival`, speaker: 'Vess', text: paras[i],
      source: `${ep.worldName} · ${i + 1} of ${paras.length}`
    };
  }

  if (kind === 'world-end') {
    const ep = EPISODES[a];
    if (!ep || !ep.closing) return null;
    return {
      id, kind: 'outcome', act: ep.act, worldId: a, sort: [ACT_ORDER.indexOf(ep.act), worldOrder(a), 50],
      title: `${ep.worldName} · Aftermath`, speaker: 'Vess', text: ep.closing, note: ep.caseFileNote || '',
      source: `${ep.worldName} · after the fight`
    };
  }

  if (kind === 'clue') {
    const c = CLUES[a];
    if (!c) return null;
    const ep = Object.values(EPISODES).find(e => e.clueId === a);
    return {
      id, kind: 'evidence', act: c.act, worldId: ep ? ep.worldId : null,
      sort: [ACT_ORDER.indexOf(c.act), ep ? worldOrder(ep.worldId) : 98, 60],
      title: c.name, speaker: '', text: c.summary, note: c.note, source: c.source
    };
  }

  if (kind === 'spine') {
    const beat = SPINE_BEATS.find(x => x.id === a);
    if (!beat) return null;
    return {
      id, kind: 'transmission', act: beat.act, worldId: null,
      sort: [ACT_ORDER.indexOf(beat.act), 97, beat.order],
      title: beat.title, speaker: beat.speaker, text: beat.transmission, note: beat.onScreen,
      source: `Transmission ${beat.order}`
    };
  }

  if (kind === 'crew') {
    const lead = leadForTask(a);
    const note = lead?.taskNote;
    const ep = lead && EPISODES[lead.worldId];
    if (!note || !ep) return null;
    return {
      id, kind: 'fieldnote', act: ep.act, worldId: lead.worldId, sort: [ACT_ORDER.indexOf(ep.act), worldOrder(lead.worldId), 40],
      title: note.title, speaker: note.speaker, text: note.text,
      source: `${ep.worldName} · crew`
    };
  }

  if (kind === 'lead') {
    const lead = ALL_LEADS[a];
    const ep = lead && EPISODES[lead.worldId];
    if (!lead?.note || !ep) return null;
    const order = Object.values(ALL_LEADS).filter(l => l.worldId === lead.worldId).indexOf(lead);
    return {
      id, kind: 'fieldnote', act: ep.act, worldId: lead.worldId, sort: [ACT_ORDER.indexOf(ep.act), worldOrder(lead.worldId), 41 + order / 100],
      title: lead.note.title, speaker: lead.note.speaker, text: lead.note.text,
      source: `${ep.worldName} · lead`
    };
  }

  return null;
}

/** Every id the game can file. verify:story walks this to prove each resolves. */
export function allLoreIds() {
  const ids = [];
  CAMPAIGN_STORY.forEach((_, i) => ids.push(`campaign:${i}`));
  for (const ep of Object.values(EPISODES)) {
    const n = ep.paragraphs?.length ? ep.paragraphs.length : [ep.arrival, ep.objective].filter(Boolean).length;
    for (let i = 0; i < n; i++) ids.push(`world:${ep.worldId}:${i}`);
    if (ep.closing) ids.push(`world-end:${ep.worldId}`);
  }
  Object.keys(CLUES).forEach(c => ids.push(`clue:${c}`));
  SPINE_BEATS.forEach(b => ids.push(`spine:${b.id}`));
  for (const lead of Object.values(ALL_LEADS)) {
    if (lead.fromTask && lead.taskNote) ids.push(`crew:${lead.fromTask}`);
    if (lead.note) ids.push(`lead:${lead.id}`);
  }
  return ids;
}

/** Ids a world's briefing files when it opens. */
export function worldBriefingIds(worldId) {
  const ep = EPISODES[worldId];
  if (!ep) return [];
  const n = ep.paragraphs?.length ? ep.paragraphs.length : [ep.arrival, ep.objective].filter(Boolean).length;
  return Array.from({ length: n }, (_, i) => `world:${worldId}:${i}`);
}

export function campaignBriefingIds() {
  return CAMPAIGN_STORY.map((_, i) => `campaign:${i}`);
}

/** Entries for a list of ids, in story order. Unknown ids are dropped. */
export function loreEntries(ids) {
  return ids.map(getLore).filter(Boolean).sort((x, y) => {
    for (let k = 0; k < 3; k++) {
      const d = (x.sort[k] || 0) - (y.sort[k] || 0);
      if (d) return d;
    }
    return 0;
  });
}

/** Ids filed when a clue is recovered: the evidence, and how its world's fight ended. */
export function loreIdsForClue(clueId) {
  const ids = [`clue:${clueId}`];
  const ep = Object.values(EPISODES).find(e => e.clueId === clueId);
  if (ep && ep.closing) ids.push(`world-end:${ep.worldId}`);
  return ids;
}
