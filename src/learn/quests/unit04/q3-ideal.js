/**
 * q3-ideal.js — Bellows, bench three: THE IDEAL GAS LAW.
 *
 * 1  PREDICT: one mole of helium vs one mole of carbon dioxide, which fills more volume
 * 2  TEST: how many moles of carbon dioxide fill the same volume as one mole of helium  -> Avogadro's law
 * 3  what does P × V / (n × T) come to for this gas                                     -> Gas constant R, PV = nRT
 * 4  how many moles of gas are in Tank X (worked case first)                            -> Using the ideal gas law
 * 5  weigh a sealed tank and name the gas                                               -> Molar mass from a tank
 * 6  moles in Tank Y with atmospheres and Celsius                                       -> Units in the gas law
 * 7  pressure in Tank Z from moles, volume, and Celsius                                 -> Solving for P
 * 8  one flask weighed empty and full                                                    -> Molar mass from a gas's density
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { gasTable, rig, tank, numCard, cylRead, scaleFixture, scaleRead, plaqueFixture, GASES, R } from '../../table/kits/gas.js';
import { heatTable, gWeighFixture } from '../../table/kits/heat.js';
import { FLASK, FULL, WEIGHED, FLASK_M } from '../../engine/gasdata-real.js';
import { TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';
import { judgeNumber } from '../bench-checks.js';
import { widget, put, dial, cardIn, predictStage, choiceColumn, typed } from './_shared.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bavogadro.?s law\b/i, introducedAt: 2 },
  { term: /\bgas constant\b/i, introducedAt: 3 },
  { term: /\bideal gas law\b/i, introducedAt: 3 },
  { term: /\bmolar mass\b/i, introducedAt: 5 },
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

/** Stage 3's cards for R in L·kPa/(mol·K). */
export const R_CARDS = [['n831', '8.31', 8.31], ['n0831', '0.0831', 0.0831], ['n83', '83.1', 83.1], ['n101', '101.3', 101.3]];

/** Stage 4: Tank X (distinct from the worked case). */
export const PLATE = { gas: 'N2', P: 400, V: 10, T: 300 };

/** Stage 5: the sealed tank on the scale. */
export const SEALED = { gas: 'CO2', P: 250, V: 10, T: 300 };
export const GAS_CARDS = [['n2', 'Nitrogen, 28 g/mol', 'N2'], ['o2', 'Oxygen, 32 g/mol', 'O2'], ['ar', 'Argon, 40 g/mol', 'Ar'], ['co2', 'Carbon dioxide, 44 g/mol', 'CO2']];

/** Stage 6: Tank Y in atmospheres and degrees C, with R in atmospheres. */
export const ATM_PLATE = { P: 2.5, V: 5, TC: 27 };
export const R_ATM = 0.0821;

/** Stage 7: Tank Z solving PV = nRT for pressure P in kPa. */
export const P_PLATE = { gas: 'N2', n: 0.50, V: 10.0, TC: 27 };

