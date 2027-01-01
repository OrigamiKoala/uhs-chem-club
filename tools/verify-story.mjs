/**
 * verify-story.mjs — Static integrity verifier for the story spine and lore.
 *
 * Verifies:
 *   - 4 acts, 14 worlds distributed cleanly
 *   - Clue registry completeness and referential integrity
 *   - Spine beats ordering and <= 2 sentence transmissions
 *   - Episode data for built worlds
 *   - Boss debrief clue wiring
 *   - every beat's bosses, clues and contracts can be earned in the live game
 *   - Max 2 sentences per transmission rule across story spine
 *   - No "assay" in anything a student reads in the story, the worlds' names, the crews' lines or the letters: say what the place is ("laboratory", "test")
 *   - Quest story animations (Vess's debrief over a scene): beats, filed line, vocabulary, every scene paints
 *
 * Run with `npm run verify:story`.
 */

const memory = new Map();
globalThis.localStorage = globalThis.localStorage || {
  getItem: k => (memory.has(k) ? memory.get(k) : null),
  setItem: (k, v) => memory.set(k, String(v)),
  removeItem: k => memory.delete(k),
  clear: () => memory.clear()
};
const noop = () => {};
globalThis.window = globalThis.window || {
  addEventListener: noop, removeEventListener: noop,
  matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
  location: { hash: '' },
  devicePixelRatio: 1
};
globalThis.document = globalThis.document || {
  addEventListener: noop, removeEventListener: noop,
  getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
  createElement: () => ({ style: {}, classList: { add: noop, remove: noop, toggle: noop },
    appendChild: noop, addEventListener: noop, querySelector: () => null, querySelectorAll: () => [],
    getContext: () => null, setAttribute: noop })
};

const { ACTS, CLUES, SPINE_BEATS, EPISODES, isBeatUnlocked } = await import('../src/story/saga.js');
const { WORLDS } = await import('../src/learn/curriculum.js');

const bossHopper = await import('../src/learn/quests/unit01/boss-hopper.js');
const bossEater = await import('../src/learn/quests/unit02/boss-eater.js');
const bossWarden = await import('../src/learn/quests/unit03/boss-warden.js');
const bossGolem = await import('../src/learn/quests/unit07/boss-golem.js');
const bossCompressor = await import('../src/learn/quests/unit04/boss-compressor.js');
const bossCrucible = await import('../src/learn/quests/unit05/boss-crucible.js');
const bossTipper = await import('../src/learn/quests/unit08/boss-tipper.js');
const bossLeach = await import('../src/learn/quests/unit09/boss-leach.js');
const bossClamp = await import('../src/learn/quests/unit10/boss-clamp.js');

const sentenceCount = (str) => (String(str || '').match(/[.!?]+(?=\s|$)/g) || []).length;

let failures = 0;
const fail = (msg) => { console.log(`  FAIL ${msg}`); failures++; };
const ok = (msg) => console.log(`  ok   ${msg}`);

console.log('Story spine and saga verification\n');

// 1. Acts integrity
if (ACTS.length !== 4) {
  fail(`expected 4 acts, got ${ACTS.length}`);
} else {
  ok('4 acts defined in sequence');
}

const worldIds = new Set(WORLDS.map(w => w.id));
let totalActWorlds = 0;
ACTS.forEach((act, i) => {
  if (act.order !== i + 1) fail(`act ${act.id} has order ${act.order}, expected ${i + 1}`);
  if (!act.title || !act.summary || !act.question || !act.answer) fail(`act ${act.id} missing title, summary, question, or answer`);
  for (const w of act.worlds) {
    if (!worldIds.has(w)) fail(`act ${act.id} references unknown world "${w}"`);
    totalActWorlds++;
  }
});
if (totalActWorlds === 14) {
  ok('all 14 worlds mapped across the 4 acts');
} else {
  fail(`expected 14 worlds across acts, found ${totalActWorlds}`);
}

// 2. Clue registry
const clueEntries = Object.entries(CLUES);
if (clueEntries.length < 5) {
  fail(`expected at least 5 registered clues, found ${clueEntries.length}`);
} else {
  ok(`${clueEntries.length} clues registered in the case file`);
}

