/**
 * Unit 14 · Bench 5 — Half Gone, Then Half Again (q5-half-gone)
 *
 * The cask vault in Cinder Halo's fifth crater, on the nuke kit. Eight stages and ONE click: the belief that two half-lives make a whole,
 * so the sample is all gone. The decaying grid answers it: in the second eight days half of the nuclei STILL THERE decay, so a quarter
 * is left, then an eighth. The bench carries the AP's one nuclear statement: radioactive decay is first order, its half-life is the same
 * for any amount, ln of what is left falls in a straight line, and t½ = 0.693 / k.
 *
 *   1  256 iodine-131 nuclei on a clock                               -> 8 days to half: the half-life
 *   2  PREDICT: how much is left after 16 days?
 *   3  TEST: run the clock to 16 days                                 -> a quarter
 *   4  256 nuclei and 64 on one clock                                 -> both halve in 8 days
 *   5  how many of 256 are left after 40 days (typed, past the clock) -> 8
 *   6  the rate constant (typed; worked case in the briefing)        -> 0.0866 per day
 *   7  a bone counting an eighth of a living bone's carbon-14 (typed)  -> 17,190 years: radiocarbon dating
 *   8  SEALED: an unlabelled vial's count rate over hours              -> technetium-99m
 *
 * This quest pays no XP.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { nukeTable, ndecayFixture, decayRead, nchoiceFixture, chosenIndex, nleadFixture, note, plaqueFixture, nactiveFixture, npartwayFixture, ACTIVITY, PART_DAYS, HALF_I } from '../../table/kits/nuke.js';
import { TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';
import { judgeNumber } from '../bench-checks.js';
import { commas } from '../../table/kits/nuke-draw.js';
import { C14_LIVING } from '../../engine/nucdata.js';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bhalf-li(fe|ves)\b/i, introducedAt: 1 },
  { term: /\brate constant\b/i, introducedAt: 5 },
  { term: /\bradiocarbon dating\b/i, introducedAt: 6 },
  { term: /\bactivity\b/i, introducedAt: 8 }
];

/** Radioactive decay and count rate (bench 1); first order, half-life and the rate constant (Quicklight `q3-time`). */
export const BUILDS_ON = ['unit14/q1-still-warm', 'unit11/q3-time'];

const SPEAKER = 'Vess';
const QUEST_KEY = 'unit14/q5-half-gone';
const GUESS = { 'g-none': 'none', 'g-quarter': 'a quarter', 'g-half': 'a half' };
const widget = { type: 'table', label: 'The bench' };
const I131 = 8.02;

export function toolNoteFor() { return null; }

const inSlot = (state, slot) => Object.values(state.table.pieces).find(p => p.zone === `slot:${slot}`) || null;
const iodine = ({ at = { x: 60, y: 31 }, ...o } = {}) => ndecayFixture('grid', at, { grids: [{ N0: 256, seed: 7 }], half: I131, unit: 'day', max: 24, plot: 'count', title: 'Iodine-131', parent: 'iodine-131', daughter: 'xenon-131', emit: 'beta', ...o });

