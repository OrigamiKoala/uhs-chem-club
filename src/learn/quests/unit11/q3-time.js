/**
 * Unit 11 · Bench 3 — Concentration Over Time (q3-time)
 *
 * Decay tank catwalk, on the rate kit (`table/kits/rate.js`).
 * Five stages and ONE click: students expect the second halving to take longer as
 * the reaction slows down; for first-order decay, every half-life is identical.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { planKineticsRun } from '../../engine/ratedata.js';
import {
  rateTable, kvesselFixture, plotterFixture, plaqueFixture, stmt
} from '../../table/kits/rate.js';

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\bhalf-li(fe|ves)\b/i, introducedAt: 1 },
  { term: /\bfirst[- ]order\b/i, introducedAt: 3 },
  { term: /\bzero[- ]order\b/i, introducedAt: 4 },
  { term: /\bsecond[- ]order\b/i, introducedAt: 4 }
];

export const BUILDS_ON = ['unit11/q2-law'];

const SPEAKER = 'Vess';

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };

// Stage 1-3: 1st-order N2O5 decay with t1/2 = 20 s
const K_20 = Math.LN2 / 20;
const N2O5_POINTS = [
  { t: 0, A: 0.80 },
  { t: 10, A: 0.80 * Math.exp(-K_20 * 10) },
  { t: 20, A: 0.40 },
  { t: 30, A: 0.80 * Math.exp(-K_20 * 30) },
  { t: 40, A: 0.20 },
  { t: 60, A: 0.10 }
];

// Stage 4: Three reactions shuffled (R1 = second order, R2 = zero order, R3 = first order)
const R1_PTS = planKineticsRun({ order: 2, k: 0.12, a0: 0.80, tMax: 40, nSteps: 4 }).points;
const R2_PTS = planKineticsRun({ order: 0, k: 0.015, a0: 0.80, tMax: 40, nSteps: 4 }).points;
const R3_PTS = planKineticsRun({ order: 1, k: 0.045, a0: 0.80, tMax: 40, nSteps: 4 }).points;

// Stage 5: t1/2 = 15 s => k = 0.693 / 15 = 0.0462 s^-1
const T_HALF_5 = 15;
const K_5 = 0.693 / T_HALF_5;
const A_40 = 0.8 * Math.exp(-K_5 * 40);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-half-life',
    title: 'Half, Then Half Again',
    choice: { slot: 'ans', options: ['longer', 'same', 'shorter'] },
    prompt: 'How does the time for the second halving of A compare with the first?',
    widget,
    table: rateTable({
      pieces: [
        stmt('longer', 'Longer', { x: 20, y: 75 }),
        stmt('same', 'The same', { x: 56, y: 75 }),
        stmt('shorter', 'Shorter', { x: 92, y: 75 })
      ],
      fixtures: [
        kvesselFixture('v1', { x: 74, y: 35 }, {
          title: '',
          equation: 'A → products',
          rule: 'self',
          tally: true,
          order: 1,
          k: K_20,
          a0: 0.80,
          tMax: 45,
          mode: 'reactant',
          halfLives: true,
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Look at the amber time intervals marked above the decay curve.',
      'Compare the time for the first halving with the time for the second.',
      'Equal time gaps mean the halving time stays constant.'
    ],
    check(state) {
      if (!state.table.fixtures.v1.props.ran) {
        return { ok: false, notYet: true, msg: 'Press "Run" to trace the curve and its halving markers first.' };
      }
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'longer' || card.id === 'shorter') {
        return { ok: false, msg: 'Check the two time intervals marked above the curve.' };
      }
      return { ok: true };
    },
    reward: {
      log: 'First and second halvings both took 20 s.',
      title: 'Half-Life',
      body: 'Both halvings took 20 s. That repeating time gap is the reaction\'s half-life.',
      model: { type: 'quicklight-scene', scene: 'halving' }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-three-halves',
    title: 'After Three Half-Lives',
    briefing: {
      speaker: SPEAKER,
      body: 'A half-life is the time it takes for half of what is left to react. Type your answer as a decimal or a fraction (like 1/4).'
    },
    prompt: 'What fraction of the reactant is left after three half-lives?',
    entry: { id: 'frac', label: 'Fraction left', unit: '' },
    widget,
    table: rateTable({
      pieces: [],
      fixtures: [
        kvesselFixture('v1', { x: 58, y: 34 }, {
          title: '',
          rule: 'self',
          order: 1,
          k: K_20,
          a0: 0.80,
          tMax: 65,
          mode: 'reactant',
          halfLives: true,
          hideThirdFrac: true,
          freezeAt: 1,
          noRun: true,
          w: 108,
          h: 62
        })
      ],
      zones: {}
    }, { w: 116, h: 70 }),
    hints: [
      'Look at the three dotted half-life markers on the curve.',
      'Each half-life cuts what is left in half again.',
      'After two half-lives $\\frac{1}{4}$ (0.25) remains, and the third half-life halves that again.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'frac');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Type the remaining fraction (decimal or fraction).' };
      if (Math.abs(val - 0.125) <= 0.005) return { ok: true };
      if (Math.abs(val - 0.25) <= 0.01) {
        return { ok: false, msg: '0.25 is the fraction left after 2 half-lives (40 s), not 3.' };
      }
      if (Math.abs(val - 0.333) <= 0.02) {
        return { ok: false, msg: 'Each half-life multiplies the remaining amount by $\\frac{1}{2}$, not $\\frac{1}{3}$.' };
      }
      return { ok: false, msg: 'Each half-life halves what is left, not the starting amount. Start from 1 and halve it three times.' };
    },
    reward: {
      log: 'Fraction left after 3 half-lives $= 0.125$ ($\\frac{1}{8}$).',
      title: 'Repeated Halving',
      body: 'After three half-lives, $\\frac{1}{8}$ (0.125) remains. Each half-life cuts what is left in half.',
      math: {
        find: 'the fraction of the reactant left after three half-lives',
        steps: [
          { tex: '1 \\times \\hl{\\tfrac{1}{2}} = \\tfrac{1}{2}', say: 'Start with all of it. The first half-life leaves half.' },
          { tex: '\\tfrac{1}{2} \\times \\hl{\\tfrac{1}{2}} = \\tfrac{1}{4}', say: 'The second half-life halves what is left, not the starting amount.' },
          { tex: '\\tfrac{1}{4} \\times \\hl{\\tfrac{1}{2}} = \\hl{\\tfrac{1}{8}}', say: 'The third halves it again: one eighth, or 0.125, is left.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-which-plot',
    title: 'Which Plot Is Straight',
    choice: { slot: 'ans', options: ['A', 'lnA', 'invA'] },
    briefing: {
      speaker: SPEAKER,
      body: '$\\ln[\\ce{A}]$, the natural log of $[\\ce{A}]$, is a logarithm like $\\log$ but built on the number $e \\approx 2.72$ instead of 10; the calculator\'s ln key gives it. For a reaction with equal half-lives, one of these three plots turns into a straight line.'
    },
    prompt: 'Which plot of this reaction\'s data forms a straight line?',
    widget,
    table: rateTable({
      pieces: [
        stmt('A', '$[\\ce{A}]$ vs $t$', { x: 20, y: 75 }),
        stmt('lnA', '$\\ln[\\ce{A}]$ vs $t$', { x: 56, y: 75 }),
        stmt('invA', '$\\frac{1}{[\\ce{A}]}$ vs $t$', { x: 92, y: 75 })
      ],
      fixtures: [
        plotterFixture('plot', { x: 74, y: 35 }, {
          title: '',
          datasets: [{ label: 'Fuel', points: N2O5_POINTS }],
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Look at how the data points line up against the dashed amber straightedge on each plot.',
      'Find the plot where every point sits right on the dashed line.',
      'A reaction with a constant half-life straightens out on one specific plot.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'A') return { ok: false, msg: 'Against the straightedge, $[\\ce{A}]$ vs time curves downward.' };
      if (card.id === 'invA') return { ok: false, msg: 'Against the straightedge, $\\frac{1}{[\\ce{A}]}$ vs time curves upward.' };
      return { ok: true };
    },
    reward: {
      log: '$\\ln[\\ce{A}]$ vs time is straight for $\\ce{N2O5}$.',
      title: 'First-Order Plot',
      body: '$\\ln[\\ce{A}]$ versus time is a straight line. That is the signature of a first-order reaction.',
      math: {
        find: 'why $\\ln[\\ce{A}]$ falls in a straight line when the half-life stays the same',
        steps: [
          { tex: '\\ln 0.80 = -0.22', say: 'At the start, $[\\ce{A}] = 0.80$.' },
          { tex: '\\ln 0.40 = \\hl{-0.92}', say: 'After one half-life (20 s), $[\\ce{A}]$ has halved. Its ln dropped by 0.69.' },
          { tex: '\\ln 0.20 = \\hl{-1.61}', say: 'After the next 20 s it halved again, and its ln dropped by 0.69 again.' },
          { tex: '\\ln\\left(\\tfrac{x}{2}\\right) = \\ln x - \\hl{0.693}', say: 'Halving any amount lowers its ln by the same 0.693. Equal drops in equal times make a straight line.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-three-reactions',
    title: 'Three Reactions',
    briefing: {
      speaker: SPEAKER,
      body: 'A straight $[\\ce{A}]$ plot means zero order, a straight $\\ln[\\ce{A}]$ plot means first order, and a straight $\\frac{1}{[\\ce{A}]}$ plot means second order.'
    },
    prompt: 'What is the order of each reaction?',
    widget,
    table: rateTable({
      pieces: [
        stmt('R1', 'R1', { x: 86, y: 18 }),
        stmt('R2', 'R2', { x: 86, y: 40 }),
        stmt('R3', 'R3', { x: 86, y: 62 })
      ],
      fixtures: [
        plotterFixture('plot', { x: 35, y: 40 }, {
          title: '',
          datasets: [
            { label: 'R1', points: R1_PTS },
            { label: 'R2', points: R2_PTS },
            { label: 'R3', points: R3_PTS }
          ],
          w: 64,
          h: 72
        })
      ],
      zones: {
        trays: [
          { id: 'zero', label: 'Zero order', at: { x: 123, y: 18 }, size: { w: 36, h: 15 }, cell: 36, cellH: 12 },
          { id: 'first', label: 'First order', at: { x: 123, y: 40 }, size: { w: 36, h: 15 }, cell: 36, cellH: 12 },
          { id: 'second', label: 'Second order', at: { x: 123, y: 62 }, size: { w: 36, h: 15 }, cell: 36, cellH: 12 }
        ]
      }
    }, { w: 144, h: 82, recorder: { at: { x: 86, y: 77 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Look at which plot ($[\\ce{A}]$, $\\ln[\\ce{A}]$, or $\\frac{1}{[\\ce{A}]}$) sits straight along the dashed line for each reaction.',
      'Match each reaction\'s straight plot to its order: $[\\ce{A}]$ is zero, $\\ln[\\ce{A}]$ is first, $\\frac{1}{[\\ce{A}]}$ is second.',
      'Check R1, R2, and R3 individually, since their labels are shuffled.'
    ],
    check(state) {
      const pieces = Object.values(state.table.pieces);
      const placed = pieces.filter(p => p.zone && p.zone.startsWith('tray:'));
      if (placed.length < 3) return { ok: false, notYet: true, msg: 'Sort all three reactions (R1, R2, R3) into the order trays.' };
      const zoneOf = id => pieces.find(p => p.id === id)?.zone;
      if (zoneOf('R1') !== 'tray:second') return { ok: false, msg: 'Check which plot is straight for R1.' };
      if (zoneOf('R2') !== 'tray:zero') return { ok: false, msg: 'Check which plot is straight for R2.' };
      if (zoneOf('R3') !== 'tray:first') return { ok: false, msg: 'Check which plot is straight for R3.' };
      return { ok: true };
    },
    reward: {
      log: 'R1 is second order, R2 is zero order, R3 is first order.',
      title: 'Integrated Rate Laws',
      body: 'R2 had a straight $[\\ce{A}]$ plot (zero order), R3 had a straight $\\ln[\\ce{A}]$ plot (first order), and R1 had a straight $\\frac{1}{[\\ce{A}]}$ plot (second order).'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-k-halflife',
    title: '$k$ From the Half-Life',
    briefing: {
      speaker: SPEAKER,
      see: 'ln-halving',
      body: 'For a first-order reaction, $k = \\frac{0.693}{t_{1/2}}$, where $0.693$ is $\\ln 2$: halving any amount always lowers its $\\ln$ by the same $0.693$. The unit $\\frac{1}{\\text{s}}$ means "per second".',
      worked: {
        find: '$k$ for a first-order reaction with a 10 s half-life',
        steps: [
          { tex: 'k = \\frac{0.693}{t_{1/2}}', say: 'For a first-order reaction, $k$ and the half-life are linked by this rule.' },
          { tex: 'k = \\frac{0.693}{\\hl{10\\text{ s}}}', say: 'Put in the half-life.' },
          { tex: 'k = \\hl{0.0693\\,\\frac{1}{\\text{s}}}', say: 'Divide. Seconds on the bottom make the unit "per second".' }
        ]
      }
    },
    prompt: 'What is $k$ for this first-order reaction, in $\\frac{1}{\\text{s}}$?',
    entry: { id: 'k', label: 'Rate constant $k$', unit: '$\\frac{1}{\\text{s}}$' },
    widget,
    table: rateTable({
      pieces: [],
      fixtures: [
        kvesselFixture('v1', { x: 58, y: 29 }, {
          title: '',
          rule: 'self',
          order: 1,
          k: Math.LN2 / T_HALF_5,
          a0: 0.80,
          tMax: 35,
          mode: 'reactant',
          halfLives: true,
          freezeAt: 1,
          noRun: true,
          w: 108,
          h: 50
        }),
        plaqueFixture('eq', 'First-order half-life', { x: 58, y: 63 }, ['$t_{1/2} = \\frac{0.693}{k}$'], { w: 108 })
      ],
      zones: {}
    }, { w: 116, h: 74 }),
    hints: [
      'Read the half-life from the curve markers.',
      'Rearrange $t_{1/2} = \\frac{0.693}{k}$ on the plate to solve for $k$.',
      'A shorter half-life means a faster reaction and a larger $k$.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'k');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Type the rate constant $k$ in $\\frac{1}{\\text{s}}$.' };
      if (Math.abs(val - K_5) <= 0.002) return { ok: true };
      if (Math.abs(val - 0.693 * T_HALF_5) <= 0.5) {
        return { ok: false, msg: 'A longer half-life means a smaller $k$. Check which way to rearrange $t_{1/2} = \\frac{0.693}{k}$.' };
      }
      if (Math.abs(val - T_HALF_5 / 0.693) <= 1.0) {
        return { ok: false, msg: 'That flips the ratio upside down; check how $t_{1/2} = \\frac{0.693}{k}$ rearranges for $k$.' };
      }
      return { ok: false, msg: `${val} $\\frac{1}{\\text{s}}$ gives a half-life of ${(0.693 / val).toFixed(1)} s, not 15 s.` };
    },
    reward: {
      log: '$k = \\frac{0.693}{15} = 0.0462\\text{ }\\frac{1}{\\text{s}}$.',
      title: 'Half-Life and $k$',
      body: 'A 15 s half-life gives $k = 0.0462\\text{ }\\frac{1}{\\text{s}}$. Shorter half-lives always mean larger $k$.',
      math: {
        find: '$k$ for this reaction, whose half-life is 15 s',
        steps: [
          { tex: 'k = \\frac{0.693}{t_{1/2}}', say: 'Same rule as the example.' },
          { tex: 'k = \\frac{0.693}{\\hl{15\\text{ s}}}', say: 'Put in the half-life.' },
          { tex: 'k = \\hl{0.0462\\text{ }\\frac{1}{\\text{s}}}', say: 'Divide. Seconds on the bottom make the unit "per second".' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-integrated',
    title: 'How Much Is Left',
    beyondAp: true,
    briefing: {
      speaker: SPEAKER,
      body: 'The straight $\\ln[\\ce{A}]$ line drops by $k$ every second. After $t$ seconds it has dropped by $kt$, so $\\ln[\\ce{A}] = \\ln[\\ce{A}]_0 - kt$, where $[\\ce{A}]_0$ is the starting concentration.',
      worked: {
        find: '$[\\ce{A}]$ after 10 s in a run starting at $0.50\\,\\frac{\\text{mol}}{\\text{L}}$ with $k = 0.10\\text{ }\\frac{1}{\\text{s}}$',
        key: [['[\\ce{A}]_0', 'starting concentration'], ['k', 'rate constant, per second'], ['t', 'time, in s'], ['\\ln', 'natural log; $e^{x}$ (the exp key) undoes it']],
        steps: [
          { tex: '\\ln[\\ce{A}] = \\ln[\\ce{A}]_0 - kt', say: 'The straight $\\ln[\\ce{A}]$ line starts at $\\ln[\\ce{A}]_0$ and drops by $k$ every second.' },
          { tex: '\\ln[\\ce{A}] = \\ln(\\hl{0.50}) - (\\hl{0.10})(\\hl{10})', say: 'Put in the start, $k$ and the time.' },
          { tex: '\\ln[\\ce{A}] = \\hl{-0.693} - \\hl{1.0} = \\hl{-1.693}', say: 'The calculator gives $\\ln 0.50 = -0.693$. Multiply $kt$, then subtract.' },
          { tex: '[\\ce{A}] = e^{\\hl{-1.693}}', say: 'To undo $\\ln$, raise $e$ to each side: $e^{\\ln x}$ is just $x$.' },
          { tex: '[\\ce{A}] = \\hl{0.18\\,\\frac{\\text{mol}}{\\text{L}}}', say: 'Use the calculator\'s exp key.' }
        ]
      }
    },
    prompt: 'How much reactant is left after 40 s, in $\\frac{\\text{mol}}{\\text{L}}$?',
    entry: { id: 'left', label: 'Reactant left', unit: '$\\frac{\\text{mol}}{\\text{L}}$' },
    widget,
    table: rateTable({
      pieces: [],
      fixtures: [
        kvesselFixture('v1', { x: 58, y: 28 }, {
          title: '',
          rule: 'self',
          order: 1,
          k: K_5,
          a0: 0.80,
          tMax: 30,
          extendTo: 45,
          mode: 'reactant',
          freezeAt: 1,
          noRun: true,
          w: 108,
          h: 48
        }),
        plaqueFixture('eq', 'The run', { x: 58, y: 62 }, ['$[\\ce{A}]_0 = 0.80\\,\\frac{\\text{mol}}{\\text{L}}$', '$k = 0.0462\\text{ }\\frac{1}{\\text{s}}$'], { w: 108 })
      ],
      zones: {}
    }, { w: 116, h: 76 }),
    hints: [
      'The solid curve stops at 30 s, so 40 s lies on the dashed extension.',
      'Estimate first: 40 s is between two half-lives (30 s) and three half-lives (45 s).',
      'Because 40 s lies between 30 s and 45 s, $[\\ce{A}]$ must fall between 0.20 and $0.10\\,\\frac{\\text{mol}}{\\text{L}}$.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'left');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Type the concentration left in $\\frac{\\text{mol}}{\\text{L}}$.' };
      if (Math.abs(val - A_40) <= 0.006) return { ok: true };
      if (val >= 0.2) return { ok: false, msg: 'At 30 s (two half-lives), $0.20\\,\\frac{\\text{mol}}{\\text{L}}$ is left. At 40 s, less must remain.' };
      if (val < 0.1) return { ok: false, msg: 'At 45 s (three half-lives), $0.10\\,\\frac{\\text{mol}}{\\text{L}}$ is left. At 40 s, more must remain.' };
      return { ok: false, msg: 'That is in the right range (between 0.10 and $0.20\\,\\frac{\\text{mol}}{\\text{L}}$), so double-check your $\\ln[\\ce{A}] = \\ln[\\ce{A}]_0 - kt$ math.' };
    },
    reward: {
      log: '$[\\ce{A}]$ after 40 s $= 0.80 \\times e^{-0.0462 \\times 40} = 0.126\\,\\frac{\\text{mol}}{\\text{L}}$.',
      title: 'Integrated Rate Law',
      body: 'About $0.126\\,\\frac{\\text{mol}}{\\text{L}}$ remains, right between 0.20 at two half-lives and 0.10 at three. The integrated rate law works for any time.',
      math: {
        find: 'the reactant left after 40 s',
        key: [['[\\ce{A}]_0', 'starting concentration'], ['k', 'rate constant, per second'], ['t', 'time, in s'], ['\\ln', 'natural log; $e^{x}$ (the exp key) undoes it']],
        steps: [
          { tex: '\\ln[\\ce{A}] = \\ln[\\ce{A}]_0 - kt', say: 'Same rule as the example.' },
          { tex: '\\ln[\\ce{A}] = \\ln(\\hl{0.80}) - (\\hl{0.0462})(\\hl{40})', say: 'Put in the start, $k$ and the time.' },
          { tex: '\\ln[\\ce{A}] = \\hl{-0.223} - \\hl{1.848} = \\hl{-2.071}', say: 'The calculator gives $\\ln 0.80 = -0.223$. Multiply $kt$, then subtract.' },
          { tex: '[\\ce{A}] = e^{\\hl{-2.071}}', say: 'To undo $\\ln$, raise $e$ to each side: $e^{\\ln x}$ is just $x$.' },
          { tex: '[\\ce{A}] = \\hl{0.126\\,\\frac{\\text{mol}}{\\text{L}}}', say: 'Use the calculator\'s exp key.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-second-order-halves',
    title: 'A Second-Order Reaction',
    choice: { slot: 'ans', options: ['longer', 'same', 'shorter'] },
    prompt: 'For this second-order reaction, how does the time for the second halving compare with the first?',
    widget,
    table: rateTable({
      pieces: [
        stmt('longer', 'Longer', { x: 20, y: 75 }),
        stmt('same', 'The same', { x: 56, y: 75 }),
        stmt('shorter', 'Shorter', { x: 92, y: 75 })
      ],
      fixtures: [
        kvesselFixture('v1', { x: 74, y: 35 }, {
          title: '',
          equation: '2 NO₂ → 2 NO + O₂',
          tally: true,
          order: 2,
          k: 0.0625,
          a0: 0.80,
          tMax: 70,
          mode: 'reactant',
          halfLives: true,
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Look at the two amber halving-time intervals marked above the curve.',
      'Compare this with the first-order reaction, where both halvings took the same time.',
      'Because rate depends on $[\\ce{A}]^2$, losing half the reactant slows the reaction down sharply.'
    ],
    check(state) {
      if (!state.table.fixtures.v1.props.ran) {
        return { ok: false, notYet: true, msg: 'Press "Run" to trace the curve and its halving markers first.' };
      }
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'same') return { ok: false, msg: 'Read the two times marked above the curve: they are not equal.' };
      if (card.id === 'shorter') return { ok: false, msg: 'The second halving spans more seconds on the axis than the first.' };
      return { ok: true };
    },
    reward: {
      log: 'Second-order halvings: 20 s, then 40 s.',
      title: 'Second-Order Half-Life',
      body: 'The second halving took twice as long (40 s vs 20 s) because less reactant means far fewer collisions. Only first-order reactions have a constant half-life.',
      model: { type: 'quicklight-scene', scene: 'halving-second' }
    }
  }
];


export const DEBRIEF = {
  title: 'Decay Plots Complete',
  body: 'First-order reactions have a constant half-life ($t_{1/2} = \\frac{0.693}{k}$). Checking whether $[\\ce{A}]$, $\\ln[\\ce{A}]$, or $\\frac{1}{[\\ce{A}]}$ plots straight tells you if a reaction is zero, first, or second order.'
};

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const runFx = fixture => ({ run: { fixture } });

export const SOLUTIONS = [
  [runFx('v1'), put('same', 'slot:ans')],
  [{ type: { entry: 'frac', value: '0.125' } }],
  [dial('plot', 'plot', 2), put('lnA', 'slot:ans')],
  [put('R1', 'tray:second'), put('R2', 'tray:zero'), put('R3', 'tray:first')],
  [{ type: { entry: 'k', value: '0.0462' } }],
  [{ type: { entry: 'left', value: '0.126' } }],
  [runFx('v1'), put('longer', 'slot:ans')]
];

export const MISSES = [
  [runFx('v1'), put('longer', 'slot:ans')],
  [{ type: { entry: 'frac', value: '0.25' } }],
  [put('A', 'slot:ans')],
  [put('R1', 'tray:first'), put('R2', 'tray:first'), put('R3', 'tray:second')],
  [{ type: { entry: 'k', value: '10.4' } }],
  [{ type: { entry: 'left', value: '0.30' } }],
  [runFx('v1'), put('same', 'slot:ans')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() {}
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { K_20, T_HALF_5, K_5, A_40 };
