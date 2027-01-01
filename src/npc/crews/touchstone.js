/**
 * touchstone.js — the staff of the old laboratory (Touchstone, unit15). Pure data, no THREE.
 *
 * Read by the world (`three/npc/attach.js` builds a `three/npc/crew.js` from it), the talk card
 * (`src/npc/talk.js`) and the checks (`tools/verify-npc.mjs`). Shapes as in `src/npc/tallow-crew.js`.
 * Posts are world [x, z], held by `verify:npc`: clear ground, reachable from the spawn, outside every
 * laboratory bench's bay. Most stand in the hall or between a laboratory's two benches, where the work is.
 *
 * WHAT THEY SAY. The laboratory tests whatever anyone sends it and takes nobody's side: its chemists never joined
 * a guild. Players may come at any point of the story, so nobody here knows how it ends. Lines never answer a
 * lab; a line that follows one (`afterBench`) speaks only once that lab is done, and only about what it meant.
 */

export const POSTS = Object.freeze({
  'hall-front': { pos: [1.9, -3.2], look: [0, 6] },
  'solutions': { pos: [7.5, -8], look: [10, -4.25] },
  'hall-titration': { pos: [-1.9, -12.5], look: [-6, -8] },
  'weighing': { pos: [6.9, -23.5], look: [10, -19.75] },
  'hall-weighing': { pos: [1.9, -19], look: [6, -23.5] },
  'separation': { pos: [-6.9, -23.5], look: [-10, -27.25] },
  'redox': { pos: [7.5, -39], look: [10, -35.25] },
  'hall-redox': { pos: [-1.9, -34], look: [-6, -39] },
  'hall-back': { pos: [1.9, -47], look: [6, -54.5] },
  'boiler-path': { pos: [15.25, -38.75], look: [25, -50] },
  'back-yard': { pos: [-1.75, -65], look: [25, -55] },
  'stores': { pos: [-18.5, -47.75], look: [-25, -52] },
  'porch': { pos: [3.25, 5.25], look: [0, 31] },
  'drive': { pos: [5.25, 21.75], look: [0, 46] },
  'field': { pos: [11.75, 37.25], look: [0, 46] }
});

