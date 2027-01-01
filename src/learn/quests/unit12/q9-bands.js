/**
 * Unit 12 · Bench 9 — Bands and Semiconductors (q9-bands), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, LOD-3).
 *
 * From orbitals of two atoms to the bands of a solid. Seven stages:
 *   1  TYPED: the filled levels of a crystal of sodium
 *   2  the solid that conducts in the cold
 *   3  which conducts better when warmed
 *   4  the dopant that leaves holes
 *   5  TYPED: the longest wavelength a silicon cell can use
 *   6  the metal that melts highest
 *   7  SEALED: name a semiconductor from the light it absorbs
 *
 * Figures: `engine/structdata-bands.js`. No XP, no Submission, never in Standings.
 */

import { fbrowFixture, fbthreeFixture, fbwarmFixture, fbdopeFixture, fbpanelFixture, fbmeltFixture, fbwaferFixture } from '../../table/kits/form-bands.js';
import { FILLED, ATOMS, NM_SI, NM_GAAS, NM_GE } from '../../engine/structdata-bands.js';
import { widget, typedOn, choiceOn, typedCheck, choiceCheck, CHOICE_AT, TYPED_AT, put, dial, typed, opened } from '../form-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 7 };
export const VOCABULARY = [];
export const BUILDS_ON = ['unit12/q5-colour', 'unit03/q9-orbitals'];
export function toolNoteFor() { return null; }

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-row',
    title: 'From Levels to a Band',
    briefing: { speaker: SPEAKER, body: 'Two atoms make two molecular orbitals, and a crystal of many atoms makes just as many. Packed that closely, the levels run together into a band.' },
    prompt: 'How many levels of the 3s band are filled in this sodium crystal?',
    entry: { id: 'n', label: 'Filled levels', unit: '' },
    widget,
    table: typedOn(fbrowFixture('row', TYPED_AT)),
    hints: [
      'See how many levels 2, 4 and 8 atoms make, and how many of them hold electrons.',
      'Count the electrons of the whole crystal before you count its filled levels.',
      'Each level takes a pair of electrons.'
    ],
    check: typedCheck('n', FILLED, {
      ask: 'Type a number, such as 3e19.', tol: 0.01,
      misses: [
        [ATOMS, 'That is how many levels the band has. Each filled one holds two electrons.'],
        [ATOMS * 2, 'That is how many electrons the whole band could hold.']
      ],
      other: 'The crystal has one electron for each atom, and two electrons fill one level.'
    }),
    reward: {
      log: 'Na: 3s band half full.',
      title: 'Half a Band',
      body: 'The $1.0 \\times 10^{20}$ electrons fill half of the $1.0 \\times 10^{20}$ levels. Just above the top filled level lies an empty one, so the smallest push sets electrons moving.',
      math: {
        find: 'the filled levels in $1.0 \\times 10^{20}$ sodium atoms',
        steps: [
          { tex: '1.0 \\times 10^{20} \\times 1 = \\hl{1.0 \\times 10^{20}}\\text{ electrons}', say: 'Each atom brings one electron.' },
          { tex: '\\frac{\\hl{1.0 \\times 10^{20}}}{2} = \\hl{5.0 \\times 10^{19}}', say: 'Two electrons fill one level.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-gap',
    title: 'Room to Move',
    ...choiceOn([['A', 'Solid A'], ['B', 'Solid B'], ['C', 'Solid C']], fbthreeFixture('three', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'A solid conducts when its electrons can step into empty levels just above their own. A band gap is a range of energy with no levels in it at all.' },
    prompt: 'Which solid conducts well near absolute zero?',
    widget,
    hints: [
      'Find the top filled level in each solid.',
      'Look at what lies directly above it: an empty level or a gap.',
      'Near absolute zero there is no heat to carry an electron across any gap.'
    ],
    check: choiceCheck('A', {
      B: 'Its lower band is full, and the next empty level is 5.5 eV up.',
      C: 'Its gap is small, but in this cold no electron gets across it.'
    }),
    reward: { log: 'A metal, B insulator, C semiconductor.', title: 'Metal, Insulator, Semiconductor', body: 'A is a metal: its band is only half full. In B, an insulator, the gap is too wide for heat at any ordinary temperature, and in C, a semiconductor, only narrow.' }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-warm',
    title: 'Warmed Together',
    ...choiceOn([['Si', 'Silicon only'], ['Cu', 'Copper only'], ['both', 'Both of them']], fbwarmFixture('warm', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'How well a solid conducts depends on how many electrons are free and how easily they move. Heat can change both.' },
    prompt: 'Which conducts better at 400 K than at 300 K?',
    widget,
    hints: [
      'Compare the number of free electrons at both temperatures.',
      'Weigh that against the note at the foot of the plate.',
      'A few more collisions matter little if there are hundreds of times more electrons.'
    ],
    check: choiceCheck('Si', {
      Cu: 'Copper has no more free electrons than before, and its atoms now get in their way more.',
      both: 'One of them has the same number of free electrons at both temperatures, and more collisions.'
    }),
    reward: { log: 'Warmed: Si conducts better, Cu worse.', title: 'Opposite Ways', body: 'Heat lifts electrons across silicon\'s gap, about 500 times as many at 400 K. Copper gains none and its atoms scatter the ones it has, so it conducts a little worse.' }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-dope',
    title: 'One Atom in a Million',
    ...choiceOn([['B', 'Boron'], ['P', 'Phosphorus'], ['Ge', 'Germanium']], fbdopeFixture('dope', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'Doping swaps a few atoms of a semiconductor for another element. An empty place where a bond lacks an electron is called a hole, and holes carry current too.' },
    prompt: 'Which element leaves holes in silicon?',
    widget,
    hints: [
      'Put each element in the middle and read how many outer electrons it has.',
      'Count what four bonds need from the middle atom.',
      'Look for the element that comes up short.'
    ],
    check: choiceCheck('B', {
      P: 'Phosphorus has five. Four go into bonds and one is left over, which is an extra electron and no hole.',
      Ge: 'Germanium has four, just as silicon has, so every bond is complete.'
    }),
    reward: { log: 'Si with B: p-type. Si with P: n-type.', title: 'Short by One', body: 'Boron has three outer electrons for four bonds, so each boron leaves one hole: p-type silicon. Phosphorus leaves an electron to spare, which makes n-type.' }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-panel',
    title: 'Light Across the Gap',
    briefing: {
      speaker: SPEAKER,
      body: 'Where p-type and n-type silicon meet, a photon can lift an electron across the gap and drive a current. It has to carry at least the energy of the gap.',
      worked: {
        find: 'the longest wavelength that gallium arsenide, with a gap of 1.42 eV, can use',
        steps: [
          { tex: 'E = 1.42 \\times 1.602 \\times 10^{-19} = \\hl{2.27 \\times 10^{-19}\\text{ J}}', say: 'Turn the gap into joules.' },
          { tex: '\\lambda = \\frac{6.626 \\times 10^{-34} \\times 3.00 \\times 10^{8}}{\\hl{2.27 \\times 10^{-19}}}', say: 'The longest wavelength carries just that energy.' },
          { tex: '\\lambda = 8.74 \\times 10^{-7}\\text{ m} = \\hl{874\\text{ nm}}', say: 'One meter is $10^9$ nanometers.' }
        ]
      }
    },
    prompt: 'What is the longest wavelength that can drive this silicon cell?',
    entry: { id: 'nm', label: 'Wavelength', unit: 'nm' },
    widget,
    table: typedOn(fbpanelFixture('panel', TYPED_AT)),
    hints: [
      'Turn the gap from electronvolts into joules first.',
      'A photon with exactly that energy has the longest wavelength that works.',
      'Solve $E = \\frac{hc}{\\lambda}$ for the wavelength and change meters to nanometers.'
    ],
    check: typedCheck('nm', NM_SI, {
      ask: 'Type a wavelength in nanometers.', tol: 0.015,
      misses: [
        [NM_GAAS, 'That is for the gap of gallium arsenide. Silicon\'s is 1.12 eV.'],
        [NM_SI * 1e-9, 'That is in meters. The entry is in nanometers.'],
        [NM_SI * 1.602e-19, 'Turn electronvolts into joules before you divide.']
      ],
      other: 'Use 1.12 eV in joules, then $\\lambda = \\frac{hc}{E}$.'
    }),
    reward: {
      log: 'Si cell: light up to about 1108 nm.',
      title: 'Too Long to Count',
      body: 'Light beyond about 1110 nm passes through silicon without moving an electron, however bright it is. A heat lamp glows mostly at longer wavelengths than that.',
      math: {
        find: 'the longest wavelength that drives silicon',
        steps: [
          { tex: 'E = \\hl{1.12} \\times 1.602 \\times 10^{-19} = 1.79 \\times 10^{-19}\\text{ J}', say: 'Turn the gap into joules.' },
          { tex: '\\lambda = \\frac{6.626 \\times 10^{-34} \\times 3.00 \\times 10^{8}}{\\hl{1.79 \\times 10^{-19}}}', say: 'Put that energy into the relation.' },
          { tex: '\\lambda = 1.11 \\times 10^{-6}\\text{ m} = \\hl{1.11 \\times 10^{3}\\text{ nm}}', say: 'This is just beyond red, in the infrared.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-melt',
    title: 'The Filament',
    ...choiceOn([['Cs', 'Cesium'], ['W', 'Tungsten'], ['Hg', 'Mercury']], fbmeltFixture('metals', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'These metals stand in the same row. The lower half of the band their outer orbitals make is bonding, and the upper half is antibonding.' },
    prompt: 'Which of these metals melts at the highest temperature?',
    widget,
    hints: [
      'Compare how much of each band\'s bonding half is full.',
      'Then see which one has electrons in the antibonding half.',
      'The atoms are held most strongly when bonding electrons outnumber antibonding ones by the most.'
    ],
    check: choiceCheck('W', {
      Cs: 'Only one electron for each atom is in the bonding half, so the atoms are held weakly.',
      Hg: 'Its antibonding levels are as full as its bonding ones, and they cancel. Look at the sample.'
    }),
    reward: { log: 'Melting points: Cs 28 °C, W 3422 °C, Hg −39 °C.', title: 'Exactly Half Full', body: 'Tungsten fills every bonding level and no antibonding one, and melts at 3422 °C, higher than any other metal. Mercury fills both halves and is a liquid at room temperature.' }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-sealed',
    title: 'The Unmarked Wafer',
    ...choiceOn([['Si', 'Silicon'], ['GaAs', 'Gallium arsenide'], ['Ge', 'Germanium']], fbwaferFixture('wafer', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'This wafer lost its label. It absorbs light of short wavelengths and lets longer ones through.' },
    prompt: 'What is the wafer made of?',
    widget,
    hints: [
      'Find the longest wavelength the wafer still absorbs.',
      'Work out the energy of a photon of that light and compare it with the three gaps.',
      'The gap equals the energy of the longest wavelength absorbed.'
    ],
    check: choiceCheck('Ge', {
      Si: 'Silicon stops absorbing at about 1110 nm. This wafer still absorbs at 1600 nm.',
      GaAs: 'Gallium arsenide has the widest gap of the three, so it stops absorbing earliest, at about 874 nm.'
    }),
    reward: {
      log: 'Unknown wafer: Ge, gap 0.67 eV.',
      title: 'Read From Its Edge',
      body: 'Light of 1850 nm carries 0.67 eV, which is germanium\'s gap. Where a solid stops absorbing tells you its gap, and the gap tells you the solid.',
      math: {
        find: 'the gap of the wafer in electronvolts',
        steps: [
          { tex: 'E = \\frac{hc}{\\lambda} = \\frac{6.626 \\times 10^{-34} \\times 3.00 \\times 10^{8}}{\\hl{1.85 \\times 10^{-6}}} = 1.07 \\times 10^{-19}\\text{ J}', say: 'Use the longest wavelength absorbed.' },
          { tex: '\\frac{1.07 \\times 10^{-19}}{1.602 \\times 10^{-19}} = \\hl{0.67\\text{ eV}}', say: 'Turn joules into electronvolts.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'Bands and Semiconductors Settled',
  body: 'The orbitals of a crystal run together into bands, and a half-full band makes a metal. A gap sets what heat, a dopant or light can do: how a semiconductor conducts, which light drives a solar cell, and where the solid turns clear.'
};

export const SOLUTIONS = [
  [dial('row', 'n', 3), typed('n', '5.0e19')],
  [put('A')],
  [dial('warm', 't', 2), put('Si')],
  [dial('dope', 'mid', 2), put('B')],
  [typed('nm', '1108')],
  [put('W')],
  [put('Ge')]
];

export const MISSES = [
  [typed('n', '1.0e20')],
  [put('C')],
  [put('Cu')],
  [dial('dope', 'mid', 3), put('P')],
  [typed('nm', '874')],
  [put('Hg')],
  [put('Si')]
];

export const { stateFor, mount } = opened(STAGES, DEBRIEF);

export const CHECKS = { FILLED, NM_SI, NM_GAAS, NM_GE };
