/**
 * Unit 7 · Bench 6 — Stoichiometry (q6-stoich)
 *
 * The blast-furnace charge floor, on the pot kit (`table/kits/pot.js`) and the heap kit (`table/kits/heap.js` for stage 6):
 * a 3D reaction jar that animates the reaction and can be picked up and weighed on the balance, a 3D molecule recipe view,
 * a 3D crate mole-ratio view, and a 3D molecule maker. Every amount the vessel makes is `reactdata.js` `reactPlan` of what was fed.
 *
 *   1  PREDICT: how many grams of water does 4.0 g of hydrogen make?
 *   2  TEST: run the 3D reaction jar at 1 to 4 g of hydrogen, pick it up to weigh on the balance, then 5.0 g -> grams follow grams fed
 *   3  molecule recipe: 1 N2 + 3 H2 -> 2 NH3 as 3D molecules, scaling 3, 6, 9 -> 12 H2 molecules            -> chemical ratio
 *   4  moles in, moles out: scaling the same ratio up to 3D crates (1 crate = 1 mol = 6.022 × 10²³)         -> mole ratio
 *   5  grams to grams, with a worked case in the briefing                                                   -> grams -> moles -> moles -> grams
 *   6  limiting reactant seen with countable floating 3D atoms & animated molecule maker into Built tray    -> limiting reactant
 *   7  two jars, weigh the reaction jar; type the hydrogen left                                             -> excess reactant in grams
 *   8  heat limestone; the syringe at 7.5 g, then 50.0 g past it                                            -> gas volume from molar volume
 *   9  the furnace makes less than the equation allows; type the percent                                    -> theoretical & percent yield
 *  10  purity from elemental analysis                                                                       -> sample purity
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { potTable, jar, reactorFixture, weighFixture, plaqueFixture, stmt, reactorRead, weighRead, seatedIn, fixed } from '../../table/kits/pot.js';
import { gasLensFixture } from '../../table/kits/pot-gaslens.js';
import { grainsFixture } from '../../table/kits/pot-grains.js';
import { heapTable, heap, dock, product, limitOf, madeOf } from '../../table/kits/heap.js';
import { molarMass, reactPlan, parseEquation, gasVolume, percentYield } from '../../engine/reactdata.js';

export const meta = { stageCount: 13 };

export const VOCABULARY = [
  { term: /\bmole ratio\b/i, introducedAt: 4 },
  { term: /\blimiting reactants?\b/i, introducedAt: 6 },
  { term: /\bexcess reactants?\b/i, introducedAt: 6 },
  { term: /\btheoretical yield\b/i, introducedAt: 10 },
  { term: /\bpercent yield\b/i, introducedAt: 11 }
];

/** Moles and molar mass are Tallow's. */
export const BUILDS_ON = ['unit01/q6-weigh'];

export const ROOM = 'foundry';

const SPEAKER = 'Vess';
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit07/q6-stoich';

/* ------------------------------------------------------------------
   THE CASES (every figure is worked from the equation and the listed masses)
   ------------------------------------------------------------------ */

const EQ_WATER = '2 H2 + O2 -> 2 H2O';
const EQ_AMMONIA = 'N2 + 3 H2 -> 2 NH3';
const EQ_SALT = '2 Na + Cl2 -> 2 NaCl';
const EQ_LIME = 'CaCO3 -> CaO + CO2';
const EQ_ORE = 'Fe2O3 + 3 CO -> 2 Fe + 3 CO2';

const gOf = (f, g) => g / molarMass(f);
const made = (eq, feed) => reactPlan(parseEquation(eq), feed).made;

// Stage 1 and 2: hydrogen with oxygen to spare.
const H2_DIAL = [1, 2, 3, 4];
const H2_ASKED = 5;
const waterFrom = gH2 => made(EQ_WATER, { H2: gOf('H2', gH2) }).H2O * molarMass('H2O');
const PREDICT_ASKED = 4;

// Stage 3 (molecules) and Stage 4 (moles): three nitrogen-with-hydrogen settings, and 12 past the dial.
const H2_MOLES = [3, 6, 9];
const H2_ASKED_MOL = 12;
const NH3_ASKED = made(EQ_AMMONIA, { H2: H2_ASKED_MOL }).NH3;

// Stage 5: chlorine with sodium to spare; 5.0 g in the trial (not a simple factor of 21.3 g), 21.3 g asked.
const CL2_TRIAL = 5.0;
const CL2_ASKED = 21.3;
const NACL_ASKED = made(EQ_SALT, { Cl2: gOf('Cl2', CL2_ASKED) }).NaCl * molarMass('NaCl');

// Stage 6: countable atoms (18 H, 11 O -> 9 H2O).
const WATER_NEED = { H: 2, O: 1 };
const atomAt = (id, el, x, y) => ({ id, kind: 'atom', label: el, at: { x, y }, props: { el } });

// Stage 7: 12.0 g of hydrogen and 64.0 g of oxygen.
const S6 = { H2: 12.0, O2: 64.0 };
const S6_PLAN = reactPlan(parseEquation(EQ_WATER), { H2: gOf('H2', S6.H2), O2: gOf('O2', S6.O2) });
const H2_LEFT = S6_PLAN.left.H2 * molarMass('H2');

// Stage 8: limestone, 7.5 g in the trial (not a simple factor of 50.0 g), 50.0 g asked, at 25 °C and 1.00 atm.
const GAS = { tC: 25, atm: 1.0 };
const LIME_TRIAL = 7.5;
const LIME_ASKED = 50.0;
const litresFrom = g => gasVolume(made(EQ_LIME, { CaCO3: gOf('CaCO3', g) }).CO2, GAS.tC, GAS.atm);
const CO2_ASKED = litresFrom(LIME_ASKED);

// Stage 9: 79.8 g of ore in a furnace that keeps 62 % of the iron.
const ORE_G = 79.8;
const FURNACE = 0.62;
const FE_POSSIBLE = made(EQ_ORE, { Fe2O3: gOf('Fe2O3', ORE_G) }).Fe * molarMass('Fe');
const FE_MADE = Math.round(FE_POSSIBLE * FURNACE * 10) / 10;
const YIELD_PCT = percentYield(FE_MADE, FE_POSSIBLE);

// Stages 12–13: purity from elemental analysis using the 100.0 g sample strategy.
const TRIAL_CA_PCT = 24.0;
const TRIAL_CACO3_G = (TRIAL_CA_PCT / molarMass('Ca')) * molarMass('CaCO3');
const SAMPLE_CA_PCT = 32.0;
const PURE_CA_PCT = (molarMass('Ca') / molarMass('CaCO3')) * 100;
const PURITY_PCT = (SAMPLE_CA_PCT / PURE_CA_PCT) * 100;

/* ------------------------------------------------------------------
   HELPERS
   ------------------------------------------------------------------ */

const tbl = (spec, w, h, rec) => potTable({ ...spec, bounds: { w, h }, recorder: { at: rec || { x: w - 3, y: 2.5 }, size: { w: 5, h: 3.4 } } });
function runsOf(t, fid) {
  return t.recorder.rows.filter(r => r.label.startsWith(`${fid}|`)).map(r => ({ fed: r.x, out: r.y }));
}

const typedValue = (t, id) => entryNumber(t, id);
const within = (v, want, tol) => Math.abs(v - want) <= tol;
const weighed = (t, fid) => { const r = weighRead(t, fid); return r.item ? r.grams : null; };

const GUESS = { g2: '2.0 g', g4: '4.0 g', g18: '18 g', g36: '36 g', g72: '72 g' };
const GUESS_VALUE = { g2: 2.0, g4: 4.0, g18: 18, g36: 36, g72: 72 };
const GUESS_POS = [
  { x: 22, y: 38 },
  { x: 60, y: 38 },
  { x: 98, y: 38 },
  { x: 41, y: 55 },
  { x: 79, y: 55 }
];