const actIds = new Set(ACTS.map(a => a.id));
for (const [id, clue] of clueEntries) {
  if (clue.id !== id) fail(`clue key "${id}" does not match clue.id "${clue.id}"`);
  if (!actIds.has(clue.act)) fail(`clue "${id}" references unknown act "${clue.act}"`);
  if (!clue.name || !clue.source || !clue.summary || !clue.note) {
    fail(`clue "${id}" missing required field (name, source, summary, note)`);
  }
  const noteSentences = sentenceCount(clue.note);
  if (noteSentences > 3) {
    fail(`clue "${id}" note is ${noteSentences} sentences, max 3`);
  }
}
ok('clue registry referential integrity and sentence lengths valid');

// 3. Spine beats
SPINE_BEATS.forEach((beat, i) => {
  if (beat.order !== i + 1) fail(`spine beat ${beat.id} has order ${beat.order}, expected ${i + 1}`);
  if (!actIds.has(beat.act)) fail(`spine beat ${beat.id} references unknown act "${beat.act}"`);
  if (!beat.speaker || !beat.transmission || !beat.onScreen) {
    fail(`spine beat ${beat.id} missing speaker, transmission, or onScreen`);
  }
  const sCount = sentenceCount(beat.transmission);
  if (sCount > 2) {
    fail(`spine beat "${beat.id}" transmission is ${sCount} sentences, max 2 allowed`);
  }
  if (beat.prereq?.clues) {
    for (const c of beat.prereq.clues) {
      if (!CLUES[c]) fail(`spine beat ${beat.id} prereq references unknown clue "${c}"`);
    }
  }
});
ok(`${SPINE_BEATS.length} spine beats verified in strict order, all <= 2 sentences`);

// 4. Episodes for built worlds
// 4. Episodes for every world. One with no boss (Touchstone) has nothing to close on.
for (const wid of Object.keys(EPISODES)) {
  const ep = EPISODES[wid];
  if (!ep) {
    fail(`missing episode definition for world ${wid}`);
    continue;
  }
  const ends = Boolean(ep.bossId);
  if (!ep.arrival || (ends && !ep.closing)) {
    fail(`episode ${wid} missing arrival or closing transmission`);
    continue;
  }
  const arrCount = sentenceCount(ep.arrival);
  const clsCount = ends ? sentenceCount(ep.closing) : 0;
  if (arrCount > 2) fail(`episode ${wid} arrival transmission has ${arrCount} sentences, max 2`);
  if (clsCount > 2) fail(`episode ${wid} closing transmission has ${clsCount} sentences, max 2`);
  if (ep.clueId && !CLUES[ep.clueId]) {
    fail(`episode ${wid} references unknown clue "${ep.clueId}"`);
  }
}
ok(`all ${Object.keys(EPISODES).length} world episodes defined, transmissions <= 2 sentences`);

// 5. Boss debrief clue wiring
const bossModules = [
  { name: 'The Hopper (Tallow)', mod: bossHopper },
  { name: 'The Lantern-Eater (Lanternfall)', mod: bossEater },
  { name: 'Basalt Warden (Ligar)', mod: bossWarden },
  { name: 'Recipe Golem (Kettle)', mod: bossGolem },
  { name: 'The Compressor (Bellows)', mod: bossCompressor },
  { name: 'The Crucible (Ember Reach)', mod: bossCrucible },
  { name: 'The Tipper (Teeter)', mod: bossTipper },
  { name: 'The Leach (Verdigris)', mod: bossLeach },
  { name: 'The Clamp (Brinewire)', mod: bossClamp }
];

for (const b of bossModules) {
  const debrief = b.mod.DEBRIEF;
  if (!debrief) {
    fail(`${b.name} does not export DEBRIEF`);
    continue;
  }
  if (!debrief.clueAwarded) {
    fail(`${b.name} DEBRIEF missing clueAwarded`);
    continue;
  }
  if (!CLUES[debrief.clueAwarded]) {
    fail(`${b.name} awards unknown clue "${debrief.clueAwarded}"`);
  }
}
ok('all boss debriefs award registered case file clues');

