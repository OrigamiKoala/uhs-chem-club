/**
 * Unit 8 · Bench 9 — ΔG at Any Moment (q9-slope), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, TEE-1).
 *
 * Free energy away from standard conditions, and what K at several temperatures says about ΔH° and ΔS°. Eight stages:
 *   1  PREDICT: as product builds up, what does ΔG do?
 *   2  TEST: a gauge of ΔG over five mixtures; place three vessels        -> the sign of ΔG is Q against K
 *   3  TYPED: ΔG of a mixture whose ΔG° is positive                       -> a positive ΔG° still makes product
 *   4  TYPED: K from pressures at the last of four temperatures
 *   5  three lines of ln K against 1/T: which reaction gives out heat?
 *   6  TYPED: ΔH° from the slope
 *   7  TYPED: ΔS° from the line carried back to 1/T = 0
 *   8  SEALED, TYPED: the temperature at which a kiln's K is 1
 *
 * Every number is `engine/eqdata-slope.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { stmt } from '../../table/kits/heat.js';
import { pansTable } from '../../table/kits/pans.js';
import { gvesselFixture, bulbsFixture, kilnFixture, lineplotFixture } from '../../table/kits/pans-slope.js';
import { NOX, DG0, DG_ASK, K_ASK, LNK_PTS, T_LIME } from '../../engine/eqdata-slope.js';
import { choiceShape, picked, near, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';
import { INKS } from '../../table/kits/graph-draw.js';

const QUEST_KEY = 'unit08/q9-slope';
const GUESS = { rises: '$\\Delta G$ rises', falls: '$\\Delta G$ falls', same: '$\\Delta G$ stays the same' };
const SPEAKER = 'Vess';
const KJ = '\\frac{\\text{kJ}}{\\text{mol}}';
const JK = '\\frac{\\text{J}}{\\text{mol}\\cdot\\text{K}}';
const LINE_KEY = [['K', 'equilibrium constant'], ['\\Delta H^\\circ', 'standard enthalpy change'], ['\\Delta S^\\circ', 'standard entropy change'], ['R', 'gas constant, $8.314\\,\\frac{\\text{J}}{\\text{mol}\\cdot\\text{K}}$'], ['T', 'temperature, in K']];

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bvan ['’]t Hoff equation\b/i, introducedAt: 6 }
];

export const BUILDS_ON = ['unit08/q8-free', 'unit05/q7-gibbs'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => pansTable({ fixtures: [fixture] }, { ...TYPED_BOUNDS, recorder: { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } } });

/** A typed number that may be negative, whichever minus sign was typed. */
function signedEntry(table, id) {
  const t = String(table.entries?.[id] ?? '').trim().replace('−', '-');
  return t === '' ? NaN : entryNumber({ entries: { [id]: t } }, id);
}

const guess = choiceShape(stmt, [['rises', GUESS.rises], ['falls', GUESS.falls], ['same', GUESS.same]], 'My prediction');
const lines = choiceShape(stmt, [['a', 'Line A'], ['b', 'Line B'], ['c', 'Line C']]);

