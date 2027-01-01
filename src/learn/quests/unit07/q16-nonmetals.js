/**
 * Unit 7 · Bench 14 — Reactions of Nonmetals (q16-nonmetals), optional and past AP (`docs/plans/usnco-coverage-and-quest-plan.md`, KET-7).
 *
 * What nonmetals and their compounds do, read from oxidation numbers and from place in the periodic table. Eight stages:
 *   1  oxides across a period; three new ones                                  -> basic on the left, both in the middle, acidic on the right
 *   2  bromine in water holding chloride and iodide                            -> a halogen takes electrons from the ions below it
 *   3  TYPED: chloride for each chlorate when chlorine meets hot base
 *   4  the acid from phosphorus(V) chloride                                    -> water changes the partners, not the oxidation number
 *   5  TYPED: nitrogen monoxide from copper in dilute nitric acid
 *   6  concentrated sulfuric acid on sodium iodide                             -> the larger halide gives electrons more readily
 *   7  what may stand beside bleach
 *   8  SEALED: a red powder and four tests
 *
 * Every number is `engine/reactdata-nonmetals.js`'s. This quest pays no XP, writes no Submission and never reaches Standings.
 */

import { createRunner, stateFromScript } from '../../engine/stagerunner.js';
import { potTable } from '../../table/kits/pot.js';
import { stmt } from '../../table/kits/heat.js';
import { pnoxideFixture, pnhalogenFixture, pnbleachFixture, pnhalideFixture, pnnitricFixture, pnsulfuricFixture, pnstoreFixture, pnpowderFixture } from '../../table/kits/pot-nonmetals.js';
import { NEW_OXIDES, eatsLike, MADE2, CL_PER_CLO3, ACID_OX, HALIDES, N_CU, N_NO, N_NO2, POWDER, oxygenEach } from '../../engine/reactdata-nonmetals.js';
import { choiceShape, typedCheck, choiceCheck, CHOICE_BOUNDS, CHOICE_AT, TYPED_BOUNDS, TYPED_AT } from '../bench-shapes.js';

const SPEAKER = 'Vess';

export const meta = { stageCount: 8 };

export const VOCABULARY = [{ term: /\bdisproportionat(?:ion|es?)\b/i, introducedAt: 3 }];

export const BUILDS_ON = ['unit07/q15-metals', 'unit07/q8-kinds'];

export const ROOM = 'foundry';

export function toolNoteFor() { return null; }

const widget = { type: 'table', label: 'The bench' };
const typedTable = fixture => potTable({ fixtures: [fixture], bounds: TYPED_BOUNDS }, { recorder: { at: { x: 123.4, y: 69.6 }, size: { w: 5, h: 3.4 } } });
const choiceTable = (shape, fixture) => potTable({ pieces: shape.pieces, zones: shape.zones, fixtures: [fixture], bounds: { w: CHOICE_BOUNDS.w, h: CHOICE_BOUNDS.h } }, { recorder: CHOICE_BOUNDS.recorder });
const trayOf = (state, id) => { const z = String(Object.values(state.table.pieces).find(p => p.id === id)?.zone); return z.startsWith('tray:') ? z.slice(5) : null; };
const trayAt = (id, label, y, h) => ({ id, label, at: { x: 143, y }, size: { w: 36, h }, cell: 34, cellH: 9.4 });

