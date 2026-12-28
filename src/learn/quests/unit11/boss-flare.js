/**
 * boss-flare.js — Learn world 11 elite: THE FLARE.
 *
 * The runaway cracking tower spiking across Quicklight's storm belt. Five phases
 * re-test each bench's core idea on a fresh flare case, with The Flare watching
 * from the top-right corner of the tabletop (`x >= 126.5, y <= 23.5`).
 *
 * Every figure comes from `planFoe(1..5)` in `engine/ratedata.js`.
 * Clearing the last phase files `clue_quicklight_flare`. Pays no XP.
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { planFoe } from '../../engine/ratedata.js';
import {
  rateTable,
  kvesselFixture,
  rateslogFixture,
  rateboardFixture,
  kprofileFixture,
  plaqueFixture,
  stmt
} from '../../table/kits/rate.js';
import { markFights } from '../../table/near.js';

export const meta = { stageCount: 5 };

export const BUILDS_ON = [
  'unit11/q1-watch',
  'unit11/q2-law',
  'unit11/q3-time',
  'unit11/q4-collide',
  'unit11/q5-steps',
  'unit11/q6-shortcut'
];

export const CLUE_ID = 'clue_quicklight_flare';
const SPEAKER = 'Vess';

export function toolNoteFor() { return null; }

const FLARE_FOE = [{ id: 'flare', label: 'The Flare' }];

const widget = { type: 'table', inspect() { return []; } };

const p1 = planFoe(1);
const p2 = planFoe(2);
const p3 = planFoe(3);
const p4 = planFoe(4);
const p5 = planFoe(5);

const DEBRIEF = {
  title: 'The Flare stabilized',
  body: 'You measured the tower\'s surge rate, rate law, half-lives, ignition barrier, and mechanism, shutting down the runaway flare.',
  filed: 'Filed: the tower was seeded with a catalytic powder whose slow intermediate step matches the Fifth additive signature.'
};

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 'p1-rate',
    title: 'Phase 1 · Tower Surge',
    prompt: 'What is the average rate of consumption between 5 s and 15 s?',
    entry: { id: 'rate', label: 'Average rate (5–15 s)', unit: '$\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$' },
    widget,
    table: rateTable({
      fixtures: [
        kvesselFixture('v1', { x: 50, y: 36 }, {
          title: p1.species,
          order: 1,
          k: 0.09,
          a0: 0.80,
          tMax: 25,
          mode: 'reactant',
          freezeAt: 1,
          noRun: true,
          markedPoints: [
            { t: p1.t1, v: p1.c1, label: '5 s: 0.50 $\\frac{\\text{mol}}{\\text{L}}$' },
            { t: p1.t2, v: p1.c2, label: '15 s: 0.20 $\\frac{\\text{mol}}{\\text{L}}$' }
          ],
          w: 94,
          h: 64
        })
      ]
    }, { w: 124, h: 72 }),
    foes: FLARE_FOE,
    encounter: {
      species: 'the flare',
      act: 'Measure Surge',
      intent: 'The Flare vents fuel from $0.50\\,\\frac{\\text{mol}}{\\text{L}}$ at 5 s to $0.20\\,\\frac{\\text{mol}}{\\text{L}}$ at 15 s.'
    },
    hints: [
      'Find the two marked points on the curve.',
      'Compare the concentrations and the times at 5 s and 15 s.',
      'Average rate is the drop in concentration divided by the elapsed time.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'rate');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Enter the average rate in $\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$.' };
      if (Math.abs(val - 0.30) < 0.01) return { ok: false, msg: '$0.30\\,\\frac{\\text{mol}}{\\text{L}}$ is the total drop, not divided by the 10 s interval.' };
      if (Math.abs(val - 0.02) < 0.002) return { ok: false, msg: 'Dividing by 15 s uses the clock reading instead of the 10 s span from 5 s to 15 s.' };
      if (Math.abs(val - p1.answer) > 0.002) return { ok: false, msg: 'Divide the concentration drop between 5 s and 15 s by the time elapsed.' };
      return { ok: true };
    },
    reward: {
      log: 'Phase 1 surge rate $= 0.030\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$.',
      title: 'Surge Measured',
      body: 'From 5 s to 15 s, concentration fell by $0.30\\,\\frac{\\text{mol}}{\\text{L}}$ in 10 s, giving $0.030\\,\\frac{\\text{mol}}{\\text{L}\\cdot\\text{s}}$.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 'p2-orders',
    title: 'Phase 2 · Reactant Manifold',
    prompt: 'What are the orders in A and B for the flare reactants?',
    widget,
    table: rateTable({
      fixtures: [
        rateslogFixture('log', { x: 31, y: 38 }, {
          title: p2.species,
          species: ['A', 'B'],
          initialRows: p2.rows,
          w: 56,
          h: 68
        }),
        rateboardFixture('board', { x: 86, y: 38 }, {
          title: '',
          species: ['A', 'B'],
          maxOrder: 2,
          w: 50,
          h: 68
        })
      ]
    }, { w: 136, h: 76 }),
    foes: FLARE_FOE,
    encounter: {
      species: 'the flare',
      act: 'Lock Manifold',
      intent: 'The Flare mixes reactants A and B across three initial-rate runs.'
    },
    hints: [
      'Pick two runs in the log where only one concentration changes.',
      'See how many times larger the rate gets in each pair.',
      'Doubling a concentration gives 1× for order 0, 2× for order 1, and 4× for order 2.'
    ],
    check(state) {
      const oA = Math.round(state.table.fixtures.board?.dials?.o0?.value ?? 0);
      const oB = Math.round(state.table.fixtures.board?.dials?.o1?.value ?? 0);
      if (oA === 0 && oB === 0) return { ok: false, notYet: true, msg: 'Set the orders of A and B on the Rate law board.' };
      if (oA !== p2.orders.A) return { ok: false, msg: 'Check the run pair in the log where only $[\\ce{A}]$ changes.' };
      if (oB !== p2.orders.B) return { ok: false, msg: 'Check the run pair in the log where only $[\\ce{B}]$ changes.' };
      return { ok: true };
    },
    reward: {
      log: 'Phase 2 rate law is $\\text{rate} = k[\\ce{A}]^2[\\ce{B}]$.',
      title: 'Manifold Orders Locked',
      body: 'Doubling $[\\ce{A}]$ quadrupled the rate (order 2) and doubling $[\\ce{B}]$ doubled it (order 1).'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 'p3-halflife',
    title: 'Phase 3 · Fuel Core',
    briefing: {
      speaker: SPEAKER,
      body: 'Read the half-life and elapsed time on the plate, then halve the fuel once for each half-life. You can type a decimal or a fraction like 1/4.'
    },
    prompt: 'What fraction of the fuel core remains after 48 s?',
    entry: { id: 'frac', label: 'Fraction left', unit: '' },
    widget,
    table: rateTable({
      fixtures: [
        plaqueFixture('core', 'Fuel core decay', { x: 49, y: 34 }, [
          'First-order breakdown',
          `Half-life = ${p3.tHalf} s`,
          'Elapsed time = 48 s'
        ], { w: 92, h: 58 })
      ]
    }, { w: 120, h: 68 }),
    foes: FLARE_FOE,
    encounter: {
      species: 'the flare',
      act: 'Time Decay',
      intent: 'The Flare fuel core breaks down by first-order kinetics with a 12 s half-life.'
    },
    hints: [
      'Read the half-life and elapsed time on the plate.',
      'Compare the elapsed time with the half-life to count how many half-lives pass.',
      'Each half-life cuts what is left in half again.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'frac');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Enter the remaining fraction (decimal or fraction).' };
      if (Math.abs(val - 0.125) < 0.005) return { ok: false, msg: '0.125 is 3 half-lives (36 s), not 4 half-lives (48 s).' };
      if (Math.abs(val - 0.25) < 0.005) return { ok: false, msg: '0.25 is 2 half-lives (24 s); 48 s is 4 half-lives.' };
      if (Math.abs(val - p3.answer) > 0.002) return { ok: false, msg: 'Count how many 12 s half-lives fit into 48 s, then halve the fuel that many times.' };
      return { ok: true };
    },
    reward: {
      log: 'Phase 3 remaining fraction after 4 half-lives = 0.0625.',
      title: 'Core Timed',
      body: 'Four 12 s half-lives leave $(\\frac{1}{2})^4 = \\frac{1}{16} = 0.0625$ of the starting fuel.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 'p4-barrier',
    title: 'Phase 4 · Ignition Barrier',
    prompt: 'What is the forward activation energy of the flare ignition?',
    entry: { id: 'ea', label: 'Forward $E_a$', unit: '$\\frac{\\text{kJ}}{\\text{mol}}$' },
    widget,
    table: rateTable({
      fixtures: [
        kprofileFixture('prof', { x: 50, y: 36 }, {
          title: `${p4.species}`,
          reactants: p4.reactants,
          ts: p4.ts,
          products: p4.products,
          noProgress: true,
          w: 94,
          h: 64
        })
      ]
    }, { w: 124, h: 72 }),
    foes: FLARE_FOE,
    encounter: {
      species: 'the flare',
      act: 'Measure Barrier',
      intent: 'The Flare holds reactants at $35\\,\\frac{\\text{kJ}}{\\text{mol}}$ behind a $115\\,\\frac{\\text{kJ}}{\\text{mol}}$ peak.'
    },
    hints: [
      'Read the reactants level and the peak level from the dashed lines.',
      'Activation energy is the climb from reactants to the peak, not the height from zero.',
      'Find how much energy reactants must gain to reach the peak.'
    ],
    check(state) {
      const val = entryNumber(state.table, 'ea');
      if (Number.isNaN(val)) return { ok: false, notYet: true, msg: 'Enter the forward activation energy in $\\frac{\\text{kJ}}{\\text{mol}}$.' };
      if (Math.abs(val - 100) < 0.5) return { ok: false, msg: '$100\\,\\frac{\\text{kJ}}{\\text{mol}}$ is the reverse climb from the products level up to the peak.' };
      if (Math.abs(val - 115) < 0.5) return { ok: false, msg: '$115\\,\\frac{\\text{kJ}}{\\text{mol}}$ is the peak height from zero; start from the reactants level instead.' };
      if (Math.abs(val - p4.answer) > 0.5) return { ok: false, msg: 'Compare the reactants level and the transition state peak on the profile.' };
      return { ok: true };
    },
    reward: {
      log: 'Phase 4 forward $E_a = 80\\,\\frac{\\text{kJ}}{\\text{mol}}$.',
      title: 'Barrier Measured',
      body: 'Climbing from reactants at $35\\,\\frac{\\text{kJ}}{\\text{mol}}$ to the peak at $115\\,\\frac{\\text{kJ}}{\\text{mol}}$ requires $80\\,\\frac{\\text{kJ}}{\\text{mol}}$.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 'p5-mechanism',
    title: 'Phase 5 · Additive Chain',
    choice: { slot: 'ans', options: ['mech1', 'mech2', 'mech3', 'mech4'] },
    prompt: 'Which mechanism matches the flare additive rate law?',
    widget,
    table: rateTable({
      pieces: [
        stmt('mech1', '1 (slow): $\\ce{X + Y -> XY}$; 2 (fast): $\\ce{XY + X -> Z}$', { x: 20, y: 67 }),
        stmt('mech2', '1 (fast): $\\ce{2 X <=> X2}$; 2 (slow): $\\ce{X2 + Y -> Z}$', { x: 56, y: 67 }),
        stmt('mech3', '1 (slow): $\\ce{X + X -> X2}$; 2 (fast): $\\ce{X2 + Y -> Z}$', { x: 92, y: 67 }),
        stmt('mech4', '1 (fast): $\\ce{2 Y <=> Y2}$; 2 (slow): $\\ce{X + Y2 -> Z}$', { x: 128, y: 67 })
      ],
      fixtures: [
        plaqueFixture('obs', p5.species, { x: 60, y: 32 }, [
          `Measured: ${p5.measuredLaw}`,
          'Overall: $\\ce{2 X + Y -> Z}$'
        ], { w: 112, h: 54 })
      ],
      zones: {
        slots: [{ id: 'ans', label: 'Answer', at: { x: 74, y: 79 }, size: { w: 36, h: 10 } }]
      }
    }, { w: 148, h: 90, recorder: { at: { x: 4, y: 87.5 }, size: { w: 5, h: 3.4 } } }),
    foes: FLARE_FOE,
    encounter: {
      species: 'the flare',
      act: 'Shut Down',
      intent: 'The Flare additive follows $\\text{rate} = k[\\ce{X}]^2[\\ce{Y}]$.'
    },
    hints: [
      'Read the measured rate law on the plate.',
      'Check the slow step in each candidate mechanism.',
      'A fast reversible first step ties its intermediate to the starting reactants.'
    ],
    check(state) {
      const card = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!card) return { ok: false, notYet: true, msg: 'Choose a mechanism.' };
      if (card.id === 'mech1') return { ok: false, msg: 'A slow Step 1 of $\\ce{X + Y}$ gives $\\text{rate} = k[\\ce{X}][\\ce{Y}]$, first order in X.' };
      if (card.id === 'mech3') return { ok: false, msg: 'A slow Step 1 of $2\\text{ }\\ce{X}$ gives $\\text{rate} = k[\\ce{X}]^2$, which has no $[\\ce{Y}]$ dependence.' };
      if (card.id === 'mech4') return { ok: false, msg: 'Fast $\\ce{2 Y <=> Y2}$ followed by slow $\\ce{X + Y2}$ gives $\\text{rate} = k[\\ce{X}][\\ce{Y}]^2$, not $k[\\ce{X}]^2[\\ce{Y}]$.' };
      return { ok: true };
    },
    reward: {
      log: 'Phase 5 pre-equilibrium mechanism matches $\\text{rate} = k[\\ce{X}]^2[\\ce{Y}]$.',
      title: 'The Flare Halted',
      body: 'Pre-equilibrium $\\ce{2 X <=> X2}$ followed by slow $\\ce{X2 + Y -> Z}$ matches $\\text{rate} = k[\\ce{X}]^2[\\ce{Y}]$ and shuts down the flare.'
    }
  }
];

const put = (piece, to) => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });

export const SOLUTIONS = [
  [{ type: { entry: 'rate', value: '0.03' } }],
  [dial('board', 'o0', 2), dial('board', 'o1', 1)],
  [{ type: { entry: 'frac', value: '0.0625' } }],
  [{ type: { entry: 'ea', value: '80' } }],
  [put('mech2', 'slot:ans')]
];

export const MISSES = [
  [{ type: { entry: 'rate', value: '0.30' } }],
  [dial('board', 'o0', 1), dial('board', 'o1', 1)],
  [{ type: { entry: 'frac', value: '0.125' } }],
  [{ type: { entry: 'ea', value: '100' } }],
  [put('mech3', 'slot:ans')]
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

markFights(STAGES);
