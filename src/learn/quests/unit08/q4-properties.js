/**
 * Unit 8 · Bench 4 — Manipulating K (q4-properties)
 *
 * Teeter's K-rule bench, on the pans kit (`table/kits/pans.js`, `pans-ratio.js`, `pans-cards.js`). Five stages on real reactions:
 *
 *   1  The Same Vessel, Written Backwards (N₂O₄ ⇌ 2 NO₂ vs 2 NO₂ ⇌ N₂O₄ on the ratio board) -> 1/K
 *   2  PREDICT: what happens to K when every coefficient in H₂ + I₂ ⇌ 2 HI is doubled?
 *   3  Every Coefficient Doubled (observe K=4 and K=10 on K analyzer, answer SO₂/O₂ doubled) -> K²
 *   4  Two Reactions in a Row (ratio board splits overall K into K₁ × K₂, answer new pair)     -> K₁ × K₂
 *   5  Combining Two Rules (typed: flip and double N₂O₄ ⇌ 2 NO₂, K = 0.250 -> 4 NO₂ ⇌ 2 N₂O₄) -> (1/K)² = 16
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { pansTable, plaqueFixture, note, pieceIn } from '../../table/kits/pans.js';
import { vesselFixture, rigParts, tile, rigRead } from '../../table/kits/pans-ratio.js';
import { rxnCard, kTile, checkFixture, checkLog, fmtRxn } from '../../table/kits/pans-cards.js';
import { Q4, fmtK, kScale, kAdd, kReverse, netOfCards } from '../../engine/eqdata.js';
import { clipFixture } from '../../table/kits/pans-clips.js';

export const meta = { stageCount: 5 };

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

/* ------------------------------------------------------------------ the numbers */

const RXN_K4 = { lhs: [[1, 'N₂'], [1, 'O₂']], rhs: [[2, 'NO']], K: 4.0 };
const RXN_K10 = { lhs: [[1, 'CO'], [1, 'Cl₂']], rhs: [[1, 'COCl₂']], K: 10.0 };
const MIX_DOUBLE = { 'N₂': 1.0, 'O₂': 1.0, 'NO': 2.0, 'CO': 1.0, 'Cl₂': 1.0, 'COCl₂': 10.0 };

