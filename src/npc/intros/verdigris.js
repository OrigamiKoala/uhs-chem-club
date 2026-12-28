/** Verdigris: a fortified post dealing with acid runoff. Crew stand beside each reacting trough, pipe, and indicator strip. */
import { fortCall } from './scenes.js';

export const STYLE = 'Fort crew stand beside live acid troughs and reacting tanks, triggering each runoff check right as you step up.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'acidTrough', opts: { liquidA: 0x78a142, liquidB: 0x5c8478, corroded: true }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xc8d890 }, { kind: 'colorShift', part: 'strip', from: 0xd6c88a, to: 0xb8382c, speed: 1.0 }] },
    { kind: 'corrodedVat', opts: { liquid: 0x8ea844, level: 0.6 }, effects: [{ kind: 'drip', at: 'spout', color: 0xb0c860 }, { kind: 'bubbles', at: 'centre', color: 0xc8d890 }] }
  ]
};

export const INTROS = {
  'q1-handover': {
    prop: { kind: 'acidTrough', opts: { liquidA: 0x7d9a3a, liquidB: 0x628786, corroded: true }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xc8d890 }, { kind: 'plume', at: 'top', color: 0xb8c890, opacity: 0.2, rise: 0.35, spread: 0.4 }, { kind: 'colorShift', part: 'strip', from: 0xd6c88a, to: 0xb8382c, speed: 1.2 }] },
    steps: fortCall('verdigris-radio', 'We dipped an indicator strip just as the spill hit the joint.')
  },
  'q2-scale': {
    prop: { kind: 'acidTrough', opts: { liquidA: 0x9cb448, liquidB: 0x6e8a62, corroded: true }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xd8e898 }, { kind: 'plume', at: 'top', color: 0xd0d898, opacity: 0.22, rise: 0.4, spread: 0.3 }, { kind: 'colorShift', part: 'strip', from: 0xd6c88a, to: 0xb8382c, speed: 1.3 }] },
    steps: fortCall('verdigris-sentry', 'Both troughs came straight from the north wall line.')
  },
  'q3-weak': {
    prop: { kind: 'acidTrough', opts: { liquidA: 0x9ab04a, liquidB: 0x8da478, corroded: true }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xd8e898 }, { kind: 'plume', at: 'top', color: 0xd0dc98, opacity: 0.18, rise: 0.35, spread: 0.25 }, { kind: 'colorShift', part: 'strip', from: 0xd6c88a, to: 0xe59b24, speed: 0.9 }] },
    steps: fortCall('verdigris-intake', 'Both labels list the exact same amount of acid on paper.')
  },
  'q4-structure': {
    prop: { kind: 'corrodedVat', opts: { liquid: 0x7e9a3c, level: 0.52 }, effects: [{ kind: 'plume', at: 'centre', color: 0xc0d488, opacity: 0.22, rise: 0.38, spread: 0.5 }, { kind: 'bubbles', at: 'centre', color: 0xd0e090 }] },
    steps: fortCall('verdigris-rigger', 'Each runoff tank corroded the iron lining since dawn.')
  },
  'q5-salts': {
    prop: { kind: 'reactTray', opts: { liquidA: 0x8aa892, liquidB: 0xb4c8a0, sediment: true }, effects: [{ kind: 'bubbles', at: 'centre', color: 0xc8e0d0 }, { kind: 'precipitate', at: 'topA', color: 0xe0e4d0, drop: 0.5 }] },
    steps: fortCall('verdigris-medic', 'The last shift dumped base in and left before checking it.')
  },
  'q9-titrate': {
    prop: { kind: 'reactTray', opts: { liquidA: 0xdcd6cc, liquidB: 0x9ab04a }, effects: [{ kind: 'colorShift', part: 'liqA', from: 0xdcd6cc, to: 0xc97b84, speed: 0.9 }, { kind: 'bubbles', at: 'centre', color: 0xe0eecc }] },
    steps: fortCall('verdigris-medic', 'That sample arrived from the north ditch an hour ago.')
  },
  'q6-titrate': {
    prop: { kind: 'corrodedVat', opts: { liquid: 0x8da436, level: 0.76 }, effects: [{ kind: 'drip', at: 'spout', color: 0xaec458 }, { kind: 'bubbles', at: 'centre', color: 0xcad888 }, { kind: 'plume', at: 'centre', color: 0xc0d488, opacity: 0.16, rise: 0.35, spread: 0.4 }] },
    steps: fortCall('verdigris-rigger', 'This is the last acid tank left along the south marsh.')
  },
  'q7-buffer': {
    prop: { kind: 'acidTrough', opts: { liquidA: 0x628786, liquidB: 0x8fb4c8, corroded: false }, effects: [{ kind: 'colorShift', part: 'strip', from: 0x78a142, to: 0xb8382c, speed: 1.1 }, { kind: 'bubbles', at: 'centre', color: 0xd0e4ec }] },
    steps: fortCall('verdigris-intake', 'Every splash swings the indicator strip right away.')
  },
  'q8-capacity': {
    prop: { kind: 'acidTrough', opts: { liquidA: 0x628786, liquidB: 0x9ab04a, corroded: false }, effects: [{ kind: 'colorShift', part: 'strip', from: 0x78a142, to: 0xe59b24, speed: 1.0 }, { kind: 'plume', at: 'top', color: 0xc0d8c8, opacity: 0.16, rise: 0.3, spread: 0.3 }] },
    steps: fortCall('verdigris-guide', 'The mix held steady all afternoon until just now.')
  }
};
