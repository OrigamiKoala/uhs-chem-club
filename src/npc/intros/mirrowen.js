/** Mirrowen's opening scenes. A harbour frozen solid overnight, seen happening: the boats, blades and walkways of the people stuck in it. Fields: `scene-plan.js`. */

export const STYLE = 'A harbour frozen solid overnight, seen happening: the boats, blades and walkways of the people stuck in it.';

export const SYMPTOM = { lamps: null, props: [] };

export const INTROS = {
  'q1-states': {
    who: 'mirrowen-barge', when: 'Last night', at: [31, -8], level: -2.55, deed: 'stand',
    event: { kind: 'freeze', boat: true, r: 10 },
    tell: [
      'I was asleep down below when it went hard. What woke me was the planks groaning.',
      'My dad’s pension bought that boat, and I live on her. If that stuff eats wood, I’ve got no work and nowhere to sleep.'
    ]
  },
  'q2-grip': {
    who: 'mirrowen-cutter',
    event: { kind: 'saw' },
    tell: [
      'That’s another blade gone. I’ve been cutting ice since before I could drive, and it never fought me like this.',
      'I’ve got one good blade left, and Pim’s still stuck out there. I keep thinking I’m doing it wrong.'
    ]
  },
  'q3-boil': {
    who: 'mirrowen-crane',
    event: { kind: 'dry' },
    tell: [
      'That puddle was there when I climbed up. It’s freezing out, and the thing’s going up in mist.',
      'The loaders think it’s fumes, so they won’t work under my crane. That’s twelve families with no paycheck.'
    ]
  },
  'q4-solids': {
    who: 'mirrowen-dockwatch', when: 'Last night',
    event: { kind: 'smash', what: 'wall' },
    tell: [
      'That clear wall came down in the night. Some of what’s lying there is ice and some of it’s glass.',
      'People walk home along here. I already let them down once, and I don’t want somebody’s kid finding the wrong piece.'
    ]
  },
  'q5-crossing': {
    who: 'mirrowen-cutter',
    event: { kind: 'torch' },
    tell: [
      'I’ve had the burner on that for ten minutes. The thermometer went up a little and then it just stopped.',
      'We’ve got half a tank of fuel to open a path with. The clinic’s insulin is in those crates out there.'
    ]
  },
  'q6-solution': {
    who: 'mirrowen-chemist', when: 'Last night', deed: 'stand',
    event: { kind: 'spill', from: 'drum', n: 3, color: 0xc9d6da, r: 2.8 },
    tell: [
      'They tipped them out right by the edge. When I got here the drums were empty and the water looked the same as always.',
      'High tide pushes that toward the low wells. Everybody in Mirrowen fills a kettle from those.'
    ]
  },
  'q11-measure': {
    who: 'mirrowen-chemist',
    event: { kind: 'vat', from: 0x3f8fc0, to: 0x3f8fc0, level: [0.85, 0.08] },
    tell: [
      'That was the last of my test solution. I check every canal sample against it, and now I’ve got nothing to check against.',
      'I can mix up more, but if it’s off by even a little, every well I test tonight comes out wrong.'
    ]
  },
  'q7-separate': {
    who: 'mirrowen-chemist',
    event: { kind: 'vat', from: 0x7fb0bd, to: 0x7fb0bd, solid: 0xe8edf0, clear: 0.6 },
    tell: [
      'See, it just goes. I ran it through filter paper all night, and the paper came out clean.',
      'It’s still in there. My neighbors keep asking if they can make tea, and I keep telling them not yet.'
    ]
  },
  'q10-closed': {
    who: 'mirrowen-crane', when: 'Last night',
    event: { kind: 'burst', what: 'tank', steam: 0.9 },
    tell: [
      'There was a splash of water in that, and the lid was screwed down. Somebody left it by the heater so it wouldn’t freeze.',
      'I sleep ten feet from there. We’ve got forty more just like it in the shed, and I have to lift every one.'
    ]
  },
  'q8-fraction': {
    who: 'mirrowen-barge', when: 'Before dawn',
    event: { kind: 'flare', what: 'drum' },
    tell: [
      'That’s heavy fuel. I’ve burned it in my cabin for twelve years and you can hold a match over it.',
      'I only cracked the lid to fill my stove. I’ve got no eyebrows left, and I’ve got two more of those on the boat.'
    ]
  },
  'q9-particles': {
    who: 'mirrowen-dockwatch', when: 'Last night',
    event: { kind: 'freeze', trough: true },
    tell: [
      'That was liquid when I walked past it. The one beside it had the same amount stirred in, and that one never froze.',
      'I’m supposed to be keeping this walkway clear. If I spread the wrong stuff, someone goes into the canal on my watch.'
    ]
  }
};
