/**
 * Unit 9 · Bench 6 — Titration Curves (q6-titrate)
 *
 * Verdigris's titration bench, on the ph kit: a burette of sodium hydroxide over one or two flasks (`table/kits/ph-burette.js`: pour 5 mL,
 * 1 mL or 0.1 mL; the flask's pH display; a rack of dyes) and a flat curve plotter that draws only the volumes that were poured
 * (`ph-curve.js`). Eight stages and ONE click: "the equivalence point is always pH 7".
 *
 *   1  mark the volume that uses up 25.0 mL of 0.100 M hydrochloric acid                           -> titration curve, equivalence point
 *   2  PREDICT: the pH at the equivalence point of acetic acid
 *   3  hydrochloric and acetic acid poured together: compare the two readings at equivalence
 *   4  acetic and formic acid poured together: compare the readings half way to equivalence with the flasks' Ka     -> half-equivalence point
 *   5  four dyes in a rack over a flask of acetic acid: which one turns over with the steep rise                    -> indicator
 *   6  sulfurous acid: how many protons does one molecule give up                                                    -> polyprotic acid
 *   7  typed: the strength of 25.00 mL of hydrochloric acid, from the volume at which a dye turns (no meter)
 *   8  typed: Ka of a sealed weak acid of unknown strength (find the equivalence volume, then read half way)
 *
 * Every pH is `engine/phdata.js` (`titrationML`, charge balance with water, no approximation); every volume a dye turns at is the planner's
 * too. The marker on the volume axis is the player's own setting, never a printed number. This quest pays no XP.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  phTable, selectorFixture, note, tag, pieceIn, dialValue, concText, buretteFixture, buretteRead, curveFixture, titrFixture, indFixture
} from '../../table/kits/ph.js';
import {
  ACIDS, INDICATORS, TITRATION_UNKNOWNS, fmt, sci, pOf, titrationML, equivalenceML, indicatorWindowML, indicatorEndsAtEquivalence
} from '../../engine/phdata.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\btitration curve\b/i, introducedAt: 1 },
  { term: /\bhalf-equivalence point\b/i, introducedAt: 4 },
  { term: /\bpolyprotic\b/i, introducedAt: 6 }
];

/** Words used from `q3-weak` (Ka, pKa, weak acid). The others it leans on (`q1`, `q2`, `q5`) are charted and not built yet. */
export const BUILDS_ON = ['unit09/q3-weak'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit09/q6-titrate';
const GUESS = { seven: 'Exactly 7', above: 'Above 7', below: 'Below 7', thirteen: 'About 4' };

/* ---------------------------------------------------------------- what each stage's flasks hold (inputs; every figure shown is the planner's) */

const CT = 0.100;
const strong = (c0, V0 = 25) => ({ analyte: { type: 'strongAcid' }, c0, V0, ct: CT });
const weak = (Ka, c0, V0 = 25) => ({ analyte: { type: 'weakAcid', Ka }, c0, V0, ct: CT });
const HCL = strong(0.100);
const ACETIC = weak(ACIDS.acetic.Ka, 0.100);
const FORMIC = weak(ACIDS.formic.Ka, 0.100, 20);
const ACETIC_DYES = weak(ACIDS.acetic.Ka, 0.150, 20);
const SULFUROUS = { analyte: { type: 'diprotic', Ka: ACIDS.sulfurous.Ka }, c0: 0.0500, V0: 20, ct: CT };
const UNKNOWN_STRONG = strong(TITRATION_UNKNOWNS.strong.c);
const UNKNOWN_WEAK = weak(TITRATION_UNKNOWNS.weak.Ka, TITRATION_UNKNOWNS.weak.c);
const DYES = ['methylOrange', 'methylRed', 'bromothymol', 'phenolphthalein'];
const RIGHT_DYE = DYES.filter(id => indicatorEndsAtEquivalence(ACETIC_DYES, INDICATORS[id]));

const sub = s => `${s.V0.toFixed(1)} mL, ${concText(s.c0)}`;
const sample = (title, spec, o = {}) => ({ title, sub: sub(spec), ...spec, meter: true, ...o });
const eq = spec => equivalenceML(spec);
const mL1 = v => (Math.round(v * 10) / 10).toFixed(1);

const TOL_MARK = 0.5 + 1e-6;
const TOL_C = 0.025;
const TOL_KA = 0.12;

const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const place = (piece, to) => ({ place: { piece, to } });

/** The burette and the plotter for a stage; positions are table units. */
const buretteAt = (spec, x = 40, y = 45) => buretteFixture('bur', { x, y }, spec);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-curve',
    title: 'Using Up the Acid',
    briefing: 'A titration curve plots the pH in the flask against the volume of base poured in.',
    prompt: 'What volume of sodium hydroxide exactly uses up the hydrochloric acid?',
    widget,
    table: phTable({
      fixtures: [
        buretteAt({ samples: [sample('Hydrochloric acid', HCL)], cap: 50 }, 25, 45),
        curveFixture('curve', { x: 111, y: 28 }, { burette: 'bur', series: [{ sample: 0, name: 'Hydrochloric acid' }], xMax: 50, mark: true, w: 118, h: 52 }),
        // What each pour does inside the flask (`ph-titr.js`).
        titrFixture('inside', { x: 111, y: 74 }, { of: 'bur', windows: [{ sample: 0, acid: 'hcl' }], w: 118 })
      ]
    }, { w: 174, h: 94 }),
    hints: [
      'Watch the titration curve as base is poured to see where the pH jumps fastest.',
      'Compare how steeply the curve rises near the middle of the volume axis.',
      'Find the volume where the amount of base added equals the amount of acid in the flask.'
    ],
    check(state) {
      const m = dialValue(state.table, 'curve', 'mark');
      if (!(m > 0)) return { ok: false, notYet: true, msg: 'Set the mark on the plot.' };
      if (Math.abs(m - eq(HCL)) <= TOL_MARK) return { ok: true };
      return { ok: false, msg: `The meter reads ${fmt(titrationML(HCL, m), 2)} at ${mL1(m)} mL—look for where the curve jumps steeply.` };
    },
    get reward() {
      return {
        log: 'The pH rose steeply at 25.0 mL.',
        title: 'The Titration Curve',
        body: `A pH-against-volume graph is a titration curve. Its steep rise at ${mL1(eq(HCL))} mL (pH ${fmt(titrationML(HCL, eq(HCL)), 2)}) is the equivalence point, where the acid is used up.`
      };
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'The Next Acid',
    choice: { slot: 'guess', options: ['seven', 'above', 'below', 'thirteen'] },
    predict: true,
    noTour: true,
    prompt: 'What will the pH be at the equivalence point when 0.100 M acetic acid is titrated with 0.100 M sodium hydroxide?',
    widget,
    table: phTable({
      pieces: [
        note('seven', GUESS.seven, { x: 26, y: 12 }),
        note('above', GUESS.above, { x: 80, y: 12 }),
        note('below', GUESS.below, { x: 26, y: 34 }),
        note('thirteen', GUESS.thirteen, { x: 80, y: 34 })
      ],
      fixtures: [
        buretteFixture('bur', { x: 62, y: 36 }, { samples: [sample('Hydrochloric acid', HCL, { meter: false }), sample('Acetic acid', ACETIC, { meter: false })], cap: 50, pour: false, w: 116, h: 66 })
      ],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 62, y: 56 }, size: { w: 36, h: 14 } }] }
    }, { w: 124, h: 72 }),
    hints: [
      'Read all four options—predictions are ungraded.',
      'Compare acetic acid with the hydrochloric acid you just titrated.',
      'Choose the outcome you expect to test on the titration curve next.'
    ],
    check(state) {
      if (!pieceIn(state.table, 'guess')) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = pieceIn(state.table, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: { log: 'Prediction locked in.', title: 'Prediction Recorded', body: 'Next, titrate acetic acid alongside hydrochloric acid.' }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-compare',
    title: 'Two Acids, One Burette',
    choice: { slot: 'pick', options: ['p-below', 'p-seven', 'p-above'] },
    get prompt() { return guessLine('At acetic acid’s equivalence point, is the solution acidic, neutral, or basic?', recall(QUEST_KEY)); },
    widget,
    table: phTable({
      pieces: [
        tag('p-below', 'Acidic', { x: 108, y: 18 }),
        tag('p-seven', 'Neutral', { x: 136, y: 18 }),
        tag('p-above', 'Basic', { x: 164, y: 18 })
      ],
      fixtures: [
        buretteAt({ samples: [sample('Hydrochloric acid', HCL), sample('Acetic acid', ACETIC)], cap: 50, h: 100 }, 46, 52),
        curveFixture('curve', { x: 140, y: 32 }, { burette: 'bur', series: [{ sample: 0, name: 'Hydrochloric' }, { sample: 1, name: 'Acetic' }], xMax: 50, w: 92, h: 60 }),
        titrFixture('inside', { x: 140, y: 83 }, { of: 'bur', windows: [{ sample: 0, acid: 'hcl' }, { sample: 1, acid: 'acetic' }], w: 92, wh: 18 })
      ],
      zones: { slots: [{ id: 'pick', label: 'Answer', at: { x: 136, y: 38 }, size: { w: 20, h: 12 } }] }
    }, { w: 188, h: 106 }),
    hints: [
      'Watch both titration curves and pH displays as base is poured.',
      'Compare the two curves and pH readings at the volume where each curve rises steeply.',
      'Find the equivalence volume, then compare acetic acid’s pH there with hydrochloric acid’s.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-above') return { ok: true };
      const e = eq(ACETIC);
      return { ok: false, msg: `At ${mL1(e)} mL the hydrochloric acid display reads ${fmt(titrationML(HCL, e), 2)} and the acetic acid display ${fmt(titrationML(ACETIC, e), 2)}.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const e = eq(ACETIC);
      const ph = fmt(titrationML(ACETIC, e), 2);
      const verdict = g === 'above' ? `Above 7, as you predicted: ` : g ? `Not what you predicted: ` : '';
      const lead = verdict ? `${verdict}hydrochloric` : 'Hydrochloric';
      return {
        log: 'Acetic acid reached its equivalence point above pH 7.',
        title: 'Not Always 7',
        body: `${lead} acid read ${fmt(titrationML(HCL, e), 2)} at ${mL1(e)} mL while acetic acid read ${ph}. Acetate is a weak base, so a weak acid’s equivalence point is above 7.`
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-half',
    title: 'Halfway to Equivalence',
    choice: { slot: 'pick', options: ['p-pka', 'p-ka', 'p-eq', 'p-seven'] },
    briefing: 'The negative log of $K_a$ is written $\\text{p}K_a$ ($\\text{p}K_a = -\\log K_a$).',
    prompt: 'Halfway to the equivalence point, what does the pH equal?',
    widget,
    table: phTable({
      pieces: [
        tag('p-pka', 'The $\\text{p}K_a$ of the acid', { x: 110, y: 16 }),
        tag('p-ka', 'The $K_a$ of the acid', { x: 140, y: 16 }),
        tag('p-eq', 'The pH at equivalence', { x: 110, y: 34 }),
        tag('p-seven', 'Exactly 7', { x: 140, y: 34 })
      ],
      fixtures: [
        buretteAt({
          samples: [
            sample('Acetic acid', ACETIC, { sub: [sub(ACETIC), `$\\text{p}K_a = ${fmt(pOf(ACIDS.acetic.Ka), 2)}$`] }),
            sample('Formic acid', FORMIC, { sub: [sub(FORMIC), `$\\text{p}K_a = ${fmt(pOf(ACIDS.formic.Ka), 2)}$`] })
          ], cap: 40, h: 100
        }, 46, 52),
        curveFixture('curve', { x: 140, y: 32 }, { burette: 'bur', series: [{ sample: 0, name: 'Acetic', short: 'Ac' }, { sample: 1, name: 'Formic', short: 'Fo' }], xMax: 40, log: true, w: 94, h: 60 }),
        titrFixture('inside', { x: 140, y: 83 }, { of: 'bur', windows: [{ sample: 0, acid: 'acetic' }, { sample: 1, acid: 'formic' }], w: 94, wh: 18 })
      ],
      zones: { slots: [{ id: 'pick', label: 'Answer', at: { x: 170, y: 24 }, size: { w: 20, h: 12 } }] }
    }, { w: 190, h: 106 }),
    hints: [
      'Look at each flask’s pH reading at 12.5 mL (acetic) and 10.0 mL (formic) alongside its $\\text{p}K_a$.',
      'Compare each halfway pH reading with the $\\text{p}K_a$ printed under that flask.',
      'Halve each flask’s equivalence volume, then compare the pH there with each acid’s $\\text{p}K_a$.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-pka') return { ok: true };
      const h1 = eq(ACETIC) / 2; const h2 = eq(FORMIC) / 2;
      return { ok: false, msg: `Halfway, acetic acid reads ${fmt(titrationML(ACETIC, h1), 2)} (at ${mL1(h1)} mL) and formic acid reads ${fmt(titrationML(FORMIC, h2), 2)} (at ${mL1(h2)} mL); at equivalence they read ${fmt(titrationML(ACETIC, eq(ACETIC)), 2)} and ${fmt(titrationML(FORMIC, eq(FORMIC)), 2)}.` };
    },
    get reward() {
      const h1 = eq(ACETIC) / 2; const h2 = eq(FORMIC) / 2;
      return {
        log: 'Halfway to equivalence the pH matched the $\\text{p}K_a$.',
        title: 'The Half-Equivalence Point',
        body: `Halfway, acetic acid read ${fmt(titrationML(ACETIC, h1), 2)} and formic acid read ${fmt(titrationML(FORMIC, h2), 2)}, matching their $\\text{p}K_a$ values (${fmt(pOf(ACIDS.acetic.Ka), 2)} and ${fmt(pOf(ACIDS.formic.Ka), 2)}). At the half-equivalence point, $\\text{pH} = \\text{p}K_a$.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-dye',
    title: 'The Right Indicator',
    choice: { slot: 'dye', options: ['c-methylOrange', 'c-methylRed', 'c-bromothymol', 'c-phenolphthalein'] },
    briefing: 'An indicator is a dye whose color depends on the pH.',
    prompt: 'Which indicator changes color at acetic acid’s equivalence point?',
    widget,
    table: phTable({
      pieces: DYES.map((id, i) => tag(`c-${id}`, INDICATORS[id].name[0].toUpperCase() + INDICATORS[id].name.slice(1), { x: 118 + (i % 2) * 32, y: 14 + Math.floor(i / 2) * 20 })),
      fixtures: [
        buretteFixture('bur', { x: 52, y: 50 }, { samples: [{ title: 'Acetic acid', sub: sub(ACETIC_DYES), ...ACETIC_DYES, meter: false }], cap: 40, rack: DYES, h: 94 }),
        // What a dye's molecules are doing at the flask's pH (`ph-ind.js`).
        indFixture('dyes', { x: 140, y: 50 }, { of: 'bur', dyes: DYES, w: 68, wh: 52 })
      ],
      zones: { slots: [{ id: 'dye', label: 'Answer', at: { x: 140, y: 52 }, size: { w: 26, h: 12 } }] }
    }, { w: 176, h: 98 }),
    hints: [
      'Watch the four indicator tubes alongside the flask as base is poured.',
      'Compare the volume where each tube changes color with the equivalence volume.',
      'Look for the indicator that changes color right across the steep pH jump at equivalence.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'dye');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      const id = card.id.slice(2);
      if (RIGHT_DYE.includes(id)) return { ok: true };
      const w = indicatorWindowML(ACETIC_DYES, INDICATORS[id]);
      return { ok: false, msg: `${INDICATORS[id].name[0].toUpperCase() + INDICATORS[id].name.slice(1)} changed color between ${mL1(w.from)} mL and ${mL1(w.to)} mL.` };
    },
    get reward() {
      const w = Object.fromEntries(DYES.map(id => [id, indicatorWindowML(ACETIC_DYES, INDICATORS[id])]));
      const pp = w.phenolphthalein; const bt = w.bromothymol;
      return {
        log: 'Only phenolphthalein turned over at the steep rise.',
        title: 'Indicators',
        body: `An indicator is a pH-sensitive dye. Phenolphthalein changed right across the steep jump (${fmt(pp.from, 2)}–${fmt(pp.to, 2)} mL), while bromothymol blue turned early (${mL1(bt.from)}–${mL1(bt.to)} mL).`
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-two',
    title: 'Multiple Protons',
    choice: { slot: 'pick', options: ['p-one', 'p-two', 'p-three'] },
    prompt: 'How many protons does one molecule of sulfurous acid donate?',
    widget,
    table: phTable({
      pieces: [
        tag('p-one', 'One', { x: 78, y: 18 }),
        tag('p-two', 'Two', { x: 108, y: 18 }),
        tag('p-three', 'Three', { x: 138, y: 18 })
      ],
      fixtures: [
        buretteAt({ samples: [{ title: 'Sulfurous acid', sub: sub(SULFUROUS), ...SULFUROUS, meter: true }], cap: 30, steps: [20, 10, 5], stepLabels: ['2 mL', '1 mL', '0.5 mL'], h: 90 }, 25, 47),
        curveFixture('curve', { x: 108, y: 47 }, { burette: 'bur', series: [{ sample: 0, name: 'Sulfurous acid', short: 'pH' }], xMax: 30, xTick: 5, log: true, w: 114, h: 90 })
      ],
      zones: { slots: [{ id: 'pick', label: 'Protons per molecule', at: { x: 108, y: 38 }, size: { w: 20, h: 12 } }] }
    }, { w: 168, h: 94 }),
    hints: [
      'Watch the titration curve past 20 mL to count its steep rises.',
      'Count how many steep jumps appear along the titration curve.',
      'Each steep jump marks one proton being completely neutralized.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-two') return { ok: true };
      return { ok: false, msg: 'Pour past 22 mL and count how many times the curve jumps steeply.' };
    },
    get reward() {
      const e = eq(SULFUROUS);
      return {
        log: 'Sulfurous acid showed two steep rises.',
        title: 'Polyprotic Acids',
        body: `The curve jumped steeply at ${mL1(e)} mL and again at ${mL1(2 * e)} mL—two protons removed one after the other. An acid with more than one proton is polyprotic.`
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-strength',
    title: 'Finding Unknown Concentration',
    prompt: 'What is the concentration of the hydrochloric acid in the flask, in $\\text{mol}/\\text{L}$?',
    widget,
    entry: { id: 'c', label: 'Concentration', unit: 'M' },
    table: phTable({
      fixtures: [
        buretteFixture('bur', { x: 66, y: 42 }, { samples: [{ title: 'Hydrochloric acid', sub: ['25.00 mL', 'concentration unknown'], ...UNKNOWN_STRONG, meter: false, tint: 'bromothymol' }], cap: 40, w: 124, h: 80 })
      ]
    }, { w: 132, h: 84 }),
    hints: [
      'Watch the flask color as base is poured from the burette.',
      'Narrow down the exact volume where the flask color switches.',
      'Moles of base added equals moles of acid in the flask; divide by the acid volume to get concentration.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'c');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      const c = TITRATION_UNKNOWN_C;
      if (Math.abs(v / c - 1) <= TOL_C) return { ok: true };
      const e = eq(UNKNOWN_STRONG);
      const near = x => Math.abs(v / x - 1) <= 0.03;
      if (near(CT * e)) return { ok: false, msg: `${fmt(v, 2)} is 0.100 times the volume where the color changed; the flask holds 25.00 mL.` };
      if (near(e / 25)) return { ok: false, msg: `${fmt(v, 3)} uses only the volume where the color changed and the 25.00 mL flask; the base in the burette is 0.100 M.` };
      if (near(CT)) return { ok: false, msg: 'That is the concentration of the $\\ce{NaOH}$ in the burette, not the acid in the flask.' };
      return { ok: false, msg: `${fmt(v, 3)} M does not match the volume where the color changed.` };
    },
    get reward() {
      const e = eq(UNKNOWN_STRONG);
      return {
        log: 'The color changed at 31.4 mL.',
        title: 'From Volume to Concentration',
        body: `The color changed at ${mL1(e)} mL of 0.100 M base (${fmt(e * CT, 2)} mmol, or 0.00314 mol). In 25.00 mL of acid, that gives ${fmt(TITRATION_UNKNOWN_C, 3)} M.`
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-unknown',
    title: 'Finding an Unknown $K_a$',
    prompt: 'What is the $K_a$ of the weak acid in the flask?',
    widget,
    entry: { id: 'ka', label: '$K_a$ (write 0.0005 as 5e-4)', unit: '' },
    table: phTable({
      fixtures: [
        buretteAt({ samples: [{ title: 'Unknown acid', sub: ['25.0 mL', 'concentration unknown'], ...UNKNOWN_WEAK, meter: true }], cap: 40, steps: [20, 10, 5], stepLabels: ['2 mL', '1 mL', '0.5 mL'] }, 25, 45),
        curveFixture('curve', { x: 109, y: 45 }, { burette: 'bur', series: [{ sample: 0, name: 'Unknown acid', short: 'pH' }], xMax: 40, log: true, w: 116, h: 86 })
      ]
    }, { w: 170, h: 90 }),
    hints: [
      'Look at the titration curve and readings table to locate the equivalence volume.',
      'Find the equivalence volume at the steep jump, then read the pH at half that volume.',
      'Halfway to equivalence, $\\text{pH} = \\text{p}K_a$, and $K_a = 10^{-\\text{p}K_a}$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ka');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      const Ka = TITRATION_UNKNOWNS.weak.Ka;
      if (Math.abs(v / Ka - 1) <= TOL_KA) return { ok: true };
      const start = titrationML(UNKNOWN_WEAK, 0);
      if (v >= 1 && v <= 14) return { ok: false, msg: `${fmt(v, 2)} looks like a pH reading; the question asks for $K_a$.` };
      if (Math.abs(Math.log10(v) + start) <= 0.1) return { ok: false, msg: `The display reads ${fmt(start, 2)} with no base poured; that is the acid alone before titration.` };
      return { ok: false, msg: `$K_a =$ ${sci(v, 2)} does not match the titration curve.` };
    },
    get reward() {
      const half = eq(UNKNOWN_WEAK) / 2;
      const r = titrationML(UNKNOWN_WEAK, half);
      return {
        log: 'The pH halfway gave the $\\text{p}K_a$.',
        title: 'Reading $K_a$',
        body: `The steep rise was at ${mL1(eq(UNKNOWN_WEAK))} mL, so halfway (${mL1(half)} mL) gave $\\text{pH} = \\text{p}K_a = ${fmt(r, 2)}$, and $K_a = 10^{-${fmt(r, 2)}} =$ ${sci(10 ** -r, 2)}.`
      };
    }
  }
];

const TITRATION_UNKNOWN_C = TITRATION_UNKNOWNS.strong.c;

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'Titration Curves',
  body: 'A titration’s equivalence point is not always pH 7—it depends on the salt formed. Halfway to equivalence, pH equals $\\text{p}K_a$.'
};

/* ---------------------------------------------------------------- scripts through the real action path */

const runs = (n) => Array.from({ length: n }, () => ({ run: 'bur' }));
const size = i => dial('bur', 'size', i);

export const SOLUTIONS = [
  [size(1), ...runs(5), dial('curve', 'mark', 25)],
  [place('above', 'slot:guess')],
  [size(1), ...runs(5), place('p-above', 'slot:pick')],
  [size(1), ...runs(2), size(2), ...runs(2), size(3), ...runs(5), place('p-pka', 'slot:pick')],
  [size(1), ...runs(6), place('c-phenolphthalein', 'slot:dye')],
  [size(1), ...runs(12), place('p-two', 'slot:pick')],
  [size(1), ...runs(6), size(2), ...runs(1), size(3), ...runs(4), { type: { entry: 'c', value: '0.126' } }],
  [size(1), ...runs(5), { type: { entry: 'ka', value: '7.0e-6' } }]
];

export const MISSES = [
  [size(1), ...runs(5), dial('curve', 'mark', 12)],
  [],
  [size(1), ...runs(5), place('p-seven', 'slot:pick')],
  [size(1), ...runs(2), size(2), ...runs(2), size(3), ...runs(5), place('p-ka', 'slot:pick')],
  [size(1), ...runs(6), place('c-bromothymol', 'slot:dye')],
  [place('p-one', 'slot:pick')],
  [{ type: { entry: 'c', value: '3.14' } }],
  [{ type: { entry: 'ka', value: '5.16' } }]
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

export const CHECKS = { HCL, ACETIC, FORMIC, ACETIC_DYES, SULFUROUS, UNKNOWN_STRONG, UNKNOWN_WEAK, DYES, RIGHT_DYE, TOL_MARK, TOL_C, TOL_KA, GUESS };
