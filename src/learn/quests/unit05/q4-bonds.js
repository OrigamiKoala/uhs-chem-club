/**
 * Unit 5 · Bench 4 — Bond Enthalpies (q4-bonds)
 *
 * The sampling coil over a fumarole, on the heat kit (`table/kits/heat.js`). A crank pulls one bond apart, two atoms in space with the
 * rod between them thinning, and prints what that costs; a ledger sums the bond chips lying in its two trays, Broken and Formed. Seven
 * stages and ONE click: the belief that breaking a bond gives energy out.
 *
 *   1  PREDICT: pulling two bonded hydrogen atoms apart takes energy in, or gives it out?
 *   2  TEST: the crank, and the energy change of the two atoms               -> bond enthalpy
 *   3  which bonds burning methane breaks, which it forms                   -> broken and formed; ΔH is broken less formed
 *   4  PREDICT (a new case): nitrogen and oxygen joining to make nitric oxide, warm the bath or cool it?
 *   5  TEST: the ledger for that reaction, read                               -> a reaction that climbs
 *   6  ΔH of a new reaction, by number, from the bond energies on the bench
 *   7  rank three bonds by strength from the ΔH of three matching reactions  -> more heat out, stronger new bond
 *
 * THE WRONG MODEL IS ON THE TABLE. "Takes energy in", "gives energy out" and "needs none" are three cards, and the crank's meter reads
 * ENERGY IN. The methane ledger then pays back more than it cost, and the second prediction (the air's reaction) is the one where
 * the ledger comes out the other way, so no one learns that every reaction is downhill.
 *
 * Each bond chip is two atoms and a rod: flat on the drawn table, solid at `3D On` (`engine/heat-solids.js`). The picture is the
 * same fact either way: a double bond has two rods.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  heatTable, bondChip, note, tag, wellFixture, ledgerFixture, rxnFixture, markerFixture, selectorFixture, leadFixture, markerRead, dialAt, ledgerRead, wellRead,
  whereIs, bondEnthalpySum, BOND_ENTHALPIES, signedKJ, plaqueFixture
} from '../../table/kits/heat.js';
import { matterTable } from '../../table/kits/matter.js';
import { traceFixture, traceRead } from '../../table/kits/matter-trial.js';

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\bbond enthalpy\b/i, introducedAt: 2 }
];

/** Bonds are Ligar's first bench; a bath's thermometer is this world's first. */
export const BUILDS_ON = ['unit03/q1-joins', 'unit05/q1-flow'];

const SPEAKER = 'Vess';

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };

const KEY_1 = 'unit05/q4-bonds';
const KEY_2 = 'unit05/q4-bonds#air';
const GUESS_1 = { in: '"Absorbs energy"', out: '"Releases energy"', none: '"Needs no energy"' };
const GUESS_2 = { warm: '"Warms the bath"', cool: '"Cools the bath"', same: '"No temperature change"' };

const CH4_BROKEN = [{ bond: 'C-H', count: 4 }, { bond: 'O=O', count: 2 }];
const CH4_FORMED = [{ bond: 'C=O', count: 2 }, { bond: 'O-H', count: 4 }];
const CH4_SUMS = bondEnthalpySum(CH4_BROKEN, CH4_FORMED);   // broken 2648, formed 3450, net -802
const NO_BROKEN = [{ bond: 'N≡N', count: 1 }, { bond: 'O=O', count: 1 }];
const NO_FORMED = [{ bond: 'N=O', count: 2, dH: 631 }];
const NO_SUMS = bondEnthalpySum(NO_BROKEN, NO_FORMED);      // broken 1443, formed 1262, net +181

const HCL_SUMS = bondEnthalpySum([{ bond: 'H-H', count: 1 }, { bond: 'Cl-Cl', count: 1 }], [{ bond: 'H-Cl', count: 2 }]);   // broken 678, formed 862, net -184

