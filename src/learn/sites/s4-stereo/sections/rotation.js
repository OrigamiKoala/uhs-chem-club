/**
 * Section 3, Rotation and Double Bonds: conformations, E and Z, and which alkene lies lower.
 * Heats of hydrogenation in kJ/mol (Kistiakowsky's values, as tabulated in organic textbooks): ethene -137, but-1-ene -127, Z-but-2-ene -120,
 * E-but-2-ene -115, pent-1-ene -126, E-pent-2-ene -115, 2-methylbut-2-ene -112, 2,3-dimethylbut-2-ene -111.
 * Ethane turns over 12 kJ/mol. The butane curve has its usual textbook heights (19, 3.8, 16, 0).
 * Ethane-1,2-diol: its open shape lies about 14 kJ/mol above the bent one (calculated, isolated molecule). The barriers between are a model.
 */
const D = 'drawing';
const has = ids => p => p.sites.some(s => ids.includes(s));
const near = (a, ...to) => to.some(t => Math.abs(((a - t) % 360 + 540) % 360 - 180) <= 32);

export default {
  id: 'rotation',
  stages: [
    {
      idea: 'turn', title: 'Turn a Single Bond', kind: 'twist', cloud: false, aim: { down: ['a.C1', 'a.C2'], up: 'a.C1h1', off: [16, -10] },
      lead: [
        { text: 'The two carbons of a single bond can turn against each other. No bond breaks, so it is still the same molecule. Each shape on the way is a **conformation**.', mols: { a: 'CCCl' }, cloud: false },
        { text: 'The pairs in the bonds of one carbon repel the pairs in the bonds of the other. The nearer those bonds come to each other, the higher the energy.', mols: { a: 'CCCl' }, cloud: false }
      ],
      mols: { a: 'CC' }, twist: { bond: ['a.C1', 'a.C2'], ends: ['a.C1h1', 'a.C2h1'], start: 15, curve: [[0, 12], [60, 0], [120, 12], [180, 0], [240, 12], [300, 0], [360, 12]] },
      prompt: 'Turn the bond between the carbons until the molecule is at its lowest energy.',
      answer: { angles: [60, 180, 300], tol: 14 },
      misses: [
        { when: p => near(p.angle, 0, 120, 240), msg: 'Look along the bond between the carbons. The front hydrogens nearly cover the back ones, so the bonds are close to each other.' }
      ],
      hints: ['Look along the bond, so that one carbon stands in front of the other.', 'Compare the gaps between the front hydrogens with where the back ones stand.', 'The bonds are furthest apart when each one points into a gap.'],
      reward: { text: 'Each back hydrogen stands midway between two front ones. Three such conformations come up in one full turn, and all three have the same energy.' },
      slips: [{ payload: { angle: 0 } }, { payload: { angle: 125 } }]
    },
    {
      idea: 'turn', title: 'Two Carbon Ends', kind: 'twist', cloud: false, aim: { down: ['a.C2', 'a.C3'], up: 'a.C1', off: [16, -10] },
      mols: { a: 'CCCC' }, twist: { bond: ['a.C2', 'a.C3'], ends: ['a.C1', 'a.C4'], start: 25, curve: [[0, 19], [60, 3.8], [120, 16], [180, 0], [240, 16], [300, 3.8], [360, 19]] },
      prompt: 'Turn the middle bond until this molecule is at its lowest energy.',
      answer: { angles: [180], tol: 16 },
      misses: [
        { when: p => near(p.angle, 60, 300), msg: 'The bonds point into the gaps there, so this is a low place. The two end groups still sterically crowd each other, and there is a lower one.' },
        { when: p => near(p.angle, 0, 120, 240), msg: 'Bonds on the front carbon cover bonds on the back carbon there. Turn on until they point into the gaps.' }
      ],
      hints: ['Look along the middle bond and find the two end carbons.', 'Compare the conformations in which bonds point into the gaps: how far apart are the ends in each?', 'Bonds and large groups both have to be as far apart as they can be.'],
      reward: { text: 'All the bonds point into gaps, and the two ends are on opposite sides. With the ends in neighboring gaps, the energy is $3.8\\,\\text{kJ/mol}$ higher.' },
      slips: [{ payload: { angle: 60 } }, { payload: { angle: 0 } }]
    },
    {
      idea: 'ez', title: 'Two Forms That Stay', kind: 'pick', touch: ['molecule'], view: D, stack: true, cloud: false,
      lead: [
        { text: 'The pi bond lies above and below the two carbons. To turn one end, that pair would have to come apart, so a double bond does not turn.', mols: { a: 'C/C=C/C' }, lobes: true, cloud: false },
        { text: 'So groups on the same side and groups on opposite sides are two molecules. The two names for them are **E and Z**.', mols: { a: 'C/C=C\\C', b: 'C/C=C/C' }, view: D, stack: true },
        { text: 'At each end, rank the two groups as you do for R and S. If the two higher ones are on the same side, the form is Z. If they are on opposite sides, it is E.', mols: { a: 'C/C=C\\C', b: 'C/C=C/C' }, view: D, stack: true, tags: { a: 'Z', b: 'E' } }
      ],
      mols: { a: 'CC/C=C\\CC', b: 'C/C=C/CC', c: 'Cl/C=C\\Cl' },
      prompt: 'Mark every molecule whose double bond is Z.',
      answer: { sites: ['a.C1', 'c.Cl1'], exact: true },
      misses: [
        { when: has(['b.C1']), msg: 'In one you marked, the chain leaves the double bond on opposite sides.' },
        { when: p => p.sites.length === 1, msg: 'That one is. Look at the other two again: each end of the double bond holds one hydrogen, which ranks lowest.' }
      ],
      hints: ['Look only at the two carbons of each double bond and what is joined to them.', 'Compare which side the higher-ranked group is on at each end.', 'Same side is Z and opposite sides is E.'],
      reward: { text: 'Hydrogen ranks lowest at every end here, so the drawn groups decide. In two molecules they are on the same side.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C1', 'b.C1'] } }]
    },
    {
      idea: 'ez', title: 'No Hydrogen to Help', kind: 'pick', touch: ['atom'], view: D, cloud: false,
      mols: { a: 'CC/C(Cl)=C(\\C)CO' },
      prompt: 'To name this form, you need the higher-ranked group at each end of the double bond. Mark the first atom of both.',
      answer: { sites: ['a.Cl1', 'a.C6'] },
      misses: [
        { when: has(['a.C2']), msg: 'One group you marked begins with carbon. The other group at that end begins with an atom of higher atomic number.' },
        { when: has(['a.C5']), msg: 'One you marked holds only hydrogens. The other group at that end begins with a carbon that holds oxygen.' },
        { when: has(['a.C1', 'a.O1', 'a.C3', 'a.C4']), msg: 'One you marked is not joined to the double bond as the first atom of a group. Start at the atoms next to its two carbons.' },
        { when: p => p.sites.length === 1, msg: 'That one is right. Now find the higher-ranked group at the other end.' }
      ],
      hints: ['Look at the two groups on each carbon of the double bond.', 'Compare atomic numbers first, and look one atom further if they are equal.', 'Rank each end by itself, because the two ends do not compete with each other.'],
      reward: { text: 'Chlorine outranks carbon at one end. At the other, the carbon that holds oxygen outranks the one that holds only hydrogen. Both are on the same side, so this is Z.' },
      slips: [{ payload: { sites: ['a.Cl1', 'a.C5'] } }, { payload: { sites: ['a.C2', 'a.C6'] } }]
    },
    {
      idea: 'stable', title: 'Heat Tells the Energy', kind: 'rank', touch: ['molecule'], view: D, stack: true, cloud: false,
      lead: [
        { text: 'Two hydrogens can be added to a double bond, and heat is given out. An alkene that starts at higher energy gives out more.', mols: { a: 'C=C' }, view: D, tags: { a: 'gives out $137\\,\\text{kJ/mol}$' } },
        { text: 'This one has four carbon groups on its double bond and gives out less. Each carbon group shares some electrons with the pi bond, which lowers the energy.', mols: { a: 'CC(C)=C(C)C' }, view: D, tags: { a: 'gives out $111\\,\\text{kJ/mol}$' } }
      ],
      mols: { a: 'C/C=C/CC', b: 'CC=C(C)C', c: 'C=CCCC' }, tagsAfter: { a: '$115\\,\\text{kJ/mol}$', b: '$112\\,\\text{kJ/mol}$', c: '$126\\,\\text{kJ/mol}$' },
      prompt: 'These three are isomers. Tap them in order, from the lowest energy to the highest.',
      answer: { sites: ['b.C1', 'a.C1', 'c.C1'] },
      misses: [
        { when: { first: 'c.C1' }, msg: 'The first one you tapped has a single carbon group on its double bond.' },
        { when: { first: 'a.C1' }, msg: 'The first one you tapped has two carbon groups on its double bond. Another one has more.' },
        { when: { first: 'b.C1' }, msg: 'The first one is right. Count the carbon groups on the double bond of the other two.' }
      ],
      hints: ['Look at the two carbons of each double bond.', 'Compare how many carbon groups are joined to them.', 'The more carbon groups a double bond holds, the lower its energy.'],
      reward: { text: 'Three carbon groups, then two, then one. The numbers are the heat each gives out when it takes up hydrogen: the lowest energy gives the least.' },
      slips: [{ payload: { sites: ['c.C1', 'a.C1', 'b.C1'] } }, { payload: { sites: ['b.C1', 'c.C1', 'a.C1'] } }]
    },
    {
      idea: 'center', title: 'Among Double Bonds', kind: 'pick', touch: ['atom'], one: true, view: D, cloud: false,
      mols: { a: 'CC1=CCC(CC1)C(=C)C' }, after: { mols: { a: 'CC1=CC[C@H](CC1)C(=C)C' }, cloud: false },
      prompt: 'This molecule gives oranges their smell. Which of its carbons is a stereocenter?',
      answer: { sites: ['a.C5'] },
      misses: [
        { when: has(['a.C2', 'a.C8']), msg: 'That carbon is part of a double bond, so it holds three groups, not four.' },
        { when: has(['a.C3', 'a.C9']), msg: 'That carbon is part of a double bond, so it holds three groups, not four.' },
        { when: has(['a.C4', 'a.C6', 'a.C7']), msg: 'That corner holds two hydrogens, so two of its groups are alike.' },
        { when: has(['a.C1', 'a.C10']), msg: 'That is a free end with three hydrogens.' }
      ],
      hints: ['Leave out every carbon that has a double bond.', 'Among the others, compare how many hydrogens each one holds.', 'Walk both ways around the ring from the carbon that is left, and see where the ways differ.'],
      reward: { text: 'One way round meets the double bond sooner than the other. With hydrogen and the group outside the ring, that makes four different groups.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C8'] } }]
    },
    {
      idea: 'turn', title: 'An Oxygen at Each End', kind: 'twist', cloud: false, aim: { down: ['a.C1', 'a.C2'], up: 'a.O1', off: [16, -10] },
      mols: { a: { smiles: 'OCCO', folds: [['O1h1', 'O1', 'C1', 'C2', -60], ['O2h1', 'O2', 'C2', 'C1', 180]] } },
      twist: { bond: ['a.C1', 'a.C2'], ends: ['a.O1', 'a.O2'], start: 150, curve: [[0, 24], [60, 0], [120, 20], [180, 14], [240, 20], [300, 0], [360, 24]] },
      prompt: 'Turn the middle bond until this molecule, alone in a gas, is at its lowest energy.',
      answer: { angles: [60, 300], tol: 16 },
      misses: [
        { when: p => near(p.angle, 180), msg: 'The ends are as far apart as they can be there. Think about what one of these two ends does to the other when they are near.' },
        { when: p => near(p.angle, 0, 120, 240), msg: 'Bonds on the front carbon cover bonds on the back carbon there. Turn on until they point into the gaps.' }
      ],
      hints: ['Look at what each end is made of.', 'Compare these ends with the ends of a plain carbon chain: do they repel or attract?', 'A hydrogen on one oxygen is attracted to a lone pair on another if they are close enough.'],
      reward: { text: 'The bonds point into the gaps, and the two oxygens are near enough for a hydrogen bond. Here that lowers the energy more than steric crowding raises it.' },
      slips: [{ payload: { angle: 180 } }, { payload: { angle: 0 } }]
    },
    {
      idea: 'stable', title: 'Least Heat Given Out', kind: 'pick', touch: ['molecule'], one: true, stack: true, cloud: false,
      mols: { a: 'C/C=C\\C', b: 'C=CCC', c: 'C/C=C/C' }, tagsAfter: { a: '$120\\,\\text{kJ/mol}$', b: '$127\\,\\text{kJ/mol}$', c: '$115\\,\\text{kJ/mol}$' },
      prompt: 'All three take up hydrogen and become the same molecule. Which one gives out the least heat?',
      answer: { sites: ['c.C1'], exact: true },
      misses: [
        { when: has(['b.C1']), msg: 'That double bond holds one carbon group, so it starts at the highest energy and gives out the most.' },
        { when: has(['a.C1']), msg: 'Two carbon groups lower its energy. But look at how close the hydrogens of those two groups are.' }
      ],
      hints: ['Count the carbon groups on each double bond first.', 'If two molecules have the same number, compare how close those groups are to each other.', 'All three end at one energy, so the lowest start gives out the least.'],
      reward: { text: 'Two carbon groups on opposite sides stay clear of each other. On the same side they sterically crowd each other, which raises the energy by about $5\\,\\text{kJ/mol}$.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }]
    },
    {
      idea: 'ez', title: 'Two Double Bonds', kind: 'number', unit: 'molecules', view: D, cloud: false,
      mols: { a: 'C/C=C/C=C/C' },
      after: { mols: { a: 'C/C=C/C=C/C', b: 'C/C=C/C=C\\C', c: 'C/C=C\\C=C/C' }, view: D, stack: true, tags: { a: 'E, E', b: 'E, Z', c: 'Z, Z' } },
      prompt: 'Each double bond in this chain can be E or Z. How many different molecules are possible, this one included?',
      answer: { value: 3 },
      misses: [
        { when: { value: 4 }, msg: 'That counts E then Z and Z then E as two. Turn one of them end over end and compare.' },
        { when: { value: 2 }, msg: 'That counts only the two with matching double bonds. The two can also be different.' },
        { when: { value: 1 }, msg: 'A double bond does not turn, so each form is a molecule of its own.' }
      ],
      hints: ['Write down every pair of letters the two double bonds can have.', 'Compare the two ends of the chain with each other.', 'If the ends match, a chain read from the other end is the same molecule.'],
      reward: { text: 'Both E, both Z, or one of each. The two ends of the chain match, so E then Z is the same molecule as Z then E.' },
      slips: [{ payload: { value: 4 } }, { payload: { value: 2 } }]
    }
  ]
};
