/**
 * Unit 11 · Bench 1 — How Fast (q1-watch)
 *
 * The storm-belt cracking manifold, on the rate kit (`table/kits/rate.js`).
 * Eight stages and ONE click: students think a faster reaction ends with more product;
 * both vessels end at 0.40 mol/L, and the faster one climbs more steeply.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  rateTable, kvesselFixture, rateLeadFixture, pickable, stmt
} from '../../table/kits/rate.js';
import { matterTable, note, tag } from '../../table/kits/matter.js';
import { traceFixture, traceRead } from '../../table/kits/matter-trial.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\breaction rates?\b/i, introducedAt: 2 }
];

export const BUILDS_ON = [];

const SPEAKER = 'Vess';

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit11/q1-watch';

const GUESS_LABELS = {
  steeper: 'It climbs more steeply',
  higher: 'It ends higher',
  later: 'It starts later'
};

// Stage 2: both end at 0.40 mol/L; Vessel 2 reaches it much faster (k = 0.32 vs 0.06).
const V1 = { order: 1, k: 0.06, a0: 0.40, tMax: 30, play: 10 };
const V2 = { order: 1, k: 0.32, a0: 0.40, tMax: 30, play: 10 };

// Stage 3: average rate over first 10 s: 0.60 -> 0.20 mol/L => 0.040 mol/(L·s).
const AVG_RATE = 0.04;

// Stage 6: Change dial presets (k values relative to baseline k = 0.08).
const CHANGE_OPTIONS = ['Baseline', 'More A', 'Hotter', 'Powdered solid', 'Larger vessel'];
const CHANGE_PRESETS = [
  { k: 0.08, a0: 0.40 },
  { k: 0.13, a0: 0.70, moreParticles: true },
  { k: 0.20, a0: 0.40, hot: true },
  { k: 0.22, a0: 0.40, powder: true },
  { k: 0.035, a0: 0.25, bigger: true }
];

/** Stage 7: rate = 2.0 mL/s for each mol/L, except run 3, which was cold: 1.6 where 3.0 is due. */
export const ODD = { runs: [[0.5, 1], [1, 2], [1.5, 1.6], [2, 4]], causes: [{ id: 'fine', words: 'The solid was ground to powder' }, { id: 'cold', words: 'The solution was still cold' }, { id: 'cat', words: 'A catalyst was left in the flask' }] };

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Fast and Slow',
    choice: { slot: 'guess', options: ['steeper', 'higher', 'later'] },
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'A reaction turns starting substances into products. The vertical axis shows how much product has formed, and the horizontal axis shows time.'
    },
    prompt: 'Predict: When two reactions make the same total product, how does the faster one\'s graph look different?',
    widget,
    table: rateTable({
      pieces: [
        stmt('steeper', 'It climbs more steeply', { x: 20, y: 75 }),
        stmt('higher', 'It ends higher', { x: 56, y: 75 }),
        stmt('later', 'It starts later', { x: 92, y: 75 })
      ],
      fixtures: [
        rateLeadFixture('clip', { x: 74, y: 35 }, { scene: 'rates', title: '', w: 120, h: 64 })
      ],
      zones: {
        slots: [{ id: 'guess', label: 'My prediction', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Look at the axes on the preview graph: product on the vertical axis and time on the horizontal axis.',
      'Think about what changes on a product-vs-time graph when the same total product forms sooner.',
      'Compare how high the graph ends, when it starts, and how steeply it climbs.'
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
    reward: {
      log: 'Prediction locked for the two-vessel test.',
      title: 'Prediction Locked',
      body: 'Prediction locked. Now run two vessels side by side to test it.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-two-vessels',
    title: 'Two Vessels',
    briefing: {
      speaker: SPEAKER,
      see: 'rate-count',
      body: 'Reaction rate is how much product appears each second, measured in $\\dfrac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$. Press Run to watch both vessels react side by side.'
    },
    get prompt() {
      const g = recall(QUEST_KEY);
      return g
        ? `You predicted "${GUESS_LABELS[g]}". Which vessel has the higher reaction rate?`
        : 'Which vessel has the higher reaction rate?';
    },
    widget,
    table: rateTable({
      pieces: [],
      fixtures: [
        pickable(kvesselFixture('v1', { x: 33, y: 35 }, { ...V1, title: 'Vessel 1', w: 60, h: 64, syncWith: 'v2', pickOptions: ['Vessel 1', 'Vessel 2', ' '] }), 1, 'v1', 'picked'),
        pickable(kvesselFixture('v2', { x: 97, y: 35 }, { ...V2, title: 'Vessel 2', w: 60, h: 64, syncWith: 'v1' }), 2, 'v1', 'picked')
      ],
      zones: {}
    }, { w: 130, h: 74 }),
    hints: [
      'Press Run to watch both vessels react at the same time.',
      'Compare how quickly the orange reactant turns into blue product, and how steeply each curve climbs.',
      'Both reach the same final amount, so look for the one that gets there sooner.'
    ],
    check(state) {
      const t = state.table;
      if (!t.fixtures.v1.props.ran || !t.fixtures.v2.props.ran) {
        return { ok: false, notYet: true, msg: 'Press "Run" to watch both vessels react first.' };
      }
      const pick = Math.round(t.fixtures.v1.dials.picked.value);
      if (pick === 3) return { ok: false, notYet: true, msg: 'Tap the vessel with the higher reaction rate.' };
      if (pick === 1) {
        return { ok: false, msg: 'Watch both vessels race: one finishes much sooner and climbs to $0.40\\,\\frac{\\text{mol}}{\\text{L}}$ more steeply.' };
      }
      return { ok: true };
    },
    reward: {
      log: 'Vessel 2 climbed more steeply to $0.40\\,\\frac{\\text{mol}}{\\text{L}}$.',
      title: 'Reaction Rate',
      get body() {
        const g = recall(QUEST_KEY);
        const tail = g === 'steeper'
          ? ' Your prediction matched.'
          : g === 'higher'
            ? ' Both ended at the same height, so faster meant steeper, not higher.'
            : g === 'later'
              ? ' Both started right away, so faster meant steeper, not later.'
              : '';
        return `Vessel 2 made product faster, so its curve is steeper. Steepness is the reaction rate.${tail}`;
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-average-rate',
    title: 'Putting a Number on It',
    briefing: {
      speaker: SPEAKER,
      body: 'Average reaction rate is the change in concentration divided by time. The unit $\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$ means moles per liter, per second.',
      worked: {
        find: 'the average rate when a reactant drops from 0.40 to 0.10 $\\frac{\\text{mol}}{\\text{L}}$ in 20 s',
        steps: [
          { tex: '\\text{average rate} = \\frac{\\text{change in concentration}}{\\text{change in time}}', say: 'Rate is how much the concentration changes for each second that passes.' },
          { tex: '\\text{change} = \\hl{0.40} - \\hl{0.10} = \\hl{0.30\\,\\frac{\\text{mol}}{\\text{L}}}', say: 'Take the start minus the end, so a reactant being used up gives a positive rate.' },
          { tex: '\\text{average rate} = \\frac{\\hl{0.30}}{\\hl{20\\text{ s}}}', say: 'Divide by the time it took.' },
          { tex: '\\text{average rate} = \\hl{0.015\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}}', say: 'The unit reads "moles per liter, each second".' }
        ]
      }
    },
    prompt: 'What is the average rate of this reaction over the first 10 seconds, in $\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$?',
    entry: { id: 'rate', label: 'Average rate', unit: '$\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$' },
    widget,
    table: rateTable({
      pieces: [],
      fixtures: [
        kvesselFixture('v1', { x: 58, y: 34 }, {
          title: '',
          order: 1,
          k: Math.log(3) / 10,
          a0: 0.60,
          tMax: 15,
          mode: 'reactant',
          w: 108,
          h: 62,
          markedPoints: [
            { t: 0, v: 0.60, label: '(0 s, 0.60)', dx: 2, dy: 2 },
            { t: 10, v: 0.20, label: '(10 s, 0.20)', dx: 2, dy: -2 }
          ]
        })
      ],
      zones: {}
    }, { w: 116, h: 70 }),
    hints: [
      'Look at the two marked points on the curve after the run.',
      'Find how much the reactant concentration dropped from 0 s to 10 s.',
      'Divide that drop by the 10 s time span.'
    ],
    check(state) {
      if (!state.table.fixtures.v1.props.ran) {
        return { ok: false, notYet: true, msg: 'Press "Run" on the vessel to trace the curve first.' };
      }
      const val = entryNumber(state.table, 'rate');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Type the average rate in $\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$.' };
      if (Math.abs(val - AVG_RATE) <= 0.002) return { ok: true };
      if (Math.abs(val - 0.40) <= 0.02) {
        return { ok: false, msg: '$0.40\\,\\frac{\\text{mol}}{\\text{L}}$ is the drop over all 10 s. A rate is the drop in each single second.' };
      }
      if (Math.abs(val - 0.02) <= 0.002) {
        return { ok: false, msg: '$0.020\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$ over 10 s would only drop the concentration by $0.20\\,\\frac{\\text{mol}}{\\text{L}}$, not $0.40\\,\\frac{\\text{mol}}{\\text{L}}$.' };
      }
      return { ok: false, msg: `At ${val} $\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$ over 10 s, concentration would fall by ${(val * 10).toFixed(2)} $\\frac{\\text{mol}}{\\text{L}}$ instead of $0.40\\,\\frac{\\text{mol}}{\\text{L}}$.` };
    },
    reward: {
      log: 'Measured average rate $= 0.04\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$ over 10 s.',
      title: 'Average Rate',
      body: 'Concentration dropped by $0.40\\,\\frac{\\text{mol}}{\\text{L}}$ over 10 s, giving an average rate of $0.04\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$.',
      math: {
        find: 'the average rate over the first 10 s, from 0.60 to 0.20 $\\frac{\\text{mol}}{\\text{L}}$',
        steps: [
          { tex: '\\text{average rate} = \\frac{\\text{change in concentration}}{\\text{change in time}}', say: 'Rate is how much the concentration changes for each second that passes.' },
          { tex: '\\text{change} = \\hl{0.60} - \\hl{0.20} = \\hl{0.40\\,\\frac{\\text{mol}}{\\text{L}}}', say: 'Take the start minus the end, so a reactant being used up gives a positive rate.' },
          { tex: '\\text{average rate} = \\frac{\\hl{0.40}}{\\hl{10\\text{ s}}}', say: 'Divide by the time it took.' },
          { tex: '\\text{average rate} = \\hl{0.040\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}}', say: 'The unit reads "moles per liter, each second".' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-slowing-down',
    title: 'Slowing Down',
    briefing: {
      speaker: SPEAKER,
      body: 'This curve slopes downward because it tracks the reactant getting used up.'
    },
    prompt: 'Where on this curve is the reaction fastest?',
    widget,
    table: rateTable({
      pieces: [],
      fixtures: [
        kvesselFixture('v1', { x: 58, y: 34 }, {
          title: '',
          order: 1,
          k: 0.12,
          a0: 0.80,
          tMax: 30,
          mode: 'reactant',
          rule: 'pair',
          w: 108,
          h: 62,
          tapZones: [
            { x0: 0.0, x1: 0.22, label: '0-5 s' },
            { x0: 0.34, x1: 0.56, label: '10-15 s' },
            { x0: 0.68, x1: 1.0, label: '20-30 s' }
          ]
        })
      ],
      zones: {}
    }, { w: 116, h: 70 }),
    hints: [
      'Look at how steeply the reactant curve drops in each of the three time ranges.',
      'Compare how steep the curve is at the start versus the end.',
      'A steeper drop means reactant is disappearing faster.'
    ],
    check(state) {
      const f = state.table.fixtures.v1;
      if (!f.props.ran) return { ok: false, notYet: true, msg: 'Press "Run" to trace the curve first.' };
      const z = Math.round(f.dials.zone.value);
      if (z === 4) return { ok: false, notYet: true, msg: 'Tap one of the three time ranges on the curve.' };
      if (z === 2) return { ok: false, msg: 'Between 10 s and 15 s the curve is already flatter than at 0-5 s.' };
      if (z === 3) return { ok: false, msg: 'Between 20 s and 30 s the curve is nearly flat because little reactant is left.' };
      return { ok: true };
    },
    reward: {
      log: 'Fastest at 0-5 s where most reactant remains.',
      title: 'Rate Over Time',
      body: 'The curve is steepest at the start when reactant particles are crowded and collide often. As reactants get used up, fewer remain, so they are less likely to meet and take longer on average to react.',
      model: { type: 'quicklight-scene', scene: 'thinning' }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-stoich',
    title: 'Two for One',
    choice: { slot: 'ans', options: ['same', 'twice', 'half'] },
    briefing: {
      speaker: SPEAKER,
      body: 'Every time the reaction happens once, 2 orange A particles join into 1 blue B particle. Think of how many times the reaction happens each second (the rate of reaction), then how fast each substance is used or made.'
    },
    prompt: 'For the reaction $\\ce{2 A -> B}$, what is the ratio between the rate of consumption of A and rate of production of B?',
    widget,
    table: rateTable({
      pieces: [
        stmt('same', '1 : 1', { x: 20, y: 75 }),
        stmt('twice', '2 : 1', { x: 56, y: 75 }),
        stmt('half', '1 : 2', { x: 92, y: 75 })
      ],
      fixtures: [
        kvesselFixture('v1', { x: 74, y: 35 }, {
          title: '',
          equation: '2 A → B',
          order: 1,
          k: 0.08,
          a0: 0.80,
          tMax: 30,
          stoich: { a: 2, b: 1 },
          mode: 'both',
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Watch the particles in the vessel and the two curves on the graph as A turns into B.',
      'Every time the reaction happens once, compare how many A are consumed and how many B are produced.',
      'If the reaction happens once each second, 2 A are consumed for every 1 B produced.'
    ],
    check(state) {
      if (!state.table.fixtures.v1.props.ran) {
        return { ok: false, notYet: true, msg: 'Press "Run" to watch A turn into B first.' };
      }
      const p = Object.values(state.table.pieces).find(x => x.zone === 'slot:ans');
      if (!p) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (p.id === 'same') return { ok: false, msg: 'Compare the two curves: A drops faster than B climbs, so their rates are not 1 : 1.' };
      if (p.id === 'half') return { ok: false, msg: 'A drops faster than B climbs, so the consumption of A is the larger number in the ratio.' };
      return { ok: true };
    },
    reward: {
      log: 'For $\\ce{2 A -> B}$, A is consumed twice as fast as B forms (2 : 1).',
      title: 'Stoichiometry and Rate',
      body: 'Each time the reaction runs once, 2 A are consumed and 1 B is produced. So A is consumed twice as fast as B is produced — a 2 : 1 ratio.',
      model: { type: 'quicklight-scene', scene: 'two-for-one' }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-factors',
    title: 'Four Changes',
    prompt: 'Which changes speed up this reaction, and which slow it down?',
    widget,
    table: rateTable({
      pieces: [
        stmt('moreA', 'More A', { x: 85, y: 13 }),
        stmt('hotter', 'Hotter', { x: 85, y: 27 }),
        stmt('powder', 'Powdered solid', { x: 85, y: 41 }),
        stmt('bigger', 'Larger vessel', { x: 85, y: 55 })
      ],
      fixtures: [
        kvesselFixture('v1', { x: 34, y: 41 }, {
          title: '',
          order: 1,
          k: 0.08,
          a0: 0.40,
          tMax: 30,
          mode: 'product',
          w: 62,
          h: 72,
          baseline: { order: 1, k: 0.08, a0: 0.40 },
          play: 10,
          changeDial: {
            label: 'Change',
            options: CHANGE_OPTIONS,
            presets: CHANGE_PRESETS
          }
        })
      ],
      zones: {
        trays: [
          { id: 'faster', label: 'Faster', at: { x: 123, y: 27 }, size: { w: 36, h: 36 }, cell: 36, cellH: 10.6, padY: 0.5 },
          { id: 'slower', label: 'Slower', at: { x: 123, y: 64 }, size: { w: 36, h: 22 }, cell: 36, cellH: 10.6, padY: 0.3 }
        ]
      }
    }, { w: 144, h: 82, recorder: { at: { x: 85, y: 76 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Tap each change above the vessel and watch how fast the particles react and how the curve compares with the dashed baseline.',
      'Check which settings climb steeper than the baseline and which climb flatter.',
      'A steeper curve than the baseline means a faster reaction; a flatter curve means a slower one.'
    ],
    check(state) {
      if (!state.table.fixtures.v1.props.ran) {
        return { ok: false, notYet: true, msg: 'Tap a change above the vessel (or press "Run") to compare against the dashed baseline first.' };
      }
      const pieces = Object.values(state.table.pieces);
      const placed = pieces.filter(p => p.zone && p.zone.startsWith('tray:'));
      if (placed.length < 4) {
        return { ok: false, notYet: true, msg: 'Sort all four change cards into Faster or Slower.' };
      }
      const inTray = id => pieces.filter(p => p.zone === `tray:${id}`).map(p => p.id);
      const f = inTray('faster');
      const s = inTray('slower');
      if (!s.includes('bigger')) {
        return { ok: false, msg: 'In the larger vessel, the curve climbs flatter than the dashed baseline.' };
      }
      if (!f.includes('moreA') || !f.includes('hotter') || !f.includes('powder')) {
        return { ok: false, msg: 'Compare each curve to the dashed baseline: three climb steeper.' };
      }
      return { ok: true };
    },
    reward: {
      log: 'More A, hotter T, and powdered solid speed the reaction; larger vessel slows it.',
      title: 'Factors Affecting Rate',
      body: 'More A, a hotter vessel and powdered solid climbed steeper: more particles hit the solid each second, and when hot more of those hits react. A larger vessel spread them out, so fewer hit.',
      model: { type: 'quicklight-scene', scene: 'lump-powder' }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-odd-run', title: 'One Run Does Not Fit',
    briefing: {
      speaker: SPEAKER,
      body: 'Four runs used the same reaction, with more reactant each time. Three of the rates follow a pattern, and one does not, because something went wrong in that run.',
      parts: [
        { title: 'Four Runs', body: 'Each run was meant to be the same except for the concentration of reactant. The graph shows the rate measured in each one.' },
        { title: 'Finding the Mistake', body: 'Find the run that breaks the pattern. Then choose a mistake that would move its rate in the direction you see. Afterward, repeat that run properly.' }
      ]
    },
    prompt: 'Which run does not fit, and which mistake could explain it?',
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 150, h: 118 }, recorder: { at: { x: 147, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: [...ODD.runs.map((r, i) => tag(`r${i + 1}`, `Run ${i + 1}`, { x: 18 + i * 29, y: 110 })), ...ODD.causes.map((c, i) => note(c.id, c.words, { x: 25 + i * 47, y: 91 }))],
      fixtures: [traceFixture('rates', { x: 49, y: 36 }, {
        title: 'Rate in each run', runLabel: 'Repeat That Run', w: 92, h: 68,
        x: { min: 0, max: 2.5, step: 0.5, label: 'Concentration of reactant (mol/L)' }, y: { min: 0, max: 5, step: 1, label: 'Rate (mL of gas per second)' },
        always: ODD.runs.map(([c, v], i) => ({ pts: [[c, v], [c, v]], dots: 'only', tag: `Run ${i + 1}`, at: [c, v] })),
        runs: [{ name: 'Again', tag: 'Repeated', at: [1.05, 3.05], dots: 'only', pts: [[1.5, 3], [1.5, 3]] }],
        gate: { slots: ['run', 'why'] }, gateMsg: 'Choose the run and the mistake first, then repeat it.'
      })],
      zones: { slots: [{ id: 'run', label: 'Run that does not fit', accepts: ['tag'], at: { x: 122, y: 14 }, size: { w: 30, h: 13 } }, { id: 'why', label: 'What went wrong', accepts: ['note'], at: { x: 122, y: 42 }, size: { w: 46, h: 17.6 } }] }
    }),
    hints: [
      'Compare how the rate changes from one run to the next.',
      'Decide whether the odd rate is too high or too low for its concentration.',
      'Think about how each mistake changes how often particles collide and how hard.'
    ],
    check(state) {
      const t = state.table; const at = z => Object.values(t.pieces).find(p => p.zone === `slot:${z}`)?.id;
      if (!at('run') || !at('why')) return { ok: false, notYet: true, msg: 'Choose a run and a mistake.' };
      if (!traceRead(t, 'rates').ran) return { ok: false, notYet: true, msg: 'Press "Repeat That Run" to test your answer.' };
      if (at('run') !== 'r3') return { ok: false, msg: `Run ${at('run').slice(1)} gave ${ODD.runs[Number(at('run').slice(1)) - 1][1].toFixed(1)} mL per second at ${ODD.runs[Number(at('run').slice(1)) - 1][0].toFixed(1)} mol/L, in line with the others.` };
      if (at('why') !== 'cold') return { ok: false, msg: 'That mistake would have made the rate higher, but this run was slower than it should be.' };
      return { ok: true };
    },
    reward: {
      log: 'Run 3 was too slow because its solution was cold.',
      title: 'A Slow Run Has a Cause',
      body: 'The other runs doubled in rate when the concentration doubled. In a cold solution, particles move slowly and fewer collisions have enough energy to react, so run 3 fell below the line.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's7-stoich-rate',
    title: 'Rate of Each Substance',
    briefing: {
      speaker: SPEAKER,
      body: 'Each time a reaction happens once, it uses and makes the exact numbers shown in the equation. First find how fast the reaction itself is running, then multiply to find how fast each substance is made.',
      worked: {
        find: 'how fast B is produced in $\\ce{2 A -> B}$ while A is consumed at $0.040\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$',
        steps: [
          { tex: '\\ce{2 A -> 1 B}', say: 'Each time the reaction happens once, 2 A are consumed and 1 B is produced.' },
          { tex: '\\text{rate of reaction} = \\frac{\\hl{0.040}}{\\hl{2}} = \\hl{0.020\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}}', say: 'Since 2 A are used each time, divide by 2 to find how fast the reaction itself runs.' },
          { tex: '\\text{rate of B} = \\hl{1} \\times \\hl{0.020} = \\hl{0.020\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}}', say: 'Each reaction makes 1 B, so multiply by 1 to get how fast B is produced.' }
        ]
      }
    },
    prompt: 'In $\\ce{N2 + 3 H2 -> 2 NH3}$, how fast does $\\ce{NH3}$ form while $\\ce{H2}$ is used at $0.060\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$?',
    entry: { id: 'rate_b', label: 'Rate $\\ce{NH3}$ forms', unit: '$\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$' },
    widget,
    table: rateTable({
      pieces: [],
      fixtures: [
        kvesselFixture('v1', { x: 58, y: 34 }, {
          title: '',
          equation: '3 H₂ → 2 NH₃',
          order: 1,
          k: 0.08,
          a0: 0.90,
          tMax: 30,
          stoich: { a: 3, b: 2 },
          speciesLabels: { a: 'H₂', b: 'NH₃' },
          mode: 'both',
          w: 108,
          h: 62
        })
      ],
      zones: {}
    }, { w: 116, h: 70 }),
    hints: [
      'In $\\ce{N2 + 3 H2 -> 2 NH3}$, each time the reaction happens once, 3 $\\ce{H2}$ are consumed and 2 $\\ce{NH3}$ are produced.',
      'First divide the rate of $\\ce{H2}$ by 3 to find the rate of the reaction itself.',
      'Then multiply that reaction rate by 2, since each reaction produces 2 $\\ce{NH3}$.'
    ],
    check(state) {
      if (!state.table.fixtures.v1.props.ran) {
        return { ok: false, notYet: true, msg: 'Press "Run" to watch $\\ce{H2}$ turn into $\\ce{NH3}$ first.' };
      }
      const val = entryNumber(state.table, 'rate_b');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Type the rate in $\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$.' };
      if (Math.abs(val - 0.04) <= 0.0015) return { ok: true };
      if (Math.abs(val - 0.06) <= 0.0015) return { ok: false, msg: 'Fewer $\\ce{NH3}$ form than $\\ce{H2}$ are used, so their rates cannot be equal.' };
      if (val > 0.06) return { ok: false, msg: '$\\ce{NH3}$ forms more slowly than $\\ce{H2}$ is used, so the rate must be below $0.060\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$.' };
      return { ok: false, msg: 'First divide 0.060 by 3 to find the rate of reaction, then multiply by 2 for $\\ce{NH3}$.' };
    },
    reward: {
      log: '$\\ce{NH3}$ forms at $0.040\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$ (reaction rate $0.020 \\times 2$).',
      title: 'Rates and Coefficients',
      body: 'Consuming $\\ce{H2}$ at 0.060 means the reaction runs at $0.020\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$. Each reaction makes 2 $\\ce{NH3}$, so $\\ce{NH3}$ is produced at $0.040\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$.',
      math: {
        find: 'how fast $\\ce{NH3}$ is produced while $\\ce{H2}$ is consumed at $0.060\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$',
        steps: [
          { tex: '\\ce{N2 + 3 H2 -> 2 NH3}', say: 'Each time the reaction happens once, 3 $\\ce{H2}$ are consumed and 2 $\\ce{NH3}$ are produced.' },
          { tex: '\\text{rate of reaction} = \\frac{\\hl{0.060}}{\\hl{3}} = \\hl{0.020\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}}', say: 'Divide by 3 to find how fast the reaction itself is running.' },
          { tex: '\\text{rate of }\\ce{NH3} = \\hl{2} \\times \\hl{0.020} = \\hl{0.040\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}}', say: 'Multiply by 2 because each reaction produces 2 $\\ce{NH3}$.' }
        ]
      }
    }
  }
];


export const DEBRIEF = {
  title: 'Manifold Rate Check Complete',
  body: 'Reaction rate is how steeply concentration changes over time. It depends on stoichiometry, concentration, temperature, and surface area.'
};

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const runFx = fixture => ({ run: { fixture } });

export const SOLUTIONS = [
  [put('steeper', 'slot:guess')],
  [runFx('v1'), dial('v1', 'picked', 2)],
  [runFx('v1'), { type: { entry: 'rate', value: '0.04' } }],
  [runFx('v1'), dial('v1', 'zone', 1)],
  [runFx('v1'), put('twice', 'slot:ans')],
  [runFx('v1'), put('moreA', 'tray:faster'), put('hotter', 'tray:faster'), put('powder', 'tray:faster'), put('bigger', 'tray:slower')],
  [...[['r3', 'run'], ['cold', 'why']].map(([a, z]) => ({ place: { piece: a, to: `slot:${z}` } })), { run: 'rates' }],
  [runFx('v1'), { type: { entry: 'rate_b', value: '0.04' } }]
];

export const MISSES = [
  [],
  [runFx('v1'), dial('v1', 'picked', 1)],
  [runFx('v1'), { type: { entry: 'rate', value: '0.40' } }],
  [runFx('v1'), dial('v1', 'zone', 3)],
  [runFx('v1'), put('same', 'slot:ans')],
  [runFx('v1'), put('moreA', 'tray:faster'), put('hotter', 'tray:faster'), put('powder', 'tray:faster'), put('bigger', 'tray:faster')],
  [...[['r3', 'run'], ['fine', 'why']].map(([a, z]) => ({ place: { piece: a, to: `slot:${z}` } })), { run: 'rates' }],
  [runFx('v1'), { type: { entry: 'rate_b', value: '0.06' } }]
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

export const CHECKS = { V1, V2, AVG_RATE, CHANGE_PRESETS };
