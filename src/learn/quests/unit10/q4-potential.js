/**
 * Unit 10 · Bench 4 — Cell Potential (q4-potential)
 *
 * Brinewire's voltage bench, on the cell kit (`table/kits/cell.js`: the potential board and its electrodes in `cell-board.js`, the
 * ready-built cell in `cell-rig.js`). The board reads one metal against a hydrogen reference; the cell reads two metals against each other.
 * Seven stages and ONE click: the belief that writing a reaction twice over doubles the volts.
 *
 *   1  rank four metals by their voltage against the reference                                -> standard reduction potential
 *   2  typed: the voltage of a cell nobody has wired (Zn|Cu worked, Mg|Ag graded)             -> E°cell
 *   3  wire four cells and sort them by the lamp                                              -> a positive voltage runs
 *   4  PREDICT: the cell is written twice over; what does the voltmeter read?
 *   5  TEST: write the equation once and twice over and compare the voltage and the energy
 *   6  typed: the energy released per mole of magnesium reacting with copper(II)              -> ΔG° = −nFE°, coulomb, Faraday constant
 *   7  typed: log K of zinc with silver ions                                                   -> K from E° (derived)
 *
 * THE WRONG MODEL IS ON THE TABLE. The same cell run once and twice over reads 1.10 V both times while the energy counter goes from 212
 * kJ to 424 kJ: a number that doubles with the amount of reaction cannot be a voltage that does not.
 *
 * Every figure is `engine/celldata.js`: the reading of each electrode, the cell, the energy. The board prints readings, never a rank or a
 * difference, and the cell is unwired on every typed stage. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  cellTable, plaqueFixture, note, pieceIn, boardFixture, electrodePiece, rigFixture, rigRead, voltText
} from '../../table/kits/cell.js';
import { METALS, cellE0, electronsMoved, deltaG0, logK, activityOrder, fmt } from '../../engine/celldata.js';

import { attachScenes } from '../../table/kits/cell-attach.js';
import { attachCloseUps } from '../../table/kits/cell-close.js';
import { ladderFixture } from '../../table/kits/cell-ladder.js';

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\bstandard reduction potential\b/i, introducedAt: 1 },
  { term: /\bE°cell\b/, introducedAt: 2 },
  { term: /\bcoulombs?\b/i, introducedAt: 6 },
  { term: /ΔG°/, introducedAt: 6 },
  { term: /\bFaraday constant\b/i, introducedAt: 6 }
];

/** Built quests whose words this bench uses. */
export const BUILDS_ON = ['unit10/q1-halves', 'unit10/q3-galvanic'];

export function toolNoteFor() { return null; }

const SPEAKER = 'Vess';
const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit10/q4-potential';
const GUESS = {
  same: '1.10 V, the same',
  double: '2.20 V, twice as much',
  half: '0.55 V, half as much',
  zero: '0 V'
};

/* ---------------------------------------------------------------- what each stage puts on the table (inputs; every figure shown is the planner's) */

const SEAT = 'slot:board.seat';
const BOARD_AT = { x: 48, y: 31 };
const E = id => METALS[id].E0;
const S1_METALS = ['mg', 'zn', 'cu', 'ag'];
const S1_WANT = activityOrder(S1_METALS);
/** Stage 3's four cells: [id, left metal, right metal]. */
const S3_CELLS = [['ra', 'zn', 'cu', 'Cell A'], ['rb', 'ag', 'cu', 'Cell B'], ['rc', 'cu', 'ag', 'Cell C'], ['rd', 'ag', 'zn', 'Cell D']];
const S6 = { cathode: 'cu', anode: 'mg' };
const S7 = { cathode: 'ag', anode: 'zn' };
const TOL_V = 0.02 + 1e-9;
const FARADAY_ROUND = 96485;
/** A whole number with LaTeX thousands commas: 192970 -> 192{,}970. */
const grouped = x => Math.round(x).toLocaleString('en-US').replace(/,/g, '{,}');
/** Symbols for the math explainers of stages 6 and 7 (`ui/math-explainer.js`). */
const ENERGY_KEY = [['n', 'moles of electrons moved'], ['F', 'coulombs in a mole of electrons: 96,485'], ['E^\\circ', 'cell voltage, in V (1 V is 1 J per coulomb)']];
const LOGK_KEY = [['n', 'electrons moved in the reaction'], ['E^\\circ', 'cell voltage, in V'], ['\\log K', 'the power of ten in $K$']];

const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const put = (piece, to) => ({ place: { piece, to } });
const run = fixture => ({ run: fixture });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });

