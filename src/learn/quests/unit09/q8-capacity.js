/**
 * Unit 9 · Bench 8 — pKa, Protonation and Capacity (q8-capacity)
 *
 * Verdigris's last bench, on the ph kit: the fraction strip (`ph-strip.js`, a flat graph painted only over the pH the dial has crossed), the
 * mixing flask of q7 (`ph-buffer.js`) and the beaker with a solid (`ph-solid.js`, `Ksp` from `engine/eqdata.js`). Eight stages, two clicks:
 * that a weak acid is the acid form at every pH, and that a buffer never runs out.
 *
 *   1  PREDICT: which form of acetic acid there is more of at pH 3 and at pH 6
 *   2  TEST: read the strip at both pH                                                              -> protonation state
 *   3  typed: the pH at which the indicator's two colour forms are equal                             -> indicator
 *   4  two buffers of one ratio and different amounts; the same pour of acid; which holds better      -> buffer capacity
 *   5  pour acid into a buffer until it is used up, then type how many pours a larger flask takes
 *   6  three flasks of acid to acetate 1 : 1, 10 : 1 and 100 : 1; the same pour of base; which holds best
 *   7  acid on magnesium hydroxide and on silver chloride: which dissolves more (qualitative)          -> pH and solubility
 *   8  a sealed strip of three acids: which makes the best buffer at pH 4.5
 *
 * Every figure is `engine/phdata.js` (fractions, bufferState) or `eqdata.js` (KSP). Pays no XP; writes no Submission.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  phTable, selectorFixture, pieceIn, dialValue, note, tag, mixFixture, mixRead, stripFixture, stripRead, solidFixture, solidRead
} from '../../table/kits/ph.js';
import { ACIDS, INDICATORS, bufferState, fractions, fmt, pOf } from '../../engine/phdata.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bindicator\b/i, introducedAt: 3 },
  { term: /\bbuffer capacity\b/i, introducedAt: 4 }
];

/** The words of earlier benches this bench uses: pKa and acetic acid (q3-weak), buffer, acetate and conjugate base (q7-buffer). */
export const BUILDS_ON = ['unit09/q3-weak', 'unit09/q7-buffer'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit09/q8-capacity';
const GUESS = {
  acid: 'Acetic acid at both pH 3 and 6',
  right: 'Acetic acid at pH 3, acetate at pH 6',
  wrong: 'Acetate at pH 3, acetic acid at pH 6',
  base: 'Acetate at both pH 3 and 6'
};
const S2_OPTIONS = ['Acetic acid at both', 'Acetic acid at 3, acetate at 6', 'Acetate at 3, acetic acid at 6', 'Acetate at both', ' '];

/* ---------------------------------------------------------------- what each stage holds (inputs; every figure shown is the planner's) */

const Ka = ACIDS.acetic.Ka;
const U = 1e-4;
const PKA = pOf(Ka);
const ACETIC = { name: 'Acetic acid', pKa: PKA, HA: 'CH₃COOH', A: 'CH₃COO⁻' };
const RED = INDICATORS.methylRed;
const METHYL_RED = { name: 'Methyl red', pKa: RED.pKa, HA: 'red form', A: 'yellow form' };
/** Stage 8: three sealed acids, from the tables: hydrofluoric acid, acetic acid and hydrocyanic acid. */
const SEALED = [
  { name: 'Acid X', pKa: pOf(ACIDS.hf.Ka), HA: 'HX', A: 'X⁻' },
  { name: 'Acid Y', pKa: PKA, HA: 'HY', A: 'Y⁻' },
  { name: 'Acid Z', pKa: pOf(ACIDS.hcn.Ka), HA: 'HZ', A: 'Z⁻' }
];
const WANTED_PH = 4.5;
/** Stage 4: the same ratio at two strengths; stage 5: the pour that uses up a flask, and the larger flask; stage 6: three ratios. */
const DILUTE = { ha: 10, a: 10 };
const STRONG = { ha: 100, a: 100 };
const SMALL = { ha: 40, a: 40 };
const LARGE = { ha: 120, a: 120 };
const POUR5 = 5;
const RATIOS = [{ id: 'r1', title: '1 : 1', ha: 100, a: 100 }, { id: 'r2', title: '10 : 1', ha: 182, a: 18 }, { id: 'r3', title: '100 : 1', ha: 198, a: 2 }];
const SOLID = 40;
const TOL_PKA = 0.15;

/** The planner's reading of a flask of `ha` acetic acid and `a` acetate spheres after pours. */
function read(ha, a, na = 0, nb = 0, per = 10) {
  return bufferState({ Ka, nHA: ha * U, nA: a * U, V: 0.1, nH: na * per * U, nOH: nb * per * U, vAdd: (na + nb) * 0.01 });
}
const phOf = (...x) => read(...x).pH;
const pct = (acid, pH) => { const f = Math.round(fractions(acid.pKa, pH).HA * 100); return [f, 100 - f]; };

function flaskAt(id, x, top, o, build = mixFixture) {
  const probe = build(id, { x, y: 0 }, o);
  return build(id, { x, y: top + probe.size.h / 2 }, o);
}
const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });
const pour = fixture => ({ run: fixture });

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Which Form?',
    choice: { slot: 'guess', options: ['acid', 'right', 'wrong', 'base'] },
    predict: true,
    noTour: true,
    prompt: 'Which form of acetic acid is there more of at pH 3, and which at pH 6?',
    widget,
    table: (() => {
      const s = flaskAt('clip', 58, 3, { acids: [ACETIC], start: 5, w: 108, plotH: 32, title: 'Acetic acid', noDials: true, hidePct: true }, stripFixture);
      return phTable({
        pieces: [
          note('acid', GUESS.acid, { x: 26, y: 12 }),
          note('right', GUESS.right, { x: 80, y: 12 }),
          note('wrong', GUESS.wrong, { x: 26, y: 34 }),
          note('base', GUESS.base, { x: 80, y: 34 })
        ],
        fixtures: [s.fixture],
        zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 58, y: 54 }, size: { w: 34, h: 14 } }] }
      }, { w: 116, h: Math.ceil(s.size.h) + 8 });
    })(),
    hints: [
      'Read all four options—predictions are ungraded.',
      'Compare pH 3 (acidic) with pH 6 (closer to neutral).',
      'Choose the outcome you want to test on the fraction strip next.'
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
    reward: { log: 'Prediction locked in.', title: 'Prediction Recorded', body: 'Next, slide the pH dial across the strip to see which form dominates at each pH.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-form',
    title: 'Reading the Strip',
    choice: { slot: 'pick', options: ['p-0', 'p-1', 'p-2', 'p-3'] },
    get prompt() { return guessLine('Which form of acetic acid has the higher percentage at pH 3, and which at pH 6?', recall(QUEST_KEY)); },
    widget,
    table: (() => {
      const s = flaskAt('st', 58, 2, { acids: [ACETIC], start: 5, w: 108, title: 'Acetic acid' }, stripFixture);
      return phTable({
        pieces: S2_OPTIONS.slice(0, 4).map((t, i) => tag(`p-${i}`, t, { x: 22 + (i % 2) * 34, y: 12 + Math.floor(i / 2) * 20 })),
        fixtures: [s.fixture],
        zones: { slots: [{ id: 'pick', label: 'Answer', at: { x: 90, y: 24 }, size: { w: 20, h: 12 } }] }
      }, { w: 116, h: s.size.h + 4 });
    })(),
    hints: [
      'Watch the two curves and percentages on the strip at pH 3 and pH 6.',
      'Compare the two percentages at the amber line at each pH.',
      'Compare the pH to acetic acid’s $\\text{p}K_a$, and see which form dominates on each side.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-1') return { ok: true };
      const [a3, b3] = pct(ACETIC, 3); const [a6, b6] = pct(ACETIC, 6);
      return { ok: false, msg: `At pH 3.0 the strip reads ${a3} percent acetic acid and ${b3} percent acetate; at pH 6.0 it reads ${a6} and ${b6}.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const [a3] = pct(ACETIC, 3); const [, b6] = pct(ACETIC, 6);
      const verdict = g === 'right' ? 'Your prediction held. ' : g ? 'Different from your prediction. ' : '';
      return {
        log: 'Acetic acid was the main form below its $\\text{p}K_a$ and acetate above it.',
        title: 'Acid and Base Forms',
        body: `${verdict}At pH 3 it is ${a3} percent acetic acid; at pH 6 it is ${b6} percent acetate. Below $\\text{p}K_a$ (${fmt(PKA, 2)}) the acid form dominates; above $\\text{p}K_a$ the base form dominates.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-indicator',
    title: 'An Indicator',
    briefing: 'An indicator is a weak acid whose acid form and base form have different colors.',
    prompt: 'At what pH is methyl red (which shifts from red to yellow) half red and half yellow?',
    widget,
    entry: { id: 'pka', label: 'pH', unit: '' },
    table: (() => {
      const s = flaskAt('st', 61, 2, { acids: [METHYL_RED], indicator: true, hidePct: true, start: 4, w: 114, title: 'Methyl red' }, stripFixture);
      return phTable({ fixtures: [s.fixture] }, { w: 122, h: s.size.h + 4 });
    })(),
    hints: [
      'Look at where the red and yellow curves meet on the fraction strip.',
      'Watch the heights of the red and yellow curves at the amber line as you slide the pH dial.',
      'Find the pH where the red and yellow curves cross at 50% each.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'pka');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      if (Math.abs(v - RED.pKa) <= TOL_PKA + 1e-9) return { ok: true };
      if (v < 2 || v > 8) return { ok: false, msg: 'The strip runs from pH 2 to pH 8.' };
      const [a, b] = pct(METHYL_RED, v);
      return { ok: false, msg: `At pH ${fmt(v, 1)}, the strip reads ${a} percent red form and ${b} percent yellow form.` };
    },
    get reward() {
      return {
        log: 'The two forms were equal at the indicator\'s $\\text{p}K_a$.',
        title: 'An Indicator',
        body: `The two forms are equal (50% each) at pH ${fmt(RED.pKa, 1)}. That crossing pH is methyl red’s $\\text{p}K_a$—red below, yellow above.`
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-amount',
    title: 'Two Concentrations',
    choice: { slot: 'pick', options: ['p-dilute', 'p-strong', 'p-same'] },
    briefing: 'Buffer capacity is how much acid or base a buffer can absorb before its pH changes significantly.',
    prompt: 'Which buffer holds its pH better against the same pour of acid?',
    widget,
    table: (() => {
      const a = flaskAt('fd', 29, 2, { title: '0.010 mol/L each', ...DILUTE, acidSph: POUR5, runLabel: 'Pour acid', pourNote: '5 acid / pour', w: 52, rows: 15 });
      const b = flaskAt('fc', 85, 2, { title: '0.10 mol/L each', ...STRONG, acidSph: POUR5, runLabel: 'Pour acid', pourNote: '5 acid / pour', w: 52, rows: 15 });
      return phTable({
        pieces: [
          tag('p-dilute', 'The 0.010 M flask', { x: 20, y: 18 }),
          tag('p-strong', 'The 0.10 M flask', { x: 52, y: 18 }),
          tag('p-same', 'Both the same', { x: 84, y: 18 })
        ],
        fixtures: [a.fixture, b.fixture],
        zones: { slots: [{ id: 'pick', label: 'Answer', at: { x: 56, y: 32 }, size: { w: 20, h: 12 } }] }
      }, { w: 114, h: a.size.h + 4 });
    })(),
    hints: [
      'Watch how much each buffer’s pH shifts after pouring acid.',
      'Compare each flask’s pH before and after the pour, and compare their particle counts.',
      'Compare how many particles of acetate each flask holds with how many particles of acid one pour adds.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-strong') return { ok: true };
      return { ok: false, msg: `After one pour, the 0.010 M buffer dropped from ${fmt(phOf(DILUTE.ha, DILUTE.a), 2)} to ${fmt(phOf(DILUTE.ha, DILUTE.a, 1, 0, POUR5), 2)}, while the 0.10 M buffer moved only from ${fmt(phOf(STRONG.ha, STRONG.a), 2)} to ${fmt(phOf(STRONG.ha, STRONG.a, 1, 0, POUR5), 2)}.` };
    },
    get reward() {
      return {
        log: 'The stronger buffer took the same pour with far less change.',
        title: 'Buffer Capacity',
        body: `The same pour dropped the dilute buffer to ${fmt(phOf(DILUTE.ha, DILUTE.a, 1, 0, POUR5), 2)}, while the concentrated one moved only to ${fmt(phOf(STRONG.ha, STRONG.a, 1, 0, POUR5), 2)}. Higher concentrations give greater buffer capacity.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-limit',
    title: 'The Limit',
    prompt: 'How many pours of acid can the second flask take before its acetate is used up?',
    widget,
    entry: { id: 'n', label: 'Pours', unit: '' },
    table: (() => {
      const a = flaskAt('f1', 29, 2, { title: 'Flask 1', ...SMALL, acidSph: POUR5, w: 52, rows: 16, showCounts: true, showLimit: true, runLabel: 'Pour acid', pourNote: '5 acid / pour' });
      const b = flaskAt('f2', 85, 2, { title: 'Flask 2', ...LARGE, w: 52, rows: 16, pour: false, showCounts: true });
      return phTable({ fixtures: [a.fixture, b.fixture] }, { w: 114, h: a.size.h + 4 });
    })(),
    hints: [
      'Watch Flask 1’s acetate count drop with each pour, and look at Flask 2’s starting acetate count.',
      'Compare how much acetate Flask 2 starts with compared to Flask 1.',
      'Buffer capacity scales directly with how much acetate is available to neutralize the acid.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'n');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      const want = LARGE.a / POUR5;
      if (Math.abs(v - want) <= 1) return { ok: true };
      return { ok: false, msg: `${fmt(v, 0)} pours add ${fmt(v * POUR5, 0)} particles of acid, while Flask 2 holds ${LARGE.a} particles of acetate.` };
    },
    get reward() {
      const k = SMALL.a / POUR5;
      return {
        log: 'A buffer is spent when the component that neutralizes the pour runs out.',
        title: 'The Limit',
        body: `Flask 1’s ${SMALL.a} particles of acetate lasted ${k} pours, so Flask 2’s ${LARGE.a} particles takes ${LARGE.a / POUR5}. A buffer fails once either component runs out.`
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-ratio',
    title: 'Three Ratios',
    choice: { slot: 'pick', options: ['p-r0', 'p-r1', 'p-r2'] },
    prompt: 'Which ratio of acetic acid to acetate holds its pH best?',
    widget,
    table: (() => {
      const fl = RATIOS.map((r, i) => flaskAt(r.id, 25 + i * 48, 2, { title: r.title, ha: r.ha, a: r.a, reagent: 'base', runLabel: 'Pour base', pourNote: '10 base / pour', w: 44, rows: 27 }));
      return phTable({
        pieces: [
          tag('p-r0', '1 : 1', { x: 24, y: 18 }),
          tag('p-r1', '10 : 1', { x: 54, y: 18 }),
          tag('p-r2', '100 : 1', { x: 84, y: 18 })
        ],
        fixtures: fl.map(f => f.fixture),
        zones: { slots: [{ id: 'pick', label: 'Holds best, acid : acetate', at: { x: 114, y: 18 }, size: { w: 20, h: 12 } }] }
      }, { w: 146, h: fl[0].size.h + 4 });
    })(),
    hints: [
      'Watch how far each flask’s pH shifts after pouring base.',
      'Compare how much each flask’s pH shifts after one pour of base.',
      'Check which ratio keeps plenty of both acid and conjugate base available.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-r0') return { ok: true };
      const idx = c.id === 'p-r1' ? 1 : 2;
      const s = RATIOS[idx];
      return { ok: false, msg: `After pouring base, the ${s.title} flask moved from ${fmt(phOf(s.ha, s.a), 2)} to ${fmt(phOf(s.ha, s.a, 0, 1), 2)}, while the ${RATIOS[0].title} flask moved only from ${fmt(phOf(RATIOS[0].ha, RATIOS[0].a), 2)} to ${fmt(phOf(RATIOS[0].ha, RATIOS[0].a, 0, 1), 2)}.` };
    },
    get reward() {
      const mv = r => phOf(r.ha, r.a, 0, 1) - phOf(r.ha, r.a);
      return {
        log: 'The flask with equal amounts of both components held best.',
        title: 'The Best Ratio',
        body: `The 1 : 1 buffer shifted least (${fmt(mv(RATIOS[0]), 2)} vs ${fmt(mv(RATIOS[1]), 2)} and ${fmt(mv(RATIOS[2]), 2)}). Buffers hold best closest to a 1 : 1 ratio, and each tenfold ratio shift moves pH by 1 ($\\text{pH} = \\text{p}K_a + \\log\\frac{\\text{base}}{\\text{acid}}$).`
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-choose',
    title: 'Choosing an Acid',
    choice: { slot: 'pick', options: ['p-x', 'p-y', 'p-z'] },
    prompt: `With each acid’s $\\text{p}K_a$ hidden, which acid makes the best buffer at pH ${fmt(WANTED_PH, 1)}?`,
    widget,
    table: (() => {
      const s = flaskAt('st', 66, 2, { acids: SEALED, start: 5, w: 124, title: 'Hidden-pKa acids' }, stripFixture);
      return phTable({
        pieces: [
          tag('p-x', 'Acid X', { x: 24, y: 18 }),
          tag('p-y', 'Acid Y', { x: 54, y: 18 }),
          tag('p-z', 'Acid Z', { x: 84, y: 18 })
        ],
        fixtures: [s.fixture],
        zones: { slots: [{ id: 'pick', label: 'Answer', at: { x: 110, y: 18 }, size: { w: 20, h: 12 } }] }
      }, { w: 132, h: s.size.h + 4 });
    })(),
    hints: [
      'Look at the acid and base percentages for Acids X, Y, and Z at pH 4.5.',
      'Compare the percentages of the two forms of each acid at pH 4.5.',
      'A buffer needs plenty of both forms, so look for the acid whose two percentages are closest.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-y') return { ok: true };
      const idx = c.id === 'p-x' ? 0 : 2;
      const a = SEALED[idx]; const y = SEALED[1];
      const [x1, x2] = pct(a, WANTED_PH); const [y1, y2] = pct(y, WANTED_PH);
      return { ok: false, msg: `At pH ${fmt(WANTED_PH, 1)}, ${a.name} reads ${x1} percent acid form and ${x2} percent base form, while ${y.name} reads ${y1} and ${y2}.` };
    },
    get reward() {
      const [y1, y2] = pct(SEALED[1], WANTED_PH);
      return {
        log: 'The best buffer came from the acid whose $\\text{p}K_a$ was nearest the target pH.',
        title: 'Choosing an Acid',
        body: `Acid Y: at pH ${fmt(WANTED_PH, 1)} it is ${y1} percent acid form and ${y2} percent base form. Pick an acid whose $\\text{p}K_a$ is closest to your target pH.`
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-solubility',
    title: 'pH and Solubility',
    choice: { slot: 'pick', options: ['p-mg', 'p-ag', 'p-both'] },
    prompt: 'When acid runoff hits these two minerals from the fort’s walls, which solid dissolves more?',
    widget,
    table: (() => {
      const b1 = flaskAt('mg', 30, 2, { salt: 'Mg_OH_2', basic: true, w: 54, wh: 32, title: '$\\ce{Mg(OH)2}$' }, solidFixture);
      const b2 = flaskAt('ag', 88, 2, { salt: 'AgCl', basic: false, w: 54, wh: 32, title: '$\\ce{AgCl}$' }, solidFixture);
      return phTable({
        pieces: [
          tag('p-mg', '$\\ce{Mg(OH)2}$', { x: 22, y: 18 }),
          tag('p-ag', '$\\ce{AgCl}$', { x: 54, y: 18 }),
          tag('p-both', 'Both equally', { x: 86, y: 18 })
        ],
        fixtures: [b1.fixture, b2.fixture],
        zones: { slots: [{ id: 'pick', label: 'Answer', at: { x: 58, y: 34 }, size: { w: 20, h: 12 } }] }
      }, { w: 118, h: b1.size.h + 4 });
    })(),
    hints: [
      'Watch the solid counts and dissolved ions in both beakers after pouring acid.',
      'Compare how much solid remains in $\\ce{Mg(OH)2}$ and in $\\ce{AgCl}$ after adding acid.',
      'Acid reacts with the basic $\\ce{OH-}$ ions from $\\ce{Mg(OH)2}$, pulling more solid into solution; $\\ce{Cl-}$ does not react with acid.'
    ],
    check(state) {
      const m = solidRead(state.table, 'mg');
      const a = solidRead(state.table, 'ag');
      if (m.n === 0 || a.n === 0) return { ok: false, notYet: true, msg: 'Pour acid into both beakers first.' };
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-mg') return { ok: true };
      return { ok: false, msg: `After pouring acid, $\\ce{Mg(OH)2}$ has ${m.left} units of solid left and $\\ce{AgCl}$ has ${a.left} units left.` };
    },
    reward: {
      log: 'Acid dissolves $\\ce{Mg(OH)2}$ more, while $\\ce{AgCl}$ stays unchanged.',
      title: 'pH and Solubility',
      body: '$\\ce{OH-}$ reacts with the added acid and makes water, pulling more $\\ce{Mg(OH)2}$ into solution. $\\ce{Cl-}$ does not react with acid, so $\\ce{AgCl}$ stays solid.',
      last: true
    }
  }
];

export const DEBRIEF = {
  title: '$\\text{p}K_a$, Protonation and Capacity',
  body: 'An acid keeps its $\\ce{H+}$ below its $\\text{p}K_a$ and loses its $\\ce{H+}$ above it. A buffer holds best near its $\\text{p}K_a$, and its capacity grows with concentration.'
};

export const SOLUTIONS = [
  [put('right', 'slot:guess')],
  [dial('st', 'ph', 3), dial('st', 'ph', 6), put('p-1', 'slot:pick')],
  [dial('st', 'ph', 6), { type: { entry: 'pka', value: '5.1' } }],
  [pour('fd'), pour('fc'), put('p-strong', 'slot:pick')],
  [pour('f1'), { type: { entry: 'n', value: '24' } }],
  [pour('r1'), pour('r2'), pour('r3'), put('p-r0', 'slot:pick')],
  [dial('st', 'ph', 4.5), dial('st', 'acid', 2), put('p-y', 'slot:pick')],
  [pour('mg'), pour('ag'), put('p-mg', 'slot:pick')]
];

export const MISSES = [
  [],
  [dial('st', 'ph', 3), dial('st', 'ph', 6), put('p-0', 'slot:pick')],
  [{ type: { entry: 'pka', value: '5.5' } }],
  [pour('fd'), pour('fc'), put('p-dilute', 'slot:pick')],
  [{ type: { entry: 'n', value: '8' } }],
  [pour('r1'), pour('r2'), put('p-r1', 'slot:pick')],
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

export const CHECKS = {
  read, phOf, pct, ACETIC, METHYL_RED, SEALED, WANTED_PH, DILUTE, STRONG, SMALL, LARGE, POUR5, RATIOS, TOL_PKA, GUESS, S2_OPTIONS, mixRead, stripRead
};
