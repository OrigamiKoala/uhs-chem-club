/**
 * Section 6, All the Evidence. Mass and infrared data from the NIST Chemistry WebBook, NMR data from nmrshiftdb2 and standard tables, as in the
 * sections before. Infrared places are those of the liquid; where only a gas is listed the carbonyl is moved to its usual value in a liquid.
 */

export default {
  id: 'combined',
  stages: [
    {
      idea: 'pieces', title: 'What the Formula Allows', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      lead: [{ text: 'With single bonds only, a chain of $n$ carbons holds $2n + 2$ hydrogens, with oxygen or without. Each ring and each pi bond takes away two. $\\ce{C3H6O}$ is two short of eight, so it has one of them.', mols: { m: 'CC1CO1' }, view: 'drawing' }],
      spectrum: { of: 'C=CCO', tables: ['ir'], ir: { bands: [[3330, 0.88, 120], [3085, 0.3], [2865, 0.62, 24], [1646, 0.42], [1420, 0.5], [1030, 0.94, 20], [995, 0.72], [918, 0.86]] } },
      mols: { a: 'CC(C)=O', b: 'C=CCO', c: 'C1COC1', d: 'CCC=O' },
      prompt: 'All four are $\\ce{C3H6O}$. Which one gives this infrared spectrum?',
      answer: { sites: ['b.C1'] },
      misses: [{ when: { site: 'c.C1' }, msg: 'That ring has neither an $\\ce{O-H}$ bond nor a double bond. The sheet shows both.' }, { when: () => true, msg: 'That one has a carbonyl and no $\\ce{O-H}$. A carbonyl would be the deepest dip, near 1720.' }],
      hints: ['Look for a broad dip above 3200 and for anything between 1580 and 1820.', 'Compare those two ranges with the groups in the four drawings.', 'The weak dip at 1646 is too low and too shallow for a carbonyl.'],
      reward: { text: 'The oxygen is in $\\ce{O-H}$, so the one pi bond has to be between carbons. The weak dip at 1646 is that $\\ce{C=C}$ bond.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }, { payload: { sites: ['d.C1'] } }]
    },
    {
      idea: 'pieces', title: 'Three Signals Each', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      spectrum: { of: 'OC1CCCC1', open: 'c13', tables: ['c13', 'ir'], ir: { bands: [[3330, 0.84, 115], [2959, 0.94, 26], [2872, 0.6], [1436, 0.4], [1340, 0.42], [1067, 0.42], [991, 0.72, 18]] }, c13: [[23.4, 'C3 C4'], [35.4, 'C2 C5'], [73.9, 'C1']] },
      mols: { a: 'CCC(=O)CC', b: 'C1CCOCC1', c: 'CC(C)(C)C=O', d: 'OC1CCCC1' },
      prompt: 'All four are $\\ce{C5H10O}$, and each gives three carbon signals. Which one gives both spectra?',
      answer: { sites: ['d.O1'] },
      misses: [{ when: { site: 'b.C1' }, msg: 'The carbon sheet could fit that one. But it has no $\\ce{O-H}$ bond, and the infrared sheet shows one.' }, { when: () => true, msg: 'That one has a carbonyl carbon, which would stand above 190. The highest signal is at 73.9.' }],
      hints: ['Look at the highest chemical shift and find its range in the table.', 'Compare the molecules that are left on the infrared sheet.', 'A broad dip at 3330 needs a hydrogen on oxygen.'],
      reward: { text: 'The signal at 73.9 is a carbon on oxygen by a single bond, which leaves the two rings. The $\\ce{O-H}$ dip decides between them.' },
      slips: [{ payload: { sites: ['b.C1'] } }, { payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }]
    },
    {
      idea: 'pieces', title: 'No Formula Given', kind: 'sketch', panel: 'spectrum',
      spectrum: { of: 'CCN(CC)CC', open: 'mass', tables: ['h1'], mass: { peaks: '27:7 30:17 42:12 44:11 56:7.5 58:30 86:100 87:6 101:19', range: [20, 110] }, h1: [[2.52, 'C2 C3 C5'], [1.03, 'C1 C4 C6']] },
      after: { mols: { a: 'CCN(CC)CC' }, view: 'drawing' },
      prompt: 'Draw the molecule that gives both of these spectra.',
      answer: { smiles: 'CCN(CC)CC' },
      misses: [{ when: p => !/N/.test(p.smiles), msg: 'The molecular ion has an odd mass. With only $\\ce{C}$, $\\ce{H}$ and $\\ce{O}$ the mass is always even, so look for another element.' }],
      hints: ['Look at whether the mass of the molecular ion is odd or even.', 'Compare the lines and areas: three lines beside four lines, with 9 hydrogens and 6.', 'Find how many copies of one small group make 9 and 6, and what mass is left over.'],
      reward: { text: 'Four lines beside three lines is $\\ce{CH3CH2}$. Areas of 6 and 9 mean three of them, with a combined mass of 87 u. The 14 left over is one nitrogen, as the odd mass said.' },
      slips: [{ payload: { smiles: 'CCCCCN' } }, { payload: { smiles: 'CCNCC' } }, { payload: { smiles: 'CCOCC' } }]
    },
    {
      idea: 'fit', title: 'Four Carbons and an Oxygen', kind: 'sketch', panel: 'spectrum', given: { formula: true },
      spectrum: { of: 'CC(C)CO', open: 'h1', tables: ['h1', 'ir'], ir: { bands: [[3330, 0.88, 120], [2956, 0.92, 26], [2870, 0.66], [1472, 0.52], [1392, 0.4], [1369, 0.42], [1032, 0.9, 20]] }, h1: [[3.39, 'C4', { j: 6.5 }], [2.1, 'O1'], [1.76, 'C2', { j: 6.7 }], [0.92, 'C1 C3', { j: 6.7 }]] },
      after: { mols: { a: 'CC(C)CO' }, view: 'drawing' },
      prompt: 'Draw the molecule, $\\ce{C4H10O}$, that gives both of these spectra.',
      answer: { smiles: 'CC(C)CO' },
      hints: ['Look at the infrared sheet to see what kind of group the oxygen is in.', 'Compare the signal at 3.39 with the table, and count its lines.', 'Six matching hydrogens with two lines are two $\\ce{CH3}$ groups on a carbon that holds one hydrogen.'],
      reward: { text: 'The $\\ce{CH2}$ on oxygen has two lines, so its neighbor holds one hydrogen. That hydrogen splits the six of the two $\\ce{CH3}$ groups in two as well.' },
      slips: [{ payload: { smiles: 'CCCCO' } }, { payload: { smiles: 'CC(C)(C)O' } }, { payload: { smiles: 'CCOCC' } }]
    },
    {
      idea: 'fit', title: 'A Ring and a Chain', kind: 'sketch', panel: 'spectrum', given: { formula: true },
      spectrum: { of: 'OCCC1=CC=CC=C1', open: 'h1', tables: ['h1', 'c13', 'ir'], ir: { bands: [[3370, 0.84, 120], [3043, 0.45], [2948, 0.6, 24], [1492, 0.55], [1449, 0.55], [1044, 0.9, 20], [747, 0.85, 14], [699, 0.95, 12]] }, c13: [[39.1, 'C2'], [63.4, 'C1'], [126.2, 'C6'], [128.4, 'C5 C7'], [129.0, 'C4 C8'], [138.7, 'C3']], h1: [[7.27, 'C4 C5 C6 C7 C8', { mixed: true }], [3.84, 'C1', { j: 6.6 }], [2.86, 'C2', { j: 6.6 }], [1.6, 'O1']] },
      after: { mols: { a: 'OCCC1=CC=CC=C1' }, view: 'drawing' },
      prompt: 'Draw the molecule, $\\ce{C8H10O}$, that gives these three spectra.',
      answer: { smiles: 'OCCC1=CC=CC=C1' },
      hints: ['Look at the area near 7.3 to see how many hydrogens the ring holds.', 'Compare the two signals of three lines, which split each other, with the table.', 'Five hydrogens on the ring leave one place on it, and the infrared sheet shows what the oxygen carries.'],
      reward: { text: 'Five ring hydrogens mean one group on the ring. Two $\\ce{CH2}$ groups split each other into three lines: one is on oxygen, at 3.84, and one is on the ring, at 2.86.' },
      slips: [{ payload: { smiles: 'CC(O)C1=CC=CC=C1' } }, { payload: { smiles: 'CCOC1=CC=CC=C1' } }, { payload: { smiles: 'CCC1=CC=C(O)C=C1' } }]
    },
    {
      idea: 'fit', title: 'Two Oxygens Apart', kind: 'sketch', panel: 'spectrum', given: { formula: true },
      spectrum: { of: 'CC(=O)C1=CC=C(OC)C=C1', open: 'h1', tables: ['h1', 'c13', 'ir'], ir: { bands: [[2836, 0.2], [1681, 0.95, 15], [1606, 0.9, 12], [1512, 0.6], [1358, 0.66], [1259, 0.95, 20], [1170, 0.75], [1033, 0.62], [832, 0.75]] }, c13: [[26.3, 'C1'], [55.5, 'C7'], [113.7, 'C5 C8'], [130.3, 'C3'], [130.6, 'C4 C9'], [163.4, 'C6'], [196.8, 'C2']], h1: [[7.94, 'C4 C9', { j: 8.9 }], [6.93, 'C5 C8', { j: 8.9 }], [3.87, 'C7'], [2.55, 'C1']] },
      after: { mols: { a: 'CC(=O)C1=CC=C(OC)C=C1' }, view: 'drawing' },
      prompt: 'Draw the molecule, $\\ce{C9H10O2}$, that gives these three spectra.',
      answer: { smiles: 'CC(=O)C1=CC=C(OC)C=C1' },
      hints: ['Look at the ring signals first: their areas and lines say how the two groups are placed.', 'Compare the two signals of a single line with the table, one near 2.6 and one near 3.9.', 'The carbon at 196.8 has no second oxygen on it, so the two oxygens are in different groups.'],
      reward: { text: 'The ring pattern says para. One $\\ce{CH3}$ is on oxygen, at 3.87. The other is beside a ketone, at 2.55. The carbon at 196.8 confirms the ketone.' },
      slips: [{ payload: { smiles: 'COC(=O)C1=CC=C(C)C=C1' } }, { payload: { smiles: 'CC(=O)OCC1=CC=CC=C1' } }, { payload: { smiles: 'CC(=O)C1=CC(OC)=CC=C1' } }]
    },
    {
      idea: 'fit', title: 'All Four Sheets', kind: 'sketch', panel: 'spectrum',
      spectrum: { of: 'CCOC(=O)C(C)Br', open: 'mass', tables: ['h1', 'c13', 'ir'], mass: { peaks: '27:49 28:19 29:100 45:9.5 57:26 107:47 108:23 109:46 110:16 135:11 137:11 152:3.5 154:3.5 180:11.5 182:11.4', range: [20, 190], show: [107, 109, 180, 182] }, ir: { bands: [[2985, 0.6, 20], [1740, 0.96, 15], [1447, 0.45], [1334, 0.6], [1262, 0.7], [1226, 0.8], [1158, 0.82, 16], [1024, 0.6]] }, c13: [[14.0, 'C1'], [21.7, 'C5'], [40.2, 'C4'], [62.0, 'C2'], [170.2, 'C3']], h1: [[4.36, 'C4', { j: 6.9 }], [4.22, 'C2'], [1.82, 'C5', { j: 6.9 }], [1.29, 'C1']] },
      after: { mols: { a: 'CCOC(=O)C(C)Br' }, view: 'drawing' },
      prompt: 'Draw the molecule that gives these four spectra.',
      answer: { smiles: 'CCOC(=O)C(C)Br' },
      misses: [{ when: p => !/Br/.test(p.smiles), msg: 'The peaks at 180 and 182 have the same height. Your drawing has no atom that would give such a pair.' }],
      hints: ['Look at the pair of peaks at the right of the mass sheet, then at the carbonyl on the infrared sheet.', 'Compare the four hydrogen signals and pair them up by which splits which.', 'The hydrogen at 4.36 has three neighbors, so the bromine is on a carbon that also holds a $\\ce{CH3}$.'],
      reward: { text: 'Mass gave the bromine, infrared the ester, carbon its five kinds of carbon and hydrogen the order of the pieces. The structure accounts for every signal.' },
      slips: [{ payload: { smiles: 'CCOC(=O)CCBr' } }, { payload: { smiles: 'CCOC(C)=O' } }, { payload: { smiles: 'COC(=O)C(Br)CC' } }]
    },
    {
      idea: 'lost', title: 'Two Pieces of One Molecule', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      spectrum: { of: 'CC(=O)CC1=CC=CC=C1', mass: { peaks: '39:12.5 43:100 65:14 91:60 92:16 134:18', range: [30, 140] } },
      mols: { a: 'CCC(=O)C1=CC=CC=C1', b: 'CC(=O)C1=CC=C(C)C=C1', c: 'CC(=O)CC1=CC=CC=C1' },
      prompt: 'All three have a mass of 134. Which one gives this mass spectrum?',
      answer: { sites: ['c.C1'] },
      misses: [{ when: { site: 'a.C1' }, msg: 'That one would lose $\\ce{C2H5}$, 29, and leave a peak at 105. None is there.' }, { when: () => true, msg: 'That one would lose $\\ce{CH3}$, 15, from beside the carbonyl and leave a tall peak at 119. None is there.' }],
      hints: ['Look at the two tallest peaks and add them.', 'Compare the bonds beside the carbonyl in each molecule, since those break most readily.', 'You have met fragments of 43 and 91 before, one with a carbonyl and one with a ring.'],
      reward: { text: '$43 + 91 = 134$. The bond between them broke, and the charge stayed on one piece or on the other. Both ions share their charge by resonance.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }]
    }
  ]
};
