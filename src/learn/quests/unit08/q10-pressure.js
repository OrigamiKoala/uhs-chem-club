/**
 * Unit 8 · Bench 10 — Equilibrium in Pressures (q10-pressure), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, TEE-2).
 *
 * Gas equilibria worked in partial pressures. Eight stages:
 *   1  PREDICT: is K in pressures the same number as K in concentrations?
 *   2  TYPED: K_c from K_P                                                 -> one power of RT for each extra mole of gas
 *   3  TYPED: how much PCl5 split, from the total pressure alone
 *   4  the same gas behind fixed walls and under a piston: which splits more?
 *   5  argon let into each: which way does each go?                        -> the partial pressures decide, not the total
 *   6  TYPED: K_P for a solid that breaks into two gases, from one gauge
 *   7  TYPED: the volume at which that solid runs out
 *   8  SEALED, TYPED: K for a reaction made from two others, one of them halved
 *
 * Every number is `engine/eqdata-pressure.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { stmt } from '../../table/kits/heat.js';
import { pansTable } from '../../table/kits/pans.js';
import { kpflaskFixture, kpwallsFixture, kpsolidFixture, kpsumFixture } from '../../table/kits/pans-pressure.js';
import { PCL, RT_PCL, KC_PCL, FIXED, NHS, KP_NHS, V_GONE, RT_NHS, SHIFT, K_SHIFT } from '../../engine/eqdata-pressure.js';
import { choiceShape, picked, typedCheck, choiceCheck, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';

const QUEST_KEY = 'unit08/q10-pressure';
const GUESS = { same: '$K_P = K_c$', more: '$K_P > K_c$', less: '$K_P < K_c$' };
const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };

export const VOCABULARY = [];

export const BUILDS_ON = ['unit08/q5-ice', 'unit08/q6-lean', 'unit04/q4-mixtures'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => pansTable({ fixtures: [fixture] }, { ...TYPED_BOUNDS, recorder: { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } } });

const guess = choiceShape(stmt, [['same', GUESS.same], ['more', GUESS.more], ['less', GUESS.less]], 'My prediction');
const walls = choiceShape(stmt, [['fixed', 'Behind fixed walls'], ['piston', 'Under the piston'], ['same', 'The same in both']]);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-predict',
    title: 'Two Ways to Count a Gas',
    choice: guess.choice,
    predict: true,
    leadIn: true,
    briefing: {
      speaker: SPEAKER,
      body: '$K_P$ is worked out from partial pressures in atm. $K_c$ is worked out from the same gases as concentrations in $\\frac{\\text{mol}}{\\text{L}}$.'
    },
    prompt: 'Predict: how does $K_P$ compare with $K_c$ for this reaction?',
    widget,
    table: pansTable({ pieces: guess.pieces, zones: guess.zones, fixtures: [kpflaskFixture('flask', CHOICE_AT, 'predict')] }, CHOICE_BOUNDS),
    hints: [
      'Count the moles of gas on each side of the equation.',
      'Compare the size of a pressure in atm with the same gas as a concentration at this temperature.',
      'If every number in the fraction changes by one factor, ask whether that factor cancels.'
    ],
    check: state => (picked(state) ? { ok: true } : { ok: false, notYet: true, msg: 'Choose a prediction.' }),
    onClear(state) { const card = picked(state); if (card) remember(QUEST_KEY, card.id); },
    reward: { log: 'Prediction locked: $K_P$ against $K_c$.', title: 'Prediction Locked', body: 'Next, $K_c$ is worked out for this flask from its $K_P$ and its temperature.' }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-kc',
    title: 'From Pressure to Concentration',
    briefing: {
      speaker: SPEAKER,
      body: 'The gas law ties the two together: $P = \\frac{n}{V}RT$, so every pressure is a concentration multiplied by $RT$.',
      worked: {
        find: '$K_c$ for $\\ce{2 NO2(g) <=> N2O4(g)}$ at 298 K, where $K_P = 6.7$',
        steps: [
          { tex: 'K_P = \\frac{[\\ce{N2O4}]\\,RT}{([\\ce{NO2}]\\,RT)^2} = \\frac{K_c}{RT}', say: 'Write each pressure as a concentration times $RT$, and cancel.' },
          { tex: 'RT = 0.08206 \\times \\hl{298} = 24.5', say: 'Work out $RT$ in $\\frac{\\text{L}\\cdot\\text{atm}}{\\text{mol}}$.' },
          { tex: 'K_c = K_P \\times RT = \\hl{6.7} \\times \\hl{24.5} = \\hl{160}', say: 'Here one $RT$ was left below the fraction, so it moves up.' }
        ]
      }
    },
    get prompt() {
      const g = recall(QUEST_KEY); const ask = 'What is $K_c$ for this reaction at 523 K?';
      return g && GUESS[g] ? `You predicted ${GUESS[g]}. ${ask}` : ask;
    },
    entry: { id: 'kc', label: '$K_c$', unit: '' },
    widget,
    table: typedTable(kpflaskFixture('flask', TYPED_AT, 'kc')),
    hints: [
      'Write $K_P$ with each pressure replaced by a concentration times $RT$.',
      'Compare how many factors of $RT$ stand above the fraction with how many stand below it.',
      'One factor of $RT$ is left over, so think about which side of the equation it belongs to.'
    ],
    check: typedCheck('kc', KC_PCL, {
      ask: 'Type $K_c$.', tol: 0.03,
      misses: [
        [PCL.KP * RT_PCL, 'You multiplied by $RT$. Two gases stand above the fraction and one below, so an $RT$ is left on top of $K_P$.'],
        [PCL.KP, 'That is $K_P$. The factors of $RT$ do not all cancel here.'],
        [PCL.KP / RT_PCL ** 2, 'Only one factor of $RT$ is left after the one below the fraction cancels.'],
        [PCL.KP / (8.314 * PCL.T), 'The pressures are in atm, so use the gas constant printed on the bench.']
      ],
      other: 'Find $RT$ at 523 K first, then decide whether $K_P$ is divided or multiplied by it.'
    }),
    reward: {
      log: '$K_P = K_c(RT)^{\\Delta n}$, with $\\Delta n = +1$ here.',
      title: 'One Factor of $RT$',
      get body() { return `${recall(QUEST_KEY) === 'more' ? 'Your prediction held. ' : ''}Two moles of gas form from one, so one $RT$ stays above the fraction and $K_P$ is 43 times $K_c$. With equal moles of gas on both sides, the two would be the same number.`; },
      math: {
        find: '$K_c$ from $K_P$ at 523 K',
        steps: [
          { tex: 'K_P = \\frac{[\\ce{PCl3}]\\,RT \\times [\\ce{Cl2}]\\,RT}{[\\ce{PCl5}]\\,RT} = K_c \\times RT', say: 'Two factors of $RT$ stand above and one below, so one is left.' },
          { tex: 'RT = 0.08206 \\times \\hl{523} = 42.9', say: 'Work out $RT$ at the flask\'s temperature.' },
          { tex: 'K_c = \\frac{K_P}{RT} = \\frac{\\hl{1.80}}{\\hl{42.9}} = \\hl{0.042}', say: 'Divide to get back to concentrations.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-total',
    title: 'What the Gauge Gives Away',
    briefing: {
      speaker: SPEAKER,
      body: 'This flask was filled with $\\ce{PCl5}$ alone, and only its total pressure was read afterwards. Temperature and volume have not changed.'
    },
    prompt: 'What percent of the $\\ce{PCl5}$ has split?',
    entry: { id: 'pct', label: '$\\ce{PCl5}$ split', unit: '%' },
    widget,
    table: typedTable(kpflaskFixture('flask', TYPED_AT, 'split')),
    hints: [
      'Compare the pressure that was put in with the pressure on the gauge now.',
      'Write a change row for the reaction, and add up its three pressures at the end.',
      'Each $\\ce{PCl5}$ that splits leaves one more molecule than before, so the rise in pressure counts the splits.'
    ],
    check: typedCheck('pct', 100 * FIXED.split, {
      ask: 'Type the percent that split.', tol: 0.02,
      misses: [
        [FIXED.split, 'That is the fraction. The entry is in percent.'],
        [100 * (1 - FIXED.split), 'That is the percent still whole.'],
        [(100 * 1.2) / 3.2, 'Compare what split with the $\\ce{PCl5}$ that was put in, not with the total now.'],
        [160, 'The total grew to 160% of the start. Only the growth counts molecules that split.'],
        [30, 'One molecule becomes two, so each split adds one molecule and not two.']
      ],
      other: 'Call the pressure of $\\ce{PCl5}$ that split $x$. The total is then $(2.00 - x) + x + x$.'
    }),
    reward: {
      log: 'Total rose by 1.20 atm: 60% split.',
      title: 'One Gauge Is Enough',
      body: 'The total rose from 2.00 to 3.20 atm, and every split adds one molecule, so 1.20 atm of $\\ce{PCl5}$ is gone. From there every partial pressure follows, and so does $K_P$.',
      math: {
        find: 'the share of $\\ce{PCl5}$ that split',
        steps: [
          { tex: 'P_{\\text{total}} = (2.00 - x) + x + x = 2.00 + x', say: 'Add the three pressures at equilibrium.' },
          { tex: 'x = \\hl{3.20} - \\hl{2.00} = 1.20\\text{ atm}', say: 'The rise in the total is the $\\ce{PCl5}$ that split.' },
          { tex: '\\frac{\\hl{1.20}}{\\hl{2.00}} \\times 100\\% = \\hl{60\\%}', say: 'Compare it with what was put in.' },
          { tex: 'K_P = \\frac{1.20 \\times 1.20}{0.80} = \\hl{1.80}', say: 'The pressures give back the $K_P$ of this flask.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-piston',
    title: 'Walls That Give',
    choice: walls.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Both vessels start with the same amount of $\\ce{PCl5}$ at 2.00 atm. One has fixed walls, and the other has a piston that keeps the total pressure at 2.00 atm.'
    },
    prompt: 'In which vessel does more of the $\\ce{PCl5}$ split?',
    widget,
    table: pansTable({ pieces: walls.pieces, zones: walls.zones, fixtures: [kpwallsFixture('walls', CHOICE_AT, 'split')] }, CHOICE_BOUNDS),
    hints: [
      'Look at the pressure and the volume of each vessel at the start and once it has settled.',
      'Compare how much gas each vessel holds at the end, using its pressure and its volume together.',
      'More molecules of gas can only have come from more splitting, since both began with the same amount.'
    ],
    check: choiceCheck('piston', {
      fixed: 'Its pressure rose to 3.20 atm, which pushes back toward fewer molecules. Work out $P \\times V$ for each vessel.',
      same: 'Work out $P \\times V$ for each settled vessel. The larger one holds more molecules.'
    }),
    reward: {
      log: 'Fixed walls: 60% split. Piston at 2.00 atm: 69%.',
      title: 'More Volume, More Split',
      body: 'Behind fixed walls the pressure climbs as molecules form, and that holds the split at 60%. The piston gives way instead, so all the pressures stay lower and 69% splits.',
      math: {
        find: 'how much gas each vessel ends with, against the start',
        steps: [
          { tex: '\\text{Fixed walls: } \\frac{\\hl{3.20} \\times \\hl{1.00}}{2.00 \\times 1.00} = 1.60', say: 'At one temperature, moles of gas go as $P \\times V$.' },
          { tex: '\\text{Piston: } \\frac{\\hl{2.00} \\times \\hl{1.69}}{2.00 \\times 1.00} = 1.69', say: 'The same comparison for the vessel that grew.' },
          { tex: '1.60 \\to \\hl{60\\%} \\qquad 1.69 \\to \\hl{69\\%}', say: 'Each split adds one molecule, so the extra gas is the share that split.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-argon',
    title: 'A Gas That Takes No Part',
    briefing: {
      speaker: SPEAKER,
      body: 'Both vessels have settled, and argon is let into each. Argon reacts with nothing here, and the piston still holds the total at 2.00 atm.'
    },
    prompt: 'What happens in each vessel after the argon is in?',
    widget,
    table: pansTable({
      pieces: [stmt('fixed', 'Fixed walls', { x: 44, y: 69 }), stmt('piston', 'Piston', { x: 104, y: 69 })],
      fixtures: [kpwallsFixture('walls', { x: 74, y: 32 }, 'argon')],
      zones: {
        slots: [
          { id: 'fwd', label: 'More $\\ce{PCl5}$ splits', at: { x: 26, y: 80 }, size: { w: 40, h: 9 } },
          { id: 'rest', label: 'No change', at: { x: 74, y: 80 }, size: { w: 40, h: 9 } },
          { id: 'rev', label: 'More $\\ce{PCl5}$ forms', at: { x: 122, y: 80 }, size: { w: 40, h: 9 } }
        ]
      }
    }, { w: 148, h: 88.4, recorder: { at: { x: 140, y: 69.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Read the three pressures of the reacting gases before and after, one vessel at a time.',
      'Work out $Q$ from the new pressures and compare it with $K_P$.',
      'Only the reacting gases appear in $Q$, so ask what the argon did to each of them.'
    ],
    check(state) {
      const at = id => Object.values(state.table.pieces).find(p => p.id === id)?.zone;
      const f = at('fixed'); const p = at('piston');
      if (!String(f).startsWith('slot:') || !String(p).startsWith('slot:')) return { ok: false, notYet: true, msg: 'Place both vessels.' };
      if (f === 'slot:rest' && p === 'slot:fwd') return { ok: true };
      if (f !== 'slot:rest') return { ok: false, msg: 'Behind fixed walls the reacting gases kept their pressures. What does that make $Q$?' };
      return { ok: false, msg: 'Under the piston all three pressures were halved. Work out $Q$ from them and compare it with 1.80.' };
    },
    reward: {
      log: 'Argon at fixed volume: no change. At fixed pressure: more splits.',
      title: 'Partial Pressures Decide',
      body: 'Behind fixed walls argon leaves the other pressures alone, so $Q$ is still $K_P$. Under the piston it makes the vessel swell, every partial pressure halves, and $Q$ falls to 0.90.',
      math: {
        find: '$Q$ in each vessel once the argon is in',
        steps: [
          { tex: '\\text{Fixed walls: } Q = \\frac{\\hl{1.20} \\times \\hl{1.20}}{\\hl{0.80}} = 1.80 = K_P', say: 'None of the three pressures changed.' },
          { tex: '\\text{Piston: } Q = \\frac{\\hl{0.408} \\times \\hl{0.408}}{\\hl{0.185}} = 0.90', say: 'All three pressures halved, and two of them stand above the fraction.' },
          { tex: '\\hl{0.90} < 1.80 \\;\\Rightarrow\\; \\text{more } \\ce{PCl5}\\text{ splits}', say: '$Q$ has to grow back to $K_P$.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-solid',
    title: 'A Solid That Breathes Out',
    briefing: {
      speaker: SPEAKER,
      body: 'Ammonium hydrogen sulfide, a solid, breaks into two gases. It was sealed in an empty flask, and some of the solid never goes.'
    },
    prompt: 'What is $K_P$ for this reaction at 298 K?',
    entry: { id: 'kp', label: '$K_P$', unit: '' },
    widget,
    table: typedTable(kpflaskFixture('flask', TYPED_AT, 'solid')),
    hints: [
      'Decide which of the three substances belong in $K_P$.',
      'Compare how much of each gas comes off each time a piece of the solid breaks up.',
      'The gauge reads both gases together, so share the total between them first.'
    ],
    check: typedCheck('kp', KP_NHS, {
      ask: 'Type $K_P$.', tol: 0.02,
      misses: [
        [NHS.total ** 2, 'The gauge reads both gases together. Each one is only half of the total.'],
        [NHS.total / 2, 'That is the pressure of one gas. $K_P$ is the two pressures multiplied.'],
        [NHS.total, 'That is the total pressure. Find the pressure of each gas first.'],
        [NHS.total ** 2 / 2, 'Halve the total before multiplying, since each gas has its own pressure.']
      ],
      other: 'A solid is left out of $K_P$, so it is the product of two equal pressures that add up to the total.'
    }),
    reward: {
      log: '$K_P = P_{\\ce{NH3}} \\times P_{\\ce{H2S}} = 0.108$.',
      title: 'The Solid Stays Out',
      body: 'Each gas is half of the total, 0.329 atm, and their product is $K_P$. How much solid lies there makes no difference, as long as some is left.',
      math: {
        find: '$K_P$ from the total pressure',
        steps: [
          { tex: 'P_{\\ce{NH3}} = P_{\\ce{H2S}} = \\frac{\\hl{0.658}}{2} = 0.329\\text{ atm}', say: 'The two gases come off in equal amounts.' },
          { tex: 'K_P = \\hl{P_{\\ce{NH3}}} \\times \\hl{P_{\\ce{H2S}}}', say: 'A solid does not appear in an equilibrium expression.' },
          { tex: 'K_P = \\hl{0.329}^2 = \\hl{0.108}', say: 'Multiply the two pressures.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-gone',
    title: 'The Last of the Solid',
    briefing: {
      speaker: SPEAKER,
      body: 'The same solid, 0.0500 mol of it, now sits under a piston that can be raised. While any solid is left, the pressure over it stays where it is.'
    },
    prompt: 'At what volume does the last of the solid disappear?',
    entry: { id: 'v', label: 'Volume', unit: 'L' },
    widget,
    table: typedTable(kpsolidFixture('cyl', TYPED_AT)),
    hints: [
      'Step through the volumes and find where the pressure stops being constant.',
      'Compare the moles of each gas when the solid is just gone with the moles of solid put in.',
      'At that point each gas is still at its equilibrium pressure, so the gas law gives the volume.'
    ],
    check: typedCheck('v', V_GONE, {
      ask: 'Type the volume.', tol: 0.02,
      misses: [
        [V_GONE / 2, 'You used the total pressure with the moles of one gas. Take one gas on its own.'],
        [V_GONE * 2, 'Take one gas on its own: 0.0500 mol of it, at half of the total pressure.']
      ],
      other: 'When the solid is just gone there are 0.0500 mol of each gas, and each is at 0.329 atm. Solve $PV = nRT$ for $V$.'
    }),
    reward: {
      log: 'Solid gone at 3.72 L; past that, the pressure falls.',
      title: 'Constant, Then Falling',
      body: 'Up to 3.72 L the solid keeps making gas, and the pressure holds at 0.658 atm. Past that there is nothing left to break up, $Q$ stays under $K_P$, and the gas only spreads out.',
      math: {
        find: 'the volume at which the solid is just gone',
        steps: [
          { tex: 'n_{\\ce{NH3}} = \\hl{0.0500}\\text{ mol}', say: 'Every mole of solid has become one mole of each gas.' },
          { tex: 'P_{\\ce{NH3}} = \\hl{0.329}\\text{ atm}', say: 'The gas is still at its equilibrium pressure at that moment.' },
          { tex: `V = \\frac{nRT}{P} = \\frac{\\hl{0.0500} \\times ${RT_NHS.toFixed(2)}}{\\hl{0.329}} = \\hl{3.72\\text{ L}}`, say: 'Solve the gas law for the volume, with $RT$ at 298 K.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-shift',
    title: 'The Shift Reactor',
    briefing: {
      speaker: SPEAKER,
      body: 'This reactor turns carbon monoxide and steam into hydrogen, and its $K$ was never measured. The two reactions printed above it were, at the same temperature.'
    },
    prompt: 'What is $K$ for the reaction in the reactor?',
    entry: { id: 'k', label: '$K$', unit: '' },
    widget,
    table: typedTable(kpsumFixture('sum', TYPED_AT)),
    hints: [
      'Find each gas of the last reaction in the two reactions above it, and note which side it is on.',
      'Compare how many moles of water are in the first reaction with how many the last one uses.',
      'Turning a reaction round, halving it and adding it to another each does one thing to $K$.'
    ],
    check: typedCheck('k', K_SHIFT, {
      ask: 'Type $K$.', tol: 0.025,
      misses: [
        [SHIFT.water / SHIFT.dioxide, 'That is $K$ for two moles of everything. Halving an equation takes the square root of $K$.'],
        [SHIFT.water / SHIFT.dioxide / 2, 'Halving an equation does not halve $K$. Each amount is a power in the expression.'],
        [1 / K_SHIFT, 'That is $K$ for the reverse reaction. Check which of the two reactions has to be turned round.'],
        [Math.sqrt(SHIFT.water * SHIFT.dioxide), 'One of the two reactions has to run backward, so its $K$ is divided and not multiplied.']
      ],
      other: 'Keep the first reaction, turn the second one round, add them, and see what multiple of the last reaction you have.'
    }),
    reward: {
      log: '$K = \\sqrt{\\frac{K_1}{K_2}} = 1.4$ at 1000 K.',
      title: 'Built From Two Others',
      body: 'Both measured reactions barely run, yet this one has $K = 1.4$. Oxygen cancels between them, and halving the sum takes the square root of its $K$.',
      math: {
        find: '$K$ for $\\ce{CO + H2O <=> CO2 + H2}$',
        steps: [
          { tex: '\\ce{2 H2O <=> 2 H2 + O2} \\qquad K_1 = \\hl{7.6 \\times 10^{-21}}', say: 'Keep this one as it is: water has to be used up.' },
          { tex: '\\ce{2 CO + O2 <=> 2 CO2} \\qquad \\frac{1}{K_2} = \\frac{1}{\\hl{3.7 \\times 10^{-21}}}', say: 'Turn this one round, which turns its $K$ over.' },
          { tex: '\\ce{2 CO + 2 H2O <=> 2 CO2 + 2 H2} \\qquad \\frac{K_1}{K_2} = \\hl{2.05}', say: 'Add them. Oxygen cancels and the two values multiply.' },
          { tex: 'K = \\sqrt{\\hl{2.05}} = \\hl{1.4}', say: 'Halving every coefficient takes the square root.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'Equilibrium in Pressures Settled',
  body: 'Partial pressures work in $K$ and $Q$ just as concentrations do, with a factor of $RT$ for each extra mole of gas. A total pressure tells how far a gas has split, and only the reacting gases\' own pressures move an equilibrium.'
};

/* ------------------------------------------------------------------ scripts of the player's own actions */

const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value } });

export const SOLUTIONS = [
  [put('more')],
  [typed('kc', '0.042')],
  [typed('pct', '60')],
  [dial('walls', 'step', 2), put('piston')],
  [dial('walls', 'step', 2), put('fixed', 'slot:rest'), put('piston', 'slot:fwd')],
  [typed('kp', '0.108')],
  [dial('cyl', 'V', 4), typed('v', '3.72')],
  [typed('k', '1.43')]
];

export const MISSES = [
  [],
  [typed('kc', '77.2')],
  [typed('pct', '40')],
  [dial('walls', 'step', 2), put('fixed')],
  [put('fixed', 'slot:rev'), put('piston', 'slot:rest')],
  [typed('kp', '0.433')],
  [typed('v', '1.86')],
  [typed('k', '2.05')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { KC_PCL, SPLIT: FIXED.split, KP_NHS, V_GONE, K_SHIFT };
