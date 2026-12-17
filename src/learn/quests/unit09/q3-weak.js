/**
 * Unit 9 · Bench 3 — Weak Acids and Bases (q3-weak)
 *
 * Verdigris's weak-acid bench, on the ph kit (`table/kits/ph.js`: the flask in `ph-flask.js`, the ratio rig in `ph-rig.js`). A flask holds
 * one solution with a window of 200 of its formula units; a pH meter lies on a flask to read it. Eight stages and ONE click: the belief
 * that acid strength is concentration, so that two acids at the same strength read the same pH.
 *
 *   1  PREDICT: how do 0.10 M hydrochloric acid and 0.10 M acetic acid compare?
 *   2  TEST: read three acids at 0.10 M and sort them by how much has let go of its proton       -> weak and strong acids
 *   3  typed: the percent of the acetic acid that has ionized, from its pH                        -> percent ionization
 *   4  the ratio rig on three acetic acid flasks: one arrangement reads the same number           -> Ka, pKa
 *   5  typed: the pH of 0.15 M acetic acid (no meter; the constant is on a plate)
 *   6  say what the share ionized does as the acid is diluted
 *   7  the ratio rig on three ammonia flasks                                                      -> Kb
 *   8  the ratio rig on three acid and base pairs: Ka and Kb give one number together             -> Ka x Kb = Kw
 *
 * THE WRONG MODEL IS ON THE TABLE. Hydrochloric and acetic acid are both 0.10 M and the meter reads 1.00 and 2.88; the window shows 200 units
 * and 3 units handing over a proton. A pH that depends only on concentration cannot read two numbers for one strength.
 *
 * Every figure is `engine/phdata.js`: the exact solution of each flask (water's own ionization included), the 200-unit window counted from
 * it, the meter reading it, the rig multiplying the species it holds. The rig prints a reading for whatever is laid on it and never says
 * which arrangement to look for. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  phTable, selectorFixture, plaqueFixture, pourFixture, note, tag, pieceIn, dialValue, flaskFixture, meterPiece, rigParts, tile,
  rigRead, steady, readingsText, numText, flaskSol, windowOf, concText, meetFixture
} from '../../table/kits/ph.js';
import { ACIDS, BASES, KW25, fmt, sci, pOf } from '../../engine/phdata.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bweak acid\b/i, introducedAt: 2 },
  { term: /\bstrong acid\b/i, introducedAt: 2 },
  { term: /\bioniz\w*/i, introducedAt: 2 },
  { term: /\bpercent ionization\b/i, introducedAt: 3 },
  { term: /\bKa\b/, introducedAt: 4 },
  { term: /\bKb\b/, introducedAt: 7 }
];

/**
 * Built quests whose words this bench uses. The bench needs the proton, hydronium, conjugate base and pH of `unit09/q1-handover` and
 * `q2-scale`, which are charted and not built yet: list them here when they are (verify:learn requires real built quests).
 */
export const BUILDS_ON = ['unit09/q1-handover', 'unit09/q2-scale'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit09/q3-weak';
const GUESS = {
  same: 'The two readings are the same',
  lower: 'Acetic acid reads lower',
  higher: 'Acetic acid reads higher',
  seven: 'Acetic acid reads lower by 1'
};

/* ---------------------------------------------------------------- what each stage's flasks hold (inputs; every figure shown is the planner's) */

const HCL = { id: 'hcl', c: 0.10 };
const ACETIC = { id: 'acetic', c: 0.10 };
const HF = { id: 'hf', c: 0.10 };
const NAMES = { hcl: 'Hydrochloric acid', acetic: 'Acetic acid', hf: 'Hydrofluoric acid', nh3: 'Ammonia' };
/** The same acid at three strengths (stage 4, 6) and the same base (stage 7). */
const DILUTIONS = [0.10, 0.010, 0.0010];
const ACETIC_C = DILUTIONS.map(c => ({ id: 'acetic', c }));
const NH3_C = DILUTIONS.map(c => ({ id: 'nh3', c }));
const HARD = { id: 'acetic', c: 0.15 };
/** Stage 8: three acids with their conjugate bases; the constants are the tables'. */
const PAIRS = [
  { title: 'Acetic acid / acetate', Ka: ACIDS.acetic.Ka, Kb: BASES.acetate.Kb },
  { title: 'Ammonium / ammonia', Ka: ACIDS.nh4.Ka, Kb: BASES.nh3.Kb },
  { title: 'HF / fluoride', Ka: ACIDS.hf.Ka, Kb: BASES.fluoride.Kb }
];

const TOL_PH = 0.03;
/** Stage 3's window shows whole units of 200, so the percent is good to half a unit; a typed figure within that or 7 % is right. */
const pctOK = (v, exact) => Math.abs(v - exact) <= Math.max(0.07 * exact, 0.25);

/* ---------------------------------------------------------------- shared pieces of a stage */

/** A flask whose top edge stands at `top`: the builder wants its centre, which depends on its height. */
function flaskAt(id, x, top, o) {
  const probe = flaskFixture(id, { x, y: 0 }, o);
  return flaskFixture(id, { x, y: top + probe.size.h / 2 }, o);
}

const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });

