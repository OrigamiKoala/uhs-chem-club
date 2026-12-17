/**
 * boss-leach.js — Learn world 9 elite: THE LEACH.
 *
 * The Fifth Guild's sump pump at the pump house of the acid marsh. It draws from five intake vats and calls every vat "acid" without
 * measuring any of them. Each of its five phases puts the TABLETOP of a bench the player has worked back in front of them, on the ph kit
 * (`table/kits/ph.js`), with a NEW case on the table and the Leach standing in the table's corner, watching it. Each phase is a different
 * tool and ONE decision:
 *
 *   1  the scale flasks   which of three flasks is neutral, when one reads 7.00 and two read 6.51      (bench 2, warm water)
 *   2  the weak acids     rank three acids that differ in strength and in strength of flask by pH      (bench 3, the windows)
 *   3  the salts          sort three salt solutions into acidic, neutral and basic                    (bench 5, the meter)
 *   4  the burette        pick the dye for a base titrated with an acid                                (bench 6, the dyes)
 *   5  the mixing flask   type the ratio of acetate to acetic acid that gives pH 5.10                  (bench 7, Henderson-Hasselbalch)
 *
 * The fight keeps every rule a bench stage keeps. A phase prompt states the objective and never the route. A hint rung is one sentence and
 * never the answer; rung 1 names the control. A refusal names what the table shows, never the rule. Nothing blocks a correct commit. A
 * miss costs one point of Integrity and three knock the table back, with every reading and hint still kept. The foe is the Leach itself,
 * in the corner pad of each table (`table/layout.js` `FOE_PAD`): it only observes, and a boss phase never declares a field stage or a
 * prediction.
 *
 * Every figure is `engine/phdata.js`; the numbers a stage grades against are the planners', never typed twice. Clearing the last phase
 * files the Case File clue `clue_verdigris_leach`. The boss pays no XP.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { session } from '../../../session.js';
import {
  phTable, selectorFixture, plaqueFixture, note, tag, pieceIn, dialValue, flaskFixture, scaleFlask, scaleMeter, buretteFixture, buretteRead, mixFixture,
  flaskSol, windowOf, concText, strengthText
} from '../../table/kits/ph.js';
import { meterPiece } from '../../table/kits/ph.js';
import {
  ACIDS, BASES, INDICATORS, scaleSolution, bufferState, ratioForPH, pOf, fmt, sci, titrationML, equivalenceML, indicatorWindowML,
  indicatorEndsAtEquivalence
} from '../../engine/phdata.js';
import { markFights } from '../../table/near.js';

export const meta = { stageCount: 5 };

export const BUILDS_ON = [
  'unit09/q2-scale', 'unit09/q3-weak', 'unit09/q5-salts', 'unit09/q6-titrate', 'unit09/q7-buffer'
];

export const CLUE_ID = 'clue_verdigris_leach';
const SPEAKER = 'Vess';

/** Every key on these tables says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/** The Leach, as every phase's foe: one body, watching the table. On a table it reads no probe, it only observes. */
const LEACH_FOE = [{ id: 'leach', label: 'The Leach' }];

const widget = { type: 'table', label: 'The bench' };

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const within = (v, want, tol) => Math.abs(v - want) <= tol;
const mL1 = v => (Math.round(v * 10) / 10).toFixed(1);

/* ------------------------------------------------------------------
   THE FIGURES (inputs; every figure shown or graded is the planners')
   ------------------------------------------------------------------ */

// Phase 1: three flasks, each at the temperature it is labelled with. Water at 60 °C and a very dilute acid at 25 °C both read 6.51; a very
// dilute base at 60 °C reads 7.00.
const P1_FLASKS = [
  { id: 'a', label: 'HCl, 25 °C', name: 'hydrochloric acid', solute: { id: 'hcl', c: 2.8e-7, T: 25 } },
  { id: 'w', label: 'Water, 60 °C', name: 'water', solute: { id: 'water', c: 0, T: 60 } },
  { id: 'b', label: 'NaOH, 60 °C', name: 'sodium hydroxide', solute: { id: 'naoh', c: 8.6e-7, T: 60 } }
];
const P1_PICK = 2;
const p1Sol = f => scaleSolution(f.solute);

