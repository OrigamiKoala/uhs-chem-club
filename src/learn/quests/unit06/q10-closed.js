/**
 * Unit 6 · Bench 9 — Closed Containers (q10-closed), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, MIR-3).
 *
 * A liquid and its vapor with nowhere to go. Nine stages:
 *   1  PREDICT: 5 g and 20 g of water sealed in equal flasks, liquid left in both; whose vapor pressure is higher?
 *   2  TEST, TYPED: the least water that keeps the full vapor pressure     -> is there enough liquid, or is it all gone?
 *   3  warm one small amount: the P-T graph that bends                     -> two rules, one on each side of the last drop
 *   4  TYPED: push a piston on a vapor until the first drop                -> gas law up to the vapor pressure, then level
 *   5  TYPED: ln P against 1/T                                             -> heat of vaporization from the slope
 *   6  TYPED: a boiling point under a lower outside pressure
 *   7  TYPED: entropy of vaporization at the boiling point                 -> the two phases have equal G there
 *   8  press liquid carbon dioxide until it freezes                        -> the lean of the solid-liquid line gives the denser phase
 *   9  SEALED: sulfur, two solids, three triple points                     -> rank by density from the same rule
 *
 * Every number is `engine/matterdata-closed.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { matterTable, stmt, plaqueFixture, closedFlaskFixture, vpistonFixture, boilpotFixture, pressCellFixture, lineplotFixture } from '../../table/kits/matter.js';
import { LEAST_MASS, FIRST_DROP, ETHANOL, ETHANOL_PTS, TB_70, DS_VAP, PISTON } from '../../engine/matterdata-closed.js';
import { choiceShape, picked, near, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';

const QUEST_KEY = 'unit06/q10-closed';
const GUESS = { more: 'The 20 g flask is higher', less: 'The 5 g flask is higher', same: 'The two are equal' };
const SPEAKER = 'Vess';
const KJ = '\\frac{\\text{kJ}}{\\text{mol}}';
const JK = '\\frac{\\text{J}}{\\text{mol}\\cdot\\text{K}}';
const GAS_KEY = [['P', 'pressure of the vapor, in kPa'], ['V', 'volume, in L'], ['n', 'moles of vapor'], ['R', 'gas constant, $8.314\\,\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$'], ['T', 'temperature, in K']];
const CC_KEY = [['P', 'vapor pressure'], ['\\Delta H_{\\text{vap}}', 'heat of vaporization'], ['R', 'gas constant, $8.314\\,\\frac{\\text{J}}{\\text{mol}\\cdot\\text{K}}$'], ['T', 'temperature, in K']];

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bClausius.Clapeyron equation\b/i, introducedAt: 5 },
  { term: /\bentropy of vaporization\b/i, introducedAt: 7 },
  { term: /\brhombic\b/i, introducedAt: 9 },
  { term: /\bmonoclinic\b/i, introducedAt: 9 }
];

export const BUILDS_ON = ['unit06/q3-boil', 'unit06/q5-crossing', 'unit04/q3-ideal'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const choiceTable = spec => ({ ...matterTable(spec), bounds: { w: CHOICE_BOUNDS.w, h: CHOICE_BOUNDS.h }, recorder: CHOICE_BOUNDS.recorder });
const typedTable = fixture => ({ ...matterTable({ fixtures: [fixture] }), bounds: { ...TYPED_BOUNDS }, recorder: { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } } });

const guess = choiceShape(stmt, [['more', GUESS.more], ['less', GUESS.less], ['same', GUESS.same]], 'My prediction');
const bend = choiceShape(stmt, [['gone', 'The last of the liquid evaporated'], ['boil', 'The water started to boil'], ['full', 'The flask could hold no more vapor']]);
const floats = choiceShape(stmt, [['sinks', 'It sinks'], ['floats', 'It floats'], ['same', 'It stays where it is put']]);

const lnPlot = () => lineplotFixture('plot', TYPED_AT, {
  title: 'Ethanol', mode: 'slope', pts: ETHANOL_PTS, names: ['1', '2', '3', '4', '5'],
  graph: { xr: [2.95, 3.45], yr: [1.4, 4.2], xTicks: [3.0, 3.1, 3.2, 3.3, 3.4].map(v => [v, v.toFixed(1)]), yTicks: [1.5, 2, 2.5, 3, 3.5, 4].map(v => [v, v.toFixed(1)]), xLabel: '$\\frac{1}{T}$, $10^{-3}\\,\\frac{1}{\\text{K}}$', yLabel: '$\\ln\\,P$, $P$ in kPa' },
  xSym: '\\tfrac{1}{T}', ySym: '\\ln\\,P', xUnit: 'in $10^{-3}\\,\\frac{1}{\\text{K}}$'
});

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Two Sealed Flasks',
    choice: guess.choice,
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Two equal flasks start with no air inside. One gets 5 g of water and the other 20 g, both are sealed at $60\\,^\\circ\\text{C}$, and liquid is left in each.'
    },
    prompt: 'Predict: which flask ends with the higher pressure?',
    widget,
    table: choiceTable({
      pieces: guess.pieces, zones: guess.zones,
      fixtures: [plaqueFixture('flasks', 'Two flasks, 10.0 L each', { x: 74, y: 36 }, ['First flask: 5 g of water', 'Second flask: 20 g of water', 'Both at $60\\,^\\circ\\text{C}$, with liquid left'], { w: 88, h: 30 })]
    }),
    hints: [
      'Look at what the two flasks share and at what differs.',
      'Compare how often molecules leave each square centimeter of the two water surfaces.',
      'The pressure settles when molecules return as fast as they leave, so think about what sets each of those rates.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked for the two flasks.', title: 'Prediction Locked', body: 'Next, five amounts of water in the same flask at the same temperature.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-least',
    title: 'Enough Water, or Too Little',
    briefing: {
      speaker: SPEAKER,
      body: 'While any liquid is left, the vapor pressure depends only on temperature. If the water runs out first, the flask holds an ordinary gas at a lower pressure.',
      worked: {
        find: 'the least water for full vapor pressure, $7.4$ kPa, in $5.00$ L at $313$ K',
        steps: [
          { tex: 'n = \\frac{PV}{RT}', say: 'At the least amount, all of it is vapor at the full vapor pressure.' },
          { tex: 'n = \\frac{\\hl{7.4} \\times \\hl{5.00}}{8.314 \\times \\hl{313}} = 0.0142\\text{ mol}', say: 'Put in the vapor pressure, the volume and the temperature in kelvin.' },
          { tex: 'm = 0.0142 \\times 18.02 = \\hl{0.26\\text{ g}}', say: 'Multiply by the molar mass of water.' }
        ]
      }
    },
    get prompt() {
      const g = recall(QUEST_KEY);
      const ask = 'What is the least mass of water that gives this flask its highest pressure?';
      return g && GUESS[g] ? `You predicted "${GUESS[g]}". ${ask}` : ask;
    },
    entry: { id: 'mass', label: 'Least mass of water', unit: 'g' },
    widget,
    table: typedTable(closedFlaskFixture('flask', TYPED_AT)),
    hints: [
      'Step through the five amounts and read the pressure and whether liquid is left.',
      'Compare the amounts that leave liquid behind with the amounts that do not.',
      'At the least amount that works, every molecule is vapor at the highest pressure you read, so the gas law gives the moles.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'mass');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type the least mass of water.' };
      if (near(v, LEAST_MASS, 0.02)) return { ok: true };
      if (near(v, LEAST_MASS / 18.015, 0.03)) return { ok: false, msg: 'That is the number of moles. The entry is in grams.' };
      if (near(v, 1.5, 0.01)) return { ok: false, msg: '1.5 g leaves some liquid behind, so a little less would still be enough.' };
      if (near(v, LEAST_MASS * 333.15 / 60, 0.03)) return { ok: false, msg: 'The temperature has to be in kelvin.' };
      return { ok: false, msg: 'Use the highest pressure on the bench, the 10.0 L volume and the temperature in kelvin in $PV = nRT$.' };
    },
    reward: {
      log: 'With liquid left, 5 g and 20 g give the same pressure.',
      title: 'The Extra Water Does Not Count',
      get body() {
        const lead = recall(QUEST_KEY) === 'same' ? 'Your prediction held. ' : '';
        return `${lead}5 g and 20 g both read 19.9 kPa, and only 1.29 g of either is vapor, so extra liquid adds no pressure. Below 1.29 g there is no liquid left to keep it up.`;
      },
      math: {
        find: 'the least water that keeps the full vapor pressure',
        key: GAS_KEY,
        steps: [
          { tex: 'n = \\frac{PV}{RT}', say: 'At the least amount, the last drop has just gone, so every molecule is vapor.' },
          { tex: 'n = \\frac{\\hl{19.9} \\times \\hl{10.0}}{8.314 \\times \\hl{333}} = 0.0719\\text{ mol}', say: 'Put in the highest pressure, the volume and the temperature in kelvin.' },
          { tex: 'm = 0.0719 \\times 18.02 = \\hl{1.29\\text{ g}}', say: 'Multiply by the molar mass of water.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-bend',
    title: 'The Graph That Bends',
    choice: bend.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'The same flask now holds exactly 1.00 g of water. Each temperature you pick adds a point to the graph.'
    },
    prompt: 'What happened in the flask at the bend in the graph?',
    widget,
    table: choiceTable({ pieces: bend.pieces, zones: bend.zones, fixtures: [closedFlaskFixture('flask', CHOICE_AT, { mode: 'heat' })] }),
    hints: [
      'Visit every temperature, and read the mass of liquid under the graph each time.',
      'Compare the flask at the points on the steep part with the flask at the points on the shallow part.',
      'Ask where new vapor comes from while the pressure climbs fast, and when that supply ends.'
    ],
    check(state) {
      const card = picked(state);
      if (!card) return { ok: false, notYet: true, msg: 'Choose what happened.' };
      if ((state.table.fixtures.flask.props.seen || []).length < 4) return { ok: false, notYet: true, msg: 'Visit more temperatures, so the bend shows on the graph.' };
      if (card.id === 'boil') return { ok: false, msg: 'In a sealed flask the vapor pushes back on the liquid as hard as its vapor pressure, so it never boils.' };
      if (card.id === 'full') return { ok: false, msg: 'A flask at a higher temperature can hold more vapor, not less. Read the liquid past the bend.' };
      return { ok: true };
    },
    reward: {
      log: 'Bend at $54\\,^\\circ\\text{C}$: the last liquid is gone.',
      title: 'Two Rules, One Graph',
      body: 'Up to 54 °C, heating both adds vapor and speeds it up, so pressure climbs steeply. After the last drop, the same molecules only move faster, and the graph follows the gas law.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-piston',
    title: 'The First Drop',
    briefing: {
      speaker: SPEAKER,
      body: 'This cylinder starts with water vapor only: 10.0 L at 8.0 kPa. The temperature is held at $60\\,^\\circ\\text{C}$, where the vapor pressure of water is 19.9 kPa.'
    },
    prompt: 'As the piston goes down, at what volume does the first drop of liquid form?',
    entry: { id: 'vol', label: 'Volume at the first drop', unit: 'L' },
    widget,
    table: typedTable(vpistonFixture('cyl', TYPED_AT)),
    hints: [
      'Try every volume and watch what the pressure does on the graph.',
      'Compare the pressures at the large volumes with the pressures at the two smallest.',
      'Until the first drop, the amount of gas and the temperature do not change, so pressure times volume stays the same.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'vol');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type the volume at the first drop.' };
      if (near(v, FIRST_DROP, 0.015)) return { ok: true };
      if (near(v, 3, 0.01)) return { ok: false, msg: 'At 3 L there is already liquid in the cylinder. The first drop came earlier.' };
      if (near(v, 5, 0.01)) return { ok: false, msg: 'At 5 L the pressure is still below 19.9 kPa, so all the water is vapor.' };
      return { ok: false, msg: 'Find the volume at which this vapor, by the gas law, would just reach 19.9 kPa.' };
    },
    reward: {
      log: 'First drop at 4.02 L, then the pressure stays level.',
      title: 'As Far as It Goes',
      body: 'Pressing the vapor raised its pressure only as far as 19.9 kPa. From there, pressing further turns vapor into liquid, and the pressure on the graph stays level.',
      math: {
        find: 'the volume at which the vapor reaches its vapor pressure',
        steps: [
          { tex: 'P_1V_1 = P_2V_2', say: 'The temperature and the amount of vapor do not change before the first drop.' },
          { tex: '\\hl{8.0} \\times \\hl{10.0} = \\hl{19.9} \\times V_2', say: 'Put in the start, and the vapor pressure as the end.' },
          { tex: `V_2 = \\frac{80}{19.9} = \\hl{4.02\\text{ L}}`, say: 'Divide. Below this volume, some of the vapor has to condense.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-slope',
    title: 'A Straight Line From a Curve',
    briefing: {
      speaker: SPEAKER,
      body: 'Vapor pressure curves upward with temperature, but $\\ln\\,P$ against $\\frac{1}{T}$ is a straight line. Its slope is $-\\frac{\\Delta H_{\\text{vap}}}{R}$: the Clausius-Clapeyron equation.',
      worked: {
        find: 'the heat of vaporization when $\\ln\\,P$ falls by $1.20$ as $\\frac{1}{T}$ rises by $0.300 \\times 10^{-3}\\,\\frac{1}{\\text{K}}$',
        steps: [
          { tex: '\\text{slope} = \\frac{-1.20}{0.300 \\times 10^{-3}} = -4000\\text{ K}', say: 'Divide the rise by the run.' },
          { tex: '-\\frac{\\Delta H_{\\text{vap}}}{R} = \\hl{-4000\\text{ K}}', say: 'Set it equal to what the slope stands for.' },
          { tex: `\\Delta H_{\\text{vap}} = 4000 \\times 8.314 = \\hl{33.3\\,${KJ}}`, say: 'Multiply by the gas constant, then change joules to kilojoules.' }
        ]
      }
    },
    prompt: 'What is the heat of vaporization of ethanol?',
    entry: { id: 'dh', label: '$\\Delta H_{\\text{vap}}$', unit: `$${KJ}$` },
    widget,
    table: typedTable(lnPlot()),
    hints: [
      'Pick two points that are far apart, and read the rise and the run between them.',
      'Compare the sign of the slope with the sign in front of $\\frac{\\Delta H_{\\text{vap}}}{R}$.',
      'The slope is a temperature in kelvin, and the gas constant turns it into an energy per mole.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'dh');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type the heat of vaporization.' };
      const want = ETHANOL.dH / 1000;
      if (near(v, want, 0.03)) return { ok: true };
      if (near(v, -want, 0.03)) return { ok: false, msg: 'The size is right. Pulling molecules apart takes in energy, and the minus sign is already in the equation.' };
      if (near(v, want * 1000, 0.03)) return { ok: false, msg: 'That is in joules per mole. The entry is in kilojoules per mole.' };
      if (near(v, 5.04, 0.03) || near(v, 5040, 0.03)) return { ok: false, msg: 'That is the slope alone. It still has to be multiplied by the gas constant.' };
      return { ok: false, msg: 'Divide the rise by the run, keep the $10^{-3}$ on the run, then multiply by $R$ in joules.' };
    },
    reward: {
      log: 'Ethanol: $\\Delta H_{\\text{vap}} = 41.9\\,\\frac{\\text{kJ}}{\\text{mol}}$.',
      title: 'Heat From a Slope',
      body: 'The Clausius-Clapeyron equation read a heat from pressures alone. No heater was needed: the steeper the line, the more energy it takes to pull the molecules apart.',
      math: {
        find: 'the heat of vaporization of ethanol from the slope',
        key: CC_KEY,
        steps: [
          { tex: '\\ln P = -\\frac{\\Delta H_{\\text{vap}}}{R}\\cdot\\frac{1}{T} + C', say: 'This is a straight line in $\\frac{1}{T}$, with the heat of vaporization in its slope.' },
          { tex: '\\text{slope} = \\frac{\\hl{-2.06}}{\\hl{0.409 \\times 10^{-3}}} = -5040\\text{ K}', say: 'Divide the rise by the run between the first and last points.' },
          { tex: `\\Delta H_{\\text{vap}} = 5040 \\times 8.314 = \\hl{41.9\\,${KJ}}`, say: 'Multiply by the gas constant and change joules to kilojoules.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-boil',
    title: 'Boiling Under Less Pressure',
    briefing: {
      speaker: SPEAKER,
      body: 'A liquid boils once its vapor pressure equals the pressure outside. The same line, written between two temperatures, is $\\ln\\frac{P_2}{P_1} = \\frac{\\Delta H_{\\text{vap}}}{R}\\left(\\frac{1}{T_1} - \\frac{1}{T_2}\\right)$.'
    },
    prompt: 'At what temperature does ethanol boil when the outside pressure is 70.0 kPa?',
    entry: { id: 'tb', label: 'Boiling point', unit: 'K' },
    widget,
    table: typedTable(boilpotFixture('pot', TYPED_AT)),
    hints: [
      'Read the boiling point at the first outside pressure and the heat of vaporization.',
      'Compare the two outside pressures, and decide whether the new boiling point must be higher or lower.',
      'At each boiling point the vapor pressure is the outside pressure, so both pairs of values sit on the same line.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'tb');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type the new boiling point in kelvin.' };
      if (Math.abs(v - TB_70) <= 0.7) return { ok: true };
      if (Math.abs(v - (TB_70 - 273.15)) <= 0.7) return { ok: false, msg: 'That is the right temperature in degrees Celsius. The entry is in kelvin.' };
      if (v > ETHANOL.Tb && v < 380) return { ok: false, msg: 'With less pressure outside, ethanol boils at a lower temperature. Check which pressure goes on top.' };
      if (near(v, ETHANOL.Tb * 70 / 101.3, 0.01)) return { ok: false, msg: 'Boiling points are not proportional to pressure. Use the equation with $\\ln$.' };
      return { ok: false, msg: 'Solve for $\\frac{1}{T_2}$ first, with $\\Delta H_{\\text{vap}}$ in joules, then turn it over.' };
    },
    reward: {
      log: 'Ethanol boils at 342.6 K under 70.0 kPa.',
      title: 'A Lower Boiling Point',
      body: 'Outside pressure fell by nearly a third, but the boiling point fell by only 9 K. Vapor pressure climbs so fast with temperature that a few degrees make up the difference.',
      math: {
        find: 'the boiling point of ethanol under 70.0 kPa',
        key: CC_KEY,
        steps: [
          { tex: '\\ln\\frac{70.0}{101.3} = \\frac{41\\,900}{8.314}\\left(\\frac{1}{351.4} - \\frac{1}{T_2}\\right)', say: 'Put in the two pressures, the known boiling point and the heat in joules.' },
          { tex: '\\hl{-7.33 \\times 10^{-5}} = \\frac{1}{351.4} - \\frac{1}{T_2}', say: 'Work out the logarithm, $-0.370$, and divide by $5040$.' },
          { tex: '\\frac{1}{T_2} = 2.846 \\times 10^{-3} + 7.33 \\times 10^{-5} = \\hl{2.919 \\times 10^{-3}}', say: 'Solve for one over the new temperature.' },
          { tex: 'T_2 = \\hl{342.6\\text{ K}}', say: 'Turn it over.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-entropy',
    title: 'Entropy at the Boiling Point',
    briefing: {
      speaker: SPEAKER,
      body: 'At its boiling point, a liquid and its vapor can sit side by side with neither one growing. Neither direction is favored, so $\\Delta G = 0$ there.'
    },
    prompt: 'What is the entropy of vaporization of ethanol at 351.4 K?',
    entry: { id: 'ds', label: '$\\Delta S_{\\text{vap}}$', unit: `$${JK}$` },
    widget,
    table: typedTable(plaqueFixture('facts', 'Ethanol at its boiling point', TYPED_AT, ['$\\ce{C2H5OH(l) <=> C2H5OH(g)}$', `$\\Delta H_{\\text{vap}} = 41.9\\,${KJ}$`, '$T = 351.4$ K at $101.3$ kPa', '$\\Delta G = \\Delta H - T\\Delta S$'], { w: 92, h: 44 })),
    hints: [
      'Look at the last line on the plate, and at what the briefing says about $\\Delta G$.',
      'Compare the size of $\\Delta H$ with the size of $T\\Delta S$ when neither phase is favored.',
      'With $\\Delta G$ at zero, the equation has only one unknown left, and entropy is given in joules.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ds');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type the entropy of vaporization.' };
      if (near(v, DS_VAP, 0.015)) return { ok: true };
      if (near(v, DS_VAP / 1000, 0.015)) return { ok: false, msg: 'That is in kilojoules. Entropy is asked for in joules per mole kelvin.' };
      if (near(v, -DS_VAP, 0.015)) return { ok: false, msg: 'A gas is far more spread out than its liquid, so its entropy is higher.' };
      if (near(v, 41900 / 78.3, 0.02)) return { ok: false, msg: 'The temperature has to be in kelvin.' };
      return { ok: false, msg: 'Set $\\Delta H - T\\Delta S$ equal to zero and solve for $\\Delta S$, with $\\Delta H$ in joules.' };
    },
    reward: {
      log: '$\\Delta S = \\frac{\\Delta H}{T}$ where two phases balance.',
      title: 'Balanced Phases',
      body: 'The entropy of vaporization is $119\\,\\frac{\\text{J}}{\\text{mol}\\cdot\\text{K}}$. At the boiling point $T\\Delta S$ equals $\\Delta H$, and one degree hotter it is larger, so vapor is favored.',
      math: {
        find: 'the entropy of vaporization of ethanol',
        steps: [
          { tex: '0 = \\Delta H - T\\Delta S', say: 'The two phases are balanced, so $\\Delta G$ is zero.' },
          { tex: '\\Delta S = \\hl{\\frac{\\Delta H}{T}}', say: 'Solve for the entropy change.' },
          { tex: `\\Delta S = \\frac{\\hl{41\\,900}}{\\hl{351.4}} = \\hl{119\\,${JK}}`, say: 'Put in the heat in joules and the temperature in kelvin.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-lean',
    title: 'Which Way the Line Leans',
    choice: floats.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'The cell holds carbon dioxide at 220 K, and the amber point shows where it stands on the phase diagram. A higher pressure always favors the phase with the smaller volume.'
    },
    prompt: 'What does solid $\\ce{CO2}$ do when it is dropped into liquid $\\ce{CO2}$?',
    widget,
    table: choiceTable({ pieces: floats.pieces, zones: floats.zones, fixtures: [pressCellFixture('cell', CHOICE_AT)] }),
    hints: [
      'Raise the pressure step by step and name the phase in the cell each time.',
      'Compare which phase is there at low pressure with which one is there at high pressure.',
      'The phase that pressure favors packs the same molecules into a smaller volume, so think about its density.'
    ],
    check(state) {
      const card = picked(state);
      if (!card) return { ok: false, notYet: true, msg: 'Choose what the solid does.' };
      if (card.id === 'floats') return { ok: false, msg: 'Ice does that in water. Here, pressing the liquid turned it into the solid.' };
      if (card.id === 'same') return { ok: false, msg: 'That needs equal densities, and then pressure would favor neither phase. Press the cell again.' };
      return { ok: true };
    },
    reward: {
      log: 'Line leans right: the solid is denser than the liquid.',
      title: 'Pressed Into a Solid',
      body: 'Pressing liquid $\\ce{CO2}$ froze it, so the solid packs tighter and sinks, and the line between them leans right. Water\'s line leans left, because ice takes up more space and floats.'
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-sulfur',
    title: 'Two Solids',
    briefing: {
      speaker: SPEAKER,
      body: 'Sulfur has two solid forms, rhombic and monoclinic, that stack the same $\\ce{S8}$ rings differently. Its diagram has three triple points.'
    },
    prompt: 'Of the liquid and the two solids, which is densest, and which is least dense?',
    widget,
    table: {
      ...matterTable({
        pieces: [stmt('rhombic', 'Rhombic solid', { x: 19, y: 69.5 }), stmt('monoclinic', 'Monoclinic solid', { x: 54, y: 69.5 }), stmt('liquid', 'Liquid', { x: 89, y: 69.5 })],
        fixtures: [pressCellFixture('cell', { x: 74, y: 32 }, { sys: 'sulfur' })],
        zones: { slots: [{ id: 'most', label: 'Densest', at: { x: 126, y: 68.2 }, size: { w: 34, h: 7 } }, { id: 'least', label: 'Least dense', at: { x: 126, y: 80.4 }, size: { w: 34, h: 7 } }] }
      }),
      bounds: { w: 148, h: 87.5 }, recorder: { at: { x: 19, y: 80 }, size: { w: 5, h: 3.4 } }
    },
    hints: [
      'Hold one temperature and step up through all four pressures.',
      'Compare the order in which the phases appear at the temperature that shows the most of them.',
      'Each step up in pressure can only move the sample to a phase with a smaller volume.'
    ],
    check(state) {
      const inSlot = z => Object.values(state.table.pieces).find(p => p.zone === `slot:${z}`)?.id;
      const most = inSlot('most'); const least = inSlot('least');
      if (!most || !least) return { ok: false, notYet: true, msg: 'Fill both places.' };
      if (most === 'rhombic' && least === 'liquid') return { ok: true };
      if (most === 'monoclinic') return { ok: false, msg: 'Press the monoclinic solid harder at the same temperature and see what it becomes.' };
      if (most === 'liquid') return { ok: false, msg: 'Press the liquid at $130\\,^\\circ\\text{C}$ and see what it becomes.' };
      return { ok: false, msg: 'The densest one is right. At $130\\,^\\circ\\text{C}$, which of the other two turns into the other when pressed?' };
    },
    reward: {
      log: 'Density: rhombic > monoclinic > liquid sulfur.',
      title: 'Reading a Strange Diagram',
      body: 'At 130 °C, pressing takes sulfur from vapor to liquid, monoclinic, then rhombic: each denser than the last. The rule from carbon dioxide holds for two solids as well.'
    }
  }
];

export const DEBRIEF = {
  title: 'Closed Containers Settled',
  body: 'While liquid is left, temperature alone sets the vapor pressure. Once it is gone, the gas law takes over. $\\ln\\,P$ against $\\frac{1}{T}$ gives the heat of vaporization, and pressure always favors the denser phase.'
};

/* ------------------------------------------------------------------ scripts of the player's own actions */

