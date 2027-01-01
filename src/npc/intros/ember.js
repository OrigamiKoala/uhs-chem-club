/** Ember Reach's opening scenes. A town that lost its heat overnight: pipes, stoves and troughs going cold while one hall holds everybody. Fields: `scene-plan.js`. */

export const STYLE = 'A town that lost its heat overnight: pipes, stoves and troughs going cold while one hall holds everybody.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'pipe', opts: { frost: true, len: 3.6 }, effects: [{ kind: 'plume', at: 'joint', color: 0xeef4f6, opacity: 0.18, rise: -0.15, spread: 0.5, down: true }] },
    { kind: 'pipe', opts: { frost: true, len: 2.8, valve: false }, effects: [{ kind: 'plume', at: 'ground', color: 0xeef4f6, opacity: 0.14, rise: 0.3, spread: 0.4 }] }
  ]
};

export const INTROS = {
  'q1-flow': {
    who: 'ember-fitter', when: 'Last night',
    event: { kind: 'frost', what: 'pipe' },
    tell: [
      'There’s hot volcano rock right under that pipe, and it iced over from one end to the other.',
      'I ran half a mile in the dark looking for a leak. Forty families are sleeping in one hall because of my pipe.'
    ]
  },
  'q2-calorimetry': {
    who: 'ember-geologist', when: 'Last night',
    event: { kind: 'burst', what: 'pipe', frost: true },
    tell: [
      'That piece landed right by the shelter, and it isn’t off any pipe of ours. There’s no stamp on it.',
      'People came to my door asking how I missed a dying volcano. If I lose my grant, the warning alarms go with it.'
    ]
  },
  'q3-enthalpy': {
    who: 'ember-cook',
    event: { kind: 'stove' },
    tell: [
      'That’s the last burner. I had milk warming on it for the little ones.',
      'There’s one plane coming, and it can only carry so much. Whatever fuel we ask for has to get us through the cold snap.'
    ]
  },
  'q4-bonds': {
    who: 'ember-heatcrew', when: 'Yesterday',
    event: { kind: 'burst', what: 'tank', steam: 0.7 },
    tell: [
      'That came back up the pipe at us. Nobody got through that shift without a burn.',
      'We have to go back in with that stuff still there. Some of it heats up when you mix it, and some goes ice cold.',
      'I’ve got a new kid on the crew. I want to know which is which.'
    ]
  },
  'q5-hess': {
    who: 'ember-fitter', when: 'Before dawn', deed: 'stand',
    event: { kind: 'frost', what: 'pipe', clamp: true },
    tell: [
      'Somebody bolted that side pipe on and sealed it. I have to cut it off, and I don’t know how much heat’s behind it.',
      'If I get it wrong, it goes off in my face. The two small pipes are the only places I can take a reading.'
    ]
  },
  'q6-entropy': {
    who: 'ember-pumps',
    event: { kind: 'gauge', from: 0.8, to: 0.15, leak: true },
    tell: [
      'There goes the seal. It’s all over the pump house now, and I kept thinking some of it would drift back.',
      'I’ve been wedged behind that pump two nights holding pressure by hand. If the wheel cracks, a new one takes a month to get here.'
    ]
  },
  'q7-gibbs': {
    who: 'ember-warden', when: 'Last night',
    event: { kind: 'freeze', trough: true },
    tell: [
      'I filled that at supper. The one inside by the stove is melting right now, and this one’s solid.',
      'My granddaughter Tessa sleeps in three sweaters. I keep telling everybody it’ll be all right, and I don’t know that.'
    ]
  },
  'q8-work': {
    who: 'ember-pumps', when: 'This morning',
    event: { kind: 'frost', what: 'tank' },
    tell: [
      'It’s forty degrees in here. The relief valve went, the piston shot out, and my hand stuck to ice on the cylinder.',
      'That’s the only pump on the east well. If the ice cracks it, half the town has no water by tonight.'
    ]
  },
  'q9-lattice': {
    who: 'ember-geologist', when: 'An hour ago',
    event: { kind: 'dust', from: 'cask', color: 0xe8edf0 },
    tell: [
      'It looks like table salt. Then it hit the wet part of the floor, and the water started steaming around my boots.',
      'There are six more casks of it under the water pipe. I need to know what it’ll do before that pipe drips.'
    ]
  }
};
