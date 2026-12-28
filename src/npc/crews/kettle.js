/**
 * kettle.js — the foundry crews whose iron ledger does not add up (Kettle, unit07). Pure data, no THREE.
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
  'kinds-1': { pos: [22.25, -76.75], look: [0, 76] },
  'names-2': { pos: [72.25, 94.75], look: [0, 76] },
  'change-3': { pos: [-39.75, 33.75], look: [0, 76] },
  'titrate-4': { pos: [47.25, 9.25], look: [0, 76] },
  'hsab-5': { pos: [-48.25, -44.75], look: [0, 76] },
  'names-6': { pos: [-0.75, 94.75], look: [0, 76] },
  'balance-7': { pos: [3.25, -24.25], look: [0, 0] },
  'names-8': { pos: [35.25, 58.75], look: [0, 76] },
  'names-9': { pos: [4.75, 24.75], look: [0, 0] },
  'kinds-10': { pos: [41.25, -40.25], look: [0, 76] },
  'hsab-11': { pos: [-18.75, -73.75], look: [0, 76] },
  'ionic-12': { pos: [-33.25, -6.25], look: [0, 0] },
  'change-13': { pos: [-11.75, 58.75], look: [0, 76] },
  'names-14': { pos: [35.75, 94.75], look: [0, 76] },
  'names-15': { pos: [70.75, 59.75], look: [0, 76] },
  'stoich-16': { pos: [19.75, -0.25], look: [0, 0] },
  'hsab-17': { pos: [-19.25, -44.75], look: [0, 76] },
  'change-18': { pos: [-26.25, 83.25], look: [0, 76] }
});

export const CREW = Object.freeze([
  {
    id: 'kettle-boss', name: 'Magda Rusk', role: 'Furnace boss', model: 'crew-f101',
    bio: 'Locked out of her own foundry for a week while strangers ruined her bricks.',
    helpsWith: ['boss-golem'],
    schedule: [
      { post: 'names-6', act: 'look', for: [20, 30] },
      { post: 'change-18', act: 'idle', for: [15, 25] },
      { post: 'names-14', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['They locked my entire crew outside our own iron foundry for seven freezing nights while running our furnaces past safe heat.'],
        ['Firebricks cracked inside the walls, and regional bosses suspended our operating license until we explain the fake shipping count.'],
        ['Aurelio and Felix barely slept all week. I will not let my crew take the blame for someone else’s forged log.']
      ],
      afterClue: {
        clue_kettle_ledger: [
          ['Forty tons of ore cannot make fifty tons of iron. Your proof handed us back our license and cleared every worker on my floor.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you become furnace boss?',
        say: [          'Started skimming hot slag when my boots were still two sizes too wide. Worked every furnace door in this building before making boss.',
          'My crew sweats through brutal shifts side by side. When you share heat that fierce, nobody walks out on a partner.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the takeover cost your foundry?',
        say: [          'Scorched firebricks cost months of wages to radio, and the forged iron count brought auditors demanding fines we cannot pay.',
          'Three young hands almost packed up for another planet because nobody knew if Kettle would reopen next month.'
        ]
      },
      {
        id: 'help',
        when: { beforeClue: 'clue_kettle_ledger' },
        ask: 'How can I help reopen the foundry?',
        say: [          'Audit officers trust hard arithmetic over tired foremen. Prove what our raw ore can actually yield and expose the forged numbers.',
          'Check every bench here so we shut down the broken machine and reclaim our floor.'
        ]
      },
      {
        id: 'after',
        when: { clue: 'clue_kettle_ledger' },
        ask: 'Are the furnaces yours again?',
        say: [          'Signed back to my crew this morning, fines dropped completely. Toma already started patching the north brick collar.',
          'You saved forty jobs on this ridge. None of us will forget it.'
        ]
      }
    ]
  },
  {
    id: 'kettle-weigh', name: 'Aurelio Benn', role: 'Weighmaster', model: 'town-m007',
    bio: 'Faces fraud charges over fake iron weights stamped onto his honest scale.',
    helpsWith: ['q6-stoich'],
    schedule: [
      { post: 'kinds-1', act: 'idle', for: [20, 30] },
      { post: 'hsab-11', act: 'idleShift', for: [15, 25] },
      { post: 'kinds-10', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I test my iron scale with a standard block every single morning. My weights never lied once until the Fifth Guild forged the log.'],
        ['The main office froze my pension and charged me with skimming ore because the output claimed fifty tons from forty tons in.'],
        ['Felix tore out the real sheet to help save my skin. I owe that young clerk more than words can carry.']
      ],
      afterBench: {
        'q6-stoich': [
          ['Your math proved forty tons of ore cannot produce fifty tons of iron. The main office dropped the fraud charge this morning.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you run the scale house?',
        say: [          'Thirty-two winters. My brass balance beam still gleams because I oil the knife edges every Sunday afternoon.',
          'An honest weighmaster is how miners know they got paid fairly and buyers know they got true weight.'
        ]
      },
      {
        id: 'impact',
        ask: 'What happened when the fake count reached auditors?',
        say: [          'They served me a suspension notice at my front door in front of my neighbors. Thirty years of honesty vanished in one afternoon.',
          'I barely ate all week knowing a false ledger could cost my wife our little house down the slope.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-stoich' },
        ask: 'What proves your scale was never fixed?',
        say: [          'Auditors keep repeating that fifty tons left the spout. They refuse to check how much iron forty tons of ore actually holds.',
          'Calculate the real yield from our ore so the truth stares them right in the face.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-stoich' },
        ask: 'How did your wife take the good news?',
        say: [          'She hung your yield sheet right beside the kitchen clock. My pension is cleared, and Magda gave me my keys back.',
          'Thank you for defending an old man’s good name.'
        ]
      }
    ]
  },
  {
    id: 'kettle-furnace', name: 'Toma Grieg', role: 'Furnace hand', model: 'fire-m134',
    bio: 'Patches scorched firebricks and checks cloudy waste water from the takeover.',
    helpsWith: ['q5-ionic', 'q8-kinds'],
    schedule: [
      { post: 'ionic-12', act: 'idleShift', for: [20, 30] },
      { post: 'change-3', act: 'look', for: [15, 25] },
      { post: 'balance-7', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['They ran our furnaces screaming hot, blistering brick faces that were meant to last five more years.'],
        ['Clear quench water turned cloudy yellow overnight, and my boots smell like spoiled sulfur after every inspection.'],
        ['I need those waste tanks identified before anyone opens a drain valve into the creek.']
      ],
      afterBench: {
        'q5-ionic': [
          ['Spotting which dissolved ions turned the water yellow kept us from dumping bad runoff toward the town well.']
        ],
        'q8-kinds': [
          ['Sorting the furnace reaction logs showed Magda exactly which runs damaged our inner walls.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What keeps you working beside hot iron?',
        say: [          'I grew up watching sparks drift over the foundry roof. Rough work, sure, though it paid for my daughter’s bicycle and teeth braces.',
          'Nils and I bet lunch every week on whose ladle cleans out faster without cracking slag.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild ruin your shift?',
        say: [          'Every cracked brick adds weeks of brutal dusty masonry before iron pours again. Half our repair budget already vanished.',
          'Plus they left mystery chemical runoff bubbling right beside the trough where we wash our gloves.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-ionic' },
        ask: 'What worries you about the yellow water?',
        say: [          'Clear quench water never turns cloudy yellow on its own. I need to know which ions reacted before touching that drain.',
          'Check the water sample so my crew stops working blind beside it.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-ionic' },
        ask: 'Are the troughs safe to clean?',
        say: [          'Cleared the yellow sediment safely into sealed barrels before lunch. Even the foreman smiled for a second.',
          'Thanks for saving my skin from a nasty guess.'
        ]
      }
    ]
  },
  {
    id: 'kettle-loader', name: 'Nils Corran', role: 'Ore loader', model: 'crew-m103',
    bio: 'Shovels ore carts and caught black dust on deliveries that never came from here.',
    helpsWith: ['q3-change'],
    schedule: [
      { post: 'titrate-4', act: 'look', for: [20, 30] },
      { post: 'stoich-16', act: 'idle', for: [15, 25] },
      { post: 'names-9', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Raw ore is mostly oxygen and rock. Nobody who actually shovels carts believes extra iron just springs up inside a furnace.'],
        ['Some carts rolled in coated in fine dark dust during the takeover. My cousin’s cart got impounded for testing.'],
        ['Measuring mass before and after reactions helps prove nobody skimmed ore off my loading ramp.']
      ],
      afterBench: {
        'q3-change': [
          ['Proving mass never appears out of nowhere cleared my loading ramp with the yard boss.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you hauled ore carts?',
        say: [          'Nine years with bad shoulders and good friends. Toma and I keep cold cider hidden in the shade tank for scorching afternoons.',
          'I am saving up to buy a small truck so my cousin and I run our own freight route someday.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the takeover hit your crew?',
        say: [          'Auditors locked down my loading ramp claiming someone swapped ore sacks for gravel mid-shift.',
          'No loading means no tonnage pay. Every stalled week pushes back my truck savings by a month.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-change' },
        ask: 'What helps clear the ore ramp?',
        say: [          'Folk still argue whether burning ore creates extra metal out of thin air.',
          'Measure a sealed reaction\'s mass before and after so nobody blames my shovel for magic math.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-change' },
        ask: 'Is the loading ramp moving again?',
        say: [          'Carts rolling smoothly since dawn. My cousin even got his truck back out of impound.',
          'Glad someone finally checked the scales honestly.'
        ]
      }
    ]
  },
  {
    id: 'kettle-assayer', name: 'Hana Ostrova', role: 'Assayer', model: 'lab-f153',
    bio: 'Locks spare lab notes in a safe after saboteurs altered her ore records.',
    helpsWith: ['q4-balance', 'q9-hsab'],
    schedule: [
      { post: 'names-15', act: 'idle', for: [20, 30] },
      { post: 'names-2', act: 'idleShift', for: [15, 25] },
      { post: 'names-8', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['After the Fifth Guild tampered with my foundry sheets, I bought a steel padlock and hide backup notes every evening.'],
        ['Smelting is like baking bread with molten iron: mess up the ingredient ratio and the whole pour ruins.'],
        ['Our waste tank holds mixed dissolved metals nobody dared separate until we knew which pair drops out cleanly.']
      ],
      afterBench: {
        'q4-balance': [
          ['Balancing every atom on both sides backed up Aurelio’s scale records completely.']
        ],
        'q9-hsab': [
          ['Separating those mixed dissolved metals saved us from scrapping an entire week’s recovery batch.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why are you so protective of your lab notes?',
        say: [          'My lab bench is the only defense a foundry crew has when shipments go crooked. Numbers remember what angry bosses forget.',
          'I trained under Aurelio’s late brother years ago. Keeping these records true honors both of them.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the Fifth Guild do in your lab?',
        say: [          'They ripped open my filing cabinet and scribbled over three months of batch recipes, framing our shift for botched iron.',
          'I spent four straight nights rewriting clean balance sheets from pencil scraps kept inside my apron pocket.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-balance' },
        ask: 'What needs fixing in the furnace recipes?',
        say: [          'Half our posted equations lost their matching counts when the raiders swapped sheets.',
          'Balance the furnace equation honestly so every atom accounts for itself on both sides.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-balance' },
        ask: 'Do your records feel safe again?',
        say: [          'Safe behind iron hinges and backed by your balanced proof. Even auditors nodded quietly when they read them.',
          'Thank you for caring about the small careful work.'
        ]
      }
    ]
  },
  {
    id: 'kettle-clerk', name: 'Felix Ambry', role: 'Night clerk', model: 'town-m009',
    bio: 'Tore the real weight sheet out of his ledger to save Aurelio’s career.',
    helpsWith: ['q2-names'],
    schedule: [
      { post: 'hsab-5', act: 'idleShift', for: [40, 60] },
      { post: 'hsab-17', act: 'look', for: [15, 25] },
      { post: 'change-13', act: 'idle', for: [20, 30] }
    ],
    task: 'kettle-page',
    talk: {
      default: [
        ['I tossed the true weight page out the window before they grabbed my ledger. Hands shook so badly I dropped my pen twice.'],
        ['Crate stencils across the yard got smeared in soot, leaving loaders guessing at chemical formulas.'],
        ['Aurelio trained me when nobody else would hire a stammering kid. No way was I letting him take the fall.']
      ],
      afterBench: {
        'q2-names': [
          ['Matching every stenciled formula back to its proper name saved my desk from a week of shipping mix-ups.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why did you risk grabbing that page?',
        say: [          'Aurelio slipped me half his sandwich my first month when my paycheck got delayed. He treats every rookie like family.',
          'When hooded folk demanded my logbook, ripping out the true figures felt like the only decent thing left to do.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the takeover affect you?',
        say: [          'I barely slept three hours a night since. Every knock on the clerk door makes my pulse leap straight into my throat.',
          'Plus my own shipping shipping lists turned unusable after someone painted over half our crate labels.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-names' },
        ask: 'How can I help sort out your shipping yard?',
        say: [          'Drivers refuse to move crates stamped with bare formulas nobody in the cab recognizes.',
          'Match the stenciled formulas to their real names so deliveries stop piling up by the scale house.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-names' },
        ask: 'Are you sleeping any easier now?',
        say: [          'Actually nodded off on the porch chair for an hour this afternoon. Aurelio brought me warm rolls to say thanks.',
          'You made this yard feel like ours again.'
        ]
      }
    ]
  }
]);

/** The side task: no XP and nothing gated; the reward is the thanks and a note on the Case Board. */
export const TASKS = Object.freeze({
  'kettle-page': {
    id: 'kettle-page',
    worldId: 'unit07',
    giver: 'kettle-clerk',
    item: { label: 'Torn Log Page', kind: 'paper', pos: [0.25, 4.75] },
    ask: [
      'Before they took my logbook, I tore out the page with the real iron weights and tossed it out the window.',
      'It should still be lying out in the yard near the roads. Could you grab it for me?'
    ],
    remind: [
      'Look near the middle of the foundry yard for a crumpled logbook page with my handwriting.'
    ],
    thanks: [
      'Here are my real weight numbers, with someone else\'s fake higher number scribbled right over the top.',
      'I need to show this to the weighmaster immediately.'
    ],
    note: {
      title: 'Kettle · Night Clerk\'s Page',
      speaker: 'Felix Ambry',
      text: 'A torn logbook page showing the foundry\'s real iron weights crossed out and replaced with a much larger fake number.'
    }
  }
});
