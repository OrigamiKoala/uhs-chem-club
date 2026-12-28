/**
 * lanternfall.js — the keepers of the glacier lighthouses and their camp (Lanternfall, unit02). Pure data, no THREE.
 *
 * Read by the world (`three/npc/attach.js` builds a `three/npc/crew.js` from it), the talk card
 * (`src/npc/talk.js`) and the checks (`tools/verify-npc.mjs`). Shapes as in `src/npc/tallow-crew.js`.
 * Posts are world [x, z], proposed by `tools/npc/pick-posts.mjs` and held by `verify:npc`: clear ground,
 * reachable from the spawn, outside every bench's bay and off the boss arena.
 *
 * WHAT THEY SAY. The work here and the night the Fifth came. Lines never answer a bench; a line that
 * follows a bench (`afterBench`) speaks only once that bench is cleared, and only about what it meant here.
 */

export const POSTS = Object.freeze({
  'aurora-mast-1': { pos: [63.75, 9.75], look: [66.6, 7.6] },
  'pes-1': { pos: [-60.75, -72.25], look: [10, 40] },
  'wavefunctions-2': { pos: [-57.25, 57.25], look: [10, 40] },
  'cloud-3': { pos: [29.75, -72.75], look: [61.5, -50] },
  'wave-4': { pos: [18.25, 70.75], look: [14, 83] },
  'trends-5': { pos: [-53.25, -7.75], look: [10, 40] },
  'numbers-6': { pos: [-14.75, -44.25], look: [10, 40] },
  'absorb-7': { pos: [-13.75, 31.25], look: [10, 40] },
  'lines-8': { pos: [39.75, -28.75], look: [61, -22] },
  'wave-9': { pos: [28.75, 31.25], look: [10, 40] },
  'cloud-10': { pos: [-4.25, -92.25], look: [10, 40] },
  'wavefunctions-11': { pos: [-20.75, 70.75], look: [-24, 86] },
  'pes-12': { pos: [-75.75, -38.25], look: [10, 40] },
  'photon-13': { pos: [48.75, 58.25], look: [10, 40] },
  'trends-14': { pos: [-60.75, 24.25], look: [10, 40] },
  'cloud-15': { pos: [-29.25, -72.25], look: [10, 40] },
  'wave-16': { pos: [17.75, 5.25], look: [10, 40] },
  'cloud-17': { pos: [3.25, -65.25], look: [10, 40] }
});

