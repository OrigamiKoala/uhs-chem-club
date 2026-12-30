/**
 * Unit 7 · Bench 2 — Names and Formulas (q2-names)
 *
 * The labelling shed of the foundry, on the pot kit (`table/kits/pot.js`, the bench's own instruments in `pot-names.js`): ion chips, a cell
 * (a tray) with a charge needle, a label strip with slots for name cards, and a window that shows what is inside a crate. Every reading is
 * `reactdata.js` / `reactdata-names.js`; nothing on the table is authored. Not a CED topic: every AP unit assumes it (the chart says so).
 *
 *   1  PREDICT: the formula Mg2+ and Cl- make                                   (the held model: one of each, side by side)
 *   2  TEST: build the smallest group with no charge in a cell                   -> ionic formula
 *   3  name the group of Mg2+ and O2-                                            -> naming ionic compounds (-ide)
 *   4  name FeO and Fe2O3 (the iron chips print no charge)                       -> Roman numeral = charge of one metal ion
 *   5  dissolve two crates; write the formula of the second                      -> polyatomic ion, brackets
 *   6  look into a crate of molecules; write the prefixes                        -> molecular prefixes
 *   7  name the acid made of H+ with Cl- and with NO3-                           -> acid names
 *   8  an unmarked crate: dissolve it, name it                                   -> everything at once (sealed)
 *
 * THE TEACHING STANCE. Naming is a convention, so the convention is printed on the object (an example, a list of prefixes, a list of
 * ion names). What is never printed is what to apply it to: the charge the oxide chips add up to, the number of atoms the window draws,
 * which atoms the window shows joined. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { potTable, plaqueFixture, tag, chip, piecesInTray } from '../../table/kits/pot.js';
import { ionChip, crate, needleFixture, needleRead, labelerFixture, labelWords, windowFixture, windowRead } from '../../table/kits/pot-names.js';
import { nameIonic, nameMolecular, nameAcid, ionicFormula, parseFormula, IONS } from '../../engine/reactdata.js';
import { romanOf, metalChargeFrom, printedCharge, spell, atomsOfSpelled, squashName, acidWord, saltInWater, moleculeAtoms, countDrawn } from '../../engine/reactdata-names.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bionic compounds?\b/i, introducedAt: 1 },
  { term: /\bionic formulas?\b/i, introducedAt: 2 },
  { term: /\broman numerals?\b/i, introducedAt: 4 },
  { term: /\bpolyatomic ions?\b/i, introducedAt: 5 },
  { term: /\bmolecular prefix(es)?\b/i, introducedAt: 6 }
];

/** The charge needle is Tallow's; the rest is new to this bench. */
export const BUILDS_ON = ['unit01/q4-ledger'];

export const ROOM = 'foundry';

const SPEAKER = 'Vess';
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit07/q2-names';

/* ------------------------------------------------------------------
   THE CASES
   ------------------------------------------------------------------ */

const GUESS = { g1: '$\\ce{MgCl}$', g2: '$\\ce{MgCl2}$', g3: '$\\ce{Mg2Cl}$', g4: '$\\ce{Mg2Cl2}$', g5: '$\\ce{Mg3Cl2}$' };
const GUESS_RIGHT = 'g2'; // the formula `ionicFormula('Mg', 'Cl')` writes, as the card spells it

const MG_CL = ionicFormula('Mg', 'Cl');          // { nCat: 1, nAn: 2 }
const NAME_MGO = nameIonic('Mg', 'O');           // magnesium oxide
const FE_A = { cat: 'Fe2', an: 'O' };            // FeO
const FE_B = { cat: 'Fe3', an: 'O' };            // Fe2O3
const SALT_A = { cat: 'Na', an: 'Cl' };
const SALT_B = { cat: 'Ca', an: 'NO3' };
const FORMULA_B = ionicFormula(SALT_B.cat, SALT_B.an).formula; // Ca(NO3)2
const MOL_A = 'CO2';
const MOL_B = 'N2O4';
const SEALED = { cat: 'Fe3', an: 'SO4' };

/** The chips of a salt's smallest group, in order, for a cell: `n` of the cation then `n` of the anion. */
const groupIons = ({ cat, an }) => { const f = ionicFormula(cat, an); return [...Array(f.nCat).fill(cat), ...Array(f.nAn).fill(an)]; };

/* ------------------------------------------------------------------
   HELPERS
   ------------------------------------------------------------------ */

const inCell = (t, tray) => piecesInTray(t, tray).filter(p => p.kind === 'ionchip');
const countsOf = chips => chips.reduce((c, p) => { c[p.props.ion] = (c[p.props.ion] || 0) + 1; return c; }, {});
const signed = q => (q === 0 ? '0' : `${q > 0 ? '+' : '−'}${Math.abs(q)}`);
const lower = s => String(s).toLowerCase();
const wordsText = ws => ws.filter(Boolean).join(' ');
const atomsText = atoms => Object.entries(atoms).map(([el, n]) => `${el} ${n}`).join(', ');

