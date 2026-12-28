/**
 * Unit 10 · Bench 5 — Under Load (q5-load)
 *
 * Brinewire's bench for cells away from standard conditions (CED 9.10), on the cell kit (`table/kits/cell.js`; the instruments are in
 * `cell-load.js`: a tin–lead cell driving a load with ion windows and a plot, two-beaker cells with set concentrations, and a concentration cell
 * with an ammeter). Eight stages and ONE click: the belief that a cell holds its voltage until it is empty, and that a dead cell is an empty one.
 *
 *   1  PREDICT: a tin–lead cell is run until the voltmeter reads zero; what does each beaker hold?
 *   2  TEST: run it; the voltage falls to zero while both ion windows are still full of dots
 *   3  more zinc ions in the zinc beaker: the voltage falls                                          (9.10.A.1)
 *   4  typed: tin count ÷ lead count in the dead cell, about K                                       -> reaction quotient
 *   5  a copper cell with a 1.0 M and a 0.010 M beaker: which bar do the electrons leave             -> concentration cell
 *   6  typed: the voltage of a zinc–copper cell with 1.0 M and 0.0010 M ions                         -> Nernst equation
 *   7  rank three prepared zinc–copper cells by voltage
 *   8  a sealed silver concentration cell: which beaker is the dilute one
 *
 * THE WRONG MODEL IS ON THE TABLE. The tin and lead cell stops while its tin window holds 72 dots and its lead window 28: the reaction
 * ran down to a balance and both ions are still there. A dead cell is not an empty cell.
 *
 * Every figure is `engine/celldata.js` and `engine/celldata-q5.js`. The CED says Le Châtelier's principle does not apply to cells (9.10.A.2),
 * so nothing here says a reaction "shifts". The reaction quotient is shown only as two ion counts until stage 4 earns it. This quest pays
 * no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { cellTable, selectorFixture, plaqueFixture, note, tag, pieceIn, dialValue, voltText, hideDials, canPiece } from '../../table/kits/cell.js';
import { loadFixture, loadRead, readFixture, readRead, ccFixture, ccRead } from '../../table/kits/cell-load.js';
import { cellE0, nernst, fmt } from '../../engine/celldata.js';
import { LOAD, CONC_STEPS, loadAt, balanceOf, readAt, concCellRead, concLabel, milliText } from '../../engine/celldata-q5.js';

import { attachScenes } from '../../table/kits/cell-attach.js';
import { attachCloseUps } from '../../table/kits/cell-close.js';
import { faceFixture } from '../../table/kits/cell-face.js';
import { pairFixture } from '../../table/kits/cell-pair.js';
import { chargeFixture } from '../../table/kits/cell-charge.js';
import { ladderFixture } from '../../table/kits/cell-ladder.js';
import { mno4Fixture } from '../../table/kits/cell-mno4.js';
const ORIGIN = { x: 0, y: 0 };

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\breaction quotient\b/i, introducedAt: 4 },
  { term: /\bQ\b/, introducedAt: 4 },
  { term: /\bconcentration cells?\b/i, introducedAt: 5 },
  { term: /\bNernst\b/, introducedAt: 6 }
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
/** Stage 2 and 4: tin (gives its ions) against lead. */
const TL = { anode: 'sn', cathode: 'pb' };
const END = () => loadAt(TL.cathode, TL.anode, START, LOAD.maxTick);
/** Stage 6: the zinc–copper cell with 1.0 M zinc ions and 0.0010 M copper ions. */
const S6 = { aC: 1, cC: 0.001 };
/** Stage 7: three prepared zinc–copper cells: [fixture, card, name, zinc concentration, copper concentration]. */
const S7_CELLS = [['fa', 'ta', 'Cell A', 1, 1], ['fb', 'tb', 'Cell B', 1, 0.01], ['fc', 'tc', 'Cell C', 0.01, 1]];
const S7_V = c => readAt('cu', 'zn', c[3], c[4]);
const S7_WANT = [...S7_CELLS].sort((p, q) => S7_V(p) - S7_V(q));
/** Stage 5: the concentration cell. */
const S5 = { metal: 'cu', cLeft: 1, cRight: 0.01 };
const TOL_V = 0.012 + 1e-9;

const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });
const run = fixture => ({ run: fixture });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const times = (n, f) => Array.from({ length: n }, f);
const PRESSES = LOAD.maxTick / LOAD.perPress;