// Phase 2: three weak acids at different strengths. The meter reads the first flask only.
const P2_FLASKS = [
  { key: 'acetic', name: 'Acetic acid', solute: { id: 'acetic', c: 0.10 }, meter: true },
  { key: 'hf', name: 'Hydrofluoric acid', solute: { id: 'hf', c: 0.0010 }, meter: false },
  { key: 'formic', name: 'Formic acid', solute: { id: 'formic', c: 0.050 }, meter: false }
];
const p2PH = f => flaskSol({ solute: f.solute }).pH;
const P2_WANT = [...P2_FLASKS].sort((a, b) => p2PH(a) - p2PH(b)).map(f => f.key);

// Phase 3: three new salts.
const P3_SALTS = [
  { key: 'nh4no3', solute: { id: 'nh4', c: 0.20 }, name: 'Ammonium nitrate' },
  { key: 'na2co3', solute: { id: 'carbonate', c: 0.10 }, name: 'Sodium carbonate' },
  { key: 'kcl', solute: { id: 'kcl', c: 0.10 }, name: 'Potassium chloride' }
];
const KINDS = ['acidic', 'neutral', 'basic'];
const kindOf = pH => (pH < 6.995 ? 0 : pH > 7.005 ? 2 : 1);
const p3PH = s => flaskSol({ solute: s.solute }).pH;

// Phase 4: ammonia titrated with hydrochloric acid (equivalence acidic).
const P4_SPEC = { analyte: { type: 'weakBase', Kb: BASES.nh3.Kb }, c0: 0.100, V0: 25, ct: 0.100 };
const DYES = ['methylOrange', 'methylRed', 'bromothymol', 'phenolphthalein'];
const P4_RIGHT = DYES.filter(id => indicatorEndsAtEquivalence(P4_SPEC, INDICATORS[id]));

// Phase 5: a buffer of acetic acid and acetate for a pH of 5.10.
const U = 1e-4;
const KA = ACIDS.acetic.Ka;
const P5_TARGET = 5.10;
const P5_REF = [{ ha: 100, a: 100 }, { ha: 10, a: 100 }];
const P5_TOL = 0.03;
const p5PH = (ha, a) => bufferState({ Ka: KA, nHA: ha * U, nA: a * U, V: 0.1 }).pH;
const P5_PKA = pOf(KA);

/* ------------------------------------------------------------------
   THE FIVE PHASES
   Each keeps the top-right corner clear for the foe (the last 23.5 units of the table, down to y 23.5).
   ------------------------------------------------------------------ */

