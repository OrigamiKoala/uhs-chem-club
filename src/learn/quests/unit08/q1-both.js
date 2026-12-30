/**
 * Unit 8 · Bench 1 — Dynamic Equilibrium (q1-both)
 *
 * Teeter's equilibrium vessels, on the pans kit (`table/kits/pans.js`). A vessel holds 48 particles of butane (orange) or isobutane
 * (blue) at 47 °C (320 K, K ≈ 2.0), turning into each other with a fixed chance per second. Seven stages:
 *
 *   1  Reversible reactions: test whether isobutane can turn back into butane
 *   2  Butane alone: run until it settles; does all butane turn into isobutane?
 *   3  PREDICT: what are the particles doing once the graph is flat?
 *   4  Starred particles: both changes go on at the same rate -> dynamic equilibrium
 *   5  Isobutane alone: settles at the same amounts from the other end
 *   6  Two settled vessels: equal rates, not equal amounts
 *   7  Writing the vessels: reversible reaction (⇌) vs one-way reaction (→)
 *
 * Simulation: each particle changes with a fixed chance per second (`engine/eqdata.js`). Real reactions are not all one-step collisions.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { pansTable, panFixture, note, panRead, pieceIn, TRACERS, stateOfParticle } from '../../table/kits/pans.js';
import { arrowCard } from '../../table/kits/pans-pan.js';
import { clipFixture } from '../../table/kits/pans-clips.js';

export const meta = { stageCount: 7 };

export const VOCABULARY = [
  { term: /\breversible reaction\b/i, introducedAt: 1 },
  { term: /\bdynamic equilibrium\b/i, introducedAt: 4 },
  { term: /\bequilibrium\b/i, introducedAt: 4 },
  { term: /\brate\b/i, introducedAt: 4 },
  { term: /\bdouble arrow\b/i, introducedAt: 7 }
];

/** Amounts of particles are Tallow's; no other quest's words are used here. */
export const BUILDS_ON = ['unit01/q6-weigh'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit08/q1-both';
const GUESS = {
  stopped: 'Everything has stopped; no particles are changing',
  allB: 'All the butane turned into isobutane and stays that way',
  both: 'Butane keeps turning into isobutane, and isobutane keeps turning back',
  oneway: 'Butane keeps turning into isobutane, and none turns back'
};

// The vessels: 48 particles; butane turns to isobutane with chance kf per second and back with chance kr (K = 2.0 at 320 K).
const P_LEVEL = { kf: 0.1, kr: 0.05 };
const TOL = 5;
const LEVEL_A = Math.round(48 * P_LEVEL.kr / (P_LEVEL.kf + P_LEVEL.kr));

/** How many times the starred particles changed color in the last 40 seconds. */
function starredChanges(r) {
  let k = 0;
  for (const i of TRACERS) for (let t = Math.max(1, r.t - 39); t <= r.t; t++) if (stateOfParticle(r.hist, i, t) !== stateOfParticle(r.hist, i, t - 1)) k++;
  return k;
}

const predictCard = (id, at) => note(id, GUESS[id], at);
const compact = { window: false, h: 44, w: 54, rates: true };
const BUTANE_NAMES = { aName: 'butane', bName: 'isobutane' };

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's0-reverse',
    title: 'Reversible Reactions',
    choice: { slot: 'ans', options: ['yes', 'no'] },
    briefing: {
      speaker: 'Vess',
      body: 'In a chemical reaction, particles rearrange from one substance into another. This vessel starts with only blue isobutane so you can test whether it turns back into orange butane.',
      parts: [
        {
          title: 'A Chemical Reaction',
          body: 'In a chemical reaction, molecules (particles built from smaller atoms) rearrange from one substance into another. Butane (orange) and isobutane (blue) have the same atoms in two different shapes.'
        },
        {
          title: 'Testing the Reverse',
          body: 'Just like the salt pond, a sealed vessel can hide changes inside. This vessel starts with only blue isobutane so you can test whether it turns into orange butane.'
        }
      ]
    },
    prompt: 'Can isobutane turn back into butane?',
    widget,
    table: pansTable({
      pieces: [note('yes', 'Yes', { x: 30, y: 73 }), note('no', 'No', { x: 80, y: 73 })],
      fixtures: [
        panFixture('pan', { x: 54, y: 33 }, { ...P_LEVEL, b0: 48, seed: 7, rates: true, tallies: false, w: 104, h: 48, title: 'Isobutane (47 °C)', ...BUTANE_NAMES })
      ],
      zones: { slots: [{ id: 'ans', label: 'Answer', at: { x: 124, y: 33 }, size: { w: 32, h: 14 } }] }
    }, { w: 142, h: 82 }),
    hints: [
      'Press "Run" and watch the blue isobutane particles and the orange butane line.',
      'Check whether any orange butane particles appear when you start from pure blue isobutane.',
      'If orange butane forms from blue isobutane, the change runs backward as well as forward.'
    ],
    check(state) {
      const t = state.table;
      const c = pieceIn(t, 'ans');
      if (!c) return { ok: false, notYet: true, msg: 'Choose Yes or No.' };
      const r = panRead(t, 'pan');
      if (r.t === 0) return { ok: false, notYet: true, msg: 'Press "Run" first to watch the vessel.' };
      if (c.id === 'yes') return { ok: true };
      return { ok: false, msg: `After running, ${r.a} orange butane particles formed from the blue isobutane.` };
    },
    reward: {
      log: 'Isobutane turned back into butane because the reaction runs both ways.',
      title: 'Reversible Reactions',
      body: 'Isobutane turned back into butane while butane can turn into isobutane. A reaction that runs in both directions is called a reversible reaction.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's1-settle',
    title: 'Butane Alone',
    choice: { slot: 'ans', options: ['yes', 'no'] },
    briefing: {
      speaker: 'Vess',
      body: 'Stage 1 showed that isobutane turns back into butane. Now start with only butane and see whether all of it gets used up.',
      parts: [
        {
          title: 'Both Ways at Once',
          see: 'isomer-flip',
          body: 'Stage 1 showed that isobutane turns back into butane. Here you can test what happens when you start from the other side with only butane.'
        },
        {
          title: 'Starting From Butane',
          body: 'This sealed vessel starts with only orange butane at $47\\,^\\circ\\text{C}$ (warm, like a hot summer day). Press "Run" until the graph lines flatten, and check if any butane remains.'
        }
      ]
    },
    prompt: 'Does all the butane turn into isobutane?',
    widget,
    table: pansTable({
      pieces: [note('yes', 'Yes', { x: 30, y: 73 }), note('no', 'No', { x: 80, y: 73 })],
      fixtures: [
        panFixture('pan', { x: 54, y: 33 }, { ...P_LEVEL, b0: 0, seed: 11, rates: true, tallies: false, w: 104, h: 48, title: 'Butane (47 °C)', ...BUTANE_NAMES })
      ],
      zones: { slots: [{ id: 'ans', label: 'Answer', at: { x: 124, y: 33 }, size: { w: 32, h: 14 } }] }
    }, { w: 142, h: 82 }),
    hints: [
      'Watch the orange butane and blue isobutane lines until both flatten.',
      'Check whether the orange butane line drops to zero or levels off above zero.',
      'If orange butane remains after the lines flatten, the reaction did not use it all up.'
    ],
    check(state) {
      const t = state.table;
      const c = pieceIn(t, 'ans');
      if (!c) return { ok: false, notYet: true, msg: 'Choose Yes or No.' };
      const r = panRead(t, 'pan');
      if (r.settledA == null) return { ok: false, notYet: true, msg: 'The reaction is still running, so press "Run" until the lines flatten.' };
      if (c.id === 'no') return { ok: true };
      return { ok: false, msg: `Once settled, the vessel still holds ${r.a} butane alongside ${r.b} isobutane.` };
    },
    reward: {
      log: 'Some butane remained when the counts stopped changing.',
      title: 'The Amounts Settle',
      body: 'The counts leveled off with butane still left because isobutane keeps turning back into butane. The reaction did not use up all the butane.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's2-predict',
    title: 'What Is Happening?',
    choice: { slot: 'guess', options: ['stopped', 'allB', 'both', 'oneway'] },
    predict: true,
    briefing: {
      speaker: 'Vess',
      body: 'In Stage 2, the graph flattened with both butane and isobutane still in the vessel. Use what you saw about reversible reactions to predict what individual particles are doing now.'
    },
    prompt: 'Predict: Once the graph is flat, what are the particles in the vessel doing?',
    widget,
    table: pansTable({
      pieces: [predictCard('stopped', { x: 24, y: 10 }), predictCard('allB', { x: 70, y: 10 }), predictCard('both', { x: 24, y: 27 }), predictCard('oneway', { x: 70, y: 27 })],
      fixtures: [clipFixture('clip', { x: 71, y: 58 }, 'react', { title: 'A reaction starting', kf: 0.08, kr: 0.04, seed: 5, span: 36, w: 92, h: 40 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 118, y: 18 }, size: { w: 44, h: 16 } }] }
    }, { w: 142, h: 80 }),
    hints: [
      'Look at the flat part of the clip after the overall counts stop changing.',
      'Compare steady total counts with what individual molecules might still be doing inside.',
      'Pick the prediction that best explains why both butane and isobutane stay present.'
    ],
    check(state) {
      const card = pieceIn(state.table, 'guess');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = pieceIn(state.table, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction locked in.',
      title: 'Prediction',
      body: 'Next, you will test this on a settled vessel with eight starred particles.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's3-tracer',
    title: 'Starred Particles',
    choice: { slot: 'verdict', options: ['stopped', 'both'] },
    briefing: {
      speaker: 'Vess',
      body: 'This vessel is already settled, and eight particles wear stars so you can follow individuals. The graph below counts how many particles change each way every 10 seconds.'
    },
    get prompt() {
      const g = recall(QUEST_KEY);
      return g && GUESS[g] ? `You predicted "${GUESS[g]}". What do the starred particles show is happening in the settled vessel?` : 'What do the starred particles show is happening in the settled vessel?';
    },
    widget,
    table: pansTable({
      pieces: [note('stopped', 'Nothing changes', { x: 30, y: 73 }), note('both', 'Both changes go on', { x: 80, y: 73 })],
      fixtures: [
        panFixture('pan', { x: 54, y: 33 }, { ...P_LEVEL, b0: 0, seed: 23, start: 100, tracer: true, rates: true, tallies: false, w: 104, h: 48, title: 'Settled (8 starred)', ...BUTANE_NAMES })
      ],
      zones: { slots: [{ id: 'verdict', label: 'What is happening', at: { x: 124, y: 33 }, size: { w: 32, h: 14 } }] }
    }, { w: 142, h: 82 }),
    hints: [
      'Press "Run" and watch the eight particles marked with stars inside the vessel.',
      'Notice whether the starred particles stay one color or keep switching back and forth.',
      'Check the lower graph to see whether both forward and reverse changes stay above zero.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'verdict');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'both') return { ok: true };
      const r = panRead(state.table, 'pan');
      return { ok: false, msg: `The starred particles switched color ${starredChanges(r)} times, showing both orange to blue and blue to orange kept happening.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const verdict = !g || !GUESS[g] ? '' : g === 'both' ? 'Your prediction matched. ' : 'Your prediction did not match. ';
      return {
        log: 'Particles kept changing in both directions inside a settled vessel.',
        title: 'Dynamic Equilibrium',
        body: `${verdict}Both changes continue at about the same rate (changes per second), keeping totals steady in dynamic equilibrium.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's4-from-b',
    title: 'Isobutane Alone',
    choice: { slot: 'ans', options: ['less', 'same', 'more'] },
    briefing: {
      speaker: 'Vess',
      body: 'Stage 4 showed that a settled vessel is in dynamic equilibrium. Now test whether starting from pure isobutane (with the same 48 total particles and temperature) reaches the same levels as Stage 2.',
      parts: [
        {
          title: 'Same Balance, Other Side',
          body: 'Stage 4 showed that a settled vessel is in dynamic equilibrium, with both changes continuing at the same rate. Does the final mix depend on which side you start from?'
        },
        {
          title: 'Reading the Dashed Line',
          body: 'This vessel starts with 48 blue isobutane particles at $47\\,^\\circ\\text{C}$, matching Stage 2\'s total and temperature. The dashed lines mark Stage 2\'s settled levels, so run and compare.'
        }
      ]
    },
    prompt: 'Starting with only isobutane, does the vessel reach equilibrium with more, less, or the same butane as Stage 2?',
    widget,
    table: pansTable({
      pieces: [note('less', 'Less', { x: 24, y: 73 }), note('same', 'Same', { x: 71, y: 73 }), note('more', 'More', { x: 118, y: 73 })],
      fixtures: [
        panFixture('pan', { x: 54, y: 33 }, { ...P_LEVEL, b0: 48, seed: 31, rates: true, tallies: false, w: 104, h: 48, title: 'Isobutane (47 °C)', ghost: { b0: 0, seed: 11 }, ...BUTANE_NAMES })
      ],
      zones: { slots: [{ id: 'ans', label: 'Compared to dashed', at: { x: 124, y: 33 }, size: { w: 32, h: 14 } }] }
    }, { w: 142, h: 82 }),
    hints: [
      'Look at the dashed Stage 2 lines alongside the solid lines for this vessel.',
      'Compare where the solid orange butane line flattens against the dashed orange line.',
      'Ignore small random wobbles and compare the average height of the two orange lines.'
    ],
    check(state) {
      const t = state.table;
      const c = pieceIn(t, 'ans');
      if (!c) return { ok: false, notYet: true, msg: 'Choose Less, Same, or More.' };
      const r = panRead(t, 'pan');
      if (r.settledA == null) return { ok: false, notYet: true, msg: 'The reaction is still running, so press "Run" until the lines flatten.' };
      if (c.id === 'same') return { ok: true };
      return { ok: false, msg: `Both the solid orange line and the dashed line settle around the same level (near ${LEVEL_A} butane particles).` };
    },
    reward: {
      log: 'Isobutane alone reached equilibrium at the same amounts as butane alone.',
      title: 'Same Level From Either End',
      body: 'Starting from isobutane reached equilibrium at the same mix as starting from butane. For one reaction and temperature, the balance does not depend on which side you start from.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-not-equal',
    title: 'Two Vessels at Equilibrium',
    choice: { slot: 'false', options: ['c-equal', 'c-both', 'c-agree'] },
    briefing: {
      speaker: 'Vess',
      body: 'A reactant is what a reaction starts with, and a product is what it makes. Compare Vessel 1 and Vessel 2 at equilibrium to see whether equal rates require equal amounts.',
      parts: [
        {
          title: 'Reactants and Products',
          see: 'dynamic-eq',
          body: 'In a written reaction, the reactant is on the left (R) and the product is on the right (P). At equilibrium, forward and reverse rates match, so total amounts hold steady.'
        },
        {
          title: 'Do Amounts Have to Match?',
          body: 'Vessel 1 holds butane and isobutane, while Vessel 2 holds a different reaction with equal forward and reverse chances. Compare both to test whether equal rates mean equal amounts.'
        }
      ]
    },
    prompt: 'Which statement do these two vessels at equilibrium prove wrong?',
    widget,
    table: pansTable({
      pieces: [
        note('c-equal', 'Reactant and product always end up in equal amounts', { x: 24, y: 71 }),
        note('c-both', 'Particles keep changing in both directions', { x: 72, y: 71 }),
        note('c-agree', 'In each vessel, forward and reverse reactions happen at about the same rate', { x: 120, y: 71 })
      ],
      fixtures: [
        panFixture('p1', { x: 30, y: 31 }, { ...P_LEVEL, b0: 0, seed: 41, start: 100, title: 'Vessel 1', ...BUTANE_NAMES, ...compact }),
        panFixture('p2', { x: 88, y: 31 }, { kf: 0.1, kr: 0.1, b0: 0, seed: 42, start: 100, title: 'Vessel 2', aName: 'R', bName: 'P', ...compact })
      ],
      zones: { slots: [{ id: 'false', label: 'Not true', at: { x: 130, y: 31 }, size: { w: 20, h: 10 } }] }
    }, { w: 144, h: 82 }),
    hints: [
      'Compare where the orange and blue lines level off in Vessel 1 and Vessel 2.',
      'Check whether the two lines end at the same height in Vessel 1, and compare the rates below.',
      'Pick the statement that disagrees with what Vessel 1 shows.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'false');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'c-equal') return { ok: true };
      if (c.id === 'c-both') return { ok: false, msg: 'Both vessels still show changes happening in both directions under the graph.' };
      return { ok: false, msg: 'In both vessels, the forward and reverse rates are nearly equal.' };
    },
    reward: {
      log: 'The rates were about equal, even though the amounts were not.',
      title: 'Not Equal Amounts',
      body: 'At equilibrium, forward and reverse rates are equal, but amounts do not have to be. Vessel 1 settles with twice as much isobutane as butane.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-arrows',
    title: 'Writing the Vessels',
    briefing: {
      speaker: 'Vess',
      body: 'A reversible reaction runs both ways and uses a double arrow ($\\rightleftharpoons$). A one-way reaction never turns back and uses a single arrow ($\\to$).',
      parts: [
        {
          title: 'Two Kinds of Reaction',
          body: 'Every vessel so far ran both ways, so both reactant and product stayed present. Some reactions only go forward until all the reactant is used up.'
        },
        {
          title: 'Which Arrow to Write',
          body: 'Under each graph, R stands for reactant and P for product. Chemists write a reversible reaction with a double arrow ($\\rightleftharpoons$) and a one-way reaction with a single arrow ($\\to$).'
        }
      ]
    },
    prompt: 'Which arrow describes how each vessel reacts?',
    widget,
    table: pansTable({
      pieces: [arrowCard('one', 'Reactant $\\to$ Product', { x: 128, y: 20 }), arrowCard('two', 'Reactant $\\rightleftharpoons$ Product', { x: 128, y: 40 })],
      fixtures: [
        panFixture('p1', { x: 29, y: 30 }, { kf: 0.1, kr: 0, b0: 0, seed: 52, start: 30, title: 'Vessel 1', aName: 'R', bName: 'P', ...compact }),
        panFixture('p2', { x: 85, y: 30 }, { ...P_LEVEL, b0: 0, seed: 51, start: 30, title: 'Vessel 2', aName: 'R', bName: 'P', ...compact })
      ],
      zones: {
        slots: [
          { id: 'l1', label: 'Vessel 1 is written', at: { x: 29, y: 71 }, size: { w: 34, h: 14 } },
          { id: 'l2', label: 'Vessel 2 is written', at: { x: 85, y: 71 }, size: { w: 34, h: 14 } }
        ]
      }
    }, { w: 146, h: 84 }),
    hints: [
      'Check the $\\text{P} \\to \\text{R}$ count under each graph to see whether product turns back into reactant.',
      'See which vessel uses up all its reactant and which keeps both reactant and product.',
      'Match $\\to$ to the one-way reaction and $\\rightleftharpoons$ to the reversible reaction.'
    ],
    check(state) {
      const t = state.table;
      const a = pieceIn(t, 'l1'); const b = pieceIn(t, 'l2');
      if (!a || !b) return { ok: false, notYet: true, msg: 'Place an arrow card under each vessel.' };
      if (a.id === 'one' && b.id === 'two') return { ok: true };
      return a.id !== 'one'
        ? { ok: false, msg: 'In Vessel 1, nothing turns back into reactant ($\\text{P} \\to \\text{R}$ is 0) and all the reactant is used up.' }
        : { ok: false, msg: 'In Vessel 2, product keeps turning back into reactant ($\\text{P} \\to \\text{R}$ is above 0).' };
    },
    reward: {
      log: 'The vessel with changes both ways takes the double arrow.',
      title: 'Reversible Reaction',
      body: 'Vessel 2 runs both ways, so it takes a double arrow ($\\rightleftharpoons$). Vessel 1 never turns back, so all its reactant is used up ($\\to$).'
    }
  }
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'Running Both Ways',
  body: 'A reaction at equilibrium has not stopped, because forward and reverse changes keep running at the same rate.'
};

const put = (piece, to) => ({ place: { piece, to } });
/** Run a vessel `n` times (ten seconds each). */
const runs = (fid, n) => Array.from({ length: n }, () => ({ run: fid }));

export const SOLUTIONS = [
  [...runs('pan', 2), put('yes', 'slot:ans')],
  [...runs('pan', 10), put('no', 'slot:ans')],
  [put('both', 'slot:guess')],
  [put('both', 'slot:verdict')],
  [...runs('pan', 10), put('same', 'slot:ans')],
  [put('c-equal', 'slot:false')],
  [put('one', 'slot:l1'), put('two', 'slot:l2')]
];

export const MISSES = [
  [...runs('pan', 2), put('no', 'slot:ans')],
  [...runs('pan', 10), put('yes', 'slot:ans')],
  [],
  [put('stopped', 'slot:verdict')],
  [...runs('pan', 10), put('more', 'slot:ans')],
  [put('c-both', 'slot:false')],
  [put('two', 'slot:l1'), put('one', 'slot:l2')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() { /* the table is the stage */ }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { P_LEVEL, TOL };
