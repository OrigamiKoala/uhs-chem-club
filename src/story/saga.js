/**
 * saga.js — Main storyline spine, acts, clue registry, and world episodes.
 *
 * PURE DATA & LOGIC. Importable in Node, browser, and verifier tools.
 *
 * Core premise:
 *   Reports are flooding in from ordinary people about strange, seemingly magical phenomena
 *   linked to a mysterious group called the Fifth Guild. The Four Guilds send you (with Vess
 *   aboard the Avalon) to find out who the Fifth Guild is and what they are up to. Along the
 *   way, every phenomenon turns out to have a real scientific explanation. At the end, you
 *   discover the Fifth Guild is really just the remnants of workers cut off by the Four Guilds.
 */

export const ACTS = [
  {
    id: 'act1',
    order: 1,
    title: 'Act I: Strange Reports',
    question: 'Is the Fifth Guild really using magic to change matter and light?',
    answer: 'No. Everything they did follows the ordinary rules of atoms, light, and chemical bonds.',
    worlds: ['unit01', 'unit02', 'unit03'],
    summary: 'Heavy metal showed up inside pure salt, lighthouses went dark under strange lamps, and rock walls were sliced smooth like glass.'
  },
  {
    id: 'act2',
    order: 2,
    title: 'Act II: Impossible Heat and Matter',
    question: 'How are tanks staying hot, canals freezing solid, and metal appearing out of nowhere?',
    answer: 'None of it is magic. Heat, gases, phase changes, and mass balance expose the real cause.',
    worlds: ['unit04', 'unit05', 'unit06', 'unit07'],
    summary: 'A sealed tank stayed hot for 12 days in freezing air, volcano heat drained underground, canals froze solid, and a foundry log claimed more iron than its ore could hold.'
  },
  {
    id: 'act3',
    order: 3,
    title: 'Act III: Signs of a Hidden Crew',
    question: 'Who is behind these strange events, and why are they doing it?',
    answer: 'They are not magicians. They are cut-off workers who know real chemistry and are trying to keep their people alive.',
    worlds: ['unit08', 'unit09', 'unit10', 'unit11'],
    summary: 'Quiet ponds still making chemicals, acid runoff, copper pulled from marsh pools, and dust that speeds up fuel all point to a crew of former workers.'
  },
  {
    id: 'act4',
    order: 4,
    title: 'Act IV: The Truth About the Fifth Guild',
    question: 'Where is the Fifth Guild hiding, and what is really powering their work?',
    answer: 'They are the remnants of workers cut off by the Four Guilds, keeping an old nuclear reactor running on Cinder Halo.',
    worlds: ['unit12', 'unit13', 'unit14'],
    summary: 'Sorted metal drums lead to Cinder Halo, lead-lined armor shields against radiation, and an old nuclear reactor explains every strange report.'
  }
];

