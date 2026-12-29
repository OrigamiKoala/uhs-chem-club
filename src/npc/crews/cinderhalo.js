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
    bio: 'Came to cool an old reactor run hard by cut-off workers trying to stay alive.',
    helpsWith: ['q6-shortfall', 'boss-core'],
    schedule: [
      { post: 'shortfall-14', act: 'look', for: [20, 30] },
      { post: 'shortfall-1', act: 'idle', for: [15, 25] },
      { post: 'shortfall-7', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Whoever restarted this crater reactor bent safety rules because freezing workers had nowhere else to get heat.'],
        ['We take short turns inside the control room watching badges and gauges climb. Nobody sleeps while it’s running warm.'],
        ['I came braced for villains. Instead I found desperate engineers patching fifty-year-old valves by candlelight.']
      ],
      afterBench: {
        'q6-shortfall': [
          ['Now we know why this reactor stayed blazing hot with no fuel pipe going in.']
        ]
      },
      afterClue: {
        clue_cinderhalo_core: [
          ['The reactor’s cool, rods are down, and everyone’s breathing clean air. It was splitting uranium keeping forgotten families warm all along.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why take charge of an abandoned reactor?',
        say: [          'My mom taught nuclear safety and refused to leave old sites abandoned. I signed up the day the call came in.',
          'Working beside Benedikt is humbling; he remembers every valve built before I learned to read.'
        ]
      },
      {
        id: 'impact',
        ask: 'What scares you most inside this crater?',
        say: [          'One tired worker missing a control rod margin melts this ridge into poison fog.',
          'Knowing the Four Guilds left those workers behind without heat or rescue makes me furious.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-shortfall' },
        ask: 'How do we explain the reactor’s steady heat?',
        say: [          'Even with no coal or fuel pipes hooked up, this crater keeps boiling an entire lake into steam.',
          'Check how that core makes energy so our final cooling log has no guesswork.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-shortfall' },
        ask: 'Will those workers finally get a fair hearing?',
        say: [          'If Nadia writes even half of what we saw today, the Four Guilds will have to answer for cutting them off.',
          'Thanks for seeing this whole trail all the way to the bottom.'
        ]
      }
    ]
  },
  {
    id: 'cinderhalo-monitor', name: 'Oskar Thale', role: 'Radiation monitor', model: 'lab-m154',
    bio: 'Scans every shift badge so invisible rays don’t hurt his team.',
    helpsWith: ['q2-what-comes-off'],
    schedule: [
      { post: 'equations-6', act: 'idle', for: [20, 30] },
      { post: 'stability-13', act: 'idleShift', for: [15, 25] },
      { post: 'what-comes-off-11', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['My counter clicks hard by the lower door. Time, distance, and the right shield keep everyone walking out whole.'],
        ['People forget radiation has no smell or color until their badge turns dark after shift.'],
        ['I won’t send Marek’s fire crew inside until every shield matches what’s actually coming off that core.']
      ],
      afterBench: {
        'q2-what-comes-off': [
          ['Knowing which shield blocks each kind of ray kept my crew safe on every single entry.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why did you volunteer for crater monitoring?',
        say: [          'I watched my uncle get sick on an unshielded salvage yard when I was young. Nobody explained simple barriers to him.',
          'Every badge I scan at shift end feels like keeping that promise to someone else’s family.'
        ]
      },
      {
        id: 'impact',
        ask: 'How stretched is your radiation watch?',
        say: [          'Two unlabeled badges turned up clipped to coats from the Fifth Guild camp. Reading that high exposure hit me hard.',
          'Those people walked right beside open beams just to keep heaters going for their neighbors.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-what-comes-off' },
        ask: 'What shielding needs checking first?',
        say: [          'Heavy lead plates waste strength where paper works, and thin aluminum fails against deeper rays.',
          'Test each kind of radiation so we pack the right shields for Marek’s men.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-what-comes-off' },
        ask: 'How did the entry badges read?',
        say: [          'Those are the cleanest readings since we landed on Cinder Halo. Nobody went over safe limits all shift.',
          'Thanks for treating invisible danger seriously.'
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
        ['I lowered these rods and bolted that door when my hair was still black. Coming back feels like stepping into a memory.'],
        ['The main office promised every remote station would come home before the lights died. They lied to us.'],
        ['Some handwriting in the margins of this log belongs to apprentices I trained myself.']
      ],
      afterBench: {
        'q3-equations': [
          ['Those decay sheets matched the old binder I carried out thirty years ago.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why come out of retirement for this crater?',
        say: [          'Because nobody else alive knows where the buried bypass valve is behind pump three.',
          'And when I heard the Fifth Guild kept this plant lit, I prayed a few of my old kids made it through.'
        ]
      },
      {
        id: 'impact',
        ask: 'What hurts most walking this control room again?',
        say: [          'Seeing torn coat sleeves patched with wire right next to my old tea hook. The Four Guilds left hardworking people freezing out here.',
          'Nadia calls it policy history. I call it forgetting the people who kept the rim warm.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-equations' },
        ask: 'What needs verifying in the old logbooks?',
        say: [          'Moisture smudged half the decay pages in my binder, and guessing wrong during shutdown invites disaster.',
          'Check those equations carefully so Agathe knows what’s really left inside the tank.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-equations' },
        ask: 'Did you find any familiar names inside?',
        say: [          'Two apprentices from my last class, alive and grayer than I pictured. I’m buying them both dinner aboard the ship.',
          'Thanks for helping an old man keep his word.'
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
        ['Hot drain water keeps this crater lake steaming like soup. My hoses run day and night to keep pressure tame.'],
        ['My fire suit shrugs off flame, not invisible rays. I trust Oskar’s clicking box over my own nerve every shift.'],
        ['One stalled cooling pump leaves everyone on this rim scrambling for the ship.']
      ],
      afterBench: {
        'q4-stability': [
          ['Now we know which material calms down on its own and how fast our cooling load drops.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What brought a fire crew out to Cinder Halo?',
        say: [          'Refinery fires teach fast pump work. When Agathe asked for hands who stay calm around steam, I packed my boots.',
          'My twin girls wrote telling me not to stand too close to the lake. I send postcards every mail run.'
        ]
      },
      {
        id: 'impact',
        ask: 'How rough have the cooling shifts been?',
        say: [          'Forty-eight hours watching steam hiss over hoses patched with wire clamps by the people here before us.',
          'We aren’t fighting soldiers here, just worn iron and years of neglect.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-stability' },
        ask: 'What helps you size the cooling window?',
        say: [          'We can’t waste cold water pumping blind if unstable stuff keeps flaring hot underground.',
          'Check which samples calm down on their own and which need constant cooling.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-stability' },
        ask: 'Is the crater lake cooling off?',
        say: [          'The steam’s thinning across the north bank. I finally put the hose down and wrote home to my girls.',
          'Thanks for keeping steady eyes on this with us.'
        ]
      }
    ]
  },
  {
    id: 'cinderhalo-envoy', name: 'Nadia Ferro', role: 'Guild envoy', model: 'pilot-f168',
    bio: 'Sent to file the Four Guilds report and shaken by what she found.',
    helpsWith: ['q5-half-gone'],
    schedule: [
      { post: 'transmutation-core-1', act: 'idle', for: [20, 30] },
      { post: 'shortfall-17', act: 'idleShift', for: [15, 25] },
      { post: 'shortfall-12', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['The council sent me expecting pirates and magic tricks. Instead every trail leads back to workers our own desks abandoned.'],
        ['Some senior directors will bury my report before sunset if they see these old station stamps.'],
        ['I need solid timing numbers on how long this crater stays hot before anyone sends a rescue plane.']
      ],
      afterBench: {
        'q5-half-gone': [
          ['Clear timing numbers make my report impossible for any office to wave off as rumor.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why did you agree to write the council report?',
        say: [          'Because I believed the neat speeches on Four Guilds posters. Seeing a patched bed in this crater shook that picture loose.',
          'Benedikt handed me a frayed crew list yesterday, and I stayed awake reading names till dawn.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the truth change your job?',
        say: [          'Filing an honest report might end my job. Filing a lie leaves those families stranded another decade.',
          'I never expected a trip across fourteen worlds to point right back at my own desk.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-half-gone' },
        ask: 'What numbers do you need for the rescue file?',
        say: [          'Directors will claim the crater’s safe next month if I bring guesses instead of real timing.',
          'Work out the half-life numbers so we can demand housing and medical care for every returning worker.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-half-gone' },
        ask: 'Will you still send the honest report?',
        say: [          'I sent three copies already, including one around the council desk. Nobody hides five cut-off stations anymore.',
          'Thanks for forcing the truth onto paper.'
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
        ['I walk the ash rim morning and night waving curious people back off warm radioactive ground.'],
        ['Someone dropped a worn radiation badge by the fence with no name printed on it.'],
        ['Knowing why old rock stays warm decades after shutoff stops people from camping beside the cracks.']
      ],
      afterBench: {
        'q1-still-warm': [
          ['Once campers knew why that rock keeps giving off heat, they packed up behind the safe line.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you walked Cinder Halo’s rim?',
        say: [          'Ten dry seasons after the old survey pulled out. I liked hearing gravel crunch under wide stars.',
          'Then steam rose out of the crater again, and I knew somebody had nowhere warmer to go.'
        ]
      },
      {
        id: 'impact',
        ask: 'What scares you most patrolling alone?',
        say: [          'Finding signs someone huddled by the warm vents just to get through frost without heating oil.',
          'It stopped feeling like chasing trespassers the morning I saw child-sized boots beside the trail.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-still-warm' },
        ask: 'Why do people wander onto the warm ash?',
        say: [          'They assume warm rock after all these years is just harmless sunlight trapped underground.',
          'Check that sample so I can post warnings people actually respect.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-still-warm' },
        ask: 'Is the crater rim clear now?',
        say: [          'Every tent moved behind the yellow markers before dark. I even saw Nadia bringing extra blankets down the trail.',
          'Thanks for helping everyone walk off this rock alive.'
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
      'Someone dropped a radiation badge near the reactor building after its strap broke.',
      'Could you bring it back? Every badge has to be scanned, and this one was never turned in.'
    ],
    remind: [
      'Check the open ground near the reactor building for a small badge on a broken strap.'
    ],
    thanks: [
      'There’s no name on it, so it isn’t one of ours. A Fifth Guild worker walked right beside the core.',
      'Our radiation monitor will scan it tonight.'
    ],
    note: {
      title: 'Cinder Halo · Ranger\'s Find',
      speaker: 'Aldo Penhale',
      text: 'An unlabeled radiation badge found near the reactor building, showing an unauthorized Fifth Guild worker entered the core area.'
    }
  }
});
