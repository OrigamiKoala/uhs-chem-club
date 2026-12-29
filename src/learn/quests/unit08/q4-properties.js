/**
 * Unit 8 · Bench 4 — Combining K (q4-properties)
 *
 * Teeter's K-rule bench, on the pans kit (`table/kits/pans.js`, `pans-ratio.js`, `pans-cards.js`). Four stages on real reactions:
 *
 *   1  The Same Vessel, Written Backwards (N₂O₄ ⇌ 2 NO₂ vs 2 NO₂ ⇌ N₂O₄ on the ratio board) -> 1/K
 *   2  PREDICT: what happens to K when every coefficient in H₂ + I₂ ⇌ 2 HI is doubled?
 *   3  Every Coefficient Doubled (observe K=4 and K=10 on K reader, answer SO₂/O₂ doubled)   -> K²
 *   4  Two Reactions in a Row (ratio board splits overall K into K₁ × K₂, answer water-gas)  -> K₁ × K₂
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { pansTable, plaqueFixture, note, pieceIn } from '../../table/kits/pans.js';
import { vesselFixture, rigParts, tile, rigRead } from '../../table/kits/pans-ratio.js';
import { rxnCard, kTile, checkFixture, checkLog, fmtRxn } from '../../table/kits/pans-cards.js';
import { Q4, fmtK, kScale, kAdd, netOfCards } from '../../engine/eqdata.js';
import { clipFixture } from '../../table/kits/pans-clips.js';

export const meta = { stageCount: 4 };

export const VOCABULARY = [];

export const BUILDS_ON = ['unit08/q2-k'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit08/q4-properties';
const GUESS = {
  doubles: '$K$ doubles',
  same: '$K$ stays the same',
  squares: '$K$ is squared ($K \\times K$)',
  halves: '$K$ is halved'
};
const TALL = { h: 74 };

/* ------------------------------------------------------------------ the numbers */

const RXN_K4 = { lhs: [[1, 'N₂'], [1, 'O₂']], rhs: [[2, 'NO']], K: 4.0 };
const RXN_K10 = { lhs: [[1, 'CO'], [1, 'Cl₂']], rhs: [[1, 'COCl₂']], K: 10.0 };
const MIX_DOUBLE = { 'N₂': 1.0, 'O₂': 1.0, 'NO': 2.0, 'CO': 1.0, 'Cl₂': 1.0, 'COCl₂': 10.0 };

const T1 = { right: '6.70', a: '0.300', b: '0.850', c: '0.0225' };
const T3 = { right: fmtK(kScale(Q4.so3.K, 2)), a: fmtK(2 * Q4.so3.K), b: fmtK(Q4.so3.K), c: fmtK(Q4.so3.K / 2) };
const K4 = kAdd(Q4.wg1.K, Q4.wg2.K);
const T4 = { right: fmtK(K4), a: fmtK(Q4.wg1.K + Q4.wg2.K), b: fmtK(Q4.wg1.K / Q4.wg2.K), c: fmtK(Q4.wg1.K - Q4.wg2.K) };

/* ------------------------------------------------------------------ layout */

const CARD_X = 27;
const TILE_AT = [{ x: 16, y: 74 }, { x: 35, y: 74 }, { x: 54, y: 74 }, { x: 73, y: 74 }];
const tiles = (labels) => labels.map((l, i) => kTile(`t${i + 1}`, l, TILE_AT[i]));
const CHK_TRAY = { id: 'chk', label: 'On the K analyzer', at: { x: 96, y: 14 }, size: { w: 66, h: 14 }, cell: 50, cellH: 13 };
const answerSlot = (label, at = { x: 122, y: 14 }) => ({ id: 'ans', label, at, size: { w: 34, h: 11 } });
const checkAt = (mix, order, y = 46, h = 40) => checkFixture('check', { x: 96, y }, { tray: 'chk', mix, order, w: 72, h, title: 'K analyzer' });

const readOf = (t, eq) => checkLog(t, 'check').find(e => e.eq === eq)?.k ?? null;

