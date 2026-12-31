/**
 * Unit 8 · Bench 6 — Le Chatelier's Principle (q6-lean)
 *
 * Teeter's pump station, on the pans kit (`table/kits/pans.js`) and its vessel (`pans-stress.js`): a sealed vessel of gas, a graph of the
 * moles of each gas, and a scale that marks Q with a needle and K with a line. Eight stages and TWO clicks: that adding a gas which does not
 * react raises the pressure and so shifts the vessel, and that a catalyst gives more product.
 *
 *   1  add H2 to the settled N2 + 3 H2 <-> 2 NH3 vessel       -> the N2 amount falls (adding H2 lowered Q below K)
 *   2  compress the vessel                                    -> fewer gas molecules at equilibrium
 *   3  PREDICT: argon at a fixed volume                       -> the held model: more gas, more pressure, so it shifts
 *   4  TEST: argon in the vessel at equilibrium               -> the partial pressure of every reacting gas, and Q, do not move
 *   5  heat two vessels                                       -> only temperature changes K (endo rises, exo falls)
 *   6  iron powder in a vessel mixed from N2 and H2           -> the same end, sooner (a catalyst changes the rate, not K)
 *   7  take NH3 out of the vessel at equilibrium              -> it makes some back but reaches equilibrium with less than before
 *   9  sort four new changes by which way the vessel shifts   -> a vessel at equilibrium shifts until Q is back on K (Le Chatelier)
 *
 * Simulation: ideal gases, K(T) from the van 't Hoff relation with a constant dH, every amount moving at one rate (`engine/eqdata.js`).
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
import { matterTable, plaqueFixture, stmt } from '../../table/kits/matter.js';
import { traceFixture, traceRead } from '../../table/kits/matter-trial.js';
export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bcatalysts?\b/i, introducedAt: 6 },
  { term: /\bLe Chatelier\b/i, introducedAt: 9 }
];

export const BUILDS_ON = ['unit08/q3-q'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const QUEST_KEY = 'unit08/q6-lean';

const GUESS = {
  more: 'More $\\ce{NH3}$, because the extra gas raises total pressure',
  less: 'Less $\\ce{NH3}$, because the extra gas takes up volume',
  same: 'The same $\\ce{NH3}$, because the extra gas changes none of the reacting gases\' pressures'
};
const SHORT = { more: 'more $\\ce{NH3}$', less: 'less $\\ce{NH3}$', same: 'the same $\\ce{NH3}$' };

/** N2 + 3 H2 <-> 2 NH3 at 673 K in a liter, from one mole of N2 and three of H2. */
const MIX = { N2: 1, H2: 3 };
const HABER = { rxn: 'haber', mix: MIX, V0: 1, T0: 673, axis: [-7, -1], addSp: 'H2', takeSp: 'NH3', title: 'Vessel: $\\ce{N2 + 3 H2 <=> 2 NH3}$' };
const NO2 = { rxn: 'n2o4', mix: { N2O4: 0.04 }, V0: 1, T0: 298, axis: [-3, 4], unit: 0.0025, title: 'Vessel 2: $\\ce{N2O4 <=> 2 NO2}$' };

const UP = ['Rises', 'Falls', 'No change', ' '];
const SAME3 = ['Same', 'Less', 'More', ' '];
const COUNT = ['More than before', 'Fewer than before', 'The same as before', ' '];

/** The four unseen changes of stage 9. */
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

