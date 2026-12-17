/**
 * Unit 9 · Bench 7 — Buffers (q7-buffer)
 *
 * Verdigris's buffer bench, on the ph kit's mixing flask (`table/kits/ph-buffer.js`): a 100 mL flask with a window of spheres (one is
 * 0.1 mmol), a built-in pH meter and a Pour key. A pour is counted from `engine/phdata.js` `bufferState` (exact charge balance), and the
 * window rings the spheres that caught it. Eight stages and ONE click: the belief that acid added to any solution moves its pH, or that a
 * buffer cancels the acid so the pH does not move at all.
 *
 *   1  PREDICT: acid into water and into acetic acid with sodium acetate; which pH moves more?
 *   2  TEST: pour the same acid into both and compare the readings                                        -> buffer
 *   3  BUILD: set what the flask holds so it resists both an acid and a base pour                          -> conjugate base
 *   4  pour acid into the mixture and say which member takes it up (counted from the window)
 *   5  typed: the pH of a flask with no meter from its acetate and acetic acid spheres                      -> Henderson-Hasselbalch
 *   6  typed: the ratio of acetate to acetic acid that gives pH 4.40
 *   7  pour base into the mixture and say how the pH changes (a direction, the size is not worked out)
 *   8  three sealed flasks: pour acid and base into each and name the one that is not a buffer
 *
 * Every figure is the planner's. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  phTable, selectorFixture, plaqueFixture, note, tag, pieceIn, dialValue, mixFixture, mixRead,
  transferParts, transferRead, H_INK, ACID_INK, BASE_INK
} from '../../table/kits/ph.js';
import { ACIDS, bufferState, fmt, pOf } from '../../engine/phdata.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bbuffer\b/i, introducedAt: 2 },
  { term: /\bHenderson.Hasselbalch\b/i, introducedAt: 5 }
];

/** The words of earlier benches this bench uses: acetic acid, Ka, pKa and ionization (q3-weak). */
export const BUILDS_ON = ['unit09/q3-weak'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit09/q7-buffer';
const GUESS = {
  water: 'The water flask moves more',
  mix: 'The acetic acid and sodium acetate flask moves more',
  same: 'Both move the same',
  none: 'Neither flask moves'
};

/* ---------------------------------------------------------------- what each flask holds (inputs; every figure shown is the planner's) */

const Ka = ACIDS.acetic.Ka;
const U = 1e-4;
const V = 0.1;
const PER = 10; // particles of acid or base one press pours
const PLATE_PKA = pOf(Ka);

/** The planner's reading of a flask of `ha` acetic acid and `a` acetate spheres after `na` acid and `nb` base pours of `per` spheres. */
function read(ha, a, na = 0, nb = 0, { per = PER, Kax = Ka, v = V } = {}) {
  return bufferState({ Ka: Kax, nHA: ha * U, nA: a * U, V: v, nH: na * per * U, nOH: nb * per * U, vAdd: (na + nb) * 0.01 });
}
const ph = (...x) => read(...x).pH;
const MIX = { ha: 100, a: 100 };
/** Stage 4's proton bench: the acid poured in carries a proton; two particles of the buffer could take it. */
const BENCH_BUFFER = { goal: { from: 'h3o', to: 'a' }, mols: [
  { key: 'h3o', label: 'H₃O⁺', ink: H_INK, ink2: '#7d8b97', hs: 3, gives: true, lost: 'H₂O', gained: 'H₃O⁺' },
  { key: 'ha', label: 'CH₃COOH', ink: ACID_INK, ink2: ACID_INK, hs: 4, gives: false, lost: 'CH₃COOH', gained: 'CH₃COOH₂⁺' },
  { key: 'a', label: 'CH₃COO⁻', ink: BASE_INK, ink2: ACID_INK, hs: 3, gives: false, lost: 'CH₃COO⁻', gained: 'CH₃COOH' }] };
/** Stage 5 and 6: two reference flasks (1 : 1 and 10 : 1) and, on stage 5, a flask of 3 : 1 that has no meter. */
const REF1 = { ha: 100, a: 100 };
const REF2 = { ha: 10, a: 100 };
const TYPED = { ha: 50, a: 150 };
const TARGET = 4.40;
const LEVELS = [0, 25, 50, 100];
const MOVE_OK = 0.5;
const TOL_PH = 0.03;

/** A flask whose top edge stands at `top`: the builder wants its centre, which depends on its height. */
function flaskAt(id, x, top, o) {
  const probe = mixFixture(id, { x, y: 0 }, o);
  return mixFixture(id, { x, y: top + probe.size.h / 2 }, o);
}

const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });
const pour = fixture => ({ run: fixture });

