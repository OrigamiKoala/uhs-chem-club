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
        ['Every coastal town and clinic relies on this grid. When those clamps bite in, hospital generators kick on across the coast.'],
        ['Four main lines dropped while my small crew scrambled across salt pools pulling down illegal taps.'],
        ['I hate seeing skilled electrical workers twist a safety grid into a dark copper-plating machine.']
      ],
      afterBench: {
        'q6-electrolysis': [
          ['Measuring what electric current pulled straight from the brine gave us everything needed to cut the tap clean.']
        ]
      },
      afterClue: {
        clue_brinewire_clamp: [
          ['Tons of copper pulled out of our salt pools with stolen power. Now the coastal clinics finally have steady voltage again.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you run the marsh grid?',
        say: [          'Twelve years keeping saltwater power poles steady through summer squalls. My father wired the original shore transformer before retiring.',
          'Dorian and Noor know I buy hot pastries every dawn after an overnight blackout shift.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild clamps hurt the coast?',
        say: [          'Rolling brownouts knocked out refrigeration at the harbor clinic twice this month, ruining cold medicine families saved months to buy.',
          'Regional bosses threatened to dock our crew bonuses for losses stolen right past our meters.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-electrolysis' },
        ask: 'What helps shut down the plating clamps safely?',
        say: [          'Pulling a live tap off salt water arcs wide enough to drop a lineman.',
          'See what current actually drives inside the brine pools so we cut power cleanly and save the coastal lines.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-electrolysis' },
        ask: 'Are the coastal clinics back on steady power?',
        say: [          'Green steady lamps across all four towns since dusk. The head nurse even radioed personally to thank the crew.',
          'Thank you for keeping your cool beside wet wire.'
        ]
      }
    ]
  },
  {
    id: 'brinewire-lineman', name: 'Dorian Platt', role: 'Lineman', model: 'crew-m101',
    bio: 'Almost took a lethal shock unbolting rusted power pole metals in salt fog.',
    helpsWith: ['q1-halves'],
    schedule: [
      { post: 'galvanic-1', act: 'idle', for: [20, 30] },
      { post: 'galvanic-17', act: 'idleShift', for: [15, 25] },
      { post: 'galvanic-14', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Marsh water makes every mistake twice as loud. Their clamps bit straight through rubber sleeves into live copper.'],
        ['power poles bolted with mismatched metals are crumbling fast in salt mist. One bracket gave out under my boot Tuesday.'],
        ['I test every power switch twice before clipping onto a cross-arm now.']
      ],
      afterBench: {
        'q1-halves': [
          ['Knowing which way electrons move between bolted metals saved us from swapping in the same bad brackets.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you start climbing wet power poles?',
        say: [          'Started carrying coil drums behind Ilse’s father right out of trade school. Loved seeing town windows light up after a storm.',
          'I have two small dogs waiting at home on the boardwalk; staying insulated means making it back to feed them.'
        ]
      },
      {
        id: 'impact',
        ask: 'How close did you come to getting hurt?',
        say: [          'Last Tuesday a corroded steel strap snapped off an illegal clamp splice. My safety lanyard caught me three feet above salt water.',
          'My hands shook so hard climbing down I could not unbuckle my helmet.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-halves' },
        ask: 'Why are the new power pole joints rotting so fast?',
        say: [          'Wherever two different metals meet in salt air, one dissolves fast while the other stays bright.',
          'Check what actually shifts between the two metal plates so we replace the weak brackets safely.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-halves' },
        ask: 'Are the power poles safe to climb again?',
        say: [          'Swapped every suspect joint on tower four before wind picked up. Felt solid under my climbing spikes today.',
          'You looked out for the crew up on the poles.'
        ]
      }
    ]
  },
  {
    id: 'brinewire-pools', name: 'Wendel Graf', role: 'Pool keeper', model: 'yard-m106',
    bio: 'Tends salt ponds turned pale and empty by secret copper stripping.',
    helpsWith: ['q2-activity'],
    schedule: [
      { post: 'electrolysis-10', act: 'idleShift', for: [20, 30] },
      { post: 'electrolysis-5', act: 'look', for: [15, 25] },
      { post: 'electrolysis-3', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['These pools glowed bright blue-green since I was a boy. Now half look pale as dishwater, stripped dry overnight.'],
        ['Every iron wrench I fish out comes up plated in shiny red copper crust.'],
        ['Someone bled our shared mineral pools dry without caring how the towns down-channel keep their salt works running.']
      ],
      afterBench: {
        'q2-activity': [
          ['Ranking which metals give up electrons first explained why my dropped steel tools coated in copper so fast.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you watched these blue pools?',
        say: [          'Twenty-eight summers. My grandmother showed me how sunlight turns copper-rich brine turquoise at noon.',
          'Even when rain hides the dock, I know every stone wall board by the creak under my boots.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the copper theft change your work?',
        say: [          'I lost three tools ruined by thick crust and had to explain pale dead pools to inspectors who thought I misread my charts.',
          'Seeing our clean pools tapped by an outside power line felt like watching someone steal your garden before harvest.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-activity' },
        ask: 'Why do iron tools turn copper-coated in this water?',
        say: [          'Local rumors insist the marsh grew magic mud that turns iron into copper overnight.',
          'Compare pairs of metals cleanly so folks see the real metal swap happening inside the pools.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-activity' },
        ask: 'Did the rumors finally settle down?',
        say: [          'Even the boat hands stopped muttering about cursed iron once I showed them your ranking.',
          'Appreciate you defending the honest truth about my pools.'
        ]
      }
    ]
  },
  {
    id: 'brinewire-cells', name: 'Arun Sethi', role: 'Cell technician', model: 'lab-m162',
    bio: 'Builds marsh backup batteries that died all at once during the raid.',
    helpsWith: ['q3-galvanic'],
    schedule: [
      { post: 'load-9', act: 'look', for: [20, 30] },
      { post: 'potential-15', act: 'idle', for: [15, 25] },
      { post: 'electrolysis-11', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['They snipped the connecting tubes across every backup battery tank on the same night. Whole station went dark in one blink.'],
        ['Hospital radio lines sit right behind those backup cells. When they fail, doctors work under flashlight beams.'],
        ['I kept soldering glass joints by hand, yet we need every half-cell rebuilt cleanly to hold charge again.']
      ],
      afterBench: {
        'q3-galvanic': [
          ['Rebuilding a working chemical cell proved our backup tanks are ready for the next coastal storm.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why chemical backup batteries instead of diesel?',
        say: [          'Diesel cargo boats get trapped out in fog for weeks here. Simple salt-bridge cells stay reliable through every hurricane season if left untouched.',
          'I built my own first lantern battery with my uncle at eleven and never stopped tinkering.'
        ]
      },
      {
        id: 'impact',
        ask: 'What stung most about the cut battery banks?',
        say: [          'All that steady prep work undone in ten quiet minutes with a pair of wire snips.',
          'My sister works night triage at the shore clinic. Hearing her describe flickering hallway lights broke my calm completely.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-galvanic' },
        ask: 'What brings the dead backup cells back online?',
        say: [          'Without intact salt bridges linking both half-cell beakers, current stops cold even with fresh metal electrodes standing inside.',
          'Reconnect the working cell on your bench so we rebuild the station banks properly.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-galvanic' },
        ask: 'Are the hospital backups holding steady?',
        say: [          'Full green across all six tanks. My sister texted that even the storm test passed without a blink.',
          'You took a huge weight off my shoulders today.'
        ]
      }
    ]
  },
  {
    id: 'brinewire-meter', name: 'Noor Haddad', role: 'Meter reader', model: 'town-f004',
    bio: 'Walks twelve miles of wet boardwalk logging plunged meter needles.',
    helpsWith: ['q4-potential'],
    schedule: [
      { post: 'electrolysis-12', act: 'idle', for: [20, 30] },
      { post: 'halves-2', act: 'idleShift', for: [15, 25] },
      { post: 'activity-4', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I walk miles of slick boardwalk logging every meter dial by hand. Every voltage dropped on the exact same night.'],
        ['They clipped cables overhead to skip right past my glass meters, leaving towns paying for stolen draw.'],
        ['Families down the coast cannot afford inflated electric bills caused by hidden taps in the marsh.']
      ],
      afterBench: {
        'q4-potential': [
          ['Testing which metal pairs produce the highest voltage caught the exact bypassed circuit robbing our line.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How do you manage walking the whole marsh every week?',
        say: [          'Good wool socks, sturdy boots, and a dry pocket notebook wrapped in wax cloth.',
          'I know every fisherman sitting along the jetty by first name. Checking fair meters protects honest neighbors.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the stolen taps affect town bills?',
        say: [          'Automated billing split the missing marsh load across every coastal household. Retirees called our office crying over double charges.',
          'I walked extra night miles hunting hidden wire because nobody should pay for power they never burned.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-potential' },
        ask: 'How can I help pin down the missing voltage?',
        say: [          'My field sheet disagrees with every suspect pair along the north dock.',
          'Test which metal pairs build the strongest cell voltage so Ilse can clear the town billing dispute.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-potential' },
        ask: 'Did the towns get their bills corrected?',
        say: [          'Credits posted this morning for every household on the coast. I walked past three porches smiling ear to ear.',
          'Thank you for helping honest folk keep their lights on.'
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
        ['I caught two shadows clamping our poles last week. They chopped the steel jaw free and vanished straight into fog.'],
        ['Our spare batteries sag mid-shift whenever load spikes. Knowing why keeps my patrol radio alive out on the dark boards.'],
        ['I twisted an ankle chasing them on wet cedar planks, though I still saved a piece of their clamp jaw for evidence.']
      ],
      afterBench: {
        'q5-load': [
          ['Tracking how voltage fades as cells run kept my night radio singing clear till morning relief arrived.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you walked night boardwalks?',
        say: [          'Six years. I like fog rolling silent over the pools, just hearing gulls shift on the pilings.',
          'Arun lends me a spare battery pack whenever gale warnings keep relief boats ashore.'
        ]
      },
      {
        id: 'impact',
        ask: 'What happened during the chase?',
        say: [          'They swung a bolt cutter fast, dropped half the clamp into the planks, and nearly ran me off the narrow edge.',
          'Even scarier, my patrol radio faded halfway through calling Ilse because the drain pulled our station cells flat.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-load' },
        ask: 'Why did the backup radio batteries sag so fast?',
        say: [          'They read healthy at sunset and droop dangerously low halfway through the shift.',
          'Work out how changing concentrations affect cell voltage so I never lose radio contact out on the wet boards again.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-load' },
        ask: 'How is your ankle and your radio?',
        say: [          'Ankle’s wrapped tight and improving. Radio held crisp all night through wind and rain.',
          'Appreciate you keeping watchmen connected out in the dark.'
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
      'When that Fifth Guild crew bolted, one of them chopped their power clamp loose and dropped half of it.',
      'It fell somewhere near the middle boardwalks. Could you grab it for me?'
    ],
    remind: [
      'Check near the middle boardwalks for a heavy steel clamp jaw with teeth.'
    ],
    thanks: [
      'Look at the bright copper crusted right onto the steel teeth. They were using stolen power to plate copper from our pools.',
      'I will hand this straight to the grid supervisor.'
    ],
    note: {
      title: 'Brinewire · Night Patrol Report',
      speaker: 'Ambrose Tull',
      text: 'Half a power clamp dropped by a fleeing Fifth Guild crew, with bright copper plated directly onto its steel teeth.'
    }
  }
});
