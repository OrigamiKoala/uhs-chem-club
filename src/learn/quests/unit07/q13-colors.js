/**
 * Unit 7 · Bench 11 — Colors of Ions (q13-colors), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, KET-4).
 *
 * What a color, or a solid falling out of water, says about which ions are there. Eight stages:
 *   1  seven flames and a salt with no label                                   -> each metal gives its own color
 *   2  TYPED: the energy step behind lithium's red light
 *   3  four solutions with no label, four formulas                             -> the color belongs to one ion, whatever its partner
 *   4  which new ion has no color, from the 3d electrons of six others         -> an empty or a full 3d sublevel gives none
 *   5  one metal ion against four negative ions                                -> chlorides, sulfates and hydroxides, with their exceptions
 *   6  TYPED: the volume at which two solids leave no ions behind
 *   7  sulfates and hydroxides of group 2 run opposite ways; chromates?        -> ions of like size hold each other best as a solid
 *   8  SEALED: a solution with no label and five tests
 *
 * Every number is `engine/reactdata-colors.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { potTable } from '../../table/kits/pot.js';
import { stmt } from '../../table/kits/heat.js';
import { saltCard } from '../../table/kits/desc-parts.js';
import { pcflameFixture, pctubesFixture, pcdcountFixture, pcgridFixture, pcrunFixture, pctrendFixture, pcbottleFixture, UNKNOWN_X } from '../../table/kits/pot-colors.js';
import { E_LI, gapJ, V_EVEN, RUN, UNKNOWN, MYSTERY, D_CARDS, colorless, ONLY_SULFATE, CHROMATES, BOTTLE, H_PLANCK, C_LIGHT, runAt, d3 } from '../../engine/reactdata-colors.js';
import { choiceShape, typedCheck, choiceCheck, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };

export const VOCABULARY = [{ term: /\bflame tests?\b/i, introducedAt: 1 }];

export const BUILDS_ON = ['unit02/q3-lines', 'unit07/q12-predict'];

export const ROOM = 'foundry';

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => potTable({ fixtures: [fixture], ...TYPED_BOUNDS, bounds: TYPED_BOUNDS }, { recorder: { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } } });
const choiceTable = (shape, fixture) => potTable({ pieces: shape.pieces, zones: shape.zones, fixtures: [fixture], bounds: { w: CHOICE_BOUNDS.w, h: CHOICE_BOUNDS.h } }, { recorder: CHOICE_BOUNDS.recorder });
const slotOf = (state, id) => { const z = Object.values(state.table.pieces).find(p => p.id === id)?.zone; return String(z).startsWith('slot:') ? z.slice(5) : null; };

const flame = choiceShape(stmt, [['Sr', 'Strontium'], ['Ba', 'Barium'], ['Cu', 'Copper'], ['Na', 'Sodium']]);
const bare = choiceShape(stmt, [['V3', '$\\ce{V^3+}$'], ['Mn3', '$\\ce{Mn^3+}$'], ['Fe2', '$\\ce{Fe^2+}$'], ['Cu1', '$\\ce{Cu+}$']]);
const only = choiceShape(stmt, [['Mg', '$\\ce{Mg^2+}$'], ['Ba', '$\\ce{Ba^2+}$'], ['Pb', '$\\ce{Pb^2+}$'], ['Ag', '$\\ce{Ag+}$']]);
const chromate = choiceShape(stmt, [['Mg', '$\\ce{MgCrO4}$'], ['Ca', '$\\ce{CaCrO4}$'], ['Sr', '$\\ce{SrCrO4}$'], ['Ba', '$\\ce{BaCrO4}$']]);
const salt = choiceShape(stmt, [['BaCl2', '$\\ce{BaCl2}$'], ['BaN', '$\\ce{Ba(NO3)2}$'], ['SrCl2', '$\\ce{SrCl2}$'], ['CuCl2', '$\\ce{CuCl2}$']]);

const TUBE_AT = { x: 74, y: 30 };
const tubeX = i => TUBE_AT.x - 69 + UNKNOWN_X(i) + 5.25;
const CARD_X = { A: 90, B: 18, C: 54, D: 126 };

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-flames',
    title: 'Seven Flames',
    choice: flame.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'A flame test holds a salt on a wire in a hot flame. Each metal colors the flame its own way, whatever negative ion it came with.'
    },
    prompt: 'Which metal is in the salt with no label?',
    widget,
    table: choiceTable(flame, pcflameFixture('wire', CHOICE_AT, 'seven')),
    hints: [
      'Hold the salt with no label in the flame, then look for a labeled salt that comes close.',
      'Compare the two greens with each other, because one leans toward yellow and one toward blue.',
      'The same metal gives the same color every time, so the match has to be exact and not just close.'
    ],
    check: choiceCheck(MYSTERY, {
      Sr: 'Strontium burns scarlet. What color is the flame with no label?',
      Cu: 'Both are green, but copper leans toward blue. Hold the two one after the other.',
      Na: 'Sodium burns a strong, pure yellow. Is there any green in it?'
    }, 'Choose a metal.'),
    reward: {
      log: '$\\ce{Ba}$ yellow-green, $\\ce{Cu}$ blue-green, $\\ce{Li}$, $\\ce{Sr}$ and $\\ce{Ca}$ reds, $\\ce{Na}$ yellow, $\\ce{K}$ violet.',
      title: 'Barium',
      body: 'The flame matched barium: green with yellow in it. Seven metals gave seven colors, so a flame test alone can name the metal in a clean salt.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-gap',
    title: 'The Step Behind the Red',
    briefing: {
      speaker: SPEAKER,
      body: 'Heat lifts an electron to a higher level, and it gives out light as it drops back. The energy of that light is the size of the step, so a different atom gives a different color.',
      worked: {
        find: 'the energy step behind sodium\'s yellow light, $\\lambda = 589$ nm',
        steps: [
          { tex: '\\lambda = \\hl{589}\\text{ nm} = 5.89 \\times 10^{-7}\\text{ m}', say: 'Put the wavelength into meters.' },
          { tex: 'E = \\frac{hc}{\\lambda} = \\frac{(\\hl{6.626 \\times 10^{-34}})(\\hl{2.998 \\times 10^{8}})}{5.89 \\times 10^{-7}}', say: 'The energy of the light is the energy of the step.' },
          { tex: 'E = \\hl{3.37 \\times 10^{-19}\\text{ J}}', say: 'Divide.' }
        ]
      }
    },
    prompt: 'How large is the energy step that gives lithium its red light?',
    entry: { id: 'e', label: 'Energy step (e.g. 1.5e-19)', unit: 'J' },
    widget,
    table: typedTable(pcflameFixture('wire', TYPED_AT, 'line')),
    hints: [
      'The wavelength and both constants are on the plate beside the flame.',
      'Compare the units of the wavelength with the units inside $c$.',
      'A longer wavelength means a smaller energy, so $\\lambda$ belongs under the line.'
    ],
    check: typedCheck('e', E_LI, {
      ask: 'Type the energy of the step.', tol: 0.015,
      misses: [
        [gapJ(671) * 1e-9, 'The wavelength went in as 671 meters. Change nanometers to meters first.'],
        [gapJ(589), 'That is the step behind sodium\'s yellow. Use lithium\'s wavelength.'],
        [C_LIGHT / 671e-9, 'That is the frequency of the light. Its energy still needs Planck\'s constant.'],
        [H_PLANCK * 671e-9, 'Wavelength belongs under the line, and the speed of light above it.']
      ],
      other: 'Use $E = \\frac{hc}{\\lambda}$ with the wavelength in meters.'
    }),
    reward: {
      log: 'Lithium: $671$ nm, a step of $2.96 \\times 10^{-19}$ J.',
      title: 'A Small Step, a Red Light',
      body: 'Lithium\'s step is smaller than sodium\'s, so its light is redder. The steps belong to the atom, which is why a flame names a metal.',
      math: {
        find: 'the energy step behind lithium\'s red light',
        steps: [
          { tex: '\\lambda = \\hl{671}\\text{ nm} = 6.71 \\times 10^{-7}\\text{ m}', say: 'Put the wavelength into meters.' },
          { tex: 'E = \\frac{hc}{\\lambda} = \\frac{(\\hl{6.626 \\times 10^{-34}})(\\hl{2.998 \\times 10^{8}})}{6.71 \\times 10^{-7}}', say: 'The light carries away exactly what the electron lost.' },
          { tex: 'E = \\hl{2.96 \\times 10^{-19}\\text{ J}}', say: 'This is less than sodium\'s $3.37 \\times 10^{-19}$ J, and the light is redder.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-tubes',
    title: 'Which Ion Holds the Color',
    briefing: {
      speaker: SPEAKER,
      body: 'A salt in water is its separate ions. Each labeled tube shares one ion with a tube that has lost its label.'
    },
    prompt: 'Which salt is in each tube with no label?',
    widget,
    table: potTable({
      pieces: UNKNOWN.map(t => saltCard(t.id, `$\\ce{${t.f}}$`, { x: CARD_X[t.id], y: 83 })),
      fixtures: [pctubesFixture('tubes', TUBE_AT)],
      zones: { slots: UNKNOWN.map((t, i) => ({ id: t.id, label: t.id, at: { x: tubeX(i), y: 65 }, size: { w: 14.4, h: 9 } })) },
      bounds: { w: 148, h: 92 }
    }, { recorder: { at: { x: 4, y: 89.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Find the two ions in each labeled formula, and note which tubes have any color.',
      'Compare sodium sulfate with the other two sulfates to see whether sulfate has a color of its own.',
      'If a tube and its partner share a color, the ion they share is the one that makes it.'
    ],
    check(state) {
      const got = Object.fromEntries(UNKNOWN.map(t => [t.id, slotOf(state, t.id)]));
      if (Object.values(got).some(g => !g)) return { ok: false, notYet: true, msg: 'Give every tube a formula.' };
      const wrong = UNKNOWN.find(t => got[t.id] !== t.id);
      if (!wrong) return { ok: true };
      if (got.C !== 'C') return { ok: false, msg: 'Potassium and nitrate: is either of them in a labeled tube that has a color?' };
      return { ok: false, msg: `Look at tube ${got[wrong.id]} again. Which ion do the labeled tube of that color and your card share?` };
    },
    reward: {
      log: '$\\ce{Co^2+}$ pink, $\\ce{Ni^2+}$ green, $\\ce{CrO4^2-}$ yellow; $\\ce{Na+}$, $\\ce{K+}$, $\\ce{NO3-}$, $\\ce{SO4^2-}$ none.',
      title: 'One Ion, One Color',
      body: 'Nickel was green with sulfate and green with nitrate, because its partner has no color to add. Cobalt and chromate carried theirs across in the same way.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-none',
    title: 'Ions With No Color',
    choice: bare.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'In water, the five $3d$ orbitals of an ion no longer share one energy. Visible light is absorbed when an electron moves from a lower one into an empty place higher up.'
    },
    prompt: 'Which of these ions should have no color?',
    widget,
    table: choiceTable(bare, pcdcountFixture('rack', CHOICE_AT)),
    hints: [
      'Read the number under each of the two tubes that have no color.',
      'Compare those two numbers with the most electrons that five orbitals can hold.',
      'Take the charge off the atom\'s electrons, with $4s$ leaving before $3d$, and see what stays in $3d$.'
    ],
    check: choiceCheck('Cu1', {
      V3: 'Vanadium keeps 2 electrons in $3d$. Can one of them move to an empty place?',
      Mn3: 'Manganese keeps 4 electrons in $3d$, with places still empty above them. What does light do there?',
      Fe2: 'Iron keeps 6 electrons in $3d$, which is neither none nor ten. What did the clear tubes have?'
    }, 'Choose an ion.'),
    reward: {
      log: 'An empty or full $3d$ sublevel gives no color: $d^0$ and $d^{10}$.',
      title: 'Nowhere to Move',
      body: 'Copper(I) has ten $3d$ electrons, so every place is filled and no electron can move within the sublevel. Copper(II) has nine, one place is open, and it is blue.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-rules',
    title: 'Rules and Their Exceptions',
    choice: only.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Most chlorides and sulfates dissolve, and most hydroxides do not. The few metals that break each rule are what make the rule useful for finding them.'
    },
    prompt: 'Which metal ion forms a solid with sulfate and with none of the others here?',
    widget,
    table: choiceTable(only, pcgridFixture('mix', CHOICE_AT)),
    hints: [
      'Mix each metal ion with sulfate first, and keep the ones that form a solid.',
      'Compare how the ones you kept behave with chloride and with hydroxide.',
      'Only one of them breaks the sulfate rule and the hydroxide rule at the same time.'
    ],
    check: choiceCheck('Ba', {
      Mg: 'Magnesium falls with one of these four. Is it sulfate?',
      Pb: 'Lead falls with sulfate. Now mix it with chloride.',
      Ag: 'Silver falls with sulfate at this concentration. What does it do with chloride?'
    }, 'Choose an ion.'),
    reward: {
      log: 'Chloride takes $\\ce{Ag+}$ and $\\ce{Pb^2+}$; sulfate takes $\\ce{Ba^2+}$, $\\ce{Pb^2+}$ and some $\\ce{Ag+}$.',
      title: 'Barium Breaks Two Rules',
      body: 'Most sulfates dissolve and barium\'s does not; most hydroxides do not and barium\'s does. Nitrate formed no solid with any metal ion here.'
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-run',
    title: 'Two Solids, No Ions Left',
    briefing: {
      speaker: SPEAKER,
      body: 'Dissolved ions carry the current that the meter reads. Here barium takes the sulfate and hydroxide takes the copper, so both halves of the salt leave the water together.'
    },
    prompt: 'What volume of $\\ce{Ba(OH)2}$ brings the meter to its lowest reading?',
    entry: { id: 'v', label: 'Volume added', unit: 'mL' },
    widget,
    table: typedTable(pcrunFixture('run', TYPED_AT)),
    hints: [
      'Step through the three volumes and watch what happens to the ions as the reading falls.',
      'Compare the ions one unit of $\\ce{Ba(OH)2}$ brings with the ions one unit of $\\ce{CuSO4}$ holds.',
      'The reading is lowest when every $\\ce{Cu^2+}$ and every $\\ce{SO4^2-}$ has just met its partner.'
    ],
    check: typedCheck('v', V_EVEN, {
      ask: 'Type the volume.', tol: 0.02,
      misses: [
        [V_EVEN * 2, 'One unit of $\\ce{Ba(OH)2}$ holds two $\\ce{OH-}$, and each $\\ce{Cu^2+}$ takes two. Count units, not hydroxides.'],
        [V_EVEN / 2, 'Each barium ion takes one sulfate ion. How many moles of sulfate are in the beaker?'],
        [RUN.vCu, 'Equal volumes would do it only if the two solutions had equal concentrations.'],
        [20, 'The meter still reads something there, and $\\ce{Cu^2+}$ is still dissolved.']
      ],
      other: 'Find the moles of $\\ce{CuSO4}$ in the beaker, then the volume that brings as many moles of $\\ce{Ba(OH)2}$.'
    }),
    reward: {
      log: '$3.00$ mmol of $\\ce{CuSO4}$ needs $30.0$ mL of $0.100$ M $\\ce{Ba(OH)2}$.',
      title: 'The Water Is Left Empty',
      body: 'At 30.0 mL copper hydroxide and barium sulfate have both fallen and almost no ions are left to carry current. Past that, the extra barium and hydroxide would bring the reading back up.',
      math: {
        find: 'the volume of $\\ce{Ba(OH)2}$ that leaves no ions behind',
        steps: [
          { tex: 'n(\\ce{CuSO4}) = \\hl{50.0}\\text{ mL} \\times \\hl{0.0600}\\text{ M} = 3.00\\text{ mmol}', say: 'This many $\\ce{Cu^2+}$ and as many $\\ce{SO4^2-}$ are in the beaker.' },
          { tex: '\\ce{CuSO4 + Ba(OH)2 -> }\\;\\hl{\\ce{Cu(OH)2(s) + BaSO4(s)}}', say: 'One unit of each uses up all four ions.' },
          { tex: 'V = \\frac{3.00\\text{ mmol}}{\\hl{0.100}\\text{ M}} = \\hl{30.0\\text{ mL}}', say: 'Divide by the concentration in the burette.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-group2',
    title: 'Opposite Ways Down a Group',
    choice: chromate.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Two attractions compete: ions for each other in the solid, and ions for water. A small ion between large ones cannot pull them all in close, so ions of like size make the harder solid to dissolve.'
    },
    prompt: 'Which group 2 chromate dissolves least in water?',
    widget,
    table: choiceTable(chromate, pctrendFixture('graph', CHOICE_AT)),
    hints: [
      'Find which end of the group each line on the graph has its lowest point at.',
      'Compare the size of sulfate and of hydroxide with the size of the metal ion at that end.',
      'Chromate is new here, so decide which of the two other negative ions it is closest to in size.'
    ],
    check: choiceCheck('Ba', {
      Mg: 'That is where hydroxides dissolve least. Is chromate about the size of hydroxide?',
      Ca: 'Neither line has its lowest point in the middle. Which end suits an ion as large as chromate?',
      Sr: 'You are at the right end of the group. Is there a metal ion here that is larger still?'
    }, 'Choose a chromate.'),
    reward: {
      log: 'Sulfates dissolve less down group 2; hydroxides dissolve more. Chromates follow sulfates.',
      title: 'Large With Large',
      body: 'Chromate is as large as sulfate, so it follows the sulfates and holds on best to barium. Small hydroxide sits closest to small magnesium, which is why its line runs the other way.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-label',
    title: 'A Bottle With No Label',
    choice: salt.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'This bottle came off a shelf with its label burned away. One salt is dissolved in it, so one test has to answer for the metal and another for its partner.'
    },
    prompt: 'Which salt is in the bottle?',
    widget,
    table: choiceTable(salt, pcbottleFixture('bottle', CHOICE_AT)),
    hints: [
      'Use the flame and the sulfate test for the metal ion.',
      'Compare the four salts to see which of them share a metal and which share a negative ion.',
      'Once the metal is settled, ask which negative ion would give a solid with silver.'
    ],
    check: choiceCheck(BOTTLE.f, {
      BaN: 'The metal fits. Nitrates all dissolve, so what fell when silver went in?',
      SrCl2: 'Strontium falls with sulfate too, but what color is its flame?',
      CuCl2: 'Copper also gives a green flame. Would a copper solution have no color?'
    }, 'Choose a salt.'),
    reward: {
      log: 'No color, yellow-green flame, solids with sulfate and with silver: $\\ce{BaCl2}$.',
      title: 'Barium Chloride',
      body: 'The flame and the sulfate solid fit only barium, and the solid with silver fits chloride and not nitrate. Hydroxide left it clear, as barium hydroxide dissolves.'
    }
  }
];

export const DEBRIEF = {
  title: 'Colors of Ions Settled',
  body: 'A flame color is the size of a step between levels in an atom, and a solution\'s color is an electron moving in a part-filled sublevel. Which solids fall depends on how well the sizes of the two ions suit each other.'
};

/* ------------------------------------------------------------------ scripts of the player's own actions */

const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value } });

export const SOLUTIONS = [
  [dial('wire', 'salt', 8), put('Ba')],
  [typed('e', '2.96e-19')],
  UNKNOWN.map(t => put(t.id, `slot:${t.id}`)),
  [put('Cu1')],
  [dial('mix', 'metal', 3), dial('mix', 'with', 3), put('Ba')],
  [dial('run', 'v', 3), typed('v', '30.0')],
  [put('Ba')],
  [dial('bottle', 'test', 2), put('BaCl2')]
];

export const MISSES = [
  [put('Cu')],
  [typed('e', '2.96e-28')],
  [put('A', 'slot:A'), put('B', 'slot:C'), put('C', 'slot:B'), put('D', 'slot:D')],
  [put('Fe2')],
  [put('Pb')],
  [typed('v', '60')],
  [put('Mg')],
  [put('BaN')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { E_LI, V_EVEN, MYSTERY, UNKNOWN, ONLY_SULFATE, CHROMATES, BOTTLE, READINGS: RUN.stops.map(v => runAt(v).reading), D: Object.fromEntries(D_CARDS.map(c => [c.id, [d3(c.Z, c.q), colorless(c.Z, c.q)]])) };
