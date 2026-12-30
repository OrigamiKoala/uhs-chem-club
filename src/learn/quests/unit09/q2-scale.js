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
import {
  phTable, selectorFixture, note, tag, pieceIn, dialValue, scaleFlask, scaleMeter, scaleWindow, scaleRead, strengthText
} from '../../table/kits/ph.js';
import { scaleSolution, waterIons, sci, fmt, pOf, sciTex } from '../../engine/phdata.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bpH\b/, introducedAt: 1 },
  { term: /\bpOH\b/, introducedAt: 4 },
  { term: /\bstrong bases?\b/i, introducedAt: 5 },
  { term: /\bneutral\b/i, introducedAt: 7 }
];

/** The proton words of the first bench (hydronium, acid, base) are used on the flasks. */
export const BUILDS_ON = ['unit09/q1-handover'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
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
      parts: [
        {
          title: 'Tiny Concentrations',
          see: 'sci-notation',
          body: 'On the last bench, you saw $[\\ce{H3O+}]$ span tiny powers of ten, all keeping $[\\ce{H3O+}][\\ce{OH-}] = K_w = 1.0 \\times 10^{-14}$ at $25\\,^{\\circ}\\text{C}$. Those numbers are clumsy to compare directly.'
        },
        {
          title: 'The pH Meter',
          see: 'log-scale',
          body: 'A pH meter turns $[\\ce{H3O+}]$ into a small number, and lower pH means more $\\ce{H3O+}$. Put the meter under the flask and dilute the acid tenfold at a time to see how it steps.'
        }
      ],
      body: 'The pH meter reads how much $\\ce{H3O+}$ a solution holds. The lower the pH, the more $\\ce{H3O+}$.'
    },
    prompt: 'As you dilute the acid one tenfold step at a time, what happens to the pH meter reading?',
    widget,
    table: (() => {
      // No particle window: every HCl stays ionized as it is diluted, so only the fixed sample's count changes.
      const f = flaskAt('f1', 42, 2, { solute: S1[0], label: 'Hydrochloric acid', w: 78, window: 0, dilute: 3 });
      return phTable({
        pieces: [
          scaleMeter('meter', { x: 96, y: 28 }, 'pH'),
          tag('rises1', S1_CARDS.rises1, { x: 24, y: 16 }),
          tag('falls1', S1_CARDS.falls1, { x: 64, y: 16 }),
          tag('halves', S1_CARDS.halves, { x: 24, y: 36 }),
          tag('rises10', S1_CARDS.rises10, { x: 64, y: 36 })
        ],
        fixtures: [f.fixture],
        zones: { slots: [f.slot, { id: 'ans', label: 'Answer', at: { x: 96, y: 18 }, size: { w: 20, h: 12 } }] }
      }, { w: 112, h: 56 });
    })(),
    hints: [
      'Put the meter in the meter slot and read it after each press of Dilute.',
      'Compare how much the reading changes with how much the $\\ce{H3O+}$ count changes at each press.',
      'The count falls to a tenth at every press; see what the meter does over one such step.'
    ],
    check(state) {
      const n = Math.round(dialValue(state.table, 'f1', 'steps'));
      if (n < 2) return { ok: false, notYet: true, msg: 'Dilute the acid at least twice with the pH meter on it.' };
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Place an answer card in the slot.' };
      if (card.id === 'rises1') return { ok: true };
      return { ok: false, msg: {
        falls1: 'Read the meter before and after one press of Dilute: did its number go up or down?',
        halves: 'Halving would take the reading from 1.00 to 0.50. Compare that with what the meter showed.',
        rises10: 'The $\\ce{H3O+}$ count fell tenfold, but read how far the meter number itself moved.'
      }[card.id] };
    },
    reward: {
      log: 'Each tenfold dilution raised the pH by 1.',
      title: 'The pH Scale',
      body: 'Each tenfold dilution leaves a tenth of the $\\ce{H3O+}$ and raises the pH by 1. One step on the pH scale is a factor of ten.',
      math: {
        find: 'why a tenth as much $\\ce{H3O+}$ adds exactly 1 to the pH',
        key: [['[\\ce{H3O+}]', 'the concentration of $\\ce{H3O+}$, in mol/L']],
        steps: [
          { tex: '[\\ce{H3O+}] = 0.10 = 10^{-1} \\;\\Rightarrow\\; \\text{pH} = 1', say: 'Write the concentration as a power of ten. The pH is that power with its minus sign dropped.' },
          { tex: '10^{-1} \\times \\tfrac{1}{10} = 10^{-2} \\;\\Rightarrow\\; \\text{pH} = \\hl{2}', say: 'Diluting tenfold multiplies by one tenth, which takes one more off the power. The pH goes up by 1.' },
          { tex: '\\text{pH} = \\hl{-\\log[\\ce{H3O+}]}', say: 'The log of a number is the power of ten that makes it, so this one line says the same thing for any concentration.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-powers',
    title: 'Powers of Ten',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Reading the Exponent',
          see: 'log-scale',
          body: 'In Stage 1, every tenfold drop in $[\\ce{H3O+}]$ raised the pH by 1. For a pure power of ten ($1.0 \\times 10^{-n}\\text{ M}$), the pH is simply the exponent with its minus sign dropped.'
        }
      ],
      worked: {
        find: 'the pH of $1.0 \\times 10^{-4}\\text{ M}$ hydrochloric acid',
        steps: [
          { tex: '\\ce{HCl + H2O -> H3O+ + Cl-}', say: 'A single arrow ($\\to$) means every $\\ce{HCl}$ donates one proton to water, making hydronium ($\\ce{H3O+}$).' },
          { tex: '[\\ce{H3O+}] = \\hl{1.0 \\times 10^{-4}\\text{ M}}', say: 'Write the hydronium concentration as a power of ten.' },
          { tex: '\\text{pH} = -(-4) = \\hl{4.00}', say: 'Drop the minus sign on the exponent to get the pH.' }
        ]
      },
      body: 'For a pure power of ten ($1.0 \\times 10^{-n}\\text{ M}$), the pH is the exponent with its minus sign dropped. Follow the worked example before finding the pH of the third flask.'
    },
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
      }, { w: 144, h: 84 });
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
      if (v < 0) return { ok: false, msg: 'The meter reads a positive number on both flasks. The pH drops the minus sign of the power of ten.' };
      if (near(v, 1e-5, 1e-5) || v > 14) return { ok: false, msg: 'That is the concentration itself. The pH is a small number like the meter readings.' };
      return { ok: false, msg: 'Compare each meter reading with the power of ten on that flask\u2019s label, then use the same rule on $10^{-5}$.' };
    },
    reward: {
      log: 'For a power of ten, the pH equals the positive exponent.',
      title: 'Powers of Ten',
      body: '5.00. For a pure power of ten ($1.0 \\times 10^{-n}\\text{ M}$), the pH is $n$: $1.0 \\times 10^{-5}\\text{ M }\\ce{HCl}$ has pH 5.00.',
      math: {
        find: 'the pH of $1.0 \\times 10^{-5}\\text{ M}$ hydrochloric acid',
        steps: [
          { tex: '\\ce{HCl + H2O -> H3O+ + Cl-}', say: 'Every HCl gives one $\\ce{H3O+}$, so the $\\ce{H3O+}$ concentration equals the acid\u2019s.' },
          { tex: '[\\ce{H3O+}] = \\hl{1.0 \\times 10^{-5}}', say: 'So the hydronium is $10^{-5}$ mol/L.' },
          { tex: '\\text{pH} = -\\log(10^{-5}) = -(-5) = \\hl{5.00}', say: 'The log of a power of ten is its power. The minus sign in the pH formula makes it positive.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's2-typed',
    title: 'Between the Flasks',
    briefing: {
      speaker: 'Vess',
      parts: [
        { title: 'Logarithms', see: 'log-scale', body: 'The base-10 logarithm ($\\log$) asks what power of 10 gives a number, so $\\log(1000) = 3$ and $\\log(0.001) = -3$. Because $0.0005$ lies between $10^{-4}$ and $10^{-3}$, its log sits between $-4$ and $-3$.' },
        { title: 'pH Between the Steps', body: 'Because $\\text{pH} = -\\log[\\ce{H3O+}]$, you can enter the concentration into the calculator’s $\\log$ key (for $2.0 \\times 10^{-3}$, enter `2.0e-3` or `0.0020`) and flip the sign.' }
      ],
      worked: {
        find: 'the pH of $2.0 \\times 10^{-3}\\text{ M}$ hydrochloric acid',
        steps: [
          { tex: '\\text{pH} = -\\log(2.0 \\times 10^{-3})', say: 'Every $\\ce{HCl}$ gives one $\\ce{H3O+}$, so put the concentration into the pH formula.' },
          { tex: '\\log(0.0020) = \\hl{-2.70}', say: 'Use the calculator’s $\\log$ key: because $0.0020$ lies between $10^{-3}$ and $10^{-2}$, the log lies between $-3$ and $-2$.' },
          { tex: '\\text{pH} = -(-2.70) = \\hl{2.70}', say: 'Drop the minus sign to get the pH, right between 2.00 and 3.00.' }
        ]
      },
      body: 'The pH is the log of $[\\ce{H3O+}]$ with its sign changed, $\\text{pH} = -\\log[\\ce{H3O+}]$. When the concentration falls between two powers of 10, use the calculator’s log key.'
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
      }, { w: 144, h: 84 });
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
        body: `$\\text{pH} = -\\log(3.2 \\times 10^{-4}) = ${fmt(s.pH, 2)}$, right between pH ${fmt(ph(S3_REF[0]), 2)} and ${fmt(ph(S3_REF[1]), 2)}.`,
        math: {
          find: 'the pH of $3.2 \\times 10^{-4}\\text{ M}$ acid, and why it lands between 3 and 4',
          steps: [
            { tex: '\\text{pH} = -\\log(3.2 \\times 10^{-4})', say: 'Put the concentration into the pH formula.' },
            { tex: '\\log(3.2 \\times 10^{-4}) = \\hl{\\log 3.2 + \\log 10^{-4}}', say: 'The log of a product is the sum of the logs, so the number and its power of ten can be taken one at a time.' },
            { tex: '= 0.51 + (-4) = \\hl{-3.49}', say: 'The power of ten gives $-4$. The 3.2 adds a part of one step, 0.51, because 3.2 lies between 1 and 10.' },
            { tex: `\\text{pH} = -(-3.49) = \\hl{${fmt(s.pH, 2)}}`, say: 'Flip the sign. The 0.51 is why the pH falls between the two whole-number flasks.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's3-poh',
    title: 'Two Meters',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Two Linked Ions',
          body: 'On the first bench you found $K_w = [\\ce{H3O+}][\\ce{OH-}] = 1.0 \\times 10^{-14}$ at $25\\,^{\\circ}\\text{C}$, so raising one ion always lowers the other.'
        },
        {
          title: 'The pOH Scale',
          body: 'pOH uses the same negative-log scale for hydroxide: $\\text{pOH} = -\\log[\\ce{OH-}]$. Measure both meters on the sodium hydroxide ($\\ce{NaOH}$, a base) flasks to see what $\\text{pH}$ and $\\text{pOH}$ add up to.'
        }
      ],
      body: 'pOH is the same scale used for $\\ce{OH-}$: $\\text{pOH} = -\\log[\\ce{OH-}]$. The pOH meter reads it the way the pH meter reads $\\ce{H3O+}$.'
    },
    prompt: 'What do the pH and the pOH of a solution add up to?',
    widget,
    entry: { id: 'sum', label: '$\\text{pH} + \\text{pOH}$', unit: '' },
    table: (() => {
      const xs = [26, 76, 126];
      const f = S4.map((s, i) => flaskAt(`f${i + 1}`, xs[i], 2, { solute: s, label: 'Sodium hydroxide', w: 48, window: 30, twoMeters: true }));
      return phTable({
        pieces: [scaleMeter('meter', { x: 60, y: 76 }, 'pH', { caption: '' }), scaleMeter('meterOH', { x: 92, y: 76 }, 'pOH', { caption: '' })],
        fixtures: f.map(x => x.fixture),
        zones: { slots: f.flatMap(x => x.slots) }
      }, { w: 152, h: 86 });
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
      return { ok: false, msg: `Put both meters on one flask and add the two numbers they show. Do the same on another flask: the sums should match, and neither is ${fmt(v, 2)}.` };
    },
    get reward() {
      const s = scaleSolution(S4[0]);
      return {
        log: 'pH and pOH added to 14 in every flask.',
        title: 'pOH',
        body: `${fmt(s.pH + s.pOH, 0)}. In every flask at 25 °C, $\\text{pH} + \\text{pOH} = 14$ (from $K_w = 10^{-14}$).`,
        math: {
          find: 'why $\\text{pH} + \\text{pOH} = 14$ at $25\\,^{\\circ}\\text{C}$',
          key: [
            ['K_w', 'water ion product, $1.0 \\times 10^{-14}$'],
            ['\\text{pH}', '$-\\log[\\ce{H3O+}]$'],
            ['\\text{pOH}', '$-\\log[\\ce{OH-}]$']
          ],
          steps: [
            { tex: '[\\ce{H3O+}][\\ce{OH-}] = 1.0 \\times 10^{-14}', say: 'Start from water’s ion product $K_w$ at $25\\,^{\\circ}\\text{C}$.' },
            { tex: '\\hl{-\\log}\\!\\left([\\ce{H3O+}][\\ce{OH-}]\\right) = \\hl{-\\log}(1.0 \\times 10^{-14})', say: 'Take $-\\log$ of both sides to turn concentrations into pH-style numbers.' },
            { tex: '\\hl{-\\log[\\ce{H3O+}] + (-\\log[\\ce{OH-}])} = \\hl{14}', say: 'Split the product with $\\log(ab) = \\log a + \\log b$, and evaluate $-\\log(10^{-14}) = 14$.' },
            { tex: '\\hl{\\text{pH} + \\text{pOH}} = 14', say: 'Substitute the definitions of $\\text{pH}$ and $\\text{pOH}$ to get their sum.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's4-typed',
    title: 'Two Hydroxides Each',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Strong Bases',
          body: 'Bases such as $\\ce{NaOH}$ and $\\ce{Ba(OH)2}$ split completely into ions in water (strong bases). Count how many $\\ce{OH-}$ ions each formula unit releases, then use $\\text{pH} + \\text{pOH} = 14$.'
        }
      ],
      worked: {
        find: 'the pH of 0.010 M $\\ce{Ca(OH)2}$',
        steps: [
          { tex: '\\ce{Ca(OH)2 -> Ca^{2+} + 2OH-}', say: 'Each unit releases two $\\ce{OH-}$ ions.' },
          { tex: '[\\ce{OH-}] = 2 \\times 0.010 = \\hl{0.020\\text{ M}}', say: 'Double the label concentration to get $[\\ce{OH-}]$.' },
          { tex: '\\text{pOH} = -\\log(0.020) = \\hl{1.70}', say: 'Take the negative log of $[\\ce{OH-}]$.' },
          { tex: '\\text{pH} = 14 - 1.70 = \\hl{12.30}', say: 'Subtract pOH from 14 to get pH.' }
        ]
      },
      body: 'Strong bases split completely into ions in water. Count the $\\ce{OH-}$ ions per formula unit, find pOH, and subtract from 14.'
    },
    prompt: 'Assuming 0.025 M $\\ce{Ba(OH)2}$ splits completely into $\\ce{Ba^{2+}}$ and two $\\ce{OH-}$ ions, what is its pH (to two decimal places)?',
    widget,
    entry: { id: 'ph', label: 'pH', unit: '' },
    table: (() => {
      const ref = S5_REF.map((s, i) => flaskAt(`f${i + 1}`, FLASK_X[i], 2, { solute: s, label: 'Sodium hydroxide', window: 48 }));
      const ask = flaskAt('f3', FLASK_X[2], 2, { solute: S5_ASK, label: 'Barium hydroxide, $\\ce{Ba(OH)2}$', window: 48, meter: false });
      return phTable({
        pieces: [scaleMeter('meter', { x: FLASK_X[2], y: 73 }, 'pH')],
        fixtures: [...ref.map(x => x.fixture), ask.fixture],
        zones: { slots: ref.map(x => x.slot) }
      }, { w: 144, h: 84 });
    })(),
    hints: [
      'Look at the formula $\\ce{Ba(OH)2}$ and the particle view of the barium hydroxide flask.',
      'Compare the particle view of barium hydroxide with the particle views of the sodium hydroxide flasks.',
      'Each $\\ce{Ba(OH)2}$ releases two $\\ce{OH-}$ ions, so $[\\ce{OH-}]$ is twice the concentration on the label.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ph');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      const s = scaleSolution(S5_ASK);
      if (near(v, s.pH, 0.03)) return { ok: true };
      const once = scaleSolution({ id: 'naoh', c: S5_ASK.c });
      if (near(v, s.pOH, 0.05)) return { ok: false, msg: `pH ${fmt(v, 2)} would be acidic, not basic. Subtract pOH from 14 to get pH.` };
      if (near(v, once.pH, 0.05)) return { ok: false, msg: 'Each $\\ce{Ba(OH)2}$ releases two $\\ce{OH-}$ ions, not one: check $[\\ce{OH-}]$ again.' };
      return { ok: false, msg: `pH ${fmt(v, 2)} does not match this flask’s $\\ce{OH-}$ concentration: check how many $\\ce{OH-}$ ions each $\\ce{Ba(OH)2}$ releases.` };
    },
    get reward() {
      const s = scaleSolution(S5_ASK);
      return {
        log: 'Barium hydroxide gave two hydroxides per formula unit.',
        title: 'Strong Bases',
        body: `0.025 M $\\ce{Ba(OH)2}$ gives ${fmt(2 * S5_ASK.c, 3)} M $\\ce{OH-}$: pOH ${fmt(s.pOH, 2)}, pH ${fmt(s.pH, 2)}. A base that releases all of its hydroxide ions is a strong base.`,
        math: {
          find: 'the pH of 0.025 M $\\ce{Ba(OH)2}$',
          steps: [
            { tex: '\\ce{Ba(OH)2 -> Ba^{2+} + 2OH-}', say: 'Each formula unit splits into one barium ion and two hydroxide ions.' },
            { tex: `[\\ce{OH-}] = 2 \\times 0.025 = \\hl{${fmt(2 * S5_ASK.c, 3)}\\text{ M}}`, say: 'Two hydroxides per unit doubles the concentration on the label.' },
            { tex: `\\text{pOH} = -\\log(${fmt(2 * S5_ASK.c, 3)}) = \\hl{${fmt(s.pOH, 2)}}`, say: 'pOH comes from the hydroxide concentration the way pH comes from hydronium.' },
            { tex: `\\text{pH} = 14 - ${fmt(s.pOH, 2)} = \\hl{${fmt(s.pH, 2)}}`, say: 'pH and pOH add to 14, so subtract.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's5-chain',
    title: 'Diluting Again and Again',
    choice: { slot: 'ans', options: ['past7', 'near7', 'near14'] },
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Does Acid Keep Climbing?',
          body: 'Pure water at $25\\,^{\\circ}\\text{C}$ holds $1.0 \\times 10^{-7}\\text{ M}$ $\\ce{H3O+}$ (pH 7). Keep diluting this $1.0 \\times 10^{-6}\\text{ M}$ acid and watch whether the pH climbs past 7.'
        }
      ],
      body: 'Pure water supplies its own $\\ce{H3O+}$ too. Keep diluting this acid and watch what happens to the pH reading.'
    },
    prompt: 'What happens to the pH of hydrochloric acid as you keep diluting it?',
    widget,
    table: (() => {
      // No particle window: four acid units would look the same at every dilution, which hides what the meter shows.
      const f = flaskAt('f1', 39, 3, { solute: S6[0], label: 'Hydrochloric acid', w: 72, window: 0, dilute: 3, showSample: false });
      return phTable({
        pieces: [
          scaleMeter('meter', { x: 87, y: 20 }, 'pH'),
          note('past7', S6_CARDS.past7, { x: 26, y: 14 }),
          note('near7', S6_CARDS.near7, { x: 70, y: 14 }),
          note('near14', S6_CARDS.near14, { x: 26, y: 30 })
        ],
        fixtures: [f.fixture],
        zones: { slots: [f.slot, { id: 'ans', label: 'Answer', at: { x: 70, y: 30 }, size: { w: 28, h: 14 } }] }
      }, { w: 98, h: 48 });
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
      if (card.id === 'past7') return { ok: false, msg: 'Steady rising would mean one more pH unit at every press. Read the meter after each press and compare the jumps.' };
      return { ok: false, msg: 'Diluting leaves less acid, never more, so the pH cannot turn back. Read the last two meter readings.' };
    },
    get reward() {
      return {
        log: 'The pH of diluted acid stopped at 7.',
        title: 'Water’s Own $\\ce{H3O+}$',
        body: `Pure water supplies $${sciTex(waterIons({}).h, 2)}\\text{ mol}/\\text{L}$ of $\\ce{H3O+}$ (pH 7), so $${sciTex(S6[3].c, 2)}\\text{ M}$ $\\ce{HCl}$ reads ${fmt(ph(S6[3]), 2)}, not 9.00.`,
        math: {
          find: 'why $1.0 \\times 10^{-9}\\text{ M}$ HCl does not have pH 9',
          steps: [
            { tex: '[\\ce{H3O+}]_{\\text{acid}} = 1.0 \\times 10^{-9}', say: 'The acid gives this much hydronium on its own.' },
            { tex: '[\\ce{H3O+}]_{\\text{water}} \\approx \\hl{1.0 \\times 10^{-7}}', say: 'Water\u2019s own self-ionization gives a hundred times more than that.' },
            { tex: '[\\ce{H3O+}] \\approx 1.0 \\times 10^{-7} + 0.01 \\times 10^{-7} \\approx \\hl{1.0 \\times 10^{-7}}', say: 'Add the two sources. The acid\u2019s share is too small to change the total much.' },
            { tex: `\\text{pH} \\approx -\\log(1.0 \\times 10^{-7}) = \\hl{${fmt(ph(S6[3]), 2)}}`, say: 'So the pH stays near 7, the pH of pure water. Diluting an acid can bring it close to 7 but never past it.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-warm',
    title: 'Warming the Water',
    choice: { slot: 'pick', options: ['p-acidic', 'p-neutral', 'p-basic'] },
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'What Neutral Means',
          body: 'Pure water at $25\\,^{\\circ}\\text{C}$ has $\\text{pH} = 7.00$ and $\\text{pOH} = 7.00$ because $[\\ce{H3O+}] = [\\ce{OH-}]$. A solution is neutral whenever those two ion concentrations are equal ($\\text{pH} = \\text{pOH}$).'
        },
        {
          title: 'Warming Shifts $K_w$',
          body: 'Warming water makes more water molecules autoionize, which raises $K_w = [\\ce{H3O+}][\\ce{OH-}]$ above $1.0 \\times 10^{-14}$. Use the temperature dial to warm the pure water to $50\\,^{\\circ}\\text{C}$ and compare both meters.'
        }
      ],
      body: 'A solution is neutral when $[\\ce{H3O+}] = [\\ce{OH-}]$, which means $\\text{pH} = \\text{pOH}$. Warm the pure water and watch both meters.'
    },
    prompt: 'Is pure water at 50 °C acidic, neutral, or basic?',
    widget,
    table: (() => {
      const f = flaskAt('f1', 59, 3, { solute: WATER, label: 'Pure water', w: 112, window: 26, tempRange: [25, 50], twoMeters: true });
      return phTable({
        pieces: [
          scaleMeter('meter', { x: 130, y: 26 }, 'pH'),
          scaleMeter('meterOH', { x: 130, y: 54 }, 'pOH'),
          tag('p-acidic', 'Acidic', { x: 18, y: 12 }),
          tag('p-neutral', 'Neutral', { x: 48, y: 12 }),
          tag('p-basic', 'Basic', { x: 78, y: 12 })
        ],
        fixtures: [f.fixture],
        zones: { slots: [...f.slots, { id: 'pick', label: 'Answer', at: { x: 48, y: 30 }, size: { w: 20, h: 12 } }] }
      }, { w: 144, h: 82 });
    })(),
    hints: [
      'Put both meters under the flask and turn the temperature up to 50 °C.',
      'Compare the pH reading with the pOH reading at 50 °C.',
      'Neutral means pH equals pOH (equal $\\ce{H3O+}$ and $\\ce{OH-}$), whatever the number is.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-neutral') return { ok: true };
      if (c.id === 'p-acidic') return { ok: false, msg: 'The pH fell below 7, but read the pOH meter too. Acidic would need the pH to be lower than the pOH.' };
      return { ok: false, msg: 'Basic would need more $\\ce{OH-}$ than $\\ce{H3O+}$, so the pOH would read lower than the pH. Compare the two meters at 50 °C.' };
    },
    get reward() {
      const s = scaleSolution({ id: 'water', T: 50 });
      return {
        log: 'Warm water is neutral at a pH below 7.',
        title: 'Neutral Is Not Always 7',
        body: `At 50 °C pure water reads pH ${fmt(s.pH, 2)} and pOH ${fmt(s.pOH, 2)}: still equal $\\ce{H3O+}$ and $\\ce{OH-}$, so it is neutral. Neutral equals pH 7 only at 25 °C.`,
        math: {
          find: 'the pH of neutral water at 50 °C',
          key: [['K_w', 'water\u2019s ion product, which grows as water warms']],
          steps: [
            { tex: '\\ce{2H2O <=> H3O+ + OH-}', say: 'Each water that gives away a proton makes one $\\ce{H3O+}$ and one $\\ce{OH-}$, so pure water always has equal amounts.' },
            { tex: `K_w(50\\,^{\\circ}\\text{C}) = [\\ce{H3O+}][\\ce{OH-}] = \\hl{${sciTex(s.h * s.oh, 2)}}`, say: 'Warming makes more water molecules split this way, so $K_w$ is larger than $1.0 \\times 10^{-14}$.' },
            { tex: `[\\ce{H3O+}] = \\sqrt{K_w} = \\hl{${sciTex(s.h, 2)}}`, say: 'The two concentrations are equal, so each is the square root of $K_w$.' },
            { tex: `\\text{pH} = -\\log(${sciTex(s.h, 2)}) = ${fmt(s.pH, 2)} = \\hl{\\text{pOH}}`, say: 'Both numbers drop below 7 together. They are still equal, so the water is still neutral.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-sealed',
    title: 'Sealed Flask',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Undoing the Logarithm',
          see: 'log-scale',
          body: 'Because $\\text{pH} = -\\log[\\ce{H3O+}]$ turns a power of ten into a pH number, raising 10 to $-\\text{pH}$ turns it back: $[\\ce{H3O+}] = 10^{-\\text{pH}}$.'
        }
      ],
      worked: {
        find: 'the $[\\ce{H3O+}]$ of a solution with pH 3.30',
        steps: [
          { tex: '\\text{pH} = -\\log[\\ce{H3O+}] = 3.30', say: 'Start from the definition of pH.' },
          { tex: '\\log[\\ce{H3O+}] = \\hl{-3.30}', say: 'Multiply both sides by $-1$.' },
          { tex: '[\\ce{H3O+}] = 10^{-3.30} = \\hl{5.0 \\times 10^{-4}\\text{ M}}', say: 'Use the calculator’s $10^x$ key to undo the logarithm.' }
        ]
      },
      body: 'To go from a pH back to a concentration, undo the logarithm with a power of ten: $[\\ce{H3O+}] = 10^{-\\text{pH}}$.'
    },
    prompt: 'What is the $\\ce{H3O+}$ concentration (in $\\text{mol}/\\text{L}$) in the sealed flask?',
    widget,
    entry: { id: 'h', label: '$\\ce{H3O+}$ (e.g. 2.0e-3)', unit: 'M' },
    table: (() => {
      const f = flaskAt('f1', 37, 2, { solute: S9, w: 68, window: 30, sealed: true });
      return phTable({
        pieces: [scaleMeter('meter', { x: 86, y: 32 }, 'pH')],
        fixtures: [f.fixture],
        zones: { slots: [f.slot] }
      }, { w: 100, h: 66 });
    })(),
    hints: [
      'Look at the sealed flask’s pH reading on the meter first.',
      'Compare the meter reading with the powers of ten on earlier flasks.',
      'Undoing the log turns the pH back into a power of ten: a pH between 2 and 3 means a concentration between $10^{-3}$ and $10^{-2}$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'h');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      const s = scaleSolution(S9);
      if (v > 0 && Math.abs(v / s.h - 1) <= 0.05) return { ok: true };
      if (near(v, s.pH, 0.05)) return { ok: false, msg: `${fmt(s.pH, 2)} is the number the meter shows; find $[\\ce{H3O+}]$ in $\\text{mol}/\\text{L}$.` };
      if (v >= 1) return { ok: false, msg: 'At 1 M or higher, pH would be 0 or negative.' };
      if (v <= 0) return { ok: false, msg: 'Concentration must be greater than zero.' };
      return { ok: false, msg: `A concentration of $${sciTex(v, 2)}\\text{ M}$ would give pH ${fmt(pOf(v), 2)}, but the meter reads ${fmt(s.pH, 2)}.` };
    },
    get reward() {
      const s = scaleSolution(S9);
      return {
        log: 'A pH reading was turned back into a concentration.',
        title: 'Back From the Scale',
        body: `$${sciTex(s.h, 2)}\\text{ mol}/\\text{L}$. A pH of ${fmt(s.pH, 2)} gives $[\\ce{H3O+}] = 10^{-${fmt(s.pH, 2)}}$, the concentration of hydrochloric acid in the sealed flask.`,
        math: {
          find: `the $\\ce{H3O+}$ concentration from a pH of ${fmt(s.pH, 2)}`,
          steps: [
            { tex: '\\text{pH} = -\\log[\\ce{H3O+}]', say: 'Start from the definition of pH.' },
            { tex: `\\log[\\ce{H3O+}] = \\hl{-${fmt(s.pH, 2)}}`, say: 'Multiply both sides by $-1$.' },
            { tex: `[\\ce{H3O+}] = \\hl{10^{-${fmt(s.pH, 2)}}}`, say: 'A log is a power of ten, so raising 10 to both sides undoes it.' },
            { tex: `10^{-${fmt(s.pH, 2)}} = \\hl{${sciTex(s.h, 2)}\\text{ M}}`, say: 'Work out the power with the calculator\u2019s $10^x$ key.' }
          ]
        }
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
  [dial('f1', 'T', 50), put('meter', seat(1)), put('meterOH', 'slot:f1.seat2'), put('p-neutral', 'slot:pick')],
  [put('meter', seat(1)), typed('h', '2.4e-3')]
];

export const MISSES = [
  [put('meter', seat(1)), { run: 'f1' }, { run: 'f1' }, put('falls1', 'slot:ans')],
  [typed('ph', '3')],
  [put('meter', seat(1)), put('meter', seat(2)), typed('ph', '4')],
  [typed('sum', '7')],
  [typed('ph', '12.40')],
  [put('meter', seat(1)), { run: 'f1' }, { run: 'f1' }, put('past7', 'slot:ans')],
  [dial('f1', 'T', 50), put('p-acidic', 'slot:pick')],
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

export const CHECKS = { S1, S2_REF: S3_REF, S2_ASK: S3_ASK, S3: S4, S4_REF: S5_REF, S4_ASK: S5_ASK, S5: S6, S8: S9, scaleWindow, scaleRead, strengthText };
