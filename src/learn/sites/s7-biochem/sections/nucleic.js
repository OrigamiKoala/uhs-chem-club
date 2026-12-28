/**
 * Section 6, DNA and RNA. Attack on a phosphate runs in line with the group that leaves (Lehninger, 8th ed., ch. 25). The phosphate chain's two
 * ways down, -30.5 and -45.6 kJ/mol: Lehninger, Table 13-6; its barrier in water alone, near 118 kJ/mol, is fitted to a life of years at
 * 25 degrees. Loss of the amine of cytosine to water: Lehninger, Fig. 8-30. Bases carry a CH3 where the sugar would be. Mirror forms were checked in
 * RDKit.
 */
const M = s => `$\\smiles{${s}}$`; const has = ids => p => ids.some(x => p.sites?.includes(x)); const from = (p, re) => p.arrows.some(a => re.test(a.from)); const to = (p, re) => p.arrows.some(a => re.test(a.to));
const D = 'drawing'; const A = 'CN1C=NC2=C1N=CN=C2N'; const G = 'CN1C=NC2=C1N=C(N)NC2=O'; const T = 'CN1C=C(C)C(=O)NC1=O'; const C = 'CN1C=CC(N)=NC1=O'; const U = 'CN1C=CC(=O)NC1=O';

export default {
  id: 'nucleic',
  stages: [
    {
      idea: 'chain', title: 'The Sugar in the Middle', kind: 'pick', touch: ['atom'], view: D,
      lead: [
        { text: 'DNA and RNA are chains of **nucleotides**. Each one is a sugar with a ring of five, a phosphate on one side of it, and on the other a base: one or two flat rings with nitrogen in them.', mols: { a: 'O=P([O-])([O-])OC[C@H]1O[C@H]([C@H](O)[C@@H]1O)N1C=NC2=C1N=CN=C2N' }, view: D, mark: { 'a.O5': 'sugar', 'a.N3': 'base' } }
      ],
      mols: { a: 'O=P([O-])([O-])OC[C@H]1O[C@H](C[C@@H]1O)N1C=C(C)C(=O)NC1=O' },
      prompt: 'Mark every carbon that belongs to the sugar of this nucleotide.',
      answer: { sites: ['a.C1', 'a.C2', 'a.C3', 'a.C4', 'a.C5'] },
      misses: [
        { when: has(['a.C6', 'a.C7', 'a.C8', 'a.C9', 'a.C10']), msg: 'You marked a carbon of the base. The base begins at the nitrogen that is joined to the sugar.' },
        { when: p => p.sites.length === 4 && !p.sites.includes('a.C1'), msg: 'One carbon of the sugar is outside the ring. It holds the oxygen that leads to the phosphate.' }
      ],
      hints: ['Look for the ring that has an oxygen in it.', 'Compare the two ends of the molecule: phosphate on one side, a ring with nitrogen on the other.', 'The sugar ends at the oxygen of the phosphate and at the nitrogen of the base, and one carbon lies outside its ring.'],
      reward: { text: 'The sugar has five carbons, four in the ring and one outside it. That one holds the phosphate.' },
      slips: [{ payload: { sites: ['a.C2', 'a.C3', 'a.C4', 'a.C5'] } }, { payload: { sites: ['a.C1', 'a.C2', 'a.C3', 'a.C4', 'a.C5', 'a.C6'] } }]
    },
    {
      idea: 'chain', title: 'One Link Longer', kind: 'arrows', cloud: false,
      lead: [
        { text: 'A nucleophile can take the place of a group on phosphorus. It comes in opposite the group that leaves, as in a substitution at carbon.', mols: { p: 'COP(=O)([O-])OC', n: '[OH-]' }, place: { n: { atom: 'n.O1', to: 'p.P1', away: 'p.O4' } }, cloud: false, play: [[{ from: 'n.O1:lp', to: 'p.P1' }, { from: 'p.P1-p.O4', to: 'p.O4' }]] }
      ],
      mols: { n: 'CC([O-])C', t: 'COP(=O)([O-])OP(=O)([O-])OP(=O)([O-])[O-]' }, place: { n: { atom: 'n.O1', to: 't.P1', away: 't.O4' } },
      prompt: 'The sugar at the end of a growing DNA chain attacks a nucleotide that carries three phosphates. Draw the arrows.',
      answer: { steps: [[{ from: 'n.O1:lp', to: 't.P1' }, { from: 't.P1-t.O4', to: 't.O4' }]] },
      misses: [
        { when: p => to(p, /^t\.O1$/), msg: 'That oxygen leads to the sugar of the new nucleotide. If it left, the chain would gain a phosphate and nothing else.' },
        { when: p => to(p, /^t\.P[23]$/), msg: 'Attack there would join a phosphate to the chain, but not the new nucleotide.' },
        { when: p => p.arrows.length === 1 && to(p, /^t\.P1$/), msg: 'The nucleotide would keep all three phosphates. One bond of that phosphorus breaks as the new one forms.' }
      ],
      hints: ['Look for the phosphorus that is nearest to the carbon of the new nucleotide.', 'Compare its two bonds to oxygens that lead on to other groups.', 'The other two phosphates leave together, because two joined phosphates share their charge.'],
      reward: { text: 'The chain is one nucleotide longer, joined through a phosphate. The other two phosphates left as one piece.' },
      slips: [{ payload: { arrows: [{ from: 'n.O1:lp', to: 't.P1' }, { from: 't.P1-t.O1', to: 't.O1' }] } }, { payload: { arrows: [{ from: 'n.O1:lp', to: 't.P1' }] } }, { payload: { arrows: [{ from: 'n.O1:lp', to: 't.P3' }, { from: 't.P3-t.O7', to: 't.O7' }] } }]
    },
    {
      idea: 'ring', title: 'Where the Carbonyl Was', kind: 'pick', touch: ['atom'], one: true, view: D,
      mols: { a: 'OC[C@H]1O[C@H]([C@H](O)[C@@H]1O)N1C=NC2=C1N=CN=C2N' },
      prompt: 'Before this sugar closed its ring and took on a base, it was an aldehyde. Mark the carbon of that aldehyde.',
      answer: { sites: ['a.C3'] },
      misses: [
        { when: has(['a.C1']), msg: 'That carbon is at the other end of the chain, with an ordinary $\\ce{OH}$ group.' },
        { when: has(['a.C2']), msg: 'That carbon holds the ring oxygen too, but that is the oxygen that attacked. Its other neighbors are carbons.' },
        { when: has(['a.C4', 'a.C5']), msg: 'That carbon holds one oxygen and two carbons. An aldehyde carbon is at the end of its chain.' }
      ],
      hints: ['Look for the oxygen of the ring and the two carbons it joins.', 'Compare those two carbons by what else each one holds.', 'The old carbonyl carbon is where another group could take the place of the new $\\ce{OH}$.'],
      reward: { text: 'It holds the ring oxygen and the base. The base took the place of the $\\ce{OH}$ group that a free sugar has there.' },
      slips: [{ payload: { sites: ['a.C2'] } }, { payload: { sites: ['a.C1'] } }, { payload: { sites: ['a.C5'] } }]
    },
    {
      idea: 'chain', title: 'Why RNA Falls Apart', kind: 'arrows', cloud: false,
      mols: { a: '[O-][C@@H]1COC[C@@H]1OP(=O)([O-])OC' },
      prompt: 'RNA has one more $\\ce{OH}$ than DNA, here without its proton. It cuts its own chain. Draw the arrows.',
      answer: { steps: [[{ from: 'a.O1:lp', to: 'a.P1' }, { from: 'a.P1-a.O6', to: 'a.O6' }]] },
      misses: [
        { when: p => to(p, /^a\.O3$/) && from(p, /a\.P1-a\.O3|a\.O3-a\.P1/), msg: 'Then the phosphate only moves from one oxygen of the sugar to the other, and the chain stays whole.' },
        { when: p => to(p, /^a\.C[45]$/), msg: 'That carbon is hard to reach from behind. Phosphorus is more electron-poor and lies in reach.' },
        { when: p => p.arrows.length === 1 && to(p, /^a\.P1$/), msg: 'Phosphorus keeps four groups in the end, so one of its bonds has to break.' }
      ],
      hints: ['Look for the negative oxygen on the sugar and the most electron-poor atom near it.', 'Compare the two groups on phosphorus that lead to carbon.', 'The chain is cut only if the group that leaves is the one leading away from this sugar.'],
      reward: { text: 'The extra oxygen attacked the phosphate beside it, and the next nucleotide left. DNA has no oxygen there, so it lasts far longer.' },
      slips: [{ payload: { arrows: [{ from: 'a.O1:lp', to: 'a.P1' }, { from: 'a.O3-a.P1', to: 'a.O3' }] } }, { payload: { arrows: [{ from: 'a.O1:lp', to: 'a.P1' }] } }]
    },
    {
      idea: 'pairs', title: 'Two Bases Meet', kind: 'pick', touch: ['atom'], cloud: false, hide: ['pairs'],
      lead: [
        { text: 'Two bases can lie edge to edge, with each hydrogen on a nitrogen of one opposite a lone pair of the other. They are a **base pair**. This smaller molecule pairs with itself in the same way.', mols: { a: 'CC(=O)N', b: 'CC(=O)N' }, place: { b: { holds: [['a.N1h1', 'b.O1'], ['b.N1h1', 'a.O1']] } }, links: 'holds', cloud: false }
      ],
      mols: { a: A, t: T }, place: { t: { holds: [['a.N5h1', 't.O1'], ['t.N2h1', 'a.N4']] } }, linksAfter: 'holds',
      prompt: 'Mark the hydrogens that hold this base pair together.',
      answer: { sites: ['a.N5h1', 't.N2h1'], exact: true },
      misses: [
        { when: has(['a.N5h2']), msg: 'One of the hydrogens you marked points away from the other base.' },
        { when: p => p.sites.some(s => /C\d+h/.test(s)), msg: 'You marked a hydrogen on carbon. The bond between them shares its electrons almost evenly, so that hydrogen is hardly attracted to a lone pair.' },
        { when: p => p.sites.some(s => /\.[NO]\d$/.test(s)), msg: 'That atom holds a lone pair or a hydrogen, but the question asks for the hydrogens themselves.' }
      ],
      hints: ['Look at the edge where the two bases face each other.', 'Compare the hydrogens there: some are on nitrogen and one is on carbon.', 'A hydrogen counts if it is on nitrogen and has a nitrogen or oxygen of the other base in line with it.'],
      reward: { text: 'Two hydrogen bonds hold this pair, one given by each base. A long chain of pairs holds firmly, yet each pair can be opened.' },
      slips: [{ payload: { sites: ['a.N5h1', 'a.N5h2'] } }, { payload: { sites: ['a.N5h1', 't.O1'] } }, { payload: { sites: ['t.N2h1'] } }]
    },
    {
      idea: 'pairs', title: 'Three Bonds to a Pair', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: 2, cloud: false,
      mols: { t: T, c: C, a: A, g: G }, tags: { g: 'the labeled base' },
      after: { mols: { g: G, c: C }, place: { c: { holds: [['g.N5h1', 'c.N3'], ['c.N2h1', 'g.O1'], ['g.N4h2', 'c.O1']] } }, links: 'holds' },
      prompt: 'Which of the other three bases can hold the labeled one with three hydrogen bonds?',
      answer: { sites: ['c.C1'] },
      misses: [
        { when: has(['t.C1']), msg: 'Its N–H would stand against another N–H in the middle, and its C=O against a C=O. Partially positive hydrogens repel each other.' },
        { when: has(['a.C1']), msg: 'That base also has two rings, so the pair would be too wide, and it has no third place along the edge.' },
        { when: has(['g.C1']), msg: 'That is the base itself. Its N–H groups would stand against each other.' }
      ],
      hints: [`Look along one edge of ${M(G)}: a C=O, an N–H and an $\\ce{NH2}$ group.`, 'For each of these three, name what has to stand opposite: a lone pair or a hydrogen.', 'The partner needs $\\ce{NH2}$, then a nitrogen with a free pair, then C=O, in that order.'],
      reward: { text: 'Hydrogen faces lone pair three times along the edge. This pair is held more firmly than one with two hydrogen bonds.' },
      slips: [{ payload: { sites: ['t.C1'] } }, { payload: { sites: ['a.C1'] } }]
    },
    {
      idea: 'fast', title: 'Why the Store Does Not Leak', kind: 'choice', panel: 'energy',
      energy: { start: { mols: { a: 'COP(=O)([O-])OP(=O)([O-])OP(=O)([O-])[O-]' } }, ask: 'mark', kinds: [], paths: [{ id: 'A', barrier: 118, product: -30, mols: { a: 'COP(=O)([O-])OP(=O)([O-])[O-]', b: 'O=P([O-])([O-])O' } }, { id: 'B', barrier: 120, product: -46, mols: { a: 'COP(=O)([O-])[O-]', b: 'O=P([O-])([O-])OP(=O)([O-])O' } }] },
      prompt: 'Cells store energy in a chain of three phosphates. Water can cut it in two places. Why does it still last?',
      options: [{ id: 'up', label: 'Its products have more energy than it has.' }, { id: 'high', label: 'Both ways lead over a high barrier.' }, { id: 'back', label: 'The products join again at once.' }],
      answer: { choice: 'high' },
      misses: [
        { when: { choice: 'up' }, msg: 'Read the two ends of the graph. Both products lie well below the start.' },
        { when: { choice: 'back' }, msg: 'The way back starts from a lower place, so it has an even higher climb.' }
      ],
      hints: ['Look at the start and at both ends of the graph.', 'Compare how far down the products lie with how high the tops are.', 'How long something lasts depends on the climb it has to make first.'],
      reward: { text: 'Both ways run far downhill, yet each begins with a high climb. An enzyme lowers one barrier when the energy is needed.' },
      slips: [{ payload: { choice: 'up' } }, { payload: { choice: 'back' } }]
    },
    {
      idea: 'pairs', title: 'A Letter Changed by Water', kind: 'pick', touch: ['molecule'], one: true, view: D, stack: 2, cloud: false,
      mols: { u: U, g: G, a: A, t: T }, tags: { u: 'the changed base' },
      after: { mols: { a: A, u: U }, place: { u: { holds: [['a.N5h1', 'u.O1'], ['u.N2h1', 'a.N4']] } }, links: 'holds' },
      prompt: `Now and then water turns the $\\ce{NH2}$ of ${M(C)} into a C=O. Which base does the changed one pair with?`,
      answer: { sites: ['a.C1'] },
      misses: [
        { when: has(['g.C1']), msg: 'That one paired with the base before the change. Now an N–H would stand against an N–H.' },
        { when: has(['t.C1']), msg: 'That one has the same edge as the changed base, so lone pair would face lone pair. It also has only one ring.' },
        { when: has(['u.C1']), msg: 'That is the changed base itself. The question asks for its partner.' }
      ],
      hints: ['Look at the edge of the changed base: which atoms have hydrogens, and which have lone pairs to offer?', 'Compare that edge with the edge of the base pairs you have seen.', 'The partner needs a hydrogen opposite the new C=O and a lone pair opposite the N–H.'],
      reward: { text: 'The changed base pairs as if it were another letter. If it is not repaired before the DNA is copied, the copy has a mistake.' },
      slips: [{ payload: { sites: ['g.C1'] } }, { payload: { sites: ['t.C1'] } }]
    }
  ]
};
