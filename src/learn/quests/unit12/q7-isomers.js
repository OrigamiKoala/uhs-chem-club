/**
 * Unit 12 · Bench 7 — Isomers of Complexes (q7-isomers), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, LOD-1).
 *
 * Naming a complex, and every way two complexes with one formula can differ. Nine stages:
 *   1  a formula and its name
 *   2  build a complex from its name
 *   3  PREDICT: with equal moles of each salt, which gives more $\ce{AgCl}$?
 *   4  TYPED: which chloride ions are inside the bracket
 *   5  one ligand, bonded through either end                         -> linkage isomers
 *   6  three alike: build the second arrangement                     -> on a face, or round the middle
 *   7  a mirror image that no turn fits                              -> optical isomers
 *   8  TYPED: count every form of an ion with three pairs
 *   9  SEALED: two salts, one formula
 *
 * Every arrangement is `engine/lodedata-isomers.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { lodeTable, cplxFixture, cplxRead, matchFixture, cNameFixture, cBuildFixture, builtNow, cSilverFixture, cLinkFixture, cMirrorFixture, cFormFixture, cTestFixture, plaqueFixture, stmt } from '../../table/kits/lode.js';
import { fitTurn } from '../../engine/lodedata.js';
import { FAC, FORMS, HYDRATES, inside } from '../../engine/lodedata-isomers.js';
import { choiceShape, picked, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';
import { judgeCard, judgeNumber, put, dial, run, typed } from '../bench-checks.js';

const QUEST_KEY = 'unit12/q7-isomers';
const GUESS = { same: 'The same amount from both', violet: 'More from the violet salt', green: 'More from the green salt' };
const SPEAKER = 'Vess';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\blinkage isomers?\b/i, introducedAt: 5 },
  { term: /\bfac(?:ial)?\b|\bmer(?:idional)?\b/, introducedAt: 6 },
  { term: /\boptical isomers?\b/i, introducedAt: 7 }
];

export const BUILDS_ON = ['unit12/q3-complex', 'unit12/q4-shapes'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => lodeTable({ fixtures: [fixture] }, { w: TYPED_BOUNDS.w, h: TYPED_BOUNDS.h });
const choiceTable = (shape, fixture) => lodeTable({ pieces: shape.pieces, zones: shape.zones, fixtures: [fixture] }, { w: CHOICE_BOUNDS.w, h: CHOICE_BOUNDS.h, recorder: CHOICE_BOUNDS.recorder });

const guess = choiceShape(stmt, Object.entries(GUESS), 'My prediction');
const names = choiceShape(stmt, [['right', 'tetraamminedichloridocobalt(III) chloride'], ['one', 'tetraamminedichloridocobalt(I) chloride'], ['three', 'tetraamminetrichloridocobalt(III)'], ['ate', 'tetraamminedichloridocobaltate(III) chloride']]);
const ends = choiceShape(stmt, [['atom', 'Which atom of $\\ce{NO2-}$ bonds to cobalt'], ['count', 'How many ligands are on cobalt'], ['charge', 'The charge of cobalt']]);
const twins = choiceShape(stmt, [['trans', 'trans, two en'], ['four', 'cis, four $\\ce{NH3}$'], ['cis', 'cis, two en'], ['all', 'All three']]);
const red = choiceShape(stmt, [['so4', '$\\ce{[Co(NH3)5(SO4)]Br}$'], ['br', '$\\ce{[Co(NH3)5Br]SO4}$'], ['both', '$\\ce{[Co(NH3)5]BrSO4}$']]);

const count = (arr, id) => arr.filter(x => x === id).length;

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-name',
    title: 'Reading a Formula',
    choice: names.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'What is bonded to the metal stands inside the bracket, and what balances its charge stands outside. The name lists the ligands first, then the metal and its charge.'
    },
    prompt: 'What is the name of $\\ce{[Co(NH3)4Cl2]Cl}$?',
    widget,
    table: choiceTable(names, cNameFixture('names', CHOICE_AT)),
    hints: [
      'Tap the three complexes that have names, and match each part of the name to the formula.',
      'Compare the names of the two whose bracket is positive with the one whose bracket is negative.',
      'Count the ligands inside the bracket, then find what charge the metal needs for the whole to be neutral.'
    ],
    check: judgeCard({ right: 'right', none: 'Choose a name.', wrong: {
      one: 'Three chloride ions carry 3−, inside and outside the bracket together, so cobalt is 3+.',
      three: 'One chloride stands outside the bracket. It is not bonded to cobalt.',
      ate: 'The ending "ate" goes with a negative bracket, as in $\\ce{K3[Fe(CN)6]}$. This one is positive.'
    } }),
    reward: {
      log: 'Name: ligands in alphabetical order, then metal and charge, then the outside ion.',
      title: 'Ligands, Then Metal',
      body: 'Four ammonia and two chloride are inside, and one chloride is outside. The counting words do not change the order: ammine comes before chlorido.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-build',
    title: 'From the Name',
    briefing: {
      speaker: SPEAKER,
      body: 'One drum still has its name, but the formula has burned off.'
    },
    prompt: 'Build potassium amminepentachloridoplatinate(IV).',
    widget,
    table: typedTable(cBuildFixture('build', TYPED_AT)),
    hints: [
      'Read how many of each ligand the name gives; no counting word means one.',
      'Compare the charge of the platinum with the total charge of the chloride ions on it.',
      'Potassium ions outside must cancel the charge that is left on the bracket.'
    ],
    check(state) {
      const n = builtNow(state.table.fixtures.build);
      if (n.nh3 + n.cl > 6) return { ok: false, msg: 'Six ligands fit on the ion. Take some off.' };
      if (n.nh3 !== 1) return { ok: false, msg: '"Ammine" with no counting word in front means one ammonia.' };
      if (n.cl !== 5) return { ok: false, msg: '"Pentachlorido" gives the number of chloride ions on the metal.' };
      if (n.k === 1) return { ok: true };
      return { ok: false, msg: `Platinum is 4+ and five chloride ions carry 5−. ${n.k ? `${n.k} potassium ions are too many for that bracket.` : 'The bracket needs something outside to balance it.'}` };
    },
    reward: {
      log: '$\\ce{K[Pt(NH3)Cl5]}$: a bracket of 1−.',
      title: 'The Name Holds It All',
      body: 'One ammonia and five chloride fill six places. $4 - 5 = -1$, so one potassium ion balances the bracket, and the ending "ate" said it would be negative.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-predict',
    title: 'One Formula, Two Colors',
    choice: guess.choice,
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Two salts both have the formula $\\ce{CrCl3.6H2O}$, and one is violet and one is pale green. Silver ions turn chloride that is loose in the water into solid $\\ce{AgCl}$.'
    },
    prompt: 'Predict: with equal moles of each salt, which gives more $\\ce{AgCl}$?',
    widget,
    table: choiceTable(guess, plaqueFixture('facts', 'The two salts', { x: 74, y: 35 }, ['Violet: $\\ce{CrCl3.6H2O}$', 'Pale green: $\\ce{CrCl3.6H2O}$', 'Silver ions are added to both'], { w: 92, h: 30 })),
    hints: [
      'Six ligands fit around each chromium, and water and chloride can both be ligands.',
      'Compare what happens to a chloride ion bonded to chromium with one that is loose.',
      'A color of its own is a sign that something different is bonded to chromium.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked for the two chromium salts.', title: 'Prediction Locked', body: 'Next, silver ions are added to each salt and the solid is weighed.' }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-inside',
    title: 'Inside or Outside',
    briefing: {
      speaker: SPEAKER,
      body: 'Two salts have the formula $\\ce{CrCl3.6H2O}$. Silver ions take only the chloride that is loose in the water, and leave what is bonded to chromium.',
      worked: {
        find: 'the $\\ce{Cl-}$ bonded in $\\ce{CoCl3.5NH3}$, if 2.504 g gives 2.866 g of $\\ce{AgCl}$',
        steps: [
          { tex: '\\frac{\\hl{2.504}}{250.4} = 0.01000\\text{ mol of salt}', say: 'Moles of the salt dissolved, at 250.4 g for each mole.' },
          { tex: '\\frac{\\hl{2.866}}{143.3} = 0.02000\\text{ mol of } \\ce{AgCl}', say: 'Moles of chloride that were loose.' },
          { tex: '3 - \\frac{0.02000}{0.01000} = \\hl{1}', say: 'Two of the three were loose, so one is bonded.' }
        ]
      }
    },
    get prompt() {
      const g = recall(QUEST_KEY), ask = 'In the pale green salt, how many $\\ce{Cl-}$ are bonded to each $\\ce{Cr^{3+}}$?';
      return GUESS[g] ? `You predicted "${GUESS[g]}". ${ask}` : ask;
    },
    entry: { id: 'n', label: '$\\ce{Cl-}$ on each $\\ce{Cr^{3+}}$', unit: '' },
    widget,
    table: typedTable(cSilverFixture('silver', TYPED_AT)),
    hints: [
      'Tap the violet salt first, where the answer is printed.',
      'Compare the moles of $\\ce{AgCl}$ with the moles of salt.',
      'The formula has three chloride ions, and silver found only the loose ones.'
    ],
    check: judgeNumber({
      entry: 'n', want: inside(HYDRATES[1]), tol: 0.02, none: 'Type a number.',
      cases: [
        [2, 'Two is how many came down as $\\ce{AgCl}$. Those were loose.'],
        [0, 'That is the violet salt, where all three came down.', 0.001],
        [3, 'Some chloride did come down with silver, so not all three are bonded.']
      ],
      other: 'Divide moles of $\\ce{AgCl}$ by moles of salt, and take that from three.'
    }),
    reward: {
      log: 'Violet: $\\ce{[Cr(H2O)6]Cl3}$. Pale green: $\\ce{[Cr(H2O)5Cl]Cl2.H2O}$.',
      title: 'One Has Moved In',
      body: 'Only two chloride ions came down for each chromium, so one is bonded. It took the place of a water molecule, and the color changed with it.',
      math: {
        find: 'the $\\ce{Cl-}$ bonded in the pale green salt',
        steps: [
          { tex: '\\frac{\\hl{2.664}}{266.4} = 0.01000\\text{ mol of salt}', say: 'Moles of the salt dissolved, at 250.4 g for each mole.' },
          { tex: '\\frac{\\hl{2.866}}{143.3} = 0.02000\\text{ mol of } \\ce{AgCl}', say: 'Moles of chloride that were loose.' },
          { tex: '3 - 2 = \\hl{1}', say: 'What did not come down is bonded.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-ends',
    title: 'The Same Ligand, Twice',
    choice: ends.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'These two solids give the same analysis, element for element. One is red and the other is yellow.'
    },
    prompt: 'What is different between the red and the yellow complex?',
    widget,
    table: choiceTable(ends, cLinkFixture('solids', CHOICE_AT)),
    hints: [
      'Tap Red and Yellow and watch the ligand that changes.',
      'Compare the readings that stay the same with the drawing.',
      'Follow the bond from cobalt to the first atom of the $\\ce{NO2-}$ in each.'
    ],
    check: judgeCard({ right: 'atom', wrong: {
      count: 'Both hold five $\\ce{NH3}$ and one $\\ce{NO2-}$.',
      charge: 'Cobalt is 3+ in both.'
    } }),
    reward: {
      log: 'Linkage isomers: one ligand bonded through different atoms.',
      title: 'Bonded by the Other End',
      body: 'The red complex is bonded through oxygen and the yellow one through nitrogen. Two complexes that differ in which atom of a ligand is bonded are linkage isomers.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-three',
    title: 'Three and Three',
    briefing: {
      speaker: SPEAKER,
      body: 'Model A holds three $\\ce{NH3}$ and three $\\ce{Cl-}$ on one cobalt. The same six ligands can be arranged in one other way.'
    },
    prompt: 'Build the other arrangement on model B, one that no turn can fit to A.',
    widget,
    table: lodeTable({
      pieces: [],
      fixtures: [
        cplxFixture('A', { x: 33, y: 29 }, { metal: 'Co', q: 3, geom: 'oct', mode: 'show', start: FAC.slice(), title: 'Model A', w: 56, h: 48 }),
        cplxFixture('B', { x: 97, y: 29 }, { metal: 'Co', q: 3, geom: 'oct', mode: 'cycle', palette: ['nh3', 'cl'], title: 'Model B', w: 56, h: 48 }),
        matchFixture('mAB', { x: 65, y: 65 }, { a: 'A', b: 'B', geom: 'oct', need: { nh3: 3, cl: 3 }, w: 64, h: 13 })
      ]
    }, { w: 130, h: 80 }),
    hints: [
      'Tap the places on model B to fill it, then press "Turn B to Fit A".',
      'Look for two chloride ions on model A that are straight across from each other.',
      'In the new arrangement at least one pair of like ligands has to stand opposite.'
    ],
    check(state) {
      const B = cplxRead(state.table, 'B').arr;
      if (B.some(x => !x)) return { ok: false, notYet: true, msg: 'Fill all six places on model B.' };
      if (count(B, 'cl') !== 3) return { ok: false, msg: 'Model B needs three $\\ce{NH3}$ and three $\\ce{Cl-}$, like model A.' };
      if (!fitTurn('oct', FAC, B)) return { ok: true };
      return { ok: false, msg: 'B can be turned to fit A, so it is the same arrangement. No two of its chloride ions are opposite.' };
    },
    reward: {
      log: 'Three alike: on one face (fac), or round the middle (mer).',
      title: 'A Face or a Belt',
      body: 'In A the three chloride ions sit at the corners of one face, all side by side: that is fac. In B they run in a line round the middle, two of them opposite: that is mer.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-mirror',
    title: 'Left Hand, Right Hand',
    choice: twins.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'A left hand and a right hand are mirror images, and no turn makes one into the other. Some complexes are like that; each en here holds two neighboring places.'
    },
    prompt: 'Which complex cannot be turned to fit its own mirror image?',
    widget,
    table: choiceTable(twins, cMirrorFixture('mirror', CHOICE_AT)),
    hints: [
      'Choose a complex, then tap "Turned to fit".',
      'Compare the two models part by part once the image has been turned.',
      'If any part is still out of place after the best turn, the two are different.'
    ],
    check: judgeCard({ right: 'cis', none: 'Choose a complex.', wrong: {
      trans: 'Turn its mirror image: every ligand lies on its like.',
      four: 'Turn its mirror image: with no en to join the places, it fits.',
      all: 'Two of the three fit their mirror images once they are turned.'
    } }),
    reward: {
      log: 'Optical isomers: mirror images that no turn makes the same.',
      title: 'Two of a Kind, Not Alike',
      body: 'The two en of the cis form are set like the blades of a propeller, one way or the other. Mirror images that cannot be turned to fit are optical isomers.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-count',
    title: 'Every Form There Is',
    briefing: {
      speaker: SPEAKER,
      body: 'Cobalt holds two $\\ce{NH3}$, two $\\ce{H2O}$ and two $\\ce{Cl-}$. A form whose mirror image cannot be turned to fit it counts as two.'
    },
    prompt: 'How many different forms does $\\ce{[Co(NH3)2(H2O)2Cl2]+}$ have in all?',
    entry: { id: 'n', label: 'Forms in all', unit: '' },
    widget,
    table: typedTable(cFormFixture('forms', TYPED_AT)),
    hints: [
      'Go through every setting of the three pairs and leave out the ones that cannot be made.',
      'For each form, read whether its mirror image can be turned to fit it.',
      'Add one more for each form that has a mirror image of its own.'
    ],
    check: judgeNumber({
      entry: 'n', want: FORMS, tol: 0.001, none: 'Type how many forms there are.',
      cases: [
        [5, 'One of those five has a mirror image that no turn fits.'],
        [8, 'Three of the eight settings cannot be made. Then look at the mirror images.'],
        [3, 'Count the forms with all three pairs opposite, and with none, as well.'],
        [4, 'Go through all the settings: there are more that can be made.']
      ],
      other: 'List the settings that can be made, then ask which have a mirror image that does not fit.'
    }),
    reward: {
      log: 'Three pairs: five arrangements, six forms with the mirror pair.',
      title: 'Five, and One Reflected',
      body: 'All opposite is one form, one pair opposite gives three, and none opposite gives one. Only that last one has a mirror image of its own, so there are six.'
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-salts',
    title: 'Two Drums, One Formula',
    choice: red.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Two drums came in with the same label, $\\ce{CoBr(SO4)(NH3)5}$. One salt is violet and the other is red.'
    },
    prompt: 'What is the formula of the red salt?',
    widget,
    table: choiceTable(red, cTestFixture('salts', CHOICE_AT)),
    hints: [
      'Add each solution in turn and see which salt gives a solid.',
      'Compare what silver finds in the red salt with what barium finds.',
      'Only an ion outside the bracket is loose in the water to be found.'
    ],
    check: judgeCard({ right: 'so4', none: 'Choose a formula.', wrong: {
      br: 'Then barium would bring sulfate down from the red salt. It stayed clear.',
      both: 'Silver found the bromide, but barium found no sulfate, so sulfate is bonded.'
    } }),
    reward: {
      log: 'The red salt is $\\ce{[Co(NH3)5(SO4)]Br}$.',
      title: 'They Traded Places',
      body: 'In the red salt bromide is loose and sulfate is bonded, and in the violet salt they are the other way round. One formula, two different ions in the water.'
    }
  }
];

export const DEBRIEF = {
  title: 'Isomers of Complexes Settled',
  body: 'Two complexes with one formula can differ in what is inside the bracket, in which atom is bonded, in where the ligands sit, or only as a left hand differs from a right. The name says which one you have.'
};

export const SOLUTIONS = [
  [dial('names', 'n', 4), put('right')],
  [dial('build', 'nh3', 2), dial('build', 'cl', 6), dial('build', 'k', 2)],
  [put('violet')],
  [dial('silver', 's', 2), typed('n', '1')],
  [dial('solids', 's', 2), put('atom')],
  [dial('B', 's0', 2), dial('B', 's1', 2), dial('B', 's2', 2), dial('B', 's3', 1), dial('B', 's4', 1), dial('B', 's5', 1), run('mAB')],
  [dial('mirror', 'c', 3), dial('mirror', 't', 2), put('cis')],
  [typed('n', '6')],
  [dial('salts', 'r', 2), dial('salts', 'r', 3), put('so4')]
];

export const MISSES = [
  [put('one')],
  [dial('build', 'nh3', 2), dial('build', 'cl', 6), dial('build', 'k', 1)],
  [],
  [typed('n', '2')],
  [put('count')],
  [dial('B', 's0', 1), dial('B', 's1', 2), dial('B', 's2', 1), dial('B', 's3', 2), dial('B', 's4', 1), dial('B', 's5', 2)],
  [put('trans')],
  [typed('n', '5')],
  [put('br')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { bonded: inside(HYDRATES[1]), forms: FORMS };