/* ------------------------------------------------------------------
   THE SEVEN STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    ...predictStage({
      key: QUEST_KEY,
      title: 'Heavy Gas, Light Gas',
      prompt: 'Predict: Between one mole of helium and one mole of carbon dioxide at the same temperature and pressure, which fills more volume?',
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
      body: 'A mole is a counting unit for particles: $1\\text{ mol} = 6.02 \\times 10^{23}$ particles. Now test whether the mass of those particles changes a gas\'s volume.',
      parts: [
        { title: 'Vess', see: 'mole-batch', body: 'The first two benches varied pressure, volume, and temperature for a fixed gas sample. Now we vary the amount of gas, counted in moles ($1\\text{ mol} = 6.02 \\times 10^{23}$ particles, a huge fixed count like a dozen).' },
        { title: 'Vess', body: 'Helium ($\\ce{He}$, single atoms) is light, while carbon dioxide ($\\ce{CO2}$, molecules made of one carbon and two oxygen atoms) is eleven times heavier. At one temperature, both share the same average kinetic energy.' }
      ]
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
      briefing: {
        speaker: 'Vess',
        body: 'Test your prediction on two cylinders at $273\\text{ K}$ and $101.3\\text{ kPa}$. Watch how hit frequency and force per hit balance out.',
        parts: [
          { title: 'Vess', body: 'Test your prediction on two cylinders at $273\\text{ K}$ ($0\\,^\\circ\\text{C}$) and ordinary air pressure ($101.3\\text{ kPa}$).' },
          { title: 'Vess', body: 'Watch the two bars under each cylinder: helium hits the walls often with lighter taps, while heavier $\\ce{CO2}$ hits less often with harder blows.' }
        ]
      },
      prompt: 'How many moles of carbon dioxide in Cylinder B fill the same volume as $1\\text{ mol}$ of helium in Cylinder A?',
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
        body: 'Faster light hits and harder heavy hits produce the same pressure per mole. One mole of any gas fills $22.4\\text{ L}$ at $0\\,^\\circ\\text{C}$ and $101.3\\text{ kPa}$: Avogadro\'s law.'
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
        body: 'You now have four laws linking $P$, $V$, $n$, and $T$. Combining them means $\\frac{PV}{nT}$ should equal one fixed number at every setting.',
        parts: [
          { title: 'Vess', body: 'You now have four laws: $P \\times V$ stays constant, while $P$ and $V$ grow with kelvin temperature ($T$), and $V$ grows with moles ($n$).' },
          { title: 'Vess', body: 'Combining all four means $\\frac{PV}{nT}$ should equal one fixed number (with units $\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$, where the dot means multiply) at every setting.' }
        ]
      },
      prompt: 'What constant value (in $\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$) does $\\frac{PV}{nT}$ equal across different dial settings?',
      widget,
      table: gasTable({
        pieces: R_CARDS.map(([id, label, v], i) => numCard(id, label, { x: 82 + (i % 2) * 20, y: 35 + Math.floor(i / 2) * 15 }, v)),
        fixtures: [r],
        zones: { slots: [{ id: 'answer', label: 'It comes to', at: { x: 92, y: 63 }, size: { w: 26, h: 9 } }] }
      }, { w: 118, h: 74, recorder: { at: { x: 92, y: 15 }, size: { w: 46, h: 22 }, xLabel: 'n × K', xUnit: 'mol K', yLabel: 'P × V', yUnit: 'kPa L' } }),
      hints: [
        'Press Record at two different dial settings so you have two sets of P, V, n, and T readings.',
        'Use the calculator to divide $P \\times V$ by $n \\times T$ at each recorded setting.',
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
        body: 'It equals $8.31$ at every setting. That constant is $R$ (the gas constant), and multiplying by $nT$ gives $PV = nRT$, the ideal gas law.',
        math: {
          find: 'the gas constant $R$ and the ideal gas law',
          key: [['P', 'pressure (kPa)'], ['V', 'volume (L)'], ['n', 'moles (mol)'], ['T', 'temperature (K)']],
          steps: [
            { tex: '\\frac{PV}{nT} = \\frac{101.3\\,\\text{kPa} \\times 22.4\\,\\text{L}}{1.00\\,\\text{mol} \\times 273\\,\\text{K}}', say: 'Substitute the readings from $1.00\\text{ mol}$ at $273\\text{ K}$ and $22.4\\text{ L}$.' },
            { tex: '\\frac{PV}{nT} = \\hl{8.31\\,\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}} = \\hl{R}', say: 'Every valid dial setting gives this same number, called $R$.' },
            { tex: '\\hl{PV = nRT}', say: 'Multiply both sides by $nT$ to get the ideal gas law.' }
          ]
        }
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
        body: 'Rearranging $PV = nRT$ gives $n = \\frac{PV}{RT}$ with $R = 8.31\\,\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$. Match $P$ in kPa, $V$ in liters, and $T$ in kelvin so units cancel.',
        parts: [
          { title: 'Vess', body: 'Stage 3 gave the ideal gas law, $PV = nRT$, with the constant $R = 8.31\\,\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$ (the dot means multiply). Dividing both sides by $RT$ puts moles on its own: $n = \\frac{PV}{RT}$.' },
          { title: 'Vess', body: 'The units of $R$ tell you what each reading needs: $P$ in kPa, $V$ in liters, and $T$ in kelvin. Step through an example tank below.' }
        ],
        worked: {
          find: 'the moles in a $12.0\\text{ L}$ tank at $200\\text{ kPa}$ and $300\\text{ K}$',
          key: [['P', '$200\\text{ kPa}$'], ['V', '$12.0\\text{ L}$'], ['T', '$300\\text{ K}$'], ['R', '$8.314\\,\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$']],
          steps: [
            { tex: 'PV = nRT \\implies n = \\hl{\\frac{PV}{RT}}', say: 'Divide both sides by $RT$ to get moles on its own.' },
            { tex: 'n = \\frac{\\hl{200\\,\\cancel{\\text{kPa}} \\times 12.0\\,\\cancel{\\text{L}}}}{\\hl{8.314\\,\\frac{\\cancel{\\text{L}}\\cdot\\cancel{\\text{kPa}}}{\\text{mol}\\cdot\\cancel{\\text{K}}} \\times 300\\,\\cancel{\\text{K}}}}', say: 'Put in each reading; kPa, liters, and kelvin cancel, leaving moles.' },
            { tex: 'n = \\frac{2400}{2494} = \\hl{0.96\\,\\text{mol}}', say: 'Multiply top and bottom, then divide to get the moles.' }
          ]
        }
      },
      prompt: 'How many moles of gas are in Tank X?',
      entry: { id: 'ans', label: 'Moles in Tank X', unit: 'mol' },
      widget,
      table: gasTable({ fixtures: [rx] }, { w: 90, h: 56 }),
      hints: [
        'Read Tank X\'s pressure (kPa), volume (L), and temperature (K) directly from the tank.',
        'Rearrange $PV = nRT$ to solve for moles: $n = \\frac{PV}{RT}$.',
        'Check that every reading is in the units $R$ expects (kPa, liters, and kelvin) before you divide.'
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
        body: 'For Tank X, $n = \\frac{400 \\times 10}{8.31 \\times 300} \\approx 1.60\\text{ mol}$. You found the amount of gas from outside without opening the tank.',
        math: {
          find: 'the moles of gas in Tank X',
          key: [['P', '$400\\text{ kPa}$'], ['V', '$10.0\\text{ L}$'], ['T', '$300\\text{ K}$']],
          steps: [
            { tex: 'n = \\frac{PV}{RT}', say: 'Use the ideal gas law solved for moles.' },
            { tex: 'n = \\frac{\\hl{400\\,\\cancel{\\text{kPa}} \\times 10.0\\,\\cancel{\\text{L}}}}{\\hl{8.314\\,\\frac{\\cancel{\\text{L}}\\cdot\\cancel{\\text{kPa}}}{\\text{mol}\\cdot\\cancel{\\text{K}}} \\times 300\\,\\cancel{\\text{K}}}}', say: 'Substitute Tank X\'s readings with matching units.' },
            { tex: 'n = \\frac{4000}{2494} = \\hl{1.60\\,\\text{mol}}', say: 'Divide the numerator by the denominator.' }
          ]
        }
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
      briefing: {
        speaker: 'Vess',
        body: 'Molar mass ($\\text{g/mol}$) is the mass of one mole of a substance. Find the gas\'s moles with $n = \\frac{PV}{RT}$, weigh it, and divide mass by moles.',
        parts: [
          { title: 'Vess', body: 'Now combine $n = \\frac{PV}{RT}$ with a balance to identify an unknown sealed gas. Molar mass ($\\text{g/mol}$) is the mass of one mole, found by dividing grams by moles.' },
          { title: 'Vess', body: 'Each gas has its own molar mass, so calculating $\\frac{\\text{mass}}{\\text{moles}}$ names the gas inside. Step through an example below.' }
        ],
        worked: {
          find: 'the molar mass of a sealed tank holding $2.0\\text{ mol}$ with mass $56\\text{ g}$',
          key: [['m', 'gas mass in g'], ['n', 'moles from $n = \\frac{PV}{RT}$']],
          steps: [
            { tex: 'M = \\frac{m}{n}', say: 'Molar mass is the gas mass divided by the number of moles.' },
            { tex: 'M = \\frac{\\hl{56\\,\\text{g}}}{\\hl{2.0\\,\\text{mol}}} = \\hl{28\\,\\text{g/mol}}', say: 'A molar mass of $28\\text{ g/mol}$ matches nitrogen ($\\ce{N2}$).' }
          ]
        }
      },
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
        'Divide the measured mass by the moles to find the mass of one mole of this gas.'
      ],
      check(state) {
        const t2 = state.table;
        if (!scaleRead(t2, 'scale').tank) return { ok: false, notYet: true, msg: 'Put the sealed tank on the scale first.' };
        const card = cardIn(t2, 'answer');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        const hit = GAS_CARDS.find(c => c[0] === card.id);
        if (hit && hit[2] === SEALED.gas) return { ok: true };
        return { ok: false, msg: `The gas in the sealed tank does not match ${card.label}.` };
      },
      reward: {
        log: 'Mass over moles named the gas.',
        title: 'Naming a Gas',
        body: 'The tank holds $1.00\\text{ mol}$ and $44\\text{ g}$ of gas, giving a molar mass of $44\\text{ g/mol}$: carbon dioxide.',
        math: {
          find: 'the molar mass of the gas in the sealed tank',
          key: [['P', '$250\\text{ kPa}$'], ['V', '$10.0\\text{ L}$'], ['T', '$300\\text{ K}$'], ['m', '$44.0\\text{ g}$ on the scale']],
          steps: [
            { tex: 'n = \\frac{250 \\times 10.0}{8.314 \\times 300} = \\hl{1.00\\,\\text{mol}}', say: 'Find the moles from the tank\'s pressure, volume, and temperature.' },
            { tex: 'M = \\frac{\\hl{44.0\\,\\text{g}}}{\\hl{1.00\\,\\text{mol}}} = \\hl{44\\,\\text{g/mol}}', say: 'Divide the mass by the moles; $44\\text{ g/mol}$ is $\\ce{CO2}$.' }
          ]
        }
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
        body: 'One atmosphere ($1\\text{ atm}$) equals $101.3\\text{ kPa}$. Match pressure in atm with $R = 0.0821\\,\\frac{\\text{L}\\cdot\\text{atm}}{\\text{mol}\\cdot\\text{K}}$ and convert Celsius to kelvin.',
        parts: [
          { title: 'Vess', body: 'Sea-level air pressure is $1\\text{ atm}$ (atmosphere), which equals $101.3\\text{ kPa}$. Dividing $R = 8.314\\,\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$ (a more exact value of $8.31$) by $101.3\\,\\frac{\\text{kPa}}{\\text{atm}}$ cancels kPa and gives $R = 0.0821\\,\\frac{\\text{L}\\cdot\\text{atm}}{\\text{mol}\\cdot\\text{K}}$.' },
          { title: 'Vess', body: 'The ideal gas law works identically in atmospheres as long as you match $R$ to atm and convert Celsius to kelvin first. Step through an example tank below.' }
        ],
        worked: {
          find: 'the moles in an $8.00\\text{ L}$ tank at $1.50\\text{ atm}$ and $127\\,^\\circ\\text{C}$',
          key: [['P', '$1.50\\text{ atm}$'], ['V', '$8.00\\text{ L}$'], ['R', '$0.0821\\,\\frac{\\text{L}\\cdot\\text{atm}}{\\text{mol}\\cdot\\text{K}}$']],
          steps: [
            { tex: 'T = 127 + 273 = \\hl{400\\,\\text{K}}', say: 'Convert Celsius to kelvin before substituting.' },
            { tex: 'n = \\frac{\\hl{1.50\\,\\cancel{\\text{atm}} \\times 8.00\\,\\cancel{\\text{L}}}}{\\hl{0.0821\\,\\frac{\\cancel{\\text{L}}\\cdot\\cancel{\\text{atm}}}{\\text{mol}\\cdot\\cancel{\\text{K}}} \\times 400\\,\\cancel{\\text{K}}}}', say: 'Use $R$ in atmospheres so every unit except mol cancels.' },
            { tex: 'n = \\frac{12.0}{32.84} = \\hl{0.365\\,\\text{mol}}', say: 'Divide top by bottom to find the moles.' }
          ]
        }
      },
      prompt: 'How many moles of gas are in Tank Y?',
      entry: { id: 'ans', label: 'Moles in Tank Y', unit: 'mol' },
      widget,
      table: gasTable({ fixtures: [ry, refPlaque] }, { w: 92, h: 64 }),
      hints: [
        'Read Tank Y\'s pressure (atm), volume (L), and temperature (°C) along with the Constants plaque.',
        'Convert the Celsius temperature to kelvin before using $PV = nRT$.',
        'Pressure here is in atm, so use the $R$ whose units match atm, liters, and kelvin.'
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
        body: '$2.5\\text{ atm}$, $5.0\\text{ L}$, and $300\\text{ K}$ give $0.51\\text{ mol}$. Using $27\\,^\\circ\\text{C}$ instead of $300\\text{ K}$ would give a number eleven times too large.',
        math: {
          find: 'the moles of gas in Tank Y',
          key: [['P', '$2.50\\text{ atm}$'], ['V', '$5.00\\text{ L}$'], ['T', '$27\\,^\\circ\\text{C}$']],
          steps: [
            { tex: 'T = 27 + 273 = \\hl{300\\,\\text{K}}', say: 'Convert $27\\,^\\circ\\text{C}$ to kelvin.' },
            { tex: 'n = \\frac{\\hl{2.50\\,\\cancel{\\text{atm}} \\times 5.00\\,\\cancel{\\text{L}}}}{\\hl{0.0821\\,\\frac{\\cancel{\\text{L}}\\cdot\\cancel{\\text{atm}}}{\\text{mol}\\cdot\\cancel{\\text{K}}} \\times 300\\,\\cancel{\\text{K}}}}', say: 'Use $R = 0.0821$ to match atmospheres.' },
            { tex: 'n = \\frac{12.5}{24.63} = \\hl{0.51\\,\\text{mol}}', say: 'Divide to get the moles in Tank Y.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const rz = rig('rz', { x: 46, y: 19 }, {
      cyls: [{ id: 'a', label: 'Tank Z', gas: P_PLATE.gas, n: P_PLATE.n, hold: 'V', V: P_PLATE.V, T: P_PLATE.TC + 273.15, sealed: true }],
      vmax: 10, w: 84, h: 32,
      title: 'Tank Z · N₂', show: { gauge: false, amount: true, volume: true, temperature: true }
    });
    const refPlaque = plaqueFixture('refz', 'Constants', { x: 46, y: 47 }, [
      '$R = 8.314\\,\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$',
      '$\\text{K} = {}^\\circ\\text{C} + 273$'
    ], { w: 84 });
    return {
      title: 'Finding Pressure from Moles',
      briefing: {
        speaker: 'Vess',
        body: 'Dividing $PV = nRT$ by $V$ solves for pressure instead: $P = \\frac{nRT}{V}$. Step through an example tank before calculating Tank Z\'s pressure.',
        parts: [
          { title: 'Vess', body: 'So far you solved $PV = nRT$ for moles ($n$). Dividing both sides by $V$ solves it for pressure instead: $P = \\frac{nRT}{V}$.' },
          { title: 'Vess', body: 'Tank Z\'s pressure meter is broken, but you know its moles, volume, and Celsius temperature. Step through a similar calculation below.' }
        ],
        worked: {
          find: 'the pressure of $0.80\\text{ mol}$ in $4.0\\text{ L}$ at $127\\,^\\circ\\text{C}$',
          key: [['n', '$0.80\\text{ mol}$'], ['V', '$4.0\\text{ L}$'], ['R', '$8.314\\,\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$']],
          steps: [
            { tex: 'T = 127 + 273 = \\hl{400\\,\\text{K}}', say: 'Convert Celsius to kelvin first.' },
            { tex: 'P = \\hl{\\frac{nRT}{V}} = \\frac{\\hl{0.80\\,\\cancel{\\text{mol}} \\times 8.314\\,\\frac{\\cancel{\\text{L}}\\cdot\\text{kPa}}{\\cancel{\\text{mol}}\\cdot\\cancel{\\text{K}}} \\times 400\\,\\cancel{\\text{K}}}}{\\hl{4.0\\,\\cancel{\\text{L}}}}', say: 'Divide both sides of $PV = nRT$ by $V$ and plug in the values.' },
            { tex: 'P = \\hl{665\\,\\text{kPa}}', say: 'All units cancel except kPa.' }
          ]
        }
      },
      prompt: 'What is the pressure inside Tank Z, in kilopascals?',
      entry: { id: 'ans', label: 'Pressure in Tank Z', unit: 'kPa' },
      widget,
      table: gasTable({ fixtures: [rz, refPlaque] }, { w: 92, h: 64 }),
      hints: [
        'Read Tank Z\'s amount (mol), volume (L), and temperature (°C) along with the Constants plaque.',
        'Convert the Celsius temperature to kelvin before using $P = \\frac{nRT}{V}$.',
        'Multiply $n$, $R$, and kelvin temperature, then divide by the volume in liters.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the pressure in kPa.' };
        const want = (P_PLATE.n * R * (P_PLATE.TC + 273.15)) / P_PLATE.V;
        if (Math.abs(v - want) / want < 0.03) return { ok: true };
        const celsiusTrap = (P_PLATE.n * R * P_PLATE.TC) / P_PLATE.V;
        if (Math.abs(v - celsiusTrap) / celsiusTrap < 0.15) {
          return { ok: false, msg: 'That pressure is about eleven times too small for 300 K.' };
        }
        return { ok: false, msg: v > want ? 'That is higher than Tank Z\'s pressure.' : 'That is lower than Tank Z\'s pressure.' };
      },
      reward: {
        log: 'Rearranging PV = nRT gives pressure directly.',
        title: 'Solving for Pressure',
        body: 'Using $27\\,^\\circ\\text{C} = 300\\text{ K}$ in $P = \\frac{nRT}{V}$ gives about $125\\text{ kPa}$ inside Tank Z.',
        math: {
          find: 'the pressure in Tank Z',
          key: [['n', '$0.50\\text{ mol}$'], ['V', '$10.0\\text{ L}$'], ['T', '$27\\,^\\circ\\text{C}$']],
          steps: [
            { tex: 'T = 27 + 273 = \\hl{300\\,\\text{K}}', say: 'Convert $27\\,^\\circ\\text{C}$ to kelvin.' },
            { tex: 'P = \\frac{\\hl{0.50\\,\\cancel{\\text{mol}} \\times 8.314\\,\\frac{\\cancel{\\text{L}}\\cdot\\text{kPa}}{\\cancel{\\text{mol}}\\cdot\\cancel{\\text{K}}} \\times 300\\,\\cancel{\\text{K}}}}{\\hl{10.0\\,\\cancel{\\text{L}}}}', say: 'Substitute Tank Z\'s readings into $P = \\frac{nRT}{V}$.' },
            { tex: 'P = \\frac{1247}{10.0} = \\hl{125\\,\\text{kPa}}', say: 'Divide by the volume to get the pressure in kPa.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-density',
    title: 'Weighing a Gas',
    briefing: {
      speaker: 'Vess',
      body: 'A gas\'s density $d$ is its mass divided by its volume. Weigh the flask with and without the gas to find the mass.',
      worked: {
        find: 'the molar mass of a gas of density $1.291\\,\\frac{\\text{g}}{\\text{L}}$ at $25\\,^\\circ\\text{C}$ and $100\\text{ kPa}$',
        key: [['d', '$\\frac{\\text{mass}}{\\text{volume}}$, in $\\frac{\\text{g}}{\\text{L}}$'], ['M', 'molar mass, in $\\frac{\\text{g}}{\\text{mol}}$']],
        steps: [
          { tex: 'PV = nRT \\Rightarrow \\frac{n}{V} = \\hl{\\frac{P}{RT}}', say: 'Rearrange the ideal gas law for the moles in each liter.' },
          { tex: 'M = \\frac{\\hl{d}}{\\frac{n}{V}} = \\hl{\\frac{dRT}{P}}', say: 'Grams in each liter divided by moles in each liter leaves grams per mole.' },
          { tex: 'M = \\frac{(1.291)(8.314)(298)}{100} = \\hl{32.0\\,\\frac{\\text{g}}{\\text{mol}}}', say: 'Put in the readings, with the temperature in kelvin.' }
        ]
      }
    },
    prompt: 'What is the molar mass of the gas in the flask?',
    entry: { id: 'ans', label: 'Molar mass', unit: '$\\frac{\\text{g}}{\\text{mol}}$' },
    widget,
    table: heatTable({ fixtures: [gWeighFixture('flask', TYPED_AT)] }, { w: TYPED_BOUNDS.w, h: TYPED_BOUNDS.h }),
    hints: [
      'Read the balance with the flask empty, then with it full.',
      'The difference between the two readings belongs to the gas alone.',
      'Turn that mass into a density, then use $M = \\frac{dRT}{P}$ with kelvin.'
    ],
    check: judgeNumber({
      entry: 'ans', want: FLASK_M, tol: 0.015, none: 'Type a number first.', other: 'Use the mass of the gas alone, its volume, its pressure and its kelvin temperature.',
      cases: [
        [(WEIGHED * R * FLASK.TC) / FLASK.P, 'That figure uses a temperature read from the wrong scale.', 0.03],
        [(FULL * R * 298.15) / FLASK.P, 'That weighs the glass too. Take away the empty flask.', 0.03],
        [WEIGHED, 'That is the mass of the gas in the flask, not of one mole of it.', 0.03],
        [(WEIGHED * 0.0821 * 298.15) / FLASK.P, 'That value of $R$ needs atmospheres. The gauge is in kilopascals.', 0.03]
      ]
    }),
    reward: {
      log: 'Density gives molar mass: M = dRT/P.',
      title: 'Molar Mass from Density',
      body: 'The gas has a molar mass of $44.0\\,\\frac{\\text{g}}{\\text{mol}}$. It weighs more than the same volume of air, so it settles near the floor when it leaks.',
      math: {
        find: 'the molar mass of the gas in the flask',
        key: [['d', 'density of the gas'], ['M', 'molar mass']],
        steps: [
          { tex: 'm = 154.089 - 152.314 = \\hl{1.775\\text{ g}}', say: 'Take the empty flask from the full one.' },
          { tex: 'd = \\frac{1.775\\text{ g}}{1.000\\text{ L}} = \\hl{1.775\\,\\frac{\\text{g}}{\\text{L}}}', say: 'Divide the mass by the volume.' },
          { tex: 'M = \\frac{dRT}{P} = \\frac{(\\hl{1.775})(8.314)(\\hl{298})}{\\hl{100}}', say: 'Put the density, the kelvin temperature and the pressure in.' },
          { tex: 'M = \\hl{44.0\\,\\frac{\\text{g}}{\\text{mol}}}', say: 'That is the mass of one mole, the figure for carbon dioxide.' }
        ]
      },
      last: true
    }
  }
];


/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: 'Vess',
  sections: [
    {
      heading: 'Summary',
      body: 'Equal moles of any gas fill equal volumes at the same temperature and pressure (Avogadro\'s law). Combining all gas relations gives the ideal gas law, $PV = nRT$, with $R = 8.31\\,\\frac{\\text{L}\\cdot\\text{kPa}}{\\text{mol}\\cdot\\text{K}}$ or $0.0821\\,\\frac{\\text{L}\\cdot\\text{atm}}{\\text{mol}\\cdot\\text{K}}$ and temperature always in kelvin. A gas\'s density gives its molar mass: $M = \\frac{dRT}{P}$.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

export const SOLUTIONS = [
  [put('co2', 'slot:predict')],
  [dial('rb', 'amount', 2)],
  [dial(RIG, 'temp', 2), { run: RIG }, dial(RIG, 'amount', 2), { run: RIG }, put('n831', 'slot:answer')],
  [typed('ans', '1.60')],
  [put('sealed', 'slot:scale.pan'), put('co2', 'slot:answer')],
  [typed('ans', '0.51')],
  [typed('ans', '125')],
  [dial('flask', 's', 2), typed('ans', '44.0')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [dial('rb', 'amount', 3)],
  [dial(RIG, 'temp', 2), { run: RIG }, dial(RIG, 'amount', 2), { run: RIG }, put('n0831', 'slot:answer')],
  [typed('ans', '16')],
  [put('sealed', 'slot:scale.pan'), put('n2', 'slot:answer')],
  [typed('ans', '5.6')],
  [typed('ans', '11.2')],
  [dial('flask', 's', 2), typed('ans', '3.69')]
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