function boardTable(electrodes, { w = 176, h = 64, fixtures = [], pieces = [], zones = {} } = {}) {
  const b = boardFixture('board', BOARD_AT);
  return cellTable({
    pieces: [...electrodes, ...pieces],
    fixtures: [b.fixture, ...fixtures],
    zones: { slots: [b.slot], ...zones }
  }, { w, h });
}

/** The readings the board has taken so far, by the name on each electrode. */
const strip = t => t.fixtures.board.props.noted || [];
const readOf = (t, name) => strip(t).find(n => n.name === name)?.E;

/* ---------------------------------------------------------------- stages */

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-reference',
    title: 'Against a Reference',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'From Order to Volts',
          body: 'Bench 3 ranked metals in order from most to least reactive. To measure how strongly each metal drives electrons, we use the volt (V), which is energy per unit of charge moved.'
        },
        {
          title: 'A Shared Zero Point',
          body: 'Electrons only flow between two half-cells, so chemists measure every metal strip (in its own ions) against a 0.00 V standard hydrogen electrode (a hydrogen gas electrode in acid). Solutions use 1.00 M (moles per liter, where a mole is $6.02 \\times 10^{23}$ particles) at 25 °C.'
        },
        {
          title: 'Standard Reduction Potential',
          body: 'The voltmeter reading is the standard reduction potential, $E^\\circ$ (the $^\\circ$ marks standard conditions, 1.00 M at 25 °C). A lower $E^\\circ$ means electrons sit higher in energy and flow downhill to a higher-$E^\\circ$ metal.'
        }
      ],
      body: 'Each metal half-cell (1.00 M, moles per liter, at 25 °C) is measured in volts against a 0.00 V hydrogen reference. That reading is its standard reduction potential, $E^\\circ$.'
    },
    prompt: 'What is the order of the four metals from lowest $E^\\circ$ to highest?',
    widget,
    table: boardTable(
      S1_METALS.map((m, i) => electrodePiece(`e-${m}`, m, { x: 24 + i * 38, y: 69 })),
      {
        w: 168, h: 104,
        zones: { rail: { at: { x: 84, y: 92 }, size: { w: 158, h: 12 }, first: 'Lowest reading', last: 'Highest reading', items: [], start: [], slots: 4 } }
      }
    ),
    hints: [
      'Look at each electrode\'s signed voltage on the board after placing it in the electrode slot.',
      'Compare the positive and negative voltages recorded on the board.',
      'Line the electrodes up from the lowest reading to the highest, negative readings first.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      if (order.length < S1_METALS.length) return { ok: false, notYet: true, msg: `Place all ${S1_METALS.length} electrodes on the rail first.` };
      const want = S1_WANT.map(m => `e-${m}`);
      if (order.join() === want.join()) return { ok: true };
      const k = order.findIndex((id, i) => i > 0 && E(id.slice(2)) < E(order[i - 1].slice(2)));
      if (k < 1) return { ok: false, msg: 'Check the order of the electrodes on the rail.' };
      const a = t.pieces[order[k - 1]]; const b = t.pieces[order[k]];
      const ra = readOf(t, METALS[a.id.slice(2)].symbol); const rb = readOf(t, METALS[b.id.slice(2)].symbol);
      if (ra == null || rb == null) return { ok: false, msg: `${a.label} is left of ${b.label}, but you have not measured ${ra == null ? a.label : b.label} on the board yet.` };
      return { ok: false, msg: `${a.label} is left of ${b.label}, but the board read ${voltText(ra)} V for ${a.label} and ${voltText(rb)} V for ${b.label}.` };
    },
    get reward() {
      const r = S1_WANT.map(m => `${METALS[m].name} ${fmt(E(m), 2)} V`);
      return {
        log: 'Each metal read its own voltage against the hydrogen reference.',
        title: 'Standard Reduction Potential',
        body: `${r.join(', ')}. Lower $E^\\circ$ means the metal gives up electrons more easily, matching the activity series.`
      };
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-cell',
    title: 'A Cell Nobody Wired',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'The Gap Between Two Metals',
          body: 'In Stage 1, every metal got a position on the voltage scale relative to hydrogen. When you pair two metals in a cell, electrons move from the lower-$E^\\circ$ anode to the higher-$E^\\circ$ cathode.'
        },
        {
          title: 'Cell Voltage Formula',
          body: 'The cell voltage $E^\\circ_{\\text{cell}}$ is the gap between those two positions: $E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}}$. Follow the zinc–copper example below, then measure magnesium\'s and silver\'s $E^\\circ$ values on the board and subtract.'
        }
      ],
      body: 'A cell\'s voltage is the gap between its two metals\' potentials on the voltage scale. Subtract the lower (anode) reading from the higher (cathode) reading.',
      worked: {
        find: 'the voltage of a zinc–copper cell',
        key: [['E^\\circ_{\\text{cell}}', 'cell voltage, in V'], ['E^\\circ_{\\text{cathode}}', 'reading of the metal whose ions gain electrons'], ['E^\\circ_{\\text{anode}}', 'reading of the metal that loses electrons']],
        steps: [
          { tex: 'E^\\circ_{\\text{Cu}} = \\hl{+0.34\\text{ V}}, \\qquad E^\\circ_{\\text{Zn}} = \\hl{-0.76\\text{ V}}', say: 'Read both metals\' potentials against hydrogen (copper is higher, so it is the cathode).' },
          { tex: 'E^\\circ_{\\text{cell}} = \\hl{E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}}}', say: 'Find the gap by subtracting the lower reading from the higher one.' },
          { tex: 'E^\\circ_{\\text{cell}} = 0.34 - (-0.76) = \\hl{1.10\\text{ V}}', say: 'Subtracting a negative adds its size, giving 1.10 V.' }
        ]
      }
    },
    prompt: 'What is the voltage, in volts, of a cell made from magnesium and silver?',
    widget,
    entry: { id: 'e', label: 'Cell voltage', unit: 'V' },
    table: boardTable([electrodePiece('e-mg', 'mg', { x: 26, y: 76 }), electrodePiece('e-ag', 'ag', { x: 70, y: 76 })], { w: 166, h: 92 }),
    hints: [
      'Measure both magnesium and silver in the board slot, then check the Readings taken strip.',
      'Compare how far apart magnesium and silver sit on the electron energy ladder.',
      'Follow the zinc–copper example by finding the distance from the lower reading up to the higher reading.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'e');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field first.' };
      const want = cellE0('ag', 'mg');
      if (Math.abs(v - want) <= TOL_V) return { ok: true };
      const lo = E('mg'); const hi = E('ag');
      const near = x => Math.abs(v - x) <= 0.03;
      if (near(hi + lo)) return { ok: false, msg: `${fmt(hi + lo, 2)} adds ${voltText(lo)} and ${voltText(hi)} instead of subtracting the lower reading from the higher one.` };
      if (near(-want)) return { ok: false, msg: 'You subtracted in the wrong order: subtract the lower reading from the higher one.' };
      if (near(hi) || near(lo) || near(-lo)) return { ok: false, msg: 'That is just one electrode\'s reading; subtract the lower reading from the higher one.' };
      if (near(2 * want)) return { ok: false, msg: 'That is double the gap between the two readings.' };
      if (readOf(state.table, 'Mg') == null || readOf(state.table, 'Ag') == null) return { ok: false, msg: 'Measure both magnesium and silver on the board first.' };
      return { ok: false, msg: `The board read ${voltText(lo)} V for magnesium and ${voltText(hi)} V for silver, which does not give ${fmt(v, 2)} V.` };
    },
    get reward() {
      const want = cellE0('ag', 'mg');
      return {
        log: 'The cell voltage came from the gap between two readings.',
        title: 'Cell Voltage',
        body: `$E^\\circ_{\\text{cell}} = ${fmt(E('ag'), 2)} - (${fmt(E('mg'), 2)}) = ${fmt(want, 2)}\\text{ V}$. The higher reading is the cathode and the lower one is the anode.`,
        math: {
          find: 'the voltage of a magnesium–silver cell',
          key: [['E^\\circ_{\\text{cell}}', 'cell voltage, in V'], ['E^\\circ_{\\text{cathode}}', 'reading of the metal whose ions gain electrons'], ['E^\\circ_{\\text{anode}}', 'reading of the metal that loses electrons']],
          steps: [
            { tex: `E^\\circ_{\\text{Ag}} = \\hl{+${fmt(E('ag'), 2)}\\text{ V}}, \\qquad E^\\circ_{\\text{Mg}} = \\hl{${fmt(E('mg'), 2)}\\text{ V}}`, say: 'Read each metal\'s potential from the board.' },
            { tex: 'E^\\circ_{\\text{cell}} = \\hl{E^\\circ_{\\text{cathode}} - E^\\circ_{\\text{anode}}}', say: 'The cell voltage is the gap between the two readings.' },
            { tex: `E^\\circ_{\\text{cell}} = ${fmt(E('ag'), 2)} - (${fmt(E('mg'), 2)}) = \\hl{${fmt(want, 2)}\\text{ V}}`, say: 'Subtracting a negative number adds its size, so the gap is 3.17 V.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-lamp',
    title: 'Which Cells Run',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Sign Matters',
          body: 'Each cell below is wired with its left metal as the anode and its right metal as the cathode, so its voltmeter reads $E^\\circ_{\\text{right}} - E^\\circ_{\\text{left}}$.'
        },
        {
          title: 'Predict, Then Run',
          body: 'A cell drives electrons on its own (spontaneously) and lights its lamp only when that voltage is positive. Tap the lamps you think will light first, then press Run on each cell.'
        }
      ],
      body: 'Each cell is wired left-to-right ($E^\\circ_{\\text{right}} - E^\\circ_{\\text{left}}$), so it lights its lamp only when the voltage is positive. Tap the lamps you expect to light first, then press Run.'
    },
    prompt: 'Which of the four cells will light its lamp?',
    widget,
    table: (() => {
      const rigs = S3_CELLS.map(([id, l, r, name], i) => rigFixture(id, { x: 26 + (i % 2) * 52, y: 26 + Math.floor(i / 2) * 50 }, { left: l, right: r, title: name, markable: true }));
      const gate = { anyFixtureDial: { ids: S3_CELLS.map(([id]) => id), dial: 'mark', start: 0 } };
      for (const r of rigs) { r.props.gate = gate; r.props.gateMsg = 'Tap the lamp of each cell you predict will light first, then press "Run".'; }
      return cellTable({ fixtures: rigs }, { w: 186, h: 104 });
    })(),
    hints: [
      'Look at which metal stands on each side of the four cells, then check each voltmeter and lamp.',
      'Compare each cell\'s voltmeter reading with its lamp, and look at which metal stands on which side.',
      'Check the sign of each voltage, because only a positive voltage lights the lamp.'
    ],
    check(state) {
      const t = state.table;
      const marked = id => Math.round(t.fixtures[id].dials.mark.value) === 1;
      if (!S3_CELLS.some(([id]) => marked(id)) && !S3_CELLS.every(([id]) => rigRead({ fixtures: t.fixtures }, id).now)) return { ok: false, notYet: true, msg: 'Run all four cells, then tap the lamps that light.' };
      for (const [id, l, r, name] of S3_CELLS) {
        const lit = cellE0(r, l) > 1e-9;
        if (marked(id) === lit) continue;
        const read = rigRead({ fixtures: t.fixtures }, id);
        if (!read.now) return { ok: false, msg: `Press Run on ${name} first.` };
        return { ok: false, msg: `${name} read ${voltText(read.now.V)} V, so its lamp ${read.now.lit ? 'lit up' : 'stayed dark'}.` };
      }
      return { ok: true };
    },
    get reward() {
      const rows = S3_CELLS.map(([, l, r, name]) => `${name} ${cellE0(r, l) > 0 ? '+' : ''}${voltText(cellE0(r, l))} V`);
      return {
        log: 'The cells that lit the lamp read above zero.',
        title: 'A Positive Voltage',
        body: `${rows.join(', ')}. A positive voltage runs on its own, and flipping the cell reverses the sign so it will not run.`
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-predict',
    title: 'Twice Over',
    choice: { slot: 'guess', options: ['same', 'double', 'half', 'zero'] },
    predict: true,
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Scaling a Reaction',
          body: 'In Bench 2, we doubled whole equations to match electrons. Before testing on the next stage, predict whether reacting twice as much zinc and copper changes the voltmeter reading.'
        }
      ],
      body: 'In Bench 2, we doubled whole equations to match electrons. Before testing on the next stage, predict whether reacting twice as much zinc and copper changes the voltmeter reading.'
    },
    prompt: 'Predict: If a 1.10 V zinc–copper cell reacts twice as much metal, what voltage does it read?',
    widget,
    table: cellTable({
      pieces: [
        note('same', GUESS.same, { x: 26, y: 10 }),
        note('double', GUESS.double, { x: 76, y: 10 }),
        note('half', GUESS.half, { x: 26, y: 29 }),
        note('zero', GUESS.zero, { x: 76, y: 29 })
      ],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 132, y: 20 }, size: { w: 46, h: 16 } }] }
    }, { w: 160, h: 106 }),
    hints: [
      'Recall what a volt measures from Stage 1.',
      'Think about whether voltage measures energy per electron or total energy.',
      'Compare what changes and what stays the same when twice as much metal reacts.'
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
      body: 'Next, run the zinc–copper cell at 1× and 2× scale to compare voltage and energy.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-scale',
    title: 'Doubling the Equation',
    choice: { slot: 'ans', options: ['sameDouble', 'bothDouble', 'doubleSame', 'neither'] },
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Voltage vs. Total Energy',
          body: 'Run the zinc–copper cell once and then twice over to test your prediction. The energy counter reports kilojoules (kJ), where 1 kJ equals 1000 joules (J).'
        }
      ],
      body: 'Run the zinc–copper cell once and then twice over to test your prediction. The energy counter reports kilojoules (kJ), where 1 kJ equals 1000 joules (J).'
    },
    get prompt() { return guessLine('When twice as much zinc reacts, what changes?', recall(QUEST_KEY)); },
    widget,
    table: (() => {
      const r = rigFixture('rig', { x: 41, y: 49 }, { left: 'zn', right: 'cu', energy: true, equation: true, scalable: true, w: 76 });
      return cellTable({
        fixtures: [r],
        pieces: [
          note('sameDouble', 'Voltage stays the same, energy doubles', { x: 125, y: 12 }),
          note('bothDouble', 'Voltage and energy both double', { x: 125, y: 28 }),
          note('doubleSame', 'Voltage doubles, energy stays the same', { x: 125, y: 44 }),
          note('neither', 'Neither changes', { x: 125, y: 60 })
        ],
        zones: { slots: [{ id: 'ans', label: 'Answer', at: { x: 125, y: 80 }, size: { w: 46, h: 14 } }] }
      }, { w: 170, h: 98 });
    })(),
    hints: [
      'Look at the voltage and energy lines logged on the cell at 1× and 2×.',
      'Compare the two lines kept on the cell for each setting.',
      'Check which number stays constant and which one doubles with the equation.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer first.' };
      if (card.id === 'sameDouble') return { ok: true };
      const r = rigRead({ fixtures: state.table.fixtures }, 'rig');
      if (r.rows.length < 2) return { ok: false, msg: 'Run the cell at both 1× and 2× settings so you can compare them.' };
      const [a, b] = r.rows;
      return { ok: false, msg: `At 1× the cell read ${voltText(a.V)} V and released ${fmt(a.kJ, 0)} kJ; at 2× it read ${voltText(b.V)} V and released ${fmt(b.kJ, 0)} kJ.` };
    },
    get reward() {
      const a = rigAtZnCu(1); const b = rigAtZnCu(2);
      const g = recall(QUEST_KEY);
      const verdict = g === 'same' ? 'As you predicted, the' : g ? 'Unlike your prediction, the' : 'The';
      return {
        log: 'The voltage stayed the same while the energy doubled.',
        title: 'Volts Are Per Electron',
        body: `${verdict} voltage stayed at ${voltText(b.V)} V while the energy doubled from ${fmt(a.kJ, 0)} kJ to ${fmt(b.kJ, 0)} kJ. Voltage is energy per electron, so scaling the reaction does not change it.`
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-energy',
    title: 'The Energy Released',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Counting Charge in Coulombs',
          body: 'In Stage 5, doubling the electrons doubled the energy even though the voltage stayed the same. Electric charge is measured in coulombs (C), and one mole ($6.02 \\times 10^{23}$) of electrons carries the Faraday constant, $F = 96{,}485\\text{ C/mol}$.'
        },
        {
          title: 'From Voltage to Free Energy',
          body: 'Because $n$ moles of electrons carry $nF$ coulombs and $1\\text{ V} = 1\\text{ J/C}$, the cell releases $nFE^\\circ_{\\text{cell}}$ joules. Chemists call this free energy change ($\\Delta$ means change) $\\Delta G^\\circ = -nFE^\\circ_{\\text{cell}}$, negative when energy is released.'
        },
        {
          title: 'Worked Example',
          body: 'Follow the example below for 1 mole of electrons through 0.80 V, remembering to divide joules by 1000 for kilojoules. Enter the energy released as a positive number rounded to the nearest whole kJ.'
        }
      ],
      body: 'Because $1\\text{ V} = 1\\text{ J/C}$ and 1 mol of electrons carries $F = 96{,}485\\text{ C}$ (the Faraday constant), the standard free energy change is $\\Delta G^\\circ = -nFE^\\circ_{\\text{cell}}$.',
      worked: {
        find: 'the energy released when 1 mole of electrons moves through a 0.80 V cell',
        key: ENERGY_KEY,
        steps: [
          { tex: '\\text{energy} = n F E^\\circ', say: 'Count the charge moved ($nF$ coulombs), then multiply by the joules each coulomb gives up (the volts).' },
          { tex: '\\text{charge} = (\\hl{1\\text{ mol}})(\\hl{96{,}485\\text{ C/mol}}) = \\hl{96{,}485\\text{ C}}', say: 'One mole of electrons carries 96,485 coulombs.' },
          { tex: '\\text{energy} = (\\hl{96{,}485\\text{ C}})(\\hl{0.80\\text{ J/C}}) = \\hl{77{,}188\\text{ J}}', say: 'A volt is a joule per coulomb, so the coulombs cancel and joules are left.' },
          { tex: '77{,}188\\text{ J} \\approx \\hl{77\\text{ kJ}}', say: 'Divide by 1000 to turn joules into kilojoules.' }
        ]
      }
    },
    prompt: 'How much energy, in kJ per mole of $\\ce{Mg}$, does this magnesium–copper cell release ($n = 2$ electrons per $\\ce{Mg}$)?',
    widget,
    entry: { id: 'kj', label: 'Energy released', unit: 'kJ' },
    table: cellTable({
      fixtures: [
        rigFixture('rig', { x: 38, y: 44 }, { left: S6.anode, right: S6.cathode, equation: true, w: 70, title: 'Magnesium with copper' }),
        plaqueFixture('plate', 'Helpful Information', { x: 116, y: 16 }, ['1 mol $\\ce{e-}$ carries 96,485 C', '1 V = 1 J per coulomb'], { w: 74 })
      ]
    }, { w: 156, h: 88 }),
    hints: [
      'Look at the cell\'s voltage after pressing Run, the balanced equation, and the Helpful Information plate.',
      'Read the voltage on the meter and note $n = 2$ from the equation.',
      'Use the same steps as the worked case in the briefing, with this cell\'s electrons and voltage.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'kj');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field first.' };
      const E0 = cellE0(S6.cathode, S6.anode); const n = electronsMoved(S6.cathode, S6.anode);
      const want = -deltaG0(E0, n);
      if (Math.abs(v - want) <= 0.01 * want + 1e-9) return { ok: true };
      const near = x => Math.abs(v - x) <= 0.02 * Math.abs(x);
      if (near(want / n)) return { ok: false, msg: 'That is the energy for one mole of electrons, but each magnesium atom loses 2 electrons ($n = 2$).' };
      if (near(want * 1000)) return { ok: false, msg: 'That number is in joules: divide by 1000 to convert to kJ.' };
      if (near(-want)) return { ok: false, msg: 'The cell releases energy, so enter its size as a positive number.' };
      const znCu = -deltaG0(cellE0('cu', 'zn'), 2);
      if (near(znCu)) return { ok: false, msg: 'That is for zinc–copper; use the voltage from this magnesium–copper cell.' };
      if (!rigRead({ fixtures: state.table.fixtures }, 'rig').now) return { ok: false, msg: 'Press Run on the cell first to read its voltage.' };
      return { ok: false, msg: `This cell reads ${voltText(cellE0(S6.cathode, S6.anode))} V and moves ${electronsMoved(S6.cathode, S6.anode)} electrons, which does not give ${fmt(v, 0)} kJ.` };
    },
    get reward() {
      const E0 = cellE0(S6.cathode, S6.anode); const n = electronsMoved(S6.cathode, S6.anode);
      const q = n * FARADAY_ROUND;
      return {
        log: 'The energy released followed the electrons moved and the voltage.',
        title: 'Free Energy from a Voltage',
        body: `The cell moves ${grouped(q).replaceAll('{,}', ',')} coulombs (${n} mol $\\ce{e-}$), releasing ${fmt(-deltaG0(E0, n), 0)} kJ. Using the Faraday constant $F$, $\\Delta G^\\circ = -nFE^\\circ = ${fmt(deltaG0(E0, n), 0)}\\text{ kJ}$.`,
        math: (() => {
          const j = q * E0;
          return {
            find: 'the energy this magnesium–copper cell releases per mole',
            key: ENERGY_KEY,
            steps: [
              { tex: '\\text{energy} = n F E^\\circ', say: 'Same rule as the example.' },
              { tex: `\\text{charge} = (\\hl{${n}\\text{ mol}})(\\hl{96{,}485\\text{ C/mol}}) = \\hl{${grouped(q)}\\text{ C}}`, say: `Each magnesium atom gives up ${n} electrons, so ${n} moles of electrons move.` },
              { tex: `\\text{energy} = (\\hl{${grouped(q)}\\text{ C}})(\\hl{${fmt(E0, 2)}\\text{ J/C}}) = \\hl{${grouped(j)}\\text{ J}}`, say: 'Volts are joules per coulomb, so multiply.' },
              { tex: `${grouped(j)}\\text{ J} \\approx \\hl{${fmt(j / 1000, 0)}\\text{ kJ}}`, say: `Divide by 1000. The cell gives this energy out, so $\\Delta G^\\circ$ is negative: $-${fmt(j / 1000, 0)}\\text{ kJ}$.` }
            ]
          };
        })()
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-k',
    title: 'How Far It Goes',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Equilibrium and K',
          see: 'k-expression',
          body: 'A reaction runs until forward and reverse changes balance at equilibrium. The equilibrium constant $K$ compares products to reactants at equilibrium, so a huge $K$ means almost all reactants turn into products.'
        },
        {
          title: 'Linking Voltage to K',
          see: 'log-scale',
          body: 'Free energy links to $K$ by $\\Delta G^\\circ = -RT\\ln K$ ($R$ is the gas constant, $T$ is kelvin temperature—298 K at 25 °C—and $\\ln$ is natural log, base $e \\approx 2.718$). Since $\\ln K = 2.303\\log K$, equating to $-nFE^\\circ_{\\text{cell}}$ gives $\\log K = \\frac{nE^\\circ_{\\text{cell}}}{0.0592}$ at 25 °C.'
        },
        {
          title: 'Worked Example',
          body: 'Follow the zinc–copper worked example below. Then run the zinc–silver cell ($\\ce{Zn + 2 Ag+ -> Zn^{2+} + 2 Ag}$, so $n = 2$) and calculate its $\\log K$.'
        }
      ],
      body: 'Equating $\\Delta G^\\circ = -nFE^\\circ$ and $\\Delta G^\\circ = -RT\\ln K$ gives $\\log K = \\frac{nE^\\circ}{0.0592}$ at 25 °C, where $\\log K$ is the power of ten in $K$.',
      worked: {
        find: '$\\log K$ for $\\ce{Zn + Cu^{2+} -> Zn^{2+} + Cu}$, with $E^\\circ = 1.10\\text{ V}$',
        key: LOGK_KEY,
        steps: [
          { tex: '\\log K = \\frac{n E^\\circ}{0.0592}', say: 'Derived from $-nFE^\\circ = -RT\\ln K$, where $\\frac{2.303\\,RT}{F} = 0.0592\\text{ V}$ at 25 °C.' },
          { tex: '\\log K = \\frac{(\\hl{2})(\\hl{1.10})}{0.0592}', say: 'Each zinc atom gives 2 electrons to a copper ion, and the cell reads 1.10 V.' },
          { tex: '\\log K = \\frac{\\hl{2.20}}{0.0592} = \\hl{37.2}', say: 'Multiply the top, then divide.' },
          { tex: 'K \\approx 10^{\\hl{37}}', say: '$\\log K$ is the power of ten in $K$, so the reaction runs nearly to completion.' }
        ]
      }
    },
    prompt: 'What is $\\log K$, to the nearest whole number, for zinc reacting with silver ions?',
    widget,
    entry: { id: 'logk', label: '$\\log K$', unit: '' },
    table: cellTable({
      fixtures: [
        rigFixture('rig', { x: 38, y: 44 }, { left: S7.anode, right: S7.cathode, equation: true, w: 70, title: 'Zinc with silver' }),
        plaqueFixture('plate', 'Helpful Information', { x: 116, y: 16 }, ['At $25\\,^\\circ\\text{C}$: $\\frac{2.303\\,RT}{F} = 0.0592\\text{ V}$'], { w: 74 })
      ]
    }, { w: 156, h: 88 }),
    hints: [
      'Look at the cell\'s voltage after pressing Run, the balanced equation, and the Helpful Information plate.',
      'Compare the charges on the ions in the printed equation to see how many electrons it moves.',
      'Follow the worked case in the briefing using this cell\'s $n$ and $E^\\circ$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'logk');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number in the field first.' };
      const E0 = cellE0(S7.cathode, S7.anode); const n = electronsMoved(S7.cathode, S7.anode);
      const want = logK(E0, n);
      if (Math.abs(v - want) <= 0.8 + 1e-9) return { ok: true };
      const near = x => Math.abs(v - x) <= 0.03 * Math.abs(x);
      if (near(logK(E0, 1))) return { ok: false, msg: 'That counts one electron, but each zinc atom loses 2 electrons ($n = 2$).' };
      if (near(lnKof(E0, n))) return { ok: false, msg: 'That is the natural log ($\\ln K$); dividing by 0.0592 gives base-10 $\\log K$.' };
      if (!rigRead({ fixtures: state.table.fixtures }, 'rig').now) return { ok: false, msg: 'Press Run on the cell first to read its voltage.' };
      return { ok: false, msg: `This cell reads ${voltText(cellE0(S7.cathode, S7.anode))} V with $n = ${electronsMoved(S7.cathode, S7.anode)}$, which does not give $\\log K = ${fmt(v, 0)}$.` };
    },
    get reward() {
      const E0 = cellE0(S7.cathode, S7.anode); const n = electronsMoved(S7.cathode, S7.anode);
      return {
        log: 'A large cell voltage means the reaction goes almost to completion.',
        title: 'Voltage and $K$',
        body: `With $n = ${n}$ electrons and $E^\\circ = ${fmt(E0, 2)}\\text{ V}$, $\\log K = ${fmt(logK(E0, n), 1)}$ ($K \\approx 10^{53}$). A large voltage means the reaction runs nearly to completion.`,
        math: {
          find: '$\\log K$ for zinc reacting with silver ions',
          key: LOGK_KEY,
          steps: [
            { tex: '\\log K = \\frac{n E^\\circ}{0.0592}', say: 'Same rule as the example.' },
            { tex: `\\log K = \\frac{(\\hl{${n}})(\\hl{${fmt(E0, 2)}})}{0.0592}`, say: `Each zinc atom gives up ${n} electrons, and this cell reads ${fmt(E0, 2)} V.` },
            { tex: `\\log K = \\frac{\\hl{${fmt(n * E0, 2)}}}{0.0592} = \\hl{${fmt(logK(E0, n), 1)}}`, say: 'Multiply the top, then divide.' },
            { tex: `K \\approx 10^{\\hl{${Math.round(logK(E0, n))}}}`, say: 'Round to the nearest whole power of ten. A bigger voltage than zinc–copper gives a far bigger $K$.' }
          ]
        }
      };
    }
  }
];

