/**
 * boss-golem.js — Learn world 7 Elite Encounter: Recipe Golem.
 *
 * An automaton bound by strict stoichiometry. Five phases on the TABLETOP, each a fresh case of an idea a bench of Kettle worked out and
 * none introducing one (`docs/plans/kettle-world.md` section 3.9):
 *   Phase 1: limiting feed on two heaps         (`q1-recipe`, the heap kit's maker)
 *   Phase 2: the golem's recipe board           (`q4-balance`)
 *   Phase 3: the golem's sealed pot             (`q3-change`)
 *   Phase 4: limiting feed and yield in grams   (`q6-stoich`, the pot)
 *   Phase 5: the forged ledger                  (`q6-stoich`, grams to tons)
 *
 * The foe is the golem itself, watching the table from its corner (`table/layout.js` `FOE_PAD`): it only observes. Scouting is free, a
 * committed miss costs one of three Integrity, a correct commit wins at any Integrity, and nothing in a phase's answer is changed by the
 * fight. A boss phase never declares a field stage and carries no lead line. The golem stands at the furnace (`boss-arena.js`).
 *
 * Awards Case File clue: clue_kettle_ledger.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { heapTable, heap, dock, product, limitOf, tallyOf } from '../../table/kits/heap.js';
import { potTable, jar, reactorFixture, weighFixture, weighRead, plaqueFixture, fixed, chip } from '../../table/kits/pot.js';
import { crate, labelerFixture, labelWords, windowFixture as saltWindowFixture } from '../../table/kits/pot-names.js';
import { eqBench, boardRead, ledgerRead } from '../../table/kits/pot-balance.js';
import { molarMass, parseEquation, reactPlan, nameIonic, pretty, IONS } from '../../engine/reactdata.js';
import { saltInWater } from '../../engine/reactdata-names.js';
import { session } from '../../../session.js';
import { markFights } from '../../table/near.js';

export const meta = { stageCount: 5 };

export const BUILDS_ON = ['unit07/q2-names', 'unit07/q4-balance', 'unit07/q6-stoich'];

/** The room this boss's tables stand in until the walkable world carries them (`rooms.js`). */
export const ROOM = 'foundry';

/** Every key on these benches says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/** The golem, as every phase's foe: one body, watching the table. It reads no probe, it only observes. */
const GOLEM_FOE = [{ id: 'golem', label: 'The Recipe Golem' }];

/* ------------------------------------------------------------------
   THE TABLES
   Each phase keeps the top-right corner clear for the foe (`FOE_PAD`).
   ------------------------------------------------------------------ */

const to = (piece, target) => ({ place: { piece, to: target } });
const joinTo = (a, b) => ({ join: [a, b] });
const atomAt = (id, el, x, y) => ({ id, kind: 'atom', label: el, at: { x, y }, props: { el } });

/** What one unit of sodium chloride takes: the recipe the briefing states, for the check's own arithmetic. */
const UNIT_NEED = { Na: 1, Cl: 1 };

const widget = { type: 'table', label: 'The bench' };

/* Phase 2: copper(II) nitrate drum. */
const GOLEM_DRUM = { cat: 'Cu2', an: 'NO3' };
const DRUM_TOKS = ['iron', 'copper', '(II)', '(III)', 'sulfate', 'nitrate'];
const trayOf = (id, label, x, y, cols, rows, cell = 14, cellH = cell) => ({ id, label, at: { x, y }, size: { w: cols * cell, h: rows * cellH }, cell, cellH });
const inTray = (c, tray) => ({ ...c, zone: `tray:${tray}` });
const tbl = (spec, w, h, rec) => potTable({ ...spec, bounds: { w, h }, recorder: { at: rec || { x: w - 3, y: h - 2.5 }, size: { w: 5, h: 3.4 } } });
const cardsTray = (n = 'Cards', x = 94, y = 39) => trayOf('cards', n, x, y, 3, 2, 19, 12.6);

