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
    bio: 'Runs the cloud fuel platform that heats her elderly parents’ town below.',
    helpsWith: ['q3-ideal', 'boss-compressor'],
    schedule: [
      { post: 'speed-12', act: 'look', for: [20, 30] },
      { post: 'speed-14', act: 'idle', for: [15, 25] },
      { post: 'speed-5', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['This deck heats every town under the clouds, including the brick terrace where my elderly parents sleep.'],
        ['The Fifth Guild wedged our valves shut and smashed the gauges in one night. We have to bleed each tank slowly or lose the deck.'],
        ['Every hour those planes stay grounded, indoor frost creeps closer to the kitchens down below.']
      ],
      afterBench: {
        'q3-ideal': [
          ['Measuring the gas inside without popping a jammed valve gave us back our first safe fuel transfer.']
        ]
      },
      afterClue: {
        clue_bellows_warm: [
          ['Twelve freezing days and that cylinder still burns hot to the touch. Nothing we ever stored up here behaves like that.'],
          ['At least the towns below have heating fuel moving again tonight.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Who is waiting for fuel down below?',
        say: [          'My mother and father live three tiers down in the valley clinic row. They are too frail for thin cloud air now.',
          'I took this deck job so their stoves never ran dry in winter. It hurts watching the planes sit chained.'
        ]
      },
      {
        id: 'impact',
        ask: 'How badly did the sabotage hurt the deck?',
        say: [          'Matched steel wedges jammed every main valve. Without gauges, guessing pressure inside could rip a fuel tank open in front of my crew.',
          'My mother radioed yesterday asking if she should burn furniture wood. I promised her we would get gas moving.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q3-ideal' },
        ask: 'How can we safely restart fuel transfers?',
        say: [          'Before Lennart flies a supply flight load down, we have to know how much gas is sealed inside each tank without forcing the valve.',
          'Work out the tank amount honestly so nobody risks a burst line.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q3-ideal' },
        ask: 'Are the valley towns warm yet?',
        say: [          'First tank cleared and two planes landed down below before dusk. My mother sent a recipe card back up with Lennart.',
          'I can finally breathe out in the wind up here.'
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
        ['Pop a high-pressure valve too fast in freezing wind and the pipe joint locks into solid ice in seconds.'],
        ['They jammed every wheel with identical cut steel wedges. Whoever planned it meant to leave us staring at silent pipes.'],
        ['I keep listening for a faint hiss along the pipe line. One split seam sends us tumbling off the deck.']
      ],
      afterBench: {
        'q2-laws': [
          ['Checking how cold air should drop tank pressure stopped me from prying open a live line blind.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long have you tended valves in the clouds?',
        say: [          'Ten years swaying above fog. You learn which pipes sing warm and which whine when ice creeps inside.',
          'Corin and I trade shifts playing cards in the warm shack so neither of us freezes alone on the rail.'
        ]
      },
      {
        id: 'impact',
        ask: 'Did the jammed valves injure anyone?',
        say: [          'Frostbite nipped two fingers on my left hand while I wrestled a wedged steel collar before dawn.',
          'The worst part is guessing whether freezing wind drops pressure enough to work safely or hides a dangerous surge.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q2-laws' },
        ask: 'What should we verify before clearing a valve?',
        say: [          'Odile needs proof of how cold air changes gas pressure inside a sealed tank before I lay a wrench on it.',
          'Check the cold-weather pressure rule so I keep the rest of my fingers intact.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q2-laws' },
        ask: 'How is your hand doing now?',
        say: [          'Wrapped warm and healing fine. Knowing the real pressure drop let us loosen three jammed valves with zero bursts.',
          'Thanks for keeping the wrench work honest.'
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
        ['They smashed my main glass dials right off their fittings. Glass dust is still crunching beneath my boots.'],
        ['I tap every old dial twice before trusting a reading. Cold sticks needles faster than rust ever does.'],
        ['Without real numbers from the gauges, my pressure log feels useless when a tank starts humming too loud.']
      ],
      afterBench: {
        'q1-knocks': [
          ['Seeing why temperature climbs with faster hits helped me spot which tank was really dangerous.']
        ],
        'q3-ideal': [
          ['Calculating the gas inside saved me from begging Odile to bleed a healthy tank early.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What made you take the gauge desk?',
        say: [          'I grew up watching my older brother fix ship boilers. He taught me steady notes save lives faster than brute strength.',
          'I check each tank before sunrise with a thermos of spiced tea so nothing slips past sleepy eyes.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild sabotage affect you?',
        say: [          'They cracked every gauge I calibrated all season. Now I stand by the line straining my ears instead of reading numbers.',
          'Safety reviewers threatened to ground my whole watch unless we explain why the pressure keeps climbing.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q1-knocks' },
        ask: 'Why is the sealed tank climbing in pressure?',
        say: [          'With the dial glass shattered, I need to show the crew what actually drives pressure up inside a tank.',
          'Check the temperature and pressure behavior so we stop guessing beside a humming tank.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q1-knocks' },
        ask: 'Are your watch logs back on track?',
        say: [          'Back up and trusted. Odile taped your reading right beside my backup chart on the deckhouse wall.',
          'Never thought a broken dial could make me so grateful for careful work.'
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
        ['This whole platform hangs from heavy steel cables over open cloud. You get used to swaying, never to ice weight.'],
        ['Mixed gas hissed out of the damaged north vent before dawn. Nobody climbs near a mixed tank without knowing what sits inside.'],
        ['If an extra heavy gas builds up low along the catwalk, my climbers pass out before smelling anything.']
      ],
      afterBench: {
        'q4-mixtures': [
          ['Sorting out how much pressure each gas brings cleared us to walk the north cableway again.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Are you ever scared working that high up?',
        say: [          'First week my knees locked solid halfway along the north truss. Now the clouds look calmer than city traffic.',
          'I send half my hazard pay home to my sister’s farm. Knowing her barn roof stays dry keeps my clip latched tight.'
        ]
      },
      {
        id: 'impact',
        ask: 'What risk did the vent damage leave behind?',
        say: [          'Ice kept piling onto cables I could not inspect while the mixed gas tank hissed blindly beside the ladder.',
          'One rusted strand snapping in a gust puts every crew member on this platform into open sky.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q4-mixtures' },
        ask: 'What do you need known about the leaking vent?',
        say: [          'Three gases share that tank. I need to know how much pressure each one adds before ordering my climbers across the beam.',
          'Check the mixed tank readings so we clear the north cables safely.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q4-mixtures' },
        ask: 'Did you finish the cable check?',
        say: [          'Every bolt greased and cleared before wind picked up. My crew came down grinning instead of coughing.',
          'You looked out for the folk hanging off the edge of the deck.'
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
        ['One stray spark near a leaking tank takes this whole platform straight into the clouds. I never put my detector down.'],
        ['Snow melts right off that warm cylinder they left on deck. I keep my chalk line drawn wide around it.'],
        ['My detector catches motion, though I need to know which gas is escaping from that hissing seam.']
      ],
      afterBench: {
        'q5-speed': [
          ['Timing that leak named the escaping gas fast enough to seal the spark zone before wind shifted.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Why are you so careful about stray sparks?',
        say: [          'Years ago on a smaller machine, my mentor dropped an iron wrench beside a silent leak. He never walked off that deck.',
          'Every time I pull a shift here, I check my boots for grit so steel never kisses spark near fuel.'
        ]
      },
      {
        id: 'impact',
        ask: 'How did the Fifth Guild scare you most?',
        say: [          'They cracked a seam downwind of our ignition housing and left a hot mystery cylinder melting snow right beside it.',
          'For two shifts I stood awake in freezing wind holding a foam extinguisher because nobody could name the leaking gas.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q5-speed' },
        ask: 'How can we tell what is leaking?',
        say: [          'I can hear the vent hiss, though I cannot see whether it is heavy fuel or a lighter harmless gas.',
          'Time how fast it slips through the opening so I know whether to shut down the whole deck.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q5-speed' },
        ask: 'Did you get the leak sealed?',
        say: [          'Patched tight and tested spark-free. I finally unclipped the extinguisher strap and drank something hot.',
          'Good knowing you respect a hissing pipe.'
        ]
      }
    ]
  },
  {
    id: 'bellows-courier', name: 'Lennart Voss', role: 'Skiff pilot', model: 'pilot-m167',
    bio: 'Flies heating fuel down to freezing valley towns when tanks pass inspection.',
    helpsWith: ['q6-real'],
    schedule: [
      { post: 'speed-2', act: 'idleShift', for: [40, 60] },
      { post: 'mixtures-17', act: 'look', for: [15, 25] },
      { post: 'laws-7', act: 'idle', for: [20, 30] }
    ],
    task: 'bellows-tag',
    talk: {
      default: [
        ['My small plane sits strapped to the yard with frozen wings while families wait below for heating fuel.'],
        ['Two hooded figures rolled that warm cylinder right past my hangar door in the sleet.'],
        ['The tight-packed storage tank stopped obeying our old rules after they jammed it. I refuse to haul a tank that might burst mid-flight.']
      ],
      afterBench: {
        'q6-real': [
          ['Seeing how compressed gas behaves inside a cramped tank let me clear the small plane load and launch for the valley.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'What is the worst part of flying the cloud drop?',
        say: [          'Crosswinds off the lower ridge throw my small plane sideways like paper. Landing beside the town stove yard feels like threading a needle.',
          'Still, kids wave mittens from the roof whenever I bring warm fuel canisters down before sundown.'
        ]
      },
      {
        id: 'impact',
        ask: 'Why are your planes still grounded?',
        say: [          'If a tank stuffed past its limit heats up during descent, the tank tears open inside cloud cover.',
          'Every day I miss a drop, Odile’s parents and half the valley school wrap in coats indoors.'
        ]
      },
      {
        id: 'help',
        when: { beforeBench: 'q6-real' },
        ask: 'What keeps the cargo tanks grounded?',
        say: [          'Our quick rule broke once the gas was tightly compressed. We need real gas numbers before I strap it aboard.',
          'Check the compressed tank so I can fly this run safely.'
        ]
      },
      {
        id: 'after',
        when: { bench: 'q6-real' },
        ask: 'How did the flight go?',
        say: [          'Smooth drop, zero frost alarms. Townfolk cheered as soon as the small plane bumped the concrete yard.',
          'Thank you for checking the math before letting me climb aboard.'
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
      'The night the tanks were jammed, I saw two hooded figures roll a strange sealed cylinder onto the platform.',
      'A metal tag fell off it near the north airstrip. Could you grab it before the wind blows it away?'
    ],
    remind: [
      'Check the north edge near where the planes land. It is a small steel tag.'
    ],
    thanks: [
      'There is a triangle stamped right into the steel, and none of the Four Guilds use that mark.',
      'That proves the Fifth Guild brought that warm cylinder here themselves.'
    ],
    note: {
      title: 'Bellows · Shuttle Pilot\'s Report',
      speaker: 'Lennart Voss',
      text: 'A steel tag from the sealed cylinder, stamped with the Fifth Guild\'s triangle mark. Fifth Guild workers brought the warm cylinder here themselves.'
    }
  }
});
