/** Quicklight's opening scenes. A fuel tower that nearly blew in a storm: the fire itself, and the shift that got blamed for it. Fields: `scene-plan.js`. */

export const STYLE = 'A fuel tower that nearly blew in a storm: the fire itself, and the shift that got blamed for it.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'vent', opts: { hot: true }, effects: [{ kind: 'glow', part: 'skin', max: 1.4 }, { kind: 'plume', at: 'mouth', color: 0xffffff, opacity: 0.12, rise: 1.3, spread: 0.3 }] },
    { kind: 'twinVent', effects: [{ kind: 'glow', part: 'skin', max: 1.2 }, { kind: 'plume', at: 'mouth', color: 0xffffff, opacity: 0.14, rise: 1.2, spread: 0.3 }] }
  ]
};

export const INTROS = {
  'q1-watch': {
    who: 'quicklight-control', when: 'The night of the storm',
    event: { kind: 'flare', what: 'vent', twin: true },
    tell: [
      'Same fuel in both. The first one was finished before the other got going, and every needle I had went red.',
      'They put a warning in my file and took me off nights. I still wake up at three hearing that alarm.'
    ]
  },
  'q2-law': {
    who: 'quicklight-tanker', when: 'The night of the storm',
    event: { kind: 'flare', what: 'vent', feeds: 3 },
    tell: [
      'Three lines feed that. I drove up through the steam with the last of the water and couldn’t see past my own windshield.',
      'The office wants me hauling all three again on Monday. My kids drew my truck, and it’s up on the fridge.'
    ]
  },
  'q3-time': {
    who: 'quicklight-weather',
    event: { kind: 'vat', from: 0xc98f3a, to: 0xc98f3a, level: [0.95,0.3] },
    tell: [
      'Nobody’s touched that tank since morning. The fuel just breaks down on its own.',
      'It has to run the pumps when the next storm hits. I missed the people on that tower, and I’m not going to miss this.',
      'Ottavio’s going to ask me how long we’ve got.'
    ]
  },
  'q4-collide': {
    who: 'quicklight-radio', when: 'Yesterday',
    event: { kind: 'flare', what: 'drum' },
    tell: [
      'It’s the same fuel we keep in the cold shed. This one sat in the sun all afternoon.',
      'The night of the storm I heard my cousin’s voice on the radio for four seconds. It’s been eight years.',
      'If she’s out there living next to this stuff, I need to know what sets it off.'
    ]
  },
  'q5-steps': {
    who: 'quicklight-sweeper', when: 'Yesterday',
    event: { kind: 'burst', what: 'pipe', soot: true, steam: 0.35 },
    tell: [
      'I’d just crawled out of that bend. My mask had slipped, and I was coughing up yellow all weekend.',
      'The fuel burns in steps, one pipe after another. They’ll have me scrape all of them unless I can say which one’s holding it up.',
      'I need my lungs. I’m putting my little brother through trade school.'
    ]
  },
  'q6-shortcut': {
    who: 'quicklight-chief', when: 'The night of the storm',
    event: { kind: 'flare', what: 'heap', color: 0xffb02e },
    tell: [
      'That yellow dust got into the vent and the whole tower took off. We were two degrees from losing it.',
      'I’ve got a crew who rode that out beside me, and the bosses want to pin it on one of them.'
    ]
  },
  'q7-orders': {
    who: 'quicklight-weather', when: 'Last night',
    event: { kind: 'gauge', from: 0.8, to: 0.3, shatter: true },
    tell: [
      'That was the only gauge on the spare tank. I’d read it for a minute when the glass went.',
      'The pumps run off that tank if the power drops. Ottavio wants to know when it’s empty, and I’ve got half a page of numbers.'
    ]
  },
  'q9-paths': {
    who: 'quicklight-tanker', when: 'Yesterday',
    event: { kind: 'vat', n: 2, lids: true, colors: [[0xc98f3a,0x7f9a5a],[0xc98f3a,0xa8452e]] },
    tell: [
      'Same truck, same load, and I filled both of those myself. One sat in the shade and one sat by the boiler.',
      'Now they don’t match, and the office says I mixed up my deliveries. I’ve driven this road for eleven years.'
    ]
  },
  'q8-steady': {
    who: 'quicklight-control', when: 'Last night',
    event: { kind: 'gauge', counter: 0xe59b24, from: 0.1, to: 0.55 },
    tell: [
      'It jumped and then it just sat there. Eight hours at the same number, and I could still smell the gas.',
      'I called it in and they said a steady needle means nothing’s wrong. I’ve heard that before in this room.'
    ]
  }
};
