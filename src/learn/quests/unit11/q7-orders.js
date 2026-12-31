/**
 * Unit 11 · Bench 7 — Rate Laws in the Lab (q7-orders), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, QUI-1).
 *
 * How a rate law is taken from a real experiment. Eight stages:
 *   1  TYPED: a second-order run read past its last reading          -> the straight plot gives the order, its slope gives k
 *   2  two reactants in equal amounts                                -> rate = k[A][B] with [A] = [B] plots as second order
 *   3  PREDICT: a trace of dye in a flood of hydroxide               -> what order will the dye seem to have?
 *   4  TEST, TYPED: the slope of that run is k[OH⁻], not k           -> the true k
 *   5  TYPED: a clock reaction's time turned into a rate
 *   6  four clock runs                                               -> the orders in I⁻, H₂O₂ and H⁺
 *   7  the rate at each pH                                           -> first order in H⁺ is ten times slower a pH step
 *   8  SEALED: a graph that slopes and then runs level               -> two paths at once
 *
 * Every number is `engine/ratedata-orders.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { rateTable, rateboardFixture, plaqueFixture, kinplotFixture, clockFixture, phbenchFixture, stmt } from '../../table/kits/rate.js';
import { NOCL, NOCL_ASK, EQUAL, FLOOD, THIO, CLOCK_MIXES, clockTime, clockRate, SUGAR, TWO_PATHS } from '../../engine/ratedata-orders.js';
import { choiceShape, picked, near, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';

const QUEST_KEY = 'unit11/q7-orders';
const GUESS = { zero: 'Zero order', first: 'First order', second: 'Second order' };
const SPEAKER = 'Vess';
const ML = '\\frac{\\text{mol}}{\\text{L}}';
const LMS = '\\frac{\\text{L}}{\\text{mol}\\cdot\\text{s}}';
const MLS = '\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bpseudo-first-order\b/i, introducedAt: 4 },
  { term: /\bclock reaction\b/i, introducedAt: 5 }
];

export const BUILDS_ON = ['unit11/q3-time'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };

const CLOCK_RATE_5 = clockRate(CLOCK_MIXES[0]);

const same = choiceShape(stmt, [['A', '$[\\ce{CO}]$ falls straight'], ['lnA', '$\\ln[\\ce{CO}]$ falls straight'], ['invA', '$\\frac{1}{[\\ce{CO}]}$ rises straight']]);
const guess = choiceShape(stmt, [['zero', GUESS.zero], ['first', GUESS.first], ['second', GUESS.second]], 'My prediction');
const ph = choiceShape(stmt, [['same', 'It stays the same'], ['half', 'It falls to half'], ['tenth', 'It falls to a tenth'], ['hundredth', 'It falls to a hundredth']]);
const law = choiceShape(stmt, [
  ['one', '$k[\\ce{A}]$'],
  ['acid', '$k[\\ce{A}][\\ce{H+}]$'],
  ['both', '$(k_0 + k_1[\\ce{H+}])[\\ce{A}]$'],
  ['base', '$\\frac{k[\\ce{A}]}{[\\ce{H+}]}$']
]);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-after',
    title: 'Past the Last Reading',
    briefing: {
      speaker: SPEAKER,
      body: 'One plot of a run is straight, and its slope gives the rate constant $k$. The glass shows the gas $\\ce{NOCl}$ breaking down at each time you pick.',
      worked: {
        find: 'a first-order reactant after 40 s, from $0.80\\,\\frac{\\text{mol}}{\\text{L}}$ with $k = 0.030\\,\\frac{1}{\\text{s}}$',
        steps: [
          { tex: '\\ln[\\ce{A}] = \\ln[\\ce{A}]_0 - kt', say: 'The plot of $\\ln[\\ce{A}]$ was straight, so use the first-order law.' },
          { tex: '\\ln[\\ce{A}] = \\ln(\\hl{0.80}) - \\hl{0.030}(\\hl{40}) = \\hl{-1.42}', say: 'Put in the start, the rate constant and the time.' },
          { tex: '[\\ce{A}] = e^{-1.42} = \\hl{0.24\\,\\frac{\\text{mol}}{\\text{L}}}', say: 'Undo the logarithm to get the concentration back.' }
        ]
      }
    },
    prompt: 'What will $[\\ce{NOCl}]$ be 90 s after the start?',
    entry: { id: 'left', label: '$[\\ce{NOCl}]$ at 90 s', unit: `$${ML}$` },
    widget,
    table: rateTable({
      fixtures: [kinplotFixture('run', TYPED_AT, {
        run: NOCL, species: 'NOCl', ask: NOCL.ask, slope: `slope $= 0.050\\,${LMS}$`,
        glass: { kind: 'gas', a: ['NOCl'], out: [['NO', 1], ['Cl2', 0.5]], n: 12 }
      })]
    }, TYPED_BOUNDS),
    hints: [
      'Tap each of the three plots and look at which set of points follows the dashed straightedge.',
      'Compare the straight plot with the three integrated rate laws to see which law this gas follows.',
      'Carry that same law on past the last reading, using the slope as the rate constant.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'left');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type the concentration at 90 s.' };
      if (near(v, NOCL_ASK)) return { ok: true };
      if (near(v, Math.exp(-NOCL.k * NOCL.ask), 0.1)) return { ok: false, msg: 'That is the first-order answer, but the $\\ln[\\ce{NOCl}]$ plot bends away from the straightedge.' };
      if (near(v, 1 + NOCL.k * NOCL.ask, 0.03)) return { ok: false, msg: 'That is $\\frac{1}{[\\ce{NOCl}]}$ at 90 s. Turn it over to get the concentration.' };
      if (v >= 0.25) return { ok: false, msg: 'The glass is already down to $0.25$ at 60 s, and it keeps falling.' };
      return { ok: false, msg: 'Use the law whose plot is straight, with the slope printed on that plot.' };
    },
    reward: {
      log: 'Second order in $\\ce{NOCl}$, $k = 0.050$.',
      title: 'Second Order',
      body: 'Only $\\frac{1}{[\\ce{NOCl}]}$ rose in a straight line, so the loss is second order and its slope is $k$. At 90 s the line has reached 5.5.',
      math: {
        find: 'the concentration of $\\ce{NOCl}$ at 90 s',
        steps: [
          { tex: '\\frac{1}{[\\ce{NOCl}]} = \\frac{1}{[\\ce{NOCl}]_0} + kt', say: 'The plot of one over concentration is straight, so use the second-order law.' },
          { tex: '\\frac{1}{[\\ce{NOCl}]} = \\frac{1}{\\hl{1.00}} + \\hl{0.050}(\\hl{90}) = \\hl{5.5}', say: 'Put in the start, the slope and 90 s.' },
          { tex: `[\\ce{NOCl}] = \\frac{1}{5.5} = \\hl{0.18\\,${ML}}`, say: 'Turn the answer over to get the concentration.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-equal',
    title: 'Two Reactants, Equal Amounts',
    choice: same.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'This reaction needs one $\\ce{CO}$ and one $\\ce{NO2}$ to meet: $\\text{rate} = k[\\ce{CO}][\\ce{NO2}]$. The glass starts with equal amounts of the two.'
    },
    prompt: 'With equal amounts of $\\ce{CO}$ and $\\ce{NO2}$, which plot of $[\\ce{CO}]$ is straight?',
    widget,
    table: rateTable({
      pieces: same.pieces, zones: same.zones,
      fixtures: [kinplotFixture('run', CHOICE_AT, { run: EQUAL, species: 'CO', note: '$\\text{rate} = k[\\ce{CO}][\\ce{NO2}]$', glass: { kind: 'gas', a: ['CO', 'NO2'], out: [['CO2', 1], ['NO', 1]], n: 9, tempC: 380 } })]
    }, CHOICE_BOUNDS),
    hints: [
      'Step through the times and count both reactants in the glass as they are used up.',
      'Tap each plot and compare its points with the dashed straightedge.',
      'If two concentrations are always equal, think about what the rate law becomes when one is written as the other.'
    ],
    check(state) {
      const card = picked(state);
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'A') return { ok: false, msg: 'The $[\\ce{CO}]$ points sag below the straightedge: the reaction slows as it goes.' };
      if (card.id === 'lnA') return { ok: false, msg: 'The rate law is first order in $\\ce{CO}$ alone, but $\\ce{NO2}$ is running down too, and that plot still bends.' };
      return { ok: true };
    },
    reward: {
      log: 'Equal amounts: $\\text{rate} = k[\\ce{CO}]^2$.',
      title: 'Equal Stays Equal',
      body: 'The two are used one for one, so $[\\ce{NO2}]$ always equals $[\\ce{CO}]$ and the rate law reads $k[\\ce{CO}]^2$: a second-order plot.',
      math: {
        find: 'why equal starting amounts give a second-order plot',
        steps: [
          { tex: '\\text{rate} = k[\\ce{CO}][\\ce{NO2}]', say: 'Start from the rate law: first order in each reactant.' },
          { tex: '[\\ce{NO2}] = \\hl{[\\ce{CO}]}', say: 'They start equal and are used one for one, so they stay equal the whole way.' },
          { tex: '\\text{rate} = k[\\ce{CO}]\\hl{[\\ce{CO}]} = \\hl{k[\\ce{CO}]^2}', say: 'Write one in place of the other: the run follows the second-order law.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-predict',
    title: 'Flood One Reactant',
    choice: guess.choice,
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'A purple dye loses its color as hydroxide joins it: $\\text{rate} = k[\\text{dye}][\\ce{OH-}]$, second order overall. This flask holds 5000 hydroxide ions for every dye molecule.'
    },
    prompt: 'Predict: with far more $\\ce{OH-}$ than dye, what order will the run seem to follow?',
    widget,
    table: rateTable({
      pieces: guess.pieces, zones: guess.zones,
      fixtures: [plaqueFixture('mix', 'In the flask at the start', { x: 74, y: 34 }, [
        `$[\\text{dye}] = 2.0 \\times 10^{-5}\\,${ML}$`,
        `$[\\ce{OH-}] = 0.10\\,${ML}$`,
        '$\\text{rate} = k[\\text{dye}][\\ce{OH-}]$'
      ], { w: 84, h: 36 })]
    }, CHOICE_BOUNDS),
    hints: [
      'Look at the two starting concentrations and see how many times larger one is.',
      'Compare how much of each reactant is left once every dye molecule has reacted.',
      'Think about which part of the rate law can change during the run and which part barely can.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked for the dye run.', title: 'Prediction Locked', body: 'Next, the dye run itself, with its readings plotted all three ways.' }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-true-k',
    title: 'The True Rate Constant',
    briefing: {
      speaker: SPEAKER,
      body: 'When one reactant is in such excess that it stays constant, the run is called pseudo-first-order. Its slope is an observed constant, $k_{\\text{obs}}$, that holds the steady concentration inside it.'
    },
    get prompt() {
      const g = recall(QUEST_KEY);
      const ask = 'What is the true $k$ in $\\text{rate} = k[\\text{dye}][\\ce{OH-}]$?';
      return g && GUESS[g] ? `You predicted "${GUESS[g].toLowerCase()}". ${ask}` : ask;
    },
    entry: { id: 'k', label: 'True $k$', unit: `$${LMS}$` },
    widget,
    table: rateTable({
      fixtures: [kinplotFixture('run', TYPED_AT, {
        run: FLOOD, species: 'dye', sci: -5, note: `$[\\ce{OH-}] = 0.10\\,${ML}$`, slope: 'slope $= -0.020\\,\\frac{1}{\\text{s}}$',
        glass: { kind: 'dye' }
      })]
    }, TYPED_BOUNDS),
    hints: [
      'Find the straight plot and read the slope printed on it.',
      'Compare the first-order law with the full rate law and see what stands in the place of its rate constant.',
      'The observed constant is the true one multiplied by the hydroxide concentration that never changed.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'k');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type the true rate constant.' };
      if (near(v, FLOOD.kTrue)) return { ok: true };
      if (near(Math.abs(v), FLOOD.k)) return { ok: false, msg: 'That is $k_{\\text{obs}}$, the slope. It still holds the hydroxide concentration inside it.' };
      if (near(Math.abs(v), FLOOD.k * FLOOD.oh)) return { ok: false, msg: 'Check which way it goes: $k_{\\text{obs}}$ already is $k$ times $[\\ce{OH-}]$.' };
      if (near(v, -FLOOD.kTrue)) return { ok: false, msg: 'The slope is negative because the dye runs down. A rate constant is positive.' };
      return { ok: false, msg: 'Use the slope of the straight plot and the hydroxide concentration above the flask.' };
    },
    reward: {
      log: 'Pseudo-first-order: $k_{\\text{obs}} = k[\\ce{OH-}]$, so $k = 0.20$.',
      title: 'Pseudo-First-Order',
      get body() {
        const g = recall(QUEST_KEY);
        const lead = g === 'first' ? 'Your prediction held: ' : g ? 'The run followed first order: ' : '';
        return `${lead}${lead ? 'the' : 'The'} dye fades with a straight $\\ln$ plot, because its trace of dye uses only 1 in 5000 of the hydroxide.`;
      },
      math: {
        find: 'the true rate constant from the observed slope',
        steps: [
          { tex: '\\text{rate} = k[\\ce{OH-}][\\text{dye}] = k_{\\text{obs}}[\\text{dye}]', say: 'Hydroxide stays at its starting value, so $k[\\ce{OH-}]$ acts as one constant.' },
          { tex: 'k_{\\text{obs}} = \\hl{0.020\\,\\frac{1}{\\text{s}}}', say: 'The slope of the $\\ln$ plot is the negative of the observed constant.' },
          { tex: 'k = \\frac{k_{\\text{obs}}}{[\\ce{OH-}]} = \\frac{0.020}{\\hl{0.10}} = \\hl{0.20}', say: `Divide out the hydroxide concentration. The units are now $${LMS}$.` }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-clock',
    title: 'A Clock Reaction',
    briefing: {
      speaker: SPEAKER,
      body: 'In a clock reaction, a slow reaction makes $\\ce{I2}$ and a fast one removes it at once. When the thiosulfate, $\\ce{S2O3^{2-}}$, runs out, the $\\ce{I2}$ stays and starch turns blue.',
      worked: {
        find: 'the rate when $0.0060\\,\\frac{\\text{mol}}{\\text{L}}$ of X lasts 30 s and three X are used per reaction',
        steps: [
          { tex: '\\Delta[\\text{reaction}] = \\frac{\\hl{0.0060}}{\\hl{3}} = 0.0020', say: 'Three X go for each run of the slow reaction, so divide the X used by three.' },
          { tex: '\\text{rate} = \\frac{0.0020}{\\hl{30}}', say: 'That much reaction took 30 s.' },
          { tex: '\\text{rate} = \\hl{6.7 \\times 10^{-5}\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}}', say: 'Divide. A shorter time would mean a faster reaction.' }
        ]
      }
    },
    prompt: 'What is the rate of the slow, first reaction?',
    entry: { id: 'rate', label: 'Rate', unit: `$10^{-5}\\,${MLS}$` },
    widget,
    table: rateTable({ fixtures: [clockFixture('clock', { x: 63, y: 30 }, { table: false, h: 54 })] }, { w: 126, h: 66 }),
    hints: [
      'Press "Mix" and read how long the flask stays clear.',
      'Compare the two equations to see how many $\\ce{S2O3^{2-}}$ are used for each $\\ce{H2O2}$ that reacts.',
      'The rate is the amount of the slow reaction that happened before the blue, divided by the time it took.'
    ],
    check(state) {
      if (!state.table.fixtures.clock.props.ran) return { ok: false, notYet: true, msg: 'Press "Mix" to start the clock first.' };
      const v = entryNumber(state.table, 'rate');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type the rate.' };
      const want = CLOCK_RATE_5 / 1e-5;
      if (near(v, want, 0.03) || near(v, CLOCK_RATE_5, 0.03)) return { ok: true };
      if (near(v, 2 * want, 0.03) || near(v, 2 * CLOCK_RATE_5, 0.03)) return { ok: false, msg: 'That is how fast the $\\ce{S2O3^{2-}}$ goes. Two of them go for each $\\ce{H2O2}$ that reacts.' };
      if (near(v, 4 * want, 0.03)) return { ok: false, msg: 'Each $\\ce{I2}$ takes two $\\ce{S2O3^{2-}}$, so fewer reactions happened than thiosulfate ions used, not more.' };
      return { ok: false, msg: 'Work out how much of the first reaction used up all the $\\ce{S2O3^{2-}}$, then divide by the time.' };
    },
    reward: {
      log: 'Clock time 40 s gives a rate of $2.5 \\times 10^{-5}$.',
      title: 'Time Into Rate',
      body: 'In a clock reaction the clear flask hides steady work. The same amount reacts before every blue, so half the time means twice the rate.',
      math: {
        find: 'the rate of the slow reaction from the clock time',
        steps: [
          { tex: '\\Delta[\\ce{I2}] = \\frac{[\\ce{S2O3^{2-}}]_0}{2} = \\frac{0.0020}{2} = 0.0010', say: 'Two thiosulfate ions remove one $\\ce{I2}$, and one $\\ce{I2}$ comes from one slow reaction.' },
          { tex: '\\text{rate} = \\frac{\\Delta[\\ce{I2}]}{\\Delta t} = \\frac{0.0010}{\\hl{40}}', say: 'The blue came after 40 s, so that amount formed in 40 s.' },
          { tex: `\\text{rate} = \\hl{2.5 \\times 10^{-5}\\,${MLS}}`, say: 'Divide.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-clock-orders',
    title: 'Orders From the Clock',
    briefing: {
      speaker: SPEAKER,
      body: 'Every mix holds the same amount of thiosulfate, so the same amount reacts before each blue. Only the starting concentrations of the three reactants change.'
    },
    prompt: 'What is the order in $\\ce{I-}$, in $\\ce{H2O2}$ and in $\\ce{H+}$?',
    widget,
    table: rateTable({
      fixtures: [
        clockFixture('clock', { x: 61, y: 29 }, { mixes: [0, 1, 2, 3], h: 54 }),
        rateboardFixture('board', { x: 154, y: 29 }, { title: '', species: ['I-', 'H2O2', 'H+'], w: 60, h: 54 })
      ]
    }, { w: 188, h: 66 }),
    hints: [
      'Run all four mixes, then find two rows where only one concentration is different.',
      'Compare the times in those two rows and turn a shorter time into a faster rate.',
      'An order is the power that turns the concentration change into the rate change, and a rate that does not move has order zero.'
    ],
    check(state) {
      const c = state.table.fixtures.clock.props;
      if (Object.keys(c.done).length < 4) return { ok: false, notYet: true, msg: 'Run all four mixes first: pick one, then press "Mix".' };
      const o = [0, 1, 2].map(i => Math.round(state.table.fixtures.board.dials[`o${i}`].value));
      if (o[0] === 1 && o[1] === 1 && o[2] === 0) return { ok: true };
      if (o[2] !== 0) return { ok: false, msg: 'Mixes 1 and 4 differ only in $[\\ce{H+}]$. Compare their two times.' };
      if (o[0] !== 1) return { ok: false, msg: 'Mixes 1 and 2 differ only in $[\\ce{I-}]$. Compare how the concentration and the time changed.' };
      return { ok: false, msg: 'Mixes 1 and 3 differ only in $[\\ce{H2O2}]$. Compare how the concentration and the time changed.' };
    },
    reward: {
      log: '$\\text{rate} = k[\\ce{I-}][\\ce{H2O2}]$.',
      title: 'Orders 1, 1 and 0',
      body: 'Doubling $\\ce{I-}$ or $\\ce{H2O2}$ halved the time, so each is first order. Doubling $\\ce{H+}$ changed nothing, although $\\ce{H+}$ is in the equation.',
      math: {
        find: 'the order in $\\ce{I-}$ from mixes 1 and 2',
        steps: [
          { tex: '\\text{rate} \\propto \\frac{1}{t}', say: 'The same amount reacts each time, so the rate goes as one over the time.' },
          { tex: '\\frac{\\text{rate}_2}{\\text{rate}_1} = \\frac{t_1}{t_2} = \\frac{\\hl{40}}{\\hl{20}} = 2', say: 'Mix 2 turned blue in half the time, so it ran twice as fast.' },
          { tex: '\\left(\\frac{0.100}{0.050}\\right)^{m} = 2 \\implies m = \\hl{1}', say: 'Doubling the concentration doubled the rate, so the order is 1.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-ph',
    title: 'Rate and pH',
    choice: ph.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Water splits this sugar with acid as the catalyst, and pH $= -\\log[\\ce{H+}]$. Each run gives an observed constant $k_{\\text{obs}}$, plotted as $\\log k_{\\text{obs}}$.'
    },
    prompt: 'What happens to $k_{\\text{obs}}$ each time the pH goes up by 1?',
    widget,
    table: rateTable({
      pieces: ph.pieces, zones: ph.zones,
      fixtures: [phbenchFixture('bench', CHOICE_AT, { rates: SUGAR, phs: [1, 2, 3, 4, 5], yr: [-8, -2] })]
    }, CHOICE_BOUNDS),
    hints: [
      'Set a pH, press "Measure", and repeat until at least three points are on the graph.',
      'Compare the constants printed under the beaker for two neighboring pH values.',
      'A step of one on a logarithm scale stands for multiplying or dividing by one fixed number.'
    ],
    check(state) {
      if (state.table.fixtures.bench.props.seen.length < 3) return { ok: false, notYet: true, msg: 'Measure at three pH values or more first.' };
      const card = picked(state);
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'same') return { ok: false, msg: 'The points fall as the pH rises, so the constant is changing.' };
      if (card.id === 'half') return { ok: false, msg: 'Compare the powers of ten under the beaker: the drop is larger than a half.' };
      if (card.id === 'hundredth') return { ok: false, msg: 'A hundredth would be a drop of 2 on the $\\log$ scale for each pH step.' };
      return { ok: true };
    },
    reward: {
      log: 'First order in $\\ce{H+}$: slope $-1$ against pH.',
      title: 'A Slope of $-1$',
      body: 'One pH step is ten times less $\\ce{H+}$, and $k_{\\text{obs}}$ falls ten times with it. So the reaction is first order in $\\ce{H+}$.',
      math: {
        find: 'why first order in $\\ce{H+}$ gives a slope of $-1$ against pH',
        steps: [
          { tex: 'k_{\\text{obs}} = k[\\ce{H+}]', say: 'First order in the acid: the observed constant goes up and down with it.' },
          { tex: '\\log k_{\\text{obs}} = \\log k + \\hl{\\log[\\ce{H+}]}', say: 'Take the logarithm of both sides.' },
          { tex: '\\log k_{\\text{obs}} = \\log k \\hl{- \\text{pH}}', say: 'pH is the negative of that logarithm, so the line falls by 1 for each pH step.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-two-paths',
    title: 'A Line That Levels Off',
    choice: law.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'A different substance, A, was measured from pH 1 to pH 7 and its readings are already plotted. Its rate law has to fit the whole graph.'
    },
    prompt: 'Which expression for the rate fits every point on this graph?',
    widget,
    table: rateTable({
      pieces: law.pieces, zones: law.zones,
      fixtures: [phbenchFixture('bench', CHOICE_AT, { rates: TWO_PATHS, known: true, yr: [-6, 0] })]
    }, CHOICE_BOUNDS),
    hints: [
      'Look at the left end of the graph, then at the right end, and describe each on its own.',
      'Compare the slope at low pH with the acid runs you measured, and the level part with a reaction that ignores acid.',
      'Ask what each expression becomes when $[\\ce{H+}]$ is large, and what is left of it when $[\\ce{H+}]$ is tiny.'
    ],
    check(state) {
      const card = picked(state);
      if (!card) return { ok: false, notYet: true, msg: 'Choose an expression.' };
      if (card.id === 'one') return { ok: false, msg: 'That rate would be the same at every pH, but the left end of the graph slopes.' };
      if (card.id === 'acid') return { ok: false, msg: 'That line would keep falling by 1 for every pH step, but the right end runs level.' };
      if (card.id === 'base') return { ok: false, msg: 'That rate would rise with pH, and this graph never rises.' };
      return { ok: true };
    },
    reward: {
      log: 'Two paths at once: one with $\\ce{H+}$, one without.',
      title: 'Two Paths at Once',
      body: 'At low pH the path that needs $\\ce{H+}$ does nearly all the work. At high pH it dies away, and a path that never needed acid is left.',
      math: {
        find: 'what the rate law becomes at each end of the graph',
        steps: [
          { tex: 'k_{\\text{obs}} = k_0 + k_1[\\ce{H+}]', say: 'Two paths run side by side, so their rates add.' },
          { tex: '\\text{low pH: } k_{\\text{obs}} \\approx \\hl{k_1[\\ce{H+}]}', say: 'With plenty of acid the second term is far larger: slope $-1$.' },
          { tex: '\\text{high pH: } k_{\\text{obs}} \\approx \\hl{k_0}', say: 'With almost no acid only the first term is left, and it does not depend on pH: a level line.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'Rate Laws Measured',
  body: 'A straight plot names the order, a flood of one reactant hides its order inside $k_{\\text{obs}}$, a clock time turns into a rate, and a $\\log k_{\\text{obs}}$ graph against pH shows which paths use acid.'
};

/* ------------------------------------------------------------------ scripts of the player's own actions */

