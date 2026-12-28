/**
 * mirrowen.js — the harbour crews whose canals froze (Mirrowen, unit06). Pure data, no THREE.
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
  'gantry-crane-1': { pos: [35.25, 32.75], look: [32, 26.5] },
  'shed-1': { pos: [-70.75, -83.75], look: [-82, -84] },
  'bollard-1': { pos: [-13.25, 23.25], look: [-12, 22.9] },
  'ice-wall-1': { pos: [-44.75, -55.75], look: [-51, -56] },
  'shed-2': { pos: [-81.75, -55.75], look: [-82, -66] },
  'bollard-2': { pos: [5.25, 23.25], look: [4, 22.9] },
  'ice-wall-2': { pos: [-44.75, -41.75], look: [-51, -42] },
  'shed-3': { pos: [-70.75, -24.25], look: [-82, -24] },
  'bollard-3': { pos: [25.25, 23.25], look: [24, 22.9] },
  'boil-1': { pos: [79.25, -94.75], look: [24, 50] },
  'states-2': { pos: [90.25, 92.75], look: [86, 104] },
  'boil-3': { pos: [12.75, -89.75], look: [24, 50] },
  'grip-4': { pos: [66.25, -29.25], look: [51.1, -30] },
  'states-5': { pos: [9.75, 92.75], look: [22, 104] },
  'separate-6': { pos: [-62.75, 42.75], look: [-82, 12] },
  'states-7': { pos: [49.75, 74.25], look: [44, 104] },
  'boil-8': { pos: [47.75, -66.75], look: [51.1, -30] },
  'crossing-9': { pos: [-28.75, -94.25], look: [24, 50] }
});

export const CREW = Object.freeze([
  {
    id: 'mirrowen-harbour', name: 'Lise Arden', role: 'Harbourmaster', model: 'town-f019',
    bio: 'Watches every boat freeze fast while medicine sits locked in the outer canal.',
    helpsWith: ['boss-undertow'],
    schedule: [
      { post: 'gantry-crane-1', act: 'look', for: [20, 30] },
      { post: 'bollard-3', act: 'idle', for: [15, 25] },
      { post: 'bollard-2', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Our supply boat with winter clinic medicine sits locked three piers out in solid ice. You can hear the tide groaning beneath it.'],
        ['Mirrowen’s harbor never froze in living memory. Someone dumped barrels off the dock overnight and shut down our whole town.'],
        ['Every hour that cargo boat stays trapped, I answer anxious calls from the clinic nurse and dock families.']
      ],
      afterClue: {
        clue_mirrowen_agent: [
          ['Mixed in a real factory from out of town. Whoever locked up our harbor did not care whose medicine sat on that deck.'],
          ['With the canals thawing out, the clinic cargo boat finally nudged forward toward the crane.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you run this harbor?',
        say: [          'Twenty-two tides and counting. My family ran flat-bottom ferries before the overhead crane cranes went up.',
          'Every dockworker knows I keep dry socks inside the harbor office for anyone who slips off a slick dock post.'
        ]
      },
      {
        id: 'impact',
        ask: 'What is trapped out in the frozen canal?',
        say: [          'Food, heating fuel, and the clinic’s insulin shipment. I can see the blue crate tarps from my window and still cannot reach them.',
          'A harbor town dies fast when its boats lock solid. Folks spent their savings waiting for delayed deliveries.'
        ]
      },
      {
        id: 'help',
        when: { beforeClue: 'clue_mirrowen_agent' },
        ask: 'What clears the ice barrier for good?',
        say: [          'Our water chemist Elif and cutter Ragna are testing how the canal froze. Once we understand the chemical, we break the block.',
          'Work through the harbor benches so we can pull that clinic boat to the dock.'
        ]
      },
      {
        id: 'after',
        when: { clue: 'clue_mirrowen_agent' },
        ask: 'Did the clinic boat reach the dock?',
        say: [          'Moored snug beneath Joss’s crane an hour ago. Every crate landed dry and intact.',
          'I never thought I would be so glad to hear ordinary waves slapping wood again.'
        ]
      }
    ]
  },
  {
    id: 'mirrowen-barge', name: 'Pim Doorn', role: 'Bargeman', model: 'hand-m112',
    bio: 'Lives aboard his frozen cargo boat and fears the tank splitting open.',
    helpsWith: ['q1-states'],
    schedule: [
      { post: 'shed-1', act: 'idle', for: [20, 30] },
      { post: 'shed-2', act: 'idleShift', for: [15, 25] },
      { post: 'ice-wall-1', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['My boat carries everything I own, and the frozen canal keeps squeezing her timber boat tighter every night.'],
        ['Normal ice forms slowly from the stone wall inward. This locked up from the center outward before sunrise.'],
        ['If the ice expands one more inch without cracking, I lose my home and my livelihood before morning.']
      ],
      afterBench: {
        'q1-states': [
          ['Seeing it is still water behaving differently calmed my nerves. At least the tank is not rotting under acid.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'You actually live on the cargo cargo boat?',
        say: [          'Bought her used twelve years ago with my father’s pension. Repainted the wheelhouse green every spring.',
          'Hauling grain and hardware between canals paid enough to raise my son comfortably ashore.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the sudden freeze cost you?',
        say: [          'Four missed freight runs and a boat groaning like broken ribs whenever tide lifts underneath.',
          'If I lose my certificate over late medicine crates, no shipper will hire a boatman my age.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-states' },
        ask: 'What worries you most about the canal ice?',
        say: [          'Dock folk whisper the Fifth Guild turned our water into something alien that corrodes timber planks.',
          'Test the ice honestly so I know whether my boat is sitting in frozen water or something worse.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-states' },
        ask: 'How is the boat holding up?',
        say: [          'boat planks stayed sound, and Ragna chipped a narrow breath seam along the bow today.',
          'First drink on deck is yours once I float her clear.'
        ]
      }
    ]
  },
  {
    id: 'mirrowen-crane', name: 'Joss Kell', role: 'Crane driver', model: 'crew-m108',
    bio: 'Keeps the dock crane oiled every day waiting for boats to move again.',
    helpsWith: ['q3-boil'],
    schedule: [
      { post: 'boil-1', act: 'idleShift', for: [20, 30] },
      { post: 'boil-8', act: 'look', for: [15, 25] },
      { post: 'boil-3', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['My crane sits idle overhead while crates pile up nowhere near the dock. No lifted crates means zero pay for dock hands.'],
        ['From up in the cab you see cloudy patches beside glassy water. Something weird happened to evaporation here.'],
        ['I still grease the gears each morning so we lift the second Lise blows the thaw whistle.']
      ],
      afterBench: {
        'q3-boil': [
          ['Understanding how water escapes below boiling explained the fog hovering strangely off the cold channel.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What is it like working way up in that cab?',
        say: [          'Quiet above the shouting. You hear gulls argue and see every boat turn into the lock half a mile early.',
          'I started slinging hemp ropes at sixteen and promised my wife I would never miss a shift.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the harbor shutdown hit dock families?',
        say: [          'No cargo offloaded means zero wages for twelve loaders, and grocery tabs at the corner shop are stretching thin.',
          'Nobody from the Fifth Guild left a note explaining why working families had to pay for their experiment.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-boil' },
        ask: 'What looked odd from the crane cab?',
        say: [          'Strange mist rises off the unfrozen slip even when the temperature stays well under boiling.',
          'Check how liquid turns to vapor so Elif knows what we are breathing up in the cab.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-boil' },
        ask: 'Are the loaders getting work again?',
        say: [          'We swung four pallets ashore this morning just testing the dockside lift. Good hearing steel clink again.',
          'You brought movement back to a silent pier.'
        ]
      }
    ]
  },
  {
    id: 'mirrowen-cutter', name: 'Ragna Holt', role: 'Ice cutter', model: 'crew-f101',
    bio: 'Saws channels by hand through stubborn canal ice until her arms shake.',
    helpsWith: ['q2-grip', 'q5-crossing'],
    schedule: [
      { post: 'states-2', act: 'look', for: [20, 30] },
      { post: 'states-7', act: 'idle', for: [15, 25] },
      { post: 'states-5', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I saw a gap open for Pim’s boat before dark, and by morning it locks back tighter than before.'],
        ['This ice grips hard enough to dull steel blades twice as fast as winter river ice.'],
        ['My shoulders burn every night lifting the saw. Knowing how much heat melting really takes will save my whole crew.']
      ],
      afterBench: {
        'q2-grip': [
          ['Seeing how tightly water molecules pull together explains why my saw blades shrieked against this barrier.']
        ],
        'q5-crossing': [
          ['Knowing how much heat goes into melting stopped us from wasting fuel warming slush halfheartedly.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Where did you learn ice cutting?',
        say: [          'Northern mountain lakes, clearing ferry docks before sunrise. My forearms came built for timber saws and cold water.',
          'Most folks hide indoors when sleet blows sideways. Someone has to cut the path for Pim and the mail boat.'
        ]
      },
      {
        id: 'impact',
        ask: 'How is this ice different from normal winter ice?',
        say: [          'Two snapped blades and a wrenched shoulder in one week. Every cut we make refreezes crooked before lunch.',
          'It felt cruel watching all that sweating work vanish overnight after a stranger dumped chemical drums in the lock.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-crossing' },
        ask: 'Why are your heat torches failing to cut through?',
        say: [          'We hold torches over the slab until the flame dies, and the thermometer barely budges past freezing.',
          'Track where that heat actually goes so we stop draining propane for nothing.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-crossing' },
        ask: 'Are the channels breaking open?',
        say: [          'Opened a clean path past the first bend before noon. Pim nearly threw his hat overboard cheering.',
          'Thank you for sparing my aching arms another wasted shift.'
        ]
      }
    ]
  },
  {
    id: 'mirrowen-chemist', name: 'Elif Sander', role: 'Water chemist', model: 'lab-f152',
    bio: 'Tests every canal water sample while worrying tainted water will reach town taps.',
    helpsWith: ['q6-solution', 'q7-separate'],
    schedule: [
      { post: 'separate-6', act: 'idle', for: [20, 30] },
      { post: 'bollard-1', act: 'idleShift', for: [15, 25] },
      { post: 'shed-3', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['They dumped whole cargo drums into our lock. Now the canal water refuses to behave like pure water anywhere downstream.'],
        ['I label every sample vial twice because town water tanks sit dangerously close to the flooded west slip.'],
        ['Until I separate that mystery additive out of the water, nobody dares let a pump pull from the east basin.']
      ],
      afterBench: {
        'q6-solution': [
          ['Measuring how much additive dissolved in each liter gave me my first real map of the dump plume.']
        ],
        'q7-separate': [
          ['Separating the added chemical out of our sample let me send clean water tests to the town council.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you start testing canal water?',
        say: [          'I grew up drinking muddy river water after storms until my town built its first sand filter. Clean water stuck with me.',
          'My lab bench stays cramped under the shed roof, yet it protects every kettle boiled in Mirrowen.'
        ]
      },
      {
        id: 'impact',
        ask: 'What scares you most about the chemical dump?',
        say: [          'High tide pushes canal water back toward the low wells. I stayed awake testing water samples by lantern light fearing sick kids by morning.',
          'Whoever dumped it vanished without leaving a warning sheet or telling us what they released into the water.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q7-separate' },
        ask: 'How can I help clean up the sample?',
        say: [          'Town council refuses to open the drinking intake until we pull the dissolved chemical back out cleanly.',
          'Separate the added chemical from the canal water so we prove what we are dealing with.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q7-separate' },
        ask: 'Are the town wells safe?',
        say: [          'Tested clean three rounds straight. I finally poured myself a glass straight from the water tank tap.',
          'You protected more than boats today.'
        ]
      }
    ]
  },
  {
    id: 'mirrowen-dockwatch', name: 'Bertil Moss', role: 'Dock watch', model: 'watch-m171',
    bio: 'Guards the night piers and blames himself for missing the barrel dumpers.',
    helpsWith: ['q4-solids'],
    schedule: [
      { post: 'grip-4', act: 'idleShift', for: [40, 60] },
      { post: 'ice-wall-2', act: 'look', for: [15, 25] },
      { post: 'crossing-9', act: 'idle', for: [20, 30] }
    ],
    task: 'mirrowen-seal',
    talk: {
      default: [
        ['I heard heavy drums rolling across the planks in the fog. By the time my lantern flickered on, only splash rings remained.'],
        ['I walked these docks for decades without missing a smuggler. Missing them stung worse than the sleet.'],
        ['White crystal grit coats the frozen mooring rings. We need to tell crystal salt apart from glass debris before reopening the gate.']
      ],
      afterBench: {
        'q4-solids': [
          ['Sorting crystal ice from glassy debris stopped me from clearing the wrong pile onto the public dock.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you walked night watch?',
        say: [          'Thirty years since my trawler ran aground. My knees forecast rain better than the weather mast.',
          'Most nights it is just slapping ropes and sleeping gulls. I never imagined waking up to a frozen ocean harbor.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the harbor folk react to your watch?',
        say: [          'Angry loaders asked how two crews dumped cargo drums right past my beat. I had no honest answer except thick fog.',
          'Lise stood by me, yet I still carry that sour guilt every time I hear Pim’s boat creak.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-solids' },
        ask: 'What is crusted along the mooring dock?',
        say: [          'Half the broken crust melts warm while shiny flecks stay stubbornly solid under the lamp.',
          'Test the solid samples so we keep dangerous glassy scrap off the walkway.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-solids' },
        ask: 'Is the pier safe for foot traffic?',
        say: [          'Swept clean and rope-marked. Even the loaders stopped glaring when I passed the dock post gate.',
          'Thank you for standing behind an old watchman.'
        ]
      }
    ]
  }
]);

/** The side task: no XP and nothing gated; the reward is the thanks and a note on the Case Board. */
export const TASKS = Object.freeze({
  'mirrowen-seal': {
    id: 'mirrowen-seal',
    worldId: 'unit06',
    giver: 'mirrowen-dockwatch',
    item: { label: 'Drum Seal', kind: 'bolt', pos: [-8.75, 25.75] },
    ask: [
      'Hooded figures dumped those drums into the canal and dragged the empties away in the dark.',
      'One drum dropped its metal cap near the mooring posts on the near dock. Could you bring it to me?'
    ],
    remind: [
      'Look by the mooring posts along the near dock for a fist-sized metal drum seal.'
    ],
    thanks: [
      'It is stamped with an industrial batch number. Nobody on Mirrowen ships chemicals in drums like this.',
      'The Fifth Guild must have a real chemical factory somewhere far away.'
    ],
    note: {
      title: 'Mirrowen · Dock Watch Log',
      speaker: 'Bertil Moss',
      text: 'A metal drum seal found on the dock, stamped with a factory batch number. No local business uses drums like it.'
    }
  }
});
