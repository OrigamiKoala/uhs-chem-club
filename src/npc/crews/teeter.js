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
        ['The main office shut these ponds down years ago, but hidden motors still run under the ledges every night.'],
        ['They accused me of sneaking salt out after closing to pay my mortgage. I’ve watched these terraces for thirty years.'],
        ['A still pool can still be busy underneath the surface. Nobody believes me until we prove it.']
      ],
      afterBench: {
        'q1-both': [
          ['Now we can prove a still pool is still moving both ways. That backed up my logbook with the council.']
        ]
      },
      afterClue: {
        clue_teeter_pan: [
          ['Hidden pumps draining the basin all night. Your report lifted the theft claim hanging over my head.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you tended these terraces?',
        say: [          'Since the concrete walls were still pale and wet. My wife and I raised two kids in the white cottage on the north ridge.',
          'Even after closure, I stayed on half pay as caretaker so the stone walls wouldn’t crumble in winter rain.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild affect your life here?',
        say: [          'Someone wired hidden pumps under my locked gates. When fresh salt turned up missing, the office blamed me.',
          'They threatened to evict us from our cottage if I couldn’t prove who restarted the terraces.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-both' },
        ask: 'What clears your caretaker report?',
        say: [          'Inspectors swear nothing can happen in a pond that looks dead still.',
          'Show them it’s still active under the surface so the office stops calling me a liar.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-both' },
        ask: 'Are you and your wife staying on the ridge?',
        say: [          'They pulled the eviction letter this morning. My wife already hung fresh curtains in the kitchen window.',
          'Thanks for sticking up for people nobody else checked on.'
        ]
      }
    ]
  },
  {
    id: 'teeter-raker', name: 'Jonah Wick', role: 'Salt raker', model: 'hand-m110',
    bio: 'Scrapes stubborn salt crust while watching clogged pipes threaten his wage.',
    helpsWith: ['q7-dissolve', 'q11-select'],
    schedule: [
      { post: 'free-1', act: 'idle', for: [20, 30] },
      { post: 'dissolve-11', act: 'idleShift', for: [15, 25] },
      { post: 'lean-8', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['The lower steps grow thick white crust every night, and I catch the blame for letting old basins clog up.'],
        ['Dry salt sings under the rake. Wet crust from illegal pumping feels like pulling concrete.'],
        ['If we can’t drop the extra salt out before it coats the intake valves, the whole terrace floods.']
      ],
      afterBench: {
        'q7-dissolve': [
          ['Pulling those minerals out early kept my pipes clear through two full tides.']
        ],
        'q11-select': [
          ['We got the good solid out clean this time. My back still hurts, but my pay came through.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why stay on a closed salt terrace?',
        say: [          'Ezra taught me to read crust thickness before he retired. It’s calm morning work, and I care for my mom nearby.',
          'Nobody else brings spare pins out to Cass when her motors rattle.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the night pumps hit you?',
        say: [          'Every morning I face twice the crust I was hired to rake, with no extra pay on my sheet.',
          'My wrists swell every night while whoever runs those secret drains takes the harvest and disappears.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q7-dissolve' },
        ask: 'What keeps clogging your drain pipes?',
        say: [          'Salt rides right into the narrow valve sleeves and sets like stone before sunrise.',
          'Find a way to clear that extra salt out early so we stop chipping valves open with hammers.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q7-dissolve' },
        ask: 'How are your wrists feeling now?',
        say: [          'Lightest shift I’ve had all month. I finished early enough to walk my mom down by the creek.',
          'I owe you a cup of lemon tea on the hill.'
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
        ['I sample water across all six terraces. Every pond marked empty on the official map is still full of strong brine.'],
        ['My knuckles sting raw every afternoon because secret overflows soak right through my spare gloves.'],
        ['If I miss one reading across those settled flasks, safety fines hit the whole crew.']
      ],
      afterBench: {
        'q2-k': [
          ['Your test on those settled flasks proved every pond follows the same rule no matter how much starts inside.']
        ],
        'q5-ice': [
          ['Your numbers caught the exact basin pushing out extra salt every night.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you become brine sampler?',
        say: [          'I used to bottle rainwater for a farm co-op. Abram offered me dry lab space if I watched his six basins.',
          'I keep colored glass marbles on my windowsill to catch the sunset.'
        ]
      },
      {
        id: 'impact',
        ask: 'What trouble did the Fifth Guild dump on your lab?',
        say: [          'Those night flows scrambled my baseline records. Two inspectors threatened to shut us down over mismatched flasks.',
          'And strong brine splashes ruined my only thick rubber gloves during a sudden surge.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-k' },
        ask: 'What looks weird across the pond samples?',
        say: [          'Different starting depths still settle into familiar ratios nobody here knew how to compare.',
          'Check those settled flasks so my report holds up when the inspectors come back.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-k' },
        ask: 'Did the inspectors accept your logs?',
        say: [          'They signed without a single red mark. I bought a new pair of thick gloves with the safety bonus.',
          'Thanks for taking my sample vials seriously.'
        ]
      }
    ]
  },
  {
    id: 'teeter-pumps', name: 'Cass Okafor', role: 'Pump mechanic', model: 'town-f017',
    bio: 'Keeps terrace motors alive after strangers bolted illegal drains onto her pipes.',
    helpsWith: ['q6-lean', 'q10-pressure'],
    schedule: [
      { post: 'k-6', act: 'look', for: [20, 30] },
      { post: 'k-13', act: 'idle', for: [15, 25] },
      { post: 'both-2', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Hidden motors run scorching hot every night on my circuit. Someone bypassed our switch box and stole power from the shack.'],
        ['My starter coils burned out last week from their extra load. Spares eat two months of our parts budget.'],
        ['Every time they drain the basin, the whole terrace just speeds up and makes more.']
      ],
      afterBench: {
        'q6-lean': [
          ['Now I see why draining the pond made it keep running all night instead of stopping.']
        ],
        'q10-pressure': [
          ['That tank is doing what it should. I stopped getting up at two to look at the needle.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you learn pump repair?',
        say: [          'My mom rebuilt farm pumps out in dry country. I could swap a bearing before I learned long division.',
          'Working with Abram and Jonah keeps me steady; we look out for each other when parts are late.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the secret drains do to your shack?',
        say: [          'Tripped switches and smoked coils left me crawling under wet decks at midnight with a flashlight in my mouth.',
          'Their extra load nearly fried our main transformer, which also lights Ezra’s porch steps.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-lean' },
        ask: 'Why did draining the pool keep the salt flowing?',
        say: [          'I thought draining it would empty the pond and stop it cold. Instead, it keeps churning out more crust.',
          'Show how draining keeps the pond running so Abram can shut their tap off.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-lean' },
        ask: 'How are the pump coils holding up?',
        say: [          'They’ve stayed cool and quiet all shift. Our switch needle didn’t even twitch tonight.',
          'You saved me a week of rewiring by lantern light.'
        ]
      }
    ]
  },
  {
    id: 'teeter-surveyor', name: 'Hugo Lantz', role: 'Terrace surveyor', model: 'crew-m101',
    bio: 'Watches aging stone walls and worries one leak could flood the lower road.',
    helpsWith: ['q3-q', 'q4-properties', 'q9-slope'],
    schedule: [
      { post: 'both-5', act: 'idle', for: [20, 30] },
      { post: 'q-17', act: 'idleShift', for: [15, 25] },
      { post: 'q-9', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I check every mortar crack between the stepped pools. Surging night pumps chew right through old stone.'],
        ['One collapsed wall dumps thick brine right across the school bus road below the ridge.'],
        ['Freshly mixed basins shift fast before settling. Knowing which way one leans helps me stay ahead of the next crack.']
      ],
      afterBench: {
        'q3-q': [
          ['Knowing which way that fresh pond would move let me brace the weak wall before night flow hit.']
        ],
        'q4-properties': [
          ['Your balance numbers helped me double-check every basin link on my wall map.']
        ],
        'q9-slope': [
          ['We burned a full load of good white lime. Those corner stones aren’t going anywhere.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What keeps you walking these stone walls?',
        say: [          'My granddad laid half these granite blocks by mule cart. Watching secret pumps beat them up feels personal.',
          'I carry putty in my pack and patch hairline cracks before rain freezes in them.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild risk the terraces?',
        say: [          'Unlogged surges loosened three corner stones right above the road. I stayed up putting warning boards out in the dark.',
          'If a wall bursts while kids ride down that hill, nobody forgives the surveyor who missed it.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-q' },
        ask: 'Which basin needs bracing first?',
        say: [          'Two freshly mixed pools look wild on my sheet, and I can’t brace every yard of wall at once.',
          'Figure out which way the mix will shift so I brace the right wall before dark.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-q' },
        ask: 'Are the stone walls holding safe?',
        say: [          'It’s dry along the road edge this morning. Bracing the right seam saved us half a week of concrete work.',
          'Thanks for keeping the road safe for everyone below.'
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
        ['Forty years raking salt, and lately I keep spotting my twin’s old wrench marks beside those hidden pumps.'],
        ['Dry Basin Twelve got cut off years back while I was away on medical leave. Rin never made the last plane out.'],
        ['Part of me hopes those night crews are strangers, and part of me prays Rin’s still alive.']
      ],
      afterBench: {
        'q8-free': [
          ['Seeing how hard some setups push through reminded me how stubborn Rin always was.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Tell me about your twin Rin.',
        say: [          'We did everything together growing up, even sharing one coat on winter shifts at Dry Basin Twelve.',
          'I broke my hip on leave the week the office closed the route. By the time I healed, they’d wiped it off the map.'
        ]
      },
      {
        id: 'impact',
        ask: 'Why do you think Rin touched these ponds?',
        say: [          'Only one person stamps a wrench check mark inside a collar with two tilted lines. That’s Rin’s habit.',
          'If my twin is alive in the Fifth Guild, then the Four Guilds left good people behind in the dark.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q8-free' },
        ask: 'What keeps you walking the ledges?',
        say: [          'My knees ache, but sitting inside waiting for silence hurts worse. I need to know if they built this setup to last.',
          'Check that basin when you can, and tell me straight.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q8-free' },
        ask: 'Still holding out hope for Rin?',
        say: [          'More than I have in twelve years. Nobody builds something this careful unless they’re trying to keep people alive.',
          'If you ever cross paths with my twin, tell them Ezra still leaves the porch light on.'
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
      'A metal filter washed down from the lower ponds last night, and I spotted it from up here.',
      'Could you grab it for me? My knees can’t handle those steep ramps anymore.'
    ],
    remind: [
      'Look in the middle of the salt ponds for a short mesh pipe crusted white with salt.'
    ],
    thanks: [
      'It’s packed full of fresh crystals. An abandoned pump wouldn’t clog up like this.',
      'Someone’s been running these ponds hard every night.'
    ],
    note: {
      title: 'Teeter · Old Raker\'s Find',
      speaker: 'Ezra Pine',
      text: 'A pump filter packed with fresh salt crystals from the lower ponds, proving someone has been running hidden pumps every night.'
    }
  }
});
