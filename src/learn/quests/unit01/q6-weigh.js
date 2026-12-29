/**
 * q6-weigh.js — Tallow, bench six: COUNTING BY WEIGHT.
 *
 * Nine stages:
 *   1  Predicting Formula Mass (typed — worked NH3)
 *   2  Confirming on the Scale
 *   3  The Same Number of Atoms (balance with atom counters on both pans)
 *   4  Moles in a Sample (typed — worked O)
 *   5  Mass From Moles (typed — worked H2O)
 *   6  Which Sample Holds the Most
 *   7  Where the Mass Sits (typed — worked case)
 *   8  The Formula From the Masses (typed — worked case)
 *   9  The Whole Molecule (typed — worked HO -> H2O2)
 */

import { createRunner, stateFromScript, entryNumber } from '../../engine/stagerunner.js';
import { piecesIn, formulaOf, scratchCorner, TABLE_BOUNDS, PARKED_RECORDER } from '../../table/kits/atoms.js';
import {
  massTable, balanceTable, crate, pourSteps, speciesMass, scaleRead, panLoad
} from '../../table/kits/mass.js';

export const meta = { stageCount: 9 };

export const VOCABULARY = [
  { term: /\bformula mass\b/i, introducedAt: 1 },
  { term: /\bmoles?\b/i, introducedAt: 3 },
  { term: /\bmolar mass\b/i, introducedAt: 4 },
  { term: /\bpercent by mass\b/i, introducedAt: 7 },
  { term: /\bempirical formula\b/i, introducedAt: 8 },
  { term: /\bmolecular formula\b/i, introducedAt: 9 }
];

const SPEAKER = 'Vess';

export const CARD_MASS = {
  'hydrogen': 1.0,
  'carbon': 12.0,
  'oxygen': 16.0,
  'sodium': 23.0,
  'chlorine': 35.5
};

export function toolNoteFor() { return null; }

export function molesOf(species, grams) {
  return grams / speciesMass(species);
}

const fit = (w, h) => ({ bounds: { w, h }, recorder: { at: { x: w - 0.5, y: h - 0.5 }, size: { w: 1, h: 1 } } });

