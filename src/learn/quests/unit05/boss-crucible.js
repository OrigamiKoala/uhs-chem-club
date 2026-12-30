/**
 * boss-crucible.js — Learn world 5 elite: THE CRUCIBLE.
 *
 * The Fifth Guild's geothermal siphon core at the rim of the caldera. It is made of everything Ember Reach measured, and each of its
 * five phases puts the TABLETOP of a bench the player has worked back in front of them, on the heat kit (`table/kits/heat.js`), with a
 * new substance on the table and the Crucible standing in the table's corner, watching it. Each phase is a different tool and ONE decision:
 *
 *   1  the jacket    the heat a weighed water jacket caught                  (the cup, bench 2)
 *   2  the coil      the ledger of the bonds in ammonia, read                (the ledger, bench 4)
 *   3  the slag      iron oxide split, from two measured steps               (the stack, bench 5)
 *   4  the vent      the entropy change of splitting steam                   (the entropy table, bench 6)
 *   5  the seal      the temperature at which a limestone seal gives way     (the balance plot, bench 7)
 *
 * The fight keeps every rule a bench stage keeps. A phase prompt states the objective and never the route. A hint rung is one sentence
 * and never the answer; rung 1 names the control. A refusal names what the table shows, never the rule. Nothing blocks a correct commit.
 * A miss costs one point of Integrity and three knock the table back, with every reading and hint still kept. The foe is the Crucible
 * itself, in the corner pad of each table (`table/layout.js` `FOE_PAD`): it only observes, and a boss phase never declares a field stage
 * (the walk is suspended while the Crucible stands). No prediction is asked here: a boss tests what the benches taught.
 *
 * Clearing it files the Case File clue `clue_ember_siphon`. The boss pays no XP: the main story never does.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import {
  heatTable, eqn, bondChip, rxnFixture, cupFixture, plotFixture, plaqueFixture, markerFixture, selectorFixture, ledgerFixture, stackFixture, markerRead, dialAt,
  plotRead, ledgerRead, stackRead, cupRead, whereIs, fixed, gibbsFreeEnergy, SPECIFIC_HEAT_WATER, FORMATION_TABLE, bondEnthalpySum, heatTransfer, crossingTemperature
} from '../../table/kits/heat.js';
import { session } from '../../../session.js';
import { markFights } from '../../table/near.js';

export const meta = { stageCount: 5 };

export const BUILDS_ON = [
  'unit05/q2-calorimetry', 'unit05/q4-bonds', 'unit05/q5-hess', 'unit05/q6-entropy', 'unit05/q7-gibbs'
];

const SPEAKER = 'Vess';

/** Every key on these tables says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/** The Crucible, as every phase's foe: one body, watching the table. It reads no probe, it only observes. */
const CRUCIBLE_FOE = [{ id: 'crucible', label: 'The Crucible' }];

const widget = { type: 'table', label: 'The bench' };
const MOUTH = 'slot:jacket.mouth';

const JACKET_KJ = heatTransfer(500, SPECIFIC_HEAT_WATER, 20) / 1000; // 41.84
const NH3 = bondEnthalpySum(
  [{ bond: 'N≡N', count: 1 }, { bond: 'H-H', count: 3 }],
  [{ bond: 'N-H', count: 6 }]
); // broken 2253, formed 2346, net -93
const T_SEAL = crossingTemperature(176, 160); // 1100
const DS_STEAM = 2 * FORMATION_TABLE['H2(g)'].S0 + FORMATION_TABLE['O2(g)'].S0 - 2 * FORMATION_TABLE['H2O(g)'].S0; // +89.0

const STACK_TRAY = { id: 'stack', label: '', at: { x: 78, y: 40 }, size: { w: 50, h: 62 }, cell: 48, cellH: 13 };