/* ------------------------------------------------------------------
   THE TEN STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Water From Hydrogen',
    choice: { slot: 'guess', options: ['g2', 'g4', 'g18', 'g36', 'g72'] },
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Balanced equations count molecules, and mass is conserved. In $\\ce{2 H2 + O2 -> 2 H2O}$, predict how much water $4.0\\text{ g}$ of hydrogen makes when plenty of oxygen reacts with it.',
      parts: [
        {
          title: 'From Equations to Amounts',
          body: 'In Benches 2 and 3, you saw that mass is conserved and balanced equations keep every atom equal on both sides. Now we use a balanced equation to predict how much product forms.'
        },
        {
          title: 'Heavy and Light Atoms',
          body: 'In $\\ce{2 H2 + O2 -> 2 H2O}$, hydrogen combines with oxygen, and oxygen atoms are much heavier than hydrogen atoms. Predict how many grams of water $4.0\\text{ g}$ of hydrogen makes when plenty of oxygen is available.'
        }
      ]
    },
    prompt: 'Predict: How many grams of water do you expect from 4.0 g of hydrogen with plenty of oxygen?',
    widget,
    table: tbl({
      layout: 'as-drawn',
      pieces: Object.entries(GUESS).map(([id, label], i) => stmt(id, label, GUESS_POS[i])),
      fixtures: [plaqueFixture('eq', 'Equation', { x: 32, y: 14 }, ['$\\ce{2 H2 + O2 -> 2 H2O}$'], { w: 54 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 94, y: 16 }, size: { w: 36, h: 14 } }] }
    }, 118, 66, { x: 62, y: 2.5 }),
    hints: [
      'Look at the equation $\\ce{2 H2 + O2 -> 2 H2O}$ and the five mass choices.',
      'Think about how much water 4.0 g of hydrogen might produce when oxygen is plentiful.',
      'Choose the mass you expect; the next stage measures it.'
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
      log: 'Prediction locked in.',
      title: 'Now Test It',
      body: 'Next, run the reaction in the 3D flask on several amounts of hydrogen, then pick up the flask and measure it on the balance.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const r = reactorFixture('pot', { x: 36, y: 32 }, {
      eq: EQ_WATER, pour: { species: 'H2', unit: 'g', list: H2_DIAL }, pourLabel: 'Hydrogen supplied', plenty: ['O2'], out: 'H2O', window: false, title: 'Reaction vessel', w: 68
    });
    const b = weighFixture('bal', { x: 94, y: 42 }, { w: 42 });
    return {
      id: 's2-grams',
      title: 'Measure the Water',
      briefing: {
        speaker: SPEAKER,
        body: 'Run the vessel at different hydrogen masses and measure the water on the balance. Then use that pattern to find how much water $5.0\\text{ g}$ of hydrogen makes.',
        parts: [
          {
            title: 'Test Your Prediction',
            body: 'Run the reaction at several amounts of hydrogen ($1$ to $4\\text{ g}$) and measure the flask on the balance each time. Watch how the mass of water grows as you add more hydrogen.'
          },
          {
            title: 'Scaling Beyond the Dial',
            body: 'Every gram of reactant makes the same fixed share of product. Find that per-gram amount from your trials, then scale it up to $5.0\\text{ g}$ of hydrogen.'
          }
        ],
        worked: {
          find: 'the $\\ce{SO2}$ mass from $6.0\\text{ g}$ of sulfur if $2.0\\text{ g}$ makes $4.0\\text{ g}$',
          steps: [
            { tex: '\\frac{4.0\\text{ g }\\ce{SO2}}{2.0\\text{ g }\\ce{S}} = 2.0\\text{ g }\\ce{SO2}\\text{ per g }\\ce{S}', say: 'Divide the product mass by the reactant mass to find how much product $1.0\\text{ g}$ makes.' },
            { tex: '6.0\\text{ g }\\ce{S} \\times \\hl{2.0\\text{ g }\\ce{SO2}\\text{ per g }\\ce{S}} = \\hl{12.0\\text{ g }\\ce{SO2}}', say: 'Multiply the new sulfur mass by that same per-gram amount to get the product mass.' }
          ]
        }
      },
      get prompt() {
        const g = recall(QUEST_KEY);
        const guess = g && GUESS[g] ? `Your guess for 4.0 g was ${GUESS[g]}. Now test: ` : '';
        return `${guess}How many grams of water does ${H2_ASKED.toFixed(1)} g of hydrogen make?`;
      },
      entry: { id: 'g', label: 'Water made', unit: 'g' },
      widget,
      table: tbl({
        pieces: [jar('catch', 'Flask', { x: 0, y: 0 }, { catchFor: 'H2O', rxnJar: true }, { zone: 'slot:pot.out' })],
        fixtures: [r.fixture, b.fixture, plaqueFixture('eq', 'Equation', { x: 94, y: 12 }, ['$\\ce{2 H2 + O2 -> 2 H2O}$'], { w: 42 })],
        zones: { slots: [...r.slots, b.slot] }
      }, 118, 64, { x: 115, y: 61.5 }),
      hints: [
        'Run the reaction in the flask, then drag the flask onto the balance to measure the water made.',
        'Compare the grams of hydrogen supplied on the dial with the grams of water measured on the balance at each setting.',
        'The mass of water grows steadily with the hydrogen supplied, so see how much water each gram of hydrogen makes.'
      ],
      check(state) {
        const t = state.table;
        const v = typedValue(t, 'g');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the mass of water in grams.' };
        const runs = runsOf(t, 'pot');
        if (!runs.length) return { ok: false, notYet: true, msg: 'Run the vessel first to measure a trial.' };
        if (within(v, waterFrom(H2_ASKED), 0.6)) return { ok: true };
        const rows = runs.map(x => `${fixed(x.fed * molarMass('H2'), 1)} g of hydrogen made ${fixed(x.out * molarMass('H2O'), 1)} g`).join(', ');
        return { ok: false, msg: `${fixed(v, 1)} g does not match the pattern from your trials: ${rows}.` };
      },
      get reward() {
        const g = recall(QUEST_KEY);
        const verdict = g && GUESS[g] ? (g === 'g36' ? 'Your 4.0 g prediction matched. ' : `You predicted ${GUESS[g]} for 4.0 g. `) : '';
        return {
          log: '4.0 g of hydrogen made 36 g of water; 5.0 g makes 45 g.',
          title: 'Grams Follow the Amount Supplied',
          body: `${verdict}Every gram of hydrogen made 9 g of water, so 4.0 g makes 36 g and 5.0 g makes 45 g.`,
          math: {
            find: 'the water mass made from $5.0\\text{ g}$ of hydrogen',
            steps: [
              { tex: '\\frac{36.0\\text{ g }\\ce{H2O}}{4.0\\text{ g }\\ce{H2}} = 9.0\\text{ g }\\ce{H2O}\\text{ per g }\\ce{H2}', say: 'Every $1.0\\text{ g}$ of hydrogen produces $9.0\\text{ g}$ of water.' },
              { tex: '5.0\\text{ g }\\ce{H2} \\times \\hl{9.0\\text{ g/g}} = \\hl{45.0\\text{ g }\\ce{H2O}}', say: 'Multiply $5.0\\text{ g}$ of hydrogen by $9.0\\text{ g/g}$ to get $45.0\\text{ g}$ of water.' }
            ]
          }
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const r = reactorFixture('pot', { x: 56, y: 47.5 }, {
      eq: EQ_AMMONIA, pour: { species: 'H2', unit: 'H₂', list: H2_MOLES }, pourLabel: 'H₂ molecules', plenty: ['N2'], unitMol: 1, unitKind: 'molecule', window: true, title: 'Reaction vessel', w: 104
    });
    return {
      id: 's3-recipe',
      title: 'Reaction Ratios',
      briefing: {
        speaker: SPEAKER,
        title: 'Balanced Equations Give Ratios',
        body: 'Balanced equations count molecules, not grams. Read $\\ce{N2 + 3 H2 -> 2 NH3}$ as a fixed $1 : 3 : 2$ molecule ratio that scales evenly.',
        parts: [
          {
            title: 'Why Not Grams?',
            body: 'In Stage 2, $1\\text{ g}$ of hydrogen made $9\\text{ g}$ of water because oxygen atoms are much heavier than hydrogen atoms. That is why a balanced equation counts molecules, never grams.'
          },
          {
            title: 'A Fixed Molecule Ratio',
            body: 'Read $\\ce{N2 + 3 H2 -> 2 NH3}$ as $1$ molecule of $\\ce{N2}$ plus $3$ molecules of $\\ce{H2}$ making $2$ molecules of $\\ce{NH3}$. Double the amounts and the $1 : 3 : 2$ ratio stays the same.'
          }
        ],
        worked: {
          find: 'how many $\\ce{CO2}$ molecules $10\\,\\ce{O2}$ make in $\\ce{CH4 + 2 O2 -> CO2 + 2 H2O}$',
          steps: [
            { tex: '\\frac{1\\,\\ce{CO2}}{2\\,\\ce{O2}} = \\frac{1}{2}\\,\\ce{CO2}\\text{ per }\\ce{O2}', say: 'Read the coefficients to get the molecule ratio between $\\ce{CO2}$ and $\\ce{O2}$.' },
            { tex: '10\\,\\ce{O2} \\times \\hl{\\frac{1\\,\\ce{CO2}}{2\\,\\ce{O2}}} = \\hl{5\\,\\ce{CO2}}', say: 'Multiply by that ratio so $\\ce{O2}$ cancels and only $\\ce{CO2}$ molecules remain.' }
          ]
        }
      },
      prompt: `How many $\\ce{NH3}$ molecules does ${H2_ASKED_MOL} molecules of $\\ce{H2}$ make with plenty of $\\ce{N2}$?`,
      entry: { id: 'n', label: '$\\ce{NH3}$ molecules', unit: '' },
      widget,
      table: tbl({
        fixtures: [r.fixture, plaqueFixture('eq', 'Balanced equation (molecules)', { x: 56, y: 11 }, ['$\\ce{N2 + 3 H2 -> 2 NH3}$', '$\\ce{1 N2 + 3 H2 -> 2 NH3}$', '$\\ce{2 N2 + 6 H2 -> 4 NH3}$'], { w: 104 })],
        zones: { slots: [] }
      }, 114, 75, { x: 111, y: 72.5 }),
      hints: [
        'Compare the $\\ce{H2}$ molecules in the Before flask with the $\\ce{NH3}$ molecules in the After flask.',
        'Try 3, 6, and 9 molecules of $\\ce{H2}$ and notice how the number of $\\ce{NH3}$ molecules scales up.',
        'Every 3 molecules of $\\ce{H2}$ make 2 molecules of $\\ce{NH3}$: scale that ratio up to 12 molecules of $\\ce{H2}$.'
      ],
      check(state) {
        const t = state.table;
        const v = typedValue(t, 'n');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the number of ammonia molecules.' };
        const runs = runsOf(t, 'pot');
        if (!runs.length) return { ok: false, notYet: true, msg: 'Run the vessel first to watch the molecules react.' };
        if (within(v, NH3_ASKED, 0.05)) return { ok: true };
        const rows = runs.map(x => `${fixed(x.fed, 0)} $\\ce{H2}$ made ${fixed(x.out, 0)} $\\ce{NH3}$`).join(', ');
        return { ok: false, msg: `${fixed(v, 0)} $\\ce{NH3}$ molecules does not match your trials: ${rows}.` };
      },
      reward: {
        log: '12 molecules of $\\ce{H2}$ make 8 molecules of $\\ce{NH3}$.',
        title: 'Ratios Scale to Any Count',
        body: '$\\ce{3 H2 -> 2 NH3}$, $\\ce{6 H2 -> 4 NH3}$, $\\ce{9 H2 -> 6 NH3}$, so $\\ce{12 H2 -> 8 NH3}$. Because the equation gives a fixed ratio, you can scale it up by dozens, thousands, or moles.',
        math: {
          find: 'the number of $\\ce{NH3}$ molecules from $12\\,\\ce{H2}$',
          steps: [
            { tex: '\\frac{2\\,\\ce{NH3}}{3\\,\\ce{H2}}', say: 'The balanced equation gives $2\\,\\ce{NH3}$ molecules for every $3\\,\\ce{H2}$ molecules.' },
            { tex: '12\\,\\ce{H2} \\times \\hl{\\frac{2\\,\\ce{NH3}}{3\\,\\ce{H2}}} = \\hl{8\\,\\ce{NH3}}', say: 'Multiply $12\\,\\ce{H2}$ by $\\frac{2}{3}$ to get $8\\,\\ce{NH3}$ molecules.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const r = reactorFixture('pot', { x: 58, y: 52 }, {
      eq: EQ_AMMONIA, pour: { species: 'H2', unit: 'mol', list: H2_MOLES }, pourLabel: 'Hydrogen supplied', plenty: ['N2'], unitMol: 1, unitKind: 'mol', window: true, title: 'Reaction vessel', w: 108
    });
    return {
      id: 's4-moles',
      title: 'Scaling Up to Moles',
      briefing: {
        speaker: SPEAKER,
        title: 'Counting in Moles',
        body: 'A mole is $6.022 \\times 10^{23}$ particles. Scaling a balanced equation by one mole keeps the exact same mole ratio.',
        parts: [
          {
            title: 'Counting Huge Numbers in Moles',
            see: 'mole-batch',
            body: 'Real flasks hold far too many molecules to count one by one. A mole (mol) is a fixed batch of $6.022 \\times 10^{23}$ particles, just as a dozen is $12$.'
          },
          {
            title: 'The Mole Ratio',
            body: 'Multiply every coefficient in $\\ce{N2 + 3 H2 -> 2 NH3}$ by one mole and the ratio stays identical ($1\\text{ mol }\\ce{N2} + 3\\text{ mol }\\ce{H2} \\to 2\\text{ mol }\\ce{NH3}$). That is the mole ratio.'
          }
        ],
        worked: {
          find: 'how many moles of $\\ce{H2O}$ form from $5.0\\text{ mol}$ of $\\ce{O2}$ in $\\ce{2 H2 + O2 -> 2 H2O}$',
          steps: [
            { tex: '\\frac{2\\text{ mol }\\ce{H2O}}{1\\text{ mol }\\ce{O2}}', say: 'The coefficients give a mole ratio of $2\\text{ mol }\\ce{H2O}$ per $1\\text{ mol }\\ce{O2}$.' },
            { tex: '5.0\\text{ mol }\\ce{O2} \\times \\hl{\\frac{2\\text{ mol }\\ce{H2O}}{1\\text{ mol }\\ce{O2}}} = \\hl{10.0\\text{ mol }\\ce{H2O}}', say: 'Multiply by the mole ratio to convert moles of $\\ce{O2}$ into moles of $\\ce{H2O}$.' }
          ]
        }
      },
      prompt: `How many moles of ammonia ($\\ce{NH3}$) does ${H2_ASKED_MOL} mol of hydrogen ($\\ce{H2}$) make?`,
      entry: { id: 'mol', label: 'Ammonia made', unit: 'mol' },
      widget,
      table: tbl({
        fixtures: [r.fixture, plaqueFixture('eq', 'Scaling the same ratio', { x: 58, y: 13 }, ['$\\ce{N2 + 3 H2 -> 2 NH3}$', '1 + 3 → 2 molecules', '2 + 6 → 4 molecules', '1 + 3 → 2 moles'], { w: 108 })],
        zones: { slots: [] }
      }, 118, 80, { x: 115, y: 77.5 }),
      hints: [
        'Compare the $\\ce{H2}$ moles before the reaction with the $\\ce{NH3}$ moles after it.',
        'Notice that the number of moles scales in the exact same $3 : 2$ pattern as individual molecules did.',
        'Compare the moles of hydrogen supplied with the moles of ammonia made, then scale up to 12 mol.'
      ],
      check(state) {
        const t = state.table;
        const v = typedValue(t, 'mol');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the moles of ammonia.' };
        const runs = runsOf(t, 'pot');
        if (!runs.length) return { ok: false, notYet: true, msg: 'Run the vessel first to observe a trial.' };
        if (within(v, NH3_ASKED, 0.05)) return { ok: true };
        const rows = runs.map(x => `${fixed(x.fed, 0)} mol of hydrogen made ${fixed(x.out, 0)} mol of ammonia`).join(', ');
        return { ok: false, msg: `${fixed(v, 1)} mol does not match the pattern from your trials: ${rows}.` };
      },
      reward: {
        log: '12 mol of hydrogen makes 8 mol of ammonia.',
        title: 'The Mole Ratio',
        body: 'Just like 3 molecules of $\\ce{H2}$ make 2 molecules of $\\ce{NH3}$, 3 mol of $\\ce{H2}$ make 2 mol of $\\ce{NH3}$. That fixed ratio is the mole ratio.',
        math: {
          find: 'the moles of $\\ce{NH3}$ made from $12\\text{ mol}$ of $\\ce{H2}$',
          steps: [
            { tex: '\\frac{2\\text{ mol }\\ce{NH3}}{3\\text{ mol }\\ce{H2}}', say: 'Read the balanced equation coefficients as a mole ratio.' },
            { tex: '12\\text{ mol }\\ce{H2} \\times \\hl{\\frac{2\\text{ mol }\\ce{NH3}}{3\\text{ mol }\\ce{H2}}} = \\hl{8.0\\text{ mol }\\ce{NH3}}', say: 'Multiply $12\\text{ mol }\\ce{H2}$ by $\\frac{2}{3}$ to get $8.0\\text{ mol }\\ce{NH3}$.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const r = reactorFixture('pot', { x: 36, y: 23 }, { eq: EQ_SALT, seats: 1, plenty: ['Na'], out: 'NaCl', window: false, title: 'Reaction vessel', w: 68 });
    const b = weighFixture('bal', { x: 95, y: 46 }, { w: 44 });
    return {
      id: 's5-gramsgrams',
      title: 'Grams to Grams',
      briefing: {
        speaker: SPEAKER,
        title: 'Grams Go Through Moles',
        body: 'Balances measure grams, while molar mass (g/mol) gives the mass of one mole. Convert grams to moles, apply the mole ratio, then convert back to grams.',
        parts: [
          {
            title: 'Grams to Moles With Molar Mass',
            see: 'moles-scoops',
            body: 'In Stage 4, you scaled a reaction in moles, but a balance measures grams. Molar mass ($\\text{g/mol}$) is the mass of one mole of a substance, printed on the table plaque for each equation.'
          },
          {
            title: 'The Three-Step Path',
            body: 'Divide grams by molar mass to get moles, multiply by the equation\'s mole ratio, then multiply by the product\'s molar mass to get grams.'
          },
          {
            title: 'Test the Trial First',
            body: 'For $\\ce{2 Na + Cl2 -> 2 NaCl}$, run the $5.0\\text{ g}$ chlorine flask and measure the salt on the balance. Then calculate the $\\ce{NaCl}$ made from $21.3\\text{ g}$ of $\\ce{Cl2}$ using the molar masses on the plaque.'
          }
        ],
        worked: {
          find: 'the $\\ce{H2O}$ mass from $16.0\\text{ g}$ $\\ce{O2}$ in $\\ce{2 H2 + O2 -> 2 H2O}$',
          key: [['n', 'amount in moles'], ['m', 'mass in grams']],
          steps: [
            { tex: 'n_{\\ce{O2}} = \\frac{16.0\\text{ g}}{32.0\\text{ g/mol}} = 0.500\\text{ mol }\\ce{O2}', say: 'Divide grams of $\\ce{O2}$ by its molar mass ($32.0\\text{ g/mol}$) to get moles.' },
            { tex: 'n_{\\ce{H2O}} = 0.500\\text{ mol }\\ce{O2} \\times \\hl{\\frac{2\\text{ mol }\\ce{H2O}}{1\\text{ mol }\\ce{O2}}} = \\hl{1.00\\text{ mol }\\ce{H2O}}', say: 'Use the balanced equation\'s mole ratio ($2\\,\\ce{H2O}$ per $1\\,\\ce{O2}$) to find moles of water.' },
            { tex: 'm_{\\ce{H2O}} = 1.00\\text{ mol} \\times \\hl{18.0\\text{ g/mol}} = \\hl{18.0\\text{ g }\\ce{H2O}}', say: 'Multiply moles of water by its molar mass ($18.0\\text{ g/mol}$) to get grams.' }
          ]
        }
      },
      prompt: `How many grams of salt does ${CL2_ASKED.toFixed(1)} g of chlorine make?`,
      entry: { id: 'g', label: 'Salt made', unit: 'g' },
      widget,
      table: tbl({
        pieces: [
          jar('cl2', 'Chlorine', { x: 36, y: 55 }, { species: 'Cl2', grams: CL2_TRIAL, shown: `${CL2_TRIAL.toFixed(1)} g` }),
          jar('catch', 'Flask', { x: 0, y: 0 }, { catchFor: 'NaCl', rxnJar: true }, { zone: 'slot:pot.out' })
        ],
        fixtures: [
          r.fixture, b.fixture,
          plaqueFixture('eq', 'Equation and listed masses', { x: 95, y: 14 }, ['$\\ce{2 Na + Cl2 -> 2 NaCl}$', '$\\ce{Na}$: $23.0\\text{ g/mol}$', '$\\ce{Cl2}$: $71.0\\text{ g/mol}$', '$\\ce{NaCl}$: $58.5\\text{ g/mol}$'], { w: 44 })
        ],
        zones: { slots: [...r.slots, b.slot] }
      }, 120, 66, { x: 117, y: 63.5 }),
      hints: [
        'Look at the molar masses on the plaque and compare them with the 21.3 g of chlorine asked.',
        'Find the moles of $\\ce{Cl2}$ first, using its molar mass on the plaque.',
        'The equation\'s ratio turns moles of $\\ce{Cl2}$ into moles of $\\ce{NaCl}$, and $\\ce{NaCl}$\'s molar mass turns those into grams.'
      ],
      check(state) {
        const t = state.table;
        const v = typedValue(t, 'g');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the mass of salt in grams.' };
        if (!runsOf(t, 'pot').length) return { ok: false, notYet: true, msg: 'Run the vessel and measure the reaction flask on the balance first.' };
        if (within(v, NACL_ASKED, 0.6)) return { ok: true };
        const w = weighed(t, 'bal');
        const trial = w != null && w > 0 ? ` Compare the ${fixed(w, 1)} g measured from ${CL2_TRIAL.toFixed(1)} g $\\ce{Cl2}$ with ${CL2_ASKED.toFixed(1)} g $\\ce{Cl2}$.` : ' Measure the reaction flask on the balance.';
        return { ok: false, msg: `${fixed(v, 1)} g does not match.${trial}` };
      },
      reward: {
        log: '21.3 g of chlorine makes 35.1 g of salt.',
        title: 'Grams Through Moles',
        body: '$21.3\\text{ g}$ of $\\ce{Cl2}$ is $0.300\\text{ mol}$, which forms $0.600\\text{ mol}$ of $\\ce{NaCl}$, or $35.1\\text{ g}$.',
        math: {
          find: 'the mass of $\\ce{NaCl}$ made from $21.3\\text{ g}$ of $\\ce{Cl2}$',
          steps: [
            { tex: 'n_{\\ce{Cl2}} = \\frac{21.3\\text{ g}}{71.0\\text{ g/mol}} = 0.300\\text{ mol }\\ce{Cl2}', say: 'Divide the mass of $\\ce{Cl2}$ by its molar mass to get moles.' },
            { tex: 'n_{\\ce{NaCl}} = 0.300\\text{ mol }\\ce{Cl2} \\times \\hl{\\frac{2\\text{ mol }\\ce{NaCl}}{1\\text{ mol }\\ce{Cl2}}} = \\hl{0.600\\text{ mol }\\ce{NaCl}}', say: 'The equation makes $2\\text{ mol }\\ce{NaCl}$ for every $1\\text{ mol }\\ce{Cl2}$.' },
            { tex: 'm_{\\ce{NaCl}} = 0.600\\text{ mol} \\times \\hl{58.5\\text{ g/mol}} = \\hl{35.1\\text{ g }\\ce{NaCl}}', say: 'Multiply moles of $\\ce{NaCl}$ by its molar mass ($58.5\\text{ g/mol}$) to get grams.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-limiting',
    title: 'One Reactant Runs Out',
    briefing: {
      speaker: SPEAKER,
      see: 'limiting-reactant',
      body: 'When one reactant runs out the reaction stops, even if the other is left over. The reactant that runs out first is the limiting reactant, and the one left over is in excess.',
      parts: [
        {
          title: 'When Both Reactants Are Limited',
          see: 'limiting-reactant',
          body: 'In Stages 1 to 5, the second reactant was always plentiful. In real reactions, you start with fixed amounts of both reactants, and the reaction stops as soon as one runs out.'
        },
        {
          title: 'Limiting and Excess',
          body: 'The reactant that runs out first is the limiting reactant. Whatever remains unused of the other reactant is in excess.'
        }
      ]
    },
    prompt: 'How many water molecules can the two supply trays make?',
    entry: { id: 'made', label: 'Water molecules', unit: '' },
    widget,
    table: heapTable({
      bounds: { w: 114, h: 66 },
      recorder: { at: { x: 111, y: 2.5 }, size: { w: 5, h: 3.4 } },
      pieces: [
        ...['h1', 'h2', 'h3'].map((id, i) => atomAt(id, 'H', 16 + i * 14, 34)),
        ...['o1', 'o2'].map((id, i) => atomAt(id, 'O', 64 + i * 14, 34))
      ],
      zones: {
        containers: [
          heap('heap-h', 'Hydrogen supply', 'H', 18, { x: 18, y: 16 }),
          heap('heap-o', 'Oxygen supply', 'O', 11, { x: 49, y: 16 }),
          product('made', 'Water built', { x: 88, y: 17 }, 24, { w: 40, h: 24 }),
          dock('dock', 'Molecule to copy', { x: 24, y: 54 }, { w: 38, h: 18 })
        ]
      },
      fixtures: [
        {
          id: 'maker', kind: 'maker', label: 'Maker', runLabel: 'Make Molecule', at: { x: 78, y: 53 }, size: { w: 50, h: 20 },
          props: { dock: 'container:dock', heaps: { H: 'heap-h', O: 'heap-o' }, product: 'made' }
        }
      ]
    }),
    hints: [
      'Build one water molecule (2 H joined to 1 O), put it in "Molecule to copy", and press Make Molecule.',
      'Watch the atoms assemble and land in the "Water built" tray until one supply runs out.',
      'Each water molecule needs two H and one O, so ask how many molecules each supply could make on its own.'
    ],
    check(state) {
      const t = state.table;
      const left = { H: t.zones.containers['heap-h'].capacity, O: t.zones.containers['heap-o'].capacity };
      const want = limitOf(left, WATER_NEED);
      const v = typedValue(t, 'made');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the number of water molecules built.' };
      if (madeOf(t, 'made') === 0) return { ok: false, notYet: true, msg: 'Use the Maker to build water molecules from the supplies first.' };
      if (!within(v, want.made, 0.01)) return { ok: false, msg: 'That count does not match what the supplies can make. Keep building until one supply runs out, then count.' };
      return { ok: true };
    },
    reward: {
      log: 'The hydrogen supply ran out at 9 water molecules.',
      title: 'The Limiting Reactant',
      body: 'Hydrogen ran out first and stopped the reaction at 9 water molecules: hydrogen was the limiting reactant, and the oxygen left over was the excess reactant.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const r = reactorFixture('pot', { x: 36, y: 23 }, { eq: EQ_WATER, seats: 2, out: 'H2O', window: false, title: 'Reaction vessel', w: 68 });
    const b = weighFixture('bal', { x: 95, y: 45 }, { w: 44 });
    return {
      id: 's7-excess',
      title: 'What Is Left Over',
      briefing: {
        speaker: SPEAKER,
        title: 'Limiting Reactant in Grams',
        body: 'When both starting masses are in grams, convert each to moles first to see which reactant runs out, then convert any leftover moles back to grams.',
        parts: [
          {
            title: 'Grams Hide Which Runs Out',
            body: 'In Stage 6, you counted single atoms. When both reactants are measured in grams, the smaller mass is not always limiting because different molecules have different masses.'
          },
          {
            title: 'Compare in Moles',
            body: 'Convert both reactants to moles to find which one runs out first. Subtract the moles actually used from the excess reactant, then convert what remains back to grams.'
          }
        ],
        worked: {
          find: 'the excess $\\ce{H2}$ left from $28.0\\text{ g}$ $\\ce{N2}$ and $12.0\\text{ g}$ $\\ce{H2}$ in $\\ce{N2 + 3 H2 -> 2 NH3}$',
          key: [['n', 'amount in moles'], ['m', 'mass in grams']],
          steps: [
            { tex: 'n_{\\ce{N2}} = \\frac{28.0\\text{ g}}{28.0\\text{ g/mol}} = 1.00\\text{ mol},\\quad n_{\\ce{H2}} = \\frac{12.0\\text{ g}}{2.0\\text{ g/mol}} = 6.00\\text{ mol}', say: 'Convert both starting masses to moles using their molar masses.' },
            { tex: '\\text{need } \\hl{1.00 \\times 3 = 3.00\\text{ mol }\\ce{H2}} < 6.00\\text{ mol}', say: 'All $1.00\\text{ mol }\\ce{N2}$ needs only $3.00\\text{ mol }\\ce{H2}$, so $\\ce{N2}$ runs out first.' },
            { tex: 'n_{\\text{left}} = 6.00 - \\hl{3.00} = \\hl{3.00\\text{ mol }\\ce{H2}}', say: 'Subtract the moles of $\\ce{H2}$ used from the moles you started with.' },
            { tex: 'm_{\\text{left}} = 3.00\\text{ mol} \\times \\hl{2.0\\text{ g/mol}} = \\hl{6.0\\text{ g }\\ce{H2}}', say: 'Convert the leftover moles of $\\ce{H2}$ back into grams.' }
          ]
        }
      },
      prompt: 'How many grams of hydrogen are left over when the vessel has made all the water it can?',
      entry: { id: 'g', label: 'Hydrogen left', unit: 'g' },
      widget,
      table: tbl({
        pieces: [
          jar('h2', 'Hydrogen', { x: 24, y: 55 }, { species: 'H2', grams: S6.H2, shown: `${S6.H2.toFixed(1)} g` }),
          jar('o2', 'Oxygen', { x: 48, y: 55 }, { species: 'O2', grams: S6.O2, shown: `${S6.O2.toFixed(1)} g` }),
          jar('catch', 'Flask', { x: 0, y: 0 }, { catchFor: 'H2O', rxnJar: true }, { zone: 'slot:pot.out' })
        ],
        fixtures: [
          r.fixture, b.fixture,
          plaqueFixture('eq', 'Equation and listed masses', { x: 95, y: 13 }, ['$\\ce{2 H2 + O2 -> 2 H2O}$', '$\\ce{H2}$: $2.0\\text{ g/mol}$', '$\\ce{O2}$: $32.0\\text{ g/mol}$'], { w: 44 })
        ],
        zones: { slots: [...r.slots, b.slot] }
      }, 120, 66, { x: 117, y: 63.5 }),
      hints: [
        'Compare the starting masses of $\\ce{H2}$ and $\\ce{O2}$ using their molar masses on the plaque.',
        'Convert both 12.0 g $\\ce{H2}$ and 64.0 g $\\ce{O2}$ to moles, then check which one runs out first.',
        'Only the hydrogen the limiting oxygen can use reacts; the rest is left over.'
      ],
      check(state) {
        const t = state.table;
        const v = typedValue(t, 'g');
        if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type the mass of hydrogen in grams.' };
        if (!runsOf(t, 'pot').length) return { ok: false, notYet: true, msg: 'Run the reaction vessel first.' };
        if (within(v, H2_LEFT, 0.06)) return { ok: true };
        return { ok: false, msg: `${fixed(v, 1)} g does not match what is left over from 12.0 g $\\ce{H2}$ and 64.0 g $\\ce{O2}$.` };
      },
      reward: {
        log: 'Oxygen ran out; 4.0 g of hydrogen was left.',
        title: 'Excess in Grams',
        body: 'Oxygen was the limiting reactant. 4.0 mol of the 6.0 mol of hydrogen reacted, leaving 2.0 mol (4.0 g).',
        math: {
          find: 'the mass of hydrogen left over',
          steps: [
            { tex: 'n_{\\ce{H2}} = \\frac{12.0}{2.0} = 6.0\\text{ mol},\\quad n_{\\ce{O2}} = \\frac{64.0}{32.0} = 2.0\\text{ mol}', say: 'Convert both starting masses into moles.' },
            { tex: '\\text{need } \\hl{2.0 \\times 2 = 4.0\\text{ mol }\\ce{H2}} < 6.0\\text{ mol}', say: 'Two moles of $\\ce{O2}$ react with $4.0\\text{ mol}$ of $\\ce{H2}$, so $\\ce{O2}$ runs out first.' },
            { tex: 'n_{\\text{left}} = 6.0 - \\hl{4.0} = \\hl{2.0\\text{ mol }\\ce{H2}}', say: 'Subtract the $4.0\\text{ mol}$ used from the $6.0\\text{ mol}$ started.' },
            { tex: 'm_{\\text{left}} = 2.0\\text{ mol} \\times \\hl{2.0\\text{ g/mol}} = \\hl{4.0\\text{ g }\\ce{H2}}', say: 'Multiply leftover moles by $\\ce{H2}$\'s molar mass ($2.0\\text{ g/mol}$) to get $4.0\\text{ g}$.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const r = reactorFixture('pot', { x: 36, y: 29 }, {
      eq: EQ_LIME, seats: 1, gas: { species: 'CO2', ...GAS, maxL: 3 }, window: false, title: 'Reaction vessel', runLabel: 'Heat', w: 68
    });
    return {
      id: 's8-gas',
      title: 'Gas From Limestone',
      briefing: {
        speaker: SPEAKER,
        body: 'Because gases are mostly empty space, $1\\text{ mol}$ of any gas fills $24.5\\text{ L}$ at $25\\,^\\circ\\text{C}$ and $1.00\\text{ atm}$ (the molar volume).',
        parts: [
          {
            title: 'Why All Gases Fill the Same Volume',
            body: 'So far we measured solids and liquids in grams, but for a gas, volume is easier to measure. In the Two gases panel, $\\ce{CO2}$ is much heavier than $\\ce{H2}$, yet gases are mostly empty space, so equal molecule counts fill the same volume.'
          },
          {
            title: 'Molar Volume',
            body: 'At $25\\,^\\circ\\text{C}$ and $1.00\\text{ atm}$ (normal sea-level air pressure), $1\\text{ mol}$ of any gas fills $24.5\\text{ L}$, called its molar volume. Heat the $7.5\\text{ g}$ trial first, then find the $\\ce{CO2}$ volume from $50.0\\text{ g}$ of $\\ce{CaCO3}$ ($\\ce{CaCO3 -> CaO + CO2}$, $100.1\\text{ g/mol}$).'
          }
        ],
        worked: {
          find: 'the $\\ce{CO2}$ volume from $21.1\\text{ g}$ of $\\ce{MgCO3}$ in $\\ce{MgCO3 -> MgO + CO2}$',
          key: [['n', 'amount in moles'], ['V', 'volume in liters']],
          steps: [
            { tex: 'n_{\\ce{MgCO3}} = \\frac{21.1\\text{ g}}{84.3\\text{ g/mol}} = 0.250\\text{ mol}', say: 'Divide grams of $\\ce{MgCO3}$ by its molar mass to get moles.' },
            { tex: 'n_{\\ce{CO2}} = 0.250\\text{ mol }\\ce{MgCO3} \\times \\hl{\\frac{1\\,\\ce{CO2}}{1\\,\\ce{MgCO3}}} = \\hl{0.250\\text{ mol }\\ce{CO2}}', say: 'Use the $1 : 1$ mole ratio to find moles of $\\ce{CO2}$ gas.' },
            { tex: 'V_{\\ce{CO2}} = 0.250\\text{ mol} \\times \\hl{24.5\\text{ L/mol}} = \\hl{6.13\\text{ L}}', say: 'Multiply moles of gas by the molar volume ($24.5\\text{ L/mol}$) to get liters.' }
          ]
        }
      },
      prompt: `How many liters of $\\ce{CO2}$ does ${LIME_ASKED.toFixed(1)} g of limestone ($\\ce{CaCO3}$) give at 25 °C and 1.00 atm?`,
      entry: { id: 'L', label: 'Gas volume', unit: 'L' },
      widget,
      table: tbl({
        pieces: [jar('lime', 'Limestone', { x: 36, y: 64 }, { species: 'CaCO3', grams: LIME_TRIAL, shown: `${LIME_TRIAL.toFixed(1)} g` })],
        fixtures: [
          r.fixture,
          gasLensFixture('gases', { x: 97, y: 52 }, { w: 48, h: 30 }),
          plaqueFixture('eq', 'Equation and molar volume', { x: 97, y: 15 }, ['$\\ce{CaCO3 -> CaO + CO2}$', '$\\ce{CaCO3}$: $100.1\\text{ g/mol}$', '25 °C, 1.00 atm: 1 mol gas = 24.5 L'], { w: 48 })
        ],
        zones: { slots: [...r.slots] }
      }, 124, 72, { x: 121, y: 69.5 }),
      hints: [
        'Look at the molar mass of $\\ce{CaCO3}$ and the volume of 1 mol of gas on the plaque.',
        'Compare the moles in 50.0 g of $\\ce{CaCO3}$ with the $1:1$ ratio to $\\ce{CO2}$ in the equation.',
        'The moles of gas and the molar volume together give the volume it fills.'
      ],
      check(state) {
        const t = state.table;
        const v = typedValue(t, 'L');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the volume in liters.' };
        const runs = runsOf(t, 'pot');
        if (!runs.length) return { ok: false, notYet: true, msg: 'Heat the limestone in the vessel first.' };
        if (within(v, CO2_ASKED, 0.2)) return { ok: true };
        return { ok: false, msg: `The gas volume for ${LIME_ASKED.toFixed(1)} g of limestone is not ${fixed(v, 1)} L; compare with the ${LIME_TRIAL.toFixed(1)} g trial.` };
      },
      reward: {
        log: '50.0 g of limestone gives 12.2 L of carbon dioxide.',
        title: 'Gas Volume From Moles',
        body: '50.0 g of limestone is 0.50 mol and gives 0.50 mol of carbon dioxide, which fills 12.2 L.',
        math: {
          find: 'the volume of $\\ce{CO2}$ from $50.0\\text{ g}$ of $\\ce{CaCO3}$',
          steps: [
            { tex: 'n_{\\ce{CaCO3}} = \\frac{50.0\\text{ g}}{100.1\\text{ g/mol}} = 0.500\\text{ mol}', say: 'Convert $50.0\\text{ g}$ of limestone to moles using its molar mass.' },
            { tex: 'n_{\\ce{CO2}} = 0.500\\text{ mol }\\ce{CaCO3} \\times \\hl{\\frac{1\\,\\ce{CO2}}{1\\,\\ce{CaCO3}}} = \\hl{0.500\\text{ mol }\\ce{CO2}}', say: 'The $1 : 1$ equation makes $0.500\\text{ mol}$ of $\\ce{CO2}$ gas.' },
            { tex: 'V_{\\ce{CO2}} = 0.500\\text{ mol} \\times \\hl{24.5\\text{ L/mol}} = \\hl{12.2\\text{ L}}', say: 'Multiply by $24.5\\text{ L/mol}$ to get the gas volume at $25\\,^\\circ\\text{C}$ and $1.00\\text{ atm}$.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 9 */
  (() => {
    return {
      id: 's9-yield-predict',
      title: 'Predict the Iron',
      briefing: {
        speaker: SPEAKER,
        body: 'Now return to the foundry\'s iron ore question using Stage 5\'s grams-to-grams path and the molar masses on the plaque. With plenty of $\\ce{CO}$, calculate the most iron $79.8\\text{ g}$ of $\\ce{Fe2O3}$ can make.'
      },
      prompt: `How many grams of iron should ${ORE_G.toFixed(1)} g of iron ore ($\\ce{Fe2O3}$) make according to the balanced equation?`,
      entry: { id: 'g', label: 'Expected iron', unit: 'g' },
      widget,
      table: tbl({
        pieces: [],
        fixtures: [
          plaqueFixture('eq', 'Equation and listed masses', { x: 38, y: 21 }, [
            '$\\ce{Fe2O3 + 3 CO -> 2 Fe + 3 CO2}$',
            `Ore supplied: ${ORE_G.toFixed(1)} g $\\ce{Fe2O3}$ (plenty of $\\ce{CO}$)`,
            '$\\ce{Fe2O3}$: $159.6\\text{ g/mol}$',
            '$\\ce{Fe}$: $55.8\\text{ g/mol}$'
          ], { w: 68 })
        ],
        zones: { slots: [] }
      }, 76, 42, { x: 73, y: 39.5 }),
      hints: [
        'Look at the starting mass of $\\ce{Fe2O3}$ and the molar masses on the plaque.',
        'Find how many moles of $\\ce{Fe2O3}$ are in 79.8 g, then use the $1\\,\\ce{Fe2O3} : 2\\,\\ce{Fe}$ ratio.',
        'Go from mass to moles, across the equation\'s ratio, and back to mass.'
      ],
      check(state) {
        const v = typedValue(state.table, 'g');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the expected mass of iron in grams.' };
        if (within(v, FE_POSSIBLE, 0.6)) return { ok: true };
        return { ok: false, msg: `${fixed(v, 1)} g does not match what the equation predicts from ${ORE_G.toFixed(1)} g of $\\ce{Fe2O3}$.` };
      },
      reward: {
        log: 'The equation predicts 55.8 g of iron from 79.8 g of ore.',
        title: 'Now Run the Furnace',
        body: 'The balanced equation predicts 55.8 g of iron. Next, run the real furnace with 79.8 g of ore and see how much iron actually comes out.',
        math: {
          find: 'the expected mass of iron from $79.8\\text{ g}$ of $\\ce{Fe2O3}$',
          steps: [
            { tex: 'n_{\\ce{Fe2O3}} = \\frac{79.8\\text{ g}}{159.6\\text{ g/mol}} = 0.500\\text{ mol}', say: 'Divide the ore mass by its molar mass ($159.6\\text{ g/mol}$) to get moles.' },
            { tex: 'n_{\\ce{Fe}} = 0.500\\text{ mol }\\ce{Fe2O3} \\times \\hl{\\frac{2\\text{ mol }\\ce{Fe}}{1\\text{ mol }\\ce{Fe2O3}}} = \\hl{1.00\\text{ mol }\\ce{Fe}}', say: 'Each mole of $\\ce{Fe2O3}$ contains $2\\text{ mol}$ of iron.' },
            { tex: 'm_{\\ce{Fe}} = 1.00\\text{ mol} \\times \\hl{55.8\\text{ g/mol}} = \\hl{55.8\\text{ g }\\ce{Fe}}', say: 'Multiply by iron\'s molar mass to get the maximum predicted mass.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 10 */
  (() => {
    const r = reactorFixture('pot', { x: 36, y: 26 }, { eq: EQ_ORE, seats: 1, plenty: ['CO'], out: 'Fe', yieldFrac: FURNACE, window: false, title: 'Furnace', yieldView: { label: 'Fe₂O₃', perUnit: 2, n: 10 }, w: 68 });
    const b = weighFixture('bal', { x: 95, y: 44 }, { w: 44 });
    return {
      id: 's10-yield-actual',
      title: 'Run the Furnace',
      briefing: {
        speaker: SPEAKER,
        body: 'Stage 9 predicted $55.8\\text{ g}$ of iron if every atom reacted with zero loss. Run the real furnace to see how much iron actually comes out.',
        parts: [
          {
            title: 'Perfect Equation vs. Real Furnace',
            body: 'In Stage 9, the balanced equation predicted $55.8\\text{ g}$ of iron if every single atom reacted with no losses.'
          },
          {
            title: 'Watch Where the Iron Goes',
            body: 'Real furnaces leave some ore unreacted and lose metal into waste slag (rocky byproduct). Run the $79.8\\text{ g}$ ore flask and measure the product on the balance.'
          }
        ]
      },
      prompt: 'How many grams of iron does the real furnace actually make from 79.8 g of ore?',
      entry: { id: 'g', label: 'Actual iron', unit: 'g' },
      widget,
      table: tbl({
        pieces: [
          jar('ore', 'Iron ore', { x: 36, y: 59 }, { species: 'Fe2O3', grams: ORE_G, shown: `${ORE_G.toFixed(1)} g` }),
          jar('catch', 'Flask', { x: 0, y: 0 }, { catchFor: 'Fe', rxnJar: true }, { zone: 'slot:pot.out' })
        ],
        fixtures: [
          r.fixture, b.fixture,
          plaqueFixture('eq', 'Predicted iron', { x: 95, y: 12 }, ['$\\ce{Fe2O3 + 3 CO -> 2 Fe + 3 CO2}$', 'Equation predicted: 55.8 g $\\ce{Fe}$'], { w: 44 })
        ],
        zones: { slots: [...r.slots, b.slot] }
      }, 120, 68, { x: 117, y: 65.5 }),
      hints: [
        'Place the 79.8 g iron ore flask in the furnace, press Run, and watch where the iron atoms go.',
        'Drag the flask from the furnace onto the balance to measure the iron produced.',
        'Measure only what the furnace made, and compare it with the 55.8 g the equation predicted.'
      ],
      check(state) {
        const t = state.table;
        const v = typedValue(t, 'g');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the mass of iron shown on the balance.' };
        if (!runsOf(t, 'pot').length) return { ok: false, notYet: true, msg: 'Run the furnace and measure the iron on the balance first.' };
        if (within(v, FE_MADE, 0.3)) return { ok: true };
        const w = weighed(t, 'bal');
        const note = w != null && w > 0 ? ` Look at the balance reading (${fixed(w, 1)} g).` : ' Drag the flask onto the balance to measure the iron.';
        return { ok: false, msg: `${fixed(v, 1)} g does not match what the furnace actually made.${note}` };
      },
      reward: {
        log: 'The furnace made 34.6 g of iron instead of the 55.8 g predicted.',
        title: 'Theoretical vs. Actual Yield',
        body: '55.8 g is the theoretical yield: what the equation would make if every atom reacted with zero loss. Real furnaces lose material and leave some ore unreacted, so the actual yield was only 34.6 g.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 11 */
  (() => {
    return {
      id: 's11-yield-pct',
      title: 'Percent Yield',
      briefing: {
        speaker: SPEAKER,
        title: 'Why Real Reactions Make Less',
        body: 'Theoretical yield is the maximum product the equation predicts, while actual yield is what the real furnace collects. Percent yield divides actual by theoretical and multiplies by $100\\%$.',
        parts: [
          {
            title: 'Theoretical vs. Actual Yield',
            body: 'In Stage 10, the equation allowed $55.8\\text{ g}$ of iron (the theoretical yield), while the furnace collected only $34.6\\text{ g}$ (the actual yield).'
          },
          {
            title: 'Percent Yield',
            body: 'Percent yield compares what you actually collected with the maximum possible, written as a percent: $\\frac{\\text{actual yield}}{\\text{theoretical yield}} \\times 100\\%$.'
          }
        ],
        worked: {
          find: 'the percent yield if $18.0\\text{ g}$ forms when $24.0\\text{ g}$ was predicted',
          steps: [
            { tex: '\\frac{18.0\\text{ g}}{24.0\\text{ g}} = 0.750', say: 'Divide the actual yield by the theoretical yield to get the fraction collected.' },
            { tex: '0.750 \\times \\hl{100\\%} = \\hl{75.0\\%}', say: 'Multiply the fraction by $100\\%$ to write it as a percent yield.' }
          ]
        }
      },
      prompt: 'What is the percent yield when the furnace actually makes 34.6 g of iron out of the 55.8 g predicted?',
      entry: { id: 'pct', label: 'Percent yield', unit: '%' },
      widget,
      table: tbl({
        pieces: [],
        fixtures: [
          plaqueFixture('eq', 'Furnace results', { x: 37, y: 21 }, [
            `Ore supplied: ${ORE_G.toFixed(1)} g $\\ce{Fe2O3}$`,
            `Theoretical yield (equation): ${FE_POSSIBLE.toFixed(1)} g $\\ce{Fe}$`,
            `Actual yield (furnace): ${FE_MADE.toFixed(1)} g $\\ce{Fe}$`
          ], { w: 66 })
        ],
        zones: { slots: [] }
      }, 74, 42, { x: 71, y: 39.5 }),
      hints: [
        'Compare the actual yield (34.6 g) with the theoretical yield (55.8 g) on the plaque.',
        'Find what fraction of the 55.8 g maximum the furnace actually produced.',
        'Percent yield is the share of the predicted mass the furnace actually made, written as a percent.'
      ],
      check(state) {
        const v = typedValue(state.table, 'pct');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the percent yield.' };
        if (within(v, YIELD_PCT, 1)) return { ok: true };
        return { ok: false, msg: `${fixed(v, 1)}% does not match ${FE_MADE.toFixed(1)} g out of ${FE_POSSIBLE.toFixed(1)} g.` };
      },
      reward: {
        log: '34.6 g of the 55.8 g possible: 62% yield.',
        title: 'Percent Yield',
        body: '$\\frac{34.6\\text{ g}}{55.8\\text{ g}} \\times 100\\% = 62\\%$. Percent yield measures how close a real reaction came to the equation\'s maximum.',
        math: {
          find: 'the furnace\'s percent yield of iron',
          steps: [
            { tex: '\\frac{34.6\\text{ g}}{55.8\\text{ g}} = 0.620', say: 'Divide the actual yield ($34.6\\text{ g}$) by the theoretical yield ($55.8\\text{ g}$).' },
            { tex: '0.620 \\times \\hl{100\\%} = \\hl{62.0\\%}', say: 'Multiply by $100\\%$ to get a $62\\%$ yield.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 12 */
  (() => {
    return {
      id: 's12-purity-grams',
      title: 'Pretend You Have 100 g',
      briefing: {
        speaker: SPEAKER,
        title: 'Using a 100 g Sample',
        body: 'Assume a $100.0\\text{ g}$ sample so a percentage becomes grams directly. Then convert grams of the element to moles, across to the compound, and back to grams.',
        parts: [
          {
            title: 'Impure Rock',
            body: 'Real furnace losses happen during reactions, and mined rock also starts impure. Grains with no calcium add extra mass to limestone without adding any $\\ce{CaCO3}$.'
          },
          {
            title: 'Why Assume 100.0 g?',
            body: 'Because percent means "out of $100$", choosing a $100.0\\text{ g}$ sample turns $24.0\\%\\,\\ce{Ca}$ straight into $24.0\\text{ g}$ of $\\ce{Ca}$. Convert grams $\\ce{Ca} \\to$ moles $\\ce{Ca} \\to$ moles $\\ce{CaCO3} \\to$ grams $\\ce{CaCO3}$.'
          }
        ],
        worked: {
          find: 'the grams of pure $\\ce{MgO}$ in $100.0\\text{ g}$ of rock with $30.0\\%$ $\\ce{Mg}$',
          steps: [
            { tex: 'n_{\\ce{Mg}} = \\frac{30.0\\text{ g}}{24.3\\text{ g/mol}} = 1.235\\text{ mol }\\ce{Mg}', say: 'In $100.0\\text{ g}$ of rock, $30.0\\%$ is $30.0\\text{ g}$ $\\ce{Mg}$. Divide by molar mass to get moles.' },
            { tex: 'n_{\\ce{MgO}} = \\hl{1.235\\text{ mol }\\ce{MgO}}', say: 'Each $\\ce{MgO}$ unit holds one $\\ce{Mg}$ atom, so moles of $\\ce{MgO}$ match moles of $\\ce{Mg}$.' },
            { tex: 'm_{\\ce{MgO}} = 1.235\\text{ mol} \\times \\hl{40.3\\text{ g/mol}} = \\hl{49.8\\text{ g }\\ce{MgO}}', say: 'Multiply by $\\ce{MgO}$\'s molar mass to get the grams of pure $\\ce{MgO}$ in $100.0\\text{ g}$ of rock.' }
          ]
        }
      },
      prompt: 'How many grams of pure $\\ce{CaCO3}$ are in a 100.0 g sample of impure limestone that contains 24.0% calcium (24.0 g $\\ce{Ca}$)?',
      entry: { id: 'g', label: 'Pure $\\ce{CaCO3}$', unit: 'g' },
      widget,
      table: tbl({
        pieces: [],
        fixtures: [
          plaqueFixture('eq', '100.0 g limestone sample', { x: 43, y: 15 }, [
            'Pretend sample: 100.0 g impure limestone',
            'Calcium measured: 24.0% → 24.0 g $\\ce{Ca}$ (impurities have no $\\ce{Ca}$)',
            '$\\ce{Ca}$: $40.08\\text{ g/mol}$   ·   $\\ce{CaCO3}$: $100.09\\text{ g/mol}$',
            '1 mol $\\ce{CaCO3}$ contains 1 mol $\\ce{Ca}$'
          ], { w: 78 }),
          grainsFixture('grains', { x: 43, y: 44 }, { w: 78, h: 28 })
        ],
        zones: { slots: [] }
      }, 90, 60, { x: 87, y: 2.5 }),
      hints: [
        'Start with the 24.0 g of calcium inside the 100.0 g sample.',
        'Divide 24.0 g of $\\ce{Ca}$ by $\\ce{Ca}$\'s molar mass (40.08 g/mol) to find moles of $\\ce{Ca}$, which equals moles of $\\ce{CaCO3}$.',
        'Each mole of calcium came from one mole of $\\ce{CaCO3}$, so the moles carry straight over before you turn them into grams.'
      ],
      check(state) {
        const v = typedValue(state.table, 'g');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the grams of pure $\\ce{CaCO3}$.' };
        if (within(v, TRIAL_CACO3_G, 0.8)) return { ok: true };
        return { ok: false, msg: `${fixed(v, 1)} g does not match the mass of $\\ce{CaCO3}$ that holds 24.0 g of $\\ce{Ca}$.` };
      },
      reward: {
        log: '24.0 g $\\ce{Ca}$ in 100.0 g rock comes from 59.9 g of pure $\\ce{CaCO3}$ (59.9% pure).',
        title: 'From Grams in 100 g to Percent',
        body: '24.0 g $\\ce{Ca}$ is 0.599 mol $\\ce{Ca}$, which comes from 59.9 g of pure $\\ce{CaCO3}$. Out of 100.0 g total, 59.9 g is simply 59.9% pure.',
        math: {
          find: 'the grams of pure $\\ce{CaCO3}$ in $100.0\\text{ g}$ of rock',
          steps: [
            { tex: 'n_{\\ce{Ca}} = \\frac{24.0\\text{ g}}{40.08\\text{ g/mol}} = 0.599\\text{ mol }\\ce{Ca}', say: 'Convert $24.0\\text{ g}$ of $\\ce{Ca}$ into moles.' },
            { tex: 'n_{\\ce{CaCO3}} = \\hl{0.599\\text{ mol }\\ce{CaCO3}}', say: 'Each mole of $\\ce{CaCO3}$ holds one mole of $\\ce{Ca}$.' },
            { tex: 'm_{\\ce{CaCO3}} = 0.599\\text{ mol} \\times \\hl{100.09\\text{ g/mol}} = \\hl{59.9\\text{ g}}', say: 'Multiply by $\\ce{CaCO3}$\'s molar mass to get $59.9\\text{ g}$ of pure $\\ce{CaCO3}$.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 13 */
  (() => {
    return {
      id: 's13-purity',
      title: 'Purity From Elemental Mass',
      briefing: {
        speaker: SPEAKER,
        body: 'Apply Stage 12\'s $100.0\\text{ g}$ method to a new limestone sample. Because the sample is $100.0\\text{ g}$, the grams of pure $\\ce{CaCO3}$ equal its percent purity.'
      },
      prompt: 'What percent of a limestone sample is pure $\\ce{CaCO3}$ if it measures 32.0% calcium and the impurities contain no $\\ce{Ca}$?',
      entry: { id: 'pct', label: 'Sample purity', unit: '%' },
      widget,
      table: tbl({
        pieces: [],
        fixtures: [
          plaqueFixture('eq', 'Elemental analysis and molar masses', { x: 43, y: 14 }, [
            'Sample: 32.0% $\\ce{Ca}$ (impurities have no $\\ce{Ca}$)',
            '$\\ce{Ca}$: $40.08\\text{ g/mol}$   ·   $\\ce{CaCO3}$: $100.09\\text{ g/mol}$',
            '1 mol $\\ce{CaCO3}$ contains 1 mol $\\ce{Ca}$'
          ], { w: 78 }),
          grainsFixture('grains', { x: 43, y: 42 }, { w: 78, h: 28 })
        ],
        zones: { slots: [] }
      }, 90, 58, { x: 87, y: 2.5 }),
      hints: [
        'Assume a 100.0 g sample of the limestone, so 32.0% calcium means 32.0 g of $\\ce{Ca}$.',
        'Convert 32.0 g of $\\ce{Ca}$ to moles using 40.08 g/mol, which equals the moles of pure $\\ce{CaCO3}$.',
        'In a 100.0 g sample, the grams of pure $\\ce{CaCO3}$ and the percent purity are the same number.'
      ],
      check(state) {
        const v = typedValue(state.table, 'pct');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the percent.' };
        if (within(v, PURITY_PCT, 1)) return { ok: true };
        return { ok: false, msg: `${fixed(v, 1)}% is not the purity of a sample measuring 32.0% calcium.` };
      },
      reward: {
        log: '32.0 g $\\ce{Ca}$ in 100.0 g rock gives 79.9 g pure $\\ce{CaCO3}$ (79.9% purity).',
        title: 'Elemental Purity',
        body: 'In 100.0 g of limestone, 32.0 g of $\\ce{Ca}$ comes from 79.9 g of pure $\\ce{CaCO3}$, so the sample is 79.9% pure.',
        math: {
          find: 'the percent purity of the limestone sample',
          steps: [
            { tex: 'n_{\\ce{Ca}} = \\frac{32.0\\text{ g}}{40.08\\text{ g/mol}} = 0.798\\text{ mol }\\ce{Ca}', say: 'Assume $100.0\\text{ g}$ of rock so $32.0\\%\\,\\ce{Ca}$ is $32.0\\text{ g}$, then convert to moles.' },
            { tex: 'n_{\\ce{CaCO3}} = \\hl{0.798\\text{ mol }\\ce{CaCO3}}', say: 'Each mole of $\\ce{Ca}$ comes from one mole of $\\ce{CaCO3}$.' },
            { tex: 'm_{\\ce{CaCO3}} = 0.798\\text{ mol} \\times \\hl{100.09\\text{ g/mol}} = \\hl{79.9\\text{ g}}', say: 'Multiply by $\\ce{CaCO3}$\'s molar mass to get grams of pure $\\ce{CaCO3}$.' },
            { tex: '\\frac{79.9\\text{ g}}{100.0\\text{ g}} \\times 100\\% = \\hl{79.9\\%}', say: 'Divide by the $100.0\\text{ g}$ sample mass to get the percent purity.' }
          ]
        }
      }
    };
  })()
];


/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'A balanced equation works in molecules and in moles, so convert grams to moles to use the mole ratio. The limiting reactant sets the theoretical yield, and percent yield measures how much of it the furnace actually makes.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const run = id => ({ run: id });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const joinTo = (a, b) => ({ join: [a, b] });
const makes = n => Array.from({ length: n }, () => ({ run: 'maker' }));

export const SOLUTIONS = [
  [put('g36', 'slot:guess')],
  [dial('pot', 'pour', 4), run('pot'), put('catch', 'slot:bal.pan'), typed('g', '45')],
  [dial('pot', 'pour', 3), run('pot'), typed('n', '8')],
  [dial('pot', 'pour', 3), run('pot'), typed('mol', '8')],
  [put('cl2', 'slot:pot.in1'), run('pot'), put('catch', 'slot:bal.pan'), typed('g', '35.1')],
  [joinTo('h1', 'o1'), joinTo('h2', 'o1'), put('o1', 'container:dock'), ...makes(9), typed('made', '9')],
  [put('h2', 'slot:pot.in1'), put('o2', 'slot:pot.in2'), run('pot'), put('catch', 'slot:bal.pan'), typed('g', '4.0')],
  [put('lime', 'slot:pot.in1'), run('pot'), typed('L', '12.2')],
  [typed('g', '55.8')],
  [put('ore', 'slot:pot.in1'), run('pot'), put('catch', 'slot:bal.pan'), typed('g', '34.6')],
  [typed('pct', '62')],
  [typed('g', '59.9')],
  [typed('pct', '79.9')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [dial('pot', 'pour', 2), run('pot'), put('catch', 'slot:bal.pan'), typed('g', '10')],
  [dial('pot', 'pour', 3), run('pot'), typed('n', '18')],
  [dial('pot', 'pour', 3), run('pot'), typed('mol', '18')],
  [put('cl2', 'slot:pot.in1'), run('pot'), put('catch', 'slot:bal.pan'), typed('g', '17.55')],
  [joinTo('h1', 'o1'), joinTo('h2', 'o1'), put('o1', 'container:dock'), ...makes(9), typed('made', '11')],
  [put('h2', 'slot:pot.in1'), put('o2', 'slot:pot.in2'), run('pot'), put('catch', 'slot:bal.pan'), typed('g', '0')],
  [put('lime', 'slot:pot.in1'), run('pot'), typed('L', '22.4')],
  [typed('g', '27.9')],
  [put('ore', 'slot:pot.in1'), run('pot'), put('catch', 'slot:bal.pan'), typed('g', '55.8')],
  [typed('pct', '100')],
  [typed('g', '24')],
  [typed('pct', '32')]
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
    STAGES, DEBRIEF, blankState, toolNoteFor, room: ROOM,
    onLoad() { /* the table is the stage */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the real tables. */
export const CHECKS = {
  EQ_WATER, EQ_AMMONIA, EQ_SALT, EQ_LIME, EQ_ORE, H2_DIAL, H2_ASKED, PREDICT_ASKED, H2_MOLES, H2_ASKED_MOL, CL2_TRIAL, CL2_ASKED, S6, GAS,
  LIME_TRIAL, LIME_ASKED, ORE_G, FURNACE, PURITY_PCT, answers: { water: waterFrom(H2_ASKED), nh3: NH3_ASKED, nacl: NACL_ASKED, h2Left: H2_LEFT, co2: CO2_ASKED, feMade: FE_MADE, feAllowed: FE_POSSIBLE, yieldPct: YIELD_PCT, purityPct: PURITY_PCT }
};
export { reactorRead, seatedIn };
