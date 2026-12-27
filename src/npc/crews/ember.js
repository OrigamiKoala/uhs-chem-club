/**
 * ember.js — the colonists who keep the volcano shelters warm (Ember Reach, unit05). Pure data, no THREE.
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
  'comms-mast-1': { pos: [83.75, 90.75], look: [84, 98] },
  'transformer-1': { pos: [-45.25, -12.75], look: [-44, -22] },
  'siphon-manifold-1': { pos: [-22.75, -54.25], look: [-31.5, -54] },
  'wellhead-1': { pos: [90.75, 65.75], look: [96, 66] },
  'gibbs-1': { pos: [74.75, -33.25], look: [86, -40] },
  'flow-2': { pos: [-1.25, 64.25], look: [26, 66] },
  'enthalpy-3': { pos: [33.25, 12.75], look: [26, 66] },
  'enthalpy-4': { pos: [85.75, 15.75], look: [96, 14] },
  'gibbs-5': { pos: [24.75, -37.75], look: [32, -56] },
  'calorimetry-6': { pos: [44.75, 61.75], look: [26, 66] },
  'bonds-7': { pos: [-11.25, 16.75], look: [-42, 38] },
  'hess-8': { pos: [-66.75, 16.75], look: [-78, 18] },
  'gibbs-9': { pos: [9.75, -70.75], look: [34, -64] },
  'calorimetry-10': { pos: [23.25, 89.75], look: [26, 66] },
  'flow-11': { pos: [-28.75, 45.75], look: [-42, 38] },
  'entropy-12': { pos: [3.25, -12.75], look: [26, 66] },
  'gibbs-13': { pos: [56.75, -7.75], look: [86, -10] },
  'calorimetry-14': { pos: [18.75, 40.25], look: [26, 66] }
});

export const CREW = Object.freeze([
  {
    id: 'ember-warden', name: 'Agnes Thorne', role: 'Shelter warden', model: 'town-f018',
    bio: 'Packed forty families into one warm hall after the volcano line went cold.',
    helpsWith: ['q7-gibbs', 'boss-crucible'],
    schedule: [
      { post: 'calorimetry-6', act: 'look', for: [20, 30] },
      { post: 'calorimetry-14', act: 'idle', for: [15, 25] },
      { post: 'calorimetry-10', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['We moved every family into the south hall after the heat died. My granddaughter slept curled under three wool coats last night.'],
        ['People only settled Ember Reach for the volcano steam. Without those pipes, this mountain freezes hard by midnight.'],
        ['I cannot keep telling tired parents to burn spare chairs until we find out where the heat vanished.']
      ],
      afterBench: {
        'q7-gibbs': [
          ['Understanding when a heat-absorbing change runs on its own showed us why their hidden setup drained our line so cleanly.']
        ]
      },
      afterClue: {
        clue_ember_siphon: [
          ['A hidden pipe stealing our heat to warm someone else’s underground shelter. Now I feel angry and sad at the exact same time.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you looked after these shelters?',
        say: [          'Since my husband helped lay the first steam radiators thirty years ago. Most kids in the south hall grew up calling me Aunt Agnes.',
          'My granddaughter Tessa shares my bed now while her parents take turns watching the boiler gauges.'
        ]
      },
      {
        id: 'impact',
        ask: 'What happened when the heat cut out?',
        say: [          'Frost crawled across the kitchen pots overnight. Babies cried from the cold while Wren brewed broth nonstop on emergency burners.',
          'I held meetings trying to calm panic while hiding how worried I was for our oldest neighbors.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q7-gibbs' },
        ask: 'Why did the heat flow vanish so fast?',
        say: [          'Something attached to our main line pulls heat straight out of steaming pipe without even burning fuel.',
          'Find out what makes that change happen on its own so we can turn the warmth back toward the families.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q7-gibbs' },
        ask: 'How are the families tonight?',
        say: [          'Warm enough to sleep in their own beds again. Tessa kicked off her extra sweater before dinner.',
          'Thank you for looking after people you had never even met.'
        ]
      }
    ]
  },
  {
    id: 'ember-fitter', name: 'Ruben Acker', role: 'Pipe fitter', model: 'crew-m102',
    bio: 'Patched every volcano pipe by hand until a side tap froze his steam line.',
    helpsWith: ['q1-flow', 'q5-hess'],
    schedule: [
      { post: 'gibbs-9', act: 'idle', for: [20, 30] },
      { post: 'gibbs-5', act: 'idleShift', for: [15, 25] },
      { post: 'siphon-manifold-1', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['These steam pipes hummed warmly my whole career. Since the Fifth Guild cut a branch into the line, they sit silent and frosted.'],
        ['Someone spliced a side branch cleanly in the dark. I hate admitting whoever cut it knew steam fitting as well as I do.'],
        ['My knuckles split wide open wrapping blankets around frozen valves before the pipes could crack.']
      ],
      afterBench: {
        'q1-flow': [
          ['Frost on their side branch proved it was pulling heat straight out of our volcano line.']
        ],
        'q5-hess': [
          ['Summing the heating steps gave us the exact drop across the sealed branch before I cut it free.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you tended the steam lines?',
        say: [          'Longer than half these houses stood. I learned fitting beside Agnes’s late husband when iron valves cost less than boots.',
          'When the radiators tick awake every dusk, I always feel like I tucked the whole town in properly.'
        ]
      },
      {
        id: 'impact',
        ask: 'What stung most about the tapped pipe?',
        say: [          'I blamed myself first, running down half a mile of frosted pipe hunting a burst collar I never missed.',
          'Seeing someone cut right into a town’s warmth line in the dead of winter made my stomach drop.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-flow' },
        ask: 'What should I check along the frosted pipe?',
        say: [          'Townfolk insist cold moved into our pipes like fog. I need clear proof of which way the heat is actually traveling.',
          'Track the heat flow so Agnes lets me isolate the illegal branch.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-flow' },
        ask: 'Did heat return to the main line?',
        say: [          'Pipe is singing loud again, warm enough to melt snow off my tool bag.',
          'Glad to have a sharp set of eyes beside the wrench.'
        ]
      }
    ]
  },
  {
    id: 'ember-geologist', name: 'Theo Mbeki', role: 'Vent geologist', model: 'lab-m162',
    bio: 'Tracks volcano heat readings and was questioned when the vents suddenly dropped.',
    helpsWith: ['q2-calorimetry'],
    schedule: [
      { post: 'hess-8', act: 'idleShift', for: [20, 30] },
      { post: 'transformer-1', act: 'look', for: [15, 25] },
      { post: 'flow-11', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Council clerks blamed my sensors when the heat vanished, saying the mountain was dying underneath us.'],
        ['Yellow sulfur crust clings around every active vent. The mountain is fine; someone diverted the line downstream.'],
        ['An unknown piece of metal sits beside our water bath. Until we identify it, nobody trusts my vent chart.']
      ],
      afterBench: {
        'q2-calorimetry': [
          ['Checking the water temperature rise identified the mystery pipe metal and cleared my vent logs.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What brought you to study volcanic ridges?',
        say: [          'I grew up near flat farmland and fell in love with the first hot spring I saw on a field trip.',
          'Ember Reach sits right on ancient layered lava. Reading its quiet heat feels like checking a living pulse.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild affect your survey?',
        say: [          'When the shelters went cold, anxious residents marched to my hut demanding to know why I failed to predict a dying volcano.',
          'I nearly lost my research grant, which pays for the safety alarms watching every crack around town.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-calorimetry' },
        ask: 'What helps prove the mountain is steady?',
        say: [          'A scrap of metal left near the tap does not match our copper piping. Identifying it tells us what they installed.',
          'Use water temperature changes to identify that mystery metal.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-calorimetry' },
        ask: 'Did the town stop worrying about the volcano?',
        say: [          'Town meeting calmed right down once I showed your numbers. My grant stays safe for another year.',
          'Thanks for proving the mountain never let us down.'
        ]
      }
    ]
  },
  {
    id: 'ember-heatcrew', name: 'Lars Brennan', role: 'Heat crew', model: 'fire-m138',
    bio: 'Works hot vent valves in heavy gear and risked burns patching the sabotage.',
    helpsWith: ['q4-bonds'],
    schedule: [
      { post: 'enthalpy-4', act: 'look', for: [20, 30] },
      { post: 'gibbs-13', act: 'idle', for: [15, 25] },
      { post: 'gibbs-1', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['My crew climbs right beside glowing lava cracks in insulated boots to keep those valves turning.'],
        ['That night shift nearly cooked our safety lines when pressure swung backward after the tap cut in.'],
        ['We need better fuel and reaction balance before sending hands back down by the open ridge.']
      ],
      afterBench: {
        'q4-bonds': [
          ['Comparing bonds broken and formed helped us predict which emergency mix cools a hot pipe without flashing steam.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How do you handle working near lava vents?',
        say: [          'You respect every inch of black rock. My brother built these insulated boots after I scorched a sole my first week.',
          'Wren always saves our shift extra hot bread because you sweat half your strength out on the ridge.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the siphon danger hit your crew?',
        say: [          'Backflow pressure threw boiling hot water across two pairs of gloves. Nobody went home unscarred that morning.',
          'All because a stranger tapped into a high-heat line without flagging a single downstream crew.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-bonds' },
        ask: 'What do you need checked before vent repairs?',
        say: [          'Some reaction mixes absorb heat smoothly while others flare hot enough to melt suit seams.',
          'Compare the bonds broken and formed so we keep our crews safe on the vent ledges.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-bonds' },
        ask: 'How are your crews doing on the ridge?',
        say: [          'Back out repairing valves with zero flare-ups. Even the rookies stopped flinching beside the vents.',
          'Appreciate you keeping heat work grounded in real checks.'
        ]
      }
    ]
  },
  {
    id: 'ember-cook', name: 'Wren Oduya', role: 'Shelter cook', model: 'town-f004',
    bio: 'Feeds the whole freezing town nonstop when the steam stoves went cold.',
    helpsWith: ['q3-enthalpy'],
    schedule: [
      { post: 'comms-mast-1', act: 'idle', for: [20, 30] },
      { post: 'wellhead-1', act: 'idleShift', for: [15, 25] },
      { post: 'flow-2', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['My soup pots sat frozen solid on top of the volcanic stove the morning they tapped our heat line.'],
        ['I have been stretching backup fuel drums to feed sixty hungry neighbors, and we are nearly down to the last crate.'],
        ['Even the little kids swear ghosts stole our heat. Ghosts do not leave muddy boot tracks by my pantry door.']
      ],
      afterBench: {
        'q3-enthalpy': [
          ['Picking the fuel that gives the most heat per gram stretched our last drum right through the cold snap.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you start cooking for the whole town?',
        say: [          'I ran a tiny soup stall near the quarry before moving up here with my husband. Cooking on clean steam felt like magic.',
          'Even when everything smells faintly of sulfur, a warm bowl keeps tempers soft during storm season.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did losing the steam line do to your kitchen?',
        say: [          'We tossed three pots of ruined stew and dipped into winter rations meant for spring blizzards.',
          'Every extra cup of cold milk I hand to a shivering toddler breaks my heart a little more.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-enthalpy' },
        ask: 'How can I help stretch the kitchen fuel?',
        say: [          'We have three backup fuel cans left and no room to waste a single drop hauling the weakest one uphill.',
          'Measure which fuel releases the most heat per gram so we keep soup hot until the steam returns.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-enthalpy' },
        ask: 'Is the kitchen holding steady?',
        say: [          'Two pots bubbling right now, and we still have half a can left over. Kids even came back for seconds.',
          'Swing by the south hall whenever you need a warm bowl.'
        ]
      }
    ]
  },
  {
    id: 'ember-pumps', name: 'Silas Grey', role: 'Pump keeper', model: 'yard-m106',
    bio: 'Tends the east steam well and nearly lost his pump when the tap cut in.',
    helpsWith: ['q6-entropy'],
    schedule: [
      { post: 'bonds-7', act: 'idleShift', for: [40, 60] },
      { post: 'entropy-12', act: 'look', for: [15, 25] },
      { post: 'enthalpy-3', act: 'idle', for: [20, 30] }
    ],
    task: 'ember-bolt',
    talk: {
      default: [
        ['My main steam pump nearly rattled itself off its anchor bolts the night the Fifth Guild sliced our line.'],
        ['I found sheared steel bolts lying in the ash outside my pump house. Clean cutter work, rushed in the dark.'],
        ['Gas keeps spreading straight out through the empty chamber instead of returning to the line.']
      ],
      afterBench: {
        'q6-entropy': [
          ['Watching how gas spreads out on its own explained why our stalled pump refused to refill without fresh pressure.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Do you work the east well alone?',
        say: [          'Mostly. I prefer quiet gauges and steam knocking softly against cast iron.',
          'Theo walks over twice a week to borrow wrench grease and trade chess moves while the sun drops behind the crater.'
        ]
      },
      {
        id: 'impact',
        ask: 'How close did the pump come to failing?',
        say: [          'Seconds away from seizing dry. If that pump wheel cracks out here, replacement parts take a full month by supply truck.',
          'I spent two freezing nights wedged behind the casing keeping pressure steady by hand.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-entropy' },
        ask: 'Why does the steam chamber refuse to gather back?',
        say: [          'I kept hoping cooling vapor would settle straight back into the intake pipe on its own.',
          'Check how gas spreads across open space so we understand how to rebuild real flow.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-entropy' },
        ask: 'How is the east pump sounding today?',
        say: [          'Smooth steady thump again, zero rattle. I even had time to oil my chess board.',
          'Appreciate you helping an old pump hand sleep tonight.'
        ]
      }
    ]
  }
]);

/** The side task: no XP and nothing gated; the reward is the thanks and a note on the Case Board. */
export const TASKS = Object.freeze({
  'ember-bolt': {
    id: 'ember-bolt',
    worldId: 'unit05',
    giver: 'ember-pumps',
    item: { label: 'Sheared Pipe Bolt', kind: 'bolt', pos: [90.75, 70.75] },
    ask: [
      'Whoever tapped our main heat pipe tossed the old pipe bolts aside in a hurry.',
      'One bolt landed near the far east steam well. Bring it to me so I can see how they cut it.'
    ],
    remind: [
      'Check near the steam well at the east end of the field for a short cut steel bolt.'
    ],
    thanks: [
      'This bolt was sliced cleanly with a heavy cutter. They opened our main heat pipe deliberately.',
      'I will hand this over to the shelter warden.'
    ],
    note: {
      title: 'Ember Reach · Pump Keeper\'s Note',
      speaker: 'Silas Grey',
      text: 'A steel pipe bolt cut cleanly with a tool near the east steam well, proving the main heat line was tapped on purpose.'
    }
  }
});