/** The reward card of each stage: the idea just worked out, named. No new word is introduced here. */
const S0 = id => FORMATION_TABLE[id].S0;
const STAGE_REWARDS = [
  {
    reward: {
      log: 'The jacket\'s temperature rise gave the heat.',
      title: 'Jacket Vented',
      body: 'The 500 g jacket rose 20.0 °C, absorbing $500 \\times 4.184 \\times 20.0 = 41{,}840\\text{ J}$, or about 41.8 kJ.',
      math: {
        find: 'the heat absorbed by the 500 g cooling jacket in kJ',
        key: [['q', 'heat, in J or kJ'], ['m', 'mass of water, in g'], ['\\Delta T', 'temperature rise, in °C']],
        steps: [
          { tex: 'q = (500\\text{ g})(4.184\\tfrac{\\text{J}}{\\text{g}\\cdot{}^\\circ\\text{C}})(20.0\\,{}^\\circ\\text{C}) = 41{,}840\\text{ J}', say: 'Use $q = m c \\Delta T$ for the water in the cooling jacket.' },
          { tex: '\\frac{\\hl{41{,}840\\text{ J}}}{1{,}000} \\approx \\hl{41.8\\text{ kJ}}', say: 'Divide by 1,000 to convert joules into kilojoules.' }
        ]
      }
    }
  },
  {
    reward: {
      log: 'New bonds released more energy than old bonds cost.',
      title: 'Coil Cooled',
      body: `Breaking the bonds absorbed ${NH3.broken.toLocaleString('en-US')} kJ and forming six $\\ce{N-H}$ bonds released ${NH3.formed.toLocaleString('en-US')} kJ, giving $\\Delta H \\approx -93\\text{ kJ}$.`,
      math: {
        find: 'the estimated $\\Delta H$ for $\\ce{N2 + 3 H2 -> 2 NH3}$',
        key: [['\\text{broken}', 'reactant bonds (+)'], ['\\text{formed}', 'product bonds (−)']],
        steps: [
          { tex: '\\text{broken} = 945 + 3(436) = 2{,}253\\text{ kJ}', say: 'One $\\ce{N#N}$ bond and three $\\ce{H-H}$ bonds absorb 2,253 kJ.' },
          { tex: '\\text{formed} = \\hl{6(391) = 2{,}346\\text{ kJ}}', say: 'Two $\\ce{NH3}$ molecules form six $\\ce{N-H}$ bonds, releasing 2,346 kJ.' },
          { tex: '\\Delta H \\approx \\hl{2{,}253 - 2{,}346 = -93\\text{ kJ}}', say: 'Broken minus formed gives $-93\\text{ kJ}$, releasing heat.' }
        ]
      }
    }
  },
  {
    reward: {
      log: 'Two steps combined to split the slag.',
      title: 'Slag Cracked',
      body: 'Flipping the second step changed its $\\Delta H$ to $+849.0\\text{ kJ}$ so $\\ce{CO}$ and $\\ce{CO2}$ canceled. By Hess\'s law, splitting iron oxide has $\\Delta H = +824.2\\text{ kJ}$.',
      math: {
        find: '$\\Delta H$ for $\\ce{Fe2O3(s) -> 2 Fe(s) + 1.5 O2(g)}$',
        key: [['\\Delta H', 'enthalpy change of each step, in kJ']],
        steps: [
          { tex: '\\text{step 1}: -24.8\\text{ kJ}', say: 'Keep the first step as written so $\\ce{Fe2O3}$ stays on the left.' },
          { tex: '\\text{step 2 (flipped)}: \\hl{+849.0\\text{ kJ}}', say: 'Flipping step 2 reverses its sign and cancels $\\ce{CO}$ and $\\ce{CO2}$.' },
          { tex: '\\Delta H = \\hl{-24.8 + 849.0 = +824.2\\text{ kJ}}', say: 'Add both steps to get the target enthalpy change.' }
        ]
      }
    }
  },
  {
    reward: {
      log: 'Two moles of gas became three.',
      title: 'Vent Sealed',
      body: `$\\Delta S = (2 \\times ${S0('H2(g)')} + ${S0('O2(g)')}) - 2 \\times ${S0('H2O(g)')} = +${DS_STEAM.toFixed(1)}\\text{ J/(mol}\\cdot\\text{K)}$. Two moles of gas became three, raising entropy.`,
      math: {
        find: '$\\Delta S$ for $\\ce{2 H2O(g) -> 2 H2(g) + O2(g)}$',
        key: [['S^\\circ', 'standard entropy at 298 K, in $\\text{J/(mol}\\cdot\\text{K)}$']],
        steps: [
          { tex: 'S^\\circ_{\\text{products}} = 2(130.7) + 205.2 = 466.6', say: 'Two moles of $\\ce{H2(g)}$ plus one mole of $\\ce{O2(g)}$.' },
          { tex: 'S^\\circ_{\\text{reactants}} = \\hl{2(188.8) = 377.6}', say: 'Two moles of $\\ce{H2O(g)}$.' },
          { tex: '\\Delta S = \\hl{466.6 - 377.6 = +89.0\\;\\text{J/(mol}\\cdot\\text{K)}}', say: 'Products minus reactants is positive because 2 mol of gas become 3 mol.' }
        ]
      }
    }
  },
  {
    reward: {
      log: 'The seal broke down where $\\Delta G$ reached zero.',
      title: 'Seal Broken',
      body: '$\\Delta G$ equals zero where $\\Delta H = T\\Delta S$, so $T = \\frac{176{,}000}{160} = 1{,}100\\text{ K}$. Above 1,100 K, $\\Delta G$ is negative and the limestone breaks down spontaneously.',
      math: {
        find: 'the crossover temperature where the limestone seal breaks down',
        key: [['\\Delta H', 'enthalpy change, in J'], ['\\Delta S', 'entropy change, in J/K']],
        steps: [
          { tex: '\\Delta H = +176\\text{ kJ} = 176{,}000\\text{ J}', say: 'Convert $\\Delta H$ from kilojoules to joules to match $\\Delta S$.' },
          { tex: 'T = \\frac{\\Delta H}{\\Delta S} = \\frac{\\hl{176{,}000\\text{ J}}}{\\hl{160\\text{ J/K}}}', say: 'Set $\\Delta G = 0$ and solve for $T$.' },
          { tex: 'T = \\hl{1{,}100\\text{ K}}', say: 'Above 1,100 K, $\\Delta G$ turns negative and the seal decomposes.' }
        ]
      },
      last: true
    }
  }
];

