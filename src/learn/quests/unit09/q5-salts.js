/**
 * Unit 9 · Bench 5 — Neutralization and Salts (q5-salts)
 *
 * Verdigris's salt bench, on the ph kit: the MIXING FLASK (`table/kits/ph-mix.js`: one window in which each pour's ions
 * take or give a proton, atom by atom), the pH meter and the flask of the first bench. ONE click: "neutralization always ends at pH 7; salts are
 * neutral". Every pH is `phdata.js` (the charge-balance solver for a pour, the exact weak acid and base solutions for a salt flask).
 *
 *   1  strong acid + strong base used up: acidic, neutral or basic?
 *   2  PREDICT: acetic acid + sodium hydroxide, equal amounts
 *   3  TEST: pour in the base until the acid is gone                                        -> salt hydrolysis
 *   4  ammonia + hydrochloric acid used up
 *   5  sort four salt flasks by the meter
 *   7  typed: pH after 30.0 mL of 0.10 M acid meets 20.0 mL of 0.10 M base (no meter)
 *   8  typed: pH of 0.10 M sodium acetate (no meter; Ka on a plate)
 *   9  sealed: three unlabelled salt flasks, which parent is weak
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  phTable, selectorFixture, plaqueFixture, note, tag, pieceIn, dialValue, flaskFixture, meterPiece, neutParts, mixOf, flaskSol, concText
} from '../../table/kits/ph.js';
import { ACIDS, fmt, sciTex, titrationPH } from '../../engine/phdata.js';
import { matterTable } from '../../table/kits/matter.js';
import { traceFixture, sample } from '../../table/kits/matter-trial.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bsalt hydrolysis\b/i, introducedAt: 3 }
];

export const BUILDS_ON = ['unit09/q3-weak'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit09/q5-salts';
const GUESS = { seven: 'Exactly 7', above: 'Above 7', below: 'Below 7' };
const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const TOL_PH = 0.03;
const KINDS = ['Acidic', 'Neutral', 'Basic'];

/* ---------------------------------------------------------------- what each stage's flask holds (inputs; every figure shown is the planner's) */

const MIX = (type, id, c) => ({ type, id, c, V: 50, ct: 0.10, step: 10, max: 6 });
const S1 = { mix: MIX('strongAcid', 'hcl', 0.10), name: '$\\ce{HCl}$', reagent: '$\\ce{NaOH}$', left: ['$\\ce{H3O+}$ ion', '$\\ce{H3O+}$ ions'], extra: '$\\ce{OH-}$' };
const S3 = { mix: MIX('weakAcid', 'acetic', 0.10), name: 'acetic acid', reagent: '$\\ce{NaOH}$', left: ['acetic acid molecule', 'acetic acid molecules'], extra: '$\\ce{OH-}$' };
const S4 = { mix: MIX('weakBase', 'nh3', 0.10), name: 'ammonia', reagent: '$\\ce{HCl}$', left: ['ammonia molecule', 'ammonia molecules'], extra: '$\\ce{H3O+}$' };
// 30 mL and 20 mL of the same strength: three places in the window against two ions poured.
const S6 = { mix: { type: 'strongAcid', id: 'hcl', c: 0.10, V: 30, ct: 0.10, step: 20, max: 1 }, name: '$\\ce{HCl}$', reagent: '$\\ce{NaOH}$', units: 3 };
const UNITS = 5;
const EQUAL_K = 5;
// `ions`: what each salt is in water, as `ph-atoms.js` draws it.
const SALTS = [
  { key: 'nacl', solute: { id: 'nacl', c: 0.10 }, name: 'Sodium chloride', ions: ['Na+', 'Cl-'] },
  { key: 'naf', solute: { id: 'fluoride', c: 0.10 }, name: 'Sodium fluoride', ions: ['Na+', 'F-'] },
  { key: 'nh4cl', solute: { id: 'nh4', c: 0.10 }, name: 'Ammonium chloride', ions: ['NH4+', 'Cl-'] },
  { key: 'kno3', solute: { id: 'kno3', c: 0.10 }, name: 'Potassium nitrate', ions: ['K+', 'NO3-'] }
];
const ACETATE = { id: 'acetate', c: 0.10 };

const flaskPHOf = solute => flaskSol({ solute }).pH;
const kindOf = pH => (pH < 6.995 ? 0 : pH > 7.005 ? 2 : 1);
/** The mix fixture's reading after `k` pours. */
const mixAfter = (spec, k) => mixOf({ props: { neut: spec.mix }, dials: { poured: { value: k } } });

function neut(spec, at, o = {}) {
  const { mix, name, reagent, units = UNITS } = spec;
  return neutParts('mix', at, { mix, name, reagent, units, ...o });
}
const NEUT_W = 140;
/** A table that holds one mixing flask. */
const mixTable = (spec, o) => {
  const m = neut(spec, { x: 0, y: 0 }, o);
  m.fixture.at = { x: 5 + m.size.w / 2, y: 3 + m.size.h / 2 };
  return phTable({ fixtures: [m.fixture] }, { w: m.size.w + 10, h: m.size.h + 6 });
};

