/** Ligar's opening scenes. A mine rescue: people are still behind the rock, and everyone who speaks is waiting for one of them. Fields: `scene-plan.js`. */

export const STYLE = 'A mine rescue: people are still behind the rock, and everyone who speaks is waiting for one of them.';

export const SYMPTOM = {
  lamps: null,
  // The assay level: nothing in its drift or before its portal, where it would shut off the rooms, and nothing large in the rooms themselves.
  keepOut: [[-55, 76.5, -3, 83.5], [-63, 62, -12, 98, 1.7]],
  props: [
    { kind: 'rubble', opts: { cut: true }, effects: [{ kind: 'plume', at: 'crack', color: 0xc8c4b8, rise: 0.4, opacity: 0.2, spread: 0.3 }] },
    { kind: 'rubble', effects: [{ kind: 'plume', at: 'crack', color: 0xb8b4aa, rise: 0.4, opacity: 0.16, spread: 0.3 }] }
  ]
};

export const INTROS = {
  'q1-joins': {
    who: 'ligar-chief', when: 'Two days ago',
    event: { kind: 'rockfall', brace: true },
    tell: [
      'My oldest friend is on the other side of that. So is Gus’s youngest boy.',
      'We have to brace it before anybody digs. Half this rock comes apart in my glove, and the other half broke my pick.'
    ]
  },
  'q2-lattice': {
    who: 'ligar-surveyor', when: 'Two days ago',
    event: { kind: 'rockfall', hot: true },
    tell: [
      'It was still glowing when I got here. I’d spent six months mapping that wall, and it ran like candle wax.',
      'People have to climb past it on ropes, right next to the lift cable. Whatever we cover it with can’t melt and can’t shock them.'
    ]
  },
  'q3-distance': {
    who: 'ligar-miner', when: 'Just after the blast',
    event: { kind: 'rockfall', of: 'cut', n: 12 },
    tell: [
      'I’d gone back for a washer. Maren waved me off, and ten seconds later I was the only one outside.',
      'Look how smooth they cut it. We have to get in without shaking the roof down on everybody.',
      'I want to know what it takes to break rock like that.'
    ]
  },
  'q4-dots': {
    who: 'ligar-medic',
    event: { kind: 'rockfall', gas: true },
    tell: [
      'It’s opened up again. Two of the diggers went down coughing right there, and I’m running low on oxygen.',
      'That’s carbon dioxide coming through. I have to pick a filter that stops it, so I need to know how it’s put together.'
    ]
  },
  'q5-resonance': {
    who: 'ligar-miner',
    event: { kind: 'gauge', jump: true, from: 0.35, to: 0.7 },
    tell: [
      'I read the air every hour for the people in there. Look at it, it won’t settle.',
      'Everyone up here sees that number jump and thinks the worst. My partner’s on the other end of that pipe.',
      'It’s picking up ozone, and even the drawing of ozone doesn’t match what we measure.'
    ]
  },
  'q6-shape': {
    who: 'ligar-carter',
    event: { kind: 'gauge', jets: 2, leak: true },
    tell: [
      'Same cracked pipe, two gases. One goes straight up and the other hangs around down here.',
      'My boy’s breathing whatever comes through that. He’d saved up for mechanic school, and I talked him into this instead.'
    ]
  },
  'q7-polarity': {
    who: 'ligar-guard', when: 'Last night',
    event: { kind: 'short' },
    tell: [
      'It sparked with two baskets hanging off it. That’s right where the gas comes out.',
      'They got past me once already. I’m not sending anybody under that cable until I know it’s safe.',
      'Some of the gas hangs around the metal, and some of it doesn’t.'
    ]
  },
  'q8-hybrid': {
    who: 'ligar-surveyor', when: 'This morning',
    event: { kind: 'stack', what: 'crates', color: 0x77736b },
    tell: [
      'I had samples from the west wall boxed up. The bottom crates gave out, and that was the rock I’d marked strong.',
      'Hollis is putting people under that wall tonight because I said it was fine.',
      'Some of it gives when you twist it. Some of it just snaps.'
    ]
  },
  'q9-orbitals': {
    who: 'ligar-medic',
    event: { kind: 'knock' },
    tell: [
      'That’s them. Petra knocks on the hour, and they knock back.',
      'It’s getting weaker. I’m pushing air down that pipe, and I can’t swear to you there’s oxygen in it.'
    ]
  },
  'q10-angles': {
    who: 'ligar-carter', when: 'This morning',
    event: { kind: 'spill', from: 'drum', n: 2, color: 0xd9d2a0, tint: 0xe6e1c4, r: 2.6 },
    tell: [
      'They told me that powder melts easy. It sat by the boiler and never melted, and then it ate through the lid.',
      'I haul whatever they hand me. My boy’s down there, and I can’t be off sick because somebody wrote the wrong thing on a drum.'
    ]
  },
  'q11-deficient': {
    who: 'ligar-guard', when: 'Two nights ago',
    event: { kind: 'crust', color: 0xeeece4 },
    tell: [
      'There’s a leaky gas line on each side of my post. Every morning that white stuff’s on the floor between them.',
      'I can’t see anything in the air. I sit there eight hours, so I’d like to know what I’m breathing.'
    ]
  },
  'q12-unlike': {
    who: 'ligar-chief', when: 'Last night',
    event: { kind: 'scale', from: 0.7, to: 0.3 },
    tell: [
      'That’s our air filter. It’s got nickel in it, and it came out lighter than it went in.',
      'Something in that air’s carrying metal off, and I’ve got people breathing what comes out the other end.'
    ]
  },
  'q13-cells': {
    who: 'ligar-miner', when: 'Just before the shift',
    event: { kind: 'stack', what: 'ingots', color: 0x8b8378 },
    tell: [
      'Every one of those had a tag on it. Now they’re all just gray bars on the floor.',
      'We cut roof pins from two of them, and the third one bends. I’m not hanging a roof over my crew on a guess.'
    ]
  },
  'q14-ionic': {
    who: 'ligar-surveyor', when: 'An hour ago',
    event: { kind: 'smash', what: 'lens', glow: 0x9fb4c4 },
    tell: [
      'It hung in the air over a magnet, as long as we kept it cold. Then the cold ran out.',
      'There’s a page that came with it, and the formula’s torn off. I can map a mountain, but I can’t read that.'
    ]
  }
};