const halogen = choiceShape(stmt, [['I', 'Iodine only'], ['Cl', 'Chlorine only'], ['both', 'Chlorine and iodine'], ['none', 'Neither one']]);
const acid = choiceShape(stmt, [['H3PO2', '$\\ce{H3PO2}$'], ['H3PO3', '$\\ce{H3PO3}$'], ['H3PO4', '$\\ce{H3PO4}$'], ['PH3', '$\\ce{PH3}$']]);
const iodide = choiceShape(stmt, [['hi', '$\\ce{HI}$ and nothing else'], ['so2', '$\\ce{I2}$ and $\\ce{SO2}$ only'], ['h2s', '$\\ce{I2}$ and $\\ce{H2S}$'], ['none', 'Nothing reacts']]);
const shelf = choiceShape(stmt, [['vin', 'Vinegar, $\\ce{CH3COOH}$'], ['soda', 'Washing soda, $\\ce{Na2CO3}$'], ['glass', 'Glass cleaner, $\\ce{NH3}$'], ['scale', 'Lime remover, $\\ce{HCl}$']]);
const powder = choiceShape(stmt, [['S', 'Sulfur'], ['P', 'Phosphorus'], ['I', 'Iodine'], ['Cu', 'Copper']]);
const SORT1 = Object.fromEntries(NEW_OXIDES.map(o => [o.id, eatsLike(o)]));

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    id: 's1-oxides',
    title: 'Oxides Across a Period',
    briefing: {
      speaker: SPEAKER,
      body: 'A metal oxide in water tends to make a base, and a nonmetal oxide an acid. Somewhere between the two, an oxide can react with both.'
    },
    prompt: 'What dissolves each of the three new oxides: acid, base or either one?',
    widget,
    table: potTable({
      pieces: NEW_OXIDES.map((o, i) => stmt(o.id, `$\\ce{${o.f}}$`, { x: 30 + i * 40, y: 78 })),
      fixtures: [pnoxideFixture('rack', { x: 62, y: 35 })],
      zones: { slots: [], trays: [trayAt('acid', 'Acid dissolves it', 12, 13), trayAt('both', 'Either dissolves it', 34, 13), trayAt('base', 'Base dissolves it', 56, 13)] },
      bounds: { w: 164, h: 88 }
    }, { recorder: { at: { x: 4, y: 85.5 }, size: { w: 5, h: 3.4 } } }),
    hints: [
      'Read across the rack from sodium to sulfur and watch the color change.',
      'Compare where each new element sits in the periodic table with the five in the rack.',
      'Elements in one group usually make oxides that behave alike.'
    ],
    check(state) {
      const got = Object.fromEntries(Object.keys(SORT1).map(id => [id, trayOf(state, id)]));
      if (Object.values(got).some(g => !g)) return { ok: false, notYet: true, msg: 'Place all three oxides.' };
      const wrong = Object.keys(SORT1).find(id => got[id] !== SORT1[id]);
      return wrong ? { ok: false, msg: { Ga: 'Gallium sits just below aluminum. What dissolved aluminum oxide?', Se: 'Selenium sits just below sulfur. What dissolved sulfur trioxide?', Sr: 'Strontium is in magnesium\'s group. What dissolved magnesium oxide?' }[wrong] } : { ok: true };
    },
    reward: {
      log: 'Across period 3: $\\ce{Na2O}$ and $\\ce{MgO}$ basic, $\\ce{Al2O3}$ both, $\\ce{P4O10}$ and $\\ce{SO3}$ acidic.',
      title: 'Base to Acid',
      body: 'Each new oxide did as the one above it in its group does. Metals on the left make basic oxides, nonmetals on the right make acidic ones, and aluminum and gallium stand between.'
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    id: 's2-halogens',
    title: 'One Halogen for Another',
    choice: halogen.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'A halogen molecule takes electrons and becomes two halide ions. If it draws them more strongly than the halogen already holding them, the two change places.'
    },
    prompt: 'Which halogen does bromine set free from water that holds both $\\ce{Cl-}$ and $\\ce{I-}$?',
    widget,
    table: choiceTable(halogen, pnhalogenFixture('beaker', CHOICE_AT)),
    hints: [
      'Add chlorine and then iodine to each of the three ions, and note when something happens.',
      'Compare the order that gives you with the order of the three halogens in their group.',
      'Place bromine in that order, then ask which of the two ions sits below it.'
    ],
    check: choiceCheck(MADE2[0], {
      Cl: 'Chlorine set bromine free from $\\ce{Br-}$. Could bromine then do the same to chlorine?',
      both: 'One of the two would have to draw electrons less strongly than bromine, and the other more. Check chlorine.',
      none: 'Iodine could do nothing to $\\ce{Br-}$. What does that say about bromine and $\\ce{I-}$?'
    }, 'Choose what is set free.'),
    reward: {
      log: 'Electrons drawn most strongly: $\\ce{Cl2}$, then $\\ce{Br2}$, then $\\ce{I2}$.',
      title: 'Iodine Only',
      body: 'Bromine sits between the other two. It takes electrons from iodide below it, and cannot take them from chloride above it.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    id: 's3-chlorate',
    title: 'Chlorine Against Itself',
    briefing: {
      speaker: SPEAKER,
      body: 'In disproportionation, atoms of one element go both up and down in oxidation number. The electrons that some atoms lose are the ones that the others gain.',
      worked: {
        find: 'the $\\ce{Br-}$ formed for each $\\ce{BrO-}$ when bromine meets cold base',
        steps: [
          { tex: '\\ce{Br2}\\,(0) \\longrightarrow \\ce{BrO-}\\,(\\hl{+1})', say: 'One atom goes up by one, so it loses one electron.' },
          { tex: '\\ce{Br2}\\,(0) \\longrightarrow \\ce{Br-}\\,(\\hl{-1})', say: 'One atom goes down by one, so it gains one electron.' },
          { tex: '\\frac{\\ce{Br-}}{\\ce{BrO-}} = \\frac{1}{1} = \\hl{1}', say: 'One lost for one gained, so they form in equal numbers.' }
        ]
      }
    },
    prompt: 'In hot base, how many chloride ions form for each chlorate ion?',
    entry: { id: 'r', label: 'Chloride ions for each chlorate ion', unit: '' },
    widget,
    table: typedTable(pnbleachFixture('flask', TYPED_AT)),
    hints: [
      'Set hot base and read the oxidation number of chlorine in each product.',
      'Compare how far up one chlorine atom goes with how far down another goes.',
      'The electrons lost by one atom have to be taken up by as many others as it needs.'
    ],
    check: typedCheck('r', CL_PER_CLO3, {
      ask: 'Type the number of chloride ions.', abs: 0.01,
      misses: [
        [1, 'That is what cold base gives. In hot base the other product has a higher oxidation number.'],
        [3, 'That is the number of oxygen atoms in $\\ce{ClO3-}$. Count the electrons instead.'],
        [6, 'Six chlorine atoms take part in all. One of them became the chlorate.'],
        [0.2, 'Turn that over: the question asks for chloride for each chlorate.']
      ],
      other: 'Count the electrons one chlorine atom loses on the way to $+5$, then the atoms needed to gain them.'
    }),
    reward: {
      log: '$\\ce{3 Cl2 + 6 OH- -> 5 Cl- + ClO3- + 3 H2O}$ in hot base.',
      title: 'Five Down for One Up',
      body: 'In this disproportionation, one chlorine atom lost five electrons to reach $+5$, and five others gained one each. Cold base stops at $+1$, which is why bleach is made cold.',
      math: {
        find: 'the $\\ce{Cl-}$ formed for each $\\ce{ClO3-}$',
        steps: [
          { tex: '\\ce{Cl2}\\,(0) \\longrightarrow \\ce{ClO3-}\\,(\\hl{+5})', say: 'One atom loses five electrons.' },
          { tex: '\\ce{Cl2}\\,(0) \\longrightarrow \\ce{Cl-}\\,(\\hl{-1})', say: 'Each of the others gains one.' },
          { tex: '\\frac{\\ce{Cl-}}{\\ce{ClO3-}} = \\frac{5}{1} = \\hl{5}', say: 'Five atoms are needed to take up the five electrons.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    id: 's4-halides',
    title: 'Chlorides That Fume',
    choice: acid.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Nonmetal chlorides do not dissolve in water, they react with it. Water\'s oxygen takes each chlorine\'s place and the chlorine leaves as $\\ce{HCl}$, with no electrons changing hands overall.'
    },
    prompt: 'Which acid does $\\ce{PCl5}$ make with plenty of water, besides $\\ce{HCl}$?',
    widget,
    table: choiceTable(acid, pnhalideFixture('flask', CHOICE_AT)),
    hints: [
      'Read the oxidation number before and after for each of the two halides that were tried.',
      'Compare those two numbers with each other in both reactions.',
      'Find the oxidation number of phosphorus in $\\ce{PCl5}$, then look for an acid in which it is the same.'
    ],
    check: choiceCheck('H3PO4', {
      H3PO3: 'That came from $\\ce{PCl3}$. What is phosphorus\'s oxidation number in $\\ce{PCl5}$?',
      H3PO2: 'Phosphorus is $+1$ there. What was it in $\\ce{PCl5}$?',
      PH3: 'Phosphorus is $-3$ there. Did either of the reactions you tried change an oxidation number?'
    }, 'Choose a product.'),
    reward: {
      log: '$\\ce{PCl5 + 4 H2O -> H3PO4 + 5 HCl}$: phosphorus stays at $+5$.',
      title: 'The Number That Stays',
      body: 'Phosphorus is $+5$ in $\\ce{PCl5}$ and $+5$ in $\\ce{H3PO4}$. Water swapped every partner and left the oxidation number as it was, as it did with $\\ce{PCl3}$ and $\\ce{SOCl2}$.'
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    id: 's5-nitric',
    title: 'Copper in Nitric Acid',
    briefing: {
      speaker: SPEAKER,
      body: 'Hydrogen ions cannot take electrons from copper, but nitrate ions in acid can. How far the nitrogen comes down depends on how concentrated the acid is.',
      worked: {
        find: 'the $\\ce{NO2}$ from $0.0500$ mol of silver in concentrated nitric acid',
        steps: [
          { tex: 'n(e^-) = \\hl{0.0500} \\times \\hl{1} = 0.0500\\text{ mol}', say: 'Each silver atom goes from $0$ to $+1$.' },
          { tex: '\\ce{NO3-}\\,(+5) \\longrightarrow \\ce{NO2}\\,(\\hl{+4})', say: 'Each nitrogen takes one electron.' },
          { tex: 'n(\\ce{NO2}) = \\frac{0.0500}{\\hl{1}} = \\hl{0.0500\\text{ mol}}', say: 'Divide the electrons by what each nitrogen takes.' }
        ]
      }
    },
    prompt: 'How many moles of $\\ce{NO}$ does the copper give in dilute nitric acid?',
    entry: { id: 'n', label: 'NO', unit: 'mol' },
    widget,
    table: typedTable(pnnitricFixture('flask', TYPED_AT)),
    hints: [
      'Set each acid in turn, and read the gas that the concentrated one gave.',
      'Compare the oxidation number of nitrogen in $\\ce{NO2}$ with that in $\\ce{NO}$.',
      'The copper gives up the same electrons both times, so a nitrogen that takes more of them leaves fewer molecules.'
    ],
    check: typedCheck('n', N_NO, {
      ask: 'Type the moles of $\\ce{NO}$.', tol: 0.02,
      misses: [
        [N_NO2, 'That is the $\\ce{NO2}$ from concentrated acid. Nitrogen comes down farther on the way to $\\ce{NO}$.'],
        [N_CU, 'Copper loses two electrons an atom. How many does nitrogen take on the way to $\\ce{NO}$?'],
        [N_CU * 1.5, 'Turn that over: three copper atoms give enough electrons for two $\\ce{NO}$.'],
        [(N_CU * 2) / 5, 'Nitrogen goes from $+5$ to $+2$ here, not all the way to $0$.']
      ],
      other: 'Find the electrons that the copper loses, then how many each nitrogen takes.'
    }),
    reward: {
      log: '$\\ce{3 Cu + 8 H+ + 2 NO3- -> 3 Cu^2+ + 2 NO + 4 H2O}$.',
      title: 'Fewer Molecules, More Electrons Each',
      body: 'Copper gave up 0.0600 mol of electrons both times. Each nitrogen took one in concentrated acid and three in dilute acid, so a third as much gas came off.',
      math: {
        find: 'the $\\ce{NO}$ from $0.0300$ mol of copper in dilute nitric acid',
        steps: [
          { tex: 'n(e^-) = \\hl{0.0300} \\times \\hl{2} = 0.0600\\text{ mol}', say: 'Each copper atom goes from $0$ to $+2$.' },
          { tex: '\\ce{NO3-}\\,(+5) \\longrightarrow \\ce{NO}\\,(\\hl{+2})', say: 'Each nitrogen takes three electrons.' },
          { tex: 'n(\\ce{NO}) = \\frac{0.0600}{\\hl{3}} = \\hl{0.0200\\text{ mol}}', say: 'Divide the electrons by what each nitrogen takes.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    id: 's6-sulfuric',
    title: 'An Acid That Takes Electrons',
    choice: iodide.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Concentrated sulfuric acid gives hydrogen ions to a halide, and it can also take electrons. Whether it does depends on how tightly the halide ion holds them.'
    },
    prompt: 'What comes off when the acid meets sodium iodide?',
    widget,
    table: choiceTable(iodide, pnsulfuricFixture('flask', CHOICE_AT)),
    hints: [
      'Look at both salts, and read what happened to the sulfur each time.',
      'Compare how readily chloride and bromide gave up electrons, and place iodide after them.',
      'An ion that gives up electrons more readily still can bring sulfur down farther than bromide did.'
    ],
    check: choiceCheck('h2s', {
      hi: 'Bromide already gave up electrons to this acid. Does iodide hold its own more tightly?',
      so2: 'That is as far as bromide took the sulfur. Would iodide stop at the same place?',
      none: 'Both of the other salts reacted. What would make iodide different?'
    }, 'Choose what comes off.'),
    reward: {
      log: 'With $\\ce{H2SO4}$: $\\ce{Cl-}$ takes sulfur nowhere, $\\ce{Br-}$ to $+4$, $\\ce{I-}$ down to $-2$.',
      title: 'Iodide Goes Farthest',
      body: 'Iodide is the largest of the three and gives up electrons most readily, enough to bring sulfur from $+6$ down to $-2$. That is why $\\ce{HI}$ is never made this way.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    id: 's7-never',
    title: 'Never on the Same Shelf',
    choice: shelf.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'Most accidents with household chemicals are two safe bottles and one spill. Bleach holds $\\ce{ClO-}$ and $\\ce{Cl-}$ together, and only the base in it keeps them apart.'
    },
    prompt: 'Which of these four is safe to keep beside bleach?',
    widget,
    table: choiceTable(shelf, pnstoreFixture('shelf', CHOICE_AT)),
    hints: [
      'Look at both spills, and read what each one gave the bleach.',
      'Compare the formula on each of the four labels with those two.',
      'Ask of each one whether it would bring hydrogen ions, ammonia or neither.'
    ],
    check: choiceCheck('soda', {
      vin: 'Vinegar is an acid. What did an acid do to bleach?',
      glass: 'Read its formula. What did that do to bleach?',
      scale: 'That is hydrochloric acid, which brings both $\\ce{H+}$ and more $\\ce{Cl-}$.'
    }, 'Choose one.'),
    reward: {
      log: 'Bleach with acid: $\\ce{Cl2}$. Bleach with ammonia: $\\ce{NH2Cl}$.',
      title: 'Washing Soda',
      body: 'Carbonate is a base, so it brings no hydrogen ions and leaves the chlorine where it is. An acid of any kind or anything with ammonia in it must be kept well away.'
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    id: 's8-powder',
    title: 'A Red Powder',
    choice: powder.choice,
    briefing: {
      speaker: SPEAKER,
      body: 'One element on the shelf has lost its label. Its color, its oxide and two masses are all there is to go on.'
    },
    prompt: 'Which element is the powder?',
    widget,
    table: choiceTable(powder, pnpowderFixture('powder', CHOICE_AT)),
    hints: [
      'Run all four tests, and decide first whether the oxide belongs to a metal or a nonmetal.',
      'Compare the oxygen atoms gained with the atoms of each element that the powder could be.',
      'The right element gives a simple formula from the two masses, and its oxide has to be a solid.'
    ],
    check: choiceCheck('P', {
      S: 'Sulfur is yellow and burns to a gas with no color. Did this one leave a solid?',
      I: 'Iodine is a dark violet solid that gives a violet gas. Does that fit the first two tests?',
      Cu: 'Copper is a metal. What would its oxide do in water, and would the powder carry current?'
    }, 'Choose an element.'),
    reward: {
      log: '$0.310$ g of $\\ce{P}$ takes up $0.400$ g of $\\ce{O}$: $2$ to $5$, in $\\ce{P4O10}$.',
      title: 'Red Phosphorus',
      body: 'An acidic oxide means a nonmetal, and the masses give two atoms of phosphorus for every five of oxygen. That is $\\ce{P4O10}$, the white smoke.',
      math: {
        find: 'the formula of the oxide, if the powder is phosphorus',
        steps: [
          { tex: 'n(\\ce{P}) = \\frac{\\hl{0.310}\\text{ g}}{\\hl{30.97}\\text{ g/mol}} = 0.0100\\text{ mol}', say: 'Count the phosphorus atoms.' },
          { tex: 'n(\\ce{O}) = \\frac{\\hl{0.710} - \\hl{0.310}}{\\hl{16.00}} = 0.0250\\text{ mol}', say: 'The mass gained is all oxygen.' },
          { tex: '0.0100 : 0.0250 = \\hl{2 : 5}', say: 'Two to five is $\\ce{P2O5}$, whose molecules are $\\ce{P4O10}$.' }
        ]
      }
    }
  }
];

export const DEBRIEF = {
  title: 'Nonmetals Sorted Out',
  body: 'Place in the periodic table told which oxides are acids and which halogen wins the electrons. Counting those electrons gave every ratio here, and told which bottles must never stand together.'
};

/* ------------------------------------------------------------------ scripts of the player's own actions */

const put = (piece, to = 'slot:ans') => ({ place: { piece, to } });
const dial = (fixture, name, value) => ({ setDial: { fixture, dial: name, value } });
const typed = (entry, value) => ({ type: { entry, value } });
const sorted = want => Object.entries(want).map(([id, tray]) => put(id, `tray:${tray}`));

export const SOLUTIONS = [
  sorted(SORT1),
  [dial('beaker', 'add', 1), dial('beaker', 'ion', 2), put('I')],
  [dial('flask', 'temp', 2), typed('r', '5')],
  [put('H3PO4')],
  [dial('flask', 'acid', 3), typed('n', '0.0200')],
  [dial('flask', 'salt', 2), put('h2s')],
  [dial('shelf', 'with', 2), put('soda')],
  [dial('powder', 'test', 3), put('P')]
];

export const MISSES = [
  sorted({ ...SORT1, Ga: 'acid' }),
  [put('both')],
  [typed('r', '1')],
  [put('H3PO3')],
  [typed('n', '0.0600')],
  [put('so2')],
  [put('vin')],
  [put('S')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) { return stateFromScript(STAGES[i], overrides); }

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, { STAGES, DEBRIEF, blankState, toolNoteFor, onLoad() {} });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export const CHECKS = { SORT1, MADE2, CL_PER_CLO3, ACID_OX, PCL5: HALIDES[2], N_NO, N_NO2, POWDER, OXYGEN: Object.fromEntries(['P', 'S', 'I', 'Cu'].map(id => [id, oxygenEach(id)])) };
