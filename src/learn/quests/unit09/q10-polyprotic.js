/**
 * Unit 9 · Bench 10 — More Than One Proton (q10-polyprotic), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, VER-1).
 *
 * Acids that give protons in steps, and pH problems solved by adding up mass and charge. Eight stages:
 *   1  TYPED: carbonate in a carbonic acid solution                        -> it equals the second Ka
 *   2  which form of phosphate is most common at three pH values?
 *   3  TYPED: the pH of the salt in the middle
 *   4  TYPED: the pH after two forms are poured together                   -> react first, then the ratio
 *   5  TYPED: a weak acid's concentration from a curve that holds two acids
 *   6  three salts of a weak base and a weak acid: acidic, neutral or basic?
 *   7  the numbers in a charge balance and in a carbon balance
 *   8  SEALED, TYPED: the pH of 1.0e-8 M strong acid
 *
 * Every number is `engine/phdata-forms.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { phTable, tag } from '../../table/kits/ph.js';
import { stmt } from '../../table/kits/heat.js';
import { pfcarbFixture, pfphosFixture, pftitrFixture, pfsaltsFixture, pfsheetFixture, pftraceFixture, sheetNow } from '../../table/kits/ph-forms.js';
import { CARBONIC, PHOSPHORIC, CO3_FIZZ, H_FIZZ, PH_MIDDLE, PKA_C, PKA_P, FORMS_P, shares, PH_MIX, AFTER_MIX, BOTH, V_STRONG, V_BOTH, SALTS, PH_TRACE } from '../../engine/phdata-forms.js';
import { typedCheck, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bpolyprotic\b/i, introducedAt: 1 }
];

export const BUILDS_ON = ['unit09/q7-buffer', 'unit09/q6-titrate'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const STRIP = { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } };
const typedTable = fixture => phTable({ fixtures: [fixture] }, { ...TYPED_BOUNDS, recorder: STRIP });
const slotOf = (state, id) => { const z = Object.values(state.table.pieces).find(p => p.id === id)?.zone; return String(z).startsWith('slot:') ? z.slice(5) : null; };

const ASK_PH = [1.0, 5.0, 10.0];
/** The form there is most of at a pH, as its place in the row of four. */
const mostAt = pH => { const s = shares(PHOSPHORIC.Ka, pH); return s.indexOf(Math.max(...s)); };
const FORM_LABEL = ['$\\ce{H3PO4}$', '$\\ce{H2PO4-}$', '$\\ce{HPO4^2-}$', '$\\ce{PO4^3-}$'];
const SIDES = [['acidic', 'Acidic'], ['neutral', 'Neutral'], ['basic', 'Basic']];
const SALT_LABEL = { f: '$\\ce{NH4F}$', ac: '$\\ce{NH4CH3COO}$', cn: '$\\ce{NH4CN}$' };
const STRIP_WIDE = { at: { x: 144, y: 69.5 }, size: { w: 5, h: 3.4 } };

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-second',
    title: 'Two Protons, Two Constants',
    briefing: {
      speaker: SPEAKER,
      body: 'A polyprotic acid gives its protons away one at a time, and each step has its own $K_a$. In this beaker the first step made nearly all of the $\\ce{H3O+}$, so the electrode also tells you $[\\ce{HCO3-}]$.'
    },
    prompt: 'What is $[\\ce{CO3^2-}]$ in this carbonic acid?',
    entry: { id: 'co3', label: '$[\\ce{CO3^2-}]$ (e.g. 2.0e-3)', unit: 'M' },
    widget,
    table: typedTable(pfcarbFixture('carb', TYPED_AT, 'acid')),
    hints: [
      'Find the step that makes carbonate, and write its $K_a$ as a fraction.',
      'Compare the two concentrations from the first step that appear in the second fraction.',
      'One stands above the fraction and the other below it, so see what is left when they cancel.'
    ],
    check: typedCheck('co3', CO3_FIZZ, {
      ask: 'Type $[\\ce{CO3^2-}]$.', tol: 0.04,
      misses: [
        [H_FIZZ, 'That is $[\\ce{HCO3-}]$, from the first step. Carbonate is made by the second.'],
        [CARBONIC.Ka[0], 'That is the first constant. Carbonate appears in the second one.'],
        [Math.sqrt(CARBONIC.Ka[1] * CARBONIC.c), 'The second step does not start from pure acid. $\\ce{H3O+}$ and $\\ce{HCO3-}$ are already there from the first.'],
        [Math.sqrt(CARBONIC.Ka[1] * H_FIZZ), 'The $\\ce{H3O+}$ from the first step is still there, so it does not equal the carbonate.']
      ],
      other: 'Put the two readings into $K_{a2} = \\frac{[\\ce{H3O+}][\\ce{CO3^2-}]}{[\\ce{HCO3-}]}$.'
    }),
    reward: {
      log: '$[\\ce{CO3^2-}] = K_{a2}$, however concentrated the acid.',
      title: 'Equal to the Second Constant',
      body: 'The first step makes $\\ce{H3O+}$ and $\\ce{HCO3-}$ in equal amounts, so they cancel in $K_{a2}$. What is left is $[\\ce{CO3^2-}] = K_{a2}$ for any amount of this polyprotic acid.',
      math: {
        find: 'the carbonate in 0.040 M carbonic acid',
        steps: [
          { tex: '[\\ce{H3O+}] = [\\ce{HCO3-}] = \\hl{1.3 \\times 10^{-4}}\\text{ M}', say: 'The first step makes one of each, and the second changes them very little.' },
          { tex: 'K_{a2} = \\frac{[\\ce{H3O+}]\\hl{[\\ce{CO3^2-}]}}{[\\ce{HCO3-}]}', say: 'Write the constant of the step that makes carbonate.' },
          { tex: '[\\ce{CO3^2-}] = K_{a2} = \\hl{4.7 \\times 10^{-11}\\text{ M}}', say: 'The two equal concentrations cancel.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-forms',
    title: 'Which Form Is There',
    briefing: {
      speaker: SPEAKER,
      body: 'Phosphoric acid can lose three protons, so there are four forms of it. At each of its three $\\text{p}K_a$ values, two of them are present in equal amounts.'
    },
    prompt: 'Which form is most common at each of these three pH values?',
    widget,
    table: phTable({
      pieces: ASK_PH.map((v, i) => stmt(`p${i}`, `pH ${v.toFixed(1)}`, { x: 24 + i * 48, y: 69 })),
      fixtures: [pfphosFixture('forms', { x: 74, y: 32 }, 'forms')],
      zones: { slots: FORMS_P.map((_, i) => ({ id: `f${i}`, label: FORM_LABEL[i], at: { x: 20 + i * 36, y: 80 }, size: { w: 33, h: 9 } })) }
    }, { w: 148, h: 88.4, recorder: STRIP_WIDE }),
    hints: [
      'Step through the three pH values, and note which two forms share each one.',
      'Compare each card with the $\\text{p}K_a$ just below it and the one just above it.',
      'A form that appears at two neighboring values of $\\text{p}K_a$ must be the common one between them.'
    ],
    check(state) {
      const got = ASK_PH.map((_, i) => slotOf(state, `p${i}`));
      if (got.some(g => !g)) return { ok: false, notYet: true, msg: 'Place all three pH cards.' };
      const wrong = ASK_PH.findIndex((v, i) => got[i] !== `f${mostAt(v)}`);
      if (wrong < 0) return { ok: true };
      return { ok: false, msg: `Look again at pH ${ASK_PH[wrong].toFixed(1)}. Between which two $\\text{p}K_a$ values does it fall, and which form do they share?` };
    },
    reward: {
      log: 'pH 1: $\\ce{H3PO4}$. pH 5: $\\ce{H2PO4-}$. pH 10: $\\ce{HPO4^2-}$.',
      title: 'Each Form Has Its Range',
      body: 'A proton comes off as the pH passes each $\\text{p}K_a$. Between 2.12 and 7.21 that leaves $\\ce{H2PO4-}$ in the majority, and between 7.21 and 12.32 it leaves $\\ce{HPO4^2-}$.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-middle',
    title: 'The Salt in the Middle',
    briefing: {
      speaker: SPEAKER,
      body: 'Hydrogen carbonate can give a proton to its neighbor or take one from it: $\\ce{2 HCO3- <=> H2CO3 + CO3^2-}$. That makes nearly equal amounts of the forms on either side of it.'
    },
    prompt: 'What is the pH of this sodium hydrogen carbonate solution?',
    entry: { id: 'ph', label: 'pH', unit: '' },
    widget,
    table: typedTable(pfcarbFixture('carb', TYPED_AT, 'salt')),
    hints: [
      'Write both constants as fractions, and look for what they have in common.',
      'Compare what multiplying the two constants keeps with what it cancels.',
      'If carbonic acid and carbonate are equal, only $\\ce{H3O+}$ is left in the product of the constants.'
    ],
    check: typedCheck('ph', PH_MIDDLE, {
      ask: 'Type the pH.', abs: 0.05,
      misses: [
        [PKA_C[0], 'That is the first $\\text{p}K_a$. At that pH, half would be carbonic acid.'],
        [PKA_C[1], 'That is the second $\\text{p}K_a$. At that pH, half would be carbonate.'],
        [PKA_C[0] + PKA_C[1], 'That is the pH doubled. $[\\ce{H3O+}]$ is squared in the product of the constants.'],
        [-Math.log10(Math.sqrt(CARBONIC.Ka[1] * CARBONIC.salt)), 'This ion takes protons as well as giving them, so it cannot be treated as an acid alone.']
      ],
      other: 'Multiply $K_{a1}$ by $K_{a2}$, set $[\\ce{H2CO3}]$ equal to $[\\ce{CO3^2-}]$, and solve for $[\\ce{H3O+}]$.'
    }),
    reward: {
      log: 'Salt in the middle: $\\text{pH} = \\frac{\\text{p}K_{a1} + \\text{p}K_{a2}}{2} = 8.35$.',
      title: 'Halfway Between',
      body: 'The pH sits halfway between the two $\\text{p}K_a$ values. It barely depends on how much salt is dissolved, which is why this solution is a handy pH standard.',
      math: {
        find: 'the pH of a sodium hydrogen carbonate solution',
        steps: [
          { tex: 'K_{a1}K_{a2} = \\frac{[\\ce{H3O+}]^2[\\ce{CO3^2-}]}{[\\ce{H2CO3}]}', say: 'Multiply the two constants. Hydrogen carbonate cancels.' },
          { tex: '[\\ce{CO3^2-}] \\approx [\\ce{H2CO3}] \\;\\Rightarrow\\; \\hl{[\\ce{H3O+}] = \\sqrt{K_{a1}K_{a2}}}', say: 'One ion\'s loss is another\'s gain, so these two are equal and cancel.' },
          { tex: '\\text{pH} = \\frac{\\hl{6.37} + \\hl{10.33}}{2} = \\hl{8.35}', say: 'In logarithms, a square root of a product is an average.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-mix',
    title: 'Two Forms in One Beaker',
    briefing: {
      speaker: SPEAKER,
      body: 'These two forms cannot stay side by side. The one with the most protons gives one to the other, until the smaller amount runs out.'
    },
    prompt: 'What is the pH once these two solutions are mixed?',
    entry: { id: 'ph', label: 'pH', unit: '' },
    widget,
    table: typedTable(pfphosFixture('mix', TYPED_AT, 'mix')),
    hints: [
      'Write the reaction between the two, and note what form both of them turn into.',
      'Compare the moles of each to find which runs out, then count what is there afterwards.',
      'What is left is a pair that differ by one proton, so only one of the three $\\text{p}K_a$ values matters.'
    ],
    check: typedCheck('ph', PH_MIX, {
      ask: 'Type the pH.', abs: 0.03,
      misses: [
        [PKA_P[1] + Math.log10(0.030 / 0.020), 'Each reaction makes two $\\ce{H2PO4-}$: one from each partner.'],
        [PKA_P[1] + Math.log10(0.050 / 0.020), 'Let the two react before using the ratio. They cannot both stay as they are.'],
        [PKA_P[1] - Math.log10(AFTER_MIX.hpo4 / AFTER_MIX.h2po4), 'The ratio is upside down. The form with fewer protons goes on top.'],
        [PKA_P[1], 'That would need equal amounts. Count both forms after the reaction.'],
        [(PKA_P[0] + PKA_P[1]) / 2, 'That is the pH of $\\ce{H2PO4-}$ alone. There is some $\\ce{HPO4^2-}$ left over here.']
      ],
      other: 'Run $\\ce{H3PO4 + HPO4^2- -> 2 H2PO4-}$ to the end, then use the leftover pair with its own $\\text{p}K_a$.'
    }),
    reward: {
      log: 'After mixing: 0.040 mol $\\ce{H2PO4-}$, 0.030 mol $\\ce{HPO4^2-}$; pH 7.08.',
      title: 'React First, Then the Ratio',
      body: 'All of the $\\ce{H3PO4}$ is used up, and it leaves a buffer of the next two forms. Any mix of phosphates comes down to one neighboring pair in the end.',
      math: {
        find: 'the pH after mixing',
        steps: [
          { tex: '\\ce{H3PO4 + HPO4^2- -> 2 H2PO4-}', say: 'The proton moves from the strongest acid to the strongest base present.' },
          { tex: 'n(\\ce{H2PO4-}) = 2 \\times \\hl{0.020} = 0.040\\text{ mol}', say: 'Each $\\ce{H3PO4}$ makes two, one from each partner.' },
          { tex: 'n(\\ce{HPO4^2-}) = \\hl{0.050} - \\hl{0.020} = 0.030\\text{ mol}', say: 'This much is left over.' },
          { tex: '\\text{pH} = \\hl{7.21} + \\log\\frac{\\hl{0.030}}{\\hl{0.040}} = \\hl{7.08}', say: 'This pair is linked by the second $\\text{p}K_a$.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-two',
    title: 'Two Acids, One Curve',
    briefing: {
      speaker: SPEAKER,
      body: 'This flask holds hydrochloric acid and acetic acid together. The base takes the strong acid\'s protons first, and only then reaches the weak acid\'s.'
    },
    prompt: 'What was $[\\ce{CH3COOH}]$ in the 25.0 mL sample?',
    entry: { id: 'c', label: '$[\\ce{CH3COOH}]$', unit: 'M' },
    widget,
    table: typedTable(pftitrFixture('titr', TYPED_AT)),
    hints: [
      'Read the two volumes marked on the curve.',
      'Compare what the base was reacting with before the first mark and after it.',
      'Only the base added between the two marks went to the weak acid.'
    ],
    check: typedCheck('c', BOTH.acetic, {
      ask: 'Type $[\\ce{CH3COOH}]$.', tol: 0.02,
      misses: [
        [(BOTH.naoh * V_BOTH) / BOTH.mL, 'That counts all of the base. The first 15.0 mL went to the hydrochloric acid.'],
        [BOTH.hcl, 'That is the hydrochloric acid, from the first mark.'],
        [(BOTH.naoh * (V_BOTH - V_STRONG)) / 1000, 'That is the moles of acetic acid. Divide by the sample\'s volume in liters.'],
        [(BOTH.naoh * (V_BOTH - V_STRONG)) / (BOTH.mL + V_BOTH), 'The question is about the sample before any base went in, so divide by 25.0 mL.']
      ],
      other: 'Multiply the volume between the two marks by the base\'s concentration, then divide by 25.0 mL.'
    }),
    reward: {
      log: '15.0 mL for $\\ce{HCl}$, 25.0 mL more for acetic acid: 0.100 M.',
      title: 'Strong First, Weak After',
      body: 'Between 15.0 and 40.0 mL the base was turning acetic acid into acetate. The curve is flat there because that mixture is a buffer, and one burette has measured both acids.',
      math: {
        find: 'the acetic acid in the sample',
        steps: [
          { tex: 'V = \\hl{40.0} - \\hl{15.0} = 25.0\\text{ mL}', say: 'Only this part of the base reacted with acetic acid.' },
          { tex: 'n = 0.0250\\text{ L} \\times \\hl{0.100}\\,\\frac{\\text{mol}}{\\text{L}} = 2.50 \\times 10^{-3}\\text{ mol}', say: 'Each mole of base takes one proton.' },
          { tex: '[\\ce{CH3COOH}] = \\frac{2.50 \\times 10^{-3}\\text{ mol}}{\\hl{0.0250\\text{ L}}} = \\hl{0.100\\text{ M}}', say: 'Divide by the volume of the sample.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-salts',
    title: 'Weak Against Weak',
    briefing: {
      speaker: SPEAKER,
      body: 'In each of these salts the ammonium ion gives protons to water while the other ion takes them. Whichever does more of its job decides the pH.'
    },
    prompt: 'Is each salt solution acidic, neutral or basic?',
    widget,
    table: phTable({
      pieces: SALTS.map((s, i) => tag(s.id, SALT_LABEL[s.id], { x: 24 + i * 48, y: 69 })),
      fixtures: [pfsaltsFixture('salts', { x: 74, y: 32 })],
      zones: { slots: SIDES.map(([id, label], i) => ({ id, label, at: { x: 26 + i * 48, y: 80 }, size: { w: 40, h: 9 } })) }
    }, { w: 148, h: 88.4, recorder: STRIP_WIDE }),
    hints: [
      'Find the acid that each negative ion came from, and read its $K_a$.',
      'Compare that $K_a$ with the $K_b$ of ammonia.',
      'A stronger parent leaves a weaker ion, so think about which of the two ions does more.'
    ],
    check(state) {
      const got = Object.fromEntries(SALTS.map(s => [s.id, slotOf(state, s.id)]));
      if (Object.values(got).some(g => !g)) return { ok: false, notYet: true, msg: 'Place all three salts.' };
      if (SALTS.every(s => got[s.id] === s.side)) return { ok: true };
      if (got.ac !== 'neutral') return { ok: false, msg: 'One acid has a $K_a$ equal to the $K_b$ of ammonia. What does that say about its salt?' };
      return { ok: false, msg: 'The larger constant wins. Compare the $K_a$ of $\\ce{HF}$ and of $\\ce{HCN}$ with $1.8 \\times 10^{-5}$.' };
    },
    reward: {
      log: '$\\ce{NH4F}$ pH 6.2, $\\ce{NH4CH3COO}$ 7.0, $\\ce{NH4CN}$ 9.3.',
      title: 'The Stronger Parent Decides',
      body: 'Hydrofluoric acid is a stronger acid than ammonia is a base, so its salt is acidic. Hydrocyanic acid is far weaker, so its salt is basic, and acetic acid matches ammonia exactly.',
      math: {
        find: 'the pH of an ammonium cyanide solution',
        steps: [
          { tex: '[\\ce{H3O+}] = \\sqrt{\\frac{K_w K_a}{K_b}}', say: 'Both ions react equally, so the concentration of the salt cancels.' },
          { tex: '[\\ce{H3O+}] = \\sqrt{\\frac{10^{-14} \\times \\hl{4.9 \\times 10^{-10}}}{\\hl{1.8 \\times 10^{-5}}}} = 5.2 \\times 10^{-10}\\text{ M}', say: 'Put in the $K_a$ of $\\ce{HCN}$ and the $K_b$ of $\\ce{NH3}$.' },
          { tex: '\\text{pH} = \\hl{9.3}', say: 'Take the negative logarithm.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-sheet',
    title: 'Adding Up Mass and Charge',
    briefing: {
      speaker: SPEAKER,
      body: 'Two sums hold in every solution. Positive and negative charge are equal, and each atom put in is still there in some form; here 0.10 M $\\ce{NaHCO3}$ went into water.'
    },
    prompt: 'What number belongs in front of each concentration?',
    widget,
    table: typedTable(pfsheetFixture('sheet', TYPED_AT)),
    hints: [
      'Count the charges and the carbon atoms in the small sample.',
      'Compare the charge on each negative ion with how much one of it adds to the upper line.',
      'The upper line counts charges and the lower one counts carbon atoms, so one ion can have a different number in each.'
    ],
    check(state) {
      const n = sheetNow(state.table.fixtures.sheet);
      if (Object.values(n).every(v => v === 0)) return { ok: false, notYet: true, msg: 'Set the six numbers.' };
      const charge = n.hco3 === 1 && n.co3 === 2 && n.oh === 1; const carbon = n.c0 === 1 && n.c1 === 1 && n.c2 === 1;
      if (charge && carbon) return { ok: true };
      if (!charge && n.co3 === 1) return { ok: false, msg: 'Each carbonate ion carries two negative charges, so it counts twice in the upper line.' };
      if (!charge) return { ok: false, msg: 'Test the upper line on the sample: 10 positive charges must equal the negative ones.' };
      if (n.c2 === 2) return { ok: false, msg: 'The lower line counts carbon atoms, not charges. How many carbon atoms does one carbonate hold?' };
      return { ok: false, msg: 'Test the lower line on the sample: 10 carbon atoms went in, one with each sodium ion.' };
    },
    reward: {
      log: 'Charge: $[\\ce{HCO3-}] + 2[\\ce{CO3^2-}] + [\\ce{OH-}]$. Carbon: one of each.',
      title: 'Two Sums That Always Hold',
      body: 'Carbonate counts twice for charge and once for carbon. These two lines, both $K_a$ values and $K_w$ are enough equations to find every concentration in the beaker.',
      math: {
        find: 'whether the sample agrees with both sums',
        steps: [
          { tex: '\\text{Charge: } \\hl{10} = 1 \\times \\hl{6} + 2 \\times \\hl{2}', say: 'Ten sodium ions balance six hydrogen carbonates and two carbonates.' },
          { tex: '\\text{Carbon: } 10 = \\hl{2} + \\hl{6} + \\hl{2}', say: 'Every carbon atom that went in is in one of three forms.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-trace',
    title: 'The Rinse Water',
    briefing: {
      speaker: SPEAKER,
      body: 'The last rinse of the glassware leaves a trace of hydrochloric acid in pure water. At this strength, water\'s own ions cannot be left out.'
    },
    prompt: 'What is the pH of this rinse water, to two decimal places?',
    entry: { id: 'ph', label: 'pH', unit: '' },
    widget,
    table: typedTable(pftraceFixture('trace', TYPED_AT)),
    hints: [
      'List every ion in the flask, and where each of them comes from.',
      'Compare the amount of acid added with the $\\ce{H3O+}$ already in pure water.',
      'The positive charges must equal the negative ones, and $K_w$ ties two of the ions together.'
    ],
    check: typedCheck('ph', PH_TRACE, {
      ask: 'Type the pH.', abs: 0.012,
      misses: [
        [8.00, 'An acid cannot make water basic. The water supplies $\\ce{H3O+}$ of its own.'],
        [7.00, 'Close, but the trace of acid does move it. Work it out to two decimal places.'],
        [6.96, 'Water gives a little less than $10^{-7}$ M once acid is there, since $K_w$ still has to hold.']
      ],
      other: 'Write the charge balance, $[\\ce{H3O+}] = [\\ce{Cl-}] + [\\ce{OH-}]$, and put $\\frac{K_w}{[\\ce{H3O+}]}$ in for $[\\ce{OH-}]$.'
    }),
    reward: {
      log: '$10^{-8}$ M $\\ce{HCl}$ has pH 6.98.',
      title: 'Never Past Seven',
      body: 'The acid adds only a tenth of what water already has, and it lowers water\'s own ionization a little. However far an acid is diluted, its pH closes in on 7 from below.',
      math: {
        find: 'the pH of $1.0 \\times 10^{-8}$ M $\\ce{HCl}$',
        steps: [
          { tex: '[\\ce{H3O+}] = [\\ce{Cl-}] + [\\ce{OH-}]', say: 'The charges balance.' },
          { tex: 'h = \\hl{1.0 \\times 10^{-8}} + \\frac{1.0 \\times 10^{-14}}{h}', say: 'Write $h$ for $[\\ce{H3O+}]$, and use $K_w$ for the hydroxide.' },
          { tex: 'h^2 - 10^{-8}h - 10^{-14} = 0 \\;\\Rightarrow\\; h = \\hl{1.05 \\times 10^{-7}}\\text{ M}', say: 'Multiply through by $h$ and take the positive root.' },
          { tex: '\\text{pH} = \\hl{6.98}', say: 'Just below neutral, as an acid should be.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'More Than One Proton Settled',
  body: 'Each proton has its own $K_a$, and the pH against the $\\text{p}K_a$ values says which form is present. When a shortcut fails, adding up charge and mass gives an equation that does not.'
};

/* ------------------------------------------------------------------ scripts of the player's own actions */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value } });

export const SOLUTIONS = [
  [typed('co3', '4.7e-11')],
  [dial('forms', 'at', 2), put('p0', 'slot:f0'), put('p1', 'slot:f1'), put('p2', 'slot:f2')],
  [typed('ph', '8.35')],
  [typed('ph', '7.08')],
  [dial('titr', 'v', 3), typed('c', '0.100')],
  [put('f', 'slot:acidic'), put('ac', 'slot:neutral'), put('cn', 'slot:basic')],
  [dial('sheet', 'hco3', 2), dial('sheet', 'co3', 3), dial('sheet', 'oh', 2), dial('sheet', 'c0', 2), dial('sheet', 'c1', 2), dial('sheet', 'c2', 2)],
  [typed('ph', '6.98')]
];

export const MISSES = [
  [typed('co3', '1.3e-4')],
  [put('p0', 'slot:f0'), put('p1', 'slot:f2'), put('p2', 'slot:f3')],
  [typed('ph', '6.37')],
  [typed('ph', '7.39')],
  [typed('c', '0.160')],
  [put('f', 'slot:basic'), put('ac', 'slot:neutral'), put('cn', 'slot:acidic')],
  [dial('sheet', 'hco3', 2), dial('sheet', 'co3', 2), dial('sheet', 'oh', 2), dial('sheet', 'c0', 2), dial('sheet', 'c1', 2), dial('sheet', 'c2', 2)],
  [typed('ph', '8.00')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { CO3_FIZZ, H_FIZZ, PH_MIDDLE, PH_MIX, V_STRONG, V_BOTH, PH_TRACE, SALTS };
