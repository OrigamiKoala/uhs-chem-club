/**
 * Unit 8 · Bench 8 — Free Energy and K (q8-free)
 *
 * Teeter's plotting hut, on the pans kit (`table/kits/pans.js`, the favourability plotter in `pans-free.js`). A settling vessel draws a
 * reaction as bars: faint at the start, solid where it settles. Seven stages and ONE click: the belief that a positive ΔG° means a
 * reaction never happens. ΔG° and its sign are Ember Reach's (`unit05/q7-gibbs`); K is the bench before.
 *
 *   1  PREDICT: what does a vessel of a reaction with ΔG° = +8 kJ/mol hold once it reaches equilibrium?
 *   2  TEST: three vessels, three ΔG° cards                   -> sign of ΔG° against K above or below 1, and the order
 *   3  TYPED: K for ΔG° = −10 kJ/mol at 298 K                 -> ΔG° = −RT ln K
 *   4  three salts, ΔH and TΔS of each                        -> dissolving is a ΔG question
 *   5  a cold pack in a beaker                                -> a change can cool its water and still run (entropy wins)
 *   6  cards on a stack: ATP with glucose + Pi                -> coupled reactions (ΔG° values add)
 *   7  three reactions, sealed                                -> the lowest ΔG reaches equilibrium with the most product
 *
 * THE WRONG MODEL IS ON THE TABLE. Card 1 of the prediction says no product forms. The vessel with ΔG° = +8 kJ/mol reaches equilibrium holding some.
 *
 * SIMPLIFICATIONS, stated on the bench or in a reward: ΔH° and ΔS° are held constant; K is dimensionless
 * (amounts in mol/L or bar over their standard values); the ATP values are for the biochemical standard state at pH 7; spontaneous
 * says nothing about speed. ΔG = ΔG° + RT ln Q is beyond the exam's equation list and is not a stage here.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  pansTable, note, tag, plaqueFixture, stackFixture, stackRead, stackGap, eqn, pieceIn, dialValue
} from '../../table/kits/pans.js';
import { kbarsFixture, pullsFixture } from '../../table/kits/pans-free.js';
import { MODEL_PAN, DISSOLVE, pulls, coldPack, COUPLE, coupledPair, settledAt, T_BENCH } from '../../engine/eqdata-free.js';
import { kFromDeltaG } from '../../engine/eqdata.js';

import { clipFixture } from '../../table/kits/pans-clips.js';
import { choiceFixture, pickable } from '../../table/kits/pans-choice.js';
import { hillFixture } from '../../table/kits/pans-hill.js';
export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\bcoupled reaction\b/i, introducedAt: 6 }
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
/** The hill under stage 2 is of a reaction none of the cards names, so it shows why without matching a card. */
const HILL_DG = -6;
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

// Stage 4 and 5: salts dissolving, 1 mol to aqueous ions at 298 K.
const SALT_ORDER = ['agcl', 'nacl', 'baso4'];
const SALT_RANGE = [-40, 70];
const SALT_ANSWER = SALT_ORDER.indexOf('nacl') + 1;
const PACK = { waterG: 500, T0: 25, mol: 1 };
const PACK_READ = coldPack(DISSOLVE.nh4cl, PACK);
const NH4 = pulls({ ...DISSOLVE.nh4cl, T: T_BENCH });

// Stage 7: three reactions at 298 K, ΔH in kJ/mol and ΔS in J/(mol·K).
const REACTIONS8 = [{ dH: -35, dS: -90 }, { dH: 40, dS: 200 }, { dH: -30, dS: -120 }];
const ANSWER8 = 2;

