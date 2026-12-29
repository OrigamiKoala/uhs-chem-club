/**
 * Unit 12 · Bench 4 — Shapes and Isomers (q4-shapes)
 *
 * The drum-filling gantry, on the lode kit. Complexes drawn in three dimensions and turned by a dial; a key that tries every turn and flip
 * of one model to lay it on another. Six stages and ONE click: the belief that every placement of the same parts is a different molecule
 * (six ways to choose two places of four), or that every placement is the same molecule turned. Turn to Fit shows there are exactly two.
 *
 *   1  six ligands released from a flat ring settle apart                    -> octahedron
 *   2  four ligands round Zn²⁺ and round Pt²⁺: which is flat?                -> tetrahedron, square planar
 *   3  PREDICT: how many arrangements of two NH₃ and two Cl− round a square?
 *   4  TEST: build them on three frames and turn one onto another            -> isomers; cis and trans
 *   5  four NH₃ and two Cl− round an octahedron                              -> again two, cis and trans
 *   6  SEALED: four models turned every way: which are trans?
 *
 * This quest pays no XP.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { lodeTable, cplxFixture, cplxRead, matchFixture, matchRead, lchoiceFixture, chosen, pickOf, note, lodeLeadFixture } from '../../table/kits/lode.js';
import { cisTrans, distinctCount } from '../../engine/lodedata.js';

export const meta = { stageCount: 6 };

export const VOCABULARY = [
  { term: /\boctahed(ron|ral)\b/i, introducedAt: 1 },
  { term: /\bsquare planar\b/i, introducedAt: 2 },
  { term: /\btetrahed(ron|ral)\b/i, introducedAt: 2 },
  { term: /\bisomers?\b/i, introducedAt: 4 },
  { term: /\b(cis|trans)\b/i, introducedAt: 4 }
];

export const BUILDS_ON = ['unit12/q3-complex', 'unit03/q6-shape'];

const SPEAKER = 'Vess';
const QUEST_KEY = 'unit12/q4-shapes';
const GUESS = { 'g-1': 'one', 'g-2': 'two', 'g-6': 'six' };
const widget = { type: 'table', label: 'The bench' };

export function toolNoteFor() { return null; }

const frame = (id, x, geom, metal, q) => cplxFixture(id, { x, y: 24 }, { metal, q, geom, mode: 'cycle', palette: ['nh3', 'cl'], title: `Model ${id}`, w: 39, h: 40, tilt: 62 });

const NONE_YET = 'No two models have been compared yet.';

/** What the comparisons on the table have shown, in words, for a refusal. */
function matchWords(t, ids) {
  const said = ids.map(id => [id, matchRead(t, id)]).filter(([, r]) => r);
  if (!said.length) return NONE_YET;
  return said.map(([id, r]) => `${t.fixtures[id].props.b} against ${t.fixtures[id].props.a}: ${r.same ? 'the same' : 'different'}`).join('; ') + '.';
}

