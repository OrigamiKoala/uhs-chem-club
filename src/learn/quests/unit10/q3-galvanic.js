/**
 * Unit 10 · Bench 3 — Galvanic Cells (q3-galvanic)
 *
 * Brinewire's open-cell bench, on the cell kit (`table/kits/cell.js`; the cell, its plot, its balance and its loose parts are in
 * `cell-galv.js`, the numbers in `engine/celldata-galvanic.js`). Two beakers, two metals, a wire and an ammeter; what stands between the
 * beakers is the player's choice. Eight stages and TWO clicks: that a wire between the beakers is enough (it stops almost at once), and
 * that electrons swim through the bridge (they stay in the wire; ions carry the charge through the bridge).
 *
 *   1  PREDICT: a zinc–copper cell joined by a wire alone; what does the ammeter show?
 *   2  TEST: make the current last the whole run; a salt tube, a glass rod and a second wire to try        -> salt bridge
 *   3  which beaker do the electrons move toward, in three cells with new metals on new sides
 *   4  mark the strip where atoms leave and the strip where atoms join, from the counted windows          -> anode, cathode, galvanic cell
 *   5  which way the negative ions in the bridge move, from the beakers' counts and the bridge window
 *   6  weigh the strips before and after the run and say which gained mass
 *   7  write the zinc–copper cell in shorthand (beyond the exam)                                           -> cell notation
 *   8  the anode of a sealed cell, from the ammeter and the balance
 *
 * THE WRONG MODEL IS ON THE TABLE. With a wire alone the plot of the current falls to zero in three seconds; with the salt tube it holds
 * for the whole run. A glass rod fills the same gap and carries no ions, and a second wire is a second path for electrons only: neither
 * helps.
 *
 * Every figure is `engine/celldata.js` and `engine/celldata-galvanic.js`. The cell shows counted ions, never a verdict, and no electrode is
 * labelled with a plus or minus (the CED excludes it). This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  cellTable, selectorFixture, plaqueFixture, note, tag, chip, pieceIn, dialValue, hideDials
} from '../../table/kits/cell.js';
import { galvFixture, plotFixture, balanceFixture, toolPiece, stripPiece, galvRead, weighed } from '../../table/kits/cell-galv.js';
import { METALS, cellDirection, fmt } from '../../engine/celldata.js';
import {
  electronsToward, windowCounts, sides, START_IONS, START_ATOMS, stripChange, stripMass, WEIGH_RUN_SECONDS, notationChips, notationText
} from '../../engine/celldata-galvanic.js';

import { attachScenes } from '../../table/kits/cell-attach.js';
import { attachCloseUps } from '../../table/kits/cell-close.js';
import { faceFixture } from '../../table/kits/cell-face.js';
import { pairFixture } from '../../table/kits/cell-pair.js';
import { chargeFixture } from '../../table/kits/cell-charge.js';
import { ladderFixture } from '../../table/kits/cell-ladder.js';
import { mno4Fixture } from '../../table/kits/cell-mno4.js';
const ORIGIN = { x: 0, y: 0 };

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bsalt bridge\b/i, introducedAt: 2 },
  { term: /\banode\b/i, introducedAt: 4 },
  { term: /\bcathode\b/i, introducedAt: 4 },
  { term: /\bgalvanic cells?\b/i, introducedAt: 4 },
  { term: /\bcell notation\b/i, introducedAt: 7 }
];

/** Built quests whose words this bench uses: q1-halves introduces oxidation and reduction. */
export const BUILDS_ON = ['unit10/q1-halves'];

export function toolNoteFor() { return null; }

const SPEAKER = 'Vess';
const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit10/q3-galvanic';
const GUESS = {
  steady: 'A steady current',
  brief: 'A brief current that dies',
  none: 'No current at all',
  thick: 'A current that grows stronger'
};

/* ---------------------------------------------------------------- what each stage puts on the table (inputs; every figure shown is the planner's) */

