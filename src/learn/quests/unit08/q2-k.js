/**
 * Unit 8 · Bench 2 — Equilibrium Constant (q2-k)
 *
 * Teeter's equilibrium vessels, on the pans kit (`table/kits/pans.js`, the ratio instruments in `pans-ratio.js`). A vessel has a bar
 * for every substance; "Settle" lets it reach equilibrium. Eight stages:
 *
 *   1  PREDICT: where do three vessels that began with different total amounts settle?
 *   2  TEST: lay particles on the ratio board so it reads the same on all three vessels -> K (butane ⇌ isobutane)
 *   3  Why coefficients become powers: doubling HI quadruples HI-HI collisions (`meetFixture`)
 *   4  the same ratio test for H₂ + I₂ ⇌ 2 HI, where a coefficient becomes a power     -> Kc
 *   5  the same for CaCO₃(s) ⇌ CaO(s) + CO₂(g), where the amount of solid varies        -> solids are left out; Kp
 *   6  typed: Kp to two significant figures for 2 NO₂ ⇌ N₂O₄ (worked case in briefing)
 *   10  pick the vessel whose reaction goes nearly to completion                         -> large K
 *   11  predict which vessel will make the least product from its K (before equilibrium) -> small K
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
import { matterTable, plaqueFixture, numCard } from '../../table/kits/matter.js';
import { traceFixture, traceRead, boxesFixture, sample } from '../../table/kits/matter-trial.js';

export const meta = { stageCount: 11 };

export const VOCABULARY = [
  { term: /\bK\b/, introducedAt: 2 },
  { term: /\bequilibrium constant\b/i, introducedAt: 2 },
  { term: /\bKc\b/, introducedAt: 4 },
  { term: /\bKp\b/, introducedAt: 5 },
  { term: /\blarge K\b/i, introducedAt: 10 },
  { term: /\bsmall K\b/i, introducedAt: 11 }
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
/** The pressures that vessel settles to, as the bench draws them: the reward card's math explainer reads them (stage 6). */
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
  return { ok: false, msg: `The ratio board reads ${readingsText(r)}, so those three numbers do not match.` };
}

const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);

const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });

/** Stage 7: molecules drawn, 0.50 atm each. Vessel A is at equilibrium (1.0 / 2.0² = 0.25); vessel B's ratio is four times that (1.0 / 1.0² = 1.0). */
export const COUNT = { atm: 0.5, a: { NO2: 4, N2O4: 2 }, b: { NO2: 2, N2O4: 2 } };

/** Stage 8: the vapor pressure of water at 25 °C (CRC). */
export const VAPOR = { mmHg: 23.8 };

