/**
 * ligar.js — the miners of the basalt pass and the crew digging out the buried tunnel (Ligar, unit03). Pure data, no THREE.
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
  'arch-1': { pos: [-67.25, -19.25], look: [-63.96, -34.71] },
  'colonnade-1': { pos: [-49.25, 45.75], look: [-45.49, 36.7] },
  'spoil-heap-1': { pos: [-42.75, 19.75], look: [-37.84, 18.79] },
  'broken-column-1': { pos: [-10.75, 25.25], look: [-14, 24] },
  'conveyor-1': { pos: [-28.25, -29.25], look: [-24.5, -31] },
  'ore-cart-1': { pos: [-19.25, -39.25], look: [-20, -37] },
  'guard-hut-1': { pos: [12.25, -17.75], look: [15, -16] },
  'hauler-1': { pos: [12.25, 8.75], look: [15.1, 4.62] },
  'drum-stack-1': { pos: [14.25, -7.25], look: [13.17, -4.87] },
  'shed-1': { pos: [-20.25, 28.25], look: [-26.03, 28.82] },
  'stack-1': { pos: [-39.75, -26.25], look: [-44.94, -22.5] },
  'water-tower-1': { pos: [-14.25, 4.75], look: [-18, 4] },
  'cable-mast-1': { pos: [-4.25, 18.25], look: [-4, 16] },
  'stake-marker-1': { pos: [-0.25, 33.75], look: [0, 32] },
  'slab-yard-1': { pos: [-39.75, -8.75], look: [-36, -2] },
  'crusher-house-1': { pos: [39.25, 0.75], look: [31.6, -4] },
  'scale-house-1': { pos: [31.75, 4.75], look: [27.5, 9.8] },
  'substation-1': { pos: [55.25, 12.25], look: [47.5, 11.3] }
});

export const CREW = Object.freeze([
  {
    id: 'ligar-chief', name: 'Hollis Brandt', role: 'Rescue chief', model: 'fire-m138',
    bio: 'Leads the tunnel rescue while keeping crews calm through dwindling air.',
    helpsWith: ['q1-joins', 'boss-warden'],
    schedule: [
      { post: 'stake-marker-1', act: 'look', for: [20, 30] },
      { post: 'broken-column-1', act: 'idle', for: [15, 25] },
      { post: 'cable-mast-1', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['The blast hit right at shift change, when the tunnel was fullest. I have not taken my helmet off in two days.'],
        ['We ran air pipes through the rubble so trapped miners keep breathing while we clear each rock layer.'],
        ['Nobody steps past that tape alone. I refuse to lose a rescuer on top of the crew trapped inside.']
      ],
      afterBench: {
        'q1-joins': [
          ['Knowing which rock crumbles and which holds steady let my diggers brace the north drift safely.']
        ]
      },
      afterClue: {
        clue_ligar_scorch: [
          ['Solid volcanic rock sliced smooth like glass. The heat they used terrifies every miner on this ridge.'],
          ['Once that machine went silent, we finally pushed past the scorched seam and heard our crew shouting back.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you run rescue crews?',
        say: [          'Fifteen years on quarry collapses and vent fires. I still remember every face I pulled out from the dust.',
          'My voice gave out shouting commands last night, yet Petra and Gus refuse to let me sit down alone.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the blast hit you personally?',
        say: [          'My oldest friend from apprenticeship is behind that wall, along with Gus’s youngest boy.',
          'The Fifth Guild dropped a wall of melted basalt across the only exit without leaving so much as a warning flare.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-joins' },
        ask: 'What holds back the rescue team?',
        say: [          'Some rock seams shatter under the jackhammer while others lock solid. A wrong cut brings the roof down on my crew.',
          'Test how the broken stone binds together so we brace the safe wall first.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-joins' },
        ask: 'Are the braces holding?',
        say: [          'Solid as iron since we shifted the timbers. We cleared another four yards toward the tapping before dawn.',
          'Every yard closer is a gift. Thank you.'
        ]
      }
    ]
  },
  {
    id: 'ligar-miner', name: 'Petra Vos', role: 'Shift miner', model: 'crew-f101',
    bio: 'Taps the air pipe every hour waiting for her trapped shift partners.',
    helpsWith: ['q3-distance', 'q5-resonance'],
    schedule: [
      { post: 'arch-1', act: 'idle', for: [40, 60] },
      { post: 'stack-1', act: 'idleShift', for: [15, 25] },
      { post: 'slab-yard-1', act: 'look', for: [20, 30] }
    ],
    task: 'ligar-tag',
    talk: {
      default: [
        ['Half my shift is still behind that wall. I tap the air pipe every hour, and they tap back to prove they are breathing.'],
        ['I traded out of that shift ten minutes before the blast to fetch a gasket. My coat is still hanging inside.'],
        ['My knuckles are bruised raw from tapping steel, though stopping feels like giving up on them.']
      ],
      afterBench: {
        'q3-distance': [
          ['Knowing how tightly those bonds hold helps us judge where to wedge our jacks without triggering a slip.']
        ],
        'q5-resonance': [
          ['Every reading matches the air pipe logs now. My partners still tap back steady every hour.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why were you outside during the blast?',
        say: [          'I forgot a spare washer in the supply shed and walked out cursing myself. Ten seconds later the ground jumped under my boots.',
          'My partner Maren waved me off saying she would start the drill without me. I owe her my life.'
        ]
      },
      {
        id: 'impact',
        ask: 'What is the hardest part right now?',
        say: [          'Waiting by the cold pipe while listening to faint knocks from friends I ate lunch with two days ago.',
          'Nobody from the Fifth Guild left a map or an apology. They blew our drift and disappeared over the ridge.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-distance' },
        ask: 'How can I help reach them?',
        say: [          'Our cutting gear burns through rock unevenly because we misread how much energy each bond takes to break.',
          'Measure the bond strength so our jacks open the seam without shaking the miners’ roof.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-distance' },
        ask: 'Did you hear back on the pipe?',
        say: [          'Three sharp taps just a minute ago. Loud enough that Gus dropped his shovel and grinned.',
          'We are getting closer. Thank you for lending steady hands.'
        ]
      }
    ]
  },
  {
    id: 'ligar-surveyor', name: 'Anselm Ruiz', role: 'Surveyor', model: 'crew-m101',
    bio: 'Maps every cracked basalt column so rescue teams stay out from under slides.',
    helpsWith: ['q2-lattice', 'q8-hybrid'],
    schedule: [
      { post: 'substation-1', act: 'idleShift', for: [20, 30] },
      { post: 'crusher-house-1', act: 'look', for: [15, 25] },
      { post: 'scale-house-1', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I drive wooden stakes beside every crack in the cliff. One shifted stake overnight means the whole column is walking.'],
        ['The tunnel mouth was cut smooth like window glass. Normal quarry blasting leaves jagged edges.'],
        ['If we line the emergency shaft with the wrong material, extreme heat could conduct electricity right down onto wet hands.']
      ],
      afterBench: {
        'q2-lattice': [
          ['Now we know which lining resists extreme heat without carrying current down to the trapped crew.']
        ],
        'q8-hybrid': [
          ['Understanding how carbon arranges its bonds stopped us from trusting brittle rock samples in the shaft.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you learn to read basalt rock?',
        say: [          'My mother taught geology at a little coastal school. She sent me off with a pocket hammer and a notebook.',
          'This canyon looked peaceful before the blast, just wind whistling past tall stone columns.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the blast do to your survey?',
        say: [          'Every line I spent six months staking shifted after the Fifth Guild cut the pass. My cliff map went useless in one flash.',
          'I barely slept trying to restake safe ground before rescue trucks rolled over unstable ledges.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-lattice' },
        ask: 'What do the diggers need from the quarry lab?',
        say: [          'We must sleeve the hot cut wall before lowering miners back through it.',
          'Test the solids and alloys so we pick a liner that handles heat without passing shock down the rope.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-lattice' },
        ask: 'Is the new lining holding?',
        say: [          'Every stake stayed dead still overnight, and the liner reads cool on the outside.',
          'Hollis can finally send the second shift forward without flinching.'
        ]
      }
    ]
  },
  {
    id: 'ligar-medic', name: 'Nkem Ade', role: 'Field medic', model: 'medic-f154',
    bio: 'Treats dust-choked rescuers and prepares blankets for miners waiting below.',
    helpsWith: ['q4-dots', 'q9-orbitals'],
    schedule: [
      { post: 'colonnade-1', act: 'look', for: [20, 30] },
      { post: 'spoil-heap-1', act: 'idle', for: [15, 25] },
      { post: 'shed-1', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['When those miners come up, they will be freezing, dehydrated, and scared. I have wool blankets heated by the exhaust pipe.'],
        ['Fine stone dust tears up lungs fast. I keep yelling at Gus to tighten his mask strap when he forgets.'],
        ['Strange gas is seeping from the cracked wall. I need to know which gas threatens breathing and which carries oxygen down.']
      ],
      afterBench: {
        'q4-dots': [
          ['Knowing how the leaking carbon and oxygen share bonds showed me exactly what filter cartridges to pack for the rescue team.']
        ],
        'q9-orbitals': [
          ['That magnet check confirms oxygen is still making it down to the pocket below. I finally breathed easy myself.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What brought you out to a quarry?',
        say: [          'I trained in a crowded city clinic where nobody knew each other’s names. Out here, every scrape belongs to a neighbor.',
          'Petra brings me wild tea leaves when the hills turn green. I mean to see every last miner walk out healthy.'
        ]
      },
      {
        id: 'impact',
        ask: 'How stretched is your med tent?',
        say: [          'Half my oxygen tanks are running low patching the leaking vent lines, and two diggers already collapsed coughing.',
          'The Fifth Guild cut right through a pressurized pocket without warning anyone standing upwind.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-dots' },
        ask: 'What do you need tested in the leaking gas?',
        say: [          'My field cartridges handle different gases separately. Choosing blind wastes our last clean filters.',
          'Work out how the leaking atoms bond together so we send diggers in wearing the right masks.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-dots' },
        ask: 'Are the rescuers safe breathing now?',
        say: [          'Not a single coughing fit off the last shift. I even caught Hollis resting his head on a crate for ten minutes.',
          'You protected the people pulling everyone else out.'
        ]
      }
    ]
  },
  {
    id: 'ligar-carter', name: 'Gus Tamm', role: 'Ore carter', model: 'hand-m112',
    bio: 'Hauls rubble nonstop because his youngest son is trapped behind the wall.',
    helpsWith: ['q6-shape'],
    schedule: [
      { post: 'guard-hut-1', act: 'idle', for: [20, 30] },
      { post: 'drum-stack-1', act: 'idleShift', for: [15, 25] },
      { post: 'hauler-1', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['My boy Tomas is inside that tunnel. It was his third shift on the ore line, and I talked him into taking this job.'],
        ['Every cart of broken basalt I haul out puts me one foot closer to seeing his grin again.'],
        ['Folk said the blast lit the whole valley bright white for a heartbeat. I ran barefoot from the camp house in the dark.']
      ],
      afterBench: {
        'q6-shape': [
          ['Knowing the shape of the escaping gas let us aim our vent fans straight into the pocket. We are pulling cleaner air now.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did your son end up on that shift?',
        say: [          'He just turned eighteen and saved up for mechanic school. I told him quarry wages pay faster than city errands.',
          'If I had listened to his mother, he would be home tinkering with our old truck tonight instead of sitting in the dark.'
        ]
      },
      {
        id: 'impact',
        ask: 'How are you holding up through the dig?',
        say: [          'My hands blistered through two pairs of gloves. I refuse to stop moving carts because stopping lets me think the worst.',
          'Whoever set that blast stole two nights of my boy’s life and broke half this quarry’s heart.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-shape' },
        ask: 'What helps speed up the tunnel job?',
        say: [          'Our fans keep pushing the leaking gas back toward the miners whenever we guess its behavior wrong.',
          'Work out how those gas molecules are shaped so Nkem can position the blowers straight.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-shape' },
        ask: 'Is the fan clearing the air now?',
        say: [          'Clean draft straight through the drift. Petra even heard my boy whistle our family tune up the pipe.',
          'I am buying you the biggest meal on Ligar when he walks out of there.'
        ]
      }
    ]
  },
  {
    id: 'ligar-guard', name: 'Ivo Strand', role: 'Gate guard', model: 'watch-m171',
    bio: 'Walks the ridge bracing timbers after saboteurs bypassed his gate.',
    helpsWith: ['q7-polarity'],
    schedule: [
      { post: 'ore-cart-1', act: 'idleShift', for: [20, 30] },
      { post: 'conveyor-1', act: 'look', for: [15, 25] },
      { post: 'water-tower-1', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Nobody crossed my gate that night. They came down the back ridge rope line where the fences stop.'],
        ['I check every timber prop myself now. Gus nearly dropped from exhaustion trying to lift a fallen beam alone.'],
        ['Leaking gases keep clinging to our charged rescue lifts, threatening sparks right near the mine mouth.']
      ],
      afterBench: {
        'q7-polarity': [
          ['Spotting which leaking gases stick to charged metal stopped us from firing up a spark near the lift line.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you watched this gate?',
        say: [          'Eight quiet winters. Usually the biggest trouble is a stray rock bouncing off the truck bumper.',
          'My knees hate the damp air, though I know every bootprint on the gravel approach by heart.'
        ]
      },
      {
        id: 'impact',
        ask: 'What bothered you most about that night?',
        say: [          'They knew my patrol turn to the minute. Climbing down behind a sleeping camp to seal miners inside shows zero decency.',
          'Now I carry a double flashlight and skip breaks until every soul trapped behind that rock walks out alive.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q7-polarity' },
        ask: 'Why are the lifts unsafe to run?',
        say: [          'Our electric pullers spark faintly when wet gas pools right beside the drum housing.',
          'Figure out which leaking gases cling to charged tools so we keep the lift line clear.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q7-polarity' },
        ask: 'Is the rescue lift running safely?',
        say: [          'Clear and dry since you ran that check. We pulled out two loaded rock skips without a hitch.',
          'Good knowing someone actually checks the danger before ordering us forward.'
        ]
      }
    ]
  }
]);

/** The side task: no XP and nothing gated; the reward is the thanks and a note on the Case Board. */
export const TASKS = Object.freeze({
  'ligar-tag': {
    id: 'ligar-tag',
    worldId: 'unit03',
    giver: 'ligar-miner',
    item: { label: 'Brass Tally Tag', kind: 'metal', pos: [-0.25, 22.75] },
    ask: [
      'Every miner hangs a brass name tag on our board before entering the tunnel, and takes it off coming out.',
      'One tag fell off near the big pile of quarry rubble. Could you find it so we know who is safe?'
    ],
    remind: [
      'Look by the big rubble pile near the tall stone columns. It is a small brass name tag.'
    ],
    thanks: [
      'That is old Dunmore\'s tag. He made it out before the blast, so he is safe.',
      'That is one less miner trapped down there. Thank you.'
    ],
    note: {
      title: 'Ligar · Miner Check-In Board',
      speaker: 'Petra Vos',
      text: 'A miner\'s brass name tag found near the rubble pile. Its owner walked out before the blast and is safe.'
    }
  }
});
