/**
 * Unit 9 · Bench 8 — pKa, Protonation and Capacity (q8-capacity)
 *
 * Verdigris's last bench, on the ph kit: the fraction strip (`ph-strip.js`, a flat graph painted only over the pH the dial has crossed, with
 * four molecules under it), the mixing flask of q7 (`ph-buffer.js`) and the beaker with a solid (`ph-solid.js`). Seven stages, two clicks:
 * that a weak acid keeps its H⁺ at every pH, and that a buffer never runs out.
 *
 *   1  PREDICT: which form of acetic acid there is more of at pH 3 and at pH 6
 *   2  TEST: read the strip at both pH
 *   4  typed: the pH at which an indicator's two forms are equal                                      -> its pKa
 *   5  two buffers of one ratio and different amounts; the same acid added                            -> buffer capacity
 *   6  typed: how much acid uses up the acetate in the fort's 2.0 L tank, from one small flask of it
 *   7  three acids on one strip: which makes the best buffer at pH 4.5
 *   8  acid on magnesium hydroxide and on silver chloride: which dissolves                             -> pH and solubility
 *
 * Every figure is `engine/phdata.js` (fractions, bufferState). Pays no XP.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { phTable, pieceIn, note, tag, mixFixture, stripFixture, solidFixture, solidRead } from '../../table/kits/ph.js';
import { ACIDS, INDICATORS, bufferState, fractions, fmt, pOf } from '../../engine/phdata.js';
import { matterTable, plaqueFixture } from '../../table/kits/matter.js';
import { traceFixture, traceRead, sample } from '../../table/kits/matter-trial.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bbuffer capacity\b/i, introducedAt: 5 }
];

/** The words of earlier benches this bench uses: pKa (q3-weak), indicator (q9-titrate), buffer, acetate and conjugate base (q7-buffer). */
export const BUILDS_ON = ['unit09/q3-weak', 'unit09/q9-titrate', 'unit09/q7-buffer'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit09/q8-capacity';
const GUESS = {
  acid: 'Acetic acid at both',
  right: 'Acetic acid at pH 3, acetate at pH 6',
  wrong: 'Acetate at pH 3, acetic acid at pH 6',
  base: 'Acetate at both'
};
const FORMS = ['acid', 'right', 'wrong', 'base'];

/* ---------------------------------------------------------------- what each stage holds (inputs; every figure shown is the planner's) */

const Ka = ACIDS.acetic.Ka;
const U = 1e-2;
const PKA = pOf(Ka);
const ACETIC = { name: 'Acetic acid', pKa: PKA, texHA: '\\ce{CH3COOH}', texA: '\\ce{CH3COO-}', species: ['CH3COOH', 'CH3COO-'] };
const RED = INDICATORS.methylRed;
const METHYL_RED = { name: 'Methyl red', pKa: RED.pKa, HA: 'With $\\ce{H+}$', A: 'Without $\\ce{H+}$', dye: { on: 'N', held: '#c0503a', bare: '#d4b13c' } };
/** Stage 8: three acids from the tables, named only by letter: hydrofluoric acid, acetic acid and hydrocyanic acid. */
const SEALED = [
  { name: 'Acid X', letter: 'X', pKa: pOf(ACIDS.hf.Ka), texHA: '\\ce{HX}', texA: '\\ce{X-}' },
  { name: 'Acid Y', letter: 'Y', pKa: PKA, texHA: '\\ce{HY}', texA: '\\ce{Y-}' },
  { name: 'Acid Z', letter: 'Z', pKa: pOf(ACIDS.hcn.Ka), texHA: '\\ce{HZ}', texA: '\\ce{Z-}' }
];
const WANTED_PH = 4.5;
const DILUTE = { ha: 1, a: 1 };
const STRONG = { ha: 3, a: 3 };
/** Stage 6: a flask of the fort's buffer, what it holds in a litre, and the tank it came from. */
const FLASK = { ha: 3, a: 3 };
const TANK_L = 2.0;
const TANK_MOL = (FLASK.a * U / 0.1) * TANK_L;
const TOL_PKA = 0.15;

/** The pH of `ha` and `a` hundredths of a mole of acetic acid and acetate in 100 mL after `na` pours of acid. */
const phOf = (ha, a, na = 0) => bufferState({ Ka, nHA: ha * U, nA: a * U, V: 0.1, nH: na * U, vAdd: na * 0.01 }).pH;
const pct = (acid, pH) => { const f = Math.round(fractions(acid.pKa, pH).HA * 100); return [f, 100 - f]; };

function flaskAt(id, x, top, o, build = mixFixture) {
  const probe = build(id, { x, y: 0 }, o);
  return build(id, { x, y: top + probe.size.h / 2 }, o);
}
const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });
const pour = fixture => ({ run: fixture });
/** Answer cards given from the choice bar. */
const answers = (list, at) => ({
  pieces: list.map(([id, label], i) => tag(id, label, { x: 20 + i * 30, y: 20 })),
  zones: { slots: [{ id: 'pick', label: 'Answer', at, size: { w: 20, h: 12 } }] }
});
/** One strip on a table that just holds it. */
const stripTable = (o, extra = {}) => {
  const s = flaskAt('st', 2 + o.w / 2, 2, o, stripFixture);
  return phTable({ ...extra, fixtures: [s.fixture] }, { w: o.w + 4, h: s.size.h + 4 });
};

