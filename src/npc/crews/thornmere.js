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
    bio: 'Guides folk around the armored swamp walled building while fearing what hums inside.',
    helpsWith: ['s1-basics', 'boss-carapace'],
    schedule: [
      { post: 'chains-12', act: 'look', for: [20, 30] },
      { post: 'chains-5', act: 'idle', for: [15, 25] },
      { post: 'isomers-8', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['The Fifth Guild built their armored walled building across the only dry mound our village used for winter firewood.'],
        ['Keep both boots on high earth. At night heavy machines hum behind those slick plastic walls without stopping.'],
        ['Two of our neighbors came back dizzy from walking near their ditch. I refuse to guide anyone inside until we know what hides there.']
      ],
      afterBench: {
        's1-basics': [
          ['Reading the carbon chains in those scrap pieces finally gave us a starting map of what surrounds our village.']
        ]
      },
      afterClue: {
        clue_thornmere_carapace: [
          ['Heavy lead plates tucked underneath tough plastic armor. Everything humming inside was giving off radiation right beside our bog.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you guided people through Thornmere?',
        say: [          'Since my boots barely cleared the sedge grass. Every dry tussock and willow trail here has a name in my family.',
          'Tamsin and I share lantern oil during wet autumn weeks when fog swallows the fence line.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the walled building take from your village?',
        say: [          'They staked wire straight across the only dry timber ridge for miles, forcing older folk to wade knee-deep mud for firewood.',
          'Then people started getting strangely nauseous near their fence with no fever at all.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 's1-basics' },
        ask: 'How can I help figure out that armor?',
        say: [          'Even steel knives bend off the panels bolted around that compound.',
          'Start with the basics of those carbon chains in the workshop so we learn what holds their walls together.'
        ]
      },
      {
        id: 'after',
        when: { bench: 's1-basics' },
        ask: 'Do the village trails feel safer now?',
        say: [          'A little. Folk stopped whispering about dark magic once we started reading real molecules instead.',
          'Thank you for walking out into this wet mire for us.'
        ]
      }
    ]
  },
  {
    id: 'thornmere-reeds', name: 'Elias Fenn', role: 'Reed cutter', model: 'yard-m106',
    bio: 'Watches marsh reeds he weaves for roofs snap brittle near the walled building drain.',
    helpsWith: ['s2-nucleophiles'],
    schedule: [
      { post: 'reactions-11', act: 'idle', for: [20, 30] },
      { post: 'carapace-gate-1', act: 'idleShift', for: [15, 25] },
      { post: 'reactions-9', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Healthy reeds bend soft in gales. Every stalk downstream of their walled building turned gray and snaps clean in my fingers.'],
        ['Thatching roofs pays my winter flour bill. Half my harvest patch rotted into brittle straw in one season.'],
        ['I need to know what reactions run behind those walls so our bog recovers before autumn leaks set in.']
      ],
      afterBench: {
        's2-nucleophiles': [
          ['Seeing how those reactive pieces swap cleanly helped Ivo figure out what broke down the tough coating in the drain.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long has your family thatched roofs here?',
        say: [          'Three generations tying tight reed bundles before rain season hits. Good thatch lasts fifteen winters dry as bread.',
          'I like working quiet in the cattails while dragonflies hang bright above the ditch.'
        ]
      },
      {
        id: 'impact',
        ask: 'How badly did the walled building ruin your harvest?',
        say: [          'Lost half the north bed in one dry spell. Three cottages still wait on winter roofs because good stalks are scarce.',
          'Every time I haul broken bundles past their gate, nobody even opens a slot to answer me.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 's2-nucleophiles' },
        ask: 'What is happening along the drain ditch?',
        say: [          'Sharp chemical wash runs off every rainstorm, leaving waxy gray scum across the roots.',
          'Work through the attack reactions at the station so Ivo knows how to break down whatever coats the armor.'
        ]
      },
      {
        id: 'after',
        when: { bench: 's2-nucleophiles' },
        ask: 'Have you found enough healthy reeds?',
        say: [          'Cut two clean boatloads over on the south bank away from the pipe. Enough to finish the last leaking cottage before rain.',
          'Glad someone finally paid attention to our bog.'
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
        ['I tried cutting a discarded panel scrap and bent my steel blade sideways. That plastic armor was engineered hard.'],
        ['They haul black tar and swamp oils behind their fence every night to cook new coatings.'],
        ['Reading spectra and functional groups tells us honestly what hides inside those unmarked drums.']
      ],
      afterBench: {
        's3-groups': [
          ['Mapping the reactive groups showed us which weak spots actually open their plastic casing.']
        ],
        's6-spectra': [
          ['Matching those spectral peaks nailed down the exact solvent they dumped beside Elias’s reed patch.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why run field chemistry out in a swamp?',
        say: [          'City labs sit clean and boring. Thornmere leaks wild marsh oils and weird bark resins nobody cataloged properly.',
          'I promised Morwen I would watch the ditch water so village roofs and wells stay safe.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild push past your work?',
        say: [          'Ruined my favorite pocket blade and left flammable vapors pooling across the path Brann hauls salvage down.',
          'Worse, knowing someone built armor this thick right beside a tiny swamp village means they are hiding something serious.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 's3-groups' },
        ask: 'What breaks down those slick armor plates?',
        say: [          'Plain guessing bounces straight off tough polymers. We need to identify the reactive groups baked inside them.',
          'Work through the functional group stations so we know where the armor actually gives way.'
        ]
      },
      {
        id: 'after',
        when: { bench: 's3-groups' },
        ask: 'Did you figure out the panel makeup?',
        say: [          'Close enough to make my old professor proud. Even bought myself a sturdier knife just in case.',
          'Thanks for doing the sharp thinking with me.'
        ]
      }
    ]
  },
  {
    id: 'thornmere-salvage', name: 'Brann Hollow', role: 'Salvager', model: 'crew-m111',
    bio: 'Wrenched his back lifting shockingly heavy plastic panels dumped in the mud.',
    helpsWith: ['s4-stereo'],
    schedule: [
      { post: 'isomers-3', act: 'look', for: [20, 30] },
      { post: 'isomers-15', act: 'idle', for: [15, 25] },
      { post: 'unsat-7', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I haul iron pipe for a living, and one dumped plastic panel nearly tore my back open. Way too heavy for plain plastic.'],
        ['They dump gleaming valves straight into the muck without reusing them, as if time mattered more than cash.'],
        ['Wait till you see what sits tucked under that plastic skin.']
      ],
      afterBench: {
        's4-stereo': [
          ['Working out the three-dimensional shapes showed why mirrored molecules act completely differently around their seals.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you salvaged gear in the mire?',
        say: [          'Ten wet years with muddy elbows. If an old water gate pump drops under peat, I usually drag it back working by Friday.',
          'Sells enough iron to keep my boat caulked and my niece’s school books paid up.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the heavy panel hurt you?',
        say: [          'Pulled a ligament lifting what looked like light foam board. Spent four days flat on my cot cursing expensive garbage.',
          'Later Tamsin warned me two of my friends came back dizzy after hauling scrap beside the same fence.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 's4-stereo' },
        ask: 'What confuses you about the scrap seals?',
        say: [          'Two rubber rings with identical formulas sit completely differently inside the valves, one sealing tight and one leaking wet.',
          'Work out how molecule shapes and directions change how they fit.'
        ]
      },
      {
        id: 'after',
        when: { bench: 's4-stereo' },
        ask: 'Is your back healing up?',
        say: [          'Slowly getting back on my feet. Left those heavy lined panels strictly untouched until we have proper lead trolleys.',
          'Appreciate you warning a stubborn salvager off trouble.'
        ]
      }
    ]
  },
  {
    id: 'thornmere-medic', name: 'Tamsin Orr', role: 'Outpost medic', model: 'medic-f154',
    bio: 'Treats dizzy salvagers with zero fever after they lingered near the fence.',
    helpsWith: ['s7-biochem'],
    schedule: [
      { post: 'groups-2', act: 'idle', for: [20, 30] },
      { post: 'chains-14', act: 'idleShift', for: [15, 25] },
      { post: 'unsat-13', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Two salvagers walked back pale and sick from that fence, zero fever and zero cuts. I never saw symptoms like that in this bog.'],
        ['Gideon’s younger sister came in shaking too after picking berries downwind of the south mound.'],
        ['I tell every household to boil drinking water twice and stay back behind the timber markers until we understand the danger.']
      ],
      afterBench: {
        's7-biochem': [
          ['Understanding how those biological molecules hold together helped me explain real safe limits to terrified parents.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What is practicing medicine like in Thornmere?',
        say: [          'Mostly thorn scratches, damp coughs, and patching muddy knees. Simple honest care out of a tin roof cabin.',
          'Nobody in this village deserves to sit guessing whether their backyard air is quietly making them sick.'
        ]
      },
      {
        id: 'impact',
        ask: 'How are the sick salvagers doing?',
        say: [          'Resting indoors drinking warm broth. Both look steadier today, yet my stomach still twists thinking what caused it.',
          'I begged regional clinic boats to visit twice and got told to wait behind a paperwork queue.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 's7-biochem' },
        ask: 'How can I help your village patients?',
        say: [          'Parents need plain answers about how complex molecules work inside living bodies before panic empties the village.',
          'Finish the biochemistry work so I can give honest calm guidance to every worried family.'
        ]
      },
      {
        id: 'after',
        when: { bench: 's7-biochem' },
        ask: 'Did the parents calm down?',
        say: [          'Gideon’s sister sat up eating hot soup smiling tonight. The whole clinic cabin felt lighter than it has all month.',
          'Thank you for standing beside a small town doctor.'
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
        ['My little sister got dizzy picking blackberries downwind of that gate. I have watched every hooded cart since that afternoon.'],
        ['They roll heavy drums inside past midnight with lamps shaded low, leaving dark torn cloth on the thorns.'],
        ['I stay on the high ridge through rain until someone pulls those walls open and explains what they parked beside our village.']
      ],
      afterBench: {
        's5-rings': [
          ['Sorting out those sturdy ring molecules helped Ivo prove why their dark tar drums resisted plain soap and rain.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Who else lives with you on the ridge?',
        say: [          'Just my sister Nora and an old hound that refuses to chase anything faster than a toad.',
          'She weaves rush baskets to sell at the ferry landing. Seeing her too tired to sit up broke my calm wide open.'
        ]
      },
      {
        id: 'impact',
        ask: 'Why refuse to come down off the ridge?',
        say: [          'Somebody has to count how many drums roll past that gate. If authorities ignore us, at least our notebook holds every time and load.',
          'That torn gray cloak matches the fabric Tallow described. Knowing one group caused both hurts makes me even angrier.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 's5-rings' },
        ask: 'What is in the drums rolling into the compound?',
        say: [          'Thick sweet-smelling oil rings that cling hard on the fence wire whenever trucks scrape past.',
          'Work through the ring structures so Ivo finishes mapping what leaks downhill toward Nora’s berry patch.'
        ]
      },
      {
        id: 'after',
        when: { bench: 's5-rings' },
        ask: 'How is Nora doing tonight?',
        say: [          'Already braiding reeds again by the hearth. First time I left the watch ridge before midnight in ten days.',
          'I owe you more than words can carry, friend.'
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
      'Last night one of the hooded Fifth Guild workers snagged their cloak on the thorns near the gate.',
      'Could you grab that torn cloth for me? Just stay clear of the gate itself.'
    ],
    remind: [
      'Check the thorn bushes near the gate for a snag of dark grey cloth.'
    ],
    thanks: [
      'Heavy dark grey fabric, the exact same cloak cloth the night watch on Tallow described.',
      'It really is the same Fifth Guild crew operating across every world.'
    ],
    note: {
      title: 'Thornmere · Lookout\'s Find',
      speaker: 'Gideon Marsh',
      text: 'Dark grey cloak cloth torn on the thorns near the gate, matching the cloaks seen during the raid on Tallow.'
    }
  }
});
