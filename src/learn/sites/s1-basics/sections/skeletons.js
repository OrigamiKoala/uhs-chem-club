/** Section 2, Skeletal Drawings: reading a molecule from its lines. Each drawing gives way to the model once it is answered. */
const D = 'drawing';
const ends = ids => p => p.sites.some(s => ids.includes(s));

export default {
  id: 'skeletons',
  stages: [
    {
      idea: 'corners', title: 'Read a Skeletal Drawing', kind: 'pick', touch: ['atom'], view: D, cloud: false,
      lead: [
        { text: 'A **skeletal drawing** shows a molecule with little ink. Every corner and every free end is a carbon. The letter C is left out, and so are the hydrogens on carbon.', mols: { m: 'CCC' }, view: D },
        { text: 'This is the same molecule as a model. Each carbon holds as many hydrogens as it takes to reach four bonds.', mols: { m: 'CCC' }, cloud: false }
      ],
      mols: { a: 'CCCCC' }, after: { mols: { a: 'CCCCC' } },
      prompt: 'Mark every carbon in this drawing that holds three hydrogens.',
      answer: { sites: ['a.C1', 'a.C5'] },
      misses: [
        { when: ends(['a.C2', 'a.C3', 'a.C4']), msg: 'Two lines meet at one of the corners you marked, so two of its four bonds go to carbon.' },
        { when: p => p.sites.length === 1, msg: 'That one does. Another carbon in this drawing has the same number of lines.' }
      ],
      hints: ['Look for the carbons, which are at the corners and at the free ends.', 'Compare how many lines reach each one.', 'A carbon with three hydrogens has only one bond left to show.'],
      reward: { text: 'A free end shows one line, so three of its bonds go to hydrogen. A corner with two lines holds two hydrogens.' },
      slips: [{ payload: { sites: ['a.C1', 'a.C2'] } }, { payload: { sites: ['a.C5'] } }]
    },
    {
      idea: 'corners', title: 'Hydrogens Around a Ring', kind: 'pick', touch: ['atom'], view: D, cloud: false,
      mols: { a: 'C1=CCCCC1' }, after: { mols: { a: 'C1=CCCCC1' } },
      prompt: 'Mark every carbon in this ring that holds exactly one hydrogen.',
      answer: { sites: ['a.C1', 'a.C2'] },
      misses: [
        { when: ends(['a.C3', 'a.C4', 'a.C5', 'a.C6']), msg: 'One of the corners you marked has two single lines, so two of its bonds are left for hydrogen.' },
        { when: p => p.sites.length === 1, msg: 'That one does. One more corner has the same lines around it.' }
      ],
      hints: ['Count the lines at each corner of the ring.', 'Compare a corner on the double bond with a corner opposite it.', 'A corner that shows three bonds has one left for hydrogen.'],
      reward: { text: 'Each carbon of the double bond shows three bonds, two to one neighbor and one to the other. One hydrogen makes four.' },
      slips: [{ payload: { sites: ['a.C1', 'a.C3'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'corners', title: 'None, One, Two', kind: 'rank', touch: ['atom'], view: D, cloud: false,
      mols: { a: 'CC(C)CC(C)(C)C' }, after: { mols: { a: 'CC(C)CC(C)(C)C' } },
      prompt: 'Tap a carbon that holds no hydrogen, then one that holds one, then one that holds two.',
      answer: { sites: ['a.C5', 'a.C2', 'a.C4'] },
      misses: [
        { when: ends(['a.C1', 'a.C3', 'a.C6', 'a.C7', 'a.C8']), msg: 'One of the carbons you marked is a free end. It shows one line, so it holds three hydrogens.' },
        { when: { first: 'a.C2' }, msg: 'Three lines meet at the first one you marked. A carbon with no hydrogen shows four.' },
        { when: { first: 'a.C4' }, msg: 'Two lines meet at the first one you marked. A carbon with no hydrogen shows four.' },
        { when: { first: 'a.C5' }, msg: 'The first one is right. Count the lines at the other two again.' }
      ],
      hints: ['Look at the three carbons that are not free ends.', 'Compare how many lines meet at each of them.', 'The more lines a carbon shows, the fewer hydrogens it holds.'],
      reward: { text: 'Four lines leave no room for hydrogen, three leave room for one, and two leave room for two.' },
      slips: [{ payload: { sites: ['a.C5', 'a.C4', 'a.C2'] } }, { payload: { sites: ['a.C2', 'a.C5', 'a.C4'] } }]
    },
    {
      idea: 'isomers', title: 'The Same Molecule Again', kind: 'choice', view: D, cloud: false,
      lead: [
        { text: 'These two molecules both have four carbons and ten hydrogens, but their atoms are joined in a different order. They are **isomers**: one formula, two molecules.', mols: { a: 'CCCC', b: 'CC(C)C' }, view: D, stack: true },
        { text: 'These two drawings show one molecule. A drawing can be turned any way round. What counts is which carbon is joined to which.', mols: { a: 'CC(C)CC', b: { smiles: 'CC(C)CC', tilt: 130 } }, view: D, stack: true }
      ],
      mols: { a: 'CCC(C)CC' },
      prompt: 'Which of the small drawings shows the same molecule as the large one?',
      options: [{ id: 'near', mols: { a: { smiles: 'CC(C)CCC', tilt: 25 } } }, { id: 'two', mols: { a: 'CC(C)C(C)C' } }, { id: 'same', mols: { a: { smiles: 'CCC(C)CC', tilt: 125 } } }],
      answer: { choice: 'same' },
      misses: [
        { when: { choice: 'near' }, msg: 'Both have one branch on a chain of five. Count along the chain to see where each branch sits.' },
        { when: { choice: 'two' }, msg: 'That drawing has two places where three lines meet. The large one has one.' }
      ],
      hints: ['Find the longest chain in each drawing.', 'Compare how many carbons lie on each side of the branch.', 'Two drawings match when every carbon has the same neighbors in both.'],
      reward: { text: 'In both, one carbon is joined to a single carbon and to two chains of two. The drawing was turned, and no bond was changed.' },
      slips: [{ payload: { choice: 'near' } }, { payload: { choice: 'two' } }]
    },
    {
      idea: 'isomers', title: 'Find the Isomer', kind: 'choice', view: D, cloud: false,
      mols: { a: 'CCCCCC' },
      prompt: 'Which of the small drawings is an isomer of the large one?',
      options: [{ id: 'ring', mols: { a: 'C1CCCCC1' } }, { id: 'yes', mols: { a: 'CCC(C)(C)C' } }, { id: 'long', mols: { a: 'CCCC(C)CC' } }],
      answer: { choice: 'yes' },
      misses: [
        { when: { choice: 'ring' }, msg: 'That has six carbons, but every corner of the ring holds two hydrogens. Count the hydrogens of the chain.' },
        { when: { choice: 'long' }, msg: 'Count the corners and free ends of that drawing. It does not have the same number of carbons.' }
      ],
      hints: ['Count the carbons in each drawing first.', 'Compare the number of hydrogens wherever the carbons match.', 'An isomer needs the same count of every kind of atom, joined in another order.'],
      reward: { text: 'Both have six carbons and fourteen hydrogens. The ring has only twelve hydrogens, because it has no free ends.' },
      slips: [{ payload: { choice: 'ring' } }, { payload: { choice: 'long' } }]
    },
    {
      idea: 'isomers', title: 'One Is Not an Alcohol', kind: 'pick', touch: ['atom'], one: true, view: D, cloud: false, stack: true,
      lead: [{ text: 'Atoms other than carbon are always drawn, with their hydrogens. A molecule with an $\\ce{OH}$ group on a carbon that has only single bonds is an **alcohol**.', mols: { m: 'CCO' }, view: D }],
      mols: { a: 'CCCO', b: 'CCOC', c: 'CC(C)O' }, after: { mols: { a: 'CCCO', b: 'CCOC', c: 'CC(C)O' }, stack: true },
      prompt: 'These three are isomers with one oxygen each. One of them is not an alcohol. Tap its oxygen.',
      answer: { sites: ['b.O1'] },
      misses: [
        { when: { site: 'a.O1' }, msg: 'That oxygen is joined to a carbon and holds a hydrogen. That is an $\\ce{OH}$ group.' },
        { when: { site: 'c.O1' }, msg: 'That oxygen is joined to a carbon and holds a hydrogen. It does not matter that the carbon is in the middle.' },
        { when: p => /\.C/.test(p.sites[0]), msg: 'That is a carbon. The oxygens are the places marked O.' }
      ],
      hints: ['Look at what each oxygen is joined to.', 'Compare how many lines reach each oxygen.', 'An oxygen with a carbon on both sides has no bond left for hydrogen.'],
      reward: { text: 'This oxygen sits between two carbons, so it holds no hydrogen. The other two molecules have an $\\ce{OH}$ group. All three share the formula $\\ce{C3H8O}$.' },
      slips: [{ payload: { sites: ['a.O1'] } }, { payload: { sites: ['c.O1'] } }]
    },
    {
      idea: 'unsat', title: 'Match the Formula', kind: 'choice', cloud: false,
      lead: [
        { text: 'A chain with only single bonds holds the most hydrogen its carbons can take: two for each carbon, and one more at each end. Three carbons take eight.', mols: { m: 'CCC' }, cloud: false },
        { text: 'To close a ring, the two ends give up one hydrogen each and bond to each other. A ring costs two hydrogens.', mols: { m: 'C1CC1' }, cloud: false },
        { text: 'A double bond costs two hydrogens as well. A triple bond is one more pair again, so it costs four.', mols: { m: 'CC=C' }, cloud: false }
      ],
      prompt: 'Which of these drawings has the formula $\\ce{C4H8}$?',
      options: [{ id: 'chain', mols: { a: 'CCCC' } }, { id: 'two', mols: { a: 'C=CC=C' } }, { id: 'ring', mols: { a: 'CC1CC1' } }, { id: 'triple', mols: { a: 'CC#CC' } }],
      answer: { choice: 'ring' }, after: { mols: { a: 'CC1CC1' } },
      misses: [
        { when: { choice: 'chain' }, msg: 'That chain has only single bonds, so it holds the most hydrogen that four carbons can take.' },
        { when: { choice: 'two' }, msg: 'That has two double bonds. Each of them costs two hydrogens.' },
        { when: { choice: 'triple' }, msg: 'A triple bond costs as much hydrogen as two double bonds.' }
      ],
      hints: ['Work out the most hydrogen that four carbons can hold.', 'Compare that number with the eight in the formula.', 'Every two hydrogens missing stand for one ring or one double bond.'],
      reward: { text: 'Four carbons can hold ten hydrogens. This formula has two fewer, which means one ring or one double bond, and this drawing has one ring.' },
      slips: [{ payload: { choice: 'chain' } }, { payload: { choice: 'triple' } }]
    },
    {
      idea: 'lonepairs', title: 'Pairs in a Drawing', kind: 'pick', touch: ['atom'], view: D, cloud: false, hide: ['pairs'],
      mols: { a: 'OCC[N+]1(C)CCOCC1' },
      prompt: 'The lone pairs are left out of this drawing. Mark every atom that holds one or more.',
      answer: { sites: ['a.O1', 'a.O2'] },
      misses: [
        { when: { site: 'a.N1' }, msg: 'Count the bonds at that nitrogen, and how many of its five outer electrons its $1+$ charge leaves it.' },
        { when: p => p.sites.some(s => /\.C/.test(s)), msg: 'Every carbon here has four bonds, so none of its outer electrons stay on it.' },
        { when: p => p.sites.length === 1, msg: 'That atom does. Another atom in the drawing has just as many outer electrons and bonds.' }
      ],
      hints: ['Look at the atoms that are written as letters.', 'Compare the number of bonds each one has with the number it usually makes.', 'An atom keeps a pair only if some of its outer electrons are in no bond.'],
      reward: { text: 'Each oxygen has two bonds and keeps two pairs. This nitrogen has four bonds and a $1+$ charge, so all of its electrons are shared.' },
      slips: [{ payload: { sites: ['a.O1', 'a.O2', 'a.N1'] } }, { payload: { sites: ['a.O2'] } }]
    },
    {
      idea: 'unsat', title: 'Only a Formula', kind: 'number', cloud: false, unit: 'rings and double bonds',
      lead: [{ text: 'Put an oxygen into a bond and the number of hydrogens stays the same. Put in a nitrogen, which makes three bonds, and there is room for one more.', mols: { a: 'CC', o: 'COC', n: 'CNC' }, stack: true, cloud: false, tags: { a: '$\\ce{C2H6}$', o: '$\\ce{C2H6O}$', n: '$\\ce{C2H7N}$' } }],
      prompt: 'A molecule has the formula $\\ce{C5H5N}$. How many rings and double bonds does it have, counted together?',
      answer: { value: 4 }, after: { mols: { a: 'C1=CC=NC=C1' } },
      misses: [
        { when: { value: 3.5 }, msg: 'That is the count for five carbons alone. The nitrogen changes the most hydrogen the molecule can hold.' },
        { when: { value: 8 }, msg: 'That is how many hydrogens are missing. Each ring or double bond accounts for two of them.' },
        { when: { value: 3 }, msg: 'Three would leave room for two hydrogens more than the formula has.' }
      ],
      hints: ['Work out the most hydrogen that five carbons and one nitrogen can hold.', 'Compare that with the five hydrogens in the formula.', 'Every two hydrogens missing stand for one ring or one double bond.'],
      reward: {
        text: 'Eight hydrogens are missing, two for each ring or double bond. This molecule fits the count with one ring and three double bonds.',
        math: { find: 'the rings and double bonds in $\\ce{C5H5N}$', steps: [{ tex: '2 \\times 5 + 2 = 12', say: 'Five carbons in a chain hold twelve hydrogens at the most.' }, { tex: '12 + 1 = 13', say: 'The nitrogen makes room for one more.' }, { tex: '13 - 5 = 8', say: 'The formula has five, so eight are missing.' }, { tex: '\\frac{8}{2} = \\hl{4}', say: 'Each ring or double bond costs two.' }] }
      },
      slips: [{ payload: { value: 8 } }, { payload: { value: 3.5 } }]
    }
  ]
};
