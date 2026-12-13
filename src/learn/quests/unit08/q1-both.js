/**
 * Unit 8 · Bench 1 — Running Both Ways (q1-both)
 *
 * Teeter's equilibrium vessels, on the pans kit (`table/kits/pans.js`). A vessel holds 48 particles of butane (orange) or isobutane
 * (blue) at 320 K (K ≈ 2.0), turning into each other with a fixed chance per second. Six stages:
 *
 *   1  Butane alone: run until it settles; does all butane turn into isobutane?
 *   2  PREDICT: what are the particles doing once the graph is flat?
 *   3  Ringed particles: both changes go on at the same rate -> dynamic equilibrium
 *   4  Isobutane alone: settles at the same amounts from the other end
 *   5  Two settled vessels: equal rates, not equal amounts
 *   6  Writing the vessels: reversible reaction (⇌) vs one-way reaction (→)
 *
 * Simulation: each particle changes with a fixed chance per second (`engine/eqdata.js`). Real reactions are not all one-step collisions.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { pansTable, panFixture, selectorFixture, note, panRead, pieceIn, dialValue, TRACERS, stateOfParticle } from '../../table/kits/pans.js';
import { arrowCard } from '../../table/kits/pans-pan.js';
import { clipFixture } from '../../table/kits/pans-clips.js';

export const meta = { stageCount: 6 };

export const VOCABULARY = [
  { term: /\bdynamic equilibrium\b/i, introducedAt: 3 },
  { term: /\bequilibrium\b/i, introducedAt: 3 },
  { term: /\brate\b/i, introducedAt: 3 },
  { term: /\breversible reaction\b/i, introducedAt: 6 },
  { term: /\bdouble arrow\b/i, introducedAt: 6 }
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
const HOLDS = ['Only butane', 'Only isobutane', 'Both', ' '];
const VS_DASHED = ['Less', 'Same', 'More', ' '];

/** How many times the ringed particles changed colour in the strip (the last 40 seconds). */
function ringedChanges(r) {
  let k = 0;
  for (const i of TRACERS) for (let t = Math.max(1, r.t - 39); t <= r.t; t++) if (stateOfParticle(r.hist, i, t) !== stateOfParticle(r.hist, i, t - 1)) k++;
  return k;
}

