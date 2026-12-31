/**
 * Unit 8 · Bench 7 — Solubility Equilibria (q7-dissolve)
 *
 * Teeter's settling pond, on the pans kit (`table/kits/pans.js`) with the solubility beaker and the expression form
 * (`table/kits/pans-beaker.js`). Seven stages and ONE click: the belief that the salt with the smaller Ksp is always the less soluble.
 *
 *   1  add a salt until another addition changes nothing -> a limit: saturated; the solid and the water keep exchanging ions
 *   2  write the equilibrium constant for a dissolving   -> Ksp, the solubility product (solid left out, powers from the equation)
 *   3  TYPED: moles of AgCl that dissolve per liter      -> molar solubility (worked case in briefing + reward.math)
 *   4  PREDICT: AgCl or Ag2CrO4 holds more dissolved     -> the wrong model is on the table: "smaller Ksp, less soluble"
 *   5  TEST: read a beaker of each                       -> Ksp ranks solubility only between salts with the same ion ratio
 *   7  BaSO4 with a "Sulfate added" dial                 -> common-ion effect, precipitate
 *   8  three mixtures with Ksp on a plate (no Q gauge)   -> a precipitate forms only when Q is past Ksp
 *
 * Every figure comes from `engine/eqdata.js` (`KSP`, `molarSolubility`, `dissolveState`, `settleMixture`). Ksp values are at 25 °C. Ideal
 * solution: concentrations stand for activities, no ion pairs, the volume does not change. pH and solubility (CED 8.11) is Verdigris's.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { KSP, molarSolubility, dissolveState, solubilityWithCommon } from '../../engine/eqdata.js';
import { pansTable, plaqueFixture, note, pieceIn, dialValue } from '../../table/kits/pans.js';
import { beakerFixture, kspFormFixture, beakerRead, formExpression, formSpecies, sci, ionText, SCOOP } from '../../table/kits/pans-beaker.js';
import { surfaceFixture } from '../../table/kits/pans-surface.js';

import { clipFixture } from '../../table/kits/pans-clips.js';
import { choiceFixture, pickable } from '../../table/kits/pans-choice.js';
import { matterTable } from '../../table/kits/matter.js';
import { boxesFixture } from '../../table/kits/matter-trial.js';
export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bsaturated\b/i, introducedAt: 1 },
  { term: /\bKsp\b|\bsolubility product\b/i, introducedAt: 2 },
  { term: /\bmolar solubility\b/i, introducedAt: 3 },
  { term: /\bcommon.ion\b/i, introducedAt: 7 },
  { term: /\bprecipitate\b/i, introducedAt: 7 }
];

export const BUILDS_ON = ['unit08/q1-both'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit08/q7-dissolve';

/* ------------------------------------------------------------------ the figures, all from the planners */

const ions = key => KSP[key].ions;
const ksp = key => KSP[key].ksp;
const s0 = key => molarSolubility(ksp(key), ions(key));

const GUESS = {
  agcl: '$\\ce{AgCl}$ dissolves more',
  ag2: '$\\ce{Ag2CrO4}$ dissolves more',
  same: 'They dissolve the same amount'
};

// Stage 1, 2 and 3: the salts and how much of each is in its beaker (dissolved or not).
const S1_SALT = 'CaF2';
const S2_SALT = 'Ag2CrO4';
const S3_PICTURE = 'BaSO4';
const S3_ASK = 'AgCl';
const S3_TOL = 0.05;
// Stage 5: both beakers hold the same 1.5e-4 mol/L of salt, and the dots in both are drawn against the larger solubility.
const S5_TOTAL = 1.5e-4;
// Stage 7: BaSO4 with a dial adding 0, 0.05, or 0.10 mol/L sulfate.
const S6_TOTAL = 3 * s0('BaSO4');
const S6_LIST = [0, 0.05, 0.10];
const S6_LABELS = ['none', '0.05 mol/L', '0.10 mol/L'];
// Stage 8: three mixtures of Pb²⁺ and I⁻ after mixing, mol/L.
const S7_MIX = [
  { cat: 5.0e-3, an: 1.0e-3 },
  { cat: 2.0e-3, an: 4.0e-3 },
  { cat: 1.0e-3, an: 3.0e-3 }
];

/** What a stage's beaker reads, from the planner and the stage's own declaration (the check never reads a drawn figure). */
const read = (salt, total, cat0 = 0, an0 = 0) => dissolveState(ksp(salt), ions(salt), total, cat0, an0);

/** A typed figure, read as a decimal with a true minus accepted. */
function typed(table, id) {
  const raw = String(table.entries?.[id] ?? '').trim().replace(/−/g, '-').replace(',', '.');
  return { raw, v: raw === '' ? NaN : Number(raw) };
}

