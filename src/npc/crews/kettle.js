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
  'names-15': { pos: [61.75, 63.25], look: [0, 76] },
  'stoich-16': { pos: [19.75, -0.25], look: [0, 0] },
  'hsab-17': { pos: [-19.25, -44.75], look: [0, 76] },
  'change-18': { pos: [-26.25, 83.25], look: [0, 76] }
});

export const CREW = Object.freeze([
  {
    id: 'kettle-boss', name: 'Magda Rusk', role: 'Furnace boss', model: 'crew-f101',
    bio: 'Locked out of her own foundry for a week while strangers ruined her bricks.',
    helpsWith: ['q12-predict', 'q15-metals', 'boss-golem'],
    schedule: [
      { post: 'names-6', act: 'look', for: [20, 30] },
      { post: 'change-18', act: 'idle', for: [15, 25] },
      { post: 'names-14', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['They locked my whole crew outside our foundry for seven freezing nights while running the furnaces way too hot.'],
        ['The firebricks cracked inside, and the regional bosses pulled our license until we explain the fake shipping count.'],
        ['Aurelio and Felix barely slept all week. I won’t let my crew take the fall for someone else’s forged log.']
      ],
      afterBench: {
        'q15-metals': [
          ['Every scrap bin has a card on it now that says what puts it out. Water’s only on two of them.']
        ],
        'q12-predict': [
          ['We emptied every drum in the order you gave us, and nobody got hurt.']
        ]
      },
      afterClue: {
        clue_kettle_ledger: [
          ['Forty tons of ore can’t make fifty tons of iron. Your report got our license back and cleared everyone on my floor.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you become furnace boss?',
        say: [          'I started skimming slag when my boots were two sizes too big. I worked every furnace door here before making boss.',
          'My crew sweats through brutal shifts together. When you share heat like that, nobody walks out on a partner.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the takeover cost your foundry?',
        say: [          'Cracked firebricks cost months of wages to replace, and the fake count brought fines we can’t pay.',
          'Three younger hands almost moved away because nobody knew if Kettle would reopen next month.'
        ]
      },
      {
        id: 'help',
        when: { beforeClue: 'clue_kettle_ledger' },
        ask: 'How can I help reopen the foundry?',
        say: [          'The auditors trust hard numbers more than tired foremen. Show what our ore can really make and expose the fake log.',
          'Help us prove it so we can shut down that mess and get our floor back.'
        ]
      },
      {
        id: 'after',
        when: { clue: 'clue_kettle_ledger' },
        ask: 'Are the furnaces yours again?',
        say: [          'They signed it back to us this morning, and the fines are gone. Toma already started patching the north brick wall.',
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
        ['I test my scale with a standard block every morning. My weights never lied once until the Fifth Guild forged the log.'],
        ['The main office froze my pension and accused me of skimming ore because the sheet said fifty tons out from forty in.'],
        ['Felix tore out the real sheet to help save me. I owe that kid more than I can say.']
      ],
      afterBench: {
        'q6-stoich': [
          ['Your math proved forty tons of ore can’t make fifty tons of iron. The main office dropped the charge this morning.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you run the scale house?',
        say: [          'Thirty-two winters. My brass beam still shines because I oil the edges every Sunday afternoon.',
          'An accurate scale is how miners know they got paid fairly and buyers know they got true weight.'
        ]
      },
      {
        id: 'impact',
        ask: 'What happened when the fake count reached auditors?',
        say: [          'They handed me a suspension notice at my front door in front of the neighbors. Thirty years vanished in one afternoon.',
          'I barely ate all week worried a fake ledger would cost my wife our little house.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-stoich' },
        ask: 'What proves your scale was never fixed?',
        say: [          'Auditors keep saying fifty tons came out. They won’t check how much iron forty tons of ore even holds.',
          'Work out what our ore can really make so they can’t ignore it.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-stoich' },
        ask: 'How did your wife take the good news?',
        say: [          'She hung your sheet right next to the kitchen clock. My pension’s safe, and Magda gave me my keys back.',
          'Thank you for sticking up for my name.'
        ]
      }
    ]
  },
  {
    id: 'kettle-furnace', name: 'Toma Grieg', role: 'Furnace hand', model: 'fire-m134',
    bio: 'Patches scorched firebricks and checks cloudy waste water from the takeover.',
    helpsWith: ['q5-ionic', 'q8-kinds', 'q11-leftover'],
    schedule: [
      { post: 'ionic-12', act: 'idleShift', for: [20, 30] },
      { post: 'change-3', act: 'look', for: [15, 25] },
      { post: 'balance-7', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['They ran our furnaces way too hot, blistering brick faces that should’ve lasted five more years.'],
        ['The clear rinse water turned cloudy yellow overnight, and my boots smell like rotten eggs after every check.'],
        ['We need to know what’s in those waste tanks before anyone drains them toward the creek.']
      ],
      afterBench: {
        'q5-ionic': [
          ['Finding out what turned the water yellow kept us from dumping bad runoff toward the town well.']
        ],
        'q8-kinds': [
          ['Sorting those old logs showed Magda which runs cracked our inside walls.']
        ],
        'q11-leftover': [
          ['You showed me the rinse water still had copper in it. We treated it again, and now it’s fit for the stream.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What keeps you working beside hot iron?',
        say: [          'I grew up watching sparks drift over the roof. Rough work, sure, but it paid for my daughter’s bike and braces.',
          'Nils and I bet lunch every week on whose ladle cleans out faster.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild ruin your shift?',
        say: [          'Every cracked brick means weeks of dusty masonry before we pour iron again. Half our repair budget is gone.',
          'And they left mystery runoff bubbling right next to the trough where we wash our gloves.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-ionic' },
        ask: 'What worries you about the yellow water?',
        say: [          'Clear water doesn’t turn cloudy yellow on its own. I need to know what mixed in there before touching that drain.',
          'Check that sample so my crew isn’t working blind beside it.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-ionic' },
        ask: 'Are the troughs safe to clean?',
        say: [          'We sealed the yellow sludge into safe barrels before lunch. Even the boss cracked a smile.',
          'Thanks for keeping me from making a nasty guess.'
        ]
      }
    ]
  },
  {
    id: 'kettle-loader', name: 'Nils Corran', role: 'Ore loader', model: 'crew-m103',
    bio: 'Shovels ore carts and caught black dust on deliveries that never came from here.',
    helpsWith: ['q3-change', 'q10-formula', 'q13-colors'],
    schedule: [
      { post: 'titrate-4', act: 'look', for: [20, 30] },
      { post: 'stoich-16', act: 'idle', for: [15, 25] },
      { post: 'names-9', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Raw ore is mostly rock and oxygen. Nobody who shovels carts thinks extra iron just pops up in a furnace.'],
        ['Some carts came in coated in black dust during the takeover. My cousin’s truck got impounded for testing.'],
        ['Weighing things before and after helps prove nobody stole ore off my loading ramp.']
      ],
      afterBench: {
        'q3-change': [
          ['Proving mass doesn’t come out of nowhere got my loading ramp cleared with the yard boss.']
        ],
        'q10-formula': [
          ['So the black dust is a different iron oxide from our red ore. Somebody else’s ore was riding in our carts.']
        ],
        'q13-colors': [
          ['I hold a pinch of every unmarked sack in a flame before it goes on a cart. My cousin does the watching.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you hauled ore carts?',
        say: [          'Nine years with sore shoulders and good friends. Toma and I stash cold cider in the shade tank for hot afternoons.',
          'I’m saving up for a small truck so my cousin and I can run our own hauling route.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the takeover hit your crew?',
        say: [          'Auditors locked down my ramp saying someone swapped ore sacks for gravel mid-shift.',
          'No loading means no pay. Every stalled week pushes my truck savings back another month.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-change' },
        ask: 'What helps clear the ore ramp?',
        say: [          'People still argue over whether burning ore makes extra metal out of thin air.',
          'Weigh a sealed test before and after so nobody blames my shovel for fake math.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-change' },
        ask: 'Is the loading ramp moving again?',
        say: [          'Carts have been rolling since dawn. My cousin even got his truck out of impound.',
          'I’m glad someone finally checked the scales.'
        ]
      }
    ]
  },
  {
    id: 'kettle-assayer', name: 'Hana Ostrova', role: 'Lab tester', model: 'lab-f153',
    bio: 'Locks spare lab notes in a safe after someone altered her ore records.',
    helpsWith: ['q4-balance', 'q9-hsab', 'q14-tests'],
    schedule: [
      { post: 'names-15', act: 'idle', for: [20, 30] },
      { post: 'names-2', act: 'idleShift', for: [15, 25] },
      { post: 'names-8', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['After the Fifth Guild messed with my sheets, I bought a padlock and hide backup notes every night.'],
        ['Smelting is like baking with molten iron: mess up the ratios and the whole batch is ruined.'],
        ['Our waste tank holds mixed metals nobody dared separate till we knew what drops out first.']
      ],
      afterBench: {
        'q4-balance': [
          ['Getting every count matched on both sides backed up Aurelio’s scale logs completely.']
        ],
        'q9-hsab': [
          ['Pulling those mixed metals apart saved us from scrapping a whole week’s batch.']
        ],
        'q14-tests': [
          ['I worked down the list, one reagent at a time. It’s slow, and I slept fine after it.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why are you so protective of your lab notes?',
        say: [          'My lab book is the only defense a crew has when shipments go wrong. Numbers remember what angry bosses forget.',
          'I trained under Aurelio’s late brother years ago. Keeping these records accurate honors both of them.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the Fifth Guild do in your lab?',
        say: [          'They pried open my cabinet and scribbled over three months of batch sheets, blaming our shift for bad iron.',
          'I spent four nights rewriting clean sheets from pencil scraps I kept in my apron pocket.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-balance' },
        ask: 'What needs fixing in the furnace recipes?',
        say: [          'Half our posted sheets lost their right counts when those people swapped the pages.',
          'Check the furnace sheet so both sides actually add up.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-balance' },
        ask: 'Do your records feel safe again?',
        say: [          'They’re locked behind iron hinges and backed by your sheet. Even the auditors nodded when they read them.',
          'Thanks for caring about the careful stuff.'
        ]
      }
    ]
  },
  {
    id: 'kettle-clerk', name: 'Felix Ambry', role: 'Night clerk', model: 'town-m009',
    bio: 'Tore the real weight sheet out of his ledger to save Aurelio’s career.',
    helpsWith: ['q2-names', 'q16-nonmetals'],
    schedule: [
      { post: 'hsab-5', act: 'idleShift', for: [40, 60] },
      { post: 'hsab-17', act: 'look', for: [15, 25] },
      { post: 'change-13', act: 'idle', for: [20, 30] }
    ],
    task: 'kettle-page',
    talk: {
      default: [
        ['I threw the real weight page out the window before they grabbed my book. My hands shook so bad I dropped my pen twice.'],
        ['Soot smeared half the crate labels across the yard, leaving drivers guessing what’s inside.'],
        ['Aurelio hired me when nobody else would take a kid with a stutter. No way was I letting him take the fall.']
      ],
      afterBench: {
        'q2-names': [
          ['Matching those smeared labels back to their real names saved my desk from a week of mix-ups.']
        ],
        'q16-nonmetals': [
          ['Bleach has its own shelf now, on the far wall. I painted the line myself.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why did you risk grabbing that page?',
        say: [          'Aurelio gave me half his sandwich my first month when my check was late. He treats every new kid like family.',
          'When strangers demanded my logbook, ripping out the true sheet was the only thing I could think to do.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the takeover affect you?',
        say: [          'I’ve barely slept three hours a night since. Every knock on my door makes my heart jump.',
          'And my own shipping lists got useless once someone painted over half our crate labels.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-names' },
        ask: 'How can I help sort out your shipping yard?',
        say: [          'Drivers won’t move crates stamped with short codes nobody in the cab recognizes.',
          'Match the stamped labels to their real names so deliveries stop piling up by the scale.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-names' },
        ask: 'Are you sleeping any easier now?',
        say: [          'I actually napped on the porch chair for an hour this afternoon. Aurelio brought me warm rolls to say thanks.',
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
      'Before they took my book, I tore out the page with the real weights and threw it out the window.',
      'It should still be lying out in the yard by the roads. Could you grab it for me?'
    ],
    remind: [
      'Check the middle of the yard for a crumpled page with my handwriting.'
    ],
    thanks: [
      'Here are my real numbers, with someone else’s bigger fake number scribbled right over them.',
      'I need to show this to the weighmaster right away.'
    ],
    note: {
      title: 'Kettle · Night Clerk\'s Page',
      speaker: 'Felix Ambry',
      text: 'A torn logbook page showing the foundry\'s real iron weights crossed out and replaced with a much larger fake number.'
    }
  }
});
