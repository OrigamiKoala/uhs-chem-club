/** Brinewire's opening scenes. A coast losing its power a little at a time: poles, pools and batteries failing on the people who look after them. Fields: `scene-plan.js`. */

export const STYLE = 'A coast losing its power a little at a time: poles, pools and batteries failing on the people who look after them.';

export const SYMPTOM = {
  lamps: 'dim',
  props: [
    { kind: 'clamp', effects: [{ kind: 'sparks', at: 'jaw' }] },
    { kind: 'clamp', effects: [{ kind: 'sparks', at: 'jaw' }] }
  ]
};

export const INTROS = {
  'q1-halves': {
    who: 'brinewire-lineman', when: 'Last Tuesday',
    event: { kind: 'cable', what: 'pole' },
    tell: [
      'That strap let go while I was on it. My safety line caught me three feet above the water.',
      'I got home and sat on the floor with my two dogs for about an hour.',
      'It only ever rots where those two metals touch.'
    ]
  },
  'q2-activity': {
    who: 'brinewire-pools', when: 'Overnight',
    event: { kind: 'vat', coat: 0xb5673a, from: 0x2aa39a, to: 0xb9cdc6 },
    tell: [
      'I left my tools hanging in there. They came out copper, and my grandma’s blue pool went pale.',
      'People are saying the mud’s cursed. The inspectors just think I can’t read a chart.',
      'Something in there is trading places, and I need to show them what.'
    ]
  },
  'q3-galvanic': {
    who: 'brinewire-cells', when: 'The night of the raid', deed: 'stand',
    event: { kind: 'cells', cut: true },
    tell: [
      'Ten minutes with a pair of wire snips, and that’s all my work gone.',
      'My sister’s on nights at the shore clinic. She called me from a dark hallway to ask where the backup was.'
    ]
  },
  'q4-potential': {
    who: 'brinewire-meter',
    event: { kind: 'blackout', what: 'windows' },
    tell: [
      'That’s the third time tonight, and they’ll still get billed for it. The office split the missing power across every house.',
      'I had a retired fisherman crying on the phone. I know everybody on this jetty by name.',
      'Arun’s building us a new power bank out of whatever metal we’ve got.'
    ]
  },
  'q5-load': {
    who: 'brinewire-patrol',
    event: { kind: 'cells', cut: false },
    tell: [
      'That was full at dusk, and it’s been running my radio ever since.',
      'It quit on me halfway through calling Ilse. I’d just been knocked down on those planks, and nobody knew where I was.'
    ]
  },
  'q6-electrolysis': {
    who: 'brinewire-super',
    event: { kind: 'vat', clamps: 0xb5673a, from: 0x2aa39a, to: 0x9cc4bb },
    tell: [
      'That cable comes straight off my power line. Look what’s growing on the end of it.',
      'The clinic fridges have gone out twice this month. Families saved up for that medicine, and we had to throw it away.'
    ]
  },
  'q7-agents': {
    who: 'brinewire-pools', when: 'An hour ago',
    event: { kind: 'vat', from: 0x5b2a62, to: 0x5e4128, grit: 0x3a2616 },
    tell: [
      'I tipped three sacks of purple in there last night to kill the plating waste. This morning I came back to that.',
      'I don’t know if it worked or if I’ve wrecked the pool. It all drains to where the herons are.'
    ]
  },
  'q8-compete': {
    who: 'brinewire-cells', when: 'An hour ago',
    event: { kind: 'blackout', what: 'lamps' },
    tell: [
      'Same zinc in both crates, and I weighed it myself. One lot’s been going out one by one since midnight.',
      'I packed those. If somebody steps off the boards in the dark tonight, that’s mine.'
    ]
  },
  'q9-ladder': {
    who: 'brinewire-lineman', when: 'Last month',
    event: { kind: 'corrode', what: 'plate', n: 2 },
    tell: [
      'Those two went into the sea on the same day, off the same truck. One had a wire on it and one didn’t.',
      'I walk out on piles like that with a coil on my shoulder. I’d like to know which ones are only holding up the paint.'
    ]
  },
  'q10-meter': {
    who: 'brinewire-meter', when: 'Two nights ago',
    event: { kind: 'smash', what: 'gauges' },
    tell: [
      'That was every gauge we had in the test lab. All they left me is the voltmeter I carry in my coat.',
      'The clinic wants to know if there’s silver in their water. I’ve got a baby niece on that ward, so I want to know too.'
    ]
  }
};
