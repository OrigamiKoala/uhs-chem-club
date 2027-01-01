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
    bio: 'Leads the tunnel rescue while keeping crews calm as air runs low.',
    helpsWith: ['q1-joins', 'q12-unlike', 'boss-warden'],
    schedule: [
      { post: 'stake-marker-1', act: 'look', for: [20, 30] },
      { post: 'broken-column-1', act: 'idle', for: [15, 25] },
      { post: 'cable-mast-1', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['The blast hit right at shift change, when the tunnel was fullest. I haven’t taken my helmet off in two days.'],
        ['We ran air pipes through the rubble so the trapped miners keep breathing while we clear the rock.'],
        ['Nobody steps past that tape alone. I won’t lose a rescuer on top of the crew inside.']
      ],
      afterBench: {
        'q1-joins': [
          ['Once we knew which rock crumbles and which holds, my crew braced the north tunnel safely.']
        ],
        'q12-unlike': [
          ['We know what was eating the filters. I sleep a bit better with the alarms on.']
        ]
      },
      afterClue: {
        clue_ligar_scorch: [
          ['Hard volcanic rock cut smooth like glass. The heat they used scared every miner on this ridge.'],
          ['Once that machine stopped, we pushed past the scorched seam and heard our crew shouting back.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you run rescue crews?',
        say: [          'Fifteen years on quarry collapses and vent fires. I still remember every face I pulled from the dust.',
          'My voice gave out shouting commands last night, but Petra and Gus won’t let me take a break alone.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the blast hit you personally?',
        say: [          'My oldest friend from apprenticeship is behind that wall, and so is Gus’s youngest boy.',
          'The Fifth Guild melted rock right across the only exit without even firing a warning flare.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-joins' },
        ask: 'What holds back the rescue team?',
        say: [          'Some seams crumble under the jackhammer while others hold firm. One wrong cut brings the roof down on us.',
          'Check how that broken stone holds together so we brace the safe wall first.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-joins' },
        ask: 'Are the braces holding?',
        say: [          'The timbers haven’t budged since we moved them. We cleared four more yards toward the tapping before dawn.',
          'Every yard closer counts. Thank you.'
        ]
      }
    ]
  },
  {
    id: 'ligar-miner', name: 'Petra Vos', role: 'Shift miner', model: 'crew-f101',
    bio: 'Taps the air pipe every hour waiting for her trapped shift partners.',
    helpsWith: ['q3-distance', 'q5-resonance', 'q13-cells'],
    schedule: [
      { post: 'arch-1', act: 'idle', for: [40, 60] },
      { post: 'stack-1', act: 'idleShift', for: [15, 25] },
      { post: 'slab-yard-1', act: 'look', for: [20, 30] }
    ],
    task: 'ligar-tag',
    talk: {
      default: [
        ['Half my shift is still behind that wall. I tap the air pipe every hour, and they tap back so I know they’re okay.'],
        ['I stepped out ten minutes before the blast to grab a gasket. My coat is still hanging inside.'],
        ['My knuckles are raw from tapping steel, but stopping feels like giving up on them.']
      ],
      afterBench: {
        'q3-distance': [
          ['Now we know how tough the rock is, so we can wedge our jacks without setting off a slide.']
        ],
        'q5-resonance': [
          ['Every reading lines up with the air pipe logs now. My partners still tap back every hour.']
        ],
        'q13-cells': [
          ['Every bar’s got a tag again, and I stamped the numbers in this time.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why were you outside during the blast?',
        say: [          'I forgot a spare washer in the shed and walked out swearing at myself. Ten seconds later the ground shook.',
          'My partner Maren waved me off and said she’d start the drill. I owe her my life.'
        ]
      },
      {
        id: 'impact',
        ask: 'What is the hardest part right now?',
        say: [          'Waiting by this cold pipe and listening to faint knocks from friends I ate lunch with two days ago.',
          'The Fifth Guild didn’t leave a map or anything. They blew our tunnel and vanished over the ridge.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-distance' },
        ask: 'How can I help reach them?',
        say: [          'Our cutting gear tears through the rock unevenly because we guessed wrong on how hard it is to break.',
          'Check how tough the stone really is so we can open the seam without shaking their roof.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-distance' },
        ask: 'Did you hear back on the pipe?',
        say: [          'Three sharp taps a minute ago. Loud enough that Gus dropped his shovel and grinned.',
          'We’re getting closer. Thanks for the steady help.'
        ]
      }
    ]
  },
  {
    id: 'ligar-surveyor', name: 'Anselm Ruiz', role: 'Surveyor', model: 'crew-m101',
    bio: 'Maps every cracked basalt column so rescue teams stay out from under slides.',
    helpsWith: ['q2-lattice', 'q8-hybrid', 'q14-ionic'],
    schedule: [
      { post: 'substation-1', act: 'idleShift', for: [20, 30] },
      { post: 'crusher-house-1', act: 'look', for: [15, 25] },
      { post: 'scale-house-1', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['I pound wooden stakes beside every crack in the cliff. If one shifts overnight, the whole rock face is moving.'],
        ['The tunnel mouth was cut smooth like window glass. Normal blasting leaves jagged edges.'],
        ['If we line that shaft with the wrong material, heat or power could travel right down onto wet hands.']
      ],
      afterBench: {
        'q2-lattice': [
          ['Now we know which lining handles the heat without sending a shock down to the crew.']
        ],
        'q8-hybrid': [
          ['Your rock check kept us from trusting weak stone in the shaft.']
        ],
        'q14-ionic': [
          ['I’ve still got the pieces in a jar. Now I can write what they are on the lid.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you learn to read basalt rock?',
        say: [          'My mother taught geology at a small school on the coast. She sent me off with a pocket hammer and a notebook.',
          'This canyon used to be peaceful before the blast, just wind across the stone.'
        ]
      },
      {
        id: 'impact',
        ask: 'What did the blast do to your survey?',
        say: [          'Every line I spent six months marking shifted after the blast. My cliff map went useless in one flash.',
          'I barely slept restaking safe ground before the rescue trucks rolled over loose ledges.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-lattice' },
        ask: 'What do the diggers need from the quarry lab?',
        say: [          'We need to cover the hot cut wall before lowering miners back past it.',
          'Check the metals and liners so we pick one that handles heat without shocking anyone on the rope.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-lattice' },
        ask: 'Is the new lining holding?',
        say: [          'Every stake stayed right where I drove it overnight, and the cover feels cool outside.',
          'Hollis can finally send the second shift in without worrying.'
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
        ['When those miners come up, they’ll be cold, thirsty, and rattled. I’m warming wool blankets by the truck exhaust.'],
        ['Fine stone dust wrecks lungs fast. I keep yelling at Gus to tighten his mask strap.'],
        ['Strange gas is leaking out of the cracked wall. I need to know what’s dangerous and whether oxygen is still getting down.']
      ],
      afterBench: {
        'q4-dots': [
          ['Your test on the leaking gas showed me which filter cartridges to pack for the rescue team.']
        ],
        'q9-orbitals': [
          ['That magnet check proves oxygen is still reaching the pocket below. I finally let out a breath.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What brought you out to a quarry?',
        say: [          'I trained at a crowded city clinic where nobody knew your name. Out here, every scrape belongs to a neighbor.',
          'Petra brings me wild tea leaves when the hills turn green. I’m not leaving till every miner walks out okay.'
        ]
      },
      {
        id: 'impact',
        ask: 'How stretched is your med tent?',
        say: [          'Half my oxygen tanks are running low patching the leaking air lines, and two diggers already collapsed coughing.',
          'The Fifth Guild cut straight into a pressurized pocket with no warning to anyone nearby.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-dots' },
        ask: 'What do you need tested in the leaking gas?',
        say: [          'My filter cartridges only block certain gases. Guessing blind wastes our last clean ones.',
          'Check what’s leaking out so we send the diggers in wearing the right masks.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-dots' },
        ask: 'Are the rescuers safe breathing now?',
        say: [          'Nobody came up coughing off the last shift. I even caught Hollis resting his head on a crate for ten minutes.',
          'You kept the people pulling everyone out safe.'
        ]
      }
    ]
  },
  {
    id: 'ligar-carter', name: 'Gus Tamm', role: 'Ore carter', model: 'hand-m112',
    bio: 'Hauls rubble nonstop because his youngest son is trapped behind the wall.',
    helpsWith: ['q6-shape', 'q10-angles'],
    schedule: [
      { post: 'guard-hut-1', act: 'idle', for: [20, 30] },
      { post: 'drum-stack-1', act: 'idleShift', for: [15, 25] },
      { post: 'hauler-1', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['My boy Tomas is inside that tunnel. It was his third shift, and I talked him into taking this job.'],
        ['Every cart of broken rock I haul out puts me one foot closer to seeing him again.'],
        ['People said the blast lit the whole valley white for a second. I ran barefoot from the camp house in the dark.']
      ],
      afterBench: {
        'q6-shape': [
          ['Once we knew how the gas behaves, we aimed our vent fans right into the pocket. The air’s clearing now.']
        ],
        'q10-angles': [
          ['The label on that drum is right now. I checked it before I lifted it.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did your son end up on that shift?',
        say: [          'He just turned eighteen and saved up for mechanic school. I told him quarry wages beat city errands.',
          'If I’d listened to his mom, he’d be home fixing our old truck instead of trapped in the dark.'
        ]
      },
      {
        id: 'impact',
        ask: 'How are you holding up through the dig?',
        say: [          'My hands blistered through two pairs of gloves. I can’t stop hauling carts because stopping makes me imagine the worst.',
          'Whoever set that blast stole two nights of my boy’s life and broke half this quarry.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-shape' },
        ask: 'What helps speed up the tunnel job?',
        say: [          'Our fans keep blowing the leaking gas back toward the miners because we keep guessing wrong.',
          'Check how that gas moves so Nkem can aim the blowers the right way.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-shape' },
        ask: 'Is the fan clearing the air now?',
        say: [          'The air’s finally moving cleanly through the tunnel. Petra even heard my boy whistle our tune up the pipe.',
          'I’m buying you the biggest dinner on Ligar once he walks out.'
        ]
      }
    ]
  },
  {
    id: 'ligar-guard', name: 'Ivo Strand', role: 'Gate guard', model: 'watch-m171',
    bio: 'Walks the ridge bracing timbers after saboteurs bypassed his gate.',
    helpsWith: ['q7-polarity', 'q11-deficient'],
    schedule: [
      { post: 'ore-cart-1', act: 'idleShift', for: [20, 30] },
      { post: 'conveyor-1', act: 'look', for: [15, 25] },
      { post: 'water-tower-1', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Nobody came past my gate that night. They climbed down the back ridge where the fence stops.'],
        ['I check every timber brace myself now. Gus nearly collapsed trying to lift a fallen beam alone.'],
        ['Leaking gas keeps sticking to our electric rescue lifts, and I’m worried about sparks near the tunnel mouth.']
      ],
      afterBench: {
        'q7-polarity': [
          ['Now that we know which gas clings to charged metal, we stopped running sparks right beside the lift line.']
        ],
        'q11-deficient': [
          ['No more white stuff by my chair. I look for it every time I sit down.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you watched this gate?',
        say: [          'Eight quiet winters. Usually the worst trouble is a loose rock bouncing off a truck bumper.',
          'My knees hate the damp air, but I know every bootprint on the gravel by heart.'
        ]
      },
      {
        id: 'impact',
        ask: 'What bothered you most about that night?',
        say: [          'They knew my patrol times to the minute. Sneaking in behind a sleeping camp to trap miners is rotten.',
          'I carry two flashlights now and skip breaks until everyone behind that rock walks out alive.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q7-polarity' },
        ask: 'Why are the lifts unsafe to run?',
        say: [          'Our electric lifts spark faintly when damp gas pools right next to the drum.',
          'Check which leaking gases stick to metal tools so we can keep that lift line safe.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q7-polarity' },
        ask: 'Is the rescue lift running safely?',
        say: [          'It’s been safe since your check. We pulled out two loaded rock skips without a spark.',
          'It’s good having someone check the danger before sending us in.'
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
      'Every miner hangs a brass name tag on our board going in and takes it off coming out.',
      'One tag fell off near the big rubble pile. Could you grab it so we know who’s safe?'
    ],
    remind: [
      'Check by the rubble pile near the tall stone columns. It’s a small brass tag.'
    ],
    thanks: [
      'That’s old Dunmore’s tag. He got out before the blast, so he’s safe.',
      'One less person down there. Thanks.'
    ],
    note: {
      title: 'Ligar · Miner Check-In Board',
      speaker: 'Petra Vos',
      text: 'A miner\'s brass name tag found near the rubble pile. Its owner walked out before the blast and is safe.'
    }
  }
});
