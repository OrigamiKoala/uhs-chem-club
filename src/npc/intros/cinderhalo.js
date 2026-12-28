/** Cinder Halo: the old station where the Fifth Guild works. Warm lead-lined casks sit in freezing dust while crew lead you with counters. */
import { cloaked, walkUp } from './scenes.js';

export const STYLE = 'Inside the Fifth\'s base: hooded figures slip past warm casks while monitors lead you up with clicking radiation counters.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'drums', opts: { n: 5, color: 0x4d5b4a, band: 0xc9a23a, warm: true }, effects: [{ kind: 'glow', part: 'skins', max: 0.35 }, { kind: 'plume', at: 'top', color: 0xffffff, opacity: 0.08, rise: 0.5, spread: 0.6 }] },
    { kind: 'monitor', effects: [{ kind: 'needle', from: 0.8, to: -0.6 }, { kind: 'flicker', part: 'lamp' }] }
  ]
};

export const INTROS = {
  'q1-still-warm': {
    prop: { kind: 'drums', opts: { n: 4, color: 0x4d5b4a, band: 0xc9a23a, warm: true }, effects: [{ kind: 'glow', part: 'skins', max: 0.45 }, { kind: 'plume', at: 'top', color: 0xffffff, opacity: 0.12, rise: 0.55, spread: 0.6 }] },
    steps: cloaked('cinderhalo-monitor', 'A worker just stepped back from that warm rack.', null)
  },
  'q2-what-comes-off': {
    prop: { kind: 'monitor', effects: [{ kind: 'needle', from: 0.8, to: -0.6 }, { kind: 'flicker', part: 'lamp' }] },
    steps: walkUp('cinderhalo-monitor', 'Come check my counter beside the sealed rack.')
  },
  'q3-equations': {
    prop: { kind: 'heap', opts: { color: 0x3a3634, specks: 0x9a9aa0, r: 1.0, h: 0.7 }, effects: [{ kind: 'plume', color: 0xb0a8a0, opacity: 0.16, rise: 0.35, spread: 0.4 }] },
    steps: cloaked('cinderhalo-ranger', 'Someone was sifting through the dust behind the casks.', null)
  },
  'q4-stability': {
    prop: { kind: 'shieldCask', effects: [{ kind: 'glow', part: 'skin', max: 0.8 }, { kind: 'plume', at: 'top', color: 0xf0ece0, opacity: 0.14, rise: 0.5, spread: 0.4 }] },
    steps: walkUp('cinderhalo-veteran', 'Some samples inside this vault cooled long ago while others stay hot.')
  },
  'q5-half-gone': {
    prop: { kind: 'jars', opts: { colors: [0x8c8a72, 0x5d8db0, 0xb8b29a] }, effects: [{ kind: 'plume', at: 'top', color: 0xd8e0d8, opacity: 0.14, rise: 0.3, spread: 0.3 }] },
    steps: walkUp('cinderhalo-ranger', 'We recovered these sample vials from the shuttered camp downrange.')
  },
  'q6-shortfall': {
    prop: { kind: 'shieldCask', effects: [{ kind: 'glow', part: 'skin', max: 1.15 }, { kind: 'plume', at: 'top', color: 0xffffff, opacity: 0.2, rise: 0.8, spread: 0.45 }] },
    steps: cloaked('cinderhalo-veteran', 'Someone hurried away from the main vault door.', null)
  }
};
