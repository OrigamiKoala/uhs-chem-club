/**
 * Unit 10 · Bench 2 — Balancing Redox Reactions (q2-activity)
 *
 * Complete step-by-step redox balancing in acidic and basic solution using Kettle-style inline + / − equation boards
 * (zero dials, full drawn reactions, live Reactants vs. Products atom and charge ledger):
 *
 *   1  PREDICT: when zinc loses two electrons in copper(II) solution, where do they go?
 *   2  simple half-reactions: Zn -> Zn²⁺ + 2 e⁻ and Cu²⁺ + 2 e⁻ -> Cu (testing Stage 1) -> half-reaction
 *   3  conservation of electrons: electrons can't disappear (emitted = absorbed, Al + Cu²⁺)
 *   4  acid step 1: balancing oxygen atoms with H₂O (NO₃⁻ -> NO)
 *   5  acid step 2: balancing hydrogen with H⁺ and charge with e⁻ (NO₃⁻ -> NO + 2 H₂O)
 *   6  full half-reaction in acid: MnO₄⁻ -> Mn²⁺ (O with H₂O, H with H⁺, charge with e⁻)
 *   7  joining two halves in acid: MnO₄⁻ + 5 Fe²⁺ (emitted = absorbed)
 *   8  converting acid to base: add OH⁻ to both sides to neutralize H⁺ and cancel H₂O (MnO₄⁻ -> MnO₂)
 *   9  full half-reaction in base: ClO⁻ -> Cl⁻
 *
 * Every figure is computed by `engine/celldata.js` and `engine/celldata-q1.js`.
 * This quest pays no XP, writes no Submission, and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { cellTable, note, pieceIn } from '../../table/kits/cell.js';
import { ledgerFixture, tallyFixture, halfOf } from '../../table/kits/cell-ledger.js';
import { microFixture } from '../../table/kits/cell-ox.js';
import { sceneFixture } from '../../table/kits/cell-scene.js';
import { faceFixture } from '../../table/kits/cell-face.js';
import { mno4Fixture } from '../../table/kits/cell-mno4.js';
import { attachScenes } from '../../table/kits/cell-attach.js';
import { attachCloseUps } from '../../table/kits/cell-close.js';
import {
  HALF, bare, oxText, firstOff, matchedHalves, overall, equationText
} from '../../engine/celldata-q1.js';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bhalf-reactions?\b/i, introducedAt: 2 }
];

/** Built quests whose words this bench uses (oxidation, reduction, redox, oxidation numbers from Bench 1). */
export const BUILDS_ON = ['unit10/q1-halves'];

export function toolNoteFor() { return null; }

const SPEAKER = 'Vess';
const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit10/q2-activity';

const GUESS = {
  free: 'They float free in the water',
  gone: 'They disappear',
  same: 'The copper ions take all of them',
  fewer: 'The copper ions take only some of them'
};

const guessLine = (sentence, g) => (g && GUESS[g] ? `You predicted "${GUESS[g]}". ${sentence}` : sentence);
const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });

const S6_ROWS = ['Mn', 'O', 'H', 'charge'];
const S8_ROWS = ['Mn', 'O', 'H', 'charge'];
const S9_ROWS = ['Cl', 'O', 'H', 'charge'];

