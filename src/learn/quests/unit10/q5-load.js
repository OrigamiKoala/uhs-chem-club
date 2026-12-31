/**
 * Unit 10 · Bench 5 — Under Load (q5-load)
 *
 * Brinewire's bench for cells away from standard conditions (CED 9.10), on the cell kit (`table/kits/cell.js`; the instruments are in
 * `cell-load.js`: a tin–lead cell driving a load with ion windows and a plot, two-beaker cells with set concentrations, and a concentration cell
 * with an ammeter). Eight stages and ONE click: the belief that a cell holds its voltage until it is empty, and that a dead cell is an empty one.
 *
 *   1  PREDICT: a tin–lead cell is run until the voltmeter reads zero; what does each beaker hold?
 *   2  TEST: run it; the voltage falls to zero while both ion windows are still full of dots
 *   3  the balance point: Sn²⁺/Pb²⁺ ratio matches K = 2.5                                            -> reaction quotient, Q
 *   4  more zinc ions in the zinc beaker: the voltage falls                                          (9.10.A.1)
 *   5  typed: the voltage of a zinc–copper cell with 1.0 M and 0.0010 M ions                         -> Nernst equation
 *   7  rank three prepared zinc–copper cells by voltage
 *   8  a copper cell with a 1.0 M and a 0.010 M beaker: which electrode do electrons leave           -> concentration cell
 *   9  typed: the voltage of a silver concentration cell (0.010 M vs 1.0 M Ag⁺)
 *
 * THE WRONG MODEL IS ON THE TABLE. The tin and lead cell stops while its tin window holds 72 dots and its lead window 28: the reaction
 * ran down to a balance and both ions are still there. A dead cell is not an empty cell.
 *
 * Every figure is `engine/celldata.js` and `engine/celldata-q5.js`. The CED says Le Châtelier's principle does not apply to cells (9.10.A.2),
 * so nothing here says a reaction "shifts". This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { cellTable, plaqueFixture, note, pieceIn, voltText, canPiece } from '../../table/kits/cell.js';
import { loadFixture, loadRead, readFixture, readRead, ccFixture, ccRead } from '../../table/kits/cell-load.js';
import { cellE0, nernst, fmt } from '../../engine/celldata.js';
import { LOAD, CONC_STEPS, loadAt, balanceOf, readAt, concCellRead, concLabel, milliText } from '../../engine/celldata-q5.js';

import { attachScenes } from '../../table/kits/cell-attach.js';
import { attachCloseUps } from '../../table/kits/cell-close.js';
import { pairFixture } from '../../table/kits/cell-pair.js';
import { matterTable, tag } from '../../table/kits/matter.js';
import { traceFixture, traceRead, sample } from '../../table/kits/matter-trial.js';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\breaction quotient\b/i, introducedAt: 3 },
  { term: /\bQ\b/, introducedAt: 3 },
  { term: /\bNernst\b/, introducedAt: 5 },
  { term: /\bconcentration cells?\b/i, introducedAt: 8 }
];

/** Built quests whose words this bench uses (E° and K are theirs). */
export const BUILDS_ON = ['unit10/q4-potential'];

export function toolNoteFor() { return null; }

const SPEAKER = 'Vess';
const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit10/q5-load';
const GUESS = {
  tin: 'All the tin ions are gone',
  lead: 'All the lead ions are gone',
  empty: 'Both beakers are empty of ions',
  both: 'Both kinds of ion are still there'
};

/* ---------------------------------------------------------------- what each stage puts on the table (inputs; every figure shown is the planner's) */

const START = { cAnode0: 1, cCathode0: 1 };
/** Stages 2 and 3: tin (gives its ions) against lead. */
const TL = { anode: 'sn', cathode: 'pb' };
const END = () => loadAt(TL.cathode, TL.anode, START, LOAD.maxTick);
/** Stage 5: the zinc–copper cell with 1.0 M zinc ions and 0.0010 M copper ions. */
const S5_CELL = { aC: 1, cC: 0.001 };
/** Stage 7: the copper concentration cell. */
const S6_CC = { metal: 'cu', cLeft: 1, cRight: 0.01 };
/** Stage 8: three prepared zinc–copper cells: [fixture, card, name, zinc concentration, copper concentration]. */
const S7_CELLS = [['fa', 'ta', 'Cell A', 1, 1], ['fb', 'tb', 'Cell B', 1, 0.01], ['fc', 'tc', 'Cell C', 0.01, 1]];
const S7_V = c => readAt('cu', 'zn', c[3], c[4]);
const S7_WANT = [...S7_CELLS].sort((p, q) => S7_V(p) - S7_V(q));
/** Stage 9: the silver concentration cell. */
const S8_CC = { metal: 'ag', cLeft: 0.01, cRight: 1.0 };
const TOL_V = 0.012 + 1e-9;
const TOL_CC = 0.008 + 1e-9;

const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });
const run = fixture => ({ run: fixture });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const times = (n, f) => Array.from({ length: n }, f);
const PRESSES = LOAD.maxTick / LOAD.perPress;

const readsOf = t => readRead({ fixtures: t.fixtures }, 'rig');

/** Stage 6: sulfide leaves 1.0e-6 M of one ion: E = 1.10 ∓ (0.0592 / 2)(6) = 0.92 V or 1.28 V. */
export const SULFIDE = [{ name: 'Copper beaker', M: 'Cu', E: 1.1 - 0.0296 * 6 }, { name: 'Zinc beaker', M: 'Zn', E: 1.1 + 0.0296 * 6 }];

