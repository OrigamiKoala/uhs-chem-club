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
        ['They bolted a giant sorting magnet across our canyon floor and stripped off only the rarest drums, wrecking our shipping contract.'],
        ['Keep steel wrenches off your belt near that coil. One careless step rips tools straight through your glove.'],
        ['If we cannot prove why certain drums moved, the canyon shuts down and fifty families move away.']
      ],
      afterBench: {
        'q6-spin': [
          ['Showing how unpaired electrons explain magnetic pull stopped buyers from blaming Remy for hiding stolen drums.']
        ]
      },
      afterClue: {
        clue_lodestone_coil: [
          ['Every stolen metal drum led straight to Cinder Halo. At least now my crew gets back our sorting track.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long has your crew worked Lodestone?',
        say: [          'Twenty-four dry summers cutting ore out of red walls. My daughter learned to drive a rock truck right beside these cliffs.',
          'We never had a hijacked line in a century until those dark trucks rolled past Pavel’s gate.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the stolen drums hit your workers?',
        say: [          'Buyers withheld payment across the whole quarter. Remy nearly lost his house over missing drum tallies he never signed.',
          'Half my crane crew sits idle waiting for inspectors to clear our magnetic sorting track.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-spin' },
        ask: 'What shuts down the magnet mystery?',
        say: [          'Buyers think our workers picked favorite shipments out by hand. Nobody believes one huge magnet separated drums selectively.',
          'Test magnetism on the bench so everyone sees why only certain drums jumped onto those trucks.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-spin' },
        ask: 'Is the canyon contract safe now?',
        say: [          'Buyers restored our quarterly order this morning. Remy even joked he might sleep without count sheets under his pillow.',
          'Thank you for keeping this canyon open for its families.'
        ]
      }
    ]
  },
  {
    id: 'lodestone-tally', name: 'Remy Osei', role: 'Drum tallyman', model: 'town-m007',
    bio: 'Faces ruin over dozens of vanished drums stamped with his signature.',
    helpsWith: ['q2-charges'],
    schedule: [
      { post: 'spin-1', act: 'idle', for: [20, 30] },
      { post: 'spin-16', act: 'idleShift', for: [15, 25] },
      { post: 'spin-11', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Dozens of sealed drums vanished straight off my count sheet in the dark. The office says I owe the missing value out of my savings.'],
        ['Every drum wears identical steel skin until you test what charge sits inside the powder.'],
        ['Teodor swore he would not let them ruin me before retirement, yet the numbers still haunt my sleep.']
      ],
      afterBench: {
        'q2-charges': [
          ['Proving how one metal forms separate charges matched my inventory tags and took the debt off my shoulders.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you tallied canyon drums?',
        say: [          'Thirty-one years without a single missing barrel. I keep spare chalk stubs in every coat pocket and check stacks twice.',
          'Two more winters and I promised my wife we would retire near green orchards on the coast.'
        ]
      },
      {
        id: 'impact',
        ask: 'How badly did the theft threaten your family?',
        say: [          'Company lawyers froze my retirement payout while blaming missing barrels on sloppy counting.',
          'Watching thirty years of honest work wobble over stolen metal hurt deeper than losing money.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-charges' },
        ask: 'What helps fix your drum sheet?',
        say: [          'Clerks refused to accept two different color batches carrying the same metal name.',
          'Check how one metal carries different charges so my old log entries make sense to the main office.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-charges' },
        ask: 'Did the main office release your pension?',
        say: [          'Cleared in full before afternoon mail closed. My wife already started picking out orchard seeds.',
          'I owe you a basket of fresh peaches someday.'
        ]
      }
    ]
  },
  {
    id: 'lodestone-assay', name: 'Saskia Imre', role: 'Ore assayer', model: 'lab-f152',
    bio: 'Washes flasks thrice against red dust while verifying burned-off labels.',
    helpsWith: ['q1-dblock'],
    schedule: [
      { post: 'dblock-3', act: 'idleShift', for: [20, 30] },
      { post: 'dblock-18', act: 'look', for: [15, 25] },
      { post: 'dblock-10', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Raw metal powders look near identical under red canyon dust. Someone burned our shipping stencils clean off half the yard.'],
        ['They only stole specialized transition metals, never common ore. That tells me they are building real precision hardware.'],
        ['Without real electron checks, nobody here dares ship unlabeled drums back to buyers.']
      ],
      afterBench: {
        'q1-dblock': [
          ['Checking those electron shells sorted the burned drums cleanly and got our yard shipping again.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How do you keep a clean lab in all this dust?',
        say: [          'Sealed windows, double water rinses, and stubborn patience. My uncle ran a jewelers lab desk and taught me dust lies fast.',
          'I love seeing blue and amber liquids shine clear against the rusty cliffs outside.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the burned labels do to your shop?',
        say: [          'Three months of careful sorting vanished in one fire barrel. I stood alone retesting forty crates before dawn.',
          'My lab assistant quit mid-week saying she could not stand working behind locked canyon gates.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-dblock' },
        ask: 'Which unlabeled drum comes first?',
        say: [          'One mystery iron-group drum holds up the entire export truck waiting by Yara’s ramp.',
          'Check its electrons so we put the right tag on it honestly.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-dblock' },
        ask: 'Is your lab caught up now?',
        say: [          'Every waiting crate tagged and rolling out smoothly. Even my assistant texted asking if things calmed down enough to return.',
          'Thank you for keeping careful science alive down here.'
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
        ['Every time that magnet hums awake, steel hooks swing sideways straight toward the cliff wall. Nearly pinned my chest against a drum Tuesday.'],
        ['Vibration travels straight through your boots. Loose gravel rains off the canyon rim whenever trucks grind past.'],
        ['We need clear shape checks on the complex samples before buyers trust our crane sorting sheets again.']
      ],
      afterBench: {
        'q4-shapes': [
          ['Sorting out the complex shapes and isomers cleared the last buyer dispute hanging over my loading area.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you fixed drums in this canyon?',
        say: [          'Nine dusty years. My brother drives loaders down south, so we compare bruised knuckles over Sunday calls.',
          'Normally the crane area moves smooth as clockwork before midday heat hits the walls.'
        ]
      },
      {
        id: 'impact',
        ask: 'What happened when the magnet kicked on?',
        say: [          'Five hundred pounds of chain swung straight past my shoulder without warning. Bruised my elbow diving behind a concrete block.',
          'Whoever bolted that illegal coil beside our crane never checked if a human stood between it and steel.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-shapes' },
        ask: 'What is holding up the crane area?',
        say: [          'Buyers rejected two shipments because identically filled metal samples gave different properties.',
          'Work out how those shapes and isomers differ so our loading area clears inspection.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-shapes' },
        ask: 'Are the chains behaving again?',
        say: [          'Hanging dead straight and safe. Loaded eight pallets before dusk without flinching once.',
          'Good knowing you watch out for ground crews.'
        ]
      }
    ]
  },
  {
    id: 'lodestone-hauler', name: 'Yara Solis', role: 'Hauler driver', model: 'town-f019',
    bio: 'Drives steep cliff roads and watched dark unmarked trucks cut her route.',
    helpsWith: ['q3-complex'],
    schedule: [
      { post: 'colour-6', act: 'idle', for: [20, 30] },
      { post: 'colour-12', act: 'idleShift', for: [15, 25] },
      { post: 'charges-7', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Dark trucks crawled up the hidden side trail with headlights dead off, nearly knocking my truck toward the canyon drop.'],
        ['Ten years hauling ore here and nobody ever moved metal in secret like that.'],
        ['Mixed liquid drums turned deep ink blue right beside my yard, frightening every dock driver off the route.']
      ],
      afterBench: {
        'q3-complex': [
          ['Seeing how dissolved complexes shift liquid color calmed every driver lined up at my airstrip.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Are those cliff roads as steep as they look?',
        say: [          'Steeper in rain. I taught myself double-clutching on an old farm truck before moving out to canyon freight.',
          'Seeing dawn sweep gold across the red walls makes the dust worth it most days.'
        ]
      },
      {
        id: 'impact',
        ask: 'How close did the night trucks come to your machine?',
        say: [          'Bumper brushed my front tire on the blind hairpin turn. I locked my brakes smelling burnt rubber and stared straight down the drop.',
          'Worse, half the contract drivers refused to haul our blue liquid drums afterward, leaving my paycheck short.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-complex' },
        ask: 'Why are drivers scared of the liquid drums?',
        say: [          'Clear blue barrels turned deep ink blue overnight without anyone opening a lid. Folk whispered about cursed poison.',
          'Explain the complex ions inside so drivers climb back into their cabs.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-complex' },
        ask: 'Are the freight runs moving again?',
        say: [          'Full convoy rolled down to the yards this morning. I even waved at the clerk grinning wide.',
          'Appreciate you keeping honest drivers on the road.'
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
        ['Not one stolen drum crossed my front barrier. They cut a back trail while I watched red dust blow across empty lamps.'],
        ['The main office pinned a formal reprimand inside my jacket file because I refused to blame honest canyon drivers.'],
        ['Understanding why those metal solutions swap color helps verify which stolen batches belonged to our yard.']
      ],
      afterBench: {
        'q5-colour': [
          ['Linking each color shift to split orbitals matched the residue on the back trail directly to our drums.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you held the canyon gate?',
        say: [          'Eleven quiet years. I brew tea on a tiny tin stove in the guard box and share snacks with Yara waiting for loads.',
          'Nothing slipped past my chain until that back-rim haul road opened up.'
        ]
      },
      {
        id: 'impact',
        ask: 'Why did the office write you up?',
        say: [          'They demanded a scapegoat fast, and the night guard standing by an open gate makes easy paper.',
          'I stayed proud knowing I never accused Remy or Yara to save myself.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-colour' },
        ask: 'What links the spilled trail drops to your drums?',
        say: [          'Dry splashes along the back track glowed strange shades that clerks dismissed as canyon rust.',
          'Check why those metals throw off different colors so my trail report carries real proof.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-colour' },
        ask: 'Did the main office drop the reprimand?',
        say: [          'Torn up and thrown in the bin this morning. Teodor shook my hand right beside the chain post.',
          'Good knowing truth still outlasts loud paperwork.'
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
      'A night crew dropped a shipping tag near the middle of the canyon floor while loading drums.',
      'Could you bring it to me so I can figure out where all those stolen drums are going?'
    ],
    remind: [
      'Look near the middle of the canyon floor for a torn scrap of shipping label.'
    ],
    thanks: [
      'The planet name is torn off, yet the shipping code matches every single drum taken at night.',
      'They have been shipping our metals to one secret destination for months.'
    ],
    note: {
      title: 'Lodestone · Gate Guard\'s Find',
      speaker: 'Pavel Oster',
      text: 'Half a shipping label from a stolen drum. The destination is torn off, though the route code matches every night shipment.'
    }
  }
});