// 6. Every beat can be reached: what it asks for is won in a quest a player can open today
{
  const { WORLDS: chart } = await import('../src/learn/curriculum.js');
  const live = key => { const [w, q] = key.split('/'); return chart.find(x => x.id === w)?.quests.find(x => x.id === q)?.status === 'live'; };
  let shut = 0;
  for (const beat of SPINE_BEATS) {
    for (const b of beat.prereq?.bosses || []) if (!live(b)) { shut++; fail(`${beat.id} waits for ${b}, which nobody can play`); }
    for (const c of beat.prereq?.clues || []) {
      const ep = Object.values(EPISODES).find(e => e.clueId === c);
      if (CLUES[c]?.retired || !ep || !live(`${ep.worldId}/${ep.bossId}`)) { shut++; fail(`${beat.id} waits for ${c}, which nobody can find`); }
    }
    for (const c of beat.prereq?.contracts || []) { shut++; fail(`${beat.id} waits for the side quest ${c}, and none is open`); }
  }
  if (!shut) ok('every beat asks only for bosses and clues that can be won today');
}

// 7. Beat unlock simulation
const testState = {
  bosses: ['unit01/boss-hopper', 'unit03/boss-warden'],
  clues: ['clue_tallow_slag']
};
if (!isBeatUnlocked(SPINE_BEATS[0], testState)) fail('beat 1 failed to unlock with fulfilled prereqs');
if (!isBeatUnlocked(SPINE_BEATS[1], testState)) fail('beat 2 failed to unlock with fulfilled prereqs');
if (isBeatUnlocked(SPINE_BEATS[2], testState)) fail('beat 3 unlocked prematurely without Kettle boss');
ok('spine beat prerequisite unlock logic validated');

// 8. The lore notebook: every id the game can file resolves to words the story files hold
{
  const lore = await import('../src/story/lore.js');
  const ids = lore.allLoreIds();
  if (new Set(ids).size !== ids.length) fail('duplicate lore ids');
  const unresolved = ids.filter(id => !lore.getLore(id));
  if (unresolved.length) fail(`lore ids that resolve to nothing: ${unresolved.join(', ')}`);

  // Every world with an episode files all of its paragraphs, and its ending and clue.
  for (const ep of Object.values(EPISODES)) {
    const filed = lore.worldBriefingIds(ep.worldId).map(lore.getLore);
    if (!filed.length || filed.some(e => !e || !e.text)) fail(`world ${ep.worldId}: briefing does not resolve to text`);
    if (ep.clueId) {
      const ids2 = lore.loreIdsForClue(ep.clueId);
      if (!ids2.every(i => lore.getLore(i))) fail(`clue ${ep.clueId}: filed ids do not resolve`);
    }
  }
  // Every spine beat and clue is filed by something.
  for (const b of SPINE_BEATS) if (!lore.getLore(`spine:${b.id}`)) fail(`spine beat ${b.id} cannot be filed`);
  for (const c of Object.keys(CLUES)) if (!lore.getLore(`clue:${c}`)) fail(`clue ${c} cannot be filed`);

  // The notebook shows the story's own words and adds none of its own.
  const entries = lore.loreEntries(ids);
  if (entries.length !== ids.length) fail('loreEntries dropped an entry');
  for (let i = 1; i < entries.length; i++) {
    const a = entries[i - 1].sort; const b = entries[i].sort;
    let cmp = 0;
    for (let k = 0; k < 3 && !cmp; k++) cmp = (a[k] || 0) - (b[k] || 0);
    if (cmp > 0) { fail('loreEntries is not in story order'); break; }
  }
  ok(`${ids.length} lore ids all resolve, in story order, with nothing authored outside the story files`);
}

