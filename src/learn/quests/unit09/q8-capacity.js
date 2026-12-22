/**
 * Unit 9 · Bench 8 — pKa, Protonation and Capacity (q8-capacity)
 *
 * Verdigris's last bench, on the ph kit: the fraction strip (`ph-strip.js`, a flat graph painted only over the pH the dial has crossed, with
 * four molecules under it), the mixing flask of q7 (`ph-buffer.js`) and the beaker with a solid (`ph-solid.js`). Eight stages, two clicks:
 * that a weak acid keeps its H⁺ at every pH, and that a buffer never runs out.
 *
 *   1  PREDICT: which form of acetic acid there is more of at pH 3 and at pH 6
 *   2  TEST: read the strip at both pH
 *   3  typed: the pH at which an indicator's two forms are equal                                      -> its pKa
 *   4  two buffers of one ratio and different amounts; the same pours of acid                          -> buffer capacity
 *   5  typed: how much acid uses up the acetate in the fort's 2.0 L tank, from one small flask of it
 *   6  three flasks of acid to acetate 1 : 1, 2 : 1 and 5 : 1; the same pour; which holds best
 *   7  three acids on one strip: which makes the best buffer at pH 4.5
 *   8  acid on magnesium hydroxide and on silver chloride: which dissolves                             -> pH and solubility
 *
 * Every figure is `engine/phdata.js` (fractions, bufferState). Pays no XP.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { phTable, pieceIn, note, tag, mixFixture, stripFixture, solidFixture, solidRead } from '../../table/kits/ph.js';
import { ACIDS, INDICATORS, bufferState, fractions, fmt, pOf } from '../../engine/phdata.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bbuffer capacity\b/i, introducedAt: 4 }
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
/** Stage 7: three acids from the tables, named only by letter: hydrofluoric acid, acetic acid and hydrocyanic acid. */
const SEALED = [
  { name: 'Acid X', letter: 'X', pKa: pOf(ACIDS.hf.Ka), texHA: '\\ce{HX}', texA: '\\ce{X-}' },
  { name: 'Acid Y', letter: 'Y', pKa: PKA, texHA: '\\ce{HY}', texA: '\\ce{Y-}' },
  { name: 'Acid Z', letter: 'Z', pKa: pOf(ACIDS.hcn.Ka), texHA: '\\ce{HZ}', texA: '\\ce{Z-}' }
];
const WANTED_PH = 4.5;
const DILUTE = { ha: 1, a: 1 };
const STRONG = { ha: 3, a: 3 };
/** Stage 5: a flask of the fort's buffer, what it holds in a litre, and the tank it came from. */
const FLASK = { ha: 3, a: 3 };
const TANK_L = 2.0;
const TANK_MOL = (FLASK.a * U / 0.1) * TANK_L;
const RATIOS = [{ id: 'r1', title: '1 : 1', ha: 3, a: 3 }, { id: 'r2', title: '2 : 1', ha: 4, a: 2 }, { id: 'r3', title: '5 : 1', ha: 5, a: 1 }];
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

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Which Form?',
    choice: { slot: 'guess', options: FORMS },
    predict: true,
    noTour: true,
    prompt: 'Is there more acetic acid or more acetate in a solution held at pH 3, and in one held at pH 6?',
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
        body: `${verdict}When the pH is below the $\\text{p}K_a$ (${p}), most molecules hold their $\\ce{H+}$. When it is above, most have lost it.`,
        math: {
          find: 'The share of acetic acid that is acetate at pH 6.',
          steps: [
            { tex: `6.00 = ${p} + \\log\\frac{[\\ce{CH3COO-}]}{[\\ce{CH3COOH}]}`, say: 'Put the pH and the $\\text{p}K_a$ into the Henderson–Hasselbalch equation.' },
            { tex: `\\frac{[\\ce{CH3COO-}]}{[\\ce{CH3COOH}]} = 10^{6.00 - ${p}} = 10^{${fmt(6 - Math.round(PKA * 100) / 100, 2)}} = \\hl{18}`, say: 'Subtract, then raise 10 to that power. There are 18 acetate for every acetic acid.' },
            { tex: '\\frac{18}{18 + 1} = 0.95 = \\hl{95\\%}', say: 'Out of every 19 molecules, 18 are acetate.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-indicator',
    title: 'The Same Rule in an Indicator',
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

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-amount',
    title: 'The Same Ratio, Less of It',
    choice: { slot: 'pick', options: ['p-dilute', 'p-strong', 'p-same'] },
    prompt: 'Which of these two buffers, both starting at the same pH, holds its pH better as acid is added?',
    widget,
    table: phTable({
      ...answers([['p-dilute', 'The 0.10 M buffer'], ['p-strong', 'The 0.30 M buffer'], ['p-same', 'Both the same']], { x: 79, y: 40 }),
      fixtures: [
        flaskAt('fd', 40, 2, { title: '0.10 M of each', ...DILUTE, cols: 2, rows: 3, w: 76, maxPour: 4 }).fixture,
        flaskAt('fc', 118, 2, { title: '0.30 M of each', ...STRONG, cols: 2, rows: 3, w: 76, maxPour: 4 }).fixture
      ]
    }, { w: 158, h: 88 }),
    hints: [
      'Pour acid into both flasks the same number of times.',
      'Compare how far each pH has moved from where it started.',
      'Watch what happens to an $\\ce{H3O+}$ that finds no acetate left.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-strong') return { ok: true };
      return { ok: false, msg: `Two pours take the 0.10 M buffer from pH ${fmt(phOf(1, 1), 2)} to ${fmt(phOf(1, 1, 2), 2)}, and the 0.30 M buffer from ${fmt(phOf(3, 3), 2)} to ${fmt(phOf(3, 3, 2), 2)}.` };
    },
    get reward() {
      return {
        log: 'The buffer with more acetate held longer.',
        title: 'Buffer Capacity',
        body: `After two pours the 0.10 M buffer was at pH ${fmt(phOf(1, 1, 2), 2)} and the 0.30 M buffer at ${fmt(phOf(3, 3, 2), 2)}. How much acid or base a buffer can take is its buffer capacity.`,
        model: { type: 'verdigris-scene', scene: 'small-big' }
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-limit',
    title: 'The Fort’s Tank',
    briefing: 'Each pour here adds $0.010\\text{ mol}$ of $\\ce{H3O+}$ to $100\\text{ mL}$ of the buffer in the fort’s tank.',
    prompt: 'How many moles of $\\ce{H3O+}$ would use up all the acetate in 2.0 L of this buffer?',
    widget,
    entry: { id: 'n', label: 'Amount of $\\ce{H3O+}$', unit: 'mol' },
    table: phTable({
      fixtures: [flaskAt('f1', 57, 2, { title: '100 mL, 0.30 M of each', ...FLASK, cols: 3, w: 110, maxPour: 5 }).fixture]
    }, { w: 114, h: 69 }),
    hints: [
      'Pour until the last acetate in the flask has reacted.',
      'Compare the number of pours that took with the moles in one pour.',
      'Work out how many times larger 2.0 L is than the 100 mL in this flask.'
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

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-ratio',
    title: 'Three Ratios',
    choice: { slot: 'pick', options: RATIOS.map(r => `p-${r.id}`) },
    prompt: 'With the same total amount in every flask, which ratio of acetic acid to acetate holds its pH best against acid?',
    widget,
    table: phTable({
      ...answers(RATIOS.map(r => [`p-${r.id}`, r.title]), { x: 88, y: 40 }),
      fixtures: RATIOS.map((r, i) => flaskAt(r.id, 30 + i * 58, 2, { title: r.title, ha: r.ha, a: r.a, cols: 2, w: 56, maxPour: 4 }).fixture)
    }, { w: 176, h: 88 }),
    hints: [
      'Pour acid once into each flask.',
      'Compare the change in pH, not the pH each flask ends at.',
      'Look at how much of the acetate in each flask one pour uses up.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-r1') return { ok: true };
      const s = RATIOS.find(r => `p-${r.id}` === c.id); const e = RATIOS[0];
      const mv = r => fmt(phOf(r.ha, r.a) - phOf(r.ha, r.a, 1), 2);
      return { ok: false, msg: `One pour of acid lowers the pH of the ${s.title} flask by ${mv(s)}, and that of the ${e.title} flask by ${mv(e)}.` };
    },
    get reward() {
      const mv = r => fmt(phOf(r.ha, r.a) - phOf(r.ha, r.a, 1), 2);
      return {
        log: 'Equal amounts held best.',
        title: 'Equal Amounts Hold Best',
        body: `One pour moved the 1 : 1 flask by ${mv(RATIOS[0])}, the 2 : 1 flask by ${mv(RATIOS[1])} and the 5 : 1 flask by ${mv(RATIOS[2])}. A buffer is only as good as whichever part it has less of.`,
        math: {
          find: 'How far one pour of acid moves the 1 : 1 and 2 : 1 flasks.',
          steps: [
            { tex: '\\ce{CH3COO- + H3O+ -> CH3COOH + H2O}', say: 'One pour turns one acetate into acetic acid.' },
            { tex: `\\log\\frac{2}{4} - \\log\\frac{3}{3} = \\hl{${fmt(Math.log10(2 / 4), 2)}}`, say: 'With 3 acetate and 3 acid, one pour makes 2 and 4.' },
            { tex: `\\log\\frac{1}{5} - \\log\\frac{2}{4} = \\hl{${fmt(Math.log10(1 / 5) - Math.log10(2 / 4), 2)}}`, say: 'With 2 acetate and 4 acid, one pour makes 1 and 5. Half of the acetate is gone, so the pH moves further.' }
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
        body: `At pH ${fmt(WANTED_PH, 1)}, acid Y is ${y1}% $\\ce{HY}$ and ${y2}% $\\ce{Y-}$, so it has plenty of both. To make a buffer, pick an acid whose $\\text{p}K_a$ is close to the pH you want.`
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-solubility',
    title: 'Acid on the Walls',
    choice: { slot: 'pick', options: ['p-mg', 'p-ag', 'p-both'] },
    briefing: 'Neither of these solids dissolves much in plain water.',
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
      'Pour acid into both beakers.',
      'Compare what happens to the $\\ce{H3O+}$ in each beaker.',
      'Look at which negative ion takes an $\\ce{H+}$, and what the metal ion beside it does then.'
    ],
    check(state) {
      const m = solidRead(state.table, 'mg'); const a = solidRead(state.table, 'ag');
      if (!m.n || !a.n) return { ok: false, notYet: true, msg: 'Pour acid into both beakers first.' };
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
  [dial('st', 'ph', 6), { type: { entry: 'pka', value: '5.1' } }],
  [pour('fd'), pour('fc'), pour('fd'), pour('fc'), put('p-strong', 'slot:pick')],
  [pour('f1'), pour('f1'), pour('f1'), { type: { entry: 'n', value: '0.60' } }],
  [pour('r1'), pour('r2'), pour('r3'), put('p-r1', 'slot:pick')],
  [dial('st', 'ph', 4.5), put('p-y', 'slot:pick')],
  [pour('mg'), pour('ag'), put('p-mg', 'slot:pick')]
];

export const MISSES = [
  [],
  [dial('st', 'ph', 3), dial('st', 'ph', 6), put('p-acid', 'slot:pick')],
  [dial('st', 'ph', 5.5), { type: { entry: 'pka', value: '5.5' } }],
  [pour('fd'), pour('fc'), put('p-dilute', 'slot:pick')],
  [pour('f1'), pour('f1'), pour('f1'), { type: { entry: 'n', value: '0.03' } }],
  [pour('r1'), pour('r2'), put('p-r2', 'slot:pick')],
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

export const CHECKS = { phOf, pct, ACETIC, METHYL_RED, SEALED, WANTED_PH, DILUTE, STRONG, FLASK, TANK_MOL, RATIOS, TOL_PKA, U, GUESS };