attachScenes(STAGES, {
  skip: [0, 1, 2, 4, 5], demos: { 3: 'running' },
  own: {
    3: { rect: { x: 80, y: 72, w: 154, h: 60 } },
    6: { rect: { x: 116, y: 58, w: 74, h: 52 } }
  }
});

/** The zinc–copper cell at a setting, from the rig's own planner (stage 5 reward). */
function rigAtZnCu(scale) {
  const V = cellE0('cu', 'zn'); const n = electronsMoved('zn', 'cu') * scale;
  return { V, kJ: -deltaG0(V, n) };
}
const lnKof = (E0, n) => logK(E0, n) * Math.LN10;

export const DEBRIEF = {
  title: 'Cell Potential',
  body: 'Voltage is energy per electron, so it depends on the two metals, not how much metal reacts. A cell\'s voltage sets both the energy released ($\\Delta G^\\circ$) and how far the reaction goes ($K$).'
};

export const SOLUTIONS = [
  [...S1_METALS.map(m => put(`e-${m}`, SEAT)), ...S1_WANT.map((m, i) => put(`e-${m}`, `rail:${i}`))],
  [put('e-mg', SEAT), put('e-ag', SEAT), typed('e', fmt(cellE0('ag', 'mg'), 2))],
  [...S3_CELLS.filter(([, l, r]) => cellE0(r, l) > 0).map(([id]) => dial(id, 'mark', 1)), ...S3_CELLS.map(([id]) => run(id))],
  [put('same', 'slot:guess')],
  [run('rig'), dial('rig', 'scale', 2), run('rig'), put('sameDouble', 'slot:ans')],
  [run('rig'), typed('kj', fmt(-deltaG0(cellE0('cu', 'mg'), 2), 0))],
  [run('rig'), typed('logk', fmt(logK(cellE0('ag', 'zn'), 2), 0))]
];

