/**
 * Unit 3 · Bench 13 — Metal Unit Cells (q13-cells), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, LIG-4).
 *
 * Counting atoms in a cell, and working out radius and density from it. Eight stages:
 *   1  TYPED: how many cells share a corner atom
 *   2  TYPED: atoms that belong to one simple cubic cell
 *   3  TYPED: neighbors touching each atom in a body-centered crystal
 *   4  TYPED: atoms that belong to a face-centered cell
 *   5  TYPED: copper's radius from its cell edge                       -> atoms touch along the diagonal of a face
 *   6  TYPED: iron's density from its cell edge
 *   7  TYPED, SEALED: aluminum's radius from its density alone
 *   8  stack close-packed layers until they repeat as a face-centered cube does
 *
 * Every number is `engine/structdata-cells.js`'s, every count `engine/crystal-cells.js`'s. No XP, no Submission, never in Standings.
 */

import { fmcellFixture, fmcornerFixture, fmlayersFixture, stackOf } from '../../table/kits/form-cells.js';
import { CU, FE, AL, R_CU, D_FE, A_AL, R_AL } from '../../engine/structdata-cells.js';
import { contentsOf, neighbours } from '../../engine/crystal-cells.js';
import { widget, typedOn, typedCheck, TYPED_AT, dial, typed, opened } from '../form-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };
export const VOCABULARY = [];
export const BUILDS_ON = ['unit03/q2-lattice', 'unit01/q6-weigh'];
export function toolNoteFor() { return null; }