/** Stage 3: phosphoric acid (pKa 2.1, 7.2, 12.3) and the share of each of its four forms at a pH. */
const PK3 = [2.1, 7.2, 12.3];
export const share3 = pH => { const r = [1]; PK3.forEach((pk, i) => r.push(r[i] * 10 ** (pH - pk))); const s = r.reduce((a, b) => a + b, 0); return r.map(v => v / s); };
const PHOS = [{ id: 'h3', words: 'H₃PO₄' }, { id: 'h2', words: 'H₂PO₄⁻' }, { id: 'h1', words: 'HPO₄²⁻' }, { id: 'h0', words: 'PO₄³⁻' }];
const WHY_HARDER = [{ id: 'fewer', words: 'Fewer H⁺ are left to give up' }, { id: 'minus', words: 'It must leave a negative ion' }, { id: 'other', words: 'It is bonded to a different element' }];

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Which Form?',
    choice: { slot: 'guess', options: FORMS },
    predict: true,
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Reversing the Question',
          body: 'On Bench 7, the ratio of acetate to acetic acid set the pH through $\\text{pH} = \\text{p}K_a + \\log\\frac{[\\ce{A-}]}{[\\ce{HA}]}$.'
        },
        {
          title: 'Predicting Which Form Dominates',
          body: 'Now hold the pH fixed and check acetic acid ($\\text{p}K_a = 4.74$). Predict whether most molecules keep their proton at pH 3 (rich in $\\ce{H3O+}$) and at pH 6 (scarce in $\\ce{H3O+}$).'
        }
      ],
      body: 'At pH 3 there is far more $\\ce{H3O+}$ than at pH 6. Predict whether acetic acid ($\\text{p}K_a = 4.74$) mostly keeps or loses its proton at each pH.'
    },
    prompt: 'Predict: Is there more acetic acid or more acetate in a solution held at pH 3, and in one held at pH 6?',
    widget,
    table: stripTable({ acids: [ACETIC], start: 5, w: 114, plotH: 24, title: 'Acetic acid', noDials: true, hidePct: true }, {
      pieces: FORMS.map((id, i) => note(id, GUESS[id], { x: 26 + (i % 2) * 54, y: 12 + Math.floor(i / 2) * 22 })),
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 56, y: 46 }, size: { w: 34, h: 14 } }] }
    }),
    hints: [
      'Look at what a low pH says about the amount of $\\ce{H3O+}$ in the water.',
      'Compare how often acetate meets an $\\ce{H3O+}$ at pH 3 and at pH 6.',
      'Decide at which pH a molecule is more likely to be holding its $\\ce{H+}$.'
    ],
    check(state) {
      if (!pieceIn(state.table, 'guess')) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = pieceIn(state.table, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: { log: 'Prediction recorded.', title: 'Prediction Recorded', body: 'Next, slide the pH of the solution and watch which form is left.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-form',
    title: 'Two Forms of One Acid',
    choice: { slot: 'pick', options: FORMS.map(f => `p-${f}`) },
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Protonated and Deprotonated',
          body: 'A molecule still holding its $\\ce{H+}$ ($\\ce{CH3COOH}$) is protonated, while one that has lost its $\\ce{H+}$ ($\\ce{CH3COO-}$) is deprotonated.'
        },
        {
          title: 'Sliding the pH',
          body: 'Move the pH dial to 3 and to 6 to watch the percentages and molecules shift.'
        }
      ],
      body: 'A molecule holding its $\\ce{H+}$ is protonated, and one that lost it is deprotonated. Slide the pH dial to 3 and 6 to test your prediction.'
    },
    get prompt() { return guessLine('Which form is there more of at pH 3, and at pH 6?', recall(QUEST_KEY)); },
    widget,
    table: stripTable({ acids: [ACETIC], start: 5, w: 116, title: 'Acetic acid' }, answers(FORMS.map(f => [`p-${f}`, GUESS[f]]), { x: 90, y: 24 })),
    hints: [
      'Slide the pH to 3, read the two percentages, then do the same at 6.',
      'Compare how many of the four molecules hold an $\\ce{H+}$ at each pH.',
      'At each pH, the form with more than 50% is the main one.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-right') return { ok: true };
      const [a3, b3] = pct(ACETIC, 3); const [a6, b6] = pct(ACETIC, 6);
      return { ok: false, msg: `At pH 3 there is ${a3}% acetic acid and ${b3}% acetate. At pH 6 there is ${a6}% and ${b6}%.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const verdict = g === 'right' ? 'Your prediction was right. ' : g ? 'Not what you predicted. ' : '';
      const p = fmt(PKA, 2);
      return {
        log: 'Low pH kept the $\\ce{H+}$ on, and high pH took it off.',
        title: 'Which Form Wins',
        body: `${verdict}When the pH is below the $\\text{p}K_a$ (${p}), most molecules hold their $\\ce{H+}$. When it is above, most have lost it.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-three', title: 'Three to Give Up',
    briefing: {
      speaker: 'Vess',
      body: 'Phosphoric acid can give up three $\\ce{H+}$, one after another. Each step has its own $\\text{p}K_a$, and each is higher than the one before.',
      parts: [
        { title: 'Three Steps', body: 'Phosphoric acid, $\\ce{H3PO4}$, has three $\\ce{H+}$ to give up. A solution can hold four different forms, and pH decides which one is most common.' },
        { title: 'One Rule, Used Three Times', body: 'You saw that a form and the next one are equal when pH equals $\\text{p}K_a$. Use that rule at each step. Then look at the charge of the particle that each $\\ce{H+}$ has to leave.' }
      ]
    },
    prompt: 'Which form is most common at pH 5 and at pH 10, and why is the second $\\ce{H+}$ harder to remove?',
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 150, h: 131 }, recorder: { at: { x: 147, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: [
        ...PHOS.map((f, i) => ({ ...tag(f.id, f.words, { x: 17 + i * 29, y: 123.4 }), r: 6.7 })),
        ...WHY_HARDER.map((r, i) => note(r.id, r.words, { x: 25 + i * 47, y: 107.8 }))
      ],
      fixtures: [
        traceFixture('forms', { x: 49, y: 36 }, {
          title: 'Forms of phosphoric acid', runLabel: 'Measure', w: 92, h: 68,
          x: { min: 0, max: 14, step: 2, label: 'pH' }, y: { min: 0, max: 100, step: 25, label: 'Share of all forms (%)' },
          lines: [{ x: 5, tag: '5' }, { x: 10, tag: '10' }],
          runs: [{ name: 'Forms', tag: 'H₂PO₄⁻', at: [3.6, 76], pts: sample(p => 100 * share3(p)[1], 0, 14, 90), also: [0, 2, 3].map(k => ({ pts: sample(p => 100 * share3(p)[k], 0, 14, 90), tag: PHOS[k].words, at: [[0.15, 46], null, [8.9, 76], [13.9, 40]][k] })) }],
          gate: { slots: ['f5', 'f10', 'why'] }, gateMsg: 'Fill in all three answers first, then measure.'
        }),
        plaqueFixture('pk', 'pKa of each step', { x: 122, y: 18.5 }, ['$\\ce{H3PO4 <=> H+ + H2PO4-}$: 2.1', '$\\ce{H2PO4- <=> H+ + HPO4^2-}$: 7.2', '$\\ce{HPO4^2- <=> H+ + PO4^3-}$: 12.3'], { w: 48, h: 26 })
      ],
      zones: { slots: [
        { id: 'f5', label: 'At pH 5', accepts: ['tag'], at: { x: 111, y: 41 }, size: { w: 28, h: 12 } }, { id: 'f10', label: 'At pH 10', accepts: ['tag'], at: { x: 111, y: 62 }, size: { w: 28, h: 12 } },
        { id: 'why', label: 'Why it is harder', accepts: ['note'], at: { x: 49, y: 80 }, size: { w: 46, h: 17 } }
      ] }
    }),
    hints: [
      'Find where pH 5 and pH 10 fall between the three $\\text{p}K_a$ values.',
      'Compare the charge of $\\ce{H3PO4}$ with the charge of $\\ce{H2PO4-}$.',
      'Opposite charges attract, so think about what holds $\\ce{H+}$ to each of the two particles.'
    ],
    check(state) {
      const t = state.table; const at = z => Object.values(t.pieces).find(p => p.zone === `slot:${z}`)?.id;
      if (!at('f5') || !at('f10') || !at('why')) return { ok: false, notYet: true, msg: 'Fill in all three answers.' };
      if (!traceRead(t, 'forms').ran) return { ok: false, notYet: true, msg: 'Press "Measure" to test your answer.' };
      for (const [z, p, k] of [['f5', 5, 1], ['f10', 10, 2]]) { const g = PHOS.findIndex(f => f.id === at(z)); if (g !== k) return { ok: false, msg: `At pH ${p}, ${PHOS[g].words} is only ${Math.round(100 * share3(p)[g])}% of the forms.` }; }
      if (at('why') !== 'minus') return { ok: false, msg: at('why') === 'fewer' ? 'Having fewer left does not explain it: the third is harder again, though only one is left to take.' : 'Both particles are phosphate with $\\ce{H+}$ attached, and the bond is between the same two elements.' };
      return { ok: true };
    },
    reward: {
      log: 'The second $\\ce{H+}$ must leave a particle that is already negative.',
      title: 'Each Step Is Harder',
      body: 'The second $\\ce{H+}$ has to leave $\\ce{H2PO4-}$, which is already negative and attracts it more strongly. So it only leaves at a higher pH, and the form in solution changes at each $\\text{p}K_a$.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's3-indicator',
    title: 'The Same Rule in an Indicator',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Indicators Follow the Same Rule',
          body: 'Back on the titration bench, you saw that an indicator is a weak acid whose protonated and deprotonated forms have different colors.'
        },
        {
          title: 'Where the Color Flips',
          body: 'Slide the pH dial across methyl red to find the pH where half the molecules keep $\\ce{H+}$ and half have lost it.'
        }
      ],
      body: 'An indicator is a weak acid whose protonated and deprotonated forms have different colors. Find where methyl red splits 50/50.'
    },
    prompt: 'At what pH has half of the methyl red lost its $\\ce{H+}$?',
    widget,
    entry: { id: 'pka', label: 'pH', unit: '' },
    table: stripTable({ acids: [METHYL_RED], indicator: true, hidePct: true, start: 4, w: 116, title: 'Methyl red' }),
    hints: [
      'Slide the pH and watch the color of the solution and the four molecules.',
      'Compare the heights of the two curves as they come together.',
      'Read the pH where both curves are at 50.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'pka');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      if (Math.abs(v - RED.pKa) <= TOL_PKA + 1e-9) return { ok: true };
      if (v < 2 || v > 8) return { ok: false, msg: 'The graph runs from pH 2 to pH 8.' };
      const [a, b] = pct(METHYL_RED, v);
      return { ok: false, msg: `At pH ${fmt(v, 1)}, ${a}% of the molecules hold their $\\ce{H+}$ and ${b}% have lost it.` };
    },
    get reward() {
      return {
        log: 'The curves crossed at the $\\text{p}K_a$ of the indicator.',
        title: 'Why Indicators Change Color',
        body: `Half of it has lost its $\\ce{H+}$ at pH ${fmt(RED.pKa, 1)}, its $\\text{p}K_a$. An indicator is a weak acid whose two forms have different colors, so it changes color near its $\\text{p}K_a$.`,
        math: {
          find: 'Why the two forms are equal when the pH is the $\\text{p}K_a$.',
          steps: [
            { tex: '\\text{pH} = \\text{p}K_a + \\log\\frac{[\\ce{A-}]}{[\\ce{HA}]}', say: 'An indicator is a weak acid, so the same equation holds.' },
            { tex: '\\frac{[\\ce{A-}]}{[\\ce{HA}]} = 1 \\quad\\Rightarrow\\quad \\log 1 = \\hl{0}', say: 'With equal amounts of the two forms the ratio is 1, and its log is 0.' },
            { tex: `\\text{pH} = \\text{p}K_a = \\hl{${fmt(RED.pKa, 1)}}`, say: 'Nothing is added to the $\\text{p}K_a$, so the pH equals it.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's4-amount',
    title: 'The Same Ratio, Less of It',
    choice: { slot: 'pick', options: ['p-dilute', 'p-strong', 'p-same'] },
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Same Ratio, Different Amounts',
          body: 'Both buffers below have a 1 : 1 ratio of acetic acid to acetate, so both start at pH 4.74. One flask is three times more concentrated ($0.30\\text{ M}$ vs. $0.10\\text{ M}$).'
        },
        {
          title: 'Testing How Long Each Holds',
          body: 'Add acid to both flasks the same number of times to see whether concentration changes how long a buffer holds its pH.'
        }
      ],
      body: 'Both buffers start at pH 4.74 with a 1 : 1 ratio, but one is three times more concentrated. Add acid to both and compare them.'
    },
    prompt: 'Which of these two buffers, both starting at the same pH, holds its pH better as acid is added?',
    widget,
    table: phTable({
      ...answers([['p-dilute', 'The 0.10 M buffer'], ['p-strong', 'The 0.30 M buffer'], ['p-same', 'Both the same']], { x: 79, y: 40 }),
      fixtures: [
        flaskAt('fd', 40, 2, { title: '0.10 M $\\ce{CH3COOH}$, 0.10 M $\\ce{CH3COO-}$', ...DILUTE, cols: 2, rows: 3, w: 76, maxPour: 4 }).fixture,
        flaskAt('fc', 118, 2, { title: '0.30 M $\\ce{CH3COOH}$, 0.30 M $\\ce{CH3COO-}$', ...STRONG, cols: 2, rows: 3, w: 76, maxPour: 4 }).fixture
      ]
    }, { w: 158, h: 88 }),
    hints: [
      'Add acid to both flasks the same number of times.',
      'Compare how far each pH has moved from where it started.',
      'Watch what happens to an $\\ce{H3O+}$ that finds no acetate left.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-strong') return { ok: true };
      return { ok: false, msg: `Adding acid twice takes the 0.10 M buffer from pH ${fmt(phOf(1, 1), 2)} to ${fmt(phOf(1, 1, 2), 2)}, and the 0.30 M buffer from ${fmt(phOf(3, 3), 2)} to ${fmt(phOf(3, 3, 2), 2)}.` };
    },
    get reward() {
      return {
        log: 'The buffer with more acetate held longer.',
        title: 'Buffer Capacity',
        body: 'Buffer capacity measures how resistant the solution is to pH changes. High buffer capacity means you can add a lot of acid or base without the pH changing much.',
        model: { type: 'verdigris-scene', scene: 'small-big' }
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's5-limit',
    title: 'The Fort’s Tank',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'When a Buffer Runs Out',
          see: 'moles-scoops',
          body: 'A buffer fails once added $\\ce{H3O+}$ uses up all of its conjugate base, one for one.'
        },
        {
          title: 'From Sample to Tank',
          body: 'The 100 mL flask on screen is a small sample of a larger 2.0 L tank ($0.30\\text{ M}$ acetic acid and $0.30\\text{ M}$ acetate; Add acid adds $0.010\\text{ mol}$ $\\ce{H3O+}$ per click). Calculate the acid needed for the full 2.0 L tank using the formate ($\\ce{HCOO-}$) example below.'
        }
      ],
      worked: {
        find: 'the moles of $\\ce{H3O+}$ needed to use up the formate in $1.5\\text{ L}$ of $0.20\\text{ M}$ formate buffer',
        steps: [
          { tex: '0.20\\text{ M} \\times 1.5\\text{ L} = \\hl{0.30\\text{ mol }\\ce{HCOO-}}', say: 'Multiply concentration by volume in liters to find moles of conjugate base.' },
          { tex: '\\hl{\\ce{HCOO- + H3O+ -> HCOOH + H2O}}', say: 'Each formate reacts with one $\\ce{H3O+}$ ion.' },
          { tex: '\\text{acid needed} = \\hl{0.30\\text{ mol }\\ce{H3O+}}', say: 'So the moles of $\\ce{H3O+}$ needed equal the moles of formate.' }
        ]
      },
      body: 'This 100 mL sample holds $0.30\\text{ M}$ acetic acid and $0.30\\text{ M}$ acetate, and Add acid adds $0.010\\text{ mol}$ of $\\ce{H3O+}$ each time.'
    },
    prompt: 'How many moles of $\\ce{H3O+}$ are needed to use up all the acetate in $2.0\\text{ L}$ of this buffer?',
    widget,
    entry: { id: 'n', label: 'Amount of $\\ce{H3O+}$', unit: 'mol' },
    table: phTable({
      fixtures: [flaskAt('f1', 57, 2, { title: '0.30 M $\\ce{CH3COOH}$, 0.30 M $\\ce{CH3COO-}$ (100 mL)', showAdded: true, ...FLASK, cols: 3, w: 110, maxPour: 5 }).fixture]
    }, { w: 114, h: 69 }),
    hints: [
      'Press Add acid until no acetate ($\\ce{CH3COO-}$) is left in the 100 mL sample.',
      'Note that $0.30\\text{ M}$ acetate means $0.30\\text{ mol}$ of $\\ce{CH3COO-}$ in every liter of buffer.',
      'Scale the moles of acetate from 1 liter to 2.0 liters, since each acetate reacts with one $\\ce{H3O+}$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'n');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      if (Math.abs(v - TANK_MOL) <= 0.03 * TANK_MOL) return { ok: true };
      if (Math.abs(v - FLASK.a * U) <= 0.002) return { ok: false, msg: `${v} mol uses up the acetate in this 100 mL flask. The tank holds 2.0 L.` };
      return { ok: false, msg: `${v} mol does not match the acetate in 2.0 L. This flask holds 0.30 mol of acetate in each liter.` };
    },
    get reward() {
      return {
        log: 'The acetate ran out, and then the pH fell.',
        title: 'When a Buffer Runs Out',
        body: `One $\\ce{H3O+}$ uses up one acetate, so the tank can take ${fmt(TANK_MOL, 2)} mol. After that nothing takes the $\\ce{H+}$, and the pH falls as it does in plain water.`,
        math: {
          find: 'The moles of $\\ce{H3O+}$ that use up the acetate in the tank.',
          steps: [
            { tex: '0.30\\text{ M} \\times 2.0\\text{ L} = 0.60\\text{ mol }\\ce{CH3COO-}', say: 'Multiply the concentration of acetate by the volume of the tank.' },
            { tex: '\\hl{\\ce{CH3COO- + H3O+ -> CH3COOH + H2O}}', say: 'One acetate reacts with one $\\ce{H3O+}$.' },
            { tex: '\\hl{0.60\\text{ mol }\\ce{H3O+}}', say: 'So the moles of $\\ce{H3O+}$ are the same as the moles of acetate.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-choose',
    title: 'Choosing an Acid',
    choice: { slot: 'pick', options: ['p-x', 'p-y', 'p-z'] },
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Picking the Right Buffer Pair',
          body: 'A buffer holds steady only when plenty of both its acid and conjugate base forms are present. Slide the pH dial to 4.5 to see which acid fits best.'
        }
      ],
      body: 'A buffer holds steady when plenty of both its acid and conjugate base are present. Slide the dial to pH 4.5 to compare all three acids.'
    },
    prompt: `Which acid, together with its conjugate base, makes the best buffer at pH ${fmt(WANTED_PH, 1)}?`,
    widget,
    table: stripTable({ acids: SEALED, start: 6, w: 156, plotH: 20, title: 'Three acids' }, answers(SEALED.map(a => [`p-${a.letter.toLowerCase()}`, a.name]), { x: 110, y: 18 })),
    hints: [
      `Slide the pH to ${fmt(WANTED_PH, 1)} and read the three rows.`,
      'Compare the two percentages in each row.',
      'Remember which ratio of acid to base held its pH best.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-y') return { ok: true };
      const a = SEALED.find(x => `p-${x.letter.toLowerCase()}` === c.id);
      const [h, b] = pct(a, WANTED_PH);
      return { ok: false, msg: `At pH ${fmt(WANTED_PH, 1)}, ${a.name} is ${h}% $${a.texHA}$ and ${b}% $${a.texA}$, so there is almost nothing to react with added ${h > b ? 'acid' : 'base'}.` };
    },
    get reward() {
      const [y1, y2] = pct(SEALED[1], WANTED_PH);
      return {
        log: 'Acid Y had plenty of both forms.',
        title: 'Match the $\\text{p}K_a$ to the pH',
        body: `At pH ${fmt(WANTED_PH, 1)}, acid Y is ${y1}% $\\ce{HY}$ and ${y2}% $\\ce{Y-}$, so it has plenty of both. To make a buffer, pick an acid whose $\\text{p}K_a$ is close to the target pH.`
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-solubility',
    title: 'Acid on the Walls',
    choice: { slot: 'pick', options: ['p-mg', 'p-ag', 'p-both'] },
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Slightly Soluble Solids',
          see: 'precipitate',
          body: 'Neither solid below dissolves much in plain water, releasing only tiny traces of its ions.'
        },
        {
          title: 'Proton Transfer and Solubility',
          body: 'Remember from Bench 4 that bases like $\\ce{OH-}$ (left by water) take protons readily from $\\ce{H3O+}$, while conjugate bases of strong acids (like $\\ce{Cl-}$) do not. Add acid to both beakers and watch what happens.'
        }
      ],
      body: 'Neither solid dissolves much in plain water. Add acid to both beakers and see which negative ion reacts with $\\ce{H3O+}$.'
    },
    prompt: 'Which of these two minerals dissolves when acid water runs down the walls of the fort?',
    widget,
    table: phTable({
      ...answers([['p-mg', '$\\ce{Mg(OH)2}$'], ['p-ag', '$\\ce{AgCl}$'], ['p-both', 'Both']], { x: 78, y: 34 }),
      fixtures: [
        flaskAt('mg', 39, 2, { salt: 'Mg_OH_2', basic: true, cation: 'Mg+2', anion: 'OH-', w: 74, wh: 64, title: '$\\ce{Mg(OH)2}$' }, solidFixture).fixture,
        flaskAt('ag', 117, 2, { salt: 'AgCl', cation: 'Ag+', anion: 'Cl-', w: 74, wh: 64, title: '$\\ce{AgCl}$' }, solidFixture).fixture
      ]
    }, { w: 156, h: 81 }),
    hints: [
      'Add acid to both beakers.',
      'Compare what happens to the $\\ce{H3O+}$ in each beaker.',
      'Look at which negative ion takes an $\\ce{H+}$, and what the metal ion beside it does then.'
    ],
    check(state) {
      const m = solidRead(state.table, 'mg'); const a = solidRead(state.table, 'ag');
      if (!m.n || !a.n) return { ok: false, notYet: true, msg: 'Add acid to both beakers first.' };
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-mg') return { ok: true };
      return { ok: false, msg: 'In the $\\ce{AgCl}$ beaker the $\\ce{H3O+}$ stays as it was, and so does the solid.' };
    },
    reward: {
      log: 'The hydroxide dissolved and the chloride did not.',
      title: 'pH and Solubility',
      body: '$\\ce{OH-}$ takes $\\ce{H+}$ and becomes water, so $\\ce{Mg^{2+}}$ goes into solution. $\\ce{Cl-}$ is the conjugate base of a strong acid and does not take $\\ce{H+}$, so $\\ce{AgCl}$ stays solid.',
      model: { type: 'verdigris-scene', scene: 'acid-on-hydroxide' },
      last: true
    }
  }
];