const predictCard = (id, at) => note(id, GUESS[id], at);
const compact = { window: false, h: 42, w: 46, rates: true };
const BUTANE_NAMES = { aName: 'butane', bName: 'isobutane' };

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-settle',
    title: 'Butane Alone',
    briefing: {
      speaker: 'Vess',
      body: 'Butane and isobutane have the same atoms arranged in two shapes, and each can turn into the other.'
    },
    prompt: 'Does all the butane turn into isobutane?',
    widget,
    table: pansTable({
      fixtures: [
        panFixture('pan', { x: 52, y: 32 }, { ...P_LEVEL, b0: 0, seed: 11, rates: true, title: 'Vessel: butane alone (47 °C)', ...BUTANE_NAMES }),
        selectorFixture('ans', 'The vessel holds', { x: 126, y: 24 }, { options: HOLDS, start: 4, list: true })
      ]
    }),
    hints: [
      'Watch the orange butane and blue isobutane lines until both flatten.',
      'Check whether the orange butane line drops to zero or levels off above zero.',
      'Read the butane and isobutane counts under the graph once both lines are flat.'
    ],
    check(state) {
      const t = state.table;
      const v = Math.round(dialValue(t, 'ans'));
      if (v === 4) return { ok: false, notYet: true, msg: 'Choose an answer on the dial.' };
      const r = panRead(t, 'pan');
      if (r.settledA == null) return { ok: false, notYet: true, msg: 'The reaction is still running—press "Run" until the lines flatten.' };
      if (v === 3) return { ok: true };
      if (v === 1) return { ok: false, msg: `Once settled, the vessel holds ${r.a} butane and ${r.b} isobutane.` };
      return { ok: false, msg: `Once settled, the vessel still holds ${r.a} butane alongside ${r.b} isobutane.` };
    },
    reward: {
      log: 'Some butane was left when the amounts stopped changing.',
      title: 'The Amounts Settle',
      body: 'The amounts leveled off with butane still left—the reaction did not use it all up.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'What Is Happening?',
    choice: { slot: 'guess', options: ['stopped', 'allB', 'both', 'oneway'] },
    // A PREDICT STAGE: the vessel is not on the table. The guess is made here and comes back with the test.
    predict: true,
    prompt: 'Once the graph is flat, what are the particles in the vessel doing?',
    widget,
    table: pansTable({
      pieces: [predictCard('stopped', { x: 30, y: 14 }), predictCard('allB', { x: 78, y: 14 }), predictCard('both', { x: 30, y: 36 }), predictCard('oneway', { x: 78, y: 36 })],
      fixtures: [clipFixture('clip', { x: 124, y: 55 }, 'react', { title: 'A reaction starting', kf: 0.08, kr: 0.04, seed: 5, span: 36, h: 32 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 124, y: 24 }, size: { w: 46, h: 16 } }] }
    }, { h: 78 }),
    hints: [
      'Look at the flat part of the graph after the amounts stop changing.',
      'Compare the steady totals with what individual particles might still be doing.',
      'Pick the prediction that best matches what you think is happening inside the vessel.'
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
      body: 'Next, we ring eight particles in a settled vessel so you can watch them.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-tracer',
    title: 'Ringed Particles',
    get prompt() {
      const g = recall(QUEST_KEY);
      return g && GUESS[g] ? `You predicted "${GUESS[g]}". What do the ringed particles show is happening in the settled vessel?` : 'What do the ringed particles show is happening in the settled vessel?';
    },
    widget,
    table: pansTable({
      fixtures: [
        panFixture('pan', { x: 52, y: 39 }, { ...P_LEVEL, b0: 0, seed: 23, start: 100, tracer: true, rates: true, title: 'Settled vessel, eight particles ringed', ...BUTANE_NAMES }),
        selectorFixture('verdict', 'What is happening', { x: 127, y: 22 }, { options: ['Nothing changes', 'Both changes go on', ' '], start: 3, list: true })
      ]
    }, { h: 78 }),
    hints: [
      'Watch the ringed particles in the strip below the graph, then set the dial.',
      'Notice whether the ringed particles stay one color or keep switching back and forth.',
      'Check both change counts under the graph to see if changes happen both ways.'
    ],
    check(state) {
      const v = dialValue(state.table, 'verdict');
      if (v === 3) return { ok: false, notYet: true, msg: 'Choose an answer on the dial.' };
      if (v === 2) return { ok: true };
      const r = panRead(state.table, 'pan');
      return { ok: false, msg: `The ringed particles switched color ${ringedChanges(r)} times—both orange to blue and blue to orange kept happening.` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const verdict = !g || !GUESS[g] ? '' : g === 'both' ? 'Your prediction matched. ' : 'Your prediction did not match—the ringed particles kept switching. ';
      return {
        log: 'Particles kept changing in a settled vessel.',
        title: 'Dynamic Equilibrium',
        body: `${verdict}Butane and isobutane keep turning into each other at about the same rate (changes per second), keeping totals steady—that is dynamic equilibrium.`
      };
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-from-b',
    title: 'Isobutane Alone',
    prompt: 'Starting with only isobutane, does the vessel reach equilibrium with more, less, or the same butane as Stage 1 (dashed line)?',
    widget,
    table: pansTable({
      fixtures: [
        panFixture('pan', { x: 52, y: 32 }, { ...P_LEVEL, b0: 48, seed: 31, rates: true, title: 'Vessel: isobutane alone (47 °C)', ghost: { b0: 0, seed: 11 }, ...BUTANE_NAMES }),
        selectorFixture('ans', 'Butane against the dashed line', { x: 126, y: 24 }, { options: VS_DASHED, start: 4, list: true })
      ]
    }),
    hints: [
      'Look at the dashed Stage 1 lines alongside the solid lines for this vessel.',
      'Compare where the solid orange butane line flattens against the dashed orange line.',
      'Ignore tiny wobbles and check whether the two orange lines level off at the same height.'
    ],
    check(state) {
      const t = state.table;
      const v = Math.round(dialValue(t, 'ans'));
      if (v === 4) return { ok: false, notYet: true, msg: 'Choose an answer on the dial.' };
      const r = panRead(t, 'pan');
      if (r.settledA == null) return { ok: false, notYet: true, msg: 'The reaction is still running—press "Run" until the lines flatten.' };
      const same = Math.abs(r.settledA - LEVEL_A) <= TOL;
      const truth = same ? 2 : r.settledA > LEVEL_A ? 3 : 1;
      if (v === truth) return { ok: true };
      return { ok: false, msg: `Both the solid orange line and the dashed Stage 1 line wobble around the same level (near ${LEVEL_A} butane particles).` };
    },
    reward: {
      log: 'Isobutane alone reached equilibrium at the same amounts.',
      title: 'Same Level From Either End',
      body: 'It reached equilibrium at the same mix as when it started from butane. Where equilibrium lies does not depend on which side you start from.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's6-not-equal',
    title: 'Two Vessels at Equilibrium',
    choice: { slot: 'false', options: ['c-equal', 'c-both', 'c-agree'] },
    briefing: {
      speaker: 'Vess',
      see: 'dynamic-eq',
      body: 'A reactant is what a reaction starts with; a product is what it makes. At equilibrium the forward and reverse changes keep running at the same rate, so the amounts hold steady.'
    },
    prompt: 'Which statement do these two vessels at equilibrium prove wrong?',
    widget,
    table: pansTable({
      pieces: [
        note('c-equal', 'Reactant and product always end up in equal amounts', { x: 26, y: 70 }),
        note('c-both', 'Particles keep changing in both directions', { x: 76, y: 70 }),
        note('c-agree', 'In each vessel, forward and reverse change counts roughly match', { x: 126, y: 70 })
      ],
      fixtures: [
        panFixture('p1', { x: 28, y: 31 }, { ...P_LEVEL, b0: 0, seed: 41, start: 100, title: 'Vessel 1', ...BUTANE_NAMES, ...compact }),
        panFixture('p2', { x: 78, y: 31 }, { kf: 0.1, kr: 0.1, b0: 0, seed: 42, start: 100, title: 'Vessel 2', aName: 'R', bName: 'P', ...compact })
      ],
      zones: { slots: [{ id: 'false', label: 'Not true', at: { x: 126, y: 31 }, size: { w: 46, h: 16 } }] }
    }, { h: 82 }),
    hints: [
      'Compare where the orange and blue lines level off in Vessel 1 and Vessel 2.',
      'Check whether the two lines end at the same height in Vessel 1, and compare the change counts below.',
      'Check which statement Vessel 1 proves wrong.'
    ],
    check(state) {
      const c = pieceIn(state.table, 'false');
      if (!c) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (c.id === 'c-equal') return { ok: true };
      if (c.id === 'c-both') return { ok: false, msg: 'Both vessels still show changes happening in both directions under the graph.' };
      return { ok: false, msg: 'In both vessels, the forward and reverse change counts are nearly equal.' };
    },
    reward: {
      log: 'The amounts were not equal; the rates were about the same.',
      title: 'Not Equal Amounts',
      body: 'At equilibrium, forward and reverse rates match, not necessarily the amounts: Vessel 1 holds twice as much isobutane as butane, while Vessel 2 holds them near equal.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's7-arrows',
    title: 'Writing the Vessels',
    briefing: {
      speaker: 'Vess',
      body: 'A reversible reaction runs both ways and uses a double arrow ($\\rightleftharpoons$). A one-way reaction uses a single arrow ($\\to$).'
    },
    prompt: 'Which arrow describes how each vessel reacts?',
    widget,
    table: pansTable({
      pieces: [arrowCard('one', 'Reactant $\\to$ Product', { x: 124, y: 16 }), arrowCard('two', 'Reactant $\\rightleftharpoons$ Product', { x: 124, y: 36 })],
      fixtures: [
        panFixture('p1', { x: 28, y: 31 }, { kf: 0.1, kr: 0, b0: 0, seed: 52, start: 30, title: 'Vessel 1', aName: 'R', bName: 'P', ...compact }),
        panFixture('p2', { x: 78, y: 31 }, { ...P_LEVEL, b0: 0, seed: 51, start: 30, title: 'Vessel 2', aName: 'R', bName: 'P', ...compact })
      ],
      zones: {
        slots: [
          { id: 'l1', label: 'Vessel 1 is written', at: { x: 28, y: 70 }, size: { w: 34, h: 14 } },
          { id: 'l2', label: 'Vessel 2 is written', at: { x: 78, y: 70 }, size: { w: 34, h: 14 } }
        ]
      }
    }, { h: 82 }),
    hints: [
      'Check the $\\text{P} \\to \\text{R}$ count under each graph to see whether product turns back into reactant.',
      'See which vessel uses up all its reactant and which keeps both reactant and product.',
      'Use $\\to$ for a one-way reaction and $\\rightleftharpoons$ for a reversible reaction.'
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
      body: 'Vessel 2 runs both ways, so it takes a double arrow ($\\rightleftharpoons$). Vessel 1 never turns back, so all the reactant is used up ($\\to$).'
    }
  }
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: 'Running Both Ways',
  body: 'A reaction at equilibrium has not stopped: both forward and reverse changes keep running at the same rate.'
};

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
/** Run a vessel `n` times (ten seconds each). */
const runs = (fid, n) => Array.from({ length: n }, () => ({ run: fid }));

export const SOLUTIONS = [
  [...runs('pan', 10), dial('ans', 'value', 3)],
  [put('both', 'slot:guess')],
  [dial('verdict', 'value', 2)],
  [...runs('pan', 10), dial('ans', 'value', 2)],
  [put('c-equal', 'slot:false')],
  [put('one', 'slot:l1'), put('two', 'slot:l2')]
];

export const MISSES = [
  [...runs('pan', 10), dial('ans', 'value', 1)],
  [],
  [dial('verdict', 'value', 1)],
  [...runs('pan', 10), dial('ans', 'value', 3)],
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
