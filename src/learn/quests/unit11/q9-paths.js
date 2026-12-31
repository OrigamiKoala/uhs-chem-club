/**
 * Unit 11 · Bench 8 — Competing Reactions (q9-paths), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, QUI-3).
 *
 * What decides which product a reaction gives, and how much of it. Nine stages:
 *   1  two products made side by side                                -> their ratio is k1/k2 and does not change with time
 *   2  PREDICT: warm the bed, and whose share grows?
 *   3  TEST, TYPED: the ratio at two temperatures                    -> the difference between the two barriers
 *   4  give both products time to go back                            -> kinetic and thermodynamic control
 *   5  A to B to C: set the time B is made as fast as it is used     -> the top of the curve
 *   6  TYPED: a decay chain at its peak                              -> the ratio of atoms is the ratio of half-lives
 *   7  three pairs brought together six ways                         -> what sets the frequency factor
 *   8  the same bond with heavy hydrogen                             -> which bond breaks in the slow step
 *   9  SEALED, TYPED: a solvent that lowers one barrier              -> the new product ratio
 *
 * Every number is `engine/ratedata-paths.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { rateTable, plaqueFixture, raceFixture, twohillsFixture, chainFixture, meetingFixture, bondwellFixture, stmt } from '../../table/kits/rate.js';
import { BED, bedRatio, bedAt, STEPS, DECAY_RATIO, SOLVENT_RATIO, ZPE } from '../../engine/ratedata-paths.js';
import { choiceShape, picked, near, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';

const QUEST_KEY = 'unit11/q9-paths';
const GUESS = { ethene: 'Ethene\'s share grows', ethanal: 'Ethanal\'s share grows', same: 'The shares stay the same' };
const SPEAKER = 'Vess';
const KJ = '\\frac{\\text{kJ}}{\\text{mol}}';
const HOT_T = 550;
const RATIO_KEY = [['k', 'rate constant of a path'], ['E_a', 'activation energy of a path'], ['R', 'gas constant, $8.314\\,\\frac{\\text{J}}{\\text{mol}\\cdot\\text{K}}$'], ['T', 'temperature, in K']];

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bkinetic control\b/i, introducedAt: 4 },
  { term: /\bthermodynamic control\b/i, introducedAt: 4 },
  { term: /\bfrequency factor\b/i, introducedAt: 7 },
  { term: /\bdeuterium\b/i, introducedAt: 8 },
  { term: /\bisotope effect\b/i, introducedAt: 8 }
];

export const BUILDS_ON = ['unit11/q4-collide', 'unit11/q5-steps'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };

const race = choiceShape(stmt, [['grows', 'More ethene for each ethanal'], ['same', 'The same ratio at every time'], ['falls', 'Less ethene for each ethanal']]);
const guess = choiceShape(stmt, [['ethene', GUESS.ethene], ['ethanal', GUESS.ethanal], ['same', GUESS.same]], 'My prediction');
const back = choiceShape(stmt, [
  ['stable', '$\\ce{B}$ goes back, and $\\ce{C}$ is lowest in energy'],
  ['swap', 'At 400 K the barrier to $\\ce{C}$ is the lower one'],
  ['onlyc', 'Heat speeds up only the path to $\\ce{C}$']
]);
const bond = choiceShape(stmt, [['ch', 'The $\\ce{C-H}$ bond'], ['co', 'The $\\ce{C=O}$ bond'], ['ii', 'The $\\ce{I-I}$ bond']]);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-race',
    title: 'Two Products at Once',
    choice: race.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Ethanol vapor over a hot bed breaks down two ways at the same time: to ethene and water, or to ethanal and hydrogen. Both paths are first order in ethanol.'
    },
    prompt: 'As the ethanol runs out, what happens to the ratio of ethene to ethanal?',
    widget,
    table: rateTable({ pieces: race.pieces, zones: race.zones, fixtures: [raceFixture('race', CHOICE_AT)] }, CHOICE_BOUNDS),
    hints: [
      'Step through the times and read the two product concentrations under the graph.',
      'Divide one product by the other at two different times and compare the answers.',
      'Both paths draw on the same ethanol, so think about what its falling concentration does to each rate.'
    ],
    check(state) {
      const card = picked(state);
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'grows') return { ok: false, msg: 'Both amounts grow, but divide one by the other at 50 s and again at 300 s.' };
      if (card.id === 'falls') return { ok: false, msg: 'Ethene leads at every time. Divide the two concentrations at two different times.' };
      return { ok: true };
    },
    reward: {
      log: 'Side by side, products form in the ratio $\\frac{k_1}{k_2}$.',
      title: 'A Fixed Ratio',
      body: 'Every reading gives two ethene for each ethanal. As ethanol runs down, both paths slow by the same factor, so the split never moves.',
      math: {
        find: 'why the ratio of the two products does not change',
        steps: [
          { tex: '\\frac{\\text{rate}_1}{\\text{rate}_2} = \\frac{k_1[\\ce{C2H5OH}]}{k_2[\\ce{C2H5OH}]}', say: 'Both paths are first order in the same ethanol.' },
          { tex: '\\frac{\\text{rate}_1}{\\text{rate}_2} = \\hl{\\frac{k_1}{k_2}}', say: 'The concentration cancels, so the two rates keep one ratio at every moment.' },
          { tex: '\\frac{[\\text{ethene}]}{[\\text{ethanal}]} = \\frac{k_1}{k_2} = \\hl{2.0}', say: 'Products that always form in one ratio also pile up in that ratio.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-predict',
    title: 'Warm the Bed',
    choice: guess.choice,
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'The path to ethene has the taller barrier: its activation energy is larger than the one for ethanal. Next, the same bed is run 50 K hotter.'
    },
    prompt: 'Predict: in a hotter bed, which product\'s share of the mixture grows?',
    widget,
    table: rateTable({
      pieces: guess.pieces, zones: guess.zones,
      fixtures: [plaqueFixture('mix', 'The bed at 500 K', { x: 74, y: 34 }, [
        '$\\ce{C2H5OH -> C2H4 + H2O}$: taller barrier',
        '$\\ce{C2H5OH -> CH3CHO + H2}$: lower barrier',
        'Ethene to ethanal: 2.0 to 1'
      ], { w: 96, h: 30 })]
    }, CHOICE_BOUNDS),
    hints: [
      'Look at which path has the taller barrier.',
      'Compare how much a warmer spread of energies helps particles over a tall barrier and over a low one.',
      'Both paths speed up, so the question is which one speeds up by the larger factor.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked for the hotter bed.', title: 'Prediction Locked', body: 'Next, the same bed at two temperatures, each run until the ethanol is gone.' }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-gap',
    title: 'The Gap Between Two Barriers',
    briefing: {
      speaker: SPEAKER,
      body: 'If both paths have the same frequency factor $A$ at every temperature, the ratio of products depends only on the difference between their barriers.',
      worked: {
        find: 'the gap in barriers: ratio 4.0 at 300 K, 3.0 at 320 K',
        steps: [
          { tex: '\\ln\\frac{r_2}{r_1} = \\frac{\\Delta E_a}{R}\\left(\\frac{1}{T_1} - \\frac{1}{T_2}\\right)', say: 'Divide the Arrhenius law of one path by the other\'s, at both temperatures.' },
          { tex: '\\ln\\frac{\\hl{3.0}}{\\hl{4.0}} = \\frac{\\Delta E_a}{8.314}\\left(\\frac{1}{\\hl{300}} - \\frac{1}{\\hl{320}}\\right)', say: 'Put in the two ratios and the two temperatures in kelvin.' },
          { tex: `\\Delta E_a = \\frac{-0.288 \\times 8.314}{2.08 \\times 10^{-4}} = \\hl{-11\\,${KJ}}`, say: 'Solve, and change joules to kilojoules. Negative: the first product has the lower barrier.' }
        ]
      }
    },
    get prompt() {
      const g = recall(QUEST_KEY);
      const ask = 'How much taller is the barrier to ethene than the barrier to ethanal?';
      return g && GUESS[g] ? `You predicted "${GUESS[g]}". ${ask}` : ask;
    },
    entry: { id: 'gap', label: 'Difference in $E_a$', unit: `$${KJ}$` },
    widget,
    table: rateTable({ fixtures: [raceFixture('race', TYPED_AT, { Ts: [BED.T0, HOT_T] })] }, TYPED_BOUNDS),
    hints: [
      'Read both product concentrations at each of the two bed temperatures.',
      'Turn each pair into a ratio of ethene to ethanal, and compare the hot ratio with the cold one.',
      'The two-temperature Arrhenius law works for a ratio of two rate constants, with the difference of the barriers in place of $E_a$.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'gap');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type the difference between the two barriers.' };
      if (near(v, 30, 0.05)) return { ok: true };
      if (near(v, 30000, 0.05)) return { ok: false, msg: 'That is the right size in joules. The entry is in kilojoules per mole.' };
      if (near(v, -30, 0.05)) return { ok: false, msg: 'The size is right. Heating raised ethene\'s share, so its barrier is the taller one.' };
      if (near(v, 13.0, 0.06)) return { ok: false, msg: 'That uses $\\log$. The Arrhenius law needs the natural logarithm, $\\ln$.' };
      return { ok: false, msg: 'Find the two ratios first, then use $\\ln$ of the hot ratio over the cold one with temperatures in kelvin.' };
    },
    reward: {
      log: 'Barriers differ by $30\\,\\frac{\\text{kJ}}{\\text{mol}}$.',
      title: 'Heat Favors the Taller Barrier',
      get body() {
        const g = recall(QUEST_KEY);
        const lead = g === 'ethene' ? 'Your prediction held. ' : '';
        return `${lead}Both paths ran faster in the hot bed, but the one with the taller barrier gained more, so ethene's lead grew from 2.0 to 3.9.`;
      },
      math: {
        find: 'the difference between the two activation energies',
        key: RATIO_KEY,
        steps: [
          { tex: '\\frac{0.79}{0.21} \\approx 3.85 \\quad\\text{against}\\quad \\frac{0.67}{0.33} \\approx 2.0', say: 'Turn each run into one ratio of ethene to ethanal.' },
          { tex: '\\ln\\frac{\\hl{3.85}}{\\hl{2.0}} = \\frac{\\Delta E_a}{8.314}\\left(\\frac{1}{\\hl{500}} - \\frac{1}{\\hl{550}}\\right)', say: 'The ratio of products is the ratio of rate constants, so the two-temperature law holds for it.' },
          { tex: '0.655 = \\frac{\\Delta E_a}{8.314}(\\hl{1.82 \\times 10^{-4}})', say: 'Work out both sides.' },
          { tex: `\\Delta E_a = \\hl{30\\,${KJ}}`, say: 'Solve, and divide by 1000 to go from joules to kilojoules.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-control',
    title: 'Time to Go Back',
    choice: back.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'In a cold flask the products cannot go back, so the faster one wins: kinetic control. When products can turn back into reactant, the most stable one wins: thermodynamic control.'
    },
    prompt: 'Why does the hot flask hold almost only $\\ce{C}$, although $\\ce{B}$ forms faster?',
    widget,
    table: rateTable({ pieces: back.pieces, zones: back.zones, fixtures: [twohillsFixture('hills', CHOICE_AT)] }, CHOICE_BOUNDS),
    hints: [
      'Switch between the two flasks and see which numbers change and which part of the graph does not.',
      'Compare the climb out of $\\ce{B}$ with the climb out of $\\ce{C}$, starting from each well.',
      'Ask which molecules in the hot flask can still change after they have formed, and where they end up.'
    ],
    check(state) {
      const card = picked(state);
      if (!card) return { ok: false, notYet: true, msg: 'Choose a reason.' };
      if (card.id === 'swap') return { ok: false, msg: 'The curve is the same in both flasks: 95 on the way to $\\ce{B}$, 110 on the way to $\\ce{C}$.' };
      if (card.id === 'onlyc') return { ok: false, msg: 'Heat speeds up every path. In the hot flask, that includes the paths leading back.' };
      return { ok: true };
    },
    reward: {
      log: 'Hot: thermodynamic control. Cold: kinetic control.',
      title: 'Which Control Wins',
      body: 'The cold flask is under kinetic control. The hot one is under thermodynamic control: $\\ce{B}$ keeps climbing back, but few molecules climb out of the deeper well of $\\ce{C}$, so $\\ce{C}$ collects.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-peak',
    title: 'The Middle Product',
    briefing: {
      speaker: SPEAKER,
      body: 'Here one reaction feeds the next: $\\ce{A}$ turns into $\\ce{B}$, and $\\ce{B}$ turns into $\\ce{C}$. The row of times moves the amber line on the graph.'
    },
    prompt: 'At which time is $\\ce{B}$ being made exactly as fast as it is used up?',
    widget,
    table: rateTable({ fixtures: [chainFixture('chain', TYPED_AT)] }, TYPED_BOUNDS),
    hints: [
      'Follow the curve of $\\ce{B}$ from left to right with the times.',
      'Compare what the curve of $\\ce{B}$ does when more is made than used with what it does when less is made than used.',
      'If the two rates are equal, the amount of $\\ce{B}$ is not changing at that moment.'
    ],
    check(state) {
      const i = Math.round(state.table.fixtures.chain.dials.t.value);
      if (STEPS.times[i - 1] === 30) return { ok: true };
      if (i === 1) return { ok: false, msg: 'At the start there is no $\\ce{B}$ to use up, so it is only being made.' };
      if (i < 3) return { ok: false, msg: 'The curve of $\\ce{B}$ is still climbing here: more is made than is used.' };
      return { ok: false, msg: 'The curve of $\\ce{B}$ is falling here: more is used than is made.' };
    },
    reward: {
      log: '$\\ce{B}$ peaks where its two rates are equal.',
      title: 'Level at the Top',
      body: 'At the top of its curve the amount of $\\ce{B}$ is not changing, so it is made and used at the same rate. After that, too little $\\ce{A}$ is left to keep up.',
      math: {
        find: 'the time at which $\\ce{B}$ is highest, from $k_1 = 0.050$ and $k_2 = 0.020\\,\\frac{1}{\\text{s}}$',
        steps: [
          { tex: 'k_1[\\ce{A}] = k_2[\\ce{B}]', say: 'At the top, $\\ce{B}$ is made as fast as it is used.' },
          { tex: 't_{\\text{max}} = \\hl{\\frac{\\ln(k_1/k_2)}{k_1 - k_2}}', say: 'Putting the two first-order curves into that balance and solving for the time gives this.' },
          { tex: 't_{\\text{max}} = \\frac{\\ln(\\hl{2.5})}{\\hl{0.030}} = \\hl{31\\text{ s}}', say: 'Put in the constants: about 30 s, where the curve levels.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-chain',
    title: 'A Decay Chain',
    briefing: {
      speaker: SPEAKER,
      body: 'Radioactive decay is first order, so a chain of decays works like the last bench. Each atom in this bismuth sample changes to polonium, then to lead.',
      worked: {
        find: 'atoms of Y for each X at the peak of Y, with $k_X = 0.30$ and $k_Y = 0.060\\,\\frac{1}{\\text{d}}$',
        steps: [
          { tex: 'k_X N_X = k_Y N_Y', say: 'At the peak, Y is made as fast as it decays.' },
          { tex: '\\frac{N_Y}{N_X} = \\frac{\\hl{k_X}}{\\hl{k_Y}}', say: 'Put both counts on one side.' },
          { tex: '\\frac{N_Y}{N_X} = \\frac{0.30}{0.060} = \\hl{5.0}', say: 'Divide: five atoms of the slower one for each atom of the faster one.' }
        ]
      }
    },
    prompt: 'At the peak of the polonium curve, how many polonium atoms are there for each bismuth atom?',
    entry: { id: 'ratio', label: '$\\ce{^{210}Po}$ for each $\\ce{^{210}Bi}$', unit: '' },
    widget,
    table: rateTable({ fixtures: [chainFixture('chain', TYPED_AT, { chain: 'decay' })] }, TYPED_BOUNDS),
    hints: [
      'Find the time at which the polonium curve is highest, and the two half-lives above the graph.',
      'Compare the rate at which polonium is made with the rate at which it decays at that moment.',
      'A decay rate is a constant times a count, and a longer half-life means a smaller constant.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ratio');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type the number of polonium atoms for each bismuth atom.' };
      if (near(v, DECAY_RATIO, 0.03)) return { ok: true };
      if (near(v, 1 / DECAY_RATIO, 0.03)) return { ok: false, msg: 'That is bismuth for each polonium. The slower decay needs more atoms to keep up.' };
      if (near(v, 1, 0.01)) return { ok: false, msg: 'The two rates are equal at the peak, not the two counts.' };
      return { ok: false, msg: 'Set the two decay rates equal, then write each constant from its half-life.' };
    },
    reward: {
      log: 'At the peak, counts go as half-lives: 28 to 1.',
      title: 'Counts Follow Half-Lives',
      body: 'At the peak both kinds decay at the same rate. Polonium takes 28 times as long to halve, so it needs 28 times as many atoms to match.',
      math: {
        find: 'the ratio of polonium to bismuth atoms at the peak',
        steps: [
          { tex: 'k_{\\ce{Bi}} N_{\\ce{Bi}} = k_{\\ce{Po}} N_{\\ce{Po}}', say: 'At the peak, polonium is made as fast as it decays.' },
          { tex: '\\frac{N_{\\ce{Po}}}{N_{\\ce{Bi}}} = \\frac{k_{\\ce{Bi}}}{k_{\\ce{Po}}} = \\hl{\\frac{t_{1/2}(\\ce{Po})}{t_{1/2}(\\ce{Bi})}}', say: 'Each constant is $\\ln 2$ over a half-life, and the $\\ln 2$ cancels.' },
          { tex: '\\frac{N_{\\ce{Po}}}{N_{\\ce{Bi}}} = \\frac{\\hl{138.4}}{\\hl{5.01}} = \\hl{27.6}', say: 'Put in the two half-lives.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-factor',
    title: 'What Sets $A$',
    briefing: {
      speaker: SPEAKER,
      body: 'The frequency factor, $A$ in $k = Ae^{-E_a/RT}$, counts collisions that are lined up to react. Every approach here has energy to spare, so only the way the pair meets matters.'
    },
    prompt: 'Which reaction has the largest $A$, and which the smallest?',
    widget,
    table: rateTable({
      pieces: [
        stmt('no2', '$\\ce{NO2 + NO2}$', { x: 22, y: 63 }),
        stmt('ethene', '$\\ce{H2 + C2H4}$', { x: 22, y: 77.4 }),
        stmt('k', '$\\ce{K + Br2}$', { x: 59, y: 63 })
      ],
      fixtures: [meetingFixture('meet', { x: 74, y: 28.5 })],
      zones: {
        slots: [
          { id: 'most', label: 'Largest $A$', at: { x: 100, y: 63 }, size: { w: 34, h: 9 } },
          { id: 'least', label: 'Smallest $A$', at: { x: 100, y: 78 }, size: { w: 34, h: 9 } }
        ]
      }
    }, { w: 148, h: 86, recorder: { at: { x: 140, y: 70 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Pick each reaction and press "Try all six", then read the log on the right.',
      'Compare how many of the six approaches react for each pair.',
      'The more ways of meeting that work, the larger the share of collisions that count.'
    ],
    check(state) {
      if (state.table.fixtures.meet.props.tried.length < 3) return { ok: false, notYet: true, msg: 'Try all three reactions first.' };
      const inSlot = z => Object.values(state.table.pieces).find(p => p.zone === `slot:${z}`)?.id;
      const most = inSlot('most'); const least = inSlot('least');
      if (!most || !least) return { ok: false, notYet: true, msg: 'Fill both slots.' };
      if (most === 'k' && least === 'ethene') return { ok: true };
      if (most !== 'k') return { ok: false, msg: 'Read the log: which pair reacted from every side it was tried?' };
      return { ok: false, msg: 'Watch the two pairs that are left. One of them has only a single way in.' };
    },
    reward: {
      log: '$A$: $\\ce{K + Br2}$ > $\\ce{NO2 + NO2}$ > $\\ce{H2 + C2H4}$.',
      title: 'Ways In',
      body: 'A larger frequency factor means more ways in: a lone $\\ce{K}$ atom reacts from any side. Two $\\ce{NO2}$ must meet oxygen to oxygen, and $\\ce{H2}$ must lie flat along both carbons, so most hits fail.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-heavy',
    title: 'Heavy Hydrogen',
    choice: bond.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Deuterium, D, is hydrogen with a neutron: the same bonds, twice the mass. A heavier atom vibrates more slowly and sits lower in the same energy well, even at its lowest level.'
    },
    prompt: 'When acetone reacts with $\\ce{I2}$ in several steps, which bond breaks in the slow one?',
    widget,
    table: rateTable({ pieces: bond.pieces, zones: bond.zones, fixtures: [bondwellFixture('well', CHOICE_AT)] }, CHOICE_BOUNDS),
    hints: [
      'Switch between the two kinds of bond and read the climb and the rate for each.',
      'Compare what swapping hydrogen for deuterium does to the rate with what adding more $\\ce{I2}$ does.',
      'Only a change to a bond that breaks in the slow step can change the height that step has to climb.'
    ],
    check(state) {
      const card = picked(state);
      if (!card) return { ok: false, notYet: true, msg: 'Choose a bond.' };
      if (card.id === 'co') return { ok: false, msg: 'Heavy hydrogen leaves the $\\ce{C=O}$ bond as it was, yet the rate fell seven times.' };
      if (card.id === 'ii') return { ok: false, msg: 'More $\\ce{I2}$ leaves the rate the same, so $\\ce{I2}$ takes part only after the slow step.' };
      return { ok: true };
    },
    reward: {
      log: 'A 7-fold isotope effect: $\\ce{C-H}$ breaks in the slow step.',
      title: 'An Isotope Effect',
      body: 'In this isotope effect, the bond to deuterium starts lower and has further to climb, so the reaction runs seven times slower. That happens only if this bond breaks in the slow step.',
      math: {
        find: 'how much slower the climb from the lower level is at 298 K',
        steps: [
          { tex: `\\Delta E_a = ${ZPE.H.toFixed(1)} - ${ZPE.D.toFixed(1)} = 4.8\\,${KJ}`, say: 'The top is the same for both bonds, so the climbs differ by the gap between their lowest levels.' },
          { tex: '\\frac{k_{\\ce{H}}}{k_{\\ce{D}}} = e^{\\Delta E_a/RT} = e^{\\hl{4800}/(8.314 \\times \\hl{298})}', say: 'Divide one Arrhenius law by the other. The shared factors cancel.' },
          { tex: '\\frac{k_{\\ce{H}}}{k_{\\ce{D}}} = \\hl{7}', say: 'A small gap in energy makes the light bond break seven times as often.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    id: 's9-solvent',
    title: 'A Change of Solvent',
    briefing: {
      speaker: SPEAKER,
      body: 'Neither product can go back at 298 K, and both paths have the same $A$. The new solvent holds one of the two peaks more tightly than the first solvent did.'
    },
    prompt: 'In the new solvent, how many $\\ce{B}$ form for each $\\ce{C}$ at 298 K?',
    entry: { id: 'ratio', label: '$\\ce{B}$ for each $\\ce{C}$', unit: '' },
    widget,
    table: rateTable({ fixtures: [twohillsFixture('hills', TYPED_AT, { mode: 'solvent' })] }, TYPED_BOUNDS),
    hints: [
      'Switch solvents and see which of the two peaks moves.',
      'Compare the two barriers in the new solvent, and find the difference between them.',
      'Products that cannot go back form in the ratio of their rate constants, and with equal $A$ that depends on the difference alone.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ratio');
      if (Number.isNaN(v)) return { ok: false, notYet: true, msg: 'Type how many $\\ce{B}$ form for each $\\ce{C}$.' };
      if (near(v, SOLVENT_RATIO, 0.04)) return { ok: true };
      if (near(v, 1 / SOLVENT_RATIO, 0.05)) return { ok: false, msg: 'That is $\\ce{C}$ for each $\\ce{B}$. In the new solvent the lower barrier leads to $\\ce{B}$.' };
      if (near(v, 7.52, 0.04) || near(v, 0.133, 0.04)) return { ok: false, msg: 'Those are the barriers of the first solvent. Switch to the new one.' };
      if (near(v, Math.exp((15 / 8.314) * (1000 / 298)), 0.05)) return { ok: false, msg: 'That is how much faster $\\ce{B}$ forms than it did before. Compare it with $\\ce{C}$ instead.' };
      return { ok: false, msg: 'Take the difference between the two barriers in the new solvent, in joules, and use $e^{\\Delta E_a/RT}$.' };
    },
    reward: {
      log: 'A $10\\,\\frac{\\text{kJ}}{\\text{mol}}$ gap gives 57 to 1.',
      title: 'One Peak Moved',
      body: 'The first solvent favored $\\ce{C}$ by 5 kJ/mol. The new one drops the peak to $\\ce{B}$ below it by 10 kJ/mol, and that turns the product around: 57 to 1.',
      math: {
        find: 'the ratio of $\\ce{B}$ to $\\ce{C}$ in the new solvent',
        key: RATIO_KEY,
        steps: [
          { tex: `\\Delta E_a = 75 - 65 = 10\\,${KJ}`, say: 'Read both barriers in the new solvent and take the difference.' },
          { tex: '\\frac{k_{\\ce{B}}}{k_{\\ce{C}}} = e^{\\Delta E_a/RT} = e^{\\hl{10000}/(8.314 \\times \\hl{298})}', say: 'With equal frequency factors, only the difference between the barriers is left.' },
          { tex: '\\frac{k_{\\ce{B}}}{k_{\\ce{C}}} = e^{4.04} = \\hl{57}', say: 'The products cannot go back, so they form in the ratio of the rate constants.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'Competing Reactions Settled',
  body: 'Side by side, products split in the ratio of their rate constants, and heat favors the taller barrier. Given a way back, the most stable product wins. In a chain, the middle product peaks where its two rates match.'
};

/* ------------------------------------------------------------------ scripts of the player's own actions */

