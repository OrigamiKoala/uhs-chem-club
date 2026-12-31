/**
 * Unit 10 · Bench 1 — Oxidation Numbers & Redox (q1-halves)
 *
 * Close-up microscopic exploration of electron transfer, OIL RIG, oxidation numbers vs. ionic charge,
 * polyatomic ions (including MnO₄⁻), spectator ions, oxidizing/reducing agents, and redox classification.
 *
 *   1  electron transfer close-up (Zn + Cu²⁺) + OIL RIG                        -> oxidation, reduction, redox
 *   2  oxidation number vs. ionic charge: neutral molecules (SO₃ worked, CO₂)  -> oxidation number
 *   3  oxidation numbers in polyatomic ions (SO₄²⁻ worked, Mn in MnO₄⁻)
 *   5  tracking oxidation numbers in Zn + CuSO₄ -> ZnSO₄ + Cu (spectators)
 *   6  oxidizing & reducing agents (Cu + Ag⁺)                                  -> reducing agent, oxidizing agent
 *   7  identifying the oxidizing agent in a new reaction (Mg + Fe²⁺)
 *   8  sealed: classify four reactions (A–D) as redox or not
 *
 * Every figure is computed by `engine/celldata.js` and `engine/celldata-q1.js`.
 * This quest pays no XP, writes no Submission, and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { cellTable, note, pieceIn, plaqueFixture } from '../../table/kits/cell.js';
import { microFixture, pickGridFixture } from '../../table/kits/cell-ox.js';
import { faceFixture } from '../../table/kits/cell-face.js';
import {
  CARDS, SORT, cardReading, cardChanged, reactionStates, isRedox, movers, oxText
} from '../../engine/celldata-q1.js';
import { oxNumber } from '../../engine/celldata.js';
import { matterTable, numCard } from '../../table/kits/matter.js';
import { ownersFixture, ownedBy } from '../../table/kits/matter-angle.js';
import { traceRead } from '../../table/kits/matter-trial.js';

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
  { label: 'Zn', sub: 'Zn → Zn²⁺' },
  { label: 'Cu', sub: 'Cu²⁺ → Cu' },
  { label: 'S', sub: 'SO₄²⁻ → SO₄²⁻' },
  { label: 'O', sub: 'SO₄²⁻ → SO₄²⁻' }
];

const S5_OPTS = {
  cuRed: 'Cu is the reducing agent; Ag⁺ is the oxidizing agent',
  agRed: 'Ag⁺ is the reducing agent; Cu is the oxidizing agent',
  bothRed: 'Both Cu and Ag⁺ are reducing agents',
  bothOx: 'Both Cu and Ag⁺ are oxidizing agents'
};

const S6_OPTS = {
  fe2: 'Fe²⁺',
  mg: 'Mg',
  mg2: 'Mg²⁺',
  fe: 'Fe'
};

const S7_CARDS = ['a', 'b', 'c', 'd'];
const S7_ITEMS = [
  { label: 'A', sub: 'Zn + CuSO₄ → ZnSO₄ + Cu' },
  { label: 'B', sub: 'AgNO₃ + NaCl → AgCl + NaNO₃' },
  { label: 'C', sub: 'Mg + 2 HCl → MgCl₂ + H₂' },
  { label: 'D', sub: 'NaOH + HCl → NaCl + H₂O' }
];

/** Stage 4: water, hydrogen peroxide and sodium hydride, each with every outer electron; a pair goes to the atom that attracts it more (O over H, H over Na). */
export const OWNED = [
  { name: 'Water', atoms: [['H', -10, 6], ['O', 0, -2], ['H', 10, 6]], shared: [[0, 1, 1], [1, 2, 1]], lone: [[1, -2.2], [1, -0.94]] },
  { name: 'Hydrogen peroxide', atoms: [['H', -17, 7], ['O', -6.5, 0], ['O', 6.5, 0], ['H', 17, -7]], shared: [[0, 1, 1], [1, 2, -1], [2, 3, 2]], lone: [[1, -1.9], [1, 1.35], [2, 1.24], [2, -1.79]] },
  { name: 'Sodium hydride', atoms: [['Na', -6.5, 0], ['H', 6.5, 0]], shared: [[0, 1, 1]], lone: [] }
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
        {
          title: 'Atoms, Electrons, and Ions',
          see: 'ions-form',
          body: 'A neutral atom has equal numbers of positive protons and negative electrons, so its charge is 0. Losing negative electrons makes a positive ion (the superscript in $\\ce{Zn^{2+}}$ means $+2$ charge), and gaining electrons lowers the charge.'
        },
        {
          title: 'Oxidation and Reduction',
          see: 'redox-transfer',
          body: 'Here zinc ($\\ce{Zn}$) meets copper(II) (the $+2$ ion, $\\ce{Cu^{2+}}$), and electrons move from zinc to copper. Oxidation Is Loss of electrons and Reduction Is Gain of electrons (OIL RIG), forming a redox reaction.'
        }
      ],
      body: 'Losing negative electrons is oxidation and gaining them is reduction (OIL RIG). Together, one particle losing electrons and another gaining them is a redox reaction.'
    },
    prompt: 'In this electron transfer between $\\ce{Zn}$ and $\\ce{Cu^{2+}}$, which particle is oxidized and which is reduced?',
    widget,
    table: cellTable({
      fixtures: [
        microFixture('micro', { x: 74, y: 42 }, {
          title: 'Microscopic view: Zn + Cu²⁺ → Zn²⁺ + Cu',
          mode: 'transfer',
          w: 140, h: 72,
          header: 'Watch which way the electrons move',
          leftSym: 'Zn', leftCol: '#8f9ca4', leftSub: 'Zn → Zn²⁺',
          rightSym: 'Cu²⁺', rightCol: '#4f86a8', rightSub: 'Cu²⁺ → Cu',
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
      'Compare the arrow direction with OIL RIG, where oxidation is loss of electrons and reduction is gain.',
      'Match the particle that gives away electrons to oxidation, and the particle that receives them to reduction.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer first.' };
      if (card.id === 'znOx') return { ok: true };
      if (card.id === 'cuOx') return { ok: false, msg: 'In the close-up, electrons leave Zn and arrive at Cu²⁺, not the other way around.' };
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
        {
          title: 'Why Oxidation Numbers?',
          body: 'In Stage 1, a lone element like $\\ce{Zn}$ had charge 0 and an ion like $\\ce{Zn^{2+}}$ showed its real charge openly. Neutral molecules like $\\ce{CO2}$ have overall charge 0 even though atoms pull unevenly on shared electrons.'
        },
        {
          title: 'Tracking Shared Electrons',
          body: 'An oxidation number assigns shared electrons to the atom that pulls them harder. Pure elements (even $\\ce{O2}$ or $\\ce{H2}$) are always 0 and one-atom ions equal their charge (like $\\ce{Zn^{2+}} = +2$); in compounds, oxygen is usually $-2$ and hydrogen $+1$.'
        },
        {
          title: 'The Neutral Sum Rule',
          body: 'A subscript counts how many atoms of that element are present (so $\\ce{SO3}$ has 1 S and 3 O). Because a neutral molecule has overall charge 0, its oxidation numbers sum to 0, as in the $\\ce{SO3}$ example below.'
        }
      ],
      body: 'An oxidation number tracks assigned electrons in compounds. Oxygen is usually $-2$, hydrogen is usually $+1$, pure elements are 0, and a neutral molecule\'s oxidation numbers sum to 0.',
      worked: {
        find: 'the oxidation number of sulfur in neutral $\\ce{SO3}$',
        steps: [
          { tex: '\\text{O} = \\hl{-2}, \\qquad \\text{total charge of } \\ce{SO3} = \\hl{0}', say: 'Assign oxygen its standard value (−2), and note that $\\ce{SO3}$ is neutral.' },
          { tex: 'S + 3(\\hl{-2}) = 0', say: 'Add sulfur and all three oxygen atoms to equal 0.' },
          { tex: 'S - 6 = 0 \\;\\Rightarrow\\; S = \\hl{+6}', say: 'Add 6 to both sides, so sulfur has oxidation number +6.' }
        ]
      }
    },
    prompt: 'What is the oxidation number of carbon in neutral $\\ce{CO2}$?',
    widget,
    entry: { id: 'ox', label: 'Oxidation number of C', unit: '' },
    table: cellTable({
      fixtures: [
        plaqueFixture('rules', 'Oxidation Rules', { x: 74, y: 15 }, [
          'Pure element = 0 · One-atom ion = charge',
          'O = −2 · H = +1 · Neutral molecule sum = 0'
        ], { w: 142 }),
        microFixture('micro', { x: 74, y: 60 }, {
          title: 'Close-up: Carbon dioxide (CO₂)',
          mode: 'molecule',
          mol: 'CO2',
          w: 142, h: 60,
          header: 'Each O is −2 · Overall charge is 0',
          eq: 'CO₂ (neutral molecule, overall charge 0)'
        })
      ]
    }, { w: 148, h: 94 }),
    hints: [
      'Look at the $\\ce{CO2}$ molecule and the Oxidation Rules plate above it.',
      'Compare the number of oxygen atoms (each $-2$) with the molecule\'s overall charge of 0.',
      'Use the same sum rule as the $\\ce{SO3}$ example so carbon plus both oxygens equals 0.'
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
        body: `Carbon is ${oxText(want)} in $\\ce{CO2}$ even though the molecule is neutral. Oxidation numbers track electron assignment in molecules, unlike overall ionic charge.`,
        math: {
          find: 'the oxidation number of carbon in neutral $\\ce{CO2}$',
          steps: [
            { tex: '\\text{O} = \\hl{-2}, \\qquad \\text{total charge of } \\ce{CO2} = \\hl{0}', say: 'Assign oxygen its standard value (−2) and note that the molecule is neutral.' },
            { tex: 'C + 2(\\hl{-2}) = 0', say: 'Add carbon and both oxygen atoms to equal the total charge (0).' },
            { tex: 'C - 4 = 0 \\;\\Rightarrow\\; C = \\hl{+4}', say: 'Add 4 to both sides, so carbon has oxidation number +4.' }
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
      parts: [
        {
          title: 'Polyatomic Ions',
          body: 'A polyatomic ion is a group of bonded atoms carrying one overall charge together, such as $\\ce{SO4^{2-}}$ (charge $-2$) or $\\ce{MnO4-}$ (bare $-$ means $-1$, bare $+$ means $+1$).'
        },
        {
          title: 'The Ion Sum Rule',
          body: 'In a polyatomic ion, all oxidation numbers add up to the ion\'s overall charge instead of 0. Oxygen is still $-2$, so follow the sulfate example below.'
        }
      ],
      body: 'In a polyatomic ion, the oxidation numbers add up to the ion\'s overall charge instead of zero. Oxygen is still $-2$, so solve for the central atom.',
      worked: {
        find: 'the oxidation number of sulfur in sulfate, $\\ce{SO4^{2-}}$',
        steps: [
          { tex: '\\text{O} = \\hl{-2}, \\qquad \\text{ion charge} = \\hl{-2}', say: 'Oxygen is −2, and the sulfate ion carries an overall charge of −2.' },
          { tex: 'S + 4(\\hl{-2}) = \\hl{-2}', say: 'Set the sum of all five atoms equal to the ion\'s charge.' },
          { tex: 'S - 8 = -2 \\;\\Rightarrow\\; S = \\hl{+6}', say: 'Add 8 to both sides, so sulfur has oxidation number +6.' }
        ]
      }
    },
    prompt: 'What is the oxidation number of manganese ($\\ce{Mn}$) in permanganate ($\\ce{MnO4-}$)?',
    widget,
    entry: { id: 'ox', label: 'Oxidation number of Mn', unit: '' },
    table: cellTable({
      fixtures: [
        plaqueFixture('rules', 'Ion Sum Rule', { x: 74, y: 15 }, [
          'Sum of oxidation numbers = overall ion charge (O = −2)'
        ], { w: 142 }),
        microFixture('micro', { x: 74, y: 60 }, {
          title: 'Close-up: Permanganate ion (MnO₄⁻)',
          mode: 'molecule',
          mol: 'MnO4',
          w: 142, h: 60,
          header: '4 oxygen atoms (−2 each) · Ion charge is −1',
          eq: 'MnO₄⁻ (polyatomic ion, overall charge −1)'
        })
      ]
    }, { w: 148, h: 94 }),
    hints: [
      'Look at the four oxygen atoms ($-2$ each) and the $-1$ charge on $\\ce{MnO4-}$.',
      'Compare $\\ce{MnO4-}$ with neutral molecules, setting the sum equal to the ion\'s overall charge.',
      'Use the same sum rule as the $\\ce{SO4^{2-}}$ example, with $-1$ on the right side.'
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
            { tex: '\\text{Mn} - 8 = -1 \\;\\Rightarrow\\; \\text{Mn} = \\hl{+7}', say: 'Add 8 to both sides, so manganese is in the +7 oxidation state.' }
          ]
        }
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-exceptions', title: 'When the Usual Number Fails',
    briefing: {
      speaker: SPEAKER,
      body: 'Oxygen is usually $-2$ and hydrogen is usually $+1$. Those numbers come from counting electrons, and in these two compounds the count comes out differently.',
      parts: [
        { title: 'Where the Usual Numbers Come From', body: 'To find an oxidation number, give both electrons of each shared pair to the atom that attracts them more. If the two atoms are the same element, split the pair evenly. Then compare with the atom on its own.' },
        { title: 'Compare With Water First', body: 'On its own, oxygen has 6 outer electrons, and hydrogen and sodium have 1 each. In water, oxygen is counted as having 8, two more than on its own, so it is $-2$. Now count for the other two.' }
      ]
    },
    prompt: 'What are the oxidation numbers of $\\ce{O}$ in $\\ce{H2O2}$ and $\\ce{H}$ in $\\ce{NaH}$?',
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 146, h: 82 }, recorder: { at: { x: 143, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: ['−2', '−2', '−1', '−1', '+1', '+1'].map((n, i) => numCard(`n${i}`, n, { x: 20 + i * 19, y: 74 }, 0)),
      fixtures: [ownersFixture('own', { x: 49, y: 32 }, { cases: OWNED })],
      zones: { slots: [['o', 'O in hydrogen peroxide, H₂O₂', 14], ['h', 'H in sodium hydride, NaH', 40]].map(([id, label, y]) => ({ id, label, at: { x: 121, y }, size: { w: 24, h: 12 } })) }
    }),
    hints: [
      'Assign the electrons in all three compounds and count the dots left around each atom.',
      'Compare each count with the number of outer electrons that atom has on its own.',
      'One extra electron makes an atom one step more negative.'
    ],
    check(state) {
      const t = state.table; const at = z => Object.values(t.pieces).find(p => p.zone === `slot:${z}`)?.id; const val = z => at(z) && t.pieces[at(z)].label;
      if (!val('o') || !val('h')) return { ok: false, notYet: true, msg: 'Place a number for both atoms.' };
      const r = traceRead(t, 'own'); if (!r.did(1) || !r.did(2)) return { ok: false, notYet: true, msg: 'Assign the electrons in both compounds to test your answer.' };
      if (val('o') !== '−1') return { ok: false, msg: `Each oxygen in $\\ce{H2O2}$ ends up with ${ownedBy(OWNED[1], 1)} outer electrons, and an oxygen on its own has 6. That does not give ${val('o')}.` };
      if (val('h') !== '−1') return { ok: false, msg: `The hydrogen in $\\ce{NaH}$ ends up with ${ownedBy(OWNED[2], 1)} outer electrons, and a hydrogen on its own has 1. That does not give ${val('h')}.` };
      return { ok: true };
    },
    reward: {
      log: 'Oxygen is $-1$ in a peroxide, and hydrogen is $-1$ when bonded to a metal.',
      title: 'Count, Then Compare',
      body: 'In $\\ce{H2O2}$ the two oxygen atoms split the pair between them, so each gains only one electron. In $\\ce{NaH}$ hydrogen attracts electrons more than sodium does, so hydrogen gains one.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's4-track',
    title: 'Spotting What Changes',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Before and After',
          body: 'In an ionic compound (positive and negative ions whose charges cancel to 0), charges are hidden: $\\ce{CuSO4}$ holds $\\ce{Cu^{2+}}$ and $\\ce{SO4^{2-}}$, and $\\ce{ZnSO4}$ splits the same way. Find each element\'s oxidation number before and after the arrow.'
        },
        {
          title: 'Spectator Ions',
          body: 'Any ion whose atoms keep the exact same oxidation numbers on both sides of the arrow is called a spectator ion.'
        }
      ],
      body: 'To see which atoms take part in redox, work out each element\'s oxidation number before and after the arrow. Spectator ions keep the same oxidation numbers.'
    },
    prompt: 'Which elements change oxidation number in $\\ce{Zn + CuSO4 -> ZnSO4 + Cu}$?',
    widget,
    table: cellTable({
      fixtures: [
        microFixture('micro', { x: 74, y: 31 }, {
          title: 'Zn + Cu²⁺ + SO₄²⁻ → Zn²⁺ + Cu + SO₄²⁻',
          mode: 'transfer',
          w: 140, h: 52,
          leftSym: 'Zn', leftCol: '#8f9ca4', leftSub: 'Zn → Zn²⁺',
          rightSym: 'Cu²⁺', rightCol: '#4f86a8', rightSub: 'Cu²⁺ → Cu',
          footer: 'SO₄²⁻ stays intact on both sides',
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
      'Look at each element\'s formula before and after the arrow on the four cards.',
      'Compare pure elements (0) with one-atom ions, and check whether $\\ce{SO4^{2-}}$ changes at all.',
      'Select only the elements whose oxidation number is different on the two sides of the arrow.'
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

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-agents',
    title: 'Oxidizing and Reducing Agents',
    choice: { slot: 'ans', options: ['cuRed', 'agRed', 'bothRed', 'bothOx'] },
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Naming the Reactants',
          body: 'Starting materials on the left of the arrow are reactants, and a big number in front (like $2\\,\\ce{Ag+}$) counts separate ions, not charge. Chemists name each reactant after what it does to its partner.'
        },
        {
          title: 'Reducing and Oxidizing Agents',
          body: 'The reducing agent gives electrons away (its oxidation number rises, so it is oxidized) to reduce its partner. The oxidizing agent takes electrons (its oxidation number falls, so it is reduced) to oxidize its partner.'
        }
      ],
      body: 'The reducing agent gives electrons away (it is oxidized), reducing its partner. The oxidizing agent takes electrons (it is reduced), oxidizing its partner.'
    },
    prompt: 'In $\\ce{Cu + 2 Ag+ -> Cu^{2+} + 2 Ag}$, which is the reducing agent and which is the oxidizing agent?',
    widget,
    table: cellTable({
      fixtures: [
        microFixture('micro', { x: 74, y: 42 }, {
          title: 'Electron Transfer: Cu + 2 Ag⁺ → Cu²⁺ + 2 Ag',
          mode: 'transfer',
          w: 140, h: 72,
          header: 'Track which reactant gives electrons and which takes them',
          leftSym: 'Cu', leftCol: '#b66a3e', leftSub: 'Cu → Cu²⁺',
          rightSym: 'Ag⁺', rightCol: '#c0c4c8', rightSub: 'Ag⁺ → Ag',
          nE: 1, eLabel: 'e⁻'
        })
      ],
      pieces: [
        note('cuRed', S5_OPTS.cuRed, { x: 26, y: 10 }),
        note('agRed', S5_OPTS.agRed, { x: 76, y: 10 }),
        note('bothRed', S5_OPTS.bothRed, { x: 26, y: 29 }),
        note('bothOx', S5_OPTS.bothOx, { x: 76, y: 29 })
      ],
      zones: { slots: [{ id: 'ans', label: 'Answer', at: { x: 132, y: 20 }, size: { w: 46, h: 16 } }] }
    }, { w: 148, h: 84 }),
    hints: [
      'Watch which way the amber electron moves between $\\ce{Cu}$ and $\\ce{Ag+}$ in the close-up.',
      'Identify which reactant loses electrons (is oxidized) and which gains them (is reduced).',
      'The reactant that loses electrons reduces the other one, so it is the reducing agent.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer first.' };
      if (card.id === 'cuRed') return { ok: true };
      if (card.id === 'agRed') return { ok: false, msg: 'Ag⁺ gains electrons to become Ag (so Ag⁺ is reduced), while Cu loses electrons.' };
      return { ok: false, msg: 'One reactant loses electrons while the other gains them, so one is the reducing agent and one is the oxidizing agent.' };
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
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'A New Pair',
          body: 'Apply the same idea from Stage 6 to magnesium ($\\ce{Mg}$) and iron(II) (the $+2$ ion, $\\ce{Fe^{2+}}$). Watch which particle gives electrons and which takes them.'
        }
      ],
      body: 'Apply the same idea from Stage 6 to a new pair, $\\ce{Mg}$ and $\\ce{Fe^{2+}}$. Watch which particle gives electrons and which takes them.'
    },
    prompt: 'In $\\ce{Mg + Fe^{2+} -> Mg^{2+} + Fe}$, which particle is the oxidizing agent?',
    widget,
    table: cellTable({
      fixtures: [
        microFixture('micro', { x: 74, y: 42 }, {
          title: 'Microscopic view: Mg + Fe²⁺ → Mg²⁺ + Fe',
          mode: 'transfer',
          w: 140, h: 72,
          header: 'Track who loses electrons and who gains electrons',
          leftSym: 'Mg', leftCol: '#b4b6b0', leftSub: 'Mg → Mg²⁺',
          rightSym: 'Fe²⁺', rightCol: '#8bb06a', rightSub: 'Fe²⁺ → Fe',
          nE: 2, eLabel: '2 e⁻'
        })
      ],
      pieces: [
        note('fe2', S6_OPTS.fe2, { x: 26, y: 10 }),
        note('mg', S6_OPTS.mg, { x: 76, y: 10 }),
        note('mg2', S6_OPTS.mg2, { x: 26, y: 29 }),
        note('fe', S6_OPTS.fe, { x: 76, y: 29 })
      ],
      zones: { slots: [{ id: 'ans', label: 'Answer', at: { x: 132, y: 20 }, size: { w: 46, h: 16 } }] }
    }, { w: 148, h: 84 }),
    hints: [
      'Look at the two reactant particles ($\\ce{Mg}$ and $\\ce{Fe^{2+}}$) and which way the electrons move.',
      'Compare how each reactant\'s charge changes to find which one gains electrons.',
      'The oxidizing agent causes the other reactant to lose electrons, so it itself gains electrons.'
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
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Not Every Reaction Transfers Electrons',
          body: 'In some reactions, ions only swap partners without exchanging electrons (such as forming a solid or forming water). Because no electrons move, no element changes oxidation number.'
        },
        {
          title: 'Testing All Four Reactions',
          body: 'Apply your oxidation-number rules from Stages 2–4 to reactions A–D. Compare each element before and after the arrow to find which reactions are redox.'
        }
      ],
      body: 'In reactions where ions only swap partners, no oxidation numbers change. Compare each element before and after the arrow to identify the redox reactions.'
    },
    prompt: 'Which of these four reactions (A–D) are redox reactions?',
    widget,
    table: cellTable({
      fixtures: [
        faceFixture('close', { x: 78, y: 24 }, { mode: 'four', w: 148, h: 38, title: 'Close-up: the four reactions' }),
        pickGridFixture('pick', { x: 78, y: 71 }, {
          title: 'Tap each reaction that is a redox reaction',
          items: S7_ITEMS,
          multi: true,
          cols: 2,
          w: 148, h: 46
        })
      ]
    }, { w: 156, h: 98 }),
    hints: [
      'Look at the four reactions in the close-up and on the cards.',
      'Compare every element\'s oxidation number before and after the arrow in each reaction.',
      'A reaction is redox only when at least one element changes oxidation number.'
    ],
    check(state) {
      const d = state.table.fixtures.pick.dials;
      const marks = S7_CARDS.map((c, i) => Math.round(d[`c${i}`].value) === 1);
      if (!marks.some(Boolean)) return { ok: false, notYet: true, msg: 'Tap the reactions that are redox.' };
      for (let i = 0; i < S7_CARDS.length; i++) {
        const c = S7_CARDS[i];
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

export const DEBRIEF = {
  title: 'Oxidation Numbers & Redox',
  body: 'OIL RIG means oxidation loses electrons and reduction gains them. Oxidation numbers track assigned electrons in atoms, molecules, and ions, showing which reactant is the reducing agent and which is the oxidizing agent.'
};

const ownAll = [1, 2, 3].flatMap(v => [{ setDial: { fixture: 'own', dial: 'pick', value: v } }, { run: 'own' }]);

export const SOLUTIONS = [
  [put('znOx', 'slot:ans')],
  [typed('ox', String(oxNumber('CO2', 'C')))],
  [typed('ox', String(oxNumber('MnO4', 'Mn')))],
  [...ownAll, ...[['n2', 'o'], ['n3', 'h']].map(([a, z]) => ({ place: { piece: a, to: `slot:${z}` } }))],
  S4_CARDS.map((c, i) => (cardChanged(c) ? dial('pick', `c${i}`, 1) : null)).filter(Boolean),
  [put('cuRed', 'slot:ans')],
  [put('fe2', 'slot:ans')],
  S7_CARDS.map((c, i) => (isRedox(c) ? dial('pick', `c${i}`, 1) : null)).filter(Boolean)
];

export const MISSES = [
  [put('cuOx', 'slot:ans')],
  [typed('ox', '-4')],
  [typed('ox', '8')],
  [...ownAll, ...[['n0', 'o'], ['n4', 'h']].map(([a, z]) => ({ place: { piece: a, to: `slot:${z}` } }))],
  S4_CARDS.map((c, i) => (c === 'sulfur' || cardChanged(c) ? dial('pick', `c${i}`, 1) : null)).filter(Boolean),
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

export const CHECKS = { S4_CARDS, S8_CARDS: S7_CARDS };
