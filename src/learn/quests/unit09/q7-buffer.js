/**
 * Unit 9 · Bench 7 — Buffers (q7-buffer)
 *
 * Verdigris's buffer bench, on the ph kit's mixing flask (`table/kits/ph-buffer.js`): 100 mL with a few molecules drawn, one for each
 * 0.010 mol, and a press of Pour that brings one H₃O⁺ or one OH⁻. Eight stages and ONE click: the belief that acid always moves a pH a lot,
 * or that a buffer stops it from moving at all.
 *
 *   1  PREDICT: acid into water and into acetic acid with acetate; which pH changes more?
 *   2  TEST: pour the same acid into both                                                              -> buffer
 *   3  which molecule meets an added H₃O⁺, and which an added OH⁻
 *   4  BUILD: set what the flask holds so that it resists both
 *   5  typed: the pH of a flask with no meter                                                          -> Henderson-Hasselbalch
 *   6  BUILD: the amounts that give a target pH
 *   7  POUR: make a buffer out of a weak acid and a strong base
 *   8  three flasks, one a new pair (ammonium and ammonia): which holds a buffer
 *
 * Every pH is the planner's (`bufferState`). This quest pays no XP.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { phTable, note, tag, pieceIn, mixFixture, mixRead } from '../../table/kits/ph.js';
import { ACIDS, BASES, bufferState, fmt, pOf } from '../../engine/phdata.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bbuffer\b/i, introducedAt: 2 },
  { term: /\bHenderson.Hasselbalch\b/i, introducedAt: 5 }
];

/** The words of earlier benches this bench uses: acetic acid, Ka, pKa and conjugate base (q3-weak). */
export const BUILDS_ON = ['unit09/q3-weak'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit09/q7-buffer';
const GUESS = { water: 'The water', mix: 'The acetic acid and acetate', same: 'Both change the same' };

/* ---------------------------------------------------------------- what each flask holds (inputs; every figure shown is the planner's) */

const Ka = ACIDS.acetic.Ka;
const KA_NH4 = 1e-14 / BASES.nh3.Kb;
const U = 1e-2;
const PKA = pOf(Ka);
const PKA_NH4 = pOf(KA_NH4);
const pKaLine = `$\\text{p}K_a = ${fmt(PKA, 2)}$`;

/** The pH of `ha` and `a` hundredths of a mole of an acid and its base in 100 mL after `na` acid and `nb` base pours. */
const ph = (ha, a, na = 0, nb = 0, Kax = Ka) => bufferState({ Ka: Kax, nHA: ha * U, nA: a * U, V: 0.1, nH: na * U, nOH: nb * U, vAdd: (na + nb) * 0.01 }).pH;
const MIX = { ha: 2, a: 2 };
const TYPED = { ha: 1, a: 3 };
const TARGET = { ha: 2, a: 1 };
const TARGET_PH = Math.round((PKA + Math.log10(TARGET.a / TARGET.ha)) * 100) / 100;
const MAKE = 4;
const MOVE_OK = 0.5;
const TOL_PH = 0.05;
const TRIO = [
  { id: 'fa', name: 'Acetic acid', ha: 4, a: 0, Ka },
  { id: 'fb', name: 'Ammonium and ammonia', ha: 2, a: 2, Ka: KA_NH4, acid: 'NH4+', base: 'NH3' },
  { id: 'fc', name: 'Acetate', ha: 0, a: 4, Ka }
];
const MIXED = 'Acetic acid and acetate';

/** A flask whose top edge stands at `top`: the builder wants its centre, which depends on its height. */
function flaskAt(id, x, top, o) {
  const probe = mixFixture(id, { x, y: 0 }, o);
  return mixFixture(id, { x, y: top + probe.size.h / 2 }, o);
}
/** Flasks side by side, each 62 units wide, on a table that just holds them. */
const PAIR = { w: 130, h: 69 };
const pairOf = (a, b, o = {}) => [flaskAt('fw', 33, 2, { cols: 2, ...a, ...o }).fixture, flaskAt('fm', 97, 2, { cols: 2, ...b, ...o }).fixture];

const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });
const pour = fixture => ({ run: fixture });
const pourBase = fixture => ({ run: { fixture, pour: 'base' } });
/** Answer cards given from the choice bar. */
const answers = (list, at) => ({
  pieces: list.map(([id, label], i) => tag(id, label, { x: 20 + i * 32, y: 20 })),
  zones: { slots: [{ id: 'pick', label: 'Answer', at, size: { w: 20, h: 12 } }] }
});

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Which Changes More?',
    choice: { slot: 'guess', options: ['water', 'mix', 'same'] },
    predict: true,
    noTour: true,
    prompt: 'If the same acid goes into water and into a mixture of acetic acid and acetate, which pH will change more?',
    widget,
    table: phTable({
      pieces: ['water', 'mix', 'same'].map((id, i) => note(id, GUESS[id], { x: 24 + i * 40, y: 14 })),
      fixtures: pairOf({ title: 'Water', water: 4 }, { title: MIXED, ...MIX }, { pour: false }),
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 65, y: 34 }, size: { w: 36, h: 14 } }] }
    }, PAIR),
    hints: [
      'Look at what each flask holds.',
      'Compare what an added $\\ce{H3O+}$ could give its $\\ce{H+}$ to in each flask.',
      'Think about how much $\\ce{H3O+}$ would be left over in each flask.'
    ],
    check(state) {
      if (!pieceIn(state.table, 'guess')) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = pieceIn(state.table, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: { log: 'Prediction recorded.', title: 'Prediction Recorded', body: 'Now pour the same acid into both flasks and see.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-pour',
    title: 'The Same Acid, Two Flasks',
    choice: { slot: 'pick', options: ['p-water', 'p-mix', 'p-same'] },
    get prompt() { return guessLine('Which flask’s pH changes more when acid is added?', recall(QUEST_KEY)); },
    widget,
    table: phTable({
      ...answers([['p-water', GUESS.water], ['p-mix', GUESS.mix], ['p-same', GUESS.same]], { x: 65, y: 34 }),
      fixtures: pairOf({ title: 'Water', water: 4 }, { title: MIXED, ...MIX })
    }, PAIR),
    hints: [
      'Pour acid once into each flask and read both pH values.',
      'Compare how far each pH moved from where it started.',
      'Watch whether the added $\\ce{H3O+}$ is still there after the pour.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-water') return { ok: true };
      return { ok: false, msg: `One pour takes the water from pH ${fmt(ph(0, 0), 2)} to ${fmt(ph(0, 0, 1), 2)}, and the mixture from ${fmt(ph(2, 2), 2)} to ${fmt(ph(2, 2, 1), 2)}.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const verdict = g === 'water' ? 'Your prediction was right. ' : g ? 'Not what you predicted. ' : '';
      return {
        log: 'The pH of the water moved far more.',
        title: 'A Buffer',
        body: `${verdict}The water fell to pH ${fmt(ph(0, 0, 1), 2)}, the mixture only to ${fmt(ph(2, 2, 1), 2)}, because its acetate took the $\\ce{H+}$. A solution that resists changes in pH is a buffer.`,
        model: { type: 'verdigris-scene', scene: 'water-or-buffer' }
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-roles',
    title: 'Two Jobs',
    prompt: 'Which molecule in the buffer reacts with added acid, and which with added base?',
    widget,
    table: phTable({
      pieces: [
        tag('c-acetate', 'Acetate', { x: 76, y: 57 }), tag('c-acid', 'Acetic acid', { x: 103, y: 57 })
      ],
      fixtures: [flaskAt('fm', 33, 2, { title: MIXED, ...MIX, cols: 2, reagent: 'both', maxPour: 6 }).fixture],
      zones: { slots: [
        { id: 'acid', label: 'Reacts with added acid', at: { x: 90, y: 14 }, size: { w: 40, h: 14 } },
        { id: 'base', label: 'Reacts with added base', at: { x: 90, y: 37 }, size: { w: 40, h: 14 } }
      ] }
    }, { w: 118, h: 70 }),
    hints: [
      'Pour acid and watch where the $\\ce{H+}$ goes, then pour base and watch again.',
      'Compare the names in the window before and after each pour.',
      'One of the two molecules has an $\\ce{H+}$ to give away, and the other has room for one.'
    ],
    check(state) {
      const a = pieceIn(state.table, 'acid'); const b = pieceIn(state.table, 'base');
      if (!a || !b) return { ok: false, notYet: true, msg: 'Put a card in both slots.' };
      if (a.id === 'c-acetate' && b.id === 'c-acid') return { ok: true };
      return { ok: false, msg: 'Each pour of acid turns one $\\ce{CH3COO-}$ into $\\ce{CH3COOH}$. Each pour of base turns one $\\ce{CH3COOH}$ into $\\ce{CH3COO-}$.' };
    },
    reward: {
      log: 'Acetate took the added acid, and acetic acid took the added base.',
      title: 'One for Each',
      body: 'Acetate takes the $\\ce{H+}$ of added $\\ce{H3O+}$, and acetic acid gives an $\\ce{H+}$ to added $\\ce{OH-}$. Both end as water, so little $\\ce{H3O+}$ or $\\ce{OH-}$ is left to change the pH.',
      model: { type: 'verdigris-scene', scene: 'buffer-both' }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-build',
    title: 'Building a Buffer',
    prompt: 'What must the flask hold so that its pH moves less than 0.50 with one pour of acid, or one of base?',
    widget,
    table: phTable({
      fixtures: [flaskAt('fb', 74, 2, { title: 'Your flask', build: true, w: 144, reagent: 'both', maxPour: 4 }).fixture]
    }, { w: 148, h: 94 }),
    hints: [
      'Fill the flask, pour acid once, undo it, then pour base once.',
      'Compare a flask that holds one substance with a flask that holds both.',
      'Check that something is left in the flask to react with acid, and something to react with base.'
    ],
    check(state) {
      const r = mixRead(state.table, 'fb');
      if (!r.ha0 && !r.a0) return { ok: false, notYet: true, msg: 'Put something in the flask first.' };
      const p0 = ph(r.ha0, r.a0); const pa = ph(r.ha0, r.a0, 1); const pb = ph(r.ha0, r.a0, 0, 1);
      if (Math.abs(pa - p0) < MOVE_OK && Math.abs(pb - p0) < MOVE_OK) return { ok: true };
      const [what, to] = Math.abs(pa - p0) >= MOVE_OK ? ['acid', pa] : ['base', pb];
      return { ok: false, msg: `This flask starts at pH ${fmt(p0, 2)}. One pour of ${what} takes it to ${fmt(to, 2)}, a change of ${fmt(Math.abs(to - p0), 2)}.` };
    },
    reward: {
      log: 'The flask needed both acetic acid and acetate.',
      title: 'Both Parts',
      body: 'A buffer needs a weak acid and its conjugate base, with enough of each. With acetic acid alone, nothing takes added $\\ce{H+}$. With acetate alone, nothing gives $\\ce{H+}$ to added $\\ce{OH-}$.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-hh',
    title: 'The pH of a Buffer',
    briefing: {
      speaker: 'Vess',
      body: 'You can work out the pH of a buffer from how much of each part it holds. Here it is for formic acid.',
      worked: {
        find: 'The pH of a buffer with twice as much formate as formic acid.',
        key: [['\\ce{HA}', 'the weak acid'], ['\\ce{A-}', 'its conjugate base']],
        steps: [
          { tex: 'K_a = \\frac{[\\ce{H3O+}][\\ce{A-}]}{[\\ce{HA}]}', say: 'Start from the $K_a$ of the acid.' },
          { tex: '[\\ce{H3O+}] = \\hl{K_a \\times \\frac{[\\ce{HA}]}{[\\ce{A-}]}}', say: 'Move everything but $[\\ce{H3O+}]$ to the other side.' },
          { tex: '\\text{pH} = \\hl{\\text{p}K_a + \\log\\frac{[\\ce{A-}]}{[\\ce{HA}]}}', say: 'Take the negative log of both sides. The minus sign turns the fraction over.' },
          { tex: `\\text{pH} = ${fmt(pOf(ACIDS.formic.Ka), 2)} + \\log\\frac{2}{1} = \\hl{${fmt(pOf(ACIDS.formic.Ka) + Math.log10(2), 2)}}`, say: 'Put in the $\\text{p}K_a$ of formic acid and the two amounts.' }
        ]
      }
    },
    prompt: 'What is the pH of the flask that has no reading?',
    widget,
    entry: { id: 'ph', label: 'pH', unit: '' },
    table: phTable({
      fixtures: pairOf({ title: 'Measured', ...MIX }, { title: `Not measured, ${pKaLine}`, ...TYPED, meter: false }, { pour: false })
    }, PAIR),
    hints: [
      'Count the acetate and the acetic acid in the flask with no reading.',
      'Compare with the measured flask, where the two amounts are equal and the pH is the $\\text{p}K_a$.',
      'Put the two counts into $\\text{pH} = \\text{p}K_a + \\log\\frac{[\\ce{A-}]}{[\\ce{HA}]}$, with acetate on top.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ph');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      const want = PKA + Math.log10(TYPED.a / TYPED.ha);
      if (Math.abs(v - want) <= TOL_PH) return { ok: true };
      if (Math.abs(v - (2 * PKA - want)) <= TOL_PH) return { ok: false, msg: `pH ${fmt(v, 2)} would fit 3 acetic acid and 1 acetate. This flask holds 1 acetic acid and 3 acetate.` };
      if (Math.abs(v - PKA) <= TOL_PH) return { ok: false, msg: `pH ${fmt(v, 2)} is the reading of the flask with equal amounts. This one holds 1 acetic acid and 3 acetate.` };
      return { ok: false, msg: `pH ${fmt(v, 2)} does not fit 1 acetic acid and 3 acetate.` };
    },
    get reward() {
      const lg = Math.log10(TYPED.a / TYPED.ha);
      return {
        log: 'The pH was the $\\text{p}K_a$ plus the log of the ratio.',
        title: 'The Henderson–Hasselbalch Equation',
        body: `With three times as much acetate as acetic acid, the pH is ${fmt(PKA + lg, 2)}, a little above the $\\text{p}K_a$. The rule you used is called the Henderson–Hasselbalch equation.`,
        math: {
          find: 'The pH of a buffer with 3 acetate for every 1 acetic acid.',
          steps: [
            { tex: '\\text{pH} = \\text{p}K_a + \\log\\frac{[\\ce{CH3COO-}]}{[\\ce{CH3COOH}]}', say: 'The conjugate base goes on top and the acid below.' },
            { tex: `\\text{pH} = \\hl{${fmt(PKA, 2)} + \\log\\frac{3}{1}}`, say: 'Both are in the same volume, so the ratio of the counts is the ratio of the concentrations.' },
            { tex: `\\text{pH} = ${fmt(PKA, 2)} + ${fmt(lg, 2)} = \\hl{${fmt(PKA + lg, 2)}}`, say: 'More acetate than acid makes the log positive, so the pH is above the $\\text{p}K_a$.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-target',
    title: 'A Buffer to Order',
    briefing: {
      speaker: 'Vess',
      body: 'To reach a chosen pH, run the same equation backwards.',
      worked: {
        find: 'The ratio of formate to formic acid that gives pH 4.22.',
        steps: [
          { tex: `4.22 = ${fmt(pOf(ACIDS.formic.Ka), 2)} + \\log\\frac{[\\ce{A-}]}{[\\ce{HA}]}`, say: 'Put in the target pH and the $\\text{p}K_a$.' },
          { tex: `\\log\\frac{[\\ce{A-}]}{[\\ce{HA}]} = \\hl{${fmt(4.22 - Math.round(pOf(ACIDS.formic.Ka) * 100) / 100, 2)}}`, say: 'Subtract the $\\text{p}K_a$ from both sides.' },
          { tex: `\\frac{[\\ce{A-}]}{[\\ce{HA}]} = 10^{${fmt(4.22 - Math.round(pOf(ACIDS.formic.Ka) * 100) / 100, 2)}} = \\hl{3.0}`, say: 'Raise 10 to that power to undo the log. The buffer needs 3 formate for every formic acid.' }
        ]
      }
    },
    prompt: `How much acetic acid and acetate make a buffer of pH ${fmt(TARGET_PH, 2)}?`,
    widget,
    table: phTable({
      fixtures: [flaskAt('fb', 74, 2, { title: 'Your flask', build: true, w: 144, pour: false, meter: false, pKa: pKaLine }).fixture]
    }, { w: 148, h: 94 }),
    hints: [
      'Look at the $\\text{p}K_a$ beside the flask and the pH you need.',
      'Decide from those two numbers which of the substances there must be more of.',
      'Subtract the $\\text{p}K_a$ from the target, then raise 10 to that power to get acetate over acetic acid.'
    ],
    check(state) {
      const r = mixRead(state.table, 'fb');
      if (!r.ha0 && !r.a0) return { ok: false, notYet: true, msg: 'Set both dials first.' };
      if (!r.ha0 || !r.a0) return { ok: false, msg: `With only ${r.ha0 ? 'acetic acid' : 'acetate'} in it, the flask is not a buffer.` };
      const got = ph(r.ha0, r.a0);
      if (Math.abs(got - TARGET_PH) <= TOL_PH) return { ok: true };
      return { ok: false, msg: `${r.ha0} acetic acid and ${r.a0} acetate make pH ${fmt(got, 2)}.` };
    },
    get reward() {
      const d = TARGET_PH - Math.round(PKA * 100) / 100;
      return {
        log: 'The buffer needed twice as much acetic acid as acetate.',
        title: 'Working Backwards',
        body: `pH ${fmt(TARGET_PH, 2)} is below the $\\text{p}K_a$, so the flask needs more acid than base: 2 acetic acid for every 1 acetate.`,
        math: {
          find: `The ratio of acetate to acetic acid that gives pH ${fmt(TARGET_PH, 2)}.`,
          steps: [
            { tex: `${fmt(TARGET_PH, 2)} = ${fmt(PKA, 2)} + \\log\\frac{[\\ce{CH3COO-}]}{[\\ce{CH3COOH}]}`, say: 'Put in the target pH and the $\\text{p}K_a$ of acetic acid.' },
            { tex: `\\log\\frac{[\\ce{CH3COO-}]}{[\\ce{CH3COOH}]} = \\hl{${fmt(d, 2)}}`, say: 'Subtract the $\\text{p}K_a$ from both sides.' },
            { tex: `\\frac{[\\ce{CH3COO-}]}{[\\ce{CH3COOH}]} = 10^{${fmt(d, 2)}} = 0.50 = \\hl{\\frac{1}{2}}`, say: 'Raise 10 to that power. There is 1 acetate for every 2 acetic acid.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-make',
    title: 'A Buffer Without Acetate',
    prompt: 'With no acetate in store, how much $\\ce{NaOH}$ turns this acetic acid into a buffer with a pH equal to its $\\text{p}K_a$?',
    widget,
    table: phTable({
      fixtures: [flaskAt('fm', 54, 2, { title: 'Acetic acid', ha: MAKE, cols: 2, w: 104, reagent: 'base', meter: false, pKa: pKaLine }).fixture]
    }, { w: 108, h: 69 }),
    hints: [
      'Pour once and watch what the $\\ce{OH-}$ turns an acetic acid molecule into.',
      'Compare the number of acetic acid and acetate molecules after each pour.',
      'Work out what the ratio of the two must be for $\\log\\frac{[\\ce{A-}]}{[\\ce{HA}]}$ to be zero.'
    ],
    check(state) {
      const r = mixRead(state.table, 'fm');
      if (!r.pours) return { ok: false, notYet: true, msg: 'Pour some $\\ce{NaOH}$ first.' };
      if (r.HA === r.A) return { ok: true };
      return { ok: false, msg: `The flask now holds ${r.HA} acetic acid and ${r.A} acetate, which gives pH ${fmt(r.pH, 2)}.` };
    },
    get reward() {
      return {
        log: 'Using up half of the acid made the buffer.',
        title: 'Half the Acid',
        body: `Each $\\ce{OH-}$ turned one acetic acid into acetate. With half of the acid used up, the amounts are equal and the pH is the $\\text{p}K_a$, ${fmt(PKA, 2)}. This is the half-equivalence point of a titration.`,
        math: {
          find: 'The pH when half of the acetic acid has become acetate.',
          steps: [
            { tex: '\\ce{CH3COOH + OH- -> CH3COO- + H2O}', say: 'Each $\\ce{OH-}$ turns one acetic acid into one acetate.' },
            { tex: '\\frac{[\\ce{CH3COO-}]}{[\\ce{CH3COOH}]} = \\frac{2}{2} = \\hl{1}', say: 'After two pours, 2 of the 4 molecules are acetate and 2 are still acid.' },
            { tex: `\\text{pH} = ${fmt(PKA, 2)} + \\log 1 = \\hl{${fmt(PKA, 2)}}`, say: 'The log of 1 is 0, so only the $\\text{p}K_a$ is left.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-trio',
    title: 'Find the Buffer',
    choice: { slot: 'pick', options: TRIO.map(f => `p-${f.id}`) },
    prompt: 'Which of these three flasks holds a buffer?',
    widget,
    table: phTable({
      ...answers(TRIO.map(f => [`p-${f.id}`, f.name]), { x: 88, y: 34 }),
      fixtures: TRIO.map((f, i) => flaskAt(f.id, 30 + i * 58, 2, {
        title: f.name, ha: f.ha, a: f.a, Ka: f.Ka, acid: f.acid, base: f.base, cols: 2, rows: 3, w: 56, reagent: 'both'
      }).fixture)
    }, { w: 176, h: 88 }),
    hints: [
      'Pour acid into each flask, undo it, then pour base.',
      'Compare how far each pH moves with acid and with base.',
      'Look for a flask that has something to react with both.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      const f = TRIO.find(x => `p-${x.id}` === c.id);
      if (f.id === 'fb') return { ok: true };
      const [what, to] = f.a ? ['base', ph(f.ha, f.a, 0, 1)] : ['acid', ph(f.ha, f.a, 1)];
      return { ok: false, msg: `One pour of ${what} takes the ${f.name.toLowerCase()} flask from pH ${fmt(ph(f.ha, f.a), 2)} to ${fmt(to, 2)}, and nothing in it reacts with the ${what}.` };
    },
    get reward() {
      return {
        log: 'Ammonium and ammonia made a buffer.',
        title: 'Another Pair',
        body: `Ammonium is a weak acid and ammonia is its conjugate base, so together they are a buffer. It holds near pH ${fmt(PKA_NH4, 2)}, the $\\text{p}K_a$ of ammonium, instead of ${fmt(PKA, 2)}.`,
        model: { type: 'verdigris-scene', scene: 'ammonia-buffer' },
        last: true
      };
    }
  }
];

export const DEBRIEF = {
  title: 'Buffers',
  body: 'A buffer holds a weak acid and its conjugate base. One reacts with added base and the other with added acid, so the pH moves only a little.'
};

export const SOLUTIONS = [
  [put('same', 'slot:guess')],
  [pour('fw'), pour('fm'), put('p-water', 'slot:pick')],
  [pour('fm'), pourBase('fm'), put('c-acetate', 'slot:acid'), put('c-acid', 'slot:base')],
  [dial('fb', 'ha', 3), dial('fb', 'a', 3), pour('fb')],
  [{ type: { entry: 'ph', value: '5.22' } }],
  [dial('fb', 'ha', 2), dial('fb', 'a', 1)],
  [pour('fm'), pour('fm')],
  [pour('fb'), pourBase('fb'), put('p-fb', 'slot:pick')]
];

export const MISSES = [
  [],
  [pour('fw'), pour('fm'), put('p-mix', 'slot:pick')],
  [pour('fm'), put('c-acid', 'slot:acid'), put('c-acetate', 'slot:base')],
  [dial('fb', 'ha', 4), pour('fb')],
  [{ type: { entry: 'ph', value: '4.27' } }],
  [dial('fb', 'ha', 1), dial('fb', 'a', 2)],
  [pour('fm'), pour('fm'), pour('fm')],
  [pour('fa'), put('p-fa', 'slot:pick')]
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

export const CHECKS = { ph, MIX, TYPED, TARGET, TARGET_PH, MAKE, MOVE_OK, TOL_PH, TRIO, U, GUESS };
