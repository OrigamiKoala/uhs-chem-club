/**
 * Unit 14 · Bench 4 — Which Nuclei Last (q4-stability)
 *
 * The separation hall in Cinder Halo's fourth crater, on the nuke kit. Eight stages and ONE click: the belief that a stable nucleus holds
 * as many neutrons as protons. The chart answers it: the stable squares bend above that line as nuclei grow, and the nucleus view shows
 * why (every proton repels every other, while the strong nuclear force holds only touching nucleons, so a big nucleus needs extra
 * neutrons). The rest of the bench reads the band: a nucleus off it decays toward it, by the move the chart's legend draws.
 *
 *   1  the stable squares up to calcium                               -> about equal: the band of stability
 *   2  PREDICT: lead-208, 82 protons: more, as many or fewer neutrons?
 *   3  TEST: the whole band, with both forces drawn                   -> more; the strong nuclear force
 *   4  carbon-14, above the band                                      -> beta decay
 *   5  oxygen-15, below the band                                      -> positron emission
 *   6  polonium-210, past the band's end                              -> alpha decay
 *   7  gold-197's neutron-to-proton ratio (typed)                     -> 1.49
 *   8  SEALED: 27 protons, 33 neutrons                               -> beta decay
 *
 * This quest pays no XP.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { nukeTable, nchartFixture, nnucFixture, nchoiceFixture, chosenIndex, chartMove, pickValue, chartPick, note, nmassFixture, stmt } from '../../table/kits/nuke.js';
import { choiceShape, CHOICE_BOUNDS, CHOICE_AT } from '../bench-shapes.js';
import { judgeCard } from '../bench-checks.js';
import { nameOf, stable, stepOf, DECAY } from '../../engine/nucdata.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bband of stability\b/i, introducedAt: 1 },
  { term: /\bstrong nuclear force\b/i, introducedAt: 3 },
  { term: /\bneutron-to-proton ratio\b/i, introducedAt: 7 }
];

/** Every kind of decay as a step on the chart (bench 3). */
export const BUILDS_ON = ['unit14/q3-equations'];

const SPEAKER = 'Vess';
const QUEST_KEY = 'unit14/q4-stability';
const GUESS = { 'g-same': 'the same number', 'g-more': 'more', 'g-fewer': 'fewer' };
const widget = { type: 'table', label: 'The bench' };

export function toolNoteFor() { return null; }

const ways = choiceShape(stmt, [['beta', 'Beta decay'], ['positron', 'Positron emission'], ['alpha', 'Alpha decay'], ['stable', 'It is stable']]);

const inSlot = (state, slot) => Object.values(state.table.pieces).find(p => p.zone === `slot:${slot}`) || null;

