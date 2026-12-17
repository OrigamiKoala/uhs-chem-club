/**
 * Unit 9 · Bench 2 — Reading the Scale (q2-scale)
 *
 * Verdigris's second bench, on the ph kit (`table/kits/ph.js`: the scale flask and the two meters in `ph-scale.js`). Eight stages and TWO
 * clicks: pH is a linear count, and neutral water is pH 7 whatever its temperature.
 *
 *   1  three hydrochloric acid flasks, one pH meter: how the reading steps with each tenfold dilution          -> pH
 *   2  typed: the pH of a 3.2 × 10⁻⁴ M flask that no meter can read (past the three flasks)
 *   3  the pH and pOH meters on three sodium hydroxide flasks: typed, what the two readings add to              -> pOH
 *   4  typed: the pH of 0.025 M barium hydroxide (no meter), two hydroxides to each unit                        -> strong base
 *   5  a dilution chain of hydrochloric acid to 10⁻⁹ M: does the pH keep rising past 7?                          -> strong acid
 *   6  PREDICT: pure water is warmed to 50 °C; what is its pH?
 *   7  warm the water (a dial of two settings, a meter and a lens counting H₃O⁺ and OH⁻): acidic, neutral or basic?
 *   8  sealed: type the hydronium of a flask from its pH
 *
 * Every figure is `engine/phdata.js` `scaleSolution` (water's own ionization included, Kw at the dial's temperature). This quest pays no
 * XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  phTable, selectorFixture, note, tag, pieceIn, dialValue, scaleFlask, scaleMeter, scaleWindow, scaleRead, strengthText, pairsFixture
} from '../../table/kits/ph.js';
import { scaleSolution, waterIons, sci, fmt, pOf } from '../../engine/phdata.js';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bpH\b/, introducedAt: 1 },
  { term: /\bpOH\b/, introducedAt: 4 },
  { term: /\bstrong bases?\b/i, introducedAt: 5 },
  { term: /\bneutral\b/i, introducedAt: 8 }
];

/** The proton words of the first bench (hydronium, acid, base) are used on the flasks. */
export const BUILDS_ON = ['unit09/q1-handover'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit09/q2-scale';
const GUESS = {
  seven: 'The pH is exactly 7.00',
  above: 'The pH is above 7',
  below: 'The pH is below 7',
  zero: 'The pH depends on the container'
};
const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });
const typed = (entry, value) => ({ type: { entry, value } });

/* ---------------------------------------------------------------- what each stage's flasks hold (inputs only) */

const HCL = c => ({ id: 'hcl', c });
const NAOH = c => ({ id: 'naoh', c });
const S1 = [0.1, 0.01, 0.001].map(HCL);
const S2_POW = [1e-2, 1e-3].map(HCL);
const S2_POW_ASK = HCL(1e-5);
const S3_REF = [1e-3, 1e-4].map(HCL);
const S3_ASK = HCL(3.2e-4);
const S4 = [0.1, 0.01, 0.001].map(NAOH);
const S5_REF = [NAOH(0.1), NAOH(0.01)];
const S5_ASK = { id: 'baoh2', c: 0.025 };
const S6 = [1e-6, 1e-7, 1e-8, 1e-9].map(HCL);
const WATER = { id: 'water', c: 0 };
const TEMPS = [25, 50];
const S9 = HCL(2.4e-3);
const FLASK_X = [24, 72, 120];

const S1_CARDS = {
  rises1: 'Rises by 1',
  falls1: 'Falls by 1',
  halves: 'Halves',
  rises10: 'Rises by 10'
};
const S6_CARDS = {
  past7: 'It keeps rising steadily',
  near7: 'It levels off near a limit',
  near14: 'It drops back down'
};

