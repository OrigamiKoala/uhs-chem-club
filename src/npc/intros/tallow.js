/** Tallow: morning after strange reports. Crew stand beside what broke open, and boot prints lead to waiting witnesses. */
import { overheard, followTrail } from './scenes.js';

export const STYLE = 'Morning after the raid: the crew argue at what was broken into, and boot prints in the salt lead to waiting witnesses beside what was left.';

export const SYMPTOM = {
  lamps: null,
  props: [
    { kind: 'bin', opts: { specks: 0x3a3a40 }, effects: [{ kind: 'plume', at: 'centre', color: 0xe6e2d8, opacity: 0.14, rise: 0.25, spread: 0.45 }], near: 'salt-heap' },
    { kind: 'heap', opts: { color: 0xe9e4da, specks: 0x3a3a40, r: 1.1, h: 0.8 }, effects: [{ kind: 'plume', color: 0xe0dbd0, opacity: 0.12, rise: 0.3, spread: 0.5 }], near: 'salt-heap' }
  ]
};

export const INTROS = {
  'q1-grain': {
    prop: { kind: 'bin', opts: { specks: 0x3a3a40 }, effects: [{ kind: 'plume', at: 'centre', color: 0xe2ddd2, opacity: 0.18, rise: 0.28, spread: 0.5 }] },
    steps: overheard('tallow-watch', 'tallow-foreman',
      'I locked that bin at dusk. By morning both doors were hanging off.',
      null)
  },
  'q2-core': {
    prop: { kind: 'heap', opts: { color: 0xd9a83c, specks: 0xf0ede6, r: 0.55, h: 0.42 }, effects: [{ kind: 'plume', color: 0xd8c890, opacity: 0.18, rise: 0.35, spread: 0.45 }] },
    steps: overheard('tallow-yard-a', 'tallow-clerk',
      'The dust from last night still sits right here on the tray.',
      null)
  },
  'q3-catalogue': {
    prop: { kind: 'colorDrums', opts: { colors: [0xc48b2f, 0x5c7a88, 0x9aa1a6] }, effects: [{ kind: 'glow', part: 'glows', max: 0.7 }] },
    steps: followTrail('tallow-clerk', 'The boot prints stop beside these scraped drums.')
  },
  'q4-ledger': {
    prop: { kind: 'tank', opts: { liquid: 0xd8d6cf, level: 0.6 }, effects: [{ kind: 'drip', at: 'spout', color: 0xc8c6bf }, { kind: 'plume', at: 'spout', color: 0xe4e0d8, opacity: 0.14, rise: 0.25, spread: 0.25 }] },
    trail: 'prints',
    steps: followTrail('tallow-fitter', 'The prints end right here by the drain valve.')
  },
  'q5-assay': {
    prop: { kind: 'reactTray', opts: { liquidA: 0xc8d2a0, liquidB: 0x8ea06c, sediment: true }, effects: [{ kind: 'precipitate', at: 'topA', color: 0xe4e0c8, drop: 0.52 }, { kind: 'bubbles', at: 'centre', color: 0xd8e0b8 }] },
    steps: overheard('tallow-clerk', 'tallow-watch',
      'These flasks hold salt pulled straight off the belt this morning.',
      null)
  },
  'q6-weigh': {
    prop: { kind: 'drums', opts: { n: 4, color: 0x6b6f63, band: 0xc9a23a, tipped: true }, effects: [{ kind: 'plume', at: 'top', color: 0xe6e2d8, opacity: 0.16, rise: 0.35, spread: 0.5 }] },
    steps: overheard('tallow-belt', 'tallow-fitter',
      'Those seals have not been touched since Tuesday morning.',
      null)
  }
};
