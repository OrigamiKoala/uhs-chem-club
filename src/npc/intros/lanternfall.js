/** Lanternfall: optical troubles happen live across the dark ice while a crew member stands beside each instrument. */
import { witness } from './scenes.js';

export const STYLE = 'Things fail in front of you in the dark: a crew member stands beside each flashing lamp, glowing tube, or sparking plate as it acts up.';

export const SYMPTOM = { lamps: 'sputter', props: [] };

export const INTROS = {
  'q1-wave': {
    prop: { kind: 'beacons', effects: [{ kind: 'blink', part: 'heads' }] },
    steps: witness('lanternfall-watch', null)
  },
  'q2-photon': {
    prop: { kind: 'plate', opts: { lamp: 0xd8352a }, effects: [{ kind: 'glow', part: 'lamp', max: 2.2 }, { kind: 'dark', part: 'cells' }] },
    steps: witness('lanternfall-fitter', null, { walk: true })
  },
  'q3-lines': {
    prop: { kind: 'tube', opts: { color: 0xf0e08a }, effects: [{ kind: 'flicker', part: 'gas' }] },
    steps: witness('lanternfall-keeper', 'Nobody plugged that tube in before it started.', { walk: true })
  },
  'q4-cloud': {
    prop: { kind: 'prism', opts: { colorA: 0x628786, colorB: 0xcca56e, screen: true }, effects: [{ kind: 'glow', part: 'screen', max: 1.5 }, { kind: 'flicker', part: 'beams' }] },
    steps: witness('lanternfall-lenses', 'Scattered hits keep building up across the target screen.', { walk: true })
  },
  'q5-numbers': {
    prop: { kind: 'prism', opts: { colorA: 0xe59b24, colorB: 0x7d8b96, screen: true }, effects: [{ kind: 'glow', part: 'beams', max: 1.6 }, { kind: 'glow', part: 'screen', max: 1.2 }] },
    steps: witness('lanternfall-lenses', 'Each narrow beam snaps to its own separate spot on the glass.', { walk: true })
  },
  'q6-filling': {
    prop: { kind: 'colorDrums', opts: { colors: [0x628786, 0xcca56e, 0xe59b24] }, effects: [{ kind: 'glow', part: 'glows', max: 1.4 }] },
    steps: witness('lanternfall-watch', 'The charge cells light up from the bottom band upward.', { walk: true })
  },
  'q7-pes': {
    prop: { kind: 'heap', opts: { color: 0x7a7a78, r: 0.6, h: 0.45 }, effects: [{ kind: 'plume', color: 0x8a8a88, rise: 0.4, spread: 0.6, opacity: 0.3, drift: 1.2 }] },
    steps: witness('lanternfall-hand', 'That drift showed up inside the doorway after midnight.', { walk: true })
  },
  'q8-trends': {
    prop: { kind: 'plate', effects: [{ kind: 'sparks', at: 'edge' }, { kind: 'dark', part: 'cells' }] },
    steps: witness('lanternfall-fitter', null, { snap: true })
  },
  'q9-absorb': {
    prop: { kind: 'reactTray', opts: { liquidA: 0xd0dce2, liquidB: 0x2f6fae }, effects: [{ kind: 'colorShift', part: 'liqA', from: 0xd0dce2, to: 0x2a66b0, speed: 1.0 }, { kind: 'bubbles', at: 'centre', color: 0x9ec4e8 }] },
    steps: witness('lanternfall-keeper', 'I just opened the coolant drain valve a moment ago.', { walk: true })
  },
  'q10-wavefunctions': {
    prop: { kind: 'prism', opts: { colorA: 0x877178, colorB: 0x628786, screen: true }, effects: [{ kind: 'flicker', part: 'screen' }, { kind: 'glow', part: 'beams', max: 1.5 }] },
    steps: witness('lanternfall-pilot', 'Bright bands keep returning with sharp dark gaps between them.', { walk: true })
  }
};