function flaskAt(builder, id, x, top, o) {
  const probe = builder(id, { x, y: 0 }, o);
  return builder(id, { x, y: top + probe.size.h / 2 }, o);
}

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 'p1-neutral',
    title: 'Phase 1 · The Warm Flasks',
    choice: { slot: 'pick', options: ['p-hcl', 'p-water', 'p-naoh'] },
    prompt: 'Which flask is neutral?',
    widget,
    table: (() => {
      const f = P1_FLASKS.map((x, i) => flaskAt(scaleFlask, `f${i + 1}`, 23 + i * 44, 2, { solute: x.solute, label: x.label, w: 42, window: 44, legend: false, lens: true, lensOnMeter: true }));
      return phTable({
        pieces: [
          scaleMeter('meter', { x: 146, y: 54 }, 'pH'),
          tag('p-hcl', 'Hydrochloric acid', { x: 24, y: 18 }),
          tag('p-water', 'Water', { x: 56, y: 18 }),
          tag('p-naoh', 'Sodium hydroxide', { x: 88, y: 18 })
        ],
        fixtures: f.map(x => x.fixture),
        zones: { slots: [...f.map(x => x.slot), { id: 'pick', label: 'Answer', at: { x: 56, y: 34 }, size: { w: 20, h: 12 } }] }
      }, { w: 160, h: 86 });
    })(),
    foes: LEACH_FOE,
    encounter: {
      species: 'the leach',
      act: 'Commit Flask',
      intent: 'The Leach holds three flasks up to its meter, each at a temperature of its own.'
    },
    hints: [
      'Look at each flask’s pH and ion counter ($\\ce{H3O+}$ vs $\\ce{OH-}$).',
      'Compare each flask’s $\\ce{H3O+}$ and $\\ce{OH-}$ concentrations on the ion counter.',
      'Neutral means $[\\ce{H3O+}]$ equals $[\\ce{OH-}]$, even when temperature shifts pH away from 7.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-water') return { ok: true };
      const idx = c.id === 'p-hcl' ? 0 : 2;
      const f = P1_FLASKS[idx]; const s = p1Sol(f);
      return { ok: false, msg: `The ${f.name} flask reads ${fmt(s.pH, 2)}, with ${sci(s.h, 2)} M $\\ce{H3O+}$ and ${sci(s.oh, 2)} M $\\ce{OH-}$.` };
    },
    get reward() {
      const w = p1Sol(P1_FLASKS[1]); const b = p1Sol(P1_FLASKS[2]);
      return {
        log: 'Only the warm water held equal $\\ce{H3O+}$ and $\\ce{OH-}$.',
        title: 'Neutral Is Equal Amounts',
        body: `Both warm water and the dilute acid read pH ${fmt(w.pH, 2)}, while the warm base read ${fmt(b.pH, 2)}, yet only warm water held equal $\\ce{H3O+}$ and $\\ce{OH-}$. Neutral means equal ions, not pH 7.`
      };
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 'p2-acids',
    title: 'Phase 2 · The Three Acids',
    prompt: 'Order these three acid solutions from lowest pH to highest pH.',
    widget,
    table: (() => {
      const f = P2_FLASKS.map((x, i) => flaskAt(flaskFixture, `f${i + 1}`, 24 + i * 46, 2, { solute: x.solute, label: x.name, w: 44, window: 18, meter: x.meter, showCount: true }));
      return phTable({
        pieces: [
          meterPiece('meter', { x: 116, y: 42 }),
          ...P2_FLASKS.map((x, i) => tag(`c-${x.key}`, x.name, { x: 28 + i * 42, y: 84 }))
        ],
        fixtures: f.map(x => x.fixture),
        zones: { slots: f.map(x => x.slot).filter(Boolean), rail: { at: { x: 70, y: 61 }, size: { w: 136, h: 14 }, first: 'Lowest pH', last: 'Highest pH', items: [], start: [] } }
      }, { w: 166, h: 94 });
    })(),
    foes: LEACH_FOE,
    encounter: {
      species: 'the leach',
      act: 'Commit Order',
      intent: 'The Leach draws three acids from three vats, each at a concentration of its own.'
    },
    hints: [
      'Look at each flask’s concentration and ionized count in its window.',
      'Compare both the concentration and the fraction ionized in each flask.',
      'Lower pH means higher $[\\ce{H3O+}]$, which depends on concentration times fraction ionized.'
    ],
    check(state) {
      const order = state.table.zones.rail.order.map(id => id.slice(2));
      if (order.length < P2_WANT.length) return { ok: false, notYet: true, msg: `Put all ${P2_WANT.length} cards on the rail.` };
      if (order.join() === P2_WANT.join()) return { ok: true };
      const rank = k => P2_WANT.indexOf(k);
      const k = order.findIndex((id, i) => i > 0 && rank(order[i - 1]) > rank(id));
      if (k < 1) return { ok: false, msg: 'Check the order of the cards on the rail.' };
      const f = key => P2_FLASKS.find(x => x.key === key);
      const say = key => { const x = f(key); const w = windowOf({ solute: x.solute }); return `${x.name.toLowerCase()} has ${w.ionized} of ${w.units} ionized at ${concText(x.solute.c)}`; };
      return { ok: false, msg: `${f(order[k - 1]).name} sits left of ${f(order[k]).name.toLowerCase()}: ${say(order[k - 1])}, while ${say(order[k])}.` };
    },
    get reward() {
      const p = Object.fromEntries(P2_FLASKS.map(x => [x.key, fmt(p2PH(x), 2)]));
      return {
        log: 'The most dilute acid had the largest share of ions, not the lowest pH.',
        title: 'Concentration vs. Share Ionized',
        body: `Formic acid is pH ${p.formic}, acetic acid ${p.acetic}, and hydrofluoric acid ${p.hf}. $\\ce{HF}$ had the largest share of molecules split into ions, but it was the most dilute, so it made the least $\\ce{H3O+}$ overall.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 'p3-salts',
    title: 'Phase 3 · The Salt Vats',
    prompt: 'Which salt solutions are acidic, which neutral and which basic?',
    widget,
    table: (() => {
      const probe = flaskFixture('p', { x: 0, y: 0 }, { solute: P3_SALTS[0].solute, w: 40, window: 12, legend: false, waterNote: false, units: 120, cols: 12, meter: true });
      const fl = P3_SALTS.map((s, i) => flaskFixture(`f${i + 1}`, { x: 22 + i * 44, y: 2 + probe.size.h / 2 }, { solute: s.solute, label: s.name, w: 40, window: 12, legend: false, waterNote: false, units: 120, cols: 12, meter: true }));
      const trays = [['acidic', 'Acidic', 23], ['neutral', 'Neutral', 68], ['basic', 'Basic', 113]].map(([id, label, x]) => ({ id, label, at: { x, y: 78 }, size: { w: 42, h: 28 }, cell: 40, cellH: 10 }));
      return phTable({
        pieces: [meterPiece('meter', { x: 158, y: 36 }), ...P3_SALTS.map((s, i) => tag(`c-${s.key}`, s.name, { x: 22 + i * 44, y: 50 }))],
        fixtures: [...fl.map(f => f.fixture), plaqueFixture('parents', 'Strong acids and bases', { x: 158, y: 74 }, ['Acids: $\\ce{HCl}$, $\\ce{HNO3}$', 'Bases: $\\ce{NaOH}$, $\\ce{KOH}$'], { w: 44 })],
        zones: { trays, slots: fl.filter(f => f.slot).map(f => f.slot) }
      }, { w: 184, h: 98 });
    })(),
    foes: LEACH_FOE,
    encounter: {
      species: 'the leach',
      act: 'Commit Sort',
      intent: 'The Leach pours three salts into its vats and calls them all safe.'
    },
    hints: [
      'Look at the salt flasks’ pH readings and the plate of strong acids and bases.',
      'Compare each flask’s reading with the ions listed on the plate.',
      'Ions that came from a strong acid or a strong base leave water neutral; an ion that came from a weak acid or weak base shifts the pH.'
    ],
    check(state) {
      const t = state.table;
      const where = Object.fromEntries(P3_SALTS.map(s => [s.key, t.pieces[`c-${s.key}`].zone]));
      if (Object.values(where).some(z => !z || !z.startsWith('tray:'))) return { ok: false, notYet: true, msg: 'Drag every card into a tray.' };
      for (const s of P3_SALTS) {
        const pH = p3PH(s);
        if (where[s.key] === `tray:${KINDS[kindOf(pH)]}`) continue;
        return { ok: false, msg: `The meter on ${s.name.toLowerCase()} reads ${fmt(pH, 2)}.` };
      }
      return { ok: true };
    },
    get reward() {
      const p = Object.fromEntries(P3_SALTS.map(s => [s.key, fmt(p3PH(s), 2)]));
        return {
          log: 'Ammonium nitrate read acidic and sodium carbonate read basic.',
          title: 'Salts of Weak Acids and Bases',
          body: `Ammonium nitrate is acidic (${p.nh4no3}), sodium carbonate is basic (${p.na2co3}), and potassium chloride is neutral (${p.kcl}). Only ions that came from a weak acid or a weak base react with water.`
        };
      }
    },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 'p4-dye',
    title: 'Phase 4 · The Dosing Run',
    choice: { slot: 'dye', options: ['c-methylOrange', 'c-methylRed', 'c-bromothymol', 'c-phenolphthalein'] },
    prompt: 'When $\\ce{HCl}$ is poured into the ammonia flask, which indicator changes color at equivalence?',
    widget,
    table: phTable({
      pieces: DYES.map((id, i) => tag(`c-${id}`, INDICATORS[id].name[0].toUpperCase() + INDICATORS[id].name.slice(1), { x: 30 + (i % 2) * 34, y: 14 + Math.floor(i / 2) * 20 })),
      fixtures: [
        buretteFixture('bur', { x: 64, y: 45 }, {
          samples: [{ title: 'Ammonia', sub: ['25.0 mL, 0.10 M', 'tube: hydrochloric acid'], ...P4_SPEC, meter: true }], cap: 40, rack: DYES, w: 124, h: 86
        })
      ],
      zones: { slots: [{ id: 'dye', label: 'Answer', at: { x: 96, y: 24 }, size: { w: 28, h: 14 } }] }
    }, { w: 152, h: 90 }),
    foes: LEACH_FOE,
    encounter: {
      species: 'the leach',
      act: 'Commit Indicator',
      intent: 'The Leach doses a vat of ammonia from a tube of acid.'
    },
    hints: [
      'Watch the pH readout and the four indicator tubes as $\\ce{HCl}$ is poured.',
      'Compare the volume where each indicator changes color with the equivalence volume.',
      'Look for the indicator that changes color right across the steep pH drop at equivalence.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'dye');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      const id = card.id.slice(2);
      if (P4_RIGHT.includes(id)) return { ok: true };
      const w = indicatorWindowML(P4_SPEC, INDICATORS[id]);
      return { ok: false, msg: `The ${INDICATORS[id].name} tube changed colour between ${mL1(w.from)} mL and ${mL1(w.to)} mL.` };
    },
    get reward() {
      const eq = equivalenceML(P4_SPEC);
      const pH = titrationML(P4_SPEC, eq);
      return {
        log: 'Methyl red turned over at the steep fall.',
        title: 'An Indicator for a Base',
        body: `Ammonia reached equivalence at ${mL1(eq)} mL and pH ${fmt(pH, 2)}. Methyl red changes color right through that pH, making it the right indicator.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 'p5-ratio',
    title: 'Phase 5 · The Mixing Flask',
    prompt: `What ratio of acetate to acetic acid gives a pH of ${fmt(P5_TARGET, 2)}?`,
    widget,
    entry: { id: 'ratio', label: 'Acetate per acetic acid', unit: '' },
    table: (() => {
      const a = flaskAt(mixFixture, 'f1', 29, 2, { title: '100 acetic acid, 100 acetate', ...P5_REF[0], pour: false, w: 54, rows: 12 });
      const b = flaskAt(mixFixture, 'f2', 87, 2, { title: '10 acetic acid, 100 acetate', ...P5_REF[1], pour: false, w: 54, rows: 12 });
      return phTable({
        fixtures: [a.fixture, b.fixture, plaqueFixture('plate', 'Acetic acid', { x: 58, y: 69 }, [`$\\text{p}K_a = ${fmt(P5_PKA, 2)}$`, `Target pH ${fmt(P5_TARGET, 2)}`, '$\\text{pH} = \\text{p}K_a + \\log(\\text{ratio})$'], { w: 112 })]
      }, { w: 140, h: 84 });
    })(),
    foes: LEACH_FOE,
    encounter: {
      species: 'the leach',
      act: 'Commit Ratio',
      intent: 'The Leach mixes acid and salt in a flask and wants it held at one pH.'
    },
    hints: [
      'Look at the $\\text{p}K_a$ and target pH on the plate alongside the two reference flasks.',
      'Compare the target pH with the $\\text{p}K_a$ to see whether you need more acetate or more acetic acid.',
      'Subtract $\\text{p}K_a$ from the target pH, then raise 10 to that power to get the ratio.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ratio');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field.' };
      if (!(v > 0)) return { ok: false, msg: 'A ratio of concentrations must be greater than zero.' };
      const got = p5PH(100, 100 * v);
      if (within(got, P5_TARGET, P5_TOL + 1e-9)) return { ok: true };
      return { ok: false, msg: `A flask with ratio ${v} ($\\frac{\\text{acetate}}{\\text{acetic acid}}$) reads ${fmt(got, 2)}, and the target is ${fmt(P5_TARGET, 2)}.` };
    },
    get reward() {
      const r = ratioForPH(P5_PKA, P5_TARGET);
      return {
        log: 'The ratio came from the distance above the $\\text{p}K_a$.',
        title: 'A Buffer to Order',
        body: `pH ${fmt(P5_TARGET, 2)} is ${fmt(P5_TARGET - P5_PKA, 2)} above the $\\text{p}K_a$, so the acetate-to-acetic-acid ratio is $10^{${fmt(P5_TARGET - P5_PKA, 2)}} = ${fmt(r, 2)}$.`
      };
    }
  }
];

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */

