/**
 * Unit 10 · Bench 3 — Activity Series & Galvanic Cells (q3-galvanic)
 *
 * Consolidated bench connecting metal displacement (activity series) directly to galvanic cells:
 *
 *   1  3D dip beakers: dip Zn, Cu, Ag bars directly into 3D solutions, tap the beaker directly   -> displacement
 *   2  3D dip beakers + fixed rail: rank Zn, Fe, Pb, Cu from most to least ready to lose e⁻      -> activity series
 *   3  PREDICT: zinc gets coated in copper(II) solution; what happens with copper in zinc?
 *   4  TEST: dip copper into 3D zinc solution (one-way displacement confirmed)
 *   5  galvanic cell: wire alone dies quickly; test connectors to keep current flowing            -> salt bridge
 *   6  anode & cathode: identify which strip loses atoms (oxidation) and which gains (reduction) -> anode, cathode, galvanic cell
 *   7  salt bridge ion flow: which way negative ions move when anode & cathode swap sides
 *   8  cell notation: write Zn | Zn²⁺ || Cu²⁺ | Cu on the fixed rail                             -> cell notation
 *
 * Every figure is computed by `engine/celldata.js`, `engine/celldata-q2-activity.js`, and `engine/celldata-galvanic.js`.
 * This quest pays no XP, writes no Submission, and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  cellTable, plaqueFixture, note, chip, pieceIn, dialValue
} from '../../table/kits/cell.js';
import { dipFixture, stripPiece, triedIn } from '../../table/kits/cell-dip.js';
import { galvFixture, plotFixture, galvRead } from '../../table/kits/cell-galv.js';
import { METALS, cellDirection, activityOrder, fmt } from '../../engine/celldata.js';
import { dipWords, coated } from '../../engine/celldata-q2-activity.js';
import {
  windowCounts, sides, START_IONS, START_ATOMS, notationChips, notationText
} from '../../engine/celldata-galvanic.js';

import { attachScenes } from '../../table/kits/cell-attach.js';
import { attachCloseUps } from '../../table/kits/cell-close.js';
import { faceFixture } from '../../table/kits/cell-face.js';
import { pairFixture } from '../../table/kits/cell-pair.js';
import { chargeFixture } from '../../table/kits/cell-charge.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bdisplacement\b/i, introducedAt: 1 },
  { term: /\bactivity series\b/i, introducedAt: 2 },
  { term: /\bsalt bridges?\b/i, introducedAt: 5 },
  { term: /\banodes?\b/i, introducedAt: 6 },
  { term: /\bcathodes?\b/i, introducedAt: 6 },
  { term: /\bgalvanic cells?\b/i, introducedAt: 6 },
  { term: /\bcell notation\b/i, introducedAt: 8 }
];

/** Built quests whose words this bench uses: oxidation and reduction from Bench 1. */
export const BUILDS_ON = ['unit10/q1-halves'];

export function toolNoteFor() { return null; }

const SPEAKER = 'Vess';
const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit10/q3-galvanic';

const S1_METALS = ['zn', 'cu', 'ag'];
const S1_ANSWER = S1_METALS.find(ion => S1_METALS.filter(m => m !== ion).every(m => coated(m, ion)));
const S2_METALS = ['cu', 'zn', 'pb', 'fe'];
const S2_WANT = activityOrder(S2_METALS);
const S4_METALS = ['zn', 'cu'];
const S6 = { left: 'zn', right: 'cu' };
const S7 = { left: 'cu', right: 'zn' };

const GUESS = {
  coat: 'Copper gets coated with solid zinc',
  none: 'Nothing happens (no coating forms)',
  dissolve: 'Copper dissolves completely',
  both: 'Both metals dissolve into solution'
};

const S6_OPTS = {
  znAnode: 'Zinc is the anode; copper is the cathode',
  cuAnode: 'Copper is the anode; zinc is the cathode',
  bothAnode: 'Both strips are anodes',
  neither: 'Neither strip changes'
};

const S7_OPTS = {
  anode: 'Toward the anode beaker',
  cathode: 'Toward the cathode beaker',
  stay: 'They do not move',
  wire: 'Through the wire with the electrons'
};

