/**
 * chamber/stations.js — A site's sections and the stations they are worked at. Pure data and progress reads: no DOM, no THREE.
 *
 * A site is one Learn quest cut into sections (`worlds/unit13-organic.js`). Each section is worked at a station on the ground, and a
 * station is named by a key, `<quest id>@<station number from 1>` ('s1-basics@3'). The key stands in for a quest id everywhere a world
 * looks up a bench: the layout file, the bench anchors, the site lamps, the pixel map and the route (`#/learn/unit13/s1-basics@3`).
 */
import { questRecord, isQuestOpen, isQuestComplete, questStatus, nextQuest } from '../progress.js';

export const stationKey = (questId, n) => `${questId}@${n + 1}`;
/** 's1-basics@3' -> { questId: 's1-basics', station: 2 }; a plain quest id has station null. */
export function parseKey(key) {
  const m = /^(.+)@(\d+)$/.exec(String(key || ''));
  return m ? { questId: m[1], station: Number(m[2]) - 1 } : { questId: String(key || ''), station: null };
}

/** A site's sections with where each starts in the site's run of stages and which station it stands at. */
export function sectionsOf(quest) {
  let first = 0;
  return (quest?.sections || []).map((s, i) => { const out = { ...s, index: i, first, station: s.station ?? i }; first += s.stages; return out; });
}
export const stationCount = quest => sectionsOf(quest).reduce((n, s) => Math.max(n, s.station + 1), 0);
export const sectionAt = (quest, stage) => sectionsOf(quest).filter(s => s.first <= stage).pop() || null;

/** How many of a section's stages are cleared, and whether it is open: the first always is, each later one once the one before is done. */
export function sectionProgress(quest, i) {
  const all = sectionsOf(quest); const s = all[i]; if (!s) return { cleared: 0, total: 0, complete: false, open: false };
  const rec = questRecord(quest.worldId, quest.id); const done = new Set(rec.stages);
  const count = k => { let n = 0; for (let j = 0; j < k.stages; j++) if (done.has(k.first + j)) n++; return n; };
  const whole = k => Boolean(rec.completedAt) || count(k) >= k.stages;
  return { cleared: rec.completedAt ? s.stages : count(s), total: s.stages, complete: whole(s), open: i === 0 || whole(all[i - 1]) || whole(s) };
}

/** The section to work on now: the first unfinished one, or the last once the site is done. */
export function currentSection(quest) {
  const all = sectionsOf(quest);
  return all.find((s, i) => !sectionProgress(quest, i).complete) || all[all.length - 1] || null;
}
/** The station the next section stands at, as a key (the key a guide arrow points at). */
export const currentStation = quest => { const s = currentSection(quest); return s ? stationKey(quest.id, s.station) : null; };

/** The stage a station opens on: the first uncleared stage of its open sections, else its first stage (a replay). */
export function stationStart(quest, station) {
  const here = sectionsOf(quest).filter(s => s.station === station); if (!here.length) return 0;
  const done = new Set(questRecord(quest.worldId, quest.id).stages);
  for (const s of here) {
    const p = sectionProgress(quest, s.index);
    if (p.complete || !p.open) continue;
    for (let j = 0; j < s.stages; j++) if (!done.has(s.first + j)) return s.first + j;
  }
  return here[0].first;
}

/** A quest whose sections stand at stations of their own. A finale is played in the chamber too, but it is one fight at one place: the arena. */
const isSite = quest => Boolean(quest?.sections) && quest.arena !== 'boss';

/* A world's benches by key: a plain quest id behaves as it always did, a station key answers for its sections. */

const find = (world, key) => { const { questId, station } = parseKey(key); return { quest: world?.quests.find(q => q.id === questId) || null, station }; };

/** 'complete' | 'open' | 'locked' | 'charted' for a bench key. */
export function benchStatus(world, key) {
  const { quest, station } = find(world, key);
  if (!quest || station === null || !isSite(quest)) return questStatus(world, quest);
  const st = questStatus(world, quest);
  if (st === 'charted' || st === 'locked') return st;
  const here = sectionsOf(quest).filter(s => s.station === station);
  if (!here.length) return 'charted';
  if (isQuestComplete(quest) || here.every(s => sectionProgress(quest, s.index).complete)) return 'complete';
  return isQuestOpen(world, quest) && here.some(s => sectionProgress(quest, s.index).open) ? 'open' : 'locked';
}
export const isBenchComplete = (world, key) => benchStatus(world, key) === 'complete';

/** The keys a quest's benches go by in the world: one per station for a site, the quest's own id for anything else. */
export const benchKeys = quest => (isSite(quest) ? Array.from({ length: stationCount(quest) }, (_, n) => stationKey(quest.id, n)) : [quest.id]);
/** The bench a quest is entered at from a list: the current station of a site, or the quest itself. */
export const benchFor = quest => (isSite(quest) ? currentStation(quest) : quest?.id);
/** The bench to work at next in a world, as a key, or null when the world is done. */
export const nextBench = world => { const q = nextQuest(world); return q ? benchFor(q) : null; };

/** Why a station is still shut, in one line, or null for a bench that is open (or is not a station). */
export function sealedLine(world, key) {
  const { quest, station } = find(world, key);
  if (!quest?.sections || station === null || benchStatus(world, key) !== 'locked') return null;
  if (!isQuestOpen(world, quest)) { const before = world.quests.slice(0, quest.index).reverse().find(q => q.status === 'live' && !isQuestComplete(q)); return `Opens once ${before ? before.title : 'the site before it'} is finished.`; }
  const all = sectionsOf(quest); const mine = all.find(s => s.station === station);
  return `Opens once ${all[mine.index - 1].title} is finished.`;
}
