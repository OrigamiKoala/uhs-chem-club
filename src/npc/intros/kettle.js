/** Kettle's opening scenes. A foundry after a hostile week: records, crates and bricks ruined, and honest people charged for it. Fields: `scene-plan.js`. */

export const STYLE = 'A foundry after a hostile week: records, crates and bricks ruined, and honest people charged for it.';

export const SYMPTOM = { lamps: null, props: [{ kind: 'ingots', opts: { rows: 6 }, effects: [{ kind: 'plume', at: 'top', color: 0xd8cec0, opacity: 0.12, rise: 0.3, spread: 0.4 }] }] };

export const INTROS = {
  'q2-names': {
    who: 'kettle-clerk', when: 'Last week', deed: 'stand',
    event: { kind: 'scrape', what: 'crates', n: 4 },
    tell: [
      'They went down the whole row taking the names off. All that’s left is little letters and numbers.',
      'Nothing ships until I know what’s in there. I haven’t slept right since I hid that page for Aurelio, and now I’ve got this.'
    ]
  },
  'q3-change': {
    who: 'kettle-loader', when: 'Last week',
    event: { kind: 'stack', what: 'ingots', color: 0x6d7076 },
    tell: [
      'I shoveled every cart that went into that furnace. Their log says more metal came out than I put in.',
      'The inspectors think I swapped the ore for gravel, so they locked my ramp. I’m living on the money I’d saved for a truck.'
    ]
  },
  'q4-balance': {
    who: 'kettle-assayer', when: 'Last week', deed: 'stand',
    event: { kind: 'pages' },
    tell: [
      'They pried my cabinet open. What they couldn’t scribble on, they tore up.',
      'I’ve got the real numbers on scraps in my apron. The inspectors won’t look at scraps unless every atom adds up.'
    ]
  },
  'q5-ionic': {
    who: 'kettle-furnace',
    event: { kind: 'vat', streams: [0xdfe8ea,0xdfe8ea], from: 0xcfdadd, to: 0xe0c22e, grit: 0xd9b91f },
    tell: [
      'Two clear lines run into that, and look what they do. That’s where we wash our gloves.',
      'The drain goes to the town stream. I walk home to my daughter with that on my boots.'
    ]
  },
  'q6-stoich': {
    who: 'kettle-weigh', when: 'Last week',
    event: { kind: 'scale', ingots: true, to: 0.95 },
    tell: [
      'I’ve kept this scale honest for thirty-two winters. Forty tons of ore went in, and somebody wrote down fifty tons of iron.',
      'They handed me the charges at my own front door, with the neighbors out. My wife’s worried we’ll lose the house.'
    ]
  },
  'q8-kinds': {
    who: 'kettle-furnace', when: 'During the takeover',
    event: { kind: 'rockfall', of: 'brick' },
    tell: [
      'That’s the inside of our best furnace. One of their runs did that, and it takes weeks to rebuild.',
      'There are dozens of runs in the logbook, all jumbled together. We can’t light it again until we know which kind did this.'
    ]
  },
  'q9-hsab': {
    who: 'kettle-assayer',
    event: { kind: 'vat', pour: { color: 0x6aa07c}, from: 0x9fc3cf, to: 0x6f9a7a, level: [0.5,0.85] },
    tell: [
      'Somebody left a valve open and three lines ran into one tank. That’s a week of work.',
      'They want me to throw it out as waste. We’re still counting pennies for bricks, and there’s good metal in there.'
    ]
  }
};
