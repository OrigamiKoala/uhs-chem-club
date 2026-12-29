/**
 * boss-clamp.js — Learn world 10 elite: THE CLAMP.
 *
 * The Fifth Guild's drain clamp on the pylons of Brinewire. It holds five cells, one for each sample of the fight, and it has been pulling
 * power out of the marsh cables without ever asking what the cells hold. Each of its five phases puts the TABLETOP of a bench the player
 * has worked back in front of them, on the cell kit (`table/kits/cell.js`), with a NEW case on the table and the Clamp standing in the
 * table's corner, watching it. Each phase is a different instrument and ONE decision:
 *
 *   1  the dip rack      rank iron, nickel, tin and silver from fresh dips                         (bench 2, which metal gives)
 *   2  the open cell     find the anode of a magnesium and silver cell from its ammeter             (bench 3, galvanic cells)
 *   3  the potential board  type the voltage of an iron and silver cell                            (bench 4, cell potential)
 *   4  the concentration cell  say which bar the electrons leave in a zinc cell                    (bench 5, under load)
 *   5  the supply bench  type the grams of copper plated by 1.50 A in 20.0 minutes                 (bench 6, electrolysis)
 *
 * The fight keeps every rule a bench stage keeps. A phase prompt states the objective and never the route. A hint rung is one sentence and
 * never the answer; rung 1 names the control. A refusal names a reading the table shows, never the rule. Nothing blocks a correct commit.
 * A miss costs one point of Integrity and three knock the table back, with every reading and hint still kept. The foe is the Clamp itself,
 * in the corner pad of each table (`table/layout.js` `FOE_PAD`): it only observes, and a boss phase never declares a field stage or a
 * prediction.
 *
 * Every figure is `engine/celldata.js` (and the bench planners it feeds); the numbers a phase grades against are the planners', never typed
 * twice. Clearing the last phase files the Case File clue `clue_brinewire_clamp`. The boss pays no XP.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { session } from '../../../session.js';
import {
  cellTable, selectorFixture, plaqueFixture, note, tag, pieceIn, dialValue, voltText, boardFixture, electrodePiece, hideDials
} from '../../table/kits/cell.js';
import { dipFixture, stripPiece, triedIn } from '../../table/kits/cell-dip.js';
import { galvFixture, galvRead } from '../../table/kits/cell-galv.js';
import { ccFixture, ccRead } from '../../table/kits/cell-load.js';
import { supplyFixture, supplyRead } from '../../table/kits/cell-supply.js';
import {
  METALS, FARADAY, cellE0, cellDirection, activityOrder, charge, molesElectrons, faradayMass, fmt
} from '../../engine/celldata.js';
import { dipResult, dipWords } from '../../engine/celldata-q2-activity.js';
import { electronsToward, loopCurrent } from '../../engine/celldata-galvanic.js';
import { concCellRead, concLabel } from '../../engine/celldata-q5.js';

import { attachScenes } from '../../table/kits/cell-attach.js';
import { markFights } from '../../table/near.js';

export const meta = { stageCount: 5 };

export const BUILDS_ON = [
  'unit10/q2-activity', 'unit10/q3-galvanic', 'unit10/q4-potential', 'unit10/q5-load', 'unit10/q6-electrolysis'
];

export const CLUE_ID = 'clue_brinewire_clamp';
const SPEAKER = 'Vess';

/** Every key on these tables says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

/** The Clamp, as every phase's foe: one body, watching the table. On a table it reads no probe, it only observes. */
const CLAMP_FOE = [{ id: 'clamp', label: 'The Clamp' }];

const widget = { type: 'table', label: 'The bench' };

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const run = fixture => ({ run: fixture });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });

const nm = id => METALS[id].name;
const Nm = id => nm(id)[0].toUpperCase() + nm(id).slice(1);
const lowerFirst = s => s.replace(/^[A-Z]/, c => c.toLowerCase());
const list = names => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/* ------------------------------------------------------------------
   THE FIGURES (inputs; every figure shown or graded is the planners')
   ------------------------------------------------------------------ */

