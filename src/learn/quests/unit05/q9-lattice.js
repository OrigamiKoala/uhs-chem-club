/**
 * Unit 5 · Bench 9 — Building a Crystal (q9-lattice), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, EMB-2).
 *
 * Hess's law on ions: how much a crystal is worth, and what water pays to take it apart. Nine stages:
 *   1  TYPED: a metal and a gas into ions, one step at a time
 *   2  TYPED: close the cycle for the lattice energy
 *   3  TYPED: a missing electron affinity
 *   4  PREDICT: which chloride gives out the most energy when it forms?
 *   5  why magnesium makes a chloride with two                       -> the crystal more than pays for the second electron
 *   6  TYPED: all the way to atoms                                   -> an average bond energy
 *   7  TYPED: heat of solution, from the crystal and from the water
 *   8  a salt that lowers entropy as it dissolves                    -> water held still round a small 2+ ion
 *   9  SEALED: what keeps oil out of water?
 *
 * Every number is `engine/thermodata-cycle.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { heatTable, stairFixture, mgGasFixture, whichFixture, atomsFixture, dissolveFixture, orderFixture, oilFixture, stmt } from '../../table/kits/heat.js';
import { NACL_IONS, NACL_LATTICE, KBR_EA, CH_BOND, METHANE_APART, DISSOLVE, solutionH, OIL_G } from '../../engine/thermodata-cycle.js';
import { choiceShape, picked, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';
import { judgeCard, judgeNumber, put, dial, typed } from '../bench-checks.js';

const QUEST_KEY = 'unit05/q9-lattice';
const GUESS = { one: '$\\ce{MgCl}$', two: '$\\ce{MgCl2}$', three: '$\\ce{MgCl3}$' };
const SPEAKER = 'Vess';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\belectron affinity\b/i, introducedAt: 1 },
  { term: /\blattice energy\b/i, introducedAt: 2 },
  { term: /\bheat of solution\b/i, introducedAt: 7 },
  { term: /\bhydrophobic effect\b/i, introducedAt: 9 }
];

export const BUILDS_ON = ['unit05/q5-hess', 'unit03/q2-lattice', 'unit02/q8-trends'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => heatTable({ fixtures: [fixture] }, { w: TYPED_BOUNDS.w, h: TYPED_BOUNDS.h });
const choiceTable = (shape, fixture) => heatTable({ pieces: shape.pieces, zones: shape.zones, fixtures: [fixture] }, { w: CHOICE_BOUNDS.w, h: CHOICE_BOUNDS.h, recorder: CHOICE_BOUNDS.recorder });

const guess = choiceShape(stmt, Object.entries(GUESS), 'My prediction');
const two = choiceShape(stmt, [['crystal', 'Its crystal gives back more than the extra electron costs'], ['easy', 'The second electron comes off more easily than the first'], ['gain', 'Chlorine gives out enough energy by gaining electrons']]);
const lower = choiceShape(stmt, [['held', 'The metal ion holds water still around it'], ['fewer', 'It puts fewer particles in the water'], ['solid', 'Its crystal was more disordered']]);
const oil = choiceShape(stmt, [['order', 'The order it puts on the water around it'], ['heat', 'The heat it costs to break the water apart'], ['both', 'Both the heat and the order']]);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-ions',
    title: 'Up the Stairs',
    briefing: {
      speaker: SPEAKER,
      body: 'Sodium metal and chlorine gas are turned into separate ions one step at a time. The last step is the electron affinity of chlorine, the energy change when a gas atom gains an electron.'
    },
    prompt: 'What is the energy change for all four steps together?',
    entry: { id: 'sum', label: 'All four steps', unit: 'kJ' },
    widget,
    table: typedTable(stairFixture('stairs', TYPED_AT)),
    hints: [
      'Tap through the steps and read the figure beside each arrow.',
      'Compare the arrows that go up with the one that goes down.',
      'The overall change is the height of the last level above the first.'
    ],
    check: judgeNumber({
      entry: 'sum', want: NACL_IONS, tol: 0.004, none: 'Type the energy change.',
      cases: [
        [725, 'That leaves out the last step.'],
        [1074, 'The last arrow points down, so that energy is given out.'],
        [-376, 'The size is right. Is the last level above the first or below it?']
      ],
      other: 'Add the four figures, with the one that points down as a negative.'
    }),
    reward: {
      log: 'Gas ions of sodium and chlorine stand 376 kJ above the elements.',
      title: 'Ions Are Uphill',
      body: 'Three steps cost 725 kJ, and the electron affinity of chlorine gave back only 349 kJ. Taking an electron from sodium costs more than that, so separate ions are not why salt forms.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-close',
    title: 'Down to the Crystal',
    briefing: {
      speaker: SPEAKER,
      body: 'Sodium and chlorine can also go straight to the solid, and that change has been measured. The lattice energy is the change when separate gas ions come together as the solid.',
      worked: {
        find: 'the lattice energy when the ions stand at $+300$ kJ and $\\Delta H_f = -450$ kJ',
        steps: [
          { tex: '\\Delta H_f = (\\text{to the ions}) + (\\text{lattice energy})', say: 'Two routes from the elements to the solid must give the same change.' },
          { tex: '\\hl{-450} = \\hl{+300} + x', say: 'Put in what is known.' },
          { tex: 'x = -450 - 300 = \\hl{-750\\text{ kJ}}', say: 'The drop starts above zero and ends below it, so it is longer than either.' }
        ]
      }
    },
    prompt: 'What is the lattice energy of $\\ce{NaCl}$?',
    entry: { id: 'lat', label: 'Lattice energy', unit: 'kJ' },
    widget,
    table: typedTable(stairFixture('cycle', TYPED_AT, { set: 'close', title: 'Two routes to the same solid' })),
    hints: [
      'Find the two routes that start at the elements and end at the solid.',
      'Compare where the unknown arrow starts with where it ends.',
      'Both routes must add up to the same number.'
    ],
    check: judgeNumber({
      entry: 'lat', want: NACL_LATTICE, tol: 0.004, none: 'Type the lattice energy with its sign.',
      cases: [
        [-35, 'That adds the two. The arrow starts 376 above zero and ends 411 below it.'],
        [787, 'The size is right. The arrow points down.'],
        [-411, 'That is the straight route. The unknown arrow starts higher up.']
      ],
      other: 'Write the stairs plus the unknown arrow equal to the straight route, and solve.'
    }),
    reward: {
      log: 'Lattice energy of $\\ce{NaCl}$: $-787$ kJ.',
      title: 'Where the Energy Comes From',
      body: 'The ions give out 787 kJ as they close up into a crystal, which is the lattice energy. That pays for the whole climb and leaves 411 kJ over.',
      math: {
        find: 'the lattice energy of $\\ce{NaCl}$',
        steps: [
          { tex: '\\Delta H_f = (\\text{to the ions}) + (\\text{lattice energy})', say: 'Both routes run from the elements to the solid.' },
          { tex: '\\hl{-411} = \\hl{+376} + x', say: 'Put in the two known figures.' },
          { tex: 'x = -411 - 376 = \\hl{-787\\text{ kJ}}', say: 'Solve for the unknown drop.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-gap',
    title: 'The Missing Step',
    briefing: {
      speaker: SPEAKER,
      body: 'Electron affinity is hard to measure directly. Here every other step for potassium bromide is known, and so is the lattice energy.'
    },
    prompt: 'What is the electron affinity of bromine?',
    entry: { id: 'ea', label: 'Electron affinity', unit: 'kJ' },
    widget,
    table: typedTable(stairFixture('gap', TYPED_AT, { set: 'gap', title: 'Potassium bromide' })),
    hints: [
      'Read every arrow on the stairs and the straight route to the solid.',
      'Compare the sum of the known steps with the straight route.',
      'Whatever the known steps leave over belongs to the one that is missing.'
    ],
    check: judgeNumber({
      entry: 'ea', want: KBR_EA, tol: 0.006, none: 'Type the electron affinity with its sign.',
      cases: [
        [325, 'The size is right. The arrow on the stairs points down.'],
        [-394 - 620 + 0, 'The crystal\'s −689 is one of the known steps too.'],
        [-1703, 'The −689 step goes down. Taking it away on the other side makes it positive.'],
        [463, 'Start from the straight route, −394, not +394.']
      ],
      other: 'Write $-394 = 89 + 112 + 419 + x - 689$ and solve for $x$.'
    }),
    reward: {
      log: 'Electron affinity of bromine: $-325$ kJ.',
      title: 'Found by Subtraction',
      body: 'Every other step had been measured, so the closed cycle left only one value the missing one could have.',
      math: {
        find: 'the missing step',
        steps: [
          { tex: '-394 = 89 + 112 + 419 + \\hl{x} - 689', say: 'The straight route equals the sum of the stairs.' },
          { tex: '-394 = \\hl{-69} + x', say: 'Add up the known steps.' },
          { tex: 'x = -394 + 69 = \\hl{-325\\text{ kJ}}', say: 'Solve for the electron affinity.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-predict',
    title: 'Three Possible Chlorides',
    choice: guess.choice,
    predict: true,
    leadIn: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Each electron taken from magnesium costs more energy than the one before. An ion with more charge also packs into a crystal that gives more energy back.'
    },
    prompt: 'Predict: which chloride gives out the most energy when it forms?',
    widget,
    table: choiceTable(guess, mgGasFixture('ready', CHOICE_AT)),
    hints: [
      'Look at which shell each electron of magnesium comes from.',
      'Compare what one more electron costs with what a stronger crystal gives back.',
      'Watch for the electron that costs far more than the others, because a crystal can only give back so much.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked for the three chlorides.', title: 'Prediction Locked', body: 'Next, the energy taken and given by each of the three.' }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-which',
    title: 'Why Two and Not One',
    choice: two.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Magnesium could give up one electron, two or three. The bars add up what each chloride would take and give.'
    },
    get prompt() {
      const g = recall(QUEST_KEY), ask = 'Why does magnesium form $\\ce{MgCl2}$ and not $\\ce{MgCl}$?';
      return GUESS[g] ? `You predicted "${GUESS[g]}". ${ask}` : ask;
    },
    widget,
    table: choiceTable(two, whichFixture('which', CHOICE_AT)),
    hints: [
      'Tap each formula and read its five bars.',
      'Compare how much the "electrons off" bar grows from one formula to the next with how much the "crystal" bar grows.',
      'The formula that forms is the one whose total lies lowest.'
    ],
    check: judgeCard({ right: 'crystal', wrong: {
      easy: 'Taking off one electron costs 738 kJ and taking off two costs 2189, so the second costs 1451.',
      gain: 'The second chlorine gives out 349 kJ. The second electron costs 1451.'
    } }),
    reward: {
      log: 'The lowest total wins: $\\ce{MgCl2}$ at $-643$ kJ.',
      title: 'Paid Back by the Crystal',
      body: 'The second electron cost 1451 kJ more, but a crystal of $\\ce{Mg^{2+}}$ gave back 1773 kJ more. The third comes from an inner shell at 7733 kJ, and no crystal could cover that.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-atoms',
    title: 'Down to Single Atoms',
    briefing: {
      speaker: SPEAKER,
      body: 'Break one mole of $\\ce{CH4}$ into separate atoms and every $\\ce{C-H}$ bond has been broken. The figures given are for making gas atoms and for making the molecule.',
      worked: {
        find: 'the average $\\ce{N-H}$ bond energy: $\\Delta H_f(\\ce{NH3}) = -46$, $\\ce{N}$ atom $+473$, $\\ce{H}$ atom $+218$',
        steps: [
          { tex: '\\ce{NH3} \\rightarrow \\ce{N + 3H}: \\quad [473 + 3(\\hl{218})] - (\\hl{-46})', say: 'Atoms made, less the molecule taken apart.' },
          { tex: '= 1127 + 46 = \\hl{1173}\\text{ kJ}', say: 'The energy to break every bond in one mole.' },
          { tex: '\\frac{1173}{\\hl{3}} = \\hl{391\\text{ kJ}}', say: 'Share it among the three bonds.' }
        ]
      }
    },
    prompt: 'What is the average energy of a $\\ce{C-H}$ bond?',
    entry: { id: 'bond', label: 'Each bond', unit: '$\\frac{\\text{kJ}}{\\text{mol}}$' },
    widget,
    table: typedTable(atomsFixture('methane', TYPED_AT)),
    hints: [
      'Count the atoms the molecule falls into and find the figure for making each kind.',
      'Compare the route from the elements to atoms with the route from the molecule to atoms.',
      'The molecule already lies below its elements, so taking it apart costs more than starting from them.'
    ],
    check: judgeNumber({
      entry: 'bond', want: CH_BOND, tol: 0.006, none: 'Type the energy of one bond.',
      cases: [
        [METHANE_APART, 'That is all four bonds together.'],
        [(717 + 872 - 75) / 4, 'Check the sign: the molecule lies 75 kJ below its elements, so it is further from the atoms.'],
        [(717 + 218 + 75) / 4, 'There are four hydrogen atoms to make.'],
        [(717 + 872) / 4, 'That starts from the elements. Start from the molecule.', 0.002]
      ],
      other: 'Add the energies of one carbon atom and four hydrogen atoms, take away $\\Delta H_f$ of methane, and share it among the bonds.'
    }),
    reward: {
      log: 'Average $\\ce{C-H}$ bond in methane: $416\\,\\frac{\\text{kJ}}{\\text{mol}}$.',
      title: 'An Average of Four',
      body: 'Taking $\\ce{CH4}$ to atoms costs 1664 kJ, which is 416 kJ for each of its four bonds. The bonds do not break one by one at exactly this value; it is their average.',
      math: {
        find: 'the average $\\ce{C-H}$ bond energy',
        steps: [
          { tex: '[717 + 4(\\hl{218})] - (\\hl{-75})', say: 'Atoms made, less the molecule taken apart.' },
          { tex: '= 1589 + 75 = \\hl{1664}\\text{ kJ}', say: 'Four moles of bonds broken.' },
          { tex: '\\frac{1664}{\\hl{4}} = \\hl{416\\text{ kJ}}', say: 'Divide by the number of bonds.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-dissolve',
    title: 'What the Water Pays',
    briefing: {
      speaker: SPEAKER,
      body: 'Dissolving a salt pulls its crystal apart into ions and then lets water gather round them. The heat of solution is what those two leave over.'
    },
    prompt: 'What is the heat of solution of $\\ce{LiCl}$?',
    entry: { id: 'sol', label: 'Heat of solution', unit: 'kJ' },
    widget,
    table: typedTable(dissolveFixture('salt', TYPED_AT)),
    hints: [
      'Look at $\\ce{NaCl}$ first, where the answer is printed.',
      'Compare the direction the lattice energy describes with what happens to the crystal in water.',
      'Pulling a crystal apart is its lattice energy run backward.'
    ],
    check: judgeNumber({
      entry: 'sol', want: solutionH(DISSOLVE[1]), tol: 0.02, none: 'Type the heat of solution with its sign.',
      cases: [
        [37, 'The size is right. The water gave out more than the crystal took, so what is the sign?'],
        [-853 - 890, 'The crystal is pulled apart here, so its lattice energy is run backward.', 0.005],
        [4, 'That is $\\ce{NaCl}$. Tap $\\ce{LiCl}$.'],
        [853 - 519, 'Water gathers round the chloride ion too.', 0.005]
      ],
      other: 'Turn the sign of the lattice energy round, then add both hydration figures. Try it on $\\ce{NaCl}$.'
    }),
    reward: {
      log: 'Heat of solution: $\\ce{LiCl}$ $-37$ kJ, $\\ce{NaCl}$ $+4$ kJ.',
      title: 'A Small Gap Between Big Numbers',
      body: 'It took 853 kJ to pull the crystal apart, and the water gave back 890 kJ. The heat of solution is the small difference: the flask warms with $\\ce{LiCl}$ and hardly changes with $\\ce{NaCl}$.',
      math: {
        find: 'the heat of solution of $\\ce{LiCl}$',
        steps: [
          { tex: '\\ce{LiCl(s) -> Li+(g) + Cl-(g)}: \\quad \\hl{+853\\text{ kJ}}', say: 'The lattice energy, run backward.' },
          { tex: '-519 + (-371) = \\hl{-890\\text{ kJ}}', say: 'Water gathers round both ions.' },
          { tex: '853 - 890 = \\hl{-37\\text{ kJ}}', say: 'Add the two parts.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-order',
    title: 'More Order After Dissolving',
    choice: lower.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'A crystal coming apart usually raises entropy. One of these three salts lowers it when it dissolves.'
    },
    prompt: 'Why does the entropy fall when $\\ce{MgCl2}$ dissolves?',
    widget,
    table: choiceTable(lower, orderFixture('round', CHOICE_AT)),
    hints: [
      'Tap each salt and watch which water molecules tumble and which do not.',
      'Compare the charge and the radius of the three metal ions.',
      'Entropy counts the water as well as the ions.'
    ],
    check: judgeCard({ right: 'held', wrong: {
      fewer: 'Each unit of $\\ce{MgCl2}$ gives three ions, more than the other two salts.',
      solid: 'All three start as ordered crystals. The difference shows up in the water.'
    } }),
    reward: {
      log: 'Small, highly charged ions hold water still.',
      title: 'Order in the Water',
      body: 'A small ion with charge 2+ attracts water strongly, and a dozen molecules stop tumbling around it. The water loses more entropy than the ions gain.'
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-oil',
    title: 'Oil and Water',
    choice: oil.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Oil and water are said to repel each other. The picture shows one molecule of liquid butane moved into water, with what was measured for a mole of them.'
    },
    prompt: 'What keeps butane from dissolving in water?',
    widget,
    table: choiceTable(oil, oilFixture('oil', CHOICE_AT)),
    hints: [
      'Read the sign of each figure, and look at the ring of water around the molecule.',
      'Compare the heat with the temperature times the entropy change, in the same units.',
      'Butane dissolves only if $\\Delta G = \\Delta H - T\\Delta S$ is below zero.'
    ],
    check: judgeCard({ right: 'order', wrong: {
      heat: 'Heat is given out here, 3.3 kJ of it. That would help butane dissolve.',
      both: 'The two pull opposite ways. Only one of them makes $\\Delta G$ larger.'
    } }),
    reward: {
      log: `$\\Delta G = +${OIL_G.toFixed(1)}$ kJ, all of it from entropy.`,
      title: 'Kept Out by Entropy',
      body: 'Water beside the oil lines up along the ring to keep its hydrogen bonds. That order is lost again when oil gathers into a drop, which is the hydrophobic effect.',
      math: {
        find: '$\\Delta G$ for moving butane into water',
        steps: [
          { tex: 'T\\Delta S = (298)(\\hl{-0.096}) = -28.6\\text{ kJ}', say: 'Turn the entropy change into kilojoules for each kelvin first.' },
          { tex: '\\Delta G = \\hl{-3.3} - (\\hl{-28.6}) = \\hl{+25.3\\text{ kJ}}', say: 'The heat term is small and helps. The entropy term is large and stops it.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'Building a Crystal Settled',
  body: 'Ions cost energy to make, closing up into a crystal pays for them, and a cycle of known steps gives any one that is missing. Whether the crystal then dissolves depends on the heat the water gives back and on the order it takes on.'
};

export const SOLUTIONS = [
  [dial('stairs', 'step', 5), typed('sum', '376')],
  [typed('lat', '-787')],
  [typed('ea', '-325')],
  [put('two')],
  [dial('which', 'z', 2), dial('which', 'z', 3), put('crystal')],
  [typed('bond', '416')],
  [dial('salt', 'salt', 2), typed('sol', '-37')],
  [dial('round', 'salt', 3), put('held')],
  [put('order')]
];

export const MISSES = [
  [dial('stairs', 'step', 5), typed('sum', '725')],
  [typed('lat', '-35')],
  [typed('ea', '325')],
  [],
  [put('easy')],
  [typed('bond', '1664')],
  [typed('sol', '4')],
  [put('fewer')],
  [put('heat')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { ions: NACL_IONS, lattice: NACL_LATTICE, affinity: KBR_EA, bond: CH_BOND, solution: solutionH(DISSOLVE[1]) };