export const CLUES = {
  clue_erebus_mark: {
    id: 'clue_erebus_mark',
    act: 'act1',
    source: 'Erebus · Tower 20',
    name: 'Triangle Mark',
    summary: 'An unknown triangle mark stamped inside a shut-down shield tower.',
    note: 'None of the Four Guilds use this mark. Someone cut off from the usual channels left it behind.',
    /** Its side quest is archived, so nobody new can find it: the case board shows it only to a player who already did. */
    retired: true
  },
  clue_tallow_slag: {
    id: 'clue_tallow_slag',
    act: 'act1',
    source: 'Tallow · The Hopper',
    name: 'Bismuth Chunk',
    summary: 'A lump of heavy bismuth metal found mixed inside pure salt.',
    note: 'Pure salt contains only sodium and chlorine. Ordinary chemistry cannot turn salt into another element, so the metal was placed there.'
  },
  clue_lantern_lens: {
    id: 'clue_lantern_lens',
    act: 'act1',
    source: 'Lanternfall · The Lantern-Eater',
    name: 'Ultraviolet Lens',
    summary: 'A glass lens made for invisible ultraviolet light.',
    note: 'People reported ships vanishing into dark skies. They were traveling by ultraviolet light that human eyes cannot see.'
  },
  clue_ligar_scorch: {
    id: 'clue_ligar_scorch',
    act: 'act1',
    source: 'Ligar · Basalt Warden',
    name: 'Glass-Cut Rock',
    summary: 'Hard volcanic rock sliced as smooth as glass.',
    note: 'Normal cutting torches cannot melt rock this cleanly. Something at the site produced extreme heat.'
  },
  clue_bellows_warm: {
    id: 'clue_bellows_warm',
    act: 'act2',
    source: 'Bellows · The Compressor',
    name: 'The Warm Tank',
    summary: 'A sealed gas tank that stayed hot for 12 days in freezing air.',
    note: 'Normal gas cools quickly in freezing wind. Something inside the tank kept releasing heat on its own.'
  },
  clue_ember_siphon: {
    id: 'clue_ember_siphon',
    act: 'act2',
    source: 'Ember Reach · The Crucible',
    name: 'Underground Heat Pipe',
    summary: 'A wide pipe carrying volcano heat straight down under the ground.',
    note: 'Workers thought the heat had vanished into thin air. It was redirected underground to keep hidden shelters warm.'
  },
  clue_mirrowen_agent: {
    id: 'clue_mirrowen_agent',
    act: 'act2',
    source: 'Mirrowen · The Undertow',
    name: 'Canal Chemical Sample',
    summary: 'A sample of the chemical that made the shipping canals freeze over.',
    note: 'This substance does not occur naturally here. Someone mixed it in a real workshop.'
  },
  clue_kettle_ledger: {
    id: 'clue_kettle_ledger',
    act: 'act2',
    source: 'Kettle · Recipe Golem',
    name: 'The 50-Ton Iron Log',
    summary: 'A foundry log claiming 50 tons of iron came from 40 tons of ore.',
    note: 'Forty tons of ore can yield at most 28 tons of iron. Chemical reactions never create mass, so the extra metal came from somewhere else.'
  },
  clue_teeter_pan: {
    id: 'clue_teeter_pan',
    act: 'act3',
    source: 'Teeter · The Tipper',
    name: 'Hidden Salt Works',
    summary: 'Salt ponds that looked dead on the surface while pumps kept collecting material below.',
    note: 'Removing product continuously keeps the reaction moving forward. No magic was needed, only clever chemistry.'
  },
  clue_verdigris_leach: {
    id: 'clue_verdigris_leach',
    act: 'act3',
    source: 'Verdigris · The Leach',
    name: 'Acid Ore Runoff',
    summary: 'Strong acid waste flowing out from metal-washing tanks near the marsh.',
    note: 'People saw the water corroding right through steel pipes. The damage comes from ordinary strong acid waste.'
  },
  clue_brinewire_clamp: {
    id: 'clue_brinewire_clamp',
    act: 'act3',
    source: 'Brinewire · The Clamp',
    name: 'Pure Copper Bars',
    summary: 'Pure copper bars pulled straight out of salty marsh water using electricity.',
    note: 'Locals thought copper was growing out of muddy water. Electric current was plating copper directly from dissolved ions.'
  },
  clue_quicklight_flare: {
    id: 'clue_quicklight_flare',
    act: 'act3',
    source: 'Quicklight · The Flare',
    name: 'Yellow Dust and Worker Note',
    summary: 'Yellow dust from the fuel vents, plus a note from a former Four Guilds worker.',
    note: 'The dust is a catalyst that speeds up burning without being used up. The note shows the Fifth Guild are workers who were cut off and left behind.'
  },
  clue_lodestone_coil: {
    id: 'clue_lodestone_coil',
    act: 'act4',
    source: 'Lodestone · The Coil',
    name: 'Shipping Route Chip',
    summary: 'A route chip pulled from a giant magnet sorting metal drums in the canyon.',
    note: 'Every sorted metal drum was heading to the same place: Cinder Halo.'
  },
  clue_thornmere_carapace: {
    id: 'clue_thornmere_carapace',
    act: 'act4',
    source: 'Thornmere · The Carapace',
    name: 'Lead-Lined Armor Plate',
    summary: 'Tough plastic armor covering thick sheets of heavy lead.',
    note: 'Heavy lead sheets are not built for ordinary storms. People use lead to block harmful radiation.'
  },
  clue_cinderhalo_core: {
    id: 'clue_cinderhalo_core',
    act: 'act4',
    source: 'Cinder Halo · The Transmutation Core',
    name: 'The Reactor Logbook',
    summary: 'Logs from an old nuclear reactor restarted by the cut-off workers.',
    note: 'Splitting uranium atoms explains the steady heat, the heavy metals, and the lead shields. The Fifth Guild is just surviving workers the Four Guilds left behind.'
  }
};