const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const run = fixture => ({ run: { fixture } });
const typed = (entry, value) => ({ type: { entry, value } });
const mixes = [1, 2, 3, 4].flatMap(i => [dial('clock', 'mix', i), run('clock')]);
const phs = [1, 2, 3].flatMap(i => [dial('bench', 'ph', i), run('bench')]);
const orders = (a, b, c) => [dial('board', 'o0', a), dial('board', 'o1', b), dial('board', 'o2', c)];

export const SOLUTIONS = [
  [dial('run', 'plot', 3), typed('left', '0.182')],
  [dial('run', 'plot', 3), put('invA')],
  [put('first')],
  [dial('run', 'plot', 2), typed('k', '0.20')],
  [run('clock'), typed('rate', '2.5')],
  [...mixes, ...orders(1, 1, 0)],
  [...phs, put('tenth')],
  [put('both')]
];

export const MISSES = [
  [dial('run', 'plot', 2), typed('left', '0.011')],
  [dial('run', 'plot', 2), put('lnA')],
  [],
  [dial('run', 'plot', 2), typed('k', '0.020')],
  [run('clock'), typed('rate', '5.0')],
  [...mixes, ...orders(1, 1, 1)],
  [...phs, put('half')],
  [put('acid')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { NOCL_ASK, CLOCK_RATE_5, THIO, times: CLOCK_MIXES.map(clockTime) };