export const DEBRIEF = {
  speaker: SPEAKER,
  clueAwarded: CLUE_ID,
  sections: [
    {
      heading: 'What You Found',
      body: 'The Leach stops drawing and stands still. In its last vat is a sample the Fifth labeled only "acid", with nothing measured.'
    },
    {
      heading: 'Why It Is Worth It',
      body: 'Every phase tested what the Fifth ignored: whether a sample is neutral, how strong the acid is, which salt shifts pH, which indicator fits, and what buffer ratio holds.'
    },
    {
      heading: 'Next',
      body: 'The last vat goes into the Case File. The water was never only acid; someone stopped reading it.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const rail = order => order.map((id, i) => put(`c-${id}`, `rail:${i}`));

export const SOLUTIONS = [
  [put('meter', 'slot:f1.seat'), put('meter', 'slot:f2.seat'), put('p-water', 'slot:pick')],
  [put('meter', 'slot:f1.seat'), ...rail(P2_WANT)],
  [put('c-nh4no3', 'tray:acidic'), put('c-na2co3', 'tray:basic'), put('c-kcl', 'tray:neutral')],
  [{ run: 'bur' }, put('c-methylRed', 'slot:dye')],
  [typed('ratio', '2.27')]
];

/** A plausible wrong answer per phase. Each must be refused, and must say why. */
export const MISSES = [
  [put('meter', 'slot:f3.seat'), put('p-naoh', 'slot:pick')],
  [...rail(['hf', 'acetic', 'formic'])],
  [put('meter', 'slot:f1.seat'), put('c-nh4no3', 'tray:neutral'), put('c-na2co3', 'tray:basic'), put('c-kcl', 'tray:neutral')],
  [{ run: 'bur' }, put('c-bromothymol', 'slot:dye')],
  [typed('ratio', '0.44')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

/* ==================================================================
   THE GAME
   ================================================================== */

export function mount(container, ctx) {
  // Clearing the last phase files the clue. The boss pays no XP, so this is not a rail.
  const bossCtx = {
    ...ctx,
    reportComplete() {
      ctx.reportComplete();
      session.recordClue?.(DEBRIEF.clueAwarded);
    }
  };
  const runner = createRunner(container, bossCtx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() { /* the table is the stage; there are no keys or readouts to lay out */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the real tables. */
export const CHECKS = { P1_FLASKS, P1_PICK, P2_FLASKS, P2_WANT, P3_SALTS, P4_SPEC, DYES, P4_RIGHT, P5_TARGET, P5_REF, P5_TOL, strengthText };

markFights(STAGES);