const HH = BOND_ENTHALPIES['H-H'].dH;
/** Stage 2: what happens when the two free atoms bond again. The first position is blank (nothing chosen yet). */
const FORM_OPTIONS = [' ', `Absorbs ${HH} kJ/mol`, `Absorbs ${HH / 2} kJ/mol`, 'No energy change', `Releases ${HH / 2} kJ/mol`, `Releases ${HH} kJ/mol`];
const FORM_RIGHT = FORM_OPTIONS.length;

/** The two trays and the ledger over them that the methane stage uses. */
const trays = (x = 64) => [
  { id: 'broken', label: 'Broken', at: { x, y: 20 }, size: { w: 60, h: 25 }, cell: 29, cellH: 12 },
  { id: 'formed', label: 'Formed', at: { x, y: 52 }, size: { w: 60, h: 25 }, cell: 29, cellH: 12 }
];

const CH4_CHIPS = [
  ['ch', 'C-H', 4, 'methane', 'broken'], ['oo', 'O=O', 2, 'oxygen', 'broken'],
  ['co', 'C=O', 2, 'carbon dioxide', 'formed'], ['oh', 'O-H', 4, 'water', 'formed']
];

/** Stage 7: H2 + X -> HX + H for three atoms X. The H-H bond (436 kJ) breaks each time; dH is 436 less the new bond's 565, 431 or 366 kJ. */
export const FORMED = [{ id: 'hbr', X: 'Br', bond: 'H–Br', dH: 70, tagY: 170 }, { id: 'hf', X: 'F', bond: 'H–F', dH: -129, tagY: -190 }, { id: 'hcl', X: 'Cl', bond: 'H–Cl', dH: 5, tagY: 0 }];