const X_LABEL = '$\\frac{1}{T}$, $10^{-3}\\,\\frac{1}{\\text{K}}$';
const GRAPH = { xr: [2.8, 3.75], yr: [-5, 2], xTicks: [2.8, 3.0, 3.2, 3.4, 3.6].map(v => [v, v.toFixed(1)]), yTicks: [-4, -2, 0, 2].map(v => [v, String(v).replace('-', '−')]), xLabel: X_LABEL, yLabel: '$\\ln\\,K$' };
const plot = mode => lineplotFixture('plot', TYPED_AT, {
  title: '$\\ln K$', mode, pts: LNK_PTS, names: ['1', '2', '3', '4'], graph: GRAPH, yDigits: mode === 'intercept' ? 1 : 2,
  wide: { xr: [0, 3.9], yr: [-6, 24], xTicks: [0, 1, 2, 3], yTicks: [-5, 0, 5, 10, 15, 20].map(v => [v, String(v).replace('-', '−')]) },
  xSym: '\\tfrac{1}{T}', ySym: '\\ln\\,K', xUnit: 'in $10^{-3}\\,\\frac{1}{\\text{K}}$'
});

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Free Energy on the Way',
    choice: guess.choice,
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: '$\\Delta G^\\circ$ describes one mixture only, with every gas at 1 atm. $\\Delta G$ describes the mixture in front of you, and this vessel starts with $\\ce{N2O4}$ alone.'
    },
    prompt: 'Predict: as $\\ce{NO2}$ builds up in the vessel, what does $\\Delta G$ do?',
    widget,
    table: pansTable({
      pieces: guess.pieces, zones: guess.zones,
      fixtures: [gvesselFixture('vessel', CHOICE_AT, { title: 'Sealed vessel', start: true })]
    }, CHOICE_BOUNDS),
    // The vessel before any of it reacts: watching it run here would answer the prediction.
    leadIn: true,
    hints: [
      'Look at how the vessel starts and at how it ends.',
      'Compare how far the mixture is from equilibrium at the start with how far it is later.',
      '$\\Delta G$ measures how strongly the reaction is still favored, so ask what is left of that when nothing more changes.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked for $\\Delta G$ on the way.', title: 'Prediction Locked', body: 'Next, a gauge that reads the free energy change of five mixtures of the same two gases.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-sign',
    title: 'Which Way From Here',
    briefing: {
      speaker: SPEAKER,
      body: 'The gauge reads $\\Delta G$ for five mixtures at 298 K, from the least $\\ce{NO2}$ to the most. The three vessels to sort are at the same temperature.'
    },
    get prompt() {
      const g = recall(QUEST_KEY);
      const ask = 'Which way does each vessel react?';
      return g && GUESS[g] ? `You predicted "${GUESS[g]}". ${ask}` : ask;
    },
    widget,
    table: pansTable({
      pieces: [stmt('hi', '$Q = 3.0$', { x: 22, y: 69 }), stmt('lo', '$Q = 0.020$', { x: 59, y: 69 }), stmt('eq', '$Q = 0.144$', { x: 96, y: 69 })],
      fixtures: [gvesselFixture('gauge', { x: 74, y: 32 })],
      zones: {
        slots: [
          { id: 'fwd', label: 'Makes more $\\ce{NO2}$', at: { x: 26, y: 80 }, size: { w: 40, h: 9 } },
          { id: 'rest', label: 'No change overall', at: { x: 74, y: 80 }, size: { w: 40, h: 9 } },
          { id: 'rev', label: 'Makes more $\\ce{N2O4}$', at: { x: 122, y: 80 }, size: { w: 40, h: 9 } }
        ]
      }
    }, { w: 148, h: 88.4, recorder: { at: { x: 140, y: 69.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Step through the five mixtures and write down $Q$ and $\\Delta G$ for each.',
      'Compare the mixtures with a negative $\\Delta G$, the one at zero and those with a positive $\\Delta G$.',
      'The mixture at zero has its $Q$ equal to $K$, so each vessel can be placed by comparing its $Q$ with that one.'
    ],
    check(state) {
      const inSlot = z => Object.values(state.table.pieces).find(p => p.zone === `slot:${z}`)?.id;
      const got = { fwd: inSlot('fwd'), rest: inSlot('rest'), rev: inSlot('rev') };
      if (!got.fwd || !got.rest || !got.rev) return { ok: false, notYet: true, msg: 'Place all three vessels.' };
      if (got.fwd === 'lo' && got.rest === 'eq' && got.rev === 'hi') return { ok: true };
      if (got.rest !== 'eq') return { ok: false, msg: 'Find the mixture whose gauge reads zero, and read its $Q$.' };
      return { ok: false, msg: 'A negative $\\Delta G$ favors the reaction as written. Which $Q$ values gave one?' };
    },
    reward: {
      log: '$Q < K$: $\\Delta G < 0$. $Q > K$: $\\Delta G > 0$.',
      title: 'The Sign Points to Equilibrium',
      get body() {
        const lead = recall(QUEST_KEY) === 'rises' ? 'Your prediction held. ' : '';
        return `${lead}As product builds up, $Q$ grows and $\\Delta G$ rises to zero, which it reaches where $Q = K = 0.144$. Past that it turns positive, and the reverse reaction is favored.`;
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-away',
    title: 'Away From Standard Conditions',
    briefing: {
      speaker: SPEAKER,
      body: 'For any mixture, $\\Delta G = \\Delta G^\\circ + RT\\ln Q$. The gauge is off, but the pressures of this mixture are printed.',
      worked: {
        find: '$\\Delta G$ at 298 K when $\\Delta G^\\circ = -3.0$ kJ/mol and $Q = 20$',
        steps: [
          { tex: '\\Delta G = \\Delta G^\\circ + RT\\ln Q', say: 'The second term corrects for not being at standard conditions.' },
          { tex: 'RT\\ln Q = 8.314 \\times 298 \\times \\ln\\hl{20} = 7420\\,\\frac{\\text{J}}{\\text{mol}}', say: 'Work out the correction in joules.' },
          { tex: `\\Delta G = \\hl{-3.0} + \\hl{7.4} = \\hl{+4.4\\,${KJ}}`, say: 'Change it to kilojoules before adding.' }
        ]
      }
    },
    prompt: 'What is $\\Delta G$ for this mixture at 298 K?',
    entry: { id: 'dg', label: '$\\Delta G$', unit: `$${KJ}$` },
    widget,
    table: typedTable(gvesselFixture('gauge', TYPED_AT, { ask: true })),
    hints: [
      'Start from the two pressures and the balanced equation to find $Q$.',
      'Compare the size of the correction $RT\\ln Q$ with $\\Delta G^\\circ$, both in the same unit.',
      'A $Q$ below 1 has a negative logarithm, so think about which way the correction moves $\\Delta G$.'
    ],
    check(state) {
      const v = signedEntry(state.table, 'dg');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type $\\Delta G$, with its sign.' };
      if (near(v, DG_ASK, 0.03)) return { ok: true };
      if (near(v, -DG_ASK, 0.03)) return { ok: false, msg: 'The size is right. Look at the sign of $\\ln Q$ when $Q$ is below 1.' };
      if (near(v, DG0 + (8.314 * 298 * Math.log(0.1)) / 1000, 0.05)) return { ok: false, msg: 'The equation makes two $\\ce{NO2}$, so its pressure is squared in $Q$.' };
      if (near(v, 2 * DG0 - DG_ASK, 0.03)) return { ok: false, msg: 'The correction is added with its own sign, and $\\ln Q$ is negative here.' };
      if (Math.abs(v) > 1000) return { ok: false, msg: 'Change $RT\\ln Q$ from joules to kilojoules before adding it.' };
      return { ok: false, msg: 'Find $Q = \\frac{P_{\\ce{NO2}}^2}{P_{\\ce{N2O4}}}$ first, then add $RT\\ln Q$ in kilojoules to $\\Delta G^\\circ$.' };
    },
    reward: {
      log: '$\\Delta G^\\circ = +4.8$, yet here $\\Delta G = -6.6$.',
      title: 'A Positive Standard Value',
      body: 'With so little $\\ce{NO2}$ present, the reaction still makes more of it, although $\\Delta G^\\circ$ is positive. A small positive $\\Delta G^\\circ$ means less product at equilibrium, not none.',
      math: {
        find: '$\\Delta G$ for the mixture on the bench',
        steps: [
          { tex: 'Q = \\frac{P_{\\ce{NO2}}^2}{P_{\\ce{N2O4}}} = \\frac{\\hl{0.10}^2}{\\hl{1.00}} = 0.010', say: 'Put the pressures into the reaction quotient.' },
          { tex: 'RT\\ln Q = 8.314 \\times 298 \\times \\ln\\hl{0.010} = -11\\,400\\,\\frac{\\text{J}}{\\text{mol}}', say: 'The logarithm of a number below 1 is negative.' },
          { tex: `\\Delta G = \\hl{+4.8} + (\\hl{-11.4}) = \\hl{-6.6\\,${KJ}}`, say: 'Add the correction, in kilojoules, to the standard value.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-k',
    title: '$K$ at Four Temperatures',
    briefing: {
      speaker: SPEAKER,
      body: 'Four bulbs were filled alike with $\\ce{N2O4}$, sealed, and left to settle at four temperatures. The table lists what is in each, and three values of $K$.'
    },
    prompt: 'What is $K$ for $\\ce{N2O4 <=> 2 NO2}$ at 348 K?',
    entry: { id: 'k', label: '$K$ at 348 K', unit: '' },
    widget,
    table: typedTable(bulbsFixture('bulbs', TYPED_AT)),
    hints: [
      'Find the row of the table whose $K$ is missing.',
      'Check one of the finished rows first, and see how its pressures give the $K$ beside them.',
      'The balanced equation sets the power of each pressure in $K$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'k');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type the missing $K$.' };
      if (near(v, K_ASK, 0.03)) return { ok: true };
      if (near(v, 1 / K_ASK, 0.03)) return { ok: false, msg: 'That is $K$ for the reverse reaction. Products go on top.' };
      if (near(v, 1.232 / 0.384, 0.03)) return { ok: false, msg: 'Two $\\ce{NO2}$ form, so the pressure of $\\ce{NO2}$ is squared.' };
      return { ok: false, msg: 'Use the last row only: the pressure of $\\ce{NO2}$ squared, over the pressure of $\\ce{N2O4}$.' };
    },
    reward: {
      log: 'Warmer bulb, larger $K$: 0.017 up to 3.95.',
      title: 'Browner With Heat',
      body: 'From 273 K to 348 K, $K$ grew more than two hundred times, and the gas turned brown with $\\ce{NO2}$. The same gas gives a different $K$ at every temperature.',
      math: {
        find: '$K$ at 348 K',
        steps: [
          { tex: 'K = \\frac{P_{\\ce{NO2}}^2}{P_{\\ce{N2O4}}}', say: 'Products over reactants, each raised to its coefficient.' },
          { tex: 'K = \\frac{\\hl{1.232}^2}{\\hl{0.384}} = \\hl{3.95}', say: 'Put in the last row of the table.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-lean',
    title: 'Which Way the Line Leans',
    choice: lines.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Each line shows $\\ln K$ for one reaction at several temperatures. The bottom axis is $\\frac{1}{T}$, so the hot end is on the left.'
    },
    prompt: 'Which line belongs to a reaction that gives out heat?',
    widget,
    table: pansTable({
      pieces: lines.pieces, zones: lines.zones,
      fixtures: [lineplotFixture('plot', CHOICE_AT, {
        title: 'Three reactions', mode: 'lines',
        graph: { xr: [2.8, 3.8], yr: [-5, 5], xTicks: [2.8, 3.0, 3.2, 3.4, 3.6].map(v => [v, v.toFixed(1)]), yTicks: [-4, -2, 0, 2, 4].map(v => [v, String(v).replace('-', '−')]), xLabel: X_LABEL, yLabel: '$\\ln\\,K$' },
        lines: [
          { pts: [[2.85, 1.5], [3.65, -4]], color: INKS.blue, label: 'A' },
          { pts: [[2.85, -1.2], [3.65, 4]], color: INKS.rust, label: 'B' },
          { pts: [[2.85, 0.6], [3.65, 0.6]], color: INKS.text, label: 'C' }
        ]
      })]
    }, CHOICE_BOUNDS),
    hints: [
      'Find the hot end of the graph, then follow each line toward it.',
      'Compare what happens to $\\ln K$ along each line as the temperature goes up.',
      'Warming a reaction that gives out heat shifts it back toward its reactants, so think about what that does to $K$.'
    ],
    check(state) {
      const card = picked(state);
      if (!card) return { ok: false, notYet: true, msg: 'Choose a line.' };
      if (card.id === 'a') return { ok: false, msg: 'Follow this line to the left, where it is hotter: $K$ grows. Heat helps this one along.' };
      if (card.id === 'c') return { ok: false, msg: 'This $K$ is the same at every temperature, so heat favors neither side.' };
      return { ok: true };
    },
    reward: {
      log: 'Rises to the right: gives out heat. Falls: takes it in.',
      title: 'Hot End on the Left',
      body: 'On line B, $K$ shrinks as it gets hotter, as it must when heat is a product. Line A takes in heat, and line C does neither, so temperature leaves its $K$ alone.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-slope',
    title: 'Enthalpy From the Slope',
    briefing: {
      speaker: SPEAKER,
      body: 'These are the four bulbs. Joining $\\Delta G^\\circ = -RT\\ln K$ with $\\Delta G^\\circ = \\Delta H^\\circ - T\\Delta S^\\circ$ gives a line, $\\ln K = -\\frac{\\Delta H^\\circ}{R}\\cdot\\frac{1}{T} + \\frac{\\Delta S^\\circ}{R}$.'
    },
    prompt: 'What is $\\Delta H^\\circ$ for $\\ce{N2O4 <=> 2 NO2}$?',
    entry: { id: 'dh', label: '$\\Delta H^\\circ$', unit: `$${KJ}$` },
    widget,
    table: typedTable(plot('slope')),
    hints: [
      'Pick the two points that are farthest apart, and read the rise and the run.',
      'Compare the slope you find with the part of the equation that multiplies $\\frac{1}{T}$.',
      'The slope is in kelvin, and the gas constant turns kelvin into joules per mole.'
    ],
    check(state) {
      const v = signedEntry(state.table, 'dh');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type $\\Delta H^\\circ$.' };
      const want = NOX.dH / 1000;
      if (near(v, want, 0.03)) return { ok: true };
      if (near(v, -want, 0.03)) return { ok: false, msg: 'The size is right. The slope is negative, and the equation has a minus sign of its own.' };
      if (near(v, want * 1000, 0.03)) return { ok: false, msg: 'That is in joules per mole. The entry is in kilojoules per mole.' };
      if (near(Math.abs(v), want / 8.314, 0.03) || near(Math.abs(v), NOX.dH / 8.314, 0.03)) return { ok: false, msg: 'That is the slope alone. It still has to be multiplied by the gas constant.' };
      return { ok: false, msg: 'Divide the rise by the run, keep the $10^{-3}$ on the run, then multiply by $-R$.' };
    },
    reward: {
      log: 'Slope gives $\\Delta H^\\circ = +57\\,\\frac{\\text{kJ}}{\\text{mol}}$.',
      title: 'Heat Without a Thermometer',
      body: 'This line is the van \'t Hoff equation. Its slope gave the heat of the reaction from pressures alone: positive, because pulling $\\ce{N2O4}$ apart breaks a bond.',
      math: {
        find: '$\\Delta H^\\circ$ from the slope',
        key: LINE_KEY,
        steps: [
          { tex: '\\text{slope} = \\frac{\\hl{-5.43}}{\\hl{0.789 \\times 10^{-3}}} = -6880\\text{ K}', say: 'Divide the rise by the run between the first and last points.' },
          { tex: '-\\frac{\\Delta H^\\circ}{R} = \\hl{-6880\\text{ K}}', say: 'The slope is what multiplies $\\frac{1}{T}$ in the equation.' },
          { tex: `\\Delta H^\\circ = 6880 \\times 8.314 = \\hl{57\\,${KJ}}`, say: 'Multiply by the gas constant and change joules to kilojoules.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-intercept',
    title: 'Entropy From the Intercept',
    briefing: {
      speaker: SPEAKER,
      body: 'The same line can be carried back to the left edge, where $\\frac{1}{T} = 0$. There the $\\Delta H^\\circ$ term is gone, and only $\\frac{\\Delta S^\\circ}{R}$ is left.'
    },
    prompt: 'What is $\\Delta S^\\circ$ for $\\ce{N2O4 <=> 2 NO2}$?',
    entry: { id: 'ds', label: '$\\Delta S^\\circ$', unit: `$${JK}$` },
    widget,
    table: typedTable(plot('intercept')),
    hints: [
      'Switch to the view that carries the line back to zero.',
      'Compare the number at the left edge with the last term of the equation.',
      'That number has no unit, and the gas constant gives it the unit of entropy.'
    ],
    check(state) {
      const v = signedEntry(state.table, 'ds');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type $\\Delta S^\\circ$.' };
      if (near(v, NOX.dS, 0.02)) return { ok: true };
      if (near(v, NOX.dS / 8.314, 0.02)) return { ok: false, msg: 'That is the intercept itself. It equals $\\frac{\\Delta S^\\circ}{R}$, not $\\Delta S^\\circ$.' };
      if (near(v, NOX.dS / 1000, 0.02)) return { ok: false, msg: 'That is in kilojoules. The entry is in joules per mole kelvin.' };
      return { ok: false, msg: 'Read where the line meets the left edge, and multiply by $R$.' };
    },
    reward: {
      log: 'Intercept gives $\\Delta S^\\circ = +175\\,\\frac{\\text{J}}{\\text{mol}\\cdot\\text{K}}$.',
      title: 'Both From One Line',
      body: 'One gas molecule becomes two, so entropy rises, and the intercept is positive. Four sealed bulbs gave both the heat and the entropy of the reaction.',
      math: {
        find: '$\\Delta S^\\circ$ from the intercept',
        steps: [
          { tex: '\\frac{\\Delta S^\\circ}{R} = \\hl{21.1}', say: 'At the left edge, $\\frac{1}{T}$ is zero and only this term is left.' },
          { tex: `\\Delta S^\\circ = \\hl{21.1} \\times 8.314 = \\hl{175\\,${JK}}`, say: 'Multiply by the gas constant.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-kiln',
    title: 'The Lime Kiln',
    briefing: {
      speaker: SPEAKER,
      body: 'A kiln breaks calcium carbonate down into lime and carbon dioxide. $\\Delta H^\\circ$ and $\\Delta S^\\circ$ barely change with temperature, so treat both as constant.'
    },
    prompt: 'At what temperature is $K = 1$ for this reaction?',
    entry: { id: 't', label: 'Temperature', unit: 'K' },
    widget,
    table: typedTable(kilnFixture('kiln', TYPED_AT)),
    hints: [
      'Read the two values beside the tube, and notice that their units differ.',
      'Compare what $\\ln K$ is when $K = 1$ with the two terms of the line.',
      'When $\\ln K$ is zero, $\\Delta G^\\circ$ is zero as well, so the enthalpy and entropy terms cancel.'
    ],
    check(state) {
      const v = entryNumber(state.table, 't');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type the temperature in kelvin.' };
      if (near(v, T_LIME, 0.01)) return { ok: true };
      if (near(v, T_LIME / 1000, 0.01)) return { ok: false, msg: 'One value is in kilojoules and the other in joules. Put them in the same unit.' };
      if (near(v, T_LIME - 273.15, 0.01)) return { ok: false, msg: 'That is the right temperature in degrees Celsius. The entry is in kelvin.' };
      return { ok: false, msg: 'Set $\\Delta H^\\circ - T\\Delta S^\\circ$ equal to zero, with both in joules, and solve for $T$.' };
    },
    reward: {
      log: '$K = 1$ at $T = \\frac{\\Delta H^\\circ}{\\Delta S^\\circ} = 1111$ K.',
      title: 'Hot Enough for Lime',
      body: 'At 1111 K, carbon dioxide over the solid reaches 1 atm at equilibrium, so $K = 1$. Kilns run hotter, so the gas leaves and the lime stays.',
      math: {
        find: 'the temperature at which $K = 1$',
        steps: [
          { tex: '\\Delta G^\\circ = -RT\\ln\\hl{1} = \\hl{0}', say: 'The logarithm of 1 is zero, so the standard free energy change is zero as well.' },
          { tex: '0 = \\Delta H^\\circ - T\\Delta S^\\circ \\;\\Rightarrow\\; T = \\hl{\\frac{\\Delta H^\\circ}{\\Delta S^\\circ}}', say: 'The enthalpy and entropy terms cancel at this temperature.' },
          { tex: 'T = \\frac{\\hl{178\\,300}}{\\hl{160.5}} = \\hl{1111\\text{ K}}', say: 'Put in both values in joules.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: '$\\Delta G$ at Any Moment Settled',
  body: 'The sign of $\\Delta G$ comes from $Q$ against $K$, and it reads zero at equilibrium. A line of $\\ln K$ against $\\frac{1}{T}$ holds $\\Delta H^\\circ$ in its slope and $\\Delta S^\\circ$ in its intercept.'
};

/* ------------------------------------------------------------------ scripts of the player's own actions */

const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value } });

export const SOLUTIONS = [
  [put('rises')],
  [dial('gauge', 'mix', 3), put('lo', 'slot:fwd'), put('eq', 'slot:rest'), put('hi', 'slot:rev')],
  [typed('dg', '-6.6')],
  [dial('bulbs', 'T', 4), typed('k', '3.95')],
  [put('b')],
  [dial('plot', 'b', 4), typed('dh', '57.2')],
  [dial('plot', 'view', 2), typed('ds', '175')],
  [typed('t', '1111')]
];

export const MISSES = [
  [],
  [put('hi', 'slot:fwd'), put('eq', 'slot:rest'), put('lo', 'slot:rev')],
  [typed('dg', '16.2')],
  [typed('k', '3.21')],
  [put('a')],
  [typed('dh', '-57.2')],
  [dial('plot', 'view', 2), typed('ds', '21.1')],
  [typed('t', '1.11')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { DG0, DG_ASK, K_ASK, T_LIME };