/* ------------------------------------------------------------------
   THE SEVEN STAGES
   ------------------------------------------------------------------ */

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'A Positive $\\Delta G^\\circ$',
    choice: { slot: 'guess', options: ['none', 'little', 'even', 'most'] },
    // A PREDICT STAGE: the vessels are not on the table. The guess is made here and comes back with the test.
    predict: true,
    briefing: {
      speaker: 'Vess',
      body: 'Free energy change ($\\Delta G^\\circ = \\Delta H - T\\Delta S$) balances heat change ($\\Delta H$) against entropy ($T\\Delta S$).'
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
      'Look at the two-well animation and notice what negative vs positive $\\Delta G^\\circ$ means.',
      'Think about what a positive $\\Delta G^\\circ$ means for how much product forms.',
      'Pick the prediction that best matches what you expect once the vessel reaches equilibrium.'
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
      'More negative $\\Delta G^\\circ$ produces more product; more positive $\\Delta G^\\circ$ leaves more reactant.'
    ],
    check(state) {
      const t = state.table;
      const laid = PANS2.map((p, i) => pieceIn(t, `s${i + 1}`));
      if (laid.some(c => !c)) return { ok: false, notYet: true, msg: 'Place a $\\Delta G^\\circ$ card under each vessel.' };
      const bad = PANS2.findIndex((p, i) => laid[i].id !== CARD_OF[p.id]);
      if (bad < 0) return { ok: true };
      const r = read2(PANS2[bad].dG);
      return { ok: false, msg: `Vessel ${bad + 1} reaches equilibrium with ${amt(r.amounts.B)} mol/L product and ${amt(r.amounts.A)} mol/L reactant: check whether ${CARD_LABEL[laid[bad].id]} matches that ratio.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const r8 = read2(DG_PREDICT);
      const verdict = !g || !GUESS[g] ? '' : g === 'little' ? `Your prediction matched: the +${DG_PREDICT} vessel held ${amt(r8.amounts.B)} mol/L product. ` : g === 'none' ? `You predicted no product, yet the +${DG_PREDICT} vessel still made ${amt(r8.amounts.B)} mol/L. ` : `The +${DG_PREDICT} vessel made ${amt(r8.amounts.B)} mol/L product, unlike your prediction. `;
      return {
        log: 'The lower the $\\Delta G^\\circ$, the more product the vessel held.',
        title: '$\\Delta G^\\circ$ Sets $K$',
        body: `${verdict}More negative $\\Delta G^\\circ$ means more product. Positive $\\Delta G^\\circ$ favors reactant, but still makes some product.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-typed-k',
    title: '$K$ From $\\Delta G^\\circ$',
    briefing: {
      speaker: 'Vess',
      body: '$\\Delta G^\\circ$ and $K$ are linked by $K = e^{-\\Delta G^\\circ / RT}$ (written $\\exp(-\\Delta G^\\circ / RT)$, where $\\exp(x)$ means $e^x$). Use $\\exp(x)$ on the calculator with $R = 8.314\\text{ J/(mol}\\cdot\\text{K)}$ and $\\Delta G^\\circ$ in J/mol.',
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
      if (Math.abs(v - 7.5) <= 0.4) return { ok: false, msg: '7.5 is $K$ for the $-5.0\\text{ kJ/mol}$ example; this reaction has $\\Delta G^\\circ = -10.0\\text{ kJ/mol}$.' };
      const ks = K_PANS.map(d => settledAt(MODEL_PAN, d, T_BENCH).K);
      const reads = `Vessel A (${fmt1(K_PANS[0])} kJ/mol) gives $K = ${sigK(ks[0])}$ and Vessel B (${fmt1(K_PANS[1])} kJ/mol) gives $K = ${sigK(ks[1])}$.`;
      if (Math.abs(Math.log(v)) < 0.05) return { ok: false, msg: `$K \\approx 1$ means roughly equal reactant and product, whereas both vessels on the bench hold far more product than reactant.` };
      if (v < 1) return { ok: false, msg: `$K < 1$ means mostly reactant, whereas both vessels on the bench hold more product than reactant.` };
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
    id: 's4-salts',
    title: 'Salts in Water',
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
        body: `Sodium chloride (Salt 2) absorbs heat, but its $T\\Delta S$ is larger, giving $\\Delta G = ${fmt1(g('nacl').dG)}\\text{ kJ/mol}$ so it dissolves. The other two have large positive $\\Delta G$ and barely dissolve.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-cold',
    title: 'A Cold Pack',
    choice: { slot: 'why', options: ['cw2', 'cw1', 'cw3'] },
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
      'Look at the thermometer, the salt on the bottom, and the $\\Delta H$ and $T\\Delta S$ bars after running.',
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

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-couple',
    title: 'Two Reactions Together',
    briefing: 'Cells pair uphill reactions with ATP splitting (ATP and ADP are cell energy carriers; $\\text{P}_i$ is phosphate; $\\Delta G^\\circ = -30.5\\text{ kJ/mol}$).',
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
      if (!r.matches) return { ok: false, msg: 'Those cards do not sum to the target reaction: pick two cards whose shared substances ($\\text{P}_i$, $\\ce{H2O}$) sit on opposite sides to cancel.' };
      return { ok: true };
    },
    get reward() {
      const pair = coupledPair(COUPLE.atp.dG, COUPLE.g6p.dG);
      return {
        log: 'Pairing the two reactions made a net $\\Delta G^\\circ$ below zero.',
        title: 'Coupled Reactions',
        body: `Making glucose-6-phosphate alone has a positive $\\Delta G^\\circ$ (${fmt1(COUPLE.g6p.dG)} kJ/mol), so it will not proceed on its own. Pairing it with ATP breakdown (${fmt1(COUPLE.atp.dG)} kJ/mol) gives a negative total (${fmt1(pair.dG)} kJ/mol), driving the coupled reaction forward.`
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-sealed',
    title: 'Three Reactions',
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
      body: 'The reaction with the most negative $\\Delta H - T\\Delta S$ has the largest $K$, even though it absorbs heat. $\\Delta G^\\circ$ sets where equilibrium lands, not how fast.'
    }
  }
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'Free Energy and $K$',
  body: '$\\Delta G^\\circ$ sets $K$: the lower it is, the more product a vessel holds when it reaches equilibrium.'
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

export const SOLUTIONS = [
  [put('little', 'slot:guess')],
  [...runAll('p1', 'p2', 'p3'), put('tm3', 'slot:s1'), put('t8', 'slot:s2'), put('t2', 'slot:s3')],
  [...runAll('a', 'b'), typed('k', '56.6')],
  [dial('pick', 'value', SALT_ANSWER)],
  [run('cup'), put('cw1', 'slot:why')],
  [...stack('atp', 'g6p')],
  [dial('pick', 'value', ANSWER8)]
];

export const MISSES = [
  [],
  [...runAll('p1', 'p2', 'p3'), put('t8', 'slot:s1'), put('tm3', 'slot:s2'), put('t2', 'slot:s3')],
  [...runAll('a', 'b'), typed('k', '1')],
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
