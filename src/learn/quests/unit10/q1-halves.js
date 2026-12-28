/**
 * Unit 10 · Bench 1 — Oxidation Numbers & Redox (q1-halves)
 *
 * Close-up microscopic exploration of electron transfer, OIL RIG, oxidation numbers vs. ionic charge,
 * polyatomic ions (including MnO₄⁻), redox classification, and oxidizing/reducing agents.
 *
 *   1  electron transfer close-up (Zn + Cu²⁺) + OIL RIG                        -> oxidation, reduction, redox
 *   2  oxidation number vs. ionic charge: neutral molecules (H₂O example, CO₂) -> oxidation number
 *   3  oxidation numbers in polyatomic ions (SO₄²⁻ worked, Mn in MnO₄⁻)
 *   4  tracking oxidation numbers in Zn + CuSO₄ -> ZnSO₄ + Cu (spectators)
 *   5  PREDICT: when zinc loses two electrons, where do they go?
 *   6  oxidizing & reducing agents with OIL RIG transfer diagram (Cu + Ag⁺)    -> reducing agent, oxidizing agent
 *   7  identifying the oxidizing agent in a new reaction (Mg + Fe²⁺)
 *   8  sealed: classify four reactions (A–D) as redox or not
 *
 * Every figure is computed by `engine/celldata.js` and `engine/celldata-q1.js`.
 * This quest pays no XP, writes no Submission, and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember } from '../../engine/predict.js';
import { cellTable, note, pieceIn, plaqueFixture } from '../../table/kits/cell.js';
import { microFixture, pickGridFixture } from '../../table/kits/cell-ox.js';
import { faceFixture } from '../../table/kits/cell-face.js';
import { attachScenes } from '../../table/kits/cell-attach.js';
import {
  CARDS, SORT, cardReading, cardChanged, reactionStates, isRedox, movers, oxText
} from '../../engine/celldata-q1.js';
import { oxNumber } from '../../engine/celldata.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\boxidation\b(?! numbers?)/i, introducedAt: 1 },
  { term: /\breduction\b/i, introducedAt: 1 },
  { term: /\bredox\b/i, introducedAt: 1 },
  { term: /\boxidation numbers?\b/i, introducedAt: 2 },
  { term: /\breducing agents?\b/i, introducedAt: 6 },
  { term: /\boxidi[sz]ing agents?\b/i, introducedAt: 6 }
];

/** Built quests whose words this bench uses: none. */
export const BUILDS_ON = [];

export function toolNoteFor() { return null; }

const SPEAKER = 'Vess';
const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit10/q1-halves';

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });

const S1_OPTS = {
  znOx: 'Zn is oxidized; Cu²⁺ is reduced',
  cuOx: 'Cu²⁺ is oxidized; Zn is reduced',
  bothOx: 'Both Zn and Cu²⁺ are oxidized',
  neither: 'Neither gains or loses electrons'
};

const S4_CARDS = ['zinc', 'copper', 'sulfur', 'oxygen'];
const S4_ITEMS = [
  { label: 'Zn', sub: '0 → +2' },
  { label: 'Cu', sub: '+2 → 0' },
  { label: 'S (in SO₄²⁻)', sub: '+6 → +6' },
  { label: 'O (in SO₄²⁻)', sub: '−2 → −2' }
];

const GUESS = {
  free: 'They float free in the water',
  gone: 'They disappear',
  same: 'The copper ions take all of them',
  fewer: 'The copper ions take only some of them'
};

const S6_OPTS = {
  cuRed: 'Cu is the reducing agent; Ag⁺ is the oxidizing agent',
  agRed: 'Ag⁺ is the reducing agent; Cu is the oxidizing agent',
  bothRed: 'Both Cu and Ag⁺ are reducing agents',
  bothOx: 'Both Cu and Ag⁺ are oxidizing agents'
};

const S7_OPTS = {
  fe2: 'Fe²⁺',
  mg: 'Mg',
  mg2: 'Mg²⁺',
  fe: 'Fe'
};