/** Stage 6: 4s³ = 9.8 × 10⁻⁹, so s = 1.35 × 10⁻³ mol/L. */
export const PBI2_S = Math.cbrt(KSP.PbI2.ksp / 4);

/* ------------------------------------------------------------------ the stages */

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-limit',
    title: 'Adding Solid',
    briefing: {
      speaker: 'Vess',
      body: 'Dissolving a solid salt into ions in water is also a reversible reaction. A solution that holds all the dissolved salt it can at that temperature is saturated, so any extra solid stays undissolved.',
      parts: [
        {
          title: 'Dissolving as Equilibrium',
          body: 'Calcium fluoride ($\\ce{CaF2}$) is an ionic salt built of positive and negative ions (charged atoms). When it dissolves, ions leave the solid crystal for the water, and dissolved ions can land back on it.'
        },
        {
          title: 'Reaching Saturation',
          body: 'A solution holding as much dissolved salt as it can at that temperature is saturated. Keep adding $\\ce{CaF2}$ until another addition leaves both ion meters unchanged.'
        }
      ]
    },
    prompt: 'Add solid $\\ce{CaF2}$ until you prove the water is saturated.',
    widget,
    table: pansTable({
      fixtures: [
        beakerFixture('jar', { x: 62, y: 23 }, { salt: S1_SALT, scoops: true, w: 118, title: '$\\ce{CaF2}$ in water' }),
        surfaceFixture('face', { x: 62, y: 63 }, { of: 'jar', w: 118, h: 32 })
      ]
    }, { w: 124, h: 82, recorder: { at: { x: 121.4, y: 80.5 }, size: { w: 4, h: 2.4 } } }),
    hints: [
      'Look at the two ion meters, the beaker floor, and the crystal close-up after each addition.',
      'Watch whether each new addition raises the ion meters or settles on the bottom.',
      'Stop only after an extra addition leaves both ion meters unchanged.'
    ],
    check(state) {
      const r = beakerRead(state.table, 'jar');
      if (r.n === 0) return { ok: false, notYet: true, msg: 'Add solid to the beaker first.' };
      const prev = read(S1_SALT, (r.n - 1) * SCOOP * r.s0);
      if (r.n >= 2 && r.dissolved > 0 && prev.dissolved === r.dissolved) return { ok: true };
      return { ok: false, msg: `That solid addition still dissolved ([${ionText(r.S.cation)}] rose from ${sci(prev.cat)} to ${sci(r.cat)} mol/L). Keep adding until extra solid sits on the bottom without raising the meters.` };
    },
    reward: {
      log: 'The meters stopped rising once solid stayed on the floor.',
      title: 'Saturated',
      body: 'Once solid stayed on the bottom, ions landed as fast as they left, so the meters stopped rising. A saturated solution is at equilibrium between solid and ions.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-expression',
    title: 'Writing the Expression',
    briefing: {
      speaker: 'Vess',
      body: 'Because a saturated solution is at equilibrium, it has an equilibrium constant called the solubility product, $K_{sp}$. Remember from Bench 2 that pure solids are left out of $K$.',
      parts: [
        {
          title: 'The Solubility Product',
          body: 'Stage 1 showed solid and dissolved ions reach equilibrium. That equilibrium has its own constant called the solubility product, $K_{sp}$ ("product" because the ion concentrations are multiplied).'
        },
        {
          title: 'Solids Stay Out',
          body: 'In Bench 2 Stage 5, pure solids (s) were left out of equilibrium expressions. Set each exponent to match the equation for silver chromate, $\\ce{Ag2CrO4(s)}$ (an exponent of 0 equals 1, leaving a term out).'
        }
      ]
    },
    prompt: 'Build the $K_{sp}$ expression for dissolving $\\ce{Ag2CrO4(s)}$.',
    widget,
    table: pansTable({
      fixtures: [
        beakerFixture('jar', { x: 66, y: 21 }, { salt: S2_SALT, total: 2.5 * s0(S2_SALT), w: 124, title: '$\\ce{Ag2CrO4}$ in water' }),
        kspFormFixture('form', { x: 66, y: 65 }, { salt: S2_SALT, w: 124 })
      ]
    }, { w: 132, h: 90, recorder: { at: { x: 130, y: 87.5 }, size: { w: 3.4, h: 3.4 } } }),
    hints: [
      'Look at the dissolving equation on the beaker and which substances have ion meters.',
      'Check each ion\'s coefficient in the equation and notice the solid has no meter.',
      'Raise each dissolved ion to its coefficient, and leave the solid out with exponent 0.'
    ],
    check(state) {
      const e = formExpression(state.table, 'form');
      const [cat, an, solid] = e.parts;
      if (solid.set > 0) return { ok: false, msg: `Pure solids like ${solid.text} are left out of $K_{sp}$, so set its exponent to 0.` };
      for (const p of [cat, an]) {
        if (p.set !== p.power) return { ok: false, msg: `Check the coefficient in front of ${p.text} in the dissolving equation; the exponent currently reads ${p.set}.` };
      }
      return { ok: true };
    },
    reward: {
      log: 'Each ion took the power of its coefficient; the solid was left out.',
      title: 'The Solubility Product',
      body: 'Each dissolved ion is raised to its equation coefficient, and the pure solid is left out just like in any $K$, giving $K_{sp} = [\\ce{Ag+}]^2[\\ce{CrO4^{2-}}]$.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-typed',
    title: 'How Much Dissolves',
    briefing: {
      speaker: 'Vess',
      body: 'Molar solubility ($s$) is the moles of salt that dissolve in $1\\text{ L}$, giving $K_{sp} = s^2$ for a $1:1$ salt. Type scientific notation like `1.3e-5` in the box.',
      parts: [
        {
          title: 'From ICE Table to $s$',
          body: 'Molar solubility ($s$) is how many moles of solid dissolve in $1\\text{ L}$ of water. For a $1:1$ salt (one positive ion per negative ion), dissolving $s\\text{ mol/L}$ gives $s\\text{ mol/L}$ of each ion, so $K_{sp} = s^2$.'
        },
        {
          title: 'Typing Tiny Numbers',
          body: 'Study the worked example for $\\ce{AgBr}$, then use the calculator to find $s$ for $\\ce{AgCl}$. Type scientific notation using `e`, such as `7.3e-7` for $7.3 \\times 10^{-7}$.'
        }
      ],
      worked: {
        find: 'the molar solubility $s$ of $\\ce{AgBr}$ ($K_{sp} = 5.4 \\times 10^{-13}$)',
        key: [['s', 'molar solubility, in mol/L']],
        steps: [
          { tex: '\\ce{AgBr(s) <=> Ag+ + Br-}', say: 'Each mole of $\\ce{AgBr}$ that dissolves produces one mole of each ion.' },
          { tex: 'K_{sp} = [\\ce{Ag+}][\\ce{Br-}] = (\\hl{s})(\\hl{s}) = \\hl{s^2}', say: 'Put both ion concentrations equal to $s$.' },
          { tex: 's = \\sqrt{\\hl{5.4 \\times 10^{-13}}} \\approx \\hl{7.3 \\times 10^{-7}\\text{ mol/L}}', say: 'Take the square root of $K_{sp}$ on the calculator.' }
        ]
      }
    },
    prompt: 'What is the molar solubility of $\\ce{AgCl}$ (in mol/L)?',
    entry: { id: 's', label: '$\\ce{AgCl}$ dissolved', unit: 'mol/L' },
    widget,
    table: pansTable({
      fixtures: [
        plaqueFixture('ksp', '$K_{sp}$ at 25 °C', { x: 42, y: 24 }, ['$\\ce{AgCl(s) <=> Ag+ + Cl-}$', `$K_{sp} = ${sci(ksp(S3_ASK))}$`], { w: 72, h: 38 })
      ]
    }, { w: 84, h: 48 }),
    hints: [
      'Read the dissolving equation $\\ce{AgCl(s) <=> Ag+ + Cl-}$ and $K_{sp}$ on the plate.',
      'Each mole of $\\ce{AgCl}$ gives one $\\ce{Ag+}$ and one $\\ce{Cl-}$, so $K_{sp} = s^2$.',
      'Take the square root of $K_{sp}$ to find the molar solubility $s$.'
    ],
    check(state) {
      const { raw, v } = typed(state.table, 's');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the molar solubility in mol/L.' };
      const want = s0(S3_ASK);
      if (Math.abs(v - want) <= S3_TOL * want) return { ok: true };
      if (Math.abs(v - ksp(S3_ASK)) <= 0.15 * ksp(S3_ASK)) return { ok: false, msg: `${raw} is $K_{sp}$ itself, not the molar solubility $s$, because $K_{sp} = s^2$.` };
      return { ok: false, msg: `${raw} mol/L is too ${v > want ? 'high' : 'low'} for $K_{sp} = ${sci(ksp(S3_ASK))}$; remember $K_{sp} = s^2$.` };
    },
    reward: {
      log: 'About $1.3 \\times 10^{-5}\\text{ mol/L}$ of $\\ce{AgCl}$ dissolves.',
      title: 'Molar Solubility',
      body: 'Each $\\ce{AgCl}$ splits into one $\\ce{Ag+}$ and one $\\ce{Cl-}$, so $K_{sp} = s^2$ and $s = 1.3 \\times 10^{-5}\\text{ mol/L}$.',
      math: {
        find: 'the molar solubility $s$ of $\\ce{AgCl}$ ($K_{sp} = 1.8 \\times 10^{-10}$)',
        key: [['s', 'molar solubility, in mol/L']],
        steps: [
          { tex: 'K_{sp} = [\\ce{Ag+}][\\ce{Cl-}] = s^2', say: 'If $s\\text{ mol/L}$ of $\\ce{AgCl}$ dissolves, it produces $s\\text{ mol/L}$ of $\\ce{Ag+}$ and $s\\text{ mol/L}$ of $\\ce{Cl-}$.' },
          { tex: 's = \\sqrt{\\hl{1.8 \\times 10^{-10}}}', say: 'Take the square root of both sides.' },
          { tex: 's \\approx \\hl{1.3 \\times 10^{-5}\\text{ mol/L}}', say: 'Round to two significant figures.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-predict',
    title: 'Which Dissolves More',
    choice: { slot: 'guess', options: ['agcl', 'ag2', 'same'] },
    predict: true,
    briefing: {
      speaker: 'Vess',
      body: '$\\ce{AgCl}$ splits into 2 ions ($K_{sp} = s^2$), whereas $\\ce{Ag2CrO4}$ splits into 3 ions ($K_{sp} = (2s)^2(s) = 4s^3$). Compare their formulas and $K_{sp}$ values before making your prediction.',
      parts: [
        {
          title: 'Two Different Ion Ratios',
          body: 'In Stage 3, $\\ce{AgCl}$ split into two ions ($1\\,\\ce{Ag^+} + 1\\,\\ce{Cl^-}$), so $K_{sp} = s^2$. In Stage 2, $\\ce{Ag2CrO4}$ split into three ions ($2\\,\\ce{Ag^+} + 1\\,\\ce{CrO4^{2-}}$).'
        },
        {
          title: 'Why the Formula Matters',
          body: 'When $s\\text{ mol/L}$ of $\\ce{Ag2CrO4}$ dissolves, it makes $2s$ of $\\ce{Ag+}$ and $s$ of $\\ce{CrO4^{2-}}$, so $K_{sp} = (2s)^2(s) = (4s^2)(s) = 4s^3$. Predict which salt dissolves more.'
        }
      ]
    },
    prompt: 'Predict: Which salt dissolves more per liter of water: $\\ce{AgCl}$ or $\\ce{Ag2CrO4}$?',
    widget,
    table: pansTable({
      pieces: [
        note('agcl', GUESS.agcl, { x: 24, y: 12 }),
        note('ag2', GUESS.ag2, { x: 71, y: 12 }),
        note('same', GUESS.same, { x: 118, y: 12 })
      ],
      fixtures: [
        clipFixture('clip', { x: 78, y: 48 }, 'dissolve', { title: 'A solid in water', w: 42, h: 38 }),
        plaqueFixture('ksp', '$K_{sp}$ at 25 °C', { x: 28, y: 48 }, [`$\\ce{AgCl}$   ${sci(ksp('AgCl'))}`, `$\\ce{Ag2CrO4}$   ${sci(ksp('Ag2CrO4'))}`], { w: 50, h: 30 })
      ],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 120, y: 48 }, size: { w: 38, h: 16 } }] }
    }, { w: 142, h: 78 }),
    hints: [
      'Look at both $K_{sp}$ values on the plate and compare their chemical formulas.',
      'Compare how taking a square root ($s^2$) differs from dividing by 4 and taking a cube root ($\\sqrt[3]{\\;}$) for tiny numbers.',
      'Decide whether a larger $K_{sp}$ always means more salt dissolves.'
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
      title: 'Prediction',
      body: 'Next, we measure a beaker of each salt to test your prediction.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const t = S5_TOTAL;
    const ref = s0('Ag2CrO4');
    return {
      id: 's5-compare',
      title: 'Two Beakers',
      briefing: {
        speaker: 'Vess',
        body: 'Each beaker prints its individual ion concentrations and its "Dissolved salt" line (the molar solubility, $s$). Compare "Dissolved salt" on both beakers to test your prediction.'
      },
      get prompt() {
        const g = recall(QUEST_KEY);
        return g && GUESS[g] ? `You predicted "${GUESS[g]}". Which salt has more dissolved in its beaker?` : 'Which salt has more dissolved in its beaker?';
      },
      widget,
      table: pansTable({
        fixtures: [
          pickable(beakerFixture('agcl', { x: 36, y: 26 }, { salt: 'AgCl', total: t, ref, showDissolved: true, w: 68, title: '$\\ce{AgCl}$ in water' }), 1),
          pickable(beakerFixture('ag2', { x: 106, y: 26 }, { salt: 'Ag2CrO4', total: t, ref, showDissolved: true, w: 68, title: '$\\ce{Ag2CrO4}$ in water' }), 2),
          choiceFixture('pick', 'Holds more dissolved', { x: 71, y: 66 }, { same: 3, options: ['AgCl', 'Ag₂CrO₄', 'The same', ' '], start: 4, w: 76 })
        ]
      }, { w: 142, h: 78 }),
      hints: [
        'Look at the "Dissolved salt" line on both beakers.',
        'Compare the "Dissolved salt" reading (in mol/L) on both beakers.',
        'Read the "Dissolved salt" line itself, not an individual ion concentration.'
      ],
      check(state) {
        const v = dialValue(state.table, 'pick');
        if (v === 4) return { ok: false, notYet: true, msg: 'Tap a beaker to choose it.' };
        if (v === 2) return { ok: true };
        const a = read('AgCl', t); const b = read('Ag2CrO4', t);
        return { ok: false, msg: `The beakers show ${sci(b.dissolved)} mol/L of $\\ce{Ag2CrO4}$ dissolved versus ${sci(a.dissolved)} mol/L of $\\ce{AgCl}$.` };
      },
      get reward() {
        const g = recall(QUEST_KEY);
        const verdict = !g || !GUESS[g] ? '' : g === 'ag2' ? 'Your prediction matched. ' : 'Your prediction did not match. ';
        return {
          log: '$\\ce{Ag2CrO4}$ held more dissolved than $\\ce{AgCl}$.',
          title: '$K_{sp}$ Does Not Rank Alone',
          body: `${verdict}$\\ce{Ag2CrO4}$ has a smaller $K_{sp}$ yet dissolves more because of its $4s^3$ formula. $K_{sp}$ ranks solubility only for the same ion ratio (both 1:1 or both 2:1).`,
          math: {
            find: 'the molar solubility $s$ of $\\ce{AgCl}$ vs. $\\ce{Ag2CrO4}$',
            key: [['s', 'molar solubility, in mol/L']],
            steps: [
              { tex: '\\ce{AgCl}: \\quad s = \\sqrt{1.8 \\times 10^{-10}} \\approx 1.3 \\times 10^{-5}\\text{ mol/L}', say: '$\\ce{AgCl}$ is a $1:1$ salt, so take the square root of $K_{sp}$.' },
              { tex: '\\ce{Ag2CrO4}: \\quad \\hl{4s^3} = 1.1 \\times 10^{-12} \\;\\Rightarrow\\; s^3 = \\hl{2.75 \\times 10^{-13}}', say: '$\\ce{Ag2CrO4}$ is a $2:1$ salt, so divide $K_{sp}$ by 4 first.' },
              { tex: 's = \\sqrt[3]{\\hl{2.75 \\times 10^{-13}}} \\approx \\hl{6.5 \\times 10^{-5}\\text{ mol/L}}', say: 'Take the cube root: $\\ce{Ag2CrO4}$ dissolves about five times more than $\\ce{AgCl}$.' }
            ]
          }
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-number',
    title: 'One Ion and Two',
    briefing: {
      speaker: 'Vess',
      body: 'Lead(II) iodide gives one $\\ce{Pb^2+}$ ion and two $\\ce{I-}$ ions for every formula unit that dissolves. That changes how its solubility comes out of $K_{sp}$.',
      parts: [
        { title: 'Counting the Ions', body: 'If $s$ moles of $\\ce{PbI2}$ dissolve in a liter, the water gains $s$ moles of $\\ce{Pb^2+}$ but $2s$ moles of $\\ce{I-}$. The picture shows this for three formula units.' },
        { title: 'Into the Expression', body: 'Put both concentrations into $K_{sp} = [\\ce{Pb^2+}][\\ce{I-}]^2$. The whole of $2s$ is squared, not only the $s$.' }
      ],
      worked: {
        find: 'the molar solubility of $\\ce{CaF2}$, with $K_{sp} = 3.9 \\times 10^{-11}$',
        key: [['s', 'molar solubility, in mol/L']],
        steps: [
          { tex: 'K_{sp} = [\\ce{Ca^2+}][\\ce{F-}]^2 = (\\hl{s})(\\hl{2s})^2 = \\hl{4s^3}', say: 'One calcium ion and two fluoride ions form for each unit that dissolves.' },
          { tex: 's^3 = \\frac{\\hl{3.9 \\times 10^{-11}}}{\\hl{4}} = \\hl{9.75 \\times 10^{-12}}', say: 'Divide by 4.' },
          { tex: 's = \\sqrt[3]{\\hl{9.75 \\times 10^{-12}}} = \\hl{2.1 \\times 10^{-4}\\text{ mol/L}}', say: 'Take the cube root.' }
        ]
      }
    },
    prompt: 'What is the molar solubility of $\\ce{PbI2}$, in mol/L?',
    widget,
    entry: { id: 's', label: 'Molar solubility', unit: 'mol/L' },
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 132, h: 66 }, recorder: { at: { x: 129, y: 2.4 }, size: { w: 5, h: 3.4 } },
      fixtures: [
        boxesFixture('look', { x: 66, y: 22 }, [{ name: 'Three units, solid', parts: [['PbI2', 3, 's']] }, { name: 'The same three, dissolved', parts: [['Pb^2+', 3, 'aq'], ['I^-', 6, 'aq']] }], { w: 126, h: 40, title: '' }),
        plaqueFixture('eq', 'Lead(II) iodide', { x: 66, y: 54 }, ['$\\ce{PbI2(s) <=> Pb^2+(aq) + 2 I-(aq)}$', '$K_{sp} = 9.8 \\times 10^{-9}$'], { w: 80, h: 18 })
      ],
      zones: {}
    }),
    hints: [
      'Count how many of each ion form when one unit dissolves.',
      'Write both ion concentrations using $s$, then put them into $K_{sp}$.',
      'Once $K_{sp}$ is written with $s$ alone, solve for $s$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 's');
      if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the solubility in mol/L.' };
      if (Math.abs(v - PBI2_S) <= 0.00006) return { ok: true };
      return { ok: false, msg: `If ${sci(v)} mol/L dissolved, $\\ce{Pb^2+}$ would be ${sci(v)} mol/L and $\\ce{I-}$ would be ${sci(2 * v)} mol/L, so $[\\ce{Pb^2+}][\\ce{I-}]^2$ would be ${sci(4 * v ** 3)}.` };
    },
    reward: {
      log: '$1.3 \\times 10^{-3}$ mol of $\\ce{PbI2}$ dissolves in each liter.',
      title: 'Two Ions, Squared',
      body: 'Each unit gave one $\\ce{Pb^2+}$ and two $\\ce{I-}$, so $K_{sp} = 4s^3$. That makes $s$ about $1.3 \\times 10^{-3}\\text{ mol/L}$.',
      math: {
        find: 'the molar solubility $s$ of $\\ce{PbI2}$',
        key: [['s', 'molar solubility, in mol/L']],
        steps: [
          { tex: 'K_{sp} = (\\hl{s})(\\hl{2s})^2 = \\hl{4s^3}', say: 'One lead ion and two iodide ions form for each unit.' },
          { tex: 's^3 = \\frac{\\hl{9.8 \\times 10^{-9}}}{\\hl{4}} = \\hl{2.45 \\times 10^{-9}}', say: 'Divide $K_{sp}$ by 4.' },
          { tex: 's = \\sqrt[3]{\\hl{2.45 \\times 10^{-9}}} = \\hl{1.3 \\times 10^{-3}\\text{ mol/L}}', say: 'Take the cube root.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's6-common',
    title: 'A Common Ion',
    choice: { slot: 'ans', options: ['more', 'solid', 'same'] },
    briefing: {
      speaker: 'Vess',
      body: 'Sodium sulfate ($\\ce{Na2SO4}$) dissolves completely to release $\\ce{Na+}$ and $\\ce{SO4^{2-}}$ ions, and $\\ce{SO4^{2-}}$ is already part of $\\ce{BaSO4(s) <=> Ba^{2+} + SO4^{2-}}$. Use the dial to test what happens.',
      parts: [
        {
          title: 'Adding a Shared Ion',
          body: 'This beaker holds saturated barium sulfate ($\\ce{BaSO4(s) <=> Ba^{2+} + SO4^{2-}}$). Sodium sulfate ($\\ce{Na2SO4}$) adds extra $\\ce{SO4^{2-}}$ ions (its $\\ce{Na+}$ ions simply stay dissolved).'
        },
        {
          title: 'Testing With the Dial',
          body: 'Think back to Bench 6 when a product was added to a settled reaction. Turn the "Sulfate added" dial and watch both the ion meters and the solid on the bottom.'
        }
      ]
    },
    prompt: 'What happens to dissolved $\\ce{BaSO4}$ when sodium sulfate is added to its saturated solution?',
    widget,
    table: pansTable({
      pieces: [
        note('more', 'More $\\ce{BaSO4}$ dissolves', { x: 114, y: 12 }),
        note('solid', 'Some $\\ce{BaSO4}$ comes out as solid', { x: 114, y: 30 }),
        note('same', 'Nothing changes', { x: 114, y: 48 })
      ],
      fixtures: [
        beakerFixture('b', { x: 43, y: 27 }, {
          salt: 'BaSO4', total: S6_TOTAL, showDissolved: true, w: 78,
          common: { ion: 'anion', list: S6_LIST, label: 'Sulfate added', labels: S6_LABELS },
          title: 'Saturated $\\ce{BaSO4}$'
        }),
        surfaceFixture('face', { x: 43, y: 73 }, { of: 'b', w: 78, h: 38 })
      ],
      zones: { slots: [{ id: 'ans', label: 'What happens', at: { x: 114, y: 68 }, size: { w: 46, h: 14 } }] }
    }, { w: 142, h: 94 }),
    hints: [
      'Look at the $\\ce{Ba^{2+}}$ meter, "Dissolved salt", the solid on the bottom, and the close-up as sulfate is added.',
      'Compare "Dissolved salt" and the solid layer before and after turning the "Sulfate added" dial.',
      'See whether adding sulfate dissolves more $\\ce{BaSO4}$ or forces ions back onto the solid crystal.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      const cVal = dialValue(state.table, 'b', 'c');
      if (cVal === 1) return { ok: false, msg: 'Turn the "Sulfate added" dial first to add sodium sulfate.' };
      if (card.id === 'solid') return { ok: true };
      const r = beakerRead(state.table, 'b');
      return { ok: false, msg: `With ${S6_LABELS[cVal - 1]} sulfate added, dissolved $\\ce{BaSO4}$ dropped to ${sci(r.dissolved)} mol/L and more solid settled on the bottom.` };
    },
    reward: {
      log: 'Added sulfate drove $\\ce{BaSO4}$ out of solution as a solid.',
      title: 'Common-Ion Effect',
      body: 'Extra sulfate raised $Q$ above $K_{sp}$, so $\\ce{BaSO4}$ formed solid (a precipitate) until $Q$ returned to $K_{sp}$. That drop in solubility is the common-ion effect.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const jar = (i, x) => beakerFixture(`m${i + 1}`, { x, y: 19 }, {
      salt: 'PbI2', total: 0, cat0: S7_MIX[i].cat, an0: S7_MIX[i].an, gauge: false, tallies: false, compact: true, w: 44, title: `Mix ${i + 1}`
    });
    const Q = i => read('PbI2', 0, S7_MIX[i].cat, S7_MIX[i].an).Q;
    return {
      id: 's7-mix',
      title: 'Mixing Two Solutions',
      briefing: {
        speaker: 'Vess',
        body: 'In Stage 7, extra sulfate raised $Q$ above $K_{sp}$ and formed a precipitate. Use the same $Q$-against-$K_{sp}$ test with the calculator to find which $\\ce{PbI2}$ mixture forms a precipitate.',
        parts: [
          {
            title: 'From Common Ion to $Q$',
            see: 'common-ion-shift',
            body: 'In Stage 7, adding sulfate pushed the ion product $Q$ above $K_{sp}$, so solid precipitated until $Q$ returned to $K_{sp}$. Whenever $Q > K_{sp}$, a precipitate forms.'
          },
          {
            title: 'Checking Three Mixtures',
            body: 'Study the worked example for $\\ce{CaF2}$, then calculate $Q = [\\ce{Pb^{2+}}][\\ce{I-}]^2$ for each lead(II) iodide ($\\ce{PbI2}$) mixture against $K_{sp} = 9.8 \\times 10^{-9}$.'
          }
        ],
        worked: {
          find: 'whether $\\ce{CaF2}$ ($K_{sp} = 3.9 \\times 10^{-11}$) precipitates from $2.0 \\times 10^{-4}\\text{ mol/L }\\ce{Ca^{2+}}$ and $1.0 \\times 10^{-3}\\text{ mol/L }\\ce{F-}$',
          key: [['Q', 'ion product right after mixing']],
          steps: [
            { tex: 'Q = [\\ce{Ca^{2+}}][\\ce{F-}]^2 = (2.0 \\times 10^{-4})(1.0 \\times 10^{-3})^2', say: 'Square $[\\ce{F-}]$ because each $\\ce{CaF2}$ has two fluoride ions.' },
            { tex: 'Q = (2.0 \\times 10^{-4})(\\hl{1.0 \\times 10^{-6}}) = \\hl{2.0 \\times 10^{-10}}', say: 'Multiply the front digits and add the powers of ten.' },
            { tex: '\\hl{2.0 \\times 10^{-10}} > 3.9 \\times 10^{-11}', say: '$Q$ is greater than $K_{sp}$, so solid $\\ce{CaF2}$ precipitates.' }
          ]
        }
      },
      prompt: 'Which mixture forms a solid (precipitate) when checked with the calculator?',
      widget,
      table: pansTable({
        fixtures: [
          pickable(jar(0, 24), 1), pickable(jar(1, 71), 2), pickable(jar(2, 118), 3),
          plaqueFixture('ksp', '$K_{sp}$ at 25 °C', { x: 71, y: 47 }, [`$\\ce{PbI2}$   ${sci(ksp('PbI2'))}`, '$Q = [\\ce{Pb^{2+}}][\\ce{I-}]^2$'], { w: 72, h: 18 }),
          choiceFixture('pick', 'Forms a precipitate', { x: 71, y: 67 }, { options: ['Mix 1', 'Mix 2', 'Mix 3', ' '], start: 4, w: 72 })
        ]
      }, { w: 142, h: 78 }),
      hints: [
        'Look at the $[\\ce{Pb^{2+}}]$ and $[\\ce{I-}]$ readings on each beaker alongside $K_{sp}$ on the plate.',
        'Use $Q = [\\ce{Pb^{2+}}][\\ce{I-}]^2$ with the two ion concentrations on each beaker.',
        'A precipitate forms only when $Q$ is greater than $K_{sp}$.'
      ],
      check(state) {
        const v = dialValue(state.table, 'pick');
        if (v === 4) return { ok: false, notYet: true, msg: 'Tap a beaker to choose it.' };
        if (v === 2) return { ok: true };
        return { ok: false, msg: `Mix ${v} has Q = ${sci(Q(v - 1))}, which is below $K_{sp}$ = ${sci(ksp('PbI2'))}, so no solid forms.` };
      },
      reward: {
        log: 'Only the mixture with $Q$ past $K_{sp}$ formed a precipitate.',
        title: '$Q$ Against $K_{sp}$',
        body: 'Only Mix 2 has $Q$ above $K_{sp}$, so only Mix 2 forms a precipitate.',
        math: {
          find: '$Q$ for each mixture compared to $K_{sp} = 9.8 \\times 10^{-9}$',
          key: [['Q', '$[\\ce{Pb^{2+}}][\\ce{I-}]^2$ right after mixing']],
          steps: [
            { tex: 'Q_1 = (5.0 \\times 10^{-3})(1.0 \\times 10^{-3})^2 = 5.0 \\times 10^{-9}', say: 'Below $9.8 \\times 10^{-9}$, so no precipitate forms.' },
            { tex: 'Q_2 = (\\hl{2.0 \\times 10^{-3}})(\\hl{4.0 \\times 10^{-3}})^2 = \\hl{3.2 \\times 10^{-8}}', say: 'Above $9.8 \\times 10^{-9}$, so $\\ce{PbI2}$ precipitates.' },
            { tex: 'Q_3 = (\\hl{1.0 \\times 10^{-3}})(\\hl{3.0 \\times 10^{-3}})^2 = \\hl{9.0 \\times 10^{-9}}', say: 'Slightly below $9.8 \\times 10^{-9}$, so no precipitate forms.' }
          ]
        }
      }
    };
  })()
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'Solubility Equilibria',
  body: 'A saturated solution is an equilibrium between a solid and its ions, so it has a $K_{sp}$. Solubility depends on the ion ratio and any common ion.'
};

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const runs = (fid, n) => Array.from({ length: n }, () => ({ run: fid }));

export const SOLUTIONS = [
  runs('jar', 5),
  [dial('form', 'e1', 2), dial('form', 'e3', 0)],
  [{ type: { entry: 's', value: '1.3e-5' } }],
  [put('ag2', 'slot:guess')],
  [dial('pick', 'value', 2)],
  [{ type: { entry: 's', value: '0.00135' } }],
  [dial('b', 'c', 3), put('solid', 'slot:ans')],
  [dial('pick', 'value', 2)]
];

export const MISSES = [
  runs('jar', 2),
  [dial('form', 'e1', 2)],
  [{ type: { entry: 's', value: '1.8e-10' } }],
  [],
  [dial('pick', 'value', 1)],
  [{ type: { entry: 's', value: '0.0021' } }],
  [dial('b', 'c', 3), put('more', 'slot:ans')],
  [dial('pick', 'value', 1)]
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

/** For the checks in `tools/lib/teeter-q7-checks.mjs`. */
export const CHECKS = { S1_SALT, S2_SALT, S3_PICTURE, S3_ASK, S3_TOL, S5_TOTAL, S6_TOTAL, S7_MIX, read, typed, formSpecies, solubilityWithCommon };
