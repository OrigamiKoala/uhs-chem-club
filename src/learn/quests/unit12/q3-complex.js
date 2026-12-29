/**
 * Unit 12 · Bench 3 — Complex Ions (q3-complex)
 *
 * The leach vats, on the lode kit. A metal ion and the molecules that bond round it. Eight stages and ONE click: the belief that every
 * bond is one electron from each atom. Ammonia meeting Cu²⁺ is drawn with each electron in its owner's colour, and copper's nine 3d
 * electrons stay nine: both electrons of the bond are ammonia's lone pair.
 *
 *   1  ammonia into copper(II) solution: what happens to the ions?           -> ligand, complex ion
 *   2  PREDICT: whose electrons make the bond?
 *   3  TEST: ammonia meets Cu²⁺, electrons coloured by owner                  -> coordinate bond
 *   4  water round Fe³⁺: how many bond?                                       -> coordination number
 *   5  chloride round Cu²⁺: how many bond?                                    -> it depends on the ligand's size
 *   6  build Fe³⁺ with no overall charge (a meter reads the whole)             -> charge = metal's + ligands'
 *   7  en round Ni²⁺: how many bond?                                           -> chelate
 *   8  SEALED: the drum's chromium complex has a measured charge of +1       -> [Cr(H₂O)₄Cl₂]⁺
 *
 * This quest pays no XP.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { lodeTable, beakerFixture, beakerRead, cplxFixture, cplxRead, lchoiceFixture, chosen, note, plaqueFixture, lodeLeadFixture } from '../../table/kits/lode.js';
import { LIGANDS, fitCount } from '../../engine/lodedata.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bligands?\b/i, introducedAt: 1 },
  { term: /\bcomplex ions?\b/i, introducedAt: 1 },
  { term: /\bcoordinate bonds?\b/i, introducedAt: 3 },
  { term: /\bcoordination numbers?\b/i, introducedAt: 4 },
  { term: /\bchelates?\b/i, introducedAt: 7 }
];

/** Ions and charges are this world's first two benches; a lone pair and a covalent bond are Ligar's. */
export const BUILDS_ON = ['unit12/q2-charges', 'unit03/q1-joins'];

const SPEAKER = 'Vess';
const QUEST_KEY = 'unit12/q3-complex';
const GUESS = { 'g-each': 'one from each', 'g-nh3': 'both from ammonia', 'g-cu': 'both from copper' };
const widget = { type: 'table', label: 'The bench' };
const signed = q => (q > 0 ? `+${q}` : q < 0 ? `−${-q}` : '0');

export function toolNoteFor() { return null; }