export const STAGES = [
  /* ---------------------------------------------------------------- 1 */
  {
    title: 'Predicting Formula Mass',
    initActions: [['c', 'h1'], ['c', 'h2'], ['c', 'h3'], ['c', 'h4']].map(j => ({ join: j })),
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'From Atomic Mass to Molecules',
          body: 'You just saw how average atomic mass in $\\text{u}$ is found for one atom. A molecule\'s mass is the sum of the atomic masses of every atom in its formula.'
        },
        {
          title: 'Adding Up a Formula',
          body: 'Remember that a subscript counts how many atoms of that element appear in one molecule. Follow the worked ammonia ($\\ce{NH3}$) example below, then find methane\'s mass.'
        }
      ],
      body: 'The mass of one atom is measured in atomic mass units ($\\text{u}$). Add the atomic masses of every atom in a formula to get its formula mass.',
      worked: {
        find: 'the formula mass of ammonia, $\\ce{NH3}$',
        steps: [
          { tex: '\\text{formula mass} = (1 \\times \\text{N}) + (3 \\times \\text{H})', say: 'The formula $\\ce{NH3}$ has 1 nitrogen atom and 3 hydrogen atoms.' },
          { tex: '\\text{formula mass} = (1 \\times \\hl{14.0}) + (3 \\times \\hl{1.0})', say: 'Substitute nitrogen\'s mass (14.0 u) and hydrogen\'s mass (1.0 u).' },
          { tex: '\\text{formula mass} = \\hl{14.0} + \\hl{3.0} = \\hl{17.0\\text{ u}}', say: 'Multiply first, then add to get the mass of one molecule.' }
        ]
      }
    },
    prompt: 'What is the mass in u of one molecule of methane ($\\ce{CH4}$)?',
    entry: { id: 'ans', label: 'Mass of $\\ce{CH4}$', unit: 'u' },
    widget: { type: 'table', label: 'The bench' },
    table: massTable({
      ...fit(84, 46),
      pieces: [
        { id: 'c', kind: 'atom', label: 'C', at: { x: 21, y: 23 }, props: { el: 'C' } },
        { id: 'h1', kind: 'atom', label: 'H', at: { x: 21, y: 11.5 }, props: { el: 'H' } },
        { id: 'h2', kind: 'atom', label: 'H', at: { x: 21, y: 34.5 }, props: { el: 'H' } },
        { id: 'h3', kind: 'atom', label: 'H', at: { x: 9.5, y: 23 }, props: { el: 'H' } },
        { id: 'h4', kind: 'atom', label: 'H', at: { x: 32.5, y: 23 }, props: { el: 'H' } }
      ],
      fixtures: [
        { id: 'plate', kind: 'plate', label: 'Atomic masses', at: { x: 61, y: 23 }, size: { w: 42, h: 28 }, noRun: true, props: { lines: ['carbon (C) 12.0 u', 'hydrogen (H) 1.0 u'] } }
      ]
    }),
    hints: [
      'Use the formula $\\ce{CH4}$ and the "Atomic masses" plate.',
      'Count each kind of atom the formula gives.',
      'Follow the worked ammonia example: multiply each atom\'s mass by its count and add them.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ans');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number.' };
      if (Math.abs(v - 16) < 0.1) return { ok: true };
      if (Math.abs(v - 13) < 0.1) return { ok: false, msg: 'Methane has four hydrogen atoms, not one.' };
      return { ok: false, msg: 'Add the mass of one carbon and four hydrogens.' };
    },
    reward: {
      log: 'Predicted methane formula mass: 16.0 u.',
      title: 'Formula Mass',
      body: 'One carbon and four hydrogens add up to 16.0 u. The sum of the atomic masses in a formula is the formula mass.',
      math: {
        find: 'the formula mass of methane, $\\ce{CH4}$',
        steps: [
          { tex: '\\text{formula mass} = (1 \\times \\text{C}) + (4 \\times \\text{H})', say: 'Methane holds 1 carbon atom and 4 hydrogen atoms.' },
          { tex: '\\text{formula mass} = (1 \\times \\hl{12.0}) + (4 \\times \\hl{1.0})', say: 'Substitute carbon (12.0 u) and hydrogen (1.0 u) from the plate.' },
          { tex: '\\text{formula mass} = \\hl{12.0} + \\hl{4.0} = \\hl{16.0\\text{ u}}', say: 'Multiply, then add all five atoms.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 2 */
  {
    title: 'Confirming on the Scale',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Testing Your Calculation',
          body: 'You predicted that one molecule of methane ($\\ce{CH4}$) has a mass of 16.0 u. Build it from the loose atoms and place it on the scale pan to confirm.'
        }
      ],
      body: 'Build one molecule of methane ($\\ce{CH4}$) and place it on the scale pan to confirm your 16.0 u prediction.'
    },
    prompt: 'Build one molecule of methane ($\\ce{CH4}$) and place it on the scale pan to confirm its mass.',
    widget: { type: 'table', label: 'The bench' },
    table: massTable({
      ...fit(108, 64),
      pieces: [
        { id: 'c', kind: 'atom', label: 'C', at: { x: 10, y: 10 }, props: { el: 'C' } },
        ...[22, 34, 46, 58].map((x, i) => ({ id: `h${i + 1}`, kind: 'atom', label: 'H', at: { x, y: 10 }, props: { el: 'H' } })),
        ...scratchCorner().pieces
      ],
      zones: {
        containers: [{ id: 'pan', label: 'Pan', at: { x: 85, y: 49 }, size: { w: 42, h: 26 }, cell: 13 }],
        trays: [scratchCorner().tray]
      },
      fixtures: [
        { id: 'scale', kind: 'scale', label: 'Scale', at: { x: 85, y: 17 }, size: { w: 42, h: 28 }, noRun: true, props: { pan: 'container:pan', unit: 'u' } },
        { id: 'plate', kind: 'plate', label: 'Listed', at: { x: 38, y: 32 }, size: { w: 44, h: 20 }, noRun: true, props: { lines: ['hydrogen 1.0 u', 'carbon 12.0 u'] } }
      ]
    }),
    hints: [
      'Use the atoms, their joins and the scale\'s pan.',
      'Read the mass on the scale to check your prediction.',
      'Build methane on the pan and read the mass on the scale.'
    ],
    check(state) {
      const t = state.table;
      const atoms = piecesIn(t, 'container:pan', 'atom');
      if (!atoms.length) return { ok: false, notYet: true, msg: 'The pan is empty. Build the molecule and drag it onto the pan.' };
      const ids = atoms.map(a => a.id);
      const together = ids.every(id => t.pieces[id].joinedTo.length > 0);
      if (!together) return { ok: false, msg: 'The atoms on the pan are not joined into one molecule.' };
      const formula = formulaOf(ids, t);
      if (formula !== 'CH₄') return { ok: false, msg: 'The molecule on the pan holds a different count of atoms than methane does.' };
      return { ok: true };
    },
    reward: {
      log: 'Methane on the scale: confirmed 16.0 u.',
      model: { type: 'molecule', name: 'methane', caption: '$\\ce{CH4}$: one carbon atom (dark) and four hydrogen atoms (pale).' },
      title: 'Mass Confirmed',
      body: 'The scale reads 16.0 u, the sum of the five atomic masses.'
    }
  },

  /* ---------------------------------------------------------------- 3 */
  {
    title: 'The Same Number of Atoms',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Counting Huge Numbers of Atoms',
          see: 'mole-batch',
          body: 'Real samples hold far too many atoms to count one by one, so chemists count them in a fixed batch called a mole ($\\text{mol}$). One mole is $6.02 \\times 10^{23}$ particles, which is 602 followed by 21 zeros.'
        },
        {
          title: 'Why That Number?',
          body: 'That exact number was chosen so that one mole of carbon-12 atoms has a mass of 12.0 grams. The left pan holds 12.0 g of carbon, which is one mole.'
        },
        {
          title: 'Reading the Pans',
          body: 'Each pan has a live atom counter, and each block above a pan is one quarter of a mole. Match the atom counters, not the balance beam, because oxygen atoms are heavier than carbon atoms.'
        }
      ],
      body: 'Chemists count atoms in moles, where one mole is $6.02 \\times 10^{23}$ particles. That number was chosen so one mole of carbon-12 has a mass of 12.0 g.'
    },
    prompt: 'Add oxygen to the right pan until it holds as many atoms as the 12 g of carbon.',
    widget: { type: 'table', label: 'The bench' },
    table: balanceTable({
      unit: 'g',
      bounds: { w: 126, h: 70 },
      balanceAt: { x: 63, y: 20 },
      balanceW: 118,
      balanceH: 34,
      pansY: 54,
      panSize: { w: 34, h: 26 },
      drumW: 36,
      counters: { L: { label: 'ATOMS' }, R: { label: 'ATOMS' } },
      refCrate: crate('c', 'CARBON', { x: 0, y: 0 }, { species: 'carbon', grams: 12, note: '12.0 g' }),
      drum: { label: 'Oxygen', what: 'oxygen', amount: 32 },
      steps: { oxygen: 4 },
      capacity: 32
    }),
    hints: [
      'Use the oxygen sample cylinder and the right pan.',
      'Watch the atom counter on the right pan as you add oxygen.',
      'Stop adding oxygen when both counters show the same number of atoms.'
    ],
    check(state) {
      const grams = state.table.zones.containers['pan-r'].contents.oxygen || 0;
      if (grams === 0) return { ok: false, notYet: true, msg: 'Add oxygen from the sample cylinder onto the right pan.' };
      if (grams < 16) return { ok: false, msg: 'The right counter holds fewer atoms than the 12 g of carbon on the left.' };
      if (grams > 16) return { ok: false, msg: 'The right counter holds more atoms than the 12 g of carbon on the left.' };
      return { ok: true };
    },
    reward: {
      log: '12 g of carbon and 16 g of oxygen each hold $6.02 \\times 10^{23}$ atoms.',
      title: 'The Mole',
      body: '12 g of carbon and 16 g of oxygen each hold $6.02 \\times 10^{23}$ atoms: one mole of each. An oxygen atom has more mass than a carbon atom, so a mole of oxygen has a greater mass.'
    }
  },

  /* ---------------------------------------------------------------- 4 */
  {
    title: 'Moles in a Sample',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Why Grams Match Atomic Mass Units',
          see: 'moles-scoops',
          body: 'An oxygen atom is $\\frac{16}{12}$ as heavy as a carbon atom, so one mole of oxygen has $\\frac{16}{12}$ the mass of one mole of carbon: 16.0 g instead of 12.0 g. That means the mass of one mole in grams matches the atomic or formula mass in u.'
        },
        {
          title: 'Molar Mass and Counting Moles',
          body: 'The mass of one mole in grams is the molar mass ($\\text{g/mol}$). Dividing a sample\'s mass by its molar mass counts how many moles fit inside, as in the worked oxygen example below.'
        }
      ],
      body: 'The mass of one mole in grams is the molar mass, and it matches the atomic mass in u. The number of moles is the mass divided by the molar mass.',
      worked: {
        find: 'how many moles are in 48 g of oxygen atoms',
        key: [['n', 'moles'], ['m', 'mass, in g'], ['M', 'molar mass, in g/mol']],
        steps: [
          { tex: 'n = \\frac{m}{M}', say: 'The number of moles is how many one-mole portions fit in the mass, so divide the mass by the mass of one mole.' },
          { tex: 'n = \\frac{\\hl{48\\text{ g}}}{\\hl{16\\text{ g/mol}}}', say: 'Oxygen\'s atomic mass is 16 u, so one mole of oxygen has a mass of 16 g.' },
          { tex: 'n = \\hl{3\\text{ mol}}', say: 'Divide: 48 g holds three 16 g portions. The grams cancel, leaving moles.' }
        ]
      }
    },
    prompt: 'How many moles of water are in the 72-gram sample?',
    entry: { id: 'ans', label: 'Moles of $\\ce{H2O}$', unit: 'mol' },
    widget: { type: 'table', label: 'The bench' },
    table: massTable({
      ...fit(84, 46),
      pieces: [
        { ...crate('w', 'WATER SAMPLE', { x: 15, y: 23 }, { species: 'water', grams: 72, sealed: true, note: '72.0 g' }) }
      ],
      fixtures: [
        { id: 'plate', kind: 'plate', label: 'Water ($\\ce{H2O}$)', at: { x: 56, y: 23 }, size: { w: 50, h: 30 }, noRun: true, props: { lines: ['molar mass of $\\ce{H2O} = 18.0\\text{ g/mol}$', 'sample mass $= 72.0\\text{ g}$'] } }
      ]
    }),
    hints: [
      'Read the sample mass and water\'s molar mass on the plate.',
      'Each mole of water has a mass of 18.0 g.',
      'Follow the worked example in the briefing: divide the sample\'s mass by the molar mass.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ans');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type the number of moles.' };
      if (Math.abs(v - 4) < 0.01) return { ok: true };
      if (Math.abs(v - 72) < 0.01) return { ok: false, msg: '72 is the mass of the sample in grams, not the number of moles.' };
      if (Math.abs(v - 18) < 0.01) return { ok: false, msg: '18 g is the mass of one mole of water.' };
      return { ok: false, msg: `${v} mol of water would have a mass of ${(v * 18).toFixed(1)} g, not 72.0 g.` };
    },
    reward: {
      log: '72 g of water contains 4 moles.',
      title: 'Moles From Mass',
      body: '72 g of water at a molar mass of 18 g is 4 mol.',
      math: {
        find: 'the moles of water in the 72 g sample',
        key: [['n', 'moles'], ['m', 'mass, in g'], ['M', 'molar mass, in g/mol']],
        steps: [
          { tex: 'M = 2(1) + 16', say: 'One water molecule is two hydrogen atoms (1 u each) and one oxygen atom (16 u), so add them.' },
          { tex: 'M = \\hl{18\\text{ g/mol}}', say: 'So one mole of water has a mass of 18 g.' },
          { tex: 'n = \\frac{m}{M} = \\frac{\\hl{72\\text{ g}}}{\\hl{18\\text{ g/mol}}}', say: 'Divide the sample\'s mass by the mass of one mole.' },
          { tex: 'n = \\hl{4\\text{ mol}}', say: '72 g holds four 18 g portions.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 5 */
  {
    title: 'Mass From Moles',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Turning the Formula Around',
          body: 'Dividing mass by molar mass gave moles ($n = \\frac{m}{M}$). So multiplying moles by molar mass gives the sample\'s mass in grams ($m = n \\times M$).'
        },
        {
          title: 'Working From the Formula',
          body: 'Add the atomic masses in the formula first to find the molar mass of one mole. Follow the worked water example below, then solve for carbon dioxide ($\\ce{CO2}$).'
        }
      ],
      body: 'Multiply moles by molar mass ($m = n \\times M$) to find a sample\'s mass in grams. Add the atomic masses in the formula first to get the molar mass.',
      worked: {
        find: 'the mass of 0.50 mol of water, $\\ce{H2O}$',
        key: [['m', 'mass, in g'], ['n', 'moles'], ['M', 'molar mass, in g/mol']],
        steps: [
          { tex: 'M = (2 \\times 1.0) + 16.0 = \\hl{18.0\\text{ g/mol}}', say: 'One water molecule has 2 hydrogens and 1 oxygen, so one mole weighs 18.0 g.' },
          { tex: 'm = n \\times M = \\hl{0.50\\text{ mol}} \\times \\hl{18.0\\text{ g/mol}}', say: 'Multiply the number of moles by the mass of one mole.' },
          { tex: 'm = \\hl{9.0\\text{ g}}', say: 'Half of one 18.0 g mole is 9.0 g. The mol units cancel, leaving grams.' }
        ]
      }
    },
    prompt: 'What is the mass in grams of $2.5\\text{ mol}$ of carbon dioxide ($\\ce{CO2}$)?',
    entry: { id: 'ans', label: 'Mass of $\\ce{CO2}$', unit: 'g' },
    widget: { type: 'table', label: 'The bench' },
    table: massTable({
      ...fit(84, 46),
      pieces: [
        { ...crate('co2', 'CO₂ SAMPLE', { x: 15, y: 23 }, { species: 'carbon dioxide', grams: 110, sealed: true, note: '2.5 mol' }) }
      ],
      fixtures: [
        { id: 'plate', kind: 'plate', label: 'Carbon dioxide ($\\ce{CO2}$)', at: { x: 56, y: 23 }, size: { w: 50, h: 30 }, noRun: true, props: { lines: ['carbon (C) $12.0\\text{ g/mol}$', 'oxygen (O) $16.0\\text{ g/mol}$', 'amount $= 2.5\\text{ mol}$'] } }
      ]
    }),
    hints: [
      'Read the amount in moles and the atomic masses on the plate.',
      'Find the molar mass of one mole of $\\ce{CO2}$ before multiplying by the number of moles.',
      'Follow the worked water example: multiply moles by molar mass to get total grams.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ans');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type the mass in grams.' };
      if (Math.abs(v - 110) <= 0.5) return { ok: true };
      if (Math.abs(v - 70) <= 0.5) return { ok: false, msg: 'Check the formula $\\ce{CO2}$: each molecule holds two oxygen atoms, not one.' };
      if (Math.abs(v - 44) <= 0.5) return { ok: false, msg: '44 g is the mass of 1 mole of $\\ce{CO2}$, and this sample holds 2.5 moles.' };
      if (Math.abs(v - 17.6) <= 0.5) return { ok: false, msg: 'Dividing by 2.5 gives less than one mole; multiply moles by molar mass to get total grams.' };
      return { ok: false, msg: `${v} g does not equal 2.5 moles of $\\ce{CO2}$ at 44.0 g/mol.` };
    },
    reward: {
      log: '2.5 mol of carbon dioxide has a mass of 110 g.',
      title: 'Mass From Moles',
      body: 'One mole of $\\ce{CO2}$ has a mass of 44.0 g, so 2.5 moles have a mass of 110 g.',
      math: {
        find: 'the mass of 2.5 mol of carbon dioxide, $\\ce{CO2}$',
        key: [['m', 'mass, in g'], ['n', 'moles'], ['M', 'molar mass, in g/mol']],
        steps: [
          { tex: 'M = 12.0 + 2(16.0)', say: 'Each $\\ce{CO2}$ molecule holds 1 carbon and 2 oxygens.' },
          { tex: 'M = \\hl{44.0\\text{ g/mol}}', say: 'So one mole of $\\ce{CO2}$ has a mass of 44.0 g.' },
          { tex: 'm = n \\times M = \\hl{2.5\\text{ mol}} \\times \\hl{44.0\\text{ g/mol}}', say: 'Multiply moles by the mass of one mole.' },
          { tex: 'm = \\hl{110\\text{ g}}', say: 'Two and a half 44.0 g portions weigh 110 g.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 6 */
  {
    title: 'Which Sample Holds the Most',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Mass Does Not Equal Count',
          body: 'You can convert between grams and moles using molar mass. Because atoms of different elements differ in mass, a heavier sample does not always hold more atoms.'
        },
        {
          title: 'Weigh, Then Compare Moles',
          body: 'Weigh each sealed sample on the scale, then divide its mass by its molar mass from the plate. Order the three samples from fewest atoms to most atoms.'
        }
      ],
      body: 'Weigh each sample and divide its mass by its molar mass to compare how many moles of atoms it holds.'
    },
    prompt: 'Arrange the three samples on the rail from fewest atoms to most atoms.',
    widget: { type: 'table', label: 'The bench' },
    table: massTable({
      ...fit(124, 70),
      pieces: [
        crate('d1', 'CARBON', { x: 0, y: 0 }, { species: 'carbon', grams: 60, note: 'sample' }),
        crate('d2', 'OXYGEN', { x: 0, y: 0 }, { species: 'oxygen', grams: 64, note: 'sample' }),
        crate('d3', 'HYDROGEN', { x: 0, y: 0 }, { species: 'hydrogen', grams: 6, note: 'sample' })
      ],
      zones: {
        slots: [{ id: 'weigh', label: 'Scale pan', at: { x: 106, y: 54 }, size: { w: 24, h: 20 } }],
        rail: { id: 'rail', at: { x: 46, y: 54 }, size: { w: 80, h: 20 }, first: 'fewest atoms', last: 'most atoms', items: ['d1', 'd2', 'd3'], start: ['d1', 'd3', 'd2'] }
      },
      fixtures: [
        { id: 'scale', kind: 'scale', label: 'Scale', at: { x: 95, y: 20 }, size: { w: 52, h: 34 }, noRun: true, props: { pan: 'slot:weigh', unit: 'g', scoops: true } },
        { id: 'plate', kind: 'plate', label: 'Molar masses', at: { x: 34, y: 20 }, size: { w: 60, h: 30 }, noRun: true, props: { lines: ['$\\ce{H}$ $1.0\\text{ g/mol}$', '$\\ce{C}$ $12.0\\text{ g/mol}$', '$\\ce{O}$ $16.0\\text{ g/mol}$'] } }
      ]
    }),
    hints: [
      'Use the scale\'s pan and the row of slots that runs from fewest atoms to most.',
      'The sample with the greatest mass does not always hold the most atoms, so measure each sample first.',
      'Compare the moles in each sample using its mass and molar mass, with the fewest on the left.'
    ],
    check(state) {
      const t = state.table;
      const order = t.zones.rail.order;
      if (order.length < 3) return { ok: false, notYet: true, msg: 'All three samples belong on the rail. Put the sample on the scale back.' };
      const atoms = id => molesOf(t.pieces[id].props.species, t.pieces[id].props.grams);
      const want = ['d1', 'd2', 'd3'].sort((a, b) => atoms(a) - atoms(b));
      if (order.join() !== want.join()) {
        return { ok: false, msg: 'The rail is not in order of how many atoms each sample holds.' };
      }
      return { ok: true };
    },
    reward: {
      log: 'The sample with the least mass holds the most atoms.',
      title: 'Mass Is Not Count',
      body: 'The sample with the least mass holds the most atoms, because each hydrogen atom has so little mass. Atoms are compared in moles, not grams.'
    }
  },

  /* ---------------------------------------------------------------- 7 */
  {
    title: 'Where the Mass Sits',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Part of a Formula\'s Mass',
          body: 'You have added atomic masses to get formula mass and compared how many atoms a sample holds. Next, ask what fraction of a compound\'s mass comes from one element.'
        },
        {
          title: 'Percent by Mass',
          body: 'Percent by mass is one element\'s mass divided by the whole formula mass, times $100\\%$. Follow the worked methane example below, then build water and calculate oxygen\'s share.'
        }
      ],
      body: 'Percent by mass is the mass of one element divided by the formula mass.',
      worked: {
        find: 'what percent of the mass of methane, $\\ce{CH4}$, is carbon',
        steps: [
          { tex: '\\text{percent} = \\frac{\\text{mass of the element}}{\\text{mass of the whole formula}} \\times 100\\%', say: 'A percent compares a part with the whole, then scales it to 100.' },
          { tex: '\\text{percent C} = \\frac{\\hl{12.0}}{\\hl{16.0}} \\times 100\\%', say: 'One carbon is 12.0 u, and the whole $\\ce{CH4}$ is $12.0 + 4 \\times 1.0 = 16.0$ u.' },
          { tex: '\\text{percent C} = \\hl{0.75} \\times 100\\% = \\hl{75\\%}', say: 'Divide, then multiply by 100 to turn the decimal into a percent.' }
        ]
      }
    },
    prompt: 'Build water ($\\ce{H2O}$) on the scale pan, then find oxygen\'s percent by mass (to one decimal place).',
    entry: { id: 'ans', label: 'Oxygen', unit: '%' },
    widget: { type: 'table', label: 'The bench' },
    table: massTable({
      ...fit(96, 56),
      pieces: [
        { id: 'o', kind: 'atom', label: 'O', at: { x: 12, y: 11 }, props: { el: 'O' } },
        { id: 'h1', kind: 'atom', label: 'H', at: { x: 25, y: 11 }, props: { el: 'H' } },
        { id: 'h2', kind: 'atom', label: 'H', at: { x: 38, y: 11 }, props: { el: 'H' } }
      ],
      zones: {
        containers: [{ id: 'pan', label: 'Pan', at: { x: 73, y: 42 }, size: { w: 42, h: 24 }, cell: 13 }]
      },
      fixtures: [
        { id: 'scale', kind: 'scale', label: 'Scale', at: { x: 73, y: 15 }, size: { w: 42, h: 24 }, noRun: true, props: { pan: 'container:pan', unit: 'u' } },
        { id: 'plate', kind: 'plate', label: 'Listed', at: { x: 25, y: 38 }, size: { w: 42, h: 26 }, noRun: true, props: { lines: ['hydrogen 1.0 u', 'oxygen 16.0 u'] } }
      ]
    }),
    hints: [
      'Build water on the scale\'s pan and read its formula mass.',
      'Compare oxygen\'s atomic mass with the mass of the whole water molecule.',
      'Follow the worked example in the briefing to find oxygen\'s share of the total mass.'
    ],
    check(state) {
      const t = state.table;
      const atoms = piecesIn(t, 'container:pan', 'atom');
      if (!atoms.length) return { ok: false, notYet: true, msg: 'The pan is empty. Build the molecule and drag it onto the pan.' };
      const ids = atoms.map(a => a.id);
      if (!ids.every(id => t.pieces[id].joinedTo.length > 0) || formulaOf(ids, t) !== 'H₂O') return { ok: false, notYet: true, msg: 'Join the three atoms into one water molecule on the pan.' };
      const v = entryNumber(t, 'ans');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a percent.' };
      if (Math.abs(v - 88.9) <= 0.6) return { ok: true };
      if (Math.abs(v - 33.3) < 1) return { ok: false, msg: 'That is the share of the atoms. The atoms do not have the same mass.' };
      return { ok: false, msg: 'That share of 18.0 u does not match oxygen\'s 16.0 u.' };
    },
    reward: {
      log: 'Oxygen is 16 of the water molecule\'s 18.',
      title: 'Percent by Mass',
      body: 'Oxygen is 16.0 of the 18.0 u, so its percent by mass in water is 88.9%.',
      math: {
        find: 'what percent of the mass of water is oxygen',
        steps: [
          { tex: '\\text{percent O} = \\frac{\\text{mass of O}}{\\text{mass of }\\ce{H2O}} \\times 100\\%', say: 'Part over whole, scaled to 100.' },
          { tex: '\\text{percent O} = \\frac{\\hl{16.0}}{\\hl{18.0}} \\times 100\\%', say: 'One oxygen is 16.0 u, and the whole molecule is $16.0 + 2 \\times 1.0 = 18.0$ u.' },
          { tex: '\\text{percent O} = \\hl{0.889} \\times 100\\% = \\hl{88.9\\%}', say: 'Divide, then multiply by 100.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 8 */
  {
    title: 'The Formula From the Masses',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'Why Grams Come First as Moles',
          see: 'empirical-ratio',
          body: 'A chemical formula counts atoms, not grams, and carbon atoms are 12 times heavier than hydrogen atoms. So to find a formula from measured grams, convert each element\'s mass into moles first.'
        },
        {
          title: 'Empirical Formula',
          body: 'The simplest whole-number ratio of atoms in a compound is its empirical formula. Follow the worked water example (4.0 g H and 32.0 g O) below, then solve for carbon and hydrogen.'
        }
      ],
      body: 'The empirical formula is the simplest whole-number ratio of atoms in a compound, found by converting each element\'s mass to moles first.',
      worked: {
        find: 'hydrogen atoms per oxygen atom, in 4.0 g of H with 32.0 g of O',
        key: [['n', 'moles'], ['m', 'mass, in g'], ['M', 'molar mass, in g/mol']],
        steps: [
          { tex: 'n = \\frac{m}{M}', say: 'A formula counts atoms, and grams are not a count, so first turn each mass into moles.' },
          { tex: 'n_{\\ce{H}} = \\frac{\\hl{4.0}}{\\hl{1.0}} = \\hl{4.0\\text{ mol}}', say: 'Hydrogen: 4.0 g in portions of 1.0 g per mole.' },
          { tex: 'n_{\\ce{O}} = \\frac{\\hl{32.0}}{\\hl{16.0}} = \\hl{2.0\\text{ mol}}', say: 'Oxygen: 32.0 g in portions of 16.0 g per mole.' },
          { tex: '\\frac{n_{\\ce{H}}}{n_{\\ce{O}}} = \\frac{\\hl{4.0}}{\\hl{2.0}} = \\hl{2}', say: 'Divide to compare the counts: 2 hydrogen atoms for each oxygen atom.' }
        ]
      }
    },
    prompt: 'How many hydrogen atoms are there for each carbon atom in this compound?',
    entry: { id: 'ans', label: 'Hydrogen atoms per carbon atom', unit: '' },
    widget: { type: 'table', label: 'The bench' },
    table: massTable({
      ...fit(90, 48),
      pieces: [
        { ...crate('c', 'CARBON', { x: 14, y: 24 }, { species: 'carbon', grams: 24, fixed: true, note: '24.0 g in compound' }) },
        { ...crate('h', 'HYDROGEN', { x: 35, y: 24 }, { species: 'hydrogen', grams: 6, fixed: true, note: '6.0 g in compound' }) }
      ],
      fixtures: [
        { id: 'plate', kind: 'plate', label: 'Molar masses', at: { x: 67, y: 24 }, size: { w: 42, h: 30 }, noRun: true, props: { lines: ['carbon $12.0\\text{ g/mol}$', 'hydrogen $1.0\\text{ g/mol}$'] } }
      ]
    }),
    hints: [
      'Read the mass of each sample and the molar masses on the plate.',
      'Convert each element\'s mass to moles first: atoms combine in the ratio of their moles.',
      'Follow the worked example in the briefing to compare the moles of hydrogen and carbon.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ans');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number.' };
      if (Math.abs(v - 3) < 0.01) return { ok: true };
      if (Math.abs(v - 0.25) < 0.01) return { ok: false, msg: 'That is the ratio of the grams, not of the atoms, and it is upside down.' };
      if (Math.abs(v - 4) < 0.01) return { ok: false, msg: 'That is the ratio of the grams. Carbon and hydrogen atoms do not have the same mass.' };
      return { ok: false, msg: 'That ratio does not match the moles of hydrogen and carbon in the samples.' };
    },
    reward: {
      log: '2.0 mol carbon, 6.0 mol hydrogen: 3 hydrogen for each carbon.',
      title: 'Empirical Formula',
      body: '2 mol of carbon to 6 mol of hydrogen is 1 to 3, so the empirical formula is $\\ce{CH3}$.',
      math: {
        find: 'hydrogen atoms per carbon atom, from 24.0 g of C and 6.0 g of H',
        key: [['n', 'moles'], ['m', 'mass, in g'], ['M', 'molar mass, in g/mol']],
        steps: [
          { tex: 'n_{\\ce{C}} = \\frac{24.0\\text{ g}}{12.0\\text{ g/mol}} = 2.0\\text{ mol}', say: 'A formula counts atoms, so turn the carbon\'s mass into moles first.' },
          { tex: 'n_{\\ce{H}} = \\frac{\\hl{6.0\\text{ g}}}{\\hl{1.0\\text{ g/mol}}} = \\hl{6.0\\text{ mol}}', say: 'Do the same for hydrogen.' },
          { tex: '\\frac{n_{\\ce{H}}}{n_{\\ce{C}}} = \\frac{\\hl{6.0}}{\\hl{2.0}} = \\hl{3}', say: 'Divide hydrogen by carbon: 3 hydrogen atoms for each carbon, so the formula is $\\ce{CH3}$.' }
        ]
      }
    }
  },

  /* ---------------------------------------------------------------- 9 */
  {
    title: 'The Whole Molecule',
    briefing: {
      speaker: SPEAKER,
      parts: [
        {
          title: 'From Ratio to Real Molecule',
          body: 'Remember hydrogen peroxide ($\\ce{H2O2}$) from the first bench. Its simplest ratio is 1 H to 1 O ($\\ce{HO}$, mass 17.0 u), yet one real molecule has mass 34.0 u because it holds two $\\ce{HO}$ units.'
        },
        {
          title: 'Molecular Formula',
          body: 'The molecular formula tells how many of each atom sit in one real molecule. Divide the molecule\'s mass by the empirical unit\'s mass to find how many units fit inside.'
        }
      ],
      body: 'A molecule can hold the empirical formula\'s atoms more than once. Divide the molecule\'s mass by the empirical unit\'s mass to find the molecular formula.',
      worked: {
        find: 'the molecular formula of hydrogen peroxide (ratio $\\ce{HO}$, mass 34.0 u)',
        steps: [
          { tex: '\\text{unit mass of }\\ce{HO} = 1.0 + 16.0 = \\hl{17.0\\text{ u}}', say: 'First add the atomic masses inside one empirical unit.' },
          { tex: '\\text{units per molecule} = \\frac{\\hl{34.0\\text{ u}}}{\\hl{17.0\\text{ u}}} = \\hl{2}', say: 'Divide the real molecule\'s mass by one unit\'s mass.' },
          { tex: '2 \\times \\ce{HO} = \\hl{\\ce{H2O2}}', say: 'Multiply every atom count in $\\ce{HO}$ by 2 to get the molecular formula.' }
        ]
      }
    },
    prompt: 'How many carbon atoms are in one molecule of this compound?',
    entry: { id: 'ans', label: 'Carbon atoms in one molecule', unit: '' },
    widget: { type: 'table', label: 'The bench' },
    table: massTable({
      ...fit(108, 62),
      pieces: [
        ...[12, 26, 40].map((x, i) => ({ id: `c${i + 1}`, kind: 'atom', label: 'C', at: { x, y: 8 }, props: { el: 'C' } })),
        ...Array.from({ length: 9 }, (_, i) => ({ id: `h${i + 1}`, kind: 'atom', label: 'H', at: { x: 9 + (i % 5) * 12, y: i < 5 ? 20 : 32 }, props: { el: 'H' } }))
      ],
      zones: { containers: [{ id: 'pan', label: 'Pan', at: { x: 86, y: 46 }, size: { w: 40, h: 26 }, cell: 12 }] },
      fixtures: [
        { id: 'scale', kind: 'scale', label: 'Scale', at: { x: 86, y: 16 }, size: { w: 40, h: 26 }, noRun: true, props: { pan: 'container:pan', unit: 'u' } },
        { id: 'plate', kind: 'plate', label: 'Compound', at: { x: 33, y: 50 }, size: { w: 58, h: 20 }, noRun: true, props: { lines: ['3 $\\ce{H}$ for each $\\ce{C}$', 'one molecule: $30.0\\text{ u}$', '$\\ce{C} = 12.0\\text{ u}$, $\\ce{H} = 1.0\\text{ u}$'] } }
      ]
    }),
    hints: [
      'Use the atoms and the scale\'s pan to build trial molecules.',
      'Keep the 3-to-1 ratio of hydrogen to carbon as you test sizes on the pan.',
      'Follow the worked example: compare the mass of one $\\ce{CH3}$ unit with 30.0 u.'
    ],
    check(state) {
      const v = entryNumber(state.table, 'ans');
      if (!Number.isFinite(v)) return { ok: false, notYet: true, msg: 'Type a number.' };
      if (Math.abs(v - 2) < 0.01) return { ok: true };
      if (Math.abs(v - 1) < 0.01) return { ok: false, msg: 'One carbon with its three hydrogens has less mass than the molecule does.' };
      return { ok: false, msg: 'That many carbon atoms, with three hydrogens each, would not have a mass of 30.0 u.' };
    },
    reward: {
      log: '$\\ce{CH3}$ is $15.0\\text{ u}$; the molecule is $30.0\\text{ u}$: $\\ce{C2H6}$.',
      title: 'Molecular Formula',
      body: '$\\ce{CH3}$ is $15.0\\text{ u}$ and the molecule is $30.0\\text{ u}$, so the molecular formula holds two units: $\\ce{C2H6}$.',
      math: {
        find: 'the number of carbon atoms in one molecule (mass 30.0 u)',
        steps: [
          { tex: '\\text{unit mass of }\\ce{CH3} = 12.0 + 3(1.0) = \\hl{15.0\\text{ u}}', say: 'Find the mass of one empirical $\\ce{CH3}$ unit.' },
          { tex: '\\text{units per molecule} = \\frac{\\hl{30.0\\text{ u}}}{\\hl{15.0\\text{ u}}} = \\hl{2}', say: 'Divide the molecule\'s mass by one unit\'s mass.' },
          { tex: '2 \\times \\ce{CH3} = \\hl{\\ce{C2H6}} \\rightarrow \\hl{2\\text{ C atoms}}', say: 'Two units hold 2 carbon atoms and 6 hydrogen atoms.' }
        ]
      },
      last: true
    }
  }
];