/** A stage that asks which decay brings a marked nucleus toward the band, answered on the chart's legend of moves. */
function moveStage({ id, title, prompt, briefing = null, Z, N, label, z, n, answer, hints, reward }) {
  return {
    id, title, prompt, widget,
    ...(briefing ? { briefing: { speaker: SPEAKER, body: briefing } } : {}),
    table: nukeTable({ pieces: [], fixtures: [nchartFixture('chart', { x: 59, y: 36 }, { z, n, band: true, line: true, mode: 'move', marks: [{ Z, N, label }], preview: true, w: 112, h: 68 })] }, { w: 118, h: 72 }),
    hints,
    check(state) {
      const mv = chartMove(state.table, 'chart');
      if (!mv) return { ok: false, notYet: true, msg: 'Tap one of the moves on the chart.' };
      if (mv === answer) return { ok: true };
      const s = stepOf(mv); const to = { Z: Z + s.dZ, N: N + s.dN };
      return { ok: false, msg: `${DECAY[mv].name[0].toUpperCase()}${DECAY[mv].name.slice(1)} lands on ${nameOf(to.Z)}-${to.Z + to.N}, which is not stable (not a filled square).` };
    },
    reward
  };
}

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-band',
    title: 'The Stable Squares',
    briefing: { speaker: SPEAKER, body: 'Filled amber squares are stable nuclei that never decay, and the dashed line marks equal protons and neutrons. Tap any column to inspect an element\'s stable isotopes.' },
    prompt: 'For elements up to calcium, how does a stable nucleus\'s neutron count compare with its proton count?',
    widget,
    table: nukeTable({
      pieces: [],
      fixtures: [
        nchartFixture('chart', { x: 40, y: 36 }, { z: [1, 20], n: [0, 28], band: true, line: true, mode: 'columns', w: 74, h: 68 }),
        nchoiceFixture('ans', 'Neutrons compared with protons', { x: 98, y: 36 }, { options: ['About equal', 'About twice as many', 'Fewer'], w: 38 })
      ]
    }, { w: 120, h: 72 }),
    hints: [
      'Look at the amber stable squares and the dashed equal-number line on the chart.',
      'Compare where the filled squares sit relative to the dashed equal-number line.',
      'Squares on the dashed line have equal neutrons and protons, while squares above it have more neutrons.'
    ],
    check(state) {
      const pick = chosenIndex(state.table, 'ans');
      if (!pick) return { ok: false, notYet: true, msg: 'Tap one of the three choices.' };
      const inspected = chartPick(state.table, 'chart');
      if (!inspected) return { ok: false, notYet: true, msg: 'Inspect at least one element column on the chart first.' };
      if (pick === 1) return { ok: true };
      if (pick === 2) return { ok: false, msg: 'Stable calcium has 20 protons and 20 neutrons, not twice as many.' };
      return { ok: false, msg: 'Every filled square up to calcium sits on or just above the dashed line.' };
    },
    reward: { log: 'Up to calcium, stable nuclei hold about as many neutrons as protons.', title: 'Band of Stability', model: { type: 'cinderhalo-scene', scene: 'pairs-light' }, body: 'About equal: the filled squares sit on or just above the line. Together, all stable nuclei form the band of stability.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'The Heavy End',
    choice: { slot: 'guess', options: ['g-same', 'g-more', 'g-fewer'] },
    predict: true,
    prompt: 'Predict: With 82 protons, do you expect stable lead to have more, fewer, or the same number of neutrons?',
    widget,
    table: nukeTable({
      layout: 'as-drawn',
      pieces: [
        note('g-same', 'Same as protons', { x: 16, y: 56 }),
        note('g-more', 'More than protons', { x: 42, y: 56 }),
        note('g-fewer', 'Fewer than protons', { x: 68, y: 56 })
      ],
      fixtures: [nchartFixture('chart', { x: 54, y: 33 }, { z: [1, 20], n: [0, 28], band: true, line: true, mode: 'pick', reading: false, w: 102, h: 62 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 94, y: 56 }, size: { w: 24, h: 11 } }] }
    }, { w: 108, h: 66 }),
    hints: [
      'There is no wrong prediction, so choose what you expect for lead\'s 82 protons.',
      'Compare lead\'s size (82 protons) with the light elements up to calcium you just saw.',
      'Decide whether you expect the equal-number pattern to continue or bend for heavier nuclei.'
    ],
    check(state) {
      if (!inSlot(state, 'guess')) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = inSlot(state, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: { log: 'Prediction recorded.', title: 'Prediction Recorded', body: 'Check the full band of stability on the next bench to test your prediction.' }
  },

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const guess = () => GUESS[recall(QUEST_KEY)];
    return {
      id: 's3-heavy',
      title: 'Repulsion and the Strong Force',
      briefing: { speaker: SPEAKER, body: 'Every proton repels every other proton in the nucleus. The strong nuclear force pulls touching protons and neutrons together.' },
      get prompt() { const g = guess(); return `Do stable heavy nuclei have more neutrons than protons, the same number, or fewer?${g ? ` You predicted ${g}.` : ''}`; },
      widget,
      table: nukeTable({
        pieces: [],
        fixtures: [
          nchartFixture('chart', { x: 40, y: 37 }, { z: [1, 83], n: [0, 127], band: true, line: true, mode: 'columns', w: 74, h: 70 }),
          nnucFixture('nuc', { x: 100, y: 21 }, { follow: 'chart', w: 42, h: 38, title: 'Repulsion and strong force' }),
          nchoiceFixture('ans', 'Stable heavy nuclei hold', { x: 100, y: 57 }, { options: ['More neutrons', 'The same number', 'Fewer neutrons'], w: 42 })
        ]
      }, { w: 124, h: 74 }),
      hints: [
        'Look at where the amber band sits for heavy elements and watch the repulsion and strong force bars.',
        'Notice where the amber band bends relative to the dashed line for heavy elements.',
        'Neutrons add strong-force attraction without adding electrical repulsion, so ask what heavy nuclei need more of.'
      ],
      check(state) {
        const pick = chosenIndex(state.table, 'ans');
        if (!pick) return { ok: false, notYet: true, msg: 'Tap one of the three choices.' };
        if (!chartPick(state.table, 'chart')) return { ok: false, notYet: true, msg: 'Inspect at least one element column on the chart first.' };
        if (pick === 1) return { ok: true };
        return { ok: false, msg: 'Stable lead nuclei hold 122 to 126 neutrons alongside their 82 protons.' };
      },
      get reward() {
        const g = guess();
        return {
          log: 'Heavy stable nuclei hold more neutrons than protons.',
          title: 'Strong Nuclear Force',
          model: { type: 'cinderhalo-scene', scene: 'repel-hold' },
          body: `More neutrons.${g ? ` You predicted ${g}.` : ''} The band bends upward because extra neutrons add strong nuclear force attraction without adding proton repulsion.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  moveStage({
    id: 's4-above',
    title: 'Too Many Neutrons',
    briefing: 'Each decay moves a nucleus on the chart: alpha removes 2 protons and 2 neutrons, beta turns a neutron into a proton, and positron emission turns a proton into a neutron. Unstable nuclei decay toward the filled amber squares.',
    prompt: 'Which decay moves carbon-14 from above the band of stability onto the band?',
    Z: 6, N: 8, label: 'Carbon-14', z: [2, 11], n: [3, 11], answer: 'beta',
    hints: [
      'Look at where carbon-14 sits relative to the filled amber squares.',
      'Compare carbon-14\'s neutron count with the stable carbon isotopes in its column.',
      'Pick the decay whose arrow lands on a filled amber square.'
    ],
    reward: { log: 'Carbon-14 decays by beta decay onto nitrogen-14.', title: 'Above the Band', model: { type: 'cinderhalo-scene', scene: 'move-beta' }, body: 'Beta decay: a neutron turns into a proton, moving carbon-14 onto stable nitrogen-14.' }
  }),

  /* ---------------------------------------------------------------- 5 */
  moveStage({
    id: 's5-below',
    title: 'Too Few Neutrons',
    prompt: 'Which decay moves oxygen-15 from below the band of stability onto the band?',
    Z: 8, N: 7, label: 'Oxygen-15', z: [2, 11], n: [3, 11], answer: 'positron',
    hints: [
      'Look at where oxygen-15 sits relative to the filled amber squares.',
      'Compare oxygen-15\'s neutron count with the stable oxygen isotopes in its column.',
      'Pick the decay whose arrow lands on a filled amber square.'
    ],
    reward: { log: 'Oxygen-15 decays by positron emission onto nitrogen-15.', title: 'Below the Band', model: { type: 'cinderhalo-scene', scene: 'move-positron' }, body: 'Positron emission: a proton turns into a neutron, moving oxygen-15 onto stable nitrogen-15.' }
  }),

  /* ---------------------------------------------------------------- 6 */
  moveStage({
    id: 's6-past',
    title: 'Past Lead',
    briefing: 'No nucleus with more than 83 protons is stable. Nuclei past the dashed line must lose protons to reach the band.',
    prompt: 'With 84 protons past the end of the band, which decay brings polonium-210 onto the band?',
    Z: 84, N: 126, label: 'Polonium-210', z: [78, 88], n: [120, 130], answer: 'alpha',
    hints: [
      'Look at polonium-210 past the 83-proton line relative to the filled amber squares.',
      'Compare how many protons each decay removes.',
      'Pick the decay whose arrow lands on a filled amber square.'
    ],
    reward: { log: 'Polonium-210 decays by alpha decay onto lead-206.', title: 'Past the End', model: { type: 'cinderhalo-scene', scene: 'move-alpha' }, body: 'Alpha decay: it removes 2 protons and 2 neutrons at once, landing on stable lead-206.' }
  }),

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-ratio',
    title: 'The Ratio',
    briefing: {
      speaker: SPEAKER,
      body: 'A nucleus\'s neutron-to-proton ratio is its number of neutrons divided by its number of protons.',
      worked: {
        find: 'the neutron-to-proton ratio of iron-56',
        key: [['A', 'mass number: protons + neutrons'], ['Z', 'protons'], ['N', 'neutrons']],
        steps: [
          { tex: 'N = A - Z', say: 'The mass number counts protons and neutrons together, so take away the protons to leave the neutrons.' },
          { tex: 'N = \\hl{56} - \\hl{26} = \\hl{30}', say: 'Iron-56 has mass number 56 and 26 protons.' },
          { tex: '\\frac{N}{Z} = \\frac{\\hl{30}}{\\hl{26}}', say: 'The ratio puts neutrons on top and protons on the bottom.' },
          { tex: '\\frac{N}{Z} \\approx \\hl{1.15}', say: 'Divide: 1.15 neutrons for every proton.' }
        ]
      }
    },
    prompt: 'What is the neutron-to-proton ratio of stable gold-197?',
    widget,
    entry: { id: 'ratio', label: 'Neutrons per proton', unit: '' },
    table: nukeTable({ pieces: [], fixtures: [nchartFixture('chart', { x: 59, y: 36 }, { z: [70, 83], n: [112, 124], band: true, line: false, mode: 'pick', marks: [{ Z: 79, N: 118, label: 'Gold-197' }], w: 112, h: 68 })] }, { w: 118, h: 72 }),
    hints: [
      'Look at gold-197\'s proton and neutron counts on the chart.',
      'Set up a division comparing the neutrons to the protons.',
      'Divide neutrons by protons, not protons by neutrons.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ratio');
      if (v == null) return { ok: false, notYet: true, msg: 'Type the ratio in the box.' };
      if (!chartPick(state.table, 'chart')) return { ok: false, notYet: true, msg: 'Inspect the gold-197 square on the chart first.' };
      if (v >= 1.48 && v <= 1.5 + 1e-9) return { ok: true };
      if (Math.abs(v - 2.49) < 0.02) return { ok: false, msg: 'That is $\\frac{197}{79}$, which uses the mass number (protons plus neutrons) instead of neutrons alone.' };
      if (Math.abs(v - 0.67) < 0.02) return { ok: false, msg: 'That is $\\frac{79}{118}$, protons per neutron instead of neutrons per proton.' };
      if (Math.abs(v - 1) < 0.01) return { ok: false, msg: 'Gold-197 has more neutrons than protons, so its ratio is greater than 1.' };
      if (v > 50) return { ok: false, msg: `${v} is the number of neutrons, not the ratio.` };
      return { ok: false, msg: `A ratio of ${v} with 79 protons would mean ${Math.round(v * 79)} neutrons.` };
    },
    reward: { log: 'Gold-197: 118 neutrons for 79 protons, 1.49.', title: 'Neutron-to-Proton Ratio', body: '$1.49$ ($\\frac{118\\text{ neutrons}}{79\\text{ protons}}$). Heavy stable nuclei hold roughly one and a half neutrons for every proton.',
      math: {
        find: 'the neutron-to-proton ratio of gold-197',
        key: [['A', 'mass number: protons + neutrons'], ['Z', 'protons'], ['N', 'neutrons']],
        steps: [
          { tex: 'N = A - Z', say: 'Neutrons are the mass number less the protons, as for iron.' },
          { tex: 'N = \\hl{197} - \\hl{79} = \\hl{118}', say: 'Gold-197 has mass number 197 and 79 protons.' },
          { tex: '\\frac{N}{Z} = \\frac{\\hl{118}}{\\hl{79}}', say: 'The ratio puts neutrons on top and protons on the bottom.' },
          { tex: '\\frac{N}{Z} \\approx \\hl{1.49}', say: 'Divide: 1.49 neutrons for every proton.' }
        ]
      } }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-offchart',
    title: 'Not on the Chart',
    choice: ways.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'An element\'s average atomic mass sits near the mass numbers of its stable nuclei, so it marks where the band is.'
    },
    prompt: 'How will antimony-133 decay?',
    widget,
    table: nukeTable({ pieces: ways.pieces, zones: ways.zones, fixtures: [nmassFixture('odd', CHOICE_AT)] }, { w: CHOICE_BOUNDS.w, h: CHOICE_BOUNDS.h, recorder: CHOICE_BOUNDS.recorder }),
    hints: [
      'Read the mass number and the average atomic mass of each nucleus.',
      'Compare cobalt-55 with strontium-90: which is heavier than its element\'s average, and how does it decay?',
      'A nucleus far heavier than its element\'s average has too many neutrons for its protons.'
    ],
    check: judgeCard({
      right: 'beta', none: 'Choose a kind of decay.',
      wrong: {
        positron: 'Positron emission turns a proton into a neutron. This nucleus already has more neutrons than stable antimony.',
        alpha: 'Alpha decay is for nuclei past 83 protons. Antimony has 51.',
        stable: 'Its mass number is 11 above the average for antimony, so it lies well off the band.'
      }
    }),
    reward: {
      log: 'Mass number above the average: beta decay.',
      title: 'Reading a Strange Nucleus',
      body: 'Its mass number, 133, is far above antimony\'s average of 121.76, so it has too many neutrons and undergoes beta decay. A mass number below the average points to positron emission.',
      math: {
        find: 'how antimony-133 decays',
        steps: [
          { tex: '133 - 51 = \\hl{82}\\text{ neutrons}', say: 'Mass number minus protons.' },
          { tex: '\\frac{82}{51} = \\hl{1.61}', say: 'Neutrons for each proton in this nucleus.' },
          { tex: '\\frac{121.76 - 51}{51} = \\hl{1.39}', say: 'The same ratio at the average mass of antimony, where the stable nuclei are.' },
          { tex: '\\ce{^{133}_{51}Sb -> }\\hl{\\ce{^{133}_{52}Te}}\\ce{ + ^{0}_{-1}e}', say: 'Beta decay turns a neutron into a proton, which lowers the ratio.' }
        ]
      }
    }
  }
];


export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [{ heading: 'What You Found', body: 'Stable nuclei form a band that curves toward more neutrons for heavier elements. Unstable nuclei decay toward the band: beta from above, positron emission from below, and alpha past 83 protons.' }]
};

/** Slips a student makes on stage 7 (typed), each refused with a reason. */
export const SLIPS = { 7: [2.49, 0.67, 1, 118, 1.15, 2] };

/* ---- scripts of the player's own actions ---- */
const put = (piece, to) => ({ place: { piece, to } });
const choose = n => ({ setDial: { fixture: 'ans', dial: 'value', value: n } });
const col = Z => ({ setDial: { fixture: 'chart', dial: 'pick', value: Z } });
const move = m => ({ setDial: { fixture: 'chart', dial: 'move', value: ['alpha', 'beta', 'positron'].indexOf(m) + 1 } });
const typed = (entry, value) => ({ type: { entry, value: String(value) } });
const tap = (stage, Z, N) => ({ setDial: { fixture: 'chart', dial: 'pick', value: pickValue(STAGES[stage].table.fixtures.find(f => f.id === 'chart'), Z, N) } });

export const SOLUTIONS = [
  [col(20), choose(1)],
  [put('g-same', 'slot:guess')],
  [col(8), col(82), choose(1)],
  [move('positron'), move('beta')],
  [move('positron')],
  [move('alpha')],
  [tap(6, 79, 118), typed('ratio', 1.49)],
  [{ setDial: { fixture: 'odd', dial: 'n', value: 3 } }, put('beta', 'slot:ans')]
];

export const MISSES = [
  [col(20), choose(2)],
  [],
  [col(82), choose(2)],
  [move('positron')],
  [move('beta')],
  [move('beta')],
  [tap(6, 79, 118), typed('ratio', 2.49)],
  [{ setDial: { fixture: 'odd', dial: 'n', value: 3 } }, put('positron', 'slot:ans')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export { chartPick, stable };
