/**
 * cinderhalo.js — the engineers and rangers at the old crater reactor (Cinder Halo, unit14). Pure data, no THREE.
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
  'transmutation-core-1': { pos: [-13.75, -27.25], look: [0, -26] },
  'shortfall-1': { pos: [4.25, 92.25], look: [0, 60] },
  'half-gone-2': { pos: [80.25, -7.75], look: [0, 60] },
  'still-warm-3': { pos: [-74.75, 37.75], look: [0, 60] },
  'stability-4': { pos: [46.25, -79.75], look: [0, 60] },
  'what-comes-off-5': { pos: [-82.25, -40.25], look: [0, 60] },
  'equations-6': { pos: [-26.25, -92.25], look: [0, 60] },
  'shortfall-7': { pos: [29.75, 32.75], look: [0, 60] },
  'still-warm-8': { pos: [-24.75, 49.75], look: [0, 60] },
  'half-gone-9': { pos: [49.75, -37.25], look: [0, 60] },
  'still-warm-10': { pos: [-62.75, -2.75], look: [0, 60] },
  'what-comes-off-11': { pos: [-44.25, -55.25], look: [0, 60] },
  'shortfall-12': { pos: [21.75, -7.25], look: [0, -26] },
  'stability-13': { pos: [6.75, -68.75], look: [0, 60] },
  'shortfall-14': { pos: [8.25, 58.75], look: [0, 60] },
  'shortfall-15': { pos: [59.25, 17.75], look: [0, 60] },
  'still-warm-16': { pos: [-47.75, 23.75], look: [0, 60] },
  'shortfall-17': { pos: [-2.25, 10.25], look: [0, -26] }
});

export const CREW = Object.freeze([
  {
    id: 'cinderhalo-engineer', name: 'Agathe Rennick', role: 'Reactor engineer', model: 'lab-f153',
    bio: 'Came to cool an ancient reactor run hot by cut-off workers fighting to survive.',
    helpsWith: ['q6-shortfall', 'boss-core'],
    schedule: [
      { post: 'shortfall-14', act: 'look', for: [20, 30] },
      { post: 'shortfall-1', act: 'idle', for: [15, 25] },
      { post: 'shortfall-7', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Whoever restarted this crater reactor ignored safety rules because freezing workers had nowhere else to pull heat.'],
        ['We rotate short turns inside the control room watching badges and gauges climb. Nobody sleeps while a reactor runs warm.'],
        ['I came here braced for villains. Instead I found desperate engineers patching fifty-year-old valves by candlelight.']
      ],
      afterBench: {
        'q6-shortfall': [
          ['Measuring the mass defect showed why this reactor ran burning hot with zero fuel pipe leading in.']
        ]
      },
      afterClue: {
        clue_cinderhalo_core: [
          ['reactor cool, rods down, everyone breathing clean air. It was splitting uranium nuclei keeping forgotten families warm all along.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why take charge of an abandoned reactor?',
        say: [          'My mother taught nuclear safety and refused to leave old sites forgotten. I signed onto this call the day it arrived.',
          'Working beside Benedikt feels humbling; he remembers every valve handle built before I learned to read.'
        ]
      },
      {
        id: 'impact',
        ask: 'What scares you most inside this crater?',
        say: [          'One tired hand missing a control rod margin melts this whole ridge into poison fog.',
          'Knowing the Four Guilds left those workers behind without heat or rescue makes my anger burn quiet and hot.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-shortfall' },
        ask: 'How do we explain the reactor’s steady heat?',
        say: [          'Even with zero coal or fuel lines attached, this crater keeps heating an entire lake into steam.',
          'Work through binding energy and mass shortfall so our final cooling log holds zero guesswork.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-shortfall' },
        ask: 'Will those workers finally get a fair hearing?',
        say: [          'If Nadia writes even half the truth we saw today, the Four Guilds will have to answer for cutting them off.',
          'Thank you for seeing this whole trail cleanly to the bottom of the crater.'
        ]
      }
    ]
  },
  {
    id: 'cinderhalo-monitor', name: 'Oskar Thale', role: 'Radiation monitor', model: 'lab-m154',
    bio: 'Scans every shift badge watching invisible rays protect his team.',
    helpsWith: ['q2-what-comes-off'],
    schedule: [
      { post: 'equations-6', act: 'idle', for: [20, 30] },
      { post: 'stability-13', act: 'idleShift', for: [15, 25] },
      { post: 'what-comes-off-11', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['My counter clicks hard beside the lower doorway. Time, distance, and proper shielding keep every worker walking out whole.'],
        ['People forget radiation holds no smell or color until their badge turns dark after shift end.'],
        ['I refuse to send Marek’s fire crew forward until every shield panel matches what actually leaves that reactor.']
      ],
      afterBench: {
        'q2-what-comes-off': [
          ['Testing which shields block each emission kept my crew safe on every single entry run.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why did you volunteer for crater monitoring?',
        say: [          'I watched my uncle grow sick on an unshielded salvage yard when I was young. Nobody explained simple barriers to him.',
          'Every badge I scan at shift end feels like keeping that promise to somebody else’s family.'
        ]
      },
      {
        id: 'impact',
        ask: 'How stretched is your radiation watch?',
        say: [          'Two unlabeled badges arrived clipped to stray coats from the Fifth Guild camp. Reading high exposure on strangers hit me straight in the chest.',
          'Those people walked straight beside open beams to keep heaters running for their neighbors.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-what-comes-off' },
        ask: 'What shielding needs checking first?',
        say: [          'Heavy lead plates waste strength where paper suffices, and thin aluminum fails dead against deeper rays.',
          'Test each type of radiation so we pack the right shield for Marek’s men before entry.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-what-comes-off' },
        ask: 'How did the entry badges read?',
        say: [          'Cleanest readings since we landed on Cinder Halo. Nobody clocked over safe limits all shift.',
          'Appreciate you treating invisible danger with honest respect.'
        ]
      }
    ]
  },
  {
    id: 'cinderhalo-veteran', name: 'Benedikt Aro', role: 'Retired operator', model: 'town-m009',
    bio: 'Shut this reactor down decades ago and recognizes names on the abandoned crew list.',
    helpsWith: ['q3-equations'],
    schedule: [
      { post: 'still-warm-3', act: 'idleShift', for: [20, 30] },
      { post: 'still-warm-16', act: 'look', for: [15, 25] },
      { post: 'still-warm-10', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I lowered these rods and bolted this steel door shut when my hair was still black. Returning feels like walking into a memory.'],
        ['The main office promised every remote station would be brought home before the lights died. They lied to us.'],
        ['Some handwriting scribbled in the margin of this reactor log belongs to apprentices I trained myself.']
      ],
      afterBench: {
        'q3-equations': [
          ['Balancing every nuclear equation cleanly matched the old binder I carried out thirty years ago.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why come out of retirement for this crater?',
        say: [          'Because nobody else alive knows where the buried bypass valve sits behind pump three.',
          'And because when I heard the Fifth Guild kept this plant lit, I prayed a few of my old shift kids made it through winter.'
        ]
      },
      {
        id: 'impact',
        ask: 'What hurts most walking this control room again?',
        say: [          'Seeing torn coat sleeves patched with wire right beside my old tea hook. The Four Guilds left hardworking folk freezing out here.',
          'Nadia calls it policy history. I call it forgetting people who kept the rim warm.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-equations' },
        ask: 'What needs verifying in the old logbooks?',
        say: [          'Moisture smudged half the decay chains inside my binder, and guessing wrong during shutdown invites disaster.',
          'Balance the nuclear equations honestly so Agathe knows every daughter isotope inside the tank.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-equations' },
        ask: 'Did you find any familiar names inside?',
        say: [          'Two apprentices from my last class, alive and older than I pictured. I intend to buy them both dinner aboard the ship.',
          'Thank you for helping an old man keep his word.'
        ]
      }
    ]
  },
  {
    id: 'cinderhalo-fire', name: 'Marek Calder', role: 'Fire crew', model: 'fire-m138',
    bio: 'Pumps cold lake water nonstop keeping a fragile reactor from overheating.',
    helpsWith: ['q4-stability'],
    schedule: [
      { post: 'half-gone-2', act: 'look', for: [20, 30] },
      { post: 'shortfall-15', act: 'idle', for: [15, 25] },
      { post: 'half-gone-9', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Hot discharge water keeps this whole crater lake steaming thick as soup. My hoses run day and night so pressure stays tame.'],
        ['My fire suit shrugs off flame, never invisible rays. I trust Oskar’s clicking box over my own courage every shift.'],
        ['One stalled cooling pump leaves everyone standing on this rim scrambling for launch ramps.']
      ],
      afterBench: {
        'q4-stability': [
          ['Mapping which nuclei hold steady against those that split helped us judge how fast the cooling demand tapers down.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What brought a fire crew out to Cinder Halo?',
        say: [          'Refinery fires on the belt teach fast pump work. When Agathe asked for hands who stay calm under steam roar, I packed boots.',
          'My twin girls wrote telling me not to step too close to the glowing lake. I send postcards every supply flight run.'
        ]
      },
      {
        id: 'impact',
        ask: 'How rough have the cooling shifts been?',
        say: [          'Forty-eight hours watching steam hiss over patched hoses held together by wire clamps left by desperate folk before us.',
          'We never fought soldiers here, only worn iron and years of neglect nobody bothered fixing.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-stability' },
        ask: 'What helps you size the cooling window?',
        say: [          'We cannot waste precious cold intake pumping blindly if unstable material keeps flaring hot underground.',
          'Check nuclear stability so we know what calms down naturally and what demands constant cooling.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-stability' },
        ask: 'Is the crater lake cooling off?',
        say: [          'Steam already thinning across the north bank. Finally dropped the heavy hose line and wrote home to my girls.',
          'Thanks for keeping steady eyes on the reactor with us.'
        ]
      }
    ]
  },
  {
    id: 'cinderhalo-envoy', name: 'Nadia Ferro', role: 'Guild envoy', model: 'pilot-f168',
    bio: 'Sent to file the official Four Guilds report and shook by what she actually found.',
    helpsWith: ['q5-half-gone'],
    schedule: [
      { post: 'transmutation-core-1', act: 'idle', for: [20, 30] },
      { post: 'shortfall-17', act: 'idleShift', for: [15, 25] },
      { post: 'shortfall-12', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Council sent me expecting pirates and stolen magic. Instead every ledger trail leads straight back to workers our own desks abandoned.'],
        ['Some senior directors will bury my report before sunset if they see these old station stamps.'],
        ['I need airtight timing numbers on how long this crater stays hot before anyone calls a rescue supply flight home.']
      ],
      afterBench: {
        'q5-half-gone': [
          ['Clear half-life math makes this report impossible for any council office to wave away as rumor.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why did you agree to write the council report?',
        say: [          'Because I believed the neat speeches printed on Four Guilds posters. First time seeing a patched crater bed shook that clean picture.',
          'Benedikt handed me a frayed crew list yesterday, and I stayed awake reading names till dawn.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the truth change your job?',
        say: [          'Filing an honest report might end my diplomatic posting. Filing a lie guarantees those families stay stranded another decade.',
          'I never expected one investigation across fourteen worlds to turn into a mirror aimed straight back at my own desk.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-half-gone' },
        ask: 'What numbers do you need for the rescue file?',
        say: [          'Directors will argue the crater becomes safe next month if I bring guesses instead of decay math.',
          'Work out the half-life timing so we demand real housing and clean medical care for every returning worker.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-half-gone' },
        ask: 'Will you still send the honest report?',
        say: [          'sent three copies already, including one outside the council desk. Nobody hides five cut-off stations anymore.',
          'Thank you for forcing the truth onto solid paper.'
        ]
      }
    ]
  },
  {
    id: 'cinderhalo-ranger', name: 'Aldo Penhale', role: 'Crater ranger', model: 'hand-m112',
    bio: 'Patrols the ash rim keeping stragglers safe after finding an unlabeled badge.',
    helpsWith: ['q1-still-warm'],
    schedule: [
      { post: 'stability-4', act: 'idleShift', for: [40, 60] },
      { post: 'what-comes-off-5', act: 'look', for: [15, 25] },
      { post: 'still-warm-8', act: 'idle', for: [20, 30] }
    ],
    task: 'cinderhalo-badge',
    talk: {
      default: [
        ['I walk the ash rim morning and night waving curious folk back off warm radioactive ground.'],
        ['Someone dropped a worn radiation badge beside the fence strap with zero name printed on it.'],
        ['Understanding why old rock keeps throwing heat long after shutoff stops people from camping beside the vent cracks.']
      ],
      afterBench: {
        'q1-still-warm': [
          ['Showing why radioactive decay keeps releasing steady warmth convinced the rim campers to pack up behind the safe line.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you walked Cinder Halo’s rim?',
        say: [          'Ten dry quiet seasons after the old survey pulled out. I liked hearing gravel crunch alone beneath wide stars.',
          'Then steam lifted out of the crater again, and I knew somebody had nowhere warmer left to go.'
        ]
      },
      {
        id: 'impact',
        ask: 'What scares you most patrolling alone?',
        say: [          'Finding signs someone huddled close to the warm vents just to get through frost without heating oil.',
          'It stopped feeling like chasing trespassers the morning I saw child-sized boots beside the trail.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-still-warm' },
        ask: 'Why do folk wander onto the warm ash?',
        say: [          'They assume old rock still warm after decades must just be harmless desert sunlight trapped underneath.',
          'Check radioactive decay so I can post clear warnings folks actually respect.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-still-warm' },
        ask: 'Is the crater rim clear now?',
        say: [          'Every tent moved safely past the yellow markers before dark. Even caught Nadia bringing extra blankets down the trail.',
          'Thank you for helping everyone walk off this rock alive.'
        ]
      }
    ]
  }
]);

/** The side task: no XP and nothing gated; the reward is the thanks and a note on the Case Board. */
export const TASKS = Object.freeze({
  'cinderhalo-badge': {
    id: 'cinderhalo-badge',
    worldId: 'unit14',
    giver: 'cinderhalo-ranger',
    item: { label: 'Lost Dosimeter Badge', kind: 'metal', pos: [16.75, -26.75] },
    ask: [
      'Someone dropped a radiation-tracking badge near the reactor building after its strap snapped.',
      'Could you bring it back? Every worker\'s badge has to be scanned, and this one was never turned in.'
    ],
    remind: [
      'Check the open ground near the reactor building for a small badge on a broken strap.'
    ],
    thanks: [
      'There is no name on it, so it does not belong to our crew. A Fifth Guild worker walked right beside the core.',
      'Our radiation monitor will scan it tonight.'
    ],
    note: {
      title: 'Cinder Halo · Ranger\'s Find',
      speaker: 'Aldo Penhale',
      text: 'An unlabeled radiation badge found near the reactor building, showing an unauthorized Fifth Guild worker entered the core area.'
    }
  }
});
