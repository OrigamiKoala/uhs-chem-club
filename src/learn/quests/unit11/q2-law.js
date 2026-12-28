/**
 * Unit 11 · Bench 2 — The Rate Law (q2-law)
 *
 * Initial-rates manifold, on the rate kit (`table/kits/rate.js`).
 * Five stages and ONE click: stoichiometric coefficients do NOT give the rate-law orders;
 * only measuring initial rates does.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import {
  rateTable, kvesselFixture, rateslogFixture, rateboardFixture, stmt
} from '../../table/kits/rate.js';

export const meta = { stageCount: 5 };

export const VOCABULARY = [
  { term: /\brate laws?\b/i, introducedAt: 3 },
  { term: /\borders?\b/i, introducedAt: 3 },
  { term: /\brate constants?\b/i, introducedAt: 3 }
];

export const BUILDS_ON = ['unit11/q1-watch'];

const SPEAKER = 'Vess';

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };

// Stage 4 & 5: 2 NO + O2 -> 2 NO2, rate = k[NO]^2[O2], k = 2.0 L^2/(mol^2·s)
const K_NO = 2.0;
const RUN3_RATE = 0.036;

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-double-a',
    title: 'Doubling A',
    choice: { slot: 'ans', options: ['same', 'double', 'four', 'half'] },
    briefing: {
      speaker: SPEAKER,
      body: 'The three reactants are A, B, and C, and brackets like $[\\ce{A}]$ mean concentration in $\\frac{\\text{mol}}{\\text{L}}$. Initial rate is the reaction speed at the very start, before reactant runs low.'
    },
    prompt: 'When the concentration of reactant A doubles, what happens to the initial rate?',
    widget,
    table: rateTable({
      pieces: [
        stmt('same', 'No change', { x: 20, y: 62 }),
        stmt('double', 'Doubles', { x: 56, y: 62 }),
        stmt('four', 'Four times', { x: 92, y: 62 }),
        stmt('half', 'Halves', { x: 128, y: 62 })
      ],
      fixtures: [
        kvesselFixture('v1', { x: 44, y: 29 }, {
          title: 'Reactant A',
          order: 1,
          k: 0.05,
          a0: 0.40,
          tMax: 20,
          w: 56,
          h: 52,
          logTo: 'log',
          tally: true,
          concDials: { A: { values: [0.10, 0.20, 0.40], start: 1 } },
          concRateLaw: { k: 0.05, orders: { A: 1 } }
        }),
        rateslogFixture('log', { x: 104, y: 29 }, {
          title: '',
          species: ['A'],
          w: 56,
          h: 52
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 74, y: 74 }, size: { w: 36, h: 10 } }]
      }
    }, { w: 148, h: 86, recorder: { at: { x: 4, y: 83.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Look at the Rate column in the Initial-rates log for two different $[\\ce{A}]$ rows.',
      'Compare the two initial rates in the log when $[\\ce{A}]$ doubles.',
      'Check how many times larger the second rate is than the first.'
    ],
    check(state) {
      const rows = state.table.fixtures.log.props.rows || [];
      if (rows.length < 2) {
        return { ok: false, notYet: true, msg: 'Run at least two concentrations of A to compare them in the log.' };
      }
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'four') return { ok: false, msg: 'Check the two rows in the log: the rate did not jump by 4×.' };
      if (card.id === 'same') return { ok: false, msg: 'Check the two rows in the log: the rate changed when $[\\ce{A}]$ doubled.' };
      if (card.id === 'half') return { ok: false, msg: 'Check the two rows in the log: the rate went up, not down.' };
      return { ok: true };
    },
    reward: {
      log: 'Doubling $[\\ce{A}]$ doubled the initial rate.',
      title: 'Doubling $[\\ce{A}]$',
      body: 'Doubling $[\\ce{A}]$ doubled the initial rate, so rate rises in step with $[\\ce{A}]$.',
      model: { type: 'quicklight-scene', scene: 'order-one' }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-b-and-c',
    title: 'B and C',
    prompt: 'What happens to the rate when you double B, and when you double C?',
    widget,
    table: rateTable({
      pieces: [
        stmt('B', 'Doubling B', { x: 27, y: 73 }),
        stmt('C', 'Doubling C', { x: 78, y: 73 })
      ],
      fixtures: [
        kvesselFixture('v1', { x: 27, y: 34 }, {
          title: '',
          equation: 'A + 2 B + C → P',
          order: 1,
          k: 0.10,
          a0: 0.40,
          tMax: 20,
          w: 50,
          h: 60,
          logTo: 'log',
          tally: true,
          feedRule: 'abb',
          feedHold: { A: 10 },
          concDials: {
            B: { values: [0.10, 0.20], start: 1 },
            C: { values: [0.10, 0.20], start: 1 }
          },
          concRateLaw: { k: 1.0, orders: { B: 2, C: 0 } }
        }),
        rateslogFixture('log', { x: 78, y: 34 }, {
          title: '',
          species: ['B', 'C'],
          w: 46,
          h: 60
        })
      ],
      zones: {
        trays: [
          { id: 'same', label: 'No change', at: { x: 123, y: 15 }, size: { w: 38, h: 15 }, cell: 38, cellH: 12 },
          { id: 'double', label: 'Doubles', at: { x: 123, y: 36 }, size: { w: 38, h: 15 }, cell: 38, cellH: 12 },
          { id: 'four', label: 'Four times', at: { x: 123, y: 57 }, size: { w: 38, h: 15 }, cell: 38, cellH: 12 }
        ]
      }
    }, { w: 144, h: 84, recorder: { at: { x: 123, y: 78 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Look at two rows in the log where only one reactant concentration changed.',
      'Compare each new row in the log with the baseline row.',
      'See how many times larger the rate gets when $[\\ce{B}]$ doubles, and whether doubling $[\\ce{C}]$ changes it at all.'
    ],
    check(state) {
      const rows = state.table.fixtures.log.props.rows || [];
      if (rows.length < 2) {
        return { ok: false, notYet: true, msg: 'Run at least two settings on the vessel to compare rows in the log first.' };
      }
      const pieces = Object.values(state.table.pieces);
      const placed = pieces.filter(p => p.zone && p.zone.startsWith('tray:'));
      if (placed.length < 2) {
        return { ok: false, notYet: true, msg: 'Sort both "Doubling B" and "Doubling C" into the trays.' };
      }
      const zoneOf = id => pieces.find(p => p.id === id)?.zone;
      if (zoneOf('B') !== 'tray:four') {
        return { ok: false, msg: 'Compare two rows in the log where only $[\\ce{B}]$ doubles and $[\\ce{C}]$ stays the same.' };
      }
      if (zoneOf('C') !== 'tray:same') {
        return { ok: false, msg: 'Compare two rows in the log where only $[\\ce{C}]$ doubles and $[\\ce{B}]$ stays the same.' };
      }
      return { ok: true };
    },
    reward: {
      log: 'Doubling B quadrupled the rate; doubling C had no effect.',
      title: 'Measured Effects',
      body: 'Doubling B made the rate four times as fast, while doubling C changed nothing. The rate depends on how often two B particles meet, and twice the B gives about four times the meetings.',
      model: { type: 'quicklight-scene', scene: 'order-two' }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-write-law',
    title: 'Writing the Law',
    briefing: {
      speaker: SPEAKER,
      parts: [{ title: 'The Rate Law', body: 'A rate law has the form $\\text{rate} = k[\\ce{A}]^a[\\ce{B}]^b[\\ce{C}]^c$, where $k$ is the rate constant, a number fixed for the reaction at one temperature. Each exponent is that reactant\'s order.' }, { title: 'Reading an Order', body: 'Doubling a reactant multiplies the rate by 2 raised to its order: 1× for order 0, 2× for order 1 and 4× for order 2.' }],
      body: 'A rate law has the form $\\text{rate} = k[\\ce{A}]^a[\\ce{B}]^b[\\ce{C}]^c$, where $k$ is the rate constant and each exponent is that reactant\'s order.'
    },
    prompt: 'What is the rate law for this reaction?',
    widget,
    table: rateTable({
      pieces: [],
      fixtures: [
        rateslogFixture('log', { x: 33, y: 35 }, {
          title: '',
          species: ['A', 'B', 'C'],
          w: 58,
          h: 62,
          initialRows: [
            { A: 0.10, B: 0.10, C: 0.10, rate: 0.005 },
            { A: 0.20, B: 0.10, C: 0.10, rate: 0.010 },
            { A: 0.20, B: 0.20, C: 0.10, rate: 0.040 },
            { A: 0.20, B: 0.20, C: 0.20, rate: 0.040 }
          ]
        }),
        rateboardFixture('board', { x: 93, y: 35 }, {
          title: '',
          species: ['A', 'B', 'C'],
          maxOrder: 2,
          w: 58,
          h: 62
        })
      ],
      zones: {}
    }, { w: 126, h: 72 }),
    hints: [
      'Look at pairs of rows in the measured log where only one reactant concentration changes.',
      'Compare how many times larger the rate gets when a single reactant doubles.',
      'Each reactant\'s doubling result, read as a power of 2, is its order.'
    ],
    check(state) {
      const d = state.table.fixtures.board.dials;
      const o0 = Math.round(d.o0.value);
      const o1 = Math.round(d.o1.value);
      const o2 = Math.round(d.o2.value);
      if (o0 === 0 && o1 === 0 && o2 === 0) {
        return { ok: false, notYet: true, msg: 'Tap an order for each reactant on the rate-law board.' };
      }
      if (o0 !== 1 || o1 !== 2 || o2 !== 0) {
        return { ok: false, msg: 'At least one order does not match the log. Pick two rows where only one reactant changes and check how much the rate scales.' };
      }
      return { ok: true };
    },
    reward: {
      log: 'Rate law $= k[\\ce{A}][\\ce{B}]^2$; orders 1, 2, 0.',
      title: 'Rate Law & Orders',
      body: 'The rate law is $\\text{rate} = k[\\ce{A}][\\ce{B}]^2$: first order in A, second order in B, zero order in C, with rate constant $k$.',
      math: {
        find: 'the order of B, from rows 2 and 3 of the log',
        key: [['b', 'the order of B: the power on $[\\ce{B}]$ in the rate law']],
        steps: [
          { tex: '\\frac{\\text{rate}_3}{\\text{rate}_2} = \\frac{k[\\ce{A}][\\ce{B}]_3^{\\,b}}{k[\\ce{A}][\\ce{B}]_2^{\\,b}}', say: 'Divide row 3 by row 2. Only $[\\ce{B}]$ changed between them, so $k$ and $[\\ce{A}]$ cancel.' },
          { tex: '\\frac{\\hl{0.040}}{\\hl{0.010}} = \\left(\\frac{\\hl{0.20}}{\\hl{0.10}}\\right)^{b}', say: 'Put in the two rates and the two concentrations of B.' },
          { tex: '\\hl{4} = \\hl{2}^{\\,b}', say: 'Doubling B made the rate four times as fast.' },
          { tex: 'b = \\hl{2}', say: 'Two to the power 2 is 4, so the order in B is 2. The same steps give 1 for A and 0 for C.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-find-k',
    title: 'Finding $k$',
    briefing: {
      speaker: SPEAKER,
      body: 'Plug any row from the log into the rate law to solve for $k$ (use the calculator if helpful). Its units, $\\frac{\\text{L}^2}{\\text{mol}^2\\cdot\\text{s}}$, make the rate come out in $\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$.',
      worked: {
        find: '$k$ in another reaction, where one row gives $0.020 = k \\times 0.10 \\times 0.20^2$',
        steps: [
          { tex: '0.020 = k \\times 0.10 \\times 0.20^2', say: 'One row of the log gives every number in the rate law except $k$.' },
          { tex: '0.020 = k \\times 0.10 \\times \\hl{0.040}', say: 'Square first: $0.20 \\times 0.20 = 0.040$.' },
          { tex: '0.020 = k \\times \\hl{0.0040}', say: 'Multiply the numbers beside $k$: $0.10 \\times 0.040 = 0.0040$.' },
          { tex: '\\frac{0.020}{\\hl{0.0040}} = \\frac{k \\times 0.0040}{\\hl{0.0040}}', say: 'To get $k$ alone, divide both sides by 0.0040; on the right it cancels.' },
          { tex: 'k = \\hl{5.0}', say: 'Divide: 0.020 is 5 times 0.0040.' }
        ]
      }
    },
    prompt: 'What is the rate constant $k$ for this reaction?',
    entry: { id: 'k', label: 'Rate constant $k$', unit: '$\\frac{\\text{L}^2}{\\text{mol}^2\\cdot\\text{s}}$' },
    widget,
    table: rateTable({
      pieces: [],
      fixtures: [
        rateslogFixture('log', { x: 56, y: 33 }, {
          title: '$\\ce{2NO + O2 -> 2NO2}$',
          species: ['NO', 'O₂'],
          rateLawText: '$\\text{rate} = k[\\ce{NO}]^2[\\ce{O2}]$',
          w: 104,
          h: 60,
          initialRows: [
            { NO: 0.10, 'O₂': 0.10, rate: 0.0020 },
            { NO: 0.20, 'O₂': 0.10, rate: 0.0080 }
          ]
        })
      ],
      zones: {}
    }, { w: 112, h: 68 }),
    hints: [
      'Read row 1\'s concentrations and initial rate from the log.',
      'Square $[\\ce{NO}]$ first, then multiply by $[\\ce{O2}]$.',
      'Since $\\text{rate} = k[\\ce{NO}]^2[\\ce{O2}]$, one row gives you every number except $k$.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'k');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Type the value of $k$.' };
      if (Math.abs(val - K_NO) <= 0.05) return { ok: true };
      const r1 = val * 0.10 * 0.10 * 0.10;
      return { ok: false, msg: `With $k = ${val}$, row 1 gives ${r1.toFixed(5)} $\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$, not 0.0020.` };
    },
    reward: {
      log: 'Rate constant $k = 2.0\\,\\frac{\\text{L}^2}{\\text{mol}^2\\cdot\\text{s}}$.',
      title: 'Rate Constant $k$',
      body: 'Row 1 gives $k = 2.0\\,\\frac{\\text{L}^2}{\\text{mol}^2\\cdot\\text{s}}$, and row 2 gives the exact same $k$.',
      math: {
        find: 'the rate constant $k$ from row 1 of the log',
        steps: [
          { tex: '\\text{rate} = k[\\ce{NO}]^2[\\ce{O2}]', say: 'Start from the rate law you found.' },
          { tex: '\\hl{0.0020} = k \\times \\hl{0.10}^2 \\times \\hl{0.10}', say: 'Put in row 1: the rate and both concentrations.' },
          { tex: '0.0020 = k \\times \\hl{0.0010}', say: 'Square, then multiply: $0.010 \\times 0.10 = 0.0010$.' },
          { tex: 'k = \\frac{0.0020}{\\hl{0.0010}} = \\hl{2.0\\,\\frac{\\text{L}^2}{\\text{mol}^2\\cdot\\text{s}}}', say: 'Divide both sides by 0.0010 to get $k$ alone.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-predict-rate',
    title: 'A Run Not Made',
    prompt: 'What will the rate be in run 3?',
    entry: { id: 'rate', label: 'Run 3 rate', unit: '$\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$' },
    widget,
    table: rateTable({
      pieces: [],
      fixtures: [
        rateslogFixture('log', { x: 56, y: 33 }, {
          title: '$\\ce{2NO + O2 -> 2NO2}$',
          species: ['NO', 'O₂'],
          rateLawText: '$\\text{rate} = 2.0\\,[\\ce{NO}]^2[\\ce{O2}]$',
          w: 104,
          h: 60,
          initialRows: [
            { NO: 0.10, 'O₂': 0.10, rate: 0.0020 },
            { NO: 0.20, 'O₂': 0.10, rate: 0.0080 },
            { NO: 0.30, 'O₂': 0.20, rate: null }
          ]
        })
      ],
      zones: {}
    }, { w: 112, h: 68 }),
    hints: [
      'Read the rate law at the top of the log and run 3\'s concentrations.',
      'Remember that $[\\ce{NO}]$ is squared while $[\\ce{O2}]$ is to the first power.',
      'The same rate law and $k = 2.0$ apply to run 3\'s concentrations.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'rate');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Type the predicted rate for run 3.' };
      if (Math.abs(val - RUN3_RATE) <= 0.002) return { ok: true };
      if (Math.abs(val - 0.12) <= 0.01) {
        return { ok: false, msg: '0.12 treats $[\\ce{NO}]$ as first order instead of squared.' };
      }
      if (Math.abs(val - 0.018) <= 0.002) {
        return { ok: false, msg: '0.018 uses $[\\ce{O2}] = 0.10$ instead of 0.20.' };
      }
      return { ok: false, msg: `${val} $\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$ is not what the rate law gives for run 3. Check that you used run 3's row, not row 1 or 2.` };
    },
    reward: {
      log: 'Predicted run 3 rate $= 0.036\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$.',
      title: 'Predicting a Rate',
      body: 'With $k = 2.0$, run 3 gives $0.036\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$. A rate law lets you predict rates for runs you have not measured yet.',
      math: {
        find: 'the initial rate of run 3',
        steps: [
          { tex: '\\text{rate} = 2.0\\,[\\ce{NO}]^2[\\ce{O2}]', say: 'Start from the rate law at the top of the log.' },
          { tex: '\\text{rate} = 2.0 \\times \\hl{0.30}^2 \\times \\hl{0.20}', say: 'Put in run 3: $[\\ce{NO}] = 0.30$ and $[\\ce{O2}] = 0.20$.' },
          { tex: '\\text{rate} = 2.0 \\times \\hl{0.090} \\times 0.20', say: 'Square first: $0.30 \\times 0.30 = 0.090$.' },
          { tex: '\\text{rate} = \\hl{0.036\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}}', say: 'Multiply the three numbers.' }
        ]
      }
    }
  }
];


export const DEBRIEF = {
  title: 'Rate Law Complete',
  body: 'Initial-rate runs reveal each reactant\'s order and the rate constant $k$, letting you predict rates for new mixtures.'
};

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const runFx = fixture => ({ run: { fixture } });

export const SOLUTIONS = [
  [runFx('v1'), dial('v1', 'A', 2), runFx('v1'), put('double', 'slot:ans')],
  [runFx('v1'), dial('v1', 'B', 2), runFx('v1'), dial('v1', 'C', 2), runFx('v1'), put('B', 'tray:four'), put('C', 'tray:same')],
  [dial('board', 'o0', 1), dial('board', 'o1', 2), dial('board', 'o2', 0)],
  [{ type: { entry: 'k', value: '2.0' } }],
  [{ type: { entry: 'rate', value: '0.036' } }]
];

export const MISSES = [
  [runFx('v1'), dial('v1', 'A', 2), runFx('v1'), put('four', 'slot:ans')],
  [runFx('v1'), dial('v1', 'B', 2), runFx('v1'), put('B', 'tray:double'), put('C', 'tray:same')],
  [dial('board', 'o0', 1), dial('board', 'o1', 1), dial('board', 'o2', 0)],
  [{ type: { entry: 'k', value: '0.2' } }],
  [{ type: { entry: 'rate', value: '0.12' } }]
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

export const CHECKS = { K_NO, RUN3_RATE };