export const CREW = Object.freeze([
  {
    id: 'lanternfall-keeper', name: 'Ines Halloran', role: 'Lighthouse keeper', model: 'pilot-f168',
    bio: 'Keeps the glacier lighthouse lamps lit so supply flights reach her daughter’s clinic.',
    helpsWith: ['q2-photon', 'boss-eater'],
    schedule: [
      { post: 'wave-9', act: 'look', for: [20, 30] },
      { post: 'wave-16', act: 'idle', for: [15, 25] },
      { post: 'photon-13', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Every tower went dark in one night, turning away the medicine flight carrying my daughter’s winter inhalers.'],
        ['I have kept these lighthouse lamps burning through blizzards for twelve years. Losing them all at once felt like losing my post.'],
        ['Bright red lamps burn straight in front of my eyes, yet the solar plates stay dead cold.']
      ],
      afterBench: {
        'q2-photon': [
          ['So light hits the solar plate in separate packets of energy. That explains why our red lamps left the batteries dry.']
        ]
      },
      afterClue: {
        clue_lantern_lens: [
          ['An ultraviolet lens. Ships moved straight across my dark ice channel while my daughter waited for breathing medicine.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you become head keeper?',
        say: [          'I flew cargo mail across this ridge until my lungs froze on a winter crash. They gave me the light tower desk instead.',
          'My daughter Liv lives down in the valley camp. Every evening I blink the lighthouse lamp twice to tell her dinner is warm.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the blackout cost you?',
        say: [          'With the towers dark, the weekly supply plane circled twice above the whiteout and turned back carrying Liv’s medicine.',
          'I stayed up three nights straight checking fuses with frozen fingers, blaming myself for failing every pilot overhead.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-photon' },
        ask: 'Why are the backup lamps failing?',
        say: [          'Our emergency red lamps shine brighter than ever, yet the solar receiver charges zero power from them.',
          'Find out why bright light still fails to wake the plate so we can bring the supply plane home.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-photon' },
        ask: 'Did the supply flight make it in?',
        say: [          'Wheels down on the ice strip an hour ago. Liv has her inhalers beside her pillow, breathing quiet again.',
          'I blinked the lighthouse lamp twice for her tonight. You gave our whole ridge its eyes back.'
        ]
      }
    ]
  },
  {
    id: 'lanternfall-fitter', name: 'Bram Okoro', role: 'Lamp fitter', model: 'crew-m103',
    bio: 'Repairs frozen lighthouse wiring while worrying over missing safety checks.',
    helpsWith: ['q1-wave', 'q8-trends'],
    schedule: [
      { post: 'pes-1', act: 'idle', for: [20, 30] },
      { post: 'cloud-15', act: 'idleShift', for: [15, 25] },
      { post: 'pes-12', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Someone swapped the lenses in three towers without cracking a single lock. My hands still ache from climbing down in frostbite wind.'],
        ['Never touch a tower lamp case barehanded, even when the sky looks dead dark.'],
        ['Ines pushed herself past exhaustion after the blackout. I just need the right lamp wiring so she gets some rest.']
      ],
      afterBench: {
        'q1-wave': [
          ['Now I know which warning light matches each frequency before I climb back up that icy ladder.']
        ],
        'q8-trends': [
          ['Picking a metal that actually stands up to this cold saved me half a day on the mast.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you learn lighthouse repair?',
        say: [          'My uncle wired harbor cranes down south before bringing me up here to apprentice on the wind towers.',
          'It is lonely metal work, though Edvin keeps hot broth waiting whenever I come off the ladder shivering.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild sabotage affect you?',
        say: [          'They tampered with my locked lamp housings while I slept below. I nearly lost two fingers in the frost checking every bolt twice.',
          'The inspector assumed I left the doors unlocked. One more slip gets me pulled off the glacier completely.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-wave' },
        ask: 'What went wrong with the warning lighthouse lamps?',
        say: [          'Both red and violet lights blink from the mast now, yet the receiver signals conflict on my meter.',
          'Compare the flashing beams so I can wire the right lamp into the main lighthouse lamp tower.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-wave' },
        ask: 'Are the towers safe to climb now?',
        say: [          'Much safer. The signals stopped fighting each other, and my gloves finally stayed dry long enough to warm up.',
          'Appreciate you backing up my check log.'
        ]
      }
    ]
  },
  {
    id: 'lanternfall-lenses', name: 'Selwyn Dace', role: 'Lens grinder', model: 'lab-m154',
    bio: 'Grinds every glacier lens by hand; spent months crafting the stolen glass.',
    helpsWith: ['q3-lines', 'q9-absorb'],
    schedule: [
      { post: 'wavefunctions-2', act: 'idleShift', for: [20, 30] },
      { post: 'trends-14', act: 'look', for: [15, 25] },
      { post: 'wavefunctions-11', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['They pried out a lens that took me three frozen months to polish by hand and smashed it in the snow.'],
        ['Every splinter on the drift out there stings my pride. Ordinary tower glass is clear, never black.'],
        ['Until we identify what replaced our coolant and lamp tubes, I cannot grind a proper replacement.']
      ],
      afterBench: {
        'q3-lines': [
          ['Reading those colored lines saved my spare tubes from being swapped by mistake.']
        ],
        'q9-absorb': [
          ['Checking how much color the coolant absorbs catches tainted glass before I mount it on a tower.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why grind lenses by hand out here?',
        say: [          'Machine-cast glass cracks under sudden glacier cold. Only slow hand-polishing catches tiny hairline flaws before winter hits.',
          'My grandfather made spectacles on the coast. I brought his brass measuring tools with me and never left the workshop.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the Fifth Guild take from your shop?',
        say: [          'My winter lens cracked into dark shards outside the north tower, and someone dumped a blue solution into my polishing coolant tank.',
          'My knuckles are split open from rushing spare blanks so Tavi can fly safely through the pass.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-lines' },
        ask: 'How can I help your workshop?',
        say: [          'Our spare gas tubes lost their labels in the raid. Fitting the wrong gas ruins a polished glass ring in seconds.',
          'Check the colored lines in the glowing tubes so I know what I am actually sealing inside.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-lines' },
        ask: 'Is the new lens ready?',
        say: [          'Already curing on the warm bench. Knowing the exact tube gas saved me weeks of wasted grinding.',
          'Next time you pass the shop, I will show you how clean the crystal rings when you tap it.'
        ]
      }
    ]
  },
  {
    id: 'lanternfall-pilot', name: 'Tavi Rourke', role: 'Sled pilot', model: 'pilot-m167',
    bio: 'Flies mail and medicine across whiteouts and nearly crashed during the blackout.',
    helpsWith: ['q4-cloud', 'q10-wavefunctions'],
    schedule: [
      { post: 'cloud-3', act: 'look', for: [20, 30] },
      { post: 'cloud-17', act: 'idle', for: [15, 25] },
      { post: 'cloud-10', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['During the blackout a dark ship cut straight across my nose with zero lights on. I banked so hard my sled clipped a ridge.'],
        ['I steer by tower flashes through sleet. Without them, every run out to the weather camps feels like flying blindfolded.'],
        ['My sled runner is bent from that near miss. I owe Ines soup every morning she fights to get those towers lit.']
      ],
      afterBench: {
        'q4-cloud': [
          ['Mapping where the signals actually drift gives me faith in the instruments again before I take off into fog.']
        ],
        'q10-wavefunctions': [
          ['Understanding the empty bands in our receiver wave stopped me from trusting dead spots over the canyon.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What keeps you flying on this glacier?',
        say: [          'My brother works the outer weather camp with no road out. If I stop hauling groceries and fuel, his team goes hungry.',
          'Flying clear mornings over blue ice beats any desk job, even when my ears ring from engine wind.'
        ]
      },
      {
        id: 'impact',
        ask: 'How close was that blackout encounter?',
        say: [          'Close enough to hear the tank whistle over my canopy. I dropped twenty feet into snow drift before leveling the skids.',
          'They had every lighthouse lamp killed while flying clean as daylight. That felt cruel, risking ordinary pilots to slip past unseen.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-cloud' },
        ask: 'What is throwing off your cockpit gear?',
        say: [          'My training manuals drew tidy neat rings, yet our receiver tracks fuzzy zones instead of solid lines.',
          'Map where electrons really sit so our flight engineers rebuild the lighthouse lamp receivers honestly.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-cloud' },
        ask: 'Are the flight runs safe again?',
        say: [          'Flew mail out to my brother this morning and landed square between the flags.',
          'I owe you a ride over the glacier rim on the next calm afternoon.'
        ]
      }
    ]
  },
  {
    id: 'lanternfall-watch', name: 'Mara Quill', role: 'Signal watcher', model: 'town-f017',
    bio: 'Logs every glacier signal and woke up to an erased blackout watch book.',
    helpsWith: ['q5-numbers', 'q7-pes'],
    schedule: [
      { post: 'aurora-mast-1', act: 'idle', for: [40, 60] },
      { post: 'lines-8', act: 'idleShift', for: [15, 25] },
      { post: 'wave-4', act: 'look', for: [20, 30] }
    ],
    task: 'lanternfall-shard',
    talk: {
      default: [
        ['Someone tore out my blackout log sheet and wiped the log sheet. Regional the office thinks I slept through the night.'],
        ['I sit awake watching faint flashes against green aurora sky for hours. I know when someone flies past unlogged.'],
        ['An unlabeled gray powder showed up beside the signal desk. I cannot restart the log radio until it is identified.']
      ],
      afterBench: {
        'q5-numbers': [
          ['Clear addresses for every electron slot helped me untangle the tangled log sheets.']
        ],
        'q7-pes': [
          ['Identifying that gray powder proved someone planted residue right beside my watch desk.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you end up in the watch room?',
        say: [          'I grew up memorizing morse lamps with my deaf grandfather. Quiet visual signals always made more sense to me than loud voices.',
          'Everyone calls the hut lonely, yet I hear every plane safe home over the static.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild hit your post?',
        say: [          'They slipped behind the mast while the aurora peaked and scrubbed the ink straight off my watch book.',
          'The office suspended my radio job pending review. I spent years earning that post for my family.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q7-pes' },
        ask: 'What sits beside your signal desk?',
        say: [          'Whoever wiped my desk spilled fine gray powder right across the battery tray.',
          'Check the energy peaks so I can tell the office exactly what they dragged into my hut.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q7-pes' },
        ask: 'Did the office restore your job?',
        say: [          'Back on full watch tonight. I pinned the powder report inside the front cover of the new logbook.',
          'Thank you for keeping my name clean.'
        ]
      }
    ]
  },
  {
    id: 'lanternfall-hand', name: 'Edvin Sorell', role: 'Camp hand', model: 'hand-m110',
    bio: 'Keeps the camp stoves warm and watches crew morale sink in the dark.',
    helpsWith: ['q6-filling'],
    schedule: [
      { post: 'absorb-7', act: 'idleShift', for: [20, 30] },
      { post: 'trends-5', act: 'look', for: [15, 25] },
      { post: 'numbers-6', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Hot coffee freezes solid in your mug if you leave it on the rail here. The dark week nearly broke camp spirits.'],
        ['Half the camp swore the Fifth Guild owns magic night vision. I just keep extra kerosene lanterns lit so nobody panics.'],
        ['Since the power dropped, I have been hauling coal uphill by hand to keep the camp house pipes from bursting.']
      ],
      afterBench: {
        'q6-filling': [
          ['Filling the camp power banks properly cut my coal hauling in half. My back owes you dinner.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What brought you to Lanternfall?',
        say: [          'I ran a ferry stove down on the flats before my arthritis pushed me somewhere dry and steady.',
          'Somebody has to patch the tent doors and warm Bram’s boots after a climb. I like being useful.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the blackout change camp life?',
        say: [          'Without lighthouse lamp batteries holding charge, our camp heaters sputtered out twice in freezing wind.',
          'Two younger hands threatened to quit before dawn. It wears on you watching good folk shiver indoors.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-filling' },
        ask: 'What would ease the load on camp?',
        say: [          'Our diagnostic bench tracks how electrons fill the subshells of an atom, and nobody here can calibrate it cleanly.',
          'Get that bank balanced so we can stop running backup generators all night.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-filling' },
        ask: 'Is the camp house warm tonight?',
        say: [          'Toasty enough that Ines took off her wool coat for the first time since the blackout.',
          'I kept a dry chair by the stove with your name on it.'
        ]
      }
    ]
  }
]);

/** The side task: no XP and nothing gated; the reward is the thanks and a note on the Case Board. */
export const TASKS = Object.freeze({
  'lanternfall-shard': {
    id: 'lanternfall-shard',
    worldId: 'unit02',
    giver: 'lanternfall-watch',
    item: { label: 'Tinted Glass Shard', kind: 'glass', pos: [63.75, 3.75] },
    ask: [
      'The night they came, I saw a flash out by the aurora mast. No colour I could name.',
      'Something broke out there. Bring me whatever glass you find by the mast.'
    ],
    remind: [
      'The mast stands out on the ice to the east. Look at its foot.'
    ],
    thanks: [
      'Dark glass, almost black. None of our lamps use glass like this.',
      'I will log it with the night of the blackout.'
    ],
    note: {
      title: 'Lanternfall · Signal Log',
      speaker: 'Mara Quill',
      text: 'A dark glass shard found at the foot of the aurora mast. None of the glacier lamps use glass like it.'
    }
  }
});
