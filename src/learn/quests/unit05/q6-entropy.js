/**
 * Unit 5 · Bench 6 — Entropy (q6-entropy)
 *
 * The silencer bay, on the heat kit (`table/kits/heat.js`). Nine stages building entropy from first principles:
 *   1  PREDICT: when the barrier is removed, where will the four particles end up?
 *   2  TEST: shake the two-box chamber and read the cumulative distribution -> 16 microstates, statistically spread out
 *   3  LAW OF LARGE NUMBERS: why real-world distributions concentrate sharply around the center
 *   4  SORT: four changes sorted by whether entropy increases or decreases -> entropy (S), ΔS
 *   5  ENERGY LEVELS: why warming a sample increases entropy (more accessible energy levels)
 *   6  RANK: four live 3D particle boxes ranked from lowest to highest entropy
 *   7  THIRD LAW: absolute zero (0 K) and Nernst's heat theorem -> a perfect crystal at 0 K has S = 0
 *   8  ENTROPY PATH: cooling reactants to 0 K, reacting at 0 K, warming products -> why ΔS° = ΣS°(products) − ΣS°(reactants)
 *   9  CALCULATE: compute ΔS° for CaCO₃(s) → CaO(s) + CO₂(g) from standard entropy tables
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import {
  heatTable, phaseCard, shiftCard, tag, note, leadFixture, rxnFixture, chamberFixture, warmFixture, spreadFixture, freezeFixture,
  shakesOf, whereIs, waysOf, plaqueFixture, FORMATION_TABLE
} from '../../table/kits/heat.js';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bentropy\b/i, introducedAt: 4 },
  { term: /ΔS/, introducedAt: 4 },
  { term: /\bthird law\b/i, introducedAt: 7 }
];

/** A shaken chamber builds on Bellows' gas; state functions were introduced in Hess's Law. */
export const BUILDS_ON = ['unit04/q1-knocks', 'unit05/q5-hess'];

const SPEAKER = 'Vess';

/** Every key on this bench says what it does on its cap, so none carries a legend. */
export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };

const QUEST_KEY = 'unit05/q6-entropy';
const GUESS_LABEL = { left: '"All in the left box"', spread: '"Spread across both boxes"', right: '"All in the right box"' };

/** 4 particles distributed across 2 boxes: 2^4 = 16 microstates, only 1 with all four in the left box. */
const TOTAL_WAYS = 16;
const CROWDED_WAYS = 1;

/** How many of the shakes so far left `n` particles in the left box (box 1). */
const tally = (t, n) => shakesOf(t, 'chamber').filter(s => s.filter(c => c === 1).length === n).length;

