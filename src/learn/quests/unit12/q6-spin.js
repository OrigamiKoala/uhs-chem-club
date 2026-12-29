/**
 * Unit 12 · Bench 6 — Magnetism (q6-spin)
 *
 * The Coil's control shed, on the lode kit. A magnetic balance beside the split d-orbital ladder and the lamp-and-prism bench. Seven
 * stages and ONE click: the belief that d electrons always spread out across all five orbitals before any pair (Hund's rule without the
 * gap). With a wide gap, pairing in the lower three costs less than crossing the gap.
 *
 *   1  two iron(II) complexes on the balance                                   -> paramagnetic vs diamagnetic
 *   2  PREDICT: with a wide gap, do six d electrons spread out or pair below?
 *   3  TEST: place six electrons on the wide-gap ladder and Test Energy        -> low spin vs high spin (pairing cost vs gap)
 *   4  which d-electron counts change unpaired count between narrow and wide   -> d⁴ to d⁷ have two arrangements; d³, d⁸ do not
 *   5  rank three water complexes by magnetic pull (commit gate before magnet) -> pull grows with unpaired electrons
 *   6  two cobalt(III) drums: read colour first, then check which is pulled    -> wide gap pairs d⁶; narrow gap leaves four unpaired
 *   7  SEALED: match the sealed drum's pull to Cu²⁺'s, then identify it        -> Fe³⁺ with a wide gap (one unpaired)
 *
 * This quest pays no XP.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  lodeTable, magnetFixture, dsplitFixture, dsplitRead, specFixture, vial, note, numCard, lodeLeadFixture, plaqueFixture
} from '../../table/kits/lode.js';
import { COMPLEXES, GAPS } from '../../engine/lodedata.js';

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\bparamagnetic\b/i, introducedAt: 1 },
  { term: /\bpairing cost\b/i, introducedAt: 3 },
  { term: /\b(low|high) spin\b/i, introducedAt: 3 }
];

export const BUILDS_ON = ['unit12/q5-colour'];

const SPEAKER = 'Vess';
const QUEST_KEY = 'unit12/q6-spin';
const GUESS = { 'g-spread': 'spreading across all five orbitals', 'g-pair': 'pairing up in the lower three' };
const widget = { type: 'table', label: 'The bench' };

export function toolNoteFor() { return null; }

const railIds = state => state.table.zones?.rail?.order || [];

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  (() => {
    const M = magnetFixture('mag', { x: 74, y: 26 }, { w: 100, h: 46 });
    return {
      id: 's1-iron',
      title: 'Two Iron(II) Complexes',
      prompt: 'Which iron(II) complex is pulled by the magnet?',
      briefing: { speaker: SPEAKER, body: 'Unpaired electrons make a substance paramagnetic, meaning a magnet pulls on it. Paired electrons cancel each other out and produce no pull.' },
      widget,
      table: lodeTable({
        pieces: [
          vial('v-fe2-aq', 'fe2-aq', { x: 26, y: 61 }, { name: '$\\ce{Fe^{2+}}$ + $\\ce{H2O}$' }),
          vial('v-fe2-cn', 'fe2-cn', { x: 54, y: 61 }, { name: '$\\ce{Fe^{2+}}$ + $\\ce{CN-}$' })
        ],
        fixtures: [M.fixture],
        zones: { slots: [M.slot, { id: 'answer', label: 'Pulled', at: { x: 98, y: 61 }, size: { w: 28, h: 16 } }] }
      }, { w: 128, h: 74 }),
      hints: [
        'Watch whether each iron(II) vial moves toward the poles on the magnet balance.',
        'Compare the pull bar for the water complex and the cyanide complex.',
        'Only complexes with unpaired electrons are pulled by a magnet.'
      ],
      check(state) {
        const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:answer');
        if (!card) return { ok: false, notYet: true, msg: 'Place a vial in the answer slot.' };
        if (card.id === 'v-fe2-aq') return { ok: true };
        if (card.props.pull == null) return { ok: false, msg: 'Test that vial on the magnet balance first.' };
        return { ok: false, msg: 'The cyanide vial showed no magnetic pull.' };
      },
      reward: {
        log: 'The water complex is paramagnetic.',
        title: 'The Ligand Decides',
        body: 'The water complex is paramagnetic and pulled by the magnet, while the cyanide complex is not. Both contain $\\ce{Fe^{2+}}$ with six $d$ electrons, so the ligand determines the magnetism.',
        model: { type: 'lodestone-scene', scene: 'spins-align' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'Spread or Pair',
    choice: { slot: 'guess', options: ['g-spread', 'g-pair'] },
    predict: true,
    prompt: 'Predict: With a wide energy gap, do six d electrons spread across all five orbitals or pair in the lower three?',
    widget,
    table: lodeTable({
      layout: 'as-drawn',
      pieces: [
        note('g-spread', 'Spread out: one per orbital before any pair', { x: 34, y: 52 }),
        note('g-pair', 'Pair up in the lower three orbitals', { x: 102, y: 52 })
      ],
      fixtures: [lodeLeadFixture('lead', { x: 68, y: 23 }, { scene: 'd6-split', w: 126, h: 42, title: 'Six electrons, wide gap' })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 68, y: 66 }, size: { w: 44, h: 10 } }] }
    }, { w: 136, h: 78 }),
    hints: [
      'The clip shows the five d orbitals split by a wide gap, and six electrons to place.',
      'Spreading out avoids pairing, but forces electrons up into the higher-energy level.',
      'Compare the energy cost of pairing two electrons with the energy cost of crossing the gap.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      remember(QUEST_KEY, card.id);
      return { ok: true };
    },
    reward: { log: 'Prediction recorded.', title: 'Prediction Recorded', body: 'Your prediction is saved. Now test how six d electrons arrange themselves across a wide gap.' }
  },

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const D = dsplitFixture('ds', { x: 62, y: 36 }, { mode: 'build', gap: GAPS.wide, pair: true, count: 6, w: 116, h: 64, title: 'Six d electrons, wide gap' });
    const guess = () => GUESS[recall(QUEST_KEY)];
    return {
      id: 's3-test',
      title: 'Pairing Against the Gap',
      get prompt() { const g = guess(); return `Where do six d electrons sit at the lowest energy across this wide gap${g ? ` (you predicted ${g})` : ''}?`; },
      briefing: { speaker: SPEAKER, body: 'Putting two electrons in the same orbital requires energy (the pairing cost, shown by the purple bar). Jumping across the gap also requires energy.' },
      widget,
      table: lodeTable({ fixtures: [D.fixture] }, { w: 124, h: 72 }),
      hints: [
        'Look at the gap and the purple pairing-cost bar beside it.',
        'Compare the two heights: which costs less, pairing below or crossing the gap?',
        'Each electron takes the cheaper place, so pairing wins while it costs less than the gap.'
      ],
      check(state) {
        const r = dsplitRead(state.table, 'ds');
        if (r.n !== 6) return { ok: false, notYet: true, msg: `Place 6 electrons in total (${r.n} placed so far).` };
        if (r.occ.slice(0, 3).every(x => x === 2) && r.occ.slice(3).every(x => x === 0)) return { ok: true };
        return { ok: false, msg: 'Two electrons are above the gap, which costs more energy than pairing them in the lower orbitals.' };
      },
      reward: {
        log: 'With a wide gap, all six pair in the lower three.',
        title: 'Low Spin and High Spin',
        get body() {
          const g = guess();
          const right = recall(QUEST_KEY) === 'g-pair';
          return `When the gap is wider than the pairing cost, all six electrons pair in the lower three orbitals (low spin)${g ? (right ? ', matching your prediction' : `, not ${g}`) : ''}. A narrow gap lets them spread across all five (high spin).`;
        },
        math: {
          find: 'where the fourth electron goes (and the fifth and sixth after it)',
          key: [['P', 'the pairing cost, $210\\text{ kJ/mol}$'], ['\\Delta', 'the gap, $300\\text{ kJ/mol}$']],
          steps: [
            { tex: '\\text{pair below: } P = 210\\text{ kJ/mol}', say: 'Three electrons fill the three lower orbitals one each. The fourth can share one of them and pay the pairing cost.' },
            { tex: '\\text{cross the gap: } \\hl{\\Delta = 300\\text{ kJ/mol}}', say: 'Or it can go up into an empty upper orbital and pay the gap.' },
            { tex: '210 \\hl{<} 300', say: 'Pairing costs less, so the fourth electron pairs below.' },
            { tex: '\\text{6 electrons} \\to \\hl{3 \\text{ pairs below}}', say: 'The fifth and sixth face the same choice and pair too, leaving no electron unpaired.' }
          ]
        }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const D = dsplitFixture('ds', { x: 65, y: 27 }, { mode: 'fill', countDial: [3, 4, 5, 6, 7, 8], gapDial: true, w: 122, h: 46, title: 'Fill Lowest' });
    const ids = ['d3', 'd5', 'd8'];
    const CHANGES = new Set(['d5']);
    return {
      id: 's4-counts',
      title: 'Which Counts Change',
      briefing: { speaker: SPEAKER, body: 'Each new electron either pairs below the gap or crosses it, whichever costs less energy. The bench fills any number of d electrons across a narrow or a wide gap.' },
      prompt: 'For which d-electron counts does gap width change the number of unpaired electrons?',
      widget,
      table: lodeTable({
        pieces: [
          numCard('c-d3', '$d^3$', { x: 11, y: 65 }, 3),
          numCard('c-d5', '$d^5$', { x: 27, y: 65 }, 5),
          numCard('c-d8', '$d^8$', { x: 43, y: 65 }, 8)
        ],
        fixtures: [D.fixture],
        zones: {
          trays: [
            { id: 'changes', label: 'Unpaired count changes', at: { x: 74, y: 65 }, size: { w: 32, h: 14 }, cell: 11, cellH: 13 },
            { id: 'same', label: 'Stays the same', at: { x: 110, y: 65 }, size: { w: 32, h: 14 }, cell: 11, cellH: 13 }
          ]
        }
      }, { w: 130, h: 76 }),
      hints: [
        'Fill each count on the ladder with the narrow gap, then with the wide gap.',
        'Count the single arrows each time and compare the two counts.',
        'A count changes only when the wide gap makes some electrons pair that spread out at the narrow gap.'
      ],
      check(state) {
        const t = state.table;
        const off = ids.filter(id => !['tray:changes', 'tray:same'].includes(t.pieces[`c-${id}`].zone));
        if (off.length) return { ok: false, notYet: true, msg: `${off.length} card${off.length > 1 ? 's still need' : ' still needs'} to be placed in a tray.` };
        const wrong = ids.find(id => (t.pieces[`c-${id}`].zone === 'tray:changes') !== CHANGES.has(id));
        if (!wrong) return { ok: true };
        const sym = { d3: '$d^3$', d5: '$d^5$', d8: '$d^8$' }[wrong];
        return { ok: false, msg: `Fill ${sym} on the ladder with both the narrow and the wide gap to see whether its unpaired electron count changes.` };
      },
      reward: {
        log: 'Only $d^5$ changes here ($d^4$ to $d^7$ have two arrangements).',
        title: 'Four to Seven',
        body: 'Only $d^5$ changes here (from five unpaired down to one). Both $d^3$ and $d^8$ keep the same unpaired count either way; only $d^4$ through $d^7$ have both high-spin and low-spin forms.',
        model: { type: 'lodestone-scene', scene: 'd5-gaps' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  (() => {
    const M = magnetFixture('mag', { x: 106, y: 27 }, { w: 54, h: 46 });
    const D = dsplitFixture('ds', { x: 33, y: 27 }, { mode: 'fill', fromSlot: M.slot.id, gap: GAPS.narrow, w: 58, h: 46, title: 'Ion on the balance (narrow gap)' });
    return {
      id: 's5-rank',
      title: 'Ranking the Pull',
      briefing: { speaker: SPEAKER, body: 'The magnet balance measures each vial\'s pull. The ladder fills the d electrons of the ion on the balance, so you can see how many are unpaired.' },
      prompt: 'Order these three complexes from weakest to strongest magnetic pull.',
      widget,
      table: lodeTable({
        pieces: [
          vial('v-mn-aq', 'mn-aq', { x: 34, y: 65 }, { name: '$\\ce{Mn^{2+}}$' }),
          vial('v-cr-aq', 'cr-aq', { x: 68, y: 65 }, { name: '$\\ce{Cr^{3+}}$' }),
          vial('v-ni-aq', 'ni-aq', { x: 102, y: 65 }, { name: '$\\ce{Ni^{2+}}$' })
        ],
        fixtures: [D.fixture, M.fixture],
        zones: {
          slots: [M.slot],
          rail: { at: { x: 68, y: 65 }, size: { w: 108, h: 14 }, slots: 3, first: 'Weakest pull', last: 'Strongest pull', items: ['v-mn-aq', 'v-cr-aq', 'v-ni-aq'], start: ['v-mn-aq', 'v-cr-aq', 'v-ni-aq'] }
        }
      }, { w: 136, h: 78 }),
      hints: [
        'Put each vial on the magnet balance and press "Switch On".',
        'Compare the three pulls, and the single arrows on the ladder for each.',
        'More unpaired electrons give a stronger pull.'
      ],
      check(state) {
        const order = railIds(state);
        if (order.length < 3) return { ok: false, notYet: true, msg: 'Place all three vials on the rail.' };
        if (order[0] === 'v-ni-aq' && order[1] === 'v-cr-aq' && order[2] === 'v-mn-aq') return { ok: true };
        // Name only pulls the student has measured: the first pair out of order, by the pulls on the vials.
        const P = order.map(id => state.table.pieces[id]);
        const k = COMPLEXES[P[0].props.cx].unpaired > COMPLEXES[P[1].props.cx].unpaired ? 0 : 1;
        const [L, R] = [P[k], P[k + 1]];
        const ion = v => { const c = COMPLEXES[v.props.cx]; return `$\\ce{${c.metal}^{${c.q}+}}$`; };
        if (L.props.pull == null || R.props.pull == null) return { ok: false, msg: 'Measure each vial on the magnet balance, then compare the pulls.' };
        return { ok: false, msg: `${ion(L)} pulled harder than ${ion(R)} on the balance, so it belongs further right.` };
      },
      reward: {
        log: '$\\ce{Ni^{2+}}$ (2) $<$ $\\ce{Cr^{3+}}$ (3) $<$ $\\ce{Mn^{2+}}$ (5).',
        title: 'More Unpaired, Stronger Pull',
        body: '$\\ce{Ni^{2+}}$ has 2 unpaired electrons, $\\ce{Cr^{3+}}$ has 3, and $\\ce{Mn^{2+}}$ has 5. Magnetic pull grows stronger as the number of unpaired electrons increases.',
        model: { type: 'lodestone-scene', scene: 'spins-align' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 6 */
  (() => {
    const S = specFixture('spec', { x: 74, y: 26 }, { w: 102, h: 46 });
    return {
      id: 's6-cobalt',
      title: 'Cobalt Again',
      briefing: { speaker: SPEAKER, body: 'Both complexes hold $\\ce{Co^{3+}}$, with six $d$ electrons. There is no magnet on this bench: the light each one absorbs has to tell you.' },
      prompt: 'Judging only by the light each one absorbs, which cobalt(III) complex will a magnet pull?',
      widget,
      table: lodeTable({
        pieces: [
          vial('v-co-nh3', 'co-nh3', { x: 14, y: 62 }, { name: '$\\ce{[Co(NH3)6]^{3+}}$' }),
          vial('v-co-f', 'co-f', { x: 30, y: 62 }, { name: '$\\ce{[CoF6]^{3-}}$' })
        ],
        fixtures: [S.fixture, plaqueFixture('e', 'Photon energy', { x: 68, y: 62 }, ['violet: the most · blue, green, yellow', 'orange, red: the least'], { w: 54 })],
        zones: { slots: [S.slot, { id: 'answer', label: 'Pulled', at: { x: 112, y: 62 }, size: { w: 24, h: 16 } }] }
      }, { w: 128, h: 76 }),
      hints: [
        'Put each vial in the sample slot and find its dark band.',
        'Which one absorbs the higher-energy color, so has the wider gap?',
        'A wide gap pairs all six electrons, so nothing is left to pull.'
      ],
      check(state) {
        const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:answer');
        if (!card) return { ok: false, notYet: true, msg: 'Place a vial in the slot.' };
        if (card.id === 'v-co-f') return { ok: true };
        return { ok: false, msg: 'Compare the two dark bands: which complex has the wider gap, and what does a wide gap do to six $d$ electrons?' };
      },
      reward: {
        log: 'The fluoride complex is pulled by the magnet.',
        title: 'Color Meets Magnetism',
        body: 'Ammonia\'s complex absorbs higher-energy light, so its gap is wide and all six $d$ electrons pair: no pull. Fluoride\'s narrow gap leaves four unpaired, so a magnet pulls it.',
        model: { type: 'lodestone-scene', scene: 'two-gaps' }
      }
    };
  })(),

  /* ---------------------------------------------------------------- 7 */
  (() => {
    const M = magnetFixture('mag', { x: 46, y: 27 }, { w: 52, h: 48 });
    const D = dsplitFixture('ds', { x: 105, y: 27 }, { mode: 'fill', countDial: [5, 6], gapDial: true, w: 62, h: 48, title: 'Test arrangements' });
    return {
      id: 's7-sealed',
      title: 'The Sealed Sample',
      choice: { slot: 'answer', options: ['c-fe2-n', 'c-fe2-w', 'c-fe3-n', 'c-fe3-w'] },
      briefing: { speaker: SPEAKER, body: '$\\ce{Cu^{2+}}$ has 9 $d$ electrons and 1 unpaired. Compare the sealed sample\'s pull with $\\ce{Cu^{2+}}$, then use the ladder to identify the iron ion and gap.' },
      prompt: 'Which iron complex is inside the sealed sample?',
      widget,
      table: lodeTable({
        pieces: [
          vial('v-cu', 'cu-aq', { x: 12, y: 61 }, { name: '$\\ce{Cu^{2+}}$' }),
          vial('v-sealed', 'fe3-cn', { x: 26, y: 61 }, { name: 'Sealed', sealedTint: true }),
          numCard('c-fe2-n', '$\\ce{Fe^{2+}}$ (6 $d$ electrons), narrow gap', { x: 50, y: 61 }, 1),
          numCard('c-fe2-w', '$\\ce{Fe^{2+}}$ (6 $d$ electrons), wide gap', { x: 74, y: 61 }, 2),
          numCard('c-fe3-n', '$\\ce{Fe^{3+}}$ (5 $d$ electrons), narrow gap', { x: 98, y: 61 }, 3),
          numCard('c-fe3-w', '$\\ce{Fe^{3+}}$ (5 $d$ electrons), wide gap', { x: 122, y: 61 }, 4)
        ],
        fixtures: [M.fixture, D.fixture],
        zones: { slots: [M.slot, { id: 'answer', label: 'Sealed sample', at: { x: 86, y: 74 }, size: { w: 26, h: 12 } }] }
      }, { w: 138, h: 86 }),
      hints: [
        'Compare the sealed sample\'s pull with $\\ce{Cu^{2+}}$\'s pull on the magnet balance.',
        'Use that pull to find how many unpaired electrons the sealed sample holds.',
        'Fill 5 and 6 electrons with each gap and find the one that leaves a single unpaired electron.'
      ],
      check(state) {
        const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:answer');
        if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
        if (card.id === 'c-fe3-w') return { ok: true };
        return { ok: false, msg: 'Check on the ladder how many unpaired electrons that iron ion and gap width leave, and compare with the sealed sample\'s pull.' };
      },
      reward: {
        log: '$\\ce{Fe^{3+}}$ with a wide gap.',
        title: 'One Unpaired Electron',
        body: 'The sample holds $\\ce{Fe^{3+}}$ with a wide gap. Four of its five $d$ electrons pair in the lower level, leaving one unpaired electron and the same pull as $\\ce{Cu^{2+}}$.',
        math: {
          find: 'how many $d$ electrons $\\ce{Fe^{3+}}$ has',
          steps: [
            { tex: '\\ce{Fe}: 26 \\text{ electrons} = [\\ce{Ar}]\\,4s^2\\,3d^6', say: 'Iron has 26 electrons: argon\'s 18, then two in $4s$ and six in $3d$.' },
            { tex: '\\ce{Fe^{3+}}: 26 - 3 = \\hl{23} \\text{ electrons}', say: 'A charge of $+3$ means three electrons are gone.' },
            { tex: '4s^2\\,3d^6 \\to \\hl{4s^0}\\,3d^6', say: 'The two $4s$ electrons leave first.' },
            { tex: '3d^6 \\to \\hl{3d^5}', say: 'The third comes from $3d$, leaving five $d$ electrons.' },
            { tex: '\\text{wide gap: } 2 \\text{ pairs} + \\hl{1 \\text{ unpaired}}', say: 'Across a wide gap the five pair in the lower three orbitals as far as they can, leaving one single.' }
          ]
        }
      }
    };
  })()
];