/* Phase 3: ethane burning (2 C2H6 + 7 O2 -> 4 CO2 + 6 H2O). */
const EQ_ETHANE = 'C2H6 + O2 -> CO2 + H2O';
const board = t => boardRead(t, 'bd');
const untouched = r => r.coefs.every(n => n === 1) && !Object.keys(r.subs).length;
function ledgerMiss(t, lid = 'led') {
  const row = ledgerRead(t, lid).rows.find(r => r.left !== r.right);
  return row ? `The atom balance counts ${pretty(row.el)}: ${row.left} on the left and ${row.right} on the right.` : null;
}

/* Phase 4: aluminium frees iron from its ore (Fe2O3 + 2 Al -> Al2O3 + 2 Fe); the furnace keeps 80 % of the iron its limit allows. */
const EQ_THERMITE = 'Fe2O3 + 2 Al -> Al2O3 + 2 Fe';
const ORE_G = 79.8;
const AL_G = 10.8;
const GOLEM_KEEPS = 0.8;
const THERMITE_PLAN = reactPlan(parseEquation(EQ_THERMITE), { Fe2O3: ORE_G / molarMass('Fe2O3'), Al: AL_G / molarMass('Al') });
const POSSIBLE_FE = THERMITE_PLAN.made.Fe * molarMass('Fe');
const GOLEM_PCT = Math.round(POSSIBLE_FE * GOLEM_KEEPS * 10) / 10 / POSSIBLE_FE * 100;

/* Phase 5: the ledger. The furnace turns 79.8 g of ore into 55.8 g of iron; the ledger's ore is 39.9 tons. */
const EQ_ORE = 'Fe2O3 + 3 CO -> 2 Fe + 3 CO2';
const LEDGER = { oreTons: 39.9, claimTons: 50.0, possibleTons: 39.9 * (reactPlan(parseEquation(EQ_ORE), { Fe2O3: ORE_G / molarMass('Fe2O3') }).made.Fe * molarMass('Fe')) / ORE_G };

