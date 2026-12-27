/** Kettle: a foundry arguing with its own records. Workers quarrel over crates, ponds, and impossible stacks of iron. */
import { overheard, calledOver } from './scenes.js';

export const STYLE = 'A foundry quarrelling over its own books: you walk in on arguments over crates and a cloudy pond, and the weighmaster calls you over to a stack that should not exist.';

export const SYMPTOM = { lamps: null, props: [{ kind: 'ingots', opts: { rows: 6 } }] };

export const INTROS = {
  'q2-names': {
    prop: { kind: 'crates', opts: { n: 3, tag: 0x8c2a1e } },
    steps: overheard('kettle-loader', 'kettle-clerk',
      'There are no normal words on these crates, only letters and numbers.',
      'Those formulas tell us what is packed inside.')
  },
  'q3-change': {
    prop: { kind: 'ingots', opts: { rows: 5 } },
    steps: calledOver('kettle-weigh', 'Come look at this stack of iron. The book claims it came from far less ore.')
  },
  'q4-balance': {
    prop: { kind: 'twinVent', effects: [{ kind: 'glow', part: 'skin', max: 0.95 }, { kind: 'plume', at: 'mouth', color: 0xe6ddd0, opacity: 0.22, rise: 0.85, spread: 0.35 }] },
    steps: overheard('kettle-furnace', 'kettle-boss',
      'The furnace burns hot all day turning rock into iron.',
      'Yet the written counts on both sides do not match up.')
  },
  'q5-ionic': {
    prop: { kind: 'pond', opts: { r: 1.5, liquid: 0xd9d2a0 }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xf0e8a8 }] },
    steps: overheard('kettle-assayer', 'kettle-furnace',
      'Look at where those two clear water streams meet.',
      'It turned cloudy yellow right in front of us.')
  },
  'q6-stoich': {
    prop: { kind: 'ingots', opts: { rows: 6 } },
    steps: calledOver('kettle-boss', 'We hauled forty tons of ore in, yet the log records fifty tons of iron.')
  },
  'q8-kinds': {
    prop: { kind: 'boilVat', opts: { liquid: 0x8a6d48, liquidB: 0x5c7c88, twin: true, level: 0.6, levelB: 0.72 }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xead8b0 }] },
    steps: overheard('kettle-clerk', 'kettle-loader',
      'Dozens of old furnace runs sit tangled in one messy logbook.',
      'Half of them behave completely differently.')
  },
  'q9-hsab': {
    prop: { kind: 'boilVat', opts: { liquid: 0x7c8e94, level: 0.66, sediment: true }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xc8d4d8 }] },
    steps: calledOver('kettle-assayer', 'Several metals sit dissolved together inside this clear tank.')
  }
};
