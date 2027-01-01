/**
 * Unit 6 · Bench 10 — Mole Fraction and Vapor (q8-fraction), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, MIR-1).
 *
 * Every way of saying how much is dissolved, and what one of them does to a vapor. Nine stages:
 *   1  TYPED: mole fraction, by counting molecules
 *   2  warm a solution: what changes, molarity or molality?          -> volume grows, mass does not
 *   3  TYPED: molality from molarity and a density
 *   4  TYPED: percent by volume, when the volumes do not add
 *   5  PREDICT: what happens to the water vapor pressure over the flask with sugar?
 *   6  a solid dissolved in water                                    -> vapor pressure follows the mole fraction of water
 *   7  TYPED: two liquids that both evaporate                        -> the total pressure
 *   8  TYPED: what is in that vapor                                  -> richer in the one that evaporates more easily
 *   9  SEALED: three unlabeled pairs, by how far they stray from the line
 *
 * Every number is `engine/matterdata-fraction.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { matterTable, countFixture, warmFixture, densityFixture, mixVolumeFixture, loadFixture, duoFixture, devFixture, plaqueFixture, stmt } from '../../table/kits/matter.js';
import { COUNTS, fractionOf, GLYCOL_M, GLYCOL_G, BY_VOLUME, BY_MASS, DUO_ASKED } from '../../engine/matterdata-fraction.js';
import { choiceShape, picked, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';
import { judgeCard, judgeNumber, put, dial, typed, inSlot } from '../bench-checks.js';

const QUEST_KEY = 'unit06/q8-fraction';
const GUESS = { less: 'It falls', more: 'It rises', same: 'It does not change' };
const SPEAKER = 'Vess';
const MOLAL = '\\frac{\\text{mol}}{\\text{kg}}';
const MOLAR = '\\frac{\\text{mol}}{\\text{L}}';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bmole fraction\b/i, introducedAt: 1 },
  { term: /\bmolality\b/i, introducedAt: 2 },
  { term: /\bRaoult's law\b/i, introducedAt: 6 },
  { term: /\bfractional distillation\b/i, introducedAt: 8 }
];

export const BUILDS_ON = ['unit06/q6-solution', 'unit06/q3-boil'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => matterTable({ fixtures: [fixture], bounds: { w: TYPED_BOUNDS.w, h: TYPED_BOUNDS.h }, recorder: { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } } });
const choiceTable = (shape, fixture) => matterTable({ bounds: { w: CHOICE_BOUNDS.w, h: CHOICE_BOUNDS.h }, recorder: CHOICE_BOUNDS.recorder, pieces: shape.pieces, zones: shape.zones, fixtures: [fixture] });

const guess = choiceShape(stmt, Object.entries(GUESS), 'My prediction');
const warm = choiceShape(stmt, [['molar', 'Only the molarity'], ['molal', 'Only the molality'], ['both', 'Both of them'], ['none', 'Neither of them']]);
const follow = choiceShape(stmt, [['x', 'Water\'s mole fraction'], ['mass', 'The mass of solid dissolved'], ['kind', 'Which solid is dissolved']]);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-count',
    title: 'One Molecule in Four',
    briefing: {
      speaker: SPEAKER,
      body: 'The mole fraction of a substance is its share of all the particles in a mixture. These three mixtures of ethanol and water have been counted molecule by molecule.'
    },
    prompt: 'What is the mole fraction of ethanol in mixture C?',
    entry: { id: 'x', label: '$x_{\\text{ethanol}}$', unit: '' },
    widget,
    table: typedTable(countFixture('mix', TYPED_AT)),
    hints: [
      'Tap mixtures A and B and compare their counts with the mole fractions printed for them.',
      'Look at what the count of ethanol has to be divided by to give the printed number.',
      'A share compares a part with the whole, and the whole here includes the part.'
    ],
    check: judgeNumber({
      entry: 'x', want: fractionOf(COUNTS[2]), none: 'Type the mole fraction.',
      cases: [
        [8 / 12, 'That is ethanol for each water. Try the same division on mixture A: it does not give 0.20.'],
        [0.6, 'That is the mole fraction of water. Ethanol is the rest.'],
        [40, 'The size is right as a percent. A mole fraction runs from 0 to 1.']
      ],
      other: 'Divide the ethanol molecules by all the molecules, and check the method on mixture A.'
    }),
    reward: {
      log: 'Mole fraction: particles of one kind over all the particles.',
      title: 'A Share of the Particles',
      body: 'Eight molecules in every twenty are ethanol, a mole fraction of 0.40. The shares in a mixture always add to 1, so water\'s is 0.60.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-warm',
    title: 'The Same Solution, Warmer',
    choice: warm.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Molarity is moles of solute in each liter of solution. Molality is moles of solute for each kilogram of solvent.'
    },
    prompt: 'Which changes when this solution is warmed from 20 to 80 °C?',
    widget,
    table: choiceTable(warm, warmFixture('warm', CHOICE_AT)),
    hints: [
      'Tap the three temperatures and see which of the three readings moves.',
      'Compare what each of the two measures is divided by.',
      'A measure can change only if something it is worked out from has changed.'
    ],
    check: judgeCard({ right: 'molar', wrong: {
      molal: 'Molality uses the moles of salt and the mass of water. Both read the same at every temperature.',
      both: 'The mass of the water is 0.500 kg at every temperature, so one of the two has nothing to change it.',
      none: 'The volume reads 509 mL at one end and 524 mL at the other, and one of the two is moles per liter.'
    } }),
    reward: {
      log: 'Warming lowers molarity and leaves molality alone.',
      title: 'Mass Does Not Swell',
      body: 'The solution spread into a larger volume, so each liter holds fewer moles. Its water still weighs 0.500 kg, so the molality stayed at $1.00\\,\\frac{\\text{mol}}{\\text{kg}}$.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-density',
    title: 'From One to the Other',
    briefing: {
      speaker: SPEAKER,
      body: 'This liter of antifreeze is labeled with its molarity. The freezing charts on the quay are written in molality.',
      worked: {
        find: 'the molality of $2.00\\,\\frac{\\text{mol}}{\\text{L}}$ sugar water, $1.25\\,\\frac{\\text{g}}{\\text{mL}}$, molar mass $342\\,\\frac{\\text{g}}{\\text{mol}}$',
        steps: [
          { tex: '1000\\text{ mL} \\times \\hl{1.25}\\,\\frac{\\text{g}}{\\text{mL}} = 1250\\text{ g}', say: 'Take one liter of solution and find its mass.' },
          { tex: '1250 - (2.00)(\\hl{342}) = \\hl{566\\text{ g water}}', say: 'Take off the mass of the sugar. What is left is water.' },
          { tex: `\\frac{2.00\\text{ mol}}{0.566\\text{ kg}} = \\hl{3.53\\,${MOLAL}}`, say: 'Divide the moles by the kilograms of water.' }
        ]
      }
    },
    prompt: 'What is the molality of the $\\ce{C2H6O2}$ solution?',
    entry: { id: 'm', label: 'Molality', unit: `$${MOLAL}$` },
    widget,
    table: typedTable(densityFixture('liter', TYPED_AT)),
    hints: [
      'Read the mass of the whole liter and the moles dissolved in it.',
      'Compare the mass of the solution with the mass of water that molality asks for.',
      'The mass of the liter is made of two parts, and one of them can be worked out from moles.'
    ],
    check: judgeNumber({
      entry: 'm', want: GLYCOL_M, tol: 0.015, none: 'Type the molality.',
      cases: [
        [4 / (GLYCOL_G / 1000), 'That divides by the whole solution. Molality uses the water alone.'],
        [4, 'That is the molarity again. One liter of this solution does not hold one kilogram of water.'],
        [GLYCOL_M / 1000, 'The size is right with grams of water. Molality uses kilograms.']
      ],
      other: 'Find the mass of $\\ce{C2H6O2}$ in the liter, take it from the mass of the liter, and divide the moles by the kilograms left.'
    }),
    reward: {
      log: `$4.00\\,${MOLAR}$ is $5.12\\,${MOLAL}$ here.`,
      title: 'Taking Out the Solute',
      body: 'Of the 1030 g in the liter, 248 g is the solute. Only 782 g is water, so the moles for each kilogram of water come out higher than the moles for each liter.',
      math: {
        find: 'the molality of the antifreeze',
        steps: [
          { tex: '(4.00\\text{ mol})\\left(\\hl{62.07}\\,\\frac{\\text{g}}{\\text{mol}}\\right) = 248\\text{ g}', say: 'Find the mass of the solute in the liter.' },
          { tex: '1030 - \\hl{248} = 782\\text{ g} = \\hl{0.782\\text{ kg}}', say: 'Take it from the mass of the liter to get the water.' },
          { tex: `\\frac{4.00\\text{ mol}}{\\hl{0.782\\text{ kg}}} = \\hl{5.12\\,${MOLAL}}`, say: 'Divide moles by kilograms of water.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-percent',
    title: 'Fifty and Fifty',
    briefing: {
      speaker: SPEAKER,
      body: 'Percent by volume is the volume of solute over the volume of the finished solution. Percent by mass does the same with masses.'
    },
    prompt: 'What is the percent by volume of ethanol in the mixture?',
    entry: { id: 'pct', label: 'Ethanol by volume', unit: '%' },
    widget,
    table: typedTable(mixVolumeFixture('mixing', TYPED_AT)),
    hints: [
      'Read the volumes with the liquids apart, then tap "Mixed".',
      'Compare the volume of the mixture with the two volumes added together.',
      'The bottom of the fraction is the volume that is really in the beaker.'
    ],
    check: judgeNumber({
      entry: 'pct', want: BY_VOLUME, tol: 0.008, none: 'Type the percent by volume.',
      cases: [
        [50, 'That takes the two volumes as adding up. Read the volume of the mixture.', 0.01],
        [BY_MASS, 'That is the percent by mass.', 0.01],
        [BY_VOLUME / 100, 'The size is right as a fraction. The entry is a percent.']
      ],
      other: 'Divide the ethanol\'s 50.0 mL by the volume of the mixture.'
    }),
    reward: {
      log: 'Volumes need not add: 50.0 mL and 50.0 mL made 96.4 mL.',
      title: 'Volume Went Missing',
      body: 'Ethanol and water pack more closely together than either does alone, so the mixture takes up less volume. The masses still add exactly, and by mass it is 44.2% ethanol.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-predict',
    title: 'Sugar in the Water',
    choice: guess.choice,
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Two flasks of water at 60 °C are closed, each with a gauge on the vapor above it. A lot of sugar is stirred into one of them, and sugar never evaporates.'
    },
    prompt: 'Predict: what happens to the water vapor pressure over the flask with sugar?',
    widget,
    table: choiceTable(guess, plaqueFixture('facts', 'Two flasks at 60 °C', { x: 74, y: 35 }, ['First flask: water', 'Second flask: the same water, with sugar dissolved', 'Only water can leave the liquid'], { w: 92, h: 30 })),
    hints: [
      'Picture the top layer of each liquid and what stands in it.',
      'Compare how many water molecules are at the surface of the two liquids.',
      'The pressure settles when molecules return as fast as they leave, so ask how often they leave each surface.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked for sugar in water.', title: 'Prediction Locked', body: 'Next, four solutions at 60 °C, each with its own pressure gauge.' }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-raoult',
    title: 'Less Water at the Surface',
    choice: follow.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Two solids that never evaporate are dissolved in water at 60 °C, in different amounts. The gauge reads the water vapor over each solution.'
    },
    get prompt() {
      const g = recall(QUEST_KEY), ask = 'What sets the vapor pressure over these solutions?';
      return GUESS[g] ? `You predicted "${GUESS[g]}". ${ask}` : ask;
    },
    widget,
    table: choiceTable(follow, loadFixture('load', CHOICE_AT)),
    hints: [
      'Tap all four solutions to fill in the table.',
      'Find two rows with nearly equal pressures, and two rows with equal masses.',
      'Whatever sets the pressure must be the same whenever the pressure is the same.'
    ],
    check: judgeCard({ right: 'x', before: state => ((state.table.fixtures.load.props.seen || []).length < 4 ? 'Fill in all four rows first.' : null), wrong: {
      mass: 'The first two rows have equal masses, 6.67 g, and different pressures.',
      kind: 'The last two rows hold different solids and read the same pressure.'
    } }),
    reward: {
      log: 'Raoult\'s law: $P_{\\text{water}} = x_{\\text{water}} P^{\\circ}_{\\text{water}}$.',
      title: 'Raoult\'s Law',
      body: 'At 0.80 water the pressure is 0.80 of pure water\'s, whichever solid is in it. That is Raoult\'s law: vapor pressure is the mole fraction of the liquid times its pressure when pure.',
      math: {
        find: 'the pressure over 15.0 g of urea in 18.0 g of water',
        steps: [
          { tex: '\\frac{15.0}{60.06} = 0.250\\text{ mol}, \\quad \\frac{18.0}{18.0} = 1.00\\text{ mol}', say: 'Turn both masses into moles.' },
          { tex: 'x_{\\text{water}} = \\frac{1.00}{1.00 + \\hl{0.250}} = \\hl{0.80}', say: 'Water\'s share of all the particles.' },
          { tex: 'P = (\\hl{0.80})(19.9\\text{ kPa}) = \\hl{15.9\\text{ kPa}}', say: 'Multiply the share by the pressure of pure water at this temperature.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-two',
    title: 'Two That Both Evaporate',
    briefing: {
      speaker: SPEAKER,
      body: 'Pentane and hexane are alike enough that each keeps to Raoult\'s law in a mixture. The pressure of the flask at 0.25 pentane was never written down.',
      worked: {
        find: 'the pressure at $x_{\\text{A}} = 0.60$ when pure A gives $40.0$ kPa and pure B $10.0$ kPa',
        steps: [
          { tex: 'P_{\\text{A}} = (\\hl{0.60})(40.0) = 24.0\\text{ kPa}', say: 'Each liquid gives its mole fraction times its own pure pressure.' },
          { tex: 'P_{\\text{B}} = (\\hl{0.40})(10.0) = 4.0\\text{ kPa}', say: 'The rest of the mixture is B.' },
          { tex: 'P = 24.0 + 4.0 = \\hl{28.0\\text{ kPa}}', say: 'The two vapors share the flask, so their pressures add.' }
        ]
      }
    },
    prompt: 'What is the total pressure over the mixture with 0.25 pentane?',
    entry: { id: 'P', label: 'Total pressure', unit: 'kPa' },
    widget,
    table: typedTable(duoFixture('duo', TYPED_AT)),
    hints: [
      'Read the pressure of each pure liquid, then see what the half-and-half mixture gives.',
      'Compare each vapor\'s pressure at 0.50 with the pressure of that liquid alone.',
      'If a quarter of the mixture is pentane, the other three quarters are hexane.'
    ],
    check: judgeNumber({
      entry: 'P', want: DUO_ASKED.P, tol: 0.015, none: 'Type the total pressure.',
      cases: [
        [DUO_ASKED.a, 'That is the pentane\'s share alone. Hexane evaporates too.'],
        [0.25 * 20.2 + 0.75 * 68.3, 'That has the two fractions the wrong way round. This mixture is mostly hexane.'],
        [DUO_ASKED.b, 'That is the hexane\'s share alone. Pentane evaporates too.']
      ],
      other: 'Take each mole fraction times that liquid\'s pure pressure, then add the two.'
    }),
    reward: {
      log: 'Two volatile liquids: $P = x_1P^{\\circ}_1 + x_2P^{\\circ}_2$.',
      title: 'Two Shares, Added',
      body: 'A quarter of the mixture gives a quarter of pentane\'s pressure, and three quarters give three quarters of hexane\'s. Together they come to 32.2 kPa.',
      math: {
        find: 'the pressure over the mixture',
        steps: [
          { tex: 'P_{\\text{pentane}} = (\\hl{0.25})(68.3) = 17.1\\text{ kPa}', say: 'Mole fraction times pure pressure.' },
          { tex: 'P_{\\text{hexane}} = (\\hl{0.75})(20.2) = 15.2\\text{ kPa}', say: 'The same for the other three quarters.' },
          { tex: 'P = 17.1 + 15.2 = \\hl{32.2\\text{ kPa}}', say: 'Add the two, keeping the extra digits until the end.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-richer',
    title: 'What Is in the Vapor',
    briefing: {
      speaker: SPEAKER,
      body: 'In a gas, each part\'s share of the pressure is its share of the molecules. Boiling a mixture and condensing its vapor again and again is fractional distillation.'
    },
    prompt: 'What is the mole fraction of pentane in the vapor?',
    entry: { id: 'y', label: '$x_{\\text{pentane}}$ in the vapor', unit: '' },
    widget,
    table: typedTable(duoFixture('duo', TYPED_AT, { mode: 'vapor', title: 'The mixture and its vapor' })),
    hints: [
      'Read the pressure of each vapor and the total.',
      'Compare the liquid\'s share of pentane with the look of the vapor above it.',
      'Two gases in one flask have pressures in the same ratio as their numbers of molecules.'
    ],
    check: judgeNumber({
      entry: 'y', want: DUO_ASKED.y, tol: 0.03, none: 'Type the mole fraction in the vapor.',
      cases: [
        [0.25, 'That is the liquid. The two do not evaporate equally easily.'],
        [1 - DUO_ASKED.y, 'That is the hexane in the vapor.'],
        [DUO_ASKED.a / DUO_ASKED.b, 'That is pentane for each hexane. A mole fraction divides by the total.', 0.02]
      ],
      other: 'Divide the pressure of the pentane by the total pressure.'
    }),
    reward: {
      log: 'Vapor over 0.25 pentane is 0.53 pentane.',
      title: 'Richer in the Lighter One',
      body: 'Pentane is a quarter of the liquid and over half of the vapor. Condensing that vapor and boiling it again makes it richer still, which is fractional distillation.',
      math: {
        find: 'the vapor\'s mole fraction, and what a second boil gives',
        steps: [
          { tex: 'x_{\\text{vapor}} = \\frac{P_{\\text{pentane}}}{P} = \\frac{\\hl{17.1}}{\\hl{32.2}} = \\hl{0.53}', say: 'Its share of the pressure is its share of the molecules.' },
          { tex: 'P = (\\hl{0.53})(68.3) + (0.47)(20.2) = 45.7\\text{ kPa}', say: 'Condense that vapor. It is a new liquid with 0.53 pentane, and it has its own vapor pressure.' },
          { tex: 'x_{\\text{vapor}} = \\frac{36.2}{45.7} = \\hl{0.79}', say: 'The second vapor is over three quarters pentane.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-pairs',
    title: 'Off the Line',
    briefing: {
      speaker: SPEAKER,
      body: 'Raoult\'s straight line holds when unlike molecules attract each other as strongly as like ones do. Three flasks of mixed liquids lost their labels, but their pressures were measured.'
    },
    prompt: 'Which pair of liquids is in each flask?',
    widget,
    table: matterTable({
      bounds: { w: 148, h: 86 }, recorder: { at: { x: 144, y: 81 }, size: { w: 5, h: 3.4 } },
      pieces: [
        stmt('low', 'Chloroform and acetone', { x: 27, y: 63 }),
        stmt('steady', 'Pentane and hexane', { x: 74, y: 63 }),
        stmt('high', 'Ethanol and hexane', { x: 121, y: 63 })
      ],
      fixtures: [devFixture('dev', { x: 74, y: 28.5 })],
      zones: { slots: [1, 2, 3].map((n, i) => ({ id: `f${n}`, label: `Flask ${n}`, at: { x: 27 + i * 47, y: 78 }, size: { w: 36, h: 9 } })) }
    }),
    hints: [
      'Tap each flask and see whether its points lie above, on, or below the dashed line.',
      'Compare the attractions between unlike molecules in each pair with the attractions each liquid had on its own.',
      'Molecules held more tightly in the mixture leave it less often, and molecules held more loosely leave it more often.'
    ],
    check(state) {
      const got = ['f1', 'f2', 'f3'].map(z => inSlot(state, z));
      if (got.includes(null)) return { ok: false, notYet: true, msg: 'Put a pair in each of the three slots.' };
      if (got[1] !== 'steady') return { ok: false, msg: 'Flask 2 sits on the line. That needs two liquids whose molecules attract each other as they attract their own kind.' };
      if (got[0] !== 'low') return { ok: false, msg: 'Flask 3 reads above the line: its molecules leave more easily mixed than apart. Think which pair breaks up hydrogen bonds.' };
      return { ok: true };
    },
    reward: {
      log: 'Stronger attractions in the mixture: below the line. Weaker: above it.',
      title: 'Held Tighter, Held Looser',
      body: 'Chloroform\'s hydrogen is drawn to acetone\'s oxygen, so fewer molecules leave, and hexane gets between ethanol\'s hydrogen bonds, so more leave. Pentane and hexane hardly notice the swap.'
    }
  }
];

export const DEBRIEF = {
  title: 'Mole Fraction and Vapor Settled',
  body: 'Molarity, molality, percent and mole fraction all say how much is dissolved, each over a different whole. Mole fraction is the one a vapor follows, and the vapor over two liquids is richer in the one that evaporates more easily.'
};

export const SOLUTIONS = [
  [dial('mix', 'mix', 3), typed('x', '0.40')],
  [dial('warm', 't', 3), put('molar')],
  [typed('m', '5.12')],
  [dial('mixing', 'go', 2), typed('pct', '51.9')],
  [put('less')],
  [dial('load', 'run', 2), dial('load', 'run', 3), dial('load', 'run', 4), put('x')],
  [dial('duo', 'x', 2), typed('P', '32.2')],
  [typed('y', '0.53')],
  [dial('dev', 'fl', 3), put('low', 'slot:f1'), put('steady', 'slot:f2'), put('high', 'slot:f3')]
];

export const MISSES = [
  [dial('mix', 'mix', 3), typed('x', '0.667')],
  [put('both')],
  [typed('m', '3.88')],
  [typed('pct', '50')],
  [],
  [dial('load', 'run', 2), dial('load', 'run', 3), dial('load', 'run', 4), put('mass')],
  [typed('P', '17.1')],
  [typed('y', '0.25')],
  [put('high', 'slot:f1'), put('steady', 'slot:f2'), put('low', 'slot:f3')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { x: fractionOf(COUNTS[2]), molality: GLYCOL_M, volume: BY_VOLUME, P: DUO_ASKED.P, y: DUO_ASKED.y };