const nm = id => METALS[id].name;
const Nm = id => nm(id)[0].toUpperCase() + nm(id).slice(1);
const solutionOf = id => `${METALS[id].ion} solution`;
const bid = (metals, id) => `b${metals.indexOf(id)}`;
const seatOf = (metals, id) => `slot:dip.${bid(metals, id)}`;
const ion = id => METALS[id].ion;
const sideName = (l, r, id) => (id === l ? 'left' : 'right');

const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });
const run = fixture => ({ run: fixture });

const rack = (ions, at, extra = {}) => dipFixture('dip', at, { beakers: ions.map((ionId, i) => ({ id: `b${i}`, ion: ionId })), ...extra });
const strips = (metals, at, step) => metals.map((m, i) => stripPiece(`s-${m}`, m, { x: at.x + i * step, y: at.y }, { caption: null }));

function dipLine(t, metals, stripId, ionId) {
  const res = triedIn({ fixtures: t.fixtures, pieces: t.pieces }, 'dip', bid(metals, ionId), stripId);
  if (!res) return `The ${nm(stripId)} strip has not been dipped in the ${solutionOf(ionId)} yet.`;
  return res.coats.length ? `The ${nm(stripId)} strip got a ${dipWords(res)} coating in the ${solutionOf(ionId)}.` : `No coating formed on the ${nm(stripId)} strip in the ${solutionOf(ionId)}.`;
}

import { toolPiece } from '../../table/kits/cell-galv.js';

