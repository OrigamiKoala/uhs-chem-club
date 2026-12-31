/**
 * Unit 8 · Bench 8 — Free Energy and K (q8-free)
 *
 * Teeter's plotting hut, on the pans kit (`table/kits/pans.js`, the favourability plotter in `pans-free.js`). A settling vessel draws a
 * reaction as bars: faint at the start, solid where it settles. Seven stages and ONE click: the belief that a positive ΔG° means a
 * reaction never happens. ΔH, ΔS, kelvin, and ΔG° are introduced on Stage 1 so the bench stands on its own.
 *
 *   1  PREDICT: what does a vessel of a reaction with ΔG° = +8 kJ/mol hold once it reaches equilibrium?
 *   2  TEST: three vessels, three ΔG° cards                   -> sign of ΔG° against K above or below 1, and the order
 *   3  TYPED: K for ΔG° = −10 kJ/mol at 298 K                 -> K = exp(−ΔG° / RT)
 *   5  three salts, ΔH and TΔS of each                        -> dissolving is a ΔG question
 *   6  a cold pack in a beaker                                -> a change can cool its water and still run (entropy wins)
 *   7  cards on a stack: ATP with glucose + Pi                -> coupled reactions (ΔG° values add, since K values multiply)
 *   8  three reactions, sealed                                -> the lowest ΔG reaches equilibrium with the most product
 *
 * SIMPLIFICATIONS, stated on the bench or in a reward: ΔH° and ΔS° are held constant; K is dimensionless
 * (amounts in mol/L or bar over their standard values); the ATP values are for the biochemical standard state at pH 7; spontaneous
 * says nothing about speed.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  pansTable, note, tag, plaqueFixture, stackFixture, stackRead, eqn, pieceIn, dialValue
} from '../../table/kits/pans.js';
import { kbarsFixture, pullsFixture } from '../../table/kits/pans-free.js';
import { MODEL_PAN, DISSOLVE, pulls, coldPack, COUPLE, coupledPair, settledAt, T_BENCH } from '../../engine/eqdata-free.js';
import { kFromDeltaG } from '../../engine/eqdata.js';

import { clipFixture } from '../../table/kits/pans-clips.js';
import { choiceFixture, pickable } from '../../table/kits/pans-choice.js';
import { matterTable } from '../../table/kits/matter.js';
import { traceFixture, traceRead, sample } from '../../table/kits/matter-trial.js';
export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bcoupled reaction\b/i, introducedAt: 7 }
];

export const BUILDS_ON = ['unit05/q7-gibbs', 'unit08/q2-k'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit08/q8-free';

/* ------------------------------------------------------------------
   THE NUMBERS (every one is a planner's: `engine/eqdata-free.js`)
   ------------------------------------------------------------------ */

const fmt1 = v => `${v < 0 ? '−' : '+'}${(Math.abs(v) + 1e-9).toFixed(1)}`;
const amt = v => (v >= 0.01 ? v.toPrecision(3) : v.toPrecision(2));
const sigK = v => (v >= 100 ? v.toPrecision(3) : v >= 1 ? v.toPrecision(3) : v.toPrecision(2));

// Stages 1 and 2: model reactions A ⇌ B, 1.00 mol/L of A at the start, T = 298 K.
const DG_PREDICT = 8;
const PANS2 = [{ id: 'p1', dG: -3 }, { id: 'p2', dG: 8 }, { id: 'p3', dG: 2 }];
const CARD_OF = { p1: 'tm3', p2: 't8', p3: 't2' };
const CARD_LABEL = { tm3: 'ΔG° = −3 kJ/mol', t8: 'ΔG° = +8 kJ/mol', t2: 'ΔG° = +2 kJ/mol' };
const read2 = dG => settledAt(MODEL_PAN, dG, T_BENCH);

// Stage 3: two vessels to read K from, then the figure past them.
const K_PANS = [-2, -4];
const DG_TYPED = -10;
const K_TYPED = kFromDeltaG(DG_TYPED, T_BENCH);

const GUESS = {
  none: 'No product forms',
  little: 'A little product forms, mostly reactant is left',
  even: 'About equal amounts of reactant and product',
  most: 'Mostly product forms'
};

// Stage 5 and 5: salts dissolving, 1 mol to aqueous ions at 298 K.
const SALT_ORDER = ['agcl', 'nacl', 'baso4'];
const SALT_RANGE = [-40, 70];
const SALT_ANSWER = SALT_ORDER.indexOf('nacl') + 1;
const PACK = { waterG: 500, T0: 25, mol: 1 };
const PACK_READ = coldPack(DISSOLVE.nh4cl, PACK);
const NH4 = pulls({ ...DISSOLVE.nh4cl, T: T_BENCH });

