/**
 * tallow-crew.js — the people working Tallow's salt refinery (unit01). Pure data, no THREE.
 *
 * Read by the world (`three/tallow.js` builds a `three/npc/crew.js` from it), the talk card
 * (`src/npc/talk.js`) and the checks (`tools/verify-npc.mjs`). Positions are world [x, z] on the pan's
 * main level; every post is held by the check to clear ground, outside every bench's bay, off the
 * Hopper's arena, and reachable from the spawn.
 *
 * WHAT THEY SAY. Lines are about the plant and the night of the raid. They never answer a bench: nothing
 * here says what an element, a mixture or a compound is, what decides an atom's identity, an isotope's
 * mass, an average atomic mass or how many particles a weighed sample holds. A line that follows a bench
 * (`afterBench`) only speaks once that bench is cleared, and only about what it meant for the plant.
 * Every line is one sentence or two, at most 25 words.
 */

/** Where the crew stand. `look` is the point they face while there. */
export const POSTS = Object.freeze({
  'yard-cross': { pos: [-8, 24], look: [-8, 10] },
  'pad-road': { pos: [14, 34], look: [34, 42] },
  'heap-east': { pos: [27, 14], look: [35.4, 4.5] },
  'belt-side': { pos: [4, 8.5], look: [2.5, 4] },
  'evap-inside': { pos: [21, 9.5], look: [14, 4] },
  'evap-door': { pos: [28.5, 6.5], look: [24, 4] },
  'control-inside': { pos: [31, -12], look: [36, -18] },
  'control-yard': { pos: [24, -18], look: [36, -23] },
  'tower-yard': { pos: [22, -40], look: [31, -60.5] },
  'tower-inside': { pos: [35, -46.5], look: [31, -52] },
  'head-inside': { pos: [-4.5, 16.25], look: [-8.69, 5.4] },
  'head-door': { pos: [2, 15], look: [-1.4, 13.8] },
  'bag-inside': { pos: [-25.5, 13], look: [-20.09, 5.4] },
  'bag-dock': { pos: [-26, 22], look: [-23.7, 18.9] },
  'loadout': { pos: [-28, 20], look: [-33, 14] },
  'hauler-watch': { pos: [-38, 10], look: [-46, 4] },
  'yard-west': { pos: [-14, 28], look: [-14, 10] },
  'evap-walk': { pos: [-0.25, -27], look: [8, -36] },
  'tower-walk': { pos: [-20, -56], look: [-28, -66] }
});

/** Ground the crew keep off: the Hopper is fought here (`boss-arena.js` 'boss-hopper'). */
export const KEEP_OFF = Object.freeze([{ x: 0, z: 30, radius: 9 }, { x: 0, z: 42, radius: 3 }]);

/**
 * The crew. `model` is an id in `src/npc/models.js`. A schedule stop is { post, act, for: [min, max] s };
 * acts are clip names: idle, idleShift, look. `talk.default` is a list of line sets, said in turn.
 */