export const CREW = Object.freeze([
  {
    id: 'touchstone-head', name: 'Beatrix Colm', role: 'Head chemist', model: 'lab-f152',
    bio: 'Signs every result the laboratory sends out, and answers for the ones that turn out wrong.',
    helpsWith: ['l01-standard', 'l02-color', 'l12-buffer', 'l16-two-ways'],
    schedule: [
      { post: 'hall-front', act: 'look', for: [20, 30] },
      { post: 'solutions', act: 'idle', for: [20, 30] },
      { post: 'hall-titration', act: 'idleShift', for: [15, 25] }
    ],
    talk: {
      default: [
        ['People send us a jar and a question. We send back a number, and how far to trust it.'],
        ['This laboratory is older than the guilds. It never joined any of them, and that is why all of them write to us.'],
        ['I would rather send a result late than send one I have to take back.']
      ],
      afterBench: {
        'l16-two-ways': [
          ['Two ways that share no step, and they agree. I signed that one without reading it twice.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How did you come to run this laboratory?',
        say: ['I washed glass here at sixteen. The head back then made me repeat one weighing until three in a row agreed.',
          'I hated it that day. I have made every new pair of hands do the same since.']
      },
      {
        id: 'impact',
        ask: 'Who sends you samples?',
        say: ['Mines, clinics, waterworks, and sometimes two people in the middle of an argument.',
          'Both sides accept our answer because neither one pays for it.']
      },
      {
        id: 'help',
        when: { beforeBench: 'l01-standard' },
        ask: 'Where should I begin?',
        say: ['The first door on the right as you come in. Making a solution properly is under everything else we do.',
          'After that you can take the rooms in any order you like.']
      },
      {
        id: 'after',
        when: { bench: 'l01-standard' },
        ask: 'Was my first solution good enough?',
        say: ['It is on the shelf with a date on it, and people are using it. That is all the praise anyone gets here.']
      }
    ]
  },
  {
    id: 'touchstone-weigher', name: 'Tadeo Lunn', role: 'Weigher', model: 'lab-m154',
    bio: 'Looks after the balances and the drying ovens, and will not be hurried.',
    helpsWith: ['l05-gravimetric', 'l08-purify', 'l14-shell'],
    schedule: [
      { post: 'weighing', act: 'idle', for: [20, 30] },
      { post: 'hall-weighing', act: 'idleShift', for: [15, 25] },
      { post: 'separation', act: 'look', for: [20, 30] }
    ],
    talk: {
      default: [
        ['Close the door gently, please. A draft is enough to move the last figure.'],
        ['Dry it, cool it, weigh it, and dry it again. When the number stops changing, it is dry.'],
        ['Most mistakes that reach my room were made with good arithmetic.']
      ],
      afterBench: {
        'l05-gravimetric': [
          ['Your powder weighed the same after another hour in the oven. I checked while you were at lunch.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Have you always done the weighing?',
        say: ['My father sold grain, and his scale was wrong in his favor. He knew it, and he never said so.',
          'I found out when I was nine. I think that is why I do this.']
      },
      {
        id: 'impact',
        ask: 'Why does a small mass matter so much?',
        say: ['A clinic made up a medicine from one of our results last winter. Being slightly out would have made somebody ill.']
      },
      {
        id: 'help',
        when: { beforeBench: 'l05-gravimetric' },
        ask: 'Is there something I can do in here?',
        say: ['There is a sample with sulfate in it on the near side, and nobody has had the patience for it.',
          'Bring some of your own, and do not skip the washing.']
      },
      {
        id: 'after',
        when: { bench: 'l05-gravimetric' },
        ask: 'Did the sulfate result go out?',
        say: ['It went this morning. A town had been drinking that water on somebody’s word, and now it has a number.']
      }
    ]
  },
  {
    id: 'touchstone-glass', name: 'Hesper Doyle', role: 'Glass keeper', model: 'town-f009',
    bio: 'Washes, checks, and mends every piece of glass in the building.',
    helpsWith: ['l03-titrate', 'l09-peroxide', 'l10-clock', 'l11-iodometry'],
    schedule: [
      { post: 'redox', act: 'idle', for: [20, 30] },
      { post: 'hall-redox', act: 'look', for: [15, 25] },
      { post: 'hall-back', act: 'idleShift', for: [20, 30] }
    ],
    talk: {
      default: [
        ['If water stands in beads on the inside, it is not clean. Clean glass wets all over.'],
        ['Rinse with what you are about to put in it. Three small rinses do more than one large one.'],
        ['I can tell who used a buret last by how they left the tap.']
      ],
      afterBench: {
        'l03-titrate': [
          ['You left the buret clean, with the tap open. I noticed.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Where did you learn to work glass?',
        say: ['From my aunt, who made lamp chimneys. She burned her hands so often that she stopped looking down.',
          'The long burets in the second room are mine. It took me four tries to draw one straight.']
      },
      {
        id: 'impact',
        ask: 'What happens when the glass is dirty?',
        say: ['We had a week when every result came out low. It was a film of grease you could not see.',
          'We wrote to everyone and did the whole week again.']
      },
      {
        id: 'help',
        when: { beforeBench: 'l03-titrate' },
        ask: 'May I use one of your burets?',
        say: ['That is what they are for. There is vinegar waiting in the titration room, and nobody has measured it yet.',
          'Get the air out of the tip before you take a reading.']
      },
      {
        id: 'after',
        when: { bench: 'l03-titrate' },
        ask: 'Did I break anything?',
        say: ['Not a chip. You may come back.']
      }
    ]
  },
  {
    id: 'touchstone-boiler', name: 'Garrick Stroud', role: 'Boiler keeper', model: 'yard-m106',
    bio: 'Keeps the boiler, the gas, and the water running behind the laboratory.',
    helpsWith: ['l04-heat', 'l06-rate'],
    schedule: [
      { post: 'boiler-path', act: 'idle', for: [20, 30] },
      { post: 'back-yard', act: 'look', for: [20, 30] },
      { post: 'stores', act: 'idleShift', for: [15, 25] }
    ],
    talk: {
      default: [
        ['They need hot water, gas, and a steady chimney. They notice me on the day one of those stops.'],
        ['The old chimney draws better than the new one did. We went back to it.'],
        ['I was told not to worry about what is in the jars in the stores. So I read every label.']
      ],
      afterBench: {
        'l04-heat': [
          ['Those hand warmers work. I kept one in each pocket through the whole night shift.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'Is it cold out here at night?',
        say: ['The wind comes straight off the moor. My partner knits, so I am better off than most.',
          'I have been here long enough to see three heads of the laboratory come and go.']
      },
      {
        id: 'impact',
        ask: 'What would stop if the boiler stopped?',
        say: ['The ovens, the baths, and the heating in the hall. They would go on weighing things in their coats, knowing them.']
      },
      {
        id: 'help',
        when: { beforeBench: 'l04-heat' },
        ask: 'Is there anything you need?',
        say: ['Something to keep my hands warm. They say one of the salts in the titration room heats up when it dissolves.',
          'Find out which, and how much, and I will carry your samples for a month.']
      },
      {
        id: 'after',
        when: { bench: 'l04-heat' },
        ask: 'How are your hands?',
        say: ['Warm, for the first time since autumn. I owe you a month of carrying.']
      }
    ]
  },
  {
    id: 'touchstone-carrier', name: 'Nell Farraday', role: 'Sample carrier', model: 'pilot-f168',
    bio: 'Brings in parcels from every world and takes the answers back.',
    helpsWith: ['l07-spots', 'l13-bottles', 'l15-mixture'],
    schedule: [
      { post: 'porch', act: 'idle', for: [20, 30] },
      { post: 'drive', act: 'look', for: [15, 25] },
      { post: 'field', act: 'idleShift', for: [20, 30] }
    ],
    task: 'touchstone-tag',
    talk: {
      default: [
        ['I fly the parcels in and the answers out. Nobody has ever shot at me for a percentage.'],
        ['Half of what I carry is eggshell, well water, and somebody’s suspicious vinegar.'],
        ['Go on in. The front door is never locked while the lamps are lit.']
      ],
      afterBench: {
        'l13-bottles': [
          ['Six names for six bottles. I have tied a label to each one myself, with wire this time.']
        ]
      }
    },
    topics: [
      {
        id: 'story',
        ask: 'How long is your usual trip?',
        say: ['Six days out and six back, with a stop wherever there is a letter for us.',
          'I know the good soup on every world. Ask me about Kettle sometime.']
      },
      {
        id: 'impact',
        ask: 'What is the strangest thing you have carried?',
        say: ['A jar of plain water that two towns had been fighting over. Each swore the other had poisoned it.',
          'It was plain water. They still argue, but about other things.']
      },
      {
        id: 'help',
        when: { beforeBench: 'l13-bottles' },
        ask: 'Did anything go wrong on the way here?',
        say: ['Rain got into one crate and washed the labels off six bottles. They all look like water now.',
          'They are in the room at the far end on the right, if you can tell which is which.']
      },
      {
        id: 'after',
        when: { bench: 'l13-bottles' },
        ask: 'Did the six bottles get home?',
        say: ['Every one, with its right name. I did not mention the rain.']
      }
    ]
  }
]);

export const TASKS = Object.freeze({
  'touchstone-tag': {
    id: 'touchstone-tag',
    worldId: 'unit15',
    giver: 'touchstone-carrier',
    item: { label: 'Parcel Tag', kind: 'paper', pos: [-15, -44] },
    ask: [
      'A parcel came in with its tag torn off, and the wind took the tag round the left side of the building.',
      'Could you find it? Without it we cannot tell who the answer belongs to.'
    ],
    remind: [
      'It went along the path on the left side, toward the stores. It is a small brown paper tag.'
    ],
    thanks: [
      'That is the one. There is no name on it, only the place to leave the answer.',
      'We get a few of those. We test them like any others, and I leave the letter where they ask.'
    ],
    note: {
      title: 'Touchstone · A Tag With No Name',
      speaker: 'Nell Farraday',
      text: 'A parcel tag with a place to leave the answer and no sender. The laboratory asks what is in the jar, never who sent it.'
    }
  }
});
