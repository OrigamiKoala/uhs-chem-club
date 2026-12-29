/**
 * Unit 7 · Bench 4 — Balancing Equations (q4-balance)
 *
 * The furnace control room, on the pot kit (`table/kits/pot.js`, instruments in `pot-balance.js`): an equation BOARD (a line of formulas
 * with a dial under it for each number the player sets), a particle WINDOW that draws exactly what the board says, an atom LEDGER that
 * counts each side without ever ticking, and a tally, a set of state tiles and a formula builder where a stage needs them. Every count
 * comes from `reactdata.js` (`parseEquation`, `atomLedger`, `balance`) through `reactdata-balance.js`; nothing on the table is authored.
 * Eight stages and ONE click: the belief that to balance an equation you change the little numbers inside a formula.
 *
 *   1  count the oxygen atoms the window shows before and after H2 + O2 -> H2O (tally dials)         -> chemical equation, reactant, product
 *   2  PREDICT: how to make the atoms agree (change a small number / put a number in front / add an atom)
 *   3  TEST: the board with both kinds of dial. A small number turned makes H2O2: the atoms agree, the molecule is not water -> coefficient
 *   4  the furnace recipe: a pot's diagram, with carbon monoxide left over; set the board to describe the change
 *   5  state tiles under each substance of 2 Na + 2 H2O -> 2 NaOH + H2; the window draws how each sits  -> state symbol
 *   6  propane burning: the ledger and four dials
 *   7  Ca(OH)2 + H3PO4 -> Ca3(PO4)2 + H2O: the ledger counts PO4 and OH as intact polyatomic ions
 *   8  sealed: P4 + 5 O2 -> 2 (sealed bags); build the formula of what is in them
 *
 * THE TEACHING STANCE. The ledger prints counts and never a verdict. A refusal names what the window or the ledger shows, never the
 * rule. The held model is a card on the predict stage and a dial on the test stage.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { potTable, plaqueFixture, stmt } from '../../table/kits/pot.js';
import { eqBench, boardRead, windowRead, ledgerRead, tallyRead, tallyFixture, formulaFixture, formulaRead, stateTile } from '../../table/kits/pot-balance.js';
import { parseEquation, parseFormula, pretty, atomLedger } from '../../engine/reactdata.js';
import { diagramOf, smallestCoefs, STATE_OF, STATE_PICTURE, groupLedger } from '../../engine/reactdata-balance.js';

export const meta = { stageCount: 10 };

export const VOCABULARY = [
  { term: /\bchemical equations?\b/i, introducedAt: 1 },
  { term: /\breactants?\b/i, introducedAt: 1 },
  { term: /\bproducts?\b/i, introducedAt: 1 },
  { term: /\bcoefficients?\b/i, introducedAt: 3 },
  { term: /\bsubscripts?\b/i, introducedAt: 3 },
  { term: /\bstate symbols?\b/i, introducedAt: 7 }
];

/** Conservation of mass is the first bench's; solid, liquid and gas pictures are Mirrowen's. */
export const BUILDS_ON = ['unit06/q1-states'];

/** The room this quest's table stands in at T4: Kettle has no world to stand in yet (`rooms.js`). */
export const ROOM = 'foundry';

const SPEAKER = 'Vess';
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit07/q4-balance';

/* ------------------------------------------------------------------
   THE CASES
   ------------------------------------------------------------------ */

const EQ_WATER = 'H2 + O2 -> H2O';
const EQ_METHANE = 'CH4 + O2 -> CO2 + H2O';
const EQ_METHANE_STEP2 = 'CH4 + O2 -> CO2 + 2 H2O';
const EQ_FURNACE = 'Fe2O3 + CO -> Fe + CO2';
const FURNACE_POT = { Fe2O3: 1, CO: 4 };
const EQ_SODIUM = '2 Na + 2 H2O -> 2 NaOH + H2';
const EQ_PROPANE = 'C3H8 + O2 -> CO2 + H2O';
const EQ_PHOSPHATE = 'Ca(OH)2 + H3PO4 -> Ca3(PO4)2 + H2O';
const EQ_SEALED = 'P4 + 5 O2 -> 2 P2O5';
const SEALED_AT = 2;
const SEALED_FORMULA = 'P2O5';
const GROUPS = ['Ca', 'H', 'OH', 'PO4'];

