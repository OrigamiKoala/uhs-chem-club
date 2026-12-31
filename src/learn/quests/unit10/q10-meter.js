/**
 * Unit 10 · Bench 10 — The Voltmeter as an Analyst (q10-meter), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, BRI-4).
 *
 * A voltage measures concentrations, constants and entropy. Eight stages:
 *   1  TYPED: silver ions too few to weigh, from a voltage
 *   2  TYPED: K_sp of silver iodide
 *   3  TYPED: K_f of copper held by ammonia
 *   4  why does chloride let nitric acid dissolve gold?
 *   5  TYPED: the voltage at the equivalence point of cerium into iron
 *   6  a cell's voltage falls as it warms: the sign of the entropy change
 *   7  TYPED: that entropy change, from the slope
 *   8  SEALED: a new line of voltage against temperature after the copper ions are thinned out
 *
 * Every number is `engine/celldata-meter.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { cellTable } from '../../table/kits/cell.js';
import { stmt } from '../../table/kits/heat.js';
import { mtcellFixture, mtgoldFixture, mtceriumFixture, mtheatFixture, lineplotFixture, lineNow } from '../../table/kits/cell-meter.js';
import { AG_FOUND, SILVER, KSP_FOUND, E_IODIDE, IODIDE, KF_FOUND, E_AMMINE, AMMINE, CERIUM, E_EQUIV, FUEL, fuelAt, DS_FUEL, DH_FUEL, daniellAt, fromVolts } from '../../engine/celldata-meter.js';
import { choiceShape, typedCheck, choiceCheck, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };

export const VOCABULARY = [];

export const BUILDS_ON = ['unit08/q11-select', 'unit10/q5-load'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => cellTable({ fixtures: [fixture] }, { ...TYPED_BOUNDS, recorder: { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } } });

const why = choiceShape(stmt, [['ties', 'Chloride ties up $\\ce{Au^3+}$'], ['acid', 'It is a stronger acid'], ['takes', 'Chloride takes the electrons']]);
const sign = choiceShape(stmt, [['neg', 'Negative'], ['zero', 'Zero'], ['pos', 'Positive']]);

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-silver',
    title: 'Too Few to Weigh',
    briefing: {
      speaker: SPEAKER,
      body: 'Both strips are silver, so $E^\\circ$ is zero and the whole reading comes from the difference between the two beakers. A voltage falls with the logarithm of a concentration, so very little silver still gives a reading.'
    },
    prompt: 'What is $[\\ce{Ag+}]$ in the sample?',
    entry: { id: 'c', label: '$[\\ce{Ag+}]$ (e.g. 2.0e-3)', unit: 'M' },
    widget,
    table: typedTable(mtcellFixture('cell', TYPED_AT, 'silver')),
    hints: [
      'Start from the Nernst equation with $E^\\circ = 0$.',
      'Compare the two concentrations in $Q$, and note which one is known.',
      'Solve for the logarithm first, then turn it back into a concentration.'
    ],
    check: typedCheck('c', AG_FOUND, {
      ask: 'Type $[\\ce{Ag+}]$.', tol: 0.05,
      misses: [
        [1 / AG_FOUND, 'The sample is the weaker side, so its concentration is below 1 M. Turn the fraction over.'],
        [fromVolts(2, SILVER.E), 'Silver moves one electron, not two.'],
        [fromVolts(0.5, SILVER.E), 'Divide the voltage by 0.0592, then raise 10 to minus that number.'],
        [10 ** -SILVER.E, 'Divide the reading by 0.0592 before raising 10 to it.']
      ],
      other: 'Use $0.385 = 0.0592\\log\\frac{1.0}{[\\ce{Ag+}]}$.'
    }),
    reward: {
      log: '0.385 V against 1.0 M $\\ce{Ag+}$: $3.1 \\times 10^{-7}$ M in the sample.',
      title: 'A Scale for What Cannot Be Weighed',
      body: 'Every factor of ten in concentration is worth 0.0592 V, all the way down. The meter reads less than a millionth of a mole per liter as easily as it reads one mole.',
      math: {
        find: 'the silver in the sample',
        steps: [
          { tex: 'E = 0 - \\frac{0.0592}{1}\\log\\frac{[\\ce{Ag+}]}{1.0}', say: 'Dilute over concentrated, with one electron.' },
          { tex: '\\log[\\ce{Ag+}] = -\\frac{\\hl{0.385}}{0.0592} = -6.51', say: 'Solve for the logarithm.' },
          { tex: '[\\ce{Ag+}] = 10^{-6.51} = \\hl{3.1 \\times 10^{-7}\\text{ M}}', say: 'Raise 10 to that power.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-iodide',
    title: 'A Constant Off the Dial',
    briefing: {
      speaker: SPEAKER,
      body: 'Now silver iodide lies in the left beaker, with iodide over it. The strip there feels only the few silver ions that the solid lets go.'
    },
    prompt: 'What is $K_{sp}$ of $\\ce{AgI}$?',
    entry: { id: 'k', label: '$K_{sp}$ (e.g. 2.0e-3)', unit: '' },
    widget,
    table: typedTable(mtcellFixture('cell', TYPED_AT, 'iodide')),
    hints: [
      'Find $[\\ce{Ag+}]$ in the left beaker first, as you did for the sample.',
      'Compare the two ions that $K_{sp}$ needs with what you have for each.',
      'Iodide is given, so one multiplication is left once the silver is known.'
    ],
    check: typedCheck('k', KSP_FOUND, {
      ask: 'Type $K_{sp}$.', tol: 0.07,
      misses: [
        [fromVolts(1, E_IODIDE), 'That is $[\\ce{Ag+}]$. Multiply by the iodide to get $K_{sp}$.'],
        [fromVolts(1, E_IODIDE) ** 2, 'The two ions are not equal here. Iodide was put in at 0.10 M.'],
        [fromVolts(1, E_IODIDE) / IODIDE.c, '$K_{sp}$ is the product of the two concentrations, not a fraction.']
      ],
      other: 'Turn 0.892 V into $[\\ce{Ag+}]$, then multiply by $[\\ce{I-}]$.'
    }),
    reward: {
      log: '$\\ce{AgI}$: $K_{sp} = 8.4 \\times 10^{-17}$, from 0.892 V.',
      title: 'Measured Without Seeing an Ion',
      body: 'The free silver is below $10^{-15}$ M, far too little for any balance. A meter and one known concentration are enough to find the constant of a solid that hardly dissolves.',
      math: {
        find: '$K_{sp}$ of silver iodide',
        steps: [
          { tex: '\\log[\\ce{Ag+}] = -\\frac{\\hl{0.892}}{0.0592} = -15.08', say: 'The same equation, with a larger reading.' },
          { tex: '[\\ce{Ag+}] = \\hl{8.4 \\times 10^{-16}}\\text{ M}', say: 'Raise 10 to that power.' },
          { tex: 'K_{sp} = (8.4 \\times 10^{-16})(\\hl{0.10}) = \\hl{8.4 \\times 10^{-17}}', say: 'Multiply by the iodide.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-ammine',
    title: 'Copper Under Ammonia',
    briefing: {
      speaker: SPEAKER,
      body: 'Ammonia is holding nearly all of the copper on the left as $\\ce{Cu(NH3)4^2+}$. The strip measures only the copper ions that are still free.'
    },
    prompt: 'What is $K_f$ of $\\ce{Cu(NH3)4^2+}$?',
    entry: { id: 'k', label: '$K_f$ (e.g. 2.0e3)', unit: '' },
    widget,
    table: typedTable(mtcellFixture('cell', TYPED_AT, 'ammine')),
    hints: [
      'Find the free $[\\ce{Cu^2+}]$ from the reading, with the right number of electrons.',
      'Compare the three concentrations in $K_f$ with those on the bench.',
      'The held copper goes on top, and the free copper and the ammonia go below.'
    ],
    check: typedCheck('k', KF_FOUND, {
      ask: 'Type $K_f$.', tol: 0.08,
      misses: [
        [fromVolts(2, E_AMMINE), 'That is the free $[\\ce{Cu^2+}]$. Put it into $K_f$.'],
        [AMMINE.held / fromVolts(1, E_AMMINE), 'Copper moves two electrons, so divide 0.0592 by 2.'],
        [1 / KF_FOUND, 'That is upside down. The ion that ammonia holds goes on top.'],
        [1 / fromVolts(2, E_AMMINE), 'The held copper is 0.010 M. It goes on top of the fraction.']
      ],
      other: 'Turn 0.445 V into $[\\ce{Cu^2+}]$ with $n = 2$, then use $K_f = \\frac{[\\ce{Cu(NH3)4^2+}]}{[\\ce{Cu^2+}][\\ce{NH3}]^4}$.'
    }),
    reward: {
      log: '$\\ce{Cu(NH3)4^2+}$: $K_f = 1.1 \\times 10^{13}$, from 0.445 V.',
      title: 'Only the Free Ions Count',
      body: 'There is plenty of copper in that beaker, but a strip answers to free ions alone. That is what makes a meter such a good judge of how tightly a ligand holds.',
      math: {
        find: '$K_f$ of $\\ce{Cu(NH3)4^2+}$',
        steps: [
          { tex: '\\log[\\ce{Cu^2+}] = -\\frac{2 \\times \\hl{0.445}}{0.0592} = -15.04', say: 'Two electrons for each copper ion.' },
          { tex: '[\\ce{Cu^2+}] = \\hl{9.0 \\times 10^{-16}}\\text{ M}', say: 'This much is free.' },
          { tex: 'K_f = \\frac{\\hl{0.010}}{(9.0 \\times 10^{-16})(\\hl{1.0})^4} = \\hl{1.1 \\times 10^{13}}', say: 'Held over free, with ammonia to the fourth power.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-gold',
    title: 'What Dissolves Gold',
    choice: why.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Nitric acid alone leaves gold untouched. With hydrochloric acid added, the strip gets thinner and the solution turns yellow.'
    },
    prompt: 'Why does gold dissolve once chloride is there?',
    widget,
    table: cellTable({ pieces: why.pieces, zones: why.zones, fixtures: [mtgoldFixture('gold', CHOICE_AT)] }, CHOICE_BOUNDS),
    hints: [
      'Look at the two rows for gold in the table.',
      'Compare each of them with the voltage of nitrate.',
      'A ligand that ties up an ion lowers its concentration, and that lowers the voltage needed to make it.'
    ],
    check: choiceCheck('ties', {
      acid: 'Both beakers hold strong acid. What does the table say changes for gold when chloride is present?',
      takes: 'Chloride is already at its lowest oxidation state. Nitrate takes the electrons in both beakers.'
    }, 'Choose a reason.'),
    reward: {
      log: 'Chloride lowers gold from 1.50 V to 1.00 V, beside nitrate at 0.96 V.',
      title: 'A Lower Wall to Climb',
      body: 'Nitrate is 0.54 V short of bare $\\ce{Au^3+}$, a gap no concentration can close. As $\\ce{Au(Cl)4-}$ the gap is 0.04 V, and concentrated acid makes up that much.',
      math: {
        find: 'how much chloride changes $K$ for dissolving gold',
        steps: [
          { tex: '\\text{Alone: } \\log K = \\frac{3(\\hl{0.96} - \\hl{1.50})}{0.0592} = -27', say: 'Three electrons for each gold atom, and nothing worth measuring dissolves.' },
          { tex: '\\text{With chloride: } \\log K = \\frac{3(\\hl{0.96} - \\hl{1.00})}{0.0592} = -2.0', say: 'Strong, concentrated acid and escaping $\\ce{NO}$ gas do the rest.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-cerium',
    title: 'The Voltage at the Turn',
    briefing: {
      speaker: SPEAKER,
      body: 'Cerium(IV) takes one electron from each $\\ce{Fe^2+}$. At the equivalence point $[\\ce{Fe^2+}] = [\\ce{Ce^4+}]$ and $[\\ce{Fe^3+}] = [\\ce{Ce^3+}]$, and one strip answers to both couples at once.'
    },
    prompt: 'What does the strip read at the equivalence point?',
    entry: { id: 'e', label: '$E$', unit: 'V' },
    widget,
    table: typedTable(mtceriumFixture('ce', TYPED_AT)),
    hints: [
      'Write the Nernst equation for each of the two couples, with the same $E$ in both.',
      'Compare the two logarithms once the matching concentrations are put in.',
      'When the two equations are added, the logarithms cancel and leave only the standard values.'
    ],
    check: typedCheck('e', E_EQUIV, {
      ask: 'Type the voltage.', abs: 0.008,
      misses: [
        [CERIUM.fe, 'That is where half of the iron has reacted, at 10 mL.'],
        [CERIUM.ce, 'That is well past the equivalence point, with as much $\\ce{Ce^4+}$ as $\\ce{Ce^3+}$.'],
        [CERIUM.ce - CERIUM.fe, 'That is the voltage that drives the reaction. The question is what the strip reads against hydrogen.'],
        [CERIUM.ce + CERIUM.fe, 'That is the two equations added, which gives $2E$.']
      ],
      other: 'Add the two Nernst equations. The logarithms cancel, and $2E$ is left on one side.'
    }),
    reward: {
      log: 'Equivalence point: $\\frac{0.77 + 1.61}{2} = 1.19$ V.',
      title: 'Halfway, for One Electron Each',
      body: 'Both couples move one electron, so the reading lands midway between them. An indicator that changes color near 1.19 V would mark this end point, just as one is chosen by pH for an acid.',
      math: {
        find: 'the voltage at the equivalence point',
        steps: [
          { tex: 'E = \\hl{0.77} - 0.0592\\log\\frac{[\\ce{Fe^2+}]}{[\\ce{Fe^3+}]}', say: 'The strip at equilibrium with iron.' },
          { tex: 'E = \\hl{1.61} - 0.0592\\log\\frac{[\\ce{Ce^3+}]}{[\\ce{Ce^4+}]}', say: 'The same strip, at equilibrium with cerium.' },
          { tex: '\\hl{2E} = 0.77 + 1.61 - 0.0592\\log\\frac{[\\ce{Fe^2+}][\\ce{Ce^3+}]}{[\\ce{Fe^3+}][\\ce{Ce^4+}]}', say: 'Add them. At the equivalence point that fraction is 1, and its logarithm is 0.' },
          { tex: 'E = \\frac{2.38}{2} = \\hl{1.19\\text{ V}}', say: 'Divide by 2.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-warm',
    title: 'A Cell in a Warm Bath',
    choice: sign.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'This cell turns hydrogen and oxygen into liquid water. Its voltage carries $\\Delta G^\\circ$, and $\\Delta G^\\circ$ changes with temperature by an amount that depends on $\\Delta S^\\circ$.'
    },
    prompt: 'What is the sign of $\\Delta S^\\circ$ for this reaction?',
    widget,
    table: cellTable({ pieces: sign.pieces, zones: sign.zones, fixtures: [mtheatFixture('heat', CHOICE_AT)] }, CHOICE_BOUNDS),
    hints: [
      'Step through the four temperatures, and follow the reading.',
      'Compare what a falling voltage does to $\\Delta G^\\circ = -nFE^\\circ$.',
      'In $\\Delta G^\\circ = \\Delta H^\\circ - T\\Delta S^\\circ$, see which sign of $\\Delta S^\\circ$ makes $\\Delta G^\\circ$ rise with temperature.'
    ],
    check: choiceCheck('neg', {
      pos: 'Then $\\Delta G^\\circ$ would become more negative as it warms, and the voltage would rise. What does the meter do?',
      zero: 'Then the voltage would stay nearly the same at every temperature. Read it at 298 K and at 358 K.'
    }, 'Choose a sign.'),
    reward: {
      log: 'The voltage falls on warming, so $\\Delta S^\\circ < 0$.',
      title: 'Gas Turned Into Liquid',
      body: 'The voltage falls as the cell warms, so $\\Delta G^\\circ$ is becoming less negative, and that needs a negative $\\Delta S^\\circ$. It fits the equation: three moles of gas become two of liquid.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-slope',
    title: 'Entropy From a Slope',
    briefing: {
      speaker: SPEAKER,
      body: 'Put $\\Delta G^\\circ = -nFE^\\circ$ into $\\Delta G^\\circ = \\Delta H^\\circ - T\\Delta S^\\circ$, and the slope of voltage against temperature is $\\frac{\\Delta S^\\circ}{nF}$. For one mole of water, $\\ce{H2 + 1/2 O2 -> H2O}$, two electrons move.',
      worked: {
        find: '$\\Delta S^\\circ$ for a cell with $n = 1$ whose voltage falls 0.0130 V over 20 K',
        steps: [
          { tex: '\\text{slope} = \\frac{\\hl{-0.0130}\\text{ V}}{\\hl{20}\\text{ K}} = -6.5 \\times 10^{-4}\\,\\frac{\\text{V}}{\\text{K}}', say: 'Rise over run.' },
          { tex: '\\Delta S^\\circ = nF \\times \\text{slope} = 1 \\times 96485 \\times (\\hl{-6.5 \\times 10^{-4}})', say: 'One electron moves for each mole of reaction.' },
          { tex: '\\Delta S^\\circ = \\hl{-63\\,\\frac{\\text{J}}{\\text{mol·K}}}', say: 'A volt times a coulomb is a joule.' }
        ]
      }
    },
    prompt: 'What is $\\Delta S^\\circ$ for making one mole of liquid water?',
    entry: { id: 's', label: '$\\Delta S^\\circ$', unit: '$\\frac{\\text{J}}{\\text{mol·K}}$' },
    widget,
    table: typedTable(lineplotFixture('plot', TYPED_AT, {
      title: 'Voltage and temperature', mode: 'slope', names: FUEL.T.map(String), pts: FUEL.T.map(T => [T, fuelAt(T)]), xSym: 'T', ySym: 'E^\\circ', xDigits: 0, yDigits: 4,
      graph: { xr: [288, 368], yr: [1.16, 1.24], xTicks: FUEL.T, yTicks: [1.16, 1.18, 1.20, 1.22, 1.24].map(v => [v, v.toFixed(2)]), xLabel: 'Temperature, K', yLabel: 'Standard voltage, V' }
    })),
    hints: [
      'Pick two points far apart, and read the rise and the run between them.',
      'Compare the unit of the slope with the unit of an entropy to see what it must be multiplied by.',
      'The slope is $\\frac{\\Delta S^\\circ}{nF}$, with the electrons for one mole of water.'
    ],
    check: typedCheck('s', DS_FUEL, {
      ask: 'Type $\\Delta S^\\circ$.', tol: 0.02,
      misses: [
        [-DS_FUEL, 'Keep the sign of the slope. The line goes down.'],
        [DS_FUEL / 2, 'Two electrons move for each mole of water.', 0.02],
        [DS_FUEL * 2, 'Four electrons go with two moles of water. The question is about one.', 0.02],
        [FUEL.slope, 'That is the slope. Multiply it by $nF$.', 0.05],
        [DS_FUEL / 1000, 'That is in kJ. The answer is asked for in J.', 0.05]
      ],
      other: 'Work out rise over run in volts per kelvin, then multiply by $nF$ with $n = 2$.'
    }),
    reward: {
      log: '$\\Delta S^\\circ = -163\\,\\frac{\\text{J}}{\\text{mol·K}}$, and $\\Delta H^\\circ = -286\\,\\frac{\\text{kJ}}{\\text{mol}}$.',
      title: 'Heat Measured by a Voltmeter',
      body: 'One reading gives $\\Delta G^\\circ$, a slope gives $\\Delta S^\\circ$, and together they give $\\Delta H^\\circ$. No calorimeter was needed to find the heat of making water.',
      math: {
        find: '$\\Delta S^\\circ$ and then $\\Delta H^\\circ$ for one mole of water',
        steps: [
          { tex: '\\text{slope} = \\frac{\\hl{-0.0508}\\text{ V}}{\\hl{60}\\text{ K}} = -8.46 \\times 10^{-4}\\,\\frac{\\text{V}}{\\text{K}}', say: 'Rise over run, between 298 K and 358 K.' },
          { tex: '\\Delta S^\\circ = \\hl{2} \\times 96485 \\times (-8.46 \\times 10^{-4}) = \\hl{-163\\,\\frac{\\text{J}}{\\text{mol·K}}}', say: 'Multiply by $nF$.' },
          { tex: '\\Delta G^\\circ = -2 \\times 96485 \\times \\hl{1.229} = -237\\,\\frac{\\text{kJ}}{\\text{mol}}', say: 'From the reading at 298 K, turned into kJ.' },
          { tex: '\\Delta H^\\circ = \\Delta G^\\circ + T\\Delta S^\\circ = -237 + 298(-0.163) = \\hl{-286\\,\\frac{\\text{kJ}}{\\text{mol}}}', say: 'Put both into $\\Delta G^\\circ = \\Delta H^\\circ - T\\Delta S^\\circ$.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-thinned',
    title: 'The Line Moves',
    briefing: {
      speaker: SPEAKER,
      body: 'This cell reads 1.10 V at any temperature here when both ions are at 1.0 M. Now the copper solution has been thinned to $1.0 \\times 10^{-4}$ M.'
    },
    prompt: 'What does the thinned cell read at 298 K and at 348 K?',
    widget,
    table: typedTable(mtcellFixture('cell', TYPED_AT, 'daniell')),
    hints: [
      'Write $Q$ for zinc reducing copper ions, and find its size here.',
      'Compare the Nernst term at the two temperatures: something in it other than $Q$ changes.',
      'The term is $\\frac{RT}{nF}\\ln Q$, so it grows with temperature and is taken away from 1.10 V.'
    ],
    check(state) {
      const v = lineNow(state.table.fixtures.cell);
      if (v.cold === 1.10 && v.hot === 1.10) return { ok: false, notYet: true, msg: 'Set the voltage at both temperatures.' };
      if (v.cold === 0.98 && v.hot === 0.96) return { ok: true };
      if (v.cold > 1.10 || v.hot > 1.10) return { ok: false, msg: 'There are fewer copper ions to be reduced, so the voltage falls below 1.10 V.' };
      if (v.cold === 0.96 && v.hot === 0.98) return { ok: false, msg: 'The part taken away is $\\frac{RT}{nF}\\ln Q$. At which temperature is it larger?' };
      if (v.cold === v.hot) return { ok: false, msg: 'The two readings differ, because $T$ is in the Nernst term.' };
      return { ok: false, msg: 'Work out $\\frac{RT}{nF}\\ln Q$ at each temperature, with $Q = 10^4$, and take it from 1.10 V.' };
    },
    reward: {
      log: '$\\ce{Cu^2+}$ at $10^{-4}$ M: 0.98 V at 298 K, 0.96 V at 348 K.',
      title: 'Lower, and Now It Slopes',
      body: 'Thinning the copper lowered the whole line and tilted it. The part taken away grows with temperature, so the same cell loses more voltage when it is warm.',
      math: {
        find: 'the voltage at each temperature',
        steps: [
          { tex: 'Q = \\frac{[\\ce{Zn^2+}]}{[\\ce{Cu^2+}]} = \\frac{\\hl{1.0}}{\\hl{1.0 \\times 10^{-4}}} = 10^4', say: 'Products over reactants, for $\\ce{Zn + Cu^2+ -> Zn^2+ + Cu}$.' },
          { tex: 'E_{298} = \\hl{1.10} - \\frac{8.314 \\times \\hl{298}}{2 \\times 96485}\\ln 10^4 = \\hl{0.98\\text{ V}}', say: 'The term is 0.118 V at 298 K.' },
          { tex: 'E_{348} = \\hl{1.10} - \\frac{8.314 \\times \\hl{348}}{2 \\times 96485}\\ln 10^4 = \\hl{0.96\\text{ V}}', say: 'The term is 0.138 V at 348 K.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'The Voltmeter Settled',
  body: 'A voltage gives the concentration of a free ion, however small, and from that any constant the ion appears in. Follow the voltage as the cell warms, and it gives entropy and enthalpy as well.'
};

/* ------------------------------------------------------------------ scripts of the player's own actions */

const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value } });

export const SOLUTIONS = [
  [typed('c', '3.1e-7')],
  [typed('k', '8.4e-17')],
  [typed('k', '1.1e13')],
  [put('ties')],
  [dial('ce', 'v', 3), typed('e', '1.19')],
  [dial('heat', 'T', 4), put('neg')],
  [dial('plot', 'b', 4), typed('s', '-163')],
  [dial('cell', 'cold', 2), dial('cell', 'hot', 1)]
];

export const MISSES = [
  [typed('c', '3.2e6')],
  [typed('k', '8.4e-16')],
  [typed('k', '9.0e-16')],
  [put('takes')],
  [typed('e', '0.84')],
  [put('pos')],
  [typed('s', '163')],
  [dial('cell', 'cold', 2), dial('cell', 'hot', 2)]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { AG_FOUND, KSP_FOUND, KF_FOUND, E_IODIDE, E_AMMINE, E_EQUIV, DS_FUEL, DH_FUEL, cold: daniellAt(298), hot: daniellAt(348) };
