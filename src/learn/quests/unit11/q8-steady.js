/**
 * Unit 11 · Bench 9 — A Steady Middle (q8-steady), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, QUI-2).
 *
 * What a reactive middle product does, and what that says about the rate. Nine stages:
 *   1  an intermediate that rises and levels off                     -> used as fast as it is made
 *   2  build the balance: which steps make it, which use it          -> the steady-state condition
 *   3  TYPED: the level in a tank nobody has measured                -> solving the balance
 *   4  PREDICT: what does pumping in far more $\ce{O2}$ do to the loss of ozone?
 *   5  a flood of oxygen: what order does that give?                 -> one limit of the law is the pre-equilibrium law
 *   6  the law of the reaction running backward                      -> K = kf/kr
 *   7  an enzyme's rate stops rising                                 -> every place is taken
 *   8  TYPED: the Michaelis constant from two rates
 *   9  SEALED, TYPED: the same enzyme with a rival in its place      -> an apparent Michaelis constant
 *
 * Every number is `engine/ratedata-steady.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { rateTable, levelFixture, stepsRunFixture, tanksFixture, limitFixture, balanceFixture, enzymeFixture, plaqueFixture, stmt } from '../../table/kits/rate.js';
import { TANKS, ASKED, steadyO, ENZYME } from '../../engine/ratedata-steady.js';
import { choiceShape, picked, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';
import { judgeCard, judgeNumber, put, dial, typed, inSlot } from '../bench-checks.js';

const QUEST_KEY = 'unit11/q8-steady';
const GUESS = { slow: 'Ozone is lost more slowly', fast: 'Ozone is lost faster', same: 'It makes no difference' };
const SPEAKER = 'Vess';
const MOLAR = '\\frac{\\text{mol}}{\\text{L}}';
const MMOL = '\\frac{\\text{mmol}}{\\text{L}}';
const V_KEY = [['v', 'rate of the reaction'], ['V_{\\text{max}}', 'top speed, with every enzyme busy'], ['K_M', 'Michaelis constant'], ['[\\ce{S}]', 'concentration of substrate']];
const LEVEL = steadyO(TANKS[ASKED].o3, TANKS[ASKED].o2) * 1e9;

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bsteady state\b/i, introducedAt: 2 },
  { term: /\benzymes?\b/i, introducedAt: 7 },
  { term: /\bsubstrates?\b/i, introducedAt: 7 },
  { term: /\bactive sites?\b/i, introducedAt: 7 },
  { term: /\bMichaelis constant\b/i, introducedAt: 8 },
  { term: /\bcompetitive inhibitors?\b/i, introducedAt: 9 }
];

export const BUILDS_ON = ['unit11/q5-steps', 'unit11/q6-shortcut'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };

const guess = choiceShape(stmt, Object.entries(GUESS), 'My prediction');
const level = choiceShape(stmt, [['equal', 'It is used as fast as it is made'], ['gone', 'The ozone has run out'], ['stops', 'The first step has stopped']]);
const order = choiceShape(stmt, [['minus', 'Order $-1$: twice the $\\ce{O2}$, half the rate'], ['zero', 'Order 0: $\\ce{O2}$ makes no difference'], ['one', 'Order 1: twice the $\\ce{O2}$, twice the rate']]);
const back = choiceShape(stmt, [['half', '$k_r[\\ce{COCl2}][\\ce{Cl2}]^{1/2}$'], ['plain', '$k_r[\\ce{COCl2}]$'], ['full', '$k_r[\\ce{COCl2}][\\ce{Cl2}]$']]);
const full = choiceShape(stmt, [['busy', 'Nearly every enzyme already holds a substrate'], ['spent', 'The enzyme has been used up'], ['short', 'The substrate has run out']]);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-level',
    title: 'It Stops Rising',
    choice: level.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Hot ozone comes apart in steps, with lone oxygen atoms as the intermediate. This tank held none of them until the heat came on.'
    },
    prompt: 'After about 50 microseconds, why does the concentration of $\\ce{O}$ stop rising?',
    widget,
    table: rateTable({ pieces: level.pieces, zones: level.zones, fixtures: [levelFixture('hot', CHOICE_AT)] }, CHOICE_BOUNDS),
    hints: [
      'Step through the times and read the two rates under the graph.',
      'Compare how the rate of making $\\ce{O}$ changes with how the rate of using it changes.',
      'An amount holds still when nothing enters or leaves, or when as much enters as leaves.'
    ],
    check: judgeCard({ right: 'equal', none: 'Choose a reason.', wrong: {
      gone: 'Read the last row: the ozone is still at $0.0100\\,\\frac{\\text{mol}}{\\text{L}}$ at every time.',
      stops: 'The rate of making $\\ce{O}$ is the same at 50 microseconds as it was at the start.'
    } }),
    reward: {
      log: '$[\\ce{O}]$ levels off where it is used as fast as it is made.',
      title: 'Made and Used Alike',
      body: 'Oxygen atoms were made at one rate throughout. The more of them there were, the faster they were used, until the two rates met and the count held still.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-balance',
    title: 'Write the Balance',
    briefing: {
      speaker: SPEAKER,
      body: 'An intermediate whose concentration holds level is in a steady state: the rates that make it add up to the rates that use it. The first step here can also run back.'
    },
    prompt: 'Which rates belong on each side of the balance for $\\ce{O}$?',
    widget,
    table: rateTable({
      pieces: [
        stmt('fwd', '$k_1[\\ce{O3}]$', { x: 21, y: 65 }), stmt('rev', '$k_{-1}[\\ce{O2}][\\ce{O}]$', { x: 56, y: 65 }),
        stmt('on', '$k_2[\\ce{O}][\\ce{O3}]$', { x: 21, y: 79 }), stmt('decoy', '$k_2[\\ce{O2}]^2$', { x: 56, y: 79 })
      ],
      fixtures: [stepsRunFixture('steps', { x: 74, y: 28.5 })],
      zones: {
        slots: [
          { id: 'made', label: 'Makes O', at: { x: 111, y: 63.4 }, size: { w: 34, h: 9 } },
          { id: 'used1', label: 'Uses O', at: { x: 92, y: 79 }, size: { w: 34, h: 9 } },
          { id: 'used2', label: 'Uses O', at: { x: 130, y: 79 }, size: { w: 34, h: 9 } }
        ]
      }
    }, { w: 150, h: 87, recorder: { at: { x: 144, y: 66 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Tap each step and count the lone oxygen atoms before and after it.',
      'Compare the reactants of each step with the concentrations in each rate card.',
      'The rate of one step is its constant times what collides in it.'
    ],
    check(state) {
      const made = inSlot(state, 'made'); const used = [inSlot(state, 'used1'), inSlot(state, 'used2')];
      if (!made || used.includes(null)) return { ok: false, notYet: true, msg: 'Fill all three slots.' };
      if (made === 'fwd' && used.includes('rev') && used.includes('on')) return { ok: true };
      if ([made, ...used].includes('decoy')) return { ok: false, msg: 'No step here has two $\\ce{O2}$ molecules as its reactants.' };
      return { ok: false, msg: 'Only one of the three steps ends with more lone $\\ce{O}$ atoms than it began with.' };
    },
    reward: {
      log: 'Steady state: $k_1[\\ce{O3}] = k_{-1}[\\ce{O2}][\\ce{O}] + k_2[\\ce{O}][\\ce{O3}]$.',
      title: 'One In, Two Out',
      body: 'One step makes oxygen atoms and two use them. In the steady state the one matches the other two added together, which leaves an equation with one unknown: $[\\ce{O}]$.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-solve',
    title: 'A Level Nobody Measured',
    briefing: {
      speaker: SPEAKER,
      body: 'Two of these tanks have had their oxygen atoms measured. The third is too full to sample, but its constants are the same.',
      worked: {
        find: 'the level of an intermediate made at $6.0 \\times 10^{-4}$ and used two ways',
        steps: [
          { tex: '6.0 \\times 10^{-4} = (\\hl{2.0 \\times 10^{5}})[\\ce{I}] + (\\hl{1.0 \\times 10^{5}})[\\ce{I}]', say: 'Set the rate of making equal to both rates of using.' },
          { tex: '6.0 \\times 10^{-4} = (\\hl{3.0 \\times 10^{5}})[\\ce{I}]', say: 'Both ways out are proportional to the same concentration, so they add.' },
          { tex: `[\\ce{I}] = \\hl{2.0 \\times 10^{-9}\\,${MOLAR}}`, say: 'Divide.' }
        ]
      }
    },
    prompt: 'What is the steady level of $\\ce{O}$ in tank 3?',
    entry: { id: 'level', label: '$[\\ce{O}]$', unit: `$\\times 10^{-9}\\,${MOLAR}$` },
    widget,
    table: rateTable({ fixtures: [tanksFixture('tanks', TYPED_AT)] }, TYPED_BOUNDS),
    hints: [
      'Tap tank 3 and read its two concentrations and the three constants.',
      'Compare your method on tank 1 or 2 with the level measured there.',
      'Put $[\\ce{O}]$ outside a bracket on the side of the balance that uses it.'
    ],
    check: judgeNumber({
      entry: 'level', want: LEVEL, tol: 0.03, none: 'Type the level of $\\ce{O}$.',
      cases: [
        [LEVEL * 1e-9, 'The size is right. The entry is already in units of $10^{-9}$, so leave the power out.'],
        [10, 'That leaves out the second step. Oxygen atoms are used two ways.'],
        [5, 'That leaves out the first step running back. Oxygen atoms are used two ways.'],
        [2, 'That is the level in tank 1. Tank 3 holds more ozone.']
      ],
      other: 'Making is $k_1[\\ce{O3}]$. Using is $[\\ce{O}]$ times the sum of $k_{-1}[\\ce{O2}]$ and $k_2[\\ce{O3}]$.'
    }),
    reward: {
      log: 'Tank 3 levels at $3.3 \\times 10^{-9}\\,\\frac{\\text{mol}}{\\text{L}}$.',
      title: 'Solved for the Middle',
      body: 'Three times the ozone makes oxygen atoms three times as fast, but it also uses them faster, so the level rose by less than twice.',
      math: {
        find: 'the steady concentration of $\\ce{O}$ in tank 3',
        steps: [
          { tex: '[\\ce{O}] = \\frac{k_1[\\ce{O3}]}{\\hl{k_{-1}[\\ce{O2}] + k_2[\\ce{O3}]}}', say: 'Take $[\\ce{O}]$ out of both terms that use it, then divide.' },
          { tex: '[\\ce{O}] = \\frac{(0.020)(\\hl{0.030})}{(3.0 \\times 10^{6})(\\hl{0.020}) + (4.0 \\times 10^{6})(\\hl{0.030})}', say: 'Put in tank 3 and the three constants.' },
          { tex: '[\\ce{O}] = \\frac{6.0 \\times 10^{-4}}{\\hl{1.8 \\times 10^{5}}}', say: 'Work out the top and the bottom. Each way out is a rate per oxygen atom.' },
          { tex: `[\\ce{O}] = \\hl{3.3 \\times 10^{-9}\\,${MOLAR}}`, say: 'Divide.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-predict',
    title: 'More Oxygen in the Tank',
    choice: guess.choice,
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'The first step runs backward too: an oxygen atom that meets $\\ce{O2}$ goes back to being $\\ce{O3}$. An atom that meets $\\ce{O3}$ takes the second step instead.'
    },
    prompt: 'Predict: what does pumping in far more $\\ce{O2}$ do to the loss of ozone?',
    widget,
    table: rateTable({ pieces: guess.pieces, zones: guess.zones, fixtures: [plaqueFixture('facts', 'The two steps', { x: 74, y: 35 }, ['$\\ce{O3 <=> O2 + O}$', '$\\ce{O + O3 -> 2O2}$', 'The amount of ozone stays the same'], { w: 92, h: 30 })] }, CHOICE_BOUNDS),
    hints: [
      'Find the step that has $\\ce{O2}$ among the things that collide.',
      'Compare what becomes of a lone oxygen atom with a little $\\ce{O2}$ around it and with a lot.',
      'Ask whether the second step then gets more oxygen atoms to work with, or fewer.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked for a flood of oxygen.', title: 'Prediction Locked', body: 'Next, the same ozone with seven different amounts of oxygen.' }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-flood',
    title: 'A Flood of Oxygen',
    choice: order.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Every oxygen atom either goes back to ozone or takes the second step. How the rate depends on $\\ce{O2}$ changes with which way most of them go.'
    },
    get prompt() {
      const g = recall(QUEST_KEY), ask = 'When $\\ce{O2}$ is plentiful, what is the order of the reaction in $\\ce{O2}$?';
      return GUESS[g] ? `You predicted "${GUESS[g]}". ${ask}` : ask;
    },
    widget,
    table: rateTable({ pieces: order.pieces, zones: order.zones, fixtures: [limitFixture('limit', CHOICE_AT)] }, CHOICE_BOUNDS),
    hints: [
      'Read the rate at the two largest amounts of $\\ce{O2}$.',
      'Compare what doubling $\\ce{O2}$ does there with what doubling does at the two smallest amounts.',
      'An order is the power that turns the change in concentration into the change in rate.'
    ],
    check: judgeCard({ right: 'minus', none: 'Choose an order.', wrong: {
      zero: 'That holds for a trace of $\\ce{O2}$. Compare the rates at 1.0 and 2.0 instead.',
      one: 'From 1.0 to 2.0, the list shows the rate going down, not up.'
    } }),
    reward: {
      log: 'With plenty of $\\ce{O2}$, the order in $\\ce{O2}$ is $-1$.',
      title: 'Two Ends of One Law',
      body: 'With plenty of $\\ce{O2}$ nearly every atom goes back, so the first step sits at equilibrium. With a trace, nearly every atom goes on, and the first step alone sets the rate.',
      math: {
        find: 'what the steady-state law becomes at each end',
        steps: [
          { tex: '\\text{rate} = \\frac{2k_1k_2[\\ce{O3}]^2}{k_{-1}[\\ce{O2}] + k_2[\\ce{O3}]}', say: 'Ozone is lost at $2k_2[\\ce{O}][\\ce{O3}]$, with the steady level put in for $[\\ce{O}]$.' },
          { tex: '\\hl{\\text{much }\\ce{O2}}: \\quad \\text{rate} \\approx \\frac{2k_1k_2[\\ce{O3}]^2}{k_{-1}\\hl{[\\ce{O2}]}}', say: 'The first term on the bottom is far larger, so the second is dropped. This is the law of a fast step at equilibrium before a slow one.' },
          { tex: '\\hl{\\text{a trace}}: \\quad \\text{rate} \\approx 2k_1[\\ce{O3}]', say: 'Now the second term is the larger, and $k_2$ and one $[\\ce{O3}]$ cancel. The first step is the slow one.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-back',
    title: 'The Law of the Way Back',
    choice: back.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'The next tank holds $\\ce{CO + Cl2 <=> COCl2}$. Forward, its measured rate is $k_f[\\ce{CO}][\\ce{Cl2}]^{3/2}$, and nobody has measured it backward.'
    },
    prompt: 'What is the rate law for $\\ce{COCl2}$ coming apart?',
    widget,
    table: rateTable({ pieces: back.pieces, zones: back.zones, fixtures: [balanceFixture('mix', CHOICE_AT)] }, CHOICE_BOUNDS),
    hints: [
      'At equilibrium the backward rate equals the forward one, so the table gives the backward rate three times over.',
      'Compare how the rate changes from mixture 1 to mixture 3 with how $[\\ce{COCl2}]$ and $[\\ce{Cl2}]$ change.',
      'The forward law divided by the backward law has to leave the equilibrium expression times a constant.'
    ],
    check: judgeCard({ right: 'half', none: 'Choose a rate law.', wrong: {
      plain: 'From mixture 1 to mixture 3, $[\\ce{COCl2}]$ goes up 4 times and the rate goes up 8 times.',
      full: 'From mixture 1 to mixture 3 this law would raise the rate 16 times. The table shows 8.'
    } }),
    reward: {
      log: 'Backward: $\\text{rate} = k_r[\\ce{COCl2}][\\ce{Cl2}]^{1/2}$.',
      title: 'Forward Over Backward',
      body: 'At equilibrium the two rates are equal in every mixture. That fixes the backward law once the forward law and the equilibrium expression are known, and it makes $K = \\frac{k_f}{k_r}$.',
      math: {
        find: 'the backward law from the forward law and $K$',
        steps: [
          { tex: 'K = \\frac{k_f}{k_r} = \\frac{[\\ce{COCl2}]}{[\\ce{CO}][\\ce{Cl2}]}', say: 'At equilibrium both rates are the same, so the ratio of constants is the equilibrium expression.' },
          { tex: 'k_f[\\ce{CO}][\\ce{Cl2}]^{3/2} = k_r \\cdot \\hl{\\frac{[\\ce{COCl2}]}{[\\ce{CO}][\\ce{Cl2}]}} \\cdot [\\ce{CO}][\\ce{Cl2}]^{3/2}', say: 'Swap $k_f$ for $k_r$ times that expression.' },
          { tex: '\\text{rate}_{\\text{back}} = \\hl{k_r[\\ce{COCl2}][\\ce{Cl2}]^{1/2}}', say: 'Cancel $[\\ce{CO}]$, and take one power of $[\\ce{Cl2}]$ from one and a half.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-full',
    title: 'The Rate Levels Off',
    choice: full.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'An enzyme is a large molecule that acts as a catalyst. It holds the reactant, called its substrate, in a hollow called the active site, then lets the product go.'
    },
    prompt: 'Why does adding more substrate stop speeding this reaction up?',
    widget,
    table: rateTable({ pieces: full.pieces, zones: full.zones, fixtures: [enzymeFixture('enz', CHOICE_AT)] }, CHOICE_BOUNDS),
    hints: [
      'Go up through the amounts of substrate and count how many enzymes hold one.',
      'Compare the count in the glass with the height of the rate on the graph.',
      'Think about what a newly added substrate molecule needs before it can react.'
    ],
    check: judgeCard({ right: 'busy', none: 'Choose a reason.', wrong: {
      spent: 'All eight enzymes are still in the glass at every amount. An enzyme lets its product go and starts again.',
      short: 'At 100 the glass is full of loose substrate, and the rate has still leveled off.'
    } }),
    reward: {
      log: 'The rate levels off when every active site is full.',
      title: 'Every Place Taken',
      body: 'With little substrate, most enzymes stand empty and more substrate means more reaction. Once nearly every active site is full, extra substrate only waits its turn.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-constant',
    title: 'Half of Top Speed',
    briefing: {
      speaker: SPEAKER,
      body: 'The Michaelis constant $K_M$ is the concentration of substrate at which an enzyme runs at half its top speed. This enzyme was timed at three concentrations, then flooded with substrate.',
      worked: {
        find: 'the Michaelis constant: top speed 20, and a rate of 5.0 at $[\\ce{S}] = 3.0$',
        key: V_KEY,
        steps: [
          { tex: 'v = \\frac{V_{\\text{max}}[\\ce{S}]}{K_M + [\\ce{S}]}', say: 'Making and using the full enzyme at the same rate gives this law.' },
          { tex: '\\hl{5.0} = \\frac{\\hl{20}(\\hl{3.0})}{K_M + \\hl{3.0}}', say: 'Put in the top speed and one measured rate.' },
          { tex: `K_M + 3.0 = 12 \\quad\\Rightarrow\\quad K_M = \\hl{9.0\\,${MMOL}}`, say: 'Solve for the constant.' }
        ]
      }
    },
    prompt: 'What is the Michaelis constant of this enzyme?',
    entry: { id: 'km', label: '$K_M$', unit: `$${MMOL}$` },
    widget,
    table: rateTable({ fixtures: [enzymeFixture('enz', TYPED_AT, { mode: 'read' })] }, TYPED_BOUNDS),
    hints: [
      'Tap "flood" to read the top speed, then read the rate at any other concentration.',
      'Compare half the top speed with the rates at 4 and at 10.',
      'One measured rate and the top speed leave $K_M$ as the only unknown in the law.'
    ],
    check: judgeNumber({
      entry: 'km', want: ENZYME.KM, tol: 0.04, none: 'Type the Michaelis constant.',
      cases: [
        [12, 'That is the top speed, or half of it doubled. $K_M$ is a concentration.'],
        [8, 'That is $K_M$ plus the concentration at the first point. Take the concentration off.'],
        [5, 'Close to halfway along the axis. Use the law with one measured rate and the top speed of 12.0.', 0.08]
      ],
      other: 'Take one point: its rate times $(K_M + [\\ce{S}])$ equals the top speed times $[\\ce{S}]$.'
    }),
    reward: {
      log: `$K_M = 6.0\\,${MMOL}$, top speed 12.0.`,
      title: 'Half Full at Six',
      body: 'At 6.0, half the active sites hold a substrate and the enzyme runs at half its top speed, so 6.0 is the Michaelis constant. Every other measured point fits the same law.',
      math: {
        find: 'the Michaelis constant from one point and the top speed',
        key: V_KEY,
        steps: [
          { tex: 'v = \\frac{V_{\\text{max}}[\\ce{S}]}{K_M + [\\ce{S}]}', say: 'Start from the law, with 12.0 as the top speed.' },
          { tex: '\\hl{3.0} = \\frac{(\\hl{12.0})(\\hl{2.0})}{K_M + \\hl{2.0}}', say: 'Put in the point at a concentration of 2.0.' },
          { tex: 'K_M + 2.0 = \\frac{\\hl{24.0}}{\\hl{3.0}} = 8.0', say: 'Multiply across and divide by the rate.' },
          { tex: `K_M = \\hl{6.0\\,${MMOL}}`, say: 'Take off the concentration.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-rival',
    title: 'Something in Its Place',
    briefing: {
      speaker: SPEAKER,
      body: 'A competitive inhibitor fits the same active site, holds it for a while, and does not react. This batch of enzyme has one in it.'
    },
    prompt: 'With the inhibitor in, how much substrate brings the enzyme to half its top speed?',
    entry: { id: 'km', label: '$[\\ce{S}]$ at half speed', unit: `$${MMOL}$` },
    widget,
    table: rateTable({ fixtures: [enzymeFixture('enz', TYPED_AT, { mode: 'rival' })] }, TYPED_BOUNDS),
    hints: [
      'Turn the inhibitor on and read the rate in flood and at one other concentration.',
      'Compare the top speed with the inhibitor to the top speed without it.',
      'The same law holds with the inhibitor in, with a different constant on the bottom.'
    ],
    check: judgeNumber({
      entry: 'km', want: ENZYME.KMblocked, tol: 0.04, none: 'Type the concentration of substrate.',
      cases: [
        [6, 'That is the enzyme on its own. Turn the inhibitor on and read the rates again.'],
        [16, 'That is the constant plus the concentration of the point. Take the concentration off.']
      ],
      other: 'With the inhibitor on, read the top speed in flood, then use one other point in the law.'
    }),
    reward: {
      log: `With the inhibitor, half speed needs $14\\,${MMOL}$.`,
      title: 'Outnumbered',
      body: 'A flood of substrate crowds the competitive inhibitor out, so the top speed is still 12.0. Short of a flood it takes 14 instead of 6.0 to fill half the sites.',
      math: {
        find: 'the concentration for half speed with the inhibitor in',
        key: V_KEY,
        steps: [
          { tex: 'V_{\\text{max}} = \\hl{12.0}', say: 'In flood the inhibited enzyme runs as fast as the free one.' },
          { tex: '\\hl{1.5} = \\frac{(12.0)(\\hl{2.0})}{K + \\hl{2.0}}', say: 'Use the point at a concentration of 2.0 with the inhibitor in.' },
          { tex: `K = \\frac{24.0}{1.5} - 2.0 = \\hl{14\\,${MMOL}}`, say: 'Solve for the constant, which is the concentration for half speed.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'A Steady Middle Settled',
  body: 'A reactive intermediate levels off where it is made as fast as it is used, and that one balance gives the rate law. The same balance on an enzyme gives a rate that levels off once every active site is full.'
};

export const SOLUTIONS = [
  [dial('hot', 't', 5), put('equal')],
  [dial('steps', 'step', 2), put('fwd', 'slot:made'), put('rev', 'slot:used1'), put('on', 'slot:used2')],
  [dial('tanks', 'tank', 3), typed('level', '3.33')],
  [put('slow')],
  [dial('limit', 'o2', 4), put('minus')],
  [dial('mix', 'mix', 3), put('half')],
  [dial('enz', 'S', 5), put('busy')],
  [dial('enz', 'S', 4), typed('km', '6.0')],
  [dial('enz', 'inh', 2), typed('km', '14')]
];

export const MISSES = [
  [dial('hot', 't', 5), put('gone')],
  [put('rev', 'slot:made'), put('fwd', 'slot:used1'), put('on', 'slot:used2')],
  [dial('tanks', 'tank', 3), typed('level', '5')],
  [],
  [dial('limit', 'o2', 2), put('zero')],
  [dial('mix', 'mix', 3), put('plain')],
  [dial('enz', 'S', 5), put('short')],
  [typed('km', '12')],
  [typed('km', '6')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { level: LEVEL, km: ENZYME.KM, blocked: ENZYME.KMblocked };
