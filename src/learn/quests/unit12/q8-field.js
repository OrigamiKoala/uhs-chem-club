/**
 * Unit 12 · Bench 8 — Reading the Field (q8-field), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, LOD-2).
 *
 * How far a ligand, a shape and a row of the table split the d orbitals. Nine stages:
 *   1  rank four ligands by the light their chromium complexes absorb
 *   2  use the ranking on another metal
 *   3  four ligands at the corners of a tetrahedron                  -> the three between the axes end higher
 *   4  four ligands in a flat square                                 -> the one that points at all four ends highest
 *   5  PREDICT: which of these does a magnet pull in?
 *   6  TYPED: unpaired electrons in a tetrahedral nickel complex
 *   7  a heavier metal, the same ligand                              -> the gap widens down a group
 *   8  TYPED: how many CO an iron atom holds
 *   9  SEALED: why hafnium is the size of zirconium
 *
 * Every number is `engine/lodedata-field.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { lodeTable, shadesFixture, burnedFixture, fourCornerFixture, dEightFixture, groupGapFixture, eighteenFixture, shrinkFixture, plaqueFixture, stmt } from '../../table/kits/lode.js';
import { CR, NI_TET, CARBONYLS } from '../../engine/lodedata-field.js';
import { choiceShape, picked, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';
import { judgeCard, judgeNumber, put, dial, typed } from '../bench-checks.js';

const QUEST_KEY = 'unit12/q8-field';
const GUESS = { cl: 'Only $\\ce{[NiCl4]^{2-}}$', cn: 'Only $\\ce{[Ni(CN)4]^{2-}}$', both: 'Both of them', none: 'Neither of them' };
const SPEAKER = 'Vess';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bspectrochemical series\b/i, introducedAt: 1 },
  { term: /\b18-electron rule\b/i, introducedAt: 8 },
  { term: /\blanthanide contraction\b/i, introducedAt: 9 }
];

export const BUILDS_ON = ['unit12/q5-colour', 'unit12/q6-spin'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => lodeTable({ fixtures: [fixture] }, { w: TYPED_BOUNDS.w, h: TYPED_BOUNDS.h });
const choiceTable = (shape, fixture) => lodeTable({ pieces: shape.pieces, zones: shape.zones, fixtures: [fixture] }, { w: CHOICE_BOUNDS.w, h: CHOICE_BOUNDS.h, recorder: CHOICE_BOUNDS.recorder });

const guess = choiceShape(stmt, Object.entries(GUESS), 'My prediction');
const which = choiceShape(stmt, [['A', 'Sample A'], ['B', 'Sample B'], ['C', 'Sample C']]);
const corners = choiceShape(stmt, [['between', '$d_{xy}$, $d_{xz}$ and $d_{yz}$'], ['on', '$d_{z^2}$ and $d_{x^2-y^2}$'], ['same', 'All five stay level']]);
const flat = choiceShape(stmt, [['x2y2', '$d_{x^2-y^2}$'], ['z2', '$d_{z^2}$'], ['xy', '$d_{xy}$']]);
const heavy = choiceShape(stmt, [['flat', 'A flat square, because its gap is wide'], ['tet', 'A tetrahedron, because its ligand is chloride'], ['tet8', 'A tetrahedron, because it has eight d electrons']]);
const why = choiceShape(stmt, [['shield', 'Fourteen protons were added, and 4f electrons shield them poorly'], ['shell', 'Both atoms fill the same shells'], ['neutron', 'Its extra neutrons pull the electrons in']]);

const ORDER = CR.map(c => c.id);
const NAME = Object.fromEntries(CR.map(c => [c.id, c]));

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-rank',
    title: 'Ranking the Ligands',
    briefing: {
      speaker: SPEAKER,
      body: 'Four chromium solutions hold the same metal ion with a different ligand. Light is absorbed when its photon matches the gap between the d orbitals.'
    },
    prompt: 'Rank the four ligands from the narrowest gap to the widest.',
    widget,
    table: lodeTable({
      pieces: ['cn', 'f', 'nh3', 'h2o'].map((id, i) => stmt(id, NAME[id].tex, { x: 28 + i * 24, y: 68 }, { w: 18, h: 9 })),
      fixtures: [shadesFixture('shades', { x: 64, y: 26 })],
      zones: { rail: { at: { x: 64, y: 68 }, size: { w: 108, h: 16 }, slots: 4, first: 'Narrowest gap', last: 'Widest gap', items: ['cn', 'f', 'nh3', 'h2o'], start: ['cn', 'f', 'nh3', 'h2o'] } }
    }, { w: 128, h: 86 }),
    hints: [
      'Tap each ligand and read where its spectrum is darkest.',
      'Compare the wavelengths, and remember which end of the spectrum has the more energetic photons.',
      'A longer wavelength means a smaller photon and so a narrower gap.'
    ],
    check(state) {
      const order = state.table.zones?.rail?.order || [];
      if (order.length < 4) return { ok: false, notYet: true, msg: 'Place all four ligands on the rail.' };
      const k = order.findIndex((id, i) => i < 3 && NAME[id].nm < NAME[order[i + 1]].nm);
      if (k < 0) return { ok: true };
      if (order.every((id, i) => id === ORDER[3 - i])) return { ok: false, msg: 'That order is turned round. A photon of longer wavelength carries less energy.' };
      const [a, b] = [NAME[order[k]], NAME[order[k + 1]]];
      return { ok: false, msg: `${a.tex} absorbs at ${a.nm} nm and ${b.tex} at ${b.nm} nm. The shorter wavelength needs the wider gap.` };
    },
    reward: {
      log: 'Spectrochemical series: $\\ce{F-}$ < $\\ce{H2O}$ < $\\ce{NH3}$ < $\\ce{CN-}$.',
      title: 'One Metal, Four Gaps',
      body: 'From fluoride to cyanide the light absorbed moves from red to the edge of violet. The list of ligands by the gap they make is the spectrochemical series.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-use',
    title: 'Another Metal, the Same List',
    choice: which.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Three cobalt drums have lost their labels. Ligands keep the same order from one metal to the next, though the gaps themselves change.'
    },
    prompt: 'Which cobalt sample holds ammonia?',
    widget,
    table: choiceTable(which, burnedFixture('burned', CHOICE_AT)),
    hints: [
      'Read the wavelength each sample absorbs.',
      'Compare the order of the three ligands on chromium with the order of the samples.',
      'Match the ligand by its place in the order and not by the number itself.'
    ],
    check: judgeCard({ right: 'C', none: 'Choose a sample.', wrong: {
      A: 'Sample A absorbs the shortest wavelength, so its ligand makes the widest gap of the three.',
      B: 'Sample B absorbs the longest wavelength, so its ligand makes the narrowest gap of the three.'
    } }),
    reward: {
      log: 'The order of ligands holds from metal to metal.',
      title: 'The Middle One',
      body: 'Ammonia sits between water and cyanide on chromium and on cobalt. The numbers shift with the metal, and the order stays.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-corners',
    title: 'Four at the Corners',
    choice: corners.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'With six ligands on the axes, the two orbitals that point along the axes rise. Here four ligands sit at the corners of a tetrahedron, off the axes.'
    },
    prompt: 'Which d orbitals end higher in energy now?',
    widget,
    table: choiceTable(corners, fourCornerFixture('corner', CHOICE_AT, { frame: 'tet' })),
    hints: [
      'Tap the five orbitals and read the angle from a lobe to the nearest ligand.',
      'Compare the angle for the first two orbitals with the angle for the other three.',
      'Electrons near a ligand\'s lone pair are repelled more, and that raises their energy.'
    ],
    check: judgeCard({ right: 'between', wrong: {
      on: 'Those point along the axes, and the nearest ligand is 55° away. The other three come closer.',
      same: 'The angles differ: 55° for two of them and 35° for three.'
    } }),
    reward: {
      log: 'Tetrahedral: three up, two down, about $\\frac{4}{9}$ of the six-ligand gap.',
      title: 'Upside Down and Smaller',
      body: 'The three between the axes pass nearer the ligands, so they end higher. No lobe points straight at a ligand and there are only four, so the gap is small.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-square',
    title: 'Four in a Flat Square',
    choice: flat.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Take away the two ligands on the $z$ axis from a ring of six, and four are left in a flat square on $x$ and $y$.'
    },
    prompt: 'Which d orbital ends highest in the flat square?',
    widget,
    table: choiceTable(flat, fourCornerFixture('square', CHOICE_AT, { frame: 'sq' })),
    hints: [
      'Tap each orbital and see where its lobes point.',
      'Compare the angles from the lobes to the nearest ligand.',
      'The orbital that points straight at the ligands is repelled the most.'
    ],
    check: judgeCard({ right: 'x2y2', none: 'Choose an orbital.', wrong: {
      z2: 'Its lobes point along $z$, where there is no ligand any more.',
      xy: 'Its lobes pass between the ligands, 45° from each.'
    } }),
    reward: {
      log: 'Flat square: $d_{x^2-y^2}$ stands far above the other four.',
      title: 'One Far Above Four',
      body: 'All four lobes of $d_{x^2-y^2}$ point at a ligand, so it ends far above the rest. $d_{z^2}$ drops, because nothing is left on its axis.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-predict',
    title: 'A Magnet and Two Complexes',
    choice: guess.choice,
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: '$\\ce{[NiCl4]^{2-}}$ is a tetrahedron and $\\ce{[Ni(CN)4]^{2-}}$ is a flat square. Both hold $\\ce{Ni^{2+}}$, with eight d electrons.'
    },
    prompt: 'Predict: which of these does a magnet pull in?',
    widget,
    table: choiceTable(guess, plaqueFixture('facts', 'Eight d electrons each', { x: 74, y: 35 }, ['$\\ce{[NiCl4]^{2-}}$: a tetrahedron, small gap', '$\\ce{[Ni(CN)4]^{2-}}$: a flat square, one level far above', 'A magnet pulls on unpaired electrons'], { w: 92, h: 30 })),
    hints: [
      'Recall how the d orbitals split for four corners and for a flat square.',
      'Compare how many orbitals share the top level in each.',
      'Electrons spread out over orbitals at one level and pair up when the next level is too far.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked for the two nickel complexes.', title: 'Prediction Locked', body: 'Next, the orbital levels of both, with room for eight electrons.' }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-eight',
    title: 'Eight Electrons Choose',
    briefing: {
      speaker: SPEAKER,
      body: 'Both of these hold $\\ce{Ni^{2+}}$, with eight d electrons. The cyanide complex is a flat square and the chloride complex is a tetrahedron.'
    },
    get prompt() {
      const g = recall(QUEST_KEY), ask = 'How many unpaired electrons does $\\ce{[NiCl4]^{2-}}$ have?';
      return GUESS[g] ? `You predicted "${GUESS[g]}". ${ask}` : ask;
    },
    entry: { id: 'n', label: 'Unpaired electrons', unit: '' },
    widget,
    table: typedTable(dEightFixture('eight', TYPED_AT)),
    hints: [
      'Tap both complexes and see how many orbitals stand at each level.',
      'Fill the lower level first, then spread what is left over the upper one.',
      'Orbitals at one level each take one electron before any takes a second.'
    ],
    check: judgeNumber({
      entry: 'n', want: NI_TET, tol: 0.001, none: 'Type the number of unpaired electrons.',
      cases: [
        [0, 'That is the flat one. In the tetrahedron, count the orbitals at the upper level.', 0.001],
        [4, 'Four electrons are left for three orbitals, so one orbital holds a pair.'],
        [3, 'Three orbitals take one each, and then the fourth electron pairs up.'],
        [8, 'That is all of them. Most are in pairs.']
      ],
      other: 'Put four in the lower two orbitals, and four in the upper three.'
    }),
    reward: {
      log: '$d^8$: a tetrahedron leaves two unpaired, a flat square none.',
      title: 'Told by a Magnet',
      body: 'Four electrons fill the lower two orbitals, and four spread over the upper three, leaving two unpaired. A magnet pulls the chloride complex and not the cyanide one.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-heavy',
    title: 'Down the Group',
    choice: heavy.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'With a wide enough gap, eight d electrons pair up in the four lower orbitals of a flat square. The chart shows how the gap changes down one group.'
    },
    prompt: 'What shape will $\\ce{[PtCl4]^{2-}}$ have?',
    widget,
    table: choiceTable(heavy, groupGapFixture('group', CHOICE_AT)),
    hints: [
      'Look at the three bars, where only the metal changes.',
      'Compare nickel and palladium with the same four chloride ions.',
      'Platinum is below palladium, as iridium is below rhodium.'
    ],
    check: judgeCard({ right: 'flat', wrong: {
      tet: 'Palladium has the same four chloride ions and is a flat square.',
      tet8: 'Palladium has eight d electrons as well and is a flat square.'
    } }),
    reward: {
      log: 'The gap widens down a group: 3d < 4d < 5d.',
      title: 'Heavier Metals Split More',
      body: 'The 4d and 5d orbitals reach farther out and meet the ligands more strongly. So $\\ce{Pd^{2+}}$ and $\\ce{Pt^{2+}}$ are flat with nearly any ligand, and nickel only with a strong one.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-eighteen',
    title: 'Counting to Eighteen',
    briefing: {
      speaker: SPEAKER,
      body: 'Metals that hold carbon monoxide tend to stop when they have 18 electrons around them, counting their own outer s and d electrons. Each $\\ce{CO}$ brings two.',
      worked: {
        find: 'how many $\\ce{CO}$ one ruthenium atom holds beside two chlorine atoms',
        steps: [
          { tex: '\\ce{Ru}: \\hl{8}, \\quad \\ce{2Cl}: \\hl{2}', say: 'Ruthenium brings eight, and each chlorine atom one.' },
          { tex: '18 - 8 - 2 = \\hl{8}', say: 'What is still needed.' },
          { tex: '\\frac{8}{2} = \\hl{4\\ \\ce{CO}}', say: 'Two from each $\\ce{CO}$.' }
        ]
      }
    },
    prompt: 'How many $\\ce{CO}$ molecules does one iron atom hold?',
    entry: { id: 'n', label: '$\\ce{CO}$ on each iron atom', unit: '' },
    widget,
    table: typedTable(eighteenFixture('count', TYPED_AT)),
    hints: [
      'Tap chromium and nickel and check that each one adds up.',
      'Compare the electrons iron brings with the total it stops at.',
      'What is missing is made up two at a time.'
    ],
    check: judgeNumber({
      entry: 'n', want: CARBONYLS[2].co, tol: 0.001, none: 'Type how many.',
      cases: [
        [10, 'That is how many electrons are needed. Each $\\ce{CO}$ brings two.'],
        [6, 'That is chromium, which brings two fewer electrons than iron.'],
        [4, 'That is nickel, which brings two more electrons than iron.'],
        [9, 'Count the electrons iron already has.']
      ],
      other: 'Take the electrons iron has from 18, and divide by two.'
    }),
    reward: {
      log: '18-electron rule: $\\ce{Cr(CO)6}$, $\\ce{Fe(CO)5}$, $\\ce{Ni(CO)4}$.',
      title: 'Six, Five, Four',
      body: 'By the 18-electron rule, iron brings eight and five $\\ce{CO}$ bring the other ten. Eighteen electrons fill one s, three p and five d orbitals.',
      math: {
        find: 'how many $\\ce{CO}$ iron holds',
        steps: [
          { tex: '18 - \\hl{8} = 10', say: 'Electrons still needed.' },
          { tex: '\\frac{10}{\\hl{2}} = \\hl{5\\ \\ce{CO}}', say: 'Two from each.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-hafnium',
    title: 'The Twin That Weighs Double',
    choice: why.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Every load of zirconium ore holds hafnium that nobody can easily take out. Hafnium has one more shell and nearly twice the mass, yet its atoms are the same size.'
    },
    prompt: 'Why is a hafnium atom no larger than a zirconium atom?',
    widget,
    table: choiceTable(why, shrinkFixture('row', CHOICE_AT)),
    hints: [
      'Tap along the row of elements that comes just before hafnium.',
      'Compare how the proton count and the radius change together.',
      'Ask what each added electron does to the pull that the outer electrons feel.'
    ],
    check: judgeCard({ right: 'shield', none: 'Choose a reason.', wrong: {
      shell: 'Hafnium has one more shell than zirconium, and that alone would make it larger.',
      neutron: 'Neutrons carry no charge, so they do not pull on electrons.'
    } }),
    reward: {
      log: 'Lanthanide contraction: 5d metals are the size of the 4d metals above them.',
      title: 'Fourteen Small Steps',
      body: 'Across the row each proton added pulls a little harder than one 4f electron can hide, and fourteen steps cancel the extra shell. This is the lanthanide contraction, and it makes the twins hard to separate.'
    }
  }
];

export const DEBRIEF = {
  title: 'Reading the Field Settled',
  body: 'The gap depends on the ligand, on the shape and on the row of the metal. Those three say what color a complex has, whether a magnet pulls it, and often what shape it takes.'
};

const rail = order => order.map((id, i) => put(id, `rail:${i}`));

export const SOLUTIONS = [
  [dial('shades', 'l', 2), dial('shades', 'l', 3), dial('shades', 'l', 4), ...rail(ORDER)],
  [put('C')],
  [dial('corner', 'o', 3), put('between')],
  [dial('square', 'o', 1), put('x2y2')],
  [put('cl')],
  [dial('eight', 's', 2), typed('n', '2')],
  [put('flat')],
  [dial('count', 'm', 3), typed('n', '5')],
  [dial('row', 'z', 5), put('shield')]
];

export const MISSES = [
  [...rail(ORDER.slice().reverse())],
  [put('A')],
  [put('on')],
  [put('z2')],
  [],
  [typed('n', '4')],
  [put('tet')],
  [typed('n', '10')],
  [put('neutron')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { nickel: NI_TET, iron: CARBONYLS[2].co };
