/**
 * Unit 8 · Bench 2 — The Number That Holds (q2-k)
 *
 * Teeter's equilibrium vessels, on the pans kit (`table/kits/pans.js`, the ratio instruments in `pans-ratio.js`). A vessel has a bar
 * for every substance; "Settle" lets it reach equilibrium. Seven stages:
 *
 *   1  PREDICT: where do three vessels that began differently settle?
 *   2  TEST: lay particles on the ratio board so it reads the same on all three vessels -> K (butane ⇌ isobutane)
 *   3  the same, for H₂ + I₂ ⇌ 2 HI, where a coefficient becomes a power               -> Kc
 *   4  the same, for CaCO₃(s) ⇌ CaO(s) + CO₂(g), where the amount of solid varies      -> solids are left out; Kp
 *   5  typed: K to two significant figures for 2 NO₂ ⇌ N₂O₄ (with worked case in briefing)
 *   6  pick the vessel whose reaction goes nearly to completion                        -> large K
 *   7  predict which vessel will make the least product from its K (before equilibrium)   -> small K
 *
 * The ratio board prints a reading for whatever is laid on it and never says which arrangement is right; the planner is
 * `engine/eqdata.js` (`rigReading`, `settleAmounts`). Both arrangements that give a steady number are accepted (a ratio and its inverse).
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { pansTable, note, tag, pieceIn, dialValue } from '../../table/kits/pans.js';
import { vesselFixture, rigParts, tile, rigRead, vslRead } from '../../table/kits/pans-ratio.js';
import { K_SYSTEMS, readingsAgree, fmtNum, kSlips, iceAmounts } from '../../engine/eqdata.js';
import { clipFixture } from '../../table/kits/pans-clips.js';
import { choiceFixture, pickColumns } from '../../table/kits/pans-choice.js';
import { meetFixture } from '../../table/kits/pans-meet.js';

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\bK\b/, introducedAt: 2 },
  { term: /\bequilibrium constant\b/i, introducedAt: 2 },
  { term: /\bKc\b/, introducedAt: 3 },
  { term: /\blarge K\b/i, introducedAt: 6 },
  { term: /\bsmall K\b/i, introducedAt: 7 }
];

export const BUILDS_ON = ['unit08/q1-both'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit08/q2-k';
const GUESS = {
  equal: 'Every vessel reaches equilibrium with equal amounts of butane and isobutane',
  same: 'Every vessel reaches equilibrium with the same ratio of butane to isobutane',
  diff: 'Every vessel reaches a different equilibrium, with nothing in common',
  gone: 'Every vessel uses up all its butane'
};

const BUT = K_SYSTEMS.butane;
const HI = K_SYSTEMS.hi;
const CA = K_SYSTEMS.caco3;
const NO = K_SYSTEMS.n2o4;

/* ---------------------------------------------------------------- the data each stage's vessels start from */

const BUT_PANS = [{ start: { butane: 1.2 } }, { start: { isobutane: 1.8 } }, { start: { butane: 0.3, isobutane: 0.3 } }];
const HI_PANS = [{ start: { H2: 1, I2: 1 } }, { start: { HI: 1 } }, { start: { H2: 0.6, I2: 1.4, HI: 0.5 } }];
const CA_PANS = [{ start: { CaCO3: 1, CaO: 0 } }, { start: { CaCO3: 0.6, CaO: 0.4 } }, { start: { CaCO3: 0.2, CaO: 0.8 } }];
const NO_PAN = [{ start: { NO2: 0.736 } }];
/** The pressures that vessel settles to, as the bench draws them: the reward card's math explainer reads them (stage 5). */
const NO_EQ = iceAmounts(NO.species, NO_PAN[0].start, NO.K).amounts;
/** Four vessels of Reactant ⇌ Product that begin with 1.00 mol/L of Reactant alone; only K differs. */
const K_BIG = [0.7, 2e5, 6e-4, 5];
const K_SMALL = [7e4, 0.3, 3e-6, 4];
const BIG_PICK = 2;
const SMALL_PICK = 3;
const levelPans = Ks => Ks.map(K => ({ start: { R: 1 }, K }));

/* ---------------------------------------------------------------- shared pieces of a stage */

const X_TILES = 129;
const tileAt = i => ({ x: X_TILES, y: 10 + i * 14 });
const PANS_AT = { x: 61, y: 22 };
const RIG_AT = { x: 61, y: 59 };
/** The ratio-board stages: the vessels sit directly over the ratio board, tiles in one right column. */
const RIG_TABLE = { w: 138, h: 76 };

