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
 *   5  the mixing flask   set the ammonium and ammonia that give pH 9.73                               (bench 7, Henderson-Hasselbalch)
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

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { session } from '../../../session.js';
import {
  phTable, plaqueFixture, tag, pieceIn, flaskFixture, scaleFlask, scaleMeter, buretteFixture, curveFixture, mixFixture, mixRead, flaskSol, concText
} from '../../table/kits/ph.js';
import { meterPiece } from '../../table/kits/ph.js';
import {
  BASES, INDICATORS, scaleSolution, bufferState, pOf, fmt, sciTex, titrationML, equivalenceML, indicatorWindowML,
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

// Phase 2: three weak acids at different strengths, and no meter: the pH comes from the concentration and the percent ionized.
const P2_FLASKS = [
  { key: 'acetic', name: 'Acetic acid', solute: { id: 'acetic', c: 0.10 } },
  { key: 'hf', name: 'Hydrofluoric acid', solute: { id: 'hf', c: 0.0010 } },
  { key: 'formic', name: 'Formic acid', solute: { id: 'formic', c: 0.050 } }
];
const p2PH = f => flaskSol({ solute: f.solute }).pH;
const P2_WANT = [...P2_FLASKS].sort((a, b) => p2PH(a) - p2PH(b)).map(f => f.key);

// Phase 3: three new salts.
const P3_SALTS = [
  { key: 'nh4no3', solute: { id: 'nh4', c: 0.20 }, name: 'Ammonium nitrate', ions: ['NH4+', 'NO3-'] },
  { key: 'na2co3', solute: { id: 'carbonate', c: 0.10 }, name: 'Sodium carbonate', ions: ['Na+', 'CO3-2'] },
  { key: 'kcl', solute: { id: 'kcl', c: 0.10 }, name: 'Potassium chloride', ions: ['K+', 'Cl-'] }
];
const KINDS = ['acidic', 'neutral', 'basic'];
const kindOf = pH => (pH < 6.995 ? 0 : pH > 7.005 ? 2 : 1);
const p3PH = s => flaskSol({ solute: s.solute }).pH;

// Phase 4: ammonia titrated with hydrochloric acid (equivalence acidic).
const P4_SPEC = { analyte: { type: 'weakBase', Kb: BASES.nh3.Kb }, c0: 0.100, V0: 25, ct: 0.100 };
const DYES = ['methylOrange', 'methylRed', 'bromothymol', 'phenolphthalein'];
const P4_RIGHT = DYES.filter(id => indicatorEndsAtEquivalence(P4_SPEC, INDICATORS[id]));

// Phase 5: ammonium and ammonia, 1 to 3.
const P5_KA = 1e-14 / BASES.nh3.Kb;
const P5_PKA = pOf(P5_KA);
const P5_MIX = { ha: 1, a: 3 };
const P5_TARGET = Math.round((P5_PKA + Math.log10(3)) * 100) / 100;
const P5_TOL = 0.05;
const p5PH = (ha, a) => bufferState({ Ka: P5_KA, nHA: ha * 1e-2, nA: a * 1e-2, V: 0.1 }).pH;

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
      const f = P1_FLASKS.map((x, i) => flaskAt(scaleFlask, `f${i + 1}`, 23 + i * 44, 2, { solute: x.solute, label: x.label, w: 42, window: 38, legend: false, lens: true, lensOnMeter: true }));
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
      'Set the meter under each flask and read everything it shows.',
      'Compare the $\\ce{H3O+}$ and the $\\ce{OH-}$ in each flask with each other.',
      'Remember what neutral means in terms of $\\ce{H3O+}$ and $\\ce{OH-}$, and that $K_w$ changes with temperature.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'p-water') return { ok: true };
      const idx = c.id === 'p-hcl' ? 0 : 2;
      const f = P1_FLASKS[idx]; const s = p1Sol(f);
      return { ok: false, msg: `The ${f.name} flask reads pH ${fmt(s.pH, 2)}, with $${sciTex(s.h, 2)}\\text{ M}$ $\\ce{H3O+}$ and $${sciTex(s.oh, 2)}\\text{ M}$ $\\ce{OH-}$.` };
    },
    get reward() {
      const w = p1Sol(P1_FLASKS[1]); const b = p1Sol(P1_FLASKS[2]);
      return {
        log: 'Only the warm water held equal $\\ce{H3O+}$ and $\\ce{OH-}$.',
        title: 'Neutral Is Equal Amounts',
        body: `The base read pH ${fmt(b.pH, 2)} but held more $\\ce{OH-}$ than $\\ce{H3O+}$. The warm water read ${fmt(w.pH, 2)} and held the same of each, so it is the neutral one.`,
        math: {
          find: 'The pH of neutral water at 60 °C.',
          steps: [
            { tex: `K_w = [\\ce{H3O+}][\\ce{OH-}] = ${sciTex(w.h * w.oh, 2)}`, say: 'Warmer water ionizes more, so $K_w$ is larger than it is at 25 °C.' },
            { tex: `[\\ce{H3O+}] = \\sqrt{${sciTex(w.h * w.oh, 2)}} = \\hl{${sciTex(w.h, 2)}\\text{ M}}`, say: 'In neutral water the two are equal, so each is the square root of $K_w$.' },
            { tex: `\\text{pH} = -\\log(${sciTex(w.h, 2)}) = \\hl{${fmt(w.pH, 2)}}`, say: 'At this temperature neutral is below 7.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 'p2-acids',
    title: 'Phase 2 · The Three Acids',
    prompt: 'Without a meter, which of these acid solutions has the lowest pH, and which the highest?',
    widget,
    table: (() => {
      const f = P2_FLASKS.map((x, i) => flaskAt(flaskFixture, `f${i + 1}`, 24 + i * 47, 2, { solute: x.solute, label: `${x.name}, ${concText(x.solute.c)}`, w: 45, window: 28, meter: false, units: 8, cols: 4, showPct: true }));
      return phTable({
        pieces: [
          ...P2_FLASKS.map((x, i) => tag(`c-${x.key}`, x.name, { x: 28 + i * 44, y: 80 }))
        ],
        fixtures: f.map(x => x.fixture),
        zones: { slots: f.map(x => x.slot).filter(Boolean), rail: { at: { x: 72, y: 60 }, size: { w: 138, h: 14 }, first: 'Lowest pH', last: 'Highest pH', items: [], start: [] } }
      }, { w: 166, h: 90 });
    })(),
    foes: LEACH_FOE,
    encounter: {
      species: 'the leach',
      act: 'Commit Order',
      intent: 'The Leach draws three acids from three flasks, each at a concentration of its own.'
    },
    hints: [
      'Read the concentration and the percent ionized of each flask.',
      'Work out how much $\\ce{H3O+}$ each acid makes from those two numbers.',
      'Multiply the concentration by the percent ionized; the most $\\ce{H3O+}$ gives the lowest pH.'
    ],
    check(state) {
      const order = state.table.zones.rail.order.map(id => id.slice(2));
      if (order.length < P2_WANT.length) return { ok: false, notYet: true, msg: `Put all ${P2_WANT.length} cards on the rail.` };
      if (order.join() === P2_WANT.join()) return { ok: true };
      const rank = k => P2_WANT.indexOf(k);
      const k = order.findIndex((id, i) => i > 0 && rank(order[i - 1]) > rank(id));
      if (k < 1) return { ok: false, msg: 'Check the order of the cards on the rail.' };
      const f = key => P2_FLASKS.find(x => x.key === key);
      const say = key => { const x = f(key); return `${x.name.toLowerCase()} is ${flaskSol({ solute: x.solute }).percent.toFixed(1)}% ionized at ${concText(x.solute.c)}`; };
      return { ok: false, msg: `${f(order[k - 1]).name} sits left of ${f(order[k]).name.toLowerCase()}: ${say(order[k - 1])}, while ${say(order[k])}.` };
    },
    get reward() {
      const p = Object.fromEntries(P2_FLASKS.map(x => [x.key, fmt(p2PH(x), 2)]));
      return {
        log: 'The acid with the largest share ionized did not have the lowest pH.',
        title: 'How Much, Not What Share',
        body: `Formic acid reads ${p.formic}, acetic acid ${p.acetic} and hydrofluoric acid ${p.hf}. More than half of the $\\ce{HF}$ is ionized, but there is so little of it that it makes the least $\\ce{H3O+}$.`,
        math: {
          find: 'The $\\ce{H3O+}$ each acid makes, and its pH.',
          steps: P2_WANT.map((key, k) => {
            const x = P2_FLASKS.find(q => q.key === key); const pc = flaskSol({ solute: x.solute }).percent; const c = x.solute.c;
            return {
              tex: `${c === 0.1 ? '0.10' : c === 0.05 ? '0.050' : '0.0010'}\\text{ M} \\times ${(pc / 100).toFixed(pc < 10 ? 3 : 2)} = \\hl{${sciTex(c * pc / 100, 2)}\\text{ M}},\\quad \\text{pH} = \\hl{${p[key]}}`,
              say: ['Formic acid: concentration times the share ionized gives $[\\ce{H3O+}]$.', 'Acetic acid has twice the concentration but a smaller share ionized.', 'Hydrofluoric acid has the largest share, taken from a very small concentration.'][k]
            };
          })
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 'p3-salts',
    title: 'Phase 3 · Salt Solutions',
    prompt: 'Which salt solutions are acidic, which neutral and which basic?',
    widget,
    table: (() => {
      const o = x => ({ solute: x.solute, label: x.name, w: 40, window: 24, ions: x.ions });
      const probe = flaskFixture('p', { x: 0, y: 0 }, o(P3_SALTS[0]));
      const fl = P3_SALTS.map((x, i) => flaskFixture(`f${i + 1}`, { x: 22 + i * 44, y: 2 + probe.size.h / 2 }, o(x)));
      const trays = [['acidic', 'Acidic', 23], ['neutral', 'Neutral', 68], ['basic', 'Basic', 113]].map(([id, label, x]) => ({ id, label, at: { x, y: 92 }, size: { w: 42, h: 38 }, cell: 40, cellH: 13.5, padY: 0.6 }));
      return phTable({
        pieces: [meterPiece('meter', { x: 158, y: 34 }), ...P3_SALTS.map((s, i) => tag(`c-${s.key}`, s.name, { x: 22 + i * 44, y: 62 }))],
        fixtures: [...fl.map(f => f.fixture), plaqueFixture('parents', 'Strong acids and bases', { x: 158, y: 92 }, ['Acids: $\\ce{HCl}$, $\\ce{HNO3}$', 'Bases: $\\ce{NaOH}$, $\\ce{KOH}$'], { w: 44 })],
        zones: { trays, slots: fl.filter(f => f.slot).map(f => f.slot) }
      }, { w: 184, h: 112 });
    })(),
    foes: LEACH_FOE,
    encounter: {
      species: 'the leach',
      act: 'Commit Sort',
      intent: 'The Leach dissolves three salts in its flasks and calls them all safe.'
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
          title: 'Which Ion Reacts',
          body: `$\\ce{NH4+}$ gives $\\ce{H+}$ to water, so ammonium nitrate reads ${p.nh4no3}. $\\ce{CO3^{2-}}$ takes $\\ce{H+}$ from water, so sodium carbonate reads ${p.na2co3}. Neither ion of potassium chloride does either: ${p.kcl}.`,
          model: { type: 'verdigris-scene', scene: 'give-take' }
        };
      }
    },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 'p4-dye',
    title: 'Phase 4 · The Titration',
    choice: { slot: 'dye', options: ['c-methylOrange', 'c-methylRed', 'c-bromothymol', 'c-phenolphthalein'] },
    prompt: 'When $\\ce{HCl}$ is titrated into the ammonia flask, which indicator changes color at equivalence?',
    widget,
    table: phTable({
      pieces: DYES.map((id, i) => tag(`c-${id}`, INDICATORS[id].name[0].toUpperCase() + INDICATORS[id].name.slice(1), { x: 30 + (i % 2) * 34, y: 14 + Math.floor(i / 2) * 20 })),
      fixtures: [
        buretteFixture('bur', { x: 41, y: 45 }, {
          samples: [{ title: 'Ammonia', sub: '25.0 mL, 0.100 M', ...P4_SPEC }], titrant: '$0.100\\text{ M}$ $\\ce{HCl}$', cap: 40, rack: DYES, rackBelow: true
        }),
        curveFixture('curve', { x: 125, y: 57 }, { burette: 'bur', series: [{ sample: 0, name: 'Ammonia' }], xMax: 40, mark: true, w: 84, h: 62 })
      ],
      zones: { slots: [{ id: 'dye', label: 'Answer', at: { x: 96, y: 24 }, size: { w: 28, h: 14 } }] }
    }, { w: 170, h: 90 }),
    foes: LEACH_FOE,
    encounter: {
      species: 'the leach',
      act: 'Commit Indicator',
      intent: 'The Leach titrates a flask of ammonia from a burette of acid.'
    },
    hints: [
      'Watch the pH readout and the four indicator tubes as $\\ce{HCl}$ is dispensed.',
      'Compare the volume where each indicator changes color with the equivalence volume.',
      'Look for the indicator that changes color right across the steep pH drop at equivalence.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'dye');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      const id = card.id.slice(2);
      if (P4_RIGHT.includes(id)) return { ok: true };
      const w = indicatorWindowML(P4_SPEC, INDICATORS[id]);
      return { ok: false, msg: `The ${INDICATORS[id].name} tube changed color between ${mL1(w.from)} mL and ${mL1(w.to)} mL.` };
    },
    get reward() {
      const eq = equivalenceML(P4_SPEC);
      const pH = titrationML(P4_SPEC, eq);
      return {
        log: 'Methyl red changed color at the steep fall.',
        title: 'An Indicator for a Base',
        body: `Ammonia reached equivalence at ${mL1(eq)} mL and pH ${fmt(pH, 2)}. The $\\ce{NH4+}$ left in the flask makes it acidic, so the right indicator is one that changes below 7: methyl red.`,
        model: { type: 'verdigris-scene', scene: 'ammonium-water' }
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 'p5-ratio',
    title: 'Phase 5 · The Mixing Flask',
    prompt: `How much ammonium and ammonia make a buffer of pH ${fmt(P5_TARGET, 2)}?`,
    widget,
    table: phTable({
      fixtures: [flaskAt(mixFixture, 'fb', 62, 2, {
        title: 'Ammonium and ammonia', build: true, pour: false, meter: false, Ka: P5_KA, acid: 'NH4+', base: 'NH3', names: ['Ammonium', 'Ammonia'], pKa: `$\\text{p}K_a = ${fmt(P5_PKA, 2)}$`
      }).fixture]
    }, { w: 150, h: 94 }),
    foes: LEACH_FOE,
    encounter: {
      species: 'the leach',
      act: 'Commit Mixture',
      intent: 'The Leach empties its last flask and needs it buffered at one pH.'
    },
    hints: [
      'Look at the $\\text{p}K_a$ on the flask and the pH you need.',
      'Decide from those two numbers which of the two there must be more of.',
      'Subtract the $\\text{p}K_a$ from the target, then raise 10 to that power to get ammonia over ammonium.'
    ],
    check(state) {
      const m = mixRead(state.table, 'fb');
      if (!m.ha0 && !m.a0) return { ok: false, notYet: true, msg: 'Set both dials first.' };
      if (!m.ha0 || !m.a0) return { ok: false, msg: `With only ${m.ha0 ? 'ammonium' : 'ammonia'} in it, the flask is not a buffer.` };
      const got = p5PH(m.ha0, m.a0);
      if (within(got, P5_TARGET, P5_TOL + 1e-9)) return { ok: true };
      return { ok: false, msg: `${m.ha0} ammonium and ${m.a0} ammonia make pH ${fmt(got, 2)}.` };
    },
    get reward() {
      const d = P5_TARGET - Math.round(P5_PKA * 100) / 100;
      return {
        log: 'Three ammonia for every ammonium held the target pH.',
        title: 'A Buffer to Order',
        body: `pH ${fmt(P5_TARGET, 2)} is above the $\\text{p}K_a$, so the flask needs more base than acid: 3 ammonia for every 1 ammonium.`,
        math: {
          find: `The ratio of ammonia to ammonium that gives pH ${fmt(P5_TARGET, 2)}.`,
          steps: [
            { tex: `${fmt(P5_TARGET, 2)} = ${fmt(P5_PKA, 2)} + \\log\\frac{[\\ce{NH3}]}{[\\ce{NH4+}]}`, say: 'Ammonia is the base, so it goes on top.' },
            { tex: `\\log\\frac{[\\ce{NH3}]}{[\\ce{NH4+}]} = \\hl{${fmt(d, 2)}}`, say: 'Subtract the $\\text{p}K_a$ from both sides.' },
            { tex: `\\frac{[\\ce{NH3}]}{[\\ce{NH4+}]} = 10^{${fmt(d, 2)}} = \\hl{3.0}`, say: 'Raise 10 to that power. There are 3 ammonia for every ammonium.' }
          ]
        }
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
      body: 'The Leach stops drawing and stands still. In its last flask is a sample the Fifth labeled only "acid", with nothing measured.'
    },
    {
      heading: 'Why It Is Worth It',
      body: 'Every phase tested what the Fifth ignored: whether a sample is neutral, how strong the acid is, which salt shifts pH, which indicator fits, and what buffer ratio holds.'
    },
    {
      heading: 'Next',
      body: 'The last flask goes into the Case File. The water was never only acid; someone stopped reading it.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const rail = order => order.map((id, i) => put(`c-${id}`, `rail:${i}`));

export const SOLUTIONS = [
  [put('meter', 'slot:f1.seat'), put('meter', 'slot:f2.seat'), put('p-water', 'slot:pick')],
  [...rail(P2_WANT)],
  [put('c-nh4no3', 'tray:acidic'), put('c-na2co3', 'tray:basic'), put('c-kcl', 'tray:neutral')],
  [{ run: 'bur' }, put('c-methylRed', 'slot:dye')],
  [dial('fb', 'ha', 1), dial('fb', 'a', 3)]
];

/** A plausible wrong answer per phase. Each must be refused, and must say why. */
export const MISSES = [
  [put('meter', 'slot:f3.seat'), put('p-naoh', 'slot:pick')],
  [...rail(['hf', 'acetic', 'formic'])],
  [put('meter', 'slot:f1.seat'), put('c-nh4no3', 'tray:neutral'), put('c-na2co3', 'tray:basic'), put('c-kcl', 'tray:neutral')],
  [{ run: 'bur' }, put('c-bromothymol', 'slot:dye')],
  [dial('fb', 'ha', 3), dial('fb', 'a', 1)]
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
export const CHECKS = { P1_FLASKS, P1_PICK, P2_FLASKS, P2_WANT, P3_SALTS, P4_SPEC, DYES, P4_RIGHT, P5_TARGET, P5_MIX, P5_TOL, p5PH };

markFights(STAGES);
