/**
 * thornmere.js — the swamp folk around the Fifth's armoured outpost (Thornmere, unit13). Pure data, no THREE.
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
  'carapace-gate-1': { pos: [30.75, -76.25], look: [44, -83] },
  'chains-1': { pos: [-3.25, 93.25], look: [0, 46] },
  'groups-2': { pos: [-44.75, -11.75], look: [0, 46] },
  'isomers-3': { pos: [56.25, 16.75], look: [0, 46] },
  'polymers-4': { pos: [-40.25, -75.75], look: [0, 46] },
  'chains-5': { pos: [-37.25, 44.75], look: [0, 46] },
  'reactions-6': { pos: [5.75, -29.25], look: [0, 46] },
  'unsat-7': { pos: [5.25, 20.25], look: [0, 46] },
  'isomers-8': { pos: [20.25, 58.75], look: [0, 46] },
  'reactions-9': { pos: [46.75, -45.75], look: [44, -83] },
  'polymers-10': { pos: [-19.75, -51.75], look: [0, 46] },
  'reactions-11': { pos: [62.75, -73.75], look: [44, -83] },
  'chains-12': { pos: [-11.25, 62.25], look: [0, 46] },
  'unsat-13': { pos: [-14.25, -4.25], look: [0, 46] },
  'chains-14': { pos: [-35.25, 15.75], look: [0, 46] },
  'isomers-15': { pos: [31.75, 32.25], look: [0, 46] },
  'reactions-16': { pos: [7.75, -58.25], look: [0, 46] },
  'polymers-17': { pos: [-47.25, -49.25], look: [0, 46] }
});

export const CREW = Object.freeze([
  {
    id: 'thornmere-guide', name: 'Morwen Ashby', role: 'Swamp guide', model: 'town-f017',
    bio: 'Guides people around the armored fort in the swamp while worried about what runs inside.',
    helpsWith: ['s1-basics', 'boss-carapace'],
    schedule: [
      { post: 'chains-12', act: 'look', for: [20, 30] },
      { post: 'chains-5', act: 'idle', for: [15, 25] },
      { post: 'isomers-8', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['The Fifth Guild built their armored fort across the only dry mound our village used for winter firewood.'],
        ['Keep both boots on high ground. At night heavy machines run nonstop behind those slick plastic walls.'],
        ['Two of our neighbors came back dizzy from walking near their ditch. I won’t guide anyone inside till we know what’s in there.']
      ],
      afterBench: {
        's1-basics': [
          ['Sorting out those scrap pieces gave us our first clear look at what surrounds the village.']
        ]
      },
      afterClue: {
        clue_thornmere_carapace: [
          ['Heavy lead plates tucked under tough plastic armor. Everything inside was giving off radiation right beside our bog.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you guided people through Thornmere?',
        say: [          'Since my boots barely cleared the grass. Every dry mound and willow trail here has a name in my family.',
          'Tamsin and I share lamp oil during wet autumn weeks when fog swallows the fence.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the fort take from your village?',
        say: [          'They put wire straight across the only dry wood ridge for miles, forcing older people through knee-deep mud for firewood.',
          'Then people started getting nauseous near their fence with no fever at all.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 's1-basics' },
        ask: 'How can I help figure out that armor?',
        say: [          'Even steel knives bend off the panels bolted around that fort.',
          'Check out the workshop samples so we can figure out what holds those walls together.'
        ]
      },
      {
        id: 'after',
        when: { bench: 's1-basics' },
        ask: 'Do the village trails feel safer now?',
        say: [          'A little. People stopped whispering about swamp magic once we had real drawings on the table.',
          'Thanks for coming out into this wet mire for us.'
        ]
      }
    ]
  },
  {
    id: 'thornmere-reeds', name: 'Elias Fenn', role: 'Reed cutter', model: 'yard-m106',
    bio: 'Watches marsh reeds he weaves for roofs turn brittle near the fort drain.',
    helpsWith: ['s2-nucleophiles'],
    schedule: [
      { post: 'reactions-11', act: 'idle', for: [20, 30] },
      { post: 'carapace-gate-1', act: 'idleShift', for: [15, 25] },
      { post: 'reactions-9', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Healthy reeds bend in the wind. Every stalk downstream of their fort turned gray and snaps in my fingers.'],
        ['Thatching roofs pays my winter flour bill. Half my harvest patch rotted into brittle straw in one season.'],
        ['I need to know what they’re dumping behind those walls so our bog recovers before autumn leaks hit.']
      ],
      afterBench: {
        's2-nucleophiles': [
          ['Seeing what was in the drain helped Ivo figure out how to break down that tough coating.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long has your family thatched roofs here?',
        say: [          'Three generations tying reed bundles before rainy season. Good thatch keeps a roof dry fifteen winters.',
          'I like working alone in the cattails while dragonflies hang over the ditch.'
        ]
      },
      {
        id: 'impact',
        ask: 'How badly did the fort ruin your harvest?',
        say: [          'I lost half the north bed in one dry spell. Three cottages still need winter roofs because good stalks are scarce.',
          'Whenever I haul broken bundles past their gate, nobody even opens a slot to answer me.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 's2-nucleophiles' },
        ask: 'What is happening along the drain ditch?',
        say: [          'Sharp runoff comes down after every rainstorm, leaving waxy gray scum across the roots.',
          'Test that drain wash at the station so Ivo knows how to break down whatever coats the armor.'
        ]
      },
      {
        id: 'after',
        when: { bench: 's2-nucleophiles' },
        ask: 'Have you found enough healthy reeds?',
        say: [          'I cut two clean boatloads on the south bank away from the pipe. Enough to finish the last leaking cottage before rain.',
          'I’m glad someone finally paid attention to our bog.'
        ]
      }
    ]
  },
  {
    id: 'thornmere-chemist', name: 'Ivo Kalnins', role: 'Field chemist', model: 'lab-m154',
    bio: 'Bent his own field knife testing tough plastic armor pulled from the mud.',
    helpsWith: ['s3-groups', 's6-spectra'],
    schedule: [
      { post: 'polymers-17', act: 'idleShift', for: [20, 30] },
      { post: 'polymers-4', act: 'look', for: [15, 25] },
      { post: 'polymers-10', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I tried cutting a scrap panel and bent my steel blade sideways. Whoever made that plastic armor knew their stuff.'],
        ['They haul black tar and swamp oils behind their fence every night to cook new coatings.'],
        ['Those test scans tell us what’s actually inside their unmarked drums.']
      ],
      afterBench: {
        's3-groups': [
          ['Mapping those weak spots showed us where their plastic casing actually gives way.']
        ],
        's6-spectra': [
          ['Those scan peaks nailed down the exact solvent they dumped beside Elias’s reed patch.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why run field chemistry out in a swamp?',
        say: [          'City labs are clean and boring. Thornmere has wild oils and weird bark resins nobody cataloged properly.',
          'I promised Morwen I’d watch the ditch water so village roofs and wells stay safe.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild push past your work?',
        say: [          'It ruined my favorite pocket knife and left nasty fumes pooling across Brann’s salvage path.',
          'Worse, building armor this thick beside a tiny village means they’re hiding something serious.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 's3-groups' },
        ask: 'What breaks down those slick armor plates?',
        say: [          'Guessing bounces right off tough plastics. We need to find the weak groups built into them.',
          'Check out the workshop samples so we know where the armor gives way.'
        ]
      },
      {
        id: 'after',
        when: { bench: 's3-groups' },
        ask: 'Did you figure out the panel makeup?',
        say: [          'Close enough to make my old professor proud. I even bought myself a sturdier knife just in case.',
          'Thanks for thinking it through with me.'
        ]
      }
    ]
  },
  {
    id: 'thornmere-salvage', name: 'Brann Hollow', role: 'Salvager', model: 'crew-m111',
    bio: 'Wrenched his back lifting shockingly heavy panels dumped in the mud.',
    helpsWith: ['s4-stereo'],
    schedule: [
      { post: 'isomers-3', act: 'look', for: [20, 30] },
      { post: 'isomers-15', act: 'idle', for: [15, 25] },
      { post: 'unsat-7', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I haul iron pipe for a living, and one dumped panel nearly tore my back open. Way too heavy for plain plastic.'],
        ['They toss shiny valves straight into the muck without reusing them, like time mattered more than cash.'],
        ['Wait till you see what’s tucked under that plastic skin.']
      ],
      afterBench: {
        's4-stereo': [
          ['Seeing how mirrored shapes act differently explained why half those dumped seals leaked into the mud.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you salvaged gear in the mire?',
        say: [          'Ten wet years with muddy elbows. If an old pump drops under peat, I usually have it working by Friday.',
          'It sells enough iron to keep my boat patched and pay for my niece’s school books.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the heavy panel hurt you?',
        say: [          'I pulled a muscle lifting what looked like light foam board. Spent four days flat on my cot cursing expensive junk.',
          'Later Tamsin told me two friends came back dizzy after hauling scrap beside the same fence.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 's4-stereo' },
        ask: 'What confuses you about the scrap seals?',
        say: [          'Two rubber rings with the same formula fit totally differently in the valves, one tight and one leaking.',
          'Check how their shapes change the way they fit.'
        ]
      },
      {
        id: 'after',
        when: { bench: 's4-stereo' },
        ask: 'Is your back healing up?',
        say: [          'I’m slowly getting back on my feet. Left those heavy panels alone till we get proper carts.',
          'Thanks for warning a stubborn guy off trouble.'
        ]
      }
    ]
  },
  {
    id: 'thornmere-medic', name: 'Tamsin Orr', role: 'Camp medic', model: 'medic-f154',
    bio: 'Treats dizzy salvagers with no fever after they lingered near the fence.',
    helpsWith: ['s7-biochem'],
    schedule: [
      { post: 'groups-2', act: 'idle', for: [20, 30] },
      { post: 'chains-14', act: 'idleShift', for: [15, 25] },
      { post: 'unsat-13', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Two salvagers walked back pale and sick from that fence, no fever and no cuts. I’ve never seen that in this bog.'],
        ['Gideon’s little sister came in shaking too after picking berries downwind of the south mound.'],
        ['I tell every home to boil drinking water twice and stay back behind the markers till we know what’s wrong.']
      ],
      afterBench: {
        's7-biochem': [
          ['Your plain answers helped me explain safe limits to worried parents without scaring them half to death.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What is practicing medicine like in Thornmere?',
        say: [          'Mostly thorn scratches, damp coughs, and muddy knees. Plain care out of a tin-roof cabin.',
          'Nobody here should sit around wondering if the air in their yard is making them sick.'
        ]
      },
      {
        id: 'impact',
        ask: 'How are the sick salvagers doing?',
        say: [          'They’re resting indoors drinking warm soup. Both look steadier today, but I still feel sick wondering what caused it.',
          'I begged clinic boats to visit twice and got told to wait behind a paperwork queue.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 's7-biochem' },
        ask: 'How can I help your village patients?',
        say: [          'Parents need plain answers about how this stuff affects the body before panic empties the village.',
          'Finish those checks so I can give worried families clear advice.'
        ]
      },
      {
        id: 'after',
        when: { bench: 's7-biochem' },
        ask: 'Did the parents calm down?',
        say: [          'Gideon’s sister sat up eating hot soup tonight. The whole cabin felt lighter than it has all month.',
          'Thanks for sticking up for a small village clinic.'
        ]
      }
    ]
  },
  {
    id: 'thornmere-lookout', name: 'Gideon Marsh', role: 'Lookout', model: 'crew-m101',
    bio: 'Watches hooded haulers from the high ridge after his sister fell ill downwind.',
    helpsWith: ['s5-rings'],
    schedule: [
      { post: 'chains-1', act: 'idleShift', for: [40, 60] },
      { post: 'reactions-6', act: 'look', for: [15, 25] },
      { post: 'reactions-16', act: 'idle', for: [20, 30] }
    ],
    task: 'thornmere-thread',
    talk: {
      default: [
        ['My little sister got dizzy picking berries downwind of that gate. I’ve watched every hooded cart since that day.'],
        ['They roll heavy drums inside past midnight with shaded lamps, leaving torn dark cloth on the thorns.'],
        ['I stay on this ridge in the rain till someone opens those walls and explains what they parked by our village.']
      ],
      afterBench: {
        's5-rings': [
          ['Your tests helped Ivo explain why their dark tar drums shrugged off plain soap and rain.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Who else lives with you on the ridge?',
        say: [          'Just my sister Nora and an old dog that won’t chase anything faster than a toad.',
          'She weaves baskets to sell at the ferry landing. Seeing her too weak to sit up scared me badly.'
        ]
      },
      {
        id: 'impact',
        ask: 'Why refuse to come down off the ridge?',
        say: [          'Somebody has to count how many drums go past that gate. If nobody listens, at least our book has every time and load.',
          'That torn gray cloak matches what Tallow described. Knowing one group caused both makes me furious.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 's5-rings' },
        ask: 'What is in the drums rolling into the compound?',
        say: [          'Thick sweet-smelling oils that cling to the fence wire whenever trucks scrape past.',
          'Check those oil samples so Ivo can finish mapping what leaks downhill toward Nora’s berry patch.'
        ]
      },
      {
        id: 'after',
        when: { bench: 's5-rings' },
        ask: 'How is Nora doing tonight?',
        say: [          'She’s braiding reeds by the fire again. First time I came off the ridge before midnight in ten days.',
          'I owe you a lot, friend.'
        ]
      }
    ]
  }
]);

/** The side task: no XP and nothing gated; the reward is the thanks and a note on the Case Board. */
export const TASKS = Object.freeze({
  'thornmere-thread': {
    id: 'thornmere-thread',
    worldId: 'unit13',
    giver: 'thornmere-lookout',
    item: { label: 'Torn Cloak Thread', kind: 'cloth', pos: [31.75, -70.25] },
    ask: [
      'Last night one of those hooded workers snagged their cloak on the thorns by the gate.',
      'Could you grab that torn cloth for me? Stay clear of the gate itself.'
    ],
    remind: [
      'Check the thorn bushes near the gate for a scrap of dark gray cloth.'
    ],
    thanks: [
      'Heavy dark gray fabric, the exact same cloth the night watch on Tallow described.',
      'It really is the same Fifth Guild crew working across every world.'
    ],
    note: {
      title: 'Thornmere · Lookout\'s Find',
      speaker: 'Gideon Marsh',
      text: 'Dark gray cloak cloth torn on the thorns near the gate, matching the cloaks seen during the raid on Tallow.'
    }
  }
});
