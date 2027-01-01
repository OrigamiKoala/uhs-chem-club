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
    bio: 'Moved forty families into one warm hall after the volcano line went cold.',
    helpsWith: ['q7-gibbs', 'boss-crucible'],
    schedule: [
      { post: 'calorimetry-6', act: 'look', for: [20, 30] },
      { post: 'calorimetry-14', act: 'idle', for: [15, 25] },
      { post: 'calorimetry-10', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['We moved every family into the south hall after the heat died. My granddaughter slept under three wool coats last night.'],
        ['People only settled Ember Reach for the volcano steam. Without those pipes, this mountain freezes hard by midnight.'],
        ['I can’t keep telling tired parents to burn spare chairs until we find out where the heat went.']
      ],
      afterBench: {
        'q7-gibbs': [
          ['Now we know why their hidden setup drained our line so fast without needing a fire.']
        ]
      },
      afterClue: {
        clue_ember_siphon: [
          ['A hidden pipe stealing our heat for an underground shelter. I’m angry and sad at the same time.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you looked after these shelters?',
        say: [          'Since my husband helped put in the first radiators thirty years ago. Most kids here call me Aunt Agnes.',
          'My granddaughter Tessa shares my bed now while her parents take turns checking the boiler.'
        ]
      },
      {
        id: 'impact',
        ask: 'What happened when the heat cut out?',
        say: [          'Frost covered the kitchen pots overnight. Babies cried from the cold while Wren made soup on backup burners.',
          'I held meetings to keep everyone calm and tried not to show how worried I was about our oldest neighbors.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q7-gibbs' },
        ask: 'Why did the heat flow vanish so fast?',
        say: [          'Something hooked onto our main line is pulling heat right out of the steaming pipe with no fuel burning.',
          'Figure out why that keeps happening on its own so we can send the heat back to our homes.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q7-gibbs' },
        ask: 'How are the families tonight?',
        say: [          'Warm enough to sleep in their own beds again. Tessa kicked off her extra sweater before dinner.',
          'Thanks for helping people you’ve never even met.'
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
        ['These steam pipes have run warm my whole career. Since the Fifth Guild cut a branch in, they’re frosted dead.'],
        ['Someone spliced a side pipe in the dark. I hate to admit it, but they knew pipe fitting as well as I do.'],
        ['My knuckles split open wrapping blankets around frozen valves so the pipes wouldn’t burst.']
      ],
      afterBench: {
        'q1-flow': [
          ['Frost on their side branch proved it was pulling heat right off our main line.']
        ],
        'q5-hess': [
          ['Those heating steps gave us the exact drop across the branch before I sawed it free.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you tended the steam lines?',
        say: [          'Longer than half these houses have been here. I learned fitting beside Agnes’s late husband when valves were cheap.',
          'When the radiators start clicking every evening, I feel like I tucked the town in for the night.'
        ]
      },
      {
        id: 'impact',
        ask: 'What stung most about the tapped pipe?',
        say: [          'I blamed myself first, running down half a mile of frosted pipe looking for a burst collar.',
          'Seeing someone cut into a town’s heat line in midwinter made me sick to my stomach.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-flow' },
        ask: 'What should I check along the frosted pipe?',
        say: [          'People here insist cold leaked into our pipes like fog. I need proof of which way the heat’s actually going.',
          'Check the heat flow so Agnes lets me cut off the side branch.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-flow' },
        ask: 'Did heat return to the main line?',
        say: [          'It’s warm enough to melt snow right off my tool bag.',
          'Good to have a sharp pair of eyes beside the wrench.'
        ]
      }
    ]
  },
  {
    id: 'ember-geologist', name: 'Theo Mbeki', role: 'Vent geologist', model: 'lab-m162',
    bio: 'Tracks volcano heat readings and was questioned when the vents suddenly dropped.',
    helpsWith: ['q2-calorimetry', 'q9-lattice'],
    schedule: [
      { post: 'hess-8', act: 'idleShift', for: [20, 30] },
      { post: 'transformer-1', act: 'look', for: [15, 25] },
      { post: 'flow-11', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Council clerks blamed my sensors when the heat dropped, saying the mountain was dying under us.'],
        ['Yellow sulfur crust still coats every vent. The mountain’s fine. Someone redirected the line.'],
        ['A scrap of unknown metal is sitting by our water bath. Till we name it, nobody trusts my chart.']
      ],
      afterBench: {
        'q2-calorimetry': [
          ['Your water test identified that mystery metal and cleared my vent logs.']
        ],
        'q9-lattice': [
          ['Six casks, all labeled, all moved out from under the water pipe. I sleep better.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What brought you to study volcanic ridges?',
        say: [          'I grew up near flat farmland and loved the first hot spring I saw on a school trip.',
          'Ember Reach sits on layered lava. Tracking its heat feels like checking a pulse.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild affect your survey?',
        say: [          'When the shelters went cold, worried neighbors marched to my hut asking why I missed a dying volcano.',
          'I nearly lost my research grant, which pays for the warning alarms around town.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-calorimetry' },
        ask: 'What helps prove the mountain is steady?',
        say: [          'A scrap of metal left near the tap doesn’t match our copper pipes. Naming it tells us what they put in.',
          'Test it in the water bath so we know what that scrap is.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-calorimetry' },
        ask: 'Did the town stop worrying about the volcano?',
        say: [          'The town meeting calmed down once I showed your numbers. My grant’s safe for another year.',
          'Thanks for proving the mountain wasn’t the problem.'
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
        ['My crew climbs right beside glowing lava cracks in thick boots to keep those valves turning.'],
        ['The night shift nearly fried our safety lines when pressure swung backward after the tap cut in.'],
        ['We need to know which mix cools a hot pipe safely before sending anyone back down the ridge.']
      ],
      afterBench: {
        'q4-bonds': [
          ['Now we know which emergency mix cools a hot pipe without flashing steam in our faces.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How do you handle working near lava vents?',
        say: [          'You respect every inch of black rock. My brother built these boots after I burned a sole my first week.',
          'Wren always saves us extra warm bread because you sweat half your strength out on the ridge.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the siphon danger hit your crew?',
        say: [          'Backflow threw boiling water across two pairs of gloves. Nobody came back from that shift unmarked.',
          'All because someone tapped a hot line without warning a single person downstream.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-bonds' },
        ask: 'What do you need checked before vent repairs?',
        say: [          'Some mixes absorb heat gently while others flare hot enough to melt suit seams.',
          'Check which mixes cool safely so our crew stays unburned on the ledges.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-bonds' },
        ask: 'How are your crews doing on the ridge?',
        say: [          'They’re back out fixing valves with no flare-ups. Even the new hires stopped flinching beside the vents.',
          'Thanks for making sure we checked before mixing anything.'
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
        ['My soup pots froze solid right on top of the stove the morning they tapped our heat line.'],
        ['I’ve been stretching backup fuel drums to feed sixty hungry people, and we’re down to the last crate.'],
        ['Even the kids swear ghosts stole our heat. Ghosts don’t leave muddy boot prints by my pantry door.']
      ],
      afterBench: {
        'q3-enthalpy': [
          ['Picking the fuel that burns hottest stretched our last drum right through the cold snap.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you start cooking for the whole town?',
        say: [          'I ran a soup stall near the quarry before moving here with my husband. Cooking on clean steam felt wonderful.',
          'Even when everything smells faintly of sulfur, a hot bowl keeps tempers down in storm season.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did losing the steam line do to your kitchen?',
        say: [          'We threw out three pots of ruined stew and dipped into rations saved for spring blizzards.',
          'Every cup of cold milk I hand to a shivering toddler hurts a little more.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-enthalpy' },
        ask: 'How can I help stretch the kitchen fuel?',
        say: [          'We’ve got three backup fuel cans left and can’t waste effort hauling the weakest one uphill.',
          'Test which fuel puts out the most heat so we keep soup hot till the steam comes back.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-enthalpy' },
        ask: 'Is the kitchen holding steady?',
        say: [          'I’ve got two pots bubbling right now, and half a can left over. Kids even came back for seconds.',
          'Stop by the south hall whenever you need a warm bowl.'
        ]
      }
    ]
  },
  {
    id: 'ember-pumps', name: 'Silas Grey', role: 'Pump keeper', model: 'yard-m106',
    bio: 'Tends the east steam well and nearly lost his pump when the tap cut in.',
    helpsWith: ['q6-entropy', 'q8-work'],
    schedule: [
      { post: 'bonds-7', act: 'idleShift', for: [40, 60] },
      { post: 'entropy-12', act: 'look', for: [15, 25] },
      { post: 'enthalpy-3', act: 'idle', for: [20, 30] }
    ],
    task: 'ember-bolt',
    talk: {
      default: [
        ['My main pump nearly rattled off its bolts the night the Fifth Guild cut our line.'],
        ['I found cut steel bolts in the ash outside my pump house. Rushed work in the dark.'],
        ['Steam keeps spreading out through the empty chamber instead of returning to the pipe.']
      ],
      afterBench: {
        'q6-entropy': [
          ['Seeing why steam spreads out on its own explained why my pump wouldn’t refill without more pressure.']
        ],
        'q8-work': [
          ['Slow on the valve, and no more ice. I’d have rebuilt that pump a third time.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Do you work the east well alone?',
        say: [          'Mostly. I prefer quiet gauges and steam knocking softly against iron.',
          'Theo walks over twice a week to borrow grease and play chess before sunset.'
        ]
      },
      {
        id: 'impact',
        ask: 'How close did the pump come to failing?',
        say: [          'Seconds from seizing dry. If that pump wheel cracks, spares take a full month by truck.',
          'I spent two freezing nights wedged behind the casing holding pressure by hand.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-entropy' },
        ask: 'Why does the steam chamber refuse to gather back?',
        say: [          'I kept hoping cooling vapor would settle back into the intake pipe on its own.',
          'Check why gas spreads out like that so we can get normal flow back.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-entropy' },
        ask: 'How is the east pump sounding today?',
        say: [          'It’s got a smooth steady thump again, no rattle. I even had time to oil my chess board.',
          'Thanks for helping an old pump hand get some sleep.'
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
      'Whoever tapped our main heat pipe tossed the old bolts aside in a hurry.',
      'One landed near the east steam well. Could you grab it so I can see how they cut it?'
    ],
    remind: [
      'Look near the steam well at the east end for a short cut steel bolt.'
    ],
    thanks: [
      'This bolt was cut clean with a heavy cutter. They opened our main pipe on purpose.',
      'I’ll hand this over to the shelter warden.'
    ],
    note: {
      title: 'Ember Reach · Pump Keeper\'s Note',
      speaker: 'Silas Grey',
      text: 'A steel pipe bolt cut cleanly with a tool near the east steam well, proving the main heat line was tapped on purpose.'
    }
  }
});