const T1 = { right: '6.70', a: '0.300', b: '0.850', c: '0.0225' };
const T3 = { right: fmtK(kScale(Q4.so3.K, 2)), a: fmtK(2 * Q4.so3.K), b: fmtK(Q4.so3.K), c: fmtK(Q4.so3.K / 2) };
const K4 = kAdd(Q4.wg1.K, Q4.wg2.K);
const T4 = { right: fmtK(K4), a: fmtK(Q4.wg1.K + Q4.wg2.K), b: fmtK(Q4.wg1.K / Q4.wg2.K), c: fmtK(Q4.wg1.K - Q4.wg2.K) };
const K5_START = 0.25;
const K5_COMBINE = kScale(kReverse(K5_START), 2); // (1 / 0.25)^2 = 16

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
        body: 'A reversible reaction can be written in either direction for the same settled vessel. Build the ratio for $\\ce{2 NO2 <=> N2O4}$ on the ratio board to see how its $K$ compares with $0.15$.',
        parts: [
          {
            title: 'Writing a Reaction Backwards',
            body: 'Benches 2 and 3 wrote $K$ and $Q$ with products on top and reactants below. A reversible reaction runs both ways, so you can write the exact same vessel backwards.'
          },
          {
            title: 'Measuring the Reversed Ratio',
            body: 'This vessel prints $K = 0.15$ for $\\ce{N2O4 <=> 2 NO2}$. Build the ratio for $\\ce{2 NO2 <=> N2O4}$ on the ratio board to see how the two numbers relate.'
          }
        ]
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
        'In $\\ce{2 NO2 <=> N2O4}$, $\\ce{N2O4}$ is the product on top and $\\ce{NO2}$ is the reactant below.',
        'Place $P_{\\ce{N2O4}}$ on top and $P_{\\ce{NO2}}^2$ on the bottom, then read the value the ratio board shows.'
      ],
      check(state) {
        return tileCheck(state, T1.right, t => {
          const r = rigRead(t, 'rig');
          return r.laid
            ? `The ratio board reads ${fmtK(r.readings[0])} for that layout, so put $\\ce{N2O4}$ on top and $\\ce{NO2}^2$ on the bottom for $\\ce{2 NO2 <=> N2O4}$.`
            : 'Place $\\ce{N2O4}$ and $\\ce{NO2}^2$ on the ratio board first to read the reversed $K$.';
        });
      },
      reward: {
        log: 'The reversed reaction had $K = \\frac{1}{0.15} = 6.7$.',
        title: '$K$ of the Reverse Reaction',
        body: 'The vessel did not change; only the fraction flipped upside down. Reversing an equation inverts $K$ to $\\frac{1}{K}$.',
        math: {
          find: '$K$ for the reversed reaction $\\ce{2 NO2 <=> N2O4}$',
          key: [['K_{\\text{rev}}', '$K$ for the reaction written backwards']],
          steps: [
            { tex: 'K = \\frac{P_{\\ce{NO2}}^{\\,2}}{P_{\\ce{N2O4}}} = 0.15', say: 'Start with $K$ for the reaction as originally written.' },
            { tex: 'K_{\\text{rev}} = \\frac{\\hl{P_{\\ce{N2O4}}}}{\\hl{P_{\\ce{NO2}}^{\\,2}}} = \\frac{1}{K}', say: 'Swapping reactants and products flips the fraction upside down.' },
            { tex: 'K_{\\text{rev}} = \\frac{1}{\\hl{0.15}} \\approx \\hl{6.7}', say: 'Divide 1 by the original $K$ to get the reversed $K$.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'Doubling a Reaction',
    choice: { slot: 'guess', options: ['doubles', 'same', 'squares', 'halves'] },
    predict: true,
    briefing: {
      speaker: 'Vess',
      body: 'Stage 1 showed that flipping an equation flips its $K$ fraction upside down. Now think about how doubling every coefficient changes the exponents in $K$.'
    },
    prompt: 'Predict: What happens to $K$ when every coefficient in $\\ce{H2 + I2 <=> 2 HI}$ is doubled?',
    widget,
    table: pansTable({
      pieces: [note('doubles', GUESS.doubles, { x: 24, y: 10 }), note('same', GUESS.same, { x: 70, y: 10 }), note('squares', GUESS.squares, { x: 24, y: 27 }), note('halves', GUESS.halves, { x: 70, y: 27 })],
      fixtures: [clipFixture('clip', { x: 71, y: 58 }, 'react', { title: 'A vessel at equilibrium', from: 110, kf: 0.1, kr: 0.05, seed: 6, span: 36, w: 92, h: 40 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 118, y: 18 }, size: { w: 44, h: 16 } }] }
    }, { w: 142, h: 80 }),
    hints: [
      'Write out $K$ for $\\ce{H2 + I2 <=> 2 HI}$ and for $\\ce{2 H2 + 2 I2 <=> 4 HI}$.',
      'Compare every exponent in the doubled expression against the original expression.',
      'Decide what doubling every exponent does to the value of the fraction.'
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
      body: 'Next, the $K$ analyzer measures two reactions with every coefficient doubled.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-double',
    title: 'Every Coefficient Doubled',
    choice: { slot: 'ans', options: ['t1', 't2', 't3', 't4'] },
    briefing: {
      speaker: 'Vess',
      body: 'Test your prediction on the $K$ analyzer. Place a reaction on the tray, press "Read K", then select it, press "Double reaction", and press "Read K" again.',
      parts: [
        {
          title: 'Testing Your Prediction',
          body: 'Stage 2 asked what happens when every coefficient in an equation is doubled. Here are two sample reactions so you can measure $K$ before and after doubling.'
        },
        {
          title: 'Using the $K$ Analyzer',
          body: 'Place a reaction card on the tray and press "Read K". Then select that card, press "Double reaction", and press "Read K" again to compare the two numbers.'
        }
      ]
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
      'Compare how $K = 4$ and $K = 10$ each change after every coefficient is doubled.',
      'Apply that same pattern from the analyzer to $K = 280$.'
    ],
    check(state) {
      return tileCheck(state, T3.right, t => {
        const eq = eqOf(RXN_K4, { scale: 2 });
        const k = readOf(t, eq);
        return k ? `On the $K$ analyzer, doubling the coefficients of a reaction with $K = 4$ gave $K = ${k}$; apply that same rule to $280$.` : 'Put a reaction on the $K$ analyzer, press "Double reaction", and press "Read K" first.';
      });
    },
    get reward() {
      const g = guessLine();
      const said = !g ? '' : g === 'squares' ? 'Your prediction matched. ' : g === 'doubles' ? 'It did not double: $4$ became $16$ and $10$ became $100$. ' : 'Your prediction did not match. ';
      return {
        log: 'Doubling every coefficient squared $K$.',
        title: '$K$ to a Power',
        body: `${said}Doubling every coefficient doubles every exponent, which squares $K$.`,
        math: {
          find: '$K$ for $\\ce{4 SO2 + 2 O2 <=> 4 SO3}$ from $K = 280$',
          key: [['K_{\\text{new}}', '$K$ after multiplying every coefficient by $2$']],
          steps: [
            { tex: 'K = \\frac{[\\ce{SO3}]^2}{[\\ce{SO2}]^2[\\ce{O2}]} = 280', say: 'Start with $K$ for the original equation.' },
            { tex: 'K_{\\text{new}} = \\frac{[\\ce{SO3}]^2}{[\\ce{SO2}]^2[\\ce{O2}]} \\times \\hl{\\frac{[\\ce{SO3}]^2}{[\\ce{SO2}]^2[\\ce{O2}]}} = \\hl{K^2}', say: 'Doubling every coefficient repeats every factor twice, which multiplies $K$ by itself ($K^2$).' },
            { tex: 'K_{\\text{new}} = \\hl{280}^2 = \\hl{78{,}400}', say: 'Square $280$ to get $78{,}400$ (written `7.84e4` or $7.84 \\times 10^4$).' }
          ]
        }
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
        body: 'In two linked steps, $\\ce{NO}$ made in Step 1 is used in Step 2, giving the overall reaction $\\ce{N2 + 2 O2 <=> 2 NO2}$. Build the overall ratio on the ratio board and compare it with $K_1 = 4.00$ and $K_2 = 0.250$.',
        parts: [
          {
            title: 'Adding Two Reactions',
            body: 'Step 1 ($\\ce{N2 + O2 <=> 2 NO}$, $K_1 = 4.00$) and Step 2 ($\\ce{2 NO + O2 <=> 2 NO2}$, $K_2 = 0.250$) combine to $\\ce{N2 + O2 + 2 NO + O2 <=> 2 NO + 2 NO2}$. Crossing out $\\ce{2 NO}$ on both sides leaves $\\ce{N2 + 2 O2 <=> 2 NO2}$.'
          },
          {
            title: 'Comparing the Constants',
            body: 'Build the overall ratio $\\frac{[\\ce{NO2}]^2}{[\\ce{N2}][\\ce{O2}]^2}$ on the ratio board. Compare its reading with $K_1 = 4.00$ and $K_2 = 0.250$ to see how two steps combine.'
          }
        ]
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
        'Build the overall ratio $\\frac{[\\ce{NO2}]^2}{[\\ce{N2}][\\ce{O2}]^2}$ on the ratio board to read the combined $K$.',
        'Compare the ratio board reading ($1.00$) against $K_1 = 4.00$ and $K_2 = 0.250$.',
        'Find the operation that turns $4.00$ and $0.250$ into $1.00$, then apply it to $2.50$ and $1.40$.'
      ],
      check(state) {
        return tileCheck(state, T4.right, () => 'On the ratio board, $K_1 = 4.00$ and $K_2 = 0.250$ combine to $1.00$; combine $2.50$ and $1.40$ the same way.');
      },
      reward: {
        log: 'Two added reactions multiplied their $K$ values.',
        title: 'Adding Reactions',
        body: 'When two reactions add together, the shared substance cancels when you multiply their fractions, so their $K$ values multiply.',
        math: {
          find: '$K$ for two steps combined ($K_1 = 2.50$, $K_2 = 1.40$)',
          key: [['K_{\\text{net}}', 'equilibrium constant of the combined reaction']],
          steps: [
            { tex: 'K_1 \\times K_2 = \\frac{[\\ce{NO}]^2}{[\\ce{N2}][\\ce{O2}]} \\times \\frac{[\\ce{NO2}]^2}{[\\ce{NO}]^2[\\ce{O2}]}', say: 'Multiply the two fractions together so $[\\ce{NO}]^2$ sits on both top and bottom.' },
            { tex: 'K_{\\text{net}} = \\frac{[\\ce{NO2}]^2}{[\\ce{N2}][\\ce{O2}]^{\\hl{2}}} = \\hl{K_1 \\times K_2}', say: 'The $[\\ce{NO}]^2$ terms cancel out, leaving the exact expression for the combined reaction.' },
            { tex: 'K_{\\text{net}} = \\hl{2.50} \\times \\hl{1.40} = \\hl{3.50}', say: 'Multiply the two constants to get $3.50$.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's6-combine',
    title: 'Combining Two Rules',
    briefing: {
      speaker: 'Vess',
      body: 'You now have three rules for manipulating $K$: flip to get $\\frac{1}{K}$, double coefficients to square $K$, and add steps to multiply $K$ values. Apply two rules in a row to find the target $K$.',
      parts: [
        {
          title: 'Two Changes at Once',
          see: 'k-invert',
          body: 'You now have three rules: flipping an equation inverts $K$ to $\\frac{1}{K}$, doubling coefficients squares $K$ ($K^2$), and adding steps multiplies their $K$ values.'
        },
        {
          title: 'One Rule at a Time',
          see: 'k-double',
          body: 'When an equation is both flipped and doubled, apply one rule at a time. You can also test flipping and doubling a card on the $K$ analyzer.'
        }
      ],
      worked: {
        find: '$K$ for $\\ce{4 C <=> 2 A + 2 B}$ from $\\ce{A + B <=> 2 C}$ ($K = 0.50$)',
        key: [['K_1', '$K$ after flipping'], ['K_2', '$K$ after doubling too']],
        steps: [
          { tex: '\\ce{2 C <=> A + B}: \\quad K_1 = \\frac{1}{0.50} = 2.0', say: 'First flip the equation to put $\\ce{C}$ on the left, which inverts $K$.' },
          { tex: '\\ce{4 C <=> 2 A + 2 B}: \\quad K_2 = (\\hl{2.0})^{\\hl{2}} = \\hl{4.0}', say: 'Then double every coefficient, which squares $K_1$. (Doubling first and flipping second gives the same result.)' }
        ]
      }
    },
    prompt: 'If $K = 0.250$ for $\\ce{N2O4 <=> 2 NO2}$ at $305\\text{ K}$, what is $K$ for $\\ce{4 NO2 <=> 2 N2O4}$ at $305\\text{ K}$?',
    widget,
    entry: { id: 'k', label: '$K$', unit: '' },
    table: pansTable({
      pieces: [
        rxnCard('p', { x: CARD_X, y: 24 }, RXN_K4)
      ],
      fixtures: [
        plaqueFixture('ask', 'Target (305 K)', { x: 27, y: 54 }, ['$\\ce{N2O4 <=> 2 NO2}$', '$K = 0.250$', 'Find $K$ for:', '$\\ce{4 NO2 <=> 2 N2O4}$'], { w: 48 }),
        checkAt(MIX_DOUBLE, ['N₂', 'O₂', 'NO'], 46, 40)
      ],
      zones: { trays: [CHK_TRAY] }
    }, { w: 140, h: 76 }),
    hints: [
      'Compare $\\ce{N2O4 <=> 2 NO2}$ with $\\ce{4 NO2 <=> 2 N2O4}$ to spot both changes.',
      'The target equation is both flipped backwards and multiplied by 2.',
      'Apply the flip rule ($\\frac{1}{K}$) and the doubling rule ($K^2$) one after the other.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'k');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the $K$ box.' };
      if (Math.abs(v - K5_COMBINE) / K5_COMBINE <= 0.03) return { ok: true };
      const near = x => Math.abs(v - x) / x <= 0.03;
      if (near(kScale(K5_START, 2))) return { ok: false, msg: 'That squared $0.250$ without flipping the reaction backwards first.' };
      if (near(kReverse(K5_START))) return { ok: false, msg: 'That flipped the reaction backwards, but did not apply the doubling rule.' };
      if (near(kReverse(K5_START) * 2)) return { ok: false, msg: 'That flipped $0.250$ and multiplied by 2 instead of squaring after doubling coefficients.' };
      if (near(K5_START * 2)) return { ok: false, msg: 'That multiplied $0.250$ by 2 without flipping or squaring.' };
      return { ok: false, msg: `Check both steps for $K = 0.250$: flip to get $\\frac{1}{K}$, then double coefficients to square it.` };
    },
    reward: {
      log: 'Flipping inverted $K$ to $4.00$, and doubling squared it to $16$.',
      title: 'Both Rules Together',
      body: 'Flipping $\\ce{N2O4 <=> 2 NO2}$ inverts $0.250$ to $4.00$, and doubling every coefficient squares $4.00$ to $16$.',
      math: {
        find: '$K$ for $\\ce{4 NO2 <=> 2 N2O4}$ from $K = 0.250$',
        key: [['K_1', '$K$ after flipping'], ['K_2', '$K$ after flipping and doubling']],
        steps: [
          { tex: '\\ce{2 NO2 <=> N2O4}: \\quad K_1 = \\frac{1}{0.250} = 4.00', say: 'Flip the equation so $\\ce{NO2}$ moves to the left, which inverts $K$.' },
          { tex: '\\ce{4 NO2 <=> 2 N2O4}: \\quad K_2 = (\\hl{4.00})^{\\hl{2}} = \\hl{16}', say: 'Double every coefficient, which squares $K_1$.' }
        ]
      }
    }
  }
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'Manipulating $K$',
  body: 'Flip a reaction and $K$ becomes $\\frac{1}{K}$. Double it and $K$ is squared; add two reactions and their $K$ values multiply.'
};

const put = (piece, to) => ({ place: { piece, to } });
const scale = (piece, factor = 2) => ({ scale: { piece, factor } });

export const SOLUTIONS = [
  [put('t-N2O41', 'slot:rig.t1'), put('t-NO22', 'slot:rig.b1'), put('t2', 'slot:ans')],
  [put('squares', 'slot:guess')],
  [put('p', 'tray:chk'), scale('p', 2), { run: 'check' }, put('t3', 'slot:ans')],
  [put('t-NO22', 'slot:rig.t1'), put('t-N21', 'slot:rig.b1'), put('t-O22', 'slot:rig.b2'), put('t3', 'slot:ans')],
  [{ type: { entry: 'k', value: '16' } }]
];

export const MISSES = [
  [put('t1', 'slot:ans')],
  [],
  [put('p', 'tray:chk'), scale('p', 2), { run: 'check' }, put('t1', 'slot:ans')],
  [put('t1', 'slot:ans')],
  [{ type: { entry: 'k', value: '8' } }]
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

export const CHECKS = { T1, T3, T4, K4, K5_START, K5_COMBINE };
