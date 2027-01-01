/**
 * stage-story.js — one plain Stage 1 hook per bench.
 *
 * A stage card opens with the prompt. The hook sits above it and describes the
 * concrete phenomenon or damage seen at the site, with no world or sci-fi jargon.
 *
 * Rules, held by `verify:learn`:
 *   - one sentence, at most 20 words, no emoji;
 *   - Stage 1 only on built benches; no boss has any;
 *   - never gives the route or the answer, and uses only words already earned.
 *
 * Indexed by quest id, then by STAGE NUMBER (1-based).
 */
export const STAGE_STORY = {
  /* ---- Unit 01 — Tallow (Atoms) ---- */
  'q1-grain': { 1: 'Test the white salt mixed with dark grit from the broken container.' },
  'q2-core': { 1: 'Look inside the atom to see whether salt can turn into gold.' },
  'q3-catalogue': { 1: 'Line up the elements to see how their properties repeat.' },
  'q4-ledger': { 1: 'Count protons and neutrons to identify what is inside the unlabeled tank.' },
  'q5-assay': { 1: 'Measure the chlorine atoms\' mass to see if they match natural chlorine.' },
  'q6-weigh': { 1: 'Measure the sealed salt samples to find how much remains inside.' },

  /* ---- Unit 02 — Lanternfall (Light and Electrons) ---- */
  'q1-wave': { 1: 'Compare the red and violet warning lights flashing together.' },
  'q2-photon': { 1: 'Find out why a bright red lamp makes no power on the solar plate.' },
  'q3-lines': { 1: 'Read the sharp colored lines to identify the gas in the glowing tube.' },
  'q4-cloud': { 1: 'Map where an atom\'s electrons actually spend their time.' },
  'q5-numbers': { 1: 'Give every electron slot in an atom its own four-number address.' },
  'q6-filling': { 1: 'Fill each atom\'s electron levels from lowest energy upward.' },
  'q7-pes': { 1: 'Use the energy peaks to identify the unlabeled gray powder.' },
  'q8-trends': { 1: 'Pick a metal that gives up electrons easily to repair the solar plate.' },
  'q9-absorb': { 1: 'Measure the blue color to find what leaked into the clear coolant.' },
  'q10-wavefunctions': { 1: 'Map the peaks and empty spots of an electron wave.' },

  /* ---- Unit 03 — Ligar (Bonding) ---- */
  'q1-joins': { 1: 'Test why some broken rock crumbles easily while other rock stays hard.' },
  'q2-lattice': { 1: 'Pick a solid that survives high heat without carrying electricity.' },
  'q3-distance': { 1: 'Measure how much energy it takes to separate bonded atoms.' },
  'q4-dots': { 1: 'Draw how carbon and oxygen share electrons in the leaking gas.' },
  'q5-resonance': { 1: 'See why two bonds in one molecule end up the exact same length.' },
  'q6-shape': { 1: 'Work out the real 3D shape of each gas molecule.' },
  'q7-polarity': { 1: 'Find why only some leaking gases attract charged surfaces.' },
  'q8-hybrid': { 1: 'See how orbitals mix so carbon makes four identical bonds.' },
  'q9-orbitals': { 1: 'Test how a magnet can spot oxygen inside the air pipe.' },

  /* ---- Unit 04 — Bellows (Gases) ---- */
  'q1-knocks': { 1: 'Find why the pressure meter keeps climbing on the sealed tank.' },
  'q2-laws': { 1: 'Check how freezing wind should change a sealed gas tank\'s pressure.' },
  'q3-ideal': { 1: 'Calculate how much gas sits inside the tank without opening it.' },
  'q4-mixtures': { 1: 'Measure how much pressure each gas adds inside the mixed tank.' },
  'q5-speed': { 1: 'Time the leak from the hissing vent to identify the escaping gas.' },
  'q6-real': { 1: 'Check why a tank crushed to a tiny space broke the simple gas rule.' },

  /* ---- Unit 05 — Ember Reach (Thermodynamics) ---- */
  'q1-flow': { 1: 'Track which way heat moves through the frosted pipe.' },
  'q2-calorimetry': { 1: 'Use water temperature changes to identify the mystery metal pipe.' },
  'q3-enthalpy': { 1: 'Measure which fuel gives the most heat for every gram burned.' },
  'q4-bonds': { 1: 'Compare bonds broken and formed to see why reactions heat up or cool down.' },
  'q5-hess': { 1: 'Combine measured heating steps to find the heat of the sealed pipe.' },
  'q6-entropy': { 1: 'Watch why gas spreads across an empty room and never gathers back.' },
  'q7-gibbs': { 1: 'Find what decides when a heat-absorbing change happens on its own.' },
  'q8-work': { 1: 'Find what cooled the pump cylinder in a hot room.' },
  'q9-lattice': { 1: 'Find what it costs to turn a metal and a gas into ions.' },

  /* ---- Unit 06 — Mirrowen (States of Matter) ---- */
  'q1-states': { 1: 'Check whether the frozen canal ice is still water or something new.' },
  'q2-grip': { 1: 'Measure how strongly water molecules attract one another.' },
  'q3-boil': { 1: 'Find why water evaporates well below its boiling temperature.' },
  'q4-solids': { 1: 'Melt samples to tell crystal ice apart from glass.' },
  'q5-crossing': { 1: 'Track where added heat goes while solid ice melts at a steady temperature.' },
  'q6-solution': { 1: 'Measure how much chemical dissolved into each liter of canal water.' },
  'q11-measure': { 1: 'Read the glassware that every test of the canal water depends on.' },
  'q7-separate': { 1: 'Separate the dissolved chemical back out of the canal water.' },
  'q10-closed': { 1: 'Find what built up the pressure inside the sealed can.' },
  'q8-fraction': { 1: 'Work out what share of a mixed fuel is the light one.' },
  'q9-particles': { 1: 'Find how strong an unmarked bottle is from the temperature it freezes at.' },

  /* ---- Unit 07 — Kettle (Stoichiometry) ---- */
  'q2-names': { 1: 'Match the chemical formulas labeled on the samples to their names.' },
  'q3-change': { 1: 'Measure mass before and after a reaction to test whether mass changes.' },
  'q4-balance': { 1: 'Balance the furnace equation so every atom matches on both sides.' },
  'q5-ionic': { 1: 'Find which dissolved ions reacted to turn the clear water cloudy yellow.' },
  'q6-stoich': { 1: 'Calculate the most iron that 40 tons of ore can possibly make.' },
  'q8-kinds': { 1: 'Sort the furnace reaction records by what kind of change happened.' },
  'q12-predict': { 1: 'Work out what each pair of takeover chemicals makes before anyone mixes them.' },
  'q11-leftover': { 1: 'Find out what is still in the treated rinse water before it reaches the town stream.' },
  'q10-formula': { 1: 'Work out what the black dust on the ore carts is made of.' },
  'q9-hsab': { 1: 'Separate the mixed dissolved metals out of the water tank.' },
  'q13-colors': { 1: 'Name the metal in the sack that turned the flame green.' },
  'q14-tests': { 1: 'Find out which metals were dissolved in the two drums that ran together.' },
  'q15-metals': { 1: 'Work out which scrap metals water makes worse.' },
  'q16-nonmetals': { 1: 'Find out which bottles in the washroom must never meet.' },

  /* ---- Unit 08 — Teeter (Equilibrium) ---- */
  'q1-both': { 1: 'Check whether anything is still happening inside the quiet salt pond.' },
  'q2-k': { 1: 'Compare three equilibrium flasks that started with very different amounts.' },
  'q3-q': { 1: 'Predict which way a newly mixed flask will react.' },
  'q4-properties': { 1: 'See how the equilibrium constant changes when you flip or combine equations.' },
  'q5-ice': { 1: 'Calculate how much product a sealed flask holds at equilibrium.' },
  'q6-lean': { 1: 'Find why pumping product away keeps the salt pond running nonstop.' },
  'q7-dissolve': { 1: 'Find how to precipitate dissolved minerals before they clog the pipes.' },
  'q8-free': { 1: 'Compare reactions that stop early with ones that make mostly product.' },
  'q9-slope': { 1: 'Find how hot the kiln must be to turn stone into lime.' },
  'q10-pressure': { 1: 'Find how a sealed gas tank gained pressure with its valve shut.' },
  'q11-select': { 1: 'Find how to bring one metal out of the brine and leave the other.' },

  /* ---- Unit 09 — Verdigris (Acids and Bases) ---- */
  'q1-handover': { 1: 'Test what the green runoff is actually doing to the water.' },
  'q2-scale': { 1: 'Measure how acidic each tank is on the pH scale.' },
  'q3-weak': { 1: 'Find why two tanks with equal acid concentration corrode steel differently.' },
  'q4-structure': { 1: 'See how a molecule\'s shape makes one acid stronger than another.' },
  'q5-salts': { 1: 'Test whether a neutralized waste tank is actually safe.' },
  'q9-titrate': { 1: 'Use a burette and color indicator to measure an unknown acid.' },
  'q6-titrate': { 1: 'Track the full pH curve as base neutralizes each acid.' },
  'q7-buffer': { 1: 'Build a water mix that holds steady when acid splashes in.' },
  'q8-capacity': { 1: 'Measure how much acid the protected water tank can absorb before failing.' },
  'q10-polyprotic': { 1: 'Work out which form of phosphate is in the unlabeled drums.' },
  'q11-solids': { 1: 'Find why acid clears the crust from one pipe and not another.' },

  /* ---- Unit 10 — Brinewire (Electrochemistry) ---- */
  'q1-halves': { 1: 'Find what is moving between the two bolted metal plates.' },
  'q2-activity': { 1: 'Balance the electrons and water in the marsh reactions.' },
  'q3-galvanic': { 1: 'Test which metal loses electrons and reconnect the dead marsh battery.' },
  'q4-potential': { 1: 'Test which pair of metals produces the highest voltage.' },
  'q5-load': { 1: 'Track why the backup batteries lose voltage as they run.' },
  'q6-electrolysis': { 1: 'See what electric current pulls out of the salty water pool.' },
  'q7-agents': { 1: 'Find how many electrons one carbon keeps in a drawing.' },
  'q8-compete': { 1: 'Find which of three metals coats the plate first, and why.' },
  'q9-ladder': { 1: 'Find why one iron pile crumbles while the pile beside it holds.' },
  'q10-meter': { 1: 'Find how much silver is in the water with only a voltmeter.' },
  'q11-hydrogen': { 1: 'Find which ion gives the lamp its unknown lines.' },
  'q12-exceptions': { 1: 'Find which chloride fell apart in the warm bottle.' },
  'q10-angles': { 1: 'Find the shape of each ion in a solid sold as molecules.' },
  'q11-deficient': { 1: 'Find what joins two gases into the white crust.' },
  'q12-unlike': { 1: 'Find which end of the gas takes the nickel away.' },
  'q13-cells': { 1: 'Tell the unlabeled metal bars apart from X-ray figures.' },
  'q14-ionic': { 1: 'Read a formula from a cell that arrived without one.' },
  'q9-bands': { 1: 'Find which light the solar panel can use.' },

  /* ---- Unit 11 — Quicklight (Kinetics) ---- */
  'q1-watch': { 1: 'Time two identical fuel burns to see why one finished faster.' },
  'q2-law': { 1: 'Test which of the three liquids changes how fast the tank burns.' },
  'q3-time': { 1: 'Check if losing half the fuel takes the same time each round.' },
  'q4-collide': { 1: 'Compare particle collisions in cold fuel versus hot fuel.' },
  'q5-steps': { 1: 'Find which step in a multi-step burn controls the overall speed.' },
  'q6-shortcut': { 1: 'Test what the yellow dust does to speed up the fuel burn.' },
  'q7-orders': { 1: 'Work out when the spare tank runs dry without its gauge.' },
  'q8-steady': { 1: 'Find why the ozone alarm stopped at one reading.' },
  'q9-paths': { 1: 'Find why one load made two different fuels.' },

  /* ---- Unit 12 — Lodestone (Transition Metals) ---- */
  'q1-dblock': { 1: 'Check iron\'s electrons to identify the unknown +3 metal sample.' },
  'q2-charges': { 1: 'Test how one metal can form both +2 and +3 charges.' },
  'q3-complex': { 1: 'See why spilled ammonia turned pale blue water deep ink blue.' },
  'q4-shapes': { 1: 'Compare two samples with the same formula that behave differently.' },
  'q5-colour': { 1: 'Use the color of each liquid to identify the metal inside.' },
  'q6-spin': { 1: 'Find why the magnet attracts some metal samples and ignores others.' },
  'q7-isomers': { 1: 'Read a complex from its formula and give it a name.' },
  'q8-field': { 1: 'Rank four ligands by the light their complexes absorb.' },

  /* ---- Unit 14 — Cinder Halo (Nuclear Chemistry) ---- */
  'q1-still-warm': { 1: 'Find why the sealed ore samples stay warm in freezing air.' },
  'q2-what-comes-off': { 1: 'Test which materials block radiation emitted by the sealed samples.' },
  'q3-equations': { 1: 'Trace where the unexpected metals in the leftover dust came from.' },
  'q4-stability': { 1: 'Check which nuclei stay steady and which keep breaking down.' },
  'q5-half-gone': { 1: 'Use steady decay times to measure how old the camp samples are.' },
  'q6-shortfall': { 1: 'Find where the huge energy comes from with no fuel pipe going in.' }
};

/** The lead line for a stage (0-based index), or '' when the stage has none. */
export function storyFor(questId, stageIndex) {
  const id = String(questId || '').replace(/^.*\//, '');
  return STAGE_STORY[id]?.[stageIndex + 1] || '';
}
