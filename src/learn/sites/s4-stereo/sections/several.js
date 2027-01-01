/** Section 2, Several Stereocenters: diastereomers, meso compounds, and how a mirror pair is separated. */
const D = 'drawing';
const has = ids => p => p.sites.some(s => ids.includes(s));
/** The two halves of a chain of four standing one behind the other, so that a mirror plane between them can be seen. */
const halves = smiles => ({ smiles, folds: [['C1', 'C2', 'C3', 'C4', 0]] });

export default {
  id: 'several',
  stages: [
    {
      idea: 'diast', title: 'Two Centers at Once', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: true, cloud: false,
      lead: [
        { text: 'This molecule has two stereocenters. A mirror reverses both of them, so $S,S$ becomes $R,R$. These two are enantiomers.', mols: { a: 'CC[C@H](C)[C@H](C)Cl', b: 'CC[C@@H](C)[C@@H](C)Cl' }, view: D, stack: true, tags: { a: '$S,S$', b: '$R,R$' } },
        { text: 'Here only one of the two centers is different. The molecules are not the same, and they are not mirror images either. They are **diastereomers**.', mols: { a: 'CC[C@H](C)[C@H](C)Cl', b: 'CC[C@H](C)[C@@H](C)Cl' }, view: D, stack: true, tags: { a: '$S,S$', b: '$S,R$' } }
      ],
      mols: { a: 'C[C@H](O)[C@H](C)Br', b: 'C[C@H](O)[C@@H](C)Br', c: 'C[C@@H](O)[C@@H](C)Br' },
      prompt: 'Two of these three are enantiomers of each other. Which one is a diastereomer of both?',
      answer: { sites: ['b.C1'], exact: true },
      misses: [
        { when: has(['a.C1']), msg: 'Compare that one with each of the others, center by center. One of them has both centers reversed.' },
        { when: has(['c.C1']), msg: 'Compare that one with each of the others, center by center. One of them has both centers reversed.' }
      ],
      hints: ['Look at the two wedges in each drawing.', 'Compare the drawings in pairs, and count how many of the two centers differ.', 'Enantiomers differ at every center, and diastereomers at some of them.'],
      reward: { text: 'This molecule differs from each of the others at one center only. The other two differ from each other at both, so they are mirror images.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['c.C1'] } }]
    },
    {
      idea: 'diast', title: 'Three Boiling Points', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: true, cloud: false,
      lead: [{ text: 'In enantiomers every distance between two atoms is the same, so they boil and melt at the same temperatures. In diastereomers the distances differ, so they boil and melt at different ones.', mols: { a: 'CC[C@H](C)[C@H](C)Cl', b: 'CC[C@H](C)[C@@H](C)Cl' }, cloud: false, stack: true }],
      mols: { a: 'C[C@H]1CCCC[C@@H]1O', b: 'C[C@@H]1CCCC[C@H]1O', c: 'C[C@H]1CCCC[C@H]1O' },
      prompt: 'Two of these boil at exactly the same temperature. Which one does not?',
      answer: { sites: ['c.C1'], exact: true },
      misses: [
        { when: has(['a.C1', 'b.C1']), msg: 'In that one the two groups point to opposite sides of the ring. Look for another drawing with the same arrangement, and compare the two as mirror images.' }
      ],
      hints: ['Look at whether the two groups of each ring are on the same side or on opposite sides.', 'Compare the drawings in pairs to find the two that are mirror images.', 'Mirror images share every property of this kind, and the third molecule does not.'],
      reward: { text: 'Here both groups are on one side of the ring. In the other two they are on opposite sides, and those two are enantiomers.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }]
    },
    {
      idea: 'diast', title: 'Same Side, Opposite Side', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: 2, cloud: false, naming: true,
      lead: [{ text: 'On a ring, two groups on the same side are **cis** and two groups on opposite sides are **trans**. The word goes in front of the name. A ring cannot turn itself inside out, so the two are different molecules.', mols: { a: 'C[C@H]1CCC[C@H]1C', b: 'C[C@H]1CCC[C@@H]1C' }, view: D, stack: true, tags: { a: 'cis', b: 'trans' } }],
      mols: { a: 'C[C@H]1CC[C@@H](O)C1', b: 'C[C@H]1CCC[C@@H]1O', c: 'C[C@H]1CC[C@H](O)C1', d: 'CC[C@H]1CC[C@H](O)C1' },
      prompt: 'Which of these drawings shows trans-\u20603-\u2060methylcyclopentan-\u20601-\u2060ol?',
      answer: { sites: ['c.C1'], exact: true },
      misses: [
        { when: has(['a.C1']), msg: 'The groups are on the right corners, but both point to the same side of the ring.' },
        { when: has(['b.C1']), msg: 'There the two groups are on neighboring corners. The number 3 puts one corner between them.' },
        { when: has(['d.C1']), msg: 'The branch in that one has two carbons. The name asks for methyl, which has one.' }
      ],
      hints: ['The carbon that holds $\\ce{OH}$ is carbon 1, so count round the ring from there.', 'Leave out the drawings with the wrong branch or the wrong corner.', 'Then compare the wedges: trans needs one group forward and one back.'],
      reward: { text: 'A ring of five, $\\ce{OH}$ on corner 1, one carbon on corner 3, and the two on opposite sides. The mirror image of this drawing has the same name until R and S are added.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }, { payload: { sites: ['d.C1'] } }]
    },
    {
      idea: 'rs', title: 'Two Names in One Molecule', kind: 'pick', touch: ['atom'], one: true, view: D, cloud: false,
      mols: { a: 'C[C@@H](O)[C@H](N)C(=O)O' }, after: { mols: { a: 'C[C@@H](O)[C@H](N)C(=O)O' }, cloud: false },
      prompt: 'This molecule is one of the parts proteins are built from. Which of its carbons is an R stereocenter?',
      answer: { sites: ['a.C2'] },
      misses: [
        { when: has(['a.C3']), msg: 'That one is S. Its order is $\\ce{N}$, then the carbon with three bonds to oxygen, then the carbon with one.' },
        { when: has(['a.C1', 'a.C4']), msg: 'That carbon does not hold four different groups, so it is neither R nor S.' },
        { when: p => /\.[ON]/.test(p.sites[0]), msg: 'That is not a carbon.' }
      ],
      hints: ['Find the two carbons that hold four different groups.', 'At each one, compare the atoms joined to it, and break a tie one atom further out.', 'Check on which side the hydrogen lies before you read the direction.'],
      reward: { text: 'Here $\\ce{OH}$ ranks first, the carbon that holds nitrogen second and the end carbon third. With hydrogen behind, that runs clockwise.' },
      slips: [{ payload: { sites: ['a.C3'] } }, { payload: { sites: ['a.C4'] } }]
    },
    {
      idea: 'meso', title: 'A Mirror Inside', kind: 'pick', touch: ['molecule'], one: true, stack: true, loose: true, cloud: false,
      lead: [
        { text: 'This molecule has two stereocenters, one R and one S, and both hold the same four groups. One half is the reflection of the other half.', mols: { a: { smiles: 'O[C@H](C(=O)O)[C@@H](O)C(=O)O', folds: [['C2', 'C1', 'C3', 'C4', 0]] } }, cloud: false, aim: { down: ['a.O1', 'a.C1'], up: 'a.C2', off: [70, 0] } },
        { text: 'Its mirror image is therefore the same molecule. A molecule that has stereocenters and still matches its image is a **meso compound**. It is not chiral.', mols: { a: { smiles: 'O[C@H](C(=O)O)[C@@H](O)C(=O)O', folds: [['C2', 'C1', 'C3', 'C4', 0]] } }, mirror: 'b', loose: true, cloud: false }
      ],
      mols: { a: halves('C[C@H](Cl)[C@H](C)Cl'), b: halves('C[C@@H](Cl)[C@@H](C)Cl'), c: halves('C[C@H](Cl)[C@@H](C)Cl') }, turns: { a: [30, -20], b: [-25, 15], c: [35, 15] },
      prompt: 'Which of these three molecules is a meso compound?',
      answer: { sites: ['c.C1'], exact: true },
      misses: [
        { when: has(['a.C1', 'b.C1']), msg: 'Turn that one until its two middle carbons lie side by side. Chlorine on one of them faces hydrogen on the other, so one half does not reflect the other.' }
      ],
      hints: ['Look at the bond between the two middle carbons, and imagine a mirror across its center.', 'Compare what each half holds at the front, at the back and at the top.', 'If the mirror carries one half exactly onto the other, the whole molecule matches its image.'],
      reward: { text: 'Chlorine faces chlorine, hydrogen faces hydrogen and carbon faces carbon. One center is R and the other S. The other two molecules are enantiomers.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }]
    },
    {
      idea: 'diast', title: 'Separate a Mirror Pair', kind: 'choice', view: D, cloud: false, stack: true,
      lead: [{ text: 'An acid gives its proton to an amine and the two ions form a salt. Two salts can be separated if they dissolve differently, and enantiomers do not.', mols: { a: 'CC(=O)[O-]', b: 'CC[NH3+]' }, view: D, stack: true }],
      mols: { a: 'C[C@H](O)C(=O)O', b: 'C[C@@H](O)C(=O)O' },
      prompt: 'A flask holds both forms of this acid. Which amine turns them into two salts that dissolve differently?',
      options: [{ id: 'plain', mols: { a: 'CC(C)N' } }, { id: 'one', mols: { a: 'C[C@H](N)C1=CC=CC=C1' } }, { id: 'both', mols: { a: 'CC[C@H](C)N', b: 'CC[C@@H](C)N' } }],
      answer: { choice: 'one' },
      misses: [
        { when: { choice: 'plain' }, msg: 'That amine matches its own image, so its two salts are still mirror images of each other.' },
        { when: { choice: 'both' }, msg: 'With both forms of the amine, every salt has its mirror image in the flask too.' }
      ],
      hints: ['Look for stereocenters in each amine.', 'Compare the two salts center by center, as you would compare two molecules.', 'Two salts differ in their properties if they match at one center and not at the other.'],
      reward: { text: 'With one form of the amine, the two salts share one center and differ at the other. They are diastereomers, so one crystallizes first.' },
      slips: [{ payload: { choice: 'plain' } }, { payload: { choice: 'both' } }]
    },
    {
      idea: 'meso', title: 'Rings That Match', kind: 'pick', touch: ['molecule'], view: D, stack: true, cloud: false,
      mols: { a: 'Cl[C@H]1CC[C@@H]1Cl', b: 'Cl[C@H]1CC[C@H]1Cl', c: 'Cl[C@H]1C[C@@H](Cl)C1' },
      prompt: 'Mark every one of these molecules that matches its mirror image.',
      answer: { sites: ['b.Cl1', 'c.Cl1'] , exact: true },
      misses: [
        { when: has(['a.Cl1']), msg: 'In one you marked, the two chlorines sit on neighboring corners and point to opposite sides. No plane carries one onto the other.' },
        { when: p => p.sites.length === 1, msg: 'That one does. A mirror plane can also run through two opposite corners of a ring.' }
      ],
      hints: ['Look for a plane that cuts each ring into two matching halves.', 'Compare which side of the ring the two chlorines are on, and where the plane could lie.', 'One plane is enough, and it may pass between corners or through them.'],
      reward: { text: 'One has a plane between its two chlorines. The other has a plane through both of them and the corners that hold them.' },
      slips: [{ payload: { sites: ['b.Cl1'] } }, { payload: { sites: ['a.Cl1', 'b.Cl1', 'c.Cl1'] } }]
    },
    {
      idea: 'meso', title: 'Count the Forms', kind: 'number', unit: 'forms', view: D, cloud: false,
      mols: { a: 'OC1CCC(O)C1O' },
      after: { mols: { a: 'O[C@H]1CC[C@@H](O)[C@H]1O', b: 'O[C@H]1CC[C@@H](O)[C@@H]1O', c: 'O[C@H]1CC[C@H](O)[C@@H]1O', d: 'O[C@@H]1CC[C@@H](O)[C@@H]1O' }, view: D, stack: true, tags: { a: '1, meso', b: '2, meso', c: '3', d: '4, the image of 3' } },
      prompt: 'Each $\\ce{OH}$ can be on either side of this ring. How many different molecules are possible, counting both forms of any mirror pair?',
      answer: { value: 4 },
      misses: [
        { when: { value: 8 }, msg: 'That counts two choices at each of three corners. Turned over, some of those arrangements are the same molecule.' },
        { when: { value: 3 }, msg: 'That counts a mirror pair as one molecule. The question counts both forms.' },
        { when: { value: 2 }, msg: 'Those are the ones with a mirror plane. Look for arrangements without one as well.' },
        { when: { value: 6 }, msg: 'Two of those are the same molecule as others, seen from the other side of the ring.' }
      ],
      hints: ['Start with all three groups on one side, and then move one at a time.', 'Compare each new arrangement with the earlier ones, turned over and reflected.', 'An arrangement with a mirror plane counts once, and one without a plane brings its image with it.'],
      reward: { text: 'With the two outer groups on one side, the middle one can be on either side: two meso forms. With the outer two on opposite sides there is a mirror pair.' },
      slips: [{ payload: { value: 8 } }, { payload: { value: 3 } }]
    }
  ]
};
