/**
 * Unit 3 · Bench 14 — Ionic Crystals (q14-ionic), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, LIG-5).
 *
 * What holds where in an ionic crystal, and how X-rays measure it. Ten stages:
 *   1  TYPED: chloride ions touching each cesium ion
 *   2  TYPED: formula units in a sodium chloride cell
 *   3  which hole a small cation fits                                  -> the radius ratio
 *   4  TYPED: the share of the holes between four that zinc fills
 *   5  TYPED: fluoride ions touching each calcium ion in fluorite
 *   6  count a perovskite's formula from its cell
 *   7  TYPED: potassium bromide's density
 *   8  TYPED: the spacing of planes from an X-ray angle
 *   9  the kind of cubic cell from a powder's lines
 *  10  SEALED: the formula of a cell never shown
 *
 * Every number is `engine/structdata-cells.js`'s, every count `engine/crystal-cells.js`'s. No XP, no Submission, never in Standings.
 */

import { fmcellFixture } from '../../table/kits/form-cells.js';
import { fmholesFixture, fmcountFixture, fmxrayFixture, fmlinesFixture, COUNTS } from '../../table/kits/form-ionic.js';
import { KBR, D_KBR, D_KCL, KCL, ZN_RATIO } from '../../engine/structdata-cells.js';
import { contentsOf, neighbours } from '../../engine/crystal-cells.js';
import { widget, typedOn, choiceOn, typedCheck, choiceCheck, CHOICE_AT, TYPED_AT, dialAt, put, dial, typed, opened } from '../form-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 10 };
export const VOCABULARY = [];
export const BUILDS_ON = ['unit03/q13-cells', 'unit02/q1-wave'];
export function toolNoteFor() { return null; }