const A = '#e59b24'; const W = undefined;

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-corner',
    title: 'Whose Corner Is It?',
    briefing: {
      speaker: SPEAKER,
      body: 'A metal crystal is one small box of atoms, its unit cell, repeated in every direction. An atom at a corner of one cell lies partly in its neighbors too.'
    },
    prompt: 'How many unit cells share one corner atom?',
    entry: { id: 'n', label: 'Cells', unit: '' },
    widget,
    table: typedOn(fmcornerFixture('corner', TYPED_AT)),
    hints: [
      'Draw the cells one step at a time, and see which part of the atom is still uncovered.',
      'Compare the half of the atom above its middle with the half below it.',
      'Count the cells in the layer shown, then ask how many more the layer beneath it adds.'
    ],
    check: typedCheck('n', 8, {
      ask: 'Type the number of cells.', abs: 0.01,
      misses: [
        [4, 'Four cells meet above the middle of the atom. The space below it is filled by cells as well.'],
        [6, 'Six would be one cell on each side, but cells at a corner meet by their corners. Draw the whole layer.'],
        [2, 'Two cells cover a quarter of the atom. Draw the rest of the layer.']
      ],
      other: 'Draw one whole layer of cells and count those that touch the atom, then add the layer below.'
    }),
    reward: { log: 'A corner atom is shared by 8 cells.', title: 'An Eighth Each', body: 'Four cells meet above the atom\'s middle and four below it. Each of the eight holds one eighth of the atom.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-simple',
    title: 'Atoms to a Cell',
    briefing: { speaker: SPEAKER, body: 'Polonium has the simplest cell there is: one atom at each corner of a cube, and nothing else. Only the part inside the faces belongs to the cell.' },
    prompt: 'How many atoms belong to one simple cubic cell?',
    entry: { id: 'n', label: 'Atoms', unit: '' },
    widget,
    table: typedOn(fmcellFixture('cell', TYPED_AT, { cell: 'sc', title: 'Simple cubic cell', lines: [['Simple cubic', 17, A, 3], ['An atom at each corner', 29, W, 2.5], ['Each corner atom is shared', 42, W, 2.4], ['by 8 cells', 48, W, 2.4]] })),
    hints: [
      'Cut the atoms at the faces and look at what is left at one corner.',
      'Compare the piece at one corner with a whole atom.',
      'Add up the pieces from all the corners of the cube.'
    ],
    check: typedCheck('n', contentsOf('sc').Po, {
      ask: 'Type the number of atoms.', abs: 0.01,
      misses: [
        [8, 'Eight atoms touch the cell, but only part of each lies inside it. Cut them at the faces.'],
        [0.125, 'That is the share of one corner. The cube has eight corners.'],
        [4, 'Add the pieces again: each corner leaves one eighth of an atom inside.']
      ],
      other: 'Each corner leaves one eighth of an atom inside the cell, and a cube has eight corners.'
    }),
    reward: { log: '$8 \\times \\frac{1}{8} = 1$ atom.', title: 'One Whole Atom', body: 'Eight corners of one eighth each make one atom. The cell is one atom\'s worth of crystal, though eight atoms touch it.' }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-body',
    title: 'An Atom in the Middle',
    briefing: { speaker: SPEAKER, body: 'Iron at room temperature has an atom at each corner and one in the middle. In this crystal the corner atoms do not touch one another.' },
    prompt: 'How many atoms touch each atom in this crystal?',
    entry: { id: 'n', label: 'Touching', unit: '' },
    widget,
    table: typedOn(fmcellFixture('cell', TYPED_AT, { cell: 'bcc', views: ['whole', 'cut', 'open'], title: 'Body-centered cubic cell', lines: [['Body-centered cubic', 17, A, 3], ['An atom at each corner', 30, W, 2.5], ['and one in the middle', 36, W, 2.5], ['Every atom has the same', 47, W, 2.4], ['surroundings', 53, W, 2.4]] })),
    hints: [
      'Start from the atom in the middle, since everything that touches it is in view.',
      'Open the cell out and follow the rods that leave the middle atom.',
      'Turn the cell to count the atoms hidden behind the middle one as well.'
    ],
    check: typedCheck('n', neighbours('bcc', 'Fe', 'Fe'), {
      ask: 'Type the number of neighbors.', abs: 0.01,
      misses: [
        [6, 'Six would be the atoms in the middles of the neighboring cells, and those stand a little farther off without touching.'],
        [4, 'Only four are on the near side. Turn the cell to count the rest.'],
        [1, 'A corner atom touches the middle atom of every cell that shares it. Count round the middle atom.'],
        [2, 'That is how many atoms belong to the cell. Count what touches the middle atom.'],
        [12, 'Twelve is more than this cell can show. Follow the rods from the middle atom.']
      ],
      other: 'Open the cell out and count the rods that leave the atom in the middle.'
    }),
    reward: { log: 'Coordination number of body-centered cubic: 8.', title: 'Eight Neighbors', body: 'The middle atom touches all eight corner atoms, so its coordination number is 8. The cell holds two atoms: the middle one and the eight corner pieces.' }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-face',
    title: 'An Atom on Every Face',
    briefing: { speaker: SPEAKER, body: 'Copper has an atom at each corner and one in the middle of each face. An atom on a face is shared by the two cells that meet there.' },
    prompt: 'How many atoms belong to one of copper\'s cells?',
    entry: { id: 'n', label: 'Atoms', unit: '' },
    widget,
    table: typedOn(fmcellFixture('cell', TYPED_AT, { cell: 'fcc', views: ['whole', 'cut', 'open'], title: 'Face-centered cubic cell', lines: [['Face-centered cubic', 17, A, 3], ['An atom at each corner', 31, W, 2.5], ['and one in each face', 37, W, 2.5], ['8 corners, 6 faces', 49, W, 2.5]] })),
    hints: [
      'Cut the atoms at the faces and compare a corner piece with a face piece.',
      'Find what share of a whole atom each kind of piece is.',
      'Multiply each share by how many there are, then add the two results.'
    ],
    check: typedCheck('n', contentsOf('fcc').Cu, {
      ask: 'Type the number of atoms.', abs: 0.01,
      misses: [
        [14, 'Fourteen atoms touch the cell, but every one of them is shared. Cut them at the faces.'],
        [3, 'The faces give three atoms. The corners add their pieces to that.'],
        [7, 'The face atoms are halves. Count six of them as halves, not as whole atoms.'],
        [1, 'The corners make one atom. Add what the six faces hold.']
      ],
      other: 'Add eight pieces of one eighth and six pieces of one half.'
    }),
    reward: { log: '$8 \\times \\frac{1}{8} + 6 \\times \\frac{1}{2} = 4$ atoms.', title: 'Four Atoms', body: 'The corners make one atom and the six half atoms on the faces make three more. A face-centered cell holds four, twice what a body-centered one does.' }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-radius',
    title: 'The Size of a Copper Atom',
    briefing: {
      speaker: SPEAKER,
      body: 'X-rays measure the edge of a cell, $a$. The atoms do not touch along that edge, so the radius has to come from the direction in which they do.',
      worked: {
        find: 'the radius of a tungsten atom: body-centered cubic, $a = 316.5\\text{ pm}$',
        steps: [
          { tex: '\\text{corner to corner} = \\sqrt{3}\\,a', say: 'In this cell the atoms touch along the line through the middle of the cube.' },
          { tex: 'r + 2r + r = \\hl{4r} = \\sqrt{3}\\,a', say: 'That line crosses one radius, one whole atom and one more radius.' },
          { tex: 'r = \\frac{\\sqrt{3} \\times \\hl{316.5}}{4} = \\hl{137\\text{ pm}}', say: 'Solve for the radius.' }
        ]
      }
    },
    prompt: 'What is the radius of a copper atom?',
    entry: { id: 'r', label: 'Radius', unit: 'pm' },
    widget,
    table: typedOn(fmcellFixture('cell', TYPED_AT, { cell: 'fcc', views: ['whole', 'cut'], start: 2, title: 'Copper\'s cell', face: { kind: 'fcc', el: 'Cu', a: `$a = ${CU.a}\\text{ pm}$` }, lines: [] })),
    hints: [
      'Look at one face of the cell and find a straight line along which atoms touch all the way.',
      'Compare how many radii lie along that line with how long the line is in terms of $a$.',
      'The diagonal of a square is $\\sqrt{2}$ times its side.'
    ],
    check: typedCheck('r', R_CU, {
      ask: 'Type the radius in pm.', tol: 0.012,
      misses: [
        [CU.a / 2, 'The atoms at the corners do not touch along the edge. Find the line on which they do.'],
        [(CU.a * Math.sqrt(3)) / 4, 'That is the diagonal through a body-centered cube. Here the atoms touch across a face.'],
        [(CU.a * Math.SQRT2) / 2, 'The diagonal holds four radii: one, a whole atom across the middle, and one more.'],
        [CU.a * Math.SQRT2, 'That is the whole diagonal of the face. Divide it among the radii along it.'],
        [CU.a / 4, 'Four radii lie along the diagonal of the face, which is longer than its edge.']
      ],
      other: 'Along the diagonal of a face, $4r = \\sqrt{2}\\,a$.'
    }),
    reward: {
      log: '$r = \\frac{\\sqrt{2}\\,a}{4} = 128\\text{ pm}$.',
      title: 'Across the Face',
      body: 'The atoms touch along the diagonal of each face, which is four radii long. That gives copper a radius of 128 pm from an edge of 361.5 pm.',
      math: {
        find: 'copper\'s radius from its cell edge',
        steps: [
          { tex: '\\text{diagonal of a face} = \\sqrt{2}\\,a', say: 'The face is a square of side $a$.' },
          { tex: 'r + 2r + r = \\hl{4r} = \\sqrt{2}\\,a', say: 'Corner atom, face atom and corner atom touch along it.' },
          { tex: 'r = \\frac{\\sqrt{2} \\times \\hl{361.5}}{4} = \\hl{127.8\\text{ pm}}', say: 'Divide the diagonal by four.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-density',
    title: 'Weighing a Cell',
    briefing: {
      speaker: SPEAKER,
      body: 'Every cell of a crystal is the same, so the density of one cell is the density of the metal. A cell\'s mass comes from the atoms that belong to it.',
      worked: {
        find: 'the density of polonium: simple cubic, $a = 335.9\\text{ pm}$, $M = 209\\,\\frac{\\text{g}}{\\text{mol}}$',
        steps: [
          { tex: 'm = \\frac{\\hl{1} \\times 209}{6.022 \\times 10^{23}} = 3.47 \\times 10^{-22}\\text{ g}', say: 'One atom belongs to a simple cubic cell.' },
          { tex: 'V = (\\hl{3.359 \\times 10^{-8}}\\text{ cm})^3 = 3.79 \\times 10^{-23}\\text{ cm}^3', say: 'One pm is $10^{-10}$ cm; cube the edge.' },
          { tex: 'd = \\frac{m}{V} = \\hl{9.16\\,\\tfrac{\\text{g}}{\\text{cm}^3}}', say: 'Divide the mass by the volume.' }
        ]
      }
    },
    prompt: 'What is the density of iron?',
    entry: { id: 'd', label: 'Density', unit: '$\\frac{\\text{g}}{\\text{cm}^3}$' },
    widget,
    table: typedOn(fmcellFixture('cell', TYPED_AT, { cell: 'bcc', views: ['whole', 'cut'], start: 2, title: 'Iron\'s cell', lines: [['Iron', 12, A, 3], [`$a = ${FE.a}\\text{ pm}$`, 23, W, 2.7], [`$M = ${FE.M}\\,\\frac{\\text{g}}{\\text{mol}}$`, 34, W, 2.6], ['$N_A = 6.022 \\times 10^{23}\\,\\frac{1}{\\text{mol}}$', 46, W, 2.5], ['$1\\text{ pm} = 10^{-10}\\text{ cm}$', 56, W, 2.4]] })),
    hints: [
      'Count the atoms that belong to this cell before finding its mass.',
      'Put the edge into centimeters first, since the density is asked for in grams per cubic centimeter.',
      'Divide the mass of the atoms in one cell by the cube of its edge.'
    ],
    check: typedCheck('d', D_FE, {
      ask: 'Type the density.', tol: 0.015,
      misses: [
        [D_FE / 2, 'A body-centered cell holds two atoms, not one.'],
        [D_FE * 2, 'That is the mass of four atoms. Cut this cell at its faces and count again.'],
        [(D_FE * 9) / 2, 'Nine atoms touch this cell, but the corner ones are shared by eight cells.'],
        [D_FE / 1e6, 'Check the power of ten in the edge: 286.6 pm is $2.866 \\times 10^{-8}$ cm.', 0.05]
      ],
      other: 'Use $d = \\frac{2M}{N_A a^3}$ with $a$ in centimeters.'
    }),
    reward: {
      log: 'Iron: $7.88\\,\\frac{\\text{g}}{\\text{cm}^3}$ from its cell.',
      title: 'From X-Rays to Grams',
      body: 'Two atoms in a cube 286.6 pm on a side give $7.88\\,\\frac{\\text{g}}{\\text{cm}^3}$, which is what a block of iron measures on a balance.',
      math: {
        find: 'iron\'s density from its cell',
        steps: [
          { tex: 'm = \\frac{\\hl{2} \\times 55.85}{6.022 \\times 10^{23}} = 1.855 \\times 10^{-22}\\text{ g}', say: 'Two atoms belong to a body-centered cell.' },
          { tex: 'V = (\\hl{2.866 \\times 10^{-8}}\\text{ cm})^3 = 2.354 \\times 10^{-23}\\text{ cm}^3', say: 'Change pm to cm, then cube.' },
          { tex: 'd = \\frac{1.855 \\times 10^{-22}}{2.354 \\times 10^{-23}} = \\hl{7.88\\,\\tfrac{\\text{g}}{\\text{cm}^3}}', say: 'Divide the mass by the volume.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-back',
    title: 'Radius From a Block of Metal',
    briefing: { speaker: SPEAKER, body: 'Nobody has measured this aluminum with X-rays. A block of it has been weighed and measured, and its cell is known to be face-centered.' },
    prompt: 'What is the radius of an aluminum atom?',
    entry: { id: 'r', label: 'Radius', unit: 'pm' },
    widget,
    table: typedOn(fmcellFixture('cell', TYPED_AT, { cell: 'fcc', views: ['whole', 'cut'], colors: { Cu: '#b8bcc0' }, title: 'Aluminum\'s cell', lines: [['Aluminum', 12, A, 3], [`Density: $${AL.d.toFixed(2)}\\,\\frac{\\text{g}}{\\text{cm}^3}$`, 24, W, 2.6], [`$M = ${AL.M}\\,\\frac{\\text{g}}{\\text{mol}}$`, 36, W, 2.6], ['$N_A = 6.022 \\times 10^{23}\\,\\frac{1}{\\text{mol}}$', 48, W, 2.5]] })),
    hints: [
      'The density and the mass of one cell give the volume of that cell.',
      'Compare this with the last two problems: the same two steps, taken backward.',
      'The cube root of the volume is the edge, and the atoms touch across a face.'
    ],
    check: typedCheck('r', R_AL, {
      ask: 'Type the radius in pm.', tol: 0.015,
      misses: [
        [A_AL, 'That is the edge of the cell. Turn it into a radius using the line along which the atoms touch.'],
        [A_AL / 2, 'The atoms touch across the face, not along the edge.'],
        [R_AL / 4 ** (1 / 3), 'You put one atom in the cell. A face-centered cell holds four.'],
        [(A_AL * Math.sqrt(3)) / 4, 'That line runs through the middle of the cube. In this cell the atoms touch across a face.']
      ],
      other: 'Find the mass of four atoms, divide by the density for the volume, take the cube root for $a$, then use $4r = \\sqrt{2}\\,a$.'
    }),
    reward: {
      log: 'Aluminum: $a = 405\\text{ pm}$, $r = 143\\text{ pm}$.',
      title: 'An Atom Measured With a Balance',
      body: 'Four atoms at $2.70\\,\\frac{\\text{g}}{\\text{cm}^3}$ need a cube 405 pm on a side, so each atom has a radius of 143 pm.',
      math: {
        find: 'aluminum\'s radius from its density',
        steps: [
          { tex: 'V = \\frac{m}{d} = \\frac{\\hl{4} \\times 26.98}{6.022 \\times 10^{23} \\times \\hl{2.70}} = 6.64 \\times 10^{-23}\\text{ cm}^3', say: 'Four atoms, divided by the density, give the volume of a cell.' },
          { tex: 'a = \\sqrt[3]{V} = 4.05 \\times 10^{-8}\\text{ cm} = \\hl{405\\text{ pm}}', say: 'The edge is the cube root of the volume.' },
          { tex: 'r = \\frac{\\sqrt{2}\\,a}{4} = \\hl{143\\text{ pm}}', say: 'The atoms touch along the diagonal of a face.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-layers',
    title: 'Layers in a Cube',
    briefing: { speaker: SPEAKER, body: 'Stand a face-centered cube on one corner and its atoms lie in flat layers, packed as closely as balls can be. Each layer sits in the dips of the one below.' },
    prompt: 'Set the third and fourth layers so the stack repeats as the cube does.',
    widget,
    table: typedOn(fmlayersFixture('layers', TYPED_AT)),
    hints: [
      'Turn the cube and find which of its layers stand straight above one another.',
      'Compare the top atom of the cube with the bottom one, then look at the two layers between them.',
      'If a layer stands above neither of the first two, only one of the three places is left for it.'
    ],
    check(state) {
      const s = stackOf(state.table.fixtures.layers);
      if (s === 'ABCA') return { ok: true };
      if (s[2] === 'B') return { ok: false, msg: 'The third layer is straight above the second, so its atoms sit on top of others and not in the dips.' };
      if (s[2] === 'A') return { ok: false, msg: 'The third layer is straight above the first. In the cube, no atom of layer 3 stands above layer 1. Yours repeats every two layers, which is hexagonal packing.' };
      if (s[3] === 'C') return { ok: false, msg: 'The fourth layer is straight above the third, so its atoms do not sit in the dips.' };
      return { ok: false, msg: 'The fourth layer stands above the second. In the cube, the top atom stands straight above the bottom one.' };
    },
    reward: {
      log: 'ABCABC: cubic close packing. ABAB: hexagonal.',
      title: 'Every Third Layer',
      body: 'The stack A, B, C, A is a face-centered cube seen from its corner. Each atom touches 12 others: six in its layer, three above and three below.'
    }
  }
];

export const DEBRIEF = {
  title: 'Metal Unit Cells Settled',
  body: 'A cell owns an eighth of each corner atom, half of each face atom and all of one in its middle. Its edge, the atoms in it and the line along which they touch tie together the radius and the density of a metal.'
};

export const SOLUTIONS = [
  [dial('corner', 'n', 3), typed('n', '8')],
  [dial('cell', 'view', 2), typed('n', '1')],
  [dial('cell', 'view', 3), typed('n', '8')],
  [dial('cell', 'view', 2), typed('n', '4')],
  [typed('r', '128')],
  [typed('d', '7.88')],
  [typed('r', '143')],
  [dial('layers', 'l3', 3), dial('layers', 'l4', 1)]
];

export const MISSES = [
  [dial('corner', 'n', 3), typed('n', '4')],
  [typed('n', '8')],
  [typed('n', '6')],
  [typed('n', '14')],
  [typed('r', '181')],
  [typed('d', '3.94')],
  [typed('r', '405')],
  [dial('layers', 'l3', 1), dial('layers', 'l4', 2)]
];

export const { stateFor, mount } = opened(STAGES, DEBRIEF);

export const CHECKS = { R_CU, D_FE, R_AL };
