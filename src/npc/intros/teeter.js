/** Teeter: ponds marked dead at dusk, yet hooded workers keep checking and pumping them. */
import { cloaked, overheard } from './scenes.js';

export const STYLE = 'Dead ponds at dusk that someone is still tending: a hooded figure at the pond or the pump, gone before you get there.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'pump', effects: [{ kind: 'rock' }] },
    { kind: 'pump', effects: [{ kind: 'rock', speed: 1.3 }] }
  ]
};

export const INTROS = {
  'q1-both': {
    prop: { kind: 'pond', opts: { r: 1.8, liquid: 0x8a8670 }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xc8c4a8 }] },
    steps: cloaked('By the still pond marked dead, someone is taking a water sample.', null)
  },
  'q2-k': {
    prop: { kind: 'boilVat', opts: { liquid: 0x7d8a68, liquidB: 0x5c7c88, twin: true, level: 0.78, levelB: 0.35 }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xd0d8b0 }] },
    steps: overheard('teeter-sampler', 'teeter-warden',
      'These sealed jars all started with very different amounts.',
      'Yet each one settled down quiet on its own.')
  },
  'q3-q': {
    prop: { kind: 'boilVat', opts: { liquid: 0x8c8a5c, level: 0.62 }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xe6e2a0 }, { kind: 'plume', at: 'top', color: 0xe8e8d0, opacity: 0.16, rise: 0.4, spread: 0.3 }] },
    steps: cloaked('Someone just poured a fresh mixture into that open tank.', null, { start: true })
  },
  'q4-properties': {
    prop: { kind: 'boilVat', opts: { liquid: 0x6a8a88, liquidB: 0x9c8256, twin: true, level: 0.55, levelB: 0.55 }, effects: [{ kind: 'plume', at: 'top', color: 0xd8e6e4, opacity: 0.16, rise: 0.35, spread: 0.3 }] },
    steps: overheard('teeter-surveyor', 'teeter-sampler',
      'The old records show the same reaction written forward and backward.',
      'The numbers do not match at all.')
  },
  'q5-ice': {
    prop: { kind: 'tank', opts: { liquid: 0x889a78, level: 0.68 }, effects: [{ kind: 'drip', at: 'spout', color: 0x9aae88 }] },
    steps: overheard('teeter-pumps', 'teeter-surveyor',
      'We know exactly what went inside this sealed tank last week.',
      'We still have not opened it to see what settled out.')
  },
  'q6-lean': {
    prop: { kind: 'pump', effects: [{ kind: 'rock' }] },
    steps: cloaked('Look at that pump still nodding by the pond.', null, { start: true })
  },
  'q7-dissolve': {
    prop: { kind: 'pipe', opts: { crust: true, len: 3.0, valve: false }, effects: [{ kind: 'plume', at: 'joint', color: 0xf0ece0, opacity: 0.14, rise: 0.3, spread: 0.35 }] },
    steps: overheard('teeter-oldhand', 'teeter-raker',
      'I raked these pans for years, and pipes never crusted like this.',
      'We scrape them clean, and the white crust grows straight back.')
  },
  'q8-free': {
    prop: { kind: 'boilVat', opts: { liquid: 0x6088a0, liquidB: 0xa06a50, twin: true, level: 0.85, levelB: 0.25 }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xc8d8e8 }] },
    steps: overheard('teeter-warden', 'teeter-pumps',
      'One pond barely made any product at all.',
      'The pond beside it turned nearly all its mix into salt.')
  }
};
