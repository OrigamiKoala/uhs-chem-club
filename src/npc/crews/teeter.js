/**
 * teeter.js — the crews of the terraced salt ponds (Teeter, unit08). Pure data, no THREE.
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
  'free-1': { pos: [-63.75, -15.25], look: [70, 30] },
  'both-2': { pos: [92.25, 38.75], look: [70, 30] },
  'properties-3': { pos: [23.75, -16.25], look: [0, 0] },
  'ice-4': { pos: [-18.75, 38.75], look: [70, 30] },
  'both-5': { pos: [36.75, 38.25], look: [70, 30] },
  'k-6': { pos: [78.25, -13.75], look: [70, 30] },
  'dissolve-7': { pos: [-63.75, 30.75], look: [70, 30] },
  'lean-8': { pos: [-19.75, -6.75], look: [0, 0] },
  'q-9': { pos: [8.75, 16.25], look: [0, 0] },
  'both-10': { pos: [64.75, 18.25], look: [70, 30] },
  'dissolve-11': { pos: [-45.25, 7.75], look: [70, 30] },
  'k-12': { pos: [37.25, 9.25], look: [0, 0] },
  'k-13': { pos: [93.75, 10.25], look: [70, 30] },
  'both-14': { pos: [67.25, 42.75], look: [70, 30] },
  'dissolve-15': { pos: [-41.75, 36.75], look: [70, 30] },
  'ice-16': { pos: [-17.25, 16.25], look: [0, 0] },
  'q-17': { pos: [10.25, 38.75], look: [70, 30] },
  'properties-18': { pos: [7.25, -4.75], look: [0, 0] }
});

export const CREW = Object.freeze([
  {
    id: 'teeter-warden', name: 'Abram Fisk', role: 'Pond warden', model: 'yard-m106',
    bio: 'Watches over shuttered salt terraces that woke up pumping silently at night.',
    helpsWith: ['q1-both', 'boss-tipper'],
    schedule: [
      { post: 'both-10', act: 'look', for: [20, 30] },
      { post: 'both-14', act: 'idle', for: [15, 25] },
      { post: 'k-12', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['The main office shut down these ponds years ago, yet hidden motors still hum beneath the ledges every single night.'],
        ['They accused me of sneaking salt out after closing to pay my mortgage. I spent thirty years keeping these terraces honest.'],
        ['A quiet pool can still run wild underneath the surface. Nobody believes me until we prove it right on the bench.']
      ],
      afterBench: {
        'q1-both': [
          ['Showing that quiet pools keep moving both ways backed up my logbook with the council.']
        ]
      },
      afterClue: {
        clue_teeter_pan: [
          ['Hidden pumps draining product nonstop all night. Your proof lifted the theft accusation hanging over my head.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you tended these terraces?',
        say: [          'Since the concrete walls were still pale and wet. My wife and I raised two kids in the white cottage on the north ridge.',
          'Even after closure, I stayed on half pay as caretaker so the stone stone walls would never crumble in winter rain.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild affect your life here?',
        say: [          'Someone wired hidden pumps under my shut gates. When fresh salt turned up missing, the main office blamed the caretaker on site.',
          'They threatened to evict us from the ridge cottage if I could not prove who restarted the terraces.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-both' },
        ask: 'What clears your caretaker report?',
        say: [          'Inspectors claim nothing can happen inside a pond that sits still as glass.',
          'Check whether reactions are still active inside that quiet basin so the main office stops calling me a liar.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-both' },
        ask: 'Are you and your wife staying on the ridge?',
        say: [          'The eviction letter got pulled this morning. My wife hung fresh curtains in the kitchen window.',
          'Thank you for standing behind folks nobody else checked on.'
        ]
      }
    ]
  },
  {
    id: 'teeter-raker', name: 'Jonah Wick', role: 'Salt raker', model: 'hand-m110',
    bio: 'Scrapes stubborn salt crust while watching clogged pipes threaten his wage.',
    helpsWith: ['q7-dissolve'],
    schedule: [
      { post: 'free-1', act: 'idle', for: [20, 30] },
      { post: 'dissolve-11', act: 'idleShift', for: [15, 25] },
      { post: 'lean-8', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Lower steps grow thick white crust every single night while I catch the blame for letting abandoned basins clog up.'],
        ['Dry salt sings under the rake teeth. Wet crust from illegal pumping pulls my shoulders halfway off.'],
        ['If we cannot drop dissolved salt out before it coats the intake valves, the whole terrace floods.']
      ],
      afterBench: {
        'q7-dissolve': [
          ['Knowing how to pull minerals out ahead of time kept my pipes clear through two full tides.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why stay on a closed salt terrace?',
        say: [          'Ezra taught me to read crust thickness before he retired. It is quiet morning work, and I care for my aging mother nearby.',
          'Nobody else brings spare wrench pins out to Cass when her motors rattle.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the night pumps hit you?',
        say: [          'Every morning I face twice the crust I was hired to rake, with zero extra hours on my sheet.',
          'My wrists swell nightly while whoever runs those secret drains pockets the harvest and vanishes.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q7-dissolve' },
        ask: 'What keeps clogging your drain pipes?',
        say: [          'Dissolved solids ride right into the narrow valve sleeves and lock into stone before sunrise.',
          'Find how to drop extra salt out safely so we stop chipping valves open with hammers.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q7-dissolve' },
        ask: 'How are your wrists feeling now?',
        say: [          'Lightest shift I pulled all month. Finished raking early enough to walk my mother down by the creek.',
          'Owe you a good cup of lemon tea on the ledge.'
        ]
      }
    ]
  },
  {
    id: 'teeter-sampler', name: 'Ottilie Brand', role: 'Brine sampler', model: 'lab-f152',
    bio: 'Logs pond water samples while nursing salt-burned hands from secret overflows.',
    helpsWith: ['q2-k', 'q5-ice'],
    schedule: [
      { post: 'ice-4', act: 'idleShift', for: [20, 30] },
      { post: 'ice-16', act: 'look', for: [15, 25] },
      { post: 'dissolve-15', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I collect water samples across all six terraces. Every pond marked empty on the official map holds strong active mixtures.'],
        ['My knuckles sting raw every afternoon because secret overflows soak straight through my spare gloves.'],
        ['If I miss one reading across the settled sample flasks, regional safety fines hit the whole crew.']
      ],
      afterBench: {
        'q2-k': [
          ['Comparing those settled sample flasks proved every terrace follows one rule regardless of how much started inside.']
        ],
        'q5-ice': [
          ['Calculating the final settled amounts caught the exact basin pushing excess salt out nightly.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you become brine sampler?',
        say: [          'I used to bottle rainwater samples for a farm co-op. Abram offered steady indoor lab space if I watched his six basins.',
          'I keep small colored glass marbles on my windowsill to catch the sunset over the terraces.'
        ]
      },
      {
        id: 'impact',
        ask: 'What trouble did the Fifth Guild dump on your lab?',
        say: [          'Night flows scrambled my clean baseline records. Two separate inspectors threatened to shut down our water grant over mismatched sample flasks.',
          'Worse, strong brine splashes ruined my only thick rubber gloves during a sudden pump surge.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-k' },
        ask: 'What looks weird across the pond samples?',
        say: [          'Different starting depths still settle into familiar ratios that nobody here knew how to compare cleanly.',
          'Test the settled sample flasks so my report stands up when inspectors knock.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-k' },
        ask: 'Did the inspectors accept your logs?',
        say: [          'Signed without a single red mark. I bought a fresh pair of thick gloves with the safety bonus.',
          'Thanks for taking my sample vials seriously.'
        ]
      }
    ]
  },
  {
    id: 'teeter-pumps', name: 'Cass Okafor', role: 'Pump mechanic', model: 'town-f017',
    bio: 'Keeps terrace motors alive after strangers bolted illegal drains onto her pipes.',
    helpsWith: ['q6-lean'],
    schedule: [
      { post: 'k-6', act: 'look', for: [20, 30] },
      { post: 'k-13', act: 'idle', for: [15, 25] },
      { post: 'both-2', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Hidden motors run scorching hot every night on my circuit. Somebody bypassed our power switch box and drained power straight off the pump shack.'],
        ['My own starter coils burnt crisp last week from their extra load. Spare windings eat two months of our parts budget.'],
        ['Every time they drain product from the basin, the whole terrace swings forward and works twice as hard.']
      ],
      afterBench: {
        'q6-lean': [
          ['Seeing how disturbing a settled pond pulls it forward explains exactly why their hidden drain kept running all night.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you learn pump repair?',
        say: [          'My mother rebuilt irrigation motors out in dry country. I could swap a bearing cap before I learned long division.',
          'Working alongside Abram and Jonah keeps me grounded; we look out for each other when parts arrive late.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the secret drains do to your shack?',
        say: [          'Tripped power switches and smoked copper coils left me crawling under wet decks at midnight with a torch between my teeth.',
          'Their illegal load nearly fried our main transformer, which also runs the lights along Ezra’s porch steps.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-lean' },
        ask: 'Why did draining the pool keep the salt flowing?',
        say: [          'I expected removing material to drain a pond empty and stop it dead. Instead, it keeps churning out more crust.',
          'Show how pulling product away shifts the whole balance so Abram can shut their tap down properly.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-lean' },
        ask: 'How are the pump coils holding up?',
        say: [          'Cool and quiet all shift. Our power switch needle never even twitched once tonight.',
          'Saved me a week of rewiring by lantern light.'
        ]
      }
    ]
  },
  {
    id: 'teeter-surveyor', name: 'Hugo Lantz', role: 'Terrace surveyor', model: 'crew-m101',
    bio: 'Watches aging stone stone walls and dreads one leak flooding the lower road.',
    helpsWith: ['q3-q', 'q4-properties'],
    schedule: [
      { post: 'both-5', act: 'idle', for: [20, 30] },
      { post: 'q-17', act: 'idleShift', for: [15, 25] },
      { post: 'q-9', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I inspect every mortar crack between the stepped pools. Surging night pumps chew straight through old stone walls.'],
        ['One collapsed stone wall dumps concentrated brine right across the school bus road below the ridge.'],
        ['Freshly mixed basins shift fast before settling. Knowing which direction a basin leans keeps me ahead of the next crack.']
      ],
      afterBench: {
        'q3-q': [
          ['Predicting which way a freshly mixed pond moves let me brace the weak wall before night flow hit.']
        ],
        'q4-properties': [
          ['Combining the balance numbers cleanly helped me double-check every basin link on my stone wall map.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What keeps you walking these stone walls?',
        say: [          'My granddad laid half these granite blocks by mule cart. Watching someone beat them up with hidden night pumping feels personal.',
          'I carry lime putty in my pack and patch hairline cracks before rain freezes inside them.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild risk the terraces?',
        say: [          'Unlogged surges loosened three corner stones right above the public road. I stayed up staking warning boards in the dark.',
          'If a wall bursts while kids ride down that switchback, nobody forgives the surveyor who missed it.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-q' },
        ask: 'Which basin needs bracing first?',
        say: [          'Two newly mixed pools read wild on my test sheet, and I cannot brace every yard of wall at once.',
          'Work out which way the mixed solution will shift so I reinforce the right stone wall before dusk.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-q' },
        ask: 'Are the stone stone walls holding safe?',
        say: [          'Dry as chalk along the road edge this morning. Bracing the right seam saved us half a week of concrete work.',
          'Appreciate you keeping the ridge road safe for everyone below.'
        ]
      }
    ]
  },
  {
    id: 'teeter-oldhand', name: 'Ezra Pine', role: 'Retired raker', model: 'town-m007',
    bio: 'Left Dry Basin Twelve years ago and wonders if his twin Rin still breathes.',
    helpsWith: ['q8-free'],
    schedule: [
      { post: 'properties-3', act: 'idleShift', for: [40, 60] },
      { post: 'properties-18', act: 'look', for: [15, 25] },
      { post: 'dissolve-7', act: 'idle', for: [20, 30] }
    ],
    task: 'teeter-filter',
    talk: {
      default: [
        ['Forty years raking salt, and lately I spot my twin’s old wrench marks right beside those hidden pumps.'],
        ['Dry Basin Twelve got cut off years back while I was away on medical leave. Rin never made the last supply flight out.'],
        ['Part of me hopes those night crews are strangers, and part of me prays Rin is still alive out there.']
      ],
      afterBench: {
        'q8-free': [
          ['Comparing reactions that stall early against ones that push through reminded me how stubborn Rin always was.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Tell me about your twin Rin.',
        say: [          'We did everything together growing up, sharing one coat during winter shifts at Dry Basin Twelve.',
          'I broke my hip on supply leave the week the main office sealed the route. By the time I healed, the map erased their name.'
        ]
      },
      {
        id: 'impact',
        ask: 'Why do you think Rin touched these ponds?',
        say: [          'Only one person stamps a wrench check mark inside a pipe collar with two tilted lines. That is Rin’s old habit.',
          'If my twin is alive among the Fifth Guild, then the Four Guilds left good people starving in the dark.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q8-free' },
        ask: 'What keeps you walking the ledges?',
        say: [          'My knees ache, yet sitting indoors waiting for silence hurts worse. Understanding how strongly a reaction drives forward helps me read their setup.',
          'Check that bench when you have a moment, and tell me straight if they built it to last.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q8-free' },
        ask: 'Still holding out hope for Rin?',
        say: [          'More than I have in twelve quiet years. Nobody builds something this careful unless they mean to keep people alive.',
          'If you ever cross my twin’s path out there, tell them Ezra still leaves the porch lamp burning.'
        ]
      }
    ]
  }
]);

/** The side task: no XP and nothing gated; the reward is the thanks and a note on the Case Board. */
export const TASKS = Object.freeze({
  'teeter-filter': {
    id: 'teeter-filter',
    worldId: 'unit08',
    giver: 'teeter-oldhand',
    item: { label: 'Clogged Pump Filter', kind: 'bolt', pos: [-3.75, -3.25] },
    ask: [
      'A metal pump filter washed down from the lower ponds last night, and I spotted it from the upper ledge.',
      'Could you fetch it for me? My knees cannot handle the steep stone ramps anymore.'
    ],
    remind: [
      'Look down in the middle of the salt ponds for a short mesh pipe crusted white with salt.'
    ],
    thanks: [
      'It is packed solid with fresh crystals. An abandoned pump would never clog up like this.',
      'Someone has been running these ponds hard every night.'
    ],
    note: {
      title: 'Teeter · Old Raker\'s Find',
      speaker: 'Ezra Pine',
      text: 'A pump filter packed with fresh salt crystals from the lower ponds, proving someone has been running hidden pumps every night.'
    }
  }
});
