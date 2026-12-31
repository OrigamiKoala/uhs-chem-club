/** Verdigris's opening scenes. A marsh fort with acid coming down the ditch: things being eaten away while the person who depends on them watches. Fields: `scene-plan.js`. */

export const STYLE = 'A marsh fort with acid coming down the ditch: things being eaten away while the person who depends on them watches.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'acidTrough', opts: { liquidA: 0x78a142, liquidB: 0x5c8478, corroded: true }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xc8d890 }, { kind: 'colorShift', part: 'strip', from: 0xd6c88a, to: 0xb8382c, speed: 1.0 }] },
    { kind: 'corrodedVat', opts: { liquid: 0x8ea844, level: 0.6 }, effects: [{ kind: 'drip', at: 'spout', color: 0xb0c860 }, { kind: 'bubbles', at: 'centre', color: 0xc8d890 }] }
  ]
};

export const INTROS = {
  'q1-handover': {
    who: 'verdigris-guide',
    event: { kind: 'corrode', what: 'pipe', runoff: 0x6fae3a },
    tell: [
      'That pipe was solid on Sunday.',
      'My family’s fished these pools for four generations. I haven’t heard a frog since that green water came down.',
      'Town hall says it’s only a funny color. I need something they can’t argue with.'
    ]
  },
  'q2-scale': {
    who: 'verdigris-intake', when: 'Last night',
    event: { kind: 'spill', from: 'pipe', color: 0x9fbf4a, r: 3.6 },
    tell: [
      'It came over the ditch in the rain. I was out there with sandbags until my sleeves fell apart.',
      'That’s six paces from our drinking water, and my two kids brush their teeth with it.',
      'Some of this barely stings, and some of it ate a bucket. It all looks the same to me.'
    ]
  },
  'q3-weak': {
    who: 'verdigris-rigger', when: 'This week',
    event: { kind: 'corrode', what: 'plate', n: 2 },
    tell: [
      'One plate from each tank. They tell me it’s the same amount of acid, and I could put my thumb through this one.',
      'I hang off bolts made of that, sixty feet up. I’d like to know which tank to stay away from.'
    ]
  },
  'q4-structure': {
    who: 'verdigris-guide', when: 'This week',
    event: { kind: 'wilt' },
    tell: [
      'Those reeds were over my head last month. There’s more than one pipe up there, and one of them did this.',
      'I can only get one blocked before the rain comes in. If I pick the wrong one, the rest goes too.'
    ]
  },
  'q5-salts': {
    who: 'verdigris-medic',
    event: { kind: 'vat', from: 0x9fbf4a, to: 0xc9d8cf, bubbles: 0.8, solid: 0xf2f0ea },
    tell: [
      'They tipped something in, waited for the fizzing to stop and called it safe.',
      'I’ve got two guards in bandages because of the last thing somebody called safe. I’m almost out of burn cream.'
    ]
  },
  'q9-titrate': {
    who: 'verdigris-medic', when: 'An hour ago',
    event: { kind: 'spill', from: 'drum', n: 3, color: 0xcfe0e2, r: 2.6 },
    tell: [
      'It looks just like water. It went right through a pair of boots.',
      'There’s a whole gate to clear, and not one of those drums says how strong it is. I’m not sending anyone in to guess.'
    ]
  },
  'q6-titrate': {
    who: 'verdigris-sentry', when: 'Last night',
    event: { kind: 'spill', from: 'cart', color: 0xa9c43f, r: 3.4 },
    tell: [
      'They saw it crack open. They looked right at me and drove off faster.',
      'Kofi’s youngest comes down here chasing frogs. I stood on that spot until sunrise.',
      'We can cancel it out, but if we go too far, we’ve just made a different mess.'
    ]
  },
  'q7-buffer': {
    who: 'verdigris-intake',
    event: { kind: 'vat', from: 0x7fb6c4, to: 0xa8bf5a, pour: { color: 0xa9c43f }, level: [0.72,0.84] },
    tell: [
      'Every surge, a little more of that gets in. One splash and the whole tank’s off.',
      'That’s the water behind our rooms. My kids asked me last night if it was okay to drink, and I didn’t know what to say.'
    ]
  },
  'q8-capacity': {
    who: 'verdigris-rigger', when: 'Yesterday',
    event: { kind: 'cable', what: 'hook' },
    tell: [
      'That’s the fourth hook in ten days. I was hanging off it.',
      'Kofi’s mix keeps the acid off the steel, for a while. There’s a storm coming, and I have to go back up.',
      'Nobody can tell me how long a while is.'
    ]
  },
  'q10-polyprotic': {
    who: 'verdigris-medic', when: 'Last night', deed: 'stand',
    event: { kind: 'scrape', what: 'drums', n: 3 },
    tell: [
      'Those three made my eye rinse. Two of them go together, and the wrong pair would burn worse than the acid did.',
      'I’ve got a guard in there with both eyes shut. I told him it would be an hour.'
    ]
  },
  'q11-solids': {
    who: 'verdigris-intake',
    event: { kind: 'crust' },
    tell: [
      'A splash of weak acid took the crust out of the first pipe, so I tried it on this one too.',
      'Nothing. My street’s been carrying buckets since Monday, and my kids think it’s a game.'
    ]
  }
};
