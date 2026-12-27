/** Ember Reach: a cold colony over hot rock. The crew argue over frosted pipes and show you where the heat went. */
import { overheard, walkUp } from './scenes.js';

export const STYLE = 'A colony going cold on top of a volcano: you walk in on the shelter crew arguing over the frost, and the pipe fitter fetches you to what he found.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'pipe', opts: { frost: true, len: 3.6 }, effects: [{ kind: 'plume', at: 'joint', color: 0xeef4f6, opacity: 0.18, rise: -0.15, spread: 0.5, down: true }] },
    { kind: 'pipe', opts: { frost: true, len: 2.8, valve: false }, effects: [{ kind: 'plume', at: 'ground', color: 0xeef4f6, opacity: 0.14, rise: 0.3, spread: 0.4 }] }
  ]
};

export const INTROS = {
  'q1-flow': {
    prop: { kind: 'pipe', opts: { frost: true }, effects: [{ kind: 'plume', at: 'joint', color: 0xeef4f6, opacity: 0.22, rise: 0.25, spread: 0.5 }] },
    steps: overheard('ember-cook', 'ember-warden',
      'My stove is lit and the soup still froze overnight.',
      'And thick frost covers this pipe right on top of hot rock.')
  },
  'q2-calorimetry': {
    prop: { kind: 'pipe', opts: { len: 2.6, hot: true }, effects: [{ kind: 'glow', part: 'skin', max: 0.85 }, { kind: 'plume', at: 'joint', color: 0xf4e4d0, opacity: 0.16, rise: 0.45, spread: 0.3 }] },
    steps: walkUp('ember-fitter', 'A strange hot metal pipe runs straight into the rock. Come look.',
      { show: 'No stamp, no paint band, nothing to say which metal it is.' })
  },
  'q3-enthalpy': {
    prop: { kind: 'twinVent', effects: [{ kind: 'glow', part: 'skin', max: 1.15 }, { kind: 'plume', at: 'mouth', color: 0xf0dcd0, opacity: 0.24, rise: 0.9, spread: 0.35 }] },
    steps: walkUp('ember-heatcrew', 'One burner gives far more warmth than the tank beside it for the same mass.', { speed: 1.5 })
  },
  'q4-bonds': {
    prop: { kind: 'boilVat', opts: { liquid: 0xd96838, liquidB: 0x6ca4c8, twin: true, level: 0.65, levelB: 0.65 }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xffd0b0 }, { kind: 'plume', at: 'top', color: 0xeef4f8, opacity: 0.2, rise: 0.55, spread: 0.25 }] },
    steps: overheard('ember-geologist', 'ember-cook',
      'One jar boiled hot the moment we mixed it.',
      'And the jar right next to it grew icy cold.')
  },
  'q5-hess': {
    prop: { kind: 'pipe', opts: { len: 3.0, burst: true, hot: true }, effects: [{ kind: 'glow', part: 'skin', max: 0.9 }, { kind: 'plume', at: 'joint', color: 0xe8e4dc, opacity: 0.24, rise: 0.65, spread: 0.35 }] },
    steps: walkUp('ember-pumps', 'The main heating pipe is sealed solid, so only the side pipes can be measured.', { speed: 1.5 })
  },
  'q6-entropy': {
    prop: { kind: 'burstTank', opts: { color: 0x5c646a }, effects: [{ kind: 'plume', at: 'breach', color: 0xe8eef4, opacity: 0.28, rise: 0.8, spread: 0.55 }, { kind: 'needle', from: 0.9, to: -0.9 }] },
    steps: overheard('ember-pumps', 'ember-fitter',
      'Gas rushed out across the entire deck the instant the seal cracked.',
      'And not a single puff ever drifted back inside.')
  },
  'q7-gibbs': {
    prop: { kind: 'boilVat', opts: { liquid: 0xaad4ec, level: 0.58 }, effects: [{ kind: 'plume', at: 'top', color: 0xe8f4ff, opacity: 0.16, rise: 0.4, spread: 0.3 }] },
    steps: walkUp('ember-warden', 'Ice melts right in front of us while cold water freezes hard outside.', { speed: 1.5 })
  }
};
