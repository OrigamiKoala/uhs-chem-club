/**
 * Unit 10 · Bench 9 — Reduction Ladders (q9-ladder), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, BRI-3).
 *
 * One element's states in a row, on a graph and on a map. Eight stages:
 *   1  copper's two steps: what is E° for the whole drop?                  -> energies add, voltages do not
 *   2  TYPED: a missing step in the manganese ladder
 *   3  three ions alone in water: which one turns into its neighbors?      -> disproportionation
 *   4  set three heights so the graph of n E° fits manganese
 *   5  TYPED: E° of H2O2 to water, off the slope of the oxygen graph
 *   6  TYPED: the oxygen couple at the pH of sea water
 *   7  the iron map: do the borders move with voltage, with pH, or with both?
 *   8  SEALED, TYPED: the voltage that keeps an iron pile as metal
 *
 * Every number is `engine/celldata-ladder.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { cellTable } from '../../table/kits/cell.js';
import { stmt } from '../../table/kits/heat.js';
import { ldladderFixture, ldthreeFixture, ldstatesFixture, ldwaterFixture, ldmapFixture, ldpileFixture, heightsNow } from '../../table/kits/cell-states.js';
import { COPPER, E_CU, MANGANESE, E_MNO2, MIDDLES, FROST_MN, FROST_O, E_H2O2, oxygenAt, SEA_PH, E_PILE } from '../../engine/celldata-ladder.js';
import { COUPLES, METALS, NERNST_LOG } from '../../engine/celldata.js';
import { choiceShape, typedCheck, choiceCheck, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };

export const VOCABULARY = [
  { term: /\bdisproportionat\w*/i, introducedAt: 3 }
];

export const BUILDS_ON = ['unit10/q4-potential', 'unit10/q5-load'];

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => cellTable({ fixtures: [fixture] }, { ...TYPED_BOUNDS, recorder: { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } } });
const slotOf = (state, id) => { const z = Object.values(state.table.pieces).find(p => p.id === id)?.zone; return String(z).startsWith('slot:') ? z.slice(5) : null; };

