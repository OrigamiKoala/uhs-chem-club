/** Kettle: a foundry arguing with its own records. Workers quarrel over crates, cloudy ponds, and impossible stacks of iron. */
import { overheard, calledOver } from './scenes.js';

export const STYLE = 'A foundry quarrelling over its own books: you walk in on arguments over crates and a cloudy pond, and the weighmaster calls you over to a stack that should not exist.';

export const SYMPTOM = { lamps: null, props: [{ kind: 'ingots', opts: { rows: 6 }, effects: [{ kind: 'plume', at: 'top', color: 0xd8cec0, opacity: 0.12, rise: 0.3, spread: 0.4 }] }] };

export const INTROS = {
  'q2-names': {
    prop: { kind: 'crates', opts: { n: 3, tag: 0x8c2a1e }, effects: [{ kind: 'plume', at: 'top', color: 0xd8d0c4, opacity: 0.12, rise: 0.25, spread: 0.45 }] },
    steps: overheard('kettle-loader', 'kettle-clerk',
      'Every crate off the morning barge came stenciled without a word.',
      null)
  },
  'q3-change': {
    prop: { kind: 'ingots', opts: { rows: 5 }, effects: [{ kind: 'plume', at: 'top', color: 0xd8c8b4, opacity: 0.14, rise: 0.3, spread: 0.4 }] },
    steps: calledOver('kettle-weigh', 'The morning weigh sheet does not agree with the pallet.')
  },
  'q4-balance': {
    prop: { kind: 'twinVent', effects: [{ kind: 'glow', part: 'skin', max: 0.95 }, { kind: 'plume', at: 'mouth', color: 0xe6ddd0, opacity: 0.22, rise: 0.85, spread: 0.35 }] },
    steps: overheard('kettle-furnace', 'kettle-boss',
      'The smelter has run nonstop since dawn.',
      null)
  },
  'q5-ionic': {
    prop: { kind: 'reactTray', opts: { liquidA: 0xd9d2a0, liquidB: 0xbfd8e6, sediment: true }, effects: [{ kind: 'precipitate', at: 'topA', color: 0xf0e8a8, drop: 0.5 }, { kind: 'bubbles', at: 'centre', color: 0xf0e8a8 }] },
    steps: overheard('kettle-assayer', 'kettle-furnace',
      'Two clear streams crossed in that trench a moment ago.',
      null)
  },
  'q6-stoich': {
    prop: { kind: 'ingots', opts: { rows: 6 }, effects: [{ kind: 'plume', at: 'top', color: 0xe0d4c2, opacity: 0.14, rise: 0.32, spread: 0.4 }] },
    steps: calledOver('kettle-boss', 'Someone signed off on the smelter ledger before checking the yard.')
  },
  'q8-kinds': {
    prop: { kind: 'boilVat', opts: { liquid: 0x8a6d48, liquidB: 0x5c7c88, twin: true, level: 0.6, levelB: 0.72 }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xead8b0 }] },
    steps: overheard('kettle-clerk', 'kettle-loader',
      'Every run from last month ended up in one unlabelled binder.',
      null)
  },
  'q9-hsab': {
    prop: { kind: 'reactTray', opts: { liquidA: 0x628786, liquidB: 0x9aa1a6, sediment: true }, effects: [{ kind: 'precipitate', at: 'topA', color: 0xc8d4d8, drop: 0.48 }, { kind: 'bubbles', at: 'centre', color: 0xd0d8dc }] },
    steps: calledOver('kettle-assayer', 'The rinse bath collected runoff from three separate lines.')
  }
};