// 9. Quest story animations: Vess's debrief said over one scene. At most one per quest; 3 to 5 beats that review what the quest
//    taught; one filed line that moves the case on; a scene that exists and paints at every beat.
{
  const { QUEST_STORY, storyLines } = await import('../src/story/quest-story.js');
  const { SCENES, paintScene } = await import('../src/ui/story-scenes.js');
  const quests = new Map();
  for (const w of WORLDS) for (const q of w.quests) quests.set(`${w.id}/${q.id}`, q);
  // A 2D context that records nothing and answers every call, so a painter can be run in Node. Gradients answer too.
  const stub = () => {
    const calls = { n: 0, nan: 0 };
    const make = () => new Proxy(function () {}, {
      get: (_, k) => {
        if (k === 'calls') return calls;
        if (k === 'measureText') return () => ({ width: 80 });
        return (...args) => {
          calls.n++;
          if (args.some(a => typeof a === 'number' && !Number.isFinite(a))) calls.nan++;
          return /^create/.test(String(k)) ? make() : undefined;
        };
      },
      set: () => true
    });
    return make();
  };
  const VALID_ROLES = new Set(['Direct Clue', 'Station Fix', 'Toolkit', 'Boss Payoff']);
  let played = 0;
  for (const [key, st] of Object.entries(QUEST_STORY)) {
    const q = quests.get(key);
    if (!q) { fail(`story animation "${key}" names no quest`); continue; }
    if (!SCENES[st.scene]) fail(`story animation "${key}" names scene "${st.scene}", which has no painter`);
    if (!VALID_ROLES.has(st.role)) fail(`story animation "${key}" has invalid role "${st.role}"`);
    if (!Array.isArray(st.beats) || st.beats.length < 3 || st.beats.length > 5) fail(`story animation "${key}" needs 3 to 5 beats`);
    let prev = 0;
    for (const b of st.beats || []) {
      if (!(b.to > prev && b.to < 1)) fail(`story animation "${key}" beat ends at ${b.to}, which must rise from ${prev} and stay under 1`);
      prev = b.to;
      const say = String(b.say || '');
      if (say.trim().split(/\s+/).length > 36) fail(`story animation "${key}" line is over 36 words: "${say}"`);
      if (sentenceCount(say) > 2) fail(`story animation "${key}" line is over 2 sentences: "${say}"`);
      if (/!/.test(say) || /\p{Extended_Pictographic}/u.test(say)) fail(`story animation "${key}" line carries "!" or an emoji: "${say}"`);
    }
    if (st.role === 'Toolkit') {
      if (st.pin) fail(`story animation "${key}" is a Toolkit quest and should omit pin`);
      if (st.mystery) fail(`story animation "${key}" is a Toolkit quest and should omit mystery`);
    } else {
      // The question the quest opens on, which the pin answers.
      const m = String(st.mystery || '').trim();
      if (!m || !m.endsWith('?') || sentenceCount(m) > 2 || m.split(/\s+/).length > 25) {
        fail(`story animation "${key}" needs a mystery: at most 2 sentences and 25 words, ending on "?": "${m}"`);
      }
      if (/!/.test(m) || /\p{Extended_Pictographic}/u.test(m)) fail(`story animation "${key}" mystery carries "!" or an emoji: "${m}"`);
      if (typeof st.pin !== 'string' || !st.pin.trim() || /^Filed:/i.test(st.pin) || sentenceCount(st.pin) < 1 || sentenceCount(st.pin) > 2 || st.pin.trim().split(/\s+/).length > 16) {
        fail(`story animation "${key}" needs a short Case Pin (<= 16 words, no "Filed:" prefix): "${st.pin}"`);
      }
      if (/!/.test(st.pin || '') || /\p{Extended_Pictographic}/u.test(st.pin || '')) {
        fail(`story animation "${key}" pin carries "!" or an emoji: "${st.pin}"`);
      }
    }
    // Every picture Vess speaks over must paint: the start, each line's last frame, and the end.
    for (const t of [0, ...storyLines(st).map(l => l.to), 0.5, 1]) {
      const ctx = stub();
      try { paintScene(st.scene, ctx, 1280, 720, t, 0); paintScene(st.scene, ctx, 1280, 720, t, 7.3); } catch (err) { fail(`story animation "${key}" throws at t=${t}: ${err.message}`); continue; }
      if (!ctx.calls.n) fail(`story animation "${key}" paints nothing at t=${t}`);
      if (ctx.calls.nan) fail(`story animation "${key}" draws NaN at t=${t}`);
    }
    played++;
  }
  // The words a quest's story may use are the words its own bench has earned: no term that a LATER quest of the world introduces.
  for (const w of WORLDS) {
    const mods2 = [];
    for (const q of w.quests) { const m = q.module ? await q.module().catch(() => null) : null; mods2.push([q, m]); }
    mods2.forEach(([q, m], qi) => {
      const st = QUEST_STORY[`${w.id}/${q.id}`];
      if (!st) return;
      const own = new Set(((m && m.VOCABULARY) || []).map(v => v.term.source));
      for (let k = 0; k < qi; k++) for (const v of ((mods2[k][1] && mods2[k][1].VOCABULARY) || [])) own.add(v.term.source);
      const later = [];
      for (let k = qi + 1; k < mods2.length; k++) for (const v of ((mods2[k][1] && mods2[k][1].VOCABULARY) || [])) if (!own.has(v.term.source)) later.push(v.term);
      for (const c of [...st.beats.map(b => b.say), ...(st.pin ? [st.pin] : [])]) for (const t of later) if (t.test(c)) fail(`story animation "${w.id}/${q.id}" uses a word a later bench introduces (${t}): "${c}"`);
      // The mystery is read before the bench, so it may not use the quest's own new terms either.
      if (st.mystery) {
        const before = new Set();
        for (let k = 0; k < qi; k++) for (const v of ((mods2[k][1] && mods2[k][1].VOCABULARY) || [])) before.add(v.term.source);
        const unearned = [...((m && m.VOCABULARY) || []).map(v => v.term).filter(t => !before.has(t.source)), ...later];
        for (const t of unearned) if (t.test(st.mystery)) fail(`story animation "${w.id}/${q.id}" mystery uses a word the player has not met yet (${t}): "${st.mystery}"`);
      }
    });
  }
  // Every built Tallow, Lanternfall, Ligar, Bellows and Ember Reach quest, bench or boss, has its one animation.
  for (const wid of ['unit01', 'unit02', 'unit03', 'unit04', 'unit05', 'unit06']) {
    const built = WORLDS.find(w => w.id === wid);
    for (const q of built.quests) if (!QUEST_STORY[`${wid}/${q.id}`]) fail(`${wid}/${q.id} has no story animation`);
  }
  // Verdigris is built bench by bench: every quest of unit09 that has a module has its one animation (the charted ones have none yet).
  for (const q of WORLDS.find(w => w.id === 'unit09').quests) if (q.module && !QUEST_STORY[`unit09/${q.id}`]) fail(`unit09/${q.id} has no story animation`);
  // Brinewire is built bench by bench in the same way.
  for (const q of WORLDS.find(w => w.id === 'unit10').quests) if (q.module && !QUEST_STORY[`unit10/${q.id}`]) fail(`unit10/${q.id} has no story animation`);
  // Lodestone too: every built quest of unit12 has its one animation.
  for (const q of WORLDS.find(w => w.id === 'unit12').quests) if (q.module && !QUEST_STORY[`unit12/${q.id}`]) fail(`unit12/${q.id} has no story animation`);
  // Thornmere's sites are played in the chamber, which has no bench screen to run a story animation on.
  // Cinder Halo too: every built quest of unit14 has its one animation.
  for (const q of WORLDS.find(w => w.id === 'unit14').quests) if (q.module && !QUEST_STORY[`unit14/${q.id}`]) fail(`unit14/${q.id} has no story animation`);
  // A line rests a hair before its beat ends: at the exact end many painters already draw the next line's picture.
  {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL('../src/ui/story-anim.js', import.meta.url), 'utf8');
    if (!/sceneT < 1 \? Math\.max\(0, sceneT - REST_EPS\) : sceneT/.test(src)) fail('story-anim.js no longer rests before a beat ends (REST_EPS): the picture runs one line ahead of the words');
  }
  if (Object.keys(QUEST_STORY).length === played) ok(`${played} story animations: one per quest, valid role, 3 to 5 lines of Vess, short Case Pin on clue/fix/boss quests, and every scene paints at every line`);
}