export const SPINE_BEATS = [
  {
    id: 'beat_tallow_slag',
    act: 'act1',
    order: 1,
    title: 'Heavy Metal in Pure Salt',
    prereq: { bosses: ['unit01/boss-hopper'] },
    speaker: 'Vess',
    transmission: 'Reports claimed the Fifth Guild turned salt into gold, but the lump is bismuth. Ordinary chemistry cannot turn salt into another metal.',
    onScreen: 'Vess sets the grey bismuth chunk beside the star map.'
  },
  {
    id: 'beat_guild_inquiry',
    act: 'act1',
    order: 2,
    title: 'More Reports Coming In',
    prereq: { bosses: ['unit01/boss-hopper', 'unit03/boss-warden'] },
    speaker: 'Four Guilds Office',
    transmission: 'More reports of strange events are flooding in from workers across the region. Keep investigating the Fifth Guild and log every scientific answer you find.',
    onScreen: 'A short message arrives from the Four Guilds and settles into the case board.'
  },
  {
    id: 'beat_impossible_ledger',
    act: 'act2',
    order: 3,
    title: 'The 50-Ton Iron Log',
    prereq: { bosses: ['unit07/boss-golem'] },
    speaker: 'Vess',
    transmission: 'People swore the foundry created iron out of thin air, yet the math proves chemical reactions never create mass. Something else supplied the extra metal.',
    onScreen: 'The foundry log glows amber on the ship screen.'
  },
  {
    id: 'beat_the_catalyst',
    act: 'act3',
    order: 4,
    title: 'Who They Really Are',
    prereq: { clues: ['clue_quicklight_flare'] },
    speaker: 'Vess',
    transmission: 'The yellow dust is just a catalyst, and the note left behind came from workers the Four Guilds cut off years ago. The Fifth Guild are ordinary people using science to survive.',
    onScreen: 'Old worker records match the handwriting on the note from Quicklight.'
  },
  {
    id: 'beat_cinder_halo',
    act: 'act4',
    order: 5,
    title: 'The Trail Ends at Cinder Halo',
    prereq: { clues: ['clue_brinewire_clamp', 'clue_lodestone_coil', 'clue_thornmere_carapace'] },
    speaker: 'Vess',
    transmission: 'Every copper wire and sorted drum points to an old station on Cinder Halo. Whatever they are running there is giving off heat and radiation we can detect from orbit.',
    onScreen: 'The star map locks onto Cinder Halo as warning lights blink steady.'
  }
];

export const CAMPAIGN_STORY = [
  {
    speaker: 'Vess',
    text: 'Reports are flooding in from ordinary people about strange, seemingly magical events linked to a mysterious group called the Fifth Guild.'
  },
  {
    speaker: 'Vess',
    text: 'People say salt is turning into heavy metal, sealed tanks stay hot in freezing air, and lights vanish into darkness. The Four Guilds sent us to find out who the Fifth Guild is and what they are up to.'
  },
  {
    speaker: 'Vess',
    text: 'Strange machines left behind at each site follow the exact same rules of chemistry as the events around them. Figuring out the science is how you shut them down.'
  },
  {
    speaker: 'Vess',
    text: 'Visit each world, test the reports for yourself, and we will uncover the real science behind every event and find out who the Fifth Guild really is.'
  }
];

