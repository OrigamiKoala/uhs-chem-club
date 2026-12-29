/**
 * Unit 5 · Bench 2 — Calorimetry (q2-calorimetry)
 *
 * The sampling shelf at the hot spring's edge, on the heat kit (`table/kits/heat.js`). The lidded cup with a weighed bath. The player gives
 * a bath a known amount of energy and watches how far the thermometer climbs, then runs the sum backwards: from a thermometer rise to a
 * metal's name, to the joules a reaction gave out. Four stages and ONE click: the belief that the same heat warms everything alike.
 *
 *   1  PREDICT: the same heat in 100 g of jacket water and 100 g of iron pipe: which warms more?
 *   2  TEST: set the iron's heater so the iron rises as far as the water       -> specific heat capacity, q = m c ΔT
 *   3  a hot fitting dropped in a bath: which metal is it?                    -> (the bath's gain is the metal's loss)
 *   4  a reaction in a weighed bath: the joules it gave out                   -> calorimeter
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
import { curvePath, curveAt } from '../../table/kits/heat-motion.js';

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\bheat capacity\b/i, introducedAt: 2 },
  { term: /\bspecific heat capacity\b/i, introducedAt: 3 },
  { term: /\bcalorimeter\b/i, introducedAt: 4 },
  { term: /\bheat of fusion\b/i, introducedAt: 6 },
  { term: /\bheat of vaporization\b/i, introducedAt: 7 }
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
// Stage 3: a 150 g bath that took 5021 J and rose 8.0 degrees. The worked case in its briefing is a different bath (50 g, 4 degrees).
const BATH_3 = 150;
const Q_BATH = 5021;
// Stage 5: 100 g of water at 20 and a 50.0 g fitting of copper (c = 0.385) at 65.4 degrees.
const FITTING = { m: 50, c: 0.385, T: 65.4 };
// Stage 6: 10.0 g of ice starting at -20 °C heated to water at 40 °C so the player sees solid warming, melting at 0 °C, and liquid warming.
// Warming ice (-20 -> 0): 418 J; melting at 0 °C: 3,340 J (cumulative 3,758 J); warming water (0 -> 40): 1,674 J (total 5,432 J).
const MELT = { m: 10, from: -20, to: 40, steps: 49 };
const L_ICE = 334;
/** Where a given heat (J) leaves the 10.0 g of stage 6, in words: read from the curve's own path. */
function meltReached(q) {
  const path = curvePath({ m: MELT.m, from: MELT.from, to: MELT.to });
  const qWarmIce = MELT.m * 2.09 * 20;
  const totalQ = qWarmIce + q;
  if (totalQ >= path.total) return 'as water above 40 °C';
  const at = curveAt(path, totalQ / path.total);
  return at.kind === 'melt' ? `at 0 °C with ${fixed(MELT.m * (1 - at.mix), 1)} g of ice still solid` : `as water at ${fixed(at.T, 0)} °C`;
}
// Stage 7: 10.0 g of ice at 0 degrees to steam at 100 degrees: 3.34 + 4.18 + 22.6 kJ.
const Q_CURVE = (10 * 334 + 10 * SPECIFIC_HEAT_WATER * 100 + 10 * 2260) / 1000;
/** Where a given heat (J) leaves those 10.0 g, in words. */
function reached(q) {
  if (q < 3340) return `${fixed(q / 334, 1)} g melted, still at 0 °C`;
  if (q < 3340 + 10 * SPECIFIC_HEAT_WATER * 100) return `as water at ${fixed((q - 3340) / (10 * SPECIFIC_HEAT_WATER), 0)} °C`;
  if (q < 3340 + 10 * SPECIFIC_HEAT_WATER * 100 + 22600) return `boiling at 100 °C with ${fixed((q - 3340 - 10 * SPECIFIC_HEAT_WATER * 100) / 2260, 1)} g turned to steam`;
  return 'as steam above 100 °C';
}
// Stage 4: 0.06 mol of a neutralising mix, 55.8 kJ/mol, into a 200 g bath: 3348 J.
const MIX = { moles: 0.06, dH: -55.8 };
const BATH_4 = 200;
const Q_STAGE4 = heatTransfer(BATH_4, SPECIFIC_HEAT_WATER, (MIX.moles * -MIX.dH * 1000) / (BATH_4 * SPECIFIC_HEAT_WATER));

