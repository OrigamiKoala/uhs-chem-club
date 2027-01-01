/**
 * Unit 7 · Bench 13 — Reactions of Metals (q15-metals), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, KET-6).
 *
 * What a metal does with water, air, ammonia, acid and base, read from its size, its charge and how readily it loses electrons. Eight stages:
 *   1  alkali metals on water; which metal is faster still                     -> lower ionization energy, faster reaction
 *   2  the formula of potassium's oxide, from two masses                       -> oxide, peroxide, superoxide down the group
 *   3  TYPED: the ammonia from magnesium that burned in nitrogen
 *   4  PREDICT the cause of one blue color from three metals                   -> electrons held among ammonia molecules
 *   5  TYPED: hydrogen from aluminum in base                                   -> three electrons an atom, two a molecule
 *   6  PREDICT what dissolves beryllium hydroxide                              -> beryllium behaves like aluminum
 *   7  three carbonates sorted by the heat they need                           -> small, highly charged ions break carbonate down
 *   8  SEALED: how four metals are won from their ores
 *
 * Every number is `engine/reactdata-metals.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { remember, recall } from '../../engine/predict.js';
import { potTable } from '../../table/kits/pot.js';
import { stmt } from '../../table/kits/heat.js';
import { pmwaterFixture, pmoxideFixture, pmnitrideFixture, pmammoniaFixture, pmalumFixture, pmdiagFixture, pmcarbFixture, pmwinFixture } from '../../table/kits/pot-metals.js';
import { N_MG, N_NH3, N_H2, ALUM, CARBONATES, bandOf, TO_WIN, wayOf, IE_CARDS, BURNED, oxygenPer, NITRIDE, DIAG, density } from '../../engine/reactdata-metals.js';
import { choiceShape, typedCheck, choiceCheck, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };

export const VOCABULARY = [{ term: /\bsuperoxides?\b/i, introducedAt: 2 }, { term: /\bsolvated electrons?\b/i, introducedAt: 4 }, { term: /\bamphoteric\b/i, introducedAt: 6 }];

export const BUILDS_ON = ['unit07/q12-predict', 'unit02/q8-trends'];

export const ROOM = 'foundry';

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => potTable({ fixtures: [fixture], bounds: TYPED_BOUNDS }, { recorder: { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } } });
const choiceTable = (shape, fixture) => potTable({ pieces: shape.pieces, zones: shape.zones, fixtures: [fixture], bounds: { w: CHOICE_BOUNDS.w, h: CHOICE_BOUNDS.h } }, { recorder: CHOICE_BOUNDS.recorder });
const REC = { recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } };
const trayOf = (state, id) => { const z = String(Object.values(state.table.pieces).find(p => p.id === id)?.zone); return z.startsWith('tray:') ? z.slice(5) : null; };
const trayAt = (id, label, y, h) => ({ id, label, at: { x: 118, y }, size: { w: 54, h }, cell: 26, cellH: 9.4 });
const sortCheck = (want, { ask, says }) => state => {
  const ids = Object.keys(want), got = Object.fromEntries(ids.map(id => [id, trayOf(state, id)]));
  if (ids.some(id => !got[id])) return { ok: false, notYet: true, msg: ask };
  const wrong = ids.find(id => got[id] !== want[id]);
  return wrong ? { ok: false, msg: says[wrong] } : { ok: true };
};

const faster = choiceShape(stmt, [['Mg', 'Magnesium'], ['Ca', 'Calcium'], ['Rb', 'Rubidium']]);
const oxide = choiceShape(stmt, [['K2O', '$\\ce{K2O}$'], ['K2O2', '$\\ce{K2O2}$'], ['KO2', '$\\ce{KO2}$'], ['KO', '$\\ce{KO}$']]);
const blue = choiceShape(stmt, [['ion', 'The metal ions'], ['atom', 'Whole metal atoms'], ['nh3', 'The cold ammonia itself'], ['e', 'Electrons the metals gave up']]);
const both = choiceShape(stmt, [['acid', 'Acid only'], ['base', 'Strong base only'], ['both', 'Either one'], ['none', 'Neither one']]);
const SORT7 = Object.fromEntries(CARBONATES.filter(c => !c.shown).map(c => [c.id, bandOf(c)]));
const SORT8 = Object.fromEntries(TO_WIN.map(id => [id, wayOf(id)]));
const K = BURNED[2];

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-water',
    title: 'Metal on Water',
    choice: faster.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'An alkali metal on water gives up one electron an atom, and hydrogen comes off. Ionization energy is what it costs to take that first electron away.'
    },
    prompt: 'Which metal would react with water even faster than potassium does?',
    widget,
    table: choiceTable(faster, pmwaterFixture('basin', CHOICE_AT)),
    hints: [
      'Drop each of the three metals in, and read the ionization energy beside it.',
      'Compare how violent each reaction is with how large that number is.',
      'Use the trend down a group and across a period to compare each of the three choices with potassium.'
    ],
    check: choiceCheck('Rb', {
      Mg: 'Magnesium holds its electrons more tightly than potassium does. Which way does ionization energy change across a period?',
      Ca: 'Calcium sits just right of potassium, in the same period. Are its electrons easier or harder to take?'
    }, 'Choose a metal.'),
    reward: {
      log: 'First ionization energy: $\\ce{Li}$ 520, $\\ce{Na}$ 496, $\\ce{K}$ 419 kJ/mol; $\\ce{Rb}$ 403.',
      title: 'Rubidium',
      body: 'Down the group the outer electron is farther out and easier to take, and the reaction gets faster with every step. Rubidium sits below potassium, so it is faster still.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-oxides',
    title: 'Three Kinds of Oxide',
    choice: oxide.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Oxygen joins an alkali metal as $\\ce{O^2-}$, as peroxide $\\ce{O2^2-}$ or as superoxide $\\ce{O2-}$. Larger metal ions hold the larger oxygen ions better.',
      worked: {
        find: 'the formula of sodium\'s oxide, from $0.460$ g of sodium and $0.780$ g of solid',
        steps: [
          { tex: 'n(\\ce{Na}) = \\frac{\\hl{0.460}\\text{ g}}{\\hl{22.99}\\text{ g/mol}} = 0.0200\\text{ mol}', say: 'Count the metal atoms.' },
          { tex: 'n(\\ce{O}) = \\frac{\\hl{0.780} - \\hl{0.460}}{\\hl{16.00}} = 0.0200\\text{ mol}', say: 'The mass gained is all oxygen.' },
          { tex: '1:1 \\longrightarrow \\hl{\\ce{Na2O2}}', say: 'One oxygen for each sodium is a peroxide, with two $\\ce{Na+}$ for each $\\ce{O2^2-}$.' }
        ]
      }
    },
    prompt: 'What is the formula of the solid that potassium burns to?',
    widget,
    table: choiceTable(oxide, pmoxideFixture('burn', CHOICE_AT)),
    hints: [
      'Set potassium, and find how much mass the metal gained as it burned.',
      'Compare the moles of oxygen atoms with the moles of potassium.',
      'The counts of the two atoms say which of the three oxygen ions is in the solid.'
    ],
    check: choiceCheck('KO2', {
      K2O: 'That holds one oxygen for two potassium, as lithium\'s oxide does. How much oxygen did potassium gain?',
      K2O2: 'That holds one oxygen for each potassium. Count the oxygen atoms again from the mass gained.',
      KO: 'No ion here has a formula of one oxygen and a $1-$ charge. Count the oxygen atoms for each potassium.'
    }, 'Choose a formula.'),
    reward: {
      log: '$\\ce{Li2O}$, $\\ce{Na2O2}$, $\\ce{KO2}$: 0.5, 1 and 2 oxygen atoms for each metal atom.',
      title: 'Potassium Superoxide',
      body: 'Two oxygen atoms for each potassium means the ion is $\\ce{O2-}$. From lithium down to potassium the metal ion grows, and so does the oxygen ion it ends up with.',
      math: {
        find: 'the formula of potassium\'s oxide',
        steps: [
          { tex: `n(\\ce{K}) = \\frac{\\hl{${K.metal.toFixed(3)}}\\text{ g}}{\\hl{39.10}\\text{ g/mol}} = 0.0200\\text{ mol}`, say: 'Count the potassium atoms.' },
          { tex: `n(\\ce{O}) = \\frac{\\hl{${K.after.toFixed(3)}} - \\hl{${K.metal.toFixed(3)}}}{\\hl{16.00}} = 0.0400\\text{ mol}`, say: 'The mass gained is all oxygen.' },
          { tex: '\\frac{0.0400}{0.0200} = 2 \\longrightarrow \\hl{\\ce{KO2}}', say: 'Two oxygen atoms for each potassium is one $\\ce{O2-}$ for each $\\ce{K+}$.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-nitride',
    title: 'Burned in Nitrogen',
    briefing: {
      speaker: SPEAKER,
      body: 'Most metals leave nitrogen alone. Hot magnesium does not: it makes a nitride, and water turns the nitride ion into ammonia you can smell.',
      worked: {
        find: 'the ammonia from $0.208$ g of lithium, which makes $\\ce{Li3N}$ and then $\\ce{NH3}$',
        steps: [
          { tex: 'n(\\ce{Li}) = \\frac{\\hl{0.208}\\text{ g}}{\\hl{6.94}\\text{ g/mol}} = 0.0300\\text{ mol}', say: 'Count the metal atoms.' },
          { tex: 'n(\\ce{Li3N}) = \\frac{0.0300}{\\hl{3}} = 0.0100\\text{ mol}', say: 'Three lithium atoms go into each unit.' },
          { tex: 'n(\\ce{NH3}) = \\hl{0.0100\\text{ mol}}', say: 'Each unit holds one nitrogen, and each nitrogen leaves as one $\\ce{NH3}$.' }
        ]
      }
    },
    prompt: 'How many moles of ammonia come from this much magnesium?',
    entry: { id: 'n', label: 'Ammonia', unit: 'mol' },
    widget,
    table: typedTable(pmnitrideFixture('nitride', TYPED_AT)),
    hints: [
      'The mass of magnesium and both equations are on the plate.',
      'Compare the nitrogen in one unit of $\\ce{Mg3N2}$ with the ammonia it makes.',
      'Follow the nitrogen: every atom that the magnesium took up leaves again as one molecule of ammonia.'
    ],
    check: typedCheck('n', N_NH3, {
      ask: 'Type the moles of ammonia.', tol: 0.02,
      misses: [
        [N_MG, 'That is the magnesium. Three magnesium atoms go with two nitrogen atoms.'],
        [N_MG / 3, 'That is the magnesium nitride. How many nitrogen atoms are in one unit of it?'],
        [N_MG * 1.5, 'Turn that over: three magnesium atoms go with two nitrogen atoms.'],
        [N_MG * 2, 'Each magnesium atom does not get two nitrogen atoms. Read the formula $\\ce{Mg3N2}$.']
      ],
      other: 'Go from grams of magnesium to moles, then follow the nitrogen through both equations.'
    }),
    reward: {
      log: '$0.0300$ mol of $\\ce{Mg}$ gives $0.0100$ mol of $\\ce{Mg3N2}$ and $0.0200$ mol of $\\ce{NH3}$.',
      title: 'Nitrogen In, Ammonia Out',
      body: 'Two ammonia molecules left for every three magnesium atoms that went in. The small, doubly charged magnesium ion holds the highly charged nitride ion tightly enough to form it.',
      math: {
        find: 'the moles of ammonia',
        steps: [
          { tex: `n(\\ce{Mg}) = \\frac{\\hl{${NITRIDE.g.toFixed(3)}}\\text{ g}}{\\hl{24.31}\\text{ g/mol}} = 0.0300\\text{ mol}`, say: 'Count the magnesium atoms.' },
          { tex: 'n(\\ce{Mg3N2}) = \\frac{0.0300}{\\hl{3}} = 0.0100\\text{ mol}', say: 'Three magnesium atoms go into each unit.' },
          { tex: 'n(\\ce{NH3}) = 0.0100 \\times \\hl{2} = \\hl{0.0200\\text{ mol}}', say: 'Each unit holds two nitrogen atoms, and water takes both.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-blue',
    title: 'Blue in the Cold',
    choice: blue.choice,
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'Alkali metals dissolve in very cold liquid ammonia without making a gas. Three different metals and one salt went into these four tubes.'
    },
    prompt: 'Predict: what makes the solutions blue?',
    widget,
    table: choiceTable(blue, pmammoniaFixture('cold', CHOICE_AT)),
    hints: [
      'Look at which tubes are blue and which one is not.',
      'Compare what is in the sodium tube with what is in the sodium bromide tube.',
      'The cause has to be the same in all three blue tubes and missing from the clear one.'
    ],
    check(state) {
      const pick = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!pick) return { ok: false, notYet: true, msg: 'Choose a cause.' };
      remember('ket6-blue', pick.id); return { ok: true };
    },
    get reward() {
      const was = recall('ket6-blue'), lead = { ion: 'You said the metal ions, but the salt tube holds $\\ce{Na+}$ too and has no color. ', atom: 'You said metal atoms, but three kinds of atom would give three colors. ', nh3: 'You said the ammonia, but the salt tube holds the same ammonia and has no color. ', e: 'As you said, it is the electrons. ' }[was] || '';
      return {
        log: '$\\ce{Li}$, $\\ce{Na}$ and $\\ce{K}$ in ammonia: one blue. $\\ce{NaBr}$: no color.',
        title: 'Solvated Electrons',
        body: `${lead}Each metal left electrons held among ammonia molecules, and those are the same in every tube.`
      };
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-aluminum',
    title: 'Aluminum in Base',
    briefing: {
      speaker: SPEAKER,
      body: 'Zinc and aluminum dissolve in strong base as well as in acid, and hydrogen comes off both times. The hydrogen counts the electrons that the metal gave up.'
    },
    prompt: 'How many moles of hydrogen gas does the aluminum give?',
    entry: { id: 'n', label: 'Hydrogen', unit: 'mol' },
    widget,
    table: typedTable(pmalumFixture('run', TYPED_AT)),
    hints: [
      'Look at both zinc runs first, and compare the gas with the metal.',
      'Compare the charge zinc ends with and the charge aluminum ends with, inside each ion.',
      'Each hydrogen molecule takes two electrons, wherever they come from.'
    ],
    check: typedCheck('n', N_H2, {
      ask: 'Type the moles of hydrogen.', tol: 0.02,
      misses: [
        [ALUM.n, 'Zinc gives up two electrons an atom. How many does aluminum give up?'],
        [ALUM.n * 3, 'That counts electrons. Each $\\ce{H2}$ takes two of them.'],
        [(ALUM.n * 2) / 3, 'Turn that over: two aluminum atoms give enough electrons for three $\\ce{H2}$.'],
        [ALUM.n / 2, 'That is one electron for each aluminum atom. What is its oxidation number in $\\ce{Al(OH)4-}$?']
      ],
      other: 'Find the electrons the aluminum gives up, then the $\\ce{H2}$ they make.'
    }),
    reward: {
      log: '$\\ce{2 Al + 2 OH- + 6 H2O -> 2 Al(OH)4- + 3 H2}$: $0.0200$ mol gives $0.0300$ mol.',
      title: 'Three Electrons an Atom',
      body: 'Aluminum reaches $+3$ in $\\ce{Al(OH)4-}$, so it gives half again as much hydrogen as zinc does. Acid or base makes no difference to that count.',
      math: {
        find: 'the moles of hydrogen from $0.0200$ mol of aluminum',
        steps: [
          { tex: 'n(e^-) = \\hl{0.0200} \\times \\hl{3} = 0.0600\\text{ mol}', say: 'Each atom goes from $0$ to $+3$.' },
          { tex: 'n(\\ce{H2}) = \\frac{0.0600}{\\hl{2}} = \\hl{0.0300\\text{ mol}}', say: 'Two hydrogen atoms, each going from $+1$ to $0$, take two electrons.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-diagonal',
    title: 'Neighbors on the Diagonal',
    choice: both.choice,
    predict: true,
    briefing: {
      speaker: SPEAKER,
      body: 'An amphoteric hydroxide dissolves in acid and in base. In base, a small, highly charged metal ion pulls in extra hydroxide ions and leaves as a larger ion.'
    },
    prompt: 'Predict: what will dissolve beryllium hydroxide?',
    widget,
    table: choiceTable(both, pmdiagFixture('test', CHOICE_AT)),
    hints: [
      'Test both hydroxides in both liquids, then read the last column of the table.',
      'Compare beryllium\'s number with the other two.',
      'Beryllium shares a group with magnesium, but ask which of the two it is closer to in the table.'
    ],
    check(state) {
      const pick = Object.values(state.table.pieces).find(p => p.zone === 'slot:ans');
      if (!pick) return { ok: false, notYet: true, msg: 'Choose what dissolves it.' };
      remember('ket6-be', pick.id); return { ok: true };
    },
    get reward() {
      const was = recall('ket6-be'), lead = was === 'both' ? 'As you said, either one dissolves it. ' : was ? 'It dissolves in acid and in strong base. ' : '';
      return {
        log: 'Charge over radius: $\\ce{Mg^2+}$ 2.8, $\\ce{Be^2+}$ 4.4, $\\ce{Al^3+}$ 5.6. $\\ce{Be(OH)2}$ is amphoteric.',
        title: 'Beryllium Takes After Aluminum',
        body: `${lead}Beryllium's charge is packed into a tiny ion, so its hydroxide is amphoteric like that of aluminum, its neighbor on the diagonal, and unlike that of magnesium below it.`
      };
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-carbonates',
    title: 'Which Carbonate Goes First',
    briefing: {
      speaker: SPEAKER,
      body: 'Heat breaks a carbonate into an oxide and carbon dioxide. A small or highly charged metal ion pulls harder on the carbonate beside it and loosens one of its oxygen atoms.'
    },
    prompt: 'How hot must each of the three other carbonates be before it breaks down?',
    widget,
    table: potTable({
      pieces: CARBONATES.filter(c => !c.shown).map((c, i) => stmt(c.id, `$\\ce{${c.f}}$`, { x: 30 + i * 42, y: 78 })),
      fixtures: [pmcarbFixture('heater', { x: 45, y: 35 })],
      zones: { slots: [], trays: [trayAt('low', 'Below 900 °C', 12, 13), trayAt('mid', '900 to 1360 °C', 34, 13), trayAt('high', 'Hotter than 1360 °C', 56, 13)] },
      bounds: { w: 148, h: 88 }
    }, REC),
    hints: [
      'Read the temperature for calcium and for barium, then find both ions in the table.',
      'Compare each new ion with those two, first by charge and then by radius.',
      'The smaller the ion and the larger its charge, the less heat its carbonate needs.'
    ],
    check: sortCheck(SORT7, {
      ask: 'Place all three carbonates.',
      says: { Mg: 'Magnesium is smaller than calcium, with the same charge. Does its carbonate need more heat or less?', Sr: 'Strontium lies between calcium and barium in size. Where should its temperature lie?', Na: 'Sodium is about calcium\'s size, but what is its charge?' }
    }),
    reward: {
      log: '$\\ce{MgCO3}$ 540 °C, $\\ce{CaCO3}$ 900, $\\ce{SrCO3}$ 1290, $\\ce{BaCO3}$ 1360; $\\ce{Na2CO3}$ melts unbroken.',
      title: 'Magnesium First, Sodium Last',
      body: 'Small magnesium pulls hardest on its carbonate and needs the least heat. Sodium has half the charge at calcium\'s size, and its carbonate melts before it breaks down.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-ores',
    title: 'Won From the Ore',
    briefing: {
      speaker: SPEAKER,
      body: 'In an ore the metal is a positive ion, and winning it means giving its electrons back. The more readily a metal loses electrons, the harder that is to do.'
    },
    prompt: 'How would each of these four metals be won from its ore?',
    widget,
    table: potTable({
      pieces: [['Ca', 'Calcium'], ['Sn', 'Tin'], ['Mg', 'Magnesium'], ['Ag', 'Silver']].map(([id, label], i) => stmt(id, label, { x: 22 + i * 35, y: 78 })),
      fixtures: [pmwinFixture('ores', { x: 43, y: 35 })],
      zones: { slots: [], trays: [trayAt('current', 'Current, molten salt', 12, 13), trayAt('carbon', 'Oxide heated with carbon', 34, 13), trayAt('heat', 'Heated alone', 56, 13)] },
      bounds: { w: 148, h: 88 }
    }, REC),
    hints: [
      'Find the four metals in the activity series, between the five that are already settled.',
      'Compare each metal with the nearest settled one on either side of it.',
      'If both neighbors are won the same way, the metal between them is as well.'
    ],
    check: sortCheck(SORT8, {
      ask: 'Place all four metals.',
      says: { Ca: 'Calcium sits between potassium and aluminum in the series. How are those two won?', Mg: 'Magnesium sits between potassium and aluminum in the series. How are those two won?', Sn: 'Tin sits between zinc and lead in the series. How are those two won?', Ag: 'Silver is even less ready to lose electrons than mercury. How much help does its ion need?' }
    }),
    reward: {
      log: 'Current: $\\ce{Ca}$, $\\ce{Mg}$. Carbon: $\\ce{Sn}$. Heat alone: $\\ce{Ag}$.',
      title: 'Three Ways to Give Electrons Back',
      body: 'The top of the series needs an electric current, because carbon cannot take oxygen from those metals at any practical heat. Silver\'s compounds give up the metal to heat alone.'
    }
  }
];

export const DEBRIEF = {
  title: 'Metals Sorted Out',
  body: 'Size, charge and how readily a metal loses electrons explained every reaction here. They set how fast it meets water, which oxide it makes, how hot its carbonate must be and how it is won from its ore.'
};

/* ------------------------------------------------------------------ scripts of the player's own actions */

const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value } });
const sorted = want => Object.entries(want).map(([id, tray]) => put(id, `tray:${tray}`));

export const SOLUTIONS = [
  [dial('basin', 'metal', 3), put('Rb')],
  [dial('burn', 'metal', 3), put('KO2')],
  [dial('nitride', 'step', 2), typed('n', '0.0200')],
  [put('e')],
  [dial('run', 'run', 3), typed('n', '0.0300')],
  [dial('test', 'solid', 2), dial('test', 'liquid', 2), put('both')],
  sorted(SORT7),
  sorted(SORT8)
];

export const MISSES = [
  [put('Ca')],
  [put('K2O2')],
  [typed('n', '0.0300')],
  null,
  [typed('n', '0.0200')],
  null,
  sorted({ ...SORT7, Na: 'mid' }),
  sorted({ ...SORT8, Mg: 'carbon' })
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { IE_CARDS, OXYGEN: BURNED.map(oxygenPer), N_MG, N_NH3, N_H2, SORT7, SORT8, DENSITY: Object.fromEntries(DIAG.map(d => [d.id, density(d)])) };
