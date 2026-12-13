/**
 * Unit 8 · Bench 6 — Le Chatelier's Principle (q6-lean)
 *
 * Teeter's pump station, on the pans kit (`table/kits/pans.js`) and its vessel (`pans-stress.js`): a sealed vessel of gas, a graph of the
 * moles of each gas, and a scale that marks Q with a needle and K with a line. Eight stages and TWO clicks: that adding a gas which does not
 * react raises the pressure and so shifts the vessel, and that a catalyst gives more product.
 *
 *   1  add H2 to the settled N2 + 3 H2 <-> 2 NH3 vessel       -> the N2 amount falls (the H2 pushed Q below K)
 *   2  squeeze the vessel                                      -> fewer gas molecules at equilibrium
 *   3  PREDICT: argon at a fixed volume                        -> the held model: more gas, more pressure, so it shifts
 *   4  TEST: argon in the vessel at equilibrium                       -> the pressure of every reacting gas, and Q, do not move
 *   5  heat two vessels, each over its energy hill             -> heating speeds the taller climb most, so the uphill one makes more product
 *   6  iron powder in a vessel mixed from N2 and H2            -> the same end, sooner (a catalyst changes the rate, not K)
 *   7  take NH3 out of the vessel at equilibrium                      -> it makes some back but reaches equilibrium with less than before (a product taken out)
 *   8  sort four new changes by which way the vessel shifts    -> a vessel at equilibrium shifts until Q is back on K (Le Chatelier)
 *
 * Simulation: ideal gases, K(T) from the van 't Hoff relation with a constant dH, every amount moving at one rate (`engine/eqdata.js`).
 * Every vessel but stage 8's draws its forward and reverse rates (`rates`), the reason it moves: a change makes one rate larger than the
 * other until they meet again. Stages 5 and 6 add the energy hill (`pans-hill.js`): the climb each way, and iron powder's lower top.
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { pansTable, selectorFixture, note, chip, dialValue, whereIs } from '../../table/kits/pans.js';
import { vesselFixture, vesselRead, vesselYield, baseOf, spheres, amt, fmtQ } from '../../table/kits/pans-stress.js';
import { leanStress, leanTotalP } from '../../engine/eqdata.js';

import { clipFixture } from '../../table/kits/pans-clips.js';
import { choiceFixture, pickable } from '../../table/kits/pans-choice.js';
import { hillFixture } from '../../table/kits/pans-hill.js';
export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bcatalysts?\b/i, introducedAt: 6 },
  { term: /\bLe Chatelier\b/i, introducedAt: 8 }
];

export const BUILDS_ON = ['unit08/q3-q'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit08/q6-lean';

const GUESS = {
  more: 'More $\\ce{NH3}$: the extra gas raises the pressure',
  less: 'Less $\\ce{NH3}$: the extra gas takes up volume',
  same: 'The same $\\ce{NH3}$: the extra gas changes nothing'
};
const SHORT = { more: 'more $\\ce{NH3}$', less: 'less $\\ce{NH3}$', same: 'the same $\\ce{NH3}$' };

/** N2 + 3 H2 <-> 2 NH3 at 673 K in a litre, from one mole of N2 and three of H2. */
const MIX = { N2: 1, H2: 3 };
const HABER = { rxn: 'haber', mix: MIX, V0: 1, T0: 673, axis: [-7, -1], addSp: 'H2', takeSp: 'NH3', title: 'Vessel: $\\ce{N2 + 3 H2 <=> 2 NH3}$' };
const NO2 = { rxn: 'n2o4', mix: { N2O4: 0.04 }, V0: 1, T0: 298, axis: [-3, 4], unit: 0.0025, title: 'Vessel 2: $\\ce{N2O4 <=> 2 NO2}$' };

const UP = ['Rises', 'Falls', 'No change', ' '];
const SAME3 = ['Same', 'Less', 'More', ' '];
const COUNT = ['More than before', 'Fewer than before', 'The same as before', ' '];

