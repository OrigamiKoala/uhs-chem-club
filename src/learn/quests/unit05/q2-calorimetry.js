/**
 * Unit 5 · Bench 2 — Calorimetry (q2-calorimetry)
 *
 * The sampling shelf at the hot spring's edge, on the heat kit (`table/kits/heat.js`). The lidded cup with a weighed bath. The player gives
 * a bath a known amount of energy and watches how far the thermometer climbs, then runs the sum backwards: from a thermometer rise to a
 * metal's name, to the joules a reaction gave out. Ten stages and ONE click: the belief that the same heat warms everything alike.
 *
 *   1  PREDICT: the same heat in 100 g of jacket water and 100 g of iron pipe: which warms more?
 *   2  TEST: set the iron's heater so the iron rises as far as the water       -> specific heat capacity, q = m c ΔT
 *   3  scale one bath's heat to another, and 4 the same as a formula          -> q = m c ΔT
 *   5  a reaction in a weighed bath: the joules it gave out                   -> calorimeter
 *   6  a reading every 30 s: when had the reaction finished?                  -> ΔT needs the final temperature
 *   7  PREDICT AND TEST five mistakes: heat per mole too large or too small?  -> which way the mistake moves ΔT
 *   8  a hot fitting dropped in a bath: which metal is it?                    -> (the bath's gain is the metal's loss)
 *   9  melting ice, and 10 ice to steam, on the heating curve                 -> heats of fusion and vaporization
 *
 * THE WRONG MODEL IS ON THE TABLE. The prediction's cards put "they warm the same" beside the two materials; the two thermometers settle
 * it, and the iron needs about a tenth of the water's energy for the same rise.
 *
 * THE EVIDENCE IS ON THE BENCH. Every cup that asks for a heat prints no heat (`showHeat` off): the joules are worked out from the
 * mass, the specific heat capacity and the rise on the thermometer. The sum itself is given on a plate, because a formula a stage needs is
 * never withheld. A block that has been in the bath keeps how far the bath rose and how far it fell.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  heatTable, block, charge, note, tag, cupFixture, plaqueFixture, markerFixture, leadFixture, curveFixture, cupRead, markerRead, fixed,
  SPECIFIC_HEAT_WATER, heatTransfer, blockSpecificHeat
} from '../../table/kits/heat.js';
import { matterTable, numCard } from '../../table/kits/matter.js';
import { traceFixture, traceRead, sample } from '../../table/kits/matter-trial.js';
import { curvePath, curveAt } from '../../table/kits/heat-motion.js';

export const meta = { stageCount: 10 };

export const VOCABULARY = [
  { term: /\bheat capacity\b/i, introducedAt: 2 },
  { term: /\bspecific heat capacity\b/i, introducedAt: 3 },
  { term: /\bcalorimeter\b/i, introducedAt: 5 },
  { term: /\bheat of fusion\b/i, introducedAt: 9 },
  { term: /\bheat of vaporization\b/i, introducedAt: 10 }
];

/** The bench reads a thermometer as particle motion, and counts in moles. */
export const BUILDS_ON = ['unit04/q1-knocks', 'unit05/q1-flow'];

const SPEAKER = 'Vess';

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const FORMULA = '$q = C \\Delta T \\quad (C = m c)$';
const MOUTH = 'slot:cup.mouth';

const QUEST_KEY = 'unit05/q2-calorimetry';
const GUESS_LABEL = { water: 'the jacket water', iron: 'the iron pipe', same: 'both the same' };

// Stage 2: the water takes 2092 J (a 5.0 degree rise on 100 g); the iron needs 225 J for the same rise.
const Q_WATER = 2092;
const IRON_C = 0.449;
// Stage 3: building q = m c ΔT from 100 g water rising 1.0 °C (418 J) to 200 g rising 3.0 °C (2,510 J).
const BUILD_HEAT = { w100: 418, list200: [418, 837, 1674], answer: 2510 };
// Stage 4: a 150 g bath that took 5021 J and rose 8.0 degrees. The worked case in its briefing is a different bath (50 g, 4 degrees).
const BATH_3 = 150;
const Q_BATH = 5021;
// Stage 8: 100 g of water at 20 and a 50.0 g fitting of copper (c = 0.385) at 65.4 degrees.
const FITTING = { m: 50, c: 0.385, T: 65.4 };
// Stage 9: 10.0 g of ice starting at -20 °C heated to water at 40 °C so the player sees solid warming, melting at 0 °C, and liquid warming.
// Warming ice (-20 -> 0): 418 J; melting at 0 °C: 3,340 J (cumulative 3,758 J); warming water (0 -> 40): 1,674 J (total 5,432 J).
const MELT = { m: 10, from: -20, to: 40, steps: 49 };
const L_ICE = 334;
// Stages 6 and 7: 5.55 g of CaCl2 (0.0500 mol) dissolving in 100 g of water gives out 81.3 kJ per mole: 4065 J into 105.6 g of solution, a rise of 9.2 °C.
const SOAK = { grams: 5.55, mol: 0.05, water: 100, kjMol: 81.3, T0: 20 };
const SOAK_READS = [[0, 20], [30, 23.9], [60, 26.4], [90, 28.0], [120, 28.9], [150, 29.2], [180, 29.2], [210, 29.2]];
const SOAK_DONE = 5;
/** The temperature through a run, and the heat per gram of solid a student would work out from it with the masses they wrote down. */
function soak({ grams = SOAK.grams, water = SOAK.water, tau = 38, leak = 0, stopAt = 240 } = {}) {
  const rise = (grams / SOAK.grams) * SOAK.mol * SOAK.kjMol * 1000 / ((water + grams) * SPECIFIC_HEAT_WATER) * (1 - leak);
  const pts = sample(x => SOAK.T0 + rise * (1 - Math.exp(-x / tau)) * (leak ? 1 - 0.0006 * x : 1), 0, stopAt, 48);
  const dT = Math.round((Math.max(...pts.map(q => q[1])) - SOAK.T0) * 10) / 10;
  const perG = Math.round((SOAK.water + SOAK.grams) * SPECIFIC_HEAT_WATER * dT / SOAK.grams);
  return { pts, dT, perG, reads: [['Rise', `${dT.toFixed(1)} °C`], ['Worked out', `${perG} J per gram`]] };
}
const SOAK_CARE = soak();
const SOAK_FAULTS = [
  { name: 'A', words: 'The lid was left off', way: 'small', ...soak({ leak: 0.1 }) },
  { name: 'B', words: '0.80 g of the solid stayed on the paper', way: 'small', ...soak({ grams: 4.75 }) },
  { name: 'C', words: 'The cup really held 85 g of water', way: 'big', ...soak({ water: 85 }) },
  { name: 'D', words: 'The last reading was taken after 40 s', way: 'small', ...soak({ stopAt: 40 }) },
  { name: 'E', words: 'The cup was stirred faster', way: 'same', ...soak({ tau: 24 }) }
];
/** Where a given heat (J) leaves the 10.0 g of stage 9, in words: read from the curve's own path. */
function meltReached(q) {
  const path = curvePath({ m: MELT.m, from: MELT.from, to: MELT.to });
  const qWarmIce = MELT.m * 2.09 * 20;
  const totalQ = qWarmIce + q;
  if (totalQ >= path.total) return 'as water above 40 °C';
  const at = curveAt(path, totalQ / path.total);
  return at.kind === 'melt' ? `at 0 °C with ${fixed(MELT.m * (1 - at.mix), 1)} g of ice still solid` : `as water at ${fixed(at.T, 0)} °C`;
}
// Stage 10: 10.0 g of ice at 0 degrees to steam at 100 degrees: 3.34 + 4.18 + 22.6 kJ.
const Q_CURVE = (10 * 334 + 10 * SPECIFIC_HEAT_WATER * 100 + 10 * 2260) / 1000;
/** Where a given heat (J) leaves those 10.0 g, in words. */
function reached(q) {
  if (q < 3340) return `${fixed(q / 334, 1)} g melted, still at 0 °C`;
  if (q < 3340 + 10 * SPECIFIC_HEAT_WATER * 100) return `as water at ${fixed((q - 3340) / (10 * SPECIFIC_HEAT_WATER), 0)} °C`;
  if (q < 3340 + 10 * SPECIFIC_HEAT_WATER * 100 + 22600) return `boiling at 100 °C with ${fixed((q - 3340 - 10 * SPECIFIC_HEAT_WATER * 100) / 2260, 1)} g turned to steam`;
  return 'as steam above 100 °C';
}
// Stage 5: 0.06 mol of a neutralising mix, 55.8 kJ/mol, into a 200 g bath: 3348 J.
const MIX = { moles: 0.06, dH: -55.8 };
const BATH_4 = 200;
const Q_STAGE4 = heatTransfer(BATH_4, SPECIFIC_HEAT_WATER, (MIX.moles * -MIX.dH * 1000) / (BATH_4 * SPECIFIC_HEAT_WATER));

