/**
 * Section 5, Splitting. Chemical shifts in ppm and coupling constants in Hz, from nmrshiftdb2 where it has them and from standard tables and
 * published characterization data where it does not. The number of lines is worked out from each structure (`chamber/spectra.js`).
 */
const has = re => p => p.sites.some(s => re.test(s)); const Z = 'COC(=O)/C=C\\C1=CC=CC=C1'; const E = 'COC(=O)/C=C/C1=CC=CC=C1';

export default {
  id: 'splitting',
  stages: [
    {
      idea: 'neighbors', title: 'A Signal of Two Lines', kind: 'pick', touch: ['atom'], one: true, view: 'drawing', panelAfter: 'spectrum',
      lead: [
        { text: 'Enlarged, a signal can be several lines. Each hydrogen on the next carbon is a small magnet that either adds to the field or works against it. One such neighbor makes two lines out of one.', mols: { m: 'CC(Cl)Cl' }, view: 'drawing', panel: 'spectrum', spectrum: { of: 'CC(Cl)Cl', ring: ['h2.05'], h1: [[5.87, 'C2', { j: 6 }], [2.05, 'C1', { j: 6 }]] } },
        { text: 'Three neighbors that match can add up to four totals: all three with the field, two, one or none. That makes four lines. In general, $n$ matching neighbors give $n + 1$ lines. This is **splitting**.', mols: { m: 'CC(Cl)Cl' }, view: 'drawing', panel: 'spectrum', spectrum: { of: 'CC(Cl)Cl', ring: ['h5.87'], h1: [[5.87, 'C2', { j: 6 }], [2.05, 'C1', { j: 6 }]] } }
      ],
      spectrum: { of: 'ClCC(Cl)Cl', h1: [[5.77, 'C2', { j: 6 }], [3.97, 'C1', { j: 6 }]] },
      mols: { a: 'ClCC(Cl)Cl' },
      prompt: 'Mark the carbon whose hydrogens give a signal of two lines.',
      answer: { sites: ['a.C1'] },
      misses: [{ when: { site: 'a.C2' }, msg: 'The next carbon to that one holds two hydrogens, so its signal has three lines.' }, { when: () => true, msg: 'That is chlorine. Mark a carbon.' }],
      hints: ['Look at how many hydrogens each carbon holds.', 'Compare the hydrogens on one carbon with those on the other, because it is the neighbors that split a signal.', 'Two lines need exactly one hydrogen on the next carbon.'],
      reward: { text: 'The $\\ce{CH2}$ signal has two lines, because its neighbor holds one hydrogen. The number of lines counts the neighbors, not the hydrogens that give the signal.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.Cl1'] } }]
    },
    {
      idea: 'neighbors', title: 'Nothing Next Door', kind: 'pick', touch: ['atom'], one: true, view: 'drawing', panelAfter: 'spectrum',
      spectrum: { of: 'ClCCC(C)=O', h1: [[3.74, 'C1', { j: 6.7 }], [2.93, 'C2', { j: 6.7 }], [2.2, 'C4']] },
      mols: { a: 'ClCCC(C)=O' },
      prompt: 'One set of hydrogens here gives a signal of a single line. Mark the carbon that holds them.',
      answer: { sites: ['a.C4'] },
      misses: [{ when: has(/C[12]$/), msg: 'The carbon next to that one holds two hydrogens, so the signal has three lines.' }, { when: { site: 'a.C3' }, msg: 'That carbon holds no hydrogens.' }, { when: () => true, msg: 'Mark a carbon that holds hydrogens.' }],
      hints: ['Look at each carbon with hydrogens, and then at the carbon next to it.', 'Compare how many hydrogens each of those neighbors holds.', 'A single line needs a neighbor with no hydrogens on it.'],
      reward: { text: 'Its only neighbor is the carbonyl carbon, which holds no hydrogen. The two $\\ce{CH2}$ groups split each other into three lines each.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C3'] } }]
    },
    {
      idea: 'neighbors', title: 'Draw the Molecule', kind: 'sketch', panel: 'spectrum', given: { formula: true },
      spectrum: { of: 'CCOC(C)=O', tables: ['h1'], h1: [[4.12, 'C2'], [2.04, 'C4'], [1.26, 'C1']] },
      after: { mols: { a: 'CCOC(C)=O' }, view: 'drawing' },
      prompt: 'Draw the molecule, $\\ce{C4H8O2}$, that gives this $\\ce{^{1}H}$ spectrum.',
      answer: { smiles: 'CCOC(C)=O' },
      misses: [{ when: p => ['CCC(=O)OC', 'COC(=O)CC', 'O(C)C(=O)CC'].includes(p.smiles), msg: 'The lines and the areas fit. But there the four-line signal would come from a carbon beside $\\ce{C=O}$, near 2.3. Here it is at 4.12.' }],
      hints: ['Look at the lines: one signal has none beside it, and the other two split each other.', 'Compare four lines and three lines: which group has three neighbors, and which has two?', 'Use the table for the signal at 4.12, then place the carbonyl beside what is left.'],
      reward: { text: 'Four lines and three lines together are a $\\ce{CH3CH2}$ group. At 4.12 its $\\ce{CH2}$ is on oxygen. The single line is a $\\ce{CH3}$ beside the carbonyl.' },
      slips: [{ payload: { smiles: 'CCC(=O)OC' } }, { payload: { smiles: 'CCCC(=O)O' } }, { payload: { smiles: 'CCOCC' } }]
    },
    {
      idea: 'neighbors', title: 'Seven Lines', kind: 'pick', touch: ['atom'], one: true, view: 'drawing', panelAfter: 'spectrum',
      spectrum: { of: 'CCCOC(=O)C(C)C', h1: [[4.03, 'C3', { j: 6.7 }], [2.55, 'C5', { j: 7 }], [1.65, 'C2', { j: 7.1 }], [1.17, 'C6 C7', { j: 7 }], [0.94, 'C1', { j: 7.4 }]] },
      mols: { a: 'CCCOC(=O)C(C)C' },
      prompt: 'Mark the carbon whose hydrogen signal has seven lines.',
      answer: { sites: ['a.C5'] },
      misses: [{ when: { site: 'a.C2' }, msg: 'That one has five neighbors, three on one side and two on the other. It gives six lines.' }, { when: has(/C[67]$/), msg: 'The next carbon to that one holds one hydrogen, so it gives two lines.' }, { when: () => true, msg: 'The next carbon to that one holds two hydrogens or none. It gives three lines at most.' }],
      hints: ['Look for a carbon with many hydrogens on the carbons around it.', 'Compare the number of neighbors at each carbon, counting both sides.', 'Seven lines need six neighbors, all of one kind.'],
      reward: { text: 'Two matching $\\ce{CH3}$ groups give six neighbors, so seven lines. A signal of one hydrogen with seven lines beside a signal of six with two lines means $\\ce{CH(CH3)2}$.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C6'] } }, { payload: { sites: ['a.C3'] } }]
    },
    {
      idea: 'spacing', title: 'Match the Spacing', kind: 'spectrum',
      lead: [
        { text: 'The gap between the lines of a signal is the **coupling constant**, $J$, in hertz. If one set of hydrogens splits another by some amount, it is split by the same amount in return.', mols: { m: 'CCOC(C)=O' }, view: 'drawing', panel: 'spectrum', spectrum: { of: 'CCOC(C)=O', hz: true, ring: ['h4.12', 'h1.26'], h1: [[4.12, 'C2'], [2.04, 'C4'], [1.26, 'C1']] } },
        { text: 'The size of $J$ says how the hydrogens are placed. Across a double bond it is largest when they are on opposite sides. All enlarged signals on a sheet have one scale, so gaps can be compared.', panel: 'spectrum', spectrum: { tables: ['j'] } }
      ],
      spectrum: { of: 'COC(=O)/C=C/C1=CC=C(OC)C=C1', hz: true, tables: ['j'], top: 8.5, h1: [[7.65, 'C4', { j: 16 }], [7.47, 'C6 C11', { j: 8.7 }], [6.9, 'C7 C10', { j: 8.7 }], [6.31, 'C3', { j: 16 }], [3.84, 'C9'], [3.8, 'C1']] },
      mols: { a: 'COC(=O)/C=C/C1=CC=C(OC)C=C1' }, view: 'drawing',
      prompt: 'Four signals have two lines each. Mark the two that come from hydrogens on the double bond.',
      answer: { marks: ['h7.65', 'h6.31'] },
      misses: [
        { when: p => p.marks.length === 1, msg: 'The double bond holds two hydrogens, and each splits the other. Mark both.' },
        { when: p => p.marks.some(m => ['h3.84', 'h3.8'].includes(m)), msg: 'A signal of one line comes from hydrogens with no neighbors. These two split each other.' },
        { when: p => p.marks.includes('h7.47') && p.marks.includes('h6.9'), msg: 'Those two do split each other, but by 8.7 Hz. That is the spacing of neighbors on a benzene ring.' },
        { when: () => true, msg: 'Those two have different spacings, so they do not split each other.' }
      ],
      hints: ['Look at the spacing printed under each signal of two lines.', 'Compare the spacings and pair up the signals that have the same one.', 'The two hydrogens of the double bond are on opposite sides of it, so find that row in the table.'],
      reward: { text: 'Both are split by 16 Hz, the size for hydrogens on opposite sides of a double bond. The pair with 8.7 Hz is on the ring.' },
      slips: [{ payload: { marks: ['h7.47', 'h6.9'] } }, { payload: { marks: ['h7.65', 'h7.47'] } }, { payload: { marks: ['h7.65'] } }]
    },
    {
      idea: 'spacing', title: 'Where on the Ring?', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      spectrum: { of: 'COC1=CC=C(Br)C=C1', hz: true, tables: ['j', 'h1'], h1: [[7.37, 'C4 C6', { j: 8.9 }], [6.78, 'C3 C7', { j: 8.9 }], [3.77, 'C1']] },
      mols: { a: 'COC1=C(Br)C=CC=C1', b: 'COC1=CC=C(Br)C=C1', c: 'COC1=CC(Br)=CC=C1' },
      prompt: 'Which isomer gives this $\\ce{^{1}H}$ spectrum?',
      answer: { sites: ['b.C1'] },
      misses: [{ when: () => true, msg: 'The four ring hydrogens of that one are all different, so they would give four signals.' }],
      hints: ['Look at how many signals the ring gives, and at the area of each.', 'Compare the ring hydrogens of each isomer for ones that match.', 'Two signals of two hydrogens that split each other mean two matching pairs of ortho neighbors.'],
      reward: { text: 'Only the para isomer has a mirror line through both groups. Its ring gives two signals of area 2, each split in two by the other. This pattern is the usual sign of para groups.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }]
    },
    {
      idea: 'spacing', title: 'Which Side of the Double Bond?', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      spectrum: { of: Z, hz: true, tables: ['j'], h1: [[7.58, 'C6 C10', { mixed: true }], [7.34, 'C7 C8 C9', { mixed: true }], [6.95, 'C4', { j: 12.6 }], [5.95, 'C3', { j: 12.6 }], [3.7, 'C1']] },
      mols: { a: E, b: 'C=C(C(=O)OC)C1=CC=CC=C1', c: Z },
      prompt: 'Which isomer gives this $\\ce{^{1}H}$ spectrum?',
      answer: { sites: ['c.C1'], exact: true },
      misses: [{ when: p => p.sites[0] === 'a.C1', msg: 'Its two hydrogens on the double bond are on opposite sides. They would split each other by about 16 Hz.' }, { when: () => true, msg: 'Its two hydrogens are on the same carbon of the double bond. Such a pair splits by less than 3 Hz.' }],
      hints: ['Look at the two signals of area 1 and their spacing.', 'Compare that spacing with the two rows for a double bond in the table.', 'Then find the drawing whose two hydrogens are placed that way.'],
      reward: { text: 'A spacing of 12.6 Hz fits hydrogens on the same side, so this is the Z isomer. The E isomer shows 16 Hz. Few other methods tell the two apart so quickly.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }]
    },
    {
      idea: 'place', title: 'Seven Lines at 4.99', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      spectrum: { of: 'CC(=O)OC(C)C', tables: ['h1'], h1: [[4.99, 'C3', { j: 6.3 }], [2.02, 'C1'], [1.23, 'C4 C5', { j: 6.3 }]] },
      mols: { a: 'COC(=O)C(C)C', b: 'CC(=O)OCCC', c: 'CC(=O)OC(C)C', d: 'CCOC(=O)CC' },
      prompt: 'All four are $\\ce{C5H10O2}$. Which one gives this $\\ce{^{1}H}$ spectrum?',
      answer: { sites: ['c.C1'] },
      misses: [{ when: { site: 'a.C1' }, msg: 'The lines and areas fit. But there the hydrogen with seven lines is beside a carbonyl, and it would stand near 2.5.' }, { when: () => true, msg: 'No hydrogen in that one has six matching neighbors, so nothing would show seven lines.' }],
      hints: ['Look first for the molecules that can give seven lines.', 'Compare what is joined to the carbon that holds that hydrogen in each of them.', 'Use the table to decide which neighbor puts a signal at 4.99.'],
      reward: { text: 'Seven lines left two molecules. The place, 4.99, puts that hydrogen on a carbon joined to oxygen. Lines say who the neighbors are, and place says what atoms are near.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }, { payload: { sites: ['d.C1'] } }]
    }
  ]
};
