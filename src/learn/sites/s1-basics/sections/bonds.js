/** Section 1, Bonds and Lone Pairs: where a molecule's outer electrons are. The charge map stays off until section 4 explains it. */
const isH = p => (p.sites || []).some(s => /h\d+$/.test(s));

export default {
  id: 'bonds',
  stages: [
    {
      idea: 'fourbonds', title: 'Complete the Chain', kind: 'number', unit: 'hydrogens', cloud: false, hide: ['hydrogens'],
      lead: [
        { text: 'This is a molecule: atoms held together. The dark ball is carbon and the pale ones are hydrogen. Drag anywhere to turn it.', mols: { m: 'C' }, cloud: false },
        { text: 'Each line is a **bond**, a pair of electrons that two atoms share. A carbon atom has four outer electrons to share, so it makes four bonds.', mols: { m: 'C' }, cloud: false },
        { text: 'Two carbons can be bonded to each other. Each of these still has four bonds: one to carbon and three to hydrogen.', mols: { m: 'CC' }, cloud: false }
      ],
      mols: { a: 'CCC' },
      prompt: 'The hydrogens of this molecule are left out. How many does it take to give every carbon four bonds?',
      answer: { value: 8 },
      misses: [
        { when: { value: 12 }, msg: 'That gives each carbon four hydrogens and leaves out the bonds between the carbons.' },
        { when: { value: 9 }, msg: 'That gives every carbon three hydrogens. The middle carbon has two carbons beside it.' },
        { when: { value: 6 }, msg: 'That gives every carbon two hydrogens. The carbons at the ends have only one carbon beside them.' }
      ],
      hints: ['Look at how many bonds each carbon already has.', 'Compare a carbon at the end with the one in the middle.', 'Each carbon takes as many hydrogens as it needs to bring its bonds up to four.'],
      reward: {
        text: 'Each end carbon has one bond to carbon and takes three hydrogens. The middle one has two such bonds and takes two.',
        math: { find: 'the hydrogens this chain holds', steps: [{ tex: '4 - 1 = 3', say: 'An end carbon already has one bond, so three are left for hydrogen.' }, { tex: '4 - 2 = 2', say: 'The middle carbon already has two bonds, so two are left.' }, { tex: '3 + 2 + 3 = \\hl{8}', say: 'Add up the three carbons.' }] }
      },
      slips: [{ payload: { value: 12 } }, { payload: { value: 6 } }]
    },
    {
      idea: 'fourbonds', title: 'Two Lines Between Carbons', kind: 'pick', touch: ['atom'], one: true, cloud: false, hide: ['hydrogens'],
      lead: [{ text: 'Two atoms can share two pairs. That is a **double bond**, drawn as two lines, and it counts as two of the four bonds each carbon makes.', mols: { m: 'C=C' }, cloud: false }],
      mols: { a: 'CC=C' },
      prompt: 'The hydrogens are left out again. Which carbon holds exactly one?',
      answer: { sites: ['a.C2'] },
      misses: [
        { when: { site: 'a.C1' }, msg: 'Only one line reaches that carbon, so it has more than one bond left for hydrogen.' },
        { when: { site: 'a.C3' }, msg: 'Two lines reach that carbon. Count how many more it takes to make four.' }
      ],
      hints: ['Count the lines that meet at each carbon.', 'Compare each count with four.', 'What a carbon lacks of four is the number of hydrogens it holds.'],
      reward: { text: 'This carbon has one bond to one neighbor and two to the other. That makes three, so one hydrogen completes it.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C3'] } }]
    },
    {
      idea: 'fourbonds', title: 'Carbons With No Hydrogen', kind: 'pick', touch: ['atom'], cloud: false, hide: ['hydrogens'],
      lead: [{ text: 'Three shared pairs make a **triple bond**. It counts as three of the four bonds.', mols: { m: 'C#C' }, cloud: false }],
      mols: { a: 'CC#CC(C)(C)C' },
      prompt: 'Mark every carbon in this molecule that holds no hydrogen.',
      answer: { sites: ['a.C2', 'a.C3', 'a.C4'] },
      misses: [
        { when: { site: 'a.C1' }, msg: 'One of the carbons you marked is an end with a single line. It has bonds left for hydrogen.' },
        { when: { site: 'a.C5' }, msg: 'One of the carbons you marked is an end with a single line. It has bonds left for hydrogen.' },
        { when: p => p.sites.length < 3, msg: 'Another carbon here also has all four of its bonds to other carbons.' }
      ],
      hints: ['Count the lines at each carbon, and count a triple bond as three.', 'Compare the ends of the molecule with the carbons inside it.', 'A carbon holds no hydrogen when the lines you can see already make four.'],
      reward: { text: 'The two carbons of the triple bond have three bonds to each other and one more each. The third is full because four carbons surround it.' },
      slips: [{ payload: { sites: ['a.C2', 'a.C3'] } }, { payload: { sites: ['a.C1', 'a.C2', 'a.C3'] } }]
    },
    {
      idea: 'lonepairs', title: 'Electrons Not Shared', kind: 'pick', touch: ['atom'], cloud: false, hide: ['pairs'],
      lead: [
        { text: 'Nitrogen has five outer electrons. It shares three of them in three bonds. The other two stay on it as a **lone pair**, drawn as two dots.', mols: { m: 'N' }, cloud: false },
        { text: 'A molecule in which nitrogen is joined to carbon by single bonds is an **amine**.', mols: { m: 'CN' }, cloud: false }
      ],
      mols: { a: 'NCCN' },
      prompt: 'The lone pairs of this amine are left out. Mark every atom that holds one.',
      answer: { sites: ['a.N1', 'a.N2'] },
      misses: [
        { when: { site: 'a.C1' }, msg: 'Carbon has four outer electrons, and a carbon with four bonds shares all of them. None stay on it.' },
        { when: isH, msg: 'Hydrogen has one electron, and it is shared in its bond. None stay on it.' },
        { when: p => p.sites.length === 1, msg: 'That atom holds one. Check the other end of the molecule too.' }
      ],
      hints: ['Look at what each kind of atom is, by its letter.', 'Compare how many outer electrons an atom has with how many bonds it makes.', 'An atom that has more outer electrons than bonds keeps the rest on itself.'],
      reward: { text: 'Each nitrogen shares three of its five outer electrons and keeps two as a lone pair. The carbons and hydrogens share all of theirs.' },
      slips: [{ payload: { sites: ['a.N1', 'a.C1'] } }, { payload: { sites: ['a.N1'] } }]
    },
    {
      idea: 'lonepairs', title: 'Pairs on Oxygen', kind: 'number', unit: 'lone pairs', cloud: false, hide: ['pairs'],
      mols: { a: 'CC(C)=O' },
      prompt: 'Oxygen has six outer electrons. How many lone pairs does the oxygen in this molecule hold?',
      answer: { value: 2 },
      misses: [
        { when: { value: 4 }, msg: 'That is a number of electrons. Two electrons make one pair.' },
        { when: { value: 3 }, msg: 'That keeps all six outer electrons on oxygen. Some of them are in its bonds.' },
        { when: { value: 1 }, msg: 'Count how many of its own electrons oxygen puts into the double bond: one for each line.' }
      ],
      hints: ['Look at the bonds that oxygen makes here.', 'Compare the electrons it puts into those bonds with the six it has.', 'Take the shared electrons from the outer ones, then put what is left into pairs.'],
      reward: {
        text: 'Oxygen puts one electron into each line of the double bond. The other four stay on it as two lone pairs.',
        math: { find: 'the lone pairs on oxygen', steps: [{ tex: '6 - 2 = 4', say: 'Oxygen has six outer electrons and puts one into each of its two bonds.' }, { tex: '\\frac{4}{2} = \\hl{2}', say: 'Two electrons make a pair.' }] }
      },
      slips: [{ payload: { value: 4 } }, { payload: { value: 1 } }]
    },
    {
      idea: 'lonepairs', title: 'Fewest Pairs to Most', kind: 'rank', touch: ['atom'], cloud: false, hide: ['pairs'],
      mols: { a: 'ClCC(=O)N' },
      prompt: 'Chlorine has seven outer electrons. Tap nitrogen, oxygen and chlorine in order, from the fewest lone pairs to the most.',
      answer: { sites: ['a.N1', 'a.O1', 'a.Cl1'] },
      misses: [
        { when: p => p.sites.some(s => /\.C\d/.test(s)) || isH(p), msg: 'One of those is a carbon or a hydrogen. Mark only nitrogen, oxygen and chlorine.' },
        { when: { first: 'a.Cl1' }, msg: 'Chlorine makes one bond here and has seven outer electrons. Work out how many stay on it.' },
        { when: { first: 'a.O1' }, msg: 'Oxygen shares two of its six outer electrons here. Nitrogen has five and shares three.' },
        { when: { first: 'a.N1' }, msg: 'Nitrogen does come first. Compare how many electrons stay on each of the other two.' }
      ],
      hints: ['Count the bonds of each of the three atoms.', 'Compare the electrons each one shares with the outer electrons it has.', 'What an atom does not share stays on it, two electrons to a pair.'],
      reward: { text: 'Nitrogen keeps one pair, oxygen two and chlorine three. The more outer electrons an atom has, the fewer bonds it makes and the more pairs it keeps.' },
      slips: [{ payload: { sites: ['a.Cl1', 'a.O1', 'a.N1'] } }, { payload: { sites: ['a.O1', 'a.N1', 'a.Cl1'] } }, { payload: { sites: ['a.N1', 'a.Cl1', 'a.O1'] } }]
    },
    {
      idea: 'formal', title: 'Which Oxygen Is Charged?', kind: 'pick', touch: ['atom'], one: true, cloud: false, hide: ['charges'],
      lead: [
        { text: 'To find out whether an atom in a molecule is charged, count its electrons: both electrons of every lone pair, and one electron for every bond.', mols: { m: 'O' }, cloud: false },
        { text: 'Take that from the outer electrons the atom has on its own. The result is its **formal charge**. For this oxygen, $6 - 4 - 2 = 0$.', mols: { m: 'O' }, cloud: false },
        { text: 'This nitrogen has four bonds and no lone pair: $5 - 0 - 4 = 1$. Its charge is $1+$. A particle with a charge overall is an ion.', mols: { m: '[NH4+]' }, cloud: false }
      ],
      mols: { a: '[O-]CCO' },
      prompt: 'One atom of this ion carries its charge. Which one?',
      answer: { sites: ['a.O1'] },
      misses: [
        { when: { site: 'a.O2' }, msg: 'Count that oxygen: two lone pairs and two bonds, so $6 - 4 - 2 = 0$.' },
        { when: { site: 'a.C1' }, msg: 'That carbon has four bonds and no lone pair, so $4 - 0 - 4 = 0$.' },
        { when: { site: 'a.C2' }, msg: 'That carbon has four bonds and no lone pair, so $4 - 0 - 4 = 0$.' },
        { when: isH, msg: 'A hydrogen with one bond counts one electron, which is all it has on its own.' }
      ],
      hints: ['Look at the two oxygens and count the dots and lines at each.', 'Compare each count with six, the outer electrons of oxygen.', 'An atom that counts more electrons than it has on its own is negative.'],
      reward: {
        text: 'This oxygen has one bond and three lone pairs. It counts seven electrons, one more than its own six, so its formal charge is $1-$.',
        math: { find: 'the formal charge on this oxygen', steps: [{ tex: '3 \\times 2 = 6', say: 'Three lone pairs hold six electrons.' }, { tex: '6 - 6 - 1 = \\hl{-1}', say: 'From its six outer electrons take the six in pairs and one for its bond.' }] }
      },
      slips: [{ payload: { sites: ['a.O2'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'formal', title: 'Charges That Cancel', kind: 'pick', touch: ['atom'], cloud: false, hide: ['charges'],
      mols: { a: 'C[N+](=O)[O-]' },
      prompt: 'This molecule has no charge overall, yet two of its atoms carry charges that cancel. Mark both.',
      answer: { sites: ['a.N1', 'a.O2'] },
      misses: [
        { when: { site: 'a.C1' }, msg: 'That carbon has four bonds and no lone pair, so its count matches the four it has on its own.' },
        { when: isH, msg: 'A hydrogen with one bond counts one electron, which is all it has on its own.' },
        { when: p => p.sites.includes('a.O1') && p.sites.includes('a.O2'), msg: 'Two charges on oxygen would not cancel. Count the dots and lines at each oxygen, and at the atom between them.' },
        { when: { site: 'a.O1' }, msg: 'The two oxygens do not have the same number of bonds. Count both of them.' }
      ],
      hints: ['Count the dots and lines at nitrogen and at each oxygen.', 'Compare nitrogen with five and each oxygen with six.', 'One atom has to count fewer electrons than its own and another has to count more.'],
      reward: { text: 'Nitrogen has four bonds and no pair, so it is $1+$. The oxygen with one bond and three pairs is $1-$. Together they make zero.' },
      slips: [{ payload: { sites: ['a.O1', 'a.O2'] } }, { payload: { sites: ['a.N1', 'a.O1'] } }]
    }
  ]
};
