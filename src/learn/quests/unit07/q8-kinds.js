/**
 * Unit 7 · Bench 8 — Kinds of Reaction (q8-kinds)
 *
 * The furnace tapping floor, on the pot kit (`table/kits/pot.js`) with the instruments of `pot-kinds.js`:
 *   1  place each 3D vessel on the test plate, run, and sort into synthesis / decomposition / neither -> synthesis, decomposition
 *   2  burn methane inside a 3D glass combustion vessel (CH4 + O2 -> flame -> CO2 + H2O)              -> combustion
 *   3  place each 3D vessel on the test plate, watch the amber H+ move, sort acid-base / not          -> acid-base reaction
 *   4  four pairs of solutions: which make a solid                                                    -> precipitation
 *   5  zinc in copper sulfate: watch the electrons fly from Zn to Cu2+, sort oxidized / reduced       -> oxidation, reduction, redox
 *   6  step-by-step CO2 oxidation-number walkthrough (Steps 1-4), then find S in SO3                  -> oxidation number (neutral)
 *   7  step-by-step NO3- oxidation-number walkthrough (Steps 1-4), then find Mn in MnO4-              -> oxidation number (ion)
 *   8  six reactions in four boxes: single or double replacement, redox or not                         -> replacement
 *   9  six reaction cards + clickable Reaction Types panel: label each reaction with all its types   -> multi-classification
 *  10  three unlabelled gas jars, dial-free gas tester (runs all 4 tests at once) + guide             -> gas tests (at the end)
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { potTable, jar, plaqueFixture, tag } from '../../table/kits/pot.js';
import {
  kvessel, windowFixture, oxwalkFixture, burnerFixture, burnerRead, gasrigFixture, rigRead, gjar, rxn, kboardFixture, lookFixture,
  filedKinds, kindsOfCard, equationOf, KINDS, KIND_LABEL
} from '../../table/kits/pot-kinds.js';
import { ionPotFixture, mixesRun } from '../../table/kits/pot-ionic.js';
import { chargeText, pretty } from '../../engine/reactdata.js';
import { mixOutcome } from '../../engine/reactdata-ionic.js';
import { kindsFull, shapeOf, protonTransfer, replacementOf, isRedox, oxNumbers, gasTest, GAS_TESTS, GAS_TEST_ORDER } from '../../engine/reactdata-kinds.js';

export const meta = { stageCount: 10 };

export const VOCABULARY = [
  { term: /\bsynthesis\b/i, introducedAt: 1 },
  { term: /\bdecomposition\b/i, introducedAt: 1 },
  { term: /\bcombustion\b/i, introducedAt: 2 },
  { term: /\bacid-base\b/i, introducedAt: 3 },
  { term: /\bprecipitation\b/i, introducedAt: 4 },
  { term: /\boxidi[sz](?:ation|ed|e)\b/i, introducedAt: 5 },
  { term: /\breduction\b|\breduced\b/i, introducedAt: 5 },
  { term: /\bredox\b/i, introducedAt: 5 },
  { term: /\boxidation numbers?\b/i, introducedAt: 6 },
  { term: /\b(?:single|double) replacement\b/i, introducedAt: 8 }
];

/** The moles of an equation are the stoichiometry bench's; what a precipitate is, the net ionic bench's. */
export const BUILDS_ON = ['unit07/q6-stoich', 'unit07/q5-ionic'];

export const ROOM = 'foundry';

const SPEAKER = 'Vess';
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };

/* ------------------------------------------------------------------
   THE CASES
   ------------------------------------------------------------------ */

const eqOf = text => equationOf(text);

// Stage 1: six reactions. Two join, two split, two do neither.
const S1_POTS = [
  { id: 'pa', name: 'Vessel A', eq: '2 H2 + O2 -> 2 H2O' },
  { id: 'pb', name: 'Vessel B', eq: 'CaCO3 -> CaO + CO2' },
  { id: 'pc', name: 'Vessel C', eq: 'Zn + CuSO4 -> ZnSO4 + Cu' },
  { id: 'pd', name: 'Vessel D', eq: '2 H2O -> 2 H2 + O2' },
  { id: 'pe', name: 'Vessel E', eq: 'N2 + 3 H2 -> 2 NH3' },
  { id: 'pf', name: 'Vessel F', eq: 'CH4 + 2 O2 -> CO2 + 2 H2O' }
];
const SHAPE_TRAY = { 'many-to-one': 'join', 'one-to-many': 'split', neither: 'neither' };
const S1_TRAYS = [
  { id: 'join', label: 'Synthesis' },
  { id: 'split', label: 'Decomposition' },
  { id: 'neither', label: 'Neither' }
];

// Stage 2: methane burns in plenty of oxygen.
const FUEL = 'CH4';
const BURN_FILES = [
  { id: 'co2', label: 'Carbon dioxide', gas: 'CO2' },
  { id: 'water', label: 'Water', gas: 'H2O' },
  { id: 'carbon', label: 'Carbon', gas: 'C' },
  { id: 'hydrogen', label: 'Hydrogen', gas: 'H2' }
];

// Stage 3: five reactions. A hydrogen ion passes in two of them.
const S3_POTS = [
  { id: 'pa', name: 'Vessel A', eq: 'HCl + NaOH -> NaCl + H2O' },
  { id: 'pb', name: 'Vessel B', eq: '2 Na + Cl2 -> 2 NaCl' },
  { id: 'pc', name: 'Vessel C', eq: 'NH3 + HCl -> NH4Cl' },
  { id: 'pd', name: 'Vessel D', eq: 'CH4 + 2 O2 -> CO2 + 2 H2O' },
  { id: 'pe', name: 'Vessel E', eq: 'Mg + 2 HCl -> MgCl2 + H2' }
];
const S3_TRAYS = [
  { id: 'ring', label: 'Acid-base' },
  { id: 'none', label: 'Not acid-base' }
];