function flaskAt(id, x, top, o) {
  const probe = scaleFlask(id, { x, y: 0 }, o);
  return scaleFlask(id, { x, y: top + probe.size.h / 2 }, o);
}
const ph = s => scaleSolution(s).pH;
const near = (v, x, tol) => Math.abs(v - x) <= tol;

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-steps',
    title: 'Reading the Steps',
    choice: { slot: 'ans', options: ['rises1', 'falls1', 'halves', 'rises10'] },
    briefing: {
      speaker: 'Vess',
      body: 'The pH meter reads how much $\\ce{H3O+}$ a solution holds. The lower the pH, the more $\\ce{H3O+}$.'
    },
    prompt: 'As you dilute the acid one tenfold step at a time, what happens to the pH meter reading?',
    widget,
    table: (() => {
      const f = flaskAt('f1', 45, 3, { solute: S1[0], label: 'Hydrochloric acid', w: 84, window: 20, dilute: 3 });
      return phTable({
        pieces: [
          scaleMeter('meter', { x: 104, y: 36 }, 'pH'),
          tag('rises1', S1_CARDS.rises1, { x: 24, y: 16 }),
          tag('falls1', S1_CARDS.falls1, { x: 64, y: 16 }),
          tag('halves', S1_CARDS.halves, { x: 24, y: 36 }),
          tag('rises10', S1_CARDS.rises10, { x: 64, y: 36 })
        ],
        fixtures: [f.fixture],
        zones: { slots: [f.slot, { id: 'ans', label: 'Answer', at: { x: 104, y: 18 }, size: { w: 20, h: 12 } }] }
      }, { w: 120, h: 72 });
    })(),
    hints: [
      'Watch the pH meter and the $\\ce{H3O+}$ sample count after each tenfold dilution.',
      'Compare the pH reading after each tenfold dilution.',
      'Watch how much the pH changes each time the $\\ce{H3O+}$ drops by a factor of ten.'
    ],
    check(state) {
      const n = Math.round(dialValue(state.table, 'f1', 'steps'));
      if (n < 2) return { ok: false, notYet: true, msg: 'Dilute the acid at least twice with the pH meter on it.' };
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Place an answer card in the slot.' };
      if (card.id === 'rises1') return { ok: true };
      return { ok: false, msg: 'The pH went from 1.00 to 2.00 to 3.00. How much did it change per dilution?' };
    },
    reward: {
      log: 'Each tenfold dilution raised the pH by 1.',
      title: 'The pH Scale',
      body: 'Each tenfold dilution leaves a tenth of the $\\ce{H3O+}$ and raises the pH by 1. One step on the pH scale is a factor of ten.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-powers',
    title: 'Powers of Ten',
    prompt: 'What is the pH of $1.0 \\times 10^{-5}\\text{ mol}/\\text{L}$ hydrochloric acid?',
    widget,
    entry: { id: 'ph', label: 'pH (decimals ok)', unit: '' },
    table: (() => {
      const ref = S2_POW.map((s, i) => flaskAt(`f${i + 1}`, FLASK_X[i], 2, { solute: s, label: 'Hydrochloric acid', window: 48, forceSci: true }));
      const ask = flaskAt('f3', FLASK_X[2], 2, { solute: S2_POW_ASK, label: 'Hydrochloric acid', window: 48, meter: false, forceSci: true });
      return phTable({
        pieces: [scaleMeter('meter', { x: FLASK_X[2], y: 73 }, 'pH')],
        fixtures: [...ref.map(x => x.fixture), ask.fixture],
        zones: { slots: ref.map(x => x.slot) }
      }, { w: 144, h: 82 });
    })(),
    hints: [
      'Look at the concentration labels on the first two flasks and their pH readings.',
      'Compare the exponent of each concentration with the pH reading on that flask.',
      'Each tenfold step lowers the concentration by one power of ten and raises the pH by 1.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ph');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      const x = ph(S2_POW_ASK);
      if (near(v, x, 0.02)) return { ok: true };
      if (v < 0) return { ok: false, msg: 'Read each flask with the meter first; the pH values are positive.' };
      return { ok: false, msg: 'Read each flask with the meter and see how the pH moves.' };
    },
    reward: {
      log: 'For a power of ten, the pH equals the positive exponent.',
      title: 'Powers of Ten',
      body: '5.00. For a pure power of ten ($1.0 \\times 10^{-n}\\text{ M}$), the pH is $n$: $1.0 \\times 10^{-5}\\text{ M }\\ce{HCl}$ has pH 5.00.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's2-typed',
    title: 'Between the Flasks',
    briefing: {
      speaker: 'Vess',
      parts: [{ title: 'Logarithms', see: 'log-scale', body: 'The logarithm ($\\log$) of a number is the power of ten that makes it: $\\log 1000 = 3$ and $\\log 0.001 = -3$. A number between two powers of ten has a log between them, so $\\log 0.0005$ lies between $-4$ and $-3$.' }, { title: 'pH Between the Steps', body: 'For a concentration between two powers of ten, the calculator\'s log key gives $\\text{pH} = -\\log[\\ce{H3O+}]$.' }],
      body: 'For a concentration between two powers of ten, the calculator\'s log key gives $\\text{pH} = -\\log[\\ce{H3O+}]$.'
    },
    prompt: 'What is the pH of $3.2 \\times 10^{-4}\\text{ M}$ hydrochloric acid (to two decimal places)?',
    widget,
    entry: { id: 'ph', label: 'pH', unit: '' },
    table: (() => {
      const ref = S3_REF.map((s, i) => flaskAt(`f${i + 1}`, FLASK_X[i], 2, { solute: s, label: 'Hydrochloric acid', window: 48, forceSci: true }));
      const ask = flaskAt('f3', FLASK_X[2], 2, { solute: S3_ASK, label: 'Hydrochloric acid', window: 48, meter: false, forceSci: true });
      return phTable({
        pieces: [scaleMeter('meter', { x: FLASK_X[2], y: 73 }, 'pH')],
        fixtures: [...ref.map(x => x.fixture), ask.fixture],
        zones: { slots: ref.map(x => x.slot) }
      }, { w: 144, h: 82 });
    })(),
    hints: [
      'Look at the concentration on the third flask compared with the two metered flasks beside it.',
      'Compare $3.2 \\times 10^{-4}\\text{ M}$ with the $1.0 \\times 10^{-3}\\text{ M}$ and $1.0 \\times 10^{-4}\\text{ M}$ flasks.',
      'The concentration lies between two powers of ten, so its pH must lie between the two whole numbers they give.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ph');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      const x = ph(S3_ASK);
      if (near(v, x, 0.02)) return { ok: true };
      const m1 = state.table.fixtures.f1?.props?.noted?.pH != null;
      const m2 = state.table.fixtures.f2?.props?.noted?.pH != null;
      if (!m1 && !m2) return { ok: false, msg: 'Measure the first two flasks with the pH meter to see the range this flask sits between.' };
      const [hi, lo] = [ph(S3_REF[0]), ph(S3_REF[1])];
      if (v < 0) return { ok: false, msg: `The measured flasks beside this one read positive pH values.` };
      if (near(v, lo, 0.03)) return { ok: false, msg: `The $1.0 \\times 10^{-4}\\text{ M}$ flask reads ${fmt(lo, 2)}; this flask holds more hydronium than that one.` };
      if (v < hi || v > lo) return { ok: false, msg: `This flask’s concentration sits between $1.0 \\times 10^{-3}\\text{ M}$ and $1.0 \\times 10^{-4}\\text{ M}$, so its pH must sit between ${fmt(hi, 2)} and ${fmt(lo, 2)}.` };
      return { ok: false, msg: `pH ${fmt(v, 2)} would mean ${v < x ? 'more' : 'less'} acid than this flask holds.` };
    },
    get reward() {
      const s = scaleSolution(S3_ASK);
      return {
        log: 'A concentration between the flasks gave a pH between their readings.',
        title: 'Reading a Concentration',
        body: `$\\text{pH} = -\\log(3.2 \\times 10^{-4}) = ${fmt(s.pH, 2)}$, right between pH ${fmt(ph(S3_REF[0]), 2)} and ${fmt(ph(S3_REF[1]), 2)}.`
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's3-poh',
    title: 'Two Meters',
    briefing: {
      speaker: 'Vess',
      body: 'The pOH meter measures $\\ce{OH-}$ the same way the pH meter measures $\\ce{H3O+}$.'
    },
    prompt: 'What do the pH and the pOH of a solution add up to?',
    widget,
    entry: { id: 'sum', label: '$\\text{pH} + \\text{pOH}$', unit: '' },
    table: (() => {
      const xs = [26, 75, 124];
      const f = S4.map((s, i) => flaskAt(`f${i + 1}`, xs[i], 2, { solute: s, label: 'Sodium hydroxide', w: 46, window: 38, twoMeters: true }));
      return phTable({
        pieces: [scaleMeter('meter', { x: 60, y: 78 }, 'pH', { caption: '' }), scaleMeter('meterOH', { x: 90, y: 78 }, 'pOH', { caption: '' })],
        fixtures: f.map(x => x.fixture),
        zones: { slots: f.flatMap(x => x.slots) }
      }, { w: 150, h: 86 });
    })(),
    hints: [
      'Look at the pH and pOH readings on the same sodium hydroxide flask.',
      'Add the pH and pOH readings on one flask, then check the other two flasks.',
      'Compare the three sums with each other.'
    ],
    check(state) {
      const t = state.table;
      const sampled = ['f1', 'f2', 'f3'].filter(id => t.fixtures[id]?.props?.noted != null).length;
      if (sampled < 2) return { ok: false, notYet: true, msg: 'Read pH and pOH on two flasks and add each pair.' };
      const v = entryNumber(t, 'sum');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      if (near(v, 14, 0.05)) return { ok: true };
      const s = scaleSolution(S4[0]);
      return { ok: false, msg: `On the 0.10 M flask the pH meter reads ${fmt(s.pH, 2)} and the pOH meter reads ${fmt(s.pOH, 2)}; they do not add to ${fmt(v, 2)}.` };
    },
    get reward() {
      const s = scaleSolution(S4[0]);
      return {
        log: 'pH and pOH added to 14 in every flask.',
        title: 'pOH',
        body: `${fmt(s.pH + s.pOH, 0)}. In every flask at 25 °C, $\\text{pH} + \\text{pOH} = 14$ (from $K_w = 10^{-14}$).`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's4-typed',
    title: 'Two Hydroxides Each',
    prompt: 'What is the pH of 0.025 M barium hydroxide, $\\ce{Ba(OH)2}$, to two decimal places?',
    widget,
    entry: { id: 'ph', label: 'pH', unit: '' },
    table: (() => {
      const ref = S5_REF.map((s, i) => flaskAt(`f${i + 1}`, FLASK_X[i], 2, { solute: s, label: 'Sodium hydroxide', window: 48 }));
      const ask = flaskAt('f3', FLASK_X[2], 2, { solute: S5_ASK, label: 'Barium hydroxide, Ba(OH)₂', window: 48, meter: false });
      return phTable({
        pieces: [scaleMeter('meter', { x: FLASK_X[2], y: 73 }, 'pH')],
        fixtures: [...ref.map(x => x.fixture), ask.fixture],
        zones: { slots: ref.map(x => x.slot) }
      }, { w: 144, h: 82 });
    })(),
    hints: [
      'Look at the formula $\\ce{Ba(OH)2}$ and the ion window of the barium hydroxide flask.',
      'Compare the window of barium hydroxide with the windows of the sodium hydroxide flasks.',
      'Each $\\ce{Ba(OH)2}$ releases two $\\ce{OH-}$ ions, so $[\\ce{OH-}]$ is twice the concentration on the label.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ph');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      const s = scaleSolution(S5_ASK);
      if (near(v, s.pH, 0.03)) return { ok: true };
      const once = scaleSolution({ id: 'naoh', c: S5_ASK.c });
      if (near(v, s.pOH, 0.05)) return { ok: false, msg: `pH ${fmt(v, 2)} would be acidic, not basic. Subtract pOH from 14 to get pH.` };
      if (near(v, once.pH, 0.05)) return { ok: false, msg: 'Each $\\ce{Ba(OH)2}$ releases two $\\ce{OH-}$ ions, not one—check $[\\ce{OH-}]$ again.' };
      return { ok: false, msg: `pH ${fmt(v, 2)} does not match this flask’s $\\ce{OH-}$ concentration—check how many $\\ce{OH-}$ ions each $\\ce{Ba(OH)2}$ releases.` };
    },
    get reward() {
      const s = scaleSolution(S5_ASK);
      return {
        log: 'Barium hydroxide gave two hydroxides per formula unit.',
        title: 'Strong Bases',
        body: `0.025 M $\\ce{Ba(OH)2}$ gives ${fmt(2 * S5_ASK.c, 3)} M $\\ce{OH-}$: pOH ${fmt(s.pOH, 2)}, pH ${fmt(s.pH, 2)}. A base that releases all of its hydroxide ions is a strong base.`
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's5-chain',
    title: 'Diluting Again and Again',
    choice: { slot: 'ans', options: ['past7', 'near7', 'near14'] },
    prompt: 'What happens to the pH of hydrochloric acid as you keep diluting it?',
    widget,
    table: (() => {
      const f = flaskAt('f1', 33, 3, { solute: S6[0], label: 'Hydrochloric acid', w: 60, window: 30, dilute: 3 });
      return phTable({
        pieces: [
          scaleMeter('meter', { x: 106, y: 72 }, 'pH'),
          note('past7', S6_CARDS.past7, { x: 64, y: 16 }),
          note('near7', S6_CARDS.near7, { x: 118, y: 16 }),
          note('near14', S6_CARDS.near14, { x: 64, y: 38 })
        ],
        // The flask's ions at a stated scale, following its dilutions: the acid's H₃O⁺ and water's own (each with an OH⁻) in two tints.
        fixtures: [f.fixture, pairsFixture('ions', { x: 106, y: 33 }, { mode: 'count', of: 'f1', unit: 1e-8, acid: true, w: 78, wh: 42, label: 'Ions close-up' })],
        zones: { slots: [f.slot, { id: 'ans', label: 'Answer', at: { x: 126, y: 36 }, size: { w: 36, h: 16 } }] }
      }, { w: 148, h: 84 });
    })(),
    hints: [
      'Watch the pH reading as the acid concentration drops past $1.0 \\times 10^{-7}\\text{ M}$.',
      'Compare how much the pH jumps at each tenfold dilution.',
      'When almost no acid remains, think about where the rest of the $\\ce{H3O+}$ comes from.'
    ],
    check(state) {
      const k = Math.round(dialValue(state.table, 'f1', 'steps'));
      if (k < 2) return { ok: false, notYet: true, msg: 'Dilute the acid below $10^{-7}\\text{ M}$ first.' };
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Place an answer card in the slot.' };
      if (card.id === 'near7') return { ok: true };
      return { ok: false, msg: `After three dilutions the ${sci(S6[3].c, 2)} M flask reads ${fmt(ph(S6[3]), 2)}, not 9.00.` };
    },
    get reward() {
      return {
        log: 'The pH of diluted acid stopped at 7.',
        title: 'Water’s Own $\\ce{H3O+}$',
        body: `Pure water supplies ${sci(waterIons({}).h, 2)} $\\text{mol}/\\text{L}$ of $\\ce{H3O+}$ (pH 7), so ${sci(S6[3].c, 2)} M $\\ce{HCl}$ reads ${fmt(ph(S6[3]), 2)}, not 9.00.`
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's6-predict',
    title: 'Warm Water',
    choice: { slot: 'guess', options: ['seven', 'above', 'below', 'zero'] },
    predict: true,
    noTour: true,
    prompt: 'Which best describes the pH of pure water after it is warmed to 50 °C?',
    widget,
    table: phTable({
      pieces: [
        note('seven', GUESS.seven, { x: 26, y: 14 }),
        note('above', GUESS.above, { x: 78, y: 14 }),
        note('below', GUESS.below, { x: 26, y: 36 }),
        note('zero', GUESS.zero, { x: 78, y: 36 })
      ],
      // The lead-in: pure water at 25 °C, a few units handing a proton over and taking it back, with no control.
      fixtures: [flaskAt('clip', 62, 3, { solute: WATER, label: 'Pure water, 25 °C', w: 116, window: 44, meter: false, legend: false }).fixture],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 62, y: 52 }, size: { w: 36, h: 14 } }] }
    }, { w: 124, h: 66 }),
    leadIn: true,
    hints: [
      'Read all four options—predictions are ungraded.',
      'Think about what the pH of pure water measures.',
      'Choose the outcome you want to test when the water is warmed next.'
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
    reward: { log: 'Prediction locked in.', title: 'Prediction Recorded', body: 'Next, warm the pure water and measure its pH.' }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's7-warm',
    title: 'Warming the Water',
    choice: { slot: 'pick', options: ['p-acidic', 'p-neutral', 'p-basic'] },
    get prompt() { return guessLine('Is pure water at 50 °C acidic, neutral or basic?', recall(QUEST_KEY)); },
    widget,
    table: (() => {
      const f = flaskAt('f1', 33, 3, { solute: WATER, label: 'Pure water', w: 60, window: 28, temps: TEMPS, lens: true, lensOnMeter: true });
      return phTable({
        pieces: [
          scaleMeter('meter', { x: 105, y: 72 }, 'pH'),
          tag('p-acidic', 'Acidic', { x: 72, y: 18 }),
          tag('p-neutral', 'Neutral', { x: 102, y: 18 }),
          tag('p-basic', 'Basic', { x: 132, y: 18 })
        ],
        fixtures: [
          f.fixture,
          // The water's own ions at a stated scale, following the temperature dial: each pair that comes apart is one H₃O⁺ and one OH⁻.
          pairsFixture('ions', { x: 105, y: 33 }, { mode: 'count', of: 'f1', unit: 1e-8, w: 76, wh: 42, label: 'Ions close-up' })
        ],
        zones: { slots: [f.slot, { id: 'pick', label: 'Neutral = equal H₃O⁺ & OH⁻', at: { x: 106, y: 38 }, size: { w: 20, h: 12 } }] }
      }, { w: 146, h: 84 });
    })(),
    hints: [
      'Look at the $\\ce{H3O+}$ and $\\ce{OH-}$ concentrations on the ion counter at 50 °C.',
      'Compare the amounts of $\\ce{H3O+}$ and $\\ce{OH-}$ that the counter shows at 25 °C and 50 °C.',
      'Neutral means equal $\\ce{H3O+}$ and $\\ce{OH-}$, whatever the pH number reads.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-neutral') return { ok: true };
      const w = waterIons({ T: 50 });
      return { ok: false, msg: `At 50 °C the counter shows ${sci(w.h, 2)} $\\text{mol}/\\text{L}$ of $\\ce{H3O+}$ and ${sci(w.oh, 2)} $\\text{mol}/\\text{L}$ of $\\ce{OH-}$.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const s = scaleSolution({ id: 'water', T: 50 });
      const verdict = g === 'below' ? 'Your prediction was right. ' : g ? 'Not what you predicted. ' : '';
      return {
        log: 'Warm water is neutral at a pH below 7.',
        title: 'Neutral Is Not Always 7',
        body: `${verdict}At 50 °C pure water reads ${fmt(s.pH, 2)} yet still has equal $\\ce{H3O+}$ and $\\ce{OH-}$, so it is neutral. $K_w$ rises with temperature, so neutral equals pH 7 only at 25 °C.`
      };
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's8-sealed',
    title: 'Sealed Flask',
    briefing: {
      speaker: 'Vess',
      body: 'To go from a pH back to a concentration, undo the logarithm with a power of ten: $[\\ce{H3O+}] = 10^{-\\text{pH}}$.'
    },
    prompt: 'What is the $\\ce{H3O+}$ concentration (in $\\text{mol}/\\text{L}$) in the sealed flask?',
    widget,
    entry: { id: 'h', label: '$\\ce{H3O+}$ (e.g. 2.0e-3)', unit: 'M' },
    table: (() => {
      const f = flaskAt('f1', 35, 3, { solute: S9, w: 64, window: 30, sealed: true });
      return phTable({
        pieces: [scaleMeter('meter', { x: 84, y: 33 }, 'pH')],
        fixtures: [f.fixture],
        zones: { slots: [f.slot] }
      }, { w: 100, h: 64 });
    })(),
    hints: [
      'Look at the sealed flask’s pH reading on the meter first.',
      'Compare the meter reading with the powers of ten on earlier flasks.',
      'Undoing the log turns the pH back into a power of ten: a pH between 3 and 4 means a concentration between $10^{-4}$ and $10^{-3}$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'h');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      const s = scaleSolution(S9);
      if (v > 0 && Math.abs(v / s.h - 1) <= 0.05) return { ok: true };
      if (near(v, s.pH, 0.05)) return { ok: false, msg: `${fmt(s.pH, 2)} is the number the meter shows; find $[\\ce{H3O+}]$ in $\\text{mol}/\\text{L}$.` };
      if (v >= 1) return { ok: false, msg: 'At 1 M or higher, pH would be 0 or negative.' };
      if (v <= 0) return { ok: false, msg: 'Concentration must be greater than zero.' };
      return { ok: false, msg: `A concentration of ${sci(v, 2)} M would give pH ${fmt(pOf(v), 2)}, but the meter reads ${fmt(s.pH, 2)}.` };
    },
    get reward() {
      const s = scaleSolution(S9);
      return {
        log: 'A pH reading was turned back into a concentration.',
        title: 'Back From the Scale',
        body: `${sci(s.h, 2)} $\\text{mol}/\\text{L}$. A pH of ${fmt(s.pH, 2)} gives $[\\ce{H3O+}] = 10^{-${fmt(s.pH, 2)}}$, the concentration of hydrochloric acid in the sealed flask.`
      };
    }
  }
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'Reading the Scale',
  body: 'pH counts hydronium on a log scale, so each step is a factor of ten. Neutral means equal hydronium and hydroxide, which is pH 7 only at 25 °C.'
};

const seat = i => `slot:f${i}.seat`;

export const SOLUTIONS = [
  [put('meter', seat(1)), { run: 'f1' }, { run: 'f1' }, put('rises1', 'slot:ans')],
  [put('meter', seat(1)), typed('ph', '5.00')],
  [put('meter', seat(1)), typed('ph', '3.49')],
  [put('meter', seat(1)), put('meterOH', 'slot:f1.seat2'), put('meter', seat(2)), put('meterOH', 'slot:f2.seat2'), typed('sum', '14')],
  [put('meter', seat(1)), typed('ph', '12.70')],
  [put('meter', seat(1)), { run: 'f1' }, { run: 'f1' }, { run: 'f1' }, put('near7', 'slot:ans')],
  [put('below', 'slot:guess')],
  [dial('f1', 'T', 2), put('meter', seat(1)), put('p-neutral', 'slot:pick')],
  [put('meter', seat(1)), typed('h', '2.4e-3')]
];

export const MISSES = [
  [put('meter', seat(1)), { run: 'f1' }, { run: 'f1' }, put('falls1', 'slot:ans')],
  [typed('ph', '3')],
  [put('meter', seat(1)), put('meter', seat(2)), typed('ph', '4')],
  [typed('sum', '7')],
  [typed('ph', '12.40')],
  [put('meter', seat(1)), { run: 'f1' }, { run: 'f1' }, put('past7', 'slot:ans')],
  [],
  [dial('f1', 'T', 2), put('p-acidic', 'slot:pick')],
  [put('meter', seat(1)), typed('h', '2.62')]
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

export const CHECKS = { S1, S2_REF: S3_REF, S2_ASK: S3_ASK, S3: S4, S4_REF: S5_REF, S4_ASK: S5_ASK, S5: S6, S8: S9, GUESS, TEMPS, scaleWindow, scaleRead, strengthText };