/* ------------------------------------------------------------------
   THE FIVE PHASES
   Each keeps the top-right corner clear for the foe (`FOE_PAD`: x from 126.5, y to 23.5 on a 150 x 64 table).
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const c = cupFixture('jacket', { x: 27, y: 32 }, { title: 'Cooling jacket · 500 g', water: 500, T0: 20, joules: Math.round(JACKET_KJ * 1000) });
    return {
      id: 'p1-jacket',
      title: 'Phase 1 · The Jacket',
      briefing: { speaker: SPEAKER, body: 'Start with calorimetry from Bench 2. Use the water jacket\'s mass, water\'s $c$ ($4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$), and the temperature rise to find the heat absorbed in kilojoules.' },
      prompt: 'How much heat (in kJ) did the water jacket absorb from the Crucible?',
      entry: { id: 'kj', label: 'Heat absorbed', unit: 'kJ' },
      widget,
      table: heatTable({
        bounds: { w: 112, h: 64 },
        fixtures: [
          c.fixture,
          plaqueFixture('ref', 'Reference', { x: 80, y: 42 }, ['$q = C \\Delta T \\quad (C = m c)$', '$c$ of water $= 4.184\\text{ J/(g}\\cdot{}^\\circ\\text{C)}$', '1 kJ = 1,000 J'], { w: 54, h: 32 })
        ],
        zones: { slots: [c.slot] }
      }),
      foes: CRUCIBLE_FOE,
      encounter: {
        species: 'the crucible',
        act: 'Meter Heat',
        intent: 'The Crucible transfers excess heat into its water jacket.',
        counter: 'The water jacket does not match that heat reading; check $m$, $c$, $\\Delta T$, and your kJ conversion.',
        hit: 'A hairline crack opens across the Crucible\'s cooling jacket.'
      },
      hints: [
        'Read the jacket\'s mass on the calorimeter and the RISE beside its thermometer.',
        'Substitute the mass, $c$ of water, and RISE into $q = m c \\Delta T$.',
        'The formula gives joules, so divide by 1,000 to convert to kilojoules.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'kj');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the heat in kilojoules.' };
        if (Math.abs(v - JACKET_KJ) < 1.1) return { ok: true };
        return { ok: false, msg: `${v} kJ would warm the 500 g jacket by ${fixed((v * 1000) / (500 * SPECIFIC_HEAT_WATER), 1)} °C, but it rose ${fixed(cupRead(t, 'jacket').dT, 1)} °C.` };
      },
      ...STAGE_REWARDS[0]
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    return {
      id: 'p2-bonds',
      title: 'Phase 2 · The Coil',
      briefing: { speaker: SPEAKER, body: 'Next, use bond enthalpies from Bench 4. Compare the energy absorbed to break the reactant bonds with the energy released forming ammonia.' },
      prompt: 'What is the estimated $\\Delta H$ for $\\ce{N2 + 3 H2 -> 2 NH3}$?',
      entry: { id: 'dH', label: 'Estimated $\\Delta H$', unit: 'kJ' },
      widget,
      table: heatTable({
        bounds: { w: 108, h: 64 },
        pieces: [
          { ...bondChip('nn', 'N≡N', { x: 17, y: 16 }, { note: 'nitrogen' }), zone: 'tray:broken' },
          { ...bondChip('hh', 'H-H', { x: 17, y: 30 }, { count: 3, note: 'hydrogen' }), zone: 'tray:broken' },
          { ...bondChip('nh', 'N-H', { x: 17, y: 44 }, { count: 6, note: 'ammonia' }), zone: 'tray:formed' }
        ],
        fixtures: [
          ledgerFixture('ledger', { x: 75, y: 42 }, { broken: 'broken', formed: 'formed', hideNet: true, w: 54, h: 32, title: '$\\ce{N2 + 3 H2 -> 2 NH3}$' })
        ],
        zones: {
          trays: [
            { id: 'broken', label: 'Broken', at: { x: 22, y: 18 }, size: { w: 32, h: 27 }, cell: 28, cellH: 13 },
            { id: 'formed', label: 'Formed', at: { x: 22, y: 50 }, size: { w: 32, h: 18 }, cell: 28, cellH: 13 }
          ]
        }
      }),
      foes: CRUCIBLE_FOE,
      encounter: {
        species: 'the crucible',
        act: 'Balance Bonds',
        intent: 'Nitrogen and hydrogen charge the Crucible\'s synthesis coil.',
        counter: 'The synthesis coil\'s bond balance does not match that $\\Delta H$; check broken versus formed.',
        hit: 'The Crucible\'s synthesis coil shudders and dims.'
      },
      hints: [
        'Read the Broken and Formed totals on the bond table.',
        'Compare the energy absorbed by broken bonds with the energy released by formed bonds.',
        'When bond formation releases more energy than breaking absorbs, $\\Delta H$ is negative.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'dH');
        if (v == null || Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Enter the estimated $\\Delta H$ in kJ, including its sign.' };
        if (Math.abs(v - NH3.net) <= 2) return { ok: true };
        const r = ledgerRead(t, 'ledger');
        return { ok: false, msg: `The bond table shows ${r.broken} kJ absorbed (broken) and ${r.formed} kJ released (formed); check the difference and sign of ${v} kJ.` };
      },
      ...STAGE_REWARDS[1]
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const S = 'Fe₂O₃(s)'; const FE = 'Fe(s)'; const CO = 'CO(g)'; const CO2 = 'CO₂(g)'; const O2 = 'O₂(g)';
    return {
      id: 'p3-hess',
      title: 'Phase 3 · The Slag',
      briefing: { speaker: SPEAKER, body: 'Now apply Hess\'s law from Bench 5. Stack and flip the needed steps so intermediates cancel and leave the target iron-oxide equation.' },
      prompt: 'Which steps, flipped as needed, add up to $\\ce{Fe2O3(s) -> 2 Fe(s) + 1.5 O2(g)}$?',
      widget,
      table: heatTable({
        bounds: { w: 146, h: 78 },
        pieces: [
          eqn('c1', { x: 26, y: 16 }, [[1, S], [3, CO]], [[2, FE], [3, CO2]], -24.8),
          eqn('c2', { x: 26, y: 36 }, [[3, CO], [1.5, O2]], [[3, CO2]], -849.0),
          eqn('c3', { x: 26, y: 56 }, [[1, 'C(s)'], [1, O2]], [[1, CO2]], -393.5)
        ],
        fixtures: [
          stackFixture('wanted', { x: 125, y: 49 }, { tray: 'stack', target: { lhs: [[1, S]], rhs: [[2, FE], [1.5, O2]] }, hideSum: true, title: '', w: 38, h: 46, ladder: { lo: -900, hi: 900 } })
        ],
        zones: { trays: [STACK_TRAY] }
      }),
      foes: CRUCIBLE_FOE,
      encounter: {
        species: 'the crucible',
        act: 'Stack Steps',
        intent: 'Molten iron slag seals the plates of the Crucible\'s lower exchanger.',
        counter: 'Your stacked steps do not cancel to the target reaction yet.',
        hit: 'The lower exchanger\'s molten slag cracks apart.'
      },
      hints: [
        'Compare the target reaction at the top with the combined reaction printed below it.',
        'Spot the substances in your stack that do not belong in the target reaction.',
        'Two cards with the same substance on the same side will not cancel, so flip one of them.'
      ],
      check(state) {
        const t = state.table;
        const r = stackRead(t, 'wanted');
        if (r.empty) return { ok: false, notYet: true, msg: 'Add cards to the stack first.' };
        if (r.matches) return { ok: true };
        return { ok: false, msg: 'Your stack adds up to a different reaction than the target; compare both reactions substance by substance.' };
      },
      ...STAGE_REWARDS[2]
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const s0 = id => FORMATION_TABLE[id].S0;
    return {
      id: 'p4-entropy',
      title: 'Phase 4 · The Vent',
      briefing: { speaker: SPEAKER, body: 'Now apply standard entropies from Bench 6. Remember to multiply each gas\'s $S^\\circ$ by its coefficient in the equation.' },
      prompt: 'What is the entropy change ($\\Delta S^\\circ$, in J/K) for $\\ce{2 H2O(g) -> 2 H2(g) + O2(g)}$?',
      entry: { id: 'dS', label: 'Entropy change $\\Delta S$', unit: '$\\text{J/(mol}\\cdot\\text{K)}$' },
      widget,
      table: heatTable({
        bounds: { w: 118, h: 66 },
        fixtures: [
          plaqueFixture('s0', 'Standard entropy at 298 K, $\\text{J/(mol}\\cdot\\text{K)}$', { x: 34, y: 34 }, [`$\\ce{H2O(g)}$    ${s0('H2O(g)')}`, `$\\ce{H2(g)}$    ${s0('H2(g)')}`, `$\\ce{O2(g)}$    ${s0('O2(g)')}`], { w: 60, h: 50 }),
          rxnFixture('atoms', { x: 91, y: 44 }, { lhs: [[2, 'H₂O']], rhs: [[2, 'H₂'], [1, 'O₂']], w: 46, h: 34 })
        ]
      }),
      foes: CRUCIBLE_FOE,
      encounter: {
        species: 'the crucible',
        act: 'Count Gas',
        intent: 'The Crucible\'s top vent splits steam into hydrogen and oxygen, turning two moles of gas into three.',
        counter: 'The top vent\'s entropy does not match that $\\Delta S$; check the equation coefficients.',
        hit: 'The Crucible\'s top vent seals shut with a hiss.'
      },
      hints: [
        'Read each gas\'s standard entropy on the plate and its coefficient in the equation.',
        'Compare the total entropy of the products with the total entropy of the reactants.',
        'Multiply each entropy by its coefficient in the equation before subtracting reactants from products.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'dS');
        if (v == null || Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Enter the entropy change in $\\text{J/(mol}\\cdot\\text{K)}$.' };
        if (Math.abs(v - DS_STEAM) <= 1.2) return { ok: true };
        if (Math.abs(v + DS_STEAM) <= 2) return { ok: false, msg: 'That negative sign means entropy decreases, but the reaction turns 2 mol of gas into 3 mol.' };
        if (Math.abs(v - (2 * s0('H2(g)') + s0('O2(g)'))) <= 2) return { ok: false, msg: `That is the products' entropy alone (${(2 * s0('H2(g)') + s0('O2(g)')).toFixed(1)}), without subtracting the reactant.` };
        if (Math.abs(v - (2 * s0('H2(g)') + s0('O2(g)') - s0('H2O(g)'))) <= 2) return { ok: false, msg: `That subtracts $\\ce{H2O(g)}$ (${s0('H2O(g)')}) only once, but the equation uses 2 mol.` };
        return { ok: false, msg: `${v} $\\text{J/(mol}\\cdot\\text{K)}$ is too ${v > DS_STEAM ? 'high' : 'low'}; recheck the product and reactant totals using the equation coefficients.` };
      },
      ...STAGE_REWARDS[3]
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    return {
      id: 'p5-gibbs',
      title: 'Phase 5 · The Seal',
      briefing: { speaker: SPEAKER, body: 'Finish with Gibbs free energy from Bench 7 on the limestone breakdown ($\\ce{CaCO3 -> CaO + CO2}$) from Benches 5 and 6. Find where $\\Delta G$ crosses zero.' },
      prompt: 'At what temperature (in kelvin) does the limestone seal start to break down on its own?',
      entry: { id: 'T', label: 'The seal breaks down above', unit: 'K' },
      widget,
      table: heatTable({
        bounds: { w: 122, h: 68 },
        fixtures: [
          plotFixture('plot', { x: 34, y: 34 }, { dH: 176, dS: 160, Ts: [600, 800, 1000, 1200, 1400], tempStart: 2, hideCrossing: true, bars: true, title: 'Limestone seal', w: 60, h: 56 }),
          plaqueFixture('ref', 'The reaction', { x: 93, y: 44 }, ['$\\ce{CaCO3(s) -> CaO(s) + CO2(g)}$', '$\\Delta H \\approx +176\\text{ kJ}$', '$\\Delta S \\approx +160\\text{ J/(mol}\\cdot\\text{K)}$', '$\\Delta G = \\Delta H - T\\Delta S$', '1 kJ = 1,000 J'], { w: 50, h: 36 })
        ]
      }),
      foes: CRUCIBLE_FOE,
      encounter: {
        species: 'the crucible',
        act: 'Find Crossing',
        intent: 'The Crucible heats its core toward the temperature where its limestone seal breaks down.',
        counter: 'At that temperature the limestone seal has not crossed $\\Delta G = 0$ yet.',
        hit: 'The Crucible splits along its firebrick seams and cools into dark slag.'
      },
      hints: [
        'Slide the Temperature dial to find the two temperatures where $\\Delta G$ switches from positive to negative.',
        'The seal starts to break down at the exact temperature between them where $\\Delta G$ equals zero.',
        'At that crossing temperature, $\\Delta H$ and $T\\Delta S$ are equal once both are in the same units.'
      ],
      check(state) {
        const t = state.table;
        const v = entryNumber(t, 'T');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the temperature in kelvin.' };
        if (Math.abs(v - T_SEAL) <= 15) return { ok: true };
        return { ok: false, msg: `At ${v} K, $T\\Delta S$ is ${fixed((v * 160) / 1000, 1, true)} kJ and $\\Delta H$ is $+176\\text{ kJ}$, giving $\\Delta G = ${fixed(gibbsFreeEnergy(176, 160, v), 1, true)}\\text{ kJ}$.` };
      },
      ...STAGE_REWARDS[4]
    };
  })()
];


/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  clueAwarded: 'clue_ember_siphon',
  sections: [
    {
      heading: 'The Siphon Manifold',
      body: 'You shut down the Crucible using all five tools from Ember Reach: calorimetry, bond energies, Hess\'s law, gas entropy, and the temperature where $\\Delta G$ crosses zero.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const sort = spec => Object.entries(spec).map(([id, tray]) => put(id, `tray:${tray}`));
const stack = (...ids) => ids.map(id => put(id, 'tray:stack'));

export const SOLUTIONS = [
  [{ type: { entry: 'kj', value: '42' } }],
  [{ type: { entry: 'dH', value: '-93' } }],
  [...stack('c1', 'c2'), { flip: 'c2' }],
  [{ type: { entry: 'dS', value: '89.0' } }],
  [dial('plot', 'temp', 4), { type: { entry: 'T', value: '1100' } }]
];

export const MISSES = [
  [{ type: { entry: 'kj', value: '22' } }],
  [{ type: { entry: 'dH', value: '93' } }],
  [...stack('c1', 'c2')],
  [{ type: { entry: 'dS', value: '-89.0' } }],
  [{ type: { entry: 'T', value: '800' } }]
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
  // Clearing the last phase files the clue. The boss pays no XP, so this is not a rail.
  const bossCtx = {
    ...ctx,
    reportComplete() {
      ctx.reportComplete();
      session.recordClue?.(DEBRIEF.clueAwarded);
    }
  };
  const runner = createRunner(container, bossCtx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() { /* the table is the stage; there are no keys or readouts to lay out */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the real tables. */
export const CHECKS = { JACKET_KJ, NH3, T_SEAL, DS_STEAM };
export { plotRead, whereIs };

markFights(STAGES);