/** Stage 8: [N2, H2, NH3] before 10 min (`a`), just after (`b`) and at the new equilibrium (`c`). Every shift keeps 1 : 3 : 2, and in A and B the ratio NH3²/(N2·H2³) comes back to 4.5. */
export const VESSELS = [
  { name: 'A', why: 'add', a: [0.5, 1, 1.5], b: [0.5, 1.8, 1.5], c: [0.335, 1.305, 1.83], saw: 'one curve jumps upward and the other two do not.' },
  { name: 'B', why: 'halve', a: [0.5, 1, 1.5], b: [1, 2, 3], c: [0.818, 1.454, 3.364], saw: 'all three curves double at the same moment.' },
  { name: 'C', why: 'heat', a: [0.5, 1, 1.5], b: [0.5, 1, 1.5], c: [0.75, 1.75, 1], saw: 'no curve jumps, and $\\ce{NH3}$ slowly falls.' }
];
const EVENTS = [{ id: 'halve', words: 'Volume was halved' }, { id: 'heat', words: 'Vessel was heated' }, { id: 'argon', words: 'Argon was added' }, { id: 'add', words: 'H₂ was added' }];
const line = (v, k) => [[0, v.a[k]], [10, v.a[k]], ...Array.from({ length: 41 }, (_, i) => { const t = i / 2; return [10.001 + t, v.c[k] + (v.b[k] - v.c[k]) * Math.exp(-0.35 * t)]; })].filter(q => q[0] <= 30.01);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-add',
    title: 'Adding $\\ce{H2}$',
    briefing: {
      speaker: 'Vess',
      body: 'Bench 3 showed that a mixture shifts whenever $Q$ does not equal $K$. Predict what happens to $\\ce{N2}$ when extra $\\ce{H2}$ is added, then test it.',
      parts: [
        {
          title: 'Disturbing Equilibrium',
          body: 'Bench 3 showed that a mixture shifts whenever $Q$ does not equal $K$. Here $\\ce{N2 + 3 H2 <=> 2 NH3}$ is already settled, with $Q = K$ on the scale.'
        },
        {
          title: 'Adding One Reactant',
          body: 'Because $\\ce{H2}$ sits on the bottom of $Q = \\frac{P_{\\ce{NH3}}^2}{P_{\\ce{N2}} P_{\\ce{H2}}^3}$, adding $\\ce{H2}$ (in moles) changes $Q$. Predict what happens to $\\ce{N2}$, add $\\ce{H2}$, and press "Run".'
        }
      ]
    },
    prompt: 'After $\\ce{H2}$ is added to the vessel at equilibrium, what happens to the amount of $\\ce{N2}$?',
    widget,
    table: pansTable({
      fixtures: [
        { ...vesselFixture('v', { x: 58, y: 31 }, { ...HABER, w: 108, rates: false, touch: true, answer: { target: 'ans', watch: 'N2', higher: 1, same: 3, lower: 2 }, dials: { add: { name: 'H₂', max: 2, step: 0.5 } } }), props: { ...vesselFixture('v', { x: 58, y: 31 }, { ...HABER, w: 108, rates: false, touch: true, answer: { target: 'ans', watch: 'N2', higher: 1, same: 3, lower: 2 }, dials: { add: { name: 'H₂', max: 2, step: 0.5 } } }).props, gate: { fixtureDial: 'ans', dial: 'value', start: 4 }, gateMsg: 'Tap the graph or answer box to commit your prediction first, then press "Run".' } },
        choiceFixture('ans', '$\\ce{N2}$ amount', { x: 58, y: 70 }, { options: UP, start: 4, w: 96, plates: [1, 2, 3] })
      ]
    }, { w: 116, h: 78 }),
    hints: [
      'Look at $Q$ and the $\\ce{N2}$ line on the graph after adding $\\ce{H2}$ and pressing "Run".',
      'Watch where $Q$ jumps relative to $K$ after $\\ce{H2}$ goes in, then follow the $\\ce{N2}$ line.',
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
      body: 'Adding $\\ce{H2}$ made $Q$ smaller than $K$. The vessel then made more $\\ce{NH3}$, which used up $\\ce{N2}$, until $Q$ was equal to $K$ again.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-squeeze',
    title: 'Compressing the Vessel',
    briefing: {
      speaker: 'Vess',
      body: 'Cutting a gas vessel\'s volume in half doubles the pressure of every gas inside. Because $\\ce{N2 + 3 H2 <=> 2 NH3}$ has 4 gas molecules on the left and 2 on the right, halving the volume changes $Q$.',
      parts: [
        {
          title: 'Another Way to Move $Q$',
          body: 'Stage 1 moved $Q$ by adding a reactant gas. Compressing the vessel with the piston also changes gas pressures without adding any moles.'
        },
        {
          title: 'Four Gas Molecules vs. Two',
          body: 'Halving the volume doubles every gas pressure. In $Q = \\frac{P_{\\ce{NH3}}^2}{P_{\\ce{N2}} P_{\\ce{H2}}^3}$, the top changes by $2^2 = 4$ and the bottom by $2 \\times 2^3 = 16$; drag the piston and watch $Q$.'
        }
      ]
    },
    prompt: 'After compressing the vessel and letting it reach equilibrium, does it hold more, fewer, or the same number of gas molecules?',
    widget,
    table: pansTable({
      fixtures: [
        { ...vesselFixture('v', { x: 66, y: 31 }, { ...HABER, w: 124, rates: false, touch: true, dials: { vol: { min: 0.5, max: 1, step: 0.25, value: 1 } } }), props: { ...vesselFixture('v', { x: 66, y: 31 }, { ...HABER, w: 124, rates: false, touch: true, dials: { vol: { min: 0.5, max: 1, step: 0.25, value: 1 } } }).props, gate: { fixtureDial: 'ans', dial: 'value', start: 4 }, gateMsg: 'Set Gas molecules to commit your prediction first, then press "Run".' } },
        selectorFixture('ans', 'Gas molecules', { x: 66, y: 78 }, { options: COUNT, start: 4, w: 96, list: true })
      ]
    }, { w: 132, h: 92 }),
    hints: [
      'Look at the total molecule count in the particle view before and after compressing.',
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
      body: 'Halving the volume dropped $Q$ below $K$, so the vessel made more $\\ce{NH3}$. Turning four gas molecules into two lowered the total count.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-predict',
    title: 'Argon in the Vessel',
    choice: { slot: 'guess', options: ['more', 'less', 'same'] },
    predict: true,
    briefing: {
      speaker: 'Vess',
      body: 'Stage 2 raised pressure by shrinking the volume, which shifted the reaction. Now raise total pressure a different way by adding unreactive argon gas while keeping the volume fixed.'
    },
    prompt: 'Predict: If argon (an unreactive gas) is added at fixed volume, what happens to the amount of $\\ce{NH3}$?',
    widget,
    table: pansTable({
      pieces: [note('more', GUESS.more, { x: 24, y: 12 }), note('less', GUESS.less, { x: 71, y: 12 }), note('same', GUESS.same, { x: 118, y: 12 })],
      fixtures: [clipFixture('clip', { x: 46, y: 48 }, 'gasadd', { title: 'A gas with a gas added', w: 84, h: 40 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 116, y: 48 }, size: { w: 44, h: 16 } }] }
    }, { w: 142, h: 76 }),
    hints: [
      'Look at the argon gas animation and notice that the vessel walls stay fixed.',
      'Think about whether adding argon changes the individual pressures of $\\ce{N2}$, $\\ce{H2}$, or $\\ce{NH3}$.',
      'Decide if an unreactive gas at fixed volume changes $Q$ for the reacting gases.'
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
    briefing: {
      speaker: 'Vess',
      body: 'Each gas in a mixture has its own partial pressure, set only by its moles, the vessel volume, and the temperature. Add argon, press "Run", and watch both total pressure and $Q$.'
    },
    get prompt() {
      const g = recall(QUEST_KEY);
      return g && SHORT[g] ? `You predicted ${SHORT[g]}. After argon is added, what happens to the amount of $\\ce{NH3}$?` : 'After argon is added, what happens to the amount of $\\ce{NH3}$?';
    },
    widget,
    table: pansTable({
      fixtures: [
        vesselFixture('v', { x: 58, y: 31 }, { ...HABER, w: 108, rates: false, cap2: 'pressure', touch: true, answer: { target: 'ans', watch: 'NH3', higher: 1, same: 3, lower: 2 }, dials: { inert: { max: 2, step: 0.5 } } }),
        choiceFixture('ans', '$\\ce{NH3}$ amount', { x: 58, y: 70 }, { options: UP, start: 4, w: 96, plates: [1, 2, 3] })
      ]
    }, { w: 116, h: 78 }),
    hints: [
      'Look at $Q$, total pressure, and the $\\ce{NH3}$ line after adding argon and pressing "Run".',
      'Compare total pressure, $Q$, and the $\\ce{NH3}$ line before and after adding argon.',
      'Check whether adding argon moved $Q$ off the $K$ line.'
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
        body: `${verdict}Argon raised total pressure, but each reacting gas kept the same partial pressure, so $Q$ stayed equal to $K$.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-heat',
    title: 'Heating Two Vessels',
    briefing: {
      speaker: 'Vess',
      body: 'An exothermic reaction releases heat (like $\\ce{NH3}$ forming), while an endothermic reaction absorbs heat (like $\\ce{NO2}$ forming). Heat both vessels and watch how $K$ itself changes.',
      parts: [
        {
          title: 'Heat In or Heat Out',
          see: 'exo-endo',
          body: 'An exothermic reaction releases heat as products form ($\\ce{N2 + 3 H2 <=> 2 NH3 + heat}$). An endothermic reaction absorbs heat as products form ($\\ce{N2O4 + heat <=> 2 NO2}$).'
        },
        {
          title: 'Temperature Changes $K$',
          body: 'Unlike concentration or volume, temperature changes $K$ itself (shown beside temperature in kelvin, K) toward the heat-absorbing side. Heat both vessels and compare $K$ and the product lines.'
        }
      ]
    },
    prompt: 'Which reaction makes more product when it is heated?',
    widget,
    table: pansTable({
      fixtures: [
        pickable(vesselFixture('v1', { x: 37, y: 33 }, { ...HABER, rates: false, window: false, w: 69, title: 'Vessel 1: $\\ce{N2 + 3 H2 <=> 2 NH3}$', touch: true, dials: { temp: { min: 673, max: 773, step: 25 } } }), 1, 'ans'),
        pickable(vesselFixture('v2', { x: 109, y: 33 }, { ...NO2, rates: false, window: false, w: 69, touch: true, dials: { temp: { min: 298, max: 398, step: 25 } } }), 2, 'ans'),
        choiceFixture('ans', 'Makes more product when heated', { x: 73, y: 73 }, { options: ['Vessel 1', 'Vessel 2', 'Both vessels', 'Neither vessel', ' '], start: 5, w: 96, plates: [1, 2, 3, 4] })
      ]
    }, { w: 146, h: 82 }),
    hints: [
      'Tap the temperature control on both vessels and press "Run" to watch each product curve.',
      'Compare the $K$ value and product line in Vessel 1 and Vessel 2 before and after heating.',
      'Heating favors the direction that absorbs heat (endothermic), so check which reaction absorbs heat going forward.'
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
      body: 'Heating raised $K$ for $\\ce{N2O4 <=> 2 NO2}$ because its forward step absorbs heat, making more $\\ce{NO2}$. It lowered $K$ for the $\\ce{NH3}$ reaction, which releases heat going forward.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-powder',
    title: 'Iron Powder',
    briefing: {
      speaker: 'Vess',
      body: 'Industry makes $\\ce{NH3}$ over solid iron powder. Run both identical vessels until they flatten to see whether iron powder changes the final $\\ce{NH3}$ amount or only the time to reach it.',
      parts: [
        {
          title: 'Same Start, With Iron Powder',
          body: 'Stage 5 showed temperature can change $K$ and shift the final amounts. Does adding solid iron powder change how much $\\ce{NH3}$ forms at equilibrium, or only how fast?'
        },
        {
          title: 'Compare Both Vessels',
          body: 'Vessel 1 and Vessel 2 hold the exact same $\\ce{N2}$ and $\\ce{H2}$ at the same temperature. Keep pressing "Run" on both until both graphs flatten, then compare.'
        }
      ]
    },
    prompt: 'What does adding iron powder change?',
    widget,
    table: pansTable({
      fixtures: [
        vesselFixture('v1', { x: 37, y: 31 }, { ...HABER, rates: false, settled: false, window: false, w: 69, dials: {}, title: 'Vessel 1: without iron powder' }),
        vesselFixture('v2', { x: 109, y: 31 }, { ...HABER, rates: false, settled: false, window: false, w: 69, dials: {}, catalyst: true, title: 'Vessel 2: with iron powder' }),
        selectorFixture('ans', 'The iron powder changes', { x: 73, y: 76 }, { options: ['The final NH₃ amount', 'Time to equilibrium', 'Both of those', 'Neither of those', ' '], start: 5, w: 92, list: true })
      ]
    }, { w: 146, h: 92 }),
    hints: [
      'Look at both the final $\\ce{NH3}$ levels and the times to equilibrium on Vessel 1 and Vessel 2.',
      'Compare the final $\\ce{NH3}$ amounts and how many seconds each vessel took to settle.',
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
      body: 'Both vessels reached the same $\\ce{NH3}$ amount, but Vessel 2 got there five times faster. Iron powder is a catalyst: it speeds up both directions equally without changing $K$.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-take',
    title: 'Taking $\\ce{NH3}$ Out',
    briefing: {
      speaker: 'Vess',
      body: 'In Stage 1, adding a reactant lowered $Q$ below $K$. Removing a product ($\\ce{NH3}$) also lowers $Q$ below $K$, so test whether the vessel replaces all the removed $\\ce{NH3}$ or only part of it.',
      parts: [
        {
          title: 'Removing a Product',
          body: 'In Stage 1, adding reactant made $Q$ smaller than $K$. Removing a product ($\\ce{NH3}$) from the top of $Q$ also changes $Q$ relative to $K$.'
        },
        {
          title: 'Does It Replace Everything?',
          body: 'Tap "take out $\\ce{NH3}$" and press "Run". Compare the new settled $\\ce{NH3}$ line with its dashed starting level to see if all of it comes back.'
        }
      ]
    },
    prompt: 'After removing some $\\ce{NH3}$, how does the new equilibrium amount of $\\ce{NH3}$ compare with before?',
    widget,
    table: pansTable({
      fixtures: [
        vesselFixture('v', { x: 58, y: 31 }, { ...HABER, w: 108, rates: false, touch: true, answer: { target: 'ans', watch: 'NH3', higher: 3, same: 1, lower: 2 }, dials: { take: { name: 'NH₃', max: 0.5, step: 0.25 } } }),
        choiceFixture('ans', '$\\ce{NH3}$ amount', { x: 58, y: 70 }, { options: SAME3, start: 4, w: 96, plates: [1, 2, 3] })
      ]
    }, { w: 116, h: 78 }),
    hints: [
      'Look at the $\\ce{NH3}$ line relative to its dashed level after removing $\\ce{NH3}$ and pressing "Run".',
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
      body: 'Removing $\\ce{NH3}$ dropped $Q$ below $K$, so the vessel made more $\\ce{NH3}$, though less than was removed. Draining product continuously keeps a reaction making more.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-read',
    title: 'What Was Done to It?',
    briefing: {
      speaker: 'Vess',
      body: 'Each graph follows the same reaction. Something was done to the vessel at 10 minutes, and the curves show what happened next.',
      parts: [
        { title: 'Reading Backward', body: 'So far you made a change and watched the vessel. Now you see only the graph, and you work out what the change was.' },
        { title: 'Jumps and Bends', body: 'Look at the moment of the change first. A concentration that jumps was changed directly. One that only starts to bend is changing because the reaction is shifting.' }
      ]
    },
    prompt: 'What was done to each vessel at 10 minutes?',
    widget,
    table: matterTable({
      layout: 'as-drawn', bounds: { w: 142, h: 103 }, recorder: { at: { x: 139, y: 2.4 }, size: { w: 5, h: 3.4 } },
      pieces: EVENTS.map((e, i) => stmt(e.id, e.words, { x: 24 + (i % 2) * 38, y: 80 + Math.floor(i / 2) * 15 })),
      fixtures: [
        traceFixture('graph', { x: 49, y: 35 }, {
          title: 'Concentration against time', dialLabel: 'Vessel', runLabel: 'Play', w: 94, h: 66,
          x: { min: 0, max: 30, step: 10, label: 'Time (min)' }, y: { min: 0, max: 4, step: 1, label: 'Concentration (mol/L)' },
          runs: VESSELS.map(v => ({ name: v.name, alone: true, tag: 'NH₃', at: [1, v.a[2]], pts: line(v, 2), also: [{ pts: line(v, 1), tag: 'H₂', at: [1, v.a[1]] }, { pts: line(v, 0), tag: 'N₂', at: [1, v.a[0]] }] }))
        }),
        plaqueFixture('eq', 'In every vessel', { x: 119, y: 83 }, ['$\\ce{N2 + 3 H2 <=> 2 NH3}$', '$\\Delta H = -92\\text{ kJ}$'], { w: 42, h: 22 })
      ],
      zones: { slots: VESSELS.map((v, i) => ({ id: `v${v.name}`, label: `Vessel ${v.name}`, at: { x: 119, y: 14 + i * 19 }, size: { w: 38, h: 12 } })) }
    }),
    hints: [
      'Play each graph and look only at the moment the curves break.',
      'Compare how many curves jump at once: one, all three, or none.',
      'If nothing jumps, no gas was added or removed, so something else set the reaction moving.'
    ],
    check(state) {
      const t = state.table; const got = VESSELS.map(v => Object.values(t.pieces).find(p => p.zone === `slot:v${v.name}`));
      if (got.some(p => !p)) return { ok: false, notYet: true, msg: 'Place a change beside every vessel.' };
      if (!traceRead(t, 'graph').all) return { ok: false, notYet: true, msg: 'Play all three graphs first.' };
      const k = VESSELS.findIndex((v, i) => got[i].id !== v.why); if (k < 0) return { ok: true };
      return { ok: false, msg: `In vessel ${VESSELS[k].name}, ${VESSELS[k].saw}` };
    },
    reward: {
      log: 'One curve jumped, all three jumped, or none did: each pattern names its change.',
      title: 'The Break Tells You',
      body: 'Adding a gas made one curve jump, and halving the volume doubled all three at once. Heating made no curve jump, and the reaction shifted toward $\\ce{N2}$ and $\\ce{H2}$ because forming $\\ce{NH3}$ releases heat.'
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's8-shift',
    title: 'Which Way Will It Shift?',
    briefing: {
      speaker: 'Vess',
      body: 'Whenever a disturbance moves $Q$ off $K$, the reaction shifts to restore $Q = K$. That rule is Le Chatelier\'s principle; now sort these four new disturbances for $\\ce{N2 + 3 H2 <=> 2 NH3}$.',
      parts: [
        {
          title: 'One Rule for Every Disturbance',
          see: 'le-chatelier-bounce',
          body: 'In Stages 1 to 7, every shift happened because a disturbance moved $Q$ away from $K$ (or changed $K$ itself). That rule is called Le Chatelier\'s principle.'
        },
        {
          title: 'Sorting Four New Changes',
          body: 'For each change card, check how it changes $Q$ compared to $K$ for $\\ce{N2 + 3 H2 <=> 2 NH3}$ (4 gas molecules on the left, 2 on the right). Sort all four cards into trays.'
        }
      ]
    },
    prompt: 'Sort each change by how it shifts the vessel at equilibrium.',
    widget,
    table: pansTable({
      pieces: [
        chip('c-addN2', 'Add $\\ce{N2}$', { x: 92, y: 12 }),
        chip('c-addNH3', 'Add $\\ce{NH3}$', { x: 124, y: 12 }),
        chip('c-expand', 'Expand', { x: 92, y: 26 }),
        chip('c-helium', 'Add helium', { x: 124, y: 26 })
      ],
      fixtures: [
        vesselFixture('q', { x: 36, y: 39 }, { ...HABER, window: false, w: 68, dials: {}, title: 'Vessel: $\\ce{N2 + 3 H2 <=> 2 NH3}$' })
      ],
      zones: {
        trays: [
          { id: 'more', label: 'Makes more $\\ce{NH3}$', at: { x: 84, y: 56 }, size: { w: 23, h: 24 }, cell: 22, cellH: 10 },
          { id: 'same', label: 'No shift', at: { x: 109, y: 56 }, size: { w: 23, h: 24 }, cell: 22, cellH: 10 },
          { id: 'less', label: 'Makes less $\\ce{NH3}$', at: { x: 134, y: 56 }, size: { w: 23, h: 24 }, cell: 22, cellH: 10 }
        ]
      }
    }, { w: 148, h: 82 }),
    hints: [
      'Look at the reaction $\\ce{N2 + 3 H2 <=> 2 NH3}$ and the $Q/K$ scale on the vessel.',
      'For each change, check whether $Q$ drops below $K$, rises above $K$, or stays equal to $K$.',
      'Use $\\ce{N2 + 3 H2 <=> 2 NH3}$ (4 gas molecules $\\to$ 2) to decide which direction brings $Q$ back to $K$.'
    ],
    check(state) {
      const t = state.table;
      if (PICKS.some(p => !['more', 'same', 'less'].includes(whereIs(t, p.id)))) return { ok: false, notYet: true, msg: 'Place every change card in a tray.' };
      const f = t.fixtures.q;
      const wrong = PICKS.find((_, idx) => whereIs(t, PICKS[idx].id) !== pickKind(f, idx).kind);
      if (!wrong) return { ok: true };
      const idx = PICKS.indexOf(wrong);
      const { res } = pickKind(f, idx);
      return { ok: false, msg: `After "${wrong.label}", $Q = ${fmtQ(res.post.Q).replace('e−', ' \\times 10^{-').replace(/e(-?\d+)$/, ' \\times 10^{$1}')}${/e/.test(fmtQ(res.post.Q)) ? '}' : ''}$ vs $K = ${fmtQ(res.post.K).replace('e−', ' \\times 10^{-').replace(/e(-?\d+)$/, ' \\times 10^{$1}')}${/e/.test(fmtQ(res.post.K)) ? '}' : ''}$, so check which direction brings $Q$ back to $K$.` };
    },
    reward: {
      log: 'The four changes were sorted by which way the vessel shifts.',
      title: "Le Chatelier's Principle",
      body: 'Each disturbance that moved $Q$ off $K$ caused a shift to bring $Q$ back to $K$. That is Le Chatelier\'s principle.'
    }
  }
];

/** The quest's closing card, shown only where a quest has no story animation yet. */
export const DEBRIEF = {
  title: "Le Chatelier's Principle",
  body: 'A change that moves $Q$ off $K$ makes a vessel shift until $Q = K$ again. Only temperature changes $K$.'
};

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const runs = (fid, n) => Array.from({ length: n }, () => ({ run: fid }));
const sortAll = (override = {}) => PICKS.map(p => put(p.id, `tray:${override[p.id] || p.want}`));

const playAll = [1, 2, 3].flatMap(v => [dial('graph', 'pick', v), { run: 'graph' }]);

export const SOLUTIONS = [
  [dial('ans', 'value', 2), dial('v', 'add', 1), ...runs('v', 3)],
  [dial('ans', 'value', 2), dial('v', 'vol', 0.5), ...runs('v', 6)],
  [put('same', 'slot:guess')],
  [dial('v', 'inert', 2), ...runs('v', 3), dial('ans', 'value', 3)],
  [dial('v1', 'temp', 773), dial('v2', 'temp', 398), ...runs('v1', 2), ...runs('v2', 2), dial('ans', 'value', 2)],
  [...runs('v1', 6), ...runs('v2', 6), dial('ans', 'value', 2)],
  [dial('v', 'take', 0.5), ...runs('v', 6), dial('ans', 'value', 2)],
  [...playAll, ...VESSELS.map(v => put(v.why, `slot:v${v.name}`))],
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
  [...playAll, put('halve', 'slot:vA'), put('add', 'slot:vB'), put('heat', 'slot:vC')],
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