/* ------------------------------------------------------------------
   THE EIGHT STAGES
   The calculation is taught in steps: equal rises with no arithmetic (stage 2), building q = m c ΔT by scaling (stage 3), a worked
   case in the briefing of the first typed stage (stage 4), and new cases after it whose numbers describe something on the bench.
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Water or Iron?',
    choice: { slot: 'guess', options: ['water', 'iron', 'same'] },
    // A PREDICT STAGE: the cups are not on the table yet. The guess is made first, here, and comes back with the test.
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'In the last bench, mass made a big difference to temperature change. Now hold mass equal at 100 g and add the same heat to water and iron to test whether the material matters.',
      parts: [
        { title: SPEAKER, body: 'On the last bench, a huge warm tank heated a valve far more than a tiny spark (both mass and material differed).' },
        { title: SPEAKER, body: 'Now keep the mass equal at 100 g for both water and iron, and add the exact same amount of heat. Predict which material reaches a higher temperature.' }
      ]
    },
    prompt: 'Predict: With the same heat added to 100 g of water and 100 g of iron, which reaches a higher temperature?',
    widget,
    table: heatTable({
      bounds: { w: 122, h: 68 },
      pieces: [
        note('water', 'Water warms up more', { x: 25, y: 11 }),
        note('iron', 'Iron warms up more', { x: 71, y: 11 }),
        note('same', 'Both warm up the same', { x: 96, y: 31 })
      ],
      fixtures: [leadFixture('lead', { x: 37, y: 42 }, { scene: 'heater', w: 66, h: 42 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 96, y: 52 }, size: { w: 44, h: 18 } }] }
    }),
    hints: [
      'Watch the clip: identical heaters warm water on the left and iron on the right.',
      'Compare how each material responds when both have the same mass and heat input.',
      'Think of a sunny beach: does the dry sand or the ocean water feel hotter?'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction recorded.',
      title: 'Hypothesis Recorded',
      body: 'Your prediction for water and iron is saved. Test it on the bench.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const w = cupFixture('water', { x: 27, y: 29 }, { title: 'Water · 100 g', water: 100, T0: 20, joules: Q_WATER, showHeat: true });
    const i = cupFixture('iron', { x: 79, y: 29 }, { title: 'Iron · 100 g', water: 100, c: IRON_C, T0: 20, joulesList: [112, 225, 449, 898, 2092], joulesStart: 5, showHeat: true });
    return {
      id: 's2-test',
      title: 'Equal Rises',
      briefing: {
        speaker: SPEAKER,
        see: 'heat-capacity',
        body: 'Heat is measured in joules (J). An object\'s heat capacity ($C$) is the joules needed to raise its temperature by 1 °C.',
        parts: [
          { title: SPEAKER, see: 'heat-capacity', body: 'Energy transferred as heat is measured in joules (J). Both 100 g samples received 2,092 J, yet iron jumped much further than water.' },
          { title: SPEAKER, body: 'An object\'s heat capacity ($C$) is the joules needed to raise that whole object by 1 °C. Turn down the iron\'s heater until both rise by the same 5.0 °C so you can compare how much heat each needs.' }
        ]
      },
      prompt: 'The water rose 5.0 °C using 2,092 J, so how much heat does the iron need for the same rise?',
      widget,
      table: heatTable({ bounds: { w: 106, h: 58 }, fixtures: [w.fixture, i.fixture], zones: { slots: [w.slot, i.slot] } }),
      hints: [
        'Compare RISE and HEAT on both panels, then adjust the "Heater" dial on the iron panel to match the water\'s RISE.',
        'At 449 J the iron rises twice as much as the water, so compare how much heat gives half that rise.',
        'An object with a lower heat capacity ($C$) needs less heat for the same temperature rise.'
      ],
      check(state) {
        const t = state.table;
        const W = cupRead(t, 'water'); const I = cupRead(t, 'iron');
        if (Math.abs(I.dT - W.dT) < 0.1) return { ok: true };
        return { ok: false, msg: `At ${I.joules.toLocaleString('en-US')} J the iron rose ${fixed(I.dT, 1)} °C, while the water rose ${fixed(W.dT, 1)} °C.` };
      },
      reward: {
        log: 'Iron needed about a ninth of the water\'s heat.',
        title: 'Heat Capacity',
        body: 'The 100 g iron sample rose 5.0 °C on 225 J ($C = 44.9\\text{ J/}^\\circ\\text{C}$), while 100 g of water needed 2,092 J ($C = 418.4\\text{ J/}^\\circ\\text{C}$). Water has a much higher heat capacity.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const w1 = cupFixture('w100', { x: 27, y: 24 }, { title: 'Water · 100 g', water: 100, T0: 20, joules: BUILD_HEAT.w100, showHeat: true });
    const w2 = cupFixture('w200', { x: 85, y: 24 }, { title: 'Water · 200 g', water: 200, T0: 20, joulesList: BUILD_HEAT.list200, joulesStart: 1, showHeat: true });
    const opts = [['q418', '$418\\text{ J}$'], ['q837', '$837\\text{ J}$'], ['q1255', '$1{,}255\\text{ J}$'], ['q2510', '$2{,}510\\text{ J}$']];
    return {
      id: 's3-build-eq',
      title: 'Building the Heat Equation',
      choice: { slot: 'answer', options: opts.map(([id]) => id) },
      briefing: {
        speaker: SPEAKER,
        body: 'To compare substances fairly, specific heat capacity ($c$) is the heat needed to warm 1 g by 1 °C ($4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$, read "joules per gram per degree Celsius", for water). Twice as much water needs twice the heat, and twice the temperature rise needs twice the heat again.',
        parts: [
          { title: SPEAKER, body: 'In the last step, 100 g of water needed far more heat than 100 g of iron. To compare substances fairly, specific heat capacity ($c$) is the heat needed to warm 1 g by 1 °C ($4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$, joules per gram per degree Celsius, for water).' },
          { title: SPEAKER, body: 'Twice as much water needs twice the heat, and warming by twice as many degrees needs twice the heat again. Slide the heater dial on the 200 g cup to check the pattern, then reason to a 3.0 °C rise.' }
        ]
      },
      prompt: 'If 100 g of water needs 418.4 J to rise 1.0 °C, how much heat does 200 g of water need to rise 3.0 °C?',
      widget,
      table: heatTable({
        bounds: { w: 112, h: 74 },
        pieces: opts.map(([id, label], k) => tag(id, label, { x: 16 + k * 27, y: 63 })),
        fixtures: [w1.fixture, w2.fixture],
        zones: { slots: [w1.slot, w2.slot, { id: 'answer', label: 'Heat for 200 g, +3.0 °C', at: { x: 56, y: 49 }, size: { w: 46, h: 12 } }] }
      }),
      hints: [
        'Compare the 100 g cup with the 200 g cup as you turn the "Heater" dial on the 200 g cup.',
        'Find how much heat raises 200 g of water by 1.0 °C, then compare that with a 2.0 °C rise.',
        'Scale up from a 1.0 °C rise of 200 g to a 3.0 °C rise.'
      ],
      check(state) {
        const t = state.table;
        if (Math.round(t.fixtures.w200.dials.heat.value) === 1) return { ok: false, notYet: true, msg: 'Slide the "Heater" dial on the 200 g cup first to see how its rise compares with 100 g.' };
        const p = Object.values(t.pieces).find(q => q.zone === 'slot:answer');
        if (!p) return { ok: false, notYet: true, msg: 'Choose a heat value.' };
        if (p.id === 'q2510') return { ok: true };
        return { ok: false, msg: `On the 200 g cup, 837 J gives a 1.0 °C rise and 1,674 J gives a 2.0 °C rise; ${p.label} does not match a 3.0 °C rise.` };
      },
      reward: {
        log: 'Heat scales with both mass and temperature change.',
        title: 'Specific Heat Capacity and $q = m c \\Delta T$',
        body: 'With $\\Delta T$ meaning temperature change (final minus starting), scaling up from 1 g and 1 °C gives $q = m c \\Delta T$. For 200 g rising 3.0 °C, water needs 2,510 J.',
        math: {
          find: 'the heat needed to warm 200 g of water by 3.0 °C',
          key: [['q', 'heat, in J'], ['m', 'mass, in g'], ['c', 'specific heat capacity: J per °C for each gram'], ['\\Delta T', 'temperature change: final minus starting (°C)']],
          steps: [
            { tex: '1\\text{ g},\\; 1.0\\,{}^\\circ\\text{C} \\to 4.184\\text{ J}', say: 'Start with water\'s specific heat capacity: 1 g warmed by 1.0 °C needs 4.184 J.' },
            { tex: '200\\text{ g},\\; 1.0\\,{}^\\circ\\text{C} \\to \\hl{200 \\times 4.184 = 837\\text{ J}}', say: 'There are 200 grams, so multiply by 200 to warm them all by 1.0 °C.' },
            { tex: '200\\text{ g},\\; 3.0\\,{}^\\circ\\text{C} \\to \\hl{3.0 \\times 837 = 2{,}510\\text{ J}}', say: 'Warming by 3.0 °C instead of 1.0 °C takes three times as much heat.' },
            { tex: 'q = \\hl{m\\,c\\,\\Delta T}', say: 'Putting those two steps together gives the heat equation: mass times $c$ times $\\Delta T$.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const w = cupFixture('water', { x: 27, y: 31 }, { title: `Water bath · ${BATH_3} g`, water: BATH_3, T0: 20, joules: Q_BATH });
    return {
      id: 's3-equation',
      title: 'The Heat Equation',
      briefing: {
        speaker: SPEAKER,
        body: 'In the equation $q = m c \\Delta T$, the product $m c$ equals the whole bath\'s heat capacity $C$, so $q = C \\Delta T$. Here is a worked example for a different bath.',
        parts: [
          { title: SPEAKER, body: 'Now write Stage 3\'s scaling pattern as a formula: $q = m c \\Delta T$. Notice that $m c$ equals the whole bath\'s heat capacity $C$, so $q = C \\Delta T$ says the same thing.' },
          { title: SPEAKER, body: 'Read this worked example for a 50 g bath (rounded to the nearest joule), then find the heat absorbed by the 150 g bath on your bench.' }
        ],
        worked: {
          find: 'the heat taken in by 50 g of water warming from 20 °C to 24 °C',
          key: [['q', 'heat, in J'], ['C', 'heat capacity: J needed per °C'], ['m', 'mass, in g'], ['c', 'specific heat capacity: J per °C for each gram'], ['\\Delta T', 'temperature change, in °C']],
          steps: [
            { tex: 'q = C\\,\\Delta T', say: 'Heat taken in is the heat needed for each degree, times the number of degrees.' },
            { tex: 'q = \\hl{m\\,c}\\,\\Delta T', say: 'The water\'s $C$ is not given, but $C = m c$: each of the $m$ grams needs $c$ joules per degree.' },
            { tex: 'q = (\\hl{50\\text{ g}})(\\hl{4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}}})\\,\\Delta T', say: 'Put in the mass and water\'s specific heat capacity.' },
            { tex: '\\Delta T = \\hl{24} - \\hl{20} = \\hl{4\\,{}^\\circ\\text{C}}', say: 'The temperature change is the final temperature minus the starting one.' },
            { tex: 'q = (50\\text{ g})(4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}})(\\hl{4\\,{}^\\circ\\text{C}})', say: 'Put in $\\Delta T$. The g and °C units divide out, leaving joules.' },
            { tex: 'q \\approx \\hl{837\\text{ J}}', say: 'Multiply: $50 \\times 4.184 \\times 4 = 836.8$, rounded to 837 J.' }
          ]
        }
      },
      prompt: 'How much heat did the water bath absorb?',
      entry: { id: 'joules', label: 'Heat absorbed', unit: 'J' },
      widget,
      table: heatTable({
        bounds: { w: 110, h: 62 },
        fixtures: [
          w.fixture,
          plaqueFixture('ref', 'Reference', { x: 80, y: 31 }, [
            '$q$: heat (J)   $C$: heat capacity ($\\text{J/}^\\circ\\text{C}$)',
            '$m$: mass (g)   $\\Delta T$: temp change (°C)',
            '$c$ of water $= 4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$'
          ], { w: 52, h: 36 }),
        ],
        zones: { slots: [w.slot] }
      }),
      hints: [
        'Read the bath\'s mass on the water bath panel and its RISE beside the thermometer.',
        'Find the bath\'s heat capacity first using $C = m c$, then pair it with $\\Delta T$.',
        'Multiply $C$ by $\\Delta T$ ($q = C \\Delta T$), just like the worked example.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'joules');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the heat in joules.' };
        if (Math.abs(v - Q_BATH) <= 50) return { ok: true };
        const r = cupRead(t, 'water');
        return { ok: false, msg: `${v.toLocaleString('en-US')} J would warm the ${BATH_3} g bath by ${fixed(v / (BATH_3 * SPECIFIC_HEAT_WATER), 1)} °C, but the bath rose ${fixed(r.dT, 1)} °C.` };
      },
      reward: {
        log: '$q = C \\Delta T$ (with $C = m c$) gave the bath\'s heat.',
        title: 'Using the Heat Equation',
        body: 'Using water\'s specific heat capacity ($4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$), the 150 g bath has $C = 627.6\\text{ J/}^\\circ\\text{C}$ and rose 8.0 °C, absorbing 5,021 J (within 50 J is accepted).',
        math: {
          find: 'the heat the 150 g water bath took in',
          key: [['q', 'heat, in J'], ['C', 'heat capacity: J needed per °C'], ['m', 'mass, in g'], ['c', 'specific heat capacity: J per °C for each gram'], ['\\Delta T', 'temperature change, in °C']],
          steps: [
            { tex: 'q = m\\,c\\,\\Delta T', say: 'Same rule as the example: $q = C\\,\\Delta T$, with $C = m c$.' },
            { tex: 'q = (\\hl{150\\text{ g}})(\\hl{4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}}})(\\hl{8.0\\,{}^\\circ\\text{C}})', say: 'Put in the bath\'s mass, water\'s specific heat capacity and the rise on the thermometer.' },
            { tex: 'q = \\hl{627.6\\tfrac{\\text{J}}{{}^\\circ\\text{C}}} \\times 8.0\\,{}^\\circ\\text{C}', say: 'Multiply the first two: this bath needs 627.6 J for each degree, its heat capacity $C$.' },
            { tex: 'q = \\hl{5021\\text{ J}}', say: 'Degrees cancel, leaving joules.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const a = cupFixture('cup', { x: 27, y: 31 }, { title: `Bath · ${BATH_4} g`, water: BATH_4, T0: 21 });
    return {
      id: 's5-reaction',
      title: 'Catching a Reaction',
      briefing: {
        speaker: SPEAKER,
        body: 'A calorimeter is an insulated vessel that traps heat so reaction heat flows into the water bath. Because no heat escapes, the heat the reaction releases equals the heat the water absorbs.',
        parts: [
          { title: SPEAKER, body: 'Now use $q = m c \\Delta T$ to measure a chemical reaction. A calorimeter is an insulated vessel holding water and a thermometer so heat cannot escape.' },
          { title: SPEAKER, body: 'Drop the sample of two reacting chemicals into the water. Use only the water bath\'s mass (200 g) and temperature rise to find the reaction\'s heat.' }
        ]
      },
      prompt: 'How much heat did the reaction release?',
      entry: { id: 'joules', label: 'Heat released', unit: 'J' },
      widget,
      table: heatTable({
        bounds: { w: 112, h: 62 },
        pieces: [charge('mix', 'Acid and base mix', { x: 82, y: 45 }, { ...MIX, shown: '' })],
        fixtures: [
          a.fixture,
          plaqueFixture('ref', 'Reference', { x: 82, y: 21 }, [
            'Heat released = heat absorbed by bath',
            '$c$ of water $= 4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$'
          ], { w: 52, h: 20 }),
        ],
        zones: { slots: [a.slot] }
      }),
      hints: [
        'Drop the mix into the calorimeter, then read the bath\'s mass on the calorimeter and the RISE beside the thermometer.',
        'Because the thermometer sits in the water, the mass and RISE belong to the water bath.',
        'Calculate the heat the water absorbed with $q = m c \\Delta T$; that equals the heat the reaction released.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'joules');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the heat in joules.' };
        if (Math.abs(v - Q_STAGE4) <= 35) return { ok: true };
        const rise = t.pieces.mix.props.rise;
        if (rise == null) return { ok: false, msg: 'Drop the mix into the calorimeter first.' };
        return { ok: false, msg: `${v.toLocaleString('en-US')} J would warm the ${BATH_4} g bath by ${fixed(v / (BATH_4 * SPECIFIC_HEAT_WATER), 1)} °C, but the bath rose ${fixed(rise, 1)} °C.` };
      },
      reward: {
        log: 'The bath\'s rise gave the reaction\'s heat.',
        title: 'The Calorimeter',
        body: 'The 200 g bath rose 4.0 °C, absorbing about 3,347 J. Because the calorimeter is insulated, that equals the heat the reaction released.',
        math: {
          find: 'the heat absorbed by the 200 g water bath',
          key: [['q', 'heat, in J'], ['m', 'mass of water, in g'], ['c', 'specific heat capacity of water'], ['\\Delta T', 'temperature rise, in °C']],
          steps: [
            { tex: 'q = m\\,c\\,\\Delta T', say: 'Use the heat equation for the water bath.' },
            { tex: 'q = (\\hl{200\\text{ g}})(\\hl{4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}}})(\\hl{4.0\\,{}^\\circ\\text{C}})', say: 'Put in the water\'s mass, water\'s specific heat capacity, and the thermometer rise.' },
            { tex: 'q = \\hl{3{,}347\\text{ J}}', say: 'Multiply the three numbers. That equals the heat the reaction released.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => ({
    id: 's5b-finished',
    title: 'When Is It Finished?',
    briefing: {
      speaker: SPEAKER,
      body: 'A reaction in a calorimeter takes time. Take a reading every 30 s and keep going until the temperature stops changing.',
      parts: [
        { title: 'Reactions Take Time', body: 'You found the heat of a reaction from one temperature rise. But the solid needs time to dissolve and react, so the water warms little by little.' },
        { title: 'Watch the Readings', body: 'While some solid is left, it keeps giving out heat and the temperature keeps rising. Take readings and watch what they do once the solid has all gone.' }
      ]
    },
    prompt: 'After how many seconds had the reaction finished?',
    entry: { id: 'sec', label: 'Finished at', unit: 's' },
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 132, h: 72 }, recorder: { at: { x: 129, y: 2.4 }, size: { w: 5, h: 3.4 } },
      fixtures: [traceFixture('temp', { x: 63, y: 36 }, {
        title: 'Calcium chloride in 100 g of water', runLabel: 'Next Reading', stepwise: true, reads: 32, w: 122, h: 66,
        x: { min: 0, max: 210, step: 30, label: 'Time (s)', unit: 's' }, y: { min: 18, max: 30, step: 2, label: 'Temperature (°C)', unit: '°C' },
        runs: [{ name: 'Readings', pts: SOAK_READS }]
      })],
      zones: {}
    }),
    hints: [
      'Press "Next Reading" and watch how much each new temperature differs from the one before.',
      'Compare readings until two in a row are the same.',
      'The reaction gives out heat for as long as it runs, so look for the first reading at the final temperature.'
    ],
    check(state) {
      const t = state.table; const v = entryNumber(t, 'sec'); const n = traceRead(t, 'temp').taken;
      if (n < SOAK_DONE + 2) return { ok: false, notYet: true, msg: n ? `The last reading was ${SOAK_READS[n - 1][1].toFixed(1)} °C. Take more readings.` : 'Take some readings first.' };
      if (v == null || !(v >= 0)) return { ok: false, notYet: true, msg: 'Enter a time in seconds.' };
      const end = SOAK_READS[SOAK_DONE][0];
      if (v === end) return { ok: true };
      return { ok: false, msg: v < end ? `The temperature was still rising after ${v} s.` : `The temperature had already stopped rising before ${v} s.` };
    },
    reward: {
      log: 'The temperature stopped rising at 150 s, at 29.2 °C.',
      title: 'No More Heat, No More Reaction',
      body: 'Once the readings stopped changing, all the solid had reacted. Use that final temperature for $\\Delta T$, because an earlier reading misses the heat still to come.'
    }
  }))(),

  /* ---------------------------------------------------------------- 7 */
  (() => ({
    id: 's5c-mistake',
    title: 'A Mistake in the Cup',
    briefing: {
      speaker: SPEAKER,
      body: 'The heat released per gram of solid is worked out as if all the heat reached the water and all the solid went in. Decide what each mistake does to that answer.',
      parts: [
        { title: 'What the Sum Assumes', body: 'You multiply the mass of the solution, its specific heat capacity and $\\Delta T$, then divide by the grams of solid you weighed out. Each of those is written down as if nothing went wrong.' },
        { title: 'Follow the Mistake to $\\Delta T$', body: 'Ask how the mistake changes the temperature rise. A smaller rise gives a smaller answer, even though the reaction itself has not changed.' }
      ]
    },
    prompt: 'Does each mistake make the heat per gram come out too large, too small, or unchanged?',
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 152, h: 90 }, recorder: { at: { x: 149, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: SOAK_FAULTS.map((q, i) => numCard(`m${q.name}`, q.name, { x: 12 + i * 18, y: 83 }, 0)),
      fixtures: [traceFixture('temp', { x: 48, y: 38 }, {
        title: 'Heat from calcium chloride', dialLabel: 'Mistake', runLabel: 'Run It', reads: 25, w: 92, h: 72,
        x: { min: 0, max: 240, step: 60, label: 'Time (s)' }, y: { min: 18, max: 32, step: 2, label: 'Temperature (°C)' },
        always: [{ pts: SOAK_CARE.pts, tag: 'With care', at: [200, 30.2], dash: true }], runs: SOAK_FAULTS.map(q => ({ ...q, tag: '' })),
        gate: { placed: SOAK_FAULTS.map(q => `m${q.name}`) }, gateMsg: 'Sort all five mistakes first, then run them to test your answers.'
      })],
      zones: { trays: [['big', 'Too large'], ['small', 'Too small'], ['same', 'Unchanged']].map(([id, label], i) => ({ id, label, at: { x: 124, y: 17 + i * 27.5 }, size: { w: 53, h: 20.8 }, cell: 17.6, cellH: 10.4 })) }
    }),
    hints: [
      'Turn the Mistake dial and read what went wrong each time.',
      'Decide whether the water would warm more, less or the same as with care.',
      'Then remember that the grams in the sum are always the grams that were weighed out.'
    ],
    check(state) {
      const t = state.table; const tray = id => ((t.pieces[id]?.zone || '').startsWith('tray:') ? t.pieces[id].zone.slice(5) : null);
      const open = SOAK_FAULTS.find(q => !tray(`m${q.name}`));
      if (open) return { ok: false, notYet: true, msg: `Mistake ${open.name} is not in a tray yet.` };
      if (!traceRead(t, 'temp').all) return { ok: false, notYet: true, msg: 'Run all five mistakes before you submit.' };
      const wrong = SOAK_FAULTS.find(q => tray(`m${q.name}`) !== q.way);
      return wrong ? { ok: false, msg: `With mistake ${wrong.name} the answer came out at ${wrong.perG} J per gram. With care it is ${SOAK_CARE.perG}.` } : { ok: true };
    },
    reward: {
      log: 'Lost heat, lost solid and an early reading: too small. Too little water: too large. Faster stirring: unchanged.',
      title: 'Errors Have a Direction',
      body: 'Heat lost to the air, solid left behind or an early reading all make $\\Delta T$ too small, so the answer is too small. With less water than recorded, $\\Delta T$ is too big.'
    }
  }))(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const a = cupFixture('cup', { x: 27, y: 27 }, { title: 'Bath · 100 g', water: 100, T0: 20 });
    const names = [['al', 'Aluminum'], ['fe', 'Iron'], ['cu', 'Copper'], ['ag', 'Silver']];
    return {
      id: 's4-fitting',
      title: 'Naming a Metal',
      choice: { slot: 'answer', options: ['al', 'fe', 'cu', 'ag'] },
      briefing: {
        speaker: SPEAKER,
        body: 'Every metal has its own specific heat capacity. Heat lost by the hot fitting equals heat gained by the water, so rearranging $q = m c \\Delta T$ gives $c = \\frac{q}{m \\Delta T}$ for the metal.',
        parts: [
          { title: SPEAKER, body: 'Now turn the calorimeter around to identify an unknown metal. Every metal has its own specific heat capacity, and heat lost by the hot fitting equals heat gained by the water.' },
          { title: SPEAKER, body: 'To find the heat per gram per degree for the metal, divide its heat $q$ by both its mass $m$ and temperature drop $\\Delta T$: $c = \\frac{q}{m \\Delta T}$. Check the worked example first.' }
        ],
        worked: {
          find: 'the specific heat capacity of a 40.0 g metal cooling 50.0 °C',
          key: [['q', 'heat transferred, in J'], ['m', 'mass, in g'], ['c', 'specific heat capacity'], ['\\Delta T', 'temperature change, in °C']],
          steps: [
            { tex: 'q_{\\text{water}} = (100\\text{ g})(4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}})(4.3\\,{}^\\circ\\text{C})', say: 'First find how much heat 100 g of water absorbed when it rose 4.3 °C.' },
            { tex: 'q_{\\text{water}} \\approx \\hl{1{,}799\\text{ J}}', say: 'Because the calorimeter is insulated, the metal lost this exact same 1,799 J.' },
            { tex: 'c_{\\text{metal}} = \\frac{\\hl{1{,}799\\text{ J}}}{(\\hl{40.0\\text{ g}})(\\hl{50.0\\,{}^\\circ\\text{C}})}', say: 'Divide the heat by the metal\'s mass times its temperature drop.' },
            { tex: 'c_{\\text{metal}} \\approx \\hl{0.900\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}}}', say: 'That closely matches aluminum (0.897).' }
          ]
        }
      },
      prompt: 'Which metal is the hot pipe fitting made of?',
      widget,
      table: heatTable({
        bounds: { w: 116, h: 72 },
        pieces: [
          block('fitting', 'Pipe fitting', { x: 96, y: 45 }, { ...FITTING, mass: '50.0 g' }),
          ...names.map(([id, label], k) => tag(id, label, { x: 17 + k * 28, y: 62 }))
        ],
        fixtures: [
          a.fixture,
          plaqueFixture('ref', 'Reference', { x: 83, y: 20 }, [
            '$c$ of water $= 4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$',
            'Aluminum: 0.897   Iron: 0.449',
            'Copper: 0.385   Silver: 0.235'
          ], { w: 56, h: 24 })
        ],
        zones: { slots: [a.slot, { id: 'answer', label: 'The fitting is', at: { x: 64, y: 45 }, size: { w: 28, h: 12 } }] }
      }),
      hints: [
        'Drop the fitting into the calorimeter, then read how much the bath warmed and how much the fitting cooled.',
        'First find the heat the water absorbed, then compare it with the fitting\'s mass and temperature drop.',
        'Use $c = \\frac{q}{m \\Delta T}$ for the fitting and match your result to the metals on the reference plate.'
      ],
      check(state) {
        const t = state.table;
        const p = Object.values(t.pieces).find(q => q.zone === 'slot:answer');
        if (!p) return { ok: false, notYet: true, msg: 'Choose a metal.' };
        if (p.id === 'cu') return { ok: true };
        const trial = t.pieces.fitting.props.trial;
        if (!trial) return { ok: false, msg: 'Test the fitting in the calorimeter first.' };
        return { ok: false, msg: `The 100 g bath rose ${fixed(trial.rise, 1)} °C while the 50.0 g fitting fell ${fixed(trial.fall, 1)} °C, which does not match ${p.label.toLowerCase()}.` };
      },
      reward: {
        log: 'The measured $c$ matched copper.',
        title: 'A Thermal Fingerprint',
        body: 'The fitting transferred about 837 J to the water while cooling 43.4 °C, giving a specific heat capacity matching copper ($0.385\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$).',
        math: {
          find: 'the specific heat capacity $c$ of the 50.0 g pipe fitting',
          key: [['q', 'heat transferred, in J'], ['m', 'mass of fitting, in g'], ['\\Delta T', 'temperature drop of fitting, in °C']],
          steps: [
            { tex: 'q_{\\text{water}} = (100\\text{ g})(4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}})(2.0\\,{}^\\circ\\text{C})', say: 'First calculate the heat the 100 g water bath gained.' },
            { tex: 'q_{\\text{water}} = \\hl{837\\text{ J}}', say: 'The hot fitting lost that same amount of heat.' },
            { tex: 'c_{\\text{fitting}} = \\frac{\\hl{837\\text{ J}}}{(\\hl{50.0\\text{ g}})(\\hl{43.4\\,{}^\\circ\\text{C}})}', say: 'Divide the heat by the fitting\'s mass times its temperature drop.' },
            { tex: 'c_{\\text{fitting}} \\approx \\hl{0.386\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}}}', say: 'Closest to copper (0.385), well below iron (0.449). Rounding the rise to 2.0 °C accounts for 0.001.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's6-melt',
    title: 'Heat With No Rise',
    briefing: {
      speaker: SPEAKER,
      body: 'At a solid\'s melting point, added heat pulls particles out of the solid instead of speeding them up, so the temperature stays flat. The heat needed to melt 1 g of a solid at its melting point is its heat of fusion.',
      parts: [
        { title: SPEAKER, body: 'So far, adding heat always raised the temperature. At a solid\'s melting point, however, added heat pulls particles out of the solid instead of speeding them up, so the temperature stays flat.' },
        { title: SPEAKER, body: 'The heat needed to melt 1 g of a solid at its melting point is its heat of fusion. Slide the burner across this heating curve (temperature vs. heat added) and find the heat of the flat melting stretch at 0 °C.' }
      ],
      worked: {
        find: 'the heat of fusion of a 5.0 g wax sample',
        key: [['q_{\\text{melt}}', 'heat added during the flat melting stretch, in J'], ['m', 'sample mass, in g']],
        steps: [
          { tex: '\\text{melt starts: } 200\\text{ J},\\quad \\text{ends: } 1{,}100\\text{ J}', say: 'Read the heat added at both ends of the flat melting stretch.' },
          { tex: 'q_{\\text{melt}} = \\hl{1{,}100} - \\hl{200} = \\hl{900\\text{ J}}', say: 'Subtract to keep only the heat absorbed during melting itself.' },
          { tex: '\\text{heat of fusion} = \\frac{\\hl{900\\text{ J}}}{\\hl{5.0\\text{ g}}} = \\hl{180\\text{ J/g}}', say: 'Divide by the sample\'s mass to find the heat needed for 1 g.' }
        ]
      }
    },
    prompt: 'What is the heat of fusion of ice, in joules per gram?',
    entry: { id: 'jg', label: 'Heat of fusion', unit: 'J/g' },
    widget,
    table: heatTable({
      bounds: { w: 108, h: 62 },
      fixtures: [curveFixture('heating', { x: 54, y: 31 }, { ...MELT, w: 100, h: 52, readout: 'both', title: 'Heating 10.0 g of ice' })]
    }),
    hints: [
      'Slide the Burner dial and read the HEAT ADDED value where the flat stretch at 0 °C begins and where it ends.',
      'Subtract those two values to find the heat absorbed during the flat melting stretch alone.',
      'That plateau heat melted all 10.0 g of ice, so divide by 10.0 g to find the heat of fusion per gram.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'jg');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the heat per gram in joules.' };
      if (Math.abs(v - L_ICE) <= 12) return { ok: true };
      const q = v * MELT.m;
      return { ok: false, msg: `At ${fixed(v, 0)} J/g, melting 10.0 g would take ${Math.round(q).toLocaleString('en-US')} J, leaving the sample ${meltReached(q)}.` };
    },
    reward: {
      log: 'Melting 10.0 g of ice took 3,340 J at 0 °C.',
      title: 'Heat of Fusion',
      body: 'After warming to 0 °C (418 J), the ice absorbed 3,340 J while staying at 0 °C until it all melted, giving 334 J/g. Only after melting finished did the water warm up.',
      math: {
        find: 'the heat of fusion of the 10.0 g ice sample',
        key: [['q_{\\text{melt}}', 'heat added during the flat melting stretch, in J'], ['m', 'sample mass, in g']],
        steps: [
          { tex: '\\text{melt starts: } 418\\text{ J},\\quad \\text{ends: } 3{,}758\\text{ J}', say: 'Read the heat added at the start and end of the flat stretch at 0 °C.' },
          { tex: 'q_{\\text{melt}} = \\hl{3{,}758} - \\hl{418} = \\hl{3{,}340\\text{ J}}', say: 'Subtract to isolate the heat used solely for melting.' },
          { tex: '\\text{heat of fusion} = \\frac{\\hl{3{,}340\\text{ J}}}{\\hl{10.0\\text{ g}}} = \\hl{334\\text{ J/g}}', say: 'Divide by 10.0 g to get the heat needed to melt 1 g of ice.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's7-curve',
    title: 'Ice to Steam',
    briefing: {
      speaker: SPEAKER,
      body: 'The heat needed to boil 1 g of a liquid at its boiling point is its heat of vaporization. Turning ice at 0 °C into steam at 100 °C combines three steps: melting, warming the liquid, and boiling (1 kilojoule, kJ, equals 1,000 J).',
      parts: [
        { title: SPEAKER, body: 'Boiling works like melting: the temperature stays flat at 100 °C while heat separates the liquid particles into gas. Water\'s heat of fusion is 334 J/g and its heat of vaporization (heat to boil 1 g) is 2,260 J/g.' },
        { title: SPEAKER, body: 'Large heats are written in kilojoules (kJ), where $1\\text{ kJ} = 1{,}000\\text{ J}$. Combine melting, warming the water, and boiling, and round to one decimal place in kJ, like the 5.0 g example below.' }
      ],
      worked: {
        find: 'the heat to turn 5.0 g of ice at 0 °C into steam at 100 °C',
        key: [['q_1', 'melting at 0 °C'], ['q_2', 'warming liquid water'], ['q_3', 'boiling at 100 °C']],
        steps: [
          { tex: 'q_1 = (5.0\\text{ g})(334\\tfrac{\\text{J}}{\\text{g}}) = 1{,}670\\text{ J}', say: 'First melt the 5.0 g of ice at 0 °C using the heat of fusion.' },
          { tex: 'q_2 = (\\hl{5.0\\text{ g}})(\\hl{4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}}})(\\hl{100\\,{}^\\circ\\text{C}}) = \\hl{2{,}092\\text{ J}}', say: 'Next warm the liquid water from 0 °C to 100 °C with $q = m c \\Delta T$.' },
          { tex: 'q_3 = (\\hl{5.0\\text{ g}})(\\hl{2{,}260\\tfrac{\\text{J}}{\\text{g}}}) = \\hl{11{,}300\\text{ J}}', say: 'Finally boil the liquid water at 100 °C using the heat of vaporization.' },
          { tex: 'q_{\\text{total}} = \\hl{1{,}670 + 2{,}092 + 11{,}300 = 15{,}062\\text{ J}}', say: 'Add all three steps to get the total heat in joules.' },
          { tex: '\\frac{\\hl{15{,}062\\text{ J}}}{1{,}000} \\approx \\hl{15.1\\text{ kJ}}', say: 'Divide by 1,000 to convert joules into kilojoules.' }
        ]
      }
    },
    prompt: 'How much heat, in kilojoules (kJ), turns 10.0 g of ice at 0 °C into steam at 100 °C?',
    entry: { id: 'kj', label: 'Heat needed', unit: 'kJ' },
    widget,
    table: heatTable({
      bounds: { w: 124, h: 66 },
      fixtures: [
        plaqueFixture('ref', 'Reference', { x: 26, y: 33 }, [
          'Heat of fusion (ice): 334 J/g',
          'Heat of vaporization: 2,260 J/g',
          '$c$ of water $= 4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$',
          '1 kJ = 1,000 J'
        ], { w: 46, h: 48 }),
        curveFixture('heating', { x: 87, y: 33 }, { m: 10, from: 0, to: 100, w: 68, h: 56, readout: 'temp', title: 'Heating 10.0 g of ice' })
      ]
    }),
    hints: [
      'Drag the burner along the graph and notice its three sections: flat, rising, and flat.',
      'Find the heat for each section: melting at 0 °C, warming water from 0 °C to 100 °C, and boiling at 100 °C.',
      'Use the per-gram values for the two flat sections, $q = m c \\Delta T$ for the rising section, and combine all three in kJ.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'kj');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the heat in kilojoules.' };
      if (Math.abs(v - Q_CURVE) <= 0.35) return { ok: true };
      return { ok: false, msg: `${fixed(v, 1)} kJ leaves the 10.0 g sample ${reached(v * 1000)}.` };
    },
    reward: {
      log: 'Turning 10.0 g of ice at 0 °C into steam at 100 °C took 30.1 kJ.',
      title: 'Heat of Vaporization',
      body: 'The three sections took 3.34 kJ, 4.18 kJ, and 22.6 kJ, totaling 30.1 kJ. Boiling took the most heat because turning liquid into gas pulls particles completely apart.',
      math: {
        find: 'the heat to turn 10.0 g of ice at 0 °C into steam at 100 °C',
        key: [['q_1', 'melting at 0 °C'], ['q_2', 'warming liquid water'], ['q_3', 'boiling at 100 °C']],
        steps: [
          { tex: 'q_1 = (10.0\\text{ g})(334\\tfrac{\\text{J}}{\\text{g}}) = 3{,}340\\text{ J}', say: 'First melt all 10.0 g of ice at 0 °C.' },
          { tex: 'q_2 = (\\hl{10.0\\text{ g}})(\\hl{4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}}})(\\hl{100\\,{}^\\circ\\text{C}}) = \\hl{4{,}184\\text{ J}}', say: 'Next warm the liquid water from 0 °C to 100 °C.' },
          { tex: 'q_3 = (\\hl{10.0\\text{ g}})(\\hl{2{,}260\\tfrac{\\text{J}}{\\text{g}}}) = \\hl{22{,}600\\text{ J}}', say: 'Finally boil all 10.0 g of liquid water at 100 °C.' },
          { tex: 'q_{\\text{total}} = \\hl{3{,}340 + 4{,}184 + 22{,}600 = 30{,}124\\text{ J}}', say: 'Add all three steps together.' },
          { tex: '\\frac{\\hl{30{,}124\\text{ J}}}{1{,}000} \\approx \\hl{30.1\\text{ kJ}}', say: 'Divide by 1,000 to convert joules into kilojoules.' }
        ]
      }
    }
  }
];


/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'Specific heat capacity ($c$) is the heat needed to warm 1 g of a substance by 1 °C. Using $q = m c \\Delta T$, a calorimeter measures reaction heat from a water bath\'s temperature change, while melting and boiling absorb heat at constant temperature.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   A solution is what a player does, not what the table ends as: `verify:table` replays each one through the reducer by direct actions,
   by drag and by two taps. Nothing here says what a reading is.
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });

const sortFaults = way => SOAK_FAULTS.map(q => put(`m${q.name}`, `tray:${way(q)}`));

export const SOLUTIONS = [
  [put('iron', 'slot:guess')],
  [dial('iron', 'heat', 2)],
  [dial('w200', 'heat', 3), put('q2510', 'slot:answer')],
  [{ type: { entry: 'joules', value: '5020' } }],
  [put('mix', MOUTH), { type: { entry: 'joules', value: '3350' } }],
  [...Array.from({ length: 7 }, () => ({ run: 'temp' })), { type: { entry: 'sec', value: '150' } }],
  [...sortFaults(q => q.way), ...SOAK_FAULTS.flatMap((_, i) => [dial('temp', 'pick', i + 1), { run: 'temp' }])],
  [put('fitting', MOUTH), put('cu', 'slot:answer')],
  [dial('heating', 'heat', 28), { type: { entry: 'jg', value: '334' } }],
  [{ type: { entry: 'kj', value: '30.1' } }]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [dial('iron', 'heat', 3)],
  [dial('w200', 'heat', 3), put('q1255', 'slot:answer')],
  [{ type: { entry: 'joules', value: '3300' } }],
  [put('mix', MOUTH), { type: { entry: 'joules', value: '2800' } }],
  [...Array.from({ length: 7 }, () => ({ run: 'temp' })), { type: { entry: 'sec', value: '120' } }],
  [...sortFaults(q => (q.name === 'C' ? 'small' : q.way)), ...SOAK_FAULTS.flatMap((_, i) => [dial('temp', 'pick', i + 1), { run: 'temp' }])],
  [put('fitting', MOUTH), put('fe', 'slot:answer')],
  [dial('heating', 'heat', 30), { type: { entry: 'jg', value: '376' } }],
  [{ type: { entry: 'kj', value: '7.5' } }]
];

function blankState() { return {}; }

/** Build a full bench state for stage `i` from one of the sets above. */
export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

/* ==================================================================
   THE GAME
   ================================================================== */

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad(r) {
      if (r.index === 1) {
        const g = recall(QUEST_KEY);
        if (g && GUESS_LABEL[g]) r.frame.note(`You predicted: ${GUESS_LABEL[g]}. Test it on the bench.`);
      }
    }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the real tables. */
export const CHECKS = { Q_WATER, BUILD_HEAT, Q_BATH, BATH_3, L_ICE, MELT, Q_CURVE, Q_STAGE4, FITTING, MIX, BATH_4, IRON_C, SOAK_READS, SOAK_DONE, SOAK_CARE, SOAK_FAULTS };
export { cupRead, blockSpecificHeat };
