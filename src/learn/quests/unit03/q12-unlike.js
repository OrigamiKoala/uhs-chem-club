/**
 * Unit 3 · Bench 12 — Unlike-Atom Orbitals (q12-unlike), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, LIG-3).
 *
 * Molecular orbitals when the two atoms differ. Eight stages:
 *   1  where the bonding pairs of CO mostly lie
 *   2  TYPED: CO's bond order, its levels filled by hand
 *   3  the shortest bond of CN+, CN and CN-
 *   4  what happens to NO's bond when it loses an electron
 *   5  which of N2, O2 and F2 has its two 2p levels the other way round
 *   6  TYPED: the unpaired electrons of B2
 *   7  which end of CO bonds to nickel
 *   8  SEALED, TYPED: the bond order of NF
 *
 * Figures: `engine/structdata-mo.js`. No XP, no Submission, never in Standings.
 */

import { fuatomsFixture, fufillFixture, filledOf, fuionsFixture, fugapFixture, funickelFixture } from '../../table/kits/form-unlike.js';
import { BO_CO, CN, NO, UNPAIRED_B2, BO_NF } from '../../engine/structdata-mo.js';
import { widget, typedOn, choiceOn, typedCheck, choiceCheck, CHOICE_AT, TYPED_AT, put, dial, typed, opened } from '../form-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };
export const VOCABULARY = [];
export const BUILDS_ON = ['unit03/q9-orbitals'];
export function toolNoteFor() { return null; }

