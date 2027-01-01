/**
 * Unit 3 · Bench 10 — Odd Molecular Shapes (q10-angles), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, LIG-1).
 *
 * What changes an angle, which atom goes where, and a molecule that is two ions as a solid. Eight stages:
 *   1  the widest angle of NO2+, NO2 and NO2-                          -> an unpaired electron pushes less than a pair
 *   2  how NF3's angle compares with ammonia's                         -> where the bonding pairs lie
 *   3  place two lone pairs among five places
 *   4  the middle atom of the thiocyanate ion                          -> formal charges
 *   5  TYPED: the charge on carbon in fulminate
 *   6  why a nitrogen with a lone pair can be flat
 *   7  build the two ions in solid phosphorus pentachloride
 *   8  SEALED, TYPED: an angle in a salt never shown
 *
 * Figures: `engine/structdata-shapes.js`. No XP, no Submission, never in Standings.
 */

import { fanitroFixture, fapairsFixture, faplacesFixture, placesOf, faorderFixture, falewisFixture, faflatFixture, fasolidFixture, clustersOf, fasaltFixture } from '../../table/kits/form-angles.js';
import { ANGLE, FULMINATE_C, ORDERS } from '../../engine/structdata-shapes.js';
import { widget, typedOn, choiceOn, typedCheck, choiceCheck, CHOICE_AT, TYPED_AT, put, dial, typed, opened } from '../form-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };
export const VOCABULARY = [];
export const BUILDS_ON = ['unit03/q6-shape', 'unit03/q5-resonance'];
export function toolNoteFor() { return null; }

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-nitro',
    title: 'None, One or Two',
    ...choiceOn([['plus', '$\\ce{NO2+}$'], ['none', '$\\ce{NO2}$'], ['minus', '$\\ce{NO2-}$']], fanitroFixture('nitro', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'These three differ by one electron each, and that electron sits on nitrogen. Every group of electrons round nitrogen pushes the others away, and a group of two pushes harder than one.' },
    prompt: 'Which has the widest O–N–O angle?',
    widget,
    hints: [
      'Look at what each nitrogen keeps to itself besides its two bonds.',
      'Compare how hard a lone pair, one electron and nothing at all push the two oxygens together.',
      'With only two groups round an atom, ask how far apart they can get.'
    ],
    check: choiceCheck('plus', {
      none: 'Its one leftover electron still pushes the oxygens together a little. One of the three has nothing left over.',
      minus: 'Its lone pair pushes the two oxygens closest together, which makes this the narrowest.'
    }),
    reward: { log: '$\\ce{NO2+}$ 180°, $\\ce{NO2}$ 134°, $\\ce{NO2-}$ 115°.', title: '180, 134, 115', body: 'With nothing left on nitrogen the two oxygens stand opposite, at 180°. One electron closes the angle to 134° and a lone pair to 115°.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-pull',
    title: 'Pairs Pulled Away',
    ...choiceOn([['less', 'Less than 107°'], ['same', 'Exactly 107°'], ['more', 'More than 107°']], fapairsFixture('pairs', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'All three molecules have three bonds and one lone pair. Their angles still differ, because the bonding pairs do not lie at the same distance from the middle atom.' },
    prompt: 'What is the F–N–F angle in nitrogen trifluoride?',
    widget,
    hints: [
      'Find where the bonding pairs lie in ammonia and in phosphine.',
      'Compare the angle of the molecule whose pairs are close in with the one whose pairs are far out.',
      'Ask which atom of an N–F bond attracts the pair more, and where that puts it.'
    ],
    check: choiceCheck('less', {
      same: 'The count of pairs is the same, but fluorine draws the bonding pairs outward. Compare ammonia with phosphine.',
      more: 'Pairs farther from nitrogen crowd one another less, so they can be pushed closer together. Compare phosphine.'
    }),
    reward: { log: '$\\ce{NF3}$ 102°, $\\ce{NH3}$ 107°, $\\ce{PH3}$ 93.5°.', title: 'Narrower by Five Degrees', body: 'Fluorine holds the bonding pairs far from nitrogen, where they crowd each other less. The lone pair then closes the angle to 102°.' }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-clf3',
    title: 'Two Lone Pairs, Five Places',
    briefing: { speaker: SPEAKER, body: 'Chlorine trifluoride has five electron pairs round chlorine: three bonds and two lone pairs. Pairs at right angles repel most, and two lone pairs at right angles worst of all.' },
    prompt: 'Place the two lone pairs where the molecule has the least repulsion.',
    widget,
    table: typedOn(faplacesFixture('five', TYPED_AT)),
    hints: [
      'Try the lone pairs in several places and read both counts of right angles.',
      'First rule out any arrangement with two lone pairs at right angles to each other.',
      'Among those that are left, compare how many right angles lie between a lone pair and a bond.'
    ],
    check(state) {
      const [i, j] = placesOf(state.table.fixtures.five); const ring = [i, j].filter(k => k > 1).length;
      if (i === j) return { ok: false, notYet: true, msg: 'Give each lone pair a place of its own.' };
      if (ring === 2) return { ok: true };
      if (ring === 1) return { ok: false, msg: 'The two lone pairs stand at right angles to each other, which is the worst repulsion there is.' };
      return { ok: false, msg: 'Each lone pair stands at right angles to all three bonds, six right angles in all. Another arrangement has fewer.' };
    },
    reward: { log: '$\\ce{ClF3}$: both lone pairs round the middle; T-shaped.', title: 'A Molecule Shaped Like a T', body: 'Round the middle, the two lone pairs are 120° apart and make only four right angles with bonds. The three fluorines are left in the shape of a T.' }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-order',
    title: 'Who Goes in the Middle',
    ...choiceOn([['S', 'Sulfur'], ['C', 'Carbon'], ['N', 'Nitrogen']], faorderFixture('order', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'The thiocyanate ion has one sulfur, one carbon and one nitrogen. Three orders give every atom eight electrons, and formal charges tell them apart.' },
    prompt: 'Which atom is in the middle of the thiocyanate ion?',
    widget,
    hints: [
      'Work out the formal charge on each atom in each of the three drawings.',
      'Compare valence electrons with the dots on the atom plus half of its shared electrons.',
      'The best order keeps every charge as close to zero as it can.'
    ],
    check: choiceCheck('C', {
      S: 'With sulfur in the middle the charges are −2 on carbon, +2 on sulfur and −1 on nitrogen.',
      N: 'With nitrogen in the middle the charges are −2 on carbon, +1 on nitrogen and 0 on sulfur.'
    }),
    reward: {
      log: 'Thiocyanate: S–C–N.',
      title: 'Smallest Charges Win',
      body: 'With carbon in the middle the charges are 0, 0 and −1, with the −1 on nitrogen. Every other order puts −2 on carbon.',
      math: {
        find: 'the formal charges with carbon in the middle',
        steps: [
          { tex: '\\ce{S}: \\; 6 - 4 - \\tfrac{1}{2}(4) = \\hl{0}', say: 'Valence electrons, less the dots, less half of the shared electrons.' },
          { tex: '\\ce{C}: \\; 4 - 0 - \\tfrac{1}{2}(8) = \\hl{0}', say: 'Carbon has no dots and four bonds.' },
          { tex: '\\ce{N}: \\; 5 - 4 - \\tfrac{1}{2}(4) = \\hl{-1}', say: 'The three charges add up to the charge of the ion.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-fulminate',
    title: 'The Same Atoms, Out of Order',
    briefing: {
      speaker: SPEAKER,
      body: 'Cyanate, $\\ce{OCN-}$, is a stable ion. Fulminate has the same three atoms with nitrogen in the middle, and its salts set off explosives.',
      worked: {
        find: 'the formal charge on nitrogen in cyanate, drawn $\\ce{O=C=N-}$',
        steps: [
          { tex: '5 - \\hl{4} - \\tfrac{1}{2}(\\hl{4})', say: 'Nitrogen has five valence electrons, four dots and two shared pairs.' },
          { tex: '= \\hl{-1}', say: 'Oxygen and carbon come out at zero, so the charge of the ion is on nitrogen.' }
        ]
      }
    },
    prompt: 'What is the formal charge on carbon in this structure?',
    entry: { id: 'q', label: 'Charge on C', unit: '' },
    widget,
    table: typedOn(falewisFixture('cno', TYPED_AT)),
    hints: [
      'Count the dots on carbon and the lines that reach it.',
      'Compare the electrons carbon has here with the four it brings.',
      'Half of each shared pair counts for carbon.'
    ],
    check: typedCheck('q', FULMINATE_C, {
      ask: 'Type the charge, with its sign.', abs: 0.01,
      misses: [
        [1, 'Check the sign: carbon has more electrons here than the four it brings.'],
        [0, 'Carbon has two dots and three bonds. Count half of the shared electrons and both dots.'],
        [-4, 'Only half of the six shared electrons count for carbon.'],
        [2, 'Count the lone pair on carbon as well as its half of the bonds.']
      ],
      other: 'Take carbon\'s four valence electrons, subtract the dots on it, then subtract half of its shared electrons.'
    }),
    reward: {
      log: 'Fulminate: −1 on C, +1 on N, −1 on O.',
      title: 'Charges That Warn',
      body: 'Carbon holds five electrons of its own here, so its charge is −1. Nitrogen is at +1 and oxygen at −1, a worse arrangement than cyanate\'s, which is why fulminates explode.',
      math: {
        find: 'the formal charge on carbon',
        steps: [
          { tex: '4 - \\hl{2} - \\tfrac{1}{2}(\\hl{6})', say: 'Four valence electrons, one lone pair, three shared pairs.' },
          { tex: '= 4 - 2 - 3 = \\hl{-1}', say: 'Carbon has one electron more than it brought.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-flat',
    title: 'A Lone Pair That Lies Flat',
    ...choiceOn([['shared', 'Its pair spreads to C and O'], ['gone', 'N has no lone pair'], ['small', 'H atoms repel less']], faflatFixture('flat', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'Count the pairs round nitrogen in formamide and you get three bonds and one lone pair, the same as in ammonia. Ammonia is a pyramid, and formamide is flat.' },
    prompt: 'Why is nitrogen flat in formamide?',
    widget,
    hints: [
      'Turn both molecules until you see them edge on.',
      'Compare the length of the C–N bond in formamide with a plain single bond.',
      'A bond shorter than a single bond has extra electrons in it, so ask where they came from.'
    ],
    check: choiceCheck('shared', {
      gone: 'Nitrogen brings five electrons and makes three single bonds, so two are left. Something has happened to that pair.',
      small: 'Both nitrogens carry hydrogen, so that is no difference between them. Look at the C–N bond.'
    }),
    reward: { log: 'Formamide: C–N 135 pm, partly double.', title: 'Part of a Double Bond', body: 'A second resonance structure has C=N and a negative oxygen. Nitrogen\'s pair spreads over N, C and O, which shortens the bond and needs all those atoms in one plane.' }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-solid',
    title: 'What the Solid Hides',
    briefing: { speaker: SPEAKER, body: 'In its vapor, phosphorus pentachloride is single $\\ce{PCl5}$ molecules. X-rays of the solid show two kinds of phosphorus, in equal numbers, and no $\\ce{PCl5}$ at all.' },
    prompt: 'How many chlorines does each kind of phosphorus hold?',
    widget,
    table: typedOn(fasolidFixture('solid', TYPED_AT)),
    hints: [
      'Change one cluster at a time and read the angles of the model you have built.',
      'Compare your model\'s angles with the ones X-rays gave for that cluster.',
      'Check that the two clusters together hold the chlorine of two $\\ce{PCl5}$ units.'
    ],
    check(state) {
      const [a, b] = clustersOf(state.table.fixtures.solid);
      if (a === 4 && b === 6) return { ok: true };
      if (a === 6 && b === 4) return { ok: false, msg: 'Those are the right two clusters, but the angles are the other way round.' };
      if (a === 5 && b === 5) return { ok: false, msg: 'Five chlorines give angles of 90° and 120°. X-rays found neither cluster with 120° angles.' };
      if (a !== 4) return { ok: false, msg: 'Cluster A has only angles of 109.5°. Find the number of chlorines that spreads them that way.' };
      return { ok: false, msg: 'Cluster B has neighbors only at 90°, in every direction. Find the number of chlorines that gives that.' };
    },
    reward: { log: 'Solid $\\ce{PCl5}$ is $\\ce{[PCl4]+[PCl6]-}$.', title: 'A Salt After All', body: 'One phosphorus has given a chloride ion to the other, so the solid is $\\ce{PCl4+}$ and $\\ce{PCl6-}$. Two units of $\\ce{PCl5}$ became a cation and an anion.' }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-sealed',
    title: 'The Sealed Salt',
    briefing: { speaker: SPEAKER, body: 'This salt has one nitrogen, one phosphorus and ten fluorines. Nobody has shown you its ions.' },
    prompt: 'What is the F–N–F angle in this salt?',
    entry: { id: 'angle', label: 'F–N–F angle', unit: '°' },
    widget,
    table: typedOn(fasaltFixture('salt', TYPED_AT)),
    hints: [
      'Share the ten fluorines between nitrogen and phosphorus so that one ion is a cation.',
      'Compare how many bonds nitrogen can form with how many phosphorus can.',
      'Once you know how many fluorines nitrogen holds, and that it has no lone pair, the shape follows.'
    ],
    check: typedCheck('angle', ANGLE.tetra, {
      ask: 'Type the angle in degrees.', abs: 0.6,
      misses: [
        [90, 'That is the angle round phosphorus, which holds six fluorines. Nitrogen holds fewer.'],
        [102, 'That is $\\ce{NF3}$, which has a lone pair. Here nitrogen uses that pair in a fourth bond.'],
        [107, 'That would need a lone pair on nitrogen. Here all four of its pairs are bonds.'],
        [120, 'Three fluorines would leave seven for phosphorus, more than it can hold.']
      ],
      other: 'Nitrogen can form four bonds at most, which leaves six fluorines for phosphorus. Find the angle for four bonds and no lone pair.'
    }),
    reward: { log: '$\\ce{NF4+ PF6-}$: F–N–F 109.5°.', title: 'Two Ions, Two Shapes', body: 'The salt is $\\ce{NF4+}$ and $\\ce{PF6-}$. Four equal bonds and no lone pair make the cation a tetrahedron, with every angle 109.5°.' }
  }
];

export const DEBRIEF = {
  title: 'Odd Molecular Shapes Settled',
  body: 'Lone pairs and single electrons narrow an angle, and bonding pairs held far from the middle let it close further. Formal charges settle which atom is in the middle, resonance can flatten a nitrogen, and a molecular formula can hide two ions.'
};

export const SOLUTIONS = [
  [put('plus')],
  [put('less')],
  [dial('five', 'a', 3), dial('five', 'b', 4)],
  [dial('order', 'mid', 2), put('C')],
  [typed('q', '-1')],
  [dial('flat', 'turn', 3), put('shared')],
  [dial('solid', 'a', 2), dial('solid', 'b', 4)],
  [typed('angle', '109.5')]
];

export const MISSES = [
  [put('minus')],
  [put('more')],
  [dial('five', 'a', 1), dial('five', 'b', 3)],
  [put('N')],
  [typed('q', '1')],
  [put('gone')],
  [dial('solid', 'a', 3), dial('solid', 'b', 3)],
  [typed('angle', '90')]
];

export const { stateFor, mount } = opened(STAGES, DEBRIEF);

export const CHECKS = { FULMINATE_C, CHARGES: ORDERS.find(o => o.id === 'C').charges };