// 10. Briefing films: the campaign opening and every world's arrival. Each world with an episode has one, every line is the
//     story's own, no line is left out, and it ends on a spoken line. The videos themselves are held by verify-films.mjs.
{
  const { cutsceneFor, cutsceneIds } = await import('../src/ui/cutscene/index.js');
  const { FILMS } = await import('./briefing-films/stamp.mjs');
  const { CAMPAIGN_STORY } = await import('../src/story/saga.js');
  const ids = cutsceneIds();
  for (const wid of Object.keys(EPISODES)) if (!ids.includes(wid) && !FILMS[wid]?.toMake) fail(`world "${wid}" has an episode but no briefing film`);
  for (const id of ids) {
    const sc = cutsceneFor(id);
    const said = sc.beats.map(b => b.say).filter(Boolean);
    if (!sc.beats[sc.beats.length - 1].say) fail(`film "${id}" must end on a spoken line`);
    const must = id === 'intro' ? CAMPAIGN_STORY.map(s => s.text) : [EPISODES[id].arrival, EPISODES[id].objective];
    for (const line of must) if (!said.includes(line)) fail(`film "${id}" never says "${line}"`);
    if (id !== 'intro' && (!sc.name || !sc.place)) fail(`film "${id}" has no name or place to show over its first shot`);
    for (const line of said) {
      if (sentenceCount(line) > 2) fail(`film "${id}" line is over 2 sentences: "${line}"`);
      if (/!/.test(line) || /\p{Extended_Pictographic}/u.test(line)) fail(`film "${id}" line carries "!" or an emoji: "${line}"`);
    }
  }
  ok(`${ids.length} briefing films (opening + every world's arrival): every line from the story, none left out`);
}