export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [{ heading: 'What You Found', body: 'Unpaired electrons make a complex paramagnetic. When the ligand\'s energy gap is wider than the pairing cost, electrons pair in the lower level first (low spin); when the gap is narrower, they spread across all five orbitals (high spin).' }]
};

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });

export const SOLUTIONS = [
  [put('v-fe2-aq', 'slot:mag.holder'), { run: 'mag' }, put('v-fe2-aq', 'slot:answer')],
  [put('g-pair', 'slot:guess')],
  [dial('ds', 'b0', 2), dial('ds', 'b1', 2), dial('ds', 'b2', 2), { run: 'ds' }],
  [put('c-d3', 'tray:same'), put('c-d5', 'tray:changes'), put('c-d8', 'tray:same')],
  [put('v-ni-aq', 'rail:0'), put('v-cr-aq', 'rail:1'), put('v-mn-aq', 'rail:2'), put('v-ni-aq', 'slot:mag.holder'), { run: 'mag' }, put('v-ni-aq', 'rail:0')],
  [put('v-co-nh3', 'slot:spec.holder'), put('v-co-f', 'slot:spec.holder'), put('v-co-f', 'slot:answer')],
  [put('v-sealed', 'slot:mag.holder'), { run: 'mag' }, put('c-fe3-w', 'slot:answer')]
];

export const MISSES = [
  [put('v-fe2-cn', 'slot:answer')],
  [],
  [dial('ds', 'b0', 2), dial('ds', 'b1', 1), dial('ds', 'b2', 1), dial('ds', 'b3', 1), dial('ds', 'b4', 1)],
  [put('c-d3', 'tray:same'), put('c-d5', 'tray:changes'), put('c-d8', 'tray:changes')],
  [put('v-cr-aq', 'rail:0'), put('v-ni-aq', 'rail:1'), put('v-mn-aq', 'rail:2')],
  [put('v-co-nh3', 'slot:answer')],
  [put('c-fe3-n', 'slot:answer')]
];

function blankState() { return {}; }
export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}