export const EPISODES = {
  // No route goes to Erebus while no side quest is set there; its world and this briefing are kept for the next one.
  erebus: {
    worldId: 'erebus',
    worldName: 'Erebus',
    act: 'act1',
    arrival: 'All 20 shield towers went dark at once, and workers found a strange triangle mark stamped inside.',
    closing: 'All 20 shield towers are running again, and we logged the unknown triangle mark on Tower 20.',
    spoilFamily: 'Shut-down towers',
    bossId: 'pylon-20',
    clueId: 'clue_erebus_mark',
    incident: 'All 20 shield towers went dark, leaving behind a strange triangle mark.',
    objective: 'Reconnect the power path in each tower to restore the shield.',
    caseFileNote: 'Unknown triangle mark found inside a shut-down shield tower.'
  },
  unit01: {
    worldId: 'unit01',
    worldName: 'Tallow',
    act: 'act1',
    arrival: 'Workers report that heavy grey metal appeared inside pure salt bins, and rumors say the Fifth Guild turned salt into gold.',
    closing: 'The salt plant is clear, and the grey lump turned out to be bismuth mixed into ordinary salt.',
    spoilFamily: 'Salt hopper',
    bossId: 'boss-hopper',
    clueId: 'clue_tallow_slag',
    incident: 'Heavy metal chunks appeared inside bins of pure white salt.',
    objective: 'Test the salt and look inside the atom to see whether chemistry can turn salt into another metal.',
    caseFileNote: 'Bismuth was mixed into pure salt. Ordinary chemistry cannot turn salt into heavy metal.'
  },
  unit02: {
    worldId: 'unit02',
    worldName: 'Lanternfall',
    act: 'act1',
    arrival: 'Locals say Fifth Guild ships vanish right in front of the lighthouses and that bright red lamps give no power.',
    closing: 'The lighthouses are back on, and we found a lens built for invisible ultraviolet light.',
    spoilFamily: 'Lighthouse rig',
    bossId: 'boss-eater',
    clueId: 'clue_lantern_lens',
    incident: 'The lighthouses went dark and bright red lamps stopped powering the solar plates.',
    objective: 'Test light and electrons to restore the towers and see how ships moved unseen in the dark.',
    caseFileNote: 'Ultraviolet lens found. The ships flew by light human eyes cannot see.'
  },
  unit03: {
    worldId: 'unit03',
    worldName: 'Ligar',
    act: 'act1',
    arrival: 'Miners reported a blast that sliced solid dark rock as smooth as glass and left strange gases leaking from the cracks.',
    closing: 'The miners are safe, and the melted rock shows someone used extreme heat in the quarry.',
    spoilFamily: 'Quarry rig',
    bossId: 'boss-warden',
    clueId: 'clue_ligar_scorch',
    incident: 'A blast left rock sliced glass-smooth and trapped miners behind leaking gases.',
    objective: 'Test how atoms bond in rock and tunnel gases so we can clear the pass safely.',
    caseFileNote: 'Volcanic rock melted glass-smooth from extreme heat, not magic.'
  },
  unit04: {
    worldId: 'unit04',
    worldName: 'Bellows',
    act: 'act2',
    arrival: 'Crews report fuel tanks bursting on their own and a sealed cylinder staying hot for 12 days in freezing air.',
    closing: 'The fuel tanks are safe, and that sealed cylinder really stayed hot for 12 days with no normal flame.',
    spoilFamily: 'Compressor rig',
    bossId: 'boss-compressor',
    clueId: 'clue_bellows_warm',
    incident: 'Fuel tanks spiked and shattered, and one sealed tank refused to cool down in freezing wind.',
    objective: 'Use gas behavior to make the tanks safe and investigate why the sealed tank stayed hot.',
    caseFileNote: 'A sealed tank stayed hot for 12 days in freezing air with no normal fuel.'
  },
  unit05: {
    worldId: 'unit05',
    worldName: 'Ember Reach',
    act: 'act2',
    arrival: 'Residents report their volcano heat vanished overnight, leaving cooking pots frozen on hot stoves.',
    closing: 'Shelter heat is restored, and we found a pipe diverting heat underground to a hidden shelter.',
    spoilFamily: 'Heat pipe rig',
    bossId: 'boss-crucible',
    clueId: 'clue_ember_siphon',
    incident: 'Volcano heat seemed to vanish, leaving frost right on the steam pipes.',
    objective: 'Track where the heat is actually going and restore warmth to the shelters.',
    caseFileNote: 'Heat was not destroyed. A hidden pipe moved it underground.'
  },
  unit06: {
    worldId: 'unit06',
    worldName: 'Mirrowen',
    act: 'act2',
    arrival: 'Boat crews report that a released liquid froze an entire shipping canal solid overnight.',
    closing: 'The canals are open again, and lab tests show the freezing substance was mixed in a real workshop.',
    spoilFamily: 'Canal rig',
    bossId: 'boss-undertow',
    clueId: 'clue_mirrowen_agent',
    incident: 'A mystery chemical froze the shipping canals solid and trapped the boats.',
    objective: 'Test the ice, melt the barrier, and separate the added chemical from the water.',
    caseFileNote: 'The freezing chemical was human-made in a real workshop, not magic.'
  },
  unit07: {
    worldId: 'unit07',
    worldName: 'Kettle',
    act: 'act2',
    arrival: 'Workers report the iron foundry made 50 tons of iron from only 40 tons of ore, which sounds impossible.',
    closing: 'The foundry is back in order, and the math proves chemical reactions cannot create 22 extra tons of iron.',
    spoilFamily: 'Foundry rig',
    bossId: 'boss-golem',
    clueId: 'clue_kettle_ledger',
    incident: 'Foundry records claim more iron came out than the raw ore can possibly make.',
    objective: 'Check chemical formulas and mass balance to see whether mass can appear from nowhere.',
    caseFileNote: 'Fifty tons of iron from 40 tons of ore breaks mass conservation. Extra metal came from elsewhere.'
  },
  unit08: {
    worldId: 'unit08',
    worldName: 'Teeter',
    act: 'act3',
    arrival: 'Locals say abandoned salt ponds that look dead on top keep producing salt out of nowhere.',
    closing: 'The hidden pumps are stopped. Draining the product nonstop kept the reaction moving forward.',
    spoilFamily: 'Pump rig',
    bossId: 'boss-tipper',
    clueId: 'clue_teeter_pan',
    incident: 'Quiet ponds that look completely stopped keep turning out new salt.',
    objective: 'Test how reactions balance out and how pumping product away keeps them running.',
    caseFileNote: 'Draining product kept the reaction running, turning quiet ponds into a working plant.'
  },
  unit09: {
    worldId: 'unit09',
    worldName: 'Verdigris',
    act: 'act3',
    arrival: 'People report green water corroding straight through solid steel pipes around the marsh fort.',
    closing: 'The drinking water is safe again, and tests trace the damage to ordinary strong acid waste.',
    spoilFamily: 'Acid pump rig',
    bossId: 'boss-leach',
    clueId: 'clue_verdigris_leach',
    incident: 'Sharp green runoff is bubbling in the marsh and corroding through steel pipes.',
    objective: 'Measure the acid concentration and pH, neutralize the waste tanks, and protect the drinking water.',
    caseFileNote: 'Strong acid waste from washing ore caused the pipe damage.'
  },
  unit10: {
    worldId: 'unit10',
    worldName: 'Brinewire',
    act: 'act3',
    arrival: 'Workers report strange sparks over salty pools and pure copper bars appearing in the muddy water.',
    closing: 'The power cables are disconnected. Electricity was pulling dissolved copper straight out of the water.',
    spoilFamily: 'Power clamp rig',
    bossId: 'boss-clamp',
    clueId: 'clue_brinewire_clamp',
    incident: 'Cables clamped to power lines run down into salty pools where copper builds up.',
    objective: 'Rebuild the dead batteries and see what electric current does inside salty water.',
    caseFileNote: 'Electric current plated pure copper out of dissolved ions in the marsh water.'
  },
  unit11: {
    worldId: 'unit11',
    worldName: 'Quicklight',
    act: 'act3',
    arrival: 'Operators report fuel towers bursting into flame ten times faster than normal after yellow dust appeared in the vents.',
    closing: 'The towers are safe, and a note found with the dust came from workers cut off by the Four Guilds years ago.',
    spoilFamily: 'Flare rig',
    bossId: 'boss-flare',
    clueId: 'clue_quicklight_flare',
    incident: 'Yellow dust in the fuel vents made identical fuel burn far faster and overheat.',
    objective: 'Time the reactions, test what the yellow dust actually does, and cool the towers.',
    caseFileNote: 'The dust is a catalyst. The note came from workers cut off by the Four Guilds.'
  },
  unit12: {
    worldId: 'unit12',
    worldName: 'Lodestone',
    act: 'act4',
    arrival: 'Miners report liquids changing from pale blue to deep ink blue and a giant magnet picking up only certain drums.',
    closing: 'The sorting magnet is off, and its route chip points straight to Cinder Halo.',
    spoilFamily: 'Sorting magnet',
    bossId: 'boss-coil',
    clueId: 'clue_lodestone_coil',
    incident: 'Unlabeled drums changed color on their own, and a magnet pulled only some of them off the line.',
    objective: 'Use electron rules, color, and magnetism to identify the metals and trace where the drums went.',
    caseFileNote: 'Color and magnetic pull come from unpaired electrons. The drums shipped to Cinder Halo.'
  },
  unit13: {
    worldId: 'unit13',
    worldName: 'Thornmere',
    act: 'act4',
    arrival: 'Swamp workers found an outpost wrapped in strange armor that bends steel knives.',
    closing: 'We opened the armor and found thick lead sheets built to block radiation, not weapons.',
    spoilFamily: 'Armored gate',
    bossId: 'boss-carapace',
    clueId: 'clue_thornmere_carapace',
    incident: 'An outpost in the swamp is sealed inside tough plastic-like armor plates.',
    objective: 'Learn how carbon chains build that armor, break its weak links, and see what lies underneath.',
    caseFileNote: 'Heavy lead sheets sit beneath the plastic armor to block radiation.'
  },
  unit14: {
    worldId: 'unit14',
    worldName: 'Cinder Halo',
    act: 'act4',
    arrival: 'We tracked the Fifth Guild to Cinder Halo, where an old station runs blazing hot with no fuel pipe going in.',
    closing: 'The reactor is cool and safe. The Fifth Guild turned out to be workers cut off by the Four Guilds, using nuclear science to survive.',
    spoilFamily: 'Old reactor',
    bossId: 'boss-core',
    clueId: 'clue_cinderhalo_core',
    incident: 'An old reactor on Cinder Halo produces steady heat and radiation with no fuel line.',
    objective: 'Measure the radiation, trace the splitting atoms, and lower the control rods to cool it down.',
    caseFileNote: 'Nuclear fission explains every strange report. The Fifth Guild are cut-off workers trying to survive.'
  },
  // Outside the acts: a neutral house that tests what anyone sends it. No boss, no clue and no ending, and open from the start, so it says
  // nothing about who the Fifth Guild are.
  unit15: {
    worldId: 'unit15',
    worldName: 'Touchstone',
    act: 'aside',
    arrival: 'Touchstone is an old laboratory. Any world can send it something to test, and its chemists have never joined a guild, so everyone trusts their results.',
    closing: null,
    bossId: null,
    clueId: null,
    incident: 'Samples arrive every week, and there are more of them than hands to test them.',
    objective: 'Take a place at the benches and do each experiment yourself. Send back a number, and say how far it can be trusted.',
    caseFileNote: null
  }
};

