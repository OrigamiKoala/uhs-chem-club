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
      'My stove stayed lit all night and the soup still froze.',
      null)
  },
  'q2-calorimetry': {
    prop: { kind: 'pipe', opts: { len: 2.6, hot: true }, effects: [{ kind: 'glow', part: 'skin', max: 0.85 }, { kind: 'plume', at: 'joint', color: 0xf4e4d0, opacity: 0.18, rise: 0.45, spread: 0.3 }] },
    steps: walkUp('ember-fitter', 'Every stamp and paint band was scraped off this part.')
  },
  'q3-enthalpy': {
    prop: { kind: 'twinVent', effects: [{ kind: 'glow', part: 'skin', max: 1.15 }, { kind: 'plume', at: 'mouth', color: 0xf0dcd0, opacity: 0.24, rise: 0.9, spread: 0.35 }] },
    steps: walkUp('ember-heatcrew', 'We need to compare both burners before the plane leaves.', { speed: 1.5 })
  },
  'q4-bonds': {
    prop: { kind: 'reactTray', opts: { liquidA: 0xab5722, liquidB: 0x628786, hot: true }, effects: [{ kind: 'glow', part: 'skin', max: 0.95 }, { kind: 'bubbles', at: 'centre', color: 0xf5b742 }, { kind: 'plume', at: 'topA', color: 0xeef4f8, opacity: 0.22, rise: 0.55, spread: 0.25 }] },
    steps: overheard('ember-geologist', 'ember-cook',
      'We mixed two vials from the same crate a minute ago.',
      null)
  },
  'q5-hess': {
    prop: { kind: 'pipe', opts: { len: 3.0, burst: true, hot: true }, effects: [{ kind: 'glow', part: 'skin', max: 0.9 }, { kind: 'plume', at: 'joint', color: 0xe8e4dc, opacity: 0.24, rise: 0.65, spread: 0.35 }] },
    steps: walkUp('ember-pumps', 'Only the two side bypasses are still open.', { speed: 1.5 })
  },
  'q6-entropy': {
    prop: { kind: 'gasRig', opts: { hot: false }, effects: [{ kind: 'jet', at: 'jetA', dir: [0, 0.2, 1], speed: 1.8, opacity: 0.5 }, { kind: 'flex', part: 'chamber', amp: 0.1 }, { kind: 'needle', from: 0.9, to: -0.9 }] },
    steps: overheard('ember-pumps', 'ember-fitter',
      'The seal broke while I was standing right next to the deck.',
      null)
  },
  'q7-gibbs': {
    prop: { kind: 'boilVat', opts: { liquid: 0xaad4ec, level: 0.58 }, effects: [{ kind: 'plume', at: 'top', color: 0xe8f4ff, opacity: 0.18, rise: 0.4, spread: 0.3 }] },
    steps: walkUp('ember-warden', 'Compare the water trough inside with the one outside.', { speed: 1.5 })
  }
};
