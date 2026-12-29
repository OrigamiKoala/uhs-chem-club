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
    bio: 'Twenty years running Tallow salt shifts and keeping his crew paid.',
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
        ['The main office froze our pay until I can prove my crew didn’t steal from the salt bins.', 'I know everyone on this flat. None of them would touch a shipment.'],
        ['Our night crew found the bins pried open and a chunk of metal inside.', 'We only wash and dry salt here. Nothing in this plant makes metal.'],
        ['I signed for those sealed drums myself. If the shortage stays pinned on us, twenty families lose their pay.']
      ],
      afterBench: {
        'q6-weigh': [
          ['The drum weights cleared my night crew with the main office. Thanks for backing them up.'],
          ['That metal was dumped in after we locked up. I can finally tell the crew their pay is safe.']
        ]
      },
      afterClue: {
        clue_tallow_slag: [
          ['Bismuth in our salt bins. We haven’t had bismuth on Tallow before.', 'I sent your report to the main office. They reopened the case and unfroze our pay.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you run shifts here?',
        say: [          'My dad drove the salt hauler before me. I started shoveling brine crust as a teenager and worked my way up.',
          'Rena and Jory grew up on this same ridge. When a storm rolls in, we check each other’s roofs first.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild raid hurt you?',
        say: [          'The main office saw missing salt and a chunk of metal, then blamed my night shift for stealing.',
          'They cut overtime and held back bonuses. Rena’s little sister starts school this fall, and she’s running out of time.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-weigh' },
        ask: 'What would help clear your crew?',
        say: [          'The main office won’t trust our count sheets. They say the sealed drums were already half empty before the break-in.',
          'If you measure what’s really inside those drums, my crew is in the clear before payday.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-weigh' },
        ask: 'How is the crew holding up now?',
        say: [          'Better than they’ve been in weeks. Paychecks went through this morning, and nobody’s talking about leaving.',
          'Thanks for taking our word seriously when nobody else in town would listen.'
        ]
      }
    ]
  },
  {
    id: 'tallow-belt', name: 'Rena Kask', role: 'Belt hand', model: 'crew-f101',
    bio: 'Runs the salt belt to pay her younger sister’s school fees in the city.',
    helpsWith: ['q3-catalogue'],
    schedule: [
      { post: 'belt-side', act: 'idle', for: [25, 40] },
      { post: 'evap-inside', act: 'idleShift', for: [20, 30] },
      { post: 'head-door', act: 'look', for: [15, 25] },
      { post: 'head-inside', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['If that chunk of metal had hit my crusher rollers, the shaft would’ve snapped right where I stand.'],
        ['Someone shut off my belt during the break-in. The log shows a hand pulled the emergency lever at midnight.'],
        ['Every stalled shift costs me half a day’s pay. I have to wire Mina’s tuition to the city by month’s end.']
      ],
      afterBench: {
        'q3-catalogue': [
          ['Once those unlabeled drums were sorted, they let us get the line moving again. My belt’s been fine all shift.']
        ],
        'q6-weigh': [
          ['Dario finally slept a full night after your drum count went through. I haven’t seen him smile like that in weeks.']
        ]
      },
      afterClue: {
        clue_tallow_slag: [
          ['A chunk of bismuth in a salt bin would’ve wrecked my crusher. Whoever threw it in had no clue about belt safety.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Who are you working so hard for?',
        say: [          'My little sister Mina got into engineering school in the city. She catches the winter boat if her fees go through.',
          'Dario made me lead belt hand so I could pay for her books. I owe this crew a lot.'
        ]
      },
      {
        id: 'impact',
        ask: 'What happened to you during the raid?',
        say: [          'I stayed late greasing the south roller. The lights cut out, and the main belt stopped dead inches from my arm.',
          'Then inspectors shut the line down for a week. Every idle hour meant less money for Mina’s ticket.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-catalogue' },
        ask: 'How can I help get the line moving?',
        say: [          'Inspectors won’t restart the belt until the unlabeled drums beside the drying hall are sorted properly.',
          'Once we know which stuff belongs in each drum, Dario can sign off on a restart.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-catalogue' },
        ask: 'Is the belt back on schedule?',
        say: [          'It’s running fine all shift, and our backlog is shrinking. Mina wrote to say her dorm room is set.',
          'I left you a cup of tea by the shed if you stop back through.'
        ]
      }
    ]
  },
  {
    id: 'tallow-clerk', name: 'Tomas Ilve', role: 'Lab clerk', model: 'crew-m104',
    bio: 'Kept forty years of clean lab books until the break-in triggered an audit.',
    helpsWith: ['q1-grain'],
    schedule: [
      { post: 'bag-inside', act: 'idle', for: [25, 35] },
      { post: 'loadout', act: 'look', for: [15, 20] },
      { post: 'yard-west', act: 'idleShift', for: [15, 25] }
    ],
    talk: {
      default: [
        ['Forty years of clean lab records, and one break-in has auditors asking if I faked every batch since spring.'],
        ['I test scoops straight off the moving belt so one dusty spot on a pile never hides a bad batch.'],
        ['My hands still shake when I open the logbook. At least the old crew book is safe.']
      ],
      afterBench: {
        'q1-grain': [
          ['Now I have real proof for the auditors that our salt was clean. My logbook is in the clear again.']
        ],
        'q5-assay': [
          ['Your test matches forty years of my records. The salt from the ground is still pure.']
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
        say: [          'They dumped chunks of metal into clean bins that already had my approval tag on them.',
          'Auditors suspended my license on the spot. Losing that stamp right before retirement means losing my pension.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-grain' },
        ask: 'What do you need to prove your records?',
        say: [          'Auditors claim our raw salt came out of the ground already mixed with dark metal.',
          'Testing the sample from the broken bin will show what’s actually in our salt and clear my name.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-grain' },
        ask: 'Did the auditors accept your report?',
        say: [          'They gave me back my stamp this afternoon. My pension is safe, and my wife finally stopped crying over it.',
          'Forty years of careful work still counts for something.'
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
        ['Half the town thinks the Fifth Guild cursed our salt mounds. Nobody even buys bread at the company store anymore.'],
        ['People swear those strangers turned white salt into metal. I’ve shoveled salt twenty years, and salt stays salt.'],
        ['My nephew wouldn’t even ride the mail plane home because rumors say the dust is poisonous.']
      ],
      afterBench: {
        'q2-core': [
          ['Once people understood why salt can’t just turn into metal, the panic in the mess hall died down.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Have you always worked the salt yard?',
        say: [          'My brother and I moved out here when the pan opened. He retired to the coast last year, but I stayed.',
          'Shoveling dust is hard work, but it paid for a little porch overlooking the flat.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the rumors hit your family?',
        say: [          'A buyer canceled his salt order because he heard our piles turned into heavy metal overnight.',
          'Now my shift is cut in half, and my brother keeps telling me to sell the house and leave.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-core' },
        ask: 'Why do people believe the magic rumors?',
        say: [          'Nobody around here knows what’s inside salt. When someone says it turned into metal, people panic.',
          'Show them what’s really in the salt so they stop blaming our yard for a break-in.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-core' },
        ask: 'Are the buyers calling back?',
        say: [          'The coast buyer called back and booked his full order this morning. My brother laughed when I told him it wasn’t magic.',
          'Orrin was watching the road the night they came. Talk to him when you get a chance.'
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
        ['I made that gate padlock myself last winter. Whoever broke in cut it cleanly in half without waking me.'],
        ['Our drying tanks run on old steam pipes. If pressure drops while brine cools, I’m stuck chipping crust all night.'],
        ['Unlabeled tanks turned up beside my boiler house after the break-in. I won’t open a valve till I know what’s inside.']
      ],
      afterBench: {
        'q4-ledger': [
          ['Now that I know what’s inside those unmarked tanks, I vented the boiler line safely and finally got some sleep.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you kept these pipes going?',
        say: [          'Nearly thirty years. Every joint on that evaporator tower has my wrench marks on it.',
          'The place is old and creaks in the wind, but keeping it running keeps everyone paid.'
        ]
      },
      {
        id: 'impact',
        ask: 'Why are you taking the break-in so hard?',
        say: [          'That gate lock was my job. They cut right through it and left mystery tanks next to my steam pipe.',
          'One wrong guess while draining an unknown tank could scald everyone in the shed.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-ledger' },
        ask: 'What do you need checked by the tanks?',
        say: [          'Someone scraped the tags off the boiler drums. I need to know what’s inside before I hook up a hose.',
          'No fitter opens a line blind, not after someone cut hardened steel in the middle of the night.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-ledger' },
        ask: 'Did you get the steam line running?',
        say: [          'It’s running fine now. I welded on a thicker double latch too, so nobody cuts through it fast.',
          'Thanks for checking those tanks before anyone got burned.'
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
        ['I was on watch the night the Fifth Guild crossed the flat. I didn’t hear a thing until the gate dropped.'],
        ['People give me sideways looks in the mess hall, like I let those strangers walk right in.'],
        ['Two people walked slowly under something heavy, then disappeared past the cargo truck in the dark.']
      ],
      afterBench: {
        'q5-assay': [
          ['Your lab sheet backed up my report. People stopped whispering when I walk past the dock.']
        ]
      },
      afterClue: {
        clue_tallow_slag: [
          ['That chunk of bismuth is what they were hauling out of the dark. At least I know I wasn’t imagining things.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why did you take the night shift?',
        say: [          'Day shifts give me headaches from the glare off the salt. At night it’s cool, and you can see the stars.',
          'I promised Dario I’d watch out for his crew while they sleep. I pride myself on never missing a check.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the raid change things for you?',
        say: [          'I got written up for missing them on my watch. One more mark and I lose my job and my room.',
          'Worse than that, I keep replaying every shadow on the west flat, wondering what I should’ve done.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-assay' },
        ask: 'What helps prove your watch report?',
        say: [          'I swore our brine stayed clean all night and the metal came from outside the fence.',
          'If you check the raw salt samples from the plant, it’s not just my word against theirs anymore.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-assay' },
        ask: 'Do you still blame yourself for that night?',
        say: [          'A little less now. Tomas pinned your lab sheet beside my report, and Dario tore up the warning.',
          'Next time I see someone crossing the flat at night, I’m ringing the yard bell first.'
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
