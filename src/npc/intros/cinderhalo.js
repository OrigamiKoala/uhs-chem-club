/** Cinder Halo: the old station where the Fifth Guild works. Warm lead-lined casks sit in freezing dust while counters click. */
import { cloaked, walkUp } from './scenes.js';

export const STYLE = 'Inside the Fifth\'s base: hooded figures moving between drums and slag, and the radiation monitor leading you by his counter.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'drums', opts: { n: 5, color: 0x4d5b4a, band: 0xc9a23a, warm: true }, effects: [{ kind: 'glow', part: 'skins', max: 0.35 }, { kind: 'plume', at: 'top', color: 0xffffff, opacity: 0.06, rise: 0.5, spread: 0.6 }] },
    { kind: 'monitor', effects: [{ kind: 'needle', from: 0.8, to: -0.6 }, { kind: 'flicker', part: 'lamp' }] }
  ]
};

export const INTROS = {
  'q1-still-warm': {
    prop: { kind: 'drums', opts: { n: 4, color: 0x4d5b4a, band: 0xc9a23a, warm: true }, effects: [{ kind: 'glow', part: 'skins', max: 0.4 }, { kind: 'plume', at: 'top', color: 0xffffff, opacity: 0.09, rise: 0.55, spread: 0.6 }] },
    steps: cloaked('One of the workers just stepped away from those sealed drums.', 'The air is freezing, yet the metal walls stay warm to the touch.')
  },
  'q2-what-comes-off': {
    prop: { kind: 'monitor', effects: [{ kind: 'needle', from: 0.8, to: -0.6 }, { kind: 'flicker', part: 'lamp' }] },
    steps: walkUp('cinderhalo-monitor', 'Stand beside my detector. It keeps clicking even though every drum is sealed.')
  },
  'q3-equations': {
    prop: { kind: 'heap', opts: { color: 0x3a3634, specks: 0x9a9aa0, r: 1.0, h: 0.7 }, effects: [{ kind: 'plume', color: 0xb0a8a0, opacity: 0.14, rise: 0.35, spread: 0.4 }] },
    steps: cloaked('Someone was sorting through this leftover dust pile.', 'Metals sit in there that nobody ever put inside.')
  },
  'q4-stability': {
    prop: { kind: 'shieldCask', effects: [{ kind: 'glow', part: 'skin', max: 0.75 }, { kind: 'plume', at: 'top', color: 0xf0ece0, opacity: 0.12, rise: 0.5, spread: 0.4 }] },
    steps: walkUp('cinderhalo-veteran', 'Look inside that cracked cask. Some samples stopped changing long ago while others stay hot.')
  },
  'q5-half-gone': {
    prop: { kind: 'jars', opts: { colors: [0x8c8a72, 0x5d8db0, 0xb8b29a] }, effects: [{ kind: 'plume', color: 0xd8e0d8, opacity: 0.12, rise: 0.3, spread: 0.3 }] },
    steps: walkUp('cinderhalo-ranger', 'The old camp left no dated logs behind, only these sealed sample jars.')
  },
  'q6-shortfall': {
    prop: { kind: 'shieldCask', effects: [{ kind: 'glow', part: 'skin', max: 1.1 }, { kind: 'plume', at: 'top', color: 0xffffff, opacity: 0.18, rise: 0.8, spread: 0.45 }] },
    steps: cloaked('Someone hurried off from the main station door.', 'There is no fuel pipe going in, yet it pours out steady warmth.')
  }
};