// Phase 1: four metals the player has not ranked. The beakers, the strips and the name cards each stand in an order of their own.
// (Tin and lead are not paired: their potentials differ by 12 mV, so a dip would show a partial swap, not a clean coating.)
const P1_METALS = ['sn', 'fe', 'ag', 'ni'];
const P1_CARDS = ['ni', 'ag', 'fe', 'sn'];
const P1_WANT = activityOrder(P1_METALS);

// Phase 2: a new pair, silver on the left and magnesium on the right.
const P2 = { left: 'ag', right: 'mg' };
const P2_ANODE = cellDirection(P2.left, P2.right).anode;

// Phase 3: iron and silver.
const P3 = { a: 'fe', b: 'ag' };
const P3_WANT = cellE0(P3.b, P3.a);
const TOL_V = 0.02 + 1e-9;

// Phase 4: a zinc concentration cell, the dilute beaker on the left.
const P4 = { metal: 'zn', cLeft: 0.010, cRight: 1.0 };

// Phase 5: copper plated from Brinewire's pool by 1.50 A for 20.0 minutes.
const P5 = { metal: 'cu', I: 1.50, minutes: 20.0 };
const TOL_G = 0.012 + 1e-9;
const FARADAY_LINE = '1 mol of electrons carries 96,485 C';
const MOLAR_LINES = ['Molar masses in $\\text{g}/\\text{mol}$:', 'Ni 58.7 · Cu 63.5 · Zn 65.4 · Ag 107.9'];

/** The dips a strip has been given in a rack of `metals`: the dip rack's beaker id for a solution. */
const bid = (metals, id) => `b${metals.indexOf(id)}`;
const seat = (metals, id) => `slot:dip.${bid(metals, id)}`;

/** What a beaker showed for a strip, as a refusal's reading. */
function dipLine(t, metals, stripId, ionId) {
  const res = triedIn({ fixtures: t.fixtures, pieces: t.pieces }, 'dip', bid(metals, ionId), stripId);
  if (!res) return `The ${nm(stripId)} strip has not been dipped in the ${METALS[ionId].ion} solution yet.`;
  return res.coats.length ? `The ${nm(stripId)} strip got a ${dipWords(res)} coating in the ${METALS[ionId].ion} solution.` : `The ${nm(stripId)} strip stayed clean in the ${METALS[ionId].ion} solution.`;
}

/** A typed plating figure that is a known slip answers with a reading the table shows; otherwise null. */
function slipOf(v, cases, want) {
  const near = x => Math.abs(v - x) <= 0.02 * Math.abs(x) + 1e-9;
  for (const [x, msg] of cases) if (near(x)) return { ok: false, msg };
  if (near(want * 1000)) return { ok: false, msg: 'That figure is in milligrams; the field is in grams.' };
  return null;
}