/* ---------------------------------------------------------------- stages */

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-dip',
    title: 'Metal Displacement',
    briefing: {
      speaker: SPEAKER,
      body: 'Copper(II) solution is blue because of dissolved $\\ce{Cu^{2+}}$ ions. Drag a strip into a beaker to test for coating, then tap the winning beaker directly to select it.'
    },
    prompt: 'Dip the strips in the solutions: which beaker\'s ions take electrons from both other metals?',
    widget,
    table: (() => {
      const d = rack(S1_METALS, { x: 50, y: 34 }, { selectable: true });
      return cellTable({
        pieces: strips(S1_METALS, { x: 20, y: 76 }, 30),
        fixtures: [d.fixture],
        zones: { slots: d.slots }
      }, { w: 166, h: 96 });
    })(),
    hints: [
      'Drag each metal strip directly into the 3D beakers, then lift it out to test the next beaker.',
      'Watch which beaker leaves a solid coating on both of the other metal strips.',
      'A metal strip gets coated when it loses electrons to the ions in that beaker, so tap the beaker that coated both.'
    ],
    check(state) {
      const t = state.table;
      const v = dialValue(t, 'dip', 'pick');
      if (!v) return { ok: false, notYet: true, msg: 'Tap the beaker to select it as your answer.' };
      const chosen = S1_METALS[v - 1];
      if (chosen === S1_ANSWER) return { ok: true };
      const other = S1_METALS.filter(m => m !== chosen).find(m => !coated(m, chosen));
      return { ok: false, msg: dipLine(t, S1_METALS, other, chosen) };
    },
    get reward() {
      const got = S1_METALS.filter(m => m !== S1_ANSWER && coated(m, S1_ANSWER));
      return {
        log: 'Silver ions coated both zinc and copper strips.',
        title: 'Displacement',
        body: `Both ${nm(got[0])} and ${nm(got[1])} got coated in ${solutionOf(S1_ANSWER)}. Atoms from the strip dissolved as ions while silver took their place as solid metal: this is displacement.`
      };
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-rank',
    title: 'The Activity Series',
    briefing: {
      speaker: SPEAKER,
      body: 'A metal that loses electrons more easily will react and get coated in more solutions. Dip the strips to test them, then drag them onto the rail in order.'
    },
    prompt: 'Rank zinc, iron, lead, and copper from most ready to lose electrons to least.',
    widget,
    table: (() => {
      const d = rack(S2_METALS, { x: 64, y: 31 });
      return cellTable({
        pieces: strips(S2_METALS, { x: 34, y: 67 }, 36),
        fixtures: [d.fixture],
        zones: {
          slots: d.slots,
          rail: { at: { x: 98, y: 86 }, size: { w: 184, h: 12 }, first: 'Loses most readily', last: 'Loses least readily', items: [], start: [], slots: 4 }
        }
      }, { w: 196, h: 98 });
    })(),
    hints: [
      'Dip each metal strip into the four 3D beakers; the colored swatches below each beaker remember every test.',
      'Compare how many solutions coated each strip.',
      'Place the metal coated in the most solutions on the left, down to the metal coated in none on the right.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      if (order.length < S2_METALS.length) return { ok: false, notYet: true, msg: `Place all ${S2_METALS.length} metal strips on the rail.` };
      if (order.join() === S2_WANT.map(m => `s-${m}`).join()) return { ok: true };
      const E = id => METALS[id.slice(2)].E0;
      const k = order.findIndex((id, i) => i > 0 && E(id) < E(order[i - 1]));
      if (k < 1) return { ok: false, msg: 'Check the order of the strips on the rail.' };
      const a = order[k - 1].slice(2); const b = order[k].slice(2);
      const res = triedIn({ fixtures: t.fixtures, pieces: t.pieces }, 'dip', bid(S2_METALS, a), b);
      if (!res) return { ok: false, msg: `Dip the ${nm(b)} strip in the ${solutionOf(a)} to compare ${nm(a)} and ${nm(b)}.` };
      return { ok: false, msg: `${Nm(a)} sits left of ${nm(b)}, but ${dipLine(t, S2_METALS, b, a)}` };
    },
    get reward() {
      return {
        log: 'The four metals fell into an exact order.',
        title: 'Activity Series',
        body: `From most to least ready to lose electrons, the order is ${S2_WANT.map(nm).join(', ')}: this ranking is the activity series.`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-predict',
    title: 'Flipping the Pair',
    choice: { slot: 'guess', options: ['coat', 'none', 'dissolve', 'both'] },
    predict: true,
    prompt: 'A zinc strip in copper(II) solution gets coated with copper, so what happens when you dip copper into zinc solution instead?',
    widget,
    table: cellTable({
      pieces: [
        note('coat', GUESS.coat, { x: 26, y: 10 }),
        note('none', GUESS.none, { x: 76, y: 10 }),
        note('dissolve', GUESS.dissolve, { x: 26, y: 29 }),
        note('both', GUESS.both, { x: 76, y: 29 })
      ],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 132, y: 20 }, size: { w: 46, h: 16 } }] }
    }, { w: 160, h: 106 }),
    hints: [
      'Think about which of zinc and copper loses electrons more easily.',
      'In the first beaker, zinc gave electrons to copper(II) ions.',
      'Consider whether copper can give electrons back to zinc ions in the reverse direction.'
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
      body: 'Next, dip a copper strip into zinc solution to test whether displacement reverses.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-test',
    title: 'One Way Only',
    choice: { slot: 'ans', options: ['coat', 'none', 'dissolve', 'both'] },
    get prompt() { return guessLine('Dip the copper strip in zinc solution: what happens?', recall(QUEST_KEY)); },
    widget,
    table: (() => {
      const d = rack(S4_METALS, { x: 40, y: 33 });
      return cellTable({
        pieces: [
          ...strips(S4_METALS, { x: 25, y: 74 }, 30),
          note('coat', GUESS.coat, { x: 112, y: 10 }),
          note('none', GUESS.none, { x: 112, y: 26 }),
          note('dissolve', GUESS.dissolve, { x: 112, y: 42 }),
          note('both', GUESS.both, { x: 112, y: 58 })
        ],
        fixtures: [d.fixture],
        zones: { slots: [...d.slots, { id: 'ans', label: 'Answer', at: { x: 112, y: 76 }, size: { w: 46, h: 14 } }] }
      }, { w: 164, h: 90 });
    })(),
    hints: [
      'Drag the copper strip directly into the $\\ce{Zn^{2+}}$ beaker and watch both the 3D strip and the close-up.',
      'Compare what happens to copper in $\\ce{Zn^{2+}}$ with what happens to zinc in $\\ce{Cu^{2+}}$.',
      'Because copper holds its electrons more tightly than zinc, $\\ce{Zn^{2+}}$ ions bounce off without reacting.'
    ],
    check(state) {
      const t = state.table;
      const card = pieceIn(t, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose what happened first.' };
      if (card.id === 'none') return { ok: true };
      const res = triedIn({ fixtures: t.fixtures, pieces: t.pieces }, 'dip', bid(S4_METALS, 'zn'), 'cu');
      if (!res) return { ok: false, msg: `Dip the copper strip into the ${solutionOf('zn')} first.` };
      return { ok: false, msg: `Look at the copper strip in ${solutionOf('zn')}: no coating formed and the strip did not dissolve.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const verdict = g === 'none' ? 'As you predicted, nothing' : g ? 'Unlike your prediction, nothing' : 'Nothing';
      return {
        log: 'Copper did not react in zinc solution.',
        title: 'One Way Only',
        body: `${verdict} happened to copper in zinc solution. Displacement runs one way only: a more active metal replaces ions of a less active one, never the reverse.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-bridge',
    title: 'Keep It Running',
    briefing: {
      speaker: SPEAKER,
      body: 'Place zinc and copper in separate beakers joined by a wire to drive electrons through a circuit. With only a wire, charge builds up and current dies within seconds — test each piece between the beakers.'
    },
    prompt: 'Which connector between the two beakers keeps the electric current flowing?',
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
      'Place each connector between the beakers and press "Run" while watching the current graph.',
      'Compare the current graph for the glass rod, the second wire, and the salt tube.',
      'Only a connector that lets ions move between the beakers balances charge and keeps current steady.'
    ],
    check(state) {
      const r = galvRead(state.table, 'rig');
      if (!r.ran) return { ok: false, notYet: true, msg: 'Press "Run" to test the cell first.' };
      const end = r.trace[r.trace.length - 1];
      if (end && end.I > 1e-9) return { ok: true };
      const last = r.past[r.past.length - 1];
      const with_ = last.link === 'rod' ? ' with the glass rod' : last.w2 ? ' with the second wire' : '';
      return { ok: false, msg: `The current dropped to zero at ${r.stop} s${with_}, ending at ${fmt(end ? end.I : 0, 2)} A.` };
    },
    reward: {
      log: 'Only the salt tube kept the current steady.',
      title: 'Salt Bridge',
      body: 'Current died in seconds until you added the salt tube. Its ions flow into both beakers to balance charge and complete the circuit: that is a salt bridge.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-roles',
    title: 'Anode and Cathode',
    choice: { slot: 'ans', options: ['znAnode', 'cuAnode', 'bothAnode', 'neither'] },
    briefing: {
      speaker: SPEAKER,
      body: 'In a galvanic cell, each metal strip is an electrode. Oxidation happens at the anode (atoms leave as ions), and reduction happens at the cathode (ions plate onto the strip as atoms).'
    },
    prompt: 'Run the zinc–copper cell: which metal strip is the anode and which is the cathode?',
    widget,
    table: (() => {
      const g = galvFixture('rig', { x: 44, y: 50 }, { ...S6, link: 'fixed', ammeter: false, windows: 'metal' });
      return cellTable({
        fixtures: [g.fixture],
        pieces: [
          note('znAnode', S6_OPTS.znAnode, { x: 138, y: 12 }),
          note('cuAnode', S6_OPTS.cuAnode, { x: 138, y: 28 }),
          note('bothAnode', S6_OPTS.bothAnode, { x: 138, y: 44 }),
          note('neither', S6_OPTS.neither, { x: 138, y: 60 })
        ],
        zones: { slots: [...g.slots, { id: 'ans', label: 'Answer', at: { x: 138, y: 80 }, size: { w: 46, h: 14 } }] }
      }, { w: 188, h: 102 });
    })(),
    hints: [
      'Press "Run" and watch the atom and ion counts under each beaker.',
      'Compare how the counts of strip atoms and dissolved ions change in the zinc and copper beakers.',
      'At the anode, atoms lose electrons and enter solution as ions; at the cathode, ions gain electrons and join the strip.'
    ],
    check(state) {
      const t = state.table;
      const card = pieceIn(t, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer first.' };
      if (card.id === 'znAnode') return { ok: true };
      const r = galvRead(t, 'rig');
      if (!r.ran) return { ok: false, msg: 'Press "Run" first to see which strip loses atoms and which gains atoms.' };
      const c = windowCounts(S6.left, S6.right, { ran: true });
      return { ok: false, msg: `After the run, zinc dropped to ${c.left.atoms} strip atoms (started at ${START_ATOMS}) while Zn²⁺ rose to ${c.left.metal} (started at ${START_IONS}).` };
    },
    get reward() {
      const d = cellDirection(S6.left, S6.right);
      const A = METALS[d.anode]; const C = METALS[d.cathode];
      return {
        log: 'Zinc dissolved at the anode and copper plated at the cathode.',
        title: 'Anode and Cathode',
        body: `${A.name[0].toUpperCase()}${A.name.slice(1)} atoms left as ${A.ion} ions at the anode (losing mass), while ${C.ion} ions plated at the cathode (gaining mass). A spontaneous battery like this is a galvanic cell.`
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-ions',
    title: 'What the Salt Bridge Carries',
    choice: { slot: 'ans', options: ['anode', 'cathode', 'stay', 'wire'] },
    prompt: 'Toward which beaker do the negative ions in the salt bridge move while the cell runs?',
    widget,
    table: (() => {
      const g = galvFixture('rig', { x: 44, y: 52 }, { ...S7, link: 'fixed', ammeter: false, windows: 'full', bridgeWindow: true });
      return cellTable({
        fixtures: [g.fixture],
        pieces: [
          note('anode', S7_OPTS.anode, { x: 138, y: 12 }),
          note('cathode', S7_OPTS.cathode, { x: 138, y: 28 }),
          note('stay', S7_OPTS.stay, { x: 138, y: 44 }),
          note('wire', S7_OPTS.wire, { x: 138, y: 60 })
        ],
        zones: { slots: [...g.slots, { id: 'ans', label: 'Answer', at: { x: 138, y: 80 }, size: { w: 46, h: 14 } }] }
      }, { w: 188, h: 106 });
    })(),
    hints: [
      'Press "Run" and watch the ion counts in each beaker and the moving ions inside the salt bridge.',
      'Check which beaker gains extra positive metal ions from its strip (note that zinc is on the right here).',
      'Negative ions from the salt bridge move into the beaker gaining positive ions to keep charge balanced.'
    ],
    check(state) {
      const t = state.table;
      const card = pieceIn(t, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer first.' };
      if (card.id === 'anode') return { ok: true };
      const r = galvRead(t, 'rig');
      if (!r.ran) return { ok: false, msg: 'Press "Run" first to watch the ions move.' };
      const c = windowCounts(S7.left, S7.right, { ran: true });
      const d = cellDirection(S7.left, S7.right);
      const side = sideName(S7.left, S7.right, d.anode);
      return { ok: false, msg: `In the ${side} beaker (the anode), ${ion(d.anode)} rose from ${START_IONS} to ${c[side].metal}, creating excess positive charge.` };
    },
    get reward() {
      const d = cellDirection(S7.left, S7.right);
      const c = windowCounts(S7.left, S7.right, { ran: true });
      const aSide = sideName(S7.left, S7.right, d.anode); const cSide = aSide === 'left' ? 'right' : 'left';
      return {
        log: 'Negative ions moved toward the anode beaker to balance charge.',
        title: 'Ions Close the Circuit',
        body: `${ion(d.anode)} rose to ${c[aSide].metal} at the anode and ${ion(d.cathode)} fell to ${c[cSide].metal} at the cathode. Negative ions from the salt bridge flowed into the anode beaker to keep both solutions neutral.`
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-notation',
    title: 'Cell Notation',
    briefing: {
      speaker: SPEAKER,
      body: 'Cell notation writes a galvanic cell from anode (left) to cathode (right). Use one bar (`|`) between a solid and its ions, and two bars (`||`) for the salt bridge.'
    },
    prompt: 'How is the zinc–copper galvanic cell written in cell notation?',
    widget,
    table: (() => {
      const chips = notationChips('zn', 'cu');
      const order = [4, 0, 6, 2, 5, 1, 3];
      const at = Array.from({ length: 7 }, (_, i) => [15 + i * 20, 36]);
      return cellTable({
        pieces: order.map((k, i) => chip(`k${k}`, chips[k], { x: at[i][0], y: at[i][1] })),
        fixtures: [plaqueFixture('plate', 'The zinc–copper cell', { x: 75, y: 13 }, ['Zinc strip (anode) in $\\ce{Zn^{2+}}$ solution, copper strip (cathode) in $\\ce{Cu^{2+}}$ solution.', 'Order from anode on the left to cathode on the right.'], { w: 144 })],
        zones: { rail: { at: { x: 75, y: 86 }, size: { w: 144, h: 12 }, first: 'Anode side', last: 'Cathode side', items: [], start: [], slots: 7 } }
      }, { w: 150, h: 98 });
    })(),
    hints: [
      'Read the cell plaque and place the anode half-cell on the left end of the rail.',
      'Put the salt bridge symbol (`||`) in the middle between the two half-cells.',
      'Write anode solid | anode ions || cathode ions | cathode solid.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      const want = notationChips('zn', 'cu');
      if (order.length < want.length) return { ok: false, notYet: true, msg: `Place all ${want.length} symbols on the rail first.` };
      const got = order.map(id => t.pieces[id].label);
      if (got.join('\u0000') === want.join('\u0000')) return { ok: true };
      const k = got.findIndex((g, i) => g !== want[i]);
      return { ok: false, msg: `Your rail reads ${got.join(' ')}, and position ${k + 1} does not match the cell.` };
    },
    get reward() {
      return {
        log: 'The zinc–copper cell was written in cell notation.',
        title: 'Cell Notation',
        body: `${notationText('zn', 'cu')} is cell notation: anode half on the left, cathode half on the right, and a double bar (||) for the salt bridge.`
      };
    }
  }
];

attachScenes(STAGES, {
  skip: [0, 1, 3, 4, 5, 6],
  demos: { 2: 'zn-in-cu', 7: 'running' },
  own: {
    2: { rect: { x: 80, y: 72, w: 154, h: 60 } },
    7: { rect: { x: 75, y: 60, w: 144, h: 30 } }
  }
});

export const DEBRIEF = {
  title: 'Activity Series & Galvanic Cells',
  body: 'A more active metal displaces ions of a less active one, never the reverse. Separating the two halves with a wire and salt bridge makes a galvanic cell: electrons flow from anode to cathode while bridge ions balance charge.'
};

const dip = (metals, strip, ionId) => put(`s-${strip}`, seatOf(metals, ionId));
const NOTE = notationChips('zn', 'cu');
const railIds = want => want.map((_, i) => `k${i}`);

export const SOLUTIONS = [
  [dip(S1_METALS, 'zn', 'ag'), dip(S1_METALS, 'cu', 'ag'), dip(S1_METALS, 'ag', 'cu'), dial('dip', 'pick', S1_METALS.indexOf(S1_ANSWER) + 1)],
  [
    ...S2_METALS.flatMap(ionId => S2_METALS.filter(m => m !== ionId).map(m => dip(S2_METALS, m, ionId))),
    ...S2_WANT.map((m, i) => put(`s-${m}`, `rail:${i}`))
  ],
  [put('none', 'slot:guess')],
  [dip(S4_METALS, 'cu', 'zn'), put('none', 'slot:ans')],
  [put('tube', 'slot:rig.link'), run('rig')],
  [run('rig'), put('znAnode', 'slot:ans')],
  [run('rig'), put('anode', 'slot:ans')],
  railIds(NOTE).map((id, i) => put(id, `rail:${i}`))
];

export const MISSES = [
  [dip(S1_METALS, 'cu', 'zn'), dial('dip', 'pick', 1)],
  [dip(S2_METALS, 'fe', 'zn'), put('s-fe', 'rail:0'), put('s-zn', 'rail:1'), put('s-pb', 'rail:2'), put('s-cu', 'rail:3')],
  [],
  [dip(S4_METALS, 'cu', 'zn'), put('coat', 'slot:ans')],
  [run('rig')],
  [run('rig'), put('cuAnode', 'slot:ans')],
  [run('rig'), put('cathode', 'slot:ans')],
  [6, 1, 4, 3, 2, 5, 0].map((k, i) => put(`k${k}`, `rail:${i}`))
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

export const CHECKS = { S1_METALS, S1_ANSWER, S2_METALS, S2_WANT, S4_METALS, S6, S7, GUESS };

/* Smooth, labeled 3D close-ups beside the dip beakers and galvanic cells. */
attachCloseUps(STAGES, {
  0: () => faceFixture('close', { x: 132, y: 48 }, { of: 'dip', w: 62, h: 74 }),
  1: () => faceFixture('close', { x: 161, y: 31 }, { of: 'dip', w: 66, h: 60 }),
  3: () => faceFixture('close', { x: 120, y: 44 }, { of: 'dip', w: 78, h: 68 }),
  4: () => chargeFixture('close', { x: 132, y: 85 }, { of: 'rig', w: 84, h: 34 }),
  5: () => pairFixture('close', { x: 138, y: 50 }, { of: 'rig', w: 94, h: 68, count: true }),
  6: () => chargeFixture('close', { x: 138, y: 52 }, { of: 'rig', w: 94, h: 68 })
});