/** The refusal for a supply stage: the space left, or the count the ion holds. */
function supplyCheck(t, id, lig) {
  const r = cplxRead(t, id);
  const fit = fitCount(lig);
  if (r.added === 0) return { ok: false, notYet: true, msg: `Press "Add ${LIGANDS[lig].tex}" to attach ligands.` };
  if (r.bonded >= fit) return { ok: true };
  return { ok: false, msg: `There is still space around the ion for another ${LIGANDS[lig].tex}.` };
}

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-ammonia',
    title: 'Ammonia on Copper',
    briefing: { speaker: SPEAKER, see: 'ligand-ring', body: 'A molecule or ion bonded to a metal ion is a ligand; in water, each copper(II) ion ($\\ce{Cu^{2+}}$) carries six water ligands. The magnified view shows one ion while ammonia is added.' },
    prompt: 'What happens to the copper(II) ions when ammonia is added?',
    widget,
    table: lodeTable({
      pieces: [],
      fixtures: [
        beakerFixture('flask', { x: 61, y: 26 }, { w: 114, h: 44 }),
        lchoiceFixture('pick', 'What happens', { x: 61, y: 63 }, { list: true, w: 114, options: ['Ammonia replaces water on each ion', 'Copper turns into solid metal', 'The two liquids just mix'] })
      ]
    }, { w: 122, h: 80 }),
    hints: [
      'Watch the magnified copper ion in the particle view as you add ammonia.',
      'Compare the molecules around the copper ion before and after each press.',
      'If the liquids only mixed, the copper ion would keep the same water molecules around it.'
    ],
    check(state) {
      const t = state.table;
      const c = chosen(t, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Tap the option that matches what you saw.' };
      if (c === 'Ammonia replaces water on each ion') return { ok: true };
      const r = beakerRead(t, 'flask');
      if (!r.added) return { ok: false, msg: 'Press "Add Ammonia" first to see what changes.' };
      return { ok: false, msg: 'Mixing alone would leave the same molecules on the copper ion. Compare the particle view before and after a press.' };
    },
    reward: {
      log: 'Ammonia bonded to each $\\ce{Cu^{2+}}$.',
      title: 'Ligands and Complex Ions',
      body: 'Ammonia replaced water on each $\\ce{Cu^{2+}}$ ion. A molecule or ion bonded to a metal ion is a ligand, and the metal ion with its ligands is a complex ion.',
      model: { type: 'lodestone-scene', scene: 'ammonia-swap' }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'Whose Electrons',
    choice: { slot: 'guess', options: ['g-each', 'g-nh3', 'g-cu'] },
    predict: true,
    prompt: 'Predict: Which electrons form the bond between ammonia and a copper(II) ion?',
    widget,
    table: lodeTable({
      layout: 'as-drawn',
      pieces: [
        note('g-each', 'One electron from ammonia, one from copper', { x: 34, y: 52 }),
        note('g-nh3', 'Both electrons from ammonia', { x: 102, y: 52 }),
        note('g-cu', 'Both electrons from copper', { x: 34, y: 66 })
      ],
      fixtures: [lodeLeadFixture('lead', { x: 68, y: 23 }, { scene: 'h2-bond', title: 'A covalent bond', w: 126, h: 42 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 102, y: 66 }, size: { w: 44, h: 10 } }] }
    }, { w: 136, h: 78 }),
    hints: [
      'Watch the clip showing a normal covalent bond forming between two atoms.',
      '$\\ce{Cu^{2+}}$ has already lost electrons, while ammonia\'s nitrogen has a lone pair of unshared electrons.',
      'Think about which particle already has a free pair of electrons to share.'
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
    reward: { log: 'Prediction recorded.', title: 'Prediction Recorded', body: 'Your prediction is saved. Now watch the bond form on the bench.' }
  },

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const guess = () => GUESS[recall(QUEST_KEY)];
    return {
      id: 's3-bond',
      title: 'Counting Electrons',
      get prompt() { const g = guess(); return `Which electrons form the bond between ammonia and copper${g ? ` (you predicted ${g})` : ''}?`; },
      widget,
      table: lodeTable({
        pieces: [],
        fixtures: [
          cplxFixture('cx', { x: 61, y: 26 }, { metal: 'Cu', q: 2, mode: 'bond', title: 'Ammonia meets $\\ce{Cu^{2+}}$', w: 114, h: 44 }),
          lchoiceFixture('pick', 'The two bond electrons', { x: 61, y: 63 }, { list: true, w: 114, options: ['Ammonia\'s lone pair', 'One from each', 'Copper\'s electrons'] })
        ]
      }, { w: 122, h: 80 }),
      hints: [
        'Each electron is drawn in the color of the particle it came from.',
        'Compare copper\'s 3d count before and after "Bond", and look at the colors of the two electrons in the bond.',
        'If copper had given one electron to the bond, its 3d count would drop from 9 to 8.'
      ],
      check(state) {
        const t = state.table;
        const c = chosen(t, 'pick');
        if (!c) return { ok: false, notYet: true, msg: 'Tap your answer.' };
        if (c === 'Ammonia\'s lone pair') return { ok: true };
        if (!cplxRead(t, 'cx').bonded2) return { ok: false, msg: 'Press "Bond" first to see the bond form.' };
        return { ok: false, msg: 'Check the bond\'s two electrons: whose color are they, and did copper\'s count drop?' };
      },
      get reward() {
        const g = guess();
        const right = recall(QUEST_KEY) === 'g-nh3';
        return {
          log: 'Both bond electrons came from nitrogen.',
          title: 'Coordinate Bond',
          body: `Both bonding electrons came from nitrogen's lone pair${g ? (right ? ', matching your prediction' : `, not ${g}`) : ''}, while copper kept all nine of its own. A bond formed from one atom's lone pair is a coordinate bond.`,
          model: { type: 'lodestone-scene', scene: 'bond-pairs' }
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-water',
    title: 'Water Around Iron',
    briefing: { speaker: SPEAKER, body: 'Ligands bond in the space around a metal ion, and only so many fit before they crowd each other out. Here $\\ce{Fe^{3+}}$ starts bare, with water molecules ready to bond.' },
    prompt: 'How many water molecules can bond to one $\\ce{Fe^{3+}}$ ion?',
    widget,
    table: lodeTable({ pieces: [], fixtures: [cplxFixture('cx', { x: 61, y: 36 }, { metal: 'Fe', q: 3, mode: 'supply', lig: 'h2o', geom: 'oct', title: '$\\ce{Fe^{3+}}$ in water', w: 112, h: 64 })] }, { w: 122, h: 72 }),
    hints: [
      'Watch the dashed space around $\\ce{Fe^{3+}}$ fill up as each water molecule bonds.',
      'Notice how much space remains around the ion after each water molecule settles.',
      'Ligands keep bonding until there is no space left around the metal ion.'
    ],
    check(state) { return supplyCheck(state.table, 'cx', 'h2o'); },
    reward: {
      log: 'Six water molecules bond to $\\ce{Fe^{3+}}$.',
      title: 'Coordination Number',
      body: 'Six water molecules bond to $\\ce{Fe^{3+}}$, forming $\\ce{[Fe(H2O)6]^{3+}}$. The number of atoms bonded directly to the metal ion is its coordination number (here 6).',
      model: { type: 'lodestone-scene', scene: 'crowded' }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-chloride',
    title: 'Chloride Around Copper',
    prompt: 'How many chloride ions can bond to one $\\ce{Cu^{2+}}$ ion?',
    widget,
    table: lodeTable({ pieces: [], fixtures: [cplxFixture('cx', { x: 61, y: 36 }, { metal: 'Cu', q: 2, mode: 'supply', lig: 'cl', geom: 'tet', title: '$\\ce{Cu^{2+}}$ in strong salt solution', w: 112, h: 64 })] }, { w: 122, h: 72 }),
    hints: [
      'Watch how much space around $\\ce{Cu^{2+}}$ each larger chloride ion takes up.',
      'Compare the size of a chloride ion with the smaller water molecules from the last stage.',
      'Larger ligands fill up the space around a metal ion sooner.'
    ],
    check(state) { return supplyCheck(state.table, 'cx', 'cl'); },
    reward: {
      log: 'Four chloride ions bond to $\\ce{Cu^{2+}}$.',
      title: 'Size Sets the Count',
      body: 'Only four chloride ions fit around $\\ce{Cu^{2+}}$, forming $\\ce{[CuCl4]^{2-}}$. Because chloride ions are larger than water molecules, fewer can bond, so coordination number depends on ligand size too.',
      model: { type: 'lodestone-scene', scene: 'cl-room' }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-charge',
    title: 'Overall Charge',
    briefing: { speaker: SPEAKER, body: 'A complex ion\'s overall charge is the metal ion\'s charge plus the charge of every ligand. Water ($\\ce{H2O}$) is neutral, while each chloride ion ($\\ce{Cl-}$) carries $-1$.' },
    prompt: 'Which mix of six $\\ce{H2O}$ and $\\ce{Cl-}$ ligands gives an $\\ce{Fe^{3+}}$ complex an overall charge of $0$?',
    widget,
    table: lodeTable({ pieces: [], fixtures: [cplxFixture('cx', { x: 61, y: 36 }, { metal: 'Fe', q: 3, mode: 'cycle', palette: ['h2o', 'cl'], meter: true, title: '$\\ce{Fe^{3+}}$ with water and chloride', w: 112, h: 64 })] }, { w: 122, h: 72 }),
    hints: [
      'Watch the charge meter as you switch each ring between $\\ce{H2O}$ and $\\ce{Cl-}$.',
      'Compare how one $\\ce{H2O}$ and one $\\ce{Cl-}$ affect the total charge.',
      'Each $\\ce{Cl-}$ lowers the total by one, so count how many it takes to bring $+3$ down to $0$.'
    ],
    check(state) {
      const r = cplxRead(state.table, 'cx');
      if (r.atoms < 6) return { ok: false, notYet: true, msg: `${6 - r.atoms} ligand spot${6 - r.atoms > 1 ? 's are' : ' is'} still empty.` };
      if (r.charge === 0) return { ok: true };
      return { ok: false, msg: `The charge meter reads ${signed(r.charge)}, not 0.` };
    },
    reward: {
      log: 'Three $\\ce{Cl-}$ cancel $\\ce{Fe^{3+}}$: no charge.',
      title: 'Adding Charges',
      body: 'Three $\\ce{Cl-}$ ions ($-1$ each) cancel $\\ce{Fe^{3+}}$ ($+3$), giving $\\ce{[Fe(H2O)3Cl3]}$ with an overall charge of $0$. Neutral water ligands do not change the charge.',
      math: {
        find: 'the overall charge of $\\ce{[Fe(H2O)3Cl3]}$',
        steps: [
          { tex: '\\text{charge} = (\\text{metal}) + (\\text{each ligand})', say: 'A complex ion\'s charge is its parts\' charges added together.' },
          { tex: '\\text{charge} = \\hl{(+3) + 3(-1) + 3(0)}', say: 'Iron brings $+3$, each of the three chlorides $-1$, each of the three waters $0$.' },
          { tex: '\\text{charge} = \\hl{0}', say: 'The three $-1$ charges cancel the $+3$ exactly.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-chelate',
    title: 'Two Attachment Points',
    briefing: { speaker: SPEAKER, body: 'Ethylenediamine (en) is a chain with a nitrogen atom at each end, and both nitrogens have a lone pair: $\\ce{H2N-CH2-CH2-NH2}$.' },
    prompt: 'How many ethylenediamine (en) molecules can bond to one $\\ce{Ni^{2+}}$ ion?',
    widget,
    table: lodeTable({ pieces: [], fixtures: [cplxFixture('cx', { x: 61, y: 36 }, { metal: 'Ni', q: 2, mode: 'supply', lig: 'en', geom: 'oct', title: '$\\ce{Ni^{2+}}$ with en', w: 112, h: 64 })] }, { w: 122, h: 72 }),
    hints: [
      'Watch how many nitrogen atoms each en molecule bonds to the nickel ion.',
      'Count both the total nitrogen atoms bonded to nickel and the number of en molecules added.',
      'Each en molecule uses both of its lone pairs to bond at two spots at once.'
    ],
    check(state) { return supplyCheck(state.table, 'cx', 'en'); },
    reward: {
      log: 'Three en bond to $\\ce{Ni^{2+}}$.',
      title: 'Chelate',
      body: 'Three en molecules form six nitrogen bonds to $\\ce{Ni^{2+}}$, so the coordination number is still 6. A ligand that bonds through two or more atoms at once is a chelate.',
      model: { type: 'lodestone-scene', scene: 'chelate-grip' }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-drum',
    title: 'The Sealed Sample',
    prompt: 'Which mix of $\\ce{H2O}$ and $\\ce{Cl-}$ ligands around $\\ce{Cr^{3+}}$ matches the sealed sample?',
    widget,
    table: lodeTable({
      pieces: [],
      fixtures: [
        cplxFixture('cx', { x: 44, y: 36 }, { metal: 'Cr', q: 3, mode: 'cycle', palette: ['h2o', 'cl'], title: '$\\ce{Cr^{3+}}$ with water and chloride', w: 80, h: 64 }),
        plaqueFixture('drum', 'The sealed sample', { x: 108, y: 36 }, ['Metal: $\\ce{Cr^{3+}}$, six ligands', 'Ligands: $\\ce{H2O}$ ($0$) or $\\ce{Cl-}$ ($-1$)', 'Overall charge: $+1$'], { w: 40 })
      ]
    }, { w: 132, h: 72 }),
    hints: [
      'The sample card gives each ligand\'s charge and the charge of the whole complex.',
      'Start from $\\ce{Cr^{3+}}$\'s $+3$ and add the charge of each ligand you place.',
      'Each $\\ce{Cl-}$ lowers the total by $1$; each $\\ce{H2O}$ leaves it unchanged.'
    ],
    check(state) {
      const r = cplxRead(state.table, 'cx');
      if (r.atoms < 6) return { ok: false, notYet: true, msg: `${6 - r.atoms} ligand spot${6 - r.atoms > 1 ? 's are' : ' is'} still empty.` };
      if (r.charge === 1) return { ok: true };
      return { ok: false, msg: 'Add $+3$ for $\\ce{Cr^{3+}}$ and $-1$ for each $\\ce{Cl-}$ ($\\ce{H2O}$ adds $0$). Your build does not add up to $+1$.' };
    },
    reward: {
      log: 'The sample holds $\\ce{[Cr(H2O)4Cl2]+}$.',
      title: 'Reading the Charge',
      body: 'Two $\\ce{Cl-}$ and four $\\ce{H2O}$ give $+3 - 2 = +1$, so the sample holds $\\ce{[Cr(H2O)4Cl2]+}$. The overall charge reveals how many chloride ions are attached.',
      math: {
        find: 'how many $\\ce{Cl-}$ ligands give a charge of $+1$',
        key: [['n', 'the number of $\\ce{Cl-}$ ligands; the other $6 - n$ are $\\ce{H2O}$']],
        steps: [
          { tex: '(+3) + n(-1) + (6 - n)(0) = +1', say: 'Chromium\'s $+3$, plus $-1$ for each chloride and $0$ for each water, must make $+1$.' },
          { tex: '\\hl{3 - n} = 1', say: 'The waters add nothing, so only the chlorides change the total.' },
          { tex: 'n = \\hl{2}', say: 'Two chlorides take $+3$ down to $+1$; the other four places hold water.' }
        ]
      }
    }
  }
];


export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [{ heading: 'What You Found', body: 'Ligands bond to a metal ion by donating lone pairs, filling as many spots as fit. The overall charge of the complex is the metal ion\'s charge plus the charges of its ligands.' }]
};

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const site = (i, v) => dial('cx', `s${i}`, v);

export const SOLUTIONS = [
  [{ run: 'flask' }, { run: 'flask' }, dial('pick', 'value', 1)],
  [put('g-each', 'slot:guess')],
  [{ run: 'cx' }, dial('pick', 'value', 1)],
  [dial('cx', 'add', 6)],
  [dial('cx', 'add', 4)],
  [site(0, 2), site(1, 2), site(2, 2), site(3, 1), site(4, 1), site(5, 1)],
  [dial('cx', 'add', 3)],
  [site(0, 2), site(1, 2), site(2, 1), site(3, 1), site(4, 1), site(5, 1)]
];

export const MISSES = [
  [{ run: 'flask' }, dial('pick', 'value', 3)],
  [],
  [{ run: 'cx' }, dial('pick', 'value', 2)],
  [dial('cx', 'add', 5)],
  [dial('cx', 'add', 3)],
  [site(0, 2), site(1, 2), site(2, 1), site(3, 1), site(4, 1), site(5, 1)],
  [dial('cx', 'add', 2)],
  [site(0, 2), site(1, 2), site(2, 2), site(3, 1), site(4, 1), site(5, 1)]
];

function blankState() { return {}; }
export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}