// Stage 4: four pairs of solutions. Two make a solid; one makes water and stays clear; one does nothing.
const MIXES = [
  [{ cat: 'Ba', an: 'Cl' }, { cat: 'Na', an: 'SO4' }],
  [{ cat: 'H', an: 'Cl' }, { cat: 'K', an: 'OH' }],
  [{ cat: 'Fe3', an: 'NO3' }, { cat: 'Na', an: 'OH' }],
  [{ cat: 'Na', an: 'NO3' }, { cat: 'K', an: 'Cl' }]
];
const MIX_CARDS = MIXES.map(([a, b], i) => ({ id: `m${i + 1}`, label: `Mixture ${'ABCD'[i]}`, solid: Boolean(mixOutcome(a, b).solid), water: mixOutcome(a, b).water }));
const MIX_TRAYS = [
  { id: 'solid', label: 'Precipitation' },
  { id: 'clear', label: 'Not precipitation' }
];

// Stage 5: zinc in copper sulfate.
const S4_EQ = 'Zn + CuSO4 -> ZnSO4 + Cu';
const S4_PARTS = [
  { id: 'zn', label: '$\\ce{Zn}$', el: 'Zn' },
  { id: 'cu', label: '$\\ce{Cu^{2+}}$', el: 'Cu' },
  { id: 'so4', label: '$\\ce{SO4^{2-}}$', el: 'SO4' }
];

// Stages 6 & 7: oxidation numbers (neutral molecule SO3, then charged ion MnO4-).
const S5_ASKED = { species: 'SO3', charge: 0, element: 'S' };
const S_NUMBER = oxNumbers(S5_ASKED.species, S5_ASKED.charge)[S5_ASKED.element];
const S6_ASKED = { species: 'MnO4', charge: -1, element: 'Mn' };
const MN_NUMBER = oxNumbers(S6_ASKED.species, S6_ASKED.charge)[S6_ASKED.element];

// Stage 8: six reactions, each a single or a double replacement, each redox or not.
const SWAPS = [
  { id: 'wa', name: 'Vessel A', eq: 'Mg + 2 HCl -> MgCl2 + H2' },
  { id: 'wb', name: 'Vessel B', eq: 'BaCl2 + Na2SO4 -> BaSO4 + 2 NaCl' },
  { id: 'wc', name: 'Vessel C', eq: 'Fe + CuCl2 -> FeCl2 + Cu' },
  { id: 'wd', name: 'Vessel D', eq: 'HCl + NaOH -> NaCl + H2O' },
  { id: 'we', name: 'Vessel E', eq: 'Cl2 + 2 NaBr -> 2 NaCl + Br2' },
  { id: 'wf', name: 'Vessel F', eq: 'CuCl2 + Na2CO3 -> CuCO3 + 2 NaCl' }
];
const SWAP_TRAYS = [
  { id: 'single-redox', label: 'Single, redox' },
  { id: 'single-not', label: 'Single, not redox' },
  { id: 'double-redox', label: 'Double, redox' },
  { id: 'double-not', label: 'Double, not redox' }
];
const swapTray = p => `${replacementOf(eqOf(p.eq))}-${isRedox(eqOf(p.eq)) ? 'redox' : 'not'}`;

// Stage 9: six reaction cards on the furnace log.
const S7_CARDS = [
  { id: 'zn', eq: 'Zn(s) + CuSO4(aq) -> ZnSO4(aq) + Cu(s)' },
  { id: 'mg', eq: '2 Mg(s) + O2(g) -> 2 MgO(s)' },
  { id: 'acid', eq: 'HCl(aq) + NaOH(aq) -> NaCl(aq) + H2O(l)' },
  { id: 'lime', eq: 'CaCO3(s) -> CaO(s) + CO2(g)' },
  { id: 'agbr', eq: 'AgNO3(aq) + KBr(aq) -> AgBr(s) + KNO3(aq)' },
  { id: 'ch4', eq: 'CH4(g) + 2 O2(g) -> CO2(g) + 2 H2O(g)' }
];

// Stage 10: three unlabelled gases, and a name that matches none.
const S8_SAMPLES = [
  { id: 'ga', name: 'Sample A', gas: 'CO2' },
  { id: 'gb', name: 'Sample B', gas: 'H2' },
  { id: 'gc', name: 'Sample C', gas: 'O2' }
];
const S8_NAMES = [
  { id: 'nO2', label: 'Oxygen', gas: 'O2' },
  { id: 'nH2', label: 'Hydrogen', gas: 'H2' },
  { id: 'nCO2', label: 'Carbon dioxide', gas: 'CO2' },
  { id: 'nN2', label: 'Nitrogen', gas: 'N2' }
];

/* ------------------------------------------------------------------
   HELPERS
   ------------------------------------------------------------------ */

const tbl = (spec, w, h, rec) => potTable({ ...spec, bounds: { w, h }, recorder: { at: rec || { x: w - 3, y: 2.5 }, size: { w: 5, h: 3.4 } } });
const trayOf = (t, id) => (t.pieces[id]?.zone || '').replace(/^tray:/, '') || null;
const slotOf = (t, id) => (t.pieces[id]?.zone || '').replace(/^slot:/, '') || null;
const ranVessel = (t, fid, vesselId) => t.recorder.rows.some(r => r.label === `${fid}|${vesselId}`);
const ranPot = (t, fid, idx) => t.recorder.rows.some(r => r.label === `${fid}|${idx}`);
const count = (eq, side) => (side === 'lhs' ? eq.lhs.length : eq.rhs.length);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const sgn = v => (v > 0 ? `+${v}` : String(v).replace('-', '−'));

/** A sort of reactions into trays by what the particle view showed: shared check of stages 1 and 3. */
function sortCheck(state, pots, trays, truthOf, why) {
  const t = state.table;
  const where = pots.map(p => ({ p, tray: trayOf(t, p.id) }));
  if (where.every(w => !w.tray)) return { ok: false, notYet: true, msg: 'Put each vessel in a tray.' };
  const loose = where.find(w => !w.tray);
  const wrong = where.find(w => w.tray && w.tray !== truthOf(w.p));
  if (!wrong && !loose) return { ok: true };
  if (wrong) return { ok: false, msg: why(wrong.p, wrong.tray, t) };
  return { ok: false, notYet: true, msg: `${loose.p.name} is not in a tray yet.` };
}
const trayLabel = (trays, id) => trays.find(x => x.id === id)?.label || id;