const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const run = fixture => ({ run: { fixture } });
const typed = (entry, value) => ({ type: { entry, value } });
const tryAll = [1, 2, 3].flatMap(i => [dial('meet', 'pair', i), run('meet')]);

export const SOLUTIONS = [
  [dial('race', 'pick', 5), put('same')],
  [put('ethene')],
  [dial('race', 'pick', 2), typed('gap', '30')],
  [dial('hills', 'view', 2), put('stable')],
  [dial('chain', 't', 3)],
  [dial('chain', 't', 3), typed('ratio', '27.6')],
  [...tryAll, put('k', 'slot:most'), put('ethene', 'slot:least')],
  [dial('well', 'iso', 2), put('ch')],
  [dial('hills', 'view', 2), typed('ratio', '56.6')]
];

export const MISSES = [
  [dial('race', 'pick', 5), put('grows')],
  [],
  [dial('race', 'pick', 2), typed('gap', '13')],
  [dial('hills', 'view', 2), put('swap')],
  [dial('chain', 't', 4)],
  [typed('ratio', '0.036')],
  [...tryAll, put('k', 'slot:most'), put('no2', 'slot:least')],
  [dial('well', 'iso', 2), put('ii')],
  [typed('ratio', '0.133')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { gap: BED.gap / 1000, hot: bedRatio(HOT_T), end: bedAt(HOT_T, 300), DECAY_RATIO, SOLVENT_RATIO };
