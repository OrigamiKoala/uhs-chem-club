/**
 * q4-mixtures.js — Bellows, bench four: PARTIAL PRESSURES.
 *
 * 1  PREDICT: helium added to neon, what happens to neon's own pressure
 * 2  TEST: open both tanks into the common tank                    -> Partial pressure, Dalton's law
 * 3  nitrogen's 75% share matches its 75% of the moles             -> Sharing the pressure
 * 4  partial pressure of nitrogen from four tanks (worked case)    -> Mole fraction
 * 5  rank four tanks by pressure from mass and molar mass          -> Moles, not mass
 * 6  gas collected over water                                      -> Vapor pressure
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import {
  gasTable, rig, tank, commonTank, tankRead, planMixture, plaqueFixture, hitsFixture, R
} from '../../table/kits/gas.js';
import { widget, put, cardIn, predictStage, choiceColumn, typed } from './_shared.js';

export const meta = { stageCount: 6 };

export const VOCABULARY = [
  { term: /\bpartial pressures?\b/i, introducedAt: 2 },
  { term: /\bdalton.?s law\b/i, introducedAt: 2 },
  { term: /\bmole fractions?\b/i, introducedAt: 4 },
  { term: /\bvapor pressure\b/i, introducedAt: 6 }
];

/** The gas laws, pressure and the mole are plain words here. */
export const BUILDS_ON = ['unit04/q3-ideal', 'unit04/q2-laws'];

export const QUEST_KEY = 'unit04/q4-mixtures';

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/* ------------------------------------------------------------------
   THE TABLES
   ------------------------------------------------------------------ */

const CT = 'ct';
const VALVES = `${CT}.valves`;

const T0 = 300;
const V0 = 10;
export const HELIUM = { gas: 'He', n: 1 };
export const NEON = { gas: 'Ne', n: 0.6 };
export const GUESSES = [['same', 'The same'], ['lower', 'Lower'], ['higher', 'Higher']];

/** Stage 4's four tanks (total 4.0 mol, N2 = 2.4 mol) in a 99.77 L common tank at 300 K (total 100 kPa). */
export const SHARE_V = 99.77;
export const SHARE = [['a', 'He', 0.4], ['b', 'Ne', 0.4], ['c', 'N2', 2.4], ['d', 'CO2', 0.8]];
export const SHARE_N2 = 2.4 / 4.0;

/** Stage 5's tanks (20 L, 300 K): the heaviest gas has fewer moles than the lightest. */
export const RANK = [['a', 'N2', 1.0], ['b', 'CO2', 0.5], ['c', 'He', 1.5], ['d', 'Xe', 0.6]];
export const RANK_V = 20;

/** Stage 6: a flask of gas over water. */
export const OVER_WATER = { total: 752, vapor: 24 };

const t10 = (id, label, at, gas, n, extra = {}) => tank(id, label, at, { gas, n, V: V0, T: T0, gaugeMax: 400, ...extra });

