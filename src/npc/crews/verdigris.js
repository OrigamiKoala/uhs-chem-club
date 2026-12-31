/**
 * verdigris.js — the people of the radio fort in the acid marsh (Verdigris, unit09). Pure data, no THREE.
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
  'capacity-1': { pos: [-41.25, -56.25], look: [63, 42] },
  'scale-2': { pos: [86.75, 70.25], look: [63, 42] },
  'weak-3': { pos: [10.25, 19.75], look: [0, 0] },
  'structure-4': { pos: [-58.25, 30.25], look: [63, 42] },
  'titrate-5': { pos: [22.75, -42.25], look: [63, 42] },
  'scale-6': { pos: [48.75, 45.25], look: [63, 42] },
  'salts-7': { pos: [-37.25, -14.25], look: [0, 0] },
  'handover-8': { pos: [12.25, 53.75], look: [63, 42] },
  'titrate-9': { pos: [-7.25, -28.25], look: [0, 0] },
  'buffer-10': { pos: [-11.25, -68.25], look: [63, 42] },
  'scale-11': { pos: [80.75, 39.25], look: [63, 42] },
  'titrate-12': { pos: [13.75, -7.25], look: [0, 0] },
  'scale-13': { pos: [59.25, 70.25], look: [63, 42] },
  'structure-14': { pos: [-54.25, 5.25], look: [63, 42] },
  'weak-15': { pos: [-13.75, -4.75], look: [0, 0] },
  'salts-16': { pos: [-20.25, -46.75], look: [63, 42] },
  'scale-17': { pos: [44.75, 24.25], look: [63, 42] },
  'buffer-18': { pos: [1.75, -46.75], look: [63, 42] }
});

export const CREW = Object.freeze([
  {
    id: 'verdigris-radio', name: 'Delphine Aske', role: 'Radio operator', model: 'pilot-f168',
    bio: 'Keeps three marsh towns linked by radio while acid corrodes her tower legs.',
    helpsWith: ['boss-leach'],
    schedule: [
      { post: 'scale-6', act: 'look', for: [20, 30] },
      { post: 'scale-17', act: 'idle', for: [15, 25] },
      { post: 'scale-13', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['If these towers fall, three marsh towns lose weather alerts and medical calls overnight.'],
        ['Acid runoff upstream is eating through our steel and copper legs while the bosses stall repair crews.'],
        ['Late at night I still catch coded chatter in the static from downriver near their ore tanks.']
      ],
      afterClue: {
        clue_verdigris_leach: [
          ['Strong acid waste from washing ore. Stopping that flow saved our towers and three towns’ only lifeline.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Who depends on this radio fort?',
        say: [          'Three fishing villages past the reeds. Last flood season, my radio call got boats out an hour before the wall broke.',
          'My grandma still lives in the farthest town. Hearing her check in every Sunday keeps me awake on night shift.'
        ]
      },
      {
        id: 'impact',
        ask: 'How badly is the acid hurting the fort?',
        say: [          'One tower leg already thinned by a third. Matthias climbs up nervous whenever wind shakes those rusted bolts.',
          'Meanwhile Kofi’s fighting to keep drinking water safe because runoff crept close to our intake.'
        ]
      },
      {
        id: 'help',
        when: { beforeClue: 'clue_verdigris_leach' },
        ask: 'How do we stop the runoff corroding your masts?',
        say: [          'We can’t dump neutralizer blind when acid strength swings every tide.',
          'Test the marsh runoff so we can treat their tanks and save these towers before storm season.'
        ]
      },
      {
        id: 'after',
        when: { clue: 'clue_verdigris_leach' },
        ask: 'Are the radio towers safe now?',
        say: [          'We’ve got a clear signal all the way to my grandma’s village this morning. She laughed when I told her we held the fort.',
          'Thanks for keeping our voices on the air across the marsh.'
        ]
      }
    ]
  },
  {
    id: 'verdigris-intake', name: 'Kofi Mensah', role: 'Intake engineer', model: 'crew-m108',
    bio: 'Guards the drinking water tank supplying the fort and his two young kids.',
    helpsWith: ['q2-scale', 'q7-buffer', 'q11-solids'],
    schedule: [
      { post: 'capacity-1', act: 'idle', for: [20, 30] },
      { post: 'salts-16', act: 'idleShift', for: [15, 25] },
      { post: 'buffer-10', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['My two kids drink from the tank fed by that intake pipe. The reeds beside it turned yellow last week.'],
        ['Clear water hides acid easily. I stopped trusting my eyes and check every sample on the meter.'],
        ['If I can’t make a mix that holds steady against sudden splashes, we’re rationing bottled water by tomorrow night.']
      ],
      afterBench: {
        'q2-scale': [
          ['Seeing how fast acidity jumps on the scale helps me stay ahead of every tide change.']
        ],
        'q7-buffer': [
          ['That steady mix held up through last night’s surge. My kids brushed their teeth from the tap safely.']
        ],
        'q11-solids': [
          ['Now I know what’s growing in a pipe before I put anything on it. It saves a lot of pipe.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Do your children live here at the fort?',
        say: [          'In the quarters block behind the water tank. Their mom passed two summers ago, so I took this post to keep them close.',
          'Delphine lets them watch the aurora from the radio loft when homework’s done.'
        ]
      },
      {
        id: 'impact',
        ask: 'How close did the acid get to your drinking pipe?',
        say: [          'Six paces away at high tide. I threw sandbags across the ditch in pouring rain until my sleeves fell apart.',
          'Nobody should lie awake wondering if their kids’ morning water will burn them.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q7-buffer' },
        ask: 'What protects the drinking tank right now?',
        say: [          'Even a little splash upstream swings our water way too acidic. We need a mix that can take a splash.',
          'Set up a steady mix so our drinking tank stays safe overnight.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q7-buffer' },
        ask: 'How is the water tank reading today?',
        say: [          'It’s held steady all morning even after rain washed the bank. I finally slept six hours straight.',
          'Thanks for looking out for my kids too.'
        ]
      }
    ]
  },
  {
    id: 'verdigris-medic', name: 'Rhea Lund', role: 'Fort medic', model: 'medic-f154',
    bio: 'Treats acid-burned guards while running low on clean rinse water.',
    helpsWith: ['q5-salts', 'q9-titrate', 'q10-polyprotic'],
    schedule: [
      { post: 'structure-4', act: 'idleShift', for: [20, 30] },
      { post: 'structure-14', act: 'look', for: [15, 25] },
      { post: 'salts-7', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Acid burns before your skin feels it. Two guards waded past a broken board and spent all night in rinse tubs.'],
        ['Every doorway has clean rinse jugs now, though I can’t waste half our supply on tanks that weren’t tested.'],
        ['Even after someone treats waste, I need proof it’s safe before letting guards touch it barehanded.']
      ],
      afterBench: {
        'q5-salts': [
          ['Checking whether treated waste was really safe kept another guard out of my clinic this week.']
        ],
        'q9-titrate': [
          ['Testing that unknown acid let me label every barrel accurately for the cleanup crew.']
        ],
        'q10-polyprotic': [
          ['Every drum has a label again, in my own writing. The eye rinse is back to the right pH.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you served as fort medic?',
        say: [          'Five rainy seasons. Most days used to mean sprained ankles and marsh fever.',
          'Tobiah brings wildflowers for my windowsill when the reeds bloom. This crew deserves safer footing.'
        ]
      },
      {
        id: 'impact',
        ask: 'How hard has the acid spill hit your clinic?',
        say: [          'Burn salve and clean gauze are running low, and Sigurd brought in an eaten-through glove that scared the whole mess hall.',
          'Watching healthy workers blister because someone dumped ore waste upstream makes me furious.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-salts' },
        ask: 'Why are neutralized tanks still worrying you?',
        say: [          'Crews assume mixing acid and base always leaves harmless water. One wrong guess puts someone back on my cot.',
          'Test the treated mixes so I know what’s actually safe to handle.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-salts' },
        ask: 'Is the sickbay quieter now?',
        say: [          'We’ve had empty cots all afternoon, for the first time in two weeks. Both guards are healing up with dry bandages.',
          'Thanks for checking before trusting a label.'
        ]
      }
    ]
  },
  {
    id: 'verdigris-rigger', name: 'Matthias Kern', role: 'Mast rigger', model: 'crew-m103',
    bio: 'Climbs swaying radio towers above stinging fumes to hold them upright.',
    helpsWith: ['q3-weak', 'q8-capacity'],
    schedule: [
      { post: 'titrate-12', act: 'look', for: [20, 30] },
      { post: 'weak-3', act: 'idle', for: [15, 25] },
      { post: 'weak-15', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Green rust climbs higher on my anchor cables every shift. Fumes sting my throat sixty feet up.'],
        ['Two drums with the same acid label ate through steel at totally different speeds. Nobody climbs safe with numbers like that.'],
        ['I promised Delphine I’d keep her towers standing till winter passes, fumes or not.']
      ],
      afterBench: {
        'q3-weak': [
          ['Now we know why those two tanks ate steel so differently. We caught tower three in time.']
        ],
        'q8-capacity': [
          ['Knowing how much acid that mix can handle told me how long my bolts last in heavy rain.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What keeps you climbing in acid fumes?',
        say: [          'I grew up climbing sailboat masts in salt wind. Heights never bugged me, though green fog in your eyes tries your patience.',
          'Keeping those towns connected is worth the ache in my forearms.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the runoff do to your cables?',
        say: [          'I replaced four rusted cable hooks in ten days. One snapped while I was on the harness and nearly threw me in the muck.',
          'Whoever dumped acid upstream never had to tighten a rotting bolt sixty feet up.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-weak' },
        ask: 'Why are matching tanks corroding metal unequally?',
        say: [          'One tank leaves my wrench shiny while the other pits steel black in minutes, though both labels look the same.',
          'Check which one’s stronger so we swap the worst tower anchor first.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-weak' },
        ask: 'Are the anchor bolts holding safe?',
        say: [          'I swapped the worst bolts before dusk and coated every joint thick. Tower three barely budged in the wind tonight.',
          'Thanks for keeping me bolted to good steel.'
        ]
      }
    ]
  },
  {
    id: 'verdigris-guide', name: 'Tobiah Reed', role: 'Marsh guide', model: 'hand-m112',
    bio: 'Watched fish and frogs vanish from pools his family fished for generations.',
    helpsWith: ['q1-handover', 'q4-structure'],
    schedule: [
      { post: 'titrate-5', act: 'idle', for: [20, 30] },
      { post: 'buffer-18', act: 'idleShift', for: [15, 25] },
      { post: 'titrate-9', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['My granddad taught me every dry ridge through this marsh. Now the acid burns half the reeds and kills the fish.'],
        ['Upstream their lights burn all night while guards chase local families off our own trails.'],
        ['Finding out what that green runoff really does to the water is how we prove what they ruined here.']
      ],
      afterBench: {
        'q1-handover': [
          ['Now we know why that runoff flipped the marsh water so fast downstream.']
        ],
        'q4-structure': [
          ['Your acid test showed Kofi which upstream pipe hits the reeds hardest.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Has your family always lived in Verdigris?',
        say: [          'Four generations poling boats through clear channels. We used to net silver fish right behind the old stone bridge.',
          'Nothing beats dawn mist out here before those acid drums started rolling down the track.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did you lose when the runoff arrived?',
        say: [          'My whole guiding trade dried up overnight, and the pools went dead. Hearing no frogs at dusk feels eerie.',
          'I still guide Rhea and Kofi across the dry mounds because I won’t give up this marsh.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-handover' },
        ask: 'Where does the green runoff hit first?',
        say: [          'Right past the willow bend where clean channels meet the culvert. Testing the water gives the council proof they can’t brush off.',
          'Check what that green runoff is doing so we stop arguing over color alone.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-handover' },
        ask: 'Think the marsh can recover?',
        say: [          'Marshes are stubborn if you give them a chance. Stop the dumping and reeds grow back green in two summers.',
          'Thanks for listening to an old guide.'
        ]
      }
    ]
  },
  {
    id: 'verdigris-sentry', name: 'Sigurd Vale', role: 'Fort sentry', model: 'watch-m171',
    bio: 'Watches barrel carts roll past at night after finding an acid-corroded glove.',
    helpsWith: ['q6-titrate'],
    schedule: [
      { post: 'handover-8', act: 'idleShift', for: [40, 60] },
      { post: 'scale-11', act: 'look', for: [15, 25] },
      { post: 'scale-2', act: 'idle', for: [20, 30] }
    ],
    task: 'verdigris-glove',
    talk: {
      default: [
        ['Heavy carts groan along the marsh wall every night. One dropped barrel ate right through rubber gloves.'],
        ['I stood watch in cold drizzle wishing we could clean up the acid spill by our gate safely.'],
        ['The fence keeps strangers out, but nobody can fence off fumes drifting under the planks.']
      ],
      afterBench: {
        'q6-titrate': [
          ['Your numbers showed us how to clean up the gate spill without swinging it too far the other way.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you guarded this fort wall?',
        say: [          'Seven years since I retired off river patrol. My knee hates damp mornings, but Delphine and Kofi are good company.',
          'I keep the night lantern lit so Tobiah spots the boardwalk coming home late.'
        ]
      },
      {
        id: 'impact',
        ask: 'What bothered you most about that spilled barrel?',
        say: [          'They saw it crack open beside our gate and drove off faster without leaving chalk or a warning rag.',
          'If Kofi’s youngest had wandered down chasing frogs, that puddle would’ve ruined his feet.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-titrate' },
        ask: 'What stops us from dumping base straight on the spill?',
        say: [          'Too little leaves acid eating our boots; too much burns almost as bad the other way.',
          'Check how much to add so we treat that tank safely the first time.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-titrate' },
        ask: 'Is the fort gate safe to walk past now?',
        say: [          'It’s clean and double-checked. Even Kofi’s kids hopped right past the gate post this afternoon.',
          'It’s good knowing you care who walks behind our wall.'
        ]
      }
    ]
  }
]);

/** The side task: no XP and nothing gated; the reward is the thanks and a note on the Case Board. */
export const TASKS = Object.freeze({
  'verdigris-glove': {
    id: 'verdigris-glove',
    worldId: 'unit09',
    giver: 'verdigris-sentry',
    item: { label: 'Corroded Work Glove', kind: 'glove', pos: [1.25, -4.75] },
    ask: [
      'Last night a barrel fell off a cart on the middle marsh road, and the crew dropped a glove.',
      'Could you bring it in carefully? Don’t touch whatever leaked inside it.'
    ],
    remind: [
      'Look near the middle of the marsh beside the road for a dropped work glove.'
    ],
    thanks: [
      'Thick rubber, eaten right through at the fingertips. Whatever acid was in those barrels is brutal.',
      'I’ll take this straight to the fort medic.'
    ],
    note: {
      title: 'Verdigris · Sentry Report',
      speaker: 'Sigurd Vale',
      text: 'A thick rubber work glove dropped by the barrel crew, corroded right through at the fingertips by strong acid.'
    }
  }
});
