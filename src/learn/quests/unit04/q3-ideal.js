/**
 * q3-ideal.js — Bellows, bench three: THE IDEAL GAS LAW.
 *
 * 1  PREDICT: one mole of helium vs one mole of carbon dioxide, which fills more volume
 * 2  TEST: how many moles of carbon dioxide fill the same volume as one mole of helium  -> Avogadro's law
 * 3  what does P × V ÷ (n × T) come to for this gas                                     -> Gas constant R, PV = nRT
 * 4  how many moles of gas are in Tank X (worked case first)                            -> Using the ideal gas law
 * 5  weigh a sealed tank and name the gas                                               -> Molar mass from a tank
 * 6  moles in Tank Y with atmospheres and Celsius                                       -> Units in the gas law
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { gasTable, rig, tank, numCard, cylRead, scaleFixture, scaleRead, plaqueFixture, GASES, R } from '../../table/kits/gas.js';
import { widget, put, dial, cardIn, predictStage, choiceColumn, typed } from './_shared.js';

export const meta = { stageCount: 6 };

export const VOCABULARY = [
  { term: /\bavogadro.?s law\b/i, introducedAt: 2 },
  { term: /\bgas constant\b/i, introducedAt: 3 },
  { term: /\bideal gas law\b/i, introducedAt: 3 },
  { term: /\batmospheres?\b|\batm\b/i, introducedAt: 6 }
];

/** Pressure, kelvin, the laws of bench two and the mole are plain words from here on. */
export const BUILDS_ON = ['unit04/q2-laws', 'unit01/q6-weigh'];

export const QUEST_KEY = 'unit04/q3-ideal';

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const RIG = 'rig';
const STP = 273.15;
const P_ATM = 101.325;

export const GUESSES = [['he', 'Helium fills more'], ['co2', 'Carbon dioxide fills more'], ['same', 'They fill the same volume']];

/** Stage 2's amounts of carbon dioxide, in moles; the one that fills helium's volume is not the first. */
export const CO2_AMOUNTS = [0.5, 1, 1.5, 2];

/** Stage 3's cards for R in kPa·L/(mol·K). */
export const R_CARDS = [['n831', '8.31', 8.31], ['n0831', '0.0831', 0.0831], ['n83', '83.1', 83.1], ['n101', '101.3', 101.3]];

/** Stage 4: Tank X (distinct from the worked case). */
export const PLATE = { gas: 'N2', P: 400, V: 10, T: 300 };

/** Stage 5: the sealed tank on the scale. */
export const SEALED = { gas: 'CO2', P: 250, V: 10, T: 300 };
export const GAS_CARDS = [['n2', 'Nitrogen, 28 g/mol', 'N2'], ['o2', 'Oxygen, 32 g/mol', 'O2'], ['ar', 'Argon, 40 g/mol', 'Ar'], ['co2', 'Carbon dioxide, 44 g/mol', 'CO2']];

/** Stage 6: Tank Y in atmospheres and degrees C, with R in atmospheres. */
export const ATM_PLATE = { P: 2.5, V: 5, TC: 27 };
export const R_ATM = 0.0821;

