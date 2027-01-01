/**
 * Section 7, The Static. One unknown read from its four sheets in five phases, and drawn in the last. Mass data from the NIST Chemistry WebBook;
 * infrared and NMR data as published for the compound (liquid film; CDCl3).
 */
const OF = 'CCOC(=O)C1=CC=C(Cl)C=C1'; const M = s => `$\\smiles{${s}}$`; const only = id => p => p.marks.length === 1 && p.marks[0] === id;
const MASS = { peaks: '29:11 50:19 75:32.5 111:35 113:11.5 139:100 141:30.5 156:36 158:13 184:17 186:5.8', range: [20, 200], show: [184, 186, 156, 139] };
const IR = { bands: [[2983, 0.4, 20], [1720, 0.95, 14], [1595, 0.55, 9], [1488, 0.4, 9], [1401, 0.42], [1367, 0.36], [1275, 0.96, 18], [1104, 0.82, 15], [1016, 0.55], [760, 0.78, 12]] };
const C13 = [[14.3, 'C1'], [61.2, 'C2'], [128.6, 'C6 C8'], [128.9, 'C4'], [130.9, 'C5 C9'], [139.2, 'C7'], [165.7, 'C3']];
const H1 = [[7.98, 'C5 C9', { j: 8.6 }], [7.4, 'C6 C8', { j: 8.6 }], [4.37, 'C2'], [1.39, 'C1']];

