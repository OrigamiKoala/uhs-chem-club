/**
 * Unit 7 · Bench 5 — Net Ionic Equations (q5-ionic)
 *
 * The effluent sump, on the pot kit (`table/kits/pot-ionic.js`): 3D flasks where two solutions pour together, ions swim and bump,
 * and insoluble pairs clump and settle as a precipitate while spectator ions stay dissolved. Every reading is `reactdata-ionic.js`
 * `mixOutcome`. ONE click: the belief that when two solutions are mixed, everything in them reacts.
 *
 *   1  pour lead(II) nitrate and potassium iodide together and collect the solid on the paper         -> precipitate
 *   2  PREDICT: which ions are still in the water once the precipitate settles                        (the held model: all react)
 *   3  TEST: watch the 3D flasks before and after; put the ions still swimming in the tray            -> spectator ions
 *   4  four mixtures: watch which ions stay dissolved in every mixture                                -> solubility rules
 *   5  clear solutions of HCl and NaOH: watch which ions combine into water even with no solid        -> H+ + OH- -> H2O
 *   6  complete ionic equation: every dissolved ion before and after, plus the solid formed           -> complete ionic equation
 *   7  net ionic equation: cancel spectator ions to show only the ions that reacted and the solid     -> net ionic equation
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { potTable, plaqueFixture, stmt } from '../../table/kits/pot.js';
import { ionPotFixture, filterFixture, solutionJar, ionPuck, formulaChip, ionPotRead, mixesRun, filterRead } from '../../table/kits/pot-ionic.js';
import { ionText, pretty } from '../../engine/reactdata.js';
import { mixOutcome } from '../../engine/reactdata-ionic.js';

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\bsolutions?\b/i, introducedAt: 1 },
  { term: /\bprecipitates?\b/i, introducedAt: 1 },
  { term: /\bspectator ions?\b/i, introducedAt: 3 },
  { term: /\bsolubility rules?\b/i, introducedAt: 4 },
  { term: /\bcomplete ionic equations?\b/i, introducedAt: 6 },
  { term: /\bnet ionic equations?\b/i, introducedAt: 7 }
];

/** Ions, cations and anions are Tallow's. */
export const BUILDS_ON = ['unit01/q4-ledger'];

export const ROOM = 'foundry';

const SPEAKER = 'Vess';
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit07/q5-ionic';

/* ------------------------------------------------------------------
   THE CASES
   ------------------------------------------------------------------ */

const S = (cat, an) => ({ cat, an });
const LEAD = [S('Pb2', 'NO3'), S('K', 'I')];            // yellow PbI2
const FOUR = [                                           // stage 4
  [S('Ag', 'NO3'), S('Na', 'Cl')],                       // AgCl
  [S('Pb2', 'NO3'), S('K', 'SO4')],                      // PbSO4
  [S('NH4', 'Cl'), S('K', 'NO3')],                       // nothing
  [S('NH4', 'SO4'), S('Na', 'Cl')]                       // nothing
];
const ACID = [S('H', 'Cl'), S('Na', 'OH')];             // water
const SEALED = [S('Ag', 'NO3'), S('K', 'Br')];          // AgBr

const POOL = ['Na', 'K', 'NH4', 'NO3', 'Ag', 'Pb2', 'Cl', 'SO4'];
/** The ions that left the water in at least one of the four mixtures. */
const LEFT_ONCE = new Set(FOUR.flatMap(([A, B]) => Object.keys(mixOutcome(A, B).reacted)));
const STAYED = POOL.filter(id => !LEFT_ONCE.has(id));

/* ------------------------------------------------------------------
   HELPERS
   ------------------------------------------------------------------ */

