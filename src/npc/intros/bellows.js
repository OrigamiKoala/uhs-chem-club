/** Bellows's opening scenes. A fuel platform in the wind with its dials broken: people standing next to tanks they can no longer read. Fields: `scene-plan.js`. */

export const STYLE = 'A fuel platform in the wind with its dials broken: people standing next to tanks they can no longer read.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'gasRig', opts: { hot: true }, effects: [{ kind: 'flex', part: 'chamber', amp: 0.12 }, { kind: 'glow', part: 'skin', max: 0.55 }, { kind: 'needle', from: 1.0, to: -1.1 }, { kind: 'jet', at: 'jetA', dir: [0, 0.1, 1], speed: 1.5, opacity: 0.42 }] },
    { kind: 'burstTank', opts: { frost: false }, effects: [{ kind: 'plume', at: 'breach', color: 0xe2e8ee, opacity: 0.26, rise: 0.85, spread: 0.35 }, { kind: 'needle', from: 1.1, to: -1.2 }] }
  ]
};

export const INTROS = {
  'q1-knocks': {
    who: 'bellows-gauges',
    event: { kind: 'gauge', from: 0.3, to: 0.97, shatter: true },
    tell: [
      'It’s been climbing since sunrise. Nobody opened a valve and nobody added anything.',
      'That was one of my last good dials. The safety people already want to shut my desk down, and now I can’t show them anything.'
    ]
  },
  'q2-laws': {
    who: 'bellows-valves', when: 'Last night',
    event: { kind: 'frost', what: 'tank' },
    tell: [
      'That tank sat out in the wind all night. It’s iced from top to bottom, and the needle hasn’t moved.',
      'I took the skin off both hands freeing the last one. I’m not opening the next one on a guess.'
    ]
  },
  'q3-ideal': {
    who: 'bellows-master', when: 'The night they came', deed: 'stand',
    event: { kind: 'smash', what: 'gauges' },
    tell: [
      'They went down the row and broke every dial. Then they hammered wedges into the valves.',
      'My mom called up yesterday to ask if she should burn the furniture. I told her we’d get fuel down there.',
      'I can’t put a tank on a plane without knowing how much is in it.'
    ]
  },
  'q4-mixtures': {
    who: 'bellows-rigger',
    event: { kind: 'gauge', ladder: true, leak: true, from: 0.35, to: 0.8 },
    tell: [
      'It jumped. Something got in there that wasn’t there this morning.',
      'My crew has to go up that ladder and get the ice off the cables before the wind picks up. It’s open sky underneath.',
      'The dial just gives me one number for the lot.'
    ]
  },
  'q5-speed': {
    who: 'bellows-firewatch',
    event: { kind: 'frost', what: 'pipe', leak: true },
    tell: [
      'You can hear it if you stand still. I’ve been here two shifts with an extinguisher.',
      'My mentor dropped a wrench next to a quiet little leak like that. It only took one spark.',
      'I can’t see it and I can’t smell it, so I don’t know what I’m guarding.'
    ]
  },
  'q6-real': {
    who: 'bellows-courier', when: 'Yesterday',
    event: { kind: 'burst', what: 'tank', wet: false },
    tell: [
      'That one was going on my plane. The math said it would hold.',
      'If it had waited ten minutes, I’d have been up in the clouds with it.',
      'There are more tanks packed the same way, and a whole valley sitting at home in their coats.'
    ]
  }
};
