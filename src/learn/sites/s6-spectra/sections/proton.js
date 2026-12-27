/**
 * Section 4, Proton NMR: area and place. Chemical shifts in ppm, in CDCl3, from nmrshiftdb2 where it has the molecule and from standard tables
 * where it does not. The step heights are the areas times one number a sheet, as an instrument prints them. Lines are drawn as for 300 MHz.
 */
const has = re => p => p.sites.some(s => re.test(s)); const only = id => p => p.marks.length === 1 && p.marks[0] === id;

export default {
  id: 'proton',
  stages: [
    {
      idea: 'areas', title: 'How High Are the Steps?', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      lead: [
        { text: 'The nucleus of $\\ce{^{1}H}$ gives NMR signals too, between about 0 and 12 ppm. Hydrogens that match by symmetry give one signal together. Some signals are clusters of lines. For now, read a cluster as one signal.', mols: { m: 'COC1=CC=C(OC)C=C1' }, view: 'drawing', panel: 'spectrum', spectrum: { of: 'COC1=CC=C(OC)C=C1', plain: true, unit: 2.5, h1: [[3.75, 'C1 C6'], [6.83, 'C3 C4 C7 C8']] } },
        { text: 'The area under a signal is proportional to the number of hydrogens that give it. The instrument draws a line that climbs over each signal by its area, and prints the height. That is **integration**.', mols: { m: 'COC1=CC=C(OC)C=C1' }, view: 'drawing', mark: { 'm.C1': '3 H', 'm.C6': '3 H', 'm.C3': 'H', 'm.C4': 'H', 'm.C7': 'H', 'm.C8': 'H' }, panel: 'spectrum', spectrum: { of: 'COC1=CC=C(OC)C=C1', plain: true, steps: true, unit: 2.5, h1: [[3.75, 'C1 C6'], [6.83, 'C3 C4 C7 C8']] } },
        { text: 'The heights are only in proportion. Here 10.0 and 15.0 say two to three. Four and six hydrogens fit, and so would two and three.', panel: 'spectrum', spectrum: { of: 'COC1=CC=C(OC)C=C1', plain: true, steps: true, unit: 2.5, h1: [[3.75, 'C1 C6'], [6.83, 'C3 C4 C7 C8']] } }
      ],
      spectrum: { of: 'CC(C)(C)OC', plain: true, steps: true, unit: 4.5, top: 5, h1: [[3.21, 'C5'], [1.19, 'C1 C3 C4']] },
      mols: { a: 'COCCOC', b: 'CC(C)(C)OC', c: 'CCOCC' },
      prompt: 'Which molecule gives this $\\ce{^{1}H}$ spectrum?',
      answer: { sites: ['b.C1'] },
      misses: [{ when: { site: 'a.C1' }, msg: 'Its two kinds of hydrogen number 6 and 4. That ratio is one and a half to one, not three to one.' }, { when: () => true, msg: 'Its two kinds of hydrogen number 6 and 4. The steps on the sheet are three to one.' }],
      hints: ['Look at the two numbers printed under the signals.', 'Compare their ratio with the numbers of hydrogens of each kind in the drawings.', 'Divide the larger step by the smaller one before you count.'],
      reward: { text: 'The step of 40.5 is three times the step of 13.5. That fits nine hydrogens on three matching carbons, and three on the carbon beside oxygen.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }]
    },
    {
      idea: 'areas', title: 'The Smallest Step', kind: 'pick', touch: ['atom'], one: true, view: 'drawing', panel: 'spectrum',
      spectrum: { of: 'COCC(C)=O', plain: true, steps: true, unit: 3.1, h1: [[4.02, 'C2'], [3.42, 'C1'], [2.15, 'C4']] },
      mols: { a: 'COCC(C)=O' },
      prompt: 'Mark the carbon whose hydrogens give the signal at 4.02.',
      answer: { sites: ['a.C2'] },
      misses: [{ when: { site: 'a.C3' }, msg: 'That carbon has no hydrogens, so it gives no signal here.' }, { when: has(/C[14]$/), msg: 'That carbon holds three hydrogens, so its step would be one of the two that are 9.3 high.' }, { when: () => true, msg: 'That is oxygen. It holds no hydrogen here.' }],
      hints: ['Look at the three step heights printed under the signals.', 'Compare them: two are equal, and one is smaller.', 'The step at 4.02 is two thirds of the others, so think of two hydrogens beside groups of three.'],
      reward: { text: 'The steps are $2 : 3 : 3$. Only the carbon between oxygen and the carbonyl holds two hydrogens.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C4'] } }, { payload: { sites: ['a.C3'] } }]
    },
    {
      idea: 'areas', title: 'Four Signals from Three Carbons', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      spectrum: { of: 'CC(Br)CBr', plain: true, apart: true, steps: true, unit: 5, top: 5, h1: [[4.26, 'C2', { blur: 22 }], [3.85, 'C3h1', { j: [[1, 10.2], [1, 4.5]] }], [3.55, 'C3h2', { j: [[1, 10.2], [1, 10]] }], [1.83, 'C1', { j: 6.6 }]] },
      mols: { a: 'BrCCCBr', b: 'CC(Br)CBr', c: 'CCC(Br)Br' },
      prompt: 'All three are $\\ce{C3H6Br2}$. Which one gives this $\\ce{^{1}H}$ spectrum?',
      answer: { sites: ['b.C1'] },
      misses: [{ when: { site: 'a.Br1' }, msg: 'That one has a mirror line. It gives two signals, with four hydrogens and two.' }, { when: () => true, msg: 'That one has sets of 3, 2 and 1. The two hydrogens of its $\\ce{CH2}$ are mirror images of each other, so they match.' }],
      hints: ['Look at the steps and turn them into numbers of hydrogens.', 'Compare the two hydrogens on each $\\ce{CH2}$: do they have the same surroundings?', 'Beside a stereocenter, the two hydrogens of a $\\ce{CH2}$ never have quite the same surroundings.'],
      reward: { text: 'The steps say 1, 1, 1 and 3. The $\\ce{CH2}$ beside the stereocenter gives two signals. No mirror or turn exchanges its two hydrogens, so they do not match.' },
      slips: [{ payload: { sites: ['a.Br1'] } }, { payload: { sites: ['c.C1'] } }]
    },
    {
      idea: 'place', title: 'Two Signals of Three', kind: 'spectrum',
      lead: [{ text: 'Hydrogens follow the same rule as carbons. An electronegative atom near by leaves fewer electrons round them, so their signal stands further left. The table lists where the common kinds stand.', panel: 'spectrum', spectrum: { tables: ['h1'] } }],
      spectrum: { of: 'CCC(=O)OC', plain: true, tables: ['h1'], h1: [[3.67, 'C4'], [2.32, 'C2', { j: 7.5 }], [1.14, 'C1', { j: 7.5 }]] },
      mols: { a: 'CCC(=O)OC' }, view: 'drawing',
      prompt: 'Two signals have an area of 3. Mark the one from the carbon joined to oxygen.',
      answer: { marks: ['h3.67'] },
      misses: [{ when: only('h1.14'), msg: 'That one stands where a carbon with only $\\ce{C}$ and $\\ce{H}$ beside it would. Oxygen moves a signal further left.' }, { when: () => true, msg: 'The area under that signal is 2.' }],
      hints: ['Look for the two signals with a 3 under them.', 'Compare their places with the ranges in the table.', 'Oxygen draws electrons away, and fewer electrons mean a higher chemical shift.'],
      reward: { text: 'It stands at 3.67, in the range for hydrogens on a carbon with $\\ce{O}$. The carbon of the other $\\ce{CH3}$ is three bonds from the nearest oxygen.' },
      slips: [{ payload: { marks: ['h1.14'] } }, { payload: { marks: ['h2.32'] } }]
    },
    {
      idea: 'place', title: 'Two Sides of a Ring', kind: 'pick', touch: ['atom'], view: 'drawing', panel: 'spectrum',
      spectrum: { of: 'COC1=CC=C(C=C1)[N+](=O)[O-]', plain: true, tables: ['h1'], h1: [[8.2, 'C4 C6', { j: 9.2 }], [6.96, 'C3 C7', { j: 9.2 }], [3.91, 'C1']] },
      mols: { a: 'COC1=CC=C(C=C1)[N+](=O)[O-]' },
      prompt: 'Mark the two ring carbons whose hydrogens give the signal at 8.20.',
      answer: { sites: ['a.C4', 'a.C6'] },
      misses: [{ when: has(/C[37]$/), msg: 'Oxygen shares a lone pair with the ring, and it puts electrons on that carbon. Its hydrogen is shielded more, at 6.96.' }, { when: has(/C[25]$/), msg: 'That ring carbon holds a group, not a hydrogen.' }, { when: p => p.sites.length === 1, msg: 'That is one of them. The mirror line gives it a partner.' }, { when: () => true, msg: 'Mark carbons in the ring that hold a hydrogen.' }],
      hints: ['Look for the ring carbons that hold a hydrogen, and sort them into two pairs.', 'Compare what the group with nitrogen does to the ring with what the oxygen of the other group does.', 'The higher shift belongs to the pair with fewer electrons around it.'],
      reward: { text: 'The $\\ce{NO2}$ group draws electrons out of the ring and leaves the carbons beside it poorest. The oxygen on the other side gives electrons and moves its neighbors to the right.' },
      slips: [{ payload: { sites: ['a.C3', 'a.C7'] } }, { payload: { sites: ['a.C4'] } }, { payload: { sites: ['a.C2', 'a.C5'] } }]
    },
    {
      idea: 'place', title: 'Far to the Left', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      spectrum: { of: 'CC(C)C=O', plain: true, tables: ['h1'], h1: [[9.63, 'C4', { j: 1.2 }], [2.45, 'C2', { j: [[6, 7], [1, 1.2]] }], [1.12, 'C1 C3']] },
      mols: { a: 'CCCC=O', b: 'CCC(C)=O', c: 'CC(C)C=O', d: 'C=CCCO' },
      prompt: 'All four are $\\ce{C4H8O}$. Which one gives this $\\ce{^{1}H}$ spectrum?',
      answer: { sites: ['c.C1'] },
      misses: [{ when: { site: 'a.C1' }, msg: 'That one has the $\\ce{CH=O}$ hydrogen, but its others come in sets of 3, 2 and 2.' }, { when: () => true, msg: 'No hydrogen in that one would stand at 9.63. Look in the table for what does.' }],
      hints: ['Look in the table for the range that holds 9.63.', 'Compare the areas on the sheet with the sets of hydrogens in the molecules that are left.', 'An area of 6 means two $\\ce{CH3}$ groups that match.'],
      reward: { text: 'The signal at 9.63 is the hydrogen on a carbonyl carbon, so this is an aldehyde. The area of 6 is a pair of matching $\\ce{CH3}$ groups.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }, { payload: { sites: ['d.C1'] } }]
    },
    {
      idea: 'place', title: 'Shaken with Heavy Water', kind: 'spectrum',
      lead: [{ text: 'A hydrogen on oxygen or nitrogen passes from molecule to molecule all the time. Shaken with heavy water, $\\ce{D2O}$, it is soon replaced by deuterium, $\\ce{D}$, which gives no signal here. Hydrogens on carbon stay.', mols: { m: 'CCO' }, view: 'drawing' }],
      spectrum: { of: 'CC(O)C1=CC=CC=C1', plain: true, tables: ['h1'], h1: [[7.33, 'C4 C5 C6 C7 C8', { mixed: true }], [4.87, 'C2', { j: 6.5 }], [2.1, 'O1'], [1.47, 'C1', { j: 6.5 }]] },
      mols: { a: 'CC(O)C1=CC=CC=C1' }, view: 'drawing',
      prompt: 'The sample is shaken with $\\ce{D2O}$. Mark the signal that disappears.',
      answer: { marks: ['h2.1'] },
      misses: [{ when: only('h4.87'), msg: 'That hydrogen is beside oxygen, but it is on carbon. It stands left because oxygen pulls on that carbon.' }, { when: only('h1.47'), msg: 'That signal has an area of 3. Only one hydrogen here can be exchanged.' }, { when: () => true, msg: 'Those five hydrogens are on the ring, and hydrogens on carbon stay.' }],
      hints: ['Look at the drawing for the hydrogen that is not on carbon.', 'Compare the two signals with an area of 1.', 'A hydrogen on a carbon that holds oxygen stands between 3.2 and 5.0, so decide which signal is left.'],
      reward: { text: 'It is the hydrogen on oxygen, at 2.10. Its place changes with the amount of hydrogen bonding, so exchange with heavy water is the surest way to find it.' },
      slips: [{ payload: { marks: ['h4.87'] } }, { payload: { marks: ['h1.47'] } }, { payload: { marks: ['h7.33'] } }]
    },
    {
      idea: 'equiv', title: 'Only Two Signals', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      spectrum: { of: 'CC1=CC(C)=CC(C)=C1', plain: true, letters: false, tables: ['h1', 'c13'], open: 'h1', h1: [[6.78, 'C3 C6 C9'], [2.26, 'C1 C5 C8']], c13: [[21.2, 'C1 C5 C8'], [127.2, 'C3 C6 C9'], [137.6, 'C2 C4 C7']] },
      mols: { a: 'CCCC1=CC=CC=C1', b: 'CC1=CC=C(C)C(C)=C1', c: 'CC1=C(C)C(C)=CC=C1', d: 'CC1=CC(C)=CC(C)=C1' },
      prompt: 'All four are $\\ce{C9H12}$. Which one gives both of these spectra?',
      answer: { sites: ['d.C1'] },
      misses: [{ when: { site: 'c.C1' }, msg: 'Its middle $\\ce{CH3}$ is different from the outer two, so it gives more signals than two.' }, { when: { site: 'b.C1' }, msg: 'None of its three $\\ce{CH3}$ groups match. It would give nine carbon signals.' }, { when: () => true, msg: 'Its chain alone would give three hydrogen signals.' }],
      hints: ['Look at how few signals there are on both sheets.', 'Compare the molecules by how many ways each can be turned or reflected on to itself.', 'Nine hydrogens in one signal means three $\\ce{CH3}$ groups that all match.'],
      reward: { text: 'Turning the ring by a third lands it on itself. That leaves three kinds of carbon and two kinds of hydrogen, for nine carbons and twelve hydrogens.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }, { payload: { sites: ['c.C1'] } }]
    }
  ]
};
