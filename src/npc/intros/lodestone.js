/** Lodestone: a canyon of color-shifting reaction flasks and a magnetic separator arch pulling dark iron filings upward. */
import { overheard, witness } from './scenes.js';

export const STYLE = 'A canyon of mislabelled drums: the tally crew argue by shifting solutions, and stand beside the magnetic arch as it sorts metal on its own.';

export const SYMPTOM = { lamps: null, props: [{ kind: 'magSorter', effects: [{ kind: 'glow', part: 'coil', max: 0.7 }, { kind: 'pull', at: 'pole', color: 0x4b4741 }] }] };

export const INTROS = {
  'q1-dblock': {
    prop: { kind: 'colorDrums', opts: { colors: [0x9e4b2e, 0xc87a2a, 0x6b7a88] }, effects: [{ kind: 'glow', part: 'glows', max: 0.7 }] },
    steps: overheard('lodestone-assay', 'lodestone-tally',
      'Every stencil on this pallet arrived from the same smelter.',
      null)
  },
  'q2-charges': {
    prop: { kind: 'drums', opts: { n: 2, color: 0x6a4a3a, band: 0xc9a23a }, effects: [{ kind: 'plume', at: 'top', color: 0xd8d0c4, opacity: 0.14, rise: 0.25, spread: 0.35 }] },
    steps: overheard('lodestone-tally', 'lodestone-assay',
      'Both drums came out of the same shipment crate.',
      null)
  },
  'q3-complex': {
    prop: { kind: 'reactTray', opts: { liquidA: 0x5c94b8, liquidB: 0x1f3fa8 }, effects: [{ kind: 'colorShift', part: 'liqA', from: 0x5c94b8, to: 0x1c3598, speed: 0.9 }, { kind: 'bubbles', at: 'centre', color: 0x9ec4e8 }] },
    steps: overheard('lodestone-hauler', 'lodestone-foreman',
      'I tipped the ammonia reagent bottle right beside the sample flask.',
      null)
  },
  'q4-shapes': {
    prop: { kind: 'colorDrums', opts: { colors: [0x3d8868, 0xc97b38] }, effects: [{ kind: 'glow', part: 'glows', max: 0.8 }] },
    steps: overheard('lodestone-guard', 'lodestone-hauler',
      'The shipment invoice swears both flasks hold the same compound.',
      null)
  },
  'q5-colour': {
    prop: { kind: 'colorDrums', opts: { colors: [0x2255aa, 0x2e8b57, 0xc97b28, 0xb8b8c0] }, effects: [{ kind: 'glow', part: 'glows', max: 0.85 }] },
    steps: witness('lodestone-assay', null, { walk: true })
  },
  'q6-spin': {
    prop: { kind: 'magSorter', effects: [{ kind: 'glow', part: 'coil', max: 1.0 }, { kind: 'pull', at: 'pole', color: 0x3b3832, rise: 0.7 }] },
    steps: witness('lodestone-crane', null, { walk: true })
  }
};
