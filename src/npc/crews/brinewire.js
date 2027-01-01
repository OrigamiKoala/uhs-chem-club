/**
 * brinewire.js — the crews who keep the copper marsh grid running (Brinewire, unit10). Pure data, no THREE.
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
  'galvanic-1': { pos: [8.25, 76.75], look: [-29, -67] },
  'halves-2': { pos: [-50.75, -93.75], look: [-29, -67] },
  'electrolysis-3': { pos: [44.75, -47.75], look: [-29, -67] },
  'activity-4': { pos: [-32.75, -3.25], look: [0, 0] },
  'electrolysis-5': { pos: [6.75, -90.25], look: [-29, -67] },
  'galvanic-6': { pos: [8.75, 26.25], look: [0, 0] },
  'halves-7': { pos: [-25.25, -51.75], look: [-29, -67] },
  'galvanic-8': { pos: [-32.75, 51.75], look: [-29, -67] },
  'load-9': { pos: [8.75, -20.25], look: [0, 0] },
  'electrolysis-10': { pos: [42.75, -81.75], look: [-29, -67] },
  'electrolysis-11': { pos: [10.25, -55.25], look: [-29, -67] },
  'electrolysis-12': { pos: [-22.75, -82.25], look: [-29, -67] },
  'galvanic-13': { pos: [-25.25, 24.25], look: [0, 0] },
  'galvanic-14': { pos: [-19.75, 76.75], look: [-29, -67] },
  'potential-15': { pos: [-6.25, 3.25], look: [0, 0] },
  'halves-16': { pos: [-47.25, -67.25], look: [-29, -67] },
  'galvanic-17': { pos: [5.25, 51.25], look: [-29, -67] },
  'halves-18': { pos: [-32.75, -28.25], look: [-29, -67] }
});

export const CREW = Object.freeze([
  {
    id: 'brinewire-super', name: 'Ilse Varga', role: 'Grid supervisor', model: 'town-f018',
    bio: 'Watches coastal clinic lights flicker every time illegal clamps bite her grid.',
    helpsWith: ['q6-electrolysis', 'boss-clamp'],
    schedule: [
      { post: 'halves-7', act: 'look', for: [20, 30] },
      { post: 'halves-18', act: 'idle', for: [15, 25] },
      { post: 'halves-16', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Every coastal town and clinic relies on this grid. When those clamps bite in, hospital generators kick on all down the coast.'],
        ['Four main lines dropped while my small crew scrambled across salt pools pulling illegal taps down.'],
        ['I hate seeing skilled electrical workers turn a safety grid into a copper-plating trap.']
      ],
      afterBench: {
        'q6-electrolysis': [
          ['Your numbers showed how much copper that stolen power was pulling out, so we cut the tap cleanly.']
        ]
      },
      afterClue: {
        clue_brinewire_clamp: [
          ['Tons of copper pulled from our salt pools with stolen power. Now the clinics finally have steady lights again.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you run the marsh grid?',
        say: [          'Twelve years keeping saltwater poles steady through summer storms. My dad wired the original shore transformer before retiring.',
          'Dorian and Noor know I buy hot pastries every dawn after an overnight blackout shift.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild clamps hurt the coast?',
        say: [          'Brownouts knocked out the fridges at the harbor clinic twice this month, spoiling cold medicine families saved up for.',
          'Regional bosses threatened to dock our bonuses for power stolen right past our meters.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-electrolysis' },
        ask: 'What helps shut down the plating clamps safely?',
        say: [          'Pulling a live tap off salt water arcs wide enough to drop a lineman.',
          'Find out what that current is doing in the pools so we cut the line safely and save the grid.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-electrolysis' },
        ask: 'Are the coastal clinics back on steady power?',
        say: [          'Green lights across all four towns since dusk. The head nurse even called in to thank the crew herself.',
          'Thanks for keeping your head around wet wire.'
        ]
      }
    ]
  },
  {
    id: 'brinewire-lineman', name: 'Dorian Platt', role: 'Lineman', model: 'crew-m101',
    bio: 'Almost took a lethal shock unbolting rusted power pole metals in salt fog.',
    helpsWith: ['q1-halves', 'q9-ladder'],
    schedule: [
      { post: 'galvanic-1', act: 'idle', for: [20, 30] },
      { post: 'galvanic-17', act: 'idleShift', for: [15, 25] },
      { post: 'galvanic-14', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Marsh water makes every mistake twice as loud. Their clamps bit right through rubber sleeves into live copper.'],
        ['Power poles bolted with mismatched metals rot fast in salt mist. One bracket gave out under my boot Tuesday.'],
        ['I check every power switch twice before clipping onto a cross-arm now.']
      ],
      afterBench: {
        'q1-halves': [
          ['Now that we know which metal wears down between those joints, we won’t put the same bad brackets back up.']
        ],
        'q9-ladder': [
          ['We ran a wire to every pile on the south side. I checked them all, and I stood on them too.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you start climbing wet power poles?',
        say: [          'I started carrying coil drums behind Ilse’s dad right out of trade school. Loved seeing town windows light back up after a storm.',
          'I’ve got two little dogs waiting at home. Staying insulated means making it back to feed them.'
        ]
      },
      {
        id: 'impact',
        ask: 'How close did you come to getting hurt?',
        say: [          'Last Tuesday a rusted steel strap snapped off an illegal splice. My safety lanyard caught me three feet above salt water.',
          'My hands shook so hard climbing down I couldn’t unbuckle my helmet.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-halves' },
        ask: 'Why are the new power pole joints rotting so fast?',
        say: [          'Wherever two different metals touch in salt air, one wears away fast while the other stays shiny.',
          'Check what’s happening between the two plates so we replace the weak brackets safely.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-halves' },
        ask: 'Are the power poles safe to climb again?',
        say: [          'I swapped every sketchy joint on tower four before the wind picked up. They held firm under my spikes today.',
          'Thanks for looking out for the crew up on the poles.'
        ]
      }
    ]
  },
  {
    id: 'brinewire-pools', name: 'Wendel Graf', role: 'Pool keeper', model: 'yard-m106',
    bio: 'Tends salt ponds turned pale and empty by secret copper stripping.',
    helpsWith: ['q2-activity', 'q7-agents'],
    schedule: [
      { post: 'electrolysis-10', act: 'idleShift', for: [20, 30] },
      { post: 'electrolysis-5', act: 'look', for: [15, 25] },
      { post: 'electrolysis-3', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['These pools glowed bright blue-green since I was a boy. Now half look pale as dishwater, stripped overnight.'],
        ['Every iron wrench I fish out comes up coated in shiny red copper.'],
        ['Someone drained our mineral pools without caring how towns down-channel keep their salt works going.']
      ],
      afterBench: {
        'q2-activity': [
          ['Your metal ranking explains why my dropped steel tools got coated in copper so fast.']
        ],
        'q7-agents': [
          ['I raked the brown off and the herons are back on that side. Three sacks was enough, with a bit to spare.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you watched these blue pools?',
        say: [          'Twenty-eight summers. My grandma showed me how noon sun turns copper-rich brine turquoise.',
          'Even when rain hides the dock, I know every board by the creak under my boots.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the copper theft change your work?',
        say: [          'I lost three tools ruined by thick crust and had to explain pale dead pools to inspectors who thought I misread my charts.',
          'Seeing our pools tapped by an outside line felt like watching someone steal your garden before harvest.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-activity' },
        ask: 'Why do iron tools turn copper-coated in this water?',
        say: [          'Rumors around here say the marsh grew magic mud that turns iron into copper overnight.',
          'Test those metals side by side so people see what’s really happening in the pools.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-activity' },
        ask: 'Did the rumors finally settle down?',
        say: [          'Even the boat hands stopped muttering about cursed iron once I showed them your chart.',
          'Thanks for clearing up the rumors about my pools.'
        ]
      }
    ]
  },
  {
    id: 'brinewire-cells', name: 'Arun Sethi', role: 'Cell technician', model: 'lab-m162',
    bio: 'Builds marsh backup batteries that died all at once during the raid.',
    helpsWith: ['q3-galvanic', 'q8-compete'],
    schedule: [
      { post: 'load-9', act: 'look', for: [20, 30] },
      { post: 'potential-15', act: 'idle', for: [15, 25] },
      { post: 'electrolysis-11', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['They snipped the connecting tubes across every backup battery tank on the same night. The whole station went dark in one blink.'],
        ['Hospital radio lines run off those backup tanks. When they fail, doctors work by flashlight.'],
        ['I kept soldering glass joints by hand, but we need every tank rebuilt cleanly to hold charge again.']
      ],
      afterBench: {
        'q3-galvanic': [
          ['Getting a working tank back together proved our backups are ready for the next storm.']
        ],
        'q8-compete': [
          ['Alkaline in every flashlight now, and dry cells in the doorbells. Everybody walked home last night.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why chemical backup batteries instead of diesel?',
        say: [          'Diesel boats get stuck out in fog for weeks here. Simple salt-bridge batteries last through every storm if you leave them alone.',
          'I built my first lantern battery with my uncle at eleven and never stopped tinkering.'
        ]
      },
      {
        id: 'impact',
        ask: 'What stung most about the cut battery banks?',
        say: [          'All that prep work undone in ten minutes with a pair of wire snips.',
          'My sister works night shift at the shore clinic. Hearing her describe flickering hallway lights broke my heart.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-galvanic' },
        ask: 'What brings the dead backup cells back online?',
        say: [          'Without connecting tubes linking both jars, current stops dead even with fresh metal plates inside.',
          'Get that test cell working again so we can rebuild the station banks.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-galvanic' },
        ask: 'Are the hospital backups holding steady?',
        say: [          'Green lights across all six tanks. My sister texted that even the storm test passed without a blink.',
          'You took a huge weight off my shoulders today.'
        ]
      }
    ]
  },
  {
    id: 'brinewire-meter', name: 'Noor Haddad', role: 'Meter reader', model: 'town-f004',
    bio: 'Walks twelve miles of wet boardwalk logging plunged meter needles.',
    helpsWith: ['q4-potential', 'q10-meter'],
    schedule: [
      { post: 'electrolysis-12', act: 'idle', for: [20, 30] },
      { post: 'halves-2', act: 'idleShift', for: [15, 25] },
      { post: 'activity-4', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I walk miles of slick boardwalk logging every meter dial by hand. Every voltage dropped on the same night.'],
        ['They clipped cables overhead to skip right past my meters, leaving towns paying for stolen power.'],
        ['Families down the coast can’t afford inflated electric bills from hidden taps in the marsh.']
      ],
      afterBench: {
        'q4-potential': [
          ['Testing which metal pairs put out the strongest voltage caught the exact bypassed line draining us.']
        ],
        'q10-meter': [
          ['I tested the clinic’s water with my old voltmeter, and the doctors believed the number.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How do you manage walking the whole marsh every week?',
        say: [          'Good wool socks, sturdy boots, and a pocket notebook wrapped in wax cloth.',
          'I know every fisherman on the jetty by first name. Accurate meters protect my neighbors.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the stolen taps affect town bills?',
        say: [          'Auto-billing split the missing marsh load across every household. Retirees called our office crying over double bills.',
          'I walked extra miles at night looking for hidden wire because nobody should pay for power they didn’t use.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-potential' },
        ask: 'How can I help pin down the missing voltage?',
        say: [          'My field sheet doesn’t match any suspect pair along the north dock.',
          'Check which metal pairs make the strongest voltage so Ilse can clear up the billing mess.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-potential' },
        ask: 'Did the towns get their bills corrected?',
        say: [          'Refunds posted this morning for every household on the coast. I walked past three porches smiling ear to ear.',
          'Thanks for helping everyone keep their lights on.'
        ]
      }
    ]
  },
  {
    id: 'brinewire-patrol', name: 'Ambrose Tull', role: 'Night patrol', model: 'hand-m110',
    bio: 'Chased the fleeing clamp crew along slippery planks and dropped his lamp.',
    helpsWith: ['q5-load'],
    schedule: [
      { post: 'galvanic-13', act: 'idleShift', for: [40, 60] },
      { post: 'galvanic-8', act: 'look', for: [15, 25] },
      { post: 'galvanic-6', act: 'idle', for: [20, 30] }
    ],
    task: 'brinewire-jaw',
    talk: {
      default: [
        ['I caught two shadows clamping our poles last week. They chopped the steel jaw free and disappeared into the fog.'],
        ['Our spare batteries sag mid-shift whenever the load jumps. Knowing why keeps my radio working on the dark boards.'],
        ['I twisted an ankle chasing them on wet planks, but I kept a piece of their clamp jaw.']
      ],
      afterBench: {
        'q5-load': [
          ['Checking how voltage fades as batteries drain kept my night radio clear till morning shift showed up.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you walked night boardwalks?',
        say: [          'Six years. I like fog rolling over the pools, just hearing gulls shift on the posts.',
          'Arun lends me a spare battery pack whenever storms keep the relief boat ashore.'
        ]
      },
      {
        id: 'impact',
        ask: 'What happened during the chase?',
        say: [          'They swung a bolt cutter fast, dropped half the clamp on the planks, and nearly knocked me off the edge.',
          'Worse, my radio died halfway through calling Ilse because the drain pulled our cells flat.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-load' },
        ask: 'Why did the backup radio batteries sag so fast?',
        say: [          'They read fine at sunset and sag dangerously low halfway through the night.',
          'Figure out why the voltage drops as a battery runs down so I don’t lose radio contact out here.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-load' },
        ask: 'How is your ankle and your radio?',
        say: [          'My ankle’s wrapped up and getting better. My radio held clear all night through the rain.',
          'Thanks for keeping night watch connected out in the dark.'
        ]
      }
    ]
  }
]);

/** The side task: no XP and nothing gated; the reward is the thanks and a note on the Case Board. */
export const TASKS = Object.freeze({
  'brinewire-jaw': {
    id: 'brinewire-jaw',
    worldId: 'unit10',
    giver: 'brinewire-patrol',
    item: { label: 'Cut Clamp Jaw', kind: 'metal', pos: [-4.25, -1.75] },
    ask: [
      'When that Fifth Guild crew ran off, one of them chopped their clamp loose and dropped half of it.',
      'It fell near the middle boardwalks. Could you grab it for me?'
    ],
    remind: [
      'Look near the middle boardwalks for a heavy steel clamp jaw with teeth.'
    ],
    thanks: [
      'Look at the bright copper stuck right on the steel teeth. They were using stolen power to pull copper out of our pools.',
      'I’ll take this straight to the grid supervisor.'
    ],
    note: {
      title: 'Brinewire · Night Patrol Report',
      speaker: 'Ambrose Tull',
      text: 'Half a power clamp dropped by a fleeing Fifth Guild crew, with bright copper plated directly onto its steel teeth.'
    }
  }
});