const readsOf = t => readRead({ fixtures: t.fixtures }, 'rig');

/* ---------------------------------------------------------------- stages */

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Run Until It Stops',
    choice: { slot: 'guess', options: ['tin', 'lead', 'empty', 'both'] },
    // A PREDICT STAGE: no cell is on the table. The guess is made here and comes back with the test.
    predict: true,
    prompt: 'When a tin-and-lead battery powers a lamp until it stops, what is left in each beaker?',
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
      'Look at the tin-and-lead cell setup on the bench.',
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
    get prompt() { return guessLine('Which ions ($\\ce{Sn^{2+}}$, $\\ce{Pb^{2+}}$) are still in the beakers when the voltage reaches zero?', recall(QUEST_KEY)); },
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
    id: 's3-zinc',
    title: 'More Zinc Ions',
    choice: { slot: 'ans', options: ['rises', 'falls', 'same'] },
    briefing: { speaker: SPEAKER, body: 'Concentration is measured in M (moles per liter): 0.010 M has few ions per liter; 1.0 M has many.' },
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
      'Compare the two lines kept on the cell: the zinc concentration and the voltage beside it.',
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

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-balance',
    title: 'The Balance Point',
    choice: { slot: 'reason', options: ['out', 'equal', 'eq'] },
    briefing: {
      speaker: SPEAKER,
      body: 'The reaction quotient, $Q$, is the same ratio as $K$ (here $\\frac{\\ce{Sn^{2+}}}{\\ce{Pb^{2+}}}$) taken at any moment, not only at equilibrium.'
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
      'Compare the ratio of tin ions to lead ions under the particle views with the $K$ value on the plate.',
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

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-copper',
    title: 'Two Copper Beakers',
    choice: { slot: 'ans', options: ['conc', 'dilute'] },
    briefing: { speaker: SPEAKER, body: 'Even with the same metal on both sides, different ion concentrations create a voltage: electrons leave the dilute side to raise its concentration while ions plate onto the concentrated side.' },
    prompt: 'In this copper cell (1.0 M vs 0.010 M), which electrode do electrons leave?',
    widget,
    table: cellTable({
      fixtures: [
        ccFixture('cc', { x: 92, y: 36 }, { ...S5, names: ['Left', 'Right'] })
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
      const c = concCellRead(S5.metal, S5.cLeft, S5.cRight);
      return {
        log: 'The electrons left the electrode in the dilute beaker.',
        title: 'Concentration Cell',
        body: `The same metal at 1.0 M and 0.010 M read ${fmt(c.E, 3)} V. This is a concentration cell, and it runs until both beakers reach the same concentration.`
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-nernst',
    title: 'A Cell Nobody Wired',
    briefing: {
      speaker: SPEAKER,
      body: 'More product ions lower the voltage and more reactant ions raise it. The Nernst equation gives the exact value: $E = E^\\circ - \\frac{0.0592}{n}\\log Q$.',
      worked: {
        find: 'the voltage of a zinc–copper cell with 0.010 M $\\ce{Zn^{2+}}$ and 1.0 M $\\ce{Cu^{2+}}$',
        key: [['E', 'the cell\'s voltage now, in V'], ['E^\\circ', 'its voltage with every ion at 1 M'], ['n', 'electrons moved'], ['Q', 'product ions over reactant ions']],
        steps: [
          { tex: 'E = E^\\circ - \\frac{0.0592}{n}\\log Q', say: 'The Nernst equation corrects $E^\\circ$ for the ions actually in the cell.' },
          { tex: 'Q = \\frac{[\\ce{Zn^{2+}}]}{[\\ce{Cu^{2+}}]} = \\frac{\\hl{0.010}}{\\hl{1.0}} = \\hl{0.010}', say: '$\\ce{Zn^{2+}}$ is made, so it goes on top; $\\ce{Cu^{2+}}$ is used up, so it goes on the bottom.' },
          { tex: '\\log Q = \\log(10^{-2}) = \\hl{-2}', say: '0.010 is $10^{-2}$, and $\\log$ gives back the power of ten.' },
          { tex: 'E = 1.10 - \\frac{0.0592}{\\hl{2}}(\\hl{-2})', say: 'Put in $E^\\circ$, $n = 2$ and $\\log Q$.' },
          { tex: 'E = 1.10 \\hl{+ 0.0592} = \\hl{1.16\\text{ V}}', say: 'Minus a negative is plus: few product ions raise the voltage above $E^\\circ$.' }
        ]
      }
    },
    prompt: 'Find the voltage (in V) of this zinc–copper cell with 1.0 M $\\ce{Zn^{2+}}$ and 0.0010 M $\\ce{Cu^{2+}}$.',
    widget,
    entry: { id: 'v', label: 'Cell voltage', unit: 'V' },
    table: cellTable({
      fixtures: [
        readFixture('rig', { x: 41, y: 34 }, { left: 'zn', right: 'cu', aC: S6.aC, cC: S6.cC, wired: false }),
        plaqueFixture('plate', 'Helpful Information', { x: 120, y: 24 }, ['$E^\\circ$ of this cell: 1.10 V', '$E = E^\\circ - \\frac{0.0592}{n}\\log Q$', '$Q = \\frac{\\text{products}}{\\text{reactants}}$, ions only'], { w: 76 })
      ]
    }, { w: 162, h: 102 }),
    hints: [
      'Look at the concentrations under the two beakers and the Helpful Information plate (open the calculator if needed).',
      'Compare the charges on the two ions and the two concentrations with the equation on the plate.',
      'Follow the worked case in the briefing using this cell\'s concentrations and $n = 2$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'v');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field first.' };
      const E0 = cellE0('cu', 'zn');
      const want = readAt('cu', 'zn', S6.aC, S6.cC);
      if (Math.abs(v - want) <= TOL_V) return { ok: true };
      const near = x => Math.abs(v - x) <= 0.015;
      const Q = S6.aC / S6.cC;
      const inverted = nernst(E0, 2, 1 / Q);
      const noN = nernst(E0, 1, Q);
      const lnForm = E0 - (0.0592 / 2) * Math.log(Q);
      if (near(inverted)) return { ok: false, msg: `${fmt(v, 2)} V is above the 1.10 V on the plate, while this cell holds ${concLabel(S6.aC)} $\\ce{Zn^{2+}}$ and ${concLabel(S6.cC)} $\\ce{Cu^{2+}}$.` };
      if (near(noN)) return { ok: false, msg: `The ions are $\\ce{Zn^{2+}}$ and $\\ce{Cu^{2+}}$; ${fmt(v, 2)} V counts one electron.` };
      if (near(lnForm)) return { ok: false, msg: 'The 0.0592 on the plate goes with the base-ten log, not the natural log.' };
      if (near(E0)) return { ok: false, msg: `1.10 V is for equal concentrations; this cell holds ${concLabel(S6.aC)} $\\ce{Zn^{2+}}$ and ${concLabel(S6.cC)} $\\ce{Cu^{2+}}$.` };
      if (Math.abs(v - E0) > 0.5) return { ok: false, msg: `The plate gives 1.10 V and concentration shifts it by hundredths of a volt, so ${fmt(v, 2)} V is far from it.` };
      return { ok: false, msg: `With $E^\\circ = 1.10\\text{ V}$, ${concLabel(S6.aC)} $\\ce{Zn^{2+}}$, and ${concLabel(S6.cC)} $\\ce{Cu^{2+}}$, the Nernst equation does not give ${fmt(v, 2)} V.` };
    },
    get reward() {
      const E0 = cellE0('cu', 'zn'); const Q = S6.aC / S6.cC;
      return {
        log: 'The voltage followed $E^\\circ$ and the log of $Q$.',
        title: 'The Nernst Equation',
        body: `$E = ${fmt(nernst(E0, 2, Q), 2)}\\text{ V}$. By the Nernst equation, voltage is above $E^\\circ$ when $Q < 1$ and below $E^\\circ$ when $Q > 1$.`,
        math: {
          find: 'the voltage of this cell with 1.0 M $\\ce{Zn^{2+}}$ and 0.0010 M $\\ce{Cu^{2+}}$',
          key: [['E', 'the cell\'s voltage now, in V'], ['E^\\circ', 'its voltage with every ion at 1 M'], ['n', 'electrons moved'], ['Q', 'product ions over reactant ions']],
          steps: [
            { tex: 'E = E^\\circ - \\frac{0.0592}{n}\\log Q', say: 'Same rule as the example.' },
            { tex: `Q = \\frac{[\\ce{Zn^{2+}}]}{[\\ce{Cu^{2+}}]} = \\frac{\\hl{1.0}}{\\hl{0.0010}} = \\hl{${Math.round(Q)}}`, say: 'Zinc ions on top, copper ions on the bottom.' },
            { tex: `\\log Q = \\log(10^{3}) = \\hl{${Math.round(Math.log10(Q))}}`, say: '1000 is $10^3$, so its log is 3.' },
            { tex: `E = ${fmt(E0, 2)} - \\frac{0.0592}{\\hl{2}}(\\hl{${Math.round(Math.log10(Q))}})`, say: 'Put in $E^\\circ$, $n = 2$ and $\\log Q$.' },
            { tex: `E = ${fmt(E0, 2)} - \\hl{${(0.0592 / 2 * Math.log10(Q)).toFixed(4)}} = \\hl{${fmt(nernst(E0, 2, Q), 2)}\\text{ V}}`, say: 'Multiply, then subtract: many product ions pull the voltage below $E^\\circ$.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-rank',
    title: 'Three Prepared Cells',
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
      'Compare the voltages the three voltmeters read, and the concentrations printed under the beakers.',
      'More reactant ($\\ce{Cu^{2+}}$) raises voltage above $E^\\circ$; more product ($\\ce{Zn^{2+}}$) lowers it.'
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
        body: `${rows.join(', ')}. More reactant ions than product ions gives a voltage above $E^\\circ$; more product ions gives a voltage below $E^\\circ$.`
      };
    }
  }
];

/** Every stage gets its mechanism view (3D at 3D On, flat otherwise); predict stages get a lead-in. */
attachScenes(STAGES, {
  skip: [1, 2, 3, 4, 6], demos: { 0: 'sn-pb-running' },
  own: {
    0: { rect: { x: 80, y: 72, w: 154, h: 60 } },
    5: { rect: { x: 81, y: 84, w: 156, h: 34 } }
  }
});

export const DEBRIEF = {
  title: 'Under Load',
  body: 'A cell does not run out of ions: it runs down to equilibrium. Voltage hits zero when $Q$ reaches $K$ with both ions still present, and stays higher the farther $Q$ is from $K$.'
};

export const SOLUTIONS = [
  [put('both', 'slot:guess')],
  [...times(PRESSES, () => run('load')), put('both', 'slot:ans')],
  [run('rig'), dial('rig', 'a', 2), run('rig'), put('falls', 'slot:ans')],
  [put('eq', 'slot:reason')],
  [run('cc'), put('dilute', 'slot:ans')],
  [typed('v', fmt(readAt('cu', 'zn', S6.aC, S6.cC), 2))],
  [...S7_WANT.map((c, i) => put(c[1], `rail:${i}`)), ...S7_CELLS.map(c => run(c[0]))]
];

export const MISSES = [
  [],
  [run('load'), run('load'), put('tinOnly', 'slot:ans')],
  [run('rig'), dial('rig', 'a', 2), run('rig'), put('rises', 'slot:ans')],
  [put('equal', 'slot:reason')],
  [run('cc'), put('conc', 'slot:ans')],
  [typed('v', '1.19')],
  [...['fa', 'fb', 'fc'].map((f, i) => put(`t${f[1]}`, `rail:${i}`)), ...S7_CELLS.map(c => run(c[0]))]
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

export const CHECKS = { TL, START, S5, S6, S7_CELLS, S7_WANT, TOL_V, GUESS };

/* The why-pass (`docs/teaching-pass/brinewire-why-audit.md`): the particle-scale cause of each stage, played beside the bench. */
attachCloseUps(STAGES, {
  1: () => pairFixture('close', { x: 88, y: 96 }, { of: 'load', w: 168, h: 36 }),
  2: () => pairFixture('close', { x: 125, y: 48 }, { of: 'rig', w: 84, h: 72 }),
  3: () => pairFixture('close', { x: 150, y: 97 }, { of: 'load', w: 98, h: 36 }),
  4: () => pairFixture('close', { x: 92, y: 88 }, { of: 'cc', w: 178, h: 36 }),
  6: () => pairFixture('close', { x: 138, y: 86 }, { of: ['fa', 'fb', 'fc'], w: 70, h: 46 })
});