const S2_OPTIONS = ['The water flask', 'The acetic acid and sodium acetate flask', 'Both the same', ' '];

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Which Moves More?',
    choice: { slot: 'guess', options: ['water', 'mix', 'same', 'none'] },
    predict: true,
    noTour: true,
    prompt: 'When the same drop of acid is added to water and to acetic acid with sodium acetate, which pH changes more?',
    widget,
    table: (() => {
      const w = flaskAt('fw', 32, 3, { title: 'Water', ha: 0, a: 0, pour: false, meter: false, rows: 14, w: 56 });
      const m = flaskAt('fm', 92, 3, { title: 'Acetic acid + sodium acetate', ...MIX, pour: false, meter: false, rows: 14, w: 56 });
      return phTable({
        pieces: [
          note('water', GUESS.water, { x: 26, y: 12 }),
          note('mix', GUESS.mix, { x: 80, y: 12 }),
          note('same', GUESS.same, { x: 26, y: 34 }),
          note('none', GUESS.none, { x: 80, y: 34 })
        ],
        fixtures: [w.fixture, m.fixture],
        zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 62, y: 54 }, size: { w: 36, h: 14 } }] }
      }, { w: 124, h: 68 });
    })(),
    hints: [
      'Read all four options—predictions are ungraded.',
      'Compare what each flask contains before any acid is added.',
      'Choose the outcome you want to test when you pour acid next.'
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
    reward: { log: 'Prediction locked in.', title: 'Prediction Recorded', body: 'Next, pour the same acid into both flasks and compare their pH.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-pour',
    title: 'The Same Acid, Two Flasks',
    choice: { slot: 'pick', options: ['p-water', 'p-mix', 'p-same'] },
    get prompt() { return guessLine('When you pour acid into both flasks, which flask’s pH changes more?', recall(QUEST_KEY)); },
    widget,
    table: (() => {
      const w = flaskAt('fw', 29, 3, { title: 'Water', ha: 0, a: 0, w: 52, rows: 15 });
      const m = flaskAt('fm', 85, 3, { title: 'Acetic acid with sodium acetate', ...MIX, w: 52, rows: 15 });
      return phTable({
        pieces: [
          tag('p-water', S2_OPTIONS[0], { x: 20, y: 20 }),
          tag('p-mix', S2_OPTIONS[1], { x: 52, y: 20 }),
          tag('p-same', S2_OPTIONS[2], { x: 84, y: 20 })
        ],
        fixtures: [w.fixture, m.fixture],
        zones: { slots: [{ id: 'pick', label: 'Answer', at: { x: 56, y: 34 }, size: { w: 20, h: 12 } }] }
      }, { w: 114, h: w.size.h + 6 });
    })(),
    hints: [
      'Watch the pH readout on both flasks before and after pouring acid.',
      'Compare the pH each flask read before the pour with the pH it reads after.',
      'Look at how many particles change in each window while the acid goes in.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-water') return { ok: true };
      const w = read(0, 0, 1); const m = read(MIX.ha, MIX.a, 1);
      return { ok: false, msg: `After one pour, water jumped from ${fmt(read(0, 0).pH, 2)} to ${fmt(w.pH, 2)}, while the mixture moved only from ${fmt(read(MIX.ha, MIX.a).pH, 2)} to ${fmt(m.pH, 2)}.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const w = read(0, 0, 1).pH; const m = read(MIX.ha, MIX.a, 1).pH;
      const verdict = g === 'water' ? 'Water changed more, as predicted. ' : g ? 'Water changed more. ' : '';
      return {
        log: 'The water flask moved far more than the acetic acid and sodium acetate flask.',
        title: 'A Buffer',
        body: `${verdict}Water dropped from ${fmt(read(0, 0).pH, 2)} to ${fmt(w, 2)}, while the mixture moved only from ${fmt(read(MIX.ha, MIX.a).pH, 2)} to ${fmt(m, 2)}. A weak acid mixed with its conjugate base is a buffer.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-build',
    title: 'Building a Buffer',
    prompt: 'What combination in the flask holds its pH steady against both added acid and added base?',
    widget,
    table: (() => {
      const f = flaskAt('fb', 70, 2, { title: 'Your flask', build: true, levels: LEVELS, reagent: 'dial', rows: 5, w: 132 });
      return phTable({ fixtures: [f.fixture] }, { w: 140, h: f.size.h + 4 });
    })(),
    hints: [
      'Watch how much the pH shifts when acid or base is poured into different mixtures.',
      'Compare the pH after each pour with the pH before it, for several settings.',
      'Compare a flask with only one substance to a flask with both.'
    ],
    check(state) {
      const r = mixRead(state.table, 'fb');
      const acid = ph(r.ha0, r.a0, 1) - ph(r.ha0, r.a0); const base = ph(r.ha0, r.a0, 0, 1) - ph(r.ha0, r.a0);
      if (Math.abs(acid) < MOVE_OK && Math.abs(base) < MOVE_OK && r.ha0 + r.a0 > 0) return { ok: true };
      return { ok: false, msg: `With ${r.ha0} acetic acid and ${r.a0} acetate, pH starts at ${fmt(ph(r.ha0, r.a0), 2)} and jumps to ${fmt(ph(r.ha0, r.a0, 1), 2)} with acid and ${fmt(ph(r.ha0, r.a0, 0, 1), 2)} with base.` };
    },
    get reward() {
      return {
        log: 'Only a flask holding both acetic acid and acetate held its pH against acid and against base.',
        title: 'Both Components',
        body: 'The flask resisted both pours only when it held both acetic acid and its conjugate base, acetate: the acid neutralizes added base, and the conjugate base neutralizes added acid.'
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-acid',
    title: 'Who Accepts the Acid',
    prompt: 'Which particle in the buffer accepts the protons of the added acid?',
    widget,
    // The graded answer is where the proton is carried on the bench; the flask shows what the pour did.
    table: (() => {
      const f = flaskAt('fm', 30, 3, { title: 'Acetic acid with sodium acetate', ...MIX, showCounts: true, w: 54, rows: 20 });
      const b = transferParts('bench', { x: 104, y: 40 }, BENCH_BUFFER);
      return phTable({
        pieces: b.pieces,
        fixtures: [f.fixture, b.fixture],
        zones: { slots: b.slots }
      }, { w: 150, h: 80 });
    })(),
    hints: [
      'Watch the acetate and acetic acid counts in the window after pouring acid.',
      'Compare the acetic acid and acetate counts before and after adding acid.',
      'The particle whose count drops is the one accepting protons from the added acid.'
    ],
    check(state) {
      const r = transferRead(state.table, 'bench');
      if (!r.moved) return { ok: false, notYet: true, msg: 'Drag the proton onto the particle that takes it.' };
      if (r.right) return { ok: true };
      const m = read(MIX.ha, MIX.a, 1);
      return { ok: false, msg: `After one pour, the window holds ${Math.round(m.A / U)} acetate and ${Math.round(m.HA / U)} acetic acid (started at 100 each); move the proton to the particle that gained it.` };
    },
    get reward() {
      const m = read(MIX.ha, MIX.a, 1);
      return {
        log: 'The acetate caught the added acid.',
        title: 'Acid Taken Up',
        body: `Acetate caught the ${PER} added acid units: acetate fell to ${Math.round(m.A / U)} and acetic acid rose to ${Math.round(m.HA / U)}. The conjugate base absorbs added acid, keeping the pH steady.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-hh',
    title: 'The pH of a Mixture',
    briefing: 'When a buffer has equal amounts of weak acid and conjugate base, $\\text{pH} = \\text{p}K_a$. More generally, $\\text{pH} = \\text{p}K_a + \\log\\frac{\\text{base}}{\\text{acid}}$—the Henderson–Hasselbalch equation.',
    prompt: 'What is the pH of the unmetered flask (to one decimal place)?',
    widget,
    entry: { id: 'ph', label: 'pH', unit: '' },
    table: (() => {
      const a = flaskAt('f1', 36, 2, { title: '100 acetic acid, 100 acetate', ...REF1, pour: false, showCounts: true, w: 66, rows: 7 });
      const b = flaskAt('f2', 106, 2, { title: '10 acetic acid, 100 acetate', ...REF2, pour: false, showCounts: true, w: 66, rows: 7 });
      const top2 = Math.ceil(a.size.h) + 4;
      const c = flaskAt('f3', 36, top2, { title: 'No meter', ...TYPED, pour: false, meter: false, showCounts: true, w: 66, rows: 7 });
      const totalH = Math.ceil(top2 + c.size.h) + 3;
      return phTable({
        fixtures: [a.fixture, b.fixture, c.fixture, plaqueFixture('plate', 'Acetic acid', { x: 106, y: top2 + c.size.h / 2 }, [`$\\text{p}K_a = ${fmt(PLATE_PKA, 2)}$`], { w: 66 })]
      }, { w: 142, h: totalH });
    })(),
    hints: [
      'Look at the particle counts and pH readings on the two metered flasks.',
      'Look at the ratio of acetate to acetic acid in each flask and how it shifts the pH from $\\text{p}K_a$.',
      'Use $\\text{pH} = \\text{p}K_a + \\log\\frac{\\text{acetate}}{\\text{acetic acid}}$ in Calc.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ph');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      const want = ph(TYPED.ha, TYPED.a);
      if (Math.abs(v - want) <= 0.06) return { ok: true };
      const r1 = fmt(ph(REF1.ha, REF1.a), 2); const r2 = fmt(ph(REF2.ha, REF2.a), 2);
      if (Math.abs(v - (2 * PLATE_PKA - want)) <= 0.05) return { ok: false, msg: `${fmt(v, 2)} is below the ${r1} that the 100 and 100 flask reads, yet this flask holds ${TYPED.a} acetate and ${TYPED.ha} acetic acid.` };
      if (Math.abs(v - PLATE_PKA) <= 0.04) return { ok: false, msg: `${fmt(v, 2)} is what the 100 and 100 flask reads; this flask holds ${TYPED.a} acetate and ${TYPED.ha} acetic acid.` };
      return { ok: false, msg: `The flasks beside it read ${r1} and ${r2}; this flask has ${TYPED.a} acetate and ${TYPED.ha} acetic acid, so pH ${fmt(v, 2)} does not fit.` };
    },
    get reward() {
      const lg = Math.log10(TYPED.a / TYPED.ha);
      return {
        log: 'The pH is the $\\text{p}K_a$ plus the log of acetate over acetic acid.',
        title: 'Henderson–Hasselbalch',
        body: `With 3 times as much acetate as acetic acid, the pH sits ${fmt(lg, 2)} above $\\text{p}K_a$ (${fmt(PLATE_PKA, 2)}) at ${fmt(ph(TYPED.ha, TYPED.a), 2)}. This rule, $\\text{pH} = \\text{p}K_a + \\log\\frac{\\text{base}}{\\text{acid}}$, is the Henderson–Hasselbalch equation.`
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-target',
    title: 'Making a Target pH',
    briefing: {
      speaker: 'Vess',
      body: 'To solve $\\text{pH} = \\text{p}K_a + \\log\\frac{\\text{base}}{\\text{acid}}$ backwards, find how far the target pH sits from $\\text{p}K_a$, then raise 10 to that power.'
    },
    prompt: `What decimal ratio of acetate to acetic acid gives a pH of ${fmt(TARGET, 2)}?`,
    widget,
    entry: { id: 'ratio', label: '$\\frac{\\text{acetate}}{\\text{acetic acid}}$ (decimal)', unit: '' },
    table: (() => {
      const a = flaskAt('f1', 32, 2, { title: '100 acetic acid, 100 acetate', ...REF1, pour: false, showCounts: true, w: 58, rows: 11 });
      const b = flaskAt('f2', 94, 2, { title: '10 acetic acid, 100 acetate', ...REF2, pour: false, showCounts: true, w: 58, rows: 11 });
      return phTable({
        fixtures: [a.fixture, b.fixture, plaqueFixture('plate', 'Acetic acid', { x: 63, y: 64 }, [`$\\text{p}K_a = ${fmt(PLATE_PKA, 2)}$`, `Target pH ${fmt(TARGET, 2)}`], { w: 116 })]
      }, { w: 126, h: 78 });
    })(),
    hints: [
      'Look at the $\\text{p}K_a$ and target pH on the plate alongside the two reference flasks.',
      'Since the target pH is below $\\text{p}K_a$, you need less acetate than acetic acid (a ratio below 1).',
      'Subtract $\\text{p}K_a$ from the target pH, then raise 10 to that power to get the ratio.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ratio');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      if (!(v > 0)) return { ok: false, msg: 'A ratio of concentrations must be greater than zero.' };
      const got = ph(100, 100 * v);
      if (Math.abs(got - TARGET) <= TOL_PH) return { ok: true };
      return { ok: false, msg: `A flask with ${v} acetate per acetic acid reads ${fmt(got, 2)}, while the target is ${fmt(TARGET, 2)}.` };
    },
    get reward() {
      const r = Math.pow(10, TARGET - PLATE_PKA);
      return {
        log: 'The ratio comes from the distance below the $\\text{p}K_a$.',
        title: 'Working Backwards',
        body: `pH ${fmt(TARGET, 2)} is ${fmt(PLATE_PKA - TARGET, 2)} below $\\text{p}K_a$, so $\\frac{\\text{acetate}}{\\text{acetic acid}} = 10^{-${fmt(PLATE_PKA - TARGET, 2)}} \\approx ${fmt(r, 2)}$.`
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-base',
    title: 'Base Into the Mixture',
    choice: { slot: 'pick', options: ['p-lot', 'p-little', 'p-falls', 'p-same'] },
    prompt: 'What happens to the buffer\'s pH when base is poured in?',
    widget,
    table: (() => {
      const f = flaskAt('fm', 53, 3, { title: 'Acetic acid with sodium acetate', ...MIX, reagent: 'base', showCounts: true, w: 98, rows: 7 });
      return phTable({
        pieces: [
          tag('p-lot', 'Rises a lot', { x: 24, y: 12 }),
          tag('p-little', 'Rises a little', { x: 54, y: 12 }),
          tag('p-falls', 'Falls', { x: 24, y: 32 }),
          tag('p-same', 'Stays the same', { x: 54, y: 32 })
        ],
        fixtures: [f.fixture],
        zones: { slots: [{ id: 'pick', label: 'Answer', at: { x: 84, y: 24 }, size: { w: 20, h: 12 } }] }
      }, { w: 106, h: 60 });
    })(),
    hints: [
      'Watch the pH readout and particle counts before and after pouring base.',
      'Compare the pH before and after the pour, along with the counts in the window.',
      'Notice whether the pH stays strictly unchanged or shifts slightly compared to plain water.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-little') return { ok: true };
      const m = read(MIX.ha, MIX.a, 0, 1);
      return { ok: false, msg: `The pH rose slightly by 0.09 (from ${fmt(read(MIX.ha, MIX.a).pH, 2)} to ${fmt(m.pH, 2)})—a small rise, not zero.` };
    },
    get reward() {
      const m = read(MIX.ha, MIX.a, 0, 1);
      return {
        log: 'The acetic acid took up the added base and the pH rose a little.',
        title: 'Base Taken Up',
        body: `Acetic acid donated protons to the added base, falling from ${MIX.ha} to ${Math.round(m.HA / U)} while acetate rose to ${Math.round(m.A / U)}. The pH rose only from ${fmt(read(MIX.ha, MIX.a).pH, 2)} to ${fmt(m.pH, 2)}.`
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-half-equiv',
    title: 'Halfway to Equivalence',
    briefing: 'When a weak acid ($\\ce{HA}$) meets half as many moles of strong base ($\\ce{OH-}$), half the $\\ce{HA}$ becomes its conjugate base $\\ce{A-}$, forming a buffer with $[\\ce{HA}] = [\\ce{A-}]$ and $\\text{pH} = \\text{p}K_a$.',
    prompt: 'What is the pH when 50 particles of $\\ce{NaOH}$ (5 pours) are added to 100 particles of $\\ce{CH3COOH}$?',
    widget,
    entry: { id: 'ph', label: 'pH at 2:1 ratio', unit: '' },
    table: (() => {
      const f = flaskAt('fm', 36, 3, { title: '$\\ce{CH3COOH}$ (100 particles)', ha: 100, a: 0, reagent: 'base', meter: false, showCounts: true, w: 66, rows: 15 });
      return phTable({
        fixtures: [
          f.fixture,
          plaqueFixture('plate', 'Acetic acid', { x: 98, y: 36 }, [`$\\text{p}K_a = ${fmt(PLATE_PKA, 2)}$`, '1 pour = 10 particles $\\ce{NaOH}$'], { w: 50 })
        ]
      }, { w: 126, h: Math.ceil(f.size.h) + 6 });
    })(),
    hints: [
      'Watch the $\\ce{CH3COOH}$ and $\\ce{CH3COO-}$ counts in the window after 5 pours of $\\ce{NaOH}$.',
      'Compare the acetic acid and acetate counts in the window with the $\\text{p}K_a$ on the plate.',
      'When $[\\ce{HA}] = [\\ce{A-}]$, $\\log\\frac{[\\ce{A-}]}{[\\ce{HA}]} = 0$, so Henderson–Hasselbalch gives $\\text{pH} = \\text{p}K_a$.'
    ],
    check(state) {
      const r = mixRead(state.table, 'fm');
      if (r.nb === 0) return { ok: false, notYet: true, msg: 'Pour 50 particles of $\\ce{NaOH}$ (5 pours) first.' };
      if (r.nb === 10) return { ok: false, msg: '10 pours is a 1:1 ratio (equivalence), where all $\\ce{CH3COOH}$ becomes $\\ce{CH3COO-}$ (pH 8.72); the prompt asks for 2:1.' };
      if (r.nb !== 5) return { ok: false, msg: `You poured ${r.nb * PER} particles of $\\ce{NaOH}$ (${r.nb} pours); 50 particles (5 pours) gives a 2:1 ratio with 100 particles of $\\ce{CH3COOH}$.` };
      const v = entryNumber(state.table, 'ph');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type the pH in the field.' };
      const want = ph(50, 50);
      if (Math.abs(v - want) <= TOL_PH) return { ok: true };
      if (Math.abs(v - 7) <= 0.1) return { ok: false, msg: 'At 2:1, equal amounts of $\\ce{CH3COOH}$ and $\\ce{CH3COO-}$ form a buffer; the pH equals $\\text{p}K_a$, not 7.00.' };
      if (Math.abs(v - 8.72) <= 0.1) return { ok: false, msg: '8.72 is the pH at equivalence (1:1, all $\\ce{CH3COO-}$), not at the 2:1 buffer.' };
      return { ok: false, msg: `${fmt(v, 2)} does not match a 50:50 buffer of $\\ce{CH3COOH}$ and $\\ce{CH3COO-}$ with $\\text{p}K_a$ ${fmt(PLATE_PKA, 2)}.` };
    },
    get reward() {
      return {
        log: `A 2:1 weak-acid to strong-base mixture formed a buffer at $\\text{pH} = \\text{p}K_a$ (${fmt(PLATE_PKA, 2)}).`,
        title: 'Halfway to Equivalence',
        body: `With 2:1 $\\ce{CH3COOH}$ to $\\ce{NaOH}$, half the acid became $\\ce{CH3COO-}$, giving $[\\ce{HA}] = [\\ce{A-}]$ and $\\text{pH} = \\text{p}K_a = ${fmt(PLATE_PKA, 2)}$.`
      };
    }
  }
];

export const DEBRIEF = {
  title: 'Buffers',
  body: 'A weak acid and its conjugate base together take up added acid and added base, so the pH barely moves. The Henderson–Hasselbalch equation gives the pH from their ratio.'
};

export const SOLUTIONS = [
  [put('same', 'slot:guess')],
  [pour('fw'), pour('fm'), put('p-water', 'slot:pick')],
  [dial('fb', 'ha', 3), dial('fb', 'a', 3), pour('fb'), dial('fb', 'rg', 2), pour('fb')],
  [pour('fm'), put('bench.h.h3o', 'slot:bench.take.a')],
  [{ type: { entry: 'ph', value: '5.22' } }],
  [{ type: { entry: 'ratio', value: '0.45' } }],
  [pour('fm'), put('p-little', 'slot:pick')],
  [pour('fm'), pour('fm'), pour('fm'), pour('fm'), pour('fm'), { type: { entry: 'ph', value: '4.74' } }]
];

export const MISSES = [
  [],
  [pour('fw'), pour('fm'), put('p-mix', 'slot:pick')],
  [dial('fb', 'ha', 4), pour('fb')],
  [pour('fm'), put('bench.h.h3o', 'slot:bench.take.ha')],
  [{ type: { entry: 'ph', value: '4.27' } }],
  [{ type: { entry: 'ratio', value: '2.2' } }],
  [pour('fm'), put('p-same', 'slot:pick')],
  [pour('fm'), pour('fm'), pour('fm'), pour('fm'), pour('fm'), { type: { entry: 'ph', value: '7.00' } }]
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

export const CHECKS = { read, ph, MIX, REF1, REF2, TYPED, TARGET, LEVELS, MOVE_OK, TOL_PH, PER, U, GUESS, S2_OPTIONS };
