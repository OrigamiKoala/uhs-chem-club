/**
 * quicklight.js — the crews of the storm-belt fuel refinery (Quicklight, unit11). Pure data, no THREE.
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
  'steps-1': { pos: [79.25, 88.75], look: [-63, -68.5] },
  'watch-2': { pos: [-90.75, -89.25], look: [-63, -68.5] },
  'shortcut-3': { pos: [-49.25, 42.75], look: [-63, -68.5] },
  'law-4': { pos: [16.75, -66.25], look: [-63, -68.5] },
  'steps-5': { pos: [32.25, 27.25], look: [-63, -68.5] },
  'time-6': { pos: [-55.25, -27.75], look: [-63, -68.5] },
  'steps-7': { pos: [17.75, 85.75], look: [-63, -68.5] },
  'law-8': { pos: [-7.75, -25.25], look: [0, 0] },
  'watch-9': { pos: [-39.25, -70.75], look: [-63, -68.5] },
  'collide-10': { pos: [-6.75, 43.25], look: [-63, -68.5] },
  'steps-11': { pos: [62.25, 53.25], look: [-63, -68.5] },
  'shortcut-12': { pos: [-22.25, 78.75], look: [-63, -68.5] },
  'watch-13': { pos: [-74.25, -57.75], look: [-63, -68.5] },
  'time-14': { pos: [-35.75, -0.25], look: [0, 0] },
  'steps-15': { pos: [48.75, 82.25], look: [-63, -68.5] },
  'collide-16': { pos: [-7.75, 12.75], look: [0, 0] },
  'watch-17': { pos: [-61.25, -90.25], look: [-63, -68.5] },
  'law-18': { pos: [-8.75, -53.75], look: [-63, -68.5] }
});

export const CREW = Object.freeze([
  {
    id: 'quicklight-chief', name: 'Ottavio Brask', role: 'Tower chief', model: 'fire-m138',
    bio: 'Barely cooled a spiked refinery tower in time to save his crew.',
    helpsWith: ['q6-shortcut', 'boss-flare'],
    schedule: [
      { post: 'watch-13', act: 'look', for: [20, 30] },
      { post: 'watch-17', act: 'idle', for: [15, 25] },
      { post: 'time-6', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Our fuel towers spiked straight into red during a lightning storm. We had minutes to flood them before steel blew apart.'],
        ['Regional bosses tried to blame operator error until we found that strange yellow dust planted inside the vents.'],
        ['My voice still catches when I replay the alarm tape from that night.']
      ],
      afterBench: {
        'q6-shortcut': [
          ['Proving that yellow dust sped up the burn without burning itself cleared every operator on my watch.']
        ]
      },
      afterClue: {
        clue_quicklight_flare: [
          ['That note changes everything. The Fifth Guild are workers our own guilds cut off years ago, leaving us scared and desperate alike.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you run these storm towers?',
        say: [          'Seventeen years watching thunderheads march across the plains. Every hand on this deck trusts the person beside them when hail hits.',
          'Mirela and I rode out three hurricanes sharing one thermos of bitter coffee in the control room.'
        ]
      },
      {
        id: 'impact',
        ask: 'How close did the tower spike come to blowing?',
        say: [          'Two degrees short of rupture before Bastian flooded the base valves. Half the crew nearly got thrown off the catwalk.',
          'Afterward I stood trembling beside the rail wondering why anyone would risk innocent workers just to send a flare.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-shortcut' },
        ask: 'What clears your crew from the spike inquiry?',
        say: [          'Management insists our crew opened the fuel lines too wide. They dismiss the yellow dust as harmless soot.',
          'Test what that yellow powder actually does to burn speed so nobody loses their livelihood tonight.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-shortcut' },
        ask: 'How are you feeling after reading that note?',
        say: [          'Confused and quiet. We stopped the danger here, yet I cannot stop thinking about workers left abandoned in the dark.',
          'Whatever happens next, thank you for looking past the panic for real proof.'
        ]
      }
    ]
  },
  {
    id: 'quicklight-sweeper', name: 'Lio Danek', role: 'Vent sweeper', model: 'crew-m108',
    bio: 'Crawls into fuel vents clearing soot and coughed hard on planted yellow dust.',
    helpsWith: ['q5-steps'],
    schedule: [
      { post: 'steps-1', act: 'idle', for: [20, 30] },
      { post: 'steps-15', act: 'idleShift', for: [15, 25] },
      { post: 'steps-11', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I swept black soot out of these vents five years straight and never saw yellow-grey dust until that storm hit.'],
        ['Someone wiped one vent wall spotless before planting powder inside. I coughed for two straight days after opening the door.'],
        ['Understanding which reaction step controls the whole burn helps me know where residue really matters.']
      ],
      afterBench: {
        'q5-steps': [
          ['Finding the slow controlling step stopped inspectors from making us scrub the wrong duct by hand.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why take the dirtiest job in the refinery?',
        say: [          'Soot pays steady rent, and my little brother goes to trade school in the city next year.',
          'June always warns me five minutes ahead whenever thunder creeps close so I stay off wet metal.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the dust affect you personally?',
        say: [          'My mask strap slipped inside that tight elbow joint. Spent all weekend coughing yellow dust into a wet towel.',
          'Worse, supervisors stared at me accusingly until I proved somebody else wiped that vent clean.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-steps' },
        ask: 'What worries you inside the vent ducts?',
        say: [          'Multiple burns happen in sequence, and nobody here can tell which step sets the runaway speed.',
          'Track the reaction steps so we target the dangerous chamber before sending crews back inside.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-steps' },
        ask: 'Are your lungs clearing up?',
        say: [          'Much better, and I got a fresh respirator seal before climbing back in.',
          'Thanks for keeping duct work safe instead of guesswork.'
        ]
      }
    ]
  },
  {
    id: 'quicklight-control', name: 'Mirela Pask', role: 'Control operator', model: 'lab-f153',
    bio: 'Stayed locked in the control room watching every needle slam red at once.',
    helpsWith: ['q1-watch'],
    schedule: [
      { post: 'law-4', act: 'idleShift', for: [20, 30] },
      { post: 'law-18', act: 'look', for: [15, 25] },
      { post: 'law-8', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Every fuel needle shot ten times faster than normal on my watch. I checked three separate gauges before calling alarm.'],
        ['The main office assumed I panicked and botched the coolant timing. I know those logs by heart.'],
        ['Even now my fingers tremble whenever a red warning lamp blinks during storm shifts.']
      ],
      afterBench: {
        'q1-watch': [
          ['Timing the two burns matched my control logs minute by minute. The main office dropped my review immediately.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you end up on the control desk?',
        say: [          'I loved watching quiet dials keep giant machines tame. My mother kept weather logs at an airport down south.',
          'Usually this room hums peaceful and predictable. That storm night shattered ten years of calm shifts.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the inquiry cost you?',
        say: [          'They put a suspension warning in my folder and took me off solo night desk, cutting my shift pay hard.',
          'I kept waking up at three in the morning hearing that runaway horn echoing inside my bedroom wall.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-watch' },
        ask: 'What proves your watch log was right?',
        say: [          'Management insists identical fuel always burns at one speed.',
          'Time two identical burns on the bench so my logbook stops reading like a wild excuse.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-watch' },
        ask: 'Did you get your solo watch back?',
        say: [          'Back on desk tonight, warning shredded cleanly. Ottavio bought warm pastries for the whole room.',
          'Thank you for standing behind the real readings.'
        ]
      }
    ]
  },
  {
    id: 'quicklight-weather', name: 'June Arkwright', role: 'Weather watch', model: 'pilot-f168',
    bio: 'Tracks lightning squalls and blames herself for missing intruders in the storm.',
    helpsWith: ['q3-time'],
    schedule: [
      { post: 'shortcut-12', act: 'look', for: [20, 30] },
      { post: 'collide-10', act: 'idle', for: [15, 25] },
      { post: 'steps-7', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Black rain slammed horizontal against my watch glass that night. Someone used my storm blind spot to climb the towers.'],
        ['Smell sharp ozone in the rain and you know lightning is minutes away.'],
        ['We need accurate fuel decay timing so emergency tanks last if another squall cuts power tomorrow.']
      ],
      afterBench: {
        'q3-time': [
          ['Checking how half-times hold steady gave me clean backup fuel margins for the next lightning front.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why sit up high watching storm fronts alone?',
        say: [          'My warning gives Lio and Bastian time to get off tall ladders before strikes jump steel.',
          'Watching distant lightning light up cloud walls still steals my breath, even after eight years up here.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the storm sabotage hit you?',
        say: [          'I kept thinking I should have spotted lanterns climbing through the squall, even though visibility dropped past ten feet.',
          'Now I double-check emergency tank curves every hour because nobody trusts fair-weather estimates anymore.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-time' },
        ask: 'What do you need timed before the next storm?',
        say: [          'If cooling pumps rely on backup tanks during a lightning cutout, we have to know how quickly fuel drops down each half.',
          'Check the steady decay timing so we never miscalculate a storm hold.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-time' },
        ask: 'Ready for the next storm front?',
        say: [          'Ready and timed to the minute. I even poured myself a mug of tea without pacing the window.',
          'Good knowing someone takes storm margins seriously.'
        ]
      }
    ]
  },
  {
    id: 'quicklight-tanker', name: 'Bastian Rowe', role: 'Tanker driver', model: 'hand-m112',
    bio: 'Hauled cooling water through rising floods until his engine nearly stalled.',
    helpsWith: ['q2-law'],
    schedule: [
      { post: 'shortcut-3', act: 'idle', for: [20, 30] },
      { post: 'time-14', act: 'idleShift', for: [15, 25] },
      { post: 'collide-16', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I spent all night running cooling water through wheel-deep flood trenches while steam screamed off tower two.'],
        ['Two unmarked trucks sat by our yard a week before the spike. I wish I had copied their plate numbers.'],
        ['Until we know which liquid controls how fast the tank burns, every delivery feels like driving nitro across gravel.']
      ],
      afterBench: {
        'q2-law': [
          ['Pinning down which liquid actually drives burn speed kept us from loading volatile batches back onto my tanker.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What is driving tankers like out here?',
        say: [          'Mud, crosswinds, and tall tires built for flash floods. My kids draw pictures of my truck sticking out over the kitchen fridge.',
          'Normally I haul steady fuel runs and make it home before bedtime stories.'
        ]
      },
      {
        id: 'impact',
        ask: 'What nearly went wrong on the night of the spike?',
        say: [          'My windshield fogged solid while driving blind through hot runoff steam to dump the last water load under the tower base.',
          'One cracked axle in that mud trench would have left Ottavio’s crew without cooling water.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-law' },
        ask: 'What keeps your tankers parked?',
        say: [          'Three different reactants flow into that reactor line, and nobody proved which one accelerated the reaction rate.',
          'Test each reactant separately so my drivers know what is genuinely safe to haul.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-law' },
        ask: 'Are deliveries moving back on schedule?',
        say: [          'First safe fuel haul cleared before noon. I even got home in time for pancakes with my kids.',
          'Appreciate you keeping tanker crews off guessing runs.'
        ]
      }
    ]
  },
  {
    id: 'quicklight-radio', name: 'Caspar Lind', role: 'Radio clerk', model: 'town-m009',
    bio: 'Catches faint voices in storm static searching for his missing cousin.',
    helpsWith: ['q4-collide'],
    schedule: [
      { post: 'steps-5', act: 'idleShift', for: [40, 60] },
      { post: 'watch-9', act: 'look', for: [15, 25] },
      { post: 'watch-2', act: 'idle', for: [20, 30] }
    ],
    task: 'quicklight-casing',
    talk: {
      default: [
        ['I sit in the radio shack through every squall listening for faint call signs. One voice in the static sounds just like my missing cousin.'],
        ['That flare tube launched over our towers matched old from out of town station codes nobody uses here anymore.'],
        ['Cold versus hot fuel collisions decide how quickly a stray flare sets off a storm tower.']
      ],
      afterBench: {
        'q4-collide': [
          ['Comparing cold and hot particle collisions showed us why warm weather shifts made the runaway spark so fierce.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Who are you listening for on the radio?',
        say: [          'My cousin left on a station crew eight years ago before the Four Guilds sealed their area. Everyone told me to forget her voice.',
          'I tape every strange call sign inside a shoebox under my cot just in case she sends one word home.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the flare night shake you up?',
        say: [          'When that red flare lit the clouds, I heard a familiar clipped cadence cut across the storm band for four seconds.',
          'It terrified me realizing our cut-off people might be out there desperate enough to spike a working refinery.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-collide' },
        ask: 'What worries you about temperature shifts in the fuel?',
        say: [          'Hot spells leave our storage drums sitting warm all afternoon before storms roll in.',
          'Check how heat shifts fuel collisions so we set safer cooling thresholds around the yard.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-collide' },
        ask: 'Any word back on the emergency channel?',
        say: [          'Just faint carrier hum, yet it feels warmer than silence used to.',
          'If you reach whoever left that note, tell them somebody on Quicklight still listens every night.'
        ]
      }
    ]
  }
]);

/** The side task: no XP and nothing gated; the reward is the thanks and a note on the Case Board. */
export const TASKS = Object.freeze({
  'quicklight-casing': {
    id: 'quicklight-casing',
    worldId: 'unit11',
    giver: 'quicklight-radio',
    item: { label: 'Spent Flare Casing', kind: 'bolt', pos: [-4.25, 2.25] },
    ask: [
      'The night our vents were spiked, someone shot a signal flare right over the middle of the refinery.',
      'Its empty metal tube should still be lying where it landed. Could you bring it to me?'
    ],
    remind: [
      'Look near the middle of the refinery yard for a blackened metal flare tube.'
    ],
    thanks: [
      'This is a signal flare from far away, nothing our refinery uses. Someone was signaling their crew that the sabotage was done.',
      'I will keep listening to the radio tonight.'
    ],
    note: {
      title: 'Quicklight · Radio Clerk\'s Note',
      speaker: 'Caspar Lind',
      text: 'A burned-out signal flare tube from the night the vents were spiked. Someone signaled their crew that the sabotage was done.'
    }
  }
});