const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value } });
const visitAll = (fixture, name, n) => Array.from({ length: n }, (_, i) => dial(fixture, name, i + 1));

export const SOLUTIONS = [
  [put('same')],
  [dial('flask', 'pick', 5), typed('mass', '1.29')],
  [...visitAll('flask', 'pick', 7), put('gone')],
  [...visitAll('cyl', 'V', 6), typed('vol', '4.02')],
  [dial('plot', 'b', 5), typed('dh', '41.9')],
  [dial('pot', 'P', 2), typed('tb', '342.6')],
  [typed('ds', '119')],
  [dial('cell', 'pick', 4), put('sinks')],
  [dial('cell', 'pick', 4), put('rhombic', 'slot:most'), put('liquid', 'slot:least')]
];

export const MISSES = [
  [],
  [typed('mass', '0.0719')],
  [...visitAll('flask', 'pick', 7), put('boil')],
  [typed('vol', '3')],
  [dial('plot', 'b', 5), typed('dh', '-41.9')],
  [typed('tb', '69.5')],
  [typed('ds', '0.119')],
  [dial('cell', 'pick', 4), put('floats')],
  [put('monoclinic', 'slot:most'), put('liquid', 'slot:least')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { LEAST_MASS, FIRST_DROP, TB_70, DS_VAP, PISTON };
