/**
 * Unit 5 · Bench 8 — Heat and Work (q8-work), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, EMB-1).
 *
 * Energy crosses into a gas as heat or as work, and only the sum belongs to the gas. Nine stages:
 *   1  PREDICT: what happens to the temperature of the gas?
 *   2  a gas pushes a piston and cools                               -> it paid for the lifting; spreading out costs nothing
 *   3  TYPED: ΔU = q + w, with signs
 *   4  one journey, three ways                                       -> q and w depend on the way; q + w does not
 *   5  TYPED: a sealed bomb, calibrated with a known fuel
 *   6  TYPED: from q in a locked vessel to ΔH
 *   7  a quick push in a lagged cylinder                             -> the work stays in the gas
 *   8  TYPED: entropy of the water and of the room together
 *   9  SEALED, TYPED: ΔH at another temperature, by the way round
 *
 * Every number is `engine/thermodata-work.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { heatTable, pinnedFixture, pushFixture, runsFixture, pathsFixture, bombFixture, moldsFixture, squeezeFixture, freezeSumFixture, detourFixture, stmt } from '../../table/kits/heat.js';
import { DU_ASKED, SUGAR_PER, BOMB_C, NH3, NH3_U, S_ROUND, S_TOTAL, FREEZE, H_HOT, LEG_COOL, LEG_HEAT } from '../../engine/thermodata-work.js';
import { choiceShape, picked, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';
import { judgeCard, judgeNumber, put, dial, typed } from '../bench-checks.js';

const QUEST_KEY = 'unit05/q8-work';
const GUESS = { cold: 'It gets colder', warm: 'It gets warmer', same: 'It stays the same' };
const SPEAKER = 'Vess';
const JK = '\\frac{\\text{J}}{\\text{K}}';
const ENERGY_KEY = [['\\Delta U', 'change in the energy of the gas'], ['q', 'heat put into the gas'], ['w', 'work done on the gas']];

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\binternal energy\b/i, introducedAt: 3 },
  { term: /\badiabatic\b/i, introducedAt: 7 }
];

export const BUILDS_ON = ['unit05/q5-hess', 'unit05/q6-entropy'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => heatTable({ fixtures: [fixture] }, { w: TYPED_BOUNDS.w, h: TYPED_BOUNDS.h });
const choiceTable = (shape, fixture) => heatTable({ pieces: shape.pieces, zones: shape.zones, fixtures: [fixture] }, { w: CHOICE_BOUNDS.w, h: CHOICE_BOUNDS.h, recorder: CHOICE_BOUNDS.recorder });

const guess = choiceShape(stmt, Object.entries(GUESS), 'My prediction');
const cools = choiceShape(stmt, [['lift', 'Its energy went into lifting the weight'], ['room', 'Its particles are farther apart'], ['wall', 'Its heat leaked out through the walls']]);
const same = choiceShape(stmt, [['sum', 'Heat and work added together'], ['q', 'The heat put in'], ['w', 'The work done on it']]);
const climbs = choiceShape(stmt, [['hot', 'The work done on the gas stays in it and warms it'], ['more', 'More particles are in the lagged cylinder'], ['lag', 'The lagging presses on the gas']]);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'A Gas Lifts a Weight',
    choice: guess.choice,
    predict: true,
    leadIn: true,
    briefing: {
      speaker: SPEAKER,
      body: 'A gas under pressure is shut in a cylinder wrapped in lagging, so no heat gets in or out. The pin is pulled, and the gas pushes a piston up with a weight on it.'
    },
    prompt: 'Predict: what happens to the temperature of the gas?',
    widget,
    table: choiceTable(guess, pinnedFixture('ready', CHOICE_AT)),
    hints: [
      'Look for what the gas does on its way up.',
      'Compare the energy of the weight before and after.',
      'Energy that shows up in the weight had to come from somewhere, and no heat came in.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked for the gas and the weight.', title: 'Prediction Locked', body: 'Next, the same gas is let out three ways.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-push',
    title: 'What the Lifting Cost',
    choice: cools.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'This cylinder is lagged, so no heat gets in or out. The same gas is let out three ways, and one of them leaves it much colder.'
    },
    get prompt() {
      const g = recall(QUEST_KEY), ask = 'Why does the gas get colder when it lifts the weight?';
      return GUESS[g] ? `You predicted "${GUESS[g]}". ${ask}` : ask;
    },
    widget,
    table: choiceTable(cools, pushFixture('push', CHOICE_AT)),
    hints: [
      'Tap all three and read the volume and the temperature at the end.',
      'Compare the two runs that end at the same volume.',
      'Whatever cooled the gas has to be missing from the run that stayed warm.'
    ],
    check: judgeCard({ right: 'lift', wrong: {
      room: 'The gas let into a vacuum has just as much volume, 2.00 L, and stayed at 300 K.',
      wall: 'The walls are lagged. No heat crosses them in any of the three runs.'
    } }),
    reward: {
      log: 'A gas that lifts a weight pays with its own energy.',
      title: 'Paid For in Energy',
      body: 'Particles bounced off a piston that was moving away and came back slower, so the gas lost the 138 J that the weight gained. Into a vacuum there was nothing to lift, so the gas kept its energy.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-sum',
    title: 'Two Ways In',
    briefing: {
      speaker: SPEAKER,
      body: 'The internal energy of a gas, $U$, changes by the heat put into it plus the work done on it: $\\Delta U = q + w$. Against a steady pressure, $w = -P\\Delta V$.',
      worked: {
        find: '$\\Delta U$ for 700 J of heat in and +3.00 L at 100 kPa',
        key: ENERGY_KEY,
        steps: [
          { tex: 'q = \\hl{+700\\text{ J}}', say: 'Heat put into the gas counts as positive.' },
          { tex: 'w = -(100)(\\hl{+3.00}) = \\hl{-300\\text{ J}}', say: 'The gas expanded against the outside pressure, so work was done by it, and the sign is negative.' },
          { tex: '\\Delta U = 700 - 300 = \\hl{+400\\text{ J}}', say: 'Add the two. The gas kept 400 J.' }
        ]
      }
    },
    prompt: 'What is the change in energy of the gas in run 3?',
    entry: { id: 'dU', label: '$\\Delta U$', unit: 'J' },
    widget,
    table: typedTable(runsFixture('runs', TYPED_AT)),
    hints: [
      'Read runs 1 and 2, where the change in energy is given.',
      'Compare the direction the piston moved in run 2 with run 3.',
      'A gas that expands gives up energy, and a gas that is compressed takes it in.'
    ],
    check: judgeNumber({
      entry: 'dU', want: DU_ASKED, tol: 0.01, none: 'Type the change in energy.',
      cases: [
        [480 + 220, 'That counts the work as going into the gas. In run 3 the gas moved the piston out.'],
        [480, 'That is the heat alone. The piston moved too.'],
        [-220, 'That is the work alone. Heat went in as well.'],
        [-260, 'Check the sign: more energy went in as heat than went out as work.']
      ],
      other: 'Work out $-P\\Delta V$ in joules, then add it to the heat put in. Try your method on run 2.'
    }),
    reward: {
      log: '$\\Delta U = q + w$, seen from the gas.',
      title: 'What the Gas Kept',
      body: 'Of the 480 J put in as heat, 220 J went out again moving the piston. The internal energy of the gas rose by 260 J.',
      math: {
        find: 'the change in energy in run 3',
        key: ENERGY_KEY,
        steps: [
          { tex: 'q = \\hl{+480\\text{ J}}', say: 'Heat went into the gas.' },
          { tex: 'w = -(110)(\\hl{+2.00}) = \\hl{-220\\text{ J}}', say: 'The volume grew against 110 kPa, and 1 kPa·L is 1 J.' },
          { tex: '\\Delta U = 480 - 220 = \\hl{+260\\text{ J}}', say: 'Add heat and work.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-paths',
    title: 'Three Ways Round',
    choice: same.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'One sample of gas is taken from A to B three times, by a different way each time. It starts and ends at the same pressure, volume and temperature.'
    },
    prompt: 'Which quantity is the same for all three ways?',
    widget,
    table: choiceTable(same, pathsFixture('paths', CHOICE_AT)),
    hints: [
      'Tap each way to fill in its heat and its work.',
      'Compare the three rows, one column at a time.',
      'If neither column holds still, see what happens when each row is taken as a whole.'
    ],
    check: judgeCard({ right: 'sum', before: state => ((state.table.fixtures.paths.props.seen || []).length < 3 ? 'Fill in all three rows first.' : null), wrong: {
      q: 'The heat put in was 5500 J one way and 3500 J another.',
      w: 'The work was −4000 J one way and −2000 J another.'
    } }),
    reward: {
      log: '$\\Delta U$ depends on the ends. $q$ and $w$ depend on the way.',
      title: 'Only the Ends Count',
      body: 'Every way adds up to +1500 J: a quantity set by the state alone, like internal energy, is a state function. Heat and work are not, because they depend on how the change was made.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-bomb',
    title: 'Fire in a Locked Box',
    briefing: {
      speaker: SPEAKER,
      body: 'A steel bomb cannot grow, so a fuel burned in it does no work and all its energy warms the bomb and the water. Benzoic acid is a fuel whose energy is already known.'
    },
    prompt: 'How much energy does one gram of sugar release?',
    entry: { id: 'per', label: 'Energy from each gram', unit: '$\\frac{\\text{kJ}}{\\text{g}}$' },
    widget,
    table: typedTable(bombFixture('bomb', TYPED_AT)),
    hints: [
      'Read both burns: the mass of fuel and the rise in temperature.',
      'Compare the energy the benzoic acid gave with the degrees it raised the bomb.',
      'The same bomb and water need the same energy for each kelvin, whichever fuel burns.'
    ],
    check: judgeNumber({
      entry: 'per', want: SUGAR_PER, tol: 0.015, none: 'Type the energy from one gram.',
      cases: [
        [BOMB_C * 3, 'That is the energy from the whole 1.20 g.'],
        [BOMB_C, 'That is what the bomb takes for each kelvin. Now use it on the sugar.', 0.01],
        [26.4 * 3 / 5, 'That takes the two masses as equal. The bomb held less sugar than benzoic acid.']
      ],
      other: 'Find the kilojoules the bomb takes for each kelvin from the benzoic acid, then use the sugar\'s rise and mass.'
    }),
    reward: {
      log: 'A known fuel calibrates the bomb: 6.60 kJ for each kelvin.',
      title: 'Calibrated by a Known Fire',
      body: 'The benzoic acid showed that this bomb and its water take 6.60 kJ for each kelvin. The sugar\'s 3.00 K was then 19.8 kJ, from 1.20 g.',
      math: {
        find: 'the energy from one gram of sugar',
        steps: [
          { tex: '(1.25)(\\hl{26.4}) = 33.0\\text{ kJ}', say: 'The energy the benzoic acid gave.' },
          { tex: 'C = \\frac{33.0}{\\hl{5.00}} = 6.60\\,\\frac{\\text{kJ}}{\\text{K}}', say: 'Divide by the rise to get what the bomb and water take for each kelvin.' },
          { tex: 'q = (6.60)(\\hl{3.00}) = 19.8\\text{ kJ}', say: 'The energy from the sugar.' },
          { tex: '\\frac{19.8}{\\hl{1.20}} = \\hl{16.5\\,\\frac{\\text{kJ}}{\\text{g}}}', say: 'Divide by the mass of sugar.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-enthalpy',
    title: 'If the Lid Could Move',
    briefing: {
      speaker: SPEAKER,
      body: 'Heat from a locked vessel is $\\Delta U$, and heat at steady pressure is $\\Delta H$. For gases they differ by the work of making or losing volume: $\\Delta H = \\Delta U + \\Delta n_{\\text{gas}}RT$.',
      worked: {
        find: '$\\Delta H$ at 298 K if $\\Delta U = +50.0$ kJ and 1 mol of gas becomes 3 mol',
        steps: [
          { tex: '\\Delta n_{\\text{gas}} = 3 - 1 = \\hl{+2}', say: 'Moles of gas after, less moles of gas before.' },
          { tex: '\\Delta n_{\\text{gas}}RT = (\\hl{+2})(2.48) = +4.96\\text{ kJ}', say: 'Energy spent expanding against the outside pressure.' },
          { tex: '\\Delta H = 50.0 + 4.96 = \\hl{+55.0\\text{ kJ}}', say: 'Add it to the change in internal energy.' }
        ]
      }
    },
    prompt: 'What is $\\Delta H$ for making 2 mol of $\\ce{NH3}$ at 298 K?',
    entry: { id: 'dH', label: '$\\Delta H$', unit: 'kJ' },
    widget,
    table: typedTable(moldsFixture('ammonia', TYPED_AT)),
    hints: [
      'Tap "After" and watch the piston that is free to move.',
      'Compare the moles of gas before with the moles after.',
      'Air pressing a piston in does work on the gas, and that energy has to leave as heat too.'
    ],
    check: judgeNumber({
      entry: 'dH', want: NH3.H, tol: 0.004, none: 'Type $\\Delta H$ with its sign.',
      cases: [
        [NH3_U, 'That is $\\Delta U$, from the locked vessel. The free piston moved.'],
        [-82.2, 'Check the sign of $\\Delta n_{\\text{gas}}$: there is less gas after than before.'],
        [-89.7, 'That uses a change of 1 mol of gas. Count both sides again.'],
        [92.2, 'The size is right. Heat is given out, so what is the sign?']
      ],
      other: 'Use $\\Delta H = \\Delta U + \\Delta n_{\\text{gas}}RT$, with $\\Delta U$ negative because heat is given out.'
    }),
    reward: {
      log: '$\\Delta H = \\Delta U + \\Delta n_{\\text{gas}}RT$.',
      title: 'Work Done by the Air',
      body: 'Four moles of gas became two, and the air moved the piston in after them. That work adds 5.0 kJ to the heat given out.',
      math: {
        find: '$\\Delta H$ for the reaction',
        steps: [
          { tex: '\\Delta n_{\\text{gas}} = 2 - 4 = \\hl{-2}', say: 'Two moles of gas are lost.' },
          { tex: '(\\hl{-2})(2.48) = -4.96\\text{ kJ}', say: 'Multiply by $RT$ at 298 K.' },
          { tex: '\\Delta H = -87.2 - 4.96 = \\hl{-92.2\\text{ kJ}}', say: 'Add it to the heat from the locked vessel.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-adiabatic',
    title: 'Pressed and Kept',
    choice: climbs.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Two cylinders hold the same amount of gas. One is lagged, so its change is adiabatic, with no heat in or out; the other stands in a bath that holds it at 300 K.'
    },
    prompt: 'Why does the pressure climb more in the lagged cylinder?',
    widget,
    table: choiceTable(climbs, squeezeFixture('press', CHOICE_AT)),
    hints: [
      'Press both to 0.50 L and read everything under each cylinder.',
      'Compare what is the same in the two cylinders with what is different.',
      'Moving a piston in puts energy into a gas, and only one of these gases can pass it on.'
    ],
    check: judgeCard({ right: 'hot', wrong: {
      more: 'Both hold the same amount of gas, and both start at 100 kPa and 1.00 L.',
      lag: 'Lagging stops heat. It does not press on anything. Look at the temperatures.'
    } }),
    reward: {
      log: 'No heat out: work done on the gas raises its temperature.',
      title: 'Nowhere Else to Go',
      body: 'Both pistons did work on their gas, and the bath took that energy away as heat. The lagged change was adiabatic, so the gas kept it, reached 476 K, and its pressure rose further.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-total',
    title: 'The Water and Its Surroundings',
    briefing: {
      speaker: SPEAKER,
      body: 'Freezing lowers the entropy of water, and the heat it gives out raises the entropy of the surroundings by $\\frac{q}{T}$. A change can happen by itself if the total goes up.'
    },
    prompt: 'What is the total entropy change when this water freezes?',
    entry: { id: 'S', label: '$\\Delta S_{\\text{total}}$', unit: `$${JK}$` },
    widget,
    table: typedTable(freezeSumFixture('freeze', TYPED_AT)),
    hints: [
      'Read the heat given to the surroundings and their temperature.',
      'Compare the units of the heat with the units of the entropy already on the table.',
      'The surroundings gain entropy and the water loses it, and the total is what is left over.'
    ],
    check: judgeNumber({
      entry: 'S', want: S_TOTAL, tol: 0.09, none: 'Type the total entropy change.',
      cases: [
        [S_ROUND, 'That is the surroundings alone. The water lost some entropy.', 0.01],
        [-S_ROUND + FREEZE.dS, 'The surroundings take heat in, so their entropy rises.', 0.01],
        [FREEZE.dS, 'That is the water alone. The surroundings gained some entropy.', 0.01],
        [FREEZE.dS + 0.0214, 'The heat is in kilojoules and the entropy is in joules.', 0.001]
      ],
      other: 'Divide the heat, in joules, by 263 K for the surroundings, then add the entropy change of the water.'
    }),
    reward: {
      log: 'Freezing at 263 K: the total is $+0.8\\,\\frac{\\text{J}}{\\text{K}}$.',
      title: 'Just Enough',
      body: 'The surroundings gained slightly more than the water lost, so water freezes at −10 °C. At a higher temperature the same heat adds less entropy, and above 0 °C it does not cover the loss.',
      math: {
        find: 'the total entropy change',
        steps: [
          { tex: `\\Delta S_{\\text{surr}} = \\frac{\\hl{5620\\text{ J}}}{\\hl{263\\text{ K}}} = +21.4\\,${JK}`, say: 'Heat into the surroundings, in joules, over its temperature.' },
          { tex: `\\Delta S_{\\text{water}} = \\hl{-20.6}\\,${JK}`, say: 'From the table.' },
          { tex: `\\Delta S_{\\text{total}} = 21.4 - 20.6 = \\hl{+0.8\\,${JK}}`, say: 'Add the two. The total is above zero, so it happens by itself.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-hot',
    title: 'Hotter Than the Tables',
    briefing: {
      speaker: SPEAKER,
      body: 'Tables give $\\Delta H$ at 298 K, but the pipe where this reaction runs is at 498 K. Enthalpy is a state function, so any route between the same two ends will do.'
    },
    prompt: 'What is $\\Delta H$ for this reaction at 498 K?',
    entry: { id: 'hot', label: '$\\Delta H$ at 498 K', unit: 'kJ' },
    widget,
    table: typedTable(detourFixture('round', TYPED_AT)),
    hints: [
      'Follow the three solid arrows from one end of the dashed arrow to the other.',
      'Compare how much heat the gases on the left take for each kelvin with the gas on the right.',
      'Cooling gives heat out, warming takes it in, and each depends on how many moles there are.'
    ],
    check: judgeNumber({
      entry: 'hot', want: H_HOT, tol: 0.006, none: 'Type $\\Delta H$ at 498 K with its sign.',
      cases: [
        [NH3.H, 'That is the value at 298 K. The two sides do not warm by the same amount of heat.', 0.002],
        [NH3.H - LEG_COOL - LEG_HEAT, 'Two signs are turned round: cooling the left side gives heat out, and warming the right side takes it in.', 0.004],
        [NH3.H + (35.1 - 57.9) * 0.2, 'Count the moles: $\\ce{3H2}$ takes three times as much heat as one, and $\\ce{2NH3}$ twice as much.', 0.003],
        [NH3.H + LEG_COOL, 'The ammonia still has to be warmed back up to 498 K.', 0.003],
        [-H_HOT, 'The size is right. Check the sign.']
      ],
      other: 'Add three steps: cool $\\ce{N2 + 3H2}$ by 200 K, react at 298 K, warm $\\ce{2NH3}$ by 200 K.'
    }),
    reward: {
      log: 'By the way round, $\\Delta H = -101.3$ kJ at 498 K.',
      title: 'The Long Way Is the Same Way',
      body: 'Cooling the four moles on the left gave out 23.1 kJ. Warming the two on the right took back only 14.0 kJ, so the hot reaction gives out 9.1 kJ more.',
      math: {
        find: '$\\Delta H$ at 498 K',
        steps: [
          { tex: '(\\hl{29.1 + 3(28.8)})(-200) = -23\\,100\\text{ J} = \\hl{-23.1\\text{ kJ}}', say: 'Cool the nitrogen and hydrogen from 498 K to 298 K.' },
          { tex: '\\Delta H = \\hl{-92.2\\text{ kJ}}', say: 'React at 298 K.' },
          { tex: '(\\hl{2(35.1)})(+200) = +14\\,040\\text{ J} = \\hl{+14.0\\text{ kJ}}', say: 'Warm the ammonia back to 498 K.' },
          { tex: '-23.1 - 92.2 + 14.0 = \\hl{-101.3\\text{ kJ}}', say: 'Add the three steps.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'Heat and Work Settled',
  body: 'A gas gains energy by heat and by work, and only the sum is fixed by where it starts and ends. That is why a locked bomb can stand in for an open flask, and why a reaction at one temperature can be worked out from another.'
};

export const SOLUTIONS = [
  [put('cold')],
  [dial('push', 'run', 2), dial('push', 'run', 3), put('lift')],
  [dial('runs', 'run', 3), typed('dU', '260')],
  [dial('paths', 'path', 2), dial('paths', 'path', 3), put('sum')],
  [dial('bomb', 'fuel', 2), typed('per', '16.5')],
  [dial('ammonia', 'go', 2), typed('dH', '-92.2')],
  [dial('press', 'V', 3), put('hot')],
  [typed('S', '0.77')],
  [typed('hot', '-101.3')]
];

export const MISSES = [
  [],
  [put('room')],
  [dial('runs', 'run', 3), typed('dU', '700')],
  [dial('paths', 'path', 2), dial('paths', 'path', 3), put('q')],
  [typed('per', '19.8')],
  [typed('dH', '-82.2')],
  [put('lag')],
  [typed('S', '21.4')],
  [typed('hot', '-92.2')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { dU: DU_ASKED, sugar: SUGAR_PER, dH: NH3.H, S: S_TOTAL, hot: H_HOT };
