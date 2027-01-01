/**
 * Unit 10 · Bench 8 — Which Ion Goes First (q8-compete), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, BRI-2).
 *
 * What competes at an electrode, and what real cells are made of. Nine stages:
 *   1  PREDICT: which metal coats the cathode first?
 *   2  three ions at one cathode                                     -> the highest reduction potential goes first
 *   3  TYPED: the potential where the second ion starts
 *   4  a metal that never comes out of water                         -> water takes the electrons first
 *   5  TYPED: charge that made no product
 *   6  a car battery                                                 -> its acid is one of the reactants
 *   7  a dry cell and an alkaline cell                               -> nothing dissolved in the overall reaction
 *   8  TYPED: a fuel cell's greatest voltage, from its free energy
 *   9  SEALED: which light cell can split water?
 *
 * Every number is `engine/celldata-power.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { cellTable, cathodeReadyFixture, oneCathodeFixture, leftoverFixture, inWaterFixture, coatingFixture, leadFixture, twoCansFixture, fuelsFixture, lightCellFixture, stmt } from '../../table/kits/cell.js';
import { CU_START, YIELD_PCT, PASSED, USED, FUELS, fuelV } from '../../engine/celldata-power.js';
import { choiceShape, picked, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';
import { judgeCard, judgeNumber, put, dial, typed } from '../bench-checks.js';

const QUEST_KEY = 'unit10/q8-compete';
const GUESS = { ag: 'Silver', cu: 'Copper', zn: 'Zinc', all: 'All three together' };
const SPEAKER = 'Vess';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bcurrent efficiency\b/i, introducedAt: 5 },
  { term: /\bfuel cell\b/i, introducedAt: 8 },
  { term: /\bband gap\b/i, introducedAt: 9 }
];

export const BUILDS_ON = ['unit10/q6-electrolysis', 'unit10/q5-load'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => cellTable({ fixtures: [fixture] }, { w: TYPED_BOUNDS.w, h: TYPED_BOUNDS.h });
const choiceTable = (shape, fixture) => cellTable({ pieces: shape.pieces, zones: shape.zones, fixtures: [fixture] }, { w: CHOICE_BOUNDS.w, h: CHOICE_BOUNDS.h, recorder: CHOICE_BOUNDS.recorder });

const guess = choiceShape(stmt, Object.entries(GUESS), 'My prediction');
const order = choiceShape(stmt, [['pot', 'Its reduction potential'], ['charge', 'Its charge'], ['mass', 'Its mass']]);
const comes = choiceShape(stmt, [['h2', 'Hydrogen'], ['al', 'Aluminum'], ['o2', 'Oxygen']]);
const acid = choiceShape(stmt, [['used', 'The reaction uses up sulfuric acid'], ['lead', 'Lead dissolves into the liquid'], ['water', 'Water leaves the battery']]);
const holds = choiceShape(stmt, [['solid', 'Everything in its overall reaction is a solid'], ['zinc', 'It holds more zinc'], ['start', 'It starts at a higher voltage']]);
const splits = choiceShape(stmt, [['A', 'Cell A'], ['B', 'Cell B'], ['C', 'Cell C'], ['none', 'None of them']]);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'One Cathode, Three Metals',
    choice: guess.choice,
    predict: true,
    leadIn: true,
    briefing: {
      speaker: SPEAKER,
      body: 'One bath holds $\\ce{Ag+}$, $\\ce{Cu^{2+}}$ and $\\ce{Zn^{2+}}$ at the same concentration. A supply slowly makes the cathode more negative.'
    },
    prompt: 'Predict: which metal coats the cathode first?',
    widget,
    table: choiceTable(guess, cathodeReadyFixture('ready', CHOICE_AT)),
    hints: [
      'Think of where these three metals stand in the activity series.',
      'Compare how readily each ion takes electrons from another metal.',
      'The ion that takes electrons most readily needs the least voltage from the supply.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked for the mixed bath.', title: 'Prediction Locked', body: 'Next, the supply is turned up and the cathode is watched.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-first',
    title: 'Three Ions Waiting',
    choice: order.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'One bath holds silver, copper and zinc ions at the same concentration. As the supply is turned up, the cathode becomes more negative and the metals coat it one after another.'
    },
    get prompt() {
      const g = recall(QUEST_KEY), ask = 'What decides which ion is reduced first?';
      return GUESS[g] ? `You predicted "${GUESS[g]}". ${ask}` : ask;
    },
    widget,
    table: choiceTable(order, oneCathodeFixture('bath', CHOICE_AT)),
    hints: [
      'Tap the four settings and note the order in which the metals appear.',
      'Compare that order with each column of the table in turn.',
      'The right column has to explain why copper and zinc come at different settings too.'
    ],
    check: judgeCard({ right: 'pot', wrong: {
      charge: 'Copper and zinc ions both carry 2+, yet copper came long before zinc.',
      mass: 'Zinc is a little heavier than copper, yet copper came first.'
    } }),
    reward: {
      log: 'At a cathode, the highest reduction potential goes first.',
      title: 'In Order of Potential',
      body: 'Silver at +0.80 V needs the least from the supply, then copper, then zinc. Hold the cathode between two of them and one metal comes out while the other stays in solution.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-second',
    title: 'When Copper Joins In',
    briefing: {
      speaker: SPEAKER,
      body: 'As silver runs out, its potential slides down, as the Nernst equation says. Copper starts as soon as the cathode reaches copper\'s own potential, which also depends on its concentration.',
      worked: {
        find: 'the potential where nickel starts: $E^{\\circ} = -0.26$ V, $[\\ce{Ni^{2+}}] = 0.010\\,\\frac{\\text{mol}}{\\text{L}}$',
        steps: [
          { tex: 'E = E^{\\circ} - \\frac{0.0592}{n}\\log\\frac{1}{[\\ce{M^{2+}}]}', say: 'The Nernst equation for an ion turning to metal, at 25 °C.' },
          { tex: 'E = -0.26 - \\frac{0.0592}{\\hl{2}}\\log\\frac{1}{\\hl{0.010}}', say: 'Two electrons for each ion, and the metal itself does not appear.' },
          { tex: 'E = -0.26 - 0.06 = \\hl{-0.32\\text{ V}}', say: 'A thinner solution needs a more negative cathode.' }
        ]
      }
    },
    prompt: 'At what cathode potential does copper start to come out?',
    entry: { id: 'E', label: 'Cathode potential', unit: 'V' },
    widget,
    table: typedTable(leftoverFixture('left', TYPED_AT)),
    hints: [
      'Find copper\'s standard potential and its concentration.',
      'Compare the concentration here with the one a standard potential is given for.',
      'With fewer ions to reduce, copper needs a cathode that is slightly less positive.'
    ],
    check: judgeNumber({
      entry: 'E', want: CU_START, tol: 0.012, none: 'Type the potential.',
      cases: [
        [0.34, 'That is for $1\\,\\frac{\\text{mol}}{\\text{L}}$. This bath holds a tenth of that.', 0.005],
        [0.28, 'Each copper ion takes two electrons.', 0.01],
        [0.37, 'The solution is more dilute than standard, so the potential drops.', 0.01],
        [0.80, 'That is where silver starts.']
      ],
      other: 'Use $E = 0.34 - \\frac{0.0592}{2}\\log\\frac{1}{0.10}$.'
    }),
    reward: {
      log: 'Copper starts at +0.31 V, with almost no silver left.',
      title: 'A Clean Split',
      body: 'Follow the silver line down to 0.31 V: only about $5 \\times 10^{-9}\\,\\frac{\\text{mol}}{\\text{L}}$ of silver is left. A wide gap in potential separates two metals almost completely.',
      math: {
        find: 'the potential where copper starts',
        steps: [
          { tex: 'E = 0.34 - \\frac{0.0592}{\\hl{2}}\\log\\frac{1}{\\hl{0.10}}', say: 'Two electrons for each copper ion, at a tenth of the standard concentration.' },
          { tex: '\\log\\frac{1}{0.10} = \\hl{1}', say: 'One over a tenth is ten.' },
          { tex: 'E = 0.34 - 0.03 = \\hl{0.31\\text{ V}}', say: 'The potential drops by 0.03 V.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-water',
    title: 'The Water Is Waiting Too',
    choice: comes.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Water can take electrons at a cathode as well, and it is always there. Three of these solutions have been run, and the fourth has not.'
    },
    prompt: 'What will come off the cathode in the $\\ce{Al2(SO4)3}$ solution?',
    widget,
    table: choiceTable(comes, inWaterFixture('four', CHOICE_AT)),
    hints: [
      'Tap the three solutions that were run and read what came off.',
      'Compare the potential of the metal ion with the potential of water in each one.',
      'The one with the higher potential takes the electrons.'
    ],
    check: judgeCard({ right: 'h2', wrong: {
      al: 'Aluminum needs −1.66 V. Water takes the electrons at −0.41 V, long before that.',
      o2: 'Oxygen forms where electrons are given up, at the anode. This is the cathode.'
    } }),
    reward: {
      log: 'Below water\'s potential, a metal cannot be plated from water.',
      title: 'Beaten by Water',
      body: 'Magnesium and aluminum ions sit far below water, so hydrogen comes off. That is why aluminum is made from a melted salt with no water in it.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-efficiency',
    title: 'Electrons That Went Elsewhere',
    briefing: {
      speaker: SPEAKER,
      body: 'Current efficiency is the share of the electrons that made the product you wanted. Here some of them made hydrogen gas.'
    },
    prompt: 'What percent of the electrons made copper?',
    entry: { id: 'eff', label: 'Current efficiency', unit: '%' },
    widget,
    table: typedTable(coatingFixture('coat', TYPED_AT)),
    hints: [
      'Use the current and the time for one count, and the mass of copper for another.',
      'Compare the moles of electrons that passed with the moles that the copper needed.',
      'Each copper atom took two electrons out of all those that arrived.'
    ],
    check: judgeNumber({
      entry: 'eff', want: YIELD_PCT, tol: 0.012, none: 'Type the percent.',
      cases: [
        [YIELD_PCT / 2, 'Each copper ion takes two electrons.', 0.02],
        [100 * PASSED / USED, 'That is turned over. More electrons passed than the copper needed.', 0.02],
        [YIELD_PCT / 100, 'The size is right as a fraction. The entry is a percent.', 0.02],
        [25, 'That is the share that made gas.', 0.02]
      ],
      other: 'Find moles of electrons from $\\frac{It}{F}$ and from twice the moles of copper, then divide the second by the first.'
    }),
    reward: {
      log: 'Current efficiency: electrons in the product over electrons passed.',
      title: 'Three Out of Four',
      body: 'Of 0.0400 mol of electrons, 0.0300 mol went into copper, a current efficiency of $75\\%$. The other quarter reduced water, which is the gas seen on the plate.',
      math: {
        find: 'the current efficiency',
        steps: [
          { tex: '\\frac{It}{F} = \\frac{(\\hl{2.00})(\\hl{1930})}{96\\,485} = 0.0400\\text{ mol}', say: 'The electrons that passed.' },
          { tex: '\\frac{\\hl{0.953}}{63.55} \\times \\hl{2} = 0.0300\\text{ mol}', say: 'The electrons that the copper took, two for each atom.' },
          { tex: '\\frac{0.0300}{0.0400} \\times 100 = \\hl{75\\%}', say: 'Divide one by the other.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-lead',
    title: 'Reading a Battery by Weight',
    choice: acid.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'A car battery holds six of these cells. A mechanic can tell how much charge is left by the density of the liquid, without a voltmeter.'
    },
    prompt: 'Why does the liquid get less dense as the battery runs down?',
    widget,
    table: choiceTable(acid, leadFixture('car', CHOICE_AT)),
    hints: [
      'Tap the three states and watch what is dissolved in the liquid.',
      'Compare the density of a flat battery with the density of water.',
      'Read the equation and find which substance on the left is in the liquid.'
    ],
    check: judgeCard({ right: 'used', wrong: {
      lead: 'The lead ends up as white solid on both plates. Dissolved lead would also make the liquid denser.',
      water: 'The equation makes water. Losing water would leave the acid stronger and denser.'
    } }),
    reward: {
      log: 'Lead–acid: both plates turn to $\\ce{PbSO4}$ and the acid is used up.',
      title: 'The Acid Is a Reactant',
      body: 'Sulfate leaves the liquid to coat both plates, and water takes its place. Charging runs the reaction backward and brings the acid back.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-cans',
    title: 'Two Kinds of Can',
    choice: holds.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Both cans run on zinc and manganese dioxide, with 3.0 g of zinc in each. The dry cell has an ammonium salt paste inside, and the alkaline cell has $\\ce{KOH}$.'
    },
    prompt: 'Why does the alkaline cell hold its voltage better?',
    widget,
    table: choiceTable(holds, twoCansFixture('cans', CHOICE_AT)),
    hints: [
      'Tap through the hours and watch the two voltages.',
      'Compare the state symbols in the two equations.',
      'In the Nernst equation, only what is dissolved or gaseous can change $Q$.'
    ],
    check: judgeCard({ right: 'solid', wrong: {
      zinc: 'Both hold 3.0 g of zinc.',
      start: 'Both start at 1.52 V. The difference comes later.'
    } }),
    reward: {
      log: 'With only solids in the overall reaction, $Q$ stays at 1.',
      title: 'Nothing to Build Up',
      body: 'In the dry cell, zinc ions and ammonia pile up, $Q$ grows and the voltage slides. The alkaline cell uses hydroxide on one side and gives it back on the other, so nothing dissolved changes.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-fuel',
    title: 'Electricity From Gas',
    briefing: {
      speaker: SPEAKER,
      body: 'A fuel cell burns nothing. Fuel gives up electrons on one side and oxygen takes them on the other, and the greatest voltage follows from $\\Delta G = -nFE$.'
    },
    prompt: 'What is the greatest voltage of a cell that runs on methane?',
    entry: { id: 'V', label: 'Greatest voltage', unit: 'V' },
    widget,
    table: typedTable(fuelsFixture('fuel', TYPED_AT)),
    hints: [
      'Look at hydrogen first, where the answer is printed.',
      'Compare the oxidation number of carbon in $\\ce{CH4}$ and in $\\ce{CO2}$.',
      'More free energy does not mean more volts if it is shared among more electrons.'
    ],
    check: judgeNumber({
      entry: 'V', want: fuelV(FUELS[1]), tol: 0.012, none: 'Type the voltage.',
      cases: [
        [4.24, 'That uses two electrons. Carbon gives up more than that here.', 0.02],
        [2.12, 'Carbon goes from −4 to +4, not from 0 to +4.', 0.02],
        [1.23, 'That is hydrogen. Tap $\\ce{CH4}$.', 0.01],
        [1.06 / 1000, 'The free energy is in kilojoules and a volt is a joule for each coulomb.', 0.02]
      ],
      other: 'Count the electrons one methane gives up, then use $E = \\frac{-\\Delta G}{nF}$ with $\\Delta G$ in joules.'
    }),
    reward: {
      log: '$E = \\frac{-\\Delta G}{nF}$: 1.23 V for hydrogen, 1.06 V for methane.',
      title: 'Shared Among Eight',
      body: 'A methane fuel cell gives over three times the free energy of a hydrogen one, but shares it among eight electrons and not two. Volts are energy for each unit of charge.',
      math: {
        find: 'the greatest voltage with methane',
        steps: [
          { tex: '\\ce{C}: \\ -4 \\rightarrow +4, \\quad n = \\hl{8}', say: 'Each carbon gives up eight electrons.' },
          { tex: 'E = \\frac{-\\Delta G}{nF} = \\frac{\\hl{818\\,000}}{(\\hl{8})(96\\,485)}', say: 'Free energy in joules, over the charge that passes.' },
          { tex: 'E = \\hl{1.06\\text{ V}}', say: 'Joules for each coulomb are volts.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-light',
    title: 'A Lamp for a Battery',
    choice: splits.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'In a light cell, a photon drives an electron across the material\'s band gap, and the cell drives current at a voltage. A panel in the marsh gets green light through the leaves.'
    },
    prompt: 'Which cell, on its own, could split water into hydrogen and oxygen there?',
    widget,
    table: choiceTable(splits, lightCellFixture('lamps', CHOICE_AT)),
    hints: [
      'Shine the green lamp and read all three cells.',
      'Compare those readings with the voltage a hydrogen fuel cell can give.',
      'Splitting water is that fuel cell run backward, so it needs at least as many volts.'
    ],
    check: judgeCard({ right: 'B', none: 'Choose a cell.', wrong: {
      A: 'It runs, but at 0.6 V. A hydrogen fuel cell gives up to 1.23 V, and running it backward takes at least that.',
      C: 'It gives plenty of volts in ultraviolet light and nothing in green. Its photons have to be more energetic.',
      none: 'Read cell B under the green lamp and compare it with 1.23 V.'
    } }),
    reward: {
      log: 'A light cell needs photons above its band gap, and enough volts for the job.',
      title: 'Enough of Both',
      body: 'A small band gap runs on any color but gives too few volts, and a large one works only in ultraviolet. Cell B gives 1.4 V in green light, above the 1.23 V that water needs.'
    }
  }
];

export const DEBRIEF = {
  title: 'Which Ion Goes First Settled',
  body: 'At a cathode the highest potential goes first, water included, and some of the current can go to waste. A battery, a fuel cell and a light cell all follow the same rule: volts are energy for each unit of charge.'
};

export const SOLUTIONS = [
  [put('ag')],
  [dial('bath', 'V', 2), dial('bath', 'V', 3), dial('bath', 'V', 4), put('pot')],
  [typed('E', '0.31')],
  [dial('four', 's', 3), dial('four', 's', 4), put('h2')],
  [typed('eff', '75')],
  [dial('car', 's', 3), put('used')],
  [dial('cans', 'h', 4), put('solid')],
  [dial('fuel', 'u', 2), typed('V', '1.06')],
  [dial('lamps', 'lamp', 2), put('B')]
];

export const MISSES = [
  [],
  [put('mass')],
  [typed('E', '0.34')],
  [put('al')],
  [typed('eff', '37.5')],
  [put('lead')],
  [put('zinc')],
  [dial('fuel', 'u', 2), typed('V', '4.24')],
  [dial('lamps', 'lamp', 2), put('A')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { copper: CU_START, efficiency: YIELD_PCT, methane: fuelV(FUELS[1]) };
