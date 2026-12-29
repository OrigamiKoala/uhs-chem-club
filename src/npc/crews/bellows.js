/**
 * bellows.js — the crews who run the fuel tanks on the cloud deck (Bellows, unit04). Pure data, no THREE.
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
  'real-1': { pos: [62.75, -67.75], look: [-2, 60] },
  'speed-2': { pos: [-72.75, 84.75], look: [-2, 60] },
  'mixtures-3': { pos: [51.75, 42.75], look: [-2, 60] },
  'ideal-4': { pos: [-38.75, -51.25], look: [-2, 60] },
  'speed-5': { pos: [-0.75, 92.75], look: [-2, 60] },
  'knocks-6': { pos: [-65.75, 14.25], look: [-2, 60] },
  'laws-7': { pos: [16.75, -14.25], look: [0, 0] },
  'laws-8': { pos: [-7.75, 36.75], look: [0, 0] },
  'mixtures-9': { pos: [19.75, 61.75], look: [-2, 60] },
  'mixtures-10': { pos: [50.75, 8.25], look: [-2, 60] },
  'real-11': { pos: [43.25, -42.25], look: [-2, 60] },
  'speed-12': { pos: [-18.75, 66.75], look: [-2, 60] },
  'ideal-13': { pos: [-10.75, -64.25], look: [-2, 60] },
  'speed-14': { pos: [-45.25, 79.25], look: [-2, 60] },
  'knocks-15': { pos: [-55.25, 38.75], look: [-2, 60] },
  'real-16': { pos: [70.25, -42.25], look: [-2, 60] },
  'mixtures-17': { pos: [22.75, 86.75], look: [-2, 60] },
  'laws-18': { pos: [15.25, -36.25], look: [0, 0] }
});

export const CREW = Object.freeze([
  {
    id: 'bellows-master', name: 'Odile Farrow', role: 'Deck master', model: 'town-f009',
    bio: 'Runs the fuel platform that heats her elderly parents’ town below.',
    helpsWith: ['q3-ideal', 'boss-compressor'],
    schedule: [
      { post: 'speed-12', act: 'look', for: [20, 30] },
      { post: 'speed-14', act: 'idle', for: [15, 25] },
      { post: 'speed-5', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['This deck heats every town under the clouds, including the brick row where my parents sleep.'],
        ['The Fifth Guild wedged our valves shut and smashed the gauges in one night. We have to bleed each tank slowly.'],
        ['Every hour those planes stay grounded, the frost gets closer to the kitchens down below.']
      ],
      afterBench: {
        'q3-ideal': [
          ['Once we knew how much gas was inside without forcing the valve, we made our first safe fuel run.']
        ]
      },
      afterClue: {
        clue_bellows_warm: [
          ['Twelve freezing days and that tank is still hot to the touch. Nothing we’ve ever stored up here does that.'],
          ['At least the towns below have heating fuel moving again tonight.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Who is waiting for fuel down below?',
        say: [          'My mom and dad live three tiers down near the valley clinic. They’re too frail for the thin air up here.',
          'I took this job so their stoves wouldn’t run dry in winter. It hurts watching the planes sit chained.'
        ]
      },
      {
        id: 'impact',
        ask: 'How badly did the sabotage hurt the deck?',
        say: [          'They jammed every main valve with steel wedges. Without gauges, guessing the pressure could rip a tank open.',
          'My mom radioed yesterday asking if she should burn furniture. I promised her we’d get fuel down there.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-ideal' },
        ask: 'How can we safely restart fuel transfers?',
        say: [          'Before Lennart flies a load down, we need to know how much gas is in each tank without forcing the valve.',
          'Figure out the amount carefully so nobody risks a burst line.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-ideal' },
        ask: 'Are the valley towns warm yet?',
        say: [          'The first tank cleared and two planes landed below before dusk. My mom sent a recipe card back up with Lennart.',
          'I can finally stop pacing the rail up here.'
        ]
      }
    ]
  },
  {
    id: 'bellows-valves', name: 'Kasimir Lund', role: 'Valve hand', model: 'crew-m103',
    bio: 'Lost feeling in his left hand freeing frozen valves after the sabotage.',
    helpsWith: ['q2-laws'],
    schedule: [
      { post: 'real-1', act: 'idle', for: [20, 30] },
      { post: 'real-16', act: 'idleShift', for: [15, 25] },
      { post: 'real-11', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Pop a pressure valve too fast in freezing wind and the joint freezes solid in seconds.'],
        ['They jammed every wheel with the same steel wedges. Whoever did it meant to shut us down completely.'],
        ['I keep listening for a hiss along the pipe. One split seam and we’re in real trouble.']
      ],
      afterBench: {
        'q2-laws': [
          ['Checking how the cold affects tank pressure kept me from prying open a live line blind.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you tended valves in the clouds?',
        say: [          'Ten years swaying above the fog. You learn which pipes sound fine and which whine when ice builds up.',
          'Corin and I play cards in the shack on breaks so neither of us freezes alone.'
        ]
      },
      {
        id: 'impact',
        ask: 'Did the jammed valves injure anyone?',
        say: [          'Frostbite got two fingers on my left hand while I fought a jammed collar before dawn.',
          'I hate guessing whether the cold made the tank safer or hid a spike.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-laws' },
        ask: 'What should we verify before clearing a valve?',
        say: [          'Odile won’t let me put a wrench on it till we know how cold weather affects pressure inside a sealed tank.',
          'Check that first so I keep the rest of my fingers.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-laws' },
        ask: 'How is your hand doing now?',
        say: [          'It’s wrapped warm and healing up. Once we knew the real drop, we loosened three jammed valves without a single burst.',
          'Thanks for making sure we checked first.'
        ]
      }
    ]
  },
  {
    id: 'bellows-gauges', name: 'Yusra Malik', role: 'Gauge clerk', model: 'lab-f153',
    bio: 'Kept careful pressure logs until saboteurs shattered every dial on her shift.',
    helpsWith: ['q1-knocks'],
    schedule: [
      { post: 'ideal-4', act: 'idleShift', for: [20, 30] },
      { post: 'ideal-13', act: 'look', for: [15, 25] },
      { post: 'laws-18', act: 'idle', for: [20, 30] }
    ],
    talk: {
      default: [
        ['They smashed my main dials right off the pipes. There’s still glass crunching under my boots.'],
        ['I tap every old dial twice before trusting it. Cold sticks the needle faster than rust.'],
        ['Without real numbers from the gauges, my log doesn’t help much when a tank gets loud.']
      ],
      afterBench: {
        'q1-knocks': [
          ['Now that I see why heat makes the pressure jump, I can tell which tank is actually risky.']
        ],
        'q3-ideal': [
          ['Your math saved me from begging Odile to bleed a tank that was completely fine.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What made you take the gauge desk?',
        say: [          'I grew up watching my older brother fix ship boilers. He taught me steady notes save lives.',
          'I check each tank before sunrise with a thermos of tea so I don’t miss anything.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild sabotage affect you?',
        say: [          'They broke every dial I spent the season checking. Now I’m stuck listening to the pipe instead of reading numbers.',
          'Safety inspectors threatened to shut down my shift unless we explain why pressure keeps climbing.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-knocks' },
        ask: 'Why is the sealed tank climbing in pressure?',
        say: [          'With the glass smashed, I need to show everyone what’s actually pushing pressure up inside a tank.',
          'Check how heat and pressure move together so we stop guessing beside a loud tank.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-knocks' },
        ask: 'Are your watch logs back on track?',
        say: [          'I’m back in business. Odile taped your reading right beside my backup chart on the wall.',
          'I never thought a broken dial would make me this glad for careful notes.'
        ]
      }
    ]
  },
  {
    id: 'bellows-rigger', name: 'Corin Hale', role: 'Rigger', model: 'crew-m111',
    bio: 'Walks the swaying cables above the clouds keeping Bellows anchored.',
    helpsWith: ['q4-mixtures'],
    schedule: [
      { post: 'mixtures-3', act: 'look', for: [20, 30] },
      { post: 'mixtures-10', act: 'idle', for: [15, 25] },
      { post: 'mixtures-9', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['This whole deck hangs on steel cables over open cloud. You get used to the sway, never to the ice.'],
        ['Mixed gas hissed out of the damaged north vent before dawn. Nobody climbs out there without knowing what it is.'],
        ['If a heavy gas pools along the catwalk, my climbers pass out before they even smell it.']
      ],
      afterBench: {
        'q4-mixtures': [
          ['Once we knew how much each gas added to the pressure, I could clear the crew to climb the north cableway.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Are you ever scared working that high up?',
        say: [          'My first week, my knees locked up halfway along the beam. Now the clouds look calmer than city traffic.',
          'I send half my pay home to my sister’s farm. Knowing her roof stays dry keeps my clip latched tight.'
        ]
      },
      {
        id: 'impact',
        ask: 'What risk did the vent damage leave behind?',
        say: [          'Ice kept building on cables I couldn’t inspect while that damaged tank hissed right by the ladder.',
          'One rusted strand snapping in a gust drops someone into open sky.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-mixtures' },
        ask: 'What do you need known about the leaking vent?',
        say: [          'Three gases share that tank. I need to know how much pressure each one adds before sending climbers across.',
          'Check the mixed tank readings so we can clear the north cables safely.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-mixtures' },
        ask: 'Did you finish the cable check?',
        say: [          'Every bolt’s greased and checked before the wind picked up. My crew came down joking instead of coughing.',
          'Thanks for looking out for the people hanging off the edge.'
        ]
      }
    ]
  },
  {
    id: 'bellows-firewatch', name: 'Dace Morrow', role: 'Fire watch', model: 'fire-m134',
    bio: 'Guards against sparks on the fuel deck after losing his mentor to a leak.',
    helpsWith: ['q5-speed'],
    schedule: [
      { post: 'knocks-6', act: 'idle', for: [20, 30] },
      { post: 'knocks-15', act: 'idleShift', for: [15, 25] },
      { post: 'laws-8', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['One stray spark near a leak sends this whole deck up in flames. I never put my detector down.'],
        ['Snow melts right off that warm tank they left out here. I drew a wide chalk circle around it.'],
        ['My detector picks up movement, but I still need to know what’s leaking from that seam.']
      ],
      afterBench: {
        'q5-speed': [
          ['Timing that leak told us what gas was coming out fast enough to clear the area before the wind turned.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why are you so careful about stray sparks?',
        say: [          'Years ago on another deck, my mentor dropped a wrench near a quiet leak. He never walked off.',
          'I check my boots for grit every shift so steel never strikes a spark near fuel.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild scare you most?',
        say: [          'They cracked a seam downwind of our starter box and left that warm tank melting snow right beside it.',
          'I stood two shifts in freezing wind with an extinguisher because nobody knew what was leaking.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-speed' },
        ask: 'How can we tell what is leaking?',
        say: [          'I can hear the hiss, but I can’t tell if it’s heavy fuel or something harmless.',
          'Time how fast it escapes so I know whether to shut the whole deck down.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-speed' },
        ask: 'Did you get the leak sealed?',
        say: [          'We got it patched and tested spark-free. I finally took the extinguisher strap off and had some hot tea.',
          'I’m glad you take a hissing pipe seriously.'
        ]
      }
    ]
  },
  {
    id: 'bellows-courier', name: 'Lennart Voss', role: 'Cargo pilot', model: 'pilot-m167',
    bio: 'Flies heating fuel down to freezing valley towns when tanks pass checks.',
    helpsWith: ['q6-real'],
    schedule: [
      { post: 'speed-2', act: 'idleShift', for: [40, 60] },
      { post: 'mixtures-17', act: 'look', for: [15, 25] },
      { post: 'laws-7', act: 'idle', for: [20, 30] }
    ],
    task: 'bellows-tag',
    talk: {
      default: [
        ['My plane’s strapped down with frosted wings while families wait below for heating fuel.'],
        ['Two people in hoods rolled that warm tank right past my hangar door in the sleet.'],
        ['That packed tank stopped matching our old charts after they jammed it. I won’t haul a tank that could burst mid-flight.']
      ],
      afterBench: {
        'q6-real': [
          ['Once we checked how tightly packed gas behaves in that tank, I cleared the load and flew down to the valley.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What is the worst part of flying the cloud drop?',
        say: [          'Crosswinds off the lower ridge throw my plane sideways. Landing by the town stove yard is never easy.',
          'Still, kids wave mittens from the roof whenever I drop off warm fuel before dark.'
        ]
      },
      {
        id: 'impact',
        ask: 'Why are your planes still grounded?',
        say: [          'If an overpacked tank warms up on the way down, it tears open inside the clouds.',
          'Every day I miss a drop, Odile’s parents and half the school wrap up in coats indoors.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-real' },
        ask: 'What keeps the cargo tanks grounded?',
        say: [          'Our old rule of thumb stopped working once the gas was packed that tight. I need real numbers before loading it.',
          'Check that tank so I can fly this run safely.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-real' },
        ask: 'How did the flight go?',
        say: [          'It was a smooth drop with no alarms. People cheered the second my plane rolled into the yard.',
          'Thanks for checking the math before I climbed aboard.'
        ]
      }
    ]
  }
]);

/** The side task: no XP and nothing gated; the reward is the thanks and a note on the Case Board. */
export const TASKS = Object.freeze({
  'bellows-tag': {
    id: 'bellows-tag',
    worldId: 'unit04',
    giver: 'bellows-courier',
    item: { label: 'Stamped Cylinder Tag', kind: 'metal', pos: [13.75, 91.25] },
    ask: [
      'The night the tanks were jammed, I saw two people in hoods roll a strange sealed tank onto the deck.',
      'A metal tag fell off near the north airstrip. Could you grab it before the wind blows it away?'
    ],
    remind: [
      'Check the north edge near where the planes land. It’s a small steel tag.'
    ],
    thanks: [
      'There’s a triangle stamped in the steel, and none of the Four Guilds use that mark.',
      'That proves the Fifth Guild brought that warm tank up here themselves.'
    ],
    note: {
      title: 'Bellows · Pilot\'s Report',
      speaker: 'Lennart Voss',
      text: 'A steel tag from the sealed tank, stamped with the Fifth Guild\'s triangle mark. They brought the warm tank up here themselves.'
    }
  }
});
