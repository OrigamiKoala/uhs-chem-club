/**
 * Section 3, Nitrogen Bases and Extraction. pKa of each base with one proton on it: piperidine 11.1, cyclohexylamine 10.6, 4-(dimethylamino)pyridine 9.6,
 * imidazole 7.0, pyridine 5.2, aniline 4.6, acetamide -0.5 (on oxygen), pyrrole -3.8 (Clayden, 2nd ed., ch. 8 and 29; CRC Handbook). Acids: 4-methylbenzoic
 * 4.4, 4-methylphenol 10.3, 2,4-dinitrophenol 4.1, benzyl alcohol 15.4, carbonic acid 6.4 (CRC Handbook).
 */
const D = 'drawing'; const has = ids => p => p.sites.some(s => ids.includes(s)); const pk = v => `$\\mathrm{p}K_a$ $${v}$`;

export default {
  id: 'nitrogen',
  stages: [
    {
      idea: 'basic', title: 'Three Nitrogens, Three Bases', kind: 'rank', touch: ['molecule'], view: D, stack: true,
      lead: [
        { text: 'A base is as strong as its lone pair is free. To compare two bases, put a proton on each and look at the $\\mathrm{p}K_a$ of the ion: the higher it is, the more firmly that base holds the proton.', mols: { a: 'C[NH3+]' }, tags: { a: pk('10.6') }, view: D },
        { text: 'A pair that is shared by resonance is less free. Next to a benzene ring, the pair of this nitrogen spreads partly into the ring.', mols: { a: 'NC1=CC=CC=C1' }, view: D, play: [[{ from: 'a.N1:lp', to: 'a.C1-a.N1' }, { from: 'a.C1-a.C2', to: 'a.C2' }]] }
      ],
      mols: { b: 'CC1=CC=C(N)C=C1', c: 'CC(N)=O', a: 'NC1CCCCC1' },
      prompt: 'Rank these three from the strongest base to the weakest.',
      answer: { sites: ['a.N1', 'b.C1', 'c.C1'] },
      misses: [
        { when: { first: 'c.C1' }, msg: 'You started with the amide. Its nitrogen shares its pair with a carbonyl, which holds it very firmly.' },
        { when: { first: 'b.C1' }, msg: 'You started with a nitrogen on a benzene ring. Part of its pair is spread into the ring.' },
        { when: { first: 'a.N1' }, msg: 'The first one is right. Now compare the two pairs that are shared: one goes into a ring of carbons, the other on to an oxygen.' }
      ],
      hints: ['Look at what each nitrogen is joined to.', 'For each one, ask whether its pair can become a bond to the next atom.', 'The more a pair is shared, and the better the atom that takes it, the weaker the base.'],
      reward: { text: 'With a proton on, the three have a $\\mathrm{p}K_a$ near 11, 5 and 0. A carbonyl takes up the pair so well that an amide is hardly a base at all.' },
      slips: [{ payload: { sites: ['c.C1', 'b.C1', 'a.N1'] } }, { payload: { sites: ['b.C1', 'a.N1', 'c.C1'] } }, { payload: { sites: ['a.N1', 'c.C1', 'b.C1'] } }]
    },
    {
      idea: 'lonering', title: 'Nitrogen as Part of a Ring', kind: 'rank', touch: ['molecule'], view: D, stack: 2,
      lead: [{ text: 'A nitrogen with a double bond in the ring is sp². Its pair points outward, so it is free, but it is held closer to the nucleus than the pair of an sp³ nitrogen. That makes it a weaker base.', mols: { a: 'C1=CN=CN=C1' }, cloud: false, lobes: true }],
      mols: { c: 'C1=CC=NC=C1', a: 'C1CCNCC1', d: 'C1=CNC=C1', b: 'C1=CNC=N1' },
      prompt: 'Rank these four from the strongest base to the weakest.',
      answer: { sites: ['a.C1', 'b.C1', 'c.C1', 'd.C1'] },
      misses: [
        { when: { first: 'd.C1' }, msg: 'You started with the ring whose only nitrogen gives its pair to the six pi electrons. A proton there would end the aromatic ring.' },
        { when: p => p.sites[0] === 'a.C1' && p.sites[1] === 'c.C1', msg: 'The start is right. Of the two in the middle, one has a second nitrogen that can share the charge once a proton is on.' },
        { when: { first: 'a.C1' }, msg: 'The start is right. For the rest, find out which nitrogen has a pair that points outward from the ring.' },
        { when: p => p.sites[0] !== 'a.C1', msg: 'One of the rings has no double bonds. Its nitrogen is sp³, so its pair is held the least closely.' }
      ],
      hints: ['Say for each nitrogen whether it is sp³, sp², or has its pair among the pi electrons.', 'Compare the two rings that hold an outward pair: what else is in each ring?', 'A second nitrogen that can push a pair toward the charge makes the base stronger.'],
      reward: { text: 'With a proton on, they have a $\\mathrm{p}K_a$ of 11, 7, 5 and $-4$. The one near 7 can hold or give up a proton in water, which is why many enzymes use that ring.' },
      slips: [{ payload: { sites: ['d.C1', 'c.C1', 'b.C1', 'a.C1'] } }, { payload: { sites: ['a.C1', 'c.C1', 'b.C1', 'd.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'c.C1', 'd.C1'] } }]
    },
    {
      idea: 'basic', title: 'Two Nitrogens in One Ring', kind: 'arrows',
      mols: { a: 'CC1CNCC(=O)N1', h: '[OH3+]' }, place: { h: { aside: true } },
      prompt: 'Acid gives this molecule one proton. Draw the arrows at the nitrogen that is the stronger base.',
      answer: { steps: [[{ from: 'a.N1:lp', to: 'h.O1h1' }, { from: 'h.O1-h.O1h1', to: 'h.O1' }]] },
      misses: [
        { when: p => p.arrows.some(a => a.from === 'a.N2:lp'), msg: 'That nitrogen is beside the carbonyl, so its pair is shared with the oxygen. A proton there would end that sharing.' },
        { when: p => p.arrows.some(a => a.from === 'a.O1:lp'), msg: 'That oxygen can take a proton, and it is a better place than the nitrogen beside it. But the other nitrogen is a far stronger base than either.' },
        { when: p => p.arrows.length === 1, msg: 'Hydrogen can hold one bond only. Show where the pair of its old bond goes.' }
      ],
      hints: ['Look at the two neighbors of each nitrogen.', 'Compare them: which one could pass its pair on to a carbonyl?', 'The base is the nitrogen whose pair has nowhere else to go.'],
      reward: { text: 'This nitrogen has carbons with single bonds on both sides, so its pair is free. The other one belongs to an amide.' },
      slips: [{ payload: { arrows: [{ from: 'a.N2:lp', to: 'h.O1h1' }, { from: 'h.O1-h.O1h1', to: 'h.O1' }] } }, { payload: { arrows: [{ from: 'a.O1:lp', to: 'h.O1h1' }, { from: 'h.O1-h.O1h1', to: 'h.O1' }] } }, { payload: { arrows: [{ from: 'a.N1:lp', to: 'h.O1h1' }] } }]
    },
    {
      idea: 'basic', title: 'One Nitrogen Helps Another', kind: 'pick', touch: ['atom'], one: true, view: D,
      mols: { a: 'CN(C)C1=CC=NC=C1' }, after: { mols: { a: 'CN(C)C1=CC=[NH+]C=C1' }, view: D, play: [[{ from: 'a.N1:lp', to: 'a.C3-a.N1' }, { from: 'a.C3-a.C4', to: 'a.C4-a.C5' }, { from: 'a.C5-a.N2', to: 'a.N2' }]] },
      prompt: 'This base is ten thousand times stronger than the same ring alone. Which atom takes the proton?',
      answer: { sites: ['a.N2'] },
      misses: [
        { when: has(['a.N1']), msg: 'The pair of that nitrogen is spread into the ring. If it took the proton, that sharing would end, and the charge would sit on one atom only.' },
        { when: p => /C/.test(p.sites[0]), msg: 'That is a carbon, and it has no lone pair to take a proton with.' }
      ],
      hints: ['Look at where each nitrogen\'s lone pair points, or where it is shared.', 'Put a proton on each nitrogen in turn, and ask whether the other one can share the charge.', 'Draw the pair of one nitrogen moving through the ring, and see where it arrives.'],
      reward: { text: 'With the proton on the ring nitrogen, the other one pushes its pair through the ring, and both share the charge. Neither could do as well alone.' },
      slips: [{ payload: { sites: ['a.N1'] } }, { payload: { sites: ['a.C4'] } }]
    },
    {
      idea: 'layers', title: 'Two Layers in a Funnel', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: 2,
      lead: [
        { text: 'Ether and water do not mix, so they lie in two layers. Large neutral molecules like these stay in the ether. Ions go into the water, where many water molecules surround each charge.', mols: { a: 'CCOCC', b: 'O' }, tags: { a: 'ether, on top', b: 'water, below' }, view: D, stack: true },
        { text: 'So a proton can move a molecule from one layer to the other. Shaking the two layers together and then drawing one off is an **extraction**. Changing the pH afterward brings the neutral molecule back.', mols: { a: 'CCCCCC[NH3+]' }, view: D }
      ],
      mols: { a: 'CC1=CC=C(C=C1)C(=O)O', b: 'CC1=CC=C(C=C1)C(N)=O', c: 'CC1=CC=C(CN)C=C1', d: 'CC1=CC=C(C=C1)C(C)=O' },
      prompt: 'These four are dissolved in ether and shaken with cold, dilute $\\ce{HCl}$ in water. Which one goes into the water?',
      answer: { sites: ['c.C1'] },
      misses: [
        { when: has(['a.C1']), msg: 'That one is an acid. In $\\ce{HCl}$ it keeps its proton and has no charge.' },
        { when: has(['b.C1']), msg: 'That one does hold a nitrogen, but its pair is shared with the carbonyl. Dilute acid does not put a proton on it.' },
        { when: has(['d.C1']), msg: 'A ketone is a very weak base. Hardly any of it holds a proton in dilute acid.' }
      ],
      hints: ['Ask which of the four would be an ion in dilute acid.', 'Compare the lone pairs: which one is free to take a proton?', 'Of two nitrogens, only one is joined to carbons with no carbonyl beside it.'],
      reward: { text: 'The amine took a proton, and its ion went into the water. The other three stayed neutral, so they stayed in the ether.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['b.C1'] } }, { payload: { sites: ['d.C1'] } }]
    },
    {
      idea: 'layers', title: 'A Weak Base Is Choosy', kind: 'pick', touch: ['molecule'], view: D, stack: 2,
      lead: [{ text: 'An OH on a benzene ring makes the molecule a **phenol**. It is more acidic than an alcohol, because the ring shares the charge of the ion. $\\ce{OH-}$ takes its proton, but the weaker base $\\ce{HCO3-}$ takes one only from acids stronger than $\\ce{H2CO3}$.', mols: { a: 'OC1=CC=CC=C1' }, tags: { a: pk('10.0') }, view: D }],
      mols: { a: 'CC1=CC=C(C=C1)C(=O)O', b: 'CC1=CC=C(O)C=C1', c: 'O=[N+]([O-])C1=CC=C(O)C(=C1)[N+](=O)[O-]', d: 'OCC1=CC=CC=C1' }, tags: { a: pk('4.4'), b: pk('10.3'), c: pk('4.1'), d: pk('15.4') },
      prompt: '$\\ce{H2CO3}$ has a $\\mathrm{p}K_a$ of 6.4. Mark every molecule that $\\ce{HCO3-}$ in water takes out of the ether.',
      answer: { sites: ['a.C1', 'c.O1'] },
      misses: [
        { when: has(['b.C1']), msg: 'You marked a phenol that is a weaker acid than $\\ce{H2CO3}$. It would need a stronger base, such as $\\ce{OH-}$.' },
        { when: has(['d.O1']), msg: 'You marked an alcohol. Not even $\\ce{OH-}$ in water would take much of it.' },
        { when: p => p.sites.length === 1, msg: 'That one is right, but it is not the only one. Go by the numbers, not by the kind of group.' }
      ],
      hints: ['Look at the number under each molecule.', 'Compare each number with that of $\\ce{H2CO3}$.', 'A base takes a proton from an acid stronger than its own conjugate acid.'],
      reward: { text: 'Two $\\ce{NO2}$ groups make that phenol as strong an acid as a carboxylic acid, because they share its charge. So the numbers decide, not the name of the group.' },
      slips: [{ payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C1', 'b.C1', 'c.O1'] } }, { payload: { sites: ['a.C1', 'd.O1'] } }]
    },
    {
      idea: 'layers', title: 'Three Medicines and a Solvent', kind: 'rank', touch: ['molecule'], view: D, stack: 2,
      mols: { c: 'CC(=O)NC1=CC=C(O)C=C1', d: 'COC1=CC=C(C=C1)OC', b: 'CC(C)CC1=CC=C(C=C1)C(C)C(=O)O', a: 'CCN(CC)CC(=O)NC1=C(C)C=CC=C1C' },
      prompt: 'The ether is shaken with $\\ce{HCl}$, then $\\ce{HCO3-}$, then $\\ce{OH-}$. Tap the molecules in the order they leave. One stays, so tap it last.',
      answer: { sites: ['a.C1', 'b.C1', 'c.C1', 'd.C1'] },
      misses: [
        { when: { first: 'c.C1' }, msg: 'You started with the molecule that has an $\\ce{OH}$ on its ring. Its nitrogen is part of an amide, so dilute acid does not put a proton on it.' },
        { when: { first: 'b.C1' }, msg: 'You started with an acid. The first wash is an acid too, so this molecule keeps its proton and stays in the ether.' },
        { when: { first: 'd.C1' }, msg: 'You started with the molecule that has no acidic hydrogen and no free pair on a nitrogen.' },
        { when: { first: 'a.C1' }, msg: 'The first is right. Now compare the two acids: $\\ce{HCO3-}$ is strong enough for only one of them.' }
      ],
      hints: ['Go wash by wash, and ask which molecule becomes an ion.', 'Compare every nitrogen: is its pair free, or shared with a carbonyl?', 'A carboxylic acid loses its proton to a weaker base than a phenol does.'],
      reward: { text: 'First the amine left as a positive ion, then the carboxylic acid and the phenol as negative ones. The last molecule is neutral at every pH, so it stayed in the ether.' },
      slips: [{ payload: { sites: ['c.C1', 'a.C1', 'b.C1', 'd.C1'] } }, { payload: { sites: ['a.C1', 'c.C1', 'b.C1', 'd.C1'] } }, { payload: { sites: ['b.C1', 'a.C1', 'c.C1', 'd.C1'] } }]
    }
  ]
};
