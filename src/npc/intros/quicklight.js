/** Quicklight: fuel vents flaring hot without warning. The view whips round, and crew run up to show you. */
import { walkUp } from './scenes.js';

const flare = steps => [{ do: 'wait', s: 0.4 }, { do: 'start' }, { do: 'look', at: 'spot', dur: 1.0, rate: 8 }, ...steps];

export const STYLE = 'Towers flaring without warning: a vent flares at your back, the view whips round, and the tower crew come running.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'vent', opts: { hot: true }, effects: [{ kind: 'glow', part: 'skin', max: 1.4 }, { kind: 'plume', at: 'mouth', color: 0xffffff, opacity: 0.1, rise: 1.3, spread: 0.3 }] },
    { kind: 'twinVent', effects: [{ kind: 'glow', part: 'skin', max: 1.2 }, { kind: 'plume', at: 'mouth', color: 0xffffff, opacity: 0.12, rise: 1.2, spread: 0.3 }] }
  ]
};

export const INTROS = {
  'q1-watch': {
    prop: { kind: 'twinVent', effects: [{ kind: 'glow', part: 'skin', max: 1.6 }, { kind: 'plume', at: 'mouth', color: 0xffffff, opacity: 0.16, rise: 1.4, spread: 0.3 }] },
    steps: flare(walkUp('quicklight-sweeper', 'Both stacks burned identical fuel, yet one finished way faster and glowed red.', { speed: 1.5 }))
  },
  'q2-law': {
    prop: { kind: 'boilVat', opts: { liquid: 0xd98a3c, liquidB: 0x6c8ca0, twin: true, level: 0.65, levelB: 0.65 }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xffd080 }, { kind: 'plume', at: 'top', color: 0xf4dec0, opacity: 0.22, rise: 0.7, spread: 0.3 }] },
    steps: flare(walkUp('quicklight-tanker', 'Three separate liquids feed that overheating tank. Come see.', { speed: 1.5 }))
  },
  'q3-time': {
    prop: { kind: 'tank', opts: { liquid: 0xc99640, level: 0.45 }, effects: [{ kind: 'drip', at: 'spout', color: 0xc99640 }, { kind: 'plume', at: 'spout', color: 0xe8d0a0, opacity: 0.16, rise: 0.4, spread: 0.3 }] },
    steps: flare(walkUp('quicklight-radio', 'This fuel drains away on its own every single hour.', { speed: 1.5 }))
  },
  'q4-collide': {
    prop: { kind: 'twinVent', effects: [{ kind: 'glow', part: 'skin', max: 1.5 }, { kind: 'sparks', at: 'mouth', color: 0xffb850 }, { kind: 'plume', at: 'mouth', color: 0xf0d8b0, opacity: 0.2, rise: 1.2, spread: 0.3 }] },
    steps: flare(walkUp('quicklight-weather', 'Cold fuel sat quiet all winter. Once the sun warmed the stack it flared.', { speed: 1.5 }))
  },
  'q5-steps': {
    prop: { kind: 'pipe', opts: { len: 3.0, hot: true, burst: true }, effects: [{ kind: 'glow', part: 'skin', max: 1.0 }, { kind: 'plume', at: 'joint', color: 0xf0e0c0, opacity: 0.24, rise: 0.85, spread: 0.35 }] },
    steps: flare(walkUp('quicklight-chief', 'The whole pipe stalled behind one slow step, then burst hot.', { speed: 1.5 }))
  },
  'q6-shortcut': {
    prop: { kind: 'vent', effects: [{ kind: 'plume', at: 'mouth', color: 0xd8c050, opacity: 0.35, rise: 0.8, spread: 0.5 }] },
    steps: flare(walkUp('quicklight-control', 'Look at what blew out of that vent. Fine yellow dust coats everything.', { speed: 1.5 }))
  }
};