const FURNACE = diagramOf(EQ_FURNACE, FURNACE_POT);
const PHOSPHATE_COEFS = smallestCoefs(EQ_PHOSPHATE);
const PROPANE_COEFS = smallestCoefs(EQ_PROPANE);
const WATER_COEFS = smallestCoefs(EQ_WATER);
const O_ROW = atomLedger(parseEquation(EQ_WATER)).rows.find(r => r.el === 'O');

const GUESS = { chg: 'Change the small number in $\\ce{H2O}$', front: 'Put a number in front of a formula', add: 'Add a separate O atom on the right' };

/* ------------------------------------------------------------------
   HELPERS
   ------------------------------------------------------------------ */

const tbl = (spec, bounds, rec) => potTable({ ...spec, bounds, recorder: { at: rec || { x: bounds.w - 3, y: 2.5 }, size: { w: 5, h: 3.4 } } });
const board = t => boardRead(t, 'bd');
const untouched = r => r.coefs.every(n => n === 1) && !Object.keys(r.subs).length;
const rowOf = (rows) => rows.find(r => r.left !== r.right);
const countsMsg = (row) => `${pretty(row.el)} does not match: ${row.left} on the left and ${row.right} on the right: raise the ${row.left < row.right ? 'left' : 'right'} side.`;

/** A balanced-or-not verdict for a board stage: the first atom/group row that disagrees. */
function ledgerMiss(t, lid = 'led') {
  const rows = t.fixtures[lid] ? ledgerRead(t, lid).rows : atomLedger(board(t).plan.eq).rows;
  const row = rowOf(rows);
  return row ? countsMsg(row) : null;
}