const S0 = id => FORMATION_TABLE[id].S0;
/** The symbols of an entropy sum, for the math explainers of stage 9 (`ui/math-explainer.js`). */
const S_KEY = [['S^\\circ', 'standard entropy of one mole, in $\\text{J/(mol}\\cdot\\text{K)}$'], ['\\Delta', '"change in": after minus before']];
// Stage 9: CaCO3(s) -> CaO(s) + CO2(g), products minus reactants.
const DS_LIME = S0('CaO(s)') + S0('CO2(g)') - S0('CaCO3(s)');

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Where Will They End Up?',
    choice: { slot: 'guess', options: ['left', 'spread', 'right'] },
    predict: true,
    prompt: 'Predict: When the barrier is removed, where will the four particles end up?',
    widget,
    table: heatTable({
      bounds: { w: 122, h: 68 },
      pieces: [
        note('left', 'All in the left box', { x: 25, y: 11 }),
        note('spread', 'Spread across both boxes', { x: 71, y: 11 }),
        note('right', 'All in the right box', { x: 96, y: 31 })
      ],
      fixtures: [leadFixture('lead', { x: 37, y: 42 }, { scene: 'shut', w: 66, h: 42 })],
      zones: { slots: [{ id: 'guess', label: 'My prediction', at: { x: 96, y: 52 }, size: { w: 44, h: 18 } }] }
    }),
    hints: [
      'Watch the four particles bouncing inside the left side behind the glass barrier.',
      'Once the glass barrier is removed, nothing pulls any particle toward either side.',
      'Compare how many ways all four particles can land in one box versus how many ways they can split between both boxes.'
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
      log: 'Prediction recorded.',
      title: 'Hypothesis Recorded',
      body: 'Your prediction for the four particles is saved. Test it on the bench.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-shake',
    title: 'Count the Arrangements',
    choice: { slot: 'answer', options: ['left', 'spread', 'right'] },
    briefing: {
      speaker: SPEAKER,
      body: 'Each trial places every particle at random into the left or the right box. After every trial the chart adds one to the column for how many landed on the left, from 0 to 4.'
    },
    prompt: 'After many trials, where are the four particles found most often?',
    widget,
    table: heatTable({
      bounds: { w: 124, h: 68 },
      pieces: [
        tag('left', 'All in the left box', { x: 105, y: 12 }),
        tag('spread', 'Spread across both boxes', { x: 105, y: 26 }),
        tag('right', 'All in the right box', { x: 105, y: 40 })
      ],
      fixtures: [chamberFixture('chamber', { x: 44, y: 31 }, { cells: 2, particles: 4, title: 'Two boxes (left and right)', runLabel: 'Run Trial', w: 80, h: 50 })],
      zones: { slots: [{ id: 'answer', label: 'Most often', at: { x: 105, y: 55 }, size: { w: 32, h: 12 } }] }
    }),
    hints: [
      'Press "Run Trial" at least 10 times and watch the overall bar chart build up across all trials.',
      'Compare column 4 (all four in the left box) and column 0 (all four in the right box) with the middle columns 1, 2, and 3.',
      'Each middle outcome can happen in more ways than putting all four in one box, so it happens much more often.'
    ],
    check(state) {
      const t = state.table;
      const card = Object.values(t.pieces).find(p => p.zone === 'slot:answer');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      const k = shakesOf(t, 'chamber').length;
      if (k < 10) return { ok: false, notYet: true, msg: `You have only run ${k} trials so far; run at least 10 trials.` };
      if (card.id === 'spread') return { ok: true };
      return card.id === 'left'
        ? { ok: false, msg: `All four landed in the left box on only ${tally(t, 4)} of ${k} trials.` }
        : { ok: false, msg: `All four landed in the right box on only ${tally(t, 0)} of ${k} trials.` };
    },
    reward: {
      log: 'The particles almost always ended up spread across both boxes.',
      title: 'Statistically Spread Out',
      body: 'Of the 16 ways four particles can land, only 1 puts all four on the left, while 6 split them two and two. The spread-out outcomes turned up most.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's2b-large-numbers',
    title: 'Scaling Up to the Real World',
    choice: { slot: 'answer', options: ['center', 'flat', 'corner'] },
    briefing: {
      speaker: SPEAKER,
      body: 'With 4 particles, all four land on the left about once in 16 trials. Change the number of particles and watch the shape of the chart.'
    },
    prompt: 'As the number of particles grows to real-world scales, what happens to the distribution?',
    widget,
    table: heatTable({
      bounds: { w: 128, h: 76 },
      pieces: [
        note('center', 'Concentrates sharply at an even split', { x: 102, y: 11 }),
        note('flat', 'Stays wide so all-left happens often', { x: 102, y: 29 }),
        note('corner', 'Shifts so all particles gather in one box', { x: 102, y: 47 })
      ],
      fixtures: [
        spreadFixture('spread', { x: 39, y: 23 }, { w: 72, h: 40 }),
        plaqueFixture('scale', 'Chance all particles land on the left', { x: 39, y: 59 }, [
          '4 particles:   1 in 16',
          '10 particles:  1 in 1,024',
          '20 particles:  1 in 1,048,576',
          '1 mole of gas: 1 in $2^{6 \\times 10^{23}}$',
          '(never happens in the age of the universe)'
        ], { w: 72, h: 28 })
      ],
      zones: { slots: [{ id: 'answer', label: 'At real-world scales', at: { x: 102, y: 63 }, size: { w: 44, h: 12 } }] }
    }),
    hints: [
      'Turn the Particles dial from 4 up to 200 and watch how far the trace swings away from half.',
      'Compare 4 particles (1 in 16) with 20 particles (1 in a million) and a real sample of gas.',
      'With more particles there are vastly more ways to split them evenly than to gather them all on one side.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:answer');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'center') return { ok: true };
      return { ok: false, msg: 'Look at how tiny the odds of an uneven split become as the particle count grows from 4 to 20 to a real-world sample.' };
    },
    reward: {
      log: 'At real-world scales, particles stay spread out.',
      title: 'Why Entropy Does Not Reverse',
      body: 'As the number of particles grows, the distribution concentrates into a razor-sharp peak at the center. At real-world scales, the odds of a gas un-spreading are effectively zero.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's3-room',
    title: 'More Ways or Fewer?',
    briefing: { speaker: SPEAKER, body: 'Entropy ($S$) tracks how many ways particles can be arranged: more ways means higher entropy, and statistically a system moves toward states with more ways. An entropy change is written $\\Delta S$, which is positive when entropy increases.' },
    prompt: 'Which changes increase entropy, and which decrease it?',
    widget,
    table: heatTable({
      bounds: { w: 148, h: 80 },
      pieces: [
        shiftCard('melt', 'Ice melting', { x: 20, y: 14 }, { before: [['solid', 4]], after: [['liquid', 4]] }),
        shiftCard('lime', '$\\ce{CaCO3 -> CaO + CO2}$', { x: 56, y: 14 }, { before: [['solid', 2]], after: [['solid', 2], ['gas', 2]] }),
        shiftCard('haber', '$\\ce{N2 + 3 H2 -> 2 NH3}$', { x: 92, y: 14 }, { before: [['gas', 4]], after: [['gas', 2]] }),
        shiftCard('dew', 'Steam condensing', { x: 128, y: 14 }, { before: [['gas', 4]], after: [['liquid', 4]] })
      ],
      zones: {
        trays: [
          { id: 'more', label: 'Entropy increases', labelBelow: true, at: { x: 38, y: 54 }, size: { w: 70, h: 32 }, cell: 35, cellH: 21 },
          { id: 'fewer', label: 'Entropy decreases', labelBelow: true, at: { x: 110, y: 54 }, size: { w: 70, h: 32 }, cell: 35, cellH: 21 }
        ]
      }
    }),
    hints: [
      'Compare the before and after particle pictures on each card.',
      'Check whether the particles move more freely after the change, and whether more or fewer gas particles are present.',
      'Gas particles have far more possible arrangements than the same particles packed into a liquid or solid.'
    ],
    check(state) {
      const t = state.table;
      const want = { melt: 'more', lime: 'more', haber: 'fewer', dew: 'fewer' };
      if (Object.keys(want).some(k => !['more', 'fewer'].includes(whereIs(t, k)))) return { ok: false, notYet: true, msg: 'Sort all four changes into the trays.' };
      const wrong = Object.entries(want).find(([k, v]) => whereIs(t, k) !== v);
      if (!wrong) return { ok: true };
      const card = t.pieces[wrong[0]];
      const gasOf = g => g.filter(([ph]) => ph === 'gas').reduce((s, [, n]) => s + n, 0);
      const gb = gasOf(card.props.before || []);
      const ga = gasOf(card.props.after || []);
      const detail = gb !== ga
        ? `it goes from ${gb} spread-out particle${gb === 1 ? '' : 's'} to ${ga}`
        : `it changes from ${card.props.before?.[0]?.[0]} to ${card.props.after?.[0]?.[0]}`;
      return { ok: false, msg: `"${card.label}" is in "${t.zones.trays[whereIs(t, wrong[0])].label}", even though ${detail}.` };
    },
    reward: {
      log: 'Freeing particles into liquid or gas increased entropy.',
      title: 'Entropy and the Sign of $\\Delta S$',
      body: 'Melting and producing gas give particles more possible arrangements, so entropy increases ($\\Delta S > 0$). Condensing and consuming gas leave fewer arrangements, so entropy decreases ($\\Delta S < 0$).'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's3b-energy-levels',
    title: 'Warming and Energy Levels',
    choice: { slot: 'answer', options: ['levels', 'fewer', 'same'] },
    briefing: {
      speaker: SPEAKER,
      see: 'energy-rungs',
      body: 'Particles share their energy among fixed energy levels, like rungs on a ladder, and when cold they reach only the lowest rungs. The Heater dial warms the sample.'
    },
    prompt: 'Why does a warmer sample have higher entropy, even with no change of phase?',
    widget,
    table: heatTable({
      bounds: { w: 124, h: 70 },
      pieces: [
        note('levels', 'More energy levels become accessible', { x: 98, y: 14 }),
        note('fewer', 'Particles are forced into one energy level', { x: 98, y: 34 }),
        note('same', 'Temperature does not affect entropy', { x: 98, y: 54 })
      ],
      fixtures: [
        warmFixture('warmer', { x: 38, y: 25 }, { Ts: [10, 30, 50, 70, 90], title: 'Warming liquid water', w: 68, h: 42, record: false })
      ],
      zones: { slots: [{ id: 'answer', label: 'Why warming increases $S$', at: { x: 38, y: 57 }, size: { w: 48, h: 12 } }] }
    }),
    hints: [
      'Turn the Heater dial up and watch both the particle speed and the entropy gained readout.',
      'Notice that the water stays liquid the entire time, yet its entropy still increases.',
      'Count the rungs within reach before and after warming, and ask what that does to the number of ways to share the energy.'
    ],
    check(state) {
      const t = state.table;
      const card = Object.values(t.pieces).find(p => p.zone === 'slot:answer');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (Math.round(t.fixtures.warmer.dials.temp.value) === 1) return { ok: false, notYet: true, msg: 'Turn the Heater dial up first to watch the entropy change.' };
      if (card.id === 'levels') return { ok: true };
      return { ok: false, msg: 'Watch the ENTROPY GAINED readout rise as you warm the water: higher energy opens up more ways to distribute energy.' };
    },
    reward: {
      log: 'Warming a sample opens more energy levels and increases entropy.',
      title: 'Accessible Energy Levels',
      body: 'Higher temperature makes more energy levels accessible to the particles. With more ways to distribute their energy, a warmer sample always has higher entropy than a colder one of the same phase.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's4-rank',
    title: 'Phase and Temperature',
    prompt: 'Rank the four boxes from lowest entropy to highest entropy.',
    widget,
    table: heatTable({
      bounds: { w: 118, h: 64 },
      pieces: [
        phaseCard('ice', 'Ice', { x: 0, y: 0 }, 'solid', {}, -10),
        phaseCard('cold', 'Cold water', { x: 0, y: 0 }, 'liquid', {}, 10),
        phaseCard('hot', 'Hot water', { x: 0, y: 0 }, 'liquid', {}, 80),
        phaseCard('steam', 'Steam', { x: 0, y: 0 }, 'gas', {}, 110)
      ],
      zones: { rail: { at: { x: 59, y: 34 }, size: { w: 110, h: 48 }, first: 'Lowest entropy', last: 'Highest entropy', items: ['ice', 'cold', 'hot', 'steam'], start: ['hot', 'steam', 'ice', 'cold'] } }
    }),
    hints: [
      'Watch how tightly the particles are packed and how fast they move in each box.',
      'Compare the two liquid water boxes, which differ only in temperature.',
      'Entropy increases from solid to liquid to gas, and increases when a substance is warmed.'
    ],
    check(state) {
      const order = state.table.zones.rail.order;
      if (order.length < 4) return { ok: false, notYet: true, msg: 'Place all four boxes on the rail.' };
      const want = ['ice', 'cold', 'hot', 'steam'];
      if (order.join() === want.join()) return { ok: true };
      const t = state.table;
      const j = order.findIndex((id, i) => i > 0 && want.indexOf(order[i - 1]) > want.indexOf(id));
      if (j < 1) return { ok: false, msg: 'Check the order of the boxes on the rail.' };
      const left = t.pieces[order[j - 1]];
      const right = t.pieces[order[j]];
      return { ok: false, msg: `"${left.label}" (${left.props.phase}, ${left.props.T} °C) is left of "${right.label}" (${right.props.phase}, ${right.props.T} °C); compare their phase and temperature.` };
    },
    reward: {
      log: 'Both phase and temperature increased entropy.',
      title: 'Solid, Liquid, Gas, and Warming',
      body: 'Ice has the lowest entropy, followed by cold water, hot water, and steam. Both spreading into a freer phase and warming to a higher temperature increase entropy.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's5-third-law',
    title: 'Absolute Zero and the Third Law',
    choice: { slot: 'answer', options: ['zero', 'neg', 'same'] },
    briefing: {
      speaker: SPEAKER,
      body: 'Warming a substance gives its particles more arrangements, and cooling takes them away. Cool a perfect crystal to absolute zero (0 K, or −273 °C) and every particle sits locked in its single lowest-energy position.'
    },
    prompt: 'What is the entropy of a perfect crystal cooled to 0 K?',
    widget,
    table: heatTable({
      bounds: { w: 128, h: 76 },
      pieces: [
        note('zero', 'Exactly $0\\text{ J/(mol}\\cdot\\text{K)}$', { x: 103, y: 11 }),
        note('neg', 'A negative number', { x: 103, y: 29 }),
        note('same', 'Different for every element', { x: 103, y: 47 })
      ],
      fixtures: [freezeFixture('crystal', { x: 40, y: 32 }, { w: 74, h: 52 })],
      zones: { slots: [{ id: 'answer', label: 'Entropy at 0 K', at: { x: 103, y: 63 }, size: { w: 44, h: 12 } }] }
    }),
    hints: [
      'Turn the Cool to dial down to 0 K and watch how far each atom swings from its site.',
      'With only 1 possible arrangement, there is no uncertainty left in how the particles are arranged.',
      'Entropy counts the ways the particles can be arranged, so ask how many ways remain when each particle has only one place.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:answer');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'zero') return { ok: true };
      return { ok: false, msg: 'At 0 K a perfect crystal has only 1 possible arrangement, which defines the true zero of entropy.' };
    },
    reward: {
      log: 'A perfect crystal at 0 K has $S = 0$.',
      title: 'The Third Law of Thermodynamics',
      body: 'With one arrangement left, a perfect crystal at 0 K has $S = 0$: the third law of thermodynamics. Unlike enthalpy, entropy has a true zero.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's6-entropy-path',
    title: 'Down to 0 K and Back Up',
    choice: { slot: 'answer', options: ['pmr', 'rmp', 'sum'] },
    briefing: {
      speaker: SPEAKER,
      body: 'Entropy is a state function: $\\Delta S^\\circ$ depends only on where a reaction starts and ends. Picture cooling the reactants to 0 K, reacting there where no arrangement can change, and warming the products back to 298 K.'
    },
    prompt: 'Following the path from reactants down to 0 K and back up to products, what is $\\Delta S^\\circ$ for a reaction?',
    widget,
    table: heatTable({
      bounds: { w: 124, h: 70 },
      pieces: [
        note('pmr', '$\\sum S^\\circ(\\text{products}) - \\sum S^\\circ(\\text{reactants})$', { x: 98, y: 14 }),
        note('rmp', '$\\sum S^\\circ(\\text{reactants}) - \\sum S^\\circ(\\text{products})$', { x: 98, y: 34 }),
        note('sum', '$\\sum S^\\circ(\\text{products}) + \\sum S^\\circ(\\text{reactants})$', { x: 98, y: 54 })
      ],
      fixtures: [
        plaqueFixture('path', 'The 0 K Detour (State Function)', { x: 38, y: 24 }, [
          '1. Cool reactants to 0 K:  $-\\sum S^\\circ(\\text{reactants})$',
          '2. Rearrange at 0 K:       $0$  (Nernst theorem)',
          '3. Warm products to 298 K: $+\\sum S^\\circ(\\text{products})$'
        ], { w: 68, h: 36 })
      ],
      zones: { slots: [{ id: 'answer', label: 'Total $\\Delta S^\\circ_{\\text{rxn}}$', at: { x: 38, y: 55 }, size: { w: 48, h: 12 } }] }
    }),
    hints: [
      'Read the three steps on the plaque: cooling reactants removes their entropy, reacting at 0 K adds 0, and warming products adds their entropy.',
      'Add the three steps together: $(-\\sum S^\\circ(\\text{reactants})) + 0 + (+\\sum S^\\circ(\\text{products}))$.',
      'On the way down the reactants lose all of their $S^\\circ$, and on the way up the products gain all of theirs.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:answer');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'pmr') return { ok: true };
      return { ok: false, msg: 'Check the signs of the three steps on the plaque: cooling reactants is negative and warming products is positive.' };
    },
    reward: {
      log: 'The 0 K path gives $\\Delta S^\\circ = \\sum S^\\circ(\\text{products}) - \\sum S^\\circ(\\text{reactants})$.',
      title: 'Where the Entropy Formula Comes From',
      body: 'Cooling the reactants loses their $S^\\circ$, reacting at 0 K changes nothing, and warming the products gains theirs, so $\\Delta S^\\circ = S^\\circ(\\text{products}) - S^\\circ(\\text{reactants})$.'
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's7-table',
    title: 'Entropy From a Table',
    briefing: {
      speaker: SPEAKER,
      body: 'Now use standard third-law entropies ($S^\\circ$ at 298 K) to compute $\\Delta S^\\circ = \\sum S^\\circ(\\text{products}) - \\sum S^\\circ(\\text{reactants})$. Remember to multiply each $S^\\circ$ by its coefficient in the equation.',
      worked: (() => {
        const p = 2 * S0('NH3(g)'); const r = S0('N2(g)') + 3 * S0('H2(g)');
        return {
          find: 'the entropy change $\\Delta S^\\circ$ for $\\ce{N2(g) + 3 H2(g) -> 2 NH3(g)}$',
          key: S_KEY,
          steps: [
            { tex: '\\Delta S^\\circ = S^\\circ_{\\text{products}} - S^\\circ_{\\text{reactants}}', say: 'A change is always after minus before, and the products are the "after".' },
            { tex: `S^\\circ_{\\text{products}} = \\hl{2} \\times ${S0('NH3(g)')} = \\hl{${p.toFixed(1)}}`, say: 'The equation makes 2 moles of $\\ce{NH3}$, so count its entropy twice.' },
            { tex: `S^\\circ_{\\text{reactants}} = ${S0('N2(g)')} + \\hl{3} \\times ${S0('H2(g)')} = \\hl{${r.toFixed(1)}}`, say: 'Before: 1 mole of $\\ce{N2}$ and 3 moles of $\\ce{H2}$. Multiply first, then add.' },
            { tex: `\\Delta S^\\circ = \\hl{${p.toFixed(1)}} - \\hl{${r.toFixed(1)}} = \\hl{${(p - r).toFixed(1)}\\;\\text{J/(mol}\\cdot\\text{K)}}`, say: 'After minus before. It comes out negative: 4 moles of gas become 2.' }
          ]
        };
      })()
    },
    prompt: 'What is the entropy change ($\\Delta S^\\circ$) for $\\ce{CaCO3(s) -> CaO(s) + CO2(g)}$?',
    entry: { id: 'dS', label: 'Entropy change $\\Delta S^\\circ$', unit: '$\\text{J/(mol}\\cdot\\text{K)}$' },
    widget,
    table: heatTable({
      bounds: { w: 122, h: 66 },
      fixtures: [
        plaqueFixture('s0', 'Standard entropy $S^\\circ$, $\\text{J/(mol}\\cdot\\text{K)}$', { x: 33, y: 33 }, [
          `$\\ce{CaCO3(s)}$    ${S0('CaCO3(s)')}`,
          `$\\ce{CaO(s)}$    ${S0('CaO(s)')}`,
          `$\\ce{CO2(g)}$    ${S0('CO2(g)')}`
        ], { w: 58, h: 48 }),
        rxnFixture('atoms', { x: 92, y: 33 }, { lhs: [[1, 'CaCO₃']], rhs: [[1, 'CaO'], [1, 'CO₂']], w: 52, h: 48 })
      ]
    }),
    hints: [
      'Read the standard entropy of all three substances on the reference plate.',
      'Group the values into products (right of the arrow) and reactants (left of the arrow).',
      'Here every coefficient is 1, so subtract the reactant entropy from the sum of the products.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'dS');
      if (v == null || Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Enter the entropy change in $\\text{J/(mol}\\cdot\\text{K)}$.' };
      if (Math.abs(v - DS_LIME) <= 2) return { ok: true };
      if (Math.abs(v - (S0('CaO(s)') + S0('CO2(g)'))) <= 3) return { ok: false, msg: `${v} $\\text{J/(mol}\\cdot\\text{K)}$ is the entropy of the right side alone, leaving $\\ce{CaCO3}$ out.` };
      return { ok: false, msg: `${v} $\\text{J/(mol}\\cdot\\text{K)}$ is too ${v > DS_LIME ? 'high' : 'low'}; compare the right side of the arrow with the left side.` };
    },
    reward: {
      log: '$\\Delta S^\\circ$ for breaking down limestone is $+160.2\\text{ J/(mol}\\cdot\\text{K)}$.',
      title: '$\\Delta S^\\circ$ From the Table',
      body: '$\\Delta S^\\circ = +160.2\\text{ J/(mol}\\cdot\\text{K)}$. Note that $\\Delta S^\\circ$ is measured in joules per kelvin ($\\text{J/K}$), not kilojoules.',
      math: (() => {
        const p = S0('CaO(s)') + S0('CO2(g)'); const r = S0('CaCO3(s)');
        return {
          find: 'the entropy change $\\Delta S^\\circ$ for $\\ce{CaCO3(s) -> CaO(s) + CO2(g)}$',
          key: S_KEY,
          steps: [
            { tex: '\\Delta S^\\circ = S^\\circ_{\\text{products}} - S^\\circ_{\\text{reactants}}', say: 'After minus before, as in the ammonia example.' },
            { tex: `S^\\circ_{\\text{products}} = \\hl{${S0('CaO(s)')}} + \\hl{${S0('CO2(g)')}} = \\hl{${p.toFixed(1)}}`, say: 'After: one mole each of $\\ce{CaO}$ and $\\ce{CO2}$, so add their entropies.' },
            { tex: `S^\\circ_{\\text{reactants}} = \\hl{${r.toFixed(1)}}`, say: 'Before: one mole of $\\ce{CaCO3}$.' },
            { tex: `\\Delta S^\\circ = \\hl{${p.toFixed(1)}} - \\hl{${r.toFixed(1)}} = \\hl{+${(p - r).toFixed(1)}\\;\\text{J/(mol}\\cdot\\text{K)}}`, say: 'Subtract. It comes out positive: a gas, $\\ce{CO2}$, forms from a solid.' }
          ]
        };
      })()
    }
  }
];


/* ------------------------------------------------------------------
   THE DEBRIEF
   ------------------------------------------------------------------ */
export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'Particles spread out because spread-out arrangements vastly outnumber crowded ones, making spreading out statistically overwhelming at real-world scales. Entropy increases from solid to liquid to gas and as warming opens more energy levels. By the Third Law, $S = 0$ at 0 K, giving $\\Delta S^\\circ_{\\text{rxn}} = \\sum S^\\circ(\\text{products}) - \\sum S^\\circ(\\text{reactants})$.'
    }
  ]
};

