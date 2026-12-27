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
    steps: walkUp('ligar-chief', 'Half this rubble crumbles like chalk while the piece beside it bends iron bars.', { speed: 1.5 })
  },
  'q2-lattice': {
    prop: { kind: 'crystal', opts: { color: 0xd9a060, hot: true, cracked: true }, effects: [{ kind: 'glow', part: 'skin', max: 1.1 }, { kind: 'plume', at: 'crack', color: 0xf0d8c0, opacity: 0.18, rise: 0.45, spread: 0.25 }] },
    steps: walkUp('ligar-carter', 'The tunnel cracked wide open under the heat. We need stone that holds without shocking anyone.', { speed: 1.5 })
  },
  'q3-distance': {
    prop: { kind: 'rubble', opts: { cut: true }, effects: [{ kind: 'plume', at: 'crack', color: 0xd8c8b8, opacity: 0.22, rise: 0.4, spread: 0.25 }] },
    steps: walkUp('ligar-surveyor', 'Look at that wall: sliced straight through and smooth as glass.', { speed: 1.5 })
  },
  'q4-dots': {
    prop: { kind: 'rubble', effects: [{ kind: 'plume', at: 'crack', color: 0xc8c4b8, rise: 0.5, opacity: 0.24, spread: 0.3 }] },
    steps: walkUp('ligar-miner', 'Gas keeps pouring straight out of the crack, and it snuffed my lamp.', { speed: 1.6, show: 'The sensor reads carbon dioxide.' })
  },
  'q5-resonance': {
    prop: { kind: 'crystal', opts: { color: 0x8fb8d0, cracked: true }, effects: [{ kind: 'sparks', at: 'crack', color: 0xaad4ff }] },
    steps: walkUp('ligar-surveyor', 'Our lab scan on the fresh dust shows identical bond lengths where they should differ.', { speed: 1.5 })
  },
  'q6-shape': {
    prop: { kind: 'pipe', opts: { len: 2.2, burst: true }, effects: [{ kind: 'plume', at: 'joint', color: 0xc8d0d8, opacity: 0.22, rise: 0.55, spread: 0.35 }] },
    steps: walkUp('ligar-carter', 'Two gas samples leaked from this burst pipe and behave totally differently.', { speed: 1.5 })
  },
  'q7-polarity': {
    prop: { kind: 'crystal', opts: { color: 0x7098c8, cracked: false }, effects: [{ kind: 'sparks', at: 'crack', color: 0xe6d49a }] },
    steps: walkUp('ligar-guard', 'Fine dust from one leaking gas sticks straight onto charged steel tools.', { speed: 1.5 })
  },
  'q8-hybrid': {
    prop: { kind: 'crystal', opts: { color: 0xb8a0c8, hot: true, cracked: true }, effects: [{ kind: 'glow', part: 'skin', max: 0.85 }] },
    steps: walkUp('ligar-guard', 'One rock joint bends cleanly around a single axis, while the next snaps.', { speed: 1.5 })
  },
  'q9-orbitals': {
    prop: { kind: 'pipe', opts: { len: 2.0 }, effects: [{ kind: 'plume', at: 'joint', color: 0xd0d8e0, opacity: 0.16, rise: 0.4, spread: 0.25 }] },
    steps: walkUp('ligar-medic', 'Air leaks from this sealed pipe, and we cannot crack it open right now.', { speed: 1.5 })
  }
};