/* ------------------------------------------------------------------
   THE SIX STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    ...predictStage({
      key: QUEST_KEY,
      title: 'Heavy Gas, Light Gas',
      prompt: 'Between one mole of helium and one mole of carbon dioxide at the same temperature and pressure, which fills more volume?',
      items: GUESSES,
      props: [
        tank('prop-he', 'He', { x: 0, y: 0 }, { gas: 'He', n: 1, V: 22.4, T: STP, showAmount: true, noGauge: true, fixed: true }),
        tank('prop-co2', 'CO₂', { x: 0, y: 0 }, { gas: 'CO2', n: 1, V: 22.4, T: STP, showAmount: true, noGauge: true, fixed: true })
      ],
      hints: [
        'Think about whether a gas\'s volume depends on how many particles it has or how heavy they are.',
        'Both samples contain the exact same number of particles at the same temperature and pressure.',
        'Remember that lighter particles move faster while heavier particles hit harder, giving the same average kinetic energy.'
      ],
      reward: {
        log: 'Prediction recorded.',
        title: 'Prediction Recorded',
        body: 'Your guess is locked in. Next, two cylinders will test whether different gases fill different volumes at the same temperature and pressure.'
      }
    }),
    briefing: {
      speaker: 'Vess',
      body: 'A mole is a counting unit, like a dozen, but for particles: $1\\text{ mole} = 6.02 \\times 10^{23}$ particles.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const a = rig('ra', { x: 26, y: 28 }, {
      cyls: [{ id: 'a', label: 'Cylinder A', gas: 'He', n: 1, hold: 'P', V: 20, T: STP, P0: P_ATM }], vmax: 70, compact: true, w: 48, h: 52,
      show: { gauge: false, temperature: false, mass: true, kelvin: true, hits: true, push: true }
    });
    const b = rig('rb', { x: 78, y: 28 }, {
      cyls: [{ id: 'a', label: 'Cylinder B', gas: 'CO2', hold: 'P', V: 20, T: STP, P0: P_ATM }], amounts: CO2_AMOUNTS, amountStart: 1, vmax: 70, compact: true, w: 48, h: 52,
      show: { gauge: false, temperature: false, mass: true, kelvin: true, hits: true, push: true }
    });
    return {
      title: 'Equal Moles, Equal Volumes',
      prompt: 'How many moles of carbon dioxide in Cylinder B fill the same volume as 1 mol of helium in Cylinder A?',
      widget,
      table: gasTable({ fixtures: [a, b] }, { w: 104, h: 60 }),
      hints: [
        'Turn Cylinder B\'s Gas in dial and watch its VOLUME reading.',
        'Compare Cylinder B\'s volume with Cylinder A\'s 22.4 L at each dial setting.',
        'Stop when both cylinders show the same volume, then read the amount of gas in Cylinder B.'
      ],
      check(state) {
        const t = state.table;
        if (Math.round(t.fixtures.rb.dials.amount.value) === 1) return { ok: false, notYet: true, msg: 'Turn Cylinder B\'s Gas in dial to match Cylinder A\'s volume.' };
        const va = cylRead(t, 'ra', 0).V;
        const vb = cylRead(t, 'rb', 0).V;
        if (Math.abs(vb - va) < 0.05) return { ok: true };
        return { ok: false, msg: vb < va ? `Cylinder B fills ${vb.toFixed(1)} L, less than Cylinder A's ${va.toFixed(1)} L.` : `Cylinder B fills ${vb.toFixed(1)} L, more than Cylinder A's ${va.toFixed(1)} L.` };
      },
      reward: {
        log: 'A mole of either gas fills the same volume.',
        title: 'Avogadro\'s Law',
        body: 'One mole of any gas fills the same volume (22.4 L at 0 °C and 101.3 kPa), no matter how heavy its particles are. This is Avogadro\'s law.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const r = rig(RIG, { x: 34, y: 36 }, {
      cyls: [{ id: 'a', label: 'Cylinder', gas: 'N2', n: 1, hold: 'dial', V: 22.4, T: STP }],
      temps: [273, 300, 400], tempList: 'K', tempStart: 1, amounts: [1, 2], amountStart: 1, vmax: 22.4, w: 64, h: 62,
      show: { temperature: false, kelvin: true, volume: true }, plot: { x: 'nT', y: 'PV' }, label: 'Cylinder'
    });
    return {
      title: 'The Gas Constant',
      choice: { slot: 'answer', options: ['n831', 'n0831', 'n83', 'n101'] },
      briefing: {
        speaker: 'Vess',
        body: 'Pressure rises with moles (n) and kelvin temperature (T), and drops as volume (V) grows.'
      },
      prompt: 'What constant value does $\\frac{PV}{nT}$ equal across different dial settings?',
      widget,
      table: gasTable({
        pieces: R_CARDS.map(([id, label, v], i) => numCard(id, label, { x: 82 + (i % 2) * 20, y: 35 + Math.floor(i / 2) * 15 }, v)),
        fixtures: [r],
        zones: { slots: [{ id: 'answer', label: 'It comes to', at: { x: 92, y: 63 }, size: { w: 26, h: 9 } }] }
      }, { w: 118, h: 74, recorder: { at: { x: 92, y: 15 }, size: { w: 46, h: 22 }, xLabel: 'n × K', xUnit: 'mol K', yLabel: 'P × V', yUnit: 'kPa L' } }),
      hints: [
        'Press Record at two different dial settings so you have two sets of P, V, n, and T readings.',
        'Use the Calc button to divide $P \\times V$ by $n \\times T$ at each setting.',
        'Check the size of $P \\times V$ divided by $n \\times T$ to see where the decimal point belongs.'
      ],
      check(state) {
        const t = state.table;
        const card = cardIn(t, 'answer');
        if (t.recorder.rows.length < 2) return { ok: false, notYet: true, msg: 'Record at least two different dial settings first so you can verify the ratio stays constant.' };
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (Math.abs(card.props.value - R) < 0.01) return { ok: true };
        return { ok: false, msg: `Check your division of $P \\times V$ by $n \\times T$ using the recorded readings; it does not equal ${card.label}.` };
      },
      reward: {
        log: 'One number ties every reading together.',
        title: 'The Ideal Gas Law',
        body: 'It equals 8.31 at every setting. That constant is $R$ (the gas constant), and $PV = nRT$ is the ideal gas law.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const nX = (PLATE.P * PLATE.V) / (R * PLATE.T);
    const rx = rig('rx', { x: 45, y: 26 }, {
      cyls: [{ id: 'a', label: 'Tank X', gas: PLATE.gas, n: nX, hold: 'V', V: PLATE.V, T: PLATE.T, sealed: true }],
      vmax: 20, w: 84, h: 48,
      title: 'Tank X', show: { amount: false, temperature: false, kelvin: true }
    });
    return {
      title: 'Moles in a Tank',
      briefing: {
        speaker: 'Vess',
        body: 'Rearranging $PV = nRT$ gives $n = \\frac{PV}{RT}$, with $R = 8.31\\,\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$. The units of $R$ are those of $P \\times V$ divided by those of $n \\times T$, so $P$ goes in kPa, $V$ in litres and $T$ in kelvin.'
      },
      prompt: 'How many moles of gas are in Tank X?',
      entry: { id: 'ans', label: 'Moles in Tank X', unit: 'mol' },
      widget,
      table: gasTable({ fixtures: [rx] }, { w: 90, h: 56 }),
      hints: [
        'Read Tank X\'s pressure (kPa), volume (L), and temperature (K) directly from the tank.',
        'Rearrange $PV = nRT$ to solve for moles: $n = \\frac{PV}{RT}$.',
        'Check that every reading is in the units $R$ expects (kPa, litres and kelvin) before you use it.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the value in mol.' };
        const want = (PLATE.P * PLATE.V) / (R * PLATE.T);
        if (Math.abs(v - want) / want < 0.03) return { ok: true };
        return { ok: false, msg: v > want ? 'That is more gas than Tank X holds.' : 'That is less gas than Tank X holds.' };
      },
      reward: {
        log: '$\\frac{PV}{RT}$ gives the moles in Tank X.',
        title: 'Moles in a Tank',
        body: 'For Tank X, $n = \\frac{400 \\times 10}{8.31 \\times 300} \\approx 1.60\\text{ mol}$. You found the amount of gas from outside without opening the tank.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const sc = scaleFixture('scale', { x: 26, y: 34 }, { w: 46, h: 52 });
    const sealed = tank('sealed', 'Sealed tank', { x: 62, y: 34 }, {
      gas: SEALED.gas, P: SEALED.P, V: SEALED.V, T: SEALED.T, sealed: true, plate: true, gaugeMax: 600
    });
    const ch = choiceColumn(GAS_CARDS, { x: 96, slotId: 'answer', slotLabel: 'Gas in the tank' });
    return {
      title: 'Naming a Gas',
      choice: { slot: 'answer', options: ['n2', 'o2', 'ar', 'co2'] },
      briefing: { speaker: 'Vess', body: 'The molar mass of a substance is the mass of one mole of it, in grams per mole (g/mol). Each gas has its own molar mass, so it can name the gas.' },
      prompt: 'Which gas is inside the sealed tank?',
      widget,
      table: gasTable({
        pieces: [sealed, ...ch.pieces],
        fixtures: [sc.fixture],
        zones: { slots: [...sc.slots, ch.slot] }
      }, { w: 118, h: 72 }),
      hints: [
        'Drag the sealed tank onto the scale to measure the mass of the gas inside.',
        'Use $n = \\frac{PV}{RT}$ with the tank\'s pressure, volume, and temperature to find how many moles it holds.',
        'The tank\'s mass and its moles together say how much one mole of this gas weighs.'
      ],
      check(state) {
        const t2 = state.table;
        if (!scaleRead(t2, 'scale').tank) return { ok: false, notYet: true, msg: 'Put the sealed tank on the scale to weigh its gas.' };
        const card = cardIn(t2, 'answer');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        const hit = GAS_CARDS.find(c => c[0] === card.id);
        if (hit && hit[2] === SEALED.gas) return { ok: true };
        return { ok: false, msg: `The gas in the sealed tank does not match ${card.label}.` };
      },
      reward: {
        log: 'Mass over moles named the gas.',
        title: 'Naming a Gas',
        body: 'The tank holds about 1.0 mol and 44 g of gas, so one mole is 44 g: carbon dioxide.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const nY = (ATM_PLATE.P * P_ATM * ATM_PLATE.V) / (R * (ATM_PLATE.TC + 273.15));
    const ry = rig('ry', { x: 46, y: 19 }, {
      cyls: [{ id: 'a', label: 'Tank Y', gas: 'Ar', n: nY, hold: 'V', V: ATM_PLATE.V, T: ATM_PLATE.TC + 273.15, sealed: true }],
      vmax: 10, w: 84, h: 32, units: 'atm',
      title: 'Tank Y · Ar', show: { amount: false, temperature: true, gauge: true, volume: true }
    });
    const refPlaque = plaqueFixture('ref', 'Constants', { x: 46, y: 47 }, [
      '$1\\text{ atm} = 101.3\\text{ kPa}$',
      '$R = 0.0821\\,\\frac{\\text{L}\\cdot\\text{atm}}{\\text{mol}\\cdot\\text{K}}$',
      '$\\text{K} = {}^\\circ\\text{C} + 273$'
    ], { w: 84 });
    return {
      title: 'Atmospheres and Celsius',
      briefing: {
        speaker: 'Vess',
        body: '1 atm (atmosphere) is the air pressure at sea level (101.3 kPa). With atm and liters, use $R = 0.0821\\,\\frac{\\text{L}\\cdot\\text{atm}}{\\text{mol}\\cdot\\text{K}}$, and always convert temperature to kelvin so you never use zero or negative Celsius values.'
      },
      prompt: 'How many moles of gas are in Tank Y?',
      entry: { id: 'ans', label: 'Moles in Tank Y', unit: 'mol' },
      widget,
      table: gasTable({ fixtures: [ry, refPlaque] }, { w: 92, h: 64 }),
      hints: [
        'Read Tank Y\'s pressure (atm), volume (L), and temperature (°C) along with the Constants plaque.',
        'Convert the Celsius temperature to kelvin before using $PV = nRT$.',
        'Pressure here is in atm, so use the $R$ whose units match atm, litres and kelvin.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the value in mol.' };
        const want = (ATM_PLATE.P * ATM_PLATE.V) / (R_ATM * (ATM_PLATE.TC + 273.15));
        if (Math.abs(v - want) / want < 0.03) return { ok: true };
        const celsiusTrap = (ATM_PLATE.P * ATM_PLATE.V) / (R_ATM * ATM_PLATE.TC);
        if (Math.abs(v - celsiusTrap) / celsiusTrap < 0.15) {
          return { ok: false, msg: 'That value is eleven times too large for 300 K.' };
        }
        return { ok: false, msg: v > want ? 'That is more gas than Tank Y holds.' : 'That is less gas than Tank Y holds.' };
      },
      reward: {
        log: 'Same law, matched units.',
        title: 'Atmospheres and Celsius',
        body: '2.5 atm, 5.0 L, and 300 K give 0.51 mol. Using 27 °C instead of 300 K would give a number eleven times too large.',
        last: true
      }
    };
  })()
];


/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: 'Vess',
  sections: [
    {
      heading: 'Summary',
      body: 'Equal moles of any gas fill equal volumes at the same temperature and pressure (Avogadro\'s law). Combining all gas relations gives the ideal gas law, $PV = nRT$, with $R = 8.31\\,\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$ or $0.0821\\,\\frac{\\text{L}\\cdot\\text{atm}}{\\text{mol}\\cdot\\text{K}}$ and temperature always in kelvin.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

export const SOLUTIONS = [
  [put('co2', 'slot:predict')],
  [dial('rb', 'amount', 2)],
  [dial(RIG, 'temp', 2), { run: RIG }, dial(RIG, 'amount', 2), { run: RIG }, put('n831', 'slot:answer')],
  [typed('ans', '1.60')],
  [put('sealed', 'slot:scale.pan'), put('co2', 'slot:answer')],
  [typed('ans', '0.51')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [dial('rb', 'amount', 3)],
  [dial(RIG, 'temp', 2), { run: RIG }, dial(RIG, 'amount', 2), { run: RIG }, put('n0831', 'slot:answer')],
  [typed('ans', '16')],
  [put('sealed', 'slot:scale.pan'), put('n2', 'slot:answer')],
  [typed('ans', '5.6')]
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
    onLoad() { /* the table is the stage; there are no keys or readouts to lay out */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the planners. */
export { cylRead };