/* ------------------------------------------------------------------
   SOLUTIONS AND MISSES: SCRIPTS OF THE PLAYER'S OWN ACTIONS
   ------------------------------------------------------------------ */

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const sort = spec => Object.entries(spec).map(([id, tray]) => put(id, `tray:${tray}`));
const shakes = n => Array.from({ length: n }, () => ({ run: 'chamber' }));

export const SOLUTIONS = [
  [put('spread', 'slot:guess')],
  [...shakes(30), put('spread', 'slot:answer')],
  [put('center', 'slot:answer')],
  [...sort({ melt: 'more', lime: 'more', haber: 'fewer', dew: 'fewer' })],
  [dial('warmer', 'temp', 4), put('levels', 'slot:answer')],
  [put('ice', 'rail:0'), put('cold', 'rail:1'), put('hot', 'rail:2'), put('steam', 'rail:3')],
  [put('zero', 'slot:answer')],
  [put('pmr', 'slot:answer')],
  [{ type: { entry: 'dS', value: '160.2' } }]
];

/** A plausible wrong answer per stage. Each must be refused, and must say why. */
export const MISSES = [
  [],
  [...shakes(30), put('left', 'slot:answer')],
  [put('flat', 'slot:answer')],
  [...sort({ melt: 'fewer', lime: 'more', haber: 'fewer', dew: 'fewer' })],
  [dial('warmer', 'temp', 4), put('same', 'slot:answer')],
  [put('hot', 'rail:0'), put('ice', 'rail:1'), put('cold', 'rail:2'), put('steam', 'rail:3')],
  [put('neg', 'slot:answer')],
  [put('rmp', 'slot:answer')],
  [{ type: { entry: 'dS', value: '250' } }]
];

function blankState() { return {}; }

/** Build a full bench state for stage `i` from one of the sets above. */
export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

/* ==================================================================
   THE GAME
   ================================================================== */

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad(r) {
      if (r.index === 1) {
        const g = recall(QUEST_KEY);
        if (g && GUESS_LABEL[g]) r.frame.note(`You predicted: ${GUESS_LABEL[g]}. Run trials in the chamber to test it.`);
      }
    }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

/* Exported for `verify:learn`, which holds every graded figure to the real tables. */
export const CHECKS = { TOTAL_WAYS, CROWDED_WAYS, DS_LIME };
export { shakesOf, waysOf };