export const DEBRIEF = {
  speaker: SPEAKER,
  sections: [
    {
      heading: 'What You Found',
      body: 'Nobody can count atoms directly, so chemists measure their mass instead. One mole of a substance is its formula mass in grams, and it always holds the same number of atoms or molecules, whichever the substance is made of: $6.02 \\times 10^{23}$ of them.'
    },
    {
      heading: 'Why It Is Worth It',
      body: 'If there are 72 grams of water and each mole has a mass of 18 grams, then there are 4 moles of water. The molar mass connects the mass on the balance to the particle count in the chemical formula.'
    }
  ]
};

const to = (piece, target) => ({ place: { piece, to: target } });
const joinTo = (a, b) => ({ join: [a, b] });
const typed = (id, value) => ({ type: { entry: id, value: String(value) } });

export const SOLUTIONS = [
  [typed('ans', '16')],
  [joinTo('h1', 'c'), joinTo('h2', 'c'), joinTo('h3', 'c'), joinTo('h4', 'c'), to('c', 'container:pan')],
  pourSteps('oxygen', 4, 4),
  [typed('ans', '4')],
  [typed('ans', '110')],
  [to('d2', 'slot:weigh'), to('d2', 'rail:0'), to('d1', 'slot:weigh'), to('d1', 'rail:1'), to('d3', 'slot:weigh'), to('d3', 'rail:2')],
  [joinTo('h1', 'o'), joinTo('h2', 'o'), to('o', 'container:pan'), typed('ans', '88.9')],
  [typed('ans', '3')],
  [typed('ans', '2')]
];

export const MISSES = [
  [typed('ans', '13')],
  [joinTo('h1', 'c'), joinTo('h2', 'c'), to('c', 'container:pan')],
  pourSteps('oxygen', 4, 2),
  [typed('ans', '72')],
  [typed('ans', '70')],
  [to('d3', 'slot:weigh'), to('d3', 'rail:2')],
  [joinTo('h1', 'o'), joinTo('h2', 'o'), to('o', 'container:pan'), typed('ans', '33.3')],
  [typed('ans', '4')],
  [typed('ans', '1')]
];

function blankState() { return {}; }

export function stateFor(i, overrides) {
  return stateFromScript(STAGES[i], overrides);
}

export function mount(container, ctx) {
  const runner = createRunner(container, ctx, {
    STAGES, DEBRIEF, blankState, toolNoteFor,
    onLoad() { }
  });
  runner.start();
  return { dispose: () => runner.dispose() };
}

export { scaleRead, panLoad };
