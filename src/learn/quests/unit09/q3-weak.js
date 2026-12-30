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
  rigRead, steady, readingsText, numText, flaskSol, windowOf, concText
} from '../../table/kits/ph.js';
import { ACIDS, BASES, KW25, fmt, sciTex, pOf } from '../../engine/phdata.js';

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
  { id: 'all', label: 'Nearly all ionized', at: { x: 36, y: 84 }, size: { w: 66, h: 16 }, cell: 28, cellH: 13 },
  { id: 'some', label: 'Partially ionized', at: { x: 106, y: 84 }, size: { w: 66, h: 16 }, cell: 28, cellH: 13 }
];
const S6_CARDS = {
  larger: 'A higher percent ionizes',
  smaller: 'A lower percent ionizes',
  same: 'The percent stays the same'
};

/** Three flasks in a row, each with a seat for the meter. */
function threeFlasks(solutes, showCount = false) {
  const fl = solutes.map((s, i) => flaskAt(S2_IDS[i], S2_X[i], 2, { solute: s, label: NAMES[s.id], w: FLASK_W, window: 36, showCount }));
  return { fixtures: fl.map(f => f.fixture), slots: fl.map(f => f.slot) };
}

/** The rig stages: three flasks across the top-right, tiles neatly in the top-left corner, the rig under them. */
const RIG_AT_X = 76;
function rigTable(solutes, tiles, { top = 2, bottom = 2 } = {}) {
  const rig = rigParts('rig', { x: RIG_AT_X, y: 70 }, {
    cols: solutes.map((s, i) => ({ flask: S2_IDS[i], title: concText(s.c) })), top, bottom, h: 38
  });
  const x0 = RIG_AT_X - rig.size.w / 2 + rig.lw;
  const fl = solutes.map((s, i) => flaskAt(S2_IDS[i], x0 + 35 * (i + 0.5), 2, { solute: s, label: `${concText(s.c)} ${NAMES[s.id].toLowerCase()}`, w: 35, window: 30, meter: false, conc: false }));
  return phTable({
    pieces: tiles.map(([key, label], i) => tile(`t-${key}`, key, label, i < 2 ? { x: 12 + i * 21, y: 14 } : { x: 22, y: 34 })),
    fixtures: [...fl.map(f => f.fixture), rig.fixture],
    zones: { slots: rig.slots }
  }, { w: 152, h: 94 });
}