/** The vessels, the ratio board and its concentration cards. */
function rigTable(system, pans, tiles, { top = 1, bottom = 1, more = [], w = RIG_TABLE.w, h = RIG_TABLE.h } = {}) {
  const rig = rigParts('rig', RIG_AT, { vsl: 'pans', top, bottom });
  const vessel = vesselFixture('pans', PANS_AT, { system, pans, rates: false });
  return pansTable({
    pieces: tiles.map(([sp, p], i) => tile(`t-${sp}${p}`, system, sp, p, tileAt(i))),
    fixtures: [vessel, rig.fixture, ...more],
    zones: { slots: rig.slots }
  }, { w, h });
}

/** What the ratio board reads on the three vessels, as a sentence. */
const readingsText = r => {
  const v = r.readings.map(x => fmtNum(x, 3));
  return `${v.slice(0, -1).join(', ')} and ${v[v.length - 1]}`;
};

/** The check of the three ratio-board stages: settled, something laid, and the three readings agree. */
function rigCheck(state) {
  const r = rigRead(state.table, 'rig');
  if (!r.laid) return { ok: false, notYet: true, msg: 'Place at least one particle card on the ratio board.' };
  if (!r.settled) return { ok: false, notYet: true, msg: 'Press "Settle" first so the ratio board can read the vessels at equilibrium.' };
  if (readingsAgree(r.readings)) return { ok: true };
  return { ok: false, msg: `The ratio board reads ${readingsText(r)}: those three numbers do not match.` };
}

const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);

