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
        ['If these towers fall, three marsh towns lose weather alerts and medical the office overnight.'],
        ['Acid runoff upstream is corroding straight through our copper and steel legs while regional bosses delay repair crews.'],
        ['Late at night I still catch coded chatter in the static coming downriver from their ore-washing tanks.']
      ],
      afterClue: {
        clue_verdigris_leach: [
          ['Strong acid waste from washing rare metal ore. Stopping that flow saved our masts and three towns’ only lifeline.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Who depends on this radio fort?',
        say: [          'Three fishing villages beyond the reed belt. Last flood season, my radio call got boats out an hour before the stone wall broke.',
          'My grandmother still lives in the furthest town. Hearing her check in every Sunday evening keeps me wide awake on night shift.'
        ]
      },
      {
        id: 'impact',
        ask: 'How badly is the acid hurting the fort?',
        say: [          'One tower base already thinned by a third. Matthias climbs up trembling whenever wind pushes against those corroded bolts.',
          'Meanwhile Kofi fights to keep clean drinking water flowing because runoff crept within yards of our intake.'
        ]
      },
      {
        id: 'help',
        when: { beforeClue: 'clue_verdigris_leach' },
        ask: 'How do we stop the runoff corroding your masts?',
        say: [          'We cannot neutralize blind when acid concentrations swing wildly every tide.',
          'Measure the marsh runoff across the benches so we neutralize their tanks and save these towers before storm season.'
        ]
      },
      {
        id: 'after',
        when: { clue: 'clue_verdigris_leach' },
        ask: 'Are the radio towers safe now?',
        say: [          'Clear signal all the way to my grandmother’s village this morning. She laughed when I told her we held the fort.',
          'Thank you for keeping our voices alive across the marsh.'
        ]
      }
    ]
  },
  {
    id: 'verdigris-intake', name: 'Kofi Mensah', role: 'Intake engineer', model: 'crew-m108',
    bio: 'Guards the drinking water tank supplying the fort and his two young kids.',
    helpsWith: ['q2-scale', 'q7-buffer'],
    schedule: [
      { post: 'capacity-1', act: 'idle', for: [20, 30] },
      { post: 'salts-16', act: 'idleShift', for: [15, 25] },
      { post: 'buffer-10', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['My two kids drink from the water tank supplied by that intake pipe. Reeds right beside it turned yellow last week.'],
        ['Clear marsh water hides dangerous acid easily. I stopped trusting my eyes and measure every single sample vial on the meter.'],
        ['If I cannot build a mix that holds steady against sudden splashes, we ration bottled water by tomorrow night.']
      ],
      afterBench: {
        'q2-scale': [
          ['Seeing how sharply acidity jumps on the scale keeps me ahead of every tide change.']
        ],
        'q7-buffer': [
          ['That steady buffer mix held clean through last night’s runoff surge. My kids brushed their teeth from the tap safely.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Do your children live here at the fort?',
        say: [          'In the quarters block behind the water tank. Their mother passed two summers ago, so I took this steady fort post to keep them close.',
          'Delphine lets them watch the aurora from the radio loft when homework finishes early.'
        ]
      },
      {
        id: 'impact',
        ask: 'How close did the acid get to your drinking pipe?',
        say: [          'Six paces away at high tide. I threw sandbags across the ditch myself in pouring rain until my sleeves dissolved ragged.',
          'Nobody should lie awake wondering if their children’s morning cup of water will burn them.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q7-buffer' },
        ask: 'What protects the drinking tank right now?',
        say: [          'Even a small splash upstream throws our water balance wildly acidic. We need a mix that absorbs shocks without collapsing.',
          'Build a steady buffer mix so our water tank stays safe overnight.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q7-buffer' },
        ask: 'How is the water tank reading today?',
        say: [          'Rock steady all morning even after light rain washed the bank. I finally slept six straight hours.',
          'Thank you for protecting my kids along with the fort.'
        ]
      }
    ]
  },
  {
    id: 'verdigris-medic', name: 'Rhea Lund', role: 'Fort medic', model: 'medic-f154',
    bio: 'Treats acid-burned guards while running low on clean rinse water.',
    helpsWith: ['q5-salts', 'q9-titrate'],
    schedule: [
      { post: 'structure-4', act: 'idleShift', for: [20, 30] },
      { post: 'structure-14', act: 'look', for: [15, 25] },
      { post: 'salts-7', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Acid burns before skin feels pain. Two guards waded past a broken board this week and spent all night screaming in rinse tubs.'],
        ['Every doorway keeps clean rinse jugs now, though I cannot waste half our supply on mystery neutralized tanks.'],
        ['Even after neutralizing waste, I need real proof it is safe before letting guards touch it barehanded.']
      ],
      afterBench: {
        'q5-salts': [
          ['Testing whether neutralized waste truly stayed safe kept another guard out of my sickbay this week.']
        ],
        'q9-titrate': [
          ['Measuring the unknown acid carefully let me label every barrel honestly for the cleanup crew.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you served as fort medic?',
        say: [          'Five rainy seasons. Most days used to mean sprained ankles and marsh fever.',
          'Tobiah brings wildflowers for my windowsill when the reeds bloom. Good crew deserves safer footing than this.'
        ]
      },
      {
        id: 'impact',
        ask: 'How hard has the acid spill hit your clinic?',
        say: [          'Burn salve runs low, clean gauze runs low, and Sigurd brought in a corroded rubber glove that frightened the whole mess hall.',
          'Seeing healthy workers blister because someone dumped ore waste upstream makes me furious.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-salts' },
        ask: 'Why are neutralized tanks still worrying you?',
        say: [          'Crews assume mixing acid and base always yields harmless plain water. One bad guess sends someone straight back onto my cot.',
          'Test the neutralized salts so I know what is genuinely safe to handle.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-salts' },
        ask: 'Is the sickbay quieter now?',
        say: [          'Empty cots all afternoon, first time in a fortnight. Both guards are healing well with dry bandages.',
          'Appreciate you checking before trusting a label.'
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
        ['Green rust climbs higher up my copper anchor cables every shift. Fumes burn my throat sixty feet above the deck.'],
        ['Two drums with matching acid labels corroded steel at completely different speeds. Nobody climbs safe with numbers like that.'],
        ['I promised Delphine I would keep her towers standing until winter passes, fumes or no fumes.']
      ],
      afterBench: {
        'q3-weak': [
          ['Explaining why two tanks corrode steel differently stopped us from misjudging the corrosion rate on tower three.']
        ],
        'q8-capacity': [
          ['Measuring how much acid the water mix can absorb told me how long my bolts stay protected during heavy rain.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What keeps you climbing in acid fumes?',
        say: [          'I grew up climbing sailboat masts in salt wind. Heights never bothered me, though green fog stinging your eyes tests patience.',
          'Keeping the towns connected feels worth every ache in my forearms.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the runoff do to your cables?',
        say: [          'Replaced four rusted guy-wire cable hooks in ten days. One snapped loose while I hung from the harness, nearly tossing me into the muck.',
          'Whoever dumped raw acid waste upstream never had to tighten a rotting bolt above a cliff.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-weak' },
        ask: 'Why are matching tanks corroding metal unequally?',
        say: [          'One tank leaves my wrench shiny while the other pits steel black in minutes, even though both read the same amount.',
          'Check weak versus strong acid behavior so we prioritize which tower anchor gets swapped first.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-weak' },
        ask: 'Are the anchor bolts holding safe?',
        say: [          'Swapped the worst bolts out before dusk and coated every joint thick. Tower three barely swayed in tonight’s gust.',
          'Thanks for keeping me attached to solid steel.'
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
        ['My grandfather taught me every dry ridge through this marsh. Now the acid burns half the reeds and drives every fish belly up.'],
        ['Upstream their ore-washing lights burn bright all night while guards chase local families off our own trails.'],
        ['Knowing what that green runoff actually does to water is how we prove what they poisoned here.']
      ],
      afterBench: {
        'q1-handover': [
          ['Seeing how the runoff transfers protons explained why the marsh pools shifted so quickly downstream.']
        ],
        'q4-structure': [
          ['Comparing acid structures showed Kofi which upstream runoff hits the reeds hardest.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Has your family always lived in Verdigris?',
        say: [          'Four generations poling boats through clear reed channels. We used to net silver fish straight behind the old stone bridge.',
          'Nothing feels quieter than dawn mist out here before the acid drums started rolling down the track.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did you lose when the runoff arrived?',
        say: [          'My whole guiding trade dried up overnight, and the quiet pools went silent. No frogs singing at dusk feels eerie.',
          'I still guide Rhea and Kofi across the dry mounds because I refuse to surrender the marsh to carelessness.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-handover' },
        ask: 'Where does the green runoff hit first?',
        say: [          'Right past the willow bend where clean channels meet the culvert. Testing what it actually changes in water gives council real evidence.',
          'Run the proton-transfer check so we stop arguing with town clerks over color alone.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-handover' },
        ask: 'Think the marsh can recover?',
        say: [          'Marshes are stubborn if you give them half a chance. Stop the dumping and reeds sprout back green inside two summers.',
          'Appreciate you listening to an old guide.'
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
        ['Heavy chemical carts groan along the marsh stone wall every night. One dropped barrel corroded straight through rubber gloves.'],
        ['I stood watch through cold drizzle wishing we could safely neutralize the spilled acid pool right by our gate.'],
        ['The fence keeps strangers outside, though nobody can fence off fumes creeping beneath the plank walk.']
      ],
      afterBench: {
        'q6-titrate': [
          ['Tracking the full curve showed us how to neutralize the gate spill cleanly without overshooting into harsh base.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you guarded this fort wall?',
        say: [          'Seven years since retiring off river patrol. My knee hates damp mornings, yet Delphine and Kofi make good company.',
          'I make sure the night lantern stays lit so Tobiah spots the boardwalk coming home late.'
        ]
      },
      {
        id: 'impact',
        ask: 'What bothered you most about that spilled barrel?',
        say: [          'They saw it crack open beside our gate and drove away faster instead of throwing chalk or a warning rag.',
          'If Kofi’s youngest boy had wandered down chasing frogs, that puddle would have ruined his feet.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-titrate' },
        ask: 'What stops us from dumping base straight on the spill?',
        say: [          'Too little leaves acid biting our boots; too much burns nearly as hard going the other way.',
          'Follow the neutralization curve so we treat the tank safely on the first pass.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-titrate' },
        ask: 'Is the fort gate safe to walk past now?',
        say: [          'Cleaned dry and double-checked. Even Kofi’s kids hopped safely past the gate post this afternoon.',
          'Good knowing you care who walks behind our wall.'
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
      'Last night a barrel fell off a cart on the middle marsh road, and the Fifth Guild crew dropped a work glove.',
      'Could you bring it in carefully? Make sure you do not touch whatever leaked inside it.'
    ],
    remind: [
      'Look near the middle of the marsh beside the road for a dropped work glove.'
    ],
    thanks: [
      'Thick rubber, corroded straight through at the fingertips. Whatever acid was in those barrels is seriously harsh.',
      'I will pass this straight to the fort medic.'
    ],
    note: {
      title: 'Verdigris · Sentry Report',
      speaker: 'Sigurd Vale',
      text: 'A thick rubber work glove dropped by the barrel crew, corroded right through at the fingertips by strong acid.'
    }
  }
});
