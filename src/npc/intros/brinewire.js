/** Brinewire: the grid browning out at night, live electrolytic cells, sparks at clamped poles, and crew standing by. */
import { cloaked, witness } from './scenes.js';

export const STYLE = 'A grid browning out at night: a crew member stands beside each sparking rack, dying cell, or bubbling plating bath as trouble hits.';

export const SYMPTOM = {
  lamps: 'dim',
  props: [
    { kind: 'clamp', effects: [{ kind: 'sparks', at: 'jaw' }] },
    { kind: 'clamp', effects: [{ kind: 'sparks', at: 'jaw' }] }
  ]
};

export const INTROS = {
  'q1-halves': {
    prop: { kind: 'pylon', effects: [{ kind: 'sparks', at: 'joint', color: 0xf5b742 }] },
    steps: cloaked('brinewire-lineman', 'Someone was loosening the bolts on those two metal plates.', null)
  },
  'q2-activity': {
    prop: { kind: 'metalRack', opts: { plated: false }, effects: [{ kind: 'sparks', at: 'jaw', color: 0xf5b742 }, { kind: 'flicker', part: 'lamp' }] },
    steps: witness('brinewire-meter', 'Only one side of the bolted rack is corroding.', { walk: true })
  },
  'q3-galvanic': {
    prop: { kind: 'cells', opts: { n: 4 }, effects: [{ kind: 'dark', part: 'lamp' }] },
    steps: witness('brinewire-cells', 'I watched the bridge tube snap a minute ago.', { snap: true })
  },
  'q4-potential': {
    prop: { kind: 'metalRack', opts: { plated: true }, effects: [{ kind: 'glow', part: 'lamp', max: 0.9 }, { kind: 'sparks', at: 'jaw', color: 0xe59b24 }] },
    steps: witness('brinewire-lineman', 'The lights dim every time a heavy pump kicks on.', { walk: true })
  },
  'q5-load': {
    prop: { kind: 'cells', opts: { n: 3 }, effects: [{ kind: 'flicker', part: 'lamp' }] },
    steps: witness('brinewire-patrol', 'I left this cell running under full load since dusk.', { walk: true })
  },
  'q6-electrolysis': {
    prop: { kind: 'electroCell', opts: { liquid: 0x42877f }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xd8e8e6 }, { kind: 'colorShift', part: 'cathode', from: 0x9aa1a6, to: 0xb06a3e, speed: 0.8 }, { kind: 'sparks', at: 'lead', color: 0xf5b742 }, { kind: 'glow', part: 'lamp', max: 1.0 }] },
    steps: cloaked('brinewire-patrol', 'Someone clamped live cables straight down into the bath.', null, { start: true })
  }
};
