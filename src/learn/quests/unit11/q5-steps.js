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

export const meta = { stageCount: 7 };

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
        eqn('e1', { x: 25, y: 18 }, [[2, 'NO₂']], [[1, 'NO₃'], [1, 'NO']], 0, { hideDH: true }),
        eqn('e2', { x: 25, y: 38 }, [[1, 'NO₃'], [1, 'CO']], [[1, 'NO₂'], [1, 'CO₂']], 0, { hideDH: true })
      ],
      fixtures: [
        stackFixture('wanted', { x: 126, y: 28 }, {
          tray: 'stack',
          target: TARGET_SUM,
          hideSum: true,
          neutralSum: true,
          w: 44,
          h: 44
        })
      ],
      zones: {
        trays: [
          { id: 'stack', label: 'The stack', at: { x: 76, y: 30 }, size: { w: 48, h: 46 }, cell: 46, cellH: 14 }
        ]
      }
    }),
    hints: [
      'Look at which substances appear on the right of Step 1 and on the left of Step 2.',
      'Anything made on the right of Step 1 and used on the left of Step 2 cancels out.',
      'The overall equation keeps only what is left after matching substances on opposite sides cancel.'
    ],
    check(state) {
      const r = stackRead(state.table, 'wanted');
      if (r.empty) return { ok: false, notYet: true, msg: 'Move step cards into "The stack".' };
      if (!r.matches) return { ok: false, msg: 'Something is still left over. Try putting both cards in the stack.' };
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
        stmt('NO3', '$\\ce{NO3}$', { x: 118, y: 14 }),
        stmt('NO2', '$\\ce{NO2}$', { x: 118, y: 28 }),
        stmt('CO', '$\\ce{CO}$', { x: 118, y: 42 })
      ],
      fixtures: [
        plaqueFixture('steps', 'Two-step path', { x: 48, y: 15 }, [
          'Step 1: $\\ce{NO2 + NO2 -> NO3 + NO}$',
          'Step 2: $\\ce{NO3 + CO -> NO2 + CO2}$',
          'Overall: $\\ce{NO2 + CO -> NO + CO2}$'
        ], { w: 78 }),
        // The two steps played as collisions, atom by atom (`rate-steps.js`): which species exist, and when.
        stepsFixture('viewer', { x: 48, y: 54 }, { mech: 'no2co', w: 88, h: 42 })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 118, y: 60 }, size: { w: 46, h: 12 } }]
      }
    }, { w: 148, h: 80 }),
    hints: [
      'Compare the two steps with the overall equation on the plate.',
      'Look for a substance that appears in the steps but is missing from the overall equation.',
      'An intermediate is made in Step 1 and consumed in Step 2.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'NO2') return { ok: false, msg: '$\\ce{NO2}$ is a starting reactant in the overall equation, not something created only in Step 1.' };
      if (card.id === 'CO') return { ok: false, msg: '$\\ce{CO}$ is a starting reactant in the overall equation.' };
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
      body: 'Here Step 1 makes intermediate I and Step 2 turns I into product P. Like people passing a bucket down a line, one step limits the whole pace.'
    },
    prompt: 'Which step controls how fast the final product P forms?',
    widget,
    table: rateTable({
      pieces: [
        stmt('slow', 'The slower step', { x: 118, y: 10 }),
        stmt('fast', 'The faster step', { x: 118, y: 24 }),
        stmt('equal', 'Both steps equally', { x: 118, y: 38 })
      ],
      fixtures: [
        kvesselFixture('v1', { x: 48, y: 28 }, {
          title: 'Two-step vessel',
          mode: 'twostep',
          twoStep: { mode: 'seq', k1f: 0.02, k1r: 0, k2: 0.5, a0: 1.0, b0: 0 },
          twoStepDial: {
            label: 'Step speeds',
            options: ['Slow 1, Fast 2', 'Fast 1, Slow 2'],
            presets: [
              { label: 'Slow 1, Fast 2', k1f: 0.02, k2: 0.5 },
              { label: 'Fast 1, Slow 2', k1f: 0.5, k2: 0.02 }
            ]
          },
          tMax: 60,
          w: 84,
          h: 44
        })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 118, y: 52 }, size: { w: 46, h: 12 } }]
      }
    }),
    hints: [
      'Compare how fast product P climbs in both step-speed presets.',
      'Watch how fast product P forms in both runs, and whether intermediate I builds up.',
      'Just like a bucket line, the whole reaction can only finish as fast as its bottleneck.'
    ],
    check(state) {
      if (!state.table.fixtures.v1.props.ran) {
        return { ok: false, notYet: true, msg: 'Press "Run" on the two-step vessel to see how product P forms first.' };
      }
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose an answer.' };
      if (card.id === 'fast') return { ok: false, msg: 'Making one step fast still leaves product P waiting on the slow step.' };
      if (card.id === 'equal') return { ok: false, msg: 'Look at the two runs: changing which step is slow changes how much intermediate builds up, while product P still waits on the slow step.' };
      return { ok: true };
    },
    reward: {
      log: 'The slowest step is the rate-determining step.',
      title: 'Rate-Determining Step',
      body: 'The slowest step is the bottleneck that controls the overall speed. Chemists call it the rate-determining step.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-elementary-law',
    title: 'One-Step Collision Law',
    briefing: {
      speaker: SPEAKER,
      body: 'An overall equation cannot tell you the rate law, but a single elementary step can: its orders match the particles colliding in that step.'
    },
    prompt: 'What is the rate law for the elementary step $\\ce{2 A -> B}$?',
    widget,
    table: rateTable({
      fixtures: [
        collviewFixture('view', { x: 42, y: 28 }, {
          title: 'Elementary step: 2 A → B',
          mode: 'elementary',
          pairs: [
            { label: '2 A collide', aLabel: 'A', bLabel: 'A', preLabel: '1 A + 1 A', prodLabel: 'B formed', speed: 1.0, angle: 0, reacts: true }
          ],
          w: 70,
          h: 44
        }),
        rateboardFixture('board', { x: 114, y: 28 }, {
          title: 'Elementary rate law',
          species: ['A'],
          maxOrder: 2,
          w: 54,
          h: 30
        })
      ]
    }),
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
      body: 'For a single elementary step, the order matches the number of colliding particles. Two colliding A particles give $\\text{rate} = k[\\ce{A}]^2$.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-match-mechanism',
    title: 'Testing a Mechanism',
    choice: { slot: 'ans', options: ['m1', 'm2', 'm3'] },
    briefing: {
      speaker: SPEAKER,
      body: 'A valid mechanism must add up to the overall equation, and its slow step\'s colliding particles must match the measured rate law.'
    },
    prompt: 'Which mechanism matches the measured rate law?',
    widget,
    table: rateTable({
      pieces: [
        stmt('m1', '1 (slow): $\\ce{2 NO2 -> NO3 + NO}$; 2 (fast): $\\ce{NO3 + CO -> NO2 + CO2}$', { x: 112, y: 10 }),
        stmt('m2', 'Single slow step: $\\ce{NO2 + CO -> NO + CO2}$', { x: 112, y: 24 }),
        stmt('m3', '1 (slow): $\\ce{NO2 + CO -> NO3 + C}$; 2 (fast): $\\ce{NO3 + C -> NO + CO2}$', { x: 112, y: 38 })
      ],
      fixtures: [
        plaqueFixture('obs', 'Lab measurements', { x: 38, y: 28 }, [
          'Overall: $\\ce{NO2 + CO -> NO + CO2}$',
          'Measured: $\\text{rate} = k[\\ce{NO2}]^2$',
          'Changing $[\\ce{CO}]$ has zero effect'
        ], { w: 66 })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 112, y: 52 }, size: { w: 60, h: 12 } }]
      }
    }),
    hints: [
      'Find the slow step in each candidate mechanism.',
      'Check the plate: which reactant appears in the rate law, and to what power?',
      'Write the rate law of each slow step from its colliding particles and compare it with the plate.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a mechanism.' };
      if (card.id === 'm2' || card.id === 'm3') return { ok: false, msg: 'A slow step with $\\ce{NO2 + CO}$ would give $\\text{rate} = k[\\ce{NO2}][\\ce{CO}]$, which depends on $[\\ce{CO}]$.' };
      return { ok: true };
    },
    reward: {
      log: 'Only a slow $2\\text{ }\\ce{NO2}$ step gives $\\text{rate} = k[\\ce{NO2}]^2$.',
      title: 'Matching Rate Laws',
      body: 'Only a slow $2\\text{ }\\ce{NO2}$ step gives $\\text{rate} = k[\\ce{NO2}]^2$ without $[\\ce{CO}]$. A valid mechanism must match both the overall equation and the measured rate law.'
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
        kvesselFixture('v1', { x: 44, y: 28 }, {
          title: 'Pre-equilibrium run',
          mode: 'twostep',
          speciesLabels: { a: 'NO', i: 'N₂O₂', o: 'O₂', b: 'NO₂' },
          twoStep: { mode: 'preeq', k1f: 0.4, k1r: 0.3, k2: 0.04, a0: 1.0, b0: 1.0 },
          tMax: 60,
          w: 76,
          h: 44
        }),
        rateboardFixture('board', { x: 118, y: 28 }, {
          title: 'Overall rate law',
          species: ['NO', 'O₂'],
          maxOrder: 2,
          w: 56,
          h: 38
        })
      ]
    }),
    hints: [
      'Look at how $\\ce{N2O2}$ and $\\ce{NO2}$ change over time on the graph.',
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
      body: 'The slow step uses $\\ce{N2O2}$ and $\\ce{O2}$, and Step 1 ties $[\\ce{N2O2}]$ to $[\\ce{NO}]^2$, giving $\\text{rate} = k[\\ce{NO}]^2[\\ce{O2}]$. Intermediates never appear in the overall rate law.'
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
    entry: { id: 'ea_rds', label: '$E_a$ of slow step', unit: '$\\text{kJ}/\\text{mol}$' },
    widget,
    table: rateTable({
      fixtures: [
        kprofileFixture('prof', { x: 75, y: 28 }, {
          title: 'Two-step energy profile (kJ/mol)',
          reactants: 30,
          ts: 95,
          valley: 55,
          ts2: 75,
          products: 15,
          noProgress: true,
          w: 104,
          h: 44
        })
      ]
    }),
    hints: [
      'Read the energy of each peak and the valley between them.',
      'Each step climbs from the level right before it to its own peak.',
      'The step with the taller climb is the slower step that sets the overall rate.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'ea_rds');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Type the activation energy in $\\text{kJ}/\\text{mol}$.' };
      if (Math.abs(val - 65) <= 0.5) return { ok: true };
      if (Math.abs(val - 20) <= 0.5) return { ok: false, msg: 'That is the climb of the second step; compare it with the climb of the first.' };
      if (Math.abs(val - 95) <= 0.5) return { ok: false, msg: 'The first peak is at $95\\text{ kJ}/\\text{mol}$, but Step 1 starts at the reactants level (30), not at zero.' };
      return { ok: false, msg: 'Check the climb of each step: from where it starts to where its own peak is.' };
    },
    reward: {
      log: 'Slow step $E_a = 95 - 30 = 65\\text{ kJ}/\\text{mol}$.',
      title: 'Two-Step Profile',
      body: 'Step 1 climbs $65\\text{ kJ}/\\text{mol}$ (30 to 95) while Step 2 climbs $20\\text{ kJ}/\\text{mol}$ (55 to 75), so Step 1 is the rate-determining step.'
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
  [dial('board', 'o0', 2)],
  [put('m1', 'slot:ans')],
  [dial('board', 'o0', 2), dial('board', 'o1', 1)],
  [{ type: { entry: 'ea_rds', value: '65' } }]
];

export const MISSES = [
  [put('e1', 'tray:stack')],
  [put('NO2', 'slot:ans')],
  [runFx('v1'), put('fast', 'slot:ans')],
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
