/** Ligar: a quarry rescue in progress. The crew run to fetch you to fractured rock, melted walls, and leaking cracks. */
import { walkUp } from './scenes.js';

export const STYLE = 'A rescue in progress: the crew run to fetch you and walk you straight to what the blast did.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'rubble', opts: { cut: true }, effects: [{ kind: 'plume', at: 'crack', color: 0xc8c4b8, rise: 0.4, opacity: 0.2, spread: 0.3 }] },
    { kind: 'rubble', effects: [{ kind: 'plume', at: 'crack', color: 0xb8b4aa, rise: 0.4, opacity: 0.16, spread: 0.3 }] }
  ]
};

export const INTROS = {
  'q1-joins': {
    prop: { kind: 'crystal', opts: { color: 0xaab4bc, cracked: true }, effects: [{ kind: 'plume', at: 'crack', color: 0xd0ccc0, opacity: 0.18, rise: 0.35, spread: 0.3 }] },
    steps: walkUp('ligar-chief', 'The blast cracked two different rock seams side by side.', { speed: 1.5 })
  },
  'q2-lattice': {
    prop: { kind: 'crystal', opts: { color: 0xd9a060, hot: true, cracked: true }, effects: [{ kind: 'glow', part: 'skin', max: 1.1 }, { kind: 'plume', at: 'crack', color: 0xf0d8c0, opacity: 0.18, rise: 0.45, spread: 0.25 }] },
    steps: walkUp('ligar-carter', 'The far wall needs a new brace before the crew go back in.', { speed: 1.5 })
  },
  'q3-distance': {
    prop: { kind: 'rubble', opts: { cut: true }, effects: [{ kind: 'plume', at: 'crack', color: 0xd8c8b8, opacity: 0.22, rise: 0.4, spread: 0.25 }] },
    steps: walkUp('ligar-surveyor', 'Come see the face behind the blast debris.', { speed: 1.5 })
  },
  'q4-dots': {
    prop: { kind: 'rubble', effects: [{ kind: 'plume', at: 'crack', color: 0xc8c4b8, rise: 0.5, opacity: 0.24, spread: 0.3 }] },
    steps: walkUp('ligar-miner', 'Gas snuffed my lamp right beside that seam.', { speed: 1.6 })
  },
  'q5-resonance': {
    prop: { kind: 'crystal', opts: { color: 0x8fb8d0, cracked: true }, effects: [{ kind: 'sparks', at: 'crack', color: 0xe59b24 }] },
    steps: walkUp('ligar-surveyor', 'Our lab scan on the fresh dust contradicted my sketch.', { speed: 1.5 })
  },
  'q6-shape': {
    prop: { kind: 'gasRig', opts: { frost: false }, effects: [{ kind: 'jet', at: 'jetA', dir: [0, 0.15, 1], speed: 1.4, opacity: 0.42 }, { kind: 'needle', from: 0.7, to: -0.7 }] },
    steps: walkUp('ligar-carter', 'Both valves feed from the same fractured manifold.', { speed: 1.5 })
  },
  'q7-polarity': {
    prop: { kind: 'crystal', opts: { color: 0x7098c8, cracked: false }, effects: [{ kind: 'sparks', at: 'crack', color: 0xcca56e }] },
    steps: walkUp('ligar-guard', 'Something strange happened when we carried iron bars past the vent.', { speed: 1.5 })
  },
  'q8-hybrid': {
    prop: { kind: 'crystal', opts: { color: 0xb8a0c8, hot: true, cracked: true }, effects: [{ kind: 'glow', part: 'skin', max: 0.85 }] },
    steps: walkUp('ligar-guard', 'We tested two rock joints along the north drift.', { speed: 1.5 })
  },
  'q9-orbitals': {
    prop: { kind: 'pipe', opts: { len: 2.0 }, effects: [{ kind: 'plume', at: 'joint', color: 0xd0d8e0, opacity: 0.18, rise: 0.4, spread: 0.25 }] },
    steps: walkUp('ligar-medic', 'We cannot open the valve until we know what is inside.', { speed: 1.5 })
  }
};