const A = '#e59b24'; const W = undefined;
const countAt = (state, el) => COUNTS[dialAt(state.table.fixtures.cell, el) - 1];
/** A formula read off the cell's rows: `want` { el: n }, `says(el, n)` what to tell of the first that is wrong. */
const formulaCheck = (want, says) => state => {
  for (const [el, n] of Object.entries(want)) { const got = countAt(state, el); if (got !== n) return { ok: false, msg: says(el, got) }; }
  return { ok: true };
};

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-cscl',
    title: 'Two Ions, One Cell',
    briefing: { speaker: SPEAKER, body: 'Cesium chloride has chloride ions at the corners of its cell and a cesium ion in the middle. Ions of opposite charge touch, and ions of like charge do not.' },
    prompt: 'How many chloride ions touch each cesium ion?',
    entry: { id: 'n', label: 'Chloride ions', unit: '' },
    widget,
    table: typedOn(fmcellFixture('cell', TYPED_AT, { cell: 'cscl', views: ['whole', 'cut', 'open'], title: 'Cesium chloride cell', lines: [['$\\ce{CsCl}$', 15, A, 3.4], ['$\\ce{Cl-}$ at each corner', 29, W, 2.5], ['$\\ce{Cs+}$ in the middle', 36, W, 2.5], ['Radii: $\\ce{Cs+}$ 174 pm,', 47, W, 2.3], ['$\\ce{Cl-}$ 181 pm', 53, W, 2.3]] })),
    hints: [
      'Open the cell out and look at the ion in the middle.',
      'Follow every rod that leaves the cesium ion, turning the cell to see the far side.',
      'Count ions that touch, not the share of them that belongs to the cell.'
    ],
    check: typedCheck('n', neighbours('cscl', 'Cs', 'Cl'), {
      ask: 'Type the number of chloride ions.', abs: 0.01,
      misses: [
        [1, 'One chloride belongs to the cell, in eight pieces. The cesium ion touches every ion those pieces come from.'],
        [6, 'Six would be one ion on each face. Here they are at the corners.'],
        [4, 'Turn the cell: there are as many on the far side.']
      ],
      other: 'The middle ion touches one chloride at every corner of the cube.'
    }),
    reward: { log: '$\\ce{CsCl}$: coordination 8 and 8.', title: 'Eight of the Other Kind', body: 'Each cesium ion touches eight chloride ions, and each chloride ion touches eight cesium ions. One of each belongs to the cell, which gives $\\ce{CsCl}$.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-nacl',
    title: 'Counting Salt',
    briefing: { speaker: SPEAKER, body: 'In sodium chloride the chloride ions form a face-centered cube. Sodium ions sit in the middle of the cell and halfway along every edge.' },
    prompt: 'How many $\\ce{NaCl}$ formula units belong to one cell?',
    entry: { id: 'n', label: 'Formula units', unit: '' },
    widget,
    table: typedOn(fmcellFixture('cell', TYPED_AT, { cell: 'nacl', views: ['whole', 'cut', 'open'], title: 'Sodium chloride cell', lines: [['$\\ce{NaCl}$', 13, A, 3.4], ['$\\ce{Cl-}$: 8 corners, 6 faces', 27, W, 2.4], ['$\\ce{Na+}$: 12 edges, 1 middle', 36, W, 2.4], ['An ion on an edge is shared', 47, W, 2.3], ['by 4 cells', 53, W, 2.3]] })),
    hints: [
      'Count the chloride ions first, as you did for copper.',
      'Cut the ions at the faces and see what share of a sodium ion lies along one edge.',
      'The two totals should agree with the formula.'
    ],
    check: typedCheck('n', contentsOf('nacl').Na, {
      ask: 'Type the number of formula units.', abs: 0.01,
      misses: [
        [13, 'Thirteen sodium ions touch the cell, but those on its edges are each shared by four cells.'],
        [14, 'Fourteen chloride ions touch the cell, but all of them are shared.'],
        [8, 'That counts the ions of both kinds. A formula unit is one of each.'],
        [1, 'One sodium ion lies whole in the middle. The twelve on the edges add to it.'],
        [6, 'Six is how many ions of the other kind touch each one. Count the share inside the cell.']
      ],
      other: 'Add eight eighths and six halves for chloride, or one whole and twelve quarters for sodium.'
    }),
    reward: { log: '$\\ce{NaCl}$ cell: 4 $\\ce{Na+}$ and 4 $\\ce{Cl-}$.', title: 'Four Formula Units', body: 'Twelve quarters and one whole make four sodium ions, to match the four chloride ions. Each ion touches six of the other kind.' }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-holes',
    title: 'The Right-Sized Hole',
    ...choiceOn([['four', 'Between four'], ['six', 'Between six'], ['eight', 'Between eight']], fmholesFixture('holes', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'Anions packed together leave holes of different sizes. A cation goes into the largest hole in which it still touches every anion around it.' },
    prompt: 'Into which hole does a zinc ion go in zinc sulfide?',
    widget,
    hints: [
      'Divide the radius of the cation by the radius of the anion.',
      'Compare your ratio with the smallest one that still touches in each hole.',
      'If the ratio is below a hole\'s limit, the cation would be loose there.'
    ],
    check: choiceCheck('four', {
      six: 'The ratio is 0.33, below 0.414, so zinc would be loose between six sulfide ions.',
      eight: 'The ratio is 0.33, far below 0.732. The sulfide ions would touch each other and not the zinc.'
    }),
    reward: {
      log: '$\\frac{r_+}{r_-} = 0.33$: a tetrahedral hole.',
      title: 'Between Four',
      body: 'Zinc is a third as wide as sulfide, which is enough to touch four ions but not six. This hole is called tetrahedral, and the one between six is octahedral.',
      math: {
        find: 'which hole fits $\\ce{Zn^{2+}}$ among $\\ce{S^{2-}}$ ions',
        steps: [
          { tex: '\\frac{r_+}{r_-} = \\frac{\\hl{60}}{\\hl{184}} = \\hl{0.33}', say: 'Divide the cation\'s radius by the anion\'s.' },
          { tex: '0.225 \\le \\hl{0.33} < 0.414', say: 'It is above the limit for four and below the limit for six.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-zns',
    title: 'Half-Full or Full?',
    briefing: { speaker: SPEAKER, body: 'In zinc sulfide the sulfide ions form a face-centered cube, with one hole between four of them inside each corner of the cell. Only some of those holes hold zinc.' },
    prompt: 'What percent of these holes hold a zinc ion?',
    entry: { id: 'p', label: 'Holes filled', unit: '%' },
    widget,
    table: typedOn(fmcellFixture('cell', TYPED_AT, { cell: 'zns', views: ['open', 'whole', 'cut'], title: 'Zinc sulfide cell', lines: [['$\\ce{ZnS}$', 15, A, 3.4], ['$\\ce{S^{2-}}$: corners and faces', 29, W, 2.4], ['$\\ce{Zn^{2+}}$: wholly inside', 37, W, 2.4], ['One hole inside each of', 48, W, 2.3], ['the 8 corners', 54, W, 2.3]] })),
    hints: [
      'Open the cell out and count the zinc ions, which all lie wholly inside it.',
      'Compare the number of zinc ions with the number of holes of this kind.',
      'The formula gives the same answer, since four sulfide ions belong to the cell.'
    ],
    check: typedCheck('p', 50, {
      ask: 'Type a percent.', tol: 0.01,
      misses: [
        [100, 'All eight holes filled would give two zinc ions for every sulfide ion.'],
        [4, 'Four holes are filled. Give that as a percent of all eight.'],
        [25, 'Turn the cell and count the zinc ions again.'],
        [0.5, 'That is the fraction. The entry is in percent.']
      ],
      other: 'Four zinc ions lie inside the cell, which has eight of these holes.'
    }),
    reward: { log: '$\\ce{ZnS}$: 4 of 8 tetrahedral holes filled.', title: 'Every Other One', body: 'Four zinc ions sit in eight holes, no two side by side. Four sulfide ions also belong to the cell, so the formula is $\\ce{ZnS}$.' }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-fluorite',
    title: 'Two Fluorides for Each Calcium',
    briefing: { speaker: SPEAKER, body: 'In calcium fluoride the cations form the face-centered cube, and fluoride ions fill every one of the eight holes inside it. The cells continue on all sides.' },
    prompt: 'How many fluoride ions touch each calcium ion?',
    entry: { id: 'n', label: 'Fluoride ions', unit: '' },
    widget,
    table: typedOn(fmcellFixture('cell', TYPED_AT, { cell: 'caf2', views: ['open', 'whole', 'cut'], title: 'Calcium fluoride cell', lines: [['$\\ce{CaF2}$', 15, A, 3.4], ['$\\ce{Ca^{2+}}$: corners and faces', 29, W, 2.4], ['$\\ce{F-}$: 8 wholly inside', 38, W, 2.4], ['Each $\\ce{F-}$ touches 4 $\\ce{Ca^{2+}}$', 50, W, 2.4]] })),
    hints: [
      'Pick the calcium ion in the middle of one face and follow its rods.',
      'Ask what lies on the other side of that face, where the next cell begins.',
      'Compare the formula with what each fluoride ion touches: the contacts must balance.'
    ],
    check: typedCheck('n', neighbours('caf2', 'Ca', 'F'), {
      ask: 'Type the number of fluoride ions.', abs: 0.01,
      misses: [
        [4, 'Four are in this cell. A calcium ion on a face has as many again in the next cell.'],
        [1, 'A corner ion shows one contact here, but eight cells meet at that corner.'],
        [2, 'That is the ratio in the formula. Count how many ions touch.'],
        [6, 'Six is the number in sodium chloride. Count the rods here.']
      ],
      other: 'A calcium ion on a face touches four fluoride ions in this cell and four more in the next.'
    }),
    reward: {
      log: '$\\ce{CaF2}$: coordination 8 for $\\ce{Ca^{2+}}$, 4 for $\\ce{F-}$.',
      title: 'Eight and Four',
      body: 'There are two fluoride ions for each calcium ion, so calcium must have twice as many contacts. Each calcium touches eight, and each fluoride touches four.',
      math: {
        find: 'how many $\\ce{F-}$ touch each $\\ce{Ca^{2+}}$, from the contacts',
        steps: [
          { tex: '\\text{contacts} = \\hl{8}\\,\\ce{F-} \\times 4 = 32', say: 'Every fluoride ion in the cell touches four calcium ions.' },
          { tex: '\\frac{32}{\\hl{4}\\,\\ce{Ca^{2+}}} = \\hl{8}', say: 'Share the same contacts among the four calcium ions of the cell.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-perovskite',
    title: 'Three Elements in a Cube',
    briefing: { speaker: SPEAKER, body: 'This mineral, perovskite, has titanium at the corners, oxygen halfway along every edge and calcium in the middle. Its cell holds one formula unit.' },
    prompt: 'How many atoms of each element belong to the cell?',
    widget,
    table: typedOn(fmcountFixture('cell', TYPED_AT, { cell: 'catio3', els: ['Ca', 'Ti', 'O'], title: 'Perovskite cell' })),
    hints: [
      'Take one element at a time and find which kind of place it holds.',
      'Compare how many cells meet at a corner with how many meet along an edge.',
      'Multiply the number of places by the share of each that lies inside.'
    ],
    check: formulaCheck(contentsOf('catio3'), (el, n) => {
      if (el === 'Ti') return n === 8 ? 'Eight titanium atoms touch the cell, but each corner is shared by eight cells.' : 'Titanium is at the eight corners. Find what share of each lies inside.';
      if (el === 'O') return n === 12 ? 'A cube has twelve edges, but four cells share each of them.' : 'Oxygen is at the middle of each of the twelve edges. Find what share of each lies inside.';
      return 'One calcium atom lies wholly inside the cell.';
    }),
    reward: {
      log: 'Perovskite: $\\ce{CaTiO3}$.',
      title: 'Read Off the Cell',
      body: 'Eight eighths of titanium, twelve quarters of oxygen and one whole calcium make $\\ce{CaTiO3}$. The cell gives the formula with no chemical analysis.',
      math: {
        find: 'the formula from the places in the cell',
        steps: [
          { tex: '\\ce{Ti}: \\; 8 \\times \\frac{1}{8} = \\hl{1}', say: 'Eight cells meet at each corner.' },
          { tex: '\\ce{O}: \\; 12 \\times \\frac{1}{4} = \\hl{3}', say: 'Four cells meet along each edge.' },
          { tex: '\\ce{Ca}: \\; 1 \\times 1 = \\hl{1}', say: 'The atom in the middle is not shared.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-density',
    title: 'The Density of a Salt',
    briefing: {
      speaker: SPEAKER,
      body: 'Potassium bromide packs in the same way as sodium chloride. X-rays give the edge of its cell.',
      worked: {
        find: 'the density of $\\ce{NaCl}$: $a = 564\\text{ pm}$, $M = 58.44\\,\\frac{\\text{g}}{\\text{mol}}$',
        steps: [
          { tex: 'm = \\frac{\\hl{4} \\times 58.44}{6.022 \\times 10^{23}} = 3.88 \\times 10^{-22}\\text{ g}', say: 'Four formula units belong to the cell.' },
          { tex: 'V = (\\hl{5.64 \\times 10^{-8}}\\text{ cm})^3 = 1.79 \\times 10^{-22}\\text{ cm}^3', say: 'Change pm to cm, then cube.' },
          { tex: 'd = \\frac{m}{V} = \\hl{2.16\\,\\tfrac{\\text{g}}{\\text{cm}^3}}', say: 'Divide.' }
        ]
      }
    },
    prompt: 'What is the density of potassium bromide?',
    entry: { id: 'd', label: 'Density', unit: '$\\frac{\\text{g}}{\\text{cm}^3}$' },
    widget,
    table: typedOn(fmcellFixture('cell', TYPED_AT, { cell: 'nacl', views: ['whole', 'cut', 'open'], start: 2, colors: { Na: '#a88fae', Cl: '#8a4a32' }, title: 'Potassium bromide cell', lines: [['$\\ce{KBr}$', 12, A, 3.4], [`$a = ${KBR.a}\\text{ pm}$`, 24, W, 2.7], [`$M = ${KBR.M.toFixed(1)}\\,\\frac{\\text{g}}{\\text{mol}}$`, 36, W, 2.6], ['$N_A = 6.022 \\times 10^{23}\\,\\frac{1}{\\text{mol}}$', 48, W, 2.5]] })),
    hints: [
      'Use the count of formula units you found for sodium chloride.',
      'Put the edge into centimeters before you cube it.',
      'Divide the mass of the formula units in one cell by the volume of the cell.'
    ],
    check: typedCheck('d', D_KBR, {
      ask: 'Type the density.', tol: 0.015,
      misses: [
        [D_KBR / 4, 'One cell of this kind holds four formula units, not one.'],
        [D_KBR * 2, 'Eight ions belong to the cell, but that is four formula units.'],
        [D_KBR / 2, 'Two is the count for a body-centered cube. This is a face-centered cube of bromide with potassium between.']
      ],
      other: 'Use $d = \\frac{4M}{N_A a^3}$ with $a$ in centimeters.'
    }),
    reward: {
      log: '$\\ce{KBr}$: $2.75\\,\\frac{\\text{g}}{\\text{cm}^3}$.',
      title: 'Same Steps, New Count',
      body: 'Four formula units in a cube 660 pm on a side give $2.75\\,\\frac{\\text{g}}{\\text{cm}^3}$. The only thing that changed from a metal is what one cell holds.',
      math: {
        find: 'the density of $\\ce{KBr}$',
        steps: [
          { tex: 'm = \\frac{\\hl{4} \\times 119.0}{6.022 \\times 10^{23}} = 7.90 \\times 10^{-22}\\text{ g}', say: 'Four formula units belong to the cell.' },
          { tex: 'V = (\\hl{6.60 \\times 10^{-8}}\\text{ cm})^3 = 2.87 \\times 10^{-22}\\text{ cm}^3', say: 'Change pm to cm, then cube.' },
          { tex: 'd = \\frac{m}{V} = \\hl{2.75\\,\\tfrac{\\text{g}}{\\text{cm}^3}}', say: 'Divide.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-bragg',
    title: 'Measuring With X-Rays',
    briefing: {
      speaker: SPEAKER,
      body: 'Waves reflected from neighboring planes of ions add up only when the longer path is a whole number of wavelengths. That happens at angles given by $n\\lambda = 2d\\,\\sin\\theta$, Bragg\'s law.',
      worked: {
        find: 'the spacing of copper\'s planes: $\\lambda = 154\\text{ pm}$, $\\theta = 21.7°$, $n = 1$',
        steps: [
          { tex: 'd = \\frac{n\\lambda}{2\\,\\sin\\theta}', say: 'Solve Bragg\'s law for the spacing.' },
          { tex: 'd = \\frac{1 \\times \\hl{154}}{2 \\times \\sin\\hl{21.7°}} = \\hl{208\\text{ pm}}', say: 'Put in the wavelength and the angle.' }
        ]
      }
    },
    prompt: 'How far apart are the planes that gave this peak?',
    entry: { id: 'd', label: 'Spacing $d$', unit: 'pm' },
    widget,
    table: typedOn(fmxrayFixture('xray', TYPED_AT)),
    hints: [
      'Read the angle of the peak off the graph.',
      'Solve Bragg\'s law for the spacing before putting numbers in.',
      'The graph\'s angle is already $\\theta$, in degrees, so check how your calculator reads angles.'
    ],
    check: typedCheck('d', D_KCL, {
      ask: 'Type the spacing in pm.', tol: 0.015,
      misses: [
        [D_KCL * 2, 'The factor of 2 in $2d\\,\\sin\\theta$ is missing: the wave travels the extra distance going in and coming out.'],
        [KCL.lambda / (2 * Math.sin((KCL.theta * Math.PI) / 360)), 'The graph gives $\\theta$ itself, so it is not halved.'],
        [Math.abs(KCL.lambda / (2 * Math.sin(KCL.theta))), 'Your calculator read 14.2 as radians. Set it to degrees.'],
        [2 * KCL.lambda * Math.sin((KCL.theta * Math.PI) / 180), 'Divide the wavelength by $2\\,\\sin\\theta$ instead of multiplying.']
      ],
      other: 'Use $d = \\frac{\\lambda}{2\\,\\sin\\theta}$ with the angle in degrees.'
    }),
    reward: {
      log: '$\\ce{KCl}$: planes 314 pm apart.',
      title: 'A Ruler Made of Waves',
      body: 'The planes are 314 pm apart. In potassium chloride that is half a cell, so its edge is 628 pm.',
      math: {
        find: 'the spacing of the planes',
        steps: [
          { tex: 'd = \\frac{n\\lambda}{2\\,\\sin\\theta}', say: 'Solve Bragg\'s law for $d$.' },
          { tex: 'd = \\frac{1 \\times \\hl{154}}{2 \\times \\sin\\hl{14.2°}} = \\frac{154}{0.4906}', say: 'The sine of $14.2°$ is 0.2453.' },
          { tex: 'd = \\hl{314\\text{ pm}}', say: 'This is close to twice the wavelength, as a ruler of this kind needs.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-powder',
    title: 'Which Cube Is It?',
    ...choiceOn([['sc', 'Simple cubic'], ['bcc', 'Body-centered cubic'], ['fcc', 'Face-centered cubic']], fmlinesFixture('lines', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'A powder of a metal gives one line for each set of planes that reflects. In a cubic crystal the values of $\\sin^2\\theta$ stand in whole-number ratios, and the kind of cell decides which.' },
    prompt: 'Which kind of cell does the unknown metal have?',
    widget,
    hints: [
      'Use the last column, where each line is divided by the first.',
      'Divide each cell\'s ratios by its own first number in the same way.',
      'One cell gives a second line about a third higher than its first.'
    ],
    check: choiceCheck('fcc', {
      sc: 'A simple cubic cell would put the second line at 2.00 times the first. Here it is at 1.33.',
      bcc: 'Divided by its first number, a body-centered cell also gives 1, 2, 3, 4. The second line here is at 1.33.'
    }),
    reward: {
      log: 'Ratios 3 : 4 : 8 : 11: face-centered cubic.',
      title: 'Three, Four, Eight, Eleven',
      body: 'Multiplied by three, the last column reads 3, 4, 8 and 11. Only a face-centered cell reflects in those ratios.',
      math: {
        find: 'the whole numbers behind the lines',
        steps: [
          { tex: '1 : \\hl{1.33} : \\hl{2.67} : \\hl{3.67}', say: 'Each value of $\\sin^2\\theta$ divided by the first.' },
          { tex: '\\times 3 \\;\\Rightarrow\\; \\hl{3 : 4 : 8 : 11}', say: 'Multiplying by three makes every one a whole number.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 10 */
  {
    id: 's10-sealed',
    title: 'The Sealed Cell',
    briefing: { speaker: SPEAKER, body: 'This crystal conducts electricity without resistance below 8 K. Only its cell was recorded: magnesium at the corners, nickel in the faces and carbon in the middle.' },
    prompt: 'How many atoms of each element belong to the cell?',
    widget,
    table: typedOn(fmcountFixture('cell', TYPED_AT, { cell: 'mgcni3', els: ['Mg', 'C', 'Ni'], title: 'Sealed cell' })),
    hints: [
      'Find which kind of place each element holds: a corner, a face or the middle.',
      'Compare how many cells share a corner with how many share a face.',
      'Work out places times share for each element in turn.'
    ],
    check: formulaCheck(contentsOf('mgcni3'), (el, n) => {
      if (el === 'Mg') return n === 8 ? 'Eight magnesium atoms touch the cell, but eight cells share each corner.' : 'Magnesium is at the eight corners. Find what share of each lies inside.';
      if (el === 'Ni') return n === 6 ? 'Six nickel atoms touch the cell, but two cells share each face.' : 'Nickel is in the middle of each of the six faces. Find what share of each lies inside.';
      return 'One carbon atom lies wholly inside the cell.';
    }),
    reward: {
      log: 'Sealed cell: $\\ce{MgCNi3}$.',
      title: 'Solved From Its Cell',
      body: 'One magnesium, one carbon and three nickel atoms: $\\ce{MgCNi3}$. Corners count an eighth, faces a half and the middle a whole, whatever the crystal.'
    }
  }
];

export const DEBRIEF = {
  title: 'Ionic Crystals Settled',
  body: 'The shares of a cell give a crystal\'s formula and, with its edge, its density. How large the cation is against the anion decides which hole it fills, and X-rays measure the spacing and the kind of cell.'
};

export const SOLUTIONS = [
  [dial('cell', 'view', 3), typed('n', '8')],
  [dial('cell', 'view', 2), typed('n', '4')],
  [put('four')],
  [typed('p', '50')],
  [typed('n', '8')],
  [dial('cell', 'Ca', 1), dial('cell', 'Ti', 1), dial('cell', 'O', 3)],
  [typed('d', '2.75')],
  [typed('d', '314')],
  [put('fcc')],
  [dial('cell', 'Mg', 1), dial('cell', 'C', 1), dial('cell', 'Ni', 3)]
];

export const MISSES = [
  [typed('n', '1')],
  [typed('n', '13')],
  [put('six')],
  [typed('p', '100')],
  [typed('n', '4')],
  [dial('cell', 'Ti', 7 - 1), dial('cell', 'O', 7)],
  [typed('d', '0.687')],
  [typed('d', '628')],
  [put('bcc')],
  [dial('cell', 'Mg', 6), dial('cell', 'Ni', 5)]
];

export const { stateFor, mount } = opened(STAGES, DEBRIEF);

export const CHECKS = { D_KBR, D_KCL, ZN_RATIO };