// Plain words: "assay" means nothing to somebody who has never taken chemistry.
{
  const { FILMS } = await import('../src/ui/cutscene/index.js'), { INBOX_INDEX } = await import('../src/npc/inbox-index.js');
  const { CATALOGUE } = await import('../src/progression/commendations.js').then(m => ({ CATALOGUE: Object.values(m).filter(v => typeof v === 'object') })), { loreActs } = await import('../src/story/lore.js');
  const { readdirSync, readFileSync } = await import('node:fs');
  const at = new URL('../src/', import.meta.url), data = [...readdirSync(new URL('three/world-data/', at)).filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(new URL(`three/world-data/${f}`, at), 'utf8')))].map(d => [d.name, d.place, d.oneLine, (d.sites || []).map(s => s.label)]);
  const letters = []; for (const d of ['messages', 'crews', 'intros', 'leads']) for (const f of readdirSync(new URL(`npc/${d}/`, at)).filter(f => f.endsWith('.js'))) letters.push(Object.values(await import(new URL(`npc/${d}/${f}`, at))));
  const seen = new Set(), hits = []; let read = 0;
  const look = v => {
    if (typeof v === 'string') { read++; if (/\bassay(s|er|ers|ed|ing)?\b/i.test(v) && !/^[\w/:#.-]*-[\w/:#.-]*$/.test(v) && !/^assay$/.test(v)) hits.push(v.slice(0, 80)); return; }
    if (!v || typeof v !== 'object' || seen.has(v)) return; seen.add(v);
    for (const x of v instanceof Map ? v.values() : Object.values(v)) look(x);
  };
  [ACTS, CLUES, SPINE_BEATS, EPISODES, FILMS, WORLDS, INBOX_INDEX, CATALOGUE, loreActs(), data, letters].forEach(look);
  if (read < 5000) fail(`the plain-words check read only ${read} lines: it has lost what it reads`);
  if (hits.length) fail(`"assay" is jargon; say laboratory or test: ${hits.join(' | ')}`); else ok(`no "assay" in ${read} lines of story, names, crew talk and letters`);
}

if (failures > 0) {
  console.log(`\nSTORY INTEGRITY FAILED (${failures} errors)`);
  process.exit(1);
} else {
  console.log('\nSTORY INTEGRITY OK');
  process.exit(0);
}
