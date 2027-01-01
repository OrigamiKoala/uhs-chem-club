/**
 * Unit 2 · Bench 12 — Trend Exceptions (q12-exceptions), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, LAN-2).
 *
 * Where the trends of the periodic table bend, and why. Eight stages:
 *   1  TYPED: the likeliest distance of a 2s electron
 *   2  which of 3s, 3p and 3d is held most tightly                -> reach inside the inner shell
 *   3  the electron oxygen loses first
 *   4  TYPED: the charge gallium's outer electron feels
 *   5  the atom that releases least energy on gaining an electron
 *   6  the pair lead keeps
 *   7  four ions with equal electrons, in order of size
 *   8  SEALED: an excited state of neon
 *
 * Figures: `engine/structdata-exceptions.js`. No XP, no Submission, never in Standings.
 */

import { feradialFixture, fereachFixture, feoxygenFixture, fezeffFixture, feaffinityFixture, feleadFixture, fesameFixture, placesInOrder, feneonFixture, neonOf } from '../../table/kits/form-exceptions.js';
import { PEAK_2S, PEAK_2S_IN, Z_GA, Z_AL, NEON } from '../../engine/structdata-exceptions.js';
import { widget, typedOn, choiceOn, typedCheck, choiceCheck, CHOICE_AT, TYPED_AT, put, dial, typed, opened } from '../form-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };
export const VOCABULARY = [];
export const BUILDS_ON = ['unit02/q8-trends', 'unit02/q6-filling'];
export function toolNoteFor() { return null; }

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-distance',
    title: 'Two Peaks',
    briefing: { speaker: SPEAKER, body: 'An orbital gives no path, only the chance of finding the electron at each distance. This curve shows that chance for hydrogen\'s electron when it is in 2s.' },
    prompt: 'At what distance from the nucleus is a 2s electron most likely to be?',
    entry: { id: 'pm', label: 'Distance', unit: 'pm' },
    widget,
    table: typedOn(feradialFixture('curve', TYPED_AT)),
    hints: [
      'Height on this graph is the chance of finding the electron.',
      'The curve has two peaks, so compare their heights.',
      'Read straight down from the top of the taller one to the scale.'
    ],
    check: typedCheck('pm', PEAK_2S, {
      ask: 'Type a distance in picometers.', abs: 14,
      misses: [
        [PEAK_2S_IN, 'That is the small peak near the nucleus. The other one is far taller.', 0.35],
        [0, 'The curve starts at zero there: a sphere of no size holds no chance.'],
        [106, 'The chance is zero at that distance. Read under the top of a peak.', 0.12]
      ],
      other: 'Read the distance under the top of the taller peak.'
    }),
    reward: { log: '2s: tallest peak at 277 pm, a small one at 40 pm.', title: 'Mostly Far, Sometimes Near', body: 'A 2s electron is most often near 277 pm. The small peak at 40 pm shows that it is now and then much closer in, and between them lies a node.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-reach',
    title: 'Under the Inner Shell',
    ...choiceOn([['3s', 'A 3s electron'], ['3p', 'A 3p electron'], ['3d', 'A 3d electron']], fereachFixture('curves', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'In an atom with many electrons, the inner ones shield the outer ones from part of the nucleus\'s charge. An electron that gets inside them feels more of it.' },
    prompt: 'Which third-shell electron is held most tightly in such an atom?',
    widget,
    hints: [
      'Look closer at the gray band, where the inner electrons are.',
      'Compare how high the three curves stand inside that band.',
      'The one found there most often is shielded least.'
    ],
    check: choiceCheck('3s', {
      '3p': 'Its curve rises inside the band, but another rises closer to the nucleus and higher.',
      '3d': 'Its main peak is nearest, but that peak is outside the band. Look inside it.'
    }),
    reward: { log: 'Held: 3s > 3p > 3d.', title: 'The One That Gets Inside', body: 'A 3s electron reaches inside the inner shell most often, so it feels the most charge and is held most tightly. That is why 3s fills before 3p, and 3p before 3d.' }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-oxygen',
    title: 'The Dip at Oxygen',
    ...choiceOn([['s', 'A 2s electron'], ['one', 'A 2p electron alone in its box'], ['pair', 'A 2p electron that shares a box']], feoxygenFixture('boxes', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'Ionization energy climbs from left to right across a row. Oxygen has one proton more than nitrogen, yet its first electron is easier to remove.' },
    prompt: 'Which electron does an oxygen atom lose first?',
    widget,
    hints: [
      'Compare the boxes of oxygen with those of nitrogen.',
      'Find the one electron oxygen has that nitrogen lacks.',
      'Two electrons in one box are closer together, and like charges repel.'
    ],
    check: choiceCheck('pair', {
      s: 'The 2s electrons reach closer to the nucleus and are held more tightly than 2p.',
      one: 'Nitrogen\'s 2p electrons are all of this kind, and they are harder to remove. Oxygen has another kind.'
    }),
    reward: { log: 'N 1402, O 1314 $\\frac{\\text{kJ}}{\\text{mol}}$: a paired 2p electron leaves.', title: 'Two in One Box', body: 'Oxygen\'s fourth 2p electron has to share a box, and the repulsion between the two makes one easier to remove. Once it is gone, oxygen has nitrogen\'s arrangement.' }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-gallium',
    title: 'Gallium Above Aluminum',
    briefing: {
      speaker: SPEAKER,
      body: 'Gallium lies below aluminum and should be larger and easier to ionize, but it is neither. The charge its outer electron feels, $Z_{\\text{eff}}$, can be worked out from the ionization energy.',
      worked: {
        find: '$Z_{\\text{eff}}$ for aluminum, with an ionization energy of $577.5\\,\\frac{\\text{kJ}}{\\text{mol}}$',
        steps: [
          { tex: 'Z_{\\text{eff}} = \\hl{3}\\,\\sqrt{\\frac{\\hl{577.5}}{1312}}', say: 'Aluminum\'s outer electron is in shell 3.' },
          { tex: 'Z_{\\text{eff}} = 3 \\times 0.663 = \\hl{1.99}', say: 'Take the root, then multiply by the shell.' }
        ]
      }
    },
    prompt: 'What charge, $Z_{\\text{eff}}$, does gallium\'s outer electron feel?',
    entry: { id: 'z', label: '$Z_{\\text{eff}}$', unit: '' },
    widget,
    table: typedOn(fezeffFixture('pair', TYPED_AT)),
    hints: [
      'Find gallium\'s outer shell and its ionization energy.',
      'Divide the two ionization energies before you take the root.',
      'The shell number multiplies the root and stays outside it.'
    ],
    check: typedCheck('z', Z_GA, {
      ask: 'Type a charge.', tol: 0.015,
      misses: [
        [Z_AL, 'That uses shell 3. Gallium\'s outer electron is in shell 4.'],
        [Z_GA / 4, 'Multiply the root by the shell number.'],
        [4 * (578.8 / 1312), 'Take the square root of the ratio first.'],
        [31, 'That is the whole nucleus. The inner electrons shield most of it.'],
        [3, 'Three outer electrons are not the charge one of them feels. Use the formula.', 0.005]
      ],
      other: 'Divide 578.8 by 1312, take the square root, and multiply by 4.'
    }),
    reward: {
      log: '$Z_{\\text{eff}}$: Al 1.99, Ga 2.66.',
      title: 'Ten Poor Shields',
      body: 'Gallium\'s outer electron feels 2.66, against 1.99 in aluminum. Ten 3d electrons came with ten protons and shield them poorly, so the atom is pulled in to aluminum\'s size.',
      math: {
        find: '$Z_{\\text{eff}}$ for gallium',
        steps: [
          { tex: 'Z_{\\text{eff}} = \\hl{4}\\,\\sqrt{\\frac{\\hl{578.8}}{1312}}', say: 'Gallium\'s outer electron is in shell 4.' },
          { tex: 'Z_{\\text{eff}} = 4 \\times 0.664 = \\hl{2.66}', say: 'Take the root, then multiply by the shell.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-affinity',
    title: 'No Room at This Level',
    ...choiceOn([['Na', 'Sodium'], ['Mg', 'Magnesium'], ['Al', 'Aluminum']], feaffinityFixture('boxes', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'Most atoms release energy when they gain an electron. Fluorine releases less than chlorine, because nine electrons already crowd its small second shell.' },
    prompt: 'Which of these three metals releases the least energy on gaining an electron?',
    widget,
    hints: [
      'Work out which box a new electron would go into for each atom.',
      'Compare the energy of that box with that of the boxes already in use.',
      'An atom gains least when the newcomer has to open a higher subshell.'
    ],
    check: choiceCheck('Mg', {
      Na: 'A new electron fits into sodium\'s half-filled 3s box, which is the lowest one open.',
      Al: 'Aluminum already uses 3p, and a new electron can take an empty 3p box of its own.'
    }),
    reward: { log: 'Mg: no energy released on gaining an electron.', title: 'A Full Subshell', body: 'Magnesium\'s 3s is full, so a new electron would have to start 3p, and it is not held at all. Nitrogen does badly too: its newcomer has to share a box.' }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-lead',
    title: 'The Pair Lead Keeps',
    ...choiceOn([['6s', 'Its two 6s electrons'], ['6p', 'Its two 6p electrons'], ['mix', 'One 6s and one 6p']], feleadFixture('lead', CHOICE_AT)),
    briefing: { speaker: SPEAKER, body: 'Lead has four outer electrons, like carbon. But lead(IV) chloride does not last: warmed, it gives off chlorine and leaves lead(II) chloride.' },
    prompt: 'Which outer electrons does lead still have in $\\ce{PbCl2}$?',
    widget,
    hints: [
      'Work out how many of its four outer electrons lead has given up.',
      'Compare the four steps and see after which one the cost jumps.',
      'The electrons that cost most to remove are the ones left behind.'
    ],
    check: choiceCheck('6s', {
      '6p': 'The first two steps are the cheap ones, and they take electrons from the higher subshell.',
      mix: 'The cost more than doubles after the second step. Both electrons left come from the lower subshell.'
    }),
    reward: { log: '$\\ce{Pb^2+}$ keeps $6s^2$, the inert pair.', title: 'The Inert Pair', body: 'Lead gives up its 6p electrons and keeps the 6s pair, which costs far more to remove. Down groups 13 to 15 the heavy elements often stop two short: $\\ce{Tl+}$, $\\ce{Pb^2+}$, $\\ce{Bi^3+}$.' }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-same',
    title: 'Equal Electrons, Unequal Size',
    briefing: { speaker: SPEAKER, body: 'These four ions have the same 18 electrons in the same orbitals. Only their nuclei differ.' },
    prompt: 'Put the four ions in order, from largest to smallest.',
    widget,
    table: typedOn(fesameFixture('ions', TYPED_AT)),
    hints: [
      'Compare the numbers of protons.',
      'Ask what more protons do to the same 18 electrons.',
      'The fewer protons there are, the less tightly the electrons are held and the farther out they reach.'
    ],
    check(state) {
      const p = placesInOrder(state.table.fixtures.ions);
      if (new Set(p).size < 4) return { ok: false, msg: 'Give each ion a place of its own, from 1 to 4.' };
      if (p.join() === '4,3,2,1') return { ok: false, msg: 'This runs from smallest to largest. More protons pull the same electrons in tighter.' };
      if (p.join() !== '1,2,3,4') return { ok: false, msg: 'Two neighbors are the wrong way round. Order the ions by their protons.' };
      return { ok: true };
    },
    reward: { log: '$\\ce{S^2-}$ 184, $\\ce{Cl-}$ 181, $\\ce{K+}$ 138, $\\ce{Ca^2+}$ 100 pm.', title: 'Only the Protons Differ', body: 'With the same electrons, more protons mean a smaller ion. From sulfide to calcium the radius falls from 184 pm to 100 pm.' }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-neon',
    title: 'The Sign in the Window',
    briefing: { speaker: SPEAKER, body: 'A neon lamp glows because its atoms have taken in energy and are giving it back as light. Such an atom is in an excited state: same electrons, higher energy.' },
    prompt: 'Build a neon atom that is in an excited state.',
    widget,
    table: typedOn(feneonFixture('neon', TYPED_AT)),
    hints: [
      'The boxes start out as an unexcited atom fills them.',
      'Energy moves an electron to a higher subshell; it does not add or remove one.',
      'Keep the count at ten, with at least one box lower down not full.'
    ],
    check(state) {
      const n = neonOf(state.table.fixtures.neon); const all = 2 + n.s2 + n.p2 + n.s3;
      if (all > NEON) return { ok: false, msg: `That atom has ${all} electrons, which makes it a negative ion. Neon has 10.` };
      if (all < NEON) return { ok: false, msg: `That atom has ${all} electrons, which makes it a positive ion. Neon has 10.` };
      if (!n.s3) return { ok: false, msg: 'Every electron is as low as it can go. This atom has no energy to give off.' };
      return { ok: true };
    },
    reward: { log: 'Ne excited: ten electrons, one or more in 3s.', title: 'Ten Electrons, One Too High', body: 'The atom still has ten electrons, but one left a gap below and sits higher up. When it falls back, the energy leaves as light.' }
  }
];

export const DEBRIEF = {
  title: 'Trend Exceptions Settled',
  body: 'Trends follow the charge an outer electron feels, and they bend where that charge, the crowding in a box or a full subshell changes. Oxygen, gallium, magnesium and lead all break the simple rule for a reason that their boxes show.'
};

const order = list => ['s', 'cl', 'k', 'ca'].map((k, i) => dial('ions', k, list[i]));
export const SOLUTIONS = [
  [typed('pm', '275')],
  [dial('curves', 'far', 2), put('3s')],
  [put('pair')],
  [typed('z', '2.66')],
  [put('Mg')],
  [put('6s')],
  order([1, 2, 3, 4]),
  [dial('neon', 'p2', 6), dial('neon', 's3', 2)]
];

export const MISSES = [
  [typed('pm', '40')],
  [put('3d')],
  [put('one')],
  [typed('z', '1.99')],
  [put('Na')],
  [put('6p')],
  order([4, 3, 2, 1]),
  [dial('neon', 's3', 2)]
];

export const { stateFor, mount } = opened(STAGES, DEBRIEF);

export const CHECKS = { PEAK_2S, Z_GA, Z_AL };
