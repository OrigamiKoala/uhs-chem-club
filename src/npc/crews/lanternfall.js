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
    bio: 'Keeps the glacier lighthouses lit so supply planes reach her daughter’s clinic.',
    helpsWith: ['q2-photon', 'boss-eater'],
    schedule: [
      { post: 'wave-9', act: 'look', for: [20, 30] },
      { post: 'wave-16', act: 'idle', for: [15, 25] },
      { post: 'photon-13', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Every tower went dark in one night, turning away the medicine plane carrying my daughter’s winter inhalers.'],
        ['I’ve kept these lights burning through blizzards for twelve years. Losing them all at once felt awful.'],
        ['Those bright red lamps shine right in my face, but the solar panels stay dead.']
      ],
      afterBench: {
        'q2-photon': [
          ['Now I know why those red lamps never charged the batteries. It wasn’t a dead panel after all.']
        ]
      },
      afterClue: {
        clue_lantern_lens: [
          ['An ultraviolet lens. Ships crossed my dark ice channel while my daughter waited for breathing medicine.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you become head keeper?',
        say: [          'I flew mail across this ridge until my lungs froze in a winter crash. They gave me the tower desk instead.',
          'My daughter Liv lives down in the valley camp. Every evening I blink the light twice to say dinner’s ready.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the blackout cost you?',
        say: [          'With the towers dark, the weekly plane circled twice in the whiteout and turned back with Liv’s medicine.',
          'I stayed up three nights checking fuses with frozen fingers, blaming myself for failing every pilot overhead.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-photon' },
        ask: 'Why are the backup lamps failing?',
        say: [          'Our backup red lamps are brighter than ever, but the solar panel won’t charge at all from them.',
          'Find out why bright light still leaves the panel dead so we can bring that plane in.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-photon' },
        ask: 'Did the supply plane make it in?',
        say: [          'It touched down on the ice strip an hour ago. Liv has her inhalers beside her bed and she’s breathing easily.',
          'I blinked the main light twice for her tonight. You gave our whole ridge its eyes back.'
        ]
      }
    ]
  },
  {
    id: 'lanternfall-fitter', name: 'Bram Okoro', role: 'Lamp fitter', model: 'crew-m103',
    bio: 'Repairs frozen lighthouse wiring while worrying over missing safety checks.',
    helpsWith: ['q1-wave', 'q8-trends', 'q11-hydrogen'],
    schedule: [
      { post: 'pes-1', act: 'idle', for: [20, 30] },
      { post: 'cloud-15', act: 'idleShift', for: [15, 25] },
      { post: 'pes-12', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Someone swapped the lenses in three towers without breaking a lock. My hands still ache from climbing down in that wind.'],
        ['Never touch a lamp casing barehanded, even when the whole sky looks dead dark.'],
        ['Ines pushed herself way too hard after the blackout. I just need the right wiring so she can get some sleep.']
      ],
      afterBench: {
        'q1-wave': [
          ['Now I know which warning light matches each line before I climb back up that icy ladder.']
        ],
        'q8-trends': [
          ['Using metal that actually holds up in this cold saved me half a day on the pole.']
        ],
        'q11-hydrogen': [
          ['I won’t hang a lamp again until I know what’s in it. This one I know.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you learn lighthouse repair?',
        say: [          'My uncle wired harbor cranes down south before bringing me up here to train on the towers.',
          'It’s lonely work, though Edvin keeps hot soup ready whenever I come off the ladder shivering.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild sabotage affect you?',
        say: [          'They messed with my locked lamp boxes while I slept below. I nearly froze two fingers checking every bolt twice.',
          'The inspector assumed I left the doors unlocked. One more slip and I’m off the glacier for good.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-wave' },
        ask: 'What went wrong with the warning lights?',
        say: [          'Both red and violet lights blink from the pole now, but the readings clash on my meter.',
          'Compare the two beams so I can wire the right lamp into the main lighthouse.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-wave' },
        ask: 'Are the towers safe to climb now?',
        say: [          'Much safer. The signals stopped clashing, and my gloves finally stayed dry long enough to warm up.',
          'Thanks for backing up my inspection log.'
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
        ['Every glass splinter out there stings. Normal tower glass is clear, never black.'],
        ['Until we figure out what replaced our coolant and lamp tubes, I can’t grind a proper spare.']
      ],
      afterBench: {
        'q3-lines': [
          ['Checking those colored lines saved my spare tubes from getting mixed up.']
        ],
        'q9-absorb': [
          ['Testing how dark the coolant turns catches bad glass before I put it up on a tower.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why grind lenses by hand out here?',
        say: [          'Machine-made glass cracks in sudden glacier cold. Hand-polishing lets me catch tiny flaws before winter sets in.',
          'My grandfather made glasses on the coast. I brought his brass tools with me and never left the shop.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the Fifth Guild take from your shop?',
        say: [          'They smashed my winter lens outside the north tower, and someone dumped blue stuff into my polishing tank.',
          'My knuckles are cracked from rushing spare blanks so Tavi can fly safely through the pass.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-lines' },
        ask: 'How can I help your workshop?',
        say: [          'Our spare gas tubes lost their labels in the break-in. The wrong gas ruins a polished glass ring in seconds.',
          'Check the glowing tubes so I know what I’m actually sealing inside.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-lines' },
        ask: 'Is the new lens ready?',
        say: [          'It’s already curing on the warm table. Knowing which gas went in saved me weeks of wasted work.',
          'Next time you stop by the shop, tap the glass and hear how clean it rings.'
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
        ['During the blackout a dark ship cut right across my nose with no lights on. I banked so hard I clipped a ridge.'],
        ['I steer by tower flashes through sleet. Without them, every run to the weather camps feels like flying blind.'],
        ['My sled runner is bent from that near miss. I owe Ines soup every morning she keeps pushing to relight those towers.']
      ],
      afterBench: {
        'q4-cloud': [
          ['Now that we mapped where the signal actually drifts, I trust my gauges in the fog again.']
        ],
        'q10-wavefunctions': [
          ['Finding those dead spots in the signal kept me from flying blind over the canyon.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What keeps you flying on this glacier?',
        say: [          'My brother works the outer weather camp with no road out. If I stop flying food and fuel, they run out.',
          'Clear mornings over blue ice beat any desk job, even when the wind leaves my ears ringing.'
        ]
      },
      {
        id: 'impact',
        ask: 'How close was that blackout encounter?',
        say: [          'Close enough to hear the air rush over my roof. I dropped twenty feet into snow before catching myself.',
          'They killed every tower lamp while flying fine in the dark. Risking pilots like that just to slip past is rotten.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-cloud' },
        ask: 'What is throwing off your cockpit gear?',
        say: [          'My old manuals drew neat little rings, but our gear picks up fuzzy clouds instead of clean lines.',
          'Map out what’s really going on so our engineers can fix these receivers properly.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-cloud' },
        ask: 'Are the flight runs safe again?',
        say: [          'I flew mail out to my brother this morning and landed right between the flags.',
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
        ['Someone tore out my blackout page and wiped the logbook. The regional office thinks I slept through my shift.'],
        ['I stay awake watching faint flashes against the sky for hours. I notice when someone flies past unlogged.'],
        ['Some unlabeled gray powder turned up beside my desk. I can’t turn the radio back on until we know what it is.']
      ],
      afterBench: {
        'q5-numbers': [
          ['Sorting out the labels helped me untangle the torn log sheets.']
        ],
        'q7-pes': [
          ['Your test on that gray powder proved someone tracked it right beside my desk.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you end up in the watch room?',
        say: [          'I grew up learning lamp codes from my deaf grandfather. Quiet lights always made more sense to me than loud voices.',
          'People call the hut lonely, but I hear every plane check in safe over the static.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild hit your post?',
        say: [          'They slipped behind the pole during the aurora and scrubbed the ink off my watch book.',
          'The office suspended me pending review. I spent years earning that job for my family.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q7-pes' },
        ask: 'What turned up beside your desk?',
        say: [          'Whoever wiped my desk spilled fine gray powder right across the battery tray.',
          'Check it out so I can tell the office what they left in my hut.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q7-pes' },
        ask: 'Did the office restore your job?',
        say: [          'I’m back on full watch tonight. I pinned your report inside the front cover of the new logbook.',
          'Thanks for clearing my name.'
        ]
      }
    ]
  },
  {
    id: 'lanternfall-hand', name: 'Edvin Sorell', role: 'Camp hand', model: 'hand-m110',
    bio: 'Keeps the camp stoves warm and watches crew morale sink in the dark.',
    helpsWith: ['q6-filling', 'q12-exceptions'],
    schedule: [
      { post: 'absorb-7', act: 'idleShift', for: [20, 30] },
      { post: 'trends-5', act: 'look', for: [15, 25] },
      { post: 'numbers-6', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Coffee freezes solid in your mug if you leave it on the rail out here. That dark week nearly broke everyone.'],
        ['Half the camp swore the Fifth Guild has magic night vision. I keep extra oil lanterns lit so nobody panics.'],
        ['Since power dropped, I’ve hauled coal uphill by hand to keep the house pipes from bursting.']
      ],
      afterBench: {
        'q6-filling': [
          ['Getting the camp power banks wired right cut my coal hauling in half. My back owes you a meal.']
        ],
        'q12-exceptions': [
          ['Anything in a brown bottle stays away from my stove now. I read the label twice.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What brought you to Lanternfall?',
        say: [          'I ran a ferry stove down on the flats before my bad joints pushed me somewhere drier.',
          'Somebody has to patch the doors and warm Bram’s boots after a climb. I like being useful.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the blackout change camp life?',
        say: [          'Without the lighthouse batteries holding charge, our heaters cut out twice in the freezing wind.',
          'Two younger hands nearly quit before dawn. It wears on you watching everyone shiver inside.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-filling' },
        ask: 'What would ease the load on camp?',
        say: [          'Our test box is out of tune, and nobody here knows how to set it right.',
          'Get those power banks sorted so we can stop running backup generators all night.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-filling' },
        ask: 'Is the camp house warm tonight?',
        say: [          'It’s warm enough that Ines took her wool coat off for the first time since the blackout.',
          'There’s a dry chair by the stove waiting for you.'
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
      'The night they came, I saw a flash by the north pole. A color I couldn’t name.',
      'Something broke out there. Bring me whatever glass you find near the bottom.'
    ],
    remind: [
      'The pole is out on the ice to the east. Check around the base.'
    ],
    thanks: [
      'Dark glass, almost black. None of our lamps use glass like this.',
      'I’ll file it with the blackout report.'
    ],
    note: {
      title: 'Lanternfall · Signal Log',
      speaker: 'Mara Quill',
      text: 'A dark glass shard found at the foot of the aurora mast. None of the glacier lamps use glass like it.'
    }
  }
});
