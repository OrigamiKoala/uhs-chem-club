/** Tallow: morning after strange reports. Workers argue over broken bins, and boot prints lead to unlabeled drums. */
import { overheard, followTrail } from './scenes.js';

export const STYLE = 'Morning after the raid: the crew argue at what was broken into, and boot prints in the salt lead to what was left.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'bin', opts: { specks: 0x3a3a40 }, near: 'salt-heap' },
    { kind: 'heap', opts: { color: 0xe9e4da, specks: 0x3a3a40, r: 1.1, h: 0.8 }, near: 'salt-heap' }
  ]
};

export const INTROS = {
  'q1-grain': {
    prop: { kind: 'bin', opts: { specks: 0x3a3a40 } },
    steps: overheard('tallow-watch', 'tallow-foreman',
      'I locked this bin at dusk. By morning both doors were hanging off.',
      'And dark grit is mixed all through the white salt.')
  },
  'q2-core': {
    prop: { kind: 'heap', opts: { color: 0xd9a83c, specks: 0xf0ede6, r: 0.55, h: 0.42 }, effects: [{ kind: 'plume', color: 0xd8c890, opacity: 0.14, rise: 0.35, spread: 0.45 }] },
    steps: overheard('tallow-yard-a', 'tallow-clerk',
      'Everyone swears the Fifth Guild turned white salt into gleaming gold.',
      'The dust still sits right there on the tray.')
  },
  'q3-catalogue': {
    prop: { kind: 'colorDrums', opts: { colors: [0xc48b2f, 0x5c7a88, 0x9aa1a6] }, effects: [{ kind: 'glow', part: 'glows', max: 0.65 }] },
    steps: followTrail('vess', 'The prints stop beside these sorted drums. Every label was scraped off.')
  },
  'q4-ledger': {
    prop: { kind: 'tank', opts: { liquid: 0xd8d6cf, level: 0.6 }, effects: [{ kind: 'drip', at: 'spout', color: 0xc8c6bf }] },
    trail: 'prints',
    steps: followTrail('vess', 'The prints stop at this dripping tank. Its label is scraped clean off.')
  },
  'q5-assay': {
    prop: { kind: 'jars', opts: { colors: [0xc8d2a0, 0xb8c492, 0xd4dcac] } },
    steps: overheard('tallow-clerk', 'tallow-watch',
      'Workers heard the Fifth Guild swapped normal chlorine for something heavier.',
      'These sealed jars hold the salt pulled straight from the belt.')
  },
  'q6-weigh': {
    prop: { kind: 'drums', opts: { n: 4, color: 0x6b6f63, band: 0xc9a23a, tipped: true }, effects: [{ kind: 'plume', at: 'top', color: 0xe6e2d8, opacity: 0.12, rise: 0.3, spread: 0.5 }] },
    steps: overheard('tallow-belt', 'tallow-fitter',
      'These drums were full Tuesday. Lift one now and it feels half empty.',
      'Yet the seals are unbroken and white dust still spills out.')
  }
};
