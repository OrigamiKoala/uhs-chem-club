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
 *   4  COMPARE: three flasks with different ratios of acetic acid to acetate (5:1, 1:1, 1:5)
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
const TOL_PH = 0.05;
const RATIOS = [
  { id: 'r51', name: '5 : 1 (more acid)', title: '5 : 1 acid : acetate', ha: 5, a: 1 },
  { id: 'r11', name: '1 : 1 (equal)', title: '1 : 1 acid : acetate', ha: 3, a: 3 },
  { id: 'r15', name: '1 : 5 (more acetate)', title: '1 : 5 acid : acetate', ha: 1, a: 5 }
];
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
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'The Flat Middle of a Curve',
          body: 'On acetic acid’s titration curve, the pH rose very slowly through the middle, right where both acetic acid ($\\ce{CH3COOH}$) and acetate ($\\ce{CH3COO-}$) sat together in the flask.'
        },
        {
          title: 'Water vs. the Mixture',
          body: 'Compare plain water with that mixture of acetic acid and acetate. Predict which flask’s pH changes more when strong acid is added.'
        }
      ],
      body: 'Compare plain water with a mixture of acetic acid and acetate. Predict which flask’s pH changes more when strong acid is added.'
    },
    prompt: 'Predict: If the same acid goes into water and into a mixture of acetic acid and acetate, which pH will change more?',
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
    reward: { log: 'Prediction recorded.', title: 'Prediction Recorded', body: 'Now add the same acid to both flasks and see.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-pour',
    title: 'The Same Acid, Two Flasks',
    choice: { slot: 'pick', options: ['p-water', 'p-mix', 'p-same'] },
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Shifting Equilibrium',
          see: 'le-chatelier-bounce',
          body: 'In $\\ce{CH3COOH + H2O <=> CH3COO- + H3O+}$, adding extra $\\ce{H3O+}$ disturbs equilibrium, so the reaction shifts left (toward $\\ce{CH3COOH}$) to use up the extra $\\ce{H3O+}$. That rule is Le Chatelier’s principle.'
        },
        {
          title: 'Test Both Flasks',
          body: 'Add acid to both flasks and watch whether the added $\\ce{H3O+}$ stays free or reacts with acetate.'
        }
      ],
      body: 'When extra $\\ce{H3O+}$ disturbs equilibrium, Le Chatelier’s principle shifts the reaction left to consume it. Add acid to both flasks and compare their pH changes.'
    },
    get prompt() { return guessLine('Which flask’s pH changes more when acid is added?', recall(QUEST_KEY)); },
    widget,
    table: phTable({
      ...answers([['p-water', GUESS.water], ['p-mix', GUESS.mix], ['p-same', GUESS.same]], { x: 65, y: 34 }),
      fixtures: pairOf({ title: 'Water', water: 4 }, { title: MIXED, ...MIX })
    }, PAIR),
    hints: [
      'Add acid once to each flask and read both pH values.',
      'Compare how far each pH moved from where it started.',
      'Watch whether the added $\\ce{H3O+}$ is still there after adding acid.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-water') return { ok: true };
      return { ok: false, msg: `Adding acid once takes the water from pH ${fmt(ph(0, 0), 2)} to ${fmt(ph(0, 0, 1), 2)}, and the mixture from ${fmt(ph(2, 2), 2)} to ${fmt(ph(2, 2, 1), 2)}.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const verdict = g === 'water' ? 'Your prediction was right. ' : g ? 'Not what you predicted. ' : '';
      return {
        log: 'The pH of the water moved far more.',
        title: 'A Buffer',
        body: `${verdict}Water fell to pH ${fmt(ph(0, 0, 1), 2)}, the mixture only to ${fmt(ph(2, 2, 1), 2)}. Because $\\ce{CH3COOH + H2O <=> CH3COO- + H3O+}$ runs both ways, Le Chatelier’s principle shifts it left to consume added $\\ce{H3O+}$, making a buffer.`,
        model: { type: 'verdigris-scene', scene: 'water-or-buffer' }
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-roles',
    title: 'Two Jobs',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Resisting Acid and Base',
          body: 'A buffer resists both added acid and added base because it holds two partners. Add acid and then add base to see which molecule handles each one.'
        }
      ],
      body: 'A buffer holds two partners so it can resist both acid and base. Add each one to see which molecule reacts.'
    },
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
      'Add acid and watch where the $\\ce{H+}$ goes, then add base and watch again.',
      'Compare the species in the particle view before and after adding acid or base.',
      'One of the two molecules can donate an $\\ce{H+}$, and the other can accept one.'
    ],
    check(state) {
      const a = pieceIn(state.table, 'acid'); const b = pieceIn(state.table, 'base');
      if (!a || !b) return { ok: false, notYet: true, msg: 'Put a card in both slots.' };
      if (a.id === 'c-acetate' && b.id === 'c-acid') return { ok: true };
      return { ok: false, msg: 'Adding acid turns one $\\ce{CH3COO-}$ into $\\ce{CH3COOH}$. Adding base turns one $\\ce{CH3COOH}$ into $\\ce{CH3COO-}$.' };
    },
    reward: {
      log: 'Acetate took the added acid, and acetic acid took the added base.',
      title: 'One for Each',
      body: 'In $\\ce{CH3COOH + H2O <=> CH3COO- + H3O+}$, Le Chatelier’s principle shifts equilibrium left when acid adds $\\ce{H3O+}$ (acetate consumes it), and right when base ($\\ce{OH-}$) removes $\\ce{H3O+}$ (acetic acid replaces it). Both keep pH steady.',
      model: { type: 'verdigris-scene', scene: 'buffer-both' }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-ratios',
    title: 'Comparing Buffer Ratios',
    choice: { slot: 'pick', options: RATIOS.map(r => `p-${r.id}`) },
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Testing Three Ratios',
          body: 'Because acetate absorbs acid and acetic acid absorbs base, a buffer needs enough of both. Compare three different ratios to see which holds steady against both added acid and added base.'
        }
      ],
      body: 'Compare three ratios of acetic acid to acetate to see which holds its pH steadiest against both added acid and added base.'
    },
    prompt: 'Which ratio of acetic acid to acetate holds its pH steadiest against both added acid and added base?',
    widget,
    table: phTable({
      ...answers(RATIOS.map(r => [`p-${r.id}`, r.name]), { x: 88, y: 34 }),
      fixtures: RATIOS.map((r, i) => flaskAt(r.id, 30 + i * 58, 2, {
        title: r.title, ha: r.ha, a: r.a, cols: 2, rows: 3, w: 56, reagent: 'both', maxPour: 4
      }).fixture)
    }, { w: 176, h: 88 }),
    hints: [
      'Add acid to each flask, undo it, then add base to each flask.',
      'Compare how far each flask’s pH moves with acid and with base.',
      'Watch which flask runs out of acetic acid or acetate first.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-r11') return { ok: true };
      if (c.id === 'p-r51') {
        const p0 = ph(5, 1); const pa = ph(5, 1, 1);
        return { ok: false, msg: `Adding acid once drops the 5 : 1 flask from pH ${fmt(p0, 2)} to ${fmt(pa, 2)}, a change of ${fmt(Math.abs(pa - p0), 2)}.` };
      }
      const p0 = ph(1, 5); const pb = ph(1, 5, 0, 1);
      return { ok: false, msg: `Adding base once raises the 1 : 5 flask from pH ${fmt(p0, 2)} to ${fmt(pb, 2)}, a change of ${fmt(Math.abs(pb - p0), 2)}.` };
    },
    reward: {
      log: 'Equal amounts of acetic acid and acetate held steadiest against both acid and base.',
      title: 'Comparing Ratios',
      body: 'A 1 : 1 ratio has plenty of both acetic acid and acetate, so its pH moves only 0.30 either way. Lopsided ratios (5 : 1 or 1 : 5) quickly run out of their scarcer component.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-hh',
    title: 'The pH of a Buffer',
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Solving for Buffer pH',
          body: 'Write $\\ce{HA}$ for the acid form (with $\\ce{H+}$) and $\\ce{A-}$ for its conjugate base (without $\\ce{H+}$, even if neutral like $\\ce{NH3}$). Rearrange $K_a = \\frac{[\\ce{H3O+}][\\ce{A-}]}{[\\ce{HA}]}$ to isolate $[\\ce{H3O+}]$.'
        },
        {
          title: 'The Henderson–Hasselbalch Equation',
          body: 'Taking $-\\log$ of both sides uses $-\\log(ab) = -\\log a - \\log b$ and $-\\log(\\frac{x}{y}) = +\\log(\\frac{y}{x})$ to give $\\text{pH} = \\text{p}K_a + \\log\\frac{[\\ce{A-}]}{[\\ce{HA}]}$. Follow the example using formic acid and its base, formate ($\\text{p}K_a = 3.745$).'
        }
      ],
      body: 'You can find a buffer’s pH with the Henderson–Hasselbalch equation. Here is how it comes from $K_a$ for formic acid.',
      worked: {
        find: 'The pH of a buffer with twice as much formate as formic acid.',
        key: [['\\ce{HA}', 'the weak acid'], ['\\ce{A-}', 'its conjugate base']],
        steps: [
          { tex: 'K_a = \\frac{[\\ce{H3O+}][\\ce{A-}]}{[\\ce{HA}]}', say: 'Start from the $K_a$ of the acid.' },
          { tex: '[\\ce{H3O+}] = \\hl{K_a \\times \\frac{[\\ce{HA}]}{[\\ce{A-}]}}', say: 'Move everything but $[\\ce{H3O+}]$ to the other side.' },
          { tex: '\\text{pH} = \\hl{\\text{p}K_a + \\log\\frac{[\\ce{A-}]}{[\\ce{HA}]}}', say: 'Take the negative log of both sides; the minus sign flips the fraction. This is the Henderson–Hasselbalch equation.' },
          { tex: `\\text{pH} = ${fmt(pOf(ACIDS.formic.Ka), 3)} + \\log\\frac{2}{1} = \\hl{${fmt(pOf(ACIDS.formic.Ka) + Math.log10(2), 2)}}`, say: 'Because both share one flask volume, the volume cancels and molecule counts give the ratio.' }
        ]
      }
    },
    prompt: 'What is the pH of this buffer flask?',
    widget,
    entry: { id: 'ph', label: 'pH', unit: '' },
    table: phTable({
      fixtures: [flaskAt('fm', 54, 2, { title: `Acetic acid and acetate, ${pKaLine}`, ...TYPED, cols: 2, w: 104, meter: 'unknown', pour: false }).fixture]
    }, { w: 108, h: 69 }),
    hints: [
      'Count the acetate ($\\ce{CH3COO-}$) and acetic acid ($\\ce{CH3COOH}$) molecules in the flask.',
      'Because both share the same volume, the ratio of molecule counts equals $\\frac{[\\ce{A-}]}{[\\ce{HA}]}$.',
      'Put $\\text{p}K_a$ and the counts into $\\text{pH} = \\text{p}K_a + \\log\\frac{[\\ce{A-}]}{[\\ce{HA}]}$, with acetate on top.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ph');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      const want = PKA + Math.log10(TYPED.a / TYPED.ha);
      if (Math.abs(v - want) <= TOL_PH) return { ok: true };
      if (Math.abs(v - (2 * PKA - want)) <= TOL_PH) return { ok: false, msg: `pH ${fmt(v, 2)} would fit 3 acetic acid and 1 acetate. This flask holds 1 acetic acid and 3 acetate.` };
      if (Math.abs(v - PKA) <= TOL_PH) return { ok: false, msg: `pH ${fmt(v, 2)} would fit equal amounts of acetic acid and acetate. This flask holds 1 acetic acid and 3 acetate.` };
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
      parts: [
        {
          title: 'Choosing a Ratio for a Target pH',
          body: 'Run the Henderson–Hasselbalch equation backwards to find the ratio of base to acid (any matching whole-number counts on the dials work). A negative difference gives a ratio below 1, meaning less base than acid (for example, $10^{-0.60} = 0.25 = \\frac{1}{4}$).'
        }
      ],
      body: 'To reach a chosen pH, run the Henderson–Hasselbalch equation backwards.',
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
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Making Acetate Inside the Flask',
          body: 'You do not need acetate on the shelf to make an acetate buffer. Adding strong base ($\\ce{NaOH}$) converts acetic acid molecules straight into acetate.'
        },
        {
          title: 'Aiming for $\\text{p}K_a$',
          body: 'Each press of Add base supplies one $\\ce{OH-}$ to convert one acetic acid molecule into acetate. Stop once the counts match so that $\\text{pH} = \\text{p}K_a$.'
        }
      ],
      body: 'You can make a buffer from acetic acid alone by adding $\\ce{NaOH}$, which turns some acid into acetate. Stop when $\\text{pH} = \\text{p}K_a$.'
    },
    prompt: 'How much $\\ce{NaOH}$ should be added to reach $\\text{pH} = \\text{p}K_a$?',
    widget,
    table: phTable({
      fixtures: [flaskAt('fm', 54, 2, { title: 'Acetic acid', ha: MAKE, cols: 2, w: 104, reagent: 'base', meter: false, pKa: pKaLine }).fixture]
    }, { w: 108, h: 69 }),
    hints: [
      'Add $\\ce{NaOH}$ once and watch what the $\\ce{OH-}$ turns an acetic acid molecule into.',
      'Compare the number of acetic acid and acetate molecules after each addition of $\\ce{NaOH}$.',
      'Work out what the ratio of the two must be for $\\log\\frac{[\\ce{A-}]}{[\\ce{HA}]}$ to be zero.'
    ],
    check(state) {
      const r = mixRead(state.table, 'fm');
      if (!r.pours) return { ok: false, notYet: true, msg: 'Add some $\\ce{NaOH}$ first.' };
      if (r.HA === r.A) return { ok: true };
      return { ok: false, msg: `The flask now holds ${r.HA} acetic acid and ${r.A} acetate, which gives pH ${fmt(r.pH, 2)}.` };
    },
    get reward() {
      return {
        log: 'Using up half of the acid made the buffer.',
        title: 'Half the Acid',
        body: `Each $\\ce{OH-}$ turned one acetic acid into acetate, leaving equal amounts at pH ${fmt(PKA, 2)} (the $\\text{p}K_a$). This matches the half-equivalence point of a titration.`,
        math: {
          find: 'The pH when half of the acetic acid has become acetate.',
          steps: [
            { tex: '\\ce{CH3COOH + OH- -> CH3COO- + H2O}', say: 'Each $\\ce{OH-}$ turns one acetic acid into one acetate.' },
            { tex: '\\frac{[\\ce{CH3COO-}]}{[\\ce{CH3COOH}]} = \\frac{2}{2} = \\hl{1}', say: 'After adding 2 $\\ce{OH-}$, 2 of the 4 molecules are acetate and 2 are still acid.' },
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
    briefing: {
      speaker: 'Vess',
      parts: [
        {
          title: 'Testing Resistance to Both',
          body: 'Test all three flasks with both acid and base to see which one resists pH changes in both directions.'
        }
      ],
      body: 'Any weak acid paired with its conjugate base forms a buffer. Test all three flasks with both acid and base.'
    },
    prompt: 'Which of these three flasks holds a buffer?',
    widget,
    table: phTable({
      ...answers(TRIO.map(f => [`p-${f.id}`, f.name]), { x: 88, y: 34 }),
      fixtures: TRIO.map((f, i) => flaskAt(f.id, 30 + i * 58, 2, {
        title: f.name, ha: f.ha, a: f.a, Ka: f.Ka, acid: f.acid, base: f.base, cols: 2, rows: 3, w: 56, reagent: 'both'
      }).fixture)
    }, { w: 176, h: 88 }),
    hints: [
      'Add acid to each flask, undo it, then add base.',
      'Compare how far each pH moves with acid and with base.',
      'Look for a flask that has something to react with both.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      const f = TRIO.find(x => `p-${x.id}` === c.id);
      if (f.id === 'fb') return { ok: true };
      const [what, to] = f.a ? ['base', ph(f.ha, f.a, 0, 1)] : ['acid', ph(f.ha, f.a, 1)];
      return { ok: false, msg: `Adding ${what} once takes the ${f.name.toLowerCase()} flask from pH ${fmt(ph(f.ha, f.a), 2)} to ${fmt(to, 2)}, and nothing in it reacts with the ${what}.` };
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
  [pour('r11'), pourBase('r11'), put('p-r11', 'slot:pick')],
  [{ type: { entry: 'ph', value: '5.22' } }],
  [dial('fb', 'ha', 2), dial('fb', 'a', 1)],
  [pour('fm'), pour('fm')],
  [pour('fb'), pourBase('fb'), put('p-fb', 'slot:pick')]
];

export const MISSES = [
  [],
  [pour('fw'), pour('fm'), put('p-mix', 'slot:pick')],
  [pour('fm'), put('c-acid', 'slot:acid'), put('c-acetate', 'slot:base')],
  [pour('r51'), put('p-r51', 'slot:pick')],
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

export const CHECKS = { ph, MIX, TYPED, TARGET, TARGET_PH, MAKE, TOL_PH, RATIOS, TRIO, U, GUESS };