export function getClue(clueId) {
  return CLUES[clueId] || null;
}

export function getAct(actId) {
  return ACTS.find(a => a.id === actId) || null;
}

export function getSpineBeat(beatId) {
  return SPINE_BEATS.find(b => b.id === beatId) || null;
}

/** Check if a spine beat's prerequisites are met. */
export function isBeatUnlocked(beat, state = {}) {
  if (!beat) return false;
  const prereq = beat.prereq || {};
  const clearedBosses = new Set(state.bosses || []);
  const clearedContracts = new Set(state.contracts || []);
  const collectedClues = new Set(state.clues || []);

  if (prereq.bosses && !prereq.bosses.every(b => clearedBosses.has(b))) return false;
  if (prereq.contracts && !prereq.contracts.every(c => clearedContracts.has(c))) return false;
  if (prereq.clues && !prereq.clues.every(c => collectedClues.has(c))) return false;
  return true;
}

/** Returns the next unlocked spine beat that has not yet been marked as seen. */
export function getNextPendingBeat(state = {}) {
  const seen = new Set(state.beatsSeen || []);
  for (const beat of SPINE_BEATS) {
    if (!seen.has(beat.id) && isBeatUnlocked(beat, state)) {
      return beat;
    }
  }
  return null;
}

export function getEpisode(worldId) {
  return EPISODES[worldId] || null;
}

export function getAllEpisodes() {
  return Object.values(EPISODES);
}