/* ------------------------------------------------------------------
   THE SEVEN STAGES
   The calculation is taught in three steps: the quantity is seen and compared with no arithmetic (stage 2), one case is worked in the
   briefing of the first typed stage (stage 3), and every typed stage after it is a new case whose number describes something on the bench.
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Water or Iron?',
    choice: { slot: 'guess', options: ['water', 'iron', 'same'] },
    // A PREDICT STAGE: the cups are not on the table yet. The guess is made first, here, and comes back with the test.
    predict: true,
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
        body: 'Heat is measured in joules (J). An object\'s heat capacity ($C$) is the heat needed to raise its temperature by 1 °C: $q = C \\Delta T$.'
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
    const w = cupFixture('water', { x: 27, y: 31 }, { title: `Water bath · ${BATH_3} g`, water: BATH_3, T0: 20, joules: Q_BATH });
    return {
      id: 's3-equation',
      title: 'The Heat Equation',
      briefing: {
        speaker: SPEAKER,
        body: 'Heat absorbed is $q = C \\Delta T$, where heat capacity $C = m c$ uses specific heat capacity ($c$). Here is a worked example for a different bath.',
        worked: {
          find: 'the heat taken in by 50 g of water warming from 20 °C to 24 °C',
          key: [['q', 'heat, in J'], ['C', 'heat capacity: J needed per °C'], ['m', 'mass, in g'], ['c', 'specific heat capacity: J per °C for each gram'], ['\\Delta T', 'temperature change, in °C']],
          steps: [
            { tex: 'q = C\\,\\Delta T', say: 'Heat taken in is the heat needed for each degree, times the number of degrees.' },
            { tex: 'q = \\hl{m\\,c}\\,\\Delta T', say: 'The water\'s $C$ is not given, but $C = m c$: each of the $m$ grams needs $c$ joules per degree.' },
            { tex: 'q = (\\hl{50\\text{ g}})(\\hl{4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}}})\\,\\Delta T', say: 'Put in the mass and water\'s specific heat capacity.' },
            { tex: '\\Delta T = \\hl{24} - \\hl{20} = \\hl{4\\,{}^\\circ\\text{C}}', say: 'The temperature change is the final temperature minus the starting one.' },
            { tex: 'q = (50\\text{ g})(4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}})(\\hl{4\\,{}^\\circ\\text{C}})', say: 'Put in $\\Delta T$. Grams and degrees cancel, leaving joules.' },
            { tex: 'q = \\hl{837\\text{ J}}', say: 'Multiply: $50 \\times 4.184 \\times 4 = 837$.' }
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
            '$q = C \\Delta T \\quad (C = m c)$',
            '$q$: heat (J)   $C$: heat capacity ($\\text{J/}^\\circ\\text{C}$)',
            '$m$: mass (g)   $\\Delta T$: temp change (°C)',
            '$c$ of water $= 4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$'
          ], { w: 52, h: 43.5 }),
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
        title: 'Specific Heat Capacity and $q = C \\Delta T$',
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

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const a = cupFixture('cup', { x: 27, y: 31 }, { title: `Bath · ${BATH_4} g`, water: BATH_4, T0: 21 });
    return {
      id: 's5-reaction',
      title: 'Catching a Reaction',
      briefing: { speaker: SPEAKER, body: 'A calorimeter is any insulated device that measures heat flow. There are several types (such as bomb calorimeters); one common type is a constant-pressure calorimeter, where reaction heat goes into the water bath.' },
      prompt: 'How much heat did the reaction release?',
      entry: { id: 'joules', label: 'Heat released', unit: 'J' },
      widget,
      table: heatTable({
        bounds: { w: 112, h: 62 },
        pieces: [charge('mix', 'Acid and base mix', { x: 82, y: 45 }, { ...MIX, shown: '' })],
        fixtures: [
          a.fixture,
          plaqueFixture('ref', 'Reference', { x: 82, y: 21 }, [
            FORMULA,
            'Heat released = heat absorbed by bath',
            '$c$ of water $= 4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$'
          ], { w: 52, h: 24 }),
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
        body: 'The 200 g bath rose 4.0 °C, absorbing about 3,350 J. That is the heat the reaction released.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const a = cupFixture('cup', { x: 27, y: 27 }, { title: 'Bath · 100 g', water: 100, T0: 20 });
    const names = [['al', 'Aluminium'], ['fe', 'Iron'], ['cu', 'Copper'], ['ag', 'Silver']];
    return {
      id: 's4-fitting',
      title: 'Naming a Metal',
      choice: { slot: 'answer', options: ['al', 'fe', 'cu', 'ag'] },
      briefing: { speaker: SPEAKER, body: 'Every metal has a unique specific heat capacity. Drop the hot fitting into the water bath, calculate its $c$, and match it to the table.' },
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
            `${FORMULA},  $c = \\frac{q}{m \\Delta T}$`,
            '$c$ of water $= 4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$',
            'Aluminium: 0.897   Iron: 0.449',
            'Copper: 0.385   Silver: 0.235'
          ], { w: 56, h: 28 })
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
        body: 'The fitting transferred 837 J to the water while cooling 43.4 °C, giving a specific heat capacity of $0.385\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$. That matches copper.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-melt',
    title: 'Heat With No Rise',
    briefing: { speaker: SPEAKER, body: 'The heat needed to melt 1 g of a solid at its melting point is its heat of fusion. Watch the ice warm from −20 °C to 0 °C, hold steady while melting, then warm as liquid water.' },
    prompt: 'What is the heat of fusion of ice, in joules per gram?',
    entry: { id: 'jg', label: 'Heat of fusion', unit: 'J/g' },
    widget,
    table: heatTable({
      bounds: { w: 108, h: 62 },
      fixtures: [curveFixture('heating', { x: 54, y: 31 }, { ...MELT, w: 100, h: 52, readout: 'both', title: 'Heating 10.0 g of ice' })]
    }),
    hints: [
      'Slide the Burner dial and note the heat added when melting begins at 0 °C (~418 J) and when the last ice melts (~3,758 J).',
      'Subtract those two values to find the heat absorbed during the flat melting plateau alone.',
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
      body: 'After warming to 0 °C (418 J), the ice absorbed 3,340 J while staying at 0 °C until it all melted: 334 J/g. Only after melting finished did the water warm up.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-curve',
    title: 'Ice to Steam',
    briefing: {
      speaker: SPEAKER,
      body: 'Turning ice at 0 °C into steam at 100 °C takes three steps: melting, warming the liquid from 0 °C to 100 °C, and boiling. Each step needs its own heat, and the total is their sum.'
    },
    prompt: 'How much heat, in kilojoules (kJ), turns 10.0 g of ice at 0 °C into steam at 100 °C?',
    entry: { id: 'kj', label: 'Heat needed', unit: 'kJ' },
    widget,
    table: heatTable({
      bounds: { w: 124, h: 66 },
      fixtures: [
        plaqueFixture('ref', 'Reference', { x: 26, y: 33 }, [
          FORMULA,
          'Heat of fusion (ice): 334 J/g',
          'Heat of vaporization: 2,260 J/g',
          '$c$ of water $= 4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$',
          '1 kJ = 1,000 J'
        ], { w: 46, h: 56 }),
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
      body: 'The three sections took 3.34 kJ, 4.18 kJ, and 22.6 kJ, totaling 30.1 kJ. Boiling took the most heat because turning liquid into gas pulls particles completely apart.'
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

export const SOLUTIONS = [
  [put('iron', 'slot:guess')],
  [dial('iron', 'heat', 2)],
  [{ type: { entry: 'joules', value: '5020' } }],
  [put('mix', MOUTH), { type: { entry: 'joules', value: '3350' } }],
  [put('fitting', MOUTH), put('cu', 'slot:answer')],
  [dial('heating', 'heat', 28), { type: { entry: 'jg', value: '334' } }],
  [{ type: { entry: 'kj', value: '30.1' } }]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [dial('iron', 'heat', 3)],
  [{ type: { entry: 'joules', value: '3300' } }],
  [put('mix', MOUTH), { type: { entry: 'joules', value: '2800' } }],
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
export const CHECKS = { Q_WATER, Q_BATH, BATH_3, L_ICE, MELT, Q_CURVE, Q_STAGE4, FITTING, MIX, BATH_4, IRON_C };
export { cupRead, blockSpecificHeat };