export default {
  id: 'boss',
  stages: [
    {
      idea: 'molmass', title: 'The Mass of the Unknown', kind: 'spectrum',
      spectrum: { of: OF, letters: false, mass: MASS },
      prompt: 'The Static hides one molecule in four sheets. Mark its molecular ion.',
      answer: { marks: ['m184'] },
      misses: [{ when: only('m186'), msg: 'That is the molecule with its heavier chlorine isotope. The molecular ion holds the common one.' }, { when: only('m139'), msg: 'That is the tallest peak, but heavier ions stand to its right. It is a fragment.' }, { when: () => true, msg: 'Heavier ions stand to the right of that one, so it is a fragment.' }],
      hints: ['Look at the far right of the sheet.', 'Compare the heights of the last two peaks, which are two units apart.', 'An element with two isotopes gives a pair, and the molecular ion holds the isotope that is more common.'],
      reward: { text: 'The mass is 184. The partner at 186 is a third as tall, so the molecule holds one chlorine.' },
      slips: [{ payload: { marks: ['m139'] } }, { payload: { marks: ['m186'] } }, { payload: { marks: ['m156'] } }]
    },
    {
      idea: 'clues', title: 'Three Tests Say No', kind: 'choice', panel: 'spectrum',
      spectrum: { of: OF, letters: false, tables: ['ir'], ir: IR },
      options: [{ id: 'aldehyde', label: M('*C=O') }, { id: 'acid', label: M('*C(=O)O') }, { id: 'ester', label: M('*C(=O)O*') }, { id: 'ketone', label: M('*C(*)=O') }],
      prompt: 'Chromic acid stays orange, Tollens\' reagent stays clear, and $\\ce{HCO3-}$ takes no proton. Which group gives both deep dips on this sheet?',
      answer: { choice: 'ester' },
      misses: [{ when: { choice: 'aldehyde' }, msg: 'That group fits the dip at 1720. But it would turn chromic acid green and give a silver mirror.' }, { when: { choice: 'acid' }, msg: 'That group would lose its proton to $\\ce{HCO3-}$, and it would give a very broad dip from 2500 to 3300.' }, { when: () => true, msg: 'That group passes all three tests and fits the dip at 1720. It has no $\\ce{C-O}$ single bond for the dip at 1275.' }],
      hints: ['Look at the two deepest dips on the sheet and find both in the table.', 'Use the tests to leave out two of the four groups.', 'Of the two that are left, only one has both of the bonds that the sheet shows.'],
      reward: { text: 'The tests ruled out the aldehyde and the acid. The dip at 1275 is $\\ce{C-O}$, which a ketone does not have, so the group is an ester.' },
      slips: [{ payload: { choice: 'aldehyde' } }, { payload: { choice: 'acid' } }, { payload: { choice: 'ketone' } }]
    },
    {
      idea: 'areas', title: 'Every Hydrogen Counted', kind: 'number', panel: 'spectrum', unit: 'hydrogens',
      spectrum: { of: OF, letters: false, steps: true, plain: true, unit: 6.8, h1: H1 },
      prompt: 'The molecule has fewer than 15 hydrogens. How many does it have?',
      answer: { value: 9 },
      misses: [{ when: { value: 4 }, msg: 'That is the number of signals. The steps are not all the same height.' }, { when: { value: 18 }, msg: 'That has the right ratio, but the molecule has fewer than 15.' }, { when: { value: 5 }, msg: 'The steps 13.6 and 20.4 are not one and one. Find the smallest whole numbers in that ratio.' }, { when: () => true, msg: 'Divide each step by the smallest one, then look for whole numbers in the same ratio.' }],
      hints: ['Look at the heights printed under the four signals.', 'Compare the tallest step with the others as a ratio.', 'A ratio of 1.5 to 1 is not in whole hydrogens, so multiply every number until all of them are whole.'],
      reward: { text: 'The steps are $2 : 2 : 2 : 3$, so nine hydrogens. The next whole numbers in that ratio would make eighteen.' },
      slips: [{ payload: { value: 4 } }, { payload: { value: 18 } }, { payload: { value: 5 } }]
    },
    {
      idea: 'neighbors', title: 'Three Neighbors', kind: 'spectrum',
      spectrum: { of: OF, letters: false, h1: H1 },
      prompt: 'Mark the signal of the hydrogens whose next carbon is a $\\ce{CH3}$ group.',
      answer: { marks: ['h4.37'] },
      misses: [{ when: only('h1.39'), msg: 'That signal has an area of 3, so it is the $\\ce{CH3}$ group itself. Its three lines count its two neighbors.' }, { when: () => true, msg: 'That signal has two lines, so its hydrogens have one neighbor.' }],
      hints: ['Look at the enlarged signals and count the lines in each.', 'Compare the number of lines with the number of hydrogens on a $\\ce{CH3}$ group.', 'With $n$ neighbors a signal has one more line than $n$.'],
      reward: { text: 'Three neighbors give four lines, so the signal at 4.37 is a $\\ce{CH2}$ beside a $\\ce{CH3}$. Its place says that it is on oxygen too.' },
      slips: [{ payload: { marks: ['h1.39'] } }, { payload: { marks: ['h7.98'] } }, { payload: { marks: ['h7.4'] } }]
    },
    {
      idea: 'fit', title: 'Name the Static', kind: 'sketch', panel: 'spectrum',
      spectrum: { of: OF, open: 'h1', hz: true, tables: ['h1', 'c13', 'ir'], mass: MASS, ir: IR, c13: C13, h1: H1 },
      after: { mols: { a: OF }, view: 'drawing' },
      prompt: 'Draw the molecule that accounts for all four sheets.',
      answer: { smiles: OF },
      misses: [
        { when: p => !/Cl/.test(p.smiles), msg: 'The pair at 184 and 186 is three to one. Your drawing has no atom that would give it.' },
        { when: p => ['CC(=O)OCC1=CC=C(Cl)C=C1'].includes(p.smiles), msg: 'There the $\\ce{CH3}$ has no neighbors, so its signal would be a single line.' }
      ],
      hints: ['Look at the two ring signals, their areas and their lines, for how the groups on the ring are placed.', 'Compare the two halves of the ester: one is on the ring, and the other holds the $\\ce{CH2}$ at 4.37.', 'Put the chlorine and the ester across the ring from each other, then decide which end of the ester is on the ring.'],
      reward: { text: 'The structure accounts for every signal on all four sheets. The Static is read, and it falls quiet.' },
      slips: [{ payload: { smiles: 'CCOC(=O)C1=CC=CC=C1' } }, { payload: { smiles: 'CCC(=O)OC1=CC=C(Cl)C=C1' } }, { payload: { smiles: 'CCOC(=O)C1=CC(Cl)=CC=C1' } }]
    }
  ]
};