/* ------------------------------------------------------------------
   THE FIVE PHASES
   Each keeps the top-right corner clear for the foe (the last 23.5 units of the table, down to y 23.5).
   ------------------------------------------------------------------ */

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 'p1-rank',
    title: 'Phase 1 · Activity Series',
    prompt: 'Rank iron, nickel, tin, and silver from most ready to lose electrons to least.',
    widget,
    table: (() => {
      const d = dipFixture('dip', { x: 64, y: 32 }, { beakers: P1_METALS.map((ion, i) => ({ id: `b${i}`, ion })) });
      return cellTable({
        pieces: P1_METALS.map((m, i) => stripPiece(`s-${m}`, m, { x: 20 + i * 30, y: 70 }, i === 0 ? {} : { caption: null })),
        fixtures: [d.fixture],
        zones: {
          slots: d.slots,
          rail: { at: { x: 89, y: 94 }, size: { w: 170, h: 12 }, first: 'Gives most readily', last: 'Gives least readily', items: [], start: [], slots: 4 }
        }
      }, { w: 178, h: 108 });
    })(),
    foes: CLAMP_FOE,
    encounter: {
      species: 'the clamp',
      act: 'Commit Order',
      intent: 'The Clamp holds four strips of metal over four beakers and does not know which gives.'
    },
    hints: [
      'Look at the coating marks kept on each beaker after dipping the four strips.',
      'Each beaker remembers every strip dipped in it, so compare which strips got coated in which solutions.',
      'A strip gets coated when it gives electrons to the solution, so rank the metals by how many solutions coated them.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      if (order.length < P1_METALS.length) return { ok: false, notYet: true, msg: `Place all ${P1_METALS.length} strips on the rail first.` };
      if (order.join() === P1_WANT.map(m => `s-${m}`).join()) return { ok: true };
      const E = id => METALS[id.slice(2)].E0;
      const k = order.findIndex((id, i) => i > 0 && E(id) < E(order[i - 1]));
      if (k < 1) return { ok: false, msg: 'Check the order of the strips on the rail.' };
      const a = order[k - 1].slice(2); const b = order[k].slice(2);
      const res = triedIn({ fixtures: t.fixtures, pieces: t.pieces }, 'dip', bid(P1_METALS, a), b);
      if (!res) return { ok: false, msg: `The ${nm(b)} strip has not been dipped in the ${METALS[a].ion} solution yet.` };
      return { ok: false, msg: `${Nm(a)} sits left of ${nm(b)}, but ${lowerFirst(dipLine(t, P1_METALS, b, a))}` };
    },
    get reward() {
      const o = P1_WANT;
      const gave = m => o.slice(o.indexOf(m) + 1);
      const parts = o.slice(0, -1).map(m => `${nm(m)} in ${list(gave(m).map(g => METALS[g].ion))}`);
      return {
        log: 'The four strips fell into an order of their own.',
        title: 'A New Order',
        body: `Coatings formed on ${parts.join('; ')}; ${nm(o[o.length - 1])} stayed clean. More coatings mean a metal gives electrons more readily.`
      };
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 'p2-anode',
    title: 'Phase 2 · The Open Cell',
    choice: { slot: 'ans', options: ['left', 'right'] },
    prompt: 'Which strip is the anode of this magnesium–silver cell?',
    widget,
    table: (() => {
      const g = galvFixture('rig', { x: 44, y: 46 }, { left: P2.left, right: P2.right, link: 'fixed', ammeter: true });
      return cellTable({
        fixtures: [g.fixture],
        pieces: [
          note('left', 'The left strip (Ag)', { x: 132, y: 34 }),
          note('right', 'The right strip (Mg)', { x: 132, y: 52 })
        ],
        zones: { slots: [...g.slots, { id: 'ans', label: 'Answer', at: { x: 132, y: 74 }, size: { w: 46, h: 14 } }] }
      }, { w: 178, h: 100 });
    })(),
    foes: CLAMP_FOE,
    encounter: {
      species: 'the clamp',
      act: 'Commit Anode',
      intent: 'The Clamp clips a magnesium strip and a silver strip into a pair of beakers.'
    },
    hints: [
      'Look at the ammeter pointer and its LEFT/RIGHT label after pressing Run.',
      'Compare which direction the ammeter needle swings with its LEFT/RIGHT label.',
      'The ammeter points toward the beaker receiving electrons, so they left from the other strip.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a strip first.' };
      const want = P2_ANODE === P2.left ? 'left' : 'right';
      if (card.id === want) return { ok: true };
      const r = galvRead(state.table, 'rig');
      if (!r.ran) return { ok: false, msg: 'The cell has not been run yet; press "Run" to read the ammeter.' };
      return { ok: false, msg: `The ammeter pointed ${r.I > 0 ? 'right' : 'left'} and read ${fmt(Math.abs(r.I), 2)} A.` };
    },
    get reward() {
      const to = electronsToward(P2.left, P2.right);
      const toMetal = to === 'left' ? P2.left : P2.right;
      return {
        log: 'Electrons left through magnesium.',
        title: 'Where Electrons Leave',
        body: `Electrons moved toward the ${nm(toMetal)} beaker, so they left through ${nm(P2_ANODE)}. The ${nm(P2_ANODE)} strip is the anode: its atoms give up electrons.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 'p3-volts',
    title: 'Phase 3 · The Potential Board',
    prompt: 'What voltage (in V) does an iron(II)–silver cell give?',
    widget,
    entry: { id: 'e', label: 'Cell voltage', unit: 'V' },
    table: (() => {
      const b = boardFixture('board', { x: 48, y: 31 });
      return cellTable({
        pieces: [electrodePiece('e-ag', 'ag', { x: 112, y: 34 }), electrodePiece('e-fe', 'fe', { x: 112, y: 52 })],
        fixtures: [b.fixture],
        zones: { slots: [b.slot] }
      }, { w: 154, h: 94 });
    })(),
    foes: CLAMP_FOE,
    encounter: {
      species: 'the clamp',
      act: 'Commit Voltage',
      intent: 'The Clamp clamps an iron bar and a silver bar together and calls the pair a cell.'
    },
    hints: [
      'Look at the two readings logged on the board for iron and silver.',
      'Compare the two readings, remembering the cell voltage is the gap between them.',
      'Subtract the lower reading from the higher one.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'e');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field first.' };
      if (Math.abs(v - P3_WANT) <= TOL_V) return { ok: true };
      const lo = METALS[P3.a].E0; const hi = METALS[P3.b].E0;
      const near = x => Math.abs(v - x) <= 0.03;
      if (near(hi + lo)) return { ok: false, msg: `${fmt(hi + lo, 2)} is the two readings added together (${voltText(lo)} and ${voltText(hi)}).` };
      if (near(-P3_WANT)) return { ok: false, msg: 'That is the difference taken the other way round.' };
      if (near(2 * hi - lo)) return { ok: false, msg: `The board read ${voltText(hi)} V for silver; that counts the silver reading twice.` };
      if (near(hi) || near(lo) || near(-lo)) return { ok: false, msg: 'That is just one electrode\'s reading; subtract the lower reading from the higher one.' };
      if (near(2 * P3_WANT)) return { ok: false, msg: 'That is twice the gap between the two readings.' };
      const noted = state.table.fixtures.board.props.noted || [];
      if (!noted.some(n => n.name === 'Fe') || !noted.some(n => n.name === 'Ag')) return { ok: false, msg: 'Measure both iron and silver on the board first.' };
      return { ok: false, msg: `The board read ${voltText(lo)} V for iron and ${voltText(hi)} V for silver, which does not give ${fmt(v, 2)} V.` };
    },
    get reward() {
      return {
        log: 'The cell voltage came from the gap between two readings.',
        title: 'A Gap Again',
        body: `Silver read ${voltText(METALS.ag.E0)} V and iron ${voltText(METALS.fe.E0)} V, so $E^\\circ_{\\text{cell}} = ${voltText(METALS.ag.E0)} - (${voltText(METALS.fe.E0)}) = ${fmt(P3_WANT, 2)}\\text{ V}$. Silver took the electrons and iron gave them.`,
        math: {
          find: 'the voltage of an iron–silver cell',
          steps: [
            { tex: `E^\\circ_{\\text{Ag}} = \\hl{+${voltText(METALS.ag.E0)}\\text{ V}}, \\qquad E^\\circ_{\\text{Fe}} = \\hl{${voltText(METALS.fe.E0)}\\text{ V}}`, say: 'Read each metal\'s potential from the board.' },
            { tex: 'E^\\circ_{\\text{cell}} = \\hl{E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}}}', say: 'The higher reading is the cathode; the lower one is the anode.' },
            { tex: `E^\\circ_{\\text{cell}} = ${voltText(METALS.ag.E0)} - (${voltText(METALS.fe.E0)}) = \\hl{${fmt(P3_WANT, 2)}\\text{ V}}`, say: 'Subtract the lower reading from the higher one.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 'p4-bar',
    title: 'Phase 4 · The Zinc Beakers',
    choice: { slot: 'ans', options: ['left', 'right'] },
    prompt: 'In this zinc cell (0.010 M vs 1.0 M), which electrode do electrons leave?',
    widget,
    table: cellTable({
      fixtures: [
        ccFixture('cc', { x: 49, y: 36 }, { ...P4, names: ['Left', 'Right'], title: 'Zinc cell' })
      ],
      pieces: [
        note('left', 'The left electrode (0.010 M)', { x: 132, y: 34 }),
        note('right', 'The right electrode (1.0 M)', { x: 132, y: 52 })
      ],
      zones: { slots: [{ id: 'ans', label: 'Answer', at: { x: 132, y: 74 }, size: { w: 46, h: 14 } }] }
    }, { w: 180, h: 110 }),
    foes: CLAMP_FOE,
    encounter: {
      species: 'the clamp',
      act: 'Commit Electrode',
      intent: 'The Clamp stands two beakers of zinc salt at different concentrations and joins them with a wire.'
    },
    hints: [
      'Look at the ammeter pointer and the concentration printed under each beaker after pressing Run.',
      'Compare which beaker receives electrons on the ammeter with each beaker\'s concentration.',
      'The ammeter points toward the beaker receiving electrons, so they leave the other electrode.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an electrode first.' };
      const want = concCellRead(P4.metal, P4.cLeft, P4.cRight).leaves;
      if (card.id === want) return { ok: true };
      const r = ccRead({ fixtures: state.table.fixtures }, 'cc');
      if (!r.ran) return { ok: false, msg: 'The cell has not been run yet; press "Run" to read the ammeter.' };
      return { ok: false, msg: `The meter read ${fmt(r.V, 3)} V and the pointer swung toward the ${r.needle > 0 ? 'right' : 'left'} electrode.` };
    },
    get reward() {
      const c = concCellRead(P4.metal, P4.cLeft, P4.cRight);
      return {
        log: 'Electrons left the electrode in the dilute beaker.',
        title: 'The Dilute Side Loses',
        body: `The cell read ${fmt(c.E, 3)} V and electrons left the ${c.leaves} electrode (${concLabel(Math.min(P4.cLeft, P4.cRight))}). The dilute side is the anode, and the cell runs until both concentrations match.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 'p5-plate',
    title: 'Phase 5 · The Plating Run',
    prompt: 'How many grams of copper does the Clamp plate from Brinewire\'s $\\ce{Cu^{2+}}$ pool at 1.50 A for 20.0 minutes?',
    widget,
    entry: { id: 'g', label: 'Copper plated', unit: 'g' },
    table: (() => {
      const s = supplyFixture('sup', { x: 53, y: 38 }, 'plate', { metal: P5.metal, solution: 'Copper(II) sulfate pool', half: 'Cu²⁺ + 2 e⁻ → Cu', currents: [1, 2], times: [30, 60], counter: true });
      return cellTable({
        fixtures: [s.fixture, plaqueFixture('plate', 'Helpful Information', { x: 144, y: 44 }, [FARADAY_LINE, ...MOLAR_LINES], { w: 74 })]
      }, { w: 184, h: 114 });
    })(),
    foes: CLAMP_FOE,
    encounter: {
      species: 'the clamp',
      act: 'Commit Mass',
      intent: 'The Clamp drives 1.50 A through a copper pool: find how much copper it plates.'
    },
    hints: [
      'Look at the half-reaction line on the cell, the Helpful Information plate, and the prompt\'s current and time.',
      'Compare how the plated mass changes with the current and with the time across the runs.',
      'Convert minutes to seconds, find moles of electrons, then use the half-reaction line and copper\'s molar mass.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'g');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field first.' };
      const t = P5.minutes * 60;
      const want = faradayMass(P5.I, t, P5.metal);
      if (Math.abs(v - want) <= TOL_G) return { ok: true };
      const wrongM = id => want * METALS[id].M / METALS[P5.metal].M;
      const hit = slipOf(v, [
        [faradayMass(P5.I, P5.minutes, P5.metal), 'That treats 20.0 minutes as 20.0 s; convert 20.0 minutes to 1200 seconds.'],
        [want * 2, 'You used 1 electron per copper atom, but $\\ce{Cu^{2+} + 2 e- -> Cu}$ takes 2 electrons.'],
        [wrongM('zn'), 'That uses zinc\'s molar mass ($65.4\\text{ g}/\\text{mol}$); this pool holds copper ($63.5\\text{ g}/\\text{mol}$).'],
        [wrongM('ag'), 'That uses silver\'s molar mass ($107.9\\text{ g}/\\text{mol}$); this pool holds copper ($63.5\\text{ g}/\\text{mol}$).'],
        [wrongM('ni'), 'That uses nickel\'s molar mass ($58.7\\text{ g}/\\text{mol}$); this pool holds copper ($63.5\\text{ g}/\\text{mol}$).'],
        [charge(P5.I, t), 'That is the charge in coulombs; convert it to grams of copper.']
      ], want);
      if (hit) return hit;
      if (v < 0) return { ok: false, msg: 'Enter a positive mass in grams.' };
      const r = supplyRead(state.table, 'sup').rows.find(x => x.I === 2 && x.t === 60);
      return { ok: false, msg: r ? `The bench plated ${fmt(r.g * 1000, 1)} mg of copper in a 60 s run at 2.00 A, which does not match ${fmt(v, 2)} g for 20.0 minutes.` : 'Run the bench at 2.00 A to see what a short run plates.' };
    },
    get reward() {
      const t = P5.minutes * 60; const q = charge(P5.I, t); const mol = molesElectrons(q);
      return {
        log: 'The plated copper mass followed the charge, the electrons per atom, and copper\'s molar mass.',
        title: 'The Mass Follows the Charge',
        body: `$${fmt(P5.I, 2)}\\text{ A} \\times ${t}\\text{ s} = ${fmt(q, 0)}\\text{ C}$ ($${fmt(mol, 4)}\\text{ mol }\\ce{e-}$). At $2\\text{ }\\ce{e-}$ per copper atom, that plates $${fmt(mol / 2, 4)}\\text{ mol} \\times 63.5\\text{ g}/\\text{mol} = ${fmt(faradayMass(P5.I, t, 'cu'), 2)}\\text{ g}$ of pure copper.`,
        math: {
          find: `the grams of copper plated by ${fmt(P5.I, 2)} A for ${fmt(P5.minutes, 1)} minutes`,
          steps: [
            { tex: `t = (${fmt(P5.minutes, 1)}\\text{ min})(60\\text{ s/min}) = \\hl{${t}\\text{ s}}`, say: 'Amperes count coulombs each second, so the time must be in seconds.' },
            { tex: `q = I \\times t = (\\hl{${fmt(P5.I, 2)}\\text{ A}})(\\hl{${t}\\text{ s}}) = \\hl{${fmt(q, 0)}\\text{ C}}`, say: 'Current times time is the charge that flowed.' },
            { tex: `\\text{mol } e^- = \\frac{\\hl{${fmt(q, 0)}}}{\\hl{96{,}485}} = \\hl{${fmt(mol, 4)}\\text{ mol}}`, say: 'Divide by the coulombs in one mole of electrons.' },
            { tex: `\\text{mol Cu} = \\frac{${fmt(mol, 4)}}{\\hl{2}} = \\hl{${fmt(mol / 2, 4)}\\text{ mol}}`, say: 'Each copper ion takes 2 electrons, so there are half as many copper atoms.' },
            { tex: `\\text{mass} = (\\hl{${fmt(mol / 2, 4)}\\text{ mol}})(\\hl{63.5\\text{ g/mol}}) = \\hl{${fmt(faradayMass(P5.I, t, 'cu'), 2)}\\text{ g}}`, say: 'Turn moles into grams with copper\'s molar mass.' }
          ]
        }
      };
    }
  }
];

