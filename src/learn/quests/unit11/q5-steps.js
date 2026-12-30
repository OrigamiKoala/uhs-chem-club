/**
 * Unit 11 · Bench 5 — Steps (q5-steps)
 *
 * CED 5.7 (Reaction Mechanisms), 5.8 (Reaction Mechanism and Rate Law),
 * 5.9 (Pre-Equilibrium Approximation), 5.10 (Multistep Reaction Energy Profile).
 *
 * This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import {
  rateTable,
  kvesselFixture,
  collviewFixture,
  stepsFixture,
  rateboardFixture,
  kprofileFixture,
  plaqueFixture,
  stackFixture,
  stackRead,
  eqn,
  stmt
} from '../../table/kits/rate.js';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\belementary step\b/i, introducedAt: 1 },
  { term: /\bintermediate\b/i, introducedAt: 2 },
  { term: /\brate-determining step\b/i, introducedAt: 3 }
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
  title: 'Bench 5 cleared',
  body: 'Elementary steps add up to the overall equation, intermediates cancel out, and the slowest step sets the rate law.',
  filed: 'Filed: the additive runs in two elementary steps; the slow first step sets the rate law.'
};

const TARGET_SUM = {
  lhs: [[1, 'NO₂'], [1, 'CO']],
  rhs: [[1, 'NO'], [1, 'CO₂']],
  dH: 0
};

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-sum-steps',
    title: 'Adding Elementary Steps',
    briefing: {
      speaker: SPEAKER,
      body: 'Most reactions happen as a chain of single collisions called elementary steps. Add these two steps to see the overall reaction.'
    },
    prompt: 'What overall reaction do these two elementary steps produce?',
    widget,
    table: rateTable({
      pieces: [
        eqn('e1', { x: 31, y: 61 }, [[2, 'NO₂']], [[1, 'NO₃'], [1, 'NO']], 0, { hideDH: true }),
        eqn('e2', { x: 89, y: 61 }, [[1, 'NO₃'], [1, 'CO']], [[1, 'NO₂'], [1, 'CO₂']], 0, { hideDH: true })
      ],
      fixtures: [
        stackFixture('wanted', { x: 89, y: 29 }, {
          tray: 'stack',
          target: TARGET_SUM,
          hideSum: true,
          neutralSum: true,
          hideTarget: true,
          title: 'Sum of the stack',
          w: 54,
          h: 46
        })
      ],
      zones: {
        trays: [
          { id: 'stack', label: 'The stack', at: { x: 31, y: 29 }, size: { w: 54, h: 46 }, cell: 50, cellH: 14 }
        ]
      }
    }, { w: 120, h: 72, recorder: { at: { x: 60, y: 69.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Look at which substances appear on the right of Step 1 and on the left of Step 2.',
      'Anything made on the right of Step 1 and used on the left of Step 2 cancels out.',
      'The overall equation keeps only what is left after matching substances on opposite sides cancel.'
    ],
    check(state) {
      const r = stackRead(state.table, 'wanted');
      if (r.empty) return { ok: false, notYet: true, msg: 'Move step cards into "The stack".' };
      if (!r.matches) return { ok: false, msg: 'The sum shows only part of the path. The overall reaction is what all the steps do together.' };
      return { ok: true };
    },
    reward: {
      log: 'Elementary steps sum to $\\ce{NO2 + CO -> NO + CO2}$.',
      title: 'Elementary Steps',
      body: 'Each elementary step is a single collision, and adding the steps gives the overall reaction.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-intermediate',
    title: 'Spotting the Intermediate',
    choice: { slot: 'ans', options: ['NO3', 'NO2', 'CO'] },
    briefing: {
      speaker: SPEAKER,
      body: 'An intermediate is made in one step and used up in a later step, so it cancels out of the overall reaction.'
    },
    prompt: 'Which species is an intermediate in this two-step path?',
    widget,
    table: rateTable({
      pieces: [
        stmt('NO3', '$\\ce{NO3}$', { x: 20, y: 77 }),
        stmt('NO2', '$\\ce{NO2}$', { x: 56, y: 77 }),
        stmt('CO', '$\\ce{CO}$', { x: 92, y: 77 })
      ],
      fixtures: [
        // The steps are printed in the viewer (lit as they play), so the plaque holds only the overall equation.
        plaqueFixture('steps', 'Overall reaction', { x: 74, y: 10 }, [
          '$\\ce{NO2 + CO -> NO + CO2}$'
        ], { w: 120 }),
        // The two steps played as collisions, atom by atom (`rate-steps.js`): which species exist, and when.
        stepsFixture('viewer', { x: 74, y: 44 }, { mech: 'no2co', w: 120, h: 50 })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 77 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 90, recorder: { at: { x: 4, y: 87.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Compare the two steps with the overall equation on the plate.',
      'Look for a substance that appears in the steps but is missing from the overall equation.',
      'An intermediate is made in Step 1 and consumed in Step 2.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'NO2') return { ok: false, msg: '$\\ce{NO2}$ is there before Step 1 starts and is still in the overall equation, so it does not cancel out.' };
      if (card.id === 'CO') return { ok: false, msg: '$\\ce{CO}$ is there from the start and is still in the overall equation, so it does not cancel out.' };
      return { ok: true };
    },
    reward: {
      log: '$\\ce{NO3}$ is the reaction intermediate.',
      title: 'Reaction Intermediate',
      body: '$\\ce{NO3}$ is formed in Step 1 and used up in Step 2, so it is a reaction intermediate and cancels from the overall equation.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-rds',
    title: 'The Bottleneck',
    choice: { slot: 'ans', options: ['slow', 'fast', 'equal'] },
    briefing: {
      speaker: SPEAKER,
      body: 'Here Step 1 makes intermediate I and Step 2 turns I into product P. In a sequence of steps, one slow step limits the overall pace.'
    },
    prompt: 'Which step controls how fast the final product P forms?',
    widget,
    table: rateTable({
      pieces: [
        stmt('slow', 'The slower step', { x: 20, y: 75 }),
        stmt('fast', 'The faster step', { x: 56, y: 75 }),
        stmt('equal', 'Both steps equally', { x: 92, y: 75 })
      ],
      fixtures: [
        kvesselFixture('v1', { x: 74, y: 35 }, {
          title: '',
          mode: 'twostep',
          twoStep: { mode: 'seq', k1f: 0.02, k1r: 0, k2: 0.5, a0: 1.0, b0: 0 },
          twoStepDial: {
            label: 'Step speeds',
            options: ['Slow 1, Fast 2', 'Fast 1, Slow 2', 'Fast 1, Fast 2'],
            presets: [
              { label: 'Slow 1, Fast 2', k1f: 0.02, k2: 0.5 },
              { label: 'Fast 1, Slow 2', k1f: 0.5, k2: 0.02 },
              { label: 'Fast 1, Fast 2', k1f: 0.5, k2: 0.5 }
            ]
          },
          tMax: 60,
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Run all three settings and compare how fast product P climbs in each.',
      'Find the runs where P forms slowly, and what those runs have in common.',
      'The overall reaction can only proceed as fast as its slowest step, the bottleneck.'
    ],
    check(state) {
      if (!state.table.fixtures.v1.props.ran) {
        return { ok: false, notYet: true, msg: 'Press "Run" on the two-step vessel to see how product P forms first.' };
      }
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'fast' || card.id === 'equal') return { ok: false, msg: 'Compare the runs: does P form faster when you speed up a step that was already fast, or only when you speed up the slow one?' };
      return { ok: true };
    },
    reward: {
      log: 'The slowest step is the rate-determining step.',
      title: 'Rate-Determining Step',
      body: 'The slowest step is the bottleneck that controls the overall speed. Chemists call it the rate-determining step.',
      model: { type: 'quicklight-scene', scene: 'slow-step' }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-elem-discover',
    title: 'Collisions Set the Order',
    choice: { slot: 'ans', options: ['double', 'same', 'quad'] },
    briefing: {
      speaker: SPEAKER,
      body: 'Unlike an overall equation, a single elementary step is one real collision: in $\\ce{A + B -> P}$, one A hits one B. Test how the rate changes when you double $[\\ce{A}]$.'
    },
    prompt: 'In the elementary step $\\ce{A + B -> P}$, what happens to the rate when $[\\ce{A}]$ doubles?',
    widget,
    table: rateTable({
      pieces: [
        stmt('double', 'Doubles', { x: 20, y: 75 }),
        stmt('same', 'Stays the same', { x: 56, y: 75 }),
        stmt('quad', 'Quadruples', { x: 92, y: 75 })
      ],
      fixtures: [
        kvesselFixture('v1', { x: 74, y: 35 }, {
          title: '$\\ce{A + B -> P}$',
          concDials: { A: { values: [0.10, 0.20] } },
          feedHold: { B: 6 },
          concRateLaw: { k: 0.20, orders: { A: 1 } },
          feedRule: 'pair',
          tally: true,
          w: 120,
          h: 64
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Run the vessel at $0.10$ and then at $0.20$ and watch how often A meets B.',
      'Twice as many A particles in the same box hit B twice as often.',
      'Each colliding molecule enters the rate law to the power of how many copies collide.'
    ],
    check(state) {
      if (!state.table.fixtures.v1.props.ran) {
        return { ok: false, notYet: true, msg: 'Press "Run" to watch the collisions first.' };
      }
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'same') return { ok: false, msg: 'Adding twice as many A particles gives B twice as many partners to hit.' };
      if (card.id === 'quad') return { ok: false, msg: 'Only $[\\ce{A}]$ doubled here; B stayed fixed, so A–B meetings only double.' };
      return { ok: true };
    },
    reward: {
      log: 'In $\\ce{A + B -> P}$, doubling $[\\ce{A}]$ doubles the rate.',
      title: 'Why Collisions Set Orders',
      body: 'Because one A must hit one B, doubling $[\\ce{A}]$ doubles the collision rate (order 1 in A). The same holds for B, giving $\\text{rate} = k[\\ce{A}][\\ce{B}]$.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's4-elementary-law',
    title: 'One-Step Collision Law',
    briefing: {
      speaker: SPEAKER,
      body: 'For $\\ce{A + B -> P}$, one A and one B collide, giving $\\text{rate} = k[\\ce{A}][\\ce{B}]$. Now two A particles must collide with each other in the elementary step $\\ce{2 A -> B}$.'
    },
    prompt: 'What is the rate law for the elementary step $\\ce{2 A -> B}$?',
    widget,
    table: rateTable({
      fixtures: [
        collviewFixture('view', { x: 58, y: 24 }, {
          title: '$\\ce{2 A -> B}$',
          mode: 'elementary',
          pairs: [
            { label: '2 A collide', aLabel: 'A', bLabel: 'A', prodLabel: 'B', speed: 1.0, angle: 0, reacts: true }
          ],
          w: 108,
          h: 42
        }),
        rateboardFixture('board', { x: 58, y: 57 }, {
          title: '',
          species: ['A'],
          maxOrder: 2,
          w: 108,
          h: 20
        })
      ]
    }, { w: 116, h: 72 }),
    hints: [
      'Watch how many A particles collide in this single elementary step.',
      'When two A particles must meet, doubling $[\\ce{A}]$ makes collisions four times as frequent.',
      'Each colliding A contributes a factor of $[\\ce{A}]$ to the collision rate.'
    ],
    check(state) {
      const ordA = Math.round(state.table.fixtures.board?.dials?.o0?.value ?? 0);
      if (ordA === 0) return { ok: false, notYet: true, msg: 'Set the order of A on the Elementary rate law board.' };
      if (ordA === 1) return { ok: false, msg: 'Count how many A particles meet in the collision.' };
      return { ok: true };
    },
    reward: {
      log: 'Elementary step $\\ce{2 A -> B}$ has $\\text{rate} = k[\\ce{A}]^2$.',
      title: 'Elementary Rate Law',
      body: 'Two A must meet in this one collision. Double $[\\ce{A}]$ and A–A meetings happen four times as often, as on the rate-law bench, so $\\text{rate} = k[\\ce{A}]^2$.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-match-mechanism',
    title: 'Testing a Mechanism',
    choice: { slot: 'ans', options: ['m1', 'm2', 'm3'] },
    briefing: {
      speaker: SPEAKER,
      body: 'A mechanism is the list of elementary steps a reaction goes through. A valid one adds up to the overall equation, and the particles colliding in its slow step match the measured rate law.'
    },
    prompt: 'Which mechanism matches the measured rate law?',
    widget,
    table: rateTable({
      pieces: [
        stmt('m1', 'Slow $\\ce{2 NO2 -> NO3 + NO}$, then fast $\\ce{NO3 + CO -> NO2 + CO2}$', { x: 20, y: 75 }),
        stmt('m2', 'One slow step: $\\ce{NO2 + CO -> NO + CO2}$', { x: 56, y: 75 }),
        stmt('m3', 'Fast $\\ce{2 NO2 -> NO3 + NO}$, then slow $\\ce{NO3 + CO -> NO2 + CO2}$', { x: 92, y: 75 })
      ],
      fixtures: [
        plaqueFixture('obs', 'Lab measurements', { x: 74, y: 35 }, [
          'Overall: $\\ce{NO2 + CO -> NO + CO2}$',
          'Measured: $\\text{rate} = k[\\ce{NO2}]^2$'
        ], { w: 112, h: 56 })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 129, y: 75 }, size: { w: 34, h: 10 } }]
      }
    }, { w: 148, h: 88, recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Find the slow step in each candidate mechanism.',
      'Check the plate: which reactant appears in the rate law, and to what power?',
      'Write the rate law of each slow step from its colliding particles and compare it with the plate.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a mechanism.' };
      if (card.id === 'm2') return { ok: false, msg: 'A slow step where $\\ce{NO2}$ meets $\\ce{CO}$ would give $\\text{rate} = k[\\ce{NO2}][\\ce{CO}]$. Compare that with the measured rate law.' };
      if (card.id === 'm3') return { ok: false, msg: 'Here the slow step is the second one, where $\\ce{CO}$ collides, so $[\\ce{CO}]$ would be in the rate law. Compare that with the measured rate law.' };
      return { ok: true };
    },
    reward: {
      log: 'Only a slow $2\\text{ }\\ce{NO2}$ step gives $\\text{rate} = k[\\ce{NO2}]^2$.',
      title: 'Matching Rate Laws',
      body: 'Only a slow step where two $\\ce{NO2}$ meet gives $\\text{rate} = k[\\ce{NO2}]^2$. $\\ce{CO}$ joins later, in the fast step, so how much $\\ce{CO}$ there is does not change the rate.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-pre-eq',
    title: 'Fast Pre-Equilibrium',
    beyondAp: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Step 1 ($\\ce{2 NO <=> N2O2}$) is fast and goes both ways, so two $\\ce{NO}$ collide to keep $[\\ce{N2O2}]$ proportional to $[\\ce{NO}]^2$. Step 2 ($\\ce{N2O2 + O2 -> 2 NO2}$) is slow.'
    },
    prompt: 'What is the rate law of the overall reaction, in terms of $\\ce{NO}$ and $\\ce{O2}$?',
    widget,
    table: rateTable({
      fixtures: [
        kvesselFixture('v1', { x: 37, y: 29 }, {
          title: '',
          mode: 'twostep',
          speciesLabels: { a: 'NO', i: 'N₂O₂', o: 'O₂', b: 'NO₂' },
          twoStep: { mode: 'preeq', k1f: 0.4, k1r: 0.3, k2: 0.04, a0: 1.0, b0: 1.0 },
          tMax: 60,
          w: 66,
          h: 50
        }),
        rateboardFixture('board', { x: 99, y: 29 }, {
          title: '',
          species: ['NO', 'O₂'],
          maxOrder: 2,
          w: 54,
          h: 50
        }),
        // The two steps stay on the bench after the briefing closes.
        plaqueFixture('mech', 'Mechanism', { x: 65, y: 65 }, [
          'Step 1, fast both ways: $\\ce{2 NO <=> N2O2}$',
          'Step 2, slow: $\\ce{N2O2 + O2 -> 2 NO2}$'
        ], { w: 122 })
      ]
    }, { w: 130, h: 78 }),
    hints: [
      'Find the slow step on the Mechanism plate and the particles that collide in it.',
      'The slow step sets the rate, but intermediate $\\ce{N2O2}$ cannot appear in the final rate law.',
      'Swap $\\ce{N2O2}$ for the $2\\text{ }\\ce{NO}$ that make it in Step 1, then count the $\\ce{NO}$ and $\\ce{O2}$.'
    ],
    check(state) {
      const d = state.table.fixtures.board?.dials || {};
      const o0 = Math.round(d.o0?.value ?? 0); const o1 = Math.round(d.o1?.value ?? 0);
      if (o0 === 0 && o1 === 0) return { ok: false, notYet: true, msg: 'Set the order of $\\ce{NO}$ and of $\\ce{O2}$ on the board.' };
      if (o0 === 1 && o1 === 1) return { ok: false, msg: 'Check how many $\\ce{NO}$ particles make one $\\ce{N2O2}$ in Step 1.' };
      if (o0 === 0) return { ok: false, msg: '$\\ce{NO}$ belongs in the rate law because the slow step uses $\\ce{N2O2}$, which is made from $\\ce{NO}$.' };
      if (o1 === 0) return { ok: false, msg: '$\\ce{O2}$ collides in the slow step, so $[\\ce{O2}]$ belongs in the rate law.' };
      if (o0 !== 2 || o1 !== 1) return { ok: false, msg: 'Replace $\\ce{N2O2}$ in the slow step with $2\\text{ }\\ce{NO}$ from Step 1, then count $\\ce{NO}$ and $\\ce{O2}$.' };
      return { ok: true };
    },
    reward: {
      log: 'Overall $\\text{rate} = k[\\ce{NO}]^2[\\ce{O2}]$.',
      title: 'Pre-Equilibrium Rate Law',
      body: 'The slow step uses $\\ce{N2O2}$ and $\\ce{O2}$, and Step 1 ties $[\\ce{N2O2}]$ to $[\\ce{NO}]^2$, giving $\\text{rate} = k[\\ce{NO}]^2[\\ce{O2}]$.',
      math: {
        find: 'the overall rate law, using only $\\ce{NO}$ and $\\ce{O2}$',
        key: [['k_2', 'the rate constant of the slow step'], ['K', 'the equilibrium constant of the fast step']],
        steps: [
          { tex: '\\text{rate} = k_2[\\ce{N2O2}][\\ce{O2}]', say: 'The slow step sets the rate. One $\\ce{N2O2}$ and one $\\ce{O2}$ collide in it.' },
          { tex: '\\hl{K} = \\frac{[\\ce{N2O2}]}{[\\ce{NO}]^2}', say: 'Step 1 runs both ways fast enough to stay at equilibrium, so its $K$ holds.' },
          { tex: '[\\ce{N2O2}] = \\hl{K[\\ce{NO}]^2}', say: 'Multiply both sides by $[\\ce{NO}]^2$ to get $[\\ce{N2O2}]$ alone.' },
          { tex: '\\text{rate} = k_2 \\hl{K[\\ce{NO}]^2}[\\ce{O2}]', say: 'Put that in place of $[\\ce{N2O2}]$, the intermediate the lab cannot measure.' },
          { tex: '\\text{rate} = \\hl{k}[\\ce{NO}]^2[\\ce{O2}]', say: 'Two constants multiplied are one constant, $k = k_2 K$.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-two-hump-profile',
    title: 'Two Hills, One Slow Step',
    briefing: {
      speaker: SPEAKER,
      body: 'On a two-step energy profile, each hill is one step. A taller climb means a slower step, and the valley between them holds the intermediate.'
    },
    prompt: 'What is the activation energy of the step that sets the overall rate?',
    entry: { id: 'ea_rds', label: '$E_a$ of slow step', unit: '$\\frac{\\text{kJ}}{\\text{mol}}$' },
    widget,
    table: rateTable({
      fixtures: [
        kprofileFixture('prof', { x: 58, y: 34 }, {
          title: '',
          reactants: 30,
          ts: 95,
          valley: 55,
          ts2: 75,
          products: 15,
          noProgress: true,
          // The close-up plays one A–B + C swap, which is not this two-step path: the profile is read on its own.
          closeUp: false,
          w: 108,
          h: 62
        })
      ]
    }, { w: 116, h: 70 }),
    hints: [
      'Read the energy of each peak and the valley between them.',
      'Each step climbs from the level right before it to its own peak.',
      'The step with the taller climb is the slower step that sets the overall rate.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'ea_rds');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Type the activation energy in $\\frac{\\text{kJ}}{\\text{mol}}$.' };
      if (Math.abs(val - 65) <= 0.5) return { ok: true };
      if (Math.abs(val - 20) <= 0.5) return { ok: false, msg: 'That is the climb of the second step; compare it with the climb of the first.' };
      if (Math.abs(val - 95) <= 0.5) return { ok: false, msg: 'The first peak is at $95\\,\\frac{\\text{kJ}}{\\text{mol}}$, but Step 1 starts at the reactants level (30), not at zero.' };
      return { ok: false, msg: 'Check the climb of each step: from where it starts to where its own peak is.' };
    },
    reward: {
      log: 'Slow step $E_a = 95 - 30 = 65\\,\\frac{\\text{kJ}}{\\text{mol}}$.',
      title: 'Two-Step Profile',
      body: 'Step 1 climbs $65\\,\\frac{\\text{kJ}}{\\text{mol}}$ (30 to 95) while Step 2 climbs $20\\,\\frac{\\text{kJ}}{\\text{mol}}$ (55 to 75), so Step 1 is the rate-determining step.'
    }
  }
];

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const runFx = fixture => ({ run: { fixture } });

export const SOLUTIONS = [
  [put('e1', 'tray:stack'), put('e2', 'tray:stack')],
  [put('NO3', 'slot:ans')],
  [runFx('v1'), dial('v1', 'stepSpeed', 2), runFx('v1'), put('slow', 'slot:ans')],
  [runFx('v1'), dial('v1', 'A', 2), runFx('v1'), put('double', 'slot:ans')],
  [dial('board', 'o0', 2)],
  [put('m1', 'slot:ans')],
  [dial('board', 'o0', 2), dial('board', 'o1', 1)],
  [{ type: { entry: 'ea_rds', value: '65' } }]
];

export const MISSES = [
  [put('e1', 'tray:stack')],
  [put('NO2', 'slot:ans')],
  [runFx('v1'), put('fast', 'slot:ans')],
  [runFx('v1'), put('quad', 'slot:ans')],
  [dial('board', 'o0', 1)],
  [put('m2', 'slot:ans')],
  [dial('board', 'o0', 1), dial('board', 'o1', 1)],
  [{ type: { entry: 'ea_rds', value: '20' } }]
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
