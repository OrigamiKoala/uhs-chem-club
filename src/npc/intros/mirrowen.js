/** Mirrowen: a harbor frozen shut overnight, and a hooded figure on the ice who slips away as you get close. */
import { cloaked, overheard } from './scenes.js';

export const STYLE = 'A frozen harbour with someone on the ice: a hooded figure is seen at the trouble, and slips away as you come close.';

export const SYMPTOM = {
  lamps: null,
  props: [{ kind: 'iceboat' }, { kind: 'iceboat' }]
};

export const INTROS = {
  'q1-states': {
    prop: { kind: 'iceboat' },
    steps: cloaked('Someone is out by the frozen boat, pouring something onto the water.', 'Gone. The entire canal froze solid overnight.')
  },
  'q2-grip': {
    prop: { kind: 'crystal', opts: { color: 0xb6d8ee, cracked: true }, effects: [{ kind: 'plume', at: 'crack', color: 0xeef6ff, opacity: 0.16, rise: 0.25, spread: 0.3 }] },
    steps: overheard('mirrowen-barge', 'mirrowen-crane',
      'My heavy hammer bounced right off that chunk of ice.',
      'Normal frost shatters in one swing.')
  },
  'q3-boil': {
    prop: { kind: 'boilVat', opts: { liquid: 0x6ea6c8, level: 0.52 }, effects: [{ kind: 'plume', at: 'top', color: 0xeef6ff, opacity: 0.24, rise: 0.6, spread: 0.35 }] },
    steps: overheard('mirrowen-dockwatch', 'mirrowen-harbour',
      'Cool harbor puddles are shrinking away even though nothing is boiling.',
      'Vapor drifts right off the top in cold wind.')
  },
  'q4-solids': {
    prop: { kind: 'icewall' },
    steps: overheard('mirrowen-cutter', 'mirrowen-chemist',
      'My saw cuts ordinary ice fast. It skids right off this clear wall.',
      'Ice and glass look alike until you warm them.')
  },
  'q5-crossing': {
    prop: { kind: 'boilVat', opts: { liquid: 0xc2e2f2, level: 0.72 }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xffffff }, { kind: 'plume', at: 'top', color: 0xe8f4ff, opacity: 0.26, rise: 0.65, spread: 0.35 }] },
    steps: overheard('mirrowen-harbour', 'mirrowen-cutter',
      'We kept pouring heat onto this frozen block for ten minutes.',
      'Yet the thermometer stayed frozen on the exact same line.')
  },
  'q6-solution': {
    prop: { kind: 'drums', opts: { n: 2, color: 0x4a5560, band: 0x8c2a1e, tipped: true }, effects: [{ kind: 'plume', at: 'top', color: 0xd0e4ee, opacity: 0.16, rise: 0.35, spread: 0.45 }] },
    steps: cloaked('Down on the dock by those tipped drums, that hooded worker again.', 'They emptied the chemical straight into the water.')
  },
  'q7-separate': {
    prop: { kind: 'boilVat', opts: { liquid: 0x5c96a8, level: 0.6, sediment: true }, effects: [{ kind: 'plume', at: 'top', color: 0xf0f6fa, opacity: 0.22, rise: 0.65, spread: 0.3 }] },
    steps: overheard('mirrowen-chemist', 'mirrowen-barge',
      'The water looks clear now, yet the spilled chemical is still inside.',
      'Running it through paper caught nothing at all.')
  }
};