export const STAGES = [
  /* ---------------------------------------------------------------- Phase 1 */
  {
    id: 'phase1',
    title: 'Limiting Reactant',
    briefing: {
      speaker: 'Vess',
      body: 'Just like Bench 5\'s water maker, this golem builds each sodium chloride unit from one sodium atom and one chlorine atom using its two supply trays.'
    },
    prompt: 'How many sodium chloride units can the golem build from these two supplies?',
    widget: { type: 'table', label: 'The bench' },
    table: heapTable({
      bounds: { w: 114, h: 66 },
      recorder: { at: { x: 96, y: 31 }, size: { w: 5, h: 3.4 } },
      pieces: [
        ...[['na1', 'Na'], ['cl1', 'Cl'], ['na2', 'Na'], ['cl2', 'Cl']].map(([id, el], i) => atomAt(id, el, 14 + i * 14, 33))
      ],
      zones: {
        containers: [
          heap('heap-na', 'Sodium supply', 'Na', 9, { x: 16, y: 15 }),
          heap('heap-cl', 'Chlorine supply', 'Cl', 14, { x: 45, y: 15 }),
          product('made', 'Built', { x: 74, y: 15 }, 16, { w: 28, h: 20 }),
          dock('dock', 'Unit pattern', { x: 18, y: 53 }, { w: 30, h: 18 })
        ]
      },
      fixtures: [
        {
          id: 'maker', kind: 'maker', label: 'Maker', runLabel: 'Make Unit', at: { x: 54, y: 52 }, size: { w: 36, h: 20 },
          props: { dock: 'container:dock', heaps: { Na: 'heap-na', Cl: 'heap-cl' }, product: 'made' }
        },
        { id: 'tally', kind: 'tally', label: 'Tally', at: { x: 94, y: 52 }, size: { w: 38, h: 20 }, noRun: true, dials: { n: { min: 0, max: 14, step: 1, value: 0, label: 'Units built' } }, props: { tickLabels: true, dialIndent: 5.5, grab: { n: 3.4 } } }
      ]
    }),
    foes: GOLEM_FOE,
    encounter: {
      species: 'recipe golem',
      act: 'Meter Intake',
      intent: 'The golem opens its twin reactant trays to load its supply.'
    },
    check(state) {
      const t = state.table;
      const n = tallyOf(t, 'tally');
      const want = limitOf({ Na: t.zones.containers['heap-na'].capacity, Cl: t.zones.containers['heap-cl'].capacity }, UNIT_NEED).made;
      if (n === 0) return { ok: false, notYet: true, msg: 'Set the tally dial to the number of units built.' };
      if (n !== want) return { ok: false, msg: 'Count the atoms in each supply: the unit stops building as soon as one of them is used up.' };
      return { ok: true };
    },
    hints: [
      'Look at the counts on the Sodium supply and Chlorine supply trays.',
      'Count the atoms in each supply, or watch them shrink as the maker draws on them.',
      'Every unit takes one atom from each supply, so ask which supply runs out first.'
    ],
    reward: {
      title: 'First Ingredient Runs Out',
      body: 'The supply that ran out first set the count because it was the limiting reactant. Whatever remained in the other supply was in excess.',
      log: 'Intake metered by the smaller supply.'
    }
  },

  /* ---------------------------------------------------------------- Phase 2 */
  (() => {
    const win = saltWindowFixture('win', { x: 34, y: 18 }, { mode: 'salt', w: 64, h: 32 });
    const lab = labelerFixture('lab', { x: 54, y: 56 }, { parts: [null, null, null], slotW: 18, slotH: 10.5, pad: 2.5, title: 'Label' });
    return {
      id: 'phase2',
      title: "The Golem's Label",
      briefing: {
        speaker: 'Vess',
        body: 'This combines Bench 1\'s polyatomic ions and Roman numerals. Dissolve the sample, count the copper ions and nitrate ions, and find the name.'
      },
      prompt: "What is the compound in the golem's reagent vessel called?",
      widget,
      table: tbl({
        pieces: [
          crate('crx', 'Sample', { x: 11, y: 56 }, { content: { type: 'salt', ...GOLEM_DRUM, hide: [GOLEM_DRUM.cat] } }),
          ...DRUM_TOKS.map((n, i) => inTray(chip(`k_${i}`, n, { x: 0, y: 0 }), 'cards'))
        ],
        fixtures: [win.fixture, lab.fixture, plaqueFixture('names', 'Ion names', { x: 106, y: 61 }, ['$\\ce{NO3-}$ nitrate', '$\\ce{SO4^{2-}}$ sulfate', '(II)/(III) = metal charge'], { w: 32 })],
        zones: { trays: [cardsTray('Cards', 94, 37)], slots: [win.slot, ...lab.slots] }
      }, 126, 72, { x: 69, y: 2.5 }),
      foes: GOLEM_FOE,
      encounter: { species: 'recipe golem', act: 'Label Sample', intent: 'The golem stamps an unlabeled sample container and sets it on the belt.' },
      hints: [
        'Look at the copper ions and nitrate groups in the particle view.',
        'Compare the pieces in the water with the ion names on the plate, and count each kind.',
        'The ions together have no charge, and only the nitrate\'s charge is printed.'
      ],
      check(state) {
        if (!state.table.recorder.rows.some(r => r.label.startsWith('win|'))) return { ok: false, notYet: true, msg: 'Dissolve the sample in the particle view first.' };
        const w = labelWords(state.table, 'lab');
        if (w.some(x => !x)) return { ok: false, notYet: true, msg: 'Place a card in each label slot.' };
        const text = `${w[0]}${w[1]} ${w[2]}`;
        if (text === nameIonic(GOLEM_DRUM.cat, GOLEM_DRUM.an)) return { ok: true };
        const water = saltInWater(GOLEM_DRUM.cat, GOLEM_DRUM.an);
        const metal = water.pieces[0]; const anion = water.pieces[1];
        return { ok: false, msg: `Your label says "${text}", but the particle view shows ${metal.count} Cu and ${anion.count} groups with charge ${IONS[anion.ion].q < 0 ? '' : '+'}${String(IONS[anion.ion].q).replace('-', '−')}.` };
      },
      reward: {
        title: "The Golem's Label",
        body: 'Two $\\ce{NO3-}$ carry $-2$, so the single copper ion is $2+$. That gives copper(II) nitrate, $\\ce{Cu(NO3)2}$.',
        log: 'The golem\'s sample is copper(II) nitrate.',
        math: {
          find: 'the charge of the copper ion in $\\ce{Cu(NO3)2}$',
          steps: [
            { tex: '2 \\times (-1) = -2', say: 'Two nitrate ions ($\\ce{NO3-}$) add up to a charge of $-2$.' },
            { tex: '\\hl{1\\text{ Cu}} + (-2) = 0 \\implies \\text{Cu} = \\hl{+2}', say: 'Because the compound has zero net charge, the single copper ion must be $+2$.' },
            { tex: '\\text{Cu}^{2+} \\implies \\hl{\\text{copper(II) nitrate}}', say: 'A $+2$ charge gives the Roman numeral (II) in the name.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- Phase 3 */
  (() => {
    const b = eqBench({ eq: EQ_ETHANE, dialed: 'all', lex: 2, ledger: 'atoms', boardTitle: 'Equation', coefMax: 8, fight: true });
    return {
      id: 'phase3',
      title: "The Golem's Board",
      briefing: {
        speaker: 'Vess',
        body: 'Use Bench 3\'s balancing strategy here: balance carbon and hydrogen first, and double every coefficient if an odd oxygen count cannot match whole $\\ce{O2}$ molecules.'
      },
      prompt: "Which coefficients balance the ethane fuel equation on the golem's board?",
      widget,
      table: tbl({ fixtures: b.fixtures, zones: { slots: [] } }, b.bounds.w, b.bounds.h, { x: 87, y: 2.5 }),
      foes: GOLEM_FOE,
      encounter: { species: 'recipe golem', act: 'Set Dials', intent: 'The golem resets the equation dials on its furnace.' },
      hints: [
        'Compare the Reactants and Products columns in the atom balance.',
        'Compare the two sides of the atom balance one element at a time as you adjust each coefficient.',
        'Balance the atoms that appear in only one substance on each side first, leaving oxygen for last.'
      ],
      check(state) {
        const t = state.table;
        const r = board(t);
        if (untouched(r)) return { ok: false, notYet: true, msg: 'Click + or − on the equation board.' };
        const miss = ledgerMiss(t);
        return miss ? { ok: false, msg: miss } : { ok: true };
      },
      reward: {
        title: 'Balanced Equation',
        body: '$\\ce{2 C2H6 + 7 O2 -> 4 CO2 + 6 H2O}$. Balancing carbon and hydrogen first lets you set oxygen last.',
        log: '$\\ce{2 C2H6 + 7 O2 -> 4 CO2 + 6 H2O}$.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- Phase 4 */
  (() => {
    const r = reactorFixture('pot', { x: 36, y: 25 }, { eq: EQ_THERMITE, seats: 2, out: 'Fe', yieldFrac: GOLEM_KEEPS, window: false, title: 'Furnace', w: 68 });
    const b = weighFixture('bal', { x: 96, y: 45 }, { w: 36 });
    return {
      id: 'phase4',
      title: 'What the Furnace Kept',
      briefing: {
        speaker: 'Vess',
        body: 'Combine Bench 5\'s limiting reactant and percent yield. Convert both reactants on the plaque to moles to find which limits the iron, then compare with the scale reading.'
      },
      prompt: 'What is the percent yield of iron from this iron-and-aluminum furnace?',
      entry: { id: 'pct', label: 'Percent made', unit: '%' },
      widget,
      table: tbl({
        pieces: [
          jar('ore', 'Iron ore', { x: 82, y: 68 }, { species: 'Fe2O3', grams: ORE_G, shown: `${ORE_G.toFixed(1)} g` }),
          jar('al', 'Aluminum', { x: 100, y: 68 }, { species: 'Al', grams: AL_G, shown: `${AL_G.toFixed(1)} g` }),
          jar('catch', 'Catch flask', { x: 118, y: 68 }, { catchFor: 'Fe' })
        ],
        fixtures: [
          r.fixture, b.fixture,
          plaqueFixture('eq', 'Equation and listed masses', { x: 36, y: 63 }, ['$\\ce{Fe2O3 + 2 Al -> Al2O3 + 2 Fe}$', '$\\ce{Fe2O3}$ 159.6 · $\\ce{Al}$ 27.0 · $\\ce{Fe}$ 55.8 g/mol'], { w: 68 })
        ],
        zones: { slots: [...r.slots, b.slot] }
      }, 128, 76, { x: 74, y: 2.5 }),
      foes: GOLEM_FOE,
      encounter: { species: 'recipe golem', act: 'Charge Furnace', intent: 'The golem supplies its furnace from two reactant trays.' },
      hints: [
        'Compare the moles of $\\ce{Fe2O3}$ (79.8 g) and $\\ce{Al}$ (10.8 g) to find which reactant runs out first.',
        'Compare the iron on the balance with the iron the equation allows from the reactant that runs out first.',
        'Find which reactant runs out first, calculate the theoretical yield of iron, then divide the actual iron mass by it.'
      ],
      check(state) {
        const v = entryNumber(state.table, 'pct');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the percent.' };
        if (!state.table.recorder.rows.some(r => r.label.startsWith('pot|'))) return { ok: false, notYet: true, msg: 'Run the furnace and measure the catch flask on the balance first.' };
        if (Math.abs(v - GOLEM_PCT) <= 1) return { ok: true };
        const w = weighRead(state.table, 'bal');
        const note = w.item && w.grams > 0 ? ` The balance read ${fixed(w.grams, 1)} g of iron from ${ORE_G.toFixed(1)} g $\\ce{Fe2O3}$ and ${AL_G.toFixed(1)} g $\\ce{Al}$.` : ' Run the furnace and measure the catch flask on the balance.';
        return { ok: false, msg: `${fixed(v, 1)}% is not the percent yield.${note}` };
      },
      reward: {
        title: 'Yield From the Limit',
        body: 'Aluminum ran out first, allowing at most 22.3 g of iron. The 17.9 g on the balance is an 80% yield.',
        log: 'The furnace kept 80% of the iron its limit allowed.',
        math: {
          find: 'the percent yield of iron from the thermite furnace',
          steps: [
            { tex: 'n_{\\ce{Fe2O3}} = \\frac{79.8}{159.6} = 0.500\\text{ mol},\\quad n_{\\ce{Al}} = \\frac{10.8}{27.0} = 0.400\\text{ mol}', say: 'Convert both starting masses into moles.' },
            { tex: '0.400\\text{ mol }\\ce{Al}\\text{ needs } \\hl{0.200\\text{ mol }\\ce{Fe2O3}} < 0.500\\text{ mol}', say: 'Because the equation needs $2\\,\\ce{Al}$ per $1\\,\\ce{Fe2O3}$, aluminum runs out first.' },
            { tex: 'n_{\\ce{Fe}} = 0.400\\text{ mol }\\ce{Al} \\times \\hl{\\frac{2\\,\\ce{Fe}}{2\\,\\ce{Al}}} = \\hl{0.400\\text{ mol }\\ce{Fe}}', say: 'Use the limiting aluminum to find the maximum moles of iron.' },
            { tex: 'm_{\\text{theo}} = 0.400\\text{ mol} \\times \\hl{55.8\\text{ g/mol}} = \\hl{22.3\\text{ g }\\ce{Fe}}', say: 'Multiply by iron\'s molar mass to get the theoretical yield.' },
            { tex: '\\frac{17.9\\text{ g}}{\\hl{22.3\\text{ g}}} \\times 100\\% = \\hl{80.2\\%}', say: 'Divide the $17.9\\text{ g}$ measured on the balance by $22.3\\text{ g}$ and multiply by $100\\%$.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- Phase 5 */
  (() => {
    const r = reactorFixture('pot', { x: 36, y: 25 }, { eq: EQ_ORE, seats: 1, plenty: ['CO'], out: 'Fe', window: false, title: 'Furnace', w: 68 });
    const b = weighFixture('bal', { x: 96, y: 45 }, { w: 36 });
    return {
      id: 'phase5',
      title: 'Mass Balance',
      briefing: {
        speaker: 'Vess',
        body: 'Check the foundry output log: it claims $50.0\\text{ tons}$ ($50.0\\text{ t}$) of iron from $39.9\\text{ t}$ of ore. Run this full-yield ($100\\%$) bench furnace ($1\\text{ g} = 1\\text{ t}$) to test the maximum iron possible.'
      },
      prompt: `What is the most iron, in tons, that ${LEDGER.oreTons.toFixed(1)} tons of ore can give?`,
      entry: { id: 't', label: 'Iron possible', unit: 't' },
      widget,
      table: tbl({
        pieces: [
          jar('ore', 'Iron ore', { x: 87, y: 68 }, { species: 'Fe2O3', grams: ORE_G, shown: `${ORE_G.toFixed(1)} g` }),
          jar('catch', 'Catch flask', { x: 108, y: 68 }, { catchFor: 'Fe' })
        ],
        fixtures: [
          r.fixture, b.fixture,
          plaqueFixture('led', 'Foundry output log', { x: 36, y: 63 }, [`Ore in: ${LEDGER.oreTons.toFixed(1)} t · Claimed out: ${LEDGER.claimTons.toFixed(1)} t`, '$\\ce{Fe2O3 + 3 CO -> 2 Fe + 3 CO2}$ · 1 g bench = 1 t foundry'], { w: 68 })
        ],
        zones: { slots: [...r.slots, b.slot] }
      }, 122, 76, { x: 74, y: 2.5 }),
      foes: GOLEM_FOE,
      encounter: { species: 'recipe golem', act: 'Log Output', intent: 'The golem records its claimed output in the foundry log.' },
      hints: [
        'Compare the mass of iron on the balance with the mass of ore supplied to the furnace.',
        'Compare the grams of ore supplied with the grams of iron on the balance, and scale that same ratio to tons.',
        'Find how much iron the furnace makes from the ore flask, then scale that iron-to-ore ratio to 39.9 tons.'
      ],
      check(state) {
        const v = entryNumber(state.table, 't');
        if (!(v > 0)) return { ok: false, notYet: true, msg: 'Type the tons of iron.' };
        if (!state.table.recorder.rows.some(r => r.label.startsWith('pot|'))) return { ok: false, notYet: true, msg: 'Run the furnace and measure the catch flask on the balance first.' };
        if (Math.abs(v - LEDGER.possibleTons) <= 0.3) return { ok: true };
        const w = weighRead(state.table, 'bal');
        const note = w.item && w.grams > 0 ? ` The bench furnace made ${fixed(w.grams, 1)} g of iron from ${ORE_G.toFixed(1)} g of ore.` : ' Run the furnace and measure the catch flask on the balance.';
        return { ok: false, msg: `${fixed(v, 1)} t does not match what ${LEDGER.oreTons.toFixed(1)} t of ore can give.${note}` };
      },
      reward: {
        title: 'The Output Claim Cannot Be True',
        body: '39.9 tons of ore can produce at most 27.9 tons of iron. The foundry log claims 50.0 tons, which is impossible from that much ore.',
        log: 'The foundry log claims 50.0 t of metal from ore that can give 27.9 t.',
        math: {
          find: 'the maximum iron from $39.9\\text{ t}$ of $\\ce{Fe2O3}$ ore',
          steps: [
            { tex: '79.8\\text{ g ore} \\rightarrow 55.8\\text{ g }\\ce{Fe}', say: 'The bench furnace shows $79.8\\text{ g}$ of ore gives at most $55.8\\text{ g}$ of iron.' },
            { tex: '\\frac{39.9\\text{ t}}{\\hl{79.8\\text{ t}}} = \\hl{0.500}', say: 'At $1\\text{ g} = 1\\text{ t}$, the logged $39.9\\text{ t}$ of ore is exactly half of $79.8\\text{ t}$.' },
            { tex: '0.500 \\times \\hl{55.8\\text{ t}} = \\hl{27.9\\text{ t }\\ce{Fe}}', say: 'Half the ore can make at most half the iron: $27.9\\text{ t}$, far below $50.0\\text{ t}$.' }
          ]
        }
      }
    };
  })()
];

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const makes = n => Array.from({ length: n }, () => ({ run: 'maker' }));
const put = (piece, target) => ({ place: { piece, to: target } });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const weighed = [put('catch', 'slot:pot.out'), { run: 'pot' }, put('catch', 'slot:bal.pan')];

export const SOLUTIONS = [
  [joinTo('na1', 'cl1'), to('na1', 'container:dock'), ...makes(9), { setDial: { fixture: 'tally', dial: 'n', value: 9 } }],
  [put('crx', 'slot:win.seat'), { run: 'win' }, put('k_1', 'slot:lab.s1'), put('k_2', 'slot:lab.s2'), put('k_5', 'slot:lab.s3')],
  [{ setDial: { fixture: 'bd', dial: 'c0', value: 2 } }, { setDial: { fixture: 'bd', dial: 'c1', value: 7 } }, { setDial: { fixture: 'bd', dial: 'c2', value: 4 } }, { setDial: { fixture: 'bd', dial: 'c3', value: 6 } }],
  [put('ore', 'slot:pot.in1'), put('al', 'slot:pot.in2'), ...weighed, typed('pct', '80')],
  [put('ore', 'slot:pot.in1'), ...weighed, typed('t', '27.9')]
];

export const MISSES = [
  [joinTo('na1', 'cl1'), to('na1', 'container:dock'), ...makes(9), { setDial: { fixture: 'tally', dial: 'n', value: 14 } }],
  [put('crx', 'slot:win.seat'), { run: 'win' }, put('k_1', 'slot:lab.s1'), put('k_3', 'slot:lab.s2'), put('k_5', 'slot:lab.s3')],
  [{ setDial: { fixture: 'bd', dial: 'c0', value: 1 } }, { setDial: { fixture: 'bd', dial: 'c1', value: 3 } }, { setDial: { fixture: 'bd', dial: 'c2', value: 2 } }, { setDial: { fixture: 'bd', dial: 'c3', value: 3 } }],
  [put('ore', 'slot:pot.in1'), put('al', 'slot:pot.in2'), ...weighed, typed('pct', '100')],
  [put('ore', 'slot:pot.in1'), ...weighed, typed('t', '50')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

export const DEBRIEF = {
  speaker: 'Vess',
  clueAwarded: 'clue_kettle_ledger',
  sections: [
    {
      heading: 'What You Found',
      body: 'The golem vents its boiler and freezes. Inside its vault is a foundry log claiming 50 tons of iron from 40 tons of ore. No furnace can produce more metal than the ore contains.'
    },
    {
      heading: 'Why It Is Worth It',
      body: 'Every phase came down to what a chemical equation allows: which reactant runs out, what compound is in the sample container, how the atoms balance, and how much metal ore can yield.'
    },
    {
      heading: 'Next',
      body: 'The foundry log goes into the Case File. Someone in the foundry is logging metal that never came from the ore.'
    }
  ]
};

/* ------------------------------------------------------------------
   MOUNT
   ------------------------------------------------------------------ */

export function mount(container, ctx) {
  const bossCtx = {
    ...ctx,
    reportComplete() {
      ctx.reportComplete();
      session.recordClue?.(DEBRIEF.clueAwarded);
    }
  };

  const runner = createRunner(container, bossCtx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    room: ROOM,
    onLoad() { /* the table is the stage; there are no keys or readouts to lay out */ }
  });

  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { EQ_THERMITE, ORE_G, AL_G, GOLEM_KEEPS, GOLEM_PCT, POSSIBLE_FE, LEDGER };

markFights(STAGES);
