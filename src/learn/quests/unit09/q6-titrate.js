/**
 * Unit 9 · Bench 6 — Titration Curves (q6-titrate)
 *
 * Verdigris's titration bench, on the ph kit: a burette held to pour (`table/kits/ph-burette.js`, the glass of `q9-titrate`), a flat curve
 * that draws only what was poured, with a marker that reads it back (`ph-curve.js`), and the molecules in the flask (`ph-titr.js`).
 * Eight stages and ONE click: "the equivalence point is always pH 7".
 *
 *   1  typed: the volume that uses up 25.0 mL of 0.100 M hydrochloric acid                          -> titration curve
 *   2  PREDICT: the pH at the equivalence point of acetic acid
 *   3  hydrochloric and acetic acid poured together: acidic, neutral or basic at equivalence
 *   4  acetic and formic acid: the pH half way to equivalence is each acid's pKa                     -> half-equivalence point
 *   7  four indicators in a rack over a flask of acetic acid: which one changes with the steep rise
 *   8  sulfurous acid: how many protons does one molecule give up                                    -> polyprotic acid
 *   9  ammonia titrated with hydrochloric acid: the same curve upside down, ending below 7 (the Leach asks for this)
 *   10  typed: Ka of an acid of unknown strength (find the equivalence volume, then read half way)
 *
 * Every pH is `engine/phdata.js` (`titrationML`, charge balance with water, no approximation); every volume a dye turns at is the planner's
 * too. This quest pays no XP.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { phTable, note, tag, pieceIn, concText, buretteFixture, curveFixture, titrFixture } from '../../table/kits/ph.js';
import {
  ACIDS, BASES, INDICATORS, TITRATION_UNKNOWNS, fmt, sciTex, pOf, titrationML, equivalenceML, indicatorWindowML, indicatorEndsAtEquivalence, titrationPH
} from '../../engine/phdata.js';
import { matterTable } from '../../table/kits/matter.js';
import { traceFixture, traceRead, boxesFixture, sample as curveOf } from '../../table/kits/matter-trial.js';

export const meta = { stageCount: 10 };

export const VOCABULARY = [
  { term: /\btitration curve\b/i, introducedAt: 1 },
  { term: /\bhalf-equivalence point\b/i, introducedAt: 4 },
  { term: /\bpolyprotic\b/i, introducedAt: 8 }
];

/** Words used from `q3-weak` (Ka, pKa, weak acid) and `q9-titrate` (burette, equivalence point, indicator). */
export const BUILDS_ON = ['unit09/q3-weak', 'unit09/q9-titrate'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit09/q6-titrate';
const GUESS = { below: 'Below 7', seven: 'Exactly 7', above: 'Above 7' };

/* ---------------------------------------------------------------- what each stage's flasks hold (inputs; every figure shown is the planner's) */

const CT = 0.100;
const weak = (Ka, c0, V0 = 25) => ({ analyte: { type: 'weakAcid', Ka }, c0, V0, ct: CT });
const HCL = { analyte: { type: 'strongAcid' }, c0: 0.100, V0: 25, ct: CT };
const ACETIC = weak(ACIDS.acetic.Ka, 0.100);
const FORMIC = weak(ACIDS.formic.Ka, 0.100, 20);
const ACETIC_DYES = weak(ACIDS.acetic.Ka, 0.150, 20);
const SULFUROUS = { analyte: { type: 'diprotic', Ka: ACIDS.sulfurous.Ka }, c0: 0.0500, V0: 20, ct: CT };
const AMMONIA = { analyte: { type: 'weakBase', Kb: BASES.nh3.Kb }, c0: 0.100, V0: 25, ct: CT };
const UNKNOWN_WEAK = weak(TITRATION_UNKNOWNS.weak.Ka, TITRATION_UNKNOWNS.weak.c);
const DYES = ['methylOrange', 'methylRed', 'bromothymol', 'phenolphthalein'];
const RIGHT_DYE = DYES.filter(id => indicatorEndsAtEquivalence(ACETIC_DYES, INDICATORS[id]));

const sub = s => `${s.V0.toFixed(1)} mL, ${concText(s.c0)}`;
const sample = (title, spec, o = {}) => ({ title, sub: sub(spec), ...spec, meter: true, ...o });
const eq = spec => equivalenceML(spec);
const mL1 = v => (Math.round(v * 10) / 10).toFixed(1);
const capital = t => t[0].toUpperCase() + t.slice(1);
const pKaLine = id => `$\\text{p}K_a = ${fmt(pOf(ACIDS[id].Ka), 2)}$`;

const TOL_V = 0.5 + 1e-6;
const TOL_KA = 0.12;

const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const place = (piece, to) => ({ place: { piece, to } });

/** One flask: burette on the left, curve beside it, and (with `inside`) its molecules in a row below. */
const oneFlask = (bur, curve, inside = null) => (inside
  ? [
      buretteFixture('bur', { x: 27, y: 31 }, bur),
      curveFixture('curve', { x: 104, y: 31 }, { burette: 'bur', mark: true, w: 100, h: 58, ...curve }),
      titrFixture('inside', { x: 78, y: 82.5 }, { of: 'bur', w: 152, h: 38, ...inside })
    ]
  : [
      buretteFixture('bur', { x: 27, y: 40 }, { h: 76, ...bur }),
      curveFixture('curve', { x: 96, y: 40 }, { burette: 'bur', mark: true, w: 84, h: 76, ...curve })
    ]);
const ONE = { w: 156, h: 104 }; const ONE_BARE = { w: 140, h: 80 };
/** Two flasks poured together, one curve for both, and the molecules of the first. */
const twoFlasks = (bur, curve, inside) => [
  buretteFixture('bur', { x: 52, y: 31 }, bur),
  curveFixture('curve', { x: 151, y: 31 }, { burette: 'bur', mark: true, w: 94, h: 58, ...curve }),
  titrFixture('inside', { x: 100, y: 82.5 }, { of: 'bur', w: 196, h: 38, ...inside })
];
const TWO = { w: 200, h: 104 };
/** Answer cards given from the choice bar; the slot is where the chosen one stands. */
const answers = (list, slot, at) => ({
  pieces: list.map(([id, label], i) => tag(id, label, { x: 30 + i * 30, y: 20 })),
  zones: { slots: [{ id: slot, label: 'Answer', at, size: { w: 22, h: 12 } }] }
});

/** Stage 5: 25.0 mL of 0.10 M acetic acid with 0.10 M NaOH; the four points and what 8 particles of acid have become there. */
const pointPH = v => titrationPH({ analyte: { type: 'weakAcid', Ka: 1.8e-5 }, c0: 0.1, V0: 0.025, ct: 0.1, vt: v / 1000 }).pH;
const ACETIC_LINE = curveOf(pointPH, 0, 40, 160);
export const MIXES = [{ id: 'm1', name: 'A', HA: 4, A: 4 }, { id: 'm2', name: 'B', HA: 2, A: 6 }, { id: 'm3', name: 'C', HA: 6, A: 2 }, { id: 'm4', name: 'D', HA: 0, A: 8 }];
export const POINTS = [{ name: '1', v: 6.25, mix: 'm3' }, { name: '2', v: 12.5, mix: 'm1' }, { name: '3', v: 18.75, mix: 'm2' }, { name: '4', v: 25, mix: 'm4' }];

/** Stage 6: A, a weaker acid (Ka 1.0e-8); B, a stronger one (Ka 1.0e-3); C, acetic acid with 0.20 M NaOH. */
const lineOf = (Ka, ct) => curveOf(v => titrationPH({ analyte: { type: 'weakAcid', Ka }, c0: 0.1, V0: 0.025, ct, vt: v / 1000 }).pH, 0, 40, 160);
export const REDRAW = [{ id: 'ca', name: 'A', at: [4, 8], line: lineOf(1e-8, 0.1) }, { id: 'cb', name: 'B', at: [15, 2.4], line: lineOf(1e-3, 0.1) }, { id: 'cc', name: 'C', at: [15.5, 12], line: lineOf(1.8e-5, 0.2) }];

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-curve',
    title: 'Using Up the Acid',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Beyond a Single Color Flash',
          body: 'On the last bench, an indicator signaled only one moment near equivalence. Now we track the pH throughout the entire titration.'
        },
        {
          title: 'Reading a Titration Curve',
          body: 'A titration curve plots pH on the vertical axis against volume of base added (mL) on the horizontal axis. Watch both the ions and the curve as you titrate $\\ce{HCl}$.'
        }
      ],
      body: 'A titration curve plots the pH in the flask against the volume of base added. Watch both the ions and the curve as you titrate $\\ce{HCl}$.'
    },
    prompt: 'What volume of $\\ce{NaOH}$ uses up all the $\\ce{HCl}$ in the flask?',
    widget,
    entry: { id: 'v', label: 'Volume', unit: 'mL' },
    table: phTable({
      fixtures: oneFlask({ samples: [sample('Hydrochloric acid', HCL)] }, { series: [{ sample: 0, name: 'Hydrochloric acid' }], xMax: 50 }, { acid: 'H3O+', places: 5 })
    }, ONE),
    hints: [
      'Watch the molecules in the flask as you titrate.',
      'Compare the curve before and after the last $\\ce{H3O+}$ is gone.',
      'Slide the cursor to the middle of the steepest part of the curve and read its volume.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'v');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      if (Math.abs(v - eq(HCL)) <= TOL_V) return { ok: true };
      if (v > 50) return { ok: false, msg: 'The burette holds only 50 mL.' };
      const pH = fmt(titrationML(HCL, v), 2);
      return { ok: false, msg: v < eq(HCL)
        ? `At ${mL1(v)} mL the pH is ${pH}. There is still $\\ce{H3O+}$ from the acid in the flask.`
        : `At ${mL1(v)} mL the pH is ${pH}. $\\ce{OH-}$ is already left over in the flask.` };
    },
    get reward() {
      return {
        log: 'The pH jumped at 25.0 mL.',
        title: 'The Titration Curve',
        body: `The pH rises slowly while $\\ce{H3O+}$ is left, then jumps at ${mL1(eq(HCL))} mL, when the last of it is gone. That jump marks the equivalence point.`,
        model: { type: 'verdigris-scene', scene: 'curve-strong' }
      };
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'The Next Acid',
    choice: { slot: 'guess', options: ['below', 'seven', 'above'] },
    predict: true,
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Comparing Two Equivalence Points',
          body: 'In Stage 1, strong $\\ce{HCl}$ jumped through pH 7.00 at its equivalence point because $\\ce{Na+}$ and $\\ce{Cl-}$ leave water neutral.'
        },
        {
          title: 'What Acetic Acid Leaves',
          body: 'Recall from Bench 5 what ion acetic acid leaves behind when neutralized with $\\ce{NaOH}$. Predict the pH at its equivalence point.'
        }
      ],
      body: 'Strong $\\ce{HCl}$ jumped through pH 7.00 at equivalence. Recall what ion acetic acid leaves behind and predict its equivalence pH.'
    },
    prompt: 'Predict: What pH will acetic acid read at its equivalence point, if $\\ce{HCl}$ read 7.00 at its own?',
    widget,
    table: phTable({
      pieces: ['below', 'seven', 'above'].map((id, i) => note(id, GUESS[id], { x: 22 + i * 36, y: 14 })),
      fixtures: [
        buretteFixture('bur', { x: 52, y: 31 }, { samples: [sample('Hydrochloric acid', HCL, { meter: false }), sample('Acetic acid', ACETIC, { meter: false })], pour: false })
      ],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 52, y: 12 }, size: { w: 36, h: 14 } }] }
    }, { w: 104, h: 62 }),
    hints: [
      'Look at what is different about the two flasks.',
      'Compare the ion each acid leaves behind: chloride from $\\ce{HCl}$, and acetate from acetic acid.',
      'Think back to the salts you tested, and what each of those ions did in water.'
    ],
    check(state) {
      if (!pieceIn(state.table, 'guess')) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = pieceIn(state.table, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: { log: 'Prediction recorded.', title: 'Prediction Recorded', body: 'Now titrate both acids together and see.' }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-compare',
    title: 'Two Acids, One Volume',
    choice: { slot: 'pick', options: ['p-below', 'p-seven', 'p-above'] },
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Testing Both Side by Side',
          body: 'Titrate both acids together to test your prediction and compare the shape of each curve at the equivalence volume.'
        }
      ],
      body: 'Titrate both acids together to compare their curves at the equivalence volume.'
    },
    get prompt() { return guessLine('At its equivalence point, is the acetic acid flask acidic, neutral, or basic?', recall(QUEST_KEY)); },
    widget,
    table: phTable({
      ...answers([['p-below', 'Acidic'], ['p-seven', 'Neutral'], ['p-above', 'Basic']], 'pick', { x: 100, y: 10 }),
      fixtures: twoFlasks(
        { samples: [sample('Acetic acid', ACETIC), sample('Hydrochloric acid', HCL)] },
        { series: [{ sample: 0, name: 'Acetic' }, { sample: 1, name: 'Hydrochloric' }], xMax: 50 },
        { acid: 'CH3COOH', places: 4 })
    }, TWO),
    hints: [
      'Watch the acetic acid molecules in the flask until the last one has reacted.',
      'Compare the two curves at the volume where both jump.',
      'Slide the cursor to the middle of the jump and compare the acetic acid pH with 7.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-above') return { ok: true };
      const e = eq(ACETIC);
      return { ok: false, msg: `At ${mL1(e)} mL, where both curves jump, the $\\ce{HCl}$ flask reads ${fmt(titrationML(HCL, e), 2)} and the acetic acid flask reads ${fmt(titrationML(ACETIC, e), 2)}.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const e = eq(ACETIC);
      const verdict = g === 'above' ? 'Your prediction was right. ' : g ? 'Not what you predicted. ' : '';
      return {
        log: 'Acetic acid reached its equivalence point above pH 7.',
        title: 'Not Always 7',
        body: `${verdict}Both acids were used up at ${mL1(e)} mL, but the acetic acid flask read ${fmt(titrationML(ACETIC, e), 2)}. The acetate left behind takes $\\ce{H+}$ from water, which makes $\\ce{OH-}$.`,
        model: { type: 'verdigris-scene', scene: 'acetate-water' }
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-half',
    title: 'Halfway There',
    choice: { slot: 'pick', options: ['p-seven', 'p-pka', 'p-eq'] },
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'The $\\text{p}K_a$ Scale',
          see: 'log-scale',
          body: 'Notice how gently acetic acid’s curve climbed before the jump. Just as $\\text{pH} = -\\log[\\ce{H3O+}]$, we define $\\text{p}K_a = -\\log K_a$ (for example, $\\ce{HF}$ has $K_a = 6.8 \\times 10^{-4}$, so $\\text{p}K_a = 3.17$).'
        },
        {
          title: 'Halfway to Equivalence',
          body: 'Titrate acetic acid and formic acid, then slide the curve cursor to half of each acid’s equivalence volume to compare the pH with the $\\text{p}K_a$ printed under each flask.'
        }
      ],
      body: '$\\text{p}K_a$ is $-\\log K_a$, just as pH is $-\\log[\\ce{H3O+}]$. Compare the pH halfway to equivalence with each acid’s $\\text{p}K_a$.'
    },
    prompt: 'When half of the acid has been used up, what does the pH equal?',
    widget,
    table: phTable({
      ...answers([['p-seven', 'Exactly 7'], ['p-pka', 'The $\\text{p}K_a$ of the acid'], ['p-eq', 'Half the pH at equivalence']], 'pick', { x: 100, y: 10 }),
      fixtures: twoFlasks(
        { samples: [sample('Acetic acid', ACETIC, { sub: `${sub(ACETIC)}, ${pKaLine('acetic')}` }), sample('Formic acid', FORMIC, { sub: `${sub(FORMIC)}, ${pKaLine('formic')}` })], cap: 40 },
        { series: [{ sample: 0, name: 'Acetic' }, { sample: 1, name: 'Formic' }], xMax: 40 },
        { acid: 'CH3COOH', places: 4 })
    }, TWO),
    hints: [
      'Find the volume where each curve jumps; the two flasks jump at different volumes.',
      'Slide the cursor to half of each of those volumes and read that acid’s pH.',
      'Compare each halfway pH with the numbers printed under that flask.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-pka') return { ok: true };
      const e = eq(ACETIC);
      return { ok: false, msg: `The acetic acid curve jumps at ${mL1(e)} mL, so half of the acid is used up at ${mL1(e / 2)} mL. The pH there is ${fmt(titrationML(ACETIC, e / 2), 2)}.` };
    },
    get reward() {
      const h1 = eq(ACETIC) / 2; const h2 = eq(FORMIC) / 2;
      const Ka = ACIDS.acetic.Ka;
      return {
        log: 'Halfway to equivalence the pH matched the $\\text{p}K_a$.',
        title: 'The Half-Equivalence Point',
        body: `Halfway, acetic acid read ${fmt(titrationML(ACETIC, h1), 2)} and formic acid read ${fmt(titrationML(FORMIC, h2), 2)}, the same as each $\\text{p}K_a$ to within 0.01. This is the half-equivalence point.`,
        math: {
          find: 'Why the pH of acetic acid equals its $\\text{p}K_a$ halfway.',
          steps: [
            { tex: 'K_a = \\frac{[\\ce{H3O+}][\\ce{CH3COO-}]}{[\\ce{CH3COOH}]}', say: 'Start from the $K_a$ of acetic acid.' },
            { tex: '[\\ce{CH3COO-}] = \\hl{[\\ce{CH3COOH}]}', say: 'Halfway, half of the acid has turned into acetate, so there is as much of one as of the other.' },
            { tex: `K_a = [\\ce{H3O+}] = \\hl{${sciTex(Ka, 2)}}`, say: 'Equal amounts on the top and bottom cancel.' },
            { tex: `\\text{pH} = \\text{p}K_a = -\\log(${sciTex(Ka, 2)}) = \\hl{${fmt(pOf(Ka), 2)}}`, say: 'Take the negative log of both sides; the rounded 4.74 matches the curve’s 4.75 to within 0.01.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-pictures', title: 'What Is in the Flask?',
    briefing: {
      speaker: 'Vess',
      body: 'Four points are marked on the curve for acetic acid. Each picture shows the acetic acid and acetate in the flask at one of those points.',
      parts: [
        { title: 'Two Particles to Count', body: 'As $\\ce{NaOH}$ goes in, each $\\ce{OH-}$ turns one acetic acid molecule, $\\ce{CH3COOH}$, into one acetate ion, $\\ce{CH3COO-}$. The total stays the same.' },
        { title: 'Match Them Up', body: 'In the pictures, $\\ce{HA}$ is acetic acid and $\\ce{A-}$ is acetate. Water and $\\ce{Na+}$ are left out. Match every picture to a point first, then add the base to check.' }
      ]
    },
    prompt: 'Which picture shows the flask at each marked point?',
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 150, h: 131 }, recorder: { at: { x: 147, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: MIXES.map((m, i) => ({ ...tag(m.id, `Picture ${m.name}`, { x: 17 + i * 29, y: 123 }), r: 6.8 })),
      fixtures: [
        boxesFixture('look', { x: 75, y: 18 }, MIXES.map(m => ({ name: `Picture ${m.name}`, parts: [['HA', m.HA, 'aq'], ['A^-', m.A, 'aq']].filter(q => q[1]) })), { w: 142, h: 32, title: '' }),
        traceFixture('flask', { x: 50, y: 72 }, {
          title: 'Acetic acid and NaOH', dialLabel: 'Point', runLabel: 'Look in the Flask', w: 92, h: 70, view: 34,
          x: { min: 0, max: 40, step: 10, label: 'NaOH added (mL)' }, y: { min: 0, max: 14, step: 2, label: 'pH' },
          always: [{ pts: ACETIC_LINE, tag: '' }, ...POINTS.map(q => ({ pts: [[q.v, pointPH(q.v)], [q.v, pointPH(q.v)]], dots: 'only', tag: q.name, at: [q.v, pointPH(q.v)] }))],
          runs: POINTS.map(q => { const m = MIXES.find(o => o.id === q.mix); return { name: q.name, tag: '', dots: 'only', pts: [[q.v, pointPH(q.v)], [q.v, pointPH(q.v)]], before: [['HA', 8, 'aq'], ['OH^-', m.A, 'aq']], after: [['HA', m.HA, 'aq'], ['A^-', m.A, 'aq'], ['H2O', m.A, 'l']].filter(o => o[1]) }; }),
          gate: { slots: POINTS.map(q => `p${q.name}`) }, gateMsg: 'Match all four pictures first, then look in the flask.'
        })
      ],
      zones: { slots: POINTS.map((q, i) => ({ id: `p${q.name}`, label: `Point ${q.name}`, at: { x: 116, y: 44 + i * 20 }, size: { w: 30, h: 12 } })) }
    }),
    hints: [
      'Find where the equivalence point and the halfway point are on the curve.',
      'Compare the count of acetic acid with the count of acetate in each picture.',
      'Halfway to the equivalence point, half of the acid has become acetate.'
    ],
    check(state) {
      const t = state.table; const at = z => Object.values(t.pieces).find(p => p.zone === `slot:${z}`)?.id;
      if (POINTS.some(q => !at(`p${q.name}`))) return { ok: false, notYet: true, msg: 'Match all four pictures.' };
      if (!traceRead(t, 'flask').all) return { ok: false, notYet: true, msg: 'Look in the flask at all four points to check.' };
      const bad = POINTS.find(q => at(`p${q.name}`) !== q.mix); if (!bad) return { ok: true };
      const m = MIXES.find(o => o.id === bad.mix); const g = MIXES.find(o => o.id === at(`p${bad.name}`));
      return { ok: false, msg: `At point ${bad.name} the flask held ${m.HA} acetic acid and ${m.A} acetate. Picture ${g.name} shows ${g.HA} and ${g.A}.` };
    },
    reward: {
      log: 'Acetic acid turned into acetate, one for each hydroxide ion added.',
      title: 'The Curve Counts Particles',
      body: 'Before halfway, acetic acid outnumbers acetate; at halfway they are equal, and after it acetate leads. At the equivalence point only acetate is left, which makes the flask basic.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-redraw', title: 'Two Changes, Two Curves',
    briefing: {
      speaker: 'Vess',
      body: 'The solid curve is $25\\text{ mL}$ of $0.10\\text{ M}$ acetic acid with $0.10\\text{ M}$ $\\ce{NaOH}$. Each change below is made on its own, and each one gives a new curve.',
      parts: [
        { title: 'One Curve You Know', body: 'The solid curve is acetic acid with $0.10\\text{ M}$ $\\ce{NaOH}$. The dashed curves A, B and C are three other titrations of the same amount of acid.' },
        { title: 'One Change at a Time', body: 'In the first change, the $\\ce{NaOH}$ is twice as concentrated. In the second, the acid is a weaker one with a smaller $K_a$. Everything else stays the same.' }
      ]
    },
    prompt: 'Which curve does each change give?',
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 146, h: 90 }, recorder: { at: { x: 143, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: REDRAW.map((c, i) => tag(c.id, `Curve ${c.name}`, { x: 26 + i * 32, y: 82 })),
      fixtures: [traceFixture('curve', { x: 53, y: 36 }, {
        title: 'pH as NaOH is added', dialLabel: 'Change', runLabel: 'Titrate', w: 100, h: 68,
        x: { min: 0, max: 40, step: 10, label: 'NaOH added (mL)' }, y: { min: 0, max: 14, step: 2, label: 'pH' },
        always: [{ pts: ACETIC_LINE, tag: '' }, ...REDRAW.map(c => ({ pts: c.line, dash: true, tag: c.name, at: c.at }))],
        runs: [{ name: 'Stronger NaOH', tag: '', alone: true, pts: REDRAW[2].line }, { name: 'Weaker acid', tag: '', alone: true, pts: REDRAW[0].line }],
        gate: { slots: ['conc', 'weak'] }, gateMsg: 'Choose a curve for both changes first, then titrate.'
      })],
      zones: { slots: [['conc', 'NaOH twice as strong', 16], ['weak', 'A weaker acid', 42]].map(([id, label, y]) => ({ id, label, at: { x: 125, y }, size: { w: 32, h: 13 } })) }
    }),
    hints: [
      'Look at two places on each curve: where it begins, and the volume where it rises steeply.',
      'Work out how much $\\ce{NaOH}$ each change needs to use up the same amount of acid.',
      'How weak the acid is changes the pH before the steep rise, but not the volume where the rise happens.'
    ],
    check(state) {
      const t = state.table; const at = z => Object.values(t.pieces).find(p => p.zone === `slot:${z}`)?.id;
      if (!at('conc') || !at('weak')) return { ok: false, notYet: true, msg: 'Choose a curve for both changes.' };
      if (!traceRead(t, 'curve').all) return { ok: false, notYet: true, msg: 'Titrate with both changes to test your answer.' };
      if (at('conc') !== 'cc') return { ok: false, msg: `With the stronger $\\ce{NaOH}$, the steep rise came at 12.5 mL. Curve ${REDRAW.find(c => c.id === at('conc')).name} does not rise there.` };
      if (at('weak') !== 'ca') return { ok: false, msg: `The weaker acid started at pH ${REDRAW[0].line[0][1].toFixed(1)}. Curve ${REDRAW.find(c => c.id === at('weak')).name} does not start there.` };
      return { ok: true };
    },
    reward: {
      log: 'Stronger base moved the rise to half the volume; a weaker acid raised the start and shortened the rise.',
      title: 'Volume and Height',
      body: 'Base twice as strong uses up the acid in half the volume, so the rise moves left. A weaker acid needs the same volume, but its curve starts higher and its rise is shorter.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's5-dye',
    title: 'The Right Indicator',
    choice: { slot: 'dye', options: DYES.map(id => `c-${id}`) },
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Matching a Weak Acid’s Jump',
          body: 'For strong $\\ce{HCl}$, equivalence sat at pH 7. Acetic acid’s equivalence point sits above 7, so watch all four indicator tubes to see which one changes right across the jump.'
        }
      ],
      body: 'Acetic acid’s equivalence point sits above pH 7. Watch which indicator tube changes color right across the steep jump.'
    },
    prompt: 'Which indicator changes color at the equivalence point of acetic acid?',
    widget,
    table: phTable({
      ...answers(DYES.map(id => [`c-${id}`, capital(INDICATORS[id].name)]), 'dye', { x: 85, y: 10 }),
      fixtures: [
        buretteFixture('bur', { x: 41, y: 45 }, { samples: [sample('Acetic acid', ACETIC_DYES, { meter: false })], cap: 40, rack: DYES, rackBelow: true }),
        curveFixture('curve', { x: 125, y: 45 }, { burette: 'bur', series: [{ sample: 0, name: 'Acetic acid' }], xMax: 40, mark: true, w: 84, h: 86 })
      ]
    }, { w: 170, h: 90 }),
    hints: [
      'Watch the four tubes and the curve together as you titrate.',
      'Compare the volume where each tube changes color with the volume where the curve jumps.',
      'Rule out every tube that changes while the curve is still climbing slowly.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'dye');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      const id = card.id.slice(2);
      if (RIGHT_DYE.includes(id)) return { ok: true };
      const w = indicatorWindowML(ACETIC_DYES, INDICATORS[id]);
      return { ok: false, msg: w.from < 0.5
        ? `${capital(INDICATORS[id].name)} was already changing at the start and was done by ${mL1(w.to)} mL.`
        : `${capital(INDICATORS[id].name)} started to change at ${mL1(w.from)} mL, while acetic acid was still left in the flask.` };
    },
    get reward() {
      return {
        log: 'Only phenolphthalein changed at the jump.',
        title: 'Matching the Jump',
        body: `Phenolphthalein turned pink at ${mL1(eq(ACETIC_DYES))} mL, right at the jump. The other three hold their $\\ce{H+}$ less tightly, so $\\ce{OH-}$ took it before the acetic acid was used up.`,
        model: { type: 'verdigris-scene', scene: 'dye-weak' }
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's6-two',
    title: 'More Than One Proton',
    choice: { slot: 'pick', options: ['p-one', 'p-two', 'p-three'] },
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Acids With Extra Protons',
          body: 'On the last bench, $\\ce{H2SO4}$ released two protons per molecule. Weak acids with more than one $\\ce{H+}$ give them up one step at a time, each with its own $K_a$.'
        },
        {
          title: 'Counting the Jumps',
          body: 'Titrate sulfurous acid ($\\ce{H2SO3}$) all the way until the curve flattens near the top, and count how many steep jumps appear.'
        }
      ],
      body: 'Some acids donate more than one proton, one step at a time. Titrate sulfurous acid and count the steep jumps.'
    },
    prompt: 'How many $\\ce{H+}$ does one molecule of sulfurous acid give up?',
    widget,
    table: phTable({
      ...answers([['p-one', 'One'], ['p-two', 'Two'], ['p-three', 'Three']], 'pick', { x: 78, y: 10 }),
      fixtures: oneFlask({ samples: [sample('Sulfurous acid', SULFUROUS)], cap: 30 }, { series: [{ sample: 0, name: 'Sulfurous acid' }], xMax: 30, xTick: 5 })
    }, ONE_BARE),
    hints: [
      'Keep titrating until the curve has flattened out near the top.',
      'Compare the shape of this curve with the one for $\\ce{HCl}$.',
      'Remember what had just been used up each time an earlier curve jumped.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-two') return { ok: true };
      return { ok: false, msg: 'Dispense at least 25 mL, then count how many times the curve jumps.' };
    },
    get reward() {
      const e = eq(SULFUROUS);
      return {
        log: 'Sulfurous acid showed two jumps.',
        title: 'Polyprotic Acids',
        body: `The curve jumped at ${mL1(e)} mL and again at ${mL1(2 * e)} mL as each molecule gave up one $\\ce{H+}$ at a time. An acid with more than one $\\ce{H+}$ to donate is polyprotic.`,
        model: { type: 'verdigris-scene', scene: 'two-steps' }
      };
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's7-base',
    title: 'Titrating a Base',
    choice: { slot: 'pick', options: ['p-below', 'p-seven', 'p-above'] },
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Flipping the Titration',
          body: 'Now the weak base ammonia ($\\ce{NH3}$) starts in the flask, and strong acid $\\ce{HCl}$ is added from the burette, so the pH falls as you titrate.'
        },
        {
          title: 'Checking Equivalence',
          body: 'Recall from Bench 5 what ion is left when all ammonia has reacted, and find the pH at the middle of the steep drop.'
        }
      ],
      body: 'This time the flask holds a weak base, and the burette holds a strong acid. Watch where the curve drops steeply.'
    },
    prompt: 'When $\\ce{HCl}$ has used up all the ammonia, is the flask acidic, neutral, or basic?',
    widget,
    table: phTable({
      ...answers([['p-below', 'Acidic'], ['p-seven', 'Neutral'], ['p-above', 'Basic']], 'pick', { x: 78, y: 10 }),
      fixtures: oneFlask({ samples: [sample('Ammonia', AMMONIA)], titrant: '$0.100\\text{ M}$ $\\ce{HCl}$' }, { series: [{ sample: 0, name: 'Ammonia' }], xMax: 50 })
    }, ONE_BARE),
    hints: [
      'Watch which way the curve goes when acid is titrated into a base.',
      'Find the volume where the curve drops steeply.',
      'Slide the cursor to the middle of the drop and compare the pH with 7.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-below') return { ok: true };
      const e = eq(AMMONIA);
      return { ok: false, msg: `The curve drops steeply at ${mL1(e)} mL. The pH there is ${fmt(titrationML(AMMONIA, e), 2)}.` };
    },
    get reward() {
      const e = eq(AMMONIA);
      return {
        log: 'Ammonia reached its equivalence point below pH 7.',
        title: 'The Curve Turned Over',
        body: `The ammonia was used up at ${mL1(e)} mL, where the pH was ${fmt(titrationML(AMMONIA, e), 2)}. All of it had become $\\ce{NH4+}$, which gives $\\ce{H+}$ to water and makes $\\ce{H3O+}$.`,
        model: { type: 'verdigris-scene', scene: 'ammonium-water' }
      };
    }
  },

  /* ---------------------------------------------------------------- 10 */
  {
    id: 's8-unknown',
    title: 'Finding an Unknown $K_a$',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'From Curve to $K_a$',
          body: 'Because $\\text{pH} = \\text{p}K_a$ at the half-equivalence point (Stage 4), one titration curve reveals an unknown weak acid’s $K_a$ without even knowing its concentration.'
        }
      ],
      worked: {
        find: 'the $K_a$ for a curve jumping at 30.0 mL (pH 3.74 at 15.0 mL)',
        steps: [
          { tex: 'V_{\\text{half}} = \\frac{30.0\\text{ mL}}{2} = \\hl{15.0\\text{ mL}}', say: 'Divide the equivalence volume by 2 to find the half-equivalence point.' },
          { tex: '\\text{p}K_a = \\text{pH}_{\\text{half}} = \\hl{3.74}', say: 'Read the pH on the curve at that halfway volume.' },
          { tex: 'K_a = 10^{-3.74} = \\hl{1.8 \\times 10^{-4}}', say: 'Raise 10 to $-\\text{p}K_a$ to undo the negative logarithm.' }
        ]
      },
      body: 'Read the pH halfway to the equivalence jump to find $\\text{p}K_a$, then compute $K_a = 10^{-\\text{p}K_a}$.'
    },
    prompt: 'What is the $K_a$ of the unknown weak acid?',
    widget,
    entry: { id: 'ka', label: '$K_a$ (type $5 \\times 10^{-4}$ as 5e-4)', unit: '' },
    table: phTable({
      fixtures: oneFlask({ samples: [{ title: 'Unknown weak acid', sub: '25.0 mL', ...UNKNOWN_WEAK, meter: true }], cap: 40 }, { series: [{ sample: 0, name: 'Unknown acid' }], xMax: 40 })
    }, ONE_BARE),
    hints: [
      'Dispense base until the curve has jumped, then find the volume of the jump.',
      'Slide the cursor to half of that volume and read the pH.',
      'At the half-equivalence point the pH is the $\\text{p}K_a$, and $K_a = 10^{-\\text{p}K_a}$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ka');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      if (Math.abs(v / TITRATION_UNKNOWNS.weak.Ka - 1) <= TOL_KA) return { ok: true };
      const e = eq(UNKNOWN_WEAK);
      if (v >= 1 && v <= 14) return { ok: false, msg: `${fmt(v, 2)} looks like a pH. $K_a$ is a concentration ratio, so it is far smaller than 1 here.` };
      if (Math.abs(Math.log10(v) + titrationML(UNKNOWN_WEAK, 0)) <= 0.1) return { ok: false, msg: 'That comes from the pH before any base was added. Almost none of the acid had been used up yet.' };
      if (Math.abs(Math.log10(v) + titrationML(UNKNOWN_WEAK, e)) <= 0.15) return { ok: false, msg: 'That comes from the pH at the jump, where all of the acid has been used up.' };
      return { ok: false, msg: `A $K_a$ of $${sciTex(v, 2)}$ does not fit this curve.` };
    },
    get reward() {
      const e = eq(UNKNOWN_WEAK);
      const r = fmt(titrationML(UNKNOWN_WEAK, e / 2), 2);
      return {
        log: 'The pH halfway gave the $\\text{p}K_a$.',
        title: 'Reading $K_a$',
        body: 'One curve was enough to find the $K_a$ of an acid you could not name.',
        math: {
          find: 'The $K_a$ of the unknown acid.',
          steps: [
            { tex: `V = ${mL1(e)}\\text{ mL}`, say: 'The curve jumped here, so all of the acid was used up.' },
            { tex: `\\frac{${mL1(e)}\\text{ mL}}{2} = \\hl{${mL1(e / 2)}\\text{ mL}}`, say: 'Half of the acid was used up at half of that volume.' },
            { tex: `\\text{p}K_a = \\text{pH} = \\hl{${r}}`, say: 'At the half-equivalence point the pH is the $\\text{p}K_a$.' },
            { tex: `K_a = 10^{-${r}} = \\hl{${sciTex(10 ** -Number(r), 2)}}`, say: 'Undo the negative log by raising 10 to the negative of it.' }
          ]
        }
      };
    }
  }
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'Titration Curves',
  body: 'The pH at the equivalence point depends on the ion left behind. Halfway to it, the pH equals the $\\text{p}K_a$.'
};

/* ---------------------------------------------------------------- scripts through the real action path */

/** Hold the burette button until `mL` has been poured. */
const pour = mL => Array.from({ length: mL * 2 }, () => ({ run: 'bur' }));
const read = v => ({ setDial: { fixture: 'curve', dial: 'mark', value: v } });
const type = (entry, value) => ({ type: { entry, value } });

const lookAll = [1, 2, 3, 4].flatMap(v => [{ setDial: { fixture: 'flask', dial: 'pick', value: v } }, { run: 'flask' }]);

export const SOLUTIONS = [
  [...pour(32), read(25), type('v', '25.0')],
  [place('above', 'slot:guess')],
  [...pour(32), read(25), place('p-above', 'slot:pick')],
  [...pour(32), read(12.5), place('p-pka', 'slot:pick')],
  [...POINTS.map(q => place(q.mix, `slot:p${q.name}`)), ...lookAll],
  [place('cc', 'slot:conc'), place('ca', 'slot:weak'), ...[1, 2].flatMap(v => [{ setDial: { fixture: 'curve', dial: 'pick', value: v } }, { run: 'curve' }])],
  [...pour(32), read(30), place('c-phenolphthalein', 'slot:dye')],
  [...pour(26), read(20), place('p-two', 'slot:pick')],
  [...pour(32), read(25), place('p-below', 'slot:pick')],
  [...pour(26), read(10), type('ka', '6.9e-6')]
];

export const MISSES = [
  [...pour(12), type('v', '12')],
  [],
  [...pour(28), place('p-seven', 'slot:pick')],
  [...pour(12), place('p-seven', 'slot:pick')],
  [...[['m2', 'p1'], ['m1', 'p2'], ['m3', 'p3'], ['m4', 'p4']].map(([a, z]) => place(a, `slot:${z}`)), ...lookAll],
  [place('ca', 'slot:conc'), place('cc', 'slot:weak'), ...[1, 2].flatMap(v => [{ setDial: { fixture: 'curve', dial: 'pick', value: v } }, { run: 'curve' }])],
  [...pour(29), place('c-bromothymol', 'slot:dye')],
  [...pour(12), place('p-one', 'slot:pick')],
  [...pour(12), place('p-above', 'slot:pick')],
  [type('ka', '5.16')]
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

export const CHECKS = { HCL, ACETIC, FORMIC, ACETIC_DYES, SULFUROUS, AMMONIA, UNKNOWN_WEAK, DYES, RIGHT_DYE, TOL_V, TOL_KA, GUESS };
