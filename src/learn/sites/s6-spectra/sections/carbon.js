/**
 * Section 3, Carbon-13 NMR. Chemical shifts in ppm, in CDCl3 or neat, from nmrshiftdb2 (measured spectra) and rounded to 0.1. The solvent's own
 * signal at 77 is left off the sheets, and so is any splitting by hydrogen, as in a routine decoupled spectrum.
 */
const has = re => p => p.sites.some(s => re.test(s));

export default {
  id: 'carbon',
  stages: [
    {
      idea: 'equiv', title: 'The Carbon Without a Match', kind: 'pick', touch: ['atom'], one: true, view: 'drawing', panel: 'spectrum',
      lead: [
        { text: 'The nucleus of $\\ce{^{13}C}$ is a tiny magnet. Held in a strong magnetic field, it absorbs radio waves at one exact frequency. Measuring those frequencies is **NMR**, nuclear magnetic resonance.', mols: { m: 'CCCCC' }, view: 'drawing' },
        { text: 'Each signal has a place on the sheet, its **chemical shift**, in parts per million. Carbons that a symmetry of the molecule exchanges give one signal together. Five carbons give three signals here.', mols: { m: 'CCCCC' }, view: 'drawing', mark: { 'm.C1': '13.8', 'm.C2': '22.6', 'm.C3': '34.5', 'm.C4': '22.6', 'm.C5': '13.8' }, panel: 'spectrum', spectrum: { of: 'CCCCC', c13: [[13.8, 'C1 C5'], [22.6, 'C2 C4'], [34.5, 'C3']] } }
      ],
      spectrum: { of: 'CCCCCCC', c13: [[14.1, 'C1 C7'], [23.0, 'C2 C6'], [29.5, 'C4'], [32.3, 'C3 C5']] },
      mols: { a: 'CCCCCCC' },
      prompt: 'These seven carbons give four signals. Mark the one carbon that has a signal to itself.',
      answer: { sites: ['a.C4'] },
      misses: [{ when: has(/C[17]$/), msg: 'That carbon is at one end of the chain, and there is another end just like it.' }, { when: () => true, msg: 'Count the carbons on each side of that one. Another carbon has the same count the other way round.' }],
      hints: ['Look for a way to turn the chain round so that it lands on itself.', 'Compare each carbon with the one it lands on.', 'Only a carbon that stays in place has no match.'],
      reward: { text: 'Turned end for end, the chain lands on itself, and only the middle carbon stays where it was. The other six pair up in three signals.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C3'] } }]
    },
    {
      idea: 'equiv', title: 'Matching Places in a Ring', kind: 'pick', touch: ['atom'], view: 'drawing', panelAfter: 'spectrum',
      spectrum: { of: 'CC1CCCCC1', c13: [[22.7, 'C1'], [26.3, 'C5'], [26.6, 'C4 C6'], [33.1, 'C2'], [35.8, 'C3 C7']] },
      mols: { a: 'CC1CCCCC1' },
      prompt: 'Mark every carbon that shares its signal with another carbon.',
      answer: { sites: ['a.C3', 'a.C4', 'a.C6', 'a.C7'] },
      misses: [
        { when: has(/C1$/), msg: 'The carbon outside the ring is the only one of its kind.' },
        { when: has(/C2$/), msg: 'The ring carbon that holds the $\\ce{CH3}$ has no match. It is the only one with three carbons on it.' },
        { when: has(/C5$/), msg: 'The carbon straight across the ring from the $\\ce{CH3}$ group lies on the mirror line, so it matches only itself.' },
        { when: () => true, msg: 'Those do match each other, but there is another pair.' }
      ],
      hints: ['Look for a line that cuts the ring into two halves that are mirror images.', 'Compare the carbons on the two sides of that line.', 'A carbon on the line itself is its own mirror image, so it has no partner.'],
      reward: { text: 'The mirror line runs through three carbons, which have a signal each. The other four make two pairs. Seven carbons give five signals.' },
      slips: [{ payload: { sites: ['a.C3', 'a.C7'] } }, { payload: { sites: ['a.C3', 'a.C4', 'a.C5', 'a.C6', 'a.C7'] } }, { payload: { sites: ['a.C1', 'a.C3', 'a.C7'] } }]
    },
    {
      idea: 'equiv', title: 'Count the Signals', kind: 'number', view: 'drawing', panelAfter: 'spectrum', unit: 'signals',
      spectrum: { of: 'COC1=CC=C(C)C=C1', c13: [[20.4, 'C6'], [55.3, 'C1'], [113.9, 'C3 C8'], [129.5, 'C5'], [129.9, 'C4 C7'], [157.8, 'C2']] },
      mols: { a: 'COC1=CC=C(C)C=C1' },
      prompt: 'How many signals does this molecule give in its $\\ce{^{13}C}$ spectrum?',
      answer: { value: 6 },
      misses: [
        { when: { value: 8 }, msg: 'That is every carbon counted once. Some of them match.' },
        { when: { value: 4 }, msg: 'That is the ring alone. The two carbons outside it have signals too.' },
        { when: { value: 5 }, msg: 'One is missing. The two groups on the ring are different, so the two ring carbons that hold them are different too.' },
        { when: () => true, msg: 'Draw the mirror line through both groups, then count the carbons on it and the pairs beside it.' }
      ],
      hints: ['Look for the mirror line of the molecule.', 'Compare the ring carbons above and below that line.', 'Count each carbon on the line once and each mirrored pair once.'],
      reward: { text: 'Four carbons lie on the mirror line and give a signal each. The other four are two pairs. The pairs give taller signals.' },
      slips: [{ payload: { value: 8 } }, { payload: { value: 5 } }, { payload: { value: 4 } }]
    },
    {
      idea: 'equiv', title: 'Three Isomers, One Sheet', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      spectrum: { of: 'CC1=CC(C)=CC=C1', c13: [[21.3, 'C1 C5'], [126.3, 'C6 C8'], [128.3, 'C7'], [130.0, 'C3'], [137.6, 'C2 C4']] },
      mols: { a: 'CC1=CC=C(C)C=C1', b: 'CC1=C(C)C=CC=C1', c: 'CC1=CC(C)=CC=C1' },
      prompt: 'Which isomer gives this $\\ce{^{13}C}$ spectrum?',
      answer: { sites: ['c.C1'] },
      misses: [{ when: { site: 'a.C1' }, msg: 'That one has two mirror lines, so its ring has only two kinds of carbon. It gives three signals.' }, { when: () => true, msg: 'Its mirror line passes between the two groups, so its ring carbons are three pairs. It gives four signals.' }],
      hints: ['Look at how many signals stand between 120 and 140.', 'Compare the number of kinds of ring carbon in each isomer.', 'Find each mirror line, and see whether it passes through carbons or between them.'],
      reward: { text: 'Five signals: one for both $\\ce{CH3}$ groups, and four for the ring. The ortho isomer gives four and the para isomer gives three.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }]
    },
    {
      idea: 'poor', title: 'Which Way Is Left?', kind: 'rank', touch: ['atom'], view: 'drawing', panel: 'spectrum',
      lead: [{ text: 'Electrons circling a nucleus shield it from part of the field. An electronegative atom draws electrons away from the carbons near it. A nucleus with fewer electrons around it stands at a higher chemical shift, further left.', mols: { m: 'CCO' }, view: 'drawing', mark: { 'm.C1': '18.1', 'm.C2': '57.8' }, panel: 'spectrum', spectrum: { of: 'CCO', c13: [[18.1, 'C1'], [57.8, 'C2']] } }],
      spectrum: { of: 'CCCCO', c13: [[13.6, 'C1'], [19.1, 'C2'], [35.0, 'C3'], [61.4, 'C4']] },
      mols: { a: 'CCCCO' },
      prompt: 'Tap the four carbons in the order their signals stand on the sheet, from left to right.',
      answer: { sites: ['a.C4', 'a.C3', 'a.C2', 'a.C1'] },
      misses: [{ when: { first: 'a.C1' }, msg: 'That carbon is farthest from oxygen, so it is shielded most. Its signal is at the right.' }, { when: p => p.sites[0] !== 'a.C4', msg: 'The leftmost signal stands far from the others. It belongs to the carbon that oxygen pulls on directly.' }, { when: () => true, msg: 'The first one is right. The pull gets weaker with every bond, so take the rest in order of distance.' }],
      hints: ['Look for the most electronegative atom in the molecule.', 'Compare how many bonds away from it each carbon is.', 'The strongest pull leaves the fewest electrons and gives the highest chemical shift.'],
      reward: { text: 'The shifts fall from 61.4 to 13.6 along the chain. Oxygen\'s pull is strong on the carbon beside it and fades with distance.' },
      slips: [{ payload: { sites: ['a.C1', 'a.C2', 'a.C3', 'a.C4'] } }, { payload: { sites: ['a.C4', 'a.C2', 'a.C3', 'a.C1'] } }, { payload: { sites: ['a.C3', 'a.C4', 'a.C2', 'a.C1'] } }]
    },
    {
      idea: 'poor', title: 'A Signal out of Range', kind: 'arrows', view: 'drawing', panel: 'spectrum',
      spectrum: { of: 'C=COCC', tables: ['c13'], c13: [[14.6, 'C4'], [63.6, 'C3'], [86.4, 'C1'], [151.9, 'C2']] },
      mols: { a: 'C=COCC' },
      prompt: 'The end carbon of this double bond stands at 86, not above 100. Draw the arrows that show where its extra electrons come from.',
      answer: { steps: [[{ from: 'a.O1:lp', to: 'a.C2-a.O1' }, { from: 'a.C1-a.C2', to: 'a.C1' }]] },
      misses: [
        { when: p => p.arrows.some(a => a.from === 'a.C1-a.C2' && a.to === 'a.C2'), msg: 'That takes electrons away from the end carbon. It would then stand further left.' },
        { when: p => p.arrows.length === 1 && p.arrows[0].from.includes('lp'), msg: 'That pair can come in, but the carbon it reaches would then have five bonds. Another pair has to move on.' }
      ],
      hints: ['Look for an atom beside the double bond that has a lone pair.', 'Compare this with how oxygen shares a pair in an ester.', 'The lone pair makes a new double bond, and the old one becomes a lone pair on the end carbon.'],
      reward: { text: 'Oxygen shares a lone pair through the double bond, so the end carbon is electron-rich and well shielded. Its neighbor, joined to oxygen, stands at 151.9.' },
      slips: [{ payload: { arrows: [{ from: 'a.C1-a.C2', to: 'a.C2' }] } }, { payload: { arrows: [{ from: 'a.O1:lp', to: 'a.C2-a.O1' }] } }]
    },
    {
      idea: 'poor', title: 'Two Carbonyls', kind: 'pick', touch: ['atom'], one: true, view: 'drawing', panel: 'spectrum',
      spectrum: { of: 'CC(=O)CCC(=O)OC', tables: ['c13'], c13: [[27.8, 'C4'], [29.7, 'C1'], [37.9, 'C3'], [51.6, 'C6'], [173.2, 'C5'], [206.5, 'C2']] },
      mols: { a: 'CC(=O)CCC(=O)OC' },
      prompt: 'Mark the carbon that gives the signal at 206.5.',
      answer: { sites: ['a.C2'] },
      misses: [{ when: { site: 'a.C5' }, msg: 'That carbonyl carbon has a second oxygen, which shares a lone pair with it. It is shielded more, and stands at 173.' }, { when: { site: 'a.C6' }, msg: 'That carbon is on oxygen, but by a single bond. Those stand between 50 and 90.' }, { when: () => true, msg: 'Signals above 160 come from the carbon of a $\\ce{C=O}$ group.' }],
      hints: ['Look in the table for the range that holds 206.5.', 'Compare what else is joined to each of the two carbonyl carbons.', 'A neighbor that shares a lone pair puts electrons back on the carbon.'],
      reward: { text: 'The ketone carbon is the poorest in electrons. In the ester, the second oxygen gives some back through resonance, which moves that signal right by more than 30.' },
      slips: [{ payload: { sites: ['a.C5'] } }, { payload: { sites: ['a.C6'] } }, { payload: { sites: ['a.C3'] } }]
    },
    {
      idea: 'groups', title: 'Infrared and Carbon Together', kind: 'pick', touch: ['molecule'], one: true, view: 'drawing', panel: 'spectrum', stack: 'fit',
      spectrum: { of: 'O=C1CCCC1', open: 'ir', tables: ['ir', 'c13'], ir: { bands: [[2966, 0.8, 20], [2882, 0.5], [1745, 0.96, 14], [1406, 0.5], [1151, 0.72]] }, c13: [[23.4, 'C3 C4'], [38.2, 'C2 C5'], [219.1, 'C1']] },
      mols: { a: 'CC(=O)C1CC1', b: 'O=C1CCCC1', c: 'OC1CCC=C1', d: 'C1CC=COC1' },
      prompt: 'All four are $\\ce{C5H8O}$. Which one gives both of these spectra?',
      answer: { sites: ['b.O1'] },
      misses: [{ when: { site: 'a.C1' }, msg: 'That one has a carbonyl, but its carbons are of four kinds. The sheet shows three signals.' }, { when: { site: 'c.O1' }, msg: 'That one has an $\\ce{O-H}$ bond and no carbonyl. The infrared sheet shows the opposite.' }, { when: () => true, msg: 'That one has no carbonyl to give the dip at 1745.' }],
      hints: ['Look first at the infrared sheet for the group that is there and the group that is missing.', 'Compare the molecules that are left by how many kinds of carbon they have.', 'Three signals for five carbons means two pairs that match.'],
      reward: { text: 'The dip at 1745 leaves the two carbonyls. Three carbon signals leave the ring, whose mirror line runs through its $\\ce{C=O}$ group.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.O1'] } }, { payload: { sites: ['d.C1'] } }]
    }
  ]
};