const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Where Do They End?',
    choice: { slot: 'guess', options: ['equal', 'same', 'diff', 'gone'] },
    predict: true,
    prompt: 'Predict: Three vessels start with different amounts: what do they have in common at equilibrium?',
    widget,
    table: pansTable({
      pieces: [
        tag('st1', 'Vessel 1: only butane', { x: 24, y: 8 }),
        tag('st2', 'Vessel 2: only isobutane', { x: 71, y: 8 }),
        tag('st3', 'Vessel 3: equal mix', { x: 118, y: 8 }),
        note('equal', GUESS.equal, { x: 24, y: 62 }),
        note('same', GUESS.same, { x: 70, y: 62 }),
        note('diff', GUESS.diff, { x: 24, y: 78 }),
        note('gone', GUESS.gone, { x: 70, y: 78 })
      ],
      fixtures: [clipFixture('clip', { x: 71, y: 34 }, 'react', { title: 'A reaction starting', kf: 0.12, kr: 0.03, seed: 9, span: 36, h: 34, w: 96 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 118, y: 70 }, size: { w: 44, h: 16 } }] }
    }, { w: 142, h: 88 }),
    hints: [
      'Read the starting-amount cards for all three vessels.',
      'Compare how each vessel starts and picture where its amounts might level off.',
      'Choose the prediction that best fits what three different starts could share.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = pieceIn(state.table, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction locked in.',
      title: 'Prediction',
      body: 'Next, we bring all three vessels to equilibrium and measure them.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-ratio',
    title: 'The Ratio Board',
    briefing: {
      speaker: 'Vess',
      body: 'Concentrations are in mol/L, moles per litre. The ratio board divides the amounts of the cards placed above its line by those placed below and shows the result for each vessel.'
    },
    get prompt() { return guessLine('Which ratio of amounts is the same across all three vessels at equilibrium?', recall(QUEST_KEY)); },
    widget,
    table: rigTable('butane', BUT_PANS, [['butane', 1], ['isobutane', 1]]),
    hints: [
      'Look at the equilibrium bars and the three readings printed along the ratio board.',
      'Watch the three numbers the ratio board prints under the vessels as you try each layout.',
      'A ratio that holds for every start must be built from both the product and the reactant, not from one alone.'
    ],
    check: rigCheck,
    get reward() {
      const g = recall(QUEST_KEY);
      const verdict = g === 'equal' ? 'Vessel 3 started equal and moved away. ' : g === 'same' ? 'The amounts differed, but the ratio matched. ' : g === 'gone' ? 'Some butane stayed in every vessel. ' : '';
      return {
        log: 'Isobutane over butane held at the same number on every vessel.',
        title: 'The Equilibrium Constant',
        body: `${verdict}$\\frac{\\text{isobutane}}{\\text{butane}} = ${fmtNum(BUT.K, 2)}$ in every vessel, no matter how it started. Products over reactants at equilibrium is the equilibrium constant, $K$.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-powers',
    title: 'Two of the Same',
    briefing: {
      speaker: 'Vess',
      see: 'k-expression',
      body: 'In an equilibrium expression, each substance is raised to the power of its coefficient from the balanced equation. Watch how the equation rearranges into $K$.'
    },
    prompt: 'Which ratio is the same across all three vessels at equilibrium of $\\ce{H2 + I2 <=> 2 HI}$?',
    widget,
    table: rigTable('hi', HI_PANS, [['H2', 1], ['I2', 1], ['HI', 1], ['HI', 2]], { top: 2, bottom: 2 }),
    hints: [
      'Press "Settle" and compare the three readings printed on the ratio board.',
      'Try putting $[\\ce{HI}]$ versus $[\\ce{HI}]^2$ on top of the fraction bar.',
      'The coefficient 2 in front of $\\ce{HI}$ becomes an exponent, so $[\\ce{HI}]^2$ goes over $[\\ce{H2}][\\ce{I2}]$.'
    ],
    check: rigCheck,
    reward: {
      log: '$\\ce{HI}$ squared over $\\ce{H2}$ times $\\ce{I2}$ held at one number.',
      title: 'Coefficients Become Powers',
      body: `$\\frac{[\\ce{HI}]^2}{[\\ce{H2}][\\ce{I2}]} = ${fmtNum(HI.K, 2)}$ in every vessel: the coefficient 2 became an exponent. With concentrations in mol/L (written $[\\;]$), $K$ is called $K_c$.`
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-solids',
    title: 'A Vessel With Solids',
    briefing: {
      speaker: 'Vess',
      body: '$\\ce{CaCO3}$ and $\\ce{CaO}$ are solids (s); $\\ce{CO2}$ is a gas (g) measured in atm. You can leave the bottom of the ratio board empty.'
    },
    prompt: 'Which ratio is the same across all three vessels at equilibrium of $\\ce{CaCO3(s) <=> CaO(s) + CO2(g)}$?',
    widget,
    table: rigTable('caco3', CA_PANS, [['CaCO3', 1], ['CaO', 1], ['CO2', 1]], { top: 2, bottom: 2 }),
    hints: [
      'Look at the states (s) and (g) in the equation and the three readings on the ratio board.',
      'Compare the three readings with the solids on the board versus with them left off.',
      'Try each card on its own, and keep only what makes all three readings match.'
    ],
    check: rigCheck,
    reward: {
      log: 'Only the gas stayed the same from vessel to vessel.',
      title: 'Solids Are Left Out',
      body: 'Only the $\\ce{CO2}$ gas pressure matches across vessels. Adding more pure solid does not change its concentration (density), so solids are left out of $K$.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-typed',
    title: 'Find $K$',
    briefing: {
      speaker: 'Vess',
      body: '$K$ is products over reactants, with each substance raised to its equation coefficient. Gas pressures work the same way as concentrations.',
      worked: {
        find: '$K$ for $\\ce{H2 + I2 <=> 2 HI}$ with 0.21 M $\\ce{H2}$, 0.21 M $\\ce{I2}$ and 1.54 M $\\ce{HI}$',
        key: [['[\\ce{HI}]', 'concentration of $\\ce{HI}$ at equilibrium, in M']],
        steps: [
          { tex: 'K = \\frac{[\\text{products}]}{[\\text{reactants}]}', say: '$K$ is products over reactants, each raised to the power of its number in the equation.' },
          { tex: 'K = \\frac{[\\ce{HI}]^{\\hl{2}}}{[\\ce{H2}]^{\\hl{1}}\\,[\\ce{I2}]^{\\hl{1}}}', say: 'The equation makes 2 $\\ce{HI}$, so its concentration is squared. A power of 1 is usually not written.' },
          { tex: 'K = \\frac{\\hl{1.54}^2}{\\hl{0.21} \\times \\hl{0.21}}', say: 'Put in the concentrations.' },
          { tex: 'K = \\frac{\\hl{2.37}}{\\hl{0.0441}}', say: 'Square the top and multiply out the bottom.' },
          { tex: 'K \\approx \\hl{54}', say: 'Divide.' }
        ]
      }
    },
    prompt: 'What is $K$ for this vessel, rounded to two significant figures?',
    widget,
    entry: { id: 'k', label: '$K$', unit: '' },
    table: pansTable({
      fixtures: [vesselFixture('pans', { x: 47, y: 26 }, { system: 'n2o4', pans: NO_PAN, settled: true, w: 88, h: 46, titles: ['Equilibrium'] })]
    }, { w: 94, h: 54 }),
    hints: [
      'Read the pressure of $\\ce{NO2}$ and $\\ce{N2O4}$ from the bars and check the equation beside them.',
      'Divide the product pressure by the reactant pressure raised to its coefficient.',
      'Each substance\'s amount is raised to its coefficient before the products are divided by the reactants.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'k');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the $K$ box.' };
      const pan = vslRead(state.table, 'pans').pans[0];
      if (Math.abs(v - pan.K) / pan.K <= 0.03) return { ok: true };
      const sl = kSlips(NO, pan.eq);
      const near = x => Math.abs(v - x) / x <= 0.03;
      const eq = `$\\ce{NO2}$ at ${fmtNum(pan.eq.NO2, 3)} atm and $\\ce{N2O4}$ at ${fmtNum(pan.eq.N2O4, 3)} atm`;
      if (near(sl.inverted)) return { ok: false, msg: `That ratio is upside down: in $\\ce{2 NO2 <=> N2O4}$, $\\ce{N2O4}$ is the product (top) and $\\ce{NO2}$ is the reactant (bottom).` };
      if (near(sl.noPower)) return { ok: false, msg: `That counts $\\ce{NO2}$ once instead of squaring it: the 2 in front of $\\ce{NO2}$ becomes an exponent.` };
      if (near(sl.multiplied)) return { ok: false, msg: `That multiplies $\\ce{NO2}$ by 2 instead of squaring it: coefficients become exponents, not multipliers.` };
      return { ok: false, msg: `Check your math with ${eq}, putting $\\ce{N2O4}$ on top and $\\ce{NO2}^2$ on the bottom.` };
    },
    reward: {
      log: '$K$ for $\\ce{2 NO2 <=> N2O4}$ came from the bars.',
      title: '$K$ From a Vessel',
      body: `Using the equilibrium pressures with 2 as the exponent for $[\\ce{NO2}]$ gives $K = ${fmtNum(NO.K, 2)}$. No matter the initial concentrations, the reaction will always reach the same $K$ at equilibrium.`,
      math: {
        find: '$K$ for $\\ce{2 NO2 <=> N2O4}$ from the vessel at equilibrium',
        key: [['P', 'pressure at equilibrium, in atm']],
        steps: [
          { tex: 'K = \\frac{P_{\\ce{N2O4}}}{P_{\\ce{NO2}}^{\\,2}}', say: '$\\ce{N2O4}$ is the product, so it goes on top; the 2 in front of $\\ce{NO2}$ becomes its power.' },
          { tex: `K = \\frac{\\hl{${NO_EQ.N2O4.toFixed(3)}}}{\\hl{${NO_EQ.NO2.toFixed(3)}}^2}`, say: 'Put in the pressures read from the bars.' },
          { tex: `K = \\frac{${NO_EQ.N2O4.toFixed(3)}}{\\hl{${(NO_EQ.NO2 ** 2).toFixed(4)}}}`, say: `Square the bottom first: $${NO_EQ.NO2.toFixed(3)} \\times ${NO_EQ.NO2.toFixed(3)} = ${(NO_EQ.NO2 ** 2).toFixed(4)}$.` },
          { tex: `K = \\hl{${fmtNum(NO_EQ.N2O4 / NO_EQ.NO2 ** 2, 2)}}`, say: 'Divide, and round to two significant figures.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-large',
    title: 'Nearly All the Way',
    prompt: 'Which reaction turns almost all of its reactant into product?',
    widget,
    table: pansTable({
      fixtures: [
        pickColumns(vesselFixture('pans', { x: 66, y: 27 }, { system: 'rp', pans: levelPans(K_BIG), lw: 12, legend: false, rates: false, w: 126, h: 48 })),
        choiceFixture('pick', 'Nearly all product', { x: 66, y: 64 }, { options: ['Vessel 1', 'Vessel 2', 'Vessel 3', 'Vessel 4', ' '], start: 5, w: 72 })
      ]
    }, { w: 132, h: 74 }),
    hints: [
      'Look at the Reactant and Product bars in all four vessels at equilibrium.',
      'Compare how much Reactant is left in each vessel at equilibrium.',
      'A reaction that turns almost all reactant into product leaves almost no Reactant.'
    ],
    check(state) {
      const vsl = vslRead(state.table, 'pans');
      if (!vsl.settled) return { ok: false, notYet: true, msg: 'Press "Settle" first to see how much reactant turns into product.' };
      const v = dialValue(state.table, 'pick');
      if (v === 5) return { ok: false, notYet: true, msg: 'Tap a vessel.' };
      if (v === BIG_PICK) return { ok: true };
      const eq = vsl.pans[v - 1].eq;
      return { ok: false, msg: `Vessel ${v} still has ${fmtNum(eq.R, 3)} mol/L of Reactant left at equilibrium.` };
    },
    reward: {
      log: 'Vessel 2 went nearly to completion.',
      title: 'Large $K$',
      body: `Vessel 2 left almost no Reactant; its $K$ is ${fmtNum(K_BIG[BIG_PICK - 1], 2)}. A $K$ far above 1 means the reaction reaches equilibrium as nearly all product.`
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-small',
    title: 'Hardly Started',
    prompt: 'Which vessel will make the least product once it reaches equilibrium?',
    widget,
    table: pansTable({
      fixtures: [
        pickColumns(vesselFixture('pans', { x: 66, y: 27 }, { system: 'rp', pans: levelPans(K_SMALL), lw: 12, legend: false, showK: true, noRun: true, rates: false, w: 126, h: 48 })),
        choiceFixture('pick', 'Makes the least Product', { x: 66, y: 64 }, { options: ['Vessel 1', 'Vessel 2', 'Vessel 3', 'Vessel 4', ' '], start: 5, w: 72 })
      ]
    }, { w: 132, h: 74 }),
    hints: [
      'Look at the $K$ value printed on each of the four vessels.',
      'Find the $K$ that is smallest compared with 1.',
      'A huge $K$ meant almost all product; a tiny $K$ far below 1 means almost all reactant.'
    ],
    check(state) {
      const v = dialValue(state.table, 'pick');
      if (v === 5) return { ok: false, notYet: true, msg: 'Tap a vessel.' };
      if (v === SMALL_PICK) return { ok: true };
      const eq = vslRead(state.table, 'pans').pans[v - 1].eq;
      return { ok: false, msg: `Vessel ${v} has $K = ${fmtNum(K_SMALL[v - 1], 2)}$, making ${fmtNum(eq.P, 3)} mol/L of Product: another vessel has an even smaller $K$.` };
    },
    reward: {
      log: 'Vessel 3 barely started.',
      title: 'Small $K$',
      body: `Vessel 3 ($K = ${fmtNum(K_SMALL[SMALL_PICK - 1], 2)}$) makes almost no product. A $K$ far below 1 means at equilibrium, the vessel is mostly reactants.`
    }
  }
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'The Number That Holds',
  body: 'From any start, a vessel reaches equilibrium at amounts whose ratio, products over reactants, is the same number. That number is $K$.'
};

/** Every settled-vessel stage presses "Settle" on its own vessels. */
const settle = [{ run: 'pans' }];
const slotT = i => `slot:rig.t${i}`;
const slotB = i => `slot:rig.b${i}`;

export const SOLUTIONS = [
  [put('same', 'slot:guess')],
  [...settle, put('t-isobutane1', slotT(1)), put('t-butane1', slotB(1))],
  [...settle, put('t-HI2', slotT(1)), put('t-H21', slotB(1)), put('t-I21', slotB(2))],
  [...settle, put('t-CO21', slotT(1))],
  [{ type: { entry: 'k', value: '6.7' } }],
  [...settle, dial('pick', 'value', BIG_PICK)],
  [dial('pick', 'value', SMALL_PICK)]
];

export const MISSES = [
  [],
  [...settle, put('t-butane1', slotT(1))],
  [...settle, put('t-HI1', slotT(1)), put('t-H21', slotB(1)), put('t-I21', slotB(2))],
  [...settle, put('t-CaO1', slotT(1)), put('t-CO21', slotT(2)), put('t-CaCO31', slotB(1))],
  [{ type: { entry: 'k', value: '1.3' } }],
  [...settle, dial('pick', 'value', 4)],
  [dial('pick', 'value', 1)]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() { /* the table is the stage */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { BUT_PANS, HI_PANS, CA_PANS, NO_PAN, K_BIG, K_SMALL, BIG_PICK, SMALL_PICK };