/* ---------------------------------------------------------------- stages */

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Where They Go',
    choice: { slot: 'guess', options: ['free', 'gone', 'same', 'fewer'] },
    predict: true,
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'From Bench 1',
          body: 'In Bench 1, you saw that zinc atoms lose 2 electrons while copper(II) ions ($\\ce{Cu^{2+}}$, the $+2$ ion of copper) gain electrons in a redox reaction.'
        },
        {
          title: 'Before We Balance',
          body: 'Before balancing full redox equations, predict what happens to all the electrons that leave the zinc strip in copper(II) solution.'
        }
      ],
      body: 'In Bench 1, zinc lost 2 electrons while $\\ce{Cu^{2+}}$ gained electrons. Predict what happens to those electrons after they leave the zinc strip.'
    },
    prompt: 'Predict: When each zinc atom loses two electrons in copper(II) solution, where do they go?',
    widget,
    table: cellTable({
      pieces: [
        note('free', GUESS.free, { x: 26, y: 10 }),
        note('gone', GUESS.gone, { x: 76, y: 10 }),
        note('same', GUESS.same, { x: 26, y: 29 }),
        note('fewer', GUESS.fewer, { x: 76, y: 29 })
      ],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 132, y: 20 }, size: { w: 46, h: 16 } }] }
    }, { w: 160, h: 106 }),
    hints: [
      'Look at the zinc strip and the copper(II) ions in the 3D beaker.',
      'Think about what particles are present to receive the electrons that zinc loses.',
      'Consider whether electrons can vanish or float alone, or if another ion must absorb them.'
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
      body: 'Next, split the reaction into two half-reactions and balance the electrons on both sides.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's1-halves',
    title: 'Writing Half-Reactions',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Two Half-Reactions',
          body: 'To test your prediction, split the reaction into two half-reactions (one tracks oxidation, the other reduction): $\\ce{Zn -> Zn^{2+}}$ and $\\ce{Cu^{2+} -> Cu}$.'
        },
        {
          title: 'Balancing Charge',
          body: 'Each electron ($\\ce{e-}$) carries a charge of $-1$. Use the `+` and `−` buttons to add electrons to the more positive side until total charge matches on both sides.'
        }
      ],
      body: 'Splitting a redox reaction into an oxidation half-reaction and a reduction half-reaction makes every electron visible. Add electrons ($-1$ each) until total charge matches on both sides.'
    },
    get prompt() { return guessLine('How many electrons balance each half-reaction?', recall(QUEST_KEY)); },
    widget,
    table: cellTable({
      fixtures: [
        ledgerFixture('hz', { x: 41, y: 24 }, {
          title: 'Zinc half-reaction',
          base: bare(HALF.zn()),
          rows: ['charge'],
          w: 76,
          free: [{ dial: 'eL', kind: 'e', side: 'left', max: 4 }, { dial: 'eR', kind: 'e', side: 'right', max: 4 }]
        }),
        ledgerFixture('hc', { x: 121, y: 24 }, {
          title: 'Copper half-reaction',
          base: bare(HALF.cu()),
          rows: ['charge'],
          w: 76,
          free: [{ dial: 'eL', kind: 'e', side: 'left', max: 4 }, { dial: 'eR', kind: 'e', side: 'right', max: 4 }]
        })
      ]
    }, { w: 162, h: 96 }),
    hints: [
      'Use the `+` and `−` buttons next to `e⁻` on each half-reaction card to adjust electrons.',
      'Compare total charge on the Reactants side and the Products side of each half-reaction.',
      'Each electron adds a −1 charge, so add electrons to the more positive side until both sides match.'
    ],
    check(state) {
      const t = state.table;
      const hz = halfOf(t.fixtures.hz); const hc = halfOf(t.fixtures.hc);
      if (!hz.eLeft && !hz.eRight && !hc.eLeft && !hc.eRight) return { ok: false, notYet: true, msg: 'Use the + buttons to add electrons to each half-reaction.' };
      const cards = [['Zinc', hz, 'right', 'left'], ['Copper', hc, 'left', 'right']];
      for (const [name, h, good, bad] of cards) {
        const row = firstOff(h, ['charge']);
        if (row) return { ok: false, msg: `The ${name.toLowerCase()} half-reaction has charge ${oxText(row.left)} on the reactants side and ${oxText(row.right)} on the products side.` };
        const e = { left: h.eLeft, right: h.eRight };
        if (e[bad]) return { ok: false, msg: `The ${name.toLowerCase()} half-reaction has extra electrons on both sides; keep electrons on one side only.` };
      }
      return { ok: true };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const verdict = g === 'same' ? 'As you predicted, the' : g ? 'Unlike your prediction, the' : 'The';
      return {
        log: 'Zinc emitted 2 electrons and copper(II) absorbed 2 electrons.',
        title: 'Half-Reactions',
        body: `${verdict} 2 electrons zinc emitted went directly to copper(II) as $\\ce{Zn -> Zn^{2+} + 2 e-}$ (oxidation) and $\\ce{Cu^{2+} + 2 e- -> Cu}$ (reduction).`
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's2-match',
    title: 'Electrons Cannot Disappear',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Unequal Half-Reactions',
          body: 'In Stage 2, zinc lost (emitted) 2 electrons and copper(II) gained (absorbed) 2, so they matched right away. Here, aluminum emits 3 electrons while copper(II) absorbs only 2.'
        },
        {
          title: 'Scaling to Match',
          body: 'Because electrons cannot disappear or pile up in solution, emitted electrons must equal absorbed electrons. Multiply each whole half-reaction until both totals match.'
        }
      ],
      body: 'Because electrons cannot disappear or pile up in solution, emitted electrons must equal absorbed electrons. Scale both half-reactions until their totals match.'
    },
    prompt: 'How many times must each half-reaction run so electrons emitted equal electrons absorbed?',
    widget,
    table: cellTable({
      fixtures: [
        ledgerFixture('ha', { x: 42, y: 19 }, {
          title: 'Aluminum oxidation',
          base: HALF.al(),
          mult: 4,
          w: 78
        }),
        ledgerFixture('hb', { x: 124, y: 19 }, {
          title: 'Copper reduction',
          base: HALF.cu(),
          mult: 4,
          w: 78
        }),
        tallyFixture('tl', { x: 38, y: 65 }, ['ha', 'hb'], { w: 68 }),
        sceneFixture('scene', { x: 118, y: 66 }, { watch: ['ha', 'hb'], w: 88, h: 56, title: 'Electrons emitted vs. absorbed' })
      ]
    }, { w: 166, h: 98 }),
    hints: [
      'Use the `+` and `−` multiplier buttons in front of each half-reaction and watch the Electron balance box.',
      'Compare the electrons emitted by one run of aluminum with the electrons absorbed by one run of copper.',
      'Scale both halves to the smallest shared multiple so total emitted equals total absorbed.'
    ],
    check(state) {
      const t = state.table;
      const a = halfOf(t.fixtures.ha); const b = halfOf(t.fixtures.hb);
      if (a.eRight === b.eLeft) return { ok: true };
      return { ok: false, msg: `Aluminum emits ${a.eRight} electrons while copper absorbs ${b.eLeft}.` };
    },
    get reward() {
      const al = HALF.al(); const cu = HALF.cu();
      const m = matchedHalves(al, cu);
      const o = overall(al, m.a, cu, m.b);
      return {
        log: 'Aluminum and copper matched at 6 electrons emitted and 6 absorbed.',
        title: 'Conserving Electrons',
        body: `Running aluminum ${m.a} times and copper ${m.b} times matches ${m.electrons} electrons emitted and ${m.electrons} absorbed, giving ${equationText(o.left, o.right)}.`,
        math: {
          find: 'how many times each half-reaction runs so electrons emitted equal electrons absorbed',
          steps: [
            { tex: `\\ce{Al} \\text{ emits } \\hl{${al.eRight}}\\,\\ce{e-}, \\qquad \\ce{Cu^{2+}} \\text{ absorbs } \\hl{${cu.eLeft}}\\,\\ce{e-}`, say: 'Read the electrons emitted and absorbed in one run of each half.' },
            { tex: `\\text{smallest shared multiple of } ${al.eRight} \\text{ and } ${cu.eLeft} = \\hl{${m.electrons}}`, say: 'Electrons cannot disappear, so both halves must move the same total.' },
            { tex: `\\text{Al: } \\hl{${m.a}} \\times ${al.eRight} = ${m.electrons}, \\qquad \\text{Cu: } \\hl{${m.b}} \\times ${cu.eLeft} = ${m.electrons}`, say: `Scale aluminum by ${m.a} and copper by ${m.b} so 6 electrons cancel cleanly.` }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's3-oxygen',
    title: 'Balancing Oxygen with Water',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Where Does Extra Oxygen Go?',
          body: 'In Stages 2 and 3, only metals and electrons appeared. Many polyatomic ions also carry oxygen atoms that are missing on the other side, like $\\ce{NO3- -> NO}$.'
        },
        {
          title: 'Balancing in Water',
          body: 'Because atoms cannot disappear and the reaction happens in water, extra oxygen atoms end up in $\\ce{H2O}$ molecules. Add $\\ce{H2O}$ to the side with fewer oxygens first; we will balance the added H atoms next.'
        }
      ],
      body: 'Because atoms cannot vanish and this reaction happens in water, balance missing oxygen atoms by adding $\\ce{H2O}$ to the side with fewer oxygens.'
    },
    prompt: 'How many $\\ce{H2O}$ molecules balance the oxygen atoms in $\\ce{NO3- -> NO}$?',
    widget,
    table: cellTable({
      fixtures: [
        ledgerFixture('hn', { x: 76, y: 24 }, {
          title: 'Step 1: Balance Oxygen (Nitrate half-reaction)',
          base: { left: { NO3: 1 }, right: { NO: 1 }, eLeft: 0, eRight: 0 },
          rows: ['N', 'O'],
          w: 144,
          free: [
            { dial: 'wL', kind: 'sp', species: 'H2O', side: 'left', max: 5 },
            { dial: 'wR', kind: 'sp', species: 'H2O', side: 'right', max: 5 }
          ]
        }),
        microFixture('micro', { x: 76, y: 69 }, {
          title: '3D Nitrate Ion (NO₃⁻)',
          mode: 'molecule',
          mol: 'NO3',
          w: 144, h: 40
        })
      ]
    }, { w: 152, h: 94 }),
    hints: [
      'Look at the O count row under the reaction.',
      'Compare the number of oxygen atoms in $\\ce{NO3-}$ on the left with $\\ce{NO}$ on the right.',
      'Each $\\ce{H2O}$ adds 1 oxygen atom, so add water to the side with fewer oxygens until both sides match.'
    ],
    check(state) {
      const h = halfOf(state.table.fixtures.hn);
      if (!h.left.H2O && !h.right.H2O) return { ok: false, notYet: true, msg: 'Use the + button to add H₂O where oxygen is missing.' };
      const off = firstOff(h, ['N', 'O']);
      if (off) return { ok: false, msg: `The ${off.label} row reads ${off.left} on reactants and ${off.right} on products.` };
      if (h.left.H2O && h.right.H2O) return { ok: false, msg: 'Water is on both sides; keep H₂O on one side only.' };
      return { ok: true };
    },
    reward: {
      log: 'Adding 2 H₂O to the products side balanced all 3 oxygen atoms.',
      title: 'Oxygen Balanced with Water',
      body: '$\\ce{NO3- -> NO + 2 H2O}$ balances both N (1 each) and O (3 each). Next, we balance the 4 hydrogen atoms that water introduced.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's4-hydrogen',
    title: 'Hydrogen with H⁺ and Charge with e⁻',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Acidic Solution',
          body: 'Adding $2\\,\\ce{H2O}$ in Stage 4 introduced 4 hydrogen atoms on the right (products) side. An acidic solution is water containing plentiful dissolved $\\ce{H+}$ ions (a bare $+$ or $-$ charge means $+1$ or $-1$).'
        },
        {
          title: 'Finishing in Acid',
          body: 'Balance hydrogen atoms by adding $\\ce{H+}$ to the side with fewer hydrogens. Then balance total charge by adding electrons ($\\ce{e-}$) to the more positive side.'
        }
      ],
      body: 'An acidic solution holds plentiful $\\ce{H+}$ ions. Balance hydrogen by adding $\\ce{H+}$, then balance total charge by adding electrons ($\\ce{e-}$).'
    },
    prompt: 'How many $\\ce{H+}$ ions and electrons balance $\\ce{NO3- -> NO + 2 H2O}$ in acid?',
    widget,
    table: cellTable({
      fixtures: [
        ledgerFixture('hn', { x: 78, y: 28 }, {
          title: 'Step 2 & 3: Balance H and Charge (in Acid)',
          base: { left: { NO3: 1 }, right: { NO: 1, H2O: 2 }, eLeft: 0, eRight: 0 },
          rows: ['N', 'O', 'H', 'charge'],
          w: 148,
          free: [
            { dial: 'hL', kind: 'sp', species: 'H+', side: 'left', max: 8 },
            { dial: 'eL', kind: 'e', side: 'left', max: 6 },
            { dial: 'eR', kind: 'e', side: 'right', max: 6 }
          ]
        }),
        microFixture('micro', { x: 78, y: 76 }, {
          title: '3D Nitrate Ion (NO₃⁻)',
          mode: 'molecule',
          mol: 'NO3',
          w: 148, h: 38
        })
      ]
    }, { w: 156, h: 100 }),
    hints: [
      'Look at the H row first, then the Charge row after H balances.',
      'Count the hydrogen atoms inside the water molecules on the products side.',
      'Once H matches on both sides, add electrons ($-1$ each) to the more positive side until the charges match.'
    ],
    check(state) {
      const h = halfOf(state.table.fixtures.hn);
      if (!h.left['H+'] && !h.eLeft && !h.eRight) return { ok: false, notYet: true, msg: 'Use the + buttons to add H⁺ and electrons.' };
      const off = firstOff(h, ['N', 'O', 'H', 'charge']);
      if (off) {
        const fmtV = v => (off.label === 'charge' ? oxText(v) : String(v));
        return { ok: false, msg: `The ${off.label} row reads ${fmtV(off.left)} on reactants and ${fmtV(off.right)} on products.` };
      }
      if (h.eLeft && h.eRight) return { ok: false, msg: 'Electrons appear on both sides; keep electrons on one side only.' };
      return { ok: true };
    },
    get reward() {
      const h = HALF.no3();
      return {
        log: 'Four H⁺ and three electrons balanced the nitrate half-reaction in acid.',
        title: 'Balanced in Acid',
        body: `${equationText(h.left, h.right, h.eLeft, h.eRight)}. Every atom and total charge (0 on each side) now match.`,
        math: {
          find: 'the balanced half-reaction for $\\ce{NO3- -> NO}$ in acid',
          steps: [
            { tex: '\\ce{NO3- -> NO + 2 H2O}', say: 'Oxygen is already balanced with 2 water molecules on the right.' },
            { tex: '\\hl{4}\\,\\ce{H+} + \\ce{NO3- -> NO + 2 H2O}', say: 'Two waters hold 4 H atoms, so add 4 $\\ce{H+}$ to the left.' },
            { tex: '\\text{charge: left } 4(+1) + (-1) = \\hl{+3}, \\quad \\text{right } \\hl{0}', say: 'Sum the charges on each side.' },
            { tex: '\\ce{4 H+ + NO3-} + \\hl{3}\\,\\ce{e-} \\ce{-> NO + 2 H2O}', say: 'Add 3 electrons to the left so both sides have charge 0.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's5-permanganate',
    title: 'Permanganate in Acid',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Back to Permanganate',
          body: 'In Bench 1 Stage 3, you found that manganese is $+7$ in $\\ce{MnO4-}$, and here it drops to $+2$ in $\\ce{Mn^{2+}}$.'
        },
        {
          title: 'All Three Acid Steps',
          body: 'Combine Stages 4 and 5 on this ion. Balance oxygen with $\\ce{H2O}$, hydrogen with $\\ce{H+}$, and total charge with $\\ce{e-}$.'
        }
      ],
      body: 'Combine the acid steps on permanganate ($\\ce{Mn}$ goes from $+7$ to $+2$). Balance O with $\\ce{H2O}$, H with $\\ce{H+}$, and charge with $\\ce{e-}$.'
    },
    prompt: 'Balance the permanganate half-reaction ($\\ce{MnO4- -> Mn^{2+}}$) in acidic solution.',
    widget,
    table: cellTable({
      fixtures: [
        ledgerFixture('hm', { x: 78, y: 42 }, {
          title: 'Permanganate half-reaction (in Acid)',
          base: { left: { MnO4: 1 }, right: { 'Mn2+': 1 }, eLeft: 0, eRight: 0 },
          rows: S6_ROWS,
          w: 146,
          free: [
            { dial: 'hL', kind: 'sp', species: 'H+', side: 'left', max: 10 },
            { dial: 'eL', kind: 'e', side: 'left', max: 8 },
            { dial: 'wR', kind: 'sp', species: 'H2O', side: 'right', max: 6 }
          ]
        })
      ]
    }, { w: 156, h: 112 }),
    hints: [
      'Work down the count rows in order, balancing O first, then H, then Charge.',
      'Add $\\ce{H2O}$ to match the oxygens in $\\ce{MnO4-}$, then add $\\ce{H+}$ to match the hydrogens in that water.',
      'Once all atoms match, compare total charge on both sides and add electrons to the more positive side.'
    ],
    check(state) {
      const h = halfOf(state.table.fixtures.hm);
      if (!h.left['H+'] && !h.right.H2O && !h.eLeft) return { ok: false, notYet: true, msg: 'Use the + buttons to add H₂O, H⁺, and electrons.' };
      const off = firstOff(h, S6_ROWS);
      if (!off) return { ok: true };
      const n = v => (off.label === 'charge' ? oxText(v) : String(v));
      return { ok: false, msg: `The ${off.label} row reads ${n(off.left)} on reactants and ${n(off.right)} on products.` };
    },
    get reward() {
      const h = HALF.mn();
      return {
        log: 'Water, hydrogen ions and 5 electrons balanced permanganate in acid.',
        title: 'Permanganate Balanced',
        body: `${equationText(h.left, h.right, h.eLeft, h.eRight)}. Manganese drops from +7 to +2 by absorbing 5 electrons.`,
        math: {
          find: 'the balanced permanganate half-reaction in acidic solution',
          steps: [
            { tex: '\\ce{MnO4- -> Mn^{2+}} + \\hl{4}\\,\\ce{H2O}', say: 'Balance the 4 oxygen atoms with 4 $\\ce{H2O}$ on the right.' },
            { tex: '\\hl{8}\\,\\ce{H+} + \\ce{MnO4- -> Mn^{2+} + 4 H2O}', say: 'Balance the 8 hydrogen atoms with 8 $\\ce{H+}$ on the left.' },
            { tex: '\\text{charge: left } 8(+1) + (-1) = \\hl{+7}, \\quad \\text{right } \\hl{+2}', say: 'Compare total charge on each side.' },
            { tex: '\\ce{8 H+ + MnO4-} + \\hl{5}\\,\\ce{e-} \\ce{-> Mn^{2+} + 4 H2O}', say: 'Add 5 electrons to the left so $+7 - 5 = +2$, matching $\\ce{Mn^{2+}}$.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's6-join',
    title: 'Joining Two Halves in Acid',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Matching Your Permanganate Half',
          body: 'In Stage 6, you balanced permanganate, which absorbs 5 electrons per ion. Now pair it with iron(II) ($\\ce{Fe^{2+}}$) oxidation, where each $\\ce{Fe^{2+}}$ emits 1 electron to become $\\ce{Fe^{3+}}$.'
        },
        {
          title: 'No Electrons Left Over',
          body: 'Just like Stage 3, scale the half-reactions until electrons emitted equal electrons absorbed so the electrons cancel cleanly.'
        }
      ],
      body: 'To combine two balanced half-reactions, scale them until electrons emitted equal electrons absorbed, so no electrons are left over.'
    },
    prompt: 'How many times must the iron(II) half-reaction run so electrons emitted equal electrons absorbed?',
    widget,
    table: cellTable({
      fixtures: [
        ledgerFixture('hm', { x: 49, y: 19 }, {
          title: 'Permanganate reduction',
          base: HALF.mn(),
          mult: 3,
          w: 92
        }),
        ledgerFixture('hf', { x: 135, y: 19 }, {
          title: 'Iron(II) oxidation',
          base: HALF.fe(),
          mult: 6,
          w: 74
        }),
        tallyFixture('tl', { x: 38, y: 66 }, ['hm', 'hf'], { w: 68 }),
        sceneFixture('scene', { x: 122, y: 66 }, { watch: ['hm', 'hf'], w: 94, h: 56, title: 'Electrons emitted vs. absorbed' })
      ]
    }, { w: 174, h: 98 }),
    hints: [
      'Watch the Electron balance box as you adjust the multiplier `+` and `−` buttons.',
      'Compare how many electrons one permanganate ion absorbs with how many one iron(II) ion emits.',
      'Scale the iron(II) half-reaction until total emitted electrons match total absorbed electrons.'
    ],
    check(state) {
      const t = state.table;
      const m = halfOf(t.fixtures.hm); const f = halfOf(t.fixtures.hf);
      if (m.eLeft === f.eRight) return { ok: true };
      return { ok: false, msg: `Iron emits ${f.eRight} electron${f.eRight === 1 ? '' : 's'} while permanganate absorbs ${m.eLeft}.` };
    },
    get reward() {
      const mn = HALF.mn(); const fe = HALF.fe();
      const m = matchedHalves(mn, fe);
      const o = overall(fe, m.b, mn, m.a);
      return {
        log: 'Five iron(II) ions matched one permanganate ion.',
        title: 'Overall Redox Equation',
        body: `${m.electrons} $\\ce{e-}$ cancel on both sides, giving ${equationText(o.left, o.right)}. Both sides have total charge +${o.charge.left}.`,
        math: {
          find: 'how many iron(II) ions react with one permanganate ion',
          steps: [
            { tex: `\\ce{MnO4-} \\text{ absorbs } \\hl{${mn.eLeft}}\\,\\ce{e-}, \\qquad \\ce{Fe^{2+}} \\text{ emits } \\hl{${fe.eRight}}\\,\\ce{e-}`, say: 'Read the electrons in each balanced half-reaction.' },
            { tex: `${m.a} \\times ${mn.eLeft} = ${m.electrons}, \\qquad \\hl{${m.b}} \\times ${fe.eRight} = ${m.electrons}`, say: `Scale the iron(II) half by ${m.b} so electrons emitted equal electrons absorbed.` },
            { tex: '\\ce{MnO4- + 8 H+ + }\\hl{5}\\,\\ce{Fe^{2+} -> Mn^{2+} + 4 H2O + }\\hl{5}\\,\\ce{Fe^{3+}}', say: 'Add both halves and cancel the 5 electrons.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's7-base-convert',
    title: 'Converting Acid to Base',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Basic Solution',
          body: 'A basic solution holds plentiful hydroxide ions ($\\ce{OH-}$) instead of free $\\ce{H+}$. Whenever $\\ce{H+}$ meets $\\ce{OH-}$, they combine into neutral water ($\\ce{H2O}$).'
        },
        {
          title: 'Neutralizing Both Sides',
          body: 'In basic solution, permanganate forms solid $\\ce{MnO2}$ instead of $\\ce{Mn^{2+}}$, so we balance in acid first (3 electrons) as a temporary step. Add as many $\\ce{OH-}$ to both sides as there are $\\ce{H+}$ ions to neutralize them (turn $\\ce{H+}$ into $\\ce{H2O}$), then cancel extra $\\ce{H2O}$.'
        }
      ],
      body: 'A basic solution holds plentiful $\\ce{OH-}$ instead of free $\\ce{H+}$. Add one $\\ce{OH-}$ to both sides for every $\\ce{H+}$ (forming $\\ce{H2O}$), then cancel extra $\\ce{H2O}$ from both sides.',
      worked: {
        find: 'the basic-solution form of $\\ce{NO2- + 2 H+ + e- -> NO + H2O}$',
        steps: [
          { tex: '\\ce{NO2- + 2 H+ + }\\hl{2\\,OH-}\\ce{ + e- -> NO + H2O + }\\hl{2\\,OH-}', say: 'Add 2 $\\ce{OH-}$ to both sides so atoms and charge stay balanced.' },
          { tex: '\\ce{NO2- + }\\hl{2\\,H2O}\\ce{ + e- -> NO + H2O + 2 OH-}', say: 'Combine $2\\,\\ce{H+} + 2\\,\\ce{OH-}$ into $2\\,\\ce{H2O}$ on the left.' },
          { tex: '\\ce{NO2- + }\\hl{\\ce{H2O}}\\ce{ + e- -> NO + 2 OH-}', say: 'Cancel 1 $\\ce{H2O}$ from each side, leaving no free $\\ce{H+}$.' }
        ]
      }
    },
    prompt: 'Convert $\\ce{MnO4- + 4 H+ + 3 e- -> MnO2 + 2 H2O}$ from acid into basic solution.',
    widget,
    table: cellTable({
      fixtures: [
        ledgerFixture('hb', { x: 78, y: 30 }, {
          title: 'Permanganate to MnO₂ (in Base)',
          base: { left: { MnO4: 1 }, right: { MnO2: 1 }, eLeft: 3, eRight: 0 },
          note: 'Acid form:  MnO₄⁻ + 4 H⁺ + 3 e⁻ → MnO₂ + 2 H₂O',
          rows: S8_ROWS,
          w: 150,
          free: [
            { dial: 'wL', kind: 'sp', species: 'H2O', side: 'left', max: 6 },
            { dial: 'ohR', kind: 'sp', species: 'OH-', side: 'right', max: 6 }
          ]
        }),
        microFixture('micro', { x: 78, y: 80 }, {
          title: '3D Permanganate Ion (MnO₄⁻)',
          mode: 'molecule',
          mol: 'MnO4Known',
          w: 150, h: 38
        })
      ]
    }, { w: 158, h: 104 }),
    hints: [
      'Read the Acid form line and use the `+` and `−` buttons to set $\\ce{H2O}$ and $\\ce{OH-}$.',
      'Compare how many $\\ce{H+}$ ions must be neutralized with $\\ce{OH-}$, and how many waters then stand on each side.',
      'Follow the $\\ce{NO2-}$ example by turning $\\ce{H+}$ into $\\ce{H2O}$ and cancelling the smaller water count from both sides.'
    ],
    check(state) {
      const h = halfOf(state.table.fixtures.hb);
      if (!h.left.H2O && !h.right['OH-']) return { ok: false, notYet: true, msg: 'Use the + buttons to set H₂O and OH⁻ in basic solution.' };
      const off = firstOff(h, S8_ROWS);
      if (!off) return { ok: true };
      const n = v => (off.label === 'charge' ? oxText(v) : String(v));
      return { ok: false, msg: `The ${off.label} row reads ${n(off.left)} on reactants and ${n(off.right)} on products.` };
    },
    get reward() {
      const h = HALF.mnBase();
      return {
        log: 'Neutralizing 4 H⁺ with 4 OH⁻ and cancelling 2 H₂O balanced the half in base.',
        title: 'Balancing in Basic Solution',
        body: `${equationText(h.left, h.right, h.eLeft, h.eRight)}. Adding $\\ce{OH-}$ to neutralize $\\ce{H+}$ and cancelling extra water converts any acid half-reaction into base.`,
        math: {
          find: 'the basic-solution form of $\\ce{MnO4- + 4 H+ + 3 e- -> MnO2 + 2 H2O}$',
          steps: [
            { tex: '\\ce{MnO4- + 4 H+ + }\\hl{4\\,OH-}\\ce{ + 3 e- -> MnO2 + 2 H2O + }\\hl{4\\,OH-}', say: 'Add 4 $\\ce{OH-}$ to both sides to match the 4 $\\ce{H+}$.' },
            { tex: '\\ce{MnO4- + }\\hl{4\\,H2O}\\ce{ + 3 e- -> MnO2 + 2 H2O + 4 OH-}', say: 'On the left, $4\\,\\ce{H+} + 4\\,\\ce{OH-}$ combine into $4\\,\\ce{H2O}$.' },
            { tex: '\\ce{MnO4- + }\\hl{2\\,H2O}\\ce{ + 3 e- -> MnO2 + 4 OH-}', say: 'Cancel $2\\,\\ce{H2O}$ from both sides. Charge is $-4$ on each side.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's8-base-full',
    title: 'Hypochlorite in Base',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Start in Acid',
          body: 'To balance hypochlorite ($\\ce{ClO-}$) in basic solution, first balance it in acid just like Stages 4–6 (O with $\\ce{H2O}$, H with $\\ce{H+}$, charge with $\\ce{e-}$).'
        },
        {
          title: 'Convert to Base',
          body: 'Then add as many $\\ce{OH-}$ to both sides as there are $\\ce{H+}$ ions to turn every $\\ce{H+}$ into $\\ce{H2O}$, and cancel extra $\\ce{H2O}$, just like Stage 8.'
        }
      ],
      body: 'Balance a brand-new half-reaction in base by balancing in acid first (O with $\\ce{H2O}$, H with $\\ce{H+}$, charge with $\\ce{e-}$), then neutralizing $\\ce{H+}$ with $\\ce{OH-}$ and cancelling extra water.'
    },
    prompt: 'Balance the hypochlorite half-reaction ($\\ce{ClO- -> Cl-}$) in basic solution.',
    widget,
    table: cellTable({
      fixtures: [
        ledgerFixture('hcl', { x: 78, y: 28 }, {
          title: 'Hypochlorite half-reaction (in Base)',
          base: { left: { 'ClO-': 1 }, right: { 'Cl-': 1 }, eLeft: 0, eRight: 0 },
          rows: S9_ROWS,
          w: 148,
          free: [
            { dial: 'wL', kind: 'sp', species: 'H2O', side: 'left', max: 4 },
            { dial: 'eL', kind: 'e', side: 'left', max: 4 },
            { dial: 'ohR', kind: 'sp', species: 'OH-', side: 'right', max: 6 }
          ]
        }),
        microFixture('micro', { x: 78, y: 76 }, {
          title: '3D Hypochlorite Ion (ClO⁻)',
          mode: 'molecule',
          mol: 'ClO',
          w: 148, h: 38
        })
      ]
    }, { w: 156, h: 100 }),
    hints: [
      'Use the `+` and `−` buttons and work in scratch steps, balancing the equation in acid first.',
      'Compare how many $\\ce{H2O}$, $\\ce{H+}$, and $\\ce{e-}$ appear in the acid form, then add that many $\\ce{OH-}$ to both sides.',
      'Cancel the overlapping water molecules and confirm Cl, O, H, and Charge all match in the count rows.'
    ],
    check(state) {
      const h = halfOf(state.table.fixtures.hcl);
      if (!h.left.H2O && !h.eLeft && !h.right['OH-']) return { ok: false, notYet: true, msg: 'Use the + buttons to add H₂O, electrons, and OH⁻.' };
      const off = firstOff(h, S9_ROWS);
      if (!off) return { ok: true };
      const n = v => (off.label === 'charge' ? oxText(v) : String(v));
      return { ok: false, msg: `The ${off.label} row reads ${n(off.left)} on reactants and ${n(off.right)} on products.` };
    },
    get reward() {
      const h = HALF.cloBase();
      return {
        log: 'Balanced hypochlorite reduction in basic solution.',
        title: 'Acid and Base Mastered',
        body: `${equationText(h.left, h.right, h.eLeft, h.eRight)}. In acid use $\\ce{H2O}$ and $\\ce{H+}$; in base neutralize $\\ce{H+}$ with $\\ce{OH-}$ and cancel extra water.`,
        math: {
          find: 'the balanced half-reaction for $\\ce{ClO- -> Cl-}$ in basic solution',
          steps: [
            { tex: '\\ce{ClO- + 2 H+ + 2 e- -> Cl- + H2O}', say: 'Balance in acid first with 1 $\\ce{H2O}$, 2 $\\ce{H+}$, and 2 $\\ce{e-}$.' },
            { tex: '\\ce{ClO- + }\\hl{2\\,H2O}\\ce{ + 2 e- -> Cl- + H2O + }\\hl{2\\,OH-}', say: 'Add $2\\,\\ce{OH-}$ to both sides so $2\\,\\ce{H+} + 2\\,\\ce{OH-} \\to 2\\,\\ce{H2O}$.' },
            { tex: '\\ce{ClO- + }\\hl{\\ce{H2O}}\\ce{ + }\\hl{2}\\,\\ce{e-} \\ce{-> Cl- + }\\hl{2}\\,\\ce{OH-}', say: 'Cancel 1 $\\ce{H2O}$ from both sides. Both sides have charge $-3$.' }
          ]
        }
      };
    }
  }
];

attachScenes(STAGES, {
  skip: [1, 2, 3, 4, 5, 6, 7, 8],
  demos: { 0: 'zn-in-cu' },
  own: { 0: { rect: { x: 80, y: 72, w: 154, h: 60 } } }
});

export const DEBRIEF = {
  title: 'Balancing Redox Reactions',
  body: 'Balance half-reactions step by step, using $\\ce{H2O}$ for oxygen, $\\ce{H+}$ for hydrogen, and $\\ce{e-}$ for charge. In base, add $\\ce{OH-}$ to neutralize $\\ce{H+}$ and cancel water, then scale both halves so electrons match.'
};

export const SOLUTIONS = [
  [put('same', 'slot:guess')],
  [dial('hz', 'eR', 2), dial('hc', 'eL', 2)],
  [dial('ha', 'k', matchedHalves(HALF.al(), HALF.cu()).a), dial('hb', 'k', matchedHalves(HALF.al(), HALF.cu()).b)],
  [dial('hn', 'wR', HALF.no3().right.H2O)],
  [dial('hn', 'hL', HALF.no3().left['H+']), dial('hn', 'eL', HALF.no3().eLeft)],
  [dial('hm', 'hL', HALF.mn().left['H+']), dial('hm', 'wR', HALF.mn().right.H2O), dial('hm', 'eL', HALF.mn().eLeft)],
  [dial('hf', 'k', matchedHalves(HALF.mn(), HALF.fe()).b)],
  [dial('hb', 'wL', HALF.mnBase().left.H2O), dial('hb', 'ohR', HALF.mnBase().right['OH-'])],
  [dial('hcl', 'wL', HALF.cloBase().left.H2O), dial('hcl', 'eL', HALF.cloBase().eLeft), dial('hcl', 'ohR', HALF.cloBase().right['OH-'])]
];

export const MISSES = [
  [],
  [dial('hz', 'eR', 1), dial('hc', 'eL', 2)],
  [dial('ha', 'k', 1), dial('hb', 'k', 2)],
  [dial('hn', 'wR', 1)],
  [dial('hn', 'hL', 2), dial('hn', 'eL', 3)],
  [dial('hm', 'eL', 5)],
  [dial('hf', 'k', 2)],
  [dial('hb', 'wL', 4), dial('hb', 'ohR', 4)],
  [dial('hcl', 'wL', 1), dial('hcl', 'eL', 1), dial('hcl', 'ohR', 2)]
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

export const CHECKS = { S5_ROWS: S6_ROWS, S7_ROWS: S8_ROWS, S8_ROWS: S9_ROWS, GUESS };

/* Smooth, labeled 3D close-ups beside the reaction boards on key stages. */
attachCloseUps(STAGES, {
  1: () => faceFixture('close', { x: 81, y: 71 }, { fixed: [{ metal: 'zn', ion: 'cu' }], w: 146, h: 42 }),
  5: () => mno4Fixture('close', { x: 78, y: 92 }, { of: 'hm', w: 112, h: 32 })
});