const S8_CARDS = ['a', 'b', 'c', 'd'];
const S8_ITEMS = [
  { label: 'A', sub: 'Zn + CuSO₄ → ZnSO₄ + Cu' },
  { label: 'B', sub: 'AgNO₃ + NaCl → AgCl + NaNO₃' },
  { label: 'C', sub: 'Mg + 2 HCl → MgCl₂ + H₂' },
  { label: 'D', sub: 'NaOH + HCl → NaCl + H₂O' }
];

/* ---------------------------------------------------------------- stages */

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-transfer',
    title: 'Losing and Gaining Electrons',
    choice: { slot: 'ans', options: ['znOx', 'cuOx', 'bothOx', 'neither'] },
    briefing: {
      speaker: SPEAKER,
      parts: [
        { title: 'Electron Transfer', body: 'When a zinc atom meets a copper(II) ion ($\\ce{Cu^{2+}}$), electrons move from zinc to copper: zinc becomes $\\ce{Zn^{2+}}$ and copper becomes solid $\\ce{Cu}$.' },
        { title: 'OIL RIG', body: 'Remember OIL RIG: Oxidation Is Loss (of electrons), Reduction Is Gain (of electrons). Together, one losing and one gaining is a redox reaction.' }
      ],
      body: 'Remember OIL RIG: Oxidation Is Loss of electrons, and Reduction Is Gain of electrons.'
    },
    prompt: 'In this electron transfer between $\\ce{Zn}$ and $\\ce{Cu^{2+}}$, which particle is oxidized and which is reduced?',
    widget,
    table: cellTable({
      fixtures: [
        microFixture('micro', { x: 74, y: 42 }, {
          title: 'Microscopic view: Zn + Cu²⁺ → Zn²⁺ + Cu',
          mode: 'transfer',
          w: 140, h: 72,
          header: 'OIL RIG — Oxidation Is Loss · Reduction Is Gain',
          leftSym: 'Zn', leftCol: '#8f9ca4', leftSub: 'Zn loses 2 e⁻ → Zn²⁺',
          rightSym: 'Cu²⁺', rightCol: '#4f86a8', rightSub: 'Cu²⁺ gains 2 e⁻ → Cu',
          nE: 2, eLabel: '2 e⁻'
        })
      ],
      pieces: [
        note('znOx', S1_OPTS.znOx, { x: 26, y: 10 }),
        note('cuOx', S1_OPTS.cuOx, { x: 76, y: 10 }),
        note('bothOx', S1_OPTS.bothOx, { x: 26, y: 29 }),
        note('neither', S1_OPTS.neither, { x: 76, y: 29 })
      ],
      zones: { slots: [{ id: 'ans', label: 'Answer', at: { x: 132, y: 20 }, size: { w: 46, h: 16 } }] }
    }, { w: 148, h: 84 }),
    hints: [
      'Watch which way the amber electrons move between $\\ce{Zn}$ and $\\ce{Cu^{2+}}$ in the close-up.',
      'Compare the arrows with OIL RIG: losing electrons is oxidation, gaining electrons is reduction.',
      'Zinc gives away two electrons and copper(II) receives them, so match each to oxidation or reduction.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer first.' };
      if (card.id === 'znOx') return { ok: true };
      if (card.id === 'cuOx') return { ok: false, msg: 'Look at the arrow: electrons leave Zn and arrive at Cu²⁺, not the other way around.' };
      return { ok: false, msg: 'In the close-up, Zn loses 2 electrons while Cu²⁺ gains those 2 electrons.' };
    },
    reward: {
      log: 'Zinc lost electrons (oxidation) and copper(II) gained them (reduction).',
      title: 'OIL RIG and Redox',
      body: 'Zinc lost 2 electrons (oxidation) and $\\ce{Cu^{2+}}$ gained 2 electrons (reduction). Oxidation and reduction always happen together as a redox reaction.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-ox-charge',
    title: 'Oxidation Number vs. Charge',
    briefing: {
      speaker: SPEAKER,
      parts: [
        { title: 'Why Oxidation Numbers?', body: 'A one-atom ion like $\\ce{Zn^{2+}}$ has a real charge of +2, and a lone element like $\\ce{Zn}$ is 0. Neutral molecules like $\\ce{H2O}$ or $\\ce{CO2}$ have no overall charge, yet atoms share electrons unequally.' },
        { title: 'Assigning Numbers', body: 'An oxidation number tracks how electrons are assigned: oxygen is −2 and hydrogen is +1 in most compounds, and all oxidation numbers in a neutral molecule add up to 0.' }
      ],
      body: 'Oxidation numbers equal 0 for pure elements, equal ionic charge for one-atom ions, and add to 0 in neutral molecules (with O = −2, H = +1).'
    },
    prompt: 'What is the oxidation number of carbon in neutral $\\ce{CO2}$?',
    widget,
    entry: { id: 'ox', label: 'Oxidation number of C', unit: '' },
    table: cellTable({
      fixtures: [
        plaqueFixture('rules', 'Oxidation Rules', { x: 74, y: 15 }, [
          'Pure element = 0 (Zn) · One-atom ion = charge (Zn²⁺ = +2) · O = −2 · H = +1',
          'Neutral molecule sum = 0   (example H₂O: 2(+1) + (−2) = 0)'
        ], { w: 142 }),
        microFixture('micro', { x: 74, y: 60 }, {
          title: 'Close-up: Carbon dioxide (CO₂)',
          mode: 'molecule',
          mol: 'CO2',
          w: 142, h: 60,
          header: 'Each O is −2 · Overall charge is 0'
        })
      ]
    }, { w: 148, h: 94 }),
    hints: [
      'Look at the $\\ce{CO2}$ molecule and the Oxidation Rules plate on the right.',
      'Two oxygen atoms each carry −2, and the neutral molecule must add up to 0.',
      'Solve $C + 2(-2) = 0$ for carbon\'s oxidation number.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ox');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type carbon\'s oxidation number first.' };
      const want = oxNumber('CO2', 'C');
      if (Math.abs(v - want) < 1e-6) return { ok: true };
      if (Math.abs(v + want) < 1e-6) return { ok: false, msg: 'With C = −4 and two O at −2, the sum would be −8 instead of 0.' };
      if (Math.abs(v - 2) < 1e-6) return { ok: false, msg: 'There are two oxygen atoms (−2 each), so their combined oxidation number is −4.' };
      if (Math.abs(v) < 1e-6) return { ok: false, msg: 'The whole molecule has charge 0, but each O is −2, so C cannot be 0.' };
      return { ok: false, msg: `With C = ${oxText(v)} and two O at −2, the sum is ${oxText(v - 4)}, not 0.` };
    },
    get reward() {
      const want = oxNumber('CO2', 'C');
      return {
        log: 'Carbon in CO₂ has oxidation number +4.',
        title: 'Oxidation Number',
        body: `Carbon is ${oxText(want)} in $\\ce{CO2}$ even though the molecule is neutral. Oxidation numbers track electron ownership in molecules, unlike overall ionic charge.`,
        math: {
          find: 'the oxidation number of carbon in neutral $\\ce{CO2}$',
          steps: [
            { tex: '\\text{O} = \\hl{-2}, \\qquad \\text{total charge of } \\ce{CO2} = \\hl{0}', say: 'Assign oxygen its standard value (−2) and note that the molecule is neutral.' },
            { tex: 'C + 2(\\hl{-2}) = 0', say: 'Add carbon and both oxygen atoms to equal the total charge (0).' },
            { tex: 'C - 4 = 0 \\;\\Rightarrow\\; C = \\hl{+4}', say: 'Solve for C: carbon has oxidation number +4.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-polyatomic',
    title: 'Polyatomic Ions',
    briefing: {
      speaker: SPEAKER,
      body: 'In a polyatomic ion, the oxidation numbers add up to the ion\'s charge instead of zero. Oxygen is still −2, so solve for the central atom.',
      worked: {
        find: 'the oxidation number of sulfur in sulfate, $\\ce{SO4^{2-}}$',
        steps: [
          { tex: '\\text{O} = \\hl{-2}, \\qquad \\text{ion charge} = \\hl{-2}', say: 'Oxygen is −2, and the sulfate ion carries an overall charge of −2.' },
          { tex: 'S + 4(\\hl{-2}) = \\hl{-2}', say: 'Set the sum of all five atoms equal to the ion\'s charge.' },
          { tex: 'S - 8 = -2 \\;\\Rightarrow\\; S = \\hl{+6}', say: 'Add 8 to both sides: sulfur has oxidation number +6.' }
        ]
      }
    },
    prompt: 'What is the oxidation number of manganese ($\\ce{Mn}$) in permanganate ($\\ce{MnO4-}$)?',
    widget,
    entry: { id: 'ox', label: 'Oxidation number of Mn', unit: '' },
    table: cellTable({
      fixtures: [
        plaqueFixture('rules', 'Ion Sum Rule', { x: 74, y: 15 }, [
          'Sum of oxidation numbers = overall ion charge   (O = −2)',
          'Example SO₄²⁻ (charge −2):  S + 4(−2) = −2  →  S = +6'
        ], { w: 142 }),
        microFixture('micro', { x: 74, y: 60 }, {
          title: 'Close-up: Permanganate ion (MnO₄⁻)',
          mode: 'molecule',
          mol: 'MnO4',
          w: 142, h: 60,
          header: '4 oxygen atoms (−2 each) · Ion charge is −1'
        })
      ]
    }, { w: 148, h: 94 }),
    hints: [
      'Look at the four oxygen atoms (−2 each) and the −1 charge on $\\ce{MnO4-}$.',
      'Set the sum of manganese plus four oxygens equal to the ion\'s overall charge (−1), not 0.',
      'Solve $\\text{Mn} + 4(-2) = -1$ for manganese\'s oxidation number.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ox');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type manganese\'s oxidation number first.' };
      const want = oxNumber('MnO4', 'Mn');
      if (Math.abs(v - want) < 1e-6) return { ok: true };
      if (Math.abs(v - 8) < 1e-6) return { ok: false, msg: '+8 plus four oxygens (−8) sums to 0, but MnO₄⁻ has a −1 charge.' };
      if (Math.abs(v - 9) < 1e-6) return { ok: false, msg: '+9 plus −8 gives +1, not the ion\'s −1 charge.' };
      if (Math.abs(v + 1) < 1e-6) return { ok: false, msg: '−1 is the charge of the whole MnO₄⁻ ion, not manganese alone.' };
      return { ok: false, msg: `With Mn = ${oxText(v)} and four O at −2, the sum is ${oxText(v - 8)}, not −1.` };
    },
    get reward() {
      const want = oxNumber('MnO4', 'Mn');
      return {
        log: 'Manganese in MnO₄⁻ has oxidation number +7.',
        title: 'Manganese Is +7',
        body: `In $\\ce{MnO4-}$, four oxygens contribute −8 and the ion charge is −1, so manganese is ${oxText(want)}. You will use this state when balancing permanganate next.`,
        math: {
          find: 'the oxidation number of manganese in $\\ce{MnO4-}$',
          steps: [
            { tex: '\\text{O} = \\hl{-2}, \\qquad \\text{ion charge} = \\hl{-1}', say: 'Oxygen is −2, and permanganate has an overall charge of −1.' },
            { tex: '\\text{Mn} + 4(\\hl{-2}) = \\hl{-1}', say: 'Set the sum of Mn and 4 O equal to −1.' },
            { tex: '\\text{Mn} - 8 = -1 \\;\\Rightarrow\\; \\text{Mn} = \\hl{+7}', say: 'Add 8 to both sides: manganese is in the +7 oxidation state.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-track',
    title: 'Spotting What Changes',
    briefing: {
      speaker: SPEAKER,
      body: 'To see which atoms take part in redox, compare each element\'s oxidation number before and after the reaction. Spectator ions keep the exact same numbers.'
    },
    prompt: 'Which elements change oxidation number in $\\ce{Zn + CuSO4 -> ZnSO4 + Cu}$?',
    widget,
    table: cellTable({
      fixtures: [
        microFixture('micro', { x: 74, y: 31 }, {
          title: 'Microscopic view: Zn + Cu²⁺ + SO₄²⁻ → Zn²⁺ + Cu + SO₄²⁻',
          mode: 'transfer',
          w: 140, h: 52,
          leftSym: 'Zn', leftCol: '#8f9ca4', leftSub: 'Zn: 0 → +2 (loses 2 e⁻)',
          rightSym: 'Cu²⁺', rightCol: '#4f86a8', rightSub: 'Cu: +2 → 0 (gains 2 e⁻)',
          footer: 'SO₄²⁻ stays intact: S stays +6, O stays −2',
          nE: 2, eLabel: '2 e⁻'
        }),
        pickGridFixture('pick', { x: 74, y: 74 }, {
          title: 'Tap each element whose oxidation number changes',
          items: S4_ITEMS,
          multi: true,
          cols: 4,
          w: 140, h: 28
        })
      ]
    }, { w: 148, h: 92 }),
    hints: [
      'Look at the before and after oxidation numbers shown on each card.',
      'Compare the before and after values for $\\ce{Zn}$, $\\ce{Cu}$, $\\ce{S}$, and $\\ce{O}$.',
      'Select only the elements whose oxidation number is different after the reaction.'
    ],
    check(state) {
      const f = state.table.fixtures.pick;
      const vals = S4_CARDS.map((c, i) => Math.round(f.dials[`c${i}`].value));
      if (!vals.some(Boolean)) return { ok: false, notYet: true, msg: 'Tap the elements whose oxidation number changes.' };
      for (let i = 0; i < S4_CARDS.length; i++) {
        const c = S4_CARDS[i];
        const changed = cardChanged(c);
        if (vals[i] === (changed ? 1 : 0)) continue;
        const r = cardReading(c);
        return {
          ok: false,
          msg: `${CARDS[c].short} reads ${oxText(r.before)} before and ${oxText(r.after)} after. Compare those two numbers.`
        };
      }
      return { ok: true };
    },
    get reward() {
      const z = cardReading('zinc'); const c = cardReading('copper'); const s = cardReading('sulfur'); const o = cardReading('oxygen');
      return {
        log: 'Zinc and copper changed oxidation number; sulfate (S and O) did not.',
        title: 'Spectator Ions Stay Put',
        body: `Zinc changed (${oxText(z.before)} to ${oxText(z.after)}) and copper changed (${oxText(c.before)} to ${oxText(c.after)}), while sulfur (${oxText(s.before)}) and oxygen (${oxText(o.before)}) in $\\ce{SO4^{2-}}$ did not change.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-predict',
    title: 'Where They Go',
    choice: { slot: 'guess', options: ['free', 'gone', 'same', 'fewer'] },
    predict: true,
    prompt: 'When each zinc atom loses two electrons in copper(II) solution, where do they go?',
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
      'Look at the labeled zinc strip, electrons, and copper(II) ions in the 3D beaker.',
      'Think about what particles are present to receive the electrons zinc loses.',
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
      body: 'Electrons cannot vanish. Next, see who causes oxidation and who causes reduction, then balance the exact electrons on Bench 2.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-agents',
    title: 'Oxidizing and Reducing Agents',
    choice: { slot: 'ans', options: ['cuRed', 'agRed', 'bothRed', 'bothOx'] },
    briefing: {
      speaker: SPEAKER,
      body: 'The reducing agent is the one that causes the other substance to be reduced, so it is oxidized. The oxidizing agent is the one that causes the other substance to be oxidized, so it is reduced.'
    },
    prompt: 'In $\\ce{Cu + 2 Ag+ -> Cu^{2+} + 2 Ag}$, which is the reducing agent and which is the oxidizing agent?',
    widget,
    table: cellTable({
      fixtures: [
        microFixture('micro', { x: 74, y: 42 }, {
          title: 'Electron Transfer and Agents',
          mode: 'agents',
          w: 140, h: 74,
          leftSym: 'Cu', leftCol: '#b66a3e',
          rightSym: 'Ag⁺', rightCol: '#c0c4c8'
        })
      ],
      pieces: [
        note('cuRed', S6_OPTS.cuRed, { x: 26, y: 10 }),
        note('agRed', S6_OPTS.agRed, { x: 76, y: 10 }),
        note('bothRed', S6_OPTS.bothRed, { x: 26, y: 29 }),
        note('bothOx', S6_OPTS.bothOx, { x: 76, y: 29 })
      ],
      zones: { slots: [{ id: 'ans', label: 'Answer', at: { x: 132, y: 20 }, size: { w: 46, h: 16 } }] }
    }, { w: 148, h: 84 }),
    hints: [
      'Look at the labels under each atom in the electron-transfer diagram.',
      'Check which particle loses electrons (is oxidized) and which gains electrons (is reduced).',
      'The particle that loses electrons reduces the other one, so it is the reducing agent.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer first.' };
      if (card.id === 'cuRed') return { ok: true };
      if (card.id === 'agRed') return { ok: false, msg: 'Ag⁺ gains electrons to become Ag (so Ag⁺ is reduced), while Cu loses electrons.' };
      return { ok: false, msg: 'One particle loses electrons while the other gains them, so one is the reducing agent and one is the oxidizing agent.' };
    },
    reward: {
      log: 'Copper is the reducing agent; silver ion is the oxidizing agent.',
      title: 'Reducing and Oxidizing Agents',
      body: 'Copper loses electrons (oxidized) and reduces $\\ce{Ag+}$, so $\\ce{Cu}$ is the reducing agent. $\\ce{Ag+}$ gains electrons (reduced) and oxidizes $\\ce{Cu}$, so $\\ce{Ag+}$ is the oxidizing agent.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-agent-new',
    title: 'A New Pair of Agents',
    choice: { slot: 'ans', options: ['fe2', 'mg', 'mg2', 'fe'] },
    prompt: 'In $\\ce{Mg + Fe^{2+} -> Mg^{2+} + Fe}$, which particle is the oxidizing agent?',
    widget,
    table: cellTable({
      fixtures: [
        microFixture('micro', { x: 74, y: 42 }, {
          title: 'Microscopic view: Mg + Fe²⁺ → Mg²⁺ + Fe',
          mode: 'transfer',
          w: 140, h: 72,
          header: 'Track who loses electrons and who gains electrons',
          leftSym: 'Mg', leftCol: '#b4b6b0', leftSub: 'Mg: 0 → +2 (loses 2 e⁻)',
          rightSym: 'Fe²⁺', rightCol: '#8bb06a', rightSub: 'Fe²⁺: +2 → 0 (gains 2 e⁻)',
          nE: 2, eLabel: '2 e⁻'
        })
      ],
      pieces: [
        note('fe2', S7_OPTS.fe2, { x: 26, y: 10 }),
        note('mg', S7_OPTS.mg, { x: 76, y: 10 }),
        note('mg2', S7_OPTS.mg2, { x: 26, y: 29 }),
        note('fe', S7_OPTS.fe, { x: 76, y: 29 })
      ],
      zones: { slots: [{ id: 'ans', label: 'Answer', at: { x: 132, y: 20 }, size: { w: 46, h: 16 } }] }
    }, { w: 148, h: 84 }),
    hints: [
      'Look at the two reactant particles ($\\ce{Mg}$ and $\\ce{Fe^{2+}}$) and which way the electrons move.',
      'Find which reactant gains electrons and is reduced.',
      'The oxidizing agent causes the other substance to lose electrons, so it itself gains electrons.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer first.' };
      if (card.id === 'fe2') return { ok: true };
      if (card.id === 'mg') return { ok: false, msg: 'Mg goes from 0 to +2 by losing electrons, so Mg is oxidized.' };
      return { ok: false, msg: 'Agents are always reactants on the left side of the reaction arrow.' };
    },
    reward: {
      log: 'Fe²⁺ is the oxidizing agent because it takes electrons from Mg.',
      title: 'Spotting the Oxidizing Agent',
      body: '$\\ce{Fe^{2+}}$ takes two electrons from $\\ce{Mg}$ (so $\\ce{Fe^{2+}}$ is reduced from +2 to 0) and causes $\\ce{Mg}$ to be oxidized. That makes $\\ce{Fe^{2+}}$ the oxidizing agent.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-sealed',
    title: 'Redox or Not?',
    prompt: 'Which of these four reactions (A–D) are redox reactions?',
    widget,
    table: cellTable({
      fixtures: [
        faceFixture('close', { x: 78, y: 24 }, { mode: 'four', w: 148, h: 38, title: 'Close-up: the four reactions' }),
        pickGridFixture('pick', { x: 78, y: 71 }, {
          title: 'Tap each reaction that is a redox reaction',
          items: S8_ITEMS,
          multi: true,
          cols: 2,
          w: 148, h: 46
        })
      ]
    }, { w: 156, h: 98 }),
    hints: [
      'Check each reaction (A–D) for any element that appears as a pure element (0) on one side and in a compound on the other.',
      'Compare every element\'s oxidation number before and after the arrow in each reaction.',
      'A reaction is redox only when at least one element changes oxidation number.'
    ],
    check(state) {
      const d = state.table.fixtures.pick.dials;
      const marks = S8_CARDS.map((c, i) => Math.round(d[`c${i}`].value) === 1);
      if (!marks.some(Boolean)) return { ok: false, notYet: true, msg: 'Tap the reactions that are redox.' };
      for (let i = 0; i < S8_CARDS.length; i++) {
        const c = S8_CARDS[i];
        const redox = isRedox(c);
        if (marks[i] === redox) continue;
        if (redox) {
          const m = movers(c)[0];
          return { ok: false, msg: `In ${SORT[c].label}, ${m.el} goes from ${oxText(m.before)} to ${oxText(m.after)}.` };
        }
        const r = reactionStates(c)[0];
        return { ok: false, msg: `In ${SORT[c].label}, every element keeps the same oxidation number (${r.el} stays ${oxText(r.before)}).` };
      }
      return { ok: true };
    },
    get reward() {
      const mv = id => movers(id).map(m => m.el).join(' and ');
      return {
        log: 'Reactions A and C logged as redox.',
        title: 'Redox or Not',
        body: `Reactions A (${mv('a')}) and C (${mv('c')}) change oxidation numbers, while B and D keep every oxidation number unchanged. A reaction is redox only when oxidation numbers change.`
      };
    }
  }
];

/** Stage 5 is the predict stage: give it the clean labeled 3D zinc-in-copper scene. */
attachScenes(STAGES, {
  skip: [0, 1, 2, 3, 5, 6, 7],
  demos: { 4: 'zn-in-cu' },
  own: { 4: { rect: { x: 80, y: 72, w: 154, h: 60 } } }
});

export const DEBRIEF = {
  title: 'Oxidation Numbers & Redox',
  body: 'OIL RIG: oxidation loses electrons and reduction gains them. Oxidation numbers track electron ownership in atoms, molecules, and ions, showing which substance is the reducing agent and which is the oxidizing agent.'
};

export const SOLUTIONS = [
  [put('znOx', 'slot:ans')],
  [typed('ox', String(oxNumber('CO2', 'C')))],
  [typed('ox', String(oxNumber('MnO4', 'Mn')))],
  S4_CARDS.map((c, i) => (cardChanged(c) ? dial('pick', `c${i}`, 1) : null)).filter(Boolean),
  [put('same', 'slot:guess')],
  [put('cuRed', 'slot:ans')],
  [put('fe2', 'slot:ans')],
  S8_CARDS.map((c, i) => (isRedox(c) ? dial('pick', `c${i}`, 1) : null)).filter(Boolean)
];

export const MISSES = [
  [put('cuOx', 'slot:ans')],
  [typed('ox', '-4')],
  [typed('ox', '8')],
  S4_CARDS.map((c, i) => (c === 'sulfur' || cardChanged(c) ? dial('pick', `c${i}`, 1) : null)).filter(Boolean),
  [],
  [put('agRed', 'slot:ans')],
  [put('mg', 'slot:ans')],
  [dial('pick', 'c1', 1)]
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

export const CHECKS = { S4_CARDS, S8_CARDS, GUESS };