const tbl = (spec, w, h, rec) => potTable({ ...spec, bounds: { w, h }, recorder: { at: rec || { x: w - 3, y: 2.5 }, size: { w: 5, h: 3.4 } } });
const live = p => !p.hidden;
/** The ions standing in a tray, as counts. */
function ionsIn(t, tray) {
  const c = {};
  for (const p of Object.values(t.pieces)) if (live(p) && p.kind === 'ion' && p.zone === `tray:${tray}`) c[p.props.ion] = (c[p.props.ion] || 0) + 1;
  return c;
}
/** The formula chip standing in a slot, or null. */
const chipIn = (t, slot) => Object.values(t.pieces).find(p => live(p) && p.kind === 'formula' && (p.zone === `slot:${slot}` || p.zone === `tray:${slot}`)) || null;
const sameCounts = (a, b) => { const ks = new Set([...Object.keys(a), ...Object.keys(b)]); return [...ks].every(k => (a[k] || 0) === (b[k] || 0)); };
const total = c => Object.values(c).reduce((a, b) => a + b, 0);
const plural = n => (n === 1 ? 'ion' : 'ions');

const pucks = (ids, row, x0, dx) => ids.flatMap((spec, i) => {
  const [id, ion] = spec;
  return [ionPuck(id, ion, { x: x0 + i * dx, y: row })];
});
const trayAt = (id, label, at, size) => ({ id, label, at, size, cell: 14, cellH: 14 });

/* Stages 3, 5, 6, and 7 start with the jars already in the seats of the pot. */
const jarsSeated = (pair, ids, o = {}) => pair.map((s, i) => solutionJar(ids[i], { x: 0, y: 0 }, { ...s, ...(o.sealed ? { label: `Flask ${'AB'[i]}`, sealed: true } : {}), ...(o.names?.[i] ? { name: o.names[i] } : {}) }, { zone: `slot:pot.in${i + 1}` }));

const GUESS = {
  gnone: 'No ions are left in the water',
  gall: 'All four ions are still in the water',
  gleft: 'Only $\\ce{Pb^{2+}}$ and $\\ce{I-}$ are left',
  gspec: 'Only $\\ce{K+}$ and $\\ce{NO3-}$ are left',
  gmetal: 'Only $\\ce{Pb^{2+}}$ and $\\ce{K+}$ are left'
};
const GUESS_RIGHT = 'gspec';

