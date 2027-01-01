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
    bio: 'Watches boats freeze fast while clinic medicine sits stuck in the outer canal.',
    helpsWith: ['boss-undertow'],
    schedule: [
      { post: 'gantry-crane-1', act: 'look', for: [20, 30] },
      { post: 'bollard-3', act: 'idle', for: [15, 25] },
      { post: 'bollard-2', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Our supply boat with winter medicine is stuck three piers out in solid ice. You can hear the tide groaning under it.'],
        ['Mirrowen’s harbor never froze in living memory. Someone dumped barrels off the dock overnight and shut down the whole town.'],
        ['Every hour that boat stays stuck, I get anxious calls from the clinic nurse and dock families.']
      ],
      afterClue: {
        clue_mirrowen_agent: [
          ['They mixed it in a real factory somewhere else. Whoever froze our harbor didn’t care whose medicine was on that deck.'],
          ['Now that the canals are thawing, the clinic boat finally nudged toward the crane.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you run this harbor?',
        say: [          'Twenty-two years and counting. My family ran flat-bottom ferries before the overhead cranes went up.',
          'Every dockworker knows I keep dry socks in the harbor office for anyone who slips off a wet post.'
        ]
      },
      {
        id: 'impact',
        ask: 'What is trapped out in the frozen canal?',
        say: [          'Food, heating fuel, and the clinic’s insulin. I can see the blue crate tarps from my window and still can’t reach them.',
          'A harbor town hurts fast when its boats freeze in. People spent their savings waiting for delayed deliveries.'
        ]
      },
      {
        id: 'help',
        when: { beforeClue: 'clue_mirrowen_agent' },
        ask: 'What clears the ice barrier for good?',
        say: [          'Elif and Ragna are testing how the canal froze. Once we know what’s in it, we can break the block.',
          'Help us get through these checks so we can pull that clinic boat to the dock.'
        ]
      },
      {
        id: 'after',
        when: { clue: 'clue_mirrowen_agent' },
        ask: 'Did the clinic boat reach the dock?',
        say: [          'It tied up right under Joss’s crane an hour ago. Every crate came off dry and intact.',
          'I never thought I’d be so glad to hear plain old waves slapping wood again.'
        ]
      }
    ]
  },
  {
    id: 'mirrowen-barge', name: 'Pim Doorn', role: 'Boatman', model: 'hand-m112',
    bio: 'Lives aboard his frozen cargo boat and worries the planks will split.',
    helpsWith: ['q1-states', 'q8-fraction'],
    schedule: [
      { post: 'shed-1', act: 'idle', for: [20, 30] },
      { post: 'shed-2', act: 'idleShift', for: [15, 25] },
      { post: 'ice-wall-1', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['My boat carries everything I own, and the ice keeps squeezing the wooden sides tighter every night.'],
        ['Normal ice forms slowly from the stone wall out. This froze from the middle outward before sunrise.'],
        ['If the ice pushes one more inch without cracking, I lose my home and my job before morning.']
      ],
      afterBench: {
        'q1-states': [
          ['Hearing it’s still plain water calmed my nerves. At least the wood isn’t rotting in acid.']
        ],
        'q8-fraction': [
          ['I had two more of those drums aboard. They’re out on the ice now, a long way from my stove.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'You actually live on the cargo boat?',
        say: [          'I bought her used twelve years ago with my dad’s pension. I repaint the wheelhouse green every spring.',
          'Hauling grain and hardware between canals paid enough to raise my son comfortably ashore.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the sudden freeze cost you?',
        say: [          'Four missed freight runs and a boat groaning like broken ribs whenever the tide lifts.',
          'If I lose my license over late medicine crates, no shipper will hire a boatman my age.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-states' },
        ask: 'What worries you most about the canal ice?',
        say: [          'People on the dock whisper the Fifth Guild turned our water into something that eats right through wood.',
          'Check the ice so I know if my boat’s stuck in frozen water or something worse.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-states' },
        ask: 'How is the boat holding up?',
        say: [          'The planks stayed sound, and Ragna chipped a narrow gap along the front today.',
          'First drink on deck is yours once she floats free.'
        ]
      }
    ]
  },
  {
    id: 'mirrowen-crane', name: 'Joss Kell', role: 'Crane driver', model: 'crew-m108',
    bio: 'Keeps the dock crane oiled every day waiting for boats to move again.',
    helpsWith: ['q3-boil', 'q10-closed'],
    schedule: [
      { post: 'boil-1', act: 'idleShift', for: [20, 30] },
      { post: 'boil-8', act: 'look', for: [15, 25] },
      { post: 'boil-3', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['My crane sits idle while crates pile up nowhere near the dock. No lifted crates means no pay for the crew.'],
        ['From up in the cab you see cloudy patches next to glassy water. Something weird happened to the surface.'],
        ['I still grease the gears every morning so we can lift the second Lise blows the thaw whistle.']
      ],
      afterBench: {
        'q3-boil': [
          ['Now we know why mist kept rising off cold water, so nobody’s panicking about weird fumes near my cab.']
        ],
        'q10-closed': [
          ['We loosened every lid in that shed before we lifted a single can. I slept fine.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What is it like working way up in that cab?',
        say: [          'It’s calm above the shouting. You hear gulls argue and see every boat turn in half a mile early.',
          'I started tying ropes at sixteen and promised my wife I’d never miss a shift.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the harbor shutdown hit dock families?',
        say: [          'No cargo unloaded means no wages for twelve loaders, and grocery tabs at the corner shop are getting tight.',
          'The Fifth Guild didn’t even leave a note saying why working families had to pay for their stunt.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-boil' },
        ask: 'What looked odd from the crane cab?',
        say: [          'Strange mist rises off the unfrozen slip even when the water’s nowhere near boiling.',
          'Check how that happens so Elif can tell us what we’re breathing up in the cab.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-boil' },
        ask: 'Are the loaders getting work again?',
        say: [          'We swung four pallets ashore this morning just to test the lift. It felt good hearing steel clink again.',
          'You brought life back to an empty pier.'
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
        ['I saw a gap open for Pim’s boat before dark, and by morning it freezes back tighter than before.'],
        ['This ice is tough enough to dull steel blades twice as fast as normal river ice.'],
        ['My shoulders burn every night from the saw. Knowing how much heat melting takes would save my whole crew.']
      ],
      afterBench: {
        'q2-grip': [
          ['Now I see why my blades screamed against this ice. It’s sticking together way harder than normal frost.']
        ],
        'q5-crossing': [
          ['Once we knew how much heat melting really takes, we stopped wasting fuel warming slush.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Where did you learn ice cutting?',
        say: [          'Northern lakes, clearing ferry docks before sunrise. My arms were built for saws and cold water.',
          'Most people hide inside when sleet blows sideways. Someone has to cut the path for Pim and the mail boat.'
        ]
      },
      {
        id: 'impact',
        ask: 'How is this ice different from normal winter ice?',
        say: [          'Two snapped blades and a wrenched shoulder in one week. Every cut we make refreezes before lunch.',
          'It felt rotten watching all that hard work vanish after someone dumped drums in the lock.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-crossing' },
        ask: 'Why are your heat torches failing to cut through?',
        say: [          'We hold torches over the ice until the fuel runs out, and the thermometer barely moves past freezing.',
          'Figure out where that heat’s going so we stop burning through propane for nothing.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-crossing' },
        ask: 'Are the channels breaking open?',
        say: [          'We opened a clean path past the first bend before noon. Pim nearly threw his hat in the water cheering.',
          'Thanks for sparing my arms another wasted shift.'
        ]
      }
    ]
  },
  {
    id: 'mirrowen-chemist', name: 'Elif Sander', role: 'Water chemist', model: 'lab-f152',
    bio: 'Tests every canal water sample while worrying tainted water will reach town taps.',
    helpsWith: ['q6-solution', 'q11-measure', 'q7-separate'],
    schedule: [
      { post: 'separate-6', act: 'idle', for: [20, 30] },
      { post: 'bollard-1', act: 'idleShift', for: [15, 25] },
      { post: 'shed-3', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['They dumped whole drums into our lock. Now the canal water doesn’t act like plain water anywhere downstream.'],
        ['I label every vial twice because the town water tanks sit way too close to the flooded west slip.'],
        ['Till I get that mystery stuff separated out, nobody dares pump water from the east basin.']
      ],
      afterBench: {
        'q6-solution': [
          ['Checking how much dissolved in each liter gave me my first clear map of the spill.']
        ],
        'q11-measure': [
          ['I finally have a bottle on my shelf whose strength I’d swear to. Every test I run starts with it.']
        ],
        'q7-separate': [
          ['Once I could pull that mystery stuff back out, I sent clean test reports to the town council.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you start testing canal water?',
        say: [          'I grew up drinking muddy river water after storms until our town built a sand filter. Clean water matters to me.',
          'My worktable is cramped under the shed roof, but it protects every kettle boiled in Mirrowen.'
        ]
      },
      {
        id: 'impact',
        ask: 'What scares you most about the chemical dump?',
        say: [          'High tide pushes canal water toward the low wells. I stayed up testing samples worried kids would get sick.',
          'Whoever dumped it took off without leaving a warning or telling us what it was.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q7-separate' },
        ask: 'How can I help clean up the sample?',
        say: [          'The town council won’t open the drinking intake until we pull the dissolved stuff back out cleanly.',
          'Separate it from the canal water so we know what we’re dealing with.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q7-separate' },
        ask: 'Are the town wells safe?',
        say: [          'It tested clean three times in a row. I finally poured myself a glass right from the tap.',
          'You did a lot more than free a few boats today.'
        ]
      }
    ]
  },
  {
    id: 'mirrowen-dockwatch', name: 'Bertil Moss', role: 'Dock watch', model: 'watch-m171',
    bio: 'Guards the night piers and blames himself for missing the barrel dumpers.',
    helpsWith: ['q4-solids', 'q9-particles'],
    schedule: [
      { post: 'grip-4', act: 'idleShift', for: [40, 60] },
      { post: 'ice-wall-2', act: 'look', for: [15, 25] },
      { post: 'crossing-9', act: 'idle', for: [20, 30] }
    ],
    task: 'mirrowen-seal',
    talk: {
      default: [
        ['I heard heavy drums rolling across the planks in the fog. By the time my lantern lit, all I saw were ripples.'],
        ['I’ve walked these docks for decades without missing a smuggler. Missing them stung worse than the sleet.'],
        ['White crusty grit coats the mooring rings. We need to sort salt from glass chips before opening the gate.']
      ],
      afterBench: {
        'q4-solids': [
          ['Sorting the ice from the glass scraps kept me from shoveling sharp pieces onto the public walkway.']
        ],
        'q9-particles': [
          ['Road salt on the walkway, sugar in my tea. I won’t mix those up again.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you walked night watch?',
        say: [          'Thirty years since my fishing boat ran aground. My knees call rain better than the weather mast.',
          'Most nights it’s just slapping ropes and sleeping gulls. I never pictured waking up to a frozen harbor.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the harbor crew react to your watch?',
        say: [          'Angry loaders asked how two crews dumped drums right past my beat. All I had was thick fog.',
          'Lise stood by me, but I still feel awful every time I hear Pim’s boat creak.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-solids' },
        ask: 'What is crusted along the mooring dock?',
        say: [          'Half the broken crust melts warm while shiny flecks stay solid under the lamp.',
          'Check those solid pieces so we keep sharp glass scrap off the walkway.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-solids' },
        ask: 'Is the pier safe for foot traffic?',
        say: [          'It’s swept clean and roped off. Even the loaders stopped glaring when I walked past the gate.',
          'Thanks for backing up an old watchman.'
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
      'People in hoods dumped those drums in the canal and dragged the empties off in the dark.',
      'One drum dropped its metal cap by the mooring posts on the near dock. Could you grab it for me?'
    ],
    remind: [
      'Check by the mooring posts on the near dock for a metal drum cap.'
    ],
    thanks: [
      'It’s stamped with a factory batch number. Nobody on Mirrowen ships drums like this.',
      'The Fifth Guild has to have a real workshop somewhere far away.'
    ],
    note: {
      title: 'Mirrowen · Dock Watch Log',
      speaker: 'Bertil Moss',
      text: 'A metal drum seal found on the dock with a factory batch number. No local business uses drums like it.'
    }
  }
});
