/** Teeter's opening scenes. Shut salt terraces that never stopped: small night-time damage, and the few people still living beside it. Fields: `scene-plan.js`. */

export const STYLE = 'Shut salt terraces that never stopped: small night-time damage, and the few people still living beside it.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'pump', effects: [{ kind: 'rock' }] },
    { kind: 'pump', effects: [{ kind: 'rock', speed: 1.3 }] }
  ]
};

export const INTROS = {
  'q1-both': {
    who: 'teeter-warden', when: 'Last night', deed: 'carry',
    event: { kind: 'pond', from: 0x5f8f8c, to: 0xb9bfae, dead: false, still: true },
    tell: [
      'That pond’s been dead since they shut us down. I’ve sat beside it a lot of nights, and it never moves.',
      'But fresh salt goes missing, and the office says I took it. They want us out of the cottage we raised two kids in.'
    ]
  },
  'q2-k': {
    who: 'teeter-sampler', when: 'Last week',
    event: { kind: 'vat', n: 3, lids: true, colors: [[0x7fa09a,0x9aa87c],[0x9fb7b0,0x9aa87c],[0x6f8f78,0x9aa87c]] },
    tell: [
      'I filled those three and sealed them. I put a different amount in each one, and nobody’s been near them since.',
      'The inspectors say my notes must be wrong, because no two tanks match. They’re ready to shut the lab over it.'
    ]
  },
  'q3-q': {
    who: 'teeter-surveyor',
    event: { kind: 'vat', from: 0x8fb0a8, to: 0x7d9c96, pour: { color: 0xc7d6d2 }, level: [0.45,0.88] },
    tell: [
      'That was settled until somebody opened a hose on it. Now it’s going to shift, and I don’t know which way.',
      'If the salt builds up on this side, that wall takes the weight. The school bus comes down the road right under it.'
    ]
  },
  'q4-properties': {
    who: 'teeter-surveyor', when: 'Last night',
    event: { kind: 'rockfall', of: 'brick', color: 0x8c8a84 },
    tell: [
      'Three corner stones, right above the road. My granddad set those with a mule cart.',
      'I’m working out the load from two old maps. One has every pond written backward, and the other one doubled everything.',
      'If I read them wrong, I’ll brace the wrong wall.'
    ]
  },
  'q5-ice': {
    who: 'teeter-sampler', when: 'Last night',
    event: { kind: 'spill', from: 'tank', color: 0x9fc0b6, tint: 0xe9e4da, crust: true, r: 2.6 },
    tell: [
      'One of the sealed tanks let go and got me across the hands. Those were my only thick gloves.',
      'I know exactly what I put in that tank. I don’t know how much salt it made.',
      'Jonah’s out there scraping blind until I can say which pond it came from.'
    ]
  },
  'q6-lean': {
    who: 'teeter-pumps',
    event: { kind: 'pump' },
    tell: [
      'There it goes again. Somebody bolted a drain onto my pump, and it runs all night until the motor smokes.',
      'That’s the same power that lights Ezra’s porch. I’ve been under there every midnight with a flashlight in my mouth.'
    ]
  },
  'q7-dissolve': {
    who: 'teeter-raker',
    event: { kind: 'crust' },
    tell: [
      'I cleared that two shifts ago. By tonight it’ll be in the pipes again.',
      'My wrists swell up so bad at night I can’t hold a cup. I’ve got my mom to look after when I get home.'
    ]
  },
  'q8-free': {
    who: 'teeter-oldhand',
    event: { kind: 'vat', n: 2, colors: [[0x8fb0a8,0x8aaaa2],[0x8fb0a8,0xd9b45e]] },
    tell: [
      'There’s a wrench mark inside that collar, two lines leaning over. I only ever knew one person who did that.',
      'That’s my twin, Rin. I’ve left the porch lamp on for twelve years.',
      'Both of those started the same. One hardly changed, and the other went nearly all the way.'
    ]
  },
  'q9-slope': {
    who: 'teeter-surveyor',
    event: { kind: 'stove' },
    tell: [
      'There goes the fire again. I need that kiln hot to make lime, and I need lime to set those corner stones.',
      'My granddad just knew when it was ready. I’ve got two loads left, and the bus still comes under that wall every morning.'
    ]
  },
  'q10-pressure': {
    who: 'teeter-pumps', when: 'Last night',
    event: { kind: 'gauge', jump: true, from: 0.35, to: 0.7 },
    tell: [
      'I shut that valve myself, and nobody put a thing in after me. Then the needle went up on its own.',
      'I’ve got a ladder and a bed ten steps from that tank. I want to know if I should be sleeping in it.'
    ]
  },
  'q11-select': {
    who: 'teeter-raker',
    event: { kind: 'vat', from: 0xb8c6bf, to: 0xb9785a, solid: 0xe6e1d6, pour: { color: 0xd7dcd6 }, level: [0.6, 0.8] },
    tell: [
      'One bag, the way they told me, and look at it. I wanted the white stuff, and the red came down with it.',
      'They pay me by the clean bucket. That’s a week of raking, and I can’t sell a spoonful of it.'
    ]
  }
};
