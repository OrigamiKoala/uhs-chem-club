/**
 * Unit 11 · Bench 6 — Catalysts (q6-shortcut)
 *
 * CED 5.11 (Catalysis).
 * Five stages teaching alternate lower-Ea pathway, catalyst regeneration,
 * unchanged ΔH, catalyst vs intermediate in a mechanism, and surface catalysis.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  rateTable,
  rateLeadFixture,
  kvesselFixture,
  kprofileFixture,
  collviewFixture,
  stepsFixture,
  plaqueFixture,
  stmt
} from '../../table/kits/rate.js';

const QUEST_KEY = 'unit11/q6-shortcut';
const GUESS_LABELS = {
  shortcut: 'It lowers the energy hill',
  usedUp: 'It adds energy to the reactants',
  warms: 'It lowers the product energy'
};

export const meta = { stageCount: 5 };

export const VOCABULARY = [
  { term: /\bcatalyst\b/i, introducedAt: 1 },
  { term: /\badsorb\b/i, introducedAt: 5 }
];

const SPEAKER = 'Vess';

const widget = {
  type: 'table',
  inspect() { return []; }
};

function toolNoteFor() {
  return '';
}

const DEBRIEF = {
  title: 'Bench 6 cleared',
  body: 'A catalyst opens a new pathway with a lower activation energy. It comes out unchanged and does not change $\\Delta H$.',
  filed: 'Filed: the vent powder is a catalyst that lowers the activation barrier and comes back unchanged after every cycle.'
};

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-lead',
    title: 'The Shortcut Path',
    choice: { slot: 'ans', options: ['shortcut', 'usedUp', 'warms'] },
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Reactants are the starting substances. An added substance like this yellow dust that speeds up a reaction is called a catalyst.'
    },
    prompt: 'What is the yellow dust doing to speed up the burn?',
    widget,
    table: rateTable({
      pieces: [
        stmt('shortcut', 'It lowers the energy hill', { x: 20, y: 75 }),
        stmt('usedUp', 'It adds energy to the reactants', { x: 56, y: 75 }),
        stmt('warms', 'It lowers the product energy', { x: 92, y: 75 })
      ],
      fixtures: [
        rateLeadFixture('lead', { x: 74, y: 35 }, {
          scene: 'catalyst',
          title: '',
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'My prediction', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Compare the two vessels; the large yellow balls are the dust.',
      'Count the dust grains: product forms faster, yet the dust is still all there.',
      'On the energy profiles from the collision bench, which part decided how many collisions react?'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction locked for the catalyst tests.',
      title: 'Prediction Locked',
      body: 'Prediction locked. The next stages test what a catalyst changes and what it leaves alone.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-not-consumed',
    title: 'Still There at the End',
    choice: { slot: 'ans', options: ['unchanged', 'usedUp', 'doubled'] },
    prompt: 'What happens to the amount of catalyst by the end of the run?',
    widget,
    table: rateTable({
      pieces: [
        stmt('unchanged', 'Unchanged', { x: 20, y: 75 }),
        stmt('usedUp', 'Used up', { x: 56, y: 75 }),
        stmt('doubled', 'Doubled', { x: 92, y: 75 })
      ],
      fixtures: [
        kvesselFixture('v1', { x: 40, y: 35 }, {
          title: 'No catalyst',
          order: 1,
          k: 0.03,
          a0: 1.0,
          tMax: 40,
          showCounts: true,
          catalystCount: 0,
          w: 66,
          h: 64
        }),
        kvesselFixture('v2', { x: 108, y: 35 }, {
          title: 'With catalyst',
          order: 1,
          k: 0.12,
          a0: 1.0,
          tMax: 40,
          showCounts: true,
          catalystCount: 6,
          w: 66,
          h: 64
        })
      ],
      zones: {
        // The cards and the slot are hidden behind the choice bar; they sit under the vessels so nothing overlaps.
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Watch the large yellow catalyst particles in the "With catalyst" vessel while it runs.',
      'Compare the Catalyst count before you press "Run" and after the run ends.',
      'Each A that lands on a catalyst particle leaves as B; check whether the catalyst particle is still there afterwards.'
    ],
    check(state) {
      if (!state.table.fixtures.v1.props.ran || !state.table.fixtures.v2.props.ran) {
        return { ok: false, notYet: true, msg: 'Press "Run" on both vessels first to compare them.' };
      }
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'usedUp') return { ok: false, msg: 'Compare the Catalyst count in the "With catalyst" vessel before and after the run.' };
      if (card.id === 'doubled') return { ok: false, msg: 'Watch one catalyst particle: an A lands on it and leaves as B. Does a second catalyst particle ever appear?' };
      return { ok: true };
    },
    reward: {
      log: 'Catalyst amount is unchanged at the end of the reaction.',
      title: 'Not Used Up',
      model: { type: 'quicklight-scene', scene: 'cat-hold' },
      body: 'Each A is held on a catalyst particle and leaves as B, and the catalyst particle is free to take the next A. All 6 are still there at the end.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-lower-barrier',
    title: 'What Changes on the Hill',
    get prompt() {
      const g = recall(QUEST_KEY);
      return g
        ? `You predicted "${GUESS_LABELS[g]}". Which part of the energy profile does the catalyst change?`
        : 'Which part of the energy profile does the catalyst change?';
    },
    widget,
    table: rateTable({
      fixtures: [
        kprofileFixture('prof', { x: 58, y: 34 }, {
          title: '',
          reactants: 40,
          ts: 110,
          catTs: 70,
          products: 15,
          noProgress: true,
          closeUp: false,
          tapZones: [
            { id: 'rp', label: 'Reactants level', x0: 0.0, x1: 0.26 },
            { id: 'cat', label: 'Activation barrier', x0: 0.30, x1: 0.66 },
            { id: 'end', label: 'Products level', x0: 0.72, x1: 1.0 }
          ],
          w: 108,
          h: 62
        })
      ]
    }, { w: 116, h: 70 }),
    hints: [
      'Compare the solid curve with the dashed catalyzed curve.',
      'Check the reactant level, the product level, and the peak height on both curves.',
      'Both curves start and end at the same height; find where they part.'
    ],
    check(state) {
      const z = Math.round(state.table.fixtures.prof?.dials?.zone?.value ?? 4);
      if (z === 4) return { ok: false, notYet: true, msg: 'Tap the part of the energy profile that changes with the catalyst.' };
      if (z === 1) return { ok: false, msg: 'Both curves start at Reactants 40, so the catalyst does not change the reactants level.' };
      if (z === 3) return { ok: false, msg: 'Both curves end at Products 15, so the catalyst does not change the products level or the energy released.' };
      return { ok: true };
    },
    reward: {
      log: 'A catalyst lowers $E_a$ without changing the reactants, the products, or $\\Delta H$.',
      title: 'Lower Barrier, Same Energy Released',
      model: { type: 'quicklight-scene', scene: 'low-hill' },
      get body() {
        const g = recall(QUEST_KEY);
        const tail = g === 'shortcut'
          ? ' Your prediction matched.'
          : g === 'usedUp'
            ? ' The reactants stayed at 40; only the peak dropped.'
            : g === 'warms'
              ? ' The products stayed at 15; only the peak dropped.'
              : '';
        return `The catalyst lowers the peak from 110 to $70\\,\\frac{\\text{kJ}}{\\text{mol}}$. The reactants and products stay where they were.${tail}`;
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-catalyst-in-steps',
    title: 'Catalyst vs Intermediate',
    choice: { slot: 'ans', options: ['Cl', 'ClO', 'O3'] },
    briefing: {
      speaker: SPEAKER,
      body: 'A catalyst enters one step and comes back out in a later step. An intermediate is made in one step and used up in a later step.'
    },
    prompt: 'Which species is the catalyst in this two-step mechanism?',
    widget,
    table: rateTable({
      pieces: [
        stmt('Cl', '$\\ce{Cl}$', { x: 20, y: 77 }),
        stmt('ClO', '$\\ce{ClO}$', { x: 56, y: 77 }),
        stmt('O3', '$\\ce{O3}$', { x: 92, y: 77 })
      ],
      fixtures: [
        // The two steps are listed on the viewer, lit in turn as they play; the plate holds only what they add up to.
        plaqueFixture('mech', 'Overall reaction', { x: 74, y: 10 }, [
          '$\\ce{O3 + O -> 2 O2}$'
        ], { w: 120 }),
        // The two steps played as collisions, atom by atom (`rate-steps.js`): which species exist, and when.
        stepsFixture('viewer', { x: 74, y: 44 }, { mech: 'clo3', w: 120, h: 50 })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 77 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 90, recorder: { at: { x: 4, y: 87.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Check which species each step uses up and which it produces.',
      'A catalyst goes in during Step 1 and comes back out in Step 2.',
      'Of the two species that cancel out of the overall equation, which one is there before Step 1 starts?'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'ClO') return { ok: false, msg: '$\\ce{ClO}$ is made in Step 1 and used up in Step 2, which makes it an intermediate, not a catalyst.' };
      if (card.id === 'O3') return { ok: false, msg: '$\\ce{O3}$ is used up in Step 1 and never made again, so it stays in the overall equation as a reactant.' };
      return { ok: true };
    },
    reward: {
      log: '$\\ce{Cl}$ is the catalyst; $\\ce{ClO}$ is the intermediate.',
      title: 'Spotting the Catalyst',
      body: '$\\ce{Cl}$ goes into Step 1 and comes back out of Step 2, so it is the catalyst. $\\ce{ClO}$ is made in Step 1 and used up in Step 2, so it is the intermediate.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-surface',
    title: 'On the Solid Surface',
    briefing: {
      speaker: SPEAKER,
      body: 'Some catalysts are solid metals instead of powders mixed into a gas. Watch where the gas molecule lands and breaks apart.'
    },
    prompt: 'Where does the gas molecule react on a solid catalyst?',
    widget,
    table: rateTable({
      fixtures: [
        collviewFixture('view', { x: 58, y: 34 }, {
          title: '',
          mode: 'surface',
          tapZones: [
            { id: 'gas', label: 'Gas above', y0: 0.0, y1: 0.44 },
            { id: 'surf', label: 'Top layer of solid', y0: 0.45, y1: 0.72 },
            { id: 'bulk', label: 'Deep inside solid', y0: 0.73, y1: 1.0 }
          ],
          w: 108,
          h: 62
        })
      ]
    }, { w: 116, h: 70 }),
    hints: [
      'Press "Play" and follow the gas molecule from start to end.',
      'Notice where the molecule is when its two atoms start to pull apart.',
      'A reaction needs particles to touch, so which metal atoms can a gas molecule reach?'
    ],
    check(state) {
      if (!state.table.fixtures.view.props.ran) {
        return { ok: false, notYet: true, msg: 'Press "Play" to watch where the gas molecule lands first.' };
      }
      const z = Math.round(state.table.fixtures.view?.dials?.zone?.value ?? 4);
      if (z === 4) return { ok: false, notYet: true, msg: 'Tap the region where the gas molecule lands and reacts.' };
      if (z === 1) return { ok: false, msg: 'Watch the molecule in the gas above: its two atoms stay together until it reaches the metal.' };
      if (z === 3) return { ok: false, msg: 'The molecule never gets past the top row of metal atoms. Where does it stop?' };
      return { ok: true };
    },
    reward: {
      log: 'Gas molecules adsorb onto the solid catalyst surface.',
      title: 'Surface Catalysis',
      model: { type: 'quicklight-scene', scene: 'surface' },
      body: 'Gas molecules stick to (adsorb onto) the exposed surface of a solid catalyst, weakening their bonds so products can form and leave.'
    }
  }
];

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const runFx = fixture => ({ run: { fixture } });

export const SOLUTIONS = [
  [put('shortcut', 'slot:ans')],
  [runFx('v1'), runFx('v2'), put('unchanged', 'slot:ans')],
  [dial('prof', 'zone', 2)],
  [put('Cl', 'slot:ans')],
  [runFx('view'), dial('view', 'zone', 2)]
];

export const MISSES = [
  [],
  [runFx('v1'), runFx('v2'), put('usedUp', 'slot:ans')],
  [dial('prof', 'zone', 3)],
  [put('ClO', 'slot:ans')],
  [runFx('view'), dial('view', 'zone', 3)]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() {}
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}