/* ------------------------------------------------------------------
   THE SEVEN STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const p = ionPotFixture('pot', { x: 45, y: 25 }, { window: true });
    const f = filterFixture('filter', { x: 104, y: 16 }, { pot: 'pot' });
    return {
      id: 's1-cloud',
      title: 'Two Clear Solutions',
      briefing: {
        speaker: SPEAKER,
        body: 'When an ionic compound dissolves in water, its ions separate and move freely as a clear solution. Mix the two clear solutions and filter out what forms.',
        parts: [
          {
            title: 'From (aq) to Reactions in Water',
            body: 'Bench 3 introduced the state symbol (aq) for substances dissolved in water. When an ionic compound dissolves, its positive and negative ions separate and move freely through the water.'
          },
          {
            title: 'Mixing Two Clear Solutions',
            body: 'Each bottle holds a clear solution of dissolved ions. Mix the two solutions together and filter the mixture to see what forms.'
          }
        ]
      },
      prompt: 'What forms when lead(II) nitrate solution and potassium iodide solution are mixed and filtered?',
      widget,
      table: tbl({
        pieces: [
          solutionJar('pb', { x: 104, y: 39 }, { ...LEAD[0] }),
          solutionJar('ki', { x: 104, y: 55 }, { ...LEAD[1] })
        ],
        fixtures: [p.fixture, f],
        zones: { slots: p.slots }
      }, 120, 66),
      hints: [
        'Watch what happens inside the flask when the two clear solutions meet.',
        'Watch the flask and the filter paper before and after each step.',
        'If the liquid turns cloudy, a solid formed: filtering lifts it onto the paper.'
      ],
      check(state) {
        const r = ionPotRead(state.table, 'pot');
        if (!r.ready) return { ok: false, notYet: true, msg: 'Put a bottle in each slot of the vessel.' };
        if (!r.ran) return { ok: false, notYet: true, msg: 'Press Mix to combine the solutions first.' };
        if (!filterRead(state.table, 'filter').done) return { ok: false, msg: 'The flask is cloudy, but you have not filtered out the solid yet.' };
        return { ok: true };
      },
      reward: {
        log: 'A yellow solid formed from two clear solutions.',
        title: 'Precipitate',
        body: 'Mixing the two clear solutions formed a yellow solid that settled to the bottom and stayed on the filter. A solid formed from mixed solutions is called a precipitate.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'What Is Left in the Water',
    choice: { slot: 'guess', options: ['gnone', 'gall', 'gleft', 'gspec', 'gmetal'] },
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Four ions met in Stage 1 and formed a yellow solid. Predict which ions stay dissolved in the water after the solid settles.',
      parts: [
        {
          title: 'Four Ions in One Flask',
          body: 'In Stage 1, $\\ce{Pb^{2+}}$, $\\ce{NO3-}$, $\\ce{K+}$, and $\\ce{I-}$ met and made a yellow solid. Remember from Bench 1 that an ionic solid pairs a positive ion with a negative ion.'
        },
        {
          title: 'Did Every Ion React?',
          body: 'Decide whether all four ions locked into the solid or whether some stayed dissolved in the water.'
        }
      ]
    },
    prompt: 'Predict: Which ions stay dissolved in the water after the yellow solid settles?',
    widget,
    table: tbl({
      pieces: Object.entries(GUESS).map(([id, label], i) => stmt(id, label, { x: 22 + (i % 3) * 40, y: 38 + Math.floor(i / 3) * 18 })),
      fixtures: [plaqueFixture('ions', 'Ions in the two bottles', { x: 34, y: 14 }, ['Lead(II) nitrate: $\\ce{Pb^{2+}}$, $\\ce{NO3-}$', 'Potassium iodide: $\\ce{K+}$, $\\ce{I-}$'], { w: 56 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 96, y: 16 }, size: { w: 42, h: 16 } }] }
    }, 124, 68, { x: 64, y: 2.5 }),
    hints: [
      'Think about which ions from $\\ce{Pb^{2+}}$, $\\ce{NO3-}$, $\\ce{K+}$, and $\\ce{I-}$ joined to make the yellow solid.',
      'Think about which of the four ions formed the yellow precipitate, and which could stay dissolved.',
      'Choose which ions you expect to stay dissolved in the water, then test it next.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction locked in.',
      title: 'Now Test It',
      body: 'Next, mix the same two solutions and watch which ions settle as a solid and which stay dissolved in the water.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const p = ionPotFixture('pot', { x: 46, y: 26 }, { window: true });
    return {
      id: 's3-water',
      title: 'Still Dissolved',
      briefing: {
        speaker: SPEAKER,
        see: 'precipitate',
        body: 'Now test your prediction. The yellow solid is a precipitate that leaves the water, while any unchanged ions stay dissolved.',
        parts: [
          {
            title: 'Test Your Prediction',
            see: 'precipitate',
            body: 'The yellow solid is a precipitate, made of ions that lock together and settle out of the water. Mix the solutions again and watch which ions stay moving freely.'
          }
        ]
      },
      get prompt() {
        const g = recall(QUEST_KEY);
        const guess = g && GUESS[g] ? `Your guess was: ${GUESS[g]}. Test it: ` : '';
        return `${guess}Which ions are still dissolved in the water after mixing?`;
      },
      widget,
      table: tbl({
        pieces: [
          ...jarsSeated(LEAD, ['pb', 'ki']),
          ...pucks([['pPb', 'Pb2'], ['pNO3', 'NO3'], ['pK', 'K'], ['pI', 'I']], 58, 22, 22)
        ],
        fixtures: [p.fixture],
        zones: { slots: p.slots, trays: [trayAt('water', 'Still in the water', { x: 107, y: 26 }, { w: 30, h: 36 })] }
      }, 124, 68),
      hints: [
        'Compare the ions dissolved before mixing with the ions still dissolved after mixing.',
        'Look at which ions stay moving freely in the liquid instead of settling as a solid at the bottom of the flask.',
        'Dissolved ions keep moving freely through the water, while the ions in the solid sit packed at the bottom.'
      ],
      check(state) {
        const t = state.table;
        const r = ionPotRead(t, 'pot');
        if (!r.ran) return { ok: false, notYet: true, msg: 'Press Mix to combine the solutions first.' };
        const have = ionsIn(t, 'water');
        if (!total(have)) return { ok: false, notYet: true, msg: 'The tray is empty.' };
        const want = r.out.after;
        for (const id of Object.keys(have)) if (!want[id]) return { ok: false, msg: `No ${ionText(id)} ions are still dissolved after mixing.` };
        for (const id of Object.keys(want)) if (!have[id]) return { ok: false, msg: `Free ${ionText(id)} ions are still dissolved in the water after mixing, but they are missing from your tray.` };
        return { ok: true };
      },
      get reward() {
        const g = recall(QUEST_KEY);
        const verdict = g && GUESS[g] ? (g === GUESS_RIGHT ? 'The flask agreed with your guess. ' : 'The flask disagreed with your guess. ') : '';
        return {
          log: '$\\ce{K+}$ and $\\ce{NO3-}$ stayed dissolved in the water before and after.',
          title: 'Spectator Ions',
          body: `${verdict}$\\ce{Pb^{2+}}$ and $\\ce{I-}$ precipitated into a solid on the bottom, while $\\ce{K+}$ and $\\ce{NO3-}$ stayed dissolved, unchanged. Ions that stay dissolved and do not react are called spectator ions.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const p = ionPotFixture('pot', { x: 45, y: 26 }, { window: true, mixes: FOUR });
    return {
      id: 's4-rules',
      title: 'Four Mixtures',
      briefing: {
        speaker: SPEAKER,
        body: 'In Stage 3, $\\ce{K+}$ and $\\ce{NO3-}$ stayed dissolved as spectator ions. Test all four mixtures to see which ions stay dissolved every single time.',
        parts: [
          {
            title: 'Finding a Pattern',
            body: 'In Stage 3, $\\ce{K+}$ and $\\ce{NO3-}$ stayed dissolved unchanged (spectator ions) while $\\ce{Pb^{2+}}$ and $\\ce{I-}$ formed a solid.'
          },
          {
            title: 'Test Four Mixtures',
            body: 'Mix all four pairs using the Mixture dial. Watch which ions stay dissolved in every single mixture and which form a solid at least once.'
          }
        ]
      },
      prompt: 'Which ions stay dissolved in all four mixtures?',
      widget,
      table: tbl({
        pieces: pucks(POOL.map(id => [`p${id}`, id]), 61, 12, 14.5),
        fixtures: [p.fixture],
        zones: { slots: p.slots, trays: [{ id: 'stayed', label: 'Stayed every time', at: { x: 108, y: 26 }, size: { w: 32, h: 42 }, cell: 15, cellH: 13 }] }
      }, 126, 72),
      hints: [
        'Use the Mixture dial to test all four pairs and watch the flasks after each mix.',
        'For each mixture, notice which ions stay dissolved in the water and which settle to the bottom as a solid.',
        'An ion belongs in the tray only if it never settled into a solid in any of the four mixtures.'
      ],
      check(state) {
        const t = state.table;
        const have = ionsIn(t, 'stayed');
        if (!total(have)) return { ok: false, notYet: true, msg: 'The tray is empty.' };
        const done = mixesRun(t, 'pot');
        const missing = done.findIndex(x => !x);
        if (missing >= 0) return { ok: false, msg: `Mix pair ${missing + 1} first so you test all four mixtures.` };
        for (const id of Object.keys(have)) {
          if (LEFT_ONCE.has(id)) {
            const k = FOUR.findIndex(([A, B]) => mixOutcome(A, B).reacted[id]);
            return { ok: false, msg: `${ionText(id)} settled into a solid in mixture ${k + 1}.` };
          }
        }
        for (const id of STAYED) if (!have[id]) return { ok: false, msg: 'One ion that stayed dissolved in every mixture is missing. Check all four mixtures again.' };
        return { ok: true };
      },
      reward: {
        log: '$\\ce{Na+}$, $\\ce{K+}$, $\\ce{NH4+}$, and $\\ce{NO3-}$ stayed dissolved in every mixture.',
        title: 'Solubility Rules',
        body: '$\\ce{Na+}$, $\\ce{K+}$, $\\ce{NH4+}$, and $\\ce{NO3-}$ stayed dissolved in all four mixtures, while $\\ce{Ag+}$, $\\ce{Pb^{2+}}$, $\\ce{Cl-}$, and $\\ce{SO4^{2-}}$ formed solids in some pairs. Solubility rules summarize which ions stay dissolved and which form solids.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const p = ionPotFixture('pot', { x: 46, y: 26 }, { window: true });
    return {
      id: 's5-clear',
      title: 'Clear and Still Reacting',
      briefing: {
        speaker: SPEAKER,
        body: 'So far, every reaction made a solid precipitate. Mix hydrochloric acid and sodium hydroxide to check whether two clear solutions can still react.',
        parts: [
          {
            title: 'No Solid Needed',
            body: 'In Stages 1 to 4, reactions showed up as a cloudy precipitate. Can two clear solutions still react when no solid forms?'
          },
          {
            title: 'Watch the Particles',
            body: 'Acids like hydrochloric acid ($\\ce{HCl}$) also split into $\\ce{H+}$ and negative ions in water. Mix $\\ce{HCl}$ and $\\ce{NaOH}$, then watch which ions combine and what new molecule forms.'
          }
        ]
      },
      prompt: 'When $\\ce{HCl}$ and $\\ce{NaOH}$ mix without turning cloudy, which ions react and what new molecule forms?',
      widget,
      table: tbl({
        pieces: [
          ...jarsSeated(ACID, ['hcl', 'naoh'], { names: ['hydrochloric acid', null] }),
          ...pucks([['pH', 'H'], ['pOH', 'OH'], ['pNa', 'Na'], ['pCl', 'Cl']], 59, 12, 17),
          formulaChip('fH2O', 'H2O', 'l', { x: 88, y: 59 }),
          formulaChip('fNaCl', 'NaCl', 'aq', { x: 112, y: 59 })
        ],
        fixtures: [p.fixture],
        zones: {
          slots: [...p.slots, { id: 'formed', label: '→ Formed', at: { x: 107, y: 40 }, size: { w: 28, h: 12 } }],
          trays: [trayAt('reacted', 'Ions that reacted', { x: 107, y: 17 }, { w: 32, h: 24 })]
        }
      }, 126, 70),
      hints: [
        'Compare the ions dissolved before mixing with the particles in the flask after mixing.',
        'Notice which two ions disappear after mixing and what new molecule appears in their place.',
        'Put only the ions that combined in the tray, and place the card for the molecule they formed in the slot.'
      ],
      check(state) {
        const t = state.table;
        const r = ionPotRead(t, 'pot');
        if (!r.ran) return { ok: false, notYet: true, msg: 'Press Mix to combine the solutions first.' };
        const have = ionsIn(t, 'reacted');
        const chip = chipIn(t, 'formed');
        if (!total(have) && !chip) return { ok: false, notYet: true, msg: 'The tray and the slot are empty.' };
        const o = r.out;
        for (const id of Object.keys(have)) if (!o.reacted[id]) return { ok: false, msg: `${ionText(id)} is still dissolved and unchanged before and after, so it did not react.` };
        for (const [id, n] of Object.entries(o.reacted)) if ((have[id] || 0) !== n) return { ok: false, msg: `${n} ${ionText(id)} ${plural(n)} left the solution, but your tray holds ${have[id] || 0}.` };
        if (!chip) return { ok: false, msg: 'A new molecule formed after mixing; place its card in the slot.' };
        if (chip.props.f !== 'H2O') return { ok: false, msg: 'The new molecule in the flask after mixing does not match that card.' };
        return { ok: true };
      },
      reward: {
        log: '$\\ce{H+}$ and $\\ce{OH-}$ combined to form $\\ce{H2O}$ while $\\ce{Na+}$ and $\\ce{Cl-}$ stayed dissolved.',
        title: 'Clear Does Not Mean Nothing Happened',
        body: 'Even though no solid formed, $\\ce{H+}$ and $\\ce{OH-}$ reacted to make liquid water ($\\ce{H2O}$), while $\\ce{Na+}$ and $\\ce{Cl-}$ stayed dissolved as spectator ions.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const p = ionPotFixture('pot', { x: 45, y: 26 }, { window: true });
    return {
      id: 's6-complete',
      title: 'Complete Ionic Equation',
      briefing: {
        speaker: SPEAKER,
        body: 'A complete ionic equation lists every dissolved ion before mixing, then any solid or new molecule formed and every ion still dissolved afterward.',
        parts: [
          {
            title: 'Writing What Is Really There',
            body: 'Because dissolved ionic compounds and acids split into free ions, a complete ionic equation writes every (aq) substance as separate ions. Any solid precipitate or new liquid molecule (like $\\ce{H2O}$ in Stage 5) stays written as one formula.'
          },
          {
            title: 'Before and After Mixing',
            body: 'List every dissolved ion before mixing, then place the solid formed and every ion still dissolved afterward.'
          }
        ]
      },
      prompt: 'Build the complete ionic equation for mixing silver nitrate and potassium bromide.',
      widget,
      table: tbl({
        pieces: [
          ...jarsSeated(SEALED, ['jar1', 'jar2']),
          ...pucks([['pAg', 'Ag'], ['pBr', 'Br'], ['pK1', 'K'], ['pK2', 'K'], ['pN1', 'NO3'], ['pN2', 'NO3']], 55, 10, 14),
          formulaChip('fAgBr', 'AgBr', 's', { x: 20, y: 67 }),
          formulaChip('fKNO3', 'KNO3', 'aq', { x: 45, y: 67 }),
          formulaChip('fAgNO3', 'AgNO3', 'aq', { x: 70, y: 67 })
        ],
        fixtures: [p.fixture],
        zones: {
          slots: p.slots,
          trays: [
            { id: 'before', label: 'Before mixing', at: { x: 107, y: 17 }, size: { w: 32, h: 20 }, cell: 14, cellH: 9.5 },
            { id: 'after', label: 'After mixing', at: { x: 107, y: 42 }, size: { w: 32, h: 18 }, cell: 14, cellH: 8.8 },
            { id: 'solid', label: 'Solid formed', at: { x: 107, y: 63 }, size: { w: 28, h: 12 }, cell: 26, cellH: 12 }
          ]
        }
      }, 126, 75, { x: 123, y: 72.5 }),
      hints: [
        'Compare the dissolved ions in the Before flask with what stays dissolved and what settles in the After flask.',
        'Every dissolved ion goes in a tray, and the ions packed on the bottom are written as one solid formula.',
        'Put all four ions from both bottles in "Before mixing", and only the ions still dissolved in "After mixing".'
      ],
      check(state) {
        const t = state.table;
        const r = ionPotRead(t, 'pot');
        if (!r.ran) return { ok: false, notYet: true, msg: 'Press Mix to combine the solutions first.' };
        const b = ionsIn(t, 'before'); const a = ionsIn(t, 'after');
        const chip = chipIn(t, 'solid');
        if (!total(b) && !total(a) && !chip) return { ok: false, notYet: true, msg: 'The trays and the slot are empty.' };
        const o = r.out;
        if (!sameCounts(b, o.before)) return { ok: false, msg: `Before mixing shows ${total(o.before)} dissolved ions, but your "Before mixing" tray holds ${total(b)}.` };
        for (const id of Object.keys(a)) if (!o.after[id]) return { ok: false, msg: `${ionText(id)} settled into the solid after mixing, not dissolved in the water.` };
        if (!sameCounts(a, o.after)) return { ok: false, msg: `After mixing shows ${total(o.after)} dissolved ions, but your "After mixing" tray holds ${total(a)}.` };
        if (!chip) return { ok: false, msg: 'Choose a formula card for the solid settled at the bottom after mixing.' };
        if (chip.props.f !== o.solid.formula || chip.props.state !== 's') return { ok: false, msg: 'The solid at the bottom after mixing does not match that formula card.' };
        return { ok: true };
      },
      reward: {
        log: '$\\ce{Ag+ + NO3- + K+ + Br- -> AgBr(s) + K+ + NO3-}$',
        title: 'Complete Ionic Equation',
        body: '$\\ce{Ag+(aq) + NO3-(aq) + K+(aq) + Br-(aq) -> AgBr(s) + K+(aq) + NO3-(aq)}$. This complete ionic equation shows every dissolved ion on both sides plus the solid formed.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const p = ionPotFixture('pot', { x: 45, y: 26 }, { window: true });
    return {
      id: 's7-net',
      title: 'Net Ionic Equation',
      briefing: {
        speaker: SPEAKER,
        body: 'Spectator ions appear unchanged on both sides of a complete ionic equation. A net ionic equation cancels them to show only the ions that reacted and the solid they formed.',
        parts: [
          {
            title: 'Canceling Spectators',
            body: 'In Stage 6, $\\ce{K+}$ and $\\ce{NO3-}$ appeared unchanged on both sides of the complete ionic equation. Just like canceling equal terms in math, you can cross out any ion that stays the same on both sides.'
          },
          {
            title: 'The Net Ionic Equation',
            body: 'What remains is the net ionic equation, showing only the ions that reacted and the solid or new molecule they formed. A subscript inside a dissolved formula (like the $2$ in $\\ce{Pb(NO3)2}$) becomes a count of separate ions ($2\\,\\ce{NO3-}$).'
          }
        ]
      },
      prompt: 'Build the net ionic equation for mixing lead(II) nitrate and potassium iodide.',
      widget,
      table: tbl({
        layout: 'as-drawn',
        pieces: [
          ...jarsSeated(LEAD, ['pb', 'ki']),
          ...pucks([['pPb', 'Pb2'], ['pN1', 'NO3'], ['pN2', 'NO3'], ['pK1', 'K'], ['pK2', 'K'], ['pI1', 'I'], ['pI2', 'I']], 55, 8, 12.8),
          formulaChip('fPbI2', 'PbI2', 's', { x: 18, y: 68 }),
          formulaChip('fKNO3', 'KNO3', 's', { x: 46, y: 68 }),
          formulaChip('fPbNO3', 'Pb(NO3)2', 's', { x: 74, y: 68 })
        ],
        fixtures: [p.fixture],
        zones: {
          slots: [...p.slots, { id: 'solid', label: '→ Solid formed', at: { x: 109, y: 39 }, size: { w: 28, h: 12 } }],
          trays: [trayAt('reacted', 'Ions that reacted', { x: 109, y: 17 }, { w: 32, h: 24 })]
        }
      }, 128, 75),
      hints: [
        'Compare the Before and After flasks to see which ions stay dissolved and unchanged and which settle into the solid.',
        'Count how many of each ion leave the water to form the solid at the bottom.',
        'Leave out the unchanged ions, put only the ions that reacted in the tray, and match the solid to one formula card.'
      ],
      check(state) {
        const t = state.table;
        const r = ionPotRead(t, 'pot');
        if (!r.ran) return { ok: false, notYet: true, msg: 'Press Mix to combine the solutions first.' };
        const have = ionsIn(t, 'reacted');
        const chip = chipIn(t, 'solid');
        if (!total(have) && !chip) return { ok: false, notYet: true, msg: 'The tray and the slot are empty.' };
        const o = r.out;
        for (const id of Object.keys(have)) if (!o.reacted[id]) return { ok: false, msg: `${ionText(id)} appears unchanged both before and after, so it did not react.` };
        for (const [id, n] of Object.entries(o.reacted)) if ((have[id] || 0) !== n) return { ok: false, msg: `${n} ${ionText(id)} ${plural(n)} left the solution, but your tray holds ${have[id] || 0}.` };
        if (!chip) return { ok: false, msg: 'Choose a formula card for the solid settled at the bottom after mixing.' };
        if (chip.props.f !== o.solid.formula) return { ok: false, msg: 'The solid at the bottom after mixing does not match that formula card.' };
        return { ok: true };
      },
      reward: {
        log: '$\\ce{Pb^{2+}(aq) + 2 I-(aq) -> PbI2(s)}$',
        title: 'Net Ionic Equation',
        body: '$\\ce{Pb^{2+}(aq) + 2 I-(aq) -> PbI2(s)}$. Because $\\ce{K+}$ and $\\ce{NO3-}$ stay dissolved unchanged as spectator ions, the net ionic equation leaves them out.'
      }
    };
  })()
];


/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'Not every ion in a mixture reacts. Spectator ions stay dissolved and unchanged, while the reacting ions form a solid precipitate or a new molecule. A complete ionic equation lists all ions; a net ionic equation cancels the spectators.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const run = id => ({ run: id });
const intray = (ids, tray) => ids.map(id => put(id, `tray:${tray}`));

const MIXED = [run('pot')];
const allFour = [1, 2, 3, 4].flatMap(k => [dial('pot', 'mix', k), run('pot')]);

export const SOLUTIONS = [
  [put('pb', 'slot:pot.in1'), put('ki', 'slot:pot.in2'), run('pot'), run('filter')],
  [put('gspec', 'slot:guess')],
  [...MIXED, ...intray(['pNO3', 'pK'], 'water')],
  [...allFour, ...intray(['pNa', 'pK', 'pNH4', 'pNO3'], 'stayed')],
  [...MIXED, ...intray(['pH', 'pOH'], 'reacted'), put('fH2O', 'slot:formed')],
  [...MIXED, ...intray(['pAg', 'pBr', 'pK1', 'pN1'], 'before'), ...intray(['pK2', 'pN2'], 'after'), put('fAgBr', 'tray:solid')],
  [...MIXED, ...intray(['pPb', 'pI1', 'pI2'], 'reacted'), put('fPbI2', 'slot:solid')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [put('pb', 'slot:pot.in1'), put('ki', 'slot:pot.in2'), run('pot')],
  [],
  [...MIXED, ...intray(['pPb', 'pNO3', 'pK', 'pI'], 'water')],
  [...allFour, ...intray(['pNa', 'pK', 'pNH4', 'pNO3', 'pCl'], 'stayed')],
  [...MIXED, ...intray(['pH', 'pOH', 'pNa', 'pCl'], 'reacted'), put('fH2O', 'slot:formed')],
  [...MIXED, ...intray(['pAg', 'pBr', 'pK1', 'pN1'], 'before'), ...intray(['pK2', 'pN2', 'pAg'], 'after'), put('fAgBr', 'tray:solid')],
  [...MIXED, ...intray(['pPb', 'pI1', 'pI2', 'pK1'], 'reacted'), put('fPbI2', 'slot:solid')]
];

function blankState() { return {}; }

/** Build a full bench state for stage `i` from one of the sets above. */
export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

/* ==================================================================
   THE GAME
   ================================================================== */

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor, room: ROOM,
    onLoad() { /* the table is the stage */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the real tables. */
export const CHECKS = {
  LEAD, FOUR, ACID, SEALED, POOL, GUESS, GUESS_RIGHT,
  answers: {
    leadAfter: mixOutcome(LEAD[0], LEAD[1]).after, leadReacted: mixOutcome(LEAD[0], LEAD[1]).reacted,
    stayed: STAYED, leftOnce: [...LEFT_ONCE], acidReacted: mixOutcome(ACID[0], ACID[1]).reacted, sealedBefore: mixOutcome(SEALED[0], SEALED[1]).before, sealedAfter: mixOutcome(SEALED[0], SEALED[1]).after
  }
};
export { pretty };
