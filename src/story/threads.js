/**
 * threads.js — The cut-off crews behind the Fifth Guild. Pure data.
 *
 * Years ago, the Four Guilds cut off five remote work stations when supplies stopped paying out.
 * The workers survived, pooled their skills, and became what people call the Fifth Guild. Each side lead
 * (`src/npc/leads/<world>.js`) files pieces showing who those workers are.
 *
 * Every line is at most 25 words; a beat is at most two sentences.
 */

export const MANIFEST = Object.freeze({
  id: 'cut-off-crews',
  title: 'Cut-Off Crews',
  struck: 'Five work crews the Four Guilds cut off years ago.'
});

/** The people the leads meet. `station` is a thread id. */
export const CAST = Object.freeze({
  'joel-renko': { name: 'Joel Renko', station: 'deepcut', role: 'Miner, Deepcut Seven' },
  'ada-renko': { name: 'Ada Renko', station: 'deepcut', role: 'His daughter; grew up at the cut-off camp' },
  'signe-tarrant': { name: 'Signe Tarrant', station: 'nine', role: 'Signal keeper, Lamp Station Nine' },
  'marcus-teale': { name: 'Marcus Teale', station: 'crucible', role: 'Furnace engineer, Crucible Four' },
  'ezra-pine': { name: 'Ezra Pine', station: 'basin', role: 'Water worker who got out years ago' },
  'rin-pine': { name: 'Rin Pine', station: 'basin', role: 'Ezra\'s twin, left behind with the crew' },
  'halcyon-crew': { name: 'The Halcyon\'s surveyors', station: 'halcyon', role: 'Survey Barge Halcyon' }
});

/**
 * The seven threads: the five cut-off stations, why they were left behind, and old crew stories.
 * `row` is what the panel prints before any piece is held; `title` once one is.
 */
export const THREADS = Object.freeze([
  { id: 'deepcut', line: 1, title: 'Deepcut Seven', row: 'Deepcut Seven (Mining crew)' },
  { id: 'nine', line: 2, title: 'Lamp Station Nine', row: 'Lamp Station Nine (Signal crew)' },
  { id: 'crucible', line: 3, title: 'Crucible Four', row: 'Crucible Four (Smelter crew)' },
  { id: 'basin', line: 4, title: 'Dry Basin Twelve', row: 'Dry Basin Twelve (Water crew)' },
  { id: 'halcyon', line: 5, title: 'Survey Barge Halcyon', row: 'Survey Barge Halcyon (Survey crew)' },
  { id: 'council', line: null, title: 'Why they were left behind', row: 'Old shipping and supply records' },
  { id: 'vess', line: null, title: 'Forgotten crew stories', row: 'Notes from the old survey days' }
]);

/**
 * Every piece: which thread it belongs to, which lead files it, the world it is on, and the line stamped once held.
 */
export const PIECES = Object.freeze({
  'tallow-stencil': { thread: 'deepcut', lead: 'tallow-story', world: 'unit01', line: 'The torn tarp carries the stamp DC-7: Deepcut Seven.' },
  'tallow-rations': { thread: 'deepcut', lead: 'tallow-check', world: 'unit01', line: 'They took food packs as well as salt, enough to feed a crew.' },
  'kettle-page': { thread: 'deepcut', lead: 'kettle-story', world: 'unit07', line: 'A log page carries the initials A.R. from a Deepcut Seven shift.' },
  'cinderhalo-badge': { thread: 'deepcut', lead: 'cinderhalo-story', world: 'unit14', line: 'A lost radiation badge reads A. Renko, one of the cut-off crew.' },
  'cinderhalo-years': { thread: 'deepcut', lead: 'cinderhalo-check', world: 'unit14', line: 'She has kept the old station running for years.' },

  'lanternfall-glass': { thread: 'nine', lead: 'lanternfall-story', world: 'unit02', line: 'The dark glass matches Station Nine\'s old lamp pattern.' },
  'lanternfall-flare': { thread: 'nine', lead: 'lanternfall-check', world: 'unit02', line: 'Someone at Station Nine still fires signal flares.' },
  'bellows-stamp': { thread: 'nine', lead: 'bellows-story', world: 'unit04', line: 'The warm tank carries Station Nine\'s stamp.' },
  'quicklight-carrier': { thread: 'nine', lead: 'quicklight-story', world: 'unit11', line: 'Signe Tarrant answers on the old emergency radio channel.' },

  'ember-bolt': { thread: 'crucible', lead: 'ember-story', world: 'unit05', line: 'The heat pipe was cut using Crucible Four\'s tools.' },
  'ember-shelter': { thread: 'crucible', lead: 'ember-check', world: 'unit05', line: 'The redirected heat keeps a hidden shelter warm.' },
  'lodestone-drums': { thread: 'crucible', lead: 'lodestone-check', world: 'unit12', line: 'The metal drums are coded to Marcus Teale\'s old station.' },
  'cinderhalo-workshop': { thread: 'crucible', lead: 'cinderhalo-story', world: 'unit14', line: 'Marcus Teale welded spare station parts into guard machines.' },

  'mirrowen-seal': { thread: 'basin', lead: 'mirrowen-story', world: 'unit06', line: 'The drum seal belongs to Dry Basin Twelve.' },
  'mirrowen-still': { thread: 'basin', lead: 'mirrowen-check', world: 'unit06', line: 'The drum held leftover water from a makeshift drinking still.' },
  'teeter-mark': { thread: 'basin', lead: 'teeter-story', world: 'unit08', line: 'Ezra Pine\'s twin, Rin, marked the night pumps.' },
  'brinewire-clamp': { thread: 'basin', lead: 'brinewire-story', world: 'unit10', line: 'The copper clamp belongs to Rin, who got Ezra\'s message.' },
  'brinewire-tap': { thread: 'basin', lead: 'brinewire-check', world: 'unit10', line: 'The tap has been running since the station was cut off.' },

  'verdigris-glove': { thread: 'halcyon', lead: 'verdigris-story', world: 'unit09', line: 'An acid-worn glove carries a Halcyon survey patch.' },
  'verdigris-cistern': { thread: 'halcyon', lead: 'verdigris-check', world: 'unit09', line: 'A warning sign now guards the drinking tank below their runoff.' },
  'thornmere-cloaks': { thread: 'halcyon', lead: 'thornmere-story', world: 'unit13', line: 'Their rain cloaks are stitched from old Halcyon survey tarps.' },

  'bellows-tank': { thread: 'council', lead: 'bellows-check', world: 'unit04', line: 'Old reports claimed air ran out fast, yet the tank held weeks.' },
  'kettle-fuel': { thread: 'council', lead: 'kettle-check', world: 'unit07', line: 'Fuel logs show ships had enough fuel to rescue Deepcut Seven.' },
  'lodestone-routes': { thread: 'council', lead: 'lodestone-story', world: 'unit12', line: 'Supply ships passed the cut-off stations every week without stopping.' },

  'ligar-voice': { thread: 'vess', lead: 'ligar-story', world: 'unit03', line: 'A miner remembers radio voices from the old survey stations.' },
  'quicklight-quartermaster': { thread: 'vess', lead: 'quicklight-story', world: 'unit11', line: 'One old shuttle left before the storm and promised to return.' },
  'thornmere-roster': { thread: 'vess', lead: 'thornmere-story', world: 'unit13', line: 'The old crew list is worn too thin to read every name.' }
});