/* ------------------------------------------------------------------
   THE SIX STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Pulling Atoms Apart',
    choice: { slot: 'guess', options: ['in', 'out', 'none'] },
    // A PREDICT STAGE: the crank is not on the table yet. The guess is made first, here, and comes back with the test.
    predict: true,
    briefing: {
      speaker: SPEAKER,
      see: 'bond-molecule',
      body: 'In the last bench, you measured how much heat reactions release or absorb. Atoms in a molecule are held together by attractions called chemical bonds, and reactions break old bonds and form new ones.',
      parts: [
        { title: SPEAKER, see: 'bond-molecule', body: 'In the last bench, you measured the heat reactions release or absorb. Matter is made of tiny atoms that join into molecules, held together by attractions called chemical bonds.' },
        { title: SPEAKER, body: 'During a reaction, old bonds break and new bonds form. Start with one simple bond between two hydrogen atoms and predict what pulling them apart does.' }
      ]
    },
    prompt: 'Predict: When two bonded hydrogen atoms are pulled apart, does that absorb energy or release energy?',
    widget,
    table: heatTable({
      bounds: { w: 122, h: 68 },
      pieces: [
        note('in', 'Absorbs energy', { x: 25, y: 11 }),
        note('out', 'Releases energy', { x: 71, y: 11 }),
        note('none', 'Needs no energy', { x: 96, y: 31 })
      ],
      fixtures: [leadFixture('lead', { x: 37, y: 42 }, { scene: 'bond', w: 66, h: 42 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 96, y: 52 }, size: { w: 44, h: 18 } }] }
    }),
    hints: [
      'Think about what holds two bonded hydrogen atoms together.',
      'A chemical bond is an attraction between atoms.',
      'Think about whether separating attracted atoms requires putting energy in, or whether they fly apart on their own.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (card) remember(KEY_1, card.id);
    },
    reward: {
      log: 'Prediction recorded.',
      title: 'Hypothesis Recorded',
      body: 'Your prediction for breaking the bond is saved. Test it on the bench.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-crank',
    title: 'Apart and Back Together',
    briefing: {
      speaker: SPEAKER,
      body: 'Bond enthalpy is the energy needed to break one mole of a specific bond. Because energy is conserved, forming that bond again is the exact reverse process.',
      parts: [
        { title: SPEAKER, body: 'Test your prediction by pulling the two hydrogen atoms apart. Bond enthalpy is the energy needed to break one full mole of a specific bond (so the meter reads in kJ/mol).' },
        { title: SPEAKER, body: 'Watch the energy meter as the atoms separate. Because energy is never created or lost, letting them bond again is the exact reverse of pulling them apart.' }
      ]
    },
    prompt: 'After pulling the H–H bond apart, what is the energy change when the two free H atoms bond again?',
    widget,
    table: heatTable({
      bounds: { w: 120, h: 64 },
      fixtures: [
        wellFixture('crank', { x: 30, y: 32 }, { bond: 'H-H', atoms: ['H', 'H'], bondLabel: 'H–H', title: 'H–H bond', pullLabel: 'Pull', w: 52, h: 48 }),
        selectorFixture('after', 'When the atoms bond again', { x: 88, y: 32 }, { options: FORM_OPTIONS, start: 1, w: 56, list: true, hideDial: true })
      ]
    }),
    hints: [
      'Slide the Pull knob (or drag the atoms apart) and watch the energy meter under the graph.',
      'Note the direction and amount of energy once the two atoms are completely separated.',
      'Letting the atoms bond again is the exact reverse of pulling them apart.'
    ],
    check(state) {
      const t = state.table;
      const r = wellRead(t, 'crank');
      const k = dialAt(t, 'after', 'value');
      if (!r.free) return { ok: false, notYet: true, msg: 'Pull the atoms all the way apart first.' };
      if (k === 1) return { ok: false, notYet: true, msg: 'Choose what happens when the atoms bond again.' };
      if (k === FORM_RIGHT) return { ok: true };
      return { ok: false, msg: `The meter read ENERGY IN, ${Math.round(r.E)} kJ/mol, while pulling the atoms apart, and you selected "${FORM_OPTIONS[k - 1]}" for bonding.` };
    },
    reward: {
      log: 'Breaking the bond absorbed energy; forming it released the same amount.',
      title: 'Bond Enthalpy',
      body: 'Breaking the H–H bond absorbed 436 kJ/mol, its bond enthalpy. Forming the bond releases the exact same 436 kJ/mol.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-methane',
    title: 'Burning Methane, Bond by Bond',
    briefing: {
      speaker: SPEAKER,
      body: 'During a reaction, reactant bonds break (absorbing energy) and product bonds form (releasing energy). Check each molecule in the reaction view to count single (–) and double (=) bonds.',
      parts: [
        { title: SPEAKER, body: 'Now apply Stage 2 to a full reaction. Reactant bonds (left of the arrow) break, absorbing energy, before product bonds (right of the arrow) form, releasing energy.' },
        { title: SPEAKER, body: 'A single line (–) is a single bond (one shared pair of electrons) and a double line (=) is a double bond (two shared pairs). Count them inside each molecule, then multiply by the equation\'s coefficient.' }
      ]
    },
    prompt: 'Which bonds break and which form when methane burns, and how many of each?',
    widget,
    table: heatTable({
      bounds: { w: 142, h: 76 },
      pieces: CH4_CHIPS.map(([id, bond, count, noteText], i) => bondChip(id, bond, { x: 16, y: 12 + i * 14 }, { note: noteText })),
      fixtures: [
        ledgerFixture('ledger', { x: 118, y: 15 }, { broken: 'broken', formed: 'formed', hideNet: true, w: 44, title: '$\\ce{CH4 + 2 O2 -> CO2 + 2 H2O}$' }),
        rxnFixture('atoms', { x: 118, y: 48 }, { lhs: [[1, 'CH₄'], [2, 'O₂']], rhs: [[1, 'CO₂'], [2, 'H₂O']], dH: -802, bath: true, w: 44, h: 38, title: 'The reaction in water' })
      ],
      zones: { trays: trays(64) }
    }),
    hints: [
      'Check the equation on the bond table and the molecule name on each bond card.',
      'Count how many of each molecule appear in the equation, and how many of that bond are inside one molecule.',
      'Bonds in molecules on the left of the arrow break, and bonds in molecules on the right form.'
    ],
    check(state) {
      const t = state.table;
      const want = { ch: 'broken', oo: 'broken', co: 'formed', oh: 'formed' };
      const countOf = (baseId, trayId) => Object.values(t.pieces)
        .filter(p => !p.hidden && (p.id === baseId || p.props?.cloneOf === baseId) && whereIs(t, p.id) === trayId)
        .reduce((s, p) => s + (p.props.scale || 1), 0);
      if (Object.keys(want).some(k => !['broken', 'formed'].includes(whereIs(t, k)))) return { ok: false, notYet: true, msg: 'Sort all four bond cards into the trays.' };
      const wrong = Object.entries(want).find(([k, v]) => Object.values(t.pieces).some(p => !p.hidden && (p.id === k || p.props?.cloneOf === k) && whereIs(t, p.id) !== v));
      if (!wrong) {
        const off = CH4_CHIPS.find(([id, , n, , tr]) => countOf(id, tr) !== n);
        if (!off) return { ok: true };
        const k = countOf(off[0], off[4]);
        return { ok: false, msg: `The bond table currently counts ${k} ${off[1]} bond${k === 1 ? '' : 's'} for ${off[3]}; check the equation count (tap the card and press Duplicate or Remove).` };
      }
      const badPiece = Object.values(t.pieces).find(p => !p.hidden && (p.id === wrong[0] || p.props?.cloneOf === wrong[0]) && whereIs(t, p.id) !== wrong[1]);
      const tray = t.zones.trays[whereIs(t, badPiece.id)];
      return { ok: false, msg: `The "${tray?.label || 'wrong'}" tray has a bond from a molecule on the ${wrong[1] === 'broken' ? 'left' : 'right'} side of the arrow.` };
    },
    reward: {
      log: 'Burning methane released more energy than breaking its bonds cost.',
      title: 'Broken and Formed',
      body: 'Breaking the reactant bonds absorbed 2,648 kJ, while forming the product bonds released 3,450 kJ. More energy came out than went in, giving $\\Delta H \\approx -802\\text{ kJ}$.',
      math: {
        find: 'the approximate $\\Delta H$ for burning methane',
        key: [['\\text{broken}', 'energy absorbed (+)'], ['\\text{formed}', 'energy released (−)']],
        steps: [
          { tex: '\\text{broken} = 4(413) + 2(498) = 2{,}648\\text{ kJ}', say: 'Four $\\ce{C-H}$ bonds and two $\\ce{O=O}$ bonds absorb 2,648 kJ.' },
          { tex: '\\text{formed} = \\hl{2(799) + 4(463) = 3{,}450\\text{ kJ}}', say: 'Two $\\ce{C=O}$ bonds and four $\\ce{O-H}$ bonds release 3,450 kJ.' },
          { tex: '\\Delta H \\approx \\hl{2{,}648 - 3{,}450 = -802\\text{ kJ}}', say: 'More energy was released than absorbed, so $\\Delta H$ is negative.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-predict-air',
    title: 'Air Joins Up',
    choice: { slot: 'guess', options: ['warm', 'cool', 'same'] },
    // A PREDICT STAGE on a new case of the same idea: the ledger is not on the table yet.
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'When methane burned, forming new bonds released more energy than breaking the old ones cost. Now test nitrogen ($\\ce{N#N}$, a triple bond) and oxygen ($\\ce{O=O}$, a double bond) forming nitric oxide.',
      parts: [
        { title: SPEAKER, body: 'Burning methane was exothermic because its new bonds released more energy than breaking the old bonds absorbed.' },
        { title: SPEAKER, body: 'Now consider nitrogen ($\\ce{N#N}$, a triple bond with three shared electron pairs) and oxygen ($\\ce{O=O}$, a double bond). Predict whether forming nitric oxide ($\\ce{NO}$) warms or cools the bath.' }
      ]
    },
    prompt: 'Predict: Nitrogen ($\\ce{N#N}$) and oxygen ($\\ce{O=O}$) have very strong bonds, so will forming nitric oxide ($\\ce{NO}$) warm or cool the bath?',
    widget,
    table: heatTable({
      bounds: { w: 122, h: 68 },
      pieces: [
        note('warm', 'Warms the bath', { x: 25, y: 11 }),
        note('cool', 'Cools the bath', { x: 71, y: 11 }),
        note('same', 'No temperature change', { x: 96, y: 31 })
      ],
      fixtures: [leadFixture('lead', { x: 37, y: 42 }, { scene: 'air', w: 66, h: 42 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 96, y: 52 }, size: { w: 44, h: 18 } }] }
    }),
    hints: [
      'Watch the clip showing nitrogen and oxygen molecules held together by strong bonds.',
      'To form nitric oxide, the strong bonds in $\\ce{N2}$ and $\\ce{O2}$ must break before new $\\ce{N=O}$ bonds form.',
      'Consider whether forming the new bonds will release more or less energy than breaking the old ones absorbs.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (card) remember(KEY_2, card.id);
    },
    reward: {
      log: 'Prediction recorded.',
      title: 'Hypothesis Recorded',
      body: 'Your prediction for nitrogen and oxygen is saved. Test it on the bench.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-air',
    title: 'The Bond Table for Air',
    choice: { slot: 'answer', options: ['warm', 'cool', 'same'] },
    briefing: {
      speaker: SPEAKER,
      body: 'A double line (=) is a double bond and a triple line (≡) is a triple bond. The bond table totals unlock after you choose, so compare the bond energies printed on the cards first.',
      parts: [
        { title: SPEAKER, body: 'More shared electron pairs make a bond harder to break. The cards for this reaction are already placed in the Broken and Formed trays.' },
        { title: SPEAKER, body: 'The bond table totals unlock after you choose your answer. Add the bond energies printed on the cards in each tray to predict what happens to the bath.' }
      ]
    },
    prompt: 'Based on the bonds broken and formed in $\\ce{N2 + O2 -> 2 NO}$, does this reaction warm or cool the bath?',
    widget,
    table: heatTable({
      bounds: { w: 132, h: 76 },
      pieces: [
        { ...bondChip('nn', 'N≡N', { x: 17, y: 16 }, { note: 'nitrogen' }), zone: 'tray:broken' },
        { ...bondChip('oo', 'O=O', { x: 17, y: 30 }, { note: 'oxygen' }), zone: 'tray:broken' },
        { ...bondChip('no', 'N=O', { x: 17, y: 44 }, { count: 2, dH: 631, note: 'nitric oxide' }), zone: 'tray:formed' },
        tag('warm', 'Warms the bath', { x: 18, y: 66 }),
        tag('cool', 'Cools the bath', { x: 46, y: 66 }),
        tag('same', 'No temperature change', { x: 74, y: 66 })
      ],
      fixtures: [
        ledgerFixture('ledger', { x: 96, y: 14 }, { broken: 'broken', formed: 'formed', hideNet: true, hideTotalsUntilCommit: true, gate: { slot: 'answer' }, w: 62, title: '$\\ce{N2 + O2 -> 2 NO}$' }),
        rxnFixture('atoms', { x: 96, y: 42 }, { lhs: [[1, 'N₂'], [1, 'O₂']], rhs: [[2, 'NO']], dH: 181, bath: true, gate: { slot: 'answer' }, w: 62, h: 28, title: 'The reaction in water' })
      ],
      zones: {
        trays: [
          { id: 'broken', label: 'Broken', at: { x: 32, y: 17 }, size: { w: 56, h: 24 }, cell: 27, cellH: 12 },
          { id: 'formed', label: 'Formed', at: { x: 32, y: 46 }, size: { w: 56, h: 24 }, cell: 27, cellH: 12 }
        ],
        slots: [{ id: 'answer', label: 'My answer', at: { x: 108, y: 65 }, size: { w: 32, h: 12 } }]
      }
    }),
    hints: [
      'Add the bond energies printed on the cards in the Broken tray and compare with the two cards in the Formed tray.',
      'Check which total is larger: bonds broken or bonds formed.',
      'Any extra energy not paid back by the new bonds must be absorbed from the surrounding water bath.'
    ],
    check(state) {
      const t = state.table;
      const card = Object.values(t.pieces).find(p => p.zone === 'slot:answer');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'cool') return { ok: true };
      const r = ledgerRead(t, 'ledger');
      return { ok: false, msg: `The bond table shows ${r.broken} kJ absorbed by broken bonds and ${r.formed} kJ released by formed bonds.` };
    },
    reward: {
      log: 'Formed bonds released less energy than broken bonds cost.',
      title: 'An Endothermic Reaction',
      body: 'Breaking the bonds absorbed 1,443 kJ, while forming the new ones released only 1,262 kJ. The remaining 181 kJ came from the bath, so it cooled ($\\Delta H \\approx +181\\text{ kJ}$).'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-estimate',
    title: 'Estimating $\\Delta H$',
    briefing: {
      speaker: SPEAKER,
      body: 'Because breaking bonds absorbs energy (+) and forming bonds releases energy (−), $\\Delta H \\approx \\text{broken} - \\text{formed}$. Sort the bonds, match the equation counts, and calculate $\\Delta H$.',
      parts: [
        { title: SPEAKER, body: 'Now turn what you saw into a formula: $\\Delta H \\approx (\\text{bonds broken}) - (\\text{bonds formed})$, in kJ for the equation as written. The wavy sign ($\\approx$) means estimate, because tabulated bond energies are averages across different molecules.' },
        { title: SPEAKER, body: 'Check the worked example for forming water vapor, then sort the bonds for $\\ce{H2 + Cl2 -> 2 HCl}$ (hydrogen + chlorine → hydrogen chloride) and calculate $\\Delta H$ in kJ.' }
      ],
      worked: {
        find: 'the estimated $\\Delta H$ for $\\ce{2 H2 + O2 -> 2 H2O(g)}$',
        key: [['\\text{broken}', 'energy absorbed to break reactant bonds (kJ)'], ['\\text{formed}', 'energy released by new product bonds (kJ)']],
        steps: [
          { tex: '\\text{broken} = 2(436) + 498 = 1{,}370\\text{ kJ}', say: 'Two $\\ce{H-H}$ bonds and one $\\ce{O=O}$ bond break, absorbing 1,370 kJ.' },
          { tex: '\\text{formed} = \\hl{4(463) = 1{,}852\\text{ kJ}}', say: 'Each water molecule has two $\\ce{O-H}$ bonds, so two water molecules form 4 $\\ce{O-H}$ bonds.' },
          { tex: '\\Delta H \\approx \\hl{1{,}370 - 1{,}852 = -482\\text{ kJ}}', say: 'Subtract the energy released from the energy absorbed. Negative means heat is released.' }
        ]
      }
    },
    prompt: 'Using the bond energies on the bench, what is $\\Delta H$ (in kJ) for $\\ce{H2 + Cl2 -> 2 HCl}$?',
    entry: { id: 'dH', label: 'Estimated $\\Delta H$', unit: 'kJ' },
    widget,
    table: heatTable({
      bounds: { w: 142, h: 76 },
      pieces: [
        bondChip('hh', 'H-H', { x: 16, y: 16 }, { note: 'hydrogen' }),
        bondChip('cc', 'Cl-Cl', { x: 16, y: 32 }, { note: 'chlorine' }),
        bondChip('hc', 'H-Cl', { x: 16, y: 48 }, { note: 'hydrogen chloride' })
      ],
      fixtures: [
        ledgerFixture('ledger', { x: 118, y: 15 }, { broken: 'broken', formed: 'formed', hideNet: true, w: 44, title: '$\\ce{H2 + Cl2 -> 2 HCl}$' }),
        rxnFixture('atoms', { x: 118, y: 48 }, { lhs: [[1, 'H₂'], [1, 'Cl₂']], rhs: [[2, 'HCl']], dH: -184, bath: true, w: 44, h: 38, title: 'The reaction in water' })
      ],
      zones: {
        trays: trays(64)
      }
    }),
    hints: [
      'Sort each bond card into Broken or Formed, tap a card to Duplicate it if the equation makes more than one, and read both totals.',
      'Compare the energy absorbed by broken bonds with the energy released by formed bonds.',
      'Use bonds broken minus bonds formed; when more energy is released than absorbed, $\\Delta H$ is negative.'
    ],
    check(state) {
      const t = state.table;
      const v = entryNumber(t, 'dH');
      if (v == null || Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Enter your calculated $\\Delta H$, including its sign.' };
      const r = ledgerRead(t, 'ledger');
      if (r.nBroken + r.nFormed < 4) return { ok: false, notYet: true, msg: 'Sort all bond cards into trays and match every count to the equation first.' };
      if (Math.abs(v - HCL_SUMS.net) <= 2 && r.net === HCL_SUMS.net) return { ok: true };
      return { ok: false, msg: `The bond table shows ${r.broken} kJ absorbed (broken) and ${r.formed} kJ released (formed); check the difference and sign.` };
    },
    reward: {
      log: 'Bond enthalpies gave $\\Delta H = -184\\text{ kJ}$ for 2 mol of $\\ce{HCl}$.',
      title: 'Estimating $\\Delta H$',
      body: 'Breaking the bonds absorbed 678 kJ and forming two $\\ce{H-Cl}$ bonds released 862 kJ, giving $\\Delta H \\approx -184\\text{ kJ}$. This is an estimate because tabulated bond enthalpies are averages.',
      math: {
        find: 'the estimated $\\Delta H$ for $\\ce{H2 + Cl2 -> 2 HCl}$',
        key: [['\\text{broken}', 'reactant bonds (+)'], ['\\text{formed}', 'product bonds (−)']],
        steps: [
          { tex: '\\text{broken} = 436 + 242 = 678\\text{ kJ}', say: 'One $\\ce{H-H}$ bond and one $\\ce{Cl-Cl}$ bond absorb 678 kJ.' },
          { tex: '\\text{formed} = \\hl{2(431) = 862\\text{ kJ}}', say: 'Two $\\ce{H-Cl}$ bonds form, releasing 862 kJ.' },
          { tex: '\\Delta H \\approx \\hl{678 - 862 = -184\\text{ kJ}}', say: 'Broken minus formed gives $-184\\text{ kJ}$, releasing heat.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-rank',
    title: 'Bond Strength From Heat',
    briefing: {
      speaker: SPEAKER,
      body: 'Three reactions each break the same $\\ce{H-H}$ bond and form one new bond. So any difference in their $\\Delta H$ comes only from the bond that forms.',
      parts: [
        { title: 'The Same Bond Breaks', body: 'You found $\\Delta H$ from bond enthalpies. Now go the other way. All three reactions break one $\\ce{H-H}$ bond, which absorbs $436\\text{ kJ}$ every time.' },
        { title: 'A Different Bond Forms', body: 'Each reaction forms one bond between hydrogen and another atom. Use the three measured values of $\\Delta H$ to compare how much energy each new bond released.' }
      ]
    },
    prompt: 'How do the three new bonds rank from strongest to weakest?',
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 146, h: 102 }, recorder: { at: { x: 143, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: FORMED.map((q, i) => tag(q.id, q.bond, { x: 25 + i * 30, y: 95 })),
      fixtures: [
        traceFixture('path', { x: 48, y: 32 }, {
          title: 'Energy along the reaction', dialLabel: 'Reaction', runLabel: 'Play', w: 92, h: 60,
          x: { min: 0, max: 3, step: 1, label: 'Before, bond broken, new bond formed', bare: true }, y: { min: -200, max: 600, step: 200, label: 'Energy (kJ)' },
          runs: FORMED.map(q => ({ name: q.bond, tag: q.bond, at: [2.15, q.tagY], dots: true, pts: [[0, 0], [1, 436], [2, q.dH]] })),
          gate: { slots: ['r1', 'r2', 'r3'] }, gateMsg: 'Place all three bonds first, then play the reactions.'
        }),
        plaqueFixture('data', 'Measured', { x: 120, y: 32 }, FORMED.map(q => `$\\ce{H2 + ${q.X} -> H${q.X} + H}$: $${q.dH > 0 ? '+' : ''}${q.dH}\\text{ kJ}$`), { w: 46, h: 34 })
      ],
      zones: { slots: ['Strongest', 'Middle', 'Weakest'].map((label, i) => ({ id: `r${i + 1}`, label, at: { x: 25 + i * 34, y: 74 }, size: { w: 28, h: 12 } })) }
    }),
    hints: [
      'Each reaction pays the same 436 kJ to break the first bond.',
      'Compare how far below 436 kJ each reaction ends.',
      'A stronger bond releases more energy when it forms, which makes the reaction\'s total more negative.'
    ],
    check(state) {
      const t = state.table; const order = [1, 2, 3].map(k => Object.values(t.pieces).find(p => p.zone === `slot:r${k}`));
      if (order.some(p => !p)) return { ok: false, notYet: true, msg: 'Place all three bonds.' };
      const r = traceRead(t, 'path'); if (!r.all) return { ok: false, notYet: true, msg: 'Play all three reactions to test your order.' };
      const of = p => FORMED.find(q => q.id === p.id); const k = [0, 1].find(i => of(order[i]).dH > of(order[i + 1]).dH);
      if (k == null) return { ok: true };
      return { ok: false, msg: `Forming ${of(order[k]).bond} released ${436 - of(order[k]).dH} kJ, and forming ${of(order[k + 1]).bond} released ${436 - of(order[k + 1]).dH} kJ.` };
    },
    reward: {
      log: 'The most negative $\\Delta H$ came from the strongest new bond.',
      title: 'Heat Shows Bond Strength',
      body: 'Every reaction absorbed the same $436\\text{ kJ}$ first. The one that ended lowest, with $\\ce{H-F}$, released the most energy as its bond formed, so that bond is the strongest.'
    }
  }
];


/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'Breaking a bond always absorbs energy, and forming it releases the exact same amount. A reaction is exothermic when new bonds release more energy than breaking old bonds absorbed, and endothermic when they release less.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const sort = spec => Object.entries(spec).map(([id, tray]) => put(id, `tray:${tray}`));

const dup = (piece, times) => Array.from({ length: times - 1 }, () => ({ duplicate: piece }));

const playPaths = [1, 2, 3].flatMap(v => [{ setDial: { fixture: 'path', dial: 'pick', value: v } }, { run: 'path' }]);

export const SOLUTIONS = [
  [put('in', 'slot:guess')],
  [dial('crank', 'pull', 7), dial('after', 'value', FORM_RIGHT)],
  [...sort({ ch: 'broken', oo: 'broken', co: 'formed', oh: 'formed' }), ...CH4_CHIPS.flatMap(([id, , n]) => dup(id, n))],
  [put('cool', 'slot:guess')],
  [put('cool', 'slot:answer')],
  [...sort({ hh: 'broken', cc: 'broken', hc: 'formed' }), ...dup('hc', 2), { type: { entry: 'dH', value: '-184' } }],
  [...['hf', 'hcl', 'hbr'].map((id, i) => ({ place: { piece: id, to: `slot:r${i + 1}` } })), ...playPaths]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [dial('crank', 'pull', 7), dial('after', 'value', 2)],
  [...sort({ ch: 'broken', oo: 'formed', co: 'formed', oh: 'formed' })],
  [],
  [put('warm', 'slot:answer')],
  [...sort({ hh: 'broken', cc: 'broken', hc: 'formed' }), { scale: { piece: 'hc', factor: 2 } }, { type: { entry: 'dH', value: '184' } }],
  [...['hbr', 'hcl', 'hf'].map((id, i) => ({ place: { piece: id, to: `slot:r${i + 1}` } })), ...playPaths]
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
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad(r) {
      if (r.index === 1) {
        const g = recall(KEY_1);
        if (g && GUESS_1[g]) r.frame.note(`You predicted: ${GUESS_1[g]}. Test it with the Pull knob.`);
      } else if (r.index === 4) {
        const g = recall(KEY_2);
        if (g && GUESS_2[g]) r.frame.note(`You predicted: ${GUESS_2[g]}. Test it on the bond table.`);
      }
    }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the real tables. */
export const CHECKS = { FORM_OPTIONS, FORM_RIGHT, HCL_SUMS, CH4_SUMS, NO_SUMS, CH4_BROKEN, CH4_FORMED, NO_BROKEN, NO_FORMED, HH };
export { ledgerRead, wellRead };