const S2_X = [24, 70, 116];
const S2_SOLUTES = [HCL, ACETIC, HF];
const S2_IDS = ['f1', 'f2', 'f3'];
const FLASK_W = 44;
const TRAYS = [
  { id: 'all', label: 'Nearly all gave protons', at: { x: 36, y: 78 }, size: { w: 66, h: 28 }, cell: 28, cellH: 13 },
  { id: 'some', label: 'Only a few gave protons', at: { x: 106, y: 78 }, size: { w: 66, h: 28 }, cell: 28, cellH: 13 }
];
const S6_CARDS = {
  larger: 'A higher percent ionizes',
  smaller: 'A lower percent ionizes',
  same: 'The percent stays the same'
};

/** Three flasks in a row, each with a seat for the meter. */
function threeFlasks(solutes) {
  const fl = solutes.map((s, i) => flaskAt(S2_IDS[i], S2_X[i], 2, { solute: s, label: NAMES[s.id], w: FLASK_W, window: 26, showCount: true }));
  return { fixtures: fl.map(f => f.fixture), slots: fl.map(f => f.slot) };
}

/** The rig stages: three flasks across the top, the rig under them with its columns beneath the flasks, tiles in a column at the right. */
const RIG_AT_X = 76;
function rigTable(solutes, tiles, { top = 2, bottom = 2 } = {}) {
  const rig = rigParts('rig', { x: RIG_AT_X, y: 68 }, {
    cols: solutes.map((s, i) => ({ flask: S2_IDS[i], title: concText(s.c) })), top, bottom, h: 38
  });
  const x0 = RIG_AT_X - rig.size.w / 2 + rig.lw;
  const fl = solutes.map((s, i) => flaskAt(S2_IDS[i], x0 + 35 * (i + 0.5), 2, { solute: s, label: NAMES[s.id], w: 35, window: 30, meter: false, showPct: true }));
  return phTable({
    pieces: tiles.map(([key, label], i) => tile(`t-${key}`, key, label, { x: 160, y: 20 + i * 22 })),
    fixtures: [...fl.map(f => f.fixture), rig.fixture],
    zones: { slots: rig.slots }
  }, { w: 172, h: 92 });
}