/** Stage 3's three cells: [id, left metal, right metal, name]. The electrons' side differs from cell to cell. */
const S3_CELLS = [['ra', 'fe', 'cu', 'Cell A'], ['rb', 'cu', 'mg', 'Cell B'], ['rc', 'ag', 'zn', 'Cell C']];
/** Stage 4 and 7: zinc on the left, copper on the right. Stage 5: copper on the left, zinc on the right (the anode changes sides). */
const S4 = { left: 'zn', right: 'cu' };
const S5 = { left: 'cu', right: 'zn' };
const S6 = { left: 'fe', right: 'cu', m0: { fe: 6, cu: 7 } };
const S8 = { left: 'ni', right: 'zn', m0: 6 };

const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });
const run = fixture => ({ run: fixture });

const ion = id => METALS[id].ion;
const sideName = (l, r, id) => (id === l ? 'left' : 'right');

/* ---------------------------------------------------------------- stages */

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'A Wire Between Beakers',
    choice: { slot: 'guess', options: ['steady', 'brief', 'none', 'thick'] },
    // A PREDICT STAGE: no cell is on the table. The guess is made here and comes back with the test.
    predict: true,
    prompt: 'When zinc and copper strips in their own solutions are joined only by a wire, what happens to the current?',
    widget,
    table: cellTable({
      pieces: [
        note('steady', GUESS.steady, { x: 26, y: 10 }),
        note('brief', GUESS.brief, { x: 76, y: 10 }),
        note('none', GUESS.none, { x: 26, y: 29 }),
        note('thick', GUESS.thick, { x: 76, y: 29 })
      ],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 132, y: 20 }, size: { w: 46, h: 16 } }] }
    }, { w: 160, h: 106 }),
    hints: [
      'Look at the two beakers and the wire connecting them.',
      'Think about what happens to the electric charge in each beaker as electrons move through the wire.',
      'Consider whether current can keep flowing if charge builds up in the beakers.'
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
      body: 'Next, test different connectors between the two beakers to see what keeps current flowing.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-link',
    title: 'Keep It Running',
    get prompt() { return guessLine('Which piece between the beakers keeps the current flowing?', recall(QUEST_KEY)); },
    widget,
    table: (() => {
      const g = galvFixture('rig', { x: 44, y: 44 }, { left: 'zn', right: 'cu', link: 'seat', wire2: true, plot: true });
      const p = plotFixture('plot', { x: 132, y: 34 }, { rig: 'rig', yMax: 0.6, yTick: 0.2 });
      return cellTable({
        pieces: [toolPiece('tube', 'tube', { x: 18, y: 97 }), toolPiece('rod', 'rod', { x: 46, y: 97 }), toolPiece('wire', 'wire', { x: 74, y: 97 })],
        fixtures: [g.fixture, p],
        zones: { slots: g.slots }
      }, { w: 178, h: 108 });
    })(),
    hints: [
      'Look at the current plot after testing each connector between the beakers.',
      'Compare the current plot for each piece and check which one stays above zero.',
      'Test one piece at a time; only a path that carries ions between beakers keeps the circuit going.'
    ],
    check(state) {
      const r = galvRead(state.table, 'rig');
      if (!r.ran) return { ok: false, notYet: true, msg: 'Press "Run" to test the cell first.' };
      const end = r.trace[r.trace.length - 1];
      if (end && end.I > 1e-9) return { ok: true };
      const last = r.past[r.past.length - 1];
      const with_ = last.link === 'rod' ? ' with the glass rod between the beakers' : last.w2 ? ' with the second wire in place' : '';
      return { ok: false, msg: `The current dropped to zero at ${r.stop} s${with_}, ending at ${fmt(end ? end.I : 0, 2)} A.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const verdict = g === 'brief' ? 'As you predicted, the' : g ? 'Without a bridge, the' : 'The';
      return {
        log: 'Only the tube of salt solution kept the current going.',
        title: 'Salt Bridge',
        body: `${verdict} current died quickly until you added the salt tube. Its ions flow into the beakers to balance charge and complete the circuit: that is a salt bridge.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-direction',
    title: 'Which Way the Electrons Go',
    prompt: 'Which beaker do electrons move toward in each cell?',
    widget,
    table: (() => {
      const rigs = S3_CELLS.map(([id, l, r, name], i) => galvFixture(id, { x: 31 + i * 61, y: 48 }, { left: l, right: r, compact: true, says: true, title: name }));
      return cellTable({ fixtures: rigs.map(g => g.fixture) }, { w: 266, h: 146 });
    })(),
    hints: [
      'Look at the ammeter needle and its LEFT/RIGHT label on each of the three cells.',
      'Look at which way each ammeter pointer swings and which metal stands in each beaker.',
      'Check the ammeter label to see which way the pointer points when electrons flow left or right.'
    ],
    check(state) {
      const t = state.table;
      const vals = S3_CELLS.map(([id]) => dialValue(t, id, 'says'));
      if (vals.some(v => v === 3)) return { ok: false, notYet: true, msg: 'Set the dial on every cell first.' };
      for (const [id, l, r, name] of S3_CELLS) {
        const want = electronsToward(l, r) === 'left' ? 1 : 2;
        if (dialValue(t, id, 'says') === want) continue;
        const read = galvRead(t, id);
        if (!read.ran) return { ok: false, msg: `Press Run on ${name} first.` };
        return { ok: false, msg: `${name}'s needle swung to the ${read.I > 0 ? 'right' : 'left'}.` };
      }
      return { ok: true };
    },
    get reward() {
      const to = S3_CELLS.map(([, l, r]) => METALS[electronsToward(l, r) === 'left' ? l : r].name);
      return {
        log: 'The electrons went to the same metal whichever side it stood on.',
        title: 'The Metals Decide',
        body: `Electrons moved toward ${to.join(', ')}. The metals decide which way electrons flow, not which side of the table they sit on.`
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-roles',
    title: 'Atoms Leave, Atoms Join',
    briefing: { speaker: SPEAKER, body: 'Each metal strip in a cell is an electrode. Oxidation happens at the anode (atoms leave as ions), and reduction happens at the cathode (ions join as atoms).' },
    prompt: 'Which strip is the anode and which is the cathode?',
    widget,
    table: (() => {
      const g = galvFixture('rig', { x: 44, y: 50 }, { ...S4, link: 'fixed', ammeter: false, windows: 'metal' });
      return cellTable({
        fixtures: [g.fixture],
        zones: { slots: g.slots }
      }, { w: 188, h: 102 });
    })(),
    hints: [
      'Look at the ion and strip-atom counts under each beaker before and after pressing Run.',
      'Compare each beaker\'s counts after the run with the counts it began with.',
      'At the anode, atoms lose electrons and enter the solution as ions; at the cathode, ions gain electrons and join the strip.'
    ],
    check(state) {
      const t = state.table;
      const a = Math.round(t.fixtures.scene.dials.m0.value); const b = Math.round(t.fixtures.scene.dials.m1.value);
      if (!a || !b) return { ok: false, notYet: true, msg: 'Choose anode or cathode for each strip.' };
      const roles = sides(S4.left, S4.right);
      const want = { left: roles.left === 'anode' ? 1 : 2, right: roles.right === 'anode' ? 1 : 2 };
      if (a === want.left && b === want.right) return { ok: true };
      const r = galvRead(t, 'rig');
      if (!r.ran) return { ok: false, msg: 'Press Run first.' };
      const c = windowCounts(S4.left, S4.right, { ran: true });
      const bad = a !== want.left ? 'left' : 'right';
      const m = METALS[bad === 'left' ? S4.left : S4.right];
      return { ok: false, msg: `After the run, the ${bad} beaker had ${c[bad].metal} ${m.ion} ions (started at ${START_IONS}) and its strip had ${c[bad].atoms} atoms (started at ${START_ATOMS}).` };
    },
    get reward() {
      const d = cellDirection(S4.left, S4.right);
      const A = METALS[d.anode]; const C = METALS[d.cathode];
      return {
        log: 'Atoms left one strip as ions and ions joined the other as atoms.',
        title: 'Anode and Cathode',
        body: `${A.name[0].toUpperCase()}${A.name.slice(1)} atoms left as ${A.ion} ions at the anode, while ${C.ion} ions plated as atoms at the cathode. A cell that runs on its own like this is a galvanic cell.`,
        model: {
          type: 'atoms',
          items: [
            { p: 29, n: 34, charge: 2, label: 'Cu²⁺' },
            { p: 29, n: 34, label: 'Cu' }
          ],
          caption: 'Left: a copper(II) ion. Right: the same ion after taking two electrons at the cathode, now a copper atom.'
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-ions',
    title: 'What the Bridge Carries',
    prompt: 'Toward which beaker do the negative ions in the salt bridge move?',
    widget,
    table: (() => {
      const g = galvFixture('rig', { x: 44, y: 53 }, { ...S5, link: 'fixed', ammeter: false, windows: 'full', bridgeWindow: true });
      return cellTable({
        fixtures: [
          g.fixture,
          hideDials(selectorFixture('pick', 'Negative ions move', { x: 138, y: 15 }, { options: ['Toward the anode beaker', 'Toward the cathode beaker', ' '], start: 3, w: 94, list: true }))
        ],
        zones: { slots: g.slots }
      }, { w: 188, h: 108 });
    })(),
    hints: [
      'Look at the ion counts in each beaker and the moving ions inside the salt bridge.',
      'Watch the ion counts in each beaker and which way the bridge ions drift during the run.',
      'Check which beaker gains positive ions from its strip: negative ions move there to keep charge balanced.'
    ],
    check(state) {
      const v = dialValue(state.table, 'pick');
      if (v === 3) return { ok: false, notYet: true, msg: 'Tap a beaker on the Model first.' };
      if (v === 1) return { ok: true };
      const r = galvRead(state.table, 'rig');
      if (!r.ran) return { ok: false, msg: 'Press Run first.' };
      const c = windowCounts(S5.left, S5.right, { ran: true });
      const d = cellDirection(S5.left, S5.right);
      const side = sideName(S5.left, S5.right, d.anode);
      return { ok: false, msg: `The ${ion(d.anode)} count rose from ${START_IONS} to ${c[side].metal} in the ${side} beaker (the anode).` };
    },
    get reward() {
      const d = cellDirection(S5.left, S5.right);
      const c = windowCounts(S5.left, S5.right, { ran: true });
      const aSide = sideName(S5.left, S5.right, d.anode); const cSide = aSide === 'left' ? 'right' : 'left';
      return {
        log: 'Negative ions moved toward the beaker that was gaining positive ions.',
        title: 'Ions Close the Circuit',
        body: `${ion(d.anode)} rose to ${c[aSide].metal} at the anode and ${ion(d.cathode)} fell to ${c[cSide].metal} at the cathode. Negative ions from the salt bridge moved to the anode to keep charge balanced.`
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-weigh',
    title: 'Weighing the Strips',
    prompt: 'Which strip gains mass while the cell runs?',
    widget,
    table: (() => {
      const g = galvFixture('rig', { x: 44, y: 45 }, { left: S6.left, right: S6.right, link: 'fixed', ammeter: false, strips: true, minutes: true });
      const bal = balanceFixture('bal', { x: 111, y: 45 });
      return cellTable({
        pieces: [
          stripPiece(S6.left, S6.left, { x: 34, y: 100 }, { m0: S6.m0[S6.left] }),
          stripPiece(S6.right, S6.right, { x: 94, y: 100 }, { m0: S6.m0[S6.right] })
        ],
        fixtures: [g.fixture, bal.fixture],
        zones: { slots: [...g.slots, bal.slot] }
      }, { w: 206, h: 116 });
    })(),
    hints: [
      'Look at each strip\'s mass on the balance list before and after running the cell.',
      'Compare each strip\'s two readings on the list under the balance.',
      'Atoms leave the anode and plate onto the cathode, so check which strip got heavier.'
    ],
    check(state) {
      const t = state.table;
      const v = Math.round(t.fixtures.scene.dials.p.value);
      if (!v) return { ok: false, notYet: true, msg: 'Tap the strip on the Model that gained mass first.' };
      if (v === 2) {
        if (!galvRead(t, 'rig').ran) return { ok: false, notYet: true, msg: 'Run the cell and weigh a strip first.' };
        return { ok: true };
      }
      const name = `${METALS[S6.left].symbol} strip`;
      const w = weighed(t, 'bal', name);
      if (!w) return { ok: false, msg: `The ${name} has not been weighed yet.` };
      if (w.count < 2) return { ok: false, msg: `You weighed the ${name} once (${w.first.toFixed(2)} g); weigh it again after running the cell.` };
      return { ok: false, msg: `The ${name} read ${w.first.toFixed(2)} g and then ${w.last.toFixed(2)} g.` };
    },
    get reward() {
      const dl = stripChange(S6.left, S6.right, S6.left, WEIGH_RUN_SECONDS);
      const dr = stripChange(S6.left, S6.right, S6.right, WEIGH_RUN_SECONDS);
      return {
        log: 'The anode lost mass and the cathode gained mass.',
        title: 'Mass Follows the Atoms',
        body: `The ${METALS[S6.right].symbol} strip gained ${fmt(dr, 2)} g while the ${METALS[S6.left].symbol} strip lost ${fmt(-dl, 2)} g (copper atoms are heavier than iron atoms). Atoms leave the anode and plate onto the cathode, so the cathode gains mass.`,
        math: (() => {
          const L = METALS[S6.left]; const R = METALS[S6.right];
          const mol = 1 / R.n; // moles of atoms moved by one mole of electrons
          return {
            find: `how much mass each strip changes for every 1 mol of electrons that flows`,
            steps: [
              { tex: `\\text{atoms moved} = \\frac{1\\text{ mol } \\ce{e-}}{${R.n}\\text{ electrons per atom}} = \\hl{${fmt(mol, 1)}\\text{ mol}}`, say: `Each atom moves ${R.n} electrons, so 1 mole of electrons moves half a mole of atoms off one strip and onto the other.` },
              { tex: `\\text{gained by ${R.symbol}} = (${fmt(mol, 1)}\\text{ mol})(${fmt(R.M, 1)}\\text{ g/mol}) = \\hl{${fmt(mol * R.M, 1)}\\text{ g}}`, say: `Multiply the moles of ${R.name} atoms plated by the mass of one mole.` },
              { tex: `\\text{lost by ${L.symbol}} = (${fmt(mol, 1)}\\text{ mol})(${fmt(L.M, 1)}\\text{ g/mol}) = \\hl{${fmt(mol * L.M, 1)}\\text{ g}}`, say: `The same number of ${L.name} atoms dissolves, at their own mass per mole.` }
            ]
          };
        })()
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-notation',
    title: 'Shorthand',
    briefing: { speaker: SPEAKER, body: 'Cell notation writes a cell from anode (left) to cathode (right). Use one bar (|) between a solid and its ions, and two bars (||) for the salt bridge.' },
    prompt: 'How is the zinc–copper cell written in cell notation?',
    widget,
    table: (() => {
      const chips = notationChips('zn', 'cu');
      const order = [4, 0, 6, 2, 5, 1, 3];
      const at = Array.from({ length: 7 }, (_, i) => [15 + i * 20, 36]);
      return cellTable({
        pieces: order.map((k, i) => chip(`k${k}`, chips[k], { x: at[i][0], y: at[i][1] })),
        fixtures: [plaqueFixture('plate', 'The zinc–copper cell', { x: 75, y: 13 }, ['Zinc strip in $\\ce{Zn^{2+}}$ solution, copper strip in $\\ce{Cu^{2+}}$ solution.', 'Read it from anode to cathode.'], { w: 144 })],
        zones: { rail: { at: { x: 75, y: 86 }, size: { w: 144, h: 12 }, first: 'Left end', last: 'Right end', items: [], start: [], slots: 7 } }
      }, { w: 150, h: 98 });
    })(),
    hints: [
      'Look at the cell plaque and the Left end / Right end labels on the rail.',
      'Identify which half-cell is the anode and which is the cathode, then order from anode to cathode.',
      'Put the anode solid | ions on the left, || in the middle, and the cathode ions | solid on the right.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      const want = notationChips('zn', 'cu');
      if (order.length < want.length) return { ok: false, notYet: true, msg: `Place all ${want.length} symbols on the rail first.` };
      const got = order.map(id => t.pieces[id].label);
      if (got.join('\u0000') === want.join('\u0000')) return { ok: true };
      const k = got.findIndex((g, i) => g !== want[i]);
      return { ok: false, msg: `Your rail reads ${got.join(' ')}, and slot ${k + 1} does not match the cell.` };
    },
    get reward() {
      return {
        log: 'The cell was written in cell notation.',
        title: 'Cell Notation',
        body: `${notationText('zn', 'cu')} is cell notation: anode half on the left, cathode half on the right, and a double bar (||) for the salt bridge.`
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-sealed',
    title: 'The Sealed Cell',
    choice: { slot: 'ans', options: ['ansA', 'ansB'] },
    prompt: 'Which strip in the sealed cell is the anode?',
    widget,
    table: (() => {
      const g = galvFixture('rig', { x: 44, y: 50 }, { left: S8.left, right: S8.right, link: 'fixed', ammeter: true, strips: true, sealed: true, minutes: true });
      const bal = balanceFixture('bal', { x: 110, y: 46 });
      return cellTable({
        pieces: [
          stripPiece('sa', S8.left, { x: 110, y: 98 }, { label: 'Strip A', sealed: true, m0: S8.m0 }),
          stripPiece('sb', S8.right, { x: 156, y: 98 }, { label: 'Strip B', sealed: true, m0: S8.m0 }),
          note('ansA', 'Strip A is the anode', { x: 162, y: 20 }),
          note('ansB', 'Strip B is the anode', { x: 162, y: 42 })
        ],
        fixtures: [g.fixture, bal.fixture],
        zones: { slots: [...g.slots, bal.slot, { id: 'ans', label: 'Answer', at: { x: 162, y: 68 }, size: { w: 46, h: 16 }, single: true }] }
      }, { w: 188, h: 110 });
    })(),
    hints: [
      'Look at the ammeter needle after running the cell (or check each strip\'s mass on the balance).',
      'Compare which way the ammeter pointer swings with how each strip\'s mass changed.',
      'The ammeter shows which beaker receives the electrons, and the balance shows which strip lost atoms.'
    ],
    check(state) {
      const t = state.table;
      const card = pieceIn(t, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer first.' };
      const anode = cellDirection(S8.left, S8.right).anode === S8.left ? 'ansA' : 'ansB';
      if (card.id === anode) return { ok: true };
      const r = galvRead(t, 'rig');
      if (!r.ran) return { ok: false, msg: 'Press Run first.' };
      const wa = weighed(t, 'bal', 'Strip A'); const wb = weighed(t, 'bal', 'Strip B');
      const tail = (n, w) => (w && w.count > 1 ? ` Strip ${n} read ${w.first.toFixed(2)} g and then ${w.last.toFixed(2)} g.` : '');
      return { ok: false, msg: `The meter pointer swung to the ${r.I > 0 ? 'right' : 'left'}.${tail('A', wa)}${tail('B', wb)}` };
    },
    get reward() {
      const d = cellDirection(S8.left, S8.right);
      const to = electronsToward(S8.left, S8.right);
      const anodeLetter = d.anode === S8.left ? 'A' : 'B';
      return {
        log: 'Electrons left through the anode.',
        title: 'Sealed Cell',
        body: `Electrons flowed toward the ${to} beaker, so they left through Strip ${anodeLetter} (the anode). Strip A was ${METALS[S8.left].name} and Strip B was ${METALS[S8.right].name}.`
      };
    }
  }
];

/** Every stage gets its mechanism view (3D at 3D On, flat otherwise); predict stages get a lead-in. */
attachScenes(STAGES, {
  skip: [1, 7], demos: { 0: 'unwired', 6: 'running' },
  own: {
    0: { rect: { x: 80, y: 72, w: 154, h: 60 } },
    2: { rect: { x: 93, y: 121, w: 180, h: 44 } },
    3: { rect: { x: 138, y: 26, w: 94, h: 46 }, sitesKey: 'marks2', dials: { m0: { min: 0, max: 2, step: 1, value: 0, label: 'Left strip' }, m1: { min: 0, max: 2, step: 1, value: 0, label: 'Right strip' } } },
    // the bridge question: the beaker the negative ions move toward, named by its role
    4: {
      rect: { x: 138, y: 48, w: 94, h: 34 },
      sitesKey: 'sides',
      extra: {
        pickMap: [sides(S5.left, S5.right).left === 'anode' ? 1 : 2, sides(S5.left, S5.right).left === 'anode' ? 2 : 1],
        siteLabels: [sides(S5.left, S5.right).left === 'anode' ? 'Anode' : 'Cathode', sides(S5.left, S5.right).right === 'anode' ? 'Anode' : 'Cathode']
      }
    },
    5: { rect: { x: 170, y: 28, w: 66, h: 48 }, sitesKey: 'sides', dials: { p: { min: 0, max: 2, step: 1, value: 0, label: 'Gained mass' } }, extra: { targetDial: 'p', pickMap: [1, 2], siteLabels: [`${METALS[S6.left].symbol} strip`, `${METALS[S6.right].symbol} strip`] } },
    6: { rect: { x: 75, y: 60, w: 144, h: 30 } }
  }
});

export const DEBRIEF = {
  title: 'Galvanic Cells',
  body: 'A galvanic cell needs a wire for electrons and a salt bridge for ions. Atoms dissolve at the anode, electrons flow through the wire to the cathode, and bridge ions keep each beaker balanced.'
};

const seat = (id, to) => put(id, to);
const S6_FLOW = [seat('fe', 'slot:bal.pan'), seat('fe', 'slot:rig.L'), seat('cu', 'slot:bal.pan'), seat('cu', 'slot:rig.R'), run('rig'), seat('fe', 'slot:bal.pan'), seat('cu', 'slot:bal.pan')];
const S8_FLOW = [seat('sa', 'slot:bal.pan'), seat('sb', 'slot:bal.pan'), seat('sa', 'slot:rig.L'), seat('sb', 'slot:rig.R'), run('rig'), seat('sa', 'slot:bal.pan'), seat('sb', 'slot:bal.pan')];
const NOTE = notationChips('zn', 'cu');
/** Ids of the chips in the order the notation reads: the chips at index 1 and 5 are both "|". */
const railIds = want => want.map((label, i) => `k${i}`).map((id, i) => id);

export const SOLUTIONS = [
  [put('steady', 'slot:guess')],
  [put('tube', 'slot:rig.link'), run('rig')],
  [...S3_CELLS.flatMap(([id, l, r]) => [run(id), dial(id, 'says', electronsToward(l, r) === 'left' ? 1 : 2)])],
  (() => { const r = sides(S4.left, S4.right); return [run('rig'), dial('scene', 'm0', r.left === 'anode' ? 1 : 2), dial('scene', 'm1', r.right === 'anode' ? 1 : 2)]; })(),
  [run('rig'), dial('pick', 'value', 1)],
  [...S6_FLOW, dial('scene', 'p', 2)],
  railIds(NOTE).map((id, i) => put(id, `rail:${i}`)),
  [...S8_FLOW, put('ansB', 'slot:ans')]
];

export const MISSES = [
  [],
  [run('rig')],
  [run('ra'), run('rb'), run('rc'), dial('ra', 'says', 2), dial('rb', 'says', 2), dial('rc', 'says', 1)],
  (() => { const r = sides(S4.left, S4.right); return [run('rig'), dial('scene', 'm0', r.left === 'anode' ? 2 : 1), dial('scene', 'm1', r.right === 'anode' ? 2 : 1)]; })(),
  [run('rig'), dial('pick', 'value', 2)],
  [...S6_FLOW, dial('scene', 'p', 1)],
  [6, 1, 4, 3, 2, 5, 0].map((k, i) => put(`k${k}`, `rail:${i}`)),
  [...S8_FLOW, put('ansA', 'slot:ans')]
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

export const CHECKS = { S3_CELLS, S4, S5, S6, S8, GUESS, stripMass };

/* The why-pass (`docs/teaching-pass/brinewire-why-audit.md`): the particle-scale cause of each stage, played beside the bench. */
attachCloseUps(STAGES, {
  1: () => chargeFixture('close', { x: 132, y: 85 }, { of: 'rig', w: 84, h: 34 }),
  2: () => ladderFixture('close', { x: 226, y: 71 }, { of: ['ra', 'rb', 'rc'], w: 74, h: 136 }),
  3: () => pairFixture('close', { x: 138, y: 74 }, { of: 'rig', w: 94, h: 44, count: true }),
  4: () => chargeFixture('close', { x: 138, y: 85 }, { of: 'rig', w: 94, h: 34 }),
  5: () => pairFixture('close', { x: 170, y: 82 }, { of: 'rig', w: 66, h: 52, count: true, mass: true })
});