export const MISSES = [
  [put('e-mg', SEAT), put('e-zn', SEAT), ...['mg', 'zn', 'ag', 'cu'].map((m, i) => put(`e-${m}`, `rail:${i}`))],
  [put('e-mg', SEAT), put('e-ag', SEAT), typed('e', '-1.57')],
  [dial('rb', 'mark', 1), dial('rc', 'mark', 1), run('ra'), run('rb'), run('rc'), run('rd')],
  [],
  [run('rig'), dial('rig', 'scale', 2), run('rig'), put('bothDouble', 'slot:ans')],
  [typed('kj', '261')],
  [typed('logk', '26')]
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

export const CHECKS = { S1_METALS, S1_WANT, S3_CELLS, S6, S7, TOL_V, GUESS };

attachCloseUps(STAGES, {
  0: () => ladderFixture('close', { x: 131, y: 31 }, { of: 'board', w: 68, h: 56 }),
  1: () => ladderFixture('close', { x: 130, y: 44 }, { of: 'board', drop: false, w: 64, h: 82 }),
  2: () => ladderFixture('close', { x: 145, y: 50 }, { of: ['ra', 'rb', 'rc', 'rd'], w: 74, h: 96 }),
  4: () => ladderFixture('close', { x: 124, y: 49 }, { of: 'rig', energy: true, w: 82, h: 74 }),
  5: () => ladderFixture('close', { x: 115, y: 56 }, { of: 'rig', w: 72, h: 48 })
});