/* ------------------------------------------------------------------
   THE EIGHT STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const b = eqBench({ eq: EQ_WATER, dialed: [], lex: 1, ledger: false });
    return {
      id: 's1-count',
      title: 'Count the Atoms',
      briefing: {
        speaker: SPEAKER,
        fx: 'bd',
        body: 'A chemical equation records a reaction: reactants go before the arrow, and products go after it. The particle view draws the exact molecules in the equation.'
      },
      prompt: 'In $\\ce{H2 + O2 -> H2O}$, how many oxygen atoms appear before and after the arrow?',
      widget,
      table: tbl({ fixtures: [...b.fixtures, tallyFixture('tally', b.sideAt, { w: b.sideW })], zones: { slots: [] } }, b.bounds),
      hints: [
        'Look at the equation board, the particle view, and the two dials on the tally.',
        'Count the oxygen atoms on the left of the particle view, then on the right.',
        'Each cluster is one molecule, so add up the oxygen atoms across every molecule on each side.'
      ],
      check(state) {
        const v = tallyRead(state.table, 'tally');
        if (v.before === 0 && v.after === 0) return { ok: false, notYet: true, msg: 'Set the tally dials to your count.' };
        if (v.before !== O_ROW.left) return { ok: false, msg: 'The left side of the particle view does not show that many oxygen atoms.' };
        if (v.after !== O_ROW.right) return { ok: false, msg: 'The right side of the particle view does not show that many oxygen atoms.' };
        return { ok: true };
      },
      reward: {
        log: '$\\ce{H2 + O2 -> H2O}$ shows 2 oxygen atoms before and 1 after.',
        title: 'Reactants and Products',
        body: 'There are 2 oxygen atoms in the reactants and 1 in the product. Atoms cannot disappear, so this chemical equation does not match yet.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'A Way to Agree',
    choice: { slot: 'guess', options: ['chg', 'front', 'add'] },
    predict: true,
    prompt: 'Predict: How can you make the oxygen atoms match on both sides of $\\ce{H2 + O2 -> H2O}$?',
    widget,
    table: tbl({
      pieces: Object.entries(GUESS).map(([id, label], i) => stmt(id, label, { x: 24 + (i % 2) * 44, y: 38 + Math.floor(i / 2) * 18 })),
      fixtures: [plaqueFixture('eq', 'Equation', { x: 32, y: 14 }, ['$\\ce{H2 + O2 -> H2O}$'], { w: 56 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 96, y: 18 }, size: { w: 42, h: 16 } }] }
    }, { w: 122, h: 68 }, { x: 64, y: 2.5 }),
    hints: [
      'Look at the three cards and the equation on the plate.',
      'Think about what each option would do to the substances in the equation.',
      'Choose the approach you expect to work, then test it on the board next.'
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
      body: 'Next, try it on the board and watch the atom balance and the particle view.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const b = eqBench({ eq: EQ_WATER, dialed: 'all', sub: { at: 2, el: 'O' }, lex: 1, ledger: 'atoms', boardTitle: 'Equation' });
    return {
      id: 's3-agree',
      title: 'Make Them Agree',
      briefing: {
        speaker: SPEAKER,
        fx: 'bd',
        body: 'The number in front of a formula is a coefficient. The small number inside a formula is a subscript.'
      },
      get prompt() {
        const g = recall(QUEST_KEY);
        const pre = g && GUESS[g] ? `You chose "${GUESS[g]}". ` : '';
        return `${pre}Which coefficients give both sides the same number of each atom?`;
      },
      widget,
      table: tbl({ fixtures: b.fixtures, zones: { slots: [] } }, b.bounds),
      hints: [
        'Look at the equation board, the atom balance, and the particle view.',
        'Click + or − above and below a coefficient box, then compare the two columns of the atom balance and the particle view.',
        'Coefficients change how many molecules there are, while the subscript dial changes which molecule it is.'
      ],
      check(state) {
        const t = state.table;
        const r = board(t);
        if (untouched(r)) return { ok: false, notYet: true, msg: 'Click + or − on the equation board.' };
        const changed = Object.keys(r.subs).map(i => r.plan.species[i].f);
        if (changed.length) return { ok: false, msg: `The particle view now shows ${pretty(changed[0])} after the change, a different molecule from the one you started with.` };
        const miss = ledgerMiss(t);
        if (miss) return { ok: false, msg: miss };
        return { ok: true };
      },
      get reward() {
        const g = recall(QUEST_KEY);
        const verdict = g === 'chg'
          ? 'Changing the subscript made the counts agree, but for a different molecule. '
          : g === 'front'
            ? 'The equation board agreed with your guess. '
            : g === 'add'
              ? 'Adding a loose oxygen atom would change what the reaction produces. '
              : '';
        return {
          log: '$\\ce{2 H2 + O2 -> 2 H2O}$ agrees; $\\ce{H2 + O2 -> H2O2}$ is a different molecule.',
          title: 'The Coefficient',
          body: `${verdict}$\\ce{2 H2 + O2 -> 2 H2O}$. Coefficients change how many molecules you have without changing the substance; changing a subscript makes a different compound.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const b = eqBench({ eq: EQ_METHANE, dialed: [3], lex: 2, ledger: 'atoms', boardTitle: 'Equation' });
    return {
      id: 's4-guide-h',
      title: 'Worked Example: First Atom',
      briefing: {
        speaker: SPEAKER,
        body: 'Start with the largest molecule at coefficient 1, and balance first any atom that appears in only one substance on each side. Here $1\\,\\ce{CH4}$ already matches $1\\,\\ce{CO2}$ for carbon, and hydrogen appears only in $\\ce{CH4}$ and $\\ce{H2O}$.'
      },
      prompt: 'In $\\ce{CH4 + O2 -> CO2 + H2O}$, what coefficient of $\\ce{H2O}$ makes hydrogen match on both sides?',
      widget,
      table: tbl({ fixtures: b.fixtures, zones: { slots: [] } }, b.bounds),
      hints: [
        'Look at the H row in the atom balance and the + / − buttons on $\\ce{H2O}$.',
        'Count the hydrogen atoms in $1\\,\\ce{CH4}$ on the left, then raise $\\ce{H2O}$ until the right side has the same number.',
        'Count the hydrogen atoms one $\\ce{CH4}$ brings, and how many each $\\ce{H2O}$ can carry away.'
      ],
      check(state) {
        const t = state.table;
        const r = board(t);
        if (untouched(r)) return { ok: false, notYet: true, msg: 'Click + on $\\ce{H2O}$ to raise its count.' };
        const hRow = ledgerRead(t, 'led').rows.find(row => row.el === 'H');
        if (hRow.left !== hRow.right) return { ok: false, msg: countsMsg(hRow) };
        return { ok: true };
      },
      reward: {
        log: '$\\ce{2 H2O}$ gives 4 hydrogen atoms on each side, matching $1\\,\\ce{CH4}$.',
        title: 'Single-Molecule Atoms First',
        body: 'Setting $\\ce{H2O}$ to 2 balances hydrogen (4 = 4) without changing carbon (1 = 1). Next, balance oxygen last since it appears in both products.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const b = eqBench({ eq: EQ_METHANE_STEP2, dialed: [1], lex: 2, ledger: 'atoms', boardTitle: 'Equation' });
    return {
      id: 's5-guide-o',
      title: 'Worked Example: Last Atom',
      briefing: {
        speaker: SPEAKER,
        fx: 'bd',
        body: 'Carbon (1 = 1) and hydrogen (4 = 4) are now balanced. Oxygen appears in both $\\ce{CO2}$ and $\\ce{H2O}$ on the right, so adjusting $\\ce{O2}$ last balances oxygen without changing C or H.'
      },
      prompt: 'In $\\ce{CH4 + O2 -> CO2 + 2 H2O}$, what coefficient of $\\ce{O2}$ makes oxygen match on both sides?',
      widget,
      table: tbl({ fixtures: b.fixtures, zones: { slots: [] } }, b.bounds),
      hints: [
        'Look at the O row in the atom balance and the + / − buttons on $\\ce{O2}$.',
        'Count the total oxygen atoms on the right across $\\ce{CO2}$ and $\\ce{2 H2O}$, then raise $\\ce{O2}$ to match.',
        'Count every oxygen atom on the right, across both products, and how many each $\\ce{O2}$ supplies.'
      ],
      check(state) {
        const t = state.table;
        const r = board(t);
        if (untouched(r)) return { ok: false, notYet: true, msg: 'Click + on $\\ce{O2}$ to raise its count.' };
        const miss = ledgerMiss(t);
        return miss ? { ok: false, msg: miss } : { ok: true };
      },
      reward: {
        log: '$\\ce{CH4 + 2 O2 -> CO2 + 2 H2O}$ is balanced.',
        title: 'Balancing Strategy',
        body: '$\\ce{CH4 + 2 O2 -> CO2 + 2 H2O}$. Always start with the largest species at 1, balance atoms found in only one molecule per side first, and save multi-molecule atoms like $\\ce{O2}$ for last.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const b = eqBench({ eq: EQ_FURNACE, dialed: 'all', lex: 2, ledger: 'atoms', pot: { eq: EQ_FURNACE, feed: FURNACE_POT }, boardTitle: 'Equation' });
    return {
      id: 's4-furnace',
      title: 'The Furnace Equation',
      prompt: 'Which balanced equation matches the reaction shown in the particle view?',
      widget,
      table: tbl({ fixtures: b.fixtures, zones: { slots: [] } }, b.bounds),
      hints: [
        'Look at the particle view before and after the reaction and at the atom balance.',
        'Compare what the particle view shows before the reaction with what it shows after, one substance at a time.',
        'Only include molecules that actually reacted; leftover molecules do not belong in the equation.'
      ],
      check(state) {
        const t = state.table;
        const r = board(t);
        if (untouched(r)) return { ok: false, notYet: true, msg: 'Click + or − on the equation board.' };
        const want = FURNACE.coefs;
        const sp = r.plan.species;
        for (let i = 0; i < sp.length; i++) {
          if (r.coefs[i] === want[i]) continue;
          const left = FURNACE.after.find(([f]) => f === sp[i].f);
          if (i < r.nl && left) return { ok: false, msg: `The particle view shows ${left[1]} ${pretty(sp[i].f)} still there after the reaction.` };
          return { ok: false, msg: `The board does not match how many ${pretty(sp[i].f)} reacted in the particle view.` };
        }
        return { ok: true };
      },
      reward: {
        log: 'The furnace equation: $\\ce{Fe2O3 + 3 CO -> 2 Fe + 3 CO2}$.',
        title: 'The Furnace Equation',
        body: '$\\ce{Fe2O3 + 3 CO -> 2 Fe + 3 CO2}$. The leftover carbon monoxide ($\\ce{CO}$) did not react, so it is left out of the equation.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const b = eqBench({ eq: EQ_SODIUM, dialed: [], states: true, phases: true, lex: 2, ledger: false, boardTitle: 'Equation' });
    const order = ['aq', 'g', 's', 'l'];
    return {
      id: 's5-states',
      title: 'Which State',
      prompt: 'In $\\ce{2 Na + 2 H2O -> 2 NaOH + H2}$, what physical state is each substance in?',
      widget,
      table: tbl({
        pieces: order.map((s, i) => stateTile(`t_${s}`, s, { x: b.tileOrigin.x + (i % 2) * 18, y: b.tileOrigin.y + Math.floor(i / 2) * 15 })),
        fixtures: b.fixtures,
        zones: { slots: b.slots }
      }, b.bounds),
      hints: [
        'Look at how each substance\'s particles are arranged in the 3D particle view.',
        'Compare whether each substance is packed in an ordered solid lattice, jumbled as a liquid, dissolved in water, or spread far apart as a gas.',
        'Match each substance to (s) solid, (l) liquid, (aq) in water, or (g) gas.'
      ],
      check(state) {
        const t = state.table;
        const r = board(t);
        const sp = r.plan.species;
        let missing = false;
        for (let i = 0; i < sp.length; i++) {
          const have = r.states[i];
          if (!have) { missing = true; continue; }
          if (have !== STATE_OF[sp[i].f]) return { ok: false, msg: `${pretty(sp[i].f)} is marked (${have}), but the particle view does not draw its particles ${STATE_PICTURE[have]}.` };
        }
        if (missing) return { ok: false, notYet: true, msg: 'Every substance needs a phase symbol.' };
        return { ok: true };
      },
      reward: {
        log: '$\\ce{2 Na(s) + 2 H2O(l) -> 2 NaOH(aq) + H2(g)}$.',
        title: 'State Symbols',
        body: 'A state symbol in parentheses shows each state: (s) solid, (l) liquid, (g) gas, and (aq) dissolved in water.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const b = eqBench({ eq: EQ_PROPANE, dialed: 'all', lex: 2, ledger: 'atoms', boardTitle: 'Equation' });
    return {
      id: 's6-propane',
      title: 'Propane',
      prompt: 'Which coefficients balance propane burning in oxygen ($\\ce{C3H8 + O2 -> CO2 + H2O}$)?',
      widget,
      table: tbl({ fixtures: b.fixtures, zones: { slots: [] } }, b.bounds),
      hints: [
        'Look at the carbon, hydrogen, and oxygen atoms on each side of the particle view.',
        'Start with the largest species ($\\ce{C3H8}$) at 1, then balance carbon and hydrogen before setting $\\ce{O2}$ last.',
        'Balance carbon first, then hydrogen, and count total oxygen on the right to set $\\ce{O2}$ last.'
      ],
      check(state) {
        const t = state.table;
        const r = board(t);
        if (untouched(r)) return { ok: false, notYet: true, msg: 'Click + or − on the equation board.' };
        const miss = ledgerMiss(t);
        return miss ? { ok: false, msg: miss } : { ok: true };
      },
      reward: {
        log: '$\\ce{C3H8 + 5 O2 -> 3 CO2 + 4 H2O}$.',
        title: 'Burning Propane',
        body: '$\\ce{C3H8 + 5 O2 -> 3 CO2 + 4 H2O}$. Because oxygen appears in both products, balancing it last keeps the other counts unchanged.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 9 */
  (() => {
    const b = eqBench({ eq: EQ_PHOSPHATE, dialed: 'all', lex: 2, ledger: 'groups', rings: true, groups: GROUPS, boardTitle: 'Equation' });
    return {
      id: 's7-groups',
      title: 'Polyatomic Ions',
      briefing: {
        speaker: SPEAKER,
        body: '$\\ce{OH-}$ and $\\ce{PO4^{3-}}$ are polyatomic ions: groups of bonded atoms that stay together as one unit through this reaction. Count each as one unit, and count water as H joined to $\\ce{OH}$.'
      },
      prompt: 'Counting each polyatomic ion ($\\ce{OH}$, $\\ce{PO4}$) as one unit that does not split apart, which coefficients balance this equation?',
      widget,
      table: tbl({ fixtures: b.fixtures, zones: { slots: [] } }, b.bounds),
      hints: [
        'Compare the Reactants and Products columns of the atom balance for each atom and polyatomic ion.',
        'Look at $\\ce{Ca}$ and the intact $\\ce{PO4}$ polyatomic ion first, since each appears in only one substance on each side.',
        'Because neither $\\ce{OH}$ nor $\\ce{PO4}$ splits apart in this reaction, match $\\ce{Ca}$ and $\\ce{PO4}$ first, then set $\\ce{H2O}$ to match the remaining H and $\\ce{OH}$ ions.'
      ],
      check(state) {
        const t = state.table;
        const r = board(t);
        if (untouched(r)) return { ok: false, notYet: true, msg: 'Click + or − on the equation board.' };
        const miss = ledgerMiss(t);
        return miss ? { ok: false, msg: miss } : { ok: true };
      },
      reward: {
        log: '$\\ce{3 Ca(OH)2 + 2 H3PO4 -> Ca3(PO4)2 + 6 H2O}$.',
        title: 'Polyatomic Ions',
        body: 'Because $\\ce{OH}$ and $\\ce{PO4}$ are polyatomic ions that do not split apart in this reaction, you can balance each as a single unit: $\\ce{3 Ca(OH)2 + 2 H3PO4 -> Ca3(PO4)2 + 6 H2O}$.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const b = eqBench({ eq: EQ_SEALED, dialed: [], sealed: [SEALED_AT], lex: 2, ledger: false, boardTitle: 'Equation' });
    return {
      id: 's8-sealed',
      title: 'Sealed Bags',
      prompt: 'What is the formula of the substance in each sealed bag?',
      widget,
      table: tbl({ fixtures: [...b.fixtures, formulaFixture('fm', b.sideAt, { elements: ['P', 'O'], w: b.sideW })], zones: { slots: [] } }, b.bounds),
      hints: [
        'Look at how many P and O atoms go in on the left, and how many sealed bags come out on the right.',
        'Count each kind of atom on the left of the particle view, then count how many sealed bags are on the right.',
        'The atoms in the bags are the atoms that went in, shared equally among the bags.'
      ],
      check(state) {
        const r = formulaRead(state.table, 'fm');
        if (!r.formula) return { ok: false, notYet: true, msg: 'Turn the formula dials.' };
        const want = parseFormula(SEALED_FORMULA);
        const same = Object.keys(want).length === Object.keys(r.counts).length && Object.entries(want).every(([el, n]) => r.counts[el] === n);
        if (same) return { ok: true };
        return { ok: false, msg: `${r.text} has ${r.counts.P || 0} P and ${r.counts.O || 0} O, and the particle view shows 2 sealed bags after the change. Atoms cannot disappear: 4 P and 10 O went in.` };
      },
      reward: {
        log: '$\\ce{P4 + 5 O2 -> 2 P2O5}$.',
        title: 'An Unknown Formula',
        body: 'Four phosphorus and ten oxygen atoms go in, and two identical bags come out, so each bag holds $\\ce{P2O5}$.'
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
      body: 'A balanced equation has the same number of each atom on both sides, achieved only by adjusting coefficients. Polyatomic ions that do not split apart can be balanced as single units. The furnace reaction is $\\ce{Fe2O3 + 3 CO -> 2 Fe + 3 CO2}$.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const coef = (i, v) => dial('bd', `c${i}`, v);

export const SOLUTIONS = [
  [dial('tally', 'before', 2), dial('tally', 'after', 1)],
  [put('front', 'slot:guess')],
  [coef(0, 2), coef(2, 2)],
  [coef(3, 2)],
  [coef(1, 2)],
  [coef(1, 3), coef(2, 2), coef(3, 3)],
  [put('t_s', 'slot:bd.s0'), put('t_l', 'slot:bd.s1'), put('t_aq', 'slot:bd.s2'), put('t_g', 'slot:bd.s3')],
  [coef(1, 5), coef(2, 3), coef(3, 4)],
  [coef(0, 3), coef(1, 2), coef(3, 6)],
  [dial('fm', 'el_P', 2), dial('fm', 'el_O', 5)]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [dial('tally', 'before', 2), dial('tally', 'after', 2)],
  [],
  [dial('bd', 'sub', 2)],
  [coef(3, 3)],
  [coef(1, 3)],
  [coef(1, 4), coef(2, 2), coef(3, 3)],
  [put('t_g', 'slot:bd.s0')],
  [coef(1, 2), coef(2, 3), coef(3, 4)],
  [coef(0, 3), coef(1, 1), coef(3, 3)],
  [dial('fm', 'el_P', 4), dial('fm', 'el_O', 5)]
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
  EQ_WATER, EQ_FURNACE, FURNACE_POT, EQ_SODIUM, EQ_PROPANE, EQ_PHOSPHATE, EQ_SEALED, SEALED_AT, SEALED_FORMULA, GROUPS, GUESS,
  answers: { oRow: O_ROW, water: WATER_COEFS, furnace: FURNACE.coefs, furnaceAfter: FURNACE.after, propane: PROPANE_COEFS, phosphate: PHOSPHATE_COEFS }
};
export { boardRead, windowRead, ledgerRead, tallyRead, formulaRead, groupLedger };
