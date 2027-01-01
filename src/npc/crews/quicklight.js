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
        ['Our fuel towers shot straight into the red during a lightning storm. We had minutes to flood them before they blew.'],
        ['The bosses tried to blame our crew until we found yellow dust planted inside the vents.'],
        ['My voice still catches when I listen back to the alarm tape from that night.']
      ],
      afterBench: {
        'q6-shortcut': [
          ['Proving that yellow dust sped up the burn without burning up cleared everyone on my shift.']
        ]
      },
      afterClue: {
        clue_quicklight_flare: [
          ['That note changes everything. The Fifth Guild are workers our own guilds cut off years ago.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you run these storm towers?',
        say: [          'Seventeen years watching storms roll across the plains. Everyone on this deck trusts the person beside them when hail hits.',
          'Mirela and I rode out three storms sharing one thermos of bitter coffee in the control room.'
        ]
      },
      {
        id: 'impact',
        ask: 'How close did the tower spike come to blowing?',
        say: [          'Two degrees short of blowing before Bastian flooded the valves. Half the crew nearly got knocked off the catwalk.',
          'Afterward I stood by the rail shaking, wondering why anyone would risk innocent workers just to send a flare.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-shortcut' },
        ask: 'What clears your crew from the spike inquiry?',
        say: [          'Management insists our crew opened the fuel lines too wide. They brush off the yellow dust as soot.',
          'Test what that yellow powder actually does to burn speed so nobody loses their job.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-shortcut' },
        ask: 'How are you feeling after reading that note?',
        say: [          'Rattled, mostly. We stopped the danger here, but I can’t stop thinking about workers left out in the dark.',
          'Whatever comes next, thanks for looking past the panic.'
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
        ['I swept black soot out of these vents five years and never saw yellow dust until that storm hit.'],
        ['Someone wiped one vent wall spotless before putting powder in. I coughed for two days after opening the door.'],
        ['Knowing which step slows down the whole burn helps me tell where residue actually matters.']
      ],
      afterBench: {
        'q5-steps': [
          ['Finding the slow step kept the inspectors from making us scrub the wrong duct by hand.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why take the dirtiest job in the refinery?',
        say: [          'Soot pays steady rent, and my little brother starts trade school in the city next year.',
          'June always warns me five minutes before thunder gets close so I stay off wet steel.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the dust affect you personally?',
        say: [          'My mask strap slipped inside that tight elbow. I spent all weekend coughing yellow dust into a wet towel.',
          'Worse, supervisors glared at me until I proved someone else wiped that vent clean.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-steps' },
        ask: 'What worries you inside the vent ducts?',
        say: [          'A few burns happen in a row, and nobody here can tell which step sets the runaway speed.',
          'Check the steps so we focus on the right chamber before sending crews back inside.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-steps' },
        ask: 'Are your lungs clearing up?',
        say: [          'Much better, and they gave me a new mask seal before I climbed back in.',
          'Thanks for keeping duct work safe instead of guesswork.'
        ]
      }
    ]
  },
  {
    id: 'quicklight-control', name: 'Mirela Pask', role: 'Control operator', model: 'lab-f153',
    bio: 'Stayed locked in the control room watching every needle slam red at once.',
    helpsWith: ['q1-watch', 'q8-steady'],
    schedule: [
      { post: 'law-4', act: 'idleShift', for: [20, 30] },
      { post: 'law-18', act: 'look', for: [15, 25] },
      { post: 'law-8', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Every fuel needle shot ten times faster than normal on my shift. I checked three gauges before hitting the alarm.'],
        ['The main office assumed I panicked and botched the coolant timing. I know those logs by heart.'],
        ['Even now my hands shake whenever a red warning light blinks during a storm.']
      ],
      afterBench: {
        'q1-watch': [
          ['Timing those two burns matched my logs minute for minute. The main office dropped my review right away.']
        ],
        'q8-steady': [
          ['A steady needle isn’t a quiet one. I’ve got that written over the desk.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you end up on the control desk?',
        say: [          'I loved watching dials keep big machines calm. My mom kept weather logs at an airport down south.',
          'Usually this room is peaceful and predictable. That storm ended ten years of calm shifts.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the inquiry cost you?',
        say: [          'They put a warning in my file and took me off solo night desk, cutting my pay.',
          'I kept waking up at three in the morning hearing that alarm echoing in my bedroom.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-watch' },
        ask: 'What proves your watch log was right?',
        say: [          'Management insists the same fuel always burns at one speed.',
          'Time two identical burns so my logbook stops sounding like an excuse.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-watch' },
        ask: 'Did you get your solo watch back?',
        say: [          'I’m back on the desk tonight, and they tore up the warning. Ottavio brought pastries for the whole room.',
          'Thanks for backing up the real numbers.'
        ]
      }
    ]
  },
  {
    id: 'quicklight-weather', name: 'June Arkwright', role: 'Weather watch', model: 'pilot-f168',
    bio: 'Tracks lightning squalls and blames herself for missing intruders in the storm.',
    helpsWith: ['q3-time', 'q7-orders'],
    schedule: [
      { post: 'shortcut-12', act: 'look', for: [20, 30] },
      { post: 'collide-10', act: 'idle', for: [15, 25] },
      { post: 'steps-7', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Black rain slammed sideways against my window that night. Someone used the storm to climb those towers unseen.'],
        ['When you smell sharp ozone in the rain, lightning is minutes away.'],
        ['We need accurate tank timing so our backups last if another squall knocks out power.']
      ],
      afterBench: {
        'q3-time': [
          ['Checking how steadily the fuel drops gave me solid backup margins for the next storm front.']
        ],
        'q7-orders': [
          ['You read an empty time off half a page of numbers. I taped that graph up next to my window.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why sit up high watching storm fronts alone?',
        say: [          'My warning gives Lio and Bastian time to get off the ladders before lightning hits steel.',
          'Distant lightning lighting up the clouds still catches my breath, even after eight years up here.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the storm sabotage hit you?',
        say: [          'I kept thinking I should’ve seen lanterns climbing in the rain, even though you couldn’t see ten feet.',
          'Now I double-check the backup tanks every hour because nobody trusts rough estimates anymore.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-time' },
        ask: 'What do you need timed before the next storm?',
        say: [          'If cooling pumps need backup tanks during a lightning outage, we need to know how fast the fuel drops.',
          'Check the timing so we don’t guess wrong during a storm.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-time' },
        ask: 'Ready for the next storm front?',
        say: [          'It’s timed to the minute. I even poured myself tea without pacing the window.',
          'It’s good knowing someone takes storm safety seriously.'
        ]
      }
    ]
  },
  {
    id: 'quicklight-tanker', name: 'Bastian Rowe', role: 'Tanker driver', model: 'hand-m112',
    bio: 'Hauled cooling water through rising floods until his engine nearly stalled.',
    helpsWith: ['q2-law', 'q9-paths'],
    schedule: [
      { post: 'shortcut-3', act: 'idle', for: [20, 30] },
      { post: 'time-14', act: 'idleShift', for: [15, 25] },
      { post: 'collide-16', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I spent all night hauling cooling water through wheel-deep trenches while steam screamed off tower two.'],
        ['Two unmarked trucks sat by our yard a week before the spike. I wish I’d written down their plates.'],
        ['Until we know which liquid speeds up the burn, every load feels like driving explosives on gravel.']
      ],
      afterBench: {
        'q2-law': [
          ['Figuring out which liquid drove the burn speed kept us from loading risky batches back onto my truck.']
        ],
        'q9-paths': [
          ['So it was the heat and not me. I park every load in the shade now.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What is driving tankers like out here?',
        say: [          'Mud, crosswinds, and big tires built for flash floods. My kids keep drawings of my truck on the fridge.',
          'Normally I haul steady runs and get home before bedtime stories.'
        ]
      },
      {
        id: 'impact',
        ask: 'What nearly went wrong on the night of the spike?',
        say: [          'My windshield fogged over while I drove blind through steam to dump the last water under tower two.',
          'One broken axle in that mud trench would’ve left Ottavio’s crew without water.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-law' },
        ask: 'What keeps your tankers parked?',
        say: [          'Three different liquids go into that line, and nobody knows which one made it flare up.',
          'Test them one by one so my drivers know what’s safe to haul.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-law' },
        ask: 'Are deliveries moving back on schedule?',
        say: [          'The first safe load went out before noon. I even got home in time for pancakes with my kids.',
          'Thanks for keeping drivers off guessing runs.'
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
        ['I sit in the radio shack through every storm listening for faint calls. One voice sounds just like my missing cousin.'],
        ['That flare tube shot over our towers had old station codes from somewhere else that nobody here uses.'],
        ['How fast fuel gets heated decides how quickly a stray flare sets off a tower.']
      ],
      afterBench: {
        'q4-collide': [
          ['Seeing how warm weather speeds up the fuel explained why that spark got so wild.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Who are you listening for on the radio?',
        say: [          'My cousin went out with a crew eight years ago before the Four Guilds cut them off. Everyone told me to give up.',
          'I tape every strange call sign inside a shoebox under my bed just in case she sends word.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the flare night shake you up?',
        say: [          'When that red flare lit the clouds, I heard a familiar voice cut across the storm band for four seconds.',
          'It scared me realizing cut-off workers might be desperate enough to sabotage a refinery.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-collide' },
        ask: 'What worries you about temperature shifts in the fuel?',
        say: [          'Hot spells leave our storage drums warm all afternoon before storms roll in.',
          'Check how heat affects how fast that fuel lights so we set safer cooling limits.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-collide' },
        ask: 'Any word back on the emergency channel?',
        say: [          'Just faint static, but it feels warmer than dead silence used to.',
          'If you meet whoever left that note, tell them somebody on Quicklight still listens every night.'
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
      'The night our vents spiked, someone shot a signal flare right over the refinery.',
      'Its empty tube should still be lying where it landed. Could you grab it for me?'
    ],
    remind: [
      'Check the middle of the yard for a blackened metal flare tube.'
    ],
    thanks: [
      'This flare is from far away, nothing our refinery uses. Someone was signaling their crew they were done.',
      'I’ll keep listening to the radio tonight.'
    ],
    note: {
      title: 'Quicklight · Radio Clerk\'s Note',
      speaker: 'Caspar Lind',
      text: 'A burned-out signal flare tube from the night the vents were spiked. Someone signaled their crew that the sabotage was done.'
    }
  }
});
