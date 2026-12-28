/** Mirrowen: a frozen harbor where a hooded figure slips away while dock crew wait beside steaming vats and crystals. */
import { cloaked, overheard } from './scenes.js';

export const STYLE = 'A frozen harbour with someone on the ice: a hooded figure slips away while dock crew stand beside what was left behind.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'iceboat', effects: [{ kind: 'plume', at: 'top', color: 0xe6f0f6, opacity: 0.14, rise: 0.35, spread: 0.7 }] },
    { kind: 'iceboat', effects: [{ kind: 'plume', at: 'top', color: 0xe6f0f6, opacity: 0.12, rise: 0.3, spread: 0.6 }] }
  ]
};

export const INTROS = {
  'q1-states': {
    prop: { kind: 'iceboat', effects: [{ kind: 'plume', at: 'top', color: 0xeef6ff, opacity: 0.2, rise: 0.4, spread: 0.65 }] },
    steps: cloaked('mirrowen-dockwatch', 'Someone crouched beside the skiff emptying a dark flask into the water.', null)
  },
  'q2-grip': {
    prop: { kind: 'crystal', opts: { color: 0xb6d8ee, cracked: true }, effects: [{ kind: 'plume', at: 'crack', color: 0xeef6ff, opacity: 0.18, rise: 0.28, spread: 0.3 }] },
    steps: overheard('mirrowen-barge', 'mirrowen-crane',
      'Normal frost shatters in one swing of my hammer.',
      null)
  },
  'q3-boil': {
    prop: { kind: 'boilVat', opts: { liquid: 0x6ea6c8, level: 0.52 }, effects: [{ kind: 'plume', at: 'top', color: 0xeef6ff, opacity: 0.24, rise: 0.6, spread: 0.35 }] },
    steps: overheard('mirrowen-dockwatch', 'mirrowen-harbour',
      'Vapor drifts straight off the surface in this cold wind.',
      null)
  },
  'q4-solids': {
    prop: { kind: 'icewall', effects: [{ kind: 'plume', at: 'top', color: 0xe8f4ff, opacity: 0.16, rise: 0.3, spread: 0.55 }] },
    steps: overheard('mirrowen-cutter', 'mirrowen-chemist',
      'My saw bites cleanly through ordinary harbor ice.',
      null)
  },
  'q5-crossing': {
    prop: { kind: 'boilVat', opts: { liquid: 0xc2e2f2, level: 0.72 }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xffffff }, { kind: 'plume', at: 'top', color: 0xe8f4ff, opacity: 0.26, rise: 0.65, spread: 0.35 }] },
    steps: overheard('mirrowen-harbour', 'mirrowen-cutter',
      'We kept the burner running for ten straight minutes.',
      null)
  },
  'q6-solution': {
    prop: { kind: 'reactTray', opts: { liquidA: 0x5d8db0, liquidB: 0xd0d8de, sediment: true }, effects: [{ kind: 'colorShift', part: 'liqA', from: 0xd0d8de, to: 0x42877f, speed: 0.8 }, { kind: 'precipitate', at: 'topA', color: 0xe8e4d8, drop: 0.45 }] },
    steps: cloaked('mirrowen-harbour', 'That hooded worker tipped the last drum into the slipway.', null)
  },
  'q7-separate': {
    prop: { kind: 'boilVat', opts: { liquid: 0x5c96a8, level: 0.6, sediment: true }, effects: [{ kind: 'plume', at: 'top', color: 0xf0f6fa, opacity: 0.22, rise: 0.65, spread: 0.3 }] },
    steps: overheard('mirrowen-chemist', 'mirrowen-barge',
      'Running this sample through filter paper caught nothing.',
      null)
  }
};