/* ---------------------------------------------------------------- stages */

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Run Until It Stops',
    choice: { slot: 'guess', options: ['tin', 'lead', 'empty', 'both'] },
    predict: true,
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'A Cell with a Small K',
          body: 'In Bench 4 Stage 8, zinc–silver had $E^\\circ = 1.56\\text{ V}$ and a huge $K \\approx 10^{53}$. A tin–lead cell has only $E^\\circ = 0.012\\text{ V}$, giving a small $K = 2.5$.'
        },
        {
          title: 'Predict the Stopping Point',
          body: 'Because $K$ is small, we can watch this cell run all the way down to 0 V on the bench. Predict what remains inside the two beakers when it stops.'
        }
      ],
      body: 'A tin–lead cell has $E^\\circ = 0.012\\text{ V}$ and $K = 2.5$, so it reaches 0 V quickly. Predict which ions remain when it stops.'
    },
    prompt: 'Predict: When a tin-and-lead battery powers a lamp until it stops, what is left in each beaker?',
    widget,
    table: cellTable({
      pieces: [
        note('tin', GUESS.tin, { x: 26, y: 10 }),
        note('lead', GUESS.lead, { x: 76, y: 10 }),
        note('empty', GUESS.empty, { x: 26, y: 29 }),
        note('both', GUESS.both, { x: 76, y: 29 })
      ],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 132, y: 20 }, size: { w: 46, h: 16 } }] }
    }, { w: 160, h: 106 }),
    hints: [
      'Look at the tin-and-lead cell setup shown under the choices.',
      'Think about what happens to both ion counts as the battery powers the lamp.',
      'Consider whether a battery stops because one ion hits zero or because the reaction reaches balance.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction first.' };
      return { ok: true };
    },
    onClear(state) {
      const card = pieceIn(state.table, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction saved.',
      title: 'Prediction Saved',
      body: 'Next, run the tin-and-lead cell until it stops and watch the ions in both beakers.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-run',
    title: 'The Cell Runs Down',
    choice: { slot: 'ans', options: ['both', 'tinOnly', 'leadOnly', 'neither'] },
    get prompt() { return guessLine('Which ions remain at 0 V?', recall(QUEST_KEY)); },
    widget,
    table: cellTable({
      fixtures: [
        loadFixture('load', { x: 88, y: 39 }, { ...TL })
      ],
      pieces: [
        note('both', 'Both Sn²⁺ and Pb²⁺ are still present', { x: 26, y: 10 }),
        note('tinOnly', 'Only Sn²⁺ is left (all Pb²⁺ is gone)', { x: 76, y: 10 }),
        note('leadOnly', 'Only Pb²⁺ is left (all Sn²⁺ is gone)', { x: 26, y: 29 }),
        note('neither', 'Neither ion is left', { x: 76, y: 29 })
      ],
      zones: { slots: [{ id: 'ans', label: 'Answer', at: { x: 132, y: 20 }, size: { w: 46, h: 16 } }] }
    }, { w: 176, h: 120 }),
    hints: [
      'Press "Run" repeatedly until the voltmeter reaches 0 V and watch both particle views.',
      'Look at the tin and lead ion counts once the voltage drops to zero.',
      'At 0 V, check whether either beaker is empty or if both still hold ions.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer first.' };
      if (card.id === 'both') return { ok: true };
      const r = loadRead({ fixtures: state.table.fixtures }, 'load');
      if (!r.ran) return { ok: false, msg: `Press "Run" first; the beakers currently hold ${r.now.nAnode} tin and ${r.now.nCathode} lead ions.` };
      return { ok: false, msg: `At step ${r.tick}, the voltage is ${milliText(r.now.E)} V; the tin beaker view holds ${r.now.nAnode} ions and the lead beaker view holds ${r.now.nCathode}.` };
    },
    get reward() {
      const e = END();
      const g = recall(QUEST_KEY);
      const said = g === 'both' ? 'As you predicted, both' : g ? 'Unlike your prediction, both' : 'Both';
      return {
        log: 'The voltage fell to zero with both ions still in the beakers.',
        title: 'A Dead Cell Is Not Empty',
        body: `${said} ions were still present when the voltage dropped from ${milliText(loadAt(TL.cathode, TL.anode, START, 0).E)} V to ${milliText(e.E)} V (${e.nAnode} tin, ${e.nCathode} lead). A dead cell stops before running empty.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's4-balance',
    title: 'The Balance Point',
    choice: { slot: 'reason', options: ['out', 'equal', 'eq'] },
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Where Did It Stop?',
          body: 'In Stage 2, the tin–lead cell hit 0 V while 72 $\\ce{Sn^{2+}}$ (tin) and 28 $\\ce{Pb^{2+}}$ (lead) ions were still inside the particle views. Square brackets like $[\\ce{Sn^{2+}}]$ mean concentration, and equal volumes let whole-ion counts approximate that ratio ($72/28 \\approx 2.6$).'
        },
        {
          title: 'The Reaction Quotient Q',
          see: 'k-expression',
          body: 'The reaction quotient, $Q$, is the live product-to-reactant ion ratio (here $\\frac{[\\ce{Sn^{2+}}]}{[\\ce{Pb^{2+}}]}$), leaving out solid metals because their density stays constant. Compare $Q$ in this dead cell to $K = 2.5$ on the Ion ratio limit plate.'
        }
      ],
      body: 'The reaction quotient, $Q$, is the live ratio of product ions to reactant ions (here $\\frac{[\\ce{Sn^{2+}}]}{[\\ce{Pb^{2+}}]}$). Compare $Q$ in the dead cell to $K = 2.5$.'
    },
    prompt: 'Why does the cell\'s voltage reach zero?',
    widget,
    table: cellTable({
      fixtures: [
        loadFixture('load', { x: 77, y: 39 }, { ...TL, counts: true, tick: LOAD.maxTick }),
        plaqueFixture('plate', 'Ion ratio limit', { x: 179, y: 16 }, ['$Q = \\frac{\\ce{Sn^{2+}}}{\\ce{Pb^{2+}}}$', `Balance ratio $K = ${fmt(balanceOf(TL.cathode, TL.anode, START).K, 1)}$`], { w: 46 })
      ],
      pieces: [
        note('out', 'The reactant ions ran out', { x: 26, y: 88 }),
        note('equal', 'The two kinds of ion became equal', { x: 74, y: 88 }),
        note('eq', 'The cell reached balance ($Q$ matched $K$)', { x: 50, y: 108 })
      ],
      zones: { slots: [{ id: 'reason', label: 'Why it stopped', at: { x: 179, y: 52 }, size: { w: 46, h: 15 }, single: true }] }
    }, { w: 204, h: 122 }),
    hints: [
      'Look at the tin and lead ion counts under the beakers and the $K$ value on the plate.',
      'Compare the ratio of tin ions to lead ions under the particle views with $K$.',
      'Divide the tin ion count by the lead ion count ($Q = \\frac{\\ce{Sn^{2+}}}{\\ce{Pb^{2+}}}$) and see how it compares to $K$.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'reason');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a reason first.' };
      if (card.id === 'eq') return { ok: true };
      const e = END();
      if (card.id === 'out') return { ok: false, msg: `Both beaker views still hold ions: ${e.nAnode} tin and ${e.nCathode} lead.` };
      return { ok: false, msg: `The two ion counts are not equal: ${e.nAnode} tin and ${e.nCathode} lead.` };
    },
    get reward() {
      const e = END(); const b = balanceOf(TL.cathode, TL.anode, START);
      return {
        log: 'The ratio of ions matched $K$ when the cell reached zero.',
        title: 'Reaction Quotient',
        body: `$\\frac{${e.nAnode}}{${e.nCathode}} = ${fmt(e.nAnode / e.nCathode, 1)}$, matching $K = ${fmt(b.K, 1)}$. A cell reaches equilibrium (0 V) when $Q$ catches up to $K$.`,
        math: {
          find: 'why the voltage is 0 V when the cell stops',
          steps: [
            { tex: `Q = \\frac{\\ce{Sn^{2+}}}{\\ce{Pb^{2+}}} = \\frac{\\hl{${e.nAnode}}}{\\hl{${e.nCathode}}} = \\hl{${fmt(e.nAnode / e.nCathode, 1)}}`, say: 'Count the ions in each particle view and put the product (tin) on top.' },
            { tex: `K = \\hl{${fmt(b.K, 1)}}`, say: 'This is the value of $Q$ at equilibrium, printed on the plate.' },
            { tex: `Q = K \\;\\Rightarrow\\; \\hl{E = 0\\text{ V}}`, say: 'Once $Q$ has caught up to $K$, the reaction has no driving force left in either direction, so no current flows.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's3-zinc',
    title: 'More Zinc Ions',
    choice: { slot: 'ans', options: ['rises', 'falls', 'same'] },
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Changing Q on Purpose',
          body: 'In Stage 3, you saw voltage hit zero once product buildup made $Q$ catch up to $K$. Now switch back to a zinc–copper cell, keeping $\\ce{Cu^{2+}}$ at 1.0 M and raising the product ion ($\\ce{Zn^{2+}}$) concentration directly.'
        },
        {
          title: 'Molarity Reminder',
          body: 'Concentration is measured in M (moles per liter). A 0.010 M solution has 100 times fewer dissolved ions per liter than a 1.0 M solution.'
        }
      ],
      body: 'As product ions build up, $Q$ climbs toward $K$. Concentration is measured in M (moles per liter), so test raising $\\ce{Zn^{2+}}$ from 0.010 M to 1.0 M.'
    },
    prompt: 'How does the cell voltage change when zinc ion concentration increases from 0.010 M to 1.0 M?',
    widget,
    table: cellTable({
      fixtures: [
        readFixture('rig', { x: 41, y: 44 }, { left: 'zn', right: 'cu', aC: 0.01, cC: 1, aDial: true, aLabel: 'Zn²⁺' })
      ],
      pieces: [
        note('rises', 'The voltage rises', { x: 125, y: 12 }),
        note('falls', 'The voltage falls', { x: 125, y: 28 }),
        note('same', 'The voltage stays the same', { x: 125, y: 44 })
      ],
      zones: { slots: [{ id: 'ans', label: 'Answer', at: { x: 125, y: 66 }, size: { w: 46, h: 14 } }] }
    }, { w: 170, h: 96 }),
    hints: [
      'Look at the voltage log on the cell at 0.010 M and at 1.0 M zinc ions.',
      'Compare the two lines kept on the cell, showing zinc concentration and voltage.',
      'See which way the voltage moved when the zinc concentration went up.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer first.' };
      if (card.id === 'falls') return { ok: true };
      const r = readsOf(state.table);
      if (r.rows.length < 2) return { ok: false, msg: 'Run the cell at both zinc concentrations so you can compare them.' };
      const [lo, hi] = r.rows;
      return { ok: false, msg: `The cell read ${voltText(lo.V)} V at ${concLabel(lo.aC)} zinc ions and ${voltText(hi.V)} V at ${concLabel(hi.aC)}.` };
    },
    get reward() {
      const lo = readAt('cu', 'zn', CONC_STEPS[0], 1); const hi = readAt('cu', 'zn', CONC_STEPS[1], 1);
      return {
        log: 'More zinc ions gave a lower voltage.',
        title: 'More Product, Lower Voltage',
        body: `At ${concLabel(CONC_STEPS[0])} zinc ions the cell read ${voltText(lo)} V, and at ${concLabel(CONC_STEPS[1])} it read ${voltText(hi)} V. Zinc ions are products, so more of them lowers the voltage.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's6-nernst',
    title: 'The Nernst Equation',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Two Known Points',
          body: 'From Stages 3 and 4, you know that at standard 1.0 M ($Q = 1$) the cell reads $E^\\circ$, and raising $Q$ lowers the voltage until $E = 0\\text{ V}$ at $Q = K$.'
        },
        {
          title: 'Where the Nernst Equation Comes From',
          see: 'log-scale',
          body: 'In Bench 4, $E^\\circ = \\frac{0.0592}{n}\\log K$. Subtracting $\\frac{0.0592}{n}\\log Q$ gives the Nernst equation, $E = E^\\circ - \\frac{0.0592}{n}\\log Q$ (where $E$ is live voltage): as $Q$ grows past 1, subtracting lowers $E$ from $E^\\circ$ down to $0$ at $Q = K$.'
        },
        {
          title: 'Worked Example',
          body: 'Watch the worked example reproduce Stage 4\'s 1.16 V reading (rounded to two decimal places). Then calculate the voltage of this cell before connecting a meter.'
        }
      ],
      body: 'The Nernst equation, $E = E^\\circ - \\frac{0.0592}{n}\\log Q$, adjusts $E^\\circ$ for any live ion ratio $Q$ at 25 °C.',
      worked: {
        find: 'the voltage of a zinc–copper cell with 0.010 M $\\ce{Zn^{2+}}$ and 1.0 M $\\ce{Cu^{2+}}$',
        key: [['E', 'the cell\'s voltage now, in V'], ['E^\\circ', 'its voltage with every ion at 1 M'], ['n', 'electrons moved'], ['Q', 'product ions over reactant ions']],
        steps: [
          { tex: 'E = E^\\circ - \\frac{0.0592}{n}\\log Q', say: 'The Nernst equation adjusts $E^\\circ$ for the live ion concentrations.' },
          { tex: 'Q = \\frac{[\\ce{Zn^{2+}}]}{[\\ce{Cu^{2+}}]} = \\frac{\\hl{0.010}}{\\hl{1.0}} = \\hl{0.010}', say: '$\\ce{Zn^{2+}}$ is made, so it goes on top; $\\ce{Cu^{2+}}$ is used up, so it goes on the bottom.' },
          { tex: '\\log Q = \\log(10^{-2}) = \\hl{-2}', say: '0.010 is $10^{-2}$, and $\\log$ gives back the power of ten.' },
          { tex: 'E = 1.10 - \\frac{0.0592}{\\hl{2}}(\\hl{-2})', say: 'Put in $E^\\circ$, $n = 2$, and $\\log Q$.' },
          { tex: 'E = 1.10 \\hl{+ 0.0592} = \\hl{1.16\\text{ V}}', say: 'Minus a negative is plus, matching Stage 4\'s 1.16 V reading.' }
        ]
      }
    },
    prompt: 'Find the voltage (in V, rounded to two decimal places) of this zinc–copper cell with 1.0 M $\\ce{Zn^{2+}}$ and 0.0010 M $\\ce{Cu^{2+}}$.',
    widget,
    entry: { id: 'v', label: 'Cell voltage', unit: 'V' },
    table: cellTable({
      fixtures: [
        readFixture('rig', { x: 41, y: 34 }, { left: 'zn', right: 'cu', aC: S5_CELL.aC, cC: S5_CELL.cC, wired: false }),
        plaqueFixture('plate', 'Helpful Information', { x: 120, y: 24 }, ['$E^\\circ$ of this cell: 1.10 V', 'At $25\\,^\\circ\\text{C}$: $\\frac{2.303\\,RT}{F} = 0.0592\\text{ V}$', '$Q$ = products / reactants (ions only)'], { w: 76 })
      ]
    }, { w: 162, h: 102 }),
    hints: [
      'Look at the concentrations under the two beakers and the Helpful Information plate (open the calculator if needed).',
      'Compare the charges on the two ions and the two concentrations with the Nernst equation.',
      'Follow the worked case in the briefing using this cell\'s concentrations and $n = 2$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'v');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field first.' };
      const E0 = cellE0('cu', 'zn');
      const want = readAt('cu', 'zn', S5_CELL.aC, S5_CELL.cC);
      if (Math.abs(v - want) <= TOL_V) return { ok: true };
      const near = x => Math.abs(v - x) <= 0.015;
      const Q = S5_CELL.aC / S5_CELL.cC;
      const inverted = nernst(E0, 2, 1 / Q);
      const noN = nernst(E0, 1, Q);
      const lnForm = E0 - (0.0592 / 2) * Math.log(Q);
      if (near(inverted)) return { ok: false, msg: `${fmt(v, 2)} V is above the 1.10 V on the plate, while this cell holds ${concLabel(S5_CELL.aC)} $\\ce{Zn^{2+}}$ and ${concLabel(S5_CELL.cC)} $\\ce{Cu^{2+}}$.` };
      if (near(noN)) return { ok: false, msg: `The ions are $\\ce{Zn^{2+}}$ and $\\ce{Cu^{2+}}$; ${fmt(v, 2)} V counts one electron.` };
      if (near(lnForm)) return { ok: false, msg: 'The 0.0592 on the plate goes with the base-ten log, not the natural log.' };
      if (near(E0)) return { ok: false, msg: `1.10 V is for equal concentrations; this cell holds ${concLabel(S5_CELL.aC)} $\\ce{Zn^{2+}}$ and ${concLabel(S5_CELL.cC)} $\\ce{Cu^{2+}}$.` };
      if (Math.abs(v - E0) > 0.5) return { ok: false, msg: `The plate gives 1.10 V and concentration changes it by hundredths of a volt, so ${fmt(v, 2)} V is far from it.` };
      return { ok: false, msg: `With $E^\\circ = 1.10\\text{ V}$, ${concLabel(S5_CELL.aC)} $\\ce{Zn^{2+}}$, and ${concLabel(S5_CELL.cC)} $\\ce{Cu^{2+}}$, the Nernst equation does not give ${fmt(v, 2)} V.` };
    },
    get reward() {
      const E0 = cellE0('cu', 'zn'); const Q = S5_CELL.aC / S5_CELL.cC;
      return {
        log: 'The voltage followed $E^\\circ$ and the log of $Q$.',
        title: 'The Nernst Equation',
        body: `$E = ${fmt(nernst(E0, 2, Q), 2)}\\text{ V}$. By the Nernst equation, voltage is above $E^\\circ$ when $Q < 1$ and below $E^\\circ$ when $Q > 1$.`,
        math: {
          find: 'the voltage of this cell with 1.0 M $\\ce{Zn^{2+}}$ and 0.0010 M $\\ce{Cu^{2+}}$',
          key: [['E', 'the cell\'s voltage now, in V'], ['E^\\circ', 'its voltage with every ion at 1 M'], ['n', 'electrons moved'], ['Q', 'product ions over reactant ions']],
          steps: [
            { tex: 'E = E^\\circ - \\frac{0.0592}{n}\\log Q', say: 'Same rule as the example.' },
            { tex: `Q = \\frac{[\\ce{Zn^{2+}}]}{[\\ce{Cu^{2+}}]} = \\frac{\\hl{1.0}}{\\hl{0.0010}} = \\hl{${Math.round(Q)}}`, say: 'Dividing by one thousandth multiplies by 1000.' },
            { tex: `\\log Q = \\log(10^{3}) = \\hl{${Math.round(Math.log10(Q))}}`, say: '1000 is $10^3$, so its log is 3.' },
            { tex: `E = ${fmt(E0, 2)} - \\frac{0.0592}{\\hl{2}}(\\hl{${Math.round(Math.log10(Q))}})`, say: 'Put in $E^\\circ$, $n = 2$, and $\\log Q$.' },
            { tex: `E = ${fmt(E0, 2)} - \\hl{${(0.0592 / 2 * Math.log10(Q)).toFixed(4)}} = \\hl{${fmt(nernst(E0, 2, Q), 2)}\\text{ V}}`, say: 'Multiply, then subtract: many product ions pull the voltage below $E^\\circ$.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-solid', title: 'A Solid Forms in One Beaker',
    briefing: {
      speaker: SPEAKER,
      body: 'Sulfide ions, $\\ce{S^2-}$, form a solid with both $\\ce{Cu^2+}$ and $\\ce{Zn^2+}$. Added to one beaker, they take almost all of its metal ions out of solution.',
      parts: [
        { title: 'Ions Taken Out', body: 'You saw that the voltage depends on the ion concentrations. Now sodium sulfide is added to one beaker. $\\ce{S^2-}$ joins the metal ions there into a solid, so few of them stay dissolved.' },
        { title: 'Same Cell, Two Tests', body: 'The zinc electrode loses electrons and the copper electrode gives them to $\\ce{Cu^2+}$. Predict what happens to the voltage when the solid forms in each beaker, then test it.' }
      ]
    },
    prompt: 'How does the voltage change when the solid forms in each beaker?',
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 146, h: 90 }, recorder: { at: { x: 143, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: [['up', 'Rises'], ['same', 'No change'], ['down', 'Falls']].map(([id, w], i) => tag(id, w, { x: 24 + i * 30, y: 82 })),
      fixtures: [traceFixture('cell', { x: 53, y: 36 }, {
        title: 'Zinc and copper cell, 1.0 M ions', dialLabel: 'Add sulfide to the', runLabel: 'Add Sulfide', w: 100, h: 68, view: 34,
        x: { min: 0, max: 10, step: 5, label: 'Time (min)' }, y: { min: 0.8, max: 1.4, step: 0.2, label: 'Voltage (V)' },
        runs: SULFIDE.map(s => ({ name: s.name, tag: '', alone: true, pts: [[0, 1.1], [3, 1.1], ...sample(v => s.E + (1.1 - s.E) * Math.exp(-1.2 * (v - 3)), 3, 10, 40)], before: [[`${s.M}^2+`, 5, 'aq'], ['S^2-', 4, 'aq']], after: [[`${s.M}^2+`, 1, 'aq'], [`${s.M}S`, 4, 's']] })),
        gate: { slots: ['cu', 'zn'] }, gateMsg: 'Predict both changes first, then add the sulfide.'
      })],
      zones: { slots: [['cu', 'Solid in copper beaker', 16], ['zn', 'Solid in zinc beaker', 42]].map(([id, label, y]) => ({ id, label, at: { x: 125, y }, size: { w: 32, h: 13 } })) }
    }),
    hints: [
      'For each beaker, ask whether its metal ions are used up or made as the cell runs.',
      'Write $Q$ for the cell reaction and see whether losing that ion makes $Q$ larger or smaller.',
      'Fewer ions of a reactant hold the reaction back, and fewer ions of a product help it along.'
    ],
    check(state) {
      const t = state.table; const at = z => Object.values(t.pieces).find(p => p.zone === `slot:${z}`)?.id;
      if (!at('cu') || !at('zn')) return { ok: false, notYet: true, msg: 'Predict the change for both beakers.' };
      if (!traceRead(t, 'cell').all) return { ok: false, notYet: true, msg: 'Add sulfide to each beaker to test your prediction.' };
      if (at('cu') !== 'down') return { ok: false, msg: `With the solid in the copper beaker, the voltage went from 1.10 V to ${SULFIDE[0].E.toFixed(2)} V.` };
      if (at('zn') !== 'up') return { ok: false, msg: `With the solid in the zinc beaker, the voltage went from 1.10 V to ${SULFIDE[1].E.toFixed(2)} V.` };
      return { ok: true };
    },
    reward: {
      log: 'Taking out $\\ce{Cu^2+}$ lowered the voltage; taking out $\\ce{Zn^2+}$ raised it.',
      title: 'Reactant or Product?',
      body: '$\\ce{Cu^2+}$ is a reactant in this cell, so losing it made $Q$ larger and the voltage fell. $\\ce{Zn^2+}$ is a product, so losing it made $Q$ smaller and the voltage rose.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-rank',
    title: 'Three Prepared Cells',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Comparing Three Cells',
          body: 'Use what you learned from the Nernst equation in Stage 5 to compare these three zinc–copper cells. Order all three on the rail first, then press Run on each cell to check their voltages.'
        }
      ],
      body: 'Use what you learned from the Nernst equation in Stage 5 to compare these three zinc–copper cells. Order all three on the rail first, then press Run on each cell to check their voltages.'
    },
    prompt: 'What is the order of these three cells from lowest voltage to highest?',
    widget,
    table: (() => {
      const fixtures = S7_CELLS.map(([fid, , name, a, c], i) => readFixture(fid, { x: 31 + i * 57, y: 29 }, { left: 'zn', right: 'cu', aC: a, cC: c, w: 52, title: name }));
      for (const f of fixtures) { f.props.gate = { railFull: S7_CELLS.length }; f.props.gateMsg = 'Order all three cells on the rail first, then press "Run".'; }
      return cellTable({
        fixtures,
        pieces: S7_CELLS.map(([, cid, name], i) => canPiece(cid, name, { x: 24 + i * 28, y: 70 })),
        zones: { rail: { at: { x: 52, y: 96 }, size: { w: 96, h: 12 }, first: 'Lowest voltage', last: 'Highest voltage', items: [], start: [], slots: 3 } }
      }, { w: 176, h: 114 });
    })(),
    hints: [
      'Look at the $\\ce{Zn^{2+}}$ and $\\ce{Cu^{2+}}$ concentrations under each of the three cells.',
      'Compare the voltages the three voltmeters read with the concentrations printed under the beakers.',
      'More reactant ($\\ce{Cu^{2+}}$) raises voltage above $E^\\circ$, while more product ($\\ce{Zn^{2+}}$) lowers it.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      if (order.length < S7_CELLS.length) return { ok: false, notYet: true, msg: `Place all ${S7_CELLS.length} cells on the rail first.` };
      const want = S7_WANT.map(c => c[1]);
      if (order.join() === want.join()) return { ok: true };
      const byCard = id => S7_CELLS.find(c => c[1] === id);
      const k = order.findIndex((id, i) => i > 0 && S7_V(byCard(id)) < S7_V(byCard(order[i - 1])));
      if (k < 1) return { ok: false, msg: 'Check the order of the cells on the rail.' };
      const a = byCard(order[k - 1]); const b = byCard(order[k]);
      const ra = readRead({ fixtures: t.fixtures }, a[0]).now; const rb = readRead({ fixtures: t.fixtures }, b[0]).now;
      if (!ra || !rb) return { ok: false, msg: `${a[2]} is left of ${b[2]}, and you have not run ${!ra ? a[2] : b[2]} yet.` };
      return { ok: false, msg: `${a[2]} is left of ${b[2]}, but ${a[2]} read ${voltText(ra.V)} V while ${b[2]} read ${voltText(rb.V)} V.` };
    },
    get reward() {
      const rows = S7_WANT.map(c => `${c[2]} ${voltText(S7_V(c))} V`);
      return {
        log: 'The cell farthest from balance read the highest.',
        title: 'Distance from Balance',
        body: `${rows.join(', ')}. More reactant ions than product ions gives a voltage above $E^\\circ$, while more product ions gives a voltage below $E^\\circ$.`
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's5-copper',
    title: 'Two Copper Beakers',
    choice: { slot: 'ans', options: ['conc', 'dilute'] },
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Same Metal, Different Concentrations',
          body: 'When both half-cells use the same metal, $E^\\circ = 0\\text{ V}$. Yet if the two beakers have different ion concentrations, $Q \\neq 1$, so the Nernst equation still predicts a nonzero voltage.'
        },
        {
          title: 'Concentration Cell',
          body: 'A cell with the same metal at two different concentrations is a concentration cell. Press Run and watch the ammeter (which shows which way electrons flow in the wire) and close-up as the two concentrations approach each other.'
        }
      ],
      body: 'Even with the same metal ($E^\\circ = 0\\text{ V}$), different ion concentrations make $Q \\neq 1$. Run this concentration cell and watch the ammeter to see which electrode loses electrons.'
    },
    prompt: 'In this copper cell (1.0 M vs 0.010 M), which electrode do electrons leave?',
    widget,
    table: cellTable({
      fixtures: [
        ccFixture('cc', { x: 92, y: 36 }, { ...S6_CC, names: ['Left', 'Right'] })
      ],
      pieces: [
        note('conc', 'The electrode in the 1.0 M beaker (left)', { x: 40, y: 10 }),
        note('dilute', 'The electrode in the 0.010 M beaker (right)', { x: 120, y: 10 })
      ],
      zones: { slots: [{ id: 'ans', label: 'Answer', at: { x: 120, y: 30 }, size: { w: 46, h: 14 } }] }
    }, { w: 186, h: 112 }),
    hints: [
      'Look at the ammeter pointer and the concentration printed under each beaker after pressing Run.',
      'Compare the side the ammeter pointer swings toward with the concentration printed under each beaker.',
      'The ammeter pointer points toward the beaker receiving electrons, so they leave the other side.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an electrode first.' };
      if (card.id === 'dilute') return { ok: true };
      const r = ccRead({ fixtures: state.table.fixtures }, 'cc');
      if (!r.ran) return { ok: false, msg: 'The cell has not been run yet; press "Run" first.' };
      return { ok: false, msg: `The meter read ${fmt(r.V, 3)} V and the pointer swung toward the ${r.needle > 0 ? 'right' : 'left'} electrode.` };
    },
    get reward() {
      const c = concCellRead(S6_CC.metal, S6_CC.cLeft, S6_CC.cRight);
      return {
        log: 'The electrons left the electrode in the dilute beaker.',
        title: 'Concentration Cell',
        body: `The same metal at 1.0 M and 0.010 M read ${fmt(c.E, 3)} V. This is a concentration cell, and it runs until both beakers reach the same concentration.`
      };
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's8-conc-calc',
    title: 'Calculating a Concentration Cell',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Applying Nernst to a Concentration Cell',
          body: 'A concentration cell obeys the exact same Nernst equation from Stage 5, with $E^\\circ = 0\\text{ V}$. Solid metal dissolves into ions (making the product) on the dilute side while ions plate (coat as solid metal, the reactant) on the concentrated side, so put dilute on top for $Q$.'
        },
        {
          title: 'Watch the Electron Count n',
          body: 'The charge on $\\ce{Ag+}$ is $+1$, so $\\ce{Ag+ + e- -> Ag}$ transfers $n = 1$ electron. Follow the copper example ($n = 2$) below, then calculate this silver cell\'s voltage to two decimal places.'
        }
      ],
      body: 'Use the Nernst equation with $E^\\circ = 0\\text{ V}$ and the dilute concentration on top for $Q$. Check the silver half-reaction to find $n$.',
      worked: {
        find: 'the voltage of Stage 8\'s copper concentration cell (0.010 M vs 1.0 M $\\ce{Cu^{2+}}$)',
        key: [['E^\\circ', '0 V for the same metal on both sides'], ['n', 'electrons in the metal\'s half-reaction'], ['Q', 'dilute concentration over concentrated concentration']],
        steps: [
          { tex: 'Q = \\frac{\\hl{0.010}}{\\hl{1.0}} = 0.010 \\;\\Rightarrow\\; \\log Q = \\hl{-2}', say: 'Put the dilute beaker on top, then take the base-ten log.' },
          { tex: 'E = 0 - \\frac{0.0592}{\\hl{2}}(\\hl{-2}) = \\hl{0.059\\text{ V}}', say: 'Copper takes $n = 2$ electrons, giving 0.059 V (matching Stage 8).' }
        ]
      }
    },
    prompt: 'What is the voltage (in V) of this silver concentration cell (0.010 M vs 1.0 M $\\ce{Ag+}$)?',
    widget,
    entry: { id: 'v', label: 'Cell voltage', unit: 'V' },
    table: cellTable({
      fixtures: [
        readFixture('rig', { x: 41, y: 34 }, { left: 'ag', right: 'ag', aC: S8_CC.cLeft, cC: S8_CC.cRight, wired: false, title: 'Silver cell' }),
        plaqueFixture('plate', 'Helpful Information', { x: 120, y: 24 }, ['Same metal on both sides: $E^\\circ = 0\\text{ V}$', 'At $25\\,^\\circ\\text{C}$: $\\frac{2.303\\,RT}{F} = 0.0592\\text{ V}$', 'Half-reaction: $\\ce{Ag+ + e- -> Ag}$'], { w: 76 })
      ]
    }, { w: 162, h: 102 }),
    hints: [
      'Look at the two silver ion concentrations and the half-reaction on the Helpful Information plate.',
      'Compare how many electrons silver transfers per ion with the copper worked example.',
      'Use the Nernst equation with $E^\\circ = 0\\text{ V}$ and the dilute concentration on top for $Q$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'v');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field first.' };
      const want = concCellRead(S8_CC.metal, S8_CC.cLeft, S8_CC.cRight).E;
      if (Math.abs(v - want) <= TOL_CC) return { ok: true };
      const near = x => Math.abs(v - x) <= 0.012;
      if (near(0)) return { ok: false, msg: '0.00 V ignores the concentration difference: $E^\\circ$ is 0 V, but $Q$ is not 1.' };
      if (near(want / 2)) return { ok: false, msg: 'That uses $n = 2$, as in copper, but $\\ce{Ag+ + e- -> Ag}$ transfers $n = 1$ electron.' };
      if (near(-want)) return { ok: false, msg: 'A negative reading reverses the spontaneous direction; put the dilute ion concentration on top for $Q$.' };
      if (near((0.0592 / 1) * Math.log(100))) return { ok: false, msg: 'The 0.0592 constant goes with the base-ten log, not the natural log.' };
      return { ok: false, msg: `With $E^\\circ = 0\\text{ V}$, $n = 1$, 0.010 M, and 1.0 M $\\ce{Ag+}$, the Nernst equation does not give ${fmt(v, 2)} V.` };
    },
    get reward() {
      const want = concCellRead(S8_CC.metal, S8_CC.cLeft, S8_CC.cRight).E;
      return {
        log: 'The silver concentration cell read twice the copper cell voltage.',
        title: 'One Electron Doubles the Voltage',
        body: `With $n = 1$ and the same 100-fold ratio, $E = ${fmt(want, 2)}\\text{ V}$—double copper's 0.059 V. Fewer electrons per ion means each electron gets twice the voltage.`,
        math: {
          find: 'the voltage of a 0.010 M vs 1.0 M silver concentration cell',
          key: [['E^\\circ', '0 V for the same metal on both sides'], ['n', '1 electron for $\\ce{Ag+ + e- -> Ag}$'], ['Q', 'dilute over concentrated']],
          steps: [
            { tex: 'Q = \\frac{\\hl{0.010}}{\\hl{1.0}} = 0.010 \\;\\Rightarrow\\; \\log Q = \\hl{-2}', say: 'Put the dilute concentration on top and take the base-ten log.' },
            { tex: 'E = 0 - \\frac{0.0592}{\\hl{1}}(\\hl{-2}) = \\hl{0.118\\text{ V}}', say: 'With $n = 1$, the voltage rounds to 0.12 V (twice copper\'s 0.059 V).' }
          ]
        }
      };
    }
  }
];