/** Slips a student makes on the typed stages, each refused with a reason. */
export const SLIPS = { 5: [5.55, 0.125, 11.6, 0.693, 8, 0.0625], 6: [5730, 11460, 45840, 22920, 2865] };

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-half',
    title: 'Half the Nuclei',
    briefing: { speaker: SPEAKER, body: 'Each radioactive nucleus has the same chance of decaying on any day, regardless of its age. The grid shows 256 iodine-131 nuclei on one clock.' },
    prompt: 'On which day have half of the iodine-131 nuclei decayed?',
    widget,
    table: nukeTable({ pieces: [], fixtures: [iodine({ bigStep: 4, at: { x: 59, y: 36 }, w: 112, h: 68 })] }, { w: 118, h: 72 }),
    hints: [
      'Look at the remaining count under the iodine-131 grid as the clock advances.',
      'Watch the remaining count under the grid compared with the starting 256.',
      'Stop the clock on the day 128 nuclei remain, then press Submit.'
    ],
    check(state) {
      const r = decayRead(state.table, 'grid');
      if (!r.t) return { ok: false, notYet: true, msg: 'Advance the clock first.' };
      if (r.t === 8) return { ok: true };
      return { ok: false, msg: `On day ${r.t}, ${r.left[0]} of 256 nuclei remain (${r.left[0] > 128 ? 'more' : 'less'} than half, 128).` };
    },
    reward: { log: 'Iodine-131: 128 of 256 left after 8 days.', title: 'Half-Life', model: { type: 'cinderhalo-scene', scene: 'halve-1' }, body: 'Eight days: 128 of 256 nuclei remain. The time it takes for half of a radioactive sample to decay is its half-life.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'Two Half-Lives',
    choice: { slot: 'guess', options: ['g-none', 'g-quarter', 'g-half'] },
    predict: true,
    prompt: 'Predict: If half of the iodine-131 remains after 8 days, how much do you expect remains after 16 days?',
    widget,
    table: nukeTable({
      layout: 'as-drawn',
      pieces: [note('g-none', 'None', { x: 16, y: 56 }), note('g-quarter', 'A quarter', { x: 42, y: 56 }), note('g-half', 'Still half', { x: 68, y: 56 })],
      fixtures: [nleadFixture('lead', { x: 54, y: 33 }, { scene: 'half', w: 102, h: 62 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 94, y: 56 }, size: { w: 24, h: 11 } }] }
    }, { w: 108, h: 66 }),
    hints: [
      'There is no wrong prediction, so choose how much iodine-131 you expect after 16 days.',
      'Remember that half of the 256 nuclei decayed during the first 8 days.',
      'Decide whether the next 8 days remove the same number of nuclei or the same fraction.'
    ],
    check(state) {
      if (!inSlot(state, 'guess')) return { ok: false, notYet: true, msg: 'Choose a prediction.' };
      return { ok: true };
    },
    onClear(state) {
      const card = inSlot(state, 'guess');
      if (card) remember(QUEST_KEY, card.id);
    },
    reward: { log: 'Prediction recorded.', title: 'Prediction Recorded', body: 'Run the iodine-131 clock to day 16 on the next bench to test your prediction.' }
  },

  /* ---------------------------------------------------------------- 3 */
  (() => {
    const guess = () => GUESS[recall(QUEST_KEY)];
    return {
      id: 's3-sixteen',
      title: 'Sixteen Days',
      get prompt() { const g = guess(); return `How much iodine-131 remains after 16 days?${g ? ` You predicted ${g}.` : ''}`; },
      widget,
      table: nukeTable({ pieces: [], fixtures: [iodine({ bigStep: 8, w: 114, h: 41, at: { x: 61, y: 22.5 } }), nchoiceFixture('ans', 'After 16 days', { x: 61, y: 58.5 }, { options: ['None (0 of 256)', 'A quarter (64 of 256)', 'A half (128 of 256)'], w: 114 })] }, { w: 122, h: 74 }),
      hints: [
        'Look at the remaining nuclei in the grid and on the graph at day 16.',
        'Compare how many nuclei remain at day 16 with day 8.',
        'The second 8 days cut the remaining 128 nuclei in half, not the original 256.'
      ],
      check(state) {
        const pick = chosenIndex(state.table, 'ans');
        if (!pick) return { ok: false, notYet: true, msg: 'Tap one of the three choices.' };
        const r = decayRead(state.table, 'grid');
        if (r.t < 16) return { ok: false, notYet: true, msg: 'Run the clock to day 16 first to see how many nuclei remain.' };
        if (pick === 2) return { ok: true };
        return { ok: false, msg: pick === 1 ? 'At day 16, 64 of 256 nuclei remain (one quarter of the start).' : 'Day 8 left 128 nuclei, and day 16 leaves 64 (one quarter of 256).' };
      },
      get reward() {
        const g = guess();
        return {
          log: 'Iodine-131: 64 of 256 left after 16 days.',
          title: 'Half Again',
          model: { type: 'cinderhalo-scene', scene: 'halve-2' },
          body: `A quarter.${g ? ` You predicted ${g}.` : ''} Each half-life halves whatever is left, not the starting amount: 256 becomes 128, then 64.`
        };
      }
    };
  })(),

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-amount',
    title: 'Big Sample, Small Sample',
    prompt: 'Which takes longer to lose half its nuclei: 256 iodine-131 nuclei or 64?',
    widget,
    table: nukeTable({
      pieces: [],
      fixtures: [
        ndecayFixture('grid', { x: 61, y: 22.5 }, { grids: [{ N0: 256, seed: 7, label: '256' }, { N0: 64, seed: 11, label: '64' }], half: I131, unit: 'day', bigStep: 8, max: 24, plot: 'count', title: 'Iodine-131, two samples', parent: 'iodine-131', daughter: 'xenon-131', emit: 'beta', w: 114, h: 41 }),
        nchoiceFixture('ans', 'Takes longer', { x: 61, y: 58.5 }, { options: ['The 256 sample', 'The 64 sample', 'Both take the same time'], w: 114 })
      ]
    }, { w: 122, h: 74 }),
    hints: [
      'Look at both grids and the fraction-left graph as the clock reaches day 8.',
      'Check which day each grid drops to half its starting nuclei.',
      'Every nucleus decays independently with the same odds, so ask whether sample size changes the half-life.'
    ],
    check(state) {
      const pick = chosenIndex(state.table, 'ans');
      if (!pick) return { ok: false, notYet: true, msg: 'Tap one of the three choices.' };
      const r = decayRead(state.table, 'grid');
      if (r.t < 8) return { ok: false, notYet: true, msg: 'Run the clock to day 8 first to compare how fast both grids halve.' };
      if (pick === 3) return { ok: true };
      return { ok: false, msg: 'On day 8, the large grid dropped to 128 of 256 and the small grid dropped to 32 of 64: both halved together.' };
    },
    reward: { log: 'Both samples halve in 8 days.', title: 'The Same Half-Life', model: { type: 'cinderhalo-scene', scene: 'two-samples' }, body: 'Both take 8 days. Half-life depends only on the isotope, not on how much sample you start with.' }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-k',
    title: 'The Rate Constant',
    briefing: {
      speaker: SPEAKER,
      body: 'The rate constant $k$ measures how fast an isotope decays: a larger $k$ means a shorter half-life, linked by $t_{1/2} = \\frac{0.693}{k}$.',
      worked: {
        find: 'the rate constant $k$ of cobalt-60, whose half-life is 5.27 years',
        key: [['t_{1/2}', 'half-life'], ['k', 'rate constant']],
        steps: [
          { tex: 't_{1/2} = \\frac{0.693}{k}', say: 'This rule links the half-life to $k$, but $k$ is stuck on the bottom of the fraction.' },
          { tex: '\\hl{k} \\times t_{1/2} = 0.693', say: 'Multiply both sides by $k$ to lift it out of the bottom.' },
          { tex: 'k = \\frac{0.693}{\\hl{t_{1/2}}}', say: 'Divide both sides by $t_{1/2}$ so $k$ stands alone.' },
          { tex: 'k = \\frac{0.693}{\\hl{5.27\\text{ years}}} = \\hl{0.132}\\text{ per year}', say: 'Put in cobalt-60\'s half-life. Years on the bottom make the unit "per year".' }
        ]
      }
    },
    prompt: 'What is the rate constant $k$ of iodine-131, in per day?',
    widget,
    entry: { id: 'k', label: '$k$, per day', unit: '' },
    table: nukeTable({ pieces: [], fixtures: [iodine({ bigStep: 8, plot: 'count', w: 112, h: 52, at: { x: 59, y: 28 } }), plaqueFixture('ref', 'Rate constant', { x: 59, y: 63 }, ['$t_{1/2} = \\frac{0.693}{k}$'], { w: 112 })] }, { w: 118, h: 72 }),
    hints: [
      'Look at iodine-131\'s half-life on the grid and the formula on the plate.',
      'Use the formula on the plate to solve for $k$.',
      'Rearrange $t_{1/2} = \\frac{0.693}{k}$ the same way as the cobalt-60 example.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'k');
      if (v == null) return { ok: false, notYet: true, msg: 'Type the rate constant in the box.' };
      if (v >= 0.085 && v <= 0.0875 + 1e-9) return { ok: true };
      if (Math.abs(v - 5.55) < 0.05) return { ok: false, msg: 'A longer half-life means a smaller $k$, so divide $0.693$ by the half-life instead of multiplying.' };
      if (Math.abs(v - 0.125) < 0.002) return { ok: false, msg: 'That is $\\frac{1}{8}$; use $0.693$ on top.' };
      if (Math.abs(v - 11.6) < 0.1) return { ok: false, msg: 'That is $\\frac{8}{0.693}$, which is flipped upside down.' };
      if (Math.abs(v - 0.693) < 0.001) return { ok: false, msg: '$0.693$ is the constant in the formula, not $k$.' };
      return { ok: false, msg: `With $k = ${v}$, the half-life would be ${(0.693 / v).toFixed(1)} days, but this grid halves in 8 days.` };
    },
    reward: { log: 'Iodine-131: $k = 0.0866$ per day.', title: 'Rate Constant', body: '$0.0866$ per day ($\\frac{0.693}{8}$). A larger rate constant always means a shorter half-life.',
      math: {
        find: 'the rate constant $k$ of iodine-131, in per day',
        key: [['t_{1/2}', 'half-life'], ['k', 'rate constant']],
        steps: [
          { tex: 't_{1/2} = \\frac{0.693}{k}', say: 'This rule links the half-life to $k$, but $k$ is stuck on the bottom of the fraction.' },
          { tex: '\\hl{k} \\times t_{1/2} = 0.693', say: 'Multiply both sides by $k$ to lift it out of the bottom.' },
          { tex: 'k = \\frac{0.693}{\\hl{t_{1/2}}}', say: 'Divide both sides by $t_{1/2}$ so $k$ stands alone.' },
          { tex: 'k = \\frac{0.693}{\\hl{8\\text{ days}}} = \\hl{0.0866}\\text{ per day}', say: 'Put in iodine-131\'s half-life. Days on the bottom make the unit "per day".' }
        ]
      } }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-carbon',
    title: 'The Carbon Clock',
    briefing: {
      speaker: SPEAKER,
      see: 'carbon-clock',
      body: 'Living wood gives 15.3 carbon-14 counts per minute per gram. Once cut or burned, its carbon-14 halves every 5,730 years.',
      worked: {
        find: 'the age of charred wood counting 7.7 per minute per gram',
        steps: [
          { tex: '\\text{age} = (\\text{half-lives}) \\times 5730\\text{ years}', say: 'Carbon-14 halves every 5,730 years, so count how many times the living count of 15.3 was halved.' },
          { tex: '15.3 \\xrightarrow{\\text{halve}} \\hl{7.7}', say: 'One halving brings 15.3 down to this wood\'s 7.7.' },
          { tex: '\\text{age} = \\hl{1} \\times 5730 = \\hl{5730\\text{ years}}', say: 'One halving is one half-life.' }
        ]
      }
    },
    prompt: 'How old is crater charcoal counting 1.9 per minute per gram?',
    widget,
    entry: { id: 'age', label: 'Age, years', unit: '' },
    table: nukeTable({
      pieces: [],
      fixtures: [
        ndecayFixture('grid', { x: 59, y: 26 }, { grids: [{ N0: 256, seed: 5, label: 'Carbon-14 in charred wood' }], half: 5730, unit: 'year', step: 5730, max: 22920, plot: 'count', rate: C14_LIVING, rateUnit: 'per minute per gram', rateDp: 1, title: 'Carbon-14', parent: 'carbon-14', daughter: 'nitrogen-14', emit: 'beta', w: 112, h: 48 }),
        plaqueFixture('ref', 'Crater wood', { x: 59, y: 61 }, ['Now 1.9, living 15.3 per minute per gram'], { w: 112 })
      ]
    }, { w: 118, h: 72 }),
    hints: [
      'Look at the carbon-14 count rate on the clock as it drops toward 1.9 per minute per gram.',
      'Count how many times 15.3 must be halved to reach 1.9.',
      'Multiply the number of half-lives by 5,730 years.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'age');
      if (v == null) return { ok: false, notYet: true, msg: 'Type the age in years.' };
      if (v >= 16800 && v <= 17500) return { ok: true };
      if (Math.abs(v - 5730) < 100) return { ok: false, msg: 'After 5,730 years (one half-life), the count would be 7.7.' };
      if (Math.abs(v - 11460) < 150) return { ok: false, msg: 'After 11,460 years (two half-lives), the count would be 3.8.' };
      return { ok: false, msg: `After ${commas(v)} years, the count would be ${(C14_LIVING * Math.pow(2, -v / 5730)).toFixed(1)} per minute per gram.` };
    },
    reward: { log: 'The charred wood: three half-lives, about 17,190 years.', title: 'Radiocarbon Dating', body: 'About 17,190 years: 15.3 halves three times (7.7, 3.8, 1.9), giving three half-lives. Measuring age from remaining carbon-14 is radiocarbon dating.',
      math: {
        find: 'the age of the crater charcoal, counting 1.9 per minute per gram',
        steps: [
          { tex: '\\text{age} = (\\text{half-lives}) \\times 5730\\text{ years}', say: 'Carbon-14 halves every 5,730 years, so count how many times the living count of 15.3 was halved.' },
          { tex: '15.3 \\xrightarrow{\\text{halve}} \\hl{7.7} \\xrightarrow{\\text{halve}} \\hl{3.8} \\xrightarrow{\\text{halve}} \\hl{1.9}', say: 'Halve the living count until it reaches the charcoal\'s 1.9.' },
          { tex: '\\text{age} = \\hl{3} \\times 5730 = \\hl{17{,}190\\text{ years}}', say: 'Three halvings are three half-lives.' }
        ]
      } }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-vial',
    title: 'The Unlabelled Vial',
    prompt: 'Which isotope is inside the sealed camp vial?',
    widget,
    table: nukeTable({
      pieces: [],
      fixtures: [
        ndecayFixture('grid', { x: 62, y: 22 }, { grids: [{ N0: 256, seed: 13, label: 'The vial' }], half: 6.01, unit: 'hour', step: 1, bigStep: 6, max: 18, plot: 'count', rate: 1600, title: 'The sealed vial', parent: 'not yet decayed', daughter: 'decayed', emit: null, w: 118, h: 40 }),
        plaqueFixture('ref', 'Half-lives', { x: 32, y: 58 }, ['Fluorine-18: 1.8 hours', 'Technetium-99m: 6.0 hours', 'Iodine-131: 8.0 days'], { w: 57 }),
        nchoiceFixture('ans', 'The vial holds', { x: 92, y: 58 }, { options: ['Iodine-131', 'Technetium-99m', 'Fluorine-18'], w: 57 })
      ]
    }, { w: 124, h: 74 }),
    hints: [
      'Look at how fast the sealed vial\'s count rate drops on the graph.',
      'Find how many hours it takes the count rate to drop from 1,600 to 800.',
      'Match the half-life you measured to the reference list.'
    ],
    check(state) {
      const pick = chosenIndex(state.table, 'ans');
      if (!pick) return { ok: false, notYet: true, msg: 'Tap one of the three choices.' };
      const r = decayRead(state.table, 'grid');
      if (r.t < 2) return { ok: false, notYet: true, msg: 'Advance the clock first to see how fast the count rate drops.' };
      if (pick === 2) return { ok: true };
      return { ok: false, msg: pick === 3 ? 'In 2 hours, the count rate only dropped from 1,600 to about 1,270, not half.' : 'In 6 hours, the count rate already halved to 800, far faster than 8 days.' };
    },
    reward: { log: 'The vial halves every 6 hours: technetium-99m.', title: 'Its Own Signature', model: { type: 'cinderhalo-scene', scene: 'vial-match' }, body: 'Technetium-99m: the count rate halved every 6 hours. Every isotope has its own half-life, which helps identify it.' }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-activity',
    title: 'Decays Each Second',
    briefing: {
      speaker: SPEAKER,
      body: 'A sample\'s activity is the number of its nuclei that decay each second: $kN$, with $k$ in per second.',
      worked: {
        find: 'the activity of $1.00 \\times 10^{9}$ technetium-99m nuclei, half-life $6.01$ hours',
        key: [['k', 'rate constant'], ['N', 'nuclei not yet decayed']],
        steps: [
          { tex: 't_{1/2} = 6.01 \\times 3600 = \\hl{2.16 \\times 10^{4}\\text{ s}}', say: 'Turn the half-life into seconds first.' },
          { tex: 'k = \\frac{0.693}{2.16 \\times 10^{4}} = \\hl{3.20 \\times 10^{-5}\\text{ per second}}', say: 'The rate constant is $\\ln 2$ divided by the half-life.' },
          { tex: 'kN = (3.20 \\times 10^{-5})(1.00 \\times 10^{9}) = \\hl{3.20 \\times 10^{4}}', say: 'Multiply by the number of nuclei for the decays each second.' }
        ]
      }
    },
    prompt: 'How many iodine-131 nuclei decay each second in this vial?',
    widget,
    entry: { id: 'act', label: 'Decays each second', unit: '' },
    table: nukeTable({ pieces: [], fixtures: [nactiveFixture('vial', TYPED_AT)] }, { w: TYPED_BOUNDS.w, h: TYPED_BOUNDS.h }),
    hints: [
      'The vial\'s plate gives the number of nuclei and their half-life.',
      'The half-life is in days, but the question asks about seconds.',
      'Find $k$ in per second from the half-life, then multiply by the nuclei.'
    ],
    check: judgeNumber({
      entry: 'act', want: ACTIVITY, tol: 0.015, none: 'Type the decays each second.', other: 'Find $k$ from the half-life in seconds, then multiply by the number of nuclei.',
      cases: [
        [ACTIVITY * 86400, 'That many decay in the first day. The question asks about one second.', 0.03],
        [ACTIVITY / Math.LN2, 'The rate constant is $\\ln 2$ divided by the half-life, not 1 divided by it.', 0.02],
        [ACTIVITY * 24, 'Check the seconds in a day: a day has 24 hours of 3600 seconds.', 0.02]
      ]
    }),
    reward: {
      log: 'Activity is kN: here 20,000 decays each second.',
      title: 'Activity',
      body: 'About 20,000 nuclei decay each second. The nuclei run down as they decay, so the activity halves every 8.02 days too.',
      math: {
        find: 'the activity of the iodine-131 vial',
        key: [['k', 'rate constant'], ['N', 'nuclei not yet decayed']],
        steps: [
          { tex: 't_{1/2} = 8.02 \\times 86{,}400 = \\hl{6.93 \\times 10^{5}\\text{ s}}', say: 'Turn the half-life into seconds.' },
          { tex: 'k = \\frac{0.693}{6.93 \\times 10^{5}} = \\hl{1.00 \\times 10^{-6}\\text{ per second}}', say: 'Divide $\\ln 2$ by the half-life.' },
          { tex: 'kN = (1.00 \\times 10^{-6})(2.00 \\times 10^{10}) = \\hl{2.00 \\times 10^{4}}', say: 'Multiply by the nuclei in the vial.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-partway',
    title: 'Between Two Half-Lives',
    briefing: {
      speaker: SPEAKER,
      body: 'Halving in steps only reaches whole half-lives. For any other time, use the same first-order law as on Quicklight, $\\ln\\frac{N}{N_0} = -kt$.',
      worked: {
        find: 'the age of wood with $60\\%$ of its carbon-14 left',
        key: [['N_0', 'nuclei at the start'], ['N', 'nuclei left'], ['k', 'rate constant']],
        steps: [
          { tex: 'k = \\frac{0.693}{5730} = \\hl{1.21 \\times 10^{-4}\\text{ per year}}', say: 'Find the rate constant from the half-life.' },
          { tex: '\\ln(0.60) = \\hl{-0.511}', say: 'Take the natural logarithm of the share that is left.' },
          { tex: 't = \\frac{0.511}{1.21 \\times 10^{-4}} = \\hl{4220\\text{ years}}', say: 'Divide by the rate constant: less than one half-life, as 60% is more than half.' }
        ]
      }
    },
    prompt: 'How many days old is the clinic\'s vial?',
    widget,
    entry: { id: 'days', label: 'Age', unit: 'days' },
    table: nukeTable({ pieces: [], fixtures: [npartwayFixture('curve', TYPED_AT)] }, { w: TYPED_BOUNDS.w, h: TYPED_BOUNDS.h }),
    hints: [
      'Find where the level line for the vial meets the curve.',
      'Compare 30% with what is left after one half-life and after two.',
      'Find $k$ from the half-life, then divide $-\\ln(0.30)$ by it.'
    ],
    check: judgeNumber({
      entry: 'days', want: PART_DAYS, tol: 0.015, none: 'Type the age in days.',
      other: state => { const v = entryNumber(state.table, 'days'); return v > 0 ? `After ${v} days, ${(100 * 2 ** (-v / HALF_I)).toFixed(0)}% would be left, not 30%.` : 'An age is more than zero days.'; },
      cases: [
        [(HALF_I * -Math.log(0.7)) / Math.LN2, 'That is when 30% has decayed. Here 30% is left.', 0.02],
        [(HALF_I * -Math.log10(0.3)) / Math.LN2, 'That used the base-10 logarithm. The law has the natural one.', 0.02]
      ]
    }),
    reward: {
      log: '30% left after 13.9 days: t = −ln(0.30)/k.',
      title: 'Any Time at All',
      body: 'The vial is 13.9 days old, between one half-life (50% left) and two (25% left), as the curve shows.',
      math: {
        find: 'the age of the clinic\'s vial',
        key: [['N_0', 'nuclei at the start'], ['N', 'nuclei left'], ['k', 'rate constant']],
        steps: [
          { tex: 'k = \\frac{0.693}{8.02} = \\hl{0.0864\\text{ per day}}', say: 'Find the rate constant from the half-life.' },
          { tex: '\\ln(0.30) = \\hl{-1.204}', say: 'Take the natural logarithm of the share that is left.' },
          { tex: 't = \\frac{1.204}{0.0864} = \\hl{13.9\\text{ days}}', say: 'Divide by the rate constant.' }
        ]
      }
    }
  }
];


export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [{ heading: 'What You Found', body: 'Every half-life cuts the remaining radioactive nuclei in half, regardless of sample size. That steady halving lets you date old samples and identify unknown isotopes. A sample\'s activity, $kN$, halves in the same time.' }]
};

/* ---- scripts of the player's own actions ---- */
const put = (piece, to) => ({ place: { piece, to } });
const choose = n => ({ setDial: { fixture: 'ans', dial: 'value', value: n } });
const clock = steps => Array.from({ length: steps }, (_, i) => ({ setDial: { fixture: 'grid', dial: 't', value: i + 1 } }));
const typed = (entry, value) => ({ type: { entry, value: String(value) } });

export const SOLUTIONS = [
  clock(8),
  [put('g-none', 'slot:guess')],
  [...clock(16), choose(2)],
  [...clock(8), choose(3)],
  [...clock(8), typed('k', 0.0866)],
  [...clock(3), typed('age', 17190)],
  [...clock(6), choose(2)],
  [typed('act', 20000)],
  [typed('days', 13.9)]
];

export const MISSES = [
  clock(16),
  [],
  [...clock(16), choose(1)],
  [...clock(8), choose(1)],
  [...clock(8), typed('k', 5.55)],
  [...clock(2), typed('age', 11460)],
  [...clock(6), choose(3)],
  [typed('act', 1730000000)],
  [typed('days', 4.13)]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}
