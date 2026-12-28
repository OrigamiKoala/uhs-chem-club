/**
 * Section 1, Mass Spectrometry. Peak heights are percent of the tallest, read from the electron-ionization spectra (70 eV) of the NIST Chemistry
 * WebBook and rounded; peaks under about 4% that no stage uses are left out. Benzene's are the usual textbook ones.
 */
const M = s => `$\\smiles{${s}}$`; const only = id => p => p.marks.length === 1 && p.marks[0] === id;

export default {
  id: 'mass',
  stages: [
    {
      idea: 'molmass', title: 'The Whole Molecule', kind: 'spectrum',
      lead: [
        { text: 'A mass spectrometer ejects one electron from a molecule. What is left is the **molecular ion**. It has almost the same mass as the molecule and a charge of $1+$.', mols: { m: 'CCO' }, view: 'drawing' },
        { text: 'The instrument sorts ions by mass divided by charge, **m/z**. At a charge of $1+$ that number is the mass of the ion. Peaks further left are pieces of the molecule.', mols: { m: 'CCO' }, view: 'drawing', panel: 'spectrum', spectrum: { of: 'CCO', mass: { peaks: '27:22 29:30 31:100 45:52 46:22', range: [20, 60] }, notes: { m46: 'molecular ion' }, ring: ['m46'] } },
        { text: 'About one carbon in a hundred is $\\ce{^{13}C}$, one unit heavier. Molecules that hold one give a small peak just to the right of the molecular ion. The molecular ion is the peak of the common isotopes.', mols: { m: 'C1=CC=CC=C1' }, view: 'drawing', panel: 'spectrum', spectrum: { of: 'C1=CC=CC=C1', mass: { peaks: '50:16 51:19 52:19 77:14 78:100 79:6.5', range: [40, 90], show: [79] }, notes: { m78: 'molecular ion' }, ring: ['m79'] } }
      ],
      spectrum: { of: 'CCCCCC', mass: { peaks: '27:45 29:61 39:20 41:70 42:41 43:81 55:7 56:45 57:100 71:5 86:15.5 87:1.1', range: [20, 100], show: [87] } },
      mols: { a: 'CCCCCC' }, view: 'drawing',
      prompt: 'This is the mass spectrum of the molecule shown. Mark its molecular ion.',
      answer: { marks: ['m86'] },
      misses: [
        { when: only('m57'), msg: 'That peak is the tallest, but height only says how many ions there were. Add up the mass of the molecule.' },
        { when: only('m87'), msg: 'That small peak comes from molecules that hold one $\\ce{^{13}C}$.' },
        { when: () => true, msg: 'That ion is lighter than the molecule, so it is only a piece of it.' }
      ],
      hints: ['Look at the drawing and count its carbons and hydrogens.', 'Compare the total mass of the atoms with the numbers over the peaks.', 'Each carbon adds 12 and each hydrogen adds 1.'],
      reward: { text: 'Six carbons and fourteen hydrogens add up to 86. The tallest peak is a piece that forms often, not the whole molecule.' },
      slips: [{ payload: { marks: ['m57'] } }, { payload: { marks: ['m87'] } }, { payload: { marks: ['m71'] } }]
    },
    {
      idea: 'molmass', title: 'An Odd Mass', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      spectrum: { of: 'CCNCC', mass: { peaks: '15:4 27:10 28:14 29:15 30:86 42:8 44:27 56:3 58:100 72:13 73:22', range: [10, 90] } },
      mols: { a: 'CCC(C)=O', b: 'CCNCC', c: 'CCOCC', d: 'NCCCN' },
      prompt: 'Which of these molecules gives this mass spectrum?',
      answer: { sites: ['b.C1'] },
      misses: [{ when: { site: 'a.C1' }, msg: 'That molecule has a mass of 72. The peak there is the molecular ion after it lost a hydrogen.' }, { when: () => true, msg: 'That molecule has a mass of 74, one more than any peak on the sheet.' }],
      hints: ['Look for the heaviest peak on the sheet.', 'Compare it with the mass of each drawing, hydrogens included.', 'Carbon counts 12, hydrogen 1, nitrogen 14 and oxygen 16.'],
      reward: { text: 'Its mass is 73. A molecule of $\\ce{C}$, $\\ce{H}$, $\\ce{N}$ and $\\ce{O}$ has an odd mass only when it has an odd number of nitrogens, because nitrogen makes three bonds.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }, { payload: { sites: ['d.N1'] } }]
    },
    {
      idea: 'molmass', title: 'Four Decimal Places', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      lead: [{ text: 'Only $\\ce{^{12}C}$ has a mass of a whole number exactly. Other atoms are off by a little, so two formulas with the same whole mass differ in the decimals. Some instruments measure four of them.', panel: 'spectrum', spectrum: { tables: ['u'] } }],
      spectrum: { tables: ['u'] },
      mols: { a: 'CC(C)CCO', b: 'CCC(=O)OC', c: 'CNC(=O)NC', d: 'NCCCCN' },
      prompt: 'Each of these has a mass of 88. A precise instrument finds the molecular ion at 88.0637. Which molecule is it?',
      answer: { sites: ['c.C1'] },
      misses: [
        { when: { site: 'a.C1' }, msg: 'Twelve hydrogens add nearly 0.1, so that one has a mass of 88.0888.' },
        { when: { site: 'b.C1' }, msg: 'Its two oxygens each have a mass slightly under 16 u, so that one has a mass of 88.0524 u.' },
        { when: () => true, msg: 'Twelve hydrogens and two nitrogens all have masses slightly over a whole number. That one has a mass of 88.1000 u.' }
      ],
      hints: ['Look at the table for which atoms have a mass slightly above a whole number, and which slightly below.', 'Compare how many hydrogens each molecule has, since they add most to the decimals.', 'Write each formula, then add up only the parts after the decimal point.'],
      reward: {
        text: 'Only $\\ce{C3H8N2O}$ adds up to 88.0637. A precise mass gives the formula.',
        math: { find: 'the exact mass of $\\ce{C3H8N2O}$', steps: [{ tex: '3(12.0000) + 8(1.0078) + 2(14.0031) + 15.9949', say: 'Multiply the mass of each atom by how many of them there are.' }, { tex: '\\hl{36.0000 + 8.0624 + 28.0062 + 15.9949}', say: 'Work out each product.' }, { tex: '\\hl{88.0635}', say: 'Add them. It is off the measured 88.0637 only by rounding, and the next nearest formula is off by 0.011.' }] }
      },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }, { payload: { sites: ['d.N1'] } }]
    },
    {
      idea: 'halogens', title: 'Which Ions Hold Chlorine?', kind: 'spectrum',
      lead: [{ text: 'Three chlorine atoms in four are $\\ce{^{35}Cl}$ and one is $\\ce{^{37}Cl}$. So an ion that holds one chlorine gives two peaks, two units apart, and the lighter one is three times as tall.', mols: { m: 'ClC1=CC=CC=C1' }, view: 'drawing', panel: 'spectrum', spectrum: { of: 'ClC1=CC=CC=C1', mass: { peaks: '50:10 51:12 77:45 112:100 113:7 114:33', range: [40, 120], show: [114] }, ring: ['m112', 'm114'] } }],
      spectrum: { of: 'CC(C)Cl', mass: { peaks: '27:29 39:9 41:22 42:7 43:100 63:17 65:5.7 78:9 80:3.1', range: [20, 90], show: [65, 80, 78, 63] } },
      mols: { a: 'CC(C)Cl' }, view: 'drawing',
      prompt: 'Mark every peak whose ion still holds the chlorine.',
      answer: { marks: ['m63', 'm65', 'm78', 'm80'] },
      misses: [
        { when: p => p.marks.includes('m43') || p.marks.includes('m41'), msg: 'Peaks 41 and 43 are two apart, but the heavier one is the taller. Chlorine gives the opposite.' },
        { when: p => p.marks.length < 4 && p.marks.every(m => ['m63', 'm65', 'm78', 'm80'].includes(m)), msg: 'Those are right, but there are more. A pair may stand further left, where a piece of the molecule still holds chlorine.' },
        { when: () => true, msg: 'One of those stands alone. An ion with chlorine has a partner two units away.' }
      ],
      hints: ['Look for peaks that stand two units apart.', 'Compare the heights in each pair with three to one.', 'An ion with $\\ce{^{37}Cl}$ is two units heavier and forms a third as often.'],
      reward: { text: 'The whole molecule is at 78 and 80. The pair at 63 and 65 lost a $\\ce{CH3}$ and kept its chlorine. The peak at 43 lost the chlorine, so it has no partner.' },
      slips: [{ payload: { marks: ['m78', 'm80'] } }, { payload: { marks: ['m41', 'm43'] } }, { payload: { marks: ['m78', 'm42'] } }]
    },
    {
      idea: 'halogens', title: 'Two Equal Peaks', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      lead: [{ text: 'Bromine has two isotopes too, $\\ce{^{79}Br}$ and $\\ce{^{81}Br}$, in almost equal amounts. An ion that holds one bromine gives two peaks of the same height, two units apart.', mols: { m: 'CC(=O)CBr' }, view: 'drawing', panel: 'spectrum', spectrum: { of: 'CC(=O)CBr', mass: { peaks: '43:100 93:9 95:8 136:12 138:11.5', range: [30, 150], show: [93, 95, 136, 138] }, ring: ['m136', 'm138'] } }],
      spectrum: { of: 'CCCBr', mass: { peaks: '27:26 39:9 41:31 42:8 43:100 122:8.6 124:8.3', range: [20, 130], show: [122, 124] } },
      mols: { a: 'OCCCCCCl', b: 'CCCBr', c: 'OCCC1=CC=CC=C1' },
      prompt: 'Each of these molecules has a mass of 122. Which one gives this spectrum?',
      answer: { sites: ['b.C1'] },
      misses: [{ when: { site: 'a.O1' }, msg: 'With chlorine, the peak at 124 would be a third as tall as the one at 122.' }, { when: () => true, msg: 'With no chlorine or bromine, almost nothing would stand at 124.' }],
      hints: ['Look at the two peaks furthest to the right.', 'Compare their heights with each other.', 'Decide which element has two isotopes in amounts that would give those heights.'],
      reward: { text: 'Two equal peaks, two units apart, mean one bromine. The peak at 43 has no partner: that ion lost the bromine.' },
      slips: [{ payload: { sites: ['a.O1'] } }, { payload: { sites: ['c.O1'] } }]
    },
    {
      idea: 'halogens', title: 'Two Chlorines', kind: 'spectrum',
      spectrum: { of: 'ClCCl', mass: { peaks: '47:14 48:8 49:100 51:31 84:65.5 86:43 88:7', range: [40, 100], show: [51, 88] } },
      mols: { a: 'ClCCl' }, view: 'drawing',
      prompt: 'Mark the peak of whole molecules that hold one $\\ce{^{35}Cl}$ and one $\\ce{^{37}Cl}$.',
      answer: { marks: ['m86'] },
      misses: [
        { when: only('m84'), msg: 'Those molecules hold two $\\ce{^{35}Cl}$ atoms. Add up $12 + 2 + 35 + 35$.' },
        { when: only('m88'), msg: 'Those molecules hold two $\\ce{^{37}Cl}$ atoms, which happens only once in sixteen.' },
        { when: () => true, msg: 'That ion has only one chlorine left. It is a piece of the molecule.' }
      ],
      hints: ['Look at the three peaks of the whole molecule, at the right of the sheet.', 'Compare the mass of a molecule with two light chlorines with one where a chlorine is heavier.', 'One heavy chlorine in place of a light one adds two units.'],
      reward: {
        text: 'Two chlorines give three peaks, close to $9 : 6 : 1$.',
        math: { find: 'how tall the three peaks should be', key: [['\\tfrac{3}{4}', 'share of $\\ce{^{35}Cl}$'], ['\\tfrac{1}{4}', 'share of $\\ce{^{37}Cl}$']], steps: [{ tex: '84:\\ \\tfrac{3}{4} \\times \\tfrac{3}{4} = \\hl{\\tfrac{9}{16}}', say: 'Both chlorines have to be light, so multiply the two shares.' }, { tex: '86:\\ 2 \\times \\tfrac{3}{4} \\times \\tfrac{1}{4} = \\hl{\\tfrac{6}{16}}', say: 'One is light and one is heavy. It can be either of the two, so count it twice.' }, { tex: '88:\\ \\tfrac{1}{4} \\times \\tfrac{1}{4} = \\hl{\\tfrac{1}{16}}', say: 'Both are heavy.' }, { tex: '\\hl{9 : 6 : 1}', say: 'Compare the shares. The sheet has 65.5, 43 and 7, which is nearly the same ratio.' }] }
      },
      slips: [{ payload: { marks: ['m84'] } }, { payload: { marks: ['m88'] } }, { payload: { marks: ['m51'] } }]
    },
    {
      idea: 'lost', title: 'What Broke Off?', kind: 'pick', touch: ['bond'], one: true, view: 'drawing', panel: 'spectrum',
      lead: [
        { text: 'A molecular ion has energy to spare and may break at a bond. The piece that keeps the charge gives a peak. It is a **fragment**. The other piece has no charge, so it gives none.', mols: { m: 'CCC' }, view: 'drawing', panel: 'spectrum', spectrum: { of: 'CCC', mass: { peaks: '27:42 28:59 29:100 43:23 44:27', range: [20, 60], show: [29, 44] }, notes: { m29: 'fragment' }, ring: ['m29'] } },
        { text: 'The gap between two peaks is the mass that left. Here $44 - 29 = 15$, the mass of $\\ce{CH3}$. A gap of 29 is $\\ce{C2H5}$, and a gap of 43 can be $\\ce{C3H7}$.', mols: { m: 'CCC' }, view: 'drawing', panel: 'spectrum', spectrum: { of: 'CCC', mass: { peaks: '27:42 28:59 29:100 43:23 44:27', range: [20, 60], show: [29, 44] }, ring: ['m29', 'm44'] } },
        { text: 'Ions of low energy form most. When a bond beside a carbonyl breaks, a lone pair on oxygen can be shared with the positive carbon, so this fragment is common.', mols: { m: 'C[C+]=O' }, view: 'drawing', play: [[{ from: 'm.O1:lp', to: 'm.C2-m.O1' }]] }
      ],
      spectrum: { of: 'CCC(C)=O', mass: { peaks: '15:4 27:8 29:17 43:100 57:8 72:25', range: [10, 80] } },
      mols: { a: 'CCC(C)=O' },
      prompt: 'The tallest peak is at 43. Mark the bond that broke to give it.',
      answer: { sites: ['a.C2-a.C3'] },
      misses: [
        { when: { site: 'a.C3-a.C4' }, msg: 'Breaking there takes off 15 and leaves 57. That peak is on the sheet, but it is small.' },
        { when: { site: 'a.C1-a.C2' }, msg: 'Breaking there takes off 15 and leaves 57, with the charge on a carbon beside no oxygen.' },
        { when: () => true, msg: 'That is a double bond. Breaking it would take off only the oxygen, 16.' }
      ],
      hints: ['Look at the molecular ion and take the mass of the fragment from it.', 'Compare the mass that left with the groups on each side of the carbonyl.', 'The neutral fragment that left has a mass of 29 u, and the ion that stayed holds the carbonyl.'],
      reward: { text: 'The bond let go of $\\ce{C2H5}$, 29. What stayed is the carbonyl with one $\\ce{CH3}$, at 43, a positive ion that oxygen shares a pair with.' },
      slips: [{ payload: { sites: ['a.C3-a.C4'] } }, { payload: { sites: ['a.C1-a.C2'] } }, { payload: { sites: ['a.C3-a.O1'] } }]
    },
    {
      idea: 'lost', title: 'Beside a Benzene Ring', kind: 'pick', touch: ['bond'], one: true, view: 'drawing', panel: 'spectrum',
      spectrum: { of: 'CCCC1=CC=CC=C1', mass: { peaks: '39:4 51:4 65:7 78:6 91:100 92:11 105:4 120:26', range: [30, 130] } },
      mols: { a: 'CCCC1=CC=CC=C1' },
      prompt: 'The tallest peak is at 91. Mark the bond that broke to give it.',
      answer: { sites: ['a.C2-a.C3'] },
      misses: [
        { when: { site: 'a.C3-a.C4' }, msg: 'Breaking there leaves the bare ring, at 77. That positive charge cannot be shared with the ring\'s pi electrons.' },
        { when: { site: 'a.C1-a.C2' }, msg: 'Breaking there takes off 15 and leaves 105, a small peak on the sheet.' },
        { when: () => true, msg: 'That bond is in the ring. Breaking one bond of a ring does not part the molecule.' }
      ],
      hints: ['Look at the molecular ion and find the mass that left.', 'Compare that mass with each piece of the chain.', 'Resonance with the ring lowers the energy of a positive carbon that is joined to it.'],
      reward: { text: 'It lost $\\ce{C2H5}$, 29. The positive carbon that stayed is joined to the ring, whose pi electrons are shared with it. A peak at 91 is a common sign of a ring with a $\\ce{CH2}$ on it.' },
      slips: [{ payload: { sites: ['a.C3-a.C4'] } }, { payload: { sites: ['a.C1-a.C2'] } }, { payload: { sites: ['a.C4-a.C5'] } }]
    },
    {
      idea: 'lost', title: 'No Molecular Ion', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      spectrum: { of: 'CCCC(C)(C)CC', mass: { noIon: true, peaks: '27:18 29:18 39:19 41:44 43:100 55:18 56:11 57:64 70:30 71:61 84:16 85:50 99:7', range: [20, 120], show: [71, 85, 99] } },
      mols: { a: 'CCCCCC(C)C', b: 'CCCCC(C)(C)C', c: 'CCCC(C)(C)CC' },
      prompt: 'All three have a mass of 114, and here no molecular ion is left. Which one gives this spectrum?',
      answer: { sites: ['c.C1'] },
      misses: [
        { when: { site: 'b.C1' }, msg: 'The carbon with four carbons on it could lose 15 or 57 there. The sheet has strong peaks at 71 and 85, from losing 43 and 29.' },
        { when: () => true, msg: 'No carbon in that one has four others on it. Its easiest break takes off 15 or 71, and the sheet shows 29 and 43 leaving.' }
      ],
      hints: ['Look at the strong peaks at 71 and 85, and take each from 114.', 'Compare those losses with the groups on the most crowded carbon of each molecule.', 'A carbocation with three carbons on it has the lowest energy, so a bond at the most crowded carbon breaks.'],
      reward: { text: 'Its crowded carbon loses $\\ce{C2H5}$ to give 85, or $\\ce{C3H7}$ to give 71. Both leave a carbocation with three carbons on it. That break is so easy that no whole molecule was left.' },
      slips: [{ payload: { sites: ['b.C1'] } }, { payload: { sites: ['a.C1'] } }]
    }
  ]
};
