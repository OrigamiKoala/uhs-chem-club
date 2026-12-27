/** Brinewire: the grid browning out at night, sparks at the clamped poles, and batteries dying in front of you. */
import { cloaked, happens } from './scenes.js';

export const STYLE = 'A grid browning out at night: a hooded figure caught at the pylons, sparks after it runs, and a battery bank dying in front of you.';

export const SYMPTOM = {
  lamps: 'dim',
  props: [
    { kind: 'clamp', effects: [{ kind: 'sparks', at: 'jaw' }] },
    { kind: 'clamp', effects: [{ kind: 'sparks', at: 'jaw' }] }
  ]
};

export const INTROS = {
  'q1-halves': {
    prop: { kind: 'pylon', effects: [{ kind: 'sparks', at: 'joint', color: 0xffb85c }] },
    steps: [
      { do: 'place', who: 'cloak', at: 'stand', face: 'spot' },
      { do: 'look', at: 'spot', dur: 1.4 },
      { do: 'say', who: 'vess', lines: ['Someone was working on those bolted metal plates.'] },
      { do: 'go', who: 'cam', to: 'view', lookAt: 'spot', wait: false },
      { do: 'wait', s: 1.2 },
      { do: 'vanish', who: 'cloak' },
      { do: 'look', at: 'spot', dur: 1.0 },
      { do: 'say', who: 'vess', lines: [], ask: true }
    ]
  },
  'q2-activity': {
    prop: { kind: 'metalRack', opts: { plated: false }, effects: [{ kind: 'sparks', at: 'jaw', color: 0xffc86a }, { kind: 'flicker', part: 'lamp' }] },
    steps: happens('voice:brinewire-meter', 'Look at those two bolted plates. One stays shiny while the other rots away.', { walk: true })
  },
  'q3-galvanic': {
    prop: { kind: 'cells', opts: { n: 4 }, effects: [{ kind: 'dark', part: 'lamp' }] },
    steps: happens('voice:brinewire-cells', 'Our last backup battery just died right after someone cut the tube between its jars.', { snap: true })
  },
  'q4-potential': {
    prop: { kind: 'metalRack', opts: { plated: true }, effects: [{ kind: 'glow', part: 'lamp', max: 0.9 }, { kind: 'sparks', at: 'jaw', color: 0xffe08a }] },
    steps: happens('voice:brinewire-lineman', 'These lamps keep flickering out from low power. We need stronger metal pairs.', { walk: true })
  },
  'q5-load': {
    prop: { kind: 'cells', opts: { n: 3 }, effects: [{ kind: 'flicker', part: 'lamp' }] },
    steps: happens('voice:brinewire-patrol', 'Watch that battery indicator dim slower and slower while the load runs.', { walk: true })
  },
  'q6-electrolysis': {
    prop: { kind: 'clamp', effects: [{ kind: 'sparks', at: 'jaw' }] },
    steps: cloaked('There. Clamping cables straight from the line down into the salty pool.', 'Pure copper is building up where the cable enters the water.', { start: true })
  }
};
