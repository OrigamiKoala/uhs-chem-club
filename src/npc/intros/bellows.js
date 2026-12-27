/** Bellows: alarms on the deck. Gauges spike, tanks burst open, and vents hiss while the crew run over with you behind. */
import { alarm } from './scenes.js';

export const STYLE = 'Alarms on the deck: a gauge or a vent goes off, the view snaps to it, and one of the deck crew runs over with you behind.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'cylinder', opts: { hot: true }, effects: [{ kind: 'glow', part: 'skin', max: 0.5 }, { kind: 'plume', at: 'top', color: 0xffffff, opacity: 0.08, rise: 0.6, spread: 0.5 }] },
    { kind: 'burstTank', opts: { frost: false }, effects: [{ kind: 'plume', at: 'breach', color: 0xe2e8ee, opacity: 0.26, rise: 0.85, spread: 0.35 }, { kind: 'needle', from: 1.1, to: -1.2 }] }
  ]
};

export const INTROS = {
  'q1-knocks': {
    prop: { kind: 'gauge', effects: [{ kind: 'needle' }] },
    steps: alarm('bellows-gauges', 'Nobody touched this valve all morning, yet the needle keeps climbing toward red.')
  },
  'q2-laws': {
    prop: { kind: 'cylinder', opts: { hot: true }, effects: [{ kind: 'glow', part: 'skin', max: 0.65 }, { kind: 'plume', at: 'top', color: 0xffffff, opacity: 0.12, rise: 0.65, spread: 0.5 }] },
    steps: alarm('bellows-firewatch', 'Frost covers the whole deck, yet that sealed cylinder refuses to cool down.')
  },
  'q3-ideal': {
    prop: { kind: 'burstTank', opts: { color: 0x3f4e5c }, effects: [{ kind: 'plume', at: 'breach', color: 0xd8e4ee, opacity: 0.28, rise: 0.9, spread: 0.35 }, { kind: 'needle', from: 1.0, to: -1.3 }] },
    steps: alarm('bellows-rigger', 'That tank blew wide open when someone tried to peek inside.')
  },
  'q4-mixtures': {
    prop: { kind: 'burstTank', opts: { color: 0x5c5042 }, effects: [{ kind: 'plume', at: 'breach', color: 0xf0e2c8, opacity: 0.25, rise: 0.75, spread: 0.4 }, { kind: 'sparks', at: 'breach', color: 0xffc46a }, { kind: 'needle', from: 0.8, to: -1.1 }] },
    steps: alarm('bellows-master', 'A second gas poured straight into the line and blew the seal clean off.')
  },
  'q5-speed': {
    prop: { kind: 'vent', effects: [{ kind: 'plume', at: 'mouth', color: 0xe8e8f0, opacity: 0.18, rise: 1.0, spread: 0.22 }] },
    steps: alarm('bellows-valves', 'Hear that hiss? Invisible gas is leaking fast from that pinhole.')
  },
  'q6-real': {
    prop: { kind: 'burstTank', opts: { frost: true, hot: true }, effects: [{ kind: 'glow', part: 'skin', max: 0.9 }, { kind: 'plume', at: 'breach', color: 0xe8f2ff, opacity: 0.32, rise: 1.0, spread: 0.4 }, { kind: 'sparks', at: 'breach', color: 0xffaa55 }, { kind: 'needle', from: 1.2, to: -1.35 }] },
    steps: alarm('bellows-courier', 'This tank shattered right after they squeezed it down, even though the math looked safe.')
  }
};
