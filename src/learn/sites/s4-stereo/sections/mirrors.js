/** Section 1, Mirror Images: chiral molecules, stereocenters, and the names R and S. A wedge is first used, and explained, in stage 8. */
const D = 'drawing';
const has = ids => p => p.sites.some(s => ids.includes(s));

export default {
  id: 'mirrors',
  stages: [
    {
      idea: 'image', title: 'Find the Same Molecule', kind: 'pick', hide: ['pairs'], touch: ['molecule'], one: true, stack: true, loose: true, cloud: false,
      lead: [
        { text: 'A mirror stands between this molecule and its image. Drag either one to turn it. No turn makes the two match.', mols: { a: 'C[C@H](N)C(=O)O' }, mirror: 'b', loose: true, cloud: false },
        { text: 'Your hands do the same: the left is the image of the right, and turning one never gives the other. A molecule that does not match its mirror image is **chiral**.', mols: { a: 'C[C@H](N)C(=O)O' }, mirror: 'b', loose: true, cloud: false },
        { text: 'So the two are different molecules, although every atom has the same neighbors in both. They are a pair of **enantiomers**.', mols: { a: 'C[C@H](N)C(=O)O' }, mirror: 'b', loose: true, cloud: false }
      ],
      mols: { a: '[C@H](F)(Cl)Br', b: '[C@@H](F)(Cl)Br', c: '[C@H](F)(Cl)Br' }, turns: { b: [40, 25], c: [150, -40] }, tags: { a: 'the top molecule', b: '1', c: '2' },
      prompt: 'Which of the two lower molecules is the same as the top one?',
      answer: { sites: ['c.C1'], exact: true },
      misses: [
        { when: has(['b.C1']), msg: 'Turn that one until its hydrogen and its fluorine stand as they do at the top. Chlorine and bromine have then changed places.' },
        { when: has(['a.C1']), msg: 'That is the top molecule itself. Compare it with the two below.' }
      ],
      hints: ['Look at one atom first, and turn each molecule until that atom points the same way in all three.', 'Compare where the other three atoms stand once the first one agrees.', 'Two molecules are the same only if all four atoms agree at once.'],
      reward: { text: 'A turn carried all four atoms onto the top molecule. In the other one, two atoms are always left in each other\'s place, so the two are enantiomers.' },
      slips: [{ payload: { sites: ['b.C1'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'image', title: 'One Matches Its Image', kind: 'pick', hide: ['pairs'], touch: ['molecule'], one: true, stack: true, loose: true, cloud: false,
      mols: { a: 'C[C@H](O)CC', b: 'CC(C)Br', c: 'C[C@H](Cl)Br' }, after: { mols: { a: 'CC(C)Br' }, mirror: 'b', loose: true, cloud: false },
      prompt: 'Two of these molecules are chiral. Which one matches its mirror image?',
      answer: { sites: ['b.C1'] },
      misses: [
        { when: has(['a.C1']), msg: 'The carbon that holds oxygen has four groups there, and no two are alike. A mirror swaps two of them, and no turn brings them back.' },
        { when: has(['c.C1']), msg: 'Hydrogen, carbon, chlorine and bromine all stand around one carbon there. In the image two of them have changed places.' }
      ],
      hints: ['Look at the four groups around the middle carbon of each molecule.', 'Compare those four groups with each other.', 'If two groups are alike, it makes no difference when a mirror swaps them.'],
      reward: { text: 'Two of the four groups here are the same, so the image can be turned until it matches. This molecule is not chiral.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }]
    },
    {
      idea: 'center', title: 'Four Different Groups', kind: 'pick', touch: ['atom'], one: true, view: D, cloud: false,
      lead: [
        { text: 'A carbon that holds four different groups is a **stereocenter**. A molecule with one stereocenter is always chiral. This one holds $\\ce{H}$, $\\ce{CH3}$, $\\ce{Cl}$ and $\\ce{Br}$.', mols: { a: 'C[C@H](Cl)Br' }, cloud: false },
        { text: 'A group is everything that hangs on one bond, not only its first atom. The two groups beside this oxygen both begin with carbon, but one is $\\ce{CH3}$ and the other is $\\ce{CH2CH3}$.', mols: { a: 'CCOC' }, view: D }
      ],
      mols: { a: 'CC(O)CC' }, after: { mols: { a: 'C[C@H](O)CC' }, cloud: false },
      prompt: 'Which carbon in this molecule is a stereocenter?',
      answer: { sites: ['a.C2'] },
      misses: [
        { when: has(['a.C3']), msg: 'Only two lines meet at that corner, so it holds two hydrogens. Two of its groups are alike.' },
        { when: has(['a.C1', 'a.C4']), msg: 'That is a free end, so it holds three hydrogens. Three of its groups are alike.' },
        { when: has(['a.O1']), msg: 'That is an oxygen with two bonds. A stereocenter holds four groups.' }
      ],
      hints: ['Look at how many lines meet at each carbon, and work out its hydrogens.', 'Compare the four groups on each carbon two at a time.', 'A carbon with two or three hydrogens always has groups that are alike.'],
      reward: { text: 'This carbon holds hydrogen, an $\\ce{OH}$ group, one carbon on one side and two on the other. No two are alike.' },
      slips: [{ payload: { sites: ['a.C3'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'center', title: 'Around the Ring', kind: 'pick', touch: ['atom'], one: true, view: D, cloud: false,
      lead: [{ text: 'In a ring, two of a carbon\'s groups are the two ways round. Walk both from the carbon that holds $\\ce{CH3}$: here you meet the same atoms in the same order, so those two groups are alike.', mols: { a: 'CC1CCCC1' }, view: D }],
      mols: { a: 'CC1CCCCC1=O' }, after: { mols: { a: 'C[C@H]1CCCCC1=O' }, cloud: false },
      prompt: 'Which carbon in this molecule is a stereocenter?',
      answer: { sites: ['a.C2'] },
      misses: [
        { when: has(['a.C7']), msg: 'That carbon has a double bond, so it holds three groups, not four.' },
        { when: has(['a.C3', 'a.C4', 'a.C5', 'a.C6']), msg: 'That corner has two lines, so it holds two hydrogens. Two of its groups are alike.' },
        { when: has(['a.C1']), msg: 'That is a free end with three hydrogens.' }
      ],
      hints: ['Look for a carbon that holds exactly one hydrogen.', 'Compare what you meet first on each way around the ring from there.', 'The two ways round count as different groups as soon as they differ anywhere.'],
      reward: { text: 'One way round meets the carbonyl first and the other meets a $\\ce{CH2}$. With hydrogen and $\\ce{CH3}$, that makes four different groups.' },
      slips: [{ payload: { sites: ['a.C7'] } }, { payload: { sites: ['a.C6'] } }]
    },
    {
      idea: 'rs', title: 'Clockwise or Not', kind: 'pick', hide: ['pairs'], touch: ['molecule'], stack: true, loose: true, cloud: false,
      lead: [
        { text: 'Each form needs a name. First rank the four atoms joined to the stereocenter by atomic number, highest first. Here that is $\\ce{Br}$, $\\ce{Cl}$, $\\ce{C}$, $\\ce{H}$.', mols: { a: 'C[C@H](Cl)Br' }, cloud: false },
        { text: 'Then look with the lowest group, here $\\ce{H}$, pointing away from you. Go from the first to the second to the third. Clockwise is **R**, and this one is R.', mols: { a: 'C[C@H](Cl)Br' }, cloud: false, aim: { down: ['a.C2', 'a.C2h1'], up: 'a.Br1', off: [0, 0] } },
        { text: 'This is its enantiomer, seen the same way. Now $\\ce{Br}$, $\\ce{Cl}$, $\\ce{C}$ runs counterclockwise, which is **S**. From the wrong side the direction looks reversed, so turn the molecule first.', mols: { a: 'C[C@@H](Cl)Br' }, cloud: false, aim: { down: ['a.C2', 'a.C2h1'], up: 'a.Br1', off: [0, 0] } }
      ],
      mols: { a: '[C@@H](F)(Cl)I', b: '[C@H](F)(Cl)I', c: '[C@@H](F)(Cl)I' },
      aim: [{ down: ['a.C1', 'a.C1h1'], up: 'a.I1', off: [35, 20] }, { down: ['b.C1h1', 'b.C1'], up: 'b.F1', off: [30, 15] }, { down: ['c.C1h1', 'c.C1'], up: 'c.Cl1', off: [-35, 20] }],
      prompt: 'Mark every molecule whose stereocenter is R.',
      answer: { sites: ['a.C1', 'c.C1'], exact: true },
      misses: [
        { when: has(['b.C1']), msg: 'In one you marked, the hydrogen points toward you at first. Turn it to the far side and follow iodine, chlorine, fluorine again.' },
        { when: p => p.sites.length === 1, msg: 'That one is. Check the others with the hydrogen on the far side.' }
      ],
      hints: ['Turn each molecule until its hydrogen is hidden behind the carbon.', 'Then compare the path from iodine to chlorine to fluorine with the way a clock runs.', 'Clockwise with the lowest group behind is R.'],
      reward: { text: 'With hydrogen behind, iodine to chlorine to fluorine runs clockwise in two of them. In the third it runs counterclockwise, so that one is S.' },
      slips: [{ payload: { sites: ['a.C1', 'b.C1'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'rs', title: 'Break the Tie', kind: 'rank', hide: ['pairs'], touch: ['atom'], cloud: false,
      lead: [{ text: 'Two groups on this stereocenter begin with carbon. Compare what each carbon holds next: $\\ce{Cl}$, $\\ce{H}$, $\\ce{H}$ against $\\ce{H}$, $\\ce{H}$, $\\ce{H}$. Chlorine outranks hydrogen, so that group ranks higher.', mols: { a: 'C[C@H](O)CCl' }, cloud: false }],
      mols: { a: 'OC[C@@H](C)CC' },
      prompt: 'Tap the first atom of each group on the stereocenter, from the highest rank to the lowest.',
      answer: { sites: ['a.C1', 'a.C4', 'a.C3', 'a.C2h1'] },
      misses: [
        { when: has(['a.C2']), msg: 'That is the stereocenter itself. Rank the four atoms joined to it.' },
        { when: has(['a.O1', 'a.C5']), msg: 'That atom is not joined to the stereocenter. Start each group at the atom that is.' },
        { when: p => p.sites[0] === 'a.C4' || p.sites[0] === 'a.C3', msg: 'The first one you tapped begins with carbon, and so do two others. Compare the three atoms each of those carbons holds.' },
        { when: p => /h\d+$/.test(p.sites[0]), msg: 'Hydrogen has the lowest atomic number of all.' },
        { when: p => p.sites[0] === 'a.C1' && p.sites[1] === 'a.C3', msg: 'The second one you tapped holds only hydrogens beyond the stereocenter. Another carbon holds more than that.' }
      ],
      hints: ['Look at the four atoms joined to the stereocenter: three are carbons.', 'Compare the atoms that each of the three carbons holds next.', 'At the first difference, the higher atomic number decides.'],
      reward: { text: 'The carbon that holds oxygen ranks first. Next is the one that holds another carbon, then the one with only hydrogens, then hydrogen itself.' },
      slips: [{ payload: { sites: ['a.C4', 'a.C1', 'a.C3', 'a.C2h1'] } }, { payload: { sites: ['a.C1', 'a.C3', 'a.C4', 'a.C2h1'] } }]
    },
    {
      idea: 'center', title: 'Every Stereocenter', kind: 'pick', touch: ['atom'], view: D, cloud: false,
      mols: { a: 'CC1CCC(C(C)C)C(O)C1' }, after: { mols: { a: 'C[C@@H]1CC[C@@H](C(C)C)[C@H](O)C1' }, cloud: false },
      prompt: 'This molecule gives mint its smell. Mark every stereocenter in it.',
      answer: { sites: ['a.C2', 'a.C5', 'a.C9'] },
      misses: [
        { when: has(['a.C6']), msg: 'One carbon you marked has two free ends on it. Those two groups are alike.' },
        { when: has(['a.C1', 'a.C3', 'a.C4', 'a.C7', 'a.C8', 'a.C10', 'a.O1']), msg: 'One place you marked has fewer than three lines, so it cannot be a carbon with four different groups.' },
        { when: p => p.sites.length < 3, msg: 'Those are stereocenters. There is at least one more: walk both ways around the ring from every corner with three lines.' }
      ],
      hints: ['Look at the corners where three lines meet.', 'Compare the two ways around the ring from each of them.', 'A corner drops out if any two of its four groups are alike.'],
      reward: { text: 'Three ring carbons each hold four different groups. The branch point outside the ring holds two groups that are alike, so it is not one.' },
      slips: [{ payload: { sites: ['a.C2', 'a.C5', 'a.C9', 'a.C6'] } }, { payload: { sites: ['a.C5', 'a.C9'] } }]
    },
    {
      idea: 'rs', title: 'Read the Wedges', kind: 'pick', touch: ['molecule'], view: D, stack: true, cloud: false,
      lead: [
        { text: 'A drawing is flat, so its bonds show depth. A solid wedge comes toward you, and a dashed one goes away from you.', mols: { a: 'C[C@H](Cl)CC', b: 'C[C@@H](Cl)CC' }, view: D, stack: true },
        { text: 'The hydrogen on a stereocenter is often left out. It lies on the other side from the wedge: behind the page if the wedge is solid, in front of it if the wedge is dashed.', mols: { a: 'C[C@@H](Cl)CC' }, view: D },
        { text: 'If the hydrogen is in front, read the direction as it looks and then reverse it.', mols: { a: 'C[C@@H](Cl)CC' }, view: D },
        { text: 'A double bond counts as two single ones when you rank. This carbon counts as holding $\\ce{O}$, $\\ce{O}$, $\\ce{H}$.', mols: { a: 'CC=O' }, view: D }
      ],
      mols: { a: 'O=C[C@@H](O)CO', b: { smiles: 'O=C[C@H](O)CO', tilt: 60 }, c: { smiles: 'O=C[C@@H](O)CO', tilt: 180 } },
      prompt: 'Mark every drawing whose stereocenter is S.',
      answer: { sites: ['a.O1', 'c.O1'], exact: true },
      misses: [
        { when: has(['b.O1']), msg: 'One you marked is R. Rank $\\ce{OH}$ first, then the carbon with the double bond, and check which side the hydrogen is on.' },
        { when: p => p.sites.length === 1, msg: 'That one is. Rank the groups in the other two and check where the hydrogen lies.' }
      ],
      hints: ['Look at the wedge first, to see which side the hydrogen is on.', 'Compare the two carbon groups by the atoms they hold, counting a double bond twice.', 'Read the direction from first to third, and reverse it if the hydrogen is in front.'],
      reward: { text: 'The order is $\\ce{OH}$, then $\\ce{CHO}$, then $\\ce{CH2OH}$. Turning a drawing on the page changes nothing about its stereocenter.' },
      slips: [{ payload: { sites: ['a.O1', 'b.O1'] } }, { payload: { sites: ['a.O1'] } }]
    },
    {
      idea: 'image', title: 'Chiral Without a Stereocenter', kind: 'pick', touch: ['molecule'], one: true, stack: true, cloud: false, lobes: true,
      mols: { a: 'C=C=CC', b: 'CC=C=CC', c: 'CC(C)=C=CC' }, after: { mols: { a: 'CC=C=CC' }, mirror: 'b', loose: true, cloud: false },
      prompt: 'None of these molecules has a stereocenter, yet one of them is chiral. Which one?',
      answer: { sites: ['b.C1'] },
      misses: [
        { when: has(['a.C1']), msg: 'One end there holds two hydrogens. A mirror can swap them and nothing changes.' },
        { when: has(['c.C1']), msg: 'One end there holds two $\\ce{CH3}$ groups. A mirror can swap them and nothing changes.' }
      ],
      hints: ['Look straight along the three carbons in a row: the groups at the two ends lie at right angles.', 'Compare the two groups at each end with each other.', 'A mirror makes a difference only if the groups it swaps are different, at both ends.'],
      reward: { text: 'The two ends stand at right angles, and each holds two different groups. That gives the molecule a left and a right form with no stereocenter at all.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }]
    }
  ]
};