const tagAt = (id, label, x, y) => tag(id, label, { x, y });
const chipAt = (id, label, x, y) => chip(id, label, { x, y });
const trayOf = (id, label, x, y, cols, rows, cell = 14, cellH = cell) => ({ id, label, at: { x, y }, size: { w: cols * cell, h: rows * cellH }, cell, cellH });
const inTray = (c, tray) => ({ ...c, zone: `tray:${tray}` });
/** The tray a stage's cards lie in at the start: three across, two down. */
const tbl = (spec, w, h, rec) => potTable({ ...spec, bounds: { w, h }, recorder: { at: rec || { x: w - 3, y: 2.5 }, size: { w: 5, h: 3.4 } } });
const cardsTray = (n = 'Cards', x = 96, y = 18) => trayOf('cards', n, x, y, 3, 2, 19, 12.6);

/* ------------------------------------------------------------------
   THE EIGHT STAGES
   ------------------------------------------------------------------ */
export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'What Magnesium and Chlorine Make',
    choice: { slot: 'guess', options: ['g1', 'g2', 'g3', 'g4', 'g5'] },
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'An ionic compound is made of positive and negative ions held together by attraction. A small number (subscript) in a formula counts how many of that ion are in one unit.',
      parts: [
        {
          title: 'Atoms and Ions',
          see: 'ions-form',
          body: 'An atom has equal positive protons and negative electrons, so its charge is $0$. Losing electrons leaves a positive ion (like $\\ce{Mg^{2+}}$, which lost $2$), and gaining electrons makes a negative ion (like $\\ce{Cl-}$, which gained $1$).'
        },
        {
          title: 'Ionic Compounds',
          body: 'Opposite charges attract to form an ionic compound. A small number (subscript) counts how many of that ion sit in one unit, no subscript means $1$, and a lone $-$ sign means $-1$.'
        }
      ]
    },
    prompt: 'Predict: Which formula do you expect for an ionic compound of $\\ce{Mg^{2+}}$ and $\\ce{Cl-}$?',
    widget,
    table: tbl({
      pieces: [
        ...Object.entries(GUESS).map(([id, label], i) => tagAt(id, label, 18 + (i % 3) * 32, 46 + Math.floor(i / 3) * 14)),
        { ...ionChip('show_mg', 'Mg', { x: 0, y: 0 }), zone: 'tray:show', fixed: true },
        { ...ionChip('show_cl', 'Cl', { x: 0, y: 0 }), zone: 'tray:show', fixed: true }
      ],
      fixtures: [plaqueFixture('ions', 'The two ions', { x: 30, y: 11 }, ['$\\ce{Mg^{2+}}$ and $\\ce{Cl-}$'], { w: 50 })],
      zones: {
        trays: [{ id: 'show', label: ' ', at: { x: 30, y: 28 }, size: { w: 34, h: 14 }, cell: 16, cellH: 14 }],
        slots: [{ id: 'guess', label: 'My prediction', at: { x: 96, y: 18 }, size: { w: 40, h: 14 } }]
      }
    }, 122, 66, { x: 58, y: 2.5 }),
    hints: [
      'Read the five formulas, then look at the charges on $\\ce{Mg^{2+}}$ and $\\ce{Cl-}$.',
      'Think about how $\\ce{Mg^{2+}}$ and $\\ce{Cl-}$ might combine into one formula.',
      'Choose the formula you expect; the next stage tests it.'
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
    reward: { log: 'Prediction locked in.', title: 'Now Test It', body: 'Next, build the ionic compound from its ions and read the charge meter.' }
  },

  /* ---------------------------------------------------------------- 2 */
  (() => {
    const chips = [
      ...[1, 2, 3].map(i => inTray(ionChip(`m${i}`, 'Mg', { x: 0, y: 0 }), 'bin')),
      ...[1, 2, 3, 4, 5].map(i => inTray(ionChip(`c${i}`, 'Cl', { x: 0, y: 0 }), 'bin'))
    ];
    return {
      id: 's2-group',
      title: 'Build the Group',
      briefing: {
        speaker: SPEAKER,
        body: 'Now test your prediction. Real ionic compounds have zero overall charge, so the positive and negative ion charges must add up to $0$.'
      },
      get prompt() {
        const g = recall(QUEST_KEY);
        const guess = g && GUESS[g] ? `You guessed ${GUESS[g]}. ` : '';
        return `${guess}What is the smallest group of $\\ce{Mg^{2+}}$ and $\\ce{Cl-}$ ions with zero total charge?`;
      },
      widget,
      table: tbl({
        pieces: chips,
        fixtures: [needleFixture('needle', { x: 82, y: 37 }, { tray: 'cell', w: 38, h: 38 })],
        zones: { trays: [trayOf('bin', 'Ions', 30, 20, 4, 2), trayOf('cell', 'Tray', 30, 54, 4, 2)] }
      }, 104, 70),
      hints: [
        'Watch what the charge meter does each time you add an ion to the tray.',
        'Compare the total positive charge from $\\ce{Mg^{2+}}$ with the total negative charge from $\\ce{Cl-}$.',
        'The charges must add to zero, with no extra copy of the whole group.'
      ],
      check(state) {
        const t = state.table;
        const chips = inCell(t, 'cell');
        if (!chips.length) return { ok: false, notYet: true, msg: 'Move ions into the tray.' };
        const c = countsOf(chips);
        const q = needleRead(t, 'needle').charge;
        const mg = c.Mg || 0; const cl = c.Cl || 0;
        if (mg === MG_CL.nCat && cl === MG_CL.nAn && Object.keys(c).length === 2) return { ok: true };
        if (q !== 0) return { ok: false, msg: `The charge meter reads ${signed(q)} with ${mg} Mg and ${cl} Cl in the tray.` };
        return { ok: false, msg: `The charge meter reads 0, but ${mg} Mg and ${cl} Cl is larger than the smallest group.` };
      },
      get reward() {
        const g = recall(QUEST_KEY);
        const verdict = g && GUESS[g] ? (g === GUESS_RIGHT ? 'The charge meter agreed with your guess. ' : 'The charge meter disagreed with your guess. ') : '';
        return {
          log: 'The charge meter rests on 0 for 1 $\\ce{Mg}$ and 2 $\\ce{Cl}$.',
          title: 'The Ionic Formula',
          body: `${verdict}One $\\ce{Mg^{2+}}$ and two $\\ce{Cl-}$ add up to zero, so the ionic formula is $\\ce{MgCl2}$.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const lab = labelerFixture('lab', { x: 60, y: 34 }, { parts: [null, null], slotW: 28, slotH: 11.5, gap: 2.5, pad: 1.5, title: 'Label' });
    const names = ['sodium', 'magnesium', 'chlorine', 'chloride', 'oxygen', 'oxide'];
    return {
      id: 's3-ide',
      title: 'Name the Compound',
      briefing: {
        speaker: SPEAKER,
        body: 'To name a two-element ionic compound, write the metal ion first and change the ending of the nonmetal ion to -ide. For example, $\\ce{Na+}$ and $\\ce{Cl-}$ make sodium chloride.',
        parts: [
          {
            title: 'Metals and Nonmetals',
            body: 'In Stage 2, $\\ce{Mg^{2+}}$ balanced two $\\ce{Cl-}$ ions to make $\\ce{MgCl2}$. Metals (like sodium, $\\ce{Na}$, and magnesium, $\\ce{Mg}$) form positive ions, while nonmetals (like chlorine, $\\ce{Cl}$, and oxygen, $\\ce{O}$) form negative ions.'
          },
          {
            title: 'Naming the Pair',
            body: 'To name a two-element ionic compound, keep the metal name first and change the nonmetal ending to -ide. For example, $\\ce{Na+}$ with $\\ce{Cl-}$ is sodium chloride.'
          }
        ]
      },
      prompt: 'What is the compound of $\\ce{Mg^{2+}}$ and $\\ce{O^{2-}}$ called?',
      widget,
      table: tbl({
        layout: 'as-drawn',
        pieces: [
          { ...ionChip('mg', 'Mg', { x: 0, y: 0 }), zone: 'tray:cell', fixed: true },
          { ...ionChip('ox', 'O', { x: 0, y: 0 }), zone: 'tray:cell', fixed: true },
          ...names.map((n, i) => tagAt(`w_${n}`, n, 26 + (i % 3) * 34, 52 + Math.floor(i / 3) * 13))
        ],
        fixtures: [lab.fixture, plaqueFixture('example', 'Example', { x: 74, y: 14 }, ['$\\ce{K+}$ with $\\ce{Br-}$ is called', 'potassium bromide'], { w: 66 })],
        zones: { trays: [trayOf('cell', 'Tray', 20, 14, 2, 1)], slots: lab.slots }
      }, 120, 72),
      hints: [
        'Look at the name cards, the example plate and the label slots.',
        'Compare the ions in the tray with the example on the plate.',
        'Name the metal first, then change the nonmetal\'s ending the way the example does.'
      ],
      check(state) {
        const w = labelWords(state.table, 'lab');
        if (!w[0] || !w[1]) return { ok: false, notYet: true, msg: 'Place a name card in each label slot.' };
        if (wordsText(w) === NAME_MGO) return { ok: true };
        return { ok: false, msg: `The label reads "${wordsText(w)}", while the tray holds $\\ce{Mg^{2+}}$ and $\\ce{O^{2-}}$.` };
      },
      reward: {
        log: '$\\ce{Mg^{2+}}$ with $\\ce{O^{2-}}$ is magnesium oxide.',
        title: 'Naming Ionic Compounds',
        body: 'The metal keeps its name and the nonmetal ion ends in -ide: magnesium oxide.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const A = groupIons(FE_A); const B = groupIons(FE_B);
    const mk = (prefix, ions, tray) => ions.map((ion, i) => ({ ...ionChip(`${prefix}${i + 1}`, ion, { x: 0, y: 0 }, { hide: ion.startsWith('Fe') }), zone: `tray:${tray}`, fixed: true }));
    const la = labelerFixture('la', { x: 92, y: 13 }, { parts: ['iron(', null, ') oxide'], slotW: 19, slotH: 10, gap: 0.4, pad: 1.5, title: 'Label A' });
    const lb = labelerFixture('lb', { x: 92, y: 37 }, { parts: ['iron(', null, ') oxide'], slotW: 19, slotH: 10, gap: 0.4, pad: 1.5, title: 'Label B' });
    const numerals = ['I', 'II', 'III', 'IV'];
    return {
      id: 's4-numeral',
      title: 'Name the Iron Oxides',
      briefing: {
        speaker: SPEAKER,
        body: 'Some metals form ions with different charges. A Roman numeral in parentheses gives the charge of one metal ion.',
        parts: [
          {
            title: 'Why Some Metals Need a Numeral',
            body: 'Magnesium always forms $\\ce{Mg^{2+}}$, so magnesium oxide names just one compound. Metals like iron can form ions with different charges ($\\ce{Fe^{2+}}$ or $\\ce{Fe^{3+}}$), so the name must tell them apart.'
          },
          {
            title: 'Reading Roman Numerals',
            body: 'A Roman numeral in parentheses ($\\text{I}=1$, $\\text{II}=2$, $\\text{III}=3$, $\\text{IV}=4$) gives the charge of one metal ion, placed right after the metal\'s name (as in copper(II) oxide). It never tells how many metal ions are in the formula.'
          }
        ]
      },
      prompt: 'What is the iron oxide in each tray called?',
      widget,
      table: tbl({
        pieces: [
          ...mk('a', A, 'ca'), ...mk('b', B, 'cb'),
          ...numerals.map((n, i) => chipAt(`n${n}`, `(${n})`, 56 + i * 19.5, 61))
        ],
        fixtures: [
          needleFixture('na', { x: 52, y: 14 }, { tray: 'ca', w: 22, h: 21 }), needleFixture('nb', { x: 56, y: 40 }, { tray: 'cb', w: 22, h: 22 }),
          la.fixture, lb.fixture
        ],
        zones: { trays: [trayOf('ca', 'Tray A', 22, 14, 2, 1), trayOf('cb', 'Tray B', 22, 43, 3, 2)], slots: [...la.slots, ...lb.slots] }
      }, 126, 70),
      hints: [
        'Look at the numeral cards, the oxide ions in each tray, and the charge meters.',
        'Each charge meter reads 0, so the iron ions balance the total charge of the $\\ce{O^{2-}}$ ions in that tray.',
        'Find the total negative charge from the $\\ce{O^{2-}}$ ions, then share the matching positive charge evenly across the iron ions.'
      ],
      check(state) {
        const t = state.table;
        const wa = labelWords(t, 'la')[0]; const wb = labelWords(t, 'lb')[0];
        if (!wa || !wb) return { ok: false, notYet: true, msg: 'Place a numeral card in each label slot.' };
        const visibleCharge = chips => printedCharge(chips.map(c => ({ ion: c.props.ion, hide: Boolean(c.props.hide) })));
        const want = ['ca', 'cb'].map(tray => {
          const chips = inCell(t, tray);
          const nFe = chips.filter(p => p.props.hide).length;
          return `(${romanOf(metalChargeFrom(visibleCharge(chips), nFe))})`;
        });
        if (wa === want[0] && wb === want[1]) return { ok: true };
        const bad = wa !== want[0] ? 'A' : 'B';
        const tray = bad === 'A' ? 'ca' : 'cb';
        const chips = inCell(t, tray);
        const nFe = chips.filter(p => p.props.hide).length;
        const nO = chips.length - nFe;
        const qOx = visibleCharge(chips);
        return { ok: false, msg: `Tray ${bad} has ${nFe} $\\ce{Fe}$ and ${nO} $\\ce{O^{2-}}$ (${signed(qOx)}) with a net charge of 0, while its label says ${bad === 'A' ? wa : wb}.` };
      },
      reward: {
        log: '$\\ce{FeO}$ is iron(II) oxide; $\\ce{Fe2O3}$ is iron(III) oxide.',
        title: 'The Roman Numeral',
        body: 'One iron balances $-2$ in $\\ce{FeO}$ and two irons balance $-6$ in $\\ce{Fe2O3}$, giving iron(II) oxide and iron(III) oxide. The foundry ore is iron(III) oxide.',
        math: {
          find: 'the charge of each iron ion in $\\ce{Fe2O3}$',
          steps: [
            { tex: '3 \\times (-2) = -6', say: 'Three oxide ions ($\\ce{O^{2-}}$) add up to a total charge of $-6$.' },
            { tex: '\\hl{2\\text{ Fe}} + (-6) = 0 \\implies 2\\text{ Fe} = \\hl{+6}', say: 'Because the compound is neutral, the two iron ions must total $+6$.' },
            { tex: '\\text{each Fe} = \\frac{+6}{\\hl{2}} = \\hl{+3}', say: 'Sharing $+6$ evenly between two iron ions gives $+3$ each, so the name is iron(III) oxide.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const win = windowFixture('win', { x: 34, y: 20 }, { mode: 'salt', w: 64, h: 35 });
    const fm = labelerFixture('fm', { x: 74, y: 54 }, { parts: [null, null, null, null, null], slotW: 16, slotH: 10.5, pad: 2, title: 'Formula', strip: true });
    const toks = ['Ca', 'NO₃', '(', ')', '₂', '₃'];
    return {
      id: 's5-dissolve',
      title: 'Write the Formula',
      briefing: {
        speaker: SPEAKER,
        body: 'A polyatomic ion is a group of atoms that stays together as one charged unit. Put parentheses around it when a formula has more than one.',
        parts: [
          {
            title: 'Groups That Stay Together',
            body: 'So far, each ion was a single atom. A polyatomic ion is a bonded group of atoms that moves together as one charged unit and stays intact in water.'
          },
          {
            title: 'Why Parentheses Matter',
            body: 'Put parentheses around a polyatomic ion when a formula needs more than one. For example, one $\\ce{Mg^{2+}}$ with two $\\ce{OH-}$ is $\\ce{Mg(OH)2}$, not $\\ce{MgOH2}$, so the $2$ counts the whole group.'
          }
        ]
      },
      prompt: 'What is the formula of the compound in Sample B?',
      widget,
      table: tbl({
        pieces: [
          crate('cra', 'Sample A', { x: 12, y: 46 }, { content: { type: 'salt', ...SALT_A, charges: 'none' } }),
          crate('crb', 'Sample B', { x: 12, y: 61 }, { content: { type: 'salt', ...SALT_B, charges: 'none' } }),
          ...toks.map((n, i) => inTray(chipAt(`f_${i}`, n, 0, 0), 'cards'))
        ],
        fixtures: [win.fixture, fm.fixture],
        zones: { trays: [cardsTray('Cards', 97, 20)], slots: [win.slot, ...fm.slots] }
      }, 128, 72),
      hints: [
        'Look at Sample A and Sample B in the particle view.',
        'Compare the ions in Sample A with Sample B, and notice which atoms stay joined together.',
        'Count the $\\ce{Ca}$ and $\\ce{NO3}$ units in Sample B, then write the formula using parentheses if there is more than one $\\ce{NO3}$.'
      ],
      check(state) {
        const t = state.table;
        if (!t.recorder.rows.some(r => r.label.startsWith('win|'))) return { ok: false, notYet: true, msg: 'Dissolve Sample B in the particle view first.' };
        const row = labelWords(t, 'fm');
        if (row.every(x => !x)) return { ok: false, notYet: true, msg: 'Place cards in the slots to build the formula.' };
        const text = spell(row);
        if (text === FORMULA_B) return { ok: true };
        const atoms = atomsOfSpelled(text);
        const want = saltInWater(SALT_B.cat, SALT_B.an).atoms;
        if (!atoms) return { ok: false, msg: `"${row.join('')}" is not a valid formula.` };
        return { ok: false, msg: `Your formula has ${atomsText(atoms)}, while Sample B shows ${atomsText(want)}. Check how many $\\ce{NO3}$ groups appear in Sample B.` };
      },
      reward: {
        log: 'Sample B is calcium nitrate, $\\ce{Ca(NO3)2}$.',
        title: 'Polyatomic Ions',
        body: 'Each $\\ce{NO3-}$ ion stays whole, and one $\\ce{Ca^{2+}}$ needs two of them: $\\ce{Ca(NO3)2}$.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const win = windowFixture('win', { x: 33, y: 20 }, { mode: 'molecule', w: 62, h: 35 });
    const lab = labelerFixture('lab', { x: 56, y: 54 }, { parts: [null, 'nitrogen', null, 'oxide'], slotW: 16, slotH: 10.5, pad: 2, title: 'Label' });
    const nums = ['mono', 'di', 'tri', 'tetra', 'penta'];
    return {
      id: 's6-prefix',
      title: 'Name the Molecule',
      briefing: {
        speaker: SPEAKER,
        fx: 'counts',
        body: 'Two nonmetals form neutral molecules instead of ions, so there are no charges to balance. Use a prefix to count each element\'s atoms.',
        parts: [
          {
            title: 'Molecules Instead of Ions',
            see: 'ionic-covalent',
            body: 'Every formula so far held positive and negative ions. When two nonmetals join, they share electrons into neutral molecules with no charges to balance.'
          },
          {
            title: 'Counting With Prefixes',
            body: 'Use the prefixes on the plate to count each element\'s atoms, and end the second element in -ide. Skip "mono-" on the first element (as in carbon dioxide, $\\ce{CO2}$), and drop a trailing vowel before "oxide" (so "tetraoxide" becomes "tetroxide").'
          }
        ]
      },
      prompt: 'What is the compound in Sample B called?',
      widget,
      table: tbl({
        pieces: [
          crate('cra', 'Sample A', { x: 11, y: 46 }, { shown: nameMolecular(MOL_A), content: { type: 'molecule', formula: MOL_A } }),
          crate('crb', 'Sample B', { x: 11, y: 61 }, { content: { type: 'molecule', formula: MOL_B } }),
          ...nums.map((n, i) => inTray(chipAt(`p_${n}`, n, 0, 0), 'cards'))
        ],
        fixtures: [win.fixture, lab.fixture, plaqueFixture('counts', 'Prefixes', { x: 110, y: 54 }, ['mono 1 · di 2 · tri 3', 'tetra 4 · penta 5'], { w: 34 })],
        zones: { trays: [cardsTray('Cards', 96, 20)], slots: [win.slot, ...lab.slots] }
      }, 130, 72),
      hints: [
        'Look at each sample in the particle view, then at the prefix cards.',
        'Compare the atoms drawn in the particle view with the prefix plate.',
        'Each molecular prefix says how many atoms of that element are in one molecule.'
      ],
      check(state) {
        const t = state.table;
        if (!t.recorder.rows.some(r => r.label.startsWith('win|'))) return { ok: false, notYet: true, msg: 'Inspect Sample B in the particle view first.' };
        const w = labelWords(t, 'lab');
        if (!w[0] || !w[1]) return { ok: false, notYet: true, msg: 'Place a card in each label slot.' };
        const text = `${w[0]}nitrogen ${w[1]}oxide`;
        if (squashName(text) === squashName(nameMolecular(MOL_B))) return { ok: true };
        const drawn = countDrawn(moleculeAtoms(MOL_B));
        return { ok: false, msg: `Your label says "${text}", but Sample B has ${atomsText(drawn)}.` };
      },
      reward: {
        log: '$\\ce{N2O4}$ is dinitrogen tetroxide.',
        title: 'Molecular Prefixes',
        body: 'Two nitrogens and four oxygens make dinitrogen tetroxide (tetra + oxide shortens to tetroxide).'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const la = labelerFixture('aa', { x: 28, y: 38 }, { parts: [null, 'acid'], title: 'Label A', pad: 2, slotW: 26, slotH: 12 });
    const lb = labelerFixture('ab', { x: 78, y: 38 }, { parts: [null, 'acid'], title: 'Label B', pad: 2, slotW: 26, slotH: 12 });
    const names = ['hydrochloric', 'nitric', 'hydrochloride', 'hydronitric'];
    return {
      id: 's7-acid',
      title: 'Name the Acids',
      briefing: {
        speaker: SPEAKER,
        body: 'An acid releases hydrogen ions, $\\ce{H+}$, in water. Ions ending in -ide take hydro- and -ic acid, while ions ending in -ate drop hydro- and end in -ic acid.',
        parts: [
          {
            title: 'Acids in Water',
            body: 'Earlier we named ionic compounds and nonmetal molecules. An acid is a compound made of hydrogen paired with a negative ion that releases $\\ce{H+}$ in water.'
          },
          {
            title: 'Reading the Negative Ion Ending',
            body: 'If the negative ion ends in -ide (like bromide, $\\ce{Br-}$), name the acid hydro-…-ic acid (hydrobromic acid). If it ends in -ate (like sulfate, $\\ce{SO4^{2-}}$), drop hydro- and end in -ic acid (sulfuric acid).'
          }
        ]
      },
      prompt: 'What is the acid made of the ions in each tray called?',
      widget,
      table: tbl({
        pieces: [
          { ...ionChip('ha', 'H', { x: 0, y: 0 }), zone: 'tray:ca', fixed: true }, { ...ionChip('cl', 'Cl', { x: 0, y: 0 }), zone: 'tray:ca', fixed: true },
          { ...ionChip('hb', 'H', { x: 0, y: 0 }), zone: 'tray:cb', fixed: true }, { ...ionChip('no', 'NO3', { x: 0, y: 0 }), zone: 'tray:cb', fixed: true },
          ...names.map((n, i) => tagAt(`a_${n}`, n, 16 + i * 28.5, 58))
        ],
        fixtures: [la.fixture, lb.fixture, plaqueFixture('ex', 'Ion names & examples', { x: 92, y: 14 }, ['$\\ce{Cl-}$ chloride · $\\ce{NO3-}$ nitrate', '$\\ce{HBr}$: hydrobromic acid', '$\\ce{H2SO4}$: sulfuric acid'], { w: 48 })],
        zones: { trays: [trayOf('ca', 'Tray A', 18, 14, 2, 1), trayOf('cb', 'Tray B', 50, 14, 2, 1)], slots: [...la.slots, ...lb.slots] }
      }, 118, 68, { x: 115, y: 65.5 }),
      hints: [
        'Look at the ions in each tray and the examples on the plate.',
        'Match each tray\'s negative ion to its name on the plate and check its ending (-ide or -ate).',
        'Use the negative ion\'s ending to decide whether the acid name starts with hydro-.'
      ],
      check(state) {
        const t = state.table;
        const wa = labelWords(t, 'aa')[0]; const wb = labelWords(t, 'ab')[0];
        if (!wa || !wb) return { ok: false, notYet: true, msg: 'Place a card in each label slot.' };
        const want = [acidWord('HCl'), acidWord('HNO3')];
        if (wa === want[0] && wb === want[1]) return { ok: true };
        const bad = wa !== want[0] ? 'A' : 'B';
        return { ok: false, msg: `Tray ${bad} holds $\\ce{H+}$ and ${bad === 'A' ? '$\\ce{Cl-}$' : '$\\ce{NO3-}$'}, so "${bad === 'A' ? wa : wb}" does not match the naming pattern on the examples plate.` };
      },
      reward: {
        log: '$\\ce{HCl}$ is hydrochloric acid; $\\ce{HNO3}$ is nitric acid.',
        title: 'Acid Names',
        body: '$\\ce{H+}$ with $\\ce{Cl-}$ is hydrochloric acid, and $\\ce{H+}$ with nitrate, $\\ce{NO3-}$, is nitric acid.'
      }
    };
  })(),

  /* ---------------------------------------------------------------- 8 */
  (() => {
    const win = windowFixture('win', { x: 34, y: 20 }, { mode: 'salt', w: 64, h: 35 });
    const lab = labelerFixture('lab', { x: 56, y: 54 }, { parts: [null, null, null], slotW: 18, slotH: 10.5, pad: 2.5, title: 'Label' });
    const toks = ['iron', 'copper', '(II)', '(III)', 'sulfate', 'nitrate'];
    return {
      id: 's8-sealed',
      title: 'The Unlabeled Sample',
      briefing: {
        speaker: SPEAKER,
        body: 'This unlabeled foundry sample combines charge balance, Roman numerals, and polyatomic ions. Dissolve it in the particle view, count both ions, and name it (polyatomic ions keep their own name rather than ending in -ide).'
      },
      prompt: 'What is the compound in the unlabeled sample container called?',
      widget,
      table: tbl({
        pieces: [
          crate('crx', 'Sample', { x: 12, y: 54 }, { content: { type: 'salt', ...SEALED, hide: [SEALED.cat] } }),
          ...toks.map((n, i) => inTray(chipAt(`k_${i}`, n, 0, 0), 'cards'))
        ],
        fixtures: [win.fixture, lab.fixture, plaqueFixture('names', 'Ion names', { x: 110, y: 54 }, ['$\\ce{NO3-}$ nitrate', '$\\ce{SO4^{2-}}$ sulfate'], { w: 28 })],
        zones: { trays: [cardsTray('Cards', 97, 20)], slots: [win.slot, ...lab.slots] }
      }, 128, 72),
      hints: [
        'Look at the dissolved sample in the particle view and the ion-name plate.',
        'Count the iron ions and the polyatomic ions in the water, and check the charge printed on each.',
        'Total positive and negative charges must cancel to zero, which tells you each iron ion\'s charge.'
      ],
      check(state) {
        const t = state.table;
        if (!t.recorder.rows.some(r => r.label.startsWith('win|'))) return { ok: false, notYet: true, msg: 'Dissolve the sample in the particle view first.' };
        const w = labelWords(t, 'lab');
        if (w.some(x => !x)) return { ok: false, notYet: true, msg: 'Place a card in each label slot.' };
        const text = `${w[0]}${w[1]} ${w[2]}`;
        if (text === nameIonic(SEALED.cat, SEALED.an)) return { ok: true };
        const water = saltInWater(SEALED.cat, SEALED.an);
        const metal = water.pieces[0]; const anion = water.pieces[1];
        const totalAnion = anion.count * IONS[anion.ion].q;
        return { ok: false, msg: `Your label says "${text}", while the particle view shows ${metal.count} Fe and ${anion.count} groups with charge ${IONS[anion.ion].q < 0 ? '' : '+'}${String(IONS[anion.ion].q).replace('-', '−')}.` };
      },
      reward: {
        log: 'The unlabeled sample is iron(III) sulfate.',
        title: 'The Unlabeled Sample',
        body: 'Three $\\ce{SO4^{2-}}$ ions carry $-6$, so each of the two iron ions is $3+$. That makes iron(III) sulfate, $\\ce{Fe2(SO4)3}$.',
        math: {
          find: 'the charge of each iron ion in $\\ce{Fe2(SO4)3}$',
          steps: [
            { tex: '3 \\times (-2) = -6', say: 'Three sulfate ions ($\\ce{SO4^{2-}}$) add up to a total negative charge of $-6$.' },
            { tex: '\\hl{2\\text{ Fe}} + (-6) = 0 \\implies 2\\text{ Fe} = \\hl{+6}', say: 'Because the compound has zero net charge, the two iron ions must total $+6$.' },
            { tex: '\\text{each Fe} = \\frac{+6}{\\hl{2}} = \\hl{+3}', say: 'Sharing $+6$ between two iron ions gives $+3$ each, so the name is iron(III) sulfate.' }
          ]
        }
      }
    };
  })()
];


export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'An ionic formula shows the smallest neutral group of ions, and a Roman numeral gives the charge of one metal ion. The foundry ore is iron(III) oxide, $\\ce{Fe2O3}$.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES — SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const run = id => ({ run: id });

export const SOLUTIONS = [
  [put('g2', 'slot:guess')],
  [put('m1', 'tray:cell'), put('c1', 'tray:cell'), put('c2', 'tray:cell')],
  [put('w_magnesium', 'slot:lab.s1'), put('w_oxide', 'slot:lab.s2')],
  [put('nII', 'slot:la.s1'), put('nIII', 'slot:lb.s1')],
  [put('crb', 'slot:win.seat'), run('win'), put('f_0', 'slot:fm.s1'), put('f_2', 'slot:fm.s2'), put('f_1', 'slot:fm.s3'), put('f_3', 'slot:fm.s4'), put('f_4', 'slot:fm.s5')],
  [put('crb', 'slot:win.seat'), run('win'), put('p_di', 'slot:lab.s1'), put('p_tetra', 'slot:lab.s2')],
  [put('a_hydrochloric', 'slot:aa.s1'), put('a_nitric', 'slot:ab.s1')],
  [put('crx', 'slot:win.seat'), run('win'), put('k_0', 'slot:lab.s1'), put('k_3', 'slot:lab.s2'), put('k_4', 'slot:lab.s3')]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [put('m1', 'tray:cell'), put('c1', 'tray:cell')],
  [put('w_magnesium', 'slot:lab.s1'), put('w_oxygen', 'slot:lab.s2')],
  [put('nI', 'slot:la.s1'), put('nII', 'slot:lb.s1')],
  [put('crb', 'slot:win.seat'), run('win'), put('f_0', 'slot:fm.s1'), put('f_1', 'slot:fm.s2'), put('f_4', 'slot:fm.s3')],
  [put('crb', 'slot:win.seat'), run('win'), put('p_mono', 'slot:lab.s1'), put('p_tetra', 'slot:lab.s2')],
  [put('a_hydrochloride', 'slot:aa.s1'), put('a_nitric', 'slot:ab.s1')],
  [put('crx', 'slot:win.seat'), run('win'), put('k_0', 'slot:lab.s1'), put('k_2', 'slot:lab.s2'), put('k_4', 'slot:lab.s3')]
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
  GUESS, GUESS_RIGHT, MG_CL, NAME_MGO, FE_A, FE_B, SALT_A, SALT_B, FORMULA_B, MOL_A, MOL_B, SEALED,
  answers: {
    mgcl: [MG_CL.nCat, MG_CL.nAn], mgo: NAME_MGO, feo: nameIonic(FE_A.cat, FE_A.an), fe2o3: nameIonic(FE_B.cat, FE_B.an), caNo3: FORMULA_B,
    n2o4: nameMolecular(MOL_B), hcl: nameAcid('HCl'), hno3: nameAcid('HNO3'), sealed: nameIonic(SEALED.cat, SEALED.an)
  }
};
export { windowRead, needleRead, labelWords, printedCharge, parseFormula, lower };
