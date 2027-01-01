/**
 * lodestone.js — the crews of the iron canyon (Lodestone, unit12). Pure data, no THREE.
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
  'spin-1': { pos: [-37.75, -43.75], look: [44, 86] },
  'complex-2': { pos: [81.75, 91.75], look: [44, 86] },
  'dblock-3': { pos: [-25.75, 67.75], look: [44, 86] },
  'shapes-4': { pos: [39.75, 4.25], look: [0, 0] },
  'complex-5': { pos: [35.25, 60.75], look: [44, 86] },
  'colour-6': { pos: [-19.75, 1.75], look: [0, 0] },
  'charges-7': { pos: [1.75, 36.75], look: [0, 0] },
  'complex-8': { pos: [74.75, 53.25], look: [44, 86] },
  'complex-9': { pos: [47.75, 92.75], look: [44, 86] },
  'dblock-10': { pos: [5.25, 77.25], look: [44, 86] },
  'spin-11': { pos: [-9.25, -30.25], look: [0, 0] },
  'colour-12': { pos: [-48.25, -7.75], look: [44, 86] },
  'shapes-13': { pos: [10.25, 8.25], look: [0, 0] },
  'complex-14': { pos: [32.75, 32.25], look: [44, 86] },
  'complex-15': { pos: [57.75, 70.75], look: [44, 86] },
  'spin-16': { pos: [-30.75, -22.25], look: [0, 0] },
  'complex-17': { pos: [89.25, 70.25], look: [44, 86] },
  'dblock-18': { pos: [-6.25, 57.75], look: [44, 86] }
});

export const CREW = Object.freeze([
  {
    id: 'lodestone-foreman', name: 'Teodor Valk', role: 'Canyon foreman', model: 'crew-m107',
    bio: 'Fights to save his canyon crew after a giant magnet hijacked their line.',
    helpsWith: ['q6-spin', 'boss-coil'],
    schedule: [
      { post: 'complex-9', act: 'look', for: [20, 30] },
      { post: 'complex-15', act: 'idle', for: [15, 25] },
      { post: 'complex-2', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['They bolted a giant magnet across our canyon floor and stripped off only the rarest drums, wrecking our contract.'],
        ['Keep steel wrenches off your belt near that coil. One careless step rips tools right out of your glove.'],
        ['If we can’t prove why only certain drums moved, the canyon shuts down and fifty families have to leave.']
      ],
      afterBench: {
        'q6-spin': [
          ['Your magnet test stopped the buyers from blaming Remy for hiding stolen drums.']
        ]
      },
      afterClue: {
        clue_lodestone_coil: [
          ['Every stolen metal drum went straight to Cinder Halo. At least now my crew gets our sorting track back.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long has your crew worked Lodestone?',
        say: [          'Twenty-four dry summers cutting ore out of red rock. My daughter learned to drive a rock truck right beside these cliffs.',
          'We never had a hijacked line until those dark trucks rolled past Pavel’s gate.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the stolen drums hit your workers?',
        say: [          'Buyers held back pay for the whole quarter. Remy nearly lost his house over missing drum counts he never signed.',
          'Half my crane crew is stuck waiting for inspectors to clear the sorting track.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-spin' },
        ask: 'What shuts down the magnet mystery?',
        say: [          'Buyers think our workers picked favorite shipments by hand. Nobody believes one huge magnet separated drums on its own.',
          'Show why only certain drums pulled onto those trucks so they clear my crew.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-spin' },
        ask: 'Is the canyon contract safe now?',
        say: [          'Buyers restored our quarterly order this morning. Remy even joked he might sleep without count sheets under his pillow.',
          'Thanks for keeping this canyon open for its families.'
        ]
      }
    ]
  },
  {
    id: 'lodestone-tally', name: 'Remy Osei', role: 'Shipping clerk', model: 'town-m007',
    bio: 'Faces ruin over dozens of missing drums stamped with his signature.',
    helpsWith: ['q2-charges', 'q7-isomers'],
    schedule: [
      { post: 'spin-1', act: 'idle', for: [20, 30] },
      { post: 'spin-16', act: 'idleShift', for: [15, 25] },
      { post: 'spin-11', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Dozens of sealed drums vanished right off my count sheet in the dark. The office says I owe the missing money.'],
        ['Every drum looks the same on the outside until you test what’s in the powder.'],
        ['Teodor swore he won’t let them ruin me before retirement, but the numbers still keep me up at night.']
      ],
      afterBench: {
        'q2-charges': [
          ['Your test proved one metal can turn up with different charges, matching my tags and taking that debt off my back.']
        ],
        'q7-isomers': [
          ['I put the brackets on every label now. Two buyers have asked me what they mean, and I could tell them.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you tallied canyon drums?',
        say: [          'Thirty-one years without a single missing barrel. I keep spare chalk in every pocket and count stacks twice.',
          'Two more winters and I promised my wife we’d retire near the orchards on the coast.'
        ]
      },
      {
        id: 'impact',
        ask: 'How badly did the theft threaten your family?',
        say: [          'Company lawyers froze my retirement pay and blamed the missing barrels on sloppy counting.',
          'Watching thirty years of clean work wobble over stolen metal hurt worse than losing money.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-charges' },
        ask: 'What helps fix your drum sheet?',
        say: [          'Clerks won’t accept two different colored batches carrying the same metal name.',
          'Show how one metal can look different so my old logs make sense to the main office.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-charges' },
        ask: 'Did the main office release your pension?',
        say: [          'They cleared it in full before afternoon mail closed. My wife already started picking out orchard seeds.',
          'I owe you a basket of fresh peaches someday.'
        ]
      }
    ]
  },
  {
    id: 'lodestone-assay', name: 'Saskia Imre', role: 'Ore tester', model: 'lab-f152',
    bio: 'Rinses flasks three times against red dust while sorting burned-off labels.',
    helpsWith: ['q1-dblock', 'q8-field'],
    schedule: [
      { post: 'dblock-3', act: 'idleShift', for: [20, 30] },
      { post: 'dblock-18', act: 'look', for: [15, 25] },
      { post: 'dblock-10', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Raw metal powders look almost identical under red dust. Someone burned our labels right off half the yard.'],
        ['They only took rare specialized metals, never common ore. That tells me they’re building real gear.'],
        ['Until we test them properly, nobody dares ship unmarked drums back to buyers.']
      ],
      afterBench: {
        'q1-dblock': [
          ['Your tests sorted out the burned drums and got our yard shipping again.']
        ],
        'q8-field': [
          ['The reactor yard took the cleaned metal and sent the hafnium back in a coffee tin. It’s on my shelf, and it weighs a ton.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How do you keep a clean lab in all this dust?',
        say: [          'Sealed windows, double water rinses, and stubborn patience. My uncle ran a jeweler’s desk and taught me dust lies fast.',
          'I love seeing blue and amber liquids clear against the rusty cliffs outside.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the burned labels do to your shop?',
        say: [          'Three months of careful sorting disappeared in one fire barrel. I stayed up alone retesting forty crates before dawn.',
          'My lab assistant quit mid-week saying she couldn’t stand working behind locked gates.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-dblock' },
        ask: 'Which unlabeled drum comes first?',
        say: [          'One mystery drum is holding up the entire truck waiting by Yara’s ramp.',
          'Test what’s inside so we can put the right label on it.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-dblock' },
        ask: 'Is your lab caught up now?',
        say: [          'Every waiting crate is tagged and rolling out smoothly. Even my assistant texted asking if things calmed down enough to come back.',
          'Thanks for keeping careful work going down here.'
        ]
      }
    ]
  },
  {
    id: 'lodestone-crane', name: 'Hal Brody', role: 'Crane rigger', model: 'crew-m103',
    bio: 'Dodged swinging steel chains every time the illegal sorting coil powered up.',
    helpsWith: ['q4-shapes'],
    schedule: [
      { post: 'shapes-4', act: 'look', for: [20, 30] },
      { post: 'complex-14', act: 'idle', for: [15, 25] },
      { post: 'shapes-13', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Every time that magnet turns on, steel hooks swing sideways toward the cliff. Nearly pinned me to a drum Tuesday.'],
        ['The buzz travels right through your boots. Loose gravel rains off the rim whenever trucks grind past.'],
        ['We need those mixed-up samples sorted out before buyers trust our shipping sheets again.']
      ],
      afterBench: {
        'q4-shapes': [
          ['Sorting out how those two samples differ cleared the last buyer dispute hanging over my loading area.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you fixed drums in this canyon?',
        say: [          'Nine dusty years. My brother drives loaders down south, so we compare bruised knuckles on Sunday calls.',
          'Normally the crane area runs smooth as clockwork before midday heat hits.'
        ]
      },
      {
        id: 'impact',
        ask: 'What happened when the magnet kicked on?',
        say: [          'Five hundred pounds of chain swung right past my shoulder with no warning. I bruised my elbow diving behind a block.',
          'Whoever bolted that coil next to our crane never checked if a person stood between it and steel.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-shapes' },
        ask: 'What is holding up the crane area?',
        say: [          'Buyers rejected two shipments because two samples with the same formula didn’t act the same.',
          'Figure out how they’re different so our loading area passes inspection.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-shapes' },
        ask: 'Are the chains behaving again?',
        say: [          'They’re hanging dead straight and safe. We loaded eight pallets before dusk without flinching once.',
          'It’s good knowing you look out for ground crews.'
        ]
      }
    ]
  },
  {
    id: 'lodestone-hauler', name: 'Yara Solis', role: 'Hauler driver', model: 'town-f019',
    bio: 'Drives steep cliff roads and watched dark unmarked trucks cut her route.',
    helpsWith: ['q3-complex', 'q9-bands'],
    schedule: [
      { post: 'colour-6', act: 'idle', for: [20, 30] },
      { post: 'colour-12', act: 'idleShift', for: [15, 25] },
      { post: 'charges-7', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Dark trucks crawled up the side trail with no headlights, nearly knocking me toward the canyon drop.'],
        ['Ten years hauling ore here and nobody ever moved metal in secret like that.'],
        ['Mixed drums turned deep ink blue right beside my yard, scaring every driver off the route.']
      ],
      afterBench: {
        'q3-complex': [
          ['Once drivers understood why those blue drums shifted color, everyone lined back up at my ramp.']
        ],
        'q9-bands': [
          ['I park the panel in the sun now and keep the heat lamps for my hands.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Are those cliff roads as steep as they look?',
        say: [          'Steeper in rain. I taught myself to shift an old farm truck before moving out to canyon freight.',
          'Sunrise hitting the red walls makes the dust worth it most days.'
        ]
      },
      {
        id: 'impact',
        ask: 'How close did the night trucks come to your machine?',
        say: [          'Their bumper brushed my front tire on a blind hairpin turn. I slammed the brakes smelling burnt rubber over the drop.',
          'Then half the contract drivers refused to haul our blue drums, leaving my paycheck short.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-complex' },
        ask: 'Why are drivers scared of the liquid drums?',
        say: [          'Pale blue barrels turned deep ink blue overnight without anyone opening a lid. People whispered it was cursed poison.',
          'Find out why they changed color so drivers climb back in their cabs.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-complex' },
        ask: 'Are the freight runs moving again?',
        say: [          'A full convoy rolled down to the yards this morning. I even waved at the clerk grinning wide.',
          'Thanks for keeping drivers on the road.'
        ]
      }
    ]
  },
  {
    id: 'lodestone-guard', name: 'Pavel Oster', role: 'Gate guard', model: 'watch-m171',
    bio: 'Guarded an empty front gate while thieves drained drums off the back rim.',
    helpsWith: ['q5-colour'],
    schedule: [
      { post: 'complex-5', act: 'idleShift', for: [40, 60] },
      { post: 'complex-8', act: 'look', for: [15, 25] },
      { post: 'complex-17', act: 'idle', for: [20, 30] }
    ],
    task: 'lodestone-label',
    talk: {
      default: [
        ['Not one stolen drum crossed my front gate. They cut a back trail while I watched red dust blow past empty lamps.'],
        ['The main office put a formal warning in my file because I wouldn’t blame our canyon drivers.'],
        ['Finding out why those metal mixes shift color helps match the spilled drops back to our yard.']
      ],
      afterBench: {
        'q5-colour': [
          ['Your color tests matched the stains on the back trail right back to our drums.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you held the canyon gate?',
        say: [          'Eleven quiet years. I make tea on a tin stove in the guard box and share snacks with Yara between loads.',
          'Nothing slipped past my chain until that back-rim road opened up.'
        ]
      },
      {
        id: 'impact',
        ask: 'Why did the office write you up?',
        say: [          'They needed someone to blame fast, and the night guard at an open gate is an easy target.',
          'I’m still proud I never accused Remy or Yara just to save myself.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-colour' },
        ask: 'What links the spilled trail drops to your drums?',
        say: [          'Dry splashes along the back track had weird colors the clerks brushed off as rust.',
          'Check why those metals turn different colors so my trail report has proof.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-colour' },
        ask: 'Did the main office drop the reprimand?',
        say: [          'They tore it up and tossed it in the bin this morning. Teodor shook my hand right by the chain post.',
          'Good to know the truth still beats loud paperwork.'
        ]
      }
    ]
  }
]);

/** The side task: no XP and nothing gated; the reward is the thanks and a note on the Case Board. */
export const TASKS = Object.freeze({
  'lodestone-label': {
    id: 'lodestone-label',
    worldId: 'unit12',
    giver: 'lodestone-guard',
    item: { label: 'Torn Shipping Label', kind: 'paper', pos: [-4.75, -1.25] },
    ask: [
      'A night crew dropped a shipping tag near the middle of the canyon while loading drums.',
      'Could you grab it for me so I can see where those stolen drums are headed?'
    ],
    remind: [
      'Look near the middle of the canyon floor for a torn shipping label.'
    ],
    thanks: [
      'The planet name’s torn off, but the route code matches every drum taken at night.',
      'They’ve been shipping our metals to one secret spot for months.'
    ],
    note: {
      title: 'Lodestone · Gate Guard\'s Find',
      speaker: 'Pavel Oster',
      text: 'Half a shipping label from a stolen drum. The destination is torn off, though the route code matches every night shipment.'
    }
  }
});