/** Stage 9: A ⇌ B from 1.00 mol/L of A, kf = 0.40, kr = 0.10 per min: [B] = 0.80(1 - e^(-0.5t)), so both rates end at 0.080. */
const fwd = t => 0.4 * (1 - 0.8 * (1 - Math.exp(-0.5 * t)));
export const BACK = { kr: 0.1, B: 0.8, curves: [
  { id: 'ca', name: 'A', at: [0.3, 0.2], f: t => 0.08 + 0.12 * Math.exp(-0.5 * t) }, { id: 'cb', name: 'B', at: [1.6, 0.055], f: t => 0.08 * (1 - Math.exp(-0.5 * t)) }, { id: 'cc', name: 'C', at: [6, 0.2], f: t => 0.2 * (1 - Math.exp(-0.5 * t)) }
] };

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Where Do They End?',
    choice: { slot: 'guess', options: ['equal', 'same', 'diff', 'gone'] },
    predict: true,
    briefing: {
      speaker: 'Vess',
      body: 'In Bench 1, vessels with the same total particles settled to the same amounts. Now think about three vessels that start with very different total amounts.',
      parts: [
        {
          title: 'From Bench 1',
          body: 'In Bench 1, starting from butane alone or isobutane alone reached the same equilibrium because both vessels had the same total particles.'
        },
        {
          title: 'Different Totals',
          body: 'These three vessels start with different total amounts, so they cannot end with the exact same counts. Predict what they will still share once they reach equilibrium.'
        }
      ]
    },
    prompt: 'Predict: If three vessels start with different total amounts, what will they have in common at equilibrium?',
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
      'Think about how different starting totals affect the final amounts when forward and reverse rates balance.',
      'Choose the prediction that best describes what three different starts could still share.'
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
      body: 'Next, we settle all three vessels and measure them on a ratio board.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-ratio',
    title: 'The Ratio Board',
    briefing: {
      speaker: 'Vess',
      body: 'Concentration is measured in mol/L (moles per liter, where one mole is $6.02 \\times 10^{23}$ particles). Press "Settle", then place cards above and below the ratio board line to compare all three vessels.',
      parts: [
        {
          title: 'Measuring Concentration',
          body: 'Amounts here are concentrations (how crowded particles are) in $\\text{mol/L}$ (moles per liter). One mole is a fixed huge count of particles (written $6.02 \\times 10^{23}$).'
        },
        {
          title: 'Using the Ratio Board',
          body: 'A ratio compares two numbers by dividing one by the other. Press "Settle", then place cards above and below the fraction line to divide top by bottom for all three vessels.'
        }
      ]
    },
    get prompt() { return guessLine('Which ratio of amounts is the same across all three vessels at equilibrium?', recall(QUEST_KEY)); },
    widget,
    table: rigTable('butane', BUT_PANS, [['butane', 1], ['isobutane', 1]]),
    hints: [
      'Look at the equilibrium bars and the three readings printed along the ratio board.',
      'Watch the three numbers the ratio board prints under the vessels as you try each layout.',
      'A ratio that holds for every start must compare both the product and the reactant, not one alone.'
    ],
    check: rigCheck,
    get reward() {
      const g = recall(QUEST_KEY);
      const verdict = g === 'equal' ? 'Vessel 3 started equal and moved away. ' : g === 'same' ? 'Amounts differed, but the ratio matched. ' : g === 'gone' ? 'Some butane stayed in every vessel. ' : '';
      return {
        log: 'Isobutane over butane held at the same number on every vessel.',
        title: 'The Equilibrium Constant',
        body: `${verdict}By convention, products go over reactants, giving the equilibrium constant $K = \\frac{\\text{isobutane}}{\\text{butane}} = ${fmtNum(BUT.K, 2)}$.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-collide',
    title: 'Two Molecules Colliding',
    choice: { slot: 'ans', options: ['same', 'double', 'quad'] },
    briefing: {
      speaker: 'Vess',
      body: 'In $\\ce{H2 + I2 <=> 2 HI}$, two $\\ce{HI}$ molecules must collide to react back. Press "Double HI" to see how doubling $\\ce{HI}$ changes how often two $\\ce{HI}$ molecules meet.',
      parts: [
        {
          title: 'When Two Molecules Must Meet',
          body: 'In $\\text{butane} \\rightleftharpoons \\text{isobutane}$, one molecule flips alone, so doubling it doubles its rate. In $\\ce{H2 + I2 <=> 2 HI}$ (hydrogen and iodine making hydrogen iodide), two $\\ce{HI}$ molecules must collide to react back.'
        },
        {
          title: 'Counting Collisions',
          body: 'Stage 2 found $K$ for a one-molecule reaction; now find how the big number in front (the coefficient 2) affects $\\ce{HI}$. Press "Double HI" and watch "HI meets HI" per second.'
        }
      ]
    },
    prompt: 'When you double the number of $\\ce{HI}$ molecules, what happens to the rate of $\\ce{HI}$ meeting $\\ce{HI}$?',
    widget,
    table: pansTable({
      pieces: [
        note('same', 'Stays about the same', { x: 24, y: 74 }),
        note('double', 'About doubles (2×)', { x: 71, y: 74 }),
        note('quad', 'About quadruples (4×)', { x: 118, y: 74 })
      ],
      fixtures: [
        meetFixture('meet', { x: 48, y: 33 }, { counts: { H2: 4, I2: 4, HI: 6 }, watch: [['H2', 'I2'], ['HI', 'HI']], more: 'HI', seed: 7, title: 'Close-up: H₂ + I₂ ⇌ 2 HI', w: 84, h: 57 })
      ],
      zones: { slots: [{ id: 'ans', label: 'When HI doubles', at: { x: 116, y: 33 }, size: { w: 40, h: 14 } }] }
    }, { w: 142, h: 84 }),
    hints: [
      'Press "Double HI" and compare the "HI meets HI" count before and after.',
      'Compare the "HI meets HI" count before and after you press "Double HI".',
      'With twice as many $\\ce{HI}$ molecules, each one also has twice as many $\\ce{HI}$ partners to hit.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'ans');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (dialValue(state.table, 'meet', 'k') === 1) return { ok: false, notYet: true, msg: 'Press "Double HI" first to compare the collision counts.' };
      if (c.id === 'quad') return { ok: true };
      if (c.id === 'same') return { ok: false, msg: 'With twice as many $\\ce{HI}$ molecules in the box, "HI meets HI" rises sharply instead of staying the same.' };
      return { ok: false, msg: 'Compare "HI meets HI" before and after doubling, because it rises far more than twice as high.' };
    },
    reward: {
      log: 'Doubling HI made HI-HI collisions happen about four times as often.',
      title: 'Why Coefficients Become Powers',
      body: 'Each $\\ce{HI}$ had twice as many partners, so collisions about quadrupled ($2^2 = 4$). Because the reverse rate follows $\\ce{HI} \\times \\ce{HI}$, a coefficient of 2 becomes a power of 2 in $K$.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's3-powers',
    title: 'Two of the Same',
    briefing: {
      speaker: 'Vess',
      body: 'Square brackets $[\\;]$ stand for concentration in $\\text{mol/L}$. Use what Stage 3 showed about collisions to test which ratio stays the same across all three vessels.',
      parts: [
        {
          title: 'From Collisions to the Ratio',
          body: 'Stage 3 showed two colliding $\\ce{HI}$ molecules make the reverse rate depend on $\\ce{HI}$ squared (multiplied by itself). Square brackets $[\\;]$ mean concentration in $\\text{mol/L}$.'
        },
        {
          title: 'Testing All Three Vessels',
          body: 'Press "Settle" to bring these three vessels of $\\ce{H2 + I2 <=> 2 HI}$ to equilibrium. Put products on top and reactants below to find which ratio matches on every vessel.'
        }
      ]
    },
    prompt: 'Which ratio is the same across all three vessels at equilibrium of $\\ce{H2 + I2 <=> 2 HI}$?',
    widget,
    table: rigTable('hi', HI_PANS, [['H2', 1], ['I2', 1], ['HI', 1], ['HI', 2]], { top: 2, bottom: 2 }),
    hints: [
      'Press "Settle" and compare the three readings printed on the ratio board.',
      'Try putting $[\\ce{HI}]$ on top versus $[\\ce{HI}]^2$ on top, with both reactants below.',
      'Use what Stage 3 showed about how the coefficient 2 in front of $\\ce{HI}$ changes its power in the ratio.'
    ],
    check: rigCheck,
    reward: {
      log: '$\\ce{HI}$ squared over $\\ce{H2}$ times $\\ce{I2}$ held at one number.',
      title: 'Coefficients Become Powers',
      body: '$\\frac{[\\ce{HI}]^2}{[\\ce{H2}] \\times [\\ce{I2}]} = 54$ in every vessel because the coefficient 2 became an exponent (power). Written with concentrations in $\\text{mol/L}$, $K$ is called $K_c$.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's4-solids',
    title: 'A Vessel With Solids',
    briefing: {
      speaker: 'Vess',
      body: 'Here (s) marks a solid and (g) marks a gas measured in atm (atmospheres, a unit of gas pressure). A pure solid has a fixed density, so adding more does not change its concentration.',
      parts: [
        {
          title: 'Solids and Gases',
          body: 'In calcium carbonate breaking down ($\\ce{CaCO3(s) <=> CaO(s) + CO2(g)}$), (s) means solid and (g) means gas. Gas pressure is measured in $\\text{atm}$ ($1\\text{ atm}$ is normal air pressure).'
        },
        {
          title: 'Testing Which Cards Stay',
          body: 'Press "Settle" and test different cards on the ratio board. An empty bottom counts as $1$, so you can leave it empty if no card belongs there.'
        }
      ]
    },
    prompt: 'Which ratio is the same across all three vessels at equilibrium of $\\ce{CaCO3(s) <=> CaO(s) + CO2(g)}$?',
    widget,
    table: rigTable('caco3', CA_PANS, [['CaCO3', 1], ['CaO', 1], ['CO2', 1]], { top: 2, bottom: 2 }),
    hints: [
      'Look at the states (s) and (g) in the equation and the three readings on the ratio board.',
      'Compare the three readings with the solids on the board against the readings with them left off.',
      'Try each card on its own, and keep only what makes all three readings match.'
    ],
    check: rigCheck,
    reward: {
      log: 'Only the gas pressure stayed the same from vessel to vessel.',
      title: 'Solids Are Left Out',
      body: 'Adding more pure solid keeps its density (mass per volume) fixed, so solids are left out of $K$. Only $\\ce{CO2}$ pressure matches; written with gas pressures, $K$ is called $K_p$.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's5-typed',
    title: 'Find $K$',
    briefing: {
      speaker: 'Vess',
      body: '$K$ is products over reactants, with each substance raised to its equation coefficient. Gas pressures follow the same rule as concentrations to give $K_p$.',
      parts: [
        {
          title: 'From Equation to Ratio',
          see: 'k-expression',
          body: 'Stages 2 to 5 built one rule: products go on top and reactants go below, each raised to its coefficient from the balanced equation. Pure solids and liquids are left out.'
        },
        {
          title: 'Reading a Gas Vessel',
          body: 'Gas pressures use $P$ (such as $P_{\\ce{NO2}}$) to give $K_p$, and `M` is shorthand for $\\text{mol/L}$. Two significant figures means two leading nonzero digits (such as $54$ or $6.7$).'
        }
      ],
      worked: {
        find: '$K_c$ for $\\ce{H2 + I2 <=> 2 HI}$ with 0.21 M $\\ce{H2}$, 0.21 M $\\ce{I2}$ and 1.54 M $\\ce{HI}$',
        key: [['[\\ce{HI}]', 'concentration of $\\ce{HI}$ at equilibrium, in M']],
        steps: [
          { tex: 'K_c = \\frac{[\\text{products}]}{[\\text{reactants}]}', say: '$K_c$ is products over reactants, each raised to the power of its coefficient in the equation.' },
          { tex: 'K_c = \\frac{[\\ce{HI}]^{\\hl{2}}}{[\\ce{H2}]^{\\hl{1}}\\,[\\ce{I2}]^{\\hl{1}}}', say: 'The equation makes 2 $\\ce{HI}$, so its concentration is squared. A power of 1 is usually not written.' },
          { tex: 'K_c = \\frac{\\hl{1.54}^2}{\\hl{0.21} \\times \\hl{0.21}}', say: 'Put in the equilibrium concentrations.' },
          { tex: 'K_c = \\frac{\\hl{2.37}}{\\hl{0.0441}}', say: 'Multiply out the top ($1.54 \\times 1.54 \\approx 2.37$) and the bottom ($0.21 \\times 0.21 = 0.0441$).' },
          { tex: 'K_c \\approx \\hl{54}', say: 'Divide to get $K_c$.' }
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
      'Raise each gas pressure to its coefficient before dividing products by reactants.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'k');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the $K$ box.' };
      const pan = vslRead(state.table, 'pans').pans[0];
      if (Math.abs(v - pan.K) / pan.K <= 0.03) return { ok: true };
      const sl = kSlips(NO, pan.eq);
      const near = x => Math.abs(v - x) / x <= 0.03;
      const eq = `$\\ce{NO2}$ at ${fmtNum(pan.eq.NO2, 3)} atm and $\\ce{N2O4}$ at ${fmtNum(pan.eq.N2O4, 3)} atm`;
      if (near(sl.inverted)) return { ok: false, msg: 'That ratio is upside down, because in $\\ce{2 NO2 <=> N2O4}$, $\\ce{N2O4}$ is the product on top and $\\ce{NO2}$ is the reactant below.' };
      if (near(sl.noPower)) return { ok: false, msg: 'That counts $\\ce{NO2}$ once instead of squaring it, because the 2 in front of $\\ce{NO2}$ becomes an exponent.' };
      if (near(sl.multiplied)) return { ok: false, msg: 'That multiplies $\\ce{NO2}$ by 2 instead of squaring it, because coefficients become exponents rather than multipliers.' };
      return { ok: false, msg: `Check your math with ${eq}, putting $\\ce{N2O4}$ on top and $\\ce{NO2}^2$ on the bottom.` };
    },
    reward: {
      log: '$K_p$ for $\\ce{2 NO2 <=> N2O4}$ came from the equilibrium pressure bars.',
      title: '$K$ From a Vessel',
      body: `With $P_{\\ce{NO2}}$ squared, the equilibrium pressures give $K_p = ${fmtNum(NO.K, 2)}$. Any start for this reaction at this temperature settles to the same $K_p$.`,
      math: {
        find: '$K_p$ for $\\ce{2 NO2 <=> N2O4}$ from the vessel at equilibrium',
        key: [['P', 'gas pressure at equilibrium, in atm']],
        steps: [
          { tex: 'K_p = \\frac{P_{\\ce{N2O4}}}{P_{\\ce{NO2}}^{\\,2}}', say: '$\\ce{N2O4}$ is the product, so it goes on top. The 2 in front of $\\ce{NO2}$ becomes its power.' },
          { tex: `K_p = \\frac{\\hl{${NO_EQ.N2O4.toFixed(3)}}}{\\hl{${NO_EQ.NO2.toFixed(3)}}^2}`, say: 'Put in the pressures read from the bars.' },
          { tex: `K_p = \\frac{${NO_EQ.N2O4.toFixed(3)}}{\\hl{${(NO_EQ.NO2 ** 2).toFixed(4)}}}`, say: `Square the bottom first: $${NO_EQ.NO2.toFixed(3)} \\times ${NO_EQ.NO2.toFixed(3)} = ${(NO_EQ.NO2 ** 2).toFixed(4)}$.` },
          { tex: `K_p = \\hl{${fmtNum(NO_EQ.N2O4 / NO_EQ.NO2 ** 2, 2)}}`, say: 'Divide, and round to two significant figures.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-count',
    title: '$K_p$ From Counting Molecules',
    briefing: {
      speaker: 'Vess',
      body: 'At one temperature and volume, each molecule adds the same amount of pressure. So a picture of the molecules in a vessel can stand in for its pressures.',
      parts: [
        { title: 'Molecules Show Pressure', body: 'At one temperature and volume, pressure grows with the number of molecules, whichever gas they are. Here every molecule drawn stands for $0.50\\text{ atm}$ of its gas.' },
        { title: 'Two Vessels', body: 'Vessel A is at equilibrium, so its picture gives $K_p$. Vessel B is not at equilibrium yet. Its $\\ce{N2O4}$ molecules are left out of the picture, and you will work out how many there are.' }
      ]
    },
    prompt: 'How many $\\ce{N2O4}$ molecules are in vessel B, where $P_{\\ce{N2O4}}/P_{\\ce{NO2}}^2$ is four times $K_p$?',
    widget,
    entry: { id: 'n', label: '$\\ce{N2O4}$ molecules in vessel B', unit: '' },
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 132, h: 66 }, recorder: { at: { x: 129, y: 2.4 }, size: { w: 5, h: 3.4 } },
      fixtures: [
        boxesFixture('look', { x: 66, y: 22 }, [{ name: 'Vessel A, at equilibrium', parts: [['NO2', COUNT.a.NO2, 'g'], ['N2O4', COUNT.a.N2O4, 'g']] }, { name: 'Vessel B, N₂O₄ not shown', parts: [['NO2', COUNT.b.NO2, 'g']] }], { w: 126, h: 40, title: '' }),
        plaqueFixture('eq', 'Both vessels', { x: 66, y: 54 }, ['$\\ce{2 NO2(g) <=> N2O4(g)}$', '1 molecule drawn = 0.50 atm'], { w: 70, h: 18 })
      ],
      zones: {}
    }),
    hints: [
      'Count each kind of molecule in vessel A and turn the counts into pressures.',
      'Work out $K_p$ from vessel A, then find what four times that number is.',
      'You know the ratio and the $\\ce{NO2}$ pressure in vessel B, so only the $\\ce{N2O4}$ pressure is missing.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'n');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number of molecules.' };
      if (Math.abs(v - COUNT.b.N2O4) < 0.01) return { ok: true };
      const p = v * COUNT.atm; const n = COUNT.b.NO2 * COUNT.atm;
      return { ok: false, msg: `${v} molecules is ${fmtNum(p, 3)} atm of $\\ce{N2O4}$ beside ${n.toFixed(1)} atm of $\\ce{NO2}$, a ratio of ${fmtNum(p / n ** 2, 3)}. That is not four times the ratio in vessel A.` };
    },
    reward: {
      log: 'Vessel A gave $K_p = 0.25$, so vessel B holds two $\\ce{N2O4}$ molecules.',
      title: 'Counting Gives Pressure',
      body: 'Vessel A holds $2.0\\text{ atm}$ of $\\ce{NO2}$ and $1.0\\text{ atm}$ of $\\ce{N2O4}$, so $K_p = 0.25$. A ratio of 1.0 in vessel B needs $1.0\\text{ atm}$ of $\\ce{N2O4}$, which is two molecules.',
      math: {
        find: 'the number of $\\ce{N2O4}$ molecules in vessel B',
        steps: [
          { tex: 'P_{\\ce{NO2}} = \\hl{4} \\times 0.50 = \\hl{2.0\\text{ atm}}, \\quad P_{\\ce{N2O4}} = \\hl{2} \\times 0.50 = \\hl{1.0\\text{ atm}}', say: 'Turn the counts in vessel A into pressures.' },
          { tex: 'K_p = \\frac{\\hl{1.0}}{\\hl{2.0}^2} = \\hl{0.25}', say: 'Put the product on top and square the reactant.' },
          { tex: '\\frac{P_{\\ce{N2O4}}}{\\hl{1.0}^2} = 4 \\times \\hl{0.25} = \\hl{1.0}', say: 'Vessel B has two $\\ce{NO2}$ molecules, or 1.0 atm, and its ratio is four times larger.' },
          { tex: 'P_{\\ce{N2O4}} = \\hl{1.0\\text{ atm}} = \\hl{2} \\times 0.50\\text{ atm}', say: 'One atmosphere is two molecules.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-vapor',
    title: 'A Liquid and Its Vapor',
    briefing: {
      speaker: 'Vess',
      body: 'Liquid water in a sealed flask evaporates until as much vapor condenses as evaporates. That is an equilibrium too, so it has a $K_p$.',
      parts: [
        { title: 'Evaporation Can Reach Equilibrium', body: 'In a sealed flask, water evaporates and its vapor condenses. When the two rates match, the pressure stops changing. That steady pressure is the vapor pressure.' },
        { title: 'Writing $K_p$', body: 'You saw that a solid is left out of $K$. A pure liquid is left out for the same reason. $K_p$ uses pressure in atmospheres, and the gauge reads in mmHg, so you will need $1\\text{ atm} = 760\\text{ mmHg}$.' }
      ]
    },
    prompt: 'What is $K_p$ for $\\ce{H2O(l) <=> H2O(g)}$ at 25 °C?',
    widget,
    entry: { id: 'kp', label: '$K_p$', unit: '' },
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 132, h: 72 }, recorder: { at: { x: 129, y: 2.4 }, size: { w: 5, h: 3.4 } },
      fixtures: [traceFixture('flask', { x: 63, y: 36 }, {
        title: 'Sealed flask of water at 25 °C', dialLabel: 'Liquid put in', runLabel: 'Seal the Flask', w: 122, h: 68, view: 34, reads: 24,
        x: { min: 0, max: 10, step: 2, label: 'Time (min)' }, y: { min: 0, max: 30, step: 10, label: 'Pressure of water vapor (mmHg)' },
        runs: [[10, 1.1], [20, 1.6], [40, 2.4]].map(([g, k], i) => ({ name: `${g} g`, tag: `${g} g`, at: [2.6 + i * 1.8, VAPOR.mmHg - 6 - i * 4], pts: sample(t => VAPOR.mmHg * (1 - Math.exp(-k * t)), 0, 10, 60), before: [['H2O', 6 + i * 2, 'l']], after: [['H2O', 2, 'g'], ['H2O', 4 + i * 2, 'l']], reads: [['Final pressure', `${VAPOR.mmHg} mmHg`]] }))
      })],
      zones: {}
    }),
    hints: [
      'Seal the flask with each amount of liquid and compare where the pressure levels off.',
      'Decide which of the two, liquid or vapor, belongs in the expression for $K_p$.',
      'Convert the steady pressure from mmHg to atm.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'kp');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type a number in the $K_p$ box.' };
      if (Math.abs(v - VAPOR.mmHg / 760) <= 0.0006) return { ok: true };
      if (!traceRead(state.table, 'flask').ran) return { ok: false, notYet: true, msg: 'Seal the flask first and read the steady pressure.' };
      if (Math.abs(v - VAPOR.mmHg) < 0.3) return { ok: false, msg: `${v} is the pressure in mmHg, and $K_p$ uses atmospheres.` };
      return { ok: false, msg: `A $K_p$ of ${v} would mean a steady pressure of ${fmtNum(v * 760, 3)} mmHg. The gauge settles at ${VAPOR.mmHg} mmHg.` };
    },
    reward: {
      log: '$K_p$ for evaporating water is its vapor pressure, 0.0313 atm.',
      title: 'Vapor Pressure Is a $K_p$',
      body: 'The pressure settled at the same value however much liquid was put in, so the liquid is left out. $K_p$ is simply the vapor pressure in atmospheres, $0.0313$.',
      math: {
        find: '$K_p$ for $\\ce{H2O(l) <=> H2O(g)}$ at 25 °C',
        steps: [
          { tex: 'K_p = P_{\\ce{H2O}}', say: 'The pure liquid is left out, so only the vapor is in the expression.' },
          { tex: 'K_p = \\frac{\\hl{23.8\\text{ mmHg}}}{\\hl{760\\text{ mmHg/atm}}} = \\hl{0.0313}', say: 'Convert the steady pressure to atmospheres.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-reverse',
    title: 'The Rate Going Back',
    choice: { slot: 'curve', options: BACK.curves.map(c => c.id) },
    briefing: {
      speaker: 'Vess',
      body: 'For $\\ce{A <=> B}$, the forward rate is drawn from the start. The reverse rate is a fixed number, $k_r$, times the concentration of $\\ce{B}$, so it changes as $\\ce{B}$ forms.',
      parts: [
        { title: 'Only One Rate Is Drawn', body: 'The vessel begins with $\\ce{A}$ alone and settles to equilibrium. The graph shows how the forward rate fell as $\\ce{A}$ was used up.' },
        { title: 'The Reverse Rate', body: 'In this reaction, reverse rate $= k_r[\\ce{B}]$, where $k_r$ is a fixed number at one temperature. So the reverse rate depends on how much $\\ce{B}$ there is at each moment.' }
      ]
    },
    prompt: 'Which curve is the reverse rate, and what is $k_r$?',
    widget,
    entry: { id: 'kr', label: '$k_r$', unit: '1/min' },
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 132, h: 108 }, recorder: { at: { x: 129, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: BACK.curves.map((c, i) => numCard(c.id, c.name, { x: 74 + (i % 3) * 19, y: 94 }, 0)),
      fixtures: [
        traceFixture('rate', { x: 63, y: 35 }, {
          title: 'Rates as the vessel settles', runLabel: 'Draw the Reverse Rate', w: 122, h: 66,
          x: { min: 0, max: 10, step: 2, label: 'Time (min)' }, y: { min: 0, max: 0.4, step: 0.1, label: 'Rate (mol/L per min)' },
          always: [{ pts: sample(fwd, 0, 10, 60), tag: 'Forward', at: [0.9, 0.31] }, ...BACK.curves.map(c => ({ pts: sample(c.f, 0, 10, 60), dash: true, tag: c.name, at: c.at }))],
          runs: [{ name: 'Reverse', tag: '', pts: sample(BACK.curves[1].f, 0, 10, 60) }],
          gate: { slots: ['curve'] }, gateMsg: 'Choose a curve first, then draw the reverse rate.'
        }),
        plaqueFixture('eq', 'At equilibrium', { x: 28, y: 90 }, ['$[\\ce{B}] = 0.80\\text{ mol/L}$', 'Forward rate = 0.080 mol/L per min'], { w: 52, h: 22 })
      ],
      zones: { slots: [{ id: 'curve', label: 'Reverse rate', at: { x: 93, y: 77 }, size: { w: 22, h: 10 } }] }
    }),
    hints: [
      'Ask how much $\\ce{B}$ is in the vessel at time zero.',
      'Compare the two rates at equilibrium, when the amounts have stopped changing.',
      'At equilibrium the reverse rate is known and so is $[\\ce{B}]$, which leaves only $k_r$.'
    ],
    check(state) {
      const t = state.table; const p = Object.values(t.pieces).find(q => q.zone === 'slot:curve'); const v = entryNumber(t, 'kr');
      if (!p) return { ok: false, notYet: true, msg: 'Choose a curve.' };
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type a value for $k_r$.' };
      const c = BACK.curves.find(q => q.id === p.id);
      if (c.id !== 'cb') return { ok: false, msg: c.f(0) > 0.01 ? `Curve ${c.name} shows B turning back into A at time zero, when the vessel held no B.` : `Curve ${c.name} levels off at ${c.f(10).toFixed(2)}, while the forward rate levels off at 0.08.` };
      if (Math.abs(v - BACK.kr) <= 0.004) return { ok: true };
      return { ok: false, msg: `With $k_r = ${v}$, the reverse rate at equilibrium would be ${fmtNum(v * BACK.B, 3)} mol/L per min.` };
    },
    reward: {
      log: 'The reverse rate began at zero and rose until it matched the forward rate.',
      title: 'From Zero to Equal',
      body: 'With no $\\ce{B}$ at the start, the reverse rate began at zero. It rose as $\\ce{B}$ formed until it equaled the forward rate, $0.080$, so $k_r = 0.10$.',
      math: {
        find: '$k_r$ from the rates at equilibrium',
        steps: [
          { tex: '\\text{reverse rate} = \\text{forward rate} = 0.080', say: 'At equilibrium, the two rates are equal.' },
          { tex: 'k_r[\\ce{B}] = \\hl{0.080}', say: 'Write the reverse rate as $k_r$ times the concentration of $\\ce{B}$.' },
          { tex: 'k_r = \\frac{\\hl{0.080}}{\\hl{0.80}} = \\hl{0.10}', say: 'Divide by the equilibrium concentration of $\\ce{B}$.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 10 */
  {
    id: 's6-large',
    title: 'Nearly All the Way',
    briefing: {
      speaker: 'Vess',
      body: 'You found $K_p = 6.7$ for one reaction. Now settle four vessels that each start with $1.00\\text{ mol/L}$ of reactant to see what a very large $K$ looks like.'
    },
    prompt: 'Which reaction turns almost all of its reactant into product?',
    widget,
    table: pansTable({
      fixtures: [
        pickColumns(vesselFixture('pans', { x: 66, y: 27 }, { system: 'rp', pans: levelPans(K_BIG), lw: 12, legend: false, rates: false, w: 126, h: 48 })),
        choiceFixture('pick', 'Nearly all product', { x: 66, y: 64 }, { options: ['Vessel 1', 'Vessel 2', 'Vessel 3', 'Vessel 4', ' '], start: 5, w: 72 })
      ]
    }, { w: 132, h: 74 }),
    hints: [
      'Look at the Reactant and Product bars in all four vessels after pressing "Settle".',
      'Compare how much Reactant is left in each vessel at equilibrium.',
      'A reaction that turns almost all reactant into product leaves almost no Reactant bar.'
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
      body: 'Vessel 2 left almost no reactant because its $K$ is $2.0 \\times 10^5$. Since products sit on top of the fraction, a large $K$ (far above 1) means nearly all product.'
    }
  },

  /* ---------------------------------------------------------------- 11 */
  {
    id: 's7-small',
    title: 'Hardly Started',
    briefing: {
      speaker: 'Vess',
      body: 'A positive power of ten like $10^4$ means a very large number ($10{,}000$), while a negative power like $10^{-6}$ means a tiny number ($0.000001$). Read the printed $K$ values to predict which vessel makes the least product.',
      parts: [
        {
          title: 'Reading Powers of Ten',
          body: 'A positive power of ten is huge ($10^4 = 10{,}000$), while a negative power is tiny ($10^{-6} = 0.000001$). For example, $3.0 \\times 10^{-6} = 0.0000030$.'
        },
        {
          title: 'Before They Settle',
          body: 'Stage 10 showed a huge $K$ makes nearly all product. Read the $K$ printed on each vessel to predict which one makes the least product when it settles.'
        }
      ]
    },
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
      'Compare the four $K$ values against 1 to find the smallest one.',
      'Because products sit on top of the fraction, a tiny $K$ far below 1 means very little product.'
    ],
    check(state) {
      const v = dialValue(state.table, 'pick');
      if (v === 5) return { ok: false, notYet: true, msg: 'Tap a vessel.' };
      if (v === SMALL_PICK) return { ok: true };
      const eq = vslRead(state.table, 'pans').pans[v - 1].eq;
      return { ok: false, msg: `Vessel ${v} has $K = ${fmtNum(K_SMALL[v - 1], 2)}$ and makes ${fmtNum(eq.P, 3)} mol/L of Product, so look for a smaller $K$.` };
    },
    reward: {
      log: 'Vessel 3 barely started.',
      title: 'Small $K$',
      body: 'Vessel 3 ($K = 3.0 \\times 10^{-6}$) makes almost no product. Because reactants sit on the bottom of the fraction, a small $K$ (far below 1) means mostly reactants.'
    }
  }
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'The Number That Holds',
  body: 'At one temperature, every vessel of a reaction settles to the same $K$: products over reactants, each raised to its coefficient.'
};

/** Every settled-vessel stage presses "Settle" on its own vessels. */
const settle = [{ run: 'pans' }];
const slotT = i => `slot:rig.t${i}`;
const slotB = i => `slot:rig.b${i}`;

export const SOLUTIONS = [
  [put('same', 'slot:guess')],
  [...settle, put('t-isobutane1', slotT(1)), put('t-butane1', slotB(1))],
  [{ run: 'meet' }, put('quad', 'slot:ans')],
  [...settle, put('t-HI2', slotT(1)), put('t-H21', slotB(1)), put('t-I21', slotB(2))],
  [...settle, put('t-CO21', slotT(1))],
  [{ type: { entry: 'k', value: '6.7' } }],
  [{ type: { entry: 'n', value: '2' } }],
  [{ run: 'flask' }, { type: { entry: 'kp', value: '0.0313' } }],
  [put('cb', 'slot:curve'), { type: { entry: 'kr', value: '0.10' } }, { run: 'rate' }],
  [...settle, dial('pick', 'value', BIG_PICK)],
  [dial('pick', 'value', SMALL_PICK)]
];

export const MISSES = [
  [],
  [...settle, put('t-butane1', slotT(1))],
  [{ run: 'meet' }, put('double', 'slot:ans')],
  [...settle, put('t-HI1', slotT(1)), put('t-H21', slotB(1)), put('t-I21', slotB(2))],
  [...settle, put('t-CaO1', slotT(1)), put('t-CO21', slotT(2)), put('t-CaCO31', slotB(1))],
  [{ type: { entry: 'k', value: '1.3' } }],
  [{ type: { entry: 'n', value: '4' } }],
  [{ run: 'flask' }, { type: { entry: 'kp', value: '23.8' } }],
  [put('ca', 'slot:curve'), { type: { entry: 'kr', value: '0.10' } }, { run: 'rate' }],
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