const whole = choiceShape(stmt, [['sum', '0.67 V'], ['mean', '0.34 V'], ['last', '0.52 V']]);
const which = choiceShape(stmt, MIDDLES.map(m => [m.id, `$${m.tex}$`]));
const BORDER_KIND = { A: 'volts', B: 'pH', C: 'both' };

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-copper',
    title: 'Two Steps, One Drop',
    choice: whole.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'A ladder lines up the states of one element, with $E^\\circ$ on each step. The energy of a step is $\\Delta G^\\circ = -nFE^\\circ$, and it is energies that add up along the way.'
    },
    prompt: 'What is $E^\\circ$ for $\\ce{Cu^2+ + 2 e- -> Cu}$?',
    widget,
    table: cellTable({ pieces: whole.pieces, zones: whole.zones, fixtures: [ldladderFixture('ladder', CHOICE_AT, 'cu')] }, CHOICE_BOUNDS),
    hints: [
      'Read the electrons and the voltage on each of the two steps.',
      'Compare the energy of the whole drop with the energies of the two steps added together.',
      'The same total energy is now shared over two electrons, so ask what that does to the voltage of each.'
    ],
    check: choiceCheck('mean', {
      sum: 'Volts are energy for each unit of charge, so they do not add. Add $nE^\\circ$ for the steps, then divide by the electrons of the whole drop.',
      last: 'That is the second step alone. The first step counts too.'
    }, 'Choose a voltage.'),
    reward: {
      log: '$\\ce{Cu^2+}$ to $\\ce{Cu}$: $\\frac{0.15 + 0.52}{2} = 0.34$ V.',
      title: 'Energies Add, Volts Do Not',
      body: 'Each step moves one electron, so the whole drop is worth the two energies together, spread over two electrons. That is the 0.34 V you know from the table of metals.',
      math: {
        find: '$E^\\circ$ for $\\ce{Cu^2+ + 2 e- -> Cu}$',
        steps: [
          { tex: '\\Delta G^\\circ = -nFE^\\circ', say: 'Turn each voltage into an energy.' },
          { tex: '2E^\\circ = 1(\\hl{0.15}) + 1(\\hl{0.52})', say: 'Add the energies. The $-F$ cancels from every term.' },
          { tex: 'E^\\circ = \\frac{0.67}{2} = \\hl{0.34\\text{ V}}', say: 'Divide by the electrons of the whole drop.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-manganese',
    title: 'The Missing Step',
    briefing: {
      speaker: SPEAKER,
      body: 'This ladder gives the whole drop and one of its two steps. Each arrow moves as many electrons as the oxidation state of manganese falls.'
    },
    prompt: 'What is $E^\\circ$ for $\\ce{MnO4-}$ turning into $\\ce{MnO2}$ in acid?',
    entry: { id: 'e', label: '$E^\\circ$', unit: 'V' },
    widget,
    table: typedTable(ldladderFixture('ladder', TYPED_AT, 'mn')),
    hints: [
      'Find the oxidation state of manganese in each of the three.',
      'Compare the electrons moved on the whole drop with those moved on each step.',
      'The $nE^\\circ$ of the missing step is what is left when the known step is taken from the whole.'
    ],
    check: typedCheck('e', E_MNO2, {
      ask: 'Type $E^\\circ$.', tol: 0.012,
      misses: [
        [MANGANESE.all - MANGANESE.low, 'Voltages do not subtract. Multiply each by its electrons first.', 0.01],
        [5 * MANGANESE.all - 2 * MANGANESE.low, 'That is $nE^\\circ$ for the missing step. Divide by the electrons it moves.'],
        [2 * MANGANESE.all - MANGANESE.low, 'The two steps do not move the same number of electrons. Count them from the oxidation states.', 0.004]
      ],
      other: 'Manganese goes from +7 to +4 to +2. Use $5E^\\circ_{\\text{whole}} = 3E^\\circ_1 + 2E^\\circ_2$.'
    }),
    reward: {
      log: '$\\ce{MnO4-}$ to $\\ce{MnO2}$: 1.70 V.',
      title: 'Weighted by Electrons',
      body: 'Five electrons fall from +7 to +2, and two of them belong to the known step. The other three carry the rest of the energy, 1.70 V each.',
      math: {
        find: '$E^\\circ$ of the missing step',
        steps: [
          { tex: '+7 \\to +4: 3\\,e^- \\qquad +4 \\to +2: 2\\,e^- \\qquad +7 \\to +2: 5\\,e^-', say: 'The change in oxidation state is the number of electrons.' },
          { tex: '5(\\hl{1.51}) = 3E^\\circ + 2(\\hl{1.23})', say: 'The energies of the steps add up to the whole.' },
          { tex: 'E^\\circ = \\frac{7.55 - 2.46}{3} = \\hl{1.70\\text{ V}}', say: 'Subtract, then divide by three electrons.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-alone',
    title: 'Alone in the Beaker',
    choice: which.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'An ion in the middle of a ladder can take electrons or give them. If one such ion gives an electron to another of its own kind, it has undergone disproportionation.'
    },
    prompt: 'Which of these ions turns into its two neighbors on its own?',
    widget,
    table: cellTable({ pieces: which.pieces, zones: which.zones, fixtures: [ldthreeFixture('three', CHOICE_AT)] }, CHOICE_BOUNDS),
    hints: [
      'For each ion, read the $E^\\circ$ that leads into it and the one that leads out of it.',
      'Compare the two numbers for one ion, as if they were the two halves of a cell.',
      'A cell runs on its own when the reduction has the higher $E^\\circ$ of the two.'
    ],
    check: choiceCheck('cu', {
      fe: 'Its own reduction is $-0.44$ V, far below the 0.77 V it would have to beat. The cell voltage would be negative.',
      sn: 'Its own reduction is $-0.14$ V, below the 0.15 V it would have to beat. The cell voltage would be negative.'
    }, 'Choose an ion.'),
    reward: {
      log: '$\\ce{2 Cu+ -> Cu^2+ + Cu}$, $E^\\circ = 0.37$ V.',
      title: 'Higher on the Right',
      body: 'One $\\ce{Cu+}$ is reduced at 0.52 V while another is oxidized against 0.15 V. Disproportionation runs whenever the step out of an ion is higher than the step into it.',
      math: {
        find: 'the voltage for $\\ce{2 Cu+ -> Cu^2+ + Cu}$',
        steps: [
          { tex: '\\ce{Cu+ + e- -> Cu} \\qquad E^\\circ = \\hl{0.52}\\text{ V}', say: 'This is the reduction.' },
          { tex: '\\ce{Cu+ -> Cu^2+ + e-} \\qquad \\text{against } \\hl{0.15}\\text{ V}', say: 'This is the oxidation, the other step run backward.' },
          { tex: 'E^\\circ = 0.52 - 0.15 = \\hl{0.37\\text{ V}}', say: 'Positive, so it runs. For iron the same sum gives $-1.21$ V.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-graph',
    title: 'The Ladder as a Graph',
    briefing: {
      speaker: SPEAKER,
      body: 'Here each state of manganese gets a height: the total $nE^\\circ$ of all the steps between it and the metal. The metal itself is at zero.'
    },
    prompt: 'What height belongs to each state of manganese?',
    widget,
    table: typedTable(ldstatesFixture('graph', TYPED_AT, 'set')),
    hints: [
      'Start with the step next to the metal, and count its electrons.',
      'Compare the height of one state with the height of the state below it plus the step between them.',
      'Every step adds its voltage multiplied by its electrons, and the total carries on from state to state.'
    ],
    check(state) {
      const h = heightsNow(state.table.fixtures.graph);
      if (h.two === -1.18 && h.four === 0.05 && h.seven === 1.70) return { ok: false, notYet: true, msg: 'Choose the three heights.' };
      const near = (a, b) => Math.abs(a - b) < 0.03;
      if (!near(h.two, FROST_MN[1][1])) return { ok: false, msg: h.two === -1.18 ? 'The step to $\\ce{Mn^2+}$ moves two electrons, so its height is not the voltage alone.' : 'The reduction to the metal is negative, so $\\ce{Mn^2+}$ lies below zero.' };
      if (!near(h.four, FROST_MN[2][1])) return { ok: false, msg: h.four === 2.46 ? 'That is the step alone. Add it to the height of $\\ce{Mn^2+}$.' : 'From $\\ce{Mn^2+}$ to $\\ce{MnO2}$, two electrons each carry 1.23 V. Add that to the height of $\\ce{Mn^2+}$.' };
      if (!near(h.seven, FROST_MN[3][1])) return { ok: false, msg: h.seven === 5.10 ? 'That is the step alone. Add it to the height of $\\ce{MnO2}$.' : 'From $\\ce{MnO2}$ to $\\ce{MnO4-}$, three electrons each carry 1.70 V. Add that to the height of $\\ce{MnO2}$.' };
      return { ok: true };
    },
    reward: {
      log: 'Heights: $-2.36$ at +2, 0.10 at +4, 5.20 at +7.',
      title: 'Low Is Stable, Steep Is Strong',
      body: 'The slope between two states is the $E^\\circ$ of that step. $\\ce{Mn^2+}$ is the lowest point, so everything runs down to it, and $\\ce{MnO4-}$ stands at the top of the steepest slope.',
      math: {
        find: 'the three heights',
        steps: [
          { tex: '+2: \\; 2 \\times (\\hl{-1.18}) = \\hl{-2.36}\\text{ V}', say: 'Two electrons between the metal and $\\ce{Mn^2+}$.' },
          { tex: '+4: \\; -2.36 + 2 \\times \\hl{1.23} = \\hl{0.10}\\text{ V}', say: 'Two more, starting from the height just found.' },
          { tex: '+7: \\; 0.10 + 3 \\times \\hl{1.70} = \\hl{5.20}\\text{ V}', say: 'Three more up to $\\ce{MnO4-}$.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-oxygen',
    title: 'Oxygen in the Middle',
    briefing: {
      speaker: SPEAKER,
      body: 'This is the same kind of graph for oxygen, with $n$ counted for each oxygen atom. Hydrogen peroxide holds oxygen in the state between $\\ce{O2}$ and water.'
    },
    prompt: 'What is $E^\\circ$ for $\\ce{H2O2}$ turning into water?',
    entry: { id: 'e', label: '$E^\\circ$', unit: 'V' },
    widget,
    table: typedTable(ldstatesFixture('graph', TYPED_AT, 'read')),
    hints: [
      'Find the points for hydrogen peroxide and for water.',
      'Compare the difference in height with the difference in oxidation state.',
      'A slope is the rise over the run, and it is taken from the lower state to the higher one.'
    ],
    check: typedCheck('e', E_H2O2, {
      ask: 'Type $E^\\circ$.', tol: 0.012,
      misses: [
        [-E_H2O2, 'Check the direction. From water up to $\\ce{H2O2}$, both the state and the height go up.'],
        [0.70, 'That is the step from $\\ce{O2}$ to $\\ce{H2O2}$. The question is about the next one.'],
        [1.23, 'That is the whole drop from $\\ce{O2}$ to water. Take only the part below $\\ce{H2O2}$.'],
        [3.16, 'Mind the signs. The heights are both negative, so find the difference between them.']
      ],
      other: 'Subtract the height of water from the height of $\\ce{H2O2}$, then divide by the change of one in oxidation state.'
    }),
    reward: {
      log: '$\\ce{H2O2}$ to $\\ce{H2O}$: 1.76 V. $\\ce{O2}$ to $\\ce{H2O2}$: 0.70 V.',
      title: 'Above the Line',
      body: 'The peroxide point lies above a straight line from water to $\\ce{O2}$. Any state above such a line can fall to both neighbors at once, so hydrogen peroxide breaks down into water and oxygen.',
      math: {
        find: '$E^\\circ$ from the slope',
        steps: [
          { tex: 'E^\\circ = \\frac{\\hl{-0.70} - (\\hl{-2.46})}{(-1) - (-2)}', say: 'Rise over run, from water up to $\\ce{H2O2}$.' },
          { tex: 'E^\\circ = \\frac{1.76}{1} = \\hl{1.76\\text{ V}}', say: 'One electron for each oxygen atom.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-water',
    title: 'The Same Reaction at Sea',
    briefing: {
      speaker: SPEAKER,
      body: 'The $E^\\circ$ of oxygen is for an acid of pH 0, and the sea outside is nowhere near that. Since $\\ce{H3O+}$ is a reactant, its concentration belongs in $Q$.'
    },
    prompt: 'What is $E$ for this electrode at pH 7.0?',
    entry: { id: 'e', label: '$E$', unit: 'V' },
    widget,
    table: typedTable(ldwaterFixture('water', TYPED_AT)),
    hints: [
      'Write $Q$ for this reaction, with oxygen at 1 atm.',
      'Compare the power of $[\\ce{H3O+}]$ in $Q$ with the number of electrons moved.',
      'Four $\\ce{H3O+}$ go with four electrons, so the two fours cancel and leave the same amount for each pH unit.'
    ],
    check: typedCheck('e', oxygenAt(SEA_PH), {
      ask: 'Type $E$.', abs: 0.008,
      misses: [
        [COUPLES.o2.E0 + NERNST_LOG * SEA_PH, 'With less $\\ce{H3O+}$ to react, the reduction pulls less hard, so the voltage falls.'],
        [COUPLES.o2.E0 - (NERNST_LOG / 4) * SEA_PH, 'Four $\\ce{H3O+}$ are used, so $[\\ce{H3O+}]$ is to the fourth power in $Q$.'],
        [COUPLES.o2.E0 - 4 * NERNST_LOG * SEA_PH, 'Divide by the four electrons as well.'],
        [COUPLES.o2.E0, 'That is at pH 0. Correct it for pH 7.0.']
      ],
      other: 'Use $E = E^\\circ - \\frac{0.0592}{4}\\log\\frac{1}{[\\ce{H3O+}]^4}$.'
    }),
    reward: {
      log: '$\\ce{O2}$ in water: 1.23 V at pH 0, 0.82 V at pH 7.0.',
      title: '59 Millivolts for Each Unit of pH',
      body: 'A half-reaction that uses one $\\ce{H3O+}$ for each electron loses 0.0592 V as the pH rises by one. Oxygen in the sea is weaker than the tables say, but still well above iron.',
      math: {
        find: '$E$ for the oxygen electrode at pH 7.0',
        steps: [
          { tex: 'E = E^\\circ - \\frac{0.0592}{4}\\log\\frac{1}{[\\ce{H3O+}]^4}', say: 'Oxygen is at 1 atm, and water is left out.' },
          { tex: 'E = E^\\circ - \\hl{0.0592 \\times \\text{pH}}', say: 'The power of four cancels the four electrons.' },
          { tex: 'E = \\hl{1.23} - 0.0592 \\times \\hl{7.0} = \\hl{0.82\\text{ V}}', say: 'Put in the pH of the sea water.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-map',
    title: 'A Map for Iron',
    briefing: {
      speaker: SPEAKER,
      body: 'Voltage runs up this map and pH runs across it. On a border, the forms on its two sides are at equilibrium.'
    },
    prompt: 'What does crossing each border depend on?',
    widget,
    table: cellTable({
      pieces: ['A', 'B', 'C'].map((v, i) => stmt(`b${v}`, `Border ${v}`, { x: 24 + i * 48, y: 69 })),
      fixtures: [ldmapFixture('map', { x: 67, y: 32 })].map(f => ({ ...f, size: { w: 132, h: 64 }, at: { x: 74, y: 32 } })),
      zones: { slots: [['volts', 'Voltage only'], ['pH', 'pH only'], ['both', 'Voltage and pH']].map(([id, label], i) => ({ id, label, at: { x: 26 + i * 48, y: 80 }, size: { w: 42, h: 9 } })) }
    }, { w: 148, h: 88.4, recorder: { at: { x: 144, y: 69.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Tap each letter, and look for electrons and for $\\ce{H3O+}$ in its reaction.',
      'Compare the slope of each border with what its reaction contains.',
      'A reaction without electrons cannot feel the voltage, and one without $\\ce{H3O+}$ cannot feel the pH.'
    ],
    check(state) {
      const got = Object.fromEntries(['A', 'B', 'C'].map(v => [v, slotOf(state, `b${v}`)]));
      if (Object.values(got).some(g => !g)) return { ok: false, notYet: true, msg: 'Place all three borders.' };
      const wrong = ['A', 'B', 'C'].find(v => got[v] !== BORDER_KIND[v]);
      if (!wrong) return { ok: true };
      return { ok: false, msg: { A: 'Border A is flat. Its reaction moves an electron, and nothing in it involves $\\ce{H3O+}$.', B: 'Border B is upright. Is any electron moved in its reaction?', C: 'Border C slopes. Its reaction has both electrons and $\\ce{H3O+}$ in it.' }[wrong] };
    },
    reward: {
      log: 'Flat: voltage only. Upright: pH only. Sloped: both.',
      title: 'Read the Slope',
      body: 'A flat border is pure electron transfer, and an upright one is pure acid–base. Border C drops 0.18 V for each pH unit because its reaction uses three $\\ce{H3O+}$ for every electron.',
      math: {
        find: 'the slope of border C',
        steps: [
          { tex: '\\ce{Fe2O3 + 6 H3O+ + 2 e- -> 2 Fe^2+ + 9 H2O}', say: 'Six $\\ce{H3O+}$ go with two electrons.' },
          { tex: '\\text{slope} = -0.0592 \\times \\frac{\\hl{6}}{\\hl{2}} = \\hl{-0.18\\,\\frac{\\text{V}}{\\text{pH}}}', say: 'Each pH unit counts once for every $\\ce{H3O+}$ per electron.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-pile',
    title: 'Holding a Pile',
    briefing: {
      speaker: SPEAKER,
      body: 'The barrage stands on iron piles, and each one can be held at a chosen voltage by a wire. A pile counts as safe if no more than this much $\\ce{Fe^2+}$ can build up around it.'
    },
    prompt: 'At what voltage must the pile be held?',
    entry: { id: 'e', label: '$E$', unit: 'V' },
    widget,
    table: typedTable(ldpileFixture('pile', TYPED_AT)),
    hints: [
      'Write $Q$ for the half-reaction as it stands on the bench.',
      'Compare the concentration allowed here with the one that $E^\\circ$ stands for.',
      'The metal is left out of $Q$, so only the iron ions move the voltage, two electrons for each.'
    ],
    check: typedCheck('e', E_PILE, {
      ask: 'Type the voltage.', abs: 0.006,
      misses: [
        [METALS.fe.E0 + 2 * NERNST_LOG, 'Less $\\ce{Fe^2+}$ makes the reduction weaker, so the voltage has to go lower than $E^\\circ$.'],
        [METALS.fe.E0 - 4 * NERNST_LOG, 'Two electrons are moved for each iron ion. Divide 0.0592 by 2.'],
        [METALS.fe.E0, 'That holds the iron with 1 M of its ions around it. Far less is allowed here.'],
        [-E_PILE, 'Check the sign. This is a reduction voltage, below that of hydrogen.']
      ],
      other: 'Use $E = E^\\circ - \\frac{0.0592}{2}\\log\\frac{1}{[\\ce{Fe^2+}]}$.'
    }),
    reward: {
      log: 'Iron held at $-0.56$ V keeps $[\\ce{Fe^2+}]$ at $10^{-4}$ M.',
      title: 'Below the Lowest Border',
      body: 'At this voltage or lower, iron is on the metal side of its map at any pH the sea can offer. Holding a structure there with a wire is cathodic protection.',
      math: {
        find: 'the voltage at $[\\ce{Fe^2+}] = 1.0 \\times 10^{-4}$ M',
        steps: [
          { tex: 'E = E^\\circ - \\frac{0.0592}{2}\\log\\frac{1}{[\\ce{Fe^2+}]}', say: 'The Nernst equation for the half-reaction.' },
          { tex: 'E = \\hl{-0.44} - \\frac{0.0592}{2} \\times \\hl{4}', say: 'The logarithm of $10^4$ is 4.' },
          { tex: 'E = \\hl{-0.56\\text{ V}}', say: 'Any lower voltage protects it further.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'Reduction Ladders Settled',
  body: 'Along a ladder $nE^\\circ$ adds up, and its graph shows at a glance which states last and which fall to their neighbors. With pH on the other axis, the same voltages become a map of what survives in the sea.'
};

/* ------------------------------------------------------------------ scripts of the player's own actions */

const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value } });

export const SOLUTIONS = [
  [put('mean')],
  [typed('e', '1.70')],
  [put('cu')],
  [dial('graph', 'two', 2), dial('graph', 'four', 2), dial('graph', 'seven', 4)],
  [typed('e', '1.76')],
  [typed('e', '0.82')],
  [dial('map', 'line', 3), put('bA', 'slot:volts'), put('bB', 'slot:pH'), put('bC', 'slot:both')],
  [typed('e', '-0.56')]
];

export const MISSES = [
  [put('sum')],
  [typed('e', '0.28')],
  [put('fe')],
  [dial('graph', 'two', 2), dial('graph', 'four', 4), dial('graph', 'seven', 3)],
  [typed('e', '0.70')],
  [typed('e', '1.13')],
  [put('bA', 'slot:both'), put('bB', 'slot:pH'), put('bC', 'slot:volts')],
  [typed('e', '-0.32')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { E_CU, E_MNO2, E_H2O2, FROST_MN, FROST_O, E_PILE, first: COPPER.first };