/* ------------------------------------------------------------------
   THE SIX STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    ...predictStage({
      key: QUEST_KEY,
      title: 'A Second Gas',
      prompt: 'Predict: When helium is added to a tank of neon at the same temperature, what happens to the neon\'s own pressure?',
      items: GUESSES,
      props: [
        tank('prop-he', 'He', { x: 0, y: 0 }, { gas: 'He', n: 1, V: V0, T: T0, noGauge: true, fixed: true }),
        tank('prop-ne', 'Ne', { x: 0, y: 0 }, { gas: 'Ne', n: 0.6, V: V0, T: T0, noGauge: true, fixed: true })
      ],
      hints: [
        'Think about whether adding helium changes how fast or how often neon particles hit the walls.',
        'Gas is mostly empty space, so neon particles keep moving across the tank as before.',
        'Ask whether neon\'s wall collisions depend on another gas sharing the same container.'
      ],
      reward: {
        log: 'Prediction recorded.',
        title: 'Prediction Recorded',
        body: 'Your guess is locked in. Next, you will open two tanks into a common tank to test neon\'s pressure.'
      }
    }),
    briefing: {
      speaker: 'Vess',
      body: 'Bench 3 showed that gas pressure depends on temperature, volume, and moles, not which gas it is. Now predict what happens when two gases share one tank.',
      parts: [
        { title: 'Vess', body: 'Bench 3 showed that a gas\'s pressure depends on temperature, volume, and moles of particles, not which kind of gas it is.' },
        { title: 'Vess', body: 'Now imagine adding a second gas into a rigid tank that already holds neon. Remember that a gas is mostly empty space between moving particles.' }
      ]
    }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const ct = commonTank(CT, { x: 38, y: 38 }, { V: V0, T: T0, of: VALVES, show: { partials: true, volume: false, temperature: false }, words: 2, w: 72, tankH: 52 });
    const ch = choiceColumn(GUESSES, { x: 100, slotId: 'show', slotLabel: 'What neon\'s pressure did', cardY0: 25, pitch: 13.5, slotY: 64 });
    return {
      title: 'Each Gas Alone',
      choice: { slot: 'show', options: ['same', 'lower', 'higher'] },
      briefing: {
        speaker: 'Vess',
        body: 'Test your prediction by opening neon alone into the common tank, then opening helium beside it. Compare neon\'s own pressure before and after.',
        parts: [
          { title: 'Vess', body: 'Test your prediction by releasing neon into the common tank alone to see its pressure, then releasing helium into the same tank with it.' }
        ]
      },
      prompt: 'When helium joins neon in the common tank, what happens to neon\'s own pressure?',
      widget,
      table: gasTable({
        pieces: [
          t10('a', 'TANK A', { x: 90, y: 10 }, HELIUM.gas, HELIUM.n), t10('b', 'TANK B', { x: 110, y: 10 }, NEON.gas, NEON.n),
          ...ch.pieces
        ],
        fixtures: [ct.fixture],
        zones: { trays: [ct.tray], slots: [ch.slot] }
      }, { w: 124, h: 76 }),
      hints: [
        'Drag Tank B (neon), then Tank A (helium), into the glass common tank.',
        'Watch neon\'s pressure reading when it is alone, then again after helium opens beside it.',
        'Compare neon\'s pressure before and after adding helium, then pick the matching answer.'
      ],
      check(state) {
        const t = state.table;
        const open = Object.values(t.pieces).filter(p => p.zone === `tray:${VALVES}`);
        if (open.length < 2) return { ok: false, notYet: true, msg: 'Open both Tank A and Tank B into the common tank first so you can compare neon\'s pressure.' };
        const card = cardIn(t, 'show');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        const alone = planMixture([{ gas: NEON.gas, n: NEON.n }], T0, V0).rows[0].P;
        const mixed = planMixture([{ gas: HELIUM.gas, n: HELIUM.n }, { gas: NEON.gas, n: NEON.n }], T0, V0).rows.find(r => r.gas === NEON.gas).P;
        const want = Math.abs(mixed - alone) < 1e-6 ? 'same' : mixed < alone ? 'lower' : 'higher';
        if (card.id === want) return { ok: true };
        return { ok: false, msg: 'Compare neon\'s partial pressure when alone with its partial pressure after helium joins it.' };
      },
      reward: {
        log: 'Neon has the same pressure alone and in the mixture.',
        title: 'Partial Pressure',
        body: 'Neon kept its own $150\\text{ kPa}$ pressure when helium joined it. Each gas\'s own pressure is its partial pressure, and they add to the total (Dalton\'s law).',
        model: { type: 'bellows-scene', scene: 'mix-share' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const ct = commonTank(CT, { x: 42, y: 44 }, { V: SHARE_V, T: T0, of: VALVES, show: { partials: true, share: true, volume: false, temperature: false }, words: 2, w: 78, tankH: 62 });
    const CARDS = [
      ['moles', 'It has 75% of the gas moles'],
      ['heavy', 'Nitrogen particles are heavier'],
      ['fast', 'Nitrogen particles move faster'],
      ['equal', 'All gases share pressure equally']
    ];
    const ch = choiceColumn(CARDS, { x: 106, slotId: 'answer', slotLabel: 'Why N₂ is 75%', cardY0: 25, pitch: 13.2, slotY: 75.5 });
    return {
      title: 'Sharing the Pressure',
      choice: { slot: 'answer', options: ['moles', 'heavy', 'fast', 'equal'] },
      briefing: {
        speaker: 'Vess',
        body: 'Stage 2 showed that partial pressures add to the total (Dalton\'s law). Now mix $1.00\\text{ mol}$ of helium with $3.00\\text{ mol}$ of nitrogen and compare their shares.',
        parts: [
          { title: 'Vess', body: 'Stage 2 showed that each gas keeps its own pressure (its partial pressure) and they add to the total (Dalton\'s law). Now mix $1.00\\text{ mol}$ of helium with $3.00\\text{ mol}$ of nitrogen.' },
          { title: 'Vess', body: 'Release both gases into the common tank and look at the SHARE bars showing each gas\'s percentage of the total pressure.' }
        ]
      },
      prompt: 'When both tanks are open in the common tank, why does nitrogen provide $75\\%$ of the total pressure?',
      widget,
      table: gasTable({
        pieces: [
          t10('a', 'TANK A', { x: 96, y: 10 }, 'He', 1.0, { showAmount: true, noGauge: true }),
          t10('b', 'TANK B', { x: 116, y: 10 }, 'N2', 3.0, { showAmount: true, noGauge: true }),
          ...ch.pieces
        ],
        fixtures: [ct.fixture],
        zones: { trays: [ct.tray], slots: [ch.slot] }
      }, { w: 132, h: 88 }),
      hints: [
        'Drag both Tank A ($1.00\\text{ mol }\\ce{He}$) and Tank B ($3.00\\text{ mol }\\ce{N2}$) into the glass common tank.',
        'Compare each gas\'s share of the total pressure with its share of the total moles (1.00 + 3.00 = 4.00 mol).',
        'Remember that at the same temperature and volume, every mole of gas contributes the same pressure regardless of mass.'
      ],
      check(state) {
        const t = state.table;
        const open = Object.values(t.pieces).filter(p => p.zone === `tray:${VALVES}`);
        if (open.length < 2) return { ok: false, notYet: true, msg: 'Open both Tank A and Tank B into the common tank first.' };
        const card = cardIn(t, 'answer');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (card.id === 'moles') return { ok: true };
        return { ok: false, msg: 'That card does not match the pressure shares shown on the common tank.' };
      },
      reward: {
        log: 'Pressure share equals mole share.',
        title: 'Sharing the Pressure',
        body: 'Nitrogen is $3.00$ of the $4.00\\text{ mol}$, or $75\\%$ of the gas. At one temperature every mole adds the same pressure regardless of mass, so $75\\%$ of the moles give $75\\%$ of the pressure.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const ct = commonTank(CT, { x: 36, y: 31 }, { V: SHARE_V, T: T0, of: VALVES, show: { partials: false, volume: false, temperature: false }, words: 4, w: 68, tankH: 46 });
    const at = [[82, 20], [100, 20], [82, 42], [100, 42]];
    return {
      title: 'A Gas\'s Share',
      briefing: {
        speaker: 'Vess',
        body: 'A gas\'s mole fraction is its moles divided by all moles in the mixture ($X_A = \\frac{n_A}{n_{\\text{total}}}$). Its partial pressure is that fraction of the total pressure.',
        parts: [
          { title: 'Vess', body: 'In Stage 3, a gas\'s share of the total pressure matched its share of the total moles. That share ($X_A = \\frac{n_A}{n_{\\text{total}}}$, where $A$ stands for one gas) is called its mole fraction.' },
          { title: 'Vess', body: 'Multiply a gas\'s mole fraction by the total pressure to get its partial pressure: $P_A = X_A\\,P_{\\text{total}}$. Step through an example mixture below.' }
        ],
        worked: {
          find: 'the partial pressure of $\\ce{He}$ in $1.0\\text{ mol }\\ce{He} + 3.0\\text{ mol }\\ce{O2}$ at $200\\text{ kPa}$',
          key: [['X_{\\ce{He}}', 'mole fraction of $\\ce{He}$'], ['P_{\\text{total}}', 'total pressure, $200\\text{ kPa}$']],
          steps: [
            { tex: 'n_{\\text{total}} = 1.0 + 3.0 = \\hl{4.0\\,\\text{mol}}', say: 'Add the moles of every gas in the tank.' },
            { tex: 'X_{\\ce{He}} = \\hl{\\frac{1.0\\,\\cancel{\\text{mol}}}{4.0\\,\\cancel{\\text{mol}}}} = \\hl{0.25}', say: 'Divide helium\'s moles by the total moles.' },
            { tex: 'P_{\\ce{He}} = \\hl{0.25 \\times 200\\,\\text{kPa}} = \\hl{50\\,\\text{kPa}}', say: 'Multiply the mole fraction by the total pressure.' }
          ]
        }
      },
      prompt: 'What is the partial pressure of nitrogen when all four tanks are open?',
      entry: { id: 'ans', label: 'Partial pressure of nitrogen', unit: 'kPa' },
      widget,
      table: gasTable({
        pieces: SHARE.map(([id, gas, n], i) => t10(id, `TANK ${id.toUpperCase()}`, { x: at[i][0], y: at[i][1] }, gas, n, { showAmount: true, noGauge: true })),
        fixtures: [ct.fixture],
        zones: { trays: [ct.tray] }
      }, { w: 110, h: 62 }),
      hints: [
        'Drag all four tanks into the glass common tank to read the total pressure.',
        'Add up the moles from all four tanks, then divide nitrogen\'s moles by that total to find its mole fraction.',
        'Multiply nitrogen\'s mole fraction by the total pressure reading.'
      ],
      check(state) {
        const t = state.table;
        const open = Object.values(t.pieces).filter(p => p.zone === `tray:${VALVES}`);
        if (open.length < 4) return { ok: false, notYet: true, msg: 'Open all four tanks into the common tank first to read the total pressure.' };
        const v = entryNumber(t, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the pressure in kPa.' };
        const totalP = planMixture(SHARE.map(([, gas, n]) => ({ gas, n })), T0, SHARE_V).P;
        const want = SHARE_N2 * totalP;
        if (Math.abs(v - want) <= 1.5) return { ok: true };
        if (v >= totalP - 5) return { ok: false, msg: 'Nitrogen is only part of the mixture: 100 kPa is the total pressure of all four gases together.' };
        return { ok: false, msg: v < want ? 'Nitrogen\'s partial pressure is higher than that; check its share of the total 4.0 mol.' : 'Nitrogen\'s partial pressure is lower than that; check its share of the total 4.0 mol.' };
      },
      reward: {
        log: 'A gas\'s mole fraction gives its share of the total pressure.',
        title: 'Mole Fraction',
        body: 'Nitrogen is $2.4$ of the $4.0\\text{ mol}$ (a mole fraction of $0.60$), so its partial pressure is $60\\text{ kPa}$ of the $100\\text{ kPa}$ total.',
        math: {
          find: 'the partial pressure of $\\ce{N2}$ in the four-gas mixture',
          key: [['n_{\\ce{N2}}', '$2.40\\text{ mol}$'], ['P_{\\text{total}}', '$100\\text{ kPa}$']],
          steps: [
            { tex: 'n_{\\text{total}} = 0.40 + 0.40 + 2.40 + 0.80 = \\hl{4.00\\,\\text{mol}}', say: 'Sum the moles from all four tanks.' },
            { tex: 'X_{\\ce{N2}} = \\hl{\\frac{2.40\\,\\cancel{\\text{mol}}}{4.00\\,\\cancel{\\text{mol}}}} = \\hl{0.60}', say: 'Divide nitrogen\'s moles by the total moles.' },
            { tex: 'P_{\\ce{N2}} = \\hl{0.60 \\times 100\\,\\text{kPa}} = \\hl{60\\,\\text{kPa}}', say: 'Nitrogen provides $60\\%$ of the total pressure.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const plate = plaqueFixture('plate', 'Molar masses', { x: 21, y: 15 }, [
      '$\\ce{He}$: 4 g/mol',
      '$\\ce{N2}$: 28 g/mol',
      '$\\ce{CO2}$: 44 g/mol',
      '$\\ce{Xe}$: 131 g/mol'
    ], { w: 38 });
    const tanks = RANK.map(([id, gas, n]) => tank(id, `TANK ${id.toUpperCase()}`, { x: 0, y: 0 }, { gas, n, V: RANK_V, T: T0, noGauge: true, printMass: true, plate: false }));
    return {
      title: 'Moles, Not Mass',
      briefing: {
        speaker: 'Vess',
        body: 'Pressure depends on moles, not mass. Convert each tank\'s grams to moles using its molar mass ($\\text{g/mol}$), then rank the tanks by pressure.',
        parts: [
          { title: 'Vess', body: 'Pressure depends on the number of particles (moles), not their mass. The two chambers below show why: light particles hit more often, while heavy ones hit harder, giving the same pressure per mole.' },
          { title: 'Vess', body: 'These four tanks are labeled in grams instead of moles. Divide each tank\'s mass in grams by its molar mass ($\\text{g/mol}$) to find its moles, then rank the tanks by pressure.' }
        ],
        worked: {
          find: 'which tank has more moles: $32\\text{ g }\\ce{O2}$ ($32\\text{ g/mol}$) or $8.0\\text{ g }\\ce{He}$ ($4.0\\text{ g/mol}$)',
          key: [['n = m / M', 'moles = grams divided by molar mass']],
          steps: [
            { tex: 'n_{\\ce{O2}} = \\frac{32\\,\\cancel{\\text{g}}}{32\\,\\cancel{\\text{g}}/\\text{mol}} = \\hl{1.0\\,\\text{mol}}', say: 'Divide oxygen\'s grams by its molar mass.' },
            { tex: 'n_{\\ce{He}} = \\frac{8.0\\,\\cancel{\\text{g}}}{4.0\\,\\cancel{\\text{g}}/\\text{mol}} = \\hl{2.0\\,\\text{mol}}', say: 'Lighter helium holds twice as many moles, so it gives twice the pressure.' }
          ]
        }
      },
      prompt: 'Order the four tanks from lowest pressure (left) to highest (right), all at the same volume and temperature.',
      widget,
      table: gasTable({
        pieces: tanks,
        fixtures: [plate, hitsFixture('hits', { x: 58, y: 48 }, { w: 110, h: 28 })],
        zones: {
          rail: { id: 'rail', at: { x: 78, y: 15 }, size: { w: 72, h: 17 }, first: 'Lowest pressure', last: 'Highest pressure', labelsBelow: true, items: ['a', 'b', 'c', 'd'], start: ['d', 'c', 'b', 'a'] }
        }
      }, { w: 116, h: 68 }),
      hints: [
        'Divide each tank\'s grams by its molar mass on the plaque to find how many moles it holds.',
        'At the same volume and temperature, more moles always means higher pressure, no matter how heavy the particles are.',
        'Place the tank with the fewest moles on the left and the tank with the most moles on the right.'
      ],
      check(state) {
        const t = state.table;
        const order = t.zones.rail.order;
        if (order.length < 4) return { ok: false, notYet: true, msg: 'Put all four tanks on the strip.' };
        const want = ['a', 'b', 'c', 'd'].sort((x, y) => tankRead(t.pieces[x]).P - tankRead(t.pieces[y]).P);
        if (order.join() === want.join()) return { ok: true };
        for (let i = 0; i < order.length - 1; i++) {
          if (tankRead(t.pieces[order[i]]).P > tankRead(t.pieces[order[i + 1]]).P) {
            return { ok: false, msg: `${t.pieces[order[i]].label} and ${t.pieces[order[i + 1]].label} are in the wrong order.` };
          }
        }
        return { ok: false, msg: 'Two adjacent tanks on the strip are in the wrong order.' };
      },
      reward: {
        log: 'More moles means higher pressure, not more grams.',
        title: 'Moles, Not Mass',
        body: 'The tank with the most moles ($\\ce{He}$, $1.50\\text{ mol}$) has the highest pressure, even though it has the smallest mass in grams.',
        math: {
          find: 'the moles in each of the four tanks',
          key: [['n = m / M', 'mass divided by molar mass']],
          steps: [
            { tex: '\\ce{CO2}: \\frac{22.0\\,\\text{g}}{44\\,\\text{g/mol}} = \\hl{0.50\\,\\text{mol}}, \\quad \\ce{Xe}: \\frac{78.8\\,\\text{g}}{131\\,\\text{g/mol}} = \\hl{0.60\\,\\text{mol}}', say: 'Find the moles in the two lowest-pressure tanks.' },
            { tex: '\\ce{N2}: \\frac{28.0\\,\\text{g}}{28\\,\\text{g/mol}} = \\hl{1.00\\,\\text{mol}}, \\quad \\ce{He}: \\frac{6.00\\,\\text{g}}{4\\,\\text{g/mol}} = \\hl{1.50\\,\\text{mol}}', say: 'Find the moles in the two highest-pressure tanks.' },
            { tex: '\\hl{\\ce{CO2} < \\ce{Xe} < \\ce{N2} < \\ce{He}}', say: 'At the same $V$ and $T$, pressure ranks directly by moles.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const nTotal = (OVER_WATER.total / 7.5006168 * 10) / (R * 298.15);
    const jar = rig('jar', { x: 45, y: 26 }, {
      cyls: [{ id: 'a', label: 'Gas-collection flask', gas: 'N2', n: nTotal, hold: 'V', V: 10, T: 298.15, sealed: true }],
      vmax: 20, w: 84, h: 48, units: 'mmHg', overWater: true,
      title: `Gas-collection flask · H₂O = ${OVER_WATER.vapor} mmHg`, show: { amount: false, temperature: true, gauge: true, volume: true }
    });
    return {
      title: 'Gas Over Water',
      briefing: {
        speaker: 'Vess',
        body: 'Water evaporates into a flask collected over water and adds its vapor pressure to the total. Pressure can also be read in mmHg ($760\\text{ mmHg} = 1\\text{ atm}$).',
        parts: [
          { title: 'Vess', see: 'vapor-surface', body: `When a gas is collected over water, some liquid water evaporates into the flask and adds its own partial pressure, called its vapor pressure (which rises with temperature: $${OVER_WATER.vapor}\\text{ mmHg}$ at $25\\,^\\circ\\text{C}$).` },
          { title: 'Vess', body: 'Lab pressure meters often read in millimeters of mercury ($760\\text{ mmHg} = 1\\text{ atm}$). The flask shows the total pressure and water\'s vapor pressure; by Dalton\'s law, the collected gas alone (the dry gas) plus the water vapor add up to that total.' }
        ],
        worked: {
          find: 'the dry gas pressure when total is $760\\text{ mmHg}$ and water vapor is $18\\text{ mmHg}$',
          key: [['P_{\\text{total}}', 'total flask reading'], ['P_{\\ce{H2O}}', 'water vapor pressure']],
          steps: [
            { tex: 'P_{\\text{total}} = P_{\\text{gas}} + P_{\\ce{H2O}}', say: 'By Dalton\'s law, the two partial pressures add up to the total.' },
            { tex: 'P_{\\text{gas}} = \\hl{P_{\\text{total}} - P_{\\ce{H2O}}} = 760 - 18', say: 'Subtract the water vapor pressure from the total reading.' },
            { tex: 'P_{\\text{gas}} = \\hl{742\\,\\text{mmHg}}', say: 'That leaves the pressure of the dry gas alone.' }
          ]
        }
      },
      prompt: 'What is the partial pressure of the dry gas collected in this flask over water?',
      entry: { id: 'ans', label: 'Dry gas pressure', unit: 'mmHg' },
      widget,
      table: gasTable({ fixtures: [jar] }, { w: 90, h: 56 }),
      hints: [
        'Read the total pressure on the flask (752 mmHg) and the water vapor pressure (24 mmHg).',
        'By Dalton\'s law, total pressure equals the dry gas\'s pressure plus the water vapor pressure.',
        'Remove the water vapor\'s share from the total reading to find the dry gas alone.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the pressure in mmHg.' };
        const want = OVER_WATER.total - OVER_WATER.vapor;
        if (Math.abs(v - want) / want < 0.01) return { ok: true };
        if (Math.abs(v - OVER_WATER.total) < 2) return { ok: false, msg: '752 mmHg is the total reading of both gases together in the flask.' };
        return { ok: false, msg: v > want ? 'That pressure is higher than the dry gas alone; the total includes both gases.' : 'That pressure is lower than the dry gas alone; compare the total reading with the water vapor reading.' };
      },
      reward: {
        log: 'Total pressure minus water vapor.',
        title: 'Gas Over Water',
        body: 'The total ($752\\text{ mmHg}$) is the dry gas plus $24\\text{ mmHg}$ of water vapor pressure, leaving $728\\text{ mmHg}$ for the dry gas alone.',
        math: {
          find: 'the partial pressure of the dry gas',
          key: [['P_{\\text{total}}', '$752\\text{ mmHg}$'], ['P_{\\ce{H2O}}', '$24\\text{ mmHg}$']],
          steps: [
            { tex: 'P_{\\text{total}} = P_{\\text{gas}} + P_{\\ce{H2O}}', say: 'Start with Dalton\'s law for the two gases in the flask.' },
            { tex: 'P_{\\text{gas}} = \\hl{752\\,\\text{mmHg} - 24\\,\\text{mmHg}}', say: 'Subtract the water vapor pressure from the total reading.' },
            { tex: 'P_{\\text{gas}} = \\hl{728\\,\\text{mmHg}}', say: 'This is the pressure of the dry gas alone.' }
          ]
        },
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
      body: 'In a gas mixture, each gas has the same pressure it would have alone: its partial pressure. Partial pressures add up to the total pressure (Dalton\'s law), and each gas\'s partial pressure is its mole fraction times the total pressure.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

export const SOLUTIONS = [
  [put('same', 'slot:predict')],
  [put('b', `tray:${VALVES}`), put('a', `tray:${VALVES}`), put('same', 'slot:show')],
  [put('a', `tray:${VALVES}`), put('b', `tray:${VALVES}`), put('moles', 'slot:answer')],
  [put('a', `tray:${VALVES}`), put('b', `tray:${VALVES}`), put('c', `tray:${VALVES}`), put('d', `tray:${VALVES}`), typed('ans', '60')],
  [put('b', 'rail:0'), put('d', 'rail:1'), put('a', 'rail:2'), put('c', 'rail:3')],
  [typed('ans', '728')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [put('b', `tray:${VALVES}`), put('a', `tray:${VALVES}`), put('higher', 'slot:show')],
  [put('a', `tray:${VALVES}`), put('b', `tray:${VALVES}`), put('heavy', 'slot:answer')],
  [put('a', `tray:${VALVES}`), put('b', `tray:${VALVES}`), put('c', `tray:${VALVES}`), put('d', `tray:${VALVES}`), typed('ans', '25')],
  [put('c', 'rail:0'), put('b', 'rail:1'), put('a', 'rail:2'), put('d', 'rail:3')],
  [typed('ans', '776')]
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
export { planMixture };
