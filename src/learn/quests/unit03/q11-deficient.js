/**
 * Unit 3 · Bench 11 — Three-Center Bonds (q11-deficient), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, LIG-2).
 *
 * Molecules with fewer electrons than an octet needs. Eight stages:
 *   1  what joins BF3                                                  -> a lone pair into an empty orbital
 *   2  why the B-F bond of BF3 is so short
 *   3  the strongest acid of BF3, BCl3 and BBr3
 *   4  TYPED: how many hydrogens of diborane touch both borons
 *   5  TYPED: electrons left for the bridges
 *   6  TYPED: the bond order of each bridging B-H link
 *   7  TYPED: electrons round each aluminum in Al2Cl6
 *   8  SEALED, TYPED: the isomers of a cage of twelve
 *
 * Figures: `engine/structdata-shapes.js`. No XP, no Submission, never in Standings.
 */

import { fdshortFixture, fdlengthFixture, fdhalideFixture, fddiboraneFixture, fdalclFixture, fdcageFixture } from '../../table/kits/form-deficient.js';
import { B2H6, AL2CL6, CARBORANES } from '../../engine/structdata-shapes.js';
import { widget, typedOn, choiceOn, typedCheck, choiceCheck, CHOICE_AT, TYPED_AT, put, dial, typed, opened } from '../form-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };
export const VOCABULARY = [];
export const BUILDS_ON = ['unit03/q10-angles'];
export function toolNoteFor() { return null; }

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-join',
    title: 'Two Electrons Short',
    ...choiceOn([['nh3', '$\\ce{NH3}$'], ['ch4', '$\\ce{CH4}$'], ['nh4', '$\\ce{NH4+}$']], fdshortFixture('short', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'Boron brings three electrons and makes three bonds, so it has only six electrons round it. One of its p orbitals is empty.' },
    prompt: 'Which of these three forms a bond to boron trifluoride?',
    widget,
    hints: [
      'Look for what boron is missing.',
      'Compare the electrons that each of the three has left over after its own bonds.',
      'Both electrons of the new bond must come from one molecule, since boron has none to give.'
    ],
    check: choiceCheck('nh3', {
      ch4: 'Every electron round carbon is already in a bond to hydrogen, so it has none to share with boron.',
      nh4: 'Nitrogen has used its lone pair to hold the fourth hydrogen, so nothing is left for boron.'
    }),
    reward: { log: '$\\ce{BF3 + NH3 -> F3B-NH3}$, a white solid.', title: 'A Pair From One Side', body: 'Ammonia\'s lone pair fills boron\'s empty orbital, and both gases become one white solid. Boron trifluoride is the Lewis acid, and ammonia the Lewis base.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-short',
    title: 'A Bond Too Short',
    ...choiceOn([['back', 'F shares a lone pair with B'], ['small', 'B is smaller in $\\ce{BF3}$'], ['ionic', 'B and F are ions']], fdlengthFixture('length', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'A single B–F bond is about 140 pm long, as in $\\ce{BF4-}$. In $\\ce{BF3}$ it is 131 pm, and a shorter bond has more electrons in it.' },
    prompt: 'Why are the bonds of boron trifluoride so short?',
    widget,
    hints: [
      'Look for what boron has in one of them and lacks in the other.',
      'Compare how fluorine\'s lone pairs stand with how boron\'s empty orbital stands.',
      'Two p orbitals side by side on neighboring atoms can overlap, so ask which electrons would fill the result.'
    ],
    check: choiceCheck('back', {
      small: 'The same atom forms both. Look for extra electrons between boron and fluorine.',
      ionic: 'Boron trifluoride is a gas of small molecules, so it does not hold together as ions. Look at the orbitals.'
    }),
    reward: { log: 'B–F 131 pm: partly double.', title: 'Partly a Double Bond', body: 'A lone pair of fluorine overlaps boron\'s empty p orbital, so each bond is partly double. In $\\ce{BF4-}$ the orbital is in use and the bonds are plain single ones.' }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-halides',
    title: 'Which Takes a Pair Most Strongly?',
    ...choiceOn([['f', '$\\ce{BF3}$'], ['cl', '$\\ce{BCl3}$'], ['br', '$\\ce{BBr3}$']], fdhalideFixture('halide', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'The better a halogen\'s filled orbital overlaps boron\'s empty one, the less boron needs a pair from anywhere else. Overlap is best between orbitals of the same size.' },
    prompt: 'Which boron halide is the strongest Lewis acid?',
    widget,
    hints: [
      'Compare the size of the amber orbital with the gray one in each picture.',
      'Decide in which halide the halogen fills boron\'s empty orbital least well.',
      'A boron whose own halogens help it least takes a pair from a base most strongly.'
    ],
    check: choiceCheck('br', {
      f: 'Fluorine attracts electrons most, but its 2p orbital also fits boron\'s best and fills it partly. That weakens the acid.',
      cl: 'Chlorine\'s 3p orbital fits boron\'s 2p badly. One of the others fits worse still.'
    }),
    reward: { log: 'Heat with pyridine: $\\ce{BF3}$ −105, $\\ce{BCl3}$ −128, $\\ce{BBr3}$ −134 kJ/mol.', title: 'The Reverse of What F Suggests', body: 'Bromine\'s 4p orbital is far larger than boron\'s 2p and barely overlaps it. With the base pyridine, $\\ce{BBr3}$ releases 134 kJ/mol and $\\ce{BF3}$ only 105.' }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-bridges',
    title: 'Six Hydrogens, Eight Contacts',
    briefing: { speaker: SPEAKER, body: 'Two $\\ce{BH3}$ units join into diborane, $\\ce{B2H6}$. Each boron in it touches four hydrogens, which is more than the formula seems to allow.' },
    prompt: 'How many hydrogens of diborane touch both borons?',
    entry: { id: 'n', label: 'H atoms between', unit: '' },
    widget,
    table: typedOn(fddiboraneFixture('dib', TYPED_AT, 'known')),
    hints: [
      'Count the contacts between boron and hydrogen in the whole molecule.',
      'Compare the number of contacts with the number of hydrogens.',
      'A hydrogen that touches both borons is counted twice.'
    ],
    check: typedCheck('n', B2H6.bridging, {
      ask: 'Type a number of hydrogens.', abs: 0.01,
      misses: [
        [4, 'Four shared by both would leave each boron touching more than four. Count contacts: two borons, four each.'],
        [0, 'Six hydrogens that each touch one boron make only six contacts. There are eight.'],
        [1, 'One shared hydrogen gives seven contacts. There are eight.'],
        [3, 'Three shared hydrogens give nine contacts. There are eight.']
      ],
      other: 'Two borons with four contacts each make eight. Six hydrogens make six, and each shared one adds another.'
    }),
    reward: {
      log: '$\\ce{B2H6}$: 4 outer H, 2 bridging H.',
      title: 'Two Bridges',
      body: 'Eight contacts among six hydrogens means two of them touch both borons. They are bridging hydrogens, one above the molecule and one below.',
      math: {
        find: 'how many hydrogens are shared',
        steps: [
          { tex: '2\\,\\ce{B} \\times \\hl{4} = 8\\text{ contacts}', say: 'Each boron touches four hydrogens.' },
          { tex: '8 - \\hl{6}\\,\\ce{H} = \\hl{2}', say: 'Each hydrogen gives one contact, and a shared one gives one more.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-left',
    title: 'What Is Left for the Bridges',
    briefing: {
      speaker: SPEAKER,
      body: 'Here is the molecule. An ordinary bond uses two electrons, and the four outer B–H bonds are ordinary.',
      worked: {
        find: 'the valence electrons of ethane, $\\ce{C2H6}$, left for its C–C bond',
        steps: [
          { tex: '2 \\times 4 + 6 \\times 1 = \\hl{14}', say: 'Add up the valence electrons of every atom.' },
          { tex: '14 - 6 \\times 2 = \\hl{2}', say: 'Six C–H bonds use twelve, which leaves one pair.' }
        ]
      }
    },
    prompt: 'How many electrons are left to hold the two bridges?',
    entry: { id: 'n', label: 'Electrons left', unit: '' },
    widget,
    table: typedOn(fddiboraneFixture('dib', TYPED_AT, 'count')),
    hints: [
      'Add up the valence electrons of all eight atoms.',
      'Take away what the four outer bonds use.',
      'Compare the result with what four ordinary bonds to the bridges would need.'
    ],
    check: typedCheck('n', B2H6.left, {
      ask: 'Type a number of electrons.', abs: 0.01,
      misses: [
        [8, 'Eight is what four ordinary bonds would need. Count what the molecule has.'],
        [12, 'That is all of its valence electrons. The outer bonds use some.'],
        [2, 'Check the total: two borons with three each, and six hydrogens with one each.'],
        [6, 'There are four outer bonds, and each uses two electrons.']
      ],
      other: 'Twelve valence electrons in all, less two for each of the four outer bonds.'
    }),
    reward: {
      log: '12 − 8 = 4 electrons for two bridges.',
      title: 'Four Electrons, Four Links',
      body: 'The molecule has twelve valence electrons and its outer bonds use eight. Four are left, two for each bridge, where four ordinary bonds would need eight.',
      math: {
        find: 'the electrons left for the bridges',
        steps: [
          { tex: '2 \\times 3 + 6 \\times 1 = \\hl{12}', say: 'Two borons and six hydrogens.' },
          { tex: '12 - \\hl{4} \\times 2 = \\hl{4}', say: 'Each of the four outer bonds takes two.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-order',
    title: 'Two Electrons, Three Atoms',
    briefing: { speaker: SPEAKER, body: 'In each bridge a single pair of electrons holds three atoms: boron, hydrogen, boron. This is a three-center two-electron bond.' },
    prompt: 'What is the bond order of each B–H link in a bridge?',
    entry: { id: 'bo', label: 'Bond order', unit: '' },
    widget,
    table: typedOn(fddiboraneFixture('dib', TYPED_AT, 'order')),
    hints: [
      'Count the B–H links in one bridge.',
      'Share one pair of electrons equally among those links.',
      'A bond order of 1 means a whole pair, so compare the length of a bridge link with an outer bond.'
    ],
    check: typedCheck('bo', B2H6.order, {
      ask: 'Type a bond order.', abs: 0.01,
      misses: [
        [1, 'A whole pair would be an order of 1. Here one pair serves two links, and they are longer than ordinary bonds.'],
        [2, 'That counts electrons, not pairs, and a link holds fewer.'],
        [2 / 3, 'The pair is shared by three atoms, but it makes two links.'],
        [0.25, 'Each bridge has a pair of its own. Share that one pair between its two links.'],
        [1.5, 'Three atoms do not make more electrons. One pair serves two links.']
      ],
      other: 'One pair, divided between two links.'
    }),
    reward: {
      log: 'Bridging B–H: order $\\frac{1}{2}$, 133 pm.',
      title: 'Half a Bond Each',
      body: 'One pair shared by two links gives each an order of one half. That is why a bridge link is 133 pm long and an ordinary B–H bond only 119 pm.',
      math: {
        find: 'the order of each bridging link',
        steps: [
          { tex: '\\text{bond order} = \\frac{\\text{bonding pairs}}{\\text{links}}', say: 'The pair is shared equally by the links it makes.' },
          { tex: '= \\frac{\\hl{1}}{\\hl{2}} = \\hl{0.5}', say: 'One pair, two links.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-aluminum',
    title: 'Aluminum Chloride as a Gas',
    briefing: { speaker: SPEAKER, body: 'Aluminum chloride is two electrons short of an octet too, but chlorine still has lone pairs. Weighing the vapor shows what its molecules do about it.' },
    prompt: 'In the vapor\'s molecule, how many electrons surround each aluminum?',
    entry: { id: 'n', label: 'Electrons round Al', unit: '' },
    widget,
    table: typedOn(fdalclFixture('al', TYPED_AT)),
    hints: [
      'Compare the molar mass of the vapor with that of one $\\ce{AlCl3}$.',
      'Ask what a chlorine on one unit could offer the aluminum of the other.',
      'Count the pairs round one aluminum after that, its own three bonds and any new one.'
    ],
    check: typedCheck('n', AL2CL6.electrons, {
      ask: 'Type a number of electrons.', abs: 0.01,
      misses: [
        [6, 'That is one $\\ce{AlCl3}$ on its own. The vapor\'s molecule is twice as heavy.'],
        [7, 'Electrons are shared in pairs here. A chlorine offers both electrons of a lone pair.'],
        [10, 'Each aluminum gains one pair from a chlorine on the other unit, not two.'],
        [4, 'That is the number of bonds. Count the electrons in them.'],
        [12, 'Each aluminum gains one pair from the other unit, not three.']
      ],
      other: 'The molecule is $\\ce{Al2Cl6}$. Each aluminum has three bonds of its own and one more from a lone pair across the way.'
    }),
    reward: {
      log: 'Vapor: $\\ce{Al2Cl6}$, 8 electrons round each Al.',
      title: 'Bridges With Full Pairs',
      body: 'The vapor is $\\ce{Al2Cl6}$. Two chlorines each give a lone pair to the other aluminum, so every link is a whole bond, unlike the bridges in diborane.',
      math: {
        find: 'the molecule in the vapor, and the electrons round aluminum',
        steps: [
          { tex: '\\frac{\\hl{267}}{\\hl{133.3}} = 2', say: 'The molecule is two units of $\\ce{AlCl3}$.' },
          { tex: '3 \\times 2 + \\hl{1} \\times 2 = \\hl{8}', say: 'Three bonds of its own, and a lone pair from a chlorine of the other unit.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-cage',
    title: 'The Cage of Twelve',
    briefing: { speaker: SPEAKER, body: 'Boron shares electrons so widely that it builds closed cages. In this one, two of the twelve corners are carbon, and every corner is the same distance from the middle.' },
    prompt: 'How many isomers does $\\ce{C2B10H12}$ have?',
    entry: { id: 'n', label: 'Isomers', unit: '' },
    widget,
    table: typedOn(fdcageFixture('cage', TYPED_AT)),
    hints: [
      'Keep one carbon at the top and move the other from corner to corner.',
      'Compare how far apart the two carbons are each time.',
      'Two arrangements with the same distance can be turned into each other, so they are one isomer.'
    ],
    check: typedCheck('n', CARBORANES, {
      ask: 'Type a number of isomers.', abs: 0.01,
      misses: [
        [11, 'Many of those eleven places are the same molecule turned round. Compare the distance between the carbons.'],
        [2, 'A cage of six gives two. Here there is a ring of corners next to the top one, a ring farther down, and one more.'],
        [4, 'The corners below the top lie in two rings of five and one at the bottom.'],
        [1, 'Move the second carbon to the bottom and then next to the first. Those cannot be turned into each other.'],
        [12, 'Fix one carbon at the top, since all corners are alike, and count the different distances.']
      ],
      other: 'Count the different distances from the top corner to the rest.'
    }),
    reward: { log: 'Carborane $\\ce{C2B10H12}$: 3 isomers.', title: 'Near, Farther, Opposite', body: 'The second carbon can be next to the first, one corner farther away, or straight across. Those three distances are three isomers, named ortho, meta and para.' }
  }
];

export const DEBRIEF = {
  title: 'Three-Center Bonds Settled',
  body: 'Boron and aluminum come up short of an octet. They take a pair from a base, a lone pair from their own halogens, a bridge with full bonds, or a pair spread over three atoms, where each link is half a bond.'
};

export const SOLUTIONS = [
  [put('nh3')],
  [put('back')],
  [put('br')],
  [typed('n', '2')],
  [typed('n', '4')],
  [typed('bo', '0.5')],
  [typed('n', '8')],
  [dial('cage', 'second', 6), typed('n', '3')]
];

export const MISSES = [
  [put('ch4')],
  [put('small')],
  [put('f')],
  [typed('n', '0')],
  [typed('n', '8')],
  [typed('bo', '1')],
  [typed('n', '6')],
  [typed('n', '11')]
];

export const { stateFor, mount } = opened(STAGES, DEBRIEF);

export const CHECKS = { BRIDGING: B2H6.bridging, LEFT: B2H6.left, CARBORANES };