attachScenes(STAGES, {
  skip: [1, 2, 3, 5, 6, 7], demos: { 0: 'sn-pb-running' },
  own: {
    0: { rect: { x: 80, y: 72, w: 154, h: 60 } },
    4: { rect: { x: 81, y: 84, w: 156, h: 34 } },
    8: { rect: { x: 81, y: 84, w: 156, h: 34 } }
  }
});

export const DEBRIEF = {
  title: 'Under Load',
  body: 'A cell does not run out of ions; it runs down to equilibrium. Voltage hits zero when $Q$ reaches $K$ with both ions still present, and stays higher the farther $Q$ is from $K$.'
};

const addBoth = [1, 2].flatMap(v => [{ setDial: { fixture: 'cell', dial: 'pick', value: v } }, { run: 'cell' }]);

export const SOLUTIONS = [
  [put('both', 'slot:guess')],
  [...times(PRESSES, () => run('load')), put('both', 'slot:ans')],
  [put('eq', 'slot:reason')],
  [run('rig'), dial('rig', 'a', 2), run('rig'), put('falls', 'slot:ans')],
  [typed('v', fmt(readAt('cu', 'zn', S5_CELL.aC, S5_CELL.cC), 2))],
  [...[['down', 'cu'], ['up', 'zn']].map(([a, z]) => ({ place: { piece: a, to: `slot:${z}` } })), ...addBoth],
  [...S7_WANT.map((c, i) => put(c[1], `rail:${i}`)), ...S7_CELLS.map(c => run(c[0]))],
  [run('cc'), put('dilute', 'slot:ans')],
  [typed('v', fmt(concCellRead(S8_CC.metal, S8_CC.cLeft, S8_CC.cRight).E, 2))]
];