const trayZone = (trays, at0, step, size) => trays.map((tr, i) => ({ id: tr.id, label: tr.label, at: { x: at0.x, y: at0.y + i * step }, size, cell: size.cell, cellH: size.cellH }));

/* ------------------------------------------------------------------
   THE TEN STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const w = windowFixture('win', { x: 42, y: 23.5 }, { mode: 'pieces', slot: true, w: 80, picture: 26, cases: S1_POTS, title: 'Particle view' });
    return {
      id: 's1-pieces',
      title: 'Join or Split',
      briefing: {
        speaker: SPEAKER,
        title: 'Synthesis and Decomposition',
        body: 'In a synthesis, two or more substances join into one. In a decomposition, one substance breaks into two or more.',
        parts: [
          {
            title: 'Sorting the Furnace Log',
            body: 'In Bench 5, you calculated how much a reaction makes. Next, we sort reactions by what changes between reactants and products.'
          },
          {
            title: 'Joining vs. Splitting',
            body: 'In a synthesis, two or more substances join into one. In a decomposition, one substance breaks into two or more.'
          }
        ]
      },
      prompt: 'Which reactions are synthesis, which are decomposition, and which are neither?',
      widget,
      table: tbl({
        pieces: S1_POTS.map((p, i) => kvessel(p.id, p.name, { x: 10.5 + i * 17.5, y: 63 }, { eq: p.eq })),
        fixtures: [w.fixture],
        zones: {
          slots: [w.slot],
          trays: trayZone(S1_TRAYS, { x: 104, y: 12 }, 17.5, { w: 36, h: 13, cell: 17.5, cellH: 12 })
        }
      }, 124, 72, { x: 121, y: 69.5 }),
      hints: [
        'Place each vessel on the test plate and press Run to see what happens inside.',
        'Compare how many different substances stand on the left of the particle view with how many stand on the right.',
        'Group reactions by whether substances join together, break apart, or do neither.'
      ],
      check(state) {
        const res = sortCheck(state, S1_POTS, S1_TRAYS, p => SHAPE_TRAY[shapeOf(eqOf(p.eq))], (p, tray, t) => {
          const eq = eqOf(p.eq);
          if (!ranVessel(t, 'win', p.id)) return `${p.name} has not been tested on the plate yet.`;
          return `${p.name} showed ${plural(count(eq, 'lhs'), 'substance')} before and ${count(eq, 'rhs')} after, so it does not belong in "${trayLabel(S1_TRAYS, tray)}".`;
        });
        if (res.ok) {
          const unrun = S1_POTS.find(p => !ranVessel(state.table, 'win', p.id));
          if (unrun) return { ok: false, notYet: true, msg: `Test ${unrun.name} on the plate before submitting.` };
        }
        return res;
      },
      reward: {
        log: 'Some reactions join, some split, some do neither.',
        title: 'Synthesis and Decomposition',
        body: 'Counting the substances on each side sorts synthesis and decomposition. The remaining reactions belong to other types you will explore next.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const b = burnerFixture('burn', { x: 44, y: 22 }, { w: 84, h: 38 });
    return {
      id: 's2-burn',
      title: 'Burn a Fuel',
      briefing: {
        speaker: SPEAKER,
        body: 'One reaction in Stage 1\'s "Neither" tray burned methane in oxygen. Burn methane inside the vessel to see what products form.',
        parts: [
          {
            title: 'Inside the Neither Tray',
            body: 'In Stage 1, one reaction burned methane ($\\ce{CH4}$) in oxygen ($\\ce{O2}$) and stayed in the "Neither" tray because two substances made two different substances.'
          },
          {
            title: 'Testing a Fuel Burn',
            body: 'Burning a substance in oxygen ($\\ce{O2}$) is called combustion. Burn methane inside the glass vessel and watch what new products appear.'
          }
        ]
      },
      prompt: 'When methane burns in oxygen, what products come out?',
      widget,
      table: tbl({
        pieces: [
          jar('fuel', 'Methane', { x: 104, y: 12 }, { species: FUEL, mol: 1 }),
          ...BURN_FILES.map((f, i) => tag(f.id, f.label, { x: 24 + (i % 2) * 38, y: 49 + Math.floor(i / 2) * 13.5 }))
        ],
        fixtures: [b.fixture],
        zones: {
          slots: [...b.slots],
          trays: [{ id: 'made', label: 'Made by the burning', at: { x: 104, y: 46 }, size: { w: 28, h: 38 }, cell: 26, cellH: 12 }]
        }
      }, 122, 70),
      hints: [
        'Place the methane flask on the burner port and press Burn to watch the reaction inside the glass vessel.',
        'Watch what molecules fly around and what collects on the glass after the flame.',
        'Drag the two substances formed by burning methane into the tray.'
      ],
      check(state) {
        const t = state.table;
        const filed = BURN_FILES.filter(f => trayOf(t, f.id) === 'made');
        if (!filed.length) return { ok: false, notYet: true, msg: 'Drag what the burning made into the tray.' };
        const br = burnerRead(t, 'burn');
        if (!br.ran) return { ok: false, notYet: true, msg: 'Place the methane flask on the burner and press Burn first.' };
        const want = new Set(burnerGases());
        const extra = filed.find(f => !want.has(f.gas));
        const missing = BURN_FILES.find(f => want.has(f.gas) && trayOf(t, f.id) !== 'made');
        if (!extra && !missing) return { ok: true };
        if (extra) return { ok: false, msg: `${extra.label} is in the tray, but it did not form inside the vessel.` };
        return { ok: false, msg: 'One of the products formed in the vessel is missing from the tray.' };
      },
      reward: {
        log: 'Methane burns in oxygen to make carbon dioxide and water.',
        title: 'Combustion',
        body: 'Burning a carbon compound in oxygen to produce carbon dioxide and water is a combustion reaction.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const w = windowFixture('win', { x: 41, y: 23 }, { mode: 'proton', slot: true, w: 78, cases: S3_POTS, title: 'Particle view' });
    return {
      id: 's3-proton',
      title: 'A Proton Moves',
      briefing: {
        speaker: SPEAKER,
        see: 'hydronium',
        title: 'Acid-Base Reactions',
        body: 'A hydrogen ion ($\\ce{H+}$) is a single proton. In an acid-base reaction, a proton transfers from an acid to a base.',
        parts: [
          {
            title: 'A Single Proton',
            see: 'hydronium',
            body: 'A hydrogen atom holds one positive proton and one negative electron. When it loses that electron, $\\ce{H+}$ is a single bare proton, just like the $\\ce{H+}$ that met $\\ce{OH-}$ in Bench 4.'
          },
          {
            title: 'Acids and Bases',
            body: 'In an acid-base reaction, a proton ($\\ce{H+}$) moves from one molecule (the acid) to another molecule (the base). Check every vessel carefully to see where H actually goes.'
          }
        ]
      },
      prompt: 'In which reactions does a proton ($\\ce{H+}$) transfer from an acid to a base?',
      widget,
      table: tbl({
        pieces: S3_POTS.map((p, i) => kvessel(p.id, p.name, { x: 11 + i * 19, y: 62 }, { eq: p.eq })),
        fixtures: [w.fixture],
        zones: {
          slots: [w.slot],
          trays: trayZone(S3_TRAYS, { x: 103, y: 14.5 }, 25.5, { w: 38, h: 18.5, cell: 18, cellH: 13 })
        }
      }, 124, 72, { x: 121, y: 69.5 }),
      hints: [
        'Place each vessel on the test plate and press Run to see where hydrogen (H) moves.',
        'Check whether an $\\ce{H+}$ leaves one molecule and joins a different molecule after the reaction.',
        'Having $\\ce{HCl}$ present is not enough, so check whether $\\ce{H+}$ actually moves to another molecule rather than forming $\\ce{H2}$ gas.'
      ],
      check(state) {
        const res = sortCheck(state, S3_POTS, S3_TRAYS, p => (protonTransfer(eqOf(p.eq)) ? 'ring' : 'none'), (p, tray, t) => {
          if (!ranVessel(t, 'win', p.id)) return `${p.name} has not been tested on the plate yet.`;
          const tr = protonTransfer(eqOf(p.eq));
          return tr
            ? `${p.name} transfers $\\ce{H+}$ from ${pretty(tr.donor)} to ${pretty(tr.acceptor)}.`
            : `${p.name} does not transfer $\\ce{H+}$ to another molecule.`;
        });
        if (res.ok) {
          const unrun = S3_POTS.find(p => !ranVessel(state.table, 'win', p.id));
          if (unrun) return { ok: false, notYet: true, msg: `Test ${unrun.name} on the plate before submitting.` };
        }
        return res;
      },
      reward: {
        log: 'A hydrogen ion passes from an acid to a base.',
        title: 'Acid-Base Reaction',
        body: 'When an $\\ce{H+}$ moves from one molecule (the acid) to another (the base), the reaction is acid-base. $\\ce{Mg + 2 HCl}$ makes $\\ce{H2}$ gas instead, so it is not acid-base.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const p = ionPotFixture('pot', { x: 45, y: 26 }, { window: true, mixes: MIXES, letters: true });
    return {
      id: 's3b-solid',
      title: 'A Solid Forms',
      briefing: {
        speaker: SPEAKER,
        see: 'precipitate',
        title: 'Precipitation Reactions',
        body: 'In a precipitation reaction, two solutions mix and some of their ions lock together into a solid. The solid is called a precipitate.',
        parts: [
          {
            title: 'Another Kind of Change',
            body: 'In Stage 3, a proton moved from an acid to a base. When two solutions mix, something else can happen instead: ions can leave the water.'
          },
          {
            title: 'Precipitation Reactions',
            see: 'precipitate',
            body: 'If a positive ion from one solution and a negative ion from the other lock together into a solid, the reaction is a precipitation reaction. The solid is the precipitate you filtered in Bench 4.'
          }
        ]
      },
      prompt: 'Which of the four mixtures are precipitation reactions?',
      widget,
      table: tbl({
        pieces: MIX_CARDS.map((m, i) => tag(m.id, m.label, { x: 15 + i * 28, y: 65 })),
        fixtures: [p.fixture],
        zones: { slots: p.slots, trays: trayZone(MIX_TRAYS, { x: 107, y: 17.5 }, 29, { w: 34, h: 23, cell: 32, cellH: 11.4 }) }
      }, 126, 74),
      hints: [
        'Use the Mixture dial to choose a pair of solutions, then press Mix.',
        'Compare the ions still moving in the After flask with any ions packed at the bottom.',
        'A mixture can react and still stay clear, so look for a solid rather than for any change at all.'
      ],
      check(state) {
        const t = state.table;
        const where = MIX_CARDS.map(m => ({ m, tray: trayOf(t, m.id) }));
        if (where.every(w => !w.tray)) return { ok: false, notYet: true, msg: 'Put each mixture in a tray.' };
        const done = mixesRun(t, 'pot');
        const unmixed = done.findIndex(x => !x);
        if (unmixed >= 0) return { ok: false, notYet: true, msg: `${MIX_CARDS[unmixed].label} has not been mixed yet.` };
        const wrong = where.find(w => w.tray && (w.tray === 'solid') !== w.m.solid);
        if (wrong) {
          const saw = wrong.m.solid ? 'ions packed into a solid at the bottom of the flask' : wrong.m.water ? 'new water molecules, and nothing at the bottom of the flask' : 'all of its ions still dissolved';
          return { ok: false, msg: `${wrong.m.label} ended with ${saw}.` };
        }
        const loose = where.find(w => !w.tray);
        if (loose) return { ok: false, notYet: true, msg: `${loose.m.label} is not in a tray yet.` };
        return { ok: true };
      },
      reward: {
        log: 'Two of the four mixtures made a solid.',
        title: 'Precipitation Reaction',
        body: 'Mixtures A and C made a solid from two clear solutions, so they are precipitation reactions. Mixture B reacted to make water but stayed clear, and nothing in Mixture D reacted.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const w = windowFixture('win', { x: 41, y: 24 }, { mode: 'electrons', w: 78, cases: [{ name: 'Zinc strip', eq: S4_EQ }], title: 'Particle view' });
    return {
      id: 's4-electrons',
      title: 'Zinc in Copper Sulfate',
      briefing: {
        speaker: SPEAKER,
        see: 'redox-transfer',
        title: 'Oxidation and Reduction',
        body: 'Watch the orange dots (electrons) move when you press Run. Losing electrons is oxidation, and gaining electrons is reduction.',
        parts: [
          {
            title: 'From Protons to Electrons',
            see: 'redox-transfer',
            body: 'In Stage 3, a proton moved between molecules. In many other reactions, electrons move between atoms instead.'
          },
          {
            title: 'Oxidation and Reduction',
            body: 'Watch the orange dots (electrons) move when you press Run. Losing electrons is oxidation, gaining negative electrons is reduction (it lowers the charge), and together that is a redox reaction.'
          }
        ]
      },
      prompt: 'Which particle loses electrons (is oxidized) and which gains electrons (is reduced)?',
      widget,
      table: tbl({
        pieces: S4_PARTS.map((p, i) => tag(p.id, p.label, { x: 18 + i * 28, y: 57 })),
        fixtures: [w],
        zones: {
          slots: [
            { id: 'gave', label: 'Oxidized', at: { x: 99, y: 16 }, size: { w: 30, h: 14 } },
            { id: 'took', label: 'Reduced', at: { x: 99, y: 40 }, size: { w: 30, h: 14 } }
          ]
        }
      }, 118, 66),
      hints: [
        'Press Run and watch which atom the orange electron dots leave and which atom they land on.',
        'Check which atom starts with the electrons and loses them, and which ion gains them.',
        'The particle that loses electrons is oxidized; the one that gains them is reduced.'
      ],
      check(state) {
        const t = state.table;
        const gave = S4_PARTS.find(p => slotOf(t, p.id) === 'gave');
        const took = S4_PARTS.find(p => slotOf(t, p.id) === 'took');
        if (!gave && !took) return { ok: false, notYet: true, msg: 'Drag a particle into each slot.' };
        if (!gave || !took) return { ok: false, notYet: true, msg: 'Fill both slots.' };
        if (!ranPot(t, 'win', 0)) return { ok: false, notYet: true, msg: 'Run the particle view first.' };
        if (gave.el === 'Zn' && took.el === 'Cu') return { ok: true };
        if (gave.el === 'SO4' || took.el === 'SO4') return { ok: false, msg: `${S4_PARTS[2].label} has no electrons (orange dots) moving in the reaction.` };
        if (gave.el === 'Cu') return { ok: false, msg: `${gave.label} gains the orange electron dots rather than losing them.` };
        return { ok: false, msg: `${took.label} loses its orange electron dots rather than gaining them.` };
      },
      reward: {
        log: 'Zinc lost 2 electrons; copper gained them.',
        title: 'Oxidation and Reduction',
        body: 'Zinc lost two electrons and was oxidized; $\\ce{Cu^{2+}}$ gained them and was reduced. A reaction where electrons move is a redox reaction (reduction + oxidation).'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const walk = oxwalkFixture('walk', { x: 52, y: 24 }, { species: 'CO2', charge: 0, unknown: 'C', title: 'Step-by-step example: $\\ce{CO2}$', w: 98, h: 42 });
    return {
      id: 's5-ox-neutral',
      title: 'Oxidation Numbers (Molecules)',
      briefing: {
        speaker: SPEAKER,
        title: 'Oxidation Numbers',
        body: 'An oxidation number tracks how electrons are counted on each atom. Oxygen is usually $-2$, and a neutral molecule adds up to $0$.',
        parts: [
          {
            title: 'Tracking Shared Electrons',
            body: 'In Stage 5, electrons moved completely between $\\ce{Zn}$ and $\\ce{Cu^{2+}}$. When atoms share electrons in molecules, oxidation numbers act as a bookkeeping count of those electrons.'
          },
          {
            title: 'The Oxygen Rule',
            body: 'Oxygen pulls shared electrons strongly, like an $\\ce{O^{2-}}$ ion from Bench 1, so it usually counts as $-2$. In a neutral molecule, all oxidation numbers add up to $0$.'
          }
        ]
      },
      prompt: 'What is the oxidation number of sulfur in $\\ce{SO3}$?',
      entry: { id: 'on', label: 'Oxidation number of $\\ce{S}$', unit: '' },
      widget,
      table: tbl({
        fixtures: [
          walk,
          plaqueFixture('rules', 'Oxidation number rules', { x: 52, y: 55 }, ['A lone atom: 0 · Oxygen: $-2$ · Hydrogen: $+1$', 'Sum of oxidation numbers = overall charge'], { w: 98 })
        ],
        zones: { slots: [] }
      }, 106, 66, { x: 103, y: 2.5 }),
      hints: [
        'Click "Next step" on the $\\ce{CO2}$ example to see how each oxygen is set to $-2$ and the unknown atom is solved.',
        '$\\ce{SO3}$ is a neutral molecule, so sulfur plus three oxygens must add up to 0.',
        'Each of the three oxygens counts as $-2$, so find the number on sulfur that balances them to 0.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'on');
        if (!(Number.isFinite(v)) || state.table.entries.on === undefined || state.table.entries.on === '') return { ok: false, notYet: true, msg: 'Type the oxidation number of sulfur.' };
        if (v === S_NUMBER) return { ok: true };
        const total = v + 3 * -2;
        return { ok: false, msg: `With ${sgn(v)} on sulfur and $-2$ on each of three oxygens, the total is ${sgn(total)}, not 0.` };
      },
      reward: {
        log: 'Sulfur has oxidation number $+6$ in $\\ce{SO3}$.',
        title: 'Oxidation Numbers in Neutral Molecules',
        body: 'Three oxygens at $-2$ make $-6$, and $\\ce{SO3}$ is neutral (total 0), so sulfur has oxidation number $+6$.',
        math: {
          find: 'the oxidation number of sulfur in $\\ce{SO3}$',
          steps: [
            { tex: '\\text{S} + 3(-2) = 0', say: 'Set the sum equal to $0$ because $\\ce{SO3}$ is neutral, with each oxygen at $-2$.' },
            { tex: '\\text{S} \\hl{- 6} = 0', say: 'Multiply $3$ oxygen atoms by $-2$ to get $-6$.' },
            { tex: '\\text{S} = \\hl{+6}', say: 'Add $6$ to both sides to find sulfur\'s oxidation number.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const walk = oxwalkFixture('walk', { x: 52, y: 24 }, { species: 'NO3', charge: -1, unknown: 'N', title: 'Step-by-step example: $\\ce{NO3-}$', w: 98, h: 42 });
    return {
      id: 's6-ox-ion',
      title: 'Oxidation Numbers (Ions)',
      briefing: {
        speaker: SPEAKER,
        title: 'Charged Ions',
        body: 'For a charged ion, the oxidation numbers add up to the ion\'s overall charge instead of $0$. Walk through $\\ce{NO3-}$, then solve $\\ce{MnO4-}$.',
        parts: [
          {
            title: 'When the Whole Group Carries a Charge',
            body: 'In Stage 6, the oxidation numbers in neutral $\\ce{SO3}$ summed to $0$. For a charged multi-atom (polyatomic) ion, the oxidation numbers add up to the ion\'s overall charge instead.'
          },
          {
            title: 'Walk Through Nitrate First',
            body: 'Step through $\\ce{NO3-}$, where the sum equals $-1$. Then find the oxidation number of manganese in $\\ce{MnO4-}$.'
          }
        ]
      },
      prompt: 'What is the oxidation number of manganese in $\\ce{MnO4-}$?',
      entry: { id: 'on', label: 'Oxidation number of $\\ce{Mn}$', unit: '' },
      widget,
      table: tbl({
        fixtures: [
          walk,
          plaqueFixture('rules', 'Oxidation number rules', { x: 52, y: 55 }, ['A lone atom: 0 · Oxygen: $-2$ · Hydrogen: $+1$', 'Sum of oxidation numbers = overall charge'], { w: 98 })
        ],
        zones: { slots: [] }
      }, 106, 66, { x: 103, y: 2.5 }),
      hints: [
        'Walk through steps 1–4 on $\\ce{NO3-}$ to see how the $-1$ charge changes the total.',
        '$\\ce{MnO4-}$ has four oxygens (each $-2$) and an overall charge of $-1$.',
        'Find the oxidation number on $\\ce{Mn}$ so that $\\ce{Mn}$ plus four oxygens equals $-1$.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'on');
        if (!(Number.isFinite(v)) || state.table.entries.on === undefined || state.table.entries.on === '') return { ok: false, notYet: true, msg: 'Type the oxidation number of manganese.' };
        if (v === MN_NUMBER) return { ok: true };
        const total = v + 4 * -2;
        return { ok: false, msg: `With ${sgn(v)} on manganese and $-2$ on each of four oxygens, the total is ${sgn(total)}, not the ion's charge of ${sgn(S6_ASKED.charge)}.` };
      },
      reward: {
        log: 'Manganese has oxidation number $+7$ in $\\ce{MnO4-}$.',
        title: 'Oxidation Number',
        body: 'Four oxygens at $-2$ make $-8$, and the ion\'s charge is $-1$, so manganese has oxidation number $+7$. A rising oxidation number means oxidation; a falling one means reduction.',
        math: {
          find: 'the oxidation number of manganese in $\\ce{MnO4-}$',
          steps: [
            { tex: '\\text{Mn} + 4(-2) = -1', say: 'Set the sum equal to $-1$ because $\\ce{MnO4-}$ carries a $-1$ charge.' },
            { tex: '\\text{Mn} \\hl{- 8} = -1', say: 'Four oxygen atoms at $-2$ each total $-8$.' },
            { tex: '\\text{Mn} = -1 \\hl{+ 8} = \\hl{+7}', say: 'Add $8$ to both sides to find manganese\'s oxidation number.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const w = windowFixture('win', { x: 41, y: 28 }, { mode: 'pieces', slot: true, w: 78, picture: 35, cases: SWAPS, title: 'Particle view' });
    return {
      id: 's6b-swap',
      title: 'Trading Places',
      briefing: {
        speaker: SPEAKER,
        title: 'Single and Double Replacement',
        body: 'In a single replacement, one element takes the place of another in a compound. In a double replacement, two compounds swap ions.',
        parts: [
          {
            title: 'Back to the "Neither" Tray',
            body: 'In Stage 1, zinc and copper sulfate went in the "Neither" tray, because two substances made two others. Many reactions have that shape, and they come in two kinds.'
          },
          {
            title: 'Single Replacement',
            body: 'In a single replacement, an element on its own takes the place of another element in a compound. Zinc takes the place of copper in $\\ce{Zn + CuSO4 -> ZnSO4 + Cu}$.'
          },
          {
            title: 'Double Replacement',
            body: 'In a double replacement, two compounds swap ions: $\\ce{AgNO3 + KBr -> AgBr + KNO3}$. Use oxidation numbers to decide whether each reaction is redox.'
          }
        ]
      },
      prompt: 'Is each reaction a single or a double replacement, and is it also redox?',
      widget,
      table: tbl({
        pieces: SWAPS.map((p, i) => kvessel(p.id, p.name, { x: 13 + i * 22, y: 80 }, { eq: p.eq })),
        fixtures: [
          w.fixture,
          plaqueFixture('rules', 'Oxidation number rules', { x: 41, y: 63 }, ['An element on its own: 0', 'An ion made of one atom: the charge of the ion'], { w: 78 })
        ],
        zones: {
          slots: [w.slot],
          trays: trayZone(SWAP_TRAYS, { x: 109, y: 12 }, 18.6, { w: 52, h: 12.5, cell: 17, cellH: 12 })
        }
      }, 137, 88, { x: 134, y: 84.5 }),
      hints: [
        'Place each vessel on the test plate and press Run to see what each side of the reaction holds.',
        'Look for an element standing on its own, then compare its oxidation number before and after.',
        'If any element has a different oxidation number after the reaction, electrons moved and the reaction is redox.'
      ],
      check(state) {
        const res = sortCheck(state, SWAPS, SWAP_TRAYS, swapTray, (p, tray, t) => {
          if (!ranVessel(t, 'win', p.id)) return `${p.name} has not been tested on the plate yet.`;
          const single = replacementOf(eqOf(p.eq)) === 'single';
          if (tray.startsWith('single') !== single) return single ? `${p.name} started with an element on its own and ended with a different one on its own.` : `${p.name} started with two compounds and ended with two compounds.`;
          return `${p.name} is in "${trayLabel(SWAP_TRAYS, tray)}", but that does not match the oxidation numbers before and after.`;
        });
        if (res.ok) {
          const unrun = SWAPS.find(p => !ranVessel(state.table, 'win', p.id));
          if (unrun) return { ok: false, notYet: true, msg: `Test ${unrun.name} on the plate before submitting.` };
        }
        return res;
      },
      reward: {
        log: 'All three single replacements were redox; none of the double replacements were.',
        title: 'Single and Double Replacement',
        body: 'In every single replacement, a lone element at 0 became an ion, so electrons moved. In every double replacement, the ions only changed partners and kept their charges, so none of them was redox.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 9 */
  (() => {
    const rows = S7_CARDS.map((c, i) => ({ card: c.id, x: 32, y: 8.6 + i * 13.05 }));
    const board = kboardFixture('board', { x: 32, y: 43 }, { rows, w: 60, h: 82 });
    const look = lookFixture('look', { x: 88, y: 43 }, { w: 46, h: 82, btnH: 10.6 });
    return {
      id: 's7-sort',
      title: 'The Furnace Log',
      briefing: {
        speaker: SPEAKER,
        title: 'More Than One Type',
        body: 'You now know six reaction types. Because these types describe different features, a single reaction can belong to more than one type at once.',
        parts: [
          {
            title: 'Putting All Six Together',
            body: 'You have seen synthesis, decomposition, combustion, acid-base, precipitation, and redox reactions. A lone pure element (like $\\ce{O2}$, $\\ce{Mg}$, or $\\ce{Zn}$) has oxidation number $0$, hydrogen is usually $+1$, and any change in oxidation numbers marks a redox reaction.'
          },
          {
            title: 'Overlapping Labels',
            body: 'Because the types test different features (joining, splitting, burning in $\\ce{O2}$, $\\ce{H+}$ transfer, a solid forming, or electron transfer), one reaction can fit several types at once.'
          }
        ]
      },
      prompt: 'Which reaction types describe each equation on the furnace log?',
      widget,
      table: tbl({
        pieces: S7_CARDS.map((c, i) => rxn(c.id, c.eq, { x: rows[i].x, y: rows[i].y })),
        fixtures: [board, look],
        zones: { slots: [] }
      }, 116, 86, { x: 113, y: 2.5 }),
      hints: [
        'Click a reaction type on the right panel, then click every reaction card that fits it.',
        'Check each equation under all six reaction types: synthesis, decomposition, combustion, acid-base, precipitation, and redox.',
        'Test every feature separately, because one equation can satisfy more than one type at the same time.'
      ],
      check(state) {
        const t = state.table;
        const filed = filedKinds(t);
        const cards = Object.values(t.pieces).filter(p => p.kind === 'rxn');
        if (cards.every(c => !filed[c.id].size)) return { ok: false, notYet: true, msg: 'Select a reaction type on the panel, then click the matching reaction cards.' };
        for (const c of cards) {
          const want = kindsOfCard(c);
          for (const k of KINDS) {
            const has = filed[c.id].has(k);
            if (want.has(k) && !has) return { ok: false, msg: `${c.label} is missing at least one reaction type. Check it under all six types on the panel.` };
            if (!want.has(k) && has) return { ok: false, msg: `${c.label} is labeled ${KIND_LABEL[k]}, which does not match its equation.` };
          }
        }
        return { ok: true };
      },
      reward: {
        log: 'Magnesium burning is a synthesis, a combustion and a redox reaction.',
        title: 'A Reaction Has Many Types',
        body: 'Burning magnesium is a synthesis, combustion, and redox reaction. One reaction can be classified multiple ways.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 10 */
  (() => {
    const g = gasrigFixture('rig', { x: 33, y: 17.5 }, { w: 62 });
    return {
      id: 's8-gases',
      title: 'Three Gas Flasks',
      briefing: {
        speaker: SPEAKER,
        title: 'Testing Unknown Gases',
        body: 'Many reactions release colorless gases. Run all four tests on each flask to see which diagnostic reaction happens.',
        parts: [
          {
            title: 'Colorless Products',
            body: 'Decomposition, combustion, and reactions with acids often release colorless gases that all look the same inside a flask.'
          },
          {
            title: 'Diagnostic Reactions',
            body: 'Four tests check each gas: $\\ce{O2}$ relights a glowing wooden splint, $\\ce{H2}$ pops with a lit splint, $\\ce{CO2}$ clouds limewater (a clear calcium solution), and $\\ce{H2O}$ vapor mists cold glass. $\\ce{N2}$ triggers none of those tests.'
          }
        ]
      },
      prompt: 'Which gas is in each sample flask?',
      widget,
      table: tbl({
        pieces: [
          ...S8_SAMPLES.map((s, i) => gjar(s.id, s.name, { x: 12 + i * 21, y: 60 }, { gas: [s.gas] })),
          ...S8_NAMES.map((n, i) => tag(n.id, n.label, { x: 80, y: 11 + i * 15.5 }))
        ],
        fixtures: [
          g.fixture,
          plaqueFixture('guide', 'Gas test guide', { x: 33, y: 42.5 }, [
            '$\\ce{O2}$: relights glowing · $\\ce{H2}$: pops lit',
            '$\\ce{CO2}$: clouds limewater · $\\ce{N2}$: no change'
          ], { w: 62 })
        ],
        zones: {
          slots: [
            g.slot,
            ...S8_SAMPLES.map((s, i) => ({ id: `n${s.id}`, label: s.name, at: { x: 110, y: 14 + i * 20 }, size: { w: 26, h: 12 } }))
          ]
        }
      }, 126, 70, { x: 123, y: 67.5 }),
      hints: [
        'Place each sample flask on the gas analyzer slot and press Test to run all four tests at once.',
        'Compare each flask\'s test results with the Gas test guide.',
        'Drag the matching gas name into each sample\'s slot.'
      ],
      check(state) {
        const t = state.table;
        const named = S8_SAMPLES.map(s => ({ s, name: S8_NAMES.find(n => slotOf(t, n.id) === `n${s.id}`) }));
        if (named.every(x => !x.name)) return { ok: false, notYet: true, msg: 'Drag a name onto each sample.' };
        const open = named.find(x => !x.name);
        const wrong = named.find(x => x.name && x.name.gas !== x.s.gas);
        if (!wrong && !open) {
          const untested = S8_SAMPLES.find(s => !t.recorder.rows.some(r => r.label === `rig|${s.id}|all`));
          if (untested) return { ok: false, notYet: true, msg: `Test ${untested.name} in the gas tester before submitting.` };
          return { ok: true };
        }
        if (wrong) {
          const tested = t.recorder.rows.some(r => r.label === `rig|${wrong.s.id}|all`);
          if (!tested) return { ok: false, msg: `${wrong.s.name} has not been tested yet.` };
          const seen = GAS_TEST_ORDER.map(k => `${GAS_TESTS[k].label}: ${gasTest([wrong.s.gas], k).text.toLowerCase()}`).join('; ');
          return { ok: false, msg: `${wrong.s.name} is named ${wrong.name.label}, but its tests gave ${seen}.` };
        }
        return { ok: false, notYet: true, msg: `${open.s.name} has no name yet.` };
      },
      reward: {
        log: 'Each gas has a test pattern that tells it from the others.',
        title: 'Gas Tests',
        body: 'Oxygen relights a glowing splint, hydrogen pops with a lit one, and carbon dioxide turns limewater cloudy. Nitrogen changes none of them.'
      }
    };
  })()
];

/** The gases a burn of the fuel leaves. */
function burnerGases() { return ['CO2', 'H2O']; }

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'Reactions are classified by what changes: synthesis joins substances, decomposition splits them, combustion burns a carbon compound in oxygen, acid-base transfers a proton, precipitation makes a solid from solutions, and redox transfers electrons. One reaction can belong to several types at once.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const run = id => ({ run: id });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const tap = id => ({ flip: id });

const fileVessels = (pots, trayOfPot) => pots.flatMap(p => [put(p.id, 'slot:win.seat'), run('win'), put(p.id, `tray:${trayOfPot(p)}`)]);

const mixAll = MIXES.flatMap((_, i) => [dial('pot', 'mix', i + 1), run('pot')]);

const S8_SOLVE = [
  ...S8_SAMPLES.flatMap(s => [put(s.id, 'slot:rig.seat'), run('rig')]),
  ...S8_SAMPLES.map(s => put(S8_NAMES.find(n => n.gas === s.gas).id, `slot:n${s.id}`))
];

const lightKinds = pick => KINDS.flatMap((k, i) => [dial('look', 'look', i + 1), ...S7_CARDS.filter(c => pick(c, k)).map(c => tap(c.id))]);

export const SOLUTIONS = [
  fileVessels(S1_POTS, p => SHAPE_TRAY[shapeOf(eqOf(p.eq))]),
  [put('fuel', 'slot:burn.fuel'), run('burn'), put('co2', 'tray:made'), put('water', 'tray:made')],
  fileVessels(S3_POTS, p => (protonTransfer(eqOf(p.eq)) ? 'ring' : 'none')),
  [...mixAll, ...MIX_CARDS.map(m => put(m.id, `tray:${m.solid ? 'solid' : 'clear'}`))],
  [run('win'), put('zn', 'slot:gave'), put('cu', 'slot:took')],
  [run('walk'), run('walk'), run('walk'), typed('on', '6')],
  [run('walk'), run('walk'), run('walk'), typed('on', '7')],
  fileVessels(SWAPS, swapTray),
  lightKinds((c, k) => kindsFull(eqOf(c.eq)).has(k)),
  S8_SOLVE
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [...fileVessels(S1_POTS, p => SHAPE_TRAY[shapeOf(eqOf(p.eq))]).slice(0, 15), put('pf', 'slot:win.seat'), run('win'), put('pf', 'tray:join')],
  [put('fuel', 'slot:burn.fuel'), run('burn'), put('carbon', 'tray:made'), put('water', 'tray:made')],
  [...fileVessels(S3_POTS, p => (protonTransfer(eqOf(p.eq)) ? 'ring' : 'none')).slice(0, 12), put('pe', 'slot:win.seat'), run('win'), put('pe', 'tray:ring')],
  [...mixAll, put('m1', 'tray:solid'), put('m2', 'tray:solid'), put('m3', 'tray:solid'), put('m4', 'tray:clear')],
  [run('win'), put('cu', 'slot:gave'), put('zn', 'slot:took')],
  [typed('on', '4')],
  [typed('on', '8')],
  fileVessels(SWAPS, p => (p.id === 'wd' ? 'double-redox' : swapTray(p))),
  [dial('look', 'look', 1), tap('mg'), dial('look', 'look', 6), tap('zn')],
  [put(S8_SAMPLES[0].id, 'slot:rig.seat'), run('rig'), put('nH2', 'slot:nga')]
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

/** Values worked from the planner for the verifier's hand-worked checks. */
export const CHECKS = {
  S1_POTS, S3_POTS, S4_EQ, S7_CARDS, S8_SAMPLES, MIXES, MIX_CARDS, SWAPS,
  answers: { s: S_NUMBER, mn: MN_NUMBER }
};