/** The typed answer, and then whether the boxes hold the right number of electrons from the bottom up. */
const withLadder = (fixture, check) => state => {
  const r = check(state); if (r.ok || r.notYet) return r;
  const f = state.table.fixtures[fixture]; const rows = filledOf(f); const n = rows.reduce((s, q) => s + q.n, 0);
  if (n && n !== f.props.n) return { ok: false, msg: `The boxes hold ${n} electrons, and this molecule has ${f.props.n} valence electrons.` };
  const gap = rows.findIndex((q, i) => q.n < q.boxes * 2 && rows.slice(i + 1).some(u => u.n));
  return n && gap >= 0 ? { ok: false, msg: 'A lower level still has room while a higher one holds electrons. Fill from the bottom.' } : r;
};

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-share',
    title: 'An Uneven Share',
    ...choiceOn([['C', 'On carbon'], ['O', 'On oxygen'], ['even', 'Equally on both']], fuatomsFixture('atoms', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'In $\\ce{O2}$ both atoms give orbitals of the same energy, and a bonding pair is spread evenly. Carbon\'s and oxygen\'s orbitals do not match.' },
    prompt: 'Where does a bonding pair of carbon monoxide mostly lie?',
    widget,
    hints: [
      'Find the bonding level on the ladder and see which atom\'s level it lies closer to.',
      'Compare the two gaps, from carbon\'s level and from oxygen\'s.',
      'An orbital of the molecule looks most like the atom\'s orbital that is nearest to it in energy.'
    ],
    check: choiceCheck('O', {
      C: 'The bonding level lies far below carbon\'s and close to oxygen\'s.',
      even: 'That would need two atomic levels at one height. Oxygen\'s is 5.2 eV lower.'
    }),
    reward: { log: '$\\ce{CO}$: bonding orbitals mostly on O.', title: 'Closer to Oxygen', body: 'The bonding level lies close to oxygen\'s own, so the bonding pair spends most of its time there. The antibonding level above is mostly carbon\'s.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-co',
    title: 'Ten Electrons',
    briefing: {
      speaker: SPEAKER,
      body: 'Unlike atoms fill their levels just as like atoms do, from the bottom up. Bond order is half of the bonding electrons less the antibonding ones.',
      worked: {
        find: 'the bond order of $\\ce{C2}$',
        steps: [
          { tex: '2 \\times 4 = \\hl{8}', say: 'Two carbons bring eight valence electrons.' },
          { tex: '\\sigma_{2s}^{\\hl{2}}\\;\\sigma_{2s}^{*\\,\\hl{2}}\\;\\pi_{2p}^{\\hl{4}}', say: 'Fill the lowest levels first.' },
          { tex: '\\frac{(2 + 4) - 2}{2} = \\hl{2}', say: 'Six bonding electrons, two antibonding, halved.' }
        ]
      }
    },
    prompt: 'What is the bond order of carbon monoxide?',
    entry: { id: 'bo', label: 'Bond order', unit: '' },
    widget,
    table: typedOn(fufillFixture('co', TYPED_AT, { atoms: ['C', 'O'], n: 10, order: 'b2n2', name: '$\\ce{CO}$', lines: 'C brings 4, O brings 6' })),
    hints: [
      'Add the valence electrons of the two atoms, then fill from the lowest level up.',
      'Levels marked with a star are antibonding, so count them apart from the rest.',
      'Subtract the antibonding electrons from the bonding ones, then halve.'
    ],
    check: withLadder('co', typedCheck('bo', BO_CO, {
      ask: 'Type a bond order.', abs: 0.01,
      misses: [
        [6, 'That is the difference in electrons. Two electrons make one bond, so halve it.'],
        [4, 'Two of the ten electrons are in an antibonding level, and they cancel two bonding ones.'],
        [5, 'Not all ten electrons are bonding. Subtract the two in the starred level.'],
        [2, 'Count again: eight electrons are in bonding levels and two in an antibonding one.']
      ],
      other: 'Fill ten electrons from the bottom, then take half of bonding less antibonding.'
    })),
    reward: {
      log: '$\\ce{CO}$: bond order 3.',
      title: 'A Triple Bond',
      body: 'Eight bonding and two antibonding electrons make a bond order of 3, as in $\\ce{N2}$. The two molecules have the same number of electrons.',
      math: {
        find: 'the bond order of $\\ce{CO}$',
        steps: [
          { tex: '4 + 6 = \\hl{10}', say: 'Carbon brings four valence electrons and oxygen six.' },
          { tex: '\\text{bonding: } 2 + 4 + 2 = \\hl{8} \\qquad \\text{antibonding: } \\hl{2}', say: 'They fill up to the last 2p bonding level.' },
          { tex: '\\frac{\\hl{8} - \\hl{2}}{2} = \\hl{3}', say: 'Halve the difference.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-cyanide',
    title: 'One Electron at a Time',
    ...choiceOn([['plus', '$\\ce{CN+}$'], ['none', '$\\ce{CN}$'], ['minus', '$\\ce{CN-}$']], fuionsFixture('cn', CHOICE_AT, { species: [['CN⁺', 8], ['CN', 9], ['CN⁻', 10]], atoms: ['C', 'N'] })),
    briefing: { speaker: SPEAKER, body: 'These three differ only in one electron each. A higher bond order means a shorter bond.' },
    prompt: 'Which of the three has the shortest bond?',
    widget,
    hints: [
      'See which level each added electron goes into.',
      'Compare the bond orders of the three.',
      'An electron added to a bonding level does the opposite of one added to a starred level.'
    ],
    check: choiceCheck('minus', {
      plus: 'This one has the fewest electrons in bonding levels: its bond order is 2.',
      none: 'Its bond order is 2.5. One more electron would still go into a bonding level.'
    }),
    reward: {
      log: 'Bond orders: $\\ce{CN+}$ 2, $\\ce{CN}$ 2.5, $\\ce{CN-}$ 3.',
      title: 'Each One Adds Half a Bond',
      body: 'Both added electrons go into a bonding level, so the bond order climbs from 2 to 2.5 to 3. Cyanide, $\\ce{CN-}$, has the shortest and strongest bond.',
      math: {
        find: 'the three bond orders',
        steps: [
          { tex: '\\ce{CN+}: \\; \\frac{6 - 2}{2} = \\hl{2}', say: 'Eight electrons: six bonding, two antibonding.' },
          { tex: '\\ce{CN}: \\; \\frac{7 - 2}{2} = \\hl{2.5}', say: 'The ninth goes into a bonding level.' },
          { tex: '\\ce{CN-}: \\; \\frac{8 - 2}{2} = \\hl{3}', say: 'So does the tenth, which fills it.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-nitric',
    title: 'One Electron Too Many',
    ...choiceOn([['short', 'It gets shorter'], ['long', 'It gets longer'], ['same', 'It stays the same']], fuionsFixture('no', CHOICE_AT, { species: [['$\\ce{NO}$', 11, 'N brings 5, O brings 6']], atoms: ['N', 'O'] })),
    briefing: { speaker: SPEAKER, body: 'Nitric oxide has eleven valence electrons. Its highest one is easy to remove, which leaves the ion $\\ce{NO+}$.' },
    prompt: 'What happens to the bond when nitric oxide loses an electron?',
    widget,
    hints: [
      'Find the highest level that holds an electron.',
      'Ask whether an electron there strengthens the bond or weakens it.',
      'Compare the bond order before and after that electron is gone.'
    ],
    check: choiceCheck('short', {
      long: 'Losing a bonding electron would do that. Look at the star on the highest filled level.',
      same: 'The bond order changes from 2.5. Work it out with ten electrons.'
    }),
    reward: {
      log: '$\\ce{NO}$ 115 pm → $\\ce{NO+}$ 106 pm.',
      title: 'Losing One Helps',
      body: 'The electron that leaves was antibonding, so the bond order rises from 2.5 to 3. The bond shortens from 115 pm to 106 pm.',
      math: {
        find: 'the bond order before and after',
        steps: [
          { tex: '\\ce{NO}: \\; \\frac{8 - \\hl{3}}{2} = \\hl{2.5}', say: 'The eleventh electron is in an antibonding level.' },
          { tex: '\\ce{NO+}: \\; \\frac{8 - \\hl{2}}{2} = \\hl{3}', say: 'Without it, one more half bond is left.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-mixing',
    title: 'Two Levels Change Places',
    ...choiceOn([['N2', '$\\ce{N2}$'], ['O2', '$\\ce{O2}$'], ['F2', '$\\ce{F2}$']], fugapFixture('gap', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'In most of these molecules the σ2p level is lower than π2p. When an atom\'s 2s and 2p levels are close together, mixing turns that order round.' },
    prompt: 'In which molecule is σ2p higher than π2p?',
    widget,
    hints: [
      'Read what mixing does to the σ2p level.',
      'Compare how far apart 2s and 2p are in the three atoms.',
      'Mixing is strongest where the two levels are closest.'
    ],
    check: choiceCheck('N2', {
      O2: 'Oxygen\'s 2s lies 16.5 eV below its 2p, too far for much mixing. One atom has a smaller gap.',
      F2: 'Fluorine has the largest gap of the three, so its 2s and 2p mix least.'
    }),
    reward: { log: '$\\ce{B2}$ to $\\ce{N2}$: π2p below σ2p. $\\ce{O2}$, $\\ce{F2}$: above it.', title: 'The Smallest Gap', body: 'Nitrogen\'s 2s and 2p are only 12.4 eV apart, so they mix and σ2p ends up above π2p. Boron and carbon have smaller gaps still, and the same order.' }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-boron',
    title: 'Is Boron Gas Magnetic?',
    briefing: { speaker: SPEAKER, body: 'Hot boron vapor holds some $\\ce{B2}$ molecules. Boron\'s 2s and 2p lie close together, so the levels stand in the order shown.' },
    prompt: 'How many unpaired electrons does $\\ce{B2}$ have?',
    entry: { id: 'n', label: 'Unpaired electrons', unit: '' },
    widget,
    table: typedOn(fufillFixture('b2', TYPED_AT, { atoms: ['B', 'B'], n: 6, order: 'b2n2', name: '$\\ce{B2}$', lines: 'Each B brings 3' })),
    hints: [
      'Place six valence electrons from the bottom up.',
      'Look at how many boxes the last level you reach has.',
      'Electrons take separate boxes of one level before they pair.'
    ],
    check: withLadder('b2', typedCheck('n', UNPAIRED_B2, {
      ask: 'Type a number of electrons.', abs: 0.01,
      misses: [
        [0, 'The last two electrons go into a level with two boxes, and they take one each.'],
        [1, 'Two electrons are left after the 2s levels. Neither has to share a box.'],
        [6, 'The four electrons in the 2s levels are paired.']
      ],
      other: 'Four electrons fill the two 2s levels. Place the last two in the next level, one to a box.'
    })),
    reward: { log: '$\\ce{B2}$: 2 unpaired electrons, paramagnetic.', title: 'Proof of the Order', body: 'The last two electrons sit in separate π2p boxes, so $\\ce{B2}$ is paramagnetic. Had σ2p been lower, they would have paired there; the magnet shows that they do not.' }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-nickel',
    title: 'The End That Holds On',
    ...choiceOn([['C', 'The carbon end'], ['O', 'The oxygen end'], ['side', 'Side-on, both atoms']], funickelFixture('ni', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'Warm nickel and carbon monoxide make a vapor, $\\ce{Ni(CO)4}$. Each molecule gives nickel a pair from its highest filled orbital.' },
    prompt: 'Which end of carbon monoxide bonds to nickel?',
    widget,
    hints: [
      'Turn the molecule and look at the highest filled orbital on all sides.',
      'Compare the size of that orbital at the two ends.',
      'The bond forms where the pair reaches farthest out.'
    ],
    check: choiceCheck('C', {
      O: 'The orbital hardly reaches out past oxygen. Compare its other end.',
      side: 'The orbital is small between the atoms. It reaches farthest out at one end.'
    }),
    reward: { log: '$\\ce{Ni(CO)4}$: bonded through C.', title: 'Carbon First', body: 'The highest filled orbital is mostly carbon\'s and points away from oxygen. That is the end that bonds to nickel, and to the iron in blood.' }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-sealed',
    title: 'A Molecule Never Shown',
    briefing: { speaker: SPEAKER, body: 'Nitrogen monofluoride, $\\ce{NF}$, lasts only a moment in an electric discharge. Its levels stand as they do in $\\ce{O2}$.' },
    prompt: 'What is the bond order of $\\ce{NF}$?',
    entry: { id: 'bo', label: 'Bond order', unit: '' },
    widget,
    table: typedOn(fufillFixture('nf', TYPED_AT, { atoms: ['N', 'F'], n: 12, order: 'o2f2', name: '$\\ce{NF}$', lines: 'N brings 5, F brings 7' })),
    hints: [
      'Count the valence electrons both atoms bring.',
      'Fill from the bottom, and watch how many reach a starred level.',
      'Compare the count with $\\ce{O2}$, which has the same number.'
    ],
    check: withLadder('nf', typedCheck('bo', BO_NF, {
      ask: 'Type a bond order.', abs: 0.01,
      misses: [
        [3, 'Two electrons are left after the bonding levels, and they go into a starred one.'],
        [1, 'A Lewis structure with a single bond leaves nitrogen short. Fill the levels and count.'],
        [4, 'Halve the difference between bonding and antibonding electrons.']
      ],
      other: 'Fill twelve electrons from the bottom, then take half of bonding less antibonding.'
    })),
    reward: {
      log: '$\\ce{NF}$: bond order 2, two unpaired electrons.',
      title: 'Oxygen\'s Double',
      body: 'Twelve electrons fill the levels just as in $\\ce{O2}$: a bond order of 2 and two unpaired electrons. Counting electrons was enough for a molecule nobody can bottle.',
      math: {
        find: 'the bond order of $\\ce{NF}$',
        steps: [
          { tex: '5 + 7 = \\hl{12}', say: 'Nitrogen brings five valence electrons and fluorine seven.' },
          { tex: '\\text{bonding: } \\hl{8} \\qquad \\text{antibonding: } 2 + 2 = \\hl{4}', say: 'The last two go into the starred 2p level.' },
          { tex: '\\frac{\\hl{8} - \\hl{4}}{2} = \\hl{2}', say: 'Halve the difference.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'Unlike-Atom Orbitals Settled',
  body: 'A bonding orbital lies mostly on the atom that attracts electrons more, and the highest filled one often on the other. Filling the levels gives the bond order, the change when an electron comes or goes, and the magnetism of a molecule nobody has drawn.'
};

const filled = (f, rows) => Object.entries(rows).map(([k, n]) => dial(f, k, n + 1));
export const SOLUTIONS = [
  [put('O')],
  [...filled('co', { g2s: 2, u2s: 2, p2p: 4, g2p: 2 }), typed('bo', '3')],
  [dial('cn', 'pick', 3), put('minus')],
  [put('short')],
  [put('N2')],
  [...filled('b2', { g2s: 2, u2s: 2, p2p: 2 }), typed('n', '2')],
  [put('C')],
  [...filled('nf', { g2s: 2, u2s: 2, g2p: 2, p2p: 4, q2p: 2 }), typed('bo', '2')]
];

export const MISSES = [
  [put('C')],
  [typed('bo', '6')],
  [put('plus')],
  [put('long')],
  [put('F2')],
  [typed('n', '0')],
  [put('O')],
  [typed('bo', '3')]
];

export const { stateFor, mount } = opened(STAGES, DEBRIEF);

export const CHECKS = { BO_CO, CN: CN.map(c => c.order), NO, UNPAIRED_B2, BO_NF };