export const MISSES = [
  [],
  [run('load'), run('load'), put('tinOnly', 'slot:ans')],
  [put('equal', 'slot:reason')],
  [run('rig'), dial('rig', 'a', 2), run('rig'), put('rises', 'slot:ans')],
  [typed('v', '1.19')],
  [...[['up', 'cu'], ['down', 'zn']].map(([a, z]) => ({ place: { piece: a, to: `slot:${z}` } })), ...addBoth],
  [...['fa', 'fb', 'fc'].map((f, i) => put(`t${f[1]}`, `rail:${i}`)), ...S7_CELLS.map(c => run(c[0]))],
  [run('cc'), put('conc', 'slot:ans')],
  [typed('v', '0.059')]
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

export const CHECKS = { TL, START, S5: S5_CELL, S6: S6_CC, S7_CELLS, S7_WANT, S8: S8_CC, TOL_V, TOL_CC, GUESS };

attachCloseUps(STAGES, {
  1: () => pairFixture('close', { x: 88, y: 96 }, { of: 'load', w: 168, h: 36 }),
  2: () => pairFixture('close', { x: 150, y: 97 }, { of: 'load', w: 98, h: 36 }),
  3: () => pairFixture('close', { x: 125, y: 48 }, { of: 'rig', w: 84, h: 72 }),
  6: () => pairFixture('close', { x: 138, y: 86 }, { of: ['fa', 'fb', 'fc'], w: 70, h: 46 }),
  7: () => pairFixture('close', { x: 92, y: 88 }, { of: 'cc', w: 178, h: 36 })
});
