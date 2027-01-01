/**
 * Unit 10 · Bench 7 — Redox in Depth (q7-agents), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, BRI-1).
 *
 * Oxidation numbers where the rules run out, balancing in base, and permanganate put to work. Nine stages:
 *   1  TYPED: an oxidation number counted from the drawing
 *   2  TYPED: an average that is not a whole number
 *   3  TYPED: balance in base
 *   4  chlorine in base                                              -> one element goes both ways
 *   5  PREDICT: where does each permanganate ion gain the most electrons?
 *   6  TYPED: permanganate in three solutions                        -> the product sets the electrons
 *   7  TYPED: standardize permanganate against oxalate
 *   8  TYPED: iron in an ore
 *   9  SEALED, TYPED: a back-titration
 *
 * Every number is `engine/celldata-agents.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { cellTable, oxCountFixture, oxMeanFixture, oxBaseFixture, oxBothFixture, oxReadyFixture, oxMediumFixture, oxBuretFixture, stmt } from '../../table/kits/cell.js';
import { CARBONS, oxOf, SULFURS, averageS, BASE_OH, PERM, ORE_PCT, BACK_PCT } from '../../engine/celldata-agents.js';
import { choiceShape, picked, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';
import { judgeCard, judgeNumber, put, dial, typed } from '../bench-checks.js';

const QUEST_KEY = 'unit10/q7-agents';
const GUESS = { acid: 'In acid', neutral: 'In neutral water', base: 'In strong base', same: 'The same in all three' };
const SPEAKER = 'Vess';
const MOLAR = '\\frac{\\text{mol}}{\\text{L}}';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bdisproportionation\b/i, introducedAt: 4 },
  { term: /\bstandardiz(?:e|ed|ing|ation)\b/i, introducedAt: 7 },
  { term: /\bback-titration\b/i, introducedAt: 9 }
];

export const BUILDS_ON = ['unit10/q1-halves'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => cellTable({ fixtures: [fixture] }, { w: TYPED_BOUNDS.w, h: TYPED_BOUNDS.h });
const choiceTable = (shape, fixture) => cellTable({ pieces: shape.pieces, zones: shape.zones, fixtures: [fixture] }, { w: CHOICE_BOUNDS.w, h: CHOICE_BOUNDS.h, recorder: CHOICE_BOUNDS.recorder });

const guess = choiceShape(stmt, Object.entries(GUESS), 'My prediction');
const both = choiceShape(stmt, [['both', 'Half of it is oxidized and half is reduced'], ['red', 'All of it is reduced'], ['ox', 'All of it is oxidized']]);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-count',
    title: 'Counting From the Drawing',
    briefing: {
      speaker: SPEAKER,
      body: 'An oxidation number can be counted from a drawing. Give both electrons of a bond to the atom that attracts them more, and split a bond between two alike atoms.'
    },
    prompt: 'What is the oxidation number of the ringed carbon in acetic acid?',
    entry: { id: 'ox', label: 'Oxidation number', unit: '' },
    widget,
    table: typedTable(oxCountFixture('carbon', TYPED_AT)),
    hints: [
      'Tap ethanol and ethanal, and see which dots are amber in each bond.',
      'Compare the electrons counted to the carbon with the four a free atom has.',
      'In acetic acid three bonds go to oxygen, so ask how many electrons the carbon still counts.'
    ],
    check: judgeNumber({
      entry: 'ox', want: oxOf(CARBONS[2]), tol: 0.001, none: 'Type the oxidation number.',
      cases: [
        [-3, 'The size is right. This carbon counts fewer electrons than a free atom has.'],
        [4, 'The bond to the other carbon is split evenly, so one electron stays with this carbon.'],
        [0, 'That is the average for both carbons. They are not alike.'],
        [1, 'That is ethanal. Acetic acid has one more bond to oxygen.']
      ],
      other: 'Count the electrons left to the carbon, bond by bond, and take that from 4.'
    }),
    reward: {
      log: 'Oxidation number: free-atom electrons less those counted to it.',
      title: 'One Electron Left',
      body: 'Oxygen counts the electrons of all three bonds, so this carbon keeps one of its four and stands at +3. From ethanol to acid it went from −1 to +3.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-average',
    title: 'A Number and a Half',
    briefing: {
      speaker: SPEAKER,
      body: 'When an ion holds several atoms of one element, the usual rules give only their average. Oxygen counts as −2 here, and the total must equal the charge.'
    },
    prompt: 'What is the average oxidation number of sulfur in $\\ce{S4O6^{2-}}$?',
    entry: { id: 'avg', label: 'Average for sulfur', unit: '' },
    widget,
    table: typedTable(oxMeanFixture('sulfur', TYPED_AT)),
    hints: [
      'Look at $\\ce{S2O3^{2-}}$ first, where the average is printed.',
      'Compare the total from the oxygen atoms with the charge on the ion.',
      'What the sulfur atoms must add up to is shared among all of them.'
    ],
    check: judgeNumber({
      entry: 'avg', want: averageS(SULFURS[1]), tol: 0.005, none: 'Type the average.',
      cases: [
        [3, 'That makes the ion neutral. Its charge is 2−.'],
        [10, 'That is all four sulfur atoms together.'],
        [3.5, 'The total must come to −2, so sulfur has less to make up than the oxygen takes.'],
        [2, 'That is $\\ce{S2O3^{2-}}$. Tap the other ion.']
      ],
      other: 'Write $4x + 6(-2) = -2$ and solve for $x$.'
    }),
    reward: {
      log: 'An average can be a fraction: $+2.5$ in $\\ce{S4O6^{2-}}$.',
      title: 'Nobody Has Two and a Half',
      body: 'No single sulfur is at +2.5: the two at the ends hold all the oxygen and the two in the middle hold none. The average is still the right number for counting electrons.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-base',
    title: 'Balanced in Base',
    briefing: {
      speaker: SPEAKER,
      body: 'Permanganate destroys the cyanide in plating waste, in base. Each half-reaction is balanced already, and electrons cannot be left over when they are added.',
      worked: {
        find: '$\\ce{OH-}$ left after adding $\\ce{ClO- + H2O + 2e- -> Cl- + 2OH-}$ and $\\ce{Al + 4OH- -> Al(OH)4- + 3e-}$',
        steps: [
          { tex: '\\hl{3} \\times 2e^- = \\hl{2} \\times 3e^-', say: 'Take the first three times and the second twice, so six electrons pass.' },
          { tex: '\\text{right: } 3 \\times 2 = \\hl{6}, \\quad \\text{left: } 2 \\times 4 = \\hl{8}', say: 'Count the hydroxide on each side.' },
          { tex: '8 - 6 = \\hl{2\\ \\ce{OH-}} \\text{ on the left}', say: 'Cancel what is on both sides.' }
        ]
      }
    },
    prompt: 'In the balanced equation for $\\ce{2MnO4-}$, how many $\\ce{OH-}$ are left on the right?',
    entry: { id: 'oh', label: '$\\ce{OH-}$ on the right', unit: '' },
    widget,
    table: typedTable(oxBaseFixture('halves', TYPED_AT)),
    hints: [
      'Tap the numbers on the right until the electrons taken and given agree.',
      'Compare the $\\ce{OH-}$ made in the first half with the $\\ce{OH-}$ used in the second.',
      'Anything that stands on both sides after adding is canceled, and only the difference is written.'
    ],
    check: judgeNumber({
      entry: 'oh', want: BASE_OH, tol: 0.001, none: 'Type the number of $\\ce{OH-}$.',
      cases: [
        [8, 'That is what the first half makes. The second half uses some of it up.'],
        [6, 'That is what the second half uses. The first half makes more.'],
        [14, 'The two are on opposite sides, so they cancel.'],
        [4, 'That is one permanganate alone, before the halves are added.']
      ],
      other: 'Take the first half twice and the second three times, then cancel the $\\ce{OH-}$ that is on both sides.'
    }),
    reward: {
      log: '$\\ce{2MnO4- + 3CN- + H2O -> 2MnO2 + 3OCN- + 2OH-}$',
      title: 'Six Electrons Across',
      body: 'Six electrons were taken and six given, and eight hydroxide ions were made and six used, so two are left. Charge checks it: five minus on each side.',
      math: {
        find: 'the $\\ce{OH-}$ left over',
        steps: [
          { tex: '\\hl{2} \\times 3e^- = \\hl{3} \\times 2e^-', say: 'Take the first half twice and the second three times, so six electrons pass.' },
          { tex: '\\text{right: } 2 \\times 4 = \\hl{8}, \\quad \\text{left: } 3 \\times 2 = \\hl{6}', say: 'Count the hydroxide on each side.' },
          { tex: '8 - 6 = \\hl{2\\ \\ce{OH-}} \\text{ on the right}', say: 'Cancel what is on both sides.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-both',
    title: 'Both Ways at Once',
    choice: both.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Chlorine is let into cold base to make bleach. Nothing else in the flask changes its oxidation number.'
    },
    prompt: 'What happens to the chlorine?',
    widget,
    table: choiceTable(both, oxBothFixture('bleach', CHOICE_AT)),
    hints: [
      'Tap "After" and follow each chlorine on the ladder.',
      'Compare the oxidation number of the chlorine before with the two after it.',
      'A rise in oxidation number is oxidation and a fall is reduction.'
    ],
    check: judgeCard({ right: 'both', wrong: {
      red: 'One chlorine ends at −1 and the other at +1. Only one of them went down.',
      ox: 'One chlorine ends at +1 and the other at −1. Only one of them went up.'
    } }),
    reward: {
      log: 'Disproportionation: one element is oxidized and reduced.',
      title: 'Its Own Oxidizing Agent',
      body: 'One chlorine took an electron from the other. A reaction in which one element goes both ways is a disproportionation, and it can happen only from a middle oxidation number.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-predict',
    title: 'Where Purple Takes the Most',
    choice: guess.choice,
    predict: true,
    leadIn: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Permanganate, $\\ce{MnO4-}$, is purple. When it is reduced, its oxygen atoms can leave as water, and that uses up $\\ce{H+}$.'
    },
    prompt: 'Predict: where does each permanganate ion gain the most electrons?',
    widget,
    table: choiceTable(guess, oxReadyFixture('ready', CHOICE_AT)),
    hints: [
      'Look at what the four oxygen atoms need in order to leave manganese.',
      'Compare how much of it each solution has to offer.',
      'The more oxygen manganese can lose, the lower its oxidation number can end.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked for permanganate.', title: 'Prediction Locked', body: 'Next, permanganate is reduced in all three solutions.' }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-medium',
    title: 'Purple to What?',
    briefing: {
      speaker: SPEAKER,
      body: 'Permanganate is reduced to a different product in acid, in neutral water and in strong base. A sample from the pool turned from purple to a brown solid.'
    },
    get prompt() {
      const g = recall(QUEST_KEY), ask = 'How many electrons did each permanganate ion gain in that sample?';
      return GUESS[g] ? `You predicted "${GUESS[g]}". ${ask}` : ask;
    },
    entry: { id: 'e', label: 'Electrons for each ion', unit: '' },
    widget,
    table: typedTable(oxMediumFixture('three', TYPED_AT)),
    hints: [
      'Tap the three solutions and find the one that leaves a brown solid.',
      'Compare the oxidation number of manganese in $\\ce{MnO4-}$ with its value in that product.',
      'Each electron gained lowers the oxidation number by one.'
    ],
    check: judgeNumber({
      entry: 'e', want: 3, tol: 0.001, none: 'Type the number of electrons.',
      cases: [
        [5, 'That is in acid, where the product is nearly colorless.'],
        [1, 'That is in strong base, where the product is green.'],
        [4, 'That is where manganese ends up. How far did it come down from +7?'],
        [7, 'That is where manganese starts. It did not go all the way to zero.']
      ],
      other: 'Find the oxidation number of manganese before and after, and count the steps down.'
    }),
    reward: {
      log: '$\\ce{MnO4-}$ gains 5 electrons in acid, 3 in neutral water, 1 in strong base.',
      title: 'The Color Tells the Count',
      body: 'Brown $\\ce{MnO2}$ holds manganese at +4, three steps below +7; in acid it falls five steps to $\\ce{Mn^{2+}}$. Dichromate, $\\ce{Cr2O7^{2-}}$, ends at $\\ce{Cr^{3+}}$ in acid, six electrons for each ion.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-standard',
    title: 'How Strong Is the Purple?',
    briefing: {
      speaker: SPEAKER,
      body: 'Permanganate slowly breaks down in its bottle, so its concentration must be measured before use. To standardize it, run it into a weighed amount of a pure solid until the pink stays.',
      worked: {
        find: 'the concentration if 0.1340 g of $\\ce{Na2C2O4}$ takes 16.00 mL',
        steps: [
          { tex: '\\frac{\\hl{0.1340}}{134.0} = 1.000 \\times 10^{-3}\\text{ mol of } \\ce{C2O4^{2-}}', say: 'Turn the mass into moles.' },
          { tex: '1.000 \\times 10^{-3} \\times \\frac{\\hl{2}}{\\hl{5}} = 4.000 \\times 10^{-4}\\text{ mol of } \\ce{MnO4-}', say: 'Two permanganate ions react with five oxalate ions.' },
          { tex: `\\frac{4.000 \\times 10^{-4}}{\\hl{0.01600}} = \\hl{0.02500\\,${MOLAR}}`, say: 'Divide by the volume run in, in liters.' }
        ]
      }
    },
    prompt: 'What is the concentration of the permanganate?',
    entry: { id: 'c', label: 'Concentration', unit: `$${MOLAR}$` },
    widget,
    table: typedTable(oxBuretFixture('burette', TYPED_AT, { run: 'oxalate' })),
    hints: [
      'Run the burette on until the pink stays, and read the volume.',
      'Compare the numbers in front of $\\ce{MnO4-}$ and $\\ce{C2O4^{2-}}$ in the equation.',
      'Go from grams to moles of one, to moles of the other, to moles in each liter.'
    ],
    check: judgeNumber({
      entry: 'c', want: PERM, tol: 0.01, none: 'Type the concentration.',
      cases: [
        [0.05, 'That takes one permanganate for each oxalate. Read the equation again.'],
        [0.125, 'The ratio is turned round: five oxalate ions react with two permanganate.'],
        [0.00002, 'The volume goes in liters.', 0.05]
      ],
      other: 'Find the moles of oxalate, take two fifths of it, and divide by the volume in liters.'
    }),
    reward: {
      log: 'The permanganate is $0.0200\\,\\frac{\\text{mol}}{\\text{L}}$.',
      title: 'It Marks Its Own End',
      body: 'While oxalate is left, each purple drop fades, so permanganate needs no indicator. The first drop that stays pink marks the end, and the solution is standardized.',
      math: {
        find: 'the concentration of the permanganate',
        steps: [
          { tex: '\\frac{\\hl{0.2680}}{134.0} = 2.000 \\times 10^{-3}\\text{ mol of } \\ce{C2O4^{2-}}', say: 'Moles of oxalate weighed out.' },
          { tex: '2.000 \\times 10^{-3} \\times \\frac{\\hl{2}}{\\hl{5}} = 8.000 \\times 10^{-4}\\text{ mol of } \\ce{MnO4-}', say: 'Use the numbers in the equation.' },
          { tex: `\\frac{8.000 \\times 10^{-4}}{\\hl{0.04000}} = \\hl{0.0200\\,${MOLAR}}`, say: 'Divide by the liters run in.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-iron',
    title: 'Iron in the Red Rock',
    briefing: {
      speaker: SPEAKER,
      body: 'A piece of ore is dissolved so that all its iron, 55.85 g for each mole, is $\\ce{Fe^{2+}}$. The permanganate you measured is run in until the pink stays.'
    },
    prompt: 'What percent of the ore is iron, by mass?',
    entry: { id: 'fe', label: 'Iron in the ore', unit: '%' },
    widget,
    table: typedTable(oxBuretFixture('burette', TYPED_AT, { run: 'ore' })),
    hints: [
      'Run the burette on until the pink stays, and read the volume.',
      'Compare how many iron ions react with each permanganate ion.',
      'The moles of iron give a mass, and that mass is part of the ore weighed out.'
    ],
    check: judgeNumber({
      entry: 'fe', want: ORE_PCT, tol: 0.012, none: 'Type the percent of iron.',
      cases: [
        [ORE_PCT / 5, 'That takes one iron for each permanganate. Read the equation again.', 0.03],
        [ORE_PCT / 25, 'The ratio is turned round: each permanganate takes five electrons, one from each iron.', 0.03],
        [ORE_PCT / 100, 'The size is right as a fraction. The entry is a percent.', 0.03]
      ],
      other: 'Find the moles of permanganate, multiply by five for iron, turn that into grams, and divide by the mass of ore.'
    }),
    reward: {
      log: 'The ore is 19.9% iron.',
      title: 'Five for One',
      body: 'Each permanganate ion took one electron from each of five iron ions. That made $2.50 \\times 10^{-3}$ mol of iron, 0.140 g of the 0.700 g.',
      math: {
        find: 'the percent of iron in the ore',
        steps: [
          { tex: '(0.0200)(\\hl{0.02500}) = 5.00 \\times 10^{-4}\\text{ mol of } \\ce{MnO4-}', say: 'Concentration times volume in liters.' },
          { tex: '5.00 \\times 10^{-4} \\times \\hl{5} = 2.50 \\times 10^{-3}\\text{ mol of } \\ce{Fe}', say: 'Five iron ions for each permanganate.' },
          { tex: '(2.50 \\times 10^{-3})(\\hl{55.85}) = 0.1396\\text{ g}', say: 'Turn moles into grams.' },
          { tex: '\\frac{0.1396}{\\hl{0.700}} \\times 100 = \\hl{19.9\\%}', say: 'Divide by the mass of the ore.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-back',
    title: 'What Was Left Over',
    briefing: {
      speaker: SPEAKER,
      body: 'A black ore holds $\\ce{MnO2}$, 86.94 g for each mole, too slow to titrate directly. It was given more $\\ce{Fe^{2+}}$ than it could use, and permanganate finds how much is left.'
    },
    prompt: 'What percent of the black ore is $\\ce{MnO2}$, by mass?',
    entry: { id: 'mn', label: '$\\ce{MnO2}$ in the ore', unit: '%' },
    widget,
    table: typedTable(oxBuretFixture('burette', TYPED_AT, { run: 'back' })),
    hints: [
      'Work out the moles of $\\ce{Fe^{2+}}$ added, then run the burette to its end.',
      'Compare the iron added with the iron the permanganate found at the end.',
      'The iron that is missing from the flask is the iron the ore used, two for each $\\ce{MnO2}$.'
    ],
    check: judgeNumber({
      entry: 'mn', want: BACK_PCT, tol: 0.012, none: 'Type the percent of $\\ce{MnO2}$.',
      cases: [
        [BACK_PCT * 2, 'Each $\\ce{MnO2}$ takes two electrons, so it uses two iron ions.', 0.02],
        [43.47, 'That uses the iron left over. The ore took the rest.', 0.02],
        [(5 - 0.4) / 2 * 86.94 / 200 * 100, 'Each permanganate in the burette takes five iron ions, not one.', 0.02],
        [5 / 2 * 86.94 / 200 * 100, 'That takes all the iron as used by the ore. Some was still there at the end.', 0.02]
      ],
      other: 'Take the iron left over, which is five times the permanganate, from the iron added. Half of the difference is moles of $\\ce{MnO2}$.'
    }),
    reward: {
      log: 'Back-titration: the ore is 65.2% $\\ce{MnO2}$.',
      title: 'Measured by What Is Missing',
      body: 'Five millimoles of iron went in and two were left, so the ore used three. Measuring an excess to find what reacted is a back-titration.',
      math: {
        find: 'the percent of $\\ce{MnO2}$',
        steps: [
          { tex: '(\\hl{0.100})(\\hl{50.00}) = 5.00\\text{ mmol of } \\ce{Fe^{2+}}\\text{ in}', say: 'Concentration times milliliters gives millimoles.' },
          { tex: '(0.0200)(\\hl{20.00}) \\times 5 = 2.00\\text{ mmol left}', say: 'Each permanganate took five iron ions.' },
          { tex: '\\frac{5.00 - 2.00}{\\hl{2}} = 1.50\\text{ mmol of } \\ce{MnO2}', say: 'Each $\\ce{MnO2}$ used two.' },
          { tex: '\\frac{(1.50 \\times 10^{-3})(86.94)}{\\hl{0.200}} \\times 100 = \\hl{65.2\\%}', say: 'Turn it into grams and divide by the mass of ore.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'Redox in Depth Settled',
  body: 'An oxidation number is a count of electrons, whether it comes from a drawing, an average or a formula. Once you know how many electrons an ion takes in its solution, a burette of it will measure anything that gives them up.'
};

export const SOLUTIONS = [
  [dial('carbon', 'mol', 3), typed('ox', '3')],
  [dial('sulfur', 'ion', 2), typed('avg', '2.5')],
  [dial('halves', 'a', 2), dial('halves', 'b', 3), typed('oh', '2')],
  [dial('bleach', 'go', 2), put('both')],
  [put('acid')],
  [dial('three', 'm', 2), typed('e', '3')],
  [dial('burette', 'mL', 4), typed('c', '0.0200')],
  [dial('burette', 'mL', 4), typed('fe', '19.9')],
  [dial('burette', 'mL', 4), typed('mn', '65.2')]
];

export const MISSES = [
  [typed('ox', '0')],
  [typed('avg', '3')],
  [typed('oh', '8')],
  [put('red')],
  [],
  [typed('e', '5')],
  [dial('burette', 'mL', 4), typed('c', '0.05')],
  [dial('burette', 'mL', 4), typed('fe', '3.99')],
  [dial('burette', 'mL', 4), typed('mn', '130')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { carbon: oxOf(CARBONS[2]), sulfur: averageS(SULFURS[1]), hydroxide: BASE_OH, permanganate: PERM, iron: ORE_PCT, manganese: BACK_PCT };