/* ---------------------------------------------------------------- the three "pour until nothing is left" stages */

function pourStage({ id, title, spec, prompt, hints, reward, briefing }) {
  const eq = mixAfter(spec, EQUAL_K);
  return {
    id, title, prompt, widget, ...(briefing ? { briefing } : {}),
    table: mixTable(spec, { title }),
    hints,
    // The graded answer is the flask itself: poured to the first pour at which none of what it held is left.
    check(state) {
      const k = Math.round(dialValue(state.table, 'mix', 'poured'));
      if (k === 0) return { ok: false, notYet: true, msg: 'Press "Mix" first.' };
      if (k === EQUAL_K) return { ok: true };
      const now = mixAfter(spec, k); const n = UNITS - k;
      if (k < EQUAL_K) return { ok: false, msg: `After ${now.mL} mL, ${n} ${spec.left[n === 1 ? 0 : 1]} ${n === 1 ? 'is' : 'are'} still left in the flask.` };
      return { ok: false, msg: `Nothing was left to use up after ${eq.mL} mL. The last ${now.mL - eq.mL} mL only added extra ${spec.extra}.` };
    },
    ...(reward ? { reward } : {})
  };
}

/** A neutralization stage that also asks the student to classify the resulting solution as acidic, neutral, or basic. */
function mixVerdictStage({ id, title, spec, prompt, hints, briefing, want, reward }) {
  const eq = mixAfter(spec, EQUAL_K);
  const m = neut(spec, { x: 0, y: 0 }, { title });
  m.fixture.at = { x: 5 + m.size.w / 2, y: 3 + m.size.h / 2 };
  const opts = [['acidic', 'Acidic'], ['neutral', 'Neutral'], ['basic', 'Basic']];
  return {
    id, title, prompt, widget, briefing,
    choice: { slot: 'ans', options: opts.map(o => o[0]) },
    table: phTable({
      pieces: opts.map(([oid, label], i) => tag(oid, label, { x: 25 + i * 30, y: 20 })),
      fixtures: [m.fixture],
      zones: { slots: [{ id: 'ans', label: 'Solution', at: { x: 5 + m.size.w / 2, y: 40 }, size: { w: 22, h: 12 } }] }
    }, { w: m.size.w + 10, h: m.size.h + 6 }),
    hints,
    check(state) {
      const k = Math.round(dialValue(state.table, 'mix', 'poured'));
      if (k === 0) return { ok: false, notYet: true, msg: 'Press "Mix" first.' };
      const now = mixAfter(spec, k); const n = UNITS - k;
      if (k < EQUAL_K) return { ok: false, msg: `After ${now.mL} mL, ${n} ${spec.left[n === 1 ? 0 : 1]} ${n === 1 ? 'is' : 'are'} still left in the flask.` };
      if (k > EQUAL_K) return { ok: false, msg: `Nothing was left to use up after ${eq.mL} mL. The last ${now.mL - eq.mL} mL only added extra ${spec.extra}.` };
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose acidic, neutral, or basic.' };
      if (card.id === want) return { ok: true };
      return { ok: false, msg: `At ${eq.mL} mL, with all ${spec.name} used up, the flask reads pH ${fmt(eq.pH, 2)}.` };
    },
    reward
  };
}

