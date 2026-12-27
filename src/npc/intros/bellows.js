/** Bellows: alarms on the deck. Flexing gas rigs, pinhole jets, and frost/heat tanks erupt while the crew run right up. */
import { alarm } from './scenes.js';

export const STYLE = 'Alarms on the deck: a gas chamber flexes, jets hiss, or a tank bursts, and one of the deck crew runs up beside it to talk.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'gasRig', opts: { hot: true }, effects: [{ kind: 'flex', part: 'chamber', amp: 0.12 }, { kind: 'glow', part: 'skin', max: 0.55 }, { kind: 'needle', from: 1.0, to: -1.1 }, { kind: 'jet', at: 'jetA', dir: [0, 0.1, 1], speed: 1.5, opacity: 0.42 }] },
    { kind: 'burstTank', opts: { frost: false }, effects: [{ kind: 'plume', at: 'breach', color: 0xe2e8ee, opacity: 0.26, rise: 0.85, spread: 0.35 }, { kind: 'needle', from: 1.1, to: -1.2 }] }
  ]
};

export const INTROS = {
  'q1-knocks': {
    prop: { kind: 'gasRig', opts: { hot: false }, effects: [{ kind: 'flex', part: 'chamber', amp: 0.13, speed: 3.6 }, { kind: 'needle', from: 1.1, to: -1.25 }, { kind: 'jet', at: 'jetA', dir: [0, 0.1, 0.9], speed: 1.2, opacity: 0.35 }] },
    steps: alarm('bellows-gauges', 'Nobody touched the supply valve all morning.')
  },
  'q2-laws': {
    prop: { kind: 'gasRig', opts: { frost: true, hot: true }, effects: [{ kind: 'flex', part: 'chamber', amp: 0.08, speed: 2.2 }, { kind: 'glow', part: 'skin', max: 0.65 }, { kind: 'plume', at: 'top', color: 0xeef4f8, opacity: 0.18, rise: 0.55, spread: 0.45 }, { kind: 'needle', from: 0.8, to: -0.9 }] },
    steps: alarm('bellows-firewatch', 'Frost locked every other line on this deck.')
  },
  'q3-ideal': {
    prop: { kind: 'burstTank', opts: { color: 0x3f4e5c }, effects: [{ kind: 'plume', at: 'breach', color: 0xd8e4ee, opacity: 0.28, rise: 0.9, spread: 0.35 }, { kind: 'needle', from: 1.0, to: -1.3 }] },
    steps: alarm('bellows-rigger', 'The last crew who tried cracking a flange lost the whole line.')
  },
  'q4-mixtures': {
    prop: { kind: 'burstTank', opts: { color: 0x5c5042 }, effects: [{ kind: 'plume', at: 'breach', color: 0xf0e2c8, opacity: 0.25, rise: 0.75, spread: 0.4 }, { kind: 'sparks', at: 'breach', color: 0xe59b24 }, { kind: 'needle', from: 0.8, to: -1.1 }] },
    steps: alarm('bellows-master', 'The manifold log only shows total pressure.')
  },
  'q5-speed': {
    prop: { kind: 'gasRig', opts: { frost: false }, effects: [{ kind: 'jet', at: 'jetA', dir: [0, 0.05, 1.0], speed: 2.2, opacity: 0.55, color: 0xeef2f6 }, { kind: 'jet', at: 'jetB', dir: [0, 0.05, 0.8], speed: 0.95, opacity: 0.42, color: 0xcca56e }, { kind: 'needle', from: 0.9, to: -0.6 }] },
    steps: alarm('bellows-valves', 'Both pinholes opened at the same moment.')
  },
  'q6-real': {
    prop: { kind: 'burstTank', opts: { frost: true, hot: true }, effects: [{ kind: 'glow', part: 'skin', max: 0.9 }, { kind: 'plume', at: 'breach', color: 0xe8f2ff, opacity: 0.32, rise: 1.0, spread: 0.4 }, { kind: 'sparks', at: 'breach', color: 0xe59b24 }, { kind: 'needle', from: 1.2, to: -1.35 }] },
    steps: alarm('bellows-courier', 'They compressed that cylinder past half its normal volume.')
  }
};