/** Every stage gets its mechanism view (3D at 3D On, flat otherwise); predict stages get a lead-in. */
attachScenes(STAGES, {
  demos: {}, foe: true,
  own: {
    0: { rect: { x: 152, y: 56, w: 46, h: 52 } },
    1: { rect: { x: 132, y: 66, w: 84, h: 48 } },
    2: { rect: { x: 76, y: 77, w: 144, h: 30 } },
    3: { rect: { x: 89, y: 90, w: 172, h: 36 } },
    4: { rect: { x: 92, y: 94, w: 178, h: 36 } }
  }
});

/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */

export const DEBRIEF = {
  speaker: SPEAKER,
  clueAwarded: CLUE_ID,
  sections: [
    {
      heading: 'What You Found',
      body: 'The Clamp lets go of its strips and stands still. In its last cell is an electrode of marsh copper, with a coating on it that nobody on the Fifth\'s crew had weighed.'
    },
    {
      heading: 'Why It Is Worth It',
      body: 'Every phase tested a piece of electrochemistry the Clamp ignored: which metal loses electrons, where they leave, the cell voltage, which side is dilute, and how much metal plates.'
    },
    {
      heading: 'Next',
      body: 'The last cell goes into the Case File: proof that the Fifth Guild is using stolen grid power to plate pure copper from the marsh pools.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const dip = (strip, ion) => put(`s-${strip}`, seat(P1_METALS, ion));
const dipAll = P1_METALS.flatMap(ion => P1_METALS.filter(m => m !== ion).map(m => dip(m, ion)));

export const SOLUTIONS = [
  [...dipAll, ...P1_WANT.map((m, i) => put(`s-${m}`, `rail:${i}`))],
  [run('rig'), put(P2_ANODE === P2.left ? 'left' : 'right', 'slot:ans')],
  [put('e-ag', 'slot:board.seat'), put('e-fe', 'slot:board.seat'), typed('e', fmt(P3_WANT, 2))],
  [run('cc'), put(concCellRead(P4.metal, P4.cLeft, P4.cRight).leaves, 'slot:ans')],
  [dial('sup', 'cur', 2), dial('sup', 'time', 2), run('sup'), typed('g', fmt(faradayMass(P5.I, P5.minutes * 60, P5.metal), 2))]
];

/** A plausible wrong answer per phase. Each must be refused, and must say why. */
export const MISSES = [
  [dip('fe', 'ni'), ...['ni', 'fe', 'sn', 'ag'].map((m, i) => put(`s-${m}`, `rail:${i}`))],
  [run('rig'), put(P2_ANODE === P2.left ? 'right' : 'left', 'slot:ans')],
  [typed('e', '-1.24')],
  [run('cc'), put(concCellRead(P4.metal, P4.cLeft, P4.cRight).leaves === 'left' ? 'right' : 'left', 'slot:ans')],
  [typed('g', '0.0102')]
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
export const CHECKS = { P1_METALS, P1_CARDS, P1_WANT, P2, P2_ANODE, P3, P3_WANT, P4, P5, TOL_V, TOL_G, loopCurrent, FARADAY };

STAGES.forEach(s => { s.noTour = true; });
markFights(STAGES);
