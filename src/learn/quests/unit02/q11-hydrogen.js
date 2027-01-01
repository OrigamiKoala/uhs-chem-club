/**
 * Unit 2 · Bench 11 — Hydrogen's Levels (q11-hydrogen), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, LAN-1).
 *
 * One-electron atoms in numbers, and the electron as a wave. Eight stages:
 *   1  TYPED: the energy of a level
 *   2  TYPED: the photon of a jump
 *   3  the longest-wavelength line of a series
 *   4  the jump in He+ that gives hydrogen's light                     -> levels go as Z²/n²
 *   5  TYPED: the longest wavelength that frees an electron from n = 2
 *   6  TYPED: the wavelength of a moving electron
 *   7  TYPED: the least spread of speed past a narrow slit
 *   8  SEALED: the ion in an unknown lamp, from three lines
 *
 * Figures: `engine/structdata-hydrogen.js`. No XP, no Submission, never in Standings.
 */

import { fhlevelFixture, fhjumpFixture, jumpOf, fhtwinFixture, twinOf, fhwaveFixture, fhslitFixture, fhlampFixture } from '../../table/kits/form-hydrogen.js';
import { E3, E52, RYDBERG_J, NM_IONIZE, nmOf, DE_BROGLIE, DV, LAMP, levelE } from '../../engine/structdata-hydrogen.js';
import { widget, typedOn, choiceOn, typedCheck, choiceCheck, CHOICE_AT, TYPED_AT, put, dial, typed, opened } from '../form-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };
export const VOCABULARY = [];
export const BUILDS_ON = ['unit02/q3-lines'];
export function toolNoteFor() { return null; }

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-level',
    title: 'A Level in Numbers',
    briefing: {
      speaker: SPEAKER,
      body: 'Hydrogen has one electron, and its level $n$ alone sets its energy: $E_n = \\frac{E_1}{n^2}$. A free electron at rest has energy 0, so every level is below zero.',
      worked: {
        find: 'the energy of the level $n = 6$',
        steps: [
          { tex: 'E_6 = \\frac{E_1}{\\hl{6}^2}', say: 'Put the level into the formula.' },
          { tex: 'E_6 = \\frac{-2.18 \\times 10^{-18}\\text{ J}}{\\hl{36}} = \\hl{-6.06 \\times 10^{-20}\\text{ J}}', say: 'Square the level, then divide. The sign stays.' }
        ]
      }
    },
    prompt: 'What is the energy of an electron at $n = 3$?',
    entry: { id: 'e', label: '$E_3$', unit: 'J' },
    widget,
    table: typedOn(fhlevelFixture('lamp', TYPED_AT, 'energy')),
    hints: [
      'Read the energy of the lowest level off the ladder.',
      'Check the formula on a level whose energy is given before you use it on this one.',
      'The answer has to lie between the two levels on either side of it.'
    ],
    check: typedCheck('e', E3, {
      ask: 'Type an energy in joules, such as -1.5e-19.', tol: 0.015,
      misses: [
        [-E3, 'The size is right. A bound electron has less energy than a free one, so its energy is below zero.'],
        [-RYDBERG_J / 3, 'The level is squared in the formula.'],
        [-RYDBERG_J * 9, 'Divide by $n^2$. Your energy lies far below the lowest level.']
      ],
      other: 'Divide $E_1$ by the square of the level, and keep the minus sign.'
    }),
    reward: {
      log: '$E_3 = -2.42 \\times 10^{-19}\\text{ J}$.',
      title: 'One Ninth as Deep',
      body: 'The third level is one ninth as far below zero as the first. Levels crowd together toward zero, where the electron is free.',
      math: {
        find: 'the energy of the level $n = 3$',
        steps: [
          { tex: 'E_3 = \\frac{E_1}{\\hl{3}^2}', say: 'Put the level into the formula.' },
          { tex: 'E_3 = \\frac{-2.18 \\times 10^{-18}\\text{ J}}{\\hl{9}} = \\hl{-2.42 \\times 10^{-19}\\text{ J}}', say: 'It lies between the values for $n = 2$ and $n = 4$.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-photon',
    title: 'The Light of One Jump',
    briefing: { speaker: SPEAKER, body: 'An electron that drops to a lower level gives the difference in energy to one photon. The violet line of this lamp comes from the jump drawn here.' },
    prompt: 'What is the energy of the photon from $n = 5$ to $n = 2$?',
    entry: { id: 'e', label: 'Photon energy', unit: 'J' },
    widget,
    table: typedOn(fhlevelFixture('lamp', TYPED_AT, 'photon')),
    hints: [
      'Read the energies at both ends of the arrow.',
      'Ask how far apart two numbers below zero are.',
      'A photon\'s energy is above zero, whichever way you subtract.'
    ],
    check: typedCheck('e', E52, {
      ask: 'Type an energy in joules, such as 1.5e-19.', tol: 0.015,
      misses: [
        [-E52, 'That is the energy the atom loses. The photon carries the same amount, above zero.'],
        [Math.abs(levelE(2)) + Math.abs(levelE(5)), 'Both levels are below zero, so the gap between them is the difference and not the sum.'],
        [Math.abs(levelE(2)), 'That would be a jump from a free electron. This one starts at $n = 5$.'],
        [Math.abs(levelE(3)), 'You divided by $(5 - 2)^2$. Square each level by itself before subtracting.']
      ],
      other: 'Subtract the energy of $n = 2$ from the energy of $n = 5$, minding both minus signs.'
    }),
    reward: {
      log: '$5 \\to 2$: $4.58 \\times 10^{-19}\\text{ J}$, 434 nm.',
      title: 'The Gap Is the Photon',
      body: 'The photon carries exactly the gap between the two levels. At $4.58 \\times 10^{-19}$ J its wavelength is 434 nm, which is violet.',
      math: {
        find: 'the energy of the photon',
        steps: [
          { tex: 'E = E_5 - E_2', say: 'The photon takes the difference.' },
          { tex: 'E = (\\hl{-8.72 \\times 10^{-20}}) - (\\hl{-5.45 \\times 10^{-19}})', say: 'Both levels are below zero.' },
          { tex: 'E = \\hl{4.58 \\times 10^{-19}\\text{ J}}', say: 'Subtracting a negative number adds it.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-series',
    title: 'Three Families of Lines',
    briefing: { speaker: SPEAKER, body: 'Lines that end at the same level make up a series, named for the person who found it. A longer wavelength means less energy in each photon.' },
    prompt: 'Set the jump that gives the longest wavelength in the Paschen series.',
    widget,
    table: typedOn(fhjumpFixture('jump', TYPED_AT)),
    hints: [
      'The table tells you which level every Paschen line ends at.',
      'Compare the lengths of arrows that end at that level but start from different ones.',
      'The longest wavelength belongs to the smallest gap.'
    ],
    check(state) {
      const { hi, lo } = jumpOf(state.table.fixtures.jump);
      if (hi <= lo) return { ok: false, msg: 'An electron has to drop to a lower level to give off light.' };
      if (lo !== 3) return { ok: false, msg: `A jump that ends at $n = ${lo}$ belongs to another series. Check the table.` };
      if (hi !== 4) return { ok: false, msg: 'This line is in the Paschen series, but a shorter arrow ends at the same level.' };
      return { ok: true };
    },
    reward: { log: 'Paschen, longest wavelength: $4 \\to 3$, 1876 nm.', title: 'The Shortest Drop', body: 'The smallest gap that ends at $n = 3$ starts one level up, at $n = 4$. Its light is infrared, at 1876 nm.' }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-helium',
    title: 'Another Atom, the Same Light',
    briefing: { speaker: SPEAKER, body: 'A helium ion has one electron too, but two protons hold it. Its levels follow the same formula with the nuclear charge squared on top.' },
    prompt: 'Set the jump in $\\ce{He+}$ that gives the same light as hydrogen\'s $2 \\to 1$.',
    widget,
    table: typedOn(fhtwinFixture('twin', TYPED_AT)),
    hints: [
      'The two ladders share one scale, so levels at the same height have the same energy.',
      'Find a level of the helium ion level with each end of hydrogen\'s arrow.',
      'Work out which $n$ makes $\\frac{Z^2}{n^2}$ the same for both atoms.'
    ],
    check(state) {
      const { hi, lo } = twinOf(state.table.fixtures.twin);
      if (hi <= lo) return { ok: false, msg: 'An electron has to drop to a lower level to give off light.' };
      if (hi === 4 && lo === 2) return { ok: true };
      if (hi === 2 && lo === 1) return { ok: false, msg: 'The same two numbers give four times the energy in $\\ce{He+}$, since $Z^2$ is 4.' };
      return { ok: false, msg: 'That arrow does not match hydrogen\'s in length. Find the helium levels at the same heights as hydrogen\'s two.' };
    },
    reward: {
      log: '$\\ce{He+}$ $4 \\to 2$ matches H $2 \\to 1$, 122 nm.',
      title: 'Double the Charge, Double the n',
      body: 'Doubling $Z$ and doubling $n$ leave $\\frac{Z^2}{n^2}$ unchanged. So every level of hydrogen has a twin in the helium ion, at twice the number.',
      math: {
        find: 'the levels of $\\ce{He+}$ that match hydrogen\'s 1 and 2',
        steps: [
          { tex: '\\frac{1^2}{\\hl{1}^2} = \\frac{2^2}{n^2} \\;\\Rightarrow\\; n = \\hl{2}', say: 'Set the two levels equal for the lower end.' },
          { tex: '\\frac{1^2}{\\hl{2}^2} = \\frac{2^2}{n^2} \\;\\Rightarrow\\; n = \\hl{4}', say: 'Do the same for the upper end.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-free',
    title: 'Out of the Second Level',
    briefing: { speaker: SPEAKER, body: 'Some hydrogen atoms in the hot lamp have their electron at $n = 2$. Light can free that electron if each photon carries enough energy to reach zero.' },
    prompt: 'What is the longest wavelength that can free an electron from $n = 2$?',
    entry: { id: 'nm', label: 'Wavelength', unit: 'nm' },
    widget,
    table: typedOn(fhlevelFixture('lamp', TYPED_AT, 'ionize')),
    hints: [
      'Find how much energy the electron needs to climb from its level to zero.',
      'The longest wavelength belongs to the photon with just enough energy and no more.',
      'Use $E = \\frac{hc}{\\lambda}$, and change meters to nanometers at the end.'
    ],
    check: typedCheck('nm', NM_IONIZE, {
      ask: 'Type a wavelength in nanometers.', tol: 0.015,
      misses: [
        [nmOf(RYDBERG_J), 'That frees an electron from $n = 1$, where it is held four times as tightly.'],
        [656, 'That is the jump between $n = 2$ and $n = 3$, which leaves the electron in the atom.', 0.01],
        [NM_IONIZE * 1e-9, 'That is in meters. The entry is in nanometers.']
      ],
      other: 'The electron needs $5.45 \\times 10^{-19}$ J. Put that into $\\lambda = \\frac{hc}{E}$.'
    }),
    reward: {
      log: 'H at $n = 2$: freed by light up to 365 nm.',
      title: 'Just Enough Energy',
      body: 'A photon of $5.45 \\times 10^{-19}$ J, at 365 nm, lifts the electron to zero. Shorter waves free it with energy to spare, and longer ones cannot.',
      math: {
        find: 'the longest wavelength that frees the electron',
        steps: [
          { tex: 'E = 0 - (\\hl{-5.45 \\times 10^{-19}}) = 5.45 \\times 10^{-19}\\text{ J}', say: 'This is the climb from the second level to zero.' },
          { tex: '\\lambda = \\frac{hc}{E} = \\frac{6.626 \\times 10^{-34} \\times 3.00 \\times 10^{8}}{\\hl{5.45 \\times 10^{-19}}}', say: 'Solve for the wavelength.' },
          { tex: '\\lambda = 3.65 \\times 10^{-7}\\text{ m} = \\hl{365\\text{ nm}}', say: 'One meter is $10^9$ nanometers.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-wave',
    title: 'Rings Made by Electrons',
    briefing: {
      speaker: SPEAKER,
      body: 'A beam of electrons through a thin crystal makes rings on a screen, as light does through a fine grating. Anything that moves has a wavelength, $\\lambda = \\frac{h}{mv}$.',
      worked: {
        find: 'the wavelength of a proton, $m = 1.673 \\times 10^{-27}$ kg, at $2.0 \\times 10^{4}\\,\\frac{\\text{m}}{\\text{s}}$',
        steps: [
          { tex: '\\lambda = \\frac{6.626 \\times 10^{-34}}{\\hl{1.673 \\times 10^{-27}} \\times \\hl{2.0 \\times 10^{4}}}', say: 'Put the mass and the speed below the fraction.' },
          { tex: '\\lambda = 2.0 \\times 10^{-11}\\text{ m} = \\hl{20\\text{ pm}}', say: 'One pm is $10^{-12}$ m.' }
        ]
      }
    },
    prompt: 'What is the wavelength of the electrons in this tube?',
    entry: { id: 'pm', label: 'Wavelength', unit: 'pm' },
    widget,
    table: typedOn(fhwaveFixture('tube', TYPED_AT)),
    hints: [
      'Find the mass and the speed of the electrons beside the tube.',
      'Multiply those two first, then divide Planck\'s constant by the result.',
      'Your answer comes out in meters, so change it to picometers.'
    ],
    check: typedCheck('pm', DE_BROGLIE, {
      ask: 'Type a wavelength in picometers.', tol: 0.015,
      misses: [
        [DE_BROGLIE * 1e-12, 'That is in meters. The entry is in picometers.'],
        [DE_BROGLIE / 1000, 'That is in nanometers. The entry is in picometers.'],
        [DE_BROGLIE / (4 * Math.PI), 'There is no $4\\pi$ in this relation.']
      ],
      other: 'Divide $h$ by the mass times the speed, then change meters to picometers.'
    }),
    reward: {
      log: 'Electrons at $5.0 \\times 10^{6}\\,\\frac{\\text{m}}{\\text{s}}$: 145 pm.',
      title: 'As Long as an Atom Is Wide',
      body: 'At 145 pm the wave is about as long as the gap between atoms in a crystal. That match is why the crystal spreads electrons into rings.',
      math: {
        find: 'the wavelength of the electrons',
        steps: [
          { tex: 'mv = \\hl{9.109 \\times 10^{-31}} \\times \\hl{5.0 \\times 10^{6}} = 4.55 \\times 10^{-24}\\,\\frac{\\text{kg}\\cdot\\text{m}}{\\text{s}}', say: 'Multiply the mass by the speed.' },
          { tex: '\\lambda = \\frac{6.626 \\times 10^{-34}}{\\hl{4.55 \\times 10^{-24}}} = 1.45 \\times 10^{-10}\\text{ m}', say: 'Divide Planck\'s constant by it.' },
          { tex: '\\lambda = \\hl{145\\text{ pm}}', say: 'One pm is $10^{-12}$ m.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-slit',
    title: 'Narrow the Slit, Widen the Spot',
    briefing: { speaker: SPEAKER, body: 'A slit tells you where an electron is to within its width, $\\Delta x$. The narrower it is, the more the electron\'s speed across it spreads, and the two together cannot fall below $\\frac{h}{4\\pi}$.' },
    prompt: 'What is the least spread in speed, $\\Delta v$, past the 50 pm slit?',
    entry: { id: 'dv', label: '$\\Delta v$', unit: '$\\frac{\\text{m}}{\\text{s}}$' },
    widget,
    table: typedOn(fhslitFixture('slit', TYPED_AT)),
    hints: [
      'Use the other two widths to see how the spread changes as the slit narrows.',
      'Solve the relation for the spread in speed before you put numbers in.',
      'Change the width to meters, and keep the $4\\pi$ below the fraction.'
    ],
    check: typedCheck('dv', DV, {
      ask: 'Type a speed in meters per second.', tol: 0.02,
      misses: [
        [DV * 4 * Math.PI, 'The $4\\pi$ is missing from below the fraction.'],
        [DV * 2, 'That is twice too large. The relation has $4\\pi$, not $2\\pi$.'],
        [DV / 2, 'That is the spread past the 100 pm slit. This one is half as wide.'],
        [DV * 1e-12, 'Change the width from pm to m.']
      ],
      other: 'Use $\\Delta v = \\frac{h}{4\\pi\\,m\\,\\Delta x}$ with the width in meters.'
    }),
    reward: {
      log: 'Slit 50 pm: $\\Delta v \\ge 1.16 \\times 10^{6}\\,\\frac{\\text{m}}{\\text{s}}$.',
      title: 'The Uncertainty Principle',
      body: 'Halving the slit doubled the spread. An electron held to the size of an atom has an uncertain speed of a million meters per second, so it cannot be followed along a path.',
      math: {
        find: 'the least spread in speed past a 50 pm slit',
        steps: [
          { tex: '\\Delta v = \\frac{h}{4\\pi\\,m\\,\\Delta x}', say: 'Solve the relation for the spread in speed.' },
          { tex: '\\Delta v = \\frac{6.626 \\times 10^{-34}}{4\\pi \\times 9.109 \\times 10^{-31} \\times \\hl{5.0 \\times 10^{-11}}}', say: 'The width is $5.0 \\times 10^{-11}$ m.' },
          { tex: '\\Delta v = \\hl{1.16 \\times 10^{6}\\,\\tfrac{\\text{m}}{\\text{s}}}', say: 'No measurement can do better at this width.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-lamp',
    title: 'The Unknown Lamp',
    ...choiceOn([['He', '$\\ce{He+}$'], ['Li', '$\\ce{Li^{2+}}$'], ['Be', '$\\ce{Be^{3+}}$']], fhlampFixture('lamp', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'This lamp burns hot enough to strip its atoms down to one electron each. Its lines are far into the ultraviolet and match nothing on the shelf.' },
    prompt: 'Which ion is in the lamp?',
    widget,
    hints: [
      'The first line is the smallest jump that ends at $n = 1$.',
      'Compare its wavelength with hydrogen\'s for the same jump.',
      'Every energy of a one-electron ion is $Z^2$ times hydrogen\'s, so the ratio of wavelengths gives $Z$.'
    ],
    check: choiceCheck('Li', {
      He: 'Its $2 \\to 1$ line would be at a quarter of hydrogen\'s wavelength, 30.4 nm.',
      Be: 'Its $2 \\to 1$ line would be at a sixteenth of hydrogen\'s wavelength, 7.6 nm.'
    }),
    reward: {
      log: 'Lamp: $\\ce{Li^{2+}}$, $Z = 3$.',
      title: 'Nine Times the Energy',
      body: 'The line at 13.5 nm carries nine times the energy of hydrogen\'s at 121.6 nm. Nine is $3^2$, so the nucleus has three protons: lithium.',
      math: {
        find: 'the nuclear charge of the ion',
        steps: [
          { tex: '\\frac{E_{\\text{ion}}}{E_{\\ce{H}}} = \\frac{\\lambda_{\\ce{H}}}{\\lambda_{\\text{ion}}} = \\frac{\\hl{121.6}}{\\hl{13.5}} = 9.0', say: 'Energy and wavelength are inverse, for the same jump.' },
          { tex: 'Z^2 = 9 \\;\\Rightarrow\\; Z = \\hl{3}', say: 'The energies go as $Z^2$.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'Hydrogen\'s Energy Levels Settled',
  body: 'One formula gives every level of an atom or ion with one electron, and each line is the gap between two of them. Electrons also travel as waves, with a wavelength set by mass and speed and a limit on how well place and speed can be known together.'
};

export const SOLUTIONS = [
  [typed('e', '-2.42e-19')],
  [typed('e', '4.58e-19')],
  [dial('jump', 'hi', 3), dial('jump', 'lo', 3)],
  [dial('twin', 'hi', 4), dial('twin', 'lo', 2)],
  [typed('nm', '365')],
  [typed('pm', '145')],
  [dial('slit', 'w', 3), typed('dv', '1.16e6')],
  [put('Li')]
];

export const MISSES = [
  [typed('e', '-7.27e-19')],
  [typed('e', '-4.58e-19')],
  [dial('jump', 'hi', 5), dial('jump', 'lo', 3)],
  [dial('twin', 'hi', 2), dial('twin', 'lo', 1)],
  [typed('nm', '91.2')],
  [typed('pm', '0.145')],
  [typed('dv', '1.46e7')],
  [put('He')]
];

export const { stateFor, mount } = opened(STAGES, DEBRIEF);

export const CHECKS = { E3, E52, NM_IONIZE, DE_BROGLIE, DV, LAMP };