const SEALED = [
  { id: 'A', arr: ['cl', 'cl', 'nh3', 'nh3'], yaw: 10, tilt: 30 },
  { id: 'B', arr: ['cl', 'nh3', 'cl', 'nh3'], yaw: 62, tilt: 48 },
  { id: 'C', arr: ['nh3', 'cl', 'cl', 'nh3'], yaw: 118, tilt: 22 },
  { id: 'D', arr: ['nh3', 'cl', 'nh3', 'cl'], yaw: 160, tilt: 36 }
];

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-six',
    title: 'Six Around One',
    briefing: { speaker: SPEAKER, body: 'Ligands repel each other because of their electron clouds. Here, six ammonia ligands start in a flat ring around $\\ce{Co^{3+}}$ until you release them.' },
    prompt: 'What shape do six ligands form around a metal ion once released?',
    widget,
    table: lodeTable({
      pieces: [],
      fixtures: [
        cplxFixture('cx', { x: 61, y: 27 }, { metal: 'Co', q: 3, geom: 'oct', mode: 'ring6', turn: true, turnStart: 3, title: '$\\ce{Co^{3+}}$ and six $\\ce{NH3}$', w: 114, h: 46 }),
        lchoiceFixture('pick', 'The shape', { x: 61, y: 65 }, { list: true, w: 114, options: ['A flat hexagon', 'Four in a square, one above & below', 'Five in a ring, one on top'] })
      ]
    }, { w: 122, h: 82 }),
    hints: [
      'Press "Release", then turn the view to Edge-on.',
      'Count the ligands in the middle plane, above it, and below it.',
      'Repelling ligands move as far apart from each other as 3D space allows.'
    ],
    check(state) {
      const t = state.table;
      const c = chosen(t, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Tap the shape that matches the model.' };
      if (c === 'Four in a square, one above & below') return { ok: true };
      if (!cplxRead(t, 'cx').released) return { ok: false, msg: 'Press "Release" first to let the ligands move out of the flat ring.' };
      return { ok: false, msg: 'Drag the "Turn" dial to Edge-on and count how many ligands sit in the middle plane, above, and below.' };
    },
    reward: {
      log: 'Six ligands make an octahedron.',
      title: 'Octahedron',
      body: 'Four ligands form a square around the ion with one above and one below, all 90° apart. This shape is an octahedron, and it keeps six ligands further apart than a flat ring.',
      model: { type: 'complex', metal: 'Co', geom: 'oct', ligands: ['nh3', 'nh3', 'nh3', 'nh3', 'nh3', 'nh3'], caption: '$\\ce{[Co(NH3)6]^{3+}}$: four ligands in a square, one above, one below.' }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-four',
    title: 'Four Around One',
    prompt: 'Which complex has all four ligands in one flat plane?',
    widget,
    table: lodeTable({
      pieces: [],
      fixtures: [
        pickOf(cplxFixture('zn', { x: 34, y: 30 }, { metal: 'Zn', q: 2, geom: 'tet', mode: 'show', start: ['nh3', 'nh3', 'nh3', 'nh3'], turn: true, title: '$\\ce{Zn^{2+}}$ with four $\\ce{NH3}$', w: 60, h: 52 }), 1),
        pickOf(cplxFixture('pt', { x: 98, y: 30 }, { metal: 'Pt', q: 2, geom: 'sq', mode: 'show', start: ['nh3', 'nh3', 'nh3', 'nh3'], turn: true, title: '$\\ce{Pt^{2+}}$ with four $\\ce{NH3}$', w: 60, h: 52 }), 2),
        lchoiceFixture('pick', 'All four in one plane', { x: 66, y: 66 }, { options: ['Zn²⁺', 'Pt²⁺'], w: 68 })
      ]
    }, { w: 132, h: 76 }),
    hints: [
      'Turn both complexes to Edge-on.',
      'Compare where the four ligands sit against the ion in each: level with it, or above and below it?',
      'A completely flat shape looks like a single straight line when viewed edge-on.'
    ],
    check(state) {
      const c = chosen(state.table, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Tap the complex that is flat.' };
      if (c === 'Pt²⁺') return { ok: true };
      return { ok: false, msg: 'Viewed edge-on, two of $\\ce{Zn^{2+}}$\'s ligands project above the ion and two below it.' };
    },
    reward: {
      log: '$\\ce{Pt^{2+}}$ holds four in a square.',
      title: 'Square Planar',
      body: 'Four ligands usually spread $109.5^\\circ$ apart in a tetrahedron, like $\\ce{Zn^{2+}}$. The four around $\\ce{Pt^{2+}}$ lie flat in a square (square planar).',
      model: { type: 'complexes', items: [{ metal: 'Zn', geom: 'tet', ligands: ['nh3', 'nh3', 'nh3', 'nh3'] }, { metal: 'Pt', geom: 'sq', ligands: ['nh3', 'nh3', 'nh3', 'nh3'] }], caption: 'Left: $\\ce{[Zn(NH3)4]^{2+}}$, a tetrahedron. Right: $\\ce{[Pt(NH3)4]^{2+}}$, a flat square.' }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-predict',
    title: 'How Many Ways',
    choice: { slot: 'guess', options: ['g-1', 'g-2', 'g-6'] },
    predict: true,
    briefing: { speaker: SPEAKER, body: 'Molecules with the same atoms arranged differently are called isomers. Two models are the same isomer if rotating or flipping one makes it match the other.' },
    prompt: 'Predict: How many different ways can two $\\ce{NH3}$ and two $\\ce{Cl-}$ be arranged in a flat square around $\\ce{Pt^{2+}}$?',
    widget,
    table: lodeTable({
      layout: 'as-drawn',
      pieces: [
        note('g-1', 'One: every arrangement is just a rotated copy', { x: 34, y: 52 }),
        note('g-2', 'Two: the $\\ce{Cl-}$ ions are side by side or across from each other', { x: 102, y: 52 }),
        note('g-6', 'Six: one for every way to pick two corners', { x: 34, y: 66 })
      ],
      fixtures: [lodeLeadFixture('lead', { x: 68, y: 23 }, { scene: 'sq-turn', title: 'Rotating a square', w: 126, h: 42 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 102, y: 66 }, size: { w: 44, h: 10 } }] }
    }, { w: 136, h: 78 }),
    hints: [
      'Watch the clip rotate a square with four identical ligands.',
      'There are six ways to pick two of four corners, but rotating the square turns some into others.',
      'Ask what is actually different about how the two $\\ce{Cl-}$ ions sit relative to each other.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: { log: 'Prediction recorded.', title: 'Prediction Recorded', body: 'Your prediction is saved. Now test it by building and rotating models.' }
  },

  /* ---------------------------------------------------------------- 4 */
  (() => {
    const guess = () => GUESS[recall(QUEST_KEY)];
    return {
      id: 's4-turn',
      title: 'Turn to Fit',
      get prompt() { const g = guess(); return `How many different arrangements of two $\\ce{NH3}$ and two $\\ce{Cl-}$ exist around $\\ce{Pt^{2+}}$${g ? ` (you predicted ${g})` : ''}?`; },
      widget,
      table: lodeTable({
        pieces: [],
        fixtures: [
          frame('A', 23.5, 'sq', 'Pt', 2), frame('B', 65, 'sq', 'Pt', 2), frame('C', 106.5, 'sq', 'Pt', 2),
          matchFixture('mAB', { x: 34, y: 53 }, { a: 'A', b: 'B', geom: 'sq', need: { nh3: 2, cl: 2 }, w: 58, h: 13 }),
          matchFixture('mAC', { x: 96, y: 53 }, { a: 'A', b: 'C', geom: 'sq', need: { nh3: 2, cl: 2 }, w: 58, h: 13 }),
          lchoiceFixture('pick', 'Different arrangements', { x: 65, y: 69 }, { row: true, w: 120, options: ['1', '2', '3', '6'] })
        ]
      }, { w: 130, h: 80 }),
      hints: [
        'Build two $\\ce{NH3}$ and two $\\ce{Cl-}$ on each model, then press "Turn B to Fit A".',
        'Count only the arrangements that no turn or flip can match to another.',
        'Look at where the two $\\ce{Cl-}$ sit on each model: side by side, or across from each other.'
      ],
      check(state) {
        const t = state.table;
        const c = chosen(t, 'pick');
        if (!c) return { ok: false, notYet: true, msg: 'Tap the number of distinct arrangements you found.' };
        const w = matchWords(t, ['mAB', 'mAC']);
        if (w === NONE_YET) return { ok: false, notYet: true, msg: 'Build two models and press "Turn B to Fit A" before you answer.' };
        if (c === '2') return { ok: true };
        return { ok: false, msg: `${w} Check whether any third arrangement is truly different from the first two.` };
      },
      get reward() {
        const g = guess();
        const right = recall(QUEST_KEY) === 'g-2';
        return {
          log: 'Two isomers: cis and trans.',
          title: 'Cis and Trans',
          body: `There are two isomers${g ? (right ? ', matching your prediction' : `, not ${g}`) : ''}: the two $\\ce{Cl-}$ ions sit side by side (cis) or across from each other (trans). Any other placement rotates into one of those two.`,
          model: { type: 'complexes', items: [{ metal: 'Pt', geom: 'sq', ligands: ['cl', 'cl', 'nh3', 'nh3'] }, { metal: 'Pt', geom: 'sq', ligands: ['cl', 'nh3', 'cl', 'nh3'] }], caption: 'Left: cis, the two $\\ce{Cl-}$ side by side. Right: trans, the two across from each other.' }
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-octahedron',
    title: 'Around an Octahedron',
    prompt: 'How many different arrangements of four $\\ce{NH3}$ and two $\\ce{Cl-}$ exist around $\\ce{Co^{3+}}$?',
    widget,
    table: lodeTable({
      pieces: [],
      fixtures: [
        cplxFixture('A', { x: 34, y: 28 }, { metal: 'Co', q: 3, geom: 'oct', mode: 'cycle', palette: ['nh3', 'cl'], title: 'Model A', w: 60, h: 48, tilt: 32 }),
        cplxFixture('B', { x: 98, y: 28 }, { metal: 'Co', q: 3, geom: 'oct', mode: 'cycle', palette: ['nh3', 'cl'], title: 'Model B', w: 60, h: 48, tilt: 32 }),
        matchFixture('mAB', { x: 34, y: 63 }, { a: 'A', b: 'B', geom: 'oct', need: { nh3: 4, cl: 2 }, w: 60, h: 14 }),
        lchoiceFixture('pick', 'Different arrangements', { x: 98, y: 63 }, { row: true, w: 60, options: ['1', '2', '3', '15'] })
      ]
    }, { w: 132, h: 75 }),
    hints: [
      'Build four $\\ce{NH3}$ and two $\\ce{Cl-}$ on both models, then press "Turn B to Fit A".',
      'Move the second $\\ce{Cl-}$ on Model B to a new place and compare again.',
      'Any two spots on an octahedron are either side by side ($90^\\circ$) or directly opposite ($180^\\circ$).'
    ],
    check(state) {
      const t = state.table;
      const c = chosen(t, 'pick');
      if (!c) return { ok: false, notYet: true, msg: 'Tap the number of distinct arrangements you found.' };
      const w = matchWords(t, ['mAB']);
      if (w === NONE_YET) return { ok: false, notYet: true, msg: 'Build both models and press "Turn B to Fit A" before you answer.' };
      if (c === '2') return { ok: true };
      return { ok: false, msg: `${w} Try a placement of the two $\\ce{Cl-}$ that you have not compared yet.` };
    },
    reward: {
      log: 'Two isomers around the octahedron.',
      title: 'Octahedral Isomers',
      body: 'There are two isomers: cis ($\\ce{Cl-}$ ions $90^\\circ$ apart) and trans ($\\ce{Cl-}$ ions $180^\\circ$ apart). Every other placement rotates into one of these two.',
      model: { type: 'complexes', items: [{ metal: 'Co', geom: 'oct', ligands: ['cl', 'nh3', 'cl', 'nh3', 'nh3', 'nh3'] }, { metal: 'Co', geom: 'oct', ligands: ['cl', 'cl', 'nh3', 'nh3', 'nh3', 'nh3'] }], caption: 'Left: cis, the two $\\ce{Cl-}$ $90^\\circ$ apart. Right: trans, $180^\\circ$ apart.' }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-sealed',
    title: 'Which Are Trans',
    briefing: { speaker: SPEAKER, body: 'Two matching ligands on a square sit either side by side, called cis, or directly opposite, called trans. A model can look different from the side, so view each one from above.' },
    prompt: 'Which of these four sealed $\\ce{Pt(NH3)2Cl2}$ models are the trans isomer?',
    widget,
    table: lodeTable({
      pieces: [],
      fixtures: SEALED.map((m, i) => cplxFixture(`m${m.id}`, { x: i % 2 ? 98 : 34, y: i < 2 ? 21 : 59 }, { metal: 'Pt', q: 2, geom: 'sq', mode: 'show', start: m.arr, turn: true, turnStart: 5, mark: true, title: `Model ${m.id}`, w: 60, h: 36, yaw: m.yaw, tilt: m.tilt }))
    }, { w: 132, h: 80 }),
    hints: [
      'Turn each model to Above.',
      'Find the two $\\ce{Cl-}$ on each model: is there an $\\ce{NH3}$ between them, or are they next to each other?',
      'In the trans isomer, the two matching ligands sit directly across from each other.'
    ],
    check(state) {
      const t = state.table;
      const marked = SEALED.filter(m => Math.round(t.fixtures[`m${m.id}`].dials.mark.value) === 1);
      if (!marked.length) return { ok: false, notYet: true, msg: 'Tap the models to select them.' };
      const wrong = SEALED.find(m => (cisTrans('sq', m.arr, 'cl') === 'trans') !== marked.includes(m));
      if (!wrong) return { ok: true };
      return { ok: false, msg: `Look again at Model ${wrong.id} from above: where are its two $\\ce{Cl-}$?` };
    },
    reward: {
      log: 'B and D are trans.',
      title: 'Trans',
      body: 'Models B and D are trans: their two $\\ce{Cl-}$ ions sit across from each other no matter how you rotate them. Models A and C are cis.'
    }
  }
];


export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [{ heading: 'What You Found', body: 'Six ligands form an octahedron, and four form a tetrahedron or a flat square. When two matching ligands sit side by side the isomer is cis; when they sit across from each other it is trans.' }]
};

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const build = (id, arr) => arr.map((x, i) => dial(id, `s${i}`, x === 'cl' ? 2 : 1));

export const SOLUTIONS = [
  [{ run: 'cx' }, dial('cx', 'turn', 6), dial('pick', 'value', 2)],
  [dial('pt', 'turn', 6), dial('pick', 'value', 2)],
  [put('g-6', 'slot:guess')],
  [...build('A', ['cl', 'cl', 'nh3', 'nh3']), ...build('B', ['cl', 'nh3', 'cl', 'nh3']), ...build('C', ['nh3', 'nh3', 'cl', 'cl']), { run: 'mAB' }, { run: 'mAC' }, dial('pick', 'value', 2)],
  [...build('A', ['cl', 'cl', 'nh3', 'nh3', 'nh3', 'nh3']), ...build('B', ['cl', 'nh3', 'cl', 'nh3', 'nh3', 'nh3']), { run: 'mAB' }, dial('pick', 'value', 2)],
  [dial('mB', 'mark', 1), dial('mD', 'mark', 1)]
];

export const MISSES = [
  [dial('pick', 'value', 1)],
  [dial('pick', 'value', 1)],
  [],
  [...build('A', ['cl', 'cl', 'nh3', 'nh3']), ...build('C', ['nh3', 'nh3', 'cl', 'cl']), { run: 'mAC' }, dial('pick', 'value', 4)],
  [dial('pick', 'value', 4)],
  [dial('mA', 'mark', 1), dial('mB', 'mark', 1)]
];

function blankState() { return {}; }
export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { SEALED, distinctCount };
