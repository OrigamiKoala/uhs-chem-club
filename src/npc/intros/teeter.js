/** Teeter: ponds marked dead at dusk, yet hooded workers keep checking and pumping them while local crew watch. */
import { cloaked, overheard } from './scenes.js';

export const STYLE = 'Dead ponds at dusk that someone is still tending: a hooded figure slips away as local crew point out each bubbling pond or moving pump.';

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
    steps: cloaked('teeter-sampler', 'Someone knelt at the edge collecting a sample vial.', null)
  },
  'q2-k': {
    prop: { kind: 'reactTray', opts: { liquidA: 0x7d8a68, liquidB: 0x5c7c88, sediment: true }, effects: [{ kind: 'colorShift', part: 'liqA', from: 0x7d8a68, to: 0x628786, speed: 0.7 }, { kind: 'bubbles', at: 'centre', color: 0xd0d8b0 }] },
    steps: overheard('teeter-sampler', 'teeter-warden',
      'Nobody touched those sealed flasks since last week.',
      null)
  },
  'q3-q': {
    prop: { kind: 'boilVat', opts: { liquid: 0x8c8a5c, level: 0.62 }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xe6e2a0 }, { kind: 'plume', at: 'top', color: 0xe8e8d0, opacity: 0.16, rise: 0.4, spread: 0.3 }] },
    steps: cloaked('teeter-pumps', 'Someone added a fresh salt solution to the open basin.', null, { start: true })
  },
  'q4-properties': {
    prop: { kind: 'boilVat', opts: { liquid: 0x6a8a88, liquidB: 0x9c8256, twin: true, level: 0.55, levelB: 0.55 }, effects: [{ kind: 'plume', at: 'top', color: 0xd8e6e4, opacity: 0.16, rise: 0.35, spread: 0.3 }] },
    steps: overheard('teeter-surveyor', 'teeter-sampler',
      'Both ledgers list the same run written in opposite directions.',
      null)
  },
  'q5-ice': {
    prop: { kind: 'tank', opts: { liquid: 0x889a78, level: 0.68 }, effects: [{ kind: 'drip', at: 'spout', color: 0x9aae88 }] },
    steps: overheard('teeter-pumps', 'teeter-surveyor',
      'We kept the intake hatch bolted all week.',
      null)
  },
  'q6-lean': {
    prop: { kind: 'pump', effects: [{ kind: 'rock' }] },
    steps: cloaked('teeter-oldhand', 'Someone restarted the drain pump and ran off.', null, { start: true })
  },
  'q7-dissolve': {
    prop: { kind: 'pipe', opts: { crust: true, len: 3.0, valve: false }, effects: [{ kind: 'plume', at: 'joint', color: 0xf0ece0, opacity: 0.18, rise: 0.3, spread: 0.35 }] },
    steps: overheard('teeter-oldhand', 'teeter-raker',
      'We chipped that lining clean only two shifts ago.',
      null)
  },
  'q8-free': {
    prop: { kind: 'boilVat', opts: { liquid: 0x6088a0, liquidB: 0xa06a50, twin: true, level: 0.85, levelB: 0.25 }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xc8d8e8 }] },
    steps: overheard('teeter-warden', 'teeter-pumps',
      'Both ponds ran under the same sky all season.',
      null)
  }
};