/** Vess aboard the Avalon when a thread's last piece is filed. */
export const THREAD_BEATS = Object.freeze({
  deepcut: 'Joel and Ada Renko were left behind at Deepcut Seven. They used chemistry to keep their camp alive.',
  nine: 'Signe Tarrant kept a signal lamp burning for a rescue ship that never came. We are bringing one now.',
  crucible: 'Marcus Teale built those machines out of scrap to protect his people. They were never trying to start a war.',
  basin: 'Ezra and Rin Pine are talking on the radio again after years apart.',
  halcyon: 'The Halcyon survey crew has clean water tonight because of that warning sign.',
  council: 'The supply records show the Four Guilds could have brought those crews home. They chose not to spend the fuel.',
  vess: 'People forget the names on old work lists. I never forgot them.'
});

/** "The Crews Come Home", after the Cinder Halo boss. */
export const EPILOGUE = Object.freeze({
  baseline: [
    { shows: 'The reactor cooled and quiet; Fifth Guild workers walk up the Avalon\'s ramp to blankets and care.', say: 'The reactor is cool, and the workers the Four Guilds cut off are coming home.' },
    { shows: 'The old list of five stations left behind.', say: 'Everyone will finally know who the Fifth Guild really was.' }
  ],
  shots: {
    deepcut: { shows: 'Joel and Ada Renko at the foot of the ramp.', say: 'Joel and Ada Renko of Deepcut Seven, coming home together.' },
    nine: { shows: 'Signe Tarrant switches off her signal lamp.', say: 'Signe Tarrant of Station Nine can turn off her lamp now.' },
    crucible: { shows: 'Marcus Teale sets down his tools.', say: 'Marcus Teale of Crucible Four is done patching scrap machines.' },
    basin: { shows: 'The Pine twins on one deck.', say: 'Ezra and Rin Pine of Dry Basin Twelve, back together at last.' },
    halcyon: { shows: 'Halcyon survey tarps folded on a bunk.', say: 'The Halcyon crew is finally off that marsh.' },
    council: { shows: 'Three supply records placed on the table.', say: 'Now the Four Guilds have to face the crews they cut off.' },
    vess: { shows: 'Vess looking out over the quiet landing ramp.', say: null }
  }
});

/** The pieces held, from a function that answers whether a lead is done. */
export function heldPieces(isLeadDone) {
  return Object.keys(PIECES).filter(id => isLeadDone(PIECES[id].lead));
}

/** The pieces of one thread. */
export function piecesOf(threadId) {
  return Object.keys(PIECES).filter(id => PIECES[id].thread === threadId);
}

/** Threads whose every piece is held. */
export function completeThreads(held) {
  const have = new Set(held);
  return THREADS.filter(t => piecesOf(t.id).every(p => have.has(p))).map(t => t.id);
}

/** The pieces a lead files. */
export function piecesFiledBy(leadId) {
  return Object.keys(PIECES).filter(id => PIECES[id].lead === leadId);
}
