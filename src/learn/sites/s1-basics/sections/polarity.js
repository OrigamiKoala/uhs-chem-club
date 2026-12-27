/**
 * Section 4, Uneven Sharing: electronegativity, the charge map, and what holds molecules to each other. The map is explained on the first
 * card here, so no earlier section shows it. Boiling points at 1 atm, CRC Handbook of Chemistry and Physics.
 */
const isH = p => p.sites.some(s => /h\d+$/.test(s));
const deg = t => `$${t}\\,^\\circ\\mathrm{C}$`;

export default {
  id: 'polarity',
  stages: [
    {
      idea: 'pull', title: 'Short of Electrons', kind: 'pick', touch: ['atom'], one: true, hide: ['map'],
      lead: [
        { text: 'Two atoms that share a pair may not pull on it equally. **Electronegativity** measures the pull: fluorine 4.0, oxygen 3.4, nitrogen 3.0, chlorine 3.2, carbon 2.6, hydrogen 2.2.', mols: { m: 'CF' }, cloud: false },
        { text: 'The shared electrons spend more time near the atom that pulls harder. The colors show this: red where electrons gather, blue where they are pulled away.', mols: { m: 'CF' } }
      ],
      mols: { a: 'CCCF' },
      prompt: 'Which carbon in this molecule is shortest of electrons?',
      answer: { sites: ['a.C3'] },
      misses: [
        { when: { site: 'a.F1' }, msg: 'Fluorine pulls hardest here, so electrons gather on it. The question asks about a carbon.' },
        { when: { site: 'a.C1' }, msg: 'That carbon is two bonds away from the one that holds fluorine, so very little is pulled from it.' },
        { when: { site: 'a.C2' }, msg: 'That carbon is bonded only to carbon and hydrogen, whose pulls are close to its own.' },
        { when: isH, msg: 'That is a hydrogen. The question asks about a carbon.' }
      ],
      hints: ['Look for the atom with the highest electronegativity.', 'Compare how far each carbon is from it.', 'A shared pair is pulled away most from the carbon that shares it directly.'],
      reward: { text: 'Fluorine pulls the pair it shares with this carbon towards itself. The map is bluest here and red on fluorine.' },
      slips: [{ payload: { sites: ['a.F1'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'pull', title: 'Carbon Can Be the Rich End', kind: 'pick', touch: ['atom'], one: true, hide: ['map'],
      mols: { a: 'CCCC[Li]' },
      prompt: 'Lithium has an electronegativity of 1.0, and carbon 2.6. Which atom of this molecule is richest in electrons?',
      answer: { sites: ['a.C4'] },
      misses: [
        { when: { site: 'a.Li1' }, msg: 'The higher number pulls harder. Lithium has the lower one, so the shared pair is pulled away from it.' },
        { when: isH, msg: 'Hydrogen pulls a little less than carbon, so it does not gather electrons here.' },
        { when: p => /\.C[123]$/.test(p.sites[0]), msg: 'That carbon is bonded only to carbon and hydrogen. Look for a bond whose two atoms differ more.' }
      ],
      hints: ['Look for the bond between the two atoms that differ most.', 'Compare the two electronegativities given.', 'The shared pair gathers on the atom with the higher number.'],
      reward: { text: 'Carbon pulls harder than lithium, so the pair they share gathers on this carbon. Carbon is not always the poor end of a bond.' },
      slips: [{ payload: { sites: ['a.Li1'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'pull', title: 'Two Oxygens, Four Carbons', kind: 'pick', touch: ['atom'], one: true, hide: ['map'],
      lead: [{ text: 'A carbon joined to oxygen by a double bond is a **carbonyl**. Oxygen pulls on both shared pairs.', mols: { m: 'C=O' } }],
      mols: { a: 'COCC(C)=O' },
      prompt: 'Which carbon in this molecule is shortest of electrons?',
      answer: { sites: ['a.C3'] },
      misses: [
        { when: p => ['a.C1', 'a.C2'].includes(p.sites[0]), msg: 'Oxygen pulls on that carbon through one shared pair. Another carbon here shares more with oxygen.' },
        { when: { site: 'a.C4' }, msg: 'That carbon is not bonded to an oxygen at all.' },
        { when: p => /\.O/.test(p.sites[0]), msg: 'Oxygen pulls harder than carbon, so electrons gather on it.' },
        { when: isH, msg: 'That is a hydrogen. The question asks about a carbon.' }
      ],
      hints: ['Look at which carbons are bonded to oxygen.', 'Compare how many pairs each of them shares with oxygen.', 'Every pair shared with oxygen is one more pair pulled away.'],
      reward: { text: 'The carbonyl carbon shares two pairs with oxygen, and both are pulled away from it. The other two carbons share one each.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.O2'] } }]
    },
    {
      idea: 'attract', title: 'Which Boils First?', kind: 'rank', touch: ['molecule'], stack: true,
      lead: [
        { text: 'In a liquid, molecules are held close by attraction between them. Boiling pulls them apart. No bond inside a molecule breaks, and stronger attraction means a higher boiling point.', mols: { a: 'O', b: 'O' }, place: { b: { atom: 'b.O1', to: 'a.O1h1', gap: 1.9 } }, cloud: false },
        { text: 'All molecules attract each other weakly, and more so when more of their surfaces touch. If the sharing is uneven, the red part of one also attracts the blue part of the next.', mols: { a: 'CF', b: 'CF' }, stack: true },
        { text: 'A hydrogen on oxygen, nitrogen or fluorine is very short of electrons. Its attraction to a lone pair on such an atom nearby is a **hydrogen bond**, the strongest of the three.', mols: { a: 'O', b: 'O' }, place: { b: { atom: 'b.O1', to: 'a.O1h1', gap: 1.9 } } }
      ],
      mols: { a: 'CCO', b: 'CCC', c: 'COC' }, tagsAfter: { a: deg(78), b: deg(-42), c: deg(-25) },
      prompt: 'These molecules are about the same size. Tap them in order, from the lowest boiling point to the highest.',
      answer: { sites: ['b.C1', 'c.C1', 'a.C1'] },
      misses: [
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has a hydrogen on its oxygen. Think about what that hydrogen is attracted to.' },
        { when: { first: 'c.C1' }, msg: 'The first one you tapped has an oxygen that pulls electrons towards it. One of the others shares its electrons almost evenly.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. Compare what the oxygen is bonded to in the other two.' }
      ],
      hints: ['Look at the colors of the three maps.', 'Compare what the oxygen is bonded to where there is one.', 'The molecules that attract each other least come apart at the lowest temperature.'],
      reward: { text: 'The first shares its electrons almost evenly. The second has a red and a blue part. The third has a hydrogen on oxygen, so its molecules form hydrogen bonds.' },
      slips: [{ payload: { sites: ['a.C1', 'c.C1', 'b.C1'] } }, { payload: { sites: ['c.C1', 'b.C1', 'a.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'c.C1'] } }]
    },
    {
      idea: 'attract', title: 'Only the Shape Differs', kind: 'rank', touch: ['molecule'], stack: true, view: 'space', cloud: false,
      mols: { a: 'CCC(C)C', b: 'CCCCC', c: 'CC(C)(C)C' }, tagsAfter: { a: deg(28), b: deg(36), c: deg(9.5) },
      prompt: 'These three are isomers. Tap them in order, from the lowest boiling point to the highest.',
      answer: { sites: ['c.C1', 'a.C1', 'b.C1'] },
      misses: [
        { when: { first: 'b.C1' }, msg: 'The first one you tapped is the longest. Two long molecules can lie side by side and touch all along their length.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has one branch. Another is nearly round, so it touches its neighbors in even fewer places.' },
        { when: { first: 'c.C1' }, msg: 'The first one is right. Compare how much of their surface the other two can lay against a neighbor.' }
      ],
      hints: ['Look at how long and how around each molecule is.', 'Compare how much surface two of the same kind could press together.', 'Less touching means less attraction, and less heat to pull them apart.'],
      reward: { text: 'All three hold the same atoms. The long one touches its neighbors along its whole length, and the around one touches them only at small spots.' },
      slips: [{ payload: { sites: ['b.C1', 'a.C1', 'c.C1'] } }, { payload: { sites: ['a.C1', 'c.C1', 'b.C1'] } }, { payload: { sites: ['c.C1', 'b.C1', 'a.C1'] } }]
    },
    {
      idea: 'attract', title: 'How Many Hydrogen Bonds?', kind: 'rank', touch: ['molecule'], stack: true,
      mols: { a: 'CCCN', b: 'OCCO', c: 'CCCC' }, tagsAfter: { a: deg(47), b: deg(197), c: deg(-0.5) },
      prompt: 'Again these are about the same size. Tap them in order, from the lowest boiling point to the highest.',
      answer: { sites: ['c.C1', 'a.C1', 'b.O1'] },
      misses: [
        { when: { first: 'b.O1' }, msg: 'The first one you tapped has a hydrogen on oxygen at both ends, so it can be held in two places.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has hydrogens on nitrogen. One of the others has hydrogens only on carbon.' },
        { when: { first: 'c.C1' }, msg: 'The first one is right. In the other two, count the groups that can form hydrogen bonds, and compare nitrogen with oxygen.' }
      ],
      hints: ['Look for hydrogens that sit on oxygen or nitrogen.', 'Compare how many such groups each molecule has.', 'More places to form hydrogen bonds, and a harder pull on the hydrogen, both raise the boiling point.'],
      reward: { text: 'The first forms no hydrogen bonds. The second has one group that can, and nitrogen pulls less than oxygen. The third has two $\\ce{OH}$ groups.' },
      slips: [{ payload: { sites: ['b.O1', 'a.C1', 'c.C1'] } }, { payload: { sites: ['a.C1', 'c.C1', 'b.O1'] } }, { payload: { sites: ['c.C1', 'b.O1', 'a.C1'] } }]
    },
    {
      idea: 'spread', title: 'Pulls That Cancel', kind: 'pick', touch: ['molecule'], stack: true, hide: ['map'],
      mols: { a: 'O=C=O', b: 'FCF', c: 'FC(F)(F)F' },
      prompt: 'In each molecule carbon is pulled on by its neighbors. Mark every molecule in which these pulls cancel.',
      answer: { sites: ['a.O1', 'c.F1'] },
      misses: [
        { when: p => p.sites.includes('b.F1'), msg: 'One you marked has two fluorines on one side and two hydrogens on the other. Turn it, and compare the two sides.' },
        { when: p => p.sites.length === 1, msg: 'The pulls do cancel in that one. They cancel in another one too.' }
      ],
      hints: ['Turn the molecules and look at where the pulling atoms sit round carbon.', 'Compare the two sides of each molecule.', 'Pulls cancel when equal ones are spread evenly in every direction.'],
      reward: { text: 'Two equal pulls in opposite directions cancel, and so do four equal pulls towards the corners of a tetrahedron. Two pulls on the same side do not.' },
      slips: [{ payload: { sites: ['a.O1', 'b.F1'] } }, { payload: { sites: ['a.O1'] } }]
    },
    {
      idea: 'pull', title: 'Four Carbons in Order', kind: 'rank', touch: ['atom'], hide: ['map'],
      mols: { a: 'CC(O)CC(F)(F)F' },
      prompt: 'Tap all four carbons in order, from the one shortest of electrons to the one with the most.',
      answer: { sites: ['a.C4', 'a.C2', 'a.C3', 'a.C1'] },
      misses: [
        { when: p => p.sites.some(s => !/\.C\d$/.test(s)), msg: 'One of those is not a carbon. Tap the four carbons.' },
        { when: { first: 'a.C2' }, msg: 'The first one you tapped shares one pair with oxygen. Another carbon has three neighbors that pull even harder.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped is the furthest from fluorine and is not bonded to oxygen.' },
        { when: { first: 'a.C3' }, msg: 'The first one you tapped is bonded only to carbon and hydrogen.' },
        { when: { first: 'a.C4' }, msg: 'The first one is right. Next comes a carbon bonded to an atom that pulls, and then the distance from those atoms decides.' }
      ],
      hints: ['Look at what each carbon is bonded to.', 'Compare how many strong pulls act on each carbon directly.', 'For carbons with no strong pull of their own, compare how near they are to one.'],
      reward: { text: 'Three fluorines pull on the first and one oxygen on the second. The third sits between those two, and the last has only one of them beside it.' },
      slips: [{ payload: { sites: ['a.C2', 'a.C4', 'a.C3', 'a.C1'] } }, { payload: { sites: ['a.C4', 'a.C3', 'a.C2', 'a.C1'] } }, { payload: { sites: ['a.C1', 'a.C3', 'a.C2', 'a.C4'] } }]
    }
  ]
};