/** The rig stages' check: something laid, and the readings the same on every flask without the number being 1 whatever the flask. */
function rigCheck(state) {
  const r = rigRead(state.table, 'rig');
  if (!r.laid) return { ok: false, notYet: true, msg: 'Place a card on the expression board.' };
  if (steady(r.readings) && Math.abs(r.readings[0] - 1) > 0.02) return { ok: true };
  if (steady(r.readings)) return { ok: false, msg: `The board reads ${readingsText(r.readings)} on every column because the top and bottom represent equal amounts.` };
  return { ok: false, msg: `The board reads ${readingsText(r.readings)} across the three flasks—those values are not equal yet.` };
}

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Same Reading?',
    choice: { slot: 'guess', options: ['same', 'lower', 'higher', 'seven'] },
    // A PREDICT STAGE: no flask is on the table. The guess is made here and comes back with the test.
    predict: true,
    noTour: true,
    prompt: 'Between 0.10 M hydrochloric acid and 0.10 M acetic acid, which has the higher pH?',
    widget,
    table: phTable({
      pieces: [
        note('same', GUESS.same, { x: 26, y: 14 }),
        note('lower', GUESS.lower, { x: 78, y: 14 }),
        note('higher', GUESS.higher, { x: 26, y: 36 }),
        note('seven', GUESS.seven, { x: 78, y: 36 })
      ],
      fixtures: [pourFixture('clip', { x: 63, y: 38 }, { scene: 'acid', solute: HCL, label: 'Acid before measuring', w: 118, window: 44, loop: false, pour: false, hideProducts: true })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 63, y: 56 }, size: { w: 38, h: 14 } }] }
    }, { w: 126, h: 76 }),
    leadIn: true,
    hints: [
      'Read all four options—predictions are ungraded.',
      'Think about what the pH meter measures in an acid solution.',
      'Choose the outcome you want to test side by side in the next stage.'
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
    reward: {
      log: 'Prediction locked in.',
      title: 'Prediction Recorded',
      body: 'Next, compare 0.10 M hydrochloric, acetic, and hydrofluoric acids side by side.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-sort',
    title: 'Sorting the Flasks',
    briefing: 'When an acid donates a proton to water, it forms ions — it is ionized.',
    get prompt() { return guessLine('Which acids ionized nearly completely, and which ionized only a little?', recall(QUEST_KEY)); },
    widget,
    table: (() => {
      const t = threeFlasks(S2_SOLUTES);
      return phTable({
        pieces: [
          meterPiece('meter', { x: 158, y: 12 }),
          tag('c-hcl', NAMES.hcl, { x: 158, y: 34 }),
          tag('c-acetic', NAMES.acetic, { x: 158, y: 52 }),
          tag('c-hf', NAMES.hf, { x: 158, y: 70 })
        ],
        fixtures: t.fixtures,
        zones: { trays: TRAYS, slots: t.slots }
      }, { w: 176, h: 96 });
    })(),
    hints: [
      'Look at each flask’s particle window and pH reading at the same 0.10 M concentration.',
      'Compare the ionized counts and pH readings across all three flasks.',
      'Count how many of the 200 molecules in each window have donated a proton to see which flasks are nearly complete.'
    ],
    check(state) {
      const t = state.table;
      const where = Object.fromEntries(S2_SOLUTES.map((s, i) => [s.id, t.pieces[`c-${s.id}`].zone]));
      if (Object.values(where).some(z => !z || !z.startsWith('tray:'))) return { ok: false, notYet: true, msg: 'Drag every card into a tray.' };
      for (const s of S2_SOLUTES) {
        const w = windowOf({ solute: s });
        const mostly = w.ionized / w.units >= 0.9;
        const want = mostly ? 'tray:all' : 'tray:some';
        if (where[s.id] === want) continue;
        return { ok: false, msg: `In the window of ${NAMES[s.id].toLowerCase()}, ${w.ionized} of ${w.units} molecules have donated a proton, and its meter reads ${fmt(flaskSol({ solute: s }).pH, 2)}.` };
      }
      return { ok: true };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const pa = fmt(flaskSol({ solute: ACETIC }).pH, 2); const ph = fmt(flaskSol({ solute: HCL }).pH, 2);
      const verdict = g === 'higher' ? `Acetic acid did read higher, ${pa} against ${ph}. ` : g ? `The readings were ${ph} and ${pa}, not what you predicted. ` : '';
      return {
        log: 'Hydrochloric acid ionized nearly fully; acetic and hydrofluoric acids only in part.',
        title: 'Weak and Strong Acids',
        body: `${verdict}$\\ce{HCl}$ is a strong acid (all ionized); acetic and hydrofluoric are each a weak acid (only a few ionized).`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-percent',
    title: 'How Much Ionized',
    briefing: {
      speaker: 'Vess',
      body: 'Percent ionization is the percentage of acid molecules that donated a proton (for example, 3 out of 200 is 1.5%).'
    },
    prompt: 'What percent of the acetic acid in this flask is ionized?',
    widget,
    entry: { id: 'pct', label: 'Percent ionized', unit: '%' },
    table: (() => {
      const f = flaskAt('f1', 35, 2, { solute: ACETIC, label: NAMES.acetic, w: 64, window: 30 });
      return phTable({
        pieces: [meterPiece('meter', { x: 84, y: 32 })],
        fixtures: [f.fixture],
        zones: { slots: [f.slot] }
      }, { w: 100, h: 62 });
    })(),
    hints: [
      'Look at the flask’s starting concentration and its pH reading.',
      'Find $[\\ce{H3O+}]$ from the pH reading, then compare it to the starting acid concentration.',
      'Percent ionization is $[\\ce{H3O+}]$ formed divided by starting acid concentration, written as a percent.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'pct');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      const s = flaskSol({ solute: ACETIC });
      if (pctOK(v, s.percent)) return { ok: true };
      const near = (x, tol = 0.04) => Math.abs(v - x) <= tol * Math.abs(x);
      if (near(s.pH)) return { ok: false, msg: `${fmt(s.pH, 2)} is the pH this flask reads; find the percent of acid ionized.` };
      if (near(s.h)) return { ok: false, msg: 'That is the hydronium in $\\text{mol}/\\text{L}$; convert it to a percent of the starting acid.' };
      if (near(s.ionized)) return { ok: false, msg: 'That is the ionized share as a fraction of 1; write it as a percent.' };
      return { ok: false, msg: `The flask holds ${concText(ACETIC.c)} acid at pH ${fmt(s.pH, 2)}; check your percent calculation.` };
    },
    get reward() {
      const s = flaskSol({ solute: ACETIC });
      return {
        log: 'About 1.3 percent of the acetic acid had ionized.',
        title: 'Percent Ionization',
        body: `A pH of ${fmt(s.pH, 2)} gives ${sci(s.h, 2)} M $\\ce{H3O+}$ out of ${concText(ACETIC.c)} acid, so ${fmt(s.percent, 1)} percent is ionized.`
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-ka',
    title: 'The Steady Ratio',
    prompt: 'Which ratio of concentrations is the same for all three acetic acid flasks?',
    widget,
    table: rigTable(ACETIC_C, [['H', 'H₃O⁺'], ['A', 'CH₃COO⁻'], ['HA', 'CH₃COOH']]),
    hints: [
      'Look at the three column readings on the expression board as you test ratios.',
      'Compare the three numbers the expression board prints for each arrangement.',
      'Look for an arrangement where the products and reactant balance out to one constant across all three concentrations.'
    ],
    check: rigCheck,
    get reward() {
      const Ka = ACIDS.acetic.Ka;
      return {
        log: '$\\ce{H3O+}$ times $\\ce{CH3COO-}$ over $\\ce{CH3COOH}$ held at one number.',
        title: 'The Acid Constant',
        body: `$\\frac{[\\ce{H3O+}][\\ce{CH3COO-}]}{[\\ce{CH3COOH}]}$ stayed at ${sci(Ka, 2)} in all three flasks, even though the percent ionized changed. That constant is the acid dissociation constant, $K_a$.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-hard',
    title: 'Finding pH from $K_a$',
    briefing: {
      speaker: 'Vess',
      body: '$K_a$, the acid ionization constant, is the steady ratio $\\frac{[\\ce{H3O+}][\\ce{CH3COO-}]}{[\\ce{CH3COOH}]}$ from the last stage. Each ionized acetic acid molecule makes one $\\ce{H3O+}$ and one $\\ce{CH3COO-}$, so $[\\ce{H3O+}] = \\sqrt{K_a \\times \\text{concentration}}$.'
    },
    prompt: 'What is the pH of 0.15 M acetic acid, to two decimal places?',
    widget,
    entry: { id: 'ph', label: 'pH', unit: '' },
    table: (() => {
      const f = flaskAt('f1', 35, 3, { solute: HARD, label: NAMES.acetic, w: 64, window: 46, meter: false, showCount: true });
      return phTable({
        fixtures: [f.fixture, plaqueFixture('plate', 'Acetic acid', { x: 94, y: 33 }, ['$K_a$', sci(ACIDS.acetic.Ka, 2)], { w: 44 })]
      }, { w: 118, h: 66 });
    })(),
    hints: [
      'Look at the acid concentration on the flask and the $K_a$ value on the plate.',
      'Multiply $K_a$ by 0.15 and take the square root to get $[\\ce{H3O+}]$.',
      'Find $[\\ce{H3O+}]$ first, then turn it into a pH the way you did on the pH bench.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ph');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      const s = flaskSol({ solute: HARD });
      if (Math.abs(v - s.pH) <= TOL_PH) return { ok: true };
      const w = windowOf({ solute: HARD });
      const ref = flaskSol({ solute: ACETIC });
      const slipNoRoot = pOf(ACIDS.acetic.Ka * HARD.c);
      const slipFull = pOf(HARD.c);
      if (Math.abs(v - slipNoRoot) <= 0.05) return { ok: false, msg: `The window shows ${w.ionized} of ${w.units} molecules ionized; pH ${fmt(slipNoRoot, 2)} would mean almost none.` };
      if (Math.abs(v - slipFull) <= 0.05) return { ok: false, msg: `The window shows ${w.whole} of ${w.units} molecules still whole; pH ${fmt(slipFull, 2)} would require every molecule to ionize.` };
      if (Math.abs(v - ref.pH) <= 0.03) return { ok: false, msg: `That is the pH of the ${concText(ACETIC.c)} flask; this flask holds ${concText(HARD.c)}.` };
      return { ok: false, msg: `The window shows ${w.ionized} of ${w.units} molecules ionized, which does not match pH ${fmt(v, 2)}.` };
    },
    get reward() {
      const s = flaskSol({ solute: HARD });
      return {
        log: 'The constant gave the pH of a concentration no flask showed.',
        title: 'A New Concentration',
        body: `With $[\\ce{H3O+}] = \\sqrt{K_a \\times 0.15}$, $[\\ce{H3O+}]$ is ${sci(s.h, 2)} M and the pH is ${fmt(s.pH, 2)}.`
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-dilute',
    title: 'Diluting the Acid',
    choice: { slot: 'ans', options: ['larger', 'smaller', 'same'] },
    prompt: 'What happens to the percent of acetic acid ionized as you dilute it?',
    widget,
    table: (() => {
      const f = flaskAt('f1', 32, 3, { solute: ACETIC_C[0], label: NAMES.acetic, w: 58, window: 44, dilute: 2, showPct: true });
      return phTable({
        pieces: [
          meterPiece('meter', { x: 104, y: 74 }),
          note('larger', S6_CARDS.larger, { x: 64, y: 16 }),
          note('smaller', S6_CARDS.smaller, { x: 118, y: 16 }),
          note('same', S6_CARDS.same, { x: 64, y: 38 })
        ],
        // Why the share moves: the same molecules splitting and meeting again, spread out by each Dilute (`ph-meet.js`).
        fixtures: [f.fixture, meetFixture('meet', { x: 104, y: 34 }, { of: 'f1', w: 78, wh: 44 })],
        zones: { slots: [f.slot, { id: 'ans', label: 'Answer', at: { x: 124, y: 34 }, size: { w: 36, h: 16 } }] }
      }, { w: 146, h: 84 });
    })(),
    hints: [
      'Watch the percent ionized and the particle window as the acid is diluted.',
      'Compare the percent ionized on the flask before and after diluting.',
      'In the close-up, compare how often molecules split with how often ions meet and rejoin, before and after a Dilute.'
    ],
    check(state) {
      const n = Math.round(dialValue(state.table, 'f1', 'steps'));
      if (n < 2) return { ok: false, notYet: true, msg: 'Dilute twice and compare the flask windows.' };
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Place an answer card in the slot.' };
      if (card.id === 'larger') return { ok: true };
      const w = windowOf({ solute: { ...ACETIC_C[0], c: ACETIC_C[0].c * Math.pow(0.1, n) } });
      return { ok: false, msg: `At 0.10 M the window showed 3 of 200 molecules ionized; after ${n} dilutions it shows ${w.ionized} of 200.` };
    },
    get reward() {
      const p = ACETIC_C.map(s => fmt(flaskSol({ solute: s }).percent, 1));
      return {
        log: 'A higher percent of the acid ionized in the more dilute flasks.',
        title: 'Dilution',
        body: `Diluting raises the percent ionized: ${p[0]} percent, ${p[1]} percent, and ${p[2]} percent. Even though the pH rises, a larger fraction of the molecules ionize.`
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-kb',
    title: 'The Base Constant',
    prompt: 'Which ratio is the same for all three ammonia flasks?',
    widget,
    table: rigTable(NH3_C, [['OH', 'OH⁻'], ['BH', 'NH₄⁺'], ['B', 'NH₃']]),
    hints: [
      'Look at the three column readings on the expression board for the ammonia flasks.',
      'Compare the three numbers the expression board prints for each arrangement.',
      'Look for the products over the reactant, just like $K_a$ for an acid.'
    ],
    check: rigCheck,
    get reward() {
      return {
        log: '$\\ce{NH4+}$ times $\\ce{OH-}$ over $\\ce{NH3}$ held at one number.',
        title: 'The Base Constant',
        body: `$\\frac{[\\ce{NH4+}][\\ce{OH-}]}{[\\ce{NH3}]}$ stayed at ${sci(BASES.nh3.Kb, 2)} in all three flasks. That constant is the base dissociation constant, $K_b$.`
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-pairs',
    title: 'Acid and Base Together',
    prompt: 'Which combination of $K_a$ and $K_b$ is the same for every acid and its conjugate base?',
    widget,
    table: (() => {
      const rig = rigParts('rig', { x: 76, y: 30 }, {
        cols: PAIRS.map(p => ({ values: { Ka: p.Ka, Kb: p.Kb }, title: p.title, lines: [`Ka ${sci(p.Ka, 2)}`, `Kb ${sci(p.Kb, 2)}`] })), h: 52
      });
      return phTable({
        pieces: [tile('t-Ka', 'Ka', 'Ka', { x: 60, y: 68 }), tile('t-Kb', 'Kb', 'Kb', { x: 92, y: 68 })],
        fixtures: [rig.fixture],
        zones: { slots: rig.slots }
      }, { w: 152, h: 80 });
    })(),
    hints: [
      'Look at the $K_a$ and $K_b$ values printed in each column on the expression board.',
      'Compare the three numbers the expression board prints for each pair.',
      'Look for an arrangement where a larger $K_a$ pairs with a smaller $K_b$ to give one constant.'
    ],
    check: rigCheck,
    reward: {
      log: '$K_a$ times $K_b$ came to one number for every pair.',
      title: '$K_a$ Times $K_b$',
      body: `$K_a \\times K_b$ equals ${sci(KW25, 2)}—the same $K_w$ as for water. For any conjugate acid–base pair, $K_a \\times K_b = K_w$.`
    }
  }
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'Weak Acids and Bases',
  body: 'Weak acids ionize only partly, so they have a higher pH than strong acids at the same concentration. $K_a$ and $K_b$ measure how far each one ionizes.'
};

const slotT = i => `slot:rig.t${i}`;
const slotB = i => `slot:rig.b${i}`;
const seat = i => `slot:f${i}.seat`;

export const SOLUTIONS = [
  [put('higher', 'slot:guess')],
  [put('meter', seat(1)), put('meter', seat(2)), put('meter', seat(3)), put('c-hcl', 'tray:all'), put('c-acetic', 'tray:some'), put('c-hf', 'tray:some')],
  [put('meter', seat(1)), { type: { entry: 'pct', value: '1.3' } }],
  [put('t-H', slotT(1)), put('t-A', slotT(2)), put('t-HA', slotB(1))],
  [{ type: { entry: 'ph', value: '2.79' } }],
  [{ run: 'f1' }, { run: 'f1' }, put('larger', 'slot:ans')],
  [put('t-OH', slotT(1)), put('t-BH', slotT(2)), put('t-B', slotB(1))],
  [put('t-Ka', slotT(1)), put('t-Kb', slotT(2))]
];

export const MISSES = [
  [],
  [put('c-hcl', 'tray:all'), put('c-acetic', 'tray:all'), put('c-hf', 'tray:some')],
  [put('meter', seat(1)), { type: { entry: 'pct', value: '2.88' } }],
  [put('t-H', slotT(1))],
  [{ type: { entry: 'ph', value: '5.57' } }],
  [{ run: 'f1' }, { run: 'f1' }, put('smaller', 'slot:ans')],
  [put('t-OH', slotT(1))],
  [put('t-Ka', slotT(1))]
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

export const CHECKS = { S2_SOLUTES, ACETIC_C, NH3_C, HARD, PAIRS, DILUTIONS, pctOK, TOL_PH, numText };