function tileCheck(state, want, why) {
  const t = state.table;
  const tile = pieceIn(t, 'ans');
  if (!tile) return { ok: false, notYet: true, msg: 'Choose an answer.' };
  if (tile.label === want) return { ok: true };
  return { ok: false, msg: why(t, tile) };
}

const eqOf = (card, o = {}) => fmtRxn(netSidesOf(card, o));
function netSidesOf(card, { flipped = false, scale = 1 } = {}) {
  const net = netOfCards([{ ...card, flipped, scale }]);
  const lhs = Object.entries(net).filter(([, n]) => n < 0).map(([s, n]) => [-n, s]);
  const rhs = Object.entries(net).filter(([, n]) => n > 0).map(([s, n]) => [n, s]);
  return { lhs, rhs };
}

const guessLine = () => { const g = recall(QUEST_KEY); return g && GUESS[g] ? g : null; };

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const rig = rigParts('rig', { x: 52, y: 60 }, { vsl: 'pans', top: 2, bottom: 2, w: 100 });
    return {
      id: 's1-reverse',
      title: 'The Same Vessel, Written Backwards',
      choice: { slot: 'ans', options: ['t1', 't2', 't3', 't4'] },
      briefing: {
        speaker: 'Vess',
        see: 'k-invert',
        body: 'The vessel shows $K = 0.15$ for $\\ce{N2O4 <=> 2 NO2}$. Use the ratio board to find $K$ for the same reaction written backwards.'
      },
      prompt: 'What is $K$ for $\\ce{2 NO2 <=> N2O4}$ in this same vessel at equilibrium?',
      widget,
      table: pansTable({
        pieces: [
          tile('t-NO21', 'n2o4_rev', 'NO2', 1, { x: 113, y: 31 }),
          tile('t-NO22', 'n2o4_rev', 'NO2', 2, { x: 131, y: 31 }),
          tile('t-N2O41', 'n2o4_rev', 'N2O4', 1, { x: 113, y: 45 }),
          ...[T1.a, T1.right, T1.b, T1.c].map((l, i) => kTile(`t${i + 1}`, l, [{ x: 113, y: 59 }, { x: 131, y: 59 }, { x: 113, y: 73 }, { x: 131, y: 73 }][i]))
        ],
        fixtures: [
          vesselFixture('pans', { x: 52, y: 21 }, { system: 'n2o4_rev', pans: [{ start: { N2O4: 0.3 } }], settled: true, showEq: true, showK: true, w: 100, titles: ['Equilibrium (298 K)'] }),
          rig.fixture
        ],
        zones: { slots: [...rig.slots, answerSlot('$K$ of $\\ce{2 NO2 <=> N2O4}$')] }
      }, { w: 142, h: 82 }),
      hints: [
        'Look at the vessel at equilibrium ($K = 0.15$ for $\\ce{N2O4 <=> 2 NO2}$) and the ratio board below it.',
        'In $\\ce{2 NO2 <=> N2O4}$, $\\ce{N2O4}$ is the product (top) and $\\ce{NO2}$ is the reactant (bottom).',
        'Compare $\\frac{[\\ce{N2O4}]}{[\\ce{NO2}]^2}$ on the board with the printed $K = 0.15$ for the reverse direction.'
      ],
      check(state) {
        return tileCheck(state, T1.right, t => {
          const r = rigRead(t, 'rig');
          return r.laid
            ? `The ratio board reads ${fmtK(r.readings[0])} for that layout; put $[\\ce{N2O4}]$ on top and $[\\ce{NO2}]^2$ on the bottom for $\\ce{2 NO2 <=> N2O4}$.`
            : 'Place $[\\ce{N2O4}]$ and $[\\ce{NO2}]^2$ on the ratio board first to read the reversed $K$.';
        });
      },
      reward: {
        log: 'The reversed reaction had $K = \\frac{1}{0.15} = 6.7$.',
        title: '$K$ of the Reverse Reaction',
        body: 'The vessel did not change: only the fraction flipped upside down, so the reversed $K$ is $\\frac{1}{0.15} = 6.7$.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'Doubling a Reaction',
    choice: { slot: 'guess', options: ['doubles', 'same', 'squares', 'halves'] },
    predict: true,
    prompt: 'Predict: What happens to $K$ when every coefficient in $\\ce{H2 + I2 <=> 2 HI}$ is doubled?',
    widget,
    table: pansTable({
      pieces: [note('doubles', GUESS.doubles, { x: 24, y: 10 }), note('same', GUESS.same, { x: 70, y: 10 }), note('squares', GUESS.squares, { x: 24, y: 27 }), note('halves', GUESS.halves, { x: 70, y: 27 })],
      fixtures: [clipFixture('clip', { x: 71, y: 58 }, 'react', { title: 'A vessel at equilibrium', from: 110, kf: 0.1, kr: 0.05, seed: 6, span: 36, w: 92, h: 40 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 118, y: 18 }, size: { w: 44, h: 16 } }] }
    }, { w: 142, h: 80 }),
    hints: [
      'Look at the equation $\\ce{H2 + I2 <=> 2 HI}$ and imagine doubling every coefficient.',
      'Think about how doubling every coefficient changes the exponents in $K$.',
      'Choose the prediction that best matches what happens to $K$.'
    ],
    check(state) {
      if (!pieceIn(state.table, 'guess')) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = pieceIn(state.table, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction locked in.',
      title: 'Prediction',
      body: 'Next, the $K$ analyzer measures reactions with every coefficient doubled.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-double',
    title: 'Every Coefficient Doubled',
    choice: { slot: 'ans', options: ['t1', 't2', 't3', 't4'] },
    briefing: {
      speaker: 'Vess',
      see: 'k-double',
      body: 'Put a reaction on the $K$ analyzer, select it, and press "Double reaction" to double every coefficient. Compare $K$ before and after doubling.'
    },
    get prompt() {
      const g = guessLine();
      const q = 'What is $K$ for $\\ce{4 SO2 + 2 O2 <=> 4 SO3}$ if $K = 280$ for $\\ce{2 SO2 + O2 <=> 2 SO3}$?';
      return g ? `You predicted "${GUESS[g]}". ${q}` : q;
    },
    widget,
    table: pansTable({
      pieces: [
        rxnCard('p', { x: CARD_X, y: 14 }, RXN_K4),
        rxnCard('q', { x: CARD_X, y: 32 }, RXN_K10),
        ...tiles([T3.a, T3.b, T3.right, T3.c])
      ],
      fixtures: [checkAt(MIX_DOUBLE, ['N₂', 'O₂', 'NO'])],
      zones: { trays: [CHK_TRAY], slots: [answerSlot('$K$ of $\\ce{4 SO2 + 2 O2 <=> 4 SO3}$', { x: 114, y: 72 })] }
    }, { w: 140, h: 86 }),
    hints: [
      'Put a reaction on the $K$ analyzer, press "Read K", then press "Double reaction" and "Read K" again.',
      'Compare how $K = 4$ becomes $16$ and $K = 10$ becomes $100$ when doubled.',
      'Doubling every coefficient squares $K$, so apply that same rule to $K = 280$.'
    ],
    check(state) {
      return tileCheck(state, T3.right, t => {
        const eq = eqOf(RXN_K4, { scale: 2 });
        const k = readOf(t, eq);
        return k ? `Doubling $K = 4$ gave $K = ${k}$ ($4^2$); apply that same rule to $280$.` : 'Put a reaction on the $K$ analyzer, press "Double reaction", and press "Read K" first.';
      });
    },
    get reward() {
      const g = guessLine();
      const said = !g ? '' : g === 'squares' ? 'Your prediction matched. ' : g === 'doubles' ? 'You predicted $K$ would double, but $4$ became $16$ and $10$ became $100$. ' : 'Your prediction did not match. ';
      return {
        log: 'Doubling every coefficient squared $K$.',
        title: '$K$ to a Power',
        body: `${said}Doubling every coefficient doubles every exponent, which squares $K$: $280^2 = 78{,}400$.`
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const rig = rigParts('rig', { x: 52, y: 58 }, { vsl: 'pans', top: 2, bottom: 2, w: 100 });
    return {
      id: 's5-add',
      title: 'Two Reactions in a Row',
      choice: { slot: 'ans', options: ['t1', 't2', 't3', 't4'] },
      briefing: {
        speaker: 'Vess',
        body: 'The overall $K$ splits into two fractions, $K_1$ and $K_2$, where the shared substance cancels out. Test $K_1$, $K_2$, and the overall $K$ on the ratio board.'
      },
      prompt: 'If two steps have $K_1 = 2.50$ and $K_2 = 1.40$, what is $K$ for the combined reaction?',
      widget,
      table: pansTable({
        pieces: [
          tile('t-NO22', 'no_chain', 'NO2', 2, { x: 113, y: 31 }),
          tile('t-NO2', 'no_chain', 'NO', 2, { x: 131, y: 31 }),
          tile('t-N21', 'no_chain', 'N2', 1, { x: 113, y: 45 }),
          tile('t-O21', 'no_chain', 'O2', 1, { x: 131, y: 45 }),
          tile('t-O22', 'no_chain', 'O2', 2, { x: 113, y: 59 }),
          ...[T4.a, T4.c, T4.right, T4.b].map((l, i) => kTile(`t${i + 1}`, l, [{ x: 22, y: 80 }, { x: 46, y: 80 }, { x: 70, y: 80 }, { x: 94, y: 80 }][i]))
        ],
        fixtures: [
          vesselFixture('pans', { x: 52, y: 21 }, { system: 'no_chain', pans: [{ start: { N2: 1.0, O2: 1.0, NO: 2.0, NO2: 1.0 } }], settled: true, showEq: true, w: 100, titles: ['Step 1: K₁ = 4.00 · Step 2: K₂ = 0.250'] }),
          rig.fixture
        ],
        zones: { slots: [...rig.slots, answerSlot('$K$ of combined reaction')] }
      }, { w: 142, h: 88 }),
      hints: [
        'Build the overall ratio $\\frac{[\\ce{NO2}]^2}{[\\ce{N2}][\\ce{O2}]^2}$ on the ratio board and compare it to $K_1 = 4.00$ and $K_2 = 0.250$.',
        'Notice that $\\frac{[\\ce{NO}]^2}{[\\ce{N2}][\\ce{O2}]} \\times \\frac{[\\ce{NO2}]^2}{[\\ce{NO}]^2[\\ce{O2}]} = \\frac{[\\ce{NO2}]^2}{[\\ce{N2}][\\ce{O2}]^2}$ gives $4.00 \\times 0.250 = 1.00$.',
        'Multiply $K_1 = 2.50$ and $K_2 = 1.40$ to get the combined $K$.'
      ],
      check(state) {
        return tileCheck(state, T4.right, () => 'When two reactions add, their fractions multiply ($4.00 \\times 0.250 = 1.00$); combine $2.50$ and $1.40$ the same way.');
      },
      reward: {
        log: 'Two added reactions multiplied their $K$ values.',
        title: 'Adding Reactions',
        body: 'When two reactions add together, their $K$ values multiply: $K = K_1 \\times K_2 = 2.50 \\times 1.40 = 3.50$.'
      }
    };
  })()
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'Combining $K$',
  body: 'Flip a reaction and $K$ becomes $\\frac{1}{K}$; double it and $K$ is squared; add two reactions and their $K$ values multiply.'
};

const put = (piece, to) => ({ place: { piece, to } });
const scale = (piece, factor = 2) => ({ scale: { piece, factor } });

export const SOLUTIONS = [
  [put('t-N2O41', 'slot:rig.t1'), put('t-NO22', 'slot:rig.b1'), put('t2', 'slot:ans')],
  [put('squares', 'slot:guess')],
  [put('p', 'tray:chk'), scale('p', 2), { run: 'check' }, put('t3', 'slot:ans')],
  [put('t-NO22', 'slot:rig.t1'), put('t-N21', 'slot:rig.b1'), put('t-O22', 'slot:rig.b2'), put('t3', 'slot:ans')]
];

export const MISSES = [
  [put('t1', 'slot:ans')],
  [],
  [put('p', 'tray:chk'), scale('p', 2), { run: 'check' }, put('t1', 'slot:ans')],
  [put('t1', 'slot:ans')]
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

export const CHECKS = { T1, T3, T4, K4 };