export const CREW = Object.freeze([
  {
    id: 'tallow-foreman', name: 'Dario Venn', role: 'Shift foreman', model: 'crew-m107',
    bio: 'Twenty years running Tallow salt shifts while keeping his crew paid and fed.',
    helpsWith: ['q6-weigh', 'boss-hopper'],
    schedule: [
      { post: 'yard-cross', act: 'look', for: [15, 25] },
      { post: 'control-yard', act: 'idle', for: [20, 30] },
      { post: 'control-inside', act: 'idleShift', for: [20, 30] },
      { post: 'tower-yard', act: 'look', for: [15, 25] },
      { post: 'evap-door', act: 'idle', for: [15, 20] }
    ],
    talk: {
      default: [
        ['The main office froze our pay until I prove my crew did not steal from the salt bins.', 'I know every worker on this flat. None of them would touch a shipment.'],
        ['Our night crew found the bins broken open and a heavy grey lump sitting inside.', 'We only crush, wash, and dry salt here. Nothing in this plant makes metal.'],
        ['I signed for those sealed drums under my own name. If the shortage stays pinned on us, twenty families lose their income.']
      ],
      afterBench: {
        'q6-weigh': [
          ['Weighing the sealed drums cleared my night crew with the main office. Thank you for standing up for them.'],
          ['That lump was dropped in after locking time. Now I can look the crew in the eye and say paychecks are safe.']
        ]
      },
      afterClue: {
        clue_tallow_slag: [
          ['Bismuth inside our salt bins. Nobody on Tallow had bismuth on site before that night.', 'I sent your proof to the main office. They reopened the case and lifted the freeze on our wages.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you run shifts here?',
        say: [          'My father drove the salt hauler before me. I started shoveling brine crust as a teenager and worked up to foreman.',
          'Rena and Jory grew up on this same ridge. When a storm hits, we check each other’s roofs before our own.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild raid hurt you?',
        say: [          'The main office saw missing salt and a heavy chunk of metal, then blamed my night shift for skimming shipments.',
          'They froze overtime and held back bonuses. Rena has a younger sister starting school this autumn, and we are running out of weeks.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-weigh' },
        ask: 'What would help clear your crew?',
        say: [          'The main office refuses to believe our count sheets. They claim the sealed drums were already half empty before the raid.',
          'If you measure what actually sits inside those drums, my crew gets cleared before payday.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-weigh' },
        ask: 'How is the crew holding up now?',
        say: [          'Better than we have felt in weeks. Paychecks went through this morning, and nobody is talking about packing up.',
          'Thank you for taking our word seriously when nobody from out of town would listen.'
        ]
      }
    ]
  },
  {
    id: 'tallow-belt', name: 'Rena Kask', role: 'Belt hand', model: 'crew-f101',
    bio: 'Keeps the salt belt running to pay her younger sister’s from out of town school fees.',
    helpsWith: ['q3-catalogue'],
    schedule: [
      { post: 'belt-side', act: 'idle', for: [25, 40] },
      { post: 'evap-inside', act: 'idleShift', for: [20, 30] },
      { post: 'head-door', act: 'look', for: [15, 25] },
      { post: 'head-inside', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['If that grey lump had rolled into my crusher rollers, the shaft would have snapped right next to where I stand.'],
        ['Someone shut off my conveyor belt during the raid. The log shows a hand pulled the emergency lever at midnight.'],
        ['Every stalled shift docks half a day of pay. My sister needs tuition funds sent from out of town by the end of the month.']
      ],
      afterBench: {
        'q3-catalogue': [
          ['Sorting the plant’s chemical stock helped us get the line cleared faster. My belt has been humming steady since.']
        ],
        'q6-weigh': [
          ['Dario finally slept a full night after your drum count went through. I have not seen him smile like that in weeks.']
        ]
      },
      afterClue: {
        clue_tallow_slag: [
          ['A heavy lump of bismuth inside a salt bin would have torn my crusher open. Whoever threw it in knew nothing about belt safety.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Who are you working so hard for?',
        say: [          'My little sister Mina passed the entrance exam for engineering school from out of town. She leaves on the winter supply flight if fees clear.',
          'Dario bumped me up to lead belt hand so I could cover her books. I owe this crew everything.'
        ]
      },
      {
        id: 'impact',
        ask: 'What happened to you during the raid?',
        say: [          'I stayed late greasing the south idler roller. The lights cut out, and the main belt screamed to a halt inches from my arm.',
          'Then inspectors suspended the line for a week. Every idle hour meant less money for Mina’s boat ticket.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-catalogue' },
        ask: 'How can I help get the line moving?',
        say: [          'Inspectors refused to restart the belt until the unlabeled drums beside the drying hall are properly grouped and sorted.',
          'If we know which element belongs in each bin, Dario can sign off on a full restart.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-catalogue' },
        ask: 'Is the belt back on schedule?',
        say: [          'Running clean all shift, and our backlog is shrinking fast. Mina wrote saying her bed assignment came through.',
          'I saved you a cup of hot salt-flat tea by the shed whenever you pass through.'
        ]
      }
    ]
  },
  {
    id: 'tallow-clerk', name: 'Tomas Ilve', role: 'Assay clerk', model: 'crew-m104',
    bio: 'Kept forty years of Tallow lab books clean until the raid ruined his audit.',
    helpsWith: ['q1-grain'],
    schedule: [
      { post: 'bag-inside', act: 'idle', for: [25, 35] },
      { post: 'loadout', act: 'look', for: [15, 20] },
      { post: 'yard-west', act: 'idleShift', for: [15, 25] }
    ],
    talk: {
      default: [
        ['Forty years of spotless lab records, and one break-in has auditors asking if I faked every batch since spring.'],
        ['I test every scoop from the moving belt so one dusty spot on a pile never hides a bad batch.'],
        ['My hands still shake when I open the ledger. I kept the crew book safe, though the stamp on that tarp still bothers me.']
      ],
      afterBench: {
        'q1-grain': [
          ['Separating the grit from the pure salt gave me real proof for the auditors. My logbook stands clean again.']
        ],
        'q5-assay': [
          ['Your test matches forty years of records. The salt coming out of the ground is still completely pure.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you end up as lab clerk?',
        say: [          'I broke my leg hauling sacks in my twenties. The old clerk let me sit on a stool and weigh sample vials while it healed.',
          'Turns out I had a steady eye for numbers. I promised myself no bad batch would ever leave Tallow under my stamp.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild affect your work?',
        say: [          'They dumped heavy grey metal straight into clean bins that already bore my approval tag.',
          'Auditors suspended my license on the spot. At my age, losing that stamp means losing my pension right before retirement.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-grain' },
        ask: 'What do you need to prove your records?',
        say: [          'Auditors claim our raw salt came out of the ground mixed with dark metal by nature.',
          'Testing the broken bin sample shows what is really sitting inside our salt and clears my name.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-grain' },
        ask: 'Did the auditors accept your report?',
        say: [          'They reinstated my stamp this afternoon. My pension stays intact, and my wife finally stopped crying over the kitchen table.',
          'Forty years of careful work still count for something because you checked the sample honestly.'
        ]
      }
    ]
  },
  {
    id: 'tallow-yard-a', name: 'Jory Pell', role: 'Yard hand', model: 'crew-m111',
    bio: 'Shoveled salt beside his older brother until rumors drove the town apart.',
    helpsWith: ['q2-core'],
    schedule: [
      { post: 'heap-east', act: 'idleShift', for: [20, 30] },
      { post: 'pad-road', act: 'look', for: [15, 25] }
    ],
    talk: {
      default: [
        ['Half the town thinks the Fifth Guild cursed our salt mounds. Nobody even buys bread from the company store anymore.'],
        ['People swear those hooded strangers turned white salt straight into metal. I shoveled salt twenty years and salt stays salt.'],
        ['My own nephew refused to ride the supply flight home because rumors say the salt dust poisons anyone touching it.']
      ],
      afterBench: {
        'q2-core': [
          ['Once I could tell folks what actually makes one atom different from another, the panic in the mess hall finally cooled down.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Have you always worked the salt yard?',
        say: [          'My brother and I moved out here when the pan opened. He retired to the coast last year, though I stayed for the quiet mornings.',
          'Shoveling dust is hard work, yet it paid for a little porch overlooking the flat. I like knowing the yard by heart.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the rumors hit your family?',
        say: [          'A trading cargo boat canceled its salt order because folk heard our piles turned into heavy metal overnight.',
          'Now my yard shift is cut in half, and my brother keeps begging me to sell the house and leave.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-core' },
        ask: 'Why do people believe the magic rumors?',
        say: [          'Nobody here ever looked inside an atom. When a stranger says salt turned to metal, fear fills the silence.',
          'Show them what sits inside the salt so they stop blaming our yard for a break-in.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-core' },
        ask: 'Are the buyers calling back?',
        say: [          'The coast cargo boat booked its full order again this morning. My brother laughed when I told him no magic lived in my shovel.',
          'Orrin watched the road the night they came. Check in with him when you get a chance.'
        ]
      }
    ]
  },
  {
    id: 'tallow-fitter', name: 'Abel Mott', role: 'Fitter', model: 'crew-m102',
    bio: 'Patches Tallow steam pipes and blames himself for the sliced gate lock.',
    helpsWith: ['q4-ledger'],
    schedule: [
      { post: 'tower-walk', act: 'look', for: [20, 30] },
      { post: 'evap-walk', act: 'idle', for: [20, 30] },
      { post: 'tower-inside', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I forged the shipping gate padlock myself last winter. Whoever raided us sliced it clean in half without waking me.'],
        ['Our drying tanks run on old steam coils. If pressure drops while brine sits cooling, I spend all night chipping crust.'],
        ['Unlabeled cylinders turned up beside my boiler house after the raid. I will not turn a valve near them until we know what is inside.']
      ],
      afterBench: {
        'q4-ledger': [
          ['Knowing what sits inside those unlabeled tanks let me vent the boiler line safely. I slept better than I have all week.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you kept these pipes going?',
        say: [          'Nearly thirty years. Every elbow joint on the evaporator tower carries my wrench marks.',
          'The plant is old, and it creaks in the wind like a docked ship. Keeping it warm keeps everyone employed.'
        ]
      },
      {
        id: 'impact',
        ask: 'Why are you taking the break-in so hard?',
        say: [          'That gate lock was my responsibility. They cut right past it and parked unknown chemical drums next to my steam header.',
          'One wrong guess while flushing a mystery tank could scald the whole maintenance shed.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-ledger' },
        ask: 'What do you need checked by the tanks?',
        say: [          'The tags on the boiler drums were scraped off. I need to know which atoms sit inside before I hook up a hose.',
          'No fitter opens a blind line, especially after a crew cut through hardened steel at midnight.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-ledger' },
        ask: 'Did you get the steam line running?',
        say: [          'All safe and humming now. I swapped in a double gate latch too, welded thick enough to slow down any cutter.',
          'I appreciate you stepping in before someone got burned.'
        ]
      }
    ]
  },
  {
    id: 'tallow-watch', name: 'Orrin Sabe', role: 'Night watch', model: 'watch-m171',
    bio: 'Stood alone on watch the night of the raid and cannot shake the guilt.',
    helpsWith: ['q5-assay'],
    schedule: [
      { post: 'hauler-watch', act: 'look', for: [40, 60] },
      { post: 'bag-dock', act: 'idle', for: [15, 25] }
    ],
    talk: {
      default: [
        ['I was on watch the night the Fifth Guild crossed the flat. I never heard a footstep until the gate hit the gravel.'],
        ['People give me sideways looks in the mess hall, as if I stepped aside and let strangers break in.'],
        ['Two figures walked slowly, weighed down by something heavy, then melted into the dark past the cargo truck.']
      ],
      afterBench: {
        'q5-assay': [
          ['Proving the natural salt matches Tomas’s samples backs up my report. Folks stopped whispering when I walk past the dock.']
        ]
      },
      afterClue: {
        clue_tallow_slag: [
          ['They were carrying that grey bismuth chunk out of the shadows. Knowing what they brought proves I never fell asleep on a normal shift.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why did you take the night shift?',
        say: [          'Day shifts give me headaches from the glare bouncing off the white salt. Night air is quiet, and you can see stars past the stack.',
          'I promised Dario I would keep his crews safe while they slept. I took pride in never missing a lock check.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the raid change things for you?',
        say: [          'I got written up for failing to catch intruders on my watch. One more mark and I lose my post and housing.',
          'Worse than the paperwork, I keep replaying every shadow on the west flat, wondering what I should have done differently.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-assay' },
        ask: 'What helps prove your watch report?',
        say: [          'I swore the salt brine stayed clean all night and the foreign metal came in from outside the fence.',
          'If you check the raw chlorine mass in the plant samples, my word is no longer standing alone.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-assay' },
        ask: 'Do you still blame yourself for that night?',
        say: [          'A little less now. Tomas pinned your lab right beside my incident sheet, and Dario tore up the warning.',
          'Next time I spot hooded shadows on the flat, I am ringing the yard bell before anything else.'
        ]
      }
    ]
  }
]);

/**
 * Tallow's old side task (the scorched tarp) is now the first three steps of its story lead
 * (`src/npc/leads/tallow.js`, `fromTask: 'tallow-tarp'`). The task shape is archived in
 * archive/2026-12-04/npc-tasks/. Empty, so the crew registry keeps one shape for every world.
 */
export const TASKS = Object.freeze({});

/** The yaw a member faces at a post (bodies face +z at yaw 0). */
export function postFace(post) {
  return Math.atan2(post.look[0] - post.pos[0], post.look[1] - post.pos[1]);
}

/** POSTS with `face` filled in, as `CrewSim` takes them. */
export function simPosts() {
  const out = {};
  for (const [id, p] of Object.entries(POSTS)) out[id] = { ...p, face: postFace(p) };
  return out;
}