export const DEBRIEF = {
  title: '$\\text{p}K_a$, Protonation and Capacity',
  body: 'An acid keeps its $\\ce{H+}$ below its $\\text{p}K_a$ and loses it above. A buffer works best near its $\\text{p}K_a$, and lasts longer the more of it there is.'
};

export const SOLUTIONS = [
  [put('right', 'slot:guess')],
  [dial('st', 'ph', 3), dial('st', 'ph', 6), put('p-right', 'slot:pick')],
  [put('h2', 'slot:f5'), put('h1', 'slot:f10'), put('minus', 'slot:why'), { run: 'forms' }],
  [dial('st', 'ph', 6), { type: { entry: 'pka', value: '5.1' } }],
  [pour('fd'), pour('fc'), pour('fd'), pour('fc'), put('p-strong', 'slot:pick')],
  [pour('f1'), pour('f1'), pour('f1'), { type: { entry: 'n', value: '0.60' } }],
  [dial('st', 'ph', 4.5), put('p-y', 'slot:pick')],
  [pour('mg'), pour('ag'), put('p-mg', 'slot:pick')]
];

export const MISSES = [
  [],
  [dial('st', 'ph', 3), dial('st', 'ph', 6), put('p-acid', 'slot:pick')],
  [put('h3', 'slot:f5'), put('h1', 'slot:f10'), put('minus', 'slot:why'), { run: 'forms' }],
  [dial('st', 'ph', 5.5), { type: { entry: 'pka', value: '5.5' } }],
  [pour('fd'), pour('fc'), put('p-dilute', 'slot:pick')],
  [pour('f1'), pour('f1'), pour('f1'), { type: { entry: 'n', value: '0.03' } }],
  [dial('st', 'ph', 4.5), put('p-x', 'slot:pick')],
  [pour('mg'), pour('ag'), put('p-ag', 'slot:pick')]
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

export const CHECKS = { phOf, pct, ACETIC, METHYL_RED, SEALED, WANTED_PH, DILUTE, STRONG, FLASK, TANK_MOL, TOL_PKA, U, GUESS };
