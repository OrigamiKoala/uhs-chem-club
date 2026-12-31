/**
 * Unit 11 · Bench 3 — Concentration Over Time (q3-time)
 *
 * Decay tank catwalk, on the rate kit (`table/kits/rate.js`).
 * Ten stages and ONE click: students expect the second halving to take longer as
 * the reaction slows down; for first-order decay, every half-life is identical.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { planKineticsRun } from '../../engine/ratedata.js';
import {
  rateTable, kvesselFixture, plotterFixture, plaqueFixture, stmt
} from '../../table/kits/rate.js';
import { matterTable, numCard } from '../../table/kits/matter.js';
import { traceFixture, traceRead } from '../../table/kits/matter-trial.js';

export const meta = { stageCount: 10 };

export const VOCABULARY = [
  { term: /\bhalf-li(fe|ves)\b/i, introducedAt: 1 }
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

// Stage 5: Three reactions shuffled (R1 = second order, R2 = zero order, R3 = first order)
const R1_PTS = planKineticsRun({ order: 2, k: 0.12, a0: 0.80, tMax: 40, nSteps: 4 }).points;
const R2_PTS = planKineticsRun({ order: 0, k: 0.015, a0: 0.80, tMax: 40, nSteps: 4 }).points;
const R3_PTS = planKineticsRun({ order: 1, k: 0.045, a0: 0.80, tMax: 40, nSteps: 4 }).points;

// Stage 6: t1/2 = 15 s => k = 0.693 / 15 = 0.0462 s^-1
const T_HALF_5 = 15;
const K_5 = 0.693 / T_HALF_5;
const A_40 = 0.8 * Math.exp(-K_5 * 40);

/** Stage 4: the run of stages 1 to 3 starts at ln 0.80 = -0.22 with k = ln 2 / 20; the second starts at ln 0.40 = -0.92 with the same slope (line B). */
export const HALF_START = { first: Math.log(0.8), a: Math.log(0.4), k: K_20, lines: [{ id: 'la', name: 'A', a: Math.log(0.8), k: K_20 / 2, at: [35, -0.72] }, { id: 'lb', name: 'B', a: Math.log(0.4), k: K_20, at: [26, -1.78] }, { id: 'lc', name: 'C', a: Math.log(0.4), k: K_20 / 2, at: [35, -1.46] }] };

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-half-life',
    title: 'Half, Then Half Again',
    choice: { slot: 'ans', options: ['longer', 'same', 'shorter'] },
    briefing: {
      speaker: SPEAKER,
      body: 'This run is a **first-order** reaction ($\\text{rate} = k[\\ce{A}]$). Watch how long each halving takes: constant half-life applies to first-order reactions, not every order.'
    },
    prompt: 'How does the time for A to reach half its initial concentration compare with the time to drop from half to one quarter?',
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
          equation: 'A → products (1st order)',
          rule: 'self',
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
      'Equal time gaps mean the halving time stays constant for this first-order reaction.'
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
      log: 'First-order: first and second halvings both took 20 s.',
      title: 'Half-Life (First-Order)',
      body: 'In this first-order reaction, both halvings took 20 s. That repeating time gap is its half-life (other orders can differ).',
      model: { type: 'quicklight-scene', scene: 'halving' }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-three-halves',
    title: 'After Three Half-Lives',
    briefing: {
      speaker: SPEAKER,
      body: 'For this first-order reaction, each half-life is the same time gap that cuts what is left in half. Type your answer as a decimal or a fraction (like 1/4).'
    },
    prompt: 'In this first-order reaction, what fraction of reactant is left after three half-lives?',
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
    title: 'First-Order Plot',
    choice: { slot: 'ans', options: ['A', 'lnA', 'invA'] },
    briefing: {
      speaker: SPEAKER,
      body: '$\\ln[\\ce{A}]$ is the natural log of $[\\ce{A}]$, built on $e \\approx 2.72$ (the calculator\'s ln key). Test which plot turns this **first-order** reaction\'s data into a straight line.'
    },
    prompt: 'Which plot of this first-order reaction\'s data forms a straight line?',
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
          datasets: [{ label: 'First order', points: N2O5_POINTS }],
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
      'A first-order reaction straightens out on one specific plot.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'A') return { ok: false, msg: 'Against the straightedge, $[\\ce{A}]$ vs time curves downward.' };
      if (card.id === 'invA') return { ok: false, msg: 'Against the straightedge, $\\frac{1}{[\\ce{A}]}$ vs time curves upward.' };
      return { ok: true };
    },
    reward: {
      log: 'First-order: $\\ln[\\ce{A}]$ vs time is straight.',
      title: 'First-Order Integrated Rate Law',
      body: 'Only a first-order reaction gives a straight $\\ln[\\ce{A}]$ vs $t$ line. Matching $y = b + mx$ gives its integrated rate law.',
      math: {
        find: 'the first-order integrated rate law from the straight line',
        steps: [
          { tex: 'y = b + m x', say: 'Every straight line has a starting value $b$ and a constant slope $m$.' },
          { tex: '\\hl{\\ln[\\ce{A}]} = \\hl{\\ln[\\ce{A}]_0} - \\hl{kt}', say: 'Here $y$ is $\\ln[\\ce{A}]$, the start is $\\ln[\\ce{A}]_0$, and the slope is $-k$.' },
          { tex: '\\ln\\left(\\tfrac{x}{2}\\right) = \\ln x - \\hl{0.693}', say: 'Halving any amount always lowers its ln by $0.693$, so equal drops in equal times make a straight line.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-half-start', title: 'Starting With Half as Much',
    choice: { slot: 'line', options: HALF_START.lines.map(l => l.id) },
    briefing: {
      speaker: SPEAKER,
      body: 'The solid line is the first-order run you just plotted, starting at $0.80\\text{ mol/L}$. A second run of the same reaction starts at $0.40\\text{ mol/L}$, at the same temperature.',
      parts: [
        { title: 'What the Line Shows', body: 'On a plot of $\\ln[\\ce{A}]$ against time, the line starts at $\\ln$ of the starting concentration. Its slope is $-k$.' },
        { title: 'A Second Run', body: 'The same reaction runs again at the same temperature, but starts with half as much $\\ce{A}$. Decide what that changes: the start of the line, its slope, or both.' }
      ]
    },
    prompt: 'Which line is the second run?',
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 128, h: 100 }, recorder: { at: { x: 125, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: HALF_START.lines.map((l, i) => numCard(l.id, l.name, { x: 34 + i * 20, y: 93 }, 0)),
      fixtures: [traceFixture('ln', { x: 62, y: 35 }, {
        title: 'ln[A] against time', runLabel: 'Run It Again', w: 118, h: 66,
        x: { min: 0, max: 40, step: 10, label: 'Time (s)' }, y: { min: -2.5, max: 0, step: 0.5, label: 'ln[A]' },
        always: [{ pts: [[0, HALF_START.first], [40, HALF_START.first - HALF_START.k * 40]], tag: 'First run', at: [24, -0.98] }, ...HALF_START.lines.map(l => ({ pts: [[0, l.a], [40, l.a - l.k * 40]], dash: true, tag: l.name, at: l.at }))],
        runs: [{ name: 'Second run', tag: '', dots: true, pts: [0, 10, 20, 30, 40].map(s => [s, HALF_START.a - HALF_START.k * s]) }],
        gate: { slots: ['line'] }, gateMsg: 'Choose a line first, then run it again.'
      })],
      zones: { slots: [{ id: 'line', label: 'Second run', at: { x: 62, y: 76 }, size: { w: 22, h: 11 } }] }
    }),
    hints: [
      'Work out where the line has to start, using $\\ln 0.40$.',
      'Ask whether $k$ depends on how much reactant you begin with.',
      'Two runs with the same $k$ have lines with the same slope.'
    ],
    check(state) {
      const t = state.table; const at = z => Object.values(t.pieces).find(p => p.zone === `slot:${z}`)?.id; const l = HALF_START.lines.find(q => q.id === at('line'));
      if (!l) return { ok: false, notYet: true, msg: 'Choose a line.' };
      if (!traceRead(t, 'ln').ran) return { ok: false, notYet: true, msg: 'Press "Run It Again" to test your answer.' };
      if (l.id === 'lb') return { ok: true };
      return { ok: false, msg: `Line ${l.name} starts at ${l.a.toFixed(2)} and ends at ${(l.a - l.k * 40).toFixed(2)}. The second run went from −0.92 to −2.30.`.replace(/ -/g, ' −') };
    },
    reward: {
      log: 'The second line started lower and ran parallel to the first.',
      title: 'Lower Start, Same Slope',
      body: 'Starting with half as much moved the start of the line down to $\\ln 0.40 = -0.92$. The slope stayed the same, because $k$ depends on temperature and not on the starting concentration.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's4-zero-plot',
    title: 'Zero-Order Plot',
    choice: { slot: 'ans', options: ['A', 'lnA', 'invA'] },
    briefing: {
      speaker: SPEAKER,
      body: 'Now test a **zero-order** reaction ($\\text{rate} = k$), where concentration drops at a steady pace regardless of how much reactant is left.'
    },
    prompt: 'Which plot of this zero-order reaction\'s data forms a straight line?',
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
          datasets: [{ label: 'Zero order', points: R2_PTS }],
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Tap all three plots and compare the points with the dashed amber straightedge.',
      'In a zero-order reaction, the rate is constant, so $[\\ce{A}]$ falls by the same amount each second.',
      'Find the plot where every point sits directly on the dashed line.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'lnA') return { ok: false, msg: 'Against the straightedge, $\\ln[\\ce{A}]$ vs time curves downward.' };
      if (card.id === 'invA') return { ok: false, msg: 'Against the straightedge, $\\frac{1}{[\\ce{A}]}$ vs time curves upward.' };
      return { ok: true };
    },
    reward: {
      log: 'Zero-order: $[\\ce{A}]$ vs time is straight.',
      title: 'Zero-Order Integrated Rate Law',
      body: 'For a zero-order reaction, $[\\ce{A}]$ itself drops in a straight line with slope $-k$.',
      math: {
        find: 'the zero-order integrated rate law from the straight line',
        steps: [
          { tex: 'y = b + m x', say: 'Start from the equation of a straight line.' },
          { tex: '\\hl{[\\ce{A}]} = \\hl{[\\ce{A}]_0} - \\hl{kt}', say: 'Here $y$ is $[\\ce{A}]$, the start is $[\\ce{A}]_0$, and the constant slope is $-k$.' },
          { tex: '\\Delta[\\ce{A}] = -k\\,\\hl{\\Delta t}', say: 'Equal amounts of reactant disappear in every equal stretch of time.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's5-second-plot',
    title: 'Second-Order Plot',
    choice: { slot: 'ans', options: ['A', 'lnA', 'invA'] },
    briefing: {
      speaker: SPEAKER,
      body: 'Now test a **second-order** reaction ($\\text{rate} = k[\\ce{A}]^2$), where losing reactant slows the reaction sharply.'
    },
    prompt: 'Which plot of this second-order reaction\'s data forms a straight line?',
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
          datasets: [{ label: 'Second order', points: R1_PTS }],
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Tap all three plots and compare the points with the dashed amber straightedge.',
      'Check which plot rises steadily along the straightedge.',
      'A second-order reaction gives a straight line on one of these three plots.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'A') return { ok: false, msg: 'Against the straightedge, $[\\ce{A}]$ vs time curves downward.' };
      if (card.id === 'lnA') return { ok: false, msg: 'Against the straightedge, $\\ln[\\ce{A}]$ vs time also curves slightly.' };
      return { ok: true };
    },
    reward: {
      log: 'Second-order: $\\frac{1}{[\\ce{A}]}$ vs time is straight.',
      title: 'Second-Order Integrated Rate Law',
      body: 'For a second-order reaction, $\\frac{1}{[\\ce{A}]}$ rises in a straight line with positive slope $+k$.',
      math: {
        find: 'the second-order integrated rate law from the straight line',
        steps: [
          { tex: 'y = b + m x', say: 'Start from the equation of a straight line.' },
          { tex: '\\hl{\\frac{1}{[\\ce{A}]}} = \\hl{\\frac{1}{[\\ce{A}]_0}} + \\hl{kt}', say: 'Here $y$ is $\\frac{1}{[\\ce{A}]}$, starting at $\\frac{1}{[\\ce{A}]_0}$ with positive slope $+k$.' },
          { tex: '\\Delta\\left(\\frac{1}{[\\ce{A}]}\\right) = +k\\,\\hl{\\Delta t}', say: 'As $[\\ce{A}]$ drops, its reciprocal rises by the same $k$ every second.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's6-three-reactions',
    title: 'Three Reactions',
    briefing: {
      speaker: SPEAKER,
      body: 'Use the three straight-line plots you just discovered to find the order of R1, R2, and R3.'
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
      'Match each reaction\'s straight plot to the order you just discovered.',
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

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's7-k-halflife',
    title: '$k$ From the Half-Life',
    briefing: {
      speaker: SPEAKER,
      see: 'ln-halving',
      body: 'Start from the first-order integrated rate law you discovered ($\\ln[\\ce{A}] = \\ln[\\ce{A}]_0 - kt$) and plug in $[\\ce{A}] = \\frac{1}{2}[\\ce{A}]_0$ at $t = t_{1/2}$ to find $k$. The unit $\\frac{1}{\\text{s}}$ means "per second".',
      worked: {
        find: '$k$ for a first-order reaction with a 10 s half-life',
        steps: [
          { tex: '\\ln[\\ce{A}] = \\ln[\\ce{A}]_0 - kt', say: 'Start from the first-order integrated rate law.' },
          { tex: '\\ln\\left(\\hl{\\frac{[\\ce{A}]_0}{2}}\\right) = \\ln[\\ce{A}]_0 - k\\hl{t_{1/2}}', say: 'After one half-life $t_{1/2}$, half the reactant remains.' },
          { tex: '\\hl{-\\ln 2} = -k t_{1/2}', say: 'Subtract $\\ln[\\ce{A}]_0$; $\\ln\\left(\\frac{1}{2}\\right) = -\\ln 2 \\approx -0.693$.' },
          { tex: 'k = \\hl{\\frac{0.693}{t_{1/2}}} = \\frac{0.693}{\\hl{10\\text{ s}}} = \\hl{0.0693\\,\\frac{1}{\\text{s}}}', say: 'Divide both sides by $-t_{1/2}$, then put in 10 s.' }
        ]
      }
    },
    prompt: 'What is $k$ for this first-order reaction, in $\\frac{1}{\\text{s}}$?',
    entry: { id: 'k', label: 'Rate constant $k$', unit: '$\\frac{1}{\\text{s}}$' },
    widget,
    table: rateTable({
      pieces: [],
      fixtures: [
        kvesselFixture('v1', { x: 58, y: 34 }, {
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
          h: 62
        })
      ],
      zones: {}
    }, { w: 116, h: 70 }),
    hints: [
      'Read the half-life from the curve markers.',
      'Start from $\\ln[\\ce{A}] = \\ln[\\ce{A}]_0 - kt$ and set $[\\ce{A}] = \\frac{1}{2}[\\ce{A}]_0$ at $t = t_{1/2}$.',
      'A shorter half-life means a faster reaction and a larger $k$.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'k');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Type the rate constant $k$ in $\\frac{1}{\\text{s}}$.' };
      if (Math.abs(val - K_5) <= 0.002) return { ok: true };
      if (Math.abs(val - 0.693 * T_HALF_5) <= 0.5) {
        return { ok: false, msg: 'A longer half-life means a smaller $k$. Check how $t_{1/2}$ and $k$ rearrange from $\\ln 2 = k t_{1/2}$.' };
      }
      if (Math.abs(val - T_HALF_5 / 0.693) <= 1.0) {
        return { ok: false, msg: 'That flips the ratio upside down; solve $\\ln 2 = k t_{1/2}$ for $k$.' };
      }
      return { ok: false, msg: `${val} $\\frac{1}{\\text{s}}$ gives a half-life of ${(0.693 / val).toFixed(1)} s, not 15 s.` };
    },
    reward: {
      log: '$k = \\frac{0.693}{15} = 0.0462\\text{ }\\frac{1}{\\text{s}}$.',
      title: 'Half-Life and $k$ (First-Order)',
      body: 'A 15 s half-life gives $k = 0.0462\\text{ }\\frac{1}{\\text{s}}$. For first-order reactions, shorter half-lives always mean larger $k$.',
      math: {
        find: '$k$ for this first-order reaction, whose half-life is 15 s',
        steps: [
          { tex: '\\ln[\\ce{A}] = \\ln[\\ce{A}]_0 - kt', say: 'Start from the first-order integrated rate law.' },
          { tex: '\\ln\\left(\\hl{\\frac{1}{2}}\\right) = -k\\hl{t_{1/2}}', say: 'Set $[\\ce{A}] = \\frac{1}{2}[\\ce{A}]_0$ and subtract $\\ln[\\ce{A}]_0$ from both sides.' },
          { tex: 'k = \\hl{\\frac{0.693}{15\\text{ s}}} = \\hl{0.0462\\,\\frac{1}{\\text{s}}}', say: 'Since $-\\ln\\frac{1}{2} = \\ln 2 \\approx 0.693$, divide by 15 s.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's8-integrated',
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
      body: 'About $0.126\\,\\frac{\\text{mol}}{\\text{L}}$ remains, right between 0.20 at two half-lives and 0.10 at three. The first-order integrated rate law works for any time.',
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

  /* ---------------------------------------------------------------- 10 */
  {
    id: 's9-second-order-halves',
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
      body: 'The second halving took twice as long (40 s vs 20 s). Only first-order reactions have a constant half-life.',
      math: {
        find: 'why a second-order half-life doubles when $[\\ce{A}]$ halves',
        steps: [
          { tex: '\\frac{1}{[\\ce{A}]} = \\frac{1}{[\\ce{A}]_0} + kt', say: 'Start from the second-order integrated rate law.' },
          { tex: '\\frac{1}{\\hl{\\tfrac{1}{2}[\\ce{A}]_0}} = \\frac{1}{[\\ce{A}]_0} + k\\hl{t_{1/2}}', say: 'After one half-life, $[\\ce{A}]$ is half its starting value.' },
          { tex: '\\hl{\\frac{2}{[\\ce{A}]_0}} - \\frac{1}{[\\ce{A}]_0} = k t_{1/2} \\implies t_{1/2} = \\hl{\\frac{1}{k[\\ce{A}]_0}}', say: 'Subtract $\\frac{1}{[\\ce{A}]_0}$ and divide by $k$: half-life depends on starting concentration.' },
          { tex: 't_{1/2,\\,1} = \\frac{1}{0.0625(\\hl{0.80})} = 20\\text{ s},\\quad t_{1/2,\\,2} = \\frac{1}{0.0625(\\hl{0.40})} = \\hl{40\\text{ s}}', say: 'Starting the second halving at half the concentration doubles $t_{1/2}$.' }
        ]
      }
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
  [{ place: { piece: 'lb', to: 'slot:line' } }, { run: 'ln' }],
  [dial('plot', 'plot', 1), put('A', 'slot:ans')],
  [dial('plot', 'plot', 3), put('invA', 'slot:ans')],
  [put('R1', 'tray:second'), put('R2', 'tray:zero'), put('R3', 'tray:first')],
  [{ type: { entry: 'k', value: '0.0462' } }],
  [{ type: { entry: 'left', value: '0.126' } }],
  [runFx('v1'), put('longer', 'slot:ans')]
];

export const MISSES = [
  [runFx('v1'), put('longer', 'slot:ans')],
  [{ type: { entry: 'frac', value: '0.25' } }],
  [put('A', 'slot:ans')],
  [{ place: { piece: 'lc', to: 'slot:line' } }, { run: 'ln' }],
  [dial('plot', 'plot', 2), put('lnA', 'slot:ans')],
  [dial('plot', 'plot', 2), put('lnA', 'slot:ans')],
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
