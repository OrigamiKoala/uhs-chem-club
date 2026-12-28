/**
 * q4-mixtures.js — Bellows, bench four: PARTIAL PRESSURES.
 *
 * 1  PREDICT: helium added to neon, what happens to neon's own pressure
 * 2  TEST: open both tanks into the common tank                    -> Partial pressure, Dalton's law
 * 3  partial pressure of nitrogen from four tanks (worked case)    -> Mole fraction
 * 4  rank four tanks by pressure from mass and molar mass          -> Moles, not mass
 * 5  gas collected over water                                      -> Subtracting water vapour
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import {
  gasTable, rig, tank, commonTank, tankRead, planMixture, plaqueFixture, hitsFixture, stmt, R
} from '../../table/kits/gas.js';
import { widget, put, cardIn, predictStage, choiceColumn, typed } from './_shared.js';

export const meta = { stageCount: 6 };

export const VOCABULARY = [
  { term: /\bpartial pressures?\b/i, introducedAt: 2 },
  { term: /\bdalton.?s law\b/i, introducedAt: 2 },
  { term: /\bmole fractions?\b/i, introducedAt: 4 }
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

/** Stage 3's four tanks (total 4.0 mol, N2 = 2.4 mol) in a 99.77 L common tank at 300 K (total 100 kPa). */
export const SHARE_V = 99.77;
export const SHARE = [['a', 'He', 0.4], ['b', 'Ne', 0.4], ['c', 'N2', 2.4], ['d', 'CO2', 0.8]];
export const SHARE_N2 = 2.4 / 4.0;

/** Stage 4's tanks (20 L, 300 K): the heaviest gas has fewer moles than the lightest. */
export const RANK = [['a', 'N2', 1.0], ['b', 'CO2', 0.5], ['c', 'He', 1.5], ['d', 'Xe', 0.6]];
export const RANK_V = 20;

/** Stage 5: a jar of gas over water. */
export const OVER_WATER = { total: 752, vapor: 24 };

const t10 = (id, label, at, gas, n, extra = {}) => tank(id, label, at, { gas, n, V: V0, T: T0, gaugeMax: 400, ...extra });

/* ------------------------------------------------------------------
   THE FIVE STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  predictStage({
    key: QUEST_KEY,
    title: 'A Second Gas',
    prompt: 'When helium is added to a tank of neon at the same temperature, what happens to the neon\'s own pressure?',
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

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const ct = commonTank(CT, { x: 38, y: 38 }, { V: V0, T: T0, of: VALVES, show: { partials: true, volume: false, temperature: false }, words: 2, w: 72, tankH: 52 });
    const ch = choiceColumn(GUESSES, { x: 100, slotId: 'show', slotLabel: 'What neon\'s pressure did', cardY0: 25, pitch: 13.5, slotY: 64 });
    return {
      title: 'Each Gas Alone',
      choice: { slot: 'show', options: ['same', 'lower', 'higher'] },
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
        body: 'Neon kept its own 150 kPa pressure when helium joined it. Each gas\'s own pressure is its partial pressure, and they add to the total (Dalton\'s law).',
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
      prompt: 'When both tanks are open in the common tank, why does nitrogen provide 75% of the total pressure?',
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
        body: '3.00 of the 4.00 mol are nitrogen. At one temperature each particle exerts the same force on the walls on average, so 75% of the particles give 75% of the pressure.'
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
        body: 'A gas\'s mole fraction is its moles divided by all the moles in the mixture. Its partial pressure is that fraction of the total pressure.'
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
        'A gas\'s share of the moles is also its share of the total pressure.'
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
        return { ok: false, msg: v < want ? 'Nitrogen\'s partial pressure is higher than that. Check nitrogen\'s fraction of the total 4.0 mol.' : 'Nitrogen\'s partial pressure is lower than that. Check nitrogen\'s fraction of the total 4.0 mol.' };
      },
      reward: {
        log: 'A gas\'s mole fraction gives its share of the total pressure.',
        title: 'Mole Fraction',
        body: 'Nitrogen is 2.4 of the 4.0 mol (a mole fraction of 0.60), so its partial pressure is 60 kPa of the 100 kPa total.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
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
        'Fewer moles means lower pressure, and more moles means higher pressure.'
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
        body: 'The tank with the most moles has the highest pressure, even though it does not hold the most grams.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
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
        body: `Pressure can also be measured in mmHg ($760\\text{ mmHg} = 1\\text{ atm}$). Water evaporates into a flask collected over water, and its vapor adds its own partial pressure (${OVER_WATER.vapor} mmHg at 25 °C) to the total.`
      },
      prompt: 'If a flask over water reads 752 mmHg total (including 24 mmHg of water vapor), what is the partial pressure of the gas alone?',
      entry: { id: 'ans', label: 'Gas alone', unit: 'mmHg' },
      widget,
      table: gasTable({ fixtures: [jar] }, { w: 90, h: 56 }),
      hints: [
        'Read the total pressure on the flask (752 mmHg) and the water vapor pressure (24 mmHg).',
        'By Dalton\'s law, total pressure equals the dry gas\'s pressure plus the water vapor pressure.',
        'The total is the sum of the partial pressures of every gas in the flask, water vapor included.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'ans');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Enter the pressure in mmHg.' };
        const want = OVER_WATER.total - OVER_WATER.vapor;
        if (Math.abs(v - want) / want < 0.01) return { ok: true };
        if (Math.abs(v - OVER_WATER.total) < 2) return { ok: false, msg: '752 mmHg includes the 24 mmHg of water vapor. Subtract it to get the gas alone.' };
        return { ok: false, msg: v > want ? 'The gas alone has less pressure than that; subtract the 24 mmHg of water vapor.' : 'The gas alone has more pressure than that; check 752 − 24.' };
      },
      reward: {
        log: 'Total pressure minus water vapor.',
        title: 'Gas Over Water',
        body: 'The total, 752 mmHg, is the gas plus 24 mmHg of water vapor, so the gas alone is 728 mmHg.',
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