// Stage 8: three reactions at 298 K, ΔH in kJ/mol and ΔS in J/(mol·K).
const REACTIONS8 = [{ dH: -35, dS: -90 }, { dH: 40, dS: 200 }, { dH: -30, dS: -120 }];
const ANSWER8 = 2;

/** Stage 4: reactant ⇌ product with K = 5.0 at 298 K, so ΔG° = -RT ln 5 = -4.0 kJ/mol; ΔG of the mixture = RT ln(Q/K), with the product share moving to 5/6. */
export const SETTLE = { K: 5, dG0: -(8.314e-3) * 298 * Math.log(5) };
export const settleG = x0 => t => { const xe = SETTLE.K / (1 + SETTLE.K); const x = xe + (x0 - xe) * Math.exp(-0.9 * t); return 8.314e-3 * 298 * Math.log(x / (1 - x) / SETTLE.K); };

/* ------------------------------------------------------------------
   THE SEVEN STAGES
   ------------------------------------------------------------------ */

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'A Positive $\\Delta G^\\circ$',
    choice: { slot: 'guess', options: ['none', 'little', 'even', 'most'] },
    predict: true,
    briefing: {
      speaker: 'Vess',
      body: 'Standard free energy change ($\\Delta G^\\circ = \\Delta H - T\\Delta S$) balances heat change ($\\Delta H$) against entropy ($\\Delta S$). Predict what a vessel with positive $\\Delta G^\\circ$ holds at equilibrium.',
      parts: [
        {
          title: 'Heat and Spreading Out',
          see: 'exo-endo',
          body: '$\\Delta$ means "change in." Enthalpy change ($\\Delta H$, in kilojoules per mole, $\\text{kJ/mol}$) is heat absorbed ($+$, endothermic) or released ($-$, exothermic); entropy change ($\\Delta S$) is positive when particles spread out more.'
        },
        {
          title: 'Free Energy Combines Both',
          see: 'energy-rungs',
          body: 'Kelvin (K) is temperature $T$ starting at absolute zero ($\\text{K} = ^\\circ\\text{C} + 273$; do not confuse upright K with italic $K$). Standard free energy $\\Delta G^\\circ = \\Delta H - T\\Delta S$ (at standard conditions, °) favors products when negative.'
        },
        {
          title: 'What Does Positive $\\Delta G^\\circ$ Mean?',
          body: 'Watch the two-well clip showing how $\\Delta G^\\circ$ compares reactants and products. Then predict what a vessel with $\\Delta G^\\circ = +8\\text{ kJ/mol}$ holds once it settles.'
        }
      ]
    },
    prompt: `Predict: Starting with only reactant and $\\Delta G^\\circ = +${DG_PREDICT}\\text{ kJ/mol}$, what does the vessel at equilibrium hold?`,
    widget,
    table: pansTable({
      pieces: [
        note('none', GUESS.none, { x: 24, y: 10 }),
        note('little', GUESS.little, { x: 70, y: 10 }),
        note('even', GUESS.even, { x: 24, y: 27 }),
        note('most', GUESS.most, { x: 70, y: 27 })
      ],
      fixtures: [clipFixture('clip', { x: 71, y: 58 }, 'hill', { title: '$\\Delta G^\\circ$ and the wells', dG: -4, w: 92, h: 40 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 118, y: 18 }, size: { w: 44, h: 16 } }] }
    }, { w: 142, h: 80 }),
    hints: [
      'Look at the two-well clip and notice that particles still cross between both wells.',
      'Think about whether positive $\\Delta G^\\circ$ blocks the reaction completely or just leaves more reactant.',
      'Pick the prediction that best matches what equilibrium means when reactants are favored.'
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
      body: 'Next, we bring three vessels to equilibrium and match each one to its $\\Delta G^\\circ$ card.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-sign',
    title: '$\\Delta G^\\circ$ and Where Equilibrium Lies',
    briefing: {
      speaker: 'Vess',
      body: 'Press "Run" on all three vessels to see how much product each holds at equilibrium. Then drag each $\\Delta G^\\circ$ card into the matching slot below its vessel.'
    },
    get prompt() {
      const g = recall(QUEST_KEY);
      return g && GUESS[g] ? `You predicted "${GUESS[g]}". Which $\\Delta G^\\circ$ belongs to which vessel?` : 'Which $\\Delta G^\\circ$ belongs to which vessel?';
    },
    widget,
    table: pansTable({
      pieces: [
        tag('tm3', CARD_LABEL.tm3, { x: 24, y: 71 }),
        tag('t8', CARD_LABEL.t8, { x: 71, y: 71 }),
        tag('t2', CARD_LABEL.t2, { x: 118, y: 71 })
      ],
      fixtures: [
        ...PANS2.map((p, i) => kbarsFixture(p.id, { x: 24 + i * 47, y: 25 }, { title: `Vessel ${i + 1}`, sys: MODEL_PAN, cols: [{ dG: p.dG }], w: 44, h: 46 }))
      ],
      zones: {
        slots: PANS2.map((p, i) => ({ id: `s${i + 1}`, label: `Vessel ${i + 1} card`, at: { x: 24 + i * 47, y: 55 }, size: { w: 28, h: 9 } }))
      }
    }, { w: 142, h: 80 }),
    hints: [
      'Press "Run" on all three vessels and compare how much product forms in each.',
      'Rank the three vessels from most product to least product.',
      'More negative $\\Delta G^\\circ$ produces more product, while more positive $\\Delta G^\\circ$ leaves more reactant.'
    ],
    check(state) {
      const t = state.table;
      const laid = PANS2.map((p, i) => pieceIn(t, `s${i + 1}`));
      if (laid.some(c => !c)) return { ok: false, notYet: true, msg: 'Place a $\\Delta G^\\circ$ card under each vessel.' };
      const bad = PANS2.findIndex((p, i) => laid[i].id !== CARD_OF[p.id]);
      if (bad < 0) return { ok: true };
      const r = read2(PANS2[bad].dG);
      return { ok: false, msg: `Vessel ${bad + 1} settles with ${amt(r.amounts.B)} mol/L product and ${amt(r.amounts.A)} mol/L reactant, so check whether ${CARD_LABEL[laid[bad].id]} matches that ratio.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const r8 = read2(DG_PREDICT);
      const verdict = !g || !GUESS[g] ? '' : g === 'little' ? `Your prediction matched (${amt(r8.amounts.B)} mol/L product). ` : g === 'none' ? `The +${DG_PREDICT} vessel still made ${amt(r8.amounts.B)} mol/L. ` : `The +${DG_PREDICT} vessel made ${amt(r8.amounts.B)} mol/L. `;
      return {
        log: 'The lower the $\\Delta G^\\circ$, the more product the vessel held.',
        title: '$\\Delta G^\\circ$ Sets $K$',
        body: `${verdict}More negative $\\Delta G^\\circ$ means more product, while positive $\\Delta G^\\circ$ favors reactant yet still makes some product.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-typed-k',
    title: '$K$ From $\\Delta G^\\circ$',
    briefing: {
      speaker: 'Vess',
      body: 'Because equal drops in $\\Delta G^\\circ$ multiply $K$ by equal factors, $K = e^{-\\Delta G^\\circ / RT}$. Use $R = 8.314\\text{ J/(mol}\\cdot\\text{K)}$ and convert $\\Delta G^\\circ$ to $\\text{J/mol}$.',
      parts: [
        {
          title: 'Why $K$ Is Exponential',
          body: 'Equal drops in $\\Delta G^\\circ$ multiply $K$ by equal factors, so $K = e^{-\\Delta G^\\circ / (RT)}$, where $e \\approx 2.718$ is the calculator\'s `exp` key. At $\\Delta G^\\circ = 0$, $e^0 = 1$.'
        },
        {
          title: 'Matching Units',
          body: 'The constant $R = 8.314\\text{ J/(mol}\\cdot\\text{K)}$ is in joules (J), so multiply $\\text{kJ/mol}$ by $1000$ to get $\\text{J/mol}$. Study the worked example, then find $K$ for $\\Delta G^\\circ = -10.0\\text{ kJ/mol}$.'
        }
      ],
      worked: {
        find: '$K$ at 298 K when $\\Delta G^\\circ = -5.0\\text{ kJ/mol}$',
        key: [['R', 'gas constant, $8.314\\text{ J/(mol}\\cdot\\text{K)}$'], ['T', 'temperature, in K'], ['e^{x}', '$e$ (about 2.718) raised to $x$: the exp key']],
        steps: [
          { tex: 'K = e^{-\\Delta G^\\circ / RT}', say: 'Start from the rule that links $\\Delta G^\\circ$ to $K$.' },
          { tex: '\\Delta G^\\circ = -5.0\\text{ kJ/mol} = \\hl{-5000\\text{ J/mol}}', say: '$R$ is in joules, so turn kJ into J by multiplying by 1000.' },
          { tex: 'RT = (\\hl{8.314})(\\hl{298}) = \\hl{2478\\text{ J/mol}}', say: 'Work out the bottom of the power on its own.' },
          { tex: '-\\frac{\\Delta G^\\circ}{RT} = -\\frac{\\hl{-5000}}{\\hl{2478}} = \\hl{+2.02}', say: 'The two minus signs cancel, so the power is positive.' },
          { tex: 'K = e^{\\hl{2.02}} \\approx \\hl{7.5}', say: 'Raise $e$ to that power with the calculator\'s exp key.' }
        ]
      }
    },
    prompt: `What is $K$ when $\\Delta G^\\circ = ${DG_TYPED}.0\\text{ kJ/mol}$ at ${T_BENCH} K?`,
    entry: { id: 'k', label: '$K$', unit: '' },
    widget,
    table: pansTable({
      fixtures: [
        kbarsFixture('a', { x: 30, y: 26 }, { title: 'Vessel A', sys: MODEL_PAN, cols: [{ dG: K_PANS[0] }], showDG: true, w: 50, h: 48 }),
        kbarsFixture('b', { x: 84, y: 26 }, { title: 'Vessel B', sys: MODEL_PAN, cols: [{ dG: K_PANS[1] }], showDG: true, w: 50, h: 48 }),
        plaqueFixture('given', 'Given', { x: 57, y: 65 }, ['$K = e^{-\\Delta G^\\circ / RT}$', '$R = 8.314\\text{ J/(mol}\\cdot\\text{K)}$', `$T = ${T_BENCH}\\text{ K}$`], { w: 96 })
      ]
    }, { w: 114, h: 78 }),
    hints: [
      'Look at the Given plate ($K = \\exp\\!\\left(-\\frac{\\Delta G^\\circ}{RT}\\right)$) and check the units of $\\Delta G^\\circ$ and $R$.',
      'Convert $-10.0\\text{ kJ/mol}$ to $-10{,}000\\text{ J/mol}$ first so the units match $R = 8.314\\text{ J/(mol}\\cdot\\text{K)}$.',
      'Divide $-\\Delta G^\\circ$ (in J/mol) by $RT$, then apply $\\exp()$ to that result.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'k');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type a positive number for $K$.' };
      if (Math.abs(v - K_TYPED) / K_TYPED <= 0.02) return { ok: true };
      if (Math.abs(v - 7.5) <= 0.4) return { ok: false, msg: '7.5 is $K$ for the $-5.0\\text{ kJ/mol}$ example, while this vessel reaction has $\\Delta G^\\circ = -10.0\\text{ kJ/mol}$.' };
      const ks = K_PANS.map(d => settledAt(MODEL_PAN, d, T_BENCH).K);
      const reads = `Vessel A (${fmt1(K_PANS[0])} kJ/mol) gives $K = ${sigK(ks[0])}$ and Vessel B (${fmt1(K_PANS[1])} kJ/mol) gives $K = ${sigK(ks[1])}$.`;
      if (Math.abs(Math.log(v)) < 0.05) return { ok: false, msg: '$K \\approx 1$ means roughly equal reactant and product, whereas both vessels on the bench hold far more product than reactant.' };
      if (v < 1) return { ok: false, msg: '$K < 1$ means mostly reactant, whereas both vessels on the bench hold more product than reactant.' };
      return { ok: false, msg: `${reads} Check your sign and kJ-to-J conversion for ${fmt1(DG_TYPED)} kJ/mol.` };
    },
    reward: {
      log: '$K$ came from $\\Delta G^\\circ$ with $K = \\exp\\!\\left(-\\frac{\\Delta G^\\circ}{RT}\\right)$.',
      title: '$\\Delta G^\\circ$ and $K$',
      body: '$K$ is 57. $\\Delta G^\\circ = 0$ gives $K = 1$, and every $-5.7\\text{ kJ/mol}$ makes $K$ ten times larger.',
      math: {
        find: '$K$ at 298 K when $\\Delta G^\\circ = -10.0\\text{ kJ/mol}$',
        key: [['R', 'gas constant, $8.314\\text{ J/(mol}\\cdot\\text{K)}$'], ['T', 'temperature, in K'], ['e^{x}', '$e$ (about 2.718) raised to $x$: the exp key']],
        steps: [
          { tex: 'K = e^{-\\Delta G^\\circ / RT}', say: 'Same rule as the example.' },
          { tex: '\\Delta G^\\circ = -10.0\\text{ kJ/mol} = \\hl{-10{,}000\\text{ J/mol}}', say: 'Turn kJ into J to match $R$.' },
          { tex: 'RT = (\\hl{8.314})(\\hl{298}) = \\hl{2478\\text{ J/mol}}', say: 'The same temperature as the example, so the same $RT$.' },
          { tex: '-\\frac{\\Delta G^\\circ}{RT} = -\\frac{\\hl{-10{,}000}}{\\hl{2478}} = \\hl{+4.04}', say: 'The two minus signs cancel, so the power is positive.' },
          { tex: 'K = e^{\\hl{4.04}} \\approx \\hl{57}', say: 'Raise $e$ to that power with the exp key.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-settle',
    title: 'As the Reaction Settles',
    briefing: {
      speaker: 'Vess',
      body: '$\\Delta G^\\circ$ belongs to the reaction and has one value at each temperature. $\\Delta G$, without the circle, belongs to the mixture in the vessel right now.',
      parts: [
        { title: 'Two Symbols', body: '$\\Delta G^\\circ$ compares pure reactant with pure product, so it is one fixed number at each temperature. $\\Delta G$ describes the mixture in the vessel at this moment, so it can change as the reaction runs.' },
        { title: 'Two Starts', body: 'One vessel starts with almost all reactant and the other with almost all product. Predict both values at equilibrium first, then run both vessels.' }
      ]
    },
    prompt: 'At equilibrium, what are $\\Delta G$ and $\\Delta G^\\circ$ for this reaction?',
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 146, h: 90 }, recorder: { at: { x: 143, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: [['neg', '−4.0 kJ/mol'], ['zero', '0 kJ/mol'], ['pos', '+4.0 kJ/mol']].map(([id, w], i) => tag(id, w, { x: 20 + i * 30, y: 81 })),
      fixtures: [traceFixture('g', { x: 53, y: 35 }, {
        title: 'Free energy as the vessel settles', dialLabel: 'Start with', runLabel: 'Run', w: 102, h: 66,
        x: { min: 0, max: 8, step: 2, label: 'Time (min)' }, y: { min: -16, max: 16, step: 8, label: 'ΔG of the mixture (kJ/mol)' },
        lines: [{ y: SETTLE.dG0, tag: 'ΔG° of the reaction', below: true }],
        runs: [{ name: 'Reactant', tag: 'From reactant', at: [0.5, -12], pts: sample(settleG(0.02), 0, 8, 80) }, { name: 'Product', tag: 'From product', at: [0.5, 11], pts: sample(settleG(0.998), 0, 8, 80) }],
        gate: { slots: ['now', 'std'] }, gateMsg: 'Predict both values first, then run the vessels.'
      })],
      zones: { slots: [{ id: 'now', label: 'ΔG at equilibrium', at: { x: 126, y: 14 }, size: { w: 30, h: 13 } }, { id: 'std', label: 'ΔG° at equilibrium', at: { x: 126, y: 40 }, size: { w: 30, h: 13 } }] }
    }),
    hints: [
      'Run both vessels and follow each curve to where it levels off.',
      'Compare the curves with the dashed line: which of the two moves?',
      'At equilibrium the mixture has no net change left to make in either direction.'
    ],
    check(state) {
      const t = state.table; const at = z => Object.values(t.pieces).find(p => p.zone === `slot:${z}`)?.id;
      if (!at('now') || !at('std')) return { ok: false, notYet: true, msg: 'Fill in both values.' };
      if (!traceRead(t, 'g').all) return { ok: false, notYet: true, msg: 'Run both vessels to test your prediction.' };
      if (at('now') !== 'zero') return { ok: false, msg: 'Both curves level off, and neither one levels off at the $\\Delta G$ you chose.' };
      if (at('std') !== 'neg') return { ok: false, msg: 'The dashed line stayed where it was the whole time, and it is not at the $\\Delta G^\\circ$ you chose.' };
      return { ok: true };
    },
    reward: {
      log: '$\\Delta G$ reached zero from both sides, while $\\Delta G^\\circ$ stayed at $-4.0$ kJ/mol.',
      title: 'Zero at Equilibrium',
      body: 'From either start, $\\Delta G$ moved to zero, and there the reaction had no net change left to make. $\\Delta G^\\circ$ never moved, because it depends only on the reaction and the temperature.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's4-salts',
    title: 'Salts in Water',
    briefing: {
      speaker: 'Vess',
      body: 'Bench 7 measured salts like $\\ce{AgCl}$ and $\\ce{BaSO4}$ that barely dissolve. Dissolving obeys $\\Delta G = \\Delta H - T\\Delta S$ too, so compare the heat bar and entropy bar for all three salts.',
      parts: [
        {
          title: 'Connecting Back to Bench 7',
          see: 'spontaneous-bars',
          body: 'Dissolving a salt in water also follows $\\Delta G^\\circ = \\Delta H - T\\Delta S$. A salt dissolves readily when its $\\Delta G^\\circ$ is negative.'
        },
        {
          title: 'Heat vs. Entropy',
          body: 'All three salts absorb heat ($\\Delta H > 0$) when dissolving. Compare each salt\'s $\\Delta H$ bar and $T\\Delta S$ bar to find which one gives a negative $\\Delta G$.'
        }
      ]
    },
    prompt: `Which salt has a negative $\\Delta G$ ($\\Delta H - T\\Delta S$) when dissolving at ${T_BENCH} K?`,
    widget,
    table: pansTable({
      fixtures: [
        ...SALT_ORDER.map((id, i) => pickable(pullsFixture(`s${i + 1}`, [{ x: 31, y: 19 }, { x: 93, y: 19 }, { x: 31, y: 56 }][i], { title: `Salt ${i + 1}: ${DISSOLVE[id].name}`, change: { dH: DISSOLVE[id].dH, dS: DISSOLVE[id].dS }, range: SALT_RANGE, w: 58, h: 34 }), i + 1)),
        choiceFixture('pick', 'Negative $\\Delta G$ ($\\Delta H - T\\Delta S$)', { x: 93, y: 56 }, { options: ['Salt 1', 'Salt 2', 'Salt 3', ' '], start: 4, w: 58 })
      ]
    }, { w: 124, h: 75 }),
    hints: [
      'Look at the $\\Delta H$ and $T\\Delta S$ bars on each of the three salt panels.',
      'Use $\\Delta G = \\Delta H - T\\Delta S$ to check which salt gives a negative result.',
      'Find the salt whose $T\\Delta S$ bar is larger than its $\\Delta H$ bar.'
    ],
    check(state) {
      const v = dialValue(state.table, 'pick');
      if (v === 4) return { ok: false, notYet: true, msg: 'Tap a salt to choose it.' };
      if (v === SALT_ANSWER) return { ok: true };
      const s = pulls({ ...DISSOLVE[SALT_ORDER[v - 1]], T: T_BENCH });
      return { ok: false, msg: `Salt ${v} has $\\Delta H = ${fmt1(s.dH)}\\text{ kJ/mol}$ and $T\\Delta S = ${fmt1(s.TdS)}\\text{ kJ/mol}$, so $\\Delta H - T\\Delta S$ is positive.` };
    },
    get reward() {
      const g = id => pulls({ ...DISSOLVE[id], T: T_BENCH });
      return {
        log: 'Salt 2 had a negative $\\Delta G$ because $T\\Delta S$ outweighed $\\Delta H$.',
        title: 'Dissolving Is a $\\Delta G$ Question',
        body: `Sodium chloride (Salt 2) absorbs heat, yet its larger $T\\Delta S$ gives $\\Delta G = ${fmt1(g('nacl').dG)}\\text{ kJ/mol}$ so it dissolves. The other two have large positive $\\Delta G$ and barely dissolve.`
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's5-cold',
    title: 'A Cold Pack',
    choice: { slot: 'why', options: ['cw2', 'cw1', 'cw3'] },
    briefing: {
      speaker: 'Vess',
      body: 'Stage 5 showed a salt can dissolve even when it absorbs heat ($\\Delta H > 0$). Press "Run" to dissolve ammonium chloride (used in instant cold packs) and watch both the thermometer and the energy bars.'
    },
    prompt: 'Why does this salt dissolve even though it cools the water?',
    widget,
    table: pansTable({
      pieces: [
        note('cw2', 'Dissolving only happens when it releases heat', { x: 24, y: 63 }),
        note('cw1', '$T\\Delta S$ is larger than the heat absorbed ($\\Delta H$)', { x: 71, y: 63 }),
        note('cw3', 'The salt dissolved without absorbing any heat', { x: 118, y: 63 })
      ],
      fixtures: [
        pullsFixture('cup', { x: 46, y: 25 }, { title: 'Salt in water', change: { dH: DISSOLVE.nh4cl.dH, dS: DISSOLVE.nh4cl.dS }, range: SALT_RANGE, water: PACK, w: 88, h: 42 })
      ],
      zones: { slots: [{ id: 'why', label: 'What the beaker shows', at: { x: 116, y: 25 }, size: { w: 44, h: 16 } }] }
    }, { w: 142, h: 76 }),
    hints: [
      'Look at the thermometer, the salt on the bottom, and the $\\Delta H$ and $T\\Delta S$ bars after pressing "Run".',
      'Compare the $\\Delta H$ and $T\\Delta S$ bars with the thermometer drop and the remaining salt.',
      'A salt dissolves when $\\Delta G = \\Delta H - T\\Delta S$ is negative, even if $\\Delta H$ is positive.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'why');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'cw1') return { ok: true };
      const fall = `The water cooled from ${PACK_READ.T0.toFixed(1)} °C to ${PACK_READ.T1.toFixed(1)} °C`;
      if (c.id === 'cw2') return { ok: false, msg: `${fall}, yet all the salt dissolved (${PACK_READ.left.toFixed(2)} mol left).` };
      return { ok: false, msg: `The $\\Delta H$ bar is ${fmt1(NH4.dH)} kJ/mol and ${fall.charAt(0).toLowerCase()}${fall.slice(1)}, so it did absorb heat.` };
    },
    get reward() {
      return {
        log: 'The salt dissolved while its water cooled.',
        title: 'Entropy Can Win',
        body: `The salt absorbed ${NH4.dH.toFixed(1)} kJ/mol (cooling the water), but the entropy gain ($T\\Delta S = ${NH4.TdS.toFixed(1)}\\text{ kJ/mol}$) was larger, making $\\Delta G$ negative.`
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's6-couple',
    title: 'Two Reactions Together',
    briefing: {
      speaker: 'Vess',
      body: 'In Bench 4, adding two reactions multiplied their $K$ values; because $K = e^{-\\Delta G^\\circ / RT}$, multiplying $K$ values adds their $\\Delta G^\\circ$ values. Drag two cards onto the stack to match the target reaction.',
      parts: [
        {
          title: 'From Bench 4 to $\\Delta G^\\circ$',
          body: 'Bench 4 showed that when two reactions add, their $K$ values multiply ($K_1 \\times K_2$). Because $K = e^{-\\Delta G^\\circ / RT}$, multiplying exponentials adds their exponents, so their $\\Delta G^\\circ$ values add.'
        },
        {
          title: 'ATP in Living Cells',
          body: 'Cells pair reactions that have positive $\\Delta G^\\circ$ with ATP breakdown ($\\Delta G^\\circ = -30.5\\text{ kJ/mol}$, where ATP/ADP are energy carriers and $\\text{P}_i$ is phosphate). Drag two cards onto the stack to cancel shared substances.'
        }
      ]
    },
    prompt: 'Which two reactions add up to $\\text{glucose} + \\text{ATP} \\to \\text{glucose-6-phosphate} + \\text{ADP}$?',
    widget,
    table: pansTable({
      pieces: [
        eqn('g6p', { x: 26, y: 11 }, COUPLE.g6p.lhs, COUPLE.g6p.rhs, COUPLE.g6p.dG, { symbol: 'ΔG°' }),
        eqn('pcr', { x: 26, y: 25 }, COUPLE.pcr.lhs, COUPLE.pcr.rhs, COUPLE.pcr.dG, { symbol: 'ΔG°' }),
        eqn('atp', { x: 26, y: 39 }, COUPLE.atp.lhs, COUPLE.atp.rhs, COUPLE.atp.dG, { symbol: 'ΔG°' })
      ],
      fixtures: [
        stackFixture('wanted', { x: 123, y: 39 }, { tray: 'stack', target: { lhs: [[1, 'glucose'], [1, 'ATP']], rhs: [[1, 'glucose-6-phosphate'], [1, 'ADP']] }, w: 48, h: 56, symbol: 'ΔG°', ladder: { lo: -35, hi: 20 } }),
        plaqueFixture('ph', 'Given', { x: 26, y: 60 }, ['$\\Delta G^\\circ$ at pH 7 and 298 K', '$\\text{P}_i$ is phosphate'], { w: 46 })
      ],
      zones: { trays: [{ id: 'stack', label: 'The stack', at: { x: 74, y: 39 }, size: { w: 46, h: 56 }, cell: 45, cellH: 13 }] }
    }, { w: 148, h: 82 }),
    hints: [
      'Look at the substances on each reaction card and the target equation on the right.',
      'Pick two cards whose shared substances (like $\\text{P}_i$ and $\\ce{H2O}$) sit on opposite sides so they cancel.',
      'Check that the leftover substances match $\\text{glucose} + \\text{ATP} \\to \\text{glucose-6-phosphate} + \\text{ADP}$.'
    ],
    check(state) {
      const t = state.table;
      const r = stackRead(t, 'wanted');
      if (r.empty) return { ok: false, notYet: true, msg: 'Place two cards in the stack tray first.' };
      if (!r.matches) return { ok: false, msg: 'Those cards do not sum to the target reaction, so pick two cards whose shared substances ($\\text{P}_i$, $\\ce{H2O}$) sit on opposite sides to cancel.' };
      return { ok: true };
    },
    get reward() {
      const pair = coupledPair(COUPLE.atp.dG, COUPLE.g6p.dG);
      return {
        log: 'Pairing the two reactions made a net $\\Delta G^\\circ$ below zero.',
        title: 'Coupled Reactions',
        body: `Making glucose-6-phosphate alone has $\\Delta G^\\circ = ${fmt1(COUPLE.g6p.dG)}\\text{ kJ/mol}$. Pairing it with ATP breakdown (${fmt1(COUPLE.atp.dG)} kJ/mol) gives ${fmt1(pair.dG)} kJ/mol, driving the coupled reaction forward.`
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's7-sealed',
    title: 'Three Reactions',
    briefing: {
      speaker: 'Vess',
      body: 'Combine Stages 1 to 4: work out $\\Delta G^\\circ = \\Delta H - T\\Delta S$ from each panel\'s bars to decide which reaction holds the most product at equilibrium.'
    },
    prompt: `Which reaction reaches equilibrium with the most product at ${T_BENCH} K?`,
    widget,
    table: pansTable({
      fixtures: [
        ...REACTIONS8.map((c, i) => pickable(pullsFixture(`x${i + 1}`, [{ x: 31, y: 19 }, { x: 93, y: 19 }, { x: 31, y: 56 }][i], { title: `Reaction ${i + 1}`, change: c, range: [-50, 70], w: 58, h: 34 }), i + 1)),
        choiceFixture('pick', 'Most product', { x: 93, y: 56 }, { options: ['Reaction 1', 'Reaction 2', 'Reaction 3', ' '], start: 4, w: 58 })
      ]
    }, { w: 124, h: 75 }),
    hints: [
      'Look at both the $\\Delta H$ and $T\\Delta S$ bars on each of the three reactions.',
      'Compare both bars together ($\\Delta H - T\\Delta S$), not $\\Delta H$ alone.',
      'The reaction with the most negative $\\Delta G^\\circ = \\Delta H - T\\Delta S$ makes the most product.'
    ],
    check(state) {
      const v = dialValue(state.table, 'pick');
      if (v === 4) return { ok: false, notYet: true, msg: 'Tap a reaction to choose it.' };
      if (v === ANSWER8) return { ok: true };
      const a = pulls({ ...REACTIONS8[v - 1], T: T_BENCH });
      return { ok: false, msg: `Reaction ${v} has $\\Delta G = \\Delta H - T\\Delta S = ${fmt1(a.dG)}\\text{ kJ/mol}$; find the reaction with an even more negative $\\Delta G$.` };
    },
    reward: {
      log: 'The lowest $\\Delta G$ reached equilibrium with the most product.',
      title: 'Free Energy Decides',
      body: 'The reaction with the most negative $\\Delta H - T\\Delta S$ has the largest $K$, even though it absorbs heat. $\\Delta G^\\circ$ sets where equilibrium lands, not how fast.',
      math: {
        find: '$\\Delta G^\\circ = \\Delta H - T\\Delta S$ for each reaction at 298 K',
        key: [['\\Delta G^\\circ', 'standard free energy change, in kJ/mol']],
        steps: [
          { tex: '\\text{Reaction 1}: \\quad -35.0 - (-26.8) = -8.2\\text{ kJ/mol}', say: 'Slightly negative, so product is favored.' },
          { tex: '\\text{Reaction 2}: \\quad \\hl{+40.0} - (\\hl{+59.6}) = \\hl{-19.6\\text{ kJ/mol}}', say: 'Most negative $\\Delta G^\\circ$, so it has the largest $K$ and most product.' },
          { tex: '\\text{Reaction 3}: \\quad \\hl{-30.0} - (\\hl{-35.8}) = \\hl{+5.8\\text{ kJ/mol}}', say: 'Positive $\\Delta G^\\circ$, so reactants are favored.' }
        ]
      }
    }
  }
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'Free Energy and $K$',
  body: '$\\Delta G^\\circ$ sets $K$, so the more negative it is, the more product a vessel holds at equilibrium.'
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const run = fid => ({ run: fid });
const typed = (entry, value) => ({ type: { entry, value } });
const stack = (...ids) => ids.map(id => put(id, 'tray:stack'));
const runAll = (...ids) => ids.map(run);

const bothRuns = [1, 2].flatMap(v => [{ setDial: { fixture: 'g', dial: 'pick', value: v } }, { run: 'g' }]);

export const SOLUTIONS = [
  [put('little', 'slot:guess')],
  [...runAll('p1', 'p2', 'p3'), put('tm3', 'slot:s1'), put('t8', 'slot:s2'), put('t2', 'slot:s3')],
  [...runAll('a', 'b'), typed('k', '56.6')],
  [{ place: { piece: 'zero', to: 'slot:now' } }, { place: { piece: 'neg', to: 'slot:std' } }, ...bothRuns],
  [dial('pick', 'value', SALT_ANSWER)],
  [run('cup'), put('cw1', 'slot:why')],
  [...stack('atp', 'g6p')],
  [dial('pick', 'value', ANSWER8)]
];

export const MISSES = [
  [],
  [...runAll('p1', 'p2', 'p3'), put('t8', 'slot:s1'), put('tm3', 'slot:s2'), put('t2', 'slot:s3')],
  [...runAll('a', 'b'), typed('k', '1')],
  [{ place: { piece: 'neg', to: 'slot:now' } }, { place: { piece: 'zero', to: 'slot:std' } }, ...bothRuns],
  [dial('pick', 'value', 1)],
  [run('cup'), put('cw2', 'slot:why')],
  [...stack('pcr', 'g6p')],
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

/** For `tools/lib/teeter-q8-checks.mjs`. */
export const CHECKS = { K_TYPED, DG_TYPED, PACK_READ, SALT_ANSWER, ANSWER8, REACTIONS8 };
