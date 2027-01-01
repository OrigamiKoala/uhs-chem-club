/**
 * Unit 6 · Bench 11 — Counting Particles (q9-particles), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, MIR-2).
 *
 * What a dissolved particle does to freezing and to a membrane, whatever kind it is. Nine stages:
 *   1  TYPED: a bottle of unknown strength, by its freezing point
 *   2  PREDICT: what happens to the ice?
 *   3  why ice melts into a solution at 0 °C                         -> the ice has the higher vapor pressure
 *   4  four solutions: which freezes lowest?                         -> ions count one by one
 *   5  TYPED: a weak acid counts in between                          -> percent ionized
 *   6  a cooling curve that goes too far first                       -> where the freezing point really is
 *   7  water through a membrane                                      -> why the climb stops
 *   8  TYPED: a protein's molar mass from its osmotic pressure
 *   9  SEALED: which salt is it?
 *
 * Every number is `engine/matterdata-osmosis.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { matterTable, coolbathFixture, watchiceFixture, ioncountFixture, supercoolFixture, utubeFixture, plaqueFixture, stmt } from '../../table/kits/matter.js';
import { BATH, KF, ACID_PERCENT, ACID_FALL, ACID, PROTEIN, PROTEIN_P, PROTEIN_M, SALTS, UNKNOWN, MEET_T } from '../../engine/matterdata-osmosis.js';
import { choiceShape, picked, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';
import { judgeCard, judgeNumber, put, dial, typed } from '../bench-checks.js';

const QUEST_KEY = 'unit06/q9-particles';
const GUESS = { melts: 'The ice melts', grows: 'The ice grows', stays: 'The ice stays as it is' };
const SPEAKER = 'Vess';
const MOLAL = '\\frac{\\text{mol}}{\\text{kg}}';
const FREEZE_KEY = [['\\Delta T_f', 'how far the freezing point falls'], ['i', 'separate particles from each unit dissolved'], ['K_f', 'freezing-point constant of the solvent'], ['m', 'molality']];

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bfreezing point depression\b/i, introducedAt: 1 },
  { term: /\bsupercooling\b/i, introducedAt: 6 },
  { term: /\bosmosis\b/i, introducedAt: 7 },
  { term: /\bosmotic pressure\b/i, introducedAt: 8 }
];

export const BUILDS_ON = ['unit06/q8-fraction', 'unit06/q7-separate'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => matterTable({ fixtures: [fixture], bounds: { w: TYPED_BOUNDS.w, h: TYPED_BOUNDS.h }, recorder: { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } } });
const choiceTable = (shape, fixture) => matterTable({ bounds: { w: CHOICE_BOUNDS.w, h: CHOICE_BOUNDS.h }, recorder: CHOICE_BOUNDS.recorder, pieces: shape.pieces, zones: shape.zones, fixtures: [fixture] });

const guess = choiceShape(stmt, Object.entries(GUESS), 'My prediction');
const melt = choiceShape(stmt, [['ice', 'Water leaves ice faster than it leaves the solution'], ['warm', 'The solution is warmer than the ice'], ['pull', 'Glucose gets into the ice and splits it']]);
const lowest = choiceShape(stmt, [['cacl2', '$\\ce{CaCl2}$'], ['nacl', '$\\ce{NaCl}$'], ['ethanol', 'ethanol'], ['glucose', 'glucose']]);
const point = choiceShape(stmt, [['back', 'Where the two lines meet'], ['jump', 'The top of the jump'], ['low', 'The lowest reading']]);
const stop = choiceShape(stmt, [['equal', 'As much water is pressed back as comes in'], ['same', 'The two sides now have the same concentration'], ['block', 'Solute has blocked the membrane']]);
const salt = choiceShape(stmt, SALTS.map(([id, f]) => [id, `$\\ce{${f}}$`]));

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-bath',
    title: 'The Unmarked Bottle',
    briefing: {
      speaker: SPEAKER,
      body: 'Dissolved particles lower the temperature at which a liquid freezes. This is freezing point depression, and the bottles of glucose water show how it goes with strength.'
    },
    prompt: 'What is the molality of glucose in the unmarked bottle?',
    entry: { id: 'm', label: 'Molality', unit: `$${MOLAL}$` },
    widget,
    table: typedTable(coolbathFixture('bath', TYPED_AT)),
    hints: [
      'Tap each bottle and read how far below zero it freezes.',
      'Compare how the fall changes when the molality doubles.',
      'If the fall grows in step with the molality, one bottle gives the fall for each mole per kilogram.'
    ],
    check: judgeNumber({
      entry: 'm', want: BATH.unknown, tol: 0.03, none: 'Type the molality.',
      cases: [
        [1.30, 'That is how far its freezing point fell. Compare it with the fall of the 1.00 bottle.'],
        [BATH.unknown * KF * KF, 'That multiplies by the fall of the 1.00 bottle. The unmarked bottle fell less than that one.'],
        [1 / BATH.unknown, 'Turn the division over: this bottle is weaker than the 1.00 one.']
      ],
      other: 'The 1.00 bottle fell 1.86 °C. Find what share of that the unmarked bottle fell.'
    }),
    reward: {
      log: '$\\Delta T_f = K_f m$, with $K_f = 1.86$ for water.',
      title: 'Measured by Freezing',
      body: 'Freezing point depression grows in step with the molality: $1.86\\,^\\circ\\text{C}$ for each mole of particles in a kilogram of water. Any sugar at the same molality gives the same fall.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'Ice Dropped In',
    choice: guess.choice,
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'A glucose solution is cooled to 0 °C and is still liquid. A piece of ice, also at 0 °C, is dropped into it.'
    },
    prompt: 'Predict: what happens to the ice?',
    widget,
    table: choiceTable(guess, plaqueFixture('facts', 'Both at 0 °C', { x: 74, y: 35 }, ['Ice: pure water, frozen', 'Solution: glucose dissolved in water', 'Nothing else warms or cools them'], { w: 92, h: 30 })),
    hints: [
      'Start from ice in pure water at 0 °C, where neither one grows.',
      'Compare how often water molecules join the ice from pure water and from the solution.',
      'If molecules leave the ice as often as before, ask whether as many still come back.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked for ice in a solution.', title: 'Prediction Locked', body: 'Next, the ice goes in, with the vapor pressure over each one shown.' }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-ice',
    title: 'Ice in Cold Company',
    choice: melt.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'A piece of ice at 0 °C is dropped into a glucose solution that is also at 0 °C, and it melts. The two flasks show the water vapor over each of them.'
    },
    get prompt() {
      const g = recall(QUEST_KEY), ask = 'Why does the ice melt in the solution at 0 °C?';
      return GUESS[g] ? `You predicted "${GUESS[g]}". ${ask}` : ask;
    },
    widget,
    table: choiceTable(melt, watchiceFixture('ice', CHOICE_AT)),
    hints: [
      'Read the two vapor pressures at 0 °C, then at the lower temperatures.',
      'Compare the two numbers at the temperature where the curves cross.',
      'Water moves toward the place it leaves less often, and stays balanced between two places it leaves equally often.'
    ],
    check: judgeCard({ right: 'ice', none: 'Choose a reason.', wrong: {
      warm: 'Both start at 0 °C. Something other than a difference in temperature separates them.',
      pull: 'Ice keeps glucose out of its crystal. Look at the two vapor pressures instead.'
    } }),
    reward: {
      log: 'A solution freezes where its vapor pressure equals that of ice.',
      title: 'Where the Curves Cross',
      body: 'At 0 °C ice has the higher vapor pressure, so its water ends up in the solution. The two are equal only at −5.0 °C, and that is where this solution freezes.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-ions',
    title: 'Four Bottles, One Freezer',
    choice: lowest.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'These four go into the freezer together. The fall in freezing point counts separate particles, and it makes no difference what they are.'
    },
    prompt: 'Which solution freezes at the lowest temperature?',
    widget,
    table: choiceTable(lowest, ioncountFixture('four', CHOICE_AT)),
    hints: [
      'Tap each solution and look at what is floating in it.',
      'Compare the particles in the glass with the molality on the label.',
      'A salt that comes apart puts more than one particle in the water for each unit dissolved.'
    ],
    check: judgeCard({ right: 'cacl2', none: 'Choose a solution.', wrong: {
      ethanol: 'It has the largest molality. Count the particles each unit gives in the other beakers.',
      nacl: 'Two particles for each unit gives $0.40\\,\\frac{\\text{mol}}{\\text{kg}}$. One of the others gives more.',
      glucose: 'Glucose stays whole in water: $0.30\\,\\frac{\\text{mol}}{\\text{kg}}$ of particles, the fewest of the four.'
    } }),
    reward: {
      log: 'Ions count one by one: $\\Delta T_f = iK_fm$.',
      title: 'Three for the Price of One',
      body: 'Each unit of $\\ce{CaCl2}$ gives three ions, so the smallest molality on the bench puts in the most particles, $0.45\\,\\frac{\\text{mol}}{\\text{kg}}$.',
      math: {
        find: 'the freezing point of each solution',
        key: FREEZE_KEY,
        steps: [
          { tex: '\\ce{CaCl2}: \\quad (\\hl{3})(1.86)(0.15) = \\hl{0.84\\,^\\circ\\text{C}}', say: 'Three particles from each unit.' },
          { tex: '\\ce{NaCl}: \\quad (\\hl{2})(1.86)(0.20) = 0.74\\,^\\circ\\text{C}', say: 'Two particles from each unit.' },
          { tex: '\\text{ethanol}: \\quad (\\hl{1})(1.86)(0.35) = 0.65\\,^\\circ\\text{C}', say: 'One, for a molecule that stays whole. Glucose at 0.30 falls 0.56.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-between',
    title: 'Between One and Two',
    briefing: {
      speaker: SPEAKER,
      body: 'In water, some of the $\\ce{HF}$ molecules hand a proton to water and become two ions. The rest stay whole, so each unit counts as more than one particle and fewer than two.',
      worked: {
        find: 'the percent ionized: $0.200\\,\\frac{\\text{mol}}{\\text{kg}}$ of $\\ce{HA}$ freezing at $-0.409\\,^\\circ\\text{C}$',
        key: FREEZE_KEY,
        steps: [
          { tex: 'i = \\frac{\\Delta T_f}{K_f m} = \\frac{\\hl{0.409}}{(1.86)(\\hl{0.200})} = 1.10', say: 'The fall says how many particles each unit gave on average.' },
          { tex: 'i = \\hl{1 + \\alpha}', say: 'A fraction $\\alpha$ of the units became two particles, so each of those adds one more.' },
          { tex: '\\alpha = \\hl{0.10} = \\hl{10\\%}', say: 'The part above one is the share that came apart.' }
        ]
      }
    },
    prompt: 'What percent of the $\\ce{HF}$ molecules have ionized?',
    entry: { id: 'pct', label: 'Ionized', unit: '%' },
    widget,
    table: typedTable(ioncountFixture('acid', TYPED_AT, { mode: 'acid', title: 'A weak acid' })),
    hints: [
      'Read the freezing point and the molality of the acid.',
      'Compare the fall with what the same molality of glucose would give.',
      'Any fall beyond that comes from the extra particles made by molecules that split.'
    ],
    check: judgeNumber({
      entry: 'pct', want: ACID_PERCENT, tol: 0.05, none: 'Type the percent ionized.',
      cases: [
        [ACID_PERCENT + 100, 'That is the particles for each 100 units added. Take away the 100 you started with.', 0.01],
        [ACID_PERCENT / 100, 'The size is right as a fraction. The entry is a percent.'],
        [(ACID_FALL / (KF * ACID.m)), 'That is the average number of particles from each unit. The share that split is the part above one.', 0.01],
        [ACID_PERCENT / 2, 'Each molecule that ionizes adds one particle to the count, not two.', 0.05]
      ],
      other: 'Divide the fall by $K_fm$ to get the particles from each unit, then see how far that is above one.'
    }),
    reward: {
      log: 'About 23% of the $\\ce{HF}$ is ionized at this strength.',
      title: 'A Head Count From a Thermometer',
      body: 'Whole molecules would have lowered the freezing point by 0.0186 °C. The extra fall came from the molecules that turned into two ions.',
      math: {
        find: 'the percent of $\\ce{HF}$ ionized',
        key: FREEZE_KEY,
        steps: [
          { tex: `i = \\frac{\\hl{${ACID_FALL.toFixed(4)}}}{(1.86)(\\hl{0.0100})} = 1.23`, say: 'Particles from each unit, on average.' },
          { tex: '\\ce{HF + H2O <=> H3O+ + F-}: \\quad i = (1 - \\alpha) + 2\\alpha = \\hl{1 + \\alpha}', say: 'The whole molecules and the two ions, counted together.' },
          { tex: '\\alpha = 1.23 - 1 = \\hl{0.23}, \\text{ or } \\hl{23\\%}', say: 'The part above one.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-supercool',
    title: 'Too Cold, Then Warmer',
    choice: point.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'A quiet liquid can cool below its freezing point before the first crystal forms, which is supercooling. Once ice starts, freezing gives out heat, and the solution left behind grows stronger.'
    },
    prompt: 'Which temperature is the freezing point of the solution as it was made?',
    widget,
    table: choiceTable(point, supercoolFixture('cool', CHOICE_AT)),
    hints: [
      'Tap "Slow stretch run back" and see what the dashed line meets.',
      'Compare the solution at the top of the jump, with ice already in it, with the solution at the start.',
      'Each bit of ice takes water out, so the strength you want is the one before any ice had formed.'
    ],
    check: judgeCard({ right: 'back', none: 'Choose a point.', wrong: {
      jump: 'By then some water has already turned to ice, so what is left is stronger than the solution as made.',
      low: 'No ice had formed there. The liquid had cooled past its freezing point.'
    } }),
    reward: {
      log: 'Run the slow stretch back to find the freezing point.',
      title: 'Before Any Ice',
      body: `Supercooling hid the true freezing point, and the slow stretch falls because the liquid left grows stronger. Run back to the first line, it gives the moment with no ice at all: ${MEET_T.toFixed(1).replace('-', '−')} °C.`
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-climb',
    title: 'Uphill Through a Membrane',
    choice: stop.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'The membrane at the bottom lets water through and holds the solute back. Water\'s drift toward the side with more solute is osmosis.'
    },
    prompt: 'Why does the solution stop climbing after a day?',
    widget,
    table: choiceTable(stop, utubeFixture('tube', CHOICE_AT)),
    hints: [
      'Tap the three times and read how much water crosses each way.',
      'Compare the two crossings when the levels are moving with the two when they are still.',
      'A taller column presses harder on the liquid below it.'
    ],
    check: judgeCard({ right: 'equal', none: 'Choose a reason.', wrong: {
      same: 'One side is still pure water, because the solute cannot cross. The concentrations never match.',
      block: 'Water still crosses after a day, 40 each way. The membrane is open.'
    } }),
    reward: {
      log: 'Osmosis stops climbing when crossings are equal both ways.',
      title: 'Balanced by a Column',
      body: 'Osmosis carried water into the solution, so it rose. The taller column pressed water back faster and faster, until the two crossings matched and the levels held.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-protein',
    title: 'Weighing One Big Molecule',
    briefing: {
      speaker: SPEAKER,
      body: 'The pressure that holds osmosis level is the osmotic pressure, $\\Pi$. For a dilute solution it follows $\\Pi = cRT$, with $c$ in moles per liter.',
      worked: {
        find: 'the molar mass: $2.00$ g in $0.500$ L, $\\Pi = 0.80$ kPa at $300$ K',
        steps: [
          { tex: 'c = \\frac{\\Pi}{RT} = \\frac{\\hl{0.80}}{(8.314)(\\hl{300})} = 3.21 \\times 10^{-4}\\,\\frac{\\text{mol}}{\\text{L}}', say: 'With $\\Pi$ in kPa and $R = 8.314$, the concentration comes out in moles per liter.' },
          { tex: 'n = (3.21 \\times 10^{-4})(\\hl{0.500}) = 1.60 \\times 10^{-4}\\text{ mol}', say: 'Multiply by the volume.' },
          { tex: 'M = \\frac{\\hl{2.00}}{1.60 \\times 10^{-4}} = \\hl{12\\,500\\,\\frac{\\text{g}}{\\text{mol}}}', say: 'Divide the grams by the moles.' }
        ]
      }
    },
    prompt: 'What is the molar mass of this protein?',
    entry: { id: 'M', label: 'Molar mass', unit: '$\\times 10^{3}\\,\\frac{\\text{g}}{\\text{mol}}$' },
    widget,
    table: typedTable(utubeFixture('tube', TYPED_AT, { mode: 'protein', title: 'A protein at rest' })),
    hints: [
      'Read the osmotic pressure, the temperature, and what went into the solution.',
      'Compare the units of the pressure with the units of the gas constant you use.',
      'The pressure gives moles in each liter, and the balance gave grams in a tenth of a liter.'
    ],
    check: judgeNumber({
      entry: 'M', want: PROTEIN_M, tol: 0.02, none: 'Type the molar mass.',
      cases: [
        [PROTEIN_M * 1000, 'The size is right. The entry is already in thousands of grams per mole.'],
        [PROTEIN_M / 10, 'That takes the 5.00 g as dissolved in a full liter. It is in 100.0 mL.'],
        [PROTEIN_M / 100, 'Check the volume: 100.0 mL is 0.1000 L.'],
        [(PROTEIN.g / 0.1) * 0.08206 * PROTEIN.T / PROTEIN_P / 1000, 'That uses $R = 0.08206$, which needs the pressure in atmospheres. The gauge reads kilopascals.']
      ],
      other: 'Find $c$ from $\\Pi = cRT$, turn it into moles in 0.1000 L, then divide the grams by the moles.'
    }),
    reward: {
      log: 'Molar mass from osmosis: $64.5 \\times 10^{3}\\,\\frac{\\text{g}}{\\text{mol}}$.',
      title: 'Few Particles, a Tall Column',
      body: 'Less than a ten-thousandth of a mole gave an osmotic pressure of almost 20 cm of water. It would have lowered the freezing point by about a thousandth of a degree, too little to read.',
      math: {
        find: 'the molar mass of the protein',
        steps: [
          { tex: `c = \\frac{\\hl{${PROTEIN_P.toFixed(2)}}}{(8.314)(\\hl{298})} = 7.75 \\times 10^{-4}\\,\\frac{\\text{mol}}{\\text{L}}`, say: 'Solve $\\Pi = cRT$ for the concentration.' },
          { tex: 'n = (7.75 \\times 10^{-4})(\\hl{0.1000}) = 7.75 \\times 10^{-5}\\text{ mol}', say: 'Multiply by the volume in liters.' },
          { tex: 'M = \\frac{\\hl{5.00}}{7.75 \\times 10^{-5}} = \\hl{6.45 \\times 10^{4}\\,\\frac{\\text{g}}{\\text{mol}}}', say: 'Divide grams by moles.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-salt',
    title: 'Which Salt Was It?',
    choice: salt.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'A drum of road salt lost its label. It is one of four chlorides, and in water every one of them comes fully apart into ions.'
    },
    prompt: 'Which of the four chlorides is it?',
    widget,
    table: choiceTable(salt, ioncountFixture('test', CHOICE_AT, { mode: 'salt', title: 'The freezing test' })),
    hints: [
      'Start from the freezing point and find the molality of particles.',
      'Compare the number of ions in each formula with the number of units that came apart.',
      'Moles of salt in this much water, with the mass that was weighed, give a molar mass.'
    ],
    check: judgeCard({ right: 'cacl2', none: 'Choose a salt.', wrong: {
      mgcl2: 'This much $\\ce{MgCl2}$ would freeze at −1.95 °C. It has more units in each gram.',
      srcl2: 'This much $\\ce{SrCl2}$ would freeze at −1.17 °C. It has fewer units in each gram.',
      bacl2: 'This much $\\ce{BaCl2}$ would freeze at −0.89 °C. It has far fewer units in each gram.'
    } }),
    reward: {
      log: 'Freezing point to molar mass: the salt is $\\ce{CaCl2}$.',
      title: 'Named by Its Freezing Point',
      body: 'The fall gave the particles, three to a unit gave the moles, and the mass gave the rest: 111 grams in a mole.',
      math: {
        find: 'the molar mass of the salt',
        key: FREEZE_KEY,
        steps: [
          { tex: `m_{\\text{particles}} = \\frac{\\hl{${UNKNOWN.fall.toFixed(2)}}}{1.86} = 0.898\\,${MOLAL}`, say: 'Divide the fall by the constant.' },
          { tex: `m_{\\text{salt}} = \\frac{0.898}{\\hl{3}} = 0.299\\,${MOLAL}`, say: 'Each unit of these salts gives three ions.' },
          { tex: 'n = (0.299)(\\hl{0.1000\\text{ kg}}) = 0.0299\\text{ mol}', say: 'There were 100.0 g of water.' },
          { tex: 'M = \\frac{\\hl{3.33}}{0.0299} = \\hl{111\\,\\frac{\\text{g}}{\\text{mol}}}', say: 'Grams over moles: the molar mass of $\\ce{CaCl2}$.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'Counting Particles Settled',
  body: 'A freezing point and an osmotic pressure both count particles without caring what they are. Count the ions one by one, count a weak acid in between, and either reading will give you a molar mass.'
};

export const SOLUTIONS = [
  [dial('bath', 'm', 5), typed('m', '0.70')],
  [put('melts')],
  [dial('ice', 't', 3), put('ice')],
  [dial('four', 's', 3), put('cacl2')],
  [typed('pct', '23')],
  [dial('cool', 'v', 2), put('back')],
  [dial('tube', 't', 3), put('equal')],
  [typed('M', '64.5')],
  [put('cacl2')]
];

export const MISSES = [
  [dial('bath', 'm', 5), typed('m', '1.30')],
  [],
  [put('warm')],
  [put('ethanol')],
  [typed('pct', '123')],
  [put('jump')],
  [put('same')],
  [typed('M', '6.45')],
  [put('mgcl2')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { unknown: BATH.unknown, percent: ACID_PERCENT, M: PROTEIN_M, fall: UNKNOWN.fall };