/** The four unseen changes of stage 8. */
const PICKS = [
  { id: 'c-addN2', label: 'Add N₂', st: { add: { N2: 1 } }, want: 'more' },
  { id: 'c-addNH3', label: 'Add NH₃', st: { add: { NH3: 0.5 } }, want: 'less' },
  { id: 'c-expand', label: 'Expand', st: { V: 2 }, want: 'less' },
  { id: 'c-helium', label: 'Add helium', st: { inert: 2 }, want: 'same' }
];
const TRAY_FOR = { forward: 'more', reverse: 'less', none: 'same' };

const S8 = { vol: { min: 0.5, max: 2, step: 0.5, value: 1 }, temp: { min: 573, max: 773, step: 50, value: 673 }, cycles: { max: 3, value: 0 } };
const grid = (min, max, step) => { const out = []; for (let v = min; v <= max + 1e-9; v += step) out.push(Math.round(v * 1000) / 1000); return out; };

export const LEAN = { MIX, HABER, NO2, PICKS, S8, grid };

const dialNo = (t, fid, name = 'value') => Math.round(dialValue(t, fid, name));

/** Which way the vessel shifts for stage-8 change `index`, from the planner. */
export function pickKind(f, index) {
  const { rxn, base } = baseOf(f);
  const res = leanStress(rxn, base, PICKS[index].st);
  return { res, kind: TRAY_FOR[res.dir] };
}