/** The rig stages' check: something laid, and the readings the same on every flask without the number being 1 whatever the flask. */
function rigCheck(state, what = 'flasks') {
  const r = rigRead(state.table, 'rig');
  if (!r.laid) return { ok: false, notYet: true, msg: 'Place a card on the expression board.' };
  if (steady(r.readings) && Math.abs(r.readings[0] - 1) > 0.02) return { ok: true };
  if (steady(r.readings)) return { ok: false, msg: `The board reads ${readingsText(r.readings)} on every column because the top and bottom represent equal amounts.` };
  return { ok: false, msg: `The board reads ${readingsText(r.readings)} across the three ${what}; they are not all the same.` };
}

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Same Reading?',
    choice: { slot: 'guess', options: ['same', 'lower', 'higher', 'seven'] },
    // A PREDICT STAGE: no flask is on the table. The guess is made here and comes back with the test.
    predict: true,
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Same Concentration, Same pH?',
          body: 'On the pH bench, every $\\ce{HCl}$ molecule donated its proton to water, so $0.10\\text{ M }\\ce{HCl}$ read pH 1.00. Back on Bench 1, ammonia only partly reacted with water ($\\ce{<=>}$).'
        },
        {
          title: 'Predicting Acetic Acid',
          body: 'Acetic acid ($\\ce{CH3COOH}$) is another acid at $0.10\\text{ M}$. Predict how its pH compares with $0.10\\text{ M }\\ce{HCl}$.'
        }
      ],
      body: 'Every $\\ce{HCl}$ molecule donated its proton, whereas ammonia only partly reacted with water. Predict how $0.10\\text{ M}$ acetic acid compares with $0.10\\text{ M }\\ce{HCl}$.'
    },
    prompt: 'Predict: Between 0.10 M hydrochloric acid and 0.10 M acetic acid, which has the higher pH?',
    widget,
    table: phTable({
      pieces: [
        note('same', GUESS.same, { x: 26, y: 14 }),
        note('lower', GUESS.lower, { x: 78, y: 14 }),
        note('higher', GUESS.higher, { x: 26, y: 36 }),
        note('seven', GUESS.seven, { x: 78, y: 36 })
      ],
      fixtures: [pourFixture('clip', { x: 63, y: 36 }, { scene: 'acid', solute: HCL, label: 'Hydrochloric acid in water', w: 118, window: 54, loop: false, pour: false, hideProducts: true })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 63, y: 56 }, size: { w: 38, h: 14 } }] }
    }, { w: 126, h: 72 }),
    leadIn: true,
    hints: [
      'Read all four options: predictions are ungraded.',
      'Think about what the pH meter measures in an acid solution.',
      'Choose the outcome you expect to test side by side in the next stage.'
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
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Ionizing in Water',
          body: 'When an acid donates a proton to water, it forms ions, so we say it ionizes.'
        },
        {
          title: 'Comparing Three Acids',
          body: 'Use the pH meter and particle views to compare hydrochloric ($\\ce{HCl}$), acetic ($\\ce{CH3COOH}$), and hydrofluoric ($\\ce{HF}$) acids—separating those that ionize nearly completely (strong) from those that ionize only partly (weak).'
        }
      ],
      body: 'When an acid donates a proton to water, it forms ions, so we say it ionizes. Compare all three $0.10\\text{ M}$ acids.'
    },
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
      'Look at each flask’s particle view and pH reading at the same 0.10 M concentration.',
      'Compare the ionized counts and pH readings across all three flasks.',
      'Count how many of the 200 molecules in each particle view have donated a proton to see which flasks are nearly complete.'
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
        return { ok: false, msg: `In the particle view of ${NAMES[s.id].toLowerCase()}, ${w.ionized} of ${w.units} molecules have donated a proton, and its meter reads ${fmt(flaskSol({ solute: s }).pH, 2)}.` };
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
        body: `${verdict}$\\ce{HCl}$ is a strong acid (all ionized); acetic and hydrofluoric are each a weak acid (only a few ionized).`,
        model: { type: 'verdigris-scene', scene: 'acid-ionization' }
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-percent',
    title: 'How Much Ionized',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Percent Ionization',
          body: 'Percent ionization is the share of starting acid molecules ($[\\ce{HA}]_0$, where $\\ce{HA}$ stands for any acid) that donated a proton: $\\frac{[\\ce{H3O+}]}{[\\ce{HA}]_0} \\times 100\\%$. If 6 of 200 ionized, that is $3\\%$.'
        }
      ],
      worked: {
        find: 'the percent of a 0.20 M weak acid ionized when its pH is 2.50',
        steps: [
          { tex: '[\\ce{H3O+}] = 10^{-2.50} = \\hl{3.16 \\times 10^{-3}\\text{ M}}', say: 'Undo the pH to find the hydronium concentration formed.' },
          { tex: '\\%\\text{ ionized} = \\frac{3.16 \\times 10^{-3}}{0.20} \\times 100\\% = \\hl{1.6\\%}', say: 'Each ionized molecule makes one $\\ce{H3O+}$, so divide by the starting concentration and multiply by 100%.' }
        ]
      },
      body: 'Percent ionization is the share of starting acid molecules that donated a proton, written as a percent: $\\frac{[\\ce{H3O+}]}{[\\ce{HA}]_0} \\times 100\\%$.'
    },
    prompt: 'What percent of the acetic acid in this flask is ionized?',
    widget,
    entry: { id: 'pct', label: 'Percent ionized', unit: '%' },
    table: (() => {
      const f = flaskAt('f1', 37, 2, { solute: ACETIC, label: NAMES.acetic, w: 68, window: 32 });
      return phTable({
        pieces: [meterPiece('meter', { x: 86, y: 32 })],
        fixtures: [f.fixture],
        zones: { slots: [f.slot] }
      }, { w: 100, h: 66 });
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
        body: `A pH of ${fmt(s.pH, 2)} gives $${sciTex(s.h, 2)}\\text{ M}$ $\\ce{H3O+}$ out of ${concText(ACETIC.c)} acid, so ${fmt(s.percent, 1)} percent is ionized.`,
        math: {
          find: 'the percent of 0.10 M acetic acid that is ionized',
          steps: [
            { tex: `[\\ce{H3O+}] = 10^{-${fmt(s.pH, 2)}} = ${sciTex(s.h, 2)}\\text{ M}`, say: 'Undo the pH to get the hydronium concentration.' },
            { tex: '\\hl{\\ce{CH3COOH + H2O -> H3O+ + CH3COO-}}', say: 'Each acid molecule that ionizes makes one $\\ce{H3O+}$, so the hydronium counts the ionized acid.' },
            { tex: `\\%\\text{ ionized} = \\frac{${sciTex(s.h, 2)}}{0.10} \\times 100\\% = \\hl{${fmt(s.percent, 1)}\\%}`, say: 'Divide the ionized amount by the acid you started with and turn the fraction into a percent.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-ka',
    title: 'The Steady Ratio',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'A Reversible Acid',
          see: 'k-expression',
          body: 'Acetic acid ($\\ce{CH3COOH}$) ionizes reversibly into hydronium and acetate ($\\ce{CH3COO-}$): $\\ce{CH3COOH + H2O <=> H3O+ + CH3COO-}$. Like $K_w$ for water, one equilibrium ratio of products (right side) over reactants (left side) stays fixed.'
        },
        {
          title: 'Leaving Water Out',
          body: 'Water is the liquid everything sits in, so its concentration barely changes and is left out. Test arrangements on the board across all three acetic acid flasks to find the steady ratio.'
        }
      ],
      body: 'Acetic acid ionizes reversibly in water: $\\ce{CH3COOH + H2O <=> H3O+ + CH3COO-}$. Find which ratio stays constant across all three flasks.'
    },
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
        body: `This ratio stayed at $${sciTex(Ka, 2)}$ in all three flasks. It is the equilibrium constant $K$ for the acid ionizing, called $K_a$.`,
        math: {
          find: 'where the steady ratio comes from',
          key: [['K_a', 'the acid ionization constant: $K$ for an acid giving its proton to water']],
          steps: [
            { tex: '\\ce{CH3COOH + H2O <=> H3O+ + CH3COO-}', say: 'Because the acid ionizing reaches equilibrium, one ratio of products to reactant stays fixed.' },
            { tex: 'K = \\hl{\\frac{[\\ce{H3O+}][\\ce{CH3COO-}]}{[\\ce{CH3COOH}]}}', say: 'Products over reactants, with water left out because it is the liquid everything sits in and its amount hardly changes.' },
            { tex: `K_a = \\frac{(1.33 \\times 10^{-3})^2}{0.10 - 0.00133} = \\hl{${sciTex(Ka, 2)}}`, say: 'In the 0.10 M flask, $\\ce{H3O+}$ and $\\ce{CH3COO-}$ are both $1.33 \\times 10^{-3}$ M and the rest of the acid is still whole.' },
            { tex: `K_a = \\hl{${sciTex(Ka, 2)} \\text{ in every flask}}`, say: 'Any acetic acid solution settles where this ratio has this value. A small $K_a$ means the acid ionizes only a little.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-hard',
    title: 'Finding pH from $K_a$',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Using $K_a$ Without a Meter',
          body: 'The steady ratio you found in Stage 4 is called the acid dissociation constant, $K_a$. Because $K_a$ stays fixed for acetic acid at any starting concentration ($c$), you can calculate pH without a meter.'
        },
        {
          title: 'ICE Tables',
          body: 'Track Initial, Change, and Equilibrium (an ICE table), letting $x$ be the $\\text{mol/L}$ of acid that ionizes. That makes $x$ of $\\ce{H3O+}$ and $x$ of $\\ce{CH3COO-}$, leaving $c - x$ of whole acid.'
        }
      ],
      body: 'Track Initial, Change, and Equilibrium (an ICE table): let $x$ be the amount of acid that ionizes per liter, making $x$ of $\\ce{H3O+}$ and $x$ of $\\ce{CH3COO-}$.',
      worked: {
        title: 'Worked example: pH of 0.20 M acetic acid',
        find: 'Find the pH of 0.20 M acetic acid ($K_a = 1.8 \\times 10^{-5}$).',
        steps: [
          { tex: '\\begin{array}{r|ccc} & \\ce{CH3COOH} & \\ce{H3O+} & \\ce{CH3COO-} \\\\ \\hline \\text{I} & 0.20 & 0 & 0 \\\\ \\text{C} & -x & +x & +x \\\\ \\text{E} & 0.20 - x & x & x \\end{array}', say: 'The acid starts at 0.20 M with no ions, and $x$ per liter ionizes to make $x$ of each ion.' },
          { tex: 'K_a = \\frac{[\\ce{H3O+}][\\ce{CH3COO-}]}{[\\ce{CH3COOH}]} = \\hl{\\frac{x \\cdot x}{0.20 - x}}', say: 'Put the equilibrium row into the $K_a$ expression.' },
          { tex: '\\hl{1.8 \\times 10^{-5}} \\approx \\frac{x^2}{\\hl{0.20}}', say: 'Because $K_a$ is tiny, $x$ is far smaller than 0.20, so $0.20 - x \\approx 0.20$ holds when $x$ is under 5% of 0.20.' },
          { tex: 'x^2 = \\hl{3.6 \\times 10^{-6}}', say: 'Multiply both sides by 0.20 to isolate $x^2$.' },
          { tex: 'x = \\sqrt{3.6 \\times 10^{-6}} = \\hl{1.9 \\times 10^{-3}\\text{ M}}', say: 'Take the square root to find $[\\ce{H3O+}]$. It is under 1% of 0.20 M, so the shortcut holds.' },
          { tex: '\\text{pH} = -\\log(1.9 \\times 10^{-3}) = \\hl{2.72}', say: 'Take the negative base-10 logarithm to convert $[\\ce{H3O+}]$ to pH.' }
        ]
      }
    },
    prompt: 'What is the pH of 0.15 M acetic acid, to two decimal places?',
    widget,
    entry: { id: 'ph', label: 'pH', unit: '' },
    table: (() => {
      const f = flaskAt('f1', 38, 2, { solute: HARD, label: NAMES.acetic, w: 72, window: 46, meter: false, showCount: false });
      return phTable({
        fixtures: [f.fixture, plaqueFixture('plate', 'Acetic acid', { x: 96, y: 33 }, [`$K_a = ${sciTex(ACIDS.acetic.Ka, 2)}$`], { w: 40 })]
      }, { w: 118, h: 66 });
    })(),
    hints: [
      'Look at the acid concentration on the flask and the $K_a$ value on the plate.',
      'Use the ICE table with this flask’s concentration to write $K_a$ in terms of $x$, then solve for $x$.',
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
      if (Math.abs(v - slipNoRoot) <= 0.05) return { ok: false, msg: `The particle view shows ${w.ionized} of ${w.units} molecules ionized; pH ${fmt(slipNoRoot, 2)} would mean almost none.` };
      if (Math.abs(v - slipFull) <= 0.05) return { ok: false, msg: `The particle view shows ${w.whole} of ${w.units} molecules still whole; pH ${fmt(slipFull, 2)} would require every molecule to ionize.` };
      if (Math.abs(v - ref.pH) <= 0.03) return { ok: false, msg: `That is the pH of the ${concText(ACETIC.c)} flask; this flask holds ${concText(HARD.c)}.` };
      return { ok: false, msg: `The particle view shows ${w.ionized} of ${w.units} molecules ionized, which does not match pH ${fmt(v, 2)}.` };
    },
    get reward() {
      const s = flaskSol({ solute: HARD });
      return {
        log: 'The constant gave the pH of a concentration no flask showed.',
        title: 'A New Concentration',
        body: `Only about 1 percent of the acid ionizes, so $[\\ce{H3O+}]$ is $${sciTex(s.h, 2)}\\text{ M}$ and the pH is ${fmt(s.pH, 2)}.`,
        math: {
          find: 'pH of 0.15 M acetic acid ($K_a = 1.8 \\times 10^{-5}$)',
          steps: [
            { tex: '\\begin{array}{r|ccc} & \\ce{CH3COOH} & \\ce{H3O+} & \\ce{CH3COO-} \\\\ \\hline \\text{I} & 0.15 & 0 & 0 \\\\ \\text{C} & -x & +x & +x \\\\ \\text{E} & 0.15 - x & x & x \\end{array}', say: 'The ICE table: the acid starts at 0.15 M with no ions, and $x$ per liter ionizes.' },
            { tex: 'K_a = \\frac{x \\cdot x}{0.15 - x} \\approx \\hl{\\frac{x^2}{0.15}}', say: 'Put the equilibrium row into $K_a$. So little acid ionizes that $0.15 - x$ is almost exactly 0.15.' },
            { tex: 'x^2 = (1.8 \\times 10^{-5})(0.15) = \\hl{2.7 \\times 10^{-6}}', say: 'Multiply $K_a$ by the starting concentration 0.15 M.' },
            { tex: 'x = \\sqrt{2.7 \\times 10^{-6}} = \\hl{1.64 \\times 10^{-3}\\text{ M}}', say: 'Take the square root to get $[\\ce{H3O+}]$ (about 1.1% of 0.15 M, so the approximation holds).' },
            { tex: '\\text{pH} = -\\log(1.64 \\times 10^{-3}) = \\hl{2.79}', say: 'Convert $[\\ce{H3O+}]$ to pH (the exact solver gives 2.79 too).' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-dilute',
    title: 'Diluting the Acid',
    choice: { slot: 'ans', options: ['larger', 'smaller', 'same'] },
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Diluting a Weak Acid',
          body: 'Adding water lowers the concentration of acetic acid, yet $K_a$ stays the same. Press Dilute twice and see whether a larger or smaller share of the molecules ionizes.'
        }
      ],
      body: 'Adding water lowers concentration, yet $K_a$ stays the same. Dilute the flask twice and watch what happens to the percent ionized.'
    },
    prompt: 'What happens to the percent of acetic acid ionized as you dilute it?',
    widget,
    table: (() => {
      // The percent ionized is the one reading this stage needs, so the flask prints it and no meter is laid out.
      const f = flaskAt('f1', 56, 3, { solute: ACETIC_C[0], label: NAMES.acetic, w: 106, window: 40, dilute: 2, showPct: true, meter: false });
      return phTable({
        pieces: [
          note('larger', S6_CARDS.larger, { x: 26, y: 12 }),
          note('smaller', S6_CARDS.smaller, { x: 74, y: 12 }),
          note('same', S6_CARDS.same, { x: 26, y: 32 })
        ],
        fixtures: [f.fixture],
        zones: { slots: [{ id: 'ans', label: 'Answer', at: { x: 74, y: 32 }, size: { w: 34, h: 14 } }] }
      }, { w: 135, h: 75 });
    })(),
    hints: [
      'Press Dilute and watch the percent ionized printed on the flask.',
      'Compare the percent ionized at 0.10 M with the percent after each press of Dilute.',
      'Check whether the percent went up or down each time water was added.'
    ],
    check(state) {
      const n = Math.round(dialValue(state.table, 'f1', 'steps'));
      if (n < 2) return { ok: false, notYet: true, msg: 'Press Dilute twice and compare the percent ionized.' };
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Place an answer card in the slot.' };
      if (card.id === 'larger') return { ok: true };
      const pNow = flaskSol({ solute: { ...ACETIC_C[0], c: ACETIC_C[0].c * Math.pow(0.1, n) } }).percent;
      const p0 = flaskSol({ solute: ACETIC_C[0] }).percent;
      return { ok: false, msg: `The flask read ${fmt(p0, 1)}% ionized at 0.10 M and reads ${fmt(pNow, 1)}% after ${n} dilutions.` };
    },
    get reward() {
      const p = ACETIC_C.map(s => fmt(flaskSol({ solute: s }).percent, 1));
      return {
        log: 'A higher percent of the acid ionized in the more dilute flasks.',
        title: 'Dilution',
        body: `Diluting raised the percent ionized from ${p[0]} to ${p[1]} to ${p[2]} percent: there is less acid in the flask, but a larger share of it ionizes.`,
        math: {
          find: 'why diluting acetic acid raises the percent ionized',
          steps: [
            { tex: 'Q = \\frac{[\\ce{H3O+}][\\ce{CH3COO-}]}{[\\ce{CH3COOH}]} = K_a', say: 'Before the water is added, the flask is at equilibrium: $Q$, the same ratio worked out from the concentrations right now, equals $K_a$.' },
            { tex: 'Q = \\frac{\\frac{1}{10}[\\ce{H3O+}] \\cdot \\frac{1}{10}[\\ce{CH3COO-}]}{\\frac{1}{10}[\\ce{CH3COOH}]} = \\hl{\\frac{K_a}{10}}', say: 'Adding water until the volume is ten times larger makes every concentration a tenth. Two tenths multiply on top and only one divides below.' },
            { tex: '\\hl{Q < K_a \\;\\Rightarrow\\; \\ce{CH3COOH + H2O -> H3O+ + CH3COO-}}', say: 'Right after diluting, the current ratio $Q$ is smaller than $K_a$, so more molecules ionize until the ratio climbs back to $K_a$.' },
            { tex: '\\%\\text{ ionized} = \\frac{[\\ce{H3O+}]}{c} \\times 100\\% \\approx \\hl{\\sqrt{\\frac{K_a}{c}} \\times 100\\%}', say: 'With $[\\ce{H3O+}] \\approx \\sqrt{K_a c}$ from the last stage, the starting concentration $c$ ends up under the square root, below the line.' },
            { tex: '0.10\\text{ M} \\rightarrow \\hl{1.3\\%},\\quad 0.010\\text{ M} \\rightarrow \\hl{4.2\\%},\\quad 0.0010\\text{ M} \\rightarrow \\hl{12.5\\%}', say: 'Each tenfold dilution raises the share about $\\sqrt{10} \\approx 3$ times. At 0.0010 M so much ionizes that the shortcut is off and the full calculation gives 12.5%.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-kb',
    title: 'The Base Constant',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Weak Bases at Equilibrium',
          body: 'Weak bases (bases that only partly react with water) reach equilibrium too: $\\ce{NH3 + H2O <=> NH4+ + OH-}$, where $\\ce{NH4+}$ is ammonium.'
        },
        {
          title: 'Finding the Constant',
          body: 'Leave pure liquid water out and test arrangements across all three ammonia flasks to find the constant for a weak base.'
        }
      ],
      body: 'Ammonia reacts with water: $\\ce{NH3 + H2O <=> NH4+ + OH-}$. Find which ratio of products to reactant stays constant.'
    },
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
        body: `This ratio stayed at $${sciTex(BASES.nh3.Kb, 2)}$ in all three flasks. It is the equilibrium constant $K$ for a base taking a proton from water, called $K_b$.`,
        math: {
          find: 'where the steady ratio for ammonia comes from',
          key: [['K_b', 'the base ionization constant: $K$ for a base taking a proton from water']],
          steps: [
            { tex: '\\ce{NH3 + H2O <=> NH4+ + OH-}', say: 'Ammonia takes a proton from water. This is an equilibrium, so it has a constant $K$.' },
            { tex: 'K_b = \\hl{\\frac{[\\ce{NH4+}][\\ce{OH-}]}{[\\ce{NH3}]}}', say: 'Products over reactants, with water left out as for $K_a$: it is the liquid everything is dissolved in.' },
            { tex: `K_b = \\hl{${sciTex(BASES.nh3.Kb, 2)}}`, say: 'The same number in every flask, and small, so only a little of the ammonia reacts.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-pairs',
    title: 'Acid and Base Together',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Linking Conjugate Pairs',
          body: 'The steady ratio for a weak base (Stage 7) is called $K_b$. Test how $K_a$ and $K_b$ combine across three conjugate pairs: acetic acid/acetate, ammonium/ammonia, and hydrofluoric acid ($\\ce{HF}$)/fluoride ($\\ce{F-}$).'
        }
      ],
      body: 'Every weak acid has a $K_a$, and its conjugate base has a $K_b$. Find which combination stays the same for all three pairs.'
    },
    prompt: 'Which combination of $K_a$ and $K_b$ is the same for every acid and its conjugate base?',
    widget,
    table: (() => {
      const rig = rigParts('rig', { x: 76, y: 29 }, {
        cols: PAIRS.map(p => ({ values: { Ka: p.Ka, Kb: p.Kb }, title: p.title, lines: [`$K_a = ${sciTex(p.Ka, 2)}$`, `$K_b = ${sciTex(p.Kb, 2)}$`] })), h: 52
      });
      return phTable({
        pieces: [tile('t-Ka', 'Ka', '$K_a$', { x: 60, y: 65 }), tile('t-Kb', 'Kb', '$K_b$', { x: 92, y: 65 })],
        fixtures: [rig.fixture],
        zones: { slots: rig.slots }
      }, { w: 152, h: 74 });
    })(),
    hints: [
      'Look at the $K_a$ and $K_b$ values printed in each column on the expression board.',
      'Compare the three numbers the expression board prints for each pair.',
      'Look for an arrangement where a larger $K_a$ pairs with a smaller $K_b$ to give one constant.'
    ],
    check: state => rigCheck(state, 'pairs'),
    reward: {
      log: '$K_a$ times $K_b$ came to one number for every pair.',
      title: '$K_a$ Times $K_b$',
      body: `$K_a \\times K_b = ${sciTex(KW25, 2)} = K_w$ for every conjugate pair. Because their product is fixed, a larger $K_a$ always means a smaller $K_b$.`,
      math: {
        find: 'why $K_a \\times K_b$ is the same for every pair',
        steps: [
          { tex: 'K_a = \\frac{[\\ce{H3O+}][\\ce{A-}]}{[\\ce{HA}]}', say: '$\\ce{HA}$ stands for any weak acid and $\\ce{A-}$ for its conjugate base.' },
          { tex: 'K_b = \\hl{\\frac{[\\ce{HA}][\\ce{OH-}]}{[\\ce{A-}]}}', say: 'The conjugate base takes a proton from water: $\\ce{A- + H2O <=> HA + OH-}$.' },
          { tex: 'K_a \\times K_b = \\hl{\\frac{[\\ce{H3O+}]\\cancel{[\\ce{A-}]}}{\\cancel{[\\ce{HA}]}} \\times \\frac{\\cancel{[\\ce{HA}]}[\\ce{OH-}]}{\\cancel{[\\ce{A-}]}}}', say: 'Multiply the two. The acid and its base each appear once on top and once below, so they cancel.' },
          { tex: `K_a \\times K_b = [\\ce{H3O+}][\\ce{OH-}] = K_w = \\hl{${sciTex(KW25, 2)}}`, say: 'What is left is water’s own constant, so the product is the same whichever acid you start from.' }
        ]
      }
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
