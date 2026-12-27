/** Lanternfall: the lamps are out across the ice, and optical troubles happen in front of you while the crew call from the dark. */
import { happens } from './scenes.js';

export const STYLE = 'Things fail in front of you in the dark: a lamp lights and does nothing, a tube starts to glow, coolant runs blue, while the crew call out from out of sight.';

export const SYMPTOM = { lamps: 'sputter', props: [] };

export const INTROS = {
  'q1-wave': {
    prop: { kind: 'beacons', effects: [{ kind: 'blink', part: 'heads' }] },
    steps: happens('voice:lanternfall-watch', 'Watch the mast on the point. Red and violet, flashing together.')
  },
  'q2-photon': {
    prop: { kind: 'plate', opts: { lamp: 0xd8352a }, effects: [{ kind: 'glow', part: 'lamp', max: 2.2 }, { kind: 'dark', part: 'cells' }] },
    steps: happens('voice:lanternfall-fitter', 'The brightest red lamp shines right on the plate, yet zero power moves.', { walk: true })
  },
  'q3-lines': {
    prop: { kind: 'tube', opts: { color: 0xf0e08a }, effects: [{ kind: 'flicker', part: 'gas' }] },
    steps: happens('voice:lanternfall-keeper', 'Nobody plugged that tube in. It began glowing on its own in the dark.', { walk: true })
  },
  'q4-cloud': {
    prop: { kind: 'prism', opts: { colorA: 0x5aa8ff, colorB: 0x99ccff, screen: true }, effects: [{ kind: 'glow', part: 'screen', max: 1.5 }, { kind: 'flicker', part: 'beams' }] },
    steps: happens('voice:lanternfall-lenses', 'Look at the glowing target screen. Scattered spots keep building a round cloud.', { walk: true })
  },
  'q5-numbers': {
    prop: { kind: 'prism', opts: { colorA: 0xffb347, colorB: 0x6ba6ff, screen: true }, effects: [{ kind: 'glow', part: 'beams', max: 1.6 }, { kind: 'glow', part: 'screen', max: 1.2 }] },
    steps: happens('voice:lanternfall-lenses', 'Each narrow beam snaps to a separate glowing slot on the screen.', { walk: true })
  },
  'q6-filling': {
    prop: { kind: 'colorDrums', opts: { colors: [0x3d7be0, 0x5da4f0, 0x8ec5ff] }, effects: [{ kind: 'glow', part: 'glows', max: 1.4 }] },
    steps: happens('voice:lanternfall-watch', 'The tower charge cells are lighting up from the lowest band upward.', { walk: true })
  },
  'q7-pes': {
    prop: { kind: 'heap', opts: { color: 0x7a7a78, r: 0.6, h: 0.45 }, effects: [{ kind: 'plume', color: 0x8a8a88, rise: 0.4, spread: 0.6, opacity: 0.3, drift: 1.2 }] },
    steps: happens('voice:lanternfall-hand', 'That gray dust drifted straight under the dark tower door after midnight.', { walk: true })
  },
  'q8-trends': {
    prop: { kind: 'plate', effects: [{ kind: 'sparks', at: 'edge' }, { kind: 'dark', part: 'cells' }] },
    steps: happens('voice:lanternfall-fitter', 'The last solar plate just cracked and threw sparks across the frame.', { snap: true })
  },
  'q9-absorb': {
    prop: { kind: 'tank', opts: { liquid: 0x2f6fae, level: 0.5 }, effects: [{ kind: 'drip', at: 'spout', color: 0x3a7cc0 }] },
    steps: happens('voice:lanternfall-keeper', 'Open the drain valve on the coolant tank. It should run clear, not blue.', { walk: true })
  },
  'q10-wavefunctions': {
    prop: { kind: 'prism', opts: { colorA: 0xc28cff, colorB: 0x5ec6ff, screen: true }, effects: [{ kind: 'flicker', part: 'screen' }, { kind: 'glow', part: 'beams', max: 1.5 }] },
    steps: happens('voice:lanternfall-pilot', 'Bright glowing bands stand out on the screen with sharp dark gaps between them.', { walk: true })
  }
};