/** Stage 6: HF + acetate, K = 6.8e-4 / 1.8e-5 = 37.8; from 1.0 M of each, x = √K / (1 + √K) = 0.86. */
export const TWO_ACIDS = (() => { const K = ACIDS.hf.Ka / ACIDS.acetic.Ka; return { K, x: Math.sqrt(K) / (1 + Math.sqrt(K)) }; })();

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  pourStage({
    id: 's1-strong', title: 'Strong Acid, Strong Base', spec: S1,
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Neutralizing an Acid',
          body: 'So far we tested acids and bases on their own. When an acid and a base mix, each $\\ce{H3O+}$ gives a proton to an $\\ce{OH-}$ to form water (neutralization).'
        },
        {
          title: 'Adding Measured Steps',
          body: 'Press Mix to add 10 mL of 0.10 M $\\ce{NaOH}$ at a time until all $\\ce{H3O+}$ is used up with no extra $\\ce{OH-}$ left over.'
        }
      ],
      body: 'When an acid and a base mix, each $\\ce{H3O+}$ transfers a proton to an $\\ce{OH-}$ to form water (neutralization). Press Mix until no $\\ce{H3O+}$ or extra $\\ce{OH-}$ remains.'
    },
    prompt: 'How much $\\ce{NaOH}$ uses up all the $\\ce{HCl}$ with no base left over?',
    hints: [
      'Look at the $\\ce{H3O+}$ ions in the particle view.',
      'Compare the number of $\\ce{OH-}$ ions added each time with the number of $\\ce{H3O+}$ ions still there.',
      'Each $\\ce{OH-}$ takes one proton, so stop when every $\\ce{H3O+}$ has met one.'
    ],
    reward: {
      log: 'The flask read 7.00 with the acid used up.',
      title: 'Neutralization',
      get body() { return `Every $\\ce{H3O+}$ gave a proton to an $\\ce{OH-}$, and both became water. Only $\\ce{Na+}$ and $\\ce{Cl-}$ are left, and neither reacts with water, so the pH is ${fmt(mixAfter(S1, EQUAL_K).pH, 2)}.`; },
      math: {
        find: 'The volume of 0.10 M $\\ce{NaOH}$ that neutralizes 50 mL of 0.10 M $\\ce{HCl}$',
        steps: [
          { tex: '\\ce{H3O+ + OH- -> 2H2O}', say: 'One $\\ce{OH-}$ uses up one $\\ce{H3O+}$, so the moles of base must equal the moles of acid.' },
          { tex: '0.050\\text{ L} \\times 0.10\\,\\tfrac{\\text{mol}}{\\text{L}} = \\hl{0.0050\\text{ mol}}', say: 'Multiply the volume of $\\ce{HCl}$ by its concentration to get the moles of acid.' },
          { tex: '\\frac{0.0050\\text{ mol}}{0.10\\,\\frac{\\text{mol}}{\\text{L}}} = 0.050\\text{ L} = \\hl{50\\text{ mL}}', say: 'Divide the same number of moles by the concentration of $\\ce{NaOH}$ to get its volume.' }
        ]
      }
    }
  }),

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'What Will It Read?',
    choice: { slot: 'guess', options: ['seven', 'above', 'below'] },
    predict: true,
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'What Was Left in Stage 1',
          body: 'When $\\ce{HCl}$ and $\\ce{NaOH}$ neutralized in Stage 1, only $\\ce{Na+}$ and $\\ce{Cl-}$ remained, and the pH was 7.00.'
        },
        {
          title: 'Weak Acid Leftover',
          body: 'On Bench 4 Stage 7 you saw that $\\ce{Cl-}$ (from strong $\\ce{HCl}$) took 0 of 100 protons from acetic acid, while conjugate bases of weaker acids took far more. Predict the pH once $\\ce{NaOH}$ uses up all the acetic acid.'
        }
      ],
      body: 'On Bench 4 you saw that acetate is a weak base while chloride is not. Predict the pH when $\\ce{NaOH}$ uses up all the acetic acid.'
    },
    prompt: 'Predict: What will the pH be once $\\ce{NaOH}$ has used up all of this acetic acid, a weak acid?',
    widget,
    table: (() => {
      const m = neut(S3, { x: 5 + NEUT_W / 2, y: 0 }, { pour: false, pH: false, waiting: true, title: 'Equal amounts, before they react' });
      m.fixture.at.y = 3 + m.size.h / 2;
      return phTable({
        pieces: [
          note('seven', GUESS.seven, { x: 24, y: 24 }),
          note('above', GUESS.above, { x: 64, y: 24 }),
          note('below', GUESS.below, { x: 104, y: 24 })
        ],
        fixtures: [m.fixture],
        zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 75, y: 48 }, size: { w: 32, h: 14 } }] }
      }, { w: NEUT_W + 10, h: m.size.h + 6 });
    })(),
    hints: [
      'Look at what each acetic acid molecule and each $\\ce{OH-}$ will become.',
      'Compare the ion left by acetic acid with $\\ce{Cl-}$, the ion left by $\\ce{HCl}$.',
      'Think about what the conjugate base of a weak acid can do to water.'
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
    reward: { log: 'Prediction locked in.', title: 'Prediction Recorded', body: 'Next, add $\\ce{NaOH}$ to the acetic acid and read the pH when all of it is used up.' }
  },

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const ask = 'Once $\\ce{NaOH}$ uses up all the acetic acid, is the solution acidic, neutral, or basic?';
    const st = mixVerdictStage({
      id: 's3-weak-acid', title: 'Weak Acid, Strong Base', spec: S3, prompt: ask, want: 'basic',
      briefing: {
        speaker: 'Vess',
        parts: [
          {
            "title": "Salts Left Behind",
            "body": "Neutralize all five acetic acid molecules with $\\ce{NaOH}$, read the pH, and classify the solution. A salt is a compound made of positive and negative ions (an ionic compound), formed here from the base’s positive ion and the acid’s negative ion."
          }
        ],
        body: 'Neutralize all five acetic acid molecules with $\\ce{NaOH}$, read the pH, and classify the salt solution left behind.'
      },
      hints: [
        'Press Mix until all five acetic acid molecules have reacted, then read the pH.',
        'Compare the pH reading with 7.00 once no acetic acid remains.',
        'A solution above pH 7 is basic; below pH 7 is acidic.'
      ]
    });
    Object.defineProperty(st, 'prompt', { get() { return guessLine(ask, recall(QUEST_KEY)); }, enumerable: true });
    Object.defineProperty(st, 'reward', {
      enumerable: true,
      get() {
        const g = recall(QUEST_KEY); const pH = fmt(mixAfter(S3, EQUAL_K).pH, 2);
        const v = g === 'above' ? `You predicted above 7, and the meter read ${pH}. ` : g ? `The meter read ${pH}, not what you predicted. ` : '';
        return {
          log: 'The flask read 8.72 with the acid used up.',
          title: 'Salt Hydrolysis',
          body: `${v}Acetate takes a proton from water and leaves $\\ce{OH-}$, making the salt basic. An ion reacting with water like this is salt hydrolysis.`,
          model: { type: 'verdigris-scene', scene: 'acetate-water' }
        };
      }
    });
    return st;
  })(),

  /* ---------------------------------------------------------------- 4 */
  mixVerdictStage({
    id: 's4-weak-base', title: 'Weak Base, Strong Acid', spec: S4, want: 'acidic',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Reversing the Pair',
          body: 'In Stage 3, neutralizing a weak acid left a basic salt. Now neutralize weak ammonia ($\\ce{NH3}$) with strong $\\ce{HCl}$ and classify the solution.'
        }
      ],
      body: 'Now neutralize weak ammonia ($\\ce{NH3}$) with strong $\\ce{HCl}$, read the pH, and classify the salt solution left behind.'
    },
    prompt: 'Once $\\ce{HCl}$ uses up all the ammonia, is the solution acidic, neutral, or basic?',
    hints: [
      'Press Mix until all five ammonia molecules have reacted, then read the pH.',
      'Compare the pH reading with 7.00 once no ammonia remains.',
      'Each ammonia became $\\ce{NH4+}$, which can act as a weak acid in water.'
    ],
    reward: {
      log: 'The flask read 5.28 with the base used up.',
      title: 'An Acidic Salt',
      get body() { return `$\\ce{NH4+}$ is the conjugate acid of a weak base. A few $\\ce{NH4+}$ ions give a proton to water and make $\\ce{H3O+}$, so the solution is acidic: pH ${fmt(mixAfter(S4, EQUAL_K).pH, 2)}.`; },
      model: { type: 'verdigris-scene', scene: 'ammonium-water' }
    }
  }),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const X = [20, 58, 96, 134];
    const probe = flaskFixture('f0', { x: 0, y: 0 }, { solute: SALTS[0].solute, w: 36, window: 22, ions: SALTS[0].ions });
    const bare = flaskFixture('f0', { x: 0, y: 0 }, { solute: SALTS[0].solute, w: 36, window: 22, ions: SALTS[0].ions, meter: false });
    const fl = SALTS.map((s, i) => flaskFixture(`f${i + 1}`, { x: X[i], y: 2 + (i < 2 ? probe : bare).size.h / 2 }, { solute: s.solute, label: s.name, w: 36, window: 22, ions: s.ions, meter: i < 2 }));
    const trays = [['acidic', 'Acidic', 26], ['neutral', 'Neutral', 77], ['basic', 'Basic', 128]].map(([id, label, x]) => ({ id, label, at: { x, y: 95 }, size: { w: 48, h: 38 }, cell: 26, cellH: 13 }));
    return {
      id: 's5-sort',
      title: 'Four Salts',
      briefing: {
        speaker: 'Vess',
        parts: [
          {
            title: 'Checking Each Ion',
            body: 'Every dissolved salt splits into a positive ion and a negative ion (for example, potassium is $\\ce{K+}$ from $\\ce{KOH}$, nitrate is $\\ce{NO3-}$ from $\\ce{HNO3}$, fluoride is $\\ce{F-}$ from $\\ce{HF}$, and ammonium is $\\ce{NH4+}$ from $\\ce{NH3}$).'
          },
          {
            title: 'Sort All Four',
            body: 'Use the pH meter and the strong-acid and strong-base plate to sort all four salt solutions.'
          }
        ],
        body: 'Every dissolved salt splits into two ions. Ions from strong acids or bases leave water neutral, while ions from weak acids or bases shift the pH.'
      },
      prompt: 'Which salt solutions are acidic, which neutral and which basic?',
      widget,
      table: phTable({
        pieces: [meterPiece('meter', { x: 170, y: 12 }), ...SALTS.map((s, i) => tag(`c-${s.key}`, s.name, { x: 170, y: 34 + i * 19 }))],
        fixtures: [
          ...fl.map(f => f.fixture),
          plaqueFixture('parents', 'Strong acids and bases', { x: 77, y: 63 }, ['$\\ce{HCl}$, $\\ce{HNO3}$ · $\\ce{NaOH}$, $\\ce{KOH}$'], { w: 96 })
        ],
        zones: { trays, slots: fl.filter(f => f.slot).map(f => f.slot) }
      }, { w: 186, h: 116 }),
      hints: [
        'Measure the first two flasks and look at the plate of strong acids and bases.',
        'Compare each ion in a flask with the plate to see whether it came from a strong acid or base.',
        'Ions that came from a strong acid or a strong base leave water neutral; an ion that came from a weak acid or weak base shifts the pH.'
      ],
      check(state) {
        const t = state.table;
        const where = Object.fromEntries(SALTS.map(s => [s.key, t.pieces[`c-${s.key}`].zone]));
        if (Object.values(where).some(z => !z || !z.startsWith('tray:'))) return { ok: false, notYet: true, msg: 'Drag every card into a tray.' };
        for (let i = 0; i < SALTS.length; i++) {
          const s = SALTS[i];
          const pH = flaskPHOf(s.solute);
          if (where[s.key] === `tray:${['acidic', 'neutral', 'basic'][kindOf(pH)]}`) continue;
          return { ok: false, msg: `A 0.10 M ${s.name.toLowerCase()} solution reads ${fmt(pH, 2)}.` };
        }
        return { ok: true };
      },
      get reward() {
        const p = Object.fromEntries(SALTS.map(s => [s.key, fmt(flaskPHOf(s.solute), 2)]));
        return {
          log: 'Sodium fluoride read basic and ammonium chloride read acidic.',
          title: 'Which Ions React',
          body: `$\\ce{Na+}$, $\\ce{K+}$, $\\ce{Cl-}$ and $\\ce{NO3-}$ come from strong acids and bases and leave water alone (pH ${p.nacl}). $\\ce{F-}$ takes $\\ce{H+}$ from water (${p.naf}); $\\ce{NH4+}$ gives $\\ce{H+}$ to water (${p.nh4cl}).`,
          model: { type: 'verdigris-scene', scene: 'four-salts' }
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-two-acids', title: 'An Acid Meets Another Acid\'s Base',
    briefing: {
      speaker: 'Vess',
      body: 'Hydrofluoric acid is mixed with acetate, the base left when acetic acid loses its $\\ce{H+}$. Both sides of this reaction hold an acid, so $K$ depends on which acid is stronger.',
      parts: [
        { title: 'Two Bases, One $\\ce{H+}$', body: 'When $\\ce{HF}$ meets acetate, $\\ce{H+}$ can end up on fluoride or on acetate. The reaction runs until the two directions balance, so it has a $K$.' },
        { title: '$K$ From Two $K_a$ Values', body: 'Split the reaction into two steps: one acid gives up $\\ce{H+}$, and the other base takes it. The first step has $K = K_a$ of its acid. The second is another acid\'s reaction run backward, so its $K$ is $1/K_a$ of that acid.' }
      ],
      worked: {
        find: '$K$ for $\\ce{HF + OH- <=> F- + H2O}$, from $K_a$ and $K_w$',
        steps: [
          { tex: '\\ce{HF <=> H+ + F-} \\quad K_a = \\hl{6.8 \\times 10^{-4}}', say: 'The acid gives up its $\\ce{H+}$.' },
          { tex: '\\ce{H+ + OH- <=> H2O} \\quad K = \\frac{1}{\\hl{K_w}}', say: 'Hydroxide takes it. This is water splitting, run backward.' },
          { tex: 'K = \\frac{\\hl{6.8 \\times 10^{-4}}}{\\hl{1.0 \\times 10^{-14}}} = \\hl{6.8 \\times 10^{10}}', say: 'When reactions are added, their constants multiply.' }
        ]
      }
    },
    prompt: 'What is $K$ for $\\ce{HF + CH3COO- <=> F- + CH3COOH}$?',
    widget,
    entry: { id: 'k', label: '$K$', unit: '' },
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 146, h: 70 }, recorder: { at: { x: 143, y: 2.4 }, size: { w: 5, h: 3.4 } },
      fixtures: [
        traceFixture('mix', { x: 50, y: 35 }, {
          title: '1.0 M of each mixed', runLabel: 'Mix', w: 96, h: 64, view: 36,
          x: { min: 0, max: 10, step: 5, label: 'Time', bare: true }, y: { min: 0, max: 1, step: 0.5, label: 'Concentration (mol/L)' },
          runs: [{ name: 'Mix', tag: 'Products', at: [4.4, 0.86], pts: sample(t => TWO_ACIDS.x * (1 - Math.exp(-0.9 * t)), 0, 10, 60), also: [{ pts: sample(t => 1 - TWO_ACIDS.x * (1 - Math.exp(-0.9 * t)), 0, 10, 60), tag: 'Reactants', at: [4.4, 0.14] }], before: [['HF', 5, 'aq'], ['CH3COO^-', 5, 'aq']], after: [['F^-', 4, 'aq'], ['CH3COOH', 4, 'aq'], ['HF', 1, 'aq'], ['CH3COO^-', 1, 'aq']] }]
        }),
        plaqueFixture('ka', 'The two acids', { x: 122, y: 35 }, ['$\\ce{HF}$: $K_a = 6.8 \\times 10^{-4}$', '$\\ce{CH3COOH}$: $K_a = 1.8 \\times 10^{-5}$'], { w: 44, h: 22 })
      ],
      zones: {}
    }),
    hints: [
      'Press "Mix" and see which side holds more once the curves level off.',
      'Decide which $K_a$ is used forward and which one is run backward.',
      'If the stronger acid is on the left, $K$ comes out greater than 1.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'k');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type a value for $K$.' };
      if (Math.abs(v - TWO_ACIDS.K) <= 1) return { ok: true };
      if (Math.abs(v - 1 / TWO_ACIDS.K) <= 0.002) return { ok: false, msg: `${v} is below 1, which would leave mostly $\\ce{HF}$ and acetate in the flask.` };
      const x = Math.sqrt(v) / (1 + Math.sqrt(v));
      return { ok: false, msg: `With $K = ${v}$, about ${Math.round(100 * x)}% would have changed over. The graph settles at 86%.` };
    },
    reward: {
      log: 'The stronger acid gave up its $\\ce{H+}$: $K = 38$.',
      title: 'The Weaker Acid Is Favored',
      body: '$\\ce{HF}$ is the stronger acid, so most of its $\\ce{H+}$ ended up on acetate. The balance favors the side with the weaker acid, and $K$ is the ratio of the two $K_a$ values.',
      math: {
        find: '$K$ for $\\ce{HF + CH3COO- <=> F- + CH3COOH}$',
        steps: [
          { tex: '\\ce{HF <=> H+ + F-} \\quad K_a = \\hl{6.8 \\times 10^{-4}}', say: 'Hydrofluoric acid gives up its $\\ce{H+}$.' },
          { tex: '\\ce{H+ + CH3COO- <=> CH3COOH} \\quad K = \\frac{1}{\\hl{1.8 \\times 10^{-5}}}', say: 'Acetate takes it, which is the reaction of acetic acid run backward.' },
          { tex: 'K = \\frac{\\hl{6.8 \\times 10^{-4}}}{\\hl{1.8 \\times 10^{-5}}} = \\hl{38}', say: 'Multiply the two constants.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  (() => {
    return {
      id: 's6-excess',
      title: 'Acid Left Over',
      briefing: {
        speaker: 'Vess',
        parts: [
          {
            title: 'Unequal Amounts',
            see: 'limiting-reactant',
            body: 'When acid and base are mixed in unequal amounts, whichever reactant (starting substance) has more moles left over sets the pH. Remember to divide mL by 1000 to convert to liters.'
          }
        ],
        worked: {
          find: 'pH of 15 mL of 0.10 M $\\ce{NaOH}$ mixed with 25 mL of 0.10 M $\\ce{HCl}$',
          steps: [
            { tex: '\\text{mol }\\ce{H3O+} = 0.025 \\times 0.10 = \\hl{0.0025\\text{ mol}}', say: 'Multiply volume in liters by concentration to get moles of acid.' },
            { tex: '\\text{mol }\\ce{OH-} = 0.015 \\times 0.10 = \\hl{0.0015\\text{ mol}}', say: 'Do the same for the base.' },
            { tex: '0.0025 - 0.0015 = \\hl{0.0010\\text{ mol }\\ce{H3O+}}', say: 'One $\\ce{OH-}$ uses up one $\\ce{H3O+}$, so subtract to find what is left.' },
            { tex: '[\\ce{H3O+}] = \\frac{0.0010}{0.025 + 0.015} = \\hl{0.025\\text{ M}}', say: 'Divide the leftover moles by the combined volume of both solutions.' },
            { tex: '\\text{pH} = -\\log(0.025) = \\hl{1.60}', say: 'Take the negative log to find the pH.' }
          ]
        },
        body: 'When acid and base are mixed in unequal amounts, the leftover moles spread through the total volume decide the pH.'
      },
      prompt: 'What is the pH after 20 mL of 0.10 M $\\ce{NaOH}$ is mixed with 30 mL of 0.10 M $\\ce{HCl}$?',
      widget,
      entry: { id: 'ph', label: 'pH', unit: '' },
      table: mixTable(S6, { pH: false, w: 116, window: 46, title: 'Mixing flask' }),
      hints: [
        'Add the $\\ce{NaOH}$ and look at how much of the $\\ce{H3O+}$ is left.',
        'Compare the moles of $\\ce{H3O+}$ at the start with the moles of $\\ce{OH-}$ added.',
        'Divide the moles of $\\ce{H3O+}$ left over by the total volume of both solutions, then take $-\\log$.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'ph');
        if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
        const r = mixAfter(S6, 1);
        if (Math.abs(v - r.pH) <= TOL_PH) return { ok: true };
        const win = '1 of every 3 $\\ce{H3O+}$ ions is left over';
        if (Math.abs(v - 7) <= 0.1) return { ok: false, msg: `${win}; pH 7.00 would mean none was left.` };
        if (Math.abs(v - 1) <= 0.05) return { ok: false, msg: `${win}; pH 1.00 is the $\\ce{HCl}$ before any $\\ce{NaOH}$ is added.` };
        if (Math.abs(v - 1.48) <= 0.03) return { ok: false, msg: `pH 1.48 is the leftover $\\ce{H3O+}$ in 30 mL, but the flask now holds both solutions.` };
        return { ok: false, msg: `${win}, in both volumes together. That does not give pH ${fmt(v, 2)}.` };
      },
      get reward() {
        const r = mixAfter(S6, 1);
        return {
          log: 'The acid left over decided the pH.',
          title: 'Excess Decides',
          body: `The $\\ce{OH-}$ ran out first, so the $\\ce{H3O+}$ left over sets the pH: ${fmt(r.pH, 2)}. Whichever is in excess, the acid or the base, decides.`,
          math: {
            find: 'The pH of 20 mL of 0.10 M $\\ce{NaOH}$ in 30 mL of 0.10 M $\\ce{HCl}$',
            steps: [
              { tex: '\\text{moles of }\\ce{H3O+} = 0.030 \\times 0.10 = \\hl{0.0030\\text{ mol}}', say: 'Multiply the volume in liters by the concentration to get the moles of acid.' },
              { tex: '\\text{moles of }\\ce{OH-} = 0.020 \\times 0.10 = \\hl{0.0020\\text{ mol}}', say: 'Do the same for the base.' },
              { tex: '0.0030 - 0.0020 = \\hl{0.0010\\text{ mol}}', say: 'Each $\\ce{OH-}$ uses up one $\\ce{H3O+}$, so subtract to find the $\\ce{H3O+}$ left over.' },
              { tex: '[\\ce{H3O+}] = \\frac{0.0010\\text{ mol}}{0.030\\text{ L} + 0.020\\text{ L}} = \\hl{0.020\\text{ M}}', say: 'The leftover $\\ce{H3O+}$ is spread through both solutions, so divide by the total volume.' },
              { tex: '\\text{pH} = -\\log(0.020) = \\hl{1.70}', say: 'Take the negative logarithm of the concentration.' }
            ]
          }
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const f2 = flaskFixture('f1', { x: 37, y: 2 + 60.5 / 2 }, { solute: ACETATE, label: 'Sodium acetate', w: 68, window: 45, ions: ['Na+', 'CH3COO-'], meter: false });
    return {
      id: 's7-acetate',
      title: 'Finding a Salt’s pH',
      briefing: {
        speaker: 'Vess',
        parts: [
          {
            title: 'Calculating a Salt’s pH',
            body: 'Because $K_a \\times K_b = K_w$ (Bench 3), we can find $K_b$ for a weak acid’s conjugate base. Then solve for $[\\ce{OH-}]$ just as you solved for $[\\ce{H3O+}]$ in a weak acid.'
          },
          {
            title: 'Worked Example: Sodium Fluoride',
            body: 'Study the sodium fluoride example below before calculating the pH of sodium acetate.'
          }
        ],
        body: 'A salt’s pH is found like the pH of a weak base: its ion takes $\\ce{H+}$ from water, and $K_b = \\frac{K_w}{K_a}$ says how much $\\ce{OH-}$ that makes.',
        worked: {
          title: 'Worked example: pH of 0.20 M NaF',
          find: 'Find the pH of 0.20 M $\\ce{NaF}$ ($K_a(\\ce{HF}) = 6.8 \\times 10^{-4}$).',
          steps: [
            { tex: 'K_b = \\frac{K_w}{K_a} = \\frac{1.0 \\times 10^{-14}}{6.8 \\times 10^{-4}} = \\hl{1.5 \\times 10^{-11}}', say: '$\\ce{NaF}$ splits into $\\ce{Na+}$ and $\\ce{F-}$ ($0.20\\text{ M}$). Find $K_b$ for $\\ce{F-}$ from $K_a$ of $\\ce{HF}$.' },
            { tex: 'K_b = \\frac{[\\ce{HF}][\\ce{OH-}]}{[\\ce{F-}]} = \\frac{x^2}{0.20 - x} \\approx \\frac{x^2}{\\hl{0.20}}', say: 'In $\\ce{F- + H2O <=> HF + OH-}$, call the $\\ce{OH-}$ made $x$. It is tiny next to 0.20, so drop it from the bottom.' },
            { tex: 'x^2 = (1.5 \\times 10^{-11})(0.20) = \\hl{3.0 \\times 10^{-12}}', say: 'Multiply $K_b$ by the starting fluoride concentration 0.20 M.' },
            { tex: 'x = [\\ce{OH-}] = \\sqrt{3.0 \\times 10^{-12}} = \\hl{1.7 \\times 10^{-6}\\text{ M}}', say: 'Take the square root to find $[\\ce{OH-}]$ (far under 5% of 0.20 M).' },
            { tex: '\\text{pOH} = -\\log(1.7 \\times 10^{-6}) = \\hl{5.77},\\quad \\text{pH} = 14 - 5.77 = \\hl{8.23}', say: 'Convert $[\\ce{OH-}]$ to pOH, then subtract from 14 to get pH.' }
          ]
        }
      },
      prompt: 'What is the pH of 0.10 M sodium acetate (to two decimal places)?',
      widget,
      entry: { id: 'ph', label: 'pH', unit: '' },
      table: phTable({ fixtures: [f2.fixture, plaqueFixture('plate', 'Acetate ($\\ce{CH3COO-}$)', { x: 100, y: 33 }, [`Acetic acid $K_a = ${sciTex(ACIDS.acetic.Ka, 2)}$`, `Acetate $K_b = \\frac{K_w}{K_a} = 5.6 \\times 10^{-10}$`], { w: 50 })] }, { w: 128, h: 68 }),
      hints: [
        'Look at the acetate concentration on the flask and the $K_b$ value on the plate.',
        'Set up $K_b = \\frac{x^2}{c}$ with this flask’s concentration to find $[\\ce{OH-}]$, then take $-\\log$ to get pOH.',
        'Subtract pOH from 14 to get pH.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'ph');
        if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
        const s = flaskSol({ solute: ACETATE });
        if (Math.abs(v - s.pH) <= TOL_PH) return { ok: true };
        if (Math.abs(v - s.pOH) <= 0.05) return { ok: false, msg: 'That number is the pOH; subtract it from 14 to get pH.' };
        if (Math.abs(v - 7) <= 0.1) return { ok: false, msg: `Sodium acetate is basic (0.050 M read ${fmt(mixAfter(S3, EQUAL_K).pH, 2)} earlier), not neutral.` };
        return { ok: false, msg: `pH ${fmt(v, 2)} does not match 0.10 M sodium acetate.` };
      },
      get reward() {
        const s = flaskSol({ solute: ACETATE });
        return {
          log: 'The constant for acetate gave the pH of the salt.',
          title: 'pH of a Salt',
          body: `Acetate makes only $${sciTex(s.oh, 2)}$ M $\\ce{OH-}$, but that is enough to bring the pH to ${fmt(s.pH, 2)}.`,
          math: {
            find: 'pH of 0.10 M sodium acetate',
            steps: [
              { tex: 'K_b = \\frac{1.0 \\times 10^{-14}}{1.8 \\times 10^{-5}} = \\hl{5.6 \\times 10^{-10}}', say: 'Find $K_b$ for acetate from $K_a$ of acetic acid.' },
              { tex: 'K_b = \\frac{[\\ce{CH3COOH}][\\ce{OH-}]}{[\\ce{CH3COO-}]} \\approx \\frac{x^2}{\\hl{0.10}}', say: 'Each acetate that takes $\\ce{H+}$ from water makes one $\\ce{CH3COOH}$ and one $\\ce{OH-}$, so call both $x$.' },
              { tex: 'x^2 = (5.6 \\times 10^{-10})(0.10) = \\hl{5.6 \\times 10^{-11}}', say: 'Multiply both sides by 0.10.' },
              { tex: '[\\ce{OH-}] = \\sqrt{5.56 \\times 10^{-11}} = \\hl{7.45 \\times 10^{-6}\\text{ M}}', say: 'Take the square root to get $[\\ce{OH-}]$ (using unrounded $K_b = 5.56 \\times 10^{-10}$).' },
              { tex: '\\text{pOH} = -\\log(7.45 \\times 10^{-6}) = \\hl{5.13},\\quad \\text{pH} = 14 - 5.13 = \\hl{8.87}', say: 'Convert $[\\ce{OH-}]$ to pOH and subtract from 14 to get pH 8.87.' }
            ]
          }
        };
      }
    };
  })()
];

export const DEBRIEF = {
  title: 'Neutralization and Salts',
  body: 'Neutralizing an acid and base does not always end at pH 7. If the acid or the base it came from is weak, its leftover ion reacts with water to make the salt acidic or basic.'
};

const put = (piece, to) => ({ place: { piece, to } });
const pours = n => Array.from({ length: n }, () => ({ run: 'mix' }));

export const SOLUTIONS = [
  [...pours(EQUAL_K)],
  [put('seven', 'slot:guess')],
  [...pours(EQUAL_K), put('basic', 'slot:ans')],
  [...pours(EQUAL_K), put('acidic', 'slot:ans')],
  [put('c-nacl', 'tray:neutral'), put('c-naf', 'tray:basic'), put('c-nh4cl', 'tray:acidic'), put('c-kno3', 'tray:neutral')],
  [{ run: 'mix' }, { type: { entry: 'k', value: '38' } }],
  [{ type: { entry: 'ph', value: '1.70' } }],
  [{ type: { entry: 'ph', value: '8.87' } }]
];

export const MISSES = [
  [...pours(EQUAL_K + 1)],
  [],
  [...pours(EQUAL_K), put('neutral', 'slot:ans')],
  [...pours(EQUAL_K), put('neutral', 'slot:ans')],
  [put('meter', 'slot:f2.seat'), put('c-nacl', 'tray:neutral'), put('c-naf', 'tray:neutral'), put('c-nh4cl', 'tray:acidic'), put('c-kno3', 'tray:neutral')],
  [{ run: 'mix' }, { type: { entry: 'k', value: '0.026' } }],
  [{ type: { entry: 'ph', value: '7' } }],
  [{ type: { entry: 'ph', value: '5.13' } }]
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

export const CHECKS = { S1, S3, S4, S6, SALTS, ACETATE, EQUAL_K, mixAfter, TOL_PH, titrationPH, concText };
