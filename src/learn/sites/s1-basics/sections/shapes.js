/** Section 3, Shapes and Hybrid Orbitals: groups of electrons, sigma and pi bonds, and the orbitals behind them. */
const D = 'drawing'; const SP3 = '$\\mathrm{sp^3}$'; const SP2 = '$\\mathrm{sp^2}$'; const SP = '$\\mathrm{sp}$';
const any = ids => p => p.sites.some(s => ids.includes(s));

export default {
  id: 'shapes',
  stages: [
    {
      idea: 'spread', title: 'Flat or Not Flat', kind: 'pick', touch: ['atom'], one: true, view: D, cloud: false, stack: true,
      lead: [
        { text: 'Pairs of electrons repel each other. So the groups around an atom spread as far apart as they can. A group is a neighboring atom or a lone pair.', mols: { m: 'C' }, cloud: false },
        { text: 'Four groups point to the corners of a tetrahedron, about $109.5^\\circ$ apart. The atoms do not lie in one plane.', mols: { m: 'C' }, cloud: false },
        { text: 'Three groups lie flat, about $120^\\circ$ apart. A double bond joins one neighbor, so it counts as one group.', mols: { m: 'C=O' }, cloud: false },
        { text: 'Two groups stand in a straight line, $180^\\circ$ apart.', mols: { m: 'C#N' }, cloud: false }
      ],
      mols: { a: 'CC(=C)C', b: 'CN(C)C' }, after: { mols: { a: 'CC(=C)C', b: 'CN(C)C' }, stack: true },
      prompt: 'Each of these has a center bonded to three carbons. Which center does not lie flat among them?',
      answer: { sites: ['b.N1'] },
      misses: [
        { when: { site: 'a.C2' }, msg: 'Count the groups around that center. A double bond joins one neighbor, so it is one group.' },
        { when: p => /\.C/.test(p.sites[0]), msg: 'That is one of the outer carbons. The center is where three lines meet.' }
      ],
      hints: ['Look for dots at the two centers as well as lines.', 'Compare the number of groups around each center.', 'Three groups can spread out in a plane, and four cannot.'],
      reward: { text: 'Nitrogen has three neighbors and a lone pair. That makes four groups, so its bonds point away from the pair. The carbon has three groups and lies flat.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'spread', title: 'All in One Plane', kind: 'pick', touch: ['atom'], view: D, cloud: false,
      mols: { a: 'CC(=O)C=C' }, after: { mols: { a: 'CC(=O)C=C' } },
      prompt: 'Mark every carbon whose own bonds all lie in one plane.',
      answer: { sites: ['a.C2', 'a.C3', 'a.C4'] },
      misses: [
        { when: { site: 'a.O1' }, msg: 'That is the oxygen. The question asks about carbons.' },
        { when: { site: 'a.C1' }, msg: 'One of the carbons you marked is a free end with a single line. It also holds three hydrogens that are not drawn.' },
        { when: p => p.sites.length < 3, msg: 'Those do. Another carbon here also has only three groups.' }
      ],
      hints: ['Remember the hydrogens, which are not drawn.', 'Compare the number of groups around each carbon.', 'Bonds lie in one plane when there are three groups or fewer.'],
      reward: { text: 'Each of these carbons has a double bond, so it has three groups. The carbon at the end has four single bonds and is not flat.' },
      slips: [{ payload: { sites: ['a.C1', 'a.C2', 'a.C3', 'a.C4'] } }, { payload: { sites: ['a.C3', 'a.C4'] } }]
    },
    {
      idea: 'spread', title: 'Smallest Angle to Largest', kind: 'rank', touch: ['atom'], view: D, cloud: false,
      mols: { a: 'N#CCC=C' }, after: { mols: { a: 'N#CCC=C' } },
      prompt: 'Tap three carbons in order, from the one with the smallest angle between its bonds to the one with the largest.',
      answer: { sites: ['a.C2', 'a.C3', 'a.C1'], also: [['a.C2', 'a.C4', 'a.C1']] },
      misses: [
        { when: { site: 'a.N1' }, msg: 'That is the nitrogen. Mark carbons only.' },
        { when: p => p.sites.includes('a.C3') && p.sites.includes('a.C4'), msg: 'Two of the carbons you marked have the same number of groups, so their angles are about the same.' },
        { when: { first: 'a.C1' }, msg: 'Only two groups stand around the first one you marked. Think how far apart two groups can get.' },
        { when: { first: 'a.C3' }, msg: 'The first one you marked has three groups. Look for a carbon with more.' },
        { when: { first: 'a.C4' }, msg: 'The first one you marked has three groups. Look for a carbon with more.' },
        { when: { first: 'a.C2' }, msg: 'The first one is right. Count the groups around the other two again.' }
      ],
      hints: ['Count the groups around each carbon, with its hydrogens.', 'Compare how much space each group has when there are four, three or two.', 'The fewer groups there are, the wider they can spread.'],
      reward: { text: 'Four groups stand about $109.5^\\circ$ apart, three about $120^\\circ$, and two $180^\\circ$. A drawing does not always show this, so count the groups.' },
      slips: [{ payload: { sites: ['a.C1', 'a.C3', 'a.C2'] } }, { payload: { sites: ['a.C3', 'a.C2', 'a.C1'] } }, { payload: { sites: ['a.C2', 'a.C1', 'a.C3'] } }]
    },
    {
      idea: 'sigmapi', title: 'Two Kinds of Bond', kind: 'number', unit: 'sigma bonds', cloud: false,
      lead: [
        { text: 'The first pair that two atoms share lies straight between them. That is a **sigma bond**. Every single bond is one.', mols: { m: 'CC' }, cloud: false },
        { text: 'A second pair cannot lie there too. It lies on both sides of that line, as the two pale yellow shapes show. That is a **pi bond**.', mols: { m: 'C=C' }, cloud: false, lobes: true },
        { text: 'So a double bond is one sigma bond and one pi bond. A triple bond is one sigma bond and two pi bonds.', mols: { m: 'C#C' }, cloud: false, lobes: true }
      ],
      mols: { a: 'CC=C' }, after: { mols: { a: 'CC=C' }, lobes: true },
      prompt: 'How many sigma bonds hold this molecule together?',
      answer: { value: 8 },
      misses: [
        { when: { value: 9 }, msg: 'That counts both lines of the double bond. Only one of them lies straight between the atoms.' },
        { when: { value: 2 }, msg: 'That counts the bonds between carbons. The bonds to hydrogen are sigma bonds too.' },
        { when: { value: 7 }, msg: 'The double bond holds a sigma bond as well.' },
        { when: { value: 1 }, msg: 'That is the number of pi bonds. The question asks for the pairs that lie straight between two atoms.' }
      ],
      hints: ['Look at every line, those to hydrogen included.', 'Compare a single line with a double one: what does each hold?', 'Every two atoms that are joined have exactly one sigma bond between them.'],
      reward: { text: 'Six bonds to hydrogen and two between carbons make eight sigma bonds. The second line of the double bond is the pi bond.' },
      slips: [{ payload: { value: 9 } }, { payload: { value: 2 } }]
    },
    {
      idea: 'sigmapi', title: 'Two Pi Bonds Each', kind: 'pick', touch: ['atom'], cloud: false,
      mols: { a: 'C=CC#N' }, after: { mols: { a: 'C=CC#N' }, lobes: true },
      prompt: 'Mark every atom in this molecule that takes part in two pi bonds.',
      answer: { sites: ['a.C3', 'a.N1'] },
      misses: [
        { when: p => p.sites.some(s => /h\d/.test(s)), msg: 'A hydrogen has one bond, and it is a sigma bond.' },
        { when: any(['a.C1', 'a.C2']), msg: 'One of the atoms you marked has a double bond. Only its second line is a pi bond.' },
        { when: p => p.sites.length === 1, msg: 'That atom does. A pi bond is shared, so look at the atom on the other side of it.' }
      ],
      hints: ['Look at the bonds that have more than one line.', 'Compare how many pi bonds a double line and a triple line hold.', 'Take one sigma bond from each set of lines, and the rest are pi bonds.'],
      reward: { text: 'The triple bond holds one sigma bond and two pi bonds, and both of its atoms take part in them. The two pi bonds stand square to each other.' },
      slips: [{ payload: { sites: ['a.C2', 'a.C3'] } }, { payload: { sites: ['a.C3'] } }]
    },
    {
      idea: 'sigmapi', title: 'Count From a Drawing', kind: 'number', unit: 'sigma bonds', view: D, cloud: false,
      mols: { a: 'C=CCC#C' }, after: { mols: { a: 'C=CCC#C' }, lobes: true },
      prompt: 'How many sigma bonds does this molecule have?',
      answer: { value: 10 },
      misses: [
        { when: { value: 4 }, msg: 'That is every sigma bond you can see. Some bonds are not drawn.' },
        { when: { value: 13 }, msg: 'That counts the pi bonds too.' },
        { when: { value: 7 }, msg: 'That counts every line in the drawing. Some of those are pi bonds, and the bonds to hydrogen are missing.' }
      ],
      hints: ['Remember what a skeletal drawing leaves out.', 'Compare the lines at each carbon with four to find its hydrogens.', 'Add one sigma bond for every two carbons that are joined and one for every hydrogen.'],
      reward: {
        text: 'Four sigma bonds join the five carbons and six more hold the hydrogens. The three lines left over are pi bonds.',
        math: { find: 'the sigma bonds', steps: [{ tex: '5 - 1 = 4', say: 'Five carbons in a chain are joined by four sigma bonds.' }, { tex: '2 + 1 + 2 + 0 + 1 = 6', say: 'From left to right, these are the hydrogens each carbon needs to reach four bonds.' }, { tex: '4 + 6 = \\hl{10}', say: 'Every hydrogen is held by one sigma bond.' }] }
      },
      slips: [{ payload: { value: 4 } }, { payload: { value: 13 } }]
    },
    {
      idea: 'hybrid', title: 'Mixed Orbitals', kind: 'pick', touch: ['atom'], cloud: false,
      lead: [
        { text: 'An orbital is a region that can hold two electrons. The outer shell of carbon has four of them: one $\\mathrm{s}$ orbital, which is round, and three $\\mathrm{p}$ orbitals, each with two lobes.', mols: { m: 'C' }, cloud: false },
        { text: 'In a molecule, the $\\mathrm{s}$ orbital is mixed with $\\mathrm{p}$ orbitals until there is one mixed orbital for each group. This is **hybridization**. Four groups need all four: one $\\mathrm{s}$ and three $\\mathrm{p}$, written $\\mathrm{sp^3}$.', mols: { m: 'C' }, cloud: false },
        { text: `Three groups need three mixed orbitals, ${SP2}, and two groups need two, ${SP}. A $\\mathrm{p}$ orbital left out of the mix can make a pi bond.`, mols: { m: 'C=C' }, cloud: false, lobes: true }
      ],
      mols: { a: 'CCC(C)=O' },
      prompt: `Mark every ${SP3} carbon in this molecule.`,
      answer: { sites: ['a.C1', 'a.C2', 'a.C4'] },
      misses: [
        { when: { site: 'a.O1' }, msg: 'That is the oxygen. The question asks about carbons.' },
        { when: { site: 'a.C3' }, msg: 'One of the carbons you marked has three groups. Four groups are needed for this mix.' },
        { when: p => p.sites.some(s => /h\d/.test(s)), msg: 'That is a hydrogen. The question asks about carbons.' },
        { when: p => p.sites.length < 3, msg: 'Those are. Another carbon here also has four groups.' }
      ],
      hints: ['Count the groups around each carbon.', 'Compare that number with the number of orbitals in the mix.', 'The small numbers add up: one s and three p make four mixed orbitals.'],
      reward: { text: `These three carbons each have four groups, so they are ${SP3}. The one with the double bond has three groups and is ${SP2}.` },
      slips: [{ payload: { sites: ['a.C1', 'a.C2', 'a.C3', 'a.C4'] } }, { payload: { sites: ['a.C1', 'a.C4'] } }]
    },
    {
      idea: 'formal', title: 'Three Bonds, No Pair', kind: 'pick', touch: ['atom'], one: true, cloud: false, stack: true, hide: ['charges'],
      mols: { a: 'CB(C)C', b: 'C[C+](C)C' },
      prompt: 'Boron has three outer electrons, and carbon has four. One of these two centers carries a charge. Tap it.',
      answer: { sites: ['b.C2'] },
      misses: [
        { when: { site: 'a.B1' }, msg: 'Boron has three outer electrons of its own and three bonds, so $3 - 0 - 3 = 0$.' },
        { when: p => /h\d/.test(p.sites[0]), msg: 'That is a hydrogen with one bond, which matches the one electron it has.' },
        { when: p => /\.C/.test(p.sites[0]), msg: 'That carbon has four bonds, so its count matches the four electrons it has on its own.' }
      ],
      hints: ['Look at the two atoms in the middle.', 'Compare the bonds each one makes with the outer electrons it has.', 'Take one electron for each bond from the outer electrons, and see whether anything is left.'],
      reward: { text: 'Carbon has four outer electrons and counts only three, so it is $1+$. Boron has three and counts three. Both are flat, with three groups.' },
      slips: [{ payload: { sites: ['a.B1'] } }, { payload: { sites: ['b.C1'] } }]
    },
    {
      idea: 'hybrid', title: 'Double Bonds Back to Back', kind: 'rank', touch: ['atom'], cloud: false,
      mols: { a: 'CC=C=C' }, after: { mols: { a: 'CC=C=C' }, lobes: true },
      prompt: `Tap one ${SP3} carbon, then one ${SP2} carbon, then one ${SP} carbon.`,
      answer: { sites: ['a.C1', 'a.C2', 'a.C3'], also: [['a.C1', 'a.C4', 'a.C3']] },
      misses: [
        { when: p => p.sites.some(s => /h\d/.test(s)), msg: 'One of those is a hydrogen. Mark carbons only.' },
        { when: p => !p.sites.includes('a.C3'), msg: 'One of the carbons you marked is not the mix you gave it. Count the neighbors of the carbon that has two double bonds.' },
        { when: p => p.sites[0] !== 'a.C1', msg: `The first one you marked has a double bond. An ${SP3} carbon has four groups.` },
        { when: { first: 'a.C1' }, msg: 'The first one is right. Count the groups around the other two, one for each neighbor.' }
      ],
      hints: ['Count the neighbors of each carbon, hydrogens included.', 'Compare the two carbons that are in the middle of the chain.', 'A double bond counts as one group, however many of them an atom has.'],
      reward: { text: `The carbon between two double bonds has two groups, so it is ${SP}. Its two $\\mathrm{p}$ orbitals stand square to each other, and each makes one pi bond.` },
      slips: [{ payload: { sites: ['a.C1', 'a.C3', 'a.C2'] } }, { payload: { sites: ['a.C2', 'a.C1', 'a.C3'] } }, { payload: { sites: ['a.C1', 'a.C2', 'a.C4'] } }]
    }
  ]
};
