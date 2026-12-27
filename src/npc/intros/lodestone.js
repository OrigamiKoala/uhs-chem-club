/** Lodestone: a canyon of color-changing drums and a magnet lifting only certain ones off the line. */
import { overheard, happens } from './scenes.js';

export const STYLE = 'A canyon of mislabelled drums: the tally crew argue over what is in them, and the great magnet chooses drums by itself.';

export const SYMPTOM = { lamps: null, props: [{ kind: 'magnet', effects: [{ kind: 'glow', part: 'disc', max: 0.6 }] }] };

export const INTROS = {
  'q1-dblock': {
    prop: { kind: 'colorDrums', opts: { colors: [0x9e4b2e, 0xc87a2a, 0x6b7a88] }, effects: [{ kind: 'glow', part: 'glows', max: 0.7 }] },
    steps: overheard('lodestone-assay', 'lodestone-tally',
      'Every drum here is stamped plain iron.',
      'Yet one holds a reddish metal with a plus three charge.')
  },
  'q2-charges': {
    prop: { kind: 'drums', opts: { n: 2, color: 0x6a4a3a, band: 0xc9a23a } },
    steps: overheard('lodestone-tally', 'lodestone-assay',
      'Same metal in both drums. One says plus two and one says plus three.',
      'Either a label is wrong, or one metal can do both.')
  },
  'q3-complex': {
    prop: { kind: 'tank', opts: { liquid: 0x1f3fa8, level: 0.75 }, effects: [{ kind: 'drip', at: 'spout', color: 0x2648b8 }] },
    steps: overheard('lodestone-hauler', 'lodestone-foreman',
      'Ammonia splashed into that drum on the road. It started pale blue.',
      'Now it glows dark blue like ink.')
  },
  'q4-shapes': {
    prop: { kind: 'colorDrums', opts: { colors: [0x3d8868, 0xc97b38] }, effects: [{ kind: 'glow', part: 'glows', max: 0.8 }] },
    steps: overheard('lodestone-guard', 'lodestone-hauler',
      'These two jars list the exact same chemical formula on their tags.',
      'Yet they look and act completely different.')
  },
  'q5-colour': {
    prop: { kind: 'colorDrums', opts: { colors: [0x2255aa, 0x2e8b57, 0xc97b28, 0xb8b8c0] }, effects: [{ kind: 'glow', part: 'glows', max: 0.85 }] },
    steps: happens('voice:lodestone-assay', 'The fire burned every label clean off, leaving only colored liquids.', { walk: true })
  },
  'q6-spin': {
    prop: { kind: 'magnet', effects: [{ kind: 'glow', part: 'disc', max: 0.9 }] },
    steps: happens('voice:lodestone-crane', 'It pulls that drum straight off the line and ignores the one beside it.', { walk: true })
  }
};