/** The most NH3 the dials can make, over every setting they take. */
export function bestMade(f) {
  let best = 0;
  for (const V of grid(S8.vol.min, S8.vol.max, S8.vol.step)) for (const T of grid(S8.temp.min, S8.temp.max, S8.temp.step)) for (let c = 0; c <= S8.cycles.max; c++) best = Math.max(best, vesselYield(f, V, T, c).made);
  return best;
}

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-add',
    title: 'Adding $\\ce{H2}$',
    briefing: {
      speaker: 'Vess',
      body: 'The lower graph counts reactions per second each way, and a ring in the window marks a molecule reacting. Tap the $\\ce{H2}$ supply, mark your prediction on the graph or the answer box, then press "Run".'
    },
    prompt: 'After $\\ce{H2}$ is added to the vessel at equilibrium, what happens to the amount of $\\ce{N2}$?',
    widget,
    table: pansTable({
      fixtures: [
        { ...vesselFixture('v', { x: 52, y: 39 }, { ...HABER, rates: true, touch: true, answer: { target: 'ans', watch: 'N2', higher: 1, same: 3, lower: 2 }, dials: { add: { name: 'H₂', max: 2, step: 0.5 } } }), props: { ...vesselFixture('v', { x: 52, y: 39 }, { ...HABER, rates: true, touch: true, answer: { target: 'ans', watch: 'N2', higher: 1, same: 3, lower: 2 }, dials: { add: { name: 'H₂', max: 2, step: 0.5 } } }).props, gate: { fixtureDial: 'ans', dial: 'value', start: 4 }, gateMsg: 'Tap the graph or answer box to commit your prediction first, then press "Run".' } },
        choiceFixture('ans', '$\\ce{N2}$ amount', { x: 127, y: 24 }, { options: UP, start: 4, w: 44, plates: [1, 2, 3] })
      ]
    }, { h: 78 }),
    hints: [
      'Look at the $Q$ marker and the $\\ce{N2}$ line on the graph after adding $\\ce{H2}$ and running the vessel.',
      'Watch where $Q$ jumps relative to $K$ after $\\ce{H2}$ goes in, then press "Run" to follow the $\\ce{N2}$ line.',
      'Compare the $\\ce{N2}$ line after it flattens again with its dashed starting level.'
    ],
    check(state) {
      const t = state.table;
      const v = dialNo(t, 'ans');
      if (v === 4) return { ok: false, notYet: true, msg: 'Predict on the graph or answer box where $\\ce{N2}$ will be at equilibrium.' };
      const r = vesselRead(t, 'v');
      if (!r.changed) return { ok: false, notYet: true, msg: 'Tap the $\\ce{H2}$ supply to add $\\ce{H2}$ first.' };
      if (r.t === 0) return { ok: false, notYet: true, msg: 'Press "Run" to let the vessel react after adding $\\ce{H2}$.' };
      if (v === 2) return { ok: true };
      return { ok: false, msg: `With ${t.fixtures.v.dials.add.value} mol of $\\ce{H2}$ added, $\\ce{N2}$ reached equilibrium at ${amt(r.now.n.N2)} mol, down from ${amt(r.base.n.N2)} mol.` };
    },
    reward: {
      log: 'Adding $\\ce{H2}$ made the $\\ce{N2}$ amount fall.',
      title: 'More of One Reactant',
      body: 'Adding $\\ce{H2}$ dropped $Q$ below $K$, so the vessel made more $\\ce{NH3}$—using up $\\ce{N2}$—until $Q$ returned to $K$.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-squeeze',
    title: 'Compressing the Vessel',
    prompt: 'After compressing the vessel and letting it reach equilibrium, does it hold more, fewer, or the same gas molecules?',
    widget,
    table: pansTable({
      fixtures: [
        { ...vesselFixture('v', { x: 52, y: 39 }, { ...HABER, rates: true, touch: true, dials: { vol: { min: 0.5, max: 1, step: 0.25, value: 1 } } }), props: { ...vesselFixture('v', { x: 52, y: 39 }, { ...HABER, rates: true, touch: true, dials: { vol: { min: 0.5, max: 1, step: 0.25, value: 1 } } }).props, gate: { fixtureDial: 'ans', dial: 'value', start: 4 }, gateMsg: 'Set Gas molecules to commit your prediction first, then press "Run".' } },
        selectorFixture('ans', 'Gas molecules', { x: 127, y: 24 }, { options: COUNT, start: 4, list: true })
      ]
    }, { h: 78 }),
    hints: [
      'Look at the total molecule count in the vessel window before and after compressing.',
      'Compare the total particle count at equilibrium with the count before compression.',
      'Watch $Q$ against $K$ after compressing, and check which side of $\\ce{N2 + 3 H2 <=> 2 NH3}$ has fewer gas molecules.'
    ],
    check(state) {
      const t = state.table;
      const v = dialNo(t, 'ans');
      if (v === 4) return { ok: false, notYet: true, msg: 'Choose an answer on the dial.' };
      const r = vesselRead(t, 'v');
      if (!r.changed) return { ok: false, notYet: true, msg: 'Drag the amber piston down to compress the vessel first.' };
      if (r.t === 0) return { ok: false, notYet: true, msg: 'Press "Run" to let the compressed vessel reach equilibrium.' };
      if (v === 2) return { ok: true };
      const s = spheres(r);
      return { ok: false, msg: `The vessel now holds ${s.total} gas molecules, compared with ${s.before} before compression.` };
    },
    reward: {
      log: 'Compressing the vessel left fewer gas molecules.',
      title: 'Less Volume',
      body: 'Halving the volume dropped $Q$ below $K$, so the vessel made more $\\ce{NH3}$: four gas molecules became two, lowering the total count.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-predict',
    title: 'Argon in the Vessel',
    choice: { slot: 'guess', options: ['more', 'less', 'same'] },
    // A PREDICT STAGE: the vessel is not on the table. The guess is made here and comes back with the test.
    predict: true,
    prompt: 'If argon (an unreactive gas) is added at fixed volume, what happens to the amount of $\\ce{NH3}$?',
    widget,
    table: pansTable({
      pieces: [note('more', GUESS.more, { x: 26, y: 16 }), note('less', GUESS.less, { x: 76, y: 16 }), note('same', GUESS.same, { x: 126, y: 16 })],
      fixtures: [clipFixture('clip', { x: 126, y: 52 }, 'gasadd', { title: 'A gas with a gas added', h: 30 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 76, y: 44 }, size: { w: 46, h: 16 } }] }
    }, { h: 78 }),
    hints: [
      'Look at the argon gas animation and the fixed volume of the vessel.',
      'Think about whether adding argon changes the individual pressures of $\\ce{N2}$, $\\ce{H2}$, or $\\ce{NH3}$.',
      'Decide if an unreactive gas at fixed volume changes the concentrations of the reacting gases.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess' && !p.hidden);
      if (!card) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:guess' && !p.hidden);
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: {
      log: 'Prediction locked in.',
      title: 'Prediction',
      body: 'Next, we add argon to a vessel at equilibrium and watch what happens.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-argon',
    title: 'Argon Added',
    get prompt() {
      const g = recall(QUEST_KEY);
      return g && SHORT[g] ? `You predicted ${SHORT[g]}. After argon is added, what happens to the amount of $\\ce{NH3}$?` : 'After argon is added, what happens to the amount of $\\ce{NH3}$?';
    },
    widget,
    table: pansTable({
      fixtures: [
        vesselFixture('v', { x: 52, y: 39 }, { ...HABER, rates: true, cap2: 'pressure', touch: true, answer: { target: 'ans', watch: 'NH3', higher: 1, same: 3, lower: 2 }, dials: { inert: { max: 2, step: 0.5 } } }),
        choiceFixture('ans', '$\\ce{NH3}$ amount', { x: 127, y: 24 }, { options: UP, start: 4, w: 44, plates: [1, 2, 3] })
      ]
    }, { h: 78 }),
    hints: [
      'Look at the $Q$ marker, total pressure, and $\\ce{NH3}$ line after adding argon and running.',
      'Compare total pressure, the $Q$ marker, and the $\\ce{NH3}$ line before and after adding argon.',
      'Check whether adding argon moved the $Q$ marker off the $K$ line.'
    ],
    check(state) {
      const t = state.table;
      const v = dialNo(t, 'ans');
      if (v === 4) return { ok: false, notYet: true, msg: 'Predict on the graph or answer box where $\\ce{NH3}$ will be at equilibrium.' };
      const r = vesselRead(t, 'v');
      if (!r.changed) return { ok: false, notYet: true, msg: 'Tap the argon supply to add argon first.' };
      if (r.t === 0) return { ok: false, notYet: true, msg: 'Press "Run" after adding argon.' };
      if (v === 3) return { ok: true };
      return { ok: false, msg: `Total pressure rose from ${Math.round(leanTotalP(r.rxn, r.base.n, r.base.V, r.base.T))} to ${Math.round(r.now.P)} atm, yet $\\ce{NH3}$ stayed at ${amt(r.now.n.NH3)} mol (same as ${amt(r.base.n.NH3)} mol before).` };
    },
    get reward() {
      const g = recall(QUEST_KEY);
      const verdict = !g || !SHORT[g] ? '' : g === 'same' ? 'Your prediction matched. ' : 'Your prediction did not match. ';
      return {
        log: 'Argon left the $\\ce{NH3}$ amount where it was.',
        title: 'A Gas That Does Not React',
        body: `${verdict}Argon raised total pressure, but the partial pressures of $\\ce{N2}$, $\\ce{H2}$, and $\\ce{NH3}$ did not change—so $Q$ stayed on $K$ and nothing shifted.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-heat',
    title: 'Heating Two Vessels',
    briefing: 'Under each vessel is its energy hill. A molecule reacts by climbing over the top, from either side.',
    prompt: 'Which reaction makes more product when it is heated?',
    widget,
    table: pansTable({
      fixtures: [
        pickable(vesselFixture('v1', { x: 38, y: 39 }, { ...HABER, rates: true, window: false, w: 70, title: 'Vessel 1: $\\ce{N2 + 3 H2 <=> 2 NH3}$', touch: true, dials: { temp: { min: 673, max: 773, step: 25 } } }), 1, 'ans'),
        pickable(vesselFixture('v2', { x: 112, y: 39 }, { ...NO2, rates: true, window: false, w: 70, touch: true, dials: { temp: { min: 298, max: 398, step: 25 } } }), 2, 'ans'),
        hillFixture('h1', { x: 38, y: 93 }, { of: 'v1', h: 30, title: 'Energy hill: Vessel 1' }),
        hillFixture('h2', { x: 112, y: 93 }, { of: 'v2', h: 30, title: 'Energy hill: Vessel 2' }),
        choiceFixture('ans', 'Makes more product when heated', { x: 75, y: 115 }, { options: ['Vessel 1', 'Vessel 2', 'Both vessels', 'Neither vessel', ' '], start: 5, w: 86, plates: [1, 2, 3, 4] })
      ]
    }, { h: 122 }),
    hints: [
      'Look at the two rate lines under each vessel just after you heat it, and at the two climbs on its hill.',
      'Compare how much each direction speeds up with how tall its climb is.',
      'Heating helps molecules over a tall climb far more than over a short one; find which way each tall climb goes.'
    ],
    check(state) {
      const t = state.table;
      const v = dialNo(t, 'ans');
      if (v === 5) return { ok: false, notYet: true, msg: 'Tap an answer.' };
      const a = vesselRead(t, 'v1'); const b = vesselRead(t, 'v2');
      if (!a.changed && !b.changed) return { ok: false, notYet: true, msg: 'Heat both vessels first.' };
      if (v === 2) return { ok: true };
      const one = (name, r) => (r.changed ? `${name}\'s $K$ changed from ${fmtQ(r.K0)} (${r.base.T} K) to ${fmtQ(r.res.post.K)} (${r.res.post.T} K).` : `${name} has not been heated yet ($K = ${fmtQ(r.K0)}$).`);
      return { ok: false, msg: `${one('Vessel 1', a)} ${one('Vessel 2', b)}` };
    },
    reward: {
      log: 'Heating lowered $K$ in one vessel and raised it in the other.',
      title: 'Only Temperature Changes $K$',
      body: 'Heating speeds up the taller climb most. For $\\ce{N2O4 <=> 2 NO2}$ that climb is forward and uphill (it absorbs heat), so heating makes more $\\ce{NO2}$ and raises $K$; for $\\ce{NH3}$ it is backward.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-powder',
    title: 'Iron Powder',
    prompt: 'What does adding iron powder change?',
    widget,
    table: pansTable({
      fixtures: [
        vesselFixture('v1', { x: 38, y: 37.5 }, { ...HABER, rates: true, settled: false, window: false, w: 70, dials: {}, title: 'Vessel 1: without iron powder' }),
        vesselFixture('v2', { x: 112, y: 37.5 }, { ...HABER, rates: true, settled: false, window: false, w: 70, dials: {}, catalyst: true, title: 'Vessel 2: with iron powder' }),
        hillFixture('h2', { x: 112, y: 92 }, { of: 'v2', h: 30, title: 'Energy hill: Vessel 2' }),
        selectorFixture('ans', 'The iron powder changes', { x: 38, y: 94 }, { options: ['The final NH₃ amount', 'Time to equilibrium', 'Both of those', 'Neither of those', ' '], start: 5, w: 56, list: true })
      ]
    }, { h: 112 }),
    hints: [
      'Look at both the final $\\ce{NH3}$ levels and the times to equilibrium on Vessel 1 and Vessel 2.',
      'Compare the final $\\ce{NH3}$ amounts and how many seconds each vessel took to reach equilibrium.',
      'See whether the iron powder changed where the lines ended or only how fast they got there.'
    ],
    check(state) {
      const t = state.table;
      const v = dialNo(t, 'ans');
      if (v === 5) return { ok: false, notYet: true, msg: 'Choose an answer on the dial.' };
      const a = vesselRead(t, 'v1'); const b = vesselRead(t, 'v2');
      if (a.t === 0 && b.t === 0) return { ok: false, notYet: true, msg: 'Run both vessels first.' };
      if (a.t === 0 || b.t === 0) return { ok: false, notYet: true, msg: `Run Vessel ${a.t === 0 ? 1 : 2} as well.` };
      if (!a.settled || !b.settled) return { ok: false, notYet: true, msg: 'Keep pressing "Run" until both vessels reach equilibrium so you can compare their final amounts.' };
      if (v === 2) return { ok: true };
      const one = (name, r) => `${name} reached equilibrium at ${amt(r.now.n.NH3)} mol $\\ce{NH3}$ in ${r.tick} s.`;
      return { ok: false, msg: `${one('Vessel 1', a)} ${one('Vessel 2', b)}` };
    },
    reward: {
      log: 'The iron powder gave the same amounts, sooner.',
      title: 'A Catalyst',
      body: 'Both vessels reached the same amounts. Iron powder is a catalyst: it lowers the hilltop by the same energy from both sides, so both directions speed up alike, changing how soon but not where.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-take',
    title: 'Taking $\\ce{NH3}$ Out',
    prompt: 'After removing some $\\ce{NH3}$, how does the new equilibrium amount of $\\ce{NH3}$ compare with before?',
    widget,
    table: pansTable({
      fixtures: [
        vesselFixture('v', { x: 52, y: 39 }, { ...HABER, rates: true, touch: true, answer: { target: 'ans', watch: 'NH3', higher: 3, same: 1, lower: 2 }, dials: { take: { name: 'NH₃', max: 0.5, step: 0.25 } } }),
        choiceFixture('ans', '$\\ce{NH3}$ amount', { x: 127, y: 24 }, { options: SAME3, start: 4, w: 44, plates: [1, 2, 3] })
      ]
    }, { h: 78 }),
    hints: [
      'Look at the $\\ce{NH3}$ line relative to its dashed level after removing $\\ce{NH3}$ and running.',
      'Compare the equilibrium $\\ce{NH3}$ line against its dashed level from before, and watch $Q$ against $K$.',
      'Notice whether the vessel replaces all the removed $\\ce{NH3}$ or only part of it.'
    ],
    check(state) {
      const t = state.table;
      const v = dialNo(t, 'ans');
      if (v === 4) return { ok: false, notYet: true, msg: 'Choose on the graph or answer box where $\\ce{NH3}$ will be at equilibrium.' };
      const r = vesselRead(t, 'v');
      if (!r.changed) return { ok: false, notYet: true, msg: 'Tap "take out $\\ce{NH3}$" first.' };
      if (r.t === 0) return { ok: false, notYet: true, msg: 'Press "Run" after removing $\\ce{NH3}$.' };
      if (v === 2) return { ok: true };
      return { ok: false, msg: `After removing ${t.fixtures.v.dials.take.value} mol of $\\ce{NH3}$, compare the final $\\ce{NH3}$ line with its dashed starting level.` };
    },
    reward: {
      log: 'Taking $\\ce{NH3}$ out left the vessel at equilibrium with less $\\ce{NH3}$ than before.',
      title: 'Taking a Product Out',
      body: 'Removing $\\ce{NH3}$ dropped $Q$ below $K$, so the vessel made more $\\ce{NH3}$—though less than was removed. Continuously draining product keeps a reaction making more.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-shift',
    title: 'Which Way Will It Shift?',
    prompt: 'Sort each change by how it shifts the vessel at equilibrium.',
    widget,
    table: pansTable({
      pieces: [
        chip('c-addN2', 'Add $\\ce{N2}$', { x: 96, y: 9 }),
        chip('c-addNH3', 'Add $\\ce{NH3}$', { x: 128, y: 9 }),
        chip('c-expand', 'Expand', { x: 96, y: 26 }),
        chip('c-helium', 'Add helium', { x: 128, y: 26 })
      ],
      fixtures: [
        vesselFixture('q', { x: 36, y: 30 }, { ...HABER, window: false, w: 66, dials: {}, title: 'Vessel: $\\ce{N2 + 3 H2 <=> 2 NH3}$' })
      ],
      zones: {
        trays: [
          { id: 'more', label: 'Makes more $\\ce{NH3}$', at: { x: 84, y: 49 }, size: { w: 25, h: 21 }, cell: 24, cellH: 10 },
          { id: 'same', label: 'No shift', at: { x: 110, y: 49 }, size: { w: 25, h: 21 }, cell: 24, cellH: 10 },
          { id: 'less', label: 'Makes less $\\ce{NH3}$', at: { x: 136, y: 49 }, size: { w: 25, h: 21 }, cell: 24, cellH: 10 }
        ]
      }
    }),
    hints: [
      'Look at the reaction $\\ce{N2 + 3 H2 <=> 2 NH3}$ and the $Q/K$ scale on the vessel.',
      'For each change, check whether $Q$ drops below $K$, rises above $K$, or stays equal to $K$.',
      'Use $\\ce{N2 + 3 H2 <=> 2 NH3}$ (4 gas molecules $\\to$ 2) to see which way each change shifts $Q$.'
    ],
    check(state) {
      const t = state.table;
      if (PICKS.some(p => !['more', 'same', 'less'].includes(whereIs(t, p.id)))) return { ok: false, notYet: true, msg: 'Place every change card in a tray.' };
      const f = t.fixtures.q;
      const wrong = PICKS.find((_, idx) => whereIs(t, PICKS[idx].id) !== pickKind(f, idx).kind);
      if (!wrong) return { ok: true };
      const idx = PICKS.indexOf(wrong);
      const { res } = pickKind(f, idx);
      return { ok: false, msg: `After "${wrong.label}", $Q = ${fmtQ(res.post.Q)}$ vs $K = ${fmtQ(res.post.K)}$—check which direction brings $Q$ back to $K$.` };
    },
    reward: {
      log: 'The four changes were sorted by which way the vessel shifts.',
      title: "Le Chatelier's Principle",
      body: 'Whenever a disturbance moves $Q$ off $K$, the reaction shifts to bring $Q$ back. That is Le Chatelier\'s principle: a system at equilibrium shifts to counter a disturbance.'
    }
  }
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: "Le Chatelier's Principle",
  body: 'A change that moves $Q$ off $K$ makes a vessel at equilibrium shift until $Q$ is back on $K$; only a change of temperature moves $K$.'
};

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const runs = (fid, n) => Array.from({ length: n }, () => ({ run: fid }));
const sortAll = (override = {}) => PICKS.map(p => put(p.id, `tray:${override[p.id] || p.want}`));

export const SOLUTIONS = [
  [dial('ans', 'value', 2), dial('v', 'add', 1), ...runs('v', 3)],
  [dial('ans', 'value', 2), dial('v', 'vol', 0.5), ...runs('v', 6)],
  [put('same', 'slot:guess')],
  [dial('v', 'inert', 2), ...runs('v', 3), dial('ans', 'value', 3)],
  [dial('v1', 'temp', 773), dial('v2', 'temp', 398), ...runs('v1', 2), ...runs('v2', 2), dial('ans', 'value', 2)],
  [...runs('v1', 6), ...runs('v2', 6), dial('ans', 'value', 2)],
  [dial('v', 'take', 0.5), ...runs('v', 6), dial('ans', 'value', 2)],
  [...sortAll()]
];

export const MISSES = [
  [dial('ans', 'value', 1), dial('v', 'add', 1), ...runs('v', 3)],
  [dial('ans', 'value', 1), dial('v', 'vol', 0.5), ...runs('v', 6)],
  [],
  [dial('v', 'inert', 2), ...runs('v', 3), dial('ans', 'value', 1)],
  [dial('v1', 'temp', 773), dial('v2', 'temp', 398), ...runs('v1', 2), ...runs('v2', 2), dial('ans', 'value', 4)],
  [...runs('v1', 6), ...runs('v2', 6), dial('ans', 'value', 3)],
  [dial('v', 'take', 0.5), ...runs('v', 6), dial('ans', 'value', 1)],
  [...sortAll({ 'c-helium': 'more', 'c-addN2': 'same' })]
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
